//! The product's logic. Everything a UI can do goes through [`App::call`].
mod app;
mod feeds;
pub mod find;
mod library;
pub mod lrc;
pub mod lunar;
pub mod model;
mod online;
pub mod palette;
pub mod paths;
mod protect;
pub mod sanitize;
mod store;
mod themes;
mod util;
mod weather;
mod widgets;
mod windhawk;

pub use app::App;
pub use library::Item;
pub use model::*;
pub use paths::safe_join;
pub use protect::{protection, Protection};
pub use util::write_atomic;

use serde_json::Value;
use std::path::PathBuf;

/// Where things live.
#[derive(Clone, Debug)]
pub struct Dirs {
    /// Read-only assets shipped with the app.
    pub data: PathBuf,
    /// The user's config, backups, library and themes.
    pub user: PathBuf,
    /// Downloads and anything else that can be fetched or computed again.
    pub cache: PathBuf,
}

/// What the core needs from whoever runs it.
pub trait Host: Send + Sync {
    fn emit(&self, event: &str, payload: Value);
    /// Called after every change to the look or the preferences.
    fn look_changed(&self, old: &Look, new: &Look, prefs: &Prefs);
    /// Actions only the system can do (`glass_windows`, `windhawk`, `edit`, `restore`, `quit`, …).
    /// `apply_look {look, prefs}` is asked before a theme is committed: answering
    /// `Ok({"veto": "reason"})` rolls it back. An `Err` there means "no opinion", so hosts need not know it.
    fn native(&self, cmd: &str, args: Value) -> Result<Value, String>;
    fn fetch(&self, url: &str, headers: &[(String, String)]) -> Result<Vec<u8>, String>;
    fn protect(&self, bytes: &[u8]) -> Result<Vec<u8>, String>;
    fn unprotect(&self, bytes: &[u8]) -> Result<Vec<u8>, String>;
    fn screen(&self) -> (u32, u32);
}
