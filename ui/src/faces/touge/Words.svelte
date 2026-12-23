<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Decal from './Decal.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
</script>
{#if w.kind === 'image'}
  <figure class="tg pic">{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<p class="tg-ttl none">Chưa chọn ảnh</p>{/if}
    {#if p.caption || edit}<figcaption class="tg-txt"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'status'}
  <div class="tg st"><Decal size={74} text={p.text ?? ''}><Edit value={p.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></Decal><p class="tg-txt">{uptime()}</p></div>
{:else if w.kind === 'quote'}
  <figure class="tg q"><blockquote class="tg-ttl"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>{#if p.by || edit}<figcaption class="tg-txt tg-hot"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></figcaption>{/if}</figure>
{:else if w.kind === 'note'}
  <!-- Masking tape with marker on it, the way a mechanic leaves a message. -->
  <div class="tg tape">{#each String(p.text ?? '').split('\n') as t, i}<p class="tg-txt"><Edit value={t} {edit} onset={v => set({ text: String(p.text ?? '').split('\n').map((x, n) => n === i ? v : x).join('\n') })} hint="Ghi" /></p>{/each}</div>
{:else if w.cut === 1}<p class="tg tg-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<div class="tg big"><Decal size={150} stripes text={p.text ?? ''}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></Decal></div>{/if}
<style>
  p { text-wrap: balance; }
  figure, blockquote { margin: 0; }
  .pic { background: #f7f6f1; color: #14161a; padding: calc(14px * var(--d)) calc(14px * var(--d)) calc(18px * var(--d)); width: max-content; box-shadow: 0 16px 30px -10px #000b; }
  .pic img { display: block; }
  figcaption { margin-block-start: calc(10px * var(--d)); }
  .none { font-size: calc(44px * var(--d)); padding: 0 .3em; }
  .st .tg-txt { padding-inline-start: calc(26px * var(--d)); }
  .q { text-align: start; }
  .q blockquote { text-wrap: balance; font-size: calc(66px * var(--d)); max-inline-size: 11.5em; line-height: 1.1; padding-inline: .15em; }
  .tape { display: grid; gap: calc(7px * var(--d)); justify-items: start; }
  .tape p { font-size: calc(28px * var(--t)); color: #23221c; background: linear-gradient(#e9dfb8, #ddd2a5); padding: calc(5px * var(--t)) calc(22px * var(--t)); max-inline-size: 18em; box-shadow: 0 5px 12px -4px #0009; clip-path: polygon(0 8%, 1.2% 24%, .2% 42%, 1.4% 60%, 0 80%, .9% 100%, 99% 100%, 100% 82%, 98.8% 62%, 100% 40%, 98.9% 20%, 99.8% 0, .8% 0); }
  .small { font-size: calc(30px * var(--t)); max-inline-size: 22em; }
</style>
