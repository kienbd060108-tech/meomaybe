//! Tauri side: windows, tray, hotkeys, and the `Host` the core talks to.
use crate::{files, link::Link, os};
use mm_core::{model::{Look, Prefs}, App, Dirs, Host};
use parking_lot::Mutex;
use serde_json::{json, Value};
use std::{path::PathBuf, sync::{atomic::{AtomicU32, Ordering}, Arc, OnceLock}, time::Duration};
use tauri::{menu::{Menu, MenuItem, PredefinedMenuItem, Submenu}, tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, DragDropEvent, Emitter, Manager, RunEvent, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const HUD: &str = "hud";
const EDIT: &str = "edit";
/// A hidden HUD keeps its page this long, so reopening is instant; after that its memory is given back.
const HUD_KEEP: Duration = Duration::from_secs(60);

struct Shell {
    ui: AppHandle,
    link: Arc<Link>,
    core: OnceLock<Arc<App>>,
    hud_hidden: AtomicU32,
    last: Mutex<Option<(Look, Prefs)>>,
    cover: Mutex<Option<Arc<Vec<u8>>>>,
    /// Messages nobody could see yet; shown when the control window opens.
    unsaid: Mutex<Vec<Value>>,
    /// The last `pause` event, for pages that load later.
    paused: Mutex<Value>,
    /// Which monitor each scene window was made for.
    placed: Mutex<Vec<String>>,
    #[cfg(windows)]
    watches: Mutex<Vec<Box<dyn std::any::Any + Send>>>,
}

type Sh = Arc<Shell>;

impl Shell {
    fn core(&self) -> &Arc<App> { self.core.get().expect("core is set before any window or timer exists") }

    fn toast(&self, text: &str, kind: &str) {
        let t = json!({"text": text, "kind": kind});
        if self.ui.get_webview_window(HUD).is_some_and(|w| w.is_visible().unwrap_or(false)) { let _ = self.ui.emit("toast", t); return }
        let mut unsaid = self.unsaid.lock();
        if !unsaid.contains(&t) && unsaid.len() < 3 { unsaid.push(t) }
    }

    /// Send the guard what differs from what it already has. After a restart it has nothing.
    fn push(&self, look: &Look, prefs: &Prefs) {
        let old = self.last.lock().replace((look.clone(), prefs.clone()));
        let (ol, op) = match &old { Some((l, p)) => (Some(l), Some(p)), None => (None, None) };
        if ol.map(|l| &l.palette) != Some(&look.palette) { self.link.tell("palette", json!(look.palette)) }
        if ol.map(|l| &l.taskbar) != Some(&look.taskbar) { self.link.tell("taskbar", json!(look.taskbar)) }
        if ol.map(|l| &l.chibi) != Some(&look.chibi) { self.link.tell("chibi", json!(look.chibi)) }
        if ol.map(|l| &l.trail) != Some(&look.trail) { self.link.tell("trail", json!(look.trail)) }
        if ol.map(|l| &l.glass) != Some(&look.glass) || op.map(|p| &p.glass) != Some(&prefs.glass) {
            self.link.tell("glass", json!({"look": look.glass, "rules": prefs.glass}));
        }
        let listens = |l: &Look| (l.widgets.enabled && l.widgets.layers.iter().any(|w| !w.hidden && (w.kind == "visualizer" || w.effect == "audio-pulse")))
            || l.wallpaper.item.starts_with("live:");
        if ol.map(listens) != Some(listens(look)) { self.link.tell("audio", json!({"on": listens(look)})) }
        if op.map(|p| p.autostart) != Some(prefs.autostart) {
            if let Err(e) = os::set_autostart(prefs.autostart) { self.toast(&e, "error") }
        }
        if op.map(|p| (&p.hotkey, &p.edit_hotkey)) != Some((&prefs.hotkey, &prefs.edit_hotkey)) { self.hotkeys(prefs) }
    }

    fn hotkeys(&self, prefs: &Prefs) {
        let keys = self.ui.global_shortcut();
        let _ = keys.unregister_all();
        for (key, edit) in [(&prefs.hotkey, false), (&prefs.edit_hotkey, true)] {
            let ok = keys.on_shortcut(key.as_str(), move |app, _, e| if e.state() == ShortcutState::Pressed {
                let app = app.clone();
                tauri::async_runtime::spawn_blocking(move || { let sh = app.state::<Sh>(); if edit { toggle_edit(&sh) } else { toggle_hud(&sh) } });
            });
            if ok.is_err() { self.toast(&format!("Phím tắt {key} đang bị ứng dụng khác dùng. Hãy chọn phím khác trong phần cài đặt."), "error") }
        }
    }
}

struct Bridge(OnceLock<Sh>);

impl Bridge { fn sh(&self) -> Result<&Sh, String> { self.0.get().ok_or_else(|| "Ứng dụng đang khởi động.".into()) } }

impl Host for Bridge {
    fn emit(&self, event: &str, payload: Value) { if let Ok(s) = self.sh() { let _ = s.ui.emit(event, payload); } }

    fn look_changed(&self, old: &Look, new: &Look, prefs: &Prefs) {
        let Ok(s) = self.sh() else { return };
        s.push(new, prefs);
        let needs = |l: &Look| !l.wallpaper.item.is_empty() || l.widgets.enabled;
        if needs(old) != needs(new) { let s = s.clone(); tauri::async_runtime::spawn_blocking(move || scenes(&s)); }
    }

    fn native(&self, cmd: &str, args: Value) -> Result<Value, String> {
        let s = self.sh()?;
        match cmd {
            "glass_windows" => s.link.ask("windows", args, Duration::from_secs(3)),
            "glass_pick" => {
                if let Some(w) = s.ui.get_webview_window(HUD) { let _ = w.hide(); }
                let got = s.link.ask("pick", args, Duration::from_secs(60));
                show_hud(s);
                got
            }
            "tools_open" => os::open_tool(args["id"].as_str().unwrap_or("")).map(|_| Value::Null),
            "windhawk" => Ok(os::windhawk()),
            "edit" => { if args["on"].as_bool().unwrap_or(true) != s.ui.get_webview_window(EDIT).is_some() { toggle_edit(s) } Ok(Value::Null) }
            "hide" => { hide_hud(s); Ok(Value::Null) }
            "quit" => { quit(s); Ok(Value::Null) }
            "restore" => { let r = s.link.ask("restore", Value::Null, Duration::from_secs(6)); *s.last.lock() = None; r }
            _ => Err(format!("Chưa có chức năng {cmd} trên máy này.")),
        }
    }

    fn fetch(&self, url: &str, headers: &[(String, String)]) -> Result<Vec<u8>, String> {
        static AGENT: OnceLock<ureq::Agent> = OnceLock::new();
        let agent = AGENT.get_or_init(|| ureq::Agent::config_builder().timeout_global(Some(Duration::from_secs(60)))
            .tls_config(ureq::tls::TlsConfig::builder().provider(ureq::tls::TlsProvider::NativeTls).root_certs(ureq::tls::RootCerts::PlatformVerifier).build())
            .user_agent("meomaybe/7").build().into());
        let mut req = agent.get(url);
        for (k, v) in headers { req = req.header(k, v) }
        let mut res = req.call().map_err(|e| match e {
            ureq::Error::StatusCode(429) => "Nguồn này đang giới hạn lượt truy cập. Hãy thử lại sau ít phút.".to_string(),
            ureq::Error::StatusCode(c) => format!("Nguồn trả lời lỗi {c}."),
            _ => "Không kết nối được. Hãy kiểm tra mạng rồi thử lại.".to_string(),
        })?;
        res.body_mut().with_config().limit(200 << 20).read_to_vec().map_err(|_| "Tải giữa chừng thì mất kết nối.".into())
    }

    fn protect(&self, b: &[u8]) -> Result<Vec<u8>, String> { os::protect(b) }
    fn unprotect(&self, b: &[u8]) -> Result<Vec<u8>, String> { os::unprotect(b) }
    fn screen(&self) -> (u32, u32) { os::screens().first().map_or((1920, 1080), |s| (s.w as u32, s.h as u32)) }
}

// ---------- windows ----------

fn build(s: &Sh, label: &str, page: &str) -> WebviewWindowBuilder<'static, tauri::Wry, AppHandle> {
    let ui: &'static AppHandle = Box::leak(Box::new(s.ui.clone()));
    WebviewWindowBuilder::new(ui, label, WebviewUrl::App(page.into())).title("meomaybe").decorations(false).visible(false)
        .additional_browser_args("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion --autoplay-policy=no-user-gesture-required")
        .data_directory(os::local().join("meomaybe7").join("webview"))
}

fn show_hud(s: &Sh) {
    s.hud_hidden.fetch_add(1, Ordering::Relaxed);
    let w = match s.ui.get_webview_window(HUD) {
        Some(w) => w,
        // Shown by the page itself (`window {do:"ready"}`) once it has painted, so there is no white flash.
        None => {
            match build(s, HUD, "hud.html").inner_size(1240.0, 780.0).min_inner_size(1000.0, 640.0).center().shadow(true).build() {
                // A page that failed to start must still be visible, or the app looks dead.
                Ok(w) => { std::thread::spawn(move || { std::thread::sleep(Duration::from_secs(4)); if !w.is_visible().unwrap_or(true) { let _ = w.show(); } }); }
                Err(e) => os::message_box(&format!("Không mở được bảng điều khiển: {e}")),
            }
            return
        }
    };
    let _ = w.unminimize();
    let _ = w.show();
    let _ = w.set_focus();
}

fn hide_hud(s: &Sh) {
    let Some(w) = s.ui.get_webview_window(HUD) else { return };
    let _ = w.hide();
    let turn = s.hud_hidden.fetch_add(1, Ordering::Relaxed) + 1;
    let s = s.clone();
    std::thread::spawn(move || {
        std::thread::sleep(HUD_KEEP);
        if s.hud_hidden.load(Ordering::Relaxed) == turn { if let Some(w) = s.ui.get_webview_window(HUD) { let _ = w.destroy(); } }
    });
}

fn toggle_hud(s: &Sh) {
    match s.ui.get_webview_window(HUD) { Some(w) if w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) => hide_hud(s), _ => show_hud(s) }
}

/// Editing happens on an opaque copy of the desktop above everything; the scene below keeps running untouched.
fn toggle_edit(s: &Sh) {
    let on = match s.ui.get_webview_window(EDIT) {
        Some(w) => { let _ = w.destroy(); false }
        None => {
            if let Some(w) = s.ui.get_webview_window(HUD) { let _ = w.hide(); }
            let Some(m) = os::screens().into_iter().next() else { return };
            if let Ok(w) = build(s, EDIT, "scene.html?mode=edit").always_on_top(true).skip_taskbar(true).resizable(false).build() {
                place(&w, &m);
                std::thread::spawn(move || { std::thread::sleep(Duration::from_secs(2)); if !w.is_visible().unwrap_or(true) { let _ = w.show(); let _ = w.set_focus(); } });
            }
            true
        }
    };
    let _ = s.ui.emit("edit", json!({"on": on}));
}

fn place(w: &WebviewWindow, m: &os::Screen) {
    let _ = w.set_position(tauri::PhysicalPosition::new(m.x, m.y));
    let _ = w.set_size(tauri::PhysicalSize::new(m.w as u32, m.h as u32));
}

/// One window per monitor behind the desktop icons, or none when neither wallpaper nor widgets need it.
fn scenes(s: &Sh) {
    static ONE: Mutex<()> = Mutex::new(());
    let _one = ONE.lock();
    let wanted = match &*s.last.lock() { Some((l, _)) => !l.wallpaper.item.is_empty() || l.widgets.enabled, None => false };
    let screens = if wanted { os::screens() } else { Vec::new() };
    let open: Vec<_> = s.ui.webview_windows().into_iter().filter(|(k, _)| k.starts_with("scene")).collect();
    let names: Vec<String> = screens.iter().map(|m| m.name.clone()).collect();
    let before = std::mem::replace(&mut *s.placed.lock(), names.clone());
    for (label, w) in &open {
        let i = label["scene".len()..].parse::<usize>().unwrap_or(usize::MAX);
        if names.get(i).is_none_or(|n| before.get(i) != Some(n)) { let _ = w.destroy(); }
        else if w.is_visible().unwrap_or(false) { scene_ready(s, w) }
    }
    // `destroy` is queued; a new window may only take the label once the old one is gone.
    for _ in 0..40 { if s.ui.webview_windows().keys().filter(|k| k.starts_with("scene")).all(|k| names.iter().enumerate().any(|(i, n)| *k == format!("scene{i}") && before.get(i) == Some(n))) { break } std::thread::sleep(Duration::from_millis(25)) }
    for (i, m) in screens.iter().enumerate() {
        let label = format!("scene{i}");
        if s.ui.get_webview_window(&label).is_none() {
            let page = format!("scene.html?mode=desktop&monitor={}&primary={}", m.name.replace(['\\', '.', '?', '&', '#'], "_"), i == 0);
            match build(s, &label, &page).skip_taskbar(true).focusable(false).resizable(false).shadow(false).build() {
                // The page says when its picture is decoded. A slow or broken one must not leave the desktop without a scene.
                Ok(w) => { let s = s.clone(); std::thread::spawn(move || { std::thread::sleep(Duration::from_secs(5)); if !w.is_visible().unwrap_or(true) { scene_ready(&s, &w) } }); }
                Err(e) => s.toast(&format!("Không mở được lớp hình nền: {e}"), "error"),
            }
        }
    }
    #[cfg(windows)]
    if !wanted && !open.is_empty() { mm_win::wallpaper::refresh_desktop() }
}

/// A scene page has decoded its picture: put it under the icons and only then show it.
fn scene_ready(s: &Sh, w: &WebviewWindow) {
    let Some(m) = w.label().strip_prefix("scene").and_then(|i| i.parse::<usize>().ok()).and_then(|i| os::screens().into_iter().nth(i)) else { return };
    // On Windows `attach` places and shows it. Tauri's own show/move would rewrite the styles of a child window and could take the focus.
    #[cfg(windows)]
    if let Ok(h) = w.hwnd() {
        if let Err(e) = mm_win::wallpaper::attach(h.0 as isize, [m.x, m.y, m.x + m.w, m.y + m.h]) { s.toast(&e, "error") }
    }
    #[cfg(not(windows))]
    { let _ = s; place(w, &m); let _ = w.show(); }
}

fn quit(s: &Sh) {
    let s = s.clone();
    std::thread::spawn(move || {
        s.core().flush();
        let clean = s.link.stop();
        #[cfg(windows)]
        if !clean { restore_in_own_process() }
        #[cfg(not(windows))]
        let _ = clean;
        for (_, w) in s.ui.webview_windows() { let _ = w.destroy(); }
        #[cfg(windows)]
        mm_win::wallpaper::refresh_desktop();
        s.ui.exit(0);
    });
}

/// Everything on record is put back by a fresh process, and waited for.
#[cfg(windows)]
fn restore_in_own_process() {
    use std::os::windows::process::CommandExt;
    if let Ok(exe) = std::env::current_exe() { let _ = std::process::Command::new(exe).arg("--restore").creation_flags(0x0800_0000).status(); }
}

fn start_guard(s: &Sh) {
    #[cfg(windows)]
    {
        let Ok(exe) = std::env::current_exe() else { return };
        let mut cmd = Command::new(&exe);
        use std::{os::windows::process::CommandExt, process::Command};
        cmd.args(["--guard", &std::process::id().to_string()]).creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        let (ev, dead) = (s.clone(), s.clone());
        let r = s.link.start(cmd, move |e, v| match e {
            "audio" => { let _ = ev.ui.emit("audio", v); }
            // The desktop is new only when Explorer is back; `gone` and `released` leave nothing to attach to.
            "explorer" if v["state"] != "ready" => {}
            "explorer" => { let s = ev.clone(); std::thread::spawn(move || for (l, w) in s.ui.webview_windows() { if l.starts_with("scene") { scene_ready(&s, &w) } }); }
            // Dragging the clusters on the real taskbar writes back into the look, as one undo step.
            "offset" if v["done"] == true => {
                let items = json!([{"ptr": "/look/taskbar/align", "value": "custom"}, {"ptr": "/look/taskbar/offset", "value": v["offset"]}]);
                if let Err(e) = ev.core().call("patches", json!({"items": items, "tag": "bar-drag"})) { ev.toast(&e, "error") }
            }
            "error" | "glass" => ev.toast(v["text"].as_str().or(v.as_str()).unwrap_or("Có lỗi ở phần taskbar."), "error"),
            // A new resolution or another set of monitors; Windows settles for a moment first.
            "display" => { let s = ev.clone(); std::thread::spawn(move || { std::thread::sleep(Duration::from_millis(700)); scenes(&s) }); }
            "offset" => {}
            other => { let _ = ev.ui.emit(other, v); }
        }, move |times| {
            // Whatever it held is put back from its journals before a new one touches anything.
            restore_in_own_process();
            if times <= 1 { *dead.last.lock() = None; start_guard(&dead); }
            else { dead.toast("Phần taskbar bị lỗi hai lần nên meomaybe đã trả taskbar về như cũ. Mở lại ứng dụng để thử tiếp.", "error") }
        });
        if let Err(e) = r { s.toast(&e, "error") }
    }
    if let Some(core) = s.core.get() { s.push(&core.look(), &core.prefs()) }
}

/// Everything Windows tells us, turned into the events the pages listen to.
#[cfg(windows)]
fn watch(s: &Sh) {
    use mm_win::{media, peripherals, shell, stats, wallpaper};
    let mut keep: Vec<Box<dyn std::any::Any + Send>> = Vec::new();
    let m = s.clone();
    media::set_prefer(&s.core().prefs().media.prefer);
    keep.push(Box::new(media::watch(move |n| {
        *m.cover.lock() = n.cover.clone();
        let cover = n.cover.as_ref().map(|b| format!("/system/cover?{:x}", b.iter().step_by(97).fold(b.len() as u64, |h, &x| h.wrapping_mul(31).wrapping_add(x as u64))));
        m.core().media(json!({"active": n.active, "app": n.app, "title": n.title, "artist": n.artist, "album": n.album, "cover": cover,
            "durationMs": n.duration_ms, "positionMs": n.position_ms, "at": n.at, "playing": n.playing}));
    })));
    let p = s.clone();
    keep.push(Box::new(peripherals::watch(move |list| { let _ = p.ui.emit("peripherals", json!(list)); })));
    let p = s.clone();
    keep.push(Box::new(shell::watch_pause(move |now| {
        let r = p.core().prefs().pause;
        let freeze = |on: bool, rule: mm_core::Pause| on && rule == mm_core::Pause::Freeze;
        // The wallpaper stays in place either way; only its motion stops.
        let on = freeze(now.fullscreen && !now.game, r.fullscreen) || freeze(now.game, r.game) || freeze(now.battery, r.battery) || freeze(now.locked, r.locked);
        let news = json!({"on": on, "monitor": now.monitor});
        *p.paused.lock() = news.clone();
        let _ = p.ui.emit("pause", news);
    })));
    let p = s.clone();
    keep.push(Box::new(wallpaper::watch(move |e| if let wallpaper::Event::Lost(_) = e { let s = p.clone(); std::thread::spawn(move || scenes(&s)); })));
    let p = s.clone();
    let screens = Mutex::new((std::time::Instant::now(), os::screens()));
    keep.push(Box::new(wallpaper::watch_pointer(move |at| {
        let mut known = screens.lock();
        if known.0.elapsed() > Duration::from_secs(5) { *known = (std::time::Instant::now(), os::screens()) }
        if let Some((i, m)) = known.1.iter().enumerate().find(|(_, m)| at.x >= m.x && at.x < m.x + m.w && at.y >= m.y && at.y < m.y + m.h) {
            let _ = p.ui.emit_to(format!("scene{i}"), "pointer", json!({"x": (at.x - m.x) as f32 / m.w as f32, "y": (at.y - m.y) as f32 / m.h as f32, "down": at.down}));
        }
    })));
    *s.watches.lock() = keep;
    let s = s.clone();
    std::thread::spawn(move || {
        let mut sampler = stats::Sampler::new();
        loop {
            std::thread::sleep(Duration::from_secs(1));
            let hud = s.ui.get_webview_window(HUD).is_some_and(|w| w.is_visible().unwrap_or(false));
            let shown = matches!(&*s.last.lock(), Some((l, _)) if l.widgets.enabled && l.widgets.layers.iter().any(|w| !w.hidden && matches!(w.kind.as_str(), "system" | "network" | "disks" | "battery" | "status")));
            if hud || shown { let _ = s.ui.emit("stats", sampler.sample()); }
        }
    });
}

/// A page that has just loaded missed the events that only fire on change.
fn greet(s: &Sh) {
    #[cfg(windows)]
    { let _ = s.ui.emit("peripherals", json!(mm_win::peripherals::list())); }
    let paused = s.paused.lock().clone();
    if paused.is_object() { let _ = s.ui.emit("pause", paused); }
}

// ---------- commands ----------

#[tauri::command]
async fn call(app: AppHandle, window: WebviewWindow, cmd: String, args: Value) -> Result<Value, String> {
    #[cfg(debug_assertions)]
    eprintln!("{} {cmd}", window.label());
    let s = app.state::<Sh>().inner().clone();
    tauri::async_runtime::spawn_blocking(move || match cmd.as_str() {
        "window" => {
            match args["do"].as_str().unwrap_or("") {
                "ready" => {
                    greet(&s);
                    let _ = window.show();
                    let _ = window.set_focus();
                    for t in std::mem::take(&mut *s.unsaid.lock()) { let _ = s.ui.emit("toast", t); }
                }
                "drag" => { let _ = window.start_dragging(); }
                "minimise" => { let _ = window.minimize(); }
                "maximise" => { let _ = if window.is_maximized().unwrap_or(false) { window.unmaximize() } else { window.maximize() }; }
                "hide" => if s.core().prefs().close_to_tray { hide_hud(&s) } else { quit(&s) },
                other => return Err(format!("Không có lệnh cửa sổ {other}.")),
            }
            Ok(Value::Null)
        }
        "scene_ready" => { greet(&s); if window.label() == EDIT { let _ = window.show(); let _ = window.set_focus(); } else { scene_ready(&s, &window) } Ok(Value::Null) }
        "monitors" => Ok(json!(os::screens().iter().enumerate().map(|(i, m)| json!({"name": m.name, "primary": i == 0, "width": m.w, "height": m.h})).collect::<Vec<_>>())),
        "pick_files" => {
            let kind = args["kind"].as_str().unwrap_or("");
            let exts: &[&str] = match kind { "theme" => &["meomaybe"], "json" => &["json"], "image" => &["jpg", "jpeg", "png", "webp", "gif"], _ => &["jpg", "jpeg", "png", "webp", "gif", "mp4", "webm"] };
            let dlg = rfd::FileDialog::new().set_parent(&window).add_filter("Tệp hỗ trợ", exts);
            let many = if args["many"].as_bool().unwrap_or(false) { dlg.pick_files() } else { dlg.pick_file().map(|f| vec![f]) };
            Ok(json!(many.unwrap_or_default()))
        }
        "pick_save" => Ok(json!(rfd::FileDialog::new().set_parent(&window).set_file_name(args["name"].as_str().unwrap_or("meomaybe.json")).save_file())),
        _ => s.core().call(&cmd, args),
    }).await.map_err(|_| "Lệnh bị dừng giữa chừng.".to_string())?
}

fn data_dir() -> PathBuf {
    let beside = std::env::current_exe().ok().and_then(|p| Some(p.parent()?.join("data"))).unwrap_or_default();
    #[cfg(debug_assertions)]
    if !beside.is_dir() { return PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/../data")) }
    beside
}

fn tray(s: &Sh) -> tauri::Result<()> {
    let ui = &s.ui;
    let item = |id: &str, text: &str| MenuItem::with_id(ui, id, text, true, None::<&str>);
    let favourites = Submenu::with_id(ui, "themes", "Đổi bộ cảnh", true)?;
    if let Ok(Value::Array(themes)) = s.core().call("themes", json!({})) {
        for t in themes.iter().take(12) { favourites.append(&item(&format!("theme:{}", t["id"].as_str().unwrap_or("")), t["name"].as_str().unwrap_or("?"))?)? }
    }
    let menu = Menu::with_items(ui, &[&item("open", "Mở meomaybe")?, &item("edit", "Chỉnh widget trên màn hình")?, &favourites, &item("undo", "Hoàn tác")?,
        &PredefinedMenuItem::separator(ui)?, &item("quit", "Tắt hẳn và trả Windows về như cũ")?])?;
    let mut b = TrayIconBuilder::with_id("main").tooltip("meomaybe").menu(&menu).show_menu_on_left_click(false)
        .on_menu_event(|app, e| {
            let (s, id) = (app.state::<Sh>().inner().clone(), e.id.0.clone());
            std::thread::spawn(move || match id.as_str() {
                "open" => show_hud(&s), "edit" => toggle_edit(&s), "quit" => quit(&s),
                "undo" => { let _ = s.core().call("undo", json!({})); }
                t => if let Some(id) = t.strip_prefix("theme:") { if let Err(e) = s.core().call("theme_apply", json!({"id": id})) { s.toast(&e, "error") } },
            });
        })
        .on_tray_icon_event(|t, e| if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
            let s = t.app_handle().state::<Sh>().inner().clone();
            std::thread::spawn(move || toggle_hud(&s));
        });
    if let Some(i) = ui.default_window_icon() { b = b.icon(i.clone()) }
    b.build(ui)?;
    Ok(())
}

pub fn run(background: bool) {
    let dirs = Dirs { data: data_dir(), user: os::roaming().join("meomaybe7"), cache: os::local().join("meomaybe7") };
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| if let Some(s) = app.try_state::<Sh>() { let s = s.inner().clone(); std::thread::spawn(move || show_hud(&s)); }))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .register_asynchronous_uri_scheme_protocol("mm", |ctx, req, res| {
            let s = ctx.app_handle().state::<Sh>().inner().clone();
            std::thread::spawn(move || { let cover = s.cover.lock().clone(); res.respond(files::serve(s.core(), cover, &req)) });
        })
        .invoke_handler(tauri::generate_handler![call])
        .on_window_event(|w, e| if let WindowEvent::DragDrop(DragDropEvent::Drop { paths, .. }) = e {
            // The page cannot see where a dropped file lives; the window can.
            let _ = w.emit_to(w.label(), "dropped", json!({"paths": paths}));
        } else if let WindowEvent::CloseRequested { api, .. } = e {
            api.prevent_close();
            let s = w.state::<Sh>().inner().clone();
            let label = w.label().to_string();
            std::thread::spawn(move || match label.as_str() { HUD => hide_hud(&s), EDIT => toggle_edit(&s), _ => {} });
        })
        .setup(move |app| {
            let bridge = Arc::new(Bridge(OnceLock::new()));
            let sh = Arc::new(Shell { ui: app.handle().clone(), link: Link::new(), core: OnceLock::new(), hud_hidden: AtomicU32::new(0), last: Mutex::new(None), cover: Mutex::new(None), unsaid: Mutex::new(Vec::new()), paused: Mutex::new(Value::Null), placed: Mutex::new(Vec::new()),
                #[cfg(windows)] watches: Mutex::new(Vec::new()) });
            let _ = bridge.0.set(sh.clone());
            let _ = sh.core.set(Arc::new(App::new(dirs.clone(), bridge)));
            app.manage(sh.clone());
            tray(&sh)?;
            start_guard(&sh);
            let bg = sh.clone();
            std::thread::spawn(move || {
                scenes(&bg);
                if !background { show_hud(&bg) }
                loop { std::thread::sleep(Duration::from_secs(1)); bg.core().tick() }
            });
            #[cfg(windows)]
            watch(&sh);
            Ok(())
        })
        .build(tauri::generate_context!());
    match app {
        Ok(app) => app.run(|_, e| if let RunEvent::ExitRequested { api, code: None, .. } = e { api.prevent_exit() }),
        Err(e) => os::message_box(&format!("meomaybe không khởi động được: {e}")),
    }
}
