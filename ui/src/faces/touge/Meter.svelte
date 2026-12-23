<script lang="ts">
  import { cap, dayOfYear, daysInYear, feed, minute } from '../../lib/data.svelte'
  import { facts, figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Gauge from './Gauge.svelte'
  import Lcd from './Lcd.svelte'
  import Odo from './Odo.svelte'
  let { w, edit, set }: FaceProps = $props()
  const rows = $derived(facts(w)), f = $derived(figure(w)), now = $derived(minute())
</script>
{#if w.kind === 'system' || w.kind === 'network'}
  <div class="tg row">
    {#each rows as r, i}<Gauge at={r.frac} size={i ? 196 : 244} red={w.kind === 'network' ? 1 : .8}><p class={['tg-num', i ? 'v' : 'V']}>{r.value}</p><p class="tg-txt u">{r.unit}</p><p class="tg-txt l">{r.label}</p></Gauge>{/each}
    {#if !feed.stats}<p class="tg-txt tg-dim" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}
  </div>
{:else if w.kind === 'battery'}
  <div class="tg row"><Gauge at={f.frac} size={244} red={1} ends={['E', 'F']}><p class="tg-num V">{f.big}</p><p class="tg-txt u">{f.unit}</p></Gauge><p class="tg-txt">{cap(f.label)}<br /><span class="tg-dim">{f.note}</span></p></div>
{:else if w.kind === 'disks'}
  <div class="tg bars">{#each rows as r}<div><p class="tg-txt"><span>{r.label}</span><span class="tg-dim">{r.note}</span></p><Lcd at={r.frac} /><p class="tg-ttl">{r.value} <span class="tg-txt">{r.unit}</span></p></div>{/each}</div>
{:else if w.kind === 'pomodoro'}
  <div class="tg lap"><p class="tg-num">{f.big}</p><Lcd at={f.frac} width={430} red={.9} /><p class="tg-txt">{f.label}<span class="tg-dim">, {f.note}</span></p>{#if edit}<button data-live class="tg-txt tg-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Dừng đồng hồ' : 'Bấm giờ'}</button>{/if}</div>
{:else}
  <div class="tg count"><Odo value={w.kind === 'year' ? String(dayOfYear(now)).padStart(3, '0') : f.big.padStart(3, '0')} size={150} red={1} />
    <p class="tg-txt">{#if w.kind === 'year'}ngày của năm {now.getFullYear()}<br /><span class="tg-dim">trên quãng đường {daysInYear(now.getFullYear())} ngày</span>{:else}{f.unit === 'ngày' ? `ngày ${f.label}` : f.label}<br /><span class="tg-dim">{f.note}</span>{/if}</p></div>
{/if}
<style>
  .row { display: flex; align-items: flex-end; gap: calc(18px * var(--d)); }
  .row > .tg-txt { align-self: center; }
  .V { font-size: calc(82px * var(--d)); } .v { font-size: calc(58px * var(--d)); }
  .u { font-size: calc(19px * var(--t)); line-height: 1; margin-top: calc(12px * var(--d)); color: var(--muted); }
  .l { position: absolute; bottom: calc(4px * var(--d)); font-size: calc(21px * var(--t)); }
  .bars { display: grid; gap: calc(16px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .bars > div { width: calc(405px * var(--d)); }
  .bars p:first-child { display: flex; justify-content: space-between; margin-bottom: 6px; }
  .bars .tg-ttl { font-size: calc(44px * var(--d)); padding-left: .1em; }
  .lap { display: grid; justify-items: start; gap: calc(14px * var(--d)); writing-mode: horizontal-tb; }
  .lap .tg-num { font-size: calc(170px * var(--d)); margin-left: .08em; }
  .lap .tg-txt { font-size: calc(25px * var(--t)); }
  button { background: none; border: 0; padding: 0; cursor: pointer; }
  .count { display: flex; align-items: flex-end; gap: calc(22px * var(--d)); }
  .count .tg-txt { font-size: calc(25px * var(--t)); max-inline-size: 13em; }
</style>
