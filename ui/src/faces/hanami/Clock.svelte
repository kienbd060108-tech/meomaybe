<script lang="ts">
  import { cap, dayPart, minute, sayDate, two } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import Brush from './Brush.svelte'
  import { kDay, kPart, kTime } from './ink'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(two(now.getHours())), m = $derived(two(now.getMinutes())), k = $derived(kTime(now))
</script>
{#if w.cut === 1}
  <div class="col">
    <div class="ha-kj k" aria-hidden="true"><span>{k[0]}</span><span class="ha-hot">{k[1]}</span></div>
    <div class="s"><p class="ha-num">{h}:{m}</p><p class="ha-txt">{sayDate(now)}</p></div>
  </div>
{:else if w.cut === 2}
  <div class="stroke"><div class="b"><Brush seed={4} over={[26, 54]} /><p class="ha-num">{h}:{m}</p></div>
    <p class="ha-ttl">{cap(dayPart(now))} {sayDate(now).toLowerCase()}</p><span class="ha-kj" aria-hidden="true">{kPart(now)}</span></div>
{:else}
  <div class="poster">
    <p class="ha-num a">{h}</p>
    <div class="b"><Brush seed={7} over={[30, 44]} /><p class="ha-num">{m}</p></div>
    <p class="ha-kj k" aria-hidden="true">{k[0]}{k[1]}</p>
    <p class="ha-ttl d">{sayDate(now)}</p><p class="ha-kj q ha-hot" aria-hidden="true">{kDay(now)}</p>
  </div>
{/if}
<style>
  .poster { position: relative; writing-mode: horizontal-tb; width: calc(560px * var(--d)); text-align: start; padding-bottom: calc(6px * var(--d)); }
  .poster .ha-num { font-size: calc(262px * var(--d)); }
  .poster .a { margin-left: -.03em; }
  .poster .b { position: relative; isolation: isolate; width: max-content; margin: calc(36px * var(--d)) 0 calc(48px * var(--d)) calc(122px * var(--d)); color: var(--cut, var(--ground)); }
  .poster .k { position: absolute; left: calc(452px * var(--d)); top: 0; font-size: calc(27px * var(--d)); letter-spacing: .03em; white-space: nowrap; }
  .poster .q { position: absolute; left: calc(28px * var(--d)); top: calc(246px * var(--d)); font-size: calc(46px * var(--d)); letter-spacing: .04em; }
  .poster .d { font-size: calc(34px * var(--d)); margin-left: calc(122px * var(--d)); }
  .col { display: flex; align-items: flex-end; gap: calc(20px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .col .k { font-size: calc(112px * var(--d)); display: flex; flex-direction: column; gap: calc(8px * var(--d)); }
  .col .k span + span { margin-top: .7em; }
  .col .ha-num { font-size: calc(54px * var(--d)); letter-spacing: -.02em; margin-bottom: calc(14px * var(--d)); }
  .stroke { position: relative; writing-mode: horizontal-tb; padding: calc(26px * var(--d)) calc(214px * var(--d)) 0 calc(54px * var(--d)); text-align: start; }
  .stroke .b { position: relative; isolation: isolate; width: max-content; color: var(--cut, var(--ground)); }
  .stroke .ha-num { font-size: calc(170px * var(--d)); }
  .stroke .ha-ttl { font-size: calc(34px * var(--d)); margin-top: calc(38px * var(--d)); }
  .stroke .ha-kj { position: absolute; right: 0; top: 0; font-size: calc(92px * var(--d)); }
</style>
