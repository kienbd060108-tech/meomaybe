<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { arc, polar, ticks } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import Marks from './Marks.svelte'
  import Scale from './Scale.svelte'
  let { w }: FaceProps = $props()
  const m = $derived(feed.media), at = $derived(progress())
  const l = $derived(w.kind === 'lyrics' ? line(2) : null)
  const bar = (i: number) => audio()?.bins[i] ?? 0
  const axis = $derived.by(() => { if (w.kind !== 'visualizer' || w.cut) return ''; let d = ''; for (let i = 0; i < 95; i++) { const v = 1.5 + bar(Math.abs(47 - i)) * 86; d += `M${(i * 7 + 2).toFixed(0)} ${(90 - v).toFixed(1)}V${(90 + v).toFixed(1)}` } return d })
  const round = $derived.by(() => { if (w.kind !== 'visualizer' || !w.cut) return ''; let d = ''; for (let i = 0; i < 96; i++) { const v = 3 + bar(i < 48 ? i : 95 - i) * 60, a = i * 3.75; d += `M${polar(0, 0, 118, a)}L${polar(0, 0, 118 + v, a)}` } return d })
  const tip = $derived(polar(0, 0, 150, (at ?? 0) * 360))
</script>
{#if w.kind === 'lyrics'}
  <div class="lyr"><i></i><div>
    {#if !l}<p class="ck-txt">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="ck-txt ck-dim">{t}</p>{/each}{/if}
      <p class="ck-ttl now">{#if l.text}<Sung />{:else}<span class="ck-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="ck-txt ck-dim">{t}</p>{/each}{/if}
    {/if}
  </div></div>
{:else if w.kind === 'visualizer'}
  {#if w.cut === 1}<svg class="ck-svg round" viewBox="-190 -190 380 380" aria-hidden="true"><path class="hh" d={round} /><circle class="h" r="112" /><path class="a" d={ticks(0, 0, 100, 112, 4)} /></svg>
  {:else}<svg class="ck-svg axis" viewBox="0 0 664 180" aria-hidden="true"><path class="hh" d={axis} /><path class="a" d="M332 0V6M332 174V180" /></svg>{/if}
{:else if w.kind === 'vinyl'}
  <div class="scan">
    <svg class={['ck-svg', { spin: m?.playing }]} viewBox="-170 -170 340 340" aria-hidden="true"><path class="h" d={ticks(0, 0, 122, 130, 120, 0, 360, i => i % 10 === 0)} /><path class="hh" d={ticks(0, 0, 118, 134, 12)} /><path d={arc(0, 0, 142, 20, 60)} fill="none" stroke="var(--ink)" stroke-width="5" /></svg>
    <svg class="ck-svg" viewBox="-170 -170 340 340" aria-hidden="true"><circle class="h" r="150" />{#if at != null}<path d={arc(0, 0, 150, 0, Math.max(.5, at * 360))} fill="none" stroke="var(--accent)" stroke-width="5" /><circle class="af" cx={tip[0]} cy={tip[1]} r="7" />{/if}</svg>
    <div class="art" style:background-image={m?.cover ? `url("${asset(m.cover)}")` : null}>{#if !m?.cover}<p class="ck-txt">{m?.title ?? NO_MEDIA}</p>{/if}</div>
  </div>
{:else if !m}<p class="ck-txt">{NO_MEDIA}</p>
{:else}
  <div class="song">
    {#if m.cover && w.cut === 0}<div class="pic"><img src={asset(m.cover)} alt="" /><Marks gap={9} arm={20} /></div>{/if}
    <div>
      <p class="ck-ttl">{m.title}</p><p class="ck-txt ck-dim">{m.artist}</p>
      <div class="p"><Scale width={420} n={60} major={10} {at} /></div>
      <p class="ck-txt t"><span class="ck-hot">{mmss(position())}</span><span class="ck-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p>
    </div>
  </div>
{/if}
<style>
  .song { display: flex; align-items: flex-end; gap: calc(32px * var(--d)); margin: calc(9px * var(--d)); }
  .pic { position: relative; flex: none; }
  .pic img { display: block; width: calc(176px * var(--d)); height: calc(176px * var(--d)); object-fit: cover; }
  .song .ck-ttl { font-size: calc(58px * var(--d)); max-inline-size: 9em; }
  .p { margin-block-start: calc(12px * var(--d)); writing-mode: horizontal-tb; }
  .t { display: flex; justify-content: space-between; margin-block-start: calc(4px * var(--d)); font-variant-numeric: tabular-nums; inline-size: calc(420px * var(--d)); }
  .lyr { display: flex; gap: calc(18px * var(--d)); text-align: start; }
  .lyr > i { inline-size: calc(6px * var(--d)); background: var(--accent); margin-block: .3em; }
  .now { margin-block: .07em; font-size: calc(66px * var(--d)); max-inline-size: 13em; --unsung: .55; }
  .lyr .ck-txt { font-size: calc(21px * var(--t)); }
  .axis { width: calc(664px * var(--d)); height: calc(180px * var(--d)); }
  .round { width: calc(380px * var(--d)); height: calc(380px * var(--d)); }
  .scan { position: relative; width: calc(340px * var(--d)); height: calc(340px * var(--d)); writing-mode: horizontal-tb; }
  .scan svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .art { position: absolute; inset: 17%; border-radius: 50%; background: var(--ground) center / cover; display: grid; place-items: center; text-align: center; padding: 8%; box-sizing: border-box; }
  .spin { animation: spin 24s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
