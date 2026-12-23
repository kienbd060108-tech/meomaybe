//! Guards for every path that comes from outside: URLs, zip entries, saved names.
use std::io::Read;
use std::path::{Path, PathBuf};

/// Joins a `/`-separated relative path under `root`. `None` for anything that could escape or
/// reach a Windows device or stream. Applied on every OS so a theme made here is safe there.
pub fn safe_join(root: &Path, rel: &str) -> Option<PathBuf> {
    if rel.is_empty() || rel.len() > 400 {
        return None;
    }
    let mut out = root.to_path_buf();
    for part in rel.split('/') {
        if !safe_name(part) {
            return None;
        }
        out.push(part);
    }
    Some(out)
}

/// One path component that is harmless on Windows and Linux.
pub fn safe_name(part: &str) -> bool {
    if part.is_empty() || part == "." || part == ".." || part.ends_with('.') || part.ends_with(' ') {
        return false;
    }
    if part.chars().any(|c| c.is_control() || "\\/:*?\"<>|".contains(c)) {
        return false;
    }
    let stem = part.split('.').next().unwrap_or("").trim_end().to_ascii_uppercase();
    let numbered = |p: &str| {
        stem.strip_prefix(p).is_some_and(|n| n.chars().count() == 1 && n.chars().all(|c| "0123456789¹²³".contains(c)))
    };
    !(matches!(stem.as_str(), "CON" | "PRN" | "AUX" | "NUL" | "CONIN$" | "CONOUT$" | "CLOCK$") || numbered("COM") || numbered("LPT"))
}

pub const MEDIA_EXT: [&str; 7] = ["png", "jpg", "jpeg", "gif", "webp", "mp4", "webm"];

pub fn extension(name: &str) -> String {
    name.rsplit_once('.').map(|(_, e)| e.to_ascii_lowercase()).unwrap_or_default()
}

/// What the bytes really are, as a canonical extension.
pub fn sniff(bytes: &[u8]) -> Option<&'static str> {
    match bytes {
        [0xff, 0xd8, 0xff, ..] => Some("jpg"),
        [0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a, ..] => Some("png"),
        [b'G', b'I', b'F', b'8', b'7' | b'9', b'a', ..] => Some("gif"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("webp"),
        [_, _, _, _, b'f', b't', b'y', b'p', ..] => Some("mp4"),
        [0x1a, 0x45, 0xdf, 0xa3, ..] => Some("webm"),
        _ => None,
    }
}

pub struct ZipLimits {
    pub entries: usize,
    pub file: u64,
    pub total: u64,
}
pub const THEME_ZIP: ZipLimits = ZipLimits { entries: 64, file: 200 << 20, total: 500 << 20 };

/// Reads a whole zip into memory only if every entry passes: count, sizes (as actually inflated,
/// not as declared), safe relative names, json or media by name *and* by content.
pub fn read_zip(path: &Path, limits: &ZipLimits) -> Result<Vec<(String, Vec<u8>)>, String> {
    let bad = |why: &str| format!("Gói này không an toàn hoặc bị hỏng ({why}). Hãy dùng gói khác.");
    let file = std::fs::File::open(path).map_err(|_| "Không mở được tệp gói. Hãy kiểm tra lại đường dẫn.".to_string())?;
    let mut zip = zip::ZipArchive::new(file).map_err(|_| bad("không phải tệp zip"))?;
    if zip.len() > limits.entries {
        return Err(bad("quá nhiều tệp"));
    }
    let (mut out, mut total) = (Vec::new(), 0u64);
    for i in 0..zip.len() {
        let entry = zip.by_index(i).map_err(|_| bad("không đọc được"))?;
        let name = entry.name().map_err(|_| bad("tên tệp lỗi"))?.to_string();
        if entry.is_dir() {
            if safe_join(Path::new(""), name.trim_end_matches('/')).is_none() {
                return Err(bad("đường dẫn lạ"));
            }
            continue;
        }
        if entry.is_symlink() || safe_join(Path::new(""), &name).is_none() {
            return Err(bad("đường dẫn lạ"));
        }
        let ext = extension(&name);
        if ext != "json" && !MEDIA_EXT.contains(&ext.as_str()) {
            return Err(bad("có tệp không phải ảnh, video hay json"));
        }
        let cap = limits.file.min(limits.total - total);
        let mut bytes = Vec::new();
        entry.take(cap + 1).read_to_end(&mut bytes).map_err(|_| bad("không giải nén được"))?;
        if bytes.len() as u64 > cap {
            return Err(bad("tệp quá lớn"));
        }
        total += bytes.len() as u64;
        let content_ok = match ext.as_str() {
            "json" => serde_json::from_slice::<serde_json::Value>(&bytes).is_ok(),
            _ => sniff(&bytes).is_some(),
        };
        if !content_ok {
            return Err(bad("nội dung không đúng loại tệp"));
        }
        out.push((name, bytes));
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn refuses_escapes() {
        let root = Path::new("/r");
        assert_eq!(safe_join(root, "a/b.png"), Some(PathBuf::from("/r/a/b.png")));
        for bad in [
            "", "..", "a/../b", "/etc/passwd", "a//b", "C:/x", "c:x", "\\\\host\\share", "//host/share", "a\\b", "a.png:ads",
            "CON", "nul.txt", "a/COM1.png", "lpt9", "COM¹", "a.", "a ", "a\0b", ".",
        ] {
            assert_eq!(safe_join(root, bad), None, "{bad:?}");
        }
        for fine in ["console.png", "com10.png", ".hidden", "Ảnh của tôi.jpg"] {
            assert!(safe_join(root, fine).is_some(), "{fine}");
        }
    }

    fn zip_of(dir: &Path, files: &[(&str, &[u8])]) -> PathBuf {
        let path = dir.join("t.zip");
        let mut w = zip::ZipWriter::new(std::fs::File::create(&path).unwrap());
        for (n, b) in files {
            w.start_file(*n, zip::write::SimpleFileOptions::default()).unwrap();
            w.write_all(b).unwrap();
        }
        w.finish().unwrap();
        path
    }

    #[test]
    fn zip_guard() {
        let dir = std::env::temp_dir().join(format!("mm-zip-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let png: &[u8] = b"\x89PNG\r\n\x1a\nxxxx";
        let small = ZipLimits { entries: 3, file: 64, total: 100 };
        let check = |files: &[(&str, &[u8])]| read_zip(&zip_of(&dir, files), &small);
        assert_eq!(check(&[("theme.json", b"{}"), ("media/a.png", png)]).unwrap().len(), 2);
        assert!(check(&[("../evil.png", png)]).is_err());
        assert!(check(&[("/abs.png", png)]).is_err());
        assert!(check(&[("a.exe", b"MZ")]).is_err());
        assert!(check(&[("a.png", b"MZ not a picture")]).is_err());
        assert!(check(&[("a.json", &[b' '; 65])]).is_err(), "per file");
        assert!(check(&[("a.json", &[b'1'; 60]), ("b.json", &[b'1'; 60])]).is_err(), "total");
        assert!(check(&[("1.json", b"1"), ("2.json", b"1"), ("3.json", b"1"), ("4.json", b"1")]).is_err(), "count");
        std::fs::remove_dir_all(dir).unwrap();
    }
}
