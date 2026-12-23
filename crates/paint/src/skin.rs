//! Layers and per-frame composition of the bar.
use crate::{canvas::*, color::*, eyes::Eyes, material, ornament, rim, shape::*};
use mm_core::model::{Edge, Fit, IndicatorStyle, MaterialKind, Palette, RimStyle, Taskbar};
use std::path::Path;
use tiny_skia::{BlendMode, Pixmap, PixmapPaint, Transform};

/// What to paint on. Sizes are device pixels; `scale` is dpi / 96.
#[derive(Clone, Debug, PartialEq)]
pub struct Bar {
    pub width: u32,
    pub height: u32,
    pub scale: f32,
    pub edge: Edge,
    /// The pieces of the bar, along it. One rect for every shape that is not made of islands.
    pub islands: Vec<Rect>,
    /// Where text sits (clock, tray). Ornaments step back to a third of their strength there.
    pub quiet: Vec<Rect>,
}

/// Ornament strength left at a point: 1 away from text, `HUSH` over it, soft in between.
const HUSH: f32 = 0.26;
fn calm(bar: &Bar, x: f32, y: f32) -> f32 {
    let soft = 22.0 * bar.scale;
    let out = |r: &Rect| {
        let (dx, dy) = ((r.x - x).max(x - r.x - r.w).max(0.0), (r.y - y).max(y - r.y - r.h).max(0.0));
        dx.hypot(dy) / soft
    };
    let d = bar.quiet.iter().map(out).fold(1.0f32, f32::min);
    lerp(HUSH, 1.0, step(0.0, 1.0, d))
}
/// Rows and columns that `calm` can touch.
fn calm_area(bar: &Bar, r: &Rect) -> (usize, usize, usize, usize) {
    let s = 22.0 * bar.scale;
    let c = |v: f32, m: u32| v.clamp(0.0, m as f32) as usize;
    (c(r.x - s, bar.width), c(r.y - s, bar.height), c(r.x + r.w + s + 1.0, bar.width), c(r.y + r.h + s + 1.0, bar.height))
}

/// A task button, for the running / focused indicator.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Mark {
    pub rect: Rect,
    /// 0 = running, 1 = focused; in between while the caller animates the change.
    pub focus: f32,
}

/// Everything that may change from one frame to the next.
#[derive(Clone, Copy, Debug, Default)]
pub struct Clock<'a> {
    pub ms: u64,
    /// Pointer in surface pixels; may lie outside the bar. `None` = unknown, the eyes rest.
    pub pointer: Option<(f32, f32)>,
    /// Loudness per band, 0..1, low to high. Empty = silence.
    pub bins: &'a [f32],
    pub hover: Option<Rect>,
    pub marks: &'a [Mark],
}

/// The buffer holds `height` rows of `width` BGRA pixels, `stride` bytes apart.
pub fn fits(out: &[u8], width: u32, height: u32, stride: usize) -> bool {
    let (w, h) = (width as usize, height as usize);
    (1..=16384).contains(&w) && (1..=16384).contains(&h) && stride >= w * 4 && out.len() >= stride * (h - 1) + w * 4
}

struct Stage {
    bar: Bar,
    used: u64,
    forms: Vec<Form>,
    sites: Vec<Site>,
    mask: Vec<u8>,
    /// Material, and everything still on top of it when the material itself does not move.
    base: Pixmap,
    /// Rims and still ornaments over a moving material.
    over: Option<Pixmap>,
    /// Animation frames at this size, resampled the first time each one is shown.
    frames: Vec<Option<Pixmap>>,
    eyes: Option<Eyes>,
}

pub struct Skin {
    tb: Taskbar,
    pal: (Rgb, Rgb),
    art: material::Art,
    stages: Vec<Stage>,
    canvas: Option<Pixmap>,
    bins: Vec<f32>,
    last_ms: u64,
    tick: u64,
}

impl Skin {
    /// `art_dir` is `data/taskbar` (it holds `art/` and `anim/`).
    pub fn new(tb: &Taskbar, pal: &Palette, art_dir: &Path) -> Skin {
        Skin {
            art: material::Art::load(&tb.material, art_dir),
            tb: tb.clone(),
            pal: (Rgb::hex(&pal.accent, Rgb::of(0x8fb7ff)), Rgb::hex(&pal.accent2, Rgb::of(0xf0b7c6))),
            stages: Vec::new(),
            canvas: None,
            bins: Vec::new(),
            last_ms: 0,
            tick: 0,
        }
    }

    /// Frames per second the skin wants, or `None` when one painting is enough until the bar, marks or hover change.
    pub fn animated(&self) -> Option<u32> {
        let m = &self.tb.material;
        let f = [
            if m.kind == MaterialKind::Anim { self.art.fps() } else { 0 },
            if m.kind == MaterialKind::Eyes { 30 } else { 0 },
            if self.tb.ornament.opacity > 0.0 { ornament::fps(&self.tb.ornament.kind) } else { 0 },
            if self.tb.visualizer > 0.0 { 30 } else { 0 },
        ];
        f.into_iter().max().filter(|&f| f > 0)
    }

    /// Paints one frame as premultiplied BGRA. `stride` is in bytes. Returns `false`, and leaves `out` alone,
    /// when the size makes no sense or the buffer is too small.
    pub fn paint(&mut self, bar: &Bar, clock: &Clock, out: &mut [u8], stride: usize) -> bool {
        let w = bar.width as usize;
        if !(0.1..=8.0).contains(&bar.scale) || !fits(out, bar.width, bar.height, stride) {
            return false;
        }
        let Some(i) = self.stage(bar) else { return false };
        let mut st = self.stages.swap_remove(i);
        let mut cv = match self.canvas.take() {
            Some(c) if (c.width(), c.height()) == (bar.width, bar.height) => c,
            _ => match Pixmap::new(bar.width, bar.height) {
                Some(c) => c,
                None => return false,
            },
        };
        let dt = (clock.ms.saturating_sub(self.last_ms) as f32 / 1000.0).min(0.25);
        self.last_ms = clock.ms;

        let n = self.art.frame_at(clock.ms);
        if st.over.is_some() && self.art.count() > 1 {
            if st.frames.is_empty() {
                st.frames = (0..self.art.count()).map(|_| None).collect();
            }
            if st.frames[n].is_none() {
                let mut f = st.base.clone();
                self.pictures(&mut f, &st, n);
                st.frames[n] = Some(f);
            }
        }
        let src = st.frames.get(n).and_then(|f| f.as_ref()).unwrap_or(&st.base);
        cv.data_mut().copy_from_slice(src.data());
        if let Some(e) = &mut st.eyes {
            e.look(clock.pointer, clock.ms, dt);
            e.draw(&mut cv);
        }
        if let Some(o) = &st.over {
            cv.draw_pixmap(0, 0, o.as_ref(), &PixmapPaint::default(), Transform::identity(), None);
        }
        self.loudness(clock.bins, dt);
        let level = if self.bins.is_empty() { 0.0 } else { self.bins.iter().sum::<f32>() / self.bins.len() as f32 };
        let orn = &self.tb.ornament;
        if orn.opacity > 0.0 && ornament::fps(&orn.kind) > 0 {
            let w = w * 4;
            // Text areas are remembered and mixed back in: moving art is hushed there as well.
            let keep: Vec<_> = bar
                .quiet
                .iter()
                .map(|r| {
                    let a = calm_area(bar, r);
                    let rows: Vec<u8> = (a.1..a.3).flat_map(|y| &cv.data()[y * w + a.0 * 4..y * w + a.2.max(a.0) * 4]).copied().collect();
                    (a, rows)
                })
                .collect();
            for s in &st.sites {
                let mut p = Pen::new(cv.as_mut(), s.tf);
                p.alpha = orn.opacity.clamp(0.0, 1.0);
                ornament::live(&orn.kind, &mut p, s, &orn.color, clock.ms, level);
            }
            for ((x0, y0, x1, y1), old) in keep {
                let mut old = old.chunks_exact(4);
                for y in y0..y1 {
                    for x in x0..x1 {
                        let (Some(o), i) = (old.next(), y * w + x * 4) else { break };
                        let k = (calm(bar, x as f32 + 0.5, y as f32 + 0.5) * 256.0) as i32;
                        for (d, &o) in cv.data_mut()[i..i + 4].iter_mut().zip(o) {
                            *d = (o as i32 + (*d as i32 - o as i32) * k / 256) as u8;
                        }
                    }
                }
            }
        }
        if self.tb.visualizer > 0.0 {
            self.sound(&mut cv, bar, &st.forms);
        }
        self.marks(&mut cv, bar, clock);
        emit(&cv, &st.mask, out, stride);
        self.canvas = Some(cv);
        self.stages.push(st);
        true
    }

    /// Index of the prepared layers for this bar; a few are kept, one per monitor.
    fn stage(&mut self, bar: &Bar) -> Option<usize> {
        self.tick += 1;
        if let Some(i) = self.stages.iter().position(|s| s.bar == *bar) {
            self.stages[i].used = self.tick;
            return Some(i);
        }
        if self.stages.len() >= 4 {
            let old = self.stages.iter().enumerate().min_by_key(|(_, s)| s.used).map(|(i, _)| i)?;
            self.stages.swap_remove(old);
        }
        let st = self.build(bar)?;
        self.stages.push(st);
        Some(self.stages.len() - 1)
    }

    fn build(&self, bar: &Bar) -> Option<Stage> {
        let tb = &self.tb;
        let r = tb.radius * bar.scale;
        let rects = bar.islands.iter().filter(|r| r.w >= 1.0 && r.h >= 1.0 && [r.x, r.y, r.w, r.h].iter().all(|v| v.is_finite() && v.abs() < 3e4));
        let forms: Vec<Form> = rects.map(|&i| Form::new(i, tb.shape, bar.edge, r)).collect();
        let n = forms.len();
        let sites: Vec<Site> = forms.iter().enumerate().map(|(i, f)| Site::new(f, tb.shape, bar.edge, (i == 0, i + 1 == n), 17 + i as u64 * 101)).collect();
        let mut base = Pixmap::new(bar.width, bar.height)?;
        let mut mask = vec![0u8; (bar.width * bar.height) as usize];
        for f in &forms {
            let b = f.rect;
            for y in b.y.floor().max(0.0) as u32..((b.y + b.h).ceil().max(0.0) as u32).min(bar.height) {
                for x in b.x.floor().max(0.0) as u32..((b.x + b.w).ceil().max(0.0) as u32).min(bar.width) {
                    let m = ((f.d(x as f32 + 0.5, y as f32 + 0.5) + 0.5).clamp(0.0, 1.0) * 255.0).round() as u8;
                    let o = &mut mask[(y * bar.width + x) as usize];
                    *o = (*o).max(m);
                }
            }
        }
        let eyes = (tb.material.kind == MaterialKind::Eyes && n > 0).then(|| Eyes::new(tb, bar.edge, &forms));
        for (f, s) in forms.iter().zip(&sites) {
            if let Some(e) = &eyes {
                e.ground(&mut base, f);
                still(&mut base, f, 1.0, |p| e.strands(p, f), s.tf, None);
            } else {
                material::body(&mut base, f, &tb.material, bar.edge, bar.scale, s.seed);
            }
        }
        let mut st = Stage { bar: bar.clone(), used: self.tick, forms, sites, mask, base, over: None, frames: Vec::new(), eyes };
        let moving = st.eyes.is_some() || self.art.count() > 1;
        if self.art.count() == 1 {
            let mut b = std::mem::replace(&mut st.base, Pixmap::new(1, 1)?);
            self.pictures(&mut b, &st, 0);
            st.base = b;
        }
        let mut top = if moving { Pixmap::new(bar.width, bar.height)? } else { std::mem::replace(&mut st.base, Pixmap::new(1, 1)?) };
        for (f, s) in st.forms.iter().zip(&st.sites) {
            if let Some(e) = st.eyes.as_ref().filter(|e| std::ptr::eq(f, &st.forms[e.island])) {
                still(&mut top, f, 1.0, |p| e.fringe(p), e.face(), None);
            }
            let o = &tb.ornament;
            if o.opacity > 0.0 && ornament::known(&o.kind) {
                still(&mut top, f, o.opacity, |p| ornament::still(&o.kind, p, s, &o.color), s.tf, Some(bar));
            }
            if matches!(tb.rim.style, RimStyle::Brush | RimStyle::Notched | RimStyle::Filigree) {
                still(&mut top, f, 1.0, |p| rim::drawn(p, s, &tb.rim), s.rim_tf, (tb.rim.style == RimStyle::Filigree).then_some(bar));
            }
            rim::light(&mut top, f, &tb.rim, bar.edge, bar.scale);
        }
        if moving {
            st.over = Some(top);
        } else {
            st.base = top;
        }
        Some(st)
    }

    fn pictures(&self, out: &mut Pixmap, st: &Stage, n: usize) {
        let Some(img) = self.art.image(n) else { return };
        let m = &self.tb.material;
        if m.fit == Fit::Span {
            // One picture across the whole monitor; islands are windows onto it.
            let cover = Rect::new(0.0, 0.0, st.bar.width as f32, st.bar.height as f32);
            return clipped(out, &st.forms, |t| material::picture(t, area(&cover), img, m, st.bar.edge));
        }
        for f in &st.forms {
            material::picture(out, area(&f.rect), img, m, st.bar.edge);
        }
    }

    /// Fast attack, slow release, so the bars do not flicker.
    fn loudness(&mut self, bins: &[f32], dt: f32) {
        if self.bins.len() != bins.len() {
            if bins.is_empty() {
                let k = (-dt * 6.0).exp();
                self.bins.iter_mut().for_each(|b| *b *= k);
                return;
            }
            self.bins = vec![0.0; bins.len()];
        }
        for (b, &n) in self.bins.iter_mut().zip(bins) {
            let n = if n.is_finite() { n.clamp(0.0, 1.0) } else { 0.0 };
            let k = 1.0 - (-dt * if n > *b { 32.0 } else { 9.0 }).exp();
            *b += (n - *b) * k;
        }
    }

    /// Sound along the screen side: separate bars, or one flowing wave when the rim is a flowing line itself.
    fn sound(&self, cv: &mut Pixmap, bar: &Bar, forms: &[Form]) {
        if self.bins.iter().all(|b| *b < 0.004) {
            return;
        }
        let wave = matches!(self.tb.rim.style, RimStyle::Glow | RimStyle::Gradient | RimStyle::Brush | RimStyle::Filigree);
        let across = matches!(bar.edge, Edge::Left | Edge::Right);
        let s = bar.scale;
        let (w, h) = (cv.width() as i32, cv.height() as i32);
        let d = cv.data_mut();
        let last = self.bins.len() - 1;
        // Bass in the middle, treble at both ends.
        let at = |t: f32| {
            let q = (2.0 * t - 1.0).abs() * last as f32;
            let i = q as usize;
            lerp(self.bins[i.min(last)], self.bins[(i + 1).min(last)], step(0.0, 1.0, q.fract()))
        };
        for f in forms {
            let b = f.rect;
            let (len, th) = if across { (b.h, b.w) } else { (b.w, b.h) };
            let top = th * self.tb.visualizer.clamp(0.0, 1.0) * 0.8;
            let pitch = (5.0 * s).max(3.0);
            let count = (len / pitch).floor().max(1.0);
            let margin = (len - count * pitch) * 0.5;
            for i in 0..len as i32 {
                let u = i as f32 + 0.5;
                let (t, edge) = if wave {
                    (u / len, 1.0)
                } else {
                    let q = ((u - margin) / pitch).floor().clamp(0.0, count - 1.0);
                    let c = margin + (q + 0.5) * pitch;
                    ((q + 0.5) / count, (pitch * 0.28 + 0.5 - (u - c).abs()).clamp(0.0, 1.0))
                };
                let fade = step(0.0, 0.05, t) * step(0.0, 0.05, 1.0 - t);
                let v = at(t) * top * if wave { fade } else { 0.35 + 0.65 * fade };
                if edge <= 0.0 || v < 0.4 {
                    continue;
                }
                let c = self.pal.0.mix(self.pal.1, (2.0 * t - 1.0).abs());
                for j in 0..=(v.ceil() as i32 + 1).min(th as i32) {
                    let y = j as f32 + 0.5;
                    let cov = (v - y + 0.5).clamp(0.0, 1.0) * edge;
                    let q = (y / v).min(1.0);
                    // Bright crest, transparent foot: icons above stay readable.
                    let a = if wave { cov * (0.07 + 0.38 * q.powi(3)) + (1.0 - ((y - v).abs() / (0.9 * s))).max(0.0) * 0.7 } else { cov * (0.32 + 0.58 * q * q) };
                    if a <= 0.0 {
                        continue;
                    }
                    let (px, py) = match bar.edge {
                        Edge::Left => (b.x as i32 + j, b.y as i32 + i),
                        Edge::Right => ((b.x + b.w) as i32 - 1 - j, b.y as i32 + i),
                        Edge::Top => (b.x as i32 + i, b.y as i32 + j),
                        Edge::Bottom => (b.x as i32 + i, (b.y + b.h) as i32 - 1 - j),
                    };
                    if (0..w).contains(&px) && (0..h).contains(&py) {
                        let o = ((py * w + px) * 4) as usize;
                        over(&mut d[o..o + 4], c, a.min(1.0));
                    }
                }
            }
        }
    }

    fn marks(&self, cv: &mut Pixmap, bar: &Bar, clock: &Clock) {
        let s = bar.scale;
        let mut p = Pen::new(cv.as_mut(), Transform::identity());
        let toward = |r: &Rect| match bar.edge {
            Edge::Bottom => ((r.x + r.w * 0.5, r.y + r.h), (1.0, 0.0), (0.0, -1.0), r.w),
            Edge::Top => ((r.x + r.w * 0.5, r.y), (1.0, 0.0), (0.0, 1.0), r.w),
            Edge::Left => ((r.x, r.y + r.h * 0.5), (0.0, 1.0), (1.0, 0.0), r.h),
            Edge::Right => ((r.x + r.w, r.y + r.h * 0.5), (0.0, 1.0), (-1.0, 0.0), r.h),
        };
        if let Some(r) = clock.hover {
            let (c, _, up, w) = toward(&r);
            p.glow((c.0 + up.0 * 10.0 * s, c.1 + up.1 * 10.0 * s), w * 0.75, WHITE, 0.16);
        }
        let c = Rgb::hex(&self.tb.indicator.color, WHITE);
        for m in clock.marks {
            let f = m.focus.clamp(0.0, 1.0);
            let (o, a, up, w) = toward(&m.rect);
            let q = |along: f32, rise: f32| (o.0 + a.0 * along + up.0 * rise, o.1 + a.1 * along + up.1 * rise);
            let line = |half: f32, rise: f32| {
                let n = 16;
                (0..=n).map(|i| q(lerp(-half, half, i as f32 / n as f32), rise)).collect::<Vec<_>>()
            };
            match self.tb.indicator.style {
                IndicatorStyle::System => {}
                IndicatorStyle::Underline => {
                    // A lens, not a slab: full weight in the middle, gone at the ends.
                    let half = w * lerp(0.13, 0.40, f);
                    if f > 0.0 {
                        p.glow(q(0.0, 2.0 * s), half * 0.9, c, 0.20 * f);
                    }
                    p.fill(&ribbon(&line(half, 2.2 * s), 0.0, |t| lerp(1.7, 2.3, f) * s * (1.0 - (2.0 * t - 1.0).abs().powi(4)).max(0.0)), &flat(c, lerp(0.62, 1.0, f)));
                }
                IndicatorStyle::Dot => {
                    let r = lerp(1.55, 2.1, f) * s;
                    if f > 0.0 {
                        p.glow(q(0.0, 4.2 * s), 9.0 * s, c, 0.42 * f);
                    }
                    p.dot(q(0.0, 4.2 * s), r, &flat(c, lerp(0.6, 1.0, f)));
                }
                IndicatorStyle::Bar => {
                    let half = lerp(3.0, (w * 0.22).max(7.0 * s), f);
                    let l = [q(-half, 3.4 * s), q(half, 3.4 * s)];
                    p.line(&poly(&l, false), 2.8 * s, &flat(c, lerp(0.5, 1.0, f)));
                }
                IndicatorStyle::Glow => {
                    let k = lerp(0.35, 1.0, f);
                    p.glow(q(0.0, 0.0), w * 0.70, c, 0.75 * k);
                    p.glow(q(0.0, 1.0 * s), w * 0.26, c.mix(WHITE, 0.5), 0.6 * k);
                    let l = line(w * lerp(0.14, 0.30, f), 0.9 * s);
                    p.fill(&ribbon(&l, 0.0, |t| 2.4 * s * swell(t)), &flat(c.mix(WHITE, 0.6), k));
                }
            }
        }
    }
}

fn area(r: &Rect) -> (i32, i32, u32, u32) {
    let (x, y) = (r.x.floor(), r.y.floor());
    (x as i32, y as i32, ((r.x + r.w).ceil() - x).max(0.0) as u32, ((r.y + r.h).ceil() - y).max(0.0) as u32)
}

/// Draws onto a layer and copies only what lies in the islands' rects.
fn clipped(out: &mut Pixmap, forms: &[Form], f: impl FnOnce(&mut Pixmap)) {
    let Some(mut t) = Pixmap::new(out.width(), out.height()) else { return };
    f(&mut t);
    for form in forms {
        material::shade_from(out, form, &t);
    }
}

/// Still vector art is drawn at twice the size and averaged down: hair lines keep their weight at 48 px.
fn still(out: &mut Pixmap, form: &Form, opacity: f32, f: impl FnOnce(&mut Pen), tf: Transform, hush: Option<&Bar>) {
    let (x, y, w, h) = area(&form.rect);
    let Some(mut big) = Pixmap::new(w * 2, h * 2) else { return };
    f(&mut Pen::new(big.as_mut(), tf.post_translate(-x as f32, -y as f32).post_scale(2.0, 2.0)));
    let Some(mut small) = Pixmap::new(w, h) else { return };
    let (s, d, row) = (big.data(), small.data_mut(), w as usize * 8);
    for (i, o) in d.iter_mut().enumerate() {
        let (px, c) = (i / 4, i % 4);
        let a = px / w as usize * 2 * row + px % w as usize * 8 + c;
        *o = ((s[a] as u32 + s[a + 4] as u32 + s[a + row] as u32 + s[a + row + 4] as u32 + 2) / 4) as u8;
    }
    if let Some(bar) = hush.filter(|b| !b.quiet.is_empty()) {
        for (i, px) in small.data_mut().chunks_exact_mut(4).enumerate() {
            let k = calm(bar, x as f32 + (i as u32 % w) as f32 + 0.5, y as f32 + (i as u32 / w) as f32 + 0.5);
            if k < 1.0 {
                px.iter_mut().for_each(|v| *v = (*v as f32 * k) as u8);
            }
        }
    }
    let p = PixmapPaint { opacity: opacity.clamp(0.0, 1.0), blend_mode: BlendMode::SourceOver, ..Default::default() };
    out.draw_pixmap(x, y, small.as_ref(), &p, Transform::identity(), None);
}

fn over(d: &mut [u8], c: Rgb, a: f32) {
    for (o, v) in d.iter_mut().zip([c.0, c.1, c.2, 1.0]) {
        *o = (v * a * 255.0 + *o as f32 * (1.0 - a)).round() as u8;
    }
}

/// Clips to the islands and swizzles to premultiplied BGRA. Colour can never exceed alpha.
fn emit(cv: &Pixmap, mask: &[u8], out: &mut [u8], stride: usize) {
    let w = cv.width() as usize;
    let mul = |v: u8, m: u8| ((v as u32 * m as u32 * 257 + 32896) >> 16) as u8;
    for (y, (src, m)) in cv.data().chunks_exact(w * 4).zip(mask.chunks_exact(w)).enumerate() {
        let dst = &mut out[y * stride..y * stride + w * 4];
        for ((d, s), &m) in dst.chunks_exact_mut(4).zip(src.chunks_exact(4)).zip(m) {
            let a = mul(s[3], m);
            d[0] = mul(s[2], m).min(a);
            d[1] = mul(s[1], m).min(a);
            d[2] = mul(s[0], m).min(a);
            d[3] = a;
        }
    }
}

