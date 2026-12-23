<script lang="ts">
  import { cap } from '../../lib/data.svelte'
  import { figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const f = $derived(figure(w))
</script>
<div class={['fig', { long: f.big.length > 3, sayit: w.kind === 'compass' }]}>
  {#if w.kind === 'compass'}<p class="ed-big">{cap(f.label.replace('mặt trời ở hướng ', ''))}</p>
  {:else}<span class="ed-fig">{f.big}{#if f.unit === '%'}<sup>%</sup>{/if}</span>{/if}
  <p class="ed-txt">
    {#if w.kind === 'compass'}Mặt trời đang ở hướng ấy,<br /><span class="ed-dim">{f.note}.</span>
    {:else}{f.unit === 'ngày' ? `ngày ${f.label}` : cap(f.label)}<br /><span class="ed-dim">{f.note}</span>{/if}
    {#if w.kind === 'pomodoro' && edit}<br /><button data-live onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Tạm dừng' : 'Bắt đầu'}</button>{/if}
  </p>
</div>
<style>
  .fig { display: flex; align-items: flex-end; gap: calc(20px * var(--d)); }
  .ed-fig { font-size: calc(250px * var(--d)); font-weight: 260; white-space: nowrap; }
  .long .ed-fig { font-size: calc(170px * var(--d)); font-variant-numeric: tabular-nums; }
  sup { font-size: .36em; vertical-align: 1.18em; line-height: 0; margin-inline-start: .06em; }
  .ed-txt { text-box: trim-end cap alphabetic; max-inline-size: 17em; }
  .sayit { flex-direction: column; align-items: flex-start; gap: calc(8px * var(--d)); }
  .sayit .ed-big { font-size: calc(104px * var(--d)); font-weight: 260; }
  button { font: inherit; font-weight: 650; color: inherit; background: none; border: 0; padding: 4px 0; text-decoration: underline; text-underline-offset: .2em; cursor: pointer; }
</style>
