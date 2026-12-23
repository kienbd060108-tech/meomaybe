<script lang="ts">
  import { minute, two, WEEKDAYS } from '../../lib/data.svelte'
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { digits } from './dots'
  import Field from './Field.svelte'
  import Px from './Px.svelte'
  import Ring from './Ring.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes())
  const day = $derived(`${WEEKDAYS[now.getDay()]} ${now.getDate()} tháng ${now.getMonth() + 1}`)
</script>
{#if w.kind === 'worldclock'}
  <div class="zones">
    {#each facts(w) as z}
      {const [zh, zm] = $derived(z.value.split(':').map(Number))}
      <div><Ring size={128} rings={[{ n: 60, r: 47, dot: .85, lit: i => i <= zm }, { n: 12, r: 36, dot: 2.3, lit: () => false, hot: zh % 12, hotSize: 4.2 }]}><span class="dm z">{z.value}</span></Ring>
        <p class="dm dm-s">{z.label}<br /><span class="dm-dim">{z.note}</span></p></div>
    {/each}
  </div>
{:else if w.cut === 1}
  <Ring size={400} rings={[{ n: 60, r: 48, dot: .95, lit: i => i < m, hot: m, hotSize: 1.9 }, { n: 12, r: 40, dot: 1.9, lit: i => i <= h % 12 && i > 0 || h % 12 === 0 }]}>
    <Px rows={digits(`${two(h)}:${two(m)}`)} pitch={8.6} unlit={false} />
    <p class="dm dm-s" style="margin-top:calc(16px * var(--d))">{day}</p>
  </Ring>
{:else if w.cut === 2}
  <div class="stack">
    <Field n={24} cols={1} lit={h} hot={h} pitch={17.5} r={.3} />
    <div><Px rows={digits(two(h))} pitch={28} /><Px rows={digits(two(m))} pitch={28} /></div>
    <p class="dm dm-s">{day}</p>
  </div>
{:else}
  <div class={['row', { vertical: w.orient === 'vertical' }]}>
    {#if w.orient === 'vertical'}<Px rows={digits(two(h))} pitch={24} /><Px rows={digits(two(m))} pitch={24} />{:else}<Px rows={digits(`${two(h)}:${two(m)}`)} pitch={25} />{/if}
    <p class="dm dm-m">{day}</p>
  </div>
{/if}
<style>
  .row { display: flex; flex-direction: column; gap: calc(26px * var(--d)); writing-mode: horizontal-tb; }
  .stack { display: grid; grid-template-columns: auto auto; column-gap: calc(30px * var(--d)); row-gap: calc(24px * var(--d)); width: max-content; writing-mode: horizontal-tb; }
  .stack > div { display: flex; flex-direction: column; gap: calc(28px * var(--d)); }
  .stack p { grid-column: 2; }
  .zones { display: flex; gap: calc(38px * var(--d)); }
  .zones > div { display: flex; flex-direction: column; align-items: center; gap: calc(14px * var(--d)); text-align: center; }
  .z { font-size: calc(30px * var(--d)); }
</style>
