<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import { fit } from './parts'
  import Tape from './Tape.svelte'
  import Vu from './Vu.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const m = $derived(feed.media), l = $derived(w.kind === 'lyrics' ? line(2) : null)
  const VU = ['20', '10', '7', '5', '3', '0', '3']
</script>
{#if w.kind === 'lyrics'}
  <div class="ca lyr">
    {#if !l}<p class="ca-hand low">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="ca-txt ca-dim">{t}</p>{/each}{/if}
      <p class="ca-hand now">{#if l.text}<Sung />{:else}<span class="ca-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="ca-txt ca-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <div class="ca vus"><Vu at={audio()?.level ?? 0} marks={VU} name="VU" size={300} /><Vu at={audio()?.bass ?? 0} marks={VU} name="Trầm" size={300} /></div>
{:else if w.kind === 'vinyl'}
  <div class="ca lp"><svg class="ca-svg" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="g{id}" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0" /><stop offset=".42" stop-color="#fff" stop-opacity=".24" /><stop offset=".5" stop-color="#fff" stop-opacity="0" /><stop offset=".62" stop-color="#fff" stop-opacity=".16" /><stop offset=".74" stop-color="#fff" stop-opacity="0" /></linearGradient></defs>
      <circle cx="100" cy="100" r="99" fill="#14110f" />{#each [95, 91, 86, 80, 76, 71, 64, 59, 54, 48, 44] as r}<circle cx="100" cy="100" {r} fill="none" stroke="#fff" stroke-opacity=".08" />{/each}<circle cx="100" cy="100" r="99" fill="url(#g{id})" />
      <g class={{ spin: m?.playing }}><circle cx="100" cy="100" r="35" fill="var(--accent)" /><path d="M65 100A35 35 0 0 0 135 100Z" fill="var(--paper)" /><path d="M78 110H122M84 117H116" stroke="#2a211d" stroke-width="2.4" /></g><circle cx="100" cy="100" r="3.5" fill="#14110f" /></svg>
    <div class="sleeve ca-paper">{#if m?.cover}<img src={asset(m.cover)} alt="" />{:else}<p class="ca-hand">{NO_MEDIA}</p>{/if}<i></i></div></div>
{:else if !m}<Tape at={0} size={440}><p class="ca-hand low">{NO_MEDIA}</p></Tape>
{:else if w.cut === 1}
  <div class="ca jc ca-paper"><div class="sp"><span class="ca-slab">{m.artist}</span></div><div class="ft">{#if m.cover}<img src={asset(m.cover)} alt="" />{/if}<p class="ca-hand">{m.title}</p><p class="ca-txt">{mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</p></div></div>
{:else}
  <div class="ca deck"><Tape at={progress() ?? 0} spin={m.playing} size={560}><p class="ca-hand" style:font-size="calc({fit(m.title, 412, 42)}px * var(--d))">{m.title}</p><p class="ca-hand by" style:font-size="calc({fit(m.artist, 412, 25, 17)}px * var(--d))">{m.artist}</p></Tape>
    <p class="ca-txt tm"><span>{mmss(position())}</span><span class="ca-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p></div>
{/if}
<style>
  .deck { writing-mode: horizontal-tb; } .by { opacity: .82; margin-top: .1em; }
  .tm { display: flex; justify-content: space-between; margin-top: calc(14px * var(--d)); font-variant-numeric: tabular-nums; padding-inline: calc(6px * var(--d)); font-size: calc(22px * var(--t)); }
  .low { font-size: calc(36px * var(--d)); }
  .lyr .now { font-size: calc(74px * var(--d)); max-inline-size: 12em; line-height: 1.26; --unsung: .55; } .lyr .ca-txt { font-size: calc(24px * var(--t)); }
  .lyr .now :global(.now) { background: linear-gradient(var(--accent), var(--accent)) 0 96% / 100% .07em no-repeat; }
  .vus { display: flex; gap: calc(14px * var(--d)); writing-mode: horizontal-tb; }
  .lp { display: flex; writing-mode: horizontal-tb; filter: drop-shadow(0 calc(16px * var(--d)) calc(15px * var(--d)) #0008); position: relative; width: calc(540px * var(--d)); height: calc(364px * var(--d)); }
  .lp svg { position: absolute; right: 0; top: calc(10px * var(--d)); width: calc(344px * var(--d)); height: calc(344px * var(--d)); }
  .sleeve { position: absolute; left: 0; top: 0; width: calc(364px * var(--d)); height: calc(364px * var(--d)); box-sizing: border-box; padding: calc(12px * var(--d)); display: grid; box-shadow: calc(5px * var(--d)) 0 calc(9px * var(--d)) #0007; }
  .sleeve img { width: 100%; height: 100%; object-fit: cover; display: block; } .sleeve p { place-self: center; font-size: calc(32px * var(--d)); text-align: center; }
  /* Ring wear: decades of a disc rubbing through the card. */
  .sleeve i { position: absolute; inset: calc(16px * var(--d)); border-radius: 50%; box-shadow: inset 0 0 0 calc(2px * var(--d)) #fff2, inset 0 0 calc(12px * var(--d)) #fff2; }
  .spin { animation: spin 1.8s linear infinite; transform-origin: 100px 100px; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .jc { display: flex; width: max-content; writing-mode: horizontal-tb; text-align: start; border-radius: 2px; filter: drop-shadow(0 calc(14px * var(--d)) calc(13px * var(--d)) #0007); }
  .sp { display: grid; place-items: center; padding: calc(16px * var(--d)) calc(11px * var(--d)); background: linear-gradient(90deg, #0000 92%, #0003), var(--accent); color: var(--ground); } .sp span { writing-mode: vertical-rl; font-size: calc(27px * var(--d)); }
  .ft { width: calc(288px * var(--d)); padding: calc(18px * var(--d)) calc(22px * var(--d)) calc(20px * var(--d)); } .ft img { display: block; width: 100%; aspect-ratio: 1.1; object-fit: cover; margin-bottom: calc(12px * var(--d)); } .ft .ca-hand { font-size: calc(34px * var(--d)); line-height: 1.2; }
</style>
