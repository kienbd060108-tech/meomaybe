<script lang="ts">
  import { ui } from '../core.svelte'
  let ticked = $state(false)
  const d = $derived(ui.dialog!)
  function open(el: HTMLDialogElement) { el.showModal(); return () => el.close() }
</script>

<dialog {@attach open} oncancel={() => (ui.dialog = null)} aria-labelledby="dlg">
  <h2 id="dlg">{d.title}</h2>
  {#each d.body as p}<p>{p}</p>{/each}
  {#if d.tick}<label class="tick"><input type="checkbox" bind:checked={ticked} /><span>{d.tick}</span></label>{/if}
  <div class="ends">
    <button class="button" onclick={() => (ui.dialog = null)}>Thôi</button>
    <button class="button main" disabled={!!d.tick && !ticked} onclick={() => { const { run } = d; ui.dialog = null; run() }}>{d.yes}</button>
  </div>
</dialog>

<style>
  dialog { width: min(460px, calc(100vw - 48px)); padding: 22px 24px 20px; border: 0; border-radius: 8px; background: var(--s2); color: var(--ink); box-shadow: 0 0 0 1px var(--hair), 0 24px 60px #0007 }
  dialog::backdrop { background: rgb(8 9 11 / .6) }
  h2 { font-size: 15px; font-weight: 640; margin-bottom: 10px }
  p { margin-bottom: 9px; color: var(--ink2); line-height: 19px }
  .tick { display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; min-height: 28px }
  .tick input { width: 18px; height: 18px; margin: 0; accent-color: var(--accent); flex: none }
  .ends { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px }
</style>
