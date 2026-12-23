<script lang="ts">
  import { cap } from '../../lib/data.svelte'
  import { facts, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { ball, leaf, sunburst, volute } from './orn'
  let { w }: FaceProps = $props()
  const s = $derived(sky())
  // Weather as an engraver would cut it: clouds are scrolls, rain is thorns.
  const OUT = 'M-56 26C-78 27 -80 -1 -59 -3C-62 -27 -34 -35 -22 -19C-13 -45 27 -45 33 -16C49 -27 71 -11 61 6C78 10 73 27 56 26Z'
  const cloud = volute({ x: -50, y: 14, a: -88, len: 56, k0: .8, k1: 13, w: 2.8 }) + volute({ x: -12, y: 8, a: -86, len: 84, k0: .8, k1: 9, w: 3.4 }) + volute({ x: 58, y: 8, a: -110, len: 52, k0: -1, k1: -13, w: 2.6 }) + [0, 1, 2].map(i => `M${-44 + i * 12} ${19 - i * 5}Q${4} ${22 - i * 5} ${50 - i * 9} ${19 - i * 5}Q4 ${24 - i * 5} ${-44 + i * 12} ${19 - i * 5}Z`).join('')
  const crescent = 'M10 -62C-22 -52 -36 -24 -28 4C-20 32 12 44 38 30C10 32 -10 16 -14 -8C-17 -30 -8 -50 10 -62Z'
  const drops = (n: number) => Array.from({ length: n }, (_, i) => { const x = -40 + i * 80 / (n - 1), y = 50 + (i % 2) * 9; return `M${x} ${y}C${x + 5} ${y + 14} ${x + 1} ${y + 22} ${x - 4} ${y + 22}C${x - 9} ${y + 20} ${x - 5} ${y + 10} ${x} ${y}Z` }).join('')
  const flakes = [-36, -8, 22, 46].map((x, i) => { const y = 58 + (i % 2) * 12; return [0, 60, 120].map(a => { const c = Math.cos(a * Math.PI / 180) * 8, q = Math.sin(a * Math.PI / 180) * 8; return `M${x - c} ${y - q}L${x + q * .15} ${y - c * .15}L${x + c} ${y + q}L${x - q * .15} ${y + c * .15}Z` }).join('') }).join('')
  const bolt = 'M10 30L-16 64L-2 62L-14 92L20 54L4 56L22 32Z'
  const mist = [-14, 6, 26].map((y, i) => `M${-64 + i * 9} ${y}Q-20 ${y - 13} 10 ${y}T${66 - i * 6} ${y - 3}Q38 ${y + 14} 8 ${y + 5}T${-64 + i * 9} ${y}Z`).join('')
  const art = (k: string): { back: string; front: string; cloud?: boolean } => {
    const base = k.replace('-night', ''), night = k.endsWith('night')
    if (base === 'clear') return { back: '', front: night ? crescent + ball(46, -34, 2.6) + leaf(34, -14, -20, 10, 1) + ball(52, 4, 1.8) : sunburst(0, 0, 58, 24) }
    if (base === 'partly') return { back: night ? crescent.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${+x * .8 + 34} ${+y * .8 - 26}`) : sunburst(38, -38, 34, 20), front: cloud, cloud: true }
    if (base === 'fog') return { back: '', front: mist }
    return { back: '', cloud: true, front: cloud + (base === 'cloudy' || base === 'unknown' ? '' : base === 'snow' ? flakes : base === 'storm' ? bolt : drops(base === 'drizzle' ? 3 : 5)) }
  }
</script>
{#snippet card(icon: string, size: number)}
  <Gold box="-90 -90 180 190" w={size} h={size * 190 / 180}>{#snippet children(metal)}<Metal d={art(icon).back} fill="var(--g2)" />{#if art(icon).cloud}<path d={OUT} fill="var(--ground)" stroke={metal} stroke-width="3.6" stroke-linejoin="round" />{/if}<Metal d={art(icon).front} fill={metal} />{/snippet}</Gold>
{/snippet}
{#if !s}<p class="gi gi-body gi-it">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="gi days">{#each facts(w) as d}<div>{@render card(wmo(d.code), 92)}<p class="gi-goth">{d.value}°</p><p class="gi-body gi-dim">{d.note}</p><p class="gi-caps">{d.label}</p></div>{/each}</div>
{:else}
  <div class="gi now">{@render card(s.icon, 190)}<div><p class="gi-goth">{s.temp}°</p><p class="gi-caps">{s.text}</p><p class="gi-body gi-dim">{s.city}, {s.min}° đến {s.max}°<br />{cap(`gió ${s.wind} km/h`)}, ẩm {s.humidity}%</p></div></div>
{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(20px * var(--d)); text-align: start; }
  .now .gi-goth { font-size: calc(132px * var(--d)); line-height: .98; }
  .days { display: flex; gap: calc(22px * var(--d)); text-align: center; }
  .days > div { display: grid; justify-items: center; }
  .days .gi-goth { font-size: calc(52px * var(--d)); line-height: 1.05; }
</style>
