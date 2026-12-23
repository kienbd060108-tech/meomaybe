<script lang="ts">
  import { dot } from './dots'
  // `n` dots in rows of `cols`; the first `lit` are on, `hot` is the one in colour. A hundred dots make a percentage you can count.
  let { n = 100, cols = 25, lit, hot = -1, pitch = 11, r = .36, down = false }: { n?: number; cols?: number; lit: number; hot?: number; pitch?: number; r?: number; down?: boolean } = $props()
  const rows = $derived(Math.ceil(n / cols))
  const at = (i: number) => down ? dot(Math.floor(i / rows) + .5, i % rows + .5, r) : dot(i % cols + .5, Math.floor(i / cols) + .5, r)
  const run = (a: number, b: number) => { let d = ''; for (let i = a; i < b; i++) if (i !== hot) d += at(i); return d }
</script>
<svg class="dots" viewBox="0 0 {cols} {rows}" style:width="calc({cols * pitch}px * var(--d))" style:height="calc({rows * pitch}px * var(--d))" aria-hidden="true">
  <path class="off" d={run(Math.max(0, lit), n)} /><path class="on" d={run(0, lit)} />{#if hot >= 0 && hot < n}<path class="hot" d={at(hot)} />{/if}
</svg>
