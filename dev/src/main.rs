//! `mm-dev`: the real core behind HTTP, so the UI can be run and photographed in an ordinary browser.
//! `MM_PORT` (7700), `MM_USER` (a fresh temp folder), `MM_DATA`, `MM_UI`, and `--demo` for made-up feeds.
mod demo;
mod http;
mod stats;

use mm_core::{App, Dirs, Host, Look, Prefs};
use parking_lot::Mutex;
use serde_json::{json, Value};
use std::io::Write;
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{channel, RecvTimeoutError, Sender};
use std::sync::Arc;
use std::time::Duration;

#[derive(Default)]
struct DevHost {
    demo: bool,
    listeners: Mutex<Vec<Sender<String>>>,
}

fn message(event: &str, payload: &Value) -> String {
    format!("data: {}\n\n", json!({"event": event, "payload": payload}))
}

impl Host for DevHost {
    fn emit(&self, event: &str, payload: Value) {
        let text = message(event, &payload);
        self.listeners.lock().retain(|l| l.send(text.clone()).is_ok());
    }

    fn look_changed(&self, _: &Look, _: &Look, _: &Prefs) {}

    fn native(&self, cmd: &str, args: Value) -> Result<Value, String> {
        match cmd {
            "edit" => {
                self.emit("edit", json!({"on": args["on"]}));
                Ok(Value::Null)
            }
            "windhawk" => Ok(json!({"installed": false, "theme": null})),
            "glass_windows" if self.demo => Ok(json!([
                {"exe": "chrome.exe", "title": "Trình duyệt (demo)", "demo": true},
                {"exe": "Code.exe", "title": "Trình soạn mã (demo)", "demo": true},
                {"exe": "League of Legends.exe", "title": "Trò chơi (demo)", "demo": true},
            ])),
            "glass_windows" => Ok(json!([])),
            "apply_look" | "hide" | "restore" | "quit" => Ok(Value::Null),
            _ => Err("Việc này chỉ làm được trên Windows.".into()),
        }
    }

    fn fetch(&self, url: &str, headers: &[(String, String)]) -> Result<Vec<u8>, String> {
        if self.demo {
            return demo::fetch(url);
        }
        let agent: ureq::Agent = ureq::Agent::config_builder()
            .timeout_global(Some(Duration::from_secs(30)))
            .https_only(true)
            .user_agent("meomaybe/7")
            .build()
            .into();
        let mut request = agent.get(url);
        for (k, v) in headers {
            request = request.header(k, v);
        }
        let mut response = request.call().map_err(|e| format!("Không kết nối được: {e}"))?;
        response.body_mut().with_config().limit(64 << 20).read_to_vec().map_err(|e| format!("Không tải được: {e}"))
    }

    // A test server has no DPAPI; the product host does the real sealing.
    fn protect(&self, bytes: &[u8]) -> Result<Vec<u8>, String> {
        Ok(bytes.to_vec())
    }
    fn unprotect(&self, bytes: &[u8]) -> Result<Vec<u8>, String> {
        Ok(bytes.to_vec())
    }
    fn screen(&self) -> (u32, u32) {
        (1920, 1080)
    }
}

struct Server {
    app: App,
    host: Arc<DevHost>,
    ui: PathBuf,
    port: u16,
}

impl Server {
    /// Refuses other host names, so a web page cannot reach this by pointing its own DNS at 127.0.0.1.
    fn local(&self, request: &http::Request) -> bool {
        request.header("host").is_some_and(|h| h == format!("127.0.0.1:{}", self.port) || h == format!("localhost:{}", self.port))
    }

    fn handle(&self, stream: TcpStream) {
        let Some(request) = http::read(&stream) else { return };
        if !self.local(&request) {
            return http::reply(&stream, "403 Forbidden", "text/plain", b"");
        }
        let path = request.path.split('?').next().unwrap_or("/");
        match (request.method.as_str(), path) {
            ("POST", "/call") => self.call(&stream, &request),
            ("GET", "/events") => self.events(stream),
            ("GET" | "HEAD", p) if ["/data/", "/user/", "/cache/"].iter().any(|r| p.starts_with(r)) => match self.app.resolve(p) {
                Some(file) => http::file(&stream, &request, &file),
                None => http::reply(&stream, "404 Not Found", "text/plain", b""),
            },
            ("GET" | "HEAD", p) => match self.page(p) {
                Some(file) => http::file(&stream, &request, &file),
                None => http::reply(&stream, "404 Not Found", "text/plain; charset=utf-8", "Không có trang này. Đã build ui chưa?".as_bytes()),
            },
            _ => http::reply(&stream, "405 Method Not Allowed", "text/plain", b""),
        }
    }

    fn page(&self, path: &str) -> Option<PathBuf> {
        let file = match path.trim_start_matches('/') {
            "" => ["index.html", "hud.html"].iter().map(|f| self.ui.join(f)).find(|f| f.is_file())?,
            rel => mm_core::safe_join(&self.ui, rel)?,
        };
        file.is_file().then_some(file)
    }

    fn call(&self, stream: &TcpStream, request: &http::Request) {
        let json_type = request.header("content-type").is_some_and(|t| t.starts_with("application/json"));
        let body: Option<Value> = serde_json::from_slice(&request.body).ok().filter(|_| json_type);
        let Some(cmd) = body.as_ref().and_then(|b| b["cmd"].as_str()) else {
            return http::reply(stream, "400 Bad Request", "application/json", br#"{"error":"Yeu cau khong hop le"}"#);
        };
        let args = body.as_ref().map(|b| b["args"].clone()).unwrap_or_default();
        let result = match cmd {
            // What the Tauri shell answers itself.
            "window" | "scene_ready" => Ok(Value::Null),
            "pick_files" => Ok(json!([])),
            "pick_save" | "pick_image" => Ok(Value::Null),
            _ => self.app.call(cmd, if args.is_null() { json!({}) } else { args }),
        };
        match result {
            Ok(v) => http::reply(stream, "200 OK", "application/json", v.to_string().as_bytes()),
            Err(e) => http::reply(stream, "400 Bad Request", "application/json", json!({"error": e}).to_string().as_bytes()),
        }
        if cmd == "quit" {
            std::process::exit(0);
        }
    }

    fn events(&self, mut stream: TcpStream) {
        let (tx, rx) = channel();
        self.host.listeners.lock().push(tx);
        let mut hello = String::from("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\n\r\n: hi\n\n");
        // A page that joins late still gets the last music and weather.
        if let Ok(Value::Object(feeds)) = self.app.call("feeds", json!({})) {
            hello.extend(feeds.iter().filter(|f| !f.1.is_null()).map(|(k, v)| message(k, v)));
        }
        if self.host.demo {
            hello.push_str(&message("peripherals", &demo::peripherals()));
        }
        if stream.write_all(hello.as_bytes()).is_err() {
            return;
        }
        loop {
            let text = match rx.recv_timeout(Duration::from_secs(15)) {
                Ok(t) => t,
                Err(RecvTimeoutError::Timeout) => ": ping\n\n".into(),
                Err(RecvTimeoutError::Disconnected) => break,
            };
            if stream.write_all(text.as_bytes()).is_err() {
                break;
            }
        }
    }
}

fn feeds(server: Arc<Server>) {
    if server.host.demo {
        let host = server.host.clone();
        std::thread::spawn(move || loop {
            std::thread::sleep(Duration::from_millis(33));
            if !host.listeners.lock().is_empty() {
                host.emit("audio", demo::audio());
            }
        });
        // Asked for up front: the demo is for photographing every face.
        let _ = server.app.call("weather", json!({}));
    }
    std::thread::spawn(move || {
        let started = mm_started();
        let mut proc = stats::Proc::default();
        for second in 0u64.. {
            server.app.tick();
            let host = &server.host;
            if host.demo {
                if second % (demo::TRACK_MS / 4000) == 0 {
                    server.app.media(demo::media(started));
                }
                if second % 5 == 0 {
                    host.emit("peripherals", demo::peripherals());
                }
                host.emit("stats", demo::stats());
            } else {
                if second == 0 {
                    server.app.media(Value::Null);
                }
                host.emit("stats", proc.sample());
            }
            std::thread::sleep(Duration::from_secs(1));
        }
    });
}

fn mm_started() -> u64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

fn dir(var: &str, default: impl FnOnce() -> PathBuf) -> PathBuf {
    std::env::var_os(var).map(PathBuf::from).unwrap_or_else(default)
}

fn main() -> std::io::Result<()> {
    let demo = std::env::args().any(|a| a == "--demo");
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("..");
    let user = dir("MM_USER", || std::env::temp_dir().join(format!("mm-dev-{}-{}", std::process::id(), mm_started())));
    std::fs::create_dir_all(&user)?;
    let dirs = Dirs { data: dir("MM_DATA", || root.join("data")), cache: dir("MM_CACHE", || user.join("cache")), user: user.clone() };
    let port: u16 = std::env::var("MM_PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(7700);
    let listener = TcpListener::bind(("127.0.0.1", port))?;
    let port = listener.local_addr()?.port();
    let host = Arc::new(DevHost { demo, ..Default::default() });
    let server = Arc::new(Server { app: App::new(dirs, host.clone()), host, ui: dir("MM_UI", || root.join("ui/dist")), port });
    // Whoever started us may stop reading after the first line: printing must not take the server down.
    let mut out = std::io::stdout();
    let _ = writeln!(out, "mm-dev http://127.0.0.1:{port}  user {}", user.display());
    if demo {
        let _ = writeln!(out, "CHẾ ĐỘ DEMO: nhạc, lời, thời tiết, thông số máy, sóng âm và thiết bị đều là số liệu giả.");
    }
    let _ = out.flush();
    feeds(server.clone());
    for stream in listener.incoming().flatten() {
        let server = server.clone();
        std::thread::spawn(move || server.handle(stream));
    }
    Ok(())
}
