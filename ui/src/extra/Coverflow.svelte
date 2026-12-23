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
  import { progress } from '../lib/data.svelte'
  let {}: FaceProps = $props()
  $effect(() => { void keep() })
  const m = $derived(feed.media)
  const key = (k: string) => void call('media_key', { do: k }).catch(() => {})
</script>

<div class="flow">
  <div class="stack" style:--n={Math.max(1, heard.length)}>
    {#each heard as s, i (s.key)}
      {const back = heard.length - 1 - i}
      <button data-act="cover" style:--b={back} style:z-index={10 - back} class={{ now: !back }} aria-label={back ? `Bài trước, ${s.title}` : m?.playing ? 'Tạm dừng' : 'Phát tiếp'} onclick={() => key(back ? 'previous' : 'toggle')}><img src={s.url} alt="" draggable="false" /></button>
    {:else}<div class="empty"></div>{/each}
  </div>
  <div class="words"><p class="t">{m?.title ?? NO_MEDIA}</p><p class="a">{m?.artist ?? ''}</p>
    {#if m}<i class="line"><i style:width="{(progress() ?? 0) * 100}%"></i></i>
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
  .line { display: block; width: 260px; height: 3px; background: color-mix(in srgb, var(--ink) 25%, transparent); margin: 18px 0 8px; } .line i { display: block; height: 100%; background: var(--accent); }
  .keys { display: flex; gap: 10px; margin-left: -6px; } .keys button { width: 36px; height: 36px; padding: 6px; border: 0; background: none; color: inherit; cursor: pointer; }
  svg { width: 100%; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; display: block; }
  @media (prefers-reduced-motion: reduce) { .stack button { transition: none } }
</style>
