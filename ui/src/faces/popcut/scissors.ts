// Finds where the ink of real letters is and cuts paper round it. All lengths are hundredths of an em, y 0 is the base line.
import { polar, seeded } from '../kit/draw'
type P = [number, number]
let c: CanvasRenderingContext2D | undefined
const pen = (font: string) => { c ??= Object.assign(document.createElement('canvas'), { width: 260, height: 260 }).getContext('2d', { willReadFrequently: true })!; c.font = font; return c }
export const path = (p: P[]) => 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z'
export const widthOf = (text: string, font: string) => pen(font).measureText(text).width

/** Round a word or a line: the upper edge rides over marks and capitals, the lower one under tails and dots, in straight snips. */
export function round(text: string, font: string, m: number, seed: number): P[] {
  const g = pen(font), W = g.measureText(text).width, rnd = seeded(seed + 3), box: [number, number, number, number][] = []
  for (let i = 0; i < text.length; i++) if (text[i].trim()) { const x = g.measureText(text.slice(0, i)).width, b = g.measureText(text[i]); box.push([x - b.actualBoundingBoxLeft, x + b.actualBoundingBoxRight, -b.actualBoundingBoxAscent, b.actualBoundingBoxDescent]) }
  const from = Math.min(0, ...box.map(q => q[0])) - m, to = Math.max(W, ...box.map(q => q[1])) + m, xs = [from - rnd() * 4]
  while (xs.at(-1)! < to - 70) xs.push(xs.at(-1)! + 34 + rnd() * 42)
  xs.push(to + rnd() * 4)
  // A corner must clear every letter up to its neighbours, then the straight snip between two corners clears them all too.
  const edge = (k: number, side: 2 | 3) => { const a = (xs[k - 1] ?? xs[0]) - m, b = (xs[k + 1] ?? xs[k]) + m, near = box.filter(q => q[1] > a && q[0] < b).map(q => q[side]); return side === 2 ? Math.min(-46, ...near) - m - rnd() * 5 : Math.max(0, ...near) + m + rnd() * 5 }
  return [...xs.map((x, k): P => [x + (k && k < xs.length - 1 ? 0 : rnd() * 5 - 2.5), edge(k, 2)]), ...xs.map((x, k): P => [x + (k && k < xs.length - 1 ? rnd() * 24 - 12 : 0), edge(k, 3)]).reverse()]
}

const seen = new Map<string, P[]>()
/** Points on the outer edge of one glyph, read from its pixels. */
function rim(ch: string, font: string) {
  const key = font + ch; let p = seen.get(key); if (p) return p
  const g = pen(font); g.clearRect(0, 0, 260, 260); g.fillText(ch, 60, 170)
  const d = g.getImageData(0, 0, 260, 260).data; p = []
  for (let y = 0; y < 260; y += 2) { let a = -1, b = -1; for (let x = 0; x < 260; x++) if (d[(y * 260 + x) * 4 + 3] > 90) { if (a < 0) a = x; b = x } if (a >= 0) p.push([a - 60, y - 170], [b - 60, y - 170]) }
  if (!p.length) p = [[0, -70], [50, 0]]
  if (seen.size > 300) seen.clear()
  if (document.fonts.check(font, ch)) seen.set(key, p)   // never keep the shape of a stand-in font
  return p
}
/** Round one letter: a few straight snips, each laid along the letter at a fixed distance. */
export function about(ch: string, font: string, m: number, seed: number, n = 9): P[] {
  const rnd = seeded(seed + 11), pts = rim(ch, font), start = rnd() * 40
  const cut = Array.from({ length: n }, (_, i) => { const a = (start + (i + rnd() * .5) * 360 / n) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a); return { x, y, h: Math.max(...pts.map(p => p[0] * x + p[1] * y)) + m } })
  return cut.map((a, i) => { const b = cut[(i + 1) % n], det = a.x * b.y - a.y * b.x; return [(a.h * b.y - b.h * a.y) / det, (a.x * b.h - b.x * a.h) / det] })
}
/** A disc cut by hand: `n` snips, none quite as long as the next. */
export function disc(r: number, n: number, seed: number): P[] { const rnd = seeded(seed + 1); return Array.from({ length: n }, (_, i) => polar(0, 0, r * (.975 + rnd() * .05), (i + rnd() * .45) * 360 / n)) }
/** Comic burst. */
export function burst(r: number, n: number, seed: number, dip = .7): P[] { const rnd = seeded(seed + 5); return Array.from({ length: n * 2 }, (_, i) => polar(0, 0, i % 2 ? r * dip * (.95 + rnd() * .1) : r * (.88 + rnd() * .16), i * 180 / n + rnd() * 5)) }
/** A strip w×h whose short ends are snipped at an angle. */
export function strip(w: number, h: number, seed: number): P[] { const rnd = seeded(seed + 2), j = () => rnd() * h * .1; return [[rnd() * h * .16, j()], [w * .37, -j()], [w - rnd() * h * .1, j()], [w - rnd() * h * .3, h - j()], [w * .6, h + j()], [0, h - j()]] }
/** Halftone: rows of dots that swell from nothing to `most` across the box, on the printer's 45 degrees. */
export function tone(x: number, y: number, w: number, h: number, step: number, most: number, size: (u: number, v: number) => number) {
  let d = ''
  for (let j = 0; j * step / 2 < h; j++) for (let i = 0; i * step < w; i++) { const px = i * step + (j % 2 ? step / 2 : 0), py = j * step / 2, r = most * size(px / w, py / h); if (r > .35) d += `M${(x + px - r).toFixed(1)} ${(y + py).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0` }
  return d
}
export const paint = (p: string) => p === 'a' ? 'var(--accent)' : p === 'b' ? 'var(--accent2)' : `var(--${p})`
