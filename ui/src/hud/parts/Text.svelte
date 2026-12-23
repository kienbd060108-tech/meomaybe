<script lang="ts">
  import { at, set } from '../core.svelte'
  let { ptr, label, long = false, hint = '', value, onset, type = 'text' }: { ptr?: string; label: string; long?: boolean; hint?: string; value?: string; onset?: (v: string) => void; type?: string } = $props()
  const real = $derived(String(value ?? (ptr ? at(ptr) : '') ?? ''))
  let draft = $state<string | null>(null)
  const put = (s: string) => { draft = s; if (onset) onset(s); else if (ptr) set(ptr, s) }
</script>

<label class="text">
  <span>{label}</span>
  {#if long}<textarea class="field" rows="3" placeholder={hint} value={draft ?? real} oninput={e => put(e.currentTarget.value)} onblur={() => (draft = null)}></textarea>
  {:else}<input class="field" {type} placeholder={hint} value={draft ?? real} oninput={e => put(e.currentTarget.value)} onblur={() => (draft = null)} />{/if}
</label>

<style>
  .text { display: grid; gap: 5px }
  textarea { resize: vertical; min-height: 58px; line-height: 18px }
</style>
