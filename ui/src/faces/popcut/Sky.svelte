<script lang="ts">
  import { cap, sun } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { facts, figure, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Piece from './Piece.svelte'
  import { disc, path, tone } from './scissors'
  import Shape from './Shape.svelte'
  let { w }: FaceProps = $props()
  const s = $derived(sky()), f = $derived(figure(w)), az = $derived(w.kind === 'compass' ? sun().azimuth : 0), stack = $derived(w.orient === 'vertical')
  const DOTS = tone(-110, -110, 220, 220, 11, 5.4, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 2; return r > .96 ? 0 : Math.max(0, r - .35) })
</script>
{#if w.kind === 'compass'}
  <div class="pc now"><svg class="pc-svg cp" viewBox="-114 -114 228 228" aria-hidden="true"><Piece d={path(disc(108, 12, 7))} paper="k" lift={1.6} /><Piece d={path(disc(97, 24, 3))} paper="w" dots={DOTS} />{#each ['B', 'Đ', 'N', 'T'] as d, i}{const p = $derived(polar(0, 0, 76, i * 90))}<text x={p[0]} y={p[1]} font-size="27" fill="var(--k)">{d}</text>{/each}<g transform="rotate({az})"><Piece d="M-11 58L-9 -26L-29 -21L1 -62L30 -23L10 -27L12 57L0 44Z" paper="a" lift={1.8} /></g></svg>
    <div class="col"><Cut text={cap(f.label.replace('mặt trời ở hướng ', ''))} size={78} papers={['k', 'a']} {stack} /><p class="pc-txt">Hướng mặt trời, {f.big} độ<br /><span class="pc-dim">{cap(f.note)}</span></p></div></div>
{:else if !s}<Cut text={NO_WEATHER} size={42} by="line" papers={['w']} {stack} />
{:else if w.kind === 'forecast'}
  <div class="pc days">{#each facts(w) as d, i}<div><Shape of={wmo(d.code)} size={112} /><p class="pc-num">{d.value}°</p><p class="pc-txt pc-dim">{d.note}</p><Cut text={d.label} size={25} papers={[['k', 'w', 'a', 'w', 'b'][i % 5]]} margin={16} seed={i} /></div>{/each}</div>
{:else}
  <div class="pc now"><Shape of={s.icon.replace('-night', '')} night={s.icon.endsWith('night')} size={250} /><div class="col"><Cut text="{s.temp}°" size={136} by="letter" papers={['w', 'a', 'k']} seed={3} ghost /><Cut text={s.city} size={38} papers={['k', 'b']} margin={14} {stack} /><p class="pc-txt">{s.text}, {s.min}° đến {s.max}°<br /><span class="pc-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div></div>
{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(22px * var(--d)); text-align: start; } .cp { width: calc(240px * var(--d)); height: calc(240px * var(--d)); } .col { display: grid; justify-items: start; gap: calc(4px * var(--d)); } .now .pc-txt { margin-inline-start: .45em; }
  .days { display: flex; gap: calc(12px * var(--d)); writing-mode: horizontal-tb; text-align: center; } .days > div { display: grid; justify-items: center; width: calc(116px * var(--d)); } .days .pc-num { font-size: calc(58px * var(--d)); line-height: 1; margin-left: .16em; } .days > div > :global(.cut) { margin-top: calc(5px * var(--d)); }
</style>
