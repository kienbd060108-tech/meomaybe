import { family } from '../faces/kit/family'
import type { Family } from '../faces/kit/types'
import { extra } from '../extra'
import { KINDS } from '../faces/kinds'
import { SCENES } from './meta'
/** Every scene is a family: all 27 kinds drawn with its strokes, its type and its colours. */
export const canh: Record<string, Family> = Object.fromEntries(SCENES.map(s => [`canh-${s.n}`, family({
  name: s.ten, note: s.y, fonts: [], load: () => import('./index'), kinds: Object.fromEntries(KINDS.filter(k => !extra[k.id]).map(k => [k.id, [s.ten]])),
})]))
