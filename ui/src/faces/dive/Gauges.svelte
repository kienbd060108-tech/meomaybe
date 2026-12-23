<script lang="ts">
  import { cap, dayOfYear, daysInYear, feed, minute } from '../../lib/data.svelte'
  import { arc, curve, polar, trace } from '../kit/draw'
  import { facts, figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Bezel from './Bezel.svelte'
  import Dial from './Dial.svelte'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const rows = $derived(facts(w)), f = $derived(figure(w)), now = $derived(minute()), total = $derived(daysInYear(now.getFullYear()))
  const TANK = 'M-46 -96C-46 -124 -26 -138 0 -138C26 -138 46 -124 46 -96V112Q46 128 30 128H-30Q-46 128 -46 112Z'
  const area = (h: number[]) => { const t = trace(h, 460, 88); return t.length > 1 ? `${curve(t)}L460 110H${t[0][0]}Z` : '' }
  // One bubble per minute of the round, on a ring; they leave as the time does.
  const N = $derived(Math.max(1, Math.min(60, Math.round(w.props.resting ? w.props.rest : w.props.work) || 25)))
</script>
{#if w.kind === 'system'}
  <div class="di row">{#each rows as r, i}<div><Dial at={r.frac} marks={[0, 20, 40, 60, 80, 100]} size={i ? 200 : 244} red={.8}><p class={['di-num', i ? 'v' : 'V']}>{r.value}</p></Dial><p class="di-ttl l">{r.label}</p>{#if r.note}<p class="di-txt di-dim">{r.note}</p>{/if}</div>{/each}{#if !feed.stats}<p class="di-txt di-dim">Đang đọc thông số máy</p>{/if}</div>
{:else if w.kind === 'network'}
  <!-- Echo sounder: the newest ping is at the right, the bed is the real traffic of the last minutes. -->
  <div class="di so">{#each rows as r, i}<div><p class="di-txt"><span>{r.label}</span><span><b class="di-num">{r.value}</b> {r.unit}</span></p><svg class="di-svg" viewBox="0 0 460 110" aria-hidden="true"><defs><linearGradient id="n{id}{i}" x2="0" y2="1"><stop offset="0" stop-color={i ? 'var(--accent2)' : 'var(--accent)'} stop-opacity=".75" /><stop offset="1" stop-color={i ? 'var(--accent2)' : 'var(--accent)'} stop-opacity="0" /></linearGradient></defs><path d={area(r.hist)} fill="url(#n{id}{i})" /><path d={curve(trace(r.hist, 460, 88))} fill="none" stroke="var(--ink)" stroke-width="2.2" /><path d="M460 0V110" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="2 5" /></svg></div>{/each}</div>
{:else if w.kind === 'disks'}
  <div class="di tubes">{#each rows as r, i}<div><p class="di-ttl"><span>{r.label}</span><span>{r.value} <small class="di-txt">{r.unit}</small></span></p>
      {#if r.frac != null}<svg class="di-svg" viewBox="0 0 440 48" aria-hidden="true"><clipPath id="t{id}{i}"><rect x="5" y="5" width="430" height="38" rx="19" /></clipPath><rect x="1.5" y="1.5" width="437" height="45" rx="22.5" fill="var(--ground)" fill-opacity=".45" stroke="var(--ink)" stroke-width="2" /><g clip-path="url(#t{id}{i})"><path d="M0 0H{430 * r.frac}Q{430 * r.frac + 16} 24 {430 * r.frac} 48H0Z" fill="var(--accent)" /><g fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.8"><circle cx={430 * r.frac - 22} cy="17" r="5" /><circle cx={430 * r.frac - 40} cy="27" r="3.4" /><circle cx={430 * r.frac - 56} cy="16" r="2.3" /></g></g><path d="M22 12H418" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45" /></svg>{/if}<p class="di-txt di-dim">{r.note}</p></div>{/each}{#if !feed.stats}<p class="di-txt di-dim">Đang đọc thông số máy</p>{/if}</div>
{:else if w.kind === 'battery'}
  <div class="di row mid"><svg class="di-svg tank" viewBox="-62 -186 124 320" aria-hidden="true"><defs><linearGradient id="k{id}"><stop offset="0" stop-color="#000" stop-opacity=".55" /><stop offset=".24" stop-color="#fff" stop-opacity=".55" /><stop offset=".42" stop-color="#fff" stop-opacity=".05" /><stop offset="1" stop-color="#000" stop-opacity=".55" /></linearGradient><clipPath id="q{id}"><path d={TANK} /></clipPath></defs>
      <path d="M-9 -160H9V-134H-9Z" fill="#aab4b8" /><path d="M-24 -176H24V-160H-24Z" fill="#78858a" /><path d="M24 -178H46Q52 -178 52 -168T46 -158H24Z" fill="var(--dial)" stroke="#aab4b8" stroke-width="2" /><g clip-path="url(#q{id})"><path d={TANK} fill="#26343a" /><rect x="-46" y={128 - 266 * (f.frac ?? 0)} width="92" height="270" fill="var(--accent)" /><path d="M-46 {128 - 266 * (f.frac ?? 0)}H46" stroke="var(--lume)" stroke-width="5" /></g><path d={TANK} fill="url(#k{id})" /><path d="M-46 -66H46M-46 78H46" stroke="#1a2529" stroke-width="8" /><path d={TANK} fill="none" stroke="#0007" stroke-width="1.5" /></svg>
    <div>{#if f.frac == null}<p class="di-ttl no">{f.label}</p>{:else}<p class="di-num B">{f.big}<small>%</small></p>{/if}<p class="di-txt">{f.frac == null ? '' : 'Pin, '}{f.note}</p></div></div>
{:else if w.kind === 'year'}
  <div class="di"><Bezel size={420} marks={['', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']} fine={[61, 0]} turn={0}>{#snippet svg()}<path d={arc(0, 0, 128, 0, dayOfYear(now) / total * 360)} fill="none" stroke="var(--hot)" stroke-width="10" />{const p = $derived(polar(0, 0, 128, dayOfYear(now) / total * 360))}<circle cx={p[0]} cy={p[1]} r="11" fill="var(--lume)" />{/snippet}<p class="di-num y">{f.big}<small>%</small></p><p class="di-txt yt">{cap(f.label)}<br />{f.note}</p></Bezel></div>
{:else}
  <div class="di pm"><Bezel size={440} turn={(f.frac ?? 0) * -N * 6}>{#snippet svg()}{#each { length: N } as _, i}{const p = $derived(polar(0, 0, 122, (i + .5) * 360 / N))}{const gone = $derived(i < Math.floor((f.frac ?? 0) * N + 1e-6))}<circle cx={p[0]} cy={p[1]} r={gone ? 2.4 : Math.min(9.5, 330 / N)} fill={gone ? 'var(--lume)' : 'var(--hot)'} fill-opacity={gone ? .5 : .34} stroke={gone ? 'none' : 'var(--hot)'} stroke-width="1.8" />{/each}{/snippet}<p class="di-num p">{f.big}</p></Bezel>
    <p class="di-ttl">{f.label}</p><p class="di-txt di-dim">{cap(f.note)}</p>{#if edit}<button data-live class="di-txt di-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Trồi lên' : 'Lặn xuống'}</button>{/if}</div>
{/if}
<style>
  small { font-size: .5em; margin-inline-start: .1em; letter-spacing: 0; }
  .row { display: flex; align-items: flex-end; gap: calc(22px * var(--d)); text-align: center; writing-mode: horizontal-tb; } .mid { align-items: center; gap: calc(30px * var(--d)); text-align: start; writing-mode: inherit; }
  .V { font-size: calc(46px * var(--d)); } .v { font-size: calc(37px * var(--d)); } .l { font-size: calc(24px * var(--t)); margin-top: calc(10px * var(--d)); }
  .tank { width: calc(112px * var(--d)); height: calc(289px * var(--d)); filter: drop-shadow(0 calc(10px * var(--d)) calc(9px * var(--d)) #0007); } .B { font-size: calc(150px * var(--d)); } .mid .di-txt { margin-block-start: calc(24px * var(--d)); } .no { font-size: calc(44px * var(--d)); }
  .so, .tubes { display: grid; gap: calc(20px * var(--d)); writing-mode: horizontal-tb; text-align: start; } .so p { display: flex; justify-content: space-between; align-items: flex-end; width: calc(460px * var(--d)); } .so .di-num { display: inline-block; font-size: calc(48px * var(--d)); margin-right: 4px; } .so svg { width: calc(460px * var(--d)); height: calc(110px * var(--d)); margin-top: calc(12px * var(--d)); }
  .tubes .di-ttl { display: flex; justify-content: space-between; align-items: baseline; font-size: calc(28px * var(--d)); } .tubes small { font-size: calc(18px * var(--t)); } .tubes svg { width: calc(440px * var(--d)); height: calc(48px * var(--d)); margin-block: calc(8px * var(--d)) 6px; }
  .y { font-size: calc(98px * var(--d)); } .yt { font-size: calc(16px * var(--d)); margin-top: calc(18px * var(--d)); }
  .pm { display: grid; justify-items: center; writing-mode: horizontal-tb; } .p { font-size: calc(76px * var(--d)); } .pm .di-ttl { font-size: calc(30px * var(--t)); margin-top: calc(16px * var(--d)); }
  button { background: none; border: 0; padding: 4px 0; cursor: pointer; }
</style>
