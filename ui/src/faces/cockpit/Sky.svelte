<script lang="ts">
  import { feed, num, two } from '../../lib/data.svelte'
  import { facts, NO_WEATHER, sky } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w }: FaceProps = $props()
  const s = $derived(sky())
  const W = 460, H = 92
  const hours = $derived((feed.weather?.hours ?? []).slice(0, 24))
  const lo = $derived(Math.min(...hours.map(h => h.temp))), hi = $derived(Math.max(...hours.map(h => h.temp)))
  const pt = (i: number): [number, number] => [i / Math.max(1, hours.length - 1) * W, H - 6 - (hours[i].temp - lo) / (hi - lo || 1) * (H - 26)]
  const peak = $derived(hours.findIndex(h => h.temp === hi)), dip = $derived(hours.findIndex(h => h.temp === lo))
  const anchor = (i: number) => i < 3 ? 'start' : i > hours.length - 4 ? 'end' : 'middle'
</script>
{#if !s}<p class="ck-txt">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="days">{#each facts(w) as d}<div><div class="rail"><i style:top="{(1 - (d.high ?? 0)) * 100}%" style:bottom="{(d.low ?? 0) * 100}%"><b class="ck-ttl">{d.value}°</b><b class="ck-txt ck-dim">{d.note}</b></i></div><p class="ck-txt">{d.label}</p></div>{/each}</div>
{:else}
  <div class="now">
    <div><p class="ck-num">{s.temp}°</p><p class="ck-txt">{s.city}<br /><span class="ck-dim">{s.text}, gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div>
    {#if hours.length > 3}
      <!-- The next 24 hours from the forecast; the warmest and coldest hours name themselves. -->
      <svg class="ck-svg" viewBox="0 0 {W} {H + 26}" aria-hidden="true"><path class="h" d={hours.map((_, i) => `M${pt(i)[0].toFixed(1)} ${H}V${H - (hours[i].h % 6 ? 5 : 11)}`).join('')} /><path class="hh" d={hours.map((_, i) => `${i ? 'L' : 'M'}${pt(i)}`).join('')} stroke-linejoin="round" /><circle class="af" cx={pt(0)[0]} cy={pt(0)[1]} r="5" />
        {#if peak > 0}<path class="a" d="M{pt(peak)[0]} {pt(peak)[1] - 2}v-6" /><text x={pt(peak)[0]} y={pt(peak)[1] - 12} font-size="16" text-anchor={anchor(peak)}>{num(Math.round(hi))}°</text>{/if}
        {#each hours as h, i}{#if h.h % 6 === 0}<text x={pt(i)[0]} y={H + 20} font-size="16" text-anchor={anchor(i)} opacity=".8">{two(h.h)}</text>{/if}{/each}{#if dip > 0}<circle class="if" cx={pt(dip)[0]} cy={pt(dip)[1]} r="3.5" />{/if}</svg>
    {/if}
  </div>
{/if}
<style>
  .now { display: grid; gap: calc(16px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .now > div { display: flex; align-items: flex-end; gap: calc(18px * var(--d)); }
  .now .ck-num { font-size: calc(120px * var(--d)); }
  .now .ck-txt { text-box: trim-end cap alphabetic; max-width: 16em; }
  .now svg { width: calc(460px * var(--d)); height: calc(118px * var(--d)); }
  .days { display: flex; gap: calc(38px * var(--t)); writing-mode: horizontal-tb; }
  .days > div { display: grid; justify-items: center; gap: calc(34px * var(--t)); }
  .rail { position: relative; width: calc(46px * var(--t)); height: calc(120px * var(--d)); margin-top: calc(34px * var(--t)); }
  .rail::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 1px dashed color-mix(in srgb, var(--ink) 40%, transparent); }
  .rail i { position: absolute; left: calc(50% - 2.5px); width: 6px; background: var(--ink); font-style: normal; }
  .days > div:first-child i { background: var(--accent); }
  .rail b { position: absolute; left: 50%; translate: -50% 0; font-size: calc(24px * var(--t)); line-height: 1.1; bottom: calc(100% + 3px); }
  .rail .ck-txt { bottom: auto; top: calc(100% + 4px); font-size: calc(17px * var(--t)); font-weight: 500; }
</style>
