<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { call } from '../lib/api'
  import { loadKinds } from './kinds.svelte'
  import { connect, app } from '../lib/state.svelte'
  import { back, go, listen, redo, say, ui, undo, act, type Section } from './core.svelte'
  import Dialog from './parts/Dialog.svelte'
  import Finder from './parts/Finder.svelte'
  import Icon from './parts/Icon.svelte'
  import Sheet from './parts/Sheet.svelte'
  import Toasts from './parts/Toasts.svelte'
  import StageView from './stage/StageView.svelte'
  import Strip from './Strip.svelte'
  import Bar from './sections/Bar.svelte'
  import Glass from './sections/Glass.svelte'
  import Machine from './sections/Machine.svelte'
  import Themes from './sections/Themes.svelte'
  import Wall from './sections/Wall.svelte'
  import Widgets from './sections/Widgets.svelte'
  import Window from './sections/Window.svelte'
  import Windhawk from './sections/Windhawk.svelte'

  const sections: [Section, string][] = [['themes', 'Bộ cảnh'], ['wallpaper', 'Hình nền'], ['widgets', 'Widget'], ['taskbar', 'Taskbar'], ['window', 'Window'], ['glass', 'Kính app'], ['windhawk', 'Windhawk']]
  const panes = { themes: Themes, wallpaper: Wall, widgets: Widgets, taskbar: Bar, window: Window, glass: Glass, windhawk: Windhawk, machine: Machine }
  const Pane = $derived(panes[ui.section])
  const snap = $derived(app.snap)
  const tone = $derived(!snap || snap.prefs.hud.tone === 'auto' ? snap?.look.palette.dark ?? true ? 'dark' : 'light' : snap.prefs.hud.tone)

  let trouble = $state('')
  const start = () => { trouble = ''; Promise.all([loadKinds(), connect()]).then(listen, e => (trouble = say(e))).finally(async () => {
    // The window stays hidden until there is something finished to show.
    await tick(); await document.fonts.ready
    // Not through requestAnimationFrame: a hidden WebView2 window never gets a frame.
    void call('window', { do: 'ready' }).catch(() => {})
  }) }
  onMount(start)

  const typing = (e: Event) => { const t = e.target as HTMLElement; return t.matches('textarea, [type=text], [type=search], [type=password], input:not([type])') && !t.matches('[inputmode=decimal]') }
  function keys(e: KeyboardEvent) {
    const k = e.key.toLowerCase()
    if (e.ctrlKey && k === 'k') { e.preventDefault(); ui.finder = !ui.finder }
    else if (ui.finder || ui.dialog) return
    else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); back() }
    else if (e.ctrlKey && !typing(e) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); void redo() }
    else if (e.ctrlKey && !typing(e) && k === 'z') { e.preventDefault(); void undo() }
    else if (e.ctrlKey && !e.altKey && !e.shiftKey && +k >= 1 && +k <= 7) { e.preventDefault(); go(sections[+k - 1][0]) }
    else if (e.key === 'Escape') { if (ui.sheet) ui.sheet = null; else if (ui.row) ui.row = null }
  }
</script>

<svelte:window onkeydown={keys} />

<div class="hud" data-tone={tone} style:--g={snap?.look.palette.ground ?? '#17191d'} style:--a={snap?.look.palette.accent ?? '#8fb7ff'}>
  <!-- Where the WebView does not know `app-region`, the press is handed to the shell instead. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header class="drag" onmousedown={e => { if (!e.button && !(e.target as Element).closest('.nodrag')) void call('window', { do: 'drag' }).catch(() => {}) }} ondblclick={e => { if (!(e.target as Element).closest('.nodrag')) void call('window', { do: 'maximise' }).catch(() => {}) }}>
    <span class="mark">meomaybe</span>
    <nav class="nodrag" aria-label="Các phần">
      {#each sections as [id, name] (id)}<button aria-current={ui.section === id ? 'page' : undefined} data-text={name} onclick={() => go(id)}>{name}</button>{/each}
    </nav>
    <button class="find nodrag" onclick={() => (ui.finder = true)}><Icon name="magnifying-glass" /><span class="fill">Tìm mọi thứ</span><span class="key">Ctrl K</span></button>
    <div class="tools nodrag">
      <button class="ghost" aria-label="Quay lại" title="Quay lại (Alt+Trái)" disabled={!ui.depth && !ui.sheet} onclick={back}><Icon name="caret-left" /></button>
      <button class="ghost" aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)" disabled={!snap?.canUndo} onclick={undo}><Icon name="arrow-u-up-left" /></button>
      <button class="ghost" aria-label="Làm lại" title="Làm lại (Ctrl+Y)" disabled={!snap?.canRedo} onclick={redo}><Icon name="arrow-u-up-right" /></button>
      <button class="ghost gear" aria-label="Máy và cài đặt" title="Máy và cài đặt" aria-current={ui.section === 'machine' ? 'page' : undefined} onclick={() => go('machine')}><Icon name="gear-six" size={18} /></button>
      <button class="ghost" aria-label="Thu nhỏ" title="Thu nhỏ" onclick={() => act('window', { do: 'minimise' })}><Icon name="minus" /></button>
      <button class="ghost" aria-label="Đóng, meomaybe vẫn chạy dưới khay" title="Đóng, meomaybe vẫn chạy dưới khay" onclick={() => act('window', { do: 'hide' })}><Icon name="x" /></button>
    </div>
  </header>

  {#if snap}
    <main>
      <div class="left">
        <div class={['work', { away: ui.sheet }]}><StageView /><Strip /></div>
        {#if ui.sheet}{#key ui.sheet.kind}<Sheet />{/key}{/if}
        <Toasts />
      </div>
      {#key ui.section + (ui.widget ?? '') + (ui.exe ?? '')}<aside aria-label="Chỉnh"><div class="scroll"><div class="sheet"><Pane /></div></div></aside>{/key}
    </main>
    {#if ui.finder}<Finder />{/if}
    {#if ui.dialog}<Dialog />{/if}
  {:else if trouble}
    <div class="trouble"><h1>Chưa nối được với meomaybe</h1><p>{trouble}</p><button class="button main" onclick={start}>Thử lại</button></div>
  {/if}
</div>

<style>
  header { display: flex; align-items: center; gap: 18px; padding: 0 8px 0 24px; border-bottom: 1px solid var(--hair); min-width: 0 }
  .mark { font-weight: 720; font-size: 15px; letter-spacing: -.01em }
  nav { display: flex; gap: 2px; flex: 1; min-width: 0 }
  nav button { min-height: 30px; padding: 0 9px; color: var(--ink2); white-space: nowrap; display: inline-grid; align-content: center; justify-items: center; transition: color .14s ease-out }
  /* The hidden bold copy keeps the words from moving when one of them becomes current. */
  nav button::after { content: attr(data-text); font-weight: 680; height: 0; visibility: hidden; overflow: hidden }
  nav button:hover { color: var(--ink) }
  nav button[aria-current] { color: var(--ink); font-weight: 680 }
  .find { width: 210px; flex: 0 1 210px; min-width: 128px; height: 30px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: var(--s3); border-radius: 6px; color: var(--ink2); white-space: nowrap; overflow: hidden; transition: background .14s ease-out }
  .find:hover { background: var(--s4); color: var(--ink) }
  .key { font-size: 12px }
  .tools { display: flex; gap: 2px }
  .gear[aria-current] { color: var(--ink); background: var(--s3) }
  main { display: grid; grid-template-columns: minmax(0, 1fr) clamp(364px, 36vw, 470px); min-height: 0 }
  .left { position: relative; min-height: 0; min-width: 0; overflow: hidden }
  .work { position: absolute; inset: 0; display: grid; grid-template: minmax(0, 1fr) auto / minmax(0, 1fr) }
  /* Behind a raised sheet nothing needs painting; the wait lets the lift finish first. */
  .away { visibility: hidden; transition: visibility 0s .26s }
  aside { background: var(--s2); border-left: 1px solid var(--hair); min-width: 0; min-height: 0; container-type: inline-size }
  /* The page keeps the full width, so lines reach the edge and nothing shifts when the scroll bar appears. */
  .scroll { height: 100%; overflow: hidden auto } .sheet { width: 100cqw }
  .trouble { display: grid; place-content: center; justify-items: center; gap: 12px; text-align: center; padding: 40px }
  .trouble h1 { font-size: 20px; line-height: 26px; font-weight: 640 } .trouble p { color: var(--ink2); max-width: 46ch }
  @media (max-width: 1120px) { header { gap: 10px; padding-left: 16px } nav button { padding: 0 6px } .find { flex-basis: 140px } .key { display: none } }
</style>
