import { call } from '../lib/api'
import type { IconName } from './parts/icons'

export type Field = { key: string; label: string; type: 'text' | 'long' | 'date' | 'image' | 'zones' | 'number' | 'todos' | 'days' | 'dock' | 'parts' }
/** How the HUD files each kind; names, first contents and fields come from the core's `widget_kinds`. */
const shelf: Record<string, [string, IconName]> = {
  clock: ['Thời gian', 'clock'], worldclock: ['Thời gian', 'globe'], date: ['Thời gian', 'calendar-blank'], month: ['Thời gian', 'squares-four'], lunar: ['Thời gian', 'moon'], countdown: ['Thời gian', 'hourglass-medium'], year: ['Thời gian', 'chart-line-up'],
  media: ['Âm nhạc', 'music-notes'], vinyl: ['Âm nhạc', 'vinyl-record'], lyrics: ['Âm nhạc', 'microphone-stage'], visualizer: ['Âm nhạc', 'waveform'], coverflow: ['Âm nhạc', 'cards'],
  weather: ['Thời tiết', 'cloud-sun'], forecast: ['Thời tiết', 'sun-horizon'],
  system: ['Máy', 'cpu'], network: ['Máy', 'wifi-high'], disks: ['Máy', 'hard-drives'], battery: ['Máy', 'battery-high'], peripherals: ['Máy', 'mouse'], dock: ['Máy', 'squares-four'], controls: ['Máy', 'sliders-horizontal'],
  text: ['Của bạn', 'text-t'], image: ['Của bạn', 'image'], note: ['Của bạn', 'note'], todo: ['Của bạn', 'list-checks'], habit: ['Của bạn', 'fire'], pomodoro: ['Của bạn', 'timer'], quote: ['Của bạn', 'quotes'],
  compass: ['Trang trí', 'compass'], status: ['Trang trí', 'identification-badge'],
}
export type Kind = { id: string; name: string; props: Record<string, any>; fields: Field[]; group: string; icon: IconName }
const all = $state<{ list: Kind[] }>({ list: [] })
export const kindList = () => all.list
export async function loadKinds() {
  const r = await call<{ kind: string; name: string; props: Record<string, { type: Field['type']; label: string; default: any }> }[]>('widget_kinds')
  all.list = r.map(k => ({
    id: k.kind, name: k.name, group: shelf[k.kind]?.[0] ?? 'Khác', icon: shelf[k.kind]?.[1] ?? 'squares-four',
    props: Object.fromEntries(Object.entries(k.props).map(([key, p]) => [key, p.default])), fields: Object.entries(k.props).map(([key, p]) => ({ key, label: p.label, type: p.type })),
  }))
}
export const kindOf = (id: string) => all.list.find(k => k.id === id)
export const kindName = (id: string) => kindOf(id)?.name ?? id
/** Kinds whose content row holds settings that live outside the widget. */
export const shared = ['weather', 'forecast', 'media', 'vinyl', 'lyrics', 'coverflow']

export const cities: { name: string; tz: string }[] = [
  ['Hà Nội', 'Asia/Ho_Chi_Minh'], ['Tokyo', 'Asia/Tokyo'], ['Seoul', 'Asia/Seoul'], ['Bắc Kinh', 'Asia/Shanghai'], ['Hồng Kông', 'Asia/Hong_Kong'], ['Đài Bắc', 'Asia/Taipei'], ['Singapore', 'Asia/Singapore'], ['Bangkok', 'Asia/Bangkok'], ['Dubai', 'Asia/Dubai'],
  ['Sydney', 'Australia/Sydney'], ['Moscow', 'Europe/Moscow'], ['Paris', 'Europe/Paris'], ['Berlin', 'Europe/Berlin'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['Chicago', 'America/Chicago'], ['Los Angeles', 'America/Los_Angeles'],
].map(([name, tz]) => ({ name, tz }))
