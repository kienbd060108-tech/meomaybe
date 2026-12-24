<script lang="ts">
  import { startFeeds } from '../../lib/data.svelte'
  import type { Look } from '../../lib/gen/Look'
  import type { Widget } from '../../lib/gen/Widget'
  import { extra } from '../../extra'
  import { faces } from '../../faces'
  import { KINDS } from '../../faces/kinds'
  import Stage from '../Stage.svelte'
  import { showpieces, widget } from '../showpieces'
  const q = new URLSearchParams(location.search)
  const id = q.get('look'), face = q.get('face') ?? 'editorial', t = +(q.get('t') ?? 1), only = q.get('kind')?.split(',')
  let look = $state<Look | undefined>(id ? structuredClone(showpieces[id]) : undefined)
  if (look && q.get('wall')) look.wallpaper.item = q.get('wall')!
  // `set=canh-51` shows a shipped set as the desktop would.
  if (q.get('set')) void Promise.all(['00-canh', 'anime', 'cyberpunk', 'darkfantasy', 'jdm', 'nhatban', 'thiennhien', 'toigian', 'tram', 'vutru'].map(f => fetch(`/data/themes/${f}.json`).then(r => r.json()).then(d => Array.isArray(d) ? d : d.themes ?? [d]))).then(f => f.flat()).then(all => {
    const l = all.find((x: any) => x.id === q.get('set')).look, base = structuredClone(showpieces[Object.keys(showpieces)[0]])
    look = { ...base, ...l, wallpaper: { ...base.wallpaper, weather: '', parallax: 0, ...l.wallpaper }, widgets: { enabled: true, textScale: 1, layers: l.widgets.layers.map((w: any) => ({ ...widget(w.kind, w.face, {}), ...w, props: { ...structuredClone(KINDS.find(k => k.id === w.kind)!.props), ...w.props } })) } }
  })
  // `lumen`: the pieces that came from Lumen, on one desktop.
  const sys = (f: string) => `C:\\${f}`
  if (q.has('lumen')) { const base = structuredClone(showpieces[Object.keys(showpieces)[0]]); look = { ...base, wallpaper: { ...base.wallpaper, item: q.get('wall') ?? 'img:style-nature-landscape-05', weather: '', parallax: 0 }, widgets: { enabled: true, everywhere: false, textScale: 1, layers: [
    { ...widget('controls', 'editorial'), x: 120, y: 120, plate: 'fused', props: { parts: ['sound', 'mic', 'displays'] } },
    { ...widget('weather', 'editorial', { cut: 1 }), id: 'w2', x: +(q.get('gap') ?? 520), y: 120, plate: 'fused' },
    { ...widget('coverflow', 'editorial'), x: 900, y: 130 },
    { ...widget('dock', 'editorial'), anchor: 'bottom', x: 0, y: 90, props: { size: 64, items: ['a', 'b', 'c', 'd', 'e', 'f'].map((n, i) => ({ name: ['Chrome', 'Spotify', 'Discord', 'Word', 'Excel', 'Thùng rác'][i], target: sys(n), group: i === 3 || i === 4 ? 'Học' : undefined })) } }] } } as Look }
  let selected = $state<string>()
  startFeeds()
  const fam = { ...faces[face], kinds: { ...extra, ...faces[face].kinds } } as (typeof faces)[string]
  const [ink, ground, accent] = (q.get('c') ?? 'f3f0e6,20242c,ffb25e').split(',').map(c => '#' + c)
  const cells = KINDS.filter(k => fam.kinds[k.id] && (!only || only.includes(k.id))).flatMap(k => fam.kinds[k.id].names.map((name, cut) => ({ k, name, cut, w: widget(k.id, face, { cut, orient: q.has('v') ? 'vertical' : 'horizontal', textScale: t, props: q.has('full') ? k.id === 'dock' ? { size: 60, items: ['a', 'b', 'c'].map((n, i) => ({ name: ['Chrome', 'Spotify', 'Discord'][i], target: sys(n) })).concat(['mm:play', 'mm:lock', 'mm:start'].map(t => ({ name: t, target: t }))) } : k.id === 'controls' ? { parts: ['sound', 'mic', 'apps', 'light'] } : structuredClone(k.props) : structuredClone(k.props) }) })))
  const change = (wid: string, p: Partial<Widget>) => { const w = look?.widgets.layers.find(l => l.id === wid); if (w) Object.assign(w, p) }
</script>
{#if q.get('set') && !look}…{:else if look}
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
