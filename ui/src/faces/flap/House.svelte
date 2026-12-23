<script lang="ts">
  import type { Snippet } from 'svelte'
  let { children }: { children: Snippet } = $props()
</script>
<!-- The sheet-metal box the flaps live in: pressed rim, dark inside, one screw per corner. -->
<div class="fl-house"><i></i><i></i><i></i><i></i>{@render children()}</div>
<style>
  .fl-house { position: relative; width: max-content; writing-mode: horizontal-tb; text-align: start; color: #d9d5ca; padding: calc(30px * var(--d)) calc(36px * var(--d)); border-radius: calc(5px * var(--d)); background: linear-gradient(#0a0b0c, var(--deep) 14%);
    box-shadow: inset 0 0 0 calc(9px * var(--d)) #2f3136, inset 0 calc(1.5px * var(--d)) 0 calc(0px * var(--d)) #7d8087, inset 0 0 0 calc(10.5px * var(--d)) #08090a, inset 0 calc(16px * var(--d)) calc(14px * var(--d)) #000c, 0 calc(22px * var(--d)) calc(36px * var(--d)) calc(-16px * var(--d)) #000b; }
  i { position: absolute; width: calc(6px * var(--d)); height: calc(6px * var(--d)); border-radius: 50%; top: calc(1.8px * var(--d)); left: calc(12px * var(--d)); background: linear-gradient(35deg, #0000 42%, #111 42% 58%, #0000 58%), radial-gradient(circle at 35% 30%, #c8cbd1, #6d7077 70%); }
  i:nth-child(2n) { left: auto; right: calc(12px * var(--d)); }
  i:nth-child(n + 3) { top: auto; bottom: calc(1.8px * var(--d)); }
</style>
