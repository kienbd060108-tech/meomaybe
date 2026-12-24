//! Shared memory spoken by the field-proven `hook/meomaybe-hook.dll`. Byte for byte `hook/shared_protocol.h`, version 5.
use std::mem::{offset_of, size_of};

/// SHA-256 of the only hook DLL this program will ever load into explorer.exe.
pub const DLL_SHA256: &str = "2d66371ba67352d44ab453db67dbe59020494e54188d788c31cd5f37a7ca12f6";

pub const MAGIC: u32 = 0x4D45_4F35;
pub const VERSION: u32 = 5;
pub const MAX_MONITORS: usize = 8;

pub const STATE_NAME: &str = r"Local\MeomaybeTaskbarState_v5";
pub const SURFACE_NAME: &str = r"Local\MeomaybeTaskbarSurface_v5_0";
pub const READY_NAME: &str = r"Local\MeomaybeHookReady_v5";
pub const MSG_INIT: &str = "Meomaybe_Taskbar_Init_v5";
pub const MSG_SYNC: &str = "Meomaybe_Taskbar_Sync_v5";
pub const MSG_PAINT: &str = "Meomaybe_Taskbar_Paint_v5";
pub const MSG_UNHOOK: &str = "Meomaybe_Taskbar_Unhook_v5";
pub const MSG_LIVEEDIT: &str = "Meomaybe_Taskbar_LiveEdit_v5";
pub const MSG_NOTIFY: &str = "Meomaybe_Taskbar_NotifyEngine_v5";

pub const HORIZ_MAX: (i32, i32) = (5120, 192);
pub const VERT_MAX: (i32, i32) = (192, 2880);

pub const EL_START: u32 = 1;
pub const EL_SEARCH: u32 = 1 << 1;
pub const EL_TASKVIEW: u32 = 1 << 2;
pub const EL_WEATHER: u32 = 1 << 3;
pub const EL_TRAY: u32 = 1 << 4;
pub const EL_CLOCK: u32 = 1 << 5;
pub const EL_ACTIONCENTER: u32 = 1 << 6;
pub const EL_SHOWDESKTOP: u32 = 1 << 7;

pub const ALIGN_LEFT: i32 = 0;
pub const ALIGN_CENTER: i32 = 1;
pub const ALIGN_RIGHT: i32 = 2;
pub const ALIGN_CUSTOM: i32 = 3;

pub const START_LEFT: i32 = 0;
pub const START_WITH_ICONS: i32 = 1;

pub const PAINT_NONE: i32 = 0;
pub const PAINT_HOLLOW: i32 = 1;
pub const PAINT_IMAGE: i32 = 2;

pub const CLUSTER_START: i32 = 0;
pub const CLUSTER_APPS: i32 = 1;
pub const CLUSTER_VISIBLE: u32 = 1 << 1;
pub const ANCHOR_START: i32 = 0;
pub const ANCHOR_CENTER: i32 = 1;
pub const ANCHOR_END: i32 = 2;
/// Edges, quarters, centre and neighbours.
pub const SNAP_ALL: u32 = 0b1111;
pub const GFLAG_PROTECTED_PAUSE: u32 = 1;

pub const NOTIFY_CLUSTER_MOVED: usize = 1;
pub const NOTIFY_LIVEEDIT_EXIT: usize = 2;
pub const NOTIFY_ISLANDS_CHANGED: usize = 4;

/// `outHookActive`: 1 = running, 2 = the DLL refused this Windows build.
pub const HOOK_RUNNING: i32 = 1;
pub const HOOK_UNSUPPORTED: i32 = 2;

#[repr(C, packed(4))]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Header {
    pub magic: u32,
    pub proto_version: u32,
    pub header_size: u32,
    pub slot_size: u32,
    pub total_size: u32,
    pub generation: u32,
    pub seq: u32,
    pub engine_pid: u32,
    pub engine_notify_hwnd: u64,
    pub monitor_count: i32,
    pub live_edit_active: i32,
    pub live_edit_monitor_slot: i32,
    pub snap_enabled: i32,
    pub snap_points_mask: u32,
    pub snap_threshold_px: i32,
    pub global_flags: u32,
    pub reserved0: u32,
}

/// What the engine writes. The hook only reads these.
#[repr(C, packed(4))]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SlotIn {
    pub tray_hwnd: u64,
    pub monitor_key_hash: u32,
    pub edge: i32,
    pub is_vertical: i32,
    pub dpi: i32,
    pub surf_max_w: i32,
    pub surf_max_h: i32,
    pub surf_w: i32,
    pub surf_h: i32,
    pub surf_seq: u32,
    pub surf_generation: u32,
    pub enabled: i32,
    pub is_fullscreen: i32,
    pub alignment: i32,
    pub start_position: i32,
    pub custom_offset_x: i32,
    pub bar_shape: i32,
    pub corner_radius: i32,
    pub floating_margin: i32,
    pub dock_width_percent: i32,
    pub island_gap: i32,
    pub elements_mask: u32,
    pub use_native_default_accent: i32,
    pub accent_state: i32,
    pub accent_flags: i32,
    pub accent_abgr: u32,
    pub paint_mode: i32,
    pub auto_shrink: i32,
    pub dock_current_start: i32,
    pub dock_current_end: i32,
    pub indicator_style: i32,
    pub indicator_color_abgr: u32,
    pub cursor_spotlight: i32,
    pub spotlight_radius: i32,
    pub layout_mode: i32,
    pub cluster_anchor: [i32; 4],
    pub cluster_offset: [i32; 4],
    pub cluster_flags: [u32; 4],
    pub island_tint_abgr: [u32; 4],
    pub island_border_abgr: [u32; 4],
    pub island_border_width: [i32; 4],
    pub island_has_override: [i32; 4],
}

/// What the hook writes back. Kept apart so that a new configuration never wipes it: the live-edit drag of the hook
/// hit-tests against its own copy of these islands.
#[repr(C, packed(4))]
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct SlotOut {
    pub hook_active: i32,
    pub icons_count: i32,
    pub icons_left: i32,
    pub icons_top: i32,
    pub icons_right: i32,
    pub icons_bottom: i32,
    pub left_group_start: i32,
    pub left_group_end: i32,
    pub right_group_start: i32,
    pub right_group_end: i32,
    pub dock_start: i32,
    pub dock_end: i32,
    pub island_count: i32,
    pub islands: [i32; 16],
    pub cursor_inside: i32,
    pub cursor_x: i32,
    pub cursor_y: i32,
    pub live_edit_dirty_seq: u32,
    pub dragged_cluster: i32,
    pub dragged_anchor: i32,
    pub dragged_offset: i32,
}

#[repr(C, packed(4))]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Slot {
    pub input: SlotIn,
    pub out: SlotOut,
}

pub const HEADER_SIZE: usize = 72;
pub const SLOT_SIZE: usize = 400;
pub const STATE_SIZE: usize = HEADER_SIZE + MAX_MONITORS * SLOT_SIZE;

const _: () = {
    assert!(size_of::<Header>() == HEADER_SIZE);
    assert!(size_of::<Slot>() == SLOT_SIZE);
    assert!(offset_of!(Header, engine_notify_hwnd) == 32);
    assert!(offset_of!(Header, live_edit_active) == 44);
    assert!(offset_of!(SlotIn, tray_hwnd) == 0);
    assert!(offset_of!(SlotIn, edge) == 12);
    assert!(offset_of!(SlotIn, surf_w) == 32);
    assert!(offset_of!(SlotIn, surf_seq) == 40);
    assert!(offset_of!(SlotIn, enabled) == 48);
    assert!(offset_of!(SlotIn, auto_shrink) == 112);
    assert!(offset_of!(SlotIn, cluster_anchor) == 144);
    assert!(offset_of!(SlotIn, island_tint_abgr) == 192);
    assert!(offset_of!(Slot, out) == 256);
    assert!(offset_of!(Slot, out) + offset_of!(SlotOut, islands) == 308);
    assert!(offset_of!(Slot, out) + offset_of!(SlotOut, dragged_offset) == 396);
};

impl Default for Header {
    fn default() -> Self {
        Self {
            magic: MAGIC,
            proto_version: VERSION,
            header_size: HEADER_SIZE as u32,
            slot_size: SLOT_SIZE as u32,
            total_size: STATE_SIZE as u32,
            generation: 1,
            seq: 0,
            engine_pid: 0,
            engine_notify_hwnd: 0,
            // The DLL hooks one tray per explorer thread; secondary bars are styled from outside.
            monitor_count: 1,
            live_edit_active: 0,
            live_edit_monitor_slot: 0,
            snap_enabled: 1,
            snap_points_mask: SNAP_ALL,
            snap_threshold_px: 10,
            global_flags: 0,
            reserved0: 0,
        }
    }
}

impl Default for SlotIn {
    fn default() -> Self {
        Self {
            tray_hwnd: 0,
            monitor_key_hash: 0,
            edge: 0,
            is_vertical: 0,
            dpi: 96,
            surf_max_w: HORIZ_MAX.0,
            surf_max_h: HORIZ_MAX.1,
            surf_w: 0,
            surf_h: 0,
            surf_seq: 0,
            surf_generation: 1,
            enabled: 0,
            is_fullscreen: 0,
            alignment: ALIGN_LEFT,
            start_position: START_LEFT,
            custom_offset_x: 0,
            bar_shape: 0,
            corner_radius: 0,
            floating_margin: 0,
            dock_width_percent: 100,
            island_gap: 8,
            elements_mask: 0xFF,
            use_native_default_accent: 0,
            accent_state: 0,
            accent_flags: 0,
            accent_abgr: 0,
            paint_mode: PAINT_NONE,
            auto_shrink: 0,
            dock_current_start: 0,
            dock_current_end: 0,
            indicator_style: 0,
            indicator_color_abgr: 0,
            cursor_spotlight: 0,
            spotlight_radius: 110,
            layout_mode: 0,
            cluster_anchor: [ANCHOR_START, ANCHOR_CENTER, ANCHOR_END, ANCHOR_END],
            cluster_offset: [0; 4],
            cluster_flags: [CLUSTER_VISIBLE; 4],
            island_tint_abgr: [0; 4],
            island_border_abgr: [0; 4],
            island_border_width: [0; 4],
            island_has_override: [0; 4],
        }
    }
}

/// The 16 numbers the DLL reports about itself through `MeomaybeGetProtocolInfo`.
pub fn expected_protocol_info() -> [u32; 16] {
    let out = offset_of!(Slot, out);
    [
        VERSION as usize,
        size_of::<Header>(),
        size_of::<Slot>(),
        offset_of!(Header, magic),
        offset_of!(Header, proto_version),
        offset_of!(Header, engine_notify_hwnd),
        offset_of!(Header, live_edit_active),
        offset_of!(SlotIn, tray_hwnd),
        offset_of!(SlotIn, edge),
        offset_of!(SlotIn, surf_max_w),
        offset_of!(SlotIn, enabled),
        offset_of!(SlotIn, auto_shrink),
        offset_of!(SlotIn, cluster_anchor),
        offset_of!(SlotIn, island_tint_abgr),
        out + offset_of!(SlotOut, hook_active),
        out + offset_of!(SlotOut, dragged_offset),
    ]
    .map(|v| v as u32)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;

    const HEADER_FILE: &str = include_str!("../../../../hook/shared_protocol.h");

    fn define(name: &str) -> String {
        HEADER_FILE
            .lines()
            .find_map(|l| l.strip_prefix(&format!("#define {name} ")))
            .unwrap_or_else(|| panic!("{name} not in the header"))
            .split("//")
            .next()
            .unwrap()
            .trim()
            .to_string()
    }

    fn number(name: &str) -> i64 {
        let v = define(name);
        let v = v.trim_matches(|c| c == '(' || c == ')');
        if let Some((_, shift)) = v.split_once("<<") {
            return 1 << shift.trim().parse::<u32>().unwrap();
        }
        let v = v.trim_end_matches('u');
        match v.strip_prefix("0x") {
            Some(h) => i64::from_str_radix(h, 16).unwrap(),
            None => v.parse().unwrap(),
        }
    }

    /// field name -> (offset, size), laid out with `#pragma pack(4)` rules straight from the C++ text.
    fn c_layout(name: &str) -> (Vec<(String, usize, usize)>, usize) {
        let body = HEADER_FILE.split_once(&format!("struct {name}\n{{")).unwrap().1.split_once("};").unwrap().0;
        let (mut at, mut fields) = (0usize, vec![]);
        for line in body.lines().map(|l| l.split("//").next().unwrap().trim()).filter(|l| !l.is_empty()) {
            let (ty, rest) = line.trim_end_matches(';').split_once(' ').unwrap();
            let size = match ty {
                "uint64_t" => 8,
                "uint32_t" | "int32_t" => 4,
                t => panic!("unknown type {t}"),
            };
            let (field, count) = match rest.split_once('[') {
                Some((f, n)) => (f, n.trim_end_matches(']').parse().unwrap_or_else(|_| number(n.trim_end_matches(']')) as usize)),
                None => (rest, 1),
            };
            let align = size.min(4);
            at = at.div_ceil(align) * align;
            fields.push((field.trim().to_string(), at, size * count));
            at += size * count;
        }
        (fields, at)
    }

    macro_rules! fields {
        ($t:ty, $base:expr; $($c:literal => $f:ident),* $(,)?) => {{
            let zero: $t = unsafe { std::mem::zeroed() };
            vec![$(($c.to_string(), $base + offset_of!($t, $f), std::mem::size_of_val(&{ zero.$f }))),*]
        }};
    }

    #[test]
    fn header_matches_cpp_field_by_field() {
        let ours = fields!(Header, 0;
            "magic" => magic, "protoVersion" => proto_version, "headerSize" => header_size, "slotSize" => slot_size,
            "totalSize" => total_size, "generation" => generation, "seq" => seq, "enginePid" => engine_pid,
            "engineNotifyHwnd" => engine_notify_hwnd, "monitorCount" => monitor_count, "liveEditActive" => live_edit_active,
            "liveEditMonitorSlot" => live_edit_monitor_slot, "snapEnabled" => snap_enabled, "snapPointsMask" => snap_points_mask,
            "snapThresholdPx" => snap_threshold_px, "globalFlags" => global_flags, "reserved0" => reserved0,
        );
        let (theirs, size) = c_layout("MeomaybeSharedHeaderV5");
        assert_eq!(theirs, ours);
        assert_eq!(size, size_of::<Header>());
    }

    #[test]
    fn slot_matches_cpp_field_by_field() {
        let mut ours = fields!(SlotIn, 0;
            "trayHwnd" => tray_hwnd, "monitorKeyHash" => monitor_key_hash, "edge" => edge, "isVertical" => is_vertical,
            "dpi" => dpi, "surfMaxW" => surf_max_w, "surfMaxH" => surf_max_h, "surfW" => surf_w, "surfH" => surf_h,
            "surfSeq" => surf_seq, "surfGeneration" => surf_generation, "enabled" => enabled, "isFullscreen" => is_fullscreen,
            "alignment" => alignment, "startPosition" => start_position, "customOffsetX" => custom_offset_x,
            "barShape" => bar_shape, "cornerRadius" => corner_radius, "floatingMargin" => floating_margin,
            "dockWidthPercent" => dock_width_percent, "islandGap" => island_gap, "elementsMask" => elements_mask,
            "useNativeDefaultAccent" => use_native_default_accent, "accentState" => accent_state, "accentFlags" => accent_flags,
            "accentAbgr" => accent_abgr, "paintMode" => paint_mode, "autoShrink" => auto_shrink,
            "dockCurrentStart" => dock_current_start, "dockCurrentEnd" => dock_current_end, "indicatorStyle" => indicator_style,
            "indicatorColorAbgr" => indicator_color_abgr, "cursorSpotlight" => cursor_spotlight,
            "spotlightRadius" => spotlight_radius, "layoutMode" => layout_mode, "clusterAnchor" => cluster_anchor,
            "clusterOffset" => cluster_offset, "clusterFlags" => cluster_flags, "islandTintAbgr" => island_tint_abgr,
            "islandBorderAbgr" => island_border_abgr, "islandBorderWidth" => island_border_width,
            "islandHasOverride" => island_has_override,
        );
        ours.extend(fields!(SlotOut, offset_of!(Slot, out);
            "outHookActive" => hook_active, "outIconsCount" => icons_count, "outIconsLeft" => icons_left,
            "outIconsTop" => icons_top, "outIconsRight" => icons_right, "outIconsBottom" => icons_bottom,
            "outLeftGroupStart" => left_group_start, "outLeftGroupEnd" => left_group_end,
            "outRightGroupStart" => right_group_start, "outRightGroupEnd" => right_group_end, "outDockStart" => dock_start,
            "outDockEnd" => dock_end, "outIslandCount" => island_count, "outIslands" => islands,
            "outCursorInside" => cursor_inside, "outCursorX" => cursor_x, "outCursorY" => cursor_y,
            "outLiveEditDirtySeq" => live_edit_dirty_seq, "outDraggedCluster" => dragged_cluster,
            "outDraggedAnchor" => dragged_anchor, "outDraggedOffset" => dragged_offset,
        ));
        let (theirs, size) = c_layout("MeomaybeMonitorSlotV5");
        assert_eq!(theirs, ours);
        assert_eq!(size, size_of::<Slot>());
    }

    #[test]
    fn constants_match_cpp() {
        let numbers: BTreeMap<&str, i64> = [
            ("MEOMAYBE_MAGIC", MAGIC as i64),
            ("MEOMAYBE_VERSION", VERSION as i64),
            ("MEOMAYBE_MAX_MONITORS", MAX_MONITORS as i64),
            ("MEOMAYBE_HORIZ_DEFAULT_MAX_W", HORIZ_MAX.0 as i64),
            ("MEOMAYBE_HORIZ_DEFAULT_MAX_H", HORIZ_MAX.1 as i64),
            ("MEOMAYBE_VERT_DEFAULT_MAX_W", VERT_MAX.0 as i64),
            ("MEOMAYBE_VERT_DEFAULT_MAX_H", VERT_MAX.1 as i64),
            ("MEOMAYBE_EL_START", EL_START as i64),
            ("MEOMAYBE_EL_SEARCH", EL_SEARCH as i64),
            ("MEOMAYBE_EL_TASKVIEW", EL_TASKVIEW as i64),
            ("MEOMAYBE_EL_WEATHER", EL_WEATHER as i64),
            ("MEOMAYBE_EL_TRAY", EL_TRAY as i64),
            ("MEOMAYBE_EL_CLOCK", EL_CLOCK as i64),
            ("MEOMAYBE_EL_ACTIONCENTER", EL_ACTIONCENTER as i64),
            ("MEOMAYBE_EL_SHOWDESKTOP", EL_SHOWDESKTOP as i64),
            ("MEOMAYBE_ALIGN_LEFT", ALIGN_LEFT as i64),
            ("MEOMAYBE_ALIGN_CENTER", ALIGN_CENTER as i64),
            ("MEOMAYBE_ALIGN_RIGHT", ALIGN_RIGHT as i64),
            ("MEOMAYBE_ALIGN_CUSTOM", ALIGN_CUSTOM as i64),
            ("MEOMAYBE_START_CENTER_WITH_ICONS", START_WITH_ICONS as i64),
            ("MEOMAYBE_PAINT_NONE", PAINT_NONE as i64),
            ("MEOMAYBE_PAINT_HOLLOW_BORDER", PAINT_HOLLOW as i64),
            ("MEOMAYBE_PAINT_IMAGE_BLEND", PAINT_IMAGE as i64),
            ("MEOMAYBE_CLUSTER_START", CLUSTER_START as i64),
            ("MEOMAYBE_CLUSTER_APPS", CLUSTER_APPS as i64),
            ("MEOMAYBE_CLUSTER_FLAG_VISIBLE", CLUSTER_VISIBLE as i64),
            ("MEOMAYBE_ANCHOR_CENTER", ANCHOR_CENTER as i64),
            ("MEOMAYBE_ANCHOR_END", ANCHOR_END as i64),
            ("MEOMAYBE_GFLAG_PROTECTED_PAUSE", GFLAG_PROTECTED_PAUSE as i64),
            ("MEOMAYBE_NOTIFY_CLUSTER_MOVED", NOTIFY_CLUSTER_MOVED as i64),
            ("MEOMAYBE_NOTIFY_LIVEEDIT_EXIT", NOTIFY_LIVEEDIT_EXIT as i64),
            ("MEOMAYBE_NOTIFY_ISLANDS_CHANGED", NOTIFY_ISLANDS_CHANGED as i64),
        ]
        .into();
        for (name, ours) in numbers {
            assert_eq!(number(name), ours, "{name}");
        }
        for (name, ours) in [
            ("MEOMAYBE_SHM_STATE_NAME", STATE_NAME.to_string()),
            ("MEOMAYBE_SHM_SURFACE_FMT", SURFACE_NAME.replace("_0", "_%d")),
            ("MEOMAYBE_READY_EVENT_NAME", READY_NAME.into()),
            ("MEOMAYBE_MSG_INIT_NAME", MSG_INIT.into()),
            ("MEOMAYBE_MSG_SYNC_NAME", MSG_SYNC.into()),
            ("MEOMAYBE_MSG_PAINT_NAME", MSG_PAINT.into()),
            ("MEOMAYBE_MSG_UNHOOK_NAME", MSG_UNHOOK.into()),
            ("MEOMAYBE_MSG_LIVEEDIT_NAME", MSG_LIVEEDIT.into()),
            ("MEOMAYBE_MSG_NOTIFY_ENGINE_NAME", MSG_NOTIFY.into()),
        ] {
            let c = define(name).trim_start_matches("L\"").trim_end_matches('"').replace("\\\\", "\\");
            assert_eq!(c, ours, "{name}");
        }
    }
}
