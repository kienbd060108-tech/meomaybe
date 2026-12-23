<script lang="ts">
  import Edit from '../kit/Edit.svelte'
  import type { FaceProps } from '../kit/types'
  import Halftone from './Halftone.svelte'
  import Px from './Px.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
  const MARK = ['##.##', '##.##', '.#..#', '#..#.']
</script>
{#if w.kind === 'image'}
  <figure>{#if p.src}<Halftone src={p.src} n={Math.round((p.size || 320) / 6.4)} size={p.size || 320} />{:else}<p class="dm dm-m">Chưa chọn ảnh</p>{/if}
    {#if p.caption || edit}<figcaption class="dm dm-s"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'quote'}
  <figure><Px rows={MARK} pitch={13} unlit={false} /><blockquote class="dm q"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>
    {#if p.by || edit}<figcaption class="dm dm-s dm-dim"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></figcaption>{/if}</figure>
{:else}
  <p class={['dm', w.kind === 'note' ? 'note' : w.cut === 1 ? 'small' : 'huge']}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{/if}
<style>
  p { text-wrap: balance; }
  figure { margin: 0; }
  figcaption { margin-block-start: calc(14px * var(--t)); }
  .q { font-size: calc(54px * var(--d)); max-inline-size: 11em; margin: calc(20px * var(--d)) 0 0; }
  .huge { font-size: calc(170px * var(--d)); max-inline-size: 8em; line-height: 1.1; }
  .small { font-size: calc(32px * var(--t)); max-inline-size: 20em; }
  /* A note is torn off a strip of dots. */
  .note { font-size: calc(33px * var(--t)); max-inline-size: 15em; line-height: 1.2; padding-inline-start: calc(30px * var(--d)); background: radial-gradient(circle, var(--accent) 32%, transparent 38%) 0 .3em / calc(12px * var(--d)) calc(12px * var(--d)) repeat-y; }
  :global(.vertical) .note { background-repeat: repeat-x; background-position: .3em 0; }
</style>
