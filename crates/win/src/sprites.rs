//! Chibi that walk on the taskbar and the trail behind the pointer: two small click-through windows, no hooks.
#![cfg_attr(not(windows), allow(dead_code))]
use crate::taskbar::plan::{Bar, Rect};
use mm_core::model::Edge;

#[cfg(windows)]
pub use live::Sprites;

/// The floor chibi walk on: left end, height of the ground and length, in screen pixels. They stay on the longest island;
/// a bar on another edge has no top to stand on, so there they use the bottom of the screen.
fn floor(bar: &Bar, islands: &[Rect]) -> (i32, i32, i32) {
    let m = bar.monitor;
    match islands.iter().max_by_key(|r| r.w()) {
        Some(r) if bar.edge() == Edge::Bottom => (r.left, r.top, r.w()),
        _ if bar.edge() == Edge::Bottom => (bar.rect.left, bar.rect.top, bar.rect.w()),
        _ => (m.left, m.bottom, m.w()),
    }
}

/// An auto-hidden bar slides out of its monitor and takes everybody along.
fn is_out(bar: &Bar) -> bool {
    let (r, m) = (bar.rect, bar.monitor);
    r.top >= m.bottom - 4 || r.bottom <= m.top + 4 || r.left >= m.right - 4 || r.right <= m.left + 4
}

/// The smallest rectangle around boxes given as left, top, width, height, inside a `w` x `h` picture.
fn around(boxes: impl Iterator<Item = (i32, i32, i32, i32)>, w: i32, h: i32) -> Option<Rect> {
    boxes
        .map(|(x, y, bw, bh)| Rect::new(x.max(0), y.max(0), (x + bw).min(w), (y + bh).min(h)))
        .filter(|r| r.w() > 0 && r.h() > 0)
        .reduce(|a, b| Rect::new(a.left.min(b.left), a.top.min(b.top), a.right.max(b.right), a.bottom.max(b.bottom)))
}

#[cfg(windows)]
mod live {
    use super::*;
    use crate::shell::class_name;
    use crate::taskbar::{win, Strip};
    use mm_core::model::{Chibi, Palette, Scope, Trail};
    use mm_paint::{Chibis, Pose, TrailFx};
    use serde_json::{json, Value};
    use std::path::{Path, PathBuf};
    use std::time::{Duration, Instant};
    use windows::core::w;
    use windows::Win32::Foundation::*;
    use windows::Win32::Graphics::Gdi::*;
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::UI::WindowsAndMessaging::*;

    const WALK: Duration = Duration::from_millis(83);
    /// Everybody stands: only their patience is counted.
    const REST: Duration = Duration::from_millis(250);
    const TRAIL: Duration = Duration::from_millis(16);
    /// The pointer rests: just ask where it is.
    const PEEK: Duration = Duration::from_millis(50);

    unsafe extern "system" fn proc(h: HWND, m: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
        unsafe { DefWindowProcW(h, m, wp, lp) }
    }

    /// A per-pixel transparent window the mouse goes straight through, with its picture.
    struct Layer {
        hwnd: HWND,
        dc: HDC,
        bmp: HBITMAP,
        bits: *mut u8,
        size: (i32, i32),
        shown: bool,
    }

    impl Layer {
        fn new() -> Result<Layer, String> {
            let class = w!("meomaybe-sprite");
            unsafe {
                let inst: HINSTANCE = GetModuleHandleW(None).map_err(|e| e.message())?.into();
                RegisterClassW(&WNDCLASSW { lpfnWndProc: Some(proc), hInstance: inst, lpszClassName: class, ..Default::default() });
                let ex = WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_NOACTIVATE | WS_EX_TOPMOST | WS_EX_TOOLWINDOW;
                let hwnd = CreateWindowExW(ex, class, None, WS_POPUP, 0, 0, 1, 1, None, None, Some(inst), None).map_err(|e| e.message())?;
                Ok(Layer { hwnd, dc: CreateCompatibleDC(None), bmp: HBITMAP::default(), bits: std::ptr::null_mut(), size: (0, 0), shown: false })
            }
        }

        /// The picture as premultiplied BGRA rows without padding, resized when needed.
        fn pixels(&mut self, w: i32, h: i32) -> Option<&mut [u8]> {
            if !(1..=16384).contains(&w) || !(1..=2048).contains(&h) {
                return None;
            }
            if self.size != (w, h) {
                let header = BITMAPINFOHEADER { biSize: size_of::<BITMAPINFOHEADER>() as u32, biWidth: w, biHeight: -h, biPlanes: 1, biBitCount: 32, ..Default::default() };
                let mut bits = std::ptr::null_mut();
                unsafe {
                    let bmp = CreateDIBSection(Some(self.dc), &BITMAPINFO { bmiHeader: header, ..Default::default() }, DIB_RGB_COLORS, &mut bits, None, 0).ok()?;
                    SelectObject(self.dc, bmp.into());
                    if !self.bmp.is_invalid() {
                        let _ = DeleteObject(self.bmp.into());
                    }
                    (self.bmp, self.bits, self.size) = (bmp, bits.cast(), (w, h));
                }
            }
            // SAFETY: the DIB section holds exactly w*h*4 bytes and lives until it is replaced above or dropped.
            unsafe {
                let _ = GdiFlush();
                Some(std::slice::from_raw_parts_mut(self.bits, (w * h * 4) as usize))
            }
        }

        /// Shows `part` of the picture with its left top corner at `at` on the screen.
        fn show(&mut self, at: (i32, i32), part: Rect) {
            let (pos, from) = (POINT { x: at.0, y: at.1 }, POINT { x: part.left, y: part.top });
            let size = SIZE { cx: part.w(), cy: part.h() };
            let blend = BLENDFUNCTION { BlendOp: AC_SRC_OVER as u8, BlendFlags: 0, SourceConstantAlpha: 255, AlphaFormat: AC_SRC_ALPHA as u8 };
            unsafe {
                let _ = UpdateLayeredWindow(self.hwnd, None, Some(&pos), Some(&size), Some(self.dc), Some(&from), COLORREF(0), Some(&blend), ULW_ALPHA);
                if !self.shown {
                    self.shown = true;
                    let _ = SetWindowPos(self.hwnd, Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW);
                }
            }
        }

        fn hide(&mut self) {
            if std::mem::take(&mut self.shown) {
                let _ = unsafe { ShowWindow(self.hwnd, SW_HIDE) };
            }
        }
    }

    impl Drop for Layer {
        fn drop(&mut self) {
            unsafe {
                let _ = DestroyWindow(self.hwnd);
                let _ = DeleteDC(self.dc);
                if !self.bmp.is_invalid() {
                    let _ = DeleteObject(self.bmp.into());
                }
            }
        }
    }

    struct Walk {
        cast: Chibis,
        layer: Layer,
        scale: f32,
        drawn: Vec<Pose>,
        place: (i32, i32, i32),
        last: Instant,
        due: Instant,
    }

    struct Tail {
        fx: TrailFx,
        layer: Layer,
        at: (i32, i32),
        /// The pointer was somewhere the trail may not follow.
        away: bool,
        last: Instant,
        due: Instant,
    }

    pub struct Sprites {
        dir: PathBuf,
        chibi: Chibi,
        trail: Trail,
        palette: Palette,
        walk: Option<Walk>,
        tail: Option<Tail>,
        film: Option<Rect>,
        idle: bool,
    }

    fn contains(r: Rect, p: (i32, i32)) -> bool {
        p.0 >= r.left && p.0 < r.right && p.1 >= r.top && p.1 < r.bottom
    }

    fn over_desktop(p: (i32, i32)) -> bool {
        // Our own tile is transparent to this question.
        let root = unsafe { GetAncestor(WindowFromPoint(POINT { x: p.0, y: p.1 }), GA_ROOT) };
        matches!(class_name(root).as_str(), "Progman" | "WorkerW")
    }

    fn plain_bar() -> Option<Strip> {
        Some(Strip { bar: win::main_tray().and_then(win::bar)?, islands: vec![] })
    }

    impl Sprites {
        pub fn new(data: &Path) -> Sprites {
            Sprites {
                dir: data.join("chibi"),
                chibi: Chibi::default(),
                trail: Trail::default(),
                palette: Palette::default(),
                walk: None,
                tail: None,
                film: None,
                idle: false,
            }
        }

        pub fn set_chibi(&mut self, c: &Chibi) -> Result<Value, String> {
            self.chibi = c.clone();
            self.walk = None;
            if c.enabled && !c.cast.is_empty() {
                self.gather(plain_bar().map_or(1.0, |s| s.bar.scale()))?;
            }
            Ok(json!({ "cast": self.walk.as_ref().map_or(0, |w| w.cast.sprites.len()) }))
        }

        fn gather(&mut self, scale: f32) -> Result<(), String> {
            let c = &self.chibi;
            let height = (c.size.clamp(16.0, 256.0) * scale).round() as u32;
            let cast = Chibis::new(&c.cast, &self.dir, height, c.speed, std::process::id() as u64);
            if cast.sprites.is_empty() {
                return Err("Không mở được hình chibi nào. Hãy chọn nhân vật khác.".into());
            }
            let now = Instant::now();
            self.walk = Some(Walk { cast, layer: Layer::new()?, scale, drawn: vec![], place: (0, 0, 0), last: now, due: now });
            Ok(())
        }

        pub fn set_trail(&mut self, t: &Trail) -> Result<Value, String> {
            self.trail = t.clone();
            self.tail = None;
            if !t.kind.is_empty() {
                let fx = self.fresh_trail().ok_or("Không có kiểu vệt chuột này. Hãy chọn kiểu khác.")?;
                let now = Instant::now();
                self.tail = Some(Tail { fx, layer: Layer::new()?, at: win::cursor().unwrap_or_default(), away: true, last: now, due: now });
            }
            Ok(json!({ "on": self.tail.is_some() }))
        }

        fn fresh_trail(&self) -> Option<TrailFx> {
            TrailFx::new(&self.trail, &self.palette, plain_bar().map_or(1.0, |s| s.bar.scale()))
        }

        pub fn set_palette(&mut self, p: &Palette) {
            self.palette = p.clone();
            if self.tail.is_some() {
                if let (Some(fx), Some(t)) = (self.fresh_trail(), self.tail.as_mut()) {
                    t.fx = fx;
                }
            }
        }

        pub fn set_film(&mut self, film: Option<Rect>) {
            self.film = film;
        }

        /// Frozen in place, not hidden.
        pub fn set_idle(&mut self, idle: bool) {
            self.idle = idle;
        }

        pub fn clear(&mut self) {
            (self.walk, self.tail) = (None, None);
            (self.chibi.enabled, self.trail.kind) = (false, String::new());
        }

        /// Something may be on top of a film that just began.
        pub fn shown(&self) -> bool {
            self.walk.as_ref().is_some_and(|w| w.layer.shown) || self.tail.as_ref().is_some_and(|t| t.layer.shown)
        }

        pub fn next_due(&self) -> Option<Instant> {
            if self.idle {
                return None;
            }
            [self.walk.as_ref().map(|w| w.due), self.tail.as_ref().map(|t| t.due)].into_iter().flatten().min()
        }

        /// `strip` is the styled bar; without one chibi walk on the plain Windows bar.
        pub fn tick(&mut self, strip: Option<Strip>) {
            if self.idle {
                return;
            }
            let now = Instant::now();
            if self.walk.as_ref().is_some_and(|w| w.due <= now) {
                self.stroll(strip.or_else(plain_bar), now);
            }
            if self.tail.as_ref().is_some_and(|t| t.due <= now) {
                self.follow(now);
            }
        }

        fn stroll(&mut self, strip: Option<Strip>, now: Instant) {
            let film = self.film;
            let strip = strip.filter(|s| !is_out(&s.bar) && film != Some(s.bar.monitor));
            let Some(w) = self.walk.as_mut() else { return };
            let Some(s) = strip else {
                w.layer.hide();
                (w.last, w.due) = (now, now + Duration::from_secs(1));
                return;
            };
            if (s.bar.scale() - w.scale).abs() > 0.01 {
                if self.gather(s.bar.scale()).is_err() {
                    self.walk = None;
                }
                return;
            }
            let place = floor(&s.bar, &s.islands);
            let (x, y, width) = place;
            let head = w.cast.headroom() as i32;
            // The minds only take small steps, however long we slept.
            let mut left = now.duration_since(w.last).as_secs_f32().min(1.0);
            while left > 0.0 {
                w.cast.step(left.min(0.1), width as f32, head);
                left -= 0.1;
            }
            let poses = w.cast.step(0.0, width as f32, head).to_vec();
            let moved = poses != w.drawn;
            (w.last, w.due) = (now, now + if moved { WALK } else { REST });
            if !moved && place == w.place && w.layer.shown {
                return;
            }
            let part = around(poses.iter().map(|p| (p.x, p.y, w.cast.sprites[p.sprite].width as i32, w.cast.sprites[p.sprite].height as i32)), width, head);
            let Some(out) = w.layer.pixels(width, head) else { return };
            if let Some(part) = part.filter(|_| w.cast.paint(out, width as u32, head as u32, width as usize * 4)) {
                w.layer.show((x + part.left, y - head + part.top), part);
                (w.drawn, w.place) = (poses, place);
            }
        }

        fn follow(&mut self, now: Instant) {
            let pointer = win::cursor();
            let blocked = |p: (i32, i32)| self.film.is_some_and(|f| contains(f, p)) || (self.trail.scope == Scope::Desktop && !over_desktop(p));
            let Some(t) = self.tail.as_ref() else { return };
            let still = pointer == Some(t.at);
            if still && !t.layer.shown {
                let t = self.tail.as_mut().expect("checked above");
                (t.last, t.due) = (now, now + PEEK);
                return;
            }
            let free = pointer.filter(|p| !blocked(*p));
            // Coming back from somewhere else must not draw a line across the way.
            let fresh = if t.away && free.is_some() { self.fresh_trail() } else { None };
            let film = self.film;
            let Some(t) = self.tail.as_mut() else { return };
            if let Some(fx) = fresh {
                t.fx = fx;
            }
            t.away = free.is_none();
            if let Some(p) = free {
                t.at = p;
            }
            let dt = now.duration_since(t.last).as_secs_f32().min(0.1);
            t.last = now;
            let at = t.fx.step((t.at.0 as f32, t.at.1 as f32), dt);
            if (t.fx.settled() && (still || t.away)) || film.is_some_and(|f| contains(f, t.at)) {
                t.layer.hide();
                // Away from the desktop the pointer moves a lot without concerning us.
                t.at = pointer.unwrap_or(t.at);
                t.due = now + PEEK;
                return;
            }
            t.due = now + TRAIL;
            let side = t.fx.side() as i32;
            let Some(out) = t.layer.pixels(side, side) else { return };
            if t.fx.paint(out, side as usize * 4) {
                t.layer.show(at, Rect::new(0, 0, side, side));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn they_stand_on_the_longest_island() {
        let mut bar = Bar { rect: Rect::new(0, 1040, 1920, 1080), monitor: Rect::new(0, 0, 1920, 1080), dpi: 96 };
        let islands = [Rect::new(700, 1042, 1200, 1078), Rect::new(1700, 1042, 1920, 1078)];
        assert_eq!(floor(&bar, &islands), (700, 1042, 500));
        assert_eq!(floor(&bar, &[]), (0, 1040, 1920));
        assert!(!is_out(&bar));
        bar.rect = Rect::new(0, 0, 1920, 40);
        assert_eq!(floor(&bar, &islands), (0, 1080, 1920));
        bar.rect = Rect::new(0, 1078, 1920, 1118);
        assert!(is_out(&bar));
    }

    #[test]
    fn only_the_used_part_is_shown() {
        assert_eq!(around([(10, 5, 40, 60), (200, -3, 40, 60)].into_iter(), 230, 64), Some(Rect::new(10, 0, 230, 64)));
        assert_eq!(around(std::iter::empty(), 10, 10), None);
    }
}
