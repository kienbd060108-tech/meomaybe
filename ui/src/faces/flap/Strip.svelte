<script lang="ts">
  // A run of small blank flaps, turned to their cream side as far as `at` goes.
  let { at, n = 20, w = 14, h = 26, per = n }: { at: number | null; n?: number; w?: number; h?: number; per?: number } = $props()
  const gap = 3, on = $derived(Math.round((at ?? 0) * n)), rows = $derived(Math.ceil(n / per))
  const tiles = (a: number, b: number) => { let d = ''; for (let i = a; i < b; i++) d += `M${(i % per) * (w + gap)} ${Math.floor(i / per) * (h + gap)}h${w}v${h}h${-w}Z`; return d }
  const cuts = $derived(Array.from({ length: rows }, (_, r) => `M0 ${r * (h + gap) + h / 2}H${per * (w + gap)}`).join(''))
  const W = $derived(per * (w + gap) - gap), H = $derived(rows * (h + gap) - gap)
</script>
<svg class="fl" viewBox="0 0 {W} {H}" style:width="calc({W}px * var(--d))" style:height="calc({H}px * var(--d))" aria-hidden="true"><path d={tiles(0, n)} fill="var(--tile)" stroke="#000" stroke-width="1" /><path d={tiles(0, on)} fill="var(--chalk)" /><path d={cuts} stroke="#0a0a0b" stroke-width="1.4" /></svg>
<style> svg { display: block; flex: none; overflow: visible; } </style>
