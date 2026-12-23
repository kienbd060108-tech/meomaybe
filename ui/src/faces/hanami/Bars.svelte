<script lang="ts">
  import { feed } from '../../lib/data.svelte'
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Brush from './Brush.svelte'
  let { w }: FaceProps = $props()
  const rows = $derived(facts(w))
  const SIGN: Record<string, string[]> = { system: ['力', '記', '光'], network: ['下', '上'], disks: ['記', '録'], battery: ['電'] }
</script>
<div class="bars">
  {#each rows as r, i}<div class="r"><span class="ha-kj" aria-hidden="true">{SIGN[w.kind]?.[i] ?? ''}</span>
    <div><p class="ha-ttl"><span>{r.label}</span><span class={r.frac == null ? '' : 'ha-num'}>{r.value}<small class="ha-txt">{r.unit}</small></span></p>
      {#if r.frac != null}<div class="b"><Brush seed={3 + i * 5} at={r.frac} over={[0, 0]} run={1} color={i === 1 ? 'var(--accent2)' : 'var(--accent)'} /></div>{/if}{#if r.note}<p class="ha-txt ha-dim">{r.note}</p>{/if}</div></div>{/each}
  {#if !feed.stats}<p class="ha-txt ha-dim" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}
</div>
<style>
  .bars { display: grid; gap: calc(16px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .r { display: flex; align-items: flex-start; gap: calc(16px * var(--d)); }
  .r > .ha-kj { font-size: calc(58px * var(--d)); line-height: 1; }
  .r > div { width: calc(330px * var(--d)); }
  .r .ha-ttl { display: flex; justify-content: space-between; align-items: baseline; gap: 1em; font-size: calc(26px * var(--d)); }
  .ha-num { font-size: calc(36px * var(--d)); letter-spacing: -.02em; }
  small { letter-spacing: 0; margin-left: .3em; }
  .b { position: relative; isolation: isolate; height: calc(20px * var(--d)); margin-top: calc(6px * var(--d)); }
</style>
