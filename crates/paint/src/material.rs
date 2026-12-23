//! What an island is made of.
use crate::{canvas::*, color::*, shape::Form};
use image::{imageops, AnimationDecoder, RgbaImage};
use mm_core::model::{Edge, Fit, Material, MaterialKind};
use std::path::{Path, PathBuf};
use tiny_skia::Pixmap;

/// A decoded animation never takes more memory than this.
const MAX_ANIM_BYTES: usize = 160 << 20;

pub enum Art {
    None,
    Still(RgbaImage),
    /// Frames and the time each one ends, in ms.
    Anim(Vec<RgbaImage>, Vec<u32>),
}

/// `art:x`, `anim:x` under `dir` (…/data/taskbar), or `file:<path>`.
fn find(id: &str, dir: &Path) -> Option<PathBuf> {
    if let Some(p) = id.strip_prefix("file:") {
        return Some(PathBuf::from(p));
    }
    let (sub, name) = match id.split_once(':') {
        Some(("anim", n)) => ("anim", n),
        Some((_, n)) => ("art", n),
        None => ("art", id),
    };
    if name.is_empty() || !name.chars().all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c)) {
        return None;
    }
    let base = dir.join(sub).join(name);
    ["", ".jpg", ".png", ".webp", ".gif"].iter().map(|e| PathBuf::from(format!("{}{e}", base.display()))).find(|p| p.is_file())
}

impl Art {
    pub fn load(m: &Material, dir: &Path) -> Art {
        if !matches!(m.kind, MaterialKind::Image | MaterialKind::Anim) {
            return Art::None;
        }
        let Some(p) = find(&m.art, dir) else { return Art::None };
        if m.kind == MaterialKind::Anim {
            if let Some(a) = Self::gif(&p) {
                return a;
            }
        }
        let img = image::ImageReader::open(&p).ok().and_then(|r| r.with_guessed_format().ok()).and_then(|r| r.decode().ok());
        img.map_or(Art::None, |i| {
            let i = if i.width() > 4096 { i.resize(4096, 4096, imageops::FilterType::CatmullRom) } else { i };
            Art::Still(trim(i.to_rgba8()))
        })
    }
    fn gif(p: &Path) -> Option<Art> {
        let f = std::io::BufReader::new(std::fs::File::open(p).ok()?);
        let (mut imgs, mut ends, mut t, mut bytes) = (Vec::new(), Vec::new(), 0u32, 0usize);
        for fr in image::codecs::gif::GifDecoder::new(f).ok()?.into_frames() {
            // A truncated file plays as far as it goes.
            let Ok(fr) = fr else { break };
            let (n, d) = fr.delay().numer_denom_ms();
            let ms = n / d.max(1);
            // Browsers slow down "as fast as possible" GIFs the same way.
            t = t.saturating_add(if ms < 20 { 100 } else { ms });
            let mut img = fr.into_buffer();
            if img.width() > 1920 {
                let h = (img.height() as u64 * 1920 / img.width() as u64).max(1) as u32;
                img = imageops::resize(&img, 1920, h, imageops::FilterType::Triangle);
            }
            bytes += img.len();
            imgs.push(img);
            ends.push(t);
            if bytes > MAX_ANIM_BYTES {
                break;
            }
        }
        (imgs.len() > 1).then_some(Art::Anim(imgs, ends))
    }
    pub fn frame_at(&self, ms: u64) -> usize {
        match self {
            Art::Anim(_, e) => {
                let t = (ms % (*e.last().unwrap_or(&1)).max(1) as u64) as u32;
                e.partition_point(|&x| x <= t).min(e.len() - 1)
            }
            _ => 0,
        }
    }
    pub fn image(&self, i: usize) -> Option<&RgbaImage> {
        match self {
            Art::None => None,
            Art::Still(i) => Some(i),
            Art::Anim(v, _) => v.get(i),
        }
    }
    pub fn count(&self) -> usize {
        match self {
            Art::None => 0,
            Art::Still(_) => 1,
            Art::Anim(v, _) => v.len(),
        }
    }
    pub fn fps(&self) -> u32 {
        match self {
            Art::Anim(v, e) => (v.len() as u32 * 1000 / (*e.last().unwrap_or(&1000)).max(1)).clamp(1, 30),
            _ => 0,
        }
    }
}

/// Cuts a black bar left at a side by whoever cropped the picture: solid black that ends abruptly on something bright.
fn trim(img: RgbaImage) -> RgbaImage {
    let (w, h) = img.dimensions();
    let level = |x: u32| (0..h).map(|y| img.get_pixel(x, y).0[..3].iter().map(|&v| v as u32).max().unwrap_or(0)).fold((0, 0), |(m, s), v| (v.max(m), s + v));
    let run = |cols: &mut dyn Iterator<Item = u32>| {
        for (n, x) in cols.enumerate().take(w as usize / 8) {
            let (max, sum) = level(x);
            if max > 20 {
                // A dark picture fades in; a leftover bar does not. JPEG smears the seam over a few columns.
                let inside = if x * 2 > w { x.saturating_sub(5) } else { (x + 5).min(w - 1) };
                return if n > 3 && sum.max(level(inside).1) > h * 60 { n as u32 + 4 } else { 0 };
            }
        }
        0
    };
    let (l, r) = (run(&mut (0..w)), run(&mut (0..w).rev()));
    if l + r == 0 { img } else { imageops::crop_imm(&img, l, 0, w - l - r, h).to_image() }
}

/// Puts the picture into `area` (device pixels) of `out`, resampled once, straight to device resolution.
pub fn picture(out: &mut Pixmap, area: (i32, i32, u32, u32), img: &RgbaImage, m: &Material, edge: Edge) {
    let (ax, ay, w, h) = area;
    if w == 0 || h == 0 || img.width() == 0 || img.height() == 0 {
        return;
    }
    // A strip drawn for a horizontal bar lies on its side in a vertical one; cover-cropping it would blow it up 6x.
    let turned;
    let img = if matches!(edge, Edge::Left | Edge::Right) && h > w * 3 && img.width() > img.height() * 3 {
        turned = if edge == Edge::Left { imageops::rotate90(img) } else { imageops::rotate270(img) };
        &turned
    } else {
        img
    };
    let (iw, ih) = (img.width() as f32, img.height() as f32);
    let (fw, fh) = (w as f32, h as f32);
    let z = m.zoom.clamp(0.1, 8.0);
    let (sx, sy) = match m.fit {
        Fit::Fill | Fit::Span => [(fw / iw).max(fh / ih) * z; 2].into(),
        Fit::Contain => [(fw / iw).min(fh / ih) * z; 2].into(),
        Fit::Stretch => (fw / iw * z, fh / ih * z),
        Fit::Center => (z, z),
    };
    // Size of the scaled picture, and where its left top corner lands.
    let (dw, dh) = (iw * sx, ih * sy);
    let (ox, oy) = ((fw - dw) * m.pos_x.clamp(0.0, 1.0), (fh - dh) * m.pos_y.clamp(0.0, 1.0));
    let (x0, y0, x1, y1) = (ox.max(0.0).round(), oy.max(0.0).round(), (ox + dw).min(fw).round(), (oy + dh).min(fh).round());
    if x1 <= x0 || y1 <= y0 {
        return;
    }
    let cx = (((x0 - ox) / sx).round() as u32).min(img.width() - 1);
    let cy = (((y0 - oy) / sy).round() as u32).min(img.height() - 1);
    let cw = (((x1 - x0) / sx).round() as u32).clamp(1, img.width() - cx);
    let ch = (((y1 - y0) / sy).round() as u32).clamp(1, img.height() - cy);
    let (tw, th) = ((x1 - x0) as u32, (y1 - y0) as u32);
    let part = imageops::crop_imm(img, cx, cy, cw, ch).to_image();
    let mut part = if (cw, ch) == (tw, th) { part } else { imageops::resize(&part, tw, th, imageops::FilterType::Lanczos3) };
    if (cw, ch) != (tw, th) {
        crisp(&mut part, if sx > 1.2 { 0.42 } else { 0.16 });
    }
    let br = m.brightness.clamp(0.0, 3.0);
    let (pw, ph) = (out.width() as i32, out.height() as i32);
    let d = out.data_mut();
    for y in 0..th as i32 {
        let py = ay + y0 as i32 + y;
        if !(0..ph).contains(&py) {
            continue;
        }
        for x in 0..tw as i32 {
            let px = ax + x0 as i32 + x;
            if !(0..pw).contains(&px) {
                continue;
            }
            let s = part.get_pixel(x as u32, y as u32).0;
            let a = s[3] as f32 / 255.0;
            let o = ((py * pw + px) * 4) as usize;
            for c in 0..3 {
                d[o + c] = ((s[c] as f32 * br).min(255.0) * a + d[o + c] as f32 * (1.0 - a)).round() as u8;
            }
            d[o + 3] = (s[3] as f32 + d[o + 3] as f32 * (1.0 - a)).round().min(255.0) as u8;
        }
    }
}

/// Small unsharp step: brings back what resampling took.
fn crisp(i: &mut RgbaImage, k: f32) {
    let src = i.clone();
    let (w, h) = i.dimensions();
    let (row, s) = (w as usize * 4, src.as_raw());
    if w < 3 || h < 3 {
        return;
    }
    for (o, d) in i.iter_mut().enumerate() {
        let (x, y) = (o % row / 4, o / row);
        if o % 4 == 3 || x == 0 || y == 0 || x + 1 == w as usize || y + 1 == h as usize {
            continue;
        }
        let c = s[o] as f32;
        let n = (s[o - 4] as f32 + s[o + 4] as f32 + s[o - row] as f32 + s[o + row] as f32) * 0.25;
        *d = (c + (c - n) * k).clamp(0.0, 255.0) as u8;
    }
}

/// Runs `f(x, y)` at pixel centres of the form and blends the straight colour it returns, dithered against banding.
pub fn shade(out: &mut Pixmap, form: &Form, f: impl Fn(f32, f32, f32) -> (Rgb, f32)) {
    let b = form.rect;
    let (w, h) = (out.width() as i32, out.height() as i32);
    let (x0, x1) = ((b.x.floor() as i32).clamp(0, w), ((b.x + b.w).ceil() as i32).clamp(0, w));
    let (y0, y1) = ((b.y.floor() as i32).clamp(0, h), ((b.y + b.h).ceil() as i32).clamp(0, h));
    let d = out.data_mut();
    for y in y0..y1 {
        for x in x0..x1 {
            let (fx, fy) = (x as f32 + 0.5, y as f32 + 0.5);
            let dist = form.d(fx, fy);
            if dist < -1.0 {
                continue;
            }
            let (c, a) = f(fx, fy, dist);
            let a = a.clamp(0.0, 1.0);
            if a <= 0.0 {
                continue;
            }
            let o = ((y * w + x) * 4) as usize;
            let j = hash(x, y) - 0.5;
            let na = (a * 255.0 + d[o + 3] as f32 * (1.0 - a) + j * 0.9).round().clamp(0.0, 255.0);
            for (i, v) in [c.0, c.1, c.2].into_iter().enumerate() {
                let n = v * a * 255.0 + d[o + i] as f32 * (1.0 - a) + j * 0.9;
                d[o + i] = n.round().clamp(0.0, na) as u8;
            }
            d[o + 3] = na as u8;
        }
    }
}

/// Flat and translucent materials, and the ground under a picture that does not cover its island.
pub fn body(out: &mut Pixmap, form: &Form, m: &Material, edge: Edge, scale: f32, seed: u64) {
    let (c1, c2) = (Rgb::hex(&m.color, Rgb::of(0x101216)), Rgb::hex(&m.color2, Rgb::of(0x101216)));
    let b = form.rect;
    let across = matches!(edge, Edge::Left | Edge::Right);
    let op = m.opacity.clamp(0.0, 1.0);
    let u = move |x: f32, y: f32| if across { (y - b.y) / b.h } else { (x - b.x) / b.w };
    // Mixing in OKLab per pixel is slow; 64 steps plus dither are invisible.
    let ramp: Vec<Rgb> = (0..=64).map(|i| c1.mix(c2, i as f32 / 64.0)).collect();
    let at = move |t: f32| ramp[(t.clamp(0.0, 1.0) * 64.0).round() as usize];
    let off = (seed % 97) as i32 * 131;
    // High-pass grain: neighbours pull against each other, so it reads as frost and never as dirt.
    let grain = move |x: f32, y: f32| {
        let (x, y) = (x as i32 + off, y as i32);
        hash(x, y) - 0.25 * (hash(x - 1, y) + hash(x + 1, y) + hash(x, y - 1) + hash(x, y + 1))
    };
    let k = 1.0 - op;
    match m.kind {
        MaterialKind::Clear => {}
        MaterialKind::Glass => {
            let light = c1.l();
            shade(out, form, |x, y, d| {
                let v = (y - b.y) / b.h;
                let t = u(x, y);
                // One broad, soft reflection that leans, never a hard Aero split.
                let lean = t * 3.1 + v * 0.35;
                let sheen = (step(0.35, 0.85, lean) * (1.0 - step(0.95, 1.6, lean)) + 0.6 * step(1.9, 2.3, lean) * (1.0 - step(2.35, 2.7, lean))) * (1.0 - v * 0.65);
                let c = at(t * 0.9 + v * 0.1);
                let up = (0.085 * (1.0 - v).powi(3) + 0.05 * sheen) * (1.15 - light);
                let c = c.mix(WHITE, up + grain(x, y) * 0.012);
                // Thicker towards the edge, like the bent rim of a real pane.
                (c, op + 0.10 * k * (-d / (5.0 * scale)).exp() + 0.05 * k * v)
            });
        }
        MaterialKind::Acrylic => shade(out, form, |x, y, _| {
            let g = grain(x, y);
            let c = at(u(x, y));
            let (to, n) = if g > 0.0 { (WHITE, g) } else { (BLACK, -g) };
            (c.mix(to, n * 0.10), op + g * 0.035)
        }),
        MaterialKind::Tint => shade(out, form, |x, y, _| {
            let v = (y - b.y) / b.h;
            (at(u(x, y)).mix(BLACK, v * v * 0.10), op)
        }),
        MaterialKind::Image | MaterialKind::Anim | MaterialKind::Eyes => shade(out, form, |x, y, _| (at(u(x, y)), 1.0)),
    }
}

/// Copies `from` inside the form's rect.
pub fn shade_from(out: &mut Pixmap, form: &Form, from: &Pixmap) {
    let b = form.rect;
    let (w, h) = (out.width() as usize, out.height() as usize);
    let (x0, x1) = ((b.x.floor().max(0.0) as usize).min(w), ((b.x + b.w).ceil().max(0.0) as usize).min(w));
    for y in (b.y.floor().max(0.0) as usize).min(h)..((b.y + b.h).ceil().max(0.0) as usize).min(h) {
        let r = (y * w + x0) * 4..(y * w + x1) * 4;
        out.data_mut()[r.clone()].copy_from_slice(&from.data()[r]);
    }
}
