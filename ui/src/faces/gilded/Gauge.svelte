<script lang="ts">
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { diamond, leaf, volute } from './orn'
  // A health bar: dark slot, liquid colour, a bright lip where it ends, gold fittings that hold it at both ends.
  let { value, width, thick = 10, hue }: { value: number | null; width: number; thick?: number; hue: string } = $props()
  const id = $props.id()
  const H = $derived(thick / 2), fill = $derived(Math.max(0, Math.min(1, value ?? 0)) * width)
  const end = $derived(volute({ x: -1, y: -H, a: -158, len: 27, k0: 1.4, k1: 17, w: 2.3 }) + volute({ x: -1, y: H, a: 158, len: 27, k0: -1.4, k1: -17, w: 2.3 }) + diamond(-3, 0, 8, H + 5) + leaf(-9, 0, 180, 25, .01, 6))
</script>
<Gold box="-36 {-H - 14} {width + 72} {thick + 28}" w={width + 72} h={thick + 28} >{#snippet children(metal)}
  <defs><linearGradient id="b{id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="color-mix(in oklab, {hue} 62%, #fff)" /><stop offset=".3" stop-color={hue} /><stop offset="1" stop-color="color-mix(in oklab, {hue} 48%, #000)" /></linearGradient></defs>
  <rect x="0" y={-H} {width} height={thick} fill="#070505" opacity=".82" />
  {#if fill > 0}<rect x="0" y={-H + 1} width={fill} height={thick - 2} fill="url(#b{id})" /><rect x={Math.max(0, fill - 2)} y={-H + 1} width="2" height={thick - 2} fill="#ffe9c9" opacity=".85" />{/if}
  <path d="M0 {-H - .8}H{width}M0 {H + .8}H{width}" stroke={metal} stroke-width="1.6" />
  <Metal d={end} fill={metal} /><g transform="translate({width} 0) scale(-1 1)"><Metal d={end} fill={metal} /></g>
{/snippet}</Gold>
