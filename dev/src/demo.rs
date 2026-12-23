//! Made-up feeds behind `--demo`, so pages can be photographed. Every payload that a person could mistake for
//! real says it is a demo. Never compiled into the product.
use serde_json::{json, Value};
use std::time::{SystemTime, UNIX_EPOCH};

pub const TRACK_MS: u64 = 64_000;

/// Lines written for this demo; not from any song.
const LINES: [(u32, &str); 12] = [
    (2000, "Đèn bàn vẫn thức cùng tôi"),
    (7000, "Trang vở mở ra một khoảng trời"),
    (12000, "Mèo nằm im bên cửa sổ"),
    (17000, "Nghe mưa đếm chậm từng giọt rơi"),
    (23000, "Ly trà nguội từ lúc nào"),
    (28000, "Phố ngoài kia đã ngủ say"),
    (33000, "Còn một đoạn chưa viết xong"),
    (38000, "Thôi để mai rồi tính tiếp"),
    (44000, "Meo một tiếng, tôi quay sang"),
    (49000, "Hai con mắt tròn như trăng"),
    (54000, "Tắt đèn đi, ngủ thôi nào"),
    (59000, "Ngày mai trời sẽ trong"),
];

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

pub fn media(started: u64) -> Value {
    let pos = (now_ms() - started) % TRACK_MS;
    json!({"demo": true, "active": true, "app": "Spotify (demo)", "title": "Đèn phòng tối", "artist": "Mèo Giấy (demo)",
        "album": "Bản thử", "cover": "/data/wallpapers/thumbs/japanese-lofi/style-japanese-lofi-03.jpg",
        "durationMs": TRACK_MS, "positionMs": pos, "at": now_ms(), "playing": true})
}

/// What the network would answer. The core's own weather and lyrics paths run on these.
pub fn fetch(url: &str) -> Result<Vec<u8>, String> {
    if url.starts_with("https://api.open-meteo.com") {
        let day = now_ms() / 86_400_000;
        let date = |i: u64| mm_core::lunar::iso_date(day + i);
        let hours: Vec<String> = (0..48).map(|h| format!("{}T{:02}:00", date(h / 24), h % 24)).collect();
        let body = json!({
            "utc_offset_seconds": 25200,
            "current": {"time": format!("{}T00:00", date(0)), "temperature_2m": 21.4, "apparent_temperature": 22.0,
                "relative_humidity_2m": 74, "wind_speed_10m": 6.5, "weather_code": 2, "is_day": 1},
            "hourly": {"time": hours, "temperature_2m": (0..48).map(|h| 19 + (h % 24) / 4).collect::<Vec<u64>>(),
                "weather_code": (0..48).map(|h| [1, 2, 3, 61][h / 6 % 4]).collect::<Vec<usize>>()},
            "daily": {"time": (0..7).map(date).collect::<Vec<_>>(), "weather_code": [2, 3, 61, 80, 1, 0, 45],
                "temperature_2m_max": [24, 23, 21, 22, 25, 26, 24], "temperature_2m_min": [18, 19, 18, 17, 18, 19, 18],
                "sunrise": [format!("{}T06:31", date(0))], "sunset": [format!("{}T17:21", date(0))]},
        });
        Ok(body.to_string().into_bytes())
    } else if url.starts_with("https://lrclib.net/") {
        let lrc: String = LINES.iter().map(|(t, s)| format!("[{:02}:{:02}.00]{s}\n", t / 60_000, t / 1000 % 60)).collect();
        let plain: Vec<&str> = LINES.iter().map(|l| l.1).collect();
        Ok(json!({"syncedLyrics": lrc, "plainLyrics": plain.join("\n")}).to_string().into_bytes())
    } else {
        Err("Chế độ demo không ra mạng.".into())
    }
}

fn wave(t: f64, speed: f64, phase: f64) -> f64 {
    (t * speed + phase).sin() * 0.5 + 0.5
}

pub fn stats() -> Value {
    let t = now_ms() as f64 / 1000.0;
    let cpu = 12.0 + 30.0 * wave(t, 0.21, 0.0) * wave(t, 0.63, 2.0);
    json!({"demo": true, "cpu": cpu.round(), "ram": 58, "ramUsed": 9_400_000_000u64, "ramTotal": 16_000_000_000u64,
        "gpu": (8.0 + 40.0 * wave(t, 0.13, 1.0)).round(), "down": (900_000.0 * wave(t, 0.4, 3.0)) as u64,
        "up": (90_000.0 * wave(t, 0.3, 4.0)) as u64,
        "disks": [{"name": "C:", "used": 182_000_000_000u64, "total": 256_000_000_000u64}, {"name": "D:", "used": 410_000_000_000u64, "total": 1_000_000_000_000u64}],
        "battery": {"pct": 76, "charging": false}, "uptime": 13_560, "cpuTemp": null})
}

pub fn audio() -> Value {
    let t = now_ms() as f64 / 1000.0;
    let beat = (1.0 - (t * 1.6).fract()).powi(3);
    let bins: Vec<f64> = (0..48)
        .map(|i| {
            let x = f64::from(i) / 47.0;
            let v = (0.15 + 0.6 * wave(t, 3.1, x * 9.0) * wave(t, 1.3, x * 23.0)) * (1.0 - 0.55 * x) + if i < 8 { 0.35 * beat } else { 0.0 };
            (v.min(1.0) * 1000.0).round() / 1000.0
        })
        .collect();
    json!({"demo": true, "bins": bins, "level": 0.35 + 0.3 * beat, "bass": beat})
}

pub fn peripherals() -> Value {
    json!({"demo": true, "mouse": ["Chuột mẫu (demo)"], "keyboard": ["Bàn phím mẫu (demo)"]})
}
