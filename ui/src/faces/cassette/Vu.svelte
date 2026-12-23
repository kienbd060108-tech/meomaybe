<script lang="ts">
  import { arc, polar, ticks } from '../kit/draw'
  // A level meter: warm lamp behind paper, printed scale, a hair of a needle. `at` 0..1, null lets it rest on the pin.
  let { at, marks, red = .78, size = 250, name = '' }: { at: number | null; marks: (string | number)[]; red?: number; size?: number; name?: string } = $props()
  const id = $props.id(), A = -47, S = 94, X = 130, Y = 176
</script>
<svg class="ca ca-svg vu" viewBox="0 0 260 168" style:width="calc({size}px * var(--d))" aria-hidden="true">
  <defs><radialGradient id="g{id}" cx=".5" cy=".95" r=".95"><stop offset="0" stop-color="#ffe9ae" /><stop offset=".55" stop-color="#f6d890" /><stop offset="1" stop-color="#d9ac5d" /></radialGradient><clipPath id="c{id}"><rect x="12" y="12" width="236" height="132" rx="7" /></clipPath></defs>
  <rect width="260" height="168" rx="12" fill="#1a1614" /><rect x="1" y="1" width="258" height="166" rx="11" fill="none" stroke="#fff" stroke-opacity=".16" /><rect x="12" y="12" width="236" height="132" rx="7" fill="url(#g{id})" />
  <g fill="none"><path d={arc(X, Y, 112, A, A + S * red)} stroke="#2a211d" stroke-width="2.4" /><path d={arc(X, Y, 115, A + S * red, A + S)} stroke="#b3261c" stroke-width="8" /><path d={ticks(X, Y, 112, 119, (marks.length - 1) * 4 + 1, A, A + S)} stroke="#2a211d" stroke-width="1.3" /><path d={ticks(X, Y, 109, 123, marks.length, A, A + S)} stroke="#2a211d" stroke-width="2.4" /></g>
  {#each marks as t, i}{const p = $derived(polar(X, Y, 134, A + S * i / (marks.length - 1)))}<text x={p[0]} y={p[1]} class="n" fill={i / (marks.length - 1) >= red ? '#a11f16' : '#2a211d'}>{t}</text>{/each}
  <text x="130" y="112" class="nm">{name}</text>
  <g clip-path="url(#c{id})"><g class="needle" style:transform-origin="{X}px {Y}px" style:transform="rotate({at == null ? A - 5 : A + S * Math.max(0, Math.min(1, at))}deg)"><path d="M{X + 5} {Y - 4}L{X + 5.6} {Y - 112}" stroke="#0003" stroke-width="3" /><path d="M{X - 1.8} {Y}L{X - .7} {Y - 122}H{X + .7}L{X + 1.8} {Y}Z" fill="#1a1210" /></g></g>
  <path d="M93 144A37 26 0 0 1 167 144Z" fill="#1a1614" /><path d="M12 19Q12 12 19 12H150L70 144H19Q12 144 12 137Z" fill="#fff" opacity=".13" /><circle cx="130" cy="156" r="5" fill="#6b625b" /><path d="M126.5 156H133.5" stroke="#1a1614" stroke-width="1.6" />
</svg>
<style>
  .n { font: 700 13.5px 'Podkova Variable'; text-anchor: middle; dominant-baseline: central; }
  .nm { font: 700 19px 'Podkova Variable'; text-anchor: middle; fill: #2a211d; }
  .needle { transition: transform .16s ease-out; }
</style>
