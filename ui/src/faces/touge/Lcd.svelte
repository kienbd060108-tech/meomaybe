<script lang="ts">
  // Leaning LCD segments with the unlit ones faintly visible, like an eighties digital dash.
  let { at, n = 40, red = .85, width = 400 }: { at: number | null; n?: number; red?: number; width?: number } = $props()
  const lit = $derived(Math.round((at ?? 0) * n))
  const run = (a: number, b: number) => { let d = ''; const s = width / n; for (let i = a; i < b; i++) d += `M${(i * s + 5).toFixed(1)} 0H${((i + .72) * s + 5).toFixed(1)}l-5 26H${(i * s).toFixed(1)}Z`; return d }
</script>
<svg class="tg-svg" viewBox="0 0 {width + 5} 26" style:width="calc({width + 5}px * var(--d))" style:height="calc(26px * var(--d))" aria-hidden="true"><path d={run(0, n)} fill="var(--ink)" opacity=".12" /><path d={run(0, Math.min(lit, Math.round(red * n)))} fill="var(--ink)" />{#if lit > red * n}<path d={run(Math.round(red * n), lit)} fill="var(--accent)" />{/if}</svg>
