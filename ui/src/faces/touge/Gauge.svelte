<script lang="ts">
  import type { Snippet } from 'svelte'
  import { arc, polar, ticks } from '../kit/draw'
  // Round instrument with a 240 degree sweep. `at` 0..1 or null while unknown; the needle then rests below zero.
  let { at, size, red = .8, ends = ['', ''], needle = true, children }: { at: number | null; size: number; red?: number; ends?: [string, string]; needle?: boolean; children?: Snippet } = $props()
  const A = -120, S = 240
  const N = 30
  const seg = (a: number, b: number) => { let d = ''; for (let i = a; i < b; i++) d += arc(0, 0, 86, A + i / N * S + 1.1, A + (i + 1) / N * S - 1.1); return d }
  const lit = $derived(Math.round(Math.max(0, Math.min(1, at ?? 0)) * N)), hot = $derived(Math.round(red * N))
</script>
<div class="g" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))">
  <svg class="tg-svg" viewBox="-100 -100 200 200" aria-hidden="true">
    <g fill="none" stroke-width="11"><path d={seg(0, N)} stroke="var(--ink)" opacity=".13" /><path d={seg(0, Math.min(lit, hot))} stroke="var(--ink)" />{#if lit > hot}<path d={seg(hot, lit)} stroke="var(--accent)" />{/if}</g>
    <path d={arc(0, 0, 97, A + red * S, A + S)} fill="none" stroke="var(--accent)" stroke-width="3" /><path d={ticks(0, 0, 70, 76, 13, A, A + S)} stroke="var(--ink)" stroke-width="2" />
    {#if needle}<g class="n" style:transform="rotate({at == null ? A - 8 : A + Math.min(1, at) * S}deg)"><path d="M-2.4 -46L-.8 -90H.8L2.4 -46Z" fill="var(--accent)" /></g>{/if}
    {#each ends as e, i}{#if e}{const p = $derived(polar(0, 0, 80, i ? 134 : -134))}<text x={p[0]} y={p[1]} font-size="17" text-anchor="middle" dominant-baseline="central">{e}</text>{/if}{/each}
  </svg>
  <div>{@render children?.()}</div>
</div>
<style>
  .g { position: relative; flex: none; writing-mode: horizontal-tb; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .g > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; text-align: center; }
  .n { transition: transform .5s cubic-bezier(.3, 1.4, .5, 1); }
</style>
