//! Slashes, speed, lightning, fire, crystal.
use super::{ends, near_end, Tint};
use crate::{canvas::*, color::*, shape::Site};
use tiny_skia::BlendMode;

/// The path of the blade through the bar.
fn arc(reach: f32) -> Vec<P> {
    bez((-26.0, 46.0), (reach * 0.25, 40.0), (reach * 0.62, 25.0), (reach, 3.0), 90)
}

pub fn slash(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xff3148);
    ends(p, s, (430.0, 240.0), |p, right, reach, r| {
        let a = arc(reach);
        let w = if right { 0.72 } else { 1.0 };
        // Air torn open: a fan of thin wakes under the cut, fading away from it.
        for i in 0..15 {
            let k = i as f32 / 15.0;
            let (f0, f1) = (r.r(0.02, 0.4), r.r(0.55, 0.98));
            let part: Vec<P> = a[(f0 * 90.0) as usize..(f1 * 90.0) as usize].iter().map(|q| (q.0 + k * 9.0, q.1 + 2.5 + k * 15.0 * w)).collect();
            p.fill(&ribbon(&part, 0.0, |t| r_w(t, 1.5 - k)), &flat(c.lift(0.06), 0.42 * (1.0 - k).powf(1.3)));
        }
        p.soft(9.0, BlendMode::Plus, 0.75, |p| p.fill(&ribbon(&a, 0.5, |t| 9.0 * w * swell(t)), &flat(c, 1.0)));
        p.soft(3.0, BlendMode::Plus, 0.7, |p| p.fill(&ribbon(&a, 0.2, |t| 5.0 * w * swell(t)), &flat(c, 1.0)));
        // Coloured flank and the white-hot edge itself: one side razor straight, the other bellied.
        p.fill(&ribbon(&a, 0.8, |t| 6.4 * w * swell(t).powf(1.3)), &flat(c, 0.95));
        p.fill(&ribbon(&a, 0.4, |t| 3.7 * w * swell(t).powf(1.2)), &flat(c.mix(WHITE, 0.62), 1.0));
        p.fill(&ribbon(&a, 0.0, |t| 2.0 * w * swell(t)), &flat(WHITE, 1.0));
        // A second, hair-thin cut.
        let b: Vec<P> = a[14..66].iter().map(|q| (q.0 - 8.0, q.1 - 7.5)).collect();
        p.fill(&ribbon(&b, 0.0, |t| 1.1 * swell(t)), &flat(c.mix(WHITE, 0.55), 0.85));
        // Splinters thrown off along the cut.
        for _ in 0..if right { 13 } else { 26 } {
            let u = r.r(0.18, 0.95);
            let o = a[(u * 90.0) as usize];
            let (d, up) = (r.f().powi(2) * 17.0 + 3.0, r.sign());
            let at = (o.0 + r.r(-8.0, 12.0), o.1 + d * up);
            let (l, h, g) = (r.r(1.6, 7.0), r.r(0.35, 1.2), -0.13 * TAU / 4.0 + r.r(-0.5, 0.3));
            p.at(place(at, g, l, h), |p| p.fill(&svg("M -1 0 L 0.15 -1 L 1 0.1 L -0.1 0.8 Z"), &flat(c.mix(WHITE, r_(d)), 0.95 - d * 0.03)));
        }
        fn r_(d: f32) -> f32 {
            (0.8 - d * 0.035).max(0.0)
        }
    });
}
fn r_w(t: f32, w: f32) -> f32 {
    w.max(0.2) * swell(t)
}

/// A glint that runs down the edge every few seconds.
pub fn gleam(p: &mut Pen, s: &Site, _t: Tint, sec: f32, _: f32) {
    ends(p, s, (430.0, 240.0), |p, right, reach, _| {
        let u = ((sec + if right { 3.1 } else { 0.0 }) % 6.2) / 0.75;
        if u >= 1.0 {
            return;
        }
        let a = arc(reach);
        let e = u * u * (3.0 - 2.0 * u);
        let q = a[((0.12 + e * 0.8) * 90.0) as usize];
        let k = (u * PI).sin();
        p.glow(q, 26.0, WHITE, 0.55 * k);
        let n = normal(&a, (e * 90.0) as usize).0.asin();
        for (g, l) in [(-n, 22.0), (PI * 0.5 - n, 8.0)] {
            p.at(place(q, g, l * k, 0.9), |p| p.fill(&svg("M -1 0 Q 0 -0.35 0 -1 Q 0 -0.35 1 0 Q 0 0.35 0 1 Q 0 0.35 -1 0 Z"), &flat(WHITE, k)));
        }
    });
}

pub fn speed(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xffffff);
    ends(p, s, (420.0, 420.0), |p, _, reach, r| {
        // Focus lines: heavy and long near the edges of the panel, whiskers in the middle, all aimed at one far point.
        let far = (reach * 1.9, 24.0);
        let n = 30;
        for i in 0..n {
            let y = 48.0 * ((i as f32 + r.r(-0.35, 0.35)) / (n - 1) as f32);
            let rim = ((y - 24.0) / 24.0).abs();
            let l = reach * (0.16 + 0.84 * r.f().powf(1.7)) * (0.35 + 0.65 * rim);
            let w = (0.22 + 1.5 * r.f().powi(4) + 0.5 * rim * r.f()) * (0.6 + 0.4 * rim);
            let dir = (far.0 + 10.0, far.1 - y);
            let k = l / dir.0;
            let end = (-4.0 + dir.0 * k, y + dir.1 * k);
            let line = poly(&[(-4.0, y - w), end, (-4.0, y + w)], true);
            if i % 5 == 2 {
                // Shadow lines keep it a drawing on bright pictures too.
                p.at(shift(0.0, w + 0.4), |p| p.fill(&line, &lin((0.0, 0.0), end, &[(0.0, BLACK, 0.5), (1.0, BLACK, 0.0)])));
            }
            p.fill(&line, &lin((0.0, 0.0), end, &[(0.0, c, 0.95), (0.55, c, 0.8), (1.0, c, 0.0)]));
        }
    });
}
pub fn rush(p: &mut Pen, s: &Site, t: Tint, sec: f32, level: f32) {
    let c = t.or(0xffffff);
    ends(p, s, (420.0, 420.0), |p, right, reach, _| {
        for i in 0..7u64 {
            let mut r = Rng::new(s.seed * 41 + i * 7 + right as u64);
            let period = r.r(0.9, 2.2);
            let k = sec / period + r.f();
            // A new height every pass.
            let mut q = Rng::new(k as u64 * 97 + i);
            let (u, y) = (k.fract(), q.r(3.0, 45.0));
            let (x, l) = (-60.0 + u * (reach + 60.0), q.r(50.0, 130.0) * (1.0 + level));
            let y1 = lerp(y, 24.0, u * 0.4);
            let line = ribbon(&[(x, y1), (x + l * 0.7, y1), (x + l, y1)], 0.0, q_w);
            p.fill(&line, &lin((x, 0.0), (x + l, 0.0), &[(0.0, c, 0.0), (0.75, c, 0.85 * (1.0 - u)), (1.0, c, 0.0)]));
        }
    });
    fn q_w(t: f32) -> f32 {
        0.4 + 1.3 * t
    }
}

/// Fractal bolt between two points.
fn jag(a: P, b: P, r: &mut Rng, rough: f32) -> Vec<P> {
    let mut v = vec![a, b];
    let mut amp = (b.0 - a.0).hypot(b.1 - a.1) * rough;
    while v.len() < 34 {
        let mut n = Vec::with_capacity(v.len() * 2);
        for w in v.windows(2) {
            let o = r.r(-amp, amp);
            n.push(w[0]);
            n.push((lerp(w[0].0, w[1].0, r.r(0.35, 0.65)) + o * 0.25, lerp(w[0].1, w[1].1, 0.5) + o));
        }
        n.push(b);
        v = n;
        amp *= 0.52;
    }
    v
}
fn arcs(p: &mut Pen, v: &[P], c: Rgb, w: f32, a: f32) {
    let ink = |k: f32| flat(c, k * a);
    let b = std::mem::replace(&mut p.blend, BlendMode::Plus);
    p.fill(&ribbon(v, 0.0, |t| (w * 7.0) * (1.0 - t * 0.7)), &ink(0.10));
    p.fill(&ribbon(v, 0.0, |t| (w * 3.4) * (1.0 - t * 0.75)), &ink(0.26));
    p.blend = b;
    p.fill(&ribbon(v, 0.0, |t| (w * 1.5) * (1.0 - t * 0.7)), &flat(c, 0.9 * a));
    p.fill(&ribbon(v, 0.0, |t| (w * 0.8) * (1.0 - t * 0.7)), &flat(c.mix(WHITE, 0.85), a));
}
fn strike(p: &mut Pen, reach: f32, c: Rgb, r: &mut Rng, w: f32, a: f32) {
    let main = jag((-6.0, r.r(8.0, 22.0)), (reach, r.r(18.0, 36.0)), r, 0.085);
    for (i, sg) in [(6usize, 1.0f32), (12, -1.0), (19, 1.0), (25, -1.0)] {
        let i = i.min(main.len() - 2);
        let o = main[i];
        let l = r.r(26.0, 70.0) * (1.0 - i as f32 / 46.0);
        let to = (o.0 + l, o.1 + sg * r.r(12.0, 26.0));
        let b = jag(o, to, r, 0.14);
        arcs(p, &b, c, w * 0.5, a * 0.8);
        let m = b[b.len() / 2];
        let twig = jag(m, (m.0 + l * 0.4, m.1 + sg * r.r(3.0, 9.0)), r, 0.16);
        arcs(p, &twig, c, w * 0.26, a * 0.7);
    }
    arcs(p, &main, c, w, a);
}

pub fn charge(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0x6f9cff);
    ends(p, s, (330.0, 260.0), |p, _, reach, r| {
        for (x, q) in [(0.0, 90.0), (reach * 0.35, 60.0)] {
            p.glow((x, 20.0), q, c, 0.20);
        }
        strike(p, reach, c, r, 1.35, 0.95);
    });
}
pub fn bolt(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0x6f9cff);
    ends(p, s, (330.0, 260.0), |p, right, reach, _| {
        // Every end strikes on its own uneven clock: a flash, a gap, a weaker flash.
        let beat = 3.7 + right as u64 as f32 * 1.3;
        let n = (sec / beat) as u64;
        let mut r = Rng::new(n * 13 + s.seed + right as u64);
        let q = sec - n as f32 * beat - r.r(0.0, 1.6);
        let k = if (0.0..0.09).contains(&q) {
            1.0
        } else if (0.13..0.45).contains(&q) {
            0.75 * (1.0 - (q - 0.13) / 0.32)
        } else {
            0.0
        };
        if k > 0.0 {
            p.glow((reach * 0.3, 20.0), 150.0, c, 0.40 * k);
            strike(p, reach * r.r(0.9, 1.25), c, &mut r, 2.0, k);
        }
        // Small sparks crawl near the end all the time.
        let mut r = Rng::new((sec * 9.0) as u64 * 7 + right as u64);
        if r.f() < 0.5 {
            let a = (r.r(4.0, reach * 0.4), r.r(8.0, 40.0));
            let v = jag(a, (a.0 + r.r(10.0, 26.0), a.1 + r.r(-10.0, 10.0)), &mut r, 0.2);
            arcs(p, &v, c, 0.5, 0.9);
        }
    });
}

fn heat(k: f32, c: Rgb) -> Rgb {
    // Young sparks are nearly white, old ones cool to the colour's own red end.
    if k < 0.35 { c.mix(Rgb::of(0xfff1c2), 1.0 - k / 0.35 * 0.75) } else { c.mix(c.tone(0.42, 1.1), (k - 0.35) / 0.65) }
}
pub fn hearth(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xff7a2a);
    let deep = c.tone(0.45, 1.1);
    ends(p, s, (420.0, 360.0), |p, _, reach, r| {
        for i in 0..9 {
            let x = i as f32 / 9.0 * reach * 0.9 + r.r(-14.0, 14.0);
            let k = 1.0 - x.max(0.0) / reach;
            p.glow((x, 52.0 + r.r(0.0, 6.0)), r.r(34.0, 60.0) * (0.55 + 0.45 * k), deep.mix(c, k * 0.6), 0.34 * k);
        }
    });
}
pub fn embers(p: &mut Pen, s: &Site, t: Tint, sec: f32, level: f32) {
    let c = t.or(0xff7a2a);
    flames(p, s, c, sec, level);
    let n = (s.len / 34.0).clamp(8.0, 50.0) as u64;
    for i in 0..n {
        let mut r = Rng::new(s.seed * 43 + i);
        let (period, off, x0) = (r.r(2.6, 6.5), r.f(), near_end(&mut r, s.len));
        let u = (sec / period + off).fract();
        let h = 50.0 - u.powf(0.85) * r.r(26.0, 60.0);
        let q = |u: f32| (sec * 1.3 + off * 20.0 + u * 5.0).sin() * 5.0 * u + noise(u * 5.0 + off * 50.0, i as f32) * 12.0 * u;
        let inward = if x0 < s.len * 0.5 { 1.0 } else { -1.0 };
        let at = (x0 + inward * u * 20.0 + q(u), h);
        let k = (1.0 - u).powf(0.7) * step(0.0, 0.06, u) * (0.72 + 0.28 * (sec * 23.0 + off * 90.0).sin());
        let size = r.r(0.55, 1.6) * (1.0 - u * 0.5) * (1.0 + level * 0.6);
        let col = heat(u, c);
        p.glow(at, size * 6.0, c, 0.5 * k);
        // Streaked along the way it flies.
        let back = (at.0 - inward * 0.5 - (q(u) - q(u - 0.02)) * 1.4, at.1 + size * 2.6);
        p.line(&seg(at, back), size * 0.8, &flat(col, 0.55 * k));
        p.dot(at, size, &flat(col, k));
    }
}

/// Low fire along the screen side at both ends: noise that rises, thinned out by height.
fn flames(p: &mut Pen, s: &Site, c: Rgb, sec: f32, level: f32) {
    let (red, hot) = (c.tone(0.40, 1.1), c.mix(Rgb::of(0xfff0b8), 0.85));
    let ramp: Vec<Rgb> = (0..=32).map(|i| i as f32 / 32.0).map(|t| if t < 0.5 { red.mix(c, t * 2.0) } else { c.mix(hot, t * 2.0 - 1.0) }).collect();
    ends(p, s, (320.0, 240.0), |p, right, reach, _| {
        let sd = right as u8 as f32 * 77.0;
        // Slow swells make some places burn higher than others; one height per unit is plenty.
        let swells: Vec<f32> = (0..=reach as usize + 1).map(|x| x as f32).map(|x| {
            let k = (1.0 - x / reach).max(0.0);
            (10.0 + 40.0 * k.powf(0.8) * (0.35 + 0.65 * noise(x * 0.028 - sec * 0.12, sd)) + 8.0 * level) * k.powf(0.35)
        }).collect();
        p.light((0.0, 6.0, reach, 49.0), |x, y| {
            let k = (1.0 - x / reach).max(0.0);
            let tall = swells[(x.max(0.0) as usize).min(swells.len() - 1)];
            let h = (49.0 - y) / tall;
            if h > 1.0 {
                return (red, 0.0);
            }
            let sway = (y * 0.13 + sec * 2.9 + (x * 0.05 + sd).sin() * 2.0).sin() * 3.6 * h;
            let n = 0.62 * noise((x + sway) * 0.13 + sd, y * 0.055 + sec * 2.1) + 0.38 * noise((x + sway) * 0.29, y * 0.13 + sec * 3.6 + sd);
            let v = ((n - 0.16 - 0.62 * h) * 2.1 * (1.0 - h * h)).clamp(0.0, 1.0);
            (ramp[(v.powf(0.9) * 32.0) as usize], v.powf(1.3) * (0.35 + 0.55 * k))
        });
    });
}

/// Points of one prism and which way it leans.
struct Shard {
    at: P,
    a: f32,
    w: f32,
    h: f32,
    back: bool,
}
fn cluster(right: bool, reach: f32) -> Vec<Shard> {
    let f = (reach / 170.0).clamp(0.5, 1.2);
    let v: &[(f32, f32, f32, f32, bool)] = if right {
        &[(34.0, 0.62, 9.0, 40.0, true), (64.0, 1.0, 7.0, 36.0, true), (2.0, 0.16, 13.0, 45.0, false), (17.0, 0.55, 10.0, 47.0, false), (34.0, 1.02, 8.0, 42.0, false), (52.0, 1.24, 5.5, 34.0, false), (9.0, -0.12, 7.0, 25.0, false)]
    } else {
        &[(16.0, 0.42, 12.0, 46.0, true), (52.0, 0.86, 9.5, 48.0, true), (84.0, 1.12, 7.0, 44.0, true), (2.0, 0.05, 15.0, 44.0, false), (19.0, 0.36, 13.0, 47.0, false), (38.0, 0.74, 11.0, 50.0, false), (56.0, 1.06, 9.0, 52.0, false), (80.0, 1.27, 6.5, 46.0, false), (30.0, 0.05, 7.0, 21.0, false), (64.0, 0.5, 6.0, 19.0, false)]
    };
    v.iter().map(|&(x, a, w, h, back)| Shard { at: (x * f, 51.0), a, w, h, back }).collect()
}
pub fn crystal(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0x86c8ff);
    let (deep, mid, pale) = (c.tone(0.30, 0.95), c.tone(0.60, 1.0), c.tone(0.93, 0.45));
    ends(p, s, (170.0, 130.0), |p, right, reach, r| {
        p.glow((reach * 0.25, 48.0), 70.0, c, 0.34);
        for d in cluster(right, reach) {
            let (w, h) = (d.w * 0.5, d.h);
            let dim = if d.back { 0.55 } else { 1.0 };
            let (shade, body, light) = if d.back { (deep.lift(-0.06), deep.lift(0.06), mid.lift(-0.12)) } else { (deep, mid, pale) };
            // Off-centre apex and unequal faces, as real quartz has.
            let (apex, l, m, rr) = ((r.r(-0.25, 0.1) * w, -h), -w, r.r(-0.35, 0.05) * w, w);
            let (sl, sm, sr) = (-h + d.w * r.r(0.75, 1.0), -h + d.w * r.r(0.95, 1.25), -h + d.w * r.r(0.6, 0.85));
            p.at(place(d.at, d.a, 1.0, 1.0), |p| {
                let out = poly(&[(l, 6.0), (l, sl), apex, (rr, sr), (rr, 6.0)], true);
                p.line(&out, 1.1, &flat(BLACK, 0.4));
                let up = |a: f32| [(0.0, shade, a), (1.0, body, a)];
                p.fill(&poly(&[(l, 6.0), (l, sl), (m, sm), (m, 6.0)], true), &lin((0.0, 0.0), (0.0, -h), &[(0.0, shade, 0.95), (0.6, body, 0.92), (1.0, light.mix(body, 0.4), 0.95)]));
                p.fill(&poly(&[(m, 6.0), (m, sm), (rr, sr), (rr, 6.0)], true), &lin((0.0, 0.0), (0.0, -h), &[(0.0, shade.lift(-0.04), 0.95), (0.7, shade.mix(body, 0.55), 0.92), (1.0, body, 0.95)]));
                p.fill(&poly(&[(l, sl), apex, (m, sm)], true), &flat(light, 0.97));
                p.fill(&poly(&[apex, (rr, sr), (m, sm)], true), &lin((m, sm), apex, &up(0.95)));
                if !d.back {
                    // Light caught inside: a slanted window and a fracture.
                    p.fill(&poly(&[(l * 0.78, -h * 0.18), (l * 0.78, -h * 0.55), (m * 0.6 + l * 0.3, -h * 0.66), (m * 0.6 + l * 0.3, -h * 0.26)], true), &flat(WHITE, 0.24));
                    p.line(&seg((m + w * 0.2, -h * 0.30), (rr * 0.8, -h * 0.42)), 0.35, &flat(WHITE, 0.45));
                    p.line(&seg((m + w * 0.15, -h * 0.34), (rr * 0.55, -h * 0.56)), 0.25, &flat(WHITE, 0.35));
                }
                p.line(&poly(&[(m, 4.0), (m, sm), apex], false), 0.55, &flat(WHITE, 0.75 * dim));
                p.line(&poly(&[(l, 2.0), (l, sl), apex], false), 0.5, &flat(WHITE, 0.6 * dim));
                p.line(&poly(&[(l, sl), (m, sm), (rr, sr)], false), 0.4, &flat(WHITE, 0.55 * dim));
            });
        }
        // Chips on the ground, thinning out.
        for _ in 0..12 {
            let x = reach * r.r(0.45, 1.0);
            let q = r.r(0.8, 2.6) * (1.25 - x / reach);
            p.at(place((x, 47.0 - q * 0.7), r.r(-0.8, 0.8), q, q), |p| {
                p.fill(&svg("M -0.6 0.6 L -0.4 -0.7 L 0.1 -1.1 L 0.6 -0.3 L 0.5 0.6 Z"), &flat(mid, 0.9));
                p.fill(&svg("M -0.4 -0.7 L 0.1 -1.1 L 0 0.6 L -0.6 0.6 Z"), &flat(pale, 0.85));
            });
        }
    });
}
pub fn star(p: &mut Pen, at: P, r: f32, turn: f32, c: Rgb, a: f32) {
    p.at(place(at, turn, r, r), |p| p.fill(&svg("M 0 -1 Q 0.07 -0.07 0.7 0 Q 0.07 0.07 0 1 Q -0.07 0.07 -0.7 0 Q -0.07 -0.07 0 -1 Z"), &flat(c, a)));
}
pub fn glint(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0x86c8ff);
    ends(p, s, (170.0, 130.0), |p, right, reach, _| {
        for (i, d) in cluster(right, reach).iter().enumerate().filter(|(_, d)| !d.back) {
            let period = 4.5 + i as f32 * 0.83;
            let u = ((sec + i as f32 * 1.71) % period) / 0.9;
            if u < 1.0 {
                let k = (u * PI).sin();
                let q = polar(d.at, d.a - PI * 0.5, d.h - 3.0);
                p.glow(q, 9.0, c, 0.8 * k);
                star(p, q, 7.5 * k, u * 0.5, WHITE, k);
            }
        }
    });
}
