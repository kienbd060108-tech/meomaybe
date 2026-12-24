//! Tauri side: windows, tray, hotkeys, and the `Host` the core talks to.
use crate::{files, link::Link, os, start};
use mm_core::{model::{Look, Prefs}, App, Dirs, Host};
use parking_lot::Mutex;
use serde_json::{json, Value};
use std::{path::PathBuf, sync::{atomic::{AtomicU32, Ordering}, Arc, OnceLock}, time::Duration};
use tauri::{menu::{Menu, MenuItem, PredefinedMenuItem, Submenu}, tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, DragDropEvent, Emitter, Manager, RunEvent, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const HUD: &str = "hud";
const EDIT: &str = "edit";
const MUSIC: &str = "music";
const START: &str = "start";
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
    buttons: Mutex<Value>,
    paused: Mutex<Value>,
    /// When the Start menu last went away: a click on the button that closed it must not open it again.
    start_shut: Mutex<std::time::Instant>,
    /// Per monitor: its name and the label of the scene window made for it.
    placed: Mutex<Vec<(String, String)>>,
    #[cfg(windows)]
    watches: Mutex<Vec<Box<dyn std::any::Any + Send>>>,
}

type Sh = Arc<Shell>;

/// What went wrong on this machine, for the person to send along. Two files of at most 256 KB.
fn log(text: &str) {
    use std::io::Write;
    let path = os::local().join("meomaybe7/nhat-ky.txt");
    if std::fs::metadata(&path).is_ok_and(|m| m.len() > 256 << 10) { let _ = std::fs::rename(&path, path.with_extension("cu.txt")); }
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs());
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(path) { let _ = writeln!(f, "{secs} {text}"); }
}

impl Shell {
    fn core(&self) -> &Arc<App> { self.core.get().expect("core is set before any window or timer exists") }

    fn toast(&self, text: &str, kind: &str) {
        if kind == "error" { log(text) }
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
        if ol.map(|l| &l.aura) != Some(&look.aura) { self.link.tell("aura", json!(look.aura)) }
        if ol.map(|l| l.start.enabled) != Some(look.start.enabled) { self.link.tell("start", json!({"on": look.start.enabled})) }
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
        if old.start.enabled != new.start.enabled { let s = s.clone(); tauri::async_runtime::spawn_blocking(move || start_warm(&s)); }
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

/// The Start menu's window, made ahead of time so that it opens at once.
fn start_warm(s: &Sh) {
    static ONE: Mutex<()> = Mutex::new(());
    let _one = ONE.lock();
    let on = s.last.lock().as_ref().is_some_and(|(l, _)| l.start.enabled);
    match s.ui.get_webview_window(START) {
        Some(w) if !on => { let _ = w.destroy(); }
        None if on => {
            std::thread::spawn(start::data);
            if let Err(e) = build(s, START, "start.html").transparent(true).shadow(false).always_on_top(true).skip_taskbar(true).resizable(false).inner_size(720.0, 720.0).build() {
                s.toast(&format!("Không mở được menu Start: {e}"), "error");
            }
        }
        _ => {}
    }
}

/// The Windows key or the Start button. `v` says where the button and the taskbar are.
fn start_open(s: &Sh, v: &Value) {
    let Some(look) = s.last.lock().as_ref().map(|(l, _)| l.start.clone()).filter(|l| l.enabled) else { return };
    start_warm(s);
    let Some(w) = s.ui.get_webview_window(START) else { return };
    if w.is_visible().unwrap_or(false) { return start_hide(s) }
    if s.start_shut.lock().elapsed() < Duration::from_millis(350) { return }
    use mm_core::StartLayout::*;
    let (a, b) = match look.layout { List => (760.0, 720.0), Grid => (740.0, 740.0), Split => (940.0, 680.0), Search => (740.0, 600.0), Poster => (640.0, 800.0) };
    let k = look.scale as f64;
    let (x, y, wide, high) = start::spot(v, (a * k, b * k));
    let _ = w.set_size(tauri::PhysicalSize::new(wide, high));
    let _ = w.set_position(tauri::PhysicalPosition::new(x, y));
    let _ = s.ui.emit_to(START, "start_open", json!({"search": v["search"], "edge": v["edge"], "x": x, "y": y, "monitor": v["monitor"]}));
    let _ = w.show();
    let _ = w.set_focus();
}

fn start_hide(s: &Sh) {
    let Some(w) = s.ui.get_webview_window(START) else { return };
    if !w.is_visible().unwrap_or(false) { return }
    *s.start_shut.lock() = std::time::Instant::now();
    let _ = s.ui.emit_to(START, "start_shut", Value::Null);
    let _ = w.hide();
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
    let mut placed = s.placed.lock();
    // A scene dies with the Explorer it hangs on while Tauri still lists it, so a new one never reuses a label.
    placed.truncate(screens.len());
    for (label, w) in &open {
        let kept = placed.iter().zip(&screens).any(|((name, l), m)| l == label && *name == m.name) && scene_alive(w);
        if !kept { log(&format!("{label}: lớp hình nền cũ đã mất, tạo lại")); let _ = w.destroy(); for p in placed.iter_mut().filter(|p| p.1 == *label) { p.1.clear() } }
        else if w.is_visible().unwrap_or(false) { scene_ready(s, w) }
    }
    for (i, m) in screens.iter().enumerate() {
        if placed.get(i).is_some_and(|(name, l)| *name == m.name && !l.is_empty() && s.ui.get_webview_window(l).is_some()) { continue }
        static MADE: AtomicU32 = AtomicU32::new(0);
        let label = format!("scene{i}g{}", MADE.fetch_add(1, Ordering::Relaxed));
        let page = format!("scene.html?mode=desktop&monitor={}&primary={}", m.name.replace(['\\', '.', '?', '&', '#'], "_"), i == 0);
        match build(s, &label, &page).skip_taskbar(true).focusable(false).resizable(false).shadow(false).build() {
            // The page says when its picture is decoded. A slow or broken one must not leave the desktop without a scene.
            Ok(w) => { let s = s.clone(); std::thread::spawn(move || { std::thread::sleep(Duration::from_secs(5)); if !w.is_visible().unwrap_or(true) { scene_ready(&s, &w) } }); }
            Err(e) => s.toast(&format!("Không mở được lớp hình nền: {e}"), "error"),
        }
        let len = placed.len().max(i + 1);
        placed.resize(len, Default::default());
        placed[i] = (m.name.clone(), label);
    }
    #[cfg(windows)]
    if !wanted && !open.is_empty() { mm_win::wallpaper::refresh_desktop() }
}

/// The monitor a `scene<monitor>g<generation>` window belongs to.
fn scene_index(label: &str) -> Option<usize> { label.strip_prefix("scene")?.split('g').next()?.parse().ok() }

#[cfg(windows)]
fn scene_alive(w: &WebviewWindow) -> bool { w.hwnd().is_ok_and(|h| mm_win::wallpaper::is_alive(h.0 as isize)) }
#[cfg(not(windows))]
fn scene_alive(_: &WebviewWindow) -> bool { true }

/// A scene page has decoded its picture: put it under the icons and only then show it.
fn scene_ready(s: &Sh, w: &WebviewWindow) {
    let Some(m) = scene_index(w.label()).and_then(|i| os::screens().into_iter().nth(i)) else { return };
    // On Windows `attach` places and shows it. Tauri's own show/move would rewrite the styles of a child window and could take the focus.
    #[cfg(windows)]
    if let Ok(h) = w.hwnd() {
        let (s, h) = (s.clone(), h.0 as isize);
        // Explorer may still be starting: its desktop appears seconds after its taskbar.
        std::thread::spawn(move || for n in 0..30 {
            match mm_win::wallpaper::attach(h, [m.x, m.y, m.x + m.w, m.y + m.h]) {
                Ok(()) => return,
                Err(_) if !mm_win::wallpaper::is_alive(h) => return,
                Err(e) if n == 29 => s.toast(&e, "error"),
                Err(_) => std::thread::sleep(Duration::from_secs(1)),
            }
        });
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
            "explorer" if v["state"] != "ready" => log(&format!("explorer: {}", v["state"])),
            "explorer" => { let s = ev.clone(); std::thread::spawn(move || scenes(&s)); }
            // Dragging the clusters on the real taskbar writes back into the look, as one undo step.
            "offset" if v["done"] == true => {
                let items = json!([{"ptr": "/look/taskbar/align", "value": "custom"}, {"ptr": "/look/taskbar/offset", "value": v["offset"]}]);
                if let Err(e) = ev.core().call("patches", json!({"items": items, "tag": "bar-drag"})) { ev.toast(&e, "error") }
            }
            "error" | "glass" => ev.toast(v["text"].as_str().or(v.as_str()).unwrap_or("Có lỗi ở phần taskbar."), "error"),
            // A new resolution or another set of monitors; Windows settles for a moment first.
            "start" => { let s = ev.clone(); std::thread::spawn(move || start_open(&s, &v)); }
            "display" => { let s = ev.clone(); std::thread::spawn(move || { std::thread::sleep(Duration::from_millis(700)); scenes(&s) }); }
            "offset" => {}
            "buttons" => { *ev.buttons.lock() = v.clone(); let _ = ev.ui.emit("buttons", v); }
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
    fn tell(s: &Sh, n: &media::Now, cover: Option<Arc<Vec<u8>>>) {
        let url = cover.as_ref().map(|b| format!("/system/cover?{:x}", b.iter().step_by(97).fold(b.len() as u64, |h, &x| h.wrapping_mul(31).wrapping_add(x as u64))));
        *s.cover.lock() = cover;
        s.core().media(json!({"active": n.active, "app": n.app, "title": n.title, "artist": n.artist, "album": n.album, "cover": url,
            "durationMs": n.duration_ms, "positionMs": n.position_ms, "at": n.at, "playing": n.playing}));
    }
    // What was found for the last title of a browser, so that pausing does not ask again.
    type Found = (String, Option<Arc<Vec<u8>>>);
    let better: Arc<Mutex<Found>> = Arc::default();
    let latest: Arc<Mutex<media::Now>> = Arc::default();
    keep.push(Box::new(media::watch(move |n| {
        *latest.lock() = n.clone();
        if !crate::art::wanted(&n.app, n.cover.as_ref().map(|c| c.as_slice())) { return tell(&m, n, n.cover.clone()) }
        let mut known = better.lock();
        if known.0 == n.title { return tell(&m, n, known.1.clone().or_else(|| n.cover.clone())) }
        *known = (n.title.clone(), None);
        tell(&m, n, n.cover.clone());
        let (m, title, better, latest) = (m.clone(), n.title.clone(), better.clone(), latest.clone());
        std::thread::spawn(move || {
            let bridge = Bridge(OnceLock::from(m.clone()));
            let Some(found) = crate::art::find(&bridge, &title).map(Arc::new) else { return };
            let now = latest.lock().clone();
            if now.title != title || !crate::art::wanted(&now.app, now.cover.as_ref().map(|c| c.as_slice())) { return }
            *better.lock() = (title, Some(found.clone()));
            tell(&m, &now, Some(found));
        });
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
            let Some(label) = p.placed.lock().get(i).map(|p| p.1.clone()) else { return };
            let _ = p.ui.emit_to(label, "pointer", json!({"x": (at.x - m.x) as f32 / m.w as f32, "y": (at.y - m.y) as f32 / m.h as f32, "down": at.down}));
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
    // The YouTube window shows someone else's page. It has nothing to ask of us.
    if window.label() == MUSIC { return Err("Không được phép.".into()) }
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
                "hide" => hide_hud(&s),
                "pin" => { let _ = window.set_always_on_top(args["on"].as_bool().unwrap_or(false)); }
                "close" if window.label().starts_with("note-") => { let _ = window.destroy(); }
                other => return Err(format!("Không có lệnh cửa sổ {other}.")),
            }
            Ok(Value::Null)
        }
        "scene_ready" => { greet(&s); if window.label() == EDIT { let _ = window.show(); let _ = window.set_focus(); } else { scene_ready(&s, &window) } Ok(Value::Null) }
        "monitors" => Ok(json!(os::screens().iter().enumerate().map(|(i, m)| json!({"name": m.name, "primary": i == 0, "width": m.w, "height": m.h})).collect::<Vec<_>>())),
        "media_key" => os::media_key(args["do"].as_str().unwrap_or("")).map(|_| Value::Null),
        "media_seek" => os::media_seek(args["ms"].as_u64().unwrap_or(0)).map(|_| Value::Null),
        "controls" => os::controls(None, args["sources"].as_bool().unwrap_or(false)),
        "controls_set" => os::controls(Some((args["control"].clone(), args["value"].as_f64().unwrap_or(-1.0) as f32)), false),
        // One program's volume or silence, or just the list of them.
        "mixer" => os::mixer(args["id"].as_str().map(|id| (id, args["volume"].as_f64().map(|v| v as f32), args["mute"].as_bool()))),
        "lights" => os::lights(args["id"].as_str().map(|id| (id, args["value"].as_f64().unwrap_or(50.0) as f32))),
        // Where the taskbar's icons stand, for a scene that opened after the guard said so.
        "buttons" => Ok(s.buttons.lock().clone()),
        "dock_apps" => Ok(start::apps()),
        "start_data" => Ok(start::data()),
        "start_find" => Ok(start::search(args["q"].as_str().unwrap_or(""))),
        "start_run" => { start_hide(&s); start::run(args["kind"].as_str().unwrap_or(""), args["target"].as_str().unwrap_or("")).map(|_| Value::Null) }
        "start_hide" => { start_hide(&s); Ok(Value::Null) }
        // The button in the control window: the menu as it looks now, without the Windows key.
        "start_show" => { start_open(&s, &Value::Null); Ok(Value::Null) }
        "start_hud" => { start_hide(&s); show_hud(&s); Ok(Value::Null) }
        // A dock item that is a deed and not a program: `mm:lock`, `mm:play`…
        "dock_do" if args["target"].as_str().is_some_and(|t| t.starts_with("mm:")) => quick(&s, &args["target"].as_str().unwrap_or("")[3..]).map(|_| Value::Null),
        "dock_do" => os::dock_do(args["target"].as_str().unwrap_or(""), args["do"].as_str().unwrap_or("open")).map(|_| Value::Null),
        "note_window" => note_window(&s, args["id"].as_str().unwrap_or("")),
        "note_image" => note_image(&args["bytes"]),
        "music_window" => music_window(&s, args["off"].as_bool().unwrap_or(false)),
        "update_check" => update_check(&s),
        "pick_files" if args["kind"] == "folder" => Ok(json!(rfd::FileDialog::new().set_parent(&window).pick_folders().unwrap_or_default())),
        "pick_files" if args["kind"] == "any" => Ok(json!(rfd::FileDialog::new().set_parent(&window).pick_files().unwrap_or_default())),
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

/// The dock's own deeds. Restarting or switching off is left to the Start menu, where it takes two clicks.
fn quick(s: &Sh, what: &str) -> Result<(), String> {
    match what {
        "play" | "next" | "previous" => os::media_key(what),
        "mute" => {
            let muted = os::controls(None, false)?["muted"].as_bool().unwrap_or(false);
            os::controls(Some((json!({"kind": "mute"}), if muted { 0.0 } else { 1.0 })), false).map(|_| ())
        }
        "lock" | "sleep" => os::power(what),
        "settings" => os::open_uri("ms-settings:"),
        "music" => music_window(s, false).map(|_| ()),
        "meomaybe" => { show_hud(s); Ok(()) }
        "start" => { start_open(s, &Value::Null); Ok(()) }
        _ => Err("Không có nút này.".into()),
    }
}

/// A note widget in a small window of its own.
fn note_window(s: &Sh, id: &str) -> Result<Value, String> {
    if id.is_empty() || id.len() > 60 || !id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') { return Err("Không tìm thấy ghi chú này.".into()) }
    let label = format!("note-{id}");
    if let Some(w) = s.ui.get_webview_window(&label) { let _ = w.set_focus(); return Ok(Value::Null) }
    build(s, &label, &format!("note.html?id={id}")).title("Ghi chú").inner_size(380.0, 400.0).min_inner_size(260.0, 180.0).resizable(true).visible(true).focused(true).build()
        .map(|_| Value::Null).map_err(|e| format!("Không mở được cửa sổ ghi chú: {e}"))
}

/// Keeps a picture pasted into a note, and answers the path the pages know it by.
fn note_image(bytes: &Value) -> Result<Value, String> {
    let b: Vec<u8> = bytes.as_array().into_iter().flatten().filter_map(|v| v.as_u64().map(|v| v as u8)).collect();
    if b.len() > 8 << 20 || !(b.starts_with(b"RIFF") && b.get(8..12) == Some(b"WEBP")) { return Err("Ảnh này không dùng được.".into()) }
    let ms = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis());
    let dir = os::roaming().join("meomaybe7/library");
    let name = format!("note-{ms}.webp");
    std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(dir.join(&name), b)).map_err(|_| "Không lưu được ảnh.".to_string())?;
    Ok(json!(format!("/user/library/{name}")))
}

/// YouTube Music in Windows' own web view. It plays on when hidden, and Windows hands the song to the media widgets like any player's.
fn music_window(s: &Sh, off: bool) -> Result<Value, String> {
    if let Some(w) = s.ui.get_webview_window(MUSIC) {
        if off { let _ = w.destroy(); } else { let _ = w.show(); let _ = w.unminimize(); let _ = w.set_focus(); }
        return Ok(Value::Null);
    }
    if off { return Ok(Value::Null) }
    let ui: &'static AppHandle = Box::leak(Box::new(s.ui.clone()));
    let url = "https://music.youtube.com/".parse().map_err(|_| "Địa chỉ hỏng.".to_string())?;
    WebviewWindowBuilder::new(ui, MUSIC, WebviewUrl::External(url)).title("Nhạc YouTube").inner_size(1080.0, 720.0)
        // Its own profile, so its cookies stay apart from the app's pages.
        .data_directory(os::local().join("meomaybe7").join("webview-music")).build()
        .map(|_| Value::Null).map_err(|e| format!("Không mở được cửa sổ nhạc: {e}"))
}

const RELEASES: &str = "https://api.github.com/repos/kienbd060108-tech/meomaybe/releases/latest";

/// Asks GitHub, only when the person presses the button.
fn update_check(s: &Sh) -> Result<Value, String> {
    let bridge = Bridge(OnceLock::from(s.clone()));
    let r: Value = serde_json::from_slice(&bridge.fetch(RELEASES, &[("Accept".into(), "application/vnd.github+json".into())])?).map_err(|_| "GitHub trả lời lạ, hãy thử lại sau.".to_string())?;
    let latest = r["tag_name"].as_str().unwrap_or("").trim_start_matches(['v', 'V']).to_string();
    Ok(json!({"now": env!("CARGO_PKG_VERSION"), "latest": latest, "newer": newer(&latest, env!("CARGO_PKG_VERSION"))}))
}

fn newer(a: &str, b: &str) -> bool {
    let parts = |v: &str| v.split('.').map(|p| p.parse::<u32>().unwrap_or(0)).chain(std::iter::repeat(0)).take(3).collect::<Vec<_>>();
    parts(a) > parts(b)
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
        } else if let (WindowEvent::Focused(false), START) = (e, w.label()) {
            let s = w.state::<Sh>().inner().clone();
            std::thread::spawn(move || start_hide(&s));
        } else if let WindowEvent::CloseRequested { api, .. } = e {
            api.prevent_close();
            let s = w.state::<Sh>().inner().clone();
            let label = w.label().to_string();
            std::thread::spawn(move || match label.as_str() { HUD => hide_hud(&s), START => start_hide(&s), EDIT => toggle_edit(&s), MUSIC => if let Some(w) = s.ui.get_webview_window(MUSIC) { let _ = w.hide(); }, l => if l.starts_with("note-") { if let Some(w) = s.ui.get_webview_window(l) { let _ = w.destroy(); } } });
        })
        .setup(move |app| {
            let bridge = Arc::new(Bridge(OnceLock::new()));
            let sh = Arc::new(Shell { ui: app.handle().clone(), link: Link::new(), core: OnceLock::new(), hud_hidden: AtomicU32::new(0), last: Mutex::new(None), cover: Mutex::new(None), unsaid: Mutex::new(Vec::new()), paused: Mutex::new(Value::Null), buttons: Mutex::new(Value::Null), start_shut: Mutex::new(std::time::Instant::now()), placed: Mutex::new(Vec::new()),
                #[cfg(windows)] watches: Mutex::new(Vec::new()) });
            let _ = bridge.0.set(sh.clone());
            let _ = sh.core.set(Arc::new(App::new(dirs.clone(), bridge)));
            app.manage(sh.clone());
            tray(&sh)?;
            start_guard(&sh);
            let bg = sh.clone();
            std::thread::spawn(move || {
                scenes(&bg);
                start_warm(&bg);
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

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn versions_and_labels() {
        assert!(newer("7.2", "7.1.0") && newer("7.1.1", "7.1.0") && !newer("7.1.0", "7.1.0") && !newer("7.0", "7.1.0") && !newer("", "7.1.0"));
        assert_eq!((scene_index("scene0g3"), scene_index("scene12g0"), scene_index("scenery"), scene_index("hud")), (Some(0), Some(12), None, None));
    }
}
