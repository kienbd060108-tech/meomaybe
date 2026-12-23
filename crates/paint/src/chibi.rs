//! Chibi that stroll along the taskbar: sprites, their little minds, and painting them.
use crate::{canvas::Rng, skin::fits};
use image::{imageops, RgbaImage};
use std::path::Path;

/// Four frames of one character at the wanted height, premultiplied BGRA, trimmed to one common box so nothing jitters.
/// Frames 0 to 2 are steps, frame 3 is a cheerful pose. All sheets face right.
pub struct Sprite {
    pub width: u32,
    pub height: u32,
    frames: Vec<Vec<u8>>,
}

impl Sprite {
    /// `height` is the height of the character itself in device pixels.
    pub fn load(file: &Path, height: u32) -> Option<Sprite> {
        let sheet = image::ImageReader::open(file).ok()?.with_guessed_format().ok()?.decode().ok()?.to_rgba8();
        let (fw, fh) = (sheet.width() / 4, sheet.height());
        if fw == 0 || fh == 0 || fw > 1024 || fh > 1024 {
            return None;
        }
        let (mut x0, mut y0, mut x1, mut y1) = (fw, fh, 0, 0);
        for (x, y, p) in sheet.enumerate_pixels().filter(|(x, _, p)| p.0[3] > 24 && *x < fw * 4) {
            let _ = p;
            (x0, y0, x1, y1) = (x0.min(x % fw), y0.min(y), x1.max(x % fw + 1), y1.max(y + 1));
        }
        if x1 <= x0 || y1 <= y0 {
            return None;
        }
        let height = height.clamp(8, 512);
        let width = ((x1 - x0) as f32 * height as f32 / (y1 - y0) as f32).round().max(1.0) as u32;
        let frames = (0..4)
            .map(|i| {
                let mut f: RgbaImage = imageops::crop_imm(&sheet, i * fw + x0, y0, x1 - x0, y1 - y0).to_image();
                // Resample premultiplied, or hidden colour bleeds in as a pale fringe.
                f.pixels_mut().for_each(|p| (0..3).for_each(|c| p.0[c] = (p.0[c] as u32 * p.0[3] as u32 / 255) as u8));
                let f = imageops::resize(&f, width, height, imageops::FilterType::Lanczos3);
                f.pixels().flat_map(|p| [p.0[2].min(p.0[3]), p.0[1].min(p.0[3]), p.0[0].min(p.0[3]), p.0[3]]).collect()
            })
            .collect();
        Some(Sprite { width, height, frames })
    }
}

/// Where to draw one sprite: left top corner in surface pixels.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Pose {
    pub sprite: usize,
    pub frame: usize,
    pub x: i32,
    pub y: i32,
    /// Facing left.
    pub flip: bool,
}

#[derive(Clone, Copy, PartialEq)]
enum Mind {
    Walk,
    Stand,
    /// Looks left and right.
    Look,
    Hop,
    /// Holds the cheerful pose.
    Cheer,
}
struct Walker {
    x: f32,
    dir: f32,
    mind: Mind,
    /// Seconds spent in this state, and how long it lasts.
    t: f32,
    len: f32,
    pace: f32,
    stride: f32,
    rng: Rng,
}

/// A cast of characters with one walker each.
pub struct Chibis {
    pub sprites: Vec<Sprite>,
    walkers: Vec<Walker>,
    poses: Vec<Pose>,
    speed: f32,
}

impl Chibis {
    /// `ids` are file stems in `dir` (data/chibi); unknown ones are skipped. `height` in device pixels.
    pub fn new(ids: &[String], dir: &Path, height: u32, speed: f32, seed: u64) -> Chibis {
        let ok = |i: &&String| !i.is_empty() && i.chars().all(|c| c.is_ascii_alphanumeric() || "-_".contains(c));
        let sprites: Vec<Sprite> = ids.iter().filter(ok).filter_map(|i| Sprite::load(&dir.join(format!("{i}.png")), height)).collect();
        let walkers = (0..sprites.len())
            .map(|i| {
                let mut rng = Rng::new(seed.wrapping_mul(131) + i as u64);
                Walker { x: f32::NAN, dir: rng.sign(), mind: Mind::Walk, t: 0.0, len: rng.r(2.0, 6.0), pace: rng.r(0.85, 1.2), stride: rng.f() * 4.0, rng }
            })
            .collect();
        Chibis { sprites, walkers, poses: Vec::new(), speed: if speed.is_finite() { speed.clamp(0.0, 4.0) } else { 1.0 } }
    }
    /// Highest point a hop reaches above the ground, for sizing the window.
    pub fn headroom(&self) -> u32 {
        self.sprites.iter().map(|s| (s.height as f32 * 1.2).ceil() as u32).max().unwrap_or(0)
    }
    /// Advances by `dt` seconds on a floor `width` pixels wide whose surface is at `ground`.
    pub fn step(&mut self, dt: f32, width: f32, ground: i32) -> &[Pose] {
        let dt = dt.clamp(0.0, 0.1);
        let n = self.walkers.len();
        self.poses.clear();
        for i in 0..n {
            let w = self.sprites[i].width as f32;
            let room = (width - w).max(0.0);
            if !self.walkers[i].x.is_finite() {
                self.walkers[i].x = room * (i as f32 + 0.5) / n as f32;
            }
            // Nearest neighbour on the side it walks to, as a gap between the bodies.
            let (x, dir) = (self.walkers[i].x, self.walkers[i].dir);
            let gap = (0..n)
                .filter(|&j| j != i && self.walkers[j].x.is_finite())
                .map(|j| ((self.walkers[j].x + self.sprites[j].width as f32 * 0.5 - x - w * 0.5) * dir, (self.sprites[j].width as f32 + w) * 0.42))
                .filter(|&(d, _)| d > 0.0)
                .map(|(d, need)| d - need)
                .fold(f32::MAX, f32::min);
            let h = self.sprites[i].height as f32;
            let me = &mut self.walkers[i];
            me.t += dt;
            let v = h * 0.52 * me.pace * self.speed;
            if me.mind == Mind::Walk {
                let ahead = if me.dir > 0.0 { room - me.x } else { me.x };
                let turn = ahead <= v * dt || gap < 4.0;
                if turn && room > 1.0 {
                    me.dir = -me.dir;
                    // Meeting somebody is worth a short stop.
                    if gap < 4.0 && me.rng.f() < 0.6 {
                        (me.mind, me.t, me.len) = (Mind::Stand, 0.0, me.rng.r(0.6, 1.6));
                    }
                } else if room > 1.0 {
                    me.x += me.dir * v * dt;
                    me.stride += v * dt / (h * 0.17);
                }
            }
            if me.t > me.len {
                me.t = 0.0;
                let r = me.rng.f();
                (me.mind, me.len) = match me.mind {
                    Mind::Walk if r < 0.34 => (Mind::Stand, me.rng.r(0.8, 3.0)),
                    Mind::Walk if r < 0.60 => (Mind::Look, me.rng.r(1.6, 3.0)),
                    Mind::Walk if r < 0.78 => (Mind::Hop, 0.42),
                    Mind::Walk if r < 0.90 => (Mind::Cheer, me.rng.r(0.9, 1.6)),
                    Mind::Hop if r < 0.35 => (Mind::Hop, 0.42),
                    _ => {
                        if r > 0.7 {
                            me.dir = -me.dir;
                        }
                        (Mind::Walk, me.rng.r(3.0, 9.0))
                    }
                };
            }
            me.x = me.x.clamp(0.0, room);
            let u = me.t / me.len;
            let lift = if me.mind == Mind::Hop { 4.0 * u * (1.0 - u) * h * 0.17 } else { 0.0 };
            let frame = match me.mind {
                Mind::Walk => [0, 1, 2, 1][me.stride as usize % 4],
                Mind::Hop | Mind::Cheer => 3,
                _ => 1,
            };
            let glance = me.mind == Mind::Look && (0.3..0.7).contains(&u);
            self.poses.push(Pose { sprite: i, frame, x: me.x.round() as i32, y: ground - h as i32 - lift.round() as i32, flip: (me.dir < 0.0) != glance });
        }
        &self.poses
    }
    /// Clears `out` and paints the poses of the last `step`. Premultiplied BGRA, `stride` in bytes.
    pub fn paint(&self, out: &mut [u8], width: u32, height: u32, stride: usize) -> bool {
        if !fits(out, width, height, stride) {
            return false;
        }
        for y in 0..height as usize {
            out[y * stride..y * stride + width as usize * 4].fill(0);
        }
        for p in &self.poses {
            let s = &self.sprites[p.sprite];
            let (sw, src) = (s.width as i32, &s.frames[p.frame]);
            for y in 0..s.height as i32 {
                let dy = p.y + y;
                if !(0..height as i32).contains(&dy) {
                    continue;
                }
                for x in 0..sw {
                    let dx = p.x + x;
                    if !(0..width as i32).contains(&dx) {
                        continue;
                    }
                    let sx = if p.flip { sw - 1 - x } else { x };
                    let i = ((y * sw + sx) * 4) as usize;
                    let k = 255 - src[i + 3] as u32;
                    if k == 255 {
                        continue;
                    }
                    let o = dy as usize * stride + dx as usize * 4;
                    for c in 0..4 {
                        out[o + c] = (src[i + c] as u32 + (out[o + c] as u32 * k + 127) / 255).min(255) as u8;
                    }
                }
            }
        }
        true
    }
}
