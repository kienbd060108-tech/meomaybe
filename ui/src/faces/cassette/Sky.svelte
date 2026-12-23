<script lang="ts">
  import { cap, sun } from '../../lib/data.svelte'
  import { polar, ticks } from '../kit/draw'
  import { figure, NO_WEATHER, sky } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Icon from './Icon.svelte'
  let { w }: FaceProps = $props()
  const s = $derived(sky()), f = $derived(figure(w)), az = $derived(w.kind === 'compass' ? sun().azimuth : 0)
</script>
{#if w.kind === 'compass'}
  <!-- A turntable from above: the arm swings round to where the sun stands. -->
  <div class="ca now"><svg class="ca-svg pl" viewBox="-124 -124 248 248" aria-hidden="true"><circle r="118" fill="#b9b3a8" /><path d={ticks(0, 0, 111, 117, 96)} stroke="#2a211d" stroke-width="3" /><circle r="108" fill="#14110f" />{#each [101, 95, 88, 82] as r}<circle {r} fill="none" stroke="#fff" stroke-opacity=".1" />{/each}
      {#each ['B', 'Đ', 'N', 'T'] as d, i}{const p = $derived(polar(0, 0, 62, i * 90))}<text x={p[0]} y={p[1]} style:fill={i ? '#e9dfc8' : 'var(--accent)'}>{d}</text>{/each}
      <circle r="32" fill="var(--accent)" /><circle r="25" fill="none" stroke="#0004" />
      <g transform="rotate({az})"><path d="M0 8V-84" stroke="#0007" stroke-width="7" transform="translate(4 5)" /><path d="M0 18V-84" stroke="#e8e3d9" stroke-width="6" stroke-linecap="round" /><path d="M-9 -80H9L7 -112H-7Z" fill="#e8e3d9" /><path d="M-4 -112H4V-118H-4Z" fill="var(--accent)" /><rect x="-10" y="14" width="20" height="15" rx="3" fill="#8f897f" /></g><circle r="10" fill="#e8e3d9" /><circle r="4" fill="#2a211d" /></svg>
    <div><p class="ca-hand big">{cap(f.label.replace('mặt trời ở hướng ', ''))}</p><p class="ca-txt">Hướng mặt trời, {f.big} độ<br /><span class="ca-dim">{cap(f.note)}</span></p></div></div>
{:else if !s}<p class="ca ca-hand none">{NO_WEATHER}</p>
{:else}
  <div class="ca now"><div class="stick"><Icon of={s.icon.replace('-night', '')} night={s.icon.endsWith('night')} /></div>
    <div><p class="ca-hand t">{s.temp}°</p><p class="ca-dymo">{s.city}</p><p class="ca-txt">{s.text}, {s.min}° đến {s.max}°<br /><span class="ca-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div></div>
{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(28px * var(--d)); text-align: start; }
  .pl { width: calc(244px * var(--d)); height: calc(244px * var(--d)); filter: drop-shadow(0 calc(10px * var(--d)) calc(10px * var(--d)) #0007); } .pl text { font: 700 25px 'Podkova Variable'; text-anchor: middle; dominant-baseline: central; }
  .big { font-size: calc(74px * var(--d)); }
  .none { font-size: calc(36px * var(--d)); }
  .t { font-size: calc(148px * var(--d)); line-height: 1; } .ca-dymo { font-size: calc(26px * var(--t)); margin-block: calc(4px * var(--d)) calc(12px * var(--d)); transform: rotate(-1.2deg); writing-mode: horizontal-tb; }
  .stick { width: calc(190px * var(--d)); height: calc(190px * var(--d)); padding: calc(24px * var(--d)); box-sizing: border-box; color: #2b3154; border-radius: 50% 47% 52% 48% / 48% 52% 47% 53%; background: radial-gradient(circle at 30% 25%, #fffdf5, #f1e6cd); transform: rotate(-5deg); box-shadow: 0 calc(8px * var(--d)) calc(12px * var(--d)) calc(-2px * var(--d)) #0008; }
</style>
