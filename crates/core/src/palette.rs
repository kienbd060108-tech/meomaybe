//! Colours from a picture (k-means in OKLab) and where the picture is quiet enough for text.
use crate::model::{Anchor, Palette};
use image::{DynamicImage, GenericImageView};
use serde::Serialize;

#[derive(Clone, Copy, Debug, Default)]
pub struct Lab {
    pub l: f32,
    pub a: f32,
    pub b: f32,
}

impl Lab {
    fn chroma(self) -> f32 {
        self.a.hypot(self.b)
    }
    fn dist2(self, o: Lab) -> f32 {
        (self.l - o.l).powi(2) + (self.a - o.a).powi(2) + (self.b - o.b).powi(2)
    }
    fn lch(l: f32, c: f32, h: f32) -> Lab {
        Lab { l, a: c * h.cos(), b: c * h.sin() }
    }
    fn hue(self) -> f32 {
        self.b.atan2(self.a)
    }
}

fn linear(c: u8) -> f32 {
    let c = f32::from(c) / 255.0;
    if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) }
}

fn gamma(c: f32) -> u8 {
    let c = c.clamp(0.0, 1.0);
    let v = if c <= 0.003_130_8 { 12.92 * c } else { 1.055 * c.powf(1.0 / 2.4) - 0.055 };
    (v * 255.0).round() as u8
}

pub fn to_lab([r, g, b]: [u8; 3]) -> Lab {
    let (r, g, b) = (linear(r), linear(g), linear(b));
    let l = (0.412_221_47 * r + 0.536_332_55 * g + 0.051_445_995 * b).cbrt();
    let m = (0.211_903_5 * r + 0.680_699_5 * g + 0.107_396_96 * b).cbrt();
    let s = (0.088_302_46 * r + 0.281_718_85 * g + 0.629_978_7 * b).cbrt();
    Lab {
        l: 0.210_454_26 * l + 0.793_617_8 * m - 0.004_072_047 * s,
        a: 1.977_998_5 * l - 2.428_592_2 * m + 0.450_593_7 * s,
        b: 0.025_904_037 * l + 0.782_771_77 * m - 0.808_675_77 * s,
    }
}

pub fn to_rgb(c: Lab) -> [u8; 3] {
    let l = (c.l + 0.396_337_78 * c.a + 0.215_803_76 * c.b).powi(3);
    let m = (c.l - 0.105_561_346 * c.a - 0.063_854_17 * c.b).powi(3);
    let s = (c.l - 0.089_484_18 * c.a - 1.291_485_5 * c.b).powi(3);
    [
        gamma(4.076_741_7 * l - 3.307_711_6 * m + 0.230_969_94 * s),
        gamma(-1.268_438 * l + 2.609_757_4 * m - 0.341_319_38 * s),
        gamma(-0.004_196_086_3 * l - 0.703_418_6 * m + 1.707_614_7 * s),
    ]
}

pub fn parse_hex(s: &str) -> Option<[u8; 3]> {
    let h = crate::sanitize::hex_colour(s)?;
    let v = u32::from_str_radix(&h[1..], 16).ok()?;
    Some([(v >> 16) as u8, (v >> 8) as u8, v as u8])
}

pub fn to_hex([r, g, b]: [u8; 3]) -> String {
    format!("#{r:02x}{g:02x}{b:02x}")
}

fn luminance([r, g, b]: [u8; 3]) -> f32 {
    0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

pub fn contrast(a: [u8; 3], b: [u8; 3]) -> f32 {
    let (a, b) = (luminance(a), luminance(b));
    (a.max(b) + 0.05) / (a.min(b) + 0.05)
}

/// Moves lightness (never hue) until `fg` reaches `min` contrast on `ground`. Chroma fades only
/// as the colour nears black or white, where sRGB has none to give.
fn readable(fg: [u8; 3], ground: [u8; 3], min: f32) -> [u8; 3] {
    if contrast(fg, ground) >= min {
        return fg;
    }
    let lab = to_lab(fg);
    let up = contrast([255; 3], ground) >= contrast([0; 3], ground);
    for step in 1..=100 {
        let t = step as f32 / 100.0;
        let l = if up { lab.l + (1.0 - lab.l) * t } else { lab.l * (1.0 - t) };
        let keep = if up { ((1.0 - l) / (1.0 - lab.l).max(0.001)).min(1.0) } else { (l / lab.l.max(0.001)).min(1.0) };
        let keep = keep.sqrt();
        let c = to_rgb(Lab { l, a: lab.a * keep, b: lab.b * keep });
        if contrast(c, ground) >= min {
            return c;
        }
    }
    if up { [255; 3] } else { [0; 3] }
}

/// The promise of `Palette`: ink at 4.5:1 and accents at 3:1 on ground.
pub fn enforce(p: &mut Palette) {
    let Some(mut ground) = parse_hex(&p.ground) else { return };
    // A mid grey leaves no room for 4.5:1 either way; push the ground out of the middle first.
    if contrast([255; 3], ground) < 4.5 && contrast([0; 3], ground) < 4.5 {
        ground = if p.dark { [40; 3] } else { [230; 3] };
        p.ground = to_hex(ground);
    }
    for (colour, min) in [(&mut p.ink, 4.5), (&mut p.muted, 3.0), (&mut p.accent, 3.0), (&mut p.accent2, 3.0)] {
        if let Some(c) = parse_hex(colour) {
            *colour = to_hex(readable(c, ground, min));
        }
    }
}

/// (colour, share of pixels), heaviest first. Deterministic: seeds are picked farthest-first.
pub fn clusters(img: &DynamicImage) -> Vec<(Lab, f32)> {
    let small = img.thumbnail(96, 96).to_rgb8();
    let px: Vec<Lab> = small.pixels().map(|p| to_lab(p.0)).collect();
    if px.is_empty() {
        return Vec::new();
    }
    let mut centres = vec![px[px.len() / 2]];
    while centres.len() < 6 {
        let far = px
            .iter()
            .map(|p| (p, centres.iter().map(|c| c.dist2(*p)).fold(f32::MAX, f32::min)))
            .max_by(|a, b| a.1.total_cmp(&b.1));
        match far {
            Some((p, d)) if d > 1e-4 => centres.push(*p),
            _ => break,
        }
    }
    let mut counts = vec![0usize; centres.len()];
    for _ in 0..10 {
        let mut sums = vec![Lab::default(); centres.len()];
        counts = vec![0; centres.len()];
        for p in &px {
            let i = (0..centres.len()).min_by(|&a, &b| centres[a].dist2(*p).total_cmp(&centres[b].dist2(*p))).unwrap_or(0);
            sums[i] = Lab { l: sums[i].l + p.l, a: sums[i].a + p.a, b: sums[i].b + p.b };
            counts[i] += 1;
        }
        for (i, c) in centres.iter_mut().enumerate() {
            if counts[i] > 0 {
                let n = counts[i] as f32;
                *c = Lab { l: sums[i].l / n, a: sums[i].a / n, b: sums[i].b / n };
            }
        }
    }
    let mut out: Vec<(Lab, f32)> = centres.into_iter().zip(counts).filter(|c| c.1 > 0).map(|(c, n)| (c, n as f32 / px.len() as f32)).collect();
    out.sort_by(|a, b| b.1.total_cmp(&a.1));
    out
}

/// For items known only by a list of colours (online entries not downloaded yet).
pub fn clusters_of(hexes: &[String]) -> Vec<(Lab, f32)> {
    let n = hexes.len().max(1) as f32;
    hexes.iter().filter_map(|h| parse_hex(h)).map(|c| (to_lab(c), 1.0 / n)).collect()
}

pub fn choose(clusters: &[(Lab, f32)]) -> Palette {
    if clusters.is_empty() {
        return Palette::default();
    }
    let total: f32 = clusters.iter().map(|c| c.1).sum();
    let mean_l = clusters.iter().map(|c| c.0.l * c.1).sum::<f32>() / total;
    let dark = mean_l < 0.68;
    // The ground follows the biggest cluster's hue, kept nearly neutral.
    let base = clusters[0].0;
    let ground = Lab::lch(if dark { 0.20 } else { 0.95 }, base.chroma().min(0.025), base.hue());
    let score = |c: &(Lab, f32)| c.0.chroma() * (c.1.sqrt() + 0.15);
    let accent = clusters.iter().max_by(|a, b| score(a).total_cmp(&score(b))).map_or(base, |c| c.0);
    let apart = |c: &Lab| {
        let d = (c.hue() - accent.hue()).abs();
        d.min(std::f32::consts::TAU - d)
    };
    let second = clusters
        .iter()
        .filter(|c| apart(&c.0) > 0.7 && c.0.chroma() > 0.03)
        .max_by(|a, b| score(a).total_cmp(&score(b)))
        .map(|c| c.0)
        .unwrap_or_else(|| Lab::lch(accent.l, accent.chroma().max(0.06), accent.hue() + 1.2));
    let lift = |c: Lab| {
        let l = if dark { c.l.max(0.72) } else { c.l.min(0.52) };
        Lab::lch(l, if c.chroma() < 0.015 { c.chroma() } else { c.chroma().clamp(0.07, 0.17) }, c.hue())
    };
    let hex = |c: Lab| to_hex(to_rgb(c));
    let mut p = Palette {
        dark,
        ground: hex(ground),
        ink: hex(Lab::lch(if dark { 0.95 } else { 0.22 }, ground.chroma().min(0.012), ground.hue())),
        muted: hex(Lab::lch(if dark { 0.74 } else { 0.47 }, ground.chroma().min(0.018), ground.hue())),
        accent: hex(lift(accent)),
        accent2: hex(lift(second)),
        ..Default::default()
    };
    enforce(&mut p);
    p
}

#[derive(Clone, Debug, Serialize)]
pub struct FocusMap {
    pub grid: [[f32; 16]; 9],
    /// All nine anchors, the calmest first.
    pub quiet: [Anchor; 9],
}

pub fn focus_map(img: &DynamicImage) -> FocusMap {
    let small = img.resize_exact(160, 90, image::imageops::FilterType::Triangle);
    let lab: Vec<Lab> = small.pixels().map(|p| to_lab([p.2[0], p.2[1], p.2[2]])).collect();
    let n = lab.len().max(1) as f32;
    let mean = lab.iter().fold(Lab::default(), |s, p| Lab { l: s.l + p.l / n, a: s.a + p.a / n, b: s.b + p.b / n });
    let mut grid = [[0.0f32; 16]; 9];
    for (row, cells) in grid.iter_mut().enumerate() {
        for (col, cell) in cells.iter_mut().enumerate() {
            let px: Vec<Lab> = (0..100)
                .map(|i| {
                    let (x, y) = (col * 10 + i % 10, row * 10 + i / 10);
                    lab[(y * small.width() as usize + x).min(lab.len() - 1)]
                })
                .collect();
            let avg = px.iter().fold(Lab::default(), |s, p| Lab { l: s.l + p.l / 100.0, a: s.a + p.a / 100.0, b: s.b + p.b / 100.0 });
            let contrast = (px.iter().map(|p| (p.l - avg.l).powi(2)).sum::<f32>() / 100.0).sqrt();
            let distinct = avg.dist2(mean).sqrt();
            // Subjects sit in the middle more often than not.
            let (dx, dy) = ((col as f32 - 7.5) / 7.5, (row as f32 - 4.0) / 4.0);
            let centre = 1.0 - 0.45 * ((dx * dx + dy * dy) / 2.0).sqrt();
            *cell = (contrast * 2.0 + distinct) * centre;
        }
    }
    let max = grid.iter().flatten().copied().fold(0.0f32, f32::max);
    if max > 1e-4 {
        grid.iter_mut().flatten().for_each(|v| *v /= max);
    } else {
        grid = [[0.0; 16]; 9];
    }
    use Anchor::*;
    // Corners first so that a flat picture keeps text out of the middle.
    let anchors = [
        (BottomLeft, 0, 6), (TopLeft, 0, 0), (BottomRight, 11, 6), (TopRight, 11, 0), (Left, 0, 3),
        (Bottom, 5, 6), (Top, 5, 0), (Right, 11, 3), (Center, 5, 3),
    ];
    let mut scored = anchors.map(|(a, x, y)| {
        let w = if x == 5 { 6 } else { 5 };
        let sum: f32 = grid[y..y + 3].iter().map(|r| r[x..x + w].iter().sum::<f32>()).sum();
        (a, sum / (3 * w) as f32)
    });
    scored.sort_by(|a, b| a.1.total_cmp(&b.1));
    FocusMap { grid, quiet: scored.map(|s| s.0) }
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{Rgb, RgbImage};

    fn picture(f: impl Fn(u32, u32) -> [u8; 3]) -> DynamicImage {
        DynamicImage::ImageRgb8(RgbImage::from_fn(160, 90, |x, y| Rgb(f(x, y))))
    }

    fn check(p: &Palette) {
        let c = |s: &str| parse_hex(s).unwrap();
        assert!(contrast(c(&p.ink), c(&p.ground)) >= 4.5, "{p:?}");
        assert!(contrast(c(&p.accent), c(&p.ground)) >= 3.0, "{p:?}");
        assert!(contrast(c(&p.accent2), c(&p.ground)) >= 3.0, "{p:?}");
    }

    #[test]
    fn round_trip_and_extraction() {
        for c in [[0, 0, 0], [255, 255, 255], [12, 200, 99], [250, 10, 240]] {
            let back = to_rgb(to_lab(c));
            assert!(back.iter().zip(c).all(|(a, b)| a.abs_diff(b) <= 1), "{c:?} {back:?}");
        }
        let night = choose(&clusters(&picture(|x, _| if x < 140 { [14, 18, 40] } else { [230, 90, 40] })));
        assert!(night.dark);
        let a = to_lab(parse_hex(&night.accent).unwrap());
        assert!((a.hue() - to_lab([230, 90, 40]).hue()).abs() < 0.25, "accent keeps the orange hue: {night:?}");
        check(&night);
        let day = choose(&clusters(&picture(|x, y| [235, 230, 220 + ((x + y) % 2) as u8])));
        assert!(!day.dark);
        check(&day);
    }

    #[test]
    fn contrast_is_enforced_on_any_input() {
        for seed in 0..300u32 {
            let c = |k: u32| to_hex((seed.wrapping_mul(2_654_435_761).wrapping_add(k.wrapping_mul(1_013_904_242))).to_le_bytes()[..3].try_into().unwrap());
            let mut p = Palette { ground: c(1), ink: c(2), muted: c(3), accent: c(4), accent2: c(5), ..Default::default() };
            enforce(&mut p);
            check(&p);
        }
    }

    #[test]
    fn quiet_anchors_avoid_the_subject() {
        // Busy checkerboard in the top-left, flat elsewhere.
        let m = focus_map(&picture(|x, y| if x < 60 && y < 36 && (x / 4 + y / 4) % 2 == 0 { [255, 255, 255] } else { [20, 20, 20] }));
        assert_eq!(m.quiet[8], Anchor::TopLeft);
        assert!(m.grid[1][1] > m.grid[7][14]);
        let flat = focus_map(&picture(|_, _| [9, 9, 9]));
        assert_eq!(flat.quiet[0], Anchor::BottomLeft);
    }
}
