# Lỗi 7.0 tái hiện trên máy thật (2026-12-24)
1. Mất icon taskbar. Taskbar gốc của người dùng ở cạnh TRÊN, mọi bộ cảnh đặt cạnh DƯỚI -> `move_edge`/`put_back` giết Explorer mỗi lần bật/tắt/đổi. Trên máy này Explorer khởi động lại xong thì dãy icon trống tới ~4 phút, kể cả restart bằng Task Manager khi không có meomaybe chạy.
   Sửa: bộ cảnh KHÔNG đổi cạnh; giữ cạnh của người dùng; chỉ khởi động lại Explorer khi họ tự chọn cạnh khác, có cảnh báo.
2. Không đổi ảnh nền. Cửa sổ scene là con của WorkerW nên chết theo Explorer; Tauri vẫn giữ nhãn `scene0`, `scenes()` thấy còn nên không tạo lại; `scene_ready` báo "Cửa sổ hình nền không còn nữa".
   Sửa: khi `Lost` hoặc `attach` báo hwnd chết thì destroy nhãn rồi tạo lại. Test: giết Explorer giữa chừng.
3. Icon lệch (ảnh 3:29): vùng bo và vị trí icon thật lệch nhau ~2 ô. Chưa tái hiện, nghi list chưa dàn lại sau khi số icon đổi.
4. Không có nhật ký -> thêm log quay vòng.
5. ZIP thiếu CaiDat-meomaybe-7.bat dù đã nói là có.
