<script lang="ts">
  import { cap, lunar, minute, phase, sayDate, two, WEEKDAYS } from '../../lib/data.svelte'
  import { arc, polar, taper, ticks } from '../kit/draw'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import { dot, heaven, sidereal, spike, sunLon, ZODIAC } from './sky'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes()), time = $derived(`${two(h)}:${two(m)}`)
  const sky = $derived(w.cut === 0 ? heaven(now, 268) : null), l = $derived(lunar(now))
  const day = $derived((h + m / 60) / 24 * 360)
  // Astrolabe: circles of equal height for a plate that is off centre, and the star net that turns above them.
  const heights = [0, 15, 30, 45, 60, 75].map(a => ({ r: 178 * Math.cos(a * Math.PI / 180) / (1 + Math.sin(a * Math.PI / 180) * .72), y: -58 - a * .34 }))
  // Star pointers grow out of the zodiac ring like thorns, each tip on one star.
  const thorn = (a: number, r: number, reach: number, lean: number) => taper([polar(0, 0, r, a), polar(0, 0, r + reach * .5, a + lean * .25), polar(0, 0, r + reach * .85, a + lean * .65), polar(0, 0, r + reach, a + lean)], t => 13 * (1 - t) ** .8 + .8)
  const net = [[96, 176, 30, 12], [122, 176, 54, -12], [150, 176, 62, 13], [181, 176, 74, -11], [212, 176, 58, 12], [238, 176, 50, -13], [265, 176, 28, 11], [24, 154, -44, 16], [66, 154, -62, -18], [292, 154, -56, 18], [336, 154, -40, -16]].map(([a, r, e, l]) => thorn(a, r, e, l)).join('')
  const turn = $derived(-sidereal(now) * 15)
</script>
{#if w.cut === 1}
  <div class="as"><svg class="ep-svg" viewBox="-300 -300 600 600" aria-hidden="true">
      <g fill="none" stroke="var(--ink)"><circle r="288" stroke-width="2.4" /><circle r="281" stroke-width=".9" /><circle r="250" stroke-width="1.2" /><circle r="236" stroke-width=".9" /><path d={ticks(0, 0, 236, 250, 72)} stroke-width="1.2" /><path d={ticks(0, 0, 236, 244, 360, 0, 360, i => i % 5 === 0)} stroke-width=".7" opacity=".75" /></g>
      {#each { length: 24 } as _, i}{const p = $derived(polar(0, 0, 265.5, i * 15))}<text x={p[0]} y={p[1]} class={i % 2 ? 'odd' : ''} transform="rotate({i * 15} {p[0]} {p[1]})">{i || 24}</text>{/each}
      <clipPath id="t{id}"><circle r="234" /></clipPath><g clip-path="url(#t{id})" fill="none" stroke="var(--ink)" stroke-width=".9" opacity=".46">{#each heights as c}<circle r={c.r} cy={c.y} />{/each}{#each [-3, -2, -1, 0, 1, 2, 3] as i}<path d="M{i * 78} 234Q{i * 40} 20 0 -84" />{/each}<circle r="150" stroke-dasharray="2 5" /></g>
      <g style:transform="rotate({turn}deg)"><g transform="translate(0 -52)"><circle r="176" fill="none" stroke="var(--accent)" stroke-width="1.6" /><circle r="154" fill="none" stroke="var(--accent)" stroke-width="1.6" /><path d={ticks(0, 0, 154, 176, 12)} stroke="var(--accent)" stroke-width="1.6" /><path d={ticks(0, 0, 169, 176, 72)} stroke="var(--accent)" stroke-width=".9" /><path d="M-154 0H154M0 -154V154" stroke="var(--accent)" stroke-width="3" /><path d={net} fill="var(--accent)" /></g></g>
      <g class="rule" style:transform="rotate({day}deg)"><path d="M-7 60L-2 -240L0 -276L2 -240L7 60Q0 76 -7 60Z" fill="var(--ink)" /><path d="M-2 40L0 -226L2 40Z" fill="var(--ground)" opacity=".55" /></g>
      <circle r="11" fill="var(--ground)" stroke="var(--ink)" stroke-width="2.4" /><path d={spike(0, 0, 9, 4, .3)} fill="var(--accent)" /></svg>
    <div><p class="ep-num">{time}</p><p class="ep-txt">{sayDate(now)}<br /><span class="ep-dim">Giờ sao {two(Math.floor(sidereal(now)))}:{two(Math.floor(sidereal(now) % 1 * 60))}</span></p></div></div>
{:else if w.cut === 2}
  <!-- Hour and minute as two bodies on their orbits; the outer one is the moon as it is tonight. -->
  {const a = $derived(polar(0, 0, 268, m * 6))}{const b = $derived(polar(0, 0, 214, (h % 12 + m / 60) * 30))}
  <div class="orb"><svg class="ep-svg" viewBox="-310 -310 620 620" aria-hidden="true"><g fill="none" stroke="var(--ink)"><circle r="268" stroke-width="1.2" opacity=".8" /><path d={ticks(0, 0, 268, 280, 12)} stroke-width="2" /><path d={ticks(0, 0, 268, 274, 60, 0, 360, i => i % 5 === 0)} opacity=".7" /><circle r="214" stroke-width="1.2" stroke-dasharray="1.5 7" stroke-linecap="round" /></g>
      <path d={arc(0, 0, 268, 0, m * 6 || .1)} fill="none" stroke="var(--accent)" stroke-width="2.4" />
      <g transform="translate({b[0]} {b[1]})"><circle r="17" fill="var(--ground)" /><circle r="10" fill="var(--accent)" /><circle r="17" fill="none" stroke="var(--accent)" stroke-width="1.2" /></g>
      <g transform="translate({a[0]} {a[1]})"><circle r="27" fill="var(--ground)" /><circle r="21" fill="none" stroke="var(--ink)" stroke-width="1.4" /><path d={moon(phase(l) ?? 0, 21)} fill="var(--ink)" /></g></svg>
    <div><p class="ep-num">{time}</p><p class="ep-txt">{sayDate(now)}</p></div></div>
{:else if sky}
  <div class="map"><svg class="ep-svg" viewBox="-316 -316 632 632" aria-hidden="true">
      <g fill="none" stroke="var(--ink)"><circle r="268" stroke-width="2" /><circle r="274" stroke-width=".9" /><circle r="290" stroke-width=".9" /><path d={ticks(0, 0, 274, 290, 24)} stroke-width="1.6" /><path d={ticks(0, 0, 274, 281, 144, 0, 360, i => i % 6 === 0)} stroke-width=".8" opacity=".8" /><g stroke-width=".7" opacity=".34"><circle r="89" /><circle r="179" /><path d={ticks(0, 0, 14, 268, 12)} /></g></g>
      <path d={sky.ecliptic} fill="none" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="7 5" /><path d={sky.lines} stroke="var(--ink)" stroke-width="1.2" opacity=".72" /><path d={sky.stars} fill="var(--ink)" /><path d={sky.bright} fill="var(--ink)" />
      {#each sky.names as n}<text x={n.x} y={n.y} class="nm">{n.name}</text>{/each}
      {#if sky.sun}<g transform="translate({sky.sun[0]} {sky.sun[1]})"><circle r="13" fill="var(--accent)" /><path d={ticks(0, 0, 17, 24, 16)} stroke="var(--accent)" stroke-width="1.6" /></g>{/if}
      {#if sky.moon}<g transform="translate({sky.moon[0]} {sky.moon[1]})"><circle r="15" fill="var(--ground)" /><circle r="12" fill="none" stroke="var(--accent)" stroke-width="1.3" /><path d={moon(phase(l) ?? 0, 12)} fill="var(--accent)" /></g>{/if}
      {#each ['B', 'T', 'N', 'Đ'] as d, i}{const p = $derived(polar(0, 0, 303, i * 90))}<text x={p[0]} y={p[1]} class="card">{d}</text>{/each}
      <path d={dot(...polar(0, 0, 282, day), 6.5)} fill="var(--accent)" /></svg>
    <div><p class="ep-num">{time}</p><p class="ep-ttl">{WEEKDAYS[now.getDay()]}, {now.getDate()} tháng {now.getMonth() + 1}</p><p class="ep-txt ep-dim">Trời trên đầu lúc này<br />Mặt trời ở cung {ZODIAC[Math.floor(sunLon(now) / 30)]}{#if l}<br />{cap(l.text)}{/if}</p></div></div>
{/if}
<style>
  .map, .as { display: flex; align-items: center; gap: calc(38px * var(--d)); text-align: start; writing-mode: horizontal-tb; }
  .map svg { width: calc(570px * var(--d)); height: calc(570px * var(--d)); } .as svg { width: calc(540px * var(--d)); height: calc(540px * var(--d)); }
  .map .ep-num, .as .ep-num { font-size: calc(190px * var(--d)); } .map .ep-ttl { font-size: calc(40px * var(--d)); margin: calc(28px * var(--d)) 0 calc(8px * var(--d)); } .as .ep-txt { margin-top: calc(26px * var(--d)); }
  .nm { font: italic 600 17px 'Cormorant Variable'; opacity: .92; } .card { font-size: 17px; } .as text { font-size: 17px; } .as .odd { font-size: 12px; }
  .rule { transition: transform .8s ease-in-out; }
  .orb { position: relative; width: calc(600px * var(--d)); height: calc(600px * var(--d)); writing-mode: horizontal-tb; } .orb svg { width: 100%; height: 100%; }
  .orb > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: calc(24px * var(--d)); } .orb .ep-num { font-size: calc(158px * var(--d)); }
</style>
