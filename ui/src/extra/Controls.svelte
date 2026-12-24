<script lang="ts">
  // Lumen's control centre (MIT, © 2026 Nhat Ng) as a widget: the same Windows calls, drawn in the desktop's own ink.
  // Beyond Lumen: volume of each program, brightness, and four ways to draw a value.
  import type { FaceProps } from '../faces/kit/types'
  import { lights, mix, panel, programs, set as send, shine, trouble, type Dev } from './controls.svelte'
  let { w }: FaceProps = $props()
  const parts = $derived(new Set<string>(w.props.parts ?? ['sound', 'mic', 'displays']))
  const style = $derived(['slim', 'dial', 'fader', 'pill'][w.cut] ?? 'slim')
  const p = $derived(panel())
  interface Knob { id: string; name: string; v: number | null; off?: boolean; path: string; set: (v: number) => unknown; toggle?: () => unknown }
  const paths = {
    sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11', mic: 'M12 3.500a2.700 2.700 0 0 1 2.700 2.700v5a2.700 2.700 0 0 1-5.400 0v-5A2.700 2.700 0 0 1 12 3.500zM6.500 11a5.500 5.500 0 0 0 11 0M12 16.500v4',
    app: 'M5 5h14v14H5zM5 9h14', light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
  }
  const knobs = $derived<Knob[]>([
    ...(p && parts.has('sound') ? [{ id: 'volume', name: 'Loa', v: p.volume, off: p.muted, path: paths.sound, set: (v: number) => send('volume', v), toggle: () => send('mute', p.muted ? 0 : 1) }] : []),
    ...(p && parts.has('mic') ? [{ id: 'mic-volume', name: 'Micro', v: p.mic, off: p.micMuted, path: paths.mic, set: (v: number) => send('mic-volume', v), toggle: () => send('mic-mute', p.micMuted ? 0 : 1) }] : []),
    ...(parts.has('light') ? lights().map(l => ({ id: `l:${l.id}`, name: l.name, v: l.value, path: paths.light, set: (v: number) => shine(l.id, v) })) : []),
    ...(parts.has('apps') ? programs().slice(0, 6).map(a => ({ id: `a:${a.id}`, name: a.name, v: a.volume, off: a.muted, path: paths.app, set: (v: number) => mix(a.id, { volume: v }), toggle: () => mix(a.id, { mute: !a.muted }) })) : []),
  ])
  let drag = $state<{ id: string; v: number } | null>(null), from = 0
  const clamp = (v: number) => Math.round(Math.max(0, Math.min(100, v)))
  function value(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (style === 'fader') return clamp((r.bottom - e.clientY) / r.height * 100)
    if (style === 'dial') { const a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI; return clamp((Math.max(-135, Math.min(135, a)) + 135) / 2.7) }
    return clamp((e.clientX - r.left) / r.width * 100)
  }
  const hold = (k: Knob) => ({
    onpointerdown: (e: PointerEvent) => { e.stopPropagation(); if (e.isTrusted) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); from = k.v ?? 0; drag = { id: k.id, v: value(e) } },
    onpointermove: (e: PointerEvent) => { if (drag?.id === k.id) { const v = value(e); /* A dial has a gap at the bottom: no jump across it. */ if (style !== 'dial' || Math.abs(v - drag.v) < 60) drag = { id: k.id, v } } },
    onpointerup: () => { if (drag?.id === k.id) { const v = drag.v; if (v === from) drag = null; else void Promise.resolve(k.set(v)).finally(() => { drag = null }) } },
    onkeydown: (e: KeyboardEvent) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); void k.set(clamp((k.v ?? 0) + d)) } },
  })
  const plain = (n: string) => n.replace(/\s*\(.*\)$/, '') || n
  const arc = (a: number, b: number) => { const q = (d: number) => { const r = (d - 90) * Math.PI / 180; return `${50 + 40 * Math.cos(r)} ${50 + 40 * Math.sin(r)}` }; return `M${q(a)}A40 40 0 ${b - a > 180 ? 1 : 0} 1 ${q(b)}` }
</script>

{#snippet mark(k: Knob)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d={k.path} />{#if k.off}<path d="M4 4l16 16" />{/if}</svg>{/snippet}
{#snippet mute(k: Knob)}<button data-act="mute" class="mute" disabled={!k.toggle} aria-label="{k.off ? 'Bật' : 'Tắt'} {k.name.toLowerCase()}" aria-pressed={!k.off} onclick={() => k.toggle?.()}>{@render mark(k)}</button>{/snippet}

{#snippet knob(k: Knob)}
  {const v = $derived(drag?.id === k.id ? drag.v : k.v ?? 0)}
  <div class={['knob', { muted: k.off, app: k.id.startsWith('a:') }]}>
    {#if style === 'slim'}{@render mute(k)}{/if}
    <div class="slide" data-act="slide" role="slider" tabindex="0" aria-label={k.name} aria-valuemin="0" aria-valuemax="100" aria-valuenow={v} aria-orientation={style === 'fader' ? 'vertical' : 'horizontal'} style:--v={v / 100} {...hold(k)}>
      {#if style === 'dial'}<svg viewBox="0 0 100 100" class="ring" aria-hidden="true"><path d={arc(-135, 135)} /><path class="on" d={arc(-135, -135 + Math.max(.5, v * 2.7))} /><circle cx="50" cy="10" r="6.5" transform="rotate({v * 2.7 - 135} 50 50)" /></svg><b>{k.v == null ? '–' : v}</b>
      {:else}<i></i>{#if style === 'pill'}<span class="in">{@render mark(k)}{k.name}</span><span class="in lit" aria-hidden="true">{@render mark(k)}{k.name}</span>{/if}{/if}
    </div>
    {#if style !== 'dial'}<b>{k.v == null ? '–' : v}</b>{/if}
    {#if style === 'dial' || style === 'fader'}{@render mute(k)}{/if}
    {#if style !== 'pill' && (style !== 'slim' || k.id.includes(':'))}<small>{k.name}</small>{/if}
  </div>
{/snippet}

{#snippet devices(devs: Dev[], kind: string, what: string)}
  <div class="devs" aria-label={what}>{#each devs as d (d.id)}<button data-act="device" class={{ on: d.on }} aria-pressed={d.on} title={d.name} onclick={() => { if (!d.on) void send(kind, 1, d.id, d.name) }}>{plain(d.name)}</button>{:else}<em>Không có thiết bị</em>{/each}</div>
{/snippet}

<div class={['panel', style]}>
  {#if style === 'slim' || style === 'pill'}
    {#each knobs as k (k.id)}<section>{@render knob(k)}{#if p && k.id === 'volume'}{@render devices(p.outputs, 'audio', 'Loa đang dùng')}{:else if p && k.id === 'mic-volume'}{@render devices(p.inputs, 'microphone', 'Micro đang dùng')}{/if}</section>{/each}
  {:else}
    <div class="bank">{#each knobs as k (k.id)}{@render knob(k)}{/each}</div>
    {#if p && parts.has('sound')}{@render devices(p.outputs, 'audio', 'Loa đang dùng')}{/if}
  {/if}
  {#if p && parts.has('displays')}
    <section>{#each p.displays as d (d.id)}
      <div class="screen"><span>{d.name}</span>
        {#if d.hdr != null}<button data-act="hdr" class={{ on: d.hdr }} aria-pressed={d.hdr} onclick={() => send('hdr', d.hdr ? 0 : 1, d.id, d.name)}>HDR</button>{/if}
        {#if d.primary}<em>màn chính</em>{:else}<button data-act="display" class={{ on: d.on }} aria-pressed={d.on} onclick={() => send('display', d.on ? 0 : 1, d.id, d.name)}>{d.on ? 'Đang bật' : 'Đang tắt'}</button>{/if}
      </div>
      {#if d.sources.length > 1}<div class="devs">{#each d.sources as s (s.id)}<button data-act="source" class={{ on: s.on }} aria-pressed={s.on} onclick={() => send('source', +s.id, d.id, d.name)}>{s.name}</button>{/each}</div>{/if}
    {/each}</section>
  {/if}
  {#if trouble()}<p role="status">{trouble()}</p>{:else if !p}<p>Đang hỏi Windows</p>{/if}
</div>

<style>
  .panel { width: calc(330px * var(--t, 1)); display: grid; gap: calc(18px * var(--t, 1)); font: 500 calc(15px * var(--t, 1))/1.35 var(--font, 'Hanken Grotesk Variable', 'Segoe UI', sans-serif); writing-mode: horizontal-tb; text-align: start; }
  section { display: grid; gap: calc(8px * var(--t, 1)); }
  .slim .knob { display: grid; grid-template-columns: auto 1fr calc(34px * var(--t, 1)); gap: 0 12px; align-items: center; }
  .slim small { grid-column: 2; margin-top: -4px; }
  .mute { width: calc(34px * var(--t, 1)); aspect-ratio: 1; padding: 4px; margin: -4px; border: 0; background: none; color: var(--ink); cursor: pointer; } .mute:disabled { cursor: default; }
  svg { width: 100%; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; display: block; }
  .slide { position: relative; cursor: pointer; touch-action: none; }
  .slim .slide { height: calc(26px * var(--t, 1)); display: flex; align-items: center; }
  .slim .slide::before, .slim .slide i { content: ''; position: absolute; left: 0; height: calc(6px * var(--t, 1)); border-radius: 9px; background: color-mix(in srgb, var(--ink) 26%, transparent); width: 100%; }
  .slim .slide i { background: var(--accent); width: calc(var(--v) * 100%); }
  .muted .slide i { background: var(--muted) !important; }
  b { font-weight: 650; text-align: end; font-variant-numeric: tabular-nums; } small { font-size: calc(13px * var(--t, 1)); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bank { display: flex; flex-wrap: wrap; gap: calc(20px * var(--t, 1)); }
  .dial .knob, .fader .knob { display: grid; justify-items: center; gap: 6px; width: calc(96px * var(--t, 1)); } .dial small, .fader small { max-width: 100%; }
  .dial .slide { width: calc(96px * var(--t, 1)); aspect-ratio: 1; display: grid; place-items: center; } .dial .slide b { font-size: calc(23px * var(--t, 1)); }
  .ring { position: absolute; inset: 0; stroke-width: 6; stroke: color-mix(in srgb, var(--ink) 24%, transparent); } .ring .on { stroke: var(--accent); } .ring circle { stroke: none; fill: var(--ink); } .muted .ring .on { stroke: var(--muted); }
  .fader .knob { width: calc(66px * var(--t, 1)); }
  .fader .slide { width: calc(44px * var(--t, 1)); height: calc(170px * var(--t, 1)); background: repeating-linear-gradient(color-mix(in srgb, var(--ink) 34%, transparent) 0 1px, transparent 1px 10%) 0 0 / 9px 100% no-repeat, linear-gradient(90deg, transparent calc(50% - 2px), color-mix(in srgb, var(--ink) 34%, transparent) 0 calc(50% + 2px), transparent 0); }
  .fader .slide::before { content: ''; position: absolute; left: calc(50% - 2px); width: 4px; bottom: 0; height: calc(var(--v) * 100%); background: var(--accent); }
  .fader .slide i { position: absolute; left: 3px; right: 3px; height: calc(24px * var(--t, 1)); bottom: calc(var(--v) * (100% - 24px * var(--t, 1))); border-radius: 4px; background: linear-gradient(var(--ink) 46%, var(--accent) 46% 56%, var(--ink) 56%) !important; box-shadow: 0 4px 10px -3px #0009; }
  .pill .knob { position: relative; } .pill .slide { height: calc(56px * var(--t, 1)); border-radius: calc(19px * var(--t, 1)); overflow: hidden; background: color-mix(in srgb, var(--ink) 18%, transparent); backdrop-filter: blur(10px); }
  .pill .slide i { position: absolute; inset: 0; background: var(--accent); transform-origin: 0 0; clip-path: inset(0 calc(100% - var(--v) * 100%) 0 0); }
  .in { position: relative; height: 100%; display: flex; align-items: center; gap: 12px; padding: 0 18px; font-weight: 620; }
  /* The same words again in the ground's colour, only where the fill has reached. */
  .lit { position: absolute; inset: 0; color: var(--ground); clip-path: inset(0 calc(100% - var(--v) * 100%) 0 0); } .in svg { width: calc(24px * var(--t, 1)); flex: none; }
  .pill .knob > b { position: absolute; right: 18px; top: 50%; translate: 0 -50%; pointer-events: none; text-shadow: 0 1px 5px color-mix(in srgb, var(--ground) 80%, transparent); }
  .devs { display: flex; flex-wrap: wrap; gap: 4px 14px; } .slim .devs { padding-inline-start: calc(38px * var(--t, 1)); }
  .devs button, .screen button { border: 0; background: none; padding: 3px 0; font: inherit; color: var(--muted); cursor: pointer; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border-bottom: 2px solid transparent; }
  .devs .on, .screen .on { color: var(--ink); font-weight: 650; border-color: var(--accent); }
  .screen { display: flex; gap: 14px; align-items: baseline; } .screen span { flex: 1; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  em { font-style: normal; color: var(--muted); } p { margin: 0; color: var(--muted); }
</style>
