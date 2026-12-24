<script lang="ts">
  import type { Rim } from '../../lib/gen/Rim'
  /** `line(by)` is the outline, moved inwards. */
  let { w, h, rim, line }: { w: number; h: number; rim: Rim; line: (by: number) => string } = $props()
  const id = $props.id()
</script>

<svg class="rim" width={w} height={h} fill="none" stroke="url(#{id}g)" stroke-width={rim.width} opacity={rim.opacity} aria-hidden="true">
  <defs>
    <linearGradient id="{id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={rim.style === 'gradient' ? w : 0} y2={rim.style === 'gradient' ? 0 : h}>
      <stop offset="0" stop-color={rim.color} /><stop offset="1" stop-color={rim.style === 'gradient' || rim.style === 'filigree' ? rim.color2 : rim.color} stop-opacity={['gradient', 'filigree', 'notched'].includes(rim.style) ? 1 : 0.35} />
    </linearGradient>
    {#if rim.style === 'brush'}<filter id="{id}b"><feTurbulence type="fractalNoise" baseFrequency=".035 .3" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="5" /></filter>{/if}
  </defs>
  {#if rim.style === 'glow'}<path d={line(rim.width / 2)} stroke-width={rim.width * 4} opacity={0.25 + rim.glow * 0.5} style="filter:blur({3 + rim.glow * 5}px)" />{/if}
  <path d={line(rim.width / 2)} stroke-dasharray={rim.style === 'notched' ? '58 10 14 10' : undefined} filter={rim.style === 'brush' ? `url(#${id}b)` : undefined} />
  {#if rim.style === 'double'}<path d={line(rim.width / 2 + 4)} opacity=".6" />{/if}
  {#if rim.style === 'filigree'}
    {#each [`translate(3 3)`, `translate(${w - 3} 3) scale(-1 1)`, `translate(3 ${h - 3}) scale(1 -1)`, `translate(${w - 3} ${h - 3}) scale(-1 -1)`] as at}
      <path transform={at} d="M4 22C4 10 10 4 24 4M4 14C10 14 14 10 14 4M24 4C34 4 34 13 28 13 24 13 24 8 28 8M24 4C40 2 52 10 64 4 60 12 50 12 44 7" stroke-width="1.3" />
    {/each}
  {/if}
</svg>

<style>.rim { position: absolute; inset: 0; overflow: hidden; pointer-events: none }</style>
