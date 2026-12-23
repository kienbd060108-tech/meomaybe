# Reference repo study (shallow clones, read-only, nothing executed)

**Windows 10 caveat:** the Windhawk guide styles Windows 11's XAML taskbar. Win10's taskbar has no such XAML tree, so `windhawk-themes.json` is a visual-target catalogue, not a porting recipe. GPL/AGPL/NC repos below: take ideas, copy no code.

## lively (GPL-3.0)
Paths under `src/Lively/`.

**WorkerW attach** (`Lively/Core/WinDesktopCore.cs`)
1. Find `Progman`. "Raised desktop" (24H2+) = Progman has `WS_EX_NOREDIRECTIONBITMAP`.
2. `SendMessageTimeout(progman, 0x052C, 0xD, 0x1, SMTO_NORMAL, 1000)`.
3. `EnumWindows`: on the window with a `SHELLDLL_DefView` child, take `FindWindowEx(NULL, thatWindow, "WorkerW")`.
4. Raised: instead `workerW = FindWindowEx(progman, NULL, "WorkerW")`.
5. Classic: `SetParent(wp, workerW)`. Raised: add `WS_CHILD`, then `WS_EX_LAYERED` + `SetLayeredWindowAttributes(alpha 255)` (before parenting; Godot fails otherwise), `SetParent(wp, progman)`, `SetWindowPos(wp, DefView, NOMOVE|NOSIZE|NOACTIVATE)`, and force WorkerW to `HWND_BOTTOM` if it is not Progman's last child.
6. Per monitor: place at screen bounds, `MapWindowPoints(wp, workerW)`, attach, re-position with mapped coordinates.
7. Never refresh with `SPI_SETDESKWALLPAPER` when raised (destroys WorkerW).
8. Recover: WinEvent `EVENT_OBJECT_DESTROY` on WorkerW; `TaskbarCreated` + changed explorer PID (DPI changes also send it); session unlock. A second crash within the timeout closes all wallpapers.

**WebView2 input** (`Views/WindowMsg/RawInputMsgWindow.xaml.cs`, `Lively.Common/Helpers/InputUtil.cs`, `Core/Wallpapers/WebWebView2.cs`): Raw Input with `RIDEV_INPUTSINK`, position from `GetCursorPos`, `PostMessageW` of `WM_MOUSEMOVE`/button messages to host → `Chrome_WidgetWin_0` → `Chrome_WidgetWin_1`, coordinates monitor- or span-local. Clicks/keys only when foreground is Progman/desktop WorkerW; moves optionally always. Wheel is not forwarded.

**Pause rules** (`Core/Suspend/Playback.cs`, `Lively.Common/Helpers/WindowUtil.cs`): 500 ms timer (WinEvent location changes judged too noisy). Order: lock, RDP, optional battery/battery saver; app rules; then coverage. Default "grid": pause if any window is zoomed, one covers ≥95 % of the work area, or uncovered 50 px tiles ≤5 %. Window filter drops cloaked, iconic, tool, transparent, untitled windows. Game-mode option uses `SHQueryUserNotificationState == QUNS_RUNNING_D3D_FULL_SCREEN`. Per-display or all. Audio only on desktop.

**How it pauses** (`Lively.Player.WebView2/Form1.cs`): stdin JSON suspend/resume; `DebugActiveProcess` freezes the D3D render subprocess; optionally `video,audio.pause()`; calls page hook `livelyWallpaperPlaybackChanged({IsPaused})`. Video: mpv IPC `set_property pause`.

**Avoid:** the debugger-attach freeze (thread-affine, looks like malware, triggers `ProcessFailed`). Use `IsVisible=false` + `TrySuspend` (requires invisibility), keeping a last-frame bitmap.

## Seelen-UI (AGPL-3.0)
- One Tauri window per widget with presets (`src/background/widgets/webview/mod.rs`): all `transparent`, `visible(false)` until ready; Desktop = `always_on_bottom`, Overlay = `always_on_top`, both `focusable(false)`, `skip_taskbar`, `shadow(false)`; DWM transitions disabled. Dock/bar reserve space via `SHAppBarMessage` on a dedicated queue thread, re-registered after `TaskbarCreated` (`webview/windows.rs`).
- Performance: `lazy: true` popups (`src/static/widgets/*/metadata.yml`); game mode destroys every webview (`widgets/manager.rs`); separate GPU / no-GPU (`--in-process-gpu --disable-gpu`) arg sets, each with its own `data_directory`; `--disk-cache-size=0`. Perf modes Disabled/Minimal/Extreme: fullscreen or game → Extreme; defaults battery Minimal, saver Extreme (`state/application/performance.rs`).
- Wallpaper (`src/ui/svelte/wallpaper-manager/state.svelte.ts`): pause when coverage >0.8, immediately; resume after 400 ms debounce; idle 3 min pauses; muted unless desktop focused.
- Attach (`widgets/wallpaper_manager/windows.rs`): set `WS_CHILDWINDOW`, strip `WS_EX_WINDOWEDGE|APPWINDOW|ACCEPTFILES` (tao adds them), `SetParent`, before any Tauri style call (`index.ts`). Repaint only DefView.
- **Avoid:** its blanket flags `--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `CalculateNativeWinOcclusion` off: hidden widgets keep costing CPU.

## end-4/dots-hyprland (GPL-3.0)
Under `dots/.config/quickshell/ii/`.
- **Colour** (`scripts/colors/generate_colors_material.py`, `scheme_for_image.py`): resize to 128 px → `QuantizeCelebi(128)` → `Score` → seed. Auto scheme: Hasler–Süsstrunk colourfulness <40 → neutral, else tonal-spot. Terminal colours harmonised to seed (0.8, max 100°).
- **Roles** (`modules/common/Appearance.qml`): layers 0–4 = background, surfaceContainerLow, surfaceContainer, …High, …Highest; text onBackground/onSurfaceVariant/onSurface; hover = 90 % base + 10 % on-colour, active 80/20; tooltip inverseSurface; scrim 50 % alpha. Auto transparency: x=(S+L)/2 of the 1-colour wallpaper quantise, `0.5768x²−0.759x+0.2896`, clamp 0–0.22 (−0.12 in light).
- **Least-busy placement** (`scripts/images/least_busy_region.py`, caller `modules/ii/background/widgets/AbstractBackgroundWidget.qml`): grayscale; scale to screen (fill=max ratio, Lanczos) and centre-crop; summed-area tables of I and I²; slide a 300×300 box, stride 10, inside 200 px padding; variance = ΣI²/n − (ΣI/n)²; keep first minimum (`mostBusy` keeps max). Return centre; widget = centre×wallpaperScale − size/2. K-means (k=3) dominant colour in the box; text = primary at lightness 0.8 if that colour is dark, else 0.12. A second mode binary-searches the largest box with variance ≤ threshold.
- **Curves/durations** (CSS `cubic-bezier`): spatial fast (.42,1.67,.21,.90) 350 ms; default (.38,1.21,.22,1) 500; slow (.39,1.29,.35,.98) 650; effects (.34,.80,.34,1) 200; enter (.05,.7,.1,1) 400; exit (.3,0,.8,.15) 200; scroll (0,0,0,1) 200; resize 300 "emphasized" (two segments: (.05,0)(.133,.06)→(.167,.4), (.208,.82)(.25,1)→(1,1)). Press scale 1.05.
- **Avoid:** spawning Python/OpenCV per widget per wallpaper change. Do one pass in Rust; also its centre uses the unclamped size.

## zebar (GPL-3.0)
- Declarative manifest: `zOrder`, `transparent`, `focused`, presets (`anchor`, offsets, size, `monitorSelection`, `dockToEdge`), `privileges.shellCommands`, cache rules (`resources/starter/zpack.json`).
- Data providers keyed by config hash, shared by all widgets, last value replayed to late subscribers (`packages/desktop/src/providers/provider_manager.rs`).
- Sets size and position twice for mixed DPI (`widget_factory.rs`).
- **Avoid:** 4 s polling for monitor changes (`monitor_state.rs`); handle `WM_DISPLAYCHANGE`.

## eww (MIT)
- `defpoll` with `:interval`, `:initial`, `:run-while` (`docs/src/configuration.md`).
- `deflisten` streams a long-running process instead of polling (same file).
- **Avoid:** a custom config language (`crates/yuck`) when JSON + Svelte suffices.

## ags (GPL-3.0)
- `createSubprocess` starts on first subscriber, kills after last (`lib/process.ts`): apply to sensors.
- Updates only when the value changes (same file).
- **Avoid:** shell commands as the primary data API.

## yasb (MIT)
- One shared maximised-window tracker, runs only while followed; focus events plus 500 ms poll (`src/core/bar/maximized.py`).
- Auto-hide: 600 ms delay; hot zone at opacity 0.01 so it still receives the mouse (`bar/autohide.py`).
- Bar animation OutQuad in, InQuad out (`bar/animation.py`).
- **Avoid:** matching its built-in service breadth (`src/core/services`, dozens) before the core is stable.

## Sonder (CC BY-NC-SA, mostly 3.0, declared per `.ini`)
- One scale variable drives all geometry; scroll wheel resizes, floor 0.2, persisted (`Skins/Sonder/Time/Time_Horizontal.ini`).
- Shared variables/language includes (`@Resources/Variables.inc`).
- **Avoid:** persisting by full skin refresh; also NC licence bars reuse.

## nthing-ui (no licence file: all rights reserved)
- Nothing-style tokens: card F1F0F6, ink 1B1C1D, accent E2201F, radius 50 (`Clock/Clock 3/Clock 3.ini`).
- Several variants per widget, one settings page per widget (`Clock/`, `Settings/`).
- **Avoid:** fixed pixel coordinates and bundled fonts/assets.

## nt-rice (no licence file)
- A "rice" is a bundle: palette, backdrop rules, wallpaper, widgets (`README.md`, `configs/Azrael.wpth`): make themes cover all of these.
- Per-process/per-class backdrop rules with global default (README, MicaForEveryone block).
- **Avoid:** manual multi-app setup; apply a theme atomically.

## react-bits (MIT + Commons Clause: may ship inside an app; may **not** sell or redistribute components, alone, bundled or ported; so no user-facing "effect pack")
Under `src/content/`. Mostly raw WebGL; **AeroShards and ShapeWaves need WebGPU**. Lines are inferred from shader identifiers and `src/constants/Information.js`.

**Backgrounds**
- AcidSquares: glossy square field, two lights
- AeroShards: WebGPU glass-shard ribbons
- Antigravity: cursor-following dash particles
- Aurora: simplex-noise bands, OKLab ramp
- Balatro: iterated paint-swirl distortion
- Ballpit: lit physics spheres
- Beams: rippled glossy ribbons, Perlin
- ColorBends: warped colour bands (three.js)
- CRTWarp: curved plasma, scanlines, phosphor
- DarkVeil: small neural (CPPN) field
- Dither: fbm waves, Bayer quantise
- DotField: dot grid through cursor lens
- DotGrid: springy dots, shockwaves
- EvilEye: polar noise iris
- FaultyTerminal: hashed glyph cells, barrel
- Ferrofluid: ray-shaded spike heightfield
- FloatingLines: warped glowing sine lines
- FluxLines: noise-flow contour lines
- Galaxy: layered procedural stars
- GhostFibers: projected twisting fibre ribbons
- GradientASCII: gradient mapped to glyph atlas
- GradientBlinds: striped gradient, spotlight
- GradientWaves: raymarched wave surface
- Grainient: warped gradient plus grain
- GridDistortion: image displaced by grid
- GridMotion: CSS-transformed drifting tiles
- GridScan: ray-projected room, scan band
- Heatwave: noisy concentric arcs
- HoloMosaic: bevelled spectral tiles
- Hyperspeed: three.js road, instanced light trails
- Iridescence: iterative trig folds
- LetterGlitch: random glyph grid
- LightPillar: raymarched twisted column
- LightRays: angular noise shafts
- LightTunnel: comets along bent tunnel
- Lightfall: falling streaks in tunnel
- Lightning: fbm-warped bolts
- LineSpiral: perspective spiral strands
- LineWaves: bent parallel lines
- LiquidChrome: height-field slopes, studio lighting
- LiquidEther: velocity/pressure fluid sim
- MagicRings: pulsing SDF rings
- MagnetLines: segments rotating to cursor
- MicroSlats: fluid-driven slat wall
- MoltenMetal: folded caustic filaments
- NeonGlyphs: depth-plane glyph atlas
- Orb: noise-wobbled glowing ring
- ParticleRays: rays through slit aperture, dust
- Particles: 3D point sprites
- PatternWaves: halftone height-field
- PixelBlast: fbm thresholded by Bayer
- PixelSnow: layered pixel flakes
- Plasma: raymarched satin folds
- PlasmaWave: two traced ribbons
- Prism: raymarched glowing pyramid
- PrismaticBurst: raymarched spectral rays
- Radar: polar sweep with trail
- RippleGrid: grid lines displaced by ripples
- Scanner: interference lines, scan beam
- ShapeGrid: 2D-canvas tiled shapes
- ShapeWaves: WebGPU shapes sized by waves
- SideRays: corner-fanned shafts, motes
- Silk: warped fold shading, sheen
- SlicedWaves: waves cut into glow bars
- SoftAurora: 3D Perlin, cosine palette
- Threads: Perlin-displaced lines
- Topography: 3D contour-line terrain
- Waves: spring-deformed noise lines
- WebThreads: threads through pinch nodes

**Text animations**
- ASCIIText: waving text resampled to ASCII
- BlurText: staggered blur-to-sharp (Motion)
- CircularText: letters on rotating circle
- CountUp: spring-driven number
- CurvedLoop: marquee on SVG textPath
- DecryptedText: random glyphs resolve
- DepthText: stacked extrusion, pointer parallax
- EchoText: trailing ghost copies
- FallingText: letters/words with gravity
- FoldText: GSAP crease unfold
- FuzzyText: jittered canvas slices
- GlitchText: offset clipped colour copies
- GradientText: moving background-clip gradient
- MaskedHeading: mesh/image clipped to text
- ParticleText: particles sampled from glyph pixels
- RotatingText: 3D phrase flips
- ScrambledText: GSAP scramble near cursor
- ScrollFloat: scroll-tied letter float
- ScrollReveal: scroll-tied unblur
- ScrollVelocity: marquee speed follows scroll
- ShinyText: sweeping highlight gradient
- Shuffle: letter strips slide into place
- SplitFlapText: clipped flap halves
- SplitText: GSAP staggered entrance
- StrokeText: SVG stroke draw then fill
- TechText: letters become dashed outlines
- TextCursor: copies trail pointer
- TextLoop: seamless text along SVG path
- TextPressure: variable-font axes by distance
- TextType: typewriter with cursor
- TrueFocus: blur all but one word
- VariableProximity: font-variation by proximity
- WarpText: shader refraction of text texture

- **Avoid:** porting components that each own a WebGL context and rAF loop; use one scheduler with pause and DPR cap.

## WebGL-Fluid-Simulation (MIT) — `script.js`
- **Passes per step:** curl → vorticity confinement → divergence → clear pressure (×0.8) → Jacobi pressure ×20 → gradient subtract → advect velocity → advect dye. Input splats velocity, then dye (Gaussian).
- **Display:** bloom (soft-knee prefilter, blur down chain, additive up, final ×intensity) → sunrays (mask, radial, 1 blur) → composite with shading and dither.
- **Defaults:** SIM 128, DYE 1024 (mobile 512), DENSITY_DISSIPATION 1, VELOCITY_DISSIPATION 0.2, PRESSURE 0.8/20, CURL 30, SPLAT_RADIUS 0.25, SPLAT_FORCE 6000, SHADING, COLORFUL (speed 10), BLOOM 8 iterations, res 256, intensity 0.8, threshold 0.6, knee 0.7, SUNRAYS res 196, weight 1.0, transparent off. Colours: random HSV hue ×0.15. dt capped 0.016666.
- Half-float formats with fallback R→RG→RGBA.
- **Avoid:** simulating forever when idle; for trails, stop after dye fades, halve DYE, drop sunrays (transparent overlay).

## windows-11-taskbar-styling-guide (no licence file seen; one theme README declares MIT)
- Theme = `styleConstants` + `controlStyles[{target, styles}]`, YAML in each `Themes/*/README.md`: adopt tokens + selector/property rules.
- Recurring look: blur 5–30, radius 10–25, 1 px top-lit gradient border (`#50808080`→`#50404040`, e.g. `Themes/FrostyGlass`), separate dock and tray islands.
- Accent and light/dark come from theme resources, not fixed hex (`Themes/CleanSlate`).
- **Avoid:** layout by long computed-margin expressions against XAML element names (`Themes/NotchDock`, `DockLike`); brittle across builds.
- Full list (44): `windhawk-themes.json`.
