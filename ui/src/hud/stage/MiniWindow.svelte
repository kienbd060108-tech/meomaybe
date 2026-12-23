<script lang="ts">
  let { title, opacity, note, back = false, dark = true }: { title: string; opacity: number; note: string; back?: boolean; dark?: boolean } = $props()
</script>

<div class={['win', { back, dark }]} style:opacity={opacity}>
  <div class="bar"><span class="cut">{title}</span><i></i><i></i><i></i></div>
  <div class="page"><b>{note}</b>{#each [92, 78, 86, 40, 0, 88, 70, 81, 55] as w}<span style:width="{w}%"></span>{/each}</div>
</div>

<style>
  .win { position: absolute; left: 640px; top: 250px; width: 900px; height: 560px; background: #f7f7f8; color: #1b1c1f; border-radius: 8px; overflow: hidden; box-shadow: 0 30px 80px #0008; transition: opacity .16s linear }
  .dark { background: #1d1f24; color: #eceef2 }
  .back { left: 300px; top: 150px }
  .bar { height: 48px; display: flex; align-items: center; gap: 16px; padding: 0 18px; font-size: 21px; background: color-mix(in srgb, currentColor 8%, transparent) }
  .bar span { flex: 1 } .bar i { width: 14px; height: 14px; border: 2px solid currentColor; opacity: .6 }
  .page { padding: 34px 40px; display: grid; gap: 20px; align-content: start }
  b { font-size: 34px; line-height: 40px; font-weight: 560; padding-bottom: 8px }
  .page span { height: 12px; background: currentColor; opacity: .22 }
</style>
