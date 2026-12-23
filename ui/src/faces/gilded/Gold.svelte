<script lang="ts">
  import type { Snippet } from 'svelte'
  // An SVG whose `metal` fill is worked gold: dark, bright, dark again, lit from the upper left.
  let { box, w, h, class: cls = '', children }: { box: string; w: number; h: number; class?: string; children: Snippet<[string]> } = $props()
  const id = $props.id()
  const [x, y, bw, bh] = $derived(box.split(' ').map(Number))
</script>
<svg class={['gold', cls]} viewBox={box} style:width="calc({w}px * var(--d))" style:height="calc({h}px * var(--d))" aria-hidden="true">
  <defs><linearGradient id="g{id}" gradientUnits="userSpaceOnUse" spreadMethod="reflect" x1={x} y1={y} x2={x + Math.min(bw, bh * 3) * .5} y2={y + bh * .8}>
    <stop offset="0" stop-color="var(--g3)" /><stop offset=".38" stop-color="var(--g2)" /><stop offset=".66" stop-color="var(--g3)" /><stop offset="1" stop-color="var(--g1)" />
  </linearGradient></defs>
  {@render children(`url(#g${id})`)}
</svg>
<style>.gold { display: block; overflow: visible; flex: none; }</style>
