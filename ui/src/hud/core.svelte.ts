import { call, on } from '../lib/api'
import { app, patch, refused } from '../lib/state.svelte'
import type { Look } from '../lib/gen/Look'
import type { Snapshot } from '../lib/gen/Snapshot'
import type { Theme } from '../lib/gen/Theme'
import { defaultAt, getAt } from './defaults'

export type Section = 'themes' | 'wallpaper' | 'widgets' | 'taskbar' | 'window' | 'glass' | 'windhawk' | 'machine'
export type Item = {
  id: string; kind: 'image' | 'gif' | 'video' | 'live' | 'scene'; style: string; name: string; thumb: string; src: string
  styleLabel?: string; palette: string[]; credit: string; source: string; w: number; h: number
  /** Live packs only: what the pack lets people turn. */
  knobs?: { key: string; name: string; min: number; max: number; step?: number | null; default: number }[]
}
export type SheetKind = 'themes' | 'library' | 'kinds' | 'bars' | 'auras' | 'windhawk'
type Pick = { title: string; done: (item: Item) => void }
type Place = { section: Section; row: string | null; widget: string | null; exe: string | null }
type Toast = { id: number; text: string; bad: boolean; undo: boolean }
type Dialog = { title: string; body: string[]; yes: string; run: () => void; tick?: string }

export const ui = $state({
  section: 'themes' as Section,
  /** The one open row of the inspector. */
  row: null as string | null,
  widget: null as string | null,
  exe: null as string | null,
  sheet: null as { kind: SheetKind; pick?: Pick } | null,
  finder: false,
  preview: null as { look: Look; label: string } | null,
  /** The print under the pointer or the keyboard; the inspector describes it. */
  hover: null as string | null,
  flash: null as string | null,
  close: null as boolean | null,
  toasts: [] as Toast[],
  dialog: null as Dialog | null,
  depth: 0,
  picking: false,
})

/* ---------- moving around ---------- */

const trail: Place[] = []
const here = (): Place => ({ section: ui.section, row: ui.row, widget: ui.widget, exe: ui.exe })

function land(p: Place) {
  Object.assign(ui, p, { sheet: null, preview: null, hover: null, close: null })
  ui.depth = trail.length
}

export function go(section: Section, to: Partial<Place> = {}) {
  const next = { section, row: null, widget: null, exe: null, ...to }
  if (JSON.stringify(next) !== JSON.stringify(here())) trail.push(here())
  land(next)
}

export function back() {
  if (ui.sheet) return void (ui.sheet = null)
  const p = trail.pop()
  if (p) land(p)
}

/** Opens a row and brings the eye to it, wherever it lives. */
export function jump(section: Section, row: string | null, to: Partial<Place> = {}) {
  if (section === 'taskbar' && row && row !== 'chibi' && row !== 'trail' && row !== 'aura' && !at('/look/taskbar/enabled')) { go('taskbar'); return toast('Taskbar đang để nguyên như Windows. Bật lên rồi mới chỉnh được mục này.') }
  go(section, { row, ...to })
  ui.flash = row
  setTimeout(() => (ui.flash = null), 1200)
}

/* ---------- talking to the core ---------- */

let toastId = 0
export function toast(text: string, opt: { bad?: boolean; undo?: boolean } = {}) {
  const t = { id: ++toastId, text, bad: !!opt.bad, undo: !!opt.undo }
  ui.toasts = [...ui.toasts.slice(-1), t]
  setTimeout(() => dismiss(t.id), opt.bad ? 9000 : 6000)
}
export const dismiss = (id: number) => { ui.toasts = ui.toasts.filter(t => t.id !== id) }

/** The core speaks Vietnamese sentences; anything else means it did not answer at all. */
export const say = (e: unknown) => typeof e === 'string' ? e : 'Phần lõi của meomaybe không trả lời. Mở lại app từ khay hệ thống rồi thử lại.'

/** Every one-shot action: errors become a sentence on screen, success can offer "Hoàn tác". */
export async function act<T = any>(cmd: string, args: object = {}, done?: string, undo = false): Promise<T | undefined> {
  try {
    const r = await call(cmd, args)
    const s = r?.state ?? r
    if (s?.look && s.prefs && s.rev >= (app.snap?.rev ?? 0)) app.snap = s as Snapshot
    if (done) toast(done, { undo })
    return r ?? ({} as T)
  } catch (e) {
    toast(say(e), { bad: true })
  }
}

export const at = (ptr: string) => getAt(app.snap, ptr)
export const set = patch
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export const changed = (ptr: string) => { const d = defaultAt(ptr); return d !== undefined && !same(at(ptr), d) }
/** Only the look has a history in the core; settings of the app itself are not part of undo. */
export const reset = (ptrs: string[], what: string) =>
  act('patches', { items: ptrs.map(ptr => ({ ptr, value: defaultAt(ptr) })) }, `Đã đặt lại ${what}.`, ptrs.every(p => p.startsWith('/look/')))

export const undo = () => act('undo')
export const redo = () => act('redo')

/* ---------- trying things on ---------- */

let timer = 0
/** Shows a look on the stage without applying it. A short wait keeps the stage calm while the pointer crosses the strip. */
export function tryOn(id: string | null, label = '', make?: (look: Look) => Look) {
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    ui.hover = id
    ui.preview = id && make && app.snap ? { label, look: make($state.snapshot(app.snap.look) as Look) } : null
  }, id ? 110 : 70)
}
export function settle() { clearTimeout(timer); ui.preview = null; ui.hover = null }

/* ---------- things the core lists ---------- */

export const store = $state({
  items: {} as Record<string, Item | null>,
  themes: [] as Theme[],
  fonts: [] as string[],
  monitors: [] as { name: string; rect: number[]; primary: boolean }[],
  windows: [] as Win[],
  windowsError: '',
  /** What Windows 10 refused of the bar as it is now, in the shell's own sentences. */
  limits: [] as string[],
  downloads: {} as Record<string, number>,
})
export type Win = { hwnd: number; exe: string; title: string; protection: 'free' | 'game' | 'anticheat' }

const asked = new Set<string>()
/** The library entry behind an id; asks the core once and answers when it is known. */
export function item(id: string | undefined): Item | null | undefined {
  if (!id) return null
  if (!(id in store.items) && !asked.has(id)) {
    asked.add(id)
    call<Item>('item', { id }).then(i => { store.items[id] = i }, () => { store.items[id] = null })
  }
  return store.items[id]
}
export const remember = (list: Item[]) => { for (const i of list) { asked.add(i.id); store.items[i.id] ??= i } }

export const loadThemes = async () => { store.themes = await act<Theme[]>('themes') ?? store.themes }
export const loadWindows = async () => {
  try { store.windows = await call('glass_windows'); store.windowsError = '' } catch (e) { store.windowsError = say(e) }
}

export function listen() {
  on('toast', (t: { text: string; kind: string }) => toast(t.text, { bad: t.kind === 'error' }))
  on('download', (d: { id: string; done: number; total: number }) => { store.downloads[d.id] = d.total ? d.done / d.total : 0 })
  on<string[]>('limits', l => { store.limits = Array.isArray(l) ? l : [] })
  on<{ paths: string[] }>('dropped', async ({ paths }) => {
    const sets = paths.filter(p => p.toLowerCase().endsWith('.meomaybe'))
    for (const path of sets) await act('theme_import', { path }, 'Đã thêm bộ cảnh từ file.')
    if (sets.length) await loadThemes()
    const media = paths.filter(p => !sets.includes(p))
    if (media.length) await addOwn(media)
  })
  refused.say = e => toast(say(e), { bad: true })
  void loadThemes(); void import('./auras.svelte').then(m => m.loadAuras()); void import('./starts.svelte').then(m => m.loadStarts())
}

/* ---------- actions used from more than one place ---------- */

export const applyTheme = (t: Theme) => { settle(); return act('theme_apply', { id: t.id }, `Đã dùng bộ “${t.name}”.${t.look.taskbar?.draw && at('/look/taskbar/edge') !== 'bottom' ? ' Taskbar của bộ này vẽ cho cạnh dưới: vào mục Taskbar để chuyển.' : ''}`, true) }
export const applyWall = (i: Item) => { settle(); return act('patch', { ptr: '/look/wallpaper/item', value: i.id }, `Đã đổi hình nền sang “${i.name}”.`, true) }

export function favourite(id: string) {
  const list: string[] = $state.snapshot(at('/prefs/favourites'))
  set('/prefs/favourites', list.includes(id) ? list.filter(x => x !== id) : [id, ...list])
}

/** Asks Windows for files. No answer, or no dialog at all, both mean "cancelled". */
export const files = (kind: 'image' | 'media' | 'theme' | 'json', many = false) => call<string[]>('pick_files', { kind, many }).then(r => Array.isArray(r) ? r : [], () => [])
export const saveAs = (name: string) => call<string | null>('pick_save', { name }).catch(() => null)

export async function addOwn(paths?: string[]) {
  const p = paths ?? await files('media', true)
  if (!p.length) return []
  const r = await act<{ items: Item[]; errors: string[] }>('library_add', { paths: p })
  if (!r?.items) return []
  remember(r.items)
  toast(r.errors?.length ? `Đã thêm ${r.items.length} hình. ${r.errors[0]}` : r.items.length > 1 ? `Đã thêm ${r.items.length} hình vào kho.` : 'Đã thêm hình vào kho.', { bad: !!r.errors?.length })
  return r.items
}

/** Lowercase, no Vietnamese marks: "Đèo đêm" matches "deo dem". */
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
