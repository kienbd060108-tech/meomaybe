<script lang="ts">
  import Piece from './Piece.svelte'
  import { path } from './scissors'
  // Progress as a cut: scissors run along a dashed line, and what they have passed has come apart.
  let { at, width = 640, paper = 'a' }: { at: number | null; width?: number; paper?: string } = $props()
  const x = $derived(20 + (at ?? 0) * (width - 64)), g = $derived(Math.min(15, x * .06))
  const up = $derived(path([[0, 7 - g], [width * .4, 3 - g * .4], [width - 5, 6], [width, 34], [x, 34], [2, 34 - g]])), down = $derived(path([[3, 34 + g], [x, 34], [width, 34], [width - 7, 62], [width * .55, 65], [0, 60 + g]]))
</script>
<svg class="pc pc-svg" viewBox="0 -14 {width} 96" style:width="calc({width}px * var(--d))" style:height="calc(96px * var(--d))" aria-hidden="true">
  <Piece d={down} {paper} /><Piece d={up} {paper} /><path d="M{x + 40} 34H{width - 10}" stroke="var(--ground)" stroke-width="3" stroke-dasharray="11 8" />
  {#if at != null}<g transform="translate({x} 34)"><g fill="none" stroke="var(--k)" stroke-width="7"><ellipse cx="-44" cy="-17" rx="15" ry="11" transform="rotate(20 -44 -17)" /><ellipse cx="-44" cy="17" rx="15" ry="11" transform="rotate(-20 -44 17)" /></g><path d="M-31 -13L36 9Q44 11 38 4L-22 -19ZM-31 13L36 -9Q44 -11 38 -4L-22 19Z" fill="var(--w)" stroke="var(--k)" stroke-width="3" stroke-linejoin="round" /><circle cx="-5" r="4" fill="var(--k)" /></g>{/if}
</svg>
