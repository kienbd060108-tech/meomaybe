<script lang="ts">
  import type { Snippet } from 'svelte'
  import { hub, pack, teeth } from './parts'
  // A compact cassette. `at` 0..1 is how much tape has run from the left reel to the right one.
  let { at, spin = false, side = 'A', size = 480, children }: { at: number; spin?: boolean; side?: string; size?: number; children?: Snippet } = $props()
  const id = $props.id()
  const L = $derived(pack(1 - at, 30, 79)), R = $derived(pack(at, 30, 79))
</script>
<div class="ca tape" style:--u="calc({size / 480}px * var(--d))">
  <svg class="ca-svg" viewBox="0 0 480 306" aria-hidden="true">
    <defs><linearGradient id="s{id}" x2="0" y2="1"><stop offset="0" stop-color="#4a423e" /><stop offset=".06" stop-color="#2d2725" /><stop offset=".8" stop-color="#221d1b" /><stop offset="1" stop-color="#141110" /></linearGradient><clipPath id="w{id}"><rect x="110" y="128" width="260" height="78" rx="10" /></clipPath><clipPath id="l{id}"><rect x="24" y="20" width="432" height="212" rx="11" /></clipPath></defs>
    <rect width="480" height="306" rx="17" fill="url(#s{id})" /><rect x="1.5" y="1.5" width="477" height="303" rx="16" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="1.6" />
    <g clip-path="url(#l{id})"><rect x="24" y="20" width="432" height="212" fill="var(--paper)" /><path d="M24 150H456V168H24Z" fill="var(--accent)" /><path d="M24 172H456V190H24Z" fill="var(--accent2)" /><path d="M24 194H456V212H24Z" fill="color-mix(in oklab, var(--accent) 45%, #2a211d)" /><path d="M76 72H436M76 110H436" stroke="#2b3154" stroke-opacity=".28" stroke-width="1.2" /></g>
    <rect x="102" y="120" width="276" height="94" rx="16" fill="var(--paper)" /><rect x="110" y="128" width="260" height="78" rx="10" fill="#120f0e" />
    <g clip-path="url(#w{id})"><g fill="#3d2a20"><circle cx="164" cy="167" r={L} /><circle cx="316" cy="167" r={R} /></g><g fill="none" stroke="#fff" stroke-opacity=".07"><circle cx="164" cy="167" r={L * .84} /><circle cx="164" cy="167" r={L * .93} /><circle cx="316" cy="167" r={R * .84} /><circle cx="316" cy="167" r={R * .93} /></g></g>
    {#each [164, 316] as x}<g transform="translate({x} 167)"><circle r="21" fill="#0b0908" /><g class={{ spin }}><path d={hub(29)} fill="#f3ede0" fill-rule="evenodd" /><path d={teeth(29)} fill="#f3ede0" /></g></g>{/each}
    <path d="M110 138Q110 128 120 128H250L206 206H120Q110 206 110 196Z" fill="#fff" opacity=".07" /><text x="48" y="88" class="side">{side}</text>
    <path d="M104 306L120 250H360L376 306Z" fill="#332c29" /><path d="M104 306L120 250H360L376 306" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="2" />
    <g fill="#0a0807"><circle cx="156" cy="283" r="9" /><circle cx="324" cy="283" r="9" /><rect x="200" y="272" width="15" height="15" rx="2" /><rect x="265" y="272" width="15" height="15" rx="2" /></g>
    {#each [[14, 13], [466, 13], [14, 293], [466, 293], [240, 262]] as [x, y]}<g transform="translate({x} {y}) rotate({x + y})"><circle r="6" fill="#8d857d" /><circle r="6" fill="none" stroke="#000" stroke-opacity=".5" /><path d="M-4 0H4M0 -4V4" stroke="#211c1a" stroke-width="1.8" /></g>{/each}
  </svg>
  <div class="hand">{@render children?.()}</div>
</div>
<style>
  .tape { position: relative; width: calc(480 * var(--u)); height: calc(306 * var(--u)); writing-mode: horizontal-tb; text-align: start; filter: drop-shadow(0 calc(16 * var(--u)) calc(15 * var(--u)) #0008); }
  svg { width: 100%; height: 100%; }
  .side { font: 700 46px 'Podkova Variable'; fill: #2a211d; text-anchor: middle; }
  .hand { position: absolute; left: calc(82 * var(--u)); top: calc(24 * var(--u)); width: calc(362 * var(--u)); height: calc(92 * var(--u)); display: grid; align-content: center; color: var(--pen); }
  .spin { animation: spin 3.6s linear infinite reverse; }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
