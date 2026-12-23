<script lang="ts">
  import { cap, minute, sayDate, sayHour, sayMinute, two } from '../../lib/data.svelte'
  import { facts } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Face from './Face.svelte'
  import Piece from './Piece.svelte'
  import { disc, path, tone } from './scissors'
  let { w }: FaceProps = $props()
  const now = $derived(minute()), h = $derived(now.getHours()), m = $derived(now.getMinutes())
  const SUN = tone(-250, -250, 500, 500, 21, 11, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 2; return r > 1 ? 0 : 1 - r ** 1.6 })
</script>
{#if w.kind === 'worldclock'}
  <div class="pc zones">{#each facts(w) as z, i}<div><Face h={z.frac == null ? 10 : Math.floor(z.frac * 24 + 1e-6)} m={z.frac == null ? 10 : Math.round(z.frac * 1440) % 60} size={170} paper={['w', 'k', 'a'][i % 3]} hand={['k', 'w', 'k'][i % 3]} other={['a', 'b', 'w'][i % 3]} seed={i * 3 + 1} /><p class="pc-num z">{z.value}</p><p class="pc-txt">{z.label}<br /><span class="pc-dim">{z.note}</span></p></div>{/each}</div>
{:else if w.cut === 1}
  <div class="pc say"><Cut text={cap(sayHour(now))} size={104} papers={['a', 'w', 'k']} seed={2} ghost stack={w.orient === 'vertical'} /><Cut text={sayMinute(now)} size={66} papers={['w', 'k', 'b', 'w', 'a']} seed={5} stack={w.orient === 'vertical'} /><p class="pc-txt">{sayDate(now)}</p></div>
{:else if w.cut === 2}
  <div class="pc face"><Face {h} {m} size={470} full /><Cut text={sayDate(now)} size={24} by="line" papers={['w']} margin={18} /></div>
{:else}
  <div class="pc digits"><svg class="pc-svg halo" viewBox="-250 -250 500 500" aria-hidden="true"><path d={SUN} fill="var(--accent2)" /></svg>
    <div><Cut text={two(h)} size={270} by="letter" papers={['a', 'w']} seed={1} ghost margin={9} /><svg class="pc-svg colon" viewBox="-20 -60 40 120" aria-hidden="true"><g transform="translate(0 -30)"><Piece d={path(disc(17, 6, 2))} paper="k" /></g><g transform="translate(1 32)"><Piece d={path(disc(17, 5, 8))} paper="b" /></g></svg><Cut text={two(m)} size={270} by="letter" papers={['k', 'a']} seed={3} ghost margin={9} /></div>
    <Cut text={sayDate(now)} size={28} by="line" papers={['w']} margin={18} seed={4} /></div>
{/if}
<style>
  .digits { position: relative; isolation: isolate; writing-mode: horizontal-tb; width: max-content; } .digits > div:nth-child(2) { display: flex; align-items: center; } .digits > :global(.line) { margin: calc(4px * var(--d)) 0 0 calc(56px * var(--d)); }
  .halo { position: absolute; z-index: -1; right: calc(-20px * var(--d)); top: calc(-70px * var(--d)); width: calc(460px * var(--d)); height: calc(460px * var(--d)); opacity: .85; } .colon { width: calc(44px * var(--d)); height: calc(132px * var(--d)); }
  .say { display: grid; justify-items: var(--al); gap: calc(6px * var(--d)); writing-mode: horizontal-tb; } .say .pc-txt { font-size: calc(24px * var(--t)); margin: calc(10px * var(--d)) .3em 0; }
  .face { display: grid; justify-items: center; writing-mode: horizontal-tb; } .face > :global(.line) { margin-top: calc(6px * var(--d)); }
  .zones { display: flex; gap: calc(30px * var(--d)); writing-mode: horizontal-tb; text-align: center; } .zones > div { display: grid; justify-items: center; } .z { font-size: calc(54px * var(--d)); line-height: 1.1; margin-top: calc(10px * var(--d)); }
</style>
