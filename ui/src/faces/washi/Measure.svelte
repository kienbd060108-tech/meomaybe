<script lang="ts">
  import { cap, feed, minute } from '../../lib/data.svelte'
  import { facts, figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { blot, leaf, pull, straight } from './ink'
  import Stroke from './Stroke.svelte'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const rows = $derived(facts(w)), f = $derived(figure(w)), k = $derived(f.frac ?? 0), now = $derived(minute())
  const KJ: Record<string, string[]> = { system: ['力', '記', '光'], network: ['下', '上'] }
  // Bamboo: ten joints, one for every ten days that have gone.
  const JOINTS = Array.from({ length: 10 }, (_, i) => ({ stem: pull(straight(40 + i * .8, 296 - i * 29, 40.8 + i * .8, 270 - i * 29), 21 - i * .9, i + 2, { hairs: 9, dry: .25, steps: 6 }), node: pull(straight(28 + i * 1.2, 268 - i * 29, 54 + i * .3, 267 - i * 29, 2), 3.4, i + 4, { hairs: 3, dry: .1, steps: 6 }) }))
  const LEAVES = [[44, 240, 62, 46], [44, 240, 92, 40], [44, 240, 118, 34], [46, 152, 58, 52], [46, 152, 84, 46], [46, 152, 112, 38], [42, 124, 300, 40], [42, 124, 272, 34], [47, 65, 70, 44], [47, 65, 100, 36], [44, 36, 290, 40], [44, 36, 262, 30]] as const
  const DAY = $derived((now.getDate() - 1 + now.getHours() / 24) / new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())
  const MONTHS = Array.from({ length: 12 }, (_, i) => pull(straight(18 + i * 34, 8 + (i * 5) % 7, 15 + i * 34, 118 - (i * 7) % 9, 2 - i % 4), 17, i * 3 + 1, { hairs: 10, dry: .5, swell: t => 1.1 - .3 * t }))
  const LAMP = 'M-40 -92Q-74 -60 -76 0Q-74 60 -40 92H40Q74 60 76 0Q74 -60 40 -92Z', lit = $derived(Math.round(k * 10))
</script>
{#if w.kind === 'countdown'}
  <div class="wa side"><svg class="wa-svg bam" viewBox="-6 -4 110 306" aria-hidden="true">{#each JOINTS as j, i}<g fill={i < Math.round(k * 10) ? 'var(--ink)' : 'var(--ink)'} opacity={i < Math.round(k * 10) ? 1 : .2}><path d={j.stem} /><path d={j.node} /></g>{/each}{#each LEAVES as [x, y, a, l]}<path d={leaf(x, y, a, l)} fill="var(--ink)" opacity={296 - y < k * 290 ? .92 : .2} />{/each}</svg>
    <div><p class="wa-num N">{f.big}</p><p class="wa-ttl">{f.unit === 'ngày' ? `ngày ${f.label}` : f.label}</p><p class="wa-txt wa-dim">{cap(f.note)}</p></div></div>
{:else if w.kind === 'year'}
  <!-- Twelve strokes; this month's is still being drawn. -->
  <div class="wa yr"><svg class="wa-svg" viewBox="0 0 412 128" aria-hidden="true">{#each MONTHS as d, i}<path {d} fill="var(--ink)" opacity=".14" />{#if i < now.getMonth()}<path {d} fill="var(--ink)" />{:else if i === now.getMonth()}<path {d} fill="var(--accent)" style:clip-path="inset(-4px -4px {(1 - DAY) * 100}% -4px)" />{/if}{/each}</svg><div><p class="wa-num y">{f.big}<small>%</small></p><p class="wa-txt">{cap(f.label)}<br /><span class="wa-dim">{cap(f.note)}</span></p></div></div>
{:else if w.kind === 'pomodoro'}
  <!-- A stick of incense: what is left is what stands, the ember is now. -->
  {const top = $derived(30 + 190 * k)}
  <div class="wa side"><svg class="wa-svg inc" viewBox="-70 -4 140 300" aria-hidden="true">{#if w.props.start}<path class="smoke" d={pull(t => [Math.sin(t * 7) * 15 * t, top - 10 - t * Math.max(60, top - 6)], 6, 3, { hairs: 4, dry: 1, swell: t => .4 + 1.3 * t })} fill="var(--ink)" opacity=".34" />{/if}<path d="M0 30V{top}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="1.5 7" stroke-linecap="round" opacity=".5" /><path d={pull(straight(0, 246, 0, top), 6, 2, { hairs: 4, dry: 0 })} fill="var(--ink)" /><path d={blot(5.5, 3, 8, .2)} transform="translate(0 {top})" fill="var(--accent)" /><path d="M-52 246Q0 236 52 246Q48 288 0 290Q-48 288 -52 246Z" fill="var(--ink)" /><path d={pull(straight(-50, 246, 50, 246, -5), 4, 5, { hairs: 3, dry: .1 })} fill="var(--ground)" opacity=".6" /></svg>
    <div><p class="wa-num P">{f.big}</p><p class="wa-ttl">{f.label}</p><p class="wa-txt wa-dim">{cap(f.note)}</p>{#if edit}<button data-live class="wa-txt wa-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Dụi hương' : 'Thắp hương'}</button>{/if}</div></div>
{:else if w.kind === 'battery'}
  <div class="wa side"><svg class="wa-svg lamp" viewBox="-84 -134 168 268" aria-hidden="true"><defs><linearGradient id="l{id}"><stop offset="0" stop-color="#000" stop-opacity=".42" /><stop offset=".3" stop-color="#fff" stop-opacity=".24" /><stop offset=".6" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".46" /></linearGradient><clipPath id="p{id}"><path d={LAMP} /></clipPath></defs>
      <path d="M0 -134V-110M-18 -110Q0 -126 18 -110" fill="none" stroke="var(--ink)" stroke-width="3" /><path d={LAMP} fill="#d8ccb0" /><g clip-path="url(#p{id})"><rect x="-80" y={92 - lit * 18.4} width="160" height="190" fill="var(--accent)" />{#each { length: 11 } as _, i}<path d="M-80 {-92 + i * 18.4}Q0 {-84 + i * 18.4} 80 {-92 + i * 18.4}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.8" /><path d="M-80 {-90 + i * 18.4}Q0 {-82 + i * 18.4} 80 {-90 + i * 18.4}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" />{/each}<path d={LAMP} fill="url(#l{id})" /></g><text y="4">電</text><path d="M-42 -108H42V-90H-42ZM-42 90H42V108H-42Z" fill="#1e1a18" /><path d="M0 108V132M-4 116V130M4 116V130" stroke="var(--accent)" stroke-width="2.6" /></svg>
    <div>{#if f.frac == null}<p class="wa-ttl">{f.label}</p>{:else}<p class="wa-num P">{f.big}<small>%</small></p>{/if}<p class="wa-txt nt">{f.frac == null ? '' : 'Pin, '}{f.note}</p></div></div>
{:else}
  <div class="wa rows">{#each rows as r, i}<div><span class="wa-kj" aria-hidden="true">{KJ[w.kind]?.[i] ?? '録'}</span><div><p class="h"><span class="wa-ttl">{r.label}</span><span class={r.frac == null ? 'wa-txt' : 'wa-num'}>{r.value}<small class="wa-txt">{r.unit}</small></span></p>{#if r.frac != null}<Stroke at={r.frac} width={380} thick={19} seed={i * 4 + 3} color={i ? 'var(--ink)' : 'var(--accent)'} />{/if}{#if r.note}<p class="wa-txt wa-dim">{r.note}</p>{/if}</div></div>{/each}{#if !feed.stats}<p class="wa-txt wa-dim">Đang đọc thông số máy</p>{/if}</div>
{/if}
<style>
  text { font: 700 62px 'Washi Kanji'; fill: #1e1a18; text-anchor: middle; dominant-baseline: central; } small { font-size: .5em; margin-inline-start: .1em; letter-spacing: 0; }
  .side { display: flex; align-items: center; gap: calc(26px * var(--d)); text-align: start; } .bam { width: calc(118px * var(--d)); height: calc(328px * var(--d)); } .inc { width: calc(135px * var(--d)); height: calc(290px * var(--d)); } .lamp { width: calc(168px * var(--d)); height: calc(268px * var(--d)); filter: drop-shadow(0 calc(9px * var(--d)) calc(10px * var(--d)) #0006); }
  .N { font-size: calc(190px * var(--d)); } .P { font-size: calc(146px * var(--d)); } .side .wa-ttl { font-size: calc(36px * var(--d)); max-inline-size: 11em; text-wrap: balance; margin-block-start: calc(12px * var(--d)); } .nt { margin-block-start: calc(18px * var(--d)); } .smoke { animation: drift 6s ease-in-out infinite alternate; } @keyframes drift { from { transform: skewX(-3deg); } to { transform: skewX(3deg); } }
  .yr { writing-mode: horizontal-tb; width: max-content; text-align: start; } .yr svg { width: calc(440px * var(--d)); height: calc(137px * var(--d)); } .yr > div { display: flex; align-items: center; gap: calc(24px * var(--d)); margin-top: calc(22px * var(--d)); } .y { font-size: calc(104px * var(--d)); }
  .rows { display: grid; gap: calc(18px * var(--d)); writing-mode: horizontal-tb; text-align: start; } .rows > div { display: flex; align-items: center; gap: calc(16px * var(--d)); } .rows .wa-kj { font-size: calc(56px * var(--d)); } .h { margin: 0; display: flex; align-items: flex-end; justify-content: space-between; } .h .wa-ttl { font-size: calc(30px * var(--d)); line-height: 1.3; } .h .wa-num { font-size: calc(50px * var(--d)); display: inline-block; margin-bottom: calc(8px * var(--d)); } .h small { font-size: calc(21px * var(--t)); margin-left: .3em; } .rows .wa-txt { font-size: calc(21px * var(--t)); }
  button { background: none; border: 0; padding: 4px 0; cursor: pointer; }
</style>
