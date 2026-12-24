export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd')
/** Apps under their first letter; digits and signs share one group. */
export function letters<T extends { name: string }>(apps: T[]): { letter: string; apps: T[] }[] {
  const m = new Map<string, T[]>()
  for (const a of apps) { const c = fold(a.name).charAt(0).toUpperCase(), k = c >= 'A' && c <= 'Z' ? c : '#'; m.get(k)?.push(a) ?? m.set(k, [a]) }
  return [...m].map(([letter, apps]) => ({ letter, apps })).sort((a, b) => a.letter < b.letter ? -1 : 1)
}
/** Before anything is pinned: what most people open, as far as it is installed, then the rest of the list. */
export function firstPins<T extends { name: string }>(apps: T[]): T[] {
  const liked = ['google chrome', 'coc coc', 'microsoft edge', 'firefox', 'file explorer', 'discord', 'spotify', 'steam', 'league of legends', 'riot client', 'zalo', 'messenger', 'word', 'excel', 'powerpoint', 'visual studio code', 'obsidian', 'settings', 'photos', 'calculator', 'notepad']
  const found = liked.flatMap(l => { const a = apps.find(a => fold(a.name) === l) ?? apps.find(a => fold(a.name).startsWith(l)); return a ? [a] : [] })
  return [...new Set([...found, ...apps])].slice(0, 12)
}
