<script lang="ts">
  import type { Snippet } from 'svelte'
  // Kiss-cut vinyl: letters with the white margin the plotter leaves around them. The margin is a second copy
  // underneath, because one stroked line would let each letter's margin bite into its neighbour.
  let { size, text, stripes = false, children }: { size: number; text: string; stripes?: boolean; children?: Snippet } = $props()
</script>
<div class={['decal', { stripes }]} style:--s="calc({size}px * var(--d))">{#if stripes}<i></i><i></i><i></i>{/if}
  <div><p class="tg-ttl back" aria-hidden="true" data-copy>{text}</p><p class="tg-ttl">{#if children}{@render children()}{:else}{text}{/if}</p></div></div>
<style>
  .decal { position: relative; writing-mode: horizontal-tb; width: max-content; padding: calc(var(--s) * .1) calc(var(--s) * .22); filter: drop-shadow(0 calc(var(--s) * .025) calc(var(--s) * .02) #0007); }
  .decal > div { display: grid; }
  p { grid-area: 1 / 1; font-size: var(--s); line-height: 1.12; color: #dd1730; white-space: pre-line; }
  .back { color: #f7f6f1; -webkit-text-stroke: calc(var(--s) * .17) #f7f6f1; stroke-linejoin: round; }
  .stripes { padding-inline-start: calc(var(--s) * 1.15); }
  i { position: absolute; left: 0; height: calc(var(--s) * .11); top: calc(50% + var(--y) * var(--s)); width: calc(var(--s) * var(--w)); transform: skewX(-11deg); background: linear-gradient(90deg, #0000, #f7f6f1 55%); }
  i:nth-child(1) { --y: -.3; --w: 1.32; } i:nth-child(2) { --y: -.055; --w: 1.27; background: linear-gradient(90deg, #0000, #dd1730 55%); } i:nth-child(3) { --y: .19; --w: 1.22; }
</style>
