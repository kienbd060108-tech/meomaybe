<script lang="ts">
  // Opens right beside the widget that was clicked. The look comes first; the rest waits in closed rows.
  import type { Palette } from '../lib/gen/Palette'
  import type { Widget } from '../lib/gen/Widget'
  import { faces } from '../faces'
  import { FONTS } from '../faces/kit/fonts'
  import { kindOf } from '../faces/kinds'
  import { call } from '../lib/api'
  import { EFFECTS } from './effects.svelte'
  import type { Area } from './place'

  let { w, box, stage, palette, onchange, onduplicate, onremove }: {
    w: Widget; box: { x: number; y: number; w: number; h: number }; stage: Area; palette: Palette; onchange: (p: Partial<Widget>) => void; onduplicate: () => void; onremove: () => void
  } = $props()

  let tall = $state(0)
  let open = $state<'text' | 'colour' | 'place' | ''>('')
  const W = 288, GAP = 18
  const kind = $derived(kindOf(w.kind))
  const spec = $derived(faces[w.face]?.kinds[w.kind])
  // Beside the widget where there is room; over its far edge only when it fills the screen.
  const left = $derived(box.x + box.w + GAP + W < stage.w ? box.x + box.w + GAP : box.x - GAP - W > 0 ? box.x - GAP - W : Math.max(8, stage.w - W - 12))
  const top = $derived(Math.max(8, Math.min(stage.h - tall - 12, box.y)))
  const prop = (key: string, v: unknown) => onchange({ props: { ...$state.snapshot(w.props), [key]: v } })
  const flip = (r: typeof open) => { open = open === r ? '' : r }
  async function browse(key: string) { try {
      const paths = await call<string[]>('pick_files', { kind: 'image' })
      if (!paths.length) return
      // The library copies the picture, so it survives the original being moved.
      const { items } = await call<{ items: string[] }>('library_add', { paths })
      const src = items[0] && (await call<{ src: string }>('item', { id: items[0] })).src
      if (src) prop(key, src)
    } catch { /* outside the app there is no file dialog; the address field still works */ } }
  const zonesText = $derived((w.props.zones ?? []).map((z: any) => `${z.city}, ${z.tz}`).join('\n'))
  const zonesOf = (v: string) => v.split('\n').map(l => l.split(',').map(x => x.trim())).filter(l => l[0] && l[1]).map(([city, tz]) => ({ city, tz }))
</script>

{#snippet slider(label: string, value: number, min: number, max: number, step: number, show: string, set: (v: number) => void)}
  <label class="slide"><span>{label}</span><input type="range" {min} {max} {step} {value} oninput={e => set(+e.currentTarget.value)} /><output>{show}</output></label>
{/snippet}
{#snippet row(id: 'text' | 'colour' | 'place', label: string, now: string)}
  <button class="row" aria-expanded={open === id} onclick={() => flip(id)}><span>{label}</span><em>{open === id ? '' : now}</em></button>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="panel" style="left:{left}px;top:{top}px;width:{W}px;--accent:{palette.accent};--ground:{palette.ground}" bind:clientHeight={tall} onpointerdown={e => e.stopPropagation()}>
  <h2>{kind.name}</h2>
  <div class="faces" role="radiogroup" aria-label="Phong cách">
    {#each Object.entries(faces) as [id, f]}
      {#if f.kinds[w.kind]}<button role="radio" aria-checked={w.face === id} title={f.note} onclick={() => onchange({ face: id, cut: 0 })}>{f.name}</button>{/if}
    {/each}
  </div>
  {#if spec && spec.cuts > 1}
    <div class="cuts" role="radiogroup" aria-label="Kiểu">
      {#each spec.names as name, i}<button role="radio" aria-checked={w.cut === i} onclick={() => onchange({ cut: i })}>{name}</button>{/each}
    </div>
  {/if}
  {@render slider('Cỡ', w.scale, .3, 3, .01, `${Math.round(w.scale * 100)}%`, v => onchange({ scale: v }))}
  {@render slider('Cỡ chữ', w.textScale, .7, 2, .05, `${Math.round(w.textScale * 100)}%`, v => onchange({ textScale: v }))}

  {#if kind.fields.length}
    {@render row('text', 'Nội dung', '')}
    {#if open === 'text'}<div class="body">
      {#each kind.fields as f}
        <label class="field"><span>{f.label}</span>
          {#if f.type === 'long'}<textarea rows="3" value={w.props[f.key] ?? ''} oninput={e => prop(f.key, e.currentTarget.value)}></textarea>
          {:else if f.type === 'zones'}<textarea rows="4" value={zonesText} onchange={e => prop(f.key, zonesOf(e.currentTarget.value))}></textarea><small>Mỗi dòng một nơi, ví dụ: Tokyo, Asia/Tokyo</small>
          {:else if f.type === 'image'}<span class="file"><input value={w.props[f.key] ?? ''} onchange={e => prop(f.key, e.currentTarget.value)} /><button onclick={() => browse(f.key)}>Chọn</button></span>
          {:else if f.type === 'number'}<input type="number" min="1" value={w.props[f.key]} onchange={e => prop(f.key, Math.max(1, +e.currentTarget.value || 1))} />
          {:else}<input type={f.type} value={w.props[f.key] ?? ''} oninput={e => prop(f.key, e.currentTarget.value)} />{/if}
        </label>
      {/each}
    </div>{/if}
  {/if}

  {@render row('colour', 'Màu, phông, hiệu ứng', EFFECTS[w.effect] ?? '')}
  {#if open === 'colour'}<div class="body">
    <div class="pair">
      <label><input type="color" value={w.ink || palette.ink} oninput={e => onchange({ ink: e.currentTarget.value })} />Chữ</label>
      <label><input type="color" value={w.accent || palette.accent} oninput={e => onchange({ accent: e.currentTarget.value })} />Nhấn</label>
      <button disabled={!w.ink && !w.accent} onclick={() => onchange({ ink: '', accent: '' })}>Theo hình nền</button>
    </div>
    <label class="field"><span>Phông</span><select value={w.font} onchange={e => onchange({ font: e.currentTarget.value })}><option value="">Của phong cách</option>{#each FONTS as f}<option>{f}</option>{/each}</select></label>
    <label class="field"><span>Hiệu ứng</span><select value={w.effect} onchange={e => onchange({ effect: e.currentTarget.value })}>{#each Object.entries(EFFECTS) as [id, name]}<option value={id}>{name}</option>{/each}</select></label>
    <label class="field"><span>Nền sau chữ</span><select value={w.plate} onchange={e => onchange({ plate: e.currentTarget.value as Widget['plate'] })}><option value="none">Chỉ khi khó đọc</option><option value="veil">Quầng mờ</option><option value="glass">Kính mờ</option><option value="fused">Kính lỏng</option></select></label>
  </div>{/if}

  {@render row('place', 'Hướng và độ mờ', w.rot ? `Xoay ${w.rot} độ` : '')}
  {#if open === 'place'}<div class="body">
    <div class="cuts" role="radiogroup" aria-label="Hướng chữ"><button role="radio" aria-checked={w.orient === 'horizontal'} onclick={() => onchange({ orient: 'horizontal' })}>Ngang</button><button role="radio" aria-checked={w.orient === 'vertical'} onclick={() => onchange({ orient: 'vertical' })}>Dọc</button></div>
    {@render slider('Xoay', w.rot, -180, 180, 1, `${w.rot}°`, v => onchange({ rot: v }))}
    {@render slider('Nghiêng', w.skew, -30, 30, 1, `${w.skew}°`, v => onchange({ skew: v }))}
    {@render slider('Độ rõ', w.opacity, .2, 1, .01, `${Math.round(w.opacity * 100)}%`, v => onchange({ opacity: v }))}
    {@render slider('Nhòe', w.blur, 0, 12, .5, `${w.blur}`, v => onchange({ blur: v }))}
  </div>{/if}

  <div class="acts">
    <button onclick={onduplicate}>Nhân đôi</button>
    <button onclick={() => onchange({ locked: !w.locked })}>{w.locked ? 'Mở khóa' : 'Khóa'}</button>
    <button onclick={() => onchange({ hidden: true })}>Ẩn</button>
    <button onclick={onremove}>Xóa</button>
  </div>
</div>

<style>
  .panel { position: absolute; pointer-events: auto; box-sizing: border-box; padding: 12px; background: oklch(from var(--ground) .19 min(c, .015) h); border-radius: 8px; box-shadow: 0 14px 44px #0009; animation: in .14s ease-out; max-height: calc(100% - 20px); overflow: auto; scrollbar-width: thin; }
  @keyframes in { from { opacity: 0; } }
  h2 { font: 600 15px/1.3 inherit; font-size: 15px; margin: 0 0 8px; }
  button, input, select, textarea { font: inherit; color: inherit; border: 0; border-radius: 5px; background: oklch(from var(--ground) .27 min(c, .015) h); padding: 6px 9px; box-sizing: border-box; min-width: 0; }
  button { cursor: pointer; }
  button:hover:not(:disabled) { background: oklch(from var(--ground) .33 min(c, .015) h); }
  button:disabled { opacity: .4; cursor: default; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .faces, .cuts { display: flex; flex-wrap: wrap; gap: 3px; margin-bottom: 8px; }
  [aria-checked='true'] { background: var(--accent); color: var(--ground); }
  [aria-checked='true']:hover { background: var(--accent) !important; }
  .slide { display: grid; grid-template-columns: 62px 1fr 42px; align-items: center; gap: 8px; min-height: 28px; }
  .slide input { padding: 0; accent-color: var(--accent); background: none; width: 100%; }
  output { text-align: right; font-variant-numeric: tabular-nums; }
  .row { display: flex; justify-content: space-between; width: 100%; margin-top: 4px; background: none; padding: 7px 4px; text-align: left; }
  .row em { font-style: normal; color: #bdbdbd; }
  .body { padding: 2px 4px 8px; }
  .field { display: block; margin-bottom: 8px; }
  .field > span:first-child { display: block; margin-bottom: 3px; color: #cfcfcf; }
  .field > input, .field > select, .field > textarea { width: 100%; resize: vertical; }
  .field small { color: #bdbdbd; font-size: 11.5px; }
  .file { display: flex; gap: 4px; } .file input { flex: 1; }
  select option { background: #222; }
  .pair { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
  .pair label { display: flex; align-items: center; gap: 6px; }
  input[type='color'] { width: 28px; height: 28px; padding: 2px; }
  .acts { display: grid; grid-template-columns: repeat(4, auto); gap: 4px; margin-top: 10px; }
  .acts button { padding: 6px 4px; }
</style>
