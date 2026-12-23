# HUD plan: "phòng tối"

One window, three places, always the same: the **picture** you are making (stage), the **prints** to choose from (filmstrip), the **object** you touched (inspector). Sections only change which object is in the inspector and which prints lie on the strip.

```
1240 × 780
┌ meomaybe  Bộ cảnh  Hình nền  Widget  Taskbar  Kính app  Windhawk   [Tìm…  Ctrl K]  ‹ ↶ ↷ ⚙  – × ┐ 44
│                                                             │ Taskbar                     (on) │
│    ┌───────────────────────────────────────────────┐        │ Đảo kính giữa màn hình           │
│    │                                               │        │ Căn        [Trái|Giữa|Phải]      │
│    │   the desktop, 16:9, live                     │        │ Chiều cao  ───●──────  44 px     │
│    │                                               │        │ Độ đậm     ─────●────  55 %      │
│    │         ▂▂▂▂▂ drawn taskbar ▂▂▂▂▂             │        ├──────────────────────────────────┤
│    └───────────────────────────────────────────────┘        │ Vị trí      Dưới, cách mép 6 px  │
│    Đang dùng "Đèo đêm"            [Cả màn hình | Taskbar]   │ Hình dáng   Dock nổi, bo 16 px   │
│─────────────────────────────────────────────────────────────│ Chất liệu   Kính mờ              │ open row:
│ Kiểu taskbar                                     Mở kho     │  ▫ ▫ ▫ ▫ ▫ ▫ ▫   màu ── độ đậm   │ one at a time
│ ▭ ▭ ▭ ▭ ▭ ▭ ▭                                               │ Viền        Sợi mảnh             │
└─────────────────────────────────────────────────────────────┴──────────────────────────────────┘
   ~64 %                                                         36 %, 360 to 480 px
```

* **Mở kho** lifts the strip over the stage as a contact sheet (260 ms). The inspector stays.
* **Signature**: the print in use is marked the way photographers mark a contact sheet, one hand-drawn loop of grease pencil in the accent colour. Nothing else in the window is decorated.
* **Camera**: in Taskbar and Windhawk the stage moves in on the bar (a 44 px bar is 17 px tall at full view), and moves back for everything else.
* **Hover = xem thử, click = dùng, toast = hoàn tác.** The same rule for sets, pictures, families, bar styles, Windhawk styles.
* **One home per setting.** Bộ cảnh lists what a set contains and links to the home of each part; it never repeats the controls.
* Failures speak: every `call` goes through `act()`, which shows the core's own Vietnamese sentence.

| section | object in the inspector | strip | rows |
|---|---|---|---|
| Bộ cảnh | the set in use, or the one under the pointer | sets by collection | Lưu, Bộ của bạn, Nhập và xuất |
| Hình nền | the picture | same style | Màu và tông, Phủ thời tiết, Chiều sâu, Hình động, Từng màn hình, Tự đổi hình, Khi nào đứng hình, Màu lấy từ hình |
| Widget | all layers, or one widget | families | Nội dung, Vị trí, Kích thước, Màu, Phông, Hiệu ứng, Bố cục |
| Taskbar | the bar | 24 bar styles | Vị trí, Hình dáng, Chất liệu, Viền, Hoạ tiết, Dấu app, Ẩn bớt, Sóng nhạc, Chibi, Vệt chuột |
| Kính app | all apps, or one app | open windows, with search | App đã chọn, Tự đặc lại, App được bảo vệ |
| Windhawk | the style under the pointer or in use | 44 + fusions | Trên Windows 10, Windhawk trên máy, Nhập và xuất |
| Bánh răng | the machine | Windows tools | Phím tắt, Khởi động, Cửa sổ này, Sao lưu, Khoá API, Trả lại Windows, Giới thiệu |

## Against "Not allowed"
cream + serif + terracotta: no, neutral from the wallpaper hue. Near-black + acid green: no. Identical rounded cards: prints are square, rows are hairlines, no cards. Gradient text, glow, purple-blue gradients: none on the HUD. Tracked caps eyebrows: none, sentence case only. Emoji: none, Phosphor SVGs. "WORD, fragment" labels and middle dots: none, summaries are phrases. Sidebar: none.

## Running it
Against the real core: `node src/hud/dev/seed.mjs /tmp/hud-data` (adds stand-in sets only while `data/themes` is empty), `MM_PORT=7711 MM_DATA=/tmp/hud-data cargo run -p mm-dev -- --demo`, `npx vite --config src/hud/dev/vite.config.mjs`. Then `python3 src/hud/test/test_hud.py` and `python3 src/hud/test/shots.py`. No mock code exists in the UI.
