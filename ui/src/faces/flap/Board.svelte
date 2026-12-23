<script lang="ts">
  // The departures board: one grid, one row per thing, letters on flaps, state on a coloured chip.
  import { feed } from '../../lib/data.svelte'
  import Edit from '../kit/Edit.svelte'
  import { facts, NO_WEATHER, todos, wmo } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Flaps from './Flaps.svelte'
  import House from './House.svelte'
  import Strip from './Strip.svelte'
  let { w, edit, set }: FaceProps = $props()
  const rows = $derived(facts(w)), items = $derived(todos(w))
  const SKY: Record<string, string> = { clear: 'Nắng', partly: 'Ít mây', cloudy: 'Nhiều mây', fog: 'Sương mù', drizzle: 'Mưa phùn', rain: 'Mưa', showers: 'Mưa rào', sleet: 'Mưa đá', snow: 'Tuyết', storm: 'Dông', unknown: 'Chưa rõ' }
  const wet = (c?: number) => !['clear', 'partly', 'cloudy', 'unknown'].includes(wmo(c))
  const wide = (min: number, max: number, t: string[]) => Math.max(min, Math.min(max, ...[Math.max(0, ...t.map(x => x.length))]))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
<House>
  {#if w.kind === 'worldclock'}
    <div class="g" style:--c="auto auto auto"><span class="fl-txt h">Giờ</span><span class="fl-txt h">Thành phố</span><span class="fl-txt h">So với đây</span>
      {#each rows as z}<Flaps text={z.value} size={42} digit /><Flaps text={z.label} size={33} cols={wide(9, 14, rows.map(r => r.label))} fill /><p class="fl-chip off">{z.note}</p>{/each}</div>
  {:else if w.kind === 'forecast'}
    {#if !rows.length}<Flaps text={NO_WEATHER} size={33} cols={14} fill />{:else}
      <div class="g" style:--c="auto auto auto auto"><span class="fl-txt h">Ngày</span><span class="fl-txt h">Cao</span><span class="fl-txt h">Thấp</span><span class="fl-txt h">Trời</span>
        {#each rows as d}<Flaps text={d.label} size={33} cols={3} fill /><Flaps text={d.value} size={42} cols={3} fill end digit /><span class="low"><Flaps text={d.note.replace('°', '')} size={42} cols={3} fill end digit lit={-1} /></span><p class={['fl-chip', { off: !wet(d.code) }]}>{SKY[wmo(d.code)]}</p>{/each}</div>{/if}
  {:else if w.kind === 'todo'}
    <div class="g" style:--c="auto auto auto"><span class="fl-txt h">Số</span><span class="fl-txt h">Việc hôm nay</span><span class="fl-txt h">Tình trạng</span>
      {#each items as t, i}<Flaps text={String(i + 1).padStart(2, '0')} size={42} digit /><div><Flaps text={t.text} size={33} cols={wide(14, 22, items.map(x => x.text))} fill lit={t.done ? -1 : null} />{#if edit}<p class="fl-txt type"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></p>{/if}</div>
        <button data-live disabled={!edit} class={['fl-chip', { off: t.done }]} onclick={() => put(i, { done: !t.done })}>{t.done ? 'Đã xong' : 'Đang chờ'}</button>
      {:else}<span></span><Flaps text="Không còn việc" size={33} cols={16} fill /><span></span>{/each}
      {#if edit}<span></span><button data-live class="add fl-txt" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button><span></span>{/if}</div>
  {:else if w.kind === 'peripherals'}
    <div class="g" style:--c="auto auto">{#each rows as p}<span class="fl-txt">{p.label}</span><Flaps text={p.value} size={33} cols={wide(12, 22, rows.map(r => r.value))} fill />{/each}</div>
  {:else}
    <div class="g" style:--c="auto auto auto">
      {#each rows as r}<Flaps text={r.label} size={33} cols={wide(3, 9, rows.map(x => x.label))} fill />
        <span class="v"><Flaps text={r.value} size={42} cols={w.kind === 'network' ? 4 : w.kind === 'disks' ? 4 : 3} fill end digit />{#if r.unit}<span class="fl-txt u">{r.unit}</span>{/if}</span>
        <span class="bar">{#if r.frac != null}<Strip at={r.frac} n={16} h={34} />{/if}{#if r.note}<span class="fl-txt h">{r.note}</span>{/if}</span>{/each}</div>
    {#if !feed.stats}<p class="fl-txt h wait" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}
  {/if}
</House>
<style>
  .g { display: grid; grid-template-columns: var(--c); justify-content: start; align-items: center; justify-items: start; gap: calc(12px * var(--d)) calc(24px * var(--d)); }
  .h { color: #a9a69c; font-size: calc(19px * var(--t)); }
  .v { display: flex; align-items: flex-end; gap: calc(9px * var(--d)); }
  .u { font-size: calc(20px * var(--t)); line-height: 1; padding-bottom: 2px; }
  .bar { display: grid; gap: 5px; }
  .type { color: var(--accent); padding-top: 6px; }
  .wait { margin-top: 14px; }
  button { border: 0; cursor: pointer; text-align: start; }
  button:disabled { cursor: inherit; }
  .add { background: none; padding: 0; color: var(--accent); }
</style>
