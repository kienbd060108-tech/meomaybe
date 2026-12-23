<script lang="ts">
  import { at, set } from '../core.svelte'
  let { ptr, label, options, value, onset, wide = false }: { ptr?: string; label: string; options: Record<string, string>; value?: string; onset?: (v: string) => void; wide?: boolean } = $props()
  const v = $derived(value ?? (ptr ? at(ptr) : ''))
  const keys = $derived(Object.keys(options))
  const pick = (k: string) => onset ? onset(k) : ptr && set(ptr, k)
  function move(e: KeyboardEvent) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d || e.altKey) return
    e.preventDefault()
    const i = (keys.indexOf(v) + d + keys.length) % keys.length
    pick(keys[i]);
    (e.currentTarget as HTMLElement).querySelectorAll('button')[i].focus()
  }
</script>

<div class={['line2', { wide }]}>
  <span class="name">{label}</span>
  <div class="segment" role="radiogroup" aria-label={label} tabindex="-1" onkeydown={move}>
    {#each keys as k (k)}<button role="radio" aria-checked={v === k} tabindex={v === k || (!keys.includes(v) && k === keys[0]) ? 0 : -1} onclick={() => pick(k)}>{options[k]}</button>{/each}
  </div>
</div>

<style>
  .line2 { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 10px; align-items: center }
  .wide { grid-template-columns: 1fr; gap: 6px }
  @container (max-width: 400px) { button { padding: 3px 2px; font-size: 12px } }
  .name { line-height: 16px }
  .segment { display: flex; background: var(--s3); border-radius: 6px; padding: 2px; gap: 2px }
  :global(.open) .segment { background: color-mix(in oklch, var(--s3), var(--s1) 55%) }
  button { flex: 1 1 auto; min-height: 26px; padding: 3px 5px; border-radius: 5px; white-space: nowrap; text-align: center; color: var(--ink2); line-height: 16px; transition: background .14s ease-out, color .14s ease-out }
  button:hover { color: var(--ink) }
  button[aria-checked='true'] { background: var(--s4); color: var(--ink); font-weight: 560 }
</style>
