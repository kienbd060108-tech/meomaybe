//! Just enough HTTP/1.1 for a local test server: one request per connection, Range on files.
use std::fs::File;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom, Write};
use std::net::TcpStream;
use std::path::Path;
use std::time::Duration;

pub struct Request {
    pub method: String,
    pub path: String,
    headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl Request {
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.iter().find(|h| h.0 == name).map(|h| h.1.as_str())
    }
}

pub fn read(stream: &TcpStream) -> Option<Request> {
    stream.set_read_timeout(Some(Duration::from_secs(10))).ok()?;
    // The head is capped so a runaway client cannot grow it for ever.
    let mut reader = BufReader::new(stream.take(64 << 10));
    let mut line = String::new();
    reader.read_line(&mut line).ok()?;
    let mut parts = line.split_whitespace();
    let (method, path) = (parts.next()?.to_string(), parts.next()?.to_string());
    let mut headers = Vec::new();
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line).ok()? == 0 {
            return None;
        }
        let Some((k, v)) = line.trim_end().split_once(':') else {
            break;
        };
        headers.push((k.to_ascii_lowercase(), v.trim().to_string()));
    }
    let mut request = Request { method, path, headers, body: Vec::new() };
    let length: usize = request.header("content-length").and_then(|v| v.parse().ok()).unwrap_or(0);
    if length > 8 << 20 {
        return None;
    }
    reader.get_mut().set_limit(length as u64);
    request.body = vec![0; length];
    reader.read_exact(&mut request.body).ok()?;
    Some(request)
}

pub fn reply(mut stream: &TcpStream, status: &str, kind: &str, body: &[u8]) {
    let head = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {kind}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        body.len()
    );
    let _ = stream.write_all(head.as_bytes()).and_then(|()| stream.write_all(body));
}

pub fn mime(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript",
        "css" => "text/css",
        "json" => "application/json",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "glsl" | "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

/// `bytes=a-b`, `bytes=a-` or `bytes=-n` against a length; `None` cannot be satisfied.
fn range(value: &str, len: u64) -> Option<(u64, u64)> {
    let (a, b) = value.strip_prefix("bytes=")?.split(',').next()?.trim().split_once('-')?;
    let (start, end) = match (a.parse::<u64>().ok(), b.parse::<u64>().ok()) {
        (Some(s), e) => (s, e.unwrap_or(u64::MAX)),
        (None, Some(n)) => (len.saturating_sub(n), u64::MAX),
        _ => return None,
    };
    let end = end.min(len.checked_sub(1)?);
    (start <= end).then_some((start, end))
}

pub fn file(mut stream: &TcpStream, request: &Request, path: &Path) {
    let opened = File::open(path).and_then(|f| Ok((f.metadata()?.len(), f)));
    let Ok((len, mut f)) = opened else { return reply(stream, "404 Not Found", "text/plain", b"") };
    let (status, start, end, extra) = match request.header("range") {
        None => ("200 OK", 0, len, String::new()),
        Some(value) => match range(value, len) {
            Some((a, b)) => ("206 Partial Content", a, b + 1, format!("Content-Range: bytes {a}-{b}/{len}\r\n")),
            None => return reply(stream, "416 Range Not Satisfiable", "text/plain", b""),
        },
    };
    let head = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {}\r\nContent-Length: {}\r\n{extra}Accept-Ranges: bytes\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n",
        mime(path),
        end - start
    );
    if stream.write_all(head.as_bytes()).is_ok() && request.method != "HEAD" && f.seek(SeekFrom::Start(start)).is_ok() {
        // A browser closing a video early is normal.
        let _ = std::io::copy(&mut f.take(end - start), &mut stream);
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn ranges() {
        let r = |v| super::range(v, 10);
        assert_eq!((r("bytes=0-"), r("bytes=2-4"), r("bytes=-3"), r("bytes=5-99")), (Some((0, 9)), Some((2, 4)), Some((7, 9)), Some((5, 9))));
        assert_eq!((r("bytes=10-"), r("bytes=4-2"), r("x"), super::range("bytes=0-", 0)), (None, None, None, None));
    }
}
