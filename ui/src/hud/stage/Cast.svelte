<script lang="ts">
  import type { Chibi } from '../../lib/gen/Chibi'
  import { asset } from '../../lib/api'
  // Sprites are strips of four 128 px walking frames.
  let { chibi, floor, walk = false }: { chibi: Chibi; floor: number; walk?: boolean } = $props()
  const place = (i: number, n: number) => 960 + (i - (n - 1) / 2) * Math.min(chibi.size * 1.7, 1700 / n) - chibi.size / 2
</script>

{#each chibi.cast.slice(0, 12) as who, i (who)}
  <i class={{ walk }} style:left="{place(i, chibi.cast.length)}px" style:bottom="{floor}px" style:width="{chibi.size}px" style:height="{chibi.size}px"
    style:background-image="url({asset(`/data/chibi/${who}.png`)})" style:animation-duration="{0.9 / Math.max(chibi.speed, 0.2)}s" style:animation-delay="-{i * 0.13}s"></i>
{/each}

<style>
  i { position: absolute; background-size: 400% 100%; background-position: 0 0 }
  .walk { animation: step steps(4) infinite }
  @keyframes step { to { background-position: 133.33% 0 } }
</style>
