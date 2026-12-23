<script lang="ts">
  import { cap, sun } from '../../lib/data.svelte'
  import { facts, figure, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { digits, dot, ICONS } from './dots'
  import Px from './Px.svelte'
  import Ring from './Ring.svelte'
  let { w }: FaceProps = $props()
  const s = $derived(sky()), f = $derived(figure(w))
  const N = 12
  const span = (d: { low?: number; high?: number }, want: boolean) => { let p = ''; for (let i = 0; i < N; i++) { const v = i / (N - 1), on = v >= (d.low ?? 0) - .04 && v <= (d.high ?? 0) + .04; if (on === want) p += dot(.5, N - i - .5, .36) } return p }
</script>
{#if w.kind === 'compass'}
  <Ring size={300} rings={[{ n: 48, r: 46, dot: .95, lit: i => i % 12 === 0, hot: Math.round(sun().azimuth / 7.5) % 48, hotSize: 3.2 }]}>
    <Px rows={digits(f.big + '°')} pitch={8} unlit={false} /><p class="dm dm-s c">{cap(f.label.replace('mặt trời ở hướng ', ''))}<br /><span class="dm-dim">{f.note.replace(', dưới', ',').replace(' chân trời', '')}</span></p>
  </Ring>
{:else if !s}<p class="dm dm-s">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="days">{#each facts(w) as d}<div><Px rows={ICONS[wmo(d.code)]} pitch={4.4} unlit={false} /><p class="dm dm-s">{d.value}°</p><svg class="dots" viewBox="0 0 1 {N}" aria-hidden="true"><path class="off" d={span(d, false)} /><path class="on" d={span(d, true)} /></svg><p class="dm dm-s"><span class="dm-dim">{d.note}</span><br />{d.label}</p></div>{/each}</div>
{:else}
  <div class="now"><Px rows={ICONS[s.icon] ?? ICONS.unknown} pitch={11} unlit={false} /><div><Px rows={digits(s.temp + '°')} pitch={13} /><p class="dm dm-s">{s.city}, {s.low}<br /><span class="dm-dim">{s.min}° đến {s.max}°, gió {s.wind} km/h</span></p></div></div>
{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(34px * var(--d)); }
  .now .dm { margin-block-start: calc(14px * var(--d)); }
  .c { margin-top: calc(12px * var(--d)); max-width: 9.5em; }
  .days { display: flex; gap: calc(30px * var(--d)); writing-mode: horizontal-tb; }
  .days > div { display: grid; grid-template-rows: calc(74px * var(--d)) auto auto auto; justify-items: center; align-items: end; gap: calc(8px * var(--d)); text-align: center; }
  .days svg:last-of-type { width: calc(12px * var(--d)); height: calc(144px * var(--d)); }
</style>
