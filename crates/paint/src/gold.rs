//! Metal and scrollwork: hand-shaped acanthus leaves on a rinceau, used by the filigree rim and the filigree vine.
use crate::{canvas::*, color::*};

/// Three metals out of one colour: shadow, body, light, glint.
#[derive(Clone, Copy)]
pub struct Metal {
    pub dark: Rgb,
    pub low: Rgb,
    pub mid: Rgb,
    pub high: Rgb,
}
impl Metal {
    pub fn new(c: Rgb) -> Metal {
        let l = c.l().clamp(0.6, 0.86);
        Metal { dark: c.tone(l * 0.32, 0.55), low: c.tone(l * 0.66, 0.95), mid: c.tone(l, 1.0), high: c.tone(0.975, 0.42) }
    }
    /// Light from above over `h` units starting at `y`.
    pub fn ink(&self, y: f32, h: f32, a: f32) -> Ink {
        lin((0.0, y), (h * 0.22, y + h), &[(0.0, self.high, a), (0.26, self.mid, a), (0.52, self.low, a), (0.7, self.mid, a), (1.0, self.low, a)])
    }
}

/// Spiral from the rim of a circle into its centre.
pub fn volute(c: P, r: f32, a0: f32, turns: f32, dir: f32) -> Vec<P> {
    let n = (turns * 26.0) as usize;
    (0..=n)
        .map(|i| {
            let t = i as f32 / n as f32;
            polar(c, a0 + dir * t * turns * TAU, r * (1.0 - t).powf(0.72) * 0.86 + r * 0.14)
        })
        .collect()
}

/// One acanthus leaf: a curling midrib with lobes that lean towards the tip.
#[allow(clippy::too_many_arguments)]
pub fn acanthus(pen: &mut Pen, m: &Metal, at: P, ang: f32, len: f32, wide: f32, curl: f32, a: f32) {
    let n = 40;
    let mut p = at;
    let mid: Vec<P> = (0..=n)
        .map(|i| {
            let t = i as f32 / n as f32;
            let q = p;
            p = polar(p, ang + curl * t * t * 1.3, len / n as f32);
            q
        })
        .collect();
    let lobes = 4.0;
    // Saw with a rounded back: that is what makes the edge read as acanthus and not as a feather.
    let edge = |t: f32| {
        let s = (t * lobes + 0.15).fract();
        (t.powf(0.55) * (1.0 - t).powf(0.62) * 1.75) * (0.62 + 0.38 * (s * PI).sin().powf(0.6)) * if s > 0.86 { 0.86 } else { 1.0 }
    };
    let shape = ribbon(&mid, 0.0, |t| wide * edge(t));
    pen.line(&shape, wide * 0.13 + 0.25, &flat(m.dark, 0.75 * a));
    pen.fill(&shape, &m.ink(at.1.min(p.1) - wide * 0.3, (p.1 - at.1).abs() + wide, a));
    // Shaded half, then veins and the lit midrib.
    pen.fill(&ribbon(&mid, 1.0, |t| wide * edge(t) * 0.5), &flat(m.dark, 0.34 * a));
    for i in 1..4 {
        let j = i * n / 5 + 3;
        let nrm = normal(&mid, j);
        for s in [-1.0f32, 1.0] {
            let to = mid[(j + 5).min(n)];
            let r = wide * 0.33;
            pen.line(&seg(mid[j], (to.0 + nrm.0 * r * s, to.1 + nrm.1 * r * s)), 0.32, &flat(m.dark, 0.5 * a));
        }
    }
    pen.fill(&ribbon(&mid, 0.0, |t| (0.9 * (1.0 - t) + 0.12) * wide * 0.13 + 0.12), &flat(m.high, 0.9 * a));
}

pub fn wire(pen: &mut Pen, m: &Metal, pts: &[P], w: impl Fn(f32) -> f32 + Copy, a: f32) {
    let (lo, hi) = pts.iter().fold((f32::MAX, f32::MIN), |(l, h), p| (l.min(p.1), h.max(p.1)));
    pen.fill(&ribbon(pts, 0.0, |t| w(t) + 0.9), &flat(m.dark, 0.7 * a));
    pen.fill(&ribbon(pts, 0.0, w), &m.ink(lo, (hi - lo).max(1.0), a));
    let lit: Vec<P> = pts.iter().map(|p| (p.0 - 0.12, p.1 - 0.2)).collect();
    pen.fill(&ribbon(&lit, 0.0, |t| w(t) * 0.34), &flat(m.high, 0.85 * a));
}

pub fn bead(pen: &mut Pen, m: &Metal, c: P, r: f32, a: f32) {
    pen.dot(c, r + 0.4, &flat(m.dark, 0.8 * a));
    pen.dot(c, r, &rad((c.0 - r * 0.3, c.1 - r * 0.35), r * 1.5, &[(0.0, m.high, a), (0.35, m.mid, a), (1.0, m.low, a)]));
}

/// A running scroll that starts at x = 0 and dies out near `reach`: each lobe is smaller than the last.
/// `mid` is the axis, `r0` the first radius, `side` which way the first lobe turns.
#[allow(clippy::too_many_arguments)]
pub fn rinceau(pen: &mut Pen, m: &Metal, start: f32, mid: f32, r0: f32, side: f32, reach: f32, a: f32) {
    const SHRINK: f32 = 0.80;
    let mut lobes: Vec<(P, f32, f32)> = Vec::new();
    let (mut x, mut r, mut s) = (start + r0, r0, side);
    while x + r < reach && r > r0 * 0.36 && lobes.len() < 5 {
        lobes.push(((x, mid + s * r * 0.16), r, s));
        let next = r * SHRINK;
        x += (r + next) * 1.06;
        r = next;
        s = -s;
    }
    // The stem weaves between the lobes.
    let mut knots = vec![(start - 2.0, mid + side * r0 * 0.7)];
    for (c, r, s) in &lobes {
        knots.push((c.0 - r * 0.72, c.1 - s * r * 0.62));
        knots.push((c.0, c.1 - s * r));
        knots.push((c.0 + r * 0.72, c.1 - s * r * 0.62));
    }
    let Some(&(lc, lr, ls)) = lobes.last() else { return };
    let tail = (reach - lc.0 - lr).max(4.0);
    knots.push((lc.0 + lr * 1.3, mid));
    knots.push((lc.0 + lr + tail * 0.5, mid + ls * lr * 0.5));
    knots.push((lc.0 + lr + tail, mid + ls * lr * 0.2));
    let stem = spline(&knots, 14);
    let w0 = r0 * 0.17;
    wire(pen, m, &stem, |t| w0 * (1.0 - t).powf(0.8) + 0.22, a);
    for (i, &(c, r, s)) in lobes.iter().enumerate() {
        let f = r / r0;
        // Leaves first: they tuck behind the scroll.
        let root = polar(c, -s * 0.35 * PI, r);
        acanthus(pen, m, root, -s * 0.12, r * 1.25, r * 0.74, s * 1.5, a);
        acanthus(pen, m, polar(c, -s * 0.78 * PI, r), -s * 0.95, r * 0.95, r * 0.56, s * 1.1, a);
        let curl = volute(c, r, -s * 0.5 * PI, 1.2, s);
        wire(pen, m, &curl, |t| w0 * f * (1.15 - t * 0.75) + 0.25, a);
        if i < 4 {
            // The scroll closes on a small opening leaf, not on a dot.
            acanthus(pen, m, polar(c, s * 1.9, r * 0.42), s * 1.9 + s * 2.2, r * 0.62, r * 0.42, s * 2.4, a);
        }
        bead(pen, m, c, r * 0.15 + 0.25, a);
    }
    // The dying tendril carries small paired leaves, then only a bead.
    let from = stem.iter().rposition(|q| q.0 < lc.0 + lr * 1.15).unwrap_or(0);
    let span = stem.len() - 1 - from;
    for i in 0..6 {
        let t = i as f32 / 6.0;
        let j = from + (t * span as f32) as usize;
        let (q, nn) = (stem[j], normal(&stem, j));
        let sd = if i % 2 == 0 { 1.0 } else { -1.0 };
        let dir = nn.0.atan2(nn.1);
        let l = lr * 1.5 * (1.0 - 0.6 * t);
        acanthus(pen, m, q, -dir + sd * 0.62, l, l * 0.42, -sd * 0.9, a);
    }
    bead(pen, m, stem[stem.len() - 1], r0 * 0.06 + 0.3, a);
}
