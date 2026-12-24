//! The whole state of meomaybe. `Look` is everything a theme carries; `Prefs` is everything it must never touch.
//! TypeScript mirrors are generated into `ui/src/lib/gen` by `cargo test -p mm-core`.
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use ts_rs::TS;

macro_rules! model {
    ($($(#[$m:meta])* $name:ident { $($(#[$fm:meta])* $f:ident : $t:ty = $d:expr),* $(,)? })*) => {$(
        $(#[$m])*
        #[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
        #[serde(rename_all = "camelCase", default)]
        #[ts(export, export_to = "../../../ui/src/lib/gen/")]
        pub struct $name { $($(#[$fm])* pub $f: $t),* }
        impl Default for $name { fn default() -> Self { Self { $($f: $d),* } } }
    )*};
}

macro_rules! choice {
    ($($(#[$m:meta])* $name:ident { $first:ident $(, $rest:ident)* $(,)? })*) => {$(
        $(#[$m])*
        #[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash, Serialize, Deserialize, TS)]
        #[serde(rename_all = "kebab-case")]
        #[ts(export, export_to = "../../../ui/src/lib/gen/")]
        pub enum $name { #[default] $first $(, $rest)* }
        impl $name { pub const ALL: &'static [$name] = &[$name::$first $(, $name::$rest)*]; }
    )*};
}

choice! {
    Edge { Bottom, Top, Left, Right }
    Align { Center, Left, Right, Custom }
    /// Taskbar silhouette. The first seven are what the explorer hook can clip natively.
    Shape { Full, Rounded, Floating, Islands, TriplePill, AttachedTop, Bevel }
    MaterialKind { Clear, Glass, Acrylic, Tint, Image, Anim, Eyes }
    Fit { Fill, Contain, Stretch, Center, Span }
    RimStyle { None, Hairline, Double, Glow, Gradient, Brush, Notched, Filigree }
    IndicatorStyle { System, Underline, Dot, Bar, Glow }
    Monitors { All, Primary }
    Anchor { TopLeft, Top, TopRight, Left, Center, Right, BottomLeft, Bottom, BottomRight }
    Orient { Horizontal, Vertical }
    Plate { None, Veil, Glass, Fused }
    Scope { Desktop, Everywhere }
    PaletteMode { Wallpaper, Fixed }
    Tone { Auto, Dark, Light }
    Pause { Freeze, Keep }
    PlaylistMode { Off, Interval, Daypart }
    AuraShape { Glow, Line, Flame, Wave, Bolt, Ribbon, Brush, Dots, Scan, Smoke, Frost, Drip, Pixel, Bars, Petals, Thorn }
    AuraFlow { Still, Breathe, Run, Chase, Shimmer, Swap, Pulse, Sound }
    AuraSides { All, Ends, Sides, Corners, Bottom, Top, Arch }
    StartLayout { List, Grid, Split, Search, Poster }
}

model! {
    Look {
        wallpaper: Wallpaper = Wallpaper::default(),
        taskbar: Taskbar = Taskbar::default(),
        widgets: Widgets = Widgets::default(),
        chibi: Chibi = Chibi::default(),
        trail: Trail = Trail::default(),
        glass: Glass = Glass::default(),
        palette: Palette = Palette::default(),
        aura: Aura = Aura::default(),
        start: Start = Start::default(),
    }

    Wallpaper {
        /// Library id: `img:…`, `live:…`, `loop:…`, `file:…`, `web:…`. Empty means "leave the Windows wallpaper alone".
        item: String = String::new(),
        fit: Fit = Fit::Fill,
        filter: Filter = Filter::default(),
        /// Overlay particles drawn over the wallpaper: petals, rain, snow, embers, bubbles, dust, stars, fireflies or empty.
        weather: String = String::new(),
        weather_amount: f32 = 0.5,
        parallax: f32 = 0.0,
        /// Per-pack knobs of a live wallpaper, in the pack's own names.
        params: BTreeMap<String, f32> = BTreeMap::new(),
        /// Monitor device name -> item, where a monitor differs.
        per_monitor: BTreeMap<String, String> = BTreeMap::new(),
    }
    Filter {
        blur: f32 = 0.0, brightness: f32 = 1.0, contrast: f32 = 1.0, saturation: f32 = 1.0,
        vignette: f32 = 0.0, tint: String = "#000000".into(), tint_amount: f32 = 0.0,
    }

    Taskbar {
        enabled: bool = false,
        edge: Edge = Edge::Bottom,
        /// The person asked for `edge`. Otherwise the bar stays where Windows has it: moving it restarts Explorer.
        edge_own: bool = false,
        align: Align = Align::Center,
        /// Pixels from the aligned position at 96 dpi. Used by every align mode.
        offset: f32 = 0.0,
        /// Start, Search and Task View travel with the icons, as on Windows 11.
        center_start: bool = true,
        shape: Shape = Shape::Floating,
        height: f32 = 44.0,
        radius: f32 = 16.0,
        gap: f32 = 6.0,
        /// The bar is only as wide as its content and grows when an app opens.
        hug: bool = true,
        material: Material = Material::default(),
        rim: Rim = Rim::default(),
        ornament: Ornament = Ornament::default(),
        indicator: Indicator = Indicator::default(),
        hide: Hide = Hide::default(),
        monitors: Monitors = Monitors::All,
        small_icons: bool = false,
        sync_start_menu: bool = true,
        /// Bars of sound across the bar, 0 = off.
        visualizer: f32 = 0.0,
        /// A bar drawn into the wallpaper itself (`ui/src/bar`), for the bottom edge. Windows' own bar is then clear glass in front
        /// of it, and everything about shape, material, rim and marks above waits until this is empty again.
        draw: String = String::new(),
        /// The drawing is pale where Windows writes: Start and the tray turn black.
        draw_pale: bool = false,
    }
    Material {
        kind: MaterialKind = MaterialKind::Glass,
        color: String = "#101216".into(),
        color2: String = "#101216".into(),
        opacity: f32 = 0.55,
        /// Taskbar art id: `art:…`, `anim:…`, `eyes:…` or `file:…`.
        art: String = String::new(),
        fit: Fit = Fit::Fill,
        pos_x: f32 = 0.5, pos_y: f32 = 0.5, zoom: f32 = 1.0, brightness: f32 = 1.0,
        /// Eyes only: the irises follow the pointer.
        gaze: bool = true,
    }
    Rim { style: RimStyle = RimStyle::Hairline, color: String = "#ffffff".into(), color2: String = "#ffffff".into(), width: f32 = 1.0, opacity: f32 = 0.35, glow: f32 = 0.0 }
    Ornament { kind: String = String::new(), color: String = "#ffffff".into(), opacity: f32 = 0.8 }
    Indicator { style: IndicatorStyle = IndicatorStyle::System, color: String = "#ffffff".into() }

    Hide {
        start: bool = false, search: bool = false, task_view: bool = false, weather: bool = false,
        tray: bool = false, clock: bool = false, action_center: bool = false, show_desktop: bool = false,
    }

    Widgets {
        enabled: bool = false,
        /// On every monitor, not only the main one.
        everywhere: bool = false,
        /// Global text size on top of each widget's own.
        text_scale: f32 = 1.0,
        layers: Vec<Widget> = Vec::new(),
    }
    /// A widget has no box: its size is whatever its content needs, times `scale`. That is why text can never be cut.
    Widget {
        id: String = String::new(),
        kind: String = "clock".into(),
        /// Art family that draws it, e.g. `editorial`, `dotmatrix`, `gilded`.
        face: String = "editorial".into(),
        /// Alternative composition inside the family; 0 is the main one.
        cut: u8 = 0,
        anchor: Anchor = Anchor::TopLeft,
        /// Offset from the anchor in units of a 1920x1080 stage, positive towards the centre.
        x: f32 = 96.0, y: f32 = 96.0,
        scale: f32 = 1.0, rot: f32 = 0.0, skew: f32 = 0.0,
        opacity: f32 = 1.0, blur: f32 = 0.0,
        orient: Orient = Orient::Horizontal,
        plate: Plate = Plate::None,
        /// Empty = from the palette / the family.
        ink: String = String::new(), accent: String = String::new(), font: String = String::new(),
        text_scale: f32 = 1.0,
        effect: String = String::new(),
        locked: bool = false, hidden: bool = false,
        /// Per-kind content: `text`, `image`, `city`, `target`, `items`… see docs/WIDGETS.md.
        #[ts(type = "Record<string, any>")]
        props: BTreeMap<String, serde_json::Value> = BTreeMap::new(),
    }

    Chibi { enabled: bool = false, cast: Vec<String> = Vec::new(), size: f32 = 64.0, speed: f32 = 1.0 }
    Trail { kind: String = String::new(), scope: Scope = Scope::Desktop, amount: f32 = 0.5, color: String = String::new() }
    Glass { enabled: bool = false, focus: f32 = 0.94, idle: f32 = 0.82 }

    /// Light, fire, ink… along the edges of the screen, under the pointer and over the windows.
    Aura {
        enabled: bool = false,
        /// The entry of `data/aura/aura.json` it came from; only the picker cares.
        preset: String = String::new(),
        shape: AuraShape = AuraShape::Glow,
        flow: AuraFlow = AuraFlow::Breathe,
        sides: AuraSides = AuraSides::All,
        /// One to six, they run into each other along the edge.
        colors: Vec<String> = vec!["#ff8a5c".into(), "#ffc27a".into()],
        width: f32 = 64.0, strength: f32 = 0.8, speed: f32 = 0.6,
        /// Little pictures of `data/aura/motifs.json` that live in it.
        motif: String = String::new(), motif_amount: f32 = 0.5,
        /// `desktop` keeps it behind the windows.
        scope: Scope = Scope::Everywhere,
    }

    /// Our own Start menu with search, in place of the one of Windows 10.
    Start {
        enabled: bool = false,
        layout: StartLayout = StartLayout::List,
        /// Material, rim, corners and ornament are those of the taskbar.
        match_bar: bool = true,
        material: Material = Material::default(),
        rim: Rim = Rim::default(),
        ornament: Ornament = Ornament::default(),
        radius: f32 = 16.0,
        /// Library id of a picture behind it, as for the wallpaper; `wall` is the wallpaper itself.
        image: String = String::new(), image_dim: f32 = 0.45, image_blur: f32 = 0.0,
        /// What moves inside: a key of the overlays (`petals`, `snow`…) or empty.
        effect: String = String::new(), effect_amount: f32 = 0.4,
        font: String = String::new(),
        scale: f32 = 1.0,
    }

    Palette {
        mode: PaletteMode = PaletteMode::Wallpaper,
        dark: bool = true,
        /// HUD and widget colours. `ink` on `ground` always passes 4.5:1.
        ground: String = "#17191d".into(), ink: String = "#f1f2f4".into(), muted: String = "#a7acb5".into(),
        accent: String = "#8fb7ff".into(), accent2: String = "#f0b7c6".into(),
    }

    Prefs {
        hotkey: String = "Ctrl+Shift+M".into(),
        edit_hotkey: String = "Ctrl+Alt+E".into(),
        autostart: bool = false,
        hud: Hud = Hud::default(),
        pause: PauseRules = PauseRules::default(),
        playlist: Playlist = Playlist::default(),
        weather: Weather = Weather::default(),
        media: Media = Media::default(),
        glass: GlassRules = GlassRules::default(),
        keep_palette: bool = false,
        favourites: Vec<String> = Vec::new(),
        welcomed: bool = false,
        /// To-dos, notes, habits and dock items, by widget kind: they follow the person from set to set.
        #[ts(type = "Record<string, any>")]
        mine: BTreeMap<String, serde_json::Value> = BTreeMap::new(),
    }
    Hud { tone: Tone = Tone::Auto, background: String = String::new(), background_dim: f32 = 0.55 }
    PauseRules { fullscreen: Pause = Pause::Freeze, game: Pause = Pause::Keep, battery: Pause = Pause::Freeze, locked: Pause = Pause::Freeze }
    Playlist { mode: PlaylistMode = PlaylistMode::Off, minutes: u32 = 30, shuffle: bool = true, items: Vec<String> = Vec::new(), dayparts: Dayparts = Dayparts::default() }

    Dayparts { morning: String = String::new(), noon: String = String::new(), evening: String = String::new(), night: String = String::new() }
    Weather { city: String = "Hà Nội".into(), lat: f64 = 21.0285, lon: f64 = 105.8542, fahrenheit: bool = false }
    Media { lyrics: bool = true, lyrics_offset_ms: i32 = 0, prefer: String = "spotify".into() }
    /// Which apps are see-through is the user's own choice, so themes only carry the two opacities.
    GlassRules { apps: Vec<GlassApp> = Vec::new(), allow_protected: bool = false, fade_ms: u32 = 160, solid_fullscreen: bool = true }
    /// `focus`/`idle` below zero = use the look's value.
    GlassApp { exe: String = String::new(), enabled: bool = true, focus: f32 = -1.0, idle: f32 = -1.0 }

    Theme {
        id: String = String::new(), name: String = String::new(), collection: String = String::new(), author: String = "meomaybe".into(),
        /// One line on what the set is about, shown in the HUD.
        note: String = String::new(),
        built_in: bool = false,
        look: Look = Look::default(),
    }

    Config { version: u32 = CONFIG_VERSION, look: Look = Look::default(), prefs: Prefs = Prefs::default(), theme: String = String::new() }

    /// What every page of the UI receives on the `state` event.
    Snapshot { rev: u32 = 0, look: Look = Look::default(), prefs: Prefs = Prefs::default(), theme: String = String::new(), can_undo: bool = false, can_redo: bool = false }
}

pub const CONFIG_VERSION: u32 = 7;
