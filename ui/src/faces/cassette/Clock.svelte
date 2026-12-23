<script lang="ts">
  import { minute, sayDate, two, WEEKDAYS } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import Tape from './Tape.svelte'
  import Vu from './Vu.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes())
</script>
{#if w.cut === 1}
  <div class="ca rack"><div class="pair"><Vu at={(h + m / 60) / 24} marks={[0, 4, 8, 12, 16, 20, 24]} name="giờ" size={360} red={.75} /><Vu at={m / 60} marks={[0, 10, 20, 30, 40, 50, 60]} name="phút" size={360} red={1} /></div>
    <div class="foot"><p class="ca-slab">{two(h)}:{two(m)}</p><p class="ca-txt">{sayDate(now)}</p></div></div>
{:else if w.cut === 2}
  <div class="ca strip"><p class="ca-hand">{two(h)}:{two(m)}</p><p class="ca-hand sm">{sayDate(now)}</p></div>
{:else}
  <Tape at={(h * 60 + m) / 1440} size={720}><div class="lab"><p class="ca-hand">{two(h)}:{two(m)}</p><p class="ca-hand sm">{WEEKDAYS[now.getDay()]}<br />{now.getDate()} tháng {now.getMonth() + 1}</p></div></Tape>
{/if}
<style>
  .lab { display: flex; align-items: center; justify-content: space-between; }
  .lab .ca-hand { font-size: calc(120px * var(--d)); line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: -.03em; text-box: trim-both cap alphabetic; }
  .lab .sm { font-size: calc(26px * var(--d)); white-space: nowrap; line-height: 1.24; letter-spacing: 0; text-box: normal; }
  .rack, .pair { display: grid; gap: calc(14px * var(--d)); writing-mode: horizontal-tb; }
  .pair { display: flex; }
  .foot { display: flex; align-items: baseline; gap: calc(20px * var(--d)); }
  .foot .ca-slab { font-size: calc(68px * var(--d)); line-height: 1; } .foot .ca-txt { font-size: calc(26px * var(--t)); }
  /* Two lengths of masking tape with marker on them. */
  .strip { display: grid; justify-items: start; writing-mode: horizontal-tb; width: max-content; filter: drop-shadow(0 calc(8px * var(--d)) calc(8px * var(--d)) #0006); }
  .strip p { color: #2b2420; background: linear-gradient(94deg, #fff3, #fff0 30% 70%, #0000000d), #ead9ae; padding: .3em .34em .26em; clip-path: polygon(0 4%, .8% 16%, 0 30%, 1% 44%, .2% 58%, 1% 73%, 0 88%, .8% 100%, 99.2% 97%, 100% 82%, 99% 66%, 99.8% 50%, 99% 34%, 100% 18%, 99.2% 0); }
  .strip p:first-child { font-size: calc(216px * var(--d)); line-height: .8; letter-spacing: -.03em; text-box: trim-both cap alphabetic; font-weight: 780; }
  .strip .sm { font-size: calc(36px * var(--d)); margin: calc(-8px * var(--d)) 0 0 calc(34px * var(--d)); padding: .2em .8em; background: color-mix(in oklab, var(--accent) 50%, #f7ecd0); transform: rotate(.8deg); position: relative; }
</style>
