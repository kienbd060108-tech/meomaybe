//! Parts of Lumen by Nhat Ng (MIT, see LICENSE.txt) that run on Windows 10 as they are, behind a small door for meomaybe:
//! `backend`, `display_restore`, `input_source`, `displays`, `catalog` and `shell_ops` are its files; this one is ours.
#![cfg(windows)]
#![allow(clippy::all, dead_code, non_snake_case)]
mod backend;
mod catalog;
mod display_restore;
mod displays;
mod icon;
mod input_source;
mod shell_ops;

/// What the borrowed files expect to find here, cut down to the fields they use.
mod model {
    use serde::{Deserialize, Serialize};
    #[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Deserialize, Serialize)]
    #[serde(rename_all = "kebab-case")]
    pub enum Kind { Display, Hdr, Source, Audio, Volume, Mute, Microphone, MicVolume, MicMute }
    impl Kind {
        pub fn is_volume(self) -> bool { matches!(self, Self::Volume | Self::MicVolume) }
        pub fn is_input(self) -> bool { matches!(self, Self::Microphone | Self::MicVolume | Self::MicMute) }
    }
    #[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
    pub struct Control { #[serde(default)] pub id: String, pub kind: Kind, #[serde(default)] pub target: String, #[serde(default)] pub label: String }
    #[derive(Clone, Debug, Default, PartialEq, Serialize)]
    pub struct Item {
        pub id: String, pub name: String, pub target: String, pub kind: String, pub args: Option<String>, pub cwd: Option<String>, pub icon_source: Option<String>,
        pub icon: Option<String>, pub icon_empty: Option<String>, pub icon_full: Option<String>, pub group: Option<String>, pub catalog: bool,
    }
    pub fn wide(text: impl AsRef<std::ffi::OsStr>) -> Vec<u16> {
        use std::os::windows::ffi::OsStrExt;
        text.as_ref().encode_wide().chain(Some(0)).collect()
    }
}

use model::{wide, Control, Item};
use serde_json::{json, Value};
use std::{path::Path, ptr::{null, null_mut}, time::Duration};
use windows_sys::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};

/// Volume, sound devices, microphones, monitors, HDR and monitor inputs, all on one COM thread.
pub struct Controls(backend::Worker);

impl Controls {
    pub fn new(dir: &Path) -> Result<Self, String> { Ok(Self(backend::Worker::new(dir)?)) }

    pub fn read(&self, sources: bool) -> Result<Value, String> {
        while self.0.rx.try_recv().is_ok() {}
        self.0.read_with_sources(sources);
        let first = self.answer()?;
        // The inputs of the monitors arrive in a second answer, and only when there are any.
        let last = if sources { self.0.rx.recv_timeout(Duration::from_millis(1500)).unwrap_or(first) } else { first };
        Ok(show(&last))
    }

    /// `{kind, target, label}` and a value: 0..100 for volumes, 0 or 1 for switches, the input code for `source`.
    pub fn set(&self, control: Value, value: f32) -> Result<Value, String> {
        let control: Control = serde_json::from_value(control).map_err(|_| "Không có nút điều khiển này.".to_string())?;
        while self.0.rx.try_recv().is_ok() {}
        self.0.command(backend::Command { control, value });
        let s = self.answer()?;
        match s.errors.first() { Some(e) => Err(e.clone()), None => Ok(show(&s)) }
    }

    fn answer(&self) -> Result<backend::Snapshot, String> { self.0.rx.recv_timeout(Duration::from_secs(8)).map_err(|_| "Windows chưa trả lời, hãy thử lại.".into()) }
}

fn show(s: &backend::Snapshot) -> Value {
    let dev = |l: &[backend::Device]| l.iter().map(|d| json!({"id": d.id, "name": d.name, "on": d.selected})).collect::<Vec<_>>();
    json!({
        "volume": s.volume, "muted": s.muted, "outputs": dev(&s.outputs), "mic": s.mic_volume, "micMuted": s.mic_muted, "inputs": dev(&s.inputs),
        "displays": s.displays.iter().map(|d| json!({"id": d.id, "name": d.name, "on": d.enabled, "primary": d.primary, "hdr": d.hdr_supported.then_some(d.hdr_enabled), "sources": s.sources.get(&d.id).map(|l| dev(l)).unwrap_or_default()})).collect::<Vec<_>>(),
    })
}

/// Everything in the Start menu, by name.
pub fn apps() -> Value {
    // One program can stand twice in the Start menu; a list keyed by target must not.
    let mut seen = std::collections::HashSet::new();
    catalog::scan().into_iter().filter(|i| seen.insert(i.target.to_lowercase())).map(|i| json!({"name": i.name, "target": if i.kind == "aumid" { format!("shell:AppsFolder\\{}", i.target) } else { i.target }})).collect()
}

pub fn icon_png(target: &str) -> Option<Vec<u8>> { allowed(target).ok()?; unsafe { icon::png(target) } }

/// Local files and folders, or places of the shell itself. Never a network path or a command line.
fn allowed(target: &str) -> Result<(), String> {
    let shell = target.strip_prefix("shell:").is_some_and(|t| !t.is_empty() && t.len() < 400 && !t.contains(['"', '\n']));
    let b = target.as_bytes();
    let local = b.len() > 2 && b[0].is_ascii_alphabetic() && b[1] == b':' && matches!(b[2], b'\\' | b'/') && !target.contains(['"', '\n']) && Path::new(target).exists();
    if shell || local { Ok(()) } else { Err("Không thấy ứng dụng hay tệp này trên máy nữa.".into()) }
}

/// What the dock's menu can do with one of its items. Deleting goes to the Recycle Bin.
pub fn act(target: &str, what: &str) -> Result<(), String> {
    allowed(target)?;
    let item = Item { target: target.into(), kind: if target.starts_with("shell:") { "shell" } else { "file" }.into(), ..Default::default() };
    let failed = |ok: bool| if ok { Ok(()) } else { Err("Windows không làm được việc này.".to_string()) };
    unsafe {
        match what {
            "open" => failed(ShellExecuteW(null_mut(), wide("open").as_ptr(), wide(target).as_ptr(), null(), Path::new(target).parent().filter(|p| p.is_dir()).map(wide).as_ref().map_or(null(), |w| w.as_ptr()), SW_SHOWNORMAL) as isize > 32),
            "reveal" => failed(shell_ops::reveal_item_location(null_mut(), target).is_ok()),
            "properties" => failed(shell_ops::open_item_properties(null_mut(), &item).is_ok()),
            "copy" | "cut" if shell_ops::is_local_file_item(&item) => failed(shell_ops::copy_paths_to_clipboard(null_mut(), &[target.into()], if what == "cut" { shell_ops::ClipboardMode::Cut } else { shell_ops::ClipboardMode::Copy })),
            "delete" if shell_ops::is_local_file_item(&item) => shell_ops::delete_paths_via_shell(null_mut(), &[target.into()], false).map(|_| ()).map_err(|_| "Windows không xoá được tệp này.".into()),
            _ => Err("Không làm được việc này với mục này.".into()),
        }
    }
}

pub fn bin_full() -> bool { unsafe { shell_ops::query_recycle_bin_full() }.unwrap_or(false) }
