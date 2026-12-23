<script lang="ts">
  import { cap, feed } from '../../lib/data.svelte'
  import { facts, figure, type Fact } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Scale from './Scale.svelte'
  import Trace from './Trace.svelte'
  let { w }: FaceProps = $props()
  const rows = $derived(facts(w)), f = $derived(figure(w))
  // Three cities on one 24-hour ruler, earliest first; each label hangs a step lower so leaders never cross.
  const zones = $derived(rows.filter(z => z.frac != null).toSorted((a, b) => a.frac! - b.frac!))
  const RW = 620
  const flip = (z: Fact) => z.frac! > .6
</script>
{#if w.kind === 'worldclock'}
  <div class="zones">
    <Scale width={RW} n={48} major={4} marks={zones.map(z => z.frac!)} up />
    <div class="legs" style:--n={zones.length}>
      {#each zones as z, i}<div class={{ flip: flip(z) }} style:left={flip(z) ? null : `${z.frac! * 100}%`} style:right={flip(z) ? `${(1 - z.frac!) * 100}%` : null} style:--i={flip(z) ? zones.filter(flip).length - 1 - zones.filter(flip).indexOf(z) : zones.length - 1 - i - zones.filter(flip).length}><p><span class="ck-ttl">{z.value}</span> <span class="ck-txt">{z.label}</span></p></div>{/each}
    </div>
  </div>
{:else if w.kind === 'system' || w.kind === 'network'}
  <div class="traces">
    {#each rows as r, i}<div><Trace hist={r.hist} flip={w.kind === 'network' && i === 1} /><p class="ck-num">{r.value}<small>{r.unit}</small></p><p class="ck-txt">{r.label}{#if r.note}<br /><span class="ck-dim">{r.note}</span>{/if}</p></div>{/each}
    {#if !feed.stats}<p class="ck-txt ck-dim" style="position:absolute;top:100%;left:0;white-space:nowrap">Đang đọc thông số máy</p>{/if}
  </div>
{:else if w.kind === 'disks' || (w.kind === 'battery' && rows[0].frac == null)}
  <div class="rules">{#each rows as r}<div><p class="ck-txt">{r.label} <span class="ck-dim">{r.note}</span></p>{#if r.frac != null}<Scale width={380} n={50} at={r.frac} />{/if}<p class="ck-ttl">{r.value} <span class="ck-txt ck-dim">{r.unit}</span></p></div>{/each}</div>
{:else}
  <div class="one">
    <p class="ck-num">{f.big}<small>{f.unit === 'ngày' ? '' : f.unit}</small></p>
    <p class="ck-txt">{f.unit === 'ngày' ? `ngày ${f.label}` : cap(f.label)}<br /><span class="ck-dim">{f.note}</span></p>
    <div><Scale width={480} n={w.kind === 'year' ? 48 : 50} major={w.kind === 'year' ? 4 : 5} at={f.frac} /></div>
  </div>
{/if}
<style>
  .zones, .traces, .rules, .one { writing-mode: horizontal-tb; text-align: start; }
  .zones { width: calc(620px * var(--d)); }
  .legs { position: relative; height: calc((var(--n) * 38px + 8px) * var(--t)); }
  .legs div { position: absolute; top: 0; height: calc((var(--i) * 38px + 22px) * var(--t)); border-left: 1.5px solid var(--accent); }
  .legs p { margin: 0; position: absolute; left: calc(8px * var(--d)); bottom: calc(-16px * var(--t)); white-space: nowrap; line-height: 1.1; }
  .legs .flip { border-left: 0; border-right: 1.5px solid var(--accent); }
  .legs .flip p { left: auto; right: calc(8px * var(--d)); }
  .legs .ck-ttl { font-size: calc(30px * var(--t)); }
  .traces { display: grid; gap: calc(26px * var(--d)); }
  .traces > div { display: grid; grid-template-columns: auto auto; grid-template-rows: auto auto; gap: calc(9px * var(--d)) calc(20px * var(--d)); justify-content: start; align-items: end; }
  .traces > div > :global(svg) { grid-row: 1 / 3; }
  .traces .ck-num { font-size: calc(44px * var(--d)); font-stretch: 105%; align-self: start; }
  .traces .ck-txt { align-self: end; line-height: 1.15; max-width: 12em; }
  small { font-size: calc(18px * var(--t)); font-stretch: 85%; font-weight: 500; letter-spacing: 0; margin-left: .35em; color: var(--muted); }
  .rules { display: grid; gap: calc(22px * var(--d)); }
  .rules .ck-ttl { font-size: calc(34px * var(--d)); }
  .one { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: end; gap: calc(18px * var(--d)); }
  .one .ck-num { font-size: calc(140px * var(--d)); }
  .one .ck-num small { font-size: calc(48px * var(--d)); }
  .one > .ck-txt { text-box: trim-end cap alphabetic; max-width: 15em; }
  .one > div { grid-column: 1 / -1; }
</style>
