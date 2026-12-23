<script lang="ts">
  import type { Snippet } from 'svelte'
  import { polar, ticks } from '../kit/draw'
  // The turning ring of a dive watch: coin edge, polished lip, black insert, lume pearl at zero. `turn` in degrees.
  // Drawn around 0,0: insert from r 146 to 186, steel to 205. What sits inside belongs to the caller.
  let { size, turn = 0, marks = ['', '10', '20', '30', '40', '50'], fine = [0, 15], svg, children }: { size: number; turn?: number; marks?: string[]; fine?: [number, number]; svg?: Snippet; children?: Snippet } = $props()
  const id = $props.id()
  const N = 72, coin = (() => { let d = ''; for (let i = 0; i < N; i++) { const a = polar(0, 0, 207, i * 5), b = polar(0, 0, 207, i * 5 + 2.6), c = polar(0, 0, 202.5, i * 5 + 3.3), e = polar(0, 0, 202.5, i * 5 + 4.4); d += `${i ? 'L' : 'M'}${a}L${b}L${c}L${e}` } return d + 'Z' })()
</script>
<div class="di bz" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))">
  <svg class="di-svg" viewBox="-212 -212 424 424" aria-hidden="true">
    <defs><linearGradient id="s{id}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#f4f7f8" /><stop offset=".22" stop-color="#8d989d" /><stop offset=".42" stop-color="#e3e9eb" /><stop offset=".62" stop-color="#6b767b" /><stop offset=".8" stop-color="#c3cccf" /><stop offset="1" stop-color="#50595e" /></linearGradient><linearGradient id="i{id}" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2" /><stop offset=".3" stop-color="#fff" stop-opacity="0" /><stop offset=".72" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#fff" stop-opacity=".1" /></linearGradient></defs>
    <g class="ring" style:transform="rotate({turn}deg)"><path d={coin} fill="url(#s{id})" stroke="#1d2528" stroke-width=".8" transform="rotate({-turn})" /></g>
    <circle r="196" fill="none" stroke="#2b3438" stroke-width="1.2" /><circle r="190" fill="var(--dial)" /><circle r="188" fill="none" stroke="url(#s{id})" stroke-width="3" />
    <g class="ring" style:transform="rotate({turn}deg)"><path d={ticks(0, 0, 168, 181, 60, 0, 360, i => i % 5 === 0 || i < fine[0] || i > fine[1])} stroke="var(--lume)" stroke-width="2" /><path d={ticks(0, 0, 162, 181, 12, 0, 360, i => i % 2 === 0 || marks.length > 6)} stroke="var(--lume)" stroke-width="5.5" />
      {#each marks as t, i}{const p = $derived(polar(0, 0, 167, i * 360 / marks.length))}{#if t}<text x={p[0]} y={p[1]} font-size="25" fill="var(--lume)" transform="rotate({i * 360 / marks.length} {p[0]} {p[1]})">{t}</text>{/if}{/each}
      <path d="M-15 -183H15L0 -156Z" fill="var(--hot)" /><circle cy="-174" r="4.6" fill="var(--lume)" /></g>
    <circle r="189" fill="url(#i{id})" /><circle r="148" fill="url(#s{id})" /><circle r="143" fill="var(--dial)" />
    {@render svg?.()}
  </svg>
  {#if children}<div>{@render children()}</div>{/if}
</div>
<style>
  .bz { position: relative; flex: none; writing-mode: horizontal-tb; color: #eef6f5; filter: drop-shadow(0 calc(14px * var(--d)) calc(14px * var(--d)) #0008); }
  svg { width: 100%; height: 100%; }
  .bz > div { position: absolute; inset: 16%; display: grid; align-content: center; justify-items: center; text-align: center; }
  .ring { transition: transform .5s cubic-bezier(.3, 1.6, .5, 1); }
</style>
