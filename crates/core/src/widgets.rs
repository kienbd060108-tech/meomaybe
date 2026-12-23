//! The 27 widget kinds: Vietnamese names and the props each one reads.
use serde_json::{json, Value};

pub const KINDS: [(&str, &str); 27] = [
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
        "status" => json!({"text": text("Đang làm gì", "Đang học bài")}),
        _ => json!({}),
    }
}

pub fn kinds() -> Value {
    KINDS.iter().map(|(k, n)| json!({"kind": k, "name": n, "props": props(k)})).collect()
}
