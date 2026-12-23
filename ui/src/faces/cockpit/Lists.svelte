<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { cap } from '../../lib/data.svelte'
  import { facts, habit, todos, toggleDay, uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w)), done = $derived(items.filter(t => t.done).length)
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'peripherals'}
  <!-- Two leaders from one plug. -->
  <div class="gear"><svg class="ck-svg" viewBox="0 0 96 132" aria-hidden="true"><path class="h" d="M22 66H44L66 32H96M44 66L66 100H96" /><path class="hh" d="M2 54h20v24h-20zM7 60h10v5h-10z" /><circle class="af" cx="96" cy="32" r="4.5" /><circle class="af" cx="96" cy="100" r="4.5" /></svg>
    <div>{#each facts(w) as p}<div><p class="ck-ttl">{p.value}</p><p class="ck-txt ck-dim">{p.label}</p></div>{/each}</div></div>
{:else if w.kind === 'status'}
  <div class="status"><svg class="ck-svg" viewBox="-30 -30 60 60" aria-hidden="true"><circle class="h" r="28" /><path class="hh" d="M0 -29V-20M0 29V20M-29 0H-20M29 0H20" /><circle class="af" r="8" /></svg><div><p class="ck-ttl"><Edit value={w.props.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="ck-txt ck-dim">{cap(uptime())}</p></div></div>
{:else if w.kind === 'habit'}
  <div class="habit"><p class="ck-num">{h.streak}</p><div><p class="ck-ttl"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p><p class="ck-txt ck-dim">ngày liền</p></div>
    <div class="bars">{#each h.days as d}<button data-live disabled={!edit} class={{ done: d.done, today: d.today }} onclick={() => set(toggleDay(w, d.key))} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}"><i></i><span class="ck-txt">{d.label}</span></button>{/each}</div></div>
{:else}
  <div class="todo"><p class="ck-txt"><span class="ck-hot">{done}</span> trên {items.length} việc đã xong</p>
    <ul>{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}></button><span class="ck-ttl"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{/each}
      {#if edit}<li><button data-live class="add ck-txt ck-hot" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul></div>
{/if}
<style>
  .gear { display: flex; align-items: center; gap: calc(14px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .gear svg { width: calc(96px * var(--t)); height: calc(132px * var(--t)); }
  .gear > div { display: grid; gap: calc(10px * var(--t)); }
  .gear > div > div { height: calc(61px * var(--t)); }
  .gear .ck-ttl { font-size: calc(32px * var(--t)); line-height: 1.15; }
  .status { display: flex; align-items: center; gap: calc(20px * var(--d)); text-align: start; }
  .status svg { width: calc(72px * var(--d)); height: calc(72px * var(--d)); }
  .status .ck-ttl { font-size: calc(52px * var(--d)); }
  .habit { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: end; gap: calc(18px * var(--d)); text-align: start; writing-mode: horizontal-tb; }
  .habit .ck-num { font-size: calc(110px * var(--d)); }
  .habit .ck-ttl { font-size: calc(40px * var(--d)); }
  .bars { grid-column: 1 / -1; display: flex; gap: calc(14px * var(--t)); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; }
  button:disabled { cursor: inherit; }
  .bars button { display: grid; justify-items: center; align-items: end; grid-template-rows: calc(48px * var(--d)) auto; gap: 6px; min-width: calc(30px * var(--t)); }
  .bars i { width: 2px; height: 40%; background: color-mix(in srgb, var(--ink) 60%, transparent); }
  .bars .done i { height: 100%; width: calc(7px * var(--d)); background: var(--ink); }
  .bars .today i { background: var(--accent); }
  .todo ul { list-style: none; margin: calc(10px * var(--d)) 0 0; padding: 0; text-align: start; }
  li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(16px * var(--d)); margin-block-end: calc(6px * var(--d)); }
  li button:not(.add) { inline-size: calc(6px * var(--d)); block-size: calc(30px * var(--d)); background: var(--accent); }
  li.done button { background: color-mix(in srgb, var(--ink) 40%, transparent); }
  li .ck-ttl { font-size: calc(36px * var(--d)); max-inline-size: 13em; }
  li.done .ck-ttl { color: var(--muted); font-weight: 300; }
</style>
