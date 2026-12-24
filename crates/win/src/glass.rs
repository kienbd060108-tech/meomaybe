//! See-through app windows (layered alpha) for the apps the user picked, with a journal on disk
//! so that another process can put every window back after a crash.

use crate::shell::{self, class_name, window_pid, window_title, Proc, Protection};
use mm_core::model::{self, GlassRules};
use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::Arc;
use std::thread::JoinHandle;
use std::time::{Duration, Instant};
use windows::core::w;
use windows::Win32::Foundation::{GetLastError, SetLastError, COLORREF, HWND, LPARAM, LRESULT, POINT, WIN32_ERROR, WPARAM};
use windows::Win32::Graphics::Gdi::{RedrawWindow, RDW_ALLCHILDREN, RDW_ERASE, RDW_FRAME, RDW_INVALIDATE};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::System::Threading::GetCurrentThreadId;
use windows::Win32::UI::Accessibility::{SetWinEventHook, UnhookWinEvent, HWINEVENTHOOK};
use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_ESCAPE};
use windows::Win32::UI::WindowsAndMessaging::*;

// ---------------------------------------------------------------- journal

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Entry {
    pid: u32,
    start_time: i64,
    hwnd: isize,
    original_ex_style: isize,
    original_alpha: u8,
    original_flags: u32,
    original_key: u32,
    exe: String,
}

fn load(path: &Path) -> Vec<Entry> {
    std::fs::read(path).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}

/// Atomic and flushed to the disk: it must be there before a window is changed.
fn save(path: &Path, entries: &[Entry]) -> std::io::Result<()> {
    if entries.is_empty() {
        return match std::fs::remove_file(path) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e),
            _ => Ok(()),
        };
    }
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("tmp");
    let mut f = std::fs::File::create(&tmp)?;
    f.write_all(&serde_json::to_vec(entries)?)?;
    f.sync_all()?;
    drop(f);
    std::fs::rename(&tmp, path)
}

/// Is the window in `e` still the one it was written for? A reused handle or pid must not be touched.
fn same_window(e: &Entry, pid: u32, proc: Option<&Proc>) -> bool {
    pid == e.pid && proc.is_some_and(|p| p.start == e.start_time && p.exe == e.exe)
}

fn hwnd(v: isize) -> HWND {
    HWND(v as *mut _)
}

fn set_ex_style(h: HWND, ex: isize) -> bool {
    unsafe {
        SetLastError(WIN32_ERROR(0));
        SetWindowLongPtrW(h, GWL_EXSTYLE, ex) != 0 || GetLastError().0 == 0
    }
}

fn set_alpha(h: HWND, key: u32, alpha: u8, flags: u32) -> bool {
    unsafe { SetLayeredWindowAttributes(h, COLORREF(key), alpha, LAYERED_WINDOW_ATTRIBUTES_FLAGS(flags)) }.is_ok()
}

/// True when nothing is left to do for this entry.
fn restore_entry(e: &Entry, procs: &HashMap<u32, Proc>) -> bool {
    let h = hwnd(e.hwnd);
    let pid = window_pid(h);
    let proc = procs.get(&pid);
    if !unsafe { IsWindow(Some(h)) }.as_bool() || !same_window(e, pid, proc) || shell::protection(&e.exe) == Protection::AntiCheat {
        return true;
    }
    if e.original_ex_style & WS_EX_LAYERED.0 as isize != 0 {
        return set_alpha(h, e.original_key, e.original_alpha, e.original_flags);
    }
    set_alpha(h, 0, 255, LWA_ALPHA.0);
    // Changing a style sends a message to the window: a hung app would hang us too.
    if unsafe { IsHungAppWindow(h) }.as_bool() {
        return false;
    }
    // Only take our own bit back; the app may have changed others since.
    let ex = unsafe { GetWindowLongPtrW(h, GWL_EXSTYLE) };
    let ok = set_ex_style(h, ex & !(WS_EX_LAYERED.0 as isize));
    unsafe {
        let _ = RedrawWindow(Some(h), None, None, RDW_ERASE | RDW_INVALIDATE | RDW_FRAME | RDW_ALLCHILDREN);
    }
    ok
}

/// Puts back every window listed in the journal; returns how many entries could not be restored.
pub fn restore_journal(path: impl AsRef<Path>) -> usize {
    let path = path.as_ref();
    let mut entries = load(path);
    let procs = shell::processes();
    entries.retain(|e| !restore_entry(e, &procs));
    let _ = save(path, &entries);
    entries.len()
}

// ---------------------------------------------------------------- decisions

#[derive(Clone, Default)]
struct Config {
    look: model::Glass,
    rules: GlassRules,
}

fn listed<'a>(rules: &'a GlassRules, exe: &str) -> Option<&'a model::GlassApp> {
    rules.apps.iter().find(|a| a.enabled && a.exe.eq_ignore_ascii_case(exe))
}

/// The alpha a window should have, or `None` when we must not have our hands on it.
fn target_alpha(cfg: &Config, exe: &str, protection: Protection, focused: bool, fullscreen: bool) -> Option<u8> {
    if !cfg.look.enabled
        || protection == Protection::AntiCheat
        || (protection == Protection::Game && !cfg.rules.allow_protected)
    {
        return None;
    }
    let app = listed(&cfg.rules, exe)?;
    if fullscreen && cfg.rules.solid_fullscreen {
        return Some(255);
    }
    let (own, general) = if focused { (app.focus, cfg.look.focus) } else { (app.idle, cfg.look.idle) };
    let v = if own < 0.0 { general } else { own };
    let v = if v.is_finite() { v.clamp(0.2, 1.0) } else { 1.0 };
    Some((v * 255.0).round() as u8)
}

#[derive(Clone, Copy)]
struct Fade {
    from: u8,
    to: u8,
    since: Instant,
    ms: u32,
}

impl Fade {
    /// Ease-out; the second value is true once `to` is reached.
    fn at(&self, elapsed: Duration) -> (u8, bool) {
        let t = if self.ms == 0 { 1.0 } else { (elapsed.as_secs_f32() * 1000.0 / self.ms as f32).min(1.0) };
        let k = 1.0 - (1.0 - t).powi(3);
        ((self.from as f32 + (self.to as f32 - self.from as f32) * k).round() as u8, t >= 1.0)
    }
}

// ---------------------------------------------------------------- windows

/// What a person would call an open window.
pub(crate) fn app_window(h: HWND) -> bool {
    unsafe {
        if !IsWindowVisible(h).as_bool() || GetAncestor(h, GA_ROOT) != h || window_pid(h) == std::process::id() {
            return false;
        }
        let ex = GetWindowLongPtrW(h, GWL_EXSTYLE) as u32;
        // Overlays the mouse passes through (recorders, game counters) lie over everything all day and are no app.
        if ex & WS_EX_TRANSPARENT.0 != 0 {
            return false;
        }
        let app = ex & WS_EX_APPWINDOW.0 != 0;
        let owned = GetWindow(h, GW_OWNER).is_ok_and(|o| !o.is_invalid());
        if !app && (ex & WS_EX_TOOLWINDOW.0 != 0 || owned) {
            return false;
        }
    }
    !shell::is_cloaked(h)
        && !window_title(h).is_empty()
        && !matches!(class_name(h).as_str(), "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd")
}

fn window_protection(h: HWND, exe: &str) -> Protection {
    match shell::protection(exe) {
        Protection::Free if class_name(h) == "RiotWindowClass" => Protection::Game,
        p => p,
    }
}

fn describe(h: HWND, procs: &HashMap<u32, Proc>, rules: &GlassRules) -> Value {
    let pid = window_pid(h);
    let exe = procs.get(&pid).map_or("", |p| p.exe.as_str());
    json!({
        "hwnd": h.0 as isize,
        "pid": pid,
        "exe": exe,
        "title": window_title(h),
        "protection": shell::protection_name(window_protection(h, exe)),
        "on": listed(rules, exe).is_some(),
    })
}

// ---------------------------------------------------------------- engine thread

type Emit = Box<dyn Fn(Value) + Send>;

struct Managed {
    entry: Entry,
    current: u8,
    fade: Option<Fade>,
}

struct Engine {
    journal: PathBuf,
    emit: Emit,
    config: Arc<Mutex<Config>>,
    managed: HashMap<isize, Managed>,
    /// Entries from a crash that could not be restored yet (hung window).
    leftovers: Vec<Entry>,
    /// Windows we failed on or must not layer; not tried again.
    refused: HashSet<isize>,
    told: HashSet<String>,
}

impl Engine {
    fn write_journal(&self) -> bool {
        let all: Vec<Entry> = self.managed.values().map(|m| m.entry.clone()).chain(self.leftovers.iter().cloned()).collect();
        save(&self.journal, &all).is_ok()
    }

    fn tell(&mut self, exe: &str, key: &str, text: String) {
        if self.told.insert(format!("{key}|{exe}")) {
            (self.emit)(json!({ "type": key, "exe": exe, "text": text }));
        }
    }

    fn restore_all(&mut self) {
        let procs = shell::processes();
        let mut left = std::mem::take(&mut self.leftovers);
        left.extend(self.managed.drain().map(|(_, m)| m.entry));
        left.retain(|e| !restore_entry(e, &procs));
        self.leftovers = left;
        self.refused.clear();
        self.write_journal();
    }

    fn take_over(&mut self, h: HWND, pid: u32, proc: &Proc, to: u8, ms: u32) {
        let id = h.0 as isize;
        if unsafe { IsHungAppWindow(h) }.as_bool() {
            return;
        }
        let ex = unsafe { GetWindowLongPtrW(h, GWL_EXSTYLE) };
        let layered = ex & WS_EX_LAYERED.0 as isize != 0;
        let (mut key, mut alpha, mut flags) = (COLORREF(0), 255u8, LAYERED_WINDOW_ATTRIBUTES_FLAGS(0));
        if layered {
            // Fails for windows drawn with UpdateLayeredWindow or per-pixel alpha: leave those alone.
            if unsafe { GetLayeredWindowAttributes(h, Some(&mut key), Some(&mut alpha), Some(&mut flags)) }.is_err() {
                self.refused.insert(id);
                return;
            }
            if flags.0 & LWA_ALPHA.0 == 0 {
                alpha = 255;
            }
        }
        let entry = Entry {
            pid,
            start_time: proc.start,
            hwnd: id,
            original_ex_style: ex,
            original_alpha: alpha,
            original_flags: flags.0,
            original_key: key.0,
            exe: proc.exe.clone(),
        };
        self.managed.insert(id, Managed { entry, current: alpha, fade: Some(Fade { from: alpha, to, since: Instant::now(), ms }) });
        if !self.write_journal() {
            self.managed.remove(&id);
            self.tell(&proc.exe, "error", "Không ghi được sổ khôi phục nên chưa làm trong cửa sổ nào. Hãy kiểm tra ổ đĩa còn trống không.".into());
            return;
        }
        let ok = (layered || set_ex_style(h, ex | WS_EX_LAYERED.0 as isize)) && set_alpha(h, key.0, alpha, flags.0 | LWA_ALPHA.0);
        if !ok {
            // Usually UIPI: the window belongs to an app running as administrator.
            if !layered {
                set_ex_style(h, ex);
            }
            self.managed.remove(&id);
            self.refused.insert(id);
            self.write_journal();
            let exe = proc.exe.clone();
            let text = format!("Không làm trong được cửa sổ của {exe} vì nó đang chạy với quyền quản trị. Hãy mở lại {exe} theo cách thường.");
            self.tell(&exe, "denied", text);
        }
    }

    fn sweep(&mut self) {
        let cfg = self.config.lock().clone();
        if !cfg.look.enabled || cfg.rules.apps.iter().all(|a| !a.enabled) {
            if !self.managed.is_empty() || !self.leftovers.is_empty() {
                self.restore_all();
            }
            return;
        }
        let procs = shell::processes();
        let fg = unsafe { GetForegroundWindow() };
        let fg_owner = unsafe { GetAncestor(fg, GA_ROOTOWNER) };
        let before = self.managed.len() + self.leftovers.len();

        // Windows that are gone, or whose app is no longer chosen.
        let mut drop_ids = Vec::new();
        for (&id, m) in &self.managed {
            let h = hwnd(id);
            // Gone, or the handle now names somebody else's window.
            if !unsafe { IsWindow(Some(h)) }.as_bool() || window_pid(h) != m.entry.pid {
                drop_ids.push(id);
                continue;
            }
            let protection = window_protection(h, &m.entry.exe);
            if target_alpha(&cfg, &m.entry.exe, protection, false, false).is_none() && restore_entry(&m.entry, &procs) {
                drop_ids.push(id);
            }
        }
        for id in drop_ids {
            self.managed.remove(&id);
        }
        self.leftovers.retain(|e| !restore_entry(e, &procs));
        self.refused.retain(|&id| unsafe { IsWindow(Some(hwnd(id))) }.as_bool());
        if before != self.managed.len() + self.leftovers.len() {
            self.write_journal();
        }

        for h in shell::top_windows() {
            let id = h.0 as isize;
            if self.refused.contains(&id) || (!self.managed.contains_key(&id) && !app_window(h)) {
                continue;
            }
            let pid = window_pid(h);
            let Some(proc) = procs.get(&pid) else { continue };
            let focused = h == fg || h == fg_owner;
            let full = shell::fullscreen_monitor(h).is_some();
            let Some(to) = target_alpha(&cfg, &proc.exe, window_protection(h, &proc.exe), focused, full) else { continue };
            match self.managed.get_mut(&id) {
                Some(m) => {
                    if m.fade.map_or(m.current, |f| f.to) != to {
                        m.fade = Some(Fade { from: m.current, to, since: Instant::now(), ms: cfg.rules.fade_ms });
                    }
                }
                // A solid window needs no change at all.
                None if to < 255 => self.take_over(h, pid, proc, to, cfg.rules.fade_ms),
                None => {}
            }
        }
    }

    /// Advances the fades; true while any is running.
    fn step(&mut self) -> bool {
        let mut running = false;
        for (&id, m) in &mut self.managed {
            let Some(f) = m.fade else { continue };
            let (alpha, done) = f.at(f.since.elapsed());
            if alpha != m.current {
                set_alpha(hwnd(id), m.entry.original_key, alpha, m.entry.original_flags | LWA_ALPHA.0);
                m.current = alpha;
            }
            if done {
                m.fade = None;
            } else {
                running = true;
            }
        }
        running
    }
}

enum Cmd {
    Refresh,
    Restore(Sender<()>),
    Quit,
}

thread_local! {
    static DIRTY: Cell<bool> = const { Cell::new(false) };
}

unsafe extern "system" fn on_event(_: HWINEVENTHOOK, _: u32, h: HWND, object: i32, child: i32, _: u32, _: u32) {
    // Only whole windows; show/destroy also fire for every button and list item.
    if object == OBJID_WINDOW.0 && child == 0 && !h.is_invalid() {
        DIRTY.set(true);
    }
}

fn run(mut engine: Engine, rx: Receiver<Cmd>, ready: Sender<u32>) {
    let mut msg = MSG::default();
    // Creates the message queue before anyone posts to it.
    unsafe {
        let _ = PeekMessageW(&mut msg, None, 0, 0, PM_NOREMOVE);
    }
    let _ = ready.send(unsafe { GetCurrentThreadId() });

    engine.leftovers = load(&engine.journal);
    if !engine.leftovers.is_empty() {
        engine.restore_all();
    }
    let flags = WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS;
    let hooks = [
        (EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND),
        (EVENT_SYSTEM_MINIMIZEEND, EVENT_SYSTEM_MINIMIZEEND),
        // 0x8001 destroy, 0x8002 show
        (EVENT_OBJECT_DESTROY, EVENT_OBJECT_SHOW),
    ]
    .map(|(lo, hi)| unsafe { SetWinEventHook(lo, hi, None, Some(on_event), 0, 0, flags) });

    let mut swept = Instant::now();
    let mut fading = false;
    let mut quit = false;
    while !quit {
        let wait = if fading { 15 } else if DIRTY.get() { 30 } else { 1000 };
        unsafe {
            MsgWaitForMultipleObjects(None, false, wait, QS_ALLINPUT);
            while PeekMessageW(&mut msg, None, 0, 0, PM_REMOVE).as_bool() {
                DispatchMessageW(&msg);
            }
        }
        let mut now = false;
        while let Ok(cmd) = rx.try_recv() {
            match cmd {
                Cmd::Refresh => {
                    engine.refused.clear();
                    now = true;
                }
                Cmd::Restore(done) => {
                    engine.config.lock().look.enabled = false;
                    engine.restore_all();
                    let _ = done.send(());
                }
                Cmd::Quit => quit = true,
            }
        }
        // The once-a-second sweep catches what raises no event, such as F11.
        if !quit && (now || (DIRTY.get() && swept.elapsed() >= Duration::from_millis(30)) || swept.elapsed() >= Duration::from_secs(1)) {
            DIRTY.set(false);
            swept = Instant::now();
            engine.sweep();
        }
        fading = engine.step();
    }
    engine.restore_all();
    for h in hooks {
        unsafe {
            let _ = UnhookWinEvent(h);
        }
    }
}

// ---------------------------------------------------------------- public

pub struct Glass {
    tx: Sender<Cmd>,
    thread_id: u32,
    thread: Option<JoinHandle<()>>,
    config: Arc<Mutex<Config>>,
}

impl Glass {
    /// Restores whatever an earlier run left in `journal`. `emit` gets `{type, exe, text}`.
    pub fn new(journal: PathBuf, emit: impl Fn(Value) + Send + 'static) -> Glass {
        let config = Arc::new(Mutex::new(Config::default()));
        let engine = Engine {
            journal,
            emit: Box::new(emit),
            config: config.clone(),
            managed: HashMap::new(),
            leftovers: Vec::new(),
            refused: HashSet::new(),
            told: HashSet::new(),
        };
        let (tx, rx) = mpsc::channel();
        let (ready_tx, ready_rx) = mpsc::channel();
        let thread = std::thread::spawn(move || run(engine, rx, ready_tx));
        let thread_id = ready_rx.recv().unwrap_or(0);
        Glass { tx, thread_id, thread: Some(thread), config }
    }

    fn send(&self, cmd: Cmd) {
        let _ = self.tx.send(cmd);
        unsafe {
            let _ = PostThreadMessageW(self.thread_id, WM_APP, WPARAM(0), LPARAM(0));
        }
    }

    pub fn apply(&self, look: &model::Glass, rules: &GlassRules) {
        *self.config.lock() = Config { look: look.clone(), rules: rules.clone() };
        self.send(Cmd::Refresh);
    }

    /// Returns once every window is back.
    pub fn restore(&self) {
        let (tx, rx) = mpsc::channel();
        self.send(Cmd::Restore(tx));
        let _ = rx.recv_timeout(Duration::from_secs(5));
    }

    /// `[{hwnd, pid, exe, title, protection, on}]`
    pub fn windows(&self) -> Value {
        let procs = shell::processes();
        let rules = self.config.lock().rules.clone();
        shell::top_windows().into_iter().filter(|&h| app_window(h)).map(|h| describe(h, &procs, &rules)).collect()
    }

    /// Blocks while the user points at a window (up to 30 s). Returns one `windows` item, or
    /// `{cancelled: true}` after Esc, right click or the timeout.
    pub fn pick(&self) -> Value {
        let rules = self.config.lock().rules.clone();
        match pick_point().map(|p| unsafe { GetAncestor(WindowFromPoint(p), GA_ROOT) }) {
            Some(h) if app_window(h) => describe(h, &shell::processes(), &rules),
            _ => json!({ "cancelled": true }),
        }
    }
}

impl Drop for Glass {
    fn drop(&mut self) {
        self.send(Cmd::Quit);
        if let Some(t) = self.thread.take() {
            let _ = t.join();
        }
    }
}

// ---------------------------------------------------------------- picking

thread_local! {
    /// None while waiting; Some(true) = clicked.
    static PICKED: Cell<Option<bool>> = const { Cell::new(None) };
}

unsafe extern "system" fn overlay_proc(h: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    match msg {
        WM_LBUTTONUP => PICKED.set(Some(true)),
        WM_RBUTTONUP | WM_CLOSE => PICKED.set(Some(false)),
        WM_KEYDOWN if wp.0 == VK_ESCAPE.0 as usize => PICKED.set(Some(false)),
        _ => return unsafe { DefWindowProcW(h, msg, wp, lp) },
    }
    LRESULT(0)
}

/// An all but invisible sheet over every monitor gives the crosshair and swallows the click, so
/// nothing is hooked and the app underneath never sees it.
fn pick_point() -> Option<POINT> {
    unsafe {
        let instance = GetModuleHandleW(None).ok()?;
        let class = WNDCLASSW {
            lpfnWndProc: Some(overlay_proc),
            hInstance: instance.into(),
            hCursor: LoadCursorW(None, IDC_CROSS).ok()?,
            lpszClassName: w!("meomaybe.pick"),
            ..Default::default()
        };
        // Fails harmlessly when already registered.
        RegisterClassW(&class);
        PICKED.set(None);
        let sheet = CreateWindowExW(
            WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW,
            class.lpszClassName,
            None,
            WS_POPUP | WS_VISIBLE,
            GetSystemMetrics(SM_XVIRTUALSCREEN),
            GetSystemMetrics(SM_YVIRTUALSCREEN),
            GetSystemMetrics(SM_CXVIRTUALSCREEN),
            GetSystemMetrics(SM_CYVIRTUALSCREEN),
            None,
            None,
            Some(instance.into()),
            None,
        )
        .ok()?;
        let _ = SetLayeredWindowAttributes(sheet, COLORREF(0), 1, LWA_ALPHA);
        let _ = SetForegroundWindow(sheet);
        let start = Instant::now();
        let mut msg = MSG::default();
        while PICKED.get().is_none() && start.elapsed() < Duration::from_secs(30) {
            while PeekMessageW(&mut msg, None, 0, 0, PM_REMOVE).as_bool() {
                DispatchMessageW(&msg);
            }
            // Esc also when Windows refused us the keyboard focus.
            if GetAsyncKeyState(VK_ESCAPE.0 as i32) < 0 {
                PICKED.set(Some(false));
            }
            MsgWaitForMultipleObjects(None, false, 30, QS_ALLINPUT);
        }
        let mut at = POINT::default();
        let got = GetCursorPos(&mut at).is_ok();
        let _ = DestroyWindow(sheet);
        (got && PICKED.get() == Some(true)).then_some(at)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn cfg(allow: bool) -> Config {
        let app = |exe: &str, focus, idle| model::GlassApp { exe: exe.into(), enabled: true, focus, idle };
        Config {
            look: model::Glass { enabled: true, focus: 0.9, idle: 0.8 },
            rules: GlassRules {
                apps: vec![app("Notepad.exe", -1.0, 0.5), app("league of legends.exe", -1.0, -1.0), app("vgc.exe", -1.0, -1.0)],
                allow_protected: allow,
                ..GlassRules::default()
            },
        }
    }

    #[test]
    fn who_gets_which_alpha() {
        let c = cfg(false);
        assert_eq!(target_alpha(&c, "notepad.exe", Protection::Free, true, false), Some(230));
        assert_eq!(target_alpha(&c, "notepad.exe", Protection::Free, false, false), Some(128));
        assert_eq!(target_alpha(&c, "notepad.exe", Protection::Free, false, true), Some(255));
        assert_eq!(target_alpha(&c, "other.exe", Protection::Free, true, false), None);
        assert_eq!(target_alpha(&c, "league of legends.exe", Protection::Game, true, false), None);
        assert_eq!(target_alpha(&cfg(true), "league of legends.exe", Protection::Game, true, false), Some(230));
        assert_eq!(target_alpha(&cfg(true), "vgc.exe", Protection::AntiCheat, true, false), None);
        let mut off = c;
        off.look.enabled = false;
        assert_eq!(target_alpha(&off, "notepad.exe", Protection::Free, true, false), None);
    }

    #[test]
    fn fade_eases_to_the_target() {
        let f = Fade { from: 255, to: 155, since: Instant::now(), ms: 100 };
        assert_eq!(f.at(Duration::ZERO), (255, false));
        let (mid, done) = f.at(Duration::from_millis(50));
        assert!(mid < 200 && mid > 155 && !done);
        assert_eq!(f.at(Duration::from_millis(100)), (155, true));
        assert_eq!(Fade { ms: 0, ..f }.at(Duration::ZERO), (155, true));
    }

    #[test]
    fn journal_round_trip_and_reuse_check() {
        let path = std::env::temp_dir().join(format!("mm-glass-test-{}.json", std::process::id()));
        let e = Entry {
            pid: 7,
            start_time: 99,
            hwnd: 0x1234,
            original_ex_style: 0x100,
            original_alpha: 255,
            original_flags: 0,
            original_key: 0,
            exe: "a.exe".into(),
        };
        save(&path, std::slice::from_ref(&e)).unwrap();
        assert_eq!(load(&path), vec![e.clone()]);
        let p = Proc { exe: "a.exe".into(), start: 99 };
        assert!(same_window(&e, 7, Some(&p)));
        assert!(!same_window(&e, 8, Some(&p)));
        assert!(!same_window(&e, 7, Some(&Proc { start: 100, ..p.clone() })));
        assert!(!same_window(&e, 7, None));
        save(&path, &[]).unwrap();
        assert!(!path.exists() && load(&path).is_empty());
    }
}
