//! Light, fire, ink… along the edges of a screen, in four strips so that the middle costs nothing.
//!
//! Every place on an edge has a colour, a brightness and a reach that are worked out once per frame; a pixel only looks
//! up how those fall off with its depth. Where two edges meet both speak, which rounds the corners by itself.
use crate::canvas::{hash, lerp, noise, step, svg, Rng, PI, TAU};
use crate::color::{Rgb, WHITE};
use mm_core::model::{Aura, AuraFlow, AuraShape, AuraSides};
use serde::Deserialize;
use std::path::Path as File;
use tiny_skia::*;

const LUT: usize = 512;
const TEX: usize = 256;

/// One little picture on a field of 64x64. Fills are `c1`..`c6`, the colours of the aura, or `#rrggbb`.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
pub struct Motif {
    pub id: String,
    #[serde(rename = "move")]
    pub way: String,
    pub paths: Vec<Piece>,
}
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
pub struct Piece {
    pub d: String,
    pub fill: String,
}

/// The pictures that ship with the app. A broken file means none.
pub fn motifs(dir: &File) -> Vec<Motif> {
    std::fs::read(dir.join("motifs.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}

struct Mote {
    /// Where on its way it began, how deep, how big, how fast, its own phase.
    at: f32,
    deep: f32,
    size: f32,
    pace: f32,
    phase: f32,
}

pub struct AuraFx {
    look: Aura,
    w: usize,
    h: usize,
    /// Depth of the strips and of the light in them.
    deep: usize,
    reach: f32,
    scale: f32,
    /// Side of the squares that share one value: 2 where the picture is soft.
    cell: usize,
    lut: Vec<[f32; 3]>,
    tex: Vec<f32>,
    motif: Vec<(Path, [u8; 3])>,
    way: String,
    motes: Vec<Mote>,
    now: f32,
    cols: Cols,
    /// One entry per dot, square or drop, for shapes made of those.
    grid: Vec<[f32; 4]>,
    /// Shapes whose outline never moves are worked out once; a frame only colours them.
    masks: Vec<(Area, Vec<Spot>)>,
}

/// A place in a strip that is never empty.
#[derive(Clone, Copy)]
struct Spot {
    at: u32,
    col: u32,
    a: u8,
    du: u8,
    hot: u8,
}

#[derive(Default)]
struct Cols {
    u: Vec<f32>,
    gain: Vec<f32>,
    a: Vec<f32>,
    b: Vec<f32>,
}

/// What one edge says about one pixel: how solid, where in the colours, how white.
type Say = (f32, f32, f32);

fn tile(tex: &[f32], x: f32, y: f32) -> f32 {
    let (xi, yi) = (x.floor(), y.floor());
    let (fx, fy) = (x - xi, y - yi);
    let m = TEX - 1;
    let (x0, y0) = (xi as i32 as usize & m, yi as i32 as usize & m);
    let (x1, y1) = ((x0 + 1) & m, (y0 + 1) & m);
    lerp(lerp(tex[y0 * TEX + x0], tex[y0 * TEX + x1], fx), lerp(tex[y1 * TEX + x0], tex[y1 * TEX + x1], fx), fy)
}

/// Three octaves of value noise that repeat without a seam.
fn texture() -> Vec<f32> {
    let grid = |x: i32, y: i32, n: i32| hash(x.rem_euclid(n) + n * 7, y.rem_euclid(n) + n * 13);
    let layer = |x: f32, y: f32, n: i32| {
        let (xi, yi) = (x.floor(), y.floor());
        let s = |t: f32| t * t * (3.0 - 2.0 * t);
        let (fx, fy, xi, yi) = (s(x - xi), s(y - yi), xi as i32, yi as i32);
        lerp(lerp(grid(xi, yi, n), grid(xi + 1, yi, n), fx), lerp(grid(xi, yi + 1, n), grid(xi + 1, yi + 1, n), fx), fy)
    };
    let mut v = Vec::with_capacity(TEX * TEX);
    for y in 0..TEX {
        for x in 0..TEX {
            let at = |n: i32| layer(x as f32 * n as f32 / TEX as f32, y as f32 * n as f32 / TEX as f32, n);
            v.push((at(16) * 0.55 + at(32) * 0.3 + at(64) * 0.15).clamp(0.0, 1.0));
        }
    }
    v
}

/// Left, top, width, height on the monitor.
type Area = (usize, usize, usize, usize);

/// Somebody who wants the formula of a shape; a trait because a closure cannot take another one without a detour per pixel.
trait With {
    fn take(self, fx: &AuraFx, say: impl Fn(usize, f32, f32) -> Say);
}
struct Fill<'a> {
    out: &'a mut [u8],
    area: Area,
}
impl With for Fill<'_> {
    fn take(self, fx: &AuraFx, say: impl Fn(usize, f32, f32) -> Say) {
        fx.visit(self.area, true, say, |at, col, v| fx.put(self.out, self.area.2, at, col, v));
    }
}
struct Trace<'a> {
    spots: &'a mut Vec<Spot>,
    area: Area,
}
impl With for Trace<'_> {
    fn take(self, fx: &AuraFx, say: impl Fn(usize, f32, f32) -> Say) {
        let b = |x: f32| (x.clamp(0.0, 1.0) * 255.0 + 0.5) as u8;
        fx.visit(self.area, false, say, |at, col, (a, du, hot)| self.spots.push(Spot { at: at as u32, col: col as u32, a: b(a), du: b(du - du.floor()), hot: b(hot) }));
    }
}

/// Shapes worked out for every other pixel get the ones between from their neighbours; copies would show as stairs.
fn soften(out: &mut [u8], w: usize) {
    let mean = |a: u8, b: u8| ((a as u16 + b as u16) >> 1) as u8;
    let line = w * 4;
    for row in out.chunks_exact_mut(line * 2) {
        for x in (4..line.saturating_sub(4)).step_by(8) {
            for k in x..x + 4 {
                row[k] = mean(row[k - 4], row[k + 4]);
            }
        }
    }
    let rows = out.len() / line;
    for y in (1..rows.saturating_sub(1)).step_by(2) {
        let (above, rest) = out[(y - 1) * line..(y + 2) * line].split_at_mut(line);
        let (here, below) = rest.split_at_mut(line);
        for ((h, a), b) in here.iter_mut().zip(above.iter()).zip(below.iter()) {
            *h = mean(*a, *b);
        }
    }
}

impl AuraFx {
    /// `w` x `h` is the monitor in pixels, `scale` its dpi over 96.
    pub fn new(a: &Aura, known: &[Motif], w: u32, h: u32, scale: f32) -> Option<AuraFx> {
        if !a.enabled || w < 320 || h < 240 || w > 16384 || h > 16384 {
            return None;
        }
        let reach = (a.width * scale).clamp(12.0, 400.0);
        let motif = known.iter().find(|m| m.id == a.motif && !a.motif.is_empty());
        let least = match motif { Some(m) if m.way == "sit" => 104.0 * scale, Some(_) => 60.0 * scale, None => 0.0 };
        let deep = (reach.max(least).ceil() as usize).min(h as usize / 3).next_multiple_of(4);
        use AuraShape::*;
        let cell = match a.shape { Glow | Smoke | Flame | Wave | Ribbon => 2, _ => 1 };
        let colors: Vec<Rgb> = a.colors.iter().map(|c| Rgb::hex(c, WHITE)).collect();
        let lut = (0..LUT)
            .map(|i| {
                let x = i as f32 / LUT as f32 * colors.len() as f32;
                let (k, f) = (x as usize % colors.len(), x.fract());
                let c = colors[k].mix(colors[(k + 1) % colors.len()], f);
                [c.0, c.1, c.2]
            })
            .collect();
        let pieces = motif.map_or(vec![], |m| {
            m.paths
                .iter()
                .take(12)
                .map(|p| {
                    let c = match p.fill.strip_prefix('c').and_then(|n| n.parse::<usize>().ok()) {
                        Some(n) => colors[n.saturating_sub(1) % colors.len()],
                        None => Rgb::hex(&p.fill, WHITE),
                    };
                    // The buffer is blue first.
                    (svg(&p.d), [c.2, c.1, c.0].map(|v| (v * 255.0).round() as u8))
                })
                .collect()
        });
        let way = motif.map_or(String::new(), |m| m.way.clone());
        let mut rng = Rng::new(a.motif.bytes().fold(7u64, |h, b| h.wrapping_mul(31).wrapping_add(b as u64)));
        let round = 2.0 * (w + h) as f32;
        let many = if way == "sit" { 4 + (a.motif_amount * 14.0) as usize } else { (a.motif_amount * round / (150.0 * scale)).ceil() as usize };
        let motes = (0..if pieces.is_empty() { 0 } else { many.clamp(1, 60) })
            .map(|i| Mote { at: (i as f32 + rng.f()) / many as f32, deep: rng.f(), size: rng.r(0.7, 1.35), pace: rng.r(0.65, 1.4), phase: rng.r(0.0, TAU) })
            .collect();
        Some(AuraFx { look: a.clone(), w: w as usize, h: h as usize, deep, reach, scale, cell, lut, tex: texture(), motif: pieces, way, motes, now: 0.0, cols: Cols::default(), grid: vec![], masks: vec![] })
    }

    /// Top, bottom, left, right: `x, y, width, height` on the monitor. Unused sides are left out.
    pub fn strips(&self) -> Vec<Area> {
        let (w, h, d) = (self.w, self.h, self.deep);
        let s = [(0, 0, w, d), (0, h - d, w, d), (0, d, d, h - 2 * d), (w - d, d, d, h - 2 * d)];
        let on = match self.look.sides {
            AuraSides::All | AuraSides::Corners => [true; 4],
            AuraSides::Ends => [true, true, false, false],
            // The short pieces of the ends that belong to the sides.
            AuraSides::Sides | AuraSides::Arch => [true; 4],
            AuraSides::Bottom => [false, true, false, false],
            AuraSides::Top => [true, false, false, false],
        };
        s.into_iter().zip(on).filter(|(_, o)| *o).map(|(s, _)| s).collect()
    }

    /// Frames per second it wants; 0 stands still.
    pub fn fps(&self) -> u32 {
        use {AuraFlow::*, AuraShape::*};
        let still = self.look.flow == Still && (self.motes.is_empty() || self.way == "sit");
        match self.look.shape {
            Flame | Bars => 24,
            Bolt => 12,
            Glow | Line | Brush | Frost | Petals | Thorn if still => 0,
            Drip | Pixel | Dots => 12,
            Smoke if still => 12,
            _ if self.look.flow == Breathe && self.motes.is_empty() => 15,
            _ => 20,
        }
    }

    pub fn wants_sound(&self) -> bool {
        self.look.flow == AuraFlow::Sound || self.look.shape == AuraShape::Bars
    }

    fn len(&self) -> usize {
        2 * (self.w + self.h)
    }

    /// Works out everything that depends on the place along the edge. Call once per frame, before `paint`.
    pub fn step(&mut self, ms: u64, level: f32, bins: &[f32]) {
        let t = (ms % 7_200_000) as f32 / 1000.0;
        let v = self.look.speed;
        let len = self.len();
        let n = len.div_ceil(self.cell);
        let (w, h, all) = (self.w as f32, self.h as f32, len as f32);
        let mut c = std::mem::take(&mut self.cols);
        for x in [&mut c.u, &mut c.gain, &mut c.a, &mut c.b] {
            x.resize(n, 0.0);
        }
        let turns = if self.look.colors.len() <= 3 { 2.0 } else { 1.0 };
        let beat = { let x = (t * v * 1.2).fract(); (1.0 - x).powi(3) * step(0.0, 0.06, x) };
        let sc = self.scale;
        // A frequency along the edge that closes on itself after one round.
        let ring = |per: f32| (all / (per * sc)).round().max(1.0) / all;
        let lattice = |s: f32, f: f32, seed: f32| { let k = f * all; let x = s * f; let a = noise(x, seed); let e = (x - (k - 1.0)).clamp(0.0, 1.0); lerp(a, noise(0.0, seed), e) };
        for i in 0..n {
            let s = ((i * self.cell) as f32 + self.cell as f32 * 0.5).min(all - 1.0);
            let k = s / all;
            c.u[i] = match self.look.flow {
                AuraFlow::Swap => t * v * 0.12,
                AuraFlow::Run | AuraFlow::Chase => k * turns - t * v * 0.09,
                _ => k * turns,
            };
            let mut g = match self.look.flow {
                AuraFlow::Breathe => 0.72 + 0.28 * (t * v * 1.6).sin(),
                AuraFlow::Chase => {
                    // Two comets on opposite sides.
                    let x = (k * 2.0 - t * v * 0.16).rem_euclid(1.0);
                    0.1 + 0.95 * x.powi(3) * (1.0 - step(0.985, 1.0, x))
                }
                AuraFlow::Shimmer => 0.35 + 0.8 * step(0.3, 0.75, tile(&self.tex, s * ring(9.0), t * v * 9.0)),
                AuraFlow::Pulse => 0.5 + 0.55 * beat,
                AuraFlow::Sound => 0.42 + 0.7 * level,
                _ => 1.0,
            };
            let near = |from: f32, to: f32| (s - from).min(to - s);
            g *= match self.look.sides {
                AuraSides::All => 1.0,
                AuraSides::Ends => step(-2.0, 2.0, near(0.0, w).max(near(w + h, 2.0 * w + h))),
                AuraSides::Sides => step(-2.0, 2.0, near(w, w + h).max(near(2.0 * w + h, all))),
                AuraSides::Bottom => step(-2.0, 2.0, near(w + h, 2.0 * w + h)),
                AuraSides::Top => step(-2.0, 2.0, near(0.0, w)),
                // Dies away above a taskbar that is part of the picture.
                AuraSides::Arch => step(24.0 * sc, 190.0 * sc, (w + h - s).max(s - (2.0 * w + h))),
                AuraSides::Corners => {
                    let d = [0.0, w, w + h, 2.0 * w + h, all].iter().fold(f32::MAX, |m, q| m.min((s - q).abs()));
                    (1.0 - d / (h * 0.42)).clamp(0.0, 1.0).powf(1.4)
                }
            };
            c.gain[i] = g * self.look.strength;
            let r = self.reach;
            let swing = |f: f32, p: f32| (s * ring(f) * TAU + p).sin();
            (c.a[i], c.b[i]) = match self.look.shape {
                AuraShape::Glow => (r * if self.look.flow == AuraFlow::Sound { 0.6 + 0.5 * level } else { 1.0 }, 0.0),
                AuraShape::Flame => (r * (0.35 + 0.75 * tile(&self.tex, s * ring(5.0), t * v * 7.0)), 0.0),
                AuraShape::Wave => (swing(420.0, t * v * 1.3) * 0.5 + swing(190.0, -t * v * 1.9) * 0.3, swing(330.0, -t * v) * 0.5 + swing(140.0, t * v * 1.5) * 0.25),
                AuraShape::Ribbon => (swing(700.0, t * v * 0.9) * 0.6 + swing(260.0, t * v * 0.5) * 0.25, swing(520.0, -t * v * 0.7)),
                AuraShape::Bolt => {
                    let tick = (t * (3.0 + v * 6.0)).floor();
                    let on = step(0.42, 0.6, lattice(s, ring(260.0), tick + 90.5));
                    c.gain[i] *= 0.3 + on;
                    (r * (0.12 + 0.6 * lattice(s, ring(46.0), tick) + 0.22 * lattice(s, ring(13.0), tick + 7.3)), 0.0)
                }
                AuraShape::Brush => (r * (0.35 + 0.65 * lattice(s, ring(130.0), 3.7)) * (0.9 + 0.1 * lattice(s, ring(7.0), 1.2)), 0.0),
                AuraShape::Frost => {
                    let ridge = |f: f32, seed: f32| 1.0 - (lattice(s, ring(f), seed) * 2.0 - 1.0).abs();
                    (r * (0.12 + 0.7 * ridge(70.0, 5.5).powi(2) + 0.3 * ridge(24.0, 9.1).powi(2)), 0.0)
                }
                AuraShape::Bars => {
                    let id = (s / (12.0 * sc)) as usize;
                    let heard = if bins.is_empty() { 0.0 } else { let m = bins.len() * 2; let q = id % m; bins[if q < bins.len() { q } else { m - 1 - q }] };
                    let idle = 0.12 + 0.14 * noise(id as f32 * 0.35, t * v * 1.6);
                    (r * (idle + 0.85 * heard).min(1.0), 0.0)
                }
                AuraShape::Thorn => (r * (0.16 + 0.07 * swing(330.0, 0.0)), 0.0),
                AuraShape::Drip => (r * 0.13 + 2.5 * sc * swing(260.0, 0.0), 0.0),
                AuraShape::Scan => {
                    let head = (((s * ring(900.0) - t * v * 0.4).rem_euclid(1.0) - 0.5).abs() * 2.0).powi(14);
                    c.gain[i] *= 0.85 + 0.8 * head;
                    (r, head * 0.5)
                }
                _ => (r, 0.0),
            };
        }
        self.cols = c;
        self.now = t;
        self.tabulate();
        if self.fixed() && self.masks.is_empty() {
            let list = self.strips();
            self.masks = list.into_iter().map(|a| (a, self.trace(a))).collect();
        }
    }

    fn fixed(&self) -> bool {
        use AuraShape::*;
        matches!(self.look.shape, Line | Brush | Frost | Petals | Thorn | Scan) || (self.look.shape == Glow && self.look.flow != AuraFlow::Sound)
    }

    /// Side of a dot or square, or the room of a drop.
    fn pitch(&self) -> f32 {
        let all = self.len() as f32;
        let want = match self.look.shape { AuraShape::Dots => 15.0, AuraShape::Pixel => 11.0, _ => 30.0 };
        all / (all / (want * self.scale)).round()
    }

    fn tabulate(&mut self) {
        let (p, r, t, v) = (self.pitch(), self.reach, self.now, self.look.speed);
        let n = (self.len() as f32 / p).round() as i32;
        let rows = (r / p).ceil() as i32;
        self.grid.clear();
        match self.look.shape {
            AuraShape::Dots => {
                for ri in 0..rows {
                    let k = 1.0 - (ri as f32 + 0.5) * p / r;
                    for ci in 0..n {
                        let hsh = hash(ci, ri);
                        let tw = 0.55 + 0.45 * (hsh * TAU * 3.0 + t * v * 2.4).sin();
                        self.grid.push([p * 0.47 * k.max(0.0).sqrt() * (0.45 + 0.55 * tw), 0.4 + 0.6 * tw, hsh * 0.35, (tw - 0.8).max(0.0)]);
                    }
                }
            }
            AuraShape::Pixel => {
                for ri in 0..rows {
                    let k = (1.0 - ri as f32 * p / r).max(0.0);
                    for ci in 0..n {
                        let hsh = hash(ci, ri);
                        let tick = t * v * 1.4 + hsh * 9.0;
                        let lit = lerp(hash(ci + tick as i32 * 31, ri + 3), hash(ci + (tick as i32 + 1) * 31, ri + 3), step(0.6, 1.0, tick.fract()));
                        self.grid.push([step(1.0 - k.powf(0.8), 1.15 - k.powf(0.8), lit) * (0.55 + 0.45 * k), hsh * 0.7, (lit - 0.85).max(0.0) * 2.0, 0.0]);
                    }
                }
            }
            AuraShape::Drip => {
                for id in 0..n {
                    let hsh = hash(id, 77);
                    let long = if hsh < 0.3 { 0.0 } else { r * (0.2 + 0.72 * (hsh - 0.3) / 0.7) * (0.8 + 0.2 * (t * v * 0.8 + hsh * 40.0).sin()) };
                    self.grid.push([long, p * (0.16 + 0.16 * hash(id, 5)), (id as f32 + 0.5 + (hash(id, 9) - 0.5) * 0.4) * p, 0.0]);
                }
            }
            _ => {}
        }
    }

    /// Asks both edges about every place of a strip and hands over what is not empty: offset, column, alpha, colour, white.
    fn visit(&self, area: Area, gained: bool, say: impl Fn(usize, f32, f32) -> Say, mut put: impl FnMut(usize, usize, Say)) {
        let (x0, y0, w, h) = area;
        let (sw, sh, q) = (self.w, self.h, self.cell);
        let (deep, half) = (self.deep, q as f32 * 0.5);
        let n = self.cols.u.len() - 1;
        // Top, bottom, left, right: a silent edge must not win a corner.
        let on = match self.look.sides {
            AuraSides::All | AuraSides::Corners => [true; 4],
            AuraSides::Ends => [true, true, false, false],
            AuraSides::Sides => [false, false, true, true],
            AuraSides::Arch => [true, false, true, true],
            AuraSides::Bottom => [false, true, false, false],
            AuraSides::Top => [true, false, false, false],
        };
        for y in (0..h).step_by(q) {
            let sy = y0 + y;
            let (top, bottom) = (on[0] && sy < deep, on[1] && sy + deep >= sh);
            for x in (0..w).step_by(q) {
                let sx = x0 + x;
                let (mut alpha, mut loud, mut du, mut hot, mut col) = (0.0f32, 0.0f32, 0.0f32, 0.0f32, 0);
                let mut hear = |s: usize, d: usize| {
                    let i = (s / q).min(n);
                    let g = if gained { self.cols.gain[i] } else { 1.0 };
                    if g < 0.004 {
                        return;
                    }
                    let (a, u, white) = say(i, s as f32 + half, d as f32 + half);
                    let a = (a * g).clamp(0.0, 1.0);
                    // The louder edge names the colour; ties sit on the diagonal, where both have nearly the same.
                    if a > loud {
                        (loud, du, hot, col) = (a, u, white, i);
                    }
                    alpha = 1.0 - (1.0 - alpha) * (1.0 - a);
                };
                if top {
                    hear(sx, sy);
                }
                if bottom {
                    hear(sw + sh + (sw - 1 - sx), sh - 1 - sy);
                }
                if on[2] && sx < deep {
                    hear(2 * sw + sh + (sh - 1 - sy), sx);
                }
                if on[3] && sx + deep >= sw {
                    hear(sw + sy, sw - 1 - sx);
                }
                if alpha >= 0.003 {
                    put(y * w + x, col, (alpha, du, hot));
                }
            }
        }
    }

    fn put(&self, out: &mut [u8], w: usize, at: usize, col: usize, (alpha, du, hot): Say) {
        let u = self.cols.u[col] + du;
        // Not `floor`: without SSE4 that is a call, half a million times per frame.
        let turn = u - u as i32 as f32;
        let c = &self.lut[((if turn < 0.0 { turn + 1.0 } else { turn }) * LUT as f32) as usize % LUT];
        let k = alpha * 255.0;
        let m = |v: f32| ((v + (1.0 - v) * hot) * k + 0.5) as i32 as u8;
        self.stamp(out, w, at, [m(c[2]), m(c[1]), m(c[0]), (k + 0.5) as u8]);
    }

    fn stamp(&self, out: &mut [u8], w: usize, at: usize, px: [u8; 4]) {
        out[at * 4..at * 4 + 4].copy_from_slice(&px);
        if self.cell == 2 {
            let end = out.len();
            for o in [at + 1, at + w, at + w + 1] {
                // An odd width or height leaves half a square at the end.
                if o * 4 + 4 <= end && (at % w + 1 < w || o == at + w) {
                    out[o * 4..o * 4 + 4].copy_from_slice(&px);
                }
            }
        }
    }

    /// The outline of a shape that never moves.
    fn trace(&self, area: Area) -> Vec<Spot> {
        let mut spots = Vec::new();
        self.form(Trace { spots: &mut spots, area });
        spots
    }

    /// Paints one of `strips` into `out`, rows of premultiplied BGRA without padding.
    pub fn paint(&self, out: &mut [u8], area: Area) -> bool {
        if out.len() < area.2 * area.3 * 4 || self.cols.u.is_empty() {
            return false;
        }
        let out = &mut out[..area.2 * area.3 * 4];
        out.fill(0);
        if let Some((_, spots)) = self.masks.iter().find(|m| m.0 == area) {
            let scan = self.look.shape == AuraShape::Scan;
            // Whole numbers: half a million of these per frame.
            let lut: Vec<[u32; 3]> = self.lut.iter().map(|c| [c[2], c[1], c[0]].map(|v| (v * 255.0 + 0.5) as u32)).collect();
            let cols: Vec<(u32, u32, u32)> = (0..self.cols.u.len())
                .map(|i| (((self.cols.u[i] - self.cols.u[i].floor()) * 65536.0) as u32, (self.cols.gain[i].min(1.5) * 256.0) as u32, (self.cols.b[i].clamp(0.0, 1.0) * 255.0) as u32))
                .collect();
            for s in spots {
                let (u, gain, white) = cols[s.col as usize];
                let a = ((s.a as u32 * gain) >> 8).min(255);
                if a == 0 {
                    continue;
                }
                let hot = if scan { white } else { s.hot as u32 };
                let c = lut[((u + s.du as u32 * 257) >> 7) as usize % LUT];
                let m = |v: u32| ((v * 255 + (255 - v) * hot) * a / 65025) as u8;
                self.stamp(out, area.2, s.at as usize, [m(c[0]), m(c[1]), m(c[2]), a as u8]);
            }
        } else {
            self.form(Fill { out, area });
        }
        if self.cell == 2 {
            soften(out, area.2);
        }
        self.scatter(out, area);
        true
    }

    /// Hands the formula of the shape to `with`.
    fn form(&self, with: impl With) {
        let (t, v, r, sc) = (self.now, self.look.speed, self.reach, self.scale);
        let all = self.len() as f32;
        // The noise picture repeats after TEX, so the round trip has to be a multiple of that.
        let loops = |per: f32| (all / (per * sc) / TEX as f32).ceil().max(1.0) * TEX as f32 / all;
        let (a, b) = (&self.cols.a, &self.cols.b);
        let tex = &self.tex;
        let edge = |x: f32| (x + 0.5).clamp(0.0, 1.0);
        match self.look.shape {
            AuraShape::Glow => with.take(self, |i, _, d| {
                let k = 1.0 - d / a[i];
                if k <= 0.0 { return (0.0, 0.0, 0.0) }
                let k2 = k * k;
                (k2 * (0.55 + 0.45 * k), 0.0, (1.0 - d / (5.0 * sc)).max(0.0) * 0.35)
            }),
            AuraShape::Line => with.take(self, |_, _, d| {
                let e = (d - 5.0 * sc).abs() / sc;
                let halo = (1.0 - d / r).max(0.0);
                ((2.1 - e).clamp(0.0, 1.0) + halo * halo * 0.62, 0.0, (1.5 - e).clamp(0.0, 0.6))
            }),
            AuraShape::Flame => {
                let (f, f2) = (loops(2.6), loops(1.2));
                with.take(self, |i, s, d| {
                    let k = d / a[i];
                    if k > 1.5 { return (0.0, 0.0, 0.0) }
                    let q = d / sc;
                    let n = tile(tex, s * f, q * 0.22 - t * v * 26.0) * 0.65 + tile(tex, s * f2, q * 0.45 - t * v * 44.0) * 0.35;
                    let x = 1.0 - k + (n - 0.5) * (0.5 + 1.6 * k);
                    (step(0.02, 0.45, x), (1.0 - x.clamp(0.0, 1.0)) * 0.6, step(0.85, 1.25, x) * 0.5)
                })
            }
            AuraShape::Smoke => {
                let (f, f2) = (loops(7.0), loops(3.0));
                with.take(self, |_, s, d| {
                    let k = 1.0 - d / r;
                    if k <= 0.0 { return (0.0, 0.0, 0.0) }
                    let q = d / sc;
                    let n = tile(tex, s * f + t * v * 2.0, q * 0.14 - t * v * 2.4) * 0.6 + tile(tex, s * f2 - t * v * 3.0, q * 0.3 - t * v * 4.0) * 0.4;
                    let x = step(0.62 - 0.45 * k, 0.95 - 0.35 * k, n + 0.12);
                    (x * (k * 2.2).min(1.0), (n - 0.5) * 0.6, 0.0)
                })
            }
            AuraShape::Wave => with.take(self, |i, _, d| {
                let q = 1.0 / sc.max(0.5);
                let tops = [r * (0.76 + 0.24 * a[i]), r * (0.52 + 0.24 * b[i]), r * (0.3 - 0.2 * a[i])];
                let (mut al, mut u, mut hot) = (0.0f32, 0.0, 0.0f32);
                for (j, top) in tops.iter().enumerate() {
                    let x = (top - d) * q;
                    let body = edge(x * 0.5) * (0.42 + 0.2 * j as f32);
                    if body > 0.0 {
                        u = j as f32 * 0.24;
                        al = 1.0 - (1.0 - al) * (1.0 - body);
                        let crest = (1.0 - (x - 1.5).abs() / 2.0).max(0.0);
                        hot = hot.max(crest * 0.5);
                        al = al.max(crest * 0.9);
                    }
                }
                (al, u, hot)
            }),
            AuraShape::Ribbon => with.take(self, |i, _, d| {
                let (mut al, mut u, mut hot) = (0.0f32, 0.0, 0.0);
                for (j, (c, th)) in [(0.3 + 0.2 * a[i], 0.1 + 0.09 * b[i]), (0.5 - 0.3 * b[i], 0.12 - 0.09 * a[i]), (0.42 + 0.34 * a[i] * b[i], 0.05 + 0.05 * a[i].abs())].into_iter().enumerate() {
                    let half = (th * r).max(1.2 * sc);
                    let x = (d - c * r) / half;
                    if x.abs() >= 1.0 + 1.0 / half { continue }
                    let body = edge((1.0 - x.abs()) * half * 0.5) * 0.85;
                    if body > 0.01 {
                        // One face catches the light, the other turns away.
                        (u, hot) = (j as f32 * 0.31, (0.5 - x * 0.5).powi(3) * 0.45);
                        al = 1.0 - (1.0 - al) * (1.0 - body);
                    }
                }
                let halo = (1.0 - d / r).max(0.0);
                (al.max(halo * halo * 0.25), u, hot)
            }),
            AuraShape::Bolt => with.take(self, |i, _, d| {
                let j = (i + 1).min(a.len() - 1);
                // The slope keeps a steep stroke as thick as a flat one.
                let slope = (a[j] - a[i]).abs();
                let e = (d - a[i]).abs() / (1.0 + slope * slope).sqrt() / sc;
                let core = (2.6 - e).clamp(0.0, 1.0);
                let halo = (1.0 - e / 16.0).max(0.0);
                let floor = (1.0 - d / (r * 0.5)).max(0.0);
                (core.max(halo * halo * 0.62).max(floor * floor * 0.5), e * 0.01, core * 0.75)
            }),
            AuraShape::Brush => {
                let f = loops(9.0);
                with.take(self, |i, s, d| {
                    let k = d / a[i];
                    let dry = tile(tex, s * f, d / sc * 1.7);
                    let fine = tile(tex, s * f * 4.0, d / sc * 3.1 + 40.0);
                    let x = 1.0 - k + (dry - 0.5) * 0.7;
                    (step(0.0, 0.1, x) * (0.62 + 0.38 * step(0.25, 0.45, fine + (1.0 - k) * 0.4)), dry * 0.25, 0.0)
                })
            }
            AuraShape::Dots => {
                let p = self.pitch();
                let n = (all / p).round() as usize;
                with.take(self, |_, s, d| {
                    let (ci, ri) = ((s / p) as usize, (d / p) as usize);
                    let Some(g) = self.grid.get(ri * n + ci.min(n - 1)) else { return (0.0, 0.0, 0.0) };
                    let (dx, dy) = (s - (ci as f32 + 0.5) * p, d - (ri as f32 + 0.5) * p);
                    (edge(g[0] - (dx * dx + dy * dy).sqrt()) * g[1], g[2], g[3])
                })
            }
            AuraShape::Scan => with.take(self, |_, _, d| {
                let k = 1.0 - d / r;
                if k <= 0.0 {
                    return (0.0, 0.0, 0.0);
                }
                (k.powf(0.95) * if (d / sc) as i32 % 4 < 2 { 1.0 } else { 0.22 }, k * 0.15, 0.0)
            }),
            AuraShape::Frost => {
                let f = loops(2.0);
                with.take(self, |i, s, d| {
                    let k = d / a[i];
                    let haze = (1.0 - d / r).max(0.0);
                    if k >= 1.0 { return (haze * haze * 0.18, 0.1, 0.4) }
                    let q = d / sc * 0.5;
                    let n = (tile(tex, s * f + q, q + 11.0) - tile(tex, s * f - q, q + 70.0)).abs();
                    let vein = 1.0 - step(0.0, 0.035, n);
                    let rim = 1.0 - step(0.0, 3.0 * sc, a[i] - d);
                    ((0.3 + 0.35 * (1.0 - k) + 0.4 * vein + 0.5 * rim).min(1.0), k * 0.3, 0.15 + 0.5 * vein.max(rim))
                })
            }
            AuraShape::Drip => {
                let p = self.pitch();
                let n = self.grid.len() as i32;
                with.take(self, |i, s, d| {
                    let mut e = a[i] - d;
                    let mut gloss = 0.0f32;
                    let c = (s / p) as i32;
                    for id in (c - 1).max(0)..=(c + 1).min(n - 1) {
                        let [long, half, at, _] = self.grid[id as usize];
                        let x = s - at;
                        if long <= d || x.abs() > half * 2.0 {
                            continue;
                        }
                        // Wide where it leaves the edge, a round bead at the end.
                        let foot = (1.0 - d / (long * 0.5)).max(0.0);
                        let tip = long - half;
                        e = e.max(if d < tip { half * (0.72 + 0.9 * foot * foot) - x.abs() } else { half - (x * x + (d - tip) * (d - tip)).sqrt() });
                        gloss = gloss.max((1.0 - ((x + half * 0.35).abs() + (d - tip).abs() * 0.18) / (half * 0.35)).clamp(0.0, 1.0));
                    }
                    (edge(e) * 0.95, d / r * 0.35, gloss * 0.6 * edge(e - 1.0))
                })
            }
            AuraShape::Pixel => {
                let p = self.pitch();
                let n = (all / p).round() as usize;
                with.take(self, |_, s, d| {
                    let (ci, ri) = ((s / p) as usize, (d / p) as usize);
                    if s - ci as f32 * p < sc || d - ri as f32 * p < sc {
                        return (0.0, 0.0, 0.0);
                    }
                    self.grid.get(ri * n + ci.min(n - 1)).map_or((0.0, 0.0, 0.0), |g| (g[0], g[1], g[2]))
                })
            }
            AuraShape::Bars => with.take(self, |i, s, d| {
                let p = 12.0 * sc;
                let x = s % p;
                if x < 3.0 * sc { return (0.0, 0.0, 0.0) }
                (edge(a[i] - d) * 0.92 + (1.0 - d / (r * 0.3)).max(0.0) * 0.15, d / r * 0.4, (1.0 - (a[i] - d).abs() / (3.0 * sc)).max(0.0) * 0.55)
            }),
            AuraShape::Petals => {
                let p = all / (all / (r * 0.95)).round();
                with.take(self, |_, s, d| {
                    let row = |off: f32, tall: f32| {
                        let x = ((s / p + off).rem_euclid(1.0) - 0.5) * 2.0;
                        let round = (1.0 - x * x).max(0.0).sqrt();
                        (r * tall * (0.35 + 0.65 * round) * (1.0 - 0.1 * (1.0 - (x.abs() * 7.0).min(1.0))) - d, x)
                    };
                    let (back, front) = (row(0.5, 0.98), row(0.0, 0.72));
                    let (e, x, u) = if front.0 > 0.0 { (front.0, front.1, 0.0) } else { (back.0, back.1, 0.33) };
                    let vein = (1.0 - x.abs() * p * 0.5 / (1.3 * sc)).clamp(0.0, 1.0) * 0.35;
                    let rim = (1.0 - e / (3.0 * sc)).clamp(0.0, 1.0) * 0.5;
                    (edge(e) * (0.72 + 0.25 * d / r), u + d / r * 0.18, vein.max(rim))
                })
            }
            AuraShape::Thorn => {
                let p = all / (all / (44.0 * sc)).round();
                with.take(self, |i, s, d| {
                    let vine = a[i];
                    let thick = (r * 0.07).max(2.0 * sc);
                    let mut e = thick - (d - vine).abs();
                    let c = (s / p).floor() as i32;
                    for j in -1..=1 {
                        let hsh = hash(c + j, 21);
                        let lean = (hsh - 0.5) * p * 0.9;
                        let long = r * (0.35 + 0.5 * hash(c + j, 4));
                        let k = (d - vine) / long;
                        if !(0.0..1.0).contains(&k) { continue }
                        let x = s - ((c + j) as f32 + 0.5) * p - lean * k * k;
                        e = e.max(p * 0.13 * (1.0 - k).powf(1.25) - x.abs());
                    }
                    let haze = (1.0 - d / (r * 0.7)).max(0.0);
                    (edge(e).max(haze * haze * 0.45), d / r * 0.4, (e / thick - 0.4).clamp(0.0, 0.3))
                })
            }
        }
    }

    /// Where a point of the round trip lies on the screen, `d` deep, and the angle of its edge.
    fn spot(&self, s: f32, d: f32) -> (f32, f32, f32) {
        let (w, h) = (self.w as f32, self.h as f32);
        let s = s.rem_euclid(2.0 * (w + h));
        if s < w {
            (s, d, 0.0)
        } else if s < w + h {
            (w - d, s - w, PI * 0.5)
        } else if s < 2.0 * w + h {
            (w - (s - w - h), h - d, PI)
        } else {
            (d, h - (s - 2.0 * w - h), PI * 1.5)
        }
    }

    fn scatter(&self, out: &mut [u8], area: Area) {
        if self.motif.is_empty() {
            return;
        }
        let Some(mut px) = PixmapMut::from_bytes(out, area.2 as u32, area.3 as u32) else { return };
        let (t, v, sc) = (self.now, self.look.speed, self.scale);
        let (w, h, all, deep) = (self.w as f32, self.h as f32, self.len() as f32, self.deep as f32);
        for (i, m) in self.motes.iter().enumerate() {
            let mut size = 33.0 * sc * m.size;
            let life = |x: f32| (x * 6.0).min((1.0 - x) * 6.0).clamp(0.0, 1.0);
            let room = (deep - size).max(1.0);
            let (x, y, turn, alpha) = match self.way.as_str() {
                "sit" => {
                    let corner = i < 4;
                    size = sc * if corner { 92.0 } else { 38.0 * m.size };
                    let s = if corner { [0.0, w, w + h, 2.0 * w + h][i] } else { m.at * all };
                    let sway = (t * v * 0.9 + m.phase).sin() * if self.look.flow == AuraFlow::Still { 0.0 } else { 0.05 };
                    if corner {
                        let half = size * 0.5;
                        let (x, y) = [(half, half), (w - half, half), (w - half, h - half), (half, h - half)][i];
                        (x, y, PI * 0.5 * i as f32 + sway, 1.0)
                    } else {
                        let (x, y, a) = self.spot(s, size * 0.5);
                        (x, y, a + sway, 0.9)
                    }
                }
                "fall" | "rise" => {
                    let k = (m.at * 7.3 + t * v * 0.055 * m.pace).fract();
                    let k2 = if self.way == "rise" { 1.0 - k } else { k };
                    let sway = (t * v * 1.3 * m.pace + m.phase).sin();
                    let side = i % 3;
                    let (x, y) = if side == 2 {
                        // A third drifts along the top or the floor, so those are not empty.
                        let y = size * 0.5 + m.deep * room + sway * 6.0 * sc;
                        ((m.at + t * v * 0.006 * m.pace).fract() * w, if self.way == "rise" { h - y } else { y })
                    } else {
                        let d = size * 0.5 + m.deep * room * 0.8 + (sway * 0.5 + 0.5) * room * 0.2;
                        (if side == 0 { d } else { w - d }, k2 * (h + size) - size * 0.5)
                    };
                    (x, y, sway * 0.7 + m.phase + t * v * 0.5 * (m.pace - 1.0) * 2.0, life(k))
                }
                "run" | "drift" => {
                    let run = self.way == "run";
                    let s = (m.at + t * v * if run { 0.045 } else { 0.008 * m.pace }).fract() * all;
                    let bob = (t * v * 2.0 * m.pace + m.phase).sin();
                    let (x, y, a) = self.spot(s, size * 0.5 + if run { 4.0 * sc } else { m.deep * room * 0.8 + bob * 5.0 * sc });
                    // Swims with the edge, but never upside down when it only drifts.
                    (x, y, if run { a } else { bob * 0.25 }, 1.0)
                }
                "burst" => {
                    let beat = m.at * 13.0 + t * v * 0.45 * m.pace;
                    let k = beat.fract();
                    let place = hash(i as i32, beat as i32) * all;
                    let (x, y, _) = self.spot(place, size * 0.5 + hash(beat as i32, i as i32) * room);
                    size *= 0.5 + 0.7 * step(0.0, 0.4, k);
                    (x, y, m.phase * 0.2 + k * 0.4, step(0.0, 0.15, k) * (1.0 - step(0.45, 1.0, k)))
                }
                _ => {
                    let (x, y, _) = self.spot(m.at * all, size * 0.5 + m.deep * room * 0.7);
                    (x, y, m.phase + t * v * 0.9 * m.pace, 0.95)
                }
            };
            let (x, y) = (x - area.0 as f32, y - area.1 as f32);
            if alpha < 0.02 || x < -size || y < -size || x > area.2 as f32 + size || y > area.3 as f32 + size {
                continue;
            }
            let k = size / 64.0;
            let tf = Transform::from_translate(-32.0, -32.0).post_scale(k, k).post_rotate(turn.to_degrees()).post_translate(x, y);
            for (p, c) in &self.motif {
                let mut paint = Paint { anti_alias: true, ..Default::default() };
                paint.set_color_rgba8(c[0], c[1], c[2], (alpha * self.look.strength.max(0.6) * 255.0) as u8);
                px.fill_path(p, &paint, FillRule::Winding, tf, None);
            }
        }
    }
}
