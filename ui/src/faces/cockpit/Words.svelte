<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import type { FaceProps } from '../kit/types'
  import Marks from './Marks.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
</script>
{#if w.kind === 'image'}
  <figure class="img"><div>{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<p class="ck-ttl none">Chưa chọn ảnh</p>{/if}<Marks gap={12} arm={26} /></div>
    {#if p.caption || edit}<figcaption class="ck-txt"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'text'}
  <p class={w.cut === 1 ? 'ck-txt small' : 'ck-ttl huge'}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}
  <div class="bar"><i></i><div><p class={w.kind === 'quote' ? 'ck-ttl q' : 'ck-txt n'}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Viết gì đó" /></p>
    {#if w.kind === 'quote' && (p.by || edit)}<p class="ck-txt ck-hot"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></p>{/if}</div></div>
{/if}
<style>
  p { text-wrap: balance; }
  figure { margin: calc(12px * var(--d)); }
  .img > div { position: relative; width: max-content; }
  img { display: block; height: auto; }
  figcaption { margin-block-start: calc(22px * var(--d)); }
  .none { font-size: calc(44px * var(--d)); padding: calc(12px * var(--d)); }
  .huge { font-stretch: 125%; font-weight: 800; font-size: calc(138px * var(--d)); letter-spacing: -.03em; max-inline-size: 8em; line-height: 1.12; }
  .small { font-size: calc(24px * var(--t)); max-inline-size: 24em; }
  .bar { display: flex; gap: calc(18px * var(--d)); text-align: start; }
  .bar > i { inline-size: calc(6px * var(--d)); background: var(--accent); margin-block: .32em; }
  .q { font-size: calc(48px * var(--d)); max-inline-size: 11em; margin-block-end: calc(6px * var(--d)); }
  .n { font-size: calc(23px * var(--t)); max-inline-size: 18em; }
</style>
