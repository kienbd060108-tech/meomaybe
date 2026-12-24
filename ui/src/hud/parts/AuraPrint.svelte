<script lang="ts">
  import { asset } from '../../lib/api'
  import type { Preset } from '../auras.svelte'
  let { preset, thumb = '' }: { preset: Preset; thumb?: string } = $props()
</script>

<span>{#if thumb}<img src={asset(thumb)} alt="" loading="lazy" decoding="async" />{/if}<img src={asset(`/data/aura/thumbs/${preset.id}.webp`)} alt="" loading="lazy" decoding="async" /></span>

<style>
  span { position: absolute; inset: 0; background: #22252a }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
</style>
