//! Circuits, seals, sound, stars, flags, carbon.
use super::{ends, force::star, Tint};
use crate::{canvas::*, color::*, shape::*};
use tiny_skia::{BlendMode, Path};

const CHIP: f32 = 34.0;
type Trace = (f32, &'static [P], f32);
/// Hand-routed traces: start height on the chip, then (x, y) corners as a fraction of the reach. Weight last.
const TRACES: &[Trace] = &[
    (12.0, &[(0.16, 12.0), (0.19, 5.0), (0.58, 5.0)], 0.9),
    (15.5, &[(0.18, 15.5), (0.21, 8.5), (0.44, 8.5)], 0.9),
    (19.0, &[(0.27, 19.0), (0.31, 12.5), (0.74, 12.5), (0.78, 5.5), (1.0, 5.5)], 1.9),
    (22.5, &[(0.29, 22.5), (0.33, 17.0), (0.52, 17.0)], 0.9),
    (26.0, &[(0.40, 26.0), (0.44, 21.5), (0.66, 21.5)], 0.9),
    (29.5, &[(0.24, 29.5), (0.29, 36.0), (0.62, 36.0), (0.66, 30.0), (0.90, 30.0)], 1.5),
    (33.0, &[(0.20, 33.0), (0.25, 40.0), (0.47, 40.0)], 0.9),
    (36.5, &[(0.15, 36.5), (0.20, 44.0), (0.72, 44.0)], 0.9),
];
fn route(t: &Trace, reach: f32) -> Vec<P> {
    let mut v = vec![(CHIP, t.0)];
    let span = reach - CHIP;
    for &(x, y) in t.1 {
        let last = v[v.len() - 1];
        let x = CHIP + x * span;
        // Corners are always 45 degrees, whatever the length.
        v.push(if (y - last.1).abs() > 0.1 { (last.0 + (y - last.1).abs(), y) } else { (x, y) });
    }
    v
}
pub fn circuit(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0x35e6ff);
    ends(p, s, (330.0, 250.0), |p, _, reach, _| {
        let ways: Vec<_> = TRACES.iter().map(|t| (route(t, reach), t.2)).collect();
        p.soft(5.0, BlendMode::Plus, 0.75, |p| ways.iter().for_each(|(w, k)| p.line(&poly(w, false), k * 2.4, &flat(c, 0.9))));
        for (w, k) in &ways {
            let e = w[w.len() - 1];
            p.line(&poly(w, false), k + 1.4, &flat(c.tone(0.16, 0.5), 0.85));
            p.line(&poly(w, false), *k, &lin((CHIP, 0.0), (e.0, 0.0), &[(0.0, c, 1.0), (0.7, c, 0.85), (1.0, c.mix(WHITE, 0.4), 1.0)]));
            // Plated hole.
            let q = 1.5 + k * 0.7;
            p.dot(e, q + 0.9, &flat(c.mix(WHITE, 0.35), 1.0));
            p.dot(e, q * 0.55, &flat(c.tone(0.13, 0.4), 1.0));
        }
        for (x, y) in [(0.36, 28.0), (0.50, 28.0), (0.83, 14.0), (0.60, 40.0)] {
            let at = (CHIP + x * (reach - CHIP), y);
            p.dot(at, 1.25, &flat(c, 0.8));
            p.dot(at, 0.5, &flat(BLACK, 0.8));
        }
        // The chip the traces leave from: package, pins, laser mark.
        for i in 0..8 {
            let y = 12.0 + i as f32 * 3.5;
            p.fill(&poly(&[(CHIP - 5.0, y - 0.9), (CHIP + 1.0, y - 0.9), (CHIP + 1.0, y + 0.9), (CHIP - 5.0, y + 0.9)], true), &flat(c.mix(WHITE, 0.55), 1.0));
        }
        let body = poly(&[(-4.0, 6.0), (CHIP - 6.0, 6.0), (CHIP - 3.0, 9.0), (CHIP - 3.0, 42.0), (-4.0, 42.0)], true);
        p.fill(&body, &lin((0.0, 6.0), (10.0, 42.0), &[(0.0, c.tone(0.30, 0.35), 1.0), (0.5, c.tone(0.17, 0.35), 1.0), (1.0, c.tone(0.12, 0.3), 1.0)]));
        p.line(&poly(&[(-4.0, 6.2), (CHIP - 6.0, 6.2), (CHIP - 3.2, 9.0), (CHIP - 3.2, 42.0)], false), 0.5, &flat(c.mix(WHITE, 0.5), 0.8));
        p.line(&poly(&[(-4.0, 12.0), (CHIP - 12.0, 12.0), (CHIP - 9.0, 15.0), (CHIP - 9.0, 33.0), (CHIP - 12.0, 36.0), (-4.0, 36.0)], false), 0.6, &flat(c, 0.55));
        p.dot((CHIP - 8.0, 10.5), 0.9, &flat(c.mix(WHITE, 0.6), 0.9));
    });
}
pub fn pulses(p: &mut Pen, s: &Site, t: Tint, sec: f32, level: f32) {
    let c = t.or(0x35e6ff);
    ends(p, s, (330.0, 250.0), |p, right, reach, _| {
        for (i, tr) in TRACES.iter().enumerate() {
            let w = route(tr, reach);
            let l = length(&w);
            let period = 2.6 + (i * 5 % 7) as f32 * 0.55 + right as u8 as f32 * 0.4;
            let d = ((sec / period + i as f32 * 0.37).fract() * 1.5) * (l + 40.0);
            if d > l + 36.0 {
                continue;
            }
            let tail = cut(&w, (d - 34.0).max(0.0), d.min(l));
            let (Some(&a), Some(&b)) = (tail.first(), tail.last()) else { continue };
            if d < l {
                p.line(&poly(&tail, false), tr.2 + 0.5, &lin(a, b, &[(0.0, WHITE, 0.0), (0.7, c.mix(WHITE, 0.6), 0.7), (1.0, WHITE, 1.0)]));
                p.glow(b, 8.0 + level * 5.0, c, 0.85);
                p.dot(b, tr.2 * 0.5 + 0.7, &flat(WHITE, 1.0));
            } else {
                // The hole rings when a pulse arrives.
                let k = 1.0 - (d - l) / 36.0;
                p.glow(b, 7.0 + 9.0 * (1.0 - k), c, 0.8 * k);
            }
        }
    });
}

/// Invented letters: strokes on a 2 x 4 grid.
const RUNES: &[&[(f32, f32, f32, f32)]] = &[
    &[(0.0, 0.0, 0.0, 4.0), (0.0, 0.0, 2.0, 1.4), (2.0, 1.4, 0.0, 2.6)],
    &[(1.0, 0.0, 1.0, 4.0), (1.0, 0.0, 0.0, 1.2), (1.0, 0.0, 2.0, 1.2)],
    &[(0.0, 0.0, 0.0, 4.0), (2.0, 0.0, 2.0, 4.0), (0.0, 1.4, 2.0, 2.6)],
    &[(0.0, 0.0, 2.0, 2.0), (2.0, 2.0, 0.0, 4.0), (1.0, 1.0, 1.0, 3.0)],
    &[(1.0, 0.0, 1.0, 4.0), (0.0, 1.2, 2.0, 2.8)],
    &[(0.0, 4.0, 0.0, 0.0), (0.0, 0.0, 2.0, 1.0), (0.0, 1.6, 2.0, 2.6), (2.0, 2.6, 2.0, 4.0)],
    &[(0.0, 0.0, 2.0, 4.0), (2.0, 0.0, 0.0, 4.0), (0.0, 0.0, 0.0, 1.2)],
    &[(1.0, 0.0, 2.0, 1.0), (2.0, 1.0, 1.0, 2.0), (1.0, 2.0, 0.0, 1.0), (0.0, 1.0, 1.0, 0.0), (1.0, 2.0, 1.0, 4.0)],
    &[(0.0, 0.0, 0.0, 4.0), (0.0, 4.0, 2.0, 3.0), (0.0, 2.0, 2.0, 1.0)],
];
fn letters(n: usize, r: f32, h: f32) -> Path {
    path(|b| {
        for i in 0..n {
            let a = i as f32 / n as f32 * TAU;
            let k = h / 4.0;
            for &(x0, y0, x1, y1) in RUNES[i * 7 % RUNES.len()] {
                let f = |x: f32, y: f32| {
                    let (u, v) = ((x - 1.0) * k * 0.95, r + h * 0.5 - y * k);
                    (a.cos() * v - a.sin() * u, a.sin() * v + a.cos() * u)
                };
                let (q, w) = (f(x0, y0), f(x1, y1));
                b.move_to(q.0, q.1);
                b.line_to(w.0, w.1);
            }
        }
    })
}
fn rays(n: usize, r0: f32, r1: f32) -> Path {
    path(|b| {
        for i in 0..n {
            let a = i as f32 / n as f32 * TAU;
            let q = if i % 5 == 0 { r1 } else { lerp(r0, r1, 0.45) };
            b.move_to(a.cos() * r0, a.sin() * r0);
            b.line_to(a.cos() * q, a.sin() * q);
        }
    })
}
fn circle(r: f32) -> Path {
    path(|b| b.push_circle(0.0, 0.0, r))
}
fn gram(n: usize, skip: usize, r: f32) -> Path {
    poly(&(0..n).map(|i| polar((0.0, 0.0), (i * skip % n) as f32 / n as f32 * TAU, r)).collect::<Vec<_>>(), true)
}
const SEAL: P = (30.0, 24.0);
const MOON: P = (101.0, 25.0);
pub fn seal(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xb79bff);
    ends(p, s, (300.0, 240.0), |p, _, reach, _| {
        p.glow(SEAL, 62.0, c, 0.30);
        p.soft(4.0, BlendMode::Plus, 0.7, |p| {
            p.at(shift(SEAL.0, SEAL.1), |p| [(52.0, 1.6), (39.0, 1.2), (20.0, 1.4)].iter().for_each(|&(r, w)| p.line(&circle(r), w * 1.6, &flat(c, 1.0))));
            p.at(shift(MOON.0, MOON.1), |p| p.line(&circle(17.5), 2.4, &flat(c, 1.0)));
        });
        let lit = c.mix(WHITE, 0.45);
        p.at(shift(SEAL.0, SEAL.1), |p| {
            // Fixed rings; everything between them turns.
            for (r, w, a) in [(52.0, 1.5, 0.95), (49.6, 0.45, 0.7), (39.0, 1.0, 0.95), (36.8, 0.4, 0.6), (20.0, 1.2, 0.95), (11.5, 0.5, 0.8)] {
                p.line(&circle(r), w, &flat(lit, a));
            }
        });
        if reach > MOON.0 + 30.0 {
            p.at(shift(MOON.0, MOON.1), |p| [(17.5, 1.0, 0.95), (15.8, 0.35, 0.6), (8.0, 0.6, 0.8)].iter().for_each(|&(r, w, a)| p.line(&circle(r), w, &flat(lit, a))));
            // Orbit line that ties the seals together and leads the eye inwards.
            let o = MOON.0 + 17.5;
            p.fill(&ribbon(&[(o, 25.0), (lerp(o, reach, 0.3), 25.0), (lerp(o, reach, 0.7), 25.0), (reach, 25.0)], 0.0, |t| 1.3 * (1.0 - t)), &flat(lit, 0.9));
            for (i, k) in [0.12, 0.27, 0.46, 0.7].iter().enumerate() {
                let q = 2.4 - i as f32 * 0.45;
                p.at(place((lerp(o, reach, *k), 25.0), PI / 4.0, q, q), |p| {
                    p.fill(&poly(&[(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)], true), &flat(c.tone(0.2, 0.6), 0.9));
                    p.line(&poly(&[(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)], true), 0.4, &flat(lit, 1.0));
                });
            }
        }
    });
}
pub fn ring(p: &mut Pen, s: &Site, t: Tint, sec: f32, level: f32) {
    let c = t.or(0xb79bff);
    let lit = c.mix(WHITE, 0.55);
    ends(p, s, (300.0, 240.0), |p, right, reach, _| {
        let d = if right { -1.0 } else { 1.0 };
        let a = 0.82 + 0.18 * (sec * 1.3).sin() + level * 0.2;
        p.at(place(SEAL, sec * 0.10 * d, 1.0, 1.0), |p| {
            p.line(&letters(26, 44.3, 7.0), 0.75, &flat(lit, a));
            for i in 0..3 {
                let q = polar((0.0, 0.0), i as f32 * TAU / 3.0 + 0.4, 28.4);
                p.line(&path(|b| b.push_circle(q.0, q.1, 5.2)), 0.7, &flat(lit, 0.9));
                p.dot(q, 1.6, &flat(WHITE, 0.95));
            }
        });
        p.at(place(SEAL, -sec * 0.16 * d, 1.0, 1.0), |p| {
            p.line(&rays(60, 36.8, 33.4), 0.45, &flat(lit, 0.8));
            p.line(&gram(7, 3, 19.6), 0.65, &flat(lit, 0.95));
        });
        p.at(place(SEAL, sec * 0.35 * d, 1.0, 1.0), |p| p.fill(&svg("M 0 -9 Q 1.2 -1.2 9 0 Q 1.2 1.2 0 9 Q -1.2 1.2 -9 0 Q -1.2 -1.2 0 -9 Z"), &flat(WHITE, 0.92)));
        if reach > MOON.0 + 30.0 {
            p.at(place(MOON, -sec * 0.22 * d, 1.0, 1.0), |p| p.line(&letters(12, 11.9, 5.2), 0.6, &flat(lit, a)));
            p.at(place(MOON, sec * 0.3 * d, 1.0, 1.0), |p| p.line(&gram(3, 1, 7.6), 0.6, &flat(lit, 0.95)));
        }
    });
}

pub fn hush(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0x8fd0ff);
    ends(p, s, (420.0, 420.0), |p, _, reach, _| p.glow((-6.0, 24.0), reach * 0.3, c, 0.20));
}
pub fn wave(p: &mut Pen, s: &Site, t: Tint, sec: f32, level: f32) {
    let c = t.or(0x8fd0ff);
    let lit = c.mix(WHITE, 0.7);
    let c2 = { let l = c.lab(); Rgb::from_lab([l[0], -l[2] * 0.9, l[1] + 0.02]) };
    ends(p, s, (420.0, 420.0), |p, right, reach, _| {
        // A plucked bundle of strings: common envelope, each string with its own overtone and weight.
        let n = (reach / 5.0) as usize;
        let amp = 24.0 + 6.0 * level.min(1.0);
        for i in (0..6).rev() {
            let k = i as f32 / 5.0;
            let ph = sec * (0.9 + 0.22 * i as f32) * if right { -1.0 } else { 1.0 } + i as f32 * 0.55;
            let pts: Vec<P> = (0..=n)
                .map(|j| {
                    let x = j as f32 * 5.0;
                    let u = x / reach;
                    let env = (1.0 - u).powf(1.15) * (0.74 + 0.26 * (u * 7.0 - sec * 0.45 + i as f32 * 0.4).sin());
                    let y = (x * (0.044 + 0.004 * i as f32) - ph).sin() * 0.72 + (x * 0.103 + ph * 0.7).sin() * 0.28;
                    (x - 2.0, 24.0 + y * env * amp * (1.0 - 0.13 * i as f32) + (i as f32 - 2.5) * (0.3 + 1.0 * (1.0 - u)))
                })
                .collect();
            if i == 0 {
                let mut area = pts.clone();
                area.push((reach, 24.0));
                area.push((-2.0, 24.0));
                p.fill(&poly(&area, true), &lin((0.0, 0.0), (reach * 0.8, 0.0), &[(0.0, c, 0.30), (1.0, c, 0.0)]));
            }
            let w = [2.3, 0.8, 1.4, 0.65, 1.0, 0.6][i];
            let col = if i == 0 { lit } else { c.mix(c2, k) };
            p.fill(&ribbon(&pts, 0.0, |t| w * (1.0 - t * 0.75)), &lin((0.0, 0.0), (reach, 0.0), &[(0.0, col, 0.98 - 0.45 * k), (0.6, col, 0.7 - 0.35 * k), (1.0, col, 0.0)]));
        }
    });
}

/// Two invented constellations: stars (x, y, magnitude) and the lines between them.
type Sky = (&'static [(f32, f32, f32)], &'static [(usize, usize)]);
const SWAN: Sky = (
    &[(14.0, 33.0, 2.6), (40.0, 17.0, 1.6), (67.0, 26.0, 3.2), (88.0, 9.0, 1.4), (103.0, 36.0, 1.7), (133.0, 21.0, 2.3), (166.0, 32.0, 1.3), (190.0, 15.0, 1.9), (226.0, 24.0, 1.1)],
    &[(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (3, 5), (5, 6), (5, 7), (7, 8)],
);
const LANTERN: Sky = (&[(18.0, 14.0, 2.0), (36.0, 35.0, 2.9), (62.0, 22.0, 1.5), (84.0, 38.0, 1.5), (92.0, 11.0, 2.4), (126.0, 26.0, 1.6), (152.0, 15.0, 1.1)], &[(0, 1), (1, 2), (0, 2), (2, 4), (1, 3), (4, 5), (3, 5), (5, 6)]);
fn sky(right: bool) -> Sky {
    if right { LANTERN } else { SWAN }
}
fn dust(r: &mut Rng, reach: f32) -> (P, f32) {
    let u = r.f().powf(1.5);
    // Along a slanted band, like the Milky Way crossing the end of the bar.
    let y = 40.0 - u * 26.0 + (r.f() + r.f() + r.f() - 1.5) * 24.0;
    ((u * reach, y), r.f().powi(4))
}
pub fn stars(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xaec8ff);
    ends(p, s, (330.0, 260.0), |p, right, reach, r| {
        let haze = [c.tone(0.5, 1.4), c.tone(0.45, 1.0).mix(Rgb::of(0x8a4fd0), 0.6), c.tone(0.5, 1.2)];
        for i in 0..8 {
            let u = i as f32 / 8.0;
            p.glow((u * reach * 0.8, 40.0 - u * 26.0 + r.r(-5.0, 5.0)), r.r(24.0, 44.0), haze[i % 3], 0.42 * (1.0 - u * 0.6));
        }
        for _ in 0..150 {
            let (at, m) = dust(r, reach);
            p.dot(at, 0.28 + m * 0.6, &flat(c.mix(WHITE, r.f()), (0.35 + 0.6 * m) * (1.1 - at.0 / reach)));
        }
        let (pts, lines) = sky(right);
        let f = reach / if right { 170.0 } else { 240.0 };
        for &(a, b) in lines {
            let (a, b) = ((pts[a].0 * f, pts[a].1), (pts[b].0 * f, pts[b].1));
            let l = (b.0 - a.0).hypot(b.1 - a.1);
            // Lines stop short of the stars, as on a printed chart.
            let q = |k: f32| (lerp(a.0, b.0, k / l), lerp(a.1, b.1, k / l));
            p.line(&seg(q(5.0), q(l - 5.0)), 0.5, &flat(c, 0.62));
        }
        for &(x, y, m) in pts {
            let at = (x * f, y);
            p.glow(at, m * 4.4, c, 0.75);
            p.dot(at, m * 0.62, &flat(WHITE, 1.0));
            if m > 2.0 {
                star(p, at, m * 3.2, 0.0, WHITE, 0.95);
                p.line(&path(|b| b.push_circle(at.0, at.1, m * 2.3)), 0.35, &flat(c, 0.5));
            } else {
                star(p, at, m * 2.4, 0.0, c.mix(WHITE, 0.6), 0.8);
            }
        }
    });
}
pub fn twinkle(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0xaec8ff);
    ends(p, s, (330.0, 260.0), |p, right, reach, r| {
        let (pts, _) = sky(right);
        let f = reach / if right { 170.0 } else { 240.0 };
        for (i, &(x, y, m)) in pts.iter().enumerate() {
            let q = noise(sec * 0.9 + i as f32 * 9.0, i as f32) - 0.45;
            if q > 0.0 {
                p.glow((x * f, y), m * 5.5, c, q * 1.6);
                star(p, (x * f, y), m * (2.6 + 3.4 * q), 0.0, WHITE, (q * 2.4).min(1.0));
            }
        }
        for i in 0..14 {
            let (at, _) = dust(r, reach);
            let k = noise(sec * 1.7 + i as f32 * 5.0, 3.0);
            p.dot(at, 0.8, &flat(WHITE, ((k - 0.55) * 2.6).clamp(0.0, 1.0)));
        }
        // Now and then something falls.
        let beat = 11.0 + 4.0 * right as u8 as f32;
        let u = (sec % beat) / 0.7;
        if u < 1.0 {
            let a = (30.0 + reach * 0.75 * u, 3.0 + 34.0 * u);
            let b = (a.0 - 58.0 * (u * PI).sin(), a.1 - 58.0 * 34.0 / (reach * 0.75) * (u * PI).sin());
            p.fill(&ribbon(&[b, ((a.0 + b.0) * 0.5, (a.1 + b.1) * 0.5), a], 0.0, |t| 1.6 * t), &lin(b, a, &[(0.0, c, 0.0), (1.0, WHITE, (u * PI).sin())]));
            p.glow(a, 7.0, c, 0.8 * (u * PI).sin());
        }
    });
}

pub fn pole(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xffffff);
    // Motion streaks the cloth leaves on its way in.
    ends(p, s, (250.0, 170.0), |p, _, reach, r| {
        for _ in 0..9 {
            let (y, l) = (r.r(3.0, 45.0), r.r(20.0, 90.0));
            let x = reach * r.r(0.55, 0.85);
            p.fill(&ribbon(&[(x, y), (x + l * 0.5, y), (x + l, y)], 0.0, |t| 1.1 * (1.0 - t)), &lin((x, y), (x + l, y), &[(0.0, c, 0.5), (1.0, c, 0.0)]));
        }
    });
}
pub fn flag(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0xf4f4f2);
    let dark = Rgb::of(0x0c0d10);
    ends(p, s, (250.0, 170.0), |p, right, reach, _| {
        let sq = 9.0;
        let cols = (reach / sq) as usize;
        // Cloth: every corner of the grid rides the same travelling fold.
        let at = |i: f32, j: f32| {
            let x = i * sq;
            let k = 0.25 + 0.75 * (x / reach);
            let ph = x * 0.060 - sec * 2.3 + right as u8 as f32;
            let lift = (ph.sin() * 4.6 + (ph * 0.53 + 1.0).sin() * 3.0) * k;
            (x + (ph + j * 0.25).cos() * 2.2 * k - 3.0, -4.0 + j * sq * 1.04 + lift)
        };
        for i in 0..cols {
            let u = i as f32 / cols as f32;
            let slope = (i as f32 * sq * 0.060 - sec * 2.3 + right as u8 as f32).cos();
            // The far end dissolves square by square instead of stopping at a line.
            for j in 0..6 {
                let gone = step(0.50, 1.0, u + 0.32 * (hash(i as i32, j + 11 * right as i32) - 0.5));
                if gone >= 0.98 {
                    continue;
                }
                let m = 0.5 * gone;
                let (a, b, cc, d) = (at(i as f32 + m, j as f32 + m), at(i as f32 + 1.02 - m, j as f32 + m), at(i as f32 + 1.02 - m, j as f32 + 1.02 - m), at(i as f32 + m, j as f32 + 1.02 - m));
                let on = (i as i32 + j) % 2 == 0;
                let base = if on { c } else { dark };
                let lit = if slope > 0.0 { base.mix(WHITE, slope * if on { 0.0 } else { 0.16 }) } else { base.mix(BLACK, -slope * 0.34) };
                p.fill(&poly(&[a, b, cc, d], true), &flat(lit, 1.0 - gone * 0.4));
            }
        }
    });
}

pub fn carbon(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xe5342b);
    ends(p, s, (330.0, 250.0), |p, right, reach, _| {
        let lean = 26.0;
        let edge = |y: f32| reach - lean * 1.6 + (48.0 - y) / 48.0 * lean;
        let q = 3.0;
        // 2x2 twill: each tow is a short cylinder, warp and weft catch the light in turn.
        for j in 0..17 {
            for i in 0..(reach / q) as i32 {
                let (x, y) = (i as f32 * q, j as f32 * q - 0.5);
                if x + q > edge(y + q * 0.5) {
                    continue;
                }
                let warp = (i + j).rem_euclid(4) < 2;
                let u = x / reach;
                // One broad highlight rolls over the panel.
                let roll = (-((u - 0.34 - y * 0.004) * 4.2).powi(2)).exp() + 0.45 * (-((u - 0.86) * 7.0).powi(2)).exp();
                let l = 0.15 + 0.03 * hash(i, j) + if warp { 0.05 + 0.36 * roll } else { 0.14 * roll };
                let g = Rgb::from_lab([l, 0.0, -0.004]);
                let (d0, d1) = (g.lift(-0.055), g.lift(0.05));
                let sq = poly(&[(x, y), (x + q + 0.05, y), (x + q + 0.05, y + q + 0.05), (x, y + q + 0.05)], true);
                let ink = if warp { lin((x, y), (x + q, y), &[(0.0, d0, 1.0), (0.45, d1, 1.0), (1.0, d0, 1.0)]) } else { lin((x, y), (x, y + q), &[(0.0, d0, 1.0), (0.45, d1, 1.0), (1.0, d0, 1.0)]) };
                p.fill(&sq, &ink);
            }
        }
        // Clear coat.
        p.fill(&poly(&[(-2.0, 0.0), (edge(0.0), 0.0), (edge(15.0), 15.0), (-2.0, 19.0)], true), &lin((0.0, 0.0), (0.0, 19.0), &[(0.0, WHITE, 0.17), (1.0, WHITE, 0.02)]));
        // Cut edge: bevel, then stripes of two weights.
        let bar = |p: &mut Pen, o: f32, w: f32, ink: Ink| p.fill(&poly(&[(edge(-1.0) + o, -1.0), (edge(-1.0) + o + w, -1.0), (edge(49.0) + o + w, 49.0), (edge(49.0) + o, 49.0)], true), &ink);
        p.fill(&poly(&[(edge(-1.0) - 3.2, -1.0), (edge(-1.0), -1.0), (edge(49.0), 49.0), (edge(49.0) - 3.2, 49.0)], true), &flat(BLACK, 0.8));
        bar(p, 0.0, 0.7, flat(WHITE, 0.75));
        bar(p, 3.2, 7.0, lin((0.0, 0.0), (0.0, 48.0), &[(0.0, c.lift(0.08), 1.0), (0.5, c, 1.0), (1.0, c.lift(-0.12), 1.0)]));
        bar(p, 13.0, 1.8, flat(c, 0.9));
        if !right {
            bar(p, 17.4, 0.7, flat(c, 0.6));
        }
    });
}
