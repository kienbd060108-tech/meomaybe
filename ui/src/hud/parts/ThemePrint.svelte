<script lang="ts">
  import type { Theme } from '../../lib/gen/Theme'
  import { item } from '../core.svelte'
  import BarPrint from './BarPrint.svelte'
  import FacePrint from './FacePrint.svelte'
  // A set at a glance: its picture, its bar, and its leading widget where the set puts it.
  let { theme }: { theme: Theme } = $props()
  const l = $derived(theme.look)
  const lead = $derived(l.widgets.layers.find(w => w.kind === 'clock' && !w.hidden) ?? l.widgets.layers.find(w => !w.hidden))
  const at = $derived(lead ? `${lead.anchor.includes('top') ? 'start' : lead.anchor.includes('bottom') ? 'end' : 'center'} ${lead.anchor.includes('left') ? 'start' : lead.anchor.includes('right') ? 'end' : 'center'}` : 'center')
</script>

<BarPrint bar={l.taskbar} thumb={item(l.wallpaper.item)?.thumb} span={820} zoom={1} />
{#if lead && l.widgets.enabled}
  <span class="lead"><FacePrint face={lead.face} kind={lead.kind} cut={lead.cut} orient={lead.orient} ink={lead.ink || (l.palette.dark ? l.palette.ink : l.palette.ground)} ground={l.palette.dark ? l.palette.ground : l.palette.ink} accent={lead.accent || l.palette.accent} {at} fill={0.52} most={0.5} /></span>
{/if}

<style>
  .lead { position: absolute; inset: 9% 7% 20% }
</style>
