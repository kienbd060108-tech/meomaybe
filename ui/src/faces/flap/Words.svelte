<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Flaps from './Flaps.svelte'
  import House from './House.svelte'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props)
</script>
<!-- Letters on flaps cannot hold a caret, so while editing the same words stand below as plain type. -->
{#snippet typed(key: string, hint: string, multi = false)}{#if edit}<p class="fl-txt type"><Edit value={p[key] ?? ''} {edit} {multi} onset={t => set({ [key]: t })} {hint} /></p>{/if}{/snippet}
{#if w.kind === 'image'}
  <figure class="fl pic"><div class="two">{#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} style:width="calc({p.size || 320}px * var(--d))" />{:else}<div class="none"><Flaps text="Chưa chọn ảnh" size={33} cols={8} /></div>{/if}</div>
    {#if p.caption || edit}<figcaption class="fl-txt"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'status'}
  <div class="fl st"><i></i><div><Flaps text={p.text ?? ''} size={58} cols={16} />{@render typed('text', 'Đang làm gì')}<p class="fl-txt fl-dim">{uptime()}</p></div></div>
{:else if w.kind === 'quote'}
  <House><div class="q"><Flaps text={p.text ?? ''} size={40} cols={18} fill />{#if p.by}<p class="fl-chip">{p.by}</p>{/if}{@render typed('text', 'Câu trích', true)}{@render typed('by', 'Của ai')}</div></House>
{:else if w.kind === 'note'}
  <!-- An old cardboard ticket: clipped by the conductor on one side, torn along the perforation on the other. -->
  <div class="tk"><p class="fl-txt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Ghi" /></p></div>
{:else if w.cut === 1}<p class="fl fl-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<div class="fl"><Flaps text={p.text ?? ''} size={124} cols={14} />{@render typed('text', 'Gõ chữ', true)}</div>{/if}
<style>
  figure { margin: 0; }
  .type { color: var(--accent); padding-block-start: 10px; }
  .pic { display: grid; gap: calc(12px * var(--d)); justify-items: start; }
  .two { position: relative; border-radius: calc(5px * var(--d)); box-shadow: 0 0 0 calc(2px * var(--d)) var(--deep), 0 calc(5px * var(--d)) 0 calc(1px * var(--d)) #3a3c41, 0 calc(9px * var(--d)) 0 calc(1px * var(--d)) var(--deep), 0 calc(24px * var(--d)) calc(30px * var(--d)) calc(-8px * var(--d)) #000a; background: var(--tile); }
  .two img { display: block; border-radius: inherit; }
  .two:has(img)::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(#0a0a0b, #0a0a0b) 0 50% / calc(9px * var(--d)) calc(34px * var(--d)) no-repeat, linear-gradient(#0a0a0b, #0a0a0b) 100% 50% / calc(9px * var(--d)) calc(34px * var(--d)) no-repeat, linear-gradient(#fff3, #0000 10%, #0000 calc(50% - 1.5px), #08080a calc(50% - 1.5px) calc(50% + 1.5px), #0006 calc(50% + 1.5px), #0000 64%); }
  .none { padding: calc(50px * var(--d)) calc(44px * var(--d)); }
  .st { display: flex; align-items: flex-start; gap: calc(20px * var(--d)); text-align: start; }
  .st > i { flex: none; width: calc(30px * var(--d)); height: calc(30px * var(--d)); margin-block-start: calc(26px * var(--d)); border-radius: 50%; background: radial-gradient(circle at 36% 30%, #fff, var(--accent) 45%, color-mix(in oklab, var(--accent) 55%, #000)); box-shadow: 0 0 0 calc(5px * var(--d)) #2f3136, 0 0 0 calc(6.5px * var(--d)) #0a0a0b, 0 0 calc(22px * var(--d)) var(--accent); }
  .st > div { display: grid; gap: calc(12px * var(--d)); }
  .q { display: grid; gap: calc(16px * var(--d)); justify-items: start; }
  .tk { width: max-content; filter: drop-shadow(0 calc(10px * var(--d)) calc(9px * var(--d)) #0008); }
  .tk p { color: #2a2620; font-size: calc(26px * var(--t)); line-height: 1.3; max-inline-size: 16em; padding-block: calc(22px * var(--t)); padding-inline: calc(52px * var(--t)) calc(30px * var(--t)); --r: calc(9px * var(--t));
    background: linear-gradient(90deg, #0000 calc(38px * var(--t)), #2a262055 0 calc(39px * var(--t)), #0000 0), repeating-linear-gradient(2deg, #0000 0 5px, #7a5c2c12 5px 6px), #e3d3a8; mask: radial-gradient(circle var(--r) at 100% 50%, #0000 97%, #000) 0 0 / 100% 100%; }
  .small { font-size: calc(30px * var(--t)); max-inline-size: 22em; text-wrap: balance; }
</style>
