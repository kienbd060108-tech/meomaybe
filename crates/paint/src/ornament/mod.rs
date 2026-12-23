//! Ornaments grow out of the ends of an island and leave its middle to the icons. All art is drawn in units of
//! 1/48 of the bar's thickness. `still` is painted once and cached, `live` runs every frame.
//! White (`#ffffff`) means "the ornament's own natural colour".
pub(crate) mod flora;
pub(crate) mod force;
pub(crate) mod living;
mod signal;

use crate::{canvas::*, color::*, shape::Site};

type Still = fn(&mut Pen, &Site, Tint);
type Live = fn(&mut Pen, &Site, Tint, f32, f32);

/// id, frames per second (0 = still), cached part, moving part (seconds, loudness 0..1).
const ALL: &[(&str, u32, Still, Option<Live>)] = &[
    ("sakura-branch", 30, flora::sakura, Some(flora::petals)),
    ("maple", 30, flora::maple, Some(flora::leaves)),
    ("gothic-thorns", 0, flora::thorns, None),
    ("filigree-vine", 0, flora::vine, None),
    ("katana-slash", 30, force::slash, Some(force::gleam)),
    ("speedline", 30, force::speed, Some(force::rush)),
    ("lightning", 30, force::charge, Some(force::bolt)),
    ("embers", 30, force::hearth, Some(force::embers)),
    ("crystal", 20, force::crystal, Some(force::glint)),
    ("neon-circuit", 30, signal::circuit, Some(signal::pulses)),
    ("rune-ring", 24, signal::seal, Some(signal::ring)),
    ("sound-wave", 30, signal::hush, Some(signal::wave)),
    ("constellation", 20, signal::stars, Some(signal::twinkle)),
    ("chequer", 24, signal::pole, Some(signal::flag)),
    ("carbon", 0, signal::carbon, None),
    ("blood-drip", 30, living::blood, Some(living::drip)),
    ("dragon-scale", 24, living::scales, Some(living::sheen)),
    ("bubbles", 30, living::foam, Some(living::bubbles)),
    ("ink-splash", 0, living::ink, None),
    ("paw", 20, living::cat, Some(living::paws)),
];

/// Every ornament id the renderer knows.
pub const IDS: [&str; ALL.len()] = {
    let mut v = [""; ALL.len()];
    let mut i = 0;
    while i < v.len() {
        v[i] = ALL[i].0;
        i += 1;
    }
    v
};

#[derive(Clone, Copy)]
pub struct Tint(Option<Rgb>);
impl Tint {
    fn new(s: &str) -> Tint {
        let c = Rgb::hex(s, WHITE);
        Tint((c != WHITE).then_some(c))
    }
    pub fn or(self, natural: u32) -> Rgb {
        self.0.unwrap_or(Rgb::of(natural))
    }
}

fn get(id: &str) -> Option<&'static (&'static str, u32, Still, Option<Live>)> {
    ALL.iter().find(|o| o.0 == id)
}
pub fn known(id: &str) -> bool {
    get(id).is_some()
}
pub fn fps(id: &str) -> u32 {
    get(id).map_or(0, |o| o.1)
}
pub fn still(id: &str, p: &mut Pen, s: &Site, color: &str) {
    if let Some(o) = get(id) {
        o.2(p, s, Tint::new(color));
    }
}
pub fn live(id: &str, p: &mut Pen, s: &Site, color: &str, ms: u64, level: f32) {
    if let Some(f) = get(id).and_then(|o| o.3) {
        // Keeps f32 seconds precise on a PC that has been on for weeks.
        f(p, s, Tint::new(color), (ms % 3_600_000) as f32 / 1000.0, level);
    }
}

/// Runs `f(pen, right, reach, rng)` once per end, in a space that grows inwards from that end.
fn ends(p: &mut Pen, s: &Site, want: (f32, f32), f: impl Fn(&mut Pen, bool, f32, &mut Rng)) {
    for right in [false, true] {
        let reach = s.reach(right, if right { want.1 } else { want.0 });
        if reach < 6.0 {
            continue;
        }
        let mut r = Rng::new(s.seed * 2 + right as u64);
        p.at(s.end(right), |p| f(p, right, reach, &mut r));
    }
}
/// A point that favours both ends of the island.
fn near_end(r: &mut Rng, len: f32) -> f32 {
    let t = r.f().powf(1.8) * 0.5;
    len * if r.f() < 0.56 { t } else { 1.0 - t }
}
