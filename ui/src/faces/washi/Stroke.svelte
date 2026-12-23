<script lang="ts">
  import { pull, straight } from './ink'
  // A level brush stroke as a measure: the pale one is the whole, the wet one is how far it goes.
  let { at = 1, width = 420, thick = 24, seed = 1, color = 'var(--ink)', faint = true }: { at?: number | null; width?: number; thick?: number; seed?: number; color?: string; faint?: boolean } = $props()
  const H = $derived(thick + 12), k = $derived(Math.max(0, Math.min(1, at ?? 0)))
</script>
<svg class="wa-svg" viewBox="0 0 {width} {H}" style:width="calc({width}px * var(--d))" style:height="calc({H}px * var(--d))" aria-hidden="true">{#if faint}<path d={pull(straight(2, H / 2 + 1, width - 2, H / 2 - 1, 2), thick * .82, seed + 4, { dry: .35 })} fill="var(--ink)" opacity=".15" />{/if}{#if at != null && k > .01}<path d={pull(straight(2, H / 2 + 1, 2 + (width - 4) * k, H / 2 + 1 - 2 * k, 2 * k), thick, seed, { dry: .75, swell: t => 1.06 - .22 * t })} fill={color} />{/if}</svg>
