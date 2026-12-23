//! Every wallpaper the user can choose: shipped, loops, live packs, their own files, the curated online list.
use crate::online::Entry;
use crate::paths::{extension, safe_join, safe_name, sniff, MEDIA_EXT};
use crate::util::{fold, write_atomic};
use image::DynamicImage;
use serde::Serialize;
use serde_json::Value;
use std::path::{Path, PathBuf};

pub const THUMB_PX: u32 = 480;

#[derive(Clone, Debug, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Item {
    pub id: String,
    /// image, gif, video or live.
    pub kind: String,
    pub style: String,
    pub style_label: String,
    pub name: String,
    pub thumb: String,
    pub src: String,
    pub palette: Vec<String>,
    pub credit: String,
    pub source: String,
    pub w: u32,
    pub h: u32,
    pub favourite: bool,
    /// Live packs only: what the pack lets people turn (the pack's `params`).
    #[serde(skip_serializing_if = "Value::is_null")]
    pub knobs: Value,
}

pub fn style_label(style: &str) -> &str {
    match style {
        "anime" => "Anime",
        "gothic" => "Gothic và thánh đường",
        "dark" => "Tối và trầm",
        "fantasy" => "Thế giới phép thuật",
        "cyberpunk" => "Cyberpunk và viễn tưởng",
        "japanese-lofi" => "Nhật Bản và lofi",
        "space-cosmic" => "Vũ trụ",
        "nature-landscape" => "Thiên nhiên",
        "cars-jdm" => "Xe và đua đêm",
        "minimal-abstract" => "Tối giản",
        "user" => "Ảnh của tôi",
        "online" => "Tìm trên mạng",
        other => other,
    }
}

fn s(v: &Value, k: &str) -> String {
    v[k].as_str().unwrap_or("").to_string()
}

fn read_json(path: &Path) -> Value {
    std::fs::read(path).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or(Value::Null)
}

fn palette_of(v: &Value) -> Vec<String> {
    v.as_array().into_iter().flatten().filter_map(|c| crate::sanitize::hex_colour(c.as_str()?)).take(5).collect()
}

fn kind_of(name: &str) -> &'static str {
    match extension(name).as_str() {
        "gif" => "gif",
        "mp4" | "webm" => "video",
        _ => "image",
    }
}

/// An item plus the local file its thumbnail comes from.
#[derive(Clone)]
pub struct Stored {
    pub item: Item,
    pub thumb_file: Option<PathBuf>,
}

fn entry(id: String, kind: &str, style: &str, name: String) -> Item {
    Item { id, kind: kind.into(), style: style.into(), style_label: style_label(style).into(), name, ..Default::default() }
}

/// A pack's parameters in the shape the HUD draws: `{key, name, min, max, step, default}`.
fn knobs(params: &Value) -> Value {
    let pick = |p: &Value, a: &str, b: &str| if p[a].is_null() { p[b].clone() } else { p[a].clone() };
    params
        .as_array()
        .into_iter()
        .flatten()
        .map(|p| {
            serde_json::json!({"key": pick(p, "key", "id"), "name": pick(p, "name", "label"), "min": p["min"], "max": p["max"],
                "step": p["step"], "default": pick(p, "default", "value")})
        })
        .collect()
}

/// The shipped part; read once.
pub fn shipped(data: &Path) -> Vec<Stored> {
    let mut out = Vec::new();
    let walls = data.join("wallpapers");
    // Paths inside catalogs are data too: they go through the same guard as URLs.
    let file = |root: &Path, rel: &str| safe_join(root, rel).filter(|p| p.is_file());

    for v in read_json(&walls.join("catalog.json"))["items"].as_array().into_iter().flatten() {
        let (rel, thumb) = (s(v, "file"), s(v, "thumbFile"));
        if file(&walls, &rel).is_none() {
            continue;
        }
        let mut item = entry(format!("img:{}", s(v, "id")), kind_of(&rel), &s(v, "style"), s(v, "name"));
        item.src = format!("/data/wallpapers/{rel}");
        item.thumb = format!("/data/wallpapers/{thumb}");
        item.palette = palette_of(&v["palette"]);
        item.source = s(v, "sourceUrl");
        item.credit = "Wallhaven".into();
        item.w = v["width"].as_u64().unwrap_or(0) as u32;
        item.h = v["height"].as_u64().unwrap_or(0) as u32;
        out.push(Stored { item, thumb_file: file(&walls, &thumb) });
    }

    let loops = data.join("loops");
    for v in read_json(&loops.join("catalog.json"))["items"].as_array().into_iter().flatten() {
        let (rel, thumb) = (s(v, "file"), s(v, "thumbFile"));
        if file(&loops, &rel).is_none() {
            continue;
        }
        let style = s(v, "style");
        let mut item = entry(format!("loop:{}", s(v, "id")), "video", &style, format!("Video {}", style_label(&style).to_lowercase()));
        item.src = format!("/data/loops/{rel}");
        item.thumb = format!("/data/wallpapers/{thumb}");
        item.palette = palette_of(&v["palette"]);
        item.w = v["width"].as_u64().unwrap_or(0) as u32;
        item.h = v["height"].as_u64().unwrap_or(0) as u32;
        out.push(Stored { item, thumb_file: file(&walls, &thumb) });
    }

    let live = data.join("live");
    let mut packs: Vec<PathBuf> = std::fs::read_dir(&live).into_iter().flatten().filter_map(|e| Some(e.ok()?.path())).collect();
    packs.sort();
    for dir in packs {
        let v = read_json(&dir.join("pack.json"));
        let (Some(folder), false) = (dir.file_name().and_then(|n| n.to_str()), s(&v, "id").is_empty()) else { continue };
        let mut item = entry(format!("live:{}", s(&v, "id")), "live", &s(&v, "style"), s(&v, "name"));
        let page = if dir.join("index.html").is_file() { "index.html" } else { "pack.json" };
        item.src = format!("/data/live/{folder}/{page}");
        let mut thumb = s(&v, "thumb");
        if thumb.is_empty() && dir.join("thumb.jpg").is_file() {
            thumb = "thumb.jpg".into();
        }
        if !thumb.is_empty() {
            item.thumb = format!("/data/live/{folder}/{thumb}");
        }
        item.palette = palette_of(&v["palette"]);
        item.knobs = knobs(&v["params"]);
        out.push(Stored { item, thumb_file: file(&dir, &thumb) });
    }
    out
}

pub fn curated(data: &Path) -> Vec<Entry> {
    let catalog = read_json(&data.join("wallpapers/curated-online-catalog.json"));
    catalog["items"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|v| {
            let (w, h) = v["resolution"].as_str().and_then(|r| r.split_once('x')).unwrap_or(("0", "0"));
            let e = Entry {
                key: s(v, "id"),
                provider: if v["credit"].is_string() { "github" } else { "wallhaven" }.into(),
                name: s(v, "name"),
                style: s(v, "style"),
                thumb_url: s(v, "thumbUrl"),
                download_url: s(v, "downloadUrl"),
                page: s(v, "sourceUrl"),
                credit: v["credit"].as_str().unwrap_or("Wallhaven").into(),
                w: w.parse().unwrap_or(0),
                h: h.parse().unwrap_or(0),
                palette: palette_of(&v["palette"]),
            };
            (safe_name(&e.key) && crate::online::allowed(&e.download_url)).then_some(e)
        })
        .collect()
}

/// Where the thumbnail and remembered colours of one of the user's files live.
pub fn user_thumb(user: &Path, name: &str) -> PathBuf {
    user.join("thumbs").join(format!("{name}.jpg"))
}

fn sidecar(thumb: &Path) -> PathBuf {
    thumb.with_extension("json")
}

fn media_names(dir: &Path) -> Vec<String> {
    let mut names: Vec<String> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .filter_map(|e| {
            let e = e.ok()?;
            let name = e.file_name().into_string().ok()?;
            (e.file_type().ok()?.is_file() && safe_name(&name) && MEDIA_EXT.contains(&extension(&name).as_str())).then_some(name)
        })
        .collect();
    names.sort();
    names
}

/// The user's own pictures and videos. Makes any thumbnail that is missing.
pub fn user_files(user: &Path) -> Vec<Stored> {
    let dir = user.join("library");
    media_names(&dir)
        .into_iter()
        .map(|name| {
            let stem = name.rsplit_once('.').map_or(name.as_str(), |n| n.0).to_string();
            let mut item = entry(format!("file:{name}"), kind_of(&name), "user", stem);
            let url = crate::util::url_encode(&name);
            item.src = format!("/user/library/{url}");
            let thumb_file = user_thumb(user, &name);
            if item.kind != "video" && (thumb_file.is_file() || make_thumb(&dir.join(&name), &thumb_file).is_some()) {
                item.thumb = format!("/user/thumbs/{url}.jpg");
                (item.w, item.h) = image::image_dimensions(dir.join(&name)).unwrap_or((0, 0));
                item.palette = palette_of(&read_json(&sidecar(&thumb_file)));
            }
            Stored { thumb_file: thumb_file.is_file().then_some(thumb_file), item }
        })
        .collect()
}

/// Copies pictures from the old app's folder into the library, once each. The old folder is only read,
/// and a picture deleted here does not come back.
pub fn import_legacy(user: &Path, legacy: &Path) -> usize {
    let record = user.join("legacy-imported.json");
    let mut done: Vec<String> = serde_json::from_value(read_json(&record)).unwrap_or_default();
    let mut added = 0;
    for name in media_names(legacy) {
        if done.contains(&name) {
            continue;
        }
        added += usize::from(add_file(user, &legacy.join(&name)).is_ok());
        done.push(name);
    }
    if let Ok(bytes) = serde_json::to_vec(&done) {
        let _ = write_atomic(&record, &bytes);
    }
    added
}

pub fn open_image(path: &Path) -> Option<DynamicImage> {
    image::ImageReader::open(path).ok()?.with_guessed_format().ok()?.decode().ok()
}

/// 480 px JPEG of `source`, with its five colours remembered beside it.
pub fn make_thumb(source: &Path, thumb: &Path) -> Option<()> {
    let small = open_image(source)?.thumbnail(THUMB_PX, THUMB_PX);
    let mut bytes = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut bytes, 85).encode_image(&small.to_rgb8()).ok()?;
    write_atomic(thumb, &bytes).ok()?;
    let colours: Vec<String> = crate::palette::clusters(&small).iter().take(5).map(|c| crate::palette::to_hex(crate::palette::to_rgb(c.0))).collect();
    write_atomic(&sidecar(thumb), &serde_json::to_vec(&colours).ok()?).ok()
}

/// Copies one outside file into the user library; returns its new name.
pub fn add_file(user: &Path, source: &Path) -> Result<String, String> {
    let shown = source.file_name().and_then(|n| n.to_str()).unwrap_or("tệp");
    let fail = |why: &str| format!("Không thêm được \"{shown}\": {why}.");
    let ext = extension(shown);
    if !MEDIA_EXT.contains(&ext.as_str()) {
        return Err(fail("chỉ nhận ảnh png, jpg, gif, webp hoặc video mp4, webm"));
    }
    let size = std::fs::metadata(source).ok().filter(std::fs::Metadata::is_file).ok_or_else(|| fail("không đọc được tệp"))?.len();
    if size > 1 << 30 {
        return Err(fail("tệp lớn hơn 1 GB"));
    }
    let mut head = [0u8; 16];
    let n = std::fs::File::open(source).and_then(|mut f| std::io::Read::read(&mut f, &mut head)).map_err(|_| fail("không đọc được tệp"))?;
    let real = sniff(&head[..n]).ok_or_else(|| fail("nội dung không phải ảnh hay video"))?;
    let dir = user.join("library");
    std::fs::create_dir_all(&dir).map_err(|_| fail("không tạo được thư mục lưu"))?;
    let stem: String = shown
        .rsplit_once('.')
        .map_or(shown, |n| n.0)
        .chars()
        .map(|c| if c.is_control() || "\\/:*?\"<>|%#".contains(c) { '-' } else { c })
        .take(80)
        .collect();
    let mut stem = stem.trim_matches([' ', '.']).to_string();
    if !safe_name(&format!("{stem}.{real}")) {
        stem = "anh".into();
    }
    let name = (1..)
        .map(|i| if i == 1 { format!("{stem}.{real}") } else { format!("{stem}-{i}.{real}") })
        .find(|n| !dir.join(n).exists())
        .unwrap_or_default();
    std::fs::copy(source, dir.join(&name)).map_err(|_| fail("không chép được, hãy kiểm tra ổ đĩa còn chỗ"))?;
    if kind_of(&name) != "video" {
        let thumb = user_thumb(user, &name);
        if make_thumb(&dir.join(&name), &thumb).is_none() {
            let _ = std::fs::remove_file(dir.join(&name));
            return Err(fail("ảnh bị hỏng"));
        }
    }
    Ok(name)
}

#[derive(Default)]
pub struct Query<'a> {
    pub kind: Option<&'a str>,
    /// A style id, or `favourites`.
    pub style: Option<&'a str>,
    pub q: Option<&'a str>,
}

impl Query<'_> {
    pub fn matches(&self, item: &Item) -> bool {
        let hay = || fold(&format!("{} {} {} {}", item.name, item.style_label, item.style, item.credit));
        self.kind.is_none_or(|k| k.is_empty() || item.kind == k)
            && self.style.is_none_or(|s| s.is_empty() || if s == "favourites" { item.favourite } else { item.style == s })
            && self.q.is_none_or(|q| {
                let hay = hay();
                fold(q).split_whitespace().all(|word| hay.contains(word))
            })
    }
}
