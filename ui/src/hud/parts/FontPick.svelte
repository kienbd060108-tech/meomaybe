<script lang="ts">
  import { onMount } from 'svelte'
  import { FONTS, useFont } from '../../faces/kit/fonts'
  import { act, fold, store } from '../core.svelte'
  let { value, onset, own }: { value: string; onset: (f: string) => void; own: string } = $props()
  let q = $state('')
  onMount(async () => { if (!store.fonts.length) store.fonts = (await act<(string | { name: string })[]>('fonts'))?.map?.(f => typeof f === 'string' ? f : f.name) ?? [] })
  // The app's own typefaces first: all of them were chosen because they carry every Vietnamese mark.
  const list = $derived([...FONTS, ...store.fonts.filter(f => !FONTS.includes(f))].filter(f => fold(f).includes(fold(q))))
  // A typeface is fetched only when its line scrolls into view.
  function show(f: string) { return (el: HTMLElement) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.style.fontFamily = useFont(f); o.disconnect() } }); o.observe(el); return () => o.disconnect() } }
</script>

<input class="field" type="search" placeholder="Tìm phông" aria-label="Tìm phông" bind:value={q} />
<div class="fonts" role="radiogroup" aria-label="Phông chữ">
  {#if !q}<button role="radio" aria-checked={!value} onclick={() => onset('')}><span>Phông của kiểu {own}</span></button>{/if}
  {#each list as f (f)}
    <button role="radio" aria-checked={value === f} onclick={() => onset(f)}><span class="cut" {@attach show(f)}>{f}, đường về đêm</span></button>
  {:else}<p class="hint">Không có phông nào tên “{q}”. Cài phông vào Windows rồi mở lại mục này.</p>{/each}
</div>

<style>
  .fonts { height: 208px; overflow-y: auto; margin: 0 -8px }
  button { display: block; width: 100%; padding: 4px 8px; min-height: 30px; border-radius: 5px; content-visibility: auto; contain-intrinsic-size: auto 30px; font-size: 15px; line-height: 22px; color: var(--ink2) }
  button span { display: block }
  button:hover { color: var(--ink) }
  button[aria-checked='true'] { background: var(--s4); color: var(--ink) }
  .hint { padding: 8px }
</style>
