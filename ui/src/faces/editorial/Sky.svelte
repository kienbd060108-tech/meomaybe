<script lang="ts">
  import { feed } from '../../lib/data.svelte'
  import { facts, NO_WEATHER, sky } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w }: FaceProps = $props()
  const s = $derived(sky())
</script>
{#if !s}<p class="ed-txt">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <!-- No axis needed: each day simply hangs as high as it is warm. -->
  <div class="days">
    {#each facts(w) as d}
      <div style:--up={d.high}><span class="ed-fig">{d.value}°</span><span class="ed-txt">{d.label}<br /><span class="ed-dim">{d.note}</span></span></div>
    {/each}
  </div>
{:else if w.cut === 1}
  <div class="temp"><span class="ed-fig">{s.temp}<sup>°</sup></span><p class="ed-txt">{s.city}, {s.low}.<br /><span class="ed-dim">Hôm nay từ {s.min} đến {s.max} độ.</span></p></div>
{:else}
  <div class="say">
    <p class="ed-big">{s.city} {s.temp} độ, <span>{s.low}.</span></p>
    <p class="ed-txt">Cảm giác như {s.feels} độ, gió {s.wind} km/h. {feed.weather?.sunset ? `Mặt trời lặn lúc ${s.sunset}.` : ''}{#if s.stale}<br /><span class="ed-dim">Tin cũ, đang chờ mạng.</span>{/if}</p>
  </div>
{/if}
<style>
  .say .ed-big { font-size: calc(62px * var(--d)); font-weight: 300; max-inline-size: 9em; line-height: 1.12; }
  .say .ed-txt { margin-block-start: calc(10px * var(--t)); max-inline-size: 26em; }
  .temp { display: flex; align-items: flex-end; gap: calc(14px * var(--d)); }
  .temp .ed-fig { font-size: calc(280px * var(--d)); font-weight: 240; }
  sup { font-size: .5em; line-height: 0; vertical-align: .62em; margin-inline: .02em -.2em; }
  .temp .ed-txt { text-box: trim-end cap alphabetic; }
  .days { display: flex; align-items: flex-end; gap: calc(34px * var(--d)); block-size: calc(150px * var(--d) + 40px * var(--t)); writing-mode: horizontal-tb; }
  .days div { display: flex; flex-direction: column; gap: calc(12px * var(--d)); margin-bottom: calc(var(--up) * 56px * var(--d)); }
  .days .ed-fig { font-size: calc(64px * var(--d)); font-weight: 340; }
</style>
