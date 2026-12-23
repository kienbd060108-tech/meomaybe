<script lang="ts">
  import { cap, lunar, minute, monthGrid, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { figure } from '../kit/facts'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Piece from './Piece.svelte'
  import { disc, path, tone } from './scissors'
  import Sheet from './Sheet.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id(), stack = $derived(w.orient === 'vertical')
  const now = $derived(minute()), l = $derived(lunar(now)), f = $derived(figure(w)), k = $derived(f.frac ?? 0)
  const DOTS = tone(-104, -104, 208, 208, 10, 5, (u, v) => Math.max(0, (u + v) / 2 - .35) * 1.5)
  // The part of the year that is gone, as straight snips round a wheel.
  const pie = $derived(path([[0, 0], ...Array.from({ length: 25 }, (_, i) => polar(0, 0, 96, k * 360 * i / 24))]))
</script>
{#if w.kind === 'month'}
  <Sheet tape={[22, 78]} seed={3}><div class="m"><Cut text="Tháng {now.getMonth() + 1}" size={40} papers={['a', 'k']} /><div class="grid">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class="pc-txt h">{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<div class={{ past: c.date < now && !c.today, today: c.today, sun: c.date.getDay() === 0 }}>{#if c.inside}{#if c.today}<svg class="pc-svg" viewBox="-30 -30 60 60" aria-hidden="true"><Piece d={path(disc(29, 8, 4))} paper="a" /></svg>{/if}<b class="pc-num">{c.date.getDate()}</b><small class="pc-num">{lunar(c.date)?.day ?? ''}</small>{/if}</div>{/each}</div></div></Sheet>
{:else if w.kind === 'lunar'}
  <div class="pc pair"><svg class="pc-svg mo" viewBox="-112 -112 224 224" aria-hidden="true"><Piece d={path(disc(106, 12, 2))} paper="b" /><Piece d={path(disc(92, 26, 5))} paper="k" /><clipPath id="m{id}"><path d={moon(phase(l) ?? 0, 88)} /></clipPath><g clip-path="url(#m{id})"><path d={path(disc(88, 26, 5))} fill="var(--w)" /><path d={DOTS} fill="var(--k)" opacity=".3" /></g></svg>
    <div class="col"><Cut text={l ? cap(l.text.replace(/ tháng.*/, '')) : '…'} size={76} papers={['w', 'a']} {stack} /><p class="pc-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="pc-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</span></p></div></div>
{:else if w.kind === 'year'}
  <div class="pc pair"><svg class="pc-svg mo" viewBox="-112 -112 224 224" aria-hidden="true"><Piece d={path(disc(106, 24, 6))} paper="w" /><Piece d={pie} paper="a" dots={DOTS} /></svg><div class="col"><Cut text="{f.big}%" size={112} by="letter" papers={['k', 'w', 'b']} seed={2} /><p class="pc-txt">{cap(f.label)}<br /><span class="pc-dim">{cap(f.note)}</span></p></div></div>
{:else if w.kind === 'countdown'}
  <div class="pc col"><Cut text={f.big} size={230} by="letter" papers={['a', 'k', 'w']} seed={2} ghost /><Cut text={f.unit === 'ngày' ? `ngày ${f.label}` : f.label} size={36} by="line" wide={13} papers={['w']} margin={15} {stack} /><p class="pc-txt pc-dim nt">{cap(f.note)}</p></div>
{:else}
  <div class="pc col dt"><Cut text={WEEKDAYS[now.getDay()]} size={60} papers={['k', 'w']} seed={4} /><Cut text={String(now.getDate())} size={300} by="letter" papers={['w', 'a']} seed={5} ghost margin={9} /><Cut text="tháng {now.getMonth() + 1}" size={60} papers={['b', 'k']} seed={2} /></div>
{/if}
<style>
  .m { display: grid; gap: calc(10px * var(--d)); } .grid { display: grid; grid-template-columns: repeat(7, calc(54px * var(--t))); row-gap: calc(2px * var(--t)); justify-items: center; }
  .h { font-size: calc(17px * var(--t)); color: #57534b; } .grid div { position: relative; isolation: isolate; display: grid; justify-items: center; align-content: center; height: calc(54px * var(--t)); width: 100%; } .grid b { font-weight: 400; font-size: calc(27px * var(--t)); line-height: 1; } .grid small { font-size: calc(16px * var(--t)); line-height: 1.2; color: #57534b; }
  .past b { color: #716c62; } .sun b { color: color-mix(in oklab, var(--accent) 65%, #6d1212); } .today b, .today small { color: var(--ground); } .grid svg { position: absolute; z-index: -1; left: 50%; top: 50%; width: calc(58px * var(--t)); height: calc(58px * var(--t)); translate: -50% -50%; }
  .pair { display: flex; align-items: center; gap: calc(24px * var(--d)); text-align: start; } .mo { width: calc(230px * var(--d)); height: calc(230px * var(--d)); } .col { display: grid; justify-items: start; gap: calc(4px * var(--d)); } .pair .pc-txt { margin-inline-start: .4em; }
  .nt { margin: calc(4px * var(--d)) .5em 0; } .dt { justify-items: center; writing-mode: horizontal-tb; width: max-content; }
</style>
