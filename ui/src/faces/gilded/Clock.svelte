<script lang="ts">
  import { cap, minute, sayDate, sayHour, say, two } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import type { FaceProps } from '../kit/types'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { ball, dagger, diamond, divider, guilloche, roman, sunburst, sword } from './orn'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes())
  const hourAt = $derived((h % 12) * 30 + m / 2), minAt = $derived(m * 6)
  const spears = Array.from({ length: 12 }, (_, i) => dagger(i * 30, i % 3 ? 184 : 166, 220, i % 3 ? 3.6 : 6)).join('')
  const marks = (past: boolean) => Array.from({ length: 60 }, (_, i) => i).filter(i => (i <= m) === past && i % 5).map(i => ball(...polar(0, 0, 252, i * 6), past ? 1.7 : 1.1)).join('')
  const fives = Array.from({ length: 12 }, (_, i) => { const [x, y] = polar(0, 0, 252, i * 30); return diamond(x, y, 4, 7) }).join('')
  const blade = sword(720)
</script>
{#if w.cut === 1}
  <div class="gi words">
    <p class="gi-goth">{cap(sayHour(now))}</p>
    <p class="gi-goth two">{m ? say(m) + ' phút' : 'đúng'}</p>
    <Gold box="-300 -22 600 44" w={600} h={44}>{#snippet children(metal)}<Metal d={divider(292)} fill={metal} />{/snippet}</Gold>
    <p class="gi-body">{sayDate(now)}</p>
  </div>
{:else if w.cut === 2}
  <div class="gi steel">
    <p class="gi-caps num"><span>{roman(h)}</span><span class="gi-dim">{roman(m)}</span></p>
    <!-- The blade reddens from guard to point as the hour runs out. -->
    <Gold box="-2 -34 724 68" w={724} h={68}>{#snippet children(metal)}
      <path d={blade.blade} fill="var(--ink)" opacity=".34" /><path d={blade.blade} fill="var(--blood)" style:clip-path="inset(-10px {100 - m / 60 * 100}% -10px 0)" /><path d={blade.fuller} fill="var(--ground)" opacity=".6" /><Metal d={blade.hilt} fill={metal} />
    {/snippet}</Gold>
    <p class="gi-body">{two(h)}:{two(m)}, {sayDate(now).toLowerCase()}</p>
  </div>
{:else}
  <div class="gi seal">
    <Gold box="-280 -280 560 560" w={560} h={560}>{#snippet children(metal)}
      <g fill="none" stroke={metal}><path d={guilloche(252, 17, 60)} stroke-width=".7" opacity=".5" /><circle r="272" stroke-width="1.4" /><circle r="232" stroke-width="1.4" /><circle r="227" stroke-width=".6" /><circle r="154" stroke-width=".8" opacity=".7" /></g>
      <Metal d={fives + marks(true)} fill={metal} /><path d={marks(false)} fill={metal} opacity=".55" />
      <Metal d={spears} fill="var(--g3)" />
      <Metal d={dagger(hourAt, 138, 226, 10) + ball(...polar(0, 0, 138, hourAt), 5)} fill="var(--g2)" />
      <Metal d={sunburst(...polar(0, 0, 252, minAt), 24, 16)} fill="var(--g2)" />
    {/snippet}</Gold>
    {#if !w.props.hollow}<div><p class="gi-goth">{two(h)}:{two(m)}</p><p class="gi-body">{sayDate(now)}</p></div>{/if}
  </div>
{/if}
<style>
  .words { display: grid; justify-items: var(--al); }
  .words .gi-goth { font-size: calc(158px * var(--d)); font-weight: 400; line-height: 1.02; }
  .words .two { font-size: calc(92px * var(--d)); line-height: 1.12; margin-block-end: calc(18px * var(--d)); }
  .words .gi-body { margin-block-start: calc(12px * var(--d)); }
  .steel { display: grid; justify-items: var(--al); writing-mode: horizontal-tb; }
  .num { display: flex; gap: .32em; font-size: calc(170px * var(--d)); line-height: 1; letter-spacing: -.02em; }
  .steel .gi-body { margin-top: calc(10px * var(--d)); }
  .seal { position: relative; width: calc(560px * var(--d)); writing-mode: horizontal-tb; }
  .seal > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; text-align: center; }
  .seal .gi-goth { font-size: calc(118px * var(--d)); line-height: 1; }
</style>
