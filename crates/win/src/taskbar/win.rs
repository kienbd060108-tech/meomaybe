//! The few Win32 calls the taskbar host needs, wrapped so that nothing outside this file repeats an invariant.
use super::plan::{Accent, Bar, Rect};
use crate::shell::{class_name, is_cloaked, processes, window_pid};
use std::ffi::c_void;
use std::time::Duration;
use windows::core::{s, w, BOOL, HSTRING, PCWSTR};
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Gdi::*;
use windows::Win32::System::Diagnostics::ToolHelp::*;
use windows::Win32::System::LibraryLoader::{GetModuleHandleW, GetProcAddress};
use windows::Win32::System::Registry::*;
use windows::Win32::UI::HiDpi::GetDpiForWindow;
use windows::Win32::UI::Shell::{SHQueryUserNotificationState, QUNS_RUNNING_D3D_FULL_SCREEN};
use windows::Win32::UI::WindowsAndMessaging::*;

pub const ADVANCED: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced";
pub const PERSONALIZE: &str = r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";
pub const STUCK_RECTS: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StuckRects3";
pub const WM_DWMCOMPOSITIONCHANGED: u32 = 0x031E;

pub fn hwnd(v: u64) -> HWND {
    HWND(v as usize as *mut c_void)
}

pub fn id(h: HWND) -> u64 {
    h.0 as usize as u64
}

pub fn alive(h: HWND) -> bool {
    !h.is_invalid() && unsafe { IsWindow(Some(h)) }.as_bool()
}

pub fn visible(h: HWND) -> bool {
    // The style, not IsWindowVisible: a child of a hidden bar keeps its own state.
    (unsafe { GetWindowLongPtrW(h, GWL_STYLE) }) as u32 & WS_VISIBLE.0 != 0
}

pub fn rect(h: HWND) -> Option<Rect> {
    let mut r = RECT::default();
    unsafe { GetWindowRect(h, &mut r) }.ok()?;
    Some(from_rect(r))
}

pub fn from_rect(r: RECT) -> Rect {
    Rect::new(r.left, r.top, r.right, r.bottom)
}

pub fn monitor_info(h: HWND) -> Option<(Rect, Rect)> {
    let mut mi = MONITORINFO { cbSize: size_of::<MONITORINFO>() as u32, ..Default::default() };
    let ok = unsafe { GetMonitorInfoW(MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST), &mut mi) };
    ok.as_bool().then(|| (from_rect(mi.rcMonitor), from_rect(mi.rcWork)))
}

pub fn dpi(h: HWND) -> i32 {
    match unsafe { GetDpiForWindow(h) } {
        d @ 72..=480 => d as i32,
        _ => 96,
    }
}

pub fn bar(h: HWND) -> Option<Bar> {
    let b = Bar { rect: rect(h)?, monitor: monitor_info(h)?.0, dpi: dpi(h) };
    (b.rect.w() > 0 && b.rect.h() > 0).then_some(b)
}

pub fn top_level(class: PCWSTR) -> Vec<HWND> {
    children(None, class)
}

/// Windows of one class directly under `parent`. `FindWindowEx` also reaches the immersive band, which `EnumWindows` skips.
pub fn children(parent: Option<HWND>, class: PCWSTR) -> Vec<HWND> {
    let (mut v, mut last) = (vec![], None);
    while let Ok(h) = unsafe { FindWindowExW(parent, last, class, PCWSTR::null()) } {
        // A window destroyed while we walk would restart the list.
        if v.contains(&h) || v.len() > 256 {
            break;
        }
        v.push(h);
        last = Some(h);
    }
    v
}

pub fn descendants(root: HWND) -> Vec<HWND> {
    unsafe extern "system" fn add(h: HWND, l: LPARAM) -> BOOL {
        // SAFETY: `l` is the vector below, alive for the whole synchronous enumeration.
        unsafe { (*(l.0 as *mut Vec<HWND>)).push(h) };
        true.into()
    }
    let mut v: Vec<HWND> = vec![];
    let _ = unsafe { EnumChildWindows(Some(root), Some(add), LPARAM(&raw mut v as isize)) };
    v
}

pub fn main_tray() -> Option<HWND> {
    top_level(w!("Shell_TrayWnd")).into_iter().next()
}

pub fn secondary_trays() -> Vec<HWND> {
    top_level(w!("Shell_SecondaryTrayWnd"))
}

pub fn message(name: &str) -> u32 {
    unsafe { RegisterWindowMessageW(&HSTRING::from(name)) }
}

/// A synchronous message that never waits for a hung Explorer. `None` = not delivered.
pub fn send(h: HWND, msg: u32, wp: usize, lp: isize, ms: u32) -> Option<usize> {
    let mut out = 0usize;
    let ok = unsafe { SendMessageTimeoutW(h, msg, WPARAM(wp), LPARAM(lp), SMTO_ABORTIFHUNG, ms, Some(&mut out)) };
    (ok.0 != 0).then_some(out)
}

pub fn post(h: HWND, msg: u32, wp: usize, lp: isize) {
    let _ = unsafe { PostMessageW(Some(h), msg, WPARAM(wp), LPARAM(lp)) };
}

/// Makes Explorer re-read its tray settings and lay the bar out again.
pub fn tray_settings_changed(tray: HWND) {
    let text = w!("TraySettings");
    for h in std::iter::once(tray).chain(secondary_trays()) {
        send(h, WM_SETTINGCHANGE, 0, text.0 as isize, 600);
    }
}

/// Tells Windows its light or dark mode changed: the taskbar takes black or white text and signs.
pub fn system_theme_changed() {
    let _ = unsafe { SendNotifyMessageW(HWND_BROADCAST, WM_SETTINGCHANGE, WPARAM(0), LPARAM(w!("ImmersiveColorSet").0 as isize)) };
}

pub fn place(h: HWND, after: Option<HWND>, x: i32, y: i32, flags: SET_WINDOW_POS_FLAGS) -> bool {
    unsafe { SetWindowPos(h, after, x, y, 0, 0, flags | SWP_NOSIZE | SWP_NOACTIVATE) }.is_ok()
}

pub fn set_region(h: HWND, shape: Option<(Rect, i32)>) {
    let rgn = shape.map(|(r, radius)| unsafe {
        CreateRoundRectRgn(r.left, r.top, r.right + 1, r.bottom + 1, radius * 2, radius * 2)
    });
    // SAFETY: on success the system owns the region; on failure it is still ours to free.
    unsafe {
        if SetWindowRgn(h, rgn, true) == 0 {
            if let Some(r) = rgn {
                let _ = DeleteObject(r.into());
            }
        }
    }
}

pub fn redraw(h: HWND) {
    let _ = unsafe { RedrawWindow(Some(h), None, None, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE | RDW_FRAME) };
}

pub fn set_accent(h: HWND, a: Accent) {
    #[repr(C)]
    struct Policy {
        state: i32,
        flags: i32,
        abgr: u32,
        animation: i32,
    }
    #[repr(C)]
    struct Data {
        attribute: i32,
        data: *mut c_void,
        size: usize,
    }
    type SetAttribute = unsafe extern "system" fn(HWND, *mut Data) -> BOOL;
    let found = unsafe { GetModuleHandleW(w!("user32.dll")).ok().and_then(|m| GetProcAddress(m, s!("SetWindowCompositionAttribute"))) };
    let Some(f) = found else { return };
    // SAFETY: signature of this undocumented export, unchanged since Windows 7; attribute 19 is WCA_ACCENT_POLICY.
    let f: SetAttribute = unsafe { std::mem::transmute(f) };
    let mut p = Policy { state: a.state, flags: a.flags, abgr: a.abgr, animation: 0 };
    let mut d = Data { attribute: 19, data: (&raw mut p).cast(), size: size_of::<Policy>() };
    let _ = unsafe { f(h, &mut d) };
}

pub fn dword(key: &str, name: &str) -> Option<u32> {
    let (mut v, mut len) = (0u32, 4u32);
    let r = unsafe { RegGetValueW(HKEY_CURRENT_USER, &HSTRING::from(key), &HSTRING::from(name), RRF_RT_REG_DWORD, None, Some((&raw mut v).cast()), Some(&mut len)) };
    r.is_ok().then_some(v)
}

pub fn set_dword(key: &str, name: &str, value: Option<u32>) -> bool {
    let (k, n) = (HSTRING::from(key), HSTRING::from(name));
    match value {
        Some(v) => unsafe { RegSetKeyValueW(HKEY_CURRENT_USER, &k, &n, REG_DWORD.0, Some((&raw const v).cast()), 4) }.is_ok(),
        None => unsafe { RegDeleteKeyValueW(HKEY_CURRENT_USER, &k, &n) }.is_ok(),
    }
}

/// The edge byte Explorer reads when it starts.
pub fn set_stuck_edge(edge: u8) -> bool {
    let (k, n) = (HSTRING::from(STUCK_RECTS), w!("Settings"));
    let (mut b, mut len) = ([0u8; 256], 256u32);
    let r = unsafe { RegGetValueW(HKEY_CURRENT_USER, &k, n, RRF_RT_REG_BINARY, None, Some(b.as_mut_ptr().cast()), Some(&mut len)) };
    if r.is_err() || len < 13 {
        return false;
    }
    b[12] = edge;
    unsafe { RegSetKeyValueW(HKEY_CURRENT_USER, &k, n, REG_BINARY.0, Some(b.as_ptr().cast()), len) }.is_ok()
}

pub fn process_name(pid: u32) -> Option<String> {
    processes().remove(&pid).map(|p| p.exe)
}

/// Whether a module of this file name is mapped into the process. Only ever asked about Explorer.
pub fn has_module(pid: u32, name: &str) -> bool {
    let snap = (0..10).find_map(|_| match unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPMODULE, pid) } {
        Ok(h) => Some(h),
        // ERROR_BAD_LENGTH: the module list changed while it was copied.
        Err(_) => {
            std::thread::sleep(Duration::from_millis(5));
            None
        }
    });
    let Some(snap) = snap else { return false };
    let mut e = MODULEENTRY32W { dwSize: size_of::<MODULEENTRY32W>() as u32, ..Default::default() };
    let mut found = false;
    unsafe {
        let mut ok = Module32FirstW(snap, &mut e).is_ok();
        while ok && !found {
            found = crate::shell::from_wide(&e.szModule).eq_ignore_ascii_case(name);
            ok = Module32NextW(snap, &mut e).is_ok();
        }
        let _ = CloseHandle(snap);
    }
    found
}

/// Start, search and notification panels are full-screen windows of their own but never a film or a game.
fn is_shell_window(h: HWND) -> bool {
    match class_name(h).as_str() {
        "" | "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd" | "MultitaskingViewFrame" | "ForegroundStaging"
        | "NotifyIconOverflowWindow" | "XamlExplorerHostIslandWindow" => true,
        "Windows.UI.Core.CoreWindow" => matches!(
            process_name(window_pid(h)).as_deref(),
            Some("startmenuexperiencehost.exe" | "searchapp.exe" | "searchhost.exe" | "searchui.exe" | "shellexperiencehost.exe" | "lockapp.exe")
        ),
        _ => false,
    }
}

/// The monitor covered by a film, a game or a presentation, if any. `ours` are processes of this app.
pub fn fullscreen_monitor(ours: &[u32]) -> Option<Rect> {
    let fg = unsafe { GetForegroundWindow() };
    if fg.is_invalid() || !unsafe { IsWindowVisible(fg) }.as_bool() || unsafe { IsIconic(fg) }.as_bool() || ours.contains(&window_pid(fg)) {
        return None;
    }
    let (mon, _) = monitor_info(fg)?;
    // Cheap checks first: this runs every second.
    let exclusive = unsafe { SHQueryUserNotificationState() }.is_ok_and(|s| s == QUNS_RUNNING_D3D_FULL_SCREEN);
    let covers = super::plan::is_fullscreen(rect(fg)?, mon, unsafe { IsZoomed(fg) }.as_bool());
    ((exclusive || covers) && !is_shell_window(fg) && !is_cloaked(fg)).then_some(mon)
}

pub fn cursor() -> Option<(i32, i32)> {
    let mut p = POINT::default();
    unsafe { GetCursorPos(&mut p) }.ok().map(|_| (p.x, p.y))
}
