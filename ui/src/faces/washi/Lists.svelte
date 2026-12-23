<script lang="ts">
  import { minute } from '../../lib/data.svelte'
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { DAYS, enso, pull, straight } from './ink'
  import Seal from './Seal.svelte'
  let { w, edit, set }: FaceProps = $props()
  const items = $derived(todos(w)), h = $derived(habit(w)), now = $derived(minute())
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
</script>
{#if w.kind === 'worldclock'}
  <!-- Shop curtain on a bamboo rod, one cloth per city; the crest says whether it is day there. -->
  <div class="wa nor"><i></i>{#each facts(w) as z}<div><b></b><b></b><b></b><span class="wa-kj" aria-hidden="true">{z.frac == null ? '時' : z.frac > .25 && z.frac < .75 ? '昼' : '夜'}</span><p class="wa-num">{z.value}</p><p class="wa-ttl">{z.label}</p><p class="wa-txt">{z.note}</p></div>{/each}</div>
{:else if w.kind === 'peripherals'}
  <div class="wa gear">{#each facts(w) as p, i}<Seal text={i ? '鍵' : '鼠'} size={70} seed={i + 5} open={i > 0} /><div><p class="wa-ttl">{p.value}</p><p class="wa-txt wa-dim">{p.label}</p></div>{/each}</div>
{:else if w.kind === 'habit'}
  <!-- A stamp card: every day kept gets its own weekday pressed in red. -->
  <div class="wa hab"><p class="wa-ttl"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p><div class="week">{#each h.days as d, i}<button data-live disabled={!edit} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><span style:rotate={d.done ? `${[-5, 3, -2, 6, -4, 2, -3][i]}deg` : null} class={{ no: !d.done }}><Seal text={DAYS[(now.getDay() - 6 + i + 7) % 7]} size={52} seed={i + 1} open={!d.done} color={d.done ? 'var(--accent)' : 'var(--ink)'} /></span><span class={['wa-txt', d.today ? 'wa-hot' : 'wa-dim']}>{d.label}</span></button>{/each}</div><p class="wa-txt">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p></div>
{:else}
  <ul class="wa">{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}><svg class="wa-svg" viewBox="-24 -24 48 48" aria-hidden="true"><path d={enso(16, 6, 200 + i * 40, 335, i + 3)} fill={t.done ? 'var(--accent)' : 'var(--ink)'} /></svg></button><span class="wa-ttl"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" />{#if t.done}<svg class="cross" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d={pull(straight(0, 12, 300, 8, 3), 7, i + 2, { hairs: 6, dry: .8 })} fill="var(--accent)" /></svg>{/if}</span></li>{:else}<li class="wa-ttl">Bút đã gác, việc đã xong</li>{/each}
    {#if edit}<li><button data-live class="add wa-txt wa-hot" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul>
{/if}
<style>
  .nor { --cloth: color-mix(in oklab, var(--accent) 62%, #1a1b2c); position: relative; display: flex; gap: calc(5px * var(--d)); writing-mode: horizontal-tb; text-align: center; padding: calc(17px * var(--d)) calc(16px * var(--d)) 0; filter: drop-shadow(0 calc(11px * var(--d)) calc(10px * var(--d)) #0006); }
  .nor > i { position: absolute; left: 0; right: 0; top: calc(7px * var(--d)); height: calc(12px * var(--d)); border-radius: 6px; background: linear-gradient(#fff5, #fff0 35%, #0005), repeating-linear-gradient(90deg, #7a5a2c 0 3px, #c9a56a 3px calc(118px * var(--d))); }
  .nor > div { position: relative; display: grid; justify-items: center; align-content: start; min-width: calc(134px * var(--d)); padding: calc(34px * var(--d)) calc(22px * var(--d)) calc(38px * var(--d)); color: #f7f0e0; background: linear-gradient(90deg, #0003, #fff1 18%, #0000 40%, #0002 64%, #fff1 82%, #0003), linear-gradient(#0003, #0000 14%), var(--cloth); clip-path: polygon(0 calc(-20px * var(--d)), 100% calc(-20px * var(--d)), 99% 60%, 100% 97%, 84% 98.5%, 66% 97.5%, 45% 99.6%, 22% 98.2%, 0 100%, 1% 50%); }
  .nor b { position: absolute; top: calc(-11px * var(--d)); left: 12%; width: calc(17px * var(--d)); height: calc(16px * var(--d)); background: linear-gradient(90deg, #0004, #fff2 50%, #0004), var(--cloth); } .nor b:nth-child(2) { left: 50%; translate: -50%; } .nor b:nth-child(3) { left: auto; right: 12%; }
  .nor .wa-kj { font-size: calc(54px * var(--d)); display: grid; place-items: center; width: calc(88px * var(--d)); height: calc(88px * var(--d)); border-radius: 50%; box-shadow: inset 0 0 0 calc(3px * var(--d)) #f7f0e0; } .nor .wa-num { font-size: calc(52px * var(--d)); margin: calc(24px * var(--d)) 0 calc(8px * var(--d)); } .nor .wa-ttl { font-size: calc(28px * var(--d)); } .nor .wa-txt { font-size: calc(20px * var(--t)); }
  .gear { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(16px * var(--d)) calc(20px * var(--d)); text-align: start; } .gear .wa-ttl { font-size: calc(38px * var(--d)); line-height: 1.28; }
  .hab { display: grid; justify-items: var(--al); gap: calc(8px * var(--d)); } .hab .wa-ttl { font-size: calc(54px * var(--d)); line-height: 1.3; } .week { display: flex; gap: calc(9px * var(--d)); writing-mode: horizontal-tb; } .no { opacity: .55; }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; display: grid; justify-items: center; gap: 6px; } button:disabled { cursor: inherit; }
  ul { list-style: none; margin: 0; padding: 0; text-align: start; } li { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(14px * var(--d)); } li button svg { width: calc(42px * var(--d)); height: calc(42px * var(--d)); } li .wa-ttl, li.wa-ttl { position: relative; font-size: calc(36px * var(--d)); max-inline-size: 14em; } li.done .wa-ttl { color: var(--muted); }
  .cross { position: absolute; left: -2%; top: calc(50% - .1em); width: 104%; height: .34em; opacity: .85; pointer-events: none; } :global(.vertical) .cross { display: none; }
</style>
