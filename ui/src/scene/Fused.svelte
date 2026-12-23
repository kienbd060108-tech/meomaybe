<script lang="ts">
  // Lumen's liquid glass: panes that touch run into each other like drops. A blur and a hard threshold on their mask do the melting.
  import type { Plates } from './plates.svelte'
  let { plates, s, width, height }: { plates: Plates; s: number; width: number; height: number } = $props()
  const id = $props.id()
  const list = $derived([...plates.values()])
  const r = $derived(26 * s), melt = $derived(11 * s)
</script>
{#if list.length}
  <svg class="fused" {width} {height} aria-hidden="true">
    <defs>
      <filter id="{id}g" x="0" y="0" {width} {height} filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation={melt} /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12" /></filter>
      <mask id="{id}m" maskUnits="userSpaceOnUse" x="0" y="0" {width} {height}><g filter="url(#{id}g)">{#each list as p}<rect x={p.x} y={p.y} width={p.w} height={p.h} rx={r} fill="#fff" />{/each}</g></mask>
    </defs>
  </svg>
  <div class="glass" style:mask="url(#{id}m)" style:--g={list[0].ground}></div>
  <svg class="fused" {width} {height} aria-hidden="true" style:color={list[0].ink}>
    <defs><filter id="{id}r" x="0" y="0" {width} {height} filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation={melt} /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12" result="a" /><feMorphology operator="erode" radius={Math.max(.8, s)} result="b" /><feComposite in="a" in2="b" operator="out" /></filter></defs>
    <g filter="url(#{id}r)" opacity=".32">{#each list as p}<rect x={p.x} y={p.y} width={p.w} height={p.h} rx={r} fill="currentColor" />{/each}</g>
  </svg>
{/if}
<style>
  .fused, .glass { position: absolute; inset: 0; pointer-events: none; }
  .glass { backdrop-filter: blur(20px) saturate(1.45) brightness(1.04); background: color-mix(in srgb, var(--g) 34%, transparent); }
</style>
