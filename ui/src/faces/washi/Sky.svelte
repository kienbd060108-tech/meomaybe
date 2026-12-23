<script lang="ts">
  import { cap, sun } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { facts, figure, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { blot, enso, pull, SIGN, straight } from './ink'
  let { w }: FaceProps = $props()
  const s = $derived(sky()), f = $derived(figure(w)), az = $derived(w.kind === 'compass' ? sun().azimuth : 0)
  const icon = $derived(s?.icon.replace('-night', '') ?? 'unknown'), night = $derived(!!s?.icon.endsWith('night'))
  const WORD: Record<string, string> = { clear: 'nắng', partly: 'ít mây', cloudy: 'nhiều mây', fog: 'sương mù', drizzle: 'mưa phùn', rain: 'mưa', showers: 'mưa rào', sleet: 'mưa đá', snow: 'tuyết', storm: 'dông', unknown: 'chưa rõ' }
  // Cloud: three curling pulls and a flat one, thick where the brush leans.
  const curl = (cx: number, cy: number, r: number, a: number, b: number) => (t: number): [number, number] => polar(cx, cy, r * (1 - .28 * t), a + (b - a) * t)
  const CLOUD = pull(curl(-44, 22, 30, 190, 400), 13, 2, { hairs: 7, dry: .3 }) + pull(curl(-4, 0, 42, 250, 470), 16, 3, { hairs: 8, dry: .3 }) + pull(curl(44, 20, 32, 300, 530), 13, 4, { hairs: 7, dry: .35 }) + pull(straight(-78, 54, 84, 52, 4), 14, 5, { hairs: 8, dry: .8 })
  const RAIN = [[-50, 72], [-22, 82], [6, 70], [34, 84], [58, 72]].map(([x, y], i) => pull(straight(x + 10, y, x - 6, y + 40), 5, i + 1, { hairs: 3, dry: .3, steps: 8, swell: t => .4 + t })).join(''), FOG = [66, 84, 102].map((y, i) => pull(straight(-80 + i * 16, y, 80 - i * 10, y - 2, 4), 9, i + 3, { hairs: 6, dry: .9 })).join('')
  const wet = $derived(['rain', 'showers', 'drizzle', 'storm', 'sleet'].includes(icon)), snow = $derived(icon === 'snow' || icon === 'sleet')
</script>
{#if w.kind === 'compass'}
  <div class="wa now"><svg class="wa-svg c" viewBox="-130 -130 260 260" aria-hidden="true"><path d={enso(108, 15, 200, 346, 9)} fill="var(--ink)" />{#each ['北', '東', '南', '西'] as k, i}{const p = $derived(polar(0, 0, 74, i * 90))}<text x={p[0]} y={p[1]}>{k}</text>{/each}<g transform="rotate({az})"><path d={pull(straight(0, 36, 0, -56), 15, 4, { hairs: 9, dry: .15, swell: t => t < .7 ? .55 + .6 * t : 3.2 * (1.02 - t) })} fill="var(--accent)" /></g></svg>
    <div><p class="wa-ttl big">{cap(f.label.replace('mặt trời ở hướng ', ''))}</p><p class="wa-txt">Hướng mặt trời, {f.big} độ<br /><span class="wa-dim">{cap(f.note)}</span></p></div></div>
{:else if !s}<p class="wa wa-ttl none">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="wa days">{#each facts(w) as d}<div><p class={['wa-kj', { 'wa-hot': ['clear', 'partly'].includes(wmo(d.code)) }]} aria-hidden="true">{SIGN[wmo(d.code)]}</p><p class="wa-num">{d.value}°</p><p class="wa-txt wa-dim">{d.note}</p><p class="wa-ttl">{d.label}</p><p class="wa-txt wa-dim">{WORD[wmo(d.code)]}</p></div>{/each}</div>
{:else}
  <div class="wa now"><svg class="wa-svg i" viewBox="-110 -100 220 220" aria-hidden="true">
      {#if icon === 'clear' || icon === 'partly'}<g transform={icon === 'partly' ? 'translate(34 -36)' : ''}><path d={blot(icon === 'partly' ? 46 : 66, 3)} fill="var(--accent)" />{#if night}<path d={blot(icon === 'partly' ? 42 : 60, 5)} transform="translate({icon === 'partly' ? 20 : 28} -10)" fill="var(--ground)" />{/if}</g>{/if}
      {#if icon !== 'clear' && icon !== 'unknown'}<path d={CLOUD} fill="var(--ink)" />{/if}{#if wet}<path d={RAIN} fill="var(--ink)" opacity=".8" />{/if}{#if snow}{#each [[-44, 80], [-8, 96], [26, 78], [56, 98]] as [x, y], i}<path d={blot(6, i + 2, 7, .3)} transform="translate({x} {y})" fill="var(--ink)" />{/each}{/if}{#if icon === 'fog'}<path d={FOG} fill="var(--ink)" opacity=".6" />{/if}{#if icon === 'storm'}<path d={pull(t => t < .4 ? [10 - 24 * t / .4, 58 + 26 * t / .4] : t < .6 ? [-14 + 26 * (t - .4) / .2, 84 - 2 * (t - .4) / .2] : [12 - 26 * (t - .6) / .4, 82 + 36 * (t - .6) / .4], 8, 3, { hairs: 5, dry: .3 })} fill="var(--accent)" />{/if}{#if icon === 'unknown'}<path d={enso(56, 14, 200, 340, 4)} fill="var(--ink)" />{/if}</svg>
    <div><p class="wa-num t">{s.temp}°</p><p class="wa-ttl">{s.city}</p><p class="wa-txt">{s.text}, {s.min}° đến {s.max}°<br /><span class="wa-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div><p class="wa-kj sg" aria-hidden="true">{SIGN[icon]}</p></div>
{/if}
<style>
  text { font: 700 27px 'Washi Kanji'; fill: var(--ink); text-anchor: middle; dominant-baseline: central; } .now { display: flex; align-items: center; gap: calc(26px * var(--d)); text-align: start; } .c { width: calc(260px * var(--d)); height: calc(260px * var(--d)); } .i { width: calc(230px * var(--d)); height: calc(230px * var(--d)); } .big { font-size: calc(80px * var(--d)); line-height: 1.4; } .none { font-size: calc(42px * var(--d)); }
  .t { font-size: calc(158px * var(--d)); } .now .t + .wa-ttl { font-size: calc(46px * var(--d)); margin-block-start: calc(10px * var(--d)); } .sg { align-self: flex-start; font-size: calc(58px * var(--d)); color: var(--accent); }
  .days { display: flex; gap: calc(14px * var(--d)); writing-mode: horizontal-tb; text-align: center; } .days > div { display: grid; justify-items: center; width: calc(104px * var(--d)); } .days .wa-kj { font-size: calc(74px * var(--d)); } .days .wa-num { font-size: calc(58px * var(--d)); margin: calc(16px * var(--d)) 0 calc(6px * var(--d)) .18em; } .days .wa-ttl { font-size: calc(30px * var(--d)); }
</style>
