//! Online wallpapers: request building, response parsing, the download allowlist and the disk cache.
use crate::util::url_encode;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::time::SystemTime;

pub const CACHE_CAP: u64 = 1 << 30;
pub const KEYED: [&str; 3] = ["pexels", "unsplash", "pixabay"];

const HOSTS: [&str; 11] = [
    // Only the pinned files of the shipped catalog point here.
    "raw.githubusercontent.com",
    "w.wallhaven.cc", "th.wallhaven.cc", "images.pexels.com", "images.unsplash.com", "pixabay.com", "cdn.pixabay.com",
    "cdn-images.dzcdn.net", "e-cdns-images.dzcdn.net", "cdns-images.dzcdn.net", "e-cdn-images.dzcdn.net",
];

/// Only https to a known picture host, with no user info or port to hide behind.
pub fn allowed(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    HOSTS.contains(&host) && !url.contains(['\\', ' ', '\n', '\r'])
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Entry {
    /// File name stem in the cache and the part after `web:`.
    pub key: String,
    pub provider: String,
    pub name: String,
    pub style: String,
    pub thumb_url: String,
    pub download_url: String,
    pub page: String,
    pub credit: String,
    pub w: u32,
    pub h: u32,
    pub palette: Vec<String>,
}

pub type Request = (String, Vec<(String, String)>);

/// SFW is part of every URL: there is no argument to turn it off.
pub fn search_request(provider: &str, q: &str, page: u32, key: Option<&str>) -> Result<Request, String> {
    let (q, page) = (url_encode(q.trim()), page.clamp(1, 500));
    let key = key.filter(|k| !k.is_empty());
    let need = || key.ok_or_else(|| format!("Chưa có khóa của {provider}. Hãy dán khóa API trong phần cài đặt rồi thử lại."));
    let plain = |url| Ok((url, Vec::new()));
    match provider {
        "wallhaven" => plain(format!(
            "https://wallhaven.cc/api/v1/search?q={q}&categories=111&purity=100&sorting=relevance&atleast=1920x1080&ratios=landscape&page={page}"
        )),
        "pexels" => Ok((
            format!("https://api.pexels.com/v1/search?query={q}&per_page=24&orientation=landscape&page={page}"),
            vec![("Authorization".into(), need()?.into())],
        )),
        "unsplash" => Ok((
            format!("https://api.unsplash.com/search/photos?query={q}&per_page=24&orientation=landscape&content_filter=high&page={page}"),
            vec![("Authorization".into(), format!("Client-ID {}", need()?))],
        )),
        "pixabay" => plain(format!(
            "https://pixabay.com/api/?key={}&q={q}&image_type=photo&orientation=horizontal&safesearch=true&per_page=24&page={page}",
            url_encode(need()?)
        )),
        _ => Err("Nguồn ảnh này không có. Hãy chọn Wallhaven, Pexels, Unsplash hoặc Pixabay.".into()),
    }
}

fn text(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Number(n) => n.to_string(),
        _ => String::new(),
    }
}

pub fn parse_search(provider: &str, body: &[u8]) -> Result<Vec<Entry>, String> {
    let bad = || format!("{provider} trả về dữ liệu lạ. Hãy thử lại sau ít phút.");
    let v: Value = serde_json::from_slice(body).map_err(|_| bad())?;
    let list = match provider {
        "wallhaven" => &v["data"],
        "pexels" => &v["photos"],
        "unsplash" => &v["results"],
        _ => &v["hits"],
    };
    let list = list.as_array().ok_or_else(bad)?;
    let num = |v: &Value| v.as_u64().unwrap_or(0) as u32;
    Ok(list
        .iter()
        .filter_map(|r| {
            let id = text(&r["id"]);
            if id.is_empty() || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
                return None;
            }
            let (thumb, full, page, author, w, h, colours) = match provider {
                // Belt and braces: drop anything not marked safe even though the query asked for safe only.
                "wallhaven" if r["purity"] != "sfw" => return None,
                "wallhaven" => (&r["thumbs"]["small"], &r["path"], &r["url"], String::new(), &r["dimension_x"], &r["dimension_y"], r["colors"].clone()),
                "pexels" => (&r["src"]["medium"], &r["src"]["original"], &r["url"], text(&r["photographer"]), &r["width"], &r["height"], Value::Array(vec![r["avg_color"].clone()])),
                "unsplash" => (&r["urls"]["small"], &r["urls"]["full"], &r["links"]["html"], text(&r["user"]["name"]), &r["width"], &r["height"], Value::Array(vec![r["color"].clone()])),
                _ => (&r["webformatURL"], &r["largeImageURL"], &r["pageURL"], text(&r["user"]), &r["imageWidth"], &r["imageHeight"], Value::Null),
            };
            let e = Entry {
                key: format!("{provider}-{id}"),
                provider: provider.into(),
                name: if author.is_empty() { format!("Wallhaven {id}") } else { format!("Ảnh của {author}") },
                style: "online".into(),
                thumb_url: text(thumb),
                download_url: text(full),
                page: text(page),
                credit: author,
                w: num(w),
                h: num(h),
                palette: colours.as_array().into_iter().flatten().filter_map(|c| crate::sanitize::hex_colour(c.as_str()?)).take(5).collect(),
            };
            (allowed(&e.download_url) && allowed(&e.thumb_url)).then_some(e)
        })
        .collect())
}

/// Marks a cached file as recently used.
pub fn touch(path: &Path) {
    if let Ok(f) = std::fs::File::options().append(true).open(path) {
        let _ = f.set_modified(SystemTime::now());
    }
}

/// Deletes least recently used files under `dirs` until they total at most `cap`.
pub fn evict(dirs: &[PathBuf], cap: u64, keep: &[PathBuf]) {
    let mut files: Vec<(SystemTime, u64, PathBuf)> = dirs
        .iter()
        .filter_map(|d| std::fs::read_dir(d).ok())
        .flatten()
        .filter_map(|e| {
            let e = e.ok()?;
            let m = e.metadata().ok()?;
            m.is_file().then(|| (m.modified().unwrap_or(SystemTime::UNIX_EPOCH), m.len(), e.path()))
        })
        .collect();
    let mut total: u64 = files.iter().map(|f| f.1).sum();
    files.sort();
    for (_, len, path) in files {
        if total <= cap {
            break;
        }
        if !keep.contains(&path) && std::fs::remove_file(&path).is_ok() {
            total -= len;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn urls_are_always_sfw_and_keys_required() {
        assert!(search_request("wallhaven", "cat rain", 2, None).unwrap().0.contains("q=cat%20rain&categories=111&purity=100"));
        for p in KEYED {
            assert!(search_request(p, "x", 1, None).unwrap_err().contains("khóa"));
        }
        assert!(search_request("unsplash", "x", 1, Some("k")).unwrap().0.contains("content_filter=high"));
        assert!(search_request("pixabay", "x", 1, Some("k")).unwrap().0.contains("safesearch=true"));
        assert_eq!(search_request("pexels", "x", 1, Some("k")).unwrap().1[0], ("Authorization".into(), "k".into()));
        assert!(search_request("bing", "x", 1, None).is_err());
    }

    #[test]
    fn parses_each_provider() {
        let wh = br##"{"data":[{"id":"ab12","purity":"sfw","path":"https://w.wallhaven.cc/full/ab/a.jpg","thumbs":{"small":"https://th.wallhaven.cc/small/ab/a.jpg"},"url":"https://wallhaven.cc/w/ab12","dimension_x":3840,"dimension_y":2160,"colors":["#000000"]},
          {"id":"no","purity":"nsfw","path":"https://w.wallhaven.cc/x.jpg","thumbs":{"small":"https://th.wallhaven.cc/x.jpg"}},
          {"id":"ev","purity":"sfw","path":"https://evil.example/x.jpg","thumbs":{"small":"https://th.wallhaven.cc/x.jpg"}}]}"##;
        let got = parse_search("wallhaven", wh).unwrap();
        assert_eq!((got.len(), got[0].key.as_str(), got[0].w), (1, "wallhaven-ab12", 3840));
        let px = br##"{"photos":[{"id":7,"width":10,"height":5,"url":"https://www.pexels.com/p/7","photographer":"An","avg_color":"#AABBCC","src":{"medium":"https://images.pexels.com/m.jpg","original":"https://images.pexels.com/o.jpg"}}]}"##;
        let got = parse_search("pexels", px).unwrap();
        assert_eq!((got[0].key.as_str(), got[0].credit.as_str(), got[0].palette[0].as_str()), ("pexels-7", "An", "#aabbcc"));
        let un = br##"{"results":[{"id":"Q_-1","width":1,"height":1,"color":"#111111","urls":{"small":"https://images.unsplash.com/s","full":"https://images.unsplash.com/f"},"links":{"html":"h"},"user":{"name":"B"}}]}"##;
        assert_eq!(parse_search("unsplash", un).unwrap()[0].download_url, "https://images.unsplash.com/f");
        let pb = br##"{"hits":[{"id":9,"pageURL":"p","webformatURL":"https://pixabay.com/get/w.jpg","largeImageURL":"https://pixabay.com/get/l.jpg","imageWidth":3,"imageHeight":2,"user":"C"}]}"##;
        assert_eq!(parse_search("pixabay", pb).unwrap()[0].h, 2);
        assert!(parse_search("pexels", b"<html>").is_err());
    }

    #[test]
    fn allowlist() {
        assert!(allowed("https://w.wallhaven.cc/full/a.jpg"));
        for bad in [
            "http://w.wallhaven.cc/a", "https://w.wallhaven.cc.evil.com/a", "https://evil.com/w.wallhaven.cc",
            "https://w.wallhaven.cc@evil.com/a", "https://evil.com\\@w.wallhaven.cc/", "https://127.0.0.1/", "file:///etc/passwd",
        ] {
            assert!(!allowed(bad), "{bad}");
        }
    }

    #[test]
    fn lru() {
        let dir = std::env::temp_dir().join(format!("mm-lru-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        for (i, n) in ["old", "kept", "mid", "new"].iter().enumerate() {
            std::fs::write(dir.join(n), [0; 10]).unwrap();
            let t = SystemTime::UNIX_EPOCH + std::time::Duration::from_secs(1000 + i as u64);
            std::fs::File::options().append(true).open(dir.join(n)).unwrap().set_modified(t).unwrap();
        }
        evict(std::slice::from_ref(&dir), 25, &[dir.join("old")]);
        let mut left: Vec<String> = std::fs::read_dir(&dir).unwrap().map(|e| e.unwrap().file_name().into_string().unwrap()).collect();
        left.sort();
        assert_eq!(left, ["new", "old"]);
        std::fs::remove_dir_all(dir).unwrap();
    }
}
