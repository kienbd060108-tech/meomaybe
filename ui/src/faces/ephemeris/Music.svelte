<script lang="ts">
  import { asset } from '../../lib/api'
  import { audio, feed, line, mmss, position, progress } from '../../lib/data.svelte'
  import { polar, ticks } from '../kit/draw'
  import { NO_LYRICS, NO_MEDIA } from '../kit/facts'
  import Sung from '../kit/Sung.svelte'
  import type { FaceProps } from '../kit/types'
  import { dot, FIGURES, figureIn, pick, spike } from './sky'
  let { w }: FaceProps = $props()
  const id = $props.id()
  const m = $derived(feed.media), at = $derived(progress()), l = $derived(w.kind === 'lyrics' ? line(2) : null)
  // Each song gets a real constellation, and playing it draws the line from star to star.
  const LONG = FIGURES.filter(f => f.lines[0]?.length > 4)
  const fig = $derived(pick(m?.title ?? '', LONG)), pts = $derived(figureIn(fig, 520, 190)), path = $derived(fig.lines[0].map(i => pts[i]))
  const far = $derived(path.reduce<number[]>((s, p, i) => (s.push(i ? s[i - 1] + Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) : 0), s), []))
  const head = $derived.by(() => { const d = (at ?? 0) * far.at(-1)!, i = Math.max(1, far.findIndex(f => f >= d)), t = (d - far[i - 1]) / (far[i] - far[i - 1] || 1), a = path[i - 1], b = path[i]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, i } })
  const drawn = $derived('M' + path.slice(0, head.i).map(p => `${p.x} ${p.y}`).join('L') + `L${head.x.toFixed(1)} ${head.y.toFixed(1)}`)
  const whole = $derived(fig.lines.map(x => 'M' + x.map(i => `${pts[i].x} ${pts[i].y}`).join('L')).join(''))
  // Corona: 120 rays, mirrored left and right so the crown stays balanced.
  const rays = $derived.by(() => { const b = audio()?.bins; let d = ''; for (let i = 0; i < 120; i++) { const k = i < 60 ? i : 119 - i, v = b?.[Math.floor(k * .8)] ?? 0; d += `M${polar(0, 0, 104, i * 3 + 181.5)}L${polar(0, 0, 109 + v * 92, i * 3 + 181.5)}` } return d })
  const comet = (k: number): [number, number] => [20 + 640 * k, 74 - 54 * Math.sin(Math.PI * k)]
  const tail = $derived.by(() => { const k = at ?? 0; let d = ''; for (const s of [-1, 0, 1]) { const [x, y] = comet(k), [u, v] = comet(Math.max(0, k - .16 + Math.abs(s) * .05)); d += `M${x} ${y}Q${(x + u) / 2} ${(y + v) / 2 + s * 7} ${u} ${v + s * 9}` } return d })
</script>
{#if w.kind === 'lyrics'}
  <div class="lyr">
    {#if !l}<p class="ep-ttl low">{m ? NO_LYRICS : NO_MEDIA}</p>
    {:else}
      {#if w.cut === 1}{#each l.prev as t}<p class="ep-txt ep-dim">{t}</p>{/each}{/if}
      <p class="ep-ttl ep-it now">{#if l.text}<Sung />{:else}<span class="ep-dim">{l.next[0] ?? ''}</span>{/if}</p>
      {#if w.cut === 1}{#each l.text ? l.next : l.next.slice(1) as t}<p class="ep-txt ep-dim">{t}</p>{/each}{/if}
    {/if}
  </div>
{:else if w.kind === 'visualizer'}
  <svg class="ep-svg cor" viewBox="-206 -206 412 412" aria-hidden="true"><path d={rays} stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" /><circle r="98" fill="none" stroke="var(--accent)" stroke-width="2.4" /><circle r="92" fill="none" stroke="var(--ink)" stroke-width=".8" opacity=".6" /><path d={ticks(0, 0, 86, 92, 60)} stroke="var(--ink)" stroke-width=".9" opacity=".6" /></svg>
{:else if w.kind === 'vinyl'}
  <!-- The cover is the sun; its planets go round while the music does. -->
  <svg class="ep-svg orr" viewBox="-190 -190 380 380" aria-hidden="true"><g fill="none" stroke="var(--ink)"><circle r="112" opacity=".7" /><circle r="142" opacity=".7" /><circle r="176" stroke-width="1.4" /><path d={ticks(0, 0, 176, 184, 72)} opacity=".75" /><path d={ticks(0, 0, 176, 188, 12)} stroke-width="1.7" /></g>
    <clipPath id="c{id}"><circle r="84" /></clipPath>{#if m?.cover}<image href={asset(m.cover)} x="-84" y="-84" width="168" height="168" preserveAspectRatio="xMidYMid slice" clip-path="url(#c{id})" />{:else}<path d={spike(0, 0, 70, 8, .5)} fill="var(--accent)" />{/if}<circle r="84" fill="none" stroke="var(--accent)" stroke-width="2.4" /><path d={ticks(0, 0, 89, 97, 48)} stroke="var(--accent)" stroke-width="1.6" />
    <g class={['turn', { on: m?.playing }]}><circle cx="0" cy="-112" r="6" fill="var(--ink)" /><g transform="rotate(130) translate(0 -142)"><circle r="14" fill="var(--ground)" /><circle r="8.5" fill="var(--accent2)" /><ellipse rx="16" ry="4.5" fill="none" stroke="var(--ink)" stroke-width="1.5" transform="rotate(-20)" /></g><g transform="rotate(236) translate(0 -176)"><circle r="14" fill="var(--ground)" /><circle r="11" fill="var(--accent)" /><path d={dot(17, -11, 2.4)} fill="var(--ink)" /></g></g></svg>
{:else if !m}<p class="ep-ttl low">{NO_MEDIA}</p>
{:else if w.cut === 1}
  <div class="com"><p class="ep-ttl t1">{m.title}</p><svg class="ep-svg" viewBox="0 0 680 92" aria-hidden="true"><path d={Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${comet(i / 40)}`).join('')} fill="none" stroke="var(--ink)" stroke-width="1.1" stroke-dasharray="1.5 7" stroke-linecap="round" />{#if at != null}<path d={tail} fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" /><g transform="translate({comet(at)[0]} {comet(at)[1]})"><path d={spike(0, 0, 17, 4, .24)} fill="var(--accent)" /></g>{/if}</svg><p class="ep-txt">{m.artist}<span class="ep-dim">, {mmss(position())}{m.durationMs ? ` trên ${mmss(m.durationMs)}` : ''}</span></p></div>
{:else}
  <div class="con"><p class="ep-ttl">{m.title}</p><p class="ep-txt">{m.artist}</p>
    <svg class="ep-svg" viewBox="-14 -14 548 218" aria-hidden="true"><path d={whole} fill="none" stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="3 6" opacity=".75" />{#if at != null}<path d={drawn} fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" />{/if}
      {#each pts as p}<circle cx={p.x} cy={p.y} r={p.r + 4} fill="var(--ground)" /><path d={p.mag < 2 ? spike(p.x, p.y, p.r * 2.6, 4, .3) : dot(p.x, p.y, p.r)} fill="var(--ink)" />{/each}{#if at != null}<circle cx={head.x} cy={head.y} r="7" fill="var(--accent)" />{/if}</svg>
    <p class="ep-txt tm"><span>{mmss(position())}</span><span class="ep-dim">Chòm {fig.name}</span><span class="ep-dim">{m.durationMs ? mmss(m.durationMs) : ''}</span></p></div>
{/if}
<style>
  .low { font-size: calc(40px * var(--d)); }
  .lyr .now { font-size: calc(92px * var(--d)); max-inline-size: 11.5em; line-height: 1.14; --unsung: .55; } .lyr .ep-txt { font-size: calc(23px * var(--t)); }
  .cor { width: calc(412px * var(--d)); height: calc(412px * var(--d)); } .orr { width: calc(400px * var(--d)); height: calc(400px * var(--d)); }
  .on { animation: go 24s linear infinite; } @keyframes go { to { transform: rotate(360deg); } }
  .com { display: grid; justify-items: center; writing-mode: horizontal-tb; } .com svg { width: calc(680px * var(--d)); height: calc(92px * var(--d)); } .t1 { font-size: calc(96px * var(--d)); margin-bottom: calc(4px * var(--d)); } .com .ep-txt { font-size: calc(21px * var(--t)); }
  .con { writing-mode: horizontal-tb; width: max-content; text-align: start; } .con svg { width: calc(548px * var(--d)); height: calc(218px * var(--d)); margin-block: calc(18px * var(--d)) calc(8px * var(--d)); } .con .ep-ttl { font-size: calc(72px * var(--d)); } .con .ep-txt { font-size: calc(21px * var(--t)); }
  .tm { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; }
</style>
