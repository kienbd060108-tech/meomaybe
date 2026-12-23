<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, NO_WEATHER, todos, toggleDay, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Icon from './Icon.svelte'
  import Paper from './Paper.svelte'
  import { star } from './parts'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w)), rows = $derived(facts(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'peripherals' || w.kind === 'worldclock'}
  <!-- Tape cases on a shelf, spines out. -->
  <div class="ca shelf">{#each rows as r, i}<div class="spine" style:--c={['var(--accent)', 'var(--accent2)', 'color-mix(in oklab, var(--accent) 45%, #2a211d)'][i % 3]}><i></i><div class="ca-paper">
    {#if w.kind === 'worldclock'}<p class="ca-slab z">{r.value}</p><p class="ca-hand">{r.label}</p><p class="ca-txt end">{r.note}</p>{:else}<p class="ca-hand">{r.value}</p><p class="ca-txt end">{r.label}</p>{/if}</div></div>{/each}</div>
{:else if w.kind === 'forecast'}
  <Paper lined tape>{#if !rows.length}<p class="ca-hand">{NO_WEATHER}</p>{:else}<div class="days">{#each rows as d}<span class="ca-hand">{d.label}</span><span class="ic"><Icon of={wmo(d.code)} /></span><span class="ca-hand hi">{d.value}°</span><span class="ca-hand lo">{d.note}</span>{/each}</div>{/if}</Paper>
{:else if w.kind === 'habit'}
  <div class="ca hab"><p class="ca-hand"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>
    <div class="week">{#each h.days as d, i}<button data-live disabled={!edit} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><svg class="ca-svg" viewBox="-30 -30 60 60" aria-hidden="true"><g transform="rotate({[-8, 5, -3, 9, -6, 3, -4][i]})">{#if d.done}<path d={star(26)} fill="#fffaf0" stroke="#fffaf0" stroke-width="9" stroke-linejoin="round" /><path d={star(23)} fill="var(--accent)" stroke="var(--accent)" stroke-width="4" stroke-linejoin="round" />{:else}<path d={star(24)} fill="none" stroke="var(--ink)" stroke-opacity=".7" stroke-width="2.4" stroke-dasharray="5 4.5" stroke-linejoin="round" />{/if}</g></svg><span class={['ca-txt', d.today ? 'hot' : 'ca-dim']}>{d.label}</span></button>{/each}</div>
    <p class="ca-txt">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p></div>
{:else}
  <Paper lined tape><ul>{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}><svg class="ca-svg" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 6Q15 3 26 5Q28 15 25 26Q14 28 5 25Q2 15 4 6Z" />{#if t.done}<path class="tick" d="M8 14L14 22Q20 8 30 0" />{/if}</svg></button><span class="ca-hand"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{:else}<li class="ca-hand">Hết việc rồi</li>{/each}
    {#if edit}<li><button data-live class="add ca-hand" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul></Paper>
{/if}
<style>
  .shelf { display: grid; gap: calc(7px * var(--d)); writing-mode: horizontal-tb; width: max-content; filter: drop-shadow(0 calc(10px * var(--d)) calc(10px * var(--d)) #0007); text-align: start; }
  /* Clear plastic around a paper spine: bright lip on top, stripe at the head. */
  .spine { display: flex; padding: calc(5px * var(--d)); border-radius: calc(5px * var(--d)); background: linear-gradient(#fff9, #fff3 12%, #ffffff24 80%, #0005); }
  .spine i { width: calc(40px * var(--d)); background: linear-gradient(90deg, #0000 80%, #fff6 80% 86%, #0000 86%), var(--c); }
  .spine > div { flex: 1; display: flex; align-items: center; gap: calc(16px * var(--d)); padding: calc(7px * var(--d)) calc(18px * var(--d)); }
  .spine .ca-hand { font-size: calc(30px * var(--d)); } .spine .ca-txt { font-size: calc(18px * var(--t)); } .end { margin-inline-start: auto; } .z { font-size: calc(34px * var(--d)); font-variant-numeric: tabular-nums; }
  .days { display: grid; grid-template-columns: repeat(4, auto); align-items: center; column-gap: calc(22px * var(--d)); background: repeating-linear-gradient(#0000 0 calc(56px * var(--d) - 1px), #2b315433 calc(56px * var(--d) - 1px) calc(56px * var(--d))); }
  .days > * { height: calc(56px * var(--d)); display: grid; align-content: center; }
  .days .ca-hand { font-size: calc(28px * var(--d)); } .days .hi { font-size: calc(36px * var(--d)); } .days .lo { opacity: .75; }
  .ic { width: calc(46px * var(--d)); height: calc(46px * var(--d)); }
  .hab { display: grid; gap: calc(10px * var(--d)); justify-items: var(--al); } .hab .ca-hand { font-size: calc(46px * var(--d)); } .hot { color: var(--accent); }
  .week { display: flex; gap: calc(8px * var(--d)); writing-mode: horizontal-tb; } .week svg { width: calc(56px * var(--d)); height: calc(56px * var(--d)); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; display: grid; justify-items: center; gap: 4px; } button:disabled { cursor: inherit; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(14px * var(--d)); padding-block: calc(6px * var(--d)); border-bottom: 1px solid #2b315433; }
  li svg { width: calc(28px * var(--d)); height: calc(28px * var(--d)); fill: none; stroke: var(--pen); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; } .tick { stroke: var(--mark); stroke-width: 4; }
  li .ca-hand { font-size: calc(29px * var(--d)); max-inline-size: 13em; } li.done .ca-hand { text-decoration: line-through; text-decoration-thickness: 2px; opacity: .72; } li .add { color: var(--mark); }
</style>
