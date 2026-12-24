//! What the shell needs from the system. The non-Windows half exists only so the shell can be run and tested on Linux.
use std::path::PathBuf;

#[derive(Clone, Debug, PartialEq)]
pub struct Screen { pub name: String, pub x: i32, pub y: i32, pub w: i32, pub h: i32 }

#[cfg(windows)]
mod imp {
    use super::*;
    use serde_json::Value;
    pub use mm_win::secret::{protect, unprotect};
    pub use mm_win::shell::{open_tool, open_uri, power, os_check, set_autostart, webview2_version, windhawk};
    pub fn message_box(text: &str) { mm_win::shell::message_box("meomaybe", text) }
    /// Windows keeps a JPEG copy of whatever picture is set, under this fixed name.
    pub fn system_wallpaper() -> Option<PathBuf> { Some(roaming().join("Microsoft/Windows/Themes/TranscodedWallpaper")).filter(|p| p.is_file()) }
    pub fn screens() -> Vec<Screen> {
        let mut all = mm_win::shell::monitors();
        all.sort_by_key(|m| !m.primary);
        all.into_iter().map(|m| { let [l, t, r, b] = m.rect; Screen { name: m.name, x: l, y: t, w: r - l, h: b - t } }).collect()
    }
    /// Lumen's door to Windows' sound and monitors: one worker for the life of the program.
    pub fn controls(set: Option<(Value, f32)>, sources: bool) -> Result<Value, String> {
        static ONE: parking_lot::Mutex<Option<mm_lumen::Controls>> = parking_lot::Mutex::new(None);
        let mut one = ONE.lock();
        if one.is_none() { *one = Some(mm_lumen::Controls::new(&roaming().join("meomaybe7"))?) }
        let c = one.as_ref().ok_or("")?;
        let r = match set { Some((what, v)) => c.set(what, v), None => c.read(sources) };
        // A worker that stopped answering is replaced on the next call.
        if matches!(&r, Err(e) if e.starts_with("Windows chưa trả lời")) { *one = None }
        r
    }
    pub fn mixer(set: Option<(&str, Option<f32>, Option<bool>)>) -> Result<Value, String> { if let Some((id, v, m)) = set { mm_win::mixer::set(id, v, m)? } Ok(mm_win::mixer::read()) }
    pub fn lights(set: Option<(&str, f32)>) -> Result<Value, String> { if let Some((id, v)) = set { mm_win::mixer::light(id, v)? } Ok(mm_win::mixer::lights()) }
    pub use mm_lumen::{act as dock_do, apps as dock_apps, icon_png};
    pub fn media_key(what: &str) -> Result<(), String> {
        match what { "previous" => mm_win::media::previous(), "next" => mm_win::media::next(), _ => mm_win::media::play_pause() }
    }
    pub fn media_seek(ms: u64) -> Result<(), String> { mm_win::media::seek(ms) }
    pub fn known(env: &str) -> PathBuf { std::env::var_os(env).map(PathBuf::from).unwrap_or_else(std::env::temp_dir) }
    pub fn roaming() -> PathBuf { known("APPDATA") }
    pub fn local() -> PathBuf { known("LOCALAPPDATA") }
}

#[cfg(not(windows))]
mod imp {
    use super::*;
    use serde_json::Value;
    pub fn protect(b: &[u8]) -> Result<Vec<u8>, String> { Ok(b.to_vec()) }
    pub fn unprotect(b: &[u8]) -> Result<Vec<u8>, String> { Ok(b.to_vec()) }
    pub fn message_box(text: &str) { eprintln!("{text}") }
    pub fn open_tool(id: &str) -> Result<(), String> { Err(format!("Chỉ mở được trên Windows: {id}")) }
    pub fn open_uri(uri: &str) -> Result<(), String> { Err(format!("Chỉ mở được trên Windows: {uri}")) }
    pub fn power(what: &str) -> Result<(), String> { Err(format!("Chỉ làm được trên Windows: {what}")) }
    pub fn os_check() -> Result<(), String> { Ok(()) }
    pub fn set_autostart(_: bool) -> Result<(), String> { Ok(()) }
    pub fn webview2_version() -> Option<String> { Some("linux".into()) }
    const ONLY: &str = "Chỉ dùng được trên Windows.";
    pub fn controls(_: Option<(Value, f32)>, _: bool) -> Result<Value, String> { Err(ONLY.into()) }
    pub fn mixer(_: Option<(&str, Option<f32>, Option<bool>)>) -> Result<Value, String> { Err(ONLY.into()) }
    pub fn lights(_: Option<(&str, f32)>) -> Result<Value, String> { Err(ONLY.into()) }
    pub fn dock_do(_: &str, _: &str) -> Result<(), String> { Err(ONLY.into()) }
    pub fn dock_apps() -> Value { serde_json::json!([]) }
    pub fn icon_png(_: &str) -> Option<Vec<u8>> { None }
    pub fn media_key(_: &str) -> Result<(), String> { Err(ONLY.into()) }
    pub fn media_seek(_: u64) -> Result<(), String> { Err(ONLY.into()) }
    pub fn known(env: &str) -> PathBuf { std::env::var_os(env).map(PathBuf::from).unwrap_or_else(std::env::temp_dir) }
    pub fn windhawk() -> Value { serde_json::json!({"installed": false}) }
    pub fn system_wallpaper() -> Option<PathBuf> { None }
    pub fn screens() -> Vec<Screen> { vec![Screen { name: "test".into(), x: 0, y: 0, w: 1280, h: 720 }] }
    fn base() -> PathBuf { std::env::var_os("MM_USER").map(PathBuf::from).unwrap_or_else(|| std::env::temp_dir().join("meomaybe-test")) }
    pub fn roaming() -> PathBuf { base().join("roaming") }
    pub fn local() -> PathBuf { base().join("local") }
}
pub use imp::*;
