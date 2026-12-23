<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
  const [first, rest] = $derived.by(() => { const [a, ...b] = String(p.text ?? '').split('\n'); return [a, b.join('\n')] })
</script>
{#if w.kind === 'quote'}
  <figure class="quote">
    <blockquote class="ed-big"><i class="ed-fig" aria-hidden="true">“</i><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>
    {#if p.by || edit}<figcaption class="ed-txt"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></figcaption>{/if}
  </figure>
{:else if w.kind === 'image'}
  <figure class="print">
    {#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<p class="ed-big">Chưa chọn ảnh</p>{/if}
    {#if p.caption || edit}<figcaption class="ed-txt"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}
  </figure>
{:else if w.kind === 'note'}
  <div class="note"><p class="ed-big"><Edit value={first} {edit} onset={t => set({ text: rest ? `${t}\n${rest}` : t })} hint="Tựa" /></p>
    {#if rest || edit}<p class="ed-txt"><Edit value={rest} {edit} multi onset={t => set({ text: `${first}\n${t}` })} hint="Viết thêm" /></p>{/if}</div>
{:else}
  <p class={w.cut === 1 ? 'ed-txt small' : 'ed-big huge'}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{/if}
<style>
  p { text-wrap: balance; }
  figure, blockquote { margin: 0; }
  .huge { font-size: calc(150px * var(--d)); font-weight: 260; line-height: 1.12; max-inline-size: 11em; }
  .small { font-size: calc(24px * var(--t)); max-inline-size: 24em; }
  blockquote { text-wrap: balance; font-size: calc(56px * var(--d)); max-inline-size: 12em; font-weight: 300; line-height: 1.16; position: relative; padding-inline-start: .62em; }
  blockquote i { position: absolute; inset-inline-start: 0; inset-block-start: .3em; font-size: 1.9em; line-height: 1; font-style: normal; color: var(--accent); }
  .quote figcaption { margin: calc(12px * var(--t)) 0 0 calc(35px * var(--d)); }
  .print img { display: block; height: auto; max-height: 900px; object-fit: cover; }
  .print figcaption { margin-block-start: calc(10px * var(--t)); }
  .print .ed-big { font-size: calc(48px * var(--d)); }
  .note .ed-big { font-size: calc(48px * var(--d)); max-inline-size: 11em; }
  .note .ed-txt { margin-block-start: calc(8px * var(--t)); max-inline-size: 24em; }
</style>
