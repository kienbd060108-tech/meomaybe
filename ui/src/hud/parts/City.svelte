<script lang="ts">
  import { call } from '../../lib/api'
  import { at, say, set } from '../core.svelte'
  // The weather's city, shared by every weather widget. Any place on earth, by name.
  let q = $state(''), found = $state<{ name: string; admin: string; country: string; lat: number; lon: number }[]>([]), note = $state(''), wait = 0
  function look(v: string) {
    q = v; note = ''
    clearTimeout(wait)
    if (v.trim().length < 2) { found = []; return }
    wait = window.setTimeout(async () => {
      try { found = await call('city_search', { q: v }); if (!found.length) note = `Không thấy nơi nào tên “${v}”.` } catch (e) { found = []; note = say(e) }
    }, 300)
  }
  function take(c: (typeof found)[number]) { set('/prefs/weather', { ...$state.snapshot(at('/prefs/weather')), city: c.name, lat: c.lat, lon: c.lon }); q = ''; found = [] }
</script>

<label class="city"><span>Thời tiết ở</span><input class="field" value={q} placeholder={at('/prefs/weather/city')} oninput={e => look(e.currentTarget.value)} /></label>
{#if found.length}<div class="tight">{#each found.slice(0, 5) as c}<button class="hit cut" onclick={() => take(c)}>{[c.name, c.admin, c.country].filter(Boolean).join(', ')}</button>{/each}</div>{/if}
{#if note}<p class="hint">{note}</p>{/if}

<style>
  .city { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 10px; align-items: center }
  .hit { min-height: 28px; padding: 0 9px; margin-left: 114px; border-radius: 5px } .hit:hover { background: var(--s4) }
</style>
