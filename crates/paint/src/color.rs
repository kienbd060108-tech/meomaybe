//! Colour in OKLab: mixing and lightening stay clean instead of going grey.
use tiny_skia::Color;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rgb(pub f32, pub f32, pub f32);

pub const WHITE: Rgb = Rgb(1.0, 1.0, 1.0);
pub const BLACK: Rgb = Rgb(0.0, 0.0, 0.0);

fn lin(c: f32) -> f32 {
    if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) }
}
fn gam(c: f32) -> f32 {
    let c = c.clamp(0.0, 1.0);
    if c <= 0.003_130_8 { c * 12.92 } else { 1.055 * c.powf(1.0 / 2.4) - 0.055 }
}

impl Rgb {
    /// `#rgb`, `#rrggbb` or `#rrggbbaa` (alpha ignored); anything else gives `or`.
    pub fn hex(s: &str, or: Rgb) -> Rgb {
        let h = s.trim().trim_start_matches('#');
        if !h.is_ascii() {
            return or;
        }
        let n = |a: &str| u8::from_str_radix(a, 16).ok().map(|v| v as f32 / 255.0);
        let v = match h.len() {
            3 => [0, 1, 2].map(|i| n(&h[i..=i].repeat(2))),
            6 | 8 => [0, 2, 4].map(|i| n(&h[i..i + 2])),
            _ => return or,
        };
        match v {
            [Some(r), Some(g), Some(b)] => Rgb(r, g, b),
            _ => or,
        }
    }
    pub fn of(v: u32) -> Rgb {
        Rgb((v >> 16 & 255) as f32 / 255.0, (v >> 8 & 255) as f32 / 255.0, (v & 255) as f32 / 255.0)
    }
    pub fn lab(self) -> [f32; 3] {
        let (r, g, b) = (lin(self.0), lin(self.1), lin(self.2));
        let l = (0.412_221_47 * r + 0.536_332_55 * g + 0.051_445_995 * b).cbrt();
        let m = (0.211_903_5 * r + 0.680_699_5 * g + 0.107_396_96 * b).cbrt();
        let s = (0.088_302_46 * r + 0.281_718_85 * g + 0.629_978_7 * b).cbrt();
        [
            0.210_454_26 * l + 0.793_617_8 * m - 0.004_072_047 * s,
            1.977_998_5 * l - 2.428_592_2 * m + 0.450_593_7 * s,
            0.025_904_037 * l + 0.782_771_77 * m - 0.808_675_77 * s,
        ]
    }
    pub fn from_lab(c: [f32; 3]) -> Rgb {
        let l = (c[0] + 0.396_337_78 * c[1] + 0.215_803_76 * c[2]).powi(3);
        let m = (c[0] - 0.105_561_346 * c[1] - 0.063_854_17 * c[2]).powi(3);
        let s = (c[0] - 0.089_484_18 * c[1] - 1.291_485_5 * c[2]).powi(3);
        Rgb(
            gam(4.076_741_7 * l - 3.307_711_6 * m + 0.230_969_94 * s),
            gam(-1.268_438 * l + 2.609_757_4 * m - 0.341_319_4 * s),
            gam(-0.004_196_086_3 * l - 0.703_418_6 * m + 1.707_614_7 * s),
        )
    }
    pub fn mix(self, o: Rgb, t: f32) -> Rgb {
        let (a, b, t) = (self.lab(), o.lab(), t.clamp(0.0, 1.0));
        Rgb::from_lab([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
    }
    pub fn l(self) -> f32 {
        self.lab()[0]
    }
    /// Same hue at another lightness, chroma scaled.
    pub fn tone(self, l: f32, chroma: f32) -> Rgb {
        let a = self.lab();
        Rgb::from_lab([l, a[1] * chroma, a[2] * chroma])
    }
    pub fn lift(self, dl: f32) -> Rgb {
        let a = self.lab();
        Rgb::from_lab([(a[0] + dl).clamp(0.0, 1.0), a[1], a[2]])
    }
    pub fn a(self, a: f32) -> Color {
        Color::from_rgba(self.0, self.1, self.2, a.clamp(0.0, 1.0)).unwrap_or(Color::TRANSPARENT)
    }
}
