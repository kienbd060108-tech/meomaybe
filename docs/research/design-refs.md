# Visual design references: widgets, wallpaper, taskbar

Viewed 2026-12-23 with a cloud browser. Sizes and line weights are **estimates from scaled screenshots**, not source values. Videos were seen as single frames, so motion notes come from page text only. Rules are our proposals, not claims by the authors.

**Seen:** 1, 3–8, 10 (preview or hero images), 11–16. **9:** the Dribbble profile returned 404; the same designer's Behance work was viewed instead. **2 not seen:** lifehacker.com.au is on this environment's blocked-site list; no other route was tried.

## 1. Columbina character clock (Rainmeter)
https://www.deviantart.com/marigoldinfirmary/art/Columbina-Character-Clock-for-Rainmeter-1382310553

**On screen (351×277):** character on the right half with a faint offset ghost copy. Left, no plate, on a navy gradient (#1F3A66→#2F5588): "5:34", "Sat 19", "SEP 2026" in a high-contrast display serif. Cap heights about 36 / 37 / 27 px (ratio 1.4:1). Time is indented past the date; a ~60 px gap drops month and year to the bottom. Ice #EAF2FF, violet #8A82D0, crimson #8E1F4F. No rules or lines.

- Character skin: art in one half, text in the other, no plate; one swappable image per skin.
- A quiet serif stack can keep a ≤1.5:1 ratio if it staggers left edges to follow the art.

## 2. Lifehacker AU article
Not seen. No conclusions.

## 3. Steam: Nissan GT-R R34 (Visualdon)
https://steamcommunity.com/sharedfiles/filedetails/?id=2951143760

**On screen (static preview):** car low, centre-left, filling the lower two thirds; dark tunnel above with a diagonal light line. No widgets or text. Charcoal #1E1C20, silver #C8C8D0, blue #2A1FC0, cyan #5AA8D8, small red/green/yellow signals. Page text: 3840×2160, 60 fps loop.

- Each wallpaper declares a "safe zone" (here the dark upper left) where widgets dock by default.
- Keep saturated accents to small areas so widget text stays dominant.

## 4. Steam: Honda NSX I (UWU)
https://steamcommunity.com/sharedfiles/filedetails/?id=3528851083

**On screen:** pure black poster, content in the middle ~60%. Huge heavy italic "NSX" with texture fill, brush katakana overlapping it, vertical kanji and track outline top left; boxed date module (1 px white, big "18") top right; car centre; arc tachometer-style clock bottom left; chequer divider; microtext (title:microtext ≈15–20:1). Black, white, grey #555, violet #7A0E8C. Page text: audio responsive; hazards blink with sound, high beams at 18:00. A commenter read the time wrong from the gauge clock.

- Poster mode: one giant word, one overlapping script layer, one boxed data module, 1 px borders, one accent.
- A gauge clock must also show plain digits.
- Tie small wallpaper details to audio and time of day.

## 5. Dribbble sci-fi collection
https://dribbble.com/albemala/collections/4998389-Sci-Fi-Futuristic-UIs

**On screen (4 shots):** (a) violet tilted dashed rings with one white warning triangle (#14092E, #7B5CC8); (b) 8×3 grid of ~70 px radial gauges, 1 px rings, teal/orange/red; (c) Richard Falcema's Tokyo Metro: black, three columns, big "C7" over ~7 px bilingual list (≈3:1), white time chips, outlined line roundels, dot progress; (d) teal photo, orange wide caps in a 1 px frame with corner nodes and cross grid.

- Stats: repeat one gauge primitive on a strict grid; change only hue and value.
- Lists: time in a filled chip, source as a coloured ring, name in plain white.
- One bright focal object per composition; everything else thinner and dimmer.

## 6. Contra: Cinematic UI Exploration (Alex Prokhorov)
https://contra.com/p/bsWEBZms-cinematic-ui-exploration

**On screen:** phone profile; portrait with cyan/magenta rim light in the top ~65%; solid grey bottom sheet (#5F5F5F, ~20 px top radius, grabber); 22 px name vs 12 px secondary (1.8:1); full-width purple #9B78EC button; inline bold number + small label; ~16 px margins; slate blue #5F6F8E surround.

- Media widget: art on top ~65%, solid sheet below; no text over faces.
- One accent, used on the primary action only.

## 7. Neptali Cisneros HUDs (Design You Trust)
https://designyoutrust.com/2026/04/the-superb-futuristic-hud-designs-that-power-blockbuster-games-and-hollywood-films-by-neptali-cisneros/

**On screen (first images):** grainy photos with tiny tracked mono annotations (cap ≈8 px on ~995 px width, under 1%) in short stacks, left and right aligned; thin 1 px corner brackets ~80 px tall; spaced 3×3 lettering bottom centre; pale blue #AECFD8, maroon block, two red dots as the only accent. No large type.

- "Annotation" layer: 3–4 line mono stacks, 0.2em tracking, anchored beside subjects and corners.
- Frame with corner brackets instead of panels; add faint grain.

## 8. Star Citizen RSI ship UI (Z-Design)
https://www.deviantart.com/z-design/art/Star-Citizen-Roberts-Space-Industries-Ship-UI-359807242

**On screen:** 1 px blue outer frame with short thick white bars top and bottom, dot grid; three columns (ship viewer with icon stack, spec tiles and slot rows, description). 1 px curved leader lines join ship hardpoints to rows. Title ~20 px vs ~5–6 px (≈4:1). #06101F, #1E78C8, #3BA0E8, white; chamfered tabs.

- Two weights only: 1 px structure, thick short bars as anchors.
- Chamfered corners for tabs and taskbar segments; dot grid at very low alpha.
- Keep our smallest text ≥11 px; this 5 px text is unreadable.

## 9. Loris Stavrinides: Diablo IV web experience
https://www.behance.net/gallery/160472463/Diablo-IV-Web-Experience

**On screen:** near black, centred axis; ~14 px serif caps heading with 7 px tracked sans kicker and 12 px rule; 1 px × 60 px vertical hairline before a section; partial white ring marker with tracked label; skull crest plaque on a full-width moulding; eight bronze medallions joined by 1 px lines and rings. #050505, bone #CFC8BC, red #9B1C1C, bronze #7A6030.

- Gothic header: tracked sans kicker (0.5x heading) + serif caps + 12 px rule.
- Ornament goes on the centre crest and dividers; text areas stay empty black.

## 10. Fab: grimdark ARPG UI kit (ZSS Game Lab; listed as AI-generated)
https://www.fab.com/listings/4cb4d214-d928-41f9-bcc8-6988841c6af9

**On screen:** full-width top rail with three parchment labels; flat #1D1A18 panels in 2–4 px iron frames with corner brackets; rarity-coloured 1 px slot borders; bottom HUD with two globes (~8% of width each) flanking eight key-capped slots and a thin orange XP bar. Listing mentions 9-slice scaling.

- Taskbar skin: ornate end caps (orbs: CPU/RAM), app slots between, 2 px progress line on top.
- Ship frames as 9-slice with plain interiors; tint bars by token.

## 11. Retro digital dashboards (Daniel Lazo)
https://www.behance.net/gallery/149293877/Retro-Digital-Dashboards

**On screen:** 80s LCD dashes on black, one hue each (amber/yellow-green #C8D040 with orange-red labels, or green); big curved segmented bar, seven-segment digits with leading zeros ("052"), tiny labels, faint unlit segments, soft bloom; separate curve and info modules.

- Draw unlit segments at ~8% alpha under lit ones; fixed-width digits with padding.
- One hue per theme; bloom only on lit elements.

## 12. BMW digital cluster (The Drive)
https://www.thedrive.com/news/this-independent-bmw-mechanic-built-a-cooler-digital-dash-than-bmw-itself

**On screen:** black dials, pale cyan #A8E8F8 ticks; major ticks ~3x minor; segmented yellow-to-orange #E05A18 redline outside the ticks; large green "N" low inside the tach; numerals ~4x sublabels. Article quotes the builder on avoiding needle lag and on boot time.

- CPU gauge: major ticks 3x minor length, danger zone as outer blocks, one big state glyph inside.
- Needles update at display rate with minimal smoothing; show instantly at login.

## 13. Split-flap: FlipOff
https://github.com/ceevaa-ai/flip/blob/main/screenshot.png

**On screen:** #1C1C1E board, ~22×6 tiles of ~23 px, ~3 px gaps, mid split line, bold white caps centred, blank tiles visible; accents #FFC800, #FF2D00, #AA00FF, #00FFD5, #00AAFF. README: only changed tiles animate, staggered, one sound per change.

- Fixed grid, gap = tile/8, blanks drawn.
- Animate only changed cells with a column stagger; colour only during the flip.

## 14. Nothing OS widgets (Beebom)
https://gadgets.beebom.com/guides/best-nothing-os-widgets

**On screen:** bare dot-matrix caps date + weather, two lines; white REC pill with red dot; yellow note; dark #15151A card with four rows of dot progress (filled, one red "now", hollow) and %; black LED-matrix square; large radii (~25–50% of height). Black, white, red #E0243C, one user colour.

- Time-progress widget: year/month/day/hour dot rows, red only for "now".
- Mix plate-less text with solid tiles on one snapping grid.

## 15. Cassette / Walkman players
https://dribbble.com/shots/5099677-Walkman-Music-Player-UI · https://dribbble.com/jandro83/collections/1725568-Boombox

**On screen:** Emmertsen: off-white landscape, narrow left column (artist, date, thin progress with times, three round buttons); right three quarters: pink/blue/cyan slanted stripes, huge "WALK·MAN" wordmark (≈4:1 to artist), dark cassette. Also in the collection: a beige deck with reels and five labelled piano keys; stacked cassettes as a queue.

- Media skin: controls in a calm left quarter, the "object" in the rest.
- Reels spin while playing; queue shown as offset cards behind.

## 16. Anime key visual (Kyoto Animation, 二十世紀電氣目録)
https://animatetimes.com/news/details.php?id=1774751995

**On screen (~0.71 portrait):** giant antagonist face in the top third, protagonists centre, title in the bottom ~20%: two lines of heavy red mincho #B8231F (each ~9–10% of height, half width), gold starburst across one glyph, thin gold-brown subtitle ~35% size; large white vertical catchphrase down the right edge; pale wash behind the title; tiny copyright.

- Lyrics/quote widget: current line huge and optionally vertical at an edge, translation at 35%.
- Secure contrast with a soft local wash, not a box.

## 10 rules across all references

1. No plate by default; use a soft radial wash (~12% black or white) only where contrast fails.
2. Pick a ratio per skin: calm 1.5:1, UI 2–4:1, poster ≥15:1.
3. Palette = ground + text + one accent; extra hues only for data categories.
4. Structure in 1 px lines; 2–4 px reserved for frames and anchors.
5. Frame with brackets, rules and alignment before boxes.
6. Concentrate ornament at corners, crests and taskbar ends; keep reading areas plain.
7. Wallpapers carry safe-zone and focal-point metadata; widgets never cover faces or cars.
8. Stylised readouts (gauge, dots, flaps) keep an exact digit nearby.
9. Motion shows state changes only: changed digits, playing reels, audio pulses; respect reduced motion.
10. Minimum 11 px text at 100% scaling; scale decoration separately from text.
