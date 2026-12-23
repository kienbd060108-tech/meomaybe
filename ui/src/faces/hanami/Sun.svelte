<script lang="ts">
  // The red disc: a date, a countdown, a timer or the real sun, always one circle and one number.
  import { cap, minute, MONTHS, sun, WEEKDAYS } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { blob, kanji, kDay } from './ink'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), f = $derived(figure(w)), p = $derived(polar(0, 0, 92, sun().azimuth))
  const side = $derived(w.kind === 'date' ? [kanji(now.getMonth() + 1) + '月', kDay(now)] : w.kind === 'countdown' ? ['待', '約束'] : w.kind === 'pomodoro' ? [w.props.resting ? '休憩' : '集中'] : [])
  const DISC = blob(15, 100, 3)
</script>
<div class="sun">
  <div class="disc">
    <svg viewBox="-110 -110 220 220" aria-hidden="true">
      {#if w.kind === 'compass'}
        <circle r="92" fill="none" stroke="var(--ink)" stroke-width="2" opacity=".55" />{#each ['北', '東', '南', '西'] as c, i}{const q = $derived(polar(0, 0, 58, i * 90))}<text x={q[0]} y={q[1]} text-anchor="middle" dominant-baseline="central" font-size="38" fill={i ? 'var(--ink)' : 'var(--accent)'} class="kj">{c}</text>{/each}
        <path d="M0 0L{p[0] * .72} {p[1] * .72}" stroke="var(--ink)" stroke-width="2.4" /><g transform="translate({p})"><path d={blob(20, 19, 5)} fill="var(--accent)" /></g>
      {:else if w.kind === 'pomodoro'}<clipPath id="s{id}"><path d={DISC} /></clipPath><path d={DISC} fill="var(--ink)" opacity=".18" /><rect clip-path="url(#s{id})" x="-110" y={104 - 208 * (f.frac ?? 0)} width="220" height="220" fill="var(--accent)" />
      {:else}<path d={DISC} fill="var(--accent)" />{/if}
    </svg>
    {#if w.kind !== 'compass'}<p class={['ha-num', { small: w.kind === 'pomodoro', plain: w.kind === 'pomodoro' }]}>{w.kind === 'date' ? now.getDate() : f.big}</p>{/if}
  </div>
  {#if side.length}<div class="k" aria-hidden="true">{#each side as s}<span class="ha-kj">{s}</span>{/each}</div>{/if}
  <div class="t">
    {#if w.kind === 'date'}<p class="ha-ttl">{WEEKDAYS[now.getDay()]}</p><p class="ha-txt">Tháng {MONTHS[now.getMonth()].toLowerCase()}, {now.getFullYear()}</p>
    {:else}<p class="ha-ttl">{w.kind === 'compass' ? `Hướng ${f.label.replace('mặt trời ở hướng ', '')}` : f.unit === 'ngày' ? `ngày ${f.label}` : cap(f.label)}</p><p class="ha-txt ha-dim">{w.kind === 'compass' ? `Mặt trời ${f.note}` : cap(f.note)}</p>{/if}
    {#if w.kind === 'pomodoro' && edit}<button data-live class="ha-txt ha-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Tạm dừng' : 'Bắt đầu'}</button>{/if}
  </div>
</div>
<style>
  .sun { display: grid; grid-template-columns: calc(236px * var(--d)) auto; justify-content: start; column-gap: calc(16px * var(--d)); row-gap: calc(12px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .disc { position: relative; width: calc(236px * var(--d)); height: calc(236px * var(--d)); }
  .disc svg { position: absolute; inset: 0; }
  .disc p { position: absolute; inset: 0; display: grid; place-items: center; font-size: calc(104px * var(--d)); color: var(--cut, var(--ground)); }
  .disc .small { font-size: calc(48px * var(--d)); letter-spacing: -.02em; }
  .disc .plain { color: var(--ink); }
  .kj { font-family: 'Shippori Kanji'; font-weight: 800; }
  .k { display: flex; flex-direction: row-reverse; justify-content: flex-end; gap: calc(6px * var(--d)); font-size: calc(44px * var(--d)); }
  .t { grid-column: 1 / -1; }
  .ha-ttl { font-size: calc(36px * var(--d)); max-width: 13em; }
  button { background: none; border: 0; padding: 4px 0; cursor: pointer; }
</style>
