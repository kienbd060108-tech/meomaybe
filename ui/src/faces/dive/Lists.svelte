<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Drop from './Drop.svelte'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'peripherals'}
  <!-- Stamped steel tags on a split ring. -->
  <div class="di tags">{#each facts(w) as p}<div><i></i><p class="di-ttl">{p.value}</p><p class="di-txt">{p.label}</p></div>{/each}</div>
{:else if w.kind === 'habit'}
  <div class="di hab"><p class="di-ttl"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>
    <div class="week">{#each h.days as d, i}<button data-live disabled={!edit} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))} style:padding-top="calc({(6 - i) * 7}px * var(--d))"><span class="b" style:--s={34 + i * 4}>{#if d.done}<Drop size={34 + i * 4} seed={i} />{:else}<i></i>{/if}</span><span class={['di-txt', d.today ? 'di-hot' : 'di-dim']}>{d.label}</span></button>{/each}</div>
    <p class="di-txt">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p></div>
{:else}
  <ul class="di">{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}>{#if t.done}<svg class="di-svg pop" viewBox="-20 -20 40 40" aria-hidden="true"><path d="M-9 1L-3 8L10 -8" /><path class="ray" d="M0 -14V-19M12 -11L16 -15M-12 -11L-16 -15M15 4L20 5M-15 4L-20 5" /></svg>{:else}<Drop size={38} seed={i} />{/if}</button><span class="di-ttl"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{:else}<li class="di-ttl">Đã sẵn sàng lặn</li>{/each}
    {#if edit}<li><button data-live class="add di-txt di-hot" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul>
{/if}
<style>
  .tags { display: grid; gap: calc(12px * var(--d)); writing-mode: horizontal-tb; text-align: start; justify-items: start; }
  .tags > div { position: relative; padding: calc(13px * var(--d)) calc(36px * var(--d)) calc(14px * var(--d)) calc(72px * var(--d)); border-radius: calc(40px * var(--d)); color: #1a2428; background: repeating-linear-gradient(94deg, #ffffff1c 0 1px, #0000 1px 4px), linear-gradient(165deg, #eef2f3, #aab5b9 45%, #d3dadc 60%, #8b979c); box-shadow: inset 0 0 0 calc(2.5px * var(--d)) #7a868b, inset 0 calc(2px * var(--d)) 0 calc(2.5px * var(--d)) #ffffffb0, 0 calc(10px * var(--d)) calc(12px * var(--d)) calc(-3px * var(--d)) #0008; }
  .tags p { text-shadow: 0 1px 0 #fffb; } .tags .di-ttl { font-size: calc(31px * var(--d)); } .tags .di-txt { color: #2c383d; }
  .tags i { position: absolute; left: calc(28px * var(--d)); top: 50%; width: calc(20px * var(--d)); height: calc(20px * var(--d)); margin-top: calc(-10px * var(--d)); border-radius: 50%; background: #10191d; box-shadow: 0 0 0 calc(3px * var(--d)) #7a868b, 0 calc(1px * var(--d)) 0 calc(4px * var(--d)) #fff9; }
  .hab { display: grid; justify-items: var(--al); gap: calc(8px * var(--d)); } .hab .di-ttl { font-size: calc(46px * var(--d)); } .week { display: flex; align-items: flex-start; gap: calc(8px * var(--d)); writing-mode: horizontal-tb; } .week button { display: grid; justify-items: center; gap: 6px; } .b { display: grid; place-items: center; width: calc(58px * var(--d)); height: calc(var(--s) * 1px * var(--d)); }
  .b i { width: calc(var(--s) * 1px * var(--d)); height: calc(var(--s) * 1px * var(--d)); border-radius: 50%; box-shadow: inset 0 0 0 calc(2px * var(--d)) var(--muted); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; } button:disabled { cursor: inherit; }
  ul { list-style: none; margin: 0; padding: 0; text-align: start; display: grid; gap: calc(12px * var(--d)); } li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(16px * var(--d)); } li .di-ttl { font-size: calc(32px * var(--d)); max-inline-size: 14em; } li.done .di-ttl { color: var(--muted); font-weight: 440; }
  .pop { width: calc(38px * var(--d)); height: calc(38px * var(--d)); fill: none; stroke: var(--accent); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; } .ray { stroke-width: 2.2; }
</style>
