<div align="center">

# meomaybe

Wallpaper, widgets, custom taskbars and screen-edge effects for Windows.

[Download the latest release](https://github.com/kienbd060108-tech/meomaybe/releases/latest) · [Báo lỗi](https://github.com/kienbd060108-tech/meomaybe/issues)

![meomaybe preview](docs/previews/widget-editor.jpg)

</div>

meomaybe is a Windows desktop customisation app. Its interface is Vietnamese. A scene can change the wallpaper, widgets, taskbar drawing, clock, Start menu and edge light together.

## Highlights

| Area | Included |
| --- | --- |
| Bộ cảnh | 201 ready-made scenes, including 60 new scenes with wallpaper-matched taskbar icon frames. |
| Wallpaper | Still images, live scenes, looping media, online catalogue items and user-owned images. |
| Widgets | Clock, calendar, lunar calendar, weather, music, system status, notes, tasks, habits, Pomodoro, quotes, text, images and more. |
| Taskbar | Scene-matched drawings, icon frames, glass, pills, floating layouts, borders, tray controls and Windhawk-inspired styles. |
| Screen edge | Animated shapes, light trails, motifs, glow, motion and desktop-only mode. |
| Start menu | Custom layouts, search, pinned apps and wallpaper-aware materials. |
| Multi Display | Select a monitor directly on the display map. Each monitor can keep its own scene, wallpaper, widgets and taskbar settings. |
| Community | A private-server sharing panel for wallpapers and scenes. It is marked `(not working)` in the navigation until a hosted community service is available. |

## Screenshots

### Widget editor

![Widget editor](docs/previews/widget-editor.jpg)

### Multi Display

![Multi Display map](docs/previews/multi-display.jpg)

Select a monitor on the map, then open Bộ cảnh, Hình nền, Widget or Taskbar. The editor loads that monitor's saved settings. Returning to another monitor loads its own settings.

### Wallpaper-matched taskbar frames

![Taskbar frame preview](docs/previews/taskbar-frames.jpg)

The 60 new scenes have custom icon frames derived from each scene's colours and ornament style. The frame follows the actual Windows icon positions and keeps the original click targets.

### Community panel

![Community panel](docs/previews/community.jpg)

The current community mode uses a separate private server. One trusted machine runs the server, and other app installations connect with its address and access code. A future hosted service can use the same app panel.

## Supported devices

| Device | Support |
| --- | --- |
| Windows 10 64-bit | Supported. |
| Windows 11 64-bit | Supported. Drawn taskbar overlays the system taskbar and keeps tray interaction. |
| Laptop with an external monitor | Supported in Extend mode. |
| Desktop with two HDMI/DisplayPort monitors | Supported in Extend mode. |
| Multiple monitors with different resolutions or positions | Supported. Each monitor keeps a stable saved profile when possible. |
| Duplicate display mode | Windows exposes one display surface, so Multi Display has only one selectable screen. |
| ARM Windows | Not included in this release. |
| macOS and Linux | Not supported. |

The release requires WebView2. Most current Windows 10 and Windows 11 installations already include it.

## Install

1. Download the ZIP from [Releases](https://github.com/kienbd060108-tech/meomaybe/releases/latest).
2. Extract it to its own folder.
3. Run `CaiDat-meomaybe-7.bat`.
4. Open Bộ cảnh and choose a scene.

To restore Windows after a problem, run `Khoi-phuc.bat` from the installation folder. The app keeps its settings under `%LOCALAPPDATA%\\Programs\\meomaybe7` and its user data under the meomaybe user folder.

## Daily controls

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+M` | Show or hide the control panel |
| `Ctrl+Alt+E` | Edit widgets directly on the desktop |
| `Ctrl+K` | Search app settings |

Close the control window to keep meomaybe running in the tray. Use the tray menu to stop the app and restore Windows settings.

## Community server

The release contains a separate server package. Run `Chay-may-chu.bat` on one trusted Windows machine, then enter its address and access code in Cộng đồng. The server stores shared images and scenes locally.

This package is intended for a trusted LAN. It uses HTTP and a shared access code. Do not expose it directly to the public Internet. Use a VPN or an HTTPS reverse proxy for remote access.

## Build from source

```sh
cd ui
npm ci
cd ..
cargo build --release -p meomaybe
```

The source build needs Rust, Node.js and the Windows build tools. The prebuilt release is the easiest way to try the app.

## Privacy and safety

- meomaybe does not modify game memory or inject into anti-cheat processes.
- The Windows taskbar and Start integration can be disabled from the tray menu.
- Community uploads should contain only images and scene data you have permission to share.
- Do not commit access codes, private paths, personal screenshots or server credentials.

## Credits and licenses

The repository includes third-party notices where required. Wallpaper and character rights remain with their respective creators. Check the `licenses` folder and each asset's attribution before redistributing media.

## Tiếng Việt

meomaybe là app tuỳ biến desktop Windows với hình nền, widget, taskbar, menu Start, viền sáng và Multi Display.

- Có 201 bộ cảnh, trong đó 60 bộ mới có khung icon taskbar riêng theo màu và phong cách hình nền.
- Bấm trực tiếp vào màn hình trên bản đồ Multi Display để chọn màn đang chỉnh.
- Mỗi màn có thể giữ bộ cảnh, hình nền, widget và taskbar riêng.
- Hỗ trợ laptop xuất màn ngoài và máy bàn dùng hai màn qua HDMI hoặc DisplayPort khi Windows ở chế độ Extend.
- Có kho máy chủ riêng để chia sẻ hình nền và bộ cảnh.
- Cộng đồng đang hiển thị `(not working)` cho đến khi có máy chủ online được vận hành.

Hãy xem phần [Install](#install), [Supported devices](#supported-devices) và [Community server](#community-server) trước khi cài.

