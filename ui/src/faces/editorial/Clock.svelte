<script lang="ts">
  import { cap, dayPart, minute, sayDate, sayHour, sayMinute, say, two } from '../../lib/data.svelte'
  import type { FaceProps } from '../kit/types'
  let { w }: FaceProps = $props()
  const now = $derived(minute())
  const vertical = $derived(w.orient === 'vertical')
</script>
{#if w.cut === 1}
  <div class="say">
    <p class="ed-big">{cap(sayHour(now))}</p>
    <p class="ed-big in">{now.getMinutes() ? say(now.getMinutes()) : 'đúng'}</p>
    <p class="ed-txt">{cap(dayPart(now))} {sayDate(now).toLowerCase()}</p>
  </div>
{:else if w.cut === 2}
  <div class={['pair', { vertical }]}>
    <span class="ed-fig fat">{two(now.getHours())}</span><span class="ed-fig thin">{two(now.getMinutes())}</span>
    <p class="ed-txt">{sayDate(now)}</p>
  </div>
{:else}
  <div class={['hour', { vertical }]}>
    <span class="ed-fig">{now.getHours()}</span>
    <div>
      <p class="ed-big">{#each sayMinute(now).split(/ (?=mốt|hai|ba|tư|bốn|lăm|sáu|bảy|tám|chín|phút)/).reduce((l: string[], x) => { const last = l.at(-1); if (last && (last + ' ' + x).length < 12) l[l.length - 1] = last + ' ' + x; else l.push(x); return l }, []) as part}<span>{part}</span>{/each}</p>
      <p class="ed-txt">{sayDate(now)}</p>
    </div>
  </div>
{/if}
<style>
  .hour { display: flex; align-items: flex-end; gap: calc(26px * var(--d)); writing-mode: horizontal-tb; }
  .hour .ed-fig { font-size: calc(420px * var(--d)); font-weight: 250; margin-left: -.03em; }
  .hour .ed-big { font-size: calc(64px * var(--d)); line-height: 1.08; margin-bottom: calc(14px * var(--t)); }
  .hour .ed-big span { display: block; }
  .hour .ed-txt { text-box: trim-end cap alphabetic; }
  .hour.vertical { flex-direction: column; align-items: flex-start; }
  .say .ed-big { font-size: calc(132px * var(--d)); font-weight: 260; }
  .say .in { margin-inline-start: 1.05em; margin-block-start: -.06em; }
  .say .ed-txt { margin: calc(16px * var(--t)) 0 0 .35em; }
  .pair { display: grid; grid-template-columns: auto auto; justify-content: start; align-items: end; writing-mode: horizontal-tb; }
  .pair .ed-fig { font-size: calc(340px * var(--d)); }
  .fat { font-weight: 760; letter-spacing: -.045em; }
  .thin { font-weight: 100; margin-left: .008em; color: var(--accent); }
  .pair .ed-txt { grid-column: 1 / -1; margin-top: calc(26px * var(--t)); }
  .pair.vertical { grid-template-columns: auto; row-gap: calc(22px * var(--d)); }
  .pair.vertical .thin { margin-left: .02em; }
</style>
