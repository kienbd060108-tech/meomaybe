use mm_core::{App, Dirs, Host, Look, Prefs};
use parking_lot::Mutex;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};

#[derive(Default)]
struct Fake {
    events: Mutex<Vec<(String, Value)>>,
    natives: Mutex<Vec<String>>,
    fetched: Mutex<Vec<String>>,
    veto: Mutex<bool>,
    offline: Mutex<bool>,
}

fn png(rgb: [u8; 3]) -> Vec<u8> {
    let mut out = std::io::Cursor::new(Vec::new());
    image::RgbImage::from_pixel(64, 36, image::Rgb(rgb)).write_to(&mut out, image::ImageFormat::Png).unwrap();
    out.into_inner()
}

impl Host for Fake {
    fn emit(&self, event: &str, payload: Value) {
        self.events.lock().push((event.into(), payload));
    }
    fn look_changed(&self, _: &Look, _: &Look, _: &Prefs) {}
    fn native(&self, cmd: &str, _: Value) -> Result<Value, String> {
        self.natives.lock().push(cmd.into());
        match cmd {
            "apply_look" if *self.veto.lock() => Ok(json!({"veto": "Không đổi được thanh tác vụ."})),
            "apply_look" | "edit" => Err("unknown".into()),
            _ => Ok(Value::Null),
        }
    }
    fn fetch(&self, url: &str, _: &[(String, String)]) -> Result<Vec<u8>, String> {
        self.fetched.lock().push(url.into());
        if *self.offline.lock() {
            return Err("offline".into());
        }
        let body = if url.starts_with("https://api.open-meteo.com") {
            br#"{"utc_offset_seconds":25200,"current":{"time":"2026-12-23T14:00","temperature_2m":22,"weather_code":2,"is_day":1},"hourly":{"time":[]},"daily":{"time":[]}}"#.to_vec()
        } else if url.starts_with("https://lrclib.net/api/get") {
            br#"{"syncedLyrics":"[00:01.00]xin chao","plainLyrics":"xin chao"}"#.to_vec()
        } else if url.starts_with("https://api.deezer.com") {
            br#"{"data":[{"name":"Meo","picture_big":"https://cdn-images.dzcdn.net/a.jpg"}]}"#.to_vec()
        } else if url.starts_with("https://wallhaven.cc/api") {
            br#"{"data":[{"id":"zz9","purity":"sfw","path":"https://w.wallhaven.cc/full/zz9.png","thumbs":{"small":"https://th.wallhaven.cc/small/zz9.jpg"},"url":"u","dimension_x":1920,"dimension_y":1080}]}"#.to_vec()
        } else if url.ends_with("broken.png") {
            b"<html>".to_vec()
        } else {
            png([200, 80, 40])
        };
        Ok(body)
    }
    fn protect(&self, b: &[u8]) -> Result<Vec<u8>, String> {
        Ok(b.iter().map(|x| x ^ 0x5a).collect())
    }
    fn unprotect(&self, b: &[u8]) -> Result<Vec<u8>, String> {
        self.protect(b)
    }
    fn screen(&self) -> (u32, u32) {
        (1920, 1080)
    }
}

/// A throwaway folder with a small but complete `data`.
struct World {
    root: PathBuf,
    host: Arc<Fake>,
}

fn put(path: &Path, bytes: &[u8]) {
    std::fs::create_dir_all(path.parent().unwrap()).unwrap();
    std::fs::write(path, bytes).unwrap();
}

impl World {
    fn new(name: &str) -> World {
        let root = std::env::temp_dir().join(format!("mm-app-{}-{name}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let data = root.join("data");
        for (n, c) in [("one", [20, 30, 80]), ("two", [240, 230, 210])] {
            put(&data.join(format!("wallpapers/styles/{n}.png")), &png(c));
            put(&data.join(format!("wallpapers/thumbs/{n}.png")), &png(c));
        }
        let item = |n: &str, name: &str| json!({"id": n, "name": name, "style": "anime", "file": format!("styles/{n}.png"), "thumbFile": format!("thumbs/{n}.png")});
        put(&data.join("wallpapers/catalog.json"), json!({"items": [item("one", "Đêm Đà Lạt"), item("two", "Sáng")]}).to_string().as_bytes());
        let online = json!({"items": [{"id": "wh-online-a", "name": "Xa", "style": "dark", "thumbUrl": "https://th.wallhaven.cc/a.jpg",
            "downloadUrl": "https://w.wallhaven.cc/a.png", "resolution": "3840x2160", "palette": ["#101020", "#ff8800"]},
            {"id": "wh-online-b", "name": "Hong", "style": "dark", "thumbUrl": "https://th.wallhaven.cc/b.jpg", "downloadUrl": "https://w.wallhaven.cc/broken.png"}]});
        put(&data.join("wallpapers/curated-online-catalog.json"), online.to_string().as_bytes());
        let themes = json!([
            {"id": "noir", "name": "Noir", "look": {"wallpaper": {"item": "img:two"}, "taskbar": {"height": 52}}},
            {"id": "plain", "name": "Plain", "look": {"palette": {"mode": "fixed", "ground": "#000000", "ink": "#ffffff"}}}
        ]);
        put(&data.join("themes/a.json"), themes.to_string().as_bytes());
        put(&data.join("live/ink/pack.json"), br##"{"id":"ink","name":"Muc","style":"minimal-abstract","palette":["#000000"],"params":[{"id":"speed","label":"Toc do","min":0,"max":2,"value":1}]}"##);
        put(&data.join("live/ink/index.html"), b"<html>");
        let wh = json!([{"theme": {"id": "wh-dock", "name": "Dock", "look": {"taskbar": {"height": 60, "shape": "floating"}}}, "author": "x", "group": "Cộng đồng", "native": ["nền"], "unsupported": []}]);
        put(&data.join("windhawk.json"), wh.to_string().as_bytes());
        World { root, host: Arc::default() }
    }

    fn app(&self) -> App {
        let dirs = Dirs { data: self.root.join("data"), user: self.root.join("user"), cache: self.root.join("cache") };
        App::new(dirs, self.host.clone())
    }

    fn events(&self, name: &str) -> Vec<Value> {
        self.host.events.lock().iter().filter(|e| e.0 == name).map(|e| e.1.clone()).collect()
    }

    fn wait(&self, name: &str, ok: impl Fn(&Value) -> bool) -> Value {
        let start = Instant::now();
        loop {
            if let Some(v) = self.events(name).into_iter().find(&ok) {
                return v;
            }
            assert!(start.elapsed() < Duration::from_secs(10), "no {name} event: {:?}", self.events(name));
            std::thread::sleep(Duration::from_millis(10));
        }
    }
}

impl Drop for World {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.root);
    }
}

fn call(app: &App, cmd: &str, args: Value) -> Value {
    app.call(cmd, args).unwrap_or_else(|e| panic!("{cmd}: {e}"))
}

fn patch(app: &App, ptr: &str, value: Value) -> Value {
    call(app, "patch", json!({"ptr": ptr, "value": value}))
}

#[test]
fn first_run_patch_undo_and_restart() {
    let w = World::new("undo");
    let app = w.app();
    let s = call(&app, "state", json!({}));
    assert_eq!((&s["look"]["taskbar"]["enabled"], &s["look"]["widgets"]["enabled"]), (&json!(false), &json!(false)));
    assert_eq!(s["look"]["wallpaper"]["item"], "", "the first run leaves the desktop alone");
    assert_eq!(s["canUndo"], false);

    // Same tag within 800 ms is one step; another tag is another.
    for h in [50, 55, 999] {
        call(&app, "patch", json!({"ptr": "/look/taskbar/height", "value": h, "tag": "h"}));
    }
    let s = patch(&app, "/look/taskbar/radius", json!(3));
    assert_eq!(s["look"]["taskbar"]["height"], 96.0);
    patch(&app, "/prefs/welcomed", json!(true));
    let s = call(&app, "undo", json!({}));
    assert_eq!((&s["look"]["taskbar"]["radius"], &s["look"]["taskbar"]["height"]), (&json!(16.0), &json!(96.0)));
    let s = call(&app, "undo", json!({}));
    assert_eq!((&s["look"]["taskbar"]["height"], &s["canUndo"], &s["prefs"]["welcomed"]), (&json!(44.0), &json!(false), &json!(true)));
    let s = call(&app, "redo", json!({}));
    assert_eq!(s["look"]["taskbar"]["height"], 96.0);

    // Atomic: one bad item and nothing changes.
    let bad = app.call("patches", json!({"items": [{"ptr": "/look/taskbar/gap", "value": 9}, {"ptr": "/look/taskbar/edge", "value": "middle"}]}));
    assert!(bad.unwrap_err().contains("edge"));
    assert_eq!(app.look().taskbar.gap, 6.0);

    let ink = app.look().palette.ink;
    patch(&app, "/look/wallpaper/item", json!("img:two"));
    assert_ne!(app.look().palette.ink, ink, "palette follows the wallpaper");

    for _ in 0..90 {
        patch(&app, "/look/taskbar/gap", json!(1));
        patch(&app, "/look/taskbar/gap", json!(2));
    }
    let mut undone = 0;
    while call(&app, "undo", json!({}))["canUndo"] == true {
        undone += 1;
    }
    assert_eq!(undone + 1, 80);
    let s = call(&app, "reset", json!({"section": "all"}));
    assert_eq!(s["look"]["wallpaper"]["item"], "", "the first run leaves the desktop alone");

    patch(&app, "/look/taskbar/height", json!(61));
    drop(app);
    let app = w.app();
    assert_eq!(app.look().taskbar.height, 61.0);
    assert!(app.prefs().welcomed);
}

#[test]
fn backups_corruption_and_newer_versions() {
    let w = World::new("store");
    let user = w.root.join("user");
    let app = w.app();
    patch(&app, "/look/taskbar/height", json!(70));
    let export = w.root.join("out.json");
    call(&app, "config_export", json!({"path": export}));
    patch(&app, "/look/taskbar/height", json!(71));
    let s = call(&app, "config_import", json!({"path": export}));
    assert_eq!(s["look"]["taskbar"]["height"], 70.0);
    let backups = call(&app, "backups", json!({}));
    assert!(!backups.as_array().unwrap().is_empty());
    let name = backups[0]["name"].clone();
    let s = call(&app, "backup_restore", json!({"name": name}));
    assert_eq!(s["look"]["taskbar"]["height"], 71.0, "the copy made just before the import");
    assert!(app.call("backup_restore", json!({"name": "../config.json"})).is_err());
    for _ in 0..14 {
        call(&app, "config_import", json!({"path": export}));
    }
    assert_eq!(call(&app, "backups", json!({})).as_array().unwrap().len(), 10);
    drop(app);

    std::fs::write(user.join("config.json"), b"{ half").unwrap();
    let app = w.app();
    assert!(app.look().taskbar.height >= 70.0, "restored from a backup");
    call(&app, "state", json!({}));
    assert!(w.events("toast")[0]["text"].as_str().unwrap().contains("sao lưu"));
    drop(app);

    let newer = br#"{"version": 99, "look": {"taskbar": {"height": 80}}, "future": true}"#;
    std::fs::write(user.join("config.json"), newer).unwrap();
    let app = w.app();
    assert_eq!(app.look().taskbar.height, 80.0);
    patch(&app, "/look/taskbar/height", json!(30));
    drop(app);
    assert_eq!(std::fs::read(user.join("config.json")).unwrap(), newer);
}

#[test]
fn themes_and_windhawk() {
    let w = World::new("themes");
    let app = w.app();
    patch(&app, "/look/trail/kind", json!("bubbles"));
    let s = call(&app, "theme_apply", json!({"id": "noir"}));
    assert_eq!((&s["theme"], &s["look"]["taskbar"]["enabled"], &s["look"]["taskbar"]["height"]), (&json!("noir"), &json!(true), &json!(52.0)));
    assert_eq!(s["look"]["trail"]["kind"], "", "nothing of the old look leaks");
    assert!(!app.look().palette.dark, "palette taken from the theme's light wallpaper");

    *w.host.veto.lock() = true;
    let before = app.look();
    assert!(app.call("theme_apply", json!({"id": "plain"})).is_err());
    assert_eq!(app.look(), before);
    *w.host.veto.lock() = false;

    patch(&app, "/prefs/keepPalette", json!(true));
    call(&app, "theme_apply", json!({"id": "plain"}));
    assert_eq!(app.look().palette, before.palette);

    // Save with a user picture inside, export, delete, import.
    let source = w.root.join("mine.png");
    put(&source, &png([1, 2, 3]));
    let added = call(&app, "library_add", json!({"paths": [source]}));
    let id = added["items"][0]["id"].clone();
    patch(&app, "/look/wallpaper/item", id.clone());
    let saved = call(&app, "theme_save", json!({"name": "Của tôi"}));
    let tid = saved["id"].as_str().unwrap().to_string();
    call(&app, "theme_rename", json!({"id": tid, "name": " Phòng tối "}));
    assert!(call(&app, "themes", json!({})).as_array().unwrap().iter().any(|t| t["id"] == tid.as_str() && t["name"] == "Phòng tối"));
    assert!(app.call("theme_rename", json!({"id": "noir", "name": "x"})).is_err());
    let zip = w.root.join("t.meomaybe");
    call(&app, "theme_export", json!({"id": tid, "path": zip}));
    call(&app, "theme_delete", json!({"id": tid}));
    assert!(app.call("theme_delete", json!({"id": "noir"})).is_err());
    call(&app, "library_remove", json!({"id": id}));
    let imported = call(&app, "theme_import", json!({"path": zip}));
    assert_eq!(imported["look"]["wallpaper"]["item"], id);
    assert_eq!(call(&app, "item", json!({"id": id}))["name"], "mine");
    assert_eq!(call(&app, "themes", json!({})).as_array().unwrap().len(), 3);

    let wh = call(&app, "windhawk", json!({}));
    assert_eq!((&wh["installed"], wh["themes"].as_array().unwrap().len()), (&json!(false), 1));
    let s = call(&app, "windhawk_apply", json!({"id": "wh-dock"}));
    assert_eq!((&s["look"]["taskbar"]["height"], &s["look"]["wallpaper"]["item"]), (&json!(60.0), &id));
    let text = r#"{"theme":"Dock","controlStyles":[{"target":"Rectangle#BackgroundFill","styles":["Fill=Transparent","Wat=1"]}]}"#;
    patch(&app, "/look/taskbar/height", json!(40));
    let r = call(&app, "windhawk_import", json!({"json": text}));
    assert_eq!((&r["state"]["look"]["taskbar"]["height"], r["ignored"].as_array().unwrap().len()), (&json!(60.0), 1));
    assert_eq!(call(&app, "windhawk_export", json!({}))["controlStyles[0].styles[0]"], "Fill=Transparent");
    assert!(app.call("windhawk_import", json!({"json": "{}"})).is_err());

    let s = call(&app, "restore", json!({}));
    assert_eq!((&s["look"]["taskbar"]["enabled"], &s["look"]["wallpaper"]["item"]), (&json!(false), &json!("")));
    assert!(w.host.natives.lock().contains(&"restore".to_string()));
}

#[test]
fn what_was_switched_off_stays_off_in_the_next_set() {
    let w = World::new("light");
    let app = w.app();
    let set = |name: &str| {
        patch(&app, "/look/aura", json!({"enabled": true, "shape": "flame", "colors": ["#F00", "x", "#00ff00"], "width": 9999, "scope": "everywhere"}));
        patch(&app, "/look/start/enabled", json!(true));
        call(&app, "theme_save", json!({"name": name}))["id"].as_str().unwrap().to_string()
    };
    let (a, b) = (set("A"), set("B"));
    let l = app.look().aura;
    assert_eq!((l.colors, l.width), (vec!["#ff0000".to_string(), "#00ff00".into()], 200.0));
    call(&app, "theme_apply", json!({"id": a}));
    patch(&app, "/look/aura/scope", json!("desktop"));
    patch(&app, "/look/start/enabled", json!(false));
    let s = call(&app, "theme_apply", json!({"id": b}));
    assert_eq!((&s["look"]["aura"]["scope"], &s["look"]["aura"]["enabled"], &s["look"]["start"]["enabled"]), (&json!("desktop"), &json!(true), &json!(false)));
    // From a set without them, the next one brings its own.
    call(&app, "theme_apply", json!({"id": "plain"}));
    let s = call(&app, "theme_apply", json!({"id": a}));
    assert_eq!((&s["look"]["aura"]["enabled"], &s["look"]["start"]["enabled"]), (&json!(true), &json!(true)));
    let s = call(&app, "restore", json!({}));
    assert_eq!((&s["look"]["aura"]["enabled"], &s["look"]["start"]["enabled"]), (&json!(false), &json!(false)));
}

#[test]
fn library_search_files_and_guards() {
    let w = World::new("library");
    let app = w.app();
    let lib = |args: Value| call(&app, "library", args);
    assert_eq!(lib(json!({}))["total"], 5);
    let live = lib(json!({"kind": "live"}))["items"][0].clone();
    assert_eq!((&live["id"], &live["src"]), (&json!("live:ink"), &json!("/data/live/ink/index.html")));
    assert_eq!((&live["knobs"][0]["key"], &live["knobs"][0]["default"]), (&json!("speed"), &json!(1)));
    assert_eq!(lib(json!({"q": "da lat"}))["items"][0]["id"], "img:one");
    assert_eq!(lib(json!({"style": "dark"}))["total"], 2);
    assert_eq!(lib(json!({"offset": 1, "limit": 2}))["items"].as_array().unwrap().len(), 2);
    patch(&app, "/prefs/favourites", json!(["web:wh-online-a"]));
    assert_eq!(lib(json!({"style": "favourites"}))["items"][0]["w"], 3840);

    let legacy = w.root.join("old/backgrounds");
    put(&legacy.join("cũ.png"), &png([9, 9, 9]));
    assert_eq!(app.import_legacy(&legacy), 1);
    let old = lib(json!({"q": "cu", "style": "user"}))["items"][0].clone();
    assert_eq!(old["id"], "file:cũ.png");
    assert!(app.resolve(old["thumb"].as_str().unwrap()).unwrap().starts_with(w.root.join("user/thumbs")));
    assert_eq!(std::fs::read_dir(&legacy).unwrap().count(), 1, "the old folder is only read");
    call(&app, "library_remove", json!({"id": old["id"]}));
    assert_eq!(app.import_legacy(&legacy), 0, "a removed picture stays removed");

    let fake = w.root.join("virus.png");
    put(&fake, b"MZ\x90\x00");
    assert!(app.call("library_add", json!({"paths": [fake]})).unwrap_err().contains("virus.png"));
    assert!(app.call("library_add", json!({"paths": [w.root.join("x.exe")]})).is_err());

    app.flush();
    assert!(app.resolve("/data/wallpapers/thumbs/one.png").is_some());
    for bad in [
        "/user/config.json", "/user/library/..%2Fconfig.json", "/data/..%2Fuser/config.json", "/data/%2e%2e/user/config.json",
        "/cache/online/full/../../x", "/cache/weather.json", "/cache/online/index.json", "/etc/passwd", "/user/thumbs/..%2F..%2Fconfig.json.jpg",
    ] {
        assert_eq!(app.resolve(bad), None, "{bad}");
    }

    let focus = call(&app, "focus_map", json!({"item": "img:one"}));
    assert_eq!((focus["grid"].as_array().unwrap().len(), focus["quiet"].as_array().unwrap().len()), (9, 9));
    assert_eq!(call(&app, "palette", json!({"item": "web:wh-online-a"}))["dark"], true);
}

#[test]
fn online_download_on_use_and_secrets() {
    let w = World::new("online");
    let app = w.app();
    assert_eq!(call(&app, "item", json!({"id": "web:wh-online-a"}))["src"], "");
    patch(&app, "/look/wallpaper/item", json!("web:wh-online-a"));
    w.wait("download", |d| d["done"] == 1);
    let item = call(&app, "online_get", json!({"item": {"id": "web:wh-online-a"}}));
    assert_eq!(item["src"], "/cache/online/full/wh-online-a.png");
    assert!(app.resolve(item["src"].as_str().unwrap()).is_some());
    assert!(app.resolve(item["thumb"].as_str().unwrap()).is_some(), "thumbnail fetched on demand");
    assert_eq!(w.host.fetched.lock().iter().filter(|u| u.ends_with("/a.png")).count(), 1);
    assert!(app.call("online_get", json!({"item": "web:wh-online-b"})).is_err(), "not a picture");

    assert!(app.call("online_search", json!({"provider": "pexels", "q": "x"})).unwrap_err().contains("khóa"));
    call(&app, "secret_set", json!({"provider": "pexels", "key": "SECRET"}));
    assert_eq!(call(&app, "secret_has", json!({"provider": "pexels"})), true);
    assert!(!std::fs::read_to_string(w.root.join("user/secrets.json")).unwrap().contains("SECRET"));

    let found = call(&app, "online_search", json!({"provider": "wallhaven", "q": "x", "page": 1}));
    assert_eq!(found["items"][0]["id"], "web:wallhaven-zz9");
    drop(app);
    assert_eq!(call(&w.app(), "item", json!({"id": "web:wallhaven-zz9"}))["w"], 1920, "search results survive a restart");
}

#[test]
fn weather_media_lyrics_and_playlist() {
    let w = World::new("feeds");
    let app = w.app();
    app.tick();
    assert!(w.events("weather").is_empty() && w.host.fetched.lock().is_empty(), "no network nobody asked for");
    call(&app, "weather", json!({}));
    let v = w.wait("weather", |_| true);
    assert_eq!((&v["city"], &v["text"], &v["stale"]), (&json!("Hà Nội"), &json!("Mây rải rác"), &json!(false)));

    app.media(json!({"active": true, "artist": "Meo", "title": "Bai", "album": "", "durationMs": 1000}));
    w.wait("lyrics", |l| l["synced"][0]["text"] == "xin chao");
    w.wait("media", |m| m["artistImage"].as_str().is_some_and(|s| s.starts_with("/cache/online/artist/")));
    assert_eq!(call(&app, "feeds", json!({}))["lyrics"]["plain"], "xin chao");

    let parts = json!({"morning": "img:two", "noon": "img:two", "evening": "img:two", "night": "img:two"});
    patch(&app, "/prefs/playlist/dayparts", parts);
    patch(&app, "/prefs/playlist/mode", json!("daypart"));
    app.tick();
    assert_eq!(app.look().wallpaper.item, "img:two");
    assert_eq!(call(&app, "state", json!({}))["canUndo"], false, "scheduled changes are not undo steps");

    assert_eq!(call(&app, "lunar", json!({"date": "2026-02-17"}))["yearName"], "Bính Ngọ");
    assert_eq!(call(&app, "widget_kinds", json!({})).as_array().unwrap().len(), 30);
    assert!(app.call("nope", json!({})).is_err());
}

#[test]
fn shipped_data_is_indexed() {
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../data");
    let w = World::new("real");
    let app = App::new(Dirs { data, user: w.root.join("user"), cache: w.root.join("cache") }, w.host.clone());
    let count = |args: Value| call(&app, "library", args)["total"].as_u64().unwrap();
    assert_eq!(count(json!({"kind": "video"})), 10);
    assert!(count(json!({})) >= 240 + 10 + 950 + 16);
    assert!(call(&app, "palette", json!({"item": "web:gh-anime-055"}))["ground"].is_string(), "a shipped thumb is enough for colours");
    let themes = call(&app, "themes", json!({}));
    println!("themes {}", themes.as_array().unwrap().len());
    let wh = call(&app, "windhawk", json!({}))["themes"].clone();
    assert!(wh.as_array().unwrap().len() >= 44);
    for t in wh.as_array().unwrap() {
        call(&app, "windhawk_apply", json!({"id": t["theme"]["id"]}));
        assert!(app.look().taskbar.enabled);
    }
}
