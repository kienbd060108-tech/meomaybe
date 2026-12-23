<script lang="ts">
  import { dayOfYear, daysInYear, lunar, minute, monthGrid, MONTHS, two, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import Marks from './Marks.svelte'
  import Scale from './Scale.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute())
  const last = $derived(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())
  /** ISO week number. */
  const week = (d: Date) => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7), j = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((+t - +j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7) }
</script>
{#if w.kind === 'month'}
  <div class="month">
    <p class="ck-ttl">Tháng {MONTHS[now.getMonth()].toLowerCase()} <span class="ck-dim">{now.getFullYear()}</span></p>
    <div class="grid ck-txt">
      <span class="ck-dim wk">Tuần</span>{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="ck-dim">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now) as row}<span class="ck-dim wk">{week(row[0].date)}</span>{#each row as c}<span class={{ past: c.date < now && !c.today, today: c.today }}>{#if c.inside}<b>{c.date.getDate()}</b><small>{lunar(c.date)?.day ?? ''}</small>{#if c.today}<Marks gap={3} arm={9} />{/if}{/if}</span>{/each}{/each}
    </div>
  </div>
{:else}
  <div class="date">
    <div class="top"><span class="ck-num">{two(now.getDate())}</span><span class="ck-num ck-thin">{two(now.getMonth() + 1)}</span><div><p class="ck-ttl">{WEEKDAYS[now.getDay()]}</p><p class="ck-txt ck-dim">ngày {dayOfYear(now)} trên {daysInYear(now.getFullYear())}<br />tuần {week(now)}</p></div></div>
    <Scale width={560} n={last - 1} major={7} at={(now.getDate() - 1) / (last - 1)} />
  </div>
{/if}
<style>
  .month .ck-ttl { font-size: calc(46px * var(--d)); margin-bottom: calc(8px * var(--d)); }
  .month { writing-mode: horizontal-tb; text-align: start; }
  .grid { display: grid; grid-template-columns: calc(52px * var(--t)) repeat(7, calc(50px * var(--t))); row-gap: calc(4px * var(--t)); font-size: calc(19px * var(--t)); }
  .grid span { position: relative; min-height: calc(42px * var(--t)); line-height: 1.1; display: grid; align-content: center; justify-items: center; }
  .grid .wk { font-size: calc(14px * var(--t)); justify-items: start; }
  .grid b { font-weight: 500; }
  .grid small { font-size: calc(12.5px * var(--t)); color: var(--muted); }
  .past { color: var(--muted); }
  .today b { color: var(--accent); }
  .date { writing-mode: horizontal-tb; text-align: start; width: calc(560px * var(--d)); }
  .top { display: flex; align-items: flex-end; gap: calc(14px * var(--d)); margin-bottom: calc(18px * var(--d)); }
  .date .ck-num { font-size: calc(132px * var(--d)); margin-inline-start: -.04em; }
  .top > div { margin-left: auto; text-box: trim-end cap alphabetic; white-space: nowrap; }
  .date .ck-ttl { font-size: calc(34px * var(--d)); }
</style>
