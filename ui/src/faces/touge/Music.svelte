<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { curve, polar } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import Decal from './Decal.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const m = $derived(feed.media), at = $derived(progress())
  const l = $derived(w.kind === 'lyrics' ? line(2) : null)

  // The song is a mountain road seen from above; every bend is as far along as the music is.
  const KNOTS: [number, number][] = [[14, 150], [70, 146], [112, 118], [92, 84], [46, 62], [58, 26], [112, 18], [160, 44], [176, 96], [204, 138], [252, 140], [276, 104], [254, 66], [266, 28], [312, 16], [350, 44], [352, 92], [382, 132], [430, 138], [462, 108], [446, 70], [468, 32], [518, 22], [556, 52], [548, 98], [584, 134], [626, 118], [640, 74], [668, 40], [706, 34]]
  const road = curve(KNOTS)
  const pts = (() => { const p: [number, number][] = []; for (let i = 0; i < KNOTS.length - 1; i++) { const [a, b, c, d] = [KNOTS[Math.max(0, i - 1)], KNOTS[i], KNOTS[i + 1], KNOTS[Math.min(KNOTS.length - 1, i + 2)]]; for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t, q = (j: 0 | 1) => u * u * u * b[j] + 3 * u * u * t * (b[j] + (c[j] - a[j]) / 6) + 3 * u * t * t * (c[j] - (d[j] - b[j]) / 6) + t * t * t * c[j]; p.push([q(0), q(1)]) } } p.push(KNOTS.at(-1)!); return p })()
  const far = pts.reduce<number[]>((s, p, i) => (s.push(i ? s[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), s), [])
  const car = $derived.by(() => { const d = (at ?? 0) * far.at(-1)!, i = Math.max(1, far.findIndex(f => f >= d)), t = (d - far[i - 1]) / (far[i] - far[i - 1] || 1), [a, b] = [pts[i - 1], pts[i]]; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, r: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI } })
  const COLS = 30, ROWS = 12
  const level = (i: number) => Math.round((audio()?.bins[Math.floor(i * 1.6)] ?? 0) * ROWS)
</script>
{#if w.kind === 'lyrics'}
  <div class="tg lyr">
    {#if !l}<p class="tg-txt">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="tg-txt tg-dim">{t}</p>{/each}{/if}
      <p class="tg-ttl now">{#if l.text}<Sung />{:else}<span class="tg-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="tg-txt tg-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <div class="tg leds" style:--rows={ROWS}>{#each { length: COLS } as _, i}<i style:height="calc(var(--p) * {level(i)})"></i>{/each}</div>
{:else if w.kind === 'vinyl'}
  <div class="tg wheel">
    <svg class="tg-svg" viewBox="-180 -180 360 360" aria-hidden="true">
      <defs>
        <linearGradient id="m{id}" gradientUnits="userSpaceOnUse" x1="-60" y1="-150" x2="70" y2="150"><stop offset="0" stop-color="#fbfcfd" /><stop offset=".3" stop-color="#aeb6be" /><stop offset=".52" stop-color="#e9edf0" /><stop offset=".75" stop-color="#7d868f" /><stop offset="1" stop-color="#d5dade" /></linearGradient>
        <radialGradient id="t{id}"><stop offset=".76" stop-color="#050506" /><stop offset=".82" stop-color="#1b1d20" /><stop offset=".9" stop-color="#26292d" /><stop offset=".965" stop-color="#121315" /><stop offset="1" stop-color="#060607" /></radialGradient>
        <radialGradient id="d{id}"><stop offset=".3" stop-color="#4c5157" /><stop offset=".7" stop-color="#8b9299" /><stop offset="1" stop-color="#5d646b" /></radialGradient>
      </defs>
      <circle r="176" fill="url(#t{id})" /><circle r="134" fill="#0b0c0e" />
      <circle r="98" fill="url(#d{id})" /><path d={Array.from({ length: 24 }, (_, i) => { const [x, y] = polar(0, 0, i % 2 ? 86 : 72, i * 15); return `M${x - 2.4} ${y}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0` }).join('')} fill="#15171a" />
      <path d="M84 -64A106 106 0 0 1 84 64L60 46A76 76 0 0 0 60 -46Z" fill="var(--accent)" stroke="#0008" stroke-width="1.5" />
      <g class={{ spin: m?.playing }}>
        <circle r="131" fill="none" stroke="url(#m{id})" stroke-width="13" /><circle r="122.5" fill="none" stroke="#0009" stroke-width="2" /><path d={Array.from({ length: 30 }, (_, i) => { const [x, y] = polar(0, 0, 131, i * 12 + 6); return `M${x - 1.6} ${y}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0` }).join('')} fill="#3a4047" />
        {#each [0, 72, 144, 216, 288] as a}<g transform="rotate({a})"><path d="M-17 -40L-15 -78Q-15 -104 -27 -124Q0 -130 27 -124Q15 -104 15 -78L17 -40Z" fill="url(#m{id})" stroke="#0007" stroke-width="1.4" /><path d="M-6 -52L-4.5 -108H4.5L6 -52Z" fill="#0b0c0e" opacity=".5" /></g>{/each}
        <circle r="52" fill="url(#m{id})" stroke="#0006" stroke-width="1.4" />
        {#if m?.cover}<clipPath id="c{id}"><circle r="43" /></clipPath><image href={asset(m.cover)} x="-43" y="-43" width="86" height="86" preserveAspectRatio="xMidYMid slice" clip-path="url(#c{id})" />{:else}<circle r="43" fill="#17191c" />{/if}
      </g>
    </svg>
  </div>
{:else if !m}<p class="tg tg-txt">{NO_MEDIA}</p>
{:else if w.cut === 1}
  <div class="tg stack"><Decal size={96} text={m.title} /><p class="strip tg-txt">{m.artist}, {mmss(position())}</p></div>
{:else}
  <div class="tg pass">
    <div class="tl"><p class="tg-ttl">{m.title}</p><p class="tg-txt tg-dim">{m.artist}</p></div>
    <svg class="tg-svg" viewBox="0 0 720 166" aria-hidden="true">
      <path d={road} fill="none" stroke="var(--ink)" stroke-width="11" opacity=".26" stroke-linecap="round" /><path d={road} fill="none" stroke="var(--accent)" stroke-width="11" stroke-linecap="round" pathLength="1000" stroke-dasharray="{(at ?? 0) * 1000} 2000" /><path d={road} fill="none" stroke="var(--ground)" stroke-width="1.6" stroke-dasharray="9 9" opacity=".75" />
      <g transform="translate(712 20)"><path d="M0 0V28" stroke="var(--ink)" stroke-width="2.5" /><path d="M1 0H9V6H1ZM17 0H25V6H17ZM9 6H17V12H9ZM1 12H9V18H1ZM17 12H25V18H17Z" fill="var(--ink)" transform="translate(-26 0)" /></g>
      {#if at != null}<g transform="translate({car.x} {car.y}) rotate({car.r})"><path d="M-17 -8Q-19 0 -17 8L10 9Q18 8 19 0Q18 -8 10 -9Z" fill="var(--ink)" stroke="var(--ground)" stroke-width="2.5" /><path d="M5 -6Q9 0 5 6L0 5.5Q3 0 0 -5.5ZM-11 -5.5L-8 -5Q-9 0 -8 5L-11 5.5Q-13 0 -11 -5.5Z" fill="var(--ground)" /></g>{/if}
    </svg>
    <p class="tg-txt tm"><span>{mmss(position())}</span><span class="tg-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p>
  </div>
{/if}
<style>
  .pass { width: calc(720px * var(--d)); writing-mode: horizontal-tb; }
  .tl { display: flex; align-items: baseline; justify-content: space-between; gap: 1em; text-align: start; padding-inline: calc(8px * var(--d)); }
  .tl .tg-ttl { font-size: calc(76px * var(--d)); }
  .tl .tg-txt { white-space: nowrap; }
  .pass svg { width: calc(720px * var(--d)); height: calc(166px * var(--d)); margin-top: calc(8px * var(--d)); }
  .tm { display: flex; justify-content: space-between; margin-top: calc(6px * var(--d)); font-variant-numeric: tabular-nums; }
  .lyr .now { font-size: calc(84px * var(--d)); max-inline-size: 12.5em; --unsung: .55; padding-inline: .1em; }
  .lyr .tg-txt { font-size: calc(26px * var(--t)); }
  .leds { --p: calc(13px * var(--d)); --bars: linear-gradient(0deg, var(--ink) calc(var(--p) * 8), var(--accent) calc(var(--p) * 8)) 0 100% / 100% calc(var(--p) * 12) no-repeat; --cut: repeating-linear-gradient(0deg, #000 0 calc(var(--p) * .7), #0000 calc(var(--p) * .7) var(--p));
    display: flex; gap: calc(6px * var(--d)); align-items: flex-end; height: calc(var(--p) * var(--rows)); width: calc(690px * var(--d)); transform: skewX(-11deg); position: relative; writing-mode: horizontal-tb; margin-inline: calc(16px * var(--d)); }
  .leds i { flex: 1; background: var(--bars); mask: var(--cut); }
  .leds::before { content: ''; position: absolute; inset: 0; opacity: .13; background: repeating-linear-gradient(90deg, var(--ink) 0 calc(100% / 30 - 6px * var(--d)), #0000 calc(100% / 30 - 6px * var(--d)) calc((100% + 6px * var(--d)) / 30)); mask: var(--cut); }
  .wheel, .wheel svg { width: calc(360px * var(--d)); height: calc(360px * var(--d)); }
  .wheel { filter: drop-shadow(0 16px 22px #000a); }
  .spin { animation: spin 1.6s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .stack { display: grid; justify-items: start; }
  .strip { background: #f7f6f1; color: #14161a; padding: calc(4px * var(--d)) calc(18px * var(--d)); transform: skewX(-11deg) translateX(calc(24px * var(--d))); margin-top: calc(-4px * var(--d)); }
</style>
