import type { Aura } from '../lib/gen/Aura'
import { asset } from '../lib/api'
import { act, at, settle } from './core.svelte'
import { LOOK } from './defaults'

/** An entry of `data/aura/aura.json`. */
export interface Preset { id: string; name: string; group: string; aura: Partial<Aura> }
export const auras = $state({ list: [] as Preset[], motifs: [] as { id: string; name: string }[] })
export const auraName = (id: string) => auras.list.find(a => a.id === id)?.name ?? ''

export async function loadAuras() {
  const read = (f: string) => fetch(asset(`/data/aura/${f}.json`)).then(r => r.json()).catch(() => [])
  const [list, motifs] = await Promise.all([read('aura'), read('motifs')])
  auras.list = list.map(({ id, name, group, ...aura }: any) => ({ id, name, group, aura: { ...aura, preset: id } }))
  auras.motifs = motifs.map(({ id, name }: any) => ({ id, name }))
}
/** Where it shows is the person's choice, not the preset's. */
export function applyAura(a: Preset) {
  settle()
  return act('patch', { ptr: '/look/aura', value: { ...LOOK.aura, ...a.aura, enabled: true, scope: at('/look/aura/scope') } }, `Đã bật viền “${a.name}”.`, true)
}
