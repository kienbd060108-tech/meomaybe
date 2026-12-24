// One reactive store for everything a widget can show. The core pushes, this file keeps the last value of each feed,
// and time is handed out in the coarsest step a widget needs, so an idle desktop runs no timer finer than a minute.
import { createSubscriber, SvelteMap } from 'svelte/reactivity'
import { call, on } from './api'
import { app } from './state.svelte'

export type Media = { active: boolean; app: string; title: string; artist: string; album: string; cover: string | null; artistImage: string | null; durationMs: number; positionMs: number; at: number; playing: boolean }
export type Lyrics = { synced: { t: number; text: string }[]; plain: string }
export type WeatherNow = {
  city: string; temp: number | null; feels: number | null; code: number; text: string; icon: string; wind: number | null; humidity: number | null
  sunrise: string | null; sunset: string | null; days: { date: string; min: number; max: number; code: number }[]; hours: { h: number; temp: number; code: number }[]; stale?: boolean
}
export type Stats = { cpu: number | null; ram: number | null; ramUsed: number | null; ramTotal: number | null; gpu: number | null; down: number | null; up: number | null; disks: { name: string; used: number; total: number }[]; battery: { pct: number; charging: boolean } | null; uptime: number | null; cpuTemp: number | null }
export type Audio = { bins: number[]; level: number; bass: number }
export type Peripherals = { mouse: string[]; keyboard: string[] }
export type Lunar = { day: number; month: number; year: number; leap: boolean; dayName: string; monthName: string; yearName: string; holidays: string[]; text: string }

/** Where Windows' icons stand on the main taskbar, in screen pixels from the left of its monitor. State: 0 closed, 1 open, 2 in front. */
export type Buttons = { on: boolean; monitor?: [number, number, number, number]; height?: number; icons?: [number, number, number][]; tray?: [number, number] | null }

const HISTORY = 60

class Feeds {
  media = $state.raw<Media | null>(null)
  lyrics = $state.raw<Lyrics | null>(null)
  weather = $state.raw<WeatherNow | null>(null)
  stats = $state.raw<Stats | null>(null)
  /** Real samples only, oldest first, at most 60. Short after a start: draw what is there. */
  history = $state.raw<Stats[]>([])
  peripherals = $state.raw<Peripherals | null>(null)
  pointer = $state.raw<{ x: number; y: number; down: boolean } | null>(null)
  buttons = $state.raw<Buttons | null>(null)
  /** Set by a paused desktop: clocks and karaoke stop with the picture. */
  held = $state(false)
}
export const feed = new Feeds()

let started = false
/** Called by every Stage; only the first call does anything. */
export function startFeeds() {
  if (started) return
  started = true
  on<Media>('media', m => { feed.media = m?.active ? m : null })
  on<Lyrics>('lyrics', l => { feed.lyrics = l && (l.synced?.length || l.plain) ? l : null })
  on<WeatherNow>('weather', w => { feed.weather = w })
  on<Stats>('stats', s => { feed.stats = s; feed.history = [...feed.history.slice(1 - HISTORY), s] })
  on<Peripherals>('peripherals', p => { feed.peripherals = p })
  on<Buttons>('buttons', b => { feed.buttons = b })
  call<Buttons | null>('buttons').then(b => { feed.buttons ??= b }).catch(() => {})
  // What the core already knew before this page opened.
  call<{ media: Media | null; lyrics: Lyrics | null; weather: WeatherNow | null }>('feeds').then(f => {
    feed.media ??= f.media?.active ? f.media : null
    feed.lyrics ??= f.lyrics?.synced?.length || f.lyrics?.plain ? f.lyrics : null
    feed.weather ??= f.weather
  }).catch(() => { /* the events will fill it in */ })
}

/** Sound arrives 30 times a second, so it is subscribed only while a widget on screen reads it. */
let sound: Audio | null = null
const listenSound = createSubscriber(update => {
  let last = 0
  const off = on<Audio>('audio', a => { sound = a; last = Date.now(); update() })
  // The core goes quiet when nothing plays; bars must then fall instead of freezing at the last beat.
  const quiet = setInterval(() => { if (sound && Date.now() - last > 600) { sound = null; update() } }, 700)
  return () => { off(); clearInterval(quiet); sound = null }
})
export const audio = (): Audio | null => { listenSound(); return feed.held ? null : sound }

// ── time ──────────────────────────────────────────────────────────────────────────────────────────
function ticker(step: number) {
  return createSubscriber(update => {
    let id = 0
    const plan = () => { id = window.setTimeout(() => { if (!feed.held) update(); plan() }, step - (Date.now() % step) + 4) }
    plan()
    return () => clearTimeout(id)
  })
}
const everyMinute = ticker(60_000)
const everySecond = ticker(1000)

/** Now, renewed on each minute boundary. */
export const minute = () => { everyMinute(); return new Date() }
/** Now, renewed on each second boundary. Costs a repaint a second: only for faces that show seconds. */
export const second = () => { everySecond(); return new Date() }

// ── music position ────────────────────────────────────────────────────────────────────────────────
const rawPosition = (m: Media) => Math.min(m.durationMs || Infinity, m.positionMs + (m.playing ? Date.now() - m.at : 0))
/** Milliseconds into the track, renewed once a second while it plays. */
export function position(): number {
  const m = feed.media
  if (!m) return 0
  if (m.playing) everySecond()
  return Math.max(0, rawPosition(m))
}
export const progress = () => feed.media?.durationMs ? position() / feed.media.durationMs : null

export type Line = { index: number; text: string; words: string[]; word: number; prev: string[]; next: string[] }
const lyricOffset = () => app.snap?.prefs.media.lyricsOffsetMs ?? 0

/** LRC only times whole lines; a word's share of its line is taken from its length. */
function wordStarts(words: string[], from: number, to: number) {
  const span = Math.min(to - from, 420 * words.length + 600) * .94
  const weights = words.map(w => w.length + 1.6)
  const total = weights.reduce((a, b) => a + b, 0) || 1
  let at = from
  return weights.map(w => { const s = at; at += span * w / total; return s })
}

let lyricAt = 0
const lyricTimer = createSubscriber(update => {
  let id = 0
  const plan = () => { id = window.setTimeout(() => { if (!feed.held) update(); plan() }, Math.max(30, Math.min(1000, lyricAt - Date.now()))) }
  plan()
  return () => clearTimeout(id)
})

/** The line being sung, or null when there is no timed lyric. Wakes only at the next word. */
export function line(around = 2): Line | null {
  const m = feed.media, l = feed.lyrics
  if (!m || !l?.synced.length) return null
  if (m.playing) lyricTimer()
  const now = rawPosition(m) - lyricOffset()
  let i = l.synced.findLastIndex(s => s.t <= now)
  const text = i < 0 ? '' : l.synced[i].text
  const words = text.split(/\s+/).filter(Boolean)
  const end = l.synced[i + 1]?.t ?? m.durationMs
  const starts = i < 0 ? [] : wordStarts(words, l.synced[i].t, end)
  const word = starts.findLastIndex(s => s <= now)
  const nextAt = starts[word + 1] ?? end
  lyricAt = Date.now() + (nextAt - now)
  return {
    index: i, text, words, word,
    prev: l.synced.slice(Math.max(0, i - around), Math.max(0, i)).map(s => s.text),
    next: l.synced.slice(i + 1, i + 1 + around).map(s => s.text),
  }
}

// ── lunar ─────────────────────────────────────────────────────────────────────────────────────────
const lunarDays = new SvelteMap<string, Lunar | null>()
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const asked = new Set<string>()
/** Lunar day from the core, null until it answers. */
export function lunar(d: Date): Lunar | null {
  const key = iso(d)
  if (!asked.has(key)) {
    asked.add(key)
    call<Lunar>('lunar', { date: key }).then(l => lunarDays.set(key, l)).catch(() => asked.delete(key))
  }
  return lunarDays.get(key) ?? null
}

// ── Vietnamese wording ────────────────────────────────────────────────────────────────────────────
const DIGIT = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
export function say(n: number): string {
  if (n < 0) return 'âm ' + say(-n)
  if (n < 10) return DIGIT[n]
  if (n < 100) {
    const t = Math.floor(n / 10), u = n % 10
    const head = t === 1 ? 'mười' : DIGIT[t] + ' mươi'
    if (!u) return head
    return `${head} ${u === 1 && t > 1 ? 'mốt' : u === 5 ? 'lăm' : u === 4 && t > 1 ? 'tư' : DIGIT[u]}`
  }
  const h = Math.floor(n / 100), r = n % 100
  return `${DIGIT[h]} trăm${r ? (r < 10 ? ' lẻ ' : ' ') + say(r) : ''}`
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
export const WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
export const MONTHS = ['Một', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười một', 'Mười hai']
export const two = (n: number) => String(n).padStart(2, '0')
/** `hai mươi giờ`, `bốn mươi mốt phút` */
export const sayHour = (d: Date) => `${say(d.getHours())} giờ`
export const sayMinute = (d: Date) => d.getMinutes() ? `${say(d.getMinutes())} phút` : 'đúng'
export const sayDate = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} tháng ${d.getMonth() + 1}`
export const dayPart = (d: Date) => { const h = d.getHours(); return h < 4 ? 'khuya' : h < 11 ? 'sáng' : h < 13 ? 'trưa' : h < 18 ? 'chiều' : h < 22 ? 'tối' : 'đêm' }

const DAY = 86_400_000
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
export const daysBetween = (a: Date, b: Date) => Math.round((midnight(b) - midnight(a)) / DAY)
export const dayOfYear = (d: Date) => daysBetween(new Date(d.getFullYear(), 0, 1), d) + 1
export const daysInYear = (y: number) => daysBetween(new Date(y, 0, 1), new Date(y + 1, 0, 1))
/** `hôm nay`, `ngày mai`, `3 ngày nữa`, `2 ngày trước` */
export function relative(d: Date, now = minute()): string {
  const n = daysBetween(now, d)
  return n === 0 ? 'hôm nay' : n === 1 ? 'ngày mai' : n === 2 ? 'ngày kia' : n === -1 ? 'hôm qua' : n > 0 ? `${n} ngày nữa` : `${-n} ngày trước`
}
export const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${two(s % 60)}` }
export const num = (n: number, digits = 0) => n.toLocaleString('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
const GB = 1024 ** 3
export const gb = (bytes: number) => num(bytes / GB, bytes / GB < 100 ? 1 : 0)
export function rate(bytes: number | null): { value: string; unit: string } {
  if (bytes == null) return { value: '…', unit: '' }
  const k = bytes / 1024
  return k < 1000 ? { value: num(k), unit: 'KB/s' } : { value: num(k / 1024, 1), unit: 'MB/s' }
}
export function sayUptime(s: number | null): string | null {
  if (s == null) return null
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), d = Math.floor(h / 24)
  return d ? `${d} ngày ${h % 24} giờ` : h ? `${h} giờ ${m} phút` : `${m} phút`
}

/** Six Mondays-first weeks trimmed to the ones the month touches. */
export function monthGrid(d: Date): { date: Date; inside: boolean; today: boolean }[][] {
  const y = d.getFullYear(), m = d.getMonth()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7
  const total = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7)
  return Array.from({ length: total }, (_, w) => Array.from({ length: 7 }, (_, i) => {
    const date = new Date(y, m, 1 - lead + w * 7 + i)
    return { date, inside: date.getMonth() === m, today: iso(date) === iso(d) }
  }))
}

// ── sky ───────────────────────────────────────────────────────────────────────────────────────────
/** Where the sun stands for the user's city, from the clock alone (NOAA low-precision formula, good to about half a degree). */
export function sun(d = minute()): { azimuth: number; altitude: number } {
  const { lat, lon } = app.snap?.prefs.weather ?? { lat: 21.0285, lon: 105.8542 }
  const rad = Math.PI / 180, n = d.getTime() / DAY + 2440587.5 - 2451545
  const g = (357.529 + .98560028 * n) * rad, q = 280.459 + .98564736 * n
  const l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, e = 23.439 * rad
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))
  const ha = ((18.697374558 + 24.06570982441908 * n) * 15 + lon) * rad - ra
  const alt = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha))
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat * rad) - Math.sin(lat * rad) * Math.cos(ha))
  return { azimuth: (az / rad + 360) % 360, altitude: alt / rad }
}
/** Sunrise and sunset as minutes after midnight, from the same formula; null inside the polar circles. */
export function daylight(d = minute()): { rise: number; set: number } | null {
  const up = (m: number) => sun(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m)).altitude > -.83
  let rise = -1, set = -1
  for (let m = 3, was = up(0); m < 1440; m += 3) { const is = up(m); if (is && !was) rise = m; if (!is && was) set = m; was = is }
  return rise < 0 || set < 0 ? null : { rise, set }
}
export const heading = (deg: number) => ['bắc', 'đông bắc', 'đông', 'đông nam', 'nam', 'tây nam', 'tây', 'tây bắc'][Math.round(deg / 45) % 8]
/** Minutes after midnight of an ISO local time, or null. */
export const minutesOf = (t: string | null | undefined) => { const m = t?.match(/T(\d\d):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null }
/** 0 new moon, .5 full moon. */
export const phase = (l: Lunar | null) => l ? ((l.day - 1) / 29.53) % 1 : null

/** Wall clock of another zone and how it compares with here. */
export function zone(tz: string, d = minute()): { time: string; h: number; m: number; note: string } | null {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', day: 'numeric', hour12: false }).formatToParts(d)
    const get = (t: string) => +(p.find(x => x.type === t)?.value ?? 0)
    const h = get('hour') % 24, m = get('minute')
    let diff = (h * 60 + m - d.getHours() * 60 - d.getMinutes()) / 60
    if (get('day') !== d.getDate()) diff += diff < 0 ? 24 : -24
    const abs = num(Math.abs(diff), 2)
    return { time: `${two(h)}:${two(m)}`, h, m, note: !diff ? 'cùng giờ' : diff > 0 ? `nhanh hơn ${abs} giờ` : `chậm hơn ${abs} giờ` }
  } catch { return null }
}

/** Unknown stays unknown: every reader gets null and prints this. */
export const unknown = '…'
