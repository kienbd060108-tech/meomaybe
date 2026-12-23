//! What the taskbar looked like before meomaybe touched it. Written to disk before the first change.
use super::plan::Rect;
use serde::{Deserialize, Serialize};
use std::io::Write;
use std::path::{Path, PathBuf};

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Win {
    pub hwnd: u64,
    pub parent: u64,
    pub class: String,
    /// Relative to the bar's top left corner; the bar itself is in screen pixels.
    pub rect: Rect,
    pub visible: bool,
    pub style: u32,
    pub ex_style: u32,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Tray {
    pub hwnd: u64,
    /// The bar first, then its descendants from top to bottom.
    pub windows: Vec<Win>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct RegValue {
    pub key: String,
    pub name: String,
    /// `None` = the value did not exist.
    pub value: Option<u32>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Journal {
    /// Process of the taskbars below. Window handles mean nothing in another one.
    pub explorer: u32,
    pub tray: Tray,
    pub secondary: Vec<Tray>,
    /// Original thickness, set once the number of rows was changed.
    pub thickness: Option<i32>,
    /// Original edge byte, set once the bar was moved to another edge.
    pub edge: Option<u8>,
    pub registry: Vec<RegValue>,
    /// Start menu window and its place before the first move.
    pub start: Option<(u64, Rect)>,
}

impl Journal {
    /// First original wins: a second change must not record our own value.
    pub fn remember(&mut self, key: &str, name: &str, value: Option<u32>) {
        if !self.registry.iter().any(|r| r.key == key && r.name == name) {
            self.registry.push(RegValue { key: key.into(), name: name.into(), value });
        }
    }

    pub fn load(path: &Path) -> Option<Journal> {
        serde_json::from_slice(&std::fs::read(path).ok()?).ok()
    }

    pub fn save(&self, path: &Path) -> Result<(), String> {
        let tmp = path.with_extension("tmp");
        path.parent()
            .map_or(Ok(()), std::fs::create_dir_all)
            .and_then(|()| std::fs::File::create(&tmp))
            // On disk before the rename: a power cut must not leave an empty record of the original taskbar.
            .and_then(|mut f| f.write_all(&serde_json::to_vec_pretty(self).unwrap_or_default()).and_then(|()| f.sync_all()))
            .and_then(|()| std::fs::rename(&tmp, path))
            .map_err(|e| format!("Chưa ghi được bản lưu trạng thái taskbar gốc nên meomaybe không đụng vào taskbar ({e})."))
    }
}

/// `%LOCALAPPDATA%\meomaybe7`
pub fn cache_dir() -> PathBuf {
    std::env::var_os("LOCALAPPDATA").map_or_else(std::env::temp_dir, PathBuf::from).join("meomaybe7")
}

pub fn journal_path() -> PathBuf {
    cache_dir().join("taskbar.json")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn survives_disk_and_keeps_the_first_original() {
        let dir = std::env::temp_dir().join(format!("mm-journal-{}", std::process::id()));
        let path = dir.join("taskbar.json");
        let mut j = Journal { explorer: 42, thickness: Some(40), ..Default::default() };
        j.tray.windows.push(Win { hwnd: 0x1234, class: "Start".into(), rect: Rect::new(0, 0, 48, 40), visible: true, ..Default::default() });
        j.remember("K", "TaskbarSmallIcons", None);
        j.remember("K", "TaskbarSmallIcons", Some(1));
        j.save(&path).unwrap();
        assert_eq!(Journal::load(&path), Some(j.clone()));
        assert_eq!(j.registry, vec![RegValue { key: "K".into(), name: "TaskbarSmallIcons".into(), value: None }]);
        std::fs::write(&path, b"{ half").unwrap();
        assert_eq!(Journal::load(&path), None);
        std::fs::remove_dir_all(dir).unwrap();
    }
}
