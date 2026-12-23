<script lang="ts">
  import { daylight, minute, minutesOf, feed, sun, two } from '../../lib/data.svelte'
  import { curve, ticks } from '../kit/draw'
  import { facts, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { hatch, spike } from './sky'
  let { w }: FaceProps = $props()
  const s = $derived(sky()), rows = $derived(w.kind === 'forecast' ? facts(w) : [])
  const now = $derived(minute()), light = $derived(w.kind === 'weather' ? daylight(now) : null)
  const rise = $derived(minutesOf(feed.weather?.sunrise) ?? light?.rise ?? null), set = $derived(minutesOf(feed.weather?.sunset) ?? light?.set ?? null)
  // Height of the sun through the whole day, the horizon at y 0.
  const path = $derived.by(() => { const p: [number, number][] = []; for (let i = 0; i <= 24; i++) p.push([i * 15, -sun(new Date(now.getFullYear(), now.getMonth(), now.getDate(), i)).altitude * .95]); return p })
  const here = $derived([(now.getHours() + now.getMinutes() / 60) * 15, -sun(now).altitude * .95])
  const hm = (v: number | null) => v == null ? '…' : `${two(Math.floor(v / 60))}:${two(v % 60)}`
  const P = $derived(rows.map((d, i) => ({ x: 46 + i * 108, y: 70 - (d.high ?? 0) * 46, d })))
  const WORD: Record<string, string> = { clear: 'nắng', partly: 'ít mây', cloudy: 'mây', fog: 'sương mù', drizzle: 'mưa phùn', rain: 'mưa', showers: 'mưa rào', sleet: 'mưa đá', snow: 'tuyết', storm: 'dông', unknown: 'chưa rõ' }
</script>
{#if !s}<p class="ep-ttl none">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="fc"><svg class="ep-svg" viewBox="0 0 524 96" aria-hidden="true"><path d={'M' + P.map(p => `${p.x} ${p.y}`).join('L')} fill="none" stroke="var(--accent)" stroke-width="1.5" />{#each P as p, i}<circle cx={p.x} cy={p.y} r="15" fill="var(--ground)" /><path d={spike(p.x, p.y, i ? 14 : 20, i ? 4 : 8, .3)} fill={i ? 'var(--ink)' : 'var(--accent)'} />{/each}</svg>
    <div class="cols">{#each rows as d}<div><p class="ep-num">{d.value}°</p><p class="ep-txt ep-dim">{d.note}</p><p class="ep-txt">{d.label}</p><p class="ep-txt ep-dim w">{WORD[wmo(d.code)]}</p></div>{/each}</div></div>
{:else}
  <div class="now"><div><p class="ep-num">{s.temp}°</p><p class="ep-ttl">{s.city}</p><p class="ep-txt">{s.text}, {s.min}° đến {s.max}°<br /><span class="ep-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div>
    <div><svg class="ep-svg arc" viewBox="0 -90 360 180" aria-hidden="true"><path d="M0 0H360" stroke="var(--ink)" stroke-width="1.7" /><path d={Array.from({ length: 11 }, (_, i) => `M${i * 5} ${8 + i * 7.5}H${360 - i * 5}`).join('')} stroke="var(--ink)" stroke-width=".8" opacity=".32" /><path d={ticks(0, 0, 0, 0, 0) + Array.from({ length: 25 }, (_, i) => `M${i * 15} 0V${i % 6 ? -5 : -11}`).join('')} stroke="var(--ink)" stroke-width="1.2" />
        <path d={curve(path)} fill="none" stroke="var(--accent)" stroke-width="1.6" stroke-dasharray="1.5 6" stroke-linecap="round" />
        <g transform="translate({here[0]} {here[1]})"><circle r="25" fill="var(--ground)" />{#if here[1] < 0}<circle r="13" fill="var(--accent)" /><path d={ticks(0, 0, 17, 25, 20)} stroke="var(--accent)" stroke-width="1.7" />{:else}<circle r="14" fill="none" stroke="var(--accent)" stroke-width="1.7" /><path d={hatch(14, 3.5, -1)} stroke="var(--accent)" stroke-width="1" />{/if}</g></svg>
      <p class="ep-txt rs"><span>Mọc {hm(rise)}</span><span>Lặn {hm(set)}</span></p></div></div>
{/if}
<style>
  .none { font-size: calc(40px * var(--d)); }
  .now { display: flex; align-items: center; gap: calc(44px * var(--d)); text-align: start; writing-mode: horizontal-tb; } .now .ep-num { font-size: calc(170px * var(--d)); } .now .ep-ttl { font-size: calc(46px * var(--d)); margin-top: calc(20px * var(--d)); }
  .arc { width: calc(360px * var(--d)); height: calc(180px * var(--d)); } .rs { display: flex; justify-content: space-between; margin-top: 8px; }
  .fc { writing-mode: horizontal-tb; width: max-content; } .fc svg { width: calc(524px * var(--d)); height: calc(96px * var(--d)); } .cols { display: grid; grid-template-columns: repeat(5, 1fr); width: calc(540px * var(--d)); margin-left: calc(-8px * var(--d)); text-align: center; justify-items: center; }
  .cols .ep-num { font-size: calc(58px * var(--d)); margin: calc(10px * var(--d)) 0 calc(8px * var(--d)) .15em; } .w { font-size: calc(16px * var(--t)); }
</style>
