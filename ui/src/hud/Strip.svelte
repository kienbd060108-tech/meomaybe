<script lang="ts">
  import type { Look } from '../lib/gen/Look'
  import type { Theme } from '../lib/gen/Theme'
  import { app } from '../lib/state.svelte'
  import { asset, call } from '../lib/api'
  import { act, applyTheme, applyWall, favourite, fold, go, item, loadWindows, remember, store, tryOn, ui, type Item, type SheetKind, type Win } from './core.svelte'
  import { applyBar, applyFace, applyWind, loadWind, wind, withFace, type Wind } from './acts.svelte'
  import { bars, dress, styleOf, type Bar } from './bars'
  import Paper from './parts/Paper.svelte'
  import { families, type Family } from './families'
  import { kindName } from './kinds.svelte'
  import { applyAura, auras, type Preset } from './auras.svelte'
  import AuraPrint from './parts/AuraPrint.svelte'
  import StartPrint from './parts/StartPrint.svelte'
  import { starts, applyStart, startOf, type StartKind } from './starts.svelte'
  import { tools } from './index'
  import type { IconName } from './parts/icons'
  import BarPrint from './parts/BarPrint.svelte'
  import Icon from './parts/Icon.svelte'
  import Prints from './parts/Prints.svelte'
  import Select from './parts/Select.svelte'
  import ThemePrint from './parts/ThemePrint.svelte'
  import { low, styleName } from './words'

  const snap = $derived(app.snap!)
  const look = $derived(snap.look)
  const wall = $derived(item(look.wallpaper.item))

  /* sets */
  let collection = $state('')
  const collections = $derived([...new Set(store.themes.map(t => t.collection))])
  const themes = $derived(store.themes.filter(t => !collection || t.collection === collection))

  /* pictures of the same style, the one in use always among them */
  let near = $state.raw<Item[]>([]), nearStyle = $state<string | null>(null)
  $effect(() => {
    if (ui.section !== 'wallpaper') return
    const s = look.wallpaper.item ? wall?.style : ''
    if (s === undefined || s === nearStyle) return
    void call<{ items: Item[] }>('library', { style: s || undefined, offset: 0, limit: 80 }).then(r => { remember(r.items); near = r.items; nearStyle = s }, () => {})
  })
  const pictures = $derived(wall && !near.some(i => i.id === wall.id) ? [wall, ...near] : near)

  /* open windows */
  let q = $state('')
  $effect(() => {
    if (ui.section !== 'glass') return
    void loadWindows()
    const t = setInterval(loadWindows, 3000)
    return () => clearInterval(t)
  })
  const windows = $derived([...new Map(store.windows.map(w => [w.exe, w])).values()].filter(w => fold(`${w.exe} ${w.title}`).includes(fold(q))).map(w => ({ ...w, id: w.exe, name: w.exe })))
  const ruled = (exe: string) => snap.prefs.glass.apps.some(a => a.exe === exe && a.enabled)

  const barList = $derived(bars())

  /* community bars */
  let group = $state('')
  $effect(() => { if (ui.section === 'windhawk' && !wind.loaded) void loadWind() })
  const winds = $derived(wind.themes.filter(t => !group || t.group === group))

  const toolIcon: Record<string, IconName> = { taskmgr: 'chart-line-up', display: 'monitor', taskbar: 'sliders-horizontal', sound: 'speaker-hifi', network: 'network', devmgmt: 'cpu', control: 'wrench', explorer: 'folder', 'restart-explorer': 'arrow-counter-clockwise', 'app-folder': 'folder-open' }
  const toolList = tools.map(([id, name]) => ({ id, name }))

  const one = $derived(ui.widget ? look.widgets.layers.find(l => l.id === ui.widget) : undefined)
  const title = $derived({
    themes: 'Các bộ cảnh', wallpaper: nearStyle ? `Cùng phong cách ${low(wall?.styleLabel || styleName(nearStyle))}` : 'Hình trong kho', widgets: one ? `Kiểu cho ${kindName(one.kind).toLowerCase()}` : 'Kiểu cho cả bộ widget',
    taskbar: ui.row === 'aura' ? 'Kiểu viền sáng' : 'Kiểu taskbar', window: 'Kiểu menu Start', glass: 'Cửa sổ đang mở', windhawk: 'Kiểu của cộng đồng', machine: 'Mở nhanh công cụ Windows',
  }[ui.section])
  const more = $derived(ui.section === 'taskbar' && ui.row === 'aura' ? ['auras', `Xem cả ${auras.list.length} kiểu`] as [SheetKind, string] : ({ themes: ['themes', `Mở kho ${store.themes.length || ''} bộ`], wallpaper: ['library', 'Mở kho hình'], taskbar: ['bars', 'Xem cả bảng'], windhawk: ['windhawk', 'Xem cả bảng'] } as Partial<Record<typeof ui.section, [SheetKind, string]>>)[ui.section])
  const face = $derived(one?.face ?? (new Set(look.widgets.layers.map(l => l.face)).size === 1 ? look.widgets.layers[0].face : ''))
</script>

{#snippet set(t: Theme)}<ThemePrint theme={t} />{/snippet}
{#snippet photo(i: Item)}<img src={asset(i.thumb)} alt="" loading="lazy" decoding="async" />{/snippet}
{#snippet bar(b: Bar)}<BarPrint bar={dress(b, look.taskbar)} thumb={wall?.thumb} />{/snippet}
{#snippet aura(a: Preset)}<AuraPrint preset={a} thumb={wall?.thumb} />{/snippet}
{#snippet startMenu(s: StartKind)}<StartPrint kind={s} {look} thumb={wall?.thumb ?? ''} />{/snippet}
{#snippet hawk(t: Wind)}<BarPrint bar={t.bar} thumb={wall?.thumb} />{/snippet}
{#snippet specimen(f: Family)}
  <Paper family={f} kind={one?.kind ?? 'clock'} />
{/snippet}
{#snippet window(w: Win & { id: string; name: string })}
  <span class={['window', { blocked: w.protection !== 'free', on: ruled(w.exe) }]}>
    {#if wall}<img src={asset(wall.thumb)} alt="" />{/if}
    <span class="pane" style:opacity={ruled(w.exe) && look.glass.enabled ? look.glass.idle : 1}><b class="cut">{w.title || w.exe}</b>{#if w.protection !== 'free'}<Icon name="shield-check" size={20} />{/if}</span>
  </span>
{/snippet}
{#snippet tool(t: { id: string; name: string })}<span class="tool"><Icon name={toolIcon[t.id]} size={28} /></span>{/snippet}

<div class="strip">
  <div class="line head">
    <h2 class="fill">{title}</h2>
    {#if ui.section === 'themes' && collections.length > 1}<div class="pick"><Select bare label="Bộ sưu tập" options={{ '': 'Mọi bộ sưu tập', ...Object.fromEntries(collections.map(c => [c, c])) }} value={collection} onset={v => (collection = v)} /></div>
    {:else if ui.section === 'windhawk'}<div class="pick"><Select bare label="Nhóm" options={{ '': 'Mọi nhóm', ...Object.fromEntries(wind.groups.map(c => [c, c])) }} value={group} onset={v => (group = v)} /></div>
    {:else if ui.section === 'glass'}<input class="field pick wide" type="search" placeholder="Tìm cửa sổ" aria-label="Tìm cửa sổ" bind:value={q} />{/if}
    {#if more && !(ui.section === 'themes' && !store.themes.length)}<button class="button" onclick={() => (ui.sheet = { kind: more[0] })}>{more[1]}</button>{/if}
  </div>
  <div class="roll">
    {#if ui.section === 'themes'}
      {#if !themes.length}<p class="none">Chưa thấy bộ cảnh nào đi kèm app. Tự ghép một cảnh rồi lưu lại, hoặc nhận bộ từ file ở bên phải.</p>{:else}
      <Prints label={title} count={themes.length} get={i => themes[i]} pic={set} current={snap.theme} onpick={applyTheme} ontry={t => tryOn(t?.id ?? null, t?.name, () => t!.look as Look)} />{/if}
    {:else if ui.section === 'wallpaper'}
      <Prints label={title} count={pictures.length} get={i => pictures[i]} pic={photo} current={look.wallpaper.item} onpick={applyWall} starred={id => snap.prefs.favourites.includes(id)} onstar={favourite}
        ontry={t => tryOn(t?.id ?? null, t?.name, l => ({ ...l, wallpaper: { ...l.wallpaper, item: t!.id } }))} />
    {:else if ui.section === 'widgets'}
      <Prints label={title} count={families.length} get={i => families[i]} pic={specimen} current={face} onpick={f => applyFace(f.id)} ontry={f => tryOn(f?.id ?? null, f?.name, l => withFace(l, f!.id, ui.widget))} />
    {:else if ui.section === 'taskbar' && ui.row === 'aura'}
      <Prints label={title} count={auras.list.length} get={i => auras.list[i]} pic={aura} current={look.aura.enabled ? look.aura.preset : ''} onpick={applyAura} ontry={a => tryOn(a?.id ?? null, a?.name, l => ({ ...l, aura: { ...l.aura, ...a!.aura, enabled: true } }))} />
    {:else if ui.section === 'window'}
      <Prints label={title} count={starts.list.length} get={i => starts.list[i]} pic={startMenu} current={startOf(look.start)} onpick={applyStart} ontry={s => tryOn(s?.id ?? null, s?.name, l => ({ ...l, start: { ...s!.start, enabled: true } }))} />
    {:else if ui.section === 'taskbar'}
      <Prints label={title} count={barList.length} get={i => barList[i]} pic={bar} current={styleOf(look.taskbar)} onpick={applyBar} ontry={b => tryOn(b?.id ?? null, b?.name, l => ({ ...l, taskbar: dress(b!, l.taskbar) }))} />
    {:else if ui.section === 'glass'}
      {#if store.windowsError}<p class="none">{store.windowsError} <button class="link" onclick={loadWindows}>Thử lại</button></p>
      {:else if !windows.length}<p class="none">{q ? `Không có cửa sổ nào khớp “${q}”.` : 'Không có cửa sổ nào đang mở. Mở một app rồi nó sẽ hiện ở đây.'}</p>
      {:else}<Prints label={title} count={windows.length} get={i => windows[i]} pic={window} current={ui.exe ?? ''} onpick={w => go('glass', { exe: w.exe })} />{/if}
    {:else if ui.section === 'windhawk'}
      {#if wind.loaded && !winds.length}<p class="none">Chưa có kiểu nào trong gói dữ liệu của app. Bạn vẫn dán được cấu hình Windhawk ở mục Nhập và xuất JSON.</p>
      {:else if wind.loaded}<Prints label={title} count={winds.length} get={i => winds[i]} pic={hawk} current={wind.current} onpick={applyWind} ontry={t => tryOn(t?.id ?? null, t?.name, l => ({ ...l, taskbar: { ...t!.bar, monitors: l.taskbar.monitors } }))} />
      {:else}<p class="none">Đang đọc danh sách kiểu.</p>{/if}
    {:else}
      <Prints label={title} count={toolList.length} get={i => toolList[i]} pic={tool} onpick={t => act('tools_open', { id: t.id })} />
    {/if}
  </div>
</div>

<style>
  .strip { height: var(--strip); display: grid; grid-template: 38px minmax(0, 1fr) / minmax(0, 1fr); padding: 0 14px 10px; border-top: 1px solid var(--hair) }
  .head { padding: 0 10px; margin-top: 6px }
  h2 { color: var(--ink2); white-space: nowrap }
  .pick { width: 158px } .wide { width: 200px }
  .roll { min-height: 0 }
  .none { padding: 22px 10px; color: var(--ink2) }
  .window { position: absolute; inset: 0; background: var(--s4) }
  .pane { position: absolute; inset: 16% 12% -8%; background: #f4f5f7; color: #1c1d21; display: grid; grid-template-rows: auto 1fr; justify-items: center; align-items: center }
  .pane b { font-weight: 500; font-size: 11.5px; line-height: 14px; padding: 5px 8px; width: 100%; background: #dfe2e8 }
  .blocked .pane { background: #b9bdc6; color: #33363d }
  .tool { position: absolute; inset: 0; display: grid; place-items: center; color: var(--ink2) }
  @media (max-height: 700px) {   .strip { grid-template-rows: 34px minmax(0, 1fr); padding-bottom: 4px } .head { margin-top: 2px } }
</style>
