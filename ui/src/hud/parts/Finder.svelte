<script lang="ts">
  import { onMount } from 'svelte'
  import { act, applyTheme, applyWall, fold, go, item, jump, redo, remember, store, ui, undo, type Item } from '../core.svelte'
  import { call, asset } from '../../lib/api'
  import { app } from '../../lib/state.svelte'
  import { addWidget, applyBar } from '../acts.svelte'
  import { bars } from '../bars'
  import { rows, tools } from '../index'
  import { kindList } from '../kinds.svelte'
  import { layerName } from '../words'
  import { appear } from './motion'

  // Ctrl+K: any setting, set, picture or action, typed with or without marks.
  type Hit = { group: string; name: string; note?: string; thumb?: string; words: string; run: () => void }
  let q = $state(''), at = $state(0), found = $state.raw<Item[]>([])
  let input: HTMLInputElement, listEl: HTMLElement
  const last = document.activeElement as HTMLElement | null
  const sections = { themes: 'Bộ cảnh', wallpaper: 'Hình nền', widgets: 'Widget', window: 'Window', taskbar: 'Taskbar', glass: 'Kính app', windhawk: 'Windhawk', machine: 'Máy và cài đặt' }

  const all: Hit[] = $derived([
    ...rows.map(([s, r, name, more]) => ({ group: 'Chỉnh', name, note: r ? sections[s] : '', words: fold(`${name} ${more} ${sections[s]}`), run: () => r ? jump(s, r) : go(s) })),
    ...app.snap!.look.widgets.layers.map(l => ({ group: 'Chỉnh', name: layerName(l), note: 'Widget đang có', words: fold(`${layerName(l)} widget`), run: () => go('widgets', { widget: l.id }) })),
    ...([['Hoàn tác', 'undo quay lại ctrl z', undo], ['Làm lại', 'redo ctrl y', redo], ['Chỉnh widget ngay trên màn hình', 'edit kéo thả', () => act('edit', { on: true })], ['Mở kho hình nền', 'thư viện wallpaper library', () => { go('wallpaper'); ui.sheet = { kind: 'library' } }],
      ['Thêm widget', 'add widget mới', () => { go('widgets'); ui.sheet = { kind: 'kinds' } }], ['Trả lại Windows như cũ', 'restore khôi phục', () => jump('machine', 'restore')]] as [string, string, () => void][]).map(([name, more, run]) => ({ group: 'Làm ngay', name, words: fold(`${name} ${more}`), run })),
    ...tools.map(([id, name]) => ({ group: 'Làm ngay', name: `Mở ${name}`, note: 'Windows', words: fold(`mở ${name} ${id}`), run: () => act('tools_open', { id }) })),
    ...store.themes.map(t => ({ group: 'Bộ cảnh', name: t.name, note: t.collection, thumb: item(t.look.wallpaper.item)?.thumb, words: fold(`${t.name} ${t.collection} ${t.note}`), run: () => void applyTheme(t) })),
    ...bars().map(b => ({ group: 'Kiểu taskbar', name: b.name, note: b.note, words: fold(`${b.name} ${b.note} taskbar`), run: () => { go('taskbar'); void applyBar(b) } })),
    ...kindList().map(k => ({ group: 'Thêm widget', name: k.name, note: k.group, words: fold(`${k.name} ${k.group} thêm widget`), run: () => void addWidget(k, app.snap!.look.widgets.layers.at(-1)?.face ?? 'editorial') })),
  ])
  function score(h: Hit, words: string[]) {
    const name = fold(h.name)
    let s = 0
    for (const w of words) {
      if (!h.words.includes(w)) return 0
      s += name.startsWith(w) ? 6 : name.split(' ').some(x => x.startsWith(w)) ? 4 : h.words.split(' ').some(x => x.startsWith(w)) ? 2 : 1
    }
    return s + (name === words.join(' ') ? 5 : name.startsWith(words.join(' ')) ? 3 : 0)
  }
  const hits: Hit[] = $derived.by(() => {
    const words = fold(q).split(/\s+/).filter(Boolean)
    if (!words.length) return all.filter(h => h.group === 'Chỉnh' && !h.note || h.group === 'Làm ngay' && !h.note)
    const by = new Map<string, { s: number; list: { h: Hit; s: number }[] }>()
    for (const h of all) {
      const s = score(h, words)
      if (!s) continue
      const g = by.get(h.group) ?? by.set(h.group, { s: 0, list: [] }).get(h.group)!
      g.list.push({ h, s }); g.s = Math.max(g.s, s)
    }
    const out = [...by.values()].sort((a, b) => b.s - a.s).flatMap(g => g.list.sort((a, b) => b.s - a.s).slice(0, 7).map(x => x.h))
    return [...out, ...found.map(i => ({ group: 'Hình nền', name: i.name, thumb: i.thumb, words: '', run: () => { go('wallpaper'); void applyWall(i) } }))]
  })
  let wait = 0
  $effect(() => {
    const s = q.trim()
    at = 0
    clearTimeout(wait)
    if (s.length < 2) { found = []; return }
    wait = window.setTimeout(() => call<{ items: Item[] }>('library', { q: s, offset: 0, limit: 8 }).then(r => { remember(r.items); if (s === q.trim()) found = r.items }, () => {}), 140)
  })
  onMount(() => { input.focus(); return () => last?.isConnected && last.focus() })
  const close = () => (ui.finder = false)
  function run(h?: Hit) { if (h) { close(); h.run() } }
  function keys(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length)
      requestAnimationFrame(() => listEl.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }))
    } else if (e.key === 'Enter') { e.preventDefault(); run(hits[at]) }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close() }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="veil" onclick={close}></div>
<div class="finder" role="dialog" aria-label="Tìm mọi thứ" in:appear>
  <input bind:this={input} bind:value={q} onkeydown={keys} type="text" role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant="hit{at}" placeholder="Tìm cài đặt, bộ cảnh, hình nền, việc cần làm" spellcheck="false" />
  <div id="hits" role="listbox" aria-label="Kết quả" bind:this={listEl}>
    {#each hits as h, i}
      {#if !i || hits[i - 1].group !== h.group}<p class="group">{h.group}</p>{/if}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="hit" id="hit{i}" role="option" tabindex="-1" aria-selected={i === at} onclick={() => run(h)} onmousemove={() => (at = i)}>
        {#if h.thumb}<img src={asset(h.thumb)} alt="" />{/if}<span class="cut">{h.name}</span>{#if h.note}<span class="note cut">{h.note}</span>{/if}
      </div>
    {:else}<p class="none">Không thấy gì cho “{q}”. Thử một từ ngắn hơn, ví dụ “viền”, “mưa”, “gojo”.</p>{/each}
  </div>
</div>

<style>
  .veil { position: fixed; inset: 0; z-index: 40; background: rgb(8 9 11 / .38) }
  .finder { position: fixed; z-index: 41; top: 6px; right: 12px; width: min(560px, calc(100vw - 24px)); max-height: min(600px, calc(100vh - 24px)); display: grid; grid-template-rows: auto minmax(0, 1fr); background: var(--s2); border-radius: 8px; box-shadow: 0 0 0 1px var(--s4), 0 24px 60px #0008 }
  input { width: 100%; height: 48px; padding: 0 18px; font-size: 15px; background: none; border: 0; border-bottom: 1px solid var(--hair); user-select: text }
  input:focus-visible { outline: none } input::placeholder { color: var(--ink3) }
  #hits { overflow-y: auto; padding: 6px 0 10px }
  .group { padding: 10px 18px 4px; font-size: 12px; color: var(--ink2) }
  .hit { display: flex; align-items: center; gap: 12px; min-height: 34px; padding: 4px 18px; cursor: pointer }
  .hit[aria-selected='true'] { background: var(--s4) }
  .hit img { width: 46px; height: 26px; object-fit: cover; flex: none } .hit .cut { flex: 0 1 auto } .note { color: var(--ink2); margin-left: auto; font-size: 12px; padding-left: 12px }
  .none { padding: 18px; color: var(--ink2) }
</style>
