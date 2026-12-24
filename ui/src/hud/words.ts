import type { Look } from '../lib/gen/Look'
import type { Taskbar } from '../lib/gen/Taskbar'
import type { Widget } from '../lib/gen/Widget'
import type { Wallpaper } from '../lib/gen/Wallpaper'
import type { Playlist } from '../lib/gen/Playlist'
import type { PauseRules } from '../lib/gen/PauseRules'
import { familyName } from './families'
import { kindName } from './kinds.svelte'
import { EFFECTS } from '../scene/effects.svelte'
import { auraName } from './auras.svelte'
import { artName, ornaments, trails } from './art'

export const effects = EFFECTS

// Every closed row says its value in words. No codes, no separators, only phrases.

export const num = (v: number, digits = 0) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits })
export const pct = (v: number) => `${Math.round(v * 100)}%`
/** Starts lower case inside a sentence but keeps names such as JDM. */
export const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const edges = { bottom: 'Dưới', top: 'Trên', left: 'Trái', right: 'Phải' } as const
export const aligns = { left: 'Đầu', center: 'Giữa', right: 'Cuối', custom: 'Tự do' } as const
export const shapes = {
  full: 'Tràn cạnh', rounded: 'Bo góc', floating: 'Dock nổi', islands: 'Đảo tách', 'triple-pill': 'Ba viên', 'attached-top': 'Dính mép', bevel: 'Vát góc',
} as const
export const materials = { clear: 'Trong suốt', glass: 'Kính mờ', acrylic: 'Acrylic', tint: 'Màu phẳng', image: 'Hình', anim: 'Hình động', eyes: 'Đôi mắt' } as const
export const fits = { fill: 'Lấp đầy', contain: 'Vừa khung', stretch: 'Kéo giãn', center: 'Giữa', span: 'Trải nhiều màn' } as const
export const rims = {
  none: 'Không viền', hairline: 'Sợi mảnh', double: 'Hai sợi', glow: 'Phát sáng', gradient: 'Chuyển màu', brush: 'Nét cọ', notched: 'Đứt khúc', filigree: 'Hoa văn góc',
} as const
export const marks = { system: 'Như Windows', underline: 'Gạch ngắn', dot: 'Chấm', bar: 'Thanh', glow: 'Đốm sáng' } as const
export const hides = {
  start: 'Nút Start', search: 'Tìm kiếm', taskView: 'Task View', weather: 'Thời tiết và tin tức', tray: 'Khay hệ thống', clock: 'Đồng hồ', actionCenter: 'Trung tâm thông báo', showDesktop: 'Nút hiện desktop',
} as const
export const anchors = {
  'top-left': 'góc trên trái', top: 'giữa cạnh trên', 'top-right': 'góc trên phải', left: 'giữa cạnh trái', center: 'chính giữa', right: 'giữa cạnh phải',
  'bottom-left': 'góc dưới trái', bottom: 'giữa cạnh dưới', 'bottom-right': 'góc dưới phải',
} as const
export const overlays: Record<string, string> = {
  '': 'Không', petals: 'Cánh hoa', rain: 'Mưa', snow: 'Tuyết', embers: 'Tàn lửa', bubbles: 'Bong bóng', dust: 'Bụi sáng', stars: 'Sao', fireflies: 'Đom đóm',
}
export const styles: Record<string, string> = {
  anime: 'Anime', 'cars-jdm': 'Xe và JDM', cyberpunk: 'Cyberpunk', gothic: 'Gothic', dark: 'Tối và trầm', fantasy: 'Fantasy', 'japanese-lofi': 'Nhật Bản, lofi',
  'space-cosmic': 'Vũ trụ', 'nature-landscape': 'Thiên nhiên', 'minimal-abstract': 'Tối giản', own: 'Hình của bạn',
}
export const styleName = (s: string) => styles[s] ?? (s ? cap(s.replaceAll('-', ' ')) : 'Khác')
export const kinds: Record<string, string> = { image: 'Ảnh tĩnh', gif: 'Ảnh động', video: 'Video lặp', live: 'Hình sống', scene: 'Cảnh có hiệu ứng' }
export const pauses = { keep: 'giữ nguyên', freeze: 'đứng hình' } as const

export const barPlace = (t: Taskbar) =>
  `${t.edgeOwn ? edges[t.edge] : 'Giữ cạnh cũ'}, ${t.align === 'custom' ? 'đặt tự do' : { left: 'dồn về đầu', center: 'canh giữa', right: 'dồn về cuối' }[t.align]}${t.offset ? `, lệch ${num(t.offset)} px` : ''}`
export const barShape = (t: Taskbar) =>
  `${shapes[t.shape]}${t.shape === 'full' ? '' : `, bo ${num(t.radius)} px`}${t.gap && !['full', 'rounded', 'attached-top'].includes(t.shape) ? `, cách mép ${num(t.gap)} px` : ''}`
export const barStuff = (t: Taskbar) => {
  const m = t.material, name = m.art ? artName(m.art) : ''
  if (m.kind === 'clear') return 'Trong suốt hẳn'
  return `${materials[m.kind]}${['image', 'anim', 'eyes'].includes(m.kind) && name ? ` “${name}”` : ''}, đậm ${pct(m.opacity)}`
}
export const barRim = (t: Taskbar) => t.rim.style === 'none' ? 'Không viền' : `${rims[t.rim.style]}, dày ${num(t.rim.width, 1)} px`
export const barOrnament = (t: Taskbar) => t.ornament.kind ? ornaments[t.ornament.kind] ?? t.ornament.kind : 'Để trơn'
export const barHidden = (t: Taskbar) => {
  const off = Object.entries(t.hide).filter(([, v]) => v).map(([k]) => hides[k as keyof typeof hides])
  return off.length === 0 ? 'Hiện đủ' : off.length <= 2 ? `Ẩn ${off.map(s => s.toLowerCase()).join(', ')}` : `Ẩn ${off.length} thành phần`
}
export const barLine = (t: Taskbar) => t.enabled && t.draw ? 'Vẽ liền vào hình nền' : t.enabled ? `${shapes[t.shape]}, ${materials[t.material.kind].toLowerCase()}` : 'Để nguyên như Windows'

export const castLine = (c: Look['chibi']) => c.enabled && c.cast.length ? `${c.cast.length} bạn đang chạy` : 'Không có'
export const trailLine = (t: Look['trail']) => t.kind ? `${trails[t.kind] ?? t.kind}, ${t.scope === 'desktop' ? 'chỉ trên desktop' : 'ở mọi nơi'}` : 'Không có'
export const glassLine = (g: Look['glass']) => g.enabled ? `${pct(g.focus)} khi dùng, ${pct(g.idle)} khi bỏ đó` : 'Đang tắt'

export const auraShapes = { glow: 'Quầng sáng', line: 'Nét mảnh', flame: 'Lửa', wave: 'Sóng', bolt: 'Tia sét', ribbon: 'Dải lụa', brush: 'Nét cọ', dots: 'Chấm sáng', scan: 'Vạch quét', smoke: 'Khói', frost: 'Băng giá', drip: 'Chảy giọt', pixel: 'Ô vuông', bars: 'Cột nhạc', petals: 'Cánh hoa', thorn: 'Gai' } as const
export const auraFlows = { still: 'Đứng yên', breathe: 'Thở', run: 'Chạy quanh', chase: 'Vệt đuổi', shimmer: 'Lấp lánh', swap: 'Đổi màu', pulse: 'Nhịp đập', sound: 'Theo nhạc' } as const
export const auraSides = { all: 'Bốn cạnh', ends: 'Trên và dưới', sides: 'Trái và phải', corners: 'Bốn góc', bottom: 'Dưới', top: 'Trên', arch: 'Trừ cạnh dưới' } as const
export const auraLine = (a: Look['aura']) => a.enabled ? `${auraName(a.preset) || auraShapes[a.shape]}, ${a.scope === 'desktop' ? 'khi thấy desktop' : 'luôn hiện'}` : 'Không'
export const startLayouts = { list: 'Danh sách', grid: 'Lưới', split: 'Chia đôi', search: 'Ô tìm lớn', poster: 'Tấm hình' } as const
export const startLine = (s: Look['start']) => s.enabled ? `${startLayouts[s.layout]}, ${s.matchBar ? 'cùng kiểu taskbar' : 'kiểu riêng'}` : 'Của Windows'

export function widgetLine(w: Look['widgets']) {
  if (!w.enabled || !w.layers.length) return 'Đang tắt'
  const faces = [...new Set(w.layers.map(l => l.face))]
  return `${w.layers.length} món, kiểu ${faces.length === 1 ? familyName(faces[0]) : 'pha trộn'}`
}
export const layerName = (w: Widget) => w.props.text && ['text', 'note', 'quote'].includes(w.kind) ? `${kindName(w.kind)}: ${String(w.props.text).split('\n')[0].slice(0, 26)}` : kindName(w.kind)
export const layerPlace = (w: Widget) => `${cap(anchors[w.anchor])}, cách ${num(w.x)} và ${num(w.y)}`

export function toneLine(w: Wallpaper) {
  const f = w.filter, out: string[] = []
  if (f.contrast !== 1) out.push(`tương phản ${pct(f.contrast)}`)
  if (f.saturation !== 1) out.push(f.saturation === 0 ? 'đen trắng' : `màu ${pct(f.saturation)}`)
  if (f.vignette) out.push(`tối góc ${pct(f.vignette)}`)
  if (f.tintAmount) out.push(`phủ màu ${pct(f.tintAmount)}`)
  return out.length ? cap(out.slice(0, 2).join(', ')) : 'Nguyên bản'
}
export const overlayLine = (w: Wallpaper) => w.weather ? `${overlays[w.weather] ?? w.weather}, ${w.weatherAmount < 0.35 ? 'thưa' : w.weatherAmount > 0.7 ? 'dày' : 'vừa'}` : 'Không'
export const playLine = (p: Playlist) => p.mode === 'off' ? 'Giữ một hình' : p.mode === 'daypart' ? 'Theo giờ trong ngày' : p.items.length ? `${p.items.length} hình, đổi mỗi ${minutes(p.minutes)}` : 'Danh sách còn trống'
export const minutes = (m: number) => m >= 60 && m % 60 === 0 ? `${m / 60} giờ` : `${m} phút`
export function pauseLine(p: PauseRules) {
  const all = [['game', 'chơi game'], ['fullscreen', 'xem toàn màn hình'], ['battery', 'dùng pin'], ['locked', 'khoá máy']] as const
  const still = all.filter(([k]) => p[k] === 'freeze'), runs = all.filter(([k]) => p[k] === 'keep')
  return !still.length ? 'Luôn chạy' : !runs.length ? 'Mỗi khi bận' : still.length <= 2 ? `Khi ${still.map(x => x[1]).join(', ')}` : `Khi bận, trừ lúc ${runs[0][1]}`
}
