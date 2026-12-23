# Design direction

The client is one person: a Vietnamese student who loves anime, JDM cars, dark fantasy and cyberpunk, plays League of Legends, listens to Spotify, and wants his desktop to look like a finished poster, not like an app with boxes on it. He has rejected: rectangular cards, straight-line frames, recoloured templates, slanted shapes that do not match their text, clipped text, HUDs that show every slider at once.

## Idea
**The desktop is a poster, meomaybe is the darkroom.** Widgets are typography and small instruments that belong to the picture. The control window works like a photo editor: your real desktop in miniature on the light table, a filmstrip of prints under it, and one inspector for the thing you touched.

## HUD ("phòng tối")
- 1240×780 frameless, min 1000×640. No sidebar. One thin top line: wordmark, six section words, search field (Ctrl+K), undo/redo, minimise, close.
- Sections: **Bộ cảnh** (themes), **Hình nền**, **Widget**, **Taskbar**, **Kính app**, **Windhawk**; "Máy & cài đặt" sits behind the gear at the end. Chibi and mouse trail are objects on the stage, edited from Taskbar and Bộ cảnh.
- Left ~64 %: **the stage**, a live miniature of the desktop at the true aspect ratio (the same scene code scaled down, plus a drawn taskbar). Clicking the wallpaper, a widget, the bar or a chibi selects it and the inspector shows that object. This replaces menus.
- Under the stage: **the filmstrip**, prints for the current section (themes, wallpapers, faces, bar styles). "Mở kho" lifts the strip into a full contact sheet over the stage for browsing 1,000+ items, virtualised.
- Right ~36 %: **the inspector**. Shows the object's name, 3 to 5 controls that matter most, then closed rows (`Vị trí`, `Chất liệu`, `Viền`…). Only one row is open at a time; an opened row shows its current value in words while closed ("Giữa, cách mép 6 px").
- Colour: neutral so the picture is the only colour. Surfaces are computed in OKLCH from the wallpaper's hue: chroma ≤ 0.015, lightness ladder .17 / .21 / .26 / .32 (dark) or .97 / .93 / .88 (light). Accent = palette accent, used only for the selected thing and the primary action. No gradients, no glow, no glass on the HUD itself.
- Type: Onest, one family. 13 px body, 15 px object name, 11.5 px minimum. Sentence case. No all-caps labels, no letterspaced eyebrows, no middle dots, no arrows on buttons, no mono data labels.
- Edges: 1 px hairlines and value steps, radius 6 on controls, 0 on prints (photographs have square corners). Not everything is a rounded card.
- Motion: answers actions only. 140 ms ease-out for state, 220 ms `cubic-bezier(.2,.8,.2,1)` for opening rows; sheet lift 260 ms. Stage updates immediately while dragging a slider.
- Honest limits: a control Windows 10 cannot honour is disabled with one short sentence saying why.

## Widgets: families, not skins
A family is an art direction with its own typefaces, construction, ornament, and motion. A widget kind inside a family is composed by hand, not a recoloured box. No family draws a filled rectangle behind content unless the object it imitates is a physical thing (split-flap housing, cassette, ticket, dashboard).
Rules for all: intrinsic size (text never cut), min 4.5:1 contrast through a local soft veil or outline derived from the wallpaper region, one dominant element per layout at 4–8× the smallest text, optical alignment to a shared edge, idle motion ≤ 1 element per layout.

### Flagship families (must be superb first)
1. **`editorial` "Tạp chí"** (Nothing/Editorial, TIMELESS, Tanjiro). Imbue (tall didone) numerals at 200–320 px with Hanken Grotesk text at 15–18 px. Hour as figure, minutes in Vietnamese words ("mười hai phút"), date as a sentence ("Thứ tư, 23 tháng 12, mùng 4 tháng Mười một"). Weather as a sentence. No lines, no boxes.
2. **`dotmatrix` "Chấm"**: Nothing-OS language. Handjet (round elements) and a true SVG dot grid; one red dot as the only colour; circular dials made of dots; dot-density bars.
3. **`gilded` "Kim ấn"** (dark fantasy, Tarnished). Cormorant SC + Grenze Gotisch; gold drawn as a three-stop metal gradient on real SVG filigree (hand-built acanthus paths, wax seal, thorn vine), black radial wash behind text. Health-bar style stats, item-description style quotes, sigil clock.
4. **`cockpit` "Buồng lái"** (cyberpunk, FUI). Saira (width axis 75–125) and Chakra Petch; hair ticks, arcs, registration marks, leader lines attached to real data; two colours max; a horizon/compass ring clock, telemetry traces that show real history.
5. **`touge` "Đèo đêm"** (JDM). Big Shoulders + Big Shoulders Stencil italicised by skew on the type only; tachometer clock (hours on the dial, red zone at night), odometer digits rolling, plate-number date, decal stack, LCD boost for CPU/RAM.
6. **`hanami` "Anh đào"** (anime key visual). Dela Gothic One and Potta One display, vertical Japanese decoration in Shippori Mincho (kanji only), Vietnamese vertical setting, brush-cut colour blocks, petals, name-plate of a character card, manga speed lines.
### Second wave
7. `flap` split-flap station board (Barlow Condensed on physical flaps). 8. `cassette` lofi vinyl/tape/paper label (Shantell Sans, Podkova). 9. `ephemeris` star chart, thin constellation geometry (Jura, Cormorant). 10. `dive` underwater instrument, lens-refraction bubbles, dive-watch bezel (Onest, Lexend). 11. `popcut` cut-paper pop (Dela Gothic One, Jaro). 12. `bauhaus` primary geometry (Unbounded, Lexend). 13. `terminal` CRT phosphor (VT323, JetBrains Mono). 14. `washi` ink and paper Japan (Cormorant, Charm, Shippori kanji). 15. `nixie` glowing tubes on brass (Red Rose). 16. `tonal` soft Material blobs coloured from the wallpaper (Geologica). 17. `cathedral` stained glass and tracery (Grenze). 18. `botanic` pressed plants and herbarium labels (Newsreader, Playpen).

Widget kinds: clock, worldclock, date, month, lunar, countdown, year, media, vinyl, lyrics, visualizer, weather, forecast, system, network, disks, battery, peripherals, text, image, note, todo, habit, pomodoro, quote, compass, status.

## Taskbar
Material first, then edge, then one ornament. Edge light is asymmetric (top brighter), never a uniform hard rectangle. Ornaments grow from the ends of the bar or of an island, never repeat as wallpaper across it. Eyes are vector, drawn at device resolution, blink irregularly, and look at the pointer.

## Not allowed (generic tells)
Cream + serif + terracotta; near-black + acid green; identical rounded cards; gradient text; uppercase tracked eyebrows; glow on everything; purple-blue gradients; emoji as icons; "WORD — fragment" labels.
