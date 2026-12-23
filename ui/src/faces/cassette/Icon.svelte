<script lang="ts">
  // Felt-pen weather, the way it gets doodled in a margin.
  let { of, night = false }: { of: string; night?: boolean } = $props()
  const CLOUD = 'M20 66C8 66 6 50 18 47C16 32 36 24 45 35C53 22 76 28 74 44C88 43 90 64 76 66Z'
  const SUN = 'M50 30C62 29 70 38 70 50C70 63 61 71 49 70C37 69 30 61 31 49C32 38 39 31 50 30Z', RAYS = 'M50 8L51 20M50 80L49 92M8 50L20 51M80 49L92 50M20 21L29 29M71 71L80 79M79 20L71 28M29 71L21 80'
  const MOON = 'M58 14C36 18 26 38 34 56C42 74 64 78 78 66C58 66 46 52 48 36C49 26 53 19 58 14Z'
  const has = $derived({ sun: of === 'clear' || of === 'partly', cloud: of !== 'clear', wet: ['rain', 'showers', 'drizzle', 'storm', 'sleet'].includes(of), snow: of === 'snow' || of === 'sleet', fog: of === 'fog' })
</script>
<svg class="ca-svg" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
  {#if has.sun}<g transform={has.cloud ? 'translate(42 -4) scale(.56)' : ''}>{#if night}<path d={MOON} fill="var(--lamp, var(--accent))" />{:else}<path d={SUN} fill="var(--lamp, var(--accent))" /><path d={RAYS} />{/if}</g>{/if}
  {#if has.cloud}<g transform={has.wet || has.snow ? 'translate(0 -12)' : has.sun ? 'translate(0 8)' : ''}><path d={CLOUD} fill="var(--fluff, #fffaf0)" /></g>{/if}
  {#if has.wet}<path d="M30 68L25 80M49 68L43 84M68 68L63 80" />{/if}{#if has.snow}<path d="M28 78H36M32 74V82M54 84H62M58 80V88" />{/if}{#if of === 'storm'}<path d="M52 60L42 76H54L46 92" />{/if}{#if has.fog}<path d="M14 80Q32 73 50 80T86 79M24 92Q40 86 56 92T80 91" />{/if}{#if of === 'unknown'}<path d="M30 84H70" />{/if}
</g></svg>
<style> svg { width: 100%; height: 100%; } </style>
