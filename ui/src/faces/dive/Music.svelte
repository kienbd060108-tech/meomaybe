<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { curve } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import Bezel from './Bezel.svelte'
  import Submerge from './Submerge.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const m = $derived(feed.media), at = $derived(progress()), l = $derived(w.kind === 'lyrics' ? line(2) : null)
  // A dive profile: down, along the reef, a deeper look, the slow way up with a safety stop. The song is the dive.
  const P: [number, number][] = [[0, 8], [40, 60], [90, 104], [150, 118], [210, 106], [270, 134], [330, 150], [385, 128], [440, 96], [500, 88], [545, 52], [590, 40], [630, 40], [660, 8]]
  const depth = (x: number) => { const i = Math.max(1, P.findIndex(p => p[0] >= x)), [a, b, c, e] = [P[Math.max(0, i - 2)], P[i - 1], P[i], P[Math.min(P.length - 1, i + 1)]], t = (x - b[0]) / (c[0] - b[0]), u = 1 - t; return u * u * u * b[1] + 3 * u * u * t * (b[1] + (c[1] - a[1]) / 6) + 3 * u * t * t * (c[1] - (e[1] - b[1]) / 6) + t * t * t * c[1] }
  const x = $derived((at ?? 0) * 660), y = $derived(depth(x)), D = curve(P)
  const COLS = 26
  const foam = $derived.by(() => { const b = audio()?.bins; let d = ''; for (let i = 0; i < COLS; i++) { const v = b?.[Math.floor(i * 1.85)] ?? 0, n = Math.max(1, Math.round(v * 9)); for (let k = 0; k < n; k++) { const r = 3.2 + 6.6 * (k + 1) / n * (.45 + v * .55), cx = 13 + i * 24 + (k % 2 ? 3 : -3) * (k / 9), cy = 212 - k * 22; d += `M${(cx - r).toFixed(1)} ${cy}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0` } } return d })
</script>
{#if w.kind === 'lyrics'}
  <div class="di lyr">
    {#if !l}<p class="di-ttl low">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="di-txt di-dim">{t}</p>{/each}{/if}
      <p class="di-ttl now">{#if l.text}<Sung />{:else}<span class="di-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="di-txt di-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <svg class="di di-svg foam" viewBox="0 0 626 226" aria-hidden="true"><path d={foam} fill="var(--accent)" fill-opacity=".28" stroke="color-mix(in oklab, var(--accent) 65%, var(--ink))" stroke-width="2" /></svg>
{:else if w.kind === 'vinyl'}
  <!-- The cover behind the crystal; the ring turns as far as the song has come, bubbles rise while it plays. -->
  <div class="di"><Bezel size={400} turn={(at ?? 0) * 360}>{#snippet svg()}<clipPath id="c{id}"><circle r="141" /></clipPath><g clip-path="url(#c{id})">{#if m?.cover}<image href={asset(m.cover)} x="-141" y="-141" width="282" height="282" preserveAspectRatio="xMidYMid slice" />{/if}<circle r="141" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="14" />
      <g class={['air', { on: m?.playing }]} fill="#fff" fill-opacity=".16" stroke="#fff" stroke-width="1.8"><circle cx="58" cy="96" r="13" /><circle cx="74" cy="58" r="7" /><circle cx="52" cy="30" r="9" /><circle cx="70" cy="-8" r="5" /></g></g><path d="M-134 -44A141 141 0 0 1 44 -134A200 200 0 0 0 -134 -44Z" fill="#fff" opacity=".2" />{/snippet}{#if !m}<p class="di-ttl em">{NO_MEDIA}</p>{/if}</Bezel></div>
{:else if !m}<p class="di di-ttl low">{NO_MEDIA}</p>
{:else if w.cut === 1}
  <div class="di one"><Submerge text={m.title} size={112} level={.08 + (at ?? 0) * .84} /><p class="di-txt">{m.artist}<span class="di-dim">, {mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</span></p></div>
{:else}
  <div class="di dive"><p class="di-ttl">{m.title}</p><p class="di-txt">{m.artist}</p>
    <svg class="di-svg" viewBox="0 -14 660 184" aria-hidden="true"><defs><linearGradient id="w{id}" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".6" /><stop offset="1" stop-color="var(--accent)" stop-opacity=".12" /></linearGradient><clipPath id="d{id}"><rect x="0" y="-20" width={x} height="200" /></clipPath></defs>
      <path d="{D}V0H0Z" fill="var(--ink)" opacity=".1" /><path d="{D}V0H0Z" fill="url(#w{id})" clip-path="url(#d{id})" /><path d={D} fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" /><path d={D} fill="none" stroke="var(--accent)" stroke-width="4" clip-path="url(#d{id})" /><path d="M0 0H660" stroke="var(--ink)" stroke-width="2" /><path d={Array.from({ length: 23 }, (_, i) => `M${i * 30} 0V${i % 5 ? -5 : -11}`).join('')} stroke="var(--ink)" stroke-width="1.6" />
      {#if at != null}<g transform="translate({x} {y})"><circle r="13" fill="var(--ground)" /><circle r="9" fill="var(--accent)" /><g fill="none" stroke="var(--ink)" stroke-width="1.8"><circle cx="-4" cy="-24" r="4.5" /><circle cx="5" cy="-38" r="3" /><circle cx="-1" cy="-50" r="2" /></g></g>{/if}</svg>
    <p class="di-txt tm"><span>{mmss(position())}</span><span class="di-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p></div>
{/if}
<style>
  .low { font-size: calc(38px * var(--d)); } .em { font-size: calc(26px * var(--d)); }
  .lyr .now { font-size: calc(76px * var(--d)); max-inline-size: 11.5em; line-height: 1.2; letter-spacing: -.035em; --unsung: .55; } .lyr .di-txt { font-size: calc(23px * var(--t)); }
  /* Words not sung yet still lie a little under the surface. */
  .lyr .now :global(.word:not(.sung, .now)) { transform: translateY(.09em); } :global(.vertical) .lyr .now :global(.word) { transform: none; }
  .foam { width: calc(626px * var(--d)); height: calc(226px * var(--d)); }
  .on { animation: rise 5s ease-in-out infinite; } @keyframes rise { 0% { transform: translateY(150px); } 100% { transform: translateY(-250px); } }
  .one { display: grid; justify-items: var(--al); } .one .di-txt { font-size: calc(22px * var(--t)); padding-inline: calc(6px * var(--d)); margin-block-start: 6px; }
  .dive { writing-mode: horizontal-tb; width: max-content; text-align: start; } .dive .di-ttl { font-size: calc(66px * var(--d)); letter-spacing: -.035em; } .dive .di-txt { font-size: calc(21px * var(--t)); } .dive svg { width: calc(660px * var(--d)); height: calc(184px * var(--d)); margin-block: calc(18px * var(--d)) calc(4px * var(--d)); } .tm { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; }
</style>
