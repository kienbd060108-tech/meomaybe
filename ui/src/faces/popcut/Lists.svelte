<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Piece from './Piece.svelte'
  import { burst, disc, path } from './scissors'
  import Sheet from './Sheet.svelte'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
  const SHAPES = [disc(26, 6, 1), burst(28, 7, 2, .62), disc(26, 4, 3), disc(27, 9, 4), burst(28, 5, 5, .5), disc(27, 5, 6), burst(28, 9, 7, .74)].map(path)
</script>
{#if w.kind === 'peripherals'}
  <div class="pc gear">{#each facts(w) as p, i}<div><Cut text={p.value} size={44} by="line" wide={14} papers={[i % 2 ? 'k' : 'a']} seed={i * 3 + 2} margin={13} /><p class="pc-txt">{p.label}</p></div>{/each}</div>
{:else if w.kind === 'habit'}
  <div class="pc hab"><Cut text={h.name} size={52} papers={['k', 'w', 'a']} stack={w.orient === 'vertical'} />{#if edit}<p class="pc-txt"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>{/if}
    <div class="week">{#each h.days as d, i}<button data-live disabled={!edit} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><svg class="pc-svg" viewBox="-30 -30 60 60" aria-hidden="true">{#if d.done}<Piece d={SHAPES[i]} paper={['a', 'w', 'b', 'a', 'k', 'b', 'a'][i]} />{:else}<path d={SHAPES[i]} fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-dasharray="7 5" />{/if}</svg><span class={['pc-txt', { today: d.today }]}>{d.label}</span></button>{/each}</div>
    <p class="pc-txt">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p></div>
{:else}
  <Sheet tape={[50]} seed={8}><ul>{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}><svg class="pc-svg" viewBox="-30 -30 60 60" aria-hidden="true">{#if t.done}<Piece d={path(disc(25, 5, i + 2))} paper="a" /><path d="M-13 0L-4 11L15 -12L10 -16L-4 1L-9 -5Z" fill="var(--ground)" />{:else}<path d={path(disc(23, 5, i + 2))} fill="none" stroke="var(--k)" stroke-width="4.5" stroke-linejoin="round" />{/if}</svg></button><span class="pc-big"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{:else}<li class="pc-big">Cắt xong cả rồi</li>{/each}
    {#if edit}<li><button data-live class="add pc-txt" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul></Sheet>
{/if}
<style>
  .gear { display: grid; gap: calc(12px * var(--d)); writing-mode: horizontal-tb; justify-items: start; text-align: start; } .gear .pc-txt { margin-inline-start: .5em; }
  .hab { display: grid; justify-items: var(--al); gap: calc(10px * var(--d)); } .hab > .pc-txt { margin-inline: .4em; } .week { display: flex; gap: calc(8px * var(--d)); writing-mode: horizontal-tb; } .week svg { width: calc(58px * var(--d)); height: calc(58px * var(--d)); } .today { color: var(--accent); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; display: grid; justify-items: center; gap: 5px; } button:disabled { cursor: inherit; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: calc(9px * var(--d)); } li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(14px * var(--d)); } li svg { width: calc(34px * var(--d)); height: calc(34px * var(--d)); } li .pc-big, li.pc-big { font-size: calc(27px * var(--d)); line-height: 1.4; max-inline-size: 14em; } li.done .pc-big { color: #6b665c; text-decoration: line-through; text-decoration-thickness: .13em; text-decoration-color: color-mix(in srgb, var(--accent) 75%, #0000); }
</style>
