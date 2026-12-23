<script lang="ts">
  // Registration corners around whatever they are placed in.
  let { gap = 10, arm = 16 }: { gap?: number; arm?: number } = $props()
</script>
<i style:--g="{gap}px" style:--a="{arm}px" aria-hidden="true"></i>
<style>
  i { position: absolute; inset: calc(var(--g) * -1); pointer-events: none; --c: linear-gradient(var(--accent), var(--accent)) no-repeat;
    background: var(--c) 0 0 / var(--a) 1.5px, var(--c) 0 0 / 1.5px var(--a), var(--c) 100% 0 / var(--a) 1.5px, var(--c) 100% 0 / 1.5px var(--a), var(--c) 0 100% / var(--a) 1.5px, var(--c) 0 100% / 1.5px var(--a), var(--c) 100% 100% / var(--a) 1.5px, var(--c) 100% 100% / 1.5px var(--a); }
</style>
