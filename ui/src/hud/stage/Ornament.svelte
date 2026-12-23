<script lang="ts">
  // Miniature of crates/paint/src/ornament. Grows from one end of a bar: the end is at x=24, its top at y=50, its bottom at y=94; the other end is the mirror image.
  let { kind, color }: { kind: string; color: string } = $props()
  const own: Record<string, string> = {
    'sakura-branch': '#ffb7c9', maple: '#e2592f', 'gothic-thorns': '#a59488', 'filigree-vine': '#d7b36a', 'katana-slash': '#bfe6ff', speedline: '#f2f2ee', lightning: '#8fd8ff', embers: '#ff7a3d', crystal: '#c9b6ff', 'neon-circuit': '#2fe3ff',
    'rune-ring': '#e0bd74', 'sound-wave': '#ffb35c', constellation: '#dbe4ff', chequer: '#f2f2ee', carbon: '#8a9099', 'blood-drip': '#b3142a', 'dragon-scale': '#3fae8a', bubbles: '#bff2ff', 'ink-splash': '#1a1c20', paw: '#f0c9a8',
  }
  const c = $derived(color.toLowerCase() === '#ffffff' ? own[kind] ?? color : color)
  const flowers = [[16, 46, 11], [46, 33, 13], [84, 37, 10], [112, 45, 8], [8, 72, 8]]
  const stars = [[8, 66, 2.4], [26, 34, 3.4], [52, 42, 2], [70, 20, 3], [98, 36, 2.4], [122, 24, 2], [14, 90, 2]]
  const drops = [[14, 78, 9], [30, 40, 7], [50, 44, 4.5], [42, 24, 4], [74, 36, 6], [96, 42, 3.4], [6, 56, 4], [64, 18, 2.6]]
</script>

<svg viewBox="0 0 150 100" fill="none" stroke={c} stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if kind === 'sakura-branch'}
    <path d="M22 96C12 80 10 62 26 48 44 34 70 42 122 46M30 46C32 34 26 26 20 20M66 41C76 34 80 26 94 22M12 74C4 72 2 66 2 60" stroke="#6b4a44" stroke-width="2.6" />
    {#each flowers as [x, y, r]}
      <g transform="translate({x} {y}) scale({r / 10})" stroke="none" fill={c}>
        {#each [0, 72, 144, 216, 288] as a}<path d="M0 0C-6-4-6-11-1.6-12L0-10.4 1.6-12C6-11 6-4 0 0Z" transform="rotate({a})" />{/each}<circle r="2.2" fill="#c04a6a" />
      </g>
    {/each}
    <g stroke="none" fill={c}><circle cx="20" cy="18" r="3.4" /><circle cx="96" cy="21" r="3" /></g>
  {:else if kind === 'maple'}
    <path d="M20 96C14 76 20 56 44 48 70 40 96 46 124 44M44 48C46 36 54 28 64 24" stroke="#5b3a2e" stroke-width="2.2" />
    {#each [[14, 62, 1, -20], [44, 38, 1.25, 10], [70, 22, 0.9, 35], [92, 40, 1, -12], [122, 40, 0.7, 24]] as [x, y, s, r]}<path stroke="none" fill={c} transform="translate({x} {y}) rotate({r}) scale({s})" d="M0 10 .8 5 7 7 5.4 4 11 1 8.6 0 10-5 6-4 5-6.4 2-2 3-10 1-8.6 0-13-1-8.6-3-10-2-2-5-6.4-6-4-10-5-8.6 0-11 1-5.4 4-7 7-.8 5Z" />{/each}
  {:else if kind === 'katana-slash'}
    <g stroke="none" fill={c}><path d="M0 98C28 58 84 34 150 28 92 42 44 64 0 98Z" /><path d="M10 100C44 72 82 58 128 54 86 62 50 78 10 100Z" opacity=".6" /><path d="M2 70C16 50 40 34 66 26 42 38 20 52 2 70Z" opacity=".45" /></g>
  {:else if kind === 'gothic-thorns'}
    <path d="M20 98C6 84 8 60 28 50 48 41 58 56 76 48 92 41 104 44 134 48" stroke-width="2.6" /><path d="M14 84C2 70 14 44 36 40 52 37 60 44 70 38" opacity=".7" />
    <g stroke="none" fill={c}><path d="M12 70 0 64 13 62ZM22 53 16 38 30 48ZM46 46 50 32 55 49ZM76 48 82 34 86 45ZM104 44 112 33 113 46ZM40 39 38 26 47 38ZM17 90 4 94 13 82Z" /></g>
  {:else if kind === 'filigree-vine'}
    <path d="M20 96C8 80 8 58 26 48 46 37 54 56 42 58 34 59 34 48 42 48M42 46C58 34 78 36 84 46 88 54 78 58 76 50M80 42C92 34 108 38 112 46 115 52 107 55 106 49M110 44C120 40 130 44 142 46M20 60C10 54 6 44 12 36 18 30 26 36 20 42M58 38C58 28 66 22 74 26 80 30 74 36 70 32" stroke-width="2" /><g fill={c} stroke="none"><circle cx="42" cy="53" r="2" /><circle cx="78" cy="50" r="2" /><path d="M12 36C6 28 8 20 14 16 18 24 18 30 12 36ZM74 26C74 18 80 12 88 12 88 20 82 26 74 26Z" /></g>
  {:else if kind === 'blood-drip'}
    <path stroke="none" fill={c} d="M22 48H140C136 52 132 52 130 56 129 62 126 62 125 56 122 51 112 52 108 54 104 58 106 74 102 75 98 74 101 58 96 54 90 51 84 53 82 57 79 66 82 88 77 90 72 88 75 66 71 58 66 52 60 53 57 56 54 62 56 70 53 71 49 70 52 60 46 55 42 53 38 56 37 62 36 76 38 97 32 98 26 97 29 74 26 62 24 56 22 54 22 48Z" />
  {:else if kind === 'neon-circuit'}
    <path d="M24 60H10L2 50M24 72H4M24 84H12L4 94M34 50V38L44 28H70M50 50V42L58 36H96L104 28M72 50V46H118" /><g fill={c} stroke="none"><circle cx="2" cy="49" r="3" /><circle cx="4" cy="95" r="3" /><circle cx="72" cy="28" r="3" /><circle cx="105" cy="27" r="3" /><circle cx="120" cy="46" r="3" /><path d="M0 69h7v6h-7z" /></g>
  {:else if kind === 'speedline'}
    <g stroke="none" fill={c}><path d="M150 50 0 45 10 49ZM110 58 0 56 18 60ZM130 88 4 84 20 91ZM90 78 0 74 14 80ZM70 68 6 66 16 70Z" /></g>
  {:else if kind === 'lightning'}
    <path d="M22 98 8 78 18 74 4 52 16 50 10 30M24 52 40 44 38 36 58 40 56 30 84 40 84 32 118 44" stroke-width="2.4" /><path d="M16 50 30 32 28 24 40 14M84 40 98 26 108 28" opacity=".6" />
  {:else if kind === 'embers'}
    <path stroke="none" fill={c} d="M20 98C4 84 2 66 14 50 14 60 20 62 22 58 16 42 28 28 36 18 34 32 46 34 44 48 52 44 52 36 50 30 62 38 62 48 72 50 78 46 78 40 76 36 86 42 90 50 104 50L24 54Z" /><path stroke="none" fill="#fff" opacity=".35" d="M22 92C12 80 14 68 20 62 26 66 32 58 34 46 42 54 40 56 40 56L26 58Z" />
  {:else if kind === 'crystal'}
    <g fill={c} fill-opacity=".3"><path d="M22 96 6 66 14 40 28 52 34 80Z" /><path d="M26 74 24 34 36 14 46 32 44 60Z" /><path d="M44 58 52 34 62 28 68 40 60 54Z" /><path d="M66 52 78 38 86 42 82 52Z" /></g><path d="M14 40 20 70 22 96M36 14 36 50 26 74M62 28 58 46 44 58" opacity=".8" />
  {:else if kind === 'rune-ring'}
    <circle cx="24" cy="66" r="30" /><circle cx="24" cy="66" r="22" /><circle cx="24" cy="66" r="9" /><path d="M24 44 43 77H5ZM24 88 5 55H43Z" opacity=".75" />
    {#each [0, 45, 90, 135, 180, 225, 270, 315] as a}<path transform="rotate({a} 24 66)" d="M22 42V37L26 40M26 42V38" stroke-width="1.2" />{/each}<path d="M54 50H110M116 50h6M128 50h3" opacity=".6" />
  {:else if kind === 'sound-wave'}
    {#each [8, 20, 13, 28, 38, 24, 32, 18, 26, 12, 20, 9, 14, 6, 9, 4] as h, i}<path d="M{8 + i * 8} {50 - h}V50" stroke-width="3.4" opacity={1 - i * 0.045} />{/each}
  {:else if kind === 'constellation'}
    <path d="M14 90 8 66 26 34 52 42 70 20 98 36 122 24M52 42 24 60" stroke-width=".9" opacity=".7" /><g fill={c} stroke="none">{#each stars as [x, y, r]}<path transform="translate({x} {y}) scale({r / 2})" d="M0-5 1-1 5 0 1 1 0 5-1 1-5 0-1-1Z" />{/each}</g>
  {:else if kind === 'chequer'}
    <g stroke="none" fill={c}>{#each { length: 9 } as _, i}{#each { length: 5 } as _, j}{#if (i + j) % 2 === 0}<path opacity={1 - i * 0.1} transform="skewX(-10)" d="M{26 + i * 9} {50 + j * 9}h9v8.8h-9z" />{/if}{/each}{/each}</g>
  {:else if kind === 'carbon'}
    <g stroke-width="3.4" opacity=".75">{#each { length: 9 } as _, i}<path opacity={1 - i * 0.1} d="M{26 + i * 9} 94 {34 + i * 9} 50M{34 + i * 9} 94 {26 + i * 9} 50" />{/each}</g>
  {:else if kind === 'dragon-scale'}
    {#each { length: 8 } as _, i}{#each { length: 4 } as _, j}<path fill={c} fill-opacity={0.55 - i * 0.05} opacity={1 - i * 0.1} d="M{20 + i * 12 + (j % 2) * 6} {54 + j * 11}c0 7 4 11 6 13 2-2 6-6 6-13-3-4-9-4-12 0Z" />{/each}{/each}
  {:else if kind === 'bubbles'}
    {#each drops as [x, y, r]}<circle cx={x} cy={y} r={r * 1.15} fill={c} fill-opacity=".16" /><path d="M{x - r * 0.65} {y}A{r * 0.7} {r * 0.7} 0 0 1 {x} {y - r * 0.65}" />{/each}
  {:else if kind === 'ink-splash'}
    <g stroke="none" fill={c}><path d="M18 98C2 86 4 64 14 54 8 48 6 40 12 40 20 40 20 48 28 48 40 46 42 30 50 32 57 34 48 46 58 48 76 50 88 42 96 46 104 50 88 52 70 53L26 56Z" /><circle cx="60" cy="24" r="4" /><circle cx="72" cy="34" r="2.6" /><circle cx="28" cy="26" r="3.4" /><circle cx="110" cy="40" r="2.4" /></g>
  {:else if kind === 'paw'}
    {#each [[20, 36, 1.2, -20], [52, 24, 1, 16], [82, 38, 0.8, -8], [106, 28, 0.62, 14]] as [x, y, s, r]}<g transform="translate({x} {y}) rotate({r}) scale({s})" stroke="none" fill={c}><path d="M0-1C7-1 10 6 8 10 5 13 3 10 0 10-3 10-5 13-8 10-10 6-7-1 0-1Z" /><ellipse cx="-9" cy="-3" rx="3" ry="4.4" /><ellipse cx="-3.4" cy="-8" rx="3" ry="4.6" /><ellipse cx="3.4" cy="-8" rx="3" ry="4.6" /><ellipse cx="9" cy="-3" rx="3" ry="4.4" /></g>{/each}
  {/if}
</svg>

<style>svg { width: 100%; height: 100%; display: block; overflow: visible }</style>
