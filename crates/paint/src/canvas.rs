//! Drawing vocabulary shared by every ornament: inks, tapered ribbons, splines, soft light, noise.
use crate::color::Rgb;
use tiny_skia::*;

pub type P = (f32, f32);
pub use std::f32::consts::{PI, TAU};

pub struct Rng(u64);
impl Rng {
    pub fn new(seed: u64) -> Self {
        let mut r = Rng(seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ 0xD1B5_4A32_D192_ED03);
        r.f();
        r
    }
    pub fn f(&mut self) -> f32 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        ((z ^ (z >> 31)) >> 40) as f32 / (1u32 << 24) as f32
    }
    pub fn r(&mut self, a: f32, b: f32) -> f32 {
        a + (b - a) * self.f()
    }
    pub fn sign(&mut self) -> f32 {
        if self.f() < 0.5 { -1.0 } else { 1.0 }
    }
}

pub fn hash(x: i32, y: i32) -> f32 {
    let mut h = (x as u32).wrapping_mul(0x9E37_79B1) ^ (y as u32).wrapping_mul(0x85EB_CA77);
    h = (h ^ (h >> 15)).wrapping_mul(0x2C1B_3C6D);
    h = (h ^ (h >> 12)).wrapping_mul(0x297A_2D39);
    ((h ^ (h >> 15)) >> 8) as f32 / (1u32 << 24) as f32
}
/// Smooth value noise, 0..1.
pub fn noise(x: f32, y: f32) -> f32 {
    if !(x.is_finite() && y.is_finite()) {
        return 0.5;
    }
    let (xi, yi) = (x.floor(), y.floor());
    let s = |t: f32| t * t * (3.0 - 2.0 * t);
    let (fx, fy, xi, yi) = (s(x - xi), s(y - yi), xi as i64 as i32, yi as i64 as i32);
    let a = lerp(hash(xi, yi), hash(xi.wrapping_add(1), yi), fx);
    let b = lerp(hash(xi, yi.wrapping_add(1)), hash(xi.wrapping_add(1), yi.wrapping_add(1)), fx);
    lerp(a, b, fy)
}
pub fn lerp(a: f32, b: f32, t: f32) -> f32 {
    a + (b - a) * t
}
pub fn step(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}
pub fn polar(c: P, a: f32, r: f32) -> P {
    (c.0 + a.cos() * r, c.1 + a.sin() * r)
}

/// What a path is filled with. Points are in the pen's own space.
#[derive(Clone)]
pub enum Ink {
    Flat(Rgb, f32),
    Lin(P, P, Vec<(f32, Rgb, f32)>),
    Rad(P, f32, Vec<(f32, Rgb, f32)>),
}
pub fn flat(c: Rgb, a: f32) -> Ink {
    Ink::Flat(c, a)
}
pub fn lin(a: P, b: P, s: &[(f32, Rgb, f32)]) -> Ink {
    Ink::Lin(a, b, s.to_vec())
}
pub fn rad(c: P, r: f32, s: &[(f32, Rgb, f32)]) -> Ink {
    Ink::Rad(c, r, s.to_vec())
}

pub struct Pen<'a> {
    pub px: PixmapMut<'a>,
    pub tf: Transform,
    pub alpha: f32,
    pub blend: BlendMode,
}

impl<'a> Pen<'a> {
    pub fn new(px: PixmapMut<'a>, tf: Transform) -> Self {
        Pen { px, tf, alpha: 1.0, blend: BlendMode::SourceOver }
    }
    fn paint(&self, ink: &Ink) -> Paint<'static> {
        let stops = |s: &[(f32, Rgb, f32)]| -> Vec<GradientStop> { s.iter().map(|&(t, c, a)| GradientStop::new(t, c.a(a * self.alpha))).collect() };
        let pt = |p: P| Point::from_xy(p.0, p.1);
        let last = |s: &[(f32, Rgb, f32)]| Shader::SolidColor(s.last().map_or(Color::TRANSPARENT, |&(_, c, a)| c.a(a * self.alpha)));
        let shader = match ink {
            Ink::Flat(c, a) => Shader::SolidColor(c.a(a * self.alpha)),
            Ink::Lin(a, b, s) => LinearGradient::new(pt(*a), pt(*b), stops(s), SpreadMode::Pad, Transform::identity()).unwrap_or_else(|| last(s)),
            Ink::Rad(c, r, s) => {
                RadialGradient::new(pt(*c), 0.0, pt(*c), r.max(0.01), stops(s), SpreadMode::Pad, Transform::identity()).unwrap_or_else(|| last(s))
            }
        };
        Paint { shader, blend_mode: self.blend, anti_alias: true, ..Default::default() }
    }
    pub fn fill(&mut self, path: &Path, ink: &Ink) {
        let p = self.paint(ink);
        self.px.fill_path(path, &p, FillRule::Winding, self.tf, None);
    }
    pub fn line(&mut self, path: &Path, w: f32, ink: &Ink) {
        let p = self.paint(ink);
        let s = Stroke { width: w, line_cap: LineCap::Round, line_join: LineJoin::Round, ..Default::default() };
        self.px.stroke_path(path, &p, &s, self.tf, None);
    }
    pub fn dot(&mut self, c: P, r: f32, ink: &Ink) {
        if let Some(p) = PathBuilder::from_circle(c.0, c.1, r.max(0.01)) {
            self.fill(&p, ink);
        }
    }
    /// Additive light with a gaussian-like falloff.
    pub fn glow(&mut self, c: P, r: f32, col: Rgb, a: f32) {
        let b = std::mem::replace(&mut self.blend, BlendMode::Plus);
        let ink = rad(c, r, &[(0.0, col, a), (0.18, col, a * 0.74), (0.4, col, a * 0.3), (0.68, col, a * 0.07), (1.0, col, 0.0)]);
        if let Some(rc) = Rect::from_ltrb(c.0 - r, c.1 - r, c.0 + r, c.1 + r) {
            let mut p = self.paint(&ink);
            p.anti_alias = false;
            self.px.fill_rect(rc, &p, self.tf, None);
        }
        self.blend = b;
    }
    /// Adds light computed per device pixel over a box `(x0, y0, x1, y1)` of pen space.
    pub fn light(&mut self, b: (f32, f32, f32, f32), f: impl Fn(f32, f32) -> (Rgb, f32)) {
        let Some(inv) = self.tf.invert() else { return };
        let mut c = [Point::from_xy(b.0, b.1), Point::from_xy(b.2, b.1), Point::from_xy(b.2, b.3), Point::from_xy(b.0, b.3)];
        self.tf.map_points(&mut c);
        let (w, h) = (self.px.width() as f32, self.px.height() as f32);
        let lo = |v: fn(&Point) -> f32, m: f32| c.iter().map(v).fold(f32::MAX, f32::min).floor().clamp(0.0, m) as usize;
        let hi = |v: fn(&Point) -> f32, m: f32| c.iter().map(v).fold(f32::MIN, f32::max).ceil().clamp(0.0, m) as usize;
        let (x0, x1, y0, y1) = (lo(|p| p.x, w), hi(|p| p.x, w), lo(|p| p.y, h), hi(|p| p.y, h));
        let row = self.px.width() as usize * 4;
        let d = self.px.data_mut();
        for y in y0..y1 {
            for x in x0..x1 {
                let (dx, dy) = (x as f32 + 0.5, y as f32 + 0.5);
                let (c, a) = f(inv.sx * dx + inv.kx * dy + inv.tx, inv.ky * dx + inv.sy * dy + inv.ty);
                let a = a * self.alpha * 255.0;
                if a < 0.5 {
                    continue;
                }
                for (o, v) in d[y * row + x * 4..][..4].iter_mut().zip([c.0, c.1, c.2, 1.0]) {
                    *o = (*o as f32 + v * a).min(255.0) as u8;
                }
            }
        }
    }
    /// Draws `f` in a transformed space.
    pub fn at(&mut self, tf: Transform, f: impl FnOnce(&mut Pen)) {
        let old = self.tf;
        self.tf = old.pre_concat(tf);
        f(self);
        self.tf = old;
    }
    /// Draws `f` on its own layer, blurs it by `r` (pen units) and puts it down. Slow: cached art only.
    pub fn soft(&mut self, r: f32, blend: BlendMode, a: f32, f: impl FnOnce(&mut Pen)) {
        let Some(mut l) = Pixmap::new(self.px.width(), self.px.height()) else { return };
        f(&mut Pen::new(l.as_mut(), self.tf));
        let k = (self.tf.sx * self.tf.sy - self.tf.kx * self.tf.ky).abs().sqrt();
        // Only the touched part is blurred: the art sits at the ends of a layer that can be 8000 px long.
        let Some((x0, y0, x1, y1)) = touched(&l) else { return };
        let pad = (r * k * 1.6).ceil() as i32 + 1;
        let rect = IntRect::from_ltrb((x0 - pad).max(0), (y0 - pad).max(0), (x1 + pad).min(l.width() as i32), (y1 + pad).min(l.height() as i32));
        let Some((rect, mut part)) = rect.and_then(|r| Some((r, l.clone_rect(r)?))) else { return };
        blur(&mut part, r * k);
        let p = PixmapPaint { opacity: (a * self.alpha).clamp(0.0, 1.0), blend_mode: blend, quality: FilterQuality::Nearest };
        self.px.draw_pixmap(rect.x(), rect.y(), part.as_ref(), &p, Transform::identity(), None);
    }
}

/// Bounding box of everything that is not empty.
fn touched(p: &Pixmap) -> Option<(i32, i32, i32, i32)> {
    let w = p.width() as usize;
    let (mut x0, mut x1, mut y0, mut y1) = (w, 0, usize::MAX, 0);
    for (y, row) in p.data().chunks_exact(w * 4).enumerate() {
        let Some(a) = row.iter().position(|&v| v > 0) else { continue };
        let b = row.iter().rposition(|&v| v > 0)?;
        (x0, x1, y0, y1) = (x0.min(a / 4), x1.max(b / 4 + 1), y0.min(y), y + 1);
    }
    (x1 > x0).then_some((x0 as i32, y0 as i32, x1 as i32, y1 as i32))
}

pub fn shift(x: f32, y: f32) -> Transform {
    Transform::from_translate(x, y)
}
/// Move to `c`, turn by `a` radians, scale.
pub fn place(c: P, a: f32, sx: f32, sy: f32) -> Transform {
    let (s, k) = a.sin_cos();
    Transform::from_row(k * sx, s * sx, -s * sy, k * sy, c.0, c.1)
}

/// Three box passes, close enough to a gaussian of sigma `r / 2`.
pub fn blur(p: &mut Pixmap, r: f32) {
    let rad = (r * 0.5).round() as usize;
    if rad == 0 {
        return;
    }
    let (w, h) = (p.width() as usize, p.height() as usize);
    let d = p.data_mut();
    let mut buf = vec![0u8; w.max(h) * 4];
    let mut pass = |start: usize, stride: usize, n: usize| {
        for _ in 0..3 {
            for i in 0..n {
                buf[i * 4..i * 4 + 4].copy_from_slice(&d[start + i * stride..start + i * stride + 4]);
            }
            let win = (2 * rad + 1) as u32;
            let mut sum = [0u32; 4];
            for i in 0..rad.min(n) {
                for c in 0..4 {
                    sum[c] += buf[i * 4 + c] as u32;
                }
            }
            for i in 0..n {
                for c in 0..4 {
                    if i + rad < n {
                        sum[c] += buf[(i + rad) * 4 + c] as u32;
                    }
                    d[start + i * stride + c] = ((sum[c] + win / 2) / win) as u8;
                    if i >= rad {
                        sum[c] -= buf[(i - rad) * 4 + c] as u32;
                    }
                }
            }
        }
    };
    for y in 0..h {
        pass(y * w * 4, 4, w);
    }
    for x in 0..w {
        pass(x * 4, w * 4, h);
    }
}

pub fn path(f: impl FnOnce(&mut PathBuilder)) -> Path {
    let mut b = PathBuilder::new();
    f(&mut b);
    // A path tiny-skia refuses (empty, not finite) becomes one far outside every surface.
    b.finish().unwrap_or_else(|| PathBuilder::from_rect(Rect::from_xywh(-9e3, -9e3, 1.0, 1.0).expect("constant")))
}
pub fn poly(pts: &[P], close: bool) -> Path {
    path(|b| {
        for (i, p) in pts.iter().enumerate() {
            if i == 0 { b.move_to(p.0, p.1) } else { b.line_to(p.0, p.1) }
        }
        if close {
            b.close();
        }
    })
}
pub fn seg(a: P, b: P) -> Path {
    poly(&[a, b], false)
}
/// Absolute `M L C Q Z` path data, for shapes that were drawn by hand.
pub fn svg(d: &str) -> Path {
    path(|b| {
        let mut cmd = ' ';
        let mut n: Vec<f32> = Vec::new();
        let spaced: String = d.chars().flat_map(|c| if c.is_ascii_uppercase() { vec![' ', c, ' '] } else { vec![if c == ',' { ' ' } else { c }] }).collect();
        for t in spaced.split_whitespace() {
            match t.parse::<f32>() {
                Ok(v) => n.push(v),
                Err(_) => {
                    cmd = t.chars().next().unwrap_or(' ');
                    n.clear();
                    if cmd == 'Z' {
                        b.close();
                    }
                }
            }
            match (cmd, n.len()) {
                ('M', 2) => b.move_to(n[0], n[1]),
                ('L', 2) => b.line_to(n[0], n[1]),
                ('Q', 4) => b.quad_to(n[0], n[1], n[2], n[3]),
                ('C', 6) => b.cubic_to(n[0], n[1], n[2], n[3], n[4], n[5]),
                _ => continue,
            }
            n.clear();
        }
    })
}

/// Catmull-Rom through the points, `n` samples per span.
pub fn spline(p: &[P], n: usize) -> Vec<P> {
    if p.len() < 2 {
        return p.to_vec();
    }
    let at = |i: isize| p[i.clamp(0, p.len() as isize - 1) as usize];
    let mut out = Vec::with_capacity(p.len() * n);
    for i in 0..p.len() as isize - 1 {
        let (a, b, c, d) = (at(i - 1), at(i), at(i + 1), at(i + 2));
        for k in 0..n {
            let t = k as f32 / n as f32;
            let f = |a: f32, b: f32, c: f32, d: f32| {
                0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (3.0 * b - a - 3.0 * c + d) * t * t * t)
            };
            out.push((f(a.0, b.0, c.0, d.0), f(a.1, b.1, c.1, d.1)));
        }
    }
    out.push(at(p.len() as isize - 1));
    out
}
pub fn bez(a: P, b: P, c: P, d: P, n: usize) -> Vec<P> {
    (0..=n)
        .map(|i| {
            let t = i as f32 / n as f32;
            let u = 1.0 - t;
            let f = |a: f32, b: f32, c: f32, d: f32| u * u * u * a + 3.0 * u * u * t * b + 3.0 * u * t * t * c + t * t * t * d;
            (f(a.0, b.0, c.0, d.0), f(a.1, b.1, c.1, d.1))
        })
        .collect()
}
/// Smooth closed outline through the points.
pub fn blob(p: &[P]) -> Path {
    let n = p.len();
    path(|b| {
        if n < 3 {
            return;
        }
        b.move_to(p[0].0, p[0].1);
        for i in 0..n {
            let (a, q, c, d) = (p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]);
            b.cubic_to(q.0 + (c.0 - a.0) / 6.0, q.1 + (c.1 - a.1) / 6.0, c.0 - (d.0 - q.0) / 6.0, c.1 - (d.1 - q.1) / 6.0, c.0, c.1);
        }
        b.close();
    })
}
pub fn normal(p: &[P], i: usize) -> P {
    let (a, b) = (p[i.saturating_sub(1)], p[(i + 1).min(p.len() - 1)]);
    let (dx, dy) = (b.0 - a.0, b.1 - a.1);
    let l = dx.hypot(dy).max(1e-4);
    (-dy / l, dx / l)
}
/// A line whose weight is `w(t)`, t 0..1 along the points. `side` -1..1 leans the weight to one side.
pub fn ribbon(p: &[P], side: f32, w: impl Fn(f32) -> f32) -> Path {
    if p.len() < 2 {
        return path(|_| ());
    }
    let last = (p.len() - 1) as f32;
    let edge = |i: usize, s: f32| {
        let n = normal(p, i);
        let h = w(i as f32 / last) * 0.5 * (s + side);
        (p[i].0 + n.0 * h, p[i].1 + n.1 * h)
    };
    let mut v: Vec<P> = (0..p.len()).map(|i| edge(i, 1.0)).collect();
    v.extend((0..p.len()).rev().map(|i| edge(i, -1.0)));
    poly(&v, true)
}
/// Thick in the belly, needle ends.
pub fn swell(t: f32) -> f32 {
    (t * PI).sin().max(0.0).powf(0.8)
}
