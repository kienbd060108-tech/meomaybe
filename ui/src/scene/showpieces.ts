// Five finished desktops. Coordinates are in 1920x1080 stage units; `pin` ties a widget to the picture instead of the screen.
import type { Look } from '../lib/gen/Look'
import type { Palette } from '../lib/gen/Palette'
import type { Taskbar } from '../lib/gen/Taskbar'
import type { Wallpaper } from '../lib/gen/Wallpaper'
import type { Widget } from '../lib/gen/Widget'
import { kindOf } from '../faces/kinds'

let count = 0
/** A widget with every field filled in. */
export const widget = (kind: string, face: string, part: Partial<Widget> = {}): Widget => ({
  id: part.id ?? `${face}-${kind}-${++count}`, kind, face, cut: 0, anchor: 'top-left', x: 96, y: 96, scale: 1, rot: 0, skew: 0, opacity: 1, blur: 0, orient: 'horizontal', plate: 'none',
  ink: '', accent: '', font: '', textScale: 1, effect: '', locked: false, hidden: false, ...part, props: { ...structuredClone(kindOf(kind).props), ...part.props },
})
type Part<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] }
const wallpaper = (item: string, p: Part<Wallpaper> = {}): Wallpaper => ({ item, fit: 'fill', weather: '', weatherAmount: .5, parallax: 0, params: {}, perMonitor: {}, ...p, filter: { blur: 0, brightness: 1, contrast: 1, saturation: 1, vignette: 0, tint: '#000000', tintAmount: 0, ...p.filter } } as Wallpaper)
const taskbar = (p: Part<Taskbar>): Taskbar => ({
  enabled: true, edge: 'bottom', edgeOwn: false, align: 'center', offset: 0, centerStart: true, shape: 'floating', height: 44, radius: 16, gap: 6, hug: true, monitors: 'all', smallIcons: false, syncStartMenu: true, visualizer: 0, ...p,
  material: { kind: 'glass', color: '#101216', color2: '#101216', opacity: .55, art: '', fit: 'fill', posX: .5, posY: .5, zoom: 1, brightness: 1, gaze: true, ...p.material },
  rim: { style: 'hairline', color: '#ffffff', color2: '#ffffff', width: 1, opacity: .35, glow: 0, ...p.rim },
  ornament: { kind: '', color: '#ffffff', opacity: .8, ...p.ornament }, indicator: { style: 'system', color: '#ffffff', ...p.indicator },
  hide: { start: false, search: true, taskView: true, weather: true, tray: false, clock: false, actionCenter: false, showDesktop: true, ...p.hide },
} as Taskbar)
const palette = (dark: boolean, ground: string, ink: string, muted: string, accent: string, accent2: string): Palette => ({ mode: 'fixed', dark, ground, ink, muted, accent, accent2 })
const look = (l: Pick<Look, 'wallpaper' | 'taskbar' | 'palette'> & { layers: Widget[]; trail: string; chibi?: string[]; textScale?: number }): Look => ({
  wallpaper: l.wallpaper, taskbar: l.taskbar, palette: l.palette, widgets: { enabled: true, everywhere: false, textScale: l.textScale ?? 1, layers: l.layers },
  chibi: { enabled: !!l.chibi, cast: l.chibi ?? [], size: 64, speed: 1 }, trail: { kind: l.trail, scope: 'desktop', amount: .5, color: '' }, glass: { enabled: false, focus: .96, idle: .88 },
  aura: { enabled: false, preset: '', shape: 'glow', flow: 'breathe', sides: 'all', colors: ['#ff8a5c', '#ffc27a'], width: 64, strength: 0.8, speed: 0.6, motif: '', motifAmount: 0.5, scope: 'everywhere' },
  start: { enabled: false, layout: 'list', matchBar: true, material: { kind: 'glass', color: '#101216', color2: '#101216', opacity: 0.55, art: '', fit: 'fill', posX: 0.5, posY: 0.5, zoom: 1, brightness: 1, gaze: true }, rim: { style: 'hairline', color: '#ffffff', color2: '#ffffff', width: 1, opacity: 0.35, glow: 0 }, ornament: { kind: '', color: '#ffffff', opacity: 0.8 }, radius: 16, image: '', imageDim: 0.45, imageBlur: 0, effect: '', effectAmount: 0.4, font: '', scale: 1 },
})

/** Magazine cover: the hour hangs in the blue, the weather is written into the cloud, the song crosses the grass. */
const editorial = look({
  wallpaper: wallpaper('img:style-fantasy-02'),
  palette: palette(true, '#1b3a55', '#f6f8dc', '#c9d6cf', '#ffd76a', '#a9cf8b'),
  taskbar: taskbar({ height: 44, radius: 22, material: { kind: 'tint', color: '#1f3d22', opacity: .5 }, rim: { style: 'none' }, indicator: { style: 'dot', color: '#f6f8dc' } }),
  trail: 'stardust',
  layers: [
    widget('clock', 'editorial', { id: 'gio', anchor: 'top-right', x: 104, y: 72 }),
    widget('weather', 'editorial', { id: 'troi', x: 462, y: 132, scale: 1.3, ink: '#1d3d5a', props: { pin: true } }),
    widget('media', 'editorial', { id: 'nhac', anchor: 'bottom-right', x: 104, y: 104 }),
  ],
})

/** Key visual: block numerals between the tree and the burning cloud, the song in bloom at the roots. */
const anime = look({
  wallpaper: wallpaper('img:style-anime-10', { weather: 'petals', weatherAmount: .42, parallax: .25 }),
  palette: palette(true, '#241b52', '#fff4ea', '#cfc4ea', '#ff6f8b', '#ffb98a'),
  taskbar: taskbar({ height: 46, radius: 23, material: { kind: 'glass', color: '#2c2263', opacity: .5 }, rim: { style: 'brush', color: '#ff8fa6', color2: '#ffd3df', width: 2, opacity: .8 }, ornament: { kind: 'sakura', color: '#ffc4d4', opacity: .95 }, indicator: { style: 'dot', color: '#ff8fa6' } }),
  trail: 'petals', chibi: ['frieren-mage', 'nezuko-bamboo'],
  layers: [
    widget('clock', 'hanami', { id: 'gio', x: 300, y: 118 }),
    widget('media', 'hanami', { id: 'nhac', anchor: 'bottom-left', x: 84, y: 112 }),
    widget('lyrics', 'hanami', { id: 'loi', anchor: 'bottom-right', x: 84, y: 104, scale: .8 }),
  ],
})

/** The readout leans exactly as far as the yellow blade in the picture and stands in the dark gap beside it. */
const cyberpunk = look({
  wallpaper: wallpaper('img:style-cyberpunk-10'),
  palette: palette(true, '#07131b', '#f2fbff', '#b4c9d2', '#7fe7f7', '#fdf12e'),
  taskbar: taskbar({ shape: 'bevel', height: 42, radius: 10, material: { kind: 'tint', color: '#07131b', opacity: .78 }, rim: { style: 'notched', color: '#7fe7f7', color2: '#fdf12e', width: 1.2, opacity: .8 }, ornament: { kind: 'circuit', color: '#7fe7f7', opacity: .8 }, indicator: { style: 'bar', color: '#fdf12e' } }),
  trail: 'neon-ribbon', chibi: ['cyberpunk'],
  layers: [
    widget('clock', 'cockpit', { id: 'gio', x: 196, y: 64, orient: 'vertical', skew: -21.5, scale: 1.12, props: { pin: true } }),
    widget('system', 'cockpit', { id: 'may', anchor: 'bottom-left', x: 72, y: 132, scale: .94 }),
    widget('media', 'cockpit', { id: 'nhac', cut: 1, anchor: 'bottom-right', x: 64, y: 84, scale: .84, textScale: 1.15 }),
  ],
})

/** The clock is a second halo around the statue's own; the hour is spoken in blackletter and the song has a boss bar. */
const gothic = look({
  wallpaper: wallpaper('img:style-gothic-01', { weather: 'embers', weatherAmount: .2 }),
  palette: palette(true, '#0e0d0e', '#ece0c8', '#b3a78f', '#cf9d4b', '#a3242a'),
  taskbar: taskbar({ height: 46, radius: 6, material: { kind: 'tint', color: '#0d0b0b', opacity: .86 }, rim: { style: 'filigree', color: '#cf9d4b', color2: '#f4dea0', width: 1.6, opacity: .95 }, ornament: { kind: 'thorns', color: '#cf9d4b', opacity: .95 }, indicator: { style: 'underline', color: '#cf9d4b' } }),
  trail: 'embers', chibi: ['guts-berserk'],
  layers: [
    widget('clock', 'gilded', { id: 'an', anchor: 'top', x: 17, y: 19, scale: .93, props: { pin: true, hollow: true } }),
    widget('clock', 'gilded', { id: 'gio', cut: 1, anchor: 'right', x: 104, y: 24, scale: .73, textScale: 1.25 }),
    widget('quote', 'gilded', { id: 'cau', anchor: 'left', x: 112, y: 24 }),
    widget('system', 'gilded', { id: 'may', anchor: 'bottom-left', x: 76, y: 92 }),
    widget('media', 'gilded', { id: 'nhac', anchor: 'bottom', x: 0, y: 96 }),
  ],
})

/** The setting sun is the face of the tachometer; its redline starts at six in the evening. */
const jdm = look({
  wallpaper: wallpaper('img:style-cars-jdm-12'),
  palette: palette(true, '#061524', '#f3f6f8', '#aebccb', '#ff2349', '#ffb42e'),
  taskbar: taskbar({ height: 44, radius: 12, material: { kind: 'glass', color: '#061524', opacity: .6 }, rim: { style: 'gradient', color: '#ff2349', color2: '#ffb42e', width: 1.6, opacity: .85 }, ornament: { kind: 'speedlines', color: '#ff2349', opacity: .9 }, indicator: { style: 'bar', color: '#ff2349' } }),
  trail: 'slash', chibi: ['cars-jdm'],
  layers: [
    widget('clock', 'touge', { id: 'gio', anchor: 'top', x: 1, y: 24, props: { pin: true, inner: '#061524' } }),
    widget('media', 'touge', { id: 'nhac', x: 72, y: 84, scale: .66, textScale: 1.25 }),
    widget('system', 'touge', { id: 'may', anchor: 'top-right', x: 72, y: 84, scale: .74, textScale: 1.2 }),
    widget('lyrics', 'touge', { id: 'loi', anchor: 'bottom', x: 0, y: 92, scale: .86, accent: '#ffb42e' }),
  ],
})

/** The five finished desktops, by theme name. */
export const showpieces: Record<string, Look> = { anime, cyberpunk, gothic, jdm, editorial }
