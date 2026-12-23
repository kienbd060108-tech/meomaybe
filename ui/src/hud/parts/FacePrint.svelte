<script lang="ts">
  import type { Component } from 'svelte'
  import type { Orient } from '../../lib/gen/Orient'
  import type { FaceProps } from '../../faces/kit/types'
  import { faces } from '../../faces'
  import { extra } from '../../extra'
  import { WIDGET } from '../defaults'
  import { kindOf } from '../kinds.svelte'
  // The real face of a widget, scaled to fit a print. Not a picture of it: the same component the desktop runs.
  let { face, kind, cut = 0, ink, ground, accent, orient = 'horizontal', fill = 0.8, most = 1.4, at = 'center' }: {
    face: string; kind: string; cut?: number; ink: string; ground: string; accent: string; orient?: Orient; fill?: number; most?: number; at?: string
  } = $props()
  const spec = $derived(faces[face]?.kinds[kind] ?? extra[kind])
  let Face = $state.raw<Component<FaceProps>>()
  $effect(() => { let live = true; Face = undefined; spec?.component().then(c => { if (live) Face = c }); return () => { live = false } })
  const w = $derived({ ...WIDGET, id: 'print', kind, face, cut, orient, props: kindOf(kind)?.props ?? {} })
  let W = $state(0), H = $state(0), bw = $state(0), bh = $state(0)
  const s = $derived(bw && bh ? Math.min((W * fill) / bw, (H * fill) / bh, most) : 0)
</script>

<span class="box" inert style:place-items={at} bind:clientWidth={W} bind:clientHeight={H}>
  {#if Face}
    <span class="holder" style:width="{bw * s}px" style:height="{bh * s}px">
      <span class="face" lang="vi" style:--ink={ink} style:--ground={ground} style:--accent={accent} style:--accent2={accent} style:--muted="color-mix(in oklab, {ink} 80%, {ground})" style:--t="1" style:--d="1" style:--al="start"
        style:transform="scale({s})" bind:offsetWidth={bw} bind:offsetHeight={bh}><Face {w} edit={false} set={() => {}} /></span>
    </span>
  {/if}
</span>

<style>
  .box { position: absolute; inset: 0; display: grid; overflow: hidden }
  .holder { position: relative; display: block }
  .face { position: absolute; left: 0; top: 0; display: block; width: max-content; transform-origin: 0 0; color: var(--ink); font-size: 16px; line-height: 1.3; text-align: start; font-synthesis: none }
</style>
