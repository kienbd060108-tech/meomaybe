//! Windows itself: version gate, autostart, system tools, WebView2/Windhawk detection, monitors,
//! the pause state, and the small helpers the other service modules share.

use serde::Serialize;
use serde_json::{json, Map, Value};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering::SeqCst};
use std::sync::mpsc::{self, Sender};
use std::sync::Arc;
use std::thread::JoinHandle;
use std::time::Duration;
use windows::core::{w, BOOL, HSTRING, PCWSTR, PWSTR};
use windows::Win32::Foundation::{CloseHandle, HANDLE, HWND, LPARAM, RECT};
use windows::Win32::Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED};
use windows::Win32::Graphics::Gdi::{
    EnumDisplayMonitors, GetMonitorInfoW, MonitorFromWindow, HDC, HMONITOR, MONITORINFO, MONITORINFOEXW,
    MONITOR_DEFAULTTONEAREST,
};
use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
use windows::Win32::System::Registry::*;
use windows::Win32::System::RemoteDesktop::{
    WTSFreeMemory, WTSQuerySessionInformationW, WTSSessionInfoEx, WTSINFOEXW, WTS_CURRENT_SESSION,
};
use windows::Win32::System::Threading::{CreateMutexW, ReleaseMutex, WaitForSingleObject};
use windows::Win32::System::SystemInformation::{GetNativeSystemInfo, OSVERSIONINFOW, SYSTEM_INFO};
use windows::Win32::UI::HiDpi::{GetDpiForMonitor, MDT_EFFECTIVE_DPI};
use windows::Win32::UI::Shell::{SHQueryUserNotificationState, ShellExecuteW, QUNS_RUNNING_D3D_FULL_SCREEN};
use windows::Win32::UI::WindowsAndMessaging::*;

windows_core::link!("ntdll.dll" "system" fn RtlGetVersion(info: *mut OSVERSIONINFOW) -> i32);
windows_core::link!("ntdll.dll" "system" fn NtQuerySystemInformation(class: u32, buf: *mut u8, len: u32, ret: *mut u32) -> i32);

/// A background thread that stops and is joined when this is dropped.
#[must_use = "dropping it stops the watcher"]
pub struct Watch {
    stop: Arc<AtomicBool>,
    wake: Sender<()>,
    thread: Option<JoinHandle<()>>,
}

/// The thread's side of a `Watch`.
pub(crate) struct Signal {
    rx: mpsc::Receiver<()>,
    stop: Arc<AtomicBool>,
}

impl Signal {
    /// Sleeps up to `timeout` or until woken; false once the `Watch` is being dropped.
    pub(crate) fn wait(&self, timeout: Duration) -> bool {
        let _ = self.rx.recv_timeout(timeout);
        // Several wakes in a row are one piece of work.
        while self.rx.try_recv().is_ok() {}
        !self.stop.load(SeqCst)
    }
}

impl Watch {
    /// The sender wakes the thread early, for instance from a Windows callback.
    pub(crate) fn spawn(body: impl FnOnce(Signal, Sender<()>) + Send + 'static) -> Self {
        let (wake, rx) = mpsc::channel();
        let stop = Arc::new(AtomicBool::new(false));
        let signal = Signal { rx, stop: stop.clone() };
        let sender = wake.clone();
        let thread = Some(std::thread::spawn(move || body(signal, sender)));
        Watch { stop, wake, thread }
    }

    /// Calls `tick` now and then every `every`.
    pub(crate) fn every(every: Duration, mut tick: impl FnMut() + Send + 'static) -> Self {
        Self::spawn(move |signal, _| loop {
            tick();
            if !signal.wait(every) {
                break;
            }
        })
    }
}

impl Drop for Watch {
    fn drop(&mut self) {
        self.stop.store(true, SeqCst);
        let _ = self.wake.send(());
        if let Some(t) = self.thread.take() {
            // The thread may be waiting for a window of ours to answer (re-attaching a wallpaper):
            // keep delivering sent messages, or the join would deadlock.
            while !t.is_finished() {
                let mut msg = MSG::default();
                unsafe {
                    let _ = PeekMessageW(&mut msg, None, 0, 0, PM_NOREMOVE | PM_QS_SENDMESSAGE);
                }
                std::thread::sleep(Duration::from_millis(1));
            }
            let _ = t.join();
        }
    }
}

pub(crate) fn from_wide(buf: &[u16]) -> String {
    let end = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
    String::from_utf16_lossy(&buf[..end])
}

pub(crate) fn class_name(hwnd: HWND) -> String {
    let mut b = [0u16; 128];
    let n = unsafe { GetClassNameW(hwnd, &mut b) };
    String::from_utf16_lossy(&b[..n.max(0) as usize])
}

pub(crate) fn window_title(hwnd: HWND) -> String {
    let mut b = [0u16; 512];
    // InternalGetWindowText reads the kernel's copy: a hung app cannot stall us.
    let n = unsafe { InternalGetWindowText(hwnd, &mut b) };
    String::from_utf16_lossy(&b[..n.max(0) as usize])
}

pub(crate) fn window_pid(hwnd: HWND) -> u32 {
    let mut pid = 0;
    unsafe { GetWindowThreadProcessId(hwnd, Some(&mut pid)) };
    pid
}

pub(crate) fn is_cloaked(hwnd: HWND) -> bool {
    let mut v = 0u32;
    let r = unsafe { DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, (&raw mut v).cast(), 4) };
    r.is_ok() && v != 0
}

/// One of our processes at a time changes Explorer's furniture: twice Explorer ended inside its desktop code (SHELL32) when its
/// bar was dragged to another edge while the wallpaper's window was being put behind the icons.
pub(crate) struct Turn(Option<HANDLE>);

impl Turn {
    pub(crate) fn take() -> Turn {
        let h = unsafe { CreateMutexW(None, false, w!("Local\\meomaybe-explorer")) }.ok();
        if let Some(h) = h {
            // Late is better than never: a hung process must not keep the desktop.
            let _ = unsafe { WaitForSingleObject(h, 4000) };
        }
        Turn(h)
    }
}

impl Drop for Turn {
    fn drop(&mut self) {
        if let Some(h) = self.0 {
            // Explorer lays the desktop out anew after the last message has returned.
            std::thread::sleep(std::time::Duration::from_millis(300));
            unsafe {
                let _ = ReleaseMutex(h);
                let _ = CloseHandle(h);
            }
        }
    }
}

pub(crate) fn top_windows() -> Vec<HWND> {
    unsafe extern "system" fn add(h: HWND, l: LPARAM) -> BOOL {
        unsafe { (*(l.0 as *mut Vec<HWND>)).push(h) };
        true.into()
    }
    let mut v: Vec<HWND> = Vec::new();
    let _ = unsafe { EnumWindows(Some(add), LPARAM(&raw mut v as isize)) };
    v
}

#[derive(Clone, Debug, Default)]
pub(crate) struct Proc {
    /// Lower-case file name.
    pub exe: String,
    /// Creation time as a FILETIME; tells a reused pid from the original.
    pub start: i64,
}

/// Every process with its name and start time, from the kernel's table: no process handle is ever
/// opened, so protected games and their anti-cheat see nothing.
pub(crate) fn processes() -> HashMap<u32, Proc> {
    const SYSTEM_PROCESS_INFORMATION: u32 = 5;
    let mut buf = vec![0u64; 64 * 1024];
    loop {
        let mut need = 0u32;
        let len = (buf.len() * 8) as u32;
        let status = unsafe { NtQuerySystemInformation(SYSTEM_PROCESS_INFORMATION, buf.as_mut_ptr().cast(), len, &mut need) };
        if status >= 0 {
            break;
        }
        // STATUS_INFO_LENGTH_MISMATCH
        if status as u32 != 0xC000_0004 || len > 64 << 20 {
            return HashMap::new();
        }
        buf.resize((need as usize).max(len as usize * 2) / 8 + 1024, 0);
    }
    let bytes = buf.len() * 8;
    let base = buf.as_ptr().cast::<u8>();
    let mut out = HashMap::new();
    let mut at = 0usize;
    // x64 layout of SYSTEM_PROCESS_INFORMATION, unchanged since Vista.
    while at + 88 <= bytes {
        unsafe {
            let p = base.add(at);
            let next = p.cast::<u32>().read_unaligned() as usize;
            let start = p.add(32).cast::<i64>().read_unaligned();
            let name_len = p.add(56).cast::<u16>().read_unaligned() as usize / 2;
            let name = p.add(64).cast::<*const u16>().read_unaligned();
            let pid = p.add(80).cast::<usize>().read_unaligned() as u32;
            let exe = if name.is_null() {
                String::new()
            } else {
                String::from_utf16_lossy(std::slice::from_raw_parts(name, name_len)).to_lowercase()
            };
            out.insert(pid, Proc { exe, start });
            if next == 0 {
                break;
            }
            at += next;
        }
    }
    out
}

pub(crate) use mm_core::Protection;

/// `mm_core::protection`, failing closed for a process whose name we could not learn.
pub(crate) fn protection(exe: &str) -> Protection {
    let e = exe.rsplit(['\\', '/']).next().unwrap_or("").to_ascii_lowercase();
    match mm_core::protection(&e) {
        _ if e.is_empty() => Protection::AntiCheat,
        // Also on the old meomaybe's list.
        Protection::Free if ["riotclientuxrender.exe", "riotclientcrashhandler.exe", "yuanshen.exe"].contains(&e.as_str()) => {
            Protection::Game
        }
        p => p,
    }
}

pub(crate) fn protection_name(p: Protection) -> &'static str {
    match p {
        Protection::Free => "free",
        Protection::Game => "game",
        Protection::AntiCheat => "anticheat",
    }
}

// ---------------------------------------------------------------- registry

pub(crate) enum RegValue {
    Str(String),
    Num(u64),
}

pub(crate) struct Key(HKEY);

impl Drop for Key {
    fn drop(&mut self) {
        unsafe {
            let _ = RegCloseKey(self.0);
        }
    }
}

impl Key {
    pub(crate) fn open(root: HKEY, path: &str) -> Option<Key> {
        let mut h = HKEY::default();
        let r = unsafe { RegOpenKeyExW(root, &HSTRING::from(path), None, KEY_READ | KEY_WOW64_64KEY, &mut h) };
        r.is_ok().then_some(Key(h))
    }

    pub(crate) fn value(&self, name: &str) -> Option<RegValue> {
        let name = HSTRING::from(name);
        let mut kind = REG_VALUE_TYPE(0);
        let mut len = 0u32;
        unsafe {
            RegQueryValueExW(self.0, &name, None, Some(&mut kind), None, Some(&mut len)).ok().ok()?;
            let mut data = vec![0u8; len as usize];
            RegQueryValueExW(self.0, &name, None, Some(&mut kind), Some(data.as_mut_ptr()), Some(&mut len)).ok().ok()?;
            data.truncate(len as usize);
            decode_reg(kind, &data)
        }
    }

    pub(crate) fn string(&self, name: &str) -> Option<String> {
        match self.value(name)? {
            RegValue::Str(s) => Some(s),
            RegValue::Num(_) => None,
        }
    }

    pub(crate) fn number(&self, name: &str) -> Option<u64> {
        match self.value(name)? {
            RegValue::Num(n) => Some(n),
            RegValue::Str(_) => None,
        }
    }

    fn names(&self, values: bool) -> Vec<String> {
        let mut out = Vec::new();
        for i in 0.. {
            let mut b = [0u16; 512];
            let mut n = b.len() as u32;
            let r = unsafe {
                if values {
                    RegEnumValueW(self.0, i, Some(PWSTR(b.as_mut_ptr())), &mut n, None, None, None, None)
                } else {
                    RegEnumKeyExW(self.0, i, Some(PWSTR(b.as_mut_ptr())), &mut n, None, None, None, None)
                }
            };
            if r.is_err() {
                break;
            }
            out.push(String::from_utf16_lossy(&b[..n as usize]));
        }
        out
    }

    fn all(&self) -> Map<String, Value> {
        self.names(true)
            .into_iter()
            .filter_map(|n| {
                let v = match self.value(&n)? {
                    RegValue::Str(s) => Value::String(s),
                    RegValue::Num(x) => x.into(),
                };
                Some((n, v))
            })
            .collect()
    }
}

fn decode_reg(kind: REG_VALUE_TYPE, data: &[u8]) -> Option<RegValue> {
    if kind == REG_SZ || kind == REG_EXPAND_SZ {
        let w: Vec<u16> = data.chunks_exact(2).map(|c| u16::from_le_bytes([c[0], c[1]])).collect();
        Some(RegValue::Str(from_wide(&w)))
    } else if kind == REG_DWORD {
        Some(RegValue::Num(u32::from_le_bytes(data.get(..4)?.try_into().ok()?) as u64))
    } else if kind == REG_QWORD {
        Some(RegValue::Num(u64::from_le_bytes(data.get(..8)?.try_into().ok()?)))
    } else {
        None
    }
}

// ---------------------------------------------------------------- OS gate

#[derive(Clone, Debug, Serialize)]
pub struct OsInfo {
    pub build: u32,
    /// "22H2" and the like; empty when Windows does not say.
    pub release: String,
}

const PROCESSOR_AMD64: u16 = 9;

fn check_os(major: u32, build: u32, arch: u16) -> Result<(), String> {
    if arch != PROCESSOR_AMD64 {
        return Err("meomaybe chỉ chạy trên máy Windows 10 bản 64-bit (x64). Máy này dùng loại vi xử lý khác.".into());
    }
    if major == 10 && (19041..=21999).contains(&build) {
        return Ok(());
    }
    let why = if major == 10 && build >= 22000 {
        "Máy này đang chạy Windows 11. meomaybe được làm riêng cho Windows 10."
    } else {
        "Bản Windows này cũ quá."
    };
    Err(format!("{why} Bạn cần Windows 10 bản 2004 trở lên (build 19041 đến 21999); máy đang là build {build}."))
}

pub fn os_check() -> Result<OsInfo, String> {
    let mut v = OSVERSIONINFOW { dwOSVersionInfoSize: size_of::<OSVERSIONINFOW>() as u32, ..Default::default() };
    if unsafe { RtlGetVersion(&mut v) } < 0 {
        return Err("Không đọc được phiên bản Windows. Hãy khởi động lại máy rồi mở lại meomaybe.".into());
    }
    let mut si = SYSTEM_INFO::default();
    unsafe { GetNativeSystemInfo(&mut si) };
    let arch = unsafe { si.Anonymous.Anonymous.wProcessorArchitecture.0 };
    check_os(v.dwMajorVersion, v.dwBuildNumber, arch)?;
    let release = Key::open(HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
        .and_then(|k| k.string("DisplayVersion"))
        .unwrap_or_default();
    Ok(OsInfo { build: v.dwBuildNumber, release })
}

pub fn message_box(title: &str, text: &str) {
    unsafe {
        MessageBoxW(None, &HSTRING::from(text), &HSTRING::from(title), MB_OK | MB_ICONWARNING | MB_SETFOREGROUND);
    }
}

// ---------------------------------------------------------------- autostart

const RUN_KEY: PCWSTR = windows::core::w!(r"Software\Microsoft\Windows\CurrentVersion\Run");
const RUN_NAME: &str = "meomaybe";

fn autostart_command() -> Result<String, String> {
    let exe = std::env::current_exe().map_err(|e| format!("Không tìm được tệp chương trình: {e}"))?;
    Ok(format!("\"{}\" --background", exe.display()))
}

/// True only when the entry starts this very copy of the app.
pub fn autostart() -> bool {
    let current = Key::open(HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Run").and_then(|k| k.string(RUN_NAME));
    matches!((current, autostart_command()), (Some(a), Ok(b)) if a.eq_ignore_ascii_case(&b))
}

pub fn set_autostart(on: bool) -> Result<(), String> {
    let fail = |e: windows::core::Error| format!("Không đổi được mục khởi động cùng Windows: {}. Hãy thử lại.", e.message());
    let mut h = HKEY::default();
    unsafe {
        RegCreateKeyExW(HKEY_CURRENT_USER, RUN_KEY, None, None, REG_OPTION_NON_VOLATILE, KEY_WRITE, None, &mut h, None)
            .ok()
            .map_err(fail)?;
    }
    let key = Key(h);
    let name = HSTRING::from(RUN_NAME);
    if on {
        let data: Vec<u8> = autostart_command()?.encode_utf16().chain([0]).flat_map(u16::to_le_bytes).collect();
        unsafe { RegSetValueExW(key.0, &name, None, REG_SZ, Some(&data)) }.ok().map_err(fail)
    } else {
        let r = unsafe { RegDeleteValueW(key.0, &name) };
        // 2 = it was not there, which is what was asked for.
        if r.0 == 2 {
            Ok(())
        } else {
            r.ok().map_err(fail)
        }
    }
}

// ---------------------------------------------------------------- system tools

fn tool_target(id: &str) -> Option<(&'static str, &'static str)> {
    Some(match id {
        "taskmgr" => ("taskmgr.exe", ""),
        "display" => ("ms-settings:display", ""),
        "taskbar" => ("ms-settings:taskbar", ""),
        "sound" => ("ms-settings:sound", ""),
        "network" => ("ms-settings:network", ""),
        "devmgmt" => ("devmgmt.msc", ""),
        "control" => ("control.exe", ""),
        "explorer" => ("explorer.exe", ""),
        _ => return None,
    })
}

fn shell_open(file: &str, args: &str) -> Result<(), String> {
    let r = unsafe { ShellExecuteW(None, windows::core::w!("open"), &HSTRING::from(file), &HSTRING::from(args), None, SW_SHOWNORMAL) };
    // ShellExecute reports success as a value above 32.
    if r.0 as usize > 32 {
        Ok(())
    } else {
        Err(format!("Windows không mở được {file}. Hãy mở thủ công từ menu Start."))
    }
}

/// Asks explorer to quit the way its own "Exit Explorer" command does, then starts it again.
fn restart_explorer() -> Result<(), String> {
    let tray = || unsafe { FindWindowW(windows::core::w!("Shell_TrayWnd"), None) }.ok();
    let Some(bar) = tray() else { return shell_open("explorer.exe", "") };
    unsafe { PostMessageW(Some(bar), WM_USER + 436, Default::default(), Default::default()) }
        .map_err(|e| format!("Không khởi động lại được Explorer: {}", e.message()))?;
    std::thread::spawn(move || {
        for _ in 0..100 {
            std::thread::sleep(Duration::from_millis(100));
            if tray().is_none() {
                break;
            }
        }
        std::thread::sleep(Duration::from_millis(1500));
        // Windows sometimes restarts the shell by itself; a second explorer.exe would only open a folder.
        if tray().is_none() {
            let _ = shell_open("explorer.exe", "");
        }
    });
    Ok(())
}

/// A page of Windows Settings or a web address; the callers build it, never a person's raw text.
pub fn open_uri(uri: &str) -> Result<(), String> {
    if uri.starts_with("ms-settings:") || uri.starts_with("https://") { shell_open(uri, "") } else { Err("Không mở được địa chỉ này.".into()) }
}

/// What the Start menu's power button offers.
pub fn power(what: &str) -> Result<(), String> {
    let (exe, args): (&str, &[&str]) = match what {
        "lock" => ("rundll32.exe", &["user32.dll,LockWorkStation"]),
        "sleep" => ("rundll32.exe", &["powrprof.dll,SetSuspendState", "0,1,0"]),
        "signout" => ("shutdown.exe", &["/l"]),
        "restart" => ("shutdown.exe", &["/r", "/t", "0"]),
        "off" => ("shutdown.exe", &["/s", "/t", "0"]),
        _ => return Err("Không có lệnh nguồn này.".into()),
    };
    use std::os::windows::process::CommandExt;
    std::process::Command::new(exe).args(args).creation_flags(0x0800_0000).spawn().map(|_| ()).map_err(|_| "Windows không làm được việc này.".into())
}

pub fn open_tool(id: &str) -> Result<(), String> {
    match id {
        "restart-explorer" => restart_explorer(),
        "release" => shell_open("https://github.com/kienbd060108-tech/meomaybe/releases/latest", ""),
        "app-folder" => {
            let exe = std::env::current_exe().map_err(|e| format!("Không tìm được thư mục của app: {e}"))?;
            let dir = exe.parent().ok_or("Không tìm được thư mục của app.")?;
            shell_open(&dir.display().to_string(), "")
        }
        _ => {
            let (file, args) = tool_target(id).ok_or_else(|| format!("Không có công cụ tên \"{id}\"."))?;
            shell_open(file, args)
        }
    }
}

// ---------------------------------------------------------------- WebView2, Windhawk

pub fn webview2_version() -> Option<String> {
    const CLIENT: &str = r"Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
    [
        (HKEY_LOCAL_MACHINE, format!(r"SOFTWARE\WOW6432Node\{CLIENT}")),
        (HKEY_LOCAL_MACHINE, format!(r"SOFTWARE\{CLIENT}")),
        (HKEY_CURRENT_USER, format!(r"Software\{CLIENT}")),
    ]
    .into_iter()
    .find_map(|(root, path)| Key::open(root, &path)?.string("pv").filter(|v| !v.is_empty() && v != "0.0.0.0"))
}

/// Strictly read-only: only `KEY_READ` handles are ever opened here.
pub fn windhawk() -> Value {
    let Some(root) = Key::open(HKEY_LOCAL_MACHINE, r"SOFTWARE\Windhawk") else {
        return json!({ "installed": false, "version": null, "mods": [], "styler": null });
    };
    let version = Key::open(HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Windhawk")
        .and_then(|k| k.string("DisplayVersion"))
        .or_else(|| root.string("Version"));
    let mods_path = r"SOFTWARE\Windhawk\Engine\Mods";
    let ids = Key::open(HKEY_LOCAL_MACHINE, mods_path).map(|k| k.names(false)).unwrap_or_default();
    let mods: Vec<Value> = ids
        .iter()
        .map(|id| {
            let m = Key::open(HKEY_LOCAL_MACHINE, &format!(r"{mods_path}\{id}"));
            json!({
                "id": id,
                "enabled": m.as_ref().is_some_and(|k| k.number("Disabled").unwrap_or(0) == 0),
                "version": m.as_ref().and_then(|k| k.string("Version")),
                "settings": Key::open(HKEY_LOCAL_MACHINE, &format!(r"{mods_path}\{id}\Settings")).map(|k| k.all()).unwrap_or_default(),
            })
        })
        .collect();
    let styler = mods.iter().find(|m| m["id"].as_str().is_some_and(|s| s.contains("taskbar-styler"))).cloned();
    json!({ "installed": true, "version": version, "mods": mods, "styler": styler })
}

// ---------------------------------------------------------------- monitors

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Monitor {
    /// Device name such as `\\.\DISPLAY1`.
    pub name: String,
    /// left, top, right, bottom in physical pixels (the process must be per-monitor DPI aware).
    pub rect: [i32; 4],
    pub work: [i32; 4],
    pub dpi: u32,
    pub primary: bool,
}

fn arr(r: RECT) -> [i32; 4] {
    [r.left, r.top, r.right, r.bottom]
}

fn monitor(h: HMONITOR) -> Option<Monitor> {
    let mut mi = MONITORINFOEXW::default();
    mi.monitorInfo.cbSize = size_of::<MONITORINFOEXW>() as u32;
    if !unsafe { GetMonitorInfoW(h, (&raw mut mi).cast::<MONITORINFO>()) }.as_bool() {
        return None;
    }
    let (mut x, mut y) = (96, 96);
    let _ = unsafe { GetDpiForMonitor(h, MDT_EFFECTIVE_DPI, &mut x, &mut y) };
    Some(Monitor {
        name: from_wide(&mi.szDevice),
        rect: arr(mi.monitorInfo.rcMonitor),
        work: arr(mi.monitorInfo.rcWork),
        dpi: x,
        primary: mi.monitorInfo.dwFlags & 1 != 0,
    })
}

pub fn monitors() -> Vec<Monitor> {
    unsafe extern "system" fn add(h: HMONITOR, _: HDC, _: *mut RECT, l: LPARAM) -> BOOL {
        unsafe { (*(l.0 as *mut Vec<HMONITOR>)).push(h) };
        true.into()
    }
    let mut v: Vec<HMONITOR> = Vec::new();
    let _ = unsafe { EnumDisplayMonitors(None, None, Some(add), LPARAM(&raw mut v as isize)) };
    v.into_iter().filter_map(monitor).collect()
}

// ---------------------------------------------------------------- pause state

#[derive(Clone, Debug, Default, PartialEq, Serialize)]
pub struct PauseState {
    /// Running on battery.
    pub battery: bool,
    pub locked: bool,
    /// The foreground app covers a whole monitor.
    pub fullscreen: bool,
    /// The foreground app is a protected game.
    pub game: bool,
    /// Lower-case exe of the foreground app when `fullscreen` or `game`.
    pub exe: Option<String>,
    /// Device name of the covered monitor.
    pub monitor: Option<String>,
}

pub(crate) fn covers(window: [i32; 4], screen: [i32; 4]) -> bool {
    window[0] <= screen[0] + 2 && window[1] <= screen[1] + 2 && window[2] >= screen[2] - 2 && window[3] >= screen[3] - 2
}

/// The monitor a window fills completely, if it does.
pub(crate) fn fullscreen_monitor(hwnd: HWND) -> Option<Monitor> {
    if !unsafe { IsWindowVisible(hwnd) }.as_bool() || unsafe { IsIconic(hwnd) }.as_bool() || is_cloaked(hwnd) {
        return None;
    }
    if hwnd == unsafe { GetShellWindow() } || hwnd == unsafe { GetDesktopWindow() } {
        return None;
    }
    if matches!(
        class_name(hwnd).as_str(),
        "#32769" | "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd" | "MultitaskingViewFrame" | "XamlExplorerHostIslandWindow"
    ) {
        return None;
    }
    let style = unsafe { GetWindowLongPtrW(hwnd, GWL_STYLE) } as u32;
    // A maximised window with a title bar is not fullscreen even when the taskbar is hidden.
    if style & WS_CAPTION.0 == WS_CAPTION.0 && unsafe { IsZoomed(hwnd) }.as_bool() {
        return None;
    }
    let mut r = RECT::default();
    unsafe { GetWindowRect(hwnd, &mut r) }.ok()?;
    let m = monitor(unsafe { MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST) })?;
    covers(arr(r), m.rect).then_some(m)
}

fn session_locked() -> bool {
    let mut buf = PWSTR::null();
    let mut len = 0u32;
    let ok = unsafe { WTSQuerySessionInformationW(None, WTS_CURRENT_SESSION, WTSSessionInfoEx, &mut buf, &mut len) };
    if ok.is_err() || buf.is_null() {
        return false;
    }
    let info = buf.0.cast::<WTSINFOEXW>();
    // SessionFlags: 0 = locked, 1 = unlocked.
    let locked = len as usize >= size_of::<WTSINFOEXW>()
        && unsafe { (*info).Level == 1 && (*info).Data.WTSInfoExLevel1.SessionFlags == 0 };
    unsafe { WTSFreeMemory(buf.0.cast()) };
    locked
}

pub fn pause_state() -> PauseState {
    let mut power = SYSTEM_POWER_STATUS::default();
    let battery = unsafe { GetSystemPowerStatus(&mut power) }.is_ok() && power.ACLineStatus == 0;
    let mut s = PauseState { battery, locked: session_locked(), ..Default::default() };
    let fg = unsafe { GetForegroundWindow() };
    if fg.is_invalid() || window_pid(fg) == std::process::id() {
        return s;
    }
    let mut mon = fullscreen_monitor(fg);
    let d3d = unsafe { SHQueryUserNotificationState() }.is_ok_and(|q| q == QUNS_RUNNING_D3D_FULL_SCREEN);
    if d3d && mon.is_none() {
        mon = monitor(unsafe { MonitorFromWindow(fg, MONITOR_DEFAULTTONEAREST) });
    }
    let exe = processes().remove(&window_pid(fg)).map(|p| p.exe).filter(|e| !e.is_empty());
    s.game = exe.as_deref().is_some_and(|e| protection(e) != Protection::Free);
    s.fullscreen = mon.is_some();
    s.monitor = mon.map(|m| m.name);
    s.exe = exe.filter(|_| s.fullscreen || s.game);
    s
}

/// Calls `cb` with the current state and then on every change.
pub fn watch_pause(mut cb: impl FnMut(&PauseState) + Send + 'static) -> Watch {
    let mut last = None;
    Watch::every(Duration::from_millis(500), move || {
        let now = pause_state();
        if last.as_ref() != Some(&now) {
            cb(&now);
            last = Some(now);
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_windows_10_x64_passes() {
        assert!(check_os(10, 19041, 9).is_ok());
        assert!(check_os(10, 19045, 9).is_ok());
        assert!(check_os(10, 21999, 9).is_ok());
        assert!(check_os(10, 19040, 9).unwrap_err().contains("19040"));
        assert!(check_os(10, 22000, 9).unwrap_err().contains("Windows 11"));
        assert!(check_os(6, 7601, 9).is_err());
        assert!(check_os(10, 19045, 12).unwrap_err().contains("x64"));
    }

    #[test]
    fn protection_fails_closed() {
        assert_eq!(protection(""), Protection::AntiCheat);
        assert_eq!(protection("vgc.exe"), Protection::AntiCheat);
        assert_eq!(protection("EasyAntiCheat_EOS.exe"), Protection::AntiCheat);
        assert_eq!(protection(r"C:\Riot Games\League of Legends.exe"), Protection::Game);
        assert_eq!(protection("notepad.exe"), Protection::Free);
    }

    #[test]
    fn fullscreen_needs_the_whole_monitor() {
        assert!(covers([0, 0, 1920, 1080], [0, 0, 1920, 1080]));
        assert!(covers([-8, -8, 1928, 1088], [0, 0, 1920, 1080]));
        assert!(!covers([0, 0, 1920, 1040], [0, 0, 1920, 1080]));
    }

    #[test]
    fn tools_are_an_allowlist() {
        assert!(tool_target("taskmgr").is_some());
        assert!(tool_target("cmd").is_none());
        assert!(tool_target("taskmgr.exe").is_none());
    }
}
