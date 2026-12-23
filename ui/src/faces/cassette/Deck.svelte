<script lang="ts">
  // The machines: level meters, open reels, a penlight cell, and the two sides of a tape for work and rest.
  import { cap, dayOfYear, daysInYear, feed, minute } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { facts, figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { pack } from './parts'
  import Tape from './Tape.svelte'
  import Vu from './Vu.svelte'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const rows = $derived(facts(w)), f = $derived(figure(w))
  const HOLES = [0, 120, 240].map(a => { const [x, y] = polar(0, 0, 52, a), t = polar(0, 0, 1, a + 90); return `M${x - t[0] * 24} ${y - t[1] * 24}Q${x * 1.72 - t[0] * 40} ${y * 1.72 - t[1] * 40} ${x * 1.52} ${y * 1.52}Q${x * 1.72 + t[0] * 40} ${y * 1.72 + t[1] * 40} ${x + t[0] * 24} ${y + t[1] * 24}Q${x * .72} ${y * .72} ${x - t[0] * 24} ${y - t[1] * 24}Z` }).join('')
</script>
<!-- One metal reel seen from the front; `k` is how much tape it still holds. -->
{#snippet reel(k: number, turn: number)}
  <circle r="100" fill="#cfcac1" opacity=".16" /><circle r={pack(k, 36, 94)} fill="#4a3123" /><g fill="none" stroke="#fff" stroke-opacity=".08"><circle r={pack(k, 36, 94) * .9} /><circle r={pack(k, 36, 94) * .8} /></g>
  <g transform="rotate({turn})"><path d="M-100 0a100 100 0 1 0 200 0a100 100 0 1 0 -200 0Z{HOLES}" fill="url(#al{id})" fill-rule="evenodd" stroke="#0005" stroke-width="1.2" /><path d={HOLES} fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" transform="scale(.985)" /></g>
  <circle r="25" fill="#26211f" /><circle r="25" fill="none" stroke="#fff5" /><path d="M0 -14V14M-12 -7L12 7M-12 7L12 -7" stroke="#cfcac1" stroke-width="5" stroke-linecap="round" />
{/snippet}
{#snippet metal()}<defs><linearGradient id="al{id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8f5ee" /><stop offset=".35" stop-color="#b9b3a8" /><stop offset=".55" stop-color="#e6e1d7" /><stop offset="1" stop-color="#8f897f" /></linearGradient></defs>{/snippet}
{#if w.kind === 'system' || w.kind === 'network'}
  <div class="ca row">{#each rows as r}<div class="ch"><Vu at={r.frac} marks={w.kind === 'network' ? ['', '', '', '', ''] : [0, 20, 40, 60, 80, 100]} name={r.label} size={234} red={w.kind === 'network' ? 1 : .8} /><p class="ca-slab">{r.value}<span class="ca-txt"> {r.unit}</span></p>{#if r.note}<p class="ca-txt ca-dim">{r.note}</p>{/if}</div>{/each}
    {#if !feed.stats}<p class="ca-txt ca-dim" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}</div>
{:else if w.kind === 'disks'}
  <div class="ca row">{#each rows as r, i}<div class="ch"><svg class="ca-svg rl" viewBox="-104 -104 208 208" aria-hidden="true">{@render metal()}{@render reel(r.frac ?? 0, 20 + i * 50)}</svg><p class="ca-hand">{r.label}</p><p class="ca-txt">{r.value} {r.unit}<br /><span class="ca-dim">{r.note}</span></p></div>{/each}</div>
{:else if w.kind === 'battery'}
  <div class="ca row mid"><svg class="ca-svg aa" viewBox="0 0 108 252" aria-hidden="true"><defs><linearGradient id="b{id}"><stop offset="0" stop-color="#000" stop-opacity=".5" /><stop offset=".22" stop-color="#fff" stop-opacity=".42" /><stop offset=".45" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".55" /></linearGradient><clipPath id="k{id}"><rect x="6" y="20" width="96" height="226" rx="9" /></clipPath></defs>
      <rect x="37" y="2" width="34" height="24" rx="5" fill="#c9c3b8" /><g clip-path="url(#k{id})"><rect x="6" y="20" width="96" height="226" fill="#2a2421" /><rect x="6" y={246 - 226 * (f.frac ?? 0)} width="96" height="230" fill="var(--accent)" /><path d="M6 {246 - 226 * (f.frac ?? 0)}H102" stroke="var(--paper)" stroke-width="5" /></g><path d="M54 40V60M44 50H64" stroke="var(--paper)" stroke-width="5" /><path d="M44 228H64" stroke="var(--paper)" stroke-width="5" /><rect x="6" y="20" width="96" height="226" rx="9" fill="url(#b{id})" /><rect x="37" y="2" width="34" height="19" rx="5" fill="url(#b{id})" /></svg>
    <div>{#if f.frac == null}<p class="ca-hand lb">{f.label}</p>{:else}<p class="ca-hand n">{f.big}<small>%</small></p>{/if}<p class="ca-txt">{f.frac == null ? '' : 'Pin, '}{f.note}</p></div></div>
{:else if w.kind === 'pomodoro'}
  <div class="ca pom"><Tape at={f.frac ?? 0} spin={!!w.props.start} side={w.props.resting ? 'B' : 'A'} size={430}><p class="ca-hand pt">{f.big}</p></Tape>
    <p class="ca-hand">{f.label}</p><p class="ca-txt ca-dim">{w.props.resting ? 'Mặt B' : 'Mặt A'}, {f.note}</p>{#if edit}<button data-live class="ca-txt" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Bấm dừng' : 'Bấm phát'}</button>{/if}</div>
{:else}
  {const d = $derived(minute())}{const n = $derived(dayOfYear(d))}{const all = $derived(daysInYear(d.getFullYear()))}
  <div class="ca yr"><svg class="ca-svg" viewBox="0 0 560 262" aria-hidden="true">{@render metal()}
      <path d="M{104 - pack(1 - n / all, 36, 94)} 104L196 238H364L{456 + pack(n / all, 36, 94)} 104" fill="none" stroke="#4a3123" stroke-width="4" />
      <g transform="translate(104 104)">{@render reel(1 - n / all, 12)}</g><g transform="translate(456 104)">{@render reel(n / all, 40)}</g>
      <circle cx="196" cy="231" r="10" fill="#cfcac1" /><circle cx="364" cy="231" r="10" fill="#cfcac1" /><rect x="232" y="212" width="96" height="38" rx="5" fill="#26211f" /><rect x="232" y="212" width="96" height="6" rx="3" fill="var(--accent)" /></svg>
    <p class="ca-slab n">{f.big}<small>%</small></p><p class="ca-txt">{cap(f.label)}, <span class="ca-dim">{f.note}</span></p></div>
{/if}
<style>
  .row { display: flex; gap: calc(22px * var(--d)); text-align: start; writing-mode: horizontal-tb; }
  .mid { align-items: center; gap: calc(28px * var(--d)); }
  .ch .ca-slab { font-size: calc(48px * var(--d)); line-height: 1.1; margin-top: calc(10px * var(--d)); }
  .ch .ca-hand { font-size: calc(32px * var(--d)); margin-top: calc(10px * var(--d)); }
  .rl { width: calc(196px * var(--d)); height: calc(196px * var(--d)); filter: drop-shadow(0 calc(9px * var(--d)) calc(9px * var(--d)) #0007); }
  .aa { width: calc(98px * var(--d)); height: calc(229px * var(--d)); filter: drop-shadow(0 calc(9px * var(--d)) calc(9px * var(--d)) #0007); }
  .mid .n { font-size: calc(118px * var(--d)); line-height: 1.05; } .lb { font-size: calc(44px * var(--d)); } small { font-size: .5em; margin-inline-start: .08em; }
  .pom { display: grid; justify-items: start; writing-mode: horizontal-tb; } .pom > .ca-hand { font-size: calc(38px * var(--d)); margin-top: calc(16px * var(--d)); }
  .pt { font-size: calc(84px * var(--d)); line-height: 1; text-box: trim-both cap alphabetic; font-variant-numeric: tabular-nums; }
  button { background: none; border: 0; padding: 4px 0; color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: .2em; }
  .yr { position: relative; width: calc(560px * var(--d)); writing-mode: horizontal-tb; text-align: center; }
  .yr svg { width: 100%; filter: drop-shadow(0 calc(9px * var(--d)) calc(9px * var(--d)) #0006); }
  .yr .n { position: absolute; left: 0; right: 0; top: calc(66px * var(--d)); font-size: calc(76px * var(--d)); line-height: 1; } .yr .ca-txt { margin-top: calc(12px * var(--d)); }
</style>
