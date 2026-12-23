// How light the picture is under each widget, so ink and veil can be chosen instead of guessed.
import { asset } from '../lib/api'
import type { Filter } from '../lib/gen/Filter'

export type Rgb = [number, number, number]
const lin = (v: number) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
export const lum = ([r, g, b]: Rgb) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b)
export const contrast = (a: number, b: number) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
export function rgb(c: string): Rgb {
  const h = /^#?([0-9a-f]{3,8})$/i.exec(c.trim())?.[1]
  if (!h) return [255, 255, 255]
  const s = h.length < 6 ? [...h].map(x => x + x).join('') : h
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)) as Rgb
}

const W = 96, H = 54
export interface Tone { px: Uint8ClampedArray }
/** A thumb-sized copy of the picture. Null when the picture may not be read; callers then assume the worst. */
export async function sample(src: string, w: number, h: number): Promise<Tone | null> {
  try {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = asset(src); await img.decode()
    const c = document.createElement('canvas'); c.width = W; c.height = H
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(img, 0, 0, w ? img.naturalWidth : img.naturalWidth, h ? img.naturalHeight : img.naturalHeight, 0, 0, W, H)
    return { px: g.getImageData(0, 0, W, H).data }
  } catch { return null }
}

export interface Region { mean: number; low: number; high: number }
/** Luminance of a region given in 0..1 of the picture: average, darkest and lightest tenth. */
export function region(t: Tone, f: Filter, x0: number, y0: number, x1: number, y1: number): Region {
  const v: number[] = []
  const tint = rgb(f.tint)
  const a = Math.max(0, Math.min(W - 1, Math.floor(x0 * W))), b = Math.max(a + 1, Math.min(W, Math.ceil(x1 * W)))
  const c = Math.max(0, Math.min(H - 1, Math.floor(y0 * H))), d = Math.max(c + 1, Math.min(H, Math.ceil(y1 * H)))
  for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
    const i = (y * W + x) * 4
    const p = [0, 1, 2].map(k => Math.max(0, Math.min(255, ((t.px[i + k] * f.brightness - 128) * f.contrast + 128) * (1 - f.tintAmount) + tint[k] * f.tintAmount))) as Rgb
    v.push(lum(p))
  }
  v.sort((p, q) => p - q)
  const cut = Math.max(1, Math.floor(v.length / 10)), avg = (l: number[]) => l.reduce((p, q) => p + q, 0) / l.length
  return { mean: avg(v), low: avg(v.slice(0, cut)), high: avg(v.slice(-cut)) }
}

/** Weakest veil (0..0.8) of luminance `veil` that lifts `ink` to `target` contrast over the region. */
export function veilFor(ink: number, veil: number, r: Region, target = 4.5) {
  // Halfway between the average and the difficult tenth: one bright star must not summon a cloud.
  const hard = ink > r.mean ? (r.mean + r.high) / 2 : (r.mean + r.low) / 2
  for (let a = 0; a <= .8; a += .05) if (contrast(ink, hard * (1 - a) + veil * a) >= target) return a
  return .8
}
