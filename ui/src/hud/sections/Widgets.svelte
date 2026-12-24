<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import type { Widget } from '../../lib/gen/Widget'
  import { act, go, set, ui } from '../core.svelte'
  import { copyWidget, moveWidget, removeWidget } from '../acts.svelte'
  import { faces } from '../../faces'
  import { extra } from '../../extra'
  import DockItems from '../parts/DockItems.svelte'
  import { families, familyName, familyOf } from '../families'
  import { cities, kindOf, shared, type Field } from '../kinds.svelte'
  import Choices from '../parts/Choices.svelte'
  import FacePrint from '../parts/FacePrint.svelte'
  import AnchorPad from '../parts/AnchorPad.svelte'
  import City from '../parts/City.svelte'
  import Color from '../parts/Color.svelte'
  import FontPick from '../parts/FontPick.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Segment from '../parts/Segment.svelte'
  import Select from '../parts/Select.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import Text from '../parts/Text.svelte'
  import { effects, layerName, layerPlace, low, num, pct, widgetLine } from '../words'
  import Pane from './Pane.svelte'

  const ws = $derived(app.snap!.look.widgets)
  const i = $derived(ws.layers.findIndex(l => l.id === ui.widget))
  const w = $derived(ws.layers[i] as Widget | undefined)
  const P = $derived(`/look/widgets/layers/${i}/`)
  const kind = $derived(w && kindOf(w.kind))
  const cuts = $derived((w && (faces[w.face]?.kinds[w.kind] ?? extra[w.kind])?.names) || [])
  const paper = $derived(familyOf(w?.face ?? '') ?? families[0])
  const p = (keys: string[]) => keys.map(k => P + k)
  const prop = (k: string, v: any) => set(`${P}props/${k}`, v)
  // A widget that vanished (undo, another set) must not leave an empty inspector.
  $effect(() => { if (ui.widget && i < 0) go('widgets') })

  function content(x: Widget) {
    const pr = x.props, k = kindOf(x.kind)
    if (x.kind === 'todo') return pr.items?.length ? `${pr.items.length} việc` : 'Chưa có việc nào'
    if (x.kind === 'worldclock') return (pr.zones ?? []).map((z: any) => z.city).join(', ') || 'Chưa chọn thành phố'
    if (x.kind === 'image') return pr.src ? 'Có ảnh' : 'Chưa chọn ảnh'
    if (x.kind === 'dock') return pr.items?.length ? `${pr.items.length} ứng dụng` : 'Chưa có ứng dụng nào'
    if (x.kind === 'controls') return 'Loa, micro, màn hình'
    if (x.kind === 'pomodoro') return `${pr.work ?? 25} phút, nghỉ ${pr.rest ?? 5}`
    if (x.kind === 'weather' || x.kind === 'forecast') return app.snap!.prefs.weather.city
    if (shared.includes(x.kind)) return 'Spotify và app nhạc'
    return k?.fields.length ? String(pr.text ?? pr.name ?? '').split('\n')[0].slice(0, 28) || 'Còn trống' : ''
  }
  const colors = (x: Widget) => !x.ink && !x.accent ? 'Theo bảng màu' : x.ink && x.accent ? 'Màu riêng' : x.ink ? 'Chữ màu riêng' : 'Màu nhấn riêng'

  let from = $state(-1), over = $state(-1)
  // The list reads top to bottom as front to back, the array is back to front.
  // Pointer events, not HTML drag: the window also takes files from outside, and WebView2 allows only one of the two.
  let listEl = $state<HTMLElement>()
  function lift(e: PointerEvent, k: number) {
    if (e.button) return
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    from = over = k
  }
  function hang(e: PointerEvent) {
    if (from < 0) return
    for (const li of listEl?.querySelectorAll<HTMLElement>('[data-k]') ?? []) { const b = li.getBoundingClientRect(); if (e.clientY >= b.top && e.clientY < b.bottom) over = +li.dataset.k! }
  }
  function put() { if (from >= 0 && over !== from) void moveWidget(from, over); from = over = -1 }
  const list = $derived(ws.layers.map((l, k) => ({ l, k })).reverse())
  function shift(e: KeyboardEvent, k: number) {
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
    e.preventDefault()
    void moveWidget(k, k + (e.key === 'ArrowUp' ? 1 : -1))
  }
  const items = $derived((w?.props.items ?? []) as { text: string; done?: boolean }[])
  const plain = () => $state.snapshot(items) as { text: string; done?: boolean }[]
</script>

{#snippet field(f: Field, x: Widget)}
  {#if f.type === 'long' || f.type === 'text'}<Text label={f.label} long={f.type === 'long'} value={x.props[f.key] ?? ''} onset={v => prop(f.key, v)} />
  {:else if f.type === 'date'}<Text label={f.label} type="date" value={String(x.props[f.key] ?? '').slice(0, 10)} onset={v => v && prop(f.key, v)} />
  {:else if f.type === 'number'}<Slider label={f.label} min={x.kind === 'dock' ? 28 : f.key === 'size' ? 120 : 1} max={x.kind === 'dock' ? 120 : f.key === 'size' ? 900 : f.key === 'rest' ? 30 : 90} step={f.key === 'size' && x.kind !== 'dock' ? 10 : 1} unit={f.key === 'size' ? 'px' : ''} def={kind?.props[f.key]} value={x.props[f.key] ?? kind?.props[f.key]} onset={v => prop(f.key, v)} />
  {:else if f.type === 'image'}
    <div class="line"><button class="button" onclick={() => (ui.sheet = { kind: 'library', pick: { title: 'Chọn ảnh cho widget', done: it => prop(f.key, it.src || it.thumb) } })}><Icon name="image" />{x.props[f.key] ? 'Đổi ảnh' : 'Chọn ảnh'}</button>
      {#if x.props[f.key]}<button class="link" onclick={() => prop(f.key, '')}>Bỏ ảnh</button>{/if}</div>
  {:else if f.type === 'dock'}<DockItems items={x.props.items ?? []} onset={v => prop('items', v)} />
  {:else if f.type === 'parts'}
    {const parts = $derived((x.props.parts ?? f.key) as string[])}
    {#each [['sound', 'Loa và âm lượng'], ['mic', 'Micro'], ['apps', 'Âm lượng từng ứng dụng'], ['light', 'Độ sáng màn hình'], ['displays', 'Màn hình, HDR, cổng vào']] as [id, name] (id)}<label class="line"><input type="checkbox" checked={parts.includes(id)} onchange={e => prop('parts', e.currentTarget.checked ? [...parts, id] : parts.filter(y => y !== id))} />{name}</label>{/each}
  {:else if f.type === 'todos'}{@render todos()}
  {:else if f.type === 'zones'}
    {const zones = $derived((x.props.zones ?? []) as { city: string; tz: string }[])}
    <div class="wrap">{#each zones as z (z.city)}<button class="button" title="Bấm để bỏ" aria-label="Bỏ {z.city}" onclick={() => prop('zones', zones.filter(y => y.city !== z.city).map(y => ({ ...y })))}>{z.city}<Icon name="x" size={12} /></button>{/each}</div>
    <Select label="Thêm thành phố" options={{ '': 'Chọn một nơi', ...Object.fromEntries(cities.filter(c => !zones.some(z => z.city === c.name)).map(c => [c.name, c.name])) }} value="" onset={v => { const c = cities.find(y => y.name === v); if (c) prop('zones', [...zones.map(y => ({ ...y })), { ...c, city: c.name, name: undefined }]) }} />
  {/if}
{/snippet}
{#snippet todos()}
  <div class="tight">
    {#each items as it, n}
      <div class="line">
        <input type="checkbox" aria-label="Đã xong {it.text}" checked={!!it.done} onchange={e => prop('items', plain().map((y, m) => m === n ? { ...y, done: e.currentTarget.checked } : y))} />
        <input class="field" aria-label="Việc {n + 1}" value={it.text} onchange={e => prop('items', plain().map((y, m) => m === n ? { ...y, text: e.currentTarget.value } : y))} />
        <button class="ghost" aria-label="Xoá việc {it.text}" onclick={() => prop('items', plain().filter((_, m) => m !== n))}><Icon name="x" /></button>
      </div>
    {/each}
    <input class="field" placeholder="Thêm việc rồi nhấn Enter" aria-label="Thêm việc" onkeydown={e => { const v = e.currentTarget.value.trim(); if (e.key === 'Enter' && v) { prop('items', [...plain(), { text: v, done: false }]); e.currentTarget.value = '' } }} />
  </div>
{/snippet}

{#if w}
  <Pane title={layerName(w)} note={`Kiểu ${familyName(w.face)}${w.locked ? ', đang khoá vị trí' : ''}`}>
    {#snippet lead()}<button class="link up" onclick={() => go('widgets')}>Tất cả widget</button>{/snippet}
    {#snippet main()}
      {#if !ws.enabled}<button class="button main" onclick={() => set('/look/widgets/enabled', true)}><Icon name="eye" />Widget đang tắt, bấm để hiện</button>{/if}
      <Slider ptr="{P}scale" label="Kích thước" min={0.3} max={3} step={0.01} />
      <Slider ptr="{P}textScale" label="Cỡ chữ" min={0.6} max={2} step={0.01} />
      <Slider ptr="{P}opacity" label="Độ rõ" min={0.1} />
      <div class="line acts">
        <button class="ghost" aria-pressed={!w.hidden} onclick={() => set(P + 'hidden', !w.hidden)}><Icon name={w.hidden ? 'eye-slash' : 'eye'} />{w.hidden ? 'Hiện lại' : 'Ẩn'}</button>
        <button class="ghost" aria-pressed={w.locked} onclick={() => set(P + 'locked', !w.locked)}><Icon name={w.locked ? 'lock-simple' : 'lock-simple-open'} />{w.locked ? 'Mở khoá' : 'Khoá'}</button>
        <button class="ghost" onclick={() => copyWidget(w.id)}><Icon name="copy" />Nhân đôi</button>
        <button class="ghost" onclick={() => removeWidget(w.id, kind?.name ?? 'widget')}><Icon name="trash" />Xoá</button>
      </div>
    {/snippet}
    {#snippet rows()}
      {#if kind && (kind.fields.length || shared.includes(w.kind))}
        <Row id="content" title="Nội dung" value={content(w)}>
          {#each kind.fields as f (f.key)}{@render field(f, w)}{/each}
          {#if w.kind === 'note'}<button class="button" onclick={() => act('note_window', { id: w!.id })}><Icon name="arrows-out-simple" />Tách ra cửa sổ để viết</button>{/if}
          {#if ['media', 'vinyl', 'coverflow', 'lyrics'].includes(w.kind)}<button class="button" onclick={() => act('music_window')}><Icon name="music-notes" />Mở nhạc YouTube</button>{/if}
          {#if w.kind === 'weather' || w.kind === 'forecast'}<City /><Switch ptr="/prefs/weather/fahrenheit" label="Dùng độ F" /><p class="hint">Mọi widget thời tiết dùng chung một thành phố.</p>
          {:else if shared.includes(w.kind)}
            {#if w.kind === 'lyrics'}<Switch ptr="/prefs/media/lyrics" label="Tìm lời bài hát" /><Slider ptr="/prefs/media/lyricsOffsetMs" label="Lời chạy lệch" min={-3000} max={3000} step={100} unit="ms" />{/if}
            <Segment ptr="/prefs/media/prefer" label="Ưu tiên nhạc từ" options={{ spotify: 'Spotify', '': 'App nào cũng được' }} />
          {/if}
        </Row>
      {/if}
      <Row id="spot" title="Vị trí" value={layerPlace(w)} keys={p(['anchor', 'x', 'y'])}>
        <div class="spot"><AnchorPad value={w.anchor} onset={a => set(P + 'anchor', a)} /><p class="hint">Neo vào một góc hay cạnh, widget sẽ giữ đúng chỗ khi bạn đổi độ phân giải.</p></div>
        <Slider ptr="{P}x" label="Cách mép ngang" min={-400} max={960} step={1} unit="px" />
        <Slider ptr="{P}y" label="Cách mép dọc" min={-400} max={540} step={1} unit="px" />
      </Row>
      <Row id="turn" title="Hướng và góc nghiêng" value={`${w.orient === 'vertical' ? 'Dọc' : 'Ngang'}${w.rot ? `, xoay ${num(w.rot)}°` : ', thẳng'}`} keys={p(['orient', 'rot', 'skew'])}>
        <Segment ptr="{P}orient" label="Bố cục" options={{ horizontal: 'Ngang', vertical: 'Dọc' }} />
        <Slider ptr="{P}rot" label="Xoay" min={-90} max={90} step={1} unit="°" />
        <Slider ptr="{P}skew" label="Nghiêng" min={-30} max={30} step={1} unit="°" />
      </Row>
      <Row id="ink" title="Màu" value={colors(w)} keys={p(['ink', 'accent'])}>
        <Color ptr="{P}ink" label="Chữ" auto="Theo cảnh" /><Color ptr="{P}accent" label="Màu nhấn" auto="Theo cảnh" />
      </Row>
      <Row id="font" title="Phông chữ" value={w.font || 'Phông của kiểu'} keys={p(['font'])}><FontPick value={w.font} own={familyName(w.face)} onset={f => set(P + 'font', f)} /></Row>
      <Row id="fx" title="Nền và hiệu ứng" value={`${{ none: 'Không nền', veil: 'Màn mờ', glass: 'Kính', fused: 'Kính lỏng' }[w.plate]}${w.effect ? `, ${effects[w.effect]?.toLowerCase() ?? w.effect}` : ''}`} keys={p(['plate', 'blur', 'effect'])}>
        <Segment ptr="{P}plate" label="Nền sau chữ" options={{ none: 'Không', veil: 'Màn mờ', glass: 'Kính', fused: 'Kính lỏng' }} />
        {#if w.plate === 'fused'}<p class="hint">Đặt hai widget kính lỏng sát nhau, chúng sẽ tự chảy vào nhau thành một tấm.</p>{/if}
        <Slider ptr="{P}blur" label="Làm nhoè" min={0} max={20} step={0.5} unit="px" />
        <Select ptr="{P}effect" label="Hiệu ứng" options={effects} />
      </Row>
      <Row id="cut" title="Kiểu dáng" value={`${familyName(w.face)}${cuts.length > 1 ? `, ${low(cuts[w.cut] ?? cuts[0])}` : ''}`} keys={p(['cut'])}>
        {#if cuts.length > 1}
          <Choices label="Bố trí" columns={3} ratio={1.6} items={cuts.map((name, n) => ({ id: String(n), name }))} value={String(w.cut)} onset={v => set(P + 'cut', +v)}>
            {#snippet draw(c)}<span class="paper" style:background={paper.bg}><FacePrint face={w!.face} kind={w!.kind} cut={+c.id} ink={paper.ink} ground={paper.bg} accent={paper.accent} /></span>{/snippet}
          </Choices>
        {:else}<p class="hint">Trong kiểu {familyName(w.face)}, món này có một cách bố trí. Đổi kiểu ở dải phim bên trái.</p>{/if}
      </Row>
    {/snippet}
  </Pane>
{:else}
  <Pane title="Widget" note={widgetLine(ws)} on="/look/widgets/enabled" switchLabel="Hiện widget" resets="widgets" resetName="widget">
    {#snippet main()}
      <div class="wrap">
        {#if ws.enabled || !ws.layers.length}<button class="button main" onclick={() => act('edit', { on: true })}><Icon name="cursor-click" />Chỉnh ngay trên màn hình</button>
        {:else}<button class="button main" onclick={() => set('/look/widgets/enabled', true)}><Icon name="eye" />Hiện {ws.layers.length} widget lên màn hình</button>{/if}
        <button class="button" onclick={() => (ui.sheet = { kind: 'kinds' })}><Icon name="plus" />Thêm widget</button>
      </div>
      <Slider ptr="/look/widgets/textScale" label="Cỡ chữ cả bộ" min={0.6} max={2} step={0.01} />
      <Switch ptr="/look/widgets/everywhere" label="Hiện trên mọi màn hình" />
      <ul class="layers" bind:this={listEl} aria-label="Các lớp, trên cùng đứng đầu">
        {#each list as { l, k } (l.id)}
          <li data-k={k} class={{ over: from >= 0 && over === k, held: from === k, off: l.hidden }}>
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="grip" title="Kéo để đổi thứ tự, hoặc Alt và phím mũi tên" onpointerdown={e => lift(e, k)} onpointermove={hang} onpointerup={put} onpointercancel={() => { from = over = -1 }}><Icon name="dots-six-vertical" /></span>
            <button class="name fill" onclick={() => go('widgets', { widget: l.id })} onkeydown={e => shift(e, k)}><Icon name={kindOf(l.kind)?.icon ?? 'squares-four'} /><span class="cut">{layerName(l)}</span></button>
            <button class="ghost" aria-label="{l.hidden ? 'Hiện' : 'Ẩn'} {layerName(l)}" aria-pressed={!l.hidden} onclick={() => set(`/look/widgets/layers/${k}/hidden`, !l.hidden)}><Icon name={l.hidden ? 'eye-slash' : 'eye'} /></button>
            <button class="ghost" aria-label="{l.locked ? 'Mở khoá' : 'Khoá'} {layerName(l)}" aria-pressed={l.locked} onclick={() => set(`/look/widgets/layers/${k}/locked`, !l.locked)}><Icon name={l.locked ? 'lock-simple' : 'lock-simple-open'} /></button>
            <button class="ghost" aria-label="Xoá {layerName(l)}" onclick={() => removeWidget(l.id, layerName(l))}><Icon name="trash" /></button>
          </li>
        {:else}<li class="hint">Chưa có widget nào. Bấm “Thêm widget”, hoặc dùng một bộ cảnh có sẵn.</li>{/each}
      </ul>
    {/snippet}
  </Pane>
{/if}

<style>
  .paper { position: absolute; inset: 0 }
  .up { justify-self: start; margin-bottom: 4px }
  .acts { margin: 0 -6px; justify-content: space-between; gap: 2px }
  .spot { display: flex; gap: 14px; align-items: center }
  .layers { display: grid; margin: 4px -20px 0; border-block: 1px solid var(--hair) }
  .layers li { display: flex; align-items: center; gap: 2px; padding: 3px 14px 3px 10px; min-height: 38px }
  .layers li.hint { padding: 12px 20px }
  .layers li + li { border-top: 1px solid var(--hair) }
  .layers li:hover { background: var(--s3) }
  .over { box-shadow: inset 0 2px 0 var(--accent) }
  .held { opacity: .55 }
  .grip { color: var(--ink3); cursor: grab; touch-action: none; display: grid; place-items: center; width: 24px; height: 28px }
  .name { display: flex; align-items: center; gap: 10px; min-height: 28px }
  .off .name { color: var(--ink3) }
  .layers .ghost { opacity: .75 } .layers li:hover .ghost, .layers .ghost:focus-visible { opacity: 1 }
  input[type='checkbox'] { width: 24px; height: 24px; accent-color: var(--accent); margin: 0; flex: none }
</style>
