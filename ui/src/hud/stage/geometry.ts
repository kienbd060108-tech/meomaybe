import type { Taskbar } from '../../lib/gen/Taskbar'

type Four = [number, number, number, number]

/** Corner radii (top-left, top-right, bottom-right, bottom-left) of a plate, by silhouette and screen edge. */
export function corners(t: Taskbar, thick: number): Four {
  const r = Math.min(t.radius, thick / 2)
  if (t.shape === 'full') return [0, 0, 0, 0]
  if (t.shape === 'triple-pill') return [thick / 2, thick / 2, thick / 2, thick / 2]
  if (t.shape === 'rounded' || t.shape === 'attached-top') return { bottom: [r, r, 0, 0], top: [0, 0, r, r], left: [0, r, r, 0], right: [r, 0, 0, r] }[t.edge] as Four
  return [r, r, r, r]
}

/** Outline of a plate as an SVG path: arcs, or straight cuts for the bevelled shape. `inset` per side, top right bottom left. */
export function outline(w: number, h: number, [a, b, c, d]: Four, cut = false, [t, r, bo, l]: Four = [0, 0, 0, 0]) {
  const x0 = l, y0 = t, x1 = w - r, y1 = h - bo
  const turn = (rad: number, x: number, y: number) => rad ? cut ? `L${x} ${y}` : `A${rad} ${rad} 0 0 1 ${x} ${y}` : ''
  return `M${x0 + a} ${y0}H${x1 - b}${turn(b, x1, y0 + b)}V${y1 - c}${turn(c, x1 - c, y1)}H${x0 + d}${turn(d, x0, y1 - d)}V${y0 + a}${turn(a, x0 + a, y0)}Z`
}

/** Sides that touch the screen edge carry no rim: push them out of the drawing. */
export function flush(t: Taskbar, by: number): Four {
  const away = -by * 4
  if (t.shape === 'full') return { bottom: [by, away, away, away], top: [away, away, by, away], left: [away, by, away, away], right: [away, away, away, by] }[t.edge] as Four
  if (t.shape === 'rounded' || t.shape === 'attached-top') return { bottom: [by, by, away, by], top: [away, by, by, by], left: [by, by, by, away], right: [by, away, by, by] }[t.edge] as Four
  return [by, by, by, by]
}

export function luminance(hex: string) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
