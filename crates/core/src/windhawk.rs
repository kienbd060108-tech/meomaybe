//! Windhawk "Windows 11 Taskbar Styler" settings, both ways, for the part Windows 10 can do.
use crate::model::{MaterialKind, RimStyle, Shape, Taskbar};
use crate::palette::to_hex;
use serde_json::{json, Map, Value};
use std::collections::BTreeMap;

/// Accepts the mod's flat keys (`controlStyles[0].styles[1]`) and the nested form.
fn control_styles(v: &Value) -> Vec<(String, Vec<String>)> {
    let text = |v: &Value| v.as_str().unwrap_or("").trim().to_string();
    if let Some(list) = v["controlStyles"].as_array() {
        return list
            .iter()
            .map(|c| (text(&c["target"]), c["styles"].as_array().into_iter().flatten().map(text).collect()))
            .collect();
    }
    let mut blocks: BTreeMap<u32, (String, BTreeMap<u32, String>)> = BTreeMap::new();
    for (key, value) in v.as_object().into_iter().flatten() {
        let Some(rest) = key.strip_prefix("controlStyles[") else { continue };
        let Some((i, field)) = rest.split_once("].") else { continue };
        let Ok(i) = i.parse() else { continue };
        let block = blocks.entry(i).or_default();
        if field == "target" {
            block.0 = text(value);
        } else if let Some(j) = field.strip_prefix("styles[").and_then(|j| j.strip_suffix(']')).and_then(|j| j.parse().ok()) {
            block.1.insert(j, text(value));
        }
    }
    blocks.into_values().map(|(t, s)| (t, s.into_values().collect())).collect()
}

fn named(name: &str) -> Option<[u8; 3]> {
    Some(match name.to_ascii_lowercase().as_str() {
        "black" => [0, 0, 0],
        "white" => [255, 255, 255],
        "gray" | "grey" => [128, 128, 128],
        "red" => [255, 0, 0],
        "green" => [0, 128, 0],
        "blue" => [0, 0, 255],
        "yellow" => [255, 255, 0],
        "orange" => [255, 165, 0],
        "purple" => [128, 0, 128],
        "pink" => [255, 192, 203],
        _ => return None,
    })
}

/// XAML colour: `#RGB`, `#RRGGBB`, `#AARRGGBB` or a name. Returns (`#rrggbb`, alpha).
fn colour(s: &str) -> Option<(String, f32)> {
    let s = s.trim();
    if let Some(h) = s.strip_prefix('#').filter(|h| h.len() == 8 && h.chars().all(|c| c.is_ascii_hexdigit())) {
        let alpha = u8::from_str_radix(&h[..2], 16).ok()?;
        return Some((format!("#{}", h[2..].to_ascii_lowercase()), f32::from(alpha) / 255.0));
    }
    named(s).map(|c| (to_hex(c), 1.0)).or_else(|| crate::sanitize::hex_colour(s).map(|c| (c, 1.0)))
}

fn attr(xml: &str, name: &str) -> Option<String> {
    let at = xml.find(&format!("{name}=\""))? + name.len() + 2;
    xml[at..].split('"').next().map(str::to_string)
}

struct Brush {
    kind: MaterialKind,
    color: Option<String>,
    opacity: f32,
}

fn brush(value: &str) -> Option<Brush> {
    if value.eq_ignore_ascii_case("transparent") {
        return Some(Brush { kind: MaterialKind::Clear, color: None, opacity: 0.0 });
    }
    let (kind, colour_attr, opacity_attr) = if value.contains("AcrylicBrush") {
        (MaterialKind::Acrylic, "TintColor", "TintOpacity")
    } else if value.contains("SolidColorBrush") {
        (MaterialKind::Tint, "Color", "Opacity")
    } else if value.contains("WindhawkBlur") {
        (MaterialKind::Glass, "TintColor", "TintOpacity")
    } else {
        let (color, alpha) = colour(value)?;
        return Some(Brush { kind: MaterialKind::Tint, color: Some(color), opacity: alpha });
    };
    let parsed = attr(value, colour_attr).and_then(|c| colour(&c));
    let opacity = attr(value, opacity_attr).and_then(|o| o.parse().ok()).or(parsed.as_ref().map(|c| c.1)).unwrap_or(1.0);
    Some(Brush { kind, color: parsed.map(|c| c.0), opacity })
}

/// First number of `8`, `8,8,0,0`…
fn numbers(value: &str) -> Vec<f32> {
    value.split([',', ' ']).filter(|s| !s.is_empty()).map_while(|s| s.parse().ok()).filter(|n: &f32| n.is_finite()).collect()
}

const BACKGROUND: [&str; 5] = ["BackgroundFill", "BackgroundStroke", "TaskbarBackground", "TaskbarFrame", "RootGrid"];

pub struct Imported {
    pub applied: Vec<String>,
    pub ignored: Vec<String>,
    /// The `theme` named in the settings, if any: its own values come first.
    pub base: String,
}

pub fn base_name(v: &Value) -> &str {
    v["theme"].as_str().unwrap_or("").trim()
}

pub fn import(v: &Value, t: &mut Taskbar) -> Imported {
    let mut out = Imported { applied: Vec::new(), ignored: Vec::new(), base: base_name(v).to_string() };
    let mut margin = false;
    for (target, styles) in control_styles(v) {
        let background = BACKGROUND.iter().any(|b| target.contains(b)) && !target.contains("Button");
        let stroke = target.contains("BackgroundStroke");
        for style in styles.iter().filter(|s| !s.is_empty()) {
            let (prop, value) = style.split_once(":=").or_else(|| style.split_once('=')).unwrap_or((style, ""));
            let (prop, value) = (prop.trim(), value.trim());
            let first = numbers(value).first().copied();
            let done = background
                && match prop {
                    "Fill" | "Background" if !stroke => brush(value).map(|b| {
                        t.material.kind = b.kind;
                        t.material.opacity = b.opacity;
                        if let Some(c) = b.color {
                            t.material.color = c;
                        }
                    })
                    .is_some(),
                    "Fill" | "BorderBrush" | "Stroke" => brush(value).map(|b| {
                        t.rim.style = if b.opacity <= 0.0 { RimStyle::None } else { RimStyle::Hairline };
                        t.rim.opacity = b.opacity;
                        if let Some(c) = b.color {
                            t.rim.color = c;
                        }
                    })
                    .is_some(),
                    "Opacity" if stroke => first.map(|n| t.rim.opacity = n).is_some(),
                    "Opacity" => first.map(|n| t.material.opacity = n).is_some(),
                    "Visibility" if stroke && (value == "Collapsed" || value == "1") => {
                        t.rim.style = RimStyle::None;
                        true
                    }
                    "CornerRadius" | "RadiusX" | "RadiusY" => first.map(|n| {
                        t.radius = n;
                        if n > 0.0 && t.shape == Shape::Full {
                            t.shape = Shape::Rounded;
                        }
                    })
                    .is_some(),
                    "BorderThickness" | "StrokeThickness" => first.map(|n| {
                        t.rim.width = n;
                        t.rim.style = if n <= 0.0 { RimStyle::None } else { RimStyle::Hairline };
                    })
                    .is_some(),
                    "Margin" => {
                        let n = numbers(value);
                        // XAML order is left,top,right,bottom; a single number is all four.
                        let gap = n.get(1).or(n.first()).copied();
                        gap.map(|g| {
                            margin = true;
                            t.gap = g.max(0.0);
                            if g > 0.0 {
                                t.shape = Shape::Floating;
                            }
                        })
                        .is_some()
                    }
                    "Height" => first.map(|n| t.height = n).is_some(),
                    _ => false,
                };
            let line = format!("{target}: {style}");
            if done { out.applied.push(line) } else { out.ignored.push(line) }
        }
    }
    if margin && t.gap == 0.0 && t.radius == 0.0 {
        t.shape = Shape::Full;
    }
    if v.as_object().is_some_and(|o| o.keys().any(|k| k.starts_with("resourceVariables") || k.starts_with("styleConstants"))) {
        out.ignored.push("Biến màu và hằng số của Windhawk".into());
    }
    out
}

fn argb(color: &str, alpha: f32) -> String {
    format!("#{:02X}{}", (alpha.clamp(0.0, 1.0) * 255.0).round() as u8, color.trim_start_matches('#').to_uppercase())
}

/// The mod's flat settings format.
pub fn export(t: &Taskbar) -> Value {
    let m = &t.material;
    let fill = match m.kind {
        MaterialKind::Clear => "Fill=Transparent".to_string(),
        MaterialKind::Acrylic | MaterialKind::Glass => {
            format!("Fill:=<AcrylicBrush TintColor=\"{}\" TintOpacity=\"{}\"/>", m.color, round(m.opacity))
        }
        _ => format!("Fill:=<SolidColorBrush Color=\"{}\" Opacity=\"{}\"/>", m.color, round(m.opacity)),
    };
    let rim = if t.rim.style == RimStyle::None {
        "Visibility=Collapsed".to_string()
    } else {
        format!("Fill={}", argb(&t.rim.color, t.rim.opacity))
    };
    let gap = if t.shape == Shape::Floating { t.gap } else { 0.0 };
    let radius = if t.shape == Shape::Full { 0.0 } else { t.radius };
    let blocks: [(&str, Vec<String>); 3] = [
        ("Rectangle#BackgroundFill", vec![fill]),
        ("Rectangle#BackgroundStroke", vec![rim]),
        (
            "Taskbar.TaskbarFrame#TaskbarFrame",
            vec![format!("Height={}", round(t.height)), format!("Margin={}", round(gap)), format!("CornerRadius={}", round(radius))],
        ),
    ];
    let mut out = Map::new();
    out.insert("theme".into(), json!(""));
    for (i, (target, styles)) in blocks.into_iter().enumerate() {
        out.insert(format!("controlStyles[{i}].target"), json!(target));
        for (j, style) in styles.into_iter().enumerate() {
            out.insert(format!("controlStyles[{i}].styles[{j}]"), json!(style));
        }
    }
    Value::Object(out)
}

fn round(v: f32) -> f64 {
    (f64::from(v) * 100.0).round() / 100.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_what_windows_10_can_do() {
        let v = json!({
            "theme": "",
            "controlStyles[0].target": "Rectangle#BackgroundFill",
            "controlStyles[0].styles[0]": "Fill:=<AcrylicBrush TintColor=\"#102030\" TintOpacity=\"0.4\" FallbackColor=\"#000000\"/>",
            "controlStyles[1].target": "Rectangle#BackgroundStroke",
            "controlStyles[1].styles[0]": "Fill=#80FF0000",
            "controlStyles[2].target": "Taskbar.TaskbarFrame#TaskbarFrame",
            "controlStyles[2].styles[0]": "Height=56",
            "controlStyles[2].styles[1]": "Margin=8,6,8,6",
            "controlStyles[2].styles[2]": "CornerRadius=12,12,0,0",
            "controlStyles[3].target": "Taskbar.TaskListButton",
            "controlStyles[3].styles[0]": "CornerRadius=4",
        });
        let mut t = Taskbar::default();
        let r = import(&v, &mut t);
        assert_eq!((t.material.kind, t.material.color.as_str(), t.material.opacity), (MaterialKind::Acrylic, "#102030", 0.4));
        assert_eq!((t.rim.color.as_str(), t.height, t.gap, t.radius, t.shape), ("#ff0000", 56.0, 6.0, 12.0, Shape::Floating));
        assert_eq!((r.applied.len(), r.ignored.len()), (5, 1), "{:?}", r.ignored);

        // What we write, we read back.
        let mut back = Taskbar::default();
        assert!(import(&export(&t), &mut back).ignored.is_empty());
        assert_eq!((back.material.color, back.height, back.gap, back.radius), (t.material.color, t.height, t.gap, t.radius));
        assert!((back.rim.opacity - t.rim.opacity).abs() < 0.01);
    }

    #[test]
    fn nested_form_and_junk() {
        let v = json!({"controlStyles":[{"target":"Grid#RootGrid","styles":["Background=Transparent","Foo=1","Fill:=<ImageBrush/>"]}]});
        let mut t = Taskbar::default();
        let r = import(&v, &mut t);
        assert_eq!((t.material.kind, r.ignored.len()), (MaterialKind::Clear, 2));
        assert!(import(&json!([1, 2]), &mut t).applied.is_empty());
    }
}
