<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import { act, set, ui } from '../core.svelte'
  import { auras } from '../auras.svelte'
  import Color from '../parts/Color.svelte'
  import Select from '../parts/Select.svelte'
  import Segment from '../parts/Segment.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import { auraFlows, auraShapes, auraSides } from '../words'
  const a = $derived(app.snap!.look.aura)
  const A = '/look/aura/'
  const mix = (i: number, c: string) => set(A + 'colors', a.colors.map((x, k) => k === i ? c : x), 'aura-color')
  function sync() { const p = app.snap!.look.palette; void act('patch', { ptr: A + 'colors', value: [...new Set([p.accent, p.accent2, p.muted])] }, 'Viền đã lấy màu của cảnh.', true) }
</script>

<Switch ptr="{A}enabled" label="Bật viền sáng" />
{#if a.enabled}
  <Segment ptr="{A}scope" label="Hiện khi nào" options={{ everywhere: 'Luôn hiện', desktop: 'Khi thấy desktop' }} />
  <p class="hint">{a.scope === 'everywhere' ? 'Đè lên mọi app, bấm chuột vẫn xuyên qua. Tự ẩn khi chơi game hay xem toàn màn hình.' : 'Tự ẩn khi có cửa sổ che desktop.'}</p>
  <button class="button" onclick={() => (ui.sheet = { kind: 'auras' })}>Chọn trong {auras.list.length} kiểu có sẵn</button>
  <Select label="Hình dạng" options={auraShapes} value={a.shape} onset={v => set(A + 'shape', v)} />
  <Select label="Chuyển động" options={auraFlows} value={a.flow} onset={v => set(A + 'flow', v)} />
  <Select label="Nằm ở" options={auraSides} value={a.sides} onset={v => set(A + 'sides', v)} />
  <Slider ptr="{A}width" label="Bề dày" min={16} max={200} step={2} unit="px" />
  <Slider ptr="{A}strength" label="Độ sáng" min={0.05} max={1} />
  <Slider ptr="{A}speed" label="Tốc độ" min={0.05} max={3} step={0.05} unit="×" />
  {#each a.colors as c, i (i)}<Color label="Màu {i + 1}" value={c} onset={v => mix(i, v)} />{/each}
  <div class="wrap">
    {#if a.colors.length < 6}<button class="button" onclick={() => set(A + 'colors', [...a.colors, app.snap!.look.palette.accent2])}>Thêm màu</button>{/if}
    {#if a.colors.length > 1}<button class="button" onclick={() => set(A + 'colors', a.colors.slice(0, -1))}>Bớt màu</button>{/if}
    <button class="button" onclick={sync}>Lấy màu của cảnh</button>
  </div>
  <Select label="Hình bay theo" options={{ '': 'Không', ...Object.fromEntries(auras.motifs.map(m => [m.id, m.name])) }} value={a.motif} onset={v => set(A + 'motif', v)} />
  {#if a.motif}<Slider ptr="{A}motifAmount" label="Nhiều ít" />{/if}
{/if}
