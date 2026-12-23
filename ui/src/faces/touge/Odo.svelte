<script lang="ts">
  // Mechanical counter: each digit sits on its own drum and rolls to the next. `red` paints the last drum, as on the real thing.
  let { value, size = 150, red = 0 }: { value: string; size?: number; red?: number } = $props()
  const cells = $derived([...value])
</script>
<div class="odo" style:--s="calc({size}px * var(--d))" role="img" aria-label={value}>
  {#each cells as c, i}
    {#if /\d/.test(c)}<div class={['drum', { red: i >= cells.length - red }]}><div data-roll style:--n={+c}>{#each [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as n}<span>{n}</span>{/each}</div></div>
    {:else}<i></i>{/if}
  {/each}
</div>
<style>
  .odo { display: flex; gap: calc(var(--s) * .035); writing-mode: horizontal-tb; }
  .drum { position: relative; width: calc(var(--s) * .62); height: var(--s); overflow: hidden; border-radius: calc(var(--s) * .05); background: #15171b; color: #f4f2ea; box-shadow: 0 calc(var(--s) * .05) calc(var(--s) * .12) #0008; }
  .drum::after { content: ''; position: absolute; inset: 0; background: linear-gradient(#000c, #0000 24%, #ffffff14 44%, #0000 62%, #000c); box-shadow: inset 0 0 0 1px #ffffff18; border-radius: inherit; }
  .drum > div { transform: translateY(calc((var(--n) + 1) * var(--s) * -.86 + var(--s) * .07)); transition: transform .7s cubic-bezier(.3, 1.3, .5, 1); }
  span { display: grid; place-items: center; height: calc(var(--s) * .86); font: 800 calc(var(--s) * .86)/1 'Big Shoulders Variable'; font-variant-numeric: tabular-nums; }
  .red { background: #c21a26; color: #fff; }
  i { width: calc(var(--s) * .16); background: radial-gradient(circle, var(--accent) 68%, #0000 74%) center 34% / calc(var(--s) * .11) calc(var(--s) * .11) no-repeat, radial-gradient(circle, var(--accent) 68%, #0000 74%) center 66% / calc(var(--s) * .11) calc(var(--s) * .11) no-repeat; }
</style>
