// The night over the user's city: the bright stars at their catalogued places (J2000, right ascension in hours,
// declination in degrees, magnitude), turned by sidereal time. Good to a fraction of a degree, a chart needs no more.
import { app } from '../../lib/state.svelte'
import { polar } from '../kit/draw'

type Star = [ra: number, dec: number, mag: number]
export interface Figure { name: string; stars: Star[]; lines: number[][] }
export const FIGURES: Figure[] = [
  { name: 'Lạp Hộ', stars: [[5.92, 7.4, .5], [5.42, 6.35, 1.6], [5.53, -.3, 2.2], [5.6, -1.2, 1.7], [5.68, -1.94, 1.7], [5.24, -8.2, .1], [5.8, -9.67, 2.1], [5.59, 9.93, 3.4]], lines: [[7, 0, 4, 3, 2, 1, 7], [2, 5], [4, 6], [5, 6]] },
  { name: 'Đại Hùng', stars: [[13.79, 49.3, 1.9], [13.4, 54.9, 2.2], [12.9, 55.96, 1.8], [12.26, 57, 3.3], [11.9, 53.7, 2.4], [11.03, 56.4, 2.4], [11.06, 61.75, 1.8]], lines: [[0, 1, 2, 3, 4, 5, 6, 3]] },
  { name: 'Tiểu Hùng', stars: [[2.53, 89.3, 2], [17.54, 86.6, 4.4], [16.77, 82, 4.2], [15.73, 77.8, 4.3], [16.29, 75.8, 4.9], [15.35, 71.8, 3], [14.85, 74.2, 2.1]], lines: [[0, 1, 2, 3, 4, 5, 6, 3]] },
  { name: 'Tiên Hậu', stars: [[1.91, 63.7, 3.4], [1.43, 60.2, 2.7], [.945, 60.7, 2.2], [.675, 56.5, 2.2], [.15, 59.15, 2.3]], lines: [[0, 1, 2, 3, 4]] },
  { name: 'Thiên Hạt', stars: [[16, -22.6, 2.3], [16.09, -19.8, 2.6], [15.98, -26.1, 2.9], [16.49, -26.4, 1], [16.6, -28.2, 2.8], [16.84, -34.3, 2.3], [16.87, -38, 3], [16.91, -42.4, 3.6], [17.2, -43.2, 3.3], [17.62, -43, 1.9], [17.79, -40.1, 3], [17.71, -39, 2.4], [17.56, -37.1, 1.6]], lines: [[1, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [2, 0]] },
  { name: 'Sư Tử', stars: [[10.14, 12, 1.4], [10.12, 16.8, 3.5], [10.33, 19.8, 2], [10.28, 23.4, 3.4], [9.88, 26, 3.9], [9.76, 23.8, 3], [11.24, 20.5, 2.6], [11.82, 14.6, 2.1], [11.24, 15.4, 3.3]], lines: [[5, 4, 3, 2, 6, 7, 8, 0, 1, 2]] },
  { name: 'Thiên Nga', stars: [[20.69, 45.3, 1.25], [20.37, 40.3, 2.2], [19.51, 27.96, 3.1], [20.77, 33.97, 2.5], [19.75, 45.1, 2.9]], lines: [[0, 1, 2], [3, 1, 4]] },
  { name: 'Thiên Cầm', stars: [[18.62, 38.8, 0], [18.75, 37.6, 4.3], [18.83, 33.4, 3.5], [18.98, 32.7, 3.2], [18.91, 36.9, 4.3]], lines: [[0, 1, 2, 3, 4, 1]] },
  { name: 'Thiên Ưng', stars: [[19.77, 10.6, 2.7], [19.85, 8.9, .8], [19.92, 6.4, 3.7], [19.42, 3.1, 3.4], [19.09, 13.9, 3], [20.19, -.8, 3.2]], lines: [[0, 1, 2], [4, 1, 5], [1, 3]] },
  { name: 'Song Tử', stars: [[7.58, 31.9, 1.6], [6.73, 25.1, 3], [6.38, 22.5, 2.9], [7.76, 28, 1.1], [7.34, 22, 3.5], [6.63, 16.4, 1.9]], lines: [[2, 1, 0, 3, 4, 5]] },
  { name: 'Kim Ngưu', stars: [[5.44, 28.6, 1.65], [4.6, 16.5, .85], [4.33, 15.6, 3.6], [4.01, 12.5, 3.4], [5.63, 21.1, 3], [3.79, 24.1, 2.9]], lines: [[0, 1, 2, 3], [4, 1], [5, 2]] },
  { name: 'Ngự Phu', stars: [[5.28, 46, .1], [5.99, 44.9, 1.9], [5.99, 37.2, 2.6], [5.44, 28.6, 1.65], [4.95, 33.2, 2.7]], lines: [[0, 1, 2, 3, 4, 0]] },
  { name: 'Đại Khuyển', stars: [[6.38, -17.96, 2], [6.75, -16.7, -1.46], [7.14, -26.4, 1.8], [6.98, -28.97, 1.5], [7.4, -29.3, 2.4]], lines: [[0, 1, 2, 3], [2, 4]] },
  { name: 'Tiểu Khuyển', stars: [[7.66, 5.2, .4], [7.45, 8.3, 2.9]], lines: [[0, 1]] },
  { name: 'Mục Phu', stars: [[13.91, 18.4, 2.7], [14.26, 19.2, -.05], [14.75, 27.1, 2.4], [15.26, 33.3, 3.5], [15.03, 40.4, 3.5], [14.53, 38.3, 3], [14.53, 30.4, 3.6]], lines: [[0, 1, 2, 3, 4, 5, 6, 1]] },
  { name: 'Xử Nữ', stars: [[13.42, -11.2, 1], [12.69, -1.45, 2.7], [13.04, 10.96, 2.8], [13.58, -.6, 3.4]], lines: [[0, 1, 2], [0, 3, 2]] },
  { name: 'Nhân Mã', stars: [[18.1, -30.4, 3], [18.35, -29.8, 2.7], [18.47, -25.4, 2.8], [18.76, -27, 3.2], [18.92, -26.3, 2], [19.12, -27.7, 3.3], [19.04, -29.9, 2.6], [18.4, -34.4, 1.8]], lines: [[0, 1, 2, 3, 4, 5, 6, 7, 1], [0, 7], [3, 6]] },
  { name: 'Phi Mã', stars: [[23.08, 15.2, 2.5], [23.06, 28.1, 2.4], [.14, 29.1, 2.1], [.22, 15.2, 2.8], [21.74, 9.9, 2.4], [1.16, 35.6, 2], [2.07, 42.3, 2.1]], lines: [[4, 0, 1, 2, 3, 0], [2, 5, 6]] },
  { name: 'Anh Tiên', stars: [[3.41, 49.9, 1.8], [3.14, 40.96, 2.1]], lines: [[0, 1]] },
  { name: 'Nam Thập Tự', stars: [[12.52, -57.1, 1.6], [12.44, -63.1, .8], [12.8, -59.7, 1.25], [12.25, -58.7, 2.8]], lines: [[0, 1], [2, 3]] },
  { name: 'Bán Nhân Mã', stars: [[14.66, -60.8, -.3], [14.06, -60.4, .6]], lines: [[0, 1]] },
  { name: '', stars: [[6.4, -52.7, -.7], [22.96, -29.6, 1.2], [1.63, -57.2, .5]], lines: [] },
]
export const ZODIAC = ['Bạch Dương', 'Kim Ngưu', 'Song Tử', 'Cự Giải', 'Sư Tử', 'Xử Nữ', 'Thiên Bình', 'Thiên Yết', 'Nhân Mã', 'Ma Kết', 'Bảo Bình', 'Song Ngư']

const rad = Math.PI / 180
const days = (d: Date) => d.getTime() / 864e5 + 2440587.5 - 2451545
const here = () => app.snap?.prefs.weather ?? { lat: 21.0285, lon: 105.8542 }
/** Where the sun stands on the ecliptic, degrees from the spring point. */
export const sunLon = (d: Date) => { const n = days(d), g = (357.529 + .98560028 * n) * rad; return (((280.459 + .98564736 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) % 360) + 360) % 360 }
/** Moon on the ecliptic, main terms only (about a degree). */
const moonAt = (d: Date): [number, number] => { const n = days(d); return [218.316 + 13.176396 * n + 6.289 * Math.sin((134.963 + 13.064993 * n) * rad), 5.128 * Math.sin((93.272 + 13.22935 * n) * rad)] }
const E = 23.439 * rad
const equator = (lon: number, lat = 0): [number, number] => { const l = lon * rad, b = lat * rad; return [Math.atan2(Math.sin(l) * Math.cos(E) - Math.tan(b) * Math.sin(E), Math.cos(l)) / rad / 15, Math.asin(Math.sin(b) * Math.cos(E) + Math.cos(b) * Math.sin(E) * Math.sin(l)) / rad] }
/** Local sidereal time in hours. */
export const sidereal = (d: Date) => (((18.697374558 + 24.06570982441908 * days(d) + here().lon / 15) % 24) + 24) % 24
/** Chart point for a star, looking up: north at the top, east on the left. Null below the horizon. */
function chart(ra: number, dec: number, lst: number, R: number): [number, number] | null {
  const f = here().lat * rad, h = (lst - ra) * 15 * rad, d = dec * rad
  const alt = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h))
  if (alt < 0) return null
  const az = Math.atan2(-Math.sin(h), Math.tan(d) * Math.cos(f) - Math.sin(f) * Math.cos(h))
  return polar(0, 0, (90 - alt / rad) / 90 * R, -az / rad)
}
const size = (mag: number, k: number) => Math.max(.9, (4.6 - mag) * k)
export const dot = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`
/** Engraver's star: long thin points that give a bright star its size without a blob. */
export const spike = (x: number, y: number, r: number, n = 4, waist = .13) => { let d = ''; for (let i = 0; i < n * 2; i++) { const p = polar(x, y, i % 2 ? r * waist : r, i * 180 / n); d += `${i ? 'L' : 'M'}${p[0]} ${p[1]}` } return d + 'Z' }

/** Everything above the horizon now, as a few paths. */
export function heaven(d: Date, R: number) {
  const lst = sidereal(d)
  let stars = '', bright = '', lines = ''
  const names: { x: number; y: number; name: string }[] = []
  for (const f of FIGURES) {
    const p = f.stars.map(s => chart(s[0], s[1], lst, R))
    p.forEach((q, i) => { if (!q) return; const m = f.stars[i][2]; if (m < 1.3) bright += spike(q[0], q[1], size(m, 3.1), 4, .2); stars += dot(q[0], q[1], size(m, .95)) })
    for (const l of f.lines) for (let i = 1; i < l.length; i++) { const a = p[l[i - 1]], b = p[l[i]]; if (!a || !b) continue; const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, g = Math.min(8, n * .2), u = (b[0] - a[0]) / n * g, v = (b[1] - a[1]) / n * g; lines += `M${(a[0] + u).toFixed(1)} ${(a[1] + v).toFixed(1)}L${(b[0] - u).toFixed(1)} ${(b[1] - v).toFixed(1)}` }
    if (f.name && f.stars.length > 4 && p.every(Boolean)) { const x = p.reduce((s, q) => s + q![0], 0) / p.length, y = Math.max(...p.map(q => q![1])); names.push({ x, y: y + 17, name: f.name }) }
  }
  let ecliptic = '', pen = false
  for (let l = 0; l <= 360; l += 4) { const q = chart(...equator(l), lst, R); if (q) { ecliptic += `${pen ? 'L' : 'M'}${q[0]} ${q[1]}`; pen = true } else pen = false }
  const sun = chart(...equator(sunLon(d)), lst, R), moon = chart(...equator(...moonAt(d)), lst, R)
  const clear = (n: { x: number; y: number }) => [sun, moon].every(b => !b || Math.hypot(b[0] - n.x, (b[1] - n.y) * 2) > 60) && Math.hypot(Math.abs(n.x) + 36, n.y) < R - 8
  return { stars, bright, lines, ecliptic, names: names.filter(clear), sun, moon }
}
/** One constellation drawn flat inside a w×h box: the points, and the order in which its main line runs. */
export function figureIn(f: Figure, w: number, h: number) {
  const c0 = f.stars[0][0], pts = f.stars.map(([ra, dec]): [number, number] => { let a = ra - c0; if (a > 12) a -= 24; if (a < -12) a += 24; return [-a * 15 * Math.cos(dec * rad), -dec] })
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), k = Math.min(w / (Math.max(...xs) - x0 || 1), h / (Math.max(...ys) - y0 || 1))
  const dx = (w - (Math.max(...xs) - x0) * k) / 2, dy = (h - (Math.max(...ys) - y0) * k) / 2
  return pts.map(([x, y], i) => ({ x: +((x - x0) * k + dx).toFixed(1), y: +((y - y0) * k + dy).toFixed(1), r: size(f.stars[i][2], 1.5), mag: f.stars[i][2] }))
}
/** The same words always pick the same constellation. */
export const pick = (s: string, from: Figure[]) => from[[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % from.length]
/** Shading strokes of an engraved ball: chords that thicken away from the light. */
export function hatch(r: number, step: number, from: number) { let d = ''; for (let y = -r + step; y < r; y += step) { const x = Math.sqrt(r * r - y * y); d += `M${(from * x).toFixed(1)} ${y.toFixed(1)}H${x.toFixed(1)}` } return d }
