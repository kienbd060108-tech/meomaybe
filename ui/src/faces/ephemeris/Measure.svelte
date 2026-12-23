<script lang="ts">
  import { feed } from '../../lib/data.svelte'
  import { arc, polar, ticks, trace } from '../kit/draw'
  import { facts, figure } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { dot, spike } from './sky'
  let { w }: FaceProps = $props()
  const rows = $derived(facts(w)), f = $derived(figure(w))
  const R = [128, 96, 64], HUE = ['var(--accent)', 'var(--accent2)', 'var(--ink)']
  const rule = (n: number, W: number) => Array.from({ length: n + 1 }, (_, i) => `M${(i * W / n).toFixed(1)} 0V${i % 10 ? i % 5 ? -7 : -11 : -17}`).join('')
</script>
{#if w.kind === 'system'}
  <div class="sys"><svg class="ep-svg" viewBox="-146 -146 292 292" aria-hidden="true"><path d={ticks(0, 0, 134, 142, 100, 0, 360, i => i % 10 === 0)} stroke="var(--ink)" stroke-width=".9" opacity=".65" /><path d={ticks(0, 0, 134, 145, 10)} stroke="var(--ink)" stroke-width="1.8" />
      {#each rows as r, i}{const a = $derived((r.frac ?? 0) * 360)}{const p = $derived(polar(0, 0, R[i], a))}<circle r={R[i]} fill="none" stroke="var(--ink)" stroke-width="1" opacity=".6" />{#if r.frac != null}<path d={arc(0, 0, R[i], 0, Math.max(.5, a))} fill="none" stroke={HUE[i]} stroke-width="3" /><circle cx={p[0]} cy={p[1]} r="14" fill="var(--ground)" /><circle cx={p[0]} cy={p[1]} r={10 - i * 1.5} fill={HUE[i]} />{/if}{/each}<path d={spike(0, 0, 26, 8, .42)} fill="var(--ink)" /></svg>
    <div class="leg">{#each rows as r, i}<svg class="ep-svg k" viewBox="-10 -10 20 20" aria-hidden="true"><circle r={8 - i} fill={HUE[i]} /></svg><p class="ep-txt">{r.label}{#if r.note}<br /><span class="ep-dim">{r.note}</span>{/if}</p><p class="ep-num">{r.value}<small class="ep-txt">{r.unit}</small></p>{/each}{#if !feed.stats}<p class="ep-txt ep-dim wide">Đang đọc thông số máy</p>{/if}</div></div>
{:else if w.kind === 'network'}
  <!-- Light curves, the way brightness is plotted night after night: one dot per real sample. -->
  <div class="net">{#each rows as r, i}<p class="ep-txt">{r.label}<br /><span class="v"><span class="ep-num">{r.value}</span><small class="ep-txt">{r.unit}</small></span></p><svg class="ep-svg" viewBox="0 0 330 84" aria-hidden="true"><path d="M0 0V84H330" fill="none" stroke="var(--ink)" stroke-width="1.2" /><path d={Array.from({ length: 5 }, (_, k) => `M0 ${k * 21}H-7`).join('') + Array.from({ length: 13 }, (_, k) => `M${k * 27.5} 84V${k % 3 ? 88 : 92}`).join('')} stroke="var(--ink)" stroke-width="1.2" /><path d={trace(r.hist, 326, 78).map(([x, y]) => dot(x, y + 3, 2.6)).join('')} fill={HUE[i]} /></svg>{/each}</div>
{:else if w.kind === 'battery'}
  <!-- A quadrant: ninety degrees stand for a full charge, the sight line for what is left. -->
  {const p = $derived(polar(0, 0, 196, 90 * (f.frac ?? 0)))}
  <div class="bat"><svg class="ep-svg" viewBox="-8 -214 222 226" aria-hidden="true"><g fill="none" stroke="var(--ink)"><path d="M0 -206V0H206" stroke-width="2" /><path d={arc(0, 0, 206, 0, 90)} stroke-width="2" /><path d={arc(0, 0, 180, 0, 90)} stroke-width=".9" /><path d={ticks(0, 0, 180, 192, 91, 0, 90)} stroke-width=".8" opacity=".7" /><path d={ticks(0, 0, 180, 206, 10, 0, 90)} stroke-width="1.6" /><path d={arc(0, 0, 120, 0, 90) + arc(0, 0, 60, 0, 90)} stroke-width=".7" opacity=".5" /></g>{#if f.frac != null}<path d="M0 0L{p[0]} {p[1]}" stroke="var(--accent)" stroke-width="2.6" /><path d={spike(p[0], p[1], 17, 4, .28)} fill="var(--accent)" />{/if}<circle r="6" fill="var(--ink)" /></svg>
    <div>{#if f.frac == null}<p class="ep-ttl none">{f.label}</p>{:else}<p class="ep-num">{f.big}<small>%</small></p>{/if}<p class="ep-txt">{f.frac == null ? '' : 'Pin, '}{f.note}</p></div></div>
{:else}
  <div class="rules">{#each rows as r}<div><p class="ep-ttl"><span>{r.label}</span><span>{r.value} <small class="ep-txt">{r.unit}</small></span></p><svg class="ep-svg" viewBox="0 -26 420 34" aria-hidden="true"><path d="M0 0H420M0 4H420" stroke="var(--ink)" stroke-width="1.2" /><path d={rule(100, 420)} stroke="var(--ink)" stroke-width=".9" opacity=".8" />{#if r.frac != null}<path d="M0 2H{420 * r.frac}" stroke="var(--accent)" stroke-width="5" /><path d={spike(420 * r.frac, 2, 22, 4, .2)} fill="var(--accent)" />{/if}</svg><p class="ep-txt ep-dim">{r.note}</p></div>{/each}{#if !feed.stats}<p class="ep-txt ep-dim">Đang đọc thông số máy</p>{/if}</div>
{/if}
<style>
  small { margin-inline-start: .25em; letter-spacing: 0; } .none { font-size: calc(46px * var(--d)); }
  .sys { display: flex; align-items: center; gap: calc(34px * var(--d)); writing-mode: horizontal-tb; text-align: start; } .sys > svg { width: calc(300px * var(--d)); height: calc(300px * var(--d)); } .leg { display: grid; grid-template-columns: auto auto auto; align-items: center; gap: calc(22px * var(--d)) calc(14px * var(--d)); } .leg .ep-num { font-size: calc(56px * var(--d)); justify-self: end; } .k { width: calc(18px * var(--d)); height: calc(18px * var(--d)); } .wide { grid-column: 1 / -1; }
  .net { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(26px * var(--d)) calc(30px * var(--d)); writing-mode: horizontal-tb; text-align: start; } .net svg { width: calc(330px * var(--d)); height: calc(84px * var(--d)); } .net .ep-num { font-size: calc(56px * var(--d)); display: inline-block; } .v { display: flex; align-items: flex-end; margin-top: calc(12px * var(--d)); } .v small { line-height: .9; }
  .bat { display: flex; align-items: flex-end; gap: calc(26px * var(--d)); text-align: start; } .bat svg { width: calc(222px * var(--d)); height: calc(226px * var(--d)); } .bat .ep-num { font-size: calc(128px * var(--d)); } .bat .ep-num small { font-size: .5em; margin-inline-start: .08em; } .bat .ep-txt { margin-block-start: calc(18px * var(--d)); }
  .rules { display: grid; gap: calc(20px * var(--d)); writing-mode: horizontal-tb; text-align: start; } .rules .ep-ttl { display: flex; justify-content: space-between; align-items: baseline; font-size: calc(36px * var(--d)); } .rules svg { width: calc(420px * var(--d)); height: calc(34px * var(--d)); margin-block: calc(8px * var(--d)) calc(9px * var(--d)); }
</style>
