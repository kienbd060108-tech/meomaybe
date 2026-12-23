<script lang="ts">
  import { cap, lunar, minute, monthGrid, MONTHS, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { crest, dagger, divider, sunburst, wax } from './orn'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), l = $derived(lunar(now))
  const month = $derived(`Tháng ${MONTHS[now.getMonth()].toLowerCase()}`)
  const rays = Array.from({ length: 48 }, (_, i) => dagger(i * 7.5, 66, i % 4 === 0 ? 96 : i % 2 ? 76 : 84, 1.6)).join('')
  const hatch = Array.from({ length: 26 }, (_, i) => `M-60 ${-60 + i * 5}L60 ${-78 + i * 5}`).join('')
</script>
{#if w.kind === 'month'}
  <div class="gi month">
    <Gold box="-220 -96 440 116" w={330} h={87}>{#snippet children(metal)}<Metal d={crest()} fill={metal} />{/snippet}</Gold>
    <p class="gi-goth">{month}</p>
    <div class="grid gi-body">
      {#each [1, 2, 3, 4, 5, 6, 0] as d}<span class={['gi-gold', { sun: d === 0 }]}>{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}
        <span class={{ sun: c.date.getDay() === 0, past: c.date < now && !c.today, today: c.today }}>
          {#if c.today}<svg viewBox="-30 -30 60 60" aria-hidden="true"><path d={wax(26, 9)} fill="var(--blood)" /></svg>{/if}
          {#if c.inside}<b>{c.date.getDate()}</b><small>{lunar(c.date)?.day ?? ''}</small>{/if}
        </span>
      {/each}
    </div>
  </div>
{:else if w.kind === 'lunar'}
  <div class="gi pair">
    <Gold box="-100 -100 200 200" w={200} h={200}>{#snippet children(metal)}
      <Metal d={rays} fill={metal} />
      <clipPath id="m{id}"><circle r="56" /></clipPath><circle r="60" fill="none" stroke={metal} stroke-width="1.6" />
      <g clip-path="url(#m{id})"><path d={hatch} stroke={metal} stroke-width=".7" opacity=".65" /><path d={moon(phase(l) ?? 0, 56)} fill="var(--ink)" />
        <path d="M-22 -30c12-9 26-4 27 5 1 9-9 10-9 18 0 9 7 13 0 20-9 8-24 2-27-11-3-13-2-25 9-32zM14 -18c9-5 20 1 21 9s-9 10-16 6-13-12-5-15zM12 18c9-3 16 5 12 13s-17 8-19 0 0-11 7-13z" fill="var(--ground)" opacity=".2" /></g>
    {/snippet}</Gold>
    <div><p class="gi-goth big">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="gi-caps">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}</p><p class="gi-body gi-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</p></div>
  </div>
{:else if w.cut === 1}
  <div class="gi line">
    <p class="gi-caps">{WEEKDAYS[now.getDay()]}, {now.getDate()} {month.toLowerCase()}</p>
    <Gold box="-300 -22 600 44" w={440} h={32}>{#snippet children(metal)}<Metal d={divider(292)} fill={metal} />{/snippet}</Gold>
    <p class="gi-body gi-it">{l ? `Âm lịch ${l.text}` : `Năm ${now.getFullYear()}`}</p>
  </div>
{:else}
  <div class="gi pair">
    <div class="wax">
      <svg viewBox="-80 -80 160 160" aria-hidden="true">
        <defs><radialGradient id="w{id}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#d0474a" /><stop offset=".45" stop-color="#9c2026" /><stop offset="1" stop-color="#4b0b10" /></radialGradient></defs>
        <path d={wax(74)} fill="url(#w{id})" /><circle r="56" fill="none" stroke="#3b070b" stroke-width="3" opacity=".6" /><circle r="56" cy="-1.4" fill="none" stroke="#e8797a" stroke-width="1" opacity=".55" />
        {#each { length: 24 } as _, i}<path d={dagger(i * 15, 58, 67, 1.8)} fill="#3b070b" opacity=".55" />{/each}
        <path d={wax(74)} fill="none" stroke="#ef8f8c" stroke-width="1.2" opacity=".35" transform="translate(-1 -1.4)" />
      </svg>
      <span class="gi-goth">{now.getDate()}</span>
    </div>
    <div><p class="gi-goth big">{WEEKDAYS[now.getDay()]}</p><p class="gi-caps">{month}, {now.getFullYear()}</p><p class="gi-body gi-dim">{l ? `Âm lịch ${l.text}` : ''}</p></div>
  </div>
{/if}
<style>
  .pair { display: flex; align-items: center; gap: calc(26px * var(--d)); }
  .big { font-size: calc(76px * var(--d)); line-height: 1.08; }
  .wax { position: relative; width: calc(168px * var(--d)); height: calc(168px * var(--d)); flex: none; writing-mode: horizontal-tb; filter: drop-shadow(0 8px 14px #000a); }
  .wax svg { position: absolute; inset: 0; }
  .wax span { position: absolute; inset: 0; display: grid; place-items: center; font-size: calc(86px * var(--d)); font-weight: 600; color: #f6dcc9; text-shadow: 0 2px 0 #3b070b, 0 -1px 0 #ffb8ae66; padding-bottom: .1em; }
  .month { display: grid; justify-items: center; text-align: center; writing-mode: horizontal-tb; }
  .month .gi-goth { font-size: calc(70px * var(--d)); line-height: 1.1; margin-top: calc(-4px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(52px * var(--t))); margin-top: calc(10px * var(--d)); }
  .grid span { position: relative; display: grid; align-content: center; justify-items: center; min-height: calc(46px * var(--t)); line-height: 1; isolation: isolate; }
  .grid small { font-size: calc(14px * var(--t)); color: var(--muted); }
  .grid b { font-weight: 640; font-variant-numeric: lining-nums; }
  .past { color: var(--muted); }
  .sun, .sun.gi-gold { color: #e0686a; }
  .today, .today small { color: #fbe9d8; }
  .today svg { position: absolute; inset: calc(-3px * var(--t)) 0; z-index: -1; width: 100%; height: calc(100% + 6px * var(--t)); }
  .line { display: grid; justify-items: center; text-align: center; gap: calc(6px * var(--d)); }
  .line .gi-caps { font-size: calc(38px * var(--d)); }
</style>
