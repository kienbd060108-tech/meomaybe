<script lang="ts" module>
  import { asset } from '../lib/api'
  import { feed } from '../lib/data.svelte'
  interface Sleeve { key: string; title: string; artist: string; url: string }
  /** Songs heard since this page opened. Windows tells what plays now, never what comes next, so nothing is made up on the right. */
  const heard = $state<Sleeve[]>([])
  let asked = ''
  /** The core serves only the current cover, so each is copied while it can be had. */
  async function keep() {
    const m = feed.media
    if (!m?.cover) return
    const key = `${m.artist}\n${m.title}`
    if (key === asked) return
    asked = key
    const s = { key, title: m.title, artist: m.artist }
    try {
      const url = URL.createObjectURL(await (await fetch(asset(m.cover))).blob()), i = heard.findIndex(h => h.key === key)
      if (i >= 0) URL.revokeObjectURL(heard.splice(i, 1)[0].url)
      heard.push({ ...s, url })
      while (heard.length > 6) URL.revokeObjectURL(heard.shift()!.url)
    } catch { asked = '' }
  }
</script>
<script lang="ts">
  import type { FaceProps } from '../faces/kit/types'
  import { NO_MEDIA } from '../faces/kit/facts'
  import { call } from '../lib/api'
  import { line as sung, progress } from '../lib/data.svelte'
  let { w }: FaceProps = $props()
  const style = $derived(['layers', 'pile', 'film', 'record', 'large'][w.cut] ?? 'layers')
  /** A video's picture is wide: it gets the room instead of being cut square. */
  let wide = $state<Record<string, boolean>>({})
  const look = (key: string) => (e: Event) => { const i = e.currentTarget as HTMLImageElement; wide[key] = i.naturalWidth > i.naturalHeight * 1.4 }
  const words = $derived(w.props.lyrics === false ? null : sung(0)?.text || null)
  const seek = (e: MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (m?.durationMs) void call('media_seek', { ms: Math.round((e.clientX - r.left) / r.width * m.durationMs) }).catch(() => {}) }
  $effect(() => { void keep() })
  const m = $derived(feed.media)
  const key = (k: string) => void call('media_key', { do: k }).catch(() => {})
</script>

<div class={['flow', style]}>
  <div class="stack" style:--n={Math.max(1, heard.length)}>
    {#each heard as s, i (s.key)}
      {const back = heard.length - 1 - i}
      <button data-act="cover" style:--b={back} style:z-index={10 - back} class={{ now: !back, wide: wide[s.key] && !back }} aria-label={back ? `Bài trước, ${s.title}` : m?.playing ? 'Tạm dừng' : 'Phát tiếp'} onclick={() => key(back ? 'previous' : 'toggle')}><img src={s.url} alt="" draggable="false" onload={look(s.key)} /></button>
    {:else}<div class="empty"></div>{/each}
  </div>
  <div class="words"><p class="t">{m?.title ?? NO_MEDIA}</p><p class="a">{m?.artist ?? ''}</p>
    {#if words}<p class="sung">{words}</p>{/if}
    {#if m}<button data-act="seek" class="line" aria-label="Tua bài hát" onclick={seek}><i style:width="{(progress() ?? 0) * 100}%"></i></button>
      <div class="keys">
        <button data-act="k" aria-label="Bài trước" onclick={() => key('previous')}><svg viewBox="0 0 24 24"><path d="M18 6l-8 6 8 6zM7 6v12" /></svg></button>
        <button data-act="k" aria-label={m.playing ? 'Tạm dừng' : 'Phát'} onclick={() => key('toggle')}><svg viewBox="0 0 24 24"><path d={m.playing ? 'M9 5v14M15 5v14' : 'M8 5l11 7-11 7z'} /></svg></button>
        <button data-act="k" aria-label="Bài sau" onclick={() => key('next')}><svg viewBox="0 0 24 24"><path d="M6 6l8 6-8 6zM17 6v12" /></svg></button>
      </div>{/if}
  </div>
</div>

<style>
  .flow { display: flex; align-items: center; gap: 34px; writing-mode: horizontal-tb; font-family: var(--font, 'Hanken Grotesk Variable', 'Segoe UI', sans-serif); text-align: start; }
  .stack { position: relative; height: 230px; width: calc(230px + (var(--n) - 1) * 62px); perspective: 900px; transform-style: preserve-3d; }
  .stack button { position: absolute; right: calc(var(--b) * 62px); top: 0; width: 230px; height: 230px; padding: 0; border: 0; background: none; cursor: pointer; transform-origin: 50% 50%; transform: rotateY(min(1, var(--b)) * 1deg); transition: transform .45s cubic-bezier(.2,.8,.2,1), right .45s cubic-bezier(.2,.8,.2,1); }
  .stack button:not(.now) { transform: translateZ(calc(var(--b) * -46px - 60px)) rotateY(52deg); }
  .stack img { width: 100%; height: 100%; object-fit: cover; display: block; box-shadow: 0 16px 36px -12px #000b; -webkit-box-reflect: below 3px linear-gradient(transparent 72%, #0004); }
  .empty { width: 230px; height: 230px; background: color-mix(in srgb, var(--ink) 14%, transparent); }
  p { margin: 0; } .t { font-size: calc(30px * var(--t, 1)); font-weight: 680; line-height: 1.15; max-width: 380px; text-wrap: balance; } .a { font-size: calc(18px * var(--t, 1)); color: var(--muted); margin-top: 6px; }
  .line { display: block; position: relative; width: 260px; height: 19px; margin: 10px 0 0; padding: 0; border: 0; background: linear-gradient(color-mix(in srgb, var(--ink) 25%, transparent), color-mix(in srgb, var(--ink) 25%, transparent)) 0 50% / 100% 3px no-repeat; cursor: pointer; } .line i { position: absolute; left: 0; top: 8px; height: 3px; background: var(--accent); }
  .sung { font-size: calc(17px * var(--t, 1)); font-weight: 560; margin-top: 12px; max-width: 380px; color: var(--accent); }
  .now.wide { width: 409px; } .layers .stack:has(.wide), .pile .stack:has(.wide) { margin-left: 179px; }
  /* Prints thrown on a table. */
  .pile .stack { width: 260px; height: 250px; perspective: none; } .pile .stack button, .pile .stack button:not(.now) { right: auto; left: 10px; transform: rotate(calc(var(--b) * -8deg + 3deg)) translate(calc(var(--b) * -16px), calc(var(--b) * 5px)); }
  .pile .stack img { box-sizing: border-box; border: 10px solid #f4f1ea; border-bottom-width: 34px; background: #f4f1ea; -webkit-box-reflect: unset; box-shadow: 0 10px 26px -8px #000a; } .pile .stack:has(.wide) { margin-left: 0; width: 430px; }
  /* A strip of film: the frame that plays is lit, the ones before it are spent. */
  .film { flex-direction: column; align-items: start; gap: 18px; } .film .stack { display: flex; flex-direction: row; gap: 8px; width: max-content; height: auto; padding: 22px 12px; background: #0c0c0d; perspective: none; }
  .film .stack::before, .film .stack::after { content: ''; position: absolute; left: 0; right: 0; height: 9px; background: repeating-linear-gradient(90deg, transparent 0 7px, #e9e4d6 7px 17px); } .film .stack::before { top: 6px } .film .stack::after { bottom: 6px }
  .film .stack button, .film .stack button:not(.now) { position: static; width: 104px; height: 118px; transform: none; opacity: .5; filter: sepia(.5); } .film .stack .now { width: 210px; opacity: 1; filter: none; } .film .stack img { box-shadow: none; -webkit-box-reflect: unset; }
  .film .empty { width: 210px; height: 118px; background: #222; }
  .record .stack { width: 330px; height: 230px; } .record .stack::before { content: ''; position: absolute; left: 100px; top: 5px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, var(--accent) 0 15%, #0b0b0c 15.5% 17%, transparent 17%), repeating-radial-gradient(circle, #17181a 0 2px, #0c0d0e 2px 4px); box-shadow: 0 10px 26px -10px #000c; }
  .record .stack button { right: auto; left: 0; } .record .stack button:not(.now) { display: none; } .record .stack .wide { width: 230px; } .record .stack img { -webkit-box-reflect: unset; }
  .large { flex-direction: column; align-items: start; gap: 20px; } .large .stack { width: 420px; height: 420px; } .large .stack:has(.wide) { width: 560px; height: 315px; } .large .stack button { width: 100%; height: 100%; right: 0; } .large .stack button:not(.now) { display: none; } .large .stack img { -webkit-box-reflect: unset; } .large .t { font-size: calc(38px * var(--t, 1)); max-width: 540px; } .large .line { width: 420px; }
  .keys { display: flex; gap: 10px; margin-left: -6px; } .keys button { width: 36px; height: 36px; padding: 6px; border: 0; background: none; color: inherit; cursor: pointer; }
  svg { width: 100%; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; display: block; }
  @media (prefers-reduced-motion: reduce) { .stack button { transition: none } }
</style>
