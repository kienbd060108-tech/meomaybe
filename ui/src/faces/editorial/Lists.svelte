<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w))
  const h = $derived(habit(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'worldclock'}
  <div class="zones">{#each facts(w) as z}<div><span class="ed-fig">{z.value}</span><p class="ed-txt">{z.label}<br /><span class="ed-dim">{z.note}</span></p></div>{/each}</div>
{:else if w.kind === 'habit'}
  <div class="habit">
    <span class="ed-fig">{h.streak}</span>
    <div class="ed-txt"><p class="ed-big"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>
      <p>ngày liền{#if !h.streak}, bắt đầu từ hôm nay{/if}</p>
      <p class="week">{#each h.days as d}<button class={{ done: d.done }} data-live disabled={!edit} onclick={() => set(toggleDay(w, d.key))}>{d.label}</button>{/each}</p></div>
  </div>
{:else}
  <ol class="todo">
    {#each items as t, i}
      <li class={{ done: t.done }}><button data-live class="ed-txt" disabled={!edit} aria-pressed={t.done} onclick={() => put(i, { done: !t.done })}>{t.done ? 'xong' : i + 1}</button><span class="ed-big"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>
    {:else}<li class="ed-txt">Không còn việc nào.</li>{/each}
    {#if edit}<li><button data-live class="ed-txt" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}
  </ol>
{/if}
<style>
  .zones { display: flex; gap: calc(48px * var(--d)); }
  .zones .ed-fig { font-size: calc(96px * var(--d)); font-weight: 300; font-variant-numeric: tabular-nums; }
  .zones .ed-txt { margin-block-start: calc(14px * var(--d)); }
  .todo { list-style: none; margin: 0; padding: 0; }
  .todo li { display: grid; grid-template-columns: calc(52px * var(--t)) auto; align-items: baseline; }
  .todo .ed-big { font-size: calc(44px * var(--d)); max-inline-size: 11em; line-height: 1.18; }
  .todo .done .ed-big { font-size: calc(27px * var(--t)); color: var(--muted); }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; text-align: start; cursor: pointer; }
  button:disabled { cursor: inherit; }
  .todo button { color: var(--muted); font-family: 'Hanken Grotesk Variable'; font-size: calc(16px * var(--t)); white-space: nowrap; }
  .habit { display: flex; align-items: flex-end; gap: calc(20px * var(--d)); }
  .habit .ed-fig { font-size: calc(230px * var(--d)); font-weight: 260; }
  .habit p { margin: 0; }
  .habit .ed-big { font-size: calc(46px * var(--d)); }
  .week { display: flex; gap: calc(11px * var(--t)); text-box: trim-end cap alphabetic; }
  .week button { color: var(--muted); }
  .week .done { color: var(--accent); font-weight: 750; }
</style>
