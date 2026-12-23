<script lang="ts">
  import { cap, lunar, minute, monthGrid, phase, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/data.svelte'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  import { blot, DAYS, enso, kanji, leaf, pull } from './ink'
  import Seal from './Seal.svelte'
  import Stroke from './Stroke.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), l = $derived(lunar(now))
  // Pampas grass: stalks from one root, heavy plumes that all bow the same way.
  const REED = [[-96, 0, 118], [-70, 26, 150], [-52, 10, 96], [-30, 40, 128]].map(([x, lean, tall], i) => { const at = (t: number): [number, number] => [x + lean * t * t * 1.3, 128 - tall * t]; const tip = at(1); let d = pull(at, 3, i + 2, { hairs: 3, dry: .1, steps: 10 }); for (let k = 0; k < 13; k++) { const [p, q] = at(.66 + k * .028); d += leaf(+p.toFixed(1), +q.toFixed(1), 62 + k * 1.5, 34 - k * 1.3, .07) + leaf(+p.toFixed(1), +q.toFixed(1), 20 + k * 3, 22 - k, .07) } return d + leaf(tip[0], tip[1], 66, 22, .1) }).join('')
</script>
{#if w.kind === 'month'}
  <div class="wa m"><p class="wa-kj" aria-hidden="true">{kanji(now.getMonth() + 1)}月</p><div><p class="wa-ttl">Tháng {now.getMonth() + 1}</p><div class="grid">{#each [1, 2, 3, 4, 5, 6, 0] as d}<span class={['wa-txt', d ? 'wa-dim' : 'wa-hot']}>{WEEKDAYS_SHORT[d]}</span>{/each}
      {#each monthGrid(now).flat() as c}<div class={{ past: c.date < now && !c.today, sun: c.date.getDay() === 0 }}>{#if c.inside}{#if c.today}<svg class="wa-svg" viewBox="-40 -40 80 80" aria-hidden="true"><path d={enso(31, 8, 210, 335, 6)} fill="var(--accent)" /></svg>{/if}<b class="wa-txt">{c.date.getDate()}</b><small class="wa-txt">{lunar(c.date)?.day ?? ''}</small>{/if}</div>{/each}</div></div></div>
{:else if w.kind === 'lunar'}
  <div class="wa lu"><svg class="wa-svg" viewBox="-130 -110 250 240" aria-hidden="true"><path d={blot(88, 4)} fill="var(--ink)" opacity=".13" /><path d={moon(phase(l) ?? 0, 78)} fill="var(--accent)" /><path d={REED} fill="var(--ink)" /></svg>
    <div><p class="wa-ttl">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="wa-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="wa-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</span></p></div></div>
{:else}
  <div class="wa dt"><div class="r"><p class="wa-num">{now.getDate()}</p><p class="wa-kj" aria-hidden="true">{DAYS[now.getDay()]}曜日</p></div><Stroke width={390} thick={20} seed={8} faint={false} /><div class="f"><p class="wa-ttl">{WEEKDAYS[now.getDay()]}, tháng {now.getMonth() + 1}</p><Seal text={kanji(now.getMonth() + 1) + '月'} size={kanji(now.getMonth() + 1).length > 1 ? 58 : 36} seed={3} /></div></div>
{/if}
<style>
  .m { display: flex; gap: calc(24px * var(--d)); writing-mode: horizontal-tb; width: max-content; text-align: start; } .m > .wa-kj { font-size: calc(84px * var(--d)); } .m .wa-ttl { font-size: calc(46px * var(--d)); line-height: 1.2; margin-bottom: calc(8px * var(--d)); }
  .grid { display: grid; grid-template-columns: repeat(7, calc(54px * var(--t))); text-align: center; row-gap: calc(2px * var(--t)); } .grid > span { font-size: calc(20px * var(--t)); } .grid > div { position: relative; isolation: isolate; display: grid; align-content: center; height: calc(54px * var(--t)); } .grid b { font-size: calc(28px * var(--t)); line-height: .95; } .grid small { font-size: calc(16px * var(--t)); line-height: 1.05; color: var(--muted); } .past { color: var(--muted); } .sun { color: var(--accent); } .grid svg { position: absolute; z-index: -1; left: 50%; top: 50%; translate: -50% -50%; width: calc(68px * var(--t)); height: calc(68px * var(--t)); }
  .lu { display: flex; align-items: center; gap: calc(24px * var(--d)); text-align: start; } .lu svg { width: calc(270px * var(--d)); height: calc(259px * var(--d)); } .lu .wa-ttl { font-size: calc(80px * var(--d)); line-height: 1.4; }
  .dt { writing-mode: horizontal-tb; width: max-content; text-align: start; } .r { display: flex; align-items: flex-end; justify-content: space-between; } .r .wa-num { font-size: calc(290px * var(--d)); } .r .wa-kj { font-size: calc(56px * var(--d)); } .dt > :global(svg) { margin: calc(16px * var(--d)) 0 calc(4px * var(--d)); } .f { display: flex; align-items: center; justify-content: space-between; } .f .wa-ttl { font-size: calc(40px * var(--d)); }
</style>
