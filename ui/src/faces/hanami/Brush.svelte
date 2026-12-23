<script lang="ts">
  import { brush } from './ink'
  // Paint behind whatever it is placed in; `at` 0..1 draws only that much of the stroke over a faint full one.
  let { seed = 1, color = 'var(--accent)', at = null, over = [14, 10], run = 1.16 }: { seed?: number; color?: string; at?: number | null; over?: [number, number]; /** How far the dry end runs past the words, as a factor. */ run?: number } = $props()
  const d = $derived(brush(seed))
</script>
<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" style:--v="calc({over[0]}px * var(--d))" style:--run={run} style:--h="calc({over[1]}px * var(--d))">
  {#if at != null}<path {d} fill="var(--ink)" opacity=".2" />{/if}<path {d} fill={color} style:clip-path={at == null ? null : `inset(-5% ${100 - at * 100}% -5% 0)`} />
</svg>
<style>svg { position: absolute; z-index: -1; left: calc(var(--h) * -1); top: calc(var(--v) * -1); width: calc((100% + 2 * var(--h)) * var(--run)); height: calc(100% + 2 * var(--v)); }</style>
