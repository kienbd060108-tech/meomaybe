<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { arc, polar, seeded, ticks } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import Branch from './Branch.svelte'
  import Brush from './Brush.svelte'
  import { brush } from './ink'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const m = $derived(feed.media), at = $derived(progress())
  const l = $derived(w.kind === 'lyrics' ? line(2) : null)
  // Manga focus lines: wedges closing in on the beat, longer where the sound is louder.
  const jit = (() => { const r = seeded(11); return Array.from({ length: 96 }, () => [r(), r()]) })()
  const rush = $derived.by(() => {
    if (w.kind !== 'visualizer') return ''
    const b = audio()?.bins; let d = ''
    for (let i = 0; i < 96; i++) { const v = b?.[i < 48 ? i : 95 - i] ?? 0, a = (i + jit[i][0] * .7) * 3.75, r0 = 196 - 18 * jit[i][1] - v * 104, w0 = .45 + jit[i][1] * .8; d += `M${polar(0, 0, r0, a)}L${polar(0, 0, 200, a - w0)}L${polar(0, 0, 200, a + w0)}Z` }
    return d
  })
</script>
{#if w.kind === 'lyrics'}
  <div class="lyr">{#if !l}<p class="ha-txt">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}{#if w.cut === 1}{#each l.prev as t}<p class="ha-txt ha-dim">{t}</p>{/each}{/if}
      <p class="ha-ttl now">{#if l.text}<Sung />{:else}<span class="ha-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="ha-txt ha-dim">{t}</p>{/each}{/if}{/if}</div>
{:else if w.kind === 'visualizer'}
  <svg class="rush" viewBox="-200 -200 400 400" aria-hidden="true"><path d={rush} fill="var(--ink)" /></svg>
{:else if w.kind === 'vinyl'}
  <!-- An oiled-paper umbrella seen from above, turning with the song. -->
  <div class="wagasa"><svg viewBox="-170 -170 340 340" class={{ spin: m?.playing }} aria-hidden="true">
    <circle r="166" fill="var(--accent)" /><path d={arc(0, 0, 118, 0, 359.9)} fill="none" stroke="#fff4ec" stroke-width="40" /><circle r="70" fill="var(--accent)" />
    <path d={ticks(0, 0, 50, 166, 48)} stroke="#2a1520" stroke-width="1.5" opacity=".5" /><path d={ticks(0, 0, 60, 164, 24)} stroke="#fff" stroke-width=".8" opacity=".5" /><circle r="164.5" fill="none" stroke="#2a1520" stroke-width="3" opacity=".55" />
    {#each Array(24) as _, i}{const q = $derived(polar(0, 0, 166, i * 15))}<circle cx={q[0]} cy={q[1]} r="3.4" fill="#2a1520" />{/each}
    {#if m?.cover}<clipPath id="u{id}"><circle r="58" /></clipPath><image href={asset(m.cover)} x="-58" y="-58" width="116" height="116" preserveAspectRatio="xMidYMid slice" clip-path="url(#u{id})" />{/if}<circle r="58" fill="none" stroke="#2a1520" stroke-width="4" />
  </svg></div>
{:else if !m}<p class="ha-txt">{NO_MEDIA}</p>
{:else if w.cut === 1}
  <div class="film"><p class="ha-num">{m.title}</p><div class="tag"><Brush seed={9} over={[7, 16]} /><p class="ha-ttl">{m.artist}</p></div></div>
{:else}
  <div class="song">
    {#if m.cover}<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="p{id}"><path d={brush(6, 34)} transform="scale(1 2.5)" /></clipPath><image href={asset(m.cover)} width="100" height="100" preserveAspectRatio="xMidYMid slice" clip-path="url(#p{id})" /></svg>{/if}
    <div><p class="ha-ttl">{m.title}</p><p class="ha-txt">{m.artist}<span class="ha-dim">, {mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</span></p></div>
    <div class="br"><Branch {at} width={620} /></div>
  </div>
{/if}
<style>
  .song { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: end; column-gap: calc(20px * var(--d)); writing-mode: horizontal-tb; text-align: start; }
  .pic { width: calc(170px * var(--d)); height: calc(170px * var(--d)); }
  .song .ha-ttl { font-size: calc(50px * var(--d)); max-width: 12em; text-wrap: balance; line-height: 1.14; }
  .br { grid-column: 1 / -1; margin-top: calc(14px * var(--d)); }
  .film { writing-mode: horizontal-tb; text-align: start; }
  .film .ha-num { font-size: calc(96px * var(--d)); line-height: 1.16; text-box: normal; letter-spacing: -.02em; max-width: 7.5em; }
  .tag { position: relative; isolation: isolate; width: max-content; margin: calc(12px * var(--d)) 0 calc(7px * var(--d)) calc(16px * var(--d)); color: var(--cut, var(--ground)); }
  .tag .ha-ttl { font-size: calc(30px * var(--d)); }
  .lyr .now { font-size: calc(68px * var(--d)); max-inline-size: 11.5em; line-height: 1.22; --unsung: .55; }
  .lyr .ha-txt { font-size: calc(21px * var(--t)); }
  .rush { display: block; width: calc(420px * var(--d)); height: calc(420px * var(--d)); }
  .wagasa, .wagasa svg { width: calc(340px * var(--d)); height: calc(340px * var(--d)); display: block; }
  .spin { animation: spin 30s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
