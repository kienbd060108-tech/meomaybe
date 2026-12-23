<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { cap, uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { brush } from './ink'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const p = $derived(w.props)
</script>
{#if w.kind === 'image'}
  <figure class="img">{#if p.src}<svg viewBox="0 0 100 70" aria-hidden="true" style:width="calc({p.size || 320}px * var(--d))"><clipPath id="i{id}"><path d={brush(12, 40)} transform="scale(1 1.75)" /></clipPath><image href={asset(p.src)} width="100" height="70" preserveAspectRatio="xMidYMid slice" clip-path="url(#i{id})" /></svg>{:else}<p class="ha-ttl none">Chưa chọn ảnh</p>{/if}
    {#if p.caption || edit}<figcaption class="ha-ttl c"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'status'}
  <div class="st"><span class="ha-kj ha-hot" aria-hidden="true">心</span><div><p class="ha-ttl"><Edit value={p.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="ha-txt ha-dim">{cap(uptime())}</p></div></div>
{:else if w.kind === 'quote'}
  <!-- Japanese quotation corners, drawn, hugging the first and last line. -->
  <figure class="q"><blockquote class="ha-ttl"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu thoại" /></blockquote>{#if p.by || edit}<figcaption class="ha-txt ha-hot"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></figcaption>{/if}</figure>
{:else if w.kind === 'note'}
  <div class="slip"><span class="ha-kj" aria-hidden="true">覚書</span><p class="ha-txt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Viết gì đó" /></p></div>
{:else}<p class={w.cut === 1 ? 'ha-txt small' : 'ha-num huge'}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>{/if}
<style>
  p { text-wrap: balance; }
  figure, blockquote { margin: 0; }
  .img svg { display: block; }
  .c { font-size: calc(26px * var(--t)); margin-block-start: 6px; }
  .none { font-size: calc(40px * var(--d)); }
  .st { display: flex; align-items: center; gap: calc(16px * var(--d)); text-align: start; }
  .st .ha-kj { font-size: calc(92px * var(--d)); line-height: 1; }
  .st .ha-ttl { font-size: calc(46px * var(--d)); }
  .q { position: relative; padding: calc(26px * var(--d)) calc(34px * var(--d)); text-align: start; }
  .q::before, .q::after { content: ''; position: absolute; width: calc(26px * var(--d)); height: calc(54px * var(--d)); border: solid var(--accent); }
  .q::before { left: 0; top: 0; border-width: calc(7px * var(--d)) 0 0 calc(7px * var(--d)); }
  .q::after { right: 0; bottom: 0; border-width: 0 calc(7px * var(--d)) calc(7px * var(--d)) 0; }
  .q .ha-ttl { font-size: calc(42px * var(--d)); max-inline-size: 11em; }
  .q .ha-txt { margin-block-start: calc(8px * var(--d)); }
  .slip { position: relative; display: flex; align-items: flex-start; gap: calc(16px * var(--d)); width: max-content; writing-mode: horizontal-tb; text-align: start; color: #32222a; background: linear-gradient(100deg, #fffaf0, #f6ebdd); padding: calc(24px * var(--d)) calc(28px * var(--d)) calc(24px * var(--d)) calc(18px * var(--d)); box-shadow: 0 14px 28px -10px #0009; rotate: -1.6deg; }
  .slip .ha-kj { font-size: calc(30px * var(--d)); color: #c8324d; }
  .slip .ha-txt { font-size: calc(21px * var(--t)); max-width: 17em; }
  .huge { font-size: calc(140px * var(--d)); line-height: 1.16; text-box: normal; letter-spacing: -.03em; max-inline-size: 7em; }
  .small { font-size: calc(24px * var(--t)); max-inline-size: 24em; }
</style>
