<div align="center">

# meomaybe 7.0

**Personal Desktop Customization Studio for Windows 10 x64 — Built with Rust, Tauri 2 & Svelte 5**  
**Ứng dụng tùy biến Desktop cá nhân cho Windows 10 x64 — Viết mới bằng Rust, Tauri 2 & Svelte 5**

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20x64%20(2004–22H2)-0078D6?style=flat-square&logo=windows)](#requirements)
[![Stack](https://img.shields.io/badge/Built%20with-Rust%20%2B%20Tauri%202%20%2B%20Svelte%205-DEA584?style=flat-square&logo=rust)](#tech-stack--architecture)
[![Release](https://img.shields.io/badge/Release-v7.0.0%20(~85%20MB%20ZIP)-2EA043?style=flat-square)](https://github.com/kienbd060108-tech/meomaybe/releases/latest)

**Language / Ngôn ngữ:** [English](#-english) · [Tiếng Việt](#-tiếng-việt)

</div>

---

> [!NOTE]
> **EN — Personal Project Disclaimer:** This application was built primarily for **personal use**, so there may still be bugs, edge cases, or rough edges across different hardware setups. Every bit of feedback, bug report, or suggestion to make it better is warmly appreciated — please open an [Issue](https://github.com/kienbd060108-tech/meomaybe/issues) or Discussion!
>
> **VI — Lưu ý dự án cá nhân:** Ứng dụng này được mình làm để **phục vụ nhu cầu cá nhân hằng ngày**, nên chắc chắn vẫn còn nhiều sai sót và điểm chưa hoàn thiện trên các cấu hình máy khác nhau. Rất mong nhận được góp ý, báo lỗi và đề xuất từ mọi người qua mục [Issues](https://github.com/kienbd060108-tech/meomaybe/issues) để mình tiếp tục cải thiện thêm!

---

<p align="center">
  <img src="docs/previews/5-bo-canh-mau.jpg" alt="meomaybe 7.0 — 5 Flagship Desktop Scenes" width="100%" />
</p>

---

# 🇬🇧 English

## Overview

**meomaybe 7.0** is a lightweight, native desktop customization suite crafted exclusively for **Windows 10 64-bit (2004–22H2, build 19041–21999)**.

Rewritten from the ground up in **Rust + Tauri 2 + Svelte 5** (shrinking the packaged release from ~200 MB Electron down to **~85 MB ZIP**), meomaybe treats your desktop like a **finished art poster** and its control window like a **photo darkroom**:

- **Live Desktop Stage**: Your real desktop appears in miniature inside the control HUD. Click the wallpaper, any widget, the taskbar, or a chibi companion to edit only that object — no cluttered walls of sliders.
- **Crash-Safe Recovery**: A dedicated `--guard` watchdog process restores your taskbar, wallpaper, and window effects automatically (~0.17s) if anything exits unexpectedly, backed up by one-click `Khoi-phuc.bat`.

---

## Key Features

### 1. Anime Taskbar & Visual FX
- **8 Mouse-Tracking Anime Eye Styles**: Vector-drawn at native DPI, blinking irregularly and following your cursor in real time.
- **20 Vector Taskbar Ornaments**: Sakuras, leaves, stars, clouds, gothic crests, and minimalist accents growing organically from taskbar edges or islands.
- **55 Chibi Companions**: Standing/sitting sprites on your taskbar (including 10 newly hand-drawn animals alongside anime/fantasy characters).
- **12 Cursor Trail Effects**: Sparkles, trails, bubbles, petals, and subtle motion FX.
- **Materials & Animated Banners**: Glass, Blur, Acrylic, gradient/custom tints, Start Menu centering, and animated taskbar artwork.
- **94 Windhawk Styles**: 44 official Windhawk community taskbar themes adapted for Windows 10 + 50 custom Fusion styles (clearly noting which Windows 11 XAML effects are or aren't supported on Windows 10).

<p align="center">
  <img src="docs/previews/taskbar-mat-anime.png" alt="Anime Eyes & Custom Taskbar" width="100%" />
</p>

### 2. Wallpaper Studio (1,224 Wallpapers + Live WebGL + Video Loops)
- **1,224 Curated Wallpapers**:
  - **240 bundled offline wallpapers** included right in the release ZIP.
  - **958 on-demand wallpapers** (600 Wallhaven + 358 hand-curated from `dharmx/walls` — downloaded only when you pick them).
  - **16 Custom Live Wallpapers** written in HTML/WebGL (rain, drifting petals, ocean waves, fluid simulations, black hole, crimson moon, etc.).
  - **10 Seamless Video Loops** covering Anime, Cyberpunk, JDM, Fantasy, Japanese Lo-Fi, Space, Gothic, Nature, Dark, and Minimal.
- **Smart Pause for Games**: Pauses cleanly in place (freezing the frame rather than hiding the wallpaper window and flashing the default desktop).

<p align="center">
  <img src="docs/previews/16-hinh-nen-song.jpg" alt="16 Custom Live WebGL Wallpapers" width="100%" />
</p>

### 3. Desktop Widgets (12 Families × 27 Widget Kinds)
Every widget family is a complete **art direction** with dedicated typography, vector craft, and composition — not just recolored boxes. Widgets size intrinsically from their content so **text is never clipped**.

| Family | Vietnamese Name | Style Direction |
|---|---|---|
| `editorial` | Tạp chí | Magazine-scale Didone numerals, Vietnamese prose date/weather, zero boxes |
| `dotmatrix` | Chấm | Nothing OS dot-grid typography, single red "now" indicator, dot dials |
| `gilded` | Kim ấn | Dark fantasy gold filigree, sigil clocks, medieval/Tarnished aesthetics |
| `cockpit` | Buồng lái | Cyberpunk FUI, 1 px hairlines, horizon compass ring, live telemetry traces |
| `touge` | Đèo đêm | JDM tachometer clock with night redline, odometer rolls, license-plate date |
| `hanami` | Anh đào | Anime key-visual typography, vertical layout, brush strokes & petals |
| `flap` | Bảng lật | Physical split-flap station board with staggered column flips |
| `cassette` | Băng cát-xét | Lo-Fi cassette reels, dual VU needles, masking-tape labels |
| `ephemeris` | Lịch sao | Celestial star chart, brass astrolabe ticks, orbital dial |
| `dive` | Dưới nước | Underwater dive-watch bezel, refraction bubbles, depth gauge |
| `popcut` | Giấy cắt | Cut-paper ransom/pop typography & layered collage |
| `washi` | Mực và giấy | Japanese ink-wash circle, brush mountains, vertical calligraphy |

**All 27 Widget Kinds available across every family:**  
`clock`, `worldclock`, `date`, `month`, `lunar` (Vietnamese lunar calendar), `countdown`, `year`, `media` (Spotify/SMTC), `vinyl`, `lyrics` (karaoke/stack), `visualizer`, `weather`, `forecast`, `system` (CPU/RAM/GPU), `network`, `disks`, `battery`, `peripherals`, `text`, `image`, `note`, `todo`, `habit`, `pomodoro`, `quote`, `compass` (solar position), `status`.

- **14 Visual/Text Effects**: `sheen`, `decrypt`, `blur-reveal`, `gradient-flow`, `spotlight`, `glitch`, `scanline`, `ember`, `audio-pulse`, `breathe`, `ink-bleed`, `flicker`, `type-on`, `float`.
- **Direct On-Screen Editing**: Drag, snap, scale, rotate, duplicate, and reorder widgets right on your live desktop (`Ctrl + Alt + E`).

<p align="center">
  <img src="docs/previews/xem-truoc-4-ho-widget.jpg" alt="Widget Families Preview" width="49%" />
  <img src="docs/previews/6-ho-widget-moi.jpg" alt="Additional Widget Families" width="49%" />
</p>

### 4. 100 Complete Synchronized Scenes & "Darkroom" HUD
- **100 Full Scenes across 9 Collections**: Anime, Cyberpunk, Dark Fantasy, JDM, Japanese Lo-Fi, Nature, Minimal, Calm, Space — each syncing wallpaper + widget layout + color palette + taskbar style in one click, with instant Undo/Redo.
- **Control HUD ("Phòng tối")**: Frameless 1240×780 darkroom editor with adaptive OKLCH neutral surfaces derived from your wallpaper, virtualized filmstrip/contact sheet for 1,000+ items, and instant `Ctrl + K` search (accent-insensitive).

<p align="center">
  <img src="docs/previews/bang-dieu-khien.jpg" alt="meomaybe 7.0 Control HUD" width="100%" />
</p>

<details>
<summary><strong>Preview: 100 Synchronized Scenes Gallery (click to expand)</strong></summary>

<p align="center">
  <img src="docs/previews/100-bo-canh-1.jpg" alt="100 Scenes — Part 1" width="100%" />
  <img src="docs/previews/100-bo-canh-2.jpg" alt="100 Scenes — Part 2" width="100%" />
  <img src="docs/previews/100-bo-canh-3.jpg" alt="100 Scenes — Part 3" width="100%" />
  <img src="docs/previews/100-bo-canh-4.jpg" alt="100 Scenes — Part 4" width="100%" />
  <img src="docs/previews/100-bo-canh-5.jpg" alt="100 Scenes — Part 5" width="100%" />
</p>

</details>

### 5. Safety, Gaming & Recovery
- **Anti-Cheat Safe by Default**: Does not touch *League of Legends*, *VALORANT*, or games with kernel anti-cheat. Anti-cheat services are permanently blocked from window/glass hooks.
- **Zero System File Modification**: Does not patch Windows system binaries.
- **Instant Restore**: Run `Khoi-phuc.bat` or `meomaybe.exe --restore` at any time to revert taskbar, wallpaper, and windows back to stock Windows 10 without erasing your config or wallpapers.
- **Separate Config Folder**: Stored cleanly in `%APPDATA%\meomaybe7`.

---

## Requirements

- **OS**: Windows 10 64-bit (`2004` – `22H2`, builds `19041` – `21999`).
- **Runtime**: Microsoft Edge WebView2 Runtime (already pre-installed on almost all updated Windows 10 systems).

---

## How to Install & Use

### Option A — Ready-to-Use Release ZIP (Recommended for Users)

1. Download **`meomaybe-7.0-Win10-x64.zip`** (~85 MB) from the [**Releases page**](https://github.com/kienbd060108-tech/meomaybe/releases/latest).
2. **Extract the entire ZIP** to a folder (do **not** launch directly from inside the ZIP preview).
3. Choose either method:
   - **Quick Install (Recommended)**: Double-click **`CaiDat-meomaybe-7.bat`**. It copies the app to `%LOCALAPPDATA%\Programs\meomaybe7`, unblocks files, creates a **"meomaybe 7"** shortcut on your Desktop, and launches the app.
   - **Portable Mode**: Open the `meomaybe/` folder and double-click **`meomaybe.exe`**.
4. **Windows SmartScreen prompt**: Because this is an unsigned personal build, Windows may show *"Windows protected your PC"*. Click **More info** → **Run anyway**.
5. On first launch, nothing on your desktop is modified yet — pick any of the 100 scenes to begin!

> **Note:** If you previously installed `meomaybe 6.x`, please quit it completely from the system tray before launching v7.0.

### Daily Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Shift + M` | Show / hide the Control HUD |
| `Ctrl + Alt + E` | Toggle live on-screen widget editing (`Esc` to finish) |
| `Ctrl + K` | Quick search inside the Control HUD (supports non-accented typing) |
| Window `X` button | Minimizes to system tray |
| Tray right-click → *"Tắt hẳn và trả Windows về như cũ"* | Quit completely and restore stock Windows |

### Emergency Restore

If anything looks off on your taskbar or wallpaper:
- Double-click **`Khoi-phuc.bat`** (inside `%LOCALAPPDATA%\Programs\meomaybe7` or `meomaybe/`), **or** run:
  ```powershell
  meomaybe.exe --restore
  ```
Your settings and wallpaper library will **not** be deleted.

---

## Tech Stack & Architecture

- **Backend**: Rust 2021 (`crates/core`, `crates/paint`, `crates/win`, `app`)
- **Desktop Framework**: Tauri 2 (`tauri`, `tauri-plugin-global-shortcut`, `tauri-plugin-single-instance`)
- **Frontend**: Svelte 5 + TypeScript 5.9 + Vite 8
- **2D Taskbar Renderer**: `tiny-skia` (CPU-rendered vector graphics — zero GPU overhead for taskbar art)
- **Win32 Integration**: `windows` crate `0.62` + proven C++ `hook/meomaybe-hook.dll` (heartbeat-monitored auto-detach)
- **Dual-Process Guard Architecture**:
  - `meomaybe.exe` (main): Core state, config, media/weather feeds, HUD window, desktop scene layer.
  - `meomaybe.exe --guard`: Taskbar controller, app glass + restore ledger, chibi/cursor FX, system audio capture.

For full architectural notes, see [`docs/KIEN-TRUC.md`](docs/KIEN-TRUC.md), [`docs/DESIGN.md`](docs/DESIGN.md), and [`docs/WIDGETS.md`](docs/WIDGETS.md).

### Building from Source (Developers)

```bash
# 1. Install frontend dependencies & build UI
cd ui
npm install
npm run build
cd ..

# 2. Check / test Rust workspace
cargo test

# 3. Build release binary (Windows 10 x64)
cargo build --release -p meomaybe
```

> **Note on bundled wallpapers:** To keep the Git repository lightweight, the 240 full-resolution offline wallpapers are packaged inside the [Release ZIP](https://github.com/kienbd060108-tech/meomaybe/releases/latest) (`data/wallpapers/`), while the source repo includes thumbnails, catalogs, live WebGL scenes, loops, chibi sprites, themes, and taskbar assets.

---

## Known Limitations & Honest Notes

- **Windows 10 OS limits**: Acrylic blur radius is fixed by Windows 10; elevated (Administrator) windows cannot have transparency modified by a standard-privilege app; CPU temperature sensors require a kernel driver and are intentionally left blank rather than showing fake values.
- **Taskbar edge change**: Moving the taskbar to another screen edge restarts `explorer.exe` (which closes open File Explorer windows).
- **Performance**: Static scenes use minimal CPU (~0.6% in software tests); heavy animated WebGL scenes (rain, falling petals) use noticeably more (~12–15% without hardware acceleration).
- **Untested areas**: Real-world edge cases across multi-monitor DPI mixes, Spotify/audio routing variants, real Acrylic blur, and live gaming sessions on diverse PCs are still being tested — **your bug reports help a ton!**

---

## Feedback & Suggestions

Since this project started as a personal tool, there are definitely things that can be improved — UI polish, performance, new widget ideas, better multi-monitor handling, or bug fixes.  
Feel free to:
- Open an [**Issue**](https://github.com/kienbd060108-tech/meomaybe/issues) to report bugs or suggest features.
- Fork the repo and submit a **Pull Request** if you'd like to contribute!

---

---

# 🇻🇳 Tiếng Việt

## Giới thiệu

**meomaybe 7.0** là ứng dụng tùy biến desktop Windows 10 toàn diện, được thiết kế riêng cho **Windows 10 64-bit (bản 2004 đến 22H2, build 19041–21999)**.

Được viết mới hoàn toàn bằng **Rust + Tauri 2 + Svelte 5** (giảm dung lượng đóng gói từ ~200 MB Electron xuống chỉ còn **~85 MB file ZIP**), meomaybe hướng tới triết lý **"Desktop là một tấm áp phích hoàn chỉnh, meomaybe là phòng tối"**:

- **Chỉnh trực quan trên bàn làm việc thu nhỏ**: Desktop thật của bạn hiển thị trực tiếp ngay trong bảng điều khiển. Bấm vào hình nền, widget, taskbar hay chibi nào thì chỉ hiện bảng chỉnh của đúng thứ đó — không còn rối mắt với hàng chục thanh trượt cùng lúc.
- **An toàn & tự khôi phục**: Tiến trình gác (`--guard`) luôn theo dõi; nếu app tắt đột ngột, taskbar và cửa sổ tự trả về nguyên bản sau ~0,17 giây. Kèm sẵn file `Khoi-phuc.bat` xử lý sự cố chỉ với 1 cú bấm.

> [!IMPORTANT]
> **Ghi chú từ tác giả:** App này được mình làm chủ yếu để **phục vụ nhu cầu cá nhân**, nên chắc chắn vẫn còn lỗi vặt và nhiều chỗ chưa thật sự tối ưu trên mọi cấu hình máy. Nếu bạn dùng thử gặp lỗi hoặc có ý tưởng hay muốn thêm tính năng gì, **hãy góp ý ở mục [Issues](https://github.com/kienbd060108-tech/meomaybe/issues)** để mình cải thiện thêm nhé!

---

## Tính năng đầy đủ

### 1. Taskbar Anime & Hiệu ứng
- **8 kiểu mắt anime nhìn theo chuột**: Vẽ vector sắc nét theo DPI thật, chớp mắt tự nhiên và liếc theo con trỏ chuột.
- **20 họa tiết vẽ lên taskbar**: Hoa anh đào, lá, sao, mây, họa tiết gothic… mọc tinh tế từ hai đầu thanh taskbar hoặc đảo icon.
- **55 nhân vật Chibi đứng/ngồi trên taskbar**: Gồm các nhân vật anime/fantasy và 10 con vật vẽ tay mới (mèo, corgi, capybara, gấu trúc đỏ, chim cánh cụt, axolotl…).
- **12 hiệu ứng đuôi chuột**: Sparkle, vệt sáng, bọt nước, cánh hoa rơi…
- **Chất liệu & Thanh ảnh động**: Trong suốt, Kính mờ (Blur), Acrylic, màu chuyển sắc, căn giữa Start Menu, ảnh nền động GIF cho taskbar.
- **94 kiểu Windhawk**: 44 theme từ cộng đồng Windhawk + 50 bộ kết hợp Fusion (ghi rõ phần nào Windows 10 hỗ trợ và phần nào bị giới hạn so với Windows 11).

### 2. Kho Hình Nền (1.224 hình + 16 hình nền sống + 10 video lặp)
- **1.224 hình nền chọn lọc**:
  - **240 ảnh độ phân giải cao** có sẵn trong bản ZIP phát hành (dùng offline ngay).
  - **958 ảnh mở rộng** (600 ảnh Wallhaven + 358 ảnh chọn tay từ bộ `dharmx/walls`, chỉ tải khi bạn bấm chọn để giữ app nhẹ).
  - **16 hình nền sống tự viết (HTML/WebGL)**: Mưa, cánh hoa rơi, sóng biển, chất lỏng tương tác, hố đen, trăng đỏ…
  - **10 vòng lặp video mượt**: Anime, Cyberpunk, JDM, Dark Fantasy, Lo-Fi Nhật Bản, Vũ trụ, Gothic, Thiên nhiên, Trầm, Tối giản.
- **Thông minh khi chơi game**: Tạm dừng bằng cách đứng hình tại chỗ, không ẩn cửa sổ nền nên không bị văng về hình nền Windows mặc định.

### 3. Widget trên Desktop (12 họ phong cách × 27 loại widget)
Mỗi họ widget là một phong cách thiết kế hoàn chỉnh với bộ chữ, họa tiết và bố cục riêng — **không còn khung hộp cứng nhắc hay bị cắt chữ**:

- **12 họ phong cách**:
  1. `editorial` (**Tạp chí**) — Chữ số lớn kiểu báo chí, phút và ngày viết bằng câu tiếng Việt tự nhiên.
  2. `dotmatrix` (**Chấm**) — Ngôn ngữ Nothing OS, lưới chấm SVG thật, một chấm đỏ làm điểm nhấn.
  3. `gilded` (**Kim ấn**) — Dark fantasy, hoa văn kim loại vàng, đồng hồ ấn mặt trời.
  4. `cockpit` (**Buồng lái**) — Cyberpunk HUD, nét mảnh 1 px, vòng chân trời, biểu đồ hệ thống thật.
  5. `touge` (**Đèo đêm**) — Phong cách xe JDM, đồng hồ vòng tua redline, biển số, công-tơ-mét.
  6. `hanami` (**Anh đào**) — Bố cục poster anime, chữ dọc, vệt cọ và cánh hoa.
  7. `flap` (**Bảng lật**) — Bảng tàu lật lá cơ học, chỉ lật ô thay đổi.
  8. `cassette` (**Băng cát-xét**) — Cuộn băng lo-fi, hai kim VU, nhãn băng keo giấy.
  9. `ephemeris` (**Lịch sao**) — Bản đồ thiên văn, thước sao đồng, quỹ đạo.
  10. `dive` (**Dưới nước**) — Mặt đồng hồ lặn, bong bóng khúc xạ, ngấn nước.
  11. `popcut` (**Giấy cắt**) — Nghệ thuật cắt dán báo, chữ nổi phá cách.
  12. `washi` (**Mực và giấy**) — Thủy mặc Nhật Bản, vòng mực, chữ dọc thanh thoát.
- **Đủ 27 loại widget cho mọi họ**: Đồng hồ, Giờ thế giới, Ngày tháng, Lịch tháng, **Lịch âm**, Đếm ngược, Tiến độ năm, Đang phát (Spotify/SMTC), Đĩa than, Lời bài hát (karaoke), Sóng nhạc, Thời tiết, Dự báo, Hệ thống (CPU/RAM/GPU), Mạng, Ổ đĩa, Pin, Chuột/Bàn phím, Chữ tự do, Ảnh tự do, Ghi chú, Việc cần làm (Todo), Thói quen (Habit), Pomodoro, Trích dẫn, La bàn mặt trời, Trạng thái.
- **14 hiệu ứng chữ & chuyển động**: `sheen`, `decrypt`, `blur-reveal`, `gradient-flow`, `spotlight`, `glitch`, `scanline`, `ember`, `audio-pulse`, `breathe`, `ink-bleed`, `flicker`, `type-on`, `float`.
- **Chỉnh trực tiếp ngoài màn hình**: Kéo thả, bắt dính, phóng to/thu nhỏ, xoay, đổi chiều ngang/dọc ngay trên desktop (`Ctrl + Alt + E`).

### 4. 100 Bộ Cảnh Đồng Bộ & Bảng Điều Khiển "Phòng Tối"
- **100 bộ cảnh chia 9 bộ sưu tập** (Anime, Cyberpunk, Dark Fantasy, JDM, Nhật Bản, Thiên nhiên, Tối giản, Trầm, Vũ trụ): bấm 1 lần là đồng bộ trọn bộ Hình nền + Bố cục Widget + Bảng màu + Taskbar, có nút Hoàn tác / Làm lại.
- **Tìm nhanh `Ctrl + K`**: Gõ không dấu vẫn tìm ra mọi bộ cảnh, hình nền, widget hay cài đặt.

### 5. An Toàn Hệ Thống & Chơi Game
- **Không đụng vào game chống gian lận**: Mặc định loại trừ *League of Legends*, *VALORANT* và các game có anti-cheat. Dịch vụ chống gian lận luôn bị chặn tuyệt đối.
- **Không sửa file hệ thống Windows**.
- **Lưu cấu hình riêng** tại `%APPDATA%\meomaybe7`, không đè lên bản cũ (6.x).

---

## Cách cài đặt và sử dụng

### Cách 1: Tải file ZIP dựng sẵn (Khuyên dùng)

1. Tải file **`meomaybe-7.0-Win10-x64.zip`** (~85 MB) tại mục [**Releases**](https://github.com/kienbd060108-tech/meomaybe/releases/latest).
2. **Giải nén toàn bộ file ZIP** ra một thư mục (⚠️ **không** chạy trực tiếp bên trong cửa sổ xem trước ZIP).
3. Chọn 1 trong 2 cách chạy:
   - **Cài tự động (Khuyên dùng)**: Bấm đúp **`CaiDat-meomaybe-7.bat`**. File sẽ tự copy app vào `%LOCALAPPDATA%\Programs\meomaybe7`, tạo lối tắt **"meomaybe 7"** ngoài Desktop và mở app luôn.
   - **Chạy ngay (Portable)**: Mở thư mục `meomaybe/` và bấm đúp **`meomaybe.exe`**.
4. **Cảnh báo SmartScreen của Windows**: Vì là app cá nhân chưa mua chữ ký số, Windows có thể hiện màn hình xanh *"Windows protected your PC"*. Bạn bấm **More info** → **Run anyway** để chạy.
5. Lần đầu mở, app chưa thay đổi gì trên máy — hãy chọn 1 bộ cảnh bất kỳ để bắt đầu trải nghiệm!

> **Lưu ý nếu đang dùng bản 6.x cũ:** Hãy bấm phải biểu tượng meomaybe 6.x ở khay hệ thống chọn Thoát hẳn trước khi mở bản 7.0 (hai bản không chạy song song).

### Phím tắt dùng hằng ngày

| Phím tắt | Chức năng |
|---|---|
| `Ctrl + Shift + M` | Mở hoặc ẩn bảng điều khiển |
| `Ctrl + Alt + E` | Bật/tắt chế độ chỉnh widget trực tiếp trên desktop (bấm `Esc` để xong) |
| `Ctrl + K` | Tìm nhanh mọi thứ trong bảng điều khiển (gõ không dấu được) |
| Nút `X` cửa sổ | Chỉ ẩn xuống khay hệ thống |
| Chuột phải icon ở khay → *"Tắt hẳn và trả Windows về như cũ"* | Tắt hoàn toàn và trả desktop về mặc định |

### Khi cần khôi phục Windows về nguyên bản

Nếu taskbar, hình nền hoặc cửa sổ có biểu hiện lạ:
- Bấm đúp file **`Khoi-phuc.bat`** (trong `%LOCALAPPDATA%\Programs\meomaybe7` hoặc thư mục `meomaybe/`), **hoặc** chạy lệnh:
  ```powershell
  meomaybe.exe --restore
  ```
Thao tác này chỉ trả Windows về như cũ, **không xóa** cấu hình hay thư viện ảnh của bạn.

---

## Công nghệ sử dụng (Tech Stack)

- **Ngôn ngữ**: Rust (backend) + TypeScript / Svelte 5 (giao diện)
- **Framework**: Tauri 2 (thay Electron, nhẹ và tiết kiệm RAM hơn rất nhiều)
- **Đồ họa taskbar**: `tiny-skia` (vẽ vector 2D bằng CPU, không tốn GPU)
- **API Windows**: `windows` crate `0.62` kết hợp `hook/meomaybe-hook.dll` (C++, tự gỡ khi mất nhịp tim)
- **Yêu cầu hệ thống**: Windows 10 x64 (build 19041 trở lên) + WebView2 Runtime (hầu hết máy Windows 10 cập nhật đều có sẵn)

---

## Giới hạn hiện tại & Góp ý cải thiện

- Một số giới hạn đến từ chính Windows 10 (không chỉnh được bán kính làm mờ của Acrylic, cửa sổ chạy quyền Administrator không cho app thường đổi độ mờ, nhiệt độ CPU cần driver riêng nên để trống thay vì hiện số giả).
- Đổi vị trí taskbar sang cạnh khác sẽ khởi động lại `explorer.exe` (đóng các cửa sổ thư mục đang mở).
- Hình nền tĩnh tốn rất ít tài nguyên (~0,6% CPU khi đo thử), còn hình nền sống có nhiều hạt (mưa, cánh hoa) sẽ tốn CPU/GPU hơn (~12–15% khi chưa có tăng tốc GPU).
- Một số tình huống thực tế như nhiều màn hình khác DPI, Spotify/âm thanh đặc thù hoặc tương thích khi chơi các game khác nhau vẫn cần cộng đồng test thêm.

💬 **Rất mong nhận được góp ý từ bạn!**  
Vì đây là sản phẩm làm phục vụ cá nhân nên còn nhiều thiếu sót — hãy mở [**Issue**](https://github.com/kienbd060108-tech/meomaybe/issues) để báo lỗi, đánh giá trải nghiệm hoặc đề xuất tính năng mới nhé!
