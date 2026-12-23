<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay, uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { digits, ICONS } from './dots'
  import Px from './Px.svelte'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w, 35))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'peripherals'}
  <div class="gear">{#each facts(w) as p, i}<div><Px rows={i ? ICONS.keyboard : ICONS.mouse} pitch={i ? 5 : 5} unlit={false} /><p class="dm dm-m">{p.value}<br /><span class="dm dm-s dm-dim">{p.label}</span></p></div>{/each}</div>
{:else if w.kind === 'status'}
  <div class="status"><i></i><div><p class="dm dm-l"><Edit value={w.props.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="dm dm-s dm-dim">{uptime()}</p></div></div>
{:else if w.kind === 'habit'}
  <div class="habit">
    <Px rows={digits(String(h.streak))} pitch={17} />
    <div><p class="dm dm-m"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p><p class="dm dm-s dm-dim">ngày liền</p></div>
    <div class="week">{#each h.days as d, i}<button data-live disabled={!edit || i < 28} class={{ done: d.done, today: d.today }} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}></button>{/each}</div>
  </div>
{:else}
  <ul>
    {#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}></button><span class="dm dm-m"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>
    {:else}<li class="dm dm-s">Không còn việc nào</li>{/each}
    {#if edit}<li><button data-live class="dm dm-s add" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}
  </ul>
{/if}
<style>
  .gear { display: flex; flex-direction: column; gap: calc(22px * var(--d)); }
  .gear > div { display: grid; grid-template-columns: calc(96px * var(--d)) auto; align-items: center; justify-items: start; gap: calc(22px * var(--d)); }
  .gear .dm-m { line-height: 1.05; }
  .status { display: flex; align-items: center; gap: calc(22px * var(--d)); }
  .status i { width: calc(26px * var(--d)); height: calc(26px * var(--d)); border-radius: 50%; background: var(--accent); flex: none; }
  .habit { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(20px * var(--d)) calc(26px * var(--d)); }
  .week { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(7, calc(24px * var(--d))); gap: calc(6px * var(--d)); }
  button { padding: 0; border: 0; background: none; color: inherit; cursor: pointer; }
  button:disabled { cursor: inherit; }
  .week button, li button:not(.add) { width: calc(24px * var(--d)); height: calc(24px * var(--d)); border-radius: 50%; background: color-mix(in srgb, var(--ink) 17%, transparent); }
  .week .done, li:not(.done) button:not(.add) { background: var(--ink); }
  .week .today { box-shadow: inset 0 0 0 calc(4px * var(--d)) var(--accent); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: calc(12px * var(--d)); }
  li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(18px * var(--d)); }
  li .dm-m { max-inline-size: 13em; }
  li.done .dm-m { color: var(--muted); text-decoration: line-through; text-decoration-style: dotted; text-decoration-thickness: .09em; }
</style>
