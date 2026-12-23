<script lang="ts">
  import { act, loadThemes, toast, ui } from '../core.svelte'
  import { applyWind, loadWind, wind } from '../acts.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import { barShape, barStuff } from '../words'
  import Pane from './Pane.svelte'

  const shown = $derived(wind.themes.find(t => t.id === ui.hover) ?? wind.themes.find(t => t.id === wind.current))
  let json = $state(''), name = $state(''), report = $state<{ applied: string[]; ignored: string[] } | null>(null)
  async function take(text: string) {
    report = null
    const r = await act<{ applied: string[]; ignored: string[] }>('windhawk_import', { json: text }, 'Taskbar đã đổi theo cấu hình.', true)
    if (r) { json = ''; report = { applied: r.applied ?? [], ignored: r.ignored ?? [] } }
  }
  async function open(e: Event & { currentTarget: HTMLInputElement }) {
    const f = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!f) return
    if (f.size > 1e6) return toast('File này quá lớn để là cấu hình Windhawk. Chọn file JSON đã xuất từ Windhawk.', { bad: true })
    void take(await f.text())
  }
  async function copy() {
    const r = await act('windhawk_export')
    if (!r) return
    json = JSON.stringify(r, null, 2)
    const ok = await navigator.clipboard?.writeText(json).then(() => true, () => false)
    toast(ok ? 'Đã chép. Dán vào phần cài đặt của Windows 11 Taskbar Styler trong Windhawk.' : 'Không chép được vào bộ nhớ tạm. Cấu hình nằm trong ô bên trên, bạn chọn rồi chép tay.')
  }
  async function save() {
    const n = (name.trim() || shown?.name) ?? ''
    if (n && await act('theme_save', { name: n }, `Đã lưu “${n}” vào bộ của bạn.`)) { name = ''; await loadThemes() }
  }
  const status = $derived(wind.installed === null ? 'Đang xem' : wind.installed ? wind.theirs ? `Có, đang dùng ${wind.theirs}` : 'Có cài' : 'Chưa cài, cũng không cần')
</script>

<Pane title={shown?.name ?? 'Kiểu Windhawk'} note={shown ? shown.note || (shown.author ? `Theo thiết kế của ${shown.author}` : shown.group) : 'Kiểu taskbar của cộng đồng Windhawk, chạy thẳng trên Windows 10 mà không cần cài Windhawk.'}>
  {#snippet main()}
    {#if shown}
      <dl class="facts"><div><dt>Dáng</dt><dd>{barShape(shown.bar)}</dd></div><div><dt>Nền</dt><dd>{barStuff(shown.bar)}</dd></div></dl>
      {#if shown.can.length}<div class="tight"><h2>Có trên Windows 10</h2><ul>{#each shown.can as c}<li><Icon name="check" size={14} />{c}</li>{/each}</ul></div>{/if}
      {#if shown.cannot.length}<div class="tight"><h2>Không làm được</h2><ul class="no">{#each shown.cannot as c}<li><Icon name="x" size={14} />{c}</li>{/each}</ul></div>{/if}
      {#if shown.id !== wind.current}<button class="button main start" onclick={() => applyWind(shown)}>Dùng kiểu này</button>{/if}
    {:else}<p class="hint">Đưa chuột lên một kiểu để xem thử, bấm để dùng. Muốn chỉnh tiếp thì sang phần Taskbar.</p>{/if}
  {/snippet}
  {#snippet rows()}
    <Row id="found" title="Windhawk trên máy" value={status}>
      {#if wind.installed}
        <p class="hint">meomaybe chỉ đọc, không sửa gì trong Windhawk.{wind.theirs ? ` Windhawk đang dùng theme ${wind.theirs}. Hai bên cùng chỉnh taskbar dễ chớp hình, nên tắt một bên.` : ''}</p>
      {:else}<p class="hint">Không thấy Windhawk. Các kiểu ở đây vẫn chạy bình thường vì meomaybe tự làm phần tương đương.</p>{/if}
      <button class="button start" onclick={loadWind}><Icon name="arrow-counter-clockwise" />Xem lại</button>
    </Row>
    <Row id="json" title="Nhập và xuất JSON" value="Cấu hình Taskbar Styler">
      <textarea class="field" rows="5" bind:value={json} placeholder="Dán cấu hình Windhawk vào đây" aria-label="Cấu hình JSON" spellcheck="false"></textarea>
      <div class="wrap">
        <button class="button main" disabled={!json.trim()} onclick={() => take(json)}>Dùng cấu hình này</button>
        <button class="button" onclick={copy}><Icon name="copy" />Chép cấu hình hiện tại</button>
        <label class="button file"><Icon name="folder-open" />Mở file<input type="file" accept=".json,application/json" aria-label="Mở file JSON" onchange={open} /></label>
      </div>
      {#if report}
        <div class="tight" role="status">
          {#if report.applied.length}<h2>Đã dùng</h2><ul>{#each report.applied as c}<li><Icon name="check" size={14} />{c}</li>{/each}</ul>{/if}
          {#if report.ignored.length}<h2>Bỏ qua vì Windows 10 không làm được</h2><ul class="no">{#each report.ignored as c}<li><Icon name="x" size={14} />{c}</li>{/each}</ul>{/if}
        </div>
      {/if}
    </Row>
    <Row id="keep" title="Lưu thành bộ của bạn" value="Kèm cảnh hiện tại">
      <form class="line" onsubmit={e => { e.preventDefault(); void save() }}><input class="field" bind:value={name} placeholder={shown?.name ?? 'Tên bộ'} aria-label="Tên bộ" /><button class="button main" disabled={!name.trim() && !shown}>Lưu</button></form>
    </Row>
  {/snippet}
</Pane>

<style>
  .facts { display: grid; gap: 4px } .facts div { display: flex; gap: 12px } dt { width: 44px; color: var(--ink2); flex: none }
  h2 { color: var(--ink2) }
  li { display: flex; gap: 8px; align-items: flex-start; line-height: 18px; padding: 2px 0 } li :global(.icon) { margin-top: 2px }
  .no { color: var(--ink2) }
  .start { justify-self: start }
  .file { position: relative; cursor: pointer } .file input { position: absolute; inset: 0; opacity: 0; width: 100%; cursor: pointer } .file:focus-within { outline: 2px solid var(--accent); outline-offset: 2px }
  textarea { resize: vertical; font-size: 12px; user-select: text }
</style>
