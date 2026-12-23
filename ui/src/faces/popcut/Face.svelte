<script lang="ts">
  import { polar } from '../kit/draw'
  import Piece from './Piece.svelte'
  import { disc, path, tone } from './scissors'
  // A paper clock: every part is a separate cut, so the hands throw a shadow on the dial.
  let { h, m, size, paper = 'w', hand = 'k', other = 'a', full = false, seed = 1 }: { h: number; m: number; size: number; paper?: string; hand?: string; other?: string; full?: boolean; seed?: number } = $props()
  const dial = $derived(path(disc(100, 22, seed))), back = $derived(path(disc(110, 13, seed + 4)))
  const DOTS = tone(-104, -104, 208, 208, 9, 4.4, (u, v) => Math.max(0, (u + v) / 2 - .42) * 1.7)
</script>
<svg class="pc pc-svg" viewBox="-116 -116 232 232" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))" aria-hidden="true">
  <Piece d={back} paper={other} /><Piece d={dial} {paper} dots={DOTS} />
  {#if full}{#each [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as n, i}{const p = $derived(polar(0, 0, 80, i * 30))}{#if i % 3}<path d={path(disc(5, 5, i))} transform="translate({p[0]} {p[1]})" fill="var(--k)" />{:else}<text x={p[0]} y={p[1]} font-size="25" fill="var(--k)">{n}</text>{/if}{/each}{:else}{#each [0, 90, 180, 270] as a}<path d="M-4 -90L5 -91L3 -74L-3 -75Z" transform="rotate({a})" fill={paper === 'k' ? 'var(--w)' : 'var(--k)'} />{/each}{/if}
  <g transform="rotate({(h % 12 + m / 60) * 30})"><Piece d="M-8 15L-9 -40L1 -58L9 -39L7 14Z" paper={hand} /></g><g transform="rotate({m * 6})"><Piece d="M-5 20L-7 -70L1 -88L6 -69L5 19Z" paper={full ? other : hand} /></g><path d={path(disc(8, 7, 3))} fill={full ? 'var(--accent2)' : 'var(--ground)'} />
</svg>
