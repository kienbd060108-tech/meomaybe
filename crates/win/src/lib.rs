//! Everything that talks to Windows 10. Only the pure parts of `guard`, `sprites` and `taskbar` exist on other systems.
#[cfg(windows)]
pub mod audio;
#[cfg(windows)]
pub mod browser;
#[cfg(windows)]
pub mod glass;
pub mod guard;
#[cfg(windows)]
pub mod media;
#[cfg(windows)]
pub mod mixer;
#[cfg(windows)]
pub mod peripherals;
#[cfg(windows)]
pub mod secret;
#[cfg(windows)]
pub mod shell;
#[cfg(windows)]
pub mod stats;
pub mod sprites;
#[cfg(windows)]
mod startkey;
pub mod taskbar;
#[cfg(windows)]
pub mod wallpaper;
