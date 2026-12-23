<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Paper from './Paper.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
</script>
{#if w.kind === 'image'}
  <Paper tape tilt={-2}><figure>{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<p class="ca-hand none">Chưa chọn ảnh</p>{/if}
    {#if p.caption || edit}<figcaption class="ca-hand"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure></Paper>
{:else if w.kind === 'status'}
  <div class="ca st"><p class="ca-dymo"><Edit value={p.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="ca-hand">{uptime()}</p></div>
{:else if w.kind === 'quote'}
  <Paper torn tape tilt={-1.2}><blockquote class="ca-hand"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>{#if p.by || edit}<p class="ca-slab by"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></p>{/if}</Paper>
{:else if w.kind === 'note'}
  <Paper lined tape tilt={1}><p class="ca-hand nt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Ghi" /></p></Paper>
{:else if w.cut === 1}<p class="ca ca-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<!-- Letters scissored out of paper: a wide paper margin under the ink, one shape for the whole word. -->
  <div class="ca cut"><p class="ca-hand back" aria-hidden="true" data-copy>{p.text ?? ''}</p><p class="ca-hand"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p></div>{/if}
<style>
  figure, blockquote { margin: 0; }
  img { display: block; } figcaption { font-size: calc(27px * var(--d)); margin-top: calc(14px * var(--d)); }
  .none { font-size: calc(34px * var(--d)); padding: calc(40px * var(--d)) calc(20px * var(--d)); }
  .st { display: grid; gap: calc(14px * var(--d)); justify-items: start; } .st .ca-dymo { font-size: calc(56px * var(--d)); } .st .ca-hand { font-size: calc(23px * var(--t)); }
  blockquote { font-size: calc(42px * var(--d)); max-inline-size: 11.5em; text-wrap: balance; } .by { font-size: calc(23px * var(--t)); color: var(--mark); margin-top: calc(14px * var(--d)); }
  .nt { font-size: calc(29px * var(--d)); max-inline-size: 15em; line-height: calc(46px * var(--d)); background: repeating-linear-gradient(#0000 0 calc(46px * var(--d) - 1px), #2b315438 calc(46px * var(--d) - 1px) calc(46px * var(--d))); }
  .small { font-size: calc(28px * var(--t)); max-inline-size: 22em; text-wrap: balance; }
  .cut { display: grid; width: max-content; padding: .1em; font-size: calc(150px * var(--d)); filter: drop-shadow(0 calc(2px * var(--d)) calc(1px * var(--d)) #0005) drop-shadow(0 calc(10px * var(--d)) calc(9px * var(--d)) #0007); }
  .cut p { grid-area: 1 / 1; font-size: 1em; font-weight: 780; color: var(--mark); white-space: pre-line; padding-inline: .1em; } .cut .back { color: var(--paper); -webkit-text-stroke: .2em var(--paper); stroke-linejoin: round; }
</style>
