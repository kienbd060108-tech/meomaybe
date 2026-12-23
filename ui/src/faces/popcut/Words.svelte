<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Piece from './Piece.svelte'
  import { burst, path, tone } from './scissors'
  import Sheet from './Sheet.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props), stack = $derived(w.orient === 'vertical')
  const DOTS = tone(-60, -60, 120, 120, 11, 5.4, (u, v) => Math.max(0, (u + v) / 2 - .3) * 1.4)
</script>
<!-- Paper is cut from the finished words, so typing happens in a plain line below them. -->
{#snippet typed(key: string, hint: string, multi = false)}{#if edit}<p class="pc-txt type"><Edit value={p[key] ?? ''} {edit} {multi} onset={t => set({ [key]: t })} {hint} /></p>{/if}{/snippet}
{#if w.kind === 'image'}
  <Sheet tape={[14, 86]} seed={6}><figure>{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<p class="pc-big none">Chưa chọn ảnh</p>{/if}{#if p.caption || edit}<figcaption class="pc-txt"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure></Sheet>
{:else if w.kind === 'status'}
  <div class="pc st"><svg class="pc-svg" viewBox="-60 -60 120 120" aria-hidden="true"><Piece d={path(burst(56, 12, 2, .66))} paper="a" dots={DOTS} lift={1.4} /><Piece d="M6 -30L-16 6L-2 5L-8 32L18 -8L3 -6L14 -30Z" paper="w" /></svg><div><Cut text={p.text ?? ''} size={56} papers={['w', 'k', 'b']} wide={11} {stack} />{@render typed('text', 'Đang làm gì')}<p class="pc-txt">{uptime()}</p></div></div>
{:else if w.kind === 'quote'}
  <div class="pc q"><Cut text={p.text ?? ''} size={50} by="line" wide={10} papers={['w', 'k', 'w', 'a']} margin={11} {stack} />{#if p.by}<p class="pc-txt by">{p.by}</p>{/if}{@render typed('text', 'Câu trích', true)}{@render typed('by', 'Của ai')}</div>
{:else if w.kind === 'note'}
  <Sheet paper="w" tape={[18]} seed={4}><p class="pc-txt nt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Ghi" /></p></Sheet>
{:else if w.cut === 1}<p class="pc pc-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<div class="pc"><Cut text={p.text ?? ''} size={150} papers={['a', 'w', 'k', 'b']} wide={9} ghost {stack} />{@render typed('text', 'Gõ chữ', true)}</div>{/if}
<style>
  figure { margin: 0; } img { display: block; } figcaption { margin-top: calc(12px * var(--d)); } .none { font-size: calc(30px * var(--d)); padding: calc(40px * var(--d)) calc(16px * var(--d)); line-height: 1.4; } .type { margin: 10px .4em 0; }
  .st { display: flex; align-items: center; gap: calc(16px * var(--d)); text-align: start; } .st svg { width: calc(120px * var(--d)); height: calc(120px * var(--d)); } .st .pc-txt { margin-inline-start: .5em; }
  .q { display: grid; justify-items: start; } .by { font-size: calc(23px * var(--t)); margin: calc(12px * var(--d)) .5em 0; } .nt { font-size: calc(23px * var(--t)); max-inline-size: 17em; }
  .small { font-size: calc(26px * var(--t)); max-inline-size: 22em; text-wrap: balance; }
</style>
