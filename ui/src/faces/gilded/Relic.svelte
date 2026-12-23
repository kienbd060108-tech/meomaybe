<script lang="ts">
  // One drawn object that holds the measure, and its number in blackletter.
  import { cap, sun } from '../../lib/data.svelte'
  import { figure, pomodoroStep } from '../kit/facts'
  import { polar } from '../kit/draw'
  import type { FaceProps } from '../kit/types'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { ball, both, dagger, diamond, guilloche, leaf, sunburst, sword, volute } from './orn'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const f = $derived(figure(w)), k = $derived(f.frac ?? 0)
  const GLASS = 'M-42 -84C-42 -40 -7 -20 -7 0C-7 20 -42 40 -42 84L42 84C42 40 7 20 7 0C7 -20 42 -40 42 -84Z'
  const FLASK = 'M-11 -86L-11 -44C-40 -34 -54 -8 -54 18C-54 54 -30 74 0 74C30 74 54 54 54 18C54 -8 40 -34 11 -44L11 -86Z'
  const fit = (y: number) => both(leaf(50, y, 0, 18, .6, 6)) + `M-54 ${y - 5}L54 ${y - 5}L48 ${y + 5}L-48 ${y + 5}Z` + diamond(0, y, 8, 12)
  const flame = 'M0 -40C9 -24 13 -15 9 -4C7 4 -7 4 -9 -4C-12 -14 -3 -20 0 -40Z'
  const blade = sword(560)
  const candle = $derived(118 * (1 - k))
</script>
{#if w.kind === 'year'}
  <div class="gi sword">
    <p class="gi-goth">{f.big}<small>%</small></p>
    <Gold box="-2 -34 564 68" w={564} h={68}>{#snippet children(metal)}<path d={blade.blade} fill="var(--ink)" opacity=".3" /><path d={blade.blade} fill={metal} style:clip-path="inset(-10px {100 - k * 100}% -10px 0)" /><path d={blade.fuller} fill="var(--ground)" opacity=".6" /><Metal d={blade.hilt} fill={metal} />{/snippet}</Gold>
    <p class="gi-body">{cap(f.label)}, <span class="gi-dim">{f.note}</span></p>
  </div>
{:else}
  <div class="gi relic">
    {#if w.kind === 'compass'}
      <Gold box="-100 -100 200 200" w={210} h={210}>{#snippet children(metal)}
        <g fill="none" stroke={metal}><circle r="78" stroke-width="1.4" /><circle r="60" stroke-width=".7" /><path d={guilloche(69, 9, 40)} stroke-width=".5" opacity=".6" /></g>
        <Metal d={[45, 135, 225, 315].map(a => dagger(a, 4, 52, 7)).join('')} fill="var(--g1)" /><Metal d={[0, 90, 180, 270].map(a => dagger(a, 4, a ? 74 : 92, 9)).join('') + ball(0, 0, 6)} fill={metal} />
        <Metal d={sunburst(...polar(0, 0, 78, sun().azimuth), 19, 16)} fill="var(--g2)" />
      {/snippet}</Gold>
    {:else if w.kind === 'pomodoro'}
      <Gold box="-70 -110 140 210" w={140} h={210}>{#snippet children(metal)}
        <defs><radialGradient id="f{id}" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fffbe0" /><stop offset=".5" stop-color="#ffc44d" /><stop offset="1" stop-color="#d9531e" /></radialGradient></defs>
        <g transform="translate(0 {56 - candle})">{#if w.props.start}<g class="flame"><circle r="46" cy="-14" fill="url(#f{id})" opacity=".13" /><path d={flame} fill="url(#f{id})" /></g>{/if}<path d="M0 0V6" stroke="#1a120a" stroke-width="2.4" /><path d="M-17 {candle}L-17 6Q-17 1 -9 3Q0 7 9 3Q17 1 17 7L17 {candle}ZM-17 8Q-22 12 -20 {Math.min(candle, 26)}Q-18 {Math.min(candle, 32)} -16 {Math.min(candle, 24)}Z" fill="#ece0c4" /><path d="M9 4V{candle}L17 {candle}V7Z" fill="#8d7a58" opacity=".5" /></g>
        <Metal d={`M-40 56Q0 68 40 56L34 66Q0 76 -34 66Z` + `M-7 70L7 70L11 84L-11 84Z` + `M-34 92Q0 78 34 92L38 98L-38 98Z` + volute({ x: 36, y: 60, a: -20, len: 58, k0: 1, k1: 13, w: 4 })} fill={metal} />
      {/snippet}</Gold>
    {:else if w.kind === 'battery'}
      <Gold box="-70 -104 140 196" w={150} h={210}>{#snippet children(metal)}
        <clipPath id="c{id}"><path d={FLASK} /></clipPath><path d={FLASK} fill="var(--ink)" opacity=".14" />
        <g clip-path="url(#c{id})"><rect x="-60" y={74 - 118 * k} width="120" height="130" fill={k < .2 ? 'var(--blood)' : 'var(--g3)'} /><ellipse cy={74 - 118 * k} rx="54" ry="5" fill="var(--g2)" /><path d="M-40 -6C-46 20 -38 46 -20 58C-34 40 -36 18 -30 -10Z" fill="#fff" opacity=".35" /></g>
        <path d={FLASK} fill="none" stroke={metal} stroke-width="3" /><Metal d={`M-16 -98L16 -98L13 -84L-13 -84Z` + leaf(-12, -44, 118, 46, -1, 10) + leaf(12, -44, 62, 46, 1, 10) + leaf(0, -44, 90, 40, .1, 9) + `M-34 74L34 74L40 86L-40 86Z`} fill={metal} />
      {/snippet}</Gold>
    {:else}
      <Gold box="-70 -110 140 220" w={140} h={220}>{#snippet children(metal)}
        <clipPath id="c{id}"><path d={GLASS} /></clipPath><path d={GLASS} fill="var(--ink)" opacity=".12" />
        <g clip-path="url(#c{id})" fill="var(--g3)"><rect x="-50" y={-84 + 78 * k} width="100" height={78 * (1 - k) + 8} /><path d="M-60 {84 - 8 - 64 * k}Q0 {84 - 30 - 64 * k} 60 {84 - 8 - 64 * k}V90H-60Z" />{#if k < 1}<rect x="-1.2" y="0" width="2.4" height="84" />{/if}</g>
        <path d={GLASS} fill="none" stroke={metal} stroke-width="2.6" /><Metal d={fit(-92) + fit(92) + `M-46 -88L-42 -88L-42 88L-46 88ZM42 -88L46 -88L46 88L42 88Z`} fill={metal} />
      {/snippet}</Gold>
    {/if}
    <div>
      <p class={['gi-goth', { timer: w.kind === 'pomodoro' }]}>{w.kind === 'compass' ? cap(f.label.replace('mặt trời ở hướng ', '')) : f.big}{#if f.unit === '%'}<small>%</small>{/if}</p>
      <p class="gi-caps">{w.kind === 'compass' ? 'Hướng mặt trời' : f.unit === 'ngày' ? `ngày ${f.label}` : cap(f.label)}</p>
      <p class="gi-body gi-dim">{cap(f.note)}</p>
      {#if w.kind === 'pomodoro' && edit}<button data-live class="gi-body gi-gold" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Thổi tắt' : 'Thắp nến'}</button>{/if}
    </div>
  </div>
{/if}
<style>
  .relic { display: flex; align-items: center; gap: calc(26px * var(--d)); text-align: start; }
  .gi-goth { font-size: calc(124px * var(--d)); line-height: 1; }
  .timer { font-variant-numeric: tabular-nums; }
  small { font-size: .5em; margin-inline-start: .1em; }
  .relic .gi-caps { max-inline-size: 17em; }
  .sword { display: grid; justify-items: var(--al); writing-mode: horizontal-tb; }
  .sword .gi-goth { font-size: calc(112px * var(--d)); }
  button { background: none; border: 0; padding: 4px 0; cursor: pointer; text-decoration: underline; text-underline-offset: .2em; }
  .flame { animation: flame 1.7s ease-in-out infinite; transform-origin: 0 2px; }
  @keyframes flame { 30% { transform: scale(.96, 1.07) skewX(3deg); } 65% { transform: scale(1.04, .94) skewX(-3deg); } }
</style>
