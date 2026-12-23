<script lang="ts">
  import { parts } from './orn'
  let { d, fill }: { d: string; fill: string } = $props()
</script>
<g {fill}>{#each parts(d) as p}<path d={p} />{/each}</g>
