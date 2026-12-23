import type { KindSpec } from '../faces/kit/types'
/** Kinds that look the same in every family: they take its ink, accent and typeface. */
export const extra: Record<string, KindSpec> = {
  dock: { component: () => import('./Dock.svelte').then(m => m.default), cuts: 2, names: ['Một hàng', 'Lưới có tên'] },
  controls: { component: () => import('./Controls.svelte').then(m => m.default), cuts: 1, names: ['Bảng nhanh'] },
  coverflow: { component: () => import('./Coverflow.svelte').then(m => m.default), cuts: 1, names: ['Bìa xếp lớp'] },
}
