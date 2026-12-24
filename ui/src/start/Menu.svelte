<script lang="ts" module>
  export interface App { name: string; target: string }
  export interface Hit { kind: 'app' | 'setting' | 'file' | 'folder' | 'sum' | 'web'; name: string; target: string; note: string }
  export interface Data { apps: App[]; user: string; folders: App[] }
  /** The person's own: pinned apps, and how often each was opened from here. */
  export interface Mine { pins?: App[]; used?: Record<string, number> }
</script>
<script lang="ts">
  // The menu itself. It knows nothing of windows: the control window shows the same one, small and still.
  import type { Look } from '../lib/gen/Look'
  import { asset } from '../lib/api'
  import { icon } from '../extra/dock'
  import { useFont } from '../faces/kit/fonts'
  import Overlay from '../scene/Overlay.svelte'
  import Icon from '../hud/parts/Icon.svelte'
  import type { IconName } from '../hud/parts/icons'
  import Ornament from '../hud/stage/Ornament.svelte'
  import Eyes from '../hud/stage/Eyes.svelte'
  import Rim from '../hud/stage/Rim.svelte'
  import { artOf } from '../hud/art'
  import { contrast, outline } from '../hud/stage/geometry'
  import { firstPins, letters } from './names'

  let { look, data, mine, wall, hits = [], query = $bindable(''), open = true, still = false, at = null, now = new Date(), run, pin, hud }: {
    look: Look; data: Data; mine: Mine; /** The picture on the desktop. */ wall: string; hits?: Hit[]; query?: string; open?: boolean; still?: boolean
    /** Where the window lies on its screen, so that glass can show what is behind it. */ at?: { x: number; y: number; w: number; h: number } | null
    now?: Date; run: (kind: string, target: string, name?: string) => void; pin: (a: App) => void; hud: () => void
  } = $props()

  const s = $derived(look.start), bar = $derived(look.taskbar), pal = $derived(look.palette)
  const m = $derived(s.matchBar ? bar.material : s.material), rim = $derived(s.matchBar ? bar.rim : s.rim), orn = $derived(s.matchBar ? bar.ornament : s.ornament)
  const cut = $derived(s.matchBar && bar.shape === 'bevel')
  const radius = $derived(s.matchBar ? bar.shape === 'full' ? 0 : Math.min(bar.radius * (cut ? 4 : 1.1), 34) : s.radius)
  const art = $derived(m.kind === 'image' || m.kind === 'anim' ? m.art.startsWith('file:') ? { src: m.art.slice(5) } : artOf(m.art) : undefined)
  const picture = $derived(s.image === 'wall' ? wall : s.image && s.image.startsWith('/') ? s.image : '')
  // The menu carries text all over, so its ground is never as thin as the bar may be.
  const thin = $derived(m.kind === 'clear' ? .25 : Math.max(m.opacity, m.kind === 'glass' ? .58 : m.kind === 'acrylic' ? .66 : .82))
  const ground = $derived(m.kind === 'clear' || art ? pal.ground : m.color)
  const ink = $derived(contrast(pal.ink, ground) >= 4.5 ? pal.ink : contrast('#ffffff', ground) > contrast('#111111', ground) ? '#ffffff' : '#111111')
  const accent = $derived(contrast(pal.accent, ground) >= 2.2 ? pal.accent : contrast(pal.accent2, ground) >= 2.2 ? pal.accent2 : ink)
  let w = $state(0), h = $state(0), alpha = $state('')
  const line = (by: number) => { const r = Math.max(0, radius - by); return outline(w, h, [r, r, r, r], cut, [by, by, by, by]) }

  const pins = $derived(mine.pins?.length ? mine.pins : firstPins(data.apps))
  const often = $derived(data.apps.filter(a => mine.used?.[a.target]).sort((a, b) => mine.used![b.target] - mine.used![a.target]).slice(0, 6))
  const groups = $derived(letters(data.apps))
  const pinned = (t: string) => !!mine.pins?.some(p => p.target === t)
  let all = $state(false), menu = $state<{ app: App; x: number; y: number } | null>(null), power = $state(false), sel = $state(0), list = $state<HTMLElement>()
  $effect(() => { void query; sel = 0 })
  $effect(() => { if (!open) { all = false; menu = null; power = false; list?.scrollTo(0, 0) } })
  let bare = $state<Record<string, boolean>>({})
  const kindIcon: Record<Hit['kind'], IconName> = { app: 'app-window', setting: 'gear-six', file: 'file', folder: 'folder', sum: 'calculator', web: 'globe' }
  const start = (a: App) => run('app', a.target, a.name)
  const go = (x: Hit) => run(x.kind, x.target, x.name)
  function more(e: MouseEvent, app: App) { e.preventDefault(); const b = (e.currentTarget as HTMLElement).closest('.menu')!.getBoundingClientRect(); menu = { app, x: Math.min(e.clientX - b.left, b.width - 210), y: Math.min(e.clientY - b.top, b.height - 120) } }
  export function key(e: KeyboardEvent) {
    if (e.key === 'Escape') { if (menu || power) { menu = null; power = false } else if (query) query = ''; else run('hide', ''); return }
    if (!query) return
    if (e.key === 'ArrowDown') { sel = Math.min(hits.length - 1, sel + 1); e.preventDefault() }
    if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); e.preventDefault() }
    if (e.key === 'Enter' && hits[sel]) go(hits[sel])
    queueMicrotask(() => document.querySelector('.hit[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }))
  }
  const hour = $derived(now.getHours())
  const hello = $derived(hour < 11 ? 'Chào buổi sáng' : hour < 13 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối')
  const day = $derived(now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }))
  const time = $derived(`${String(hour).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)
  const powers: [string, string, IconName][] = [['lock', 'Khoá máy', 'lock-simple'], ['sleep', 'Ngủ', 'moon'], ['signout', 'Đăng xuất', 'sign-out'], ['restart', 'Khởi động lại', 'arrow-counter-clockwise'], ['off', 'Tắt máy', 'power']]
</script>

{#snippet face(a: App, size: number)}{#if bare[a.target]}<b class="letter" style:font-size="{size * .5}px" style:width="{size}px" style:height="{size}px">{a.name.slice(0, 1).toUpperCase()}</b>{:else}<img src={icon(a.target)} width={size} height={size} alt="" draggable="false" loading="lazy" onerror={() => { bare[a.target] = true }} />{/if}{/snippet}

{#snippet tile(a: App)}<button class="tile" title={a.name} onclick={() => start(a)} oncontextmenu={e => more(e, a)}>{@render face(a, 36)}<span>{a.name}</span></button>{/snippet}

{#snippet row(a: App)}<button class="row" onclick={() => start(a)} oncontextmenu={e => more(e, a)}>{@render face(a, 26)}<span>{a.name}</span></button>{/snippet}

{#snippet search()}
  <label class="seek"><Icon name="magnifying-glass" size={18} /><input type="text" placeholder="Tìm ứng dụng, cài đặt, tệp, hoặc gõ phép tính" aria-label="Tìm" bind:value={query} spellcheck="false" autocomplete="off" />
    {#if query}<button class="mini" aria-label="Xoá chữ đang tìm" onclick={() => { query = '' }}><Icon name="x" size={14} /></button>{/if}</label>
{/snippet}

{#snippet pinsGrid()}<div class="pins">{#each pins as a (a.target)}{@render tile(a)}{/each}</div>{/snippet}

{#snippet alphabet()}
  {#each groups as g (g.letter)}<h3>{g.letter}</h3>{#each g.apps as a (a.target)}{@render row(a)}{/each}{/each}
{/snippet}

{#snippet foot()}
  <footer>
    <button class="who" onclick={() => run('setting', 'ms-settings:yourinfo')} aria-label="Tài khoản của bạn"><i>{(data.user || '?').slice(0, 1).toUpperCase()}</i><span>{data.user}</span></button>
    {#each data.folders.slice(0, 4) as f (f.target)}<button class="mini" title={f.name} aria-label={f.name} onclick={() => run('folder', f.target)}><Icon name={f.name === 'Ảnh' ? 'image' : f.name === 'Tải xuống' ? 'download-simple' : f.name === 'Desktop' ? 'monitor' : f.name === 'Nhạc' ? 'music-notes' : 'folder'} size={19} /></button>{/each}
    <button class="mini" title="Cài đặt Windows" aria-label="Cài đặt Windows" onclick={() => run('setting', 'ms-settings:')}><Icon name="gear-six" size={19} /></button>
    <button class="mini" title="Đổi kiểu menu này" aria-label="Đổi kiểu menu này" onclick={hud}><Icon name="sparkle" size={19} /></button>
    <button class="mini" title="Nguồn" aria-label="Nguồn" aria-expanded={power} onclick={() => { power = !power }}><Icon name="power" size={19} /></button>
  </footer>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
<div class={['menu', s.layout, { open, still }]} style:--ink={ink} style:--accent={accent} style:--ground={ground} style:--font={useFont(s.font) || "'Hanken Grotesk Variable'"} style:zoom={s.scale} bind:clientWidth={w} bind:clientHeight={h}
  onclick={e => { if (menu && !(e.target as HTMLElement).closest('.pop')) menu = null; if (power && !(e.target as HTMLElement).closest('.pop, footer')) power = false }}>
  {#if w}
    <div class="back" style:clip-path="path('{outline(w, h, [radius, radius, radius, radius], cut)}')">
      {#if wall && ['glass', 'acrylic', 'clear'].includes(m.kind)}
        <!-- A window cannot blur what lies behind it on Windows 10, so the desktop's picture is laid in, in its place. -->
        <img class="behind" src={asset(wall)} alt="" style:left="{-(at?.x ?? 0) / s.scale}px" style:top="{-(at?.y ?? 0) / s.scale}px" style:width="{(at?.w ?? w) / s.scale}px" style:height="{(at?.h ?? h) / s.scale}px" style:filter="blur({m.kind === 'acrylic' ? 34 : m.kind === 'clear' ? 0 : 16}px) saturate(1.25)" />
      {/if}
      {#if art}<img src={asset(art.src)} alt="" style:object-fit="cover" style:object-position="{m.posX * 100}% {m.posY * 100}%" style:filter="brightness({m.brightness * .8})" />{/if}
      <i style:background="linear-gradient(160deg, color-mix(in srgb, {art ? pal.ground : m.color} {Math.round((art ? .5 : thin) * 100)}%, transparent), color-mix(in srgb, {art ? pal.ground : m.color2 || m.color} {Math.round((art ? .78 : thin) * 100)}%, transparent))"></i>
      {#if m.kind === 'eyes'}<div class="eyes"><Eyes art={m.art} /></div>{/if}
      {#if picture}<img src={asset(picture)} alt="" style:object-fit="cover" style:filter={s.imageBlur ? `blur(${s.imageBlur}px)` : undefined} /><i style:background="color-mix(in srgb, {ground} {Math.round(s.imageDim * 100)}%, transparent)"></i>{/if}
      {#if s.effect && w}<Overlay kind={s.effect} amount={s.effectAmount * 1.6} held={!open || still} width={w} height={h} accent={pal.accent} />{/if}
    </div>
    {#if rim.style !== 'none'}<Rim {w} {h} {rim} {line} />{/if}
    {#if orn.kind}{#each [0, 1] as i}<div class={['ornament', { mirror: i === 1 }]} style:opacity={orn.opacity}><Ornament kind={orn.kind} color={orn.color} /></div>{/each}{/if}
  {/if}

  {#if s.layout === 'split'}<aside>{#if wall}<img src={asset(wall)} alt="" />{/if}<div><p class="time">{time}</p><p class="day">{day}</p></div></aside>{/if}
  {#if s.layout === 'poster'}<header>{#if wall}<img src={asset(wall)} alt="" />{/if}<div><p class="time">{time}</p><p class="day">{hello}, {day}</p></div></header>{/if}

  <div class="body">
    {@render search()}
    {#if query}
      <div class="hits" role="listbox" aria-label="Kết quả">
        {#each hits as x, i (x.kind + x.target)}
          <button class="hit" role="option" aria-selected={i === sel} onclick={() => go(x)} onpointermove={() => { sel = i }} oncontextmenu={e => { if (x.kind === 'app' || x.kind === 'file' || x.kind === 'folder') more(e, x) }}>
            <em>{#if x.kind === 'app'}{@render face(x, i ? 28 : 44)}{:else}<Icon name={kindIcon[x.kind]} size={i ? 22 : 34} />{/if}</em>
            <span><b>{x.kind === 'sum' ? `= ${x.name}` : x.kind === 'web' ? `Tìm “${x.name}” trên web` : x.name}</b><small>{x.note}</small></span>
          </button>
        {/each}
      </div>
    {:else if s.layout === 'list'}
      <div class="two"><div class="list" bind:this={list}>{#if often.length}<h3>Hay dùng</h3>{#each often as a (a.target)}{@render row(a)}{/each}{/if}{@render alphabet()}</div>
        <div class="side"><h2>Đã ghim</h2>{@render pinsGrid()}</div></div>
    {:else if s.layout === 'split'}
      <div class="list" bind:this={list}>{#if !all}<h2>Đã ghim</h2>{@render pinsGrid()}{/if}<h2>Tất cả ứng dụng</h2>{@render alphabet()}</div>
    {:else if s.layout === 'search'}
      <div class="list" bind:this={list}><h2>Đã ghim</h2>{@render pinsGrid()}{#if often.length}<h2>Hay dùng</h2>{#each often as a (a.target)}{@render row(a)}{/each}{/if}</div>
    {:else}
      <div class="head"><h2>{all ? 'Tất cả ứng dụng' : 'Đã ghim'}</h2><button class="link" onclick={() => { all = !all; list?.scrollTo(0, 0) }}>{all ? 'Quay lại' : 'Tất cả ứng dụng'}</button></div>
      <div class="list" bind:this={list}>
        {#if all}{@render alphabet()}{:else}{@render pinsGrid()}{#if often.length}<h2>Hay dùng</h2><div class="cols">{#each often as a (a.target)}{@render row(a)}{/each}</div>{/if}{/if}
      </div>
    {/if}
    {@render foot()}
  </div>

  {#if menu}
    <div class="pop" style:left="{menu.x}px" style:top="{menu.y}px" role="menu">
      <button role="menuitem" onclick={() => { pin(menu!.app); menu = null }}><Icon name={pinned(menu.app.target) ? 'push-pin-slash' : 'push-pin'} size={17} />{pinned(menu.app.target) ? 'Bỏ ghim' : 'Ghim lên đầu'}</button>
      <button role="menuitem" onclick={() => run('reveal', menu!.app.target)}><Icon name="folder-open" size={17} />Mở vị trí tệp</button>
    </div>
  {/if}
  {#if power}<div class="pop power" role="menu">{#each powers as [id, name, ic]}<button role="menuitem" onclick={() => run('power', id)}><Icon name={ic} size={17} />{name}</button>{/each}</div>{/if}
</div>

<style>
  .menu { position: relative; width: 100%; height: 100%; display: flex; color: var(--ink); font: 460 14px/1.35 'Hanken Grotesk Variable', 'Segoe UI', sans-serif; user-select: none; opacity: 0; translate: 0 26px; }
  .menu.open { opacity: 1; translate: none; transition: opacity .13s ease-out, translate .24s cubic-bezier(.16,1,.3,1); }
  .menu.still { opacity: 1; translate: none; transition: none; pointer-events: none }
  .back { position: absolute; inset: 0; background: var(--ground); }
  .back > img, .back > i, .back .eyes { position: absolute; inset: 0; width: 100%; height: 100%; }
  .back > .behind { inset: auto; object-fit: cover; }
  .back .eyes { inset: auto 0 0 0; height: 90px; opacity: .5 }
  .ornament { position: absolute; width: 225px; height: 150px; left: -14px; top: -60px; pointer-events: none; z-index: 3; }
  .ornament.mirror { left: auto; right: -14px; transform: scaleX(-1); }
  .body { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px; padding: 24px 24px 12px; }
  h2, h3, p { margin: 0; font-weight: 640; }
  h2 { font: 600 17px/1.2 var(--font), 'Hanken Grotesk Variable', sans-serif; margin: 4px 6px 2px; }
  h3 { font: 640 15px/1 var(--font), 'Hanken Grotesk Variable', sans-serif; color: var(--accent); margin: 14px 10px 6px; }
  h3:first-child { margin-top: 4px; }
  button { border: 0; background: none; color: inherit; font: inherit; cursor: pointer; border-radius: 9px; text-align: start; }
  button:focus-visible, .seek:focus-within { outline: 2px solid var(--accent); outline-offset: -1px; }
  button:hover { background: color-mix(in srgb, var(--ink) 10%, transparent); } button:active { background: color-mix(in srgb, var(--ink) 16%, transparent); }
  .seek { display: flex; align-items: center; gap: 10px; height: 42px; padding: 0 8px 0 14px; border-radius: 11px; background: color-mix(in srgb, var(--ink) 9%, transparent); flex: none; }
  .seek input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; color: inherit; font: inherit; font-size: 15px; } .seek input::placeholder { color: color-mix(in srgb, var(--ink) 62%, transparent); }
  .list, .hits { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--ink) 30%, transparent) transparent; }
  .row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 5px 10px; min-height: 38px; } .row span, .tile span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pins { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 4px; }
  .tile { display: grid; justify-items: center; align-content: center; gap: 8px; height: 88px; padding: 6px; } .tile span { width: 100%; text-align: center; font-size: 12.5px; }
  .tile img { transition: transform .14s ease-out; } .tile:hover img { transform: translateY(-2px) scale(1.09); }
  img { object-fit: contain; }
  .letter { display: grid; place-items: center; border-radius: 26%; background: var(--accent); color: var(--ground); flex: none; }
  .two { flex: 1; min-height: 0; display: grid; grid-template-columns: 270px 1fr; gap: 20px; } .side { min-width: 0; overflow-y: auto; scrollbar-width: none; display: grid; align-content: start; gap: 8px; }
  .side .pins { grid-template-columns: repeat(4, 1fr); }
  .head { display: flex; justify-content: space-between; align-items: center; } .link { padding: 5px 12px; background: color-mix(in srgb, var(--ink) 8%, transparent); }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; }
  .list h2:not(:first-child) { margin-top: 16px; }
  footer { display: flex; align-items: center; gap: 2px; margin: 0 -8px; padding-top: 8px; border-top: 1px solid color-mix(in srgb, var(--ink) 13%, transparent); flex: none; }
  .mini { display: grid; place-items: center; width: 38px; height: 38px; }
  .who { display: flex; align-items: center; gap: 10px; padding: 5px 10px; margin-inline-end: auto; min-width: 0; } .who span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who i { font-style: normal; font-weight: 700; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: var(--ground); }
  .hit { display: flex; align-items: center; gap: 14px; width: 100%; padding: 6px 12px; min-height: 46px; } .hit em { display: grid; place-items: center; width: 46px; }
  .hit:first-child { min-height: 76px; margin-bottom: 6px; } .hit:first-child b { font: 600 20px/1.2 var(--font), 'Hanken Grotesk Variable', sans-serif; }
  .hit[aria-selected=true] { background: color-mix(in srgb, var(--accent) 24%, transparent); }
  .hit span { display: grid; min-width: 0; } .hit b { font-weight: 560; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } small { font-size: 12.5px; color: color-mix(in srgb, var(--ink) 70%, transparent); }
  .pop { position: absolute; z-index: 5; display: grid; padding: 6px; border-radius: 12px; min-width: 200px; background: color-mix(in srgb, var(--ink) 7%, var(--ground)); box-shadow: 0 12px 34px -8px #000a, inset 0 0 0 1px color-mix(in srgb, var(--ink) 16%, transparent); }
  .pop button { display: flex; gap: 12px; align-items: center; padding: 9px 12px; } .power { right: 18px; bottom: 60px; }
  .time { font: 500 64px/.95 var(--font), 'Hanken Grotesk Variable', sans-serif; font-variant-numeric: tabular-nums; } .day { font-weight: 560; font-size: 15px; margin-top: 8px; } .day::first-letter { text-transform: uppercase; }
  aside, header { background: color-mix(in srgb, var(--accent) 45%, #15171c); position: relative; flex: none; overflow: hidden; color: #fff; } aside > img, header > img { width: 100%; height: 100%; object-fit: cover; display: block; }
  aside > div, header > div { position: absolute; inset: auto 0 0 0; padding: 60px 24px 22px; background: linear-gradient(transparent, #000b); }
  aside { width: 38%; margin: 14px 0 14px 14px; border-radius: 12px; }
  .poster { flex-direction: column; } header { height: 218px; margin: 14px 14px 0; border-radius: 12px; } .poster .body { min-height: 0; padding-top: 16px; }
  .menu.search .seek { height: 58px; } .menu.search .seek input { font-size: 20px; }
  @media (prefers-reduced-motion: reduce) { .menu.open { transition: none } .tile img { transition: none } }
</style>
