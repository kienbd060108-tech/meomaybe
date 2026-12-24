import type { Look } from '../lib/gen/Look'
import type { Prefs } from '../lib/gen/Prefs'
import type { Widget } from '../lib/gen/Widget'

// The model's own defaults (crates/core/src/model.rs), needed here for "Đặt lại" and double-click reset.
export const LOOK: Look = {
  wallpaper: {
    item: '', fit: 'fill',
    filter: { blur: 0, brightness: 1, contrast: 1, saturation: 1, vignette: 0, tint: '#000000', tintAmount: 0 },
    weather: '', weatherAmount: 0.5, parallax: 0, params: {}, perMonitor: {},
  },
  taskbar: {
    enabled: false, edge: 'bottom', align: 'center', offset: 0, centerStart: true, shape: 'floating', height: 44, radius: 16, gap: 6, hug: true,
    material: { kind: 'glass', color: '#101216', color2: '#101216', opacity: 0.55, art: '', fit: 'fill', posX: 0.5, posY: 0.5, zoom: 1, brightness: 1, gaze: true },
    rim: { style: 'hairline', color: '#ffffff', color2: '#ffffff', width: 1, opacity: 0.35, glow: 0 },
    ornament: { kind: '', color: '#ffffff', opacity: 0.8 },
    indicator: { style: 'system', color: '#ffffff' },
    hide: { start: false, search: false, taskView: false, weather: false, tray: false, clock: false, actionCenter: false, showDesktop: false },
    edgeOwn: false, monitors: 'all', smallIcons: false, syncStartMenu: true, visualizer: 0, draw: '', drawPale: false,
  },
  widgets: { enabled: false, everywhere: false, textScale: 1, layers: [] },
  chibi: { enabled: false, cast: [], size: 64, speed: 1 },
  trail: { kind: '', scope: 'desktop', amount: 0.5, color: '' },
  glass: { enabled: false, focus: 0.94, idle: 0.82 },
  aura: { enabled: false, preset: '', shape: 'glow', flow: 'breathe', sides: 'all', colors: ['#ff8a5c', '#ffc27a'], width: 64, strength: 0.8, speed: 0.6, motif: '', motifAmount: 0.5, scope: 'everywhere' },
  start: { enabled: false, layout: 'list', matchBar: true, material: { kind: 'glass', color: '#101216', color2: '#101216', opacity: 0.55, art: '', fit: 'fill', posX: 0.5, posY: 0.5, zoom: 1, brightness: 1, gaze: true }, rim: { style: 'hairline', color: '#ffffff', color2: '#ffffff', width: 1, opacity: 0.35, glow: 0 }, ornament: { kind: '', color: '#ffffff', opacity: 0.8 }, radius: 16, image: '', imageDim: 0.45, imageBlur: 0, effect: '', effectAmount: 0.4, font: '', scale: 1 },
  palette: { mode: 'wallpaper', dark: true, ground: '#17191d', ink: '#f1f2f4', muted: '#a7acb5', accent: '#8fb7ff', accent2: '#f0b7c6' },
}

export const PREFS: Prefs = {
  hotkey: 'Ctrl+Shift+M', editHotkey: 'Ctrl+Alt+E', autostart: false,
  hud: { tone: 'auto', background: '', backgroundDim: 0.55 },
  pause: { fullscreen: 'freeze', game: 'keep', battery: 'freeze', locked: 'freeze' },
  playlist: { mode: 'off', minutes: 30, shuffle: true, items: [], dayparts: { morning: '', noon: '', evening: '', night: '' } },
  weather: { city: 'Hà Nội', lat: 21.0285, lon: 105.8542, fahrenheit: false },
  media: { lyrics: true, lyricsOffsetMs: 0, prefer: 'spotify' },
  glass: { apps: [], allowProtected: false, fadeMs: 160, solidFullscreen: true },
  keepPalette: false, favourites: [], mine: {}, welcomed: false,
}

export const WIDGET: Widget = {
  id: '', kind: 'clock', face: 'editorial', cut: 0, anchor: 'top-left', x: 96, y: 96, scale: 1, rot: 0, skew: 0, opacity: 1, blur: 0,
  orient: 'horizontal', plate: 'none', ink: '', accent: '', font: '', textScale: 1, effect: '', locked: false, hidden: false, props: {},
}

export function getAt(root: any, ptr: string): any {
  return ptr.split('/').slice(1).reduce((o, k) => o?.[k.replaceAll('~1', '/').replaceAll('~0', '~')], root)
}

export function defaultAt(ptr: string): any {
  const w = ptr.match(/^\/look\/widgets\/layers\/\d+(\/.+)$/)
  return w ? getAt(WIDGET, w[1]) : getAt({ look: LOOK, prefs: PREFS }, ptr)
}
