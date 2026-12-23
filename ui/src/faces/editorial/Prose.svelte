<script lang="ts">
  // Machine data as a paragraph: the numbers stand up out of the sentence.
  import { feed } from '../../lib/data.svelte'
  import Edit from '../kit/Edit.svelte'
  import { facts, uptime } from '../kit/facts'
  import type { FaceProps } from '../kit/types'
  let { w, edit, set }: FaceProps = $props()
  const f = $derived(facts(w))
  type Bit = string | { n: string }
  const text = $derived.by((): Bit[] => {
    const s = feed.stats
    if (w.kind === 'peripherals') return ['Trên bàn là chuột ', { n: f[0].value }, ' và bàn phím ', { n: f[1].value }, '.']
    if (!s) return ['Đang đọc thông số máy.']
    if (w.kind === 'network') return ['Đang tải xuống ', { n: f[0].value }, `\u00a0${f[0].unit}, tải lên `, { n: f[1].value }, `\u00a0${f[1].unit}.`]
    if (w.kind === 'battery') return f[0].frac == null ? ['Máy này không có pin, đang dùng điện trực tiếp.'] : ['Pin còn ', { n: f[0].value }, `\u00a0phần trăm, ${f[0].note}.`]
    if (w.kind === 'disks') return f.flatMap((d, i) => [`${i ? ', ổ' : 'Ổ'} ${d.label.slice(2).replace(':', '')} còn trống\u00a0`, { n: d.value }, '\u00a0GB']).concat('.')
    return ['Bộ xử lý đang dùng ', { n: f[0].value }, '\u00a0phần trăm, bộ nhớ\u00a0', { n: f[1].value }, ...(f[2] ? [', đồ\u00a0họa\u00a0', { n: f[2].value }] : []), '.']
  })
</script>
{#if w.kind === 'status'}
  <div class="status"><p class="ed-big"><Edit value={w.props.text ?? ''} {edit} onset={t => set({ text: t })} hint="Đang làm gì" /></p><p class="ed-txt ed-dim">{uptime()}</p></div>
{:else if w.kind === 'system' && w.cut === 1}
  <div class="three">{#each f as d}<div><span class="ed-fig">{d.value}</span><p class="ed-txt">{d.label}<br /><span class="ed-dim">{d.note || 'phần trăm'}</span></p></div>{/each}</div>
{:else}
  <p class={['ed-txt para', { names: w.kind === 'peripherals' }]}>{#each text as b}{#if typeof b === 'string'}{b}{:else}<span class="ed-big">{b.n}</span>{/if}{/each}</p>
{/if}
<style>
  .para { font-size: calc(19px * var(--t)); max-inline-size: 25em; line-height: 1.1; }
  .para .ed-big { font-size: calc(68px * var(--d)); line-height: .98; font-weight: 360; }
  .names .ed-big { font-size: calc(48px * var(--d)); line-height: 1.12; }
  .status .ed-big { font-size: calc(60px * var(--d)); font-weight: 300; }
  .three { display: flex; gap: calc(44px * var(--d)); }
  .three .ed-fig { font-size: calc(150px * var(--d)); font-weight: 280; }
  .three .ed-txt { margin-block-start: calc(16px * var(--d)); }
</style>
