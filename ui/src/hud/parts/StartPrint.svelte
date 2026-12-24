<script lang="ts">
  import type { Look } from '../../lib/gen/Look'
  import { asset } from '../../lib/api'
  import StartView from '../stage/StartView.svelte'
  import type { StartKind } from '../starts.svelte'
  let { kind, look, thumb }: { kind: StartKind; look: Look; thumb: string } = $props()
  let w = $state(0), h = $state(0)
  const s = $derived(h / 830)
</script>

<span bind:clientWidth={w} bind:clientHeight={h}>{#if thumb}<img src={asset(thumb)} alt="" loading="lazy" />{/if}
  {#if h}<i style:transform="translateX(-50%) scale({s})" ><StartView look={{ ...look, start: kind.start }} wall={thumb} /></i>{/if}</span>

<style>
  span { position: absolute; inset: 0; overflow: hidden; background: #22252a }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(.75) }
  i { position: absolute; left: 50%; bottom: 0; transform-origin: 50% 100%; font-style: normal; display: block }
</style>
