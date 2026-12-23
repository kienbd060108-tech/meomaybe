<script lang="ts">
  // Things that come round: a returning comet, the year about the sun, an eclipse that lasts one round of work, the sun's bearing.
  import { cap, dayOfYear, daysInYear, minute, sun } from '../../lib/data.svelte'
  import { arc, polar, ticks } from '../kit/draw'
  import { figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { spike } from './sky'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const f = $derived(figure(w)), k = $derived(f.frac ?? 0), now = $derived(minute())
  const ell = (a: number, x = 210, y = 74): [number, number] => [+(x * Math.cos(a)).toFixed(1), +(y * Math.sin(a)).toFixed(1)]
  // The comet starts at the far left and meets its star, near the right end, on the day itself.
  const tilt = (i: number) => Math.PI + i * Math.PI, c = $derived(ell(tilt(k)))
  const run = $derived('M' + Array.from({ length: 41 }, (_, i) => ell(tilt(k * i / 40))).join('L'))
  const y = $derived(dayOfYear(now) / daysInYear(now.getFullYear()) * 360), earth = $derived(polar(0, 0, 150, y))
</script>
{#if w.kind === 'countdown'}
  <div class="cd"><svg class="ep-svg" viewBox="-224 -96 448 192" aria-hidden="true"><ellipse rx="210" ry="74" fill="none" stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="1.5 7" stroke-linecap="round" /><path d={run} fill="none" stroke="var(--accent)" stroke-width="2.4" /><path d={spike(196, 0, 24, 8, .4)} fill="var(--ink)" /><circle cx={c[0]} cy={c[1]} r="17" fill="var(--ground)" /><path d={spike(c[0], c[1], 19, 4, .26)} fill="var(--accent)" /></svg>
    <p class="ep-num">{f.big}</p><div><p class="ep-ttl">{f.unit === 'ngày' ? `ngày ${f.label}` : f.label}</p><p class="ep-txt ep-dim">{cap(f.note)}</p></div></div>
{:else if w.kind === 'year'}
  <div class="yr"><svg class="ep-svg" viewBox="-190 -190 380 380" aria-hidden="true"><circle r="150" fill="none" stroke="var(--ink)" stroke-width="1.1" opacity=".75" /><path d={ticks(0, 0, 150, 160, 12)} stroke="var(--ink)" stroke-width="1.8" /><path d={ticks(0, 0, 150, 155, 73)} stroke="var(--ink)" stroke-width=".8" opacity=".7" />{#each { length: 12 } as _, i}{const p = $derived(polar(0, 0, 175, i * 30 + 15))}<text x={p[0]} y={p[1]}>{i + 1}</text>{/each}
      <path d={arc(0, 0, 150, 0, y)} fill="none" stroke="var(--accent)" stroke-width="2.8" /><g transform="translate({earth[0]} {earth[1]})"><circle r="17" fill="var(--ground)" /><circle r="11" fill="var(--accent)" /></g></svg><div><p class="ep-num">{f.big}<small>%</small></p><p class="ep-txt">{f.label}<br /><span class="ep-dim">{f.note}</span></p></div></div>
{:else if w.kind === 'pomodoro'}
  <!-- First contact when the round starts, totality when it is done. -->
  <div class="pom"><svg class="ep-svg" viewBox="-130 -130 260 260" aria-hidden="true"><mask id="e{id}"><rect x="-130" y="-130" width="260" height="260" fill="#fff" /><circle cx={(1 - k) * 160} cy={(1 - k) * -28} r="76" fill="#000" /></mask><circle r="78" fill="var(--accent)" mask="url(#e{id})" /><circle r="78" fill="none" stroke="var(--accent)" stroke-width="1.5" /><path d={ticks(0, 0, 90, 118, 36)} stroke="var(--accent)" stroke-width="1.7" /><path d={ticks(0, 0, 90, 104, 72)} stroke="var(--accent)" stroke-width="1" /></svg>
    <div><p class="ep-num">{f.big}</p><p class="ep-txt">{f.label}<br /><span class="ep-dim">{cap(f.note)}</span></p>{#if edit}<button data-live class="ep-txt ep-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Dừng lại' : 'Bắt đầu'}</button>{/if}</div></div>
{:else}
  <div class="pom"><svg class="ep-svg" viewBox="-130 -130 260 260" aria-hidden="true"><g fill="none" stroke="var(--ink)"><circle r="104" stroke-width="1.6" /><circle r="98" stroke-width=".8" /><path d={ticks(0, 0, 98, 104, 72)} /><circle r="44" stroke-width=".8" /></g>
      <path d={[45, 135, 225, 315].map(a => `M0 0L${polar(0, 0, 16, a - 45)}L${polar(0, 0, 66, a)}ZM0 0L${polar(0, 0, 16, a + 45)}L${polar(0, 0, 66, a)}Z`).join('')} fill="none" stroke="var(--ink)" stroke-width="1" /><g stroke="var(--ink)" stroke-width="1">{#each [0, 90, 180, 270] as a}<path d="M0 0L{polar(0, 0, 18, a - 45)}L{polar(0, 0, 94, a)}Z" fill="var(--ink)" /><path d="M0 0L{polar(0, 0, 18, a + 45)}L{polar(0, 0, 94, a)}Z" fill="var(--ground)" />{/each}</g>
      {#each ['B', 'Đ', 'N', 'T'] as d, i}{const p = $derived(polar(0, 0, 119, i * 90))}<text x={p[0]} y={p[1]}>{d}</text>{/each}{const s = $derived(polar(0, 0, 101, sun().azimuth))}<g transform="translate({s[0]} {s[1]})"><circle r="19" fill="var(--ground)" /><circle r="9" fill="var(--accent)" /><path d={ticks(0, 0, 12, 18, 16)} stroke="var(--accent)" stroke-width="1.6" /></g></svg>
    <div><p class="ep-ttl big">{cap(f.label.replace('mặt trời ở hướng ', ''))}</p><p class="ep-txt">Hướng mặt trời, {f.big} độ<br /><span class="ep-dim">{cap(f.note)}</span></p></div></div>
{/if}
<style>
  text { font-size: 17px; } small { font-size: .5em; margin-inline-start: .08em; }
  .cd { display: grid; grid-template-columns: auto auto; align-items: center; justify-content: start; gap: calc(16px * var(--d)) calc(24px * var(--d)); text-align: start; writing-mode: horizontal-tb; } .cd svg { grid-column: 1 / -1; width: calc(448px * var(--d)); height: calc(192px * var(--d)); } .cd .ep-num { font-size: calc(138px * var(--d)); } .cd .ep-ttl { font-size: calc(33px * var(--d)); max-inline-size: 9.5em; margin-bottom: 4px; }
  .yr { position: relative; width: calc(400px * var(--d)); height: calc(400px * var(--d)); writing-mode: horizontal-tb; } .yr svg { width: 100%; height: 100%; } .yr > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; text-align: center; gap: calc(16px * var(--d)); } .yr .ep-num { font-size: calc(104px * var(--d)); }
  .pom { display: flex; align-items: center; gap: calc(30px * var(--d)); text-align: start; } .pom svg { width: calc(260px * var(--d)); height: calc(260px * var(--d)); } .pom .ep-num { font-size: calc(136px * var(--d)); margin-block-end: calc(22px * var(--d)); } .big { font-size: calc(92px * var(--d)); }
  button { background: none; border: 0; padding: 4px 0; cursor: pointer; }
</style>
