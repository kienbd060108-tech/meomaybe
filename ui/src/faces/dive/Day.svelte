<script lang="ts">
  import { cap, lunar, minute, monthGrid, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { curve } from '../kit/draw'
  import { figure } from '../kit/facts'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import Drop from './Drop.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), l = $derived(lunar(now)), p = $derived(phase(l)), f = $derived(figure(w)), k = $derived(f.frac ?? 0)
  const back = $derived(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getDate()), on = $derived(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getDate())
  // Tides swell twice a moon, at new and at full: the range over the month, and tonight's place in it.
  const swell = (x: number) => .5 + .5 * Math.cos(x * 4 * Math.PI)
  const tide = (() => { const q: [number, number][] = []; for (let i = 0; i <= 118; i++) { const x = i / 118; q.push([x * 420, 40 - Math.sin(i * Math.PI / 2 + .6) * (6 + 26 * swell(x))]) } return curve(q) })()
  const word = $derived(p == null ? '' : swell(p) > .7 ? 'Quanh kỳ nước cường' : swell(p) < .3 ? 'Quanh kỳ nước kém' : p % .5 < .25 ? 'Con nước đang yếu dần' : 'Con nước đang mạnh dần')
</script>
{#if w.kind === 'month'}
  <!-- Days are bubbles: gone ones have shrunk, today is the one you look through. -->
  <div class="di m"><p class="di-ttl">Tháng {now.getMonth() + 1}</p><div class="grid">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="di-txt di-dim">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<div class={['c', { past: c.date < now && !c.today, today: c.today }]}>{#if c.inside}{#if c.today}<span class="lens"><Drop size={56} /></span>{:else}<i></i>{/if}<b class="di-txt">{c.date.getDate()}</b>{/if}</div>{/each}</div></div>
{:else if w.kind === 'lunar'}
  <div class="di lu"><svg class="di-svg" viewBox="0 -112 420 190" aria-hidden="true"><circle cx="76" cy="-46" r="58" fill="none" stroke="var(--ink)" stroke-opacity=".4" stroke-width="1.4" /><path d={moon(p ?? 0, 58)} transform="translate(76 -46)" fill="var(--lume)" />
      <path d={tide} transform="translate(0 10)" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" />{#if p != null}<path d="M{p * 420} 10V88" stroke="var(--ink)" stroke-width="2" /><circle cx={p * 420} cy="8" r="7" fill="var(--ink)" />{/if}</svg>
    <p class="di-ttl big">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="di-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}{#if l}, năm {l.yearName}{/if}<br /><span class="di-dim">{word}</span></p></div>
{:else if w.kind === 'countdown'}
  <!-- A shot line: a mark every ten days, the diver sinks one mark at a time. -->
  <div class="di cd"><svg class="di-svg" viewBox="-52 -14 104 324" aria-hidden="true"><path d="M-52 0Q-39 -7 -26 0T0 0T26 0T52 0" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" /><path d="M0 0V288" stroke="var(--ink)" stroke-width="2.4" /><path d={Array.from({ length: 11 }, (_, i) => `M${i % 5 ? -7 : -14} ${i * 28.8}H${i % 5 ? 7 : 14}`).join('')} stroke="var(--ink)" stroke-width="2.4" /><path d="M-16 288H16L10 306H-10Z" fill="var(--ink)" /><path d="M0 0V{k * 288}" stroke="var(--accent)" stroke-width="5" />
      <g transform="translate(0 {k * 288})"><circle r="16" fill="var(--accent)" /><circle r="10.5" fill="var(--dial)" /><path d="M-6 -4A7.5 7.5 0 0 1 3 -7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" /></g><g fill="none" stroke="var(--accent)" stroke-width="2"><circle cx="22" cy={k * 288 - 22} r="5" /><circle cx="30" cy={k * 288 - 40} r="3.5" /><circle cx="24" cy={k * 288 - 55} r="2.4" /></g></svg>
    <div><p class="di-num">{f.big}</p><p class="di-ttl">{f.unit === 'ngày' ? `ngày ${f.label}` : f.label}</p><p class="di-txt di-dim">{cap(f.note)}</p></div></div>
{:else}
  <!-- The date wheel under its lens: yesterday and tomorrow stay small beside it. -->
  <div class="di dt"><div class="win"><span class="di-num" aria-hidden="true">{back}</span><span class="di-num" aria-hidden="true">{on}</span><div class="cy"><span class="di-num">{now.getDate()}</span></div></div><p class="di-ttl">{WEEKDAYS[now.getDay()]}</p><p class="di-txt di-dim">Tháng {now.getMonth() + 1}, {now.getFullYear()}</p></div>
{/if}
<style>
  .m { writing-mode: horizontal-tb; width: max-content; text-align: start; } .m .di-ttl { font-size: calc(48px * var(--d)); margin-bottom: calc(12px * var(--d)); } .grid { display: grid; grid-template-columns: repeat(7, calc(52px * var(--t))); row-gap: calc(5px * var(--t)); text-align: center; }
  .c { position: relative; display: grid; place-items: center; height: calc(50px * var(--t)); } .c > * { grid-area: 1 / 1; } .c i { width: calc(42px * var(--t)); height: calc(42px * var(--t)); border-radius: 50%; box-shadow: inset 0 0 0 1.6px color-mix(in srgb, var(--accent) 75%, var(--ink)), inset calc(-4px * var(--t)) calc(-4px * var(--t)) calc(7px * var(--t)) color-mix(in srgb, var(--accent) 40%, #0000); }
  .c b { font-weight: 600; position: relative; } .past { color: var(--muted); } .past i { width: calc(7px * var(--t)); height: calc(7px * var(--t)); align-self: end; box-shadow: inset 0 0 0 1.5px var(--muted); } .today b { font-size: calc(27px * var(--t)); font-weight: 750; } .lens { display: grid; }
  .lu { display: grid; justify-items: start; text-align: start; writing-mode: horizontal-tb; } .lu svg { width: calc(420px * var(--d)); height: calc(190px * var(--d)); } .big { font-size: calc(76px * var(--d)); margin-top: calc(12px * var(--d)); }
  .cd { display: flex; align-items: center; gap: calc(26px * var(--d)); text-align: start; } .cd svg { width: calc(104px * var(--d)); height: calc(324px * var(--d)); } .cd .di-num { font-size: calc(176px * var(--d)); margin-inline-start: -.03em; } .cd .di-ttl { font-size: calc(29px * var(--t)); margin-block: calc(24px * var(--d)) 4px; max-inline-size: 11em; }
  .dt { display: grid; justify-items: center; writing-mode: horizontal-tb; width: max-content; }
  .win { position: relative; display: flex; align-items: center; justify-content: space-between; box-sizing: border-box; width: calc(470px * var(--d)); height: calc(120px * var(--d)); margin-block: calc(54px * var(--d)); padding-inline: calc(22px * var(--d)); border-radius: calc(12px * var(--d)); color: #182226; background: linear-gradient(90deg, #7f8a8d, #eef1ee 24% 76%, #7f8a8d); box-shadow: 0 0 0 calc(7px * var(--d)) #b7c0c3, 0 0 0 calc(8.5px * var(--d)) #5d686c, inset 0 calc(7px * var(--d)) calc(9px * var(--d)) #0007, 0 calc(20px * var(--d)) calc(22px * var(--d)) #0006; }
  .win > .di-num { font-size: calc(56px * var(--d)); opacity: .8; }
  .cy { position: absolute; left: 50%; top: 50%; width: calc(246px * var(--d)); height: calc(224px * var(--d)); transform: translate(-50%, -50%); display: grid; place-items: center; border-radius: calc(50px * var(--d)); background: radial-gradient(90% 70% at 28% 8%, #fff, #fff0 50%), radial-gradient(circle, #fbfcfa 45%, #d5dedd 82%, #9fb0b1); box-shadow: inset 0 0 0 calc(2px * var(--d)) #fffc, inset calc(-8px * var(--d)) calc(-10px * var(--d)) calc(18px * var(--d)) #38505544, 0 calc(12px * var(--d)) calc(18px * var(--d)) #0007; } .cy .di-num { font-size: calc(188px * var(--d)); }
  .dt .di-ttl { font-size: calc(44px * var(--d)); margin-top: calc(14px * var(--d)); }
</style>
