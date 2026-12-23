<script lang="ts">
  import { arc, polar, ticks } from '../kit/draw'
  import Edit from '../kit/Edit.svelte'
  import { facts, habit, todos, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import { dot, FIGURES, figureIn, hatch, spike } from './sky'
  let { w, edit, set }: FaceProps = $props()
  const id = $props.id()
  const items = $derived(todos(w)), h = $derived(habit(w)), rows = $derived(facts(w))
  const put = (i: number, part: object) => set({ items: items.map((t, n) => n === i ? { ...t, ...part } : t).filter(t => t.text) })
  // Seven stars, seven days: the Plough from its handle to the pointers.
  const dip = figureIn(FIGURES[1], 400, 170)
</script>
{#if w.kind === 'worldclock'}
  <div class="zones">{#each rows as z, i}{const p = $derived(polar(0, 0, 62, (z.frac ?? 0) * 360 + 180))}<div><svg class="ep-svg" viewBox="-80 -80 160 160" aria-hidden="true"><clipPath id="z{id}{i}"><path d="M-62 0H62V62H-62Z" /></clipPath><circle r="62" fill="none" stroke="var(--ink)" stroke-width="1.6" /><path d={ticks(0, 0, 62, 69, 24)} stroke="var(--ink)" stroke-width="1.1" /><path d="M-74 0H74" stroke="var(--ink)" stroke-width="1.2" /><g clip-path="url(#z{id}{i})"><path d={hatch(62, 5, -1)} stroke="var(--ink)" stroke-width=".9" opacity=".6" /></g>{#if z.frac != null}<circle cx={p[0]} cy={p[1]} r="15" fill="var(--ground)" />{#if z.frac > .25 && z.frac < .75}<g transform="translate({p[0]} {p[1]})"><circle r="7" fill="var(--accent)" /><path d={ticks(0, 0, 9.5, 14.5, 12)} stroke="var(--accent)" stroke-width="1.5" /></g>{:else}<circle cx={p[0]} cy={p[1]} r="9" fill="none" stroke="var(--accent)" stroke-width="1.6" /><path d={arc(p[0], p[1], 5, 200, 340)} fill="none" stroke="var(--accent)" />{/if}{/if}</svg>
      <p class="ep-num">{z.value}</p><p class="ep-ttl">{z.label}</p><p class="ep-txt ep-dim">{z.note}</p></div>{/each}</div>
{:else if w.kind === 'peripherals'}
  <div class="cat">{#each rows as r, i}<svg class="ep-svg" viewBox="-24 -24 48 48" aria-hidden="true"><path d={spike(0, 0, 22, i ? 4 : 8, .28)} fill="var(--accent)" /></svg><div><p class="ep-ttl">{r.value}</p><p class="ep-txt ep-dim">{r.label}</p></div>{/each}</div>
{:else if w.kind === 'habit'}
  <div class="hab"><p class="ep-ttl"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>
    <div class="dip"><svg class="ep-svg" viewBox="-24 -24 448 218" aria-hidden="true"><path d={'M' + [...dip, dip[3]].map(p => `${p.x} ${p.y}`).join('L')} fill="none" stroke="var(--ink)" stroke-width="1.1" stroke-dasharray="2 6" />{#each h.days as d, i}{#if i && d.done && h.days[i - 1].done}<path d="M{dip[i - 1].x} {dip[i - 1].y}L{dip[i].x} {dip[i].y}" stroke="var(--accent)" stroke-width="2.2" />{/if}{/each}{#each h.days as d, i}<circle cx={dip[i].x} cy={dip[i].y} r="16" fill="var(--ground)" />{#if d.done}<path d={spike(dip[i].x, dip[i].y, 21, 4, .3)} fill="var(--accent)" />{:else}<circle cx={dip[i].x} cy={dip[i].y} r="8" fill="none" stroke="var(--ink)" stroke-width="1.7" />{/if}{/each}</svg>
      {#each h.days as d, i}<button data-live disabled={!edit} class="ep-txt" style:left="calc({dip[i].x + 24}px * var(--d))" style:top="calc({dip[i].y + 24}px * var(--d))" aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><span class={d.today ? 'ep-hot' : 'ep-dim'}>{d.label}</span></button>{/each}</div>
    <p class="ep-txt">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p></div>
{:else}
  <ul>{#each items as t, i}<li class={{ done: t.done }}><button data-live disabled={!edit} class="s" aria-label={t.done ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onclick={() => put(i, { done: !t.done })}><svg class="ep-svg" viewBox="-22 -22 44 44" aria-hidden="true">{#if t.done}<path d={spike(0, 0, 21, 4, .3)} fill="var(--accent)" />{:else}<circle r="9" fill="none" stroke="var(--ink)" stroke-width="1.9" /><path d={dot(0, 0, 2.6)} fill="var(--ink)" />{/if}</svg></button><span class="ep-ttl"><Edit value={t.text} {edit} onset={v => put(i, { text: v })} hint="Việc" /></span></li>{:else}<li class="ep-ttl only">Trời quang, hết việc</li>{/each}
    {#if edit}<li><button data-live class="add ep-txt ep-hot" onclick={() => set({ items: [...items, { text: 'Việc mới', done: false }] })}>Thêm việc</button></li>{/if}</ul>
{/if}
<style>
  .zones { display: flex; gap: calc(40px * var(--d)); writing-mode: horizontal-tb; text-align: center; } .zones > div { display: grid; justify-items: center; } .zones svg { width: calc(168px * var(--d)); height: calc(168px * var(--d)); } .zones .ep-num { font-size: calc(56px * var(--d)); margin: calc(18px * var(--d)) 0 calc(6px * var(--d)); } .zones .ep-ttl { font-size: calc(30px * var(--d)); }
  .cat { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(16px * var(--d)) calc(18px * var(--d)); text-align: start; } .cat svg { width: calc(48px * var(--d)); height: calc(48px * var(--d)); } .cat .ep-ttl { font-size: calc(42px * var(--d)); }
  .hab { display: grid; justify-items: var(--al); } .hab .ep-ttl { font-size: calc(56px * var(--d)); } .dip { position: relative; width: calc(448px * var(--d)); height: calc(236px * var(--d)); writing-mode: horizontal-tb; } .dip svg { width: calc(448px * var(--d)); height: calc(218px * var(--d)); }
  .dip button { position: absolute; transform: translateX(-50%); padding: calc(18px * var(--d)) 6px 0; font-size: calc(17px * var(--t)); }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; } button:disabled { cursor: inherit; }
  ul { list-style: none; margin: 0; padding: 0; text-align: start; }
  li { position: relative; display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; gap: calc(14px * var(--d)); padding-block: calc(5px * var(--d)); }
  li:has(.s):not(:first-child)::before { content: ''; position: absolute; inset-inline-start: calc(18.5px * var(--d)); inset-block: calc(-50% + 18px * var(--d)) calc(50% + 18px * var(--d)); border-inline-start: 1.2px dotted var(--ink); }
  .s svg { width: calc(38px * var(--d)); height: calc(38px * var(--d)); } li .ep-ttl, .only { font-size: calc(36px * var(--d)); max-inline-size: 14em; } li.done .ep-ttl { color: var(--muted); font-style: italic; }
</style>
