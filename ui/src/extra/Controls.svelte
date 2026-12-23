<script lang="ts">
  // Lumen's control centre (MIT, © 2026 Nhat Ng) as a widget: the same Windows calls, drawn in the desktop's own ink.
  import type { FaceProps } from '../faces/kit/types'
  import { panel, set as send, trouble, type Dev } from './controls.svelte'
  let { w }: FaceProps = $props()
  const parts = $derived(new Set<string>(w.props.parts ?? ['sound', 'mic', 'displays']))
  const p = $derived(panel())
  let drag = $state<{ kind: string; v: number } | null>(null)
  const ratio = (e: PointerEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 100) }
  function slide(kind: string) {
    return {
      onpointerdown: (e: PointerEvent) => { e.stopPropagation(); if (e.isTrusted) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag = { kind, v: ratio(e) } },
      onpointermove: (e: PointerEvent) => { if (drag?.kind === kind) drag = { kind, v: ratio(e) } },
      onpointerup: () => { if (drag?.kind === kind) { const v = drag.v; void send(kind, v).then(() => { drag = null }) } },
    }
  }
  const keys = (kind: string, v: number) => (e: KeyboardEvent) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); void send(kind, Math.max(0, Math.min(100, v + d))) } }
  const plain = (n: string) => n.replace(/\s*\(.*\)$/, '') || n
</script>

{#snippet row(name: string, volKind: string, muteKind: string, devKind: string, vol: number | null, muted: boolean, devs: Dev[], path: string)}
  {const v = $derived(drag?.kind === volKind ? drag.v : vol ?? 0)}
  <section>
    <div class={['bar', { muted }]}>
      <button data-act="mute" aria-label="{muted ? 'Bật' : 'Tắt'} {name.toLowerCase()}" aria-pressed={!muted} onclick={() => send(muteKind, muted ? 0 : 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} />{#if muted}<path d="M4 4l16 16" />{/if}</svg></button>
      <div class="slide" data-act="slide" role="slider" tabindex="0" aria-label={name} aria-valuemin="0" aria-valuemax="100" aria-valuenow={v} {...slide(volKind)} onkeydown={keys(volKind, v)}><i style:width="{v}%"></i></div>
      <b>{vol == null ? '–' : v}</b>
    </div>
    <div class="devs">{#each devs as d (d.id)}<button data-act="device" class={{ on: d.on }} aria-pressed={d.on} title={d.name} onclick={() => { if (!d.on) void send(devKind, 1, d.id, d.name) }}>{plain(d.name)}</button>{:else}<em>Không có thiết bị</em>{/each}</div>
  </section>
{/snippet}

<div class="panel">
  {#if p}
    {#if parts.has('sound')}{@render row('Âm lượng', 'volume', 'mute', 'audio', p.volume, p.muted, p.outputs, 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11')}{/if}
    {#if parts.has('mic')}{@render row('Micro', 'mic-volume', 'mic-mute', 'microphone', p.mic, p.micMuted, p.inputs, 'M12 3.500a2.700 2.700 0 0 1 2.700 2.700v5a2.700 2.700 0 0 1-5.400 0v-5A2.700 2.700 0 0 1 12 3.500zM6.500 11a5.500 5.500 0 0 0 11 0M12 16.500v4')}{/if}
    {#if parts.has('displays')}
      <section>{#each p.displays as d (d.id)}
        <div class="screen"><span>{d.name}</span>
          {#if d.hdr != null}<button data-act="hdr" class={{ on: d.hdr }} aria-pressed={d.hdr} onclick={() => send('hdr', d.hdr ? 0 : 1, d.id, d.name)}>HDR</button>{/if}
          {#if d.primary}<em>màn chính</em>{:else}<button data-act="display" class={{ on: d.on }} aria-pressed={d.on} onclick={() => send('display', d.on ? 0 : 1, d.id, d.name)}>{d.on ? 'Đang bật' : 'Đang tắt'}</button>{/if}
        </div>
        {#if d.sources.length > 1}<div class="devs">{#each d.sources as s (s.id)}<button data-act="source" class={{ on: s.on }} aria-pressed={s.on} onclick={() => send('source', +s.id, d.id, d.name)}>{s.name}</button>{/each}</div>{/if}
      {/each}</section>
    {/if}
  {/if}
  {#if trouble()}<p role="status">{trouble()}</p>{:else if !p}<p>Đang hỏi Windows</p>{/if}
</div>

<style>
  .panel { width: calc(330px * var(--t, 1)); display: grid; gap: calc(18px * var(--t, 1)); font: 500 calc(15px * var(--t, 1))/1.35 var(--font, 'Hanken Grotesk Variable', 'Segoe UI', sans-serif); writing-mode: horizontal-tb; text-align: start; }
  section { display: grid; gap: calc(8px * var(--t, 1)); }
  .bar { display: grid; grid-template-columns: auto 1fr calc(34px * var(--t, 1)); gap: 12px; align-items: center; }
  .bar > button { width: calc(34px * var(--t, 1)); aspect-ratio: 1; padding: 4px; margin: -4px; border: 0; background: none; color: var(--ink); cursor: pointer; }
  svg { width: 100%; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; display: block; }
  .slide { height: calc(26px * var(--t, 1)); display: flex; align-items: center; position: relative; cursor: pointer; touch-action: none; }
  .slide::before, .slide i { content: ''; position: absolute; left: 0; height: calc(6px * var(--t, 1)); border-radius: 9px; background: color-mix(in srgb, var(--ink) 26%, transparent); width: 100%; }
  .slide i { background: var(--accent); }
  .muted .slide i { background: var(--muted); }
  b { font-weight: 650; text-align: end; font-variant-numeric: tabular-nums; }
  .devs { display: flex; flex-wrap: wrap; gap: 4px 14px; padding-inline-start: calc(38px * var(--t, 1)); }
  .devs button, .screen button { border: 0; background: none; padding: 3px 0; font: inherit; color: var(--muted); cursor: pointer; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border-bottom: 2px solid transparent; }
  .devs .on, .screen .on { color: var(--ink); font-weight: 650; border-color: var(--accent); }
  .screen { display: flex; gap: 14px; align-items: baseline; } .screen span { flex: 1; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  em { font-style: normal; color: var(--muted); } p { margin: 0; color: var(--muted); }
</style>
