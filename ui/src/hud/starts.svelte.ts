import type { Start } from '../lib/gen/Start'
import { asset } from '../lib/api'
import { act, same, settle } from './core.svelte'
import { LOOK } from './defaults'

export interface StartKind { id: string; name: string; group: string; start: Start }
const own: StartKind[] = ([['list', 'Theo taskbar'], ['grid', 'Lưới, theo taskbar'], ['split', 'Chia đôi, theo taskbar'], ['search', 'Ô tìm, theo taskbar'], ['poster', 'Tấm hình, theo taskbar']] as const)
  .map(([layout, name]) => ({ id: `bar-${layout}`, name, group: 'Theo taskbar', start: { ...LOOK.start, layout, enabled: true } }))
export const starts = $state({ list: own })
export async function loadStarts() {
  const list = await fetch(asset('/data/start/start.json')).then(r => r.json()).catch(() => [])
  starts.list = [...own, ...list.map(({ id, name, group, ...s }: any) => ({ id, name, group, start: { ...LOOK.start, ...s, matchBar: false, enabled: true, material: { ...LOOK.start.material, ...s.material }, rim: { ...LOOK.start.rim, ...s.rim }, ornament: { ...LOOK.start.ornament, ...s.ornament } } }))]
}
export const startOf = (s: Start) => s.enabled ? starts.list.find(k => same(k.start, s))?.id ?? '' : ''
export function applyStart(k: StartKind) {
  settle()
  return act('patch', { ptr: '/look/start', value: k.start }, `Menu Start giờ là kiểu “${k.name}”. Bấm phím Windows để xem.`, true)
}
