<script lang="ts">
  import { minute, sayDate, two, WEEKDAYS } from '../../lib/data.svelte'
  import { arc, polar, ticks } from '../kit/draw'
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Decal from './Decal.svelte'
  import Gauge from './Gauge.svelte'
  import Odo from './Odo.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes())
  // A whole day on one tachometer: idle at midnight, redline after six in the evening.
  const A = -122, S = 244, deg = (x: number) => A + x / 24 * S
  const at = $derived(deg(h + m / 60))
  const night = Array.from({ length: 12 }, (_, i) => arc(0, 0, 303, deg(18 + i / 2) + .5, deg(18.5 + i / 2) - .5)).join('')
</script>
{#if w.kind === 'worldclock'}
  <div class="tg zones">{#each facts(w) as z}<div><Gauge at={z.frac} size={176} red={.75}><p class="tg-num z">{z.value}</p></Gauge><p class="tg-txt">{z.label}<br /><span class="tg-dim">{z.note}</span></p></div>{/each}</div>
{:else if w.cut === 1}
  <div class="tg odo"><Odo value="{two(h)}:{two(m)}" size={190} red={1} /><p class="tg-txt">{sayDate(now)}</p></div>
{:else if w.cut === 2}
  <div class="tg"><Decal size={230} stripes text="{two(h)}:{two(m)}" /></div>
{:else}
  <div class="tg tach">
    <svg class="tg-svg" viewBox="-360 -360 720 720" aria-hidden="true">
      <path d={arc(0, 0, 292, A, deg(18))} fill="none" stroke="var(--ink)" stroke-width="2.5" /><path d={night} fill="none" stroke="var(--accent)" stroke-width="22" />
      <path d={ticks(0, 0, 292, 306, 97, A, A + S, i => i % 4 === 0 || i > 72)} stroke="var(--ink)" stroke-width="2" opacity=".7" /><path d={ticks(0, 0, 292, 318, 25, A, A + S, i => i % 2 === 0)} stroke="var(--ink)" stroke-width="4" /><path d={ticks(0, 0, 292, 324, 13, A, A + S)} stroke="var(--ink)" stroke-width="7" />
      {#each Array(13) as _, i}{const p = $derived(polar(0, 0, 345, deg(i * 2)))}<text class="no" x={p[0]} y={p[1]} text-anchor="middle" dominant-baseline="central" style:fill={i * 2 >= 18 ? 'var(--accent)' : null}>{i * 2}</text>{/each}
      <g class="needle" style:transform="rotate({at}deg)"><path d="M-6 -238L-1.6 -330H1.6L6 -238Z" fill={w.props.inner || 'var(--accent)'} /><path d="M-3.4 -292L-1.6 -330H1.6L3.4 -292Z" fill="var(--ink)" /></g>
    </svg>
    <div><p class="tg-num" style:color={w.props.inner || null}>{two(h)}:{two(m)}</p><p class="tg-txt">{WEEKDAYS[now.getDay()]} {now.getDate()} tháng {now.getMonth() + 1}</p></div>
  </div>
{/if}
<style>
  .tach { position: relative; width: calc(720px * var(--d)); height: calc(720px * var(--d)); writing-mode: horizontal-tb; }
  .tach svg { width: 100%; height: 100%; }
  .tach .no { font: 900 32px 'Big Shoulders Variable'; }
  .tach > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: calc(20px * var(--d)); padding-bottom: 6%; box-sizing: border-box; }
  .tach .tg-num { font-size: calc(214px * var(--d)); }
  .tach .tg-txt { font-size: calc(30px * var(--d)); }
  .needle { transition: transform .8s cubic-bezier(.3, 1.5, .5, 1); }
  .odo { display: grid; justify-items: var(--al); gap: calc(18px * var(--d)); }
  .odo .tg-txt { font-size: calc(26px * var(--t)); }
  .zones { display: flex; gap: calc(26px * var(--d)); text-align: center; }
  .zones > div { display: grid; justify-items: center; gap: calc(4px * var(--d)); }
  .z { font-size: calc(46px * var(--d)); }
</style>
