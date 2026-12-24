//! The guard process: the only part of meomaybe that touches other processes' windows. It outlives a crash of the main
//! program just long enough to put everything back.
#![cfg_attr(not(windows), allow(dead_code))]
use mm_core::model::{Aura, Chibi, Glass, GlassRules, Palette, Taskbar, Trail};
use serde::{de::DeserializeOwned, Deserialize};
use serde_json::{json, Value};
use std::collections::VecDeque;

#[cfg(windows)]
pub use live::{restore_all, run, self_test};

#[derive(Debug, PartialEq)]
enum Cmd {
    Taskbar(Box<Taskbar>),
    Chibi(Chibi),
    Trail(Trail),
    Aura(Aura),
    /// Our Start menu takes the place of the one of Windows.
    Start(bool),
    Glass(Glass, GlassRules),
    Palette(Palette),
    Windows,
    Pick,
    Audio(bool),
    /// Pause or resume every animation; `None` only asks for the state.
    Perf(Option<bool>),
    /// Drag the icons on the real taskbar.
    Edit(bool),
    Restore,
    Quit,
}

#[derive(Deserialize)]
#[serde(default)]
#[derive(Default)]
struct GlassData {
    look: Glass,
    rules: GlassRules,
}

fn data<T: DeserializeOwned>(v: &mut Value) -> Result<T, String> {
    serde_json::from_value(v["data"].take()).map_err(|e| format!("Dữ liệu gửi tới bộ gác không hợp lệ: {e}"))
}

/// One line of the protocol. The id is returned even with an error so that the caller stops waiting.
fn parse(line: &str) -> Result<(Value, Cmd), (Value, String)> {
    let mut v: Value = serde_json::from_str(line.trim().trim_start_matches('\u{feff}')).map_err(|e| (Value::Null, format!("Lệnh gửi tới bộ gác không đọc được: {e}")))?;
    let id = v["id"].clone();
    let on = |v: &Value| v["data"]["on"].as_bool().ok_or_else(|| "Thiếu giá trị bật hay tắt.".to_string());
    let name = v["cmd"].as_str().unwrap_or_default().to_string();
    let cmd = match name.as_str() {
        "taskbar" => data(&mut v).map(Cmd::Taskbar),
        "chibi" => data(&mut v).map(Cmd::Chibi),
        "trail" => data(&mut v).map(Cmd::Trail),
        "aura" => data(&mut v).map(Cmd::Aura),
        "start" => on(&v).map(Cmd::Start),
        "glass" => data::<GlassData>(&mut v).map(|g| Cmd::Glass(g.look, g.rules)),
        "palette" => data(&mut v).map(Cmd::Palette),
        "windows" => Ok(Cmd::Windows),
        "pick" => Ok(Cmd::Pick),
        "audio" => on(&v).map(Cmd::Audio),
        "perf" => Ok(Cmd::Perf(v["data"]["paused"].as_bool())),
        "edit" => on(&v).map(Cmd::Edit),
        "restore" => Ok(Cmd::Restore),
        "quit" => Ok(Cmd::Quit),
        other => Err(format!("Bộ gác không biết lệnh “{other}”.")),
    };
    cmd.map(|c| (id.clone(), c)).map_err(|e| (id, e))
}

/// Commands in order, except that a newer state replaces an older one of the same kind that nobody has seen yet.
#[derive(Default)]
struct Queue(VecDeque<(Value, Cmd)>);

impl Queue {
    /// Returns the id of a command that no longer needs to run.
    fn push(&mut self, id: Value, cmd: Cmd) -> Option<Value> {
        let kind = std::mem::discriminant(&cmd);
        let state = !matches!(cmd, Cmd::Windows | Cmd::Pick | Cmd::Restore | Cmd::Quit | Cmd::Perf(None));
        // Never reach over a restore: what came before it must not come back after it.
        let from = self.0.iter().rposition(|(_, c)| matches!(c, Cmd::Restore | Cmd::Quit)).map_or(0, |i| i + 1);
        let old = (from..self.0.len()).find(|&i| state && std::mem::discriminant(&self.0[i].1) == kind && self.0[i].1 != Cmd::Perf(None));
        let dropped = old.and_then(|i| self.0.remove(i)).map(|(id, _)| id);
        self.0.push_back((id, cmd));
        dropped
    }

    fn pop(&mut self) -> Option<(Value, Cmd)> {
        self.0.pop_front()
    }
}

fn reply(id: &Value, result: Result<Value, String>) -> Value {
    match result {
        Ok(v) => json!({ "id": id, "ok": v }),
        Err(e) => json!({ "id": id, "err": e }),
    }
}

#[cfg(windows)]
mod live {
    use super::*;
    use crate::sprites::Sprites;
    use crate::startkey::{StartKey, ASKED};
    use crate::taskbar::{self, bridge, journal, win, Emit, Host};
    use crate::{audio::Loopback, glass, shell};
    use parking_lot::Mutex;
    use std::cell::RefCell;
    use std::io::{BufRead, Write};
    use std::panic::{catch_unwind, AssertUnwindSafe};
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicBool, Ordering::SeqCst};
    use std::sync::Arc;
    use std::time::{Duration, Instant};
    use windows::core::{w, GUID};
    use windows::Win32::Foundation::*;
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_APARTMENTTHREADED};
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::System::Power::{RegisterPowerSettingNotification, POWERBROADCAST_SETTING};
    use windows::Win32::System::RemoteDesktop::{WTSRegisterSessionNotification, NOTIFY_FOR_THIS_SESSION};
    use windows::Win32::System::Threading::{CreateEventW, GetCurrentProcess, GetCurrentProcessId, GetProcessTimes, OpenProcess, SetEvent, WaitForSingleObject, PROCESS_SYNCHRONIZE};
    use windows::Win32::UI::Accessibility::{SetWinEventHook, UnhookWinEvent, HWINEVENTHOOK};
    use windows::Win32::UI::HiDpi::{SetProcessDpiAwarenessContext, SetThreadDpiAwarenessContext, DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2};
    use windows::Win32::UI::WindowsAndMessaging::*;

    /// 0 = off, 1 = on, 2 = dimmed.
    const CONSOLE_DISPLAY_STATE: GUID = GUID::from_u128(0x6fe69556_704a_47a0_8f24_c28d936fda47);
    const WTS_LOCK: usize = 7;
    const WTS_UNLOCK: usize = 8;

    enum Notice {
        Hook(usize),
        TaskbarCreated,
        Display,
        Window(u64, bool),
        Locked(bool),
        ScreenOff(bool),
        SessionEnds,
        Start(usize),
    }

    thread_local! {
        /// Filled by callbacks, which may run inside any call that waits for messages; emptied by the loop only.
        static NOTICES: RefCell<Vec<Notice>> = const { RefCell::new(Vec::new()) };
        static MESSAGES: RefCell<(u32, u32)> = const { RefCell::new((0, 0)) };
    }

    fn notice(n: Notice) {
        NOTICES.with(|v| {
            if let Ok(mut v) = v.try_borrow_mut() {
                v.push(n);
            }
        });
    }

    unsafe extern "system" fn window_proc(h: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
        let (created, hook) = MESSAGES.with(|m| m.try_borrow().map_or((0, 0), |m| *m));
        match msg {
            _ if msg == created && msg != 0 => notice(Notice::TaskbarCreated),
            _ if msg == hook && msg != 0 => notice(Notice::Hook(wp.0)),
            ASKED => notice(Notice::Start(wp.0)),
            WM_DISPLAYCHANGE => notice(Notice::Display),
            WM_WTSSESSION_CHANGE if wp.0 == WTS_LOCK || wp.0 == WTS_UNLOCK => notice(Notice::Locked(wp.0 == WTS_LOCK)),
            WM_POWERBROADCAST if wp.0 == PBT_POWERSETTINGCHANGE as usize && lp.0 != 0 => {
                // SAFETY: for this message the system passes a valid POWERBROADCAST_SETTING.
                let s = unsafe { &*(lp.0 as *const POWERBROADCAST_SETTING) };
                if s.PowerSetting == CONSOLE_DISPLAY_STATE {
                    notice(Notice::ScreenOff(s.Data[0] == 0));
                }
            }
            WM_ENDSESSION if wp.0 != 0 => {
                // The process may be ended as soon as this returns.
                let _ = catch_unwind(|| taskbar::restore_file(&journal::journal_path()));
                notice(Notice::SessionEnds);
            }
            _ => {}
        }
        unsafe { DefWindowProcW(h, msg, wp, lp) }
    }

    unsafe extern "system" fn on_event(_: HWINEVENTHOOK, event: u32, h: HWND, object: i32, _: i32, _: u32, _: u32) {
        if object == OBJID_WINDOW.0 && !h.is_invalid() {
            notice(Notice::Window(win::id(h), event == EVENT_SYSTEM_FOREGROUND || event == EVENT_OBJECT_UNCLOAKED));
        }
    }

    /// A hidden top-level window: only those receive broadcasts such as `TaskbarCreated`.
    fn hidden_window() -> Result<HWND, String> {
        let (created, hook) = (win::message("TaskbarCreated"), win::message(taskbar::protocol::MSG_NOTIFY));
        MESSAGES.with(|m| *m.borrow_mut() = (created, hook));
        let class = w!("meomaybe-guard");
        unsafe {
            let inst: HINSTANCE = GetModuleHandleW(None).map_err(|e| e.message())?.into();
            RegisterClassW(&WNDCLASSW { lpfnWndProc: Some(window_proc), hInstance: inst, lpszClassName: class, ..Default::default() });
            let h = CreateWindowExW(WS_EX_TOOLWINDOW, class, w!("meomaybe"), WS_POPUP, 0, 0, 0, 0, None, None, Some(inst), None).map_err(|e| e.message())?;
            for m in [created, hook, ASKED] {
                // Explorer runs with fewer rights when meomaybe was started as administrator.
                let _ = ChangeWindowMessageFilterEx(h, m, MSGFLT_ALLOW, None);
            }
            let _ = WTSRegisterSessionNotification(h, NOTIFY_FOR_THIS_SESSION);
            let _ = RegisterPowerSettingNotification(HANDLE(h.0), &CONSOLE_DISPLAY_STATE, DEVICE_NOTIFY_WINDOW_HANDLE);
            Ok(h)
        }
    }

    /// An auto-reset event any thread may set. Lives as long as the process.
    #[derive(Clone, Copy)]
    struct Wake(isize);

    impl Wake {
        fn new() -> Result<Wake, String> {
            unsafe { CreateEventW(None, false, false, None) }.map(|h| Wake(h.0 as isize)).map_err(|e| e.message())
        }
        fn handle(self) -> HANDLE {
            HANDLE(self.0 as *mut _)
        }
        fn set(self) {
            let _ = unsafe { SetEvent(self.handle()) };
        }
    }

    /// One JSON object per line. A closed pipe is not an error here: the parent watch deals with it.
    fn say(v: &Value) {
        let mut out = std::io::stdout().lock();
        let _ = out.write_all(format!("{v}\n").as_bytes()).and_then(|()| out.flush());
    }

    fn emitter() -> Emit {
        Arc::new(|ev, data| say(&json!({ "ev": ev, "data": data })))
    }

    #[derive(Default)]
    struct Inbox {
        queue: Queue,
        closed: bool,
    }

    fn read_commands(inbox: Arc<Mutex<Inbox>>, wake: Wake) {
        std::thread::spawn(move || {
            let mut input = std::io::stdin().lock();
            let mut line = Vec::new();
            loop {
                line.clear();
                match input.read_until(b'\n', &mut line) {
                    Ok(0) | Err(_) => break,
                    Ok(_) => {}
                }
                let text = String::from_utf8_lossy(&line);
                if text.trim().is_empty() {
                    continue;
                }
                match parse(&text) {
                    Ok((id, cmd)) => {
                        if let Some(old) = inbox.lock().queue.push(id, cmd) {
                            say(&reply(&old, Ok(json!({ "replaced": true }))));
                        }
                        wake.set();
                    }
                    Err((id, e)) => say(&reply(&id, Err(e))),
                }
            }
            inbox.lock().closed = true;
            wake.set();
        });
    }

    #[derive(Default)]
    struct Heard {
        bins: Option<[f32; 48]>,
    }

    struct Ears {
        /// The main program listens too.
        shared: Arc<AtomicBool>,
        heard: Arc<Mutex<Heard>>,
        device: Option<Loopback>,
        retry: Option<Instant>,
        wake: Wake,
    }

    impl Ears {
        /// Opens or closes the speakers' loopback. A failure is told once and tried again later.
        fn listen(&mut self, wanted: bool, emit: &Emit) {
            if !wanted {
                self.device = None;
                self.retry = None;
            } else if self.device.is_none() && self.retry.is_none_or(|t| t <= Instant::now()) {
                let (shared, heard, wake, tell) = (self.shared.clone(), self.heard.clone(), self.wake, emit.clone());
                let started = Loopback::start(move |bins, level, bass| {
                    if shared.load(SeqCst) {
                        tell("audio", json!({ "bins": bins.as_slice(), "level": level, "bass": bass }));
                    }
                    heard.lock().bins = Some(*bins);
                    wake.set();
                });
                match started {
                    Ok(d) => self.device = Some(d),
                    Err(e) => {
                        if self.retry.is_none() {
                            emit("error", json!({ "text": e }));
                        }
                        self.retry = Some(Instant::now() + Duration::from_secs(10));
                    }
                }
            }
        }
    }

    struct Guard {
        emit: Emit,
        host: Host,
        sprites: Sprites,
        keys: StartKey,
        glass: Arc<glass::Glass>,
        ears: Ears,
        palette: Palette,
        taskbar: Taskbar,
        ours: [u32; 2],
        film: Option<taskbar::plan::Rect>,
        look: Instant,
        locked: bool,
        dark: bool,
        paused: bool,
        ending: bool,
    }

    impl Guard {
        /// Runs one command; `true` ends the process.
        fn obey(&mut self, id: Value, cmd: Cmd) -> bool {
            // Lets the test prove that a bug in here still gives the taskbar back. Not in release builds.
            assert!(!(cfg!(debug_assertions) && cmd == Cmd::Perf(None) && std::env::var_os("MM_PANIC").is_some()), "asked to");
            let result = match cmd {
                Cmd::Taskbar(t) => {
                    self.taskbar = *t;
                    self.host.apply(&self.taskbar, &self.palette)
                }
                Cmd::Palette(p) => {
                    self.sprites.set_palette(&p);
                    self.palette = p;
                    if self.host.is_on() { self.host.apply(&self.taskbar, &self.palette) } else { Ok(Value::Null) }
                }
                Cmd::Chibi(c) => self.sprites.set_chibi(&c),
                Cmd::Trail(t) => self.sprites.set_trail(&t),
                Cmd::Aura(a) => self.sprites.set_aura(&a),
                Cmd::Start(on) => self.keys.set(on).map(|()| Value::Null),
                Cmd::Glass(look, rules) => {
                    self.glass.apply(&look, &rules);
                    Ok(Value::Null)
                }
                Cmd::Windows => Ok(self.glass.windows()),
                Cmd::Pick => {
                    // Waits for the user's click, so not on this thread.
                    let glass = self.glass.clone();
                    std::thread::spawn(move || say(&reply(&id, Ok(glass.pick()))));
                    return false;
                }
                Cmd::Audio(on) => {
                    self.ears.shared.store(on, SeqCst);
                    Ok(Value::Null)
                }
                Cmd::Perf(p) => {
                    self.paused = p.unwrap_or(self.paused);
                    self.idle();
                    Ok(json!({ "paused": self.paused, "locked": self.locked, "display": !self.dark, "fullscreen": self.film.is_some(), "taskbar": self.host.is_on(), "cpuMs": cpu_ms() }))
                }
                Cmd::Edit(on) => {
                    if self.host.is_on() || !on {
                        self.host.set_live_edit(on);
                        Ok(json!({ "on": on }))
                    } else {
                        Err("Hãy bật taskbar của meomaybe trước khi kéo cụm biểu tượng.".into())
                    }
                }
                Cmd::Restore | Cmd::Quit => {
                    let quit = cmd == Cmd::Quit;
                    let r = self.put_back();
                    say(&reply(&id, r.map(|()| json!({ "restored": true }))));
                    return quit;
                }
            };
            say(&reply(&id, result));
            false
        }

        fn put_back(&mut self) -> Result<(), String> {
            self.taskbar.enabled = false;
            self.sprites.clear();
            let _ = self.keys.set(false);
            let r = self.host.restore();
            self.glass.restore();
            r
        }

        fn idle(&mut self) {
            let idle = self.locked || self.dark || self.paused;
            self.host.set_idle(idle);
            self.sprites.set_idle(idle);
        }

        fn see(&mut self) {
            self.look = Instant::now() + Duration::from_millis(if self.sprites.shown() { 400 } else { 1000 });
            // A new Explorer has new threads; a failure was told when it was switched on.
            let _ = self.keys.look();
            let film = win::fullscreen_monitor(&self.ours);
            if film != self.film {
                self.film = film;
                (self.emit)("fullscreen", json!({ "on": film.is_some(), "rect": film.map(|r| [r.left, r.top, r.right, r.bottom]) }));
                self.host.set_film(film);
                self.sprites.set_film(film);
            }
        }

        fn react(&mut self, n: Notice) -> bool {
            match n {
                Notice::Hook(code) => self.host.on_hook(code),
                Notice::TaskbarCreated => self.host.on_taskbar_created(),
                Notice::Start(what) => {
                    let bar = win::main_tray().and_then(win::bar);
                    let button = win::main_tray().and_then(|t| win::children(Some(t), w!("Start")).into_iter().next()).filter(|h| win::visible(*h)).and_then(win::rect);
                    let flat = |r: taskbar::plan::Rect| json!([r.left, r.top, r.right, r.bottom]);
                    (self.emit)("start", json!({ "search": what == 2, "bar": bar.map(|b| flat(b.rect)), "monitor": bar.map(|b| flat(b.monitor)), "edge": bar.map(|b| b.edge()), "dpi": bar.map(|b| b.dpi), "button": button.map(flat), "islands": self.host.strip().map(|s| s.islands.into_iter().map(flat).collect::<Vec<_>>()) }));
                }
                Notice::Display => {
                    (self.emit)("display", Value::Null);
                    self.host.on_display_changed();
                    self.look = Instant::now();
                }
                Notice::Window(h, shown) => {
                    self.see();
                    self.host.on_window(win::hwnd(h), shown);
                }
                Notice::Locked(v) => {
                    self.locked = v;
                    self.idle();
                }
                Notice::ScreenOff(v) => {
                    self.dark = v;
                    self.idle();
                }
                Notice::SessionEnds => {
                    self.ending = true;
                    return true;
                }
            }
            false
        }

        fn next_due(&self) -> Instant {
            [self.host.next_due(), self.sprites.next_due(), self.ears.retry].into_iter().flatten().fold(self.look, Instant::min)
        }
    }

    /// Processor time this process has used so far.
    fn cpu_ms() -> u64 {
        let (mut begin, mut end, mut kernel, mut user) = Default::default();
        let _ = unsafe { GetProcessTimes(GetCurrentProcess(), &mut begin, &mut end, &mut kernel, &mut user) };
        let ms = |t: FILETIME| (((t.dwHighDateTime as u64) << 32) | t.dwLowDateTime as u64) / 10_000;
        ms(kernel) + ms(user)
    }

    fn data_dir() -> PathBuf {
        let exe = std::env::current_exe().ok().and_then(|p| Some(p.parent()?.to_path_buf())).unwrap_or_default();
        std::env::var_os("MEOMAYBE_DATA")
            .map(PathBuf::from)
            .into_iter()
            .chain([exe.join("data"), exe.join("resources").join("data")])
            .find(|p| p.is_dir())
            .unwrap_or_else(|| exe.join("data"))
    }

    fn glass_journal() -> PathBuf {
        journal::cache_dir().join("glass.json")
    }

    /// Every rectangle below is in physical pixels, on every monitor.
    fn physical_pixels() {
        unsafe {
            let _ = SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
            SetThreadDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
        }
    }

    fn serve(parent_pid: u32) -> Result<(), String> {
        // Gone already: whatever it left behind was restored by the caller.
        let Ok(parent) = (unsafe { OpenProcess(PROCESS_SYNCHRONIZE, false, parent_pid) }) else { return Ok(()) };
        let _ = unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) };
        let emit = emitter();
        let window = hidden_window()?;
        let hooks = [(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND), (EVENT_SYSTEM_MINIMIZESTART, EVENT_SYSTEM_MINIMIZEEND), (EVENT_OBJECT_UNCLOAKED, EVENT_OBJECT_UNCLOAKED)]
            .map(|(a, b)| unsafe { SetWinEventHook(a, b, None, Some(on_event), 0, 0, WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS) });
        let wake = Wake::new()?;
        let inbox = Arc::new(Mutex::new(Inbox::default()));
        let tell = emit.clone();
        let data = data_dir();
        let mut g = Guard {
            host: Host::new(window, journal::journal_path(), data.join("taskbar"), emit.clone()),
            sprites: Sprites::new(&data),
            keys: StartKey::default(),
            glass: Arc::new(glass::Glass::new(glass_journal(), move |v| tell("glass", v))),
            ears: Ears { shared: Arc::default(), heard: Arc::default(), device: None, retry: None, wake },
            emit,
            palette: Palette::default(),
            taskbar: Taskbar::default(),
            ours: [unsafe { GetCurrentProcessId() }, parent_pid],
            film: None,
            look: Instant::now(),
            locked: false,
            dark: false,
            paused: false,
            ending: false,
        };
        read_commands(inbox.clone(), wake);

        'run: loop {
            let mut handles = vec![parent, wake.handle()];
            handles.extend(g.host.explorer_handle());
            let wait = g.next_due().saturating_duration_since(Instant::now()).as_micros().div_ceil(1000).min(60_000) as u32;
            let r = unsafe { MsgWaitForMultipleObjectsEx(Some(&handles), wait, QS_ALLINPUT, MWMO_INPUTAVAILABLE) };
            match r.0.wrapping_sub(WAIT_OBJECT_0.0) {
                0 => break 'run,
                2 if handles.len() == 3 => g.host.on_explorer_gone(),
                _ => {}
            }
            let mut msg = MSG::default();
            while unsafe { PeekMessageW(&mut msg, None, 0, 0, PM_REMOVE) }.as_bool() {
                unsafe {
                    let _ = TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
            }
            for n in NOTICES.with(|v| std::mem::take(&mut *v.borrow_mut())) {
                if g.react(n) {
                    break 'run;
                }
            }
            loop {
                let next = inbox.lock().queue.pop();
                let Some((id, cmd)) = next else { break };
                if g.obey(id, cmd) {
                    break 'run;
                }
            }
            if inbox.lock().closed {
                break 'run;
            }
            let bins = g.ears.heard.lock().bins.take();
            if let Some(b) = bins {
                g.host.set_sound(&b);
                g.sprites.set_sound(&b);
            }
            if Instant::now() >= g.look {
                g.see();
            }
            g.host.tick();
            let strip = g.host.strip();
            g.sprites.tick(strip);
            let wanted = g.ears.shared.load(SeqCst) || g.host.wants_sound() || g.sprites.wants_sound();
            g.ears.listen(wanted, &g.emit);
        }
        for h in hooks {
            let _ = unsafe { UnhookWinEvent(h) };
        }
        let r = g.put_back();
        // SAFETY: the handle was opened above and stays open for the life of the process.
        if unsafe { WaitForSingleObject(parent, 0) } == WAIT_OBJECT_0 {
            // Killed rather than closed: its last wallpaper frame is still on the desktop.
            crate::wallpaper::refresh_desktop();
        }
        if g.ending { return Err(SESSION_ENDS.into()) }
        r
    }

    const SESSION_ENDS: &str = "session ends";

    /// `meomaybe.exe --guard <pid>`: returns the exit code after everything has been put back.
    pub fn run(parent_pid: u32) -> i32 {
        physical_pixels();
        let left = journal::journal_path();
        if let Err(e) = if taskbar::only_edge(&left).is_some() { Ok(true) } else { taskbar::restore_file(&left) } {
            emitter()("error", json!({ "text": e }));
        }
        match catch_unwind(AssertUnwindSafe(|| serve(parent_pid))) {
            Ok(Ok(())) => 0,
            // The shell knows this code: Windows is signing out, start nothing again.
            Ok(Err(e)) if e == SESSION_ENDS => 10,
            Ok(Err(e)) => {
                emitter()("error", json!({ "text": e }));
                1
            }
            Err(_) => {
                restore_all(false);
                emitter()("error", json!({ "text": "Bộ gác gặp lỗi và đã trả taskbar về như cũ." }));
                1
            }
        }
    }

    /// `meomaybe.exe --restore`, in a process of its own: works from the journals on disk.
    pub fn restore_all(update: bool) -> i32 {
        physical_pixels();
        let windows = glass::restore_journal(glass_journal());
        let bar = if update { taskbar::restore_for_update(&journal::journal_path()) } else { taskbar::restore_file(&journal::journal_path()) };
        crate::wallpaper::refresh_desktop();
        i32::from(windows != 0 || bar.is_err())
    }

    /// `meomaybe.exe --self-test`: looks, changes nothing.
    pub fn self_test() -> Value {
        physical_pixels();
        let tray = win::main_tray();
        let bar = tray.and_then(win::bar);
        let dll = bridge::dll_parity();
        let os = shell::os_check();
        let old = shell::processes().values().any(|p| p.exe == "meomaybe-engine.exe");
        let ok = dll.is_ok() && os.is_ok() && bar.is_some() && !old;
        json!({
            "ok": ok,
            "os": os.as_ref().map_or_else(|e| json!({ "err": e }), |o| json!(o)),
            "hook": dll.map_or_else(|e| json!({ "err": e }), |()| json!({ "protocol": taskbar::protocol::VERSION, "sha256": taskbar::protocol::DLL_SHA256 })),
            "taskbar": bar.map(|b| json!({ "rect": [b.rect.left, b.rect.top, b.rect.right, b.rect.bottom], "dpi": b.dpi, "edge": b.edge(), "secondary": win::secondary_trays().len() })),
            "oldEngine": old,
            "journal": journal::journal_path().exists(),
            "data": data_dir(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn cmd(line: &str) -> Result<(Value, Cmd), (Value, String)> {
        parse(line)
    }

    #[test]
    fn reads_every_command() {
        let (id, c) = cmd(r#"{"id":7,"cmd":"taskbar","data":{"enabled":true,"height":40}}"#).unwrap();
        assert_eq!(id, 7);
        assert!(matches!(c, Cmd::Taskbar(t) if t.enabled && t.height == 40.0 && t.hug));
        assert!(matches!(cmd(r#"{"id":1,"cmd":"glass","data":{"look":{"enabled":true},"rules":{}}}"#).unwrap().1, Cmd::Glass(g, _) if g.enabled));
        assert_eq!(cmd("\u{feff}{\"id\":1,\"cmd\":\"audio\",\"data\":{\"on\":true}}\r\n").unwrap().1, Cmd::Audio(true));
        assert_eq!(cmd(r#"{"id":1,"cmd":"perf"}"#).unwrap().1, Cmd::Perf(None));
        assert_eq!(cmd(r#"{"id":1,"cmd":"perf","data":{"paused":true}}"#).unwrap().1, Cmd::Perf(Some(true)));
    }

    #[test]
    fn a_bad_line_never_panics_and_keeps_its_id() {
        for (line, id) in [("{", Value::Null), ("[]", Value::Null), ("5", Value::Null), (r#"{"id":3}"#, json!(3)), (r#"{"id":4,"cmd":"taskbar","data":{"enabled":"x"}}"#, json!(4)), (r#"{"id":5,"cmd":"audio"}"#, json!(5))] {
            let e = cmd(line).unwrap_err();
            assert_eq!(e.0, id, "{line}");
            assert!(!e.1.is_empty());
        }
    }

    #[test]
    fn latest_state_wins_but_never_over_a_restore() {
        let bar = |h: f32| Cmd::Taskbar(Box::new(Taskbar { height: h, ..Default::default() }));
        let mut q = Queue::default();
        assert_eq!(q.push(json!(1), bar(40.0)), None);
        assert_eq!(q.push(json!(2), Cmd::Audio(true)), None);
        assert_eq!(q.push(json!(3), bar(41.0)), Some(json!(1)));
        assert_eq!(q.push(json!(4), Cmd::Restore), None);
        assert_eq!(q.push(json!(5), bar(42.0)), None);
        assert_eq!(q.push(json!(6), Cmd::Windows), None);
        assert_eq!(q.push(json!(7), Cmd::Windows), None);
        assert_eq!(q.push(json!(8), bar(43.0)), Some(json!(5)));
        let order: Vec<Value> = std::iter::from_fn(|| q.pop()).map(|(id, _)| id).collect();
        assert_eq!(order, [2, 3, 4, 6, 7, 8].map(|i| json!(i)));
    }
}
