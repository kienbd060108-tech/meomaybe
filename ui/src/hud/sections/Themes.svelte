<script lang="ts">
  import type { Section } from '../core.svelte'
  import type { Look } from '../../lib/gen/Look'
  import type { Theme } from '../../lib/gen/Theme'
  import { app } from '../../lib/state.svelte'
  import { asset } from '../../lib/api'
  import { act, files, go, item, jump, loadThemes, saveAs, store, ui } from '../core.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Switch from '../parts/Switch.svelte'
  import { auraLine, startLine, barLine, castLine, glassLine, trailLine, widgetLine } from '../words'
  import Pane from './Pane.svelte'

  const snap = $derived(app.snap!)
  const trying = $derived(ui.preview && ui.hover ? store.themes.find(t => t.id === ui.hover) : undefined)
  const theme = $derived(trying ?? store.themes.find(t => t.id === snap.theme))
  const look = $derived((trying?.look ?? snap.look) as Look)
  const wall = $derived(item(look.wallpaper.item))
  const mine = $derived(store.themes.filter(t => !t.builtIn))
  const parts = $derived([
    ['Hình nền', wall?.name ?? (look.wallpaper.item ? 'Đang tải' : 'Để nguyên của Windows'), 'wallpaper', null],
    ['Taskbar', barLine(look.taskbar), 'taskbar', null],
    ['Widget', widgetLine(look.widgets), 'widgets', null],
    ['Chibi', castLine(look.chibi), 'taskbar', 'chibi'],
    ['Vệt chuột', trailLine(look.trail), 'taskbar', 'trail'],
    ['Viền sáng', auraLine(look.aura), 'taskbar', 'aura'],
    ['Window', startLine(look.start), 'window', null],
    ['Kính app', glassLine(look.glass), 'glass', null],
  ] as [string, string, Section, string | null][])
  const tones = $derived([look.palette.ground, look.palette.ink, look.palette.muted, look.palette.accent, look.palette.accent2])

  let name = $state(''), renaming = $state<string | null>(null), newName = $state('')
  async function save() {
    const n = name.trim()
    if (n && await act('theme_save', { name: n }, `Đã lưu “${n}” vào bộ của bạn.`)) { name = ''; await loadThemes() }
  }
  async function rename(t: Theme) {
    if (renaming !== t.id) return
    const n = newName.trim()
    renaming = null
    if (!n || n === t.name) return
    if (await act('theme_rename', { id: t.id, name: n }, `Đã đổi tên thành “${n}”.`)) await loadThemes()
  }
  const drop = (t: Theme) => (ui.dialog = { title: `Xoá bộ “${t.name}”?`, body: ['Bộ này sẽ mất khỏi danh sách của bạn. Cảnh đang dùng trên màn hình không đổi.'], yes: 'Xoá bộ này', run: async () => { if (await act('theme_delete', { id: t.id }, 'Đã xoá.')) await loadThemes() } })
  async function out(t: Theme) { const path = await saveAs(`${t.name}.meomaybe`); if (path) await act('theme_export', { id: t.id, path }, `Đã xuất “${t.name}”.`) }
  async function take() { const [path] = await files('theme'); if (path && await act('theme_import', { path }, 'Đã thêm bộ cảnh từ file.')) await loadThemes() }
</script>

<Pane title={theme?.name ?? 'Cảnh của bạn'} note={theme?.note || (theme ? `Bộ sưu tập ${theme.collection}` : 'Bạn đã tự ghép cảnh này. Lưu lại để dùng lần sau.')}>
  {#snippet main()}
    <ul class="parts">
      {#each parts as [what, value, section, row] (what)}
        <li><button onclick={() => row ? jump(section, row) : go(section)}>
          <span class="what">{what}</span>
          <span class="value">{value}</span>
          {#if what === 'Hình nền' && wall}<img src={asset(wall.thumb)} alt="" />{/if}
        </button></li>
      {/each}
    </ul>
    <div class="tones" role="img" aria-label="Bảng màu của bộ">{#each tones as c}<i style:background={c}></i>{/each}</div>
    <Switch ptr="/prefs/keepPalette" label="Giữ màu của tôi khi đổi bộ" hint="Đổi bộ sẽ đổi mọi thứ trừ bảng màu." />
  {/snippet}
  {#snippet rows()}
    <Row id="save" title="Lưu cảnh hiện tại" value="Thành bộ của bạn">
      <form class="line" onsubmit={e => { e.preventDefault(); void save() }}>
        <input class="field" bind:value={name} placeholder="Đặt tên, ví dụ Phòng học tối" aria-label="Tên bộ cảnh" maxlength="60" />
        <button class="button main" disabled={!name.trim()}>Lưu</button>
      </form>
      <p class="hint">Lưu cả hình nền, taskbar, widget, chibi, vệt chuột, viền sáng, menu Start, kính app và màu.</p>
    </Row>
    <Row id="mine" title="Bộ của bạn" value={mine.length ? `${mine.length} bộ` : 'Chưa có'}>
      {#each mine as t (t.id)}
        <div class="line own">
          {#if renaming === t.id}
            <!-- svelte-ignore a11y_autofocus -->
            <input class="field" autofocus aria-label="Tên mới" bind:value={newName} onkeydown={e => { if (e.key === 'Enter') void rename(t); if (e.key === 'Escape') { e.stopPropagation(); renaming = null } }} onblur={() => rename(t)} />
          {:else}
            <button class="fill cut" onclick={() => act('theme_apply', { id: t.id }, `Đã dùng bộ “${t.name}”.`, true)}>{t.name}</button>
            <button class="ghost" aria-label="Đổi tên {t.name}" title="Đổi tên" onclick={() => { renaming = t.id; newName = t.name }}><Icon name="pencil-simple" /></button>
            <button class="ghost" aria-label="Xuất {t.name}" title="Xuất ra file" onclick={() => out(t)}><Icon name="upload-simple" /></button>
            <button class="ghost" aria-label="Xoá {t.name}" title="Xoá" onclick={() => drop(t)}><Icon name="trash" /></button>
          {/if}
        </div>
      {:else}<p class="hint">Chỉnh cảnh theo ý bạn rồi bấm “Lưu cảnh hiện tại”. Bộ đã lưu nằm ở đây và ở cuối dải phim.</p>{/each}
    </Row>
    <Row id="files" title="Nhận và gửi bộ cảnh" value="File .meomaybe">
      <p class="hint">Một file chứa đủ cảnh và hình đi kèm. Gửi cho bạn bè, họ mở là dùng được.</p>
      <div class="wrap">
        <button class="button" onclick={take}><Icon name="download-simple" />Nhận từ file</button>
        {#if theme}<button class="button" onclick={() => out(theme)}><Icon name="upload-simple" />Xuất bộ đang dùng</button>{/if}
      </div>
    </Row>
  {/snippet}
</Pane>

<style>
  .parts li + li { border-top: 1px solid var(--hair) }
  .parts button { width: 100%; min-height: 36px; padding: 6px 0; display: flex; align-items: center; gap: 12px }
  .what { width: 74px; color: var(--ink2); flex: none }
  .value { flex: 1; line-height: 17px }
  .parts button:hover .value { text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--ink3) }
  img { width: 50px; height: 28px; object-fit: cover }
  .tones { display: flex; height: 14px; box-shadow: 0 0 0 1px var(--hair) }
  .tones i { flex: 1 } .tones i:first-child { flex: 3 }
  .own button:first-child { min-height: 28px }
</style>
