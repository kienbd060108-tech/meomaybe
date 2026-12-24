<script lang="ts">
  import type { Taskbar } from '../../lib/gen/Taskbar'
  import Icon from '../parts/Icon.svelte'
  import type { IconName } from '../parts/icons'
  import { luminance } from './geometry'
  import Plate from './Plate.svelte'

  // The taskbar as it will look, drawn in real pixels on a 1920 wide screen. `tiny` leaves only what a print needs.
  let { bar, tiny = false, now = new Date() }: { bar: Taskbar; tiny?: boolean; now?: Date } = $props()

  const upright = $derived(bar.edge === 'left' || bar.edge === 'right')
  // Windows 10 always runs an upright bar over the whole side, icons from the top, 62 px wide.
  const loose = $derived(!bar.hug || bar.shape === 'full' || upright)
  const split = $derived(bar.shape === 'islands' || bar.shape === 'triple-pill')
  const margin = $derived(['full', 'rounded', 'attached-top'].includes(bar.shape) ? 0 : bar.gap)
  const m = $derived(bar.material)
  const pale = $derived(['tint', 'acrylic', 'glass'].includes(m.kind) && m.opacity > 0.5 && luminance(m.color) > 0.4)
  const apps: [IconName, string, boolean][] = [['folder-fill', '#f3c14b', true], ['google-chrome-logo-fill', '#6aa9f7', true], ['discord-logo-fill', '#8490ff', true], ['spotify-logo-fill', '#2fd467', false], ['game-controller-fill', '#e39a55', false]]
  const shown = $derived(tiny ? apps.slice(0, 4) : apps)
  const time = $derived(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }))
  const date = $derived(now.toLocaleDateString('vi-VN'))
  const sys = $derived(!bar.hide.start || !bar.hide.search || !bar.hide.taskView)
  const tail = $derived(!bar.hide.weather || !bar.hide.tray || !bar.hide.clock || !bar.hide.actionCenter)
  const size = $derived(bar.smallIcons ? 16 : 24)
</script>

{#snippet start()}
  {#if !bar.hide.start}<span class="cell"><Icon name="windows-logo-fill" size={size - 4} /></span>{/if}
  {#if !bar.hide.search && !tiny}<span class="cell"><Icon name="magnifying-glass" size={size - 4} /></span>{/if}
  {#if !bar.hide.taskView && !tiny}<span class="cell"><Icon name="film-strip" size={size - 4} /></span>{/if}
{/snippet}
{#snippet icons()}
  {#each shown as [name, color, open]}
    <span class="cell" style:color>
      <Icon {name} {size} />
      {#if open}<i class="mark m-{bar.indicator.style}" style:--c={bar.indicator.color}></i>{/if}
    </span>
  {/each}
{/snippet}
{#snippet tray()}
  {#if !tiny}
    {#if !bar.hide.weather}<span class="slim"><Icon name="cloud-sun" size={18} /></span>{/if}
    {#if !bar.hide.tray}<span class="slim"><Icon name="caret-up" size={12} /></span><span class="slim"><Icon name="wifi-high" /></span><span class="slim"><Icon name="speaker-high" /></span>{/if}
  {/if}
  {#if !bar.hide.clock}<span class="time"><span>{time}</span>{#if bar.height >= 38 && !tiny}<span>{date}</span>{/if}</span>{/if}
  {#if !bar.hide.actionCenter && !tiny}<span class="slim"><Icon name="bell" /></span>{/if}
  {#if !bar.hide.showDesktop && !tiny}<span class="peek"></span>{/if}
{/snippet}

<div class={[`taskbar e-${bar.edge} a-${upright ? 'left' : bar.align}`, { upright, loose, pale }]} style:--t="{upright ? 62 : bar.height}px" style:--m="{margin}px" style:--o="{upright ? 0 : bar.offset}px" style:--gap="{Math.max(bar.gap, 4)}px">
  {#if split}
    {#if loose && !bar.centerStart && sys}<div class="end"><Plate {bar} ends={[true, false]}>{@render start()}</Plate></div>{:else if loose}<div class="end"></div>{/if}
    <div class="mid">
      {#if sys && (bar.centerStart || !loose)}<Plate {bar} ends={[true, false]}>{@render start()}</Plate>{/if}
      <Plate {bar} ends={[!sys, !tail]}>{@render icons()}</Plate>
      {#if !loose && tail}<Plate {bar} ends={[false, true]}>{@render tray()}</Plate>{/if}
    </div>
    {#if loose}<div class="end last">{#if tail}<Plate {bar} ends={[false, true]}>{@render tray()}</Plate>{/if}</div>{/if}
  {:else}
    <Plate {bar} grow={loose}>
      {#if loose}
        <div class="end">{#if !bar.centerStart}{@render start()}{/if}</div>
        <div class="mid flat">{#if bar.centerStart}{@render start()}{/if}{@render icons()}</div>
        <div class="end last">{@render tray()}</div>
      {:else}
        <span class="pad"></span>{@render start()}{@render icons()}{#if tail && !tiny}<span class="rest"></span>{/if}{@render tray()}<span class="pad"></span>
      {/if}
    </Plate>
  {/if}
</div>

<style>
  .taskbar { position: absolute; display: flex; color: #fff; font: 400 12px/16px 'Segoe UI', 'Onest Variable', sans-serif; font-variant-numeric: tabular-nums }
  .pale { color: #17181a }
  .e-bottom, .e-top { height: var(--t); left: var(--m); right: var(--m) }
  .e-left, .e-right { width: var(--t); top: var(--m); bottom: var(--m); flex-direction: column }
  .e-bottom { bottom: var(--m) } .e-top { top: var(--m) } .e-left { left: var(--m) } .e-right { right: var(--m) }
  /* Bars as wide as their content sit where `align` says and move by `offset`. */
  .taskbar:not(.loose) { justify-content: center; translate: var(--o) 0 }
  .upright:not(.loose) { translate: 0 var(--o) }
  .a-left:not(.loose) { justify-content: flex-start } .a-right:not(.loose) { justify-content: flex-end }
  .end { flex: 1 1 0; display: flex; align-items: stretch; min-width: 0; flex-direction: inherit }
  .last { justify-content: flex-end; gap: 2px }
  .mid { display: flex; gap: var(--gap); flex-direction: inherit }
  .mid.flat { gap: 0 }
  .loose .mid { translate: var(--o) 0 }
  .loose.a-left .end:first-child { flex: 0 0 auto } .loose.a-right .end.last { flex: 0 0 auto }
  .cell { position: relative; width: 48px; display: grid; place-items: center; flex: none }
  .slim { width: 26px; display: grid; place-items: center; flex: none }
  .time { display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 0 9px; white-space: nowrap }
  .peek { width: 5px; border-left: 1px solid currentColor; opacity: .35; margin-left: 4px }
  .pad { width: 6px; flex: none } .rest { width: 10px; flex: none }
  .upright .cell { width: auto; height: 46px } .upright .slim { width: auto; height: 24px }
  .upright .time { font-size: 11px; padding: 6px 0 } .upright .time span + span { display: none }
  .upright .pad { height: 6px } .upright .peek { width: auto; height: 5px; border: 0; border-top: 1px solid }
  .mark { position: absolute; bottom: 0; left: 50%; translate: -50% 0; background: var(--c) }
  .m-system { width: 40px; height: 2px } .m-underline { width: 16px; height: 2px; bottom: 3px; border-radius: 1px }
  .m-dot { width: 4px; height: 4px; border-radius: 50%; bottom: 3px } .m-bar { width: 26px; height: 3px }
  .m-glow { width: 24px; height: 8px; bottom: -2px; border-radius: 50%; filter: blur(3px) }
</style>
