<script lang="ts">
  import { asset } from '../../lib/api'
  import FacePrint from './FacePrint.svelte'
  import { item } from '../core.svelte'
  import type { Family } from '../families'
  // A widget photographed on its family's paper, or on the wallpaper it was drawn for.
  let { family, kind, cut = 0, fill = 0.78, most = 1.4 }: { family: Family; kind: string; cut?: number; fill?: number; most?: number } = $props()
  const thumb = $derived(family.item ? item(family.item)?.thumb : '')
</script>
<span class="paper" style:background={family.bg}>{#if thumb}<img src={asset(thumb)} alt="" />{/if}<FacePrint face={family.id} {kind} {cut} ink={family.ink} ground={family.bg} accent={family.accent} {fill} {most} /></span>
<style>.paper { position: absolute; inset: 0; isolation: isolate } img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }</style>
