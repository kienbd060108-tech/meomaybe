<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { curve } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import { pull, straight, wave } from './ink'
  import Seal from './Seal.svelte'
  import Stroke from './Stroke.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const m = $derived(feed.media), at = $derived(progress()), l = $derived(w.kind === 'lyrics' ? line(2) : null)
  // The boat rides the top wave, so it needs the same curve the wave was drawn with.
  const Y = (x: number) => 62 - 9 * Math.sin((x + 20) / 150 * 2 * Math.PI) - 2.7 * Math.sin((x + 20) / 150 * 4 * Math.PI + 1)
  const x = $derived(34 + (at ?? 0) * 572), tilt = $derived(Math.atan2(Y(x + 8) - Y(x - 8), 16) * 180 / Math.PI)
  // Ridges raised by the sound itself: low notes in front, high ones far away.
  const hills = $derived.by(() => { const b = audio()?.bins; return [36, 18, 0].map((from, g) => { const p: [number, number][] = []; for (let i = 0; i <= 22; i++) { const v = b?.[Math.min(59, from + i)] ?? 0, fade = Math.sin(Math.PI * i / 22) ** .6; p.push([i * 640 / 22, 200 - 14 * g * .4 - (10 + v * (150 - g * 22) + (i * 7 + g * 5) % 11) * fade]) } return `${curve(p)}V214H0Z` }) })
  const RIBS = Array.from({ length: 17 }, (_, i) => { const a = (-64 + i * 8) * Math.PI / 180; return `M0 118L${(Math.sin(a) * 300).toFixed(1)} ${(118 - Math.cos(a) * 300).toFixed(1)}` }).join(''), LEAF = 'M0 -122C76 -122 124 -72 122 -8C120 52 74 96 26 110Q0 118 -26 110C-74 96 -120 52 -122 -8C-124 -72 -76 -122 0 -122Z'
</script>
{#if w.kind === 'lyrics'}
  <div class="wa lyr">
    {#if !l}<p class="wa-ttl low">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="wa-txt wa-dim">{t}</p>{/each}{/if}
      <p class="wa-ttl now">{#if l.text}<Sung />{:else}<span class="wa-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="wa-txt wa-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <svg class="wa wa-svg hill" viewBox="0 0 640 214" aria-hidden="true"><defs>{#each [.38, .62, .95] as o, i}<linearGradient id="h{id}{i}" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="212"><stop offset="0" stop-color="var(--ink)" stop-opacity={o} /><stop offset="1" stop-color="var(--ink)" stop-opacity="0" /></linearGradient>{/each}</defs>{#each hills as d, i}<path {d} fill="url(#h{id}{i})" />{/each}</svg>
{:else if w.kind === 'vinyl'}
  <!-- Round summer fan, the cover printed on it; it sways while the music plays. -->
  <svg class="wa wa-svg fan" viewBox="-130 -130 260 350" aria-hidden="true"><g class={{ sway: m?.playing }}><path d="M-8 96L-6.5 210Q0 217 6.5 210L8 96Z" fill="#c9a56a" /><path d="M2 96L2.5 212Q6 212 6.5 210L8 96Z" fill="#8a6a38" /><clipPath id="f{id}"><path d={LEAF} /></clipPath><path d={LEAF} transform="translate(5 9)" fill="#000" opacity=".28" /><path d={LEAF} fill="#f3ead6" />{#if m?.cover}<image href={asset(m.cover)} x="-124" y="-124" width="248" height="248" preserveAspectRatio="xMidYMid slice" clip-path="url(#f{id})" />{/if}
      <g clip-path="url(#f{id})"><path d={RIBS} stroke="#fff" stroke-width="1.2" opacity=".3" /><path d={RIBS} transform="translate(1.6 0)" stroke="#000" stroke-width="1" opacity=".26" /><path d="M-60 104Q0 62 60 104V130H-60Z" fill="var(--accent)" /></g><path d={LEAF} fill="none" stroke="#f3ead6" stroke-width="5" /><path d={LEAF} fill="none" stroke="#0004" stroke-width=".8" transform="scale(1.022)" /></g></svg>
{:else if !m}<p class="wa wa-ttl low">{NO_MEDIA}</p>
{:else if w.cut === 1}
  <div class="wa one"><div class="h"><p class="wa-ttl">{m.title}</p><Seal text="音" size={56} seed={5} /></div><Stroke at={at} width={620} thick={30} seed={6} color="var(--accent)" /><p class="wa-txt">{m.artist}<span class="wa-dim">, {mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</span></p></div>
{:else}
  <div class="wa sea"><p class="wa-ttl">{m.title}</p><p class="wa-txt">{m.artist}</p>
    <svg class="wa-svg" viewBox="0 -34 640 146" aria-hidden="true">{#if at != null}<g transform="translate({x} {Y(x) - 3}) rotate({tilt})"><path d="M-34 -9Q-18 9 4 9Q28 8 40 -13Q22 -4 2 -4Q-18 -4 -34 -9Z" fill="var(--ink)" /><path d={pull(straight(2, -4, 2, -74), 4, 2, { hairs: 3, dry: .1, steps: 6 })} fill="var(--ink)" /><path d="M6 -72Q38 -48 30 -14L6 -11ZM-2 -64Q-24 -40 -20 -13L-2 -11Z" fill="var(--accent)" /></g>{/if}
      <g fill="none" stroke="var(--ink)" stroke-linecap="round"><path d={wave(4, 636, 62, 9, 150, 20)} stroke-width="4.5" /><path d={wave(24, 610, 78, 7, 124, 74)} stroke-width="3" opacity=".72" /><path d={wave(70, 560, 92, 6, 104, 10)} stroke-width="2.2" opacity=".5" /><path d={wave(150, 470, 104, 4, 90, 50)} stroke-width="1.5" opacity=".36" /></g></svg>
    <p class="wa-txt tm"><span>{mmss(position())}</span><span class="wa-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p></div>
{/if}
<style>
  .low { font-size: calc(42px * var(--d)); } .lyr .now { font-size: calc(80px * var(--d)); max-inline-size: 12em; line-height: 1.3; --unsung: .55; } .lyr .wa-txt { font-size: calc(27px * var(--t)); }
  .hill { mask-image: linear-gradient(90deg, #0000, #000 12% 88%, #0000); width: calc(640px * var(--d)); height: calc(214px * var(--d)); } .fan { width: calc(286px * var(--d)); height: calc(385px * var(--d)); }
  .sway { transform-origin: 0 210px; animation: sway 4.5s ease-in-out infinite alternate; } @keyframes sway { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
  .one, .sea { writing-mode: horizontal-tb; width: max-content; text-align: start; } .h { display: flex; align-items: center; justify-content: space-between; gap: calc(30px * var(--d)); } .h .wa-ttl { font-size: calc(84px * var(--d)); line-height: 1.32; } .one .wa-txt, .sea .wa-txt { font-size: calc(25px * var(--t)); margin-top: calc(4px * var(--d)); }
  .sea > .wa-ttl { font-size: calc(66px * var(--d)); line-height: 1.32; } .sea svg { width: calc(640px * var(--d)); height: calc(146px * var(--d)); } .tm { display: flex; justify-content: space-between; }
</style>
