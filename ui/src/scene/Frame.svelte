<script lang="ts">
  // One widget on the desktop: finds its face, puts it at its anchor, picks ink that reads on the picture behind it.
  import type { Component } from 'svelte'
  import { fade } from 'svelte/transition'
  import type { Palette } from '../lib/gen/Palette'
  import type { Filter } from '../lib/gen/Filter'
  import type { Widget } from '../lib/gen/Widget'
  import { faces } from '../faces'
  import { extra } from '../extra'
  import type { Plates } from './plates.svelte'
  import { useFont } from '../faces/kit/fonts'
  import type { FaceProps } from '../faces/kit/types'
  import { effect as wear } from './effects.svelte'
  import { contrast, lum, region, rgb, veilFor, type Tone } from './tone'
  import { place, type Area } from './place'

  let { w, area, scale, palette, filter, tone, picture, edit, live, held, selected = false, onpick, set, plane = 'back', plates }: {
    w: Widget; area: Area; scale: number; palette: Palette; filter: Filter; tone: Tone | null; picture: Area; edit: boolean; live: boolean; held: boolean
    /** A scene's clock is drawn twice: behind and in front of what the wallpaper shows closest. */ plane?: 'back' | 'front';     plates?: Plates; selected?: boolean; onpick?: (e: PointerEvent) => void; set: (p: Record<string, any>) => void
  } = $props()

  const spec = $derived((faces[w.face] ?? faces.editorial).kinds[w.kind] ?? extra[w.kind])
  let Face = $state.raw<Component<FaceProps & { plane?: 'back' | 'front' }>>()
  $effect(() => { let live = true; spec?.component().then(c => { if (live) Face = c }); return () => { live = false } })

  let el = $state<HTMLElement>()
  let bw = $state(0), bh = $state(0)
  const at = $derived(place(w, area))
  const k = $derived(area.s * w.scale)
  /** Scenes blend with the picture itself. Transforms, opacity and filters on a parent would cut them off from it, so they are placed without. */
  const canh = $derived(w.face.startsWith('canh-') && !extra[w.kind])
  const still = $derived(canh && !at.ax && !at.ay && !w.rot && !w.skew)
  const t = $derived(Math.max(.5, Math.min(3, w.textScale * scale)))

  const look = $derived.by(() => {
    const light = palette.dark ? palette.ink : palette.ground, dark = palette.dark ? palette.ground : palette.ink
    const lightL = lum(rgb(light)), darkL = lum(rgb(dark))
    const W = bw * k, H = bh * k
    const x = at.x - at.ax * W, y = at.y - at.ay * H
    const r = tone && bw && picture.w ? region(tone, filter, (x - picture.x) / picture.w, (y - picture.y) / picture.h, (x + W - picture.x) / picture.w, (y + H - picture.y) / picture.h) : null
    const main = palette.dark ? light : dark, other = palette.dark ? dark : light
    const ink = w.ink || (!r || contrast(lum(rgb(main)), r.mean) >= 3 || contrast(lum(rgb(main)), r.mean) >= contrast(lum(rgb(other)), r.mean) ? main : other)
    const inkL = lum(rgb(ink))
    const ground = inkL > .18 ? dark : light
    const need = r ? veilFor(inkL, inkL > .18 ? darkL : lightL, r) : .4
    return { ink, ground, veil: w.plate === 'veil' ? Math.max(.55, need) : w.plate === 'glass' ? Math.max(.3, need * .7) : need }
  })
  $effect(() => {
    if (w.plate !== 'fused' || !plates || plane === 'front' || !bw) return
    const g = 24 * k, W = bw * k, H = bh * k, id = w.id
    plates.set(id, { x: at.x - at.ax * W - g, y: at.y - at.ay * H - g, w: W + 2 * g, h: H + 2 * g, ground: look.ground, ink: look.ink })
    return () => { plates.delete(id) }
  })
</script>

{#if Face}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class={['frame', { held, live: live && plane === 'back', selected }]} data-widget={plane === 'back' ? w.id : undefined} transition:fade={{ duration: 260 }} bind:this={el} onpointerdown={onpick}
    style:transform={canh ? null : `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) scale(${k})`} style:left={canh ? `${at.x / k}px` : null} style:top={canh ? `${at.y / k}px` : null} style:zoom={canh ? k : null} style:opacity={w.opacity === 1 ? null : w.opacity} style:filter={w.blur ? `blur(${w.blur}px)` : null}
    style:--ink={look.ink} style:--ground={look.ground} style:--accent={w.accent || palette.accent} style:--accent2={palette.accent2}
    style:--muted="color-mix(in oklab, {look.ink} 80%, {look.ground})" style:--t={t} style:--d={1 + (t - 1) * .4} style:--al={at.ax === 1 ? 'end' : at.ax === .5 ? 'center' : 'start'} style:--font={useFont(w.font) || null}>
    <div class="turn" style:transform={still ? null : `translate(${-at.ax * 100}%, ${-at.ay * 100}%) rotate(${w.rot}deg) skewX(${w.skew}deg)`} bind:offsetWidth={bw} bind:offsetHeight={bh}>
      {#if (look.veil > .04 && !canh && w.plate !== 'fused') || (w.plate !== 'none' && w.plate !== 'fused')}<div class="veil {w.plate}" style:--v={look.veil}></div>{/if}
      <div class={['face', { edit, vertical: w.orient === 'vertical' }]} data-face lang="vi" {@attach wear(w.effect)}>
        <Face {w} {edit} {set} {plane} />
      </div>
      {#if w.effect === 'ember'}{#each [8, 24, 41, 58, 73, 90] as x, i}<i class="fx-spark" style="left:{x}%;--drift:{[24, -18, 34, -30, 14, -12][i]}px;animation-delay:{-i * .83}s"></i>{/each}{/if}
    </div>
  </div>
{/if}

<style>
  .frame { position: absolute; left: 0; top: 0; width: max-content; transform-origin: 0 0; pointer-events: none; color: var(--ink); }
  .turn { position: relative; width: max-content; }
  .vertical { writing-mode: vertical-rl; }
  .face { position: relative; width: max-content; font-size: 16px; line-height: 1.3; text-align: var(--al); font-synthesis: none; -webkit-font-smoothing: antialiased; }
  .live { pointer-events: auto; cursor: grab; }
  .live:active { cursor: grabbing; }
  .live :global([data-live]) { cursor: auto; }
  .live .face:not(.edit) { user-select: none; }
  /* A cloud, never a card: it fades out before it could show an edge. */
  .veil { position: absolute; inset: -42% -26%; min-height: 120px; pointer-events: none; opacity: var(--v); transition: opacity .3s;
    background: radial-gradient(ellipse closest-side, var(--ground) 0, var(--ground) 38%, color-mix(in srgb, var(--ground) 72%, transparent) 58%, color-mix(in srgb, var(--ground) 26%, transparent) 80%, transparent); }
  .veil.glass { backdrop-filter: blur(22px) saturate(1.25); opacity: 1; background: color-mix(in srgb, var(--ground) calc(var(--v) * 100%), transparent); mask-image: radial-gradient(ellipse closest-side, #000 52%, #0009 74%, #0000); }
</style>
