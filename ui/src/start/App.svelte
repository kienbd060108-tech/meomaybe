<script lang="ts">
  import { tick } from 'svelte'
  import { call, on } from '../lib/api'
  import { app, connect, patch } from '../lib/state.svelte'
  import { firstPins } from './names'
  import Menu, { type App, type Data, type Hit, type Mine } from './Menu.svelte'
  let data = $state.raw<Data>({ apps: [], user: '', folders: [] }), hits = $state.raw<Hit[]>([]), query = $state(''), open = $state(false), now = $state.raw(new Date()), wrong = $state('')
  let at = $state.raw<{ x: number; y: number; w: number; h: number } | null>(null), wall = $state(''), menu = $state<Menu>()
  const look = $derived(app.snap?.look), mine = $derived((app.snap?.prefs.mine.start ?? {}) as Mine)
  const load = () => void call<Data>('start_data').then(d => { data = d })
  void connect(); load()
  const item = $derived(look?.wallpaper.item ?? '')
  $effect(() => { const id = item; void call('item', { id: id || 'system' }).then(i => { wall = /\.(mp4|webm)$/.test(i.src) || i.kind === 'live' || i.kind === 'scene' ? i.thumb : i.src }).catch(() => { wall = '' }) })
  on('start_open', (e: { x: number; y: number; monitor: number[] | null }) => {
    now = new Date(); query = ''; wrong = ''
    const k = devicePixelRatio, m = e.monitor ?? [0, 0, screen.width * k, screen.height * k]
    at = { x: (e.x - m[0]) / k, y: (e.y - m[1]) / k, w: (m[2] - m[0]) / k, h: (m[3] - m[1]) / k }
    open = true; load()
    void tick().then(() => document.querySelector<HTMLInputElement>('.seek input')?.focus())
  })
  on('start_shut', () => { open = false; query = '' })
  let turn = 0
  $effect(() => { const q = query; if (!q.trim()) { hits = []; return } const me = ++turn; void call<Hit[]>('start_find', { q }).then(r => { if (me === turn) hits = r }) })
  $effect(() => { if (!open) return; const id = setInterval(() => { now = new Date() }, 10_000); return () => clearInterval(id) })
  const keep = (m: Mine) => patch('/prefs/mine/start', m)
  async function run(kind: string, target: string, name = '') {
    if (kind === 'hide') return void call('start_hide')
    if (kind === 'sum') { await navigator.clipboard.writeText(target).catch(() => {}); return void call('start_hide') }
    if (kind === 'app' && name) {
      const used = { ...mine.used, [target]: (mine.used?.[target] ?? 0) + 1 }
      keep({ ...mine, used: Object.fromEntries(Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 60)) })
    }
    try { await call('start_run', { kind, target }) } catch (e) { wrong = String(e) }
  }
  function pin(a: App) {
    const pins = mine.pins?.length ? mine.pins : firstPins(data.apps), has = pins.some(p => p.target === a.target)
    keep({ ...mine, pins: has ? pins.filter(p => p.target !== a.target) : [...pins, { name: a.name, target: a.target }].slice(0, 60) })
  }
  function key(e: KeyboardEvent) {
    // Typing anywhere is searching.
    const input = document.querySelector<HTMLInputElement>('.seek input')
    if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey && document.activeElement !== input) input?.focus()
    menu?.key(e)
  }
</script>

<svelte:window onkeydown={key} oncontextmenu={e => e.preventDefault()} />
{#if look}<main style:padding-top={(look.start.matchBar ? look.taskbar : look.start).ornament.kind ? '52px' : undefined}><Menu bind:this={menu} {look} {data} {mine} {wall} {hits} bind:query {open} {at} {now} {run} {pin} hud={() => void call('start_hud')} />{#if wrong}<p role="alert">{wrong}</p>{/if}</main>{/if}

<style>
  :global(html, body) { margin: 0; height: 100%; background: transparent; overflow: hidden; }
  main { position: fixed; inset: 0; padding: 26px 14px 10px; box-sizing: border-box; }
  p { position: absolute; left: 40px; right: 40px; bottom: 80px; margin: 0; padding: 10px 14px; border-radius: 10px; background: #7a1420; color: #fff; font: 500 14px 'Hanken Grotesk Variable', sans-serif; }
</style>
