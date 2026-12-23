<script lang="ts">
  import type { Snippet } from 'svelte'
  // A sheet: `lined` like the inside of a tape case, `torn` along the bottom, or plain. `tape` sticks it to the wall.
  let { lined = false, torn = false, tape = false, tilt = 0, children }: { lined?: boolean; torn?: boolean; tape?: boolean; tilt?: number; children: Snippet } = $props()
</script>
<div class="ca sheet" style:transform="rotate({tilt}deg)"><div class={['ca-paper in', { lined, torn }]}>{@render children()}</div>{#if tape}<i></i>{/if}</div>
<style>
  .sheet { position: relative; width: max-content; writing-mode: horizontal-tb; text-align: start; filter: drop-shadow(0 calc(2px * var(--d)) calc(1px * var(--d)) #0004) drop-shadow(0 calc(14px * var(--d)) calc(13px * var(--d)) #0006); }
  .in { padding: calc(26px * var(--d)) calc(30px * var(--d)); border-radius: 2px; }
  .lined { padding-inline-start: calc(30px * var(--d)); }
  .torn { padding-bottom: calc(40px * var(--d)); clip-path: polygon(0 0, 100% 0, 100% 95%, 97% 98%, 94% 95.5%, 90% 99%, 86% 96%, 81% 98.5%, 76% 95.5%, 71% 99%, 66% 97%, 60% 99.5%, 55% 96%, 49% 98.5%, 44% 96%, 38% 99%, 33% 96.5%, 27% 99.5%, 22% 96%, 16% 98.5%, 11% 95.5%, 6% 99%, 3% 96%, 0 98%); }
  i { position: absolute; left: 50%; top: calc(-15px * var(--d)); width: calc(118px * var(--d)); height: calc(31px * var(--d)); transform: translateX(-50%) rotate(-2deg); background: repeating-linear-gradient(90deg, #fff0 0 7px, #ffffff2b 7px 9px), color-mix(in srgb, var(--accent2) 82%, transparent); clip-path: polygon(0 0, 2% 20%, 0 40%, 2% 60%, 0 80%, 2% 100%, 98% 100%, 100% 80%, 98% 60%, 100% 40%, 98% 20%, 100% 0); }
</style>
