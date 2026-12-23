import { polar } from '../kit/draw'
/** Reel hub: a ring with six teeth pointing inwards, the part that turns. */
export const hub = (r: number) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0ZM${-r * .72} 0a${r * .72} ${r * .72} 0 1 1 ${1.44 * r} 0a${r * .72} ${r * .72} 0 1 1 ${-1.44 * r} 0Z`
export const teeth = (r: number) => Array.from({ length: 6 }, (_, i) => { const [a, b] = polar(0, 0, r * .75, i * 60 - 9), [c, d] = polar(0, 0, r * .75, i * 60 + 9), [e, f] = polar(0, 0, r * .42, i * 60 + 7), [g, h] = polar(0, 0, r * .42, i * 60 - 7); return `M${a} ${b}L${c} ${d}L${e} ${f}L${g} ${h}Z` }).join('')
/** Radius of a wound pack holding share `k` of the tape: the area grows evenly, the radius does not. */
export const pack = (k: number, r0: number, r1: number) => Math.sqrt(r0 * r0 + Math.max(0, Math.min(1, k)) * (r1 * r1 - r0 * r0))
/** Letter size that fits `width` on one line, or wraps to two when that would get small. */
export const fit = (text: string, width: number, most: number, least = 23) => { const one = width / (Math.max(1, text.length) * .6); return one >= least ? Math.min(most, one) : Math.max(13, Math.min(least, one * 1.8)) }
/** Star sticker with soft points. */
export const star = (r: number) => { let d = ''; for (let i = 0; i < 10; i++) d += (i ? 'L' : 'M') + polar(0, 0, i % 2 ? r * .52 : r, i * 36); return d + 'Z' }
/** Paper sticker with a wavy die-cut edge. */
export const scallop = (r: number, n: number, dip = .035) => { let d = ''; for (let i = 0; i < n; i++) { const a = polar(0, 0, r * (1 - dip), i * 360 / n), q = polar(0, 0, r * (1 + dip * 1.4), (i + .5) * 360 / n), b = polar(0, 0, r * (1 - dip), (i + 1) * 360 / n); d += `${i ? '' : 'M' + a}Q${q} ${b}` } return d + 'Z' }
