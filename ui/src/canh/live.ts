// What the scenes draw, read from the live feeds. A kind with nothing to show says so in `none` instead of inventing numbers.
import type { Widget } from '../lib/gen/Widget'
import { asset } from '../lib/api'
import { audio, feed, line, lunar, minute, mmss, num, position, progress, say, sun, two, WEEKDAYS } from '../lib/data.svelte'
import { facts, figure, habit, NO_LYRICS, NO_MEDIA, NO_WEATHER, sky, todos } from '../faces/kit/facts'

const wet = ['fog', 'drizzle', 'sleet', 'rain', 'snow', 'showers', 'storm']
const glyph = (key: string) => key === 'clear' ? 'sun' : wet.includes(key) ? 'rain' : 'cloud'
const wmoGlyph = (c = 3) => c <= 1 ? 'sun' : c <= 48 ? 'cloud' : 'rain'
const pct = (v: number | null | undefined, name: string) => v == null ? '' : `${name} ${num(v)}%`

/** The clock fields the scenes' templates use, and the few live words written into their art. */
export function clock(now = minute()) {
  const s = feed.stats, w = sky()
  return {
    h: now.getHours(), m: now.getMinutes(), s: 0, H: two(now.getHours()), M: two(now.getMinutes()), D: two(now.getDate()), Mo: two(now.getMonth() + 1), Y: now.getFullYear(),
    thu: WEEKDAYS[now.getDay()], d: now.getDate(), mo: now.getMonth() + 1,
    cpu: (s?.cpu ?? 0) / 100, ram: (s?.ram ?? 0) / 100, pin: (s?.battery?.pct ?? 0) / 100,
    live: { nd: w ? `${w.temp}°` : '', tr: w?.low ?? '', gio: w?.wind ? `gió ${w.wind}` : '', cpu: pct(s?.cpu, 'CPU'), ram: pct(s?.ram, 'RAM'), pin: pct(s?.battery?.pct, 'Pin'), mang: s?.down == null ? '' : 'mạng' },
  }
}

export function data(w: Widget): Record<string, any> {
  const p = w.props, st = feed.stats, m = feed.media
  switch (w.kind) {
    case 'lunar': { const l = lunar(minute()); return l ? { lunar: { d: l.day, m: l.month, y: l.yearName } } : { none: 'Chưa tính được âm lịch' } }
    case 'countdown': {
      const to = new Date((p.target || '2027-02-06') + 'T00:00'), now = minute(), n = Math.round((+to - +new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5)
      return isNaN(n) ? { none: 'Chưa chọn ngày' } : { count: { n: Math.abs(n), past: n < 0, name: String(p.name || 'ngày đã chọn') } }
    }
    case 'worldclock': { const z = facts(w); return z.length ? { zones: z.map(f => [f.label, f.frac ?? 0, f.value]) } : { none: 'Chưa chọn thành phố' } }
    case 'weather': { const s = sky(); return s ? { city: s.city, temp: s.temp, say: say(+s.temp).toLowerCase(), text: s.text, icon: glyph(s.icon), hum: s.humidity || '–', wind: s.wind || '–', feels: s.feels || s.temp } : { none: NO_WEATHER } }
    case 'forecast': {
      const f = facts(w), days = feed.weather?.days ?? []
      return f.length ? { fore: f.map((d, i) => [d.label, Math.round(days[i].max), Math.round(days[i].min), wmoGlyph(d.code)]) } : { none: NO_WEATHER }
    }
    case 'system': return st ? { sys: facts(w).map(f => [f.label, f.frac ?? 0, f.frac == null ? '–' : undefined]) } : { none: 'Đang đọc máy' }
    case 'disks': return st?.disks.length ? { disks: facts(w).slice(0, 4).map(f => [f.label, f.frac ?? 0, `${f.value} ${f.unit}`]) } : { none: 'Đang đọc ổ đĩa' }
    case 'network': {
      if (!st) return { none: 'Đang đọc mạng' }
      const [d, u] = facts(w), h = d.hist.slice(-28).map(v => v / 100)
      return { down: d.value, downU: d.unit, up: u.value, upU: u.unit, hist: h.length > 1 ? h : [0, 0] }
    }
    case 'battery': return st?.battery ? { bat: st.battery.pct / 100, batText: st.battery.charging ? 'đang sạc' : 'đang dùng pin' } : { none: st ? 'Máy cắm điện, không có pin' : 'Đang đọc pin' }
    case 'peripherals': {
      const per = [['mouse', 'Chuột', feed.peripherals?.mouse[0]], ['key', 'Bàn phím', feed.peripherals?.keyboard[0]]].filter(x => x[2])
      return per.length ? { per } : { none: 'Chưa thấy chuột và bàn phím rời' }
    }
    case 'media': case 'vinyl':
      return m ? { song: m.title, artist: m.artist, playing: m.playing, cover: m.cover && asset(m.cover), pos: progress() ?? 0, at: mmss(position()), len: m.durationMs ? mmss(m.durationMs) : '' } : { none: NO_MEDIA }
    case 'lyrics': {
      const l = line(1)
      if (l) return { lyr: [l.prev.at(-1) ?? '', l.text || '…', l.next[0] ?? ''] }
      const plain = feed.lyrics?.plain.split('\n').filter(x => x.trim())
      return plain?.length ? { lyr: ['', plain[0], plain[1] ?? ''] } : { none: m ? NO_LYRICS : NO_MEDIA }
    }
    case 'visualizer': {
      const b = audio()?.bins ?? []
      return { wave: Array.from({ length: 28 }, (_, i) => Math.max(.03, b.length ? b[Math.floor(i * b.length / 28)] : 0)) }
    }
    case 'todo': { const todo = todos(w).slice(0, 8).map(t => [t.text, t.done]); return todo.length ? { todo } : { none: 'Chưa có việc nào' } }
    case 'habit': { const h = habit(w, 28); return { habit: h.name, streak: h.streak, days: h.days.map(d => d.done) } }
    case 'pomodoro': { const f = figure(w); return { pomo: { p: f.frac ?? 0, big: f.big, label: `${f.label}, ${f.note}` } } }
    case 'compass': return { sun: sun().azimuth }
    case 'note': return p.text ? { note: String(p.text).replace(/\n+/g, '. ') } : { none: 'Ghi chú còn trống' }
    case 'text': return { text1: String(p.text || 'Chữ của bạn') }
    case 'quote': return { quote: String(p.text || ''), by: String(p.by || '') }
    case 'status': return { status: String(p.text || 'Đang rảnh') }
    case 'image': return p.src ? { src: asset(p.src), caption: String(p.caption || '') } : { none: 'Chưa chọn ảnh' }
    default: return {}
  }
}
