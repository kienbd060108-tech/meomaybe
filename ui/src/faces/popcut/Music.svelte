<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Piece from './Piece.svelte'
  import { burst, disc, path, strip, tone } from './scissors'
  import Snip from './Snip.svelte'
  let { w }: FaceProps = $props()
  const id = $props.id(), stack = $derived(w.orient === 'vertical')
  const m = $derived(feed.media), l = $derived(w.kind === 'lyrics' ? line(2) : null)
  const COLS = 20, tops = (i: number) => (i * 37 % 11) - 5
  const bars = $derived.by(() => { const b = audio()?.bins; return Array.from({ length: COLS }, (_, i) => 12 + (b?.[Math.floor(i * 2.4)] ?? 0) * 196) })
  const RAY = tone(-200, -200, 400, 400, 15, 7, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 2; return Math.max(0, r - .45) * 1.3 })
</script>
{#if w.kind === 'lyrics'}
  <div class="pc lyr">
    {#if !l}<Cut text={m ? NO_LYRICS : NO_MEDIA} size={40} by="line" papers={['w']} {stack} />
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="pc-txt pc-dim">{t}</p>{/each}{/if}
      <Cut text={l.text || l.next[0] || ''} size={66} papers={['a', 'w', 'k']} wide={11.5} only={l.text ? l.word : -1} margin={8} {stack} />
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="pc-txt pc-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <svg class="pc pc-svg vis" viewBox="0 -216 620 222" aria-hidden="true">{#each ['a', 'k', 'b', 'w'] as p, g}{const d = $derived(bars.map((h, i) => i % 4 === g ? `M${i * 31 + 2} 2L${i * 31 + 3 + tops(i) * .2} ${-h - tops(i)}L${i * 31 + 27} ${-h + tops(i + 3)}L${i * 31 + 26} 3Z` : '').join(''))}<Piece {d} paper={p} lift={1.4} />{/each}</svg>
{:else if w.kind === 'vinyl'}
  <svg class="pc pc-svg lp" viewBox="-200 -200 400 400" aria-hidden="true"><Piece d={path(burst(196, 15, 3, .78))} paper="a" dots={RAY} lift={2} /><Piece d={path(disc(142, 30, 2))} paper="k" lift={2} />
    <g class={{ spin: m?.playing }}><g fill="none" stroke="var(--w)" stroke-width="2" opacity=".32"><path d={path(disc(126, 18, 4))} /><path d={path(disc(110, 16, 6))} /><path d={path(disc(94, 15, 9))} /></g><path d={path(disc(76, 14, 7))} fill="var(--w)" /><clipPath id="c{id}"><path d={path(disc(69, 14, 7))} /></clipPath>{#if m?.cover}<image href={asset(m.cover)} x="-72" y="-72" width="144" height="144" preserveAspectRatio="xMidYMid slice" clip-path="url(#c{id})" />{:else}<path d={path(disc(69, 14, 7))} fill="var(--accent2)" />{/if}<path d={path(disc(9, 7, 2))} fill="var(--k)" /></g></svg>
{:else if !m}<Cut text={NO_MEDIA} size={44} by="line" papers={['w']} {stack} />
{:else if w.cut === 1}
  <div class="pc one"><Cut text={m.title} size={112} papers={['a', 'w', 'k', 'b']} wide={8.5} ghost {stack} /><p class="pc-txt">{m.artist}<span class="pc-dim">, {mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</span></p></div>
{:else}
  <div class="pc md">{#if m.cover}<svg class="pc-svg cv" viewBox="-6 -6 212 212" aria-hidden="true"><Piece d="M-4 5L92 -5L203 1L199 96L205 201L88 206L0 199L4 110Z" paper="w" lift={2} /><clipPath id="v{id}"><path d="M7 15L93 7L192 12L188 97L193 190L90 195L12 188L15 109Z" /></clipPath><image href={asset(m.cover)} x="5" y="5" width="190" height="192" preserveAspectRatio="xMidYMid slice" clip-path="url(#v{id})" /><path d={path(strip(78, 24, 5))} transform="translate(-22 14) rotate(-42)" fill="var(--accent2)" opacity=".85" /></svg>{/if}
    <div><Cut text={m.title} size={56} by="line" wide={11} papers={['a', 'k']} margin={10} /><p class="pc-txt who">{m.artist}</p><Snip at={progress()} width={540} paper="b" /><p class="pc-num tm"><span>{mmss(position())}</span><span class="pc-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p></div></div>
{/if}
<style>
  .lyr { display: grid; justify-items: var(--al); gap: calc(5px * var(--d)); } .lyr .pc-txt { font-size: calc(23px * var(--t)); margin-inline: .35em; }
  .vis { width: calc(620px * var(--d)); height: calc(222px * var(--d)); } .lp { width: calc(410px * var(--d)); height: calc(410px * var(--d)); }
  .spin { animation: spin 2.4s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }
  .one { display: grid; justify-items: var(--al); } .one .pc-txt { font-size: calc(24px * var(--t)); margin: calc(8px * var(--d)) .5em 0; }
  .md { display: flex; align-items: center; gap: calc(26px * var(--d)); writing-mode: horizontal-tb; text-align: start; } .cv { width: calc(250px * var(--d)); height: calc(250px * var(--d)); } .who { margin: calc(4px * var(--d)) .4em calc(8px * var(--d)); font-size: calc(21px * var(--t)); } .tm { font-size: calc(28px * var(--t)); display: flex; justify-content: space-between; width: calc(540px * var(--d)); }
</style>
