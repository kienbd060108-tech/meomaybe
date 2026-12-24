//! Our own Start menu: a see-through window by the taskbar, shown when the guard says that the Windows key was pressed.
use crate::os;
use mm_core::find;
use parking_lot::Mutex;
use serde_json::{json, Value};
use std::{path::PathBuf, sync::atomic::{AtomicBool, Ordering::Relaxed}, time::{Duration, Instant}};

/// The apps change rarely and take a moment to list.
static APPS: Mutex<Option<(Value, Instant)>> = Mutex::new(None);
static FILES: Mutex<Option<find::Files>> = Mutex::new(None);
static WALKING: AtomicBool = AtomicBool::new(false);

fn list() -> Value {
    let v = os::dock_apps();
    *APPS.lock() = Some((v.clone(), Instant::now()));
    v
}

pub fn apps() -> Value {
    let known = APPS.lock().clone();
    match known {
        Some((v, at)) => {
            // Shown at once; the next opening knows what was installed meanwhile.
            if at.elapsed() > Duration::from_secs(120) { std::thread::spawn(list); }
            v
        }
        None => list(),
    }
}

fn folders() -> Vec<(&'static str, PathBuf)> {
    let home = os::known("USERPROFILE");
    [("Desktop", "Desktop"), ("Tài liệu", "Documents"), ("Tải xuống", "Downloads"), ("Ảnh", "Pictures"), ("Nhạc", "Music"), ("Video", "Videos")]
        .map(|(n, d)| (n, home.join(d))).into_iter().filter(|f| f.1.is_dir()).collect()
}

pub fn data() -> Value {
    walk();
    json!({"apps": apps(), "user": std::env::var("USERNAME").unwrap_or_default(),
        "folders": folders().into_iter().map(|(n, p)| json!({"name": n, "target": p.to_string_lossy()})).collect::<Vec<_>>()})
}

/// Reads the folders in the background, so the first letter typed never waits for a disk.
fn walk() {
    if WALKING.swap(true, Relaxed) { return }
    std::thread::spawn(|| {
        let mut f = FILES.lock().take().unwrap_or_default();
        f.refresh(&folders().into_iter().map(|f| f.1).collect::<Vec<_>>());
        *FILES.lock() = Some(f);
        WALKING.store(false, Relaxed);
    });
}

pub fn search(q: &str) -> Value {
    let files = FILES.lock();
    json!(find::find(&q.chars().take(200).collect::<String>(), &apps(), files.as_ref().unwrap_or(&find::Files::default())))
}

pub fn run(kind: &str, target: &str) -> Result<(), String> {
    match kind {
        "setting" if find::is_setting(target) => os::open_uri(target),
        "web" => os::open_uri(&format!("https://www.google.com/search?q={}", target.bytes().map(|b| if b.is_ascii_alphanumeric() { (b as char).to_string() } else { format!("%{b:02X}") }).collect::<String>())),
        "app" | "file" | "folder" => os::dock_do(target, "open"),
        "reveal" => os::dock_do(target, "reveal"),
        "power" => os::power(target),
        _ => Err("Không mở được mục này.".into()),
    }
}

/// Where the window goes: next to the button, on the screen of the taskbar. All in pixels: `(x, y, w, h)`.
pub fn spot(v: &Value, want: (f64, f64)) -> (i32, i32, u32, u32) {
    let four = |v: &Value| -> Option<[i32; 4]> { let a = v.as_array()?; Some([0, 1, 2, 3].map(|i| a.get(i).and_then(Value::as_i64).unwrap_or(0) as i32)) };
    let m = four(&v["monitor"]).unwrap_or_else(|| os::screens().first().map_or([0, 0, 1920, 1080], |s| [s.x, s.y, s.x + s.w, s.y + s.h]));
    let bar = four(&v["bar"]).unwrap_or([m[0], m[3] - 40, m[2], m[3]]);
    let k = v["dpi"].as_f64().unwrap_or(96.0) / 96.0;
    let edge = v["edge"].as_str().unwrap_or("bottom");
    let upright = edge == "left" || edge == "right";
    let thick = if upright { bar[2] - bar[0] } else { bar[3] - bar[1] };
    let (mw, mh) = (m[2] - m[0], m[3] - m[1]);
    let w = ((want.0 * k) as i32).min(if upright { mw - thick } else { mw });
    let h = ((want.1 * k) as i32).min(if upright { mh } else { mh - thick });
    let button = four(&v["button"]);
    // On a bar that hugs its icons the menu stands over the middle of the piece the button is on.
    let island = v["islands"].as_array().into_iter().flatten().filter_map(four).find(|i| button.is_some_and(|b| b[0] >= i[0] - 4 && b[2] <= i[2] + 4 && b[1] >= i[1] - 8 && b[3] <= i[3] + 8));
    let near = |a: usize, size: i32| match (island, button) {
        (Some(i), Some(b)) if i[a + 2] - i[a] < size * 2 && b[a] > m[a] + 80 => (i[a] + i[a + 2] - size) / 2,
        (_, Some(b)) if b[a] > m[a] + 80 => (b[a] + b[a + 2] - size) / 2,
        (_, Some(b)) => b[a],
        _ => m[a],
    };
    let (x, y) = match edge {
        "top" => (near(0, w), bar[3]),
        "left" => (bar[2], near(1, h)),
        "right" => (bar[0] - w, near(1, h)),
        _ => (near(0, w), bar[1] - h),
    };
    (x.clamp(m[0], (m[2] - w).max(m[0])), y.clamp(m[1], (m[3] - h).max(m[1])), w.max(1) as u32, h.max(1) as u32)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn it_opens_by_the_button_and_stays_on_the_screen() {
        let m = json!([0, 0, 1920, 1080]);
        // A classic bar: the corner.
        assert_eq!(spot(&json!({"monitor": m, "bar": [0, 1040, 1920, 1080], "edge": "bottom", "dpi": 96, "button": [0, 1040, 48, 1080], "islands": [[0, 1040, 1920, 1080]]}), (700.0, 760.0)), (0, 280, 700, 760));
        // A short bar in the middle: over its centre.
        assert_eq!(spot(&json!({"monitor": m, "bar": [0, 1040, 1920, 1080], "edge": "bottom", "dpi": 96, "button": [670, 1040, 718, 1080], "islands": [[660, 1042, 1260, 1078]]}), (700.0, 760.0)), (610, 280, 700, 760));
        assert_eq!(spot(&json!({"monitor": m, "bar": [0, 0, 1920, 40], "edge": "top", "dpi": 96, "button": [0, 0, 48, 40]}), (700.0, 760.0)), (0, 40, 700, 760));
        assert_eq!(spot(&json!({"monitor": m, "bar": [1860, 0, 1920, 1080], "edge": "right", "dpi": 144, "button": [1860, 0, 1920, 48]}), (700.0, 760.0)), (810, 0, 1050, 1080));
        // Nothing known at all.
        assert_eq!(spot(&Value::Null, (700.0, 760.0)).2, 700);
    }
    #[test]
    fn only_listed_things_open() {
        assert!(run("setting", "ms-settings:evil").is_err() && run("exec", "cmd").is_err());
    }
}
