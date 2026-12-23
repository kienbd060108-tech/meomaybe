<script lang="ts" generics="T extends { id: string; name: string }">
  import type { Snippet } from 'svelte'
  import { tick, untrack } from 'svelte'
  import Icon from './Icon.svelte'
  import Mark from './Mark.svelte'

  // Prints on a strip (`row`) or on a contact sheet (`grid`). Only what is on screen exists in the page, so 1,100 pictures scroll like ten.
  let { label, count, get, pic, current = '', dir = 'row', min = 170, ratio = 9 / 16, onpick, ontry, need, starred, onstar, sub, progress }: {
    label: string; count: number; get: (i: number) => T | undefined; pic: Snippet<[T]>; current?: string; dir?: 'row' | 'grid'; min?: number; ratio?: number
    onpick: (it: T) => void; ontry?: (it: T | null) => void; need?: (from: number, to: number) => void; starred?: (id: string) => boolean; onstar?: (id: string) => void
    sub?: (it: T) => string; progress?: (id: string) => number | undefined
  } = $props()

  const GAP = 14, PAD = 10
  let box: HTMLElement
  let W = $state(0), H = $state(0), at = $state(0)
  let active = $state(0)
  const cap = $derived(sub ? 38 : 24)
  const row = $derived(dir === 'row')
  const cols = $derived(row ? count : Math.max(1, Math.floor((W - 2 * PAD + GAP) / (min + GAP))))
  const cw = $derived(row ? Math.max(96, (H - 2 * PAD - cap) / ratio) : (W - 2 * PAD - GAP * (cols - 1)) / cols)
  const ph = $derived(cw * ratio)
  const step = $derived(row ? cw + GAP : ph + cap + GAP - 4)
  const lines = $derived(row ? count : Math.ceil(count / cols))
  const from = $derived(Math.max(0, Math.floor((at - PAD) / step) - 1))
  const to = $derived(Math.min(lines, Math.ceil((at + (row ? W : H)) / step) + 1))
  const view = $derived.by(() => {
    if (!W || !H) return []
    const a = row ? from : from * cols, b = Math.min(count, row ? to : to * cols)
    return Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k)
  })
  $effect(() => { if (view.length) need?.(view[0], view[view.length - 1]) })

  const left = (i: number) => PAD + (row ? i : i % cols) * (cw + GAP)
  const top = (i: number) => PAD + (row ? 0 : Math.floor(i / cols) * step)

  function reveal(i: number, smooth = true) {
    const a = PAD + (row ? i : Math.floor(i / cols)) * step, size = row ? cw : ph + cap, len = row ? W : H
    const now = row ? box.scrollLeft : box.scrollTop
    const want = a - PAD < now ? a - PAD - step * 0.4 : a + size + PAD > now + len ? a + size + PAD - len + step * 0.4 : now
    if (want !== now) box.scrollTo({ [row ? 'left' : 'top']: want, behavior: smooth ? 'smooth' : 'instant' })
  }
  // Bring the print in use into view when it changes from elsewhere (undo, a theme, the palette).
  $effect(() => {
    if (!current || !W || !H || !count) return
    untrack(() => { for (let i = 0; i < Math.min(count, 400); i++) if (get(i)?.id === current) { active = i; reveal(i, false); break } })
  })

  function wheel(e: WheelEvent) {
    if (!row || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    e.preventDefault()
    box.scrollLeft += e.deltaY
  }
  async function keys(e: KeyboardEvent) {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: row ? 0 : cols, ArrowUp: row ? 0 : -cols, Home: -count, End: count, PageDown: row ? 5 : cols * 3, PageUp: row ? -5 : -cols * 3 }[e.key]
    if (!d || e.altKey) return
    e.preventDefault()
    active = Math.min(count - 1, Math.max(0, active + d))
    reveal(active, false)
    await tick(); await new Promise(requestAnimationFrame)
    box.querySelector<HTMLElement>(`[data-i='${active}']`)?.focus()
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="prints {dir}" role="group" aria-label={label} bind:this={box} bind:clientWidth={W} bind:clientHeight={H}
  onscroll={() => (at = row ? box.scrollLeft : box.scrollTop)} onwheel={wheel} onkeydown={keys} onmouseleave={() => ontry?.(null)}>
  <div class="floor" style:width={row ? `${2 * PAD + count * step - GAP}px` : '100%'} style:height={row ? '100%' : `${2 * PAD + lines * step}px`}>
    {#each view as i (i)}
      {const it = $derived(get(i))}
      <div class="print" style:left="{left(i)}px" style:top="{top(i)}px" style:width="{cw}px">
        {#if it}
          {const p = $derived(progress?.(it.id))}
          <button data-i={i} data-id={it.id} aria-pressed={it.id === current} tabindex={i === active || (active < view[0] && i === view[0]) ? 0 : -1} title={it.name}
            onclick={() => { active = i; onpick(it) }} onmouseenter={() => ontry?.(it)} onfocus={e => e.currentTarget.matches(':focus-visible') && ontry?.(it)} onblur={() => ontry?.(null)}>
            <span class="paper" style:height="{ph}px">{@render pic(it)}
              {#if p !== undefined && p < 1}<span class="load"><i style:width="{p * 100}%"></i></span>{/if}
            </span>
            <span class="name cut">{it.name}</span>
            {#if sub}<span class="sub cut">{sub(it)}</span>{/if}
          </button>
          {#if it.id === current}<Mark w={cw} h={ph} />{/if}
          {#if onstar}<button class={['star', { on: starred?.(it.id) }]} aria-pressed={starred?.(it.id)} aria-label="Yêu thích {it.name}" tabindex="-1" onclick={() => onstar(it.id)}><Icon name={starred?.(it.id) ? 'heart-fill' : 'heart'} /></button>{/if}
        {:else}<span class="paper blank" style:height="{ph}px"></span>{/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .prints { position: relative; width: 100%; height: 100%; overflow: auto; overscroll-behavior: contain }
  .row { overflow-y: hidden; scrollbar-width: none }
  .floor { position: relative }
  .print { position: absolute; contain: layout }
  .print > button:first-child { display: block; width: 100% }
  .print > button:first-child:focus-visible { outline-offset: 3px }
  .paper { display: block; position: relative; overflow: hidden; background: var(--s3); container-type: size }
  .paper :global(img) { width: 100%; height: 100%; object-fit: cover }
  .name { display: block; margin-top: 7px; font-size: 12px; line-height: 16px; color: var(--ink2); transition: color .14s ease-out }
  button:hover > .name, button[aria-pressed='true'] > .name { color: var(--ink) }
  button[aria-pressed='true'] > .name { font-weight: 560 }
  .sub { display: block; font-size: 11.5px; line-height: 14px; color: var(--ink2) }
  .star { position: absolute; top: 6px; right: 6px; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; background: rgb(12 13 15 / .72); color: #fff; opacity: 0; transition: opacity .14s ease-out }
  .print:hover .star, .star:focus-visible, .star.on, .print:focus-within .star { opacity: 1 }
  .load { position: absolute; inset: auto 0 0; height: 4px; background: rgb(0 0 0 / .5) }
  .load i { display: block; height: 100%; background: var(--accent); transition: width .14s linear }
</style>
