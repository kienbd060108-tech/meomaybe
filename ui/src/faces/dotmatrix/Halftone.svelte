<script lang="ts">
  import { asset } from '../../lib/api'
  import { dot } from './dots'
  // A picture as ink dots: light areas get big dots. When the picture may not be read, it shows through a dot screen instead.
  let { src, n = 26, size, round = false }: { src: string; n?: number; size: number; round?: boolean } = $props()
  let d = $state(''), plain = $state(false)
  $effect(() => {
    const want = src; d = ''; plain = false
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = asset(want)
    img.decode().then(() => {
      if (want !== src) return
      const c = document.createElement('canvas'); c.width = c.height = n
      const g = c.getContext('2d')!, s = Math.min(img.naturalWidth, img.naturalHeight)
      g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, n, n)
      const p = g.getImageData(0, 0, n, n).data, v = Array.from({ length: n * n }, (_, i) => (.3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2]) / 255)
      const sorted = v.toSorted((a, b) => a - b), lo = sorted[Math.floor(v.length * .04)], hi = sorted[Math.floor(v.length * .96)]
      d = v.map((x, i) => { const k = Math.max(0, Math.min(1, (x - lo) / (hi - lo || 1))), X = i % n, Y = Math.floor(i / n); return round && Math.hypot(X - (n - 1) / 2, Y - (n - 1) / 2) > n / 2 ? '' : dot(X + .5, Y + .5, .07 + .43 * k ** .75) }).join('')
    }).catch(() => { plain = true })
  })
</script>
{#if plain}<img src={asset(src)} alt="" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))" style:--n={n} class={{ round }} />
{:else}<svg class="dots" viewBox="0 0 {n} {n}" style:width="calc({size}px * var(--d))" style:height="calc({size}px * var(--d))" aria-hidden="true"><path class="on" {d} /></svg>{/if}
<style>
  svg { flex: none; }
  img { object-fit: cover; flex: none; filter: grayscale(1) contrast(1.2); mask: radial-gradient(circle, #000 60%, #0000 66%) 0 0 / calc(100% / var(--n)) calc(100% / var(--n)); }
  .round { border-radius: 50%; }
</style>
