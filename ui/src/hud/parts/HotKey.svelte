<script lang="ts">
  import { at, act } from '../core.svelte'
  let { ptr, label }: { ptr: string; label: string } = $props()
  let hearing = $state(false), note = $state('')
  const v = $derived(at(ptr) as string)
  const names: Record<string, string> = { ' ': 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' }
  async function down(e: KeyboardEvent) {
    if (!hearing || e.key === 'Tab') return
    e.preventDefault(); e.stopPropagation()
    if (e.key === 'Escape') { hearing = false; note = ''; return }
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return
    const key = e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : names[e.key] ?? e.key
    if (!e.ctrlKey && !e.altKey && !/^F\d+$/.test(key)) { note = 'Cần kèm Ctrl hoặc Alt, nếu không bạn sẽ không gõ được phím này nữa.'; return }
    const combo = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', key].filter(Boolean).join('+')
    if (combo === 'Ctrl+Shift+E') { note = 'Ctrl+Shift+E đang được AMD Adrenalin dùng. Chọn tổ hợp khác.'; return }
    hearing = false; note = ''
    await act('patch', { ptr, value: combo }, `Phím tắt mới: ${combo}.`)
  }
</script>

<div class="hot">
  <span>{label}</span>
  <button class={['button', { hearing }]} aria-label="{label}: {v}. Bấm rồi nhấn tổ hợp phím mới" onclick={() => { hearing = !hearing; note = '' }} onkeydown={down} onblur={() => (hearing = false)}>
    {#if hearing}Nhấn tổ hợp phím…{:else}{#each v.split('+') as k}<kbd>{k}</kbd>{/each}{/if}
  </button>
</div>
{#if note}<p class="hint">{note}</p>{:else if hearing}<p class="hint">Esc để giữ phím cũ.</p>{/if}

<style>
  .hot { display: flex; justify-content: space-between; align-items: center; gap: 10px }
  .hearing { box-shadow: inset 0 0 0 2px var(--accent) }
  kbd { font: inherit; font-size: 12px }
  kbd + kbd::before { content: '+'; color: var(--ink3); padding-right: 7px }
</style>
