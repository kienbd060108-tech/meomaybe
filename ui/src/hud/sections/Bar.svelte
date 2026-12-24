<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import type { Taskbar } from '../../lib/gen/Taskbar'
  import type { Shape } from '../../lib/gen/Shape'
  import type { MaterialKind } from '../../lib/gen/MaterialKind'
  import { asset } from '../../lib/api'
  import { act, files, item, set, store } from '../core.svelte'
  import { cast, eyes, loops, ornaments, pictures, trails } from '../art'
  import AuraRow from './AuraRow.svelte'
  import BarPrint from '../parts/BarPrint.svelte'
  import Choices from '../parts/Choices.svelte'
  import Color from '../parts/Color.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Segment from '../parts/Segment.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import Eyes from '../stage/Eyes.svelte'
  import Ornament from '../stage/Ornament.svelte'
  import Trail from '../stage/Trail.svelte'
  import { auraLine, barHidden, barLine, barOrnament, barPlace, barRim, barShape, barStuff, castLine, edges, fits, hides, marks, materials, pct, rims, shapes, trailLine } from '../words'
  import Pane from './Pane.svelte'

  const look = $derived(app.snap!.look)
  const t = $derived(look.taskbar)
  const m = $derived(t.material)
  const wall = $derived(item(look.wallpaper.item)?.thumb ?? '')
  const T = '/look/taskbar/'
  const list = (o: Record<string, string>) => Object.entries(o).map(([id, name]) => ({ id, name }))
  const bare = $derived({ ...t, enabled: true, edge: 'bottom', height: 46, align: 'center', offset: 0, visualizer: 0, smallIcons: false, ornament: { ...t.ornament, kind: '' }, hide: { ...t.hide, start: false, clock: false } } as Taskbar)
  const asShape = (s: string): Taskbar => ({ ...bare, shape: s as Shape, hug: !['full', 'triple-pill'].includes(s), radius: 16, gap: 8, centerStart: s !== 'triple-pill' })
  const asStuff = (k: string): Taskbar => ({ ...bare, shape: 'full', hug: false, hide: { ...bare.hide, start: true, clock: true }, rim: { ...bare.rim, style: 'none' }, material: { ...m, kind: k as MaterialKind, opacity: k === 'clear' ? 0 : Math.max(m.opacity, 0.5), art: k === m.kind ? m.art : { image: 'art:tb-anime-01', anim: 'anim:anim-tb-09', eyes: 'eyes:azure' }[k] ?? '' } })
  function stuff(k: string) {
    const first = { image: 'art:tb-anime-01', anim: 'anim:anim-tb-06', eyes: 'eyes:azure' }[k], keep = m.art.startsWith({ image: 'art:', anim: 'anim:', eyes: 'eyes:' }[k] ?? '-')
    void act('patches', { items: [{ ptr: T + 'material/kind', value: k }, ...(first && !keep ? [{ ptr: T + 'material/art', value: first }] : []), ...(k !== 'clear' && m.opacity < 0.05 ? [{ ptr: T + 'material/opacity', value: 0.55 }] : [])] })
  }
  async function ownArt() { const [p] = await files('image'); if (p) set(T + 'material/art', `file:${p}`) }
  const flat = $derived(['full', 'rounded', 'attached-top'].includes(t.shape))
  /** The bar is part of the wallpaper: shape, stuff, rim and marks are the drawing's own. */
  const drawn = $derived(!!t.draw && t.edge === 'bottom')
  const upright = $derived(t.edge === 'left' || t.edge === 'right')
  function join(id: string) {
    const c = look.chibi.cast.includes(id) ? look.chibi.cast.filter(x => x !== id) : [...look.chibi.cast, id]
    void act('patches', { items: [{ ptr: '/look/chibi/cast', value: c }, { ptr: '/look/chibi/enabled', value: c.length > 0 }] })
  }
</script>

<Pane title="Taskbar" note={barLine(t)} on="/look/taskbar/enabled" switchLabel="Chỉnh taskbar" resets="taskbar" resetName="taskbar">
  {#snippet main()}
    {#if t.enabled}
      {#if store.limits.length}<p class="hint" role="status">Windows 10 không làm được: {store.limits.join(' ')}</p>{/if}
      <Segment ptr="{T}align" label="Dãy icon" options={{ left: upright ? 'Trên' : 'Trái', center: 'Giữa', right: upright ? 'Dưới' : 'Phải' }} onset={v => { set(T + 'align', v); set(T + 'offset', 0) }} value={t.align} />
      {#if t.draw && !drawn}
        <p class="hint">Bộ này có taskbar vẽ liền vào hình nền, nhưng chỉ vẽ cho cạnh dưới. Taskbar của bạn đang ở cạnh khác nên vẫn dùng dáng thường.</p>
        <button class="button main start" onclick={() => act('patches', { items: [{ ptr: T + 'edge', value: 'bottom' }, { ptr: T + 'edgeOwn', value: true }] })}>Đưa taskbar xuống dưới</button>
      {/if}
      {#if drawn}
        <p class="hint">Taskbar này được vẽ liền vào hình nền, đồng hồ cũng nằm trong tranh. Muốn tự chỉnh dáng, chất liệu, viền thì về thanh thường.</p>
        <button class="button start" onclick={() => set(T + 'draw', '')}>Về thanh thường</button>
      {:else}
      <Slider ptr="{T}height" label="Chiều cao" min={30} max={80} step={1} unit="px" />
      <Segment label="Cỡ icon" options={{ '': 'Thường, 24', nho: 'Nhỏ, 16' }} value={t.smallIcons ? 'nho' : ''} onset={v => set(T + 'smallIcons', v === 'nho')} />
      <Slider ptr="{T}material/opacity" label="Độ đậm nền" disabled={m.kind === 'clear'} why="Chất liệu trong suốt không có nền để chỉnh." />
      <Switch ptr="{T}hug" label="Ôm vừa dãy icon" hint={t.shape === 'full' ? 'Dáng tràn cạnh luôn chạy hết chiều ngang.' : 'Phần nền thừa biến mất, mở thêm app thì thanh tự dài ra.'} disabled={t.shape === 'full'} />
      {/if}
    {:else}
      <p class="hint">Taskbar đang là của Windows. Bật lên để chỉnh, hoặc bấm một kiểu trên dải phim.</p>
      <button class="button main start" onclick={() => set(T + 'enabled', true)}>Bật taskbar của meomaybe</button>
    {/if}
  {/snippet}
  {#snippet rows()}
    {#if t.enabled}
    <Row id="place" title="Vị trí" value={barPlace(t)} keys={['edge', 'edgeOwn', 'align', 'offset', 'centerStart', 'monitors'].map(k => T + k)}>
      <Segment label="Nằm ở cạnh" options={{ '': 'Như cũ', ...edges }} value={t.edgeOwn ? t.edge : ''} onset={v => act('patches', { items: v ? [{ ptr: T + 'edge', value: v }, { ptr: T + 'edgeOwn', value: true }] : [{ ptr: T + 'edgeOwn', value: false }] })} />
      <p class="hint">Đổi là chuyển ngay, con trỏ chuột chỉ nháy sang cạnh đó một thoáng. Bộ cảnh không bao giờ tự đổi cạnh.</p>
      <Slider ptr="{T}offset" label="Xê dịch" min={-600} max={600} step={1} unit="px" />
      <Switch ptr="{T}centerStart" label="Nút Start đi cùng dãy icon" hint="Như Windows 11. Tắt thì Start nằm riêng ở đầu thanh." />
      <Segment ptr="{T}monitors" label="Hiện trên" options={{ all: 'Mọi màn hình', primary: 'Màn chính' }} />
    </Row>
    {#if !drawn}
    <Row id="shape" title="Hình dáng" value={barShape(t)} keys={['shape', 'radius', 'gap', 'hug', 'height'].map(k => T + k)}>
      <Choices label="Hình dáng" columns={4} ratio={1.9} items={list(shapes)} value={t.shape} onset={v => set(T + 'shape', v)}>
        {#snippet draw(s)}<BarPrint bar={asShape(s.id)} thumb={wall} span={380} zoom={1.5} />{/snippet}
      </Choices>
      <Slider ptr="{T}radius" label="Bo góc" min={0} max={40} step={1} unit="px" disabled={t.shape === 'full' || t.shape === 'triple-pill'} why={t.shape === 'full' ? 'Thanh tràn cạnh không có góc để bo.' : 'Ba viên luôn bo tròn hết cỡ.'} />
      <Slider ptr="{T}gap" label="Cách mép" min={0} max={30} step={1} unit="px" disabled={flat} why="Dáng này dính vào mép màn hình." />
      <Slider label="Khoảng cách icon" value={48} min={30} max={80} step={1} unit="px" disabled why="Windows 10 cố định khoảng cách giữa các icon, app không đổi được mà vẫn an toàn." />
    </Row>
    <Row id="stuff" title="Chất liệu" value={barStuff(t)} keys={[T + 'material', T + 'syncStartMenu']}>
      <Choices label="Chất liệu" columns={4} ratio={1.9} items={list(materials)} value={m.kind} onset={stuff}>
        {#snippet draw(k)}<BarPrint bar={asStuff(k.id)} thumb={wall} span={110} zoom={2.2} />{/snippet}
      </Choices>
      {#if m.kind === 'image'}
        <Choices label="Hình cho taskbar" columns={3} ratio={4.6} max={168} names={false} items={pictures} value={m.art} onset={v => set(T + 'material/art', v)}>{#snippet draw(a)}<img class="art" src={asset(a.src)} alt="" loading="lazy" />{/snippet}</Choices>
      {:else if m.kind === 'anim'}
        <Choices label="Hình động cho taskbar" columns={3} ratio={4.6} max={168} names={false} items={loops} value={m.art} onset={v => set(T + 'material/art', v)}>{#snippet draw(a)}<img class="art" src={asset(a.src)} alt="" loading="lazy" />{/snippet}</Choices>
      {:else if m.kind === 'eyes'}
        <Choices label="Đôi mắt" columns={3} ratio={3} items={eyes} value={m.art} onset={v => set(T + 'material/art', v)}>{#snippet draw(a)}<span class="eyes"><Eyes art={a.id} /></span>{/snippet}</Choices>
        <Switch ptr="{T}material/gaze" label="Mắt nhìn theo chuột" />
      {/if}
      {#if m.kind === 'image' || m.kind === 'anim'}
        <button class="button start" onclick={ownArt}><Icon name="folder-open" />Dùng hình của bạn</button>
        <Segment ptr="{T}material/fit" label="Cách đặt" options={{ fill: fits.fill, contain: fits.contain, stretch: fits.stretch }} />
        <Slider ptr="{T}material/zoom" label="Phóng to" min={1} max={4} step={0.05} />
        <Slider ptr="{T}material/posX" label="Trái phải" />
        <Slider ptr="{T}material/posY" label="Trên dưới" />
        <Slider ptr="{T}material/brightness" label="Độ sáng" min={0.2} max={1.6} />
      {:else if m.kind !== 'clear'}
        <Color ptr="{T}material/color" label="Màu nền" />
        {#if m.kind !== 'eyes'}<Color ptr="{T}material/color2" label="Chuyển sang màu" />{/if}
      {/if}
      {#if m.kind === 'acrylic'}<Slider label="Độ nhoè" value={30} min={0} max={60} step={1} unit="px" disabled why="Windows 10 cố định độ nhoè của Acrylic. Muốn trong hơn, giảm “Độ đậm nền”." />{/if}
      <Switch ptr="{T}syncStartMenu" label="Menu Start cùng màu" />
    </Row>
    <Row id="rim" title="Viền" value={barRim(t)} keys={[T + 'rim']}>
      <Choices label="Kiểu viền" columns={4} ratio={1.9} items={list(rims)} value={t.rim.style} onset={v => set(T + 'rim/style', v)}>
        {#snippet draw(r)}<BarPrint bar={{ ...bare, shape: 'floating', hug: true, radius: 14, gap: 12, align: 'left', hide: { ...bare.hide, clock: true }, material: { ...m, kind: 'tint', color: '#15171b', color2: '#15171b', opacity: 1 }, rim: { ...t.rim, style: r.id as any, width: Math.max(t.rim.width, 2), opacity: 1, glow: Math.max(t.rim.glow, 0.5) } }} span={128} thumb={wall} zoom={2} />{/snippet}
      </Choices>
      {#if t.rim.style !== 'none'}
        <Color ptr="{T}rim/color" label="Màu viền" />
        {#if t.rim.style === 'gradient' || t.rim.style === 'filigree'}<Color ptr="{T}rim/color2" label="Màu thứ hai" />{/if}
        <Slider ptr="{T}rim/width" label="Độ dày" min={0.5} max={6} step={0.5} unit="px" />
        <Slider ptr="{T}rim/opacity" label="Độ rõ" />
        {#if t.rim.style === 'glow'}<Slider ptr="{T}rim/glow" label="Toả sáng" />{/if}
      {/if}
    </Row>
    <Row id="ornament" title="Hoạ tiết hai đầu" value={barOrnament(t)} keys={[T + 'ornament']}>
      <Choices label="Hoạ tiết" columns={5} ratio={1.35} items={list(ornaments)} value={t.ornament.kind} onset={v => set(T + 'ornament/kind', v)}>
        {#snippet draw(o)}{#if o.id}<span class="ornament"><Ornament kind={o.id} color={t.ornament.color} /></span>{:else}<span class="none"></span>{/if}{/snippet}
      </Choices>
      {#if t.ornament.kind}<Color ptr="{T}ornament/color" label="Màu hoạ tiết" /><Slider ptr="{T}ornament/opacity" label="Độ rõ" />{/if}
      {#if upright && t.ornament.kind}<p class="hint">Hoạ tiết chỉ mọc trên taskbar nằm ngang.</p>{/if}
    </Row>
    <Row id="marks" title="Dấu app đang mở" value={marks[t.indicator.style]} keys={[T + 'indicator']}>
      <Segment ptr="{T}indicator/style" label="Kiểu dấu" wide options={marks} />
      {#if t.indicator.style !== 'system'}<Color ptr="{T}indicator/color" label="Màu dấu" />{/if}
    </Row>
    {/if}
    <Row id="hide" title="Ẩn bớt" value={barHidden(t)} keys={[T + 'hide']}>
      <p class="hint">Bật là còn hiện, tắt là mất khỏi taskbar.</p>
      <div class="two">{#each Object.entries(hides) as [k, name] (k)}<Switch label={name} value={!t.hide[k as keyof typeof hides]} onset={v => set(`${T}hide/${k}`, !v)} />{/each}</div>
    </Row>
    {#if !drawn}
    <Row id="sound" title="Sóng nhạc" value={t.visualizer ? `Cao ${pct(t.visualizer)}` : 'Không hiện'} keys={[T + 'visualizer']}>
      <Slider ptr="{T}visualizer" label="Chiều cao sóng" />
      <p class="hint">Cột sóng theo đúng âm thanh máy đang phát. Không có nhạc thì nằm yên.</p>
    </Row>
    {/if}
    {/if}
    <Row id="chibi" title="Chibi" value={castLine(look.chibi)} keys={['/look/chibi']}>
      <Choices label="Chọn nhân vật" columns={6} ratio={1} max={232} names={false} items={cast} value={look.chibi.cast} onset={join}>
        {#snippet draw(c)}<span class="who" style:background-image="url({asset(`/data/chibi/${c.id}.png`)})"></span>{/snippet}
      </Choices>
      <p class="hint">{look.chibi.cast.length ? `${cast.filter(c => look.chibi.cast.includes(c.id)).map(c => c.name).slice(0, 5).join(', ')}${look.chibi.cast.length > 5 ? ` và ${look.chibi.cast.length - 5} bạn nữa` : ''}` : 'Bấm vào nhân vật để thả lên taskbar, chọn bao nhiêu cũng được.'}</p>
      <Slider ptr="/look/chibi/size" label="Cỡ" min={32} max={128} step={2} unit="px" />
      <Slider ptr="/look/chibi/speed" label="Tốc độ" min={0.2} max={3} step={0.1} unit="×" />
      {#if look.chibi.cast.length}<Switch ptr="/look/chibi/enabled" label="Cho chạy trên taskbar" />{/if}
    </Row>
    <Row id="trail" title="Vệt chuột" value={trailLine(look.trail)} keys={['/look/trail']}>
      <Choices label="Vệt chuột" columns={5} ratio={1.5} items={list(trails)} value={look.trail.kind} onset={v => set('/look/trail/kind', v)}>
        {#snippet draw(k)}{#if k.id}<span class="ornament dim"><Trail kind={k.id} amount={0.45} close color={k.id === 'ink' ? '#9aa3b2' : ''} /></span>{:else}<span class="none"></span>{/if}{/snippet}
      </Choices>
      {#if look.trail.kind}
        <Slider ptr="/look/trail/amount" label="Độ dày" />
        <Color ptr="/look/trail/color" label="Màu" auto="Theo kiểu" />
        <Segment ptr="/look/trail/scope" label="Hiện ở" options={{ desktop: 'Chỉ desktop', everywhere: 'Mọi nơi' }} />
      {/if}
    </Row>
    <Row id="aura" title="Viền sáng quanh màn hình" value={auraLine(look.aura)} keys={['/look/aura']}><AuraRow /></Row>
  {/snippet}
</Pane>

<style>
  .art { width: 100%; height: 100%; object-fit: cover }
  .eyes { position: absolute; inset: 0; background: #0b0d14; padding: 4px }
  .start { justify-self: start }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px }
  .ornament { position: absolute; inset: 10%; } .ornament :global(.pointer) { display: none }
  .dim { inset: 0 }
  .none { position: absolute; inset: 0; background: linear-gradient(to top right, transparent calc(50% - .6px), var(--ink3) 0 calc(50% + .6px), transparent 0) }
  .who { position: absolute; inset: 4px 0 0; background-size: 400% 100% }
</style>
