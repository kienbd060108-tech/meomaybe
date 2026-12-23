<script lang="ts">
  import { lunar, minute, sayDate, two, WEEKDAYS } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  import Cell from './Cell.svelte'
  import Flaps from './Flaps.svelte'
  import House from './House.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(two(now.getHours())), m = $derived(two(now.getMinutes())), l = $derived(lunar(now))
</script>
{#if w.cut === 1}
  <House><div class="hall">
    <div class="top"><Flaps text="{h}:{m}" size={150} digit /></div>
    <span class="fl-txt">Hôm nay</span><Flaps text="{WEEKDAYS[now.getDay()]} {two(now.getDate())}.{two(now.getMonth() + 1)}" size={34} cols={18} fill />
    <span class="fl-txt">Âm lịch</span><Flaps text={l ? `${two(l.day)}.${two(l.month)} ${l.yearName}` : '…'} size={34} cols={18} fill />
  </div></House>
{:else if w.cut === 2}
  <!-- A table flip clock of the seventies: moulded shell, two number wheels, a day wheel, a setting knob on the side. -->
  <div class="fl desk">
    <b class="knob"></b><div class="shell"><div class="face"><span class="two"><Cell ch={h} /></span><div class="mid"><Flaps text={WEEKDAYS[now.getDay()]} size={24} /><span class="day"><Cell ch={String(now.getDate())} wait={120} /></span></div><span class="two"><Cell ch={m} wait={60} /></span></div></div><i></i><i></i>
  </div>
{:else}
  <div class="fl big"><Flaps text="{h}:{m}" size={286} digit /><p class="fl-txt">{sayDate(now)}</p></div>
{/if}
<style>
  .big { display: grid; justify-items: var(--al); gap: calc(26px * var(--d)); --colon: var(--ink); }
  .big .fl-txt { font-size: calc(30px * var(--t)); }
  .hall { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(12px * var(--d)) calc(20px * var(--d)); }
  .top { grid-column: 1 / -1; margin-bottom: calc(10px * var(--d)); }
  .desk { position: relative; width: max-content; writing-mode: horizontal-tb; padding: 0 calc(20px * var(--d)) calc(12px * var(--d)) 0; filter: drop-shadow(0 calc(20px * var(--d)) calc(16px * var(--d)) #0009); }
  .shell { position: relative; padding: calc(26px * var(--d)) calc(30px * var(--d)) calc(30px * var(--d)); border-radius: calc(46px * var(--d)) / calc(60px * var(--d)); --s: color-mix(in oklab, var(--accent) 86%, #6b5a48);
    background: radial-gradient(120% 60% at 30% 0, #fff7, #fff0 60%), linear-gradient(color-mix(in oklab, var(--s) 88%, #fff), var(--s) 30% 70%, color-mix(in oklab, var(--s) 62%, #000)); box-shadow: inset 0 calc(-5px * var(--d)) calc(9px * var(--d)) #0005, inset 0 calc(2px * var(--d)) calc(1px * var(--d)) #fff8; }
  .face { display: flex; align-items: center; gap: calc(18px * var(--d)); padding: calc(24px * var(--d)) calc(28px * var(--d)); border-radius: calc(20px * var(--d)) / calc(26px * var(--d)); background: linear-gradient(115deg, #ffffff17 0 24%, #fff0 24.4%), #0b0c0d; box-shadow: inset 0 calc(8px * var(--d)) calc(14px * var(--d)) #000, 0 0 0 calc(3px * var(--d)) #0006, 0 calc(4px * var(--d)) 0 calc(2px * var(--d)) #fff3; }
  .two { font-size: calc(186px * var(--d)); --cw: 1.16em; --ch: 1.08em; --drop: 0; }
  .mid { display: grid; justify-items: center; gap: calc(16px * var(--d)); }
  .day { font-size: calc(76px * var(--d)); --cw: 1.2em; --ch: 1.1em; --drop: 0; }
  .knob { position: absolute; right: 0; top: 44%; width: calc(26px * var(--d)); height: calc(54px * var(--d)); border-radius: 0 calc(7px * var(--d)) calc(7px * var(--d)) 0; background: repeating-linear-gradient(#17181a 0 calc(3px * var(--d)), #4a4c52 calc(3px * var(--d)) calc(5px * var(--d))); }
  .desk > i { position: absolute; bottom: 0; left: 15%; width: calc(70px * var(--d)); height: calc(16px * var(--d)); background: #141518; border-radius: 0 0 calc(8px * var(--d)) calc(8px * var(--d)); z-index: -1; }
  .desk > i:last-child { left: auto; right: 17%; }
</style>
