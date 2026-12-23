import { asset, call } from '../lib/api'
export interface DockItem { name: string; target: string; group?: string }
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
