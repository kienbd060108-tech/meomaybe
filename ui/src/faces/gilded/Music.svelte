<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { polar } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import Gauge from './Gauge.svelte'
  import Gold from './Gold.svelte'
  import Metal from './Metal.svelte'
  import { ball, dagger, diamond, divider, guilloche, leaf } from './orn'
  let { w }: FaceProps = $props()
  const m = $derived(feed.media)
  const l = $derived(w.kind === 'lyrics' ? line(2) : null)
  const wreath = Array.from({ length: 36 }, (_, i) => { const a = i * 10, [x, y] = polar(0, 0, 132, a); return leaf(x, y, a - 28, 30, 1.2, 9) + leaf(x, y, a + 18, 22, -1.6, 7) }).join('')
  // Blades of thorn standing in a row, tallest in the middle.
  const spikes = $derived.by(() => {
    if (w.kind !== 'visualizer') return ''
    const b = audio()?.bins; let d = ''
    for (let i = 0; i < 49; i++) { const k = Math.abs(i - 24), v = b?.[k * 2 > 47 ? 47 : k * 2] ?? 0, x = (i - 24) * 13.5, H = 7 + v * 150, W = 4.6 - k * .06; d += `M${x - W} 0Q${x - W * .25} ${-H * .35} ${x} ${-H}Q${x + W * .25} ${-H * .35} ${x + W} 0Q${x} ${4 + v * 14} ${x - W} 0Z` }
    return d
  })
</script>
{#if w.kind === 'lyrics'}
  <div class="gi lyr">
    {#if !l}<p class="gi-body gi-it">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="gi-body gi-dim">{t}</p>{/each}{/if}
      <p class="gi-goth now">{#if l.text}<Sung />{:else}<span class="gi-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="gi-body gi-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <div class="gi"><Gold box="-340 -164 680 184" w={680} h={184}>{#snippet children(metal)}<path d={spikes} fill={metal} /><path d={diamond(-334, 0, 5, 8) + diamond(334, 0, 5, 8)} fill={metal} />{/snippet}</Gold></div>
{:else if w.kind === 'vinyl'}
  <div class="gi medal">
    <div class={['spin', { on: m?.playing }]}><Gold box="-170 -170 340 340" w={340} h={340}>{#snippet children(metal)}
      <Metal d={wreath} fill={metal} /><g fill="none" stroke={metal}><circle r="116" stroke-width="5" /><circle r="124" stroke-width="1" /><path d={guilloche(116, 5, 60)} stroke="var(--ground)" stroke-width=".8" opacity=".5" /></g>
      <Metal d={[0, 90, 180, 270].map(a => dagger(a, 128, 169, 6)).join('')} fill="var(--g2)" />
    {/snippet}</Gold></div>
    <div class="art" style:background-image={m?.cover ? `url("${asset(m.cover)}")` : null}>{#if !m?.cover}<p class="gi-body">{m?.title ?? NO_MEDIA}</p>{/if}</div>
  </div>
{:else if !m}<p class="gi gi-body gi-it">{NO_MEDIA}</p>
{:else if w.cut === 1}
  <div class="gi land">
    <p class="gi-caps gi-gold">{m.artist}</p>
    <p class="gi-goth">{m.title}</p>
    <Gold box="-420 -22 840 44" w={840} h={44}>{#snippet children(metal)}<Metal d={divider(412)} fill={metal} />{/snippet}</Gold>
    <p class="gi-body gi-dim">{mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</p>
  </div>
{:else}
  <div class="gi boss">
    <p class="gi-caps"><span>{m.title}</span><span class="gi-body gi-dim">{m.artist}</span></p>
    <Gauge value={progress() ?? 0} width={860} thick={13} hue="#a3242a" />
    <p class="gi-body time"><span>{mmss(position())}</span><span class="gi-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p>
  </div>
{/if}
<style>
  .lyr .now { font-size: calc(80px * var(--d)); max-inline-size: 13em; line-height: 1.12; --unsung: .55; }
  .lyr .gi-body { font-size: calc(26px * var(--t)); font-style: italic; }
  .medal { position: relative; width: calc(340px * var(--d)); height: calc(340px * var(--d)); writing-mode: horizontal-tb; }
  .art { position: absolute; inset: 17%; border-radius: 50%; background: #0c0a09 center / cover; display: grid; place-items: center; text-align: center; padding: 8%; box-sizing: border-box; box-shadow: inset 0 0 26px 6px #000b; }
  .on { animation: spin 60s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .land { display: grid; justify-items: center; text-align: center; writing-mode: horizontal-tb; }
  .land .gi-goth { font-size: calc(112px * var(--d)); margin: calc(2px * var(--d)) 0 calc(8px * var(--d)); max-width: 9em; }
  .boss p { display: flex; justify-content: space-between; align-items: baseline; gap: 2em; }
  .boss .gi-caps { font-size: calc(34px * var(--d)); margin-block-end: calc(-1px * var(--d)); padding-inline: calc(46px * var(--d)); }
  .time { padding-inline: calc(46px * var(--d)); margin-block-start: calc(-2px * var(--d)); font-variant-numeric: lining-nums tabular-nums; }
</style>
