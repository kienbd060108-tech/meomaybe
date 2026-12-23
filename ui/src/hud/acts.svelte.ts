import type { Taskbar } from '../lib/gen/Taskbar'
import type { Look } from '../lib/gen/Look'
import type { Widget } from '../lib/gen/Widget'
import type { Theme } from '../lib/gen/Theme'
import type { Anchor } from '../lib/gen/Anchor'
import { call } from '../lib/api'
import { app } from '../lib/state.svelte'
import { act, at, go, settle, toast, ui } from './core.svelte'
import { WIDGET } from './defaults'
import { dress, type Bar } from './bars'
import { shapes } from './words'
import { familyName } from './families'
import type { Kind } from './kinds.svelte'

export function applyBar(b: Bar) {
  settle()
  return act('patch', { ptr: '/look/taskbar', value: dress(b, $state.snapshot(at('/look/taskbar'))) }, `Đã dùng kiểu “${b.name}”.`, true)
}

/* ---------- widgets ---------- */

const layers = () => $state.snapshot(at('/look/widgets/layers')) as Widget[]
export const saveLayers = (list: Widget[], done?: string) => act('patch', { ptr: '/look/widgets/layers', value: list }, done, !!done)

export async function addWidget(k: Kind, face: string) {
  const now = layers(), wall = at('/look/wallpaper/item')
  // Quiet corners first, so a new widget does not land on a face or a car.
  const quiet: Anchor[] = (wall && (await call('focus_map', { item: wall }).catch(() => null))?.quiet) || ['top-left', 'top-right', 'bottom-left', 'bottom-right']
  const anchor = quiet.find(a => a !== 'center' && !now.some(l => l.anchor === a)) ?? quiet[0]
  const taken = now.filter(l => l.anchor === anchor).length
  const w: Widget = { ...WIDGET, id: crypto.randomUUID().slice(0, 8), kind: k.id, face, anchor, y: WIDGET.y + taken * 180, props: $state.snapshot(k.props) }
  await act('patches', { items: [{ ptr: '/look/widgets/layers', value: [...now, w] }, { ptr: '/look/widgets/enabled', value: true }] }, `Đã thêm ${k.name.toLowerCase()}.`, true)
  go('widgets', { widget: w.id, row: k.fields.length ? 'content' : null })
}
export const removeWidget = (id: string, name: string) => { if (ui.widget === id) go('widgets'); return saveLayers(layers().filter(l => l.id !== id), `Đã xoá ${name.toLowerCase()}.`) }
export function copyWidget(id: string) {
  const list = layers(), i = list.findIndex(l => l.id === id), twin = { ...list[i], id: crypto.randomUUID().slice(0, 8), x: list[i].x + 40, y: list[i].y + 40, locked: false }
  return saveLayers([...list.slice(0, i + 1), twin, ...list.slice(i + 1)], 'Đã nhân đôi.')
}
export function moveWidget(from: number, to: number) {
  const list = layers()
  if (to < 0 || to >= list.length || from === to) return
  list.splice(to, 0, ...list.splice(from, 1))
  return saveLayers(list)
}
export const withFace = (look: Look, face: string, only: string | null) => ({ ...look, widgets: { ...look.widgets, layers: look.widgets.layers.map(l => !only || l.id === only ? { ...l, face, cut: 0, font: '' } : l) } })
export function applyFace(face: string) {
  settle()
  const next = withFace($state.snapshot(app.snap!.look) as Look, face, ui.widget)
  if (!next.widgets.layers.length) return toast('Chưa có widget nào để đổi kiểu. Thêm một widget trước.', { bad: true })
  return saveLayers(next.widgets.layers, `Đã đổi ${ui.widget ? 'widget này' : 'cả bộ'} sang kiểu ${familyName(face)}.`)
}

/* ---------- Windhawk ---------- */

export type Wind = { id: string; name: string; author: string; group: string; note: string; bar: Taskbar; can: string[]; cannot: string[] }
export const wind = $state({ themes: [] as Wind[], groups: [] as string[], installed: null as null | boolean, theirs: '', current: '', loaded: false })

export async function loadWind() {
  const r = await act<{ installed: boolean; theme: string | { name?: string } | null; themes: { theme: Theme; author: string; group: string; native: string[]; unsupported: string[] }[] }>('windhawk')
  if (!r?.themes) return
  const themes = r.themes.map(t => ({ id: t.theme.id, name: t.theme.name, author: t.author, group: t.group === 'community' ? shapes[t.theme.look.taskbar.shape] : 'Kết hợp', note: t.theme.note, bar: t.theme.look.taskbar, can: t.native, cannot: t.unsupported }))
  Object.assign(wind, { themes, groups: [...new Set(themes.map(t => t.group).filter(Boolean))], installed: r.installed, theirs: typeof r.theme === 'string' ? r.theme : r.theme?.name ?? '', loaded: true })
}
export async function applyWind(t: Wind) {
  settle()
  if (await act('windhawk_apply', { id: t.id }, `Đã dùng kiểu “${t.name}”.`, true)) wind.current = t.id
}
