//! Draws the real taskbar skin and chibis of each theme onto a rendered desktop: `bars jobs.json` with `[{shot, out, look}]`.
use image::{imageops, Rgba, RgbaImage};
use mm_core::model::*;
use mm_paint::*;
use std::path::Path;

#[derive(serde::Deserialize)]
struct Job {
    shot: String,
    out: String,
    look: Look,
}
const W: f32 = 1920.0;
const H: f32 = 1080.0;

/// Islands in "along the bar" coordinates: start block, icons, tray. Seven icons, widths as Windows 10 gives them.
fn pieces(t: &Taskbar, len: f32) -> Vec<(f32, f32)> {
    let g = t.gap.max(6.0);
    let hid = |b: bool, w: f32| if b { 0.0 } else { w };
    let start = hid(t.hide.start, 48.0) + hid(t.hide.search, 48.0) + hid(t.hide.task_view, 48.0);
    let icons = 7.0 * 48.0 + 16.0;
    let tray = (hid(t.hide.tray, 110.0) + hid(t.hide.clock, 74.0) + hid(t.hide.action_center, 42.0) + hid(t.hide.weather, 90.0)).max(if t.hide.tray && t.hide.clock { 0.0 } else { 60.0 });
    let whole = start + icons + tray + 60.0;
    let at = |w: f32| t.offset + match t.align { Align::Left => g, Align::Right => len - g - w, _ => (len - w) / 2.0 };
    match t.shape {
        Shape::Full => vec![(0.0, len)],
        Shape::Islands => {
            let mid = icons + if t.center_start { start } else { 0.0 };
            let mut v = vec![(at(mid), mid)];
            if !t.center_start && start > 0.0 && t.align == Align::Center { v.insert(0, (g, start)); }
            if tray > 0.0 && t.align != Align::Right { v.push((len - g - tray, tray)); }
            v
        }
        Shape::TriplePill => {
            let s = start.max(48.0);
            let x = at(s + icons + tray + 20.0);
            vec![(x, s), (x + s + 10.0, icons), (x + s + icons + 20.0, tray.max(60.0))]
        }
        _ if t.hug => vec![(at(whole), whole)],
        _ => vec![(g, len - 2.0 * g)],
    }
}

fn fill(img: &mut RgbaImage, x: f32, y: f32, w: f32, h: f32, r: f32, c: [u8; 4]) {
    for py in y.floor() as i32..(y + h).ceil() as i32 {
        for px in x.floor() as i32..(x + w).ceil() as i32 {
            if px < 0 || py < 0 || px >= W as i32 || py >= H as i32 { continue }
            let (cx, cy) = (px as f32 + 0.5, py as f32 + 0.5);
            let (dx, dy) = ((x + r - cx).max(cx - x - w + r).max(0.0), (y + r - cy).max(cy - y - h + r).max(0.0));
            let k = (r + 0.5 - dx.hypot(dy)).clamp(0.0, 1.0) * c[3] as f32 / 255.0;
            let p = img.get_pixel_mut(px as u32, py as u32);
            for i in 0..3 { p.0[i] = (p.0[i] as f32 * (1.0 - k) + c[i] as f32 * k) as u8 }
        }
    }
}

fn blend(img: &mut RgbaImage, buf: &[u8], x0: i64, y0: i64, w: u32) {
    for (i, s) in buf.chunks_exact(4).enumerate() {
        let (x, y) = (x0 + (i as u32 % w) as i64, y0 + (i as u32 / w) as i64);
        if s[3] == 0 || x < 0 || y < 0 || x >= W as i64 || y >= H as i64 { continue }
        let p = img.get_pixel_mut(x as u32, y as u32);
        for c in 0..3 { p.0[c] = (s[2 - c] as u32 + p.0[c] as u32 * (255 - s[3] as u32) / 255).min(255) as u8 }
    }
}

fn main() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..").canonicalize().unwrap();
    let jobs: Vec<Job> = serde_json::from_slice(&std::fs::read(std::env::args().nth(1).unwrap()).unwrap()).unwrap();
    for j in jobs {
        let mut img = image::open(&j.shot).unwrap().to_rgba8();
        let t = &j.look.taskbar;
        let mut ground = H - 2.0;
        if t.enabled {
            let upright = matches!(t.edge, Edge::Left | Edge::Right);
            let len = if upright { H } else { W };
            let flush = matches!(t.shape, Shape::Full | Shape::AttachedTop);
            let gap = if flush { 0.0 } else { t.gap };
            let thick = t.height + gap + 26.0;
            // Surface box on the screen and the bar's cross position inside it.
            let far = matches!(t.edge, Edge::Bottom | Edge::Right);
            let cross = if far { 26.0 } else { gap };
            let (sx, sy, sw, sh) = match t.edge {
                Edge::Bottom => (0.0, H - thick, W, thick), Edge::Top => (0.0, 0.0, W, thick),
                Edge::Left => (0.0, 0.0, thick, H), Edge::Right => (W - thick, 0.0, thick, H),
            };
            let rect = |a: f32, l: f32| if upright { Rect::new(cross, a, t.height, l) } else { Rect::new(a, cross, l, t.height) };
            let ps = pieces(t, len);
            let islands: Vec<Rect> = ps.iter().map(|p| rect(p.0, p.1)).collect();
            let last = *ps.last().unwrap();
            let bar = Bar { width: sw as u32, height: sh as u32, scale: 1.0, edge: t.edge, islands: islands.clone(), quiet: vec![rect(last.0 + last.1 - 130.0, 130.0)] };
            let mut skin = Skin::new(t, &j.look.palette, &root.join("data/taskbar"));
            let mut buf = vec![0u8; (sw * sh * 4.0) as usize];
            let mid = ps.iter().copied().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
            let x0 = if t.align == Align::Left && ps.len() < 3 { mid.0 + 60.0 } else { mid.0 + mid.1 / 2.0 - 168.0 };
            let marks: Vec<Mark> = [(1.0, 1.0), (2.0, 0.0), (4.0, 0.0)].iter().map(|&(i, f)| Mark { rect: rect(x0 + 48.0 * i, 48.0), focus: f }).collect();
            let bins: Vec<f32> = (0..48).map(|i| (0.9 - i as f32 * 0.013) * (0.35 + 0.65 * ((i * 37 % 17) as f32 / 17.0))).collect();
            for k in 0..30 {
                let c = Clock { ms: 4200 + k * 33, pointer: Some((1100.0 - sx, 560.0 - sy)), bins: &bins, hover: None, marks: &marks };
                skin.paint(&bar, &c, &mut buf, sw as usize * 4);
            }
            if matches!(t.material.kind, MaterialKind::Glass | MaterialKind::Acrylic) {
                let bg = imageops::crop_imm(&img, sx as u32, sy as u32, sw as u32, sh as u32).to_image();
                let small = imageops::resize(&bg, sw as u32 / 8, sh as u32 / 8 + 1, imageops::FilterType::Triangle);
                let soft = imageops::resize(&imageops::blur(&small, 1.6), sw as u32, sh as u32, imageops::FilterType::CatmullRom);
                for (i, s) in soft.pixels().enumerate() {
                    let k = (buf[i * 4 + 3] as f32 / 40.0).min(1.0);
                    if k <= 0.0 { continue }
                    let p = img.get_pixel_mut(sx as u32 + i as u32 % sw as u32, sy as u32 + i as u32 / sw as u32);
                    for c in 0..3 { p.0[c] = (p.0[c] as f32 * (1.0 - k) + s.0[c] as f32 * k) as u8 }
                }
            }
            blend(&mut img, &buf, sx as i64, sy as i64, sw as u32);
            // Icons and tray as plain tokens.
            let cx = |a: f32, s: f32| if upright { (sx + cross + (t.height - s) / 2.0, a) } else { (a, sy + cross + (t.height - s) / 2.0) };
            let cols = [[255, 201, 71], [30, 215, 96], [74, 144, 255], [235, 74, 90], [20, 160, 190], [150, 110, 240], [240, 240, 245]];
            for (i, c) in cols.iter().enumerate() {
                let (x, y) = cx(x0 + 48.0 * i as f32 + 12.0, 24.0);
                fill(&mut img, x, y, 24.0, 24.0, if i % 3 == 1 { 12.0 } else { 6.0 }, [c[0], c[1], c[2], 255]);
            }
            if !t.hide.start {
                for (i, k) in [(0.0, 0.0), (9.0, 0.0), (0.0, 9.0), (9.0, 9.0)] {
                    let (x, y) = cx(if ps.len() == 3 { ps[0].0 + 16.0 } else { x0 - 34.0 }, 17.0);
                    fill(&mut img, x + i, y + k, 8.0, 8.0, 0.6, [255, 255, 255, 235]);
                }
            }
            if !(t.hide.tray && t.hide.clock) {
                for i in 0..3 {
                    let (x, y) = cx(last.0 + last.1 - 40.0 - 20.0 * i as f32, 10.0);
                    fill(&mut img, x, y, 10.0, 10.0, 2.5, [255, 255, 255, 215]);
                }
            }
            if t.edge == Edge::Bottom { ground = H - t.height - gap + 1.0 }
        }
        if j.look.chibi.enabled {
            let h = j.look.chibi.size as u32;
            let mut c = Chibis::new(&j.look.chibi.cast, &root.join("data/chibi"), h, j.look.chibi.speed, 7);
            let ph = 260u32;
            for _ in 0..40 { c.step(0.05, W, ph as i32); }
            let mut buf = vec![0u8; (W as u32 * ph * 4) as usize];
            c.paint(&mut buf, W as u32, ph, W as usize * 4);
            blend(&mut img, &buf, 0, ground as i64 - ph as i64, W as u32);
        }
        let _ = Rgba([0u8; 4]);
        image::DynamicImage::ImageRgba8(img).to_rgb8().save(&j.out).unwrap();
    }
}
