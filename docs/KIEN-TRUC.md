# meomaybe 7: kiến trúc

Ứng dụng mới viết bằng Rust, chỉ dành cho Windows 10 64-bit (build 19041 đến 21999).

## 1. Chọn nền tảng nào và vì sao

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| **Rust + Tauri 2 (WebView2)** | File chạy khoảng 4–10 MB. Chữ, SVG, WebGL2, video tăng tốc phần cứng có sẵn, nên làm được widget đẹp và hình nền tương tác. Phần nặng (taskbar, kính, âm thanh) vẫn là Rust thuần | Cần WebView2, thứ Windows 10 đã cập nhật thường có sẵn | **Chọn** |
| Rust thuần `wgpu` + `egui`/`iced` | Không cần WebView2 | Dàn chữ nghệ thuật, dấu tiếng Việt, hình nền HTML/WebGL phải tự làm lại từ đầu, và vẫn phải nhúng trình duyệt để chạy hình nền web | Loại |
| Electron (bản 6.1) | Dễ làm | Nặng gần 200 MB, mở nhiều tiến trình | Loại |

## 2. Các tiến trình

```mermaid
flowchart LR
  subgraph main["meomaybe.exe (chính)"]
    core["Lõi Rust: cấu hình, bộ cảnh, kho hình, nhạc, thời tiết"]
    hud["Bảng điều khiển (chỉ mở khi cần)"]
    scene["Hình nền + widget, nằm dưới icon desktop"]
  end
  subgraph guard["meomaybe.exe --guard (người gác)"]
    tb["Điều khiển taskbar"]
    glass["Kính app + sổ khôi phục"]
    fx["Chibi, hiệu ứng chuột"]
    audio["Bắt âm thanh hệ thống"]
  end
  hook["meomaybe-hook.dll trong explorer.exe"]
  core --- hud
  core --- scene
  core <-->|"JSON từng dòng"| guard
  tb <-->|"bộ nhớ chung"| hook
```

- **Chính bị tắt đột ngột:** người gác nhận ra ngay, trả lại taskbar, cửa sổ app và hình nền, rồi tự thoát.
- **Người gác bị tắt đột ngột:** bản chính dùng sổ khôi phục để trả lại mọi thứ rồi mở lại người gác một lần.
- **Cả hai cùng bị tắt:** module trong explorer tự gỡ khi mất nhịp tim. File `Khoi-phuc.bat` trả lại phần còn lại.
- **explorer.exe khởi động lại:** người gác gắn lại taskbar, bản chính gắn lại hình nền.

Module trong `explorer.exe` là phần duy nhất giữ từ bản cũ, đúng file đã chạy ổn trên máy bạn. Tôi không viết lại nó vì ở đây không có `explorer.exe` thật để thử, và một module lỗi sẽ làm sập desktop của bạn. Mọi phần còn lại đều viết mới.

## 3. Vì sao các lỗi cũ không quay lại

- **Đổi bộ cảnh bị dính trạng thái cũ:** toàn bộ diện mạo nằm trong một khối `Look`. Áp bộ cảnh là thay cả khối, hoàn tác là trả lại khối trước. Bảng điều khiển luôn vẽ từ khối đó nên tự khớp hai chiều.
- **Widget cắt chữ:** widget không còn khung kích thước cố định. Kích thước do nội dung quyết định, bạn chỉ phóng to hay thu nhỏ.
- **Mất widget khi vào chỉnh sửa:** vào hoặc ra chỉnh sửa không ghi gì. Chỉ thao tác của bạn mới ghi.
- **Chơi game thì văng về hình nền mặc định:** tạm dừng nghĩa là đứng hình tại chỗ, không ẩn cửa sổ nền.
- **Số liệu giả:** số nào máy không đọc được thì để trống và nói rõ.

## 4. Giới hạn thật của Windows 10

- Không chỉnh được bán kính làm mờ của Acrylic, Windows cố định.
- Không chỉnh được khoảng cách icon gốc trên taskbar nếu không vá cấu trúc nội bộ của explorer. App không làm vậy.
- Theme Windhawk viết cho taskbar XAML của Windows 11. Trên Windows 10 chỉ dựng lại được hình dáng, màu, bo góc, lề và phần ẩn hiện. Phần nào không làm được sẽ ghi rõ ở từng theme.
- Cửa sổ chạy quyền quản trị không cho app thường đổi độ mờ. App báo và bỏ qua.
- Nhiệt độ CPU cần driver riêng, app để trống.
- Game có chống gian lận: mặc định không đụng. Dịch vụ chống gian lận bị chặn hẳn kể cả khi bạn cho phép.

## 5. Các chặng

1. Nền móng: lõi, máy chủ thử, bộ vẽ taskbar, dịch vụ Windows.
2. Năm bộ mẫu: Anime, Cyberpunk, Dark Fantasy, JDM, Tạp chí. Có ảnh duyệt rồi mới nhân lên.
3. Nhân rộng: 18 họ widget, 100 bộ cảnh, 44 theme Windhawk và các bộ kết hợp, hình nền sống mới.
4. Ghép app, kiểm thử khôi phục, đo CPU và RAM, đóng gói ZIP.

Mỗi chặng chỉ qua khi `cargo check`, `clippy`, `cargo test`, kiểm tra giao diện bằng trình duyệt với cấu hình tạm đều đạt.
