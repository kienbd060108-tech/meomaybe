<script lang="ts">
  // The one flourish of the window: a loop of grease pencil, as on a contact sheet, around the print in use.
  let { w, h }: { w: number; h: number } = $props()
  const x = (v: number) => (v * w).toFixed(1), y = (v: number) => (v * h).toFixed(1)
  const o = 4 // how far outside the print the pencil runs, in px
  const loop = $derived(
    `M${x(0.07)} ${1 - o}C${x(0.3)} ${-o - 2} ${x(0.66)} ${-o - 1} ${x(0.92)} ${-o + 1.5} ${w + o - 1} ${-o + 3} ${w + o + 0.5} ${y(0.1)} ${w + o} ${y(0.32)}` +
    ` ${w + o - 1} ${y(0.58)} ${w + o + 1.5} ${y(0.82)} ${w + o - 1} ${y(0.95)} ${w + o - 3} ${h + o + 1} ${x(0.86)} ${h + o} ${x(0.64)} ${h + o + 0.5}` +
    ` ${x(0.4)} ${h + o + 1.5} ${x(0.16)} ${h + o + 2.5} ${x(0.04)} ${h + o - 0.5} ${-o - 0.5} ${h + o - 2} ${-o} ${y(0.82)} ${-o - 1} ${y(0.6)}` +
    ` ${-o - 1.5} ${y(0.36)} ${-o + 1} ${y(0.16)} ${-o + 2} ${y(0.06)} ${-1} ${-o - 1} ${x(0.12)} ${-o - 3} ${x(0.27)} ${-o + 0.5}`)
</script>

<svg width={w} height={h} fill="none" aria-hidden="true"><path pathLength="1" d={loop} /></svg>

<style>
  svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none }
  path { stroke: var(--accent); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1 1; animation: draw .42s cubic-bezier(.4, 0, .3, 1) both }
  @keyframes draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
</style>
