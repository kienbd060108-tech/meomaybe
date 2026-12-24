<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Taskbar } from '../../lib/gen/Taskbar'
  import { asset } from '../../lib/api'
  import { artOf } from '../art'
  import { corners, flush, outline } from './geometry'
  import Eyes from './Eyes.svelte'
  import Ornament from './Ornament.svelte'

  let { bar, ends = [true, true], grow = false, still = false, children }: { bar: Taskbar; ends?: [boolean, boolean]; grow?: boolean; still?: boolean; children: Snippet } = $props()
  let w = $state(0), h = $state(0)
  const upright = $derived(bar.edge === 'left' || bar.edge === 'right')
  const thick = $derived(upright ? w : h)
  const m = $derived(bar.material)
  const rim = $derived(bar.rim)
  const cut = $derived(bar.shape === 'bevel')
  const round = $derived(corners(bar, thick))
  const shape = $derived(outline(w, h, round, cut))
  const art = $derived(m.kind === 'image' || m.kind === 'anim' ? m.art.startsWith('file:') ? { src: m.art.slice(5) } : artOf(m.art) : undefined)
  const see = $derived(`${Math.round(m.opacity * 100)}%`)
  const line = (by: number) => outline(w, h, round.map(r => Math.max(0, r - by)) as [number, number, number, number], cut, flush(bar, by))
  const id = $props.id()
</script>

<div class={['plate', { grow }]} bind:clientWidth={w} bind:clientHeight={h}>
  {#if w && m.kind !== 'clear'}
    <div class="stuff {m.kind}" style:clip-path="path('{shape}')">
      {#if art}
        <img src={asset(art.src)} alt="" style:object-fit={m.fit === 'stretch' ? 'fill' : m.fit === 'contain' ? 'contain' : m.fit === 'center' ? 'none' : 'cover'}
          style:object-position="{m.posX * 100}% {m.posY * 100}%" style:transform="scale({m.zoom})" style:filter="brightness({m.brightness})" style:opacity={m.opacity} />
      {:else}
        <i style:background="linear-gradient(90deg, color-mix(in srgb, {m.color} {see}, transparent), color-mix(in srgb, {m.color2 || m.color} {see}, transparent))"></i>
        {#if m.kind === 'eyes'}<div class="eyes" style:filter="brightness({m.brightness})"><Eyes art={m.art} /></div>{/if}
      {/if}
    </div>
  {/if}
  {#if bar.visualizer > 0}
    <!-- Real sound only arrives on the desktop; here the bars rest on their base line. -->
    <div class="sound" style:clip-path="path('{shape}')">{#each { length: Math.min(90, Math.floor(w / 14)) } as _}<b style:background={bar.indicator.color} style:opacity={0.3 + bar.visualizer * 0.5}></b>{/each}</div>
  {/if}
  {#if w && rim.style !== 'none'}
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
  {/if}
  {#if bar.ornament.kind && !upright}
    {const s = $derived(thick / 44)}
    {#each ends as show, i}
      {#if show}<div class={['ornament', { mirror: i === 1, flip: bar.edge === 'top' }]} style:width="{150 * s}px" style:height="{100 * s}px" style:--dx="{-24 * s}px" style:--dy="{-50 * s}px" style:opacity={bar.ornament.opacity}><Ornament kind={bar.ornament.kind} color={bar.ornament.color} /></div>{/if}
    {/each}
  {/if}
  <div class={['inside', { still }]}>{@render children()}</div>
</div>

<style>
  .plate { position: relative; display: flex; flex-direction: inherit; align-items: stretch; flex: none }
  .plate.grow { flex: 1 1 auto; align-self: stretch }
  .stuff, .rim, .sound { position: absolute; inset: 0 }
  .stuff i, .stuff img, .eyes { position: absolute; inset: 0; width: 100%; height: 100% }
  .glass, .eyes { backdrop-filter: blur(9px) saturate(1.35) }
  .acrylic { backdrop-filter: blur(26px) saturate(1.25) }
  .stuff .eyes { inset: 3px 0; height: auto; backdrop-filter: none }
  .rim { overflow: hidden; pointer-events: none }
  .sound { display: flex; align-items: flex-end; gap: 6px; padding: 0 12px 3px }
  .sound b { flex: 1; height: 3px; border-radius: 1px }
  .ornament { position: absolute; left: var(--dx); top: var(--dy); pointer-events: none }
  .ornament.mirror { left: auto; right: var(--dx); transform: scaleX(-1) }
  .ornament.flip { top: auto; bottom: var(--dy); transform: scaleY(-1) }
  .ornament.flip.mirror { transform: scale(-1) }
  .inside { position: relative; display: flex; align-items: stretch; flex: 1; min-width: 0; flex-direction: inherit }
</style>
