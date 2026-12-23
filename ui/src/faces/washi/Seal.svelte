<script lang="ts">
  import { seeded } from '../kit/draw'
  // Carved stone seal in vermilion paste: an uneven block, signs left open, a few spots where the paste did not take.
  let { text, size, seed = 1, open = false, color = 'var(--accent)' }: { text: string; size: number; seed?: number; open?: boolean; color?: string } = $props()
  const id = $props.id()
  const n = $derived(text.length), cols = $derived(n > 2 ? 2 : 1), W = 100, H = $derived(n === 2 ? 178 : n === 3 ? 100 : 100), fs = $derived(cols === 2 ? 43 : n === 2 ? 74 : 76)
  const at = $derived([...text].map((c, i) => cols === 2 ? { c, x: i < 2 ? 72 : 28, y: i % 2 ? 73 : 28 } : { c, x: 50, y: n === 2 ? (i ? 131 : 48) : 50 }))
  const edge = $derived.by(() => { const r = seeded(seed), j = () => (r() - .5) * 5, p: string[] = []; const side = (x0: number, y0: number, x1: number, y1: number) => { for (let i = 0; i < 6; i++) p.push(`${(x0 + (x1 - x0) * i / 6 + j()).toFixed(1)} ${(y0 + (y1 - y0) * i / 6 + j()).toFixed(1)}`) }; side(3, 3, W - 3, 3); side(W - 3, 3, W - 3, H - 3); side(W - 3, H - 3, 3, H - 3); side(3, H - 3, 3, 3); return 'M' + p.join('L') + 'Z' })
  const bare = $derived.by(() => { const r = seeded(seed + 9); let d = ''; for (let i = 0; i < 15; i++) { const x = r() * W, y = r() < .5 ? r() * 9 : H - r() * 9, s = .8 + r() * 2.2; d += `M${x.toFixed(1)} ${y.toFixed(1)}l${s.toFixed(1)} ${(s * .6).toFixed(1)}l${(-s * .7).toFixed(1)} ${s.toFixed(1)}l${(-s).toFixed(1)} ${(-s * .6).toFixed(1)}Z` } return d })
</script>
<svg class="wa-svg seal" viewBox="0 0 {W} {H}" style:width="calc({size}px * var(--d))" style:height="calc({size * H / W}px * var(--d))" aria-hidden="true">
  {#if open}<path d={edge} fill="none" stroke={color} stroke-width="3.6" stroke-linejoin="round" /><g fill={color}>{#each at as g}<text x={g.x} y={g.y} font-size={fs}>{g.c}</text>{/each}</g>
  {:else}<mask id="s{id}"><rect x="-6" y="-6" width={W + 12} height={H + 12} fill="#fff" />{#each at as g}<text x={g.x} y={g.y} font-size={fs} fill="#000">{g.c}</text>{/each}<path d={bare} fill="#000" /></mask><path d={edge} fill={color} mask="url(#s{id})" />{/if}
</svg>
<style> text { font-family: 'Washi Kanji', serif; font-weight: 700; text-anchor: middle; dominant-baseline: central; } </style>
