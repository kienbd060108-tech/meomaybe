<script lang="ts">
  import { facts, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { kSky } from './ink'
  let { w }: FaceProps = $props()
  const s = $derived(sky())
</script>
{#if !s}<p class="ha-txt">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}<div class="days">{#each facts(w) as d, i}<div><span class={['ha-kj', { 'ha-hot': !i }]} aria-hidden="true">{kSky[wmo(d.code)]}</span><p class="ha-num">{d.value}°</p><p class="ha-txt"><span class="ha-dim">{d.note}</span><br />{d.label}</p></div>{/each}</div>
{:else}<div class="now"><span class="ha-kj ha-hot" aria-hidden="true">{kSky[s.icon] ?? '空'}</span><div><p class="ha-num">{s.temp}°</p><p class="ha-ttl">{s.text}</p><p class="ha-txt">{s.city}, {s.min}° đến {s.max}°, gió {s.wind} km/h</p></div></div>{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(18px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .now .ha-kj { font-size: calc(190px * var(--d)); line-height: 1; }
  .now .ha-num { font-size: calc(104px * var(--d)); margin-bottom: calc(16px * var(--d)); }
  .now .ha-ttl { font-size: calc(34px * var(--d)); }
  .days { display: flex; gap: calc(28px * var(--t)); writing-mode: horizontal-tb; text-align: center; }
  .days > div { display: grid; justify-items: center; gap: calc(10px * var(--d)); }
  .days .ha-kj { font-size: calc(62px * var(--d)); line-height: 1; }
  .days .ha-num { font-size: calc(36px * var(--d)); }
</style>
