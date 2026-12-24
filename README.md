<div align="center">

# meomaybe 7.1.1

Làm đẹp màn hình Windows 10: hình nền, widget và thanh taskbar hợp với nhau trong một lần bấm.

**[Tải bản mới nhất](https://github.com/kienbd060108-tech/meomaybe/releases/latest)** · [English](#english)

![Sáu bộ cảnh](docs/previews/canh-1.jpg)

</div>

## Cài đặt

1. Tải file ZIP ở mục **Releases** rồi giải nén ra một thư mục.
2. Bấm đúp `CaiDat-meomaybe-7.bat`. Windows hỏi thì bấm **More info → Run anyway** (app chưa mua chữ ký số).
3. Mở app, vào **Bộ cảnh** và bấm một bộ.

Cần Windows 10 64-bit, bản 2004 đến 22H2. Bản cũ cài đè được, cấu hình của bạn giữ nguyên.

## Dùng

| Phím | Việc |
|---|---|
| `Ctrl+Shift+M` | mở, ẩn bảng điều khiển |
| `Ctrl+Alt+E` | kéo, chỉnh widget ngay trên màn hình, `Esc` để xong |
| `Ctrl+K` | tìm mọi thứ, gõ không dấu cũng được |

Muốn tắt hẳn: bấm phải biểu tượng ở khay, chọn **Tắt hẳn và trả Windows về như cũ**. Có gì lạ thì bấm đúp `Khoi-phuc.bat`.

## Có gì

- **141 bộ cảnh**, trong đó 75 bộ có widget và taskbar vẽ riêng cho đúng tấm hình: giờ nấp sau núi, chữ khắc xuống tuyết, nhân vật che con số. 25 bộ theo anime (Kimetsu no Yaiba, Chainsaw Man, Jujutsu Kaisen, Frieren, One Piece…).
- **30 loại widget, 87 kiểu**: đồng hồ, nhạc và lời bài hát, thời tiết, âm lịch, CPU, việc cần làm…
- **Bấm thẳng trên màn hình**: dock ứng dụng, âm lượng, đổi loa, micro, HDR, bật tắt màn hình phụ, nút nhạc.
- **Ghi chú tách cửa sổ**, **nhạc YouTube**, **kính lỏng** (hai widget sát nhau tự chảy thành một).
- **Taskbar**: đảo rời, viên thuốc, kính, ảnh, mắt anime nhìn theo chuột, icon thường hoặc nhỏ, 94 kiểu Windhawk.
- **Hình nền**: 240 hình kèm sẵn, gần 1.000 hình tải khi chọn, 16 hình nền sống, chibi, vệt chuột.

![Dock và bảng điều khiển](docs/previews/dock-va-dieu-khien.jpg)

App không đụng vào League of Legends, VALORANT và các game có chống gian lận.

## Hay gặp

- **Đổi cạnh taskbar** thì Windows phải mở lại thanh tác vụ, biểu tượng biến mất một lúc. Bộ cảnh không bao giờ tự đổi cạnh.
- **Bộ anime** tải hình từ Wallhaven ở lần chọn đầu, nên cần mạng.
- **Báo lỗi**: mở một [Issue](https://github.com/kienbd060108-tech/meomaybe/issues), kèm `%LOCALAPPDATA%\meomaybe7\nhat-ky.txt`.

Đây là dự án cá nhân, còn thiếu sót. Mọi góp ý đều quý.

## Tự build

```sh
cd ui && npm ci && cd ..
tools/package.sh meomaybe.zip   # cần Rust và mingw-w64
```

Viết bằng Rust, Tauri 2, Svelte 5. Kiến trúc: [docs/KIEN-TRUC.md](docs/KIEN-TRUC.md). 240 hình nền gốc chỉ có trong ZIP, không có trong mã nguồn.

## Ghi công

Dock ứng dụng và bảng điều khiển dùng mã của [Lumen](https://github.com/nhatnguyends/Lumen) (MIT, © 2026 Nhat Ng), giấy phép ở `crates/lumen/LICENSE.txt`. Ý tưởng taskbar từ cộng đồng [Windhawk](https://windhawk.net). Hình nền và nhân vật thuộc về tác giả của chúng.

---

## English

Matching wallpaper, widgets and taskbar for Windows 10 (2004 to 22H2, x64) in one click.

**Install:** download the ZIP from [Releases](https://github.com/kienbd060108-tech/meomaybe/releases/latest), extract it, run `CaiDat-meomaybe-7.bat`, pick a set under **Bộ cảnh**. The interface is in Vietnamese.

**Highlights:** 141 sets (75 drawn for their exact picture, 25 anime), 30 widget kinds in 87 styles, clickable desktop dock and sound/monitor panel, pop-out notes, YouTube Music window, fused glass, custom taskbar shapes. Anti-cheat games are never touched.

**Undo everything:** tray icon → *Tắt hẳn và trả Windows về như cũ*, or run `Khoi-phuc.bat`.

App dock and control panel use code from [Lumen](https://github.com/nhatnguyends/Lumen) (MIT, © 2026 Nhat Ng).
