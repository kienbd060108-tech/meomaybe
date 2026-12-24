<script lang="ts">
  import { tick, type Snippet } from 'svelte'
  import { changed, reset, ui } from '../core.svelte'
  import Icon from './Icon.svelte'
  import { unfold } from './motion'

  // One line of the inspector. Closed it says its value in words; only one is open at a time.
  let { id, title, value = '', keys = [], children }: { id: string; title: string; value?: string; keys?: string[]; children: Snippet } = $props()
  const open = $derived(ui.row === id)
  const dirty = $derived(open && keys.some(changed))
  let el: HTMLElement, tall = $state(0)
  // Also when the row grows: a switch turned on at the bottom must not open its settings out of sight.
  $effect(() => {
    if (open && tall) void tick().then(() => setTimeout(() => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 230))
  })
</script>

<section class={['row', { open, flash: ui.flash === id }]} bind:this={el} data-row={id}>
  <div class="head">
    <button class="toggle" aria-expanded={open} onclick={() => (ui.row = open ? null : id)}>
      <span class="title">{title}</span>
      <span class="value">{open ? '' : value}</span>
      <span class="caret"><Icon name="caret-down" size={12} /></span>
    </button>
    {#if dirty}<button class="link again" onclick={() => reset(keys, title.toLowerCase())}>Đặt lại</button>{/if}
  </div>
  {#if open}<div class="body" transition:unfold><div class="stack inner" bind:offsetHeight={tall}>{@render children()}</div></div>{/if}
</section>

<style>
  .row { border-top: 1px solid var(--hair); position: relative; transition: background .14s ease-out }
  .row:last-of-type { border-bottom: 1px solid var(--hair) }
  .open { background: var(--s3) }
  .head { position: relative }
  .toggle { width: 100%; min-height: 40px; padding: 8px 20px; display: grid; grid-template-columns: auto minmax(0, 1fr) 12px; gap: 14px; align-items: center }
  .toggle:focus-visible { outline-offset: -2px }
  .title { white-space: nowrap }
  .open .title { font-weight: 600 }
  .value { text-align: right; color: var(--ink2); line-height: 16px; text-wrap: balance }
  .caret { color: var(--ink3); transition: rotate .22s var(--ease); display: grid }
  .open .caret { rotate: 180deg }
  .toggle:hover .caret, .toggle:hover .value { color: var(--ink) }
  .again { position: absolute; right: 44px; top: 8px }
  .inner { padding: 2px 20px 18px }
  .flash::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 3px; background: var(--accent) }
</style>
