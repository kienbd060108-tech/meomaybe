<script lang="ts">
  // The app dock from Lumen (MIT, © 2026 Nhat Ng), drawn anew: icons swell under the pointer, groups share a plate, a launch bursts.
  import type { FaceProps } from '../faces/kit/types'
  import { feed } from '../lib/data.svelte'
  import { icon, plates, run, type DockItem } from './dock'
  let { w, edit }: FaceProps = $props()
  const items = $derived((w.props.items ?? []) as DockItem[])
  const size = $derived(+w.props.size || 56)
  let el = $state<HTMLElement>()
  let burst = $state('')
  /** Items Windows gave no picture for show their first letter. */
  let bare = $state<Record<string, boolean>>({})
  /** The pointer in this widget's own units; null while it is elsewhere. */
  let at = $state.raw<{ x: number; y: number } | null>(null)
  function near(cx: number, cy: number) {
    if (!el) return
    const r = el.getBoundingClientRect(), k = r.width / el.offsetWidth || 1, x = (cx - r.left) / k, y = (cy - r.top) / k
    at = x > -40 && y > -40 && x < el.offsetWidth + 40 && y < el.offsetHeight + 40 ? { x, y } : null
  }
  $effect(() => { const p = feed.pointer; if (p && !edit) near(p.x * innerWidth, p.y * innerHeight) })
  function swell(node: HTMLElement) {
    $effect(() => {
      if (!at || !el) { node.style.setProperty('--s', '1'); node.classList.remove('hot'); return }
      const a = el.getBoundingClientRect(), b = node.getBoundingClientRect(), k = a.width / el.offsetWidth || 1
      const d = Math.hypot((b.left + b.width / 2 - a.left) / k - at.x, (b.top + b.height / 2 - a.top) / k - at.y) / size
      node.style.setProperty('--s', String(1 + .42 * Math.max(0, 1 - d / 1.9) ** 2)); node.classList.toggle('hot', d < .62)
    })
  }
  function open(it: DockItem) {
    if (edit) return
    burst = it.target; setTimeout(() => { burst = '' }, 520)
    void run(it.target).catch(() => {})
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['dock', { grid: w.cut === 1, tall: w.orient === 'vertical' }]} bind:this={el} style:--z="{size}px" onpointermove={e => near(e.clientX, e.clientY)} onpointerleave={() => { at = null }}>
  {#each plates(items) as p, i (p.name + i)}
    <div class={['plate', { group: p.name }]}>
      {#each p.items as it (it.target)}
        <button data-act="dock" class={{ burst: burst === it.target }} aria-label="Mở {it.name}" onclick={() => open(it)} {@attach swell}>
          {#if bare[it.target]}<b>{it.name.slice(0, 1).toUpperCase()}</b>{:else}<img src={icon(it.target)} alt="" draggable="false" onerror={() => { bare[it.target] = true }} />{/if}<span>{it.name}</span>
        </button>
      {/each}
    </div>
  {:else}<p class="none">Chưa có ứng dụng nào. Thêm ở mục Nội dung.</p>{/each}
</div>

<style>
  .dock { display: flex; gap: calc(var(--z) * .24); align-items: center; writing-mode: horizontal-tb; font-family: var(--font, 'Hanken Grotesk Variable', 'Segoe UI', sans-serif); }
  .dock.tall { flex-direction: column; }
  .plate { display: flex; gap: calc(var(--z) * .2); }
  .tall .plate { flex-direction: column; }
  .group { padding: calc(var(--z) * .16); border-radius: calc(var(--z) * .36); background: color-mix(in srgb, var(--ground) 42%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 16%, transparent); }
  button { position: relative; width: var(--z); height: var(--z); padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
  img { width: 100%; height: 100%; object-fit: contain; transform: scale(var(--s, 1)) translateY(calc((1 - var(--s, 1)) * 28%)); transition: transform .12s ease-out; filter: drop-shadow(0 calc(var(--z) * .05) calc(var(--z) * .09) #0007); }
  button:global(.hot) img { filter: drop-shadow(0 0 calc(var(--z) * .16) color-mix(in srgb, var(--accent) 75%, transparent)) brightness(1.08); }
  span { position: absolute; left: 50%; top: calc(100% + 7px); translate: -50% 0; white-space: nowrap; font-size: calc(14px * var(--t, 1)); font-weight: 560; opacity: 0; transition: opacity .12s; pointer-events: none; text-shadow: 0 1px 5px var(--ground); }
  button:global(.hot) span, button:focus-visible span { opacity: 1; }
  .tall span { left: calc(100% + 12px); top: 50%; translate: 0 -50%; }
  .burst img { animation: burst .5s ease-out; }
  @keyframes burst { 60% { transform: scale(2); opacity: 0 } 61% { transform: scale(.7); opacity: 0 } }
  .grid { flex-wrap: wrap; align-items: start; max-width: calc(var(--z) * 9); row-gap: calc(var(--z) * .5); }
  .grid .plate { flex-wrap: wrap; row-gap: calc(var(--z) * .55); column-gap: calc(var(--z) * .5); padding-bottom: calc(var(--z) * .5); }
  .grid span { opacity: 1; max-width: calc(var(--z) * 1.45); overflow: hidden; text-overflow: ellipsis; font-weight: 480; }
  b { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 24%; background: var(--accent); color: var(--ground); font-size: calc(var(--z) * .5); font-weight: 700; }
  .none { margin: 0; font-size: calc(16px * var(--t, 1)); color: var(--muted); }
  @media (prefers-reduced-motion: reduce) { .burst img { animation: none } img { transition: none } }
</style>
