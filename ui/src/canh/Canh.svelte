<script lang="ts">
  // One widget of a scene. The scene's place gives it its box, perspective, light and colours; without a place it stands free in a plain box.
  import type { FaceProps } from '../faces/kit/types'
  import { asset } from '../lib/api'
  import { useFont } from '../faces/kit/fonts'
  import { press } from './act'
  import { clock, data } from './live'
  import { sceneOf } from './meta'
  import { KIT } from './kit.js'
  import { draw } from './draw.js'
  import { fill, node, paint, PL, quad, SC, ST } from './scenes.js'
  import { ready, wake } from './fonts.svelte'

  let { w, set, plane = 'back' }: FaceProps & { plane?: 'back' | 'front' } = $props()
  const n = $derived(w.face.slice(5))
  const S = $derived(PL[n]), base = $derived(ST.find((s: any) => s.n === n)), sc = $derived(SC.find((s: any) => s.n === n))
  /** Roomy free boxes, in the scenes' 1600 × 900 units. */
  const FREE: Record<string, [number, number]> = { date: [330, 160], month: [340, 300], lunar: [300, 140], worldclock: [420, 180], countdown: [360, 160], year: [360, 170], media: [420, 170], vinyl: [420, 180], lyrics: [520, 190], visualizer: [460, 170], weather: [380, 180], forecast: [460, 190], system: [400, 190], network: [400, 190], disks: [380, 170], battery: [340, 160], peripherals: [360, 170], text: [480, 150], image: [360, 250], note: [380, 190], todo: [380, 220], habit: [400, 180], pomodoro: [340, 170], quote: [500, 190], compass: [340, 170], status: [420, 110] }
  const p = $derived(w.props.slot === 'm' ? S.m : S.s[w.props.slot] ?? { b: [0, 0, ...(FREE[w.kind] ?? [360, 180])] })
  const at = $derived.by(() => {
    if (w.kind === 'clock') return sceneOf(n)!.clock
    if (!p.q) return p.b as number[]
    const xs = p.q.map((q: number[]) => q[0]), ys = p.q.map((q: number[]) => q[1]), x = Math.min(...xs), y = Math.min(...ys)
    return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]
  })
  const files = asset('/data/canh/')
  const own = (css = '') => css.replaceAll('url(tex', `url(${files}tex`)

  $effect(() => { wake(S.t) })
  const html = $derived.by(() => {
    ready()
    if (w.kind === 'clock') {
      const t = clock(), all = plane === 'back' ? (sc.back ?? []).slice(0, S.k[0]) : (sc.front ?? []).filter((_: any, i: number) => i < S.k[1] || i === S.xf)
      return all.map((e: any) => { const el = node(e, t) as HTMLElement; return own(el.outerHTML) }).join('')
    }
    if (plane === 'front') return ''
    const cc = p.c ?? (w.props.slot === 'm' ? null : S.c2), c = { ink: w.ink || (cc ? cc[0] : base.ink), acc: w.accent || (cc ? cc[1] : base.acc), dim: cc ? cc[2] : base.dim }
    const w0 = p.q ? p.w : p.b[2], h0 = p.q ? p.h : p.b[3], pad = p.pad ?? 0
    const font = w.font ? { f: w.font + ' Variable', ft: w.font + ' Variable' } : {}
    if (w.font) useFont(w.font)
    const svg = draw(w.kind, w0 - 2 * pad, h0 - 2 * pad, { ...S.t, ...font, n, kit: KIT[n as keyof typeof KIT] }, c, clock(), data(w))
    const inner = `<svg width="${w0}" height="${h0}" viewBox="${-pad} ${-pad} ${w0} ${h0}" style="display:block;overflow:visible">${svg}</svg>`
    const turn = p.q ? quad(w0, h0, p.q.map(([x, y]: number[]) => [x - at[0], y - at[1]])) : p.r ? `rotate(${p.r}deg)` : 'none'
    const css = `left:0;top:0;width:${w0}px;height:${h0}px;transform-origin:0 0;`, look = w.kind === 'image' ? (p.css ?? '').replace(paint, '') : p.css ?? ''
    const box = (extra: string) => `<div class="e" style="${own(`${css}transform:${turn};${p.bg ? `background:${p.bg};` : ''}${look}${extra}`).replaceAll('"', '&quot;')}">${inner}</div>`
    return box('') + (p.rf && w.props.slot === 'm' ? box(`transform:translateY(${2 * (p.rf - at[1])}px) scaleY(-1);opacity:.3;filter:blur(3px);`) : '')
  })
  void fill
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="canh" style:width="{at[2]}px" style:height="{at[3]}px" onclick={e => press(e, w, set)}>
  <div class="in" style:left={w.kind === 'clock' ? `${-at[0]}px` : 0} style:top={w.kind === 'clock' ? `${-at[1]}px` : 0}>{@html html}</div>
</div>

<style>
  .canh { position: relative; font-size: 16px; line-height: normal; text-align: start; writing-mode: horizontal-tb; }
  .in { position: absolute; }
  .in :global(.e) { position: absolute; transform-origin: 50% 50%; font-variant-numeric: lining-nums; }
  .in :global([data-act]) { cursor: pointer; }
  .in :global([data-act]:hover) { filter: brightness(1.25); }
</style>
