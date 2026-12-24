//! What typing into our Start menu finds: apps, pages of Windows Settings, files in the usual folders, sums, the web.
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

/// Page, name, other words people type.
const SETTINGS: &[(&str, &str, &str)] = &[
    ("ms-settings:", "Cài đặt Windows", "settings cai dat"),
    ("ms-settings:display", "Màn hình", "display do phan giai do sang resolution brightness"),
    ("ms-settings:nightlight", "Ánh sáng đêm", "night light anh sang xanh"),
    ("ms-settings:sound", "Âm thanh", "sound loa micro volume am luong"),
    ("ms-settings:apps-volume", "Âm lượng từng ứng dụng", "volume mixer am luong"),
    ("ms-settings:notifications", "Thông báo", "notifications"),
    ("ms-settings:quiethours", "Tập trung, không làm phiền", "focus assist do not disturb"),
    ("ms-settings:powersleep", "Nguồn và ngủ", "power sleep pin"),
    ("ms-settings:storagesense", "Bộ nhớ, dung lượng ổ đĩa", "storage o dia"),
    ("ms-settings:multitasking", "Đa nhiệm", "multitasking snap"),
    ("ms-settings:clipboard", "Bộ nhớ tạm", "clipboard sao chep"),
    ("ms-settings:about", "Thông tin máy", "about cau hinh system"),
    ("ms-settings:bluetooth", "Bluetooth và thiết bị", "bluetooth tai nghe"),
    ("ms-settings:printers", "Máy in", "printer scanner"),
    ("ms-settings:mousetouchpad", "Chuột", "mouse con tro"),
    ("ms-settings:typing", "Gõ phím", "typing keyboard ban phim"),
    ("ms-settings:usb", "USB", "usb"),
    ("ms-settings:network-status", "Mạng", "network internet"),
    ("ms-settings:network-wifi", "Wi-Fi", "wifi mang"),
    ("ms-settings:network-ethernet", "Mạng dây", "ethernet lan"),
    ("ms-settings:network-vpn", "VPN", "vpn"),
    ("ms-settings:network-proxy", "Proxy", "proxy"),
    ("ms-settings:personalization-background", "Hình nền", "background wallpaper"),
    ("ms-settings:colors", "Màu sắc", "colors dark mode che do toi"),
    ("ms-settings:lockscreen", "Màn hình khoá", "lock screen"),
    ("ms-settings:themes", "Chủ đề", "themes"),
    ("ms-settings:fonts", "Phông chữ", "fonts font chu"),
    ("ms-settings:taskbar", "Taskbar của Windows", "taskbar thanh tac vu"),
    ("ms-settings:appsfeatures", "Ứng dụng đã cài, gỡ cài đặt", "apps features uninstall go ung dung xoa"),
    ("ms-settings:defaultapps", "Ứng dụng mặc định", "default apps trinh duyet"),
    ("ms-settings:startupapps", "Ứng dụng mở cùng Windows", "startup khoi dong"),
    ("ms-settings:yourinfo", "Tài khoản của bạn", "account tai khoan"),
    ("ms-settings:signinoptions", "Cách đăng nhập", "sign in password pin mat khau"),
    ("ms-settings:dateandtime", "Ngày và giờ", "date time mui gio"),
    ("ms-settings:regionlanguage", "Ngôn ngữ và vùng", "language region tieng viet"),
    ("ms-settings:gaming-gamebar", "Game Bar", "xbox game bar quay man hinh"),
    ("ms-settings:gaming-gamemode", "Chế độ chơi game", "game mode"),
    ("ms-settings:easeofaccess-display", "Dễ nhìn, dễ đọc", "accessibility tro nang"),
    ("ms-settings:privacy", "Quyền riêng tư", "privacy"),
    ("ms-settings:privacy-webcam", "Quyền dùng máy ảnh", "camera webcam"),
    ("ms-settings:privacy-microphone", "Quyền dùng micro", "microphone"),
    ("ms-settings:windowsupdate", "Cập nhật Windows", "windows update"),
    ("ms-settings:windowsdefender", "Bảo mật Windows", "security defender virus"),
    ("ms-settings:troubleshoot", "Khắc phục sự cố", "troubleshoot sua loi"),
    ("ms-settings:recovery", "Khôi phục máy", "recovery reset"),
];

/// Only pages from the list above may be opened.
pub fn is_setting(uri: &str) -> bool {
    SETTINGS.iter().any(|s| s.0 == uri)
}

/// Lower case without Vietnamese marks.
pub fn fold(s: &str) -> String {
    s.to_lowercase()
        .chars()
        .filter(|c| !('\u{300}'..='\u{36f}').contains(c))
        .map(|c| match c {
            'á' | 'à' | 'ả' | 'ã' | 'ạ' | 'â' | 'ấ' | 'ầ' | 'ẩ' | 'ẫ' | 'ậ' | 'ă' | 'ắ' | 'ằ' | 'ẳ' | 'ẵ' | 'ặ' => 'a',
            'é' | 'è' | 'ẻ' | 'ẽ' | 'ẹ' | 'ê' | 'ế' | 'ề' | 'ể' | 'ễ' | 'ệ' => 'e',
            'í' | 'ì' | 'ỉ' | 'ĩ' | 'ị' => 'i',
            'ó' | 'ò' | 'ỏ' | 'õ' | 'ọ' | 'ô' | 'ố' | 'ồ' | 'ổ' | 'ỗ' | 'ộ' | 'ơ' | 'ớ' | 'ờ' | 'ở' | 'ỡ' | 'ợ' => 'o',
            'ú' | 'ù' | 'ủ' | 'ũ' | 'ụ' | 'ư' | 'ứ' | 'ừ' | 'ử' | 'ữ' | 'ự' => 'u',
            'ý' | 'ỳ' | 'ỷ' | 'ỹ' | 'ỵ' => 'y',
            'đ' => 'd',
            c => c,
        })
        .collect()
}

/// How well a folded name answers a folded query; 0 = not at all.
fn score(name: &str, q: &str) -> i32 {
    let words = || name.split(|c: char| !c.is_alphanumeric()).filter(|w| !w.is_empty());
    if name == q {
        1000
    } else if name.starts_with(q) {
        // The shorter of two is meant more often.
        800 - name.len().min(100) as i32
    } else if words().any(|w| w.starts_with(q)) {
        600 - name.len().min(100) as i32
    } else if q.len() > 1 && words().filter_map(|w| w.chars().next()).collect::<String>().starts_with(q) {
        500
    } else if q.len() > 1 && name.contains(q) {
        400 - name.len().min(100) as i32
    } else if q.contains(' ') && q.split_whitespace().all(|p| name.contains(p)) {
        200
    } else {
        0
    }
}

/// `+ - * / % ^ ( )` and decimals; `None` for anything that is not a sum.
pub fn sum(text: &str) -> Option<f64> {
    struct P<'a>(&'a [u8], u32);
    impl P<'_> {
        fn eat(&mut self, c: u8) -> bool {
            let hit = self.0.first() == Some(&c);
            if hit { self.0 = &self.0[1..] }
            hit
        }
        fn add(&mut self) -> Option<f64> {
            let mut v = self.mul()?;
            loop {
                if self.eat(b'+') { v += self.mul()? } else if self.eat(b'-') { v -= self.mul()? } else { return Some(v) }
            }
        }
        fn mul(&mut self) -> Option<f64> {
            let mut v = self.pow()?;
            loop {
                if self.eat(b'*') { v *= self.pow()? } else if self.eat(b'/') { v /= self.pow()? } else if self.eat(b'%') { v %= self.pow()? } else { return Some(v) }
            }
        }
        fn pow(&mut self) -> Option<f64> {
            if self.eat(b'-') { return Some(-self.pow()?) }
            let v = self.one()?;
            if self.eat(b'^') { Some(v.powf(self.pow()?)) } else { Some(v) }
        }
        fn one(&mut self) -> Option<f64> {
            self.1 += 1;
            if self.1 > 200 { return None }
            if self.eat(b'(') { let v = self.add()?; return self.eat(b')').then_some(v) }
            let n = self.0.iter().take_while(|c| c.is_ascii_digit() || **c == b'.').count();
            let v = std::str::from_utf8(&self.0[..n]).ok()?.parse().ok()?;
            self.0 = &self.0[n..];
            Some(v)
        }
    }
    let t: String = text.chars().filter(|c| !c.is_whitespace()).map(|c| match c { ',' => '.', '×' | 'x' => '*', '÷' | ':' => '/', c => c }).collect();
    if t.len() > 200 || !t.bytes().any(|c| b"+-*/%^".contains(&c)) || !t.bytes().any(|c| c.is_ascii_digit()) { return None }
    let mut p = P(t.as_bytes(), 0);
    p.add().filter(|v| p.0.is_empty() && v.is_finite())
}

fn number(v: f64) -> String {
    let s = format!("{:.8}", v);
    let s = s.trim_end_matches('0').trim_end_matches('.');
    if s == "-0" { "0".into() } else { s.replace('.', ",") }
}

/// Files below a few folders, remembered for a minute.
#[derive(Default)]
pub struct Files(Vec<(String, PathBuf, bool)>, Option<Instant>);

impl Files {
    pub fn refresh(&mut self, roots: &[PathBuf]) {
        if self.1.is_some_and(|t| t.elapsed() < Duration::from_secs(60)) { return }
        self.0.clear();
        let begin = Instant::now();
        let mut todo: std::collections::VecDeque<(PathBuf, u8)> = roots.iter().map(|r| (r.clone(), 0)).collect();
        while let Some((dir, deep)) = todo.pop_front() {
            for e in std::fs::read_dir(&dir).into_iter().flatten().flatten() {
                let (Ok(kind), Some(name)) = (e.file_type(), e.file_name().to_str().map(String::from)) else { continue };
                // Links may lead in circles, and nobody looks for what is hidden.
                if kind.is_symlink() || name.starts_with(['.', '~', '$']) || matches!(name.as_str(), "node_modules" | "target" | "desktop.ini") { continue }
                if kind.is_dir() && deep < 4 { todo.push_back((e.path(), deep + 1)) }
                self.0.push((fold(&name), e.path(), kind.is_dir()));
            }
            if self.0.len() > 30_000 || begin.elapsed() > Duration::from_secs(3) { break }
        }
        self.1 = Some(Instant::now());
    }
}

fn file_name(p: &Path) -> String { p.file_name().unwrap_or_default().to_string_lossy().into_owned() }

/// `apps` as `[{name, target}]`. Best first: `{kind, name, target, note}`.
pub fn find(q: &str, apps: &Value, files: &Files) -> Vec<Value> {
    let q = q.trim();
    let f = fold(q);
    if f.is_empty() { return vec![] }
    let mut out = Vec::new();
    if let Some(v) = sum(q) {
        out.push(json!({"kind": "sum", "name": number(v), "target": number(v), "note": "Bấm để sao chép kết quả"}));
    }
    let best = |mut v: Vec<(i32, Value)>, n: usize| { v.sort_by_key(|x| -x.0); v.into_iter().take(n).map(|x| x.1).collect::<Vec<_>>() };
    out.extend(best(apps.as_array().into_iter().flatten().filter_map(|a| {
        let s = score(&fold(a["name"].as_str()?), &f);
        (s > 0).then(|| (s, json!({"kind": "app", "name": a["name"], "target": a["target"], "note": "Ứng dụng"})))
    }).collect(), 8));
    out.extend(best(SETTINGS.iter().filter_map(|(uri, name, more)| {
        let s = score(&fold(name), &f).max(if f.len() > 1 && score(more, &f) > 0 { 300 } else { 0 });
        (s > 0).then(|| (s, json!({"kind": "setting", "name": name, "target": uri, "note": "Cài đặt Windows"})))
    }).collect(), 4));
    if f.len() > 1 {
        out.extend(best(files.0.iter().filter_map(|(name, path, dir)| {
            let s = score(name, &f);
            (s > 0).then(|| (s, json!({"kind": if *dir { "folder" } else { "file" }, "name": file_name(path), "target": path.to_string_lossy(), "note": path.parent().map(file_name).unwrap_or_default()})))
        }).collect(), 8));
    }
    out.push(json!({"kind": "web", "name": q, "target": q, "note": "Tìm trên web"}));
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums() {
        for (t, v) in [("2+3*4", 14.0), ("(1,5 + 0.5) x 2^3", 16.0), ("-3 - -4", 1.0), ("10:4", 2.5), ("7 % 4", 3.0)] {
            assert_eq!(sum(t), Some(v), "{t}");
        }
        for t in ["", "12", "discord", "1/0", "2+", "((((", "a+1", "1..2+3"] {
            assert_eq!(sum(t), None, "{t}");
        }
        assert_eq!(sum(&"(".repeat(190)), None);
        assert_eq!((number(2.5), number(-0.0), number(1e6)), ("2,5".into(), "0".into(), "1000000".into()));
    }

    #[test]
    fn the_obvious_answer_comes_first() {
        let apps = json!([{"name": "Discord PTB", "target": "a"}, {"name": "Discord", "target": "b"}, {"name": "Adobe Premiere Pro 2027", "target": "c"}, {"name": "Cốc Cốc", "target": "d"}]);
        let dir = std::env::temp_dir().join(format!("mm-find-{}", std::process::id()));
        std::fs::create_dir_all(dir.join("Bài tập/toán")).unwrap();
        std::fs::write(dir.join("Bài tập/toán/đề cương.docx"), b"").unwrap();
        let mut files = Files::default();
        files.refresh(&[dir.clone()]);
        let first = |q: &str| find(q, &apps, &files)[0].clone();
        assert_eq!(first("d")["target"], "b");
        assert_eq!(first("coc coc")["target"], "d");
        assert_eq!(first("app")["target"], "c");
        assert_eq!(first("de cuong")["kind"], "file");
        assert_eq!(first("bluetooth")["target"], "ms-settings:bluetooth");
        assert_eq!(first("hinh nen")["target"], "ms-settings:personalization-background");
        assert_eq!(first("6*7")["name"], "42");
        assert_eq!(find("zzzz", &apps, &files).last().unwrap()["kind"], "web");
        std::fs::remove_dir_all(dir).unwrap();
    }
}
