// Drawing helpers for the taskbars that live in the wallpaper. Everything is in screen pixels of a desktop whose bar is 40 high:
// x runs 0..W, y runs TOP..H, and the bar itself is the last 40 rows. `lay` sets the stage before a drawing is made or shown.
export const H = 1080, TOP = 780, BAR = 40, CY = H - BAR / 2, TAU = Math.PI * 2
/** Width of the desktop, and how many canvas pixels one of ours is. */
export let W = 1920, K = 1
/** Start and the apps as they stand: x is the middle, `on` 2 in front, 1 open, 0 closed. */
export let cells = []
/** Middle and half width of that row; left edge of the tray; middle of the free place for a clock beside it. */
export let mid = 960, half = 216, tx = 1740, kx = 1676
/** Whether Windows' own icons have to be drawn too: true in previews. */
export let demo = false
export let ink = '#fff'
/** t 10:49, h 10, m 49, d Thứ năm 24.12, s d without the weekday, n hours as a number for hands. */
export const now = { t: '', h: '', m: '', d: '', s: '', w: '', n: 0 }
const DAY = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
export function lay(o) {
  ({ W, K, cells, tx, demo, ink } = o)
  const a = cells[0]?.x ?? W / 2, z = cells.at(-1)?.x ?? W / 2
  mid = (a + z) / 2; half = (z - a) / 2 + 24; kx = tx - 64
  const d = o.date, p = v => String(v).padStart(2, '0')
  Object.assign(now, { h: p(d.getHours()), m: p(d.getMinutes()), w: DAY[d.getDay()], s: `${p(d.getDate())}.${p(d.getMonth() + 1)}`, n: d.getHours() + d.getMinutes() / 60 }); now.t = `${now.h}:${now.m}`; now.d = `${now.w} ${now.s}`
}
/** How far x is outside the row of apps, or outside row, clock and tray: decoration that would sit behind signs asks this first. */
export const out = x => Math.abs(x - mid) - half
export const free = (x, pad = 0) => out(x) > pad && (x < kx - 56 - pad || x > W - 4)
/** A place for a clock on the left, or beside the tray when the apps stand there. */
export const left = (x, room) => cells.length && cells[0].x - 24 < x + room ? kx : x
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
export const noise = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) }
export const fbm = (x, y = 0) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .28 + noise(x * 4.3 + 3, y * 4.3) * .17
export const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)))
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
export const sheet = () => { const c = document.createElement('canvas'); c.width = Math.round(W * K); c.height = Math.round((H - TOP) * K); const g = c.getContext('2d'); g.scale(K, K); g.translate(0, -TOP); return [c, g] }
export const layer = f => { const [c, g] = sheet(); f(g); return c }
export const put = (g, c) => g.drawImage(c, 0, TOP, W, H - TOP)
export const grad = (g, x0, y0, x1, y1, ...s) => { const l = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([o, c]) => l.addColorStop(o, c)); return l }
export const glow = (g, x, y, r, c, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, rgb(c, a)); l.addColorStop(.35, rgb(c, a * .42)); l.addColorStop(1, rgb(c, 0)); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2) }
export const path = (g, p, close) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath() }
export const smooth = (g, p, close) => { g.beginPath(); const n = p.length; if (close) { g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2) } } else { g.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[n - 1]) } }

const ICON = {
  start(g, c) { g.fillStyle = c; for (const [x, y] of [[-9, -9], [.8, -9], [-9, .8], [.8, .8]]) g.fillRect(x, y, 8.2, 8.2) },
  folder(g) { g.fillStyle = '#d99a1c'; g.beginPath(); g.roundRect(-12, -9, 11, 6, 1.5); g.fill(); g.fillStyle = grad(g, 0, -7, 0, 9, [0, '#ffdc74'], [1, '#f6b93a']); g.beginPath(); g.roundRect(-12, -6.5, 24, 16, 1.5); g.fill(); g.fillStyle = '#3f8fd6'; g.beginPath(); g.roundRect(-6, 3, 12, 6.5, 1); g.fill() },
  web(g) { const a = ['#e34a3a', '#f7c52b', '#33a457']; a.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 12, -Math.PI * .83 + i * TAU / 3, -Math.PI * .83 + (i + 1) * TAU / 3); g.fill() }); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 5.8, 0, TAU); g.fill(); g.fillStyle = '#3b7de8'; g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); g.fill() },
  chat(g) { g.fillStyle = '#5a68ee'; g.beginPath(); g.roundRect(-12, -10, 24, 18, 7); g.fill(); g.beginPath(); g.moveTo(3, 7); g.lineTo(9, 12); g.lineTo(9, 5); g.fill(); g.fillStyle = '#fff'; for (const x of [-4.6, 4.6]) { g.beginPath(); g.ellipse(x, -1, 2.3, 2.9, 0, 0, TAU); g.fill() } },
  music(g) { g.fillStyle = '#22c25c'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.strokeStyle = '#0d2114'; g.lineCap = 'round'; [[-4, 7, 2.5], [0, 5.8, 2.1], [3.8, 4.6, 1.7]].forEach(([y, w, l]) => { g.lineWidth = l; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - 3, w, y + 1.2); g.stroke() }) },
  game(g) { g.fillStyle = '#20364f'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.strokeStyle = '#dfe8f0'; g.lineWidth = 2; g.beginPath(); g.arc(4, -4, 3.6, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 2); g.lineTo(-3, 5); g.lineTo(2, -1); g.stroke() },
  note(g) { g.fillStyle = '#7f52e6'; path(g, [[-3, -12], [8, -7], [10, 4], [2, 12], [-8, 7], [-9, -3]], 1); g.fill(); g.fillStyle = '#b79bff'; path(g, [[-3, -12], [2, 0], [2, 12], [-8, 7], [-3, 1]], 1); g.fill() },
  mail(g) { g.fillStyle = '#1b6fc4'; g.beginPath(); g.roundRect(-12, -8.5, 24, 17, 2); g.fill(); g.strokeStyle = '#d8ecff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-11, -7); g.lineTo(0, 2); g.lineTo(11, -7); g.stroke() },
  shop(g) { g.fillStyle = '#f3f5f7'; g.beginPath(); g.roundRect(-11, -7, 22, 18, 3); g.fill(); g.strokeStyle = '#f3f5f7'; g.lineWidth = 2; g.beginPath(); g.arc(0, -7, 4.6, Math.PI, 0); g.stroke(); [['#f25022', -5.4, -2.6], ['#7fba00', .5, -2.6], ['#00a4ef', -5.4, 3.2], ['#ffb900', .5, 3.2]].forEach(([c, x, y]) => { g.fillStyle = c; g.fillRect(x, y, 4.9, 4.9) }) },
}
export const icons = g => { if (demo) for (const c of cells) { g.save(); g.translate(c.x, CY); (ICON[c.k] ?? ICON.note)(g, ink); g.restore() } }
// Tray signs, drawn by Windows in one ink.
export const tray = g => {
  if (!demo) return
  const x = tx + 16, y = CY
  g.save(); g.strokeStyle = g.fillStyle = ink; g.lineWidth = 1.4; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x - 4, y + 2); g.lineTo(x, y - 2); g.lineTo(x + 4, y + 2); g.stroke()
  for (const r of [3.5, 7, 10.5]) { g.beginPath(); g.arc(x + 30, y + 5, r, -Math.PI * .75, -Math.PI * .25); g.stroke() } g.beginPath(); g.arc(x + 30, y + 5, 1.4, 0, TAU); g.fill()
  path(g, [[x + 53, y - 2.5], [x + 56, y - 2.5], [x + 60, y - 6], [x + 60, y + 6], [x + 56, y + 2.5], [x + 53, y + 2.5]], 1); g.fill(); for (const r of [4, 7.5]) { g.beginPath(); g.arc(x + 60, y, r, -.8, .8); g.stroke() }
  g.font = "400 12px 'Segoe UI',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VIE', x + 98, y)
  g.beginPath(); g.roundRect(x + 126, y - 6, 15, 11, 1); g.moveTo(x + 130, y + 5); g.lineTo(x + 130, y + 9); g.lineTo(x + 134, y + 5); g.stroke()
  g.restore()
}
/** Sets whose bar is light behind the tray. */
export const PALE = ['canh-24', 'canh-32', 'canh-38', 'canh-39', 'canh-47', 'mm-mot-net-tron', 'mm-dan-chim-bao-tran', 'mm-hiep-si-muc']
export const APPS = [['start', 0], ['folder', 1], ['web', 2], ['chat', 1], ['music', 1], ['game', 0], ['note', 1], ['mail', 0], ['shop', 0]]
export const text = (g, s, x, y, font, c, al = 'left') => { g.font = font; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y) }
// The wallpaper itself, row by row, pushed about like water.
export const water = (g, img, y0, y1, amp, t, map = y => y, rows = 1) => { for (let y = y0; y < y1; y += rows) { const k = (y - y0) / (y1 - y0), dx = (Math.sin(y * .52 + t * 1.7) * .6 + Math.sin(y * .21 - t * 1.1) * .4) * amp * (.25 + k); g.drawImage(img, 0, clamp(map(y), 0, H - 2), W, rows, dx, y, W, rows) } }
