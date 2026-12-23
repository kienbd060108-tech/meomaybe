<script lang="ts">
  // What falls over the picture, drawn large enough to tell apart in a 60 px cell.
  let { kind }: { kind: string } = $props()
  const at: [number, number, number, number][] = [[16, 14, 1, 20], [40, 30, 1.35, -30], [66, 12, 0.9, 70], [84, 38, 1.1, 10], [14, 46, 0.75, -60], [58, 52, 0.8, 40]]
</script>

<svg viewBox="0 0 100 62" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linecap="round" aria-hidden="true">
  {#each at as [x, y, s, r]}
    <g transform="translate({x} {y}) scale({s})">
      {#if kind === 'petals'}<path transform="rotate({r})" d="M0 9C-9 4-7-6-2-8L0-5 2-8C7-6 9 4 0 9Z" />
      {:else if kind === 'rain'}<path d="M3-11-3 11" stroke-width="2" />
      {:else if kind === 'snow'}<path transform="rotate({r})" d="M0-8V8M-7-4 7 4M-7 4 7-4" stroke-width="1.8" />
      {:else if kind === 'embers'}<path transform="rotate({r / 3})" d="M0-8C4-3 5 0 3 4 1 7-3 6-4 2-4-1-1-3 0-8Z" />
      {:else if kind === 'bubbles'}<circle r="7" fill="none" stroke-width="1.6" /><path d="M-4-1A4.5 4.5 0 0 1-1-4" fill="none" stroke-width="1.6" />
      {:else if kind === 'dust'}<circle r={2.2 + (r % 3)} opacity=".8" />
      {:else if kind === 'stars'}<path d="M0-9 1.8-1.8 9 0 1.8 1.8 0 9-1.8 1.8-9 0-1.8-1.8Z" />
      {:else}<circle r="7" opacity=".28" /><circle r="2.6" />{/if}
    </g>
  {/each}
</svg>

<style>svg { position: absolute; inset: 0; width: 100%; height: 100%; color: var(--ink) }</style>
