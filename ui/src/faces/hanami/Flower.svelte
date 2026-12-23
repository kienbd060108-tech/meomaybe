<script lang="ts">
  import { petal } from './ink'
  // Drawn inside an <svg>. `open` false leaves a closed bud.
  let { x = 0, y = 0, r, open = true, turn = 0, fill = 'var(--petal, #ffd3df)' }: { x?: number; y?: number; r: number; open?: boolean; turn?: number; fill?: string } = $props()
  const d = $derived(petal(r))
</script>
<g transform="translate({x} {y}) rotate({turn})">
  {#if open}{#each [0, 72, 144, 216, 288] as a}<path {d} transform="rotate({a})" {fill} stroke="color-mix(in oklab, var(--accent) 60%, transparent)" stroke-width={r * .035} />{/each}
    <circle r={r * .13} fill="var(--accent)" />{#each [0, 72, 144, 216, 288] as a}<path d="M0 0V{-r * .42}" transform="rotate({a + 36})" stroke="var(--accent)" stroke-width={r * .045} /><circle cy={-r * .46} r={r * .055} transform="rotate({a + 36})" fill="var(--accent)" />{/each}
  {:else}<path d={petal(r * .8)} fill="var(--accent)" /><path d={petal(r * .6)} fill={fill} opacity=".5" transform="rotate(16)" /><circle r={r * .17} fill="var(--accent)" />{/if}
</g>
