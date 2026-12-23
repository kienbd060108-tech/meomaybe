import { faces } from '../faces'
import { sceneOf } from '../canh/meta'

/** The paper and ink a family is photographed on. Which families exist, their names and cuts come from `../faces`. */
const papers: Record<string, [string, string, string]> = {
  editorial: ['#dcdfdf', '#17191a', '#59605f'], dotmatrix: ['#0d0d0e', '#f3f3f1', '#e0243c'], gilded: ['#100c0a', '#e2c078', '#a3392a'], cockpit: ['#0b161b', '#b5e8f1', '#ff9d42'],
  touge: ['#17181c', '#f2f2ee', '#e5322b'], hanami: ['#f2d8dd', '#7d1026', '#2c3f6b'], flap: ['#242428', '#f4efe2', '#ffc800'], cassette: ['#d8c7a4', '#3a2a22', '#c5512f'],
  ephemeris: ['#101a33', '#dbe4ff', '#e6c98a'], dive: ['#06303a', '#d4f6f1', '#ff8a4c'], popcut: ['#f0c23a', '#1d1d1b', '#c93030'], bauhaus: ['#e4e2da', '#1b1b1b', '#d6402b'],
  terminal: ['#0b130d', '#8ff0a0', '#d9ffb0'], washi: ['#e3e2dc', '#23262a', '#b23a2a'], nixie: ['#17100c', '#ffb070', '#ff8a3a'], tonal: ['#c9d6f2', '#24344f', '#4a6799'],
  cathedral: ['#16172a', '#e9d7a8', '#c04a68'], botanic: ['#e7e6db', '#2f4030', '#7d5f33'],
}
export type Family = { id: string; name: string; note: string; bg: string; ink: string; accent: string; /** Its wallpaper, for families born from one. */ item?: string }
export const families: Family[] = Object.entries(faces).map(([id, f]) => { const [bg, ink, accent] = papers[id] ?? sceneOf(id.slice(5))?.paper ?? ['#1b1d21', '#eef0f3', '#9db8e8']; return { id, name: f.name, note: f.note, bg, ink, accent, item: sceneOf(id.slice(5))?.item } })
export const familyOf = (id: string) => families.find(f => f.id === id)
export const familyName = (id: string) => familyOf(id)?.name ?? id
