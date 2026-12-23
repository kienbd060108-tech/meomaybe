# Widgets

A widget is one entry of `look.widgets.layers` (type `Widget`). `kind` says what it shows, `face` which family draws it, `cut` which composition of that family. It has no size of its own: the content decides, times `scale`, so text is never cut.

## Parts
| path | what |
|---|---|
| `ui/src/scene/Stage.svelte` | wallpaper, particles, veil, widgets, edit tools |
| `ui/src/scene/Frame.svelte` | places one widget, picks ink and veil from the picture behind it, applies the effect |
| `ui/src/scene/Editor.svelte`, `Panel.svelte` | drag, snap, resize, rotate, layer list, the panel beside a widget |
| `ui/src/scene/showpieces.ts` | the five reference desktops as complete `Look`s, and `widget(kind, face, part)` |
| `ui/src/lib/data.svelte.ts` | every feed, time, lunar date, Vietnamese wording |
| `ui/src/faces/index.ts` | `faces[family].kinds[kind] = { component(), cuts, names }` |
| `ui/src/faces/kinds.ts` | kinds, default props, fields of the panel |
| `ui/src/faces/kit/` | `facts.ts` data for blocks, `draw.ts` geometry, `Edit.svelte` typed text, `Sung.svelte` karaoke, `moon.ts`, `fonts.ts` |

## Stage
`<Stage look mode='desktop'|'edit'|'mini' selected onselect onchange paused />`. Fills its parent. Units are 1920x1080, scaled by `min(w/1920, h/1080)`, anchored to the real edges.
- `mini` is still (no video, live pack, sound or particles) but can be clicked; with `onchange` it can also be dragged and resized.
- `onlayers(list)` receives duplicate, delete and reorder; by default they patch the live look. Pass your own when `look` is not the live one.
- `onready` fires once the first picture is decoded or known to be missing; `onleave` on Esc or "Xong".
- Particles: `petals rain snow embers bubbles dust stars fireflies`.
- Effects: `sheen decrypt blur-reveal gradient-flow spotlight glitch scanline ember audio-pulse breathe ink-bleed flicker type-on float`.

## Families
| id | name | clock cuts |
|---|---|---|
| `editorial` | Tạp chí | giờ lớn, câu giờ, đậm và mảnh |
| `dotmatrix` | Chấm | bảng chấm, mặt chấm, hai tầng |
| `gilded` | Kim ấn | ấn mặt trời, chữ gô-tích, lưỡi kiếm |
| `cockpit` | Buồng lái | thước phút, vòng chân trời, băng giờ |
| `touge` | Đèo đêm | vòng tua, công-tơ-mét, đề-can |
| `hanami` | Anh đào | áp phích, cột chữ Hán, vệt cọ |
| `flap` | Bảng lật | bốn lá lớn, bảng sảnh chờ, đồng hồ để bàn |
| `cassette` | Băng cát-xét | cuộn băng, hai kim VU, băng keo giấy |
| `ephemeris` | Lịch sao | bản đồ trời, thước sao đồng, quỹ đạo |
| `dive` | Dưới nước | mặt đồng hồ lặn, ngấn nước, hai giọt nước |
| `popcut` | Giấy cắt | bốn số cắt rời, chữ cắt báo, mặt giấy |
| `washi` | Mực và giấy | vòng mực, núi mực, cột dọc |

All 27 kinds exist in every family. `lyrics` always has cut 0 (one line) and 1 (stack); `text` 0 (display) and 1 (reading size).

## Props per kind
| kind | props |
|---|---|
| `worldclock` | `zones: [{ city, tz }]`, IANA zone names |
| `countdown` | `name`, `target` (`YYYY-MM-DD`) |
| `text`, `note` | `text`, line breaks kept |
| `quote` | `text`, `by` |
| `image` | `src`, `caption`, `size` (px at scale 1) |
| `todo` | `items: [{ text, done }]` |
| `habit` | `name`, `days: ['YYYY-MM-DD']` |
| `pomodoro` | `work`, `rest` (minutes), and its own `start`, `left`, `resting`, `round` |
| `status` | `text` |
| any | `pin: true` ties the widget to the picture instead of the screen; x, y are then picture coordinates |
| `clock` | `hollow: true` (gilded 0, empty centre), `inner: '#hex'` (touge 0, colour of the digits) |

Kinds not listed read no props. `compass` shows where the sun is for the user's city, computed from the clock: a PC has no compass.

## Rules for a face
- Colours: `var(--ink) --accent --accent2 --ground --muted`. Never a fixed text colour, unless the object itself is drawn (plate, paper, sticker).
- Sizes: `calc(17px * var(--t))` for text to read, `calc(260px * var(--d))` for display type and drawings (`--d` grows 40 % as fast as `--t`).
- Display type starts with `font-family: var(--font, 'Your Face')` so the user's font wins.
- Line height at least 1.1 where Vietnamese marks can appear. Digits only: `text-box: trim-both cap alphabetic` makes edges line up.
- Align with `var(--al)` (`start`, `center`, `end`, from the anchor).
- `orient: 'vertical'` sets `writing-mode: vertical-rl`. Use logical properties (`max-inline-size`, `margin-block-start`), and put `writing-mode: horizontal-tb` on dials and tables that must stay upright.
- Time: read `minute()`; `second()` only where seconds show. Nothing else may run a timer.
- A missing value prints `…` or a short sentence. Never a made-up number.
- In edit mode wrap typed text in `<Edit>`, and put `data-live` on controls so a click is not a drag.
- For the clip test: `data-roll` marks digits hidden on purpose, `data-copy` a decorative second copy of a text.
- Fonts without Vietnamese set digits, Latin decoration or kanji only, with `aria-hidden`.

## Adding a family
1. `faces/<id>/family.ts`: name, note, fonts, `load: () => import('./index')`, and the cut names of every kind. This file loads at start, so no components or CSS here.
2. `faces/<id>/index.ts`: import the font CSS (or your own `@font-face` for just the subsets used) and `type.css`; export `{ clock: Clock, date: Day, … }`. One component may serve several kinds and switch on `w.kind`.
3. Write the blocks first, then the kinds. `facts(w)` gives rows (`label value unit note frac hist`) for system, network, disks, battery, peripherals, worldclock, forecast; `figure(w)` gives one number (`big unit label note frac`) for countdown, year, battery, compass, pomodoro; `sky()` the weather; `line()` the lyric; `habit(w)` and `todos(w)` the lists.
4. Add it to `faces/index.ts`.

The shortest complete example is `editorial`. A minimal block:
```svelte
<script lang="ts">
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w }: FaceProps = $props()
</script>
{#each facts(w) as r}<p class="xx-txt">{r.label} <b class="xx-num">{r.value}</b> {r.unit}</p>{/each}
```

## Looking and testing
```
cd ui
npx vite --config src/scene/dev/vite.config.mjs        # port 5199, with a small stand-in for the core
/src/scene/dev/index.html?face=gilded&t=1.5&v=1&edit   # every kind of a family: text size, vertical, editable
/src/scene/dev/index.html?look=jdm&mode=edit           # a showpiece
python3 src/scene/dev/clip.py [family]                 # all kinds and cuts, sizes 1 and 1.5, both directions
```
The clip test fails when text is cut, leaves its widget or runs into other text, when a widget draws nothing, or when the console has an error.
