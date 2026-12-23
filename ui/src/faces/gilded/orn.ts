// Filigree grown by a turtle: a curl walks forward while its curvature tightens, a leaf is a short fat curl.
// Everything returns path data, so one metal fill covers a whole ornament.
import { polar, seeded, taper } from '../kit/draw'

type P = [number, number]
interface Curl { x: number; y: number; a: number; len: number; k0: number; k1: number; n?: number }
const f = (n: number) => +n.toFixed(2)
const RAD = Math.PI / 180

/** Points of a curl starting at x,y heading `a` degrees; `k` is turn per unit length (degrees), easing from k0 to k1. */
export function walk({ x, y, a, len, k0, k1, n = 40 }: Curl): { p: P[]; a: number[] } {
  const p: P[] = [[x, y]], h = [a], ds = len / n
  for (let i = 0; i < n; i++) { const t = i / n; a += (k0 + (k1 - k0) * t * t) * ds; x += Math.cos(a * RAD) * ds; y += Math.sin(a * RAD) * ds; p.push([x, y]); h.push(a) }
  return { p, a: h }
}
export const ball = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
const leafWidth = (w: number) => (t: number) => w * Math.sin(Math.PI * Math.min(1, t * .94 + .06)) ** .8 * (1 - t * .45)
/** A pointed acanthus lobe. */
export const leaf = (x: number, y: number, a: number, len: number, bend: number, w = len * .3) => taper(walk({ x, y, a, len, k0: bend, k1: bend * 2.4, n: 12 }).p, leafWidth(w))

/** A volute: thick stem winding into a ball, with leaves peeling off its outer side. */
export function volute(c: Curl & { w: number; leaves?: number; size?: number }): string {
  const { p, a } = walk({ n: 60, ...c }), n = p.length - 1, out = Math.sign(c.k1 || 1)
  let d = taper(p, t => c.w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, .25 + t * .75))) * (1 - t * .35))
  d += ball(...p[n], c.w * .78)
  const m = c.leaves ?? 0
  for (let i = 0; i < m; i++) {
    const t = .1 + .52 * i / m, j = Math.round(t * n), s = (c.size ?? c.w * 5) * (1 - i / m * .45)
    d += leaf(...p[j], a[j] - out * 34, s, out * 2.2 * 14 / s)
    d += leaf(...p[j], a[j] - out * 62, s * .55, out * 3 * 14 / s)
  }
  return d
}
const mirror = (d: string) => d.replace(/([MLC])([^MLCAaZ]*)/g, (_, c, nums) => c + nums.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_m: string, x: string, y: string) => `${f(-+x)} ${y}`))
/** Left and right halves around x = 0. Balls are drawn with relative arcs, so they mirror by their start point only. */
export const both = (d: string) => d + mirror(d.replace(/M(-?[\d.]+) (-?[\d.]+)a([\d.]+) [\d.]+ 0 1 0 (-?[\d.]+) 0a[^MZ]*/g, (_, x, y, r) => `M${f(+x)} ${y}L${f(+x)} ${y}`)) + [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)a([\d.]+) [\d.]+ 0 1 0/g)].map(m => ball(-(+m[1] + +m[3]), +m[2], +m[3])).join('')

export const diamond = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y - h)}Q${f(x + w * .18)} ${f(y - h * .18)} ${f(x + w)} ${f(y)}Q${f(x + w * .18)} ${f(y + h * .18)} ${f(x)} ${f(y + h)}Q${f(x - w * .18)} ${f(y + h * .18)} ${f(x - w)} ${f(y)}Q${f(x - w * .18)} ${f(y - h * .18)} ${f(x)} ${f(y - h)}Z`
/** A rule that swells in the middle and dies away at both ends. */
export const rule = (x0: number, x1: number, y: number, w: number) => { const m = (x0 + x1) / 2; return `M${x0} ${y}Q${m} ${f(y - w)} ${x1} ${y}Q${m} ${f(y + w)} ${x0} ${y}Z` }

/** Wide divider, centred on 0,0. `L` is half its length. */
export function divider(L: number): string {
  const half = volute({ x: 10, y: 0, a: -28, len: 74, k0: 1.2, k1: 13, w: 3.4, leaves: 2, size: 15 }) + volute({ x: 12, y: 1, a: 24, len: 46, k0: -1.4, k1: -17, w: 2.6 })
    + rule(44, L, 1, 1.7) + leaf(46, 1, -12, 22, 1.2, 4.6) + leaf(46, 1, 14, 18, -1.4, 4) + diamond(L * .62, 1, 3, 5)
  return both(half) + diamond(0, 0, 7, 13)
}
/** Crest: a lily between two great scrolls. Sits on 0,0 and grows upward. */
export function crest(): string {
  const half = volute({ x: 3, y: -2, a: -70, len: 122, k0: .5, k1: 10.4, w: 5.4, leaves: 4, size: 25 })
    + volute({ x: 14, y: -14, a: 2, len: 132, k0: .35, k1: -9.2, w: 4.4, leaves: 3, size: 21 })
    + volute({ x: 74, y: -6, a: 4, len: 84, k0: -.35, k1: 13, w: 3, leaves: 2, size: 14 })
    + leaf(2, -34, -74, 40, 1.1, 8) + leaf(3, -30, -52, 24, 2, 5) + leaf(96, -6, -14, 26, .9, 4.4) + rule(110, 214, -3, 2) + ball(14, -14, 3.4) + ball(74, -6, 2.8)
  return both(half) + `M0 -92C5.5 -74 9 -60 5.5 -45C4.5 -38 2 -33 0 -28C-2 -33 -4.5 -38 -5.5 -45C-9 -60 -5.5 -74 0 -92Z` + diamond(0, -8, 6.5, 13)
}
/** Thorned vine along a gentle wave, `L` long, growing to the right from 0,0. */
export function vine(L: number, seed = 3): string {
  const rnd = seeded(seed), n = Math.round(L / 6), p: P[] = Array.from({ length: n + 1 }, (_, i) => [i / n * L, Math.sin(i / n * L / 34) * 7 * (1 - i / n * .5)])
  let d = taper(p, t => 3.8 * (1 - t * .8) + .5)
  for (let i = 3; i < n - 1; i += 3) {
    const up = i % 2 ? 1 : -1, t = i / n, a = up * (58 + rnd() * 16), s = (9 + rnd() * 6) * (1 - t * .55)
    d += taper(walk({ x: p[i][0], y: p[i][1], a, len: s, k0: -up * 1.4, k1: -up * 3, n: 5 }).p, q => 4.2 * (1 - q) * (1 - t * .5) + .2)
    if (i % 9 === 3) d += volute({ x: p[i][0], y: p[i][1], a: -up * 40, len: 34 * (1 - t * .4), k0: up * 3, k1: up * 24, w: 1.8 }) + leaf(p[i][0] + 5, p[i][1], -up * 66, 17 * (1 - t * .4), up * 2.4)
  }
  return d
}
/** Sword lying flat: pommel at 0, point at L. The blade is returned apart so it can fill up. */
export function sword(L: number) {
  const g2 = volute({ x: 64, y: 3, a: 74, len: 48, k0: -1, k1: -13, w: 5 }) + volute({ x: 64, y: -3, a: -74, len: 48, k0: 1, k1: 13, w: 5 })
  const wrap = Array.from({ length: 7 }, (_, i) => `M${18 + i * 6} -4.2L${22 + i * 6} -4.2L${19 + i * 6} 4.2L${15 + i * 6} 4.2Z`).join('')
  return { hilt: ball(6, 0, 7.4) + wrap + `M58 -7L68 -8L72 0L68 8L58 7Z` + g2, blade: `M72 -6.5L${L - 46} -4.6Q${L - 14} -3 ${L} 0Q${L - 14} 3 ${L - 46} 4.6L72 6.5Z`, fuller: `M80 -.9L${L - 90} -.5L${L - 90} .5L80 .9Z` }
}
/** Interlaced circles, as cut on a rose engine. Stroke, not fill. */
export const guilloche = (r: number, small: number, n: number) => Array.from({ length: n }, (_, i) => { const [x, y] = polar(0, 0, r, i * 360 / n); return ball(x, y, small) }).join('')
/** Dagger pointing away from the centre between two radii. */
export function dagger(deg: number, r0: number, r1: number, w: number) {
  const at = (r: number, o: number) => { const [x, y] = polar(0, 0, r, deg), a = deg * RAD; return `${f(x + Math.cos(a) * o)} ${f(y + Math.sin(a) * o)}` }
  const m = r0 + (r1 - r0) * .3
  return `M${at(r0, 0)}Q${at(m * .985, w * .2)} ${at(m, w)}Q${at(m + (r1 - m) * .25, w * .32)} ${at(r1, 0)}Q${at(m + (r1 - m) * .25, -w * .32)} ${at(m, -w)}Q${at(m * .985, -w * .2)} ${at(r0, 0)}Z`
}
export function sunburst(x: number, y: number, r: number, n = 12) {
  let d = ball(x, y, f(r * .44))
  for (let i = 0; i < n; i++) { const a = i * 360 / n, [px, py] = polar(x, y, r * (i % 2 ? .82 : 1.12), a), [l0, l1] = polar(x, y, r * .5, a - 9), [q0, q1] = polar(x, y, r * .5, a + 9); d += `M${l0} ${l1}L${px} ${py}L${q0} ${q1}Z` }
  return d
}
/** Uneven round of pressed wax. */
export function wax(r: number, seed = 5) {
  const rnd = seeded(seed), p: P[] = Array.from({ length: 22 }, (_, i) => polar(0, 0, r * (1 + (rnd() - .4) * .11), i * 360 / 22))
  return loop(p)
}
function loop(p: P[]) { let d = ''; const n = p.length, at = (i: number) => p[(i + n) % n]; for (let i = 0; i < n; i++) { const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; if (!i) d = `M${f(b[0])} ${f(b[1])}`; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}` } return d + 'Z' }
export const roman = (n: number) => { let s = ''; for (const [v, r] of [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as const) while (n >= v) { s += r; n -= v } return s || 'N' }
/** Separate outlines: overlapping parts must not cancel each other out. */
export const parts = (d: string) => d.split(/(?=M)/)
