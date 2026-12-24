// A small stand-in for the core so the scene can be drawn and tested alone. Never part of the production build:
// only src/scene/dev/vite.config.mjs loads it.
import { createReadStream, readFileSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

const root = new URL('../../../../data/', import.meta.url).pathname
const cat = JSON.parse(readFileSync(join(root, 'wallpapers/catalog.json'), 'utf8'))
const loops = JSON.parse(readFileSync(join(root, 'loops/catalog.json'), 'utf8'))
const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.mp4': 'video/mp4', '.json': 'application/json', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }

function item(id) {
  const key = id.replace(/^(img|loop):/, '')
  if (id.startsWith('live:')) return { id, kind: 'live', style: '', name: id.slice(5), thumb: '', src: `/data/live/${id.slice(5)}/index.html`, palette: [], credit: '', source: '', w: 1920, h: 1080 }
  if (id.startsWith('web:')) return { id, kind: 'image', style: '', name: id, thumb: `/test-web/${id.slice(4)}`, src: `/test-web/${id.slice(4)}`, palette: [], credit: '', source: '', w: 1920, h: 1080 }
  const img = cat.items.find(i => i.id === key)
  if (img) return { id, kind: 'image', style: img.style, name: img.name, thumb: '/data/wallpapers/' + img.thumbFile, src: '/data/wallpapers/' + img.file, palette: img.palette, credit: '', source: img.sourceUrl, w: img.width, h: img.height }
  const v = loops.items.find(i => i.id === key)
  if (v) return { id, kind: 'video', style: v.style, name: v.name, thumb: '/data/wallpapers/' + v.thumbFile, src: '/data/loops/' + v.file, palette: v.palette, credit: '', source: '', w: 1920, h: 1080 }
}

// Hồ Ngọc Đức's algorithm, as in crates/core/src/lunar.rs.
const { floor: F, sin: S, PI } = Math
const jdn = (d, m, y) => { const a = F((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + F((153 * M + 2) / 5) + 365 * Y + F(Y / 4) - F(Y / 100) + F(Y / 400) - 32045 }
const newMoon = k => { const T = k / 1236.85, T2 = T * T, T3 = T2 * T, r = PI / 180
  let j = 2415020.75933 + 29.53058868 * k + .0001178 * T2 - .000000155 * T3 + .00033 * S((166.56 + 132.87 * T - .009173 * T2) * r)
  const M = 359.2242 + 29.10535608 * k - .0000333 * T2 - .00000347 * T3, P = 306.0253 + 385.81691806 * k + .0107306 * T2 + .00001236 * T3, f = 21.2964 + 390.67050646 * k - .0016528 * T2 - .00000239 * T3
  let C = (.1734 - .000393 * T) * S(M * r) + .0021 * S(2 * r * M) - .4068 * S(P * r) + .0161 * S(r * 2 * P) - .0004 * S(r * 3 * P) + .0104 * S(r * 2 * f) - .0051 * S(r * (M + P)) - .0074 * S(r * (M - P)) + .0004 * S(r * (2 * f + M)) - .0004 * S(r * (2 * f - M)) - .0006 * S(r * (2 * f + P)) + .001 * S(r * (2 * f - P)) + .0005 * S(r * (2 * P + M))
  const dt = T < -11 ? 0 : -.000278 + .000265 * T + .000262 * T2
  return F(j + C - dt + .5 + 7 / 24) }
const sunLong = n => { const T = (n - 2451545.5 - 7 / 24) / 36525, T2 = T * T, r = PI / 180, M = 357.5291 + 35999.0503 * T - .0001559 * T2 - .00000048 * T * T2, L0 = 280.46645 + 36000.76983 * T + .0003032 * T2
  let L = (L0 + (1.9146 - .004817 * T - .000014 * T2) * S(r * M) + (.019993 - .000101 * T) * S(r * 2 * M) + .00029 * S(r * 3 * M)) * r; L -= PI * 2 * F(L / (PI * 2)); return F(L / PI * 6) }
const m11 = y => { const k = F((jdn(31, 12, y) - 2415021) / 29.530588853); const n = newMoon(k); return sunLong(n) >= 9 ? newMoon(k - 1) : n }
function lunar(date) {
  const [y, m, d] = date.split('-').map(Number), day = jdn(d, m, y), k = F((day - 2415021.076998695) / 29.530588853)
  let st = newMoon(k + 1); if (st > day) st = newMoon(k)
  let a = m11(y), b = a, Y; if (a >= st) { Y = y; a = m11(y - 1) } else { Y = y + 1; b = m11(y + 1) }
  const diff = F((st - a) / 29); let mo = diff + 11, leap = false
  if (b - a > 365) { const k0 = F((a - 2415021.076998695) / 29.530588853 + .5); let l = 0, i = 1, arc = sunLong(newMoon(k0 + i)); do { l = arc; i++; arc = sunLong(newMoon(k0 + i)) } while (arc !== l && i < 14); if (diff >= i - 1) { mo = diff + 10; leap = diff === i - 1 } }
  if (mo > 12) mo -= 12; if (mo >= 11 && diff < 4) Y--
  const can = 'Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý'.split(' '), chi = 'Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi'.split(' ')
  const MO = ['Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười một', 'Chạp'], n = day - st + 1
  return { day: n, month: mo, year: Y, leap, dayName: `${can[(day + 9) % 10]} ${chi[(day + 1) % 12]}`, monthName: `${can[(Y * 12 + mo + 3) % 10]} ${chi[(mo + 1) % 12]}`, yearName: `${can[(Y + 6) % 10]} ${chi[(Y + 8) % 12]}`, holidays: [], text: `${n <= 10 ? 'mùng ' : 'ngày '}${n} tháng ${MO[mo - 1]}${leap ? ' nhuận' : ''}` }
}

const prefs = { hotkey: '', editHotkey: '', autostart: false, hud: {}, pause: {}, playlist: {}, weather: { city: 'Hà Nội', lat: 21.0285, lon: 105.8542, fahrenheit: false }, media: { lyrics: true, lyricsOffsetMs: 0, prefer: 'spotify' }, glass: {}, keepPalette: false, favourites: [], welcomed: true }
const look = {
  wallpaper: { item: 'img:style-anime-10', fit: 'fill', filter: { blur: 0, brightness: 1, contrast: 1, saturation: 1, vignette: 0, tint: '#000000', tintAmount: 0 }, weather: '', weatherAmount: .5, parallax: 0, params: {}, perMonitor: {} },
  widgets: { enabled: true, textScale: 1, layers: [] }, taskbar: {}, chibi: {}, trail: {}, glass: {}, palette: { mode: 'fixed', dark: true, ground: '#17191d', ink: '#f1f2f4', muted: '#a7acb5', accent: '#8fb7ff', accent2: '#f0b7c6' },
}
const snap = { rev: 1, look, prefs, theme: '', canUndo: false, canRedo: false }

// Demo feeds. The words of the song are our own.
const FAKE = process.env.MM_NOW ? Date.parse(process.env.MM_NOW) : 0 // photographs run on a fixed clock
const D = FAKE || Date.now()
const LYRIC = ['Đèn đường ngủ gật trên vai phố', 'mưa gõ từng nhịp xuống mui xe', 'mình đi qua con đèo năm cũ', 'nghe đêm kể chuyện rất khẽ', 'đừng vội về nhé, trời còn dài', 'để gió mang hết những điều chưa nói', 'sáng mai mặt trời sẽ gọi', 'mình lại là những đứa trẻ thôi']
const media = { active: true, app: 'Spotify', title: 'Mưa đêm trên đèo', artist: 'Trạm Cuối', album: 'Những chuyến đi không hẹn', cover: '/data/wallpapers/thumbs/japanese-lofi/style-japanese-lofi-13.jpg', artistImage: null, durationMs: 245000, positionMs: 84000, at: D, playing: true }
const wave = i => Math.max(4, Math.min(96, 26 + 14 * S(i / 4) + 9 * S(i / 1.7) + (i % 13 === 0 ? 30 : 0)))
const stat = i => ({ cpu: wave(i), ram: 52 + 3 * S(i / 9), ramUsed: 8.4 * 1024 ** 3, ramTotal: 16 * 1024 ** 3, gpu: Math.max(2, 18 + 16 * S(i / 6 + 1)), down: 1.6e6 + 1.5e6 * S(i / 3), up: 2.4e5 + 2e5 * S(i / 5), disks: [{ name: 'C:', used: 171e9, total: 240e9 }, { name: 'D:', used: 612e9, total: 1000e9 }], battery: { pct: 76, charging: false }, uptime: 11520 + i * 2, cpuTemp: null })
const day = (n, min, max, code) => { const d = new Date(D + n * 864e5); return { date: d.toISOString().slice(0, 10), min, max, code } }
const weather = { city: 'Hà Nội', temp: 19.2, feels: 18, code: 2, text: 'Mây rải rác', icon: 'partly-night', wind: 9, humidity: 71, sunrise: new Date(D).toISOString().slice(0, 10) + 'T06:31', sunset: new Date(D).toISOString().slice(0, 10) + 'T17:21', days: [day(0, 15, 22, 2), day(1, 16, 23, 3), day(2, 14, 19, 61), day(3, 12, 17, 63), day(4, 13, 21, 0), day(5, 14, 22, 1), day(6, 15, 23, 2)], hours: Array.from({ length: 24 }, (_, h) => ({ h, temp: 18 + 4 * S((h - 8) / 4), code: 2 })), stale: false }
const band = (i, t) => Math.max(0, Math.min(1, (.95 - i / 60) * (.45 + .4 * S(t * 5 + i * .7) * S(t * 1.3 + i * .21) + .22 * S(t * 11 + i * 1.9))))

const log = []
const progs = [{ id: 'spotify.exe', name: 'Spotify', volume: 80, muted: false, playing: true }, { id: 'discord.exe', name: 'Discord', volume: 45, muted: true, playing: false }, { id: 'chrome.exe', name: 'Chrome', volume: 100, muted: false, playing: false }]
const lamp = { id: 'd1', name: 'Độ sáng màn hình', value: 70 }
const panel = { volume: 62, muted: false, outputs: [{ id: 'a', name: 'Loa (Realtek Audio)', on: true }, { id: 'b', name: 'Tai nghe USB', on: false }], mic: 80, micMuted: true, inputs: [{ id: 'm', name: 'Micro (USB)', on: true }], displays: [{ id: 'd1', name: 'DELL P2419H', on: true, primary: true, hdr: null, sources: [{ id: '15', name: 'DisplayPort 1', on: true }, { id: '17', name: 'HDMI 1', on: false }] }, { id: 'd2', name: 'LG 27GP850', on: false, primary: false, hdr: false, sources: [] }] }

export default function mock() {
  const clients = new Set()
  const send = (event, payload, to = clients) => { const m = `data: ${JSON.stringify({ event, payload })}\n\n`; for (const c of to) c.write(m) }
  const commands = {
    state: () => snap,
    patches: ({ items }) => { for (const { ptr, value } of items) { const keys = ptr.split('/').slice(1), last = keys.pop(); keys.reduce((o, k) => o[k], snap)[last] = value } snap.rev++; send('state', snap); return snap },
    patch: a => commands.patches({ items: [a] }),
    item: ({ id }) => item(id) ?? (() => { throw 'Không thấy hình này trong kho.' })(),
    feeds: () => ({ media: null, lyrics: null, weather: null }),
    lunar: ({ date }) => lunar(date),
    controls: () => panel,
    controls_set: ({ control: { kind, target }, value }) => { if (kind === 'volume') panel.volume = value; if (kind === 'mute') panel.muted = !!value; if (kind === 'audio') panel.outputs.forEach(o => { o.on = o.id === target }); log.push(kind); return panel },
    dock_apps: () => ['Google Chrome', 'Discord', 'Spotify', 'Steam', 'Obsidian'].map(name => ({ name, target: `C:\\${name}` })),
    mixer: a => { const p = progs.find(x => x.id === a.id); if (p) { if (a.volume != null) p.volume = a.volume; if (a.mute != null) p.muted = a.mute } return progs },
    lights: a => { if (a.id) lamp.value = a.value; return [lamp] }, media_seek: a => { log.push(a); return null },
    dock_do: a => { log.push(a); return null }, media_key: a => { log.push(a); return null }, log: () => log, pointer: a => { send('pointer', a); return null },
    edit: a => { send('edit', a); return null },
  }
  return {
    name: 'mm-mock-core', apply: 'serve',
    configureServer(server) {
      let i = 60
      const timers = [setInterval(() => send('stats', stat(++i)), 2000), setInterval(() => { const t = Date.now() / 1000, bins = Array.from({ length: 48 }, (_, n) => band(n, t)); send('audio', { bins, level: .5, bass: bins[1] }) }, 33)]
      server.httpServer?.on('close', () => timers.forEach(clearInterval))
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, 'http://x')
        if (url.pathname === '/call') {
          let body = ''
          req.on('data', c => body += c).on('end', () => {
            res.setHeader('content-type', 'application/json')
            try { const { cmd, args } = JSON.parse(body); if (!commands[cmd]) throw `Lõi giả không có lệnh ${cmd}.`; res.end(JSON.stringify(commands[cmd](args))) }
            catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: String(e) })) }
          })
        } else if (url.pathname === '/events') {
          res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
          clients.add(res); req.on('close', () => clients.delete(res))
          const me = [res]
          send('media', { ...media, at: FAKE || Date.now() }, me); send('lyrics', { synced: LYRIC.map((text, n) => ({ t: 62000 + n * 6500, text })), plain: '' }, me); send('weather', weather, me)
          for (let n = 0; n <= 60; n++) send('stats', stat(n), me)
          send('peripherals', { mouse: ['ATK X1 SE Nearlink'], keyboard: ['USB Keyboard'] }, me)
        } else if (url.pathname.startsWith('/data/') && !url.pathname.includes('..')) {
          const file = join(root, decodeURIComponent(url.pathname.slice(6)))
          try { const { size } = statSync(file); const r = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? ''); const a = r ? +r[1] : 0, b = r?.[2] ? +r[2] : size - 1
            res.writeHead(r ? 206 : 200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': b - a + 1, 'accept-ranges': 'bytes', ...(r && { 'content-range': `bytes ${a}-${b}/${size}` }) }); createReadStream(file, { start: a, end: b }).pipe(res)
          } catch { res.statusCode = 404; res.end() }
        } else next()
      })
    },
  }
}
