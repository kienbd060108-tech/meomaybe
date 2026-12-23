<script lang="ts">
  import { eyes } from '../art'
  let { art }: { art: string } = $props()
  const e = $derived(eyes.find(x => x.id === art) ?? eyes[0])
  const id = $props.id()
</script>

<svg viewBox="0 0 260 60" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <radialGradient id="{id}i" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color={e.iris} /><stop offset=".62" stop-color={e.deep} /><stop offset="1" stop-color="#05060a" /></radialGradient>
    <clipPath id="{id}c"><path d="M14 34C24 14 52 8 78 16 90 20 98 28 102 36 84 50 38 54 14 34Z" /></clipPath>
  </defs>
  {#snippet eye()}
    <g clip-path="url(#{id}c)">
      <path d="M0 0H120V60H0Z" fill="#eef3f8" /><path d="M0 0H120V22C80 12 40 14 0 32Z" fill="#8b97a8" opacity=".55" />
      <ellipse cx="60" cy="32" rx="18" ry="21" fill="url(#{id}i)" /><ellipse cx="60" cy="31" rx="6" ry="9" fill="#04050a" />
      <circle cx="53" cy="23" r="5" fill="#fff" /><circle cx="67" cy="41" r="2.4" fill="#fff" opacity=".8" />
    </g>
    <path d="M6 38C18 12 52 4 80 13 92 17 101 26 106 36 96 27 86 22 74 20 48 14 26 20 14 34Z" fill="#090a10" />
    <path d="M26 44C44 54 76 52 96 40" fill="none" stroke="#090a10" stroke-width="1.6" />
  {/snippet}
  {@render eye()}
  <g transform="matrix(-1 0 0 1 260 0)">{@render eye()}</g>
</svg>

<style>svg { width: 100%; height: 100%; display: block }</style>
