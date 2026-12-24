<script lang="ts" module>
  import { call } from '../lib/api'
  import { firstPins } from '../start/names'
  /** What an empty dock holds until the person fills it: common apps that are installed here, and the bin. */
  let usual = $state.raw<DockItem[] | null>(null)
  let asked = false
  function ask() { if (!asked) { asked = true; void call<DockItem[]>('dock_apps').then(l => { usual = l.length ? [...firstPins(l).slice(0, 5), { name: 'Thùng rác', target: 'shell:RecycleBinFolder' }] : [] }).catch(() => { usual = [] }) } }
</script>
<script lang="ts">
  // The app dock from Lumen (MIT, © 2026 Nhat Ng), drawn anew: icons swell under the pointer, groups share a plate, a launch bursts.
  import type { FaceProps } from '../faces/kit/types'
  import { feed } from '../lib/data.svelte'
  import Icon from '../hud/parts/Icon.svelte'
  import { deeds, icon, plates, run, type DockItem } from './dock'
  let { w, edit }: FaceProps = $props()
  const items = $derived((w.props.items?.length ? w.props.items : usual ?? []) as DockItem[])
  $effect(() => { if (!w.props.items?.length) ask() })
  const size = $derived(+w.props.size || 56)
  const style = $derived(['row', 'grid', 'shelf', 'fan', 'isle', 'words'][w.cut] ?? 'row')
  /** Icons of a fan stand on an arc: a turn and a drop for each, from its place in the row. */
  const count = $derived(items.length)
  const place = (t: string) => { const i = items.findIndex(x => x.target === t); return count < 2 ? 0 : i / (count - 1) * 2 - 1 }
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
<div class={['dock', style, { tall: w.orient === 'vertical' }]} bind:this={el} style:--z="{size}px" onpointermove={e => near(e.clientX, e.clientY)} onpointerleave={() => { at = null }}>
  {#each plates(items) as p, i (p.name + i)}
    <div class={['plate', { group: p.name }]}>
      {#each p.items as it (it.target)}
        <button data-act="dock" class={{ burst: burst === it.target }} style:--p={style === 'fan' ? place(it.target) : undefined} aria-label={deeds[it.target]?.[0] ?? `Mở ${it.name}`} onclick={() => open(it)} {@attach swell}>
          {#if style === 'words'}<em>{it.name}</em>{:else if deeds[it.target]}<i class="deed"><Icon name={deeds[it.target][1]} size={size * .58} /></i>{:else if bare[it.target]}<b>{it.name.slice(0, 1).toUpperCase()}</b>{:else}<img src={icon(it.target)} alt="" draggable="false" onerror={() => { bare[it.target] = true }} />{/if}{#if style !== 'words'}<span>{it.name}</span>{/if}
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
  .deed { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 26%; color: var(--ink); background: color-mix(in srgb, var(--ink) 13%, transparent); transform: scale(var(--s, 1)) translateY(calc((1 - var(--s, 1)) * 28%)); transition: transform .12s ease-out; }
  button:global(.hot) .deed { color: var(--accent); }
  /* A glass shelf: a bright front edge, and every icon mirrored in it. */
  .shelf { padding: 0 calc(var(--z) * .5) calc(var(--z) * .3); position: relative; }
  .shelf::before { content: ''; position: absolute; inset: 62% 0 0; background: linear-gradient(color-mix(in srgb, var(--ink) 9%, transparent), color-mix(in srgb, var(--ink) 24%, transparent)); clip-path: polygon(5% 0, 95% 0, 100% 100%, 0 100%); }
  .shelf::after { content: ''; position: absolute; left: 0; right: 0; bottom: -4px; height: 4px; background: color-mix(in srgb, var(--accent) 70%, var(--ink)); }
  .shelf img, .shelf b { -webkit-box-reflect: below 0 linear-gradient(transparent 66%, #0005); }
  .shelf .plate { position: relative; z-index: 1; }
  .shelf span { top: calc(100% + var(--z) * .42); }
  .fan .plate { gap: calc(var(--z) * .12); }
  .fan button { rotate: calc(var(--p, 0) * 24deg); translate: 0 calc(var(--p, 0) * var(--p, 0) * var(--z) * .72); transform-origin: 50% 140%; }
  .fan { padding-bottom: calc(var(--z) * .8); } .fan.tall button { rotate: none; translate: calc(var(--p, 0) * var(--p, 0) * var(--z) * -.72) 0; }
  .isle { padding: calc(var(--z) * .2) calc(var(--z) * .28); border-radius: calc(var(--z) * .5); background: color-mix(in srgb, var(--ground) 62%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 60%, transparent), 0 calc(var(--z) * .16) calc(var(--z) * .5) -8px #0009; backdrop-filter: blur(12px); }
  .isle .group { padding: 0; background: none; box-shadow: none; border-left: 1px solid color-mix(in srgb, var(--ink) 30%, transparent); border-radius: 0; padding-left: calc(var(--z) * .24); }
  .isle span { top: auto; bottom: calc(100% + var(--z) * .5); }
  .words, .words .plate { gap: calc(var(--z) * .42); flex-wrap: wrap; } .words.tall { align-items: start; } .words.tall .plate { gap: calc(var(--z) * .14); }
  .words button { width: auto; height: auto; padding: 4px 0; } .words .group { background: none; box-shadow: none; padding: 0; }
  em { font-style: normal; font-weight: 600; font-size: calc(var(--z) * .5 * var(--t, 1)); line-height: 1.15; background: linear-gradient(var(--accent), var(--accent)) 0 100% / 0 3px no-repeat; transition: background-size .2s ease-out, color .2s; display: block; }
  .words button:global(.hot) em { background-size: 100% 3px; color: var(--accent); }
  .none { margin: 0; font-size: calc(16px * var(--t, 1)); color: var(--muted); }
  @media (prefers-reduced-motion: reduce) { .burst img { animation: none } img { transition: none } }
</style>
