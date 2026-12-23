import type { Face, Family } from './types'
type Bundle = Promise<{ default: Record<string, Face> }>
/** Declares a family. Only names live here; fonts, styles and components load with `load` when a widget needs them. */
export function family(f: { name: string; note: string; fonts: string[]; load: () => Bundle; kinds: Record<string, string[]> }): Family {
  return {
    name: f.name, note: f.note, fonts: f.fonts,
    kinds: Object.fromEntries(Object.entries(f.kinds).map(([kind, names]) => [kind, { component: () => f.load().then(m => m.default[kind]), cuts: names.length, names }])),
  }
}
