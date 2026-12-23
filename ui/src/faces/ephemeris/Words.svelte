<script lang="ts">
  import { asset } from '../../lib/api'
  import { arc, ticks } from '../kit/draw'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { spike } from './sky'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props), S = $derived(p.size || 320)
</script>
{#if w.kind === 'image'}
  <figure class="eye"><div style:width="calc({S}px * var(--d))" style:height="calc({S}px * var(--d))">{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} />{:else}<p class="ep-ttl none">Chưa chọn ảnh</p>{/if}
      <svg class="ep-svg" viewBox="-110 -110 220 220" aria-hidden="true"><g fill="none" stroke="var(--ink)"><circle r="100" stroke-width="2.2" /><circle r="107" stroke-width=".7" /><path d={ticks(0, 0, 100, 107, 72)} stroke-width=".7" /></g><path d={ticks(0, 0, 84, 100, 4)} stroke="var(--accent)" stroke-width="1.6" /></svg></div>
    {#if p.caption || edit}<figcaption class="ep-ttl"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'status'}
  <div class="st"><svg class="ep-svg" viewBox="-40 -40 80 80" aria-hidden="true"><path d={spike(0, 0, 38, 4, .2)} fill="var(--accent)" /><path d={spike(0, 0, 22, 8, .3)} fill="var(--accent)" /></svg><div><p class="ep-ttl"><Edit value={p.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="ep-txt ep-dim">{uptime()}</p></div></div>
{:else if w.kind === 'quote'}
  <figure class="q"><blockquote class="ep-ttl ep-it"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>{#if p.by || edit}<figcaption class="ep-txt"><svg class="ep-svg" viewBox="-12 -12 24 24" aria-hidden="true"><path d={spike(0, 0, 11, 4, .26)} fill="var(--accent)" /></svg><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></figcaption>{/if}</figure>
{:else if w.kind === 'note'}
  <div class="nt"><i></i><p class="ep-txt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Ghi" /></p></div>
{:else if w.cut === 1}<p class="ep-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<!-- Set under a slice of the meridian, as the name of a sky on an old plate. -->
  <div class="nm"><svg class="ep-svg" viewBox="-260 0 520 46" preserveAspectRatio="none" aria-hidden="true"><path d={arc(0, 800, 796, -18.5, 18.5) + arc(0, 800, 784, -18.8, 18.8) + ticks(0, 800, 784, 796, 61, -18.5, 18.5)} fill="none" stroke="var(--ink)" stroke-width="1.1" vector-effect="non-scaling-stroke" /><path d={spike(0, 9, 17, 4, .22)} fill="var(--accent)" /></svg><p class="ep-ttl"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p></div>{/if}
<style>
  figure, blockquote { margin: 0; }
  .eye { display: grid; justify-items: center; gap: calc(16px * var(--d)); } .eye > div { position: relative; writing-mode: horizontal-tb; display: grid; place-items: center; } .eye img { width: 91%; height: 91%; object-fit: cover; border-radius: 50%; } .eye svg { position: absolute; inset: 0; width: 100%; height: 100%; } .eye figcaption { font-size: calc(27px * var(--d)); font-style: italic; }
  .none { font-size: calc(32px * var(--d)); }
  .st { display: flex; align-items: center; gap: calc(18px * var(--d)); text-align: start; } .st svg { width: calc(78px * var(--d)); height: calc(78px * var(--d)); } .st .ep-ttl { font-size: calc(62px * var(--d)); }
  .q { text-align: start; } .q blockquote { font-size: calc(62px * var(--d)); max-inline-size: 10.5em; text-wrap: balance; } .q figcaption { display: flex; align-items: center; gap: calc(10px * var(--d)); margin-block-start: calc(16px * var(--d)); font-size: calc(20px * var(--t)); } .q svg { width: calc(24px * var(--d)); height: calc(24px * var(--d)); }
  .nt { display: flex; gap: calc(20px * var(--d)); text-align: start; } .nt i { flex: none; inline-size: calc(14px * var(--d)); border-inline-start: 1.5px solid var(--ink); } :global(.vertical) .nt i { background: repeating-linear-gradient(90deg, var(--ink) 0 1.2px, #0000 1.2px 9px); } .nt i { background: repeating-linear-gradient(var(--ink) 0 1.2px, #0000 1.2px 9px); } .nt p { font-size: calc(22px * var(--t)); line-height: 1.5; max-inline-size: 18em; }
  .small { font-size: calc(26px * var(--t)); max-inline-size: 24em; text-wrap: balance; }
  .nm { display: grid; justify-items: center; } .nm svg { inline-size: 100%; block-size: calc(46px * var(--d)); writing-mode: horizontal-tb; } .nm p { font-size: calc(158px * var(--d)); white-space: pre-line; }
  :global(.vertical) .nm svg { display: none; }
</style>
