<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Brush from './Brush.svelte'
  import Flower from './Flower.svelte'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'worldclock'}
  <div class="zones">{#each facts(w) as z, i}<div><p class="ha-num">{z.value}</p><div class="tag"><Brush seed={i * 3 + 2} over={[4, 12]} /><p class="ha-ttl">{z.label}</p></div><p class="ha-txt ha-dim">{z.note}</p></div>{/each}</div>
{:else if w.kind === 'peripherals'}
  <div class="gear">{#each facts(w) as p, i}<div><span class="ha-kj ha-hot" aria-hidden="true">{i ? '鍵' : '鼠'}</span><div><p class="ha-ttl">{p.value}</p><p class="ha-txt ha-dim">{p.label}</p></div></div>{/each}</div>
{:else if w.kind === 'habit'}
  <div class="habit"><p class="ha-ttl"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>
    <div class="week">{#each h.days as d, i}<button data-live disabled={!edit} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><svg viewBox="-30 -30 60 60" aria-hidden="true"><Flower r={28} open={d.done} turn={i * 23} /></svg><span class={['ha-txt', d.today ? 'ha-hot' : 'ha-dim']}>{d.label}</span></button>{/each}</div>
    <p class="ha-txt">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p></div>
{:else}
  <ul>{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}><svg viewBox="-30 -30 60 60" aria-hidden="true"><Flower r={28} open={t.done} turn={i * 31} /></svg></button><span class="ha-ttl"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{:else}<li class="ha-txt">Xong hết rồi</li>{/each}
    {#if edit}<li><button data-live class="add ha-txt ha-hot" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul>
{/if}
<style>
  .zones { display: flex; gap: calc(44px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .zones .ha-num { font-size: calc(58px * var(--d)); letter-spacing: -.03em; }
  .tag { position: relative; isolation: isolate; width: max-content; margin: calc(18px * var(--d)) 0 calc(8px * var(--d)) calc(12px * var(--d)); color: var(--cut, var(--ground)); }
  .tag .ha-ttl { font-size: calc(23px * var(--t)); }
  .gear { display: grid; gap: calc(10px * var(--d)); text-align: start; }
  .gear > div { display: flex; align-items: center; gap: calc(16px * var(--d)); }
  .gear .ha-kj { font-size: calc(70px * var(--d)); line-height: 1; }
  .gear .ha-ttl { font-size: calc(34px * var(--d)); }
  .habit { display: grid; gap: calc(10px * var(--d)); justify-items: var(--al); }
  .habit .ha-ttl { font-size: calc(42px * var(--d)); }
  .week { display: flex; gap: calc(6px * var(--d)); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; display: grid; justify-items: center; gap: 4px; }
  button:disabled { cursor: inherit; }
  .week svg { width: calc(48px * var(--d)); height: calc(48px * var(--d)); }
  ul { list-style: none; margin: 0; padding: 0; text-align: start; display: grid; gap: calc(6px * var(--d)); }
  li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(14px * var(--d)); }
  li svg { width: calc(38px * var(--d)); height: calc(38px * var(--d)); display: block; }
  li .ha-ttl { font-size: calc(32px * var(--d)); max-inline-size: 14em; }
  li.done .ha-ttl { color: var(--muted); }
</style>
