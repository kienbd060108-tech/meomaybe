<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { pull, straight } from './ink'
  import Seal from './Seal.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
  const FOOT = pull(straight(0, 22, 600, 16, 6), 24, 7, { dry: .95, swell: t => 1.1 - .35 * t }), HOOK = pull(t => t < .5 ? [4 + 40 * t * 2, 6] : [44 + 1.5 * (t - .5), 6 + 74 * (t - .5) * 2], 8, 3, { hairs: 6, dry: .3 })
</script>
{#if w.kind === 'image'}
  <!-- Hanging scroll: silk mount, the picture, a weighted rod below. -->
  <figure class="wa roll"><i class="cord"></i><i class="rod"></i><div>{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<p class="wa-ttl none">Chưa chọn ảnh</p>{/if}{#if p.caption || edit}<p class="wa-txt cap"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></p>{/if}</div><i class="rod low"></i></figure>
{:else if w.kind === 'status'}
  <div class="wa st"><Seal text="今" size={92} seed={6} /><div><p class="wa-ttl"><Edit value={p.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="wa-txt wa-dim">{uptime()}</p></div></div>
{:else if w.kind === 'quote'}
  <div class="wa q"><svg class="wa-svg a" viewBox="0 0 50 84" aria-hidden="true"><path d={HOOK} fill="var(--accent)" transform="matrix(-1 0 0 1 50 0)" /></svg><p class="wa-ttl"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></p><svg class="wa-svg b" viewBox="0 0 50 84" aria-hidden="true"><path d={HOOK} fill="var(--accent)" transform="matrix(1 0 0 -1 0 84)" /></svg>{#if p.by || edit}<p class="wa-txt by"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></p>{/if}</div>
{:else if w.kind === 'note'}<p class="wa wa-ttl nt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Ghi" /></p>
{:else if w.cut === 1}<p class="wa wa-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<div class="wa big"><p class="wa-ttl"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p><div><svg class="wa-svg" viewBox="0 0 600 44" preserveAspectRatio="none" aria-hidden="true"><path d={FOOT} fill="var(--ink)" /></svg><Seal text="書" size={58} seed={3} /></div></div>{/if}
<style>
  figure { margin: 0; } p { white-space: pre-line; }
  .roll { position: relative; display: grid; justify-items: center; width: max-content; writing-mode: horizontal-tb; padding-top: calc(42px * var(--d)); filter: drop-shadow(0 calc(13px * var(--d)) calc(12px * var(--d)) #0007); } .roll > div { background: linear-gradient(90deg, #0000001c, #0000 12% 88%, #0000001c), repeating-linear-gradient(45deg, #ffffff0f 0 2px, #0000 2px 7px), color-mix(in oklab, var(--accent) 34%, #cfc6b0); padding: calc(44px * var(--d)) calc(20px * var(--d)) calc(40px * var(--d)); margin-inline: calc(12px * var(--d)); text-align: center; color: #221d19; } .roll img { display: block; box-shadow: 0 0 0 calc(7px * var(--d)) #f6efdf; } .roll .none { background: #f6efdf; padding: calc(90px * var(--d)) calc(30px * var(--d)); font-size: calc(32px * var(--d)); } .roll .cap { margin-top: calc(18px * var(--d)); }
  .rod { width: 100%; height: calc(15px * var(--d)); border-radius: 4px; background: linear-gradient(90deg, #14100e calc(12px * var(--d)), #0000 calc(12px * var(--d)) calc(100% - 12px * var(--d)), #14100e calc(100% - 12px * var(--d))), linear-gradient(#fff4, #0000 40%, #0007), #5a4330; } .low { height: calc(20px * var(--d)); } .cord { position: absolute; top: calc(4px * var(--d)); left: 26%; right: 26%; height: calc(39px * var(--d)); background: var(--ink); clip-path: polygon(50% 0, 100% 100%, 98.2% 100%, 50% 6%, 1.8% 100%, 0 100%); }
  .st { display: flex; align-items: center; gap: calc(22px * var(--d)); text-align: start; } .st .wa-ttl { font-size: calc(62px * var(--d)); line-height: 1.4; }
  .q { position: relative; width: max-content; padding: calc(40px * var(--d)) calc(56px * var(--d)) calc(34px * var(--d)); text-align: start; } .q .wa-ttl { font-size: calc(54px * var(--d)); max-inline-size: 9.8em; line-height: 1.38; } .q svg { position: absolute; width: calc(50px * var(--d)); height: calc(84px * var(--d)); } .a { left: 0; top: 0; } .b { right: 0; bottom: 0; } .by { font-size: calc(26px * var(--t)); color: var(--accent); margin-block-start: calc(8px * var(--d)); }
  .nt { font-size: calc(31px * var(--d)); line-height: calc(52px * var(--d)); max-inline-size: 15em; text-align: start; padding-inline: calc(14px * var(--d)); --r: color-mix(in srgb, var(--accent) 75%, #0000); background: repeating-linear-gradient(#0000 0 calc(52px * var(--d) - 1.5px), var(--r) 0 calc(52px * var(--d))); border-block-start: 1.5px solid var(--r); } :global(.vertical) .nt { background: repeating-linear-gradient(270deg, #0000 0 calc(52px * var(--d) - 1.5px), var(--r) 0 calc(52px * var(--d))); }
  .small { font-size: calc(32px * var(--t)); max-inline-size: 22em; text-wrap: balance; }
  .big { width: max-content; } .big .wa-ttl { font-size: calc(168px * var(--d)); line-height: 1.34; } .big > div { display: flex; align-items: center; gap: calc(20px * var(--d)); } .big > div > svg:first-child { flex: 1; min-width: 0; height: calc(44px * var(--d)); } :global(.vertical) .big > div > svg:first-child { display: none; }
</style>
