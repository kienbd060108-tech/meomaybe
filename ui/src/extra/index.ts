import type { KindSpec } from '../faces/kit/types'
/** Kinds that look the same in every family: they take its ink, accent and typeface. */
export const extra: Record<string, KindSpec> = {
  dock: { component: () => import('./Dock.svelte').then(m => m.default), cuts: 6, names: ['Một hàng', 'Lưới có tên', 'Trên kệ', 'Hình quạt', 'Đảo nổi', 'Chỉ có chữ'] },
  controls: { component: () => import('./Controls.svelte').then(m => m.default), cuts: 4, names: ['Bảng nhanh', 'Núm xoay', 'Cần gạt đứng', 'Viên lớn'] },
  coverflow: { component: () => import('./Coverflow.svelte').then(m => m.default), cuts: 5, names: ['Bìa xếp lớp', 'Chồng ảnh', 'Cuộn phim', 'Đĩa than', 'Bìa lớn'] },
}
