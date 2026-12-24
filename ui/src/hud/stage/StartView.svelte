<script lang="ts" module>
  // Made up on purpose and said so by the caption: the real apps are listed only when the real menu opens.
  const names = ['Discord', 'Google Chrome', 'Spotify', 'Steam', 'Máy tính', 'Ảnh', 'Ghi chú', 'Premiere Pro', 'Blender', 'Word', 'Excel', 'Obsidian']
  export const SAMPLE = { apps: names.map(name => ({ name, target: `mau:${name}` })), user: 'Bạn', folders: ['Desktop', 'Tài liệu', 'Tải xuống', 'Ảnh'].map(name => ({ name, target: name })) }
  export const SIZE = { list: [732, 684], grid: [712, 704], split: [912, 644], search: [712, 564], poster: [612, 764] } as const
</script>
<script lang="ts">
  import type { Look } from '../../lib/gen/Look'
  import Menu from '../../start/Menu.svelte'
  let { look, wall }: { look: Look; wall: string } = $props()
  const size = $derived(SIZE[look.start.layout])
  const at = $derived({ x: (1920 - size[0]) / 2, y: 1024 - size[1], w: 1920, h: 1080 })
  const none = () => {}
</script>

<div style:width="{size[0] * look.start.scale}px" style:height="{size[1] * look.start.scale}px" inert><Menu {look} data={SAMPLE} mine={{}} {wall} {at} still run={none} pin={none} hud={none} /></div>
