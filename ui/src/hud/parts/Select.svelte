<script lang="ts">
  import { at, set } from '../core.svelte'
  let { ptr, label, options, value, onset, bare = false }: { ptr?: string; label: string; options: Record<string, string>; value?: string; onset?: (v: string) => void; bare?: boolean } = $props()
  const v = $derived(String(value ?? (ptr ? at(ptr) : '') ?? ''))
</script>

<label class={['select', { bare }]}>
  <span class={{ sr: bare }}>{label}</span>
  <select class="field" value={v} onchange={e => onset ? onset(e.currentTarget.value) : ptr && set(ptr, e.currentTarget.value)}>
    {#each Object.entries(options) as [k, name] (k)}<option value={k}>{name}</option>{/each}
  </select>
</label>

<style>
  .select { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 10px; align-items: center }
  .bare { display: block }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) }
  select { cursor: pointer; text-overflow: ellipsis }
  option { background: var(--s3); color: var(--ink) }
</style>
