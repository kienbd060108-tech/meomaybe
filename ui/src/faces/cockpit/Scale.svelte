<script lang="ts">
  // A ruler. `at` 0..1 is the reading: ticks behind it are bright, a solid marker sits on it.
  let { width, at = null, n = 60, major = 5, marks = [], h = 16, up = false }: { width: number; at?: number | null; n?: number; major?: number; marks?: number[]; h?: number; up?: boolean } = $props()
  const x = (i: number) => +(i / n * width).toFixed(2)
  const run = (past: boolean, big: boolean) => { let d = ''; for (let i = 0; i <= n; i++) if ((i % major === 0) === big && (at != null && i / n <= at + 1e-6) === past) d += up ? `M${x(i)} ${h}V${big ? 0 : h * .5}` : `M${x(i)} 0V${big ? h : h * .5}`; return d }
</script>
<svg class="ck-svg" viewBox="0 0 {width} {h + 10}" style:width="calc({width}px * var(--d))" style:height="calc({h + 10}px * var(--d))" aria-hidden="true">
  <g transform="translate(0 {up ? 0 : 10})"><path class="h" d={run(false, false) + run(false, true)} /><path class="hh" d={run(true, false) + run(true, true)} />
    {#if at != null}<path class="af" d={up ? `M${at * width} ${h}l-6 10h12z` : `M${at * width} 0l-6 -10h12z`} /><path class="a" d="M{at * width} 0V{h}" />{/if}
    {#each marks as m}<path class="a" d="M{m * width} 0V{h}" />{/each}</g>
</svg>
