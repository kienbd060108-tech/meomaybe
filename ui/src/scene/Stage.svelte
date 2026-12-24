<script lang="ts">
  // The desktop itself: wallpaper, particles, widgets. The same code draws the real screen, the edit mode and the HUD's miniature.
  import type { Look } from '../lib/gen/Look'
  import type { Widget } from '../lib/gen/Widget'
  import { feed, startFeeds } from '../lib/data.svelte'
  import { patch } from '../lib/state.svelte'
  import Editor from './Editor.svelte'
  import Fused from './Fused.svelte'
  import { makePlates } from './plates.svelte'
  import Frame from './Frame.svelte'
  import Overlay from './Overlay.svelte'
  import Wallpaper, { type Item } from './Wallpaper.svelte'
  import { axis, type Area } from './place'
  import { sample, type Tone } from './tone'
  import { asset } from '../lib/api'
  import { sceneOf } from '../canh/meta'
  import Bar from '../bar/Bar.svelte'

  type Target = { type: 'wallpaper' } | { type: 'widget'; id: string }
  let { look, mode, selected, onselect, onchange, paused = false, main = true, onready, onlayers = layers => patch('/look/widgets/layers', layers), onleave }: {
    look: Look; mode: 'desktop' | 'edit' | 'mini'; selected?: string; onselect?: (t: Target) => void; onchange?: (id: string, part: Partial<Widget>) => void; paused?: boolean
    /** This is the monitor with the main taskbar. */
    main?: boolean
    /** The first picture is decoded (or known to be missing); the window may be shown. */
    onready?: () => void
    /** Edit mode only: duplicate, delete and reorder replace the whole list. Defaults to patching the live look. */
    onlayers?: (layers: Widget[]) => void
    /** Edit mode only: Esc or "Xong". */
    onleave?: () => void
  } = $props()

  startFeeds()
  let width = $state(0), height = $state(0)
  const held = $derived(paused || mode === 'mini')
  $effect(() => { if (mode === 'desktop') { feed.held = paused; return () => { feed.held = false } } })

  const s = $derived(Math.min(width / 1920, height / 1080))
  const full = $derived<Area>({ x: 0, y: 0, w: width, h: height, s })

  let picture = $state.raw<{ item: Item; w: number; h: number } | null>(null)
  let tone = $state.raw<Tone | null>(null)
  $effect(() => { const p = picture; tone = null; if (p) { let live = true; sample(p.item.thumb || p.item.src, p.w, p.h).then(t => { if (live) tone = t }); return () => { live = false } } })

  // When the screen crops the picture, it crops away from the side pinned widgets hang on.
  const focus = $derived.by<[number, number]>(() => { const w = look.widgets.layers.find(l => l.props.pin && !l.hidden); return w ? axis(w.anchor) : [.5, .5] })
  /** Where the picture lies on screen. A pinned widget lives in this rectangle, so a dial drawn around the sun stays around the sun on any screen. */
  const pic = $derived.by<Area>(() => {
    const p = picture, fit = look.wallpaper.fit
    if (!p || !width || fit === 'stretch') return { ...full }
    const k = fit === 'contain' ? Math.min(width / p.w, height / p.h) : fit === 'center' ? 1 : Math.max(width / p.w, height / p.h)
    const w = p.w * k, h = p.h * k
    return { x: (width - w) * focus[0], y: (height - h) * focus[1], w, h, s: Math.min(w / 1920, h / 1080) }
  })

  const layers = $derived(look.widgets.enabled || mode === 'edit' ? look.widgets.layers : [])
  /** The scene whose own picture is on screen: its foreground can cover the widgets that live behind it. */
  const scene = $derived.by(() => {
    const { item, parallax, filter } = look.wallpaper
    const s = layers.map(l => sceneOf(l.face.slice(5))).find(s => s?.item === item)
    return s?.fg && !parallax && !filter.blur ? s : undefined
  })
  /** Pieces to press, and pieces on fused glass (drawn over the picture), stay in front. */
  const behind = (w: Widget) => !!scene && w.face === `canh-${scene.n}` && !w.props.front && w.plate !== 'fused' && !['dock', 'controls', 'coverflow'].includes(w.kind)
  const visible = $derived(layers.filter(w => !w.hidden && !(mode === 'desktop' && silent(w))))
  const tint = $derived.by(() => { const f = look.wallpaper.filter; return `brightness(${f.brightness}) contrast(${f.contrast}) saturate(${f.saturation})` })
  const plates = makePlates()
  let pick = $state<string>()
  $effect(() => { pick = selected })
  const choose = (t: Target) => { pick = t.type === 'widget' ? t.id : undefined; onselect?.(t) }

  let editor = $state<ReturnType<typeof Editor>>()
  const touchable = $derived(mode !== 'desktop')
  const areaOf = (w: Widget) => w.props.pin ? pic : full
  function press(e: PointerEvent, w: Widget) {
    if (!touchable || e.button) return
    e.stopPropagation()
    choose({ type: 'widget', id: w.id })
    if (onchange && !w.locked && !(e.target as Element).closest('[data-live]')) editor?.drag(e, w)
  }
  /** The desktop lies under the icons, where Windows sends no mouse. The core reports the pointer instead, and this turns it into presses. */
  let stage = $state<HTMLElement>(), hot: Element | null = null, wasDown = false
  $effect(() => {
    const p = feed.pointer
    if (mode !== 'desktop' || !stage) return
    const init = p ? { bubbles: true, clientX: p.x * width, clientY: p.y * height, pointerId: 1, isPrimary: true, button: 0 } : null
    const down = !!p?.down
    if (init && down && !wasDown) { hot = document.elementFromPoint(init.clientX, init.clientY)?.closest('[data-act],[data-live]') ?? null; hot?.dispatchEvent(new PointerEvent('pointerdown', init)) }
    else if (init && down) hot?.dispatchEvent(new PointerEvent('pointermove', init))
    else if (wasDown && hot) {
      hot.dispatchEvent(new PointerEvent('pointerup', init ?? { bubbles: true }))
      if (init && hot.contains(document.elementFromPoint(init.clientX, init.clientY))) hot.dispatchEvent(new MouseEvent('click', init))
      hot = null
    }
    wasDown = down
  })
  const put = (w: Widget, props: Record<string, any>) => onchange?.(w.id, { props: { ...$state.snapshot(w.props), ...props } })
  /** With no music the desktop keeps its composition instead of saying so in every corner; editing still shows the place. */
  const silent = (w: Widget) => w.kind === 'lyrics' ? !feed.lyrics : (w.kind === 'media' || w.kind === 'vinyl' || w.kind === 'coverflow') && !feed.media
</script>

{#snippet frame(w: Widget, plane: 'back' | 'front' = 'back')}
  <Frame {w} {plane} {plates} area={areaOf(w)} scale={look.widgets.textScale} palette={look.palette} filter={look.wallpaper.filter} {tone} picture={pic} edit={mode === 'edit'} live={touchable} held={paused} selected={pick === w.id} onpick={e => press(e, w)} set={p => put(w, p)} />
{/snippet}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['stage', { touchable }]} bind:this={stage} style:background={look.palette.ground} bind:clientWidth={width} bind:clientHeight={height} onpointerdown={() => { if (touchable) choose({ type: 'wallpaper' }) }}>
  {#if width}
    <Wallpaper wall={look.wallpaper} palette={look.palette} mini={mode === 'mini'} {held} {width} {height} {focus} onpicture={p => { picture = p }} {onready} />
    <Overlay kind={look.wallpaper.weather} amount={look.wallpaper.weatherAmount} {held} {width} {height} accent={look.palette.accent} />
    {#each visible.filter(behind) as w (w.id)}{@render frame(w)}{/each}
    {#if scene && picture?.item.src}
      {const m = `url(${asset(`/data/canh/fg/${scene.n}.webp`)}) 0 0 / 100% 100%`}
      <div class="fg" style:left="{pic.x}px" style:top="{pic.y}px" style:width="{pic.w}px" style:height="{pic.h}px" style:background="url({asset(picture.item.src)}) 0 0 / 100% 100%" style:mask={m} style:filter={tint}></div>
    {/if}
    {#if look.taskbar.enabled && look.taskbar.draw}
      <Bar id={look.taskbar.draw} pale={look.taskbar.drawPale} edge={look.taskbar.edgeOwn ? look.taskbar.edge : 'bottom'} {width} {held} {main} mini={mode === 'mini'} {pic} item={picture?.item.id} {tint} {stage} />
    {/if}
    <Fused {plates} {s} {width} {height} />
    {#each visible.filter(w => !behind(w)) as w (w.id)}{@render frame(w)}{/each}
    {#each visible.filter(w => w.kind === 'clock' && w.face.startsWith('canh-')) as w (w.id)}{@render frame(w, 'front')}{/each}
    {#if touchable}
      <Editor bind:this={editor} {layers} {areaOf} {full} tools={mode === 'edit'} selected={pick} palette={look.palette} onselect={choose} {onchange} {onlayers} {onleave} />
    {/if}
  {/if}
</div>

<style>
  .stage { position: relative; width: 100%; height: 100%; overflow: hidden; contain: strict; user-select: none; }
  .fg { position: absolute; pointer-events: none; }
  .stage:not(.touchable) { pointer-events: none; }
  .stage:not(.touchable) :global(:is([data-act], [data-live])) { pointer-events: auto; }
</style>
