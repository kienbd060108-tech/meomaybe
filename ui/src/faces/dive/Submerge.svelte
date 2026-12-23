<script lang="ts">
  import type { Snippet } from 'svelte'
  // Words standing in water. Above the line they are themselves; below it a second copy, bent sideways and tinted,
  // is what the eye would see through the surface. `level` 0..1 from the foot of the text.
  let { text, size, level, children }: { text: string; size: number; level: number; children?: Snippet } = $props()
  const N = 36
  const wave = $derived(Array.from({ length: N + 1 }, (_, i): [number, number] => [i / N * 100, 100 - level * 100 + 1.7 * Math.sin(i / N * 9.4 + 1) + .9 * Math.sin(i / N * 21)]))
  const line = $derived(wave.map(p => `${p[0].toFixed(1)}% ${p[1].toFixed(1)}%`).join(','))
</script>
<div class="di sub" style:font-size="calc({size}px * var(--d))">
  <p class="di-ttl" style:clip-path="polygon(0 -40%, 100% -40%, {line.split(',').reverse().join(',')})">{#if children}{@render children()}{:else}{text}{/if}</p>
  <p class="di-ttl wet" aria-hidden="true" data-copy style:clip-path="polygon({line}, 100% 140%, 0 140%)">{text}</p>
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={'M' + wave.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L')} fill="none" stroke="var(--accent)" stroke-width="2.4" vector-effect="non-scaling-stroke" /></svg>
</div>
<style>
  .sub { display: grid; position: relative; width: max-content; padding-inline: .28em; writing-mode: horizontal-tb; }
  p { grid-area: 1 / 1; font-size: 1em; font-weight: 700; line-height: 1.16; letter-spacing: -.045em; white-space: pre-line; font-variant-numeric: tabular-nums; margin-inline: -.28em; padding-inline: .28em; }
  .wet { color: color-mix(in oklab, var(--accent) 72%, var(--ink)); transform: translateX(.045em) scaleX(1.012); }
  svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }
</style>
