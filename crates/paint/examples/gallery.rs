//! Contact sheets for judging the art: `cargo run --release -p mm-paint --example gallery -- [sheet…]`.
use image::{imageops, RgbaImage};
use mm_core::model::*;
use mm_paint::*;
use std::path::{Path, PathBuf};
use tiny_skia::{Color, FillRule, LineCap, Paint, PathBuilder, PixmapMut, Stroke, Transform};

const W: u32 = 1920;

struct Sheet {
    img: RgbaImage,
    y: u32,
}
impl Sheet {
    fn new() -> Self {
        Sheet { img: RgbaImage::from_pixel(W, 6000, image::Rgba([12, 12, 14, 255])), y: 0 }
    }
    fn save(self, name: &str) {
        let dir = root().join("shots/paint");
        std::fs::create_dir_all(&dir).unwrap();
        imageops::crop_imm(&self.img, 0, 0, W, self.y.max(1)).to_image().save(dir.join(format!("{name}.png"))).unwrap();
        println!("{name}.png");
    }
}
fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..").canonicalize().unwrap()
}

#[derive(Clone)]
struct Row {
    wall: &'static str,
    tb: Taskbar,
    pal: Palette,
    scale: f32,
    ms: u64,
    pointer: Option<(f32, f32)>,
    icons: bool,
    bins: bool,
}
fn row(wall: &'static str, tb: Taskbar) -> Row {
    Row { wall, tb, pal: Palette::default(), scale: 1.0, ms: 5200, pointer: None, icons: true, bins: false }
}

fn layout(tb: &Taskbar, scale: f32, h: f32) -> Vec<Rect> {
    let w = W as f32;
    let y = if matches!(tb.shape, Shape::Full | Shape::AttachedTop) { h - tb.height * scale } else { h - (tb.height + tb.gap) * scale };
    let th = tb.height * scale;
    let g = tb.gap.max(6.0) * scale;
    match tb.shape {
        Shape::Full => vec![Rect::new(0.0, h - th, w, th)],
        Shape::Islands => vec![Rect::new(g, y, 300.0 * scale, th), Rect::new(w * 0.5 - 330.0 * scale, y, 660.0 * scale, th), Rect::new(w - g - 330.0 * scale, y, 330.0 * scale, th)],
        Shape::TriplePill => {
            vec![Rect::new(w * 0.5 - 560.0 * scale, y, 150.0 * scale, th), Rect::new(w * 0.5 - 400.0 * scale, y, 800.0 * scale, th), Rect::new(w * 0.5 + 410.0 * scale, y, 230.0 * scale, th)]
        }
        Shape::Floating if tb.hug => vec![Rect::new(w * 0.5 - 560.0 * scale, y, 1120.0 * scale, th)],
        _ => vec![Rect::new(g, y, w - 2.0 * g, th)],
    }
}

fn wallpaper(name: &str, h: u32) -> RgbaImage {
    let (style, _) = name.rsplit_once('-').unwrap();
    let p = root().join(format!("data/wallpapers/styles/{style}/style-{name}.jpg"));
    let i = image::open(&p).unwrap_or_else(|e| panic!("{}: {e}", p.display())).resize_to_fill(W, 1080, imageops::FilterType::Lanczos3).to_rgba8();
    imageops::crop_imm(&i, 0, 1080 - h, W, h).to_image()
}

fn add(sheet: &mut Sheet, r: &Row) {
    let h = ((r.tb.height + r.tb.gap) * r.scale + 26.0) as u32;
    let mut bg = wallpaper(r.wall, h);
    let islands = layout(&r.tb, r.scale, h as f32);
    let bar = Bar { width: W, height: h, scale: r.scale, edge: Edge::Bottom, islands: islands.clone(), quiet: vec![] };
    let last = islands[islands.len() - 1];
    let bar = Bar { quiet: vec![Rect::new(last.x + last.w - 130.0 * r.scale, last.y, 130.0 * r.scale, last.h)], ..bar };
    let mut skin = Skin::new(&r.tb, &r.pal, &root().join("data/taskbar"));
    let bins: Vec<f32> = (0..48).map(|i| (0.9 - i as f32 * 0.013) * (0.35 + 0.65 * ((i * 37 % 17) as f32 / 17.0))).collect();
    let mut buf = vec![0u8; (W * h * 4) as usize];
    let mid = islands.iter().max_by(|a, b| a.w.total_cmp(&b.w)).copied().unwrap();
    let n = 7.0;
    let size = 24.0 * r.scale;
    let step = 48.0 * r.scale;
    let x0 = mid.x + mid.w * 0.5 - step * n * 0.5;
    let marks: Vec<Mark> = [(1.0, 1.0), (2.0, 0.0), (4.0, 0.0)].iter().map(|&(i, f)| Mark { rect: Rect::new(x0 + step * i, mid.y, step, mid.h), focus: f }).collect();
    // Run a little so gaze, sound and particles have settled.
    for k in 0..40 {
        let c = Clock { ms: r.ms - 1320 + k * 33, pointer: r.pointer, bins: if r.bins { &bins } else { &[] }, hover: None, marks: if r.icons { &marks } else { &[] } };
        assert!(skin.paint(&bar, &c, &mut buf, W as usize * 4));
    }
    if matches!(r.tb.material.kind, MaterialKind::Glass | MaterialKind::Acrylic) {
        // Stand-in for the blur Windows does behind the bar.
        let small = imageops::resize(&bg, W / 8, h / 8 + 1, imageops::FilterType::Triangle);
        let soft = imageops::resize(&imageops::blur(&small, 1.6), W, h, imageops::FilterType::CatmullRom);
        for (i, p) in bg.pixels_mut().enumerate() {
            if buf[i * 4 + 3] > 0 {
                let s = soft.get_pixel(i as u32 % W, i as u32 / W);
                let k = (buf[i * 4 + 3] as f32 / 40.0).min(1.0);
                for c in 0..3 {
                    p.0[c] = (p.0[c] as f32 * (1.0 - k) + s.0[c] as f32 * k) as u8;
                }
            }
        }
    }
    for (p, s) in bg.pixels_mut().zip(buf.chunks_exact(4)) {
        let k = 255 - s[3] as u32;
        for c in 0..3 {
            p.0[c] = (s[2 - c] as u32 + p.0[c] as u32 * k / 255).min(255) as u8;
        }
    }
    if r.icons {
        let mut px = PixmapMut::from_bytes(&mut bg, W, h).unwrap();
        mock(&mut px, &islands, r.scale, x0, step, size, &mid);
    }
    imageops::replace(&mut sheet.img, &bg, 0, sheet.y as i64);
    sheet.y += h + 4;
}

fn fill(px: &mut PixmapMut, x: f32, y: f32, w: f32, h: f32, r: f32, c: (u8, u8, u8, u8)) {
    let mut b = PathBuilder::new();
    let k = r * 0.45;
    b.move_to(x + r, y);
    b.line_to(x + w - r, y);
    b.cubic_to(x + w - k, y, x + w, y + k, x + w, y + r);
    b.line_to(x + w, y + h - r);
    b.cubic_to(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h);
    b.line_to(x + r, y + h);
    b.cubic_to(x + k, y + h, x, y + h - k, x, y + h - r);
    b.line_to(x, y + r);
    b.cubic_to(x, y + k, x + k, y, x + r, y);
    b.close();
    let mut p = Paint { anti_alias: true, ..Default::default() };
    p.set_color(Color::from_rgba8(c.0, c.1, c.2, c.3));
    px.fill_path(&b.finish().unwrap(), &p, FillRule::Winding, Transform::identity(), None);
}
fn line(px: &mut PixmapMut, pts: &[(f32, f32)], w: f32) {
    let mut b = PathBuilder::new();
    b.move_to(pts[0].0, pts[0].1);
    pts[1..].iter().for_each(|p| b.line_to(p.0, p.1));
    let mut p = Paint { anti_alias: true, ..Default::default() };
    p.set_color(Color::from_rgba8(255, 255, 255, 235));
    px.stroke_path(&b.finish().unwrap(), &p, &Stroke { width: w, line_cap: LineCap::Round, ..Default::default() }, Transform::identity(), None);
}
fn mock(px: &mut PixmapMut, islands: &[Rect], s: f32, x0: f32, step: f32, size: f32, mid: &Rect) {
    let cy = mid.y + mid.h * 0.5;
    let first = islands[0];
    let sx = if islands.len() > 1 { first.x + 18.0 * s } else { x0 - 40.0 * s };
    for (i, j) in [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)] {
        fill(px, sx + i * 9.0 * s, cy - 8.5 * s + j * 9.0 * s, 8.0 * s, 8.0 * s, 0.6 * s, (255, 255, 255, 235));
    }
    let cols = [(255, 201, 71), (30, 215, 96), (74, 144, 255), (235, 74, 90), (20, 160, 190), (150, 110, 240), (240, 240, 245)];
    for (i, c) in cols.iter().enumerate() {
        let x = x0 + step * i as f32 + (step - size) * 0.5;
        let r = if i % 3 == 1 { size * 0.5 } else { size * 0.24 };
        fill(px, x, cy - size * 0.5, size, size, r, (c.0, c.1, c.2, 255));
        fill(px, x + size * 0.3, cy - size * 0.2, size * 0.4, size * 0.4, size * 0.1, (20, 22, 28, 200));
    }
    let last = islands[islands.len() - 1];
    let mut x = last.x + last.w - 70.0 * s;
    // 21:47 in strokes, then three tray glyphs.
    let seg = |n: u8| -> &'static [&'static [(f32, f32)]] {
        match n {
            1 => &[&[(0.2, 0.2), (0.6, 0.0), (0.6, 1.0)]],
            2 => &[&[(0.0, 0.15), (0.3, 0.0), (0.65, 0.05), (0.75, 0.3), (0.0, 1.0), (0.8, 1.0)]],
            4 => &[&[(0.6, 1.0), (0.6, 0.0), (0.0, 0.7), (0.85, 0.7)]],
            _ => &[&[(0.0, 0.0), (0.8, 0.0), (0.3, 1.0)]],
        }
    };
    for (n, dx) in [(2, 0.0), (1, 9.0), (4, 21.0), (7, 30.0)] {
        for l in seg(n) {
            line(px, &l.iter().map(|p| (x + (dx + p.0 * 6.5) * s, cy - 5.0 * s + p.1 * 10.0 * s)).collect::<Vec<_>>(), 1.3 * s);
        }
    }
    fill(px, x + 17.0 * s, cy - 2.5 * s, 1.6 * s, 1.6 * s, 0.7 * s, (255, 255, 255, 235));
    fill(px, x + 17.0 * s, cy + 2.2 * s, 1.6 * s, 1.6 * s, 0.7 * s, (255, 255, 255, 235));
    x -= 24.0 * s;
    line(px, &[(x, cy - 3.0 * s), (x + 5.0 * s, cy + 2.0 * s), (x + 10.0 * s, cy - 3.0 * s)], 1.3 * s);
    x -= 26.0 * s;
    line(px, &[(x, cy - 2.0 * s), (x + 3.0 * s, cy - 2.0 * s), (x + 7.0 * s, cy - 5.0 * s), (x + 7.0 * s, cy + 5.0 * s), (x + 3.0 * s, cy + 2.0 * s), (x, cy + 2.0 * s), (x, cy - 2.0 * s)], 1.2 * s);
}

fn tb(shape: Shape, kind: MaterialKind, color: &str, color2: &str, opacity: f32) -> Taskbar {
    Taskbar {
        shape,
        height: 48.0,
        gap: 8.0,
        material: Material { kind, color: color.into(), color2: color2.into(), opacity, ..Default::default() },
        indicator: Indicator { style: IndicatorStyle::Underline, color: "#ffffff".into() },
        ..Default::default()
    }
}
fn rim(mut t: Taskbar, style: RimStyle, c: &str, c2: &str, width: f32, opacity: f32) -> Taskbar {
    t.rim = Rim { style, color: c.into(), color2: c2.into(), width, opacity, glow: 0.0 };
    t
}
fn orn(mut t: Taskbar, kind: &str, color: &str, opacity: f32) -> Taskbar {
    t.ornament = Ornament { kind: kind.into(), color: color.into(), opacity };
    t
}
fn art(shape: Shape, id: &str) -> Taskbar {
    let mut t = tb(shape, if id.starts_with("anim") { MaterialKind::Anim } else { MaterialKind::Image }, "#101216", "#101216", 1.0);
    t.material.art = id.into();
    t
}

fn rims() -> Vec<Row> {
    use {MaterialKind::*, RimStyle::*, Shape::*};
    vec![
        row("anime-03", rim(tb(Floating, Glass, "#141a26", "#2a2038", 0.5), Hairline, "#ffffff", "#ffffff", 1.0, 0.6)),
        row("nature-landscape-04", rim(tb(Rounded, Acrylic, "#f2f4f7", "#dfe8f2", 0.55), Hairline, "#ffffff", "#ffffff", 1.0, 0.9)),
        row("dark-05", rim(tb(Rounded, Tint, "#14100c", "#1c140d", 0.86), Double, "#e8d6b0", "#c79a55", 1.0, 0.85)),
        row("cyberpunk-04", rim(tb(TriplePill, Tint, "#0a0714", "#0a0714", 0.78), Glow, "#ff2f8e", "#28d7ff", 1.0, 1.0)),
        row("space-cosmic-06", rim(tb(Rounded, Glass, "#0b1024", "#1a0b2a", 0.6), Gradient, "#6ee7ff", "#ff8ad4", 1.3, 0.9)),
        row("japanese-lofi-05", rim(tb(Floating, Tint, "#f3ede0", "#eee4d2", 0.94), Brush, "#1a1716", "#1a1716", 1.0, 0.95)),
        row("dark-08", rim(tb(Rounded, Tint, "#0c0b0c", "#170a0c", 0.8), Brush, "#d8323c", "#d8323c", 1.1, 1.0)),
        row("cyberpunk-10", rim(tb(Bevel, Acrylic, "#06121c", "#08202a", 0.7), Notched, "#5fe3ff", "#ffd23f", 1.0, 0.95)),
        row("cars-jdm-04", rim(tb(Full, Tint, "#0d0f12", "#14171c", 0.85), Notched, "#ffffff", "#ff3b30", 1.0, 0.9)),
        row("fantasy-06", rim(tb(Rounded, Tint, "#120d10", "#1a1216", 0.9), Filigree, "#e2b45c", "#e2b45c", 1.0, 1.0)),
        row("gothic-03", rim(tb(Islands, Glass, "#0a0a0e", "#0a0a0e", 0.6), Filigree, "#cfd6e2", "#cfd6e2", 1.0, 1.0)),
    ]
}
fn materials() -> Vec<Row> {
    use {MaterialKind::*, RimStyle::*, Shape::*};
    let h = |t| rim(t, Hairline, "#ffffff", "#ffffff", 1.0, 0.5);
    vec![
        row("anime-07", h(tb(Full, Clear, "#101216", "#101216", 0.0))),
        row("anime-07", h(tb(Rounded, Glass, "#101216", "#101216", 0.45))),
        row("anime-07", h(tb(Rounded, Acrylic, "#101216", "#101216", 0.6))),
        row("anime-07", h(tb(AttachedTop, Tint, "#3b1d4a", "#0e2a4a", 0.88))),
        row("cars-jdm-02", h(art(Rounded, "art:tb-cars-jdm-04"))),
        row("cars-jdm-06", h(art(Floating, "art:tb-cars-jdm-06"))),
        row("cyberpunk-02", h(art(Islands, "art:tb-cyberpunk-05"))),
        row("nature-landscape-08", h(art(Full, "art:tb-nature-landscape-01"))),
        row("anime-11", h(art(TriplePill, "art:tb-anime-01"))),
        row("cars-jdm-08", h(art(Rounded, "anim:anim-tb-11"))),
        row("dark-02", h(art(Floating, "anim:anim-tb-07"))),
    ]
}

fn eyes() -> Vec<Row> {
    let walls = ["anime-05", "dark-05", "japanese-lofi-05", "space-cosmic-03", "nature-landscape-04", "japanese-lofi-11", "dark-11", "fantasy-12"];
    let looks = [(700.0, -500.0), (300.0, -200.0), (900.0, 20.0), (506.0, -900.0), (100.0, -100.0), (800.0, -300.0), (1700.0, -60.0), (530.0, 30.0)];
    let mut v: Vec<Row> = EYES
        .iter()
        .zip(walls)
        .zip(looks)
        .map(|((id, w), l)| {
            let mut t = rim(tb(Shape::Rounded, MaterialKind::Eyes, "#101216", "#101216", 1.0), RimStyle::Hairline, "#ffffff", "#ffffff", 1.0, 0.4);
            t.material.art = format!("eyes:{id}");
            Row { pointer: Some(l), ..row(w, t) }
        })
        .collect();
    let mut hug = v[3].clone();
    hug.tb.shape = Shape::Floating;
    let mut big = v[1].clone();
    big.scale = 1.5;
    v.extend([hug, big]);
    v
}
fn ornaments_a() -> Vec<Row> {
    use {MaterialKind::*, RimStyle::*, Shape::*};
    let d = |o: &str, c: &str| orn(rim(tb(Rounded, Tint, "#101218", "#0c0d12", 0.88), Hairline, "#ffffff", "#ffffff", 1.0, 0.35), o, c, 1.0);
    vec![
        row("anime-05", d("sakura-branch", "#ffffff")),
        row("nature-landscape-10", d("maple", "#ffffff")),
        row("gothic-06", d("gothic-thorns", "#ffffff")),
        row("fantasy-09", d("filigree-vine", "#ffffff")),
        row("dark-11", d("katana-slash", "#ffffff")),
        row("cars-jdm-10", d("speedline", "#ffffff")),
        row("space-cosmic-03", d("lightning", "#ffffff")),
        row("dark-14", d("embers", "#ffffff")),
        row("fantasy-12", d("crystal", "#ffffff")),
        row("cyberpunk-13", d("neon-circuit", "#ffffff")),
    ]
}
fn ornaments_b() -> Vec<Row> {
    use {MaterialKind::*, RimStyle::*, Shape::*};
    let d = |o: &str, c: &str| orn(rim(tb(Rounded, Tint, "#101218", "#0c0d12", 0.88), Hairline, "#ffffff", "#ffffff", 1.0, 0.35), o, c, 1.0);
    vec![
        row("fantasy-14", d("rune-ring", "#ffffff")),
        row("minimal-abstract-05", d("sound-wave", "#ffffff")),
        row("space-cosmic-09", d("constellation", "#ffffff")),
        row("cars-jdm-12", d("chequer", "#ffffff")),
        row("cars-jdm-15", d("carbon", "#ffffff")),
        row("gothic-10", d("blood-drip", "#ffffff")),
        row("fantasy-17", d("dragon-scale", "#ffffff")),
        row("nature-landscape-14", d("bubbles", "#ffffff")),
        row("japanese-lofi-08", d("ink-splash", "#ffffff")),
        row("japanese-lofi-11", d("paw", "#ffffff")),
    ]
}

/// Blink phases, vertical bars, and the drawn-on extras.
fn states() {
    let mut s = Sheet::new();
    let mut t = tb(Shape::Rounded, MaterialKind::Eyes, "#101216", "#101216", 1.0);
    for (n, id) in ["cat-gold", "violet-star"].iter().enumerate() {
        t.material.art = format!("eyes:{id}");
        let mut skin = Skin::new(&t, &Palette::default(), &root().join("data/taskbar"));
        let bar = Bar { width: 460, height: 96, scale: 2.0, edge: Edge::Bottom, islands: vec![Rect::new(0.0, 0.0, 460.0, 96.0)], quiet: vec![] };
        let (mut buf, mut rest, mut got) = (vec![0u8; 460 * 96 * 4], 0u64, 0u32);
        for i in 0..400u64 {
            assert!(skin.paint(&bar, &Clock { ms: i * 30, pointer: Some((230.0, 40.0)), ..Default::default() }, &mut buf, 460 * 4));
            let light: u64 = buf.iter().map(|&b| b as u64).sum();
            if i == 30 {
                rest = light;
            }
            if i > 30 && light.abs_diff(rest) * 200 > rest && got < 8 {
                let px = RgbaImage::from_fn(460, 96, |x, y| {
                    let i = ((y * 460 + x) * 4) as usize;
                    image::Rgba([buf[i + 2], buf[i + 1], buf[i], 255])
                });
                imageops::replace(&mut s.img, &px, (got % 4 * 480) as i64, (s.y + got / 4 * 100) as i64);
                got += 1;
            }
        }
        s.y += 204 + n as u32;
    }
    use {MaterialKind::*, Shape::*};
    let ind = |mut t: Taskbar, st, c: &str| {
        t.indicator = Indicator { style: st, color: c.into() };
        t
    };
    let vis = |mut t: Taskbar| {
        t.visualizer = 0.7;
        t
    };
    let glass = tb(Rounded, Glass, "#0b1024", "#1a0b2a", 0.6);
    let a = vis(ind(rim(glass.clone(), RimStyle::Gradient, "#6ee7ff", "#ff8ad4", 1.2, 0.9), IndicatorStyle::Dot, "#6ee7ff"));
    let b = vis(ind(rim(glass.clone(), RimStyle::Hairline, "#ffffff", "#ffffff", 1.0, 0.5), IndicatorStyle::Bar, "#ffffff"));
    let c = ind(rim(glass, RimStyle::Hairline, "#ffffff", "#ffffff", 1.0, 0.5), IndicatorStyle::Glow, "#ffb84d");
    for t in [a, b, c] {
        add(&mut s, &Row { bins: true, ..row("space-cosmic-06", t) });
    }
    // Vertical bars, laid side by side.
    let wall = wallpaper("anime-03", 560);
    imageops::replace(&mut s.img, &wall, 0, s.y as i64);
    let e = |id: &str| {
        let mut t = tb(Rounded, Eyes, "#101216", "#101216", 1.0);
        t.material.art = id.into();
        t.material.pos_x = 0.3;
        t
    };
    let d = |o: &str| orn(tb(Rounded, Tint, "#101218", "#0c0d12", 0.88), o, "#ffffff", 1.0);
    let list = [d("sakura-branch"), d("gothic-thorns"), d("crystal"), d("neon-circuit"), e("eyes:azure"), e("eyes:wolf"), art(Rounded, "art:tb-cars-jdm-04"), rim(d(""), RimStyle::Filigree, "#e2b45c", "#e2b45c", 1.0, 1.0), rim(d(""), RimStyle::Notched, "#5fe3ff", "#ffd23f", 1.0, 1.0)];
    for (i, t) in list.iter().enumerate() {
        for (j, edge) in [Edge::Left, Edge::Right].into_iter().enumerate() {
            let mut skin = Skin::new(t, &Palette::default(), &root().join("data/taskbar"));
            let bar = Bar { width: 62, height: 540, scale: 1.0, edge, islands: vec![Rect::new(0.0, 0.0, 62.0, 540.0)], quiet: vec![] };
            let mut buf = vec![0u8; 62 * 540 * 4];
            assert!(skin.paint(&bar, &Clock { ms: 5200, ..Default::default() }, &mut buf, 62 * 4));
            for (n, q) in buf.chunks_exact(4).enumerate() {
                let p = s.img.get_pixel_mut((20 + i * 200 + j * 80 + n % 62) as u32, s.y + 10 + n as u32 / 62);
                (0..3).for_each(|c| p.0[c] = (q[2 - c] as u32 + p.0[c] as u32 * (255 - q[3] as u32) / 255).min(255) as u8);
            }
        }
    }
    s.y += 560;
    s.save("states");
}

/// Two rows of six trail tiles after a curved swing, then a strip of walking chibi.
fn sprites() {
    let mut img = RgbaImage::new(W, 760);
    let blend = |img: &mut RgbaImage, buf: &[u8], w: u32, x0: u32, y0: u32| {
        for (i, s) in buf.chunks_exact(4).enumerate() {
            let p = img.get_pixel_mut(x0 + i as u32 % w, y0 + i as u32 / w);
            let k = 255 - s[3] as u32;
            (0..3).for_each(|c| p.0[c] = (s[2 - c] as u32 + p.0[c] as u32 * k / 255).min(255) as u8);
        }
    };
    for (i, k) in TRAILS.iter().enumerate() {
        let wall = wallpaper(["space-cosmic-06", "nature-landscape-04", "japanese-lofi-05", "anime-03"][(i / 2) % 4], 320);
        let (x, y) = (i as u32 % 6 * 320, i as u32 / 6 * 320);
        let tile = if *k == "ink" { RgbaImage::from_pixel(320, 320, image::Rgba([226, 219, 205, 255])) } else { imageops::crop_imm(&wall, x, 0, 320, 320).to_image() };
        imageops::replace(&mut img, &tile, x as i64, y as i64);
        let t = Trail { kind: k.to_string(), amount: 0.6, ..Default::default() };
        let mut fx = TrailFx::new(&t, &Palette::default(), 1.0).unwrap();
        for n in 0..34 {
            let a = n as f32 / 33.0;
            fx.step((800.0 + a * 230.0, 700.0 - (a * 3.4).sin() * 90.0 * (1.1 - a * 0.3)), 0.016);
        }
        for _ in 0..(if matches!(*k, "neon-ribbon" | "slash" | "ink" | "sparks") { 0 } else { 8 }) {
            fx.step((1030.0, 710.0), 0.016);
        }
        let mut buf = vec![0u8; 320 * 320 * 4];
        assert!(fx.paint(&mut buf, 320 * 4));
        blend(&mut img, &buf, 320, x, y);
    }
    let strip = wallpaper("anime-07", 116);
    imageops::replace(&mut img, &strip, 0, 644);
    let ids: Vec<String> = ["anime", "frieren-mage", "fantasy", "miku-idol", "pochita-pup", "zoro-swords", "forest-totoro", "japanese-lofi", "cyberpunk", "nezuko-bamboo"].map(String::from).into();
    let mut c = Chibis::new(&ids, &root().join("data/chibi"), 72, 1.0, 3);
    for _ in 0..700 {
        c.step(0.033, W as f32, 112);
    }
    let mut buf = vec![0u8; (W * 116 * 4) as usize];
    assert!(c.paint(&mut buf, W, 116, W as usize * 4));
    blend(&mut img, &buf, W, 0, 644);
    img.save(root().join("shots/paint/sprites.png")).unwrap();
    println!("sprites.png");
}

fn main() {
    let want: Vec<String> = std::env::args().skip(1).collect();
    if want.is_empty() || want.iter().any(|w| w == "sprites") {
        sprites();
    }
    if want.is_empty() || want.iter().any(|w| w == "states") {
        states();
    }
    type Make = fn() -> Vec<Row>;
    let sheets: &[(&str, Make)] = &[("eyes", eyes), ("ornaments-a", ornaments_a), ("ornaments-b", ornaments_b), ("rims", rims), ("materials", materials)];
    for (name, f) in sheets {
        if !want.is_empty() && !want.iter().any(|w| w == name) {
            continue;
        }
        let mut s = Sheet::new();
        f().iter().for_each(|r| add(&mut s, r));
        s.save(name);
    }
}
