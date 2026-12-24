<script lang="ts">
  import type { Taskbar } from '../../lib/gen/Taskbar'
  import { asset } from '../../lib/api'
  import MiniBar from '../stage/MiniBar.svelte'
  // A corner of the screen with the bar in it. `span` is how many real pixels the print shows across.
  let { bar, thumb = '', span = 400, zoom = 1.7 }: { bar: Taskbar; thumb?: string; span?: number; zoom?: number } = $props()
  let w = $state(0), h = $state(0)
  const s = $derived(w / span)
  const from = $derived(({ bottom: '50% 100%', top: '50% 0%', left: '0% 60%', right: '100% 60%' })[bar.edge])
</script>

<span class="shot" bind:clientWidth={w} bind:clientHeight={h}>
  {#if thumb}<img src={asset(thumb)} alt="" loading="lazy" decoding="async" style:transform="scale({zoom})" style:transform-origin={from} />{/if}
  {#if bar.enabled && bar.draw && bar.edge === 'bottom'}<img class="drawn" src={asset(`/data/bar/${bar.draw}.webp`)} alt="" loading="lazy" decoding="async" style:transform="scale({zoom})" style:transform-origin={from} />
  {:else if w && bar.enabled}<span class="world" inert style:width="{span}px" style:height="{h / s}px" style:transform="scale({s})"><MiniBar {bar} tiny /></span>{/if}
</span>

<style>
  .shot { position: absolute; inset: 0; overflow: hidden; background: #22252a }
  .drawn { position: absolute; left: 0; bottom: 0; width: 100%; height: auto }
  .world { position: absolute; left: 0; top: 0; transform-origin: 0 0 }
</style>
