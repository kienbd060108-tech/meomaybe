<script lang="ts">
  // The canvas with the taskbar's drawing, at the foot of the desktop. Windows' own bar stands clear in front of it.
  import { feed } from '../lib/data.svelte'
  import type { Edge } from '../lib/gen/Edge'
  import type { Area } from '../scene/place'
  import { draws, fonts, H, make, sample, show, TOP, type Draw, type Place } from './index'

  let { id, pale, edge, width, held, main, mini, pic, item, tint, stage }: { id: string; pale: boolean; edge: Edge; width: number; held: boolean; main: boolean; mini: boolean; pic: Area; item?: string; tint: string; stage?: HTMLElement } = $props()

  const b = $derived(feed.buttons)
  const place = $derived.by((): Omit<Place, 'date'> | null => {
    const ink = pale ? '#000' : '#fff', dpr = window.devicePixelRatio || 1
    if (mini) return { ...sample(width * dpr / 960), ink } // twice as fine, for the close look
    if (!b) return import.meta.env.DEV ? { ...sample(width * dpr / 1920), ink } : null
    if (!b.on || !b.height || !b.monitor) return null
    const K = b.height / 40, W = width * dpr / K
    if (!main) return { W, K, ink, demo: false, cells: [], tx: W - 70 }
    return { W, K, ink, demo: false, tx: b.tray ? b.tray[0] / K : W - 180, cells: (b.icons ?? []).map(([l, r, on], i) => ({ k: '', on, i, x: (l + r) / 2 / K })) }
  })
  const visible = $derived(!!place && !!draws[id] && edge === 'bottom')
  /** What the prepared parts depend on; an app coming to the front changes only the next frame. */
  const form = $derived(place && `${id} ${place.W} ${place.K} ${place.tx} ${place.cells.map(c => c.x)}`)

  let canvas = $state<HTMLCanvasElement>(), picture = $state.raw<HTMLCanvasElement | null>(null), typed = $state(false), draw = $state.raw<Draw | null>(null)
  void fonts().finally(() => { typed = true })

  /** The wallpaper as the bar sees it: W wide, its last 1080 rows. */
  const width1 = $derived(place?.W ?? 0)
  $effect(() => {
    void item; void tint
    const W = width1, el = stage?.querySelector('.wall > .layer:last-child > *') as HTMLImageElement | HTMLVideoElement | HTMLIFrameElement | null, { x, y, w, h } = pic
    if (!W || !item && !el) return
    const s = width / W, foot = stage!.clientHeight / s - H
    const take = (src: CanvasImageSource, whole = false) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!
      g.filter = tint
      try { if (whole) g.drawImage(src, 0, -foot, W, stage!.clientHeight / s); else g.drawImage(src, x / s, y / s - foot, w / s, h / s) } catch { /* not decoded yet: plain water */ }
      picture = c
    }
    if (!(el instanceof HTMLIFrameElement)) { if (el) take(el); return }
    take(document.createElement('canvas'), true)
    const got = (e: MessageEvent) => { if (e.source === el.contentWindow && e.data?.type === 'mm-snap') { take(e.data.picture, true); e.data.picture.close() } }
    const ask = setTimeout(() => el.contentWindow?.postMessage({ type: 'mm', snap: true }, '*'), 1500)
    addEventListener('message', got)
    return () => { clearTimeout(ask); removeEventListener('message', got) }
  })

  const began = performance.now()
  const at = () => (performance.now() - began) / 1000 + 3
  $effect(() => { void form; draw = visible && picture && typed ? make(id, picture, { ...place!, date: new Date() }) : null })
  $effect(() => {
    const g = canvas?.getContext('2d'), d = draw, p = place
    if (!g || !d || !p) return
    const paint = () => show(g, d, { ...p, date: new Date() }, at())
    paint()
    if (held) { const t = setInterval(paint, 20_000); return () => clearInterval(t) }
    let raf = 0, last = 0
    const loop = (now: number) => { raf = requestAnimationFrame(loop); if (now - last < 39) return; last = now; paint() }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  })
</script>
{#if visible && place}
  <canvas bind:this={canvas} width={Math.round(place.W * place.K)} height={Math.round((H - TOP) * place.K)} style:height="{(H - TOP) * width / place.W}px"></canvas>
{/if}
<style>canvas { position: absolute; left: 0; bottom: 0; width: 100%; pointer-events: none }</style>
