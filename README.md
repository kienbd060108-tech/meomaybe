<div align="center">

# meomaybe 7.3

Wallpaper, widgets, taskbar, a light around the screen and a Start menu of your own — one click, 141 ready-made looks for Windows 10. Every set now has its own drawn taskbar that blends into the wallpaper.

**[Download the latest release](https://github.com/kienbd060108-tech/meomaybe/releases/latest)** · [Tiếng Việt](#tiếng-việt)

![Six sets](docs/previews/canh-1.jpg)

</div>

The app's interface is in Vietnamese. This page is in English first, Vietnamese below.

## Preview

Full desktop with a drawn taskbar blending into the wallpaper, weather, clock, quote, music player with cover art, and screen-edge light:

![Full desktop preview](docs/previews/screenshot-desktop-full.jpg)

## What it does

| Part | What you get |
|---|---|
| **Sets** (Bộ cảnh) | 141 ready-made looks. 75 of them are drawn for one exact picture: the clock hides behind a mountain, letters are pressed into snow, a character stands in front of the numbers. 25 are anime sets (Kimetsu no Yaiba, Chainsaw Man, Jujutsu Kaisen, Frieren, One Piece and more). One click changes wallpaper, widgets, taskbar, Start menu and screen light together. |
| **Wallpaper** (Hình nền) | 240 pictures in the ZIP, about 1,000 more fetched from Wallhaven when you pick them, 16 live wallpapers, 55 chibi companions that walk on your taskbar, and an ink trail behind the mouse. Still images, GIFs, looping video and drawn scenes. |
| **Widgets** | 30 kinds — clock, world clock, calendar, Vietnamese lunar calendar, countdown, music and lyrics, weather and forecast, CPU/RAM/GPU, network, disks, battery, mouse and keyboard, notes, to-do, habits, Pomodoro, quotes, free text and images — each drawn in 12 style families, close to 390 looks in all. Drag them anywhere with `Ctrl+Alt+E`. |
| **Desktop you can click** | App dock (6 styles, plus lock and playback buttons), a control panel (4 styles) for volume, per-app volume, microphone, audio device and monitor brightness, and a music coverflow (5 styles) you can click to seek, with the lyric line underneath. |
| **Screen-edge light** (Viền sáng) | 133 ready styles from 16 shapes, 8 motions and 6 edges, 48 motifs that drift along the border, up to 6 colours blended. Two modes: always on top of your apps, or only while the desktop is visible. It hides itself during games and fullscreen video, and the mouse goes straight through it. |
| **Window** | Your own Start menu and search instead of the Windows 10 one: 5 layouts, 55 styles, and a mode that copies your taskbar's material, border and ornament. It finds apps, 45 Windows settings pages, files in your personal folders, and does arithmetic. Vietnamese typed without accents still matches. Hold `Shift` while clicking Start for the real Windows menu. |
| **Taskbar** | 141 drawn taskbars — one per set — that blend into the wallpaper: trains crossing snow, lantern rows, neon cats, sword fields and more, each with scene-matching indicators for open apps. The real Windows bar goes transparent; its icons and tray stay. Also: floating islands, pills, glass, pictures, anime eyes that follow the pointer, small or normal icons, a music visualiser inside the bar, hidden tray parts, and 94 Windhawk-inspired shapes. |
| **Apps** | Optional glass on app windows, pop-out notes that live on the desktop, and a YouTube Music window. |

Anti-cheat games (League of Legends, VALORANT and friends) are never touched: no hooks, no memory, no window changes.

## Install

1. Download the ZIP from [Releases](https://github.com/kienbd060108-tech/meomaybe/releases/latest) and extract it to a folder of its own.
2. Double-click `CaiDat-meomaybe-7.bat`. If Windows warns you, choose **More info → Run anyway** — the app has no code-signing certificate yet.
3. The app opens by itself. Go to **Bộ cảnh** (Sets) and click one.

Windows 10 64-bit, versions 2004 to 22H2. Installing over an older version keeps your settings. The installer copies to `%LOCALAPPDATA%\Programs\meomaybe7` and leaves a shortcut on the Desktop.

## Use it

| Key | What it does |
|---|---|
| `Ctrl+Shift+M` | show or hide the control panel |
| `Ctrl+Alt+E` | drag and edit widgets right on the desktop, `Esc` when done |
| `Ctrl+K` | search every setting in the app; typing without accents works |

- **Pick a set:** tab **Bộ cảnh** → *Mở kho bộ cảnh*. Hovering shows a preview; clicking applies it.
- **Keep your own look:** *Lưu cảnh hiện tại* saves everything you see as a set of your own. *Nhận và gửi bộ cảnh* exports or imports a `.meomaybe` file to share.
- **Change one thing:** every tab edits what its name says — Hình nền (wallpaper), Widget, Taskbar, Window (Start menu), Kính app (window glass), Windhawk.
- **Screen light:** tab **Taskbar** → bottom row *Viền sáng quanh màn hình*. Turn it on, then *Chọn trong 133 kiểu có sẵn*, or set shape, motion, thickness, speed and colours yourself. *Hiện khi nào* chooses between always on and desktop-only.
- **Start menu:** tab **Window**. *Cùng kiểu với taskbar* makes it follow the taskbar you designed. Right-click an app inside the menu to pin it.
- **Dock and panel:** add them as widgets (Widget → *Thêm widget* → Dock ứng dụng / Bảng điều khiển), then drop your apps onto the dock in edit mode.
- **Close means background.** The window hides to the tray and the desktop keeps running.

**Undo everything:** right-click the tray icon → *Tắt hẳn và trả Windows về như cũ*. If something is ever left behind, double-click `Khoi-phuc.bat` in the install folder.

## Good to know

- Changing the taskbar **edge** asks Explorer to move the bar; when Explorer refuses, meomaybe keeps the look on the current edge and tries again later instead of restarting Explorer. Sets never change the edge by themselves.
- Anime sets fetch their picture from Wallhaven the first time you pick them, so they need the internet once.
- The screen light is drawn on the main monitor only.
- The Start menu's glass blurs the wallpaper, not the windows behind it — Windows 10 cannot blur those for a normal window.
- Monitor brightness needs a screen that supports DDC/CI.
- Reporting a bug: open an [Issue](https://github.com/kienbd060108-tech/meomaybe/issues) and attach `%LOCALAPPDATA%\meomaybe7\nhat-ky.txt`.

This is a personal project and still has rough edges. Every suggestion is welcome.

## Build it yourself

```sh
cd ui && npm ci && cd ..
tools/package.sh meomaybe.zip   # needs Rust and mingw-w64
```

Written in Rust, Tauri 2 and Svelte 5. Architecture: [docs/KIEN-TRUC.md](docs/KIEN-TRUC.md), rules between the parts: [docs/CONTRACT.md](docs/CONTRACT.md). The 240 bundled wallpapers ship only in the ZIP, not in the source.

## Credits

The app dock and the control panel use code from [Lumen](https://github.com/nhatnguyends/Lumen) (MIT, © 2026 Nhat Ng); the licence is in `crates/lumen/LICENSE.txt`. Taskbar ideas come from the [Windhawk](https://windhawk.net) community. Wallpapers and characters belong to their authors.

---

# Tiếng Việt

Hình nền, widget, taskbar, viền sáng quanh màn hình và menu Start riêng — một lần bấm, 141 bộ cảnh có sẵn cho Windows 10. Giờ mỗi bộ có taskbar vẽ riêng hoà vào hình nền.

![Dock và bảng điều khiển](docs/previews/dock-va-dieu-khien.jpg)

## Xem trước

Màn hình đầy đủ tính năng: taskbar vẽ riêng hoà vào hình nền, widget thời tiết, đồng hồ, trích dẫn, trình phát nhạc kèm ảnh bìa và viền sáng quanh màn hình:

![Màn hình đầy đủ tính năng](docs/previews/screenshot-desktop-full.jpg)

## Có gì

| Phần | Nội dung |
|---|---|
| **Bộ cảnh** | 141 bộ sẵn. 75 bộ được vẽ riêng cho đúng một tấm hình: giờ nấp sau núi, chữ khắc xuống tuyết, nhân vật che con số. 25 bộ theo anime (Kimetsu no Yaiba, Chainsaw Man, Jujutsu Kaisen, Frieren, One Piece…). Một lần bấm đổi cả hình nền, widget, taskbar, menu Start và viền sáng. |
| **Hình nền** | 240 hình kèm trong ZIP, gần 1.000 hình nữa tải từ Wallhaven khi bạn chọn, 16 hình nền sống, 55 chibi chạy trên taskbar, vệt mực theo chuột. Nhận ảnh tĩnh, ảnh động, video lặp và cảnh vẽ có hiệu ứng. |
| **Widget** | 30 loại — đồng hồ, đồng hồ thế giới, lịch tháng, âm lịch, đếm ngược, nhạc và lời bài hát, thời tiết và dự báo, CPU/RAM/GPU, mạng, ổ đĩa, pin, chuột và bàn phím, ghi chú, việc cần làm, thói quen, Pomodoro, trích dẫn, chữ và ảnh tự do — mỗi loại vẽ theo 12 bộ phong cách, gần 390 kiểu. Kéo đặt tuỳ ý bằng `Ctrl+Alt+E`. |
| **Bấm thẳng trên màn hình** | Dock ứng dụng 6 kiểu (kèm nút khoá máy và nút nhạc), bảng điều khiển 4 kiểu chỉnh âm lượng, âm lượng từng app, micro, thiết bị phát và độ sáng màn hình, bìa nhạc 5 kiểu bấm để tua kèm dòng lời bài hát. |
| **Viền sáng quanh màn hình** | 133 kiểu sẵn từ 16 hình dạng, 8 chuyển động và 6 cách nằm, 48 hình bay dọc viền, trộn tới 6 màu. Hai chế độ: luôn đè lên các app, hoặc chỉ khi thấy desktop. Tự ẩn khi chơi game hay xem toàn màn hình, bấm chuột vẫn xuyên qua. |
| **Window** | Menu Start và ô tìm kiếm tự vẽ thay cho của Windows 10: 5 bố cục, 55 kiểu, và chế độ ăn theo chất liệu, viền, hoạ tiết của taskbar bạn đang dùng. Tìm được ứng dụng, 45 trang cài đặt Windows, tệp trong thư mục cá nhân, và làm phép tính. Gõ không dấu vẫn ra. Giữ `Shift` khi bấm nút Start để mở menu thật của Windows. |
| **Taskbar** | 141 taskbar vẽ riêng — mỗi bộ một cái — hoà vào hình nền: đoàn tàu trên tuyết, dãy đèn lồng, mèo neon, đồng kiếm… mỗi cái có dấu mở app theo đúng cảnh. Thanh thật của Windows trở thành trong suốt, icon và khay vẫn giữ nguyên. Ngoài ra: đảo rời, viên thuốc, kính, ảnh, mắt anime nhìn theo chuột, icon thường hoặc nhỏ, sóng nhạc chạy trong thanh, ẩn bớt phần khay, 94 kiểu lấy ý từ Windhawk. |
| **App** | Kính cho cửa sổ ứng dụng, ghi chú tách ra nằm trên desktop, cửa sổ nhạc YouTube. |

App không đụng vào game có chống gian lận (Liên Minh Huyền Thoại, VALORANT…): không hook, không đọc bộ nhớ, không đổi cửa sổ.

## Cài đặt

1. Tải file ZIP ở mục [Releases](https://github.com/kienbd060108-tech/meomaybe/releases/latest) rồi giải nén ra một thư mục riêng.
2. Bấm đúp `CaiDat-meomaybe-7.bat`. Windows hỏi thì bấm **More info → Run anyway** (app chưa mua chữ ký số).
3. App tự mở. Vào **Bộ cảnh** và bấm một bộ.

Cần Windows 10 64-bit, bản 2004 đến 22H2. Bản cũ cài đè được, cấu hình của bạn giữ nguyên. App nằm ở `%LOCALAPPDATA%\Programs\meomaybe7`, có lối tắt ngoài Desktop.

## Dùng

| Phím | Việc |
|---|---|
| `Ctrl+Shift+M` | mở, ẩn bảng điều khiển |
| `Ctrl+Alt+E` | kéo, chỉnh widget ngay trên màn hình, `Esc` để xong |
| `Ctrl+K` | tìm mọi thứ trong app, gõ không dấu cũng được |

- **Chọn bộ cảnh:** tab **Bộ cảnh** → *Mở kho bộ cảnh*. Rê chuột để xem thử, bấm để dùng.
- **Giữ cảnh của mình:** *Lưu cảnh hiện tại* lưu nguyên những gì đang thấy thành bộ của bạn. *Nhận và gửi bộ cảnh* xuất hoặc nhận file `.meomaybe` để chia sẻ.
- **Sửa từng phần:** mỗi tab lo đúng phần mang tên nó — Hình nền, Widget, Taskbar, Window (menu Start), Kính app, Windhawk.
- **Viền sáng:** tab **Taskbar** → dòng cuối *Viền sáng quanh màn hình*. Bật lên rồi *Chọn trong 133 kiểu có sẵn*, hoặc tự chỉnh hình dạng, chuyển động, bề dày, tốc độ và màu. *Hiện khi nào* chọn giữa luôn hiện và chỉ khi thấy desktop.
- **Menu Start:** tab **Window**. Bật *Cùng kiểu với taskbar* để menu ăn theo taskbar bạn đã thiết kế. Bấm phải một app trong menu để ghim.
- **Dock và bảng điều khiển:** thêm như widget (Widget → *Thêm widget* → Dock ứng dụng / Bảng điều khiển), rồi vào chế độ chỉnh để thả app vào dock.
- **Bấm `X` là chạy ngầm.** Cửa sổ ẩn xuống khay, màn hình vẫn chạy.

**Muốn tắt hẳn:** bấm phải biểu tượng ở khay → *Tắt hẳn và trả Windows về như cũ*. Nếu còn sót gì, bấm đúp `Khoi-phuc.bat` trong thư mục cài.

## Hay gặp

- **Đổi cạnh taskbar** là nhờ Explorer kéo thanh sang; nếu Explorer chưa cho, meomaybe giữ nguyên cạnh hiện tại và thử lại sau chứ không khởi động lại Explorer. Bộ cảnh không bao giờ tự đổi cạnh.
- **Bộ anime** tải hình từ Wallhaven ở lần chọn đầu, nên cần mạng một lần.
- **Viền sáng** chỉ vẽ trên màn hình chính.
- **Kính của menu Start** làm mờ hình nền, không mờ được cửa sổ phía sau: Windows 10 không cho cửa sổ thường làm việc đó.
- **Độ sáng màn hình** chỉ chỉnh được nếu màn hình hỗ trợ DDC/CI.
- **Báo lỗi:** mở một [Issue](https://github.com/kienbd060108-tech/meomaybe/issues), kèm `%LOCALAPPDATA%\meomaybe7\nhat-ky.txt`.

Đây là dự án cá nhân, còn thiếu sót. Mọi góp ý đều quý.

## Tự build

```sh
cd ui && npm ci && cd ..
tools/package.sh meomaybe.zip   # cần Rust và mingw-w64
```

Viết bằng Rust, Tauri 2, Svelte 5. Kiến trúc: [docs/KIEN-TRUC.md](docs/KIEN-TRUC.md), luật giữa các phần: [docs/CONTRACT.md](docs/CONTRACT.md). 240 hình nền gốc chỉ có trong ZIP, không có trong mã nguồn.

## Ghi công

Dock ứng dụng và bảng điều khiển dùng mã của [Lumen](https://github.com/nhatnguyends/Lumen) (MIT, © 2026 Nhat Ng), giấy phép ở `crates/lumen/LICENSE.txt`. Ý tưởng taskbar từ cộng đồng [Windhawk](https://windhawk.net). Hình nền và nhân vật thuộc về tác giả của chúng.
