<script lang="ts">
  import { cap, lunar, minute, monthGrid, MONTHS, phase, sayDate, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import { moon } from '../kit/moon'
  let { w }: FaceProps = $props()
  const now = $derived(minute())
  const moonDay = $derived(lunar(now))
</script>
{#if w.kind === 'month'}
  <div class="month">
    <p class="ed-big">Tháng {MONTHS[now.getMonth()].toLowerCase()}</p>
    <div class="grid ed-txt">
      {#each [1, 2, 3, 4, 5, 6, 0] as d}<span class={['ed-dim head', { sun: d === 0 }]}>{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}
        {const l = $derived(c.inside ? lunar(c.date) : null)}
        <span class={['cell', { past: c.date < now && !c.today, out: !c.inside }]}>
          {#if c.today}<b class="ed-fig">{c.date.getDate()}</b>{:else}{c.inside ? c.date.getDate() : ''}{/if}
          {#if l}<small>{l.day === 1 ? `${l.day}/${l.month}` : l.day}</small>{/if}
        </span>
      {/each}
    </div>
  </div>
{:else if w.kind === 'lunar'}
  <div class="lunar">
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--ink)" opacity=".16" /><path d={moon(phase(moonDay) ?? 0, 48)} transform="translate(50 50)" fill="var(--ink)" />
      <path fill="var(--ground)" opacity=".13" d="M31 22c9-7 21-4 24 4 2 7-5 9-7 15-2 8 4 12-1 18-6 7-19 5-23-5-4-11-3-25 7-32zM60 30c7-4 16 0 18 7 1 7-6 9-12 7-7-2-12-11-6-14zM62 56c8-2 13 5 10 11-3 7-13 8-16 2-2-5 0-12 6-13zM37 72c5-1 11 3 9 7-2 5-12 4-13 0-1-3 1-6 4-7z" /></svg>
    <div>
      <p class="ed-big">{moonDay ? cap(moonDay.text.replace(/ tháng.*/, '')) : '…'}</p>
      <p class="ed-txt">{moonDay ? `${moonDay.text.replace(/^.*?tháng/, 'tháng')}, năm ${moonDay.yearName}` : 'Đang tính âm lịch'}</p>
      {#if moonDay}<p class="ed-txt ed-dim">Ngày {moonDay.dayName}</p>{/if}
    </div>
  </div>
{:else if w.cut === 1}
  <div class="long"><p class="ed-big">{sayDate(now)},</p><p class="ed-big ed-dim">{moonDay ? moonDay.text : `năm ${now.getFullYear()}`}</p></div>
{:else}
  <div class="day">
    <span class="ed-fig">{now.getDate()}</span>
    <div class="ed-txt"><b>{WEEKDAYS[now.getDay()]}</b><br />Tháng {MONTHS[now.getMonth()].toLowerCase()}, {now.getFullYear()}<br /><span class="ed-dim">{moonDay ? `Âm lịch ${moonDay.text}` : ''}</span></div>
  </div>
{/if}
<style>
  .month .ed-big { font-size: calc(84px * var(--d)); font-weight: 280; margin-block-end: calc(14px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(58px * var(--t))); row-gap: calc(12px * var(--t)); font-variant-numeric: tabular-nums; margin-inline-start: .25em; }
  .cell { display: flex; flex-direction: column; justify-content: flex-end; min-height: calc(38px * var(--t)); line-height: 1.15; }
  .cell small { font-size: calc(12px * var(--t)); color: var(--muted); }
  .past { color: var(--muted); }
  .sun { color: var(--accent); }
  .grid b { font-size: calc(58px * var(--t)); font-weight: 420; margin-inline-start: -.04em; margin-block-end: .12em; color: var(--accent); }
  .lunar { display: flex; align-items: center; gap: calc(24px * var(--d)); }
  .lunar svg { width: calc(104px * var(--d)); height: calc(104px * var(--d)); flex: none; transform: rotate(-18deg); }
  .lunar .ed-big { font-size: calc(76px * var(--d)); font-weight: 280; }
  .long .ed-big { font-size: calc(58px * var(--d)); }
  .day { display: flex; align-items: flex-end; gap: calc(20px * var(--d)); }
  .day .ed-fig { font-size: calc(260px * var(--d)); font-weight: 260; }
  .day .ed-txt { text-box: trim-end cap alphabetic; }
  .day b { font-weight: 650; }
</style>
