import { SvelteMap } from 'svelte/reactivity'
export interface Plate { x: number; y: number; w: number; h: number; ground: string; ink: string }
/** Where the fused glass panes of one stage lie, in screen pixels. Each Stage has its own. */
export const makePlates = () => new SvelteMap<string, Plate>()
export type Plates = ReturnType<typeof makePlates>
