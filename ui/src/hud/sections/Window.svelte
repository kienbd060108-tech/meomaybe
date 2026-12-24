<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import { act, files, set, ui } from '../core.svelte'
  import { pictures } from '../art'
  import { asset } from '../../lib/api'
  import Choices from '../parts/Choices.svelte'
  import Color from '../parts/Color.svelte'
  import FontPick from '../parts/FontPick.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Segment from '../parts/Segment.svelte'
  import Select from '../parts/Select.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import Ornament from '../stage/Ornament.svelte'
  import { ornaments } from '../art'
  import { materials, overlays, rims, startLayouts, startLine } from '../words'
  import Pane from './Pane.svelte'
  const s = $derived(app.snap!.look.start), look = $derived(app.snap!.look)
  const S = '/look/start/'
  const { clear: _c, eyes: _e, anim: _a, ...stuffs } = materials
  /** The first change of its own starts from what the taskbar has, so nothing jumps. */
  function own(on: boolean) {
    const b = $state.snapshot(look.taskbar)
    void act('patches', { items: on ? [{ ptr: S + 'matchBar', value: true }] : [{ ptr: S + 'material', value: b.material }, { ptr: S + 'rim', value: b.rim }, { ptr: S + 'ornament', value: b.ornament }, { ptr: S + 'radius', value: b.radius }, { ptr: S + 'matchBar', value: false }] })
  }
  const pick = () => { ui.sheet = { kind: 'library', pick: { title: 'Hình cho menu Start', done: it => set(S + 'image', it.src || it.thumb) } } }
  async function mine() { const [p] = await files('image'); if (p) { const r = await act<{ items: { src: string }[] }>('library_add', { paths: [p] }); if (r?.items?.[0]) set(S + 'image', r.items[0].src) } }
</script>

<Pane title="Window" note={s.enabled ? `Menu Start và ô tìm kiếm: ${startLine(s).toLowerCase()}` : 'Menu Start và ô tìm kiếm đang là của Windows.'} on="/look/start/enabled" switchLabel="Dùng menu Start của meomaybe" resets="start" resetName="menu Start">
  {#snippet main()}
    {#if s.enabled}
      <Segment ptr="{S}layout" label="Bố cục" wide options={startLayouts} />
      <Slider ptr="{S}scale" label="Cỡ" min={0.8} max={1.4} step={0.05} />
      <Switch label="Cùng kiểu với taskbar" hint="Nền, viền và hoạ tiết đổi theo taskbar. Tắt để chỉnh riêng." value={s.matchBar} onset={own} />
      <button class="button main go" onclick={() => act('start_show')}><Icon name="windows-logo-fill" />Mở thử</button>
      <p class="hint">Bấm phím Windows hoặc nút Start để mở, gõ chữ là tìm. Giữ Shift khi bấm nút Start để mở menu của Windows.</p>
    {:else}
      <button class="button main go" onclick={() => set(S + 'enabled', true)}>Dùng menu Start của meomaybe</button>
    {/if}
  {/snippet}
  {#snippet rows()}
    {#if s.enabled}
      <Row id="back" title="Nền" value={s.image ? s.image === 'wall' ? 'Hình nền đang dùng' : 'Hình riêng' : s.matchBar ? 'Theo taskbar' : materials[s.material.kind]} keys={['material', 'image', 'imageDim', 'imageBlur'].map(k => S + k)}>
        {#if !s.matchBar}
          <Segment ptr="{S}material/kind" label="Chất liệu" wide options={stuffs} onset={v => act('patches', { items: [{ ptr: S + 'material/kind', value: v }, ...(v === 'image' && !s.material.art.startsWith('art:') ? [{ ptr: S + 'material/art', value: 'art:tb-anime-01' }] : [])] })} value={s.material.kind} />
          {#if s.material.kind === 'image'}<Choices label="Hoạ tiết nền" columns={3} ratio={4.6} max={168} names={false} items={pictures} value={s.material.art} onset={v => set(S + 'material/art', v)}>{#snippet draw(a)}<img class="art" src={asset(a.src)} alt="" loading="lazy" />{/snippet}</Choices>
          {:else}<Color ptr="{S}material/color" label="Màu nền" /><Color ptr="{S}material/color2" label="Chuyển sang màu" /><Slider ptr="{S}material/opacity" label="Độ đậm" />{/if}
        {/if}
        <Segment label="Hình phía sau" options={{ '': 'Không', wall: 'Hình nền', own: 'Hình khác' }} value={s.image === '' || s.image === 'wall' ? s.image : 'own'} onset={v => v === 'own' ? pick() : set(S + 'image', v)} />
        {#if s.image}
          <div class="wrap"><button class="button" onclick={pick}><Icon name="image" />Chọn trong kho</button><button class="button" onclick={mine}><Icon name="folder-open" />Hình của bạn</button></div>
          <Slider ptr="{S}imageDim" label="Phủ màu lên hình" max={0.95} /><Slider ptr="{S}imageBlur" label="Làm nhoè" max={40} step={1} unit="px" />
        {/if}
      </Row>
      {#if !s.matchBar}
        <Row id="edge" title="Viền và hoạ tiết" value={rims[s.rim.style]} keys={['rim', 'ornament', 'radius'].map(k => S + k)}>
          <Select label="Kiểu viền" options={rims} value={s.rim.style} onset={v => set(S + 'rim/style', v)} />
          {#if s.rim.style !== 'none'}<Color ptr="{S}rim/color" label="Màu viền" /><Color ptr="{S}rim/color2" label="Màu thứ hai" /><Slider ptr="{S}rim/width" label="Dày" max={6} step={0.5} unit="px" /><Slider ptr="{S}rim/opacity" label="Độ rõ" />{/if}
          <Slider ptr="{S}radius" label="Bo góc" max={48} step={1} unit="px" />
          <Choices label="Hoạ tiết ở góc" columns={5} ratio={1.5} max={168} items={Object.entries(ornaments).map(([id, name]) => ({ id, name }))} value={s.ornament.kind} onset={v => set(S + 'ornament/kind', v)}>{#snippet draw(o)}<span class="orn"><Ornament kind={o.id} color="#ffffff" /></span>{/snippet}</Choices>
          {#if s.ornament.kind}<Color ptr="{S}ornament/color" label="Màu hoạ tiết" />{/if}
        </Row>
      {/if}
      <Row id="fx" title="Hiệu ứng bên trong" value={overlays[s.effect] ?? 'Không'} keys={['effect', 'effectAmount'].map(k => S + k)}>
        <Segment ptr="{S}effect" label="Bay trong menu" wide options={overlays} />
        {#if s.effect}<Slider ptr="{S}effectAmount" label="Nhiều ít" />{/if}
      </Row>
      <Row id="font" title="Phông tiêu đề" value={s.font || 'Mặc định'} keys={[S + 'font']}><FontPick value={s.font} own="mặc định" onset={f => set(S + 'font', f)} /></Row>
    {/if}
  {/snippet}
</Pane>

<style>.go { justify-self: start } .art { width: 100%; height: 100%; object-fit: cover } .orn { position: absolute; inset: 10% }</style>
