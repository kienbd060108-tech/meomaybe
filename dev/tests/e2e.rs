//! Starts the real server, drives it over HTTP, restarts it and looks at what survived.
use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpStream;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::time::Duration;

struct Server {
    child: Child,
    port: u16,
}

impl Server {
    fn start(user: &Path, demo: bool) -> Server {
        let mut command = Command::new(env!("CARGO_BIN_EXE_mm-dev"));
        command.env("MM_PORT", "0").env("MM_USER", user).env_remove("MM_DATA").stdout(Stdio::piped());
        if demo {
            command.arg("--demo");
        }
        let mut child = command.spawn().unwrap();
        let mut first = String::new();
        BufReader::new(child.stdout.take().unwrap()).read_line(&mut first).unwrap();
        let port = first.split("127.0.0.1:").nth(1).and_then(|s| s.split_whitespace().next()).unwrap().parse().unwrap();
        Server { child, port }
    }

    fn send(&self, request: &str) -> (String, Vec<u8>) {
        let mut s = TcpStream::connect(("127.0.0.1", self.port)).unwrap();
        s.set_read_timeout(Some(Duration::from_secs(20))).unwrap();
        s.write_all(request.as_bytes()).unwrap();
        let mut all = Vec::new();
        s.read_to_end(&mut all).unwrap();
        let split = all.windows(4).position(|w| w == b"\r\n\r\n").unwrap();
        (String::from_utf8_lossy(&all[..split]).into_owned(), all[split + 4..].to_vec())
    }

    fn get(&self, path: &str, extra: &str) -> (String, Vec<u8>) {
        self.send(&format!("GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{}\r\n{extra}\r\n", self.port))
    }

    fn call(&self, cmd: &str, args: Value) -> Value {
        let body = json!({"cmd": cmd, "args": args}).to_string();
        let (head, reply) = self.send(&format!(
            "POST /call HTTP/1.1\r\nHost: localhost:{}\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{body}",
            self.port,
            body.len()
        ));
        assert!(head.starts_with("HTTP/1.1 200"), "{cmd}: {head} {}", String::from_utf8_lossy(&reply));
        serde_json::from_slice(&reply).unwrap()
    }

    /// Reads the event stream until `wanted` shows up.
    fn event(&self, wanted: &str) -> Value {
        let mut s = TcpStream::connect(("127.0.0.1", self.port)).unwrap();
        s.set_read_timeout(Some(Duration::from_secs(20))).unwrap();
        write!(s, "GET /events HTTP/1.1\r\nHost: 127.0.0.1:{}\r\n\r\n", self.port).unwrap();
        for line in BufReader::new(s).lines() {
            if let Some(data) = line.unwrap().strip_prefix("data: ") {
                let v: Value = serde_json::from_str(data).unwrap();
                if v["event"] == wanted {
                    return v["payload"].clone();
                }
            }
        }
        panic!("stream ended without {wanted}");
    }

    fn quit(mut self) {
        self.call("quit", json!({}));
        assert!(self.child.wait().unwrap().success());
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[test]
fn patch_undo_theme_restart() {
    let user = std::env::temp_dir().join(format!("mm-e2e-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&user);
    // A theme of the user's own, so the test does not depend on which ones ship.
    std::fs::create_dir_all(user.join("themes")).unwrap();
    let theme = json!({"id": "user-test", "name": "Thử", "look": {"taskbar": {"height": 52, "shape": "islands"}}});
    std::fs::write(user.join("themes/user-test.json"), theme.to_string()).unwrap();

    let server = Server::start(&user, false);
    let first = server.call("state", json!({}));
    server.call("patch", json!({"ptr": "/look/taskbar/height", "value": 60}));
    let undone = server.call("undo", json!({}));
    assert_eq!(undone["look"]["taskbar"], first["look"]["taskbar"]);
    server.call("theme_apply", json!({"id": "user-test"}));
    server.call("patch", json!({"ptr": "/prefs/welcomed", "value": true}));
    server.quit();

    let server = Server::start(&user, false);
    let state = server.call("state", json!({}));
    assert_eq!((&state["theme"], &state["look"]["taskbar"]["height"], &state["look"]["taskbar"]["shape"]), (&json!("user-test"), &json!(52.0), &json!("islands")));
    assert_eq!((&state["look"]["taskbar"]["enabled"], &state["prefs"]["welcomed"]), (&json!(true), &json!(true)));
    assert!(server.event("stats")["gpu"].is_null());

    // Files: ranges, and nothing outside what pages may see.
    let (head, body) = server.get("/data/loops/loop-anime.mp4", "Range: bytes=4-7\r\n");
    assert!(head.starts_with("HTTP/1.1 206") && head.contains("Content-Range: bytes 4-7/"), "{head}");
    assert_eq!(body, b"ftyp");
    for path in ["/user/config.json", "/data/..%2Fdocs/CONTRACT.md", "/../Cargo.toml"] {
        assert!(server.get(path, "").0.starts_with("HTTP/1.1 404"), "{path}");
    }
    assert!(server.send("GET /events HTTP/1.1\r\nHost: evil.example\r\n\r\n").0.starts_with("HTTP/1.1 403"));
    let form = format!("POST /call HTTP/1.1\r\nHost: 127.0.0.1:{}\r\nContent-Type: text/plain\r\nContent-Length: 15\r\n\r\n{{\"cmd\":\"reset\"}}", server.port);
    assert!(server.send(&form).0.starts_with("HTTP/1.1 400"), "a cross-site form post is refused");
    drop(server);

    let demo = Server::start(&user, true);
    assert_eq!(demo.event("audio")["bins"].as_array().unwrap().len(), 48);
    let lyrics = demo.event("lyrics");
    assert_eq!(lyrics["synced"].as_array().unwrap().len(), 12);
    assert_eq!(demo.event("weather")["text"], "Mây rải rác");
    drop(demo);
    std::fs::remove_dir_all(user).unwrap();
}
