//! The largest real picture Windows has for an item, cut to its drawing, as PNG. Same order of attempts as Lumen's dock.
use crate::model::wide;
use std::{ffi::c_void, mem::{size_of, zeroed}, ptr::null_mut};
use windows_sys::Win32::{Graphics::Gdi::*, System::Com::*, UI::{Controls::ILD_TRANSPARENT, Shell::*, WindowsAndMessaging::*}};

pub unsafe fn png(target: &str) -> Option<Vec<u8>> {
    // The shell answers with nothing when many threads ask at once, or while it is still fetching an icon.
    static ONE: std::sync::Mutex<()> = std::sync::Mutex::new(());
    let _one = ONE.lock().unwrap_or_else(|e| e.into_inner());
    let com = CoInitializeEx(std::ptr::null(), COINIT_APARTMENTTHREADED as u32) >= 0;
    let out = (0..4).find_map(|n| { if n > 0 { std::thread::sleep(std::time::Duration::from_millis(120)) } find(target) }).and_then(|i| {
        let mut b = std::io::Cursor::new(Vec::new());
        i.write_to(&mut b, image::ImageFormat::Png).ok()?;
        Some(b.into_inner())
    });
    if com { CoUninitialize() }
    out
}

unsafe fn find(target: &str) -> Option<image::RgbaImage> {
    let mut info: SHFILEINFOW = zeroed();
    let size = size_of::<SHFILEINFOW>() as u32;
    let found = if target.starts_with("shell:") {
        let mut pidl = null_mut();
        if SHParseDisplayName(wide(target).as_ptr(), null_mut(), &mut pidl, 0, null_mut()) < 0 || pidl.is_null() { return None }
        let r = SHGetFileInfoW(pidl as _, 0, &mut info, size, SHGFI_SYSICONINDEX | SHGFI_PIDL);
        CoTaskMemFree(pidl as _);
        r
    } else {
        SHGetFileInfoW(wide(target).as_ptr(), 0, &mut info, size, SHGFI_SYSICONINDEX)
    };
    if found == 0 { return None }
    let iid = windows_sys::core::GUID::from_u128(0x46eb5926_582e_4017_9fdf_e8998daa0950);
    for list_id in [SHIL_JUMBO, SHIL_EXTRALARGE, SHIL_LARGE] {
        let mut list: *mut c_void = null_mut();
        if SHGetImageList(list_id as i32, &iid, &mut list) < 0 || list.is_null() { continue }
        let slot = |n: usize| *(*(list as *const *const *const c_void)).add(n);
        let get: unsafe extern "system" fn(*mut c_void, i32, u32, *mut HICON) -> i32 = std::mem::transmute(slot(10));
        let mut icon: HICON = null_mut();
        let ok = get(list, info.iIcon, ILD_TRANSPARENT, &mut icon) >= 0 && !icon.is_null();
        let release: unsafe extern "system" fn(*mut c_void) -> u32 = std::mem::transmute(slot(2));
        release(list);
        if !ok { continue }
        let side = match list_id { x if x == SHIL_JUMBO => 256, x if x == SHIL_EXTRALARGE => 48, _ => 32 };
        let img = pixels(icon, side);
        DestroyIcon(icon);
        let Some(img) = img else { continue };
        let Some((x0, y0, x1, y1)) = bounds(&img) else { continue };
        let extent = (x1 - x0).max(y1 - y0);
        // Windows puts a small picture into a corner of the jumbo canvas when it has no big one.
        if side == 256 && extent <= 64 { continue }
        let (cx, cy, s) = ((x0 + x1) / 2, (y0 + y1) / 2, extent + extent / 12 + 1);
        let mut out = image::RgbaImage::new(s, s);
        image::imageops::overlay(&mut out, &img, s as i64 / 2 - cx as i64, s as i64 / 2 - cy as i64);
        return Some(out);
    }
    None
}

fn bounds(i: &image::RgbaImage) -> Option<(u32, u32, u32, u32)> {
    let mut b = (u32::MAX, u32::MAX, 0, 0);
    for (x, y, p) in i.enumerate_pixels().filter(|p| p.2 .0[3] > 20) {
        let _ = p;
        b = (b.0.min(x), b.1.min(y), b.2.max(x + 1), b.3.max(y + 1));
    }
    (b.2 > b.0).then_some(b)
}

/// Drawn on black and on white: the difference is the transparency, whatever kind of icon it is.
unsafe fn pixels(icon: HICON, side: i32) -> Option<image::RgbaImage> {
    let mut info: BITMAPINFO = zeroed();
    info.bmiHeader = BITMAPINFOHEADER { biSize: size_of::<BITMAPINFOHEADER>() as u32, biWidth: side, biHeight: -side, biPlanes: 1, biBitCount: 32, ..zeroed() };
    let dc = CreateCompatibleDC(null_mut());
    let mut bits: *mut c_void = null_mut();
    let bmp = CreateDIBSection(dc, &info, DIB_RGB_COLORS, &mut bits, null_mut(), 0);
    if bmp.is_null() || bits.is_null() { DeleteDC(dc); return None }
    let old = SelectObject(dc, bmp as _);
    let n = (side * side * 4) as usize;
    let shot = |rop| {
        PatBlt(dc, 0, 0, side, side, rop);
        DrawIconEx(dc, 0, 0, icon, side, side, 0, null_mut(), DI_NORMAL);
        GdiFlush();
        std::slice::from_raw_parts(bits as *const u8, n).to_vec()
    };
    let (black, white) = (shot(BLACKNESS), shot(WHITENESS));
    SelectObject(dc, old);
    DeleteObject(bmp as _);
    DeleteDC(dc);
    let mut out = Vec::with_capacity(n);
    for (b, w) in black.chunks_exact(4).zip(white.chunks_exact(4)) {
        let a = 255 - (0..3).map(|c| w[c].saturating_sub(b[c]) as u32).max().unwrap_or(0);
        let un = |c: usize| if a == 0 { 0 } else { (b[c] as u32 * 255 / a).min(255) as u8 };
        out.extend([un(2), un(1), un(0), a as u8]);
    }
    image::RgbaImage::from_raw(side as u32, side as u32, out)
}
