<script lang="ts" module>
  import { call } from '../lib/api'
  export interface Item { id: string; kind: 'image' | 'gif' | 'video' | 'live' | 'scene'; thumb: string; src: string; w: number; h: number; name: string }
  /** No picture chosen: the one Windows itself shows, so turning the wallpaper off changes nothing. */
  const SYSTEM: Item = { id: '', kind: 'image', thumb: '/system/wallpaper', src: '/system/wallpaper', w: 0, h: 0, name: 'Hình nền Windows' }
  const items = new Map<string, Promise<Item>>([['', Promise.resolve(SYSTEM)]])
  export const getItem = (id: string) => items.get(id) ?? items.set(id, call<Item>('item', { id }).catch(e => { items.delete(id); throw e })).get(id)!
</script>
<script lang="ts">
  // Two layers at most: the picture on show and, while a new one arrives, the one it fades over.
  import { onMount } from 'svelte'
  import { asset, on } from '../lib/api'
  import { audio, feed } from '../lib/data.svelte'
  import type { Palette } from '../lib/gen/Palette'
  import type { Wallpaper } from '../lib/gen/Wallpaper'

  let { wall, palette, mini, held, width, height, focus = [.5, .5], onpicture, onready }: { wall: Wallpaper; palette: Palette; mini: boolean; held: boolean; width: number; height: number; /** Which part stays when the screen crops the picture, 0..1 per axis. */ focus?: [number, number]; onpicture: (p: { item: Item; w: number; h: number } | null) => void; onready?: () => void } = $props()

  interface Layer { key: number; item: Item; ready: boolean; w: number; h: number }
  let layers = $state<Layer[]>([])
  let keys = 0
  const wanted = $derived(wall.item)
  // An online picture shows its small copy until the real one is in.
  let arrived = $state(0)
  onMount(() => on<{ id: string; done: number; total: number }>('download', d => { if (d.id === wanted && d.total && d.done >= d.total) { items.delete(d.id); arrived++ } }))

  $effect(() => {
    const id = wanted
    void arrived
    let live = true
    getItem(id).then(item => {
      if (!item.src) items.delete(id)
      if (!live) return
      // A quick run of changes keeps only what is visible plus the newest.
      layers = [...layers.filter(l => l.ready).slice(-1), { key: ++keys, item, ready: false, w: item.w || 1920, h: item.h || 1080 }]
    }).catch(() => { onready?.() /* the old picture stays; the HUD reports the missing file */ })
    return () => { live = false }
  })
  function shown(l: Layer, w?: number, h?: number) {
    if (w && h) { l.w = w; l.h = h }
    l.ready = true
    onpicture({ item: l.item, w: l.w, h: l.h })
    onready?.()
    setTimeout(() => { layers = layers.filter(x => x.key >= l.key) }, 900)
  }

  /** The file is gone or there is no Windows picture: the palette's ground shows instead. */
  function lost(l: Layer) { layers = layers.filter(x => x !== l && x.key !== l.key); if (!layers.length) onpicture(null); onready?.() }

  const f = $derived(wall.filter)
  const filter = $derived([f.blur && `blur(${f.blur}px)`, f.brightness !== 1 && `brightness(${f.brightness})`, f.contrast !== 1 && `contrast(${f.contrast})`, f.saturation !== 1 && `saturate(${f.saturation})`].filter(Boolean).join(' ') || 'none')
  const fit = $derived(({ fill: 'cover', span: 'cover', contain: 'contain', stretch: 'fill', center: 'none' } as const)[wall.fit])
  // Blur pulls the edges in, parallax moves them: both need a little picture to spare.
  const spare = $derived(Math.max(f.blur * 2, wall.parallax * 28))
  const shift = $derived.by(() => {
    const p = feed.pointer
    if (!wall.parallax || !p || held || mini) return ''
    return `translate(${(.5 - p.x / width) * wall.parallax * 40}px, ${(.5 - p.y / height) * wall.parallax * 40}px)`
  })

  const playing = (el: HTMLVideoElement) => { $effect(() => { if (held || mini) el.pause(); else void el.play().catch(() => {}) }) }

  function live(el: HTMLIFrameElement) {
    let loaded = $state(false)
    const post = (m: object) => el.contentWindow?.postMessage({ type: 'mm', ...m }, '*')
    const ready = () => { loaded = true }
    el.addEventListener('load', ready)
    $effect(() => { if (loaded) post({ palette: $state.snapshot(palette), params: $state.snapshot(wall.params), paused: held }) })
    $effect(() => { if (loaded && feed.pointer && !held) post({ pointer: feed.pointer }) })
    $effect(() => { if (loaded && !held) post({ audio: audio() }) })
    return () => el.removeEventListener('load', ready)
  }
  onMount(() => mini ? undefined : on<{ x: number; y: number; down: boolean }>('pointer', p => { feed.pointer = p }))
</script>

<div class="wall" style:--at="{focus[0] * 100}% {focus[1] * 100}%" style:inset="{-spare}px" style:filter style:transform={shift}>
  {#each layers as l (l.key)}
    <div class={['layer', { ready: l.ready, first: l.key === 1 }]}>
      {#if l.item.kind === 'video' && !mini}
        <video src={asset(l.item.src)} muted loop playsinline disablepictureinpicture style:object-fit={fit} onerror={() => lost(l)} onloadeddata={e => shown(l, e.currentTarget.videoWidth, e.currentTarget.videoHeight)} {@attach playing}></video>
      {:else if (l.item.kind === 'live' || l.item.kind === 'scene') && !mini}
        <iframe title={l.item.name} src={asset(l.item.src)} sandbox="allow-scripts allow-same-origin" onload={() => shown(l)} {@attach live}></iframe>
      {:else}
        <img src={asset(l.item.kind === 'image' || l.item.kind === 'gif' ? l.item.src || l.item.thumb : l.item.thumb)} alt="" decoding="async" draggable="false" style:object-fit={fit} onerror={() => lost(l)} onload={async e => { const i = e.currentTarget as HTMLImageElement; await i.decode().catch(() => {}); shown(l, i.naturalWidth, i.naturalHeight) }} />
      {/if}
    </div>
  {/each}
</div>
{#if f.tintAmount > 0}<div class="over" style:background={f.tint} style:opacity={f.tintAmount}></div>{/if}
{#if f.vignette > 0}<div class="over" style:background="radial-gradient(ellipse 75% 75% at 50% 48%, transparent 45%, #000 125%)" style:opacity={f.vignette}></div>{/if}

<style>
  .wall, .over { position: absolute; }
  .over { inset: 0; pointer-events: none; }
  .wall { transition: transform .35s ease-out; }
  .layer { position: absolute; inset: 0; opacity: 0; }
  .layer.ready { opacity: 1; transition: opacity .8s ease-in-out; }
  .layer.first.ready { transition-duration: .25s; }
  .layer > * { width: 100%; height: 100%; border: 0; display: block; object-position: var(--at); pointer-events: none; }
</style>
