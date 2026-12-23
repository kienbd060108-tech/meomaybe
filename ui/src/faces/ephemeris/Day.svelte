<script lang="ts">
  import { cap, lunar, minute, monthGrid, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { arc, polar, seeded, ticks } from '../kit/draw'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import { hatch, sunLon, ZODIAC } from './sky'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), l = $derived(lunar(now)), lon = $derived(sunLon(now)), sign = $derived(Math.floor(lon / 30)), sun = $derived(polar(0, 330, 270, (lon % 30 - 15) * 2.6))
  // Seas and craters as an engraver sets them: patches of short strokes, rings with one heavy side.
  const rnd = seeded(5)
  const seas = [[-34, -38, 30, 22], [16, -46, 24, 17], [40, -14, 20, 24], [-52, 6, 20, 30], [-8, -8, 18, 12]].map(([x, y, a, b]) => { let d = ''; for (let k = -b; k < b; k += 4) { const u = a * Math.sqrt(1 - k * k / b / b); d += `M${(x - u + rnd() * 5).toFixed(1)} ${y + k}H${(x + u - rnd() * 5).toFixed(1)}` } return d }).join('')
  const craters = [[-12, 66, 11], [22, 52, 7], [36, 66, 5], [-40, 52, 7], [2, 34, 5], [58, 34, 6], [-62, -20, 5], [-20, 84, 5], [10, 78, 4], [-26, 34, 4]]
</script>
{#if w.kind === 'month'}
  <div class="m"><p class="ep-ttl">Tháng {now.getMonth() + 1}</p><div class="grid">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="ep-txt ep-dim">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<div class={{ past: c.date < now && !c.today, today: c.today }}>{#if c.inside}{const p = $derived(phase(lunar(c.date)))}<svg class="ep-svg" viewBox="-13 -13 26 26" aria-hidden="true"><circle r="10" fill="none" stroke="currentColor" stroke-opacity=".6" />{#if p != null}<path d={moon(p, 10)} fill="currentColor" />{/if}{#if c.today}<circle r="14.5" fill="none" stroke="var(--accent)" stroke-width="1.6" />{/if}</svg><b class="ep-txt">{c.date.getDate()}</b>{/if}</div>{/each}</div></div>
{:else if w.kind === 'lunar'}
  <div class="pair"><svg class="ep-svg mo" viewBox="-118 -118 236 236" aria-hidden="true"><clipPath id="m{id}"><path d={moon(phase(l) ?? 0, 100)} /></clipPath>
      <circle r="114" fill="none" stroke="var(--ink)" stroke-width=".9" /><path d={ticks(0, 0, 109, 114, 30)} stroke="var(--ink)" stroke-width="1.4" /><circle r="100" fill="none" stroke="var(--ink)" stroke-width="1" /><path d={hatch(100, 5, -1)} stroke="var(--ink)" stroke-width=".8" opacity=".38" />
      <g clip-path="url(#m{id})"><circle r="100" fill="var(--ink)" /><path d={seas} stroke="var(--ground)" stroke-width="1.7" opacity=".62" />{#each craters as [x, y, r]}<circle cx={x} cy={y} {r} fill="none" stroke="var(--ground)" stroke-width=".9" opacity=".7" /><path d={arc(x, y, r, 190, 330)} fill="none" stroke="var(--ground)" stroke-width="2.2" opacity=".75" />{/each}</g></svg>
    <div><p class="ep-ttl big">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="ep-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="ep-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</span></p></div></div>
{:else}
  <!-- Thirty degrees of the zodiac, and where in them the sun is today. -->
  <div class="date"><svg class="ep-svg" viewBox="-200 0 400 124" aria-hidden="true"><g fill="none" stroke="var(--ink)"><path d={arc(0, 330, 270, -39, 39)} stroke-width="1.2" /><path d={arc(0, 330, 246, -39, 39)} stroke-width=".9" /><path d={ticks(0, 330, 246, 256, 31, -39, 39)} opacity=".85" /><path d={ticks(0, 330, 246, 270, 7, -39, 39)} stroke-width="1.7" /></g>
      <g transform="translate({sun[0]} {sun[1]})"><circle r="20" fill="var(--ground)" /><circle r="9.5" fill="var(--accent)" /><path d={ticks(0, 0, 13, 20, 16)} stroke="var(--accent)" stroke-width="1.7" /></g></svg>
    <p class="ep-num">{now.getDate()}</p><p class="ep-ttl">{WEEKDAYS[now.getDay()]}, tháng {now.getMonth() + 1}</p><p class="ep-txt ep-dim">Mặt trời ở {Math.floor(lon % 30)}° cung {ZODIAC[sign]}</p></div>
{/if}
<style>
  .m { writing-mode: horizontal-tb; width: max-content; text-align: start; } .m .ep-ttl { font-size: calc(58px * var(--d)); margin-bottom: calc(12px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(54px * var(--t))); row-gap: calc(10px * var(--t)); justify-items: center; }
  .grid div { display: grid; justify-items: center; min-height: calc(54px * var(--t)); } .grid svg { width: calc(27px * var(--t)); height: calc(27px * var(--t)); } .grid b { font-size: calc(17px * var(--t)); line-height: 1.5; font-weight: 640; }
  .past { color: var(--muted); } .today b { color: var(--accent); }
  .pair { display: flex; align-items: center; gap: calc(32px * var(--d)); text-align: start; } .mo { width: calc(250px * var(--d)); height: calc(250px * var(--d)); } .big { font-size: calc(92px * var(--d)); line-height: 1.08; }
  .date { display: grid; justify-items: center; writing-mode: horizontal-tb; width: max-content; } .date svg { width: calc(400px * var(--d)); height: calc(124px * var(--d)); margin-bottom: calc(-16px * var(--d)); }
  .date .ep-num { font-size: calc(230px * var(--d)); } .date .ep-ttl { font-size: calc(38px * var(--d)); margin-top: calc(20px * var(--d)); }
</style>
