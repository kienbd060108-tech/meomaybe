<script lang="ts">
  import { asset } from '../../lib/api'
  import Edit from '../kit/Edit.svelte'
  import { uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Drop from './Drop.svelte'
  import Submerge from './Submerge.svelte'
  import { polar } from '../kit/draw'
  let { w, edit, set }: FaceProps = $props()
  const p = $derived(w.props), S = $derived(p.size || 320)
  const id = $props.id()
</script>
{#if w.kind === 'image'}
  <figure class="di hole"><div style:width="calc({S}px * var(--d))" style:height="calc({S}px * var(--d))"><svg class="di-svg" viewBox="-110 -110 220 220" aria-hidden="true"><defs><linearGradient id="s{id}" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#f2f5f6" /><stop offset=".3" stop-color="#8d999e" /><stop offset=".55" stop-color="#d9e0e2" /><stop offset="1" stop-color="#5a666b" /></linearGradient></defs><circle r="109" fill="url(#s{id})" /><circle r="90" fill="#0c171b" /><circle r="93" fill="none" stroke="#2b373b" stroke-width="3" />{#each { length: 8 } as _, i}{const q = $derived(polar(0, 0, 101, i * 45 + 22.5))}<circle cx={q[0]} cy={q[1]} r="4.6" fill="#68757a" /><path d="M{q[0] - 3} {q[1]}h6" stroke="#1d282c" stroke-width="1.4" />{/each}</svg>
      {#if p.src}<img src={asset(p.src)} alt={p.caption ?? ''} />{:else}<p class="di-ttl none">Chưa chọn ảnh</p>{/if}<i></i></div>
    {#if p.caption || edit}<figcaption class="di-txt"><Edit value={p.caption ?? ''} {edit} onset={t => set({ caption: t })} hint="Chú thích" /></figcaption>{/if}</figure>
{:else if w.kind === 'status'}
  <!-- Diver below: the flag that tells boats to keep away. -->
  <div class="di st"><svg class="di-svg" viewBox="0 0 96 124" aria-hidden="true"><path d="M12 4V96" stroke="#d6dee0" stroke-width="5" stroke-linecap="round" /><path d="M14 8Q34 2 52 9T92 7V57Q72 63 54 57T14 58Z" fill="#cf2f33" /><path d="M14 8L26 6.3L92 47V57L84 58.2L14 17Z" fill="#f6f7f4" /><path d="M-6 96H30Q30 116 12 116T-6 96Z" fill="var(--accent)" /><path d="M-14 104Q-4 97 6 104T26 104T46 104T66 104" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" /></svg><div><p class="di-ttl"><Edit value={p.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="di-txt di-dim">{uptime()}</p></div></div>
{:else if w.kind === 'quote'}
  <figure class="di q"><span><Drop size={92} /></span><div><blockquote class="di-ttl"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Câu trích" /></blockquote>{#if p.by || edit}<p class="di-txt di-hot by"><Edit value={p.by ?? ''} {edit} onset={t => set({ by: t })} hint="Của ai" /></p>{/if}</div></figure>
{:else if w.kind === 'note'}
  <!-- Diver's slate: matt white plastic, pencil in its clip. -->
  <div class="di sl"><i></i><p class="di-txt"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Ghi" /></p><b></b></div>
{:else if w.cut === 1}<p class="di di-txt small"><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></p>
{:else}<Submerge text={p.text ?? ''} size={170} level={.44}><Edit value={p.text ?? ''} {edit} multi onset={t => set({ text: t })} hint="Gõ chữ" /></Submerge>{/if}
<style>
  figure, blockquote { margin: 0; }
  .hole { display: grid; justify-items: center; gap: calc(16px * var(--d)); } .hole > div { position: relative; display: grid; place-items: center; writing-mode: horizontal-tb; filter: drop-shadow(0 calc(12px * var(--d)) calc(13px * var(--d)) #0008); } .hole svg { position: absolute; inset: 0; width: 100%; height: 100%; } .hole img { position: relative; width: 81.5%; height: 81.5%; border-radius: 50%; object-fit: cover; } .none { position: relative; font-size: calc(26px * var(--d)); color: #eef6f5; max-width: 6em; text-align: center; }
  .hole i { position: absolute; inset: 9.25%; border-radius: 50%; background: radial-gradient(80% 60% at 28% 14%, #ffffff52, #fff0 60%); box-shadow: inset 0 calc(6px * var(--d)) calc(14px * var(--d)) #000a; }
  .st { display: flex; align-items: center; gap: calc(20px * var(--d)); text-align: start; padding-inline-start: calc(12px * var(--d)); } .st svg { width: calc(84px * var(--d)); height: calc(108px * var(--d)); } .st .di-ttl { font-size: calc(54px * var(--d)); }
  .q { display: flex; gap: calc(22px * var(--d)); text-align: start; } .q blockquote { font-size: calc(48px * var(--d)); font-weight: 460; max-inline-size: 11.5em; text-wrap: balance; } .q .by { margin-block-start: calc(14px * var(--d)); font-size: calc(21px * var(--t)); }
  .sl { position: relative; display: flex; align-items: center; gap: calc(18px * var(--d)); width: max-content; writing-mode: horizontal-tb; text-align: start; padding: calc(24px * var(--d)) calc(56px * var(--d)) calc(24px * var(--d)) calc(22px * var(--d)); border-radius: calc(20px * var(--d)); background: linear-gradient(170deg, #fbfcfa, #e4eae8); color: #26343a; box-shadow: inset 0 0 0 calc(2px * var(--d)) #c4cecd, inset 0 calc(-4px * var(--d)) 0 #cfd8d6, 0 calc(14px * var(--d)) calc(16px * var(--d)) calc(-4px * var(--d)) #0008; } .sl p { font-size: calc(23px * var(--t)); line-height: 1.5; max-inline-size: 16em; }
  .sl i { align-self: start; width: calc(18px * var(--d)); height: calc(18px * var(--d)); border-radius: 50%; background: #55666c; box-shadow: inset 0 calc(3px * var(--d)) calc(3px * var(--d)) #0009, 0 0 0 calc(2px * var(--d)) #fff; } .sl b { position: absolute; right: calc(20px * var(--d)); top: 12%; bottom: 12%; width: calc(14px * var(--d)); border-radius: 3px; background: linear-gradient(#2b2b2b 4%, #e8cfa0 4% 12%, #0000 12%), linear-gradient(90deg, #0003, #fff6 40%, #0003), var(--accent); clip-path: polygon(50% 0, 100% 12%, 100% 100%, 0 100%, 0 12%); }
  .small { font-size: calc(27px * var(--t)); max-inline-size: 23em; text-wrap: balance; }
</style>
