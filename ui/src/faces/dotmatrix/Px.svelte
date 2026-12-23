<script lang="ts">
  import { dot } from './dots'
  // Draws rows of `#`, `o`, `.` as lit, accent and unlit dots.
  let { rows, pitch, r = .4, unlit = true }: { rows: string[]; pitch: number; r?: number; unlit?: boolean } = $props()
  const cols = $derived(Math.max(...rows.map(l => l.length)))
  const pick = (c: string) => rows.map((l, y) => [...l].map((k, x) => k === c ? dot(x + .5, y + .5, r) : '').join('')).join('')
</script>
<svg class="dots" viewBox="0 0 {cols} {rows.length}" style:width="calc({cols * pitch}px * var(--d))" style:height="calc({rows.length * pitch}px * var(--d))" aria-hidden="true">
  {#if unlit}<path class="off" d={pick('.')} />{/if}<path class="on" d={pick('#')} /><path class="hot" d={pick('o')} />
</svg>
