<script lang="ts">
  import { cap, sun } from '../../lib/data.svelte'
  import { polar, ticks } from '../kit/draw'
  import { facts, figure, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Gauge from './Gauge.svelte'
  let { w }: FaceProps = $props()
  const s = $derived(sky()), f = $derived(figure(w)), az = $derived(sun().azimuth)
  const WORD: Record<string, string> = { clear: 'nắng', partly: 'ít mây', cloudy: 'nhiều mây', fog: 'sương mù', drizzle: 'mưa phùn', rain: 'mưa', showers: 'mưa rào', sleet: 'mưa đá', snow: 'tuyết', storm: 'dông', unknown: 'chưa rõ' }
</script>
{#if w.kind === 'compass'}
  <div class="tg now"><svg class="tg-svg c" viewBox="-110 -110 220 220" aria-hidden="true"><path d={ticks(0, 0, 90, 98, 72, 0, 360, i => i % 9 === 0)} stroke="var(--ink)" stroke-width="1.6" opacity=".7" /><path d={ticks(0, 0, 84, 98, 8)} stroke="var(--ink)" stroke-width="5" />
    {#each ['B', 'Đ', 'N', 'T'] as d, i}{const p = $derived(polar(0, 0, 66, i * 90))}<text x={p[0]} y={p[1]} text-anchor="middle" dominant-baseline="central" font-size="26" style:fill={i ? null : 'var(--accent)'}>{d}</text>{/each}
    <g transform="rotate({az})"><path d="M-7 0L-1.5 -96H1.5L7 0L3 26H-3Z" fill="var(--accent)" /></g><circle r="11" fill="var(--ink)" /></svg>
    <div><p class="tg-ttl big">{cap(f.label.replace('mặt trời ở hướng ', ''))}</p><p class="tg-txt">Mặt trời ở {f.big} độ<br /><span class="tg-dim">{f.note}</span></p></div></div>
{:else if !s}<p class="tg tg-txt">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="tg board">{#each facts(w) as d}<span class="tg-txt">{d.label}</span><span class="tg-num">{d.value}</span><span class="tg-num lo">{d.note.replace('°', '')}</span><span class="tg-txt tg-dim">{WORD[wmo(d.code)]}</span>{/each}</div>
{:else}
  <div class="tg now"><Gauge at={+s.temp / 45} size={250} red={.78} ends={['C', 'H']}><p class="tg-num t">{s.temp}°</p></Gauge><div><p class="tg-ttl big">{s.city}</p><p class="tg-txt">{s.text}, {s.min}° đến {s.max}°<br /><span class="tg-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div></div>
{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(24px * var(--d)); text-align: start; }
  .big { font-size: calc(68px * var(--d)); padding-inline-start: .08em; }
  .t { font-size: calc(94px * var(--d)); padding-left: .12em; }
  .c { width: calc(240px * var(--d)); height: calc(240px * var(--d)); }
  .board { display: grid; grid-template-columns: repeat(4, auto); align-items: center; gap: calc(12px * var(--d)) calc(20px * var(--d)); justify-content: start; }
  .board .tg-num { font-size: calc(54px * var(--d)); }
  .board .lo { font-weight: 400; }
  .board .tg-txt { font-size: calc(25px * var(--t)); }
</style>
