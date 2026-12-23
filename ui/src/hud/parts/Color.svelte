<script lang="ts">
  import { app, } from '../../lib/state.svelte'
  import { at, item, set } from '../core.svelte'
  // Colours come from the picture first; the last well opens the system picker. `auto` names what an empty value means.
  let { ptr, label, value, onset, auto = '' }: { ptr?: string; label: string; value?: string; onset?: (v: string) => void; auto?: string } = $props()
  const v = $derived(((value ?? (ptr ? at(ptr) : '')) || '') as string)
  const p = $derived(app.snap!.look.palette)
  const wells = $derived([...new Set([p.accent, p.accent2, ...(item(app.snap!.look.wallpaper.item)?.palette ?? []), '#ffffff', '#101216'].map(c => c.toLowerCase()))].slice(0, 7))
  const put = (c: string) => onset ? onset(c) : ptr && set(ptr, c)
  let draft = $state<string | null>(null)
  function typed() {
    const c = draft?.trim().replace(/^#?/, '#').toLowerCase()
    draft = null
    if (c && /^#([\da-f]{3}|[\da-f]{6})$/.test(c)) put(c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c)
  }
</script>

<div class="color" role="group" aria-label={label}>
  <span class="name">{label}</span>
  <div class="wells">
    {#if auto}<button class="auto" aria-pressed={!v} onclick={() => put('')}>{auto}</button>{/if}
    {#each wells as c (c)}<button class="well" style:--c={c} aria-label="Màu {c}" aria-pressed={v.toLowerCase() === c} onclick={() => put(c)}></button>{/each}
    <label class={['well more', { own: v && !wells.includes(v.toLowerCase()) }]} style:--c={v || p.accent} title="Chọn màu khác"><input type="color" aria-label="{label}, màu khác" value={v || p.accent} oninput={e => put(e.currentTarget.value)} /></label>
    <input class="hex" aria-label="{label}, mã màu" value={draft ?? v} placeholder="mã màu" maxlength="7" onfocus={e => e.currentTarget.select()} oninput={e => (draft = e.currentTarget.value)} onblur={typed} onkeydown={e => e.key === 'Enter' && typed()} />
  </div>
</div>

<style>
  .color { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 4px 10px; align-items: center }
  .name { line-height: 16px }
  .wells { display: flex; flex-wrap: wrap; align-items: center; gap: 2px }
  .well { width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; position: relative }
  .well::before { content: ''; width: 16px; height: 16px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 26%, transparent); transition: scale .14s ease-out }
  .well:hover::before { scale: 1.15 }
  .well[aria-pressed='true']::after, .own::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--accent) }
  .more::before { border-radius: 4px }
  .more.own::after { border-radius: 7px }
  .more input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer }
  .more:focus-within { outline: 2px solid var(--accent); border-radius: 7px }
  .auto { min-height: 24px; padding: 2px 8px; border-radius: 5px; font-size: 12px; color: var(--ink2) }
  .auto:hover { color: var(--ink) }
  .auto[aria-pressed='true'] { background: var(--s4); color: var(--ink) }
  .hex { width: 68px; height: 24px; background: none; border: 0; border-radius: 4px; padding: 0 5px; font-size: 12px; color: var(--ink2); font-variant-numeric: tabular-nums; user-select: text }
  .hex:hover, .hex:focus { background: var(--s4); color: var(--ink) }
  @container (max-width: 400px) { .color { grid-template-columns: 84px minmax(0, 1fr) } .well:nth-of-type(n + 6):not(.more, [aria-pressed='true']) { display: none } }
  .hex::placeholder { color: var(--ink3) }
</style>
