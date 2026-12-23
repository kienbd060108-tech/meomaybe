<script lang="ts">
  import Piece from './Piece.svelte'
  import { burst, disc, path, tone } from './scissors'
  // Weather out of coloured paper.
  let { of, night = false, size }: { of: string; night?: boolean; size: number } = $props()
  const CLOUD = 'M-70 34L-84 14L-72 -8L-48 -14L-38 -38L-10 -48L16 -38L26 -20L50 -24L74 -8L80 16L64 35L10 38Z', DROP = 'M0 -13L8 4L5 13L-5 13L-8 3Z', FLAKE = 'M-11 -4L-3 -4L-4 -12L4 -12L3 -4L12 -3L11 4L3 4L4 12L-4 12L-3 4L-12 4Z'
  const SUN = path(burst(74, 13, 4, .72)), DOTS = tone(-84, -50, 166, 92, 9, 4.4, (_, v) => Math.max(0, v - .3) * 1.3), MOON = 'M14 -66L-26 -54L-56 -20L-58 24L-30 58L14 66L46 50L10 34L-10 4L-8 -32Z'
  const sun = $derived(of === 'clear' || of === 'partly'), cloud = $derived(of !== 'clear' && of !== 'unknown'), wet = $derived(['rain', 'showers', 'drizzle', 'storm', 'sleet'].includes(of)), snow = $derived(of === 'snow' || of === 'sleet')
</script>
<svg class="pc pc-svg" viewBox="-100 -100 200 200" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))" aria-hidden="true">
  {#if sun}<g transform={cloud ? 'translate(30 -32) scale(.86)' : ''}>{#if night}<Piece d={MOON} paper="a" lift={1.6} />{:else}<Piece d={SUN} paper="a" lift={1.6} /><path d={path(disc(40, 11, 2))} fill="var(--w)" opacity=".35" />{/if}</g>{/if}
  {#if cloud}{#if !sun}<g transform="translate(16 -34) scale(.8)"><Piece d={CLOUD} paper="b" lift={1.6} /></g>{/if}<g transform={wet || snow ? 'translate(-2 -10)' : 'translate(-6 26)'}><Piece d={CLOUD} paper="w" dots={DOTS} lift={1.8} /></g>{/if}
  {#if wet}{#each of === 'drizzle' ? [-24, 26] : [-46, -8, 32] as x, i}<g transform="translate({x} {54 + i % 2 * 12}) rotate(14)"><Piece d={DROP} paper="a" lift={1.4} /></g>{/each}{/if}{#if snow}{#each [-36, 2, 40] as x, i}<g transform="translate({x} {58 + i % 2 * 14})"><Piece d={FLAKE} paper="w" lift={1.4} /></g>{/each}{/if}
  {#if of === 'storm'}<g transform="translate(4 52)"><Piece d="M4 -30L-18 8L-2 8L-10 40L20 -4L4 -4L16 -30Z" paper="a" lift={1.6} /></g>{/if}{#if of === 'fog'}<Piece d="M-80 62L70 58L72 70L-78 74ZM-60 82L84 80L82 91L-58 93Z" paper="w" lift={1.4} />{/if}{#if of === 'unknown'}<Piece d={path(disc(60, 10, 3))} paper="w" lift={1.6} />{/if}
</svg>
