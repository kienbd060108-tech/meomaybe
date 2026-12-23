<script lang="ts">
  import { trace } from '../kit/draw'
  // The last minutes of a value exactly as measured: a hairline per sample, a line along their tops, a dot on the present.
  let { hist, width = 300, h = 64, flip = false }: { hist: number[]; width?: number; h?: number; flip?: boolean } = $props()
  const p = $derived(trace(hist, width, h).map(([x, y]) => [x, flip ? h - y : y]))
  const base = $derived(flip ? 0 : h)
</script>
<svg class="ck-svg" viewBox="0 0 {width} {h}" style:width="calc({width}px * var(--d))" style:height="calc({h}px * var(--d))" aria-hidden="true">
  <path class="h" d={p.map(([x, y]) => `M${x.toFixed(1)} ${base}V${y.toFixed(1)}`).join('')} style="opacity:.3" /><path class="h" d="M0 {base}H{width}" />
  {#if p.length}<path class="hh" d={p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')} stroke-linejoin="round" /><circle class="af" cx={p.at(-1)![0]} cy={p.at(-1)![1]} r="4.5" />{/if}
</svg>
