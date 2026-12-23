<script lang="ts">
  import { startFeeds } from '../../lib/data.svelte'
  import type { Look } from '../../lib/gen/Look'
  import type { Widget } from '../../lib/gen/Widget'
  import { faces } from '../../faces'
  import { KINDS } from '../../faces/kinds'
  import Stage from '../Stage.svelte'
  import { showpieces, widget } from '../showpieces'
  const q = new URLSearchParams(location.search)
  const id = q.get('look'), face = q.get('face') ?? 'editorial', t = +(q.get('t') ?? 1), only = q.get('kind')?.split(',')
  let look = $state<Look | undefined>(id ? structuredClone(showpieces[id]) : undefined)
  if (look && q.get('wall')) look.wallpaper.item = q.get('wall')!
  let selected = $state<string>()
  startFeeds()
  const fam = faces[face]
  const [ink, ground, accent] = (q.get('c') ?? 'f3f0e6,20242c,ffb25e').split(',').map(c => '#' + c)
  const cells = KINDS.filter(k => fam.kinds[k.id] && (!only || only.includes(k.id))).flatMap(k => fam.kinds[k.id].names.map((name, cut) => ({ k, name, cut, w: widget(k.id, face, { cut, orient: q.has('v') ? 'vertical' : 'horizontal', textScale: t, props: structuredClone(k.props) }) })))
  const change = (wid: string, p: Partial<Widget>) => { const w = look?.widgets.layers.find(l => l.id === wid); if (w) Object.assign(w, p) }
</script>
{#if look}
  <div style="position:fixed;inset:0"><Stage {look} mode={(q.get('mode') ?? 'desktop') as 'desktop'} {selected} paused={q.has('paused')} onselect={s => { selected = s.type === 'widget' ? s.id : undefined }} onchange={change} onlayers={l => { look!.widgets.layers = l }} /></div>
{:else}
  <main style="--al:start;--ink:{ink};--ground:{ground};--accent:{accent};--accent2:#e4708c;--muted:color-mix(in oklab, {ink} 80%, {ground});--t:{t};--d:{1 + (t - 1) * .4};background:{ground};color:{ink}">
    {#each cells as c}
      <section><small>{c.k.id} {c.cut} {c.name}</small>
        <div class={['cell', { vertical: q.has('v') }]} data-face data-name="{face}/{c.k.id}/{c.cut}" lang="vi">
          {#await fam.kinds[c.k.id].component() then Face}<Face w={c.w} edit={q.has('edit')} set={p => Object.assign(c.w.props, p)} />{/await}
        </div></section>
    {/each}
  </main>
{/if}
<style>
  main { display: flex; flex-wrap: wrap; gap: 60px 70px; padding: 50px; align-items: flex-start; min-height: 100vh; box-sizing: border-box; }
  small { display: block; font: 11px monospace; opacity: .45; margin-bottom: 26px; }
  .cell { width: max-content; font-size: 16px; line-height: 1.3; position: relative; }
  .vertical { writing-mode: vertical-rl; }
</style>
