<script lang="ts">
  import { cap, lunar, minute, monthGrid, phase, two, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), l = $derived(lunar(now))
  const facets = Array.from({ length: 24 }, (_, i) => `M${polar(0, 0, 30, i * 15)}L${polar(0, 0, 78, i * 15)}`).join('')
</script>
{#if w.kind === 'month'}
  <div class="tg month">
    <p class="tg-st">{two(now.getMonth() + 1)}</p>
    <div class="grid tg-txt">
      {#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="tg-dim">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<span class={{ past: c.date < now && !c.today, today: c.today, sun: c.date.getDay() === 0 }}>{#if c.inside}<b>{c.date.getDate()}</b><small>{lunar(c.date)?.day ?? ''}</small>{/if}</span>{/each}
    </div>
  </div>
{:else if w.kind === 'lunar'}
  <div class="tg pair">
    <svg class="tg-svg lamp" viewBox="-110 -110 220 220" aria-hidden="true">
      <defs><radialGradient id="l{id}"><stop offset="0" stop-color="#fffef2" /><stop offset=".6" stop-color="#fdf3cd" /><stop offset="1" stop-color="#e6cf8d" /></radialGradient><linearGradient id="r{id}" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7" /><stop offset=".45" stop-color="#6d747c" /><stop offset=".55" stop-color="#2a2e33" /><stop offset="1" stop-color="#b9c0c6" /></linearGradient><radialGradient id="h{id}"><stop offset=".55" stop-color="#fff2c0" stop-opacity=".34" /><stop offset="1" stop-color="#fff2c0" stop-opacity="0" /></radialGradient></defs>
      <circle r="150" fill="url(#h{id})" /><circle r="94" fill="#0c0e11" /><circle r="90" fill="none" stroke="url(#r{id})" stroke-width="8" /><circle r="80" fill="#262b31" /><path d={moon(phase(l) ?? 0, 80)} fill="url(#l{id})" /><path d={facets} stroke="#000" stroke-width="1.2" opacity=".22" /><circle r="29" fill="none" stroke="#000" stroke-width="1.4" opacity=".22" />
    </svg>
    <div><p class="tg-ttl big">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="tg-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="tg-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</span></p></div>
  </div>
{:else}
  <!-- A Japanese plate, because the car on the wall has one. -->
  <div class="tg plate"><i></i><i></i><p class="up">{WEEKDAYS[now.getDay()]} {now.getFullYear()}</p><p class="lo"><span>{two(now.getDate())}</span><b></b><span>{two(now.getMonth() + 1)}</span></p></div>
{/if}
<style>
  .plate { position: relative; width: calc(390px * var(--d)); padding: calc(18px * var(--d)) 0 calc(16px * var(--d)); border-radius: calc(12px * var(--d)); background: linear-gradient(#f8f8f3, #e4e4dc); color: #0c5a3b; text-align: center; writing-mode: horizontal-tb; box-shadow: inset 0 0 0 calc(3px * var(--d)) #cfcfc6, inset 0 0 0 calc(5px * var(--d)) #fdfdf9, 0 14px 26px -8px #000a; }
  .plate p { margin: 0; text-shadow: 0 1.5px 0 #ffffffd9, 0 -1px 0 #052a1b66; }
  .plate i { position: absolute; top: calc(24px * var(--d)); left: 17%; width: calc(17px * var(--d)); height: calc(17px * var(--d)); border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #9a9d9b 60%, #5d605e); }
  .plate i + i { left: auto; right: 17%; }
  .up { font: 600 calc(30px * var(--d))/1.1 'Barlow Condensed'; }
  .lo { display: flex; justify-content: center; align-items: center; gap: calc(16px * var(--d)); font: 800 calc(150px * var(--d))/1 'Big Shoulders Variable'; font-variant-numeric: tabular-nums; }
  .lo b { width: calc(34px * var(--d)); height: calc(15px * var(--d)); background: currentColor; border-radius: 2px; }
  .month { display: flex; align-items: center; gap: calc(30px * var(--d)); writing-mode: horizontal-tb; }
  .tg-st { font-size: calc(330px * var(--d)); line-height: .82; margin: 0; letter-spacing: -.02em; text-box: trim-both cap alphabetic; color: var(--accent); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(48px * var(--t))); row-gap: calc(2px * var(--t)); text-align: center; }
  .grid span { display: grid; align-content: center; min-height: calc(44px * var(--t)); line-height: 1; position: relative; isolation: isolate; }
  .grid b { font-weight: 600; font-size: calc(25px * var(--t)); }
  .grid small { font-size: calc(15px * var(--t)); color: var(--muted); }
  .past { color: var(--muted); }
  .sun b { color: var(--accent); }
  .today, .today b, .today small { color: #fff; }
  .today::before { content: ''; position: absolute; inset: 0 calc(3px * var(--t)); transform: skewX(-11deg); background: #d5162b; z-index: -1; }
  .pair { display: flex; align-items: center; gap: calc(28px * var(--d)); }
  .lamp { width: calc(200px * var(--d)); height: calc(200px * var(--d)); }
  .big { font-size: calc(84px * var(--d)); }
</style>
