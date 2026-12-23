//! What the pointer leaves behind, painted into a small tile around it.
use crate::{canvas::*, color::*, ornament::flora, ornament::force::star, ornament::living::bubble, skin::fits};
use mm_core::model::{Palette, Trail};
use tiny_skia::{BlendMode, Pixmap, Transform};

pub const TRAILS: &[&str] = &["petals", "sparks", "bubbles", "embers", "snow", "stardust", "ink", "neon-ribbon", "slash", "pixel", "fireflies", "notes"];
/// The tile never gets larger than this, whatever the DPI.
pub const MAX_TILE: u32 = 420;

struct Bit {
    at: P,
    v: P,
    age: f32,
    life: f32,
    q: f32,
    a: f32,
    /// Random identity 0..1.
    id: f32,
}

pub struct TrailFx {
    kind: usize,
    amount: f32,
    c: Rgb,
    c2: Rgb,
    s: f32,
    side: u32,
    bits: Vec<Bit>,
    /// Recent pointer path with ages, newest last.
    way: Vec<(P, f32)>,
    head: Option<P>,
    speed: f32,
    debt: f32,
    time: f32,
    rng: Rng,
    px: Option<Pixmap>,
}

impl TrailFx {
    /// `None` when the trail is off or the id is unknown.
    pub fn new(t: &Trail, pal: &Palette, scale: f32) -> Option<TrailFx> {
        let kind = TRAILS.iter().position(|k| *k == t.kind)?;
        if t.amount.is_nan() || t.amount <= 0.0 {
            return None;
        }
        let accent = Rgb::hex(&pal.accent, Rgb::of(0x8fb7ff));
        let natural = match TRAILS[kind] {
            "petals" => Rgb::of(0xf6a5c0),
            "sparks" => Rgb::of(0xffc35a),
            "bubbles" => Rgb::of(0x6fd6ff),
            "embers" => Rgb::of(0xff7a2a),
            "snow" => Rgb::of(0xe8f3ff),
            "ink" => Rgb::of(0x15131a),
            "slash" => Rgb::of(0xff3148),
            "fireflies" => Rgb::of(0xd8ff72),
            _ => accent,
        };
        let s = if scale.is_finite() { scale.clamp(0.5, 4.0) } else { 1.0 };
        let c = Rgb::hex(&t.color, natural);
        Some(TrailFx {
            kind,
            amount: t.amount.clamp(0.0, 1.0),
            c,
            c2: if t.color.is_empty() { Rgb::hex(&pal.accent2, Rgb::of(0xf0b7c6)) } else { c.lift(0.14) },
            s,
            side: ((320.0 * s) as u32).min(MAX_TILE),
            bits: Vec::new(),
            way: Vec::new(),
            head: None,
            speed: 0.0,
            debt: 0.0,
            time: 0.0,
            rng: Rng::new(7),
            px: None,
        })
    }
    /// Side of the square tile in pixels.
    pub fn side(&self) -> u32 {
        self.side
    }
    /// Nothing left to see: hide the window and stop the timer until the pointer moves again.
    pub fn settled(&self) -> bool {
        self.bits.is_empty() && self.way.len() < 2
    }
    /// Moves the world by `dt` seconds with the pointer at `to` (screen pixels). Returns the tile's left top corner.
    pub fn step(&mut self, to: (f32, f32), dt: f32) -> (i32, i32) {
        let dt = if dt.is_finite() { dt.clamp(0.0, 0.1) } else { 0.0 };
        let k = TRAILS[self.kind];
        self.time += dt;
        let s = self.s;
        let from = self.head.unwrap_or(to);
        let (dx, dy) = (to.0 - from.0, to.1 - from.1);
        let mut d = dx.hypot(dy);
        if d > 900.0 * s || !d.is_finite() {
            // Jumped to another monitor: do not draw a line across the desk.
            d = 0.0;
            self.way.clear();
        }
        self.head = Some(to);
        let v = if dt > 0.0 { d / dt / s } else { 0.0 };
        self.speed += (v - self.speed) * 0.35;

        let keep = match k {
            "ink" => 0.85,
            "neon-ribbon" => 0.5,
            "slash" => 0.24,
            _ => 0.0,
        } * (0.6 + 0.8 * self.amount);
        if keep > 0.0 {
            self.way.iter_mut().for_each(|w| w.1 += dt);
            self.way.retain(|w| w.1 < keep);
            if d > 0.6 {
                self.way.push((to, 0.0));
            }
        }

        // Pixels of travel per particle.
        let every = match k {
            "petals" | "bubbles" => 19.0,
            "sparks" | "embers" => 6.0,
            "snow" => 9.0,
            "stardust" | "pixel" => 6.5,
            "ink" | "slash" => 42.0,
            "fireflies" | "notes" => 34.0,
            _ => f32::MAX,
        };
        self.debt += d / s / every * (0.35 + 1.3 * self.amount);
        let n = (self.debt as usize).min(14);
        self.debt -= self.debt.floor();
        let dir = if d > 0.0 { (dx / d, dy / d) } else { (0.0, 0.0) };
        for i in 0..n {
            // The oldest give way: a fast swing must not leave the pointer itself bare.
            if self.bits.len() > 90 {
                self.bits.remove(0);
            }
            let u = (i as f32 + self.rng.f()) / n as f32;
            let r = &mut self.rng;
            let j = |r: &mut Rng, q: f32| (r.r(-q, q) * s, r.r(-q, q) * s);
            let push = (v * 0.05).min(60.0);
            let (o, vel, life, q) = match k {
                "petals" => (j(r, 7.0), (dir.0 * push * 0.5 + r.r(-14.0, 14.0), r.r(6.0, 22.0)), r.r(1.4, 2.4), r.r(4.0, 6.8)),
                "sparks" => (j(r, 2.0), (-dir.0 * push + r.r(-90.0, 90.0), -dir.1 * push + r.r(-120.0, 40.0)), r.r(0.30, 0.65), r.r(0.8, 1.7)),
                "bubbles" => (j(r, 8.0), (r.r(-8.0, 8.0), r.r(-34.0, -14.0)), r.r(1.1, 2.1), r.r(3.0, 9.0)),
                "embers" => (j(r, 4.0), (r.r(-14.0, 14.0), r.r(-52.0, -16.0)), r.r(0.7, 1.5), r.r(0.9, 2.2)),
                "snow" => (j(r, 10.0), (r.r(-9.0, 9.0), r.r(14.0, 34.0)), r.r(1.2, 2.2), if r.f() < 0.3 { r.r(4.0, 6.5) } else { r.r(1.0, 2.2) }),
                "stardust" => (j(r, 8.0), (r.r(-8.0, 8.0), r.r(-4.0, 14.0)), r.r(0.5, 1.2), if r.f() < 0.3 { r.r(5.5, 10.0) } else { r.r(0.8, 1.6) }),
                "pixel" => (j(r, 6.0), (-dir.0 * push * 0.4, r.r(-10.0, 24.0)), r.r(0.45, 1.0), r.r(4.0, 9.0)),
                "fireflies" => (j(r, 16.0), (r.r(-20.0, 20.0), r.r(-20.0, 10.0)), r.r(2.0, 3.6), r.r(1.5, 2.3)),
                "notes" => (j(r, 5.0), (r.r(-10.0, 10.0), r.r(-46.0, -28.0)), r.r(1.1, 1.9), r.r(6.5, 9.5)),
                // Ink drops and slash splinters.
                _ => (j(r, 9.0), (dir.0 * push * 1.5 + r.r(-26.0, 26.0), dir.1 * push * 1.5 + r.r(-26.0, 26.0)), if k == "ink" { r.r(0.6, 1.1) } else { r.r(0.18, 0.4) }, r.r(0.9, 2.6)),
            };
            let at = (from.0 + dx * u + o.0, from.1 + dy * u + o.1);
            self.bits.push(Bit { at, v: vel, age: 0.0, life, q, a: r.r(0.0, TAU), id: r.f() });
        }
        for b in &mut self.bits {
            b.age += dt;
            let t = self.time;
            let (ax, ay, drag) = match k {
                "petals" => ((t * 2.2 + b.id * 20.0).sin() * 46.0, 14.0, 0.9),
                "sparks" => (0.0, 330.0, 1.6),
                "bubbles" => ((t * 3.0 + b.id * 30.0).sin() * 38.0, -8.0, 0.7),
                "embers" => ((noise(b.at.1 * 0.03, b.id * 90.0 + t) - 0.5) * 190.0, -22.0, 1.2),
                "snow" => ((t * 1.6 + b.id * 30.0).sin() * 26.0, 4.0, 0.7),
                "fireflies" => ((noise(t * 0.9, b.id * 70.0) - 0.5) * 210.0, (noise(t * 0.9, b.id * 70.0 + 9.0) - 0.5) * 190.0, 1.4),
                "notes" => ((t * 4.0 + b.id * 20.0).cos() * 60.0, 6.0, 0.8),
                "ink" | "slash" => (0.0, 0.0, 6.0),
                _ => (0.0, 0.0, 1.0),
            };
            b.v.0 += (ax - b.v.0 * drag) * dt;
            b.v.1 += (ay - b.v.1 * drag) * dt;
            b.at.0 += b.v.0 * dt * s;
            b.at.1 += b.v.1 * dt * s;
        }
        self.bits.retain(|b| b.age < b.life);
        let h = self.side as f32 * 0.5;
        ((to.0 - h).floor() as i32, (to.1 - h).floor() as i32)
    }

    /// Paints the tile of the last `step`: `side() x side()` premultiplied BGRA.
    pub fn paint(&mut self, out: &mut [u8], stride: usize) -> bool {
        let side = self.side;
        if !fits(out, side, side, stride) {
            return false;
        }
        let Some(mut px) = self.px.take().or_else(|| Pixmap::new(side, side)) else { return false };
        px.data_mut().fill(0);
        let head = self.head.unwrap_or_default();
        let h = side as f32 * 0.5;
        let o = ((head.0 - h).floor(), (head.1 - h).floor());
        self.draw(&mut Pen::new(px.as_mut(), Transform::identity()), o);
        // Anything that reaches the border of the tile melts away instead of being cut.
        let soft = 26.0;
        let ramp: Vec<u32> = (0..side).map(|i| ((i.min(side - 1 - i) as f32 / soft).min(1.0) * 256.0) as u32).collect();
        for (y, (d, s)) in out.chunks_mut(stride).zip(px.data().chunks_exact(side as usize * 4)).enumerate() {
            for (x, (d, s)) in d.chunks_exact_mut(4).zip(s.chunks_exact(4)).enumerate() {
                let k = ramp[x] * ramp[y];
                let m = |v: u8| ((v as u32 * k) >> 16) as u8;
                let a = m(s[3]);
                d.copy_from_slice(&[m(s[2]).min(a), m(s[1]).min(a), m(s[0]).min(a), a]);
            }
        }
        self.px = Some(px);
        true
    }

    fn draw(&self, p: &mut Pen, o: P) {
        let (s, c, k) = (self.s, self.c, TRAILS[self.kind]);
        let way: Vec<P> = self.way.iter().map(|w| (w.0 .0 - o.0, w.0 .1 - o.1)).collect();
        if way.len() > 1 {
            // Skip near-doubles, they make the ribbon fold.
            let mut knots: Vec<P> = Vec::with_capacity(way.len());
            for q in &way {
                if knots.last().is_none_or(|l| (l.0 - q.0).hypot(l.1 - q.1) > 3.0 * s) {
                    knots.push(*q);
                }
            }
            let line = spline(&knots, 5);
            let fast = (self.speed / 900.0).min(1.0);
            // The newest point keeps ageing after the pointer stops, so the tail also gets thinner, not only shorter.
            let fresh = 1.0 - self.way.last().map_or(0.0, |w| w.1) / 0.5;
            let fresh = fresh.clamp(0.0, 1.0);
            match k {
                "neon-ribbon" => {
                    let glow = std::mem::replace(&mut p.blend, BlendMode::Plus);
                    for (w, a) in [(24.0, 0.08), (15.0, 0.14), (9.0, 0.30)] {
                        p.fill(&ribbon(&line, 0.0, |t| w * s * t.powf(0.7) * fresh), &flat(c, a));
                    }
                    p.blend = glow;
                    let (a, b) = (line[0], line[line.len() - 1]);
                    p.fill(&ribbon(&line, 0.0, |t| 5.0 * s * t.powf(0.6) * fresh), &lin(a, b, &[(0.0, self.c2, 0.0), (0.4, self.c2, 0.9), (1.0, c, 1.0)]));
                    p.fill(&ribbon(&line, 0.0, |t| 2.2 * s * t.powf(0.8) * fresh), &lin(a, b, &[(0.0, WHITE, 0.0), (0.5, WHITE, 0.7), (1.0, WHITE, 1.0)]));
                }
                "ink" => {
                    let w = (6.0 + 8.0 * (1.0 - fast)) * s;
                    p.fill(&ribbon(&line, 0.0, |t| w * t.powf(0.8) * fresh * (0.72 + 0.5 * noise(t * 9.0, 4.0))), &flat(c, 0.88));
                    for i in 0..5 {
                        let e = (i as f32 - 2.0) * w * 0.26;
                        let hair: Vec<P> = line.iter().enumerate().map(|(j, q)| (normal(&line, j), q)).map(|(n, q)| (q.0 + n.0 * e, q.1 + n.1 * e)).collect();
                        p.fill(&ribbon(&hair, 0.0, |t| 0.9 * s * step(0.0, 0.2, t) * step(0.42, 0.6, noise(t * 16.0, i as f32 * 5.0)) * fresh), &flat(c, 0.75));
                    }
                }
                _ => {
                    // Only a real swing cuts.
                    let e = step(0.22, 0.75, fast) * fresh;
                    let glow = std::mem::replace(&mut p.blend, BlendMode::Plus);
                    p.fill(&ribbon(&line, 0.3, |t| 15.0 * s * e * swell(t)), &flat(c, 0.16));
                    p.fill(&ribbon(&line, 0.3, |t| 9.0 * s * e * swell(t)), &flat(c, 0.40));
                    p.blend = glow;
                    p.fill(&ribbon(&line, 0.3, |t| 5.0 * s * e * swell(t)), &flat(c.mix(WHITE, 0.55), 1.0));
                    p.fill(&ribbon(&line, 0.0, |t| 2.4 * s * e * swell(t)), &flat(WHITE, 1.0));
                }
            }
        }
        for b in &self.bits {
            let at = (b.at.0 - o.0, b.at.1 - o.1);
            let u = b.age / b.life;
            let (q, t) = (b.q * s * 1.3, self.time);
            let show = step(0.0, 0.10, u) * (1.0 - step(0.6, 1.0, u));
            match k {
                "petals" => flora::petal(p, &flora::pinks(c), at, b.a + t * (b.id - 0.5) * 3.0, b.a + t * (2.0 + 2.0 * b.id), q, show),
                "sparks" => {
                    let l = 0.045 * s;
                    let col = c.mix(WHITE, 0.75 * (1.0 - u));
                    p.glow(at, q * 6.0, c, 0.4 * (1.0 - u));
                    p.fill(&ribbon(&[(at.0 - b.v.0 * l, at.1 - b.v.1 * l), (at.0 - b.v.0 * l * 0.5, at.1 - b.v.1 * l * 0.5), at], 0.0, |t| q * 1.5 * t), &flat(col, 1.0 - u * u));
                }
                "bubbles" => {
                    let pop = step(0.9, 1.0, u);
                    bubble(p, at, q * (0.5 + 0.5 * step(0.0, 0.25, u)) * (1.0 + 0.4 * pop), c, 1.0 - pop);
                }
                "embers" => {
                    let e = (1.0 - u) * (0.75 + 0.25 * (t * 21.0 + b.id * 90.0).sin());
                    p.glow(at, q * 6.0, c, 0.55 * e);
                    p.dot(at, q * (1.0 - 0.5 * u), &flat(c.mix(Rgb::of(0xfff1c2), 0.85 * (1.0 - u)), e));
                }
                "snow" if b.q < 3.0 => p.dot(at, q, &rad(at, q, &[(0.0, c, show), (0.5, c, 0.8 * show), (1.0, c, 0.0)])),
                "snow" => {
                    let arm = path(|g| {
                        for i in 0..6 {
                            let a = i as f32 * TAU / 6.0;
                            let mut l = |r0: f32, a0: f32, r1: f32, a1: f32| {
                                let (m, n) = (polar((0.0, 0.0), a0, r0), polar((0.0, 0.0), a1, r1));
                                g.move_to(m.0, m.1);
                                g.line_to(n.0, n.1);
                            };
                            l(0.0, a, 1.0, a);
                            l(0.48, a, 0.80, a + 0.36);
                            l(0.48, a, 0.80, a - 0.36);
                        }
                    });
                    p.at(place(at, b.a + t * (b.id - 0.5) * 1.6, q, q), |p| {
                        p.line(&arm, 0.19, &flat(c, 0.95 * show));
                    });
                }
                "stardust" => {
                    let tw = show * (0.6 + 0.4 * (t * 9.0 + b.id * 50.0).sin());
                    let col = c.mix(self.c2, b.id);
                    p.glow(at, if b.q > 3.0 { q * 1.2 } else { q * 4.0 }, col, 0.45 * tw);
                    if b.q > 3.0 {
                        star(p, at, q * (1.0 - 0.5 * u), (b.id - 0.5) * 0.5, col.mix(WHITE, 0.75), tw);
                    } else {
                        p.dot(at, q, &flat(col.mix(WHITE, 0.6), tw));
                    }
                }
                "pixel" => {
                    // Snapped to a coarse grid and shrinking in steps: it must feel like hardware sprites.
                    let g = (3.0 * s).round();
                    let e = ((q * (1.0 - u) / g).ceil() * g).max(g);
                    let (x, y) = ((b.at.0 / g).round() * g - o.0, (b.at.1 / g).round() * g - o.1);
                    let col = [c, self.c2, c.mix(WHITE, 0.6), c.lift(-0.15)][(b.id * 3.99) as usize];
                    p.fill(&poly(&[(x, y), (x + e, y), (x + e, y + e), (x, y + e)], true), &flat(col, if u > 0.75 { 0.5 } else { 1.0 }));
                }
                "fireflies" => {
                    let e = show * (0.25 + 0.75 * (0.5 + 0.5 * (t * (3.0 + 2.0 * b.id) + b.id * 40.0).sin()).powi(2));
                    p.glow(at, q * 9.0, c, 0.42 * e);
                    p.glow(at, q * 3.6, c, 0.8 * e);
                    p.dot(at, q * 0.8, &flat(c.mix(WHITE, 0.75), show * (0.4 + 0.6 * e)));
                }
                "notes" => {
                    let col = c.mix(self.c2, b.id);
                    let two = b.id > 0.55;
                    p.at(place(at, (t * 3.0 + b.id * 20.0).sin() * 0.24, q, q), |p| {
                        let head = svg("M -0.10 0.85 C -0.10 1.15 -0.45 1.35 -0.72 1.28 C -1.02 1.20 -1.05 0.90 -0.78 0.70 C -0.50 0.50 -0.10 0.55 -0.10 0.85 Z");
                        let stem = if two {
                            svg("M -0.26 0.85 L -0.26 -1.0 L 1.02 -1.28 L 1.02 0.62 L 0.86 0.62 L 0.86 -0.72 L -0.10 -0.50 L -0.10 0.85 Z")
                        } else {
                            svg("M -0.26 0.85 L -0.26 -1.3 L -0.12 -1.3 C -0.05 -0.75 0.72 -0.62 0.50 0.12 C 0.45 -0.30 0.15 -0.42 -0.10 -0.48 L -0.10 0.85 Z")
                        };
                        for (w, ink) in [(0.34, flat(BLACK, 0.28 * show)), (0.0, flat(col, show))] {
                            let mut one = |f: &tiny_skia::Path| if w > 0.0 { p.line(f, w, &ink) } else { p.fill(f, &ink) };
                            one(&stem);
                            one(&head);
                            if two {
                                one(&head.clone().transform(shift(1.12, -0.23)).unwrap_or_else(|| head.clone()));
                            }
                        }
                    });
                }
                "ink" => p.dot(at, q * (1.0 - u), &flat(c, 0.85)),
                _ => p.at(place(at, b.v.1.atan2(b.v.0), q * 3.0 * (1.0 - u), q * 0.6), |p| p.fill(&svg("M -1 0 L 0.2 -1 L 1 0 L -0.1 0.8 Z"), &flat(c.mix(WHITE, 0.6), 1.0 - u))),
            }
        }
    }
}
