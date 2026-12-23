<script lang="ts">
  import type { Snippet } from 'svelte'
  import { act } from '../core.svelte'
  import Switch from '../parts/Switch.svelte'
  // The inspector: name of the thing, the few controls that matter most, then closed rows.
  let { title, note = '', on, switchLabel = '', main, rows, resets, resetName = '', lead }: {
    title: string; note?: string; on?: string; switchLabel?: string; main?: Snippet; rows?: Snippet; resets?: string; resetName?: string; lead?: Snippet
  } = $props()
</script>

<div class="pane">
  <header>
    {@render lead?.()}
    <div class="line top">
      <h1 class="fill">{title}</h1>
      {#if on}<Switch bare label={switchLabel || `Bật ${title}`} ptr={on} />{/if}
    </div>
    {#if note}<p class="hint">{note}</p>{/if}
  </header>
  {#if main}<div class="stack main">{@render main()}</div>{/if}
  {@render rows?.()}
  {#if resets}<footer><button class="link" onclick={() => act('reset', { section: resets }, `Đã đặt lại ${resetName}.`, true)}>Đặt lại {resetName}</button></footer>{/if}
</div>

<style>
  .pane { padding: 20px 0 24px }
  header { padding: 0 20px 14px; display: grid; gap: 4px }
  h1 { font-size: 15px; line-height: 20px; font-weight: 640; overflow-wrap: anywhere }
  .top { min-height: 24px }
  .main { padding: 0 20px 18px }
  footer { padding: 14px 20px 0 }
</style>
