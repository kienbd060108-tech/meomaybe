import type { Taskbar } from '../lib/gen/Taskbar'
import type { Hide } from '../lib/gen/Hide'
import { LOOK } from './defaults'
import { store } from './core.svelte'

type Part<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] }
export type Bar = { id: string; name: string; note: string; bar: Part<Taskbar> }

const tidy: Partial<Hide> = { search: true, taskView: true, weather: true, showDesktop: true }

// 24 bars, each a different silhouette and material, not one bar in 24 colours.
const made: Bar[] = [
  { id: 'none', name: 'Vô hình', note: 'Chỉ còn icon trên hình nền', bar: { shape: 'full', height: 40, hug: false, gap: 0, radius: 0, material: { kind: 'clear', opacity: 0 }, rim: { style: 'none' }, indicator: { style: 'dot' }, hide: tidy } },
  { id: 'glass-dock', name: 'Dock kính', note: 'Dock nổi giữa màn, mép trên bắt sáng', bar: { shape: 'floating', height: 52, radius: 18, gap: 10, material: { kind: 'glass', color: '#14171c', opacity: 0.42 }, rim: { style: 'hairline', opacity: 0.42 }, indicator: { style: 'dot' }, hide: tidy } },
  { id: 'smoke-pill', name: 'Viên khói', note: 'Một viên thuốc tối, tự dài ra', bar: { shape: 'floating', height: 44, radius: 22, gap: 8, material: { kind: 'tint', color: '#0b0c0e', opacity: 0.86 }, rim: { style: 'none' }, indicator: { style: 'underline', color: '#f0f0ee' }, hide: tidy } },
  { id: 'three-pills', name: 'Ba viên', note: 'Start, app và giờ tách ba góc', bar: { shape: 'triple-pill', height: 44, radius: 22, gap: 8, hug: false, centerStart: false, material: { kind: 'glass', color: '#101318', opacity: 0.5 }, rim: { style: 'hairline', opacity: 0.3 }, indicator: { style: 'dot' } } },
  { id: 'paper-tabs', name: 'Thẻ giấy', note: 'Giấy ngà dính mép dưới', bar: { shape: 'attached-top', height: 46, radius: 12, gap: 0, material: { kind: 'tint', color: '#ece7da', opacity: 0.96 }, rim: { style: 'none' }, indicator: { style: 'underline', color: '#b5432c' }, hide: tidy } },
  { id: 'islands-frost', name: 'Đảo sương', note: 'Các cụm kính sáng rời nhau', bar: { shape: 'islands', height: 48, radius: 14, gap: 8, material: { kind: 'acrylic', color: '#e8eef6', opacity: 0.34 }, rim: { style: 'hairline', opacity: 0.6 }, indicator: { style: 'bar', color: '#ffffff' }, hide: tidy } },
  { id: 'gt-r', name: 'Đèn hậu GT-R', note: 'GT-R trong mưa chạy suốt thanh', bar: { shape: 'rounded', height: 48, radius: 10, gap: 0, hug: false, material: { kind: 'anim', art: 'anim:anim-tb-06', opacity: 0.95 }, rim: { style: 'gradient', color: '#ff3b26', color2: '#30343a', width: 1.5, opacity: 0.9 }, ornament: { kind: '', color: '#ff5236' }, indicator: { style: 'bar', color: '#ff4a2e' } } },
  { id: 'touge', name: 'Vệt đèo', note: 'Vát góc, vệt tốc độ hai đầu', bar: { shape: 'bevel', height: 46, radius: 14, gap: 8, material: { kind: 'tint', color: '#121317', opacity: 0.9 }, rim: { style: 'notched', color: '#f2f2ee', width: 1.5, opacity: 0.75 }, ornament: { kind: 'speedline', color: '#e5322b', opacity: 0.95 }, indicator: { style: 'bar', color: '#e5322b' }, hide: tidy } },
  { id: 'sakura', name: 'Cành anh đào', note: 'Cành hoa mọc từ hai đầu dock', bar: { shape: 'floating', height: 50, radius: 25, gap: 10, material: { kind: 'glass', color: '#3a1f2c', opacity: 0.4 }, rim: { style: 'hairline', color: '#ffd9e2', opacity: 0.55 }, ornament: { kind: 'sakura-branch', color: '#ffb7c9', opacity: 1 }, indicator: { style: 'dot', color: '#ffc2d1' }, hide: tidy } },
  { id: 'katana', name: 'Kiếm khí', note: 'Nét cọ và đường chém trắng', bar: { shape: 'floating', height: 46, radius: 6, gap: 10, material: { kind: 'tint', color: '#0d1420', opacity: 0.78 }, rim: { style: 'brush', color: '#dff3ff', width: 2, opacity: 0.85 }, ornament: { kind: 'katana-slash', color: '#9fdcff', opacity: 0.95 }, indicator: { style: 'underline', color: '#9fdcff' }, hide: tidy } },
  { id: 'thorn', name: 'Gai gothic', note: 'Dây gai sắt ôm hai đầu', bar: { shape: 'floating', height: 48, radius: 4, gap: 10, material: { kind: 'tint', color: '#0c090b', opacity: 0.88 }, rim: { style: 'double', color: '#8d7f78', width: 1, opacity: 0.6 }, ornament: { kind: 'gothic-thorns', color: '#a59488', opacity: 1 }, indicator: { style: 'underline', color: '#b3202b' }, hide: tidy } },
  { id: 'gilded', name: 'Khung vàng', note: 'Hoa văn vàng cổ ở bốn góc', bar: { shape: 'full', height: 48, radius: 0, gap: 0, hug: false, material: { kind: 'tint', color: '#0f0b07', color2: '#0f0b07', opacity: 0.84 }, rim: { style: 'filigree', color: '#d7b36a', color2: '#7d5a22', width: 1.5, opacity: 0.95 }, indicator: { style: 'dot', color: '#d7b36a' }, hide: tidy } },
  { id: 'blood', name: 'Huyết ấn', note: 'Hầm mộ và vệt máu chảy', bar: { shape: 'attached-top', height: 50, radius: 8, gap: 0, material: { kind: 'image', art: 'art:tb-gothic-04', opacity: 0.92, brightness: 0.6 }, rim: { style: 'hairline', color: '#c2263a', opacity: 0.7 }, ornament: { kind: 'blood-drip', color: '#a80f22', opacity: 1 }, indicator: { style: 'glow', color: '#ff3b4d' }, hide: tidy } },
  { id: 'neon', name: 'Mạch neon', note: 'Đường mạch chạy ra từ thanh', bar: { shape: 'bevel', height: 46, radius: 12, gap: 8, material: { kind: 'tint', color: '#070d14', opacity: 0.82 }, rim: { style: 'glow', color: '#2fe3ff', width: 1.5, opacity: 0.95, glow: 0.6 }, ornament: { kind: 'neon-circuit', color: '#2fe3ff', opacity: 0.9 }, indicator: { style: 'glow', color: '#ff4fd0' }, hide: tidy } },
  { id: 'edgerunner', name: 'Phố Night City', note: 'Phố đêm neon, ba đảo rời', bar: { shape: 'islands', height: 48, radius: 8, gap: 8, material: { kind: 'image', art: 'art:tb-cyberpunk-03', opacity: 0.9 }, rim: { style: 'gradient', color: '#f7ec3a', color2: '#ff3f7f', width: 1.5, opacity: 0.95 }, indicator: { style: 'bar', color: '#f7ec3a' }, hide: tidy } },
  { id: 'six-eyes', name: 'Lục nhãn', note: 'Đôi mắt xanh nhìn theo chuột', bar: { shape: 'floating', height: 56, radius: 14, gap: 10, material: { kind: 'eyes', art: 'eyes:azure', color: '#0a0f1e', opacity: 0.88 }, rim: { style: 'hairline', color: '#8fd8ff', opacity: 0.5 }, indicator: { style: 'dot', color: '#8fd8ff' }, hide: tidy } },
  { id: 'blood-eyes', name: 'Mắt trong tối', note: 'Tràn cạnh, chỉ thấy đôi mắt đỏ', bar: { shape: 'full', height: 52, radius: 0, gap: 0, hug: false, material: { kind: 'eyes', art: 'eyes:crimson', color: '#070506', opacity: 0.96 }, rim: { style: 'none' }, indicator: { style: 'glow', color: '#ff3a2f' } } },
  { id: 'fuji', name: 'Phú Sĩ chiều', note: 'Tranh ngang núi Phú Sĩ', bar: { shape: 'full', height: 46, radius: 0, gap: 0, hug: false, material: { kind: 'image', art: 'art:tb-nature-landscape-01', opacity: 1, posY: 0.55 }, rim: { style: 'none' }, indicator: { style: 'underline', color: '#fff3e0' } } },
  { id: 'aqua', name: 'Mặt nước', note: 'Kính lam, bọt nước ở hai đầu', bar: { shape: 'floating', height: 50, radius: 25, gap: 12, material: { kind: 'glass', color: '#0b4a5e', color2: '#0a2338', opacity: 0.46 }, rim: { style: 'gradient', color: '#c8fbff', color2: '#2a8fb0', width: 1, opacity: 0.7 }, ornament: { kind: 'bubbles', color: '#a5f0f5', opacity: 0.9 }, indicator: { style: 'dot', color: '#c8fbff' }, hide: tidy } },
  { id: 'crystal', name: 'Pha lê', note: 'Tinh thể mọc ở hai đầu', bar: { shape: 'bevel', height: 48, radius: 18, gap: 10, material: { kind: 'acrylic', color: '#2a2350', opacity: 0.44 }, rim: { style: 'hairline', color: '#e3d8ff', width: 1, opacity: 0.8 }, ornament: { kind: 'crystal', color: '#c9b6ff', opacity: 0.95 }, indicator: { style: 'underline', color: '#d9ccff' }, hide: tidy } },
  { id: 'menu-bar', name: 'Thanh trên đỉnh', note: 'Mảnh, nằm cạnh trên màn hình', bar: { edge: 'top', edgeOwn: true, shape: 'full', height: 32, radius: 0, gap: 0, hug: false, align: 'left', smallIcons: true, material: { kind: 'acrylic', color: '#16181c', opacity: 0.6 }, rim: { style: 'none' }, indicator: { style: 'underline' }, hide: tidy } },
  { id: 'side-rail', name: 'Cột bên trái', note: 'Dock đứng, chừa trọn chiều ngang', bar: { edge: 'left', edgeOwn: true, shape: 'floating', height: 52, radius: 16, gap: 10, material: { kind: 'glass', color: '#121419', opacity: 0.55 }, rim: { style: 'hairline', opacity: 0.3 }, indicator: { style: 'dot' }, hide: tidy } },
  { id: 'sound', name: 'Sóng nhạc', note: 'Nhạc mở là thanh chuyển động', bar: { shape: 'rounded', height: 48, radius: 14, gap: 0, hug: false, visualizer: 0.7, material: { kind: 'tint', color: '#0e0e12', opacity: 0.74 }, rim: { style: 'none' }, indicator: { style: 'dot', color: '#ffb35c' }, hide: tidy } },
  { id: 'runes', name: 'Cổ ngữ', note: 'Vòng cổ ngữ ở hai đầu thanh đá', bar: { shape: 'rounded', height: 50, radius: 6, gap: 0, material: { kind: 'image', art: 'art:tb-gothic-01', opacity: 0.94, brightness: 0.5 }, rim: { style: 'double', color: '#c9a35a', width: 1, opacity: 0.55 }, ornament: { kind: 'rune-ring', color: '#e0bd74', opacity: 0.95 }, indicator: { style: 'glow', color: '#e0a94a' }, hide: tidy } },
]

/** The bars drawn into a wallpaper, one per set, then the ones any wallpaper can wear. */
export const bars = (): Bar[] => [...store.themes.filter(t => t.look.taskbar?.draw && t.id === t.look.taskbar.draw).map(t => ({ id: `draw-${t.id}`, name: t.name, note: 'Vẽ liền vào hình nền', bar: { edge: 'bottom' as const, edgeOwn: true, draw: t.look.taskbar.draw, drawPale: t.look.taskbar.drawPale } })), ...made]

/** The whole bar a style stands for. What the person set for themselves (monitors, hidden parts, edge) stays unless the style is about it. */
export function dress(style: Bar, now: Taskbar): Taskbar {
  const d = LOOK.taskbar, s = style.bar
  return {
    ...d, ...s, enabled: true, monitors: now.monitors, syncStartMenu: now.syncStartMenu, edgeOwn: s.edgeOwn ?? now.edgeOwn, edge: s.edge ?? (now.edge === 'top' || now.edge === 'bottom' ? now.edge : 'bottom'),
    material: { ...d.material, color2: s.material?.color ?? d.material.color2, ...s.material }, rim: { ...d.rim, ...s.rim }, ornament: { ...d.ornament, ...s.ornament },
    indicator: { ...d.indicator, ...s.indicator }, hide: { ...now.hide, ...s.hide },
  }
}
/** Which style the bar still is, if any: compared on what makes the style, so moving the bar does not unmark it. */
export const styleOf = (now: Taskbar) => now.draw ? now.enabled ? `draw-${now.draw}` : undefined : made.find(b => {
  const t = dress(b, now)
  return t.shape === now.shape && t.height === now.height && t.radius === now.radius && t.material.kind === now.material.kind && t.material.art === now.material.art
    && t.material.color === now.material.color && t.rim.style === now.rim.style && t.rim.color === now.rim.color && t.ornament.kind === now.ornament.kind && now.enabled
})?.id
