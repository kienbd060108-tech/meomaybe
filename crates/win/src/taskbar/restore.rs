//! Puts the original taskbar back, from the journal alone: the same code serves a clean stop, a crash and `--restore`.
use super::journal::{Journal, Tray, Win};
use super::plan::{self, Accent, Bar, Rect};
use super::{bridge, start, win};
use crate::shell::{class_name, processes, window_pid};
use mm_core::model::Edge;
use std::path::Path;
use std::time::{Duration, Instant};
use windows::core::w;
use windows::Win32::Foundation::{CloseHandle, HWND, LPARAM, POINT, RECT, WPARAM};
use windows::Win32::System::Threading::{OpenProcess, TerminateProcess, PROCESS_TERMINATE};
use windows::Win32::UI::Shell::ShellExecuteW;
use windows::Win32::UI::WindowsAndMessaging::*;

const QUIET: SET_WINDOW_POS_FLAGS = SET_WINDOW_POS_FLAGS(SWP_NOACTIVATE.0 | SWP_NOSENDCHANGING.0 | SWP_ASYNCWINDOWPOS.0);

pub fn capture(root: HWND) -> Tray {
    let at = win::rect(root).unwrap_or_default();
    let record = |h: HWND, r: Rect| Win {
        hwnd: win::id(h),
        parent: unsafe { GetAncestor(h, GA_PARENT) }.0 as usize as u64,
        class: class_name(h),
        rect: r,
        visible: win::visible(h),
        style: unsafe { GetWindowLongPtrW(h, GWL_STYLE) } as u32,
        ex_style: unsafe { GetWindowLongPtrW(h, GWL_EXSTYLE) } as u32,
    };
    let mut windows = vec![record(root, at)];
    windows.extend(win::descendants(root).into_iter().filter_map(|h| {
        let r = win::rect(h)?;
        Some(record(h, Rect::new(r.left - at.left, r.top - at.top, r.right - at.left, r.bottom - at.top)))
    }));
    Tray { hwnd: win::id(root), windows }
}

/// Changes the thickness the way a user drags the edge; Explorer snaps it to whole rows.
pub fn resize(tray: HWND, bar: &Bar, thickness: i32) {
    let (r, side) = plan::sizing_rect(bar, thickness);
    let mut rc = RECT { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    unsafe {
        // SAFETY: WM_SIZING is marshalled by the system; `rc` outlives the synchronous call.
        SendMessageTimeoutW(tray, WM_SIZING, WPARAM(side), LPARAM(&raw mut rc as isize), SMTO_ABORTIFHUNG, 600, None);
        let _ = SetWindowPos(tray, None, rc.left, rc.top, rc.right - rc.left, rc.bottom - rc.top, SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED);
    }
    win::send(tray, WM_EXITSIZEMOVE, 0, 0, 600);
}

/// Moves the bar to another edge the way a user drags it there, so Explorer and every icon stay alive. Explorer goes by
/// the pointer, which is lent for a moment. The bar must be unlocked and our hook gone. `false`: it did not go.
pub fn drag_to(tray: HWND, edge: Edge) -> bool {
    // A hand on the mouse or an Explorer still busy with its restore spoils a try, and the way out of that ends Explorer.
    [30, 120, 400].into_iter().any(|settle| drag_once(tray, edge, Duration::from_millis(settle)))
}

fn drag_once(tray: HWND, edge: Edge, settle: Duration) -> bool {
    let _turn = crate::shell::Turn::take();
    let Some(bar) = win::bar(tray) else { return false };
    let (m, t) = (bar.monitor, bar.thickness());
    let (mut rc, to) = match edge {
        Edge::Left => (RECT { left: m.left, top: m.top, right: m.left + t, bottom: m.bottom }, (m.left + 2, m.top + m.h() / 2)),
        Edge::Right => (RECT { left: m.right - t, top: m.top, right: m.right, bottom: m.bottom }, (m.right - 3, m.top + m.h() / 2)),
        Edge::Top => (RECT { left: m.left, top: m.top, right: m.right, bottom: m.top + t }, (m.left + m.w() / 2, m.top + 2)),
        Edge::Bottom => (RECT { left: m.left, top: m.bottom - t, right: m.right, bottom: m.bottom }, (m.left + m.w() / 2, m.bottom - 3)),
    };
    let mut back = POINT::default();
    unsafe {
        let _ = GetCursorPos(&mut back);
        win::send(tray, WM_ENTERSIZEMOVE, 0, 0, 600);
        let _ = SetCursorPos(to.0, to.1);
        // The position Explorer asks for may be the one of the last message it took from its queue.
        win::post(tray, WM_NULL, 0, 0);
        std::thread::sleep(settle);
        // SAFETY: WM_MOVING is marshalled by the system; `rc` outlives the synchronous call. 9 is what Windows sends for a move.
        SendMessageTimeoutW(tray, WM_MOVING, WPARAM(9), LPARAM(&raw mut rc as isize), SMTO_ABORTIFHUNG, 600, None);
        let _ = SetWindowPos(tray, None, rc.left, rc.top, rc.right - rc.left, rc.bottom - rc.top, SWP_NOZORDER | SWP_NOACTIVATE);
        win::send(tray, WM_EXITSIZEMOVE, 0, 0, 1500);
        let _ = SetCursorPos(back.x, back.y);
    }
    let begin = Instant::now();
    while begin.elapsed() < Duration::from_millis(500) {
        if win::bar(tray).is_some_and(|b| b.edge() == edge && b.rect.w().min(b.rect.h()) < 200) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(20));
    }
    false
}

/// Ends the shell process. Winlogon starts it again; when it does not, `start_shell` has to.
pub fn end_shell(tray: HWND) {
    let pid = window_pid(tray);
    if pid != 0 && class_name(tray) == "Shell_TrayWnd" {
        unsafe {
            if let Ok(h) = OpenProcess(PROCESS_TERMINATE, false, pid) {
                let _ = TerminateProcess(h, 1);
                let _ = CloseHandle(h);
            }
        }
    }
}

pub fn start_shell() {
    if !processes().values().any(|p| p.exe == "explorer.exe") {
        unsafe { ShellExecuteW(None, w!("open"), w!("explorer.exe"), None, None, SW_SHOWNORMAL) };
    }
}

/// Undoes what we did to the windows of one bar. `positions` only when nobody else already put them back.
pub fn windows_back(t: &Tray, explorer: u32, positions: bool) {
    let root = win::hwnd(t.hwnd);
    let Some(at) = win::rect(root) else { return };
    let mine = |w: &&Win| {
        let h = win::hwnd(w.hwnd);
        win::alive(h) && window_pid(h) == explorer && class_name(h) == w.class
    };
    for w in t.windows.iter().skip(1).filter(mine) {
        let h = win::hwnd(w.hwnd);
        if w.visible && !win::visible(h) {
            let _ = unsafe { ShowWindowAsync(h, SW_SHOWNA) };
        }
        let list = w.class == "MSTaskListWClass";
        if positions && (w.parent == t.hwnd || list) {
            let parent = win::rect(win::hwnd(w.parent)).unwrap_or(at);
            let (x, y) = (at.left + w.rect.left - parent.left, at.top + w.rect.top - parent.top);
            if win::rect(h).is_some_and(|r| (r.left, r.top) != (at.left + w.rect.left, at.top + w.rect.top)) {
                win::place(h, None, x, y, SWP_NOZORDER | QUIET);
            }
        }
    }
    // The hook lifts Start, Search and the tray over the button band.
    let order: Vec<u64> = t.windows.iter().skip(1).filter(|w| w.parent == t.hwnd).filter(mine).map(|w| w.hwnd).collect();
    let now: Vec<u64> = win::children(Some(root), windows::core::PCWSTR::null()).into_iter().map(win::id).filter(|h| order.contains(h)).collect();
    if order != now {
        let mut after = HWND_TOP;
        for &h in &order {
            win::place(win::hwnd(h), Some(after), 0, 0, SWP_NOMOVE | QUIET);
            after = win::hwnd(h);
        }
    }
}

/// Styles applied from outside: region, accent, icon position.
pub fn bar_back(t: &Tray, explorer: u32) {
    let root = win::hwnd(t.hwnd);
    if !win::alive(root) || window_pid(root) != explorer {
        return;
    }
    win::set_region(root, None);
    win::set_accent(root, Accent { state: 0, flags: 0, abgr: 0 });
    // Explorer answers by applying its own accent again.
    win::post(root, win::WM_DWMCOMPOSITIONCHANGED, 1, 0);
    windows_back(t, explorer, true);
    win::redraw(root);
}

/// The record must be kept: rows or edge could not be put back without a taskbar.
pub const NO_TASKBAR: &str = "Explorer chưa chạy lại nên taskbar chưa về đủ như cũ. Mở lại meomaybe hoặc chạy Khoi-phuc.bat để trả nốt.";

pub fn put_back(j: &Journal, unload: Duration) -> Result<(), String> {
    let mut tray = win::main_tray();
    let needs = j.edge.is_some() || j.thickness.is_some();
    if needs && tray.is_none() {
        let begin = Instant::now();
        while tray.is_none() && begin.elapsed() < Duration::from_secs(6) {
            std::thread::sleep(Duration::from_millis(100));
            tray = win::main_tray();
        }
        if tray.is_none() {
            start_shell();
        }
    }
    let mut unloaded = true;
    if let Some(t) = tray {
        let pid = window_pid(t);
        let handled = bridge::unhook(t);
        if handled {
            unloaded = bridge::wait_unloaded(pid, unload);
        }
        if win::id(t) == j.tray.hwnd && pid == j.explorer {
            if handled { windows_back(&j.tray, pid, false) } else { bar_back(&j.tray, pid) }
        }
        for s in &j.secondary {
            bar_back(s, j.explorer);
        }
        // Before the registry: that may lock the bar again.
        if let Some(e) = j.edge.and_then(plan::edge_of).filter(|e| win::bar(t).is_some_and(|b| b.edge() != *e)) {
            drag_to(t, e);
        }
        if let (Some(want), Some(bar)) = (j.thickness, win::bar(t)) {
            if bar.thickness() != want {
                resize(t, &bar, want);
            }
        }
    }
    if let Some((h, r)) = j.start {
        start::restore(win::hwnd(h), r);
    }
    // Registry strictly last: Explorer's change listeners stall it for half a second.
    let mut dirty = false;
    for r in &j.registry {
        if win::dword(&r.key, &r.name) != r.value {
            dirty |= win::set_dword(&r.key, &r.name, r.value);
            if r.key == win::PERSONALIZE {
                win::system_theme_changed();
            }
        }
    }
    if let Some(t) = tray {
        if dirty {
            win::tray_settings_changed(t);
        }
        // It would not be dragged, so Explorer has to read the edge anew.
        if j.edge.is_some_and(|e| win::bar(t).is_some_and(|b| plan::stuck_edge(b.edge()) != e) && win::set_stuck_edge(e)) {
            end_shell(t);
            let begin = Instant::now();
            while begin.elapsed() < Duration::from_secs(4) && win::main_tray().is_none_or(|n| n == t) {
                std::thread::sleep(Duration::from_millis(100));
            }
            start_shell();
        }
    }
    if needs && tray.is_none() {
        return Err(NO_TASKBAR.into());
    }
    if unloaded { Ok(()) } else { Err("Taskbar đã về như cũ nhưng Explorer chưa nhả tệp móc. Khởi động lại Explorer nếu cần cài lại meomaybe.".into()) }
}

/// Before an update: everything back except the edge, which the new version would only move again. What it was stays on record.
pub fn restore_for_update(path: &Path) -> Result<bool, String> {
    let Some(mut j) = Journal::load(path) else { return restore_file(path) };
    let edge = j.edge.take();
    j.save(path)?;
    let r = restore_file(path)?;
    if edge.is_some() {
        Journal { edge, ..Default::default() }.save(path)?;
    }
    Ok(r)
}

/// Left by an update: nothing but the original edge.
pub fn only_edge(path: &Path) -> Option<Journal> {
    Journal::load(path).filter(|j| *j == Journal { edge: j.edge, ..Default::default() })
}

/// Restores from the file a dead process left behind. Nothing to do is success.
pub fn restore_file(path: &Path) -> Result<bool, String> {
    let Some(j) = Journal::load(path) else {
        // No journal, yet a hook may still sit there (its owner was killed within the last second).
        if let Some(t) = win::main_tray().filter(|t| win::has_module(window_pid(*t), bridge::DLL_NAME)) {
            if bridge::unhook(t) {
                bridge::wait_unloaded(window_pid(t), Duration::from_millis(2500));
            }
        }
        // Unreadable is not worthless: keep it for a person to look at.
        let _ = std::fs::rename(path, path.with_extension("bad"));
        return Ok(false);
    };
    let r = put_back(&j, Duration::from_millis(2500));
    if !matches!(&r, Err(e) if e == NO_TASKBAR) {
        let _ = std::fs::remove_file(path);
    }
    r.map(|()| true)
}
