<script lang="ts">
  import type { Snippet } from 'svelte'
  import { seeded } from '../kit/draw'
  // A whole sheet with content on it, trimmed by hand: long edges a hair off straight, corners not square, tape on top.
  let { paper = 'w', seed = 1, tape = [50], children }: { paper?: string; seed?: number; tape?: number[]; children: Snippet } = $props()
  const cut = $derived.by(() => { const r = seeded(seed), j = () => (r() * 7).toFixed(1); return [[0, 0], [31, 0], [68, 0], [100, 0], [100, 42], [100, 100], [74, 100], [38, 100], [0, 100], [0, 57]].map(([x, y]) => `${x === 0 ? j() + 'px' : x === 100 ? `calc(100% - ${j()}px)` : x + '%'} ${y === 0 ? j() + 'px' : y === 100 ? `calc(100% - ${j()}px)` : y + '%'}`).join(',') })
</script>
<div class="pc sh"><div class="on-{paper} in" style:background={paper === 'a' ? 'var(--accent)' : paper === 'b' ? 'var(--accent2)' : `var(--${paper})`} style:clip-path="polygon({cut})">{@render children()}</div>{#each tape as x, i}<i style:left="{x}%" style:rotate="{i ? 5 : -3}deg"></i>{/each}</div>
<style>
  .sh { position: relative; width: max-content; writing-mode: horizontal-tb; text-align: start; filter: drop-shadow(calc(3px * var(--d)) calc(6px * var(--d)) 0 #0000004d); }
  .in { padding: calc(32px * var(--d)) calc(32px * var(--d)) calc(28px * var(--d)); }
  i { position: absolute; top: calc(-13px * var(--d)); width: calc(104px * var(--d)); height: calc(32px * var(--d)); margin-left: calc(-52px * var(--d)); background: linear-gradient(90deg, #fff0, #ffffff40 30%, #fff0 60%), color-mix(in srgb, var(--accent2) 70%, #ffffffb0); opacity: .9; clip-path: polygon(0 0, 3% 12%, 0 25%, 3% 38%, 0 50%, 3% 62%, 0 75%, 3% 88%, 0 100%, 100% 100%, 97% 88%, 100% 75%, 97% 62%, 100% 50%, 97% 38%, 100% 25%, 97% 12%, 100% 0); }
</style>
