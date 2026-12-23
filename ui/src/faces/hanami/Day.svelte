<script lang="ts">
  import { cap, dayOfYear, daysInYear, lunar, minute, monthGrid, MONTHS, phase, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import Branch from './Branch.svelte'
  import Flower from './Flower.svelte'
  import { kanji, mist } from './ink'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), l = $derived(lunar(now)), p = $derived(phase(l) ?? 0), y = $derived(now.getFullYear())
  const name = $derived(p < .04 || p > .97 ? '新月' : p < .4 ? '上弦' : p < .56 ? '満月' : '下弦')
</script>
{#if w.kind === 'month'}
  <div class="month"><p class="ha-kj ha-hot" aria-hidden="true">{kanji(now.getMonth() + 1)}月</p>
    <div><p class="ha-ttl">Tháng {MONTHS[now.getMonth()].toLowerCase()}</p>
      <div class="grid ha-txt">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="ha-dim">{WEEKDAYS_SHORT[d]}</span>{/each}
        {#each monthGrid(now).flat() as c}<span class={{ past: c.date < now && !c.today, today: c.today, sun: c.date.getDay() === 0 }}>{#if c.today}<svg viewBox="-30 -30 60 60" aria-hidden="true"><Flower r={30} fill="var(--accent)" /></svg>{/if}{#if c.inside}<b>{c.date.getDate()}</b><small>{lunar(c.date)?.day ?? ''}</small>{/if}</span>{/each}</div></div></div>
{:else if w.kind === 'year'}
  <div class="year"><div class="top"><p class="ha-num">{Math.floor(dayOfYear(now) / daysInYear(y) * 100)}%</p><p class="ha-ttl">năm {y} đã nở<br /><span class="ha-txt ha-dim">còn {daysInYear(y) - dayOfYear(now)} ngày</span></p></div><Branch at={dayOfYear(now) / daysInYear(y)} /></div>
{:else}
  <div class="lunar"><svg viewBox="-110 -110 250 220" aria-hidden="true"><defs><linearGradient id="n{id}" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2" /><stop offset="1" stop-color="#ffe3c2" /></linearGradient></defs><circle r="96" fill="var(--ink)" opacity=".14" /><path d={moon(p, 96)} fill="url(#n{id})" />
      <path d="M-34 -50c18-10 38-6 38 8s-20 12-20 28 12 18 2 28-38 0-42-22 4-32 22-42zM26 8c16-6 30 6 26 20s-26 16-32 2 -4-18 6-22z" fill="#d98a7a" opacity=".16" /><path d={mist([[-96, 20, 34], [-40, 118, 52], [-84, 58, 70]])} fill="var(--ink)" /><path d={mist([[34, 96, -46]])} fill="var(--ink)" opacity=".7" /></svg>
    <div><p class="ha-ttl">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="ha-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="ha-dim">{l ? `Năm ${l.yearName}` : ''}</span></p></div><span class="ha-kj" aria-hidden="true">{l ? name : ''}</span></div>
{/if}
<style>
  .month { display: flex; gap: calc(20px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .month .ha-kj { font-size: calc(92px * var(--d)); }
  .month .ha-ttl { font-size: calc(42px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(48px * var(--t))); text-align: center; margin-top: calc(4px * var(--d)); }
  .grid span { position: relative; isolation: isolate; display: grid; align-content: center; min-height: calc(46px * var(--t)); line-height: 1.12; }
  .grid small { font-size: calc(12.5px * var(--t)); color: var(--muted); font-weight: 420; }
  .grid b { font-weight: 560; }
  .grid svg { position: absolute; inset: calc(-5px * var(--t)) calc(-4px * var(--t)); width: calc(56px * var(--t)); height: calc(56px * var(--t)); z-index: -1; }
  .past { color: var(--muted); } .sun b { color: var(--accent); }
  .today, .today b, .today small { color: var(--cut, var(--ground)); }
  .year { width: calc(640px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .top { display: flex; align-items: flex-end; gap: calc(20px * var(--d)); }
  .top .ha-num { font-size: calc(120px * var(--d)); } .top .ha-ttl { font-size: calc(32px * var(--d)); }
  .lunar { display: flex; align-items: center; gap: calc(18px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .lunar svg { width: calc(250px * var(--d)); height: calc(220px * var(--d)); }
  .lunar .ha-ttl { font-size: calc(56px * var(--d)); }
  .lunar .ha-kj { font-size: calc(48px * var(--d)); align-self: flex-start; margin-top: calc(26px * var(--d)); }
</style>
