// Taskbars drawn into the wallpaper. Each shipped set has its own, under the id of the set.
import '../canh/fonts.css'
// @ts-ignore plain JavaScript: drawing code
import * as kit from './kit.js'
// @ts-ignore
import { D } from './all.js'

export type Draw = (g: CanvasRenderingContext2D, t: number) => void
export const draws = D as Record<string, (img: CanvasImageSource) => Draw>
/** Bars that are light where the tray stands, so Windows has to write in black. */
export const pale = new Set<string>(kit.PALE)
export interface Cell { k: string; on: number; x: number; i: number }
export interface Place { W: number; K: number; cells: Cell[]; tx: number; demo: boolean; ink: string; date: Date }
export const TOP: number = kit.TOP, H: number = kit.H

/** A plain desktop, for pictures: nine programs, some of them open. */
export const sample = (K = 1): Omit<Place, 'ink' | 'date'> => ({ W: 1920, K, tx: 1740, demo: true, cells: (kit.APPS as [string, number][]).map(([k, on], i) => ({ k, on, i, x: 768 + i * 48 })) })

export function make(id: string, img: CanvasImageSource, p: Place): Draw { kit.lay(p); return draws[id](img) }
export function show(g: CanvasRenderingContext2D, draw: Draw, p: Place, t: number) {
  kit.lay(p)
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  g.setTransform(p.K, 0, 0, p.K, 0, -TOP * p.K)
  g.save(); draw(g, t); g.restore(); kit.icons(g); kit.tray(g)
}
const faces = "'Anybody','Barlow Condensed','Big Shoulders Stencil','Big Shoulders','Bungee','Charm','Cormorant','Dela Gothic One','Fraunces','Grenze Gotisch','Handjet','Hanken Grotesk','Imbue','JetBrains Mono','Jura','Onest','Podkova','Potta One','Red Rose','Saira','Shantell Sans','Shippori','Smooch Sans','Tektur','Unbounded','Yeseva One'"
let ready: Promise<unknown> | undefined
/** A canvas takes whatever font is there at that moment, so they are fetched first. */
export const fonts = () => ready ??= Promise.all(faces.split(',').map(f => document.fonts.load(`500 20px ${f}`, '10:49 Thứ')))
