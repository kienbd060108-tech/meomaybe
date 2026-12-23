<script lang="ts">
  import Cell from './Cell.svelte'
  import { lay } from './lay'
  // Text on flaps. `digit` tiles are tighter because figures carry no marks above or below.
  let { text, size, by = 'd', cols = 99, fill = false, rows = 1, end = false, digit = false, quick = false, lit = null }: {
    text: string; size: number; by?: 'd' | 't'; cols?: number; fill?: boolean; rows?: number; end?: boolean; digit?: boolean; quick?: boolean; lit?: number | null
  } = $props()
  const grid = $derived(lay(text, cols, fill, rows, end))
</script>
<div class={['fl flaps', { digit }]} style:font-size="calc({size}px * var(--{by}))">
  {#each grid as row, r (r)}<div class="row">{#each row as c, i (i)}{#if digit && c.ch === ':'}<b aria-hidden="true"></b>{:else}<Cell ch={c.ch} wait={i * 26 + r * 60} {quick} dim={lit != null && c.word > lit} />{/if}{/each}</div>{/each}
</div>
<style>
  .flaps { --cw: .72em; --ch: 1.42em; --drop: .1em; display: grid; gap: .16em; width: max-content; }
  .digit { --cw: .66em; --ch: 1.1em; --drop: 0; }
  .row { display: flex; gap: .085em; }
  .digit .row { gap: .075em; }
  /* The colon is printed on the frame between two flaps, so it never turns. */
  b { align-self: center; width: .1em; height: .46em; margin: 0 .05em; writing-mode: horizontal-tb; background: linear-gradient(var(--colon, var(--chalk)) .1em, #0000 .1em calc(100% - .1em), var(--colon, var(--chalk)) calc(100% - .1em)); }
</style>
