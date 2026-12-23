<script lang="ts">
  // Everything that appears only while arranging: outline, handles, guides, the panel beside a widget and the layer list.
  import type { Palette } from '../lib/gen/Palette'
  import type { Widget } from '../lib/gen/Widget'
  import { kindOf } from '../faces/kinds'
  import Panel from './Panel.svelte'
  import { anchorFor, place, snap, type Area, type Lines } from './place'

  type Target = { type: 'wallpaper' } | { type: 'widget'; id: string }
  let { layers, areaOf, full, tools, selected, palette, onselect, onchange, onlayers, onleave }: {
    layers: Widget[]; areaOf: (w: Widget) => Area; full: Area; tools: boolean; selected?: string; palette: Palette
    onselect: (t: Target) => void; onchange?: (id: string, part: Partial<Widget>) => void; onlayers: (l: Widget[]) => void; onleave?: () => void
  } = $props()

  let root = $state<HTMLElement>()
  let guides = $state<Lines>({ v: [], h: [] })
  let busy = $state(false)
  let list = $state(false)
  const sel = $derived(layers.find(w => w.id === selected && !w.hidden))

  let size = $state({ w: 0, h: 0 })
  const turnOf = (id: string) => root?.parentElement?.querySelector<HTMLElement>(`[data-widget="${CSS.escape(id)}"] > .turn`)
  $effect(() => {
    if (!sel) return
    void sel.face; void sel.kind; void sel.cut
    const measure = () => { const t = turnOf(sel!.id); size = t ? { w: t.offsetWidth, h: t.offsetHeight } : { w: 0, h: 0 } }
    measure()
    // The face may still be loading: watch the stage until its element exists.
    const seen = new ResizeObserver(measure)
    const wait = new MutationObserver(() => { const t = turnOf(sel!.id); if (t) { seen.observe(t); wait.disconnect() } })
    const t = turnOf(sel.id)
    if (t) seen.observe(t); else if (root?.parentElement) wait.observe(root.parentElement, { childList: true, subtree: true })
    return () => { seen.disconnect(); wait.disconnect() }
  })
  function boxOf(w: Widget, sz = size) {
    const a = areaOf(w), k = a.s * w.scale, p = place(w, a)
    return { x: p.x - p.ax * sz.w * k, y: p.y - p.ay * sz.h * k, w: sz.w * k, h: sz.h * k, ax: p.ax, ay: p.ay, px: p.x, py: p.y }
  }
  const box = $derived(sel && size.w ? boxOf(sel) : null)
  // The layer list keeps to the side the panel is not on.
  const side = $derived(!box ? 'mid' : box.x + box.w / 2 > full.w / 2 ? 'left' : 'right')

  function follow(e: PointerEvent, move: (e: PointerEvent) => void, end?: () => void) {
    e.preventDefault()
    const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); busy = false; guides = { v: [], h: [] }; end?.() }
    addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop)
  }

  export function drag(e: PointerEvent, w0: Widget) {
    const t = turnOf(w0.id); if (!t) return
    const sz = { w: t.offsetWidth, h: t.offsetHeight }, a = areaOf(w0), s = full.s, b = boxOf(w0, sz), start = { x: w0.x, y: w0.y }
    const others = layers.filter(o => o.id !== w0.id && !o.hidden).flatMap(o => { const el = turnOf(o.id); if (!el) return []; const r = boxOf(o, { w: el.offsetWidth, h: el.offsetHeight }); return [{ x: r.x / s, y: r.y / s, w: r.w / s, h: r.h / s }] })
    let moved = false, last = b
    follow(e, ev => {
      const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = busy = true
      let x = b.x + dx, y = b.y + dy
      if (!ev.altKey) { const r = snap({ x: x / s, y: y / s, w: b.w / s, h: b.h / s }, others, full.w / s, full.h / s); x = r.x * s; y = r.y * s; guides = r.lines }
      else guides = { v: [], h: [] }
      last = { ...b, x, y }
      onchange?.(w0.id, { x: Math.round(start.x + (x - b.x) / a.s * (b.ax === 1 ? -1 : 1)), y: Math.round(start.y + (y - b.y) / a.s * (b.ay === 1 ? -1 : 1)) })
    }, () => { if (moved) onchange?.(w0.id, anchorFor(last, a)) })
  }
  function resize(e: PointerEvent) {
    if (!sel || !box) return
    e.stopPropagation()
    const id = sel.id, was = sel.scale, r = root!.getBoundingClientRect(), ox = r.left + box.px, oy = r.top + box.py, from = Math.hypot(e.clientX - ox, e.clientY - oy)
    busy = true
    follow(e, ev => onchange?.(id, { scale: Math.round(Math.max(.2, Math.min(5, was * Math.hypot(ev.clientX - ox, ev.clientY - oy) / from)) * 100) / 100 }))
  }
  function rotate(e: PointerEvent) {
    if (!sel || !box) return
    e.stopPropagation()
    const id = sel.id, r = root!.getBoundingClientRect(), cx = r.left + box.x + box.w / 2, cy = r.top + box.y + box.h / 2
    busy = true
    follow(e, ev => {
      let a = Math.atan2(ev.clientX - cx, cy - ev.clientY) * 180 / Math.PI
      const near = Math.round(a / 45) * 45
      a = ev.shiftKey ? Math.round(a / 15) * 15 : Math.abs(a - near) < 3 ? near : Math.round(a)
      onchange?.(id, { rot: a })
    })
  }

  const copyOf = (w: Widget): Widget => ({ ...$state.snapshot(w), id: `w${Date.now().toString(36)}`, x: w.x + 24, y: w.y + 24, locked: false })
  const plain = () => $state.snapshot(layers) as Widget[]
  export function duplicate(id: string) { const w = layers.find(l => l.id === id); if (!w) return; const c = copyOf(w); onlayers([...plain(), c]); onselect({ type: 'widget', id: c.id }) }
  export function remove(id: string) { if (!layers.some(l => l.id === id)) return; onlayers(plain().filter(l => l.id !== id)); onselect({ type: 'wallpaper' }) }
  function shift(i: number, by: number) { const l = plain(), [w] = l.splice(i, 1); l.splice(i + by, 0, w); onlayers(l) }

  function key(e: KeyboardEvent) {
    if (!tools || (e.target as HTMLElement).closest?.('input,select,textarea,[contenteditable]')) return
    if (e.key === 'Escape') { if (sel) onselect({ type: 'wallpaper' }); else onleave?.(); return }
    if (!sel) return
    const step = e.shiftKey ? 24 : 1, d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]
    if (d && !sel.locked) { e.preventDefault(); const p = place(sel, full); onchange?.(sel.id, { x: sel.x + d[0] * step * (p.ax === 1 ? -1 : 1), y: sel.y + d[1] * step * (p.ay === 1 ? -1 : 1) }) }
    else if (e.key === 'Delete') remove(sel.id)
    else if (e.key.toLowerCase() === 'd' && e.ctrlKey) { e.preventDefault(); duplicate(sel.id) }
  }
</script>
<svelte:window onkeydown={key} />

<div class="editor" bind:this={root} style:--ground={palette.ground} style:--accent={palette.accent}>
  {#each guides.v as x}<i class="guide" style="left:{x * full.s}px;top:0;bottom:0;width:1px"></i>{/each}
  {#each guides.h as y}<i class="guide" style="top:{y * full.s}px;left:0;right:0;height:1px"></i>{/each}

  {#if sel && box}
    <div class={['box', { locked: sel.locked }]} style="left:{box.x - 6}px;top:{box.y - 6}px;width:{box.w + 12}px;height:{box.h + 12}px;transform:rotate({sel.rot}deg)">
      {#if onchange && !sel.locked}
        <button class="size" style="{box.ax === 1 ? 'left' : 'right'}:-7px;{box.ay === 1 ? 'top' : 'bottom'}:-7px;cursor:{(box.ax === 1) === (box.ay === 1) ? 'nwse-resize' : 'nesw-resize'}" aria-label="Kéo để đổi cỡ" onpointerdown={resize}></button>
        {#if tools}<button class="turner" aria-label="Kéo để xoay" onpointerdown={rotate}></button>{/if}
      {/if}
    </div>
    {#if tools && onchange && !busy}
      <Panel w={sel} {box} stage={full} {palette} onchange={p => onchange(sel.id, p)} onduplicate={() => duplicate(sel.id)} onremove={() => remove(sel.id)} />
    {/if}
  {/if}

  {#if tools}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="dock {side}" onpointerdown={e => e.stopPropagation()}>
      {#if list}
        <ul>
          {#each layers.toReversed() as w, r (w.id)}
            {const i = $derived(layers.length - 1 - r)}
            <li class={{ on: w.id === selected }}>
              <button class={['name', { off: w.hidden }]} onclick={() => onselect({ type: 'widget', id: w.id })}>{kindOf(w.kind).name}</button>
              <button disabled={i === layers.length - 1} aria-label="Đưa lên trên" title="Đưa lên trên" onclick={() => shift(i, 1)}><svg viewBox="0 0 16 16"><path d="M4 10l4-4 4 4" /></svg></button>
              <button disabled={i === 0} aria-label="Đưa xuống dưới" title="Đưa xuống dưới" onclick={() => shift(i, -1)}><svg viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" /></svg></button>
              <button aria-label={w.locked ? 'Mở khóa' : 'Khóa'} title={w.locked ? 'Mở khóa' : 'Khóa'} onclick={() => onchange?.(w.id, { locked: !w.locked })}><svg viewBox="0 0 16 16"><path d="M4 7.5h8v5.5H4zM5.7 7.5V5.2a2.3 2.3 0 014.6 0{w.locked ? 'v2.3' : ''}" /></svg></button>
              <button aria-label={w.hidden ? 'Hiện' : 'Ẩn'} title={w.hidden ? 'Hiện' : 'Ẩn'} onclick={() => onchange?.(w.id, { hidden: !w.hidden })}><svg viewBox="0 0 16 16"><path d="M1.8 8S4 4 8 4s6.2 4 6.2 4S12 12 8 12 1.8 8 1.8 8z{w.hidden ? 'M3 13L13 3' : 'M8 6.4a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2z'}" /></svg></button>
            </li>
          {:else}<li class="none">Chưa có widget nào. Mở meomaybe để thêm.</li>{/each}
        </ul>
      {/if}
      <div class="bar">
        <button onclick={() => list = !list} aria-expanded={list}>{layers.length} widget</button>
        <button class="done" onclick={() => onleave?.()}>Xong</button>
      </div>
    </div>
  {/if}
</div>

<style>
  .editor { position: absolute; inset: 0; pointer-events: none; font: 13px/1.35 'Onest Variable', 'Segoe UI', sans-serif; color: #f2f2f2; }
  .guide { position: absolute; background: var(--accent); }
  .box { position: absolute; border: 1px solid #fffc; outline: 1px solid #0006; }
  .box.locked { border-style: dashed; }
  .size, .turner { position: absolute; pointer-events: auto; width: 13px; height: 13px; padding: 0; border: 1px solid #0008; background: #fff; border-radius: 2px; }
  .turner { left: 50%; top: -30px; margin-left: -7px; border-radius: 50%; cursor: grab; }
  .turner::after { content: ''; position: absolute; left: 5px; top: 13px; width: 1px; height: 11px; background: #fffc; pointer-events: none; }
  .dock { position: absolute; bottom: 28px; pointer-events: auto; width: 292px; background: oklch(from var(--ground) .19 min(c, .015) h); border-radius: 8px; box-shadow: 0 10px 34px #0008; }
  .mid { left: calc(50% - 146px); } .left { left: 28px; } .right { right: 28px; }
  ul { list-style: none; margin: 0; padding: 6px 6px 0; max-height: 300px; overflow: auto; }
  li { display: flex; align-items: center; border-radius: 5px; }
  li.on { background: oklch(from var(--ground) .28 min(c, .015) h); }
  .none { padding: 10px; color: #c4c4c4; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 6px; border-radius: 5px; cursor: pointer; }
  button:hover:not(:disabled) { background: #ffffff14; }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: -1px; }
  button:disabled { opacity: .28; cursor: default; }
  .name { flex: 1; text-align: left; padding-left: 8px; }
  .name.off { color: #9a9a9a; }
  svg { display: block; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
  .bar { display: flex; justify-content: space-between; padding: 6px; }
  .bar button { padding: 7px 14px; }
  .bar .done { background: var(--accent); color: var(--ground); font-weight: 600; }
</style>
