//! Branches, leaves, thorns, gold vine.
use super::{ends, near_end, Tint};
use crate::{canvas::*, color::*, gold, shape::Site};
use tiny_skia::{BlendMode, Path};

const PETAL: &str = "M 0 0 C -0.34 -0.14 -0.70 -0.50 -0.56 -0.82 C -0.46 -1.02 -0.18 -1.06 -0.05 -0.98 L 0 -0.91 L 0.05 -0.98 C 0.18 -1.06 0.46 -1.02 0.56 -0.82 C 0.70 -0.50 0.34 -0.14 0 0 Z";

pub struct Pinks {
    pub pale: Rgb,
    pub mid: Rgb,
    pub deep: Rgb,
}
pub fn pinks(c: Rgb) -> Pinks {
    Pinks { pale: c.tone(0.96, 0.35), mid: c.tone(0.86, 0.9), deep: c.tone(0.58, 1.55) }
}

fn blossom(p: &mut Pen, k: &Pinks, at: P, r: f32, tilt: f32, turn: f32, rng: &mut Rng) {
    let petal = svg(PETAL);
    // Leaning flowers show foreshortened petals.
    p.at(place(at, tilt, 1.0, rng.r(0.66, 1.0)), |p| {
        for i in 0..5 {
            let a = turn + i as f32 * TAU / 5.0;
            let q = r * rng.r(0.92, 1.06);
            p.at(place((0.0, 0.0), a, q, q), |p| {
                p.line(&petal, 0.10, &flat(k.deep, 0.55));
                p.fill(&petal, &rad((0.0, 0.0), 1.02, &[(0.0, k.deep, 1.0), (0.22, k.mid, 1.0), (0.62, k.pale, 1.0), (1.0, k.mid.mix(k.pale, 0.45), 1.0)]));
                // Soft fold on one half: the petal is a cup, not a sticker.
                p.fill(&svg("M 0 0 C 0.34 -0.14 0.70 -0.50 0.56 -0.82 C 0.46 -1.02 0.18 -1.06 0.05 -0.98 L 0 -0.91 C 0.14 -0.5 0.07 -0.25 0 0 Z"), &flat(k.deep, 0.13));
                p.line(&svg("M 0 -0.12 Q 0.03 -0.4 0 -0.72"), 0.03, &flat(k.deep, 0.35));
            });
        }
        for i in 0..9 {
            let a = turn + i as f32 * TAU / 9.0 + rng.r(-0.2, 0.2);
            let tip = polar((0.0, 0.0), a, r * rng.r(0.28, 0.46));
            p.line(&seg((0.0, 0.0), tip), r * 0.035 + 0.1, &flat(k.deep, 0.8));
            p.dot(tip, r * 0.055 + 0.12, &flat(Rgb::of(0xffe08a), 1.0));
        }
        p.dot((0.0, 0.0), r * 0.1, &flat(k.deep, 1.0));
    });
}

fn bud(p: &mut Pen, k: &Pinks, at: P, a: f32, r: f32, wood: Rgb) {
    p.at(place(at, a, r, r), |p| {
        p.line(&svg("M 0 1.1 Q 0.1 0.5 0 0"), 0.22, &flat(wood, 1.0));
        p.fill(&svg("M 0 0.1 C -0.7 -0.1 -0.55 -1 0 -1.35 C 0.55 -1 0.7 -0.1 0 0.1 Z"), &lin((-0.5, 0.0), (0.5, -1.0), &[(0.0, k.deep, 1.0), (0.6, k.mid, 1.0), (1.0, k.pale, 1.0)]));
        p.line(&svg("M 0.05 0 C 0.3 -0.4 0.2 -0.9 0 -1.3"), 0.09, &flat(k.deep, 0.6));
        p.fill(&svg("M -0.42 -0.3 Q -0.3 0.25 0 0.32 Q 0.3 0.25 0.42 -0.3 Q 0.15 -0.05 0 -0.3 Q -0.15 -0.05 -0.42 -0.3 Z"), &flat(wood.mix(k.deep, 0.35), 1.0));
    });
}

/// Knotty wood: uneven weight, light on the upper side, bark ticks.
fn wood(p: &mut Pen, pts: &[P], w0: f32, w1: f32, dark: Rgb, sd: f32) {
    let w = |t: f32| lerp(w0, w1, t.powf(0.7)) * (0.82 + 0.4 * noise(t * 16.0, sd));
    p.fill(&ribbon(pts, 0.0, |t| w(t) + 0.7), &flat(BLACK, 0.35));
    p.fill(&ribbon(pts, 0.0, w), &flat(dark, 1.0));
    p.fill(&ribbon(pts, -0.55, |t| w(t) * 0.42), &flat(dark.lift(0.17), 0.95));
    p.fill(&ribbon(pts, -0.85, |t| w(t) * 0.16 + 0.1), &flat(dark.lift(0.36), 0.8));
    for i in (4..pts.len().saturating_sub(4)).step_by(7) {
        let t = i as f32 / pts.len() as f32;
        let (n, h) = (normal(pts, i), w(t) * 0.3);
        if w(t) > 1.6 {
            p.line(&seg((pts[i].0 - n.0 * h, pts[i].1 - n.1 * h), (pts[i].0 + n.0 * h + 0.6, pts[i].1 + n.1 * h)), 0.25, &flat(BLACK, 0.35));
        }
    }
}

pub fn sakura(p: &mut Pen, s: &Site, t: Tint) {
    let k = pinks(t.or(0xf6a5c0));
    let bark = Rgb::of(0x4a2f36);
    ends(p, s, (300.0, 215.0), |p, right, reach, r| {
        let f = (reach / 300.0).max(0.4);
        let e = if right { -3.0 } else { 0.0 };
        let main = spline(&[(-8.0, 3.0 + e), (24.0, 10.0 + e), (62.0, 9.0), (104.0 * f + 14.0, 17.0 + e), (150.0 * f + 12.0, 12.0), (205.0 * f + 8.0, 17.0), (reach, 11.0)], 16);
        // Far branch and flowers out of focus.
        p.soft(2.2, BlendMode::SourceOver, 0.62, |p| {
            let back = spline(&[(-6.0, 34.0), (30.0, 31.0), (74.0 * f, 37.0), (128.0 * f, 30.0), (178.0 * f, 34.0)], 12);
            p.fill(&ribbon(&back, 0.0, |t| 3.0 * (1.0 - t) + 0.6), &flat(bark, 1.0));
            for (x, y, q) in [(16.0, 36.0, 6.5), (58.0 * f, 32.0, 7.5), (92.0 * f, 37.0, 6.0), (140.0 * f, 30.0, 5.0)] {
                for i in 0..5 {
                    p.dot(polar((x, y), i as f32 * TAU / 5.0, q * 0.55), q * 0.52, &flat(k.mid.mix(k.deep, 0.25), 0.9));
                }
            }
        });
        let mut twigs: Vec<Vec<P>> = Vec::new();
        for (i, (dx, dy)) in [(0.16, (22.0, 20.0)), (0.36, (26.0, 24.0)), (0.55, (20.0, 17.0)), (0.7, (18.0, -8.0)), (0.82, (15.0, 13.0))].into_iter().enumerate() {
            let a = main[(dx * main.len() as f32) as usize];
            twigs.push(spline(&[a, (a.0 + dy.0 * 0.45 * f, a.1 + dy.1 * 0.35), (a.0 + dy.0 * f, a.1 + dy.1 + r.r(-2.0, 2.0) - i as f32 * 0.4)], 10));
        }
        for (i, w) in twigs.iter().enumerate() {
            wood(p, w, 2.2 - i as f32 * 0.18, 0.5, bark, i as f32);
        }
        wood(p, &main, 6.6, 0.9, bark, if right { 5.0 } else { 9.0 });
        for (i, w) in twigs.iter().enumerate() {
            let e = w[w.len() - 1];
            bud(p, &k, (e.0 + 0.5, e.1 + 1.0), 2.4 + i as f32 * 0.3, 2.6, bark);
            let m = w[w.len() / 2];
            bud(p, &k, (m.0 + 2.0, m.1 + 1.5), 1.6, 2.1, bark);
        }
        let tip = main[main.len() - 1];
        bud(p, &k, tip, 1.3, 2.4, bark);
        // Flowers sit in clusters at the forks, large ones towards the end of the bar.
        for (u, dy, q) in [(0.02, 24.0, 10.5), (0.105, 27.0, 8.0), (0.06, 9.0, 13.5), (0.135, 0.0, 9.0), (0.165, 14.0, 11.5), (0.225, 5.0, 7.5), (0.32, 13.0, 8.0), (0.35, 0.0, 11.5), (0.405, 9.0, 8.5), (0.44, 21.0, 9.0), (0.53, 7.0, 7.0), (0.555, -1.0, 9.0), (0.60, 12.0, 6.8), (0.71, 0.5, 7.6), (0.745, 7.0, 5.0), (0.84, 1.0, 6.0), (0.92, 0.0, 4.6)] {
            let a = main[((u * main.len() as f32) as usize).min(main.len() - 1)];
            let at = (a.0 + r.r(-3.0, 3.0), a.1 + dy);
            let q = q * if right { 0.88 } else { 1.0 };
            p.dot((at.0 + 0.8, at.1 + 1.6), q * 0.9, &rad((at.0 + 0.8, at.1 + 1.6), q * 0.95, &[(0.0, BLACK, 0.4), (0.6, BLACK, 0.2), (1.0, BLACK, 0.0)]));
            let (tilt, turn) = (r.r(-0.6, 0.6), r.r(0.0, TAU));
            blossom(p, &k, at, q, tilt, turn, r);
        }
    });
}

/// One loose petal. `spin` tumbles it: the width breathes and the lit side changes.
pub fn petal(p: &mut Pen, k: &Pinks, at: P, a: f32, spin: f32, q: f32, alpha: f32) {
    let (flip, light) = (spin.cos(), 0.5 + 0.5 * spin.cos());
    p.at(place(at, a, q * (0.25 + 0.75 * flip.abs()), q), |p| {
        let one = svg("M 0 -1 C -0.6 -0.7 -0.62 0.35 -0.1 0.92 L 0 0.74 L 0.12 0.95 C 0.62 0.35 0.6 -0.7 0 -1 Z");
        p.fill(&one, &lin((0.0, -1.0), (0.2, 1.0), &[(0.0, k.pale, alpha), (0.6, k.mid.mix(k.pale, light), alpha), (1.0, k.deep.mix(k.mid, 0.45), alpha)]));
    });
}

pub fn petals(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let k = pinks(t.or(0xf6a5c0));
    let n = (s.len / 95.0).clamp(4.0, 16.0) as u64;
    for i in 0..n {
        let mut r = Rng::new(s.seed * 31 + i);
        let (period, off, x0) = (r.r(8.0, 15.0), r.f(), near_end(&mut r, s.len));
        let u = (sec / period + off).fract();
        let sway = (sec * r.r(0.7, 1.3) + off * TAU).sin();
        let at = (x0 + u * r.r(30.0, 90.0) + sway * 7.0, -5.0 + u * 58.0 + sway * 2.0);
        let q = r.r(2.8, 4.8);
        let spin = sec * r.r(0.5, 1.4) + off * 9.0;
        petal(p, &k, at, spin * 0.6 + sway * 0.5, spin * 1.7, q, 1.0);
    }
}

/// Seven slim lobes, the way a Japanese maple grows them.
fn momiji() -> Path {
    let lobes = [(-2.18f32, 0.46f32), (-1.42, 0.80), (-0.70, 0.96), (0.0, 1.05), (0.70, 0.96), (1.42, 0.80), (2.18, 0.46)];
    path(|b| {
        b.move_to(0.0, 0.06);
        let at = |a: f32, r: f32| (a.sin() * r, -a.cos() * r);
        for (i, &(a, l)) in lobes.iter().enumerate() {
            let side = |s: f32, r: f32, w: f32| at(a + s * w, l * r);
            let (c1, c2, tip) = (side(-1.0, 0.42, 0.42), side(-1.0, 0.7, 0.17), at(a, l));
            b.cubic_to(c1.0, c1.1, c2.0, c2.1, tip.0, tip.1);
            let next = lobes.get(i + 1).map_or((0.0, 0.06), |n| at((a + n.0) * 0.5, 0.27));
            let (c3, c4) = (side(1.0, 0.7, 0.17), side(1.0, 0.42, 0.42));
            b.cubic_to(c3.0, c3.1, c4.0, c4.1, next.0, next.1);
        }
        b.close();
    })
}

#[allow(clippy::too_many_arguments)]
fn leaf(p: &mut Pen, shape: &Path, at: P, a: f32, sx: f32, sy: f32, c: Rgb, warm: f32, detail: bool) {
    let (core, tip) = (c.mix(Rgb::of(0xffc24a), 0.25 + 0.55 * warm).lift(0.05), c.tone((c.l() - 0.08 * (1.0 - warm)).max(0.2), 1.05));
    p.at(place(at, a, sx, sy), |p| {
        if detail {
            p.line(shape, 0.12, &flat(c.tone(0.22, 0.8), 0.55));
        }
        p.line(&svg("M 0 0 Q 0.05 0.5 -0.08 0.85"), 0.07, &flat(c.tone(0.4, 0.9), 1.0));
        p.fill(shape, &rad((0.0, 0.0), 1.05, &[(0.0, core, 1.0), (0.45, c, 1.0), (1.0, tip, 1.0)]));
        if detail {
            let veins = path(|b| {
                for (a, l) in [(-1.42f32, 0.72f32), (-0.70, 0.86), (0.0, 0.95), (0.70, 0.86), (1.42, 0.72)] {
                    b.move_to(0.0, 0.0);
                    b.line_to(a.sin() * l, -a.cos() * l);
                }
            });
            p.line(&veins, 0.035, &flat(core.lift(0.18), 0.75));
        }
    });
}

pub fn maple(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xd8432a);
    let bark = Rgb::of(0x3b2a28);
    let shape = momiji();
    ends(p, s, (290.0, 200.0), |p, right, reach, r| {
        let f = (reach / 290.0).max(0.4);
        let main = spline(&[(-8.0, 1.0), (34.0, 7.0), (86.0 * f, 5.0), (140.0 * f, 11.0), (200.0 * f, 6.0), (reach, 9.0)], 16);
        p.soft(2.6, BlendMode::SourceOver, 0.55, |p| {
            for (x, y, q) in [(14.0, 37.0, 12.0), (64.0 * f, 34.0, 10.0), (112.0 * f, 38.0, 11.0), (168.0 * f, 28.0, 8.0)] {
                leaf(p, &shape, (x, y), x, q, q, c.tone(c.l() * 0.72, 0.9), 0.1, false);
            }
        });
        wood(p, &main, 4.4, 0.8, bark, 3.0);
        for (u, dy, q, warm) in [(0.015, 32.0, 15.0, 0.55), (0.10, 28.0, 14.0, 0.95), (0.05, 14.0, 20.0, 0.15), (0.17, 9.0, 15.0, 0.8), (0.215, 24.0, 18.0, 0.0), (0.30, 8.0, 13.0, 0.45), (0.37, 20.0, 15.5, 1.0), (0.46, 8.0, 14.0, 0.1), (0.545, 18.0, 11.0, 0.65), (0.64, 7.0, 11.5, 0.3), (0.735, 12.0, 8.5, 0.9), (0.82, 6.0, 9.0, 0.15), (0.94, 5.0, 6.5, 0.5)] {
            let a = main[((u * main.len() as f32) as usize).min(main.len() - 1)];
            let q = q * if right { 0.86 } else { 1.0 };
            let at = (a.0 + r.r(-2.0, 2.0), a.1 + dy * 0.8);
            p.line(&poly(&bez(a, (a.0 + 1.0, a.1 + 3.0), (at.0 + 2.0, at.1 - 6.0), at, 8), false), 0.6, &flat(bark.lift(0.12), 1.0));
            // Leaves hang: the tip points down and a little outwards.
            let turn = PI + r.r(-0.7, 0.7);
            p.dot((at.0 + 1.0, at.1 + 3.0), q * 0.8, &rad((at.0 + 1.0, at.1 + 3.0), q * 0.85, &[(0.0, BLACK, 0.34), (1.0, BLACK, 0.0)]));
            leaf(p, &shape, at, turn, q * r.r(0.78, 1.0), q, c.mix(Rgb::of(0xf2a033), 0.6 * warm).lift(-0.05 * (1.0 - warm)), warm, true);
        }
    });
}

pub fn leaves(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0xd8432a);
    let shape = momiji();
    let n = (s.len / 210.0).clamp(2.0, 8.0) as u64;
    for i in 0..n {
        let mut r = Rng::new(s.seed * 37 + i);
        let (period, off, x0) = (r.r(9.0, 16.0), r.f(), near_end(&mut r, s.len));
        let u = (sec / period + off).fract();
        // Leaves rock from side to side, losing height mostly at the turns.
        let swing = (sec * 1.1 + off * 9.0).sin();
        let at = (x0 + u * 46.0 + swing * 11.0, -8.0 + u * 64.0 - swing * swing * 3.0);
        let q = r.r(6.0, 9.5);
        leaf(p, &shape, at, off * TAU + swing * 0.8 + sec * 0.3, q * (0.35 + 0.65 * (sec * 0.9 + off * 5.0).cos().abs()), q, c, r.f(), false);
    }
}

fn thorn(p: &mut Pen, at: P, dir: f32, len: f32, lean: f32, body: Rgb, lit: Rgb) {
    p.at(place(at, dir, len, len), |p| {
        // A hook with a broad foot.
        p.fill(&svg("M 0 -0.34 C 0.25 -0.10 0.6 -0.12 1 -0.30 C 0.72 0.10 0.36 0.24 0 0.36 Z"), &lin((0.0, 0.0), (1.0, 0.0), &[(0.0, body, 1.0), (1.0, body.lift(0.12), 1.0)]));
        p.line(&svg("M 0.02 -0.30 C 0.25 -0.08 0.6 -0.10 0.97 -0.28"), 0.09, &flat(lit, 0.55 + 0.4 * lean));
    });
}

/// Spiral-folded garden rose, seen from slightly above.
fn rose(p: &mut Pen, at: P, r: f32, c: Rgb, rng: &mut Rng) {
    let (dark, lit) = (c.tone(c.l() * 0.42, 0.9), c.lift(0.17));
    p.dot((at.0 + 1.0, at.1 + 2.0), r * 1.1, &rad(at, r * 1.3, &[(0.0, BLACK, 0.55), (0.75, BLACK, 0.3), (1.0, BLACK, 0.0)]));
    for (ring, (rr, n, w)) in [(0.62, 5, 0.62), (0.44, 5, 0.52), (0.28, 4, 0.40), (0.14, 3, 0.28)].into_iter().enumerate() {
        for i in 0..n {
            let a = i as f32 * TAU / n as f32 + ring as f32 * 0.7 + rng.r(-0.12, 0.12);
            let c0 = polar(at, a, r * rr);
            let q = r * w;
            let pts: Vec<P> = (0..9)
                .map(|j| {
                    let b = j as f32 / 9.0 * TAU;
                    let k = 1.0 + 0.10 * (b * 2.0 + a).sin() + if (b - PI).abs() < 0.9 { -0.12 } else { 0.0 };
                    let o = (b.cos() * q * 0.78 * k, b.sin() * q * 1.12 * k);
                    (c0.0 + o.0 * a.cos() - o.1 * a.sin(), c0.1 + o.0 * a.sin() + o.1 * a.cos())
                })
                .collect();
            let petal = blob(&pts);
            p.line(&petal, r * 0.05, &flat(dark, 0.9));
            let edge = polar(at, a, r * (rr + w * 0.8));
            p.fill(&petal, &lin(polar(at, a, r * rr * 0.25), edge, &[(0.0, dark, 1.0), (0.38, dark.mix(c, 0.35), 1.0), (0.72, c, 1.0), (0.92, c.lift(0.06), 1.0), (1.0, lit, 1.0)]));
        }
    }
    p.fill(&ribbon(&gold::volute(at, r * 0.2, 0.6, 1.3, 1.0), 0.0, |t| r * 0.07 * (1.2 - t)), &flat(dark, 0.95));
}

pub fn thorns(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xa8172e);
    let iron = Rgb::of(0x3a3840).mix(c.tone(0.35, 0.6), 0.22);
    let lit = Rgb::of(0xc9c4d2).mix(c.tone(0.8, 0.7), 0.25);
    ends(p, s, (330.0, 250.0), |p, right, reach, r| {
        let vine = |amp: f32, ph: f32, mid: f32, len: f32| -> Vec<P> {
            (0..=(len / 2.0) as usize)
                .map(|i| {
                    let x = -6.0 + i as f32 * 2.0;
                    let q = 1.0 - 0.62 * (x / len).clamp(0.0, 1.0);
                    (x, mid + amp * q * ((x * 0.052 + ph).sin() + 0.28 * (x * 0.13 + ph * 2.0).sin()) - 9.0 * (1.0 - q))
                })
                .collect()
        };
        let sh = if right { 1.3 } else { 0.0 };
        let (a, b) = (vine(15.0, 0.4 + sh, 25.0, reach), vine(13.0, 3.2 + sh, 25.0, reach * 0.8));
        p.soft(2.0, BlendMode::SourceOver, 0.6, |p| {
            p.fill(&ribbon(&vine(17.0, 1.8 + sh, 27.0, reach * 0.62), 0.0, |t| 2.6 * (1.0 - t) + 0.5), &flat(iron.lift(-0.06), 1.0));
        });
        for (v, w0) in [(&b, 2.7), (&a, 3.7)] {
            let w = |t: f32| w0 * (1.0 - t).powf(0.7) + 0.45;
            let mut i = 5;
            let mut sd = 1.0;
            while i < v.len() - 3 {
                let (n, t) = (normal(v, i), i as f32 / v.len() as f32);
                let dir = (n.1 * sd).atan2(n.0 * sd) - 0.5 * sd;
                let foot = (v[i].0 + n.0 * sd * w(t) * 0.2, v[i].1 + n.1 * sd * w(t) * 0.2);
                p.at(place(foot, 0.0, 1.0, 1.0), |p| thorn(p, (0.0, 0.0), dir, (r.r(6.0, 10.5)) * (1.0 - 0.55 * t), if n.1 * sd < 0.0 { 1.0 } else { 0.2 }, iron, lit));
                sd = -sd;
                i += (r.r(5.0, 10.0) * (1.0 - 0.3 * t)) as usize;
            }
            p.fill(&ribbon(v, 0.0, |t| w(t) + 1.0), &flat(BLACK, 0.5));
            p.fill(&ribbon(v, 0.0, w), &flat(iron, 1.0));
            p.fill(&ribbon(v, -0.5, |t| w(t) * 0.42), &flat(iron.lift(0.14), 1.0));
            p.fill(&ribbon(v, -0.75, |t| w(t) * 0.2 + 0.12), &flat(lit, 0.9));
        }
        // Tendril at the tip.
        let e = a[a.len() - 1];
        p.fill(&ribbon(&gold::volute((e.0 + 1.0, e.1 + 4.2), 4.4, -PI * 0.5, 1.2, 1.0), 0.0, |t| 0.9 * (1.0 - t) + 0.25), &flat(lit, 0.75));
        for (x, y, q) in if right { [(20.0, 27.0, 12.5), (62.0, 14.0, 7.0)] } else { [(24.0, 24.0, 15.5), (74.0, 32.0, 8.5)] } {
            for (da, l) in [(0.5, 1.9), (2.5, 1.75), (-0.7, 1.7)] {
                let tip = polar((x, y), da, q * l);
                let m = polar((x, y), da + 0.25, q * l * 0.6);
                let mid = bez((x, y), m, m, tip, 14);
                p.fill(&ribbon(&mid, 0.0, |t| q * 0.62 * (t * PI).sin().powf(0.8)), &lin((x, y), tip, &[(0.0, Rgb::of(0x1c2a22), 1.0), (1.0, Rgb::of(0x55705f), 1.0)]));
                p.line(&poly(&mid, false), 0.4, &flat(Rgb::of(0x7f988a), 0.6));
            }
            rose(p, (x, y), q, c, r);
        }
    });
}

pub fn vine(p: &mut Pen, s: &Site, t: Tint) {
    let m = gold::Metal::new(t.or(0xe0b25a));
    ends(p, s, (320.0, 250.0), |p, _, reach, _| {
        p.soft(2.5, BlendMode::SourceOver, 0.5, |p| gold::rinceau(p, &gold::Metal { dark: BLACK, low: BLACK, mid: BLACK, high: BLACK }, 5.0, 26.0, 17.0, 1.0, reach, 1.0));
        gold::rinceau(p, &m, 4.0, 24.0, 17.0, 1.0, reach, 1.0);
    });
}
