<script lang="ts">
  import { cap, dayOfYear, daysInYear, lunar, minute, monthGrid, phase, two, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import Cell from './Cell.svelte'
  import Flaps from './Flaps.svelte'
  import House from './House.svelte'
  import Strip from './Strip.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), l = $derived(lunar(now)), n = $derived(dayOfYear(now)), all = $derived(daysInYear(now.getFullYear()))
  // The moon on a wall of square flaps: each one is turned to its cream side when the sun lights that spot.
  const N = 13, S = 15
  const wall = (lit: boolean, p: number) => { let d = ''; const R = N / 2; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5 - R) / R, v = (y + .5 - R) / R; if (u * u + v * v > 1.02) continue
    const edge = Math.cos(p * 2 * Math.PI) * Math.sqrt(Math.max(0, 1 - v * v)), on = p < .5 ? u > edge : u < -edge
    if (on === lit) d += `M${x * S + 1} ${y * S + 1}h${S - 2}v${S - 2}h${2 - S}Z` } return d }
</script>
{#if w.kind === 'month'}
  <House><div class="m"><div class="head"><Flaps text="Tháng {now.getMonth() + 1}" size={44} cols={8} fill /><Flaps text={String(now.getFullYear())} size={54} digit /></div>
    <div class="grid">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="fl-txt h">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<div class={['d', { on: c.today, past: c.date < now && !c.today, none: !c.inside }]}>{#if c.inside}<b>{c.date.getDate()}</b><small>{lunar(c.date)?.day ?? ''}</small>{/if}</div>{/each}</div></div></House>
{:else if w.kind === 'lunar'}
  <div class="fl pair"><svg viewBox="0 0 {N * S} {N * S}" aria-hidden="true"><path d={wall(false, phase(l) ?? 0)} fill="var(--tile)" stroke="#000" /><path d={wall(true, phase(l) ?? 0)} fill="var(--chalk)" /><path d={Array.from({ length: N }, (_, i) => `M0 ${(i + .5) * S}H${N * S}`).join('')} stroke="#0a0a0b" stroke-opacity=".55" stroke-width="1.2" /></svg>
    <div><Flaps text={l ? l.text.replace(/ tháng.*/, '') : '…'} size={74} /><Flaps text={l ? l.text.replace(/^.*?tháng/, 'tháng') : 'Đang tính'} size={38} cols={15} /><p class="fl-txt fl-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</p></div></div>
{:else if w.kind === 'year'}
  <!-- One flap per week; the weeks that are gone have turned over. -->
  <div class="fl y"><div class="head"><Flaps text={String(now.getFullYear())} size={92} digit /><p class="fl-txt">{two(Math.floor(n / all * 100))}% đã qua<br /><span class="fl-dim">{n === all ? 'Hôm nay là ngày cuối' : `Còn ${all - n} ngày`}</span></p></div><Strip at={n / all} n={52} per={13} w={26} h={30} /></div>
{:else}
  <div class="fl date"><Flaps text={WEEKDAYS[now.getDay()]} size={54} /><span class="n"><Cell ch={String(now.getDate())} /></span><Flaps text="Tháng {now.getMonth() + 1}" size={54} /></div>
{/if}
<style>
  .m { display: grid; gap: calc(18px * var(--d)); }
  .head { display: flex; align-items: center; justify-content: space-between; gap: calc(26px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(52px * var(--t))); gap: calc(5px * var(--t)); text-align: center; }
  .h { color: #a9a69c; font-size: calc(19px * var(--t)); }
  .d { position: relative; display: grid; align-content: center; justify-items: center; height: calc(56px * var(--t)); border-radius: 2px; font: 600 calc(26px * var(--t))/1 var(--font, 'Barlow Condensed'), 'Barlow Condensed'; color: var(--chalk); box-shadow: 0 0 0 1px #000, 0 2px 0 1px #3a3c41;
    background: linear-gradient(#ffffff14, #0000 20%, #0000 calc(50% - 1px), #08080a calc(50% - 1px) calc(50% + 1px), #0005 calc(50% + 1px), #0000 70%), var(--tile); }
  .d b { font-weight: 600; line-height: calc(27px * var(--t)); } .d small { font-size: calc(17px * var(--t)); line-height: calc(26px * var(--t)); color: #bdb9ae; }
  .past { color: #a09d94; } .past small { color: #98958c; }
  .d.on { background: linear-gradient(#0000 calc(50% - 1px), #0006 calc(50% - 1px) calc(50% + 1px), #0000 calc(50% + 1px)), var(--chalk); color: #17181a; } .on small { color: #3a3a38; }
  .none { opacity: .45; }
  .pair { display: flex; align-items: center; gap: calc(30px * var(--d)); writing-mode: horizontal-tb; }
  .pair svg { width: calc(214px * var(--d)); height: calc(214px * var(--d)); flex: none; }
  .pair > div { display: grid; gap: calc(12px * var(--d)); text-align: start; }
  .y { display: grid; gap: calc(18px * var(--d)); writing-mode: horizontal-tb; width: max-content; text-align: start; }
  .y .head { justify-content: start; }
  .date { display: grid; justify-items: center; gap: calc(16px * var(--d)); width: max-content; writing-mode: horizontal-tb; }
  .date .n { font-size: calc(250px * var(--d)); --cw: 1.22em; --ch: 1.08em; --drop: 0; }
</style>
