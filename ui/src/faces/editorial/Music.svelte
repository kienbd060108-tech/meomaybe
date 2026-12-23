<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { curve } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  let { w }: FaceProps = $props()
  const m = $derived(feed.media)
  const l = $derived(w.kind === 'lyrics' ? line(2) : null)

  // A ridge line of sound: low notes in the middle, falling away to both sides like hills at dusk.
  const ridge = $derived.by(() => {
    if (w.kind !== 'visualizer') return ''
    const b = audio()?.bins
    const h = (i: number) => b ? (b[Math.min(47, i * 2)] + b[Math.min(47, i * 2 + 1)]) / 2 : 0
    const p: [number, number][] = [[0, 160]]
    for (let i = 23; i >= 0; i--) p.push([(23 - i) * 15 + 8, 158 - h(i) * 150])
    for (let i = 1; i < 24; i++) p.push([(23 + i) * 15 + 8, 158 - h(i) * 150])
    p.push([712, 160])
    return curve(p) + 'Z'
  })
</script>
{#if w.kind === 'lyrics'}
  <div class={['lyr', { stack: w.cut === 1 }]}>
    {#if !l}<p class="ed-txt">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="ed-txt ed-dim">{t}</p>{/each}{/if}
      <p class="ed-big now">{#if l.text}<Sung />{:else}<span class="ed-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="ed-txt ed-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <svg class="ridge" viewBox="0 0 712 162" aria-hidden="true"><path d={ridge} fill="var(--ink)" /></svg>
{:else if w.kind === 'vinyl'}
  <div class={['sleeve', { playing: m?.playing }]}>
    <div class="disc"><i style:background-image={m?.cover ? `url("${asset(m.cover)}")` : null}></i></div>
    <div class="cover">{#if m?.cover}<img src={asset(m.cover)} alt="" />{:else}<span class="ed-txt">{m ? m.album || m.title : NO_MEDIA}</span>{/if}</div>
  </div>
{:else if !m}
  <p class="ed-txt">{NO_MEDIA}</p>
{:else}
  <div class={['song', { large: w.cut === 1 }]}>
    {#if m.cover}<img src={asset(m.cover)} alt="" />{/if}
    <div>
      <!-- The title is its own progress bar: what has been heard is in full ink. -->
      <p class="ed-big title" style:--p="{(progress() ?? 1) * 100}%">{m.title}</p>
      <p class="ed-txt">{m.artist}{#if m.durationMs}<span class="ed-dim">, đã nghe {mmss(position())} trong {mmss(m.durationMs)}</span>{/if}</p>
    </div>
  </div>
{/if}
<style>
  .song { display: flex; align-items: flex-end; gap: calc(22px * var(--d)); }
  .song img { width: calc(128px * var(--d)); height: calc(128px * var(--d)); object-fit: cover; flex: none; }
  .song .title { font-size: calc(74px * var(--d)); max-inline-size: 9.5em; line-height: 1.1; font-weight: 300; mask-image: linear-gradient(90deg, #000 var(--p), #0009 calc(var(--p) + 1%)); }
  :global(.vertical) .song .title { mask-image: linear-gradient(180deg, #000 var(--p), #0009 calc(var(--p) + 1%)); }
  .song.large { flex-direction: column; align-items: flex-start; }
  .song.large img { width: calc(340px * var(--d)); height: calc(340px * var(--d)); }
  .song .ed-txt { max-inline-size: 34em; }
  .lyr .now { font-size: calc(72px * var(--d)); max-inline-size: 13em; font-weight: 300; line-height: 1.14; --unsung: .55; }
  .stack .now { font-size: calc(62px * var(--d)); margin-block: calc(10px * var(--d)); }
  .stack .ed-txt { font-size: calc(20px * var(--t)); }
  .ridge { width: calc(712px * var(--d)); height: calc(162px * var(--d)); display: block; }
  .sleeve { position: relative; width: calc(452px * var(--d)); height: calc(300px * var(--d)); }
  .cover, .cover img { position: absolute; inset: 0 auto 0 0; width: calc(300px * var(--d)); height: calc(300px * var(--d)); object-fit: cover; }
  .cover { background: var(--ink); color: var(--ground); box-shadow: 14px 0 26px -12px #000a; writing-mode: horizontal-tb; }
  .cover span { position: absolute; left: 20px; right: 20px; bottom: 18px; }
  .disc { position: absolute; right: 0; top: calc(6px * var(--d)); width: calc(288px * var(--d)); height: calc(288px * var(--d)); border-radius: 50%;
    background: conic-gradient(from 20deg, #fff0 0 8%, #ffffff2b 12%, #fff0 17% 50%, #ffffff1f 60%, #fff0 66%), repeating-radial-gradient(circle, #0d0d0e 0 1.2px, #1d1d20 1.2px 2.6px); animation: spin 1.8s linear infinite paused; }
  .playing .disc { animation: spin 1.8s steps(54) infinite; }
  .disc i { position: absolute; inset: 33%; border-radius: 50%; background: var(--accent) center / cover; }
  .disc::after { content: ''; position: absolute; inset: 48.4%; border-radius: 50%; background: #eee; }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
