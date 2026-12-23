<script lang="ts">
  import { untrack } from 'svelte'
  // One split flap. At rest it is a single tile with its letter; only while it turns does it become four half
  // tiles. On the way to a new letter two coloured blanks go by, `quick` leaves them out (digits that count seconds).
  let { ch, wait = 0, quick = false, dim = false }: { ch: string; wait?: number; quick?: boolean; dim?: boolean } = $props()
  const RED = '\u0001', BLUE = '\u0002'
  let chain = $state.raw<string[]>([]), step = $state(0)
  let last = untrack(() => ch)
  $effect.pre(() => {
    const to = ch
    if (to === last) return
    untrack(() => { chain = quick ? [chain[step] ?? last, to] : [chain[step] ?? last, RED, BLUE, to]; step = 0 })
    last = to
  })
  const next = () => { if (step + 2 < chain.length) step++; else { chain = []; step = 0 } }
  const show = (c: string) => c === RED || c === BLUE ? '' : c
</script>
<span class={['cell', { dim }]} style:--wait="{step ? 0 : wait}ms">
  {#if chain.length}{const a = $derived(chain[step]), b = $derived(chain[step + 1])}
    {#key step}
      <i class={['t up', { red: b === RED, blue: b === BLUE }]} data-roll aria-hidden="true">{show(b)}</i><i class={['t lo', { red: a === RED, blue: a === BLUE }]} data-roll aria-hidden="true">{show(a)}</i>
      <i class={['t up fall', { red: a === RED, blue: a === BLUE }]} data-roll aria-hidden="true">{show(a)}</i><i class={['t lo land', { red: b === RED, blue: b === BLUE }]} data-roll aria-hidden="true" onanimationend={next}>{show(b)}</i>
    {/key}
  {:else}<i class="t">{ch}</i>{/if}
</span>
<style>
  .cell { position: relative; display: grid; flex: none; min-width: var(--cw); height: var(--ch); writing-mode: horizontal-tb; color: var(--chalk); border-radius: .05em;
    box-shadow: 0 0 0 .022em var(--deep), 0 .03em 0 .012em #3a3c41, 0 .055em 0 .012em var(--deep); }
  .t { grid-area: 1 / 1; position: relative; display: grid; justify-items: center; align-items: center; padding: var(--drop) .05em 0; font: 600 1em/1 var(--font, 'Barlow Condensed'), 'Barlow Condensed', sans-serif; white-space: pre; border-radius: .05em; font-variant-numeric: tabular-nums;
    background: linear-gradient(color-mix(in oklab, var(--tile) 84%, #fff), var(--tile) 12% 46%, color-mix(in oklab, var(--tile) 88%, #000) 50%, color-mix(in oklab, var(--tile) 62%, #000) 50%, color-mix(in oklab, var(--tile) 90%, #000) 62%, var(--tile)); }
  /* The gap between the halves, its lit lower lip, and the two hinge pins. */
  .t::after { content: ''; position: absolute; inset: 0; background:
    linear-gradient(#0a0a0b, #0a0a0b) 0 50% / .045em .17em no-repeat, linear-gradient(#0a0a0b, #0a0a0b) 100% 50% / .045em .17em no-repeat,
    linear-gradient(#0000 calc(50% - max(.6px, .012em)), #08080a calc(50% - max(.6px, .012em)) calc(50% + max(.6px, .012em)), #ffffff24 calc(50% + max(.6px, .012em)) calc(50% + max(1.4px, .024em)), #0000 0); }
  .up { clip-path: inset(0 0 50% 0); } .lo { clip-path: inset(50% 0 0 0); }
  .fall { animation: fall .085s ease-in var(--wait) both; }
  .land { animation: land .085s ease-out calc(var(--wait) + .085s) both; }
  .red { background: linear-gradient(#fff3, #0000 50%, #0004 50%, #0000 70%), var(--accent); } .blue { background: linear-gradient(#fff3, #0000 50%, #0004 50%, #0000 70%), var(--accent2); }
  .dim .t { color: #8f8c83; }
  @keyframes fall { from { transform: perspective(6em) rotateX(0); } to { transform: perspective(6em) rotateX(-90deg); filter: brightness(.6); } }
  @keyframes land { from { transform: perspective(6em) rotateX(90deg); filter: brightness(1.5); } to { transform: perspective(6em) rotateX(0); } }
  @media (prefers-reduced-motion: reduce) { .fall, .land { animation-duration: 1ms; } }
</style>
