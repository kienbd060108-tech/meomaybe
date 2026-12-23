<script lang="ts">
  import type { Anchor } from '../../lib/gen/Anchor'
  import { anchors } from '../words'
  let { value, onset }: { value: Anchor; onset: (a: Anchor) => void } = $props()
  const all: Anchor[] = ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right']
  function move(e: KeyboardEvent) {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key]
    if (!d || e.altKey) return
    e.preventDefault()
    const i = all.indexOf(value) + d
    if (i < 0 || i > 8) return
    onset(all[i]);
    (e.currentTarget as HTMLElement).querySelectorAll('button')[i].focus()
  }
</script>

<div class="pad" role="radiogroup" aria-label="Neo vào đâu trên màn hình" tabindex="-1" onkeydown={move}>
  {#each all as a (a)}<button role="radio" aria-checked={value === a} aria-label={anchors[a]} title={anchors[a]} tabindex={value === a ? 0 : -1} onclick={() => onset(a)}><i></i></button>{/each}
</div>

<style>
  .pad { flex: none; display: grid; grid-template-columns: repeat(3, 1fr); width: 132px; aspect-ratio: 16 / 9.6; background: color-mix(in oklch, var(--s3), var(--s1) 60%); padding: 2px }
  button { display: grid; place-items: center; min-height: 24px }
  i { width: 5px; height: 5px; border-radius: 50%; background: var(--ink3); transition: background .14s ease-out }
  button:hover i { background: var(--ink) }
  [aria-checked='true'] i { width: 20px; height: 9px; border-radius: 0; background: var(--accent) }
</style>
