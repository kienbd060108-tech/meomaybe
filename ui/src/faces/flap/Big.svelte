<script lang="ts">
  // One number on large flaps, what it counts on small ones.
  import { cap } from '../../lib/data.svelte'
  import Edit from '../kit/Edit.svelte'
  import { figure, habit, NO_WEATHER, pomodoroStep, sky, toggleDay } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  import Flaps from './Flaps.svelte'
  import Strip from './Strip.svelte'
  let { w, edit, set }: FaceProps = $props()
  const f = $derived(figure(w)), s = $derived(w.kind === 'weather' ? sky() : null), h = $derived(habit(w))
  const ROSE = ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB']
  const dir = $derived(w.kind === 'compass' ? Math.round((f.frac ?? 0) * 8) % 8 : 0)
</script>
<div class={['fl b', w.kind]}>
  {#if w.kind === 'weather'}
    {#if !s}<Flaps text={NO_WEATHER} size={52} cols={12} />
    {:else}<div class="n"><Flaps text={s.temp} size={176} digit cols={2} end fill /><span class="deg">°</span></div>
      <div class="s"><Flaps text={s.city} size={52} cols={12} /><p class="fl-chip">{s.text}</p><p class="fl-txt">Từ {s.min} đến {s.max} độ<br /><span class="fl-dim">Gió {s.wind} km/h, ẩm {s.humidity}%</span></p></div>{/if}
  {:else if w.kind === 'compass'}
    <div class="rose">{#each ROSE as r, i}<span class={['fl-chip', { off: i !== dir }]}>{r}</span>{/each}</div>
    <Flaps text={f.label.replace('mặt trời ở hướng ', '')} size={96} /><p class="fl-txt">Hướng mặt trời, {f.big} độ<br /><span class="fl-dim">{cap(f.note)}</span></p>
  {:else if w.kind === 'habit'}
    <Flaps text={h.name} size={44} cols={16} />
    <div class="week">{#each h.days as d}<button data-live disabled={!edit} class={{ done: d.done, today: d.today }} aria-label="{d.label}, {d.done ? 'đã làm' : 'chưa làm'}" onclick={() => set(toggleDay(w, d.key))}><i></i><span class="fl-txt">{d.label}</span></button>{/each}</div>
    <p class="fl-txt fl-dim">{h.streak ? `${h.streak} ngày liền` : 'Bắt đầu từ hôm nay'}</p>
    {#if edit}<p class="fl-txt"><Edit value={h.name} {edit} onset={t => set({ name: t })} hint="Tên thói quen" /></p>{/if}
  {:else if w.kind === 'pomodoro'}
    <Flaps text={f.big} size={176} digit quick /><Strip at={f.frac} n={25} w={19} h={24} />
    <div class="line"><p class={['fl-chip', { off: !w.props.start }]}>{f.label}</p><p class="fl-txt">{cap(f.note)}</p>{#if edit}<button data-live class="fl-txt go" onclick={() => set(pomodoroStep(w.props))}>{w.props.start ? 'Dừng lại' : 'Cho chạy'}</button>{/if}</div>
  {:else if w.kind === 'battery'}
    <div class="pile" aria-hidden="true">{#each { length: 10 } as _, i}<i class={{ on: f.frac != null && 10 - i <= Math.round(f.frac * 10) }}></i>{/each}</div>
    <div class="s">{#if f.frac == null}<Flaps text={f.label} size={44} cols={12} />{:else}<div class="n"><Flaps text={f.big} size={150} digit /><span class="fl-txt pc">{f.unit}</span></div>{/if}<p class="fl-txt">{f.frac == null ? '' : 'Pin, '}{f.note}</p></div>
  {:else}
    <Flaps text={f.big.padStart(3, '0')} size={176} digit />
    <div class="s"><p class="fl-txt">{f.unit === 'ngày' ? `${f.unit} ${f.label.startsWith('Hôm nay') ? '' : f.label.replace(w.props.name, '').trim()}` : f.label}</p>{#if f.unit}<Flaps text={w.props.name ?? ''} size={44} cols={15} />{/if}<p class="fl-txt fl-dim">{cap(f.note)}</p></div>
  {/if}
</div>
<style>
  .b { display: flex; align-items: center; gap: calc(28px * var(--d)); text-align: start; }
  .compass, .habit, .pomodoro { display: grid; justify-items: var(--al); gap: calc(18px * var(--d)); }
  .n { display: flex; align-items: flex-start; gap: calc(10px * var(--d)); }
  .deg { font: 600 calc(110px * var(--d))/.8 var(--font, 'Barlow Condensed'), 'Barlow Condensed'; writing-mode: horizontal-tb;  margin-block-start: .12em; }
  .pc { align-self: flex-end; font-size: calc(56px * var(--d)); line-height: 1; }
  .s { display: grid; gap: calc(12px * var(--d)); justify-items: start; }
  .rose { display: flex; gap: calc(5px * var(--d)); }
  .rose span { writing-mode: horizontal-tb; min-width: 1.5em; text-align: center; padding-inline: calc(6px * var(--t)); }
  .line { display: flex; align-items: center; gap: calc(16px * var(--d)); }
  .week { display: flex; gap: calc(7px * var(--d)); writing-mode: horizontal-tb; }
  button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; }
  button:disabled { cursor: inherit; }
  .go { color: var(--accent); }
  .week button { display: grid; justify-items: center; gap: calc(9px * var(--d)); }
  .week i, .pile i { display: block; border-radius: 2px; box-shadow: 0 0 0 1px var(--deep), 0 2px 0 1px #3a3c41; background: linear-gradient(#0000 calc(50% - 1px), #08080a calc(50% - 1px) calc(50% + 1px), #0002 calc(50% + 1px) 60%, #0000), var(--tile); }
  .week i { width: calc(46px * var(--d)); height: calc(60px * var(--d)); }
  .done i, .pile .on { background: linear-gradient(#0000 calc(50% - 1px), #08080a calc(50% - 1px) calc(50% + 1px), #0002 calc(50% + 1px) 60%, #0000), var(--chalk); }
  .today span { color: var(--accent); }
  .pile { display: grid; gap: calc(4px * var(--d)); }
  .pile i { width: calc(96px * var(--d)); height: calc(14px * var(--d)); }
</style>
