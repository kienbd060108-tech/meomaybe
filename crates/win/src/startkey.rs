//! While our own Start menu is on, the Windows key and the Start button ask us instead of Windows. See `crates/startkey`.
use crate::taskbar::{journal::cache_dir, win};
use std::path::PathBuf;
use windows::core::{w, HSTRING, PCSTR};
use windows::Win32::Foundation::*;
use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};
use windows::Win32::UI::WindowsAndMessaging::*;

static DLL: &[u8] = include_bytes!("../../../hook/meomaybe-start.dll");
/// What the DLL posts to the guard's window; `wParam` 1 = the menu, 2 = searching.
pub const ASKED: u32 = WM_APP + 71;

#[derive(Default)]
pub struct StartKey {
    on: bool,
    /// Explorer's threads that own the desktop and the taskbar, and our hook in each.
    held: Vec<(u32, HHOOK)>,
    dll: Option<HMODULE>,
}

/// The DLL as a file. Its name carries its content, so an older one still held by Explorer is never in the way.
fn file() -> Option<PathBuf> {
    let sum = DLL.iter().fold(0xcbf2_9ce4_8422_2325u64, |h, b| (h ^ *b as u64).wrapping_mul(0x100_0000_01b3));
    let path = cache_dir().join("hook").join(format!("meomaybe-start-{sum:016x}.dll"));
    if std::fs::read(&path).is_ok_and(|b| b == DLL) {
        return Some(path);
    }
    std::fs::create_dir_all(path.parent()?).ok()?;
    std::fs::write(&path, DLL).ok()?;
    Some(path)
}

impl StartKey {
    pub fn set(&mut self, on: bool) -> Result<(), String> {
        self.on = on;
        if on { self.look() } else {
            self.release();
            Ok(())
        }
    }

    fn release(&mut self) {
        for (_, h) in self.held.drain(..) {
            let _ = unsafe { UnhookWindowsHookEx(h) };
        }
        if let Some(d) = self.dll.take() {
            let _ = unsafe { FreeLibrary(d) };
        }
    }

    /// Now and then, and after a new Explorer: hold exactly the threads that exist.
    pub fn look(&mut self) -> Result<(), String> {
        if !self.on {
            return Ok(());
        }
        let desk = unsafe { FindWindowW(w!("Progman"), None) }.ok();
        let mut want: Vec<u32> = [desk, win::main_tray()].into_iter().flatten().map(|h| unsafe { GetWindowThreadProcessId(h, None) }).filter(|t| *t != 0).collect();
        want.dedup();
        if want.is_empty() || (want.len() == self.held.len() && want.iter().all(|t| self.held.iter().any(|h| h.0 == *t))) {
            return Ok(());
        }
        self.release();
        const FAIL: &str = "Không nhận được phím Windows từ Explorer, nên menu Start vẫn là của Windows.";
        type Proc = unsafe extern "system" fn(i32, WPARAM, LPARAM) -> LRESULT;
        unsafe {
            let dll = LoadLibraryW(&HSTRING::from(file().ok_or(FAIL)?.as_os_str())).map_err(|_| FAIL)?;
            self.dll = Some(dll);
            let f = GetProcAddress(dll, PCSTR(c"MeomaybeStartProc".as_ptr().cast())).ok_or(FAIL)?;
            // SAFETY: the DLL is the one embedded above, which exports this as a message hook.
            let f = std::mem::transmute::<unsafe extern "system" fn() -> isize, Proc>(f);
            for t in want {
                self.held.push((t, SetWindowsHookExW(WH_GETMESSAGE, Some(f), Some(dll.into()), t).map_err(|_| FAIL)?));
            }
        }
        Ok(())
    }
}

impl Drop for StartKey {
    fn drop(&mut self) {
        self.release();
    }
}
