<script lang="ts">
  import { cap, sun } from '../../lib/data.svelte'
  import { polar, ticks } from '../kit/draw'
  import { facts, figure, NO_WEATHER, sky, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Dial from './Dial.svelte'
  import Drop from './Drop.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const s = $derived(sky()), f = $derived(figure(w)), az = $derived(w.kind === 'compass' ? sun().azimuth : 0), rows = $derived(w.kind === 'forecast' ? facts(w) : [])
  const WORD: Record<string, string> = { clear: 'nắng', partly: 'ít mây', cloudy: 'nhiều mây', fog: 'sương mù', drizzle: 'mưa phùn', rain: 'mưa', showers: 'mưa rào', sleet: 'mưa đá', snow: 'tuyết', storm: 'dông', unknown: 'chưa rõ' }
</script>
{#if w.kind === 'compass'}
  <!-- Wrist compass: strap lugs, oil-filled capsule, the card floats so that the sun's bearing sits under the lubber line. -->
  <div class="di now"><svg class="di-svg cp" viewBox="-124 -140 248 280" aria-hidden="true"><defs><radialGradient id="o{id}" cx=".4" cy=".32"><stop offset="0" stop-color="#fff" stop-opacity=".22" /><stop offset=".6" stop-color="#fff" stop-opacity="0" /></radialGradient></defs>
      <path d="M-58 -138H58L74 -96H-74ZM-58 138H58L74 96H-74Z" fill="#141f23" /><circle r="120" fill="#1b282d" /><circle r="119" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2" /><path d={ticks(0, 0, 108, 117, 72)} stroke="#6d7b80" stroke-width="2.6" /><circle r="102" fill="var(--dial)" />
      <g class="card" style:transform="rotate({-az}deg)"><path d={ticks(0, 0, 84, 95, 36)} stroke="var(--lume)" stroke-width="1.8" /><path d={ticks(0, 0, 79, 95, 8)} stroke="var(--lume)" stroke-width="4" />{#each ['B', 'Đ', 'N', 'T'] as d, i}{const p = $derived(polar(0, 0, 62, i * 90))}<text x={p[0]} y={p[1]} font-size="31" fill={i ? 'var(--lume)' : 'var(--hot)'} transform="rotate({i * 90} {p[0]} {p[1]})">{d}</text>{/each}<path d="M0 -40L9 0L0 40L-9 0Z" fill="none" stroke="var(--lume)" stroke-width="2" /></g>
      <path d="M-9 -116H9L0 -92Z" fill="var(--hot)" /><path d="M0 -90V90" stroke="var(--hot)" stroke-width="1.6" opacity=".8" /><circle r="102" fill="url(#o{id})" /><circle cx="42" cy="-54" r="9" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" /></svg>
    <div><p class="di-ttl big">{cap(f.label.replace('mặt trời ở hướng ', ''))}</p><p class="di-txt">Hướng mặt trời, {f.big} độ<br /><span class="di-dim">{cap(f.note)}</span></p></div></div>
{:else if !s}<p class="di di-ttl none">{NO_WEATHER}</p>
{:else if w.kind === 'forecast'}
  <div class="di drops">{#each rows as d, i}<div><div class="slot"><Drop size={86 + 46 * (d.high ?? 0)} seed={i}><p class="di-num">{d.value}°</p></Drop></div><p class="di-ttl">{d.label}</p><p class="di-txt">{d.note}<br /><span class="di-dim">{WORD[wmo(d.code)]}</span></p></div>{/each}</div>
{:else}
  <div class="di now"><Dial at={(+s.temp + 5) / 50} marks={[-5, 5, 15, 25, 35, 45]} size={270} red={.8}><p class="di-num t">{s.temp}°</p></Dial><div><p class="di-ttl big">{s.city}</p><p class="di-txt">{s.text}, {s.min}° đến {s.max}°<br /><span class="di-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div></div>
{/if}
<style>
  .now { display: flex; align-items: center; gap: calc(28px * var(--d)); text-align: start; } .big { font-size: calc(62px * var(--d)); } .t { font-size: calc(52px * var(--d)); } .none { font-size: calc(38px * var(--d)); }
  .cp { width: calc(248px * var(--d)); height: calc(280px * var(--d)); filter: drop-shadow(0 calc(10px * var(--d)) calc(10px * var(--d)) #0007); } .card { transition: transform .8s ease-out; }
  .drops { display: flex; gap: calc(14px * var(--d)); writing-mode: horizontal-tb; text-align: center; } .drops > div { width: calc(134px * var(--d)); } .slot { display: grid; place-items: center; height: calc(140px * var(--d)); } .drops .di-num { font-size: calc(40px * var(--d)); } .drops .di-ttl { font-size: calc(24px * var(--t)); margin-top: calc(6px * var(--d)); }
</style>
