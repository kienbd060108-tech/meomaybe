//! Edges. The light always comes from above and dies at the sides; no style draws a closed, even rectangle.
use crate::{canvas::*, color::*, gold, material::shade, shape::*};
use mm_core::model::{Edge, Rim, RimStyle};
use tiny_skia::Pixmap;

/// The styles that are light on the edge itself, and the inner glow of all styles.
pub fn light(out: &mut Pixmap, form: &Form, rim: &Rim, edge: Edge, scale: f32) {
    let (c1, c2) = (Rgb::hex(&rim.color, WHITE), Rgb::hex(&rim.color2, WHITE));
    let op = rim.opacity.clamp(0.0, 1.0);
    let s = scale;
    let w = (rim.width.clamp(0.5, 6.0) * s).max(1.0);
    let b = form.rect;
    let across = matches!(edge, Edge::Left | Edge::Right);
    // Position along the bar, 0..1, and how much an edge pixel faces the light.
    let along = |x: f32, y: f32| if across { (y - b.y) / b.h } else { (x - b.x) / b.w };
    let up = |x: f32, y: f32| {
        let (gx, gy) = (form.rim_d(x + 0.5, y) - form.rim_d(x - 0.5, y), form.rim_d(x, y + 0.5) - form.rim_d(x, y - 0.5));
        let l = gx.hypot(gy);
        if l < 0.1 { 0.0 } else { gy / l }
    };
    let ring = |d: f32, at: f32, w: f32| (0.5 + w * 0.5 - (d - at - w * 0.5).abs()).clamp(0.0, 1.0);
    let sides = |t: f32| 1.0 - 0.72 * (2.0 * t - 1.0).abs().powf(2.6);
    // Light on the edge: full from above, a third on vertical sides, a breath underneath.
    let lit = |u: f32, t: f32| if u > 0.0 { lerp(0.30, sides(t), u.powf(1.4)) } else { lerp(0.30, 0.16, -u) };

    if rim.glow > 0.0 && rim.style != RimStyle::None {
        let g = rim.glow.clamp(0.0, 1.0);
        shade(out, form, |x, y, _| {
            let d = form.rim_d(x, y);
            if d > 26.0 * s {
                return (c1, 0.0);
            }
            (c1, g * (0.42 * (-d / (3.5 * s)).exp() + 0.20 * (-d / (10.0 * s)).exp()) * (0.6 + 0.4 * lit(up(x, y), along(x, y))))
        });
    }
    match rim.style {
        RimStyle::None => {}
        RimStyle::Hairline => shade(out, form, |x, y, _| {
            let d = form.rim_d(x, y);
            if d > 9.0 * s {
                return (c1, 0.0);
            }
            let (u, t) = (up(x, y), along(x, y));
            let line = ring(d, 0.0, w) * op * lit(u, t);
            // A second, much weaker line inside gives the edge thickness; the underside gets shade instead of light.
            let inner = if u > 0.0 { op * 0.20 * u * sides(t) * (-(d - w).max(0.0) / (1.6 * s)).exp() } else { 0.0 };
            if u < -0.2 && d > w { (BLACK, 0.16 * -u * (-d / (3.0 * s)).exp()) } else { (c1.mix(c2, t), line.max(inner)) }
        }),
        RimStyle::Double => shade(out, form, |x, y, _| {
            let d = form.rim_d(x, y);
            if d > 9.0 * s {
                return (c1, 0.0);
            }
            let (u, t) = (up(x, y), along(x, y));
            let outer = ring(d, 0.0, w) * op * lit(u, t);
            // The inner line holds the ends like a pair of brackets and lets the middle breathe.
            let hold = step(0.12, 0.96, (2.0 * t - 1.0).abs());
            let inner = ring(d, w + 2.6 * s, (w * 0.7).max(0.8)) * op * 0.95 * hold * (0.62 + 0.38 * u);
            if inner > outer { (c2, inner) } else { (c1, outer) }
        }),
        RimStyle::Glow => {
            let hot = c1.mix(WHITE, 0.72);
            shade(out, form, |x, y, _| {
                let d = form.rim_d(x, y);
                if d > 34.0 * s {
                    return (c1, 0.0);
                }
                let (u, t) = (up(x, y), along(x, y));
                let c = c1.mix(c2, t);
                // A tube never burns evenly along its length.
                let live = 0.62 + 0.38 * noise(x / (90.0 * s), y / (40.0 * s) + 7.0);
                let q = (d - 1.8 * s).abs();
                let tube = (-(q / (0.62 * w)).powi(2)).exp();
                let bloom = 0.55 * (-q / (2.6 * s)).exp() + 0.26 * (-q / (9.0 * s)).exp();
                let k = op * live * (0.66 + 0.34 * u);
                (c.mix(hot, tube * 0.9), (tube + bloom * (1.0 - tube)) * k)
            });
        }
        RimStyle::Gradient => {
            let ramp: Vec<Rgb> = (0..=64).map(|i| c1.mix(c2, i as f32 / 64.0)).collect();
            shade(out, form, |x, y, _| {
                let d = form.rim_d(x, y);
                if d > 16.0 * s {
                    return (c1, 0.0);
                }
                let (u, t) = (up(x, y), along(x, y));
                let c = ramp[(t.clamp(0.0, 1.0) * 64.0).round() as usize];
                let line = ring(d, 0.0, w * 1.15) * (0.55 + 0.45 * u.max(0.0));
                let inner = 0.24 * (-(d - w).max(0.0) / (4.5 * s)).exp() * (0.45 + 0.55 * u.max(0.0));
                (c.lift(0.05 * u.max(0.0)), op * line.max(inner))
            });
        }
        RimStyle::Brush | RimStyle::Notched | RimStyle::Filigree => {}
    }
}

/// The styles that are drawn by hand, in the site's rim space.
pub fn drawn(pen: &mut Pen, site: &Site, rim: &Rim) {
    let (c1, c2) = (Rgb::hex(&rim.color, WHITE), Rgb::hex(&rim.color2, WHITE));
    let op = rim.opacity.clamp(0.0, 1.0);
    match rim.style {
        RimStyle::Brush => brush(pen, site, c1, rim.width, op),
        RimStyle::Notched => notched(pen, site, c1, c2, rim.width, op),
        RimStyle::Filigree => filigree(pen, site, c1, rim.width, op),
        _ => {}
    }
}

/// Two loaded strokes that never meet, as a hand would draw them.
fn brush(pen: &mut Pen, site: &Site, c: Rgb, width: f32, op: f32) {
    let w = 3.7 * width.clamp(0.6, 2.4);
    let seed = (site.seed % 991) as f32;
    let mut stroke = |pts: Vec<P>, heavy: f32, sd: f32| {
        let l = length(&pts);
        if pts.len() < 4 || l < 8.0 {
            return;
        }
        // Slow wander of the hand.
        let pts: Vec<P> = pts
            .iter()
            .enumerate()
            .map(|(i, p)| {
                let n = normal(&pts, i);
                let o = (noise(i as f32 * 0.045, sd) - 0.5) * 1.6;
                (p.0 + n.0 * o, p.1 + n.1 * o)
            })
            .collect();
        let load = |t: f32| step(-0.004, 0.012, t) * (1.0 - 0.72 * t.powf(1.5)) * (1.0 - step(0.93, 1.0, t));
        let body = |t: f32| w * heavy * load(t) * (0.28 + 1.25 * noise(t * l * 0.017, sd + 3.0)) + (noise(t * l * 0.35, sd + 9.0) - 0.5) * 0.55 * load(t);
        let dry = l * 0.42;
        pen.fill(&ribbon(&cut(&pts, 0.0, l * 0.62), 0.0, |t| body(t * 0.62) * (1.0 - step(0.62, 1.0, t))), &flat(c, op));
        // From there on the brush runs dry and splits into hairs.
        let tail = cut(&pts, dry, l);
        for h in 0..7 {
            let o = (h as f32 - 3.0) / 3.0;
            let hair: Vec<P> = tail
                .iter()
                .enumerate()
                .map(|(i, p)| {
                    let (n, t) = (normal(&tail, i), i as f32 / tail.len() as f32);
                    let k = o * w * heavy * (0.42 - 0.12 * t) + (noise(i as f32 * 0.05, h as f32 + sd) - 0.5) * 0.5;
                    (p.0 + n.0 * k, p.1 + n.1 * k)
                })
                .collect();
            let end = 0.55 + 0.45 * hash(h, sd as i32);
            pen.fill(
                &ribbon(&hair, 0.0, |t| {
                    let gap = step(0.30, 0.52, noise(t * l * 0.05 + h as f32 * 7.0, sd + 21.0) + 0.35 * (1.0 - t));
                    (0.32 + 0.6 * hash(h, 5)) * w * 0.34 * heavy * step(0.0, 0.14, t) * (1.0 - step(end - 0.16, end, t)) * gap
                }),
                &flat(c, op * 0.92),
            );
        }
        // Where the brush lands it leaves a small pool.
        pen.fill(&ribbon(&cut(&pts, 0.0, 7.0), 0.0, |t| w * heavy * 1.15 * (t * PI).sin()), &flat(c, op));
    };
    let top = site.arch(2.6);
    let l = length(&top);
    stroke(cut(&top, 0.0, l * 0.80), 1.0, seed);
    let mut back = top;
    back.reverse();
    stroke(cut(&back, 0.0, l * 0.13 + 24.0), 0.85, seed + 31.0);
    let mut under = site.floor(2.2);
    under.reverse();
    let ul = length(&under);
    stroke(cut(&under, 4.0, ul * 0.55), 0.62, seed + 57.0);
}

/// Instrument frame: thick short anchors at the corners, hair lines and ticks between them, open in the middle.
fn notched(pen: &mut Pen, site: &Site, c1: Rgb, c2: Rgb, width: f32, op: f32) {
    let w = width.clamp(0.5, 3.0);
    let hair = 0.85 * w;
    let mut left = site.arch(hair * 0.5);
    let l = length(&left);
    let r0 = site.r.0;
    // Arc length at which the desktop side starts.
    let turn = if site.flush.1 { 0.0 } else { left.iter().position(|p| p.1 <= hair * 0.5 + 0.05).map_or(0.0, |i| length(&left[..=i])) };
    let unit = (site.len / 9.0).clamp(24.0, 110.0);
    for side in 0..2 {
        if side == 1 {
            left.reverse();
        }
        let pts = &left;
        // Base line, dimming towards the middle.
        for (a, b, k) in [(0.0, turn + unit * 1.5, 0.75), (turn + unit * 1.5 + 5.0, turn + unit * 2.6, 0.42), (turn + unit * 2.6 + 9.0, (l * 0.5 - 14.0).max(turn + unit * 2.6 + 9.0), 0.2)] {
            pen.line(&poly(&cut(pts, a, b.min(l * 0.5)), false), hair, &flat(c1, op * k));
        }
        // Anchor over the corner.
        let on = 13.0f32.min(unit * 0.4);
        let thick: Vec<P> = cut(pts, (turn - r0 * 1.5 - 3.0).max(0.0), turn + on);
        pen.fill(&ribbon(&thick, if side == 0 { 0.6 } else { -0.6 }, |_| 2.6 * w), &flat(c1, op));
        // The anchor steps down into a slim bar: two weights, one line.
        let slim = cut(pts, turn + on + 3.0, turn + unit * 0.95);
        pen.fill(&ribbon(&slim, if side == 0 { 0.8 } else { -0.8 }, |t| 1.5 * w * (1.0 - step(0.985, 1.0, t))), &flat(c2, op * 0.95));
        // Ticks: fifth ones longer, spacing opens up as on a slide rule.
        let (mut s, mut i) = (turn + unit * 0.95 + 5.0, 0);
        while s < turn + unit * 2.5 {
            if let Some(&p) = cut(pts, s, s + 0.5).first() {
                let h = if i % 5 == 0 { 4.6 } else { 2.3 };
                pen.line(&seg(p, (p.0, p.1 + h)), 0.7 * w, &flat(c1, op * (0.8 - 0.55 * (s - turn) / (unit * 2.6))));
            }
            s += 3.2 + i as f32 * 0.16;
            i += 1;
        }
    }
    // Screen side: only short brackets at the ends and a slim index in the middle.
    let mut f = site.floor(hair * 0.5);
    for side in [1.0, -1.0] {
        if !f.is_empty() {
            pen.line(&poly(&cut(&f, 0.0, unit * 0.55), false), hair, &flat(c1, op * 0.62));
            pen.fill(&ribbon(&cut(&f, unit * 0.55 + 4.0, unit * 0.55 + 15.0), -0.7 * side, |_| 1.7 * w), &flat(c2, op * 0.75));
            f.reverse();
        }
    }
    let m = site.len * 0.5;
    pen.fill(&poly(&[(m - 5.0, 0.0), (m + 5.0, 0.0), (m + 2.6, 2.4 * w), (m - 2.6, 2.4 * w)], true), &flat(c1, op * 0.85));
}

/// Gold thread with scrollwork in the corners.
fn filigree(pen: &mut Pen, site: &Site, c: Rgb, width: f32, op: f32) {
    let m = gold::Metal::new(c);
    let k = width.clamp(0.6, 2.0);
    let hot = |x: f32| 0.55 + 0.45 * noise(x * 0.021, 4.0 + site.seed as f32 % 13.0);
    let mut run = |pts: &[P], w: f32, a: f32| {
        // Broken into short pieces so the metal catches light unevenly along the bar.
        for s in pts.chunks(9) {
            let Some(&f) = s.first() else { continue };
            let i = pts.iter().position(|p| *p == f).unwrap_or(0);
            let e = (i + 10).min(pts.len());
            let g = hot(f.0);
            pen.line(&poly(&pts[i..e], false), w, &flat(m.low.mix(m.high, g * g), op * a));
        }
    };
    let a = site.arch(0.6);
    run(&a, 1.15 * k, 1.0);
    run(&site.floor(0.6), 0.9 * k, 0.62);
    let inner = site.arch(3.4);
    let il = length(&inner);
    let reach = (site.len * 0.5).min(230.0);
    let gap = |p: Vec<P>| p.into_iter().filter(|p| p.0 > reach * 0.92 && p.0 < site.len - reach * 0.92).collect::<Vec<_>>();
    run(&gap(cut(&inner, 0.0, il)), 0.5 * k, 0.7);
    for right in [false, true] {
        let reach = site.reach(right, reach);
        let old = pen.tf;
        pen.tf = old.pre_concat(site.end(right));
        let x0 = 2.0 + site.r.0 * 0.12;
        // The upper scroll is the melody, the lower one answers it in small.
        gold::rinceau(pen, &m, x0, 13.6, 10.2, 1.0, reach, op);
        if !site.flush.0 {
            gold::rinceau(pen, &m, x0 + 2.0, 38.6, 7.4, -1.0, reach * 0.5, op * 0.92);
        }
        pen.tf = old;
    }
}
