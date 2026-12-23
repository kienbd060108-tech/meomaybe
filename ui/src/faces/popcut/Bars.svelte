<script lang="ts">
  import { cap, feed } from '../../lib/data.svelte'
  import { facts, figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Cut from './Cut.svelte'
  import Piece from './Piece.svelte'
  import { path, strip, tone } from './scissors'
  import Snip from './Snip.svelte'
  let { w, edit, set }: FaceProps = $props()
  const rows = $derived(facts(w)), f = $derived(figure(w))
  const DOTS = tone(0, 0, 430, 40, 9, 4.6, u => Math.max(0, u - .15))
</script>
{#if w.kind === 'pomodoro'}
  <div class="pc pm"><Cut text={f.big} size={150} by="letter" papers={['a', 'w', 'k', 'w', 'a']} seed={3} margin={9} /><Snip at={f.frac} width={600} paper="b" /><div><Cut text={f.label} size={34} by="line" papers={['w']} margin={16} /><p class="pc-txt">{cap(f.note)}</p>{#if edit}<button data-live class="pc-txt" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Đặt kéo xuống' : 'Bắt đầu cắt'}</button>{/if}</div></div>
{:else if w.kind === 'battery'}
  <div class="pc bt"><svg class="pc-svg" viewBox="0 0 250 128" aria-hidden="true"><Piece d="M3 9L118 4L222 8L224 40L245 43L243 86L223 88L221 121L104 124L0 119Z" paper="k" lift={1.6} />{#each { length: 5 } as _, i}{const v = $derived((f.frac ?? 0) * 5 - i)}{#if v > .05}<g transform="translate({16 + i * 40} {i % 2 ? 19 : 22})"><Piece d={path(strip(Math.max(7, 34 * Math.min(1, v)), 84, i + 2))} paper={(f.frac ?? 0) < .2 ? 'b' : i % 2 ? 'w' : 'a'} /></g>{/if}{/each}</svg>
    <div>{#if f.frac == null}<Cut text={f.label} size={44} by="line" papers={['w']} />{:else}<Cut text="{f.big}%" size={104} by="letter" papers={['w', 'a', 'k']} seed={4} />{/if}<p class="pc-txt">{f.frac == null ? '' : 'Pin, '}{f.note}</p></div></div>
{:else}
  <div class="pc bars">{#each rows as r, i}<div><p><Cut text={r.label} size={26} papers={[['k', 'w', 'b'][i % 3]]} by="line" margin={16} seed={i + 1} /><span class={r.frac == null ? 'pc-txt' : 'pc-num v'}>{r.value}<small class="pc-txt"> {r.unit}</small></span></p>
      {#if r.frac != null}<svg class="pc-svg" viewBox="0 0 430 40" aria-hidden="true"><path d={path(strip(430, 40, i + 7))} fill="var(--ink)" opacity=".16" /><Piece d={path(strip(Math.max(12, 430 * r.frac), 40, i + 3))} paper={i % 2 ? 'b' : 'a'} dots={DOTS} lift={1.4} /></svg>{/if}{#if r.note}<p class="pc-txt nt">{r.note}</p>{/if}</div>{/each}
    {#if !feed.stats}<p class="pc-txt" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}</div>
{/if}
<style>
  .bars { display: grid; gap: calc(20px * var(--d)); writing-mode: horizontal-tb; text-align: start; width: calc(430px * var(--d)); } .bars p { margin: 0; } .bars p:first-child { display: flex; justify-content: space-between; align-items: center; } .bars .v { font-size: calc(54px * var(--d)); line-height: 1; } .bars svg { width: calc(430px * var(--d)); height: calc(40px * var(--d)); margin-top: calc(8px * var(--d)); } .bars .nt { margin-top: calc(9px * var(--d)); }
  .bt { display: flex; align-items: center; gap: calc(26px * var(--d)); text-align: start; } .bt svg { width: calc(250px * var(--d)); height: calc(128px * var(--d)); } .bt .pc-txt { margin-inline-start: .5em; }
  .pm { writing-mode: horizontal-tb; width: max-content; text-align: start; } .pm > div:last-child { display: flex; align-items: center; gap: calc(20px * var(--d)); margin-top: calc(4px * var(--d)); } button { background: none; border: 0; padding: 0; color: var(--ink); text-decoration: underline; text-underline-offset: .2em; cursor: pointer; }
</style>
