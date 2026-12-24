<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SvelteMap } from 'svelte/reactivity'
  import type { Theme } from '../../lib/gen/Theme'
  import type { Widget } from '../../lib/gen/Widget'
  import { call, on, asset } from '../../lib/api'
  import { app } from '../../lib/state.svelte'
  import { act, addOwn, applyTheme, applyWall, favourite, fold, item, remember, say, store, ui, type Item } from '../core.svelte'
  import { bars, dress, styleOf, type Bar } from '../bars'
  import { familyOf, families } from '../families'
  import { kindList, type Kind } from '../kinds.svelte'
  import { addWidget, applyBar, applyWind, wind, type Wind } from '../acts.svelte'
  import { kinds, styleName } from '../words'
  import { applyAura, auras, type Preset } from '../auras.svelte'
  import AuraPrint from './AuraPrint.svelte'
  import BarPrint from './BarPrint.svelte'
  import Paper from './Paper.svelte'
  import Icon from './Icon.svelte'
  import { lift } from './motion'
  import Prints from './Prints.svelte'
  import Select from './Select.svelte'
  import ThemePrint from './ThemePrint.svelte'

  const sheet = $derived(ui.sheet!)
  const snap = $derived(app.snap!)
  const wall = $derived(item(snap.look.wallpaper.item)?.thumb ?? '')
  let q = $state('')
  let first: HTMLInputElement
  onMount(() => first?.focus())

  /* ---------- pictures: pages of the library, fetched as they scroll into view ---------- */
  const PAGE = 120
  let source = $state<'mine' | 'fav' | 'web'>('mine'), style = $state(''), kind = $state(''), provider = $state('wallhaven')
  let pages = new SvelteMap<number, Item[]>()
  let total = $state(0), run = 0, busy = $state(false), wrong = $state(''), webPage = 0, over = $state(false)
  const asked = new Set<number>()
  let wait = 0

  async function page(n: number, mark = run) {
    if (asked.has(n)) return
    asked.add(n)
    try {
      const r = await call<{ total: number; items: Item[]; styles?: { id: string; label: string; count: number }[] }>('library', { kind: kind || undefined, style: source === 'fav' ? 'favourites' : style || undefined, q: q.trim() || undefined, offset: n * PAGE, limit: PAGE })
      if (mark !== run) return
      remember(r.items); total = r.total; pages.set(n, r.items); if (r.styles?.length) labels = r.styles
    } catch (e) { if (mark === run) wrong = say(e) }
  }
  let labels = $state.raw<{ id: string; label: string; count: number }[]>([])
  async function web(mark: number) {
    busy = true
    try {
      const r = await call<{ items: Item[]; hasMore: boolean }>('online_search', { provider, q: q.trim(), page: ++webPage })
      if (mark !== run) return
      webAll = [...webAll, ...r.items.filter(i => !webAll.some(x => x.id === i.id))]
      total = webAll.length; webEnd = !r.hasMore
    } catch (e) { if (mark === run) { wrong = say(e); webEnd = true } } finally { if (mark === run) busy = false }
  }
  let webAll = $state.raw<Item[]>([]), webEnd = $state(false)
  function again() {
    const mark = ++run
    asked.clear(); pages.clear(); wrong = ''; webAll = []; webPage = 0; webEnd = false; total = 0
    if (source !== 'web') void page(0, mark)
    else if (q.trim()) void web(mark)
  }
  $effect(() => {
    if (sheet.kind !== 'library') return
    void [source, style, kind, provider, q]
    clearTimeout(wait)
    wait = window.setTimeout(() => untrack(again), q ? (source === 'web' ? 500 : 160) : 0)
  })
  const picture = (i: number) => source === 'web' ? webAll[i] : pages.get(Math.floor(i / PAGE))?.[i % PAGE]
  function need(a: number, b: number) {
    if (source !== 'web') for (let n = Math.floor(a / PAGE); n <= Math.floor(b / PAGE); n++) void page(n)
    else if (b >= webAll.length - 4 && !busy && !webEnd && webAll.length) void web(run)
  }
  async function takePicture(i: Item) {
    let it: Item | undefined = i
    if (source === 'web') {
      store.downloads[i.id] = 0
      it = await act<Item>('online_get', { item: $state.snapshot(i) })
      delete store.downloads[i.id]
      if (!it?.id) return
      remember([it])
    }
    if (sheet.pick) { sheet.pick.done(it); ui.sheet = null } else await applyWall(it)
  }
  async function own(paths?: string[]) {
    const got = await addOwn(paths)
    if (got.length) { source = 'mine'; again(); if (got.length === 1) void takePicture(got[0]) }
  }
  // The shell tells which files were dropped; a browser page never learns their paths.
  onMount(() => {
    const off = [on('tauri://drag-enter', () => { over = sheet.kind === 'library' }), on('tauri://drag-leave', () => { over = false }), on('tauri://drag-drop', (d: { paths: string[] }) => { over = false; if (sheet.kind === 'library' && d.paths?.length) void own(d.paths) })]
    return () => off.forEach(f => f())
  })
  const providers = { wallhaven: 'Wallhaven', pexels: 'Pexels', unsplash: 'Unsplash', pixabay: 'Pixabay' }

  /* ---------- the other sheets are short lists ---------- */
  let group = $state('')
  const words = (s: string) => fold(q).split(/\s+/).every(w => fold(s).includes(w))
  const themes = $derived(store.themes.filter(t => (!group || t.collection === group) && words(`${t.name} ${t.note} ${t.collection}`)))
  const barList = $derived(bars().filter(b => words(`${b.name} ${b.note}`)))
  const kindsNow = $derived(kindList().filter(x => (!group || x.group === group) && words(`${x.name} ${x.group}`)))
  const auraList = $derived(auras.list.filter(a => (!group || a.group === group) && words(`${a.name} ${a.group}`)))
  const winds = $derived(wind.themes.filter(t => (!group || t.group === group) && words(`${t.name} ${t.author} ${t.group}`)))
  const groups = $derived(sheet.kind === 'themes' ? [...new Set(store.themes.map(t => t.collection))] : sheet.kind === 'kinds' ? [...new Set(kindList().map(x => x.group))] : sheet.kind === 'windhawk' ? wind.groups : sheet.kind === 'auras' ? [...new Set(auras.list.map(a => a.group))] : [])
  const face = $derived(familyOf(snap.look.widgets.layers.at(-1)?.face ?? '') ?? families[0])

  const title = $derived(sheet.pick?.title ?? { themes: 'Tất cả bộ cảnh', library: 'Kho hình nền', kinds: 'Thêm widget', bars: 'Kiểu taskbar', auras: 'Viền sáng quanh màn hình', windhawk: 'Kiểu Windhawk' }[sheet.kind])
  const count = $derived({ themes: themes.length, library: total, kinds: kindsNow.length, bars: barList.length, auras: auraList.length, windhawk: winds.length }[sheet.kind])
  const unit = $derived({ themes: 'bộ', library: 'hình', kinds: 'loại', bars: 'kiểu', auras: 'kiểu', windhawk: 'kiểu' }[sheet.kind])
  const reset = () => { q = ''; style = ''; kind = ''; group = '' }
</script>

{#snippet photo(i: Item)}<img src={asset(i.thumb)} alt="" loading="lazy" decoding="async" />{/snippet}
{#snippet set(t: Theme)}<ThemePrint theme={t} />{/snippet}
{#snippet bar(b: Bar)}<BarPrint bar={dress(b, snap.look.taskbar)} thumb={wall} />{/snippet}
{#snippet aura(a: Preset)}<AuraPrint preset={a} thumb={wall} />{/snippet}
{#snippet hawk(t: Wind)}<BarPrint bar={t.bar} thumb={wall} />{/snippet}
{#snippet sort(x: Kind)}
  <Paper family={face} kind={x.id} fill={0.8} most={0.9} />
{/snippet}

<div class="sheet" role="dialog" aria-label={title} tabindex="-1" transition:lift>
  <header>
    <h2>{title}</h2>
    <span class="count">{sheet.kind === 'library' && source === 'web' && !q.trim() ? '' : `${count.toLocaleString('vi-VN')} ${unit}`}</span>
    <input class="field search" type="search" bind:this={first} bind:value={q} placeholder={sheet.kind === 'library' && source === 'web' ? 'Tìm trên mạng: mountain, r34, castle' : 'Tìm, có dấu hay không đều được'} aria-label="Tìm trong {title.toLowerCase()}" />
    <button class="button" onclick={() => (ui.sheet = null)}>Đóng</button>
  </header>
  <div class="filters">
    {#if sheet.kind === 'library'}
      <div class="tabs" role="radiogroup" aria-label="Nguồn hình">
        {#each [['mine', 'Trong máy'], ['fav', 'Yêu thích'], ['web', 'Trên mạng']] as const as [k, n]}<button role="radio" aria-checked={source === k} onclick={() => (source = k)}>{n}</button>{/each}
      </div>
      {#if source === 'web'}<div class="pick"><Select bare label="Nguồn" options={providers} value={provider} onset={v => (provider = v)} /></div><span class="hint fill cut">Đã lọc nội dung người lớn.</span>
      {:else}
        {#if source === 'mine'}<div class="pick"><Select bare label="Phong cách" options={{ '': 'Phong cách', ...Object.fromEntries(labels.map(s => [s.id, `${s.label || styleName(s.id)} (${s.count})`])) }} value={style} onset={v => (style = v)} /></div>{/if}
        <div class="pick"><Select bare label="Loại" options={{ '': 'Mọi loại', ...kinds }} value={kind} onset={v => (kind = v)} /></div><span class="fill"></span>
      {/if}
      {#if source !== 'web'}<button class="button" onclick={() => own()}><Icon name="folder-open" />Thêm hình</button>{/if}
    {:else if groups.length}
      <div class="tabs many" role="radiogroup" aria-label="Lọc theo nhóm">
        {#each ['', ...groups] as g (g)}<button role="radio" aria-checked={group === g} onclick={() => (group = g)}>{g || 'Tất cả'}</button>{/each}
      </div>
    {/if}
  </div>

  <div class="floor">
    {#if wrong}
      <div class="empty"><p>{wrong}</p><button class="button" onclick={again}>Thử lại</button></div>
    {:else if sheet.kind === 'library' && source === 'web' && !q.trim()}
      <div class="empty"><p>Gõ thứ bạn muốn tìm, tiếng Anh cho nhiều kết quả nhất.</p>
        <div class="wrap">{#each ['skyline r34', 'dark castle', 'night city rain', 'cherry blossom', 'deep sea'] as s}<button class="button" onclick={() => (q = s)}>{s}</button>{/each}</div></div>
    {:else if !count && !busy && (sheet.kind !== 'library' || source !== 'mine' || pages.size)}
      <div class="empty">
        {#if source === 'fav' && !q && sheet.kind === 'library'}<p>Chưa có hình yêu thích. Bấm trái tim trên một hình để giữ nó ở đây.</p><button class="button" onclick={() => (source = 'mine')}>Xem hình trong máy</button>
        {:else}<p>Không có gì khớp{q ? ` với “${q}”` : ' bộ lọc này'}.</p><button class="button" onclick={reset}>Bỏ tìm và lọc</button>{/if}
      </div>
    {:else if sheet.kind === 'library'}
      <Prints dir="grid" min={196} label={title} {count} get={picture} pic={photo} {need} current={sheet.pick ? '' : snap.look.wallpaper.item} onpick={takePicture}
        starred={id => snap.prefs.favourites.includes(id)} onstar={source === 'web' ? undefined : favourite} progress={id => store.downloads[id]} />
    {:else if sheet.kind === 'themes'}
      <Prints dir="grid" min={232} label={title} {count} get={i => themes[i]} pic={set} current={snap.theme} onpick={t => { ui.sheet = null; void applyTheme(t) }} sub={t => t.note || t.collection} />
    {:else if sheet.kind === 'bars'}
      <Prints dir="grid" min={232} ratio={0.42} label={title} {count} get={i => barList[i]} pic={bar} current={styleOf(snap.look.taskbar)} onpick={applyBar} sub={b => b.note} />
    {:else if sheet.kind === 'auras'}
      <Prints dir="grid" min={232} label={title} {count} get={i => auraList[i]} pic={aura} current={snap.look.aura.enabled ? snap.look.aura.preset : ''} onpick={applyAura} sub={a => a.group} />
    {:else if sheet.kind === 'windhawk'}
      <Prints dir="grid" min={232} ratio={0.42} label={title} {count} get={i => winds[i]} pic={hawk} current={wind.current} onpick={applyWind} sub={t => t.author ? `của ${t.author}` : t.group} />
    {:else}
      <Prints dir="grid" min={180} label={title} {count} get={i => kindsNow[i]} pic={sort} onpick={x => { ui.sheet = null; void addWidget(x, face.id as Widget['face']) }} />
    {/if}
    {#if over}<div class="drop"><p>Thả hình vào đây để thêm vào kho</p></div>{/if}
  </div>
</div>

<style>
  .sheet { position: absolute; inset: 0; z-index: 10; background: var(--s1); display: grid; grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr) }
  .sheet:focus-visible { outline: none }
  header { display: flex; align-items: center; gap: 12px; padding: 14px 24px 8px }
  h2 { font-size: 15px; font-weight: 640; white-space: nowrap }
  .count { color: var(--ink2); white-space: nowrap; flex: 1; font-variant-numeric: tabular-nums }
  .search { width: 290px; flex: 0 1 290px }
  .filters { display: flex; align-items: center; gap: 8px; padding: 0 24px 8px; min-height: 0 }
  .tabs { display: flex; gap: 0 14px; margin-right: 8px }
  .many { flex-wrap: wrap }
  .tabs button { min-height: 28px; color: var(--ink2); white-space: nowrap; transition: color .14s ease-out }
  .tabs button:hover { color: var(--ink) }
  .tabs button[aria-checked='true'] { color: var(--ink); font-weight: 640 }
  .pick { width: 158px; flex: 0 1 158px; min-width: 96px }
  .filters > .button { white-space: nowrap }
  .floor { position: relative; min-height: 0; padding: 0 14px }
  .empty { height: 100%; display: grid; gap: 14px; place-content: center; justify-items: center; text-align: center; color: var(--ink2); padding: 24px }
  .drop { position: absolute; inset: 0 14px 14px; display: grid; place-items: center; background: color-mix(in oklch, var(--s1), transparent 12%); outline: 2px dashed var(--accent); outline-offset: -8px; font-size: 15px; pointer-events: none }
  .sort { position: absolute; inset: 0 }
</style>
