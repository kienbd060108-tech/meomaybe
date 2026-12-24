import { asset, call } from '../lib/api'
import type { IconName } from '../hud/parts/icons'
export interface DockItem { name: string; target: string; group?: string }
/** Deeds that can stand in a dock like an app. The shell knows what each does (`quick` in app/src/shell.rs). */
export const deeds: Record<string, [string, IconName]> = {
  'mm:play': ['Phát, dừng nhạc', 'play'], 'mm:previous': ['Bài trước', 'caret-left'], 'mm:next': ['Bài sau', 'caret-right'], 'mm:mute': ['Tắt, bật tiếng', 'speaker-high'], 'mm:music': ['Nhạc YouTube', 'music-notes'],
  'mm:start': ['Menu Start', 'squares-four'], 'mm:settings': ['Cài đặt Windows', 'gear-six'], 'mm:meomaybe': ['meomaybe', 'sparkle'], 'mm:lock': ['Khoá máy', 'lock-simple'], 'mm:sleep': ['Cho máy ngủ', 'moon'],
}
export const icon = (target: string) => asset(`/system/icon/${encodeURIComponent(target)}`)
export const run = (target: string, what = 'open') => call('dock_do', { target, do: what })
/** Neighbours of one named group sit on one plate; everything else stands alone. */
export function plates(items: DockItem[]): { name: string; items: DockItem[] }[] {
  const out: { name: string; items: DockItem[] }[] = []
  for (const it of items) {
    const last = out.at(-1), home = it.group && out.find(p => p.name === it.group)
    if (home) home.items.push(it)
    else if (!it.group && last && !last.name) last.items.push(it)
    else out.push({ name: it.group ?? '', items: [it] })
  }
  return out
}
