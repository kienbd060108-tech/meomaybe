// Geometry shared by the drawn parts of every family.
const f = (n: number) => +n.toFixed(2)
export const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => { const a = (deg - 90) * Math.PI / 180; return [f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a))] }
/** Arc from `a` to `b` degrees, 0 at twelve o'clock, clockwise. */
export function arc(cx: number, cy: number, r: number, a: number, b: number) {
  const sweep = Math.min(359.99, b - a)
  const [x0, y0] = polar(cx, cy, r, a), [x1, y1] = polar(cx, cy, r, a + sweep)
  return `M${x0} ${y0}A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x1} ${y1}`
}
/** One path holding `n` radial ticks, cheaper than n elements. */
export function ticks(cx: number, cy: number, r0: number, r1: number, n: number, from = 0, to = 360, skip: (i: number) => boolean = () => false) {
  let d = ''
  const closed = to - from >= 360
  for (let i = 0; i < n; i++) {
    if (skip(i)) continue
    const a = from + (to - from) * i / (closed ? n : n - 1 || 1)
    d += `M${polar(cx, cy, r0, a)}L${polar(cx, cy, r1, a)}`
  }
  return d
}
/** Smooth path through points (Catmull-Rom). */
export function curve(p: [number, number][], close = false) {
  if (p.length < 2) return ''
  let d = `M${f(p[0][0])} ${f(p[0][1])}`
  const at = (i: number) => close ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))]
  for (let i = 0; i < p.length - (close ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return close ? d + 'Z' : d
}
/** A stroke whose width changes along the way: the heart of drawn ornament and brush marks. */
export function taper(p: [number, number][], width: (t: number) => number) {
  const l: [number, number][] = [], r: [number, number][] = []
  p.forEach(([x, y], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, w = width(i / (p.length - 1)) / 2
    l.push([x - dy / n * w, y + dx / n * w]); r.unshift([x + dy / n * w, y - dx / n * w])
  })
  return curve(l) + curve(r).replace('M', 'L') + 'Z'
}
/** Repeatable random numbers, so an ornament keeps its shape between frames and restarts. */
export function seeded(seed: number) { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280 }
/** History as x,y pairs in a w×h box; newest sample sits at the right edge. */
export const trace = (v: number[], w: number, h: number, n = 60): [number, number][] => v.map((y, i) => [w - (v.length - 1 - i) * w / (n - 1), h - Math.max(0, Math.min(100, y)) / 100 * h])
