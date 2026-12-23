<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Flaps from './Flaps.svelte'
  import House from './House.svelte'
  import Strip from './Strip.svelte'
  let { w }: FaceProps = $props()
  const m = $derived(feed.media), l = $derived(w.kind === 'lyrics' ? line(1) : null)
  const COLS = 26, ROWS = 9, N = 7
  const level = (i: number) => Math.round((audio()?.bins[Math.floor(i * 1.85)] ?? 0) * ROWS)
</script>
{#if w.kind === 'lyrics'}
  {#if !l}<div class="fl"><Flaps text={m ? NO_LYRICS : NO_MEDIA} size={46} cols={19} /></div>
  {:else}<div class="fl lyr">
    {#if w.cut === 1}{#each l.prev as t}<p class="fl-txt fl-dim">{t}</p>{/each}{/if}
    <Flaps text={l.text || l.next[0] || ''} size={66} cols={17} rows={2} fill lit={l.text ? l.word : -1} />
    {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="fl-txt fl-dim">{t}</p>{/each}{/if}</div>{/if}
{:else if w.kind === 'visualizer'}
  <div class="fl wall" style:--rows={ROWS}>{#each { length: COLS } as _, i}<i style:--n={level(i)}></i>{/each}</div>
{:else if w.kind === 'vinyl'}
  <!-- The cover cut over a wall of flaps. A new song turns them over from the top left corner. -->
  <div class="fl cover">{#key m?.cover}{#each { length: N * N } as _, i}{const x = i % N, y = Math.floor(i / N)}<i style:--wait="{(x + y) * 45}ms" style:background-image={m?.cover ? `url("${asset(m.cover)}")` : null} style:background-position="{x / (N - 1) * 100}% {y / (N - 1) * 100}%"></i>{/each}{/key}</div>
{:else if !m}<div class="fl"><Flaps text={NO_MEDIA} size={46} cols={19} /></div>
{:else if w.cut === 1}
  <div class="fl one"><Flaps text={m.title} size={84} cols={18} /><p class="fl-txt">{m.artist}<span class="fl-dim">, {mmss(position())}</span></p></div>
{:else}
  <House><div class="trip"><div class="wide"><Flaps text={m.title} size={52} cols={18} fill /></div><div class="wide"><Flaps text={m.artist} size={33} cols={27} fill /></div>
    <span class="t"><span class="fl-txt h">Đã chạy</span><Flaps text={mmss(position())} size={48} cols={5} fill end digit quick /></span><Strip at={progress()} n={24} w={13} h={38} /><span class="t"><span class="fl-txt h">Tới ga cuối</span><Flaps text={m.durationMs ? mmss(m.durationMs) : '…'} size={48} cols={5} fill end digit /></span></div></House>
{/if}
<style>
  .lyr { display: grid; justify-items: var(--al); gap: calc(10px * var(--d)); }
  .lyr .fl-txt { font-size: calc(26px * var(--t)); }
  .one { display: grid; justify-items: var(--al); gap: calc(14px * var(--d)); }
  .one .fl-txt { font-size: calc(26px * var(--t)); }
  .wall { --p: calc(24px * var(--d)); display: flex; gap: calc(4px * var(--d)); position: relative; writing-mode: horizontal-tb; width: max-content; height: calc(var(--p) * var(--rows)); }
  .wall i { width: calc(22px * var(--d)); height: 100%; background:
    repeating-linear-gradient(#0000 0 calc(var(--p) * .42), #0a0a0b calc(var(--p) * .42) calc(var(--p) * .48), #0000 calc(var(--p) * .48) var(--p)), linear-gradient(0deg, var(--chalk) calc(var(--p) * var(--n)), var(--tile) calc(var(--p) * var(--n)));
    mask: repeating-linear-gradient(#000 0 calc(var(--p) * .88), #0000 calc(var(--p) * .88) var(--p)); }
  .cover { display: grid; grid-template-columns: repeat(7, calc(50px * var(--d))); gap: calc(4px * var(--d)); writing-mode: horizontal-tb; width: max-content; }
  .cover i { position: relative; height: calc(50px * var(--d)); background: var(--tile) 0 0 / 740%; border-radius: 2px; box-shadow: 0 0 0 1px #0b0b0d, 0 2px 0 1px #3a3c41, 0 calc(12px * var(--d)) calc(16px * var(--d)) #0006; animation: turn .34s cubic-bezier(.4, 0, .3, 1) var(--wait) backwards; }
  .cover i::after { content: ''; position: absolute; inset: 0; background: linear-gradient(#ffffff2e, #0000 16%, #0000 calc(50% - 1px), #000c calc(50% - 1px) calc(50% + 1px), #0005 calc(50% + 1px), #0000 66%); }
  @keyframes turn { from { transform: perspective(300px) rotateX(-90deg); filter: brightness(.4); } }
  .trip { display: grid; grid-template-columns: auto 1fr auto; align-items: end; justify-items: center; gap: calc(14px * var(--d)) calc(18px * var(--d)); }
  .wide { grid-column: 1 / -1; justify-self: start; }
  .t { display: grid; gap: calc(6px * var(--d)); }
  .t:last-child { justify-items: end; }
  .h { color: #a9a69c; font-size: calc(19px * var(--t)); }
</style>
