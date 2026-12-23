//! Serves the core's files, the Windows wallpaper and the current album cover to our own pages on the `mm` protocol, with Range for video.
use mm_core::App;
use std::{fs::File, io::{Read, Seek, SeekFrom}, sync::Arc};
use tauri::http::{header, Request, Response, StatusCode};

const CHUNK: u64 = 4 << 20;

fn mime(path: &str) -> &'static str {
    match path.rsplit('.').next().unwrap_or("").to_ascii_lowercase().as_str() {
        "jpg" | "jpeg" => "image/jpeg", "png" => "image/png", "gif" => "image/gif", "webp" => "image/webp", "svg" => "image/svg+xml",
        "mp4" => "video/mp4", "webm" => "video/webm", "html" => "text/html; charset=utf-8", "js" | "mjs" => "text/javascript",
        "css" => "text/css", "json" => "application/json", "/system/wallpaper" => "image/jpeg", "woff2" => "font/woff2", "glsl" | "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

pub fn percent_decode(s: &str) -> String {
    let (b, mut out, mut i) = (s.as_bytes(), Vec::with_capacity(s.len()), 0);
    while i < b.len() {
        match (b[i], b.get(i + 1..i + 3).and_then(|h| std::str::from_utf8(h).ok()).and_then(|h| u8::from_str_radix(h, 16).ok())) {
            (b'%', Some(v)) => { out.push(v); i += 3 }
            (c, _) => { out.push(c); i += 1 }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// `bytes=a-b` against a file length; `None` when it cannot be satisfied.
fn range(h: &str, len: u64) -> Option<(u64, u64)> {
    let (a, b) = h.strip_prefix("bytes=")?.split(',').next()?.trim().split_once('-')?;
    let (start, end) = match (a.parse::<u64>().ok(), b.parse::<u64>().ok()) {
        (Some(s), e) => (s, e.unwrap_or(u64::MAX)),
        (None, Some(n)) => (len.saturating_sub(n), u64::MAX),
        _ => return None,
    };
    let end = end.min(len.checked_sub(1)?).min(start.saturating_add(CHUNK - 1));
    (start <= end).then_some((start, end))
}

pub fn serve(core: &App, cover: Option<Arc<Vec<u8>>>, req: &Request<Vec<u8>>) -> Response<Vec<u8>> {
    let fail = |s: StatusCode| Response::builder().status(s).body(Vec::new()).unwrap_or_default();
    let path = percent_decode(req.uri().path());
    if path == "/system/cover" {
        let Some(bytes) = cover else { return fail(StatusCode::NOT_FOUND) };
        return Response::builder().header(header::CONTENT_TYPE, if bytes.starts_with(b"\x89PNG") { "image/png" } else { "image/jpeg" })
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*").body(bytes.to_vec()).unwrap_or_default();
    }
    if let Some(target) = path.strip_prefix("/system/icon/") {
        let Some(png) = crate::os::icon_png(target) else { return fail(StatusCode::NOT_FOUND) };
        return Response::builder().header(header::CONTENT_TYPE, "image/png").header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(header::CACHE_CONTROL, if target.contains("RecycleBin") { "no-cache" } else { "max-age=86400" }).body(png).unwrap_or_default();
    }
    let file = if path == "/system/wallpaper" { crate::os::system_wallpaper() } else { core.resolve(&path) };
    let Some(file) = file else { return fail(StatusCode::NOT_FOUND) };
    let Ok(mut f) = File::open(&file) else { return fail(StatusCode::NOT_FOUND) };
    let Ok(len) = f.metadata().map(|m| m.len()) else { return fail(StatusCode::NOT_FOUND) };
    let base = Response::builder().header(header::CONTENT_TYPE, mime(&path))
        .header(header::ACCEPT_RANGES, "bytes").header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .header(header::CACHE_CONTROL, if path.starts_with("/data/") { "max-age=86400" } else { "no-cache" });
    let mut body = Vec::new();
    let done = match req.headers().get(header::RANGE).and_then(|h| h.to_str().ok()) {
        Some(h) => {
            let Some((a, b)) = range(h, len) else { return fail(StatusCode::RANGE_NOT_SATISFIABLE) };
            if f.seek(SeekFrom::Start(a)).is_err() || f.take(b - a + 1).read_to_end(&mut body).is_err() { return fail(StatusCode::INTERNAL_SERVER_ERROR) }
            base.status(StatusCode::PARTIAL_CONTENT).header(header::CONTENT_RANGE, format!("bytes {a}-{b}/{len}")).body(body)
        }
        None => { if f.read_to_end(&mut body).is_err() { return fail(StatusCode::INTERNAL_SERVER_ERROR) } base.body(body) }
    };
    done.unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ranges() {
        assert_eq!(range("bytes=0-", 10), Some((0, 9)));
        assert_eq!(range("bytes=2-4", 10), Some((2, 4)));
        assert_eq!(range("bytes=-3", 10), Some((7, 9)));
        assert_eq!(range("bytes=10-", 10), None);
        assert_eq!(range("bytes=0-", 0), None);
        assert_eq!(range("bytes=0-", 100 << 20), Some((0, CHUNK - 1)));
    }
    #[test]
    fn decodes() {
        assert_eq!(percent_decode("/user/%C4%91%E1%BA%B9p%20a.jpg"), "/user/đẹp a.jpg");
        assert_eq!(percent_decode("100%"), "100%");
    }
}
