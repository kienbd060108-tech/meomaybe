<script lang="ts">
  // Text that can be typed into while the desktop is being edited; plain text the rest of the time.
  let { value, edit, onset, multi = false, hint = '' }: { value: string; edit: boolean; onset: (v: string) => void; multi?: boolean; hint?: string } = $props()
  let el = $state<HTMLElement>()
  const take = () => { const v = (el?.innerText ?? '').replace(/\n$/, ''); if (v !== value) onset(v) }
  function key(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.key === 'Escape' || (e.key === 'Enter' && !multi)) { e.preventDefault(); el?.blur() }
  }
</script>
{#if edit}<span bind:this={el} data-live contenteditable="plaintext-only" role="textbox" tabindex="0" aria-label={hint} data-hint={hint} spellcheck="false" onblur={take} onkeydown={key}>{value}</span>{:else}<span>{value}</span>{/if}
<style>
  span { white-space: pre-line; outline: none; }
  span[contenteditable] { cursor: text; min-width: 1ch; }
  span[contenteditable]:focus { background: color-mix(in srgb, currentColor 14%, transparent); }
  span[contenteditable]:empty::before { content: attr(data-hint); opacity: .6; }
</style>
