<script lang="ts">
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import { dot } from './dots'
  import Field from './Field.svelte'
  import Halftone from './Halftone.svelte'
  let { w }: FaceProps = $props()
  const m = $derived(feed.media)
  const l = $derived(w.kind === 'lyrics' ? line(2) : null)
  const at = $derived(Math.floor((progress() ?? 0) * 40))
  const disc = Array.from({ length: 9 }, (_, i) => { const r = 23 + i * 3, n = Math.round(r * 2.1); return Array.from({ length: n }, (_, k) => dot(...polar(50, 50, r, k * 360 / n + i * 7), (k * 7 + i * 13) % 11 < 3 ? .55 : .95)).join('') }).join('')
  const COLS = 32, ROWS = 12
  const level = (i: number) => { const b = audio()?.bins; return b ? Math.round((b[Math.floor(i * 1.5)] ?? 0) * ROWS) : 0 }
</script>
{#if w.kind === 'lyrics'}
  <div class="lyr">
    {#if !l}<p class="dm dm-s">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="dm dm-s dm-dim">{t}</p>{/each}{/if}
      <p class="dm dm-l now">{#if l.text}<Sung />{:else}<span class="dm-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="dm dm-s dm-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <div class="vis" style:--rows={ROWS}>{#each { length: COLS } as _, i}<i style:height="calc(var(--p) * {level(i)})"></i>{/each}</div>
{:else if w.kind === 'vinyl'}
  <div class="disc">
    <svg class={['dots', { spin: m?.playing }]} viewBox="0 0 100 100" aria-hidden="true"><path class="on" d={disc} /></svg>
    <svg class="dots" viewBox="0 0 100 100" aria-hidden="true">{#if m}<path class="hot" d={dot(...polar(50, 50, 49, (progress() ?? 0) * 360), 1.9)} />{/if}</svg>
    <div>{#if m?.cover}<Halftone src={m.cover} n={18} size={132} round />{/if}</div>
  </div>
{:else if !m}<p class="dm dm-s">{NO_MEDIA}</p>
{:else}
  <div class="song">
    {#if m.cover && w.cut === 0}<Halftone src={m.cover} size={216} n={30} />{/if}
    <div>
      <p class="dm dm-l">{m.title}</p>
      <p class="dm dm-s dm-dim artist">{m.artist}</p>
      <Field n={40} cols={40} lit={at} hot={m.durationMs ? at : -1} pitch={10.5} />
      <p class="dm dm-s times"><span>{mmss(position())}</span><span class="dm-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p>
    </div>
  </div>
{/if}
<style>
  .song { display: flex; align-items: flex-end; gap: calc(28px * var(--d)); }
  .song .dm-l { max-inline-size: 8em; line-height: 1.06; }
  .artist { margin-block: calc(2px * var(--d)) calc(18px * var(--d)); }
  .times { display: flex; justify-content: space-between; margin-block-start: calc(6px * var(--d)); inline-size: calc(420px * var(--d)); }
  .now { max-inline-size: 11em; --unsung: .5; }
  .lyr .dm-s { font-size: calc(28px * var(--t)); }
  .disc { position: relative; width: calc(330px * var(--d)); height: calc(330px * var(--d)); }
  .disc svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .disc div { position: absolute; inset: 0; display: grid; place-items: center; writing-mode: horizontal-tb; }
  .spin { animation: spin 14s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .vis { --p: calc(13px * var(--d)); --dot: radial-gradient(circle, var(--ink) 36%, transparent 42%) 0 100% / var(--p) var(--p); display: flex; align-items: flex-end; height: calc(var(--p) * var(--rows)); width: calc(var(--p) * 32); position: relative; writing-mode: horizontal-tb; }
  .vis::before { content: ''; position: absolute; inset: 0; background: var(--dot); opacity: .13; }
  .vis i { width: var(--p); background: var(--dot); }
</style>
