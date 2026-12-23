<script lang="ts">
  import { cap, lunar, minute, monthGrid, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { figure } from '../kit/facts'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import Paper from './Paper.svelte'
  import { scallop } from './parts'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), l = $derived(lunar(now)), f = $derived(figure(w))
</script>
{#if w.kind === 'month'}
  <Paper lined tape><div class="m"><p class="ca-hand ttl">Tháng {now.getMonth() + 1}, {now.getFullYear()}</p>
    <div class="grid">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="ca-slab wd">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<span class={['ca-hand', { past: c.date < now && !c.today, today: c.today, sun: c.date.getDay() === 0 }]}>{#if c.inside}{#if c.today}<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M44 5C24 -1 5 9 4 25C3 41 20 48 36 45C52 42 60 30 55 17C51 7 40 3 27 5" /></svg>{/if}<b>{c.date.getDate()}</b><small class="ca-txt">{lunar(c.date)?.day ?? ''}</small>{/if}</span>{/each}</div></div></Paper>
{:else if w.kind === 'lunar'}
  <!-- A record is a moon already: the sun lights its grooves up to tonight's edge. -->
  <div class="ca pair"><svg class="ca-svg" viewBox="-110 -110 220 220" aria-hidden="true"><defs><radialGradient id="v{id}"><stop offset="0" stop-color="#fff8e2" /><stop offset="1" stop-color="#e2cf9f" /></radialGradient></defs>
      <circle r="106" fill="#15110f" /><path d={moon(phase(l) ?? 0, 106)} fill="url(#v{id})" />{#each [100, 94, 88, 80, 74, 68, 60, 54, 48] as r}<circle {r} fill="none" stroke="#5b4630" stroke-opacity=".38" stroke-width="1.2" />{/each}<circle r="36" fill="var(--accent)" /><circle r="36" fill="none" stroke="#0005" /><circle r="26" fill="none" stroke="#0004" /><circle r="4.5" fill="#15110f" /></svg>
    <div><p class="ca-hand big">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="ca-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="ca-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</span></p></div></div>
{:else if w.kind === 'countdown'}
  <div class="ca seal"><svg class="ca-svg" viewBox="-130 -130 260 260" aria-hidden="true"><path d={scallop(124, 30)} fill="var(--accent)" /><circle r="110" fill="none" stroke="var(--ground)" stroke-width="2" opacity=".55" /><circle r="105" fill="none" stroke="var(--ground)" stroke-width="1" opacity=".55" /></svg>
    <div><p class="ca-slab n">{f.big}</p><p class="ca-slab u">{f.unit}</p></div></div>
  <div class="ca under"><p class="ca-hand">{cap(f.label)}</p><p class="ca-txt ca-dim">{cap(f.note)}</p></div>
{:else}
  <!-- J-card: spine, fold, front. -->
  <div class="ca card ca-paper"><div class="spine"><span class="ca-slab">Tháng {now.getMonth() + 1}, {now.getFullYear()}</span></div><div class="front"><i></i><i></i><i></i><p class="ca-slab n">{now.getDate()}</p><p class="ca-hand">{WEEKDAYS[now.getDay()]}</p></div></div>
{/if}
<style>
  .ttl { font-size: calc(36px * var(--d)); margin-bottom: calc(10px * var(--d)); color: var(--mark); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(52px * var(--t))); text-align: center; background: repeating-linear-gradient(#0000 0 calc(52px * var(--t) - 1px), #2b315433 calc(52px * var(--t) - 1px) calc(52px * var(--t))) 0 calc(32px * var(--t)) / 100% 100% no-repeat; }
  .wd { font-size: calc(18px * var(--t)); height: calc(32px * var(--t)); }
  .grid > .ca-hand { position: relative; display: grid; align-content: center; height: calc(52px * var(--t)); line-height: 1; }
  .grid b { font-weight: 640; font-size: calc(25px * var(--t)); } .grid small { font-size: calc(15px * var(--t)); line-height: 1.1; opacity: .85; }
  .past { opacity: .62; } .sun { color: var(--mark); }
  .grid svg { position: absolute; inset: calc(-1px * var(--t)) 0; width: 100%; height: calc(54px * var(--t)); overflow: visible; fill: none; stroke: var(--mark); stroke-width: 2.6; stroke-linecap: round; }
  .pair { display: flex; align-items: center; gap: calc(28px * var(--d)); text-align: start; }
  .pair svg { width: calc(214px * var(--d)); height: calc(214px * var(--d)); filter: drop-shadow(0 calc(9px * var(--d)) calc(10px * var(--d)) #0007); }
  .big { font-size: calc(76px * var(--d)); line-height: 1.2; }
  .seal { position: relative; width: calc(250px * var(--d)); height: calc(250px * var(--d)); writing-mode: horizontal-tb; color: var(--ground); filter: drop-shadow(0 calc(7px * var(--d)) calc(8px * var(--d)) #0007); margin-inline: var(--mi, 0); }
  .seal svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .seal > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: calc(12px * var(--d)); }
  .seal .n { font-size: calc(124px * var(--d)); line-height: 1; text-box: trim-both cap alphabetic; } .seal .u { font-size: calc(30px * var(--d)); }
  .under { margin-block-start: calc(14px * var(--d)); } .under .ca-hand { font-size: calc(34px * var(--d)); max-inline-size: 14em; }
  .card { display: flex; width: max-content; writing-mode: horizontal-tb; border-radius: 2px; filter: drop-shadow(0 calc(14px * var(--d)) calc(13px * var(--d)) #0007); }
  .spine { display: grid; place-items: center; padding: calc(16px * var(--d)) calc(10px * var(--d)); background: linear-gradient(90deg, #0000 92%, #0003), var(--accent); color: var(--ground); }
  .spine span { writing-mode: vertical-rl; font-size: calc(25px * var(--d)); }
  .front { position: relative; padding: calc(28px * var(--d)) calc(34px * var(--d)) calc(18px * var(--d)); min-width: calc(210px * var(--d)); }
  .front .n { font-size: calc(196px * var(--d)); line-height: 1; letter-spacing: -.04em; text-box: trim-both cap alphabetic; color: #2a211d; }
  .front .ca-hand { font-size: calc(42px * var(--d)); margin-top: calc(66px * var(--d)); }
  .front i { position: absolute; left: 0; right: 0; height: calc(8px * var(--d)); top: calc(180px * var(--d)); background: var(--accent); } .front i:nth-child(2) { top: calc(191px * var(--d)); background: var(--accent2); } .front i:nth-child(3) { top: calc(202px * var(--d)); background: #2a211d; }
</style>
