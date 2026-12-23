<script lang="ts">
  import { daylight, minute, sun, two, WEEKDAYS } from '../../lib/data.svelte'
  import { arc, polar, ticks } from '../kit/draw'
  import type { FaceProps } from '../kit/types'
  import Scale from './Scale.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes()), day = $derived((h * 60 + m) / 1440 * 360)
  const date = $derived(`${WEEKDAYS[now.getDay()]} ${two(now.getDate())}.${two(now.getMonth() + 1)}.${now.getFullYear()}`)
  const left = $derived(m ? `còn ${60 - m} phút tới ${(h + 1) % 24} giờ` : `đúng ${h} giờ`)
  const light = $derived(w.cut === 1 ? daylight(now) : null)
  // The horizon sits as far above or below the centre as the sun is below or above it.
  const pitch = $derived(Math.max(-80, Math.min(80, sun(now).altitude * 1.5)))
  const vertical = $derived(w.orient === 'vertical')
  const SPAN = 150, TW = 640
  const tape = $derived.by(() => { const out: { x: number; big: boolean; label: string }[] = [], t = h * 60 + m; for (let k = Math.ceil((t - SPAN / 2) / 5) * 5; k <= t + SPAN / 2; k += 5) out.push({ x: (k - t) / SPAN * TW + TW / 2, big: k % 30 === 0, label: k % 30 === 0 ? `${two(((k / 60 | 0) + 24) % 24)}:${two((k + 1440) % 60)}` : '' }); return out })
</script>
{#if w.cut === 1}
  <div class="ring">
    <svg class="ck-svg" viewBox="-240 -240 480 480" aria-hidden="true">
      <clipPath id="c{id}"><circle r="150" /></clipPath><radialGradient id="q{id}" gradientTransform="scale(1 .62)" gradientUnits="userSpaceOnUse" cx="0" cy="8" r="150"><stop offset=".62" stop-color="#000" /><stop offset="1" stop-color="#fff" /></radialGradient><mask id="k{id}"><rect x="-150" y="-150" width="300" height="300" fill="url(#q{id})" /></mask>
      <g clip-path="url(#c{id})" mask="url(#k{id})"><g transform="translate(0 {pitch})"><path class="h" d={Array.from({ length: 30 }, (_, i) => `M-150 ${8 + i * 9}H150`).join('')} opacity=".5" /><path class="a" d="M-150 0H-92M92 0H150" /><path class="h" d="M-40 -30H40M-24 -60H24M-40 -90H40" /></g></g>
      <circle class="h" r="150" /><path class="af" d="M0 -236l-9 -14h18z" transform="translate(0 8)" />
      <g transform="rotate({-day})">
        <path class="h" d={ticks(0, 0, 200, 208, 144, 0, 360, i => i % 6 === 0)} /><path class="hh" d={ticks(0, 0, 192, 208, 24)} />
        {#if light}<path d={arc(0, 0, 218, light.rise / 4, light.set / 4)} fill="none" stroke="var(--accent)" stroke-width="5" />{/if}
        {#each [0, 3, 6, 9, 12, 15, 18, 21] as k}{const p = $derived(polar(0, 0, 176, k * 15))}<text x={p[0]} y={p[1]} font-size="17" text-anchor="middle" dominant-baseline="central" transform="rotate({day} {p[0]} {p[1]})">{two(k)}</text>{/each}
      </g>
      <path class="hh" d="M0 -208V-188" />
    </svg>
    <div><p class="ck-num">{two(h)}:{two(m)}</p><p class="ck-txt">{date}</p></div>
  </div>
{:else if w.cut === 2}
  <div class="tape">
    <p class="ck-num">{two(h)}:{two(m)}</p>
    <svg class="ck-svg" viewBox="0 0 {TW} 58" aria-hidden="true" style:mask-image="linear-gradient(90deg, #0000, #000 22%, #000 78%, #0000)">
      <path class="h" d={tape.filter(t => !t.big).map(t => `M${t.x.toFixed(1)} 14V24`).join('')} /><path class="hh" d={tape.filter(t => t.big).map(t => `M${t.x.toFixed(1)} 14V32`).join('')} />
      {#each tape as t}{#if t.label}<text x={t.x} y="52" font-size="17" text-anchor="middle">{t.label}</text>{/if}{/each}
      <path class="af" d="M{TW / 2} 14l-7 -12h14z" /><path class="a" d="M{TW / 2} 12V34" />
    </svg>
    <p class="ck-txt">{date}<span class="ck-dim">, {left}</span></p>
  </div>
{:else}
  <div class={['wide', { vertical }]}>
    <p class="ck-txt">{date}</p>
    <div class="n"><span class="ck-num">{two(h)}</span><span class="ck-num ck-hot">{two(m)}</span></div>
    <!-- The leader starts at the minute itself and carries its meaning down to the words. -->
    <div class={['r', { back: m > (vertical ? 20 : 36) }]} style:--m={m / 60}><Scale width={vertical ? 330 : 660} at={m / 60} h={18} /><i></i><p class="ck-txt">{left}</p></div>
  </div>
{/if}
<style>
  .ring { position: relative; width: calc(480px * var(--d)); height: calc(480px * var(--d)); writing-mode: horizontal-tb; }
  .ring svg { width: 100%; height: 100%; }
  .ring > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: calc(16px * var(--d)); text-align: center; }
  .ring .ck-num { font-size: calc(74px * var(--d)); font-stretch: 100%; }
  .ring .ck-txt { font-size: calc(16px * var(--d)); }
  .tape { display: grid; justify-items: center; gap: calc(16px * var(--d)); writing-mode: horizontal-tb; }
  .tape .ck-num { font-size: calc(150px * var(--d)); }
  .tape svg { width: calc(640px * var(--d)); height: calc(58px * var(--d)); }
  .wide { width: calc(660px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .n { display: flex; justify-content: space-between; margin-block: calc(16px * var(--d)) calc(18px * var(--d)); }
  .wide .ck-num { font-size: calc(226px * var(--d)); margin-inline: -.045em -.02em; }
  .r { position: relative; }
  .r i { position: absolute; left: calc(var(--m) * 100%); top: calc(28px * var(--d)); height: calc(20px * var(--t)); width: calc(26px * var(--d)); border: solid var(--accent); border-width: 0 0 1.5px 1.5px; translate: -.75px 0; }
  .r p { margin-left: calc(var(--m) * 100% + 34px * var(--d)); margin-top: calc(6px * var(--t)); white-space: nowrap; }
  .back i { translate: calc(-100% + .75px) 0; border-width: 0 1.5px 1.5px 0; }
  .back p { margin-left: 0; margin-right: calc((1 - var(--m)) * 100% + 34px * var(--d)); text-align: end; }
  .wide.vertical { width: calc(330px * var(--d)); }
  .vertical .n .ck-num { font-size: calc(238px * var(--d)); }
  .vertical .n { flex-direction: column; gap: calc(26px * var(--d)); }
</style>
