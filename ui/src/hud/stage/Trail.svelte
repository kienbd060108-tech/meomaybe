<script lang="ts">
  import Icon from '../parts/Icon.svelte'
  // A still of the pointer trail: the marks it leaves behind the pointer, thinning with age.
  let { kind, amount = 0.5, color = '', close = false }: { kind: string; amount?: number; color?: string; close?: boolean } = $props()
  const tone: Record<string, string> = { petals: '#ffb7c9', sparks: '#ffe39a', bubbles: '#bff2ff', embers: '#ff7a3d', snow: '#ffffff', fireflies: '#e8ff8a', 'neon-ribbon': '#ff5fd2', slash: '#cfeaff', ink: '#17181c', pixel: '#7fe3ff', notes: '#ffd37a' }
  const c = $derived(color || tone[kind] || '#fff')
  const n = $derived(Math.round(5 + amount * 9))
  // Golden-angle scatter: even without looking like a row.
  const dots = $derived(Array.from({ length: n }, (_, i) => {
    const age = (i + 1) / (n + 1), a = i * 2.4
    return { x: 150 - age * 140 + Math.cos(a) * 8, y: 40 + Math.sin(age * 5) * 18 + age * 14 + Math.sin(a) * 9, s: 1 - age * 0.7, a: i * 137.5, o: 1 - age * 0.75 }
  }))
</script>

<svg viewBox={close ? '66 8 96 66' : '0 0 190 90'} fill={c} stroke={c} stroke-width="0" aria-hidden="true">
  {#if kind === 'neon-ribbon' || kind === 'slash'}
    <path d="M8 62C44 24 74 78 108 50 126 34 138 34 150 32L150 36C138 42 128 46 112 60 76 88 46 40 8 62Z" opacity={0.5 + amount * 0.5} /><path d="M30 44C62 26 84 56 118 34" fill="none" stroke-width="1.6" opacity=".7" />
  {:else}{#each dots as d}
    <g transform="translate({d.x} {d.y}) rotate({d.a}) scale({d.s})" opacity={d.o}>
      {#if kind === 'petals'}<path d="M0-9C6-5 6 5 0 9-6 5-6-5 0-9Z" />
      {:else if kind === 'bubbles'}<circle r="8" fill="none" stroke-width="1.8" /><circle cx="-2.6" cy="-2.8" r="1.8" />
      {:else if kind === 'pixel'}<path d="M-6-6H6V6H-6Z" />
      {:else if kind === 'notes'}<g transform="rotate({-d.a})"><ellipse cx="-3" cy="6" rx="4.4" ry="3.4" /><path d="M1 6V-8C4-7 7-5 7-1" fill="none" stroke-width="2" /></g>
      {:else if kind === 'fireflies'}<circle r="9" opacity=".25" /><circle r="3.6" />
      {:else if kind === 'sparks'}<path d="M0-10 2-2 10 0 2 2 0 10-2 2-10 0-2-2Z" />
      {:else if kind === 'snow'}<path d="M0-8V8M-7-4 7 4M-7 4 7-4" stroke-width="2" stroke-linecap="round" />
      {:else if kind === 'ink'}<circle r="11" opacity=".55" /><circle cx="7" cy="4" r="7" opacity=".4" />
      {:else}<circle r="4.4" />{/if}
    </g>
  {/each}{/if}
</svg>
<span class="pointer"><Icon name="cursor-fill" size={26} /></span>

<style>
  svg { position: absolute; inset: 0; width: 100%; height: 100% }
  .pointer { position: absolute; left: 76%; top: 30%; color: #fff; filter: drop-shadow(0 0 1px #000) drop-shadow(0 1px 1px #0008) }
</style>
