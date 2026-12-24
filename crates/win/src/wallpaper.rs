//! Puts our scene window between the desktop's wallpaper and its icons, keeps it there across
//! explorer restarts, and reports the pointer while it is over the bare desktop.
//! Windows are passed as `isize` so callers need not share this crate's `windows` version.

use crate::shell::{self, class_name, Key, Watch};
use parking_lot::Mutex;
use std::collections::HashMap;
use std::time::Duration;
use windows::core::{w, HSTRING, PCWSTR};
use windows::Win32::Foundation::{COLORREF, HWND, LPARAM, POINT, WPARAM};
use windows::Win32::Graphics::Gdi::{MapWindowPoints, RedrawWindow, RDW_ALLCHILDREN, RDW_ERASE, RDW_INVALIDATE};
use windows::Win32::System::Registry::HKEY_CURRENT_USER;
use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON};
use windows::Win32::UI::WindowsAndMessaging::*;

fn handle(v: isize) -> HWND {
    HWND(v as *mut _)
}

/// False once the desktop the window lived in is gone: a child dies with its parent.
pub fn is_alive(hwnd: isize) -> bool {
    alive(handle(hwnd))
}

fn alive(h: HWND) -> bool {
    !h.is_invalid() && unsafe { IsWindow(Some(h)) }.as_bool()
}

fn child(parent: Option<HWND>, after: Option<HWND>, class: PCWSTR) -> Option<HWND> {
    unsafe { FindWindowExW(parent, after, class, PCWSTR::null()) }.ok().filter(|h| !h.is_invalid())
}

fn progman() -> Option<HWND> {
    unsafe { FindWindowW(w!("Progman"), None) }.ok().filter(|h| !h.is_invalid())
}

/// The layout of Windows 11 24H2 and some late Windows 10 updates: Progman draws no surface of its
/// own and both the icons and the wallpaper layer are its children.
fn raised(progman: HWND) -> bool {
    unsafe { GetWindowLongPtrW(progman, GWL_EXSTYLE) as u32 & WS_EX_NOREDIRECTIONBITMAP.0 != 0 }
}

struct Host {
    parent: HWND,
    /// Set on a raised desktop: we go right below this and above `worker`.
    icons: Option<HWND>,
    worker: HWND,
}

fn find_host() -> Result<Host, String> {
    const NONE: &str = "Không tìm thấy lớp hình nền của màn hình nền. Hãy khởi động lại Explorer rồi thử lại.";
    let progman = progman().ok_or(NONE)?;
    // Asks Progman to create the WorkerW behind the icons. Both forms are needed across builds.
    for lparam in [0, 1] {
        unsafe {
            SendMessageTimeoutW(progman, 0x052C, WPARAM(0xD), LPARAM(lparam), SMTO_NORMAL, 1000, None);
        }
    }
    if raised(progman) {
        let worker = child(Some(progman), None, w!("WorkerW")).ok_or(NONE)?;
        let icons = child(Some(progman), None, w!("SHELLDLL_DefView")).ok_or(NONE)?;
        return Ok(Host { parent: progman, icons: Some(icons), worker });
    }
    let worker = shell::top_windows()
        .into_iter()
        .filter(|&top| child(Some(top), None, w!("SHELLDLL_DefView")).is_some())
        .find_map(|top| child(None, Some(top), w!("WorkerW")))
        .ok_or(NONE)?;
    Ok(Host { parent: worker, icons: None, worker })
}

#[derive(Clone, Copy)]
struct Attached {
    rect: [i32; 4],
    host: isize,
    style: isize,
    ex_style: isize,
}

static ATTACHED: Mutex<Option<HashMap<isize, Attached>>> = Mutex::new(None);

fn known(hwnd: isize) -> Option<Attached> {
    ATTACHED.lock().as_ref().and_then(|m| m.get(&hwnd).copied())
}

/// Places `hwnd` behind the desktop icons, filling `rect` (left, top, right, bottom on screen).
/// Calling it again moves it, or re-attaches it.
pub fn attach(hwnd: isize, rect: [i32; 4]) -> Result<(), String> {
    let h = handle(hwnd);
    if !alive(h) {
        return Err("Cửa sổ hình nền không còn nữa.".into());
    }
    let _turn = shell::Turn::take();
    let host = find_host()?;
    let (style, ex_style) = match known(hwnd) {
        Some(a) => (a.style, a.ex_style),
        None => unsafe { (GetWindowLongPtrW(h, GWL_STYLE), GetWindowLongPtrW(h, GWL_EXSTYLE)) },
    };
    unsafe {
        let child_style = (style as u32 & !(WS_POPUP.0 | WS_CAPTION.0 | WS_THICKFRAME.0)) | WS_CHILD.0 | WS_VISIBLE.0;
        SetWindowLongPtrW(h, GWL_STYLE, child_style as isize);
        let mut ex = (ex_style as u32 | WS_EX_NOACTIVATE.0 | WS_EX_TOOLWINDOW.0) & !WS_EX_APPWINDOW.0;
        if host.icons.is_some() {
            ex |= WS_EX_LAYERED.0;
        }
        SetWindowLongPtrW(h, GWL_EXSTYLE, ex as isize);
        if host.icons.is_some() {
            // Must be layered and opaque before it gets the new parent.
            let _ = SetLayeredWindowAttributes(h, COLORREF(0), 255, LWA_ALPHA);
        }
        SetParent(h, Some(host.parent)).map_err(|e| format!("Không gắn được hình nền vào màn hình nền: {}", e.message()))?;

        let mut points = [POINT { x: rect[0], y: rect[1] }, POINT { x: rect[2], y: rect[3] }];
        MapWindowPoints(None, Some(host.parent), &mut points);
        let (x, y) = (points[0].x.min(points[1].x), points[0].y);
        let (width, height) = (rect[2] - rect[0], rect[3] - rect[1]);
        let flags = SWP_NOACTIVATE | SWP_FRAMECHANGED | SWP_SHOWWINDOW;
        let (after, flags) = match host.icons {
            Some(icons) => (Some(icons), flags),
            None => (None, flags | SWP_NOZORDER),
        };
        SetWindowPos(h, after, x, y, width, height, flags).map_err(|e| format!("Không đặt được hình nền đúng chỗ: {}", e.message()))?;
        if host.icons.is_some() {
            let _ = SetWindowPos(host.worker, Some(HWND_BOTTOM), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
        } else {
            let _ = ShowWindow(host.worker, SW_SHOWNA);
        }
    }
    ATTACHED.lock().get_or_insert_default().insert(hwnd, Attached { rect, host: host.parent.0 as isize, style, ex_style });
    Ok(())
}

/// Hides the window, gives it its old parent and style back and repaints the desktop.
pub fn detach(hwnd: isize) {
    let Some(a) = ATTACHED.lock().as_mut().and_then(|m| m.remove(&hwnd)) else { return };
    let h = handle(hwnd);
    let _turn = shell::Turn::take();
    if alive(h) {
        unsafe {
            let _ = ShowWindow(h, SW_HIDE);
            let _ = SetParent(h, None);
            SetWindowLongPtrW(h, GWL_STYLE, a.style & !(WS_VISIBLE.0 as isize));
            SetWindowLongPtrW(h, GWL_EXSTYLE, a.ex_style);
        }
    }
    refresh_desktop();
}

/// Repaints the user's own wallpaper. Nothing is written: his setting stays as it is.
pub fn refresh_desktop() {
    let Some(progman) = progman() else { return };
    // Setting the wallpaper again destroys the WorkerW of a raised desktop, and ends a slideshow.
    let kind = Key::open(HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Explorer\Wallpapers")
        .and_then(|k| k.number("BackgroundType"))
        .unwrap_or(0);
    if !raised(progman) && kind == 0 {
        let mut path = [0u16; 1024];
        let got = unsafe {
            SystemParametersInfoW(SPI_GETDESKWALLPAPER, path.len() as u32, Some(path.as_mut_ptr().cast()), Default::default())
        };
        let current = HSTRING::from(shell::from_wide(&path));
        // With several monitors each may have its own picture, and this call would put one on all of them.
        let one = unsafe { GetSystemMetrics(SM_CMONITORS) } == 1;
        if got.is_ok() && one && std::path::Path::new(&current.to_string()).is_file() {
            unsafe {
                let _ = SystemParametersInfoW(SPI_SETDESKWALLPAPER, 0, Some(current.as_ptr().cast_mut().cast()), SPIF_SENDCHANGE);
            }
        }
    }
    let windows = shell::top_windows().into_iter().filter(|&h| matches!(class_name(h).as_str(), "Progman" | "WorkerW"));
    for h in windows {
        unsafe {
            let _ = RedrawWindow(Some(h), None, None, RDW_ERASE | RDW_INVALIDATE | RDW_ALLCHILDREN);
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    /// Explorer rebuilt the desktop and the window was put back.
    Reattached(isize),
    /// The window died with the old desktop; create a new one and `attach` it.
    Lost(isize),
}

/// Watches the attached windows. Keep the returned value as long as any wallpaper is attached.
/// Re-attaching sends messages to the window, so its thread must be running a message loop.
pub fn watch(mut cb: impl FnMut(Event) + Send + 'static) -> Watch {
    Watch::every(Duration::from_secs(1), move || {
        let all: Vec<(isize, Attached)> = ATTACHED.lock().iter().flatten().map(|(&k, &v)| (k, v)).collect();
        for (id, a) in all {
            let h = handle(id);
            if !alive(h) {
                if ATTACHED.lock().as_mut().and_then(|m| m.remove(&id)).is_some() {
                    cb(Event::Lost(id));
                }
                continue;
            }
            let intact = alive(handle(a.host)) && unsafe { GetAncestor(h, GA_PARENT) }.0 as isize == a.host;
            // The new explorer may need a few seconds; a failure is retried on the next tick.
            if !intact && known(id).is_some() && attach(id, a.rect).is_ok() {
                cb(Event::Reattached(id));
            }
        }
    })
}

// ---------------------------------------------------------------- pointer

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Pointer {
    /// Physical screen pixels.
    pub x: i32,
    pub y: i32,
    pub down: bool,
}

/// What to report for a new reading, if anything.
fn pointer_news(last: Option<Pointer>, now: Pointer, on_desktop: bool) -> (Option<Pointer>, Option<Pointer>) {
    if on_desktop {
        (Some(now), (last != Some(now)).then_some(now))
    } else {
        // Leaving with the button held must not leave the page thinking it is still down.
        (None, last.filter(|p| p.down).map(|p| Pointer { down: false, ..p }))
    }
}

fn on_bare_desktop(at: POINT) -> bool {
    let h = unsafe { WindowFromPoint(at) };
    let root = unsafe { GetAncestor(h, GA_ROOT) };
    !root.is_invalid() && matches!(class_name(root).as_str(), "Progman" | "WorkerW")
}

/// Polls the pointer (no hooks): 60 Hz while it moves, 10 Hz while it rests.
pub fn watch_pointer(mut cb: impl FnMut(Pointer) + Send + 'static) -> Watch {
    Watch::spawn(move |signal, _| {
        let mut last = None;
        let mut before = (POINT::default(), false);
        let mut still = 0u32;
        while signal.wait(Duration::from_millis(if still < 30 { 16 } else { 100 })) {
            let mut at = POINT::default();
            if unsafe { GetCursorPos(&mut at) }.is_err() {
                continue;
            }
            let keys = unsafe { GetAsyncKeyState(VK_LBUTTON.0 as i32) };
            let down = keys < 0;
            // The low bit: pressed and let go between two looks. Without it a quick tap would be missed.
            if keys & 1 != 0 && !down && !before.1 && on_bare_desktop(at) {
                cb(Pointer { x: at.x, y: at.y, down: true });
                last = Some(Pointer { x: at.x, y: at.y, down: true });
                before.1 = true;
                still = 0;
                continue;
            }
            still = if (at, down) == before { still.saturating_add(1) } else { 0 };
            before = (at, down);
            let (next, news) = pointer_news(last, Pointer { x: at.x, y: at.y, down }, on_bare_desktop(at));
            last = next;
            if let Some(p) = news {
                cb(p);
            }
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pointer_reports_changes_and_releases_on_leaving() {
        let a = Pointer { x: 1, y: 2, down: false };
        let held = Pointer { down: true, ..a };
        assert_eq!(pointer_news(None, a, true), (Some(a), Some(a)));
        assert_eq!(pointer_news(Some(a), a, true), (Some(a), None));
        assert_eq!(pointer_news(Some(a), held, false), (None, None));
        assert_eq!(pointer_news(Some(held), held, false), (None, Some(a)));
    }
}
