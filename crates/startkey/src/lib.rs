//! The one thing that has to happen inside Explorer for our own Start menu: the Windows key and a click on the Start button
//! arrive there. A message hook on Explorer's own threads, which Windows removes with the process that set it, so nothing
//! can stay behind. Not a keyboard hook: no other program is touched.
#![cfg(windows)]
#![allow(non_snake_case)]
use windows_sys::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetKeyState, MOD_WIN, VK_SHIFT};
use windows_sys::Win32::UI::WindowsAndMessaging::*;

/// `WM_APP + 71`; 1 = the menu, 2 = straight to searching.
const ASKED: u32 = WM_APP + 71;

fn is_start(h: HWND) -> i32 {
    let mut name = [0u16; 32];
    let n = unsafe { GetClassNameW(h, name.as_mut_ptr(), 32) }.max(0) as usize;
    let is = |s: &str| s.encode_utf16().eq(name[..n].iter().copied());
    if is("Start") { 1 } else if is("TrayDummySearchControl") { 2 } else { 0 }
}

/// # Safety
/// Called by Windows as a `WH_GETMESSAGE` hook.
#[no_mangle]
pub unsafe extern "system" fn MeomaybeStartProc(code: i32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    unsafe {
        if code == HC_ACTION as i32 && wp == PM_REMOVE as usize && lp != 0 {
            // SAFETY: for this hook `lp` is the message about to be handled, and it may be changed.
            let m = &mut *(lp as *mut MSG);
            let what = match m.message {
                WM_SYSCOMMAND if m.wParam & 0xFFF0 == SC_TASKLIST as usize => 1,
                WM_HOTKEY if m.lParam as u32 & 0xFFFF == MOD_WIN && matches!((m.lParam as u32 >> 16) as u8, b'S' | b'Q') => 2,
                // With Shift it stays the Start menu of Windows.
                WM_LBUTTONDOWN | WM_LBUTTONUP | WM_LBUTTONDBLCLK if GetKeyState(VK_SHIFT as i32) >= 0 => is_start(m.hwnd),
                _ => 0,
            };
            if what != 0 {
                let class: Vec<u16> = "meomaybe-guard\0".encode_utf16().collect();
                let to = FindWindowW(class.as_ptr(), std::ptr::null());
                // Nobody there: Windows' own menu opens as ever.
                if !to.is_null() {
                    if m.message != WM_LBUTTONDOWN && m.message != WM_LBUTTONDBLCLK {
                        // The key press came to Explorer, so only Explorer may hand the keyboard on.
                        AllowSetForegroundWindow(ASFW_ANY);
                        PostMessageW(to, ASKED, what as usize, 0);
                    }
                    m.message = WM_NULL;
                }
            }
        }
        CallNextHookEx(std::ptr::null_mut(), code, wp, lp)
    }
}
