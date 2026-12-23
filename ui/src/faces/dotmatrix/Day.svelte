<script lang="ts">
  import { cap, dayOfYear, daysInYear, lunar, minute, monthGrid, MONTHS, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import { digits, dot } from './dots'
  import Field from './Field.svelte'
  import Px from './Px.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), l = $derived(lunar(now)), y = $derived(now.getFullYear())
  const last = $derived(new Date(y, now.getMonth() + 1, 0).getDate())

  const MOON = 17
  const face = $derived.by(() => {
    const p = phase(l) ?? 0, k = Math.cos(p * 2 * Math.PI), rows: string[] = []
    for (let j = 0; j < MOON; j++) {
      let s = ''
      for (let i = 0; i < MOON; i++) {
        const x = (i - 8) / 8.4, Y = (j - 8) / 8.4, half = Math.sqrt(Math.max(0, 1 - Y * Y))
        s += Math.abs(x) > half || x * x + Y * Y > 1 ? ' ' : (p < .5 ? x > k * half : x < -k * half) ? '#' : '.'
      }
      rows.push(s)
    }
    return rows
  })
  // Twelve rows of days: the shape of the year is the shape of its months.
  const year = $derived.by(() => {
    const at = (m: number, d: number) => dot(d + .5, m + .5, .33), past: string[] = [], next: string[] = []
    for (let m = 0; m < 12; m++) for (let d = 0; d < new Date(y, m + 1, 0).getDate(); d++) (m < now.getMonth() || (m === now.getMonth() && d < now.getDate() - 1) ? past : next).push(at(m, d))
    return { past: past.join(''), next: next.join(''), hot: dot(now.getDate() - .5, now.getMonth() + .5, .46) }
  })
</script>
{#if w.kind === 'year'}
  <div class="year">
    <svg class="dots" viewBox="0 0 31 12" aria-hidden="true"><path class="off" d={year.next} /><path class="on" d={year.past} /><path class="hot" d={year.hot} /></svg>
    <p class="dm dm-s">Ngày thứ {dayOfYear(now)} của năm {y}, <span class="dm-dim">còn {daysInYear(y) - dayOfYear(now)} ngày</span></p>
  </div>
{:else if w.kind === 'month'}
  <div class="month">
    <p class="dm dm-m">Tháng {MONTHS[now.getMonth()].toLowerCase()} <span class="dm-dim">{y}</span></p>
    <div class="grid dm dm-s">
      {#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="dm-dim">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}{#if c.inside}<span class={{ today: c.today, past: c.date < now && !c.today }}><b>{c.date.getDate()}</b><small>{lunar(c.date)?.day ?? ''}</small></span>{:else}<span></span>{/if}{/each}
    </div>
  </div>
{:else if w.kind === 'lunar'}
  <div class="pair">
    <Px rows={face} pitch={9} r={.42} />
    <div><p class="dm dm-l">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="dm dm-s">{l ? `${cap(l.text.replace(/^.*?tháng/, 'tháng'))}, ${l.yearName}` : 'Đang tính âm lịch'}<br /><span class="dm-dim">{l ? `Ngày ${l.dayName}` : ''}</span></p></div>
  </div>
{:else}
  <div class="date">
    <div class="pair"><Px rows={digits(String(now.getDate()))} pitch={17} /><p class="dm dm-m">{WEEKDAYS[now.getDay()]}<br /><span class="dm-dim">Tháng {MONTHS[now.getMonth()].toLowerCase()}</span></p></div>
    <Field n={last} cols={last} lit={now.getDate() - 1} hot={now.getDate() - 1} pitch={13} />
  </div>
{/if}
<style>
  .year svg { width: calc(465px * var(--d)); height: calc(180px * var(--d)); }
  .year .dm { margin-block-start: calc(16px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(46px * var(--t))); row-gap: calc(5px * var(--t)); margin-block-start: calc(12px * var(--d)); text-align: center; writing-mode: horizontal-tb; }
  .grid span { display: flex; flex-direction: column; align-items: center; line-height: 1; min-height: calc(40px * var(--t)); justify-content: center; }
  .grid small { font-size: calc(15px * var(--t)); color: var(--muted); }
  .grid b { font-weight: inherit; }
  .past { color: var(--muted); }
  .today { background: radial-gradient(circle closest-side, var(--accent) 97%, transparent); color: var(--ground); }
  .today small { color: inherit; }
  .pair { display: flex; align-items: center; gap: calc(28px * var(--d)); }
  .date { display: flex; flex-direction: column; gap: calc(22px * var(--d)); writing-mode: horizontal-tb; }
</style>
