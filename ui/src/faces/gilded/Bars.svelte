<script lang="ts">
  import { feed } from '../../lib/data.svelte'
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Gauge from './Gauge.svelte'
  let { w }: FaceProps = $props()
  const rows = $derived(facts(w))
  // Health, mana, stamina: colour here is the name of the bar, not decoration.
  const HUE = ['#a3242a', '#2f5d94', '#4d7a3a']
</script>
<div class="gi bars">
  {#each rows as r, i}
    <div style:--i={w.kind === 'system' ? i : 0}>
      <p class="gi-caps"><span>{r.label}</span><span>{r.value}<small class="gi-dim"> {r.unit}</small></span></p>
      <Gauge value={r.frac} width={330 - (w.kind === 'system' ? i * 44 : 0)} hue={w.kind === 'network' ? 'var(--g3)' : HUE[i % 3]} />
      {#if r.note}<p class="gi-body gi-dim">{r.note}</p>{/if}
    </div>
  {/each}
  {#if !feed.stats}<p class="gi-body gi-it gi-dim" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}
</div>
<style>
  .bars { display: grid; gap: calc(8px * var(--d)); text-align: start; writing-mode: horizontal-tb; }
  .bars > div { width: calc(402px * var(--d)); }
  .bars p { padding-inline: calc(40px * var(--d)) 0; margin-inline-end: calc((36px + var(--i) * 44px) * var(--d)); }
  .gi-caps { display: flex; justify-content: space-between; margin-bottom: calc(-7px * var(--d)); }
  .bars .gi-body { margin-top: calc(-6px * var(--d)); font-size: calc(19px * var(--t)); }
  small { font-size: .74em; margin-inline-start: .3em; }
</style>
