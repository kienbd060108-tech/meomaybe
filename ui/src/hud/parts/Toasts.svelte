<script lang="ts">
  import { dismiss, ui, undo } from '../core.svelte'
  import Icon from './Icon.svelte'
  import { appear } from './motion'
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each ui.toasts as t (t.id)}
    <div class={['toast', { bad: t.bad }]} transition:appear>
      {#if t.bad}<Icon name="warning-circle" size={18} />{/if}
      <span>{t.text}</span>
      {#if t.undo}<button class="undo" onclick={() => { dismiss(t.id); void undo() }}>Hoàn tác</button>{/if}
      <button class="shut" aria-label="Đóng thông báo" onclick={() => dismiss(t.id)}><Icon name="x" size={14} /></button>
    </div>
  {/each}
</div>

<style>
  .toasts { position: absolute; left: 24px; bottom: calc(var(--strip) + 8px); display: grid; gap: 8px; z-index: 30; justify-items: start; max-width: min(560px, 60vw) }
  .toast { display: flex; align-items: center; gap: 12px; padding: 7px 8px 7px 14px; background: var(--ink); color: var(--s1); border-radius: 6px }
  .bad { background: color-mix(in oklch, var(--ink), var(--bad) 12%) }
  .undo { font-weight: 640; min-height: 28px; padding: 0 6px; text-decoration: underline; text-underline-offset: 3px }
  .shut { width: 28px; height: 28px; display: grid; place-items: center; opacity: .7 }
  .shut:hover { opacity: 1 }
  button:focus-visible { outline-color: var(--s1) }
</style>
