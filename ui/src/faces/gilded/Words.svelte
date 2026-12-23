<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import type { FaceProps } from '../kit/types'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { crest, diamond, divider, vine, volute } from './orn'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const p = $derived(w.props)
  // A lancet window: the only frame this family knows.
  const ARCH = 'M10 330V150C10 84 52 34 120 6C188 34 230 84 230 150V330Z'
</script>
{#if w.kind === 'image'}
  <figure class="gi" style:--s={(p.size || 320) / 240}>
    {#if p.src}<div class="arch"><svg viewBox="0 0 240 340" aria-hidden="true"><defs><clipPath id="a{id}"><path d={ARCH} /></clipPath></defs><image href={asset(p.src)} width="240" height="340" preserveAspectRatio="xMidYMid slice" clip-path="url(#a{id})" /></svg>
      <Gold box="-10 -40 260 390" w={0} h={0}>{#snippet children(metal)}<path d={ARCH} fill="none" stroke={metal} stroke-width="4" /><path d="M3 334V148C3 78 48 26 120 -4C192 26 237 78 237 148V334" fill="none" stroke={metal} stroke-width="1.2" /><g transform="translate(120 4) scale(.42)"><Metal d={crest()} fill={metal} /></g><Metal d={`M0 330H240L246 342H-6Z`} fill={metal} />{/snippet}</Gold></div>
    {:else}<p class="gi-goth none">Chưa chọn ảnh</p>{/if}
    {#if p.caption || edit}<figcaption class="gi-body gi-it"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}
  </figure>
{:else if w.kind === 'quote'}
  <figure class="gi quote">
    <Gold box="-60 -26 120 44" w={150} h={55}>{#snippet children(metal)}<Metal d={volute({ x: 6, y: 6, a: -24, len: 78, k0: 1, k1: 12, w: 3.8, leaves: 3, size: 17 }) + volute({ x: -6, y: 6, a: -156, len: 78, k0: -1, k1: -12, w: 3.8, leaves: 3, size: 17 }) + diamond(0, 2, 6, 14)} fill={metal} />{/snippet}</Gold>
    <blockquote class="gi-body gi-it"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>
    {#if p.by || edit}<figcaption class="gi-caps gi-gold"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></figcaption>{/if}
  </figure>
{:else if w.kind === 'note'}
  <div class="gi note"><p class="gi-body gi-it"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Viết gì đó" /></p>
    <Gold box="-4 -26 330 52" w={330} h={52}>{#snippet children(metal)}<Metal d={vine(310, 8)} fill={metal} />{/snippet}</Gold></div>
{:else if w.cut === 1}<p class="gi gi-body small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}
  <div class="gi huge"><p class="gi-goth"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
    <Gold box="-300 -22 600 44" w={600} h={44}>{#snippet children(metal)}<Metal d={divider(292)} fill={metal} />{/snippet}</Gold></div>
{/if}
<style>
  p { text-wrap: balance; }
  figure, blockquote { margin: 0; }
  .arch { position: relative; width: calc(240px * var(--s) * var(--d)); height: calc(340px * var(--s) * var(--d)); margin-top: calc(40px * var(--s) * var(--d)); }
  .arch > :global(svg) { position: absolute; }
  .arch > :global(svg:first-child) { inset: 0; }
  .arch > :global(.gold) { left: calc(-10px * var(--s) * var(--d)); top: calc(-40px * var(--s) * var(--d)); width: calc(260px * var(--s) * var(--d)) !important; height: calc(390px * var(--s) * var(--d)) !important; }
  figcaption { margin-block-start: calc(14px * var(--t)); }
  .none { font-size: calc(56px * var(--d)); }
  .quote { display: grid; justify-items: var(--al); }
  .quote blockquote { text-wrap: balance; font-size: calc(36px * var(--d)); line-height: 1.22; max-inline-size: 13em; margin-block-start: calc(10px * var(--d)); }
  .quote figcaption { margin-block-start: calc(8px * var(--d)); }
  .note p { font-size: calc(28px * var(--t)); max-inline-size: 15em; line-height: 1.26; margin-block-end: calc(6px * var(--d)); }
  .small { font-size: calc(28px * var(--t)); max-inline-size: 22em; }
  .huge { display: grid; justify-items: var(--al); gap: calc(10px * var(--d)); }
  .huge .gi-goth { font-size: calc(168px * var(--d)); max-inline-size: 8em; line-height: 1.06; }
</style>
