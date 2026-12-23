//! Silhouettes. Everything is one signed distance function, so fills, rims and the final clip agree to the sub-pixel.
use crate::canvas::{bez, lerp, P};
use mm_core::model::{Edge, Shape};
use tiny_skia::Transform;

/// Device pixels, relative to the painted surface.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Rect {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}
impl Rect {
    pub fn new(x: f32, y: f32, w: f32, h: f32) -> Self {
        Rect { x, y, w, h }
    }
}

#[derive(Clone, Debug)]
pub struct Form {
    pub rect: Rect,
    /// Top-left, top-right, bottom-right, bottom-left.
    r: [f32; 4],
    bevel: bool,
    /// Corner exponent: 2 is a circle, a little more is a continuous "squircle" corner.
    n: f32,
    /// The rect seen by rims: sides that lie on the screen edge are pushed far away, so no line is drawn there.
    rim: Rect,
}

fn sd(b: &Rect, r: &[f32; 4], bevel: bool, n: f32, x: f32, y: f32) -> f32 {
    let (cx, cy) = (b.x + b.w * 0.5, b.y + b.h * 0.5);
    let i = match (x < cx, y < cy) {
        (true, true) => 0,
        (false, true) => 1,
        (false, false) => 2,
        (true, false) => 3,
    };
    let r = r[i];
    let (dx, dy) = (b.w * 0.5 - (x - cx).abs(), b.h * 0.5 - (y - cy).abs());
    if bevel {
        return dx.min(dy).min((dx + dy - r) * std::f32::consts::FRAC_1_SQRT_2);
    }
    let (qx, qy) = (r - dx, r - dy);
    if qx > 0.0 && qy > 0.0 {
        let l = if n == 2.0 { qx.hypot(qy) } else { (qx.powf(n) + qy.powf(n)).powf(1.0 / n) };
        r - l
    } else {
        dx.min(dy)
    }
}

impl Form {
    pub fn new(rect: Rect, shape: Shape, edge: Edge, radius: f32) -> Form {
        let max = rect.w.min(rect.h) * 0.5;
        let pill = shape == Shape::TriplePill;
        let mut r = if pill { max } else { radius.clamp(0.0, max) };
        // A continuous corner needs a little more room to look as round as a circle of the same radius.
        let n = if pill || r > max * 0.85 { 2.0 } else { 2.5 };
        if n > 2.0 {
            r = (r * 1.18).min(max);
        }
        // Corners that touch the desktop, for the bar edge.
        let inner = match edge {
            Edge::Bottom => [true, true, false, false],
            Edge::Top => [false, false, true, true],
            Edge::Left => [false, true, true, false],
            Edge::Right => [true, false, false, true],
        };
        let mut rim = rect;
        let far = 1e4;
        let mut push = |e: Edge| match e {
            Edge::Bottom => rim.h += far,
            Edge::Top => (rim.y, rim.h) = (rim.y - far, rim.h + far),
            Edge::Left => (rim.x, rim.w) = (rim.x - far, rim.w + far),
            Edge::Right => rim.w += far,
        };
        let r = match shape {
            Shape::Full => {
                push(edge);
                if matches!(edge, Edge::Bottom | Edge::Top) {
                    push(Edge::Left);
                    push(Edge::Right);
                } else {
                    push(Edge::Top);
                    push(Edge::Bottom);
                }
                [0.0; 4]
            }
            Shape::AttachedTop => {
                push(edge);
                inner.map(|i| if i { r } else { 0.0 })
            }
            Shape::Bevel => inner.map(|i| if i { r } else { r * 0.4 }),
            _ => [r; 4],
        };
        Form { rect, r, bevel: shape == Shape::Bevel, n, rim }
    }
    /// Distance to the silhouette, positive inside.
    pub fn d(&self, x: f32, y: f32) -> f32 {
        sd(&self.rect, &self.r, self.bevel, self.n, x, y)
    }
    /// Distance to the nearest edge that carries a rim.
    pub fn rim_d(&self, x: f32, y: f32) -> f32 {
        sd(&self.rim, &self.r, self.bevel, self.n, x, y)
    }
}

/// One island as the ornaments see it: 48 units high, `len` units long, y = 0 on the desktop side (at the top for a top bar).
#[derive(Clone, Debug)]
pub struct Site {
    pub len: f32,
    pub tf: Transform,
    /// Like `tf`, but y = 0 is always the desktop side: rims need that, hanging art does not.
    pub rim_tf: Transform,
    /// Which ends are the outer ends of the whole bar. An inner island grows smaller art.
    pub ends: (bool, bool),
    pub seed: u64,
    /// Corner radii in units: desktop side, screen side.
    pub r: (f32, f32),
    pub bevel: bool,
    /// The screen side is flush with the screen, and the short sides too.
    pub flush: (bool, bool),
}

impl Site {
    pub fn new(f: &Form, shape: Shape, edge: Edge, ends: (bool, bool), seed: u64) -> Site {
        let b = f.rect;
        let (l, t) = if matches!(edge, Edge::Top | Edge::Bottom) { (b.w, b.h) } else { (b.h, b.w) };
        let k = (t / 48.0).max(0.01);
        let tf = match edge {
            Edge::Bottom => Transform::from_row(k, 0.0, 0.0, k, b.x, b.y),
            Edge::Top => Transform::from_row(k, 0.0, 0.0, k, b.x, b.y),
            Edge::Right => Transform::from_row(0.0, -k, k, 0.0, b.x, b.y + b.h),
            Edge::Left => Transform::from_row(0.0, k, -k, 0.0, b.x + b.w, b.y),
        };
        let (a, z) = match edge {
            Edge::Bottom => (f.r[0], f.r[3]),
            Edge::Top => (f.r[3], f.r[0]),
            Edge::Left => (f.r[1], f.r[0]),
            Edge::Right => (f.r[0], f.r[1]),
        };
        Site {
            len: l / k,
            tf,
            rim_tf: if edge == Edge::Top { Transform::from_row(k, 0.0, 0.0, -k, b.x, b.y + b.h) } else { tf },
            ends,
            seed,
            r: (a / k, z / k),
            bevel: shape == Shape::Bevel,
            flush: (matches!(shape, Shape::Full | Shape::AttachedTop), shape == Shape::Full),
        }
    }
    /// Pen space with x growing inwards from one end. The right end is mirrored.
    pub fn end(&self, right: bool) -> Transform {
        if right { Transform::from_row(-1.0, 0.0, 0.0, 1.0, self.len, 0.0) } else { Transform::identity() }
    }
    /// How far art may grow from one end, given what it would like.
    pub fn reach(&self, right: bool, want: f32) -> f32 {
        let outer = if right { self.ends.1 } else { self.ends.0 };
        (if outer { want } else { want * 0.55 }).min(self.len * 0.48)
    }
    /// The silhouette at `inset`, from the screen-side left corner up over the desktop side to the screen-side right corner.
    pub fn arch(&self, inset: f32) -> Vec<P> {
        let (l, t, b, r) = (inset, inset, 48.0 - inset, self.len - inset);
        let (r0, r1) = ((self.r.0 - inset).max(0.0), (self.r.1 - inset).max(0.0));
        let line = |a: P, b: P, v: &mut Vec<P>| {
            let n = ((b.0 - a.0).hypot(b.1 - a.1) / 3.0).ceil().max(1.0) as usize;
            v.extend((0..=n).map(|i| (lerp(a.0, b.0, i as f32 / n as f32), lerp(a.1, b.1, i as f32 / n as f32))));
        };
        let mut v = Vec::new();
        if self.flush.1 {
            line((0.0, t), (self.len, t), &mut v);
            return v;
        }
        let k = if self.bevel { 1.0 / 3.0 } else { 0.5523 };
        let corner = |a: P, c: P, d: P, v: &mut Vec<P>| {
            let m = |p: P| (lerp(p.0, c.0, k), lerp(p.1, c.1, k));
            if self.bevel { line(a, d, v) } else { v.extend(bez(a, m(a), m(d), d, 10)) }
        };
        if !self.flush.0 {
            corner((l + r1, b), (l, b), (l, b - r1), &mut v);
        }
        line((l, if self.flush.0 { 48.0 } else { b - r1 }), (l, t + r0), &mut v);
        corner((l, t + r0), (l, t), (l + r0, t), &mut v);
        line((l + r0, t), (r - r0, t), &mut v);
        corner((r - r0, t), (r, t), (r, t + r0), &mut v);
        line((r, t + r0), (r, if self.flush.0 { 48.0 } else { b - r1 }), &mut v);
        if !self.flush.0 {
            corner((r, b - r1), (r, b), (r - r1, b), &mut v);
        }
        v.dedup_by(|a, b| (a.0 - b.0).abs() + (a.1 - b.1).abs() < 0.05);
        v
    }
    /// The screen side, left to right. Empty when it is flush.
    pub fn floor(&self, inset: f32) -> Vec<P> {
        if self.flush.0 {
            return Vec::new();
        }
        let r1 = self.r.1.max(inset);
        let n = ((self.len - 2.0 * r1) / 3.0).ceil().max(1.0) as usize;
        (0..=n).map(|i| (lerp(r1, self.len - r1, i as f32 / n as f32), 48.0 - inset)).collect()
    }
}

/// The part of a polyline between two arc lengths.
pub fn cut(p: &[P], from: f32, to: f32) -> Vec<P> {
    let (mut s, mut out) = (0.0, Vec::new());
    for w in p.windows(2) {
        let (a, b) = (w[0], w[1]);
        let l = (b.0 - a.0).hypot(b.1 - a.1);
        if l <= 0.0 {
            continue;
        }
        let at = |d: f32| (lerp(a.0, b.0, (d - s) / l), lerp(a.1, b.1, (d - s) / l));
        if s + l >= from && s <= to {
            if out.is_empty() {
                out.push(at(from.max(s)));
            }
            out.push(at(to.min(s + l)));
        }
        s += l;
    }
    out
}
pub fn length(p: &[P]) -> f32 {
    p.windows(2).map(|w| (w[1].0 - w[0].0).hypot(w[1].1 - w[0].1)).sum()
}
