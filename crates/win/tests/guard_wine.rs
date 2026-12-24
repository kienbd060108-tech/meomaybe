//! End to end under Wine: a stand-in explorer.exe with the window tree of a Windows 10 taskbar, the real hook DLL inside it,
//! and the real guard in a process of its own. Run with `xvfb-run -a wine-clean guard_wine-*.exe --test-threads=1`.
#![cfg(windows)]
use mm_win::taskbar::{bridge, journal, win};
use serde_json::{json, Value};
use std::cell::Cell;
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::mpsc::{channel, Receiver};
use std::sync::{Mutex, MutexGuard};
use std::time::{Duration, Instant};
use windows::core::*;
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Gdi::*;
use windows::Win32::System::Com::*;
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::System::Threading::{GetCurrentProcessId, INFINITE};
use windows::Win32::System::Variant::VARIANT;
use windows::Win32::UI::Accessibility::*;
use windows::Win32::UI::WindowsAndMessaging::*;

const SET_BUTTONS: u32 = WM_APP + 1;
/// Screen x where the buttons really start, and where the last one that fits ends.
const FIRST_X: u32 = WM_APP + 2;
const LAST_X: u32 = WM_APP + 3;

// ---------------------------------------------------------------- the stand-in Explorer

thread_local! {
    static BUTTONS: Cell<i32> = const { Cell::new(4) };
    static LAID: Cell<(i32, i32)> = const { Cell::new((0, i32::MAX)) };
}

/// Like Explorer, buttons only move when one comes or goes or the theme changes: not whenever somebody asks for the
/// client rectangle, and not for a new size or a settings broadcast either. Measured on Windows 10 22H2.
fn lay_out(list: HWND) {
    let mut c = RECT::default();
    let _ = unsafe { GetClientRect(list, &mut c) };
    LAID.set((c.left + 3, c.right));
}

fn fitting() -> i32 {
    BUTTONS.get().min((LAID.get().1 - LAID.get().0) / 48)
}

fn number(v: &VARIANT) -> i32 {
    // SAFETY: the hook only passes VT_I4 children.
    unsafe { v.Anonymous.Anonymous.Anonymous.lVal }
}

/// The button strip as Windows 10 reports it: a toolbar whose children are plain numbers.
#[implement(IAccessible)]
struct Buttons(HWND);

impl IDispatch_Impl for Buttons_Impl {
    fn GetTypeInfoCount(&self) -> Result<u32> {
        Ok(0)
    }
    fn GetTypeInfo(&self, _: u32, _: u32) -> Result<ITypeInfo> {
        Err(E_NOTIMPL.into())
    }
    fn GetIDsOfNames(&self, _: *const GUID, _: *const PCWSTR, _: u32, _: u32, _: *mut i32) -> Result<()> {
        Err(E_NOTIMPL.into())
    }
    fn Invoke(&self, _: i32, _: *const GUID, _: u32, _: DISPATCH_FLAGS, _: *const DISPPARAMS, _: *mut VARIANT, _: *mut EXCEPINFO, _: *mut u32) -> Result<()> {
        Err(E_NOTIMPL.into())
    }
}

#[allow(non_snake_case)]
impl IAccessible_Impl for Buttons_Impl {
    fn accParent(&self) -> Result<IDispatch> {
        Err(E_NOTIMPL.into())
    }
    fn accChildCount(&self) -> Result<i32> {
        Ok(BUTTONS.get())
    }
    fn get_accChild(&self, _: &VARIANT) -> Result<IDispatch> {
        Err(E_NOTIMPL.into())
    }
    fn get_accName(&self, _: &VARIANT) -> Result<BSTR> {
        Err(E_NOTIMPL.into())
    }
    fn get_accValue(&self, _: &VARIANT) -> Result<BSTR> {
        Err(E_NOTIMPL.into())
    }
    fn get_accDescription(&self, _: &VARIANT) -> Result<BSTR> {
        Err(E_NOTIMPL.into())
    }
    fn get_accRole(&self, child: &VARIANT) -> Result<VARIANT> {
        Ok(VARIANT::from(if number(child) == 0 { 22 } else { 43 }))
    }
    fn get_accState(&self, _: &VARIANT) -> Result<VARIANT> {
        Ok(VARIANT::from(0))
    }
    fn get_accHelp(&self, _: &VARIANT) -> Result<BSTR> {
        Err(E_NOTIMPL.into())
    }
    fn get_accHelpTopic(&self, _: *mut BSTR, _: &VARIANT) -> Result<i32> {
        Err(E_NOTIMPL.into())
    }
    fn get_accKeyboardShortcut(&self, _: &VARIANT) -> Result<BSTR> {
        Err(E_NOTIMPL.into())
    }
    fn accFocus(&self) -> Result<VARIANT> {
        Err(E_NOTIMPL.into())
    }
    fn accSelection(&self) -> Result<VARIANT> {
        Err(E_NOTIMPL.into())
    }
    fn get_accDefaultAction(&self, _: &VARIANT) -> Result<BSTR> {
        Err(E_NOTIMPL.into())
    }
    fn accSelect(&self, _: i32, _: &VARIANT) -> Result<()> {
        Err(E_NOTIMPL.into())
    }
    fn accLocation(&self, x: *mut i32, y: *mut i32, w: *mut i32, h: *mut i32, child: &VARIANT) -> Result<()> {
        let mut r = RECT::default();
        unsafe {
            GetWindowRect(self.0, &mut r)?;
            if number(child) > fitting() {
                return Err(E_FAIL.into());
            }
            *x = r.left + LAID.get().0 + (number(child) - 1) * 48;
            *y = r.top;
            *w = 48;
            *h = r.bottom - r.top;
        }
        Ok(())
    }
    fn accNavigate(&self, _: i32, _: &VARIANT) -> Result<VARIANT> {
        Err(E_NOTIMPL.into())
    }
    fn accHitTest(&self, _: i32, _: i32) -> Result<VARIANT> {
        Err(E_NOTIMPL.into())
    }
    fn accDoDefaultAction(&self, _: &VARIANT) -> Result<()> {
        Err(E_NOTIMPL.into())
    }
    fn put_accName(&self, _: &VARIANT, _: &BSTR) -> Result<()> {
        Err(E_NOTIMPL.into())
    }
    fn put_accValue(&self, _: &VARIANT, _: &BSTR) -> Result<()> {
        Err(E_NOTIMPL.into())
    }
}

unsafe extern "system" fn fake_proc(h: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    unsafe {
        match msg {
            WM_GETOBJECT if lp.0 as i32 == OBJID_CLIENT.0 && class(h) == "MSTaskListWClass" => {
                let acc: IAccessible = Buttons(h).into();
                return LresultFromObject(&IAccessible::IID, wp, &acc);
            }
            SET_BUTTONS => {
                // Late: the buttons turn up after the last question for the client rectangle.
                if lp.0 == 1 {
                    lay_out(h);
                }
                BUTTONS.set(wp.0 as i32);
                if lp.0 == 0 {
                    lay_out(h);
                }
                return LRESULT(1);
            }
            FIRST_X | LAST_X => {
                let mut r = RECT::default();
                let _ = GetWindowRect(h, &mut r);
                return LRESULT((r.left + LAID.get().0 + if msg == LAST_X { fitting() * 48 } else { 0 }) as isize);
            }
            WM_THEMECHANGED if class(h) == "MSTaskListWClass" => lay_out(h),
            WM_PAINT if class(h) == "MSTaskListWClass" => {
                let mut c = RECT::default();
                let _ = GetClientRect(h, &mut c);
            }
            // The bar follows the pointer, not the rectangle it is offered.
            // Busy, it stays where it is.
            WM_MOVING if !GetPropW(h, w!("busy")).is_invalid() => {
                let _ = GetWindowRect(h, lp.0 as *mut RECT);
                return LRESULT(1);
            }
            WM_MOVING => {
                let mut p = POINT::default();
                let _ = GetCursorPos(&mut p);
                let (w, sh) = (GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN));
                let top = p.y < sh / 2;
                *(lp.0 as *mut RECT) = if top { RECT { left: 0, top: 0, right: w, bottom: 40 } } else { RECT { left: 0, top: sh - 40, right: w, bottom: sh } };
                return LRESULT(1);
            }
            // Whole rows of 40 pixels, like Explorer.
            WM_SIZING => {
                let r = &mut *(lp.0 as *mut RECT);
                let rows = ((r.bottom - r.top + 20) / 40).max(1);
                r.top = r.bottom - rows * 40;
                return LRESULT(1);
            }
            WM_ERASEBKGND => return LRESULT(1),
            _ => {}
        }
        DefWindowProcW(h, msg, wp, lp)
    }
}

fn class(h: HWND) -> String {
    let mut b = [0u16; 128];
    let n = unsafe { GetClassNameW(h, &mut b) };
    String::from_utf16_lossy(&b[..n as usize])
}

fn make(parent: Option<HWND>, class: &str, title: &str, r: [i32; 4], shown: bool) -> HWND {
    unsafe {
        let inst: HINSTANCE = GetModuleHandleW(None).unwrap().into();
        let name = HSTRING::from(class);
        RegisterClassW(&WNDCLASSW { lpfnWndProc: Some(fake_proc), hInstance: inst, lpszClassName: PCWSTR(name.as_ptr()), ..Default::default() });
        let style = if parent.is_some() { WS_CHILD | WS_CLIPSIBLINGS } else { WS_POPUP | WS_CLIPCHILDREN };
        let ex = if parent.is_some() { WINDOW_EX_STYLE(0) } else { WS_EX_TOPMOST | WS_EX_TOOLWINDOW };
        let shown = if shown { WS_VISIBLE } else { WINDOW_STYLE(0) };
        CreateWindowExW(ex, &name, &HSTRING::from(title), style | shown, r[0], r[1], r[2], r[3], parent, None, Some(inst), None).unwrap()
    }
}

#[test]
#[ignore = "a role started by the other tests"]
fn role_explorer() {
    unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let (w, h) = (GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN));
        let tray = make(None, "Shell_TrayWnd", "", [0, h - 40, w, 40], true);
        let c = |p, class: &str, title: &str, x, w, shown| make(Some(p), class, title, [x, 0, w, 40], shown);
        c(tray, "Start", "Start", 0, 48, true);
        c(tray, "TrayButton", "Type here to search", 48, 48, true);
        c(tray, "TrayDummySearchControl", "", 48, 0, false);
        c(tray, "TrayButton", "Task View", 96, 48, true);
        let rebar = c(tray, "ReBarWindow32", "", 144, w - 144 - 300, true);
        let sw = c(rebar, "MSTaskSwWClass", "Running applications", 0, w - 444, true);
        c(sw, "MSTaskListWClass", "Running applications", 0, w - 444, true);
        c(tray, "DynamicContent2", "", w - 300, 60, true);
        let notify = c(tray, "TrayNotifyWnd", "", w - 240, 240, true);
        c(notify, "SysPager", "", 0, 80, true);
        c(notify, "TrayInputIndicatorWClass", "", 80, 0, false);
        c(notify, "TrayClockWClass", "", 80, 90, true);
        c(notify, "TrayButton", "Action Center", 170, 60, true);
        c(notify, "TrayShowDesktopButtonWClass", "", 230, 10, true);
        let second = make(None, "Shell_SecondaryTrayWnd", "", [0, 0, w, 40], true);
        c(second, "Start", "Start", 0, 48, true);
        let band = c(second, "WorkerW", "", 48, w - 148, true);
        c(band, "MSTaskListWClass", "", 0, w - 148, true);
        c(second, "ClockButton", "", w - 100, 100, true);
        let _ = PostMessageW(Some(HWND_BROADCAST), RegisterWindowMessageW(w!("TaskbarCreated")), WPARAM(0), LPARAM(0));
        let mut m = MSG::default();
        // Windows drops the reference it took for a hook once the hook is removed; Wine never does. Drop it in its place,
        // or no DLL loaded by SetWindowsHookEx could ever leave this process.
        let mut dropped = false;
        while GetMessageW(&mut m, None, 0, 0).as_bool() {
            match GetModuleHandleW(w!("meomaybe-hook.dll")) {
                Ok(dll) if !dropped => {
                    let _ = FreeLibrary(dll);
                    dropped = true;
                    if std::env::var_os("MM_REFS").is_some() {
                        eprintln!("one reference dropped, still loaded: {}", GetModuleHandleW(w!("meomaybe-hook.dll")).is_ok());
                    }
                }
                Ok(_) => {}
                Err(_) => dropped = false,
            }
            DispatchMessageW(&m);
        }
    }
}

#[test]
#[ignore = "a role started by the other tests"]
fn role_guard() {
    let parent = std::env::var("MM_PARENT").unwrap().parse().unwrap();
    let code = mm_win::guard::run(parent);
    std::process::exit(code);
}

#[test]
#[ignore = "a role started by the other tests"]
fn role_restore() {
    std::process::exit(mm_win::guard::restore_all(std::env::var_os("MM_UPDATE").is_some()));
}

#[test]
#[ignore = "a role started by the other tests"]
fn role_sleep() {
    unsafe { windows::Win32::System::Threading::Sleep(INFINITE) };
}

#[test]
#[ignore = "a role started by the other tests"]
fn role_start_menu() {
    unsafe {
        let (w, h) = (GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN));
        make(None, "Windows.UI.Core.CoreWindow", "Start", [0, 0, w, h], true);
        let mut m = MSG::default();
        while GetMessageW(&mut m, None, 0, 0).as_bool() {
            DispatchMessageW(&m);
        }
    }
}

// ---------------------------------------------------------------- the stage

struct Role(Child);

impl Drop for Role {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

fn role_of(exe: &Path, name: &str, home: &Path, parent: u32) -> Command {
    let mut c = Command::new(exe);
    c.args([name, "--exact", "--ignored", "--nocapture"]).env("LOCALAPPDATA", home).env("MEOMAYBE_DATA", concat!(env!("CARGO_MANIFEST_DIR"), "/../../data")).env("MM_PARENT", parent.to_string());
    c
}

fn me() -> PathBuf {
    std::env::current_exe().unwrap()
}

struct Stage {
    home: PathBuf,
    explorer: Option<Role>,
    _one: MutexGuard<'static, ()>,
}

fn wait<T>(what: &str, mut f: impl FnMut() -> Option<T>) -> T {
    let begin = Instant::now();
    loop {
        if let Some(v) = f() {
            return v;
        }
        assert!(begin.elapsed() < Duration::from_secs(12), "timed out: {what}");
        std::thread::sleep(Duration::from_millis(20));
    }
}

impl Stage {
    fn new(name: &str) -> Stage {
        static ONE: Mutex<()> = Mutex::new(());
        let one = ONE.lock().unwrap_or_else(|e| e.into_inner());
        let home = std::env::temp_dir().join(format!("mm-{name}-{}", unsafe { GetCurrentProcessId() }));
        let _ = std::fs::remove_dir_all(&home);
        std::fs::create_dir_all(&home).unwrap();
        // A run that was cut short must not become the "original" of this one.
        win::set_dword(win::ADVANCED, "TaskbarSmallIcons", None);
        win::set_dword(win::ADVANCED, "TaskbarSizeMove", Some(0));
        let mut s = Stage { home, explorer: None, _one: one };
        s.start_explorer();
        s
    }
    fn start_explorer(&mut self) {
        let c = role_of(&me(), "role_explorer", &self.home, 0).stdout(Stdio::null()).spawn().unwrap();
        let pid = c.id();
        self.explorer = Some(Role(c));
        wait("the fake taskbar", || (self.tray_opt()? != HWND::default() && pid_of(self.tray_opt()?) == pid && win::descendants(self.tray_opt()?).len() == 14).then_some(()));
        wait("the second bar", || win::secondary_trays().iter().any(|h| win::descendants(*h).len() == 4).then_some(()));
    }
    fn tray_opt(&self) -> Option<HWND> {
        win::main_tray()
    }
    fn tray(&self) -> HWND {
        win::main_tray().unwrap()
    }
    fn pid(&self) -> u32 {
        self.explorer.as_ref().unwrap().0.id()
    }
    fn child(&self, class_name: &str) -> HWND {
        win::descendants(self.tray()).into_iter().find(|h| class(*h) == class_name).unwrap()
    }
    fn journal(&self) -> PathBuf {
        self.home.join("meomaybe7").join("taskbar.json")
    }
    fn guard(&self, parent: u32) -> Guard {
        let mut c = role_of(&me(), "role_guard", &self.home, parent).stdin(Stdio::piped()).stdout(Stdio::piped()).spawn().unwrap();
        let (tx, rx) = channel();
        let out = c.stdout.take().unwrap();
        std::thread::spawn(move || {
            for line in BufReader::new(out).lines().map_while(std::result::Result::ok) {
                // libtest prints its own banner on the same pipe.
                if let Some(at) = line.find('{') {
                    if let Ok(v) = serde_json::from_str::<Value>(&line[at..]) {
                        let _ = tx.send(v);
                    }
                }
            }
        });
        Guard { stdin: c.stdin.take(), child: Role(c), rx, seen: vec![], id: 0 }
    }
    /// Everything `restore` has to bring back.
    fn picture(&self) -> Vec<String> {
        let mut v = vec![];
        for root in std::iter::once(self.tray()).chain(win::secondary_trays()) {
            for h in std::iter::once(root).chain(win::descendants(root)) {
                let (s, ex) = unsafe { (GetWindowLongPtrW(h, GWL_STYLE), GetWindowLongPtrW(h, GWL_EXSTYLE)) };
                let rgn = unsafe {
                    let r = CreateRectRgn(0, 0, 0, 0);
                    let kind = GetWindowRgn(h, r);
                    let _ = DeleteObject(r.into());
                    kind.0
                };
                v.push(format!("{} {:?} style={s:x} ex={ex:x} region={rgn}", class(h), win::rect(h).unwrap()));
            }
        }
        for name in ["TaskbarSmallIcons", "TaskbarSizeMove", "TaskbarGlomLevel"] {
            v.push(format!("{name}={:?}", win::dword(win::ADVANCED, name)));
        }
        v
    }
    fn expect(&self, before: &[String]) {
        let begin = Instant::now();
        while self.picture() != before && begin.elapsed() < Duration::from_secs(3) {
            std::thread::sleep(Duration::from_millis(30));
        }
        for (now, then) in self.picture().iter().zip(before) {
            assert_eq!(now, then);
        }
        assert!(!self.journal().exists(), "the journal is still there");
        assert!(!win::has_module(self.pid(), bridge::DLL_NAME), "the hook is still loaded");
    }
}

fn pid_of(h: HWND) -> u32 {
    let mut p = 0;
    unsafe { GetWindowThreadProcessId(h, Some(&mut p)) };
    p
}

struct Guard {
    child: Role,
    stdin: Option<std::process::ChildStdin>,
    rx: Receiver<Value>,
    seen: Vec<Value>,
    id: i64,
}

impl Guard {
    fn raw(&mut self, line: &str) {
        writeln!(self.stdin.as_mut().unwrap(), "{line}").unwrap();
    }
    fn until(&mut self, what: &str, f: impl Fn(&Value) -> bool) -> Value {
        let begin = Instant::now();
        loop {
            if let Some(i) = self.seen.iter().position(&f) {
                return self.seen.remove(i);
            }
            let left = Duration::from_secs(15).saturating_sub(begin.elapsed());
            match self.rx.recv_timeout(left) {
                Ok(v) => self.seen.push(v),
                Err(_) => panic!("no answer: {what}; seen {:?}", self.seen),
            }
        }
    }
    fn call(&mut self, cmd: &str, data: Value) -> Value {
        self.id += 1;
        let id = self.id;
        self.raw(&json!({ "id": id, "cmd": cmd, "data": data }).to_string());
        self.until(cmd, |v| v["id"] == id)
    }
    /// Asked of the guard itself: Wine reports no processor time of other processes.
    fn cpu_ms(&mut self) -> u64 {
        self.call("perf", Value::Null)["ok"]["cpuMs"].as_u64().unwrap()
    }
    fn exits_within(&mut self, limit: Duration) -> (i32, Duration) {
        let begin = Instant::now();
        loop {
            if let Some(s) = self.child.0.try_wait().unwrap() {
                return (s.code().unwrap_or(-1), begin.elapsed());
            }
            assert!(begin.elapsed() < limit, "the guard did not exit within {limit:?}");
            std::thread::sleep(Duration::from_millis(5));
        }
    }
}

fn look() -> Value {
    json!({
        "enabled": true, "shape": "islands", "radius": 12, "gap": 10, "smallIcons": true,
        "hide": { "search": true, "clock": true },
        "material": { "kind": "tint", "color": "#336699", "opacity": 1.0 },
        "rim": { "style": "none" }, "ornament": { "kind": "" }
    })
}

fn telemetry() -> mm_win::taskbar::protocol::SlotOut {
    bridge::peek().expect("shared memory").0
}

// ---------------------------------------------------------------- tests

#[test]
fn the_dll_is_the_proven_one_and_speaks_our_protocol() {
    assert_eq!(bridge::dll_parity(), Ok(()));
    let dir = std::env::temp_dir().join(format!("mm-stage-{}", std::process::id()));
    let staged = bridge::stage_in(&dir).unwrap();
    assert!(staged.path.is_file());
    drop(staged);
    // A swapped file is replaced by the verified one, and refused when that is impossible.
    std::fs::write(dir.join(bridge::DLL_NAME), b"MZ evil").unwrap();
    assert!(bridge::stage_in(&dir).is_ok());
    std::fs::remove_file(dir.join(bridge::DLL_NAME)).unwrap();
    std::fs::create_dir(dir.join(bridge::DLL_NAME)).unwrap();
    assert!(bridge::stage_in(&dir).is_err_and(|e| e.contains("meomaybe-hook.dll")));
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn apply_then_restore_returns_everything() {
    let s = Stage::new("apply");
    let before = s.picture();
    let mut g = s.guard(std::process::id());
    let r = g.call("taskbar", look());
    assert_eq!(r["ok"]["enabled"], true, "{r}");
    assert!(s.journal().exists());
    assert!(win::has_module(s.pid(), bridge::DLL_NAME));

    let after = s.picture();
    assert!(after[0].contains("region=") && !after[0].ends_with("region=0"), "no region: {}", after[0]);
    assert!(!win::visible(s.child("TrayClockWClass")));
    assert!(win::visible(s.child("SysPager")));
    assert_eq!(win::dword(win::ADVANCED, "TaskbarSmallIcons"), Some(1));
    // Start, Task View (search is hidden) and four buttons in one island, the tray in the other.
    let t = telemetry();
    assert_eq!(({ t.icons_count }, { t.island_count }), (4, 2), "{t:?}");
    let islands = { t.islands };
    let middle = (win::rect(s.tray()).unwrap().w()) / 2;
    assert!((islands[0] + islands[2] - 2 * middle).abs() <= 8, "not centred: {islands:?}");
    assert_eq!(win::rect(s.child("Start")).unwrap().left, islands[0] + 14);

    // The picture reached the shared surface: solid colour inside an island, nothing between the two.
    let pixel = |x: i32, y: i32| bridge::peek().unwrap().1(x, y);
    let inside = pixel((islands[0] + islands[2]) / 2, 20);
    assert_eq!(inside[3], 255, "{inside:?}");
    assert!(inside[0] > inside[2], "not BGRA: {inside:?}");
    assert_eq!(pixel((islands[2] + islands[4]) / 2, 20), [0; 4]);

    let r = g.call("restore", Value::Null);
    assert_eq!(r["ok"]["restored"], true, "{r}");
    s.expect(&before);

    // And again in the same process: the hook has to load a second time.
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    assert_eq!(g.call("taskbar", json!({ "enabled": false }))["ok"]["enabled"], false);
    s.expect(&before);
    assert_eq!(g.call("quit", Value::Null)["ok"]["restored"], true);
    assert_eq!(g.exits_within(Duration::from_secs(1)).0, 0);
}

#[test]
fn two_rows_and_back() {
    let s = Stage::new("rows");
    let before = s.picture();
    let mut g = s.guard(std::process::id());
    let mut tb = look();
    tb["height"] = json!(80);
    let r = g.call("taskbar", tb.clone());
    assert_eq!(r["ok"]["enabled"], true, "{r}");
    assert_eq!(win::rect(s.tray()).unwrap().h(), 80);
    // Within one row nothing moves.
    tb["height"] = json!(72);
    g.call("taskbar", tb.clone());
    assert_eq!(win::rect(s.tray()).unwrap().h(), 80);
    tb["height"] = json!(44);
    g.call("taskbar", tb);
    assert_eq!(win::rect(s.tray()).unwrap().h(), 40);
    g.call("quit", Value::Null);
    s.expect(&before);
}

#[test]
fn an_opened_app_widens_the_bar_at_once() {
    let s = Stage::new("grow");
    let mut g = s.guard(std::process::id());
    let mut tb = look();
    tb["shape"] = json!("floating");
    assert_eq!(g.call("taskbar", tb)["ok"]["enabled"], true);
    let width = |t: &mm_win::taskbar::protocol::SlotOut| {
        let i = { t.islands };
        i[2] - i[0]
    };
    let old = width(&telemetry());
    g.seen.clear();
    while g.rx.try_recv().is_ok() {}
    unsafe {
        SendMessageW(s.child("MSTaskListWClass"), SET_BUTTONS, Some(WPARAM(7)), None);
        // HSHELL_WINDOWCREATED
        SendMessageW(s.child("MSTaskSwWClass"), RegisterWindowMessageW(w!("SHELLHOOK")), Some(WPARAM(1)), None);
    }
    let begin = Instant::now();
    let ev = g.until("islands", |v| v["ev"] == "islands");
    assert!(begin.elapsed() < Duration::from_millis(600), "{:?}", begin.elapsed());
    let r: Vec<i64> = ev["data"]["islands"][0].as_array().unwrap().iter().map(|v| v.as_i64().unwrap()).collect();
    assert_eq!(r[2] - r[0], old as i64 + 3 * 48);
    g.call("quit", Value::Null);
}

/// The Start button asks us while our own menu is on, and Windows again as soon as it is off or the guard is gone.
#[test]
fn the_start_button_asks_us() {
    let s = Stage::new("start");
    let mut g = s.guard(std::process::id());
    let start = s.child("Start");
    let click = || unsafe {
        let _ = PostMessageW(Some(start), WM_LBUTTONDOWN, WPARAM(1), LPARAM(0));
        let _ = PostMessageW(Some(start), WM_LBUTTONUP, WPARAM(0), LPARAM(0));
    };
    assert!(g.call("start", json!({ "on": true }))["err"].is_null());
    click();
    let ev = g.until("start", |v| v["ev"] == "start");
    assert_eq!((&ev["data"]["search"], &ev["data"]["edge"]), (&json!(false), &json!("bottom")));
    assert_eq!(ev["data"]["button"].as_array().map(Vec::len), Some(4));
    assert!(g.call("start", json!({ "on": false }))["err"].is_null());
    g.seen.clear();
    click();
    std::thread::sleep(Duration::from_millis(400));
    while let Ok(v) = g.rx.try_recv() {
        assert_ne!(v["ev"], "start", "still asked after it was switched off");
    }
    g.call("quit", Value::Null);
}

/// Every kind of light runs on a real screen, hides nothing and goes with the guard.
#[test]
fn light_along_the_edges() {
    let s = Stage::new("aura");
    let mut g = s.guard(std::process::id());
    let strips = || unsafe {
        let (mut n, mut h) = (0, HWND::default());
        while let Ok(x) = FindWindowExW(None, Some(h).filter(|h| !h.is_invalid()), w!("meomaybe-sprite"), None) {
            h = x;
            // Over every app, also when the taskbar itself is not on top.
            n += i32::from(IsWindowVisible(h).as_bool() && GetWindowLongPtrW(h, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST.0 != 0);
        }
        n
    };
    for (sides, shape, n) in [("all", "glow", 4), ("top", "flame", 1), ("ends", "line", 2), ("corners", "bolt", 4)] {
        let r = g.call("aura", json!({ "enabled": true, "sides": sides, "shape": shape, "flow": "run", "colors": ["#ff0000", "#0000ff"] }));
        assert_eq!(r["ok"]["on"], true, "{r}");
        std::thread::sleep(Duration::from_millis(1300));
        assert_eq!(strips(), n, "{sides} {shape}");
    }
    assert_eq!(g.call("aura", json!({ "enabled": false }))["ok"]["on"], false);
    assert_eq!(strips(), 0);
    g.call("quit", Value::Null);
}

/// A new Explorer fills its taskbar late, and nothing is painted on a bar that hugs no icons.
#[test]
fn icons_that_come_late_are_found() {
    let s = Stage::new("late");
    let list = s.child("MSTaskListWClass");
    let buttons = |n| unsafe { SendMessageW(list, SET_BUTTONS, Some(WPARAM(n)), Some(LPARAM(1))) };
    buttons(0);
    let mut g = s.guard(std::process::id());
    let mut tb = look();
    (tb["shape"], tb["hug"]) = (json!("bevel"), json!(true));
    assert_eq!(g.call("taskbar", tb)["ok"]["enabled"], true);
    std::thread::sleep(Duration::from_millis(1500));
    assert_eq!({ telemetry().icons_count }, 0);
    buttons(5);
    let begin = Instant::now();
    while { telemetry().icons_count } != 5 {
        assert!(begin.elapsed() < Duration::from_secs(2), "{:?}", telemetry());
        std::thread::sleep(Duration::from_millis(20));
    }
    g.call("quit", Value::Null);
}

#[test]
fn another_edge_without_a_new_explorer() {
    let s = Stage::new("edge");
    let before = s.picture();
    let mut g = s.guard(std::process::id());
    let mut tb = look();
    assert_eq!(g.call("taskbar", tb.clone())["ok"]["enabled"], true);
    let pid = s.pid();
    for (edge, y) in [("top", 0), ("bottom", win::rect(s.tray()).unwrap().top)] {
        (tb["edge"], tb["edgeOwn"]) = (json!(edge), json!(true));
        let begin = Instant::now();
        let r = g.call("taskbar", tb.clone());
        println!("{edge} after {:?}", begin.elapsed());
        assert!(r["ok"]["islands"].as_i64().unwrap() > 0, "{r}");
        assert_eq!((win::rect(s.tray()).unwrap().top, pid_of(s.tray())), (y, pid));
        assert!(win::has_module(pid, bridge::DLL_NAME));
    }
    tb["edge"] = json!("top");
    g.call("taskbar", tb);
    assert_eq!(g.call("quit", Value::Null)["ok"]["restored"], true);
    s.expect(&before);
}

#[test]
fn a_hugging_dock_never_covers_its_icons() {
    let s = Stage::new("hug");
    let mut g = s.guard(std::process::id());
    let mut buttons = 4;
    for (shape, center_start) in [("floating", true), ("bevel", false), ("islands", true), ("triple-pill", true), ("rounded", true), ("attached-top", true)] {
        let mut tb = look();
        (tb["shape"], tb["centerStart"], tb["hug"], tb["smallIcons"]) = (json!(shape), json!(center_start), json!(true), json!(false));
        let r = g.call("taskbar", tb);
        assert_eq!(r["ok"]["enabled"], true, "{shape} {r}");
        let (list, notify) = (s.child("MSTaskListWClass"), s.child("TrayNotifyWnd"));
        let ask = |m| unsafe { SendMessageW(list, m, None, None) }.0 as i32;
        let screen = win::rect(s.tray()).unwrap().w();
        // First with nothing but the new shape: switching the look has to move the icons as well.
        for (now, tray) in [(0, 0), (1, 160), (9, 240), (9, 420), (3, 200), (40, 300), (5, 240)] {
            if now > 0 {
                buttons = now;
            }
            unsafe {
                let r = win::rect(notify).unwrap();
                if now > 0 {
                    let _ = SetWindowPos(notify, None, screen - tray, 0, tray, r.h(), SWP_NOZORDER | SWP_NOACTIVATE);
                    SendMessageW(list, SET_BUTTONS, Some(WPARAM(buttons)), None);
                }
                // Hovering and painting ask for the client rectangle too, long before anything is laid out again.
                let _ = RedrawWindow(Some(list), None, None, RDW_INVALIDATE | RDW_UPDATENOW);
            }
            let state = || {
                let t = telemetry();
                let (first, last) = (ask(FIRST_X), ask(LAST_X));
                let (start, right) = (win::rect(s.child("Start")).unwrap(), win::rect(notify).unwrap());
                let shown = (last - first) / 48;
                let ok = (first - { t.icons_left }).abs() <= 3 && last - first == { t.icons_right } - { t.icons_left } && first >= { t.left_group_end } && last <= { t.right_group_start } && right.right <= screen
                    && (shown == buttons as i32 || buttons == 40 && shown >= 8)
                    && (!["floating", "rounded", "attached-top"].contains(&shape) || first - start.right <= 60 && { t.island_count } == 1 && ({ t.islands }[2] - { t.islands }[0] < screen || buttons == 40));
                (ok, format!("{shape} {buttons} {tray}: icons {first}..{last}, start {start:?}, tray {right:?}, {t:?}"))
            };
            let begin = Instant::now();
            while !state().0 {
                assert!(begin.elapsed() < Duration::from_secs(4), "{}", state().1);
                std::thread::sleep(Duration::from_millis(20));
            }
            std::thread::sleep(Duration::from_millis(1300));
            assert!(state().0, "moved away again: {}", state().1);
            println!("{} after {:?}", state().1, begin.elapsed());
        }
    }
    g.call("quit", Value::Null);
}

#[test]
fn offset_and_live_drag() {
    let s = Stage::new("drag");
    let mut g = s.guard(std::process::id());
    let mut tb = look();
    tb["align"] = json!("left");
    assert_eq!(g.call("taskbar", tb.clone())["ok"]["enabled"], true);
    let left = win::rect(s.child("Start")).unwrap().left;
    tb["offset"] = json!(100);
    g.call("taskbar", tb);
    assert_eq!(win::rect(s.child("Start")).unwrap().left, left + 100);

    assert_eq!(g.call("edit", json!({ "on": true }))["ok"]["on"], true);
    let i = { telemetry().islands };
    let at = |x: i32| LPARAM(((20 << 16) | x) as isize);
    unsafe {
        SendMessageW(s.tray(), WM_LBUTTONDOWN, None, Some(at(i[0] + 5)));
        SendMessageW(s.tray(), WM_MOUSEMOVE, None, Some(at(i[0] + 5 + 60)));
    }
    let ev = g.until("offset", |v| v["ev"] == "offset" && v["data"]["done"] == false);
    assert_eq!(ev["data"]["offset"], 160.0);
    wait("the cluster to follow", || (win::rect(s.child("Start")).unwrap().left == left + 160).then_some(()));
    unsafe { SendMessageW(s.tray(), WM_LBUTTONUP, None, Some(at(0))) };
    g.until("the end of the drag", |v| v["ev"] == "offset" && v["data"]["done"] == true);
    g.call("quit", Value::Null);
}

#[test]
fn a_dead_parent_means_restore_and_exit() {
    let s = Stage::new("parent");
    let before = s.picture();
    let mut parent = Role(role_of(&me(), "role_sleep", &s.home, 0).stdout(Stdio::null()).spawn().unwrap());
    let mut g = s.guard(parent.0.id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    parent.0.kill().unwrap();
    let (code, took) = g.exits_within(Duration::from_secs(1));
    println!("restored and gone after {took:?}");
    assert_eq!(code, 0);
    s.expect(&before);
}

#[test]
fn end_of_input_means_restore_and_exit() {
    let s = Stage::new("eof");
    let before = s.picture();
    let mut g = s.guard(std::process::id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    g.stdin = None;
    assert_eq!(g.exits_within(Duration::from_secs(1)).0, 0);
    s.expect(&before);
}

#[test]
fn malformed_input_is_answered_and_survived() {
    let s = Stage::new("json");
    let mut g = s.guard(std::process::id());
    g.raw("{ not json");
    assert!(g.until("an error", |v| v["id"].is_null() && v["err"].is_string())["err"].as_str().unwrap().contains("không đọc được"));
    assert!(g.call("dance", Value::Null)["err"].is_string());
    assert!(g.call("taskbar", json!({ "height": "tall" }))["err"].is_string());
    assert_eq!(g.call("perf", Value::Null)["ok"]["taskbar"], false);
}

#[test]
fn a_killed_guard_is_cleaned_up_from_the_journal() {
    let s = Stage::new("killed");
    let before = s.picture();
    let mut g = s.guard(std::process::id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    g.child.0.kill().unwrap();
    g.child.0.wait().unwrap();
    let st = role_of(&me(), "role_restore", &s.home, 0).stdout(Stdio::null()).status().unwrap();
    assert_eq!(st.code(), Some(0));
    s.expect(&before);
}

/// Ending Explorer to change the edge cost his taskbar its icons for minutes.
#[test]
fn a_bar_that_will_not_move_is_asked_again_later() {
    let s = Stage::new("stubborn");
    let (pid, bottom) = (s.pid(), win::rect(s.tray()).unwrap().top);
    unsafe { SetPropW(s.tray(), w!("busy"), Some(windows::Win32::Foundation::HANDLE(1 as _))) }.unwrap();
    let mut g = s.guard(std::process::id());
    let mut tb = look();
    (tb["edge"], tb["edgeOwn"]) = (json!("top"), json!(true));
    let r = g.call("taskbar", tb);
    assert!(r["ok"]["islands"].as_i64().unwrap() > 0 && !r["ok"]["limits"].as_array().unwrap().is_empty(), "{r}");
    assert_eq!((win::rect(s.tray()).unwrap().top, pid_of(s.tray())), (bottom, pid));
    let _ = unsafe { RemovePropW(s.tray(), w!("busy")) };
    wait("the bar moved", || win::rect(s.tray()).filter(|r| r.top == 0));
    assert_eq!(pid_of(s.tray()), pid);
    g.call("quit", Value::Null);
}

/// Every move of the bar is a risk for Explorer, so an update leaves it where the next version wants it.
#[test]
fn an_update_keeps_the_edge_and_the_memory_of_the_old_one() {
    let s = Stage::new("update");
    let before = s.picture();
    let bottom = win::rect(s.tray()).unwrap().top;
    let mut tb = look();
    (tb["edge"], tb["edgeOwn"]) = (json!("top"), json!(true));
    let mut g = s.guard(std::process::id());
    assert_eq!(g.call("taskbar", tb.clone())["ok"]["enabled"], true);
    g.child.0.kill().unwrap();
    g.child.0.wait().unwrap();
    let st = role_of(&me(), "role_restore", &s.home, 0).env("MM_UPDATE", "1").stdout(Stdio::null()).status().unwrap();
    assert_eq!(st.code(), Some(0));
    assert_ne!(win::rect(s.tray()).unwrap().top, bottom);
    let mut g = s.guard(std::process::id());
    assert_ne!(win::rect(s.tray()).unwrap().top, bottom);
    assert_eq!(g.call("taskbar", tb)["ok"]["enabled"], true);
    assert_eq!(g.call("quit", Value::Null)["ok"]["restored"], true);
    s.expect(&before);
}

#[test]
fn explorer_restart_is_followed() {
    let mut s = Stage::new("restart");
    let mut g = s.guard(std::process::id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    s.explorer = None;
    g.until("gone", |v| v["ev"] == "explorer" && v["data"]["state"] == "gone");
    s.start_explorer();
    let fresh = |s: &Stage| win::has_module(s.pid(), bridge::DLL_NAME);
    g.until("ready", |v| v["ev"] == "explorer" && v["data"]["state"] == "ready");
    assert!(fresh(&s) && !win::visible(s.child("TrayClockWClass")));
    g.call("quit", Value::Null);
    assert!(!fresh(&s));
    // The small icons were changed under the first Explorer; their original still came back.
    assert_eq!(win::dword(win::ADVANCED, "TaskbarSmallIcons"), None);
    assert!(win::visible(s.child("TrayClockWClass")));

    // With the taskbar left alone, a new Explorer is still announced.
    let mut g = s.guard(std::process::id());
    g.call("perf", Value::Null);
    s.start_explorer();
    g.until("ready", |v| v["ev"] == "explorer" && v["data"]["state"] == "ready");
}

#[test]
fn an_older_engine_is_left_alone() {
    let s = Stage::new("old");
    let before = s.picture();
    let exe = s.home.join("meomaybe-engine.exe");
    std::fs::copy(me(), &exe).unwrap();
    let old = Role(role_of(&exe, "role_sleep", &s.home, 0).stdout(Stdio::null()).spawn().unwrap());
    let mut g = s.guard(std::process::id());
    let r = g.call("taskbar", look());
    assert!(r["err"].as_str().is_some_and(|e| e.contains("Bản meomaybe cũ")), "{r}");
    s.expect(&before);
    drop(old);
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    g.call("quit", Value::Null);
}

fn frames_in(d: Duration) -> u32 {
    let seq = || bridge::frames().expect("shared memory");
    let a = seq();
    std::thread::sleep(d);
    seq() - a
}

#[test]
fn still_bars_cost_nothing_and_films_stop_the_rest() {
    let s = Stage::new("idle");
    let parent = Role(role_of(&me(), "role_sleep", &s.home, 0).stdout(Stdio::null()).spawn().unwrap());
    let mut g = s.guard(parent.0.id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    std::thread::sleep(Duration::from_millis(1500));
    let cpu = g.cpu_ms();
    assert_eq!(frames_in(Duration::from_secs(5)), 0);
    let used = g.cpu_ms() - cpu;
    println!("CPU while idle: {used} ms in 5 s");
    assert!(used <= 50, "{used} ms");

    let mut eyes = look();
    eyes["material"] = json!({ "kind": "eyes", "color": "#101010" });
    eyes["ornament"] = json!({ "kind": "embers", "opacity": 1.0 });
    g.call("taskbar", eyes);
    std::thread::sleep(Duration::from_millis(500));
    let cpu = g.cpu_ms();
    let moving = frames_in(Duration::from_secs(1));
    let busy = g.cpu_ms() - cpu;
    println!("{moving} frames in a second, {busy} ms of CPU");
    // The same meter that read next to nothing above has to see this work.
    assert!(busy >= 30, "the CPU meter does not work here");
    // 30 are asked for; a busy build machine reaches fewer.
    assert!((2..=45).contains(&moving), "{moving} frames");
    let film = make(None, "Film", "", [0, 0, unsafe { GetSystemMetrics(SM_CXSCREEN) }, unsafe { GetSystemMetrics(SM_CYSCREEN) }], true);
    unsafe {
        let _ = SetForegroundWindow(film);
    }
    pump_until(|| g.rx.try_iter().any(|v| v["ev"] == "fullscreen" && v["data"]["on"] == true));
    std::thread::sleep(Duration::from_millis(300));
    assert_eq!(frames_in(Duration::from_secs(1)), 0, "something moves under a film");
    unsafe { DestroyWindow(film).unwrap() };
    pump_until(|| g.rx.try_iter().any(|v| v["ev"] == "fullscreen" && v["data"]["on"] == false));
    g.call("quit", Value::Null);
}

fn sprites() -> Vec<HWND> {
    win::top_level(w!("meomaybe-sprite")).into_iter().filter(|h| win::visible(*h)).collect()
}

#[test]
fn chibi_walk_on_the_bar_and_the_trail_follows_and_sleeps() {
    let s = Stage::new("sprites");
    let mut g = s.guard(std::process::id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    assert!(g.call("chibi", json!({ "enabled": true, "cast": ["nobody"] }))["err"].is_string());
    let r = g.call("chibi", json!({ "enabled": true, "cast": ["gojo-six-eyes", "anime"], "size": 64 }));
    assert_eq!(r["ok"]["cast"], 2, "{r}");
    let walker = wait("chibi", || sprites().into_iter().next());
    let ex = unsafe { GetWindowLongPtrW(walker, GWL_EXSTYLE) } as u32;
    for bit in [WS_EX_LAYERED, WS_EX_TRANSPARENT, WS_EX_NOACTIVATE, WS_EX_TOPMOST, WS_EX_TOOLWINDOW] {
        assert_ne!(ex & bit.0, 0, "{bit:?}");
    }
    let i = { telemetry().islands };
    let (bar, r) = (win::rect(s.tray()).unwrap(), win::rect(walker).unwrap());
    assert_eq!(r.bottom, bar.top + i[1], "not on the edge");
    let wide = if i[2] - i[0] >= i[6] - i[4] { (i[0], i[2]) } else { (i[4], i[6]) };
    assert!(r.left >= wide.0 && r.right <= wide.1, "{r:?} outside {wide:?}");
    assert_eq!(g.call("chibi", json!({ "enabled": false }))["ok"]["cast"], 0);
    assert!(sprites().is_empty());

    assert!(g.call("trail", json!({ "kind": "nonsense" }))["err"].is_string());
    assert_eq!(g.call("trail", json!({ "kind": "sparks", "scope": "everywhere" }))["ok"]["on"], true);
    let mut at = 400;
    let tail = wait("the trail", || {
        at += 15;
        let _ = unsafe { SetCursorPos(at, 500) };
        sprites().into_iter().next()
    });
    let r = win::rect(tail).unwrap();
    assert!(r.left < at && r.right > at && r.top < 500 && r.bottom > 500, "{r:?} is not around {at}");
    wait("the trail to settle", || sprites().is_empty().then_some(()));
    let cpu = g.cpu_ms();
    std::thread::sleep(Duration::from_secs(4));
    let used = g.cpu_ms() - cpu;
    println!("CPU with a resting trail: {used} ms in 4 s");
    assert!(used <= 60, "{used} ms");
    g.call("quit", Value::Null);
}

fn pump_until(mut f: impl FnMut() -> bool) {
    wait("an event", || unsafe {
        let mut m = MSG::default();
        while PeekMessageW(&mut m, None, 0, 0, PM_REMOVE).as_bool() {
            DispatchMessageW(&m);
        }
        f().then_some(())
    });
}

#[test]
fn a_panic_still_gives_the_taskbar_back() {
    if !cfg!(debug_assertions) {
        return;
    }
    let s = Stage::new("panic");
    let before = s.picture();
    std::env::set_var("MM_PANIC", "1");
    let mut g = s.guard(std::process::id());
    std::env::remove_var("MM_PANIC");
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    g.raw(r#"{"id":99,"cmd":"perf"}"#);
    assert_eq!(g.exits_within(Duration::from_secs(3)).0, 1);
    s.expect(&before);
}

#[test]
fn the_start_menu_follows_and_returns() {
    let s = Stage::new("start");
    let exe = s.home.join("StartMenuExperienceHost.exe");
    std::fs::copy(me(), &exe).unwrap();
    let _menu = Role(role_of(&exe, "role_start_menu", &s.home, 0).stdout(Stdio::null()).spawn().unwrap());
    let h = wait("the menu", || win::top_level(w!("Windows.UI.Core.CoreWindow")).into_iter().next());
    let old = win::rect(h).unwrap();
    let mut g = s.guard(std::process::id());
    assert_eq!(g.call("taskbar", look())["ok"]["enabled"], true);
    // A 320 px panel at the window's left edge, now in the middle of the screen.
    let r = win::rect(h).unwrap();
    assert_eq!((r.left, r.w()), ((old.w() - 320) / 2, old.w()));
    g.call("quit", Value::Null);
    assert_eq!(win::rect(h).unwrap(), old);
}

#[test]
fn self_test_reports_the_taskbar() {
    let s = Stage::new("self");
    let v = mm_win::guard::self_test();
    assert_eq!(v["hook"]["protocol"], 5, "{v}");
    assert_eq!(v["taskbar"]["edge"], "bottom");
    assert_eq!(v["taskbar"]["secondary"], 1);
    drop(s);
    let _ = journal::journal_path();
}
