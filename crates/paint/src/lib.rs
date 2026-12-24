//! The look of the taskbar, the chibi and the mouse trail, drawn in plain Rust.
//!
//! Every painter writes premultiplied BGRA into a buffer of the caller (`stride` in bytes) and returns `false`,
//! touching nothing, when the buffer does not fit.
//!
//! * [`Skin`]: `Skin::new(&taskbar, &palette, art_dir)`, then `skin.paint(&bar, &clock, out, stride)`.
//!   `skin.animated()` is `None` for a skin that needs painting only when the [`Bar`], marks or hover change.
//!   A new `Bar` (size, islands) rebuilds the cached layers, which costs far more than a frame.
//!   Nothing is painted outside `bar.islands`. `bar.quiet` marks text: ornaments fade there.
//! * [`Chibis`]: `step(dt, width, ground)` moves the cast, `paint` draws it.
//! * [`TrailFx`]: `step(pointer, dt)` returns where the square tile goes, `paint` fills it, `settled()` says when to stop.
//!
//! How the model is read where it leaves room:
//! * Image, animation and eyes are always opaque: `material.opacity` is ignored, `brightness` dims them.
//!   A half-transparent picture over a wallpaper is mud.
//! * `Fit::Fill` covers each island on its own, `Fit::Span` lays one picture across the whole bar.
//! * Ornament colour `#ffffff` means the ornament's own natural colours.
//! * Eyes: `pos_x` is the place along the bar, `zoom` the size. On a wide bar with centred icons, 0 to 0.5 runs over
//!   the free space left of them and the rest over the space on the right.
//! * The visualizer is a wave under flowing rims (glow, gradient, brush, filigree) and separate bars otherwise.
mod aura;
mod canvas;
mod chibi;
mod color;
mod eyes;
mod gold;
mod material;
mod ornament;
mod rim;
mod shape;
mod skin;
mod trail;
pub use aura::{motifs, AuraFx, Motif};
pub use chibi::{Chibis, Pose, Sprite};
pub use eyes::{Blink, IDS as EYES};
pub use ornament::IDS as ORNAMENTS;
pub use shape::Rect;
pub use skin::{Bar, Clock, Mark, Skin};
pub use trail::{TrailFx, MAX_TILE, TRAILS};
