<script lang="ts">
  import Flower from './Flower.svelte'
  import { branch, SPOTS } from './ink'
  // Progress as a cherry branch: buds open one after another from the trunk outwards.
  let { at, width = 640 }: { at: number | null; width?: number } = $props()
</script>
<svg viewBox="0 0 644 96" aria-hidden="true" style:width="calc({width}px * var(--d))" style:height="calc({width * .149}px * var(--d))"><path d={branch} fill="var(--ink)" />{#each SPOTS as [x, y, r], i}<Flower {x} {y} r={r * 1.25} open={(at ?? 0) >= x / 640} turn={i * 41} />{/each}</svg>
<style>svg { display: block; overflow: visible; }</style>
