//! Every decision about the taskbar that needs no Windows call, so it is tested on any system.
use super::protocol::*;
use mm_core::model::{Align, Edge, Hide, IndicatorStyle, MaterialKind, RimStyle, Shape, Taskbar};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Rect {
    pub left: i32,
    pub top: i32,
    pub right: i32,
    pub bottom: i32,
}

impl Rect {
    pub const fn new(left: i32, top: i32, right: i32, bottom: i32) -> Self {
        Self { left, top, right, bottom }
    }
    pub fn w(&self) -> i32 {
        self.right - self.left
    }
    pub fn h(&self) -> i32 {
        self.bottom - self.top
    }
}

/// One real taskbar as it stands now, in physical pixels.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Bar {
    pub rect: Rect,
    pub monitor: Rect,
    pub dpi: i32,
}

impl Bar {
    pub fn scale(&self) -> f32 {
        self.dpi.max(48) as f32 / 96.0
    }
    pub fn horizontal(&self) -> bool {
        self.rect.w() >= self.rect.h()
    }
    pub fn thickness(&self) -> i32 {
        self.rect.w().min(self.rect.h())
    }
    pub fn edge(&self) -> Edge {
        let (r, m) = (self.rect, self.monitor);
        if self.horizontal() {
            if r.top + r.bottom >= m.top + m.bottom { Edge::Bottom } else { Edge::Top }
        } else if r.left + r.right >= m.left + m.right {
            Edge::Right
        } else {
            Edge::Left
        }
    }
}

fn px(dip: f32, scale: f32) -> i32 {
    (dip * scale).round() as i32
}

/// Windows 10 knows bars of whole button rows only.
pub fn rows(height: f32) -> i32 {
    if height >= 64.0 { 2 } else { 1 }
}

/// Rows of a bar Explorer laid out itself: 40 dip a row, 30 with small icons.
pub fn rows_of(thickness: i32, scale: f32) -> i32 {
    if thickness as f32 / scale >= 56.0 { 2 } else { 1 }
}

/// The rectangle a bar of `thickness` takes on its edge, and the WMSZ side a user would have dragged for it.
pub fn sizing_rect(bar: &Bar, thickness: i32) -> (Rect, usize) {
    let mut r = bar.monitor;
    let side = match bar.edge() {
        Edge::Bottom => {
            r.top = r.bottom - thickness;
            3
        }
        Edge::Top => {
            r.bottom = r.top + thickness;
            6
        }
        Edge::Right => {
            r.left = r.right - thickness;
            1
        }
        Edge::Left => {
            r.right = r.left + thickness;
            2
        }
    };
    (r, side)
}

pub fn edge_code(e: Edge) -> i32 {
    match e {
        Edge::Bottom => 0,
        Edge::Top => 1,
        Edge::Left => 2,
        Edge::Right => 3,
    }
}

/// Byte 12 of `StuckRects3\Settings`.
pub fn stuck_edge(e: Edge) -> u8 {
    match e {
        Edge::Left => 0,
        Edge::Top => 1,
        Edge::Right => 2,
        Edge::Bottom => 3,
    }
}

pub fn edge_of(stuck: u8) -> Option<Edge> {
    [Edge::Bottom, Edge::Top, Edge::Left, Edge::Right].into_iter().find(|e| stuck_edge(*e) == stuck)
}

/// Where the bar should be. Unless the person chose an edge it stays put, or goes back to `original` (a stuck edge) after they did.
pub fn wanted_edge(tb: &Taskbar, bar: &Bar, original: Option<u8>) -> Edge {
    if tb.edge_own {
        return tb.edge;
    }
    original.and_then(edge_of).unwrap_or_else(|| bar.edge())
}

pub fn shape_code(s: Shape) -> i32 {
    match s {
        Shape::Full => 0,
        Shape::Rounded => 1,
        Shape::Floating => 2,
        Shape::Islands => 3,
        Shape::TriplePill => 4,
        Shape::AttachedTop => 5,
        Shape::Bevel => 6,
    }
}

fn is_dock(s: Shape) -> bool {
    matches!(s, Shape::Floating | Shape::Bevel)
}

fn is_split(s: Shape) -> bool {
    matches!(s, Shape::Islands | Shape::TriplePill)
}

/// The hook always centres a hugging dock. When the user asked for another position, position wins and the dock spans.
pub fn hugs(tb: &Taskbar) -> bool {
    tb.hug && !(!is_split(tb.shape) && tb.shape != Shape::Full && (matches!(tb.align, Align::Left | Align::Right) || tb.offset.abs() >= 1.0))
}

pub fn visible_mask(h: &Hide) -> u32 {
    [
        (h.start, EL_START),
        (h.search, EL_SEARCH),
        (h.task_view, EL_TASKVIEW),
        (h.weather, EL_WEATHER),
        (h.tray, EL_TRAY),
        (h.clock, EL_CLOCK),
        (h.action_center, EL_ACTIONCENTER),
        (h.show_desktop, EL_SHOWDESKTOP),
    ]
    .iter()
    .fold(0xFF, |m, (hidden, bit)| if *hidden { m & !bit } else { m })
}

pub fn abgr(hex: &str, alpha: u8) -> u32 {
    let v = u32::from_str_radix(hex.trim_start_matches('#'), 16).unwrap_or(0) & 0xFF_FFFF;
    (alpha as u32) << 24 | (v & 0xFF) << 16 | (v & 0xFF00) | v >> 16
}

/// `ACCENT_POLICY`: state, flags, gradient colour.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Accent {
    pub state: i32,
    pub flags: i32,
    pub abgr: u32,
}

impl Accent {
    pub const TRANSPARENT: Accent = Accent { state: 2, flags: 2, abgr: 0 };
}

/// The accent only blurs what is behind; the painted surface carries every colour. Split bars get none at all, or the
/// gaps between islands show as a dark strip.
pub fn accent(tb: &Taskbar) -> Accent {
    match tb.material.kind {
        _ if is_split(tb.shape) => Accent::TRANSPARENT,
        MaterialKind::Glass => Accent { state: 3, flags: 2, abgr: abgr(&tb.material.color, 1) },
        MaterialKind::Acrylic => Accent { state: 4, flags: 0, abgr: abgr(&tb.material.color, 1) },
        _ => Accent::TRANSPARENT,
    }
}

/// Secondary bars cannot be painted by the hook, so there the accent has to carry the colour too.
pub fn plain_accent(tb: &Taskbar) -> Accent {
    let a = (tb.material.opacity * 255.0).round().clamp(1.0, 255.0) as u8;
    match tb.material.kind {
        MaterialKind::Clear => Accent::TRANSPARENT,
        MaterialKind::Glass => Accent { state: 3, flags: 2, abgr: abgr(&tb.material.color, a) },
        MaterialKind::Acrylic => Accent { state: 4, flags: 0, abgr: abgr(&tb.material.color, a) },
        _ => Accent { state: 1, flags: 2, abgr: abgr(&tb.material.color, a) },
    }
}

/// What Windows' bar becomes in front of a drawing in the wallpaper: nothing but its icons.
pub fn cleared(tb: &Taskbar) -> Taskbar {
    let mut t = Taskbar { shape: Shape::Full, hug: false, height: 40.0, radius: 0.0, gap: 0.0, small_icons: false, visualizer: 0.0, center_start: true, sync_start_menu: false, ..tb.clone() };
    t.material.kind = MaterialKind::Clear;
    t.rim.style = RimStyle::None;
    t.ornament.kind.clear();
    t.indicator.style = IndicatorStyle::System;
    t.hide.clock = true;
    t
}

/// Whether white text would drown on this bar. The same rule as `pale` in MiniBar.svelte, so the preview keeps its word.
pub fn pale(tb: &Taskbar) -> bool {
    if !tb.draw.is_empty() {
        return tb.draw_pale;
    }
    let c = abgr(&tb.material.color, 0);
    let part = |shift: u32| {
        let v = (c >> shift & 0xFF) as f32 / 255.0;
        if v <= 0.03928 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
    };
    matches!(tb.material.kind, MaterialKind::Tint | MaterialKind::Acrylic | MaterialKind::Glass)
        && tb.material.opacity > 0.5
        && 0.2126 * part(0) + 0.7152 * part(8) + 0.0722 * part(16) > 0.4
}

pub fn paint_mode(tb: &Taskbar) -> i32 {
    let rim = tb.rim.style != RimStyle::None && (tb.rim.opacity > 0.0 && tb.rim.width > 0.0 || tb.rim.glow > 0.0);
    let ornament = !tb.ornament.kind.is_empty() && tb.ornament.opacity > 0.0;
    if tb.material.kind != MaterialKind::Clear || tb.visualizer > 0.0 {
        PAINT_IMAGE
    // The hook keeps Explorer's own marks away only while it has a picture, even an empty one.
    } else if rim || ornament || !tb.draw.is_empty() {
        PAINT_HOLLOW
    } else {
        PAINT_NONE
    }
}

/// Alignment and offset for the hook. It only knows an offset from the centre, so `left + 40 px` is turned into one with
/// the widths it reported last (`out`), by its own rules in `ComputeAndApplyNativeLayout`; before the first report the
/// plain alignment is used. `list` is the span of the button strip on the bar.
pub fn placement(tb: &Taskbar, bar: &Bar, out: Option<&SlotOut>, list: (i32, i32)) -> (i32, i32) {
    let off = px(tb.offset, bar.scale());
    let plain = match tb.align {
        Align::Left => ALIGN_LEFT,
        Align::Right => ALIGN_RIGHT,
        Align::Center | Align::Custom => ALIGN_CENTER,
    };
    if off == 0 || !bar.horizontal() {
        return (plain, 0);
    }
    if plain == ALIGN_CENTER {
        return (ALIGN_CUSTOM, off.clamp(-800, 800));
    }
    let Some(o) = out.filter(|o| o.hook_active == HOOK_RUNNING) else { return (plain, 0) };
    let icons = (o.icons_right - o.icons_left).max(0);
    let left = (o.left_group_end - o.left_group_start).max(0);
    let together = tb.center_start && tb.shape != Shape::TriplePill;
    let before = if together { left + if left > 0 && icons > 0 { 4 } else { 0 } } else { 0 };
    let cluster = before + icons;
    let pad = (px(tb.radius, bar.scale()) / 2).clamp(6, 12);
    let base = match plain {
        ALIGN_RIGHT => (o.right_group_start - 8).min(list.1 - 4) - cluster,
        _ if together => (o.dock_start + pad).max(list.0 - before),
        _ => (o.left_group_end + if tb.shape == Shape::TriplePill { px(tb.gap, bar.scale()).clamp(12, 28) } else { 4 }).max(list.0),
    };
    let custom = base + off - (bar.rect.w() - cluster) / 2;
    // Beyond what the hook accepts, a plain alignment is closer than a clamped offset.
    if custom.abs() > 800 { (plain, 0) } else { (ALIGN_CUSTOM, custom) }
}

pub struct Context<'a> {
    pub tray: u64,
    pub bar: Bar,
    pub fullscreen: bool,
    pub surface: Surface,
    pub out: Option<&'a SlotOut>,
    pub list: (i32, i32),
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Surface {
    pub max: (i32, i32),
    pub seq: u32,
    pub generation: u32,
}

/// Rows and columns of the shared surface for a bar; the hook multiplies them to know how much to map.
pub fn surface_max(bar: &Bar) -> (i32, i32) {
    let (w, h) = (bar.rect.w(), bar.rect.h());
    if bar.horizontal() {
        (w.max(HORIZ_MAX.0).min(8192), h.max(HORIZ_MAX.1).min(4096))
    } else {
        (w.max(VERT_MAX.0).min(8192), h.max(VERT_MAX.1).min(4096))
    }
}

pub fn slot(tb: &Taskbar, cx: &Context) -> SlotIn {
    let (bar, s) = (cx.bar, cx.bar.scale());
    let (alignment, custom_offset_x) = placement(tb, &bar, cx.out, cx.list);
    let a = accent(tb);
    SlotIn {
        tray_hwnd: cx.tray,
        edge: edge_code(bar.edge()),
        is_vertical: i32::from(!bar.horizontal()),
        dpi: bar.dpi,
        surf_max_w: cx.surface.max.0,
        surf_max_h: cx.surface.max.1,
        surf_w: bar.rect.w(),
        surf_h: bar.rect.h(),
        surf_seq: cx.surface.seq,
        surf_generation: cx.surface.generation,
        enabled: 1,
        is_fullscreen: i32::from(cx.fullscreen),
        alignment,
        start_position: if tb.center_start { START_WITH_ICONS } else { START_LEFT },
        custom_offset_x,
        bar_shape: shape_code(tb.shape),
        // The hook clips a full bar only when its radius is not zero.
        corner_radius: match tb.shape {
            Shape::Full => 0,
            // The hook clamps to half the thickness, which is what a pill is.
            Shape::TriplePill => bar.thickness(),
            _ => px(tb.radius, s),
        },
        // The shapes that rest on the edge have no gap around them.
        floating_margin: if matches!(tb.shape, Shape::Rounded | Shape::AttachedTop) { 0 } else { px(tb.gap, s).clamp(0, 28) },
        dock_width_percent: 100,
        island_gap: px(tb.gap, s).clamp(8, 28),
        elements_mask: visible_mask(&tb.hide),
        accent_state: a.state,
        accent_flags: a.flags,
        accent_abgr: a.abgr,
        paint_mode: if cx.fullscreen { PAINT_NONE } else { paint_mode(tb) },
        auto_shrink: i32::from(hugs(tb)),
        indicator_style: match tb.indicator.style {
            _ if !tb.draw.is_empty() => 4,
            IndicatorStyle::System => 0,
            IndicatorStyle::Underline => 1,
            IndicatorStyle::Dot => 2,
            IndicatorStyle::Bar | IndicatorStyle::Glow => 3,
        },
        // Zero means "the default blue" to the hook, so even black needs its alpha set.
        indicator_color_abgr: abgr(&tb.indicator.color, 255),
        ..SlotIn::default()
    }
}

/// The islands the hook laid out, clipped to the bar; the whole bar when it reported none.
pub fn islands(out: &SlotOut, w: i32, h: i32) -> Vec<Rect> {
    let all = { out.islands };
    let mut v: Vec<Rect> = all
        .chunks_exact(4)
        .take(out.island_count.clamp(0, 4) as usize)
        .map(|r| Rect::new(r[0].max(0), r[1].max(0), r[2].min(w), r[3].min(h)))
        .filter(|r| r.w() > 0 && r.h() > 0)
        .collect();
    if v.is_empty() {
        v.push(Rect::new(0, 0, w, h));
    }
    v
}

/// Weather, tray and clock: text stands there, so ornaments step back.
pub fn quiet(out: &SlotOut, bar: &Bar) -> Option<Rect> {
    let (a, b, across) = (out.right_group_start.max(0), out.right_group_end, bar.thickness());
    let r = if bar.horizontal() { Rect::new(a, 0, b.min(bar.rect.w()), across) } else { Rect::new(0, a, across, b.min(bar.rect.h())) };
    (r.w() > 0 && r.h() > 0).then_some(r)
}

/// What Windows 10 or the hook cannot do for this configuration, in the user's words.
pub fn limits(tb: &Taskbar, bar: &Bar, secondary: bool) -> Vec<&'static str> {
    let mut v = vec![];
    if tb.hug && !hugs(tb) {
        v.push("Thanh ôm nội dung chỉ đứng được ở giữa. Khi đặt lệch, thanh sẽ dài hết màn hình.");
    }
    if !bar.horizontal() && (tb.align != Align::Left || tb.offset != 0.0) {
        v.push("Taskbar dọc của Windows 10 không dời được cụm biểu tượng.");
    }
    if secondary && matches!(tb.material.kind, MaterialKind::Image | MaterialKind::Anim | MaterialKind::Eyes) {
        v.push("Màn hình phụ chỉ có màu nền, ảnh chỉ vẽ được trên taskbar chính.");
    }
    v
}

/// Silhouette of a secondary bar: one piece, clipped from outside.
pub fn secondary_shape(tb: &Taskbar, bar: &Bar) -> Option<(Rect, i32)> {
    let (w, h, s) = (bar.rect.w(), bar.rect.h(), bar.scale());
    if tb.shape == Shape::Full {
        return None;
    }
    let r = px(tb.radius, s).clamp(0, w.min(h) / 2);
    let mut rc = Rect::new(0, 0, w, h);
    if is_dock(tb.shape) || is_split(tb.shape) {
        let gap = px(tb.gap, s).clamp(0, 28);
        let lift = gap.min(2);
        if bar.horizontal() {
            rc = Rect::new(gap, 0, w - gap, h - lift);
        } else {
            rc = Rect::new(0, gap, w - lift, h - gap);
        }
    }
    Some((rc, r))
}

/// Where the icons of a secondary bar go inside their parent, whose left edge sits at `parent` on the bar.
pub fn secondary_icons_x(tb: &Taskbar, bar: &Bar, parent: i32, parent_w: i32, span: i32) -> i32 {
    let off = px(tb.offset, bar.scale());
    let want = match tb.align {
        Align::Left => parent,
        Align::Right => parent + parent_w - span,
        Align::Center | Align::Custom => (bar.rect.w() - span) / 2,
    };
    (want + off - parent).clamp(0, (parent_w - span).max(0))
}

/// A window that really hides everything on its monitor, taskbar included.
pub fn is_fullscreen(window: Rect, monitor: Rect, zoomed: bool) -> bool {
    let covers = window.left <= monitor.left + 2
        && window.top <= monitor.top + 2
        && window.right >= monitor.right - 2
        && window.bottom >= monitor.bottom - 2;
    // With an auto-hidden taskbar an ordinary maximised window covers the monitor too, but its frame hangs over both sides.
    let maximised = zoomed && window.left < monitor.left && window.right > monitor.right;
    covers && !maximised
}

pub struct StartMenu {
    pub monitor: Rect,
    pub work: Rect,
    /// The taskbar, when it is on the same monitor.
    pub bar: Option<Bar>,
    /// The visible panel inside the menu's window.
    pub panel: Rect,
}

/// Top left corner of the Start window so that its panel sits over the bar like on Windows 11.
pub fn start_position(tb: &Taskbar, m: &StartMenu) -> (i32, i32) {
    let (w, h, mon) = (m.panel.w(), m.panel.h(), m.monitor);
    let s = m.bar.map_or(1.0, |b| b.scale());
    let with_icons = tb.center_start && tb.shape != Shape::TriplePill;
    let align = if with_icons { tb.align } else { Align::Left };
    let margin = if tb.shape == Shape::Full { px(6.0, s) } else { px(tb.gap.clamp(8.0, 28.0), s) };
    let side = if is_dock(tb.shape) || is_split(tb.shape) { margin } else { 0 };
    let along_x = match align {
        Align::Center | Align::Custom => mon.left + (mon.w() - w) / 2,
        Align::Right => mon.right - w - margin,
        Align::Left => mon.left + side,
    };
    let along_y = match align {
        Align::Center | Align::Custom => mon.top + (mon.h() - h) / 2,
        Align::Right => mon.bottom - h - margin,
        Align::Left => mon.top + margin,
    };
    let (x, y) = match m.bar.map(|b| (b.edge(), b.rect)) {
        Some((Edge::Left, r)) => (r.right + margin, along_y),
        Some((Edge::Right, r)) => (r.left - w - margin, along_y),
        Some((Edge::Top, r)) => (along_x, r.bottom + margin),
        Some((Edge::Bottom, r)) => (along_x, r.top - h - margin),
        None => (along_x, m.work.bottom - h - margin),
    };
    let min_x = mon.left + side.min(8);
    let x = x.clamp(min_x, min_x.max(mon.right - w - 8));
    let y = y.clamp(mon.top + 8, (mon.top + 8).max(mon.bottom - h - 8));
    (x - m.panel.left, y - m.panel.top)
}

/// Panel used before the menu was ever measured: the Windows 10 default, bottom left.
pub fn default_panel(w: i32, h: i32, scale: f32) -> Rect {
    let (pw, ph) = (px(320.0, scale).min(w), px(640.0, scale).min(h));
    Rect::new(0, h - ph, pw, h)
}

/// Finds the menu inside a picture of its full-screen window: everything that differs from the empty top right corner.
pub fn panel_bounds(bgra: &[u8], w: i32, h: i32) -> Option<Rect> {
    let (uw, uh) = (usize::try_from(w).ok()?, usize::try_from(h).ok()?);
    if w < 800 || h < 400 || bgra.len() < uw * uh * 4 {
        return None;
    }
    let at = |x: usize, y: usize| &bgra[(y * uw + x) * 4..][..3];
    let empty = at(uw - 8, 8.min(uh - 1));
    let (mut x0, mut y0, mut x1, mut y1) = (uw, uh, 0, 0);
    for y in (0..uh).step_by(4) {
        for x in (0..uw).step_by(4) {
            if at(x, y).iter().zip(empty).any(|(a, b)| a.abs_diff(*b) > 3) {
                (x0, y0, x1, y1) = (x0.min(x), y0.min(y), x1.max(x), y1.max(y));
            }
        }
    }
    let r = Rect::new((x0 as i32 - 2).max(0), (y0 as i32 - 2).max(0), (x1 as i32 + 4).min(w), (y1 as i32 + 4).min(h));
    (r.w() >= 240 && r.h() >= 240 && r.w() <= w - 40).then_some(r)
}

#[cfg(test)]
mod tests {
    use super::*;
    use mm_core::model::Material;

    #[test]
    fn a_drawn_bar_leaves_only_the_icons() {
        let tb = cleared(&Taskbar { draw: "canh-24".into(), draw_pale: true, visualizer: 0.5, ..Default::default() });
        assert_eq!((paint_mode(&tb), pale(&tb), tb.shape, tb.hug), (PAINT_HOLLOW, true, Shape::Full, false));
        assert!(tb.hide.clock && tb.visualizer == 0.0 && tb.material.kind == MaterialKind::Clear);
    }

    #[test]
    fn dark_ink_only_on_pale_bars() {
        let with = |color: &str, opacity, kind| pale(&Taskbar { material: Material { kind, color: color.into(), opacity, ..Default::default() }, ..Default::default() });
        assert!(with("#efe6d2", 0.96, MaterialKind::Tint));
        assert!(!with("#efe6d2", 0.3, MaterialKind::Glass));
        assert!(!with("#101318", 0.96, MaterialKind::Tint));
        assert!(!with("#efe6d2", 1.0, MaterialKind::Image));
    }

    const MON: Rect = Rect::new(0, 0, 1920, 1080);

    fn bar() -> Bar {
        Bar { rect: Rect::new(0, 1040, 1920, 1080), monitor: MON, dpi: 96 }
    }
    fn cx(b: Bar) -> Context<'static> {
        Context { tray: 7, bar: b, fullscreen: false, surface: Surface { max: surface_max(&b), seq: 3, generation: 1 }, out: None, list: (144, 1600) }
    }

    #[test]
    fn a_theme_never_moves_the_bar() {
        let m = Rect::new(0, 0, 1920, 1080);
        let top = Bar { rect: Rect::new(0, 0, 1920, 40), monitor: m, dpi: 96 };
        let theme = Taskbar { edge: Edge::Bottom, ..Default::default() };
        assert_eq!(wanted_edge(&theme, &top, None), Edge::Top);
        let own = Taskbar { edge_own: true, ..theme.clone() };
        assert_eq!(wanted_edge(&own, &top, None), Edge::Bottom);
        // Chosen once, then reset: back to where Windows had it.
        assert_eq!(wanted_edge(&theme, &Bar { rect: Rect::new(0, 1040, 1920, 1080), ..top }, Some(stuck_edge(Edge::Top))), Edge::Top);
    }

    #[test]
    fn edges_on_a_second_monitor_with_negative_coordinates() {
        let m = Rect::new(-1920, -200, 0, 880);
        let b = |r| Bar { rect: r, monitor: m, dpi: 96 }.edge();
        assert_eq!(b(Rect::new(-1920, 840, 0, 880)), Edge::Bottom);
        assert_eq!(b(Rect::new(-1920, -200, 0, -160)), Edge::Top);
        assert_eq!(b(Rect::new(-1920, -200, -1858, 880)), Edge::Left);
        assert_eq!(b(Rect::new(-62, -200, 0, 880)), Edge::Right);
    }

    #[test]
    fn height_changes_only_between_rows() {
        assert_eq!([28.0, 44.0, 63.9, 64.0, 96.0].map(rows), [1, 1, 1, 2, 2]);
        assert_eq!((rows_of(40, 1.0), rows_of(30, 1.0), rows_of(80, 1.0), rows_of(60, 1.5), rows_of(60, 1.0)), (1, 1, 2, 1, 2));
        assert_eq!(sizing_rect(&bar(), 80), (Rect::new(0, 1000, 1920, 1080), 3));
        let right = Bar { rect: Rect::new(1858, 0, 1920, 1080), ..bar() };
        assert_eq!(sizing_rect(&right, 124), (Rect::new(1796, 0, 1920, 1080), 1));
    }

    #[test]
    fn islands_never_get_an_accent() {
        for shape in [Shape::Islands, Shape::TriplePill] {
            for &kind in MaterialKind::ALL {
                let tb = Taskbar { shape, material: Material { kind, ..Default::default() }, ..Default::default() };
                assert_eq!(accent(&tb), Accent::TRANSPARENT);
            }
        }
        let tb = Taskbar { material: Material { kind: MaterialKind::Acrylic, color: "#123456".into(), ..Default::default() }, ..Default::default() };
        assert_eq!(accent(&tb), Accent { state: 4, flags: 0, abgr: 0x0156_3412 });
    }

    #[test]
    fn slot_is_scaled_and_carries_the_element_mask() {
        let b = Bar { rect: Rect::new(0, 2100, 3840, 2160), monitor: Rect::new(0, 0, 3840, 2160), dpi: 144 };
        let tb = Taskbar { hide: Hide { search: true, clock: true, ..Default::default() }, ..Default::default() };
        let s = slot(&tb, &cx(b));
        assert_eq!(({ s.corner_radius }, { s.floating_margin }, { s.island_gap }), (24, 9, 9));
        assert_eq!({ s.elements_mask }, 0xFF & !EL_SEARCH & !EL_CLOCK);
        assert_eq!(({ s.auto_shrink }, { s.paint_mode }, { s.alignment }), (1, PAINT_IMAGE, ALIGN_CENTER));
        let film = slot(&tb, &Context { fullscreen: true, ..cx(b) });
        assert_eq!(({ film.paint_mode }, { film.is_fullscreen }), (PAINT_NONE, 1));
    }

    #[test]
    fn nothing_to_paint_means_no_surface() {
        let mut tb = Taskbar { shape: Shape::Full, ..Default::default() };
        tb.material.kind = MaterialKind::Clear;
        assert_eq!(paint_mode(&tb), PAINT_HOLLOW);
        tb.rim.style = RimStyle::None;
        assert_eq!(paint_mode(&tb), PAINT_NONE);
        tb.visualizer = 0.5;
        assert_eq!(paint_mode(&tb), PAINT_IMAGE);
    }

    #[test]
    fn offset_works_from_every_alignment() {
        let out = SlotOut {
            hook_active: 1,
            left_group_start: 700,
            left_group_end: 844,
            icons_left: 848,
            icons_right: 1200,
            right_group_start: 1600,
            right_group_end: 1920,
            ..Default::default()
        };
        // 144 + 4 + 352 = 500 wide, so the centred cluster starts at 710.
        let tb = |align, offset| Taskbar { align, offset, shape: Shape::Islands, ..Default::default() };
        let at = |t: &Taskbar| placement(t, &bar(), Some(&out), (140, 1620));
        assert_eq!(at(&tb(Align::Center, 0.0)), (ALIGN_CENTER, 0));
        assert_eq!(at(&tb(Align::Center, -30.0)), (ALIGN_CUSTOM, -30));
        assert_eq!(at(&tb(Align::Left, 40.0)), (ALIGN_CUSTOM, 8 + 40 - 710));
        // The strip starts further right than the group is wide: the hook never pulls icons in front of it.
        assert_eq!(placement(&tb(Align::Left, 40.0), &bar(), Some(&out), (200, 1620)), (ALIGN_CUSTOM, 200 - 148 + 40 - 710));
        assert_eq!(at(&tb(Align::Right, -20.0)), (ALIGN_CUSTOM, 1600 - 8 - 500 - 20 - 710));
        assert_eq!(placement(&tb(Align::Left, 40.0), &bar(), None, (140, 1620)), (ALIGN_LEFT, 0));
    }

    #[test]
    fn a_hugging_dock_gives_way_to_position() {
        let mut tb = Taskbar::default();
        assert!(hugs(&tb) && limits(&tb, &bar(), false).is_empty());
        tb.align = Align::Left;
        assert!(!hugs(&tb) && limits(&tb, &bar(), false).len() == 1);
        tb.shape = Shape::Islands;
        assert!(hugs(&tb));
    }

    #[test]
    fn islands_are_clipped_and_never_empty() {
        let mut o = SlotOut { island_count: 9, ..Default::default() };
        o.islands = [-4, 0, 300, 44, 1700, 0, 1930, 38, 5, 5, 5, 9, 0, 0, 0, 0];
        assert_eq!(islands(&o, 1920, 40), vec![Rect::new(0, 0, 300, 40), Rect::new(1700, 0, 1920, 38)]);
        assert_eq!(islands(&SlotOut::default(), 1920, 40), vec![Rect::new(0, 0, 1920, 40)]);
    }

    #[test]
    fn fullscreen_is_not_maximised() {
        assert!(is_fullscreen(MON, MON, false));
        assert!(is_fullscreen(MON, MON, true));
        assert!(!is_fullscreen(Rect::new(-8, -8, 1928, 1088), MON, true));
        assert!(!is_fullscreen(Rect::new(-8, -8, 1928, 1048), MON, true));
        assert!(!is_fullscreen(Rect::new(0, 0, 1920, 1040), MON, false));
    }

    #[test]
    fn start_menu_sits_over_the_bar() {
        let menu = StartMenu { monitor: MON, work: Rect::new(0, 0, 1920, 1040), bar: Some(bar()), panel: Rect::new(0, 440, 320, 1080) };
        let mut tb = Taskbar::default();
        // The panel is 320x640: centred at 800, its bottom 8 px above the bar.
        assert_eq!(start_position(&tb, &menu), (800, 1040 - 8 - 640 - 440));
        tb.align = Align::Left;
        assert_eq!(start_position(&tb, &menu).0, 8);
        let top = Bar { rect: Rect::new(0, 0, 1920, 40), ..bar() };
        assert_eq!(start_position(&tb, &StartMenu { bar: Some(top), ..menu }).1, 48 - 440);
    }

    #[test]
    fn panel_is_found_in_a_screenshot() {
        let (w, h) = (1000, 700);
        let mut img = vec![10u8; (w * h * 4) as usize];
        for y in 100..500 {
            for x in 40..400 {
                img[((y * w + x) * 4) as usize] = 90;
            }
        }
        assert_eq!(panel_bounds(&img, w, h), Some(Rect::new(38, 98, 400, 500)));
        assert_eq!(panel_bounds(&vec![10; (w * h * 4) as usize], w, h), None);
        assert_eq!(panel_bounds(&img[..100], w, h), None);
    }

    #[test]
    fn secondary_icons_stay_inside_their_parent() {
        let tb = Taskbar::default();
        assert_eq!(secondary_icons_x(&tb, &bar(), 48, 1872, 400), 760 - 48);
        assert_eq!(secondary_icons_x(&tb, &bar(), 48, 300, 400), 0);
        assert_eq!(secondary_shape(&tb, &bar()), Some((Rect::new(6, 0, 1914, 38), 16)));
    }
}
