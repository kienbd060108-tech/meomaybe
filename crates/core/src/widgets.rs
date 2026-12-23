//! The 30 widget kinds: Vietnamese names and the props each one reads.
use crate::model::Widget;
use serde_json::{json, Value};
use std::collections::BTreeMap;

pub const KINDS: [(&str, &str); 30] = [
    ("clock", "Đồng hồ"),
    ("worldclock", "Giờ thế giới"),
    ("date", "Ngày tháng"),
    ("month", "Lịch tháng"),
    ("lunar", "Lịch âm"),
    ("countdown", "Đếm ngược"),
    ("year", "Tiến độ năm"),
    ("media", "Đang phát"),
    ("vinyl", "Đĩa than"),
    ("lyrics", "Lời bài hát"),
    ("visualizer", "Sóng nhạc"),
    ("weather", "Thời tiết"),
    ("forecast", "Dự báo"),
    ("system", "Máy tính"),
    ("network", "Mạng"),
    ("disks", "Ổ đĩa"),
    ("battery", "Pin"),
    ("peripherals", "Chuột và bàn phím"),
    ("text", "Chữ tự do"),
    ("image", "Ảnh"),
    ("note", "Ghi chú"),
    ("todo", "Việc cần làm"),
    ("habit", "Thói quen"),
    ("pomodoro", "Pomodoro"),
    ("quote", "Câu nói"),
    ("compass", "La bàn"),
    ("status", "Trạng thái"),
    ("dock", "Dock ứng dụng"),
    ("controls", "Bảng điều khiển"),
    ("coverflow", "Bìa xếp lớp"),
];

fn prop(kind: &str, label: &str, default: Value) -> Value {
    json!({"type": kind, "label": label, "default": default})
}

/// Names and shapes are the ones the faces read (`ui/src/faces/kinds.ts`).
fn props(kind: &str) -> Value {
    let text = |label: &str, v: &str| prop("text", label, json!(v));
    let number = |label: &str, v: u32| prop("number", label, json!(v));
    match kind {
        "worldclock" => json!({"zones": prop("zones", "Thành phố", json!([{"city": "Tokyo", "tz": "Asia/Tokyo"}, {"city": "Paris", "tz": "Europe/Paris"}]))}),
        "countdown" => json!({"name": text("Đếm tới", "Tết Nguyên đán"), "target": prop("date", "Ngày", json!("2027-02-06"))}),
        "text" => json!({"text": prop("long", "Chữ", json!("Chữ của bạn"))}),
        "image" => json!({"src": prop("image", "Ảnh", json!("")), "caption": text("Chú thích", ""), "size": number("Cỡ ảnh", 320)}),
        "note" => json!({"text": prop("long", "Nội dung", json!("Ghi gì đó"))}),
        "todo" => json!({"items": prop("todos", "Các việc", json!([]))}),
        "habit" => json!({"name": text("Tên thói quen", "Đọc sách"), "days": prop("days", "Ngày đã làm", json!([]))}),
        "pomodoro" => json!({"work": number("Phút tập trung", 25), "rest": number("Phút nghỉ", 5)}),
        "quote" => json!({"text": prop("long", "Câu", json!("Đi chậm cũng được, miễn là đừng dừng lại.")), "by": text("Của ai", "Khổng Tử")}),
        "dock" => json!({"items": prop("dock", "Ứng dụng", json!([])), "size": number("Cỡ icon", 56)}),
        "controls" => json!({"parts": prop("parts", "Hiện những gì", json!(["sound", "mic", "displays"]))}),
        "status" => json!({"text": text("Đang làm gì", "Đang học bài")}),
        _ => json!({}),
    }
}

pub fn kinds() -> Value {
    KINDS.iter().map(|(k, n)| json!({"kind": k, "name": n, "props": props(k)})).collect()
}

/// Content a person typed in, by kind, and the prop that says there is any.
const MINE: [(&str, &[&str]); 4] = [("todo", &["items"]), ("note", &["text", "html"]), ("habit", &["days", "name"]), ("dock", &["items", "size"])];

/// What `now` holds of the person's own, on top of what was kept before. Untouched text that came with a set (`was`) is not theirs.
pub fn keep(before: &BTreeMap<String, Value>, now: &[Widget], was: &[Widget]) -> BTreeMap<String, Value> {
    let mut mine = before.clone();
    for (kind, keys) in MINE {
        let Some(w) = now.iter().find(|w| w.kind == kind) else { continue };
        let main = w.props.get(keys[0]);
        if was.iter().any(|t| t.kind == kind && t.props.get(keys[0]) == main) {
            continue;
        }
        // Emptied on purpose counts too: the next set must not bring it back.
        if main.is_some() || mine.contains_key(kind) {
            mine.insert(kind.into(), keys.iter().filter_map(|k| Some((k.to_string(), w.props.get(*k)?.clone()))).collect::<serde_json::Map<_, _>>().into());
        }
    }
    mine
}

/// Puts the person's own content into the first widget of each kind.
pub fn fill(mine: &BTreeMap<String, Value>, layers: &mut [Widget]) {
    for (kind, _) in MINE {
        if let (Some(Value::Object(m)), Some(w)) = (mine.get(kind), layers.iter_mut().find(|w| w.kind == kind)) {
            w.props.extend(m.iter().map(|(k, v)| (k.clone(), v.clone())));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn w(kind: &str, props: Value) -> Widget {
        serde_json::from_value(json!({"kind": kind, "props": props})).unwrap()
    }
    #[test]
    fn own_content_follows_from_set_to_set() {
        let sample = json!({"items": [{"text": "mẫu"}]});
        let own = json!({"items": [{"text": "Nộp bài"}]});
        // The set's own sample is not the person's.
        assert!(keep(&BTreeMap::new(), &[w("todo", sample.clone())], &[w("todo", sample.clone())]).is_empty());
        let mine = keep(&BTreeMap::new(), &[w("todo", own.clone())], &[w("todo", sample.clone())]);
        // A set without the widget in between loses nothing.
        let mine = keep(&mine, &[w("clock", json!({}))], &[]);
        let mut next = [w("todo", sample.clone()), w("note", json!({"text": "của bộ"}))];
        fill(&mine, &mut next);
        assert_eq!(json!(next[0].props), own);
        assert_eq!(next[1].props["text"], "của bộ");
        // Emptied by hand stays empty.
        let mine = keep(&mine, &[w("todo", json!({"items": []}))], &[w("todo", sample)]);
        assert_eq!(mine["todo"]["items"], json!([]));
    }
}
