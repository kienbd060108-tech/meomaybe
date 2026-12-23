<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import { asset, call } from '../../lib/api'
  import type { Palette } from '../../lib/gen/Palette'
  import { act, favourite, item, set, store, ui, type Item } from '../core.svelte'
  import Choices from '../parts/Choices.svelte'
  import Color from '../parts/Color.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Segment from '../parts/Segment.svelte'
  import Select from '../parts/Select.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import OverlayMark from '../parts/OverlayMark.svelte'
  import { contrast } from '../stage/geometry'
  import { fits, kinds, low, num, overlayLine, overlays, pauseLine, pct, playLine, styleName, toneLine } from '../words'
  import Pane from './Pane.svelte'

  const snap = $derived(app.snap!)
  const w = $derived(snap.look.wallpaper)
  const it = $derived(item(w.item))
  const loved = $derived(snap.prefs.favourites.includes(w.item))
  const play = $derived(snap.prefs.playlist)
  const pal = $derived(snap.look.palette)
  const ratio = $derived(contrast(pal.ink, pal.ground))
  const others = $derived(store.monitors.filter(m => !m.primary))
  const F = '/look/wallpaper/filter/'

  $effect(() => { if (ui.row === 'screens' && !store.monitors.length) void call('monitors').then(m => (store.monitors = m), () => (screensUnknown = true)) })

  let screensUnknown = $state(false)
  const choose = (title: string, done: (i: Item) => void) => (ui.sheet = { kind: 'library', pick: { title, done } })
  const setMonitor = (name: string, id: string | null) => {
    const m = { ...$state.snapshot(w.perMonitor) }
    if (id) m[name] = id; else delete m[name]
    void act('patch', { ptr: '/look/wallpaper/perMonitor', value: m }, id ? 'Đã đặt hình riêng.' : 'Màn hình này lại dùng hình chung.', true)
  }
  async function sync() {
    const p = await act<Palette>('palette', { item: w.item })
    if (p?.ground) await act('patch', { ptr: '/look/palette', value: { ...p, mode: 'wallpaper' } }, 'Taskbar, widget và cửa sổ này đã lấy màu từ hình.', true)
  }
  const parts = [['morning', 'Sáng, từ 5 giờ'], ['noon', 'Trưa, từ 11 giờ'], ['evening', 'Chiều, từ 17 giờ'], ['night', 'Đêm, từ 21 giờ']] as const
  const waits = [['game', 'Khi chơi game'], ['fullscreen', 'Khi xem toàn màn hình'], ['battery', 'Khi dùng pin'], ['locked', 'Khi khoá máy']] as const
  const time = (m: number) => ({ 5: '5 phút', 15: '15 phút', 30: '30 phút', 60: '1 giờ', 180: '3 giờ', 1440: '1 ngày' })[m] ?? `${m} phút`
</script>

{#snippet slot(title: string, id: string | undefined, onpick: (i: Item) => void, clear?: () => void, none = 'Chưa chọn')}
  {const i = $derived(item(id))}
  <div class="line slot">
    <button class="thumb" aria-label="Chọn hình cho {title}" onclick={() => choose(`Chọn hình cho ${title.toLowerCase()}`, onpick)}>{#if i}<img src={asset(i.thumb)} alt="" />{:else}<Icon name="plus" />{/if}</button>
    <span class="fill tight"><span>{title}</span><span class="hint cut">{i?.name ?? none}</span></span>
    {#if id && clear}<button class="ghost" aria-label="Bỏ hình của {title}" onclick={clear}><Icon name="x" /></button>{/if}
  </div>
{/snippet}

<Pane title={it?.name ?? (w.item ? 'Đang tìm hình' : 'Hình nền của Windows')} note={it ? `${it.styleLabel || styleName(it.style)}, ${low(kinds[it.kind] ?? '')} ${it.w && it.h ? `${it.w} × ${it.h}` : ''}` : w.item ? '' : 'Chọn một hình trên dải phim để meomaybe thay hình nền.'} resets="wallpaper" resetName="hình nền">
  {#snippet main()}
    {#if w.item && it === null}<p class="hint">Không còn thấy file của hình này. Chọn hình khác trên dải phim, hoặc thêm lại file.</p>{/if}
    <Segment ptr="/look/wallpaper/fit" label="Cách đặt" wide options={{ fill: fits.fill, contain: fits.contain, stretch: fits.stretch, center: fits.center, span: 'Trải đều' }} />
    <Slider ptr="{F}brightness" label="Độ sáng" min={0.2} max={1.6} />
    <Slider ptr="{F}blur" label="Làm mờ" min={0} max={40} step={1} unit="px" />
    <div class="wrap">
      <button class="button" onclick={sync} disabled={!it}><Icon name="sliders-horizontal" />Lấy màu từ hình</button>
      <button class="button" aria-pressed={loved} disabled={!it} onclick={() => favourite(w.item)}><Icon name={loved ? 'heart-fill' : 'heart'} />{loved ? 'Đã thích' : 'Yêu thích'}</button>
    </div>
  {/snippet}
  {#snippet rows()}
    <Row id="tone" title="Màu và tông" value={toneLine(w)} keys={['contrast', 'saturation', 'vignette', 'tint', 'tintAmount'].map(k => F + k)}>
      <Slider ptr="{F}contrast" label="Tương phản" min={0.5} max={1.6} />
      <Slider ptr="{F}saturation" label="Độ rực màu" min={0} max={2} />
      <Slider ptr="{F}vignette" label="Tối bốn góc" />
      <Slider ptr="{F}tintAmount" label="Phủ màu" />
      {#if w.filter.tintAmount > 0}<Color ptr="{F}tint" label="Màu phủ" />{/if}
    </Row>
    <Row id="overlay" title="Phủ thời tiết" value={overlayLine(w)} keys={['/look/wallpaper/weather', '/look/wallpaper/weatherAmount']}>
      <Choices label="Hạt bay trên hình" columns={5} items={Object.entries(overlays).map(([id, name]) => ({ id, name }))} value={w.weather} onset={v => set('/look/wallpaper/weather', v)}>
        {#snippet draw(o)}{#if o.id}<OverlayMark kind={o.id} />{:else}<span class="none"></span>{/if}{/snippet}
      </Choices>
      <Slider ptr="/look/wallpaper/weatherAmount" label="Mật độ" disabled={!w.weather} why="Chọn một loại hạt trước." />
    </Row>
    <Row id="depth" title="Chiều sâu theo chuột" value={w.parallax ? `Nghiêng ${pct(w.parallax)}` : 'Đứng yên'} keys={['/look/wallpaper/parallax']}>
      <Slider ptr="/look/wallpaper/parallax" label="Độ nghiêng" />
      <p class="hint">Hình trôi nhẹ ngược hướng chuột, như nhìn qua cửa sổ.</p>
    </Row>
    {#if it?.kind === 'live'}
      <Row id="live" title="Tuỳ chỉnh hình sống" value={it.knobs?.length ? `${it.knobs.length} núm chỉnh` : 'Không có gì để chỉnh'} keys={['/look/wallpaper/params']}>
        {#each it.knobs ?? [] as k (k.key)}
          <Slider label={k.name} min={k.min} max={k.max} step={k.step || (k.max - k.min) / 100} unit="" def={k.default} value={w.params[k.key] ?? k.default} onset={v => set(`/look/wallpaper/params/${k.key}`, v)} />
        {:else}<p class="hint">Hình sống này không có núm chỉnh nào.</p>{/each}
      </Row>
    {/if}
    <Row id="screens" title="Từng màn hình" value={Object.keys(w.perMonitor).length ? `${Object.keys(w.perMonitor).length} màn có hình riêng` : 'Dùng chung một hình'}>
      {#each others as m, i (m.name)}
        {@render slot(`Màn hình ${i + 2}`, w.perMonitor[m.name], x => setMonitor(m.name, x.id), () => setMonitor(m.name, null), 'Dùng hình chung')}
      {:else}<p class="hint">{screensUnknown ? 'Chưa đọc được danh sách màn hình của máy. Mọi màn đang dùng chung một hình.' : 'Máy đang có một màn hình. Cắm thêm màn thứ hai để đặt hình riêng cho nó.'}</p>{/each}
    </Row>
    <Row id="play" title="Tự đổi hình" value={playLine(play)} keys={['/prefs/playlist']}>
      <Segment ptr="/prefs/playlist/mode" label="Đổi hình" wide options={{ off: 'Không đổi', interval: 'Theo phút', daypart: 'Theo giờ trong ngày' }} />
      {#if play.mode === 'interval'}
        <Select ptr="/prefs/playlist/minutes" label="Đổi sau mỗi" value={String(play.minutes)} onset={v => set('/prefs/playlist/minutes', +v)} options={Object.fromEntries([...new Set([5, 15, 30, 60, 180, 1440, play.minutes])].sort((a, b) => a - b).map(m => [m, time(m)]))} />
        <Switch ptr="/prefs/playlist/shuffle" label="Xáo trộn thứ tự" />
        <div class="roll">
          {#each play.items as id (id)}{const i = $derived(item(id))}<button class="thumb" aria-label="Bỏ {i?.name ?? 'hình'} khỏi danh sách" title="Bấm để bỏ" onclick={() => set('/prefs/playlist/items', play.items.filter(x => x !== id))}>{#if i}<img src={asset(i.thumb)} alt="" />{/if}</button>{/each}
          <button class="thumb" aria-label="Thêm hình vào danh sách" onclick={() => choose('Thêm hình vào danh sách phát', i => set('/prefs/playlist/items', [...play.items.filter(x => x !== i.id), i.id]))}><Icon name="plus" /></button>
        </div>
        {#if snap.prefs.favourites.length}<button class="link start" onclick={() => set('/prefs/playlist/items', [...new Set([...play.items, ...snap.prefs.favourites])])}>Thêm mọi hình yêu thích</button>{/if}
      {:else if play.mode === 'daypart'}
        {#each parts as [k, name] (k)}{@render slot(name, play.dayparts[k], i => set(`/prefs/playlist/dayparts/${k}`, i.id), () => set(`/prefs/playlist/dayparts/${k}`, ''), 'Giữ hình đang có')}{/each}
      {/if}
    </Row>
    <Row id="pause" title="Khi nào đứng hình" value={pauseLine(snap.prefs.pause)} keys={['/prefs/pause']}>
      {#each waits as [k, name] (k)}<Segment ptr="/prefs/pause/{k}" label={name} options={{ keep: 'Giữ nguyên', freeze: 'Đứng hình' }} />{/each}
      <p class="hint">Đứng hình là dừng tại chỗ để nhẹ máy. Hình nền của bạn vẫn ở đó, không bao giờ quay về hình mặc định của Windows.</p>
    </Row>
    <Row id="palette" title="Lấy màu từ hình" value={pal.mode === 'wallpaper' ? 'Tự theo hình' : 'Màu cố định'} keys={['/look/palette']}>
      <Segment ptr="/look/palette/mode" label="Khi đổi hình" options={{ wallpaper: 'Đổi màu theo', fixed: 'Giữ màu này' }} />
      <div class="proof" style:background={pal.ground} style:color={pal.ink}>
        <strong>Chữ trên nền</strong><span style:color={pal.muted}>chữ phụ</span><i style:background={pal.accent}></i><i style:background={pal.accent2}></i>
        <span class="mark2">{num(ratio, 1)} : 1</span>
      </div>
      <p class="hint">{ratio >= 4.5 ? 'Đủ tương phản để đọc thoải mái (cần ít nhất 4,5 : 1).' : 'Khó đọc: dưới 4,5 : 1. Bấm “Lấy lại từ hình” để meomaybe chọn cặp màu đọc được.'}</p>
      <Color ptr="/look/palette/accent" label="Màu nhấn" />
      <Color ptr="/look/palette/accent2" label="Màu nhấn phụ" />
      <Color ptr="/look/palette/ink" label="Màu chữ" />
      <Color ptr="/look/palette/ground" label="Màu nền" />
      <button class="button start" onclick={sync} disabled={!it}>Lấy lại từ hình</button>
    </Row>
  {/snippet}
</Pane>

<style>
  .thumb { width: 64px; height: 36px; flex: none; display: grid; place-items: center; background: var(--s4); overflow: hidden; color: var(--ink2) }
  .thumb:hover { color: var(--ink); filter: brightness(1.1) }
  .thumb img { width: 100%; height: 100%; object-fit: cover }
  .roll { display: flex; flex-wrap: wrap; gap: 6px }
  .start { justify-self: start }
  .none { position: absolute; inset: 0; background: linear-gradient(to top right, transparent calc(50% - .6px), var(--ink3) 0 calc(50% + .6px), transparent 0) }
  .proof { display: flex; align-items: center; gap: 10px; padding: 12px 14px; flex-wrap: wrap }
  .proof strong { font-weight: 640; font-size: 15px } .proof i { width: 14px; height: 14px; border-radius: 50% }
  .mark2 { margin-left: auto; font-variant-numeric: tabular-nums }
</style>
