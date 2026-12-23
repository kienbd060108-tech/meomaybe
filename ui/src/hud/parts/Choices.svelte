<script lang="ts" generics="T extends { id: string; name: string }">
  import type { Snippet } from 'svelte'
  // A grid of small drawings to choose from. Arrow keys move, Enter chooses.
  let { label, items, value, onset, draw, columns = 4, ratio = 1.6, names = true, max = 0 }: {
    label: string; items: T[]; value: string | string[]; onset: (id: string) => void; draw: Snippet<[T]>; columns?: number; ratio?: number; names?: boolean; max?: number
  } = $props()
  const many = $derived(Array.isArray(value))
  const on = (id: string) => Array.isArray(value) ? value.includes(id) : value === id
  const first = $derived(items.find(i => on(i.id))?.id ?? items[0]?.id)
  function move(e: KeyboardEvent) {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[e.key]
    if (!d || e.altKey) return
    e.preventDefault()
    const all = [...(e.currentTarget as HTMLElement).querySelectorAll('button')]
    all[Math.min(all.length - 1, Math.max(0, all.indexOf(document.activeElement as HTMLButtonElement) + d))]?.focus()
  }
</script>

<div class="choices" role={many ? 'group' : 'radiogroup'} aria-label={label} tabindex="-1" style:--n={columns} style:max-height={max ? `${max}px` : undefined} onkeydown={move}>
  {#each items as it (it.id)}
    <button role={many ? 'checkbox' : 'radio'} aria-checked={on(it.id)} aria-label={it.name} title={names ? undefined : it.name} tabindex={it.id === first ? 0 : -1} onclick={() => onset(it.id)}>
      <span class="pic" style:aspect-ratio={ratio}>{@render draw(it)}</span>
      {#if names}<span class="name">{it.name}</span>{/if}
    </button>
  {/each}
</div>

<style>
  .choices { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 8px 8px; overflow-y: auto; padding: 3px; margin: -3px }
  button { display: grid; gap: 4px; align-content: start }
  .pic { position: relative; display: block; overflow: hidden; background: color-mix(in oklch, var(--s3), var(--s1) 55%); box-shadow: 0 0 0 0 var(--accent); transition: box-shadow .14s ease-out }
  .name { font-size: 11.5px; line-height: 14px; color: var(--ink2); text-align: center }
  button:hover .name { color: var(--ink) }
  [aria-checked='true'] .pic { box-shadow: 0 0 0 2px var(--accent) }
  [aria-checked='true'] .name { color: var(--ink); font-weight: 560 }
</style>
