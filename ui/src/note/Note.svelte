<script lang="ts">
  // One note widget in a window of its own, to write in. What is typed here is what the widget on the desktop says.
  import { asset, call } from '../lib/api'
  import { app, connect, patch } from '../lib/state.svelte'
  import { clean } from './clean'
  const id = new URLSearchParams(location.search).get('id')
  void connect()
  const i = $derived(app.snap?.look.widgets.layers.findIndex(w => w.id === id) ?? -1)
  const w = $derived(app.snap?.look.widgets.layers[i])
  const pal = $derived(app.snap?.look.palette)
  let el = $state<HTMLElement>(), pinned = $state(false), wrong = $state(''), wait = 0, last = ''
  const MINE = /^\/user\/library\/note-[\w.-]+$/
  const show = (src: string) => MINE.test(src) ? asset(src) : null
  const store = (src: string) => { const p = src.replace(/^.*?(?=\/user\/library\/)/, ''); return MINE.test(p) ? p : null }
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')
  // Filled once, and again only when it was changed somewhere else (undo, the control window).
  $effect(() => { if (el && w) { const h = w.props.html ?? esc(String(w.props.text ?? '')); if (h !== last && document.activeElement !== el) { last = h; el.innerHTML = clean(h, show) } } })
  $effect(() => { if (app.snap && i < 0) void call('window', { do: 'close' }) })
  function save() {
    clearTimeout(wait)
    wait = window.setTimeout(() => {
      if (!el || i < 0) return
      for (const b of el.querySelectorAll('input')) b.toggleAttribute('checked', b.checked)
      const html = clean(el.innerHTML, store), text = el.innerText.replace(/\n{3,}/g, '\n\n').trim()
      if (html.length > 19000) { wrong = 'Ghi chú dài quá, phần cuối chưa được lưu. Hãy tách sang ghi chú khác.'; return }
      wrong = ''; last = html
      patch(`/look/widgets/layers/${i}/props`, { ...$state.snapshot(w!.props), html, text }, `note-${id}`)
    }, 350)
  }
  const say = (cmd: string) => { el?.focus(); document.execCommand(cmd); save() }
  function tick() { el?.focus(); document.execCommand('insertHTML', false, '<div><input type="checkbox"> </div>'); save() }
  async function picture(f: File) {
    try {
      const b = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = new OffscreenCanvas(Math.round(b.width * k), Math.round(b.height * k))
      c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height)
      const bytes = [...new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: .85 })).arrayBuffer())]
      const src = await call<string>('note_image', { bytes })
      el?.focus(); document.execCommand('insertHTML', false, `<img src="${asset(src)}">`); save()
    } catch { wrong = 'Không chèn được ảnh này.' }
  }
  function paste(e: ClipboardEvent) {
    e.preventDefault()
    const f = [...e.clipboardData?.files ?? []].find(f => f.type.startsWith('image/'))
    if (f) void picture(f); else document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? '')
  }
  const tools = [['bold', 'Đậm', 'B'], ['italic', 'Nghiêng', 'I'], ['underline', 'Gạch chân', 'U'], ['strikeThrough', 'Gạch ngang', 'S'], ['insertUnorderedList', 'Danh sách', '•']]
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') void call('window', { do: 'close' }) }} />
<main style:--ground={pal?.ground ?? '#1c1e22'} style:--ink={pal?.ink ?? '#f1f2f4'} style:--accent={pal?.accent ?? '#9db8e8'}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header onpointerdown={e => { if (!(e.target as Element).closest('button, label')) void call('window', { do: 'drag' }) }}>
    {#each tools as [cmd, name, sign]}<button aria-label={name} title={name} data-k={sign} onpointerdown={e => e.preventDefault()} onclick={() => say(cmd)}>{sign}</button>{/each}
    <button aria-label="Ô đánh dấu" title="Ô đánh dấu" onpointerdown={e => e.preventDefault()} onclick={tick}>☑</button>
    <label title="Chèn ảnh"><input type="file" accept="image/*" aria-label="Chèn ảnh" onchange={e => { const f = e.currentTarget.files?.[0]; if (f) void picture(f); e.currentTarget.value = '' }} />Ảnh</label>
    <i></i>
    <button class={{ on: pinned }} aria-pressed={pinned} onclick={() => { pinned = !pinned; void call('window', { do: 'pin', on: pinned }) }}>Ghim</button>
    <button aria-label="Đóng" title="Đóng" onclick={() => call('window', { do: 'close' })}>✕</button>
  </header>
  <div class="page" bind:this={el} contenteditable="true" role="textbox" tabindex="0" aria-multiline="true" aria-label="Nội dung ghi chú" data-hint="Viết gì đó" spellcheck="false" oninput={save} onclick={e => { if ((e.target as Element).tagName === 'INPUT') save() }} onpaste={paste} onblur={save}></div>
  {#if wrong}<p role="alert">{wrong}</p>{/if}
</main>

<style>
  :global(html, body) { margin: 0; height: 100%; overflow: hidden }
  main { height: 100vh; display: grid; grid-template-rows: 36px 1fr auto; background: var(--ground); color: var(--ink); font: 16px/1.5 'Hanken Grotesk Variable', 'Segoe UI', sans-serif }
  header { display: flex; align-items: center; gap: 2px; padding: 0 6px; border-bottom: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); cursor: default; user-select: none }
  header i { flex: 1 } button, label { min-width: 28px; height: 28px; padding: 0 7px; border: 0; background: none; color: inherit; font: inherit; font-size: 14px; border-radius: 5px; display: grid; place-items: center; cursor: pointer }
  button:hover, label:hover { background: color-mix(in srgb, var(--ink) 13%, transparent) } .on { color: var(--accent) } label:focus-within, button:focus-visible { outline: 2px solid var(--accent) }
  label input { position: absolute; opacity: 0; width: 1px }
  [data-k='B'] { font-weight: 750 } [data-k='I'] { font-style: italic } [data-k='U'] { text-decoration: underline } [data-k='S'] { text-decoration: line-through }
  .page { overflow-y: auto; padding: 14px 18px; outline: none; user-select: text } .page:empty::before { content: attr(data-hint); opacity: .5 }
  .page :global(img) { max-width: 100%; display: block; margin: 8px 0 } .page :global(input) { width: 17px; height: 17px; accent-color: var(--accent); vertical-align: -3px; margin: 0 6px 0 0 } .page :global(ul) { margin: 4px 0; padding-left: 22px }
  p { margin: 0; padding: 8px 18px; font-size: 13.5px }
</style>
