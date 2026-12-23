<script lang="ts">
  import { at, set } from '../core.svelte'
  import { defaultAt } from '../defaults'

  let { ptr, label, min = 0, max = 1, step = 0.01, unit = '%', value, def, onset, disabled = false, why = '' }: {
    ptr?: string; label: string; min?: number; max?: number; step?: number; unit?: string; value?: number; def?: number; onset?: (v: number) => void; disabled?: boolean; why?: string
  } = $props()

  const k = $derived(unit === '%' ? 100 : 1)
  const real = $derived((value ?? (ptr ? at(ptr) : 0) ?? 0) as number)
  // While a hand is on the slider or the caret in the box, answers from the core must not move it.
  let held = $state<number | null>(null)
  let draft = $state<string | null>(null)
  const v = $derived(held ?? real)
  const base = $derived(def ?? (ptr ? defaultAt(ptr) : undefined) as number | undefined)
  const digits = $derived(Math.max(0, -Math.floor(Math.log10(step * k) + 1e-9)))
  const shown = $derived((v * k).toLocaleString('vi-VN', { maximumFractionDigits: digits, useGrouping: false }))
  const where = (x: number) => `${Math.min(100, Math.max(0, ((x - min) / (max - min)) * 100))}%`

  const send = (x: number) => onset ? onset(x) : ptr && set(ptr, x)
  function slide(e: Event) { held = +(e.target as HTMLInputElement).value; send(held) }
  function commit() {
    if (draft === null) return
    const x = parseFloat(draft.replace(',', '.').replace(/[^\d.-]/g, '')) / k
    draft = null
    if (Number.isFinite(x)) send(Math.min(max, Math.max(min, x)))
  }
  const back = () => { held = null; if (base !== undefined) send(base) }
  function keys(e: KeyboardEvent) {
    const box = e.target as HTMLInputElement
    if (e.key === 'Enter') { commit(); box.select() }
    else if (e.key === 'Escape') { draft = null; box.blur(); e.stopPropagation() }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); draft = null; send(Math.min(max, Math.max(min, +(real + (e.key === 'ArrowUp' ? step : -step)).toFixed(5)))) }
  }
</script>

<div class={['slider', { disabled }]}>
  <span class="name">{label}</span>
  <span class="track" style:--p={where(v)}>
    {#if base !== undefined && !disabled}<i class="home" style:--n={(base - min) / (max - min)}></i>{/if}
    <input type="range" aria-label={label} title={disabled ? why : 'Nhấn đúp để về mặc định'} {min} {max} {step} value={v} {disabled} oninput={slide} onchange={() => (held = null)} onpointerup={() => (held = null)} ondblclick={back} />
  </span>
  <span class="number">
    <input type="text" inputmode="decimal" aria-label="{label}, nhập số" {disabled} value={draft ?? shown} onfocus={e => e.currentTarget.select()} oninput={e => (draft = e.currentTarget.value)} onblur={commit} onkeydown={keys} />
    <span class="unit">{unit}</span>
  </span>
</div>
{#if disabled && why}<p class="hint">{why}</p>{/if}

<style>
  .slider { display: grid; grid-template-columns: 104px minmax(60px, 1fr) 62px; align-items: center; gap: 10px; min-height: 28px }
  .name { line-height: 16px }
  .track { position: relative; height: 24px; display: grid }
  .track input { appearance: none; width: 100%; height: 24px; margin: 0; background: none; cursor: pointer; position: relative; border-radius: 6px }
  .track input::-webkit-slider-runnable-track { height: 2px; border-radius: 1px; background: linear-gradient(90deg, var(--ink2) var(--p), var(--s4) var(--p)) }
  :global(.open) .track input::-webkit-slider-runnable-track { background: linear-gradient(90deg, var(--ink2) var(--p), color-mix(in oklch, var(--s4), var(--ink3) 35%) var(--p)) }
  .track input::-webkit-slider-thumb { appearance: none; width: 14px; height: 14px; margin-top: -6px; border-radius: 50%; background: var(--ink); border: 0; transition: scale .14s ease-out }
  .track input:active::-webkit-slider-thumb { scale: 1.2 }
  .home { position: absolute; top: 4px; left: calc(7px + (100% - 14px) * var(--n, 0)); width: 1px; height: 5px; background: var(--ink3) }
  .number { display: flex; align-items: center; justify-content: flex-end; font-variant-numeric: tabular-nums; border-radius: 5px; height: 26px; padding-right: 5px; transition: background .14s ease-out }
  .number:hover, .number:focus-within { background: var(--s3) }
  :global(.open) .number:hover, :global(.open) .number:focus-within { background: var(--s4) }
  .number input { width: 100%; min-width: 0; height: 26px; background: none; border: 0; text-align: right; padding: 0; user-select: text }
  .number input:focus-visible { outline: none }
  .number:focus-within { box-shadow: inset 0 0 0 1px var(--accent) }
  .unit { color: var(--ink2); padding-left: 2px; font-size: 12px }
  .disabled { color: var(--ink3) }
  .disabled .unit { color: var(--ink3) }
  .disabled .track input { cursor: default }
  .disabled .track input::-webkit-slider-thumb { background: var(--ink3) }
</style>
