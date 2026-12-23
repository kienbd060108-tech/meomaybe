<script lang="ts">
  import { feed } from '../../lib/data.svelte'
  import { cap, facts, figure, pomodoroStep } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { digits, dot } from './dots'
  import Field from './Field.svelte'
  import Px from './Px.svelte'
  import Ring from './Ring.svelte'
  let { w, edit, set }: FaceProps = $props()
  const rows = $derived(facts(w)), f = $derived(figure(w))
  const work = $derived(w.props.resting ? w.props.rest : w.props.work)
  const H = 9
  // Older samples in ink, the latest one in colour.
  const columns = (h: number[], last: boolean) => h.slice(-36).map((v, i, a) => { if ((i === a.length - 1) !== last) return ''; const x = 36 - a.length + i + .5; let d = ''; for (let k = 0; k < Math.max(1, Math.round(v / 100 * H)); k++) d += dot(x, H - k - .5, .36); return d }).join('')
</script>
{#if w.kind === 'pomodoro'}
  <Ring size={300} rings={[{ n: work, r: 46, dot: 1.5, lit: i => i >= Math.floor((f.frac ?? 0) * work), hot: Math.min(work - 1, Math.floor((f.frac ?? 0) * work)), hotSize: 2.6 }]}>
    <Px rows={digits(f.big)} pitch={7} unlit={false} /><p class="dm dm-s">{f.label}<br /><span class="dm-dim">{f.note}</span></p>
    {#if edit}<button data-live class="dm dm-s dm-hot" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Tạm dừng' : 'Bắt đầu'}</button>{/if}
  </Ring>
{:else if w.kind === 'countdown'}
  <div class="count"><Px rows={digits(f.big)} pitch={20} /><p class="dm dm-m">{f.unit === 'ngày' ? `ngày ${f.label}` : f.label}<br /><span class="dm-dim">{f.note}</span></p>
    {#if +f.big > 0 && +f.big <= 100}<Field n={+f.big} cols={25} lit={+f.big} hot={0} pitch={14} />{/if}</div>
{:else}
  <div class="rows">
    {#each rows as r}
      <div>
        <p class="dm dm-m"><span>{r.label}</span><span class="v">{r.value}<small>{r.unit}</small></span></p>
        {#if w.kind === 'network'}<svg class="dots hist" viewBox="0 0 36 {H}" aria-hidden="true"><path class="off" d={Array.from({ length: 36 }, (_, i) => dot(i + .5, H - .5, .36)).join('')} /><path class="on" d={columns(r.hist, false)} /><path class="hot" d={columns(r.hist, true)} /></svg>
        {:else if r.frac != null}<Field lit={Math.round(r.frac * 100)} hot={Math.round(r.frac * 100) - 1} pitch={14} down />{/if}
        {#if r.note}<p class="dm dm-s dm-dim">{r.note}</p>{/if}
      </div>
    {/each}
    {#if !feed.stats}<p class="dm dm-s dm-dim" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}
  </div>
{/if}
<style>
  .rows { display: flex; flex-direction: column; gap: calc(26px * var(--d)); }
  .rows > div { inline-size: calc(350px * var(--d)); }
  .rows p { display: flex; justify-content: space-between; gap: 1em; }
  .rows .dm-m { margin-block-end: calc(6px * var(--d)); }
  .rows .dm-s { margin-block-start: calc(5px * var(--d)); }
  small { font-size: calc(23px * var(--t)); color: var(--muted); margin-inline-start: .3em; }
  .v { white-space: nowrap; }
  .hist { width: calc(350px * var(--d)); height: calc(88px * var(--d)); }
  .count { display: flex; flex-direction: column; gap: calc(20px * var(--d)); }
  button { background: none; border: 0; cursor: pointer; padding: 4px 10px; }
  :global(.ring) p { margin-top: calc(12px * var(--d)); }
</style>
