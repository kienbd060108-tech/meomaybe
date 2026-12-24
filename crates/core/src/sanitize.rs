//! Everything that enters the state passes here: from the UI, a theme file, a backup or an import.
use crate::model::*;
use crate::palette;
use crate::protect::{protection, Protection};
use std::collections::{BTreeMap, HashSet};

pub const MAX_WIDGETS: usize = 60;

fn num(v: &mut f32, lo: f32, hi: f32, default: f32) {
    *v = if v.is_finite() { v.clamp(lo, hi) } else { default };
}

fn text(s: &mut String, max: usize) {
    if s.len() > max {
        let mut end = max;
        while !s.is_char_boundary(end) {
            end -= 1;
        }
        s.truncate(end);
    }
}

/// `#rgb`, `#rrggbb` or `#rrggbbaa` to lower-case `#rrggbb`.
pub fn hex_colour(s: &str) -> Option<String> {
    let h = s.trim().strip_prefix('#')?;
    if !h.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    let h = h.to_ascii_lowercase();
    match h.len() {
        3 => Some(format!("#{}", h.chars().flat_map(|c| [c, c]).collect::<String>())),
        6 => Some(format!("#{h}")),
        8 => Some(format!("#{}", &h[..6])),
        _ => None,
    }
}

fn colour(s: &mut String, default: &str) {
    *s = hex_colour(s).unwrap_or_else(|| default.to_string());
}

fn unique(list: &mut Vec<String>, max: usize, len: usize) {
    let mut seen = HashSet::new();
    list.iter_mut().for_each(|s| text(s, len));
    list.retain(|s| !s.is_empty() && seen.insert(s.clone()));
    list.truncate(max);
}

fn cap_map<V>(map: &mut BTreeMap<String, V>, max: usize) {
    while map.len() > max {
        map.pop_last();
    }
}

fn filter(f: &mut Filter) {
    let d = Filter::default();
    num(&mut f.blur, 0.0, 40.0, d.blur);
    num(&mut f.brightness, 0.2, 2.0, d.brightness);
    num(&mut f.contrast, 0.2, 2.0, d.contrast);
    num(&mut f.saturation, 0.0, 3.0, d.saturation);
    num(&mut f.vignette, 0.0, 1.0, d.vignette);
    num(&mut f.tint_amount, 0.0, 1.0, d.tint_amount);
    colour(&mut f.tint, &d.tint);
}

fn material(m: &mut Material, d: &Material) {
    colour(&mut m.color, &d.color);
    colour(&mut m.color2, &d.color2);
    num(&mut m.opacity, 0.0, 1.0, d.opacity);
    num(&mut m.pos_x, 0.0, 1.0, 0.5);
    num(&mut m.pos_y, 0.0, 1.0, 0.5);
    num(&mut m.zoom, 0.5, 4.0, 1.0);
    num(&mut m.brightness, 0.2, 2.0, 1.0);
    text(&mut m.art, 300);
}

fn rim(r: &mut Rim, d: &Rim) {
    colour(&mut r.color, &d.color);
    colour(&mut r.color2, &d.color2);
    num(&mut r.width, 0.0, 6.0, d.width);
    num(&mut r.opacity, 0.0, 1.0, d.opacity);
    num(&mut r.glow, 0.0, 1.0, 0.0);
}

fn ornament(o: &mut Ornament, d: &Ornament) {
    text(&mut o.kind, 40);
    colour(&mut o.color, &d.color);
    num(&mut o.opacity, 0.0, 1.0, d.opacity);
}

fn aura(a: &mut Aura) {
    let d = Aura::default();
    text(&mut a.preset, 40);
    text(&mut a.motif, 40);
    a.colors = a.colors.iter().filter_map(|c| hex_colour(c)).take(6).collect();
    if a.colors.is_empty() {
        a.colors = d.colors;
    }
    num(&mut a.width, 16.0, 200.0, d.width);
    num(&mut a.strength, 0.05, 1.0, d.strength);
    num(&mut a.speed, 0.05, 3.0, d.speed);
    num(&mut a.motif_amount, 0.0, 1.0, d.motif_amount);
}

fn start(s: &mut Start) {
    let d = Start::default();
    material(&mut s.material, &d.material);
    rim(&mut s.rim, &d.rim);
    ornament(&mut s.ornament, &d.ornament);
    num(&mut s.radius, 0.0, 48.0, d.radius);
    text(&mut s.image, 300);
    num(&mut s.image_dim, 0.0, 0.95, d.image_dim);
    num(&mut s.image_blur, 0.0, 40.0, 0.0);
    text(&mut s.effect, 20);
    num(&mut s.effect_amount, 0.0, 1.0, d.effect_amount);
    text(&mut s.font, 80);
    num(&mut s.scale, 0.8, 1.4, 1.0);
}

fn taskbar(t: &mut Taskbar) {
    let d = Taskbar::default();
    num(&mut t.offset, -4000.0, 4000.0, 0.0);
    num(&mut t.height, 28.0, 96.0, d.height);
    num(&mut t.radius, 0.0, 48.0, d.radius);
    num(&mut t.gap, 0.0, 40.0, d.gap);
    num(&mut t.visualizer, 0.0, 1.0, 0.0);
    text(&mut t.draw, 60);
    material(&mut t.material, &d.material);
    rim(&mut t.rim, &d.rim);
    ornament(&mut t.ornament, &d.ornament);
    colour(&mut t.indicator.color, &d.indicator.color);
}

fn widget(w: &mut Widget) {
    let d = Widget::default();
    text(&mut w.kind, 40);
    text(&mut w.face, 40);
    text(&mut w.font, 80);
    text(&mut w.effect, 40);
    w.cut = w.cut.min(15);
    num(&mut w.x, -1920.0, 3840.0, d.x);
    num(&mut w.y, -1080.0, 2160.0, d.y);
    num(&mut w.scale, 0.2, 5.0, 1.0);
    num(&mut w.rot, -180.0, 180.0, 0.0);
    num(&mut w.skew, -45.0, 45.0, 0.0);
    num(&mut w.opacity, 0.05, 1.0, 1.0);
    num(&mut w.blur, 0.0, 20.0, 0.0);
    num(&mut w.text_scale, 0.5, 3.0, 1.0);
    for c in [&mut w.ink, &mut w.accent] {
        *c = hex_colour(c).unwrap_or_default();
    }
    cap_map(&mut w.props, 64);
    // One runaway value must not bloat the config or every state event.
    w.props.retain(|k, v| k.len() <= 60 && v.to_string().len() <= 20_000);
}

pub fn palette_colours(p: &mut Palette) {
    let d = Palette::default();
    colour(&mut p.ground, &d.ground);
    colour(&mut p.ink, &d.ink);
    colour(&mut p.muted, &d.muted);
    colour(&mut p.accent, &d.accent);
    colour(&mut p.accent2, &d.accent2);
    palette::enforce(p);
}

pub fn look(l: &mut Look) {
    let w = &mut l.wallpaper;
    text(&mut w.item, 300);
    text(&mut w.weather, 20);
    filter(&mut w.filter);
    num(&mut w.weather_amount, 0.0, 1.0, 0.5);
    num(&mut w.parallax, 0.0, 1.0, 0.0);
    w.params.retain(|k, v| k.len() <= 60 && v.is_finite());
    w.params.values_mut().for_each(|v| *v = v.clamp(-1e6, 1e6));
    cap_map(&mut w.params, 64);
    cap_map(&mut w.per_monitor, 16);
    w.per_monitor.values_mut().for_each(|v| text(v, 300));

    taskbar(&mut l.taskbar);

    num(&mut l.widgets.text_scale, 0.5, 2.5, 1.0);
    l.widgets.layers.truncate(MAX_WIDGETS);
    let mut seen = HashSet::new();
    for (i, layer) in l.widgets.layers.iter_mut().enumerate() {
        widget(layer);
        text(&mut layer.id, 60);
        if layer.id.is_empty() || seen.contains(&layer.id) {
            layer.id = (i..).map(|n| format!("w{n}")).find(|id| !seen.contains(id)).unwrap_or_default();
        }
        seen.insert(layer.id.clone());
    }

    unique(&mut l.chibi.cast, 20, 80);
    num(&mut l.chibi.size, 24.0, 200.0, 64.0);
    num(&mut l.chibi.speed, 0.1, 4.0, 1.0);
    aura(&mut l.aura);
    start(&mut l.start);
    text(&mut l.trail.kind, 40);
    num(&mut l.trail.amount, 0.0, 1.0, 0.5);
    l.trail.color = hex_colour(&l.trail.color).unwrap_or_default();
    num(&mut l.glass.focus, 0.2, 1.0, 0.94);
    num(&mut l.glass.idle, 0.2, 1.0, 0.82);
    palette_colours(&mut l.palette);
}

pub fn prefs(p: &mut Prefs) {
    let d = Prefs::default();
    for (key, default) in [(&mut p.hotkey, d.hotkey), (&mut p.edit_hotkey, d.edit_hotkey)] {
        text(key, 40);
        if key.trim().is_empty() {
            *key = default;
        }
    }
    num(&mut p.hud.background_dim, 0.0, 0.9, 0.55);
    text(&mut p.hud.background, 300);
    p.playlist.minutes = p.playlist.minutes.clamp(1, 1440);
    unique(&mut p.playlist.items, 2000, 300);
    let w = &mut p.weather;
    text(&mut w.city, 80);
    w.lat = if w.lat.is_finite() { w.lat.clamp(-90.0, 90.0) } else { d.weather.lat };
    w.lon = if w.lon.is_finite() { w.lon.clamp(-180.0, 180.0) } else { d.weather.lon };
    p.media.lyrics_offset_ms = p.media.lyrics_offset_ms.clamp(-10_000, 10_000);
    text(&mut p.media.prefer, 40);
    unique(&mut p.favourites, 2000, 300);
    let g = &mut p.glass;
    g.fade_ms = g.fade_ms.min(2000);
    g.apps.truncate(200);
    let mut seen = HashSet::new();
    g.apps.retain(|a| !a.exe.trim().is_empty() && seen.insert(a.exe.to_ascii_lowercase()));
    for app in &mut g.apps {
        text(&mut app.exe, 200);
        for v in [&mut app.focus, &mut app.idle] {
            *v = if v.is_finite() && *v >= 0.0 { v.clamp(0.2, 1.0) } else { -1.0 };
        }
        match protection(&app.exe) {
            Protection::AntiCheat => app.enabled = false,
            Protection::Game => app.enabled &= g.allow_protected,
            Protection::Free => {}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_colours_and_ids() {
        let mut l = Look::default();
        l.taskbar.height = f32::NAN;
        l.taskbar.radius = 1e30;
        l.taskbar.material.color = "#ABC".into();
        l.taskbar.material.color2 = "red".into();
        l.wallpaper.params.insert("a".into(), f32::INFINITY);
        l.wallpaper.filter.brightness = -3.0;
        l.widgets.layers = vec![Widget { id: "w1".into(), ..Default::default() }; 70];
        l.widgets.layers[1].id = String::new();
        l.widgets.layers[0].ink = "nope".into();
        look(&mut l);
        assert_eq!((l.taskbar.height, l.taskbar.radius, l.wallpaper.filter.brightness), (44.0, 48.0, 0.2));
        assert_eq!((l.taskbar.material.color.as_str(), l.taskbar.material.color2.as_str()), ("#aabbcc", "#101216"));
        assert!(l.wallpaper.params.is_empty());
        assert_eq!(l.widgets.layers.len(), MAX_WIDGETS);
        assert_eq!(l.widgets.layers.iter().map(|w| &w.id).collect::<HashSet<_>>().len(), MAX_WIDGETS);
        assert_eq!(l.widgets.layers[0].ink, "");
    }

    #[test]
    fn protected_glass() {
        let mut p = Prefs::default();
        p.glass.apps = ["vgc.exe", "cs2.exe", "code.exe"].map(|e| GlassApp { exe: e.into(), ..Default::default() }).to_vec();
        p.weather.lat = f64::NAN;
        prefs(&mut p);
        assert_eq!(p.glass.apps.iter().map(|a| a.enabled).collect::<Vec<_>>(), [false, false, true]);
        assert_eq!(p.weather.lat, Weather::default().lat);
        p.glass.allow_protected = true;
        p.glass.apps.iter_mut().for_each(|a| a.enabled = true);
        prefs(&mut p);
        assert_eq!(p.glass.apps.iter().map(|a| a.enabled).collect::<Vec<_>>(), [false, true, true]);
    }
}
