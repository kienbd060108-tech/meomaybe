import { curve, polar, seeded } from '../kit/draw'
type P = [number, number]
const f = (n: number) => n.toFixed(1)
/** One pull of a round brush along `at` (t 0..1): a bundle of hairs that land together and run dry one after another. */
export function pull(at: (t: number) => P, w: number, seed = 1, o: { hairs?: number; dry?: number; steps?: number; swell?: (t: number) => number } = {}) {
  const { hairs = 15, dry = .5, steps = 24, swell = () => 1 } = o, rnd = seeded(seed)
  let d = ''
  for (let i = 0; i < hairs; i++) {
    const u = i / (hairs - 1) - .5, e = Math.abs(u) * 2, a = rnd() * .012 + e * e * .018, b = 1 - rnd() * rnd() * dry * .55 - e ** 3 * .035, thin = rnd() * dry * 1.5, wob = rnd() * 6
    const l: string[] = [], r: string[] = []
    for (let s = 0; s <= steps; s++) {
      const t = a + (b - a) * s / steps, [x, y] = at(t), [p, q] = at(Math.min(1, t + .004)), [m, n] = at(Math.max(0, t - .004)), len = Math.hypot(p - m, q - n) || 1, nx = -(q - n) / len, ny = (p - m) / len
      const k = swell(t), off = u * w * k + Math.sin(t * 9 + wob) * w * .012, h = w / hairs * .95 * k * Math.max(.12, 1 - Math.max(0, t - .4) / .6 * thin) * (s === 0 || s === steps ? .2 : 1)
      l.push(`${f(x + nx * (off - h))} ${f(y + ny * (off - h))}`); r.push(`${f(x + nx * (off + h))} ${f(y + ny * (off + h))}`)
    }
    d += `M${l.join('L')}L${r.reverse().join('L')}Z`
  }
  return d
}
export const straight = (x0: number, y0: number, x1: number, y1: number, bow = 0) => (t: number): P => { const n = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.sin(Math.PI * t) * bow; return [x0 + (x1 - x0) * t + (y1 - y0) / n * k, y0 + (y1 - y0) * t - (x1 - x0) / n * k] }
/** The circle done in one breath: starts low on the left, `sweep` degrees round, never quite a circle. */
export const enso = (r: number, w: number, from: number, sweep: number, seed: number) => pull(t => polar(0, 0, r * (1 + .025 * Math.sin(t * 5 + 1) - .03 * t), from + sweep * t), w, seed, { hairs: 17, dry: .8, steps: Math.max(10, Math.round(sweep / 4.5)), swell: t => 1.12 - .42 * t })
/** A far ridge: straight falls between peaks, roughened, closed at the foot. */
export function ridge(peaks: P[], foot: number, seed: number, rough = 3) {
  const rnd = seeded(seed); let d = `M${f(peaks[0][0])} ${foot}L${f(peaks[0][0])} ${f(peaks[0][1])}`
  for (let i = 1; i < peaks.length; i++) { const [a, b] = peaks[i - 1], [c, e] = peaks[i], n = Math.max(2, Math.round(Math.hypot(c - a, e - b) / 9)); for (let k = 1; k <= n; k++) { const t = k / n; d += `L${f(a + (c - a) * t)} ${f(b + (e - b) * t + (k < n ? (rnd() - .5) * rough * 2 : 0))}` } }
  return d + `V${foot}Z`
}
/** Blot with a soft, uneven rim. */
export const blot = (r: number, seed: number, n = 14, k = .07) => { const rnd = seeded(seed); return curve(Array.from({ length: n }, (_, i) => polar(0, 0, r * (1 + (rnd() - .5) * k), i * 360 / n)), true) }
/** Bamboo leaf. */
export const leaf = (x: number, y: number, a: number, l: number, w = .17) => { const [p, q] = polar(x, y, l, a), [m, n] = polar(x, y, l * .36, a), [c, s] = polar(0, 0, l * w, a + 90); return `M${x} ${y}Q${f(m + c)} ${f(n + s)} ${p} ${q}Q${f(m - c)} ${f(n - s)} ${x} ${y}Z` }
export const wave = (x0: number, x1: number, y: number, amp: number, len: number, shift: number) => { let d = ''; for (let x = x0; x <= x1; x += 6) d += `${d ? 'L' : 'M'}${x} ${f(y - amp * Math.sin((x + shift) / len * 2 * Math.PI) - amp * .3 * Math.sin((x + shift) / len * 4 * Math.PI + 1))}`; return d }

const DIGIT = '〇一二三四五六七八九'
export function kanji(n: number): string { if (n < 10) return DIGIT[n]; const t = Math.floor(n / 10), u = n % 10; return (t > 1 ? DIGIT[t] : '') + '十' + (u ? DIGIT[u] : '') }
export const DAYS = '日月火水木金土'
export const SIGN: Record<string, string> = { clear: '晴', partly: '晴', cloudy: '曇', fog: '霧', drizzle: '雨', rain: '雨', showers: '雨', sleet: '雪', snow: '雪', storm: '雷', unknown: '空' }
