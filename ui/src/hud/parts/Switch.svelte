<script lang="ts">
  import { at, set } from '../core.svelte'
  let { ptr, label, hint = '', value, onset, bare = false, disabled = false }: { ptr?: string; label: string; hint?: string; value?: boolean; onset?: (v: boolean) => void; bare?: boolean; disabled?: boolean } = $props()
  const v = $derived(!!(value ?? (ptr ? at(ptr) : false)))
</script>

<button class={['switch', { bare }]} role="switch" aria-checked={v} aria-label={bare ? label : undefined} {disabled} onclick={() => onset ? onset(!v) : ptr && set(ptr, !v)}>
  {#if !bare}<span class="text"><span>{label}</span>{#if hint}<span class="hint">{hint}</span>{/if}</span>{/if}
  <i class="track"><i class="knob"></i></i>
</button>

<style>
  .switch { width: 100%; min-height: 28px; display: flex; align-items: center; justify-content: space-between; gap: 14px }
  .bare { width: auto }
  .text { display: grid }
  .track { flex: none; width: 34px; height: 20px; border-radius: 10px; background: var(--s4); display: block; padding: 3px; transition: background .14s ease-out }
  :global(.open) .track { background: color-mix(in oklch, var(--s4), var(--ink3) 30%) }
  .knob { display: block; width: 14px; height: 14px; border-radius: 50%; background: var(--ink); transition: translate .14s ease-out, background .14s ease-out }
  [aria-checked='true'] .track { background: var(--accent) }
  [aria-checked='true'] .knob { translate: 14px 0; background: var(--on-accent) }
  .switch:disabled { color: var(--ink3) }
  .switch:disabled .track { opacity: .5 }
</style>
