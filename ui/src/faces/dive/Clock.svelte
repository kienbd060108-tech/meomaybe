<script lang="ts">
  import { minute, sayDate, second, two } from '../../lib/data.svelte'
  import { polar, ticks } from '../kit/draw'
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Bezel from './Bezel.svelte'
  import Drop from './Drop.svelte'
  import Submerge from './Submerge.svelte'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes()), s = $derived(w.kind === 'clock' && !w.cut ? second().getSeconds() : 0)
  const HOUR = 'M-7 14L-7 -30L-13 -44L0 -88L13 -44L7 -30L7 14Z', HOURL = 'M-4 -10L-4 -31L-8.5 -44L0 -76L8.5 -44L4 -31L4 -10Z', MIN = 'M-6.5 18L-8 -96L0 -124L8 -96L6.5 18Z', MINL = 'M-3.5 -24L-4.6 -95L0 -114L4.6 -95L3.5 -24Z'
</script>
{#snippet hands(hh: number, mm: number)}<g transform="rotate({(hh % 12 + mm / 60) * 30})"><path d={HOUR} fill="#e6ecee" stroke="#0006" /><path d={HOURL} fill="var(--lume)" /></g><g transform="rotate({mm * 6})"><path d={MIN} fill="#e6ecee" stroke="#0006" /><path d={MINL} fill="var(--lume)" /></g>{/snippet}
{#if w.kind === 'worldclock'}
  <div class="di zones">{#each facts(w) as z}{const [hh, mm] = $derived(z.frac == null ? [10, 10] : [Math.floor(z.frac * 24 + 1e-6), Math.round(z.frac * 1440) % 60])}<div><svg class="di-svg" viewBox="-150 -150 300 300" aria-hidden="true"><circle r="148" fill="#aab4b8" /><circle r="146" fill="none" stroke="#fff8" stroke-width="2" /><circle r="136" fill="var(--dial)" /><path d={ticks(0, 0, 118, 130, 12)} stroke="var(--lume)" stroke-width="7" /><path d="M-11 -130H11L0 -104Z" fill="var(--hot)" />{#if z.frac != null}{@render hands(hh, mm)}{/if}<circle r="9" fill="#e6ecee" /></svg><p class="di-num">{z.value}</p><p class="di-ttl">{z.label}</p><p class="di-txt di-dim">{z.note}</p></div>{/each}</div>
{:else if w.cut === 1}
  <!-- The water rises with the hour: a full glass is the next one. -->
  <div class="di tide"><Submerge text="{two(h)}:{two(m)}" size={264} level={.12 + m / 60 * .72} /><p class="di-txt">{sayDate(now)}</p></div>
{:else if w.cut === 2}
  <div class="di drops"><Drop size={300}><p class="di-num a">{two(h)}</p></Drop><Drop size={214} seed={1} full={m / 60}><p class="di-num b">{two(m)}</p></Drop><span class="x"><Drop size={46} seed={2} /></span><span class="y"><Drop size={26} /></span><p class="di-txt">{sayDate(now)}</p></div>
{:else}
  <div class="di watch"><Bezel size={600}>{#snippet svg()}
      <path d={ticks(0, 0, 130, 139, 60, 0, 360, i => i % 5 === 0)} stroke="var(--lume)" stroke-width="1.6" />{#each [1, 2, 4, 5, 7, 8, 10, 11] as i}{const p = $derived(polar(0, 0, 117, i * 30))}<circle cx={p[0]} cy={p[1]} r="10.5" fill="#aab4b8" /><circle cx={p[0]} cy={p[1]} r="8.5" fill="var(--lume)" />{/each}
      <path d="M-15 -129H15L0 -99Z" fill="#aab4b8" /><path d="M-11.5 -127H11.5L0 -103Z" fill="var(--lume)" /><path d="M-6.5 129V101H6.5V129ZM-129 -6.5H-101V6.5H-129Z" fill="var(--lume)" stroke="#aab4b8" stroke-width="2" />
      <rect x="90" y="-16" width="40" height="32" rx="3" fill="#f4f6f4" stroke="#aab4b8" stroke-width="2.5" /><text x="110" y="1" font-size="22" fill="#11181b">{now.getDate()}</text>
      {@render hands(h, m)}<g transform="rotate({s * 6})"><path d="M-1.2 34V-128H1.2V34Z" fill="var(--hot)" /><circle cy="-92" r="8" fill="var(--hot)" /><circle cy="-92" r="5.4" fill="var(--lume)" /></g><circle r="8" fill="#e6ecee" /><circle r="3" fill="#11181b" />
      <path d="M-134 -44A141 141 0 0 1 44 -134A200 200 0 0 0 -134 -44Z" fill="#fff" opacity=".09" />{/snippet}</Bezel>
    <p class="di-ttl">{two(h)}:{two(m)}</p><p class="di-txt di-dim">{sayDate(now)}</p></div>
{/if}
<style>
  .watch { display: grid; justify-items: center; writing-mode: horizontal-tb; } .watch .di-ttl { font-size: calc(46px * var(--d)); margin-top: calc(16px * var(--d)); font-variant-numeric: tabular-nums; }
  .tide { display: grid; justify-items: var(--al); gap: calc(4px * var(--d)); } .tide .di-txt { font-size: calc(26px * var(--t)); padding-inline: calc(40px * var(--d)); }
  .drops { position: relative; width: calc(530px * var(--d)); height: calc(316px * var(--d) + 32px * var(--t)); writing-mode: horizontal-tb; } .drops > :global(.drop:nth-child(2)) { position: absolute; left: calc(306px * var(--d)); top: calc(94px * var(--d)); }
  .a { font-size: calc(190px * var(--d)); } .b { font-size: calc(118px * var(--d)); } .x { position: absolute; left: calc(312px * var(--d)); top: calc(24px * var(--d)); } .y { position: absolute; left: calc(376px * var(--d)); top: calc(46px * var(--d)); }
  .drops > .di-txt { position: absolute; right: calc(8px * var(--d)); top: calc(316px * var(--d)); white-space: nowrap; font-size: calc(20px * var(--t)); }
  .zones { display: flex; gap: calc(36px * var(--d)); writing-mode: horizontal-tb; text-align: center; } .zones > div { display: grid; justify-items: center; } .zones svg { width: calc(164px * var(--d)); height: calc(164px * var(--d)); filter: drop-shadow(0 calc(8px * var(--d)) calc(8px * var(--d)) #0007); } .zones .di-num { font-size: calc(44px * var(--d)); margin: calc(20px * var(--d)) 0 calc(8px * var(--d)); } .zones .di-ttl { font-size: calc(23px * var(--t)); }
</style>
