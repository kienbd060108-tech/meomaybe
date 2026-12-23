//! Eyes in the bar: a close-up of a face that is not anybody's. Everything is drawn at device resolution.
//!
//! Face space: x = 0 between the eyes, y = 0 at the irises, 48 units = the bar's thickness at zoom 1.
use crate::{canvas::*, color::*, material::shade, ornament::force::star, shape::Form};
use mm_core::model::{Align, Edge, Taskbar};
use tiny_skia::*;

#[derive(Clone, Copy, PartialEq)]
enum Pupil {
    Round,
    Slit,
    Star,
    Pin,
}
/// Deep, body, light at the bottom, brightest fibre.
type Iris = [u32; 4];
struct Design {
    id: &'static str,
    iris: [Iris; 2],
    pupil: Pupil,
    /// Iris half width and half height.
    size: (f32, f32),
    /// Skin in light, skin in shade, blush.
    skin: [u32; 3],
    /// Hair in shade, body, shine.
    hair: [u32; 3],
    white: u32,
    lash: u32,
    /// Opening of the lids at rest, 1 = wide.
    open: f32,
    /// How far the outer corner is pulled up, in units.
    tilt: f32,
    /// Flattens the top of the upper lid: a stern look.
    flat: f32,
    /// Brow: height above the eye, slope (positive = angry), weight.
    brow: (f32, f32, f32),
    glow: f32,
    mark: Mark,
}
#[derive(Clone, Copy, PartialEq)]
enum Mark {
    None,
    Mole,
    Scar,
    Freckles,
}

const DESIGNS: &[Design] = &[
    Design {
        id: "azure", iris: [[0x0c2350, 0x2467c4, 0x6fd6ff, 0xd6fbff]; 2], pupil: Pupil::Round, size: (16.0, 19.0),
        skin: [0xf6dccf, 0xc99aa0, 0xf08f92], hair: [0x0e1424, 0x24365c, 0x6e93cf], white: 0xf5f7fb, lash: 0x10131f,
        open: 1.0, tilt: 1.0, flat: 0.0, brow: (26.5, -0.05, 2.2), glow: 0.0, mark: Mark::None,
    },
    Design {
        id: "crimson", iris: [[0x2c0208, 0xb10d1f, 0xff5a3c, 0xffd0a0]; 2], pupil: Pupil::Slit, size: (14.0, 17.0),
        skin: [0x7c5560, 0x35202c, 0x8c2f3c], hair: [0x070508, 0x1d1218, 0x7a2532], white: 0xc4a9ae, lash: 0x080507,
        open: 0.90, tilt: 5.5, flat: 0.45, brow: (24.0, 0.20, 3.0), glow: 0.55, mark: Mark::None,
    },
    Design {
        id: "cat-gold", iris: [[0x4a2305, 0xd08a12, 0xffe25c, 0xfffbd0]; 2], pupil: Pupil::Slit, size: (17.0, 18.5),
        skin: [0xd9a27c, 0x8f5748, 0xd9694c], hair: [0x120c0b, 0x33201a, 0xa0623a], white: 0xfaf3e6, lash: 0x170d0b,
        open: 1.04, tilt: 4.5, flat: 0.0, brow: (27.0, 0.02, 2.0), glow: 0.12, mark: Mark::Freckles,
    },
    Design {
        id: "violet-star", iris: [[0x22104e, 0x6a35c4, 0xff8fd8, 0xffe6fb]; 2], pupil: Pupil::Star, size: (17.0, 19.5),
        skin: [0xf4d5d6, 0xb98cb0, 0xf27ea6], hair: [0x1a1230, 0x4a3478, 0xb497ea], white: 0xf8f4fc, lash: 0x1c1230,
        open: 1.05, tilt: 0.5, flat: 0.0, brow: (27.0, -0.10, 1.8), glow: 0.14, mark: Mark::None,
    },
    Design {
        id: "frost", iris: [[0x28506e, 0x86bcd6, 0xe2f8ff, 0xffffff]; 2], pupil: Pupil::Pin, size: (15.0, 17.5),
        skin: [0xeef0f6, 0xa3b1cc, 0xb9c4e6], hair: [0x2b3750, 0x66779a, 0xe4eeff], white: 0xf3f7fb, lash: 0x34435e,
        open: 0.92, tilt: 2.5, flat: 0.25, brow: (25.5, 0.04, 2.0), glow: 0.10, mark: Mark::None,
    },
    Design {
        id: "dusk", iris: [[0x0c2f2c, 0x2b8a75, 0xa8efc0, 0xf2ffe0]; 2], pupil: Pupil::Round, size: (16.0, 18.5),
        skin: [0xecc4ae, 0xa66f6c, 0xe27c72], hair: [0x1f1110, 0x5a3426, 0xd49a62], white: 0xf5efea, lash: 0x26140f,
        open: 0.52, tilt: -1.5, flat: 0.65, brow: (25.0, -0.10, 2.2), glow: 0.0, mark: Mark::Mole,
    },
    Design {
        id: "wolf", iris: [[0x272d35, 0x8d959c, 0xe9e2bd, 0xffffff]; 2], pupil: Pupil::Pin, size: (10.8, 11.8),
        skin: [0xb48d7d, 0x5b4244, 0x8a5248], hair: [0x0d0f13, 0x2b3038, 0x868f9d], white: 0xe9e6e2, lash: 0x0c0c0f,
        open: 0.70, tilt: 5.0, flat: 0.75, brow: (19.5, 0.30, 4.4), glow: 0.0, mark: Mark::Scar,
    },
    Design {
        id: "twin", iris: [[0x063a40, 0x12a3a0, 0x7dffe0, 0xe8fffa], [0x4a0c26, 0xd23a5e, 0xffb27a, 0xffeed2]], pupil: Pupil::Round, size: (15.5, 18.5),
        skin: [0xf0d3c8, 0xad8492, 0xe88496], hair: [0x17151c, 0x3d3a46, 0xd8d2e0], white: 0xf6f4f8, lash: 0x15131a,
        open: 0.96, tilt: 3.0, flat: 0.15, brow: (26.0, 0.06, 2.2), glow: 0.10, mark: Mark::None,
    },
];
/// Every id the `eyes:` art accepts.
pub const IDS: [&str; DESIGNS.len()] = {
    let mut v = [""; DESIGNS.len()];
    let mut i = 0;
    while i < v.len() {
        v[i] = DESIGNS[i].id;
        i += 1;
    }
    v
};

/// Uneven blinking: a pause of 2 to 7 s, sometimes a second blink right after.
pub struct Blink {
    start: f32,
    rng: Rng,
}
impl Blink {
    pub const DOWN: f32 = 0.075;
    pub const HOLD: f32 = 0.035;
    pub const UP: f32 = 0.17;
    pub fn new(seed: u64) -> Blink {
        let mut rng = Rng::new(seed);
        Blink { start: rng.r(1.2, 3.5), rng }
    }
    /// Closure 0..1 at `t` seconds; call with growing time.
    pub fn at(&mut self, t: f32) -> f32 {
        let end = Self::DOWN + Self::HOLD + Self::UP;
        // First call, or the clock was reset or slept through many blinks.
        if self.start - t > 9.0 || t - self.start > 2.0 {
            self.start = t + self.rng.r(1.0, 4.0);
        }
        let u = t - self.start;
        if u > end {
            self.start = t + if self.rng.f() < 0.2 { 0.07 } else { self.rng.r(1.9, 6.6) };
            return 0.0;
        }
        if u <= 0.0 {
            0.0
        } else if u < Self::DOWN {
            let k = u / Self::DOWN;
            k * k * (3.0 - 2.0 * k)
        } else if u < Self::DOWN + Self::HOLD {
            1.0
        } else {
            let k = (u - Self::DOWN - Self::HOLD) / Self::UP;
            (1.0 - k).powf(2.2)
        }
    }
}

struct Eye {
    /// Centre in face space; the left eye is the right one mirrored.
    at: P,
    mirror: f32,
    iris: Pixmap,
    gaze: P,
    /// Closure drawn last.
    shut: f32,
}
pub struct Eyes {
    pub island: usize,
    d: &'static Design,
    /// Device position of the face centre, device pixels per unit.
    c: P,
    k: f32,
    tall: bool,
    follow: bool,
    dim: f32,
    eyes: Vec<Eye>,
    blink: Blink,
    /// Where the eyes wander when they do not follow anything.
    idle: (P, f32),
    rng: Rng,
}

/// Plain sRGB mix: iris pixels are many and their colours are close, OKLab would only cost time.
fn m(a: Rgb, b: Rgb, t: f32) -> Rgb {
    let t = t.clamp(0.0, 1.0);
    Rgb(a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t, a.2 + (b.2 - a.2) * t)
}

fn paint_iris(d: &Design, c: &Iris, k: f32) -> Option<Pixmap> {
    let [deep, body, glow, light] = c.map(Rgb::of);
    let limb = deep.lift(-0.10);
    // Twice device size, four samples each: fibres stay hair-thin and do not shimmer when the eye moves.
    let (w, h) = (((d.size.0 * 2.0 * k * 2.0).ceil() as u32 + 4).max(4), ((d.size.1 * 2.0 * k * 2.0).ceil() as u32 + 4).max(4));
    let mut px = Pixmap::new(w, h)?;
    let fine = 2.0 / (d.size.0 * 4.0 * k);
    let col = |x: f32, y: f32| -> (Rgb, f32) {
        let r = x.hypot(y);
        let a = ((1.0 - r) / fine + 0.5).clamp(0.0, 1.0);
        if a <= 0.0 {
            return (limb, 0.0);
        }
        let v = (y + 1.0) * 0.5;
        let (cx, cy) = (x / r.max(0.01), y / r.max(0.01));
        let mut o = m(m(deep, body, step(0.02, 0.58, v)), glow, 0.92 * step(0.46, 0.98, v));
        let fib = 0.55 * noise(cx * 8.0 + 20.0 + r * 0.9, cy * 8.0 + 20.0) + 0.45 * noise(cx * 17.0 + 60.0, cy * 17.0 + 60.0 + r * 1.6);
        let zone = step(0.34, 0.50, r) * (1.0 - step(0.80, 0.92, r));
        o = m(o, light, (fib - 0.50).max(0.0) * 2.3 * zone * (0.25 + 0.75 * v));
        o = m(o, deep, (0.48 - fib).max(0.0) * 2.0 * zone);
        // Collarette: the frayed ring around the pupil.
        let ring = 0.50 + 0.05 * (fib - 0.5);
        o = m(o, light, 0.42 * (-((r - ring) / 0.035).powi(2)).exp() * (0.3 + 0.7 * v));
        // Light thrown back by the lower half, with the crisp edge of cel shading.
        let cres = step(0.0, 0.09, x.hypot(y + 0.27) - 0.80) * (1.0 - step(0.80, 0.86, r));
        o = m(o, light, 0.78 * cres);
        let cres2 = step(0.0, 0.16, x.hypot(y + 0.17) - 0.60) * (1.0 - step(0.74, 0.84, r));
        o = m(o, glow, 0.55 * cres2);
        let p = match d.pupil {
            Pupil::Round | Pupil::Star => x.hypot(y * 0.92 + 0.02) / 0.37,
            Pupil::Slit => (x.abs() / 0.155).powf(1.35) + (y.abs() / 0.70).powf(1.9),
            Pupil::Pin => r / 0.24,
        };
        o = m(o, deep, 0.75 * (1.0 - step(1.0, 1.55, p)));
        o = m(o, m(limb, BLACK, 0.6), 1.0 - step(0.90, 1.08, p));
        // A breath of colour inside the pupil keeps it from being a hole.
        o = m(o, body, 0.42 * (1.0 - step(0.25, 0.95, p)) * step(0.45, 0.75, v));
        o = m(o, limb, 0.95 * step(0.80, 0.955, r));
        o = m(o, limb, 0.62 * (1.0 - step(0.06, 0.46, v)));
        (o, a)
    };
    let data = px.data_mut();
    for y in 0..h {
        for x in 0..w {
            let mut s = [0.0f32; 4];
            for (dx, dy) in [(0.25, 0.25), (0.75, 0.25), (0.25, 0.75), (0.75, 0.75)] {
                let (u, v) = ((x as f32 + dx - w as f32 * 0.5) / (d.size.0 * 2.0 * k), (y as f32 + dy - h as f32 * 0.5) / (d.size.1 * 2.0 * k));
                let (c, a) = col(u, v);
                for (s, v) in s.iter_mut().zip([c.0 * a, c.1 * a, c.2 * a, a]) {
                    *s += v * 63.75;
                }
            }
            let i = ((y * w + x) * 4) as usize;
            data[i + 3] = s[3].round() as u8;
            (0..3).for_each(|c| data[i + c] = (s[c].round() as u8).min(data[i + 3]));
        }
    }
    if d.pupil == Pupil::Star {
        let mut p = Pen::new(px.as_mut(), Transform::from_row(2.0 * k, 0.0, 0.0, 2.0 * k, w as f32 * 0.5, h as f32 * 0.5));
        star(&mut p, (0.0, 0.8), 6.2, 0.0, glow, 1.0);
        star(&mut p, (0.0, 0.8), 3.6, 0.0, WHITE, 1.0);
        for (x, y, r) in [(-9.5, 5.5, 2.6), (8.8, 8.4, 3.2), (-3.5, 13.0, 2.2), (10.5, -1.5, 1.7)] {
            star(&mut p, (x, y), r, 0.0, WHITE, 0.92);
        }
        for (x, y) in [(-6.5, 9.5), (4.0, 12.0), (12.0, 4.0), (-12.0, 0.5), (6.0, 6.0)] {
            p.dot((x, y), 0.45, &flat(WHITE, 0.85));
        }
    }
    Some(px)
}

impl Eyes {
    pub fn new(tb: &Taskbar, edge: Edge, forms: &[Form]) -> Eyes {
        let mt = &tb.material;
        let id = mt.art.strip_prefix("eyes:").unwrap_or(&mt.art);
        let d = DESIGNS.iter().find(|d| d.id == id).unwrap_or(&DESIGNS[0]);
        let tall = matches!(edge, Edge::Left | Edge::Right);
        let span = |f: &Form| if tall { f.rect.h } else { f.rect.w };
        let island = (0..forms.len()).max_by(|&a, &b| span(&forms[a]).total_cmp(&span(&forms[b]))).unwrap_or(0);
        let r = forms[island].rect;
        let zoom = mt.zoom.clamp(0.5, 2.0);
        let px = mt.pos_x.clamp(0.0, 1.0);
        let (c, k);
        if tall {
            // One upright eye; a face would have to lie on its side.
            k = r.w / 96.0 * zoom;
            let room = (r.h * 0.5).min(30.0 * k);
            c = (r.x + r.w * 0.5, lerp(r.y + room, r.y + r.h - room, px));
        } else {
            k = (r.h / 48.0 * zoom).min(r.w / 236.0);
            let half = 118.0 * k;
            let u = r.h / 48.0;
            let len = r.w / u;
            let icons = (len * 0.5 - 240.0 * k / u).min(330.0);
            // On a wide bar the slider runs over the free space only: nobody wants eyes behind the icons.
            let (a, z) = if len < 900.0 {
                (half, r.w - half)
            } else {
                match tb.align {
                    Align::Center | Align::Custom if px <= 0.5 => (half, (len * 0.5 - icons) * u - half),
                    Align::Center | Align::Custom => ((len * 0.5 + icons) * u + half, r.w - half - 150.0 * u),
                    Align::Left => (r.w * 0.42 + half, r.w - half - 170.0 * u),
                    Align::Right => (half, r.w * 0.58 - half),
                }
            };
            let t = match tb.align {
                Align::Center | Align::Custom if len >= 900.0 => if px <= 0.5 { px * 2.0 } else { px * 2.0 - 1.0 },
                _ => px,
            };
            c = (r.x + lerp(a, z.max(a), t), r.y + r.h * 0.5 + 4.0 * k + (mt.pos_y.clamp(0.0, 1.0) - 0.5) * r.h * 0.5);
        }
        let blank = || Pixmap::new(1, 1).expect("1 x 1");
        let eye = |x: f32, mirror: f32, i: usize| Eye { at: (x, 0.0), mirror, iris: paint_iris(d, &d.iris[i], k).unwrap_or_else(blank), gaze: (0.0, 0.0), shut: 0.0 };
        let eyes = if tall { vec![eye(0.0, 1.0, 0)] } else { vec![eye(-56.0, -1.0, 0), eye(56.0, 1.0, 1)] };
        Eyes { island, d, c, k, tall, follow: mt.gaze, dim: mt.brightness.clamp(0.2, 1.5), eyes, blink: Blink::new(11), idle: ((0.0, 0.0), 0.0), rng: Rng::new(5) }
    }
    pub fn face(&self) -> Transform {
        Transform::from_row(self.k, 0.0, 0.0, self.k, self.c.0, self.c.1)
    }

    /// Skin around the eyes and combed hair to both ends of the bar.
    pub fn ground(&self, out: &mut Pixmap, f: &Form) {
        let [lit, dark, blush] = self.d.skin.map(Rgb::of);
        let [h0, h1, h2] = self.d.hair.map(Rgb::of);
        let dim = self.dim;
        let r = f.rect;
        let near = (r.x..r.x + r.w).contains(&self.c.0) && (r.y..r.y + r.h).contains(&self.c.1);
        shade(out, f, |px, py, _| {
            let (x, y) = ((px - self.c.0) / self.k, (py - self.c.1) / self.k);
            // `s` runs away from the face, `v` across the hair.
            let (s, v) = if self.tall { (y.abs() - 25.0 - 15.0 * noise(x * 0.17 + 30.0 * y.signum(), 2.0), x) } else { (x.abs() - 106.0 - 5.0 * (y * 0.09).sin(), y) };
            let skin = || {
                let mut c = lit;
                let side = step(-46.0, 0.0, s);
                c = m(c, dark, 0.75 * side);
                if !self.tall {
                    // Shade under the fringe, along the nose and in the eye sockets.
                    c = m(c, dark, 0.62 * (1.0 - step(-26.0, -9.0, y)));
                    c = m(c, dark, 0.26 * (-((x - 6.0) / 7.5).powi(2)).exp() * step(-12.0, 16.0, y));
                    let e = ((x.abs() - 56.0) / 38.0).powi(2) + ((y + 6.0) / 21.0).powi(2);
                    c = m(c, dark, 0.38 * (-e * 1.2).exp());
                    c = m(c, blush, 0.42 * (-((x.abs() - 66.0) / 25.0).powi(2) - ((y - 21.0) / 7.5).powi(2)).exp());
                }
                c
            };
            let hair = || {
                let away = step(0.0, 520.0, s);
                let q = v + 5.0 * (s * 0.013 + x.signum()).sin() + 2.4 * (s * 0.031).sin();
                let n = 0.55 * noise(q * 0.34 + 40.0, s * 0.006 + 3.0 * x.signum() + 9.0) + 0.30 * noise(q * 0.95, s * 0.011) + 0.15 * noise(q * 2.3, s * 0.02);
                // One band of shine where the head turns away, then calm.
                let shine = (-((s - 38.0 - v * 0.5) / 34.0).powi(2)).exp() * 0.62 + 0.10 * (1.0 - away);
                let c = m(h0, h1, step(0.28, 0.72, n) * (0.95 - 0.45 * away));
                m(c, h2, step(0.42, 0.80, n) * shine)
            };
            // The hairline is soft over about one unit.
            let o = if !near || s > 0.8 { hair() } else if s < -0.8 { skin() } else { m(skin(), hair(), (s + 0.8) / 1.6) };
            (m(BLACK, o, dim), 1.0)
        });
    }
    /// Loose locks flowing from the face to the ends, in the island's own space.
    pub fn strands(&self, p: &mut Pen, f: &Form) {
        if self.tall {
            return;
        }
        let u = f.rect.h / 48.0;
        let (c, z) = ((self.c.0 - f.rect.x) / u, self.k / u);
        let len = f.rect.w / u;
        let [h0, h1, h2] = self.d.hair.map(|h| m(BLACK, Rgb::of(h), self.dim));
        for (side, room) in [(-1.0f32, c - 105.0 * z), (1.0, len - c - 105.0 * z)] {
            let mut r = Rng::new(if side > 0.0 { 3 } else { 4 });
            for i in 0..15 {
                let x0 = r.r(0.0, (room * 0.45).max(1.0));
                let l = r.r(150.0, 420.0);
                let y0 = r.r(0.0, 48.0);
                let y1 = y0 + r.r(-9.0, 9.0);
                let e = |t: f32| c + side * (105.0 * z + x0 + l * t);
                let q = bez((e(0.0), y0), (e(0.3), y0 + r.r(-7.0, 7.0)), (e(0.65), y1 + r.r(-7.0, 7.0)), (e(1.0), y1), 60);
                let w = r.r(1.0, 5.5);
                let body = ribbon(&q, 0.0, |t| w * swell(t));
                p.line(&body, 0.5, &flat(h0.lift(-0.05), 0.55));
                p.fill(&body, &lin(q[0], q[60], &[(0.0, h1, 0.9), (0.25, h1.mix(h2, 0.38), 0.85), (0.6, h1.mix(h0, 0.35), 0.8), (1.0, h0, 0.6)]));
                if i % 2 == 0 {
                    p.fill(&ribbon(&q, -0.6, |t| w * 0.22 * swell(t)), &flat(h2, 0.32));
                }
            }
        }
    }
    /// Hair in front of the eyes, in face space.
    pub fn fringe(&self, p: &mut Pen) {
        if self.tall {
            return;
        }
        let [h0, h1, h2] = self.d.hair.map(|h| m(BLACK, Rgb::of(h), self.dim));
        // Root, two controls, tip, width. Drawn back to front.
        let locks: &[(P, P, P, P, f32)] = &[
            ((-120.0, -36.0), (-109.0, -14.0), (-117.0, 8.0), (-102.0, 31.0), 21.0),
            ((122.0, -36.0), (111.0, -12.0), (119.0, 10.0), (104.0, 31.0), 21.0),
            ((-105.0, -36.0), (-101.0, -16.0), (-114.0, 0.0), (-109.0, 19.0), 13.0),
            ((101.0, -36.0), (105.0, -18.0), (113.0, -2.0), (106.0, 16.0), 12.0),
            ((-88.0, -36.0), (-91.0, -25.0), (-99.0, -16.0), (-107.0, -9.0), 9.0),
            ((80.0, -36.0), (86.0, -27.0), (96.0, -19.0), (104.0, -13.0), 8.0),
            ((-48.0, -37.0), (-41.0, -30.0), (-32.0, -24.0), (-20.0, -19.0), 9.0),
            ((44.0, -37.0), (38.0, -30.0), (30.0, -24.0), (21.0, -14.0), 9.5),
            ((22.0, -38.0), (17.0, -24.0), (11.0, -12.0), (13.0, 2.0), 7.5),
            ((-24.0, -38.0), (-17.0, -26.0), (-12.0, -16.0), (-14.0, -5.0), 6.5),
            ((4.0, -40.0), (-8.0, -22.0), (-8.0, -4.0), (4.0, 19.0), 12.5),
            ((-6.0, -38.0), (-13.0, -24.0), (-15.0, -8.0), (-10.0, 9.0), 4.5),
            ((12.0, -38.0), (8.0, -24.0), (7.0, -14.0), (1.0, -6.0), 4.5),
        ];
        // Every face parts its hair a little differently, every second one to the other side.
        let nth = DESIGNS.iter().position(|d| std::ptr::eq(d, self.d)).unwrap_or(0);
        let part = if nth % 2 == 1 { -1.0 } else { 1.0 };
        let mut r = Rng::new(nth as u64 + 40);
        let locks: Vec<_> = locks
            .iter()
            .map(|&(a, b, c, d, w)| {
                let free = if d.0.abs() < 30.0 { 1.0 } else { 0.35 };
                let (dx, dy, bend) = (r.r(-4.5, 4.5) * free, r.r(-6.0, 5.0) * free, r.r(-3.5, 3.5) * free);
                ((a.0 * part, a.1), ((b.0 + bend * 0.5) * part, b.1), ((c.0 + bend) * part, c.1 + dy * 0.6), ((d.0 + dx) * part, d.1 + dy), w * r.r(0.8, 1.2))
            })
            .collect();
        let width = |w: f32| move |t: f32| w * (1.0 - t).powf(0.95) * (0.80 + 0.42 * (t * 3.0).sin());
        let lines: Vec<(Vec<P>, f32)> = locks.iter().map(|l| (bez(l.0, l.1, l.2, l.3, 40), l.4)).collect();
        let shade = Rgb::of(self.d.skin[1]);
        p.soft(3.0, BlendMode::SourceOver, 0.55, |p| p.at(shift(1.8, 3.4), |p| lines.iter().for_each(|(q, w)| p.fill(&ribbon(q, 0.0, width(*w)), &flat(shade.lift(-0.14), 1.0)))));
        for (q, w) in &lines {
            let lock = ribbon(q, 0.0, width(*w));
            p.line(&lock, 0.55, &flat(h0.lift(-0.06), 0.8));
            p.fill(&lock, &lin(q[0], q[40], &[(0.0, h0, 1.0), (0.22, h1, 1.0), (0.42, h1.mix(h2, 0.75), 1.0), (0.56, h1, 1.0), (1.0, h0.mix(h1, 0.35), 1.0)]));
            // Strands inside the lock; the light side is the left one.
            for (o, c, a, z) in [(-0.62, h2, 0.55, 0.10), (-0.18, h0, 0.55, 0.07), (0.22, h2, 0.28, 0.06), (0.55, h0, 0.7, 0.12)] {
                let s: Vec<P> = q.iter().enumerate().map(|(i, c)| (normal(q, i), c, width(*w)(i as f32 / 40.0) * 0.5 * o)).map(|(n, c, d)| (c.0 - n.0 * d, c.1 - n.1 * d)).collect();
                p.fill(&ribbon(&s[2..], 0.0, |t| w * z * swell(t) + 0.08), &flat(c, a));
            }
        }
    }

    /// Moves gaze and lids on. `pointer` in surface pixels.
    pub fn look(&mut self, pointer: Option<P>, ms: u64, dt: f32) {
        let t = (ms % 3_600_000) as f32 / 1000.0;
        let shut = self.blink.at(t);
        let pointer = pointer.filter(|p| self.follow && p.0.is_finite() && p.1.is_finite());
        if (self.idle.1 - t).abs() > 8.0 || t > self.idle.1 {
            // Small glances, back to the middle most of the time.
            let away = self.rng.f() < 0.45;
            self.idle.0 = if away { (self.rng.r(-0.75, 0.75), self.rng.r(-0.35, 0.25)) } else { (0.0, 0.0) };
            self.idle.1 = t + self.rng.r(0.9, 3.4);
        }
        for e in &mut self.eyes {
            let want = match pointer {
                Some(p) => {
                    let (dx, dy) = ((p.0 - self.c.0) / self.k - e.at.0, (p.1 - self.c.1) / self.k - e.at.1);
                    let l = dx.hypot(dy);
                    // Saturates: far away the eye only shows the direction.
                    let g = 1.0 / (l + 110.0);
                    (dx * g * 1.05, dy * g * 1.05)
                }
                None => self.idle.0,
            };
            // Eyes jump more than they glide.
            let k = 1.0 - (-dt * 13.0).exp();
            e.gaze.0 += (want.0 - e.gaze.0) * k;
            e.gaze.1 += (want.1 - e.gaze.1) * k;
            e.shut = shut;
        }
    }

    pub fn draw(&self, cv: &mut Pixmap) {
        for e in &self.eyes {
            self.eye(cv, e);
        }
    }

    fn eye(&self, cv: &mut Pixmap, e: &Eye) {
        let d = self.d;
        let k = self.k;
        let n = 44;
        let tilt = d.tilt;
        let flatten = d.flat;
        // The lids follow the gaze a little; a blink closes on a line below the middle.
        let rest = (1.0 - d.open + e.gaze.1 * 0.16).clamp(-0.12, 0.9);
        let shut = lerp(rest, 1.0, e.shut);
        let (inner, outer) = ((-34.0, 8.0), (36.0, 1.5 - tilt));
        let top = {
            let (y0, y1) = (lerp(-21.5, -18.0, flatten), lerp(-22.5, -19.0, flatten));
            let mut a = bez(inner, (-31.5, -6.0), (-20.0, y0), (-2.0, y0), n / 2);
            a.extend(bez((-2.0, y0), (lerp(15.0, 20.0, flatten), y1 + 1.0), (30.0, -14.5 - tilt * 0.7), outer, n / 2).into_iter().skip(1));
            a
        };
        let low = {
            let mut a = bez(inner, (-26.0, 15.0), (-14.0, 19.0), (1.0, 19.0), n / 2);
            a.extend(bez((1.0, 19.0), (17.0, 19.0), (30.5, 12.5 - tilt * 0.3), outer, n / 2).into_iter().skip(1));
            a
        };
        let line = bez(inner, (-18.0, 15.0), (12.0, 17.5), outer, n);
        let mixp = |a: &[P], b: &[P], t: f32| -> Vec<P> { a.iter().zip(b).map(|(a, b)| (lerp(a.0, b.0, t), lerp(a.1, b.1, t))).collect() };
        let up = mixp(&top, &line, shut);
        let dn = mixp(&low, &line, (e.shut * 0.9).max(shut * 0.10));

        let tf = self.face().pre_translate(e.at.0, e.at.1).pre_scale(e.mirror, 1.0);
        let lash = m(BLACK, Rgb::of(d.lash), self.dim);
        let skin1 = m(BLACK, Rgb::of(d.skin[1]), self.dim);
        let mut hole = up.clone();
        hole.extend(dn.iter().rev());
        let hole = poly(&hole, true);
        // Gaze in eye space; the mirrored eye must still look the same way.
        let g = (e.gaze.0 * e.mirror * 14.5, e.gaze.1 * 9.0 - 0.6);

        // The eyeball lives on its own little tile, clipped by the lids.
        let (x0, y0) = ((self.c.0 + (e.at.0 - 48.0) * k).floor(), (self.c.1 + (e.at.1 - 30.0) * k).floor());
        let (tw, th) = ((96.0 * k).ceil() as u32 + 2, (54.0 * k).ceil() as u32 + 2);
        if shut < 0.97 {
            if let (Some(mut ball), Some(mut mask)) = (Pixmap::new(tw, th), Mask::new(tw, th)) {
                let tt = tf.post_translate(-x0, -y0);
                {
                    let mut p = Pen::new(ball.as_mut(), tt);
                    let white = m(BLACK, Rgb::of(d.white), self.dim);
                    let dusk = m(white, skin1, 0.62);
                    let all = poly(&[(-48.0, -30.0), (48.0, -30.0), (48.0, 24.0), (-48.0, 24.0)], true);
                    p.fill(&all, &lin((0.0, -20.0), (0.0, 20.0), &[(0.0, dusk, 1.0), (0.42, white, 1.0), (0.8, white, 1.0), (1.0, m(white, dusk, 0.5), 1.0)]));
                    // Roundness: corners turn away from the light.
                    p.fill(&all, &rad((0.0, 0.0), 38.5, &[(0.0, dusk, 0.0), (0.60, dusk, 0.0), (1.0, dusk, 0.95)]));
                    p.dot((-31.5, 8.8), 4.0, &rad((-31.5, 8.8), 4.0, &[(0.0, Rgb::of(d.skin[2]), 0.7), (1.0, Rgb::of(d.skin[2]), 0.0)]));
                    // Iris, turned slightly with the ball.
                    let (sx, sy) = (1.0 - 0.10 * e.gaze.0.abs(), 1.0 - 0.06 * e.gaze.1.abs());
                    p.fill(&path(|b| b.push_oval(Rect::from_xywh(g.0 - d.size.0 - 1.0, g.1 - d.size.1 - 0.6, d.size.0 * 2.0 + 2.0, d.size.1 * 2.0 + 1.8).expect("size"))), &flat(dusk, 0.55));
                    let (iw, ih) = (e.iris.width() as f32, e.iris.height() as f32);
                    let it = tt.pre_translate(g.0, g.1).pre_scale(sx * e.mirror / (2.0 * k), sy / (2.0 * k)).pre_translate(-iw * 0.5, -ih * 0.5);
                    let pp = PixmapPaint { quality: FilterQuality::Bilinear, ..Default::default() };
                    p.px.draw_pixmap(0, 0, e.iris.as_ref(), &pp, it, None);
                    // Shadow of the lid and lashes: dense at the lid, then a soft second step.
                    for (dy, a) in [(12.0, 0.10), (10.0, 0.12), (8.2, 0.15), (6.4, 0.18), (4.6, 0.22), (2.8, 0.25)] {
                        let mut s = up.clone();
                        s.extend(up.iter().rev().map(|q| (q.0, q.1 + dy * (1.0 - 0.4 * (q.0 / 39.0).powi(2)))));
                        p.fill(&poly(&s, true), &flat(m(lash, skin1, 0.25), a));
                    }
                    // Catchlights keep to the side of the lamp in both eyes and lag behind the iris.
                    let l = e.mirror;
                    let big = (g.0 * 0.9 - 6.2 * l * d.size.0 / 16.0, g.1 * 0.9 - 7.0 * d.size.1 / 19.0);
                    let z = d.size.1 / 19.0;
                    p.at(place(big, 0.35 * l, 4.4 * z, 5.9 * z), |p| p.dot((0.0, 0.0), 1.0, &flat(WHITE, 0.98 * self.dim.min(1.0))));
                    let small = (g.0 * 0.9 + 6.8 * l * d.size.0 / 16.0, g.1 * 0.9 + 7.6 * z);
                    if d.pupil == Pupil::Star {
                        star(&mut p, small, 4.6, 0.0, WHITE, 0.98);
                    } else {
                        p.at(place(small, 0.35 * l, 2.1 * z, 2.6 * z), |p| p.dot((0.0, 0.0), 1.0, &flat(WHITE, 0.9)));
                    }
                    p.dot((big.0 + 6.6 * l, big.1 - 1.2), 1.05 * z, &flat(WHITE, 0.75));
                    // Wet line on the lower lid.
                    let wet: Vec<P> = dn[12..34].iter().map(|q| (q.0, q.1 - 1.0)).collect();
                    p.fill(&ribbon(&wet, 0.0, |t| 0.9 * swell(t)), &flat(WHITE, 0.55));
                }
                mask.fill_path(&hole, FillRule::Winding, true, tt);
                ball.apply_mask(&mask);
                cv.draw_pixmap(x0 as i32, y0 as i32, ball.as_ref(), &PixmapPaint::default(), Transform::identity(), None);
            }
        }

        let mut p = Pen::new(cv.as_mut(), tf);
        if d.glow > 0.0 && shut < 0.9 {
            let c = m(Rgb::of(d.iris[(e.mirror > 0.0) as usize][1]), Rgb::of(d.iris[(e.mirror > 0.0) as usize][2]), 0.4);
            p.glow(g, 42.0, c, d.glow * (1.0 - shut));
        }
        // Lid seen when it comes down: skin between the crease and the lash line.
        let crease: Vec<P> = top.iter().zip(&up).map(|(a, b)| (a.0 * 0.97 + 0.6, lerp(a.1, b.1, 0.22) - 5.4 + 2.0 * (a.0 / 37.0).powi(2))).collect();
        if shut > 0.02 {
            let mut s = up.clone();
            s.extend(crease.iter().rev());
            let lit = m(BLACK, Rgb::of(d.skin[0]), self.dim);
            p.fill(&poly(&s, true), &lin((0.0, -24.0), (0.0, 16.0), &[(0.0, m(lit, skin1, 0.62), 1.0), (0.6, m(lit, skin1, 0.30), 1.0), (1.0, m(lit, skin1, 0.42), 1.0)]));
        }
        p.fill(&ribbon(&crease[5..41], 0.0, |t| 1.5 * swell(t)), &flat(m(skin1, lash, 0.55), 0.85));

        // Upper lash line: a brush stroke, thin at the nose, heavy over the outer third, drawn out into a wing.
        let mut stroke = up[1..].to_vec();
        let o = up[n];
        let wing = lerp(-6.5, 3.5, e.shut);
        stroke.extend(bez(o, (o.0 + 2.0, o.1 + 0.6), (o.0 + 6.0, o.1 + wing * 0.4), (o.0 + 12.0, o.1 + wing), 10).into_iter().skip(1));
        let heavy = if d.id == "frost" { 0.8 } else { 1.0 } * lerp(1.0, 0.72, e.shut);
        let w = move |t: f32| heavy * (1.3 + 5.6 * step(0.02, 0.36, t) + 1.7 * step(0.45, 0.78, t)) * (1.0 - step(0.80, 1.0, t)).powf(0.8) * step(-0.02, 0.05, t);
        p.fill(&ribbon(&stroke, -0.62, w), &flat(lash, 1.0));
        // Warm light bleeding into the ink along its upper edge, as painters do it.
        let warm = m(lash, Rgb::of(d.skin[2]), 0.55);
        let edge: Vec<P> = stroke.iter().enumerate().map(|(i, q)| (normal(&stroke, i), q, w(i as f32 / (stroke.len() - 1) as f32) * 0.66)).map(|(n, q, h)| (q.0 - n.0 * h, q.1 - n.1 * h)).collect();
        p.fill(&ribbon(&edge[4..30], 0.0, |t| 1.1 * swell(t)), &flat(warm, 0.8));
        // Single lashes: each its own length and curl; they swing down with the lid.
        for (i, &(t, l, a)) in [(0.44, 4.0, -1.25), (0.56, 5.6, -1.05), (0.67, 7.6, -0.88), (0.77, 9.4, -0.70), (0.86, 10.4, -0.50)].iter().enumerate() {
            let j = (t * n as f32) as usize;
            let nn = normal(&up, j);
            let h = w(t * n as f32 / stroke.len() as f32) * 0.62;
            let root = (up[j].0 - nn.0 * h, up[j].1 - nn.1 * h);
            let a = lerp(a, 0.55 + 0.05 * i as f32, e.shut);
            let l = l * lerp(1.0, 0.8, e.shut);
            let (c, tip) = (polar(root, a + 0.35, l * 0.55), polar(root, a - 0.12, l));
            p.fill(&ribbon(&bez(root, c, c, tip, 10), 0.0, |t| 2.5 * (1.0 - t)), &flat(lash, 1.0));
        }
        // Lower lashes: only the outer half, thin.
        p.fill(&ribbon(&dn[19..], 0.7, |t| 1.7 * step(0.0, 0.7, t)), &flat(m(lash, skin1, 0.15), 0.9));
        p.fill(&ribbon(&dn[3..20], 0.7, |t| 0.8 * swell(t)), &flat(m(lash, skin1, 0.55), 0.7));
        for (t, l) in [(0.60, 2.8), (0.70, 3.8), (0.80, 4.6), (0.89, 4.2)] {
            let q = dn[(t * n as f32) as usize];
            p.fill(&ribbon(&bez(q, (q.0 + 0.8, q.1 + l * 0.5), (q.0 + 1.6, q.1 + l * 0.8), (q.0 + 2.9, q.1 + l), 6), 0.0, |t| 1.2 * (1.0 - t)), &flat(lash, 0.9));
        }

        // Brow: hairs inside one tapered stroke, it drops a touch with the lid.
        let (by, slope, bw) = d.brow;
        let by = by - 1.6 * e.shut;
        let brow = bez((-36.0, -by + slope * 26.0), (-14.0, -by - 3.0 + slope * 8.0), (18.0, -by - 4.5 - slope * 16.0), (48.0, -by + 4.0 - slope * 18.0), 30);
        let bc = m(BLACK, m(Rgb::of(d.hair[0]), Rgb::of(d.hair[1]), 0.6), self.dim);
        p.fill(&ribbon(&brow, 0.0, |t| bw * 1.5 * step(-0.05, 0.16, t) * (1.0 - t).powf(0.55)), &flat(bc, 0.92));

        match d.mark {
            Mark::Mole if e.mirror > 0.0 => p.dot((30.0, 20.6), 1.25, &flat(m(skin1, BLACK, 0.55), 0.95)),
            Mark::Freckles => {
                for (x, y, r) in [(-24.0, 20.0, 0.7), (-16.0, 21.5, 0.9), (-31.0, 17.5, 0.6), (-8.0, 21.8, 0.6), (-36.0, 20.0, 0.8)] {
                    p.dot((x, y), r, &flat(m(skin1, Rgb::of(d.skin[2]), 0.3), 0.7));
                }
            }
            Mark::Scar if e.mirror > 0.0 => {
                let q = [(-15.0, -28.0), (-13.0, -21.0), (-9.5, -13.0)];
                let light = m(BLACK, Rgb::of(d.skin[0]), self.dim).lift(0.12);
                p.fill(&ribbon(&spline(&q, 8), 0.0, |t| 3.0 * swell(t)), &flat(light, 0.95));
                p.fill(&ribbon(&spline(&[(-7.0, 20.5), (-4.0, 24.0), (-1.0, 30.0)], 8), 0.0, |t| 2.6 * swell(t)), &flat(light, 0.9));
            }
            _ => {}
        }
    }
}
