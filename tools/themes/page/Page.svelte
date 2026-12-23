<script lang="ts">
  import { startFeeds } from '../../../ui/src/lib/data.svelte'
  import Stage from '../../../ui/src/scene/Stage.svelte'
  import { faces } from '../../../ui/src/faces'
  let look = $state.raw<any>(), key = $state(0), done = $state(0)
  startFeeds()
  Object.assign(window, {
    show: (l: any) => { look = l; key++ }, shown: () => done === key,
    cuts: Object.fromEntries(Object.entries(faces).map(([f, v]: any) => [f, Object.fromEntries(Object.entries(v.kinds).map(([k, s]: any) => [k, s.cuts]))])),
  })
</script>
{#key key}{#if look}<div style="position:fixed;inset:0"><Stage {look} mode="desktop" onready={() => { done = key }} /></div>{/if}{/key}
