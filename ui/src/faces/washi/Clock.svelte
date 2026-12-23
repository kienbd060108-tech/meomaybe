<script lang="ts">
  import { cap, minute, sayDate, sayHour, sayMinute, sun, two, WEEKDAYS } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import { DAYS, enso, kanji, ridge } from './ink'
  import Seal from './Seal.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes()), high = $derived(w.cut === 1 ? sun(now).altitude : 0)
  const FAR = ridge([[0, 150], [60, 120], [130, 84], [170, 100], [250, 46], [300, 78], [350, 66], [430, 110], [520, 72], [600, 104], [680, 92], [760, 140]], 230, 3, 2)
  const MID = ridge([[0, 128], [70, 150], [150, 176], [240, 142], [330, 168], [420, 150], [510, 118], [560, 134], [640, 176], [760, 156]], 250, 7, 3), NEAR = ridge([[0, 196], [80, 172], [150, 204], [260, 214], [400, 206], [520, 216], [630, 190], [700, 172], [760, 188]], 270, 11, 3.4)
  // Noon stands highest, and after sunset the disc has gone behind the hills.
  const day = $derived({ x: 90 + (h + m / 60) / 24 * 580, y: 118 - Math.max(-60, high) * 1.05 })
</script>
{#if w.cut === 1}
  <div class="wa mt"><svg class="wa-svg" viewBox="0 0 760 270" aria-hidden="true"><defs>{#each [.5, .72, .95] as o, i}<linearGradient id="g{id}{i}" x2="0" y2="1"><stop offset="0" stop-color="var(--ink)" stop-opacity={o} /><stop offset=".85" stop-color="var(--ink)" stop-opacity="0" /></linearGradient>{/each}<clipPath id="c{id}"><path d="M-40 -200H800V270H-40Z{FAR}" clip-rule="evenodd" /></clipPath></defs>
      <g clip-path="url(#c{id})"><circle cx={day.x} cy={day.y} r="38" fill="var(--accent)" /></g><path d={FAR} fill="url(#g{id}0)" /><path d={MID} fill="url(#g{id}1)" /><path d={NEAR} fill="url(#g{id}2)" /></svg>
    <div><p class="wa-num">{two(h)}:{two(m)}</p><p class="wa-ttl">{WEEKDAYS[now.getDay()]}<br />{now.getDate()} tháng {now.getMonth() + 1}</p></div></div>
{:else if w.cut === 2}
  <div class="wa col"><p class="wa-kj a" aria-hidden="true">{kanji(h)}時</p><p class="wa-kj b" aria-hidden="true">{kanji(m)}分</p><div><p class="wa-ttl">{cap(sayHour(now))} {sayMinute(now)}</p><p class="wa-txt">{WEEKDAYS[now.getDay()]}, {now.getDate()} tháng {now.getMonth() + 1}</p></div><span><Seal text={DAYS[now.getDay()]} size={58} seed={4} /></span></div>
{:else}
  <!-- The ring closes with the hour. -->
  <div class="wa ring"><svg class="wa-svg" viewBox="-300 -300 600 600" aria-hidden="true"><path d={enso(238, 40, 205, 352, 5)} fill="var(--ink)" opacity=".12" /><path d={enso(238, 54, 205, 20 + m / 60 * 332, 3)} fill="var(--ink)" /></svg>
    <div><p class="wa-num">{two(h)}:{two(m)}</p><p class="wa-ttl">{sayDate(now)}</p></div><span><Seal text={DAYS[now.getDay()]} size={62} seed={2} /></span></div>
{/if}
<style>
  .ring { position: relative; width: calc(600px * var(--d)); height: calc(600px * var(--d)); writing-mode: horizontal-tb; } .ring svg:first-child { width: 100%; height: 100%; } .ring > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: calc(12px * var(--d)); } .ring .wa-num { font-size: calc(170px * var(--d)); } .ring .wa-ttl { font-size: calc(35px * var(--d)); } .ring > span { position: absolute; right: calc(66px * var(--d)); bottom: calc(40px * var(--d)); }
  .mt { position: relative; writing-mode: horizontal-tb; width: calc(760px * var(--d)); } .mt svg { width: 100%; mask-image: linear-gradient(90deg, #0000, #000 14% 86%, #0000); } .mt > div { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: calc(24px * var(--d)); padding-inline: calc(34px * var(--d)); margin-top: calc(-6px * var(--d)); } .mt .wa-num { font-size: calc(190px * var(--d)); } .mt .wa-ttl { font-size: calc(40px * var(--d)); margin-bottom: calc(5px * var(--d)); white-space: nowrap; }
  .col { display: flex; flex-direction: row-reverse; align-items: flex-start; gap: calc(16px * var(--d)); writing-mode: horizontal-tb; width: max-content; } .a { font-size: calc(132px * var(--d)); } .b { font-size: calc(76px * var(--d)); margin-top: calc(70px * var(--d)); } .col > div { writing-mode: vertical-rl; display: flex; flex-direction: column; margin-top: calc(26px * var(--d)); text-align: start; } .col .wa-ttl { font-size: calc(40px * var(--d)); } .col .wa-txt { font-size: calc(24px * var(--t)); } .col > span { align-self: flex-end; }
</style>
