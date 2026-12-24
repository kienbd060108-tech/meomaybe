<script lang="ts">
  import { call } from '../../lib/api'
  import { deeds, icon, type DockItem } from '../../extra/dock'
  import { act } from '../core.svelte'
  import Icon from './Icon.svelte'
  import Select from './Select.svelte'
  // What stands in a dock: pick from the Start menu or from disk, order, group, remove.
  let { items, onset }: { items: DockItem[]; onset: (v: DockItem[]) => void } = $props()
  let apps = $state.raw<DockItem[] | null>(null), q = $state(''), open = $state(false)
  const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
  const plain = () => $state.snapshot(items) as DockItem[]
  const found = $derived((apps ?? []).filter(a => fold(a.name).includes(fold(q.trim())) && !items.some(i => i.target === a.target)).slice(0, 60))
  async function browse() { open = !open; apps ??= (await act<DockItem[]>('dock_apps')) ?? [] }
  async function files(kind: string) {
    const list = await call<string[]>('pick_files', { kind, many: true }).catch(() => [])
    if (list.length) onset([...plain(), ...list.filter(t => !items.some(i => i.target === t)).map(t => ({ name: t.split(/[\\/]/).pop()!.replace(/\.(lnk|exe|url)$/i, ''), target: t }))])
  }
  const bin = { name: 'Thùng rác', target: 'shell:RecycleBinFolder' }
  function move(i: number, d: number) { const l = plain(), j = i + d; if (j < 0 || j >= l.length) return; l.splice(j, 0, ...l.splice(i, 1)); onset(l) }
  const group = (i: number, v: string) => onset(plain().map((x, n) => n === i ? { ...x, group: v.trim().slice(0, 40) || undefined } : x))
</script>

<ul>
  {#each items as it, i (it.target)}
    <li>{#if deeds[it.target]}<Icon name={deeds[it.target][1]} size={22} />{:else}<img src={icon(it.target)} alt="" />{/if}<span class="cut" title={it.target}>{it.name}</span>
      <input class="field" value={it.group ?? ''} placeholder="Nhóm" aria-label="Nhóm của {it.name}" onchange={e => group(i, e.currentTarget.value)} />
      <button class="ghost" aria-label="Đưa {it.name} lên trước" disabled={!i} onclick={() => move(i, -1)}><Icon name="caret-up" /></button>
      <button class="ghost" aria-label="Đưa {it.name} ra sau" disabled={i === items.length - 1} onclick={() => move(i, 1)}><Icon name="caret-down" /></button>
      <button class="ghost" aria-label="Mở nơi chứa {it.name}" disabled={!!deeds[it.target]} onclick={() => act('dock_do', { target: it.target, do: it.target.startsWith('shell:') ? 'open' : 'reveal' })}><Icon name="folder-open" /></button>
      <button class="ghost" aria-label="Bỏ {it.name} khỏi dock" onclick={() => onset(plain().filter((_, n) => n !== i))}><Icon name="x" /></button></li>
  {:else}<li class="hint">Dock còn trống. Thêm ứng dụng bạn hay mở.</li>{/each}
</ul>
<div class="wrap">
  <button class="button" aria-expanded={open} onclick={browse}><Icon name="plus" />Ứng dụng trong máy</button>
  <button class="button" onclick={() => files('any')}><Icon name="plus" />Tệp hay lối tắt</button>
  <button class="button" onclick={() => files('folder')}><Icon name="folder-open" />Thư mục</button>
  {#if !items.some(i => i.target === bin.target)}<button class="button" onclick={() => onset([...plain(), bin])}><Icon name="trash" />Thùng rác</button>{/if}
  {#if items.length > 1}<button class="link" onclick={() => onset(plain().sort((a, b) => (a.group ?? '').localeCompare(b.group ?? '', 'vi') || a.name.localeCompare(b.name, 'vi')))}>Xếp theo tên</button>{/if}
</div>
<Select label="Thêm nút bấm" options={{ '': 'Phát nhạc, khoá máy…', ...Object.fromEntries(Object.entries(deeds).filter(([t]) => !items.some(i => i.target === t)).map(([t, d]) => [t, d[0]])) }} value="" onset={t => { if (t) onset([...plain(), { name: deeds[t][0], target: t }]) }} />
{#if open}
  <input class="field" type="search" bind:value={q} placeholder="Tìm ứng dụng" aria-label="Tìm ứng dụng" />
  <div class="apps" role="list">{#each found as a (a.target)}<button role="listitem" onclick={() => onset([...plain(), { name: a.name, target: a.target }])}><img src={icon(a.target)} alt="" loading="lazy" /><span class="cut">{a.name}</span></button>{:else}<p class="hint">{apps ? 'Không thấy ứng dụng nào khớp.' : 'Đang đọc danh sách ứng dụng.'}</p>{/each}</div>
{/if}

<style>
  ul { display: grid; gap: 2px } li { display: grid; grid-template-columns: 24px minmax(0, 1fr) 84px repeat(4, 28px); gap: 6px; align-items: center; min-height: 34px } li.hint { display: block }
  img { width: 24px; height: 24px; object-fit: contain }
  .apps { max-height: 260px; overflow-y: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px } .apps button { display: flex; gap: 8px; align-items: center; min-height: 34px; text-align: start; min-width: 0 } .apps button:hover { background: var(--s3) }
</style>
