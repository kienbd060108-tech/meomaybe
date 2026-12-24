<script lang="ts">
  import { call, on } from '../lib/api'
  import type { Look } from '../lib/gen/Look'
  import type { Widget } from '../lib/gen/Widget'
  import { app, connect, patch } from '../lib/state.svelte'
  import Stage from './Stage.svelte'

  // One page, two windows: `mode=desktop` lies under the icons on every monitor, `mode=edit` is laid over them while arranging.
  const q = new URLSearchParams(location.search)
  const edit = q.get('mode') === 'edit', monitor = q.get('monitor') ?? '', primary = q.get('primary') !== 'false'
  let paused = $state(false)
  void connect()
  // The window stays hidden until its picture is decoded, so the desktop never flashes.
  let told = false
  const ready = () => { if (!told) { told = true; void call('scene_ready').catch(() => {}) } }
  on<{ on: boolean }>('pause', e => { paused = e.on })

  /** The shell passes monitor names with these characters replaced. */
  const plain = (name: string) => name.replace(/[\\.?&#]/g, '_')
  const look = $derived.by((): Look | null => {
    const l = app.snap?.look
    if (!l) return null
    const own = Object.entries(l.wallpaper.perMonitor).find(([name]) => plain(name) === monitor)?.[1]
    return !own && (primary || l.widgets.everywhere) ? l : { ...l, wallpaper: { ...l.wallpaper, item: own || l.wallpaper.item }, widgets: primary || l.widgets.everywhere ? l.widgets : { ...l.widgets, enabled: false } }
  })
  function change(id: string, part: Partial<Widget>) {
    const i = app.snap?.look.widgets.layers.findIndex(w => w.id === id) ?? -1
    if (i >= 0) for (const [k, v] of Object.entries(part)) patch(`/look/widgets/layers/${i}/${k}`, v, `widget-${id}`)
  }
</script>
{#if look}<Stage {look} mode={edit ? 'edit' : 'desktop'} paused={paused && !edit} main={primary} onready={ready} onchange={change} onleave={() => void call('edit', { on: false }).catch(() => {})} />{/if}
<style>:global(html, body) { margin: 0; height: 100%; overflow: hidden; background: #000; }</style>
