//! The real Windows 10 taskbar: `protocol` and `plan` are pure, the rest talks to explorer.exe.
pub mod journal;
pub mod plan;
pub mod protocol;

#[cfg(windows)]
pub mod bridge;
#[cfg(windows)]
mod host;
#[cfg(windows)]
pub mod restore;
#[cfg(windows)]
mod start;
#[cfg(windows)]
pub mod win;

#[cfg(windows)]
pub use host::{Emit, Host, Strip};
#[cfg(windows)]
pub use restore::{only_edge, restore_file, restore_for_update};
