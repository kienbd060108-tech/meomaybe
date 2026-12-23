//! Theme files: shipped, the user's own, and `.meomaybe` zip packages.
use crate::model::{Look, Theme};
use crate::paths::{read_zip, safe_name, THEME_ZIP};
use crate::util::write_atomic;
use serde::Serialize;
use serde_json::Value;
use std::io::Write;
use std::path::Path;

#[derive(Clone)]
pub struct Loaded {
    pub theme: Theme,
    /// Top-level keys the file really set in `look`.
    pub sections: Vec<String>,
}

/// A theme that describes a taskbar or widgets means them to be on, unless it says otherwise.
pub fn from_value(mut v: Value) -> Option<Loaded> {
    let look = v.get_mut("look")?.as_object_mut()?;
    let sections = look.keys().cloned().collect();
    if let Some(t) = look.get_mut("taskbar").and_then(Value::as_object_mut) {
        t.entry("enabled").or_insert(Value::Bool(true));
    }
    if let Some(w) = look.get_mut("widgets").and_then(Value::as_object_mut) {
        if w.get("layers").and_then(Value::as_array).is_some_and(|l| !l.is_empty()) {
            w.entry("enabled").or_insert(Value::Bool(true));
        }
    }
    let mut theme: Theme = serde_json::from_value(v).ok()?;
    crate::sanitize::look(&mut theme.look);
    (!theme.id.is_empty()).then_some(Loaded { theme, sections })
}

fn read(path: &Path) -> Option<Value> {
    serde_json::from_slice(&std::fs::read(path).ok()?).ok()
}

fn json_files(dir: &Path) -> Vec<std::path::PathBuf> {
    let mut files: Vec<_> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .filter_map(|e| Some(e.ok()?.path()))
        .filter(|p| p.extension().is_some_and(|e| e == "json"))
        .collect();
    files.sort();
    files
}

pub fn built_in(data: &Path) -> Vec<Loaded> {
    json_files(&data.join("themes"))
        .iter()
        .filter_map(|p| read(p)?.as_array().cloned())
        .flatten()
        .filter_map(from_value)
        .map(|mut l| {
            l.theme.built_in = true;
            l
        })
        .collect()
}

pub fn user(user: &Path) -> Vec<Loaded> {
    json_files(&user.join("themes"))
        .iter()
        .filter_map(|p| from_value(read(p)?))
        .map(|mut l| {
            l.theme.built_in = false;
            l
        })
        .filter(|l| safe_name(&l.theme.id) && l.theme.id.starts_with("user-"))
        .collect()
}

#[derive(Clone, Serialize)]
pub struct WhTheme {
    pub theme: Theme,
    pub author: String,
    pub group: String,
    pub native: Vec<String>,
    pub unsupported: Vec<String>,
    #[serde(skip)]
    pub sections: Vec<String>,
}

pub fn windhawk(data: &Path) -> Vec<WhTheme> {
    let list = read(&data.join("windhawk.json")).and_then(|v| v.as_array().cloned()).unwrap_or_default();
    let strings = |v: &Value| v.as_array().into_iter().flatten().filter_map(|s| s.as_str().map(String::from)).collect();
    list.into_iter()
        .filter_map(|v| {
            let l = from_value(v.get("theme")?.clone())?;
            Some(WhTheme {
                theme: Theme { built_in: true, ..l.theme },
                sections: l.sections,
                author: v["author"].as_str().unwrap_or("").into(),
                group: v["group"].as_str().unwrap_or("").into(),
                native: strings(&v["native"]),
                unsupported: strings(&v["unsupported"]),
            })
        })
        .collect()
}

pub fn save_user(user: &Path, theme: &Theme) -> Result<(), String> {
    serde_json::to_vec_pretty(theme)
        .ok()
        .filter(|_| safe_name(&theme.id))
        .and_then(|b| write_atomic(&user.join("themes").join(format!("{}.json", theme.id)), &b).ok())
        .ok_or_else(|| "Không lưu được bộ cảnh. Hãy kiểm tra ổ đĩa còn chỗ.".into())
}

pub fn delete_user(user_dir: &Path, id: &str) -> Result<(), String> {
    let gone = id.starts_with("user-") && safe_name(id) && std::fs::remove_file(user_dir.join("themes").join(format!("{id}.json"))).is_ok();
    gone.then_some(()).ok_or_else(|| "Chỉ xóa được bộ cảnh do bạn lưu.".into())
}

/// Every place in a look that can name one of the user's files.
fn file_refs(look: &mut Look) -> Vec<&mut String> {
    let mut refs = vec![&mut look.wallpaper.item, &mut look.taskbar.material.art];
    refs.extend(look.wallpaper.per_monitor.values_mut());
    for w in &mut look.widgets.layers {
        refs.extend(w.props.values_mut().filter_map(|v| match v {
            Value::String(s) => Some(s),
            _ => None,
        }));
    }
    refs.retain(|r| r.starts_with("file:"));
    refs
}

pub fn export(theme: &Theme, user: &Path, path: &Path) -> Result<(), String> {
    let fail = |_| "Không ghi được tệp gói. Hãy chọn thư mục khác.".to_string();
    let mut theme = theme.clone();
    theme.built_in = false;
    let mut media: Vec<(String, std::path::PathBuf)> = Vec::new();
    for r in file_refs(&mut theme.look) {
        let name = &r["file:".len()..];
        let source = user.join("library").join(name);
        if safe_name(name) && source.is_file() && !media.iter().any(|m| m.0 == name) {
            media.push((name.to_string(), source));
        }
    }
    let file = std::fs::File::create(path).map_err(fail)?;
    let mut zip = zip::ZipWriter::new(file);
    let opts = zip::write::SimpleFileOptions::default();
    let zip_fail = |_| "Không ghi được tệp gói. Hãy chọn thư mục khác.".to_string();
    zip.start_file("theme.json", opts).map_err(zip_fail)?;
    zip.write_all(&serde_json::to_vec_pretty(&theme).map_err(|e| e.to_string())?).map_err(fail)?;
    for (name, source) in media {
        zip.start_file(format!("media/{name}"), opts).map_err(zip_fail)?;
        std::io::copy(&mut std::fs::File::open(source).map_err(fail)?, &mut zip).map_err(fail)?;
    }
    zip.finish().map_err(zip_fail)?;
    Ok(())
}

/// Unpacks a package into the user's library and themes. `id` is the new theme's id.
pub fn import(path: &Path, user: &Path, id: String) -> Result<Theme, String> {
    let files = read_zip(path, &THEME_ZIP)?;
    let mut loaded = files
        .iter()
        .find(|f| f.0 == "theme.json")
        .and_then(|f| from_value(serde_json::from_slice(&f.1).ok()?))
        .ok_or("Gói này không có bộ cảnh hợp lệ. Hãy dùng tệp do meomaybe xuất ra.")?;
    let library = user.join("library");
    std::fs::create_dir_all(&library).map_err(|_| "Không tạo được thư mục lưu ảnh.")?;
    let mut renamed = Vec::new();
    for (entry, bytes) in &files {
        let Some(name) = entry.strip_prefix("media/").filter(|n| safe_name(n)) else { continue };
        if !crate::paths::MEDIA_EXT.contains(&crate::paths::extension(name).as_str()) {
            continue;
        }
        let (stem, ext) = name.rsplit_once('.').unwrap_or((name, ""));
        // Same bytes under the same name are reused; different bytes never overwrite.
        let target = (1..)
            .map(|i| if i == 1 { name.to_string() } else { format!("{stem}-{i}.{ext}") })
            .find(|n| std::fs::read(library.join(n)).map_or(true, |old| old == *bytes))
            .unwrap_or_default();
        write_atomic(&library.join(&target), bytes).map_err(|_| "Không chép được ảnh trong gói. Hãy kiểm tra ổ đĩa.")?;
        renamed.push((format!("file:{name}"), format!("file:{target}")));
    }
    for r in file_refs(&mut loaded.theme.look) {
        if let Some((_, new)) = renamed.iter().find(|(old, _)| old == r) {
            *r = new.clone();
        }
    }
    let theme = Theme { id, built_in: false, ..loaded.theme };
    save_user(user, &theme)?;
    Ok(theme)
}
