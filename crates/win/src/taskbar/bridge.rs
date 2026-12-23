//! Our end of the shared memory, and the only place that loads the hook DLL into explorer.exe.
use super::protocol::*;
use super::{journal::cache_dir, plan::Surface, win};
use crate::shell::processes;
use std::io::Read;
use std::os::windows::fs::OpenOptionsExt;
use std::path::{Path, PathBuf};
use std::sync::atomic::{fence, Ordering};
use std::time::{Duration, Instant};
use windows::core::{s, HSTRING, PCSTR};
use windows::Win32::Foundation::*;
use windows::Win32::Security::Cryptography::{BCryptHash, BCRYPT_SHA256_ALG_HANDLE};
use windows::Win32::Storage::FileSystem::FILE_SHARE_READ;
use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};
use windows::Win32::System::Memory::*;
use windows::Win32::System::Threading::{CreateEventW, ResetEvent, WaitForSingleObject};
use windows::Win32::UI::WindowsAndMessaging::{GetWindowThreadProcessId, SetWindowsHookExW, UnhookWindowsHookEx, WH_GETMESSAGE};

pub const DLL_NAME: &str = "meomaybe-hook.dll";
/// Shipped inside the program: there is no loose file next to it to lose or swap.
static DLL: &[u8] = include_bytes!("../../../../hook/meomaybe-hook.dll");

pub const OLD_ENGINE: &str = "Bản meomaybe cũ đang giữ taskbar. Hãy thoát bản đó ở khay hệ thống (nhấp phải, chọn Thoát) rồi bật lại.";
const STUCK_HOOK: &str = "Explorer vẫn giữ bản móc taskbar cũ. Hãy khởi động lại Explorer rồi bật lại.";
const BAD_DLL: &str = "Tệp meomaybe-hook.dll không đúng bản đã kiểm chứng nên meomaybe không nạp vào Explorer. Hãy cài lại meomaybe.";
const BAD_BUILD: &str = "Bản Windows này chưa được hỗ trợ. Taskbar chỉ tuỳ biến được trên Windows 10 từ 2004 đến 22H2.";
pub const NO_ANSWER: &str = "Explorer chưa phản hồi nên chưa áp dụng được taskbar. Hãy thử lại sau vài giây.";

/// A pagefile-backed section mapped read/write.
struct Section {
    handle: HANDLE,
    view: MEMORY_MAPPED_VIEW_ADDRESS,
    len: usize,
}

impl Section {
    fn create(name: &str, len: usize) -> Result<Section, String> {
        let fail = |e: windows::core::Error| format!("Không tạo được bộ nhớ dùng chung cho taskbar ({}).", e.message());
        unsafe {
            let handle = CreateFileMappingW(INVALID_HANDLE_VALUE, None, PAGE_READWRITE, 0, len as u32, &HSTRING::from(name)).map_err(fail)?;
            Self::view(handle, len).ok_or_else(|| fail(windows::core::Error::from_thread()))
        }
    }

    fn open(name: &str, len: usize) -> Option<Section> {
        unsafe { OpenFileMappingW(FILE_MAP_ALL_ACCESS.0, false, &HSTRING::from(name)).ok().and_then(|h| Self::view(h, len)) }
    }

    unsafe fn view(handle: HANDLE, len: usize) -> Option<Section> {
        let view = unsafe { MapViewOfFile(handle, FILE_MAP_ALL_ACCESS, 0, 0, len) };
        if view.Value.is_null() {
            let _ = unsafe { CloseHandle(handle) };
            return None;
        }
        Some(Section { handle, view, len })
    }

    fn write(&self, at: usize, bytes: &[u8]) {
        assert!(at + bytes.len() <= self.len);
        // SAFETY: in bounds by the assert; the other process only copies out of these pages.
        unsafe { std::ptr::copy_nonoverlapping(bytes.as_ptr(), self.view.Value.cast::<u8>().add(at), bytes.len()) }
    }

    /// `T` must be one of the plain `repr(C)` protocol structs, for which every bit pattern is valid.
    fn read<T: Copy>(&self, at: usize) -> T {
        assert!(at + size_of::<T>() <= self.len);
        // SAFETY: in bounds by the assert.
        unsafe { self.view.Value.cast::<u8>().add(at).cast::<T>().read_unaligned() }
    }
}

impl Drop for Section {
    fn drop(&mut self) {
        // SAFETY: both were created together and are released once.
        unsafe {
            let _ = UnmapViewOfFile(self.view);
            let _ = CloseHandle(self.handle);
        }
    }
}

/// The bytes of a padding-free protocol struct.
fn bytes<T: Copy>(v: &T) -> &[u8] {
    // SAFETY: `Header` and `SlotIn` are packed(4) with only 4 and 8 byte fields, so they contain no padding.
    unsafe { std::slice::from_raw_parts((v as *const T).cast(), size_of::<T>()) }
}

pub fn sha256(data: &[u8]) -> Option<String> {
    let mut out = [0u8; 32];
    unsafe { BCryptHash(BCRYPT_SHA256_ALG_HANDLE, None, data, &mut out) }.is_ok().then(|| out.iter().map(|b| format!("{b:02x}")).collect())
}

/// A verified copy of the DLL in the user's cache, and the open file that keeps anyone from rewriting it while we load it.
pub struct Staged {
    pub path: PathBuf,
    _lock: std::fs::File,
}

pub fn stage() -> Result<Staged, String> {
    stage_in(&cache_dir().join("hook").join(&DLL_SHA256[..12]))
}

pub fn stage_in(dir: &Path) -> Result<Staged, String> {
    if sha256(DLL).as_deref() != Some(DLL_SHA256) {
        return Err(BAD_DLL.into());
    }
    let path = dir.join(DLL_NAME);
    let verified = || {
        let mut f = std::fs::OpenOptions::new().read(true).share_mode(FILE_SHARE_READ.0).open(&path).ok()?;
        let mut b = Vec::with_capacity(DLL.len());
        f.read_to_end(&mut b).ok()?;
        (sha256(&b).as_deref() == Some(DLL_SHA256)).then(|| Staged { path: path.clone(), _lock: f })
    };
    if let Some(s) = verified() {
        return Ok(s);
    }
    let tmp = dir.join(format!("{}.tmp", std::process::id()));
    let _ = std::fs::create_dir_all(dir).and_then(|()| std::fs::write(&tmp, DLL)).and_then(|()| std::fs::rename(&tmp, &path));
    let _ = std::fs::remove_file(&tmp);
    verified().ok_or_else(|| BAD_DLL.into())
}

/// The DLL's own idea of the protocol, compared with ours.
pub fn dll_parity() -> Result<(), String> {
    type Info = unsafe extern "system" fn(*mut u32, i32) -> i32;
    let staged = stage()?;
    let mut got = [0u32; 16];
    unsafe {
        let m = LoadLibraryW(&HSTRING::from(staged.path.as_os_str())).map_err(|e| e.message())?;
        let f = GetProcAddress(m, s!("MeomaybeGetProtocolInfo"));
        if let Some(f) = f {
            // SAFETY: signature from hook/protocol_info.cpp; the buffer has the 16 entries it fills.
            std::mem::transmute::<unsafe extern "system" fn() -> isize, Info>(f)(got.as_mut_ptr(), 16);
        }
        let _ = FreeLibrary(m);
    }
    if got == expected_protocol_info() { Ok(()) } else { Err(BAD_DLL.into()) }
}

fn ours(exe: &str) -> bool {
    let me = std::env::current_exe().ok().and_then(|p| Some(p.file_name()?.to_string_lossy().to_lowercase()));
    exe.starts_with("meomaybe") || me.as_deref() == Some(exe)
}

/// Refuses to share the taskbar with another live engine, and waits out the remains of a dead one.
pub fn claim(tray: Option<HWND>) -> Result<(), String> {
    let all = processes();
    if all.values().any(|p| p.exe == "meomaybe-engine.exe") {
        return Err(OLD_ENGINE.into());
    }
    let begin = Instant::now();
    let mut asked = false;
    while let Some(state) = Section::open(STATE_NAME, STATE_SIZE) {
        let pid = { state.read::<Header>(0).engine_pid };
        drop(state);
        if pid != std::process::id() && all.get(&pid).is_some_and(|p| ours(&p.exe)) {
            return Err(OLD_ENGINE.into());
        }
        // Its owner is gone, so only the hook still holds the section. Its own watchdog needs up to a second.
        if !asked {
            asked = true;
            if let Some(t) = tray {
                win::send(t, win::message(MSG_UNHOOK), 0, 0, 600);
            }
        }
        if begin.elapsed() > Duration::from_millis(3000) {
            return Err(STUCK_HOOK.into());
        }
        std::thread::sleep(Duration::from_millis(40));
    }
    Ok(())
}

/// Reads the live shared memory from any process: the hook's report and one pixel (BGRA) of the picture. For diagnostics.
pub fn peek() -> Option<(SlotOut, impl Fn(i32, i32) -> [u8; 4])> {
    let slot: Slot = Section::open(STATE_NAME, STATE_SIZE)?.read(HEADER_SIZE);
    let (w, h) = ({ slot.input.surf_w }, { slot.input.surf_h });
    let picture = Section::open(SURFACE_NAME, w.max(0) as usize * h.max(0) as usize * 4)?;
    Some((slot.out, move |x, y| if (0..w).contains(&x) && (0..h).contains(&y) { picture.read((y * w + x) as usize * 4) } else { [0; 4] }))
}

/// How many pictures were published so far.
pub fn frames() -> Option<u32> {
    Some(Section::open(STATE_NAME, STATE_SIZE)?.read::<Slot>(HEADER_SIZE).input.surf_seq)
}

/// Waits until Explorer really let go of the DLL.
pub fn wait_unloaded(pid: u32, limit: Duration) -> bool {
    let begin = Instant::now();
    loop {
        if !win::has_module(pid, DLL_NAME) {
            return true;
        }
        if begin.elapsed() > limit {
            return false;
        }
        std::thread::sleep(Duration::from_millis(25));
    }
}

/// Asks whatever hook lives in this taskbar to restore everything and unload.
pub fn unhook(tray: HWND) -> bool {
    win::send(tray, win::message(MSG_UNHOOK), 0, 0, 600).is_some_and(|r| r != 0)
}

pub struct Bridge {
    state: Section,
    surface: Section,
    ready: HANDLE,
    msg_init: u32,
    msg_sync: u32,
    msg_paint: u32,
    msg_live: u32,
    header: Header,
    pub meta: Surface,
    pub tray: HWND,
    pub explorer: u32,
}

impl Bridge {
    /// Creates the shared memory and loads the hook into the thread of `tray`.
    pub fn attach(tray: HWND, notify: HWND, max: (i32, i32)) -> Result<Bridge, String> {
        claim(Some(tray))?;
        let state = Section::create(STATE_NAME, STATE_SIZE)?;
        // Large enough for a bar moved to any edge: the hook keeps the section open, so it cannot grow later.
        let area = [HORIZ_MAX, VERT_MAX, max].iter().map(|m| m.0 as usize * m.1 as usize).max().unwrap_or(0);
        let surface = Section::create(SURFACE_NAME, area * 4)?;
        let ready = unsafe { CreateEventW(None, true, false, &HSTRING::from(READY_NAME)) }.map_err(|e| e.message())?;
        let mut pid = 0;
        let thread = unsafe { GetWindowThreadProcessId(tray, Some(&mut pid)) };
        let mut b = Bridge {
            state,
            surface,
            ready,
            msg_init: win::message(MSG_INIT),
            msg_sync: win::message(MSG_SYNC),
            msg_paint: win::message(MSG_PAINT),
            msg_live: win::message(MSG_LIVEEDIT),
            header: Header { engine_pid: std::process::id(), engine_notify_hwnd: win::id(notify), ..Header::default() },
            meta: Surface { max, seq: 0, generation: 1 },
            tray,
            explorer: pid,
        };
        b.write_header();
        let result = b.inject(thread).and_then(|()| {
            let state = b.telemetry().hook_active;
            match state {
                HOOK_RUNNING => Ok(()),
                HOOK_UNSUPPORTED => Err(BAD_BUILD.into()),
                _ => Err(NO_ANSWER.into()),
            }
        });
        match result {
            Ok(()) => Ok(b),
            Err(e) => {
                // A slow Explorer may still start the hook after we gave up on it.
                unhook(tray);
                Err(e)
            }
        }
    }

    fn inject(&self, thread: u32) -> Result<(), String> {
        if thread == 0 {
            return Err(NO_ANSWER.into());
        }
        type GetMsgProc = unsafe extern "system" fn(i32, WPARAM, LPARAM) -> LRESULT;
        let staged = stage()?;
        let fail = |e: windows::core::Error| format!("Không nạp được phần taskbar vào Explorer ({}).", e.message());
        unsafe {
            let dll = LoadLibraryW(&HSTRING::from(staged.path.as_os_str())).map_err(fail)?;
            let result = (|| {
                let f = GetProcAddress(dll, PCSTR(c"MeomaybeGetMsgProc".as_ptr().cast())).ok_or(BAD_DLL)?;
                // SAFETY: the verified DLL exports this as a GetMsgProc callback.
                let f = std::mem::transmute::<unsafe extern "system" fn() -> isize, GetMsgProc>(f);
                let _ = ResetEvent(self.ready);
                let hook = SetWindowsHookExW(WH_GETMESSAGE, Some(f), Some(dll.into()), thread).map_err(fail)?;
                win::post(self.tray, self.msg_init, std::process::id() as usize, VERSION as isize);
                let ready = WaitForSingleObject(self.ready, 1500) == WAIT_OBJECT_0;
                // The DLL took its own reference in Explorer; the bootstrap hook has done its work.
                let _ = UnhookWindowsHookEx(hook);
                if ready { Ok(()) } else { Err(NO_ANSWER.to_string()) }
            })();
            let _ = FreeLibrary(dll);
            result
        }
    }

    fn write_header(&mut self) {
        self.header.seq = self.header.seq.wrapping_add(1);
        self.state.write(0, bytes(&self.header));
    }

    pub fn telemetry(&self) -> SlotOut {
        self.state.read::<Slot>(HEADER_SIZE).out
    }

    pub fn attached(&self) -> bool {
        win::alive(self.tray) && { self.telemetry().hook_active } == HOOK_RUNNING
    }

    /// Changes the picture size the hook maps. It must fit the section made at `attach`.
    pub fn set_max(&mut self, max: (i32, i32)) -> bool {
        if max == self.meta.max {
            return true;
        }
        if max.0 as usize * max.1 as usize * 4 > self.surface.len {
            return false;
        }
        self.meta = Surface { max, generation: self.meta.generation + 1, ..self.meta };
        true
    }

    /// Before the bar changes size the old pixels mean nothing: transparent is better than noise for one frame.
    pub fn blank(&self, w: i32, h: i32) {
        let n = (w.max(0) as usize * h.max(0) as usize * 4).min(self.surface.len);
        self.surface.write(0, &vec![0; n]);
    }

    pub fn set_modes(&mut self, live_edit: bool, paused: bool, shape_changed: bool) {
        self.header.live_edit_active = i32::from(live_edit);
        self.header.global_flags = if paused { GFLAG_PROTECTED_PAUSE } else { 0 };
        self.header.generation += u32::from(shape_changed);
    }

    /// Hands the configuration over and returns what the hook made of it. `None`: Explorer is busy, try again.
    pub fn sync(&mut self, slot: &SlotIn) -> Option<SlotOut> {
        self.write_header();
        self.state.write(HEADER_SIZE, bytes(slot));
        fence(Ordering::SeqCst);
        win::send(self.tray, self.msg_sync, 0, 0, 400)?;
        Some(self.telemetry())
    }

    pub fn live_edit(&mut self) {
        self.write_header();
        win::post(self.tray, self.msg_live, 0, 0);
    }

    /// Pixels first, then size, then the sequence number the hook compares.
    pub fn publish(&mut self, pixels: &[u8], w: i32, h: i32) -> bool {
        if pixels.len() != (w * h * 4) as usize || w > self.meta.max.0 || h > self.meta.max.1 {
            return false;
        }
        self.surface.write(0, pixels);
        self.meta.seq = self.meta.seq.wrapping_add(1);
        let at = |field: usize| HEADER_SIZE + field;
        self.state.write(at(std::mem::offset_of!(SlotIn, surf_w)), &w.to_le_bytes());
        self.state.write(at(std::mem::offset_of!(SlotIn, surf_h)), &h.to_le_bytes());
        fence(Ordering::SeqCst);
        self.state.write(at(std::mem::offset_of!(SlotIn, surf_seq)), &self.meta.seq.to_le_bytes());
        win::post(self.tray, self.msg_paint, 0, 0);
        true
    }
}

impl Drop for Bridge {
    fn drop(&mut self) {
        let _ = unsafe { CloseHandle(self.ready) };
    }
}

