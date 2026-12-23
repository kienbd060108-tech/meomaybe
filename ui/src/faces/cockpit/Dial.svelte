<script lang="ts">
  import { cap, lunar, minute, phase, sun } from '../../lib/data.svelte'
  import { arc, polar, ticks } from '../kit/draw'
  import { figure, pomodoroStep } from '../kit/facts'
  import { moon } from '../kit/moon'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const f = $derived(figure(w)), l = $derived(lunar(minute()))
  const p = $derived(phase(l) ?? 0)
  const at = $derived(polar(0, 0, 88, 270 - p * 360))
  const az = $derived(sun().azimuth)
  const DIR: Record<number, string> = { 0: 'B', 45: 'ĐB', 90: 'Đ', 135: 'ĐN', 180: 'N', 225: 'TN', 270: 'T', 315: 'TB' }
  const strip = $derived.by(() => { const o: { x: number; big: boolean; label: string }[] = []; for (let d = Math.ceil((az - 90) / 5) * 5; d <= az + 90; d += 5) { const k = (d + 360) % 360; o.push({ x: (d - az) / 180 * 560 + 280, big: k % 45 === 0, label: DIR[k] ?? '' }) } return o })
</script>
{#if w.kind === 'compass'}
  <div class="tape">
    <svg class="ck-svg" viewBox="0 0 560 66" aria-hidden="true" style:mask-image="linear-gradient(90deg, #0000, #000 18%, #000 82%, #0000)"><path class="h" d={strip.filter(t => !t.big).map(t => `M${t.x.toFixed(1)} 16V26`).join('')} /><path class="hh" d={strip.filter(t => t.big).map(t => `M${t.x.toFixed(1)} 16V36`).join('')} />
      {#each strip as t}{#if t.label}<text x={t.x} y="59" font-size="20" text-anchor="middle">{t.label}</text>{/if}{/each}<path class="af" d="M280 16l-8 -14h16z" /></svg>
    <p class="ck-num">{f.big}°</p>
    <p class="ck-txt">{cap(f.label)}<br /><span class="ck-dim">{f.note}</span></p>
  </div>
{:else}
  <div class="dial">
    <svg class="ck-svg" viewBox="-120 -120 240 240" aria-hidden="true">
      {#if w.kind === 'lunar'}
        <!-- Sunlight comes from the left; the moon stands where it really is on its way round. -->
        <path class="h" d={[-60, -36, -12, 12, 36, 60].map(y => `M-118 ${y}H${-104 + Math.abs(y) * .16}`).join('')} /><circle class="h" r="88" stroke-dasharray="2 5" /><path class="hh" d={ticks(0, 0, 84, 92, 8)} />
        <circle r="7" class="if" /><path class="a" d="M{at[0] * .2} {at[1] * .2}L{at[0] * .74} {at[1] * .74}" /><g transform="translate({at})"><circle r="18" fill="var(--ground)" stroke="var(--ink)" stroke-width="1.2" /><path d={moon(p, 18)} fill="var(--ink)" /></g>
      {:else}
        <path class="h" d={ticks(0, 0, 98, 104, 100)} /><path class="hh" d={ticks(0, 0, 94, 104, w.props.resting ? w.props.rest : w.props.work)} />
        <path d={arc(0, 0, 112, 0, Math.max(.5, (f.frac ?? 0) * 360))} fill="none" stroke="var(--accent)" stroke-width="5" /><path class="af" d="M0 -92l-6 12h12z" transform="rotate({(f.frac ?? 0) * 360})" />
      {/if}
    </svg>
    {#if w.kind === 'pomodoro'}<p class="ck-num in">{f.big}</p>{/if}
    <div>
      {#if w.kind === 'lunar'}<p class="ck-ttl">{l ? cap(l.text.replace(/ tháng.*/, '')) : '…'}</p><p class="ck-txt">{l ? cap(l.text.replace(/^.*?tháng/, 'tháng')) : 'Đang tính âm lịch'}<br /><span class="ck-dim">{l ? `Năm ${l.yearName}, ngày ${l.dayName}` : ''}</span></p>
      {:else}<p class="ck-ttl">{f.label}</p><p class="ck-txt ck-dim">{cap(f.note)}, {w.props.work} phút làm, {w.props.rest} phút nghỉ</p>
        {#if edit}<button data-live class="ck-txt ck-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Tạm dừng' : 'Bắt đầu'}</button>{/if}{/if}
    </div>
  </div>
{/if}
<style>
  .dial { position: relative; display: flex; align-items: center; gap: calc(26px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .dial svg { width: calc(240px * var(--d)); height: calc(240px * var(--d)); }
  .in { position: absolute; left: 0; width: calc(240px * var(--d)); text-align: center; font-size: calc(50px * var(--d)); font-stretch: 100%; }
  .ck-ttl { font-size: calc(48px * var(--d)); max-width: 7em; }
  .dial .ck-txt { max-width: 15em; }
  button { background: none; border: 0; padding: 4px 0; cursor: pointer; }
  .tape { display: grid; justify-items: center; text-align: center; gap: calc(12px * var(--d)); writing-mode: horizontal-tb; }
  .tape svg { width: calc(560px * var(--d)); height: calc(66px * var(--d)); }
  .tape .ck-num { font-size: calc(76px * var(--d)); }
</style>
