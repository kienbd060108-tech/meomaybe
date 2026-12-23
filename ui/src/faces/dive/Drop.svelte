<script lang="ts">
  import type { Snippet } from 'svelte'
  // A drop of water lying on the glass. It is a lens: dark where the light enters, a bright crescent opposite.
  let { size, seed = 0, full = 0, children }: { size: number; seed?: number; full?: number; children?: Snippet } = $props()
  const id = $props.id()
  const SHAPES = ['M0 -98C56 -99 97 -54 98 -2C99 56 55 97 2 98C-56 99 -98 56 -98 0C-98 -56 -54 -97 0 -98Z', 'M4 -97C60 -94 96 -58 97 -6C99 50 62 99 6 98C-54 97 -99 60 -97 2C-95 -58 -50 -100 4 -97Z', 'M-6 -96C48 -101 99 -62 98 -4C97 58 52 95 -2 97C-60 99 -96 50 -98 -4C-99 -52 -60 -92 -6 -96Z']
  const d = $derived(SHAPES[seed % 3])
</script>
<div class="di drop" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))"><svg class="di-svg" viewBox="-100 -100 200 200" aria-hidden="true">
    <defs><radialGradient id="b{id}" cx=".42" cy=".36" r=".68"><stop offset="0" stop-color="var(--accent)" stop-opacity=".16" /><stop offset=".62" stop-color="var(--accent)" stop-opacity=".24" /><stop offset=".9" stop-color="var(--accent)" stop-opacity=".6" /><stop offset="1" stop-color="var(--accent)" stop-opacity=".85" /></radialGradient><linearGradient id="t{id}" x2="1" y2="1"><stop offset="0" stop-color="#001a22" stop-opacity=".55" /><stop offset=".5" stop-color="#001a22" stop-opacity="0" /></linearGradient><linearGradient id="c{id}" x2="1" y2="1"><stop offset=".55" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#fff" stop-opacity=".95" /></linearGradient><clipPath id="k{id}"><path {d} /></clipPath></defs>
    <path {d} transform="translate(7 12)" fill="#000" opacity=".28" /><path {d} fill="var(--ground)" opacity=".5" /><path {d} fill="url(#b{id})" /><path {d} fill="url(#t{id})" />
    {#if full}<g clip-path="url(#k{id})"><path d="M-100 {98 - 196 * full}Q-50 {92 - 196 * full} 0 {98 - 196 * full}T100 {98 - 196 * full}V100H-100Z" fill="var(--accent)" opacity=".5" /></g>{/if}
    <path d="M84 6C82 56 48 84 4 86C44 74 70 48 84 6Z" fill="url(#c{id})" /><path {d} fill="none" stroke="url(#c{id})" stroke-width="2.4" transform="scale(.985)" /><path d="M-70 -34C-64 -56 -48 -70 -28 -76C-40 -62 -52 -50 -58 -32C-62 -26 -71 -27 -70 -34Z" fill="#fff" opacity=".9" /><circle cx="-14" cy="-79" r="4" fill="#fff" opacity=".85" />
  </svg><div>{@render children?.()}</div></div>
<style> .drop { position: relative; flex: none; writing-mode: horizontal-tb; color: var(--ink); } svg { width: 100%; height: 100%; } .drop > div { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; text-align: center; } </style>
