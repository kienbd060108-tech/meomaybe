<script lang="ts">
  import type { Snippet } from 'svelte'
  import { arc, polar, ticks } from '../kit/draw'
  // Console gauge: steel case, black face, lume scale over 260 degrees. `at` 0..1; unknown rests under zero.
  let { at, marks, size, red = 2, children }: { at: number | null; marks: (string | number)[]; size: number; red?: number; children?: Snippet } = $props()
  const id = $props.id(), A = -130, S = 260
</script>
<div class="di g" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))"><svg class="di-svg" viewBox="-110 -110 220 220" aria-hidden="true">
    <defs><linearGradient id="s{id}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#eef2f3" /><stop offset=".3" stop-color="#7d888d" /><stop offset=".55" stop-color="#d5dcde" /><stop offset="1" stop-color="#4b5458" /></linearGradient></defs>
    <circle r="107" fill="url(#s{id})" /><circle r="99" fill="#10181b" /><circle r="96" fill="var(--dial)" />
    {#if red < 1}<path d={arc(0, 0, 89, A + red * S, A + S)} fill="none" stroke="var(--hot)" stroke-width="7" />{/if}
    <path d={ticks(0, 0, 84, 92, (marks.length - 1) * 5 + 1, A, A + S)} stroke="var(--lume)" stroke-width="1.6" /><path d={ticks(0, 0, 79, 92, marks.length, A, A + S)} stroke="var(--lume)" stroke-width="3.6" />
    {#each marks as t, i}{const p = $derived(polar(0, 0, 66, A + S * i / (marks.length - 1)))}<text x={p[0]} y={p[1]} font-size="14" fill="var(--lume)">{t}</text>{/each}
    <g class="n" style:transform="rotate({at == null ? A - 7 : A + S * Math.max(0, Math.min(1, at))}deg)"><path d="M-3.4 18L-2.6 -70L0 -84L2.6 -70L3.4 18Z" fill="var(--lume)" /><path d="M-1.8 -40V-68L0 -78L1.8 -68V-40Z" fill="var(--hot)" /></g><circle r="8" fill="url(#s{id})" />
    <path d="M-92 -26A96 96 0 0 1 26 -92A130 130 0 0 0 -92 -26Z" fill="#fff" opacity=".1" /></svg>
  <div>{@render children?.()}</div></div>
<style>
  .g { position: relative; flex: none; writing-mode: horizontal-tb; color: #eef6f5; filter: drop-shadow(0 calc(9px * var(--d)) calc(9px * var(--d)) #0007); }
  svg { width: 100%; height: 100%; } .g > div { position: absolute; left: 0; right: 0; bottom: 11%; display: grid; justify-items: center; }
  .n { transition: transform .5s cubic-bezier(.3, 1.3, .5, 1); }
</style>
