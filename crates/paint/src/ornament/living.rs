//! Blood, scales, water, ink, cat.
use super::{ends, near_end, Tint};
use crate::{canvas::*, color::*, shape::Site};
use tiny_skia::BlendMode;

struct Drip {
    x: f32,
    l: f32,
    w: f32,
}
/// Where it runs down: dense and long at the end of the bar, then single drops.
fn drips(r: &mut Rng, reach: f32) -> Vec<Drip> {
    let mut v = Vec::new();
    let mut x = 5.0;
    while x < reach {
        let k = 1.0 - x / reach;
        let long = r.f();
        v.push(Drip { x, l: (6.0 + 34.0 * long * long) * (0.25 + 0.75 * k), w: r.r(1.7, 3.4) * (0.7 + 0.3 * k) });
        x += r.r(7.0, 17.0) * (1.0 + 1.1 * (1.0 - k));
    }
    v
}
fn bead(p: &mut Pen, at: P, r: f32, stretch: f32, c: Rgb) {
    let drop = |q: f32| {
        let (x, y, s) = (at.0, at.1, stretch);
        path(|b| {
            b.move_to(x, y - q * s);
            b.cubic_to(x + q * 0.35, y - q * (s * 0.45), x + q, y - q * 0.55, x + q, y);
            b.cubic_to(x + q, y + q * 0.56, x + q * 0.56, y + q, x, y + q);
            b.cubic_to(x - q * 0.56, y + q, x - q, y + q * 0.56, x - q, y);
            b.cubic_to(x - q, y - q * 0.55, x - q * 0.35, y - q * (s * 0.45), x, y - q * s);
            b.close();
        })
    };
    p.fill(&drop(r + 0.5), &flat(BLACK, 0.4));
    p.fill(&drop(r), &rad((at.0 + r * 0.25, at.1 + r * 0.3), r * 1.9, &[(0.0, c.lift(0.09), 1.0), (0.5, c, 1.0), (1.0, c.tone(0.24, 1.0), 1.0)]));
    p.at(place((at.0 - r * 0.42, at.1 - r * 0.25), 0.5, r * 0.17, r * 0.42), |p| p.dot((0.0, 0.0), 1.0, &flat(WHITE, 0.85)));
}
pub fn blood(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xb5121f);
    let dark = c.tone(0.20, 0.95);
    ends(p, s, (420.0, 330.0), |p, _, reach, r| {
        let v = drips(r, reach);
        let pool = |x: f32| (6.8 * (1.0 - x / reach).max(0.0).powf(0.7) + 1.1) * (0.72 + 0.5 * noise(x * 0.045, 2.0)) * (1.0 - step(reach * 0.9, reach, x));
        // One outline for pool and drips, with the wide shoulders surface tension gives them.
        let deep = |x: f32| v.iter().fold(pool(x), |m, d| {
            let q = (x - d.x).abs();
            let neck = d.w * 0.72;
            let y = if q < neck { d.l } else { d.l * 0.42 * (-(q - neck) / (d.w * 1.15)).exp() };
            m.max(pool(x) * 0.75 + y)
        });
        let n = (reach * 2.5) as usize;
        let line: Vec<P> = (0..=n).map(|i| i as f32 / 2.5).map(|x| (x - 1.0, deep(x))).collect();
        let mut shape = line.clone();
        shape.push((reach, -3.0));
        shape.push((-3.0, -3.0));
        let body = poly(&shape, true);
        p.soft(2.4, BlendMode::SourceOver, 0.6, |p| p.at(shift(0.8, 1.6), |p| p.fill(&body, &flat(BLACK, 1.0))));
        p.line(&poly(&line, false), 0.9, &flat(dark, 1.0));
        p.fill(&body, &lin((0.0, 0.0), (0.0, 40.0), &[(0.0, dark, 1.0), (0.13, c.lift(-0.06), 1.0), (0.45, c, 1.0), (1.0, c.lift(0.04), 1.0)]));
        // Wet light on the lower lip of the pool.
        let lip: Vec<P> = line.iter().map(|q| (q.0, pool(q.0) * 0.62)).collect();
        for part in lip.chunks(34).step_by(2) {
            p.fill(&ribbon(part, 0.0, |t| 0.95 * swell(t)), &flat(c.mix(WHITE, 0.55), 0.75));
        }
        for d in &v {
            let y = pool(d.x) * 0.75 + d.l;
            bead(p, (d.x - 1.0, y - d.w * 0.35), d.w * 1.06, 2.4, c);
            if d.l > 11.0 {
                let a = bez((d.x - 1.0 - d.w * 0.34, 5.0), (d.x - 1.0 - d.w * 0.4, y * 0.4), (d.x - 1.0 - d.w * 0.3, y * 0.6), (d.x - 1.0 - d.w * 0.36, y - d.w * 2.0), 12);
                p.fill(&ribbon(&a, 0.0, |t| 0.75 * swell(t)), &flat(c.mix(WHITE, 0.6), 0.8));
            }
        }
    });
}
pub fn drip(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0xb5121f);
    ends(p, s, (420.0, 330.0), |p, _, reach, r| {
        let v = drips(r, reach);
        for (i, d) in v.iter().filter(|d| d.l > 9.0).enumerate() {
            // A bead gathers at the tip, hangs, lets go and falls.
            let period = 5.0 + (i * 3 % 5) as f32 * 1.9;
            let u = ((sec + i as f32 * 2.3) % period) / period;
            let tip = d.l + 4.0;
            let (y, q, st) = if u < 0.72 {
                let k = u / 0.72;
                (tip + 3.6 * k * k, d.w * (0.55 + 0.5 * k), 1.9 + 1.4 * k)
            } else {
                let k = (u - 0.72) * period;
                (tip + 3.6 + 210.0 * k * k, d.w * 0.86, 2.2)
            };
            if y < 56.0 {
                bead(p, (d.x - 1.0, y), q, st, c);
            }
        }
    });
}

/// Rows of scales from the end to the tail.
const N: i32 = 19;
fn scale_at(i: i32, j: i32, reach: f32) -> Option<(P, f32, f32)> {
    let f = reach / 300.0;
    // Scales shrink towards the middle of the bar, like the flank running into the tail.
    let u = i as f32 / N as f32;
    let x = (u + 0.42 * u * (1.0 - u)) * reach / 1.02 - 4.0;
    let q = lerp(15.5, 4.6, u.powf(0.8));
    let pitch = q * 1.12;
    let y = 24.0 + (j as f32 + if i % 2 == 0 { 0.5 } else { 0.0 }) * pitch + (x * 0.016).sin() * 3.0;
    let gone = u + 0.34 * (hash(i, j + 50) - 0.5) + 0.12 * ((y - 24.0) / 24.0).abs();
    (gone < 0.93 && y > -12.0 && y < 60.0).then_some(((x, y), q * f.clamp(0.75, 1.1), gone))
}
const SCALE: &str = "M -0.7 0 C -0.7 -0.75 0.25 -1.02 0.78 -0.42 C 1.0 -0.2 1.22 -0.1 1.4 0 C 1.22 0.1 1.0 0.2 0.78 0.42 C 0.25 1.02 -0.7 0.75 -0.7 0 Z";
pub fn scales(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0x1f8f7a);
    let (dark, lit) = (c.tone(0.17, 0.7), c.tone(0.90, 0.6));
    let shape = svg(SCALE);
    ends(p, s, (330.0, 250.0), |p, _, reach, _| {
        for i in (0..N).rev() {
            for j in -6..=6 {
                let Some((at, q, gone)) = scale_at(i, j, reach) else { continue };
                let a = 1.0 - step(0.72, 0.93, gone);
                // Belly light: rows near the top take the sky, lower rows fall into shade.
                let up = 1.0 - (at.1 / 48.0).clamp(0.0, 1.0);
                let l = c.lab();
                // Mother-of-pearl: the hue leans one way towards the light and the other way in the shade.
                let turn = 0.55 * (at.0 / reach) - 0.45 * up + 0.35 * (hash(i, j * 5) - 0.5);
                let hue = Rgb::from_lab([l[0], l[1] * turn.cos() - l[2] * turn.sin(), l[1] * turn.sin() + l[2] * turn.cos()]);
                let body = hue.lift(0.16 * up - 0.19 + 0.08 * hash(i * 3, j * 7));
                p.at(place(at, 0.05 * (at.0 * 0.03).sin(), q, q), |p| {
                    p.at(shift(0.12, 0.10), |p| p.fill(&shape, &flat(BLACK, 0.5 * a)));
                    p.fill(&shape, &lin((-0.6, 0.0), (1.4, 0.0), &[(0.0, dark, a), (0.45, body.lift(-0.07), a), (0.85, body.lift(0.09), a), (1.0, body.mix(lit, 0.35 + 0.5 * up), a)]));
                    // Upper lip catches a thin line of light; a keel runs down the middle.
                    p.line(&svg("M -0.2 -0.74 C 0.25 -0.86 0.6 -0.58 0.78 -0.40 C 1.0 -0.18 1.2 -0.09 1.36 0"), 0.09, &flat(lit, (0.45 + 0.5 * up) * a));
                    p.line(&svg("M -0.1 0 Q 0.6 0.03 1.3 0"), 0.07, &flat(lit, 0.38 * a));
                    p.line(&svg("M 1.36 0 C 1.2 0.09 1.0 0.18 0.78 0.40 C 0.5 0.68 0.2 0.84 -0.1 0.78"), 0.08, &flat(BLACK, 0.45 * a));
                });
            }
        }
    });
}
pub fn sheen(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0x1f8f7a);
    let lit = c.tone(0.95, 0.55);
    let shape = svg(SCALE);
    ends(p, s, (330.0, 250.0), |p, right, reach, _| {
        // The body breathes: a ripple of light runs from the end to the tail and rests.
        let front = ((sec + 2.0 * right as u8 as f32) % 6.5) / 3.0 * 1.5 - 0.25;
        for i in 0..N {
            for j in -6..=6 {
                let Some((at, q, gone)) = scale_at(i, j, reach) else { continue };
                let k = (-((at.0 / reach - front + (at.1 - 24.0) * 0.003) * 7.5).powi(2)).exp() * (1.0 - step(0.72, 0.93, gone));
                if k > 0.04 {
                    p.at(place(at, 0.0, q, q), |p| p.fill(&shape, &lin((-0.2, 0.0), (1.4, 0.0), &[(0.0, lit, 0.0), (0.7, lit, 0.16 * k), (1.0, lit, 0.75 * k)])));
                }
            }
        }
    });
}

pub fn bubble(p: &mut Pen, at: P, r: f32, c: Rgb, a: f32) {
    let l = c.lab();
    // Soap film: the rim drifts to the neighbouring hues.
    let (h1, h2) = (Rgb::from_lab([0.84, -l[2] * 0.9 + 0.02, l[1] * 0.9]), Rgb::from_lab([0.74, 0.11, -0.09]).mix(c, 0.35));
    p.dot(at, r, &rad((at.0 + r * 0.08, at.1 + r * 0.1), r * 1.08, &[(0.0, c, 0.05 * a), (0.55, c, 0.16 * a), (0.78, h2, 0.40 * a), (0.91, h1, 0.75 * a), (1.0, c, 1.0 * a)]));
    if r < 1.5 {
        return;
    }
    p.at(place(at, 0.0, r, r), |p| {
        p.fill(&svg("M -0.80 -0.18 C -0.76 -0.52 -0.50 -0.78 -0.14 -0.82 C -0.40 -0.66 -0.62 -0.46 -0.80 -0.18 Z"), &flat(WHITE, 0.95 * a));
        p.dot((-0.70, 0.12), 0.075, &flat(WHITE, 0.8 * a));
        p.fill(&svg("M 0.30 0.80 C 0.56 0.70 0.74 0.50 0.82 0.24 C 0.70 0.44 0.52 0.62 0.30 0.80 Z"), &flat(h1.mix(WHITE, 0.5), 0.7 * a));
    });
}
pub fn foam(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0x6fd6ff);
    ends(p, s, (250.0, 190.0), |p, _, reach, r| {
        p.glow((0.0, 50.0), 70.0, c, 0.22);
        let mut put: Vec<(P, f32)> = Vec::new();
        // Packed foam: every new bubble must touch nothing, big ones first.
        for i in 0..900 {
            let q = if i < 40 { r.r(7.0, 12.5) } else if i < 260 { r.r(3.0, 6.5) } else { r.r(0.8, 2.6) };
            let u = r.f().powf(1.5);
            let at = (u * reach * 0.95, 49.0 - r.f().powf(1.3) * (46.0 * (1.0 - u).powf(1.4) + 3.0));
            let q = q * (1.0 - 0.5 * u);
            if put.iter().all(|(o, w)| (o.0 - at.0).hypot(o.1 - at.1) > w + q + 0.25) {
                put.push((at, q));
                bubble(p, at, q, c, 0.95);
            }
        }
    });
}
pub fn bubbles(p: &mut Pen, s: &Site, t: Tint, sec: f32, level: f32) {
    let c = t.or(0x6fd6ff);
    let n = (s.len / 60.0).clamp(5.0, 26.0) as u64;
    for i in 0..n {
        let mut r = Rng::new(s.seed * 47 + i);
        let (period, off, x0) = (r.r(5.0, 11.0), r.f(), near_end(&mut r, s.len));
        let k = sec / period + off;
        let u = k.fract();
        let q = r.r(1.4, 5.4) * (0.8 + 0.2 * u) * (1.0 + 0.4 * level);
        let y = 54.0 - u * 58.0;
        let x = x0 + (sec * r.r(0.8, 1.6) + off * 20.0).sin() * 3.6;
        // Wobbles as it climbs, pops just before the edge.
        let pop = step(0.93, 0.99, u);
        let w = 1.0 + 0.06 * (sec * 5.0 + off * 30.0).sin();
        if pop < 1.0 {
            p.at(place((x, y), 0.0, w * (1.0 + pop * 0.5), (1.0 + pop * 0.5) / w), |p| bubble(p, (0.0, 0.0), q, c, 1.0 - pop));
        }
    }
}

pub fn ink(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xf3efe6);
    ends(p, s, (430.0, 230.0), |p, right, reach, r| {
        let k = if right { 0.74 } else { 1.0 };
        let side = right as u8 as f32;
        // One loaded swing of a wide brush: full at the end of the bar, splitting into hairs as it lifts.
        let sweep = bez((-16.0, 38.0), (reach * 0.18, 34.0), (reach * 0.45, 13.0), (reach, 19.0), 130);
        let n = 58;
        for h in 0..n {
            let o = (h as f32 / (n - 1) as f32) * 2.0 - 1.0;
            let sd = h as f32 * 0.83 + side * 60.0;
            let end = lerp(0.42, 1.0, hash(h, 9 + right as i32)) * (1.0 - 0.45 * o.abs().powi(3));
            let hair: Vec<P> = sweep
                .iter()
                .enumerate()
                .map(|(i, q)| {
                    let t = i as f32 / 130.0;
                    // The bundle narrows as pressure comes off, and its edge is never straight.
                    let half = 15.5 * k * (1.0 - 0.60 * t.powf(1.2)) * (0.86 + 0.28 * noise(t * 5.0, if o > 0.0 { 8.0 } else { 3.0 } + side));
                    let nn = normal(&sweep, i);
                    let d = o * half + (noise(t * 7.0, sd) - 0.5) * 1.6;
                    (q.0 + nn.0 * d, q.1 + nn.1 * d)
                })
                .collect();
            p.fill(
                &ribbon(&hair, 0.0, |t| {
                    let wet = 1.25 - 1.45 * (t / end) - 0.30 * o.abs();
                    let dry = step(0.30, 0.52, noise(t * 21.0 + h as f32 * 0.31, sd * 1.7) + wet);
                    1.05 * k * dry * (1.0 - step(end - 0.16, end, t)) * (0.65 + 0.7 * hash(h, 3))
                }),
                &flat(c, 0.96),
            );
        }
        // Thrown ink: heavy drops close to the stroke, stretched along the swing, dust farther out.
        for i in 0..80 {
            let u = r.f().powf(1.3) * 0.95;
            let a = sweep[(u * 130.0) as usize];
            let far = 7.0 + r.f().powi(2) * 24.0;
            let at = (a.0 + r.r(-6.0, 22.0), a.1 + r.sign() * (far + 9.0 * (1.0 - u)) * k);
            let q = k * (0.3 + 3.1 * r.f().powi(7) + if i < 5 { 1.3 } else { 0.0 });
            p.at(place(at, -0.18 + r.r(-0.35, 0.35), q * r.r(1.0, 1.9), q), |p| p.dot((0.0, 0.0), 1.0, &flat(c, 1.0)));
        }
        // Pooled edge where the brush was set down.
        let pool: Vec<P> = [(-14.0, 20.0), (6.0, 21.0), (17.0, 24.5), (22.0, 33.0), (15.0, 43.0), (2.0, 47.0), (-14.0, 48.0)].iter().map(|q| (q.0 * k + r.r(-1.0, 1.0), lerp(38.0, q.1, k) + r.r(-0.8, 0.8))).collect();
        p.fill(&blob(&pool), &flat(c, 1.0));
    });
}

fn print(p: &mut Pen, at: P, a: f32, r: f32, c: Rgb, k: f32) {
    p.at(place(at, a, r, r), |p| {
        // Four toes and a three-lobed heel pad, slightly pressed in.
        for (x, y, q, t) in [(-0.74, -0.28, 0.26, -0.45), (-0.28, -0.80, 0.29, -0.14), (0.28, -0.80, 0.29, 0.14), (0.74, -0.28, 0.26, 0.45)] {
            p.at(place((x, y), t, q, q * 1.32), |p| p.dot((0.0, 0.0), 1.0, &lin((0.0, -1.0), (0.0, 1.0), &[(0.0, c.lift(-0.10), k), (1.0, c.lift(0.03), k)])));
        }
        p.fill(&svg("M 0 -0.32 C 0.34 -0.32 0.44 0.02 0.62 0.22 C 0.84 0.48 0.62 0.86 0.30 0.78 C 0.12 0.74 -0.12 0.74 -0.30 0.78 C -0.62 0.86 -0.84 0.48 -0.62 0.22 C -0.44 0.02 -0.34 -0.32 0 -0.32 Z"), &lin((0.0, -0.3), (0.0, 0.8), &[(0.0, c.lift(-0.10), k), (1.0, c.lift(0.04), k)]));
    });
}
/// Where the cat steps: position and direction of print `i`.
fn tread(i: i32) -> (P, f32) {
    let (k, side) = (i as f32 * 0.6, if i % 2 == 0 { -1.0 } else { 1.0 });
    ((14.0 + i as f32 * 21.0, 24.0 + side * 8.0 + k.sin() * 4.0), PI * 0.5 + side * 0.10 + k.cos() * 0.12)
}
/// Old prints it always follows.
pub fn cat(p: &mut Pen, s: &Site, t: Tint) {
    let c = t.or(0xffd9c4);
    let steps = (s.reach(false, 420.0) / 21.0) as i32;
    for i in 0..steps {
        let (at, a) = tread(i);
        print(p, at, a, 6.4, c, 0.15 * (1.0 - 0.6 * i as f32 / steps as f32));
    }
}
pub fn paws(p: &mut Pen, s: &Site, t: Tint, sec: f32, _: f32) {
    let c = t.or(0xffd9c4);
    // A cat walks in from the left end, prints appear one by one and fade from the oldest.
    let steps = (s.reach(false, 420.0) / 21.0) as i32;
    let cycle = steps as f32 * 0.42 + 7.0;
    let u = sec % cycle;
    for i in 0..steps {
        let born = i as f32 * 0.42;
        let age = u - born;
        let fade = step(0.0, 0.12, age) * (1.0 - step(5.0, 7.0, age));
        if fade <= 0.0 {
            continue;
        }
        let (at, a) = tread(i);
        print(p, at, a, 6.6 * (1.0 + 0.12 * (1.0 - step(0.0, 0.2, age))), c, 0.92 * fade * (1.0 - 0.45 * i as f32 / steps as f32));
    }
    peek(p, s, c, sec);
}
/// The cat itself, looking over the screen edge near the other end.
fn peek(p: &mut Pen, s: &Site, c: Rgb, sec: f32) {
    if s.len < 220.0 || !s.ends.1 {
        return;
    }
    let u = sec % 17.0;
    let up = step(0.0, 0.6, u) * (1.0 - step(11.0, 11.7, u));
    // Ears first, then the eyes; it ducks for a moment before it dares.
    let up = up * if u < 2.2 { 0.42 } else { lerp(0.42, 1.0, step(2.2, 2.9, u)) };
    // Clear of the clock on a wide bar.
    let at = (s.len - (s.len * 0.2).clamp(74.0, 330.0), 78.0 - 41.0 * up);
    let fur = Rgb::of(0x23212a);
    let line = c;
    let twitch = if (6.0..6.35).contains(&u) || (8.4..8.6).contains(&u) { ((u * 40.0).sin()) * 0.12 } else { 0.0 };
    p.at(shift(at.0, at.1), |p| {
        let tail = spline(&[(26.0, 26.0), (42.0, 14.0 - 2.0 * (sec * 1.6).sin()), (47.0 + 4.0 * (sec * 1.6).sin(), -4.0), (43.0 + 9.0 * (sec * 1.6 - 0.8).sin(), -19.0)], 10);
        p.line(&poly(&tail, false), 6.2, &flat(line, 0.55));
        p.line(&poly(&tail, false), 5.2, &flat(fur, 1.0));
        for sd in [-1.0f32, 1.0] {
            p.at(place((sd * 11.5, -8.0), sd * (0.08 + twitch), sd, 1.0), |p| {
                let ear = svg("M -8 3 C -6 -6 1 -14 5.5 -16.5 C 8.5 -10 9.5 -2 8 6 Z");
                p.fill(&ear, &flat(fur, 1.0));
                p.fill(&svg("M -4 1 C -2.5 -5 1.5 -10 4.6 -12.4 C 6.3 -8 6.8 -3 6 2 Z"), &flat(c.tone(0.68, 1.1), 0.9));
                p.line(&svg("M -8 3 C -6 -6 1 -14 5.5 -16.5 C 8.5 -10 9.5 -2 8 6"), 0.6, &flat(line, 0.75));
            });
        }
        let head = svg("M -21 10 C -22 -2 -13 -11 0 -11 C 13 -11 22 -2 21 10 C 20 19 11 24 0 24 C -11 24 -20 19 -21 10 Z");
        p.fill(&head, &lin((0.0, -11.0), (0.0, 20.0), &[(0.0, fur.lift(0.08), 1.0), (1.0, fur, 1.0)]));
        p.line(&svg("M -21 10 C -22 -2 -13 -11 0 -11 C 13 -11 22 -2 21 10"), 0.6, &flat(line, 0.75));
        let shut = [(4.3, 0.16), (9.2, 0.14), (9.5, 0.14)].iter().any(|&(a, d)| (a..a + d).contains(&u));
        let look = if u > 7.0 { 2.0 } else { -2.4 };
        for sd in [-1.0f32, 1.0] {
            let e = (sd * 9.2, 4.0);
            if shut {
                p.line(&svg("M -4 0 Q 0 2.4 4 0").transform(shift(e.0, e.1)).unwrap_or_else(|| seg(e, e)), 1.0, &flat(line, 0.9));
            } else {
                p.dot(e, 5.0, &rad((e.0, e.1 + 2.0), 6.0, &[(0.0, Rgb::of(0xffe27a), 1.0), (1.0, Rgb::of(0xe79a2c), 1.0)]));
                p.at(place((e.0 + look * 0.6, e.1), 0.0, 1.7, 3.9), |p| p.dot((0.0, 0.0), 1.0, &flat(Rgb::of(0x15110f), 1.0)));
                p.dot((e.0 - 1.6, e.1 - 1.9), 1.15, &flat(WHITE, 0.95));
            }
        }
        p.fill(&svg("M -1.7 10 Q 0 9 1.7 10 Q 0.8 12 0 12.1 Q -0.8 12 -1.7 10 Z"), &flat(c.tone(0.74, 1.1), 1.0));
        for sd in [-1.0f32, 1.0] {
            for i in 0..2 {
                let y = 9.5 + i as f32 * 2.6;
                p.line(&seg((sd * 13.0, y), (sd * 27.0, y - 2.4 + i as f32 * 3.0)), 0.4, &flat(line, 0.7));
            }
        }
    });
}
