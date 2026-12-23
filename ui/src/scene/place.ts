import type { Anchor } from '../lib/gen/Anchor'
import type { Widget } from '../lib/gen/Widget'

/** A rectangle on screen in CSS pixels, and how many of them one stage unit takes. */
export interface Area { x: number; y: number; w: number; h: number; s: number }

export const axis = (a: Anchor): [number, number] => [/left/.test(a) ? 0 : /right/.test(a) ? 1 : .5, /top/.test(a) ? 0 : /bottom/.test(a) ? 1 : .5]
const NAMES: Anchor[][] = [['top-left', 'top', 'top-right'], ['left', 'center', 'right'], ['bottom-left', 'bottom', 'bottom-right']]

/** Screen point the widget hangs from, and which point of the widget hangs there (0, .5 or 1 per axis). */
export function place(w: Widget, a: Area) {
  const [ax, ay] = axis(w.anchor)
  return { x: a.x + ax * a.w + w.x * a.s * (ax === 1 ? -1 : 1), y: a.y + ay * a.h + w.y * a.s * (ay === 1 ? -1 : 1), ax, ay }
}

/** Anchor and offsets for a widget whose unturned box is given in screen pixels: it hangs from the nearest of nine points. */
export function anchorFor(box: { x: number; y: number; w: number; h: number }, a: Area): Pick<Widget, 'anchor' | 'x' | 'y'> {
  const third = (v: number, lo: number, len: number) => v < lo + len / 3 ? 0 : v > lo + len * 2 / 3 ? 2 : 1
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2, col = third(cx, a.x, a.w), row = third(cy, a.y, a.h)
  const off = (i: number, lo: number, len: number, start: number, size: number) => i === 0 ? start - lo : i === 2 ? lo + len - start - size : start + size / 2 - lo - len / 2
  return { anchor: NAMES[row][col], x: Math.round(off(col, a.x, a.w, box.x, box.w) / a.s), y: Math.round(off(row, a.y, a.h, box.y, box.h) / a.s) }
}

export interface Lines { v: number[]; h: number[] }
/** Pulls a moving box to guides first, then to the grid. All in stage units. */
export function snap(box: { x: number; y: number; w: number; h: number }, others: { x: number; y: number; w: number; h: number }[], W: number, H: number, grid = 24, reach = 7) {
  const one = (start: number, size: number, targets: number[]) => {
    let best: { d: number; line: number } | null = null
    for (const t of targets) for (const p of [start, start + size / 2, start + size]) { const d = t - p; if (Math.abs(d) <= reach && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, line: t } }
    return best ? { v: start + best.d, line: [best.line] } : { v: Math.round(start / grid) * grid, line: [] }
  }
  const x = one(box.x, box.w, [W / 2, ...others.flatMap(o => [o.x, o.x + o.w / 2, o.x + o.w])])
  const y = one(box.y, box.h, [H / 2, ...others.flatMap(o => [o.y, o.y + o.h / 2, o.y + o.h])])
  return { x: x.v, y: y.v, lines: { v: x.line, h: y.line } as Lines }
}
