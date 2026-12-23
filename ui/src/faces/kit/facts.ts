// Data shaped for the building blocks. A family writes a few blocks (rows, a figure, a sentence) and these
// functions feed any kind into them, so every family can show every kind.
import type { Widget } from '../../lib/gen/Widget'
import {
  cap, dayOfYear, daysBetween, daysInYear, feed, gb, heading, iso, minute, num, rate, say, sayUptime, second, sun, two, unknown, WEEKDAYS, WEEKDAYS_SHORT, zone,
} from '../../lib/data.svelte'

export interface Fact { label: string; value: string; unit: string; note: string; frac: number | null; hist: number[]; code?: number; low?: number; high?: number }
const fact = (label: string, value: string, unit = '', frac: number | null = null, note = '', hist: number[] = []): Fact => ({ label, value, unit, frac, note, hist })
const pct = (v: number | null | undefined) => v == null ? unknown : num(v)
const share = (v: number | null | undefined) => v == null ? null : Math.max(0, Math.min(1, v / 100))
const track = (pick: (s: NonNullable<typeof feed.stats>) => number | null) => feed.history.map(pick).filter((v): v is number => v != null)

/** Rows: label, value, optional share 0..1 and optional real history. */
export function facts(w: Widget): Fact[] {
  const s = feed.stats
  switch (w.kind) {
    case 'system': return [
      fact('CPU', pct(s?.cpu), s?.cpu == null ? '' : '%', share(s?.cpu), s?.cpuTemp == null ? '' : `${num(s.cpuTemp)} độ`, track(x => x.cpu)),
      fact('RAM', pct(s?.ram), s?.ram == null ? '' : '%', share(s?.ram), s?.ramUsed != null && s.ramTotal != null ? `${gb(s.ramUsed)} trên ${gb(s.ramTotal)} GB` : '', track(x => x.ram)),
      ...(s && s.gpu == null ? [] : [fact('GPU', pct(s?.gpu), s?.gpu == null ? '' : '%', share(s?.gpu), '', track(x => x.gpu))]),
    ]
    case 'network': {
      const d = rate(s?.down ?? null), u = rate(s?.up ?? null)
      const dh = track(x => x.down), uh = track(x => x.up)
      const top = Math.max(1, ...dh, ...uh)
      return [
        fact('Tải xuống', d.value, d.unit, s?.down == null ? null : s.down / top, '', dh.map(v => v / top * 100)),
        fact('Tải lên', u.value, u.unit, s?.up == null ? null : s.up / top, '', uh.map(v => v / top * 100)),
      ]
    }
    case 'disks': return s?.disks.length ? s.disks.map(d => fact(`Ổ ${d.name}`, gb(d.total - d.used), 'GB trống', d.used / d.total, `${num(d.used / d.total * 100)}% đã dùng`)) : [fact('Ổ đĩa', unknown)]
    case 'battery': return s?.battery
      ? [fact('Pin', num(s.battery.pct), '%', s.battery.pct / 100, s.battery.charging ? 'đang sạc' : 'đang dùng pin')]
      : [fact('Pin', s ? 'Không có pin' : unknown, '', null, s ? 'máy dùng điện trực tiếp' : 'chưa đọc được')]
    case 'peripherals': {
      const p = feed.peripherals
      return [fact('Chuột', p?.mouse[0] ?? (p ? 'không thấy' : unknown)), fact('Bàn phím', p?.keyboard[0] ?? (p ? 'không thấy' : unknown))]
    }
    case 'worldclock': return (w.props.zones ?? []).map((z: { city: string; tz: string }) => { const t = zone(z.tz); return fact(z.city, t?.time ?? unknown, '', t ? (t.h * 60 + t.m) / 1440 : null, t?.note ?? 'không rõ múi giờ') })
    case 'forecast': {
      const now = minute()
      const days = (feed.weather?.days ?? []).slice(0, 5)
      const lo = Math.min(...days.map(d => d.min)), hi = Math.max(...days.map(d => d.max))
      return days.map(d => {
        const day = new Date(d.date + 'T00:00'), n = daysBetween(now, day)
        return { ...fact(n === 0 ? 'Nay' : n === 1 ? 'Mai' : WEEKDAYS_SHORT[day.getDay()], num(d.max), '°', (d.max - lo) / (hi - lo || 1), num(d.min) + '°'), code: d.code, low: (d.min - lo) / (hi - lo || 1), high: (d.max - lo) / (hi - lo || 1) }
      })
    }
    default: return []
  }
}

export interface Figure { big: string; unit: string; label: string; note: string; frac: number | null }
/** One number that matters, what it counts, and how far along it is. */
export function figure(w: Widget): Figure {
  const p = w.props
  switch (w.kind) {
    case 'countdown': {
      const t = new Date((p.target || '2027-01-01') + 'T00:00'), n = daysBetween(minute(), t)
      const when = isNaN(+t) ? '' : `${WEEKDAYS[t.getDay()].toLowerCase()}, ${t.getDate()}.${t.getMonth() + 1}.${t.getFullYear()}`
      if (isNaN(+t)) return { big: unknown, unit: '', label: 'Chưa chọn ngày', note: '', frac: null }
      return n === 0 ? { big: '0', unit: 'ngày', label: `Hôm nay là ${p.name}`, note: when, frac: 1 }
        : { big: String(Math.abs(n)), unit: 'ngày', label: n > 0 ? `nữa đến ${p.name}` : `đã qua ${p.name}`, note: when, frac: Math.max(0, Math.min(1, 1 - n / 100)) }
    }
    case 'year': {
      const d = minute(), n = dayOfYear(d), all = daysInYear(d.getFullYear())
      return { big: num(Math.floor(n / all * 100)), unit: '%', label: `năm ${d.getFullYear()} đã qua`, note: n === all ? 'hôm nay là ngày cuối' : `còn ${all - n} ngày`, frac: n / all }
    }
    case 'battery': {
      const f = facts(w)[0]
      return { big: f.frac == null ? unknown : f.value, unit: f.unit, label: f.frac == null ? f.value : 'pin', note: f.note, frac: f.frac }
    }
    case 'compass': {
      const s = sun(), up = s.altitude > 0
      return { big: num(Math.round(s.azimuth)), unit: '°', label: `mặt trời ở hướng ${heading(s.azimuth)}`, note: up ? `cao ${num(Math.round(s.altitude))} độ` : `đã lặn, dưới chân trời ${num(Math.round(-s.altitude))} độ`, frac: s.azimuth / 360 }
    }
    case 'pomodoro': {
      const total = (p.resting ? p.rest : p.work) * 60_000
      const left = p.start ? Math.max(0, (p.left || total) - (+second() - p.start)) : p.left || total
      const s = Math.ceil(left / 1000)
      return { big: `${two(Math.floor(s / 60))}:${two(s % 60)}`, unit: '', label: !left ? (p.resting ? 'Hết giờ nghỉ' : 'Xong một vòng') : p.resting ? 'Nghỉ một chút' : p.start ? 'Đang tập trung' : 'Sẵn sàng', note: `vòng ${p.round || 1}`, frac: 1 - left / total }
    }
    default: return { big: unknown, unit: '', label: '', note: '', frac: null }
  }
}

/** Start, pause, or move on to the next phase. */
export function pomodoroStep(p: Record<string, any>): Record<string, any> {
  const total = (p.resting ? p.rest : p.work) * 60_000
  const left = p.start ? (p.left || total) - (Date.now() - p.start) : p.left || total
  if (left <= 0) return p.resting ? { resting: false, start: 0, left: 0, round: (p.round || 1) + 1 } : { resting: true, start: Date.now(), left: 0 }
  return p.start ? { start: 0, left } : { start: Date.now(), left }
}

/** Habit: the last `n` days, today last, and how many in a row up to today (or yesterday). */
export function habit(w: Widget, n = 7) {
  const now = minute(), set = new Set<string>(w.props.days ?? [])
  const day = (back: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
  const days = Array.from({ length: n }, (_, i) => { const d = day(n - 1 - i); return { key: iso(d), label: WEEKDAYS_SHORT[d.getDay()], done: set.has(iso(d)), today: i === n - 1 } })
  let streak = 0
  for (let i = set.has(iso(now)) ? 0 : 1; set.has(iso(day(i))); i++) streak++
  return { name: String(w.props.name || 'Thói quen'), days, streak }
}
export const toggleDay = (w: Widget, key: string) => ({ days: (w.props.days ?? []).includes(key) ? w.props.days.filter((d: string) => d !== key) : [...(w.props.days ?? []), key].sort().slice(-400) })

export const todos = (w: Widget): { text: string; done: boolean }[] => w.props.items ?? []

/** Uptime sentence for status badges. */
export const uptime = () => { const u = sayUptime(feed.stats?.uptime ?? null); return u ? `máy bật được ${u}` : 'chưa rõ máy bật bao lâu' }

/** `Hà Nội 19 độ, mây rải rác` parts, or the reason there are none. */
export function sky() {
  const w = feed.weather
  if (!w || w.temp == null) return null
  const d = w.days[0]
  return { city: w.city, temp: num(Math.round(w.temp)), text: w.text, low: w.text.toLowerCase(), icon: w.icon, feels: w.feels == null ? '' : num(Math.round(w.feels)), wind: w.wind == null ? '' : num(Math.round(w.wind)), humidity: w.humidity == null ? '' : num(w.humidity), min: d ? num(Math.round(d.min)) : '', max: d ? num(Math.round(d.max)) : '', stale: !!w.stale, sunrise: w.sunrise?.slice(11, 16) ?? '', sunset: w.sunset?.slice(11, 16) ?? '' }
}
export const NO_WEATHER = 'Chưa có tin thời tiết'
export const NO_MEDIA = 'Chưa phát bài nào'
export const NO_LYRICS = 'Bài này chưa có lời'
/** WMO code to an icon key, the same grouping as the core. */
export const wmo = (c: number | undefined) => c == null ? 'unknown' : c <= 1 ? 'clear' : c === 2 ? 'partly' : c === 3 ? 'cloudy' : c < 50 ? 'fog' : c < 56 ? 'drizzle' : [56, 57, 66, 67].includes(c) ? 'sleet' : c < 70 ? 'rain' : c < 80 ? 'snow' : c < 85 ? 'showers' : c < 90 ? 'snow' : 'storm'
export { cap, say }
