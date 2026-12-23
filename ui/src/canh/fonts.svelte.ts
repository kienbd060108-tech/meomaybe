// The drawings measure their own letters, so they are drawn again once the scene's fonts are there.
let loaded = $state(0)
const asked = new Set<string>()
export const ready = () => loaded
export function wake(t: { f: string; w: number; ft: string; wt: number }) {
  for (const f of [`${t.w} 40px "${t.f}"`, `${t.wt} 40px "${t.ft}"`]) {
    if (asked.has(f)) continue
    asked.add(f)
    void document.fonts.load(f, 'Thứ năm ắềộ 0123 abc').then(() => { loaded++ })
  }
}
