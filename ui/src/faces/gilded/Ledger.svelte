<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay, uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { diamond, sunburst, vine, volute } from './orn'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
  const hook = volute({ x: -14, y: 0, a: -14, len: 44, k0: .6, k1: 17, w: 3.4, leaves: 2, size: 12 }) + diamond(-18, 0, 5, 9)
  const RUNES = ['M-6 -12V12M-6 -12L7 -4M-6 -2L7 6', 'M-7 12V-12L7 12V-12', 'M0 -12V12M-8 -5L8 5', 'M-6 -12V12M-6 -12L7 -6L-6 0L7 12', 'M-7 -12L7 0L-7 12M0 -6V6', 'M0 -12V12M0 -12L8 -4M0 -12L-8 -4', 'M-7 -12L7 12M7 -12L-7 12']
</script>
{#if w.kind === 'status'}
  <div class="gi status"><Gold box="-34 -34 68 68" w={92} h={92}>{#snippet children(metal)}<Metal d={sunburst(0, 0, 28, 20)} fill={metal} />{/snippet}</Gold>
    <div><p class="gi-goth"><Edit value={w.props.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="gi-body gi-it gi-dim">{uptime()}</p></div></div>
{:else if w.kind === 'habit'}
  <div class="gi habit">
    <p class="gi-goth"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>
    <div class="runes">{#each h.days as d, i}<button data-live disabled={!edit} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}>
      <Gold box="-16 -20 32 40" w={44} h={55}>{#snippet children(metal)}<path d={RUNES[i]} fill="none" stroke={d.done ? metal : 'var(--ink)'} stroke-width={d.done ? 3.2 : 1.4} opacity={d.done ? 1 : .5} stroke-linecap="square" />{/snippet}</Gold><span class={['gi-body', { 'gi-gold': d.today, 'gi-dim': !d.today }]}>{d.label}</span></button>{/each}</div>
    <p class="gi-body">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p>
  </div>
{:else if w.kind === 'todo'}
  <div class="gi">
    <Gold box="-4 -26 400 52" w={400} h={52}>{#snippet children(metal)}<Metal d={vine(380, 4)} fill={metal} />{/snippet}</Gold>
    <ul>
      {#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}><Gold box="-12 -14 24 28" w={24} h={28}>{#snippet children(metal)}<path d={diamond(0, 0, 9, 12)} fill={t.done ? 'none' : metal} stroke={metal} stroke-width="1.4" />{/snippet}</Gold></button><span class="gi-body"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>
      {:else}<li class="gi-body gi-it">Mọi nhiệm vụ đã xong</li>{/each}
      {#if edit}<li><button data-live class="gi-body gi-gold" onclick={() => set({ items: [...items, { text: 'Nhiệm vụ mới', done: false }] })}>Thêm việc</button></li>{/if}
    </ul>
  </div>
{:else}
  <div class="gi list">
    {#each facts(w) as r}<div><Gold box="-28 -20 56 40" w={62} h={44}>{#snippet children(metal)}<Metal d={hook} fill={metal} />{/snippet}</Gold>
      <div><p class={w.kind === 'worldclock' ? 'gi-goth' : 'gi-caps big'}>{r.value}</p><p class="gi-body"><span class="gi-gold">{r.label}</span>{#if r.note}<span class="gi-dim">, {r.note}</span>{/if}</p></div></div>{/each}
  </div>
{/if}
<style>
  .status { display: flex; align-items: center; gap: calc(18px * var(--d)); text-align: start; }
  .status .gi-goth { font-size: calc(68px * var(--d)); }
  .habit { display: grid; justify-items: var(--al); gap: calc(8px * var(--d)); }
  .habit .gi-goth { font-size: calc(60px * var(--d)); }
  .runes { display: flex; gap: calc(10px * var(--d)); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; }
  button:disabled { cursor: inherit; }
  .runes button { display: grid; justify-items: center; gap: 4px; min-inline-size: calc(46px * var(--t)); }
  ul { list-style: none; margin: calc(4px * var(--d)) 0 0; padding: 0; text-align: start; }
  li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(14px * var(--d)); }
  li .gi-body { font-size: calc(30px * var(--t)); max-inline-size: 13em; line-height: 1.3; }
  .done .gi-body { color: var(--muted); font-style: italic; text-decoration: line-through; text-decoration-thickness: 1px; }
  .list { display: grid; gap: calc(16px * var(--d)); text-align: start; }
  .list > div { display: flex; align-items: center; gap: calc(12px * var(--d)); }
  .list .gi-goth { font-size: calc(64px * var(--d)); line-height: 1; }
  .big { font-size: calc(32px * var(--d)); }
</style>
