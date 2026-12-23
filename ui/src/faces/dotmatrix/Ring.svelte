<script lang="ts">
  import type { Snippet } from 'svelte'
  import { polar } from '../kit/draw'
  import { dot } from './dots'
  // Rings of dots with room for something in the middle.
  let { size, rings, children }: { size: number; rings: { n: number; r: number; dot: number; lit: (i: number) => boolean; hot?: number; hotSize?: number }[]; children?: Snippet } = $props()
  const path = (g: typeof rings[number], want: boolean) => { let d = ''; for (let i = 0; i < g.n; i++) if (i !== g.hot && g.lit(i) === want) d += dot(...polar(50, 50, g.r, i * 360 / g.n), g.dot); return d }
</script>
<div class="ring" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))">
  <svg class="dots" viewBox="0 0 100 100" aria-hidden="true">
    {#each rings as g}<path class="off" d={path(g, false)} /><path class="on" d={path(g, true)} />{#if g.hot != null}<path class="hot" d={dot(...polar(50, 50, g.r, g.hot * 360 / g.n), g.hotSize ?? g.dot * 1.5)} />{/if}{/each}
  </svg>
  <div>{@render children?.()}</div>
</div>
<style>
  .ring { position: relative; flex: none; writing-mode: horizontal-tb; }
  .ring svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ring > div { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
</style>
