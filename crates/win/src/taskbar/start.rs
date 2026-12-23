//! Keeps the Windows 10 Start menu over the bar. Never an accent on it: DWM ignores the region of its full-screen window
//! and would blur the whole screen.
use super::plan::{self, Rect, StartMenu};
use super::win;
use crate::shell::{class_name, is_cloaked, window_pid};
use mm_core::model::Taskbar;
use windows::core::{w, BOOL};
use windows::Win32::Foundation::HWND;
use windows::Win32::Graphics::Gdi::*;
use windows::Win32::UI::WindowsAndMessaging::{SWP_NOSIZE, SWP_NOZORDER};

windows_core::link!("user32.dll" "system" fn PrintWindow(hwnd: HWND, hdc: HDC, flags: u32) -> BOOL);
const PW_RENDERFULLCONTENT: u32 = 2;

pub fn is_start_menu(h: HWND) -> bool {
    class_name(h) == "Windows.UI.Core.CoreWindow" && win::process_name(window_pid(h)).as_deref() == Some("startmenuexperiencehost.exe")
}

/// The menu lives in the immersive band, where only `FindWindowEx` finds it.
pub fn find() -> Option<HWND> {
    win::top_level(w!("Windows.UI.Core.CoreWindow")).into_iter().find(|h| is_start_menu(*h))
}

/// A picture of the window as bottom-up-free 32-bit BGRA.
fn picture(h: HWND, w: i32, height: i32) -> Option<Vec<u8>> {
    if !(1..=8192).contains(&w) || !(1..=8192).contains(&height) {
        return None;
    }
    let header = BITMAPINFOHEADER {
        biSize: size_of::<BITMAPINFOHEADER>() as u32,
        biWidth: w,
        biHeight: -height,
        biPlanes: 1,
        biBitCount: 32,
        ..Default::default()
    };
    let bmi = BITMAPINFO { bmiHeader: header, ..Default::default() };
    let mut bits = std::ptr::null_mut();
    // SAFETY: the bitmap outlives the copy of its w*h*4 bytes, and every object is released in reverse order.
    unsafe {
        let dc = CreateCompatibleDC(None);
        let bmp = CreateDIBSection(Some(dc), &bmi, DIB_RGB_COLORS, &mut bits, None, 0);
        let out = bmp.ok().and_then(|bmp| {
            let old = SelectObject(dc, bmp.into());
            let ok = PrintWindow(h, dc, PW_RENDERFULLCONTENT).as_bool();
            let _ = GdiFlush();
            let v = (ok && !bits.is_null()).then(|| std::slice::from_raw_parts(bits.cast::<u8>(), (w * height * 4) as usize).to_vec());
            SelectObject(dc, old);
            let _ = DeleteObject(bmp.into());
            v
        });
        let _ = DeleteDC(dc);
        out
    }
}

/// Moves the visible panel over the bar. `known` is the panel measured last time; a measured one is returned.
pub fn place(h: HWND, tb: &Taskbar, tray: Option<HWND>, known: Option<Rect>, measure: bool) -> Option<Rect> {
    if !win::alive(h) || is_cloaked(h) {
        return known;
    }
    let (Some(r), Some((monitor, work))) = (win::rect(h), win::monitor_info(h)) else { return known };
    let (w, height) = (r.w(), r.h());
    if w < 100 || height < 100 {
        return known;
    }
    let bar = tray.and_then(win::bar).filter(|b| b.monitor == monitor);
    let scale = bar.map_or(1.0, |b| b.scale());
    let mut found = known.filter(|p| p.right <= w && p.bottom <= height);
    let canvas = w >= monitor.w() - 40;
    let panel = if canvas {
        if measure {
            found = picture(h, w, height).and_then(|p| plan::panel_bounds(&p, w, height)).or(found);
        }
        found.unwrap_or_else(|| plan::default_panel(w, height, scale))
    } else {
        Rect::new(0, 0, w, height)
    };
    let (x, y) = plan::start_position(tb, &StartMenu { monitor, work, bar, panel });
    if (x, y) != (r.left, r.top) {
        win::place(h, None, x, y, SWP_NOSIZE | SWP_NOZORDER);
    }
    let radius = ((if tb.radius > 0.0 { tb.radius } else { 12.0 }).clamp(8.0, 22.0) * scale).round() as i32;
    win::set_region(h, Some((panel, radius)));
    found
}

pub fn restore(h: HWND, original: Rect) {
    if win::alive(h) && is_start_menu(h) {
        win::set_region(h, None);
        win::place(h, None, original.left, original.top, SWP_NOSIZE | SWP_NOZORDER);
    }
}
