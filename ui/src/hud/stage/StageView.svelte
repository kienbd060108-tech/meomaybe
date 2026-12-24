<script lang="ts">
  import type { Look } from '../../lib/gen/Look'
  import type { Widget } from '../../lib/gen/Widget'
  import Stage from '../../scene/Stage.svelte'
  import { app } from '../../lib/state.svelte'
  import { asset } from '../../lib/api'
  import { go, item, jump, set, store, ui } from '../core.svelte'
  import Icon from '../parts/Icon.svelte'
  import { castLine, low, styleName } from '../words'
  import Cast from './Cast.svelte'
  import MiniBar from './MiniBar.svelte'
  import MiniWindow from './MiniWindow.svelte'
  import StartView from './StartView.svelte'
  import Trail from './Trail.svelte'

  const snap = $derived(app.snap!)
  const look = $derived((ui.preview?.look ?? snap.look) as Look)
  const bar = $derived(look.taskbar)
  let W = $state(0), H = $state(0)
  const w = $derived(Math.max(0, Math.floor(Math.min(W - 48, (H - 60) * 16 / 9))))
  const k = $derived(w / 1920)

  /* The camera moves in on the bar while the bar is the subject; drag to look along it. */
  const barWork = $derived(ui.section === 'taskbar' || ui.section === 'windhawk')
  const near = $derived(ui.close ?? (barWork && ui.row !== 'aura'))
  const zoom = $derived(near ? 2 : 1)
  let pan = $state(0.5), drag: { x: number; y: number; pan: number } | null = null, moved = false
  const rest = $derived(bar.align === 'left' ? 0.18 : bar.align === 'right' ? 0.82 : 0.5)
  $effect(() => { pan = rest })
  const origin = $derived(({ bottom: `${pan * 100}% 100%`, top: `${pan * 100}% 0%`, left: `0% ${pan * 100}%`, right: `100% ${pan * 100}%` })[bar.edge])
  function grab(e: PointerEvent) { if (near) { drag = { x: e.clientX, y: e.clientY, pan }; moved = false } }
  function pull(e: PointerEvent) {
    if (!drag) return
    const d = bar.edge === 'left' || bar.edge === 'right' ? (drag.y - e.clientY) / (w * 9 / 16) : (drag.x - e.clientX) / w
    if (Math.abs(d) > 0.01) moved = true
    pan = Math.min(1, Math.max(0, drag.pan + d))
  }
  const click = (f: () => void) => () => { if (!moved) f() }

  const m = $derived(['full', 'rounded', 'attached-top'].includes(bar.shape) ? 0 : bar.gap)
  const zone = $derived(({
    bottom: `left:0;right:0;bottom:0;height:${bar.height + m * 2}px`, top: `left:0;right:0;top:0;height:${bar.height + m * 2}px`,
    left: `top:0;bottom:0;left:0;width:${bar.height + m * 2}px`, right: `top:0;bottom:0;right:0;width:${bar.height + m * 2}px`,
  })[bar.edge])
  const floor = $derived(bar.enabled && bar.edge === 'bottom' ? bar.height + m : bar.enabled ? 0 : 40)
  const plain = $derived({ ...bar, enabled: true, edge: 'bottom', shape: 'full', height: 40, hug: false, centerStart: false, align: 'left', offset: 0, radius: 0, gap: 0, smallIcons: false, visualizer: 0,
    material: { ...bar.material, kind: 'tint', color: '#101418', color2: '#101418', opacity: 0.94 }, rim: { ...bar.rim, style: 'none' }, ornament: { ...bar.ornament, kind: '' }, indicator: { style: 'system', color: '#76b9ed' }, hide: { ...bar.hide, start: false, search: false, taskView: false, weather: false, tray: false, clock: false, actionCenter: false, showDesktop: false } } as typeof bar)

  let now = $state(new Date())
  $effect(() => { const t = setInterval(() => (now = new Date()), 10_000); return () => clearInterval(t) })

  function select(t: { type: 'wallpaper' } | { type: 'widget'; id: string }) {
    if (t.type === 'widget') { if (ui.widget !== t.id) go('widgets', { widget: t.id }) }
    else if (near) return // the same press may be a drag along the bar
    else if (ui.widget) go('widgets')
    else if (ui.section !== 'wallpaper') go('wallpaper')
  }
  /** Widgets can be dragged right here; the numbers in the inspector follow. */
  function change(id: string, part: Partial<Widget>) {
    const i = snap.look.widgets.layers.findIndex(l => l.id === id)
    if (i >= 0) for (const [k, v] of Object.entries(part)) set(`/look/widgets/layers/${i}/${k}`, v, `drag-${id}`)
  }
  const theme = $derived(store.themes.find(t => t.id === snap.theme))
  const wall = $derived(item(look.wallpaper.item))
  const app1 = $derived(ui.exe ?? store.windows.find(x => x.protection === 'free')?.exe ?? 'Cửa sổ của bạn')
  const rule = $derived(snap.prefs.glass.apps.find(a => a.exe === ui.exe))
  const focus = $derived(rule && rule.focus >= 0 ? rule.focus : look.glass.focus)
  const idle = $derived(rule && rule.idle >= 0 ? rule.idle : look.glass.idle)

  const caption = $derived(
    ui.preview ? `Đang xem thử “${ui.preview.label}”. Bấm để dùng.`
      : ui.section === 'themes' ? theme ? `Đang dùng bộ “${theme.name}”` : 'Cảnh của riêng bạn, chưa lưu thành bộ'
      : ui.section === 'wallpaper' ? wall ? `${wall.name}, ${low(wall.styleLabel || styleName(wall.style))}` : 'Đang để nguyên hình nền của Windows'
      : ui.section === 'glass' ? 'Cửa sổ mẫu để xem độ trong, không phải cửa sổ thật'
      : barWork ? near ? 'Kéo ngang trên hình để xem dọc theo thanh' : 'Bấm vào thứ gì trên màn hình để chỉnh thứ đó'
      : ui.section === 'window' ? 'Bấm phím Windows để mở menu thật' : 'Bấm vào thứ gì trên màn hình để chỉnh thứ đó')
  const bg = $derived(snap.prefs.hud.background)
  const paper = $derived(bg ? bg.startsWith('file:') || !bg.includes(':') ? bg.replace('file:', '') : item(bg)?.src ?? '' : '')
</script>

<div class="table" bind:clientWidth={W} bind:clientHeight={H}>
  {#if paper}<div class="paper" style:background-image="url('{asset(paper)}')" style:--dim={snap.prefs.hud.backgroundDim}></div>{/if}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class={['frame', { near }]} style:width="{w}px" style:height="{w * 9 / 16}px" onpointerdown={grab} onpointermove={pull} onpointerup={() => (drag = null)} onpointerleave={() => (drag = null)}>
      {#if w}
        <div class="camera" style:transform="scale({zoom})" style:transform-origin={origin}>
          <Stage {look} mode="mini" selected={ui.widget ?? undefined} onselect={select} onchange={ui.preview ? undefined : change} paused={!!ui.sheet} />
          <div class="world" style:transform="scale({k})">
            {#if ui.section === 'glass' && look.glass.enabled}
              <MiniWindow title="Cửa sổ khác" opacity={idle} note="Khi bỏ đó" back dark={false} />
              <MiniWindow title={app1} opacity={focus} note="Khi đang dùng" />
            {/if}
            {#if look.chibi.enabled}
              <Cast chibi={look.chibi} {floor} walk={ui.section === 'taskbar' && ui.row === 'chibi'} />
              <button class="hit" style:left="180px" style:right="180px" style:bottom="{floor}px" style:height="{look.chibi.size}px" aria-label="Chibi: {castLine(look.chibi)}" onclick={click(() => jump('taskbar', 'chibi'))}></button>
            {/if}
            {#if !(bar.enabled && bar.draw && bar.edge === 'bottom')}<MiniBar bar={bar.enabled ? bar : plain} {now} />{/if}
            <button class="hit" style={zone} aria-label="Taskbar" onclick={click(() => { if (ui.section !== 'windhawk') go('taskbar') })}></button>
            {#if look.aura.enabled && look.aura.preset && !near}<img class="aura" src={asset(`/data/aura/thumbs/${look.aura.preset}.webp`)} alt="" />{/if}
            {#if ui.section === 'window' && look.start.enabled}<div class="start"><StartView {look} wall={wall?.thumb ?? ''} /></div>{/if}
            {#if look.trail.kind && ui.section !== 'glass'}
              <button class="hit trail" aria-label="Vệt chuột" onclick={click(() => jump('taskbar', 'trail'))}><Trail kind={look.trail.kind} amount={look.trail.amount} color={look.trail.color} /></button>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  <div class={['caption', { under: ui.toasts.length }]} style:max-width="{w}px">
    <span class={['fill', { trying: ui.preview }]}>{caption}</span>
    {#if barWork}
      <button class="ghost" aria-pressed={near} onclick={() => (ui.close = !near)}><Icon name={near ? 'arrows-in-simple' : 'arrows-out-simple'} />{near ? 'Cả màn hình' : 'Lại gần taskbar'}</button>
    {:else if ui.section === 'glass' && !look.glass.enabled}
      <button class="ghost" onclick={() => set('/look/glass/enabled', true)}>Bật để xem thử</button>
    {/if}
  </div>
</div>

<style>
  .table { position: relative; min-height: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; padding-top: 12px; overflow: hidden }
  .paper { position: absolute; inset: 0; background-size: cover; background-position: center }
  .paper::after { content: ''; position: absolute; inset: 0; background: var(--s1); opacity: var(--dim) }
  .frame { position: relative; flex: none; overflow: hidden; background: #0c0d0f; box-shadow: 0 1px 2px rgb(0 0 0 / .4), 0 14px 36px -12px rgb(0 0 0 / .45) }
  .near { cursor: grab } .near:active { cursor: grabbing }
  .camera { position: absolute; inset: 0; transition: transform .26s var(--ease), transform-origin .26s var(--ease) }
  .world { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; pointer-events: none }
  .hit { position: absolute; pointer-events: auto; border-radius: 0 }
  .hit:hover { background: rgb(255 255 255 / .05) }
  .hit:focus-visible { outline-width: 5px; outline-offset: -5px }
  .near .hit { cursor: inherit }
  .aura { position: absolute; inset: 0; width: 100%; height: 100% }
  .start { position: absolute; left: 0; right: 0; top: 0; bottom: 56px; display: grid; justify-items: center; align-items: end }
  .trail { left: 1290px; top: 560px; width: 190px; height: 90px }
  .caption { position: relative; width: 100%; display: flex; align-items: center; gap: 8px; color: var(--ink2); min-height: 40px; flex: none }
  .paper ~ .caption { padding: 0 10px; background: var(--s1) }
  .trying { color: var(--ink) }
  .under > span { visibility: hidden }
</style>
