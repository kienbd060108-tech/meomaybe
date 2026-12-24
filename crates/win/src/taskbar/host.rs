//! Owns the real taskbar for as long as a look asks for it. Everything here runs on the guard's message thread.
use super::bridge::Bridge;
use super::journal::Journal;
use super::plan::{self, Bar, Context, Rect};
use super::protocol::*;
use super::{restore, start, win};
use crate::shell::{class_name, window_pid};
use mm_core::model::{Edge, MaterialKind, Monitors, Palette, Taskbar};
use mm_paint::{Clock, Skin};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};
use windows::core::w;
use windows::Win32::Foundation::{CloseHandle, HANDLE, HWND};
use windows::Win32::System::Threading::{OpenProcess, PROCESS_SYNCHRONIZE};
use windows::Win32::System::Variant::{VARIANT, VT_I4};
use windows::Win32::UI::Accessibility::{AccessibleObjectFromWindow, IAccessible};
use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON};
use windows::Win32::UI::WindowsAndMessaging::*;

pub type Emit = Arc<dyn Fn(&str, Value) + Send + Sync>;

const BEAT: Duration = Duration::from_secs(1);
/// 0x0415: the only way the icon list may be moved. Its parents never move.
const LIST_FLAGS: SET_WINDOW_POS_FLAGS = SET_WINDOW_POS_FLAGS(SWP_NOSIZE.0 | SWP_NOZORDER.0 | SWP_NOACTIVATE.0 | SWP_NOSENDCHANGING.0);

fn ms(n: u64) -> Duration {
    Duration::from_millis(n)
}

/// A process handle that only allows waiting.
struct Process(HANDLE);

impl Process {
    fn open(pid: u32) -> Option<Process> {
        unsafe { OpenProcess(PROCESS_SYNCHRONIZE, false, pid) }.ok().map(Process)
    }
}

impl Drop for Process {
    fn drop(&mut self) {
        let _ = unsafe { CloseHandle(self.0) };
    }
}

#[derive(Default)]
struct Due {
    frame: Option<Instant>,
    refresh: Option<Instant>,
    force: bool,
    start: Option<(Instant, HWND, u8)>,
    recover: Option<(Instant, u32)>,
    drag: Option<Instant>,
    /// Ask once more for another edge.
    edge: Option<Instant>,
    beat: Option<Instant>,
}

/// Where sprites may walk.
#[derive(Clone, Debug, PartialEq)]
pub struct Strip {
    pub bar: Bar,
    /// Screen pixels.
    pub islands: Vec<Rect>,
}

pub struct Host {
    notify: HWND,
    emit: Emit,
    path: PathBuf,
    art: PathBuf,
    on: bool,
    tb: Taskbar,
    pal: Palette,
    journal: Option<Journal>,
    bridge: Option<Bridge>,
    explorer: Option<Process>,
    skin: Option<Skin>,
    /// The skin moves by itself, not only with sound.
    alive: bool,
    bar: Option<Bar>,
    islands: Vec<Rect>,
    quiet: Option<Rect>,
    sent: Option<SlotIn>,
    /// Where the icon strip stood after the last refresh; Explorer sometimes puts it back by itself.
    strip_at: Option<Rect>,
    pixels: Vec<u8>,
    shown: Vec<u8>,
    clock: Instant,
    film: Option<Rect>,
    idle: bool,
    bins: Vec<f32>,
    heard: Option<Instant>,
    live: bool,
    drag: Option<f32>,
    edge_asked: Option<Edge>,
    edge_tries: usize,
    told: Value,
    panel: Option<Rect>,
    due: Due,
}

impl Host {
    /// `notify` receives the hook's messages, `path` is the journal, `art` is `data/taskbar`.
    pub fn new(notify: HWND, path: PathBuf, art: PathBuf, emit: Emit) -> Host {
        Host {
            notify,
            emit,
            path,
            art,
            on: false,
            tb: Taskbar::default(),
            pal: Palette::default(),
            journal: None,
            bridge: None,
            explorer: None,
            skin: None,
            alive: false,
            bar: None,
            islands: vec![],
            quiet: None,
            sent: None,
            strip_at: None,
            pixels: vec![],
            shown: vec![],
            clock: Instant::now(),
            film: None,
            idle: false,
            bins: vec![],
            heard: None,
            live: false,
            drag: None,
            edge_asked: None,
            edge_tries: 0,
            told: Value::Null,
            panel: None,
            due: Due::default(),
        }
    }

    pub fn is_on(&self) -> bool {
        self.on
    }

    /// Whether the skin needs the sound of the speakers right now.
    pub fn wants_sound(&self) -> bool {
        self.on && self.tb.visualizer > 0.0 && !self.idle && !self.covered()
    }

    pub fn strip(&self) -> Option<Strip> {
        let bar = self.bar.filter(|_| self.on)?;
        let move_by = |r: &Rect| Rect::new(r.left + bar.rect.left, r.top + bar.rect.top, r.right + bar.rect.left, r.bottom + bar.rect.top);
        Some(Strip { bar, islands: self.islands.iter().map(move_by).collect() })
    }

    /// Signalled when Explorer dies.
    pub fn explorer_handle(&self) -> Option<HANDLE> {
        self.explorer.as_ref().map(|p| p.0)
    }

    pub fn next_due(&self) -> Option<Instant> {
        let d = &self.due;
        [d.frame, d.refresh, d.start.map(|s| s.0), d.recover.map(|r| r.0), d.drag, d.edge, d.beat].into_iter().flatten().min()
    }

    // ------------------------------------------------------------ apply and restore

    pub fn apply(&mut self, tb: &Taskbar, pal: &Palette) -> Result<Value, String> {
        // Drawings are made for the bottom of the screen; elsewhere the bar keeps its other look.
        let low = win::main_tray().and_then(win::bar).is_none_or(|b| plan::wanted_edge(tb, &b, self.journal.as_ref().and_then(|j| j.edge)) == Edge::Bottom);
        let own = if tb.draw.is_empty() {
            tb.clone()
        } else if low {
            plan::cleared(tb)
        } else {
            Taskbar { draw: String::new(), ..tb.clone() }
        };
        let tb = &own;
        if !tb.enabled {
            let r = self.restore();
            self.tb = tb.clone();
            return r.map(|()| json!({ "enabled": false }));
        }
        if self.skin.is_none() || self.tb != *tb || self.pal != *pal {
            self.skin = Some(Skin::new(tb, pal, &self.art));
            let still = Taskbar { visualizer: 0.0, material: Default::default(), ..tb.clone() };
            self.alive = matches!(tb.material.kind, MaterialKind::Anim | MaterialKind::Eyes) || Skin::new(&still, pal, &self.art).animated().is_some();
        }
        (self.tb, self.pal) = (tb.clone(), pal.clone());
        self.drag = None;
        self.on = true;
        let r = self.put_on();
        // Right after sign-in Explorer is too busy to answer in time: keep trying instead of giving up for the session.
        if self.bridge.is_none() && matches!(&r, Err(e) if e == super::bridge::NO_ANSWER) {
            self.due.recover = Some((Instant::now() + ms(500), 0));
            return Ok(json!({ "enabled": true, "pending": "explorer" }));
        }
        if r.is_err() && self.bridge.is_none() {
            let _ = self.restore();
        }
        r
    }

    /// Puts the current look on whatever taskbar exists now.
    fn put_on(&mut self) -> Result<Value, String> {
        self.due.recover = None;
        let Some((tray, bar)) = win::main_tray().and_then(|t| Some((t, win::bar(t)?))) else {
            self.due.recover = Some((Instant::now() + ms(500), 0));
            return Ok(json!({ "enabled": true, "pending": "explorer" }));
        };
        let pid = window_pid(tray);
        if self.bridge.as_ref().is_some_and(|b| b.tray != tray || b.explorer != pid || !b.attached()) {
            self.bridge = None;
            self.sent = None;
        }
        self.remember_original(tray, pid)?;
        self.explorer = Process::open(pid);
        self.due.beat = Some(Instant::now() + BEAT);

        let mut notes = plan::limits(&self.tb, &bar, self.tb.monitors == Monitors::All && !win::secondary_trays().is_empty());
        let wanted = plan::wanted_edge(&self.tb, &bar, self.journal.as_ref().and_then(|j| j.edge));
        if bar.edge() == wanted {
            (self.edge_asked, self.edge_tries, self.due.edge) = (None, 0, None);
        } else if self.edge_asked != Some(wanted) {
            return self.move_edge(tray, &bar, wanted);
        } else {
            notes.push("Windows chưa cho chuyển taskbar sang cạnh này. meomaybe sẽ tự thử lại; nếu vẫn không được thì có phần mềm khác đang khoá vị trí taskbar.");
        }

        if !self.set_rows(tray, &bar)? {
            notes.push("Windows không cho đổi chiều cao taskbar.");
        }
        if self.bridge.is_none() {
            self.sent = None;
            let bar = win::bar(tray).unwrap_or(bar);
            self.bridge = Some(Bridge::attach(tray, self.notify, plan::surface_max(&bar))?);
        }
        self.refresh(true);
        self.style_secondary()?;
        if self.tb.sync_start_menu {
            if let Some(h) = start::find() {
                self.place_start(h, true)?;
            }
        } else {
            self.start_back()?;
        }
        self.set_small_icons(tray)?;
        self.set_ink()?;
        Ok(json!({ "enabled": true, "islands": self.islands.len(), "limits": notes }))
    }

    pub fn restore(&mut self) -> Result<(), String> {
        if self.told["on"] == true {
            self.told = json!({ "on": false });
            (self.emit)("buttons", self.told.clone());
        }
        self.on = false;
        self.live = false;
        self.due = Due::default();
        (self.sent, self.bar, self.explorer, self.edge_asked, self.drag) = (None, None, None, None, None);
        self.islands.clear();
        self.shown.clear();
        let Some(j) = self.journal.take() else {
            self.bridge = None;
            // Updated while the bar stood on another edge, and now it is not wanted.
            return restore::only_edge(&self.path).map_or(Ok(()), |_| restore::restore_file(&self.path).map(|_| ()));
        };
        let r = restore::put_back(&j, ms(1500));
        // Only now: the hook reads this memory until it is gone.
        self.bridge = None;
        if !matches!(&r, Err(e) if e == restore::NO_TASKBAR) {
            let _ = std::fs::remove_file(&self.path);
        }
        r
    }

    fn note(&mut self, f: impl FnOnce(&mut Journal)) -> Result<(), String> {
        let mut j = self.journal.clone().or_else(|| restore::only_edge(&self.path)).unwrap_or_default();
        f(&mut j);
        if self.journal.as_ref() != Some(&j) {
            j.save(&self.path)?;
            self.journal = Some(j);
        }
        Ok(())
    }

    fn remember_original(&mut self, tray: HWND, pid: u32) -> Result<(), String> {
        if self.journal.as_ref().is_some_and(|j| j.explorer == pid && j.tray.hwnd == win::id(tray)) {
            return Ok(());
        }
        // A new Explorer drew an untouched bar, but settings changed before its restart still have their old original.
        self.note(|j| {
            j.explorer = pid;
            j.tray = restore::capture(tray);
            j.secondary.clear();
        })
    }

    /// Drags the bar over, which leaves Explorer and its icons alone. Never by ending Explorer: a new one can need minutes to
    /// show its icons again, and a bar on the other edge for a while is the smaller harm.
    fn move_edge(&mut self, tray: HWND, bar: &Bar, wanted: Edge) -> Result<Value, String> {
        let old = plan::stuck_edge(bar.edge());
        let lock = win::dword(win::ADVANCED, "TaskbarSizeMove");
        self.note(|j| {
            j.edge.get_or_insert(old);
            j.remember(win::ADVANCED, "TaskbarSizeMove", lock);
        })?;
        self.edge_asked = Some(wanted);
        if super::bridge::unhook(tray) {
            super::bridge::wait_unloaded(window_pid(tray), ms(2500));
            if let Some(j) = &self.journal {
                restore::windows_back(&j.tray, j.explorer, false);
            }
        }
        self.bridge = None;
        self.sent = None;
        if lock != Some(1) && win::set_dword(win::ADVANCED, "TaskbarSizeMove", Some(1)) {
            win::tray_settings_changed(tray);
        }
        if restore::drag_to(tray, wanted) {
            // Its windows stand elsewhere now; the old places would be wrong on this edge.
            self.note(|j| j.tray = restore::capture(tray))?;
            self.islands.clear();
            return self.put_on();
        }
        // The look goes on the edge it has. Later Explorer is less busy, or the mouse is still.
        if let Some(wait) = [4, 20, 90].get(self.edge_tries) {
            self.edge_tries += 1;
            self.due.edge = Some(Instant::now() + Duration::from_secs(*wait));
        }
        self.put_on()
    }

    /// Only a change of the number of rows is a change to Windows 10.
    fn set_rows(&mut self, tray: HWND, bar: &Bar) -> Result<bool, String> {
        // An upright bar has a width of its own, never less than the clock needs.
        if !bar.horizontal() {
            return Ok(true);
        }
        let (now, want) = (plan::rows_of(bar.thickness(), bar.scale()), plan::rows(self.tb.height));
        if now == want {
            return Ok(true);
        }
        let old = win::dword(win::ADVANCED, "TaskbarSizeMove");
        self.note(|j| {
            j.thickness.get_or_insert(bar.thickness());
            j.remember(win::ADVANCED, "TaskbarSizeMove", old);
        })?;
        // A locked taskbar ignores WM_SIZING, so this one value has to come before.
        if old != Some(1) && win::set_dword(win::ADVANCED, "TaskbarSizeMove", Some(1)) {
            win::tray_settings_changed(tray);
        }
        restore::resize(tray, bar, bar.thickness() / now * want);
        Ok(win::bar(tray).is_some_and(|b| plan::rows_of(b.thickness(), b.scale()) == want))
    }

    fn set_small_icons(&mut self, tray: HWND) -> Result<(), String> {
        let (old, want) = (win::dword(win::ADVANCED, "TaskbarSmallIcons"), u32::from(self.tb.small_icons));
        if old.unwrap_or(0) != want {
            self.note(|j| j.remember(win::ADVANCED, "TaskbarSmallIcons", old))?;
            if win::set_dword(win::ADVANCED, "TaskbarSmallIcons", Some(want)) {
                win::tray_settings_changed(tray);
                self.refresh_in(300, true);
            }
        }
        Ok(())
    }

    /// Explorer writes the clock and the signs white or black by the light mode of Windows, which only its own parts follow.
    fn set_ink(&mut self) -> Result<(), String> {
        const NAME: &str = "SystemUsesLightTheme";
        let now = win::dword(win::PERSONALIZE, NAME);
        let own = self.journal.as_ref().and_then(|j| j.registry.iter().find(|r| r.name == NAME)).map(|r| r.value);
        // A bar that needs no dark ink gets back what the person had, and nothing is touched if it never needed any.
        let want = match (plan::pale(&self.tb), own) {
            (true, _) => Some(1),
            (false, Some(old)) => old,
            (false, None) => return Ok(()),
        };
        if now != want {
            self.note(|j| j.remember(win::PERSONALIZE, NAME, now))?;
            if win::set_dword(win::PERSONALIZE, NAME, want) {
                win::system_theme_changed();
                self.refresh_in(400, true);
            }
        }
        Ok(())
    }

    // ------------------------------------------------------------ hook and picture

    fn covered(&self) -> bool {
        self.film.is_some() && self.film == self.bar.map(|b| b.monitor)
    }

    fn refresh_in(&mut self, wait: u64, force: bool) {
        self.due.refresh = Some(Instant::now() + ms(wait));
        self.due.force |= force;
    }

    /// Brings the hook and the picture in line with the look. Cheap when nothing changed.
    fn refresh(&mut self, force: bool) {
        self.due.refresh = None;
        self.due.force = false;
        let Some(bridge) = self.bridge.as_mut() else { return };
        let Some(bar) = win::bar(bridge.tray) else { return };
        let resized = self.bar.is_none_or(|b| b != bar);
        self.bar = Some(bar);
        let fullscreen = self.film == Some(bar.monitor);
        if !bridge.set_max(plan::surface_max(&bar)) {
            // A bigger screen than the shared picture was made for: attach again with a new one.
            super::bridge::unhook(bridge.tray);
            super::bridge::wait_unloaded(bridge.explorer, ms(2500));
            self.bridge = None;
            self.due.recover = Some((Instant::now() + ms(200), 0));
            return;
        }
        let (tb, live, idle) = (&self.tb, self.live, self.idle);
        // Its parents stay put, so the strip tells how far left the hook may go.
        let strip = icon_strip(bridge.tray);
        let list = strip.map_or((0, bar.rect.w()), |r| (r.left - bar.rect.left, r.right - bar.rect.left));
        let want = |b: &Bridge, out: &SlotOut| {
            plan::slot(tb, &Context { tray: win::id(b.tray), bar, fullscreen, surface: b.meta, out: Some(out), list })
        };
        // The picture's sequence number moves on its own and is no change of the look.
        let same = |a: &SlotIn, b: &SlotIn| SlotIn { surf_seq: 0, ..*a } == SlotIn { surf_seq: 0, ..*b };
        let mut out = bridge.telemetry();
        let mut force = force;
        // The second pass places a cluster by the widths the first one reported.
        for _ in 0..2 {
            let slot = want(bridge, &out);
            if !force && self.sent.as_ref().is_some_and(|s| same(s, &slot)) {
                break;
            }
            if resized {
                bridge.blank(bar.rect.w(), bar.rect.h());
            }
            let reshaped = self.sent.is_none_or(|s| { s.bar_shape } != { slot.bar_shape } || { s.paint_mode } != { slot.paint_mode });
            bridge.set_modes(live, idle, reshaped);
            match bridge.sync(&slot) {
                Some(o) => out = o,
                None => {
                    self.sent = None;
                    self.refresh_in(400, true);
                    return;
                }
            }
            self.sent = Some(slot);
            force = false;
        }
        self.strip_at = self.bridge.as_ref().and_then(|b| icon_strip(b.tray));
        self.look_at(&out);
        self.tell_buttons();
        self.paint(resized);
        self.arm_frame();
    }

    fn look_at(&mut self, out: &SlotOut) {
        let Some(bar) = self.bar else { return };
        self.quiet = plan::quiet(out, &bar);
        let islands = plan::islands(out, bar.rect.w(), bar.rect.h());
        if islands != self.islands {
            self.islands = islands;
            if let Some(s) = self.strip() {
                let flat = |r: &Rect| [r.left, r.top, r.right, r.bottom];
                (self.emit)("islands", json!({ "bar": flat(&s.bar.rect), "edge": s.bar.edge(), "scale": s.bar.scale(), "islands": s.islands.iter().map(flat).collect::<Vec<_>>() }));
            }
        }
    }

    /// Where the icons stand and which are open, for the bar that is drawn in the wallpaper.
    fn tell_buttons(&mut self) {
        let told = match (&self.bridge, &self.bar) {
            (Some(b), Some(bar)) if self.on && !self.tb.draw.is_empty() => {
                let x = |v: i32| v - bar.monitor.left;
                let seen = |class| win::children(Some(b.tray), class).into_iter().filter(|h| win::visible(*h)).filter_map(win::rect);
                let mut icons: Vec<[i32; 3]> = seen(w!("Start")).chain(seen(w!("TrayButton"))).map(|r| [x(r.left), x(r.right), 0]).collect();
                let list = win::descendants(b.tray).into_iter().find(|h| class_name(*h) == "MSTaskListWClass");
                icons.extend(list.map(icon_buttons).unwrap_or_default().into_iter().map(|(l, r, s)| [x(l), x(r), s]));
                icons.sort();
                let tray = seen(w!("TrayNotifyWnd")).next().map(|r| [x(r.left), x(r.right)]);
                json!({ "on": true, "monitor": [bar.monitor.left, bar.monitor.top, bar.monitor.right, bar.monitor.bottom], "height": bar.thickness(), "icons": icons, "tray": tray })
            }
            _ => json!({ "on": false }),
        };
        if self.told != told {
            (self.emit)("buttons", told.clone());
            self.told = told;
        }
    }

    fn paint(&mut self, always: bool) {
        let (Some(bar), Some(bridge), Some(skin), Some(sent)) = (self.bar, self.bridge.as_mut(), self.skin.as_mut(), self.sent) else { return };
        if { sent.paint_mode } == PAINT_NONE || self.idle {
            return;
        }
        let (w, h) = (bar.rect.w(), bar.rect.h());
        self.pixels.resize((w * h * 4) as usize, 0);
        let pointer = if self.tb.material.kind == MaterialKind::Eyes && self.tb.material.gaze {
            win::cursor().map(|(x, y)| ((x - bar.rect.left) as f32, (y - bar.rect.top) as f32))
        } else {
            None
        };
        let area = |r: &Rect| mm_paint::Rect::new(r.left as f32, r.top as f32, r.w() as f32, r.h() as f32);
        let on = mm_paint::Bar {
            width: w as u32,
            height: h as u32,
            scale: bar.scale(),
            edge: bar.edge(),
            islands: self.islands.iter().map(area).collect(),
            quiet: self.quiet.iter().map(area).collect(),
        };
        let clock = Clock { ms: self.clock.elapsed().as_millis() as u64, pointer, bins: &self.bins, hover: None, marks: &[] };
        if !skin.paint(&on, &clock, &mut self.pixels, w as usize * 4) {
            return;
        }
        // An identical frame would only make Explorer repaint for nothing.
        if (always || self.pixels != self.shown) && bridge.publish(&self.pixels, w, h) {
            std::mem::swap(&mut self.pixels, &mut self.shown);
        }
    }

    fn arm_frame(&mut self) {
        let fps = self.skin.as_ref().and_then(Skin::animated).filter(|_| {
            let sound = self.heard.is_some_and(|t| t.elapsed() < ms(1500));
            self.on && self.bridge.is_some() && !self.idle && !self.covered() && (self.alive || sound)
        });
        self.due.frame = fps.map(|f| {
            let step = Duration::from_secs(1) / f.clamp(1, 60);
            let now = Instant::now();
            self.due.frame.map_or(now + step, |t| (t + step).max(now))
        });
    }

    // ------------------------------------------------------------ secondary bars and Start

    fn style_secondary(&mut self) -> Result<(), String> {
        let trays = win::secondary_trays();
        if self.tb.monitors == Monitors::Primary {
            let old = self.journal.as_ref().map_or(vec![], |j| j.secondary.clone());
            if let Some(j) = self.journal.as_ref().filter(|_| !old.is_empty()) {
                old.iter().for_each(|t| restore::bar_back(t, j.explorer));
                return self.note(|j| j.secondary.clear());
            }
            return Ok(());
        }
        for h in trays {
            if !self.journal.as_ref().is_some_and(|j| j.secondary.iter().any(|t| t.hwnd == win::id(h))) {
                self.note(|j| j.secondary.push(restore::capture(h)))?;
            }
            let Some(bar) = win::bar(h) else { continue };
            win::set_accent(h, plan::plain_accent(&self.tb));
            win::set_region(h, plan::secondary_shape(&self.tb, &bar));
            for (class, hidden) in [(w!("Start"), self.tb.hide.start), (w!("ClockButton"), self.tb.hide.clock)] {
                for c in win::children(Some(h), class) {
                    if win::visible(c) == hidden {
                        let _ = unsafe { ShowWindowAsync(c, if hidden { SW_HIDE } else { SW_SHOWNA }) };
                    }
                }
            }
            if !bar.horizontal() {
                continue;
            }
            for band in win::children(Some(h), w!("WorkerW")) {
                for list in win::children(Some(band), w!("MSTaskListWClass")) {
                    if let (Some(b), Some(span)) = (win::rect(band), icon_span(list)) {
                        let x = plan::secondary_icons_x(&self.tb, &bar, b.left - bar.rect.left, b.w(), span);
                        if win::rect(list).is_some_and(|r| (r.left - b.left - x).abs() > 1) {
                            win::place(list, None, x, 0, LIST_FLAGS);
                        }
                    }
                }
            }
        }
        Ok(())
    }

    fn place_start(&mut self, h: HWND, measure: bool) -> Result<(), String> {
        if !self.on || !self.tb.sync_start_menu || crate::shell::is_cloaked(h) {
            return Ok(());
        }
        if self.journal.as_ref().and_then(|j| j.start).is_none_or(|s| s.0 != win::id(h)) {
            let Some(r) = win::rect(h) else { return Ok(()) };
            self.note(|j| j.start = Some((win::id(h), r)))?;
        }
        self.panel = start::place(h, &self.tb, win::main_tray(), self.panel, measure);
        Ok(())
    }

    fn start_back(&mut self) -> Result<(), String> {
        self.due.start = None;
        if let Some((h, r)) = self.journal.as_ref().and_then(|j| j.start) {
            start::restore(win::hwnd(h), r);
            return self.note(|j| j.start = None);
        }
        Ok(())
    }

    // ------------------------------------------------------------ events

    /// The monitor a film or game covers. The bar is not drawn there and nothing moves.
    pub fn set_film(&mut self, film: Option<Rect>) {
        if self.film != film {
            self.film = film;
            if self.on {
                self.refresh(false);
            }
        }
    }

    /// Locked, display off, or paused by the user.
    pub fn set_idle(&mut self, idle: bool) {
        if self.idle != idle {
            self.idle = idle;
            self.due.frame = None;
            if self.on && !idle {
                self.refresh(true);
            }
        }
    }

    pub fn set_sound(&mut self, bins: &[f32]) {
        self.bins.clear();
        self.bins.extend_from_slice(bins);
        self.heard = Some(Instant::now());
        if self.due.frame.is_none() {
            self.arm_frame();
        }
    }

    pub fn set_live_edit(&mut self, on: bool) {
        self.live = on;
        if let Some(b) = self.bridge.as_mut() {
            b.set_modes(on, self.idle, false);
            b.live_edit();
        }
    }

    pub fn on_hook(&mut self, code: usize) {
        if !self.on {
            return;
        }
        match code {
            NOTIFY_ISLANDS_CHANGED => {
                // An app opened or closed: the hook already clipped the bar anew, so paint first and settle after.
                if let Some(out) = self.bridge.as_ref().map(Bridge::telemetry) {
                    self.look_at(&out);
                    self.paint(false);
                }
                self.refresh_in(150, true);
            }
            NOTIFY_CLUSTER_MOVED => self.dragged(),
            NOTIFY_LIVEEDIT_EXIT => {
                self.set_live_edit(false);
                (self.emit)("edit", json!({ "on": false }));
            }
            _ => {}
        }
    }

    /// The hook reports how far a cluster was pulled; moving it is our job.
    fn dragged(&mut self) {
        let (Some(b), Some(bar)) = (self.bridge.as_ref(), self.bar) else { return };
        let out = b.telemetry();
        if { out.dragged_cluster } > CLUSTER_APPS || !self.live {
            return;
        }
        let from = *self.drag.get_or_insert(self.tb.offset);
        let to = (from + { out.dragged_offset } as f32 / bar.scale()).round();
        self.tb.offset = if to.abs() < 8.0 { 0.0 } else { to };
        self.refresh(false);
        (self.emit)("offset", json!({ "offset": self.tb.offset, "done": false }));
        self.due.drag = Some(Instant::now() + ms(100));
    }

    /// Explorer's process ended.
    pub fn on_explorer_gone(&mut self) {
        self.explorer = None;
        self.bridge = None;
        self.sent = None;
        self.bar = None;
        self.shown.clear();
        if self.on {
            (self.emit)("explorer", json!({ "state": "gone" }));
            self.due.frame = None;
            self.due.recover = Some((Instant::now() + ms(500), 0));
        }
    }

    /// Broadcast by a new taskbar, but also after a DPI change.
    pub fn on_taskbar_created(&mut self) {
        if self.on {
            self.due.recover = Some((Instant::now() + ms(400), 0));
        } else {
            // The wallpaper windows have to come back even when the taskbar is left alone.
            (self.emit)("explorer", json!({ "state": "ready" }));
        }
    }

    pub fn on_display_changed(&mut self) {
        if self.on {
            self.refresh_in(300, true);
        }
    }

    /// A window came to the front, was minimised, or was uncloaked.
    pub fn on_window(&mut self, h: HWND, shown: bool) {
        if !self.on {
            return;
        }
        if shown && self.tb.sync_start_menu && start::is_start_menu(h) {
            let _ = self.place_start(h, false);
            self.due.start = Some((Instant::now() + ms(65), h, 1));
        } else if self.due.refresh.is_none() {
            self.refresh_in(100, false);
        }
        if self.tb.monitors == Monitors::All && self.journal.as_ref().is_some_and(|j| !j.secondary.is_empty()) {
            let _ = self.style_secondary();
        }
    }

    pub fn tick(&mut self) {
        let now = Instant::now();
        let past = |t: Option<Instant>| t.is_some_and(|t| t <= now);
        if past(self.due.recover.map(|r| r.0)) {
            self.recover();
        }
        if past(self.due.edge) {
            (self.due.edge, self.edge_asked) = (None, None);
            let _ = self.put_on();
        }
        if past(self.due.refresh) {
            self.refresh(self.due.force);
        }
        if past(self.due.frame) {
            self.paint(false);
            self.arm_frame();
        }
        if let Some((t, h, step)) = self.due.start {
            if t <= now {
                // The menu slides in and settles late, so look at it twice more.
                self.due.start = (step == 1).then(|| (now + ms(140), h, 2));
                let _ = self.place_start(h, true);
            }
        }
        if past(self.due.drag) {
            let down = unsafe { GetAsyncKeyState(VK_LBUTTON.0 as i32) } < 0;
            self.due.drag = down.then(|| now + ms(100));
            if !down {
                self.drag = None;
                (self.emit)("offset", json!({ "offset": self.tb.offset, "done": true }));
            }
        }
        if past(self.due.beat) {
            self.due.beat = Some(now + BEAT);
            self.beat();
        }
    }

    /// Once a second: a few window queries, no messages, unless something is off.
    fn beat(&mut self) {
        if !self.on || self.due.recover.is_some() {
            return;
        }
        let Some(b) = self.bridge.as_ref() else { return };
        if win::main_tray() != Some(b.tray) {
            self.due.recover = Some((Instant::now(), 0));
        } else if !b.attached() {
            if self.path.exists() {
                self.due.recover = Some((Instant::now(), 0));
            } else {
                // `meomaybe --restore` ran meanwhile. Taking the taskbar again would fight the user.
                self.journal = None;
                let _ = self.restore();
                (self.emit)("explorer", json!({ "state": "released" }));
            }
        } else {
            let out = b.telemetry();
            let bar = win::bar(b.tray);
            let drawn = !self.tb.draw.is_empty();
            let (w, h) = self.bar.map_or((0, 0), |b| (b.rect.w(), b.rect.h()));
            // The hook lays out silently on Explorer's own changes, for instance when a tray icon appears.
            if bar != self.bar || plan::islands(&out, w, h) != self.islands {
                self.refresh(false);
            } else if icon_strip(b.tray) != self.strip_at {
                self.refresh(true);
            }
            if drawn {
                self.tell_buttons();
            }
        }
    }

    fn recover(&mut self) {
        let Some((_, tries)) = self.due.recover.take() else { return };
        let ready = win::main_tray().is_some_and(|t| win::descendants(t).iter().any(|h| class_name(*h) == "MSTaskListWClass"));
        let result = if ready { self.put_on() } else { Err("Explorer chưa chạy lại nên taskbar chưa được áp dụng.".into()) };
        match result {
            Ok(v) => {
                if self.bridge.is_some() {
                    (self.emit)("explorer", json!({ "state": "ready", "applied": v }));
                }
            }
            Err(e) if tries >= 40 || e == super::bridge::OLD_ENGINE => {
                let _ = self.restore();
                (self.emit)("error", json!({ "text": e }));
            }
            Err(_) => {
                if tries == 8 {
                    restore::start_shell();
                }
                self.due.recover = Some((Instant::now() + ms(500), tries + 1));
            }
        }
    }
}

impl Drop for Host {
    fn drop(&mut self) {
        let _ = self.restore();
    }
}

/// The number in a VARIANT, without the propsys.dll conversion that `TryFrom` would pull in.
fn number(v: &VARIANT) -> Option<i32> {
    // SAFETY: the tag says which member of the union is set.
    unsafe {
        let v = &v.Anonymous.Anonymous;
        (v.vt == VT_I4).then(|| v.Anonymous.lVal)
    }
}

fn icon_strip(tray: HWND) -> Option<Rect> {
    win::descendants(tray).into_iter().find(|h| class_name(*h) == "MSTaskListWClass").and_then(win::rect)
}

/// Length of the buttons on a secondary bar, asked from outside.
fn icon_span(list: HWND) -> Option<i32> {
    let all = icon_buttons(list);
    let (lo, hi) = all.iter().fold((i32::MAX, i32::MIN), |(lo, hi), b| (lo.min(b.0), hi.max(b.1)));
    (hi > lo).then(|| hi - lo)
}

/// Every button as left, right and 0 closed, 1 open, 2 in front. Windows names one "Chrome - 2 running windows", in its own
/// language but always with the number.
fn icon_buttons(list: HWND) -> Vec<(i32, i32, i32)> {
    const OBJID_CLIENT_ID: u32 = 0xFFFF_FFFC;
    const WHITESPACE: i32 = 59;
    const SEPARATOR: i32 = 21;
    /// Selected, focused, pressed, checked.
    const FRONT: i32 = 0x2 | 0x4 | 0x8 | 0x10;
    use windows::core::Interface;
    let mut raw = std::ptr::null_mut();
    // SAFETY: on success `raw` is an owned IAccessible.
    let acc = unsafe {
        if AccessibleObjectFromWindow(list, OBJID_CLIENT_ID, &IAccessible::IID, &mut raw).is_err() {
            return vec![];
        }
        IAccessible::from_raw(raw)
    };
    let mut v = vec![];
    for i in 1..=unsafe { acc.accChildCount() }.unwrap_or(0).min(256) {
        let child = VARIANT::from(i);
        let role = unsafe { acc.get_accRole(&child) }.ok().and_then(|v| number(&v));
        let (mut x, mut y, mut w, mut h) = (0, 0, 0, 0);
        if matches!(role, Some(WHITESPACE | SEPARATOR)) || unsafe { acc.accLocation(&mut x, &mut y, &mut w, &mut h, &child) }.is_err() || w < 16 {
            continue;
        }
        let name = unsafe { acc.get_accName(&child) }.map(|n| n.to_string()).unwrap_or_default();
        let open = name.rsplit_once(" - ").is_some_and(|(_, last)| last.contains(|c: char| c.is_ascii_digit()));
        let front = unsafe { acc.get_accState(&child) }.ok().and_then(|v| number(&v)).is_some_and(|s| s & FRONT != 0);
        v.push((x, x + w, if front { 2 } else { i32::from(open) }));
    }
    v
}
