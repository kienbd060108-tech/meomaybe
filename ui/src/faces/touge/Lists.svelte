<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'peripherals'}
  <div class="tg spec">{#each facts(w) as p}<p class="tg-txt tg-hot">{p.label}</p><p class="tg-ttl">{p.value}</p>{/each}</div>
{:else if w.kind === 'habit'}
  <div class="tg habit"><p class="tg-num">{h.streak}</p><div><p class="tg-ttl"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p><p class="tg-txt tg-dim">ngày liền</p></div>
    <div class="run">{#each h.days as d}<button data-live disabled={!edit} class={{ done: d.done, today: d.today }} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><i></i><span class="tg-txt">{d.label}</span></button>{/each}</div></div>
{:else}
  <ul class="tg">{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}>{#if t.done}<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M5 16L12 23L27 4" /></svg>{/if}</button><span class="tg-ttl"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{:else}<li class="tg-txt">Xe đã sẵn sàng</li>{/each}
    {#if edit}<li><button data-live class="add tg-txt tg-hot" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul>
{/if}
<style>
  .spec { display: grid; text-align: start; }
  .spec .tg-ttl { font-size: calc(48px * var(--d)); margin-block-end: calc(10px * var(--d)); padding-inline-start: .1em; line-height: 1.05; }
  .habit { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: end; gap: calc(18px * var(--d)) calc(26px * var(--d)); text-align: start; writing-mode: horizontal-tb; }
  .habit .tg-num { font-size: calc(140px * var(--d)); margin-left: .1em; }
  .habit .tg-ttl { font-size: calc(48px * var(--d)); }
  .run { grid-column: 1 / -1; display: flex; gap: calc(8px * var(--d)); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; }
  button:disabled { cursor: inherit; }
  .run button { display: grid; justify-items: center; gap: 6px; }
  .run i { width: calc(40px * var(--d)); height: calc(22px * var(--d)); transform: skewX(-11deg); background: color-mix(in srgb, var(--ink) 16%, transparent); }
  .run .done i { background: var(--ink); }
  .run .today i { box-shadow: 0 calc(5px * var(--d)) 0 calc(-1px * var(--d)) var(--accent); }
  ul { list-style: none; margin: 0; padding: 0; text-align: start; }
  li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(20px * var(--d)); margin-block-end: calc(8px * var(--d)); }
  li button:not(.add) { width: calc(32px * var(--d)); height: calc(32px * var(--d)); transform: skewX(-11deg); box-shadow: inset 0 0 0 calc(3px * var(--d)) var(--ink); }
  li svg { width: 100%; height: 100%; overflow: visible; fill: none; stroke: var(--accent); stroke-width: 6; }
  li .tg-ttl { font-size: calc(42px * var(--d)); max-inline-size: 14em; }
  li.done .tg-ttl { font-weight: 400; color: var(--muted); }
</style>
