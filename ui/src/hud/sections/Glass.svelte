<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import type { GlassApp } from '../../lib/gen/GlassApp'
  import { act, go, jump, loadWindows, set, store, ui } from '../core.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import { glassLine, pct } from '../words'
  import Pane from './Pane.svelte'

  const snap = $derived(app.snap!)
  const g = $derived(snap.look.glass)
  const rules = $derived(snap.prefs.glass)
  const i = $derived(rules.apps.findIndex(a => a.exe === ui.exe))
  const rule = $derived(rules.apps[i] as GlassApp | undefined)
  const win = $derived(store.windows.find(w => w.exe === ui.exe))
  const A = '/prefs/glass/apps'
  const list = () => $state.snapshot(rules.apps) as GlassApp[]
  const put = (exe: string, on: boolean) => set(A, i >= 0 ? list().map(a => a.exe === exe ? { ...a, enabled: on } : a) : [...list(), { exe, enabled: on, focus: -1, idle: -1 }])
  async function point() {
    ui.picking = true
    const r = await act<{ exe?: string; cancelled?: boolean }>('glass_pick')
    ui.picking = false
    if (r?.exe) { await loadWindows(); go('glass', { exe: r.exe }) }
  }
  const risk = () => rules.allowProtected ? set('/prefs/glass/allowProtected', false) : (ui.dialog = {
    title: 'Cho phép làm trong cửa sổ game?',
    body: [
      'meomaybe chỉ xin Windows đổi độ trong của cửa sổ. App không đọc bộ nhớ game, không chèn gì vào game và không bao giờ tìm cách qua mặt hệ thống chống gian lận.',
      'Dù vậy, Riot Vanguard hoặc hệ thống tương tự vẫn có thể coi việc này là can thiệp và hạn chế tài khoản của bạn. Không ai ngoài hãng game biết trước được.',
      'Các dịch vụ chống gian lận như vgc.exe, vgtray.exe, BattlEye, EAC và FACEIT luôn bị chặn, kể cả khi bạn bật mục này.',
    ],
    tick: 'Tôi hiểu tài khoản game của tôi có thể bị ảnh hưởng', yes: 'Vẫn cho phép', run: () => set('/prefs/glass/allowProtected', true),
  })
</script>

{#if ui.exe}
  <Pane title={ui.exe} note={win?.title ?? 'App này đang không mở'}>
    {#snippet lead()}<button class="link up" onclick={() => go('glass')}>Tất cả app</button>{/snippet}
    {#snippet main()}
      {#if win?.protection === 'anticheat' || (win?.protection === 'game' && !rules.allowProtected)}
        <p class="hint">{win.protection === 'game' ? 'Đây là game, có thể đi kèm chống gian lận. meomaybe để yên cửa sổ này cho tới khi bạn tự cho phép.' : 'Đây là dịch vụ chống gian lận. meomaybe không bao giờ chạm vào, không có ngoại lệ.'}</p>
        {#if win.protection === 'game'}<button class="button start" onclick={() => jump('glass', 'guard')}>Xem vì sao</button>{/if}
      {:else}
        <Switch label="Làm trong app này" value={rule?.enabled ?? false} onset={v => put(ui.exe!, v)} />
        {#if rule?.enabled}
          <Slider label="Khi đang dùng" min={0.3} max={1} def={-1} value={rule.focus < 0 ? g.focus : rule.focus} onset={v => set(`${A}/${i}/focus`, v)} />
          <Slider label="Khi bỏ đó" min={0.2} max={1} def={-1} value={rule.idle < 0 ? g.idle : rule.idle} onset={v => set(`${A}/${i}/idle`, v)} />
          <p class="hint">{rule.focus < 0 && rule.idle < 0 ? 'Đang theo mức chung. Kéo để đặt mức riêng cho app này.' : 'App này có mức riêng.'}</p>
          <div class="wrap">
            {#if rule.focus >= 0 || rule.idle >= 0}<button class="button" onclick={() => set(A, list().map(a => a.exe === ui.exe ? { ...a, focus: -1, idle: -1 } : a))}>Theo mức chung</button>{/if}
            <button class="button" onclick={() => { set(A, list().filter(a => a.exe !== ui.exe)); go('glass') }}><Icon name="trash" />Bỏ khỏi danh sách</button>
          </div>
        {/if}
        {#if rule?.enabled && !g.enabled}<p class="hint">Kính app đang tắt nên chưa thấy gì. <button class="link" onclick={() => set('/look/glass/enabled', true)}>Bật kính app</button></p>{/if}
      {/if}
    {/snippet}
  </Pane>
{:else}
  <Pane title="Kính app" note={glassLine(g)} on="/look/glass/enabled" switchLabel="Bật kính app" resets="glass" resetName="kính app">
    {#snippet main()}
      <Slider ptr="/look/glass/focus" label="Khi đang dùng" min={0.3} max={1} />
      <Slider ptr="/look/glass/idle" label="Khi bỏ đó" min={0.2} max={1} />
      <button class="button start" onclick={point} disabled={ui.picking}><Icon name="crosshair-simple" />{ui.picking ? 'Bấm vào cửa sổ bạn muốn, Esc để thôi' : 'Chỉ vào một cửa sổ'}</button>
    {/snippet}
    {#snippet rows()}
      <Row id="apps" title="App đã chọn" value={rules.apps.length ? `${rules.apps.filter(a => a.enabled).length} app đang trong` : 'Chưa chọn app nào'}>
        {#each rules.apps as a (a.exe)}
          <div class="line">
            <button class="fill app" onclick={() => go('glass', { exe: a.exe })}><span class="cut">{a.exe}</span><span class="hint">{a.focus < 0 && a.idle < 0 ? 'Mức chung' : `${pct(a.focus < 0 ? g.focus : a.focus)} và ${pct(a.idle < 0 ? g.idle : a.idle)}`}</span></button>
            <Switch bare label="Làm trong {a.exe}" value={a.enabled} onset={v => set(A, list().map(x => x.exe === a.exe ? { ...x, enabled: v } : x))} />
          </div>
        {:else}<p class="hint">Bấm một cửa sổ trên dải bên trái, hoặc dùng “Chỉ vào một cửa sổ”.</p>{/each}
      </Row>
      <Row id="solid" title="Khi nào tự đặc lại" value={`${rules.solidFullscreen ? 'Khi toàn màn hình' : 'Không bao giờ'}, chuyển ${(rules.fadeMs / 1000).toLocaleString('vi-VN')} giây`} keys={['/prefs/glass/solidFullscreen', '/prefs/glass/fadeMs']}>
        <Switch ptr="/prefs/glass/solidFullscreen" label="Đặc lại khi xem phim hay toàn màn hình" />
        <Slider ptr="/prefs/glass/fadeMs" label="Chuyển êm trong" min={0} max={600} step={20} unit="ms" />
      </Row>
      <Row id="guard" title="App được bảo vệ" value={rules.allowProtected ? 'Đã cho phép game' : 'Không chạm vào game'}>
        <p class="hint">meomaybe không đụng tới game có chống gian lận (Liên Minh, Valorant, Fortnite, PUBG…) và các cửa sổ hệ thống chạy quyền cao hơn. Đổi độ trong của chúng có thể bị xem là can thiệp.</p>
        <Switch label="Cho phép với cửa sổ game" hint="Rủi ro do bạn tự quyết. Dịch vụ chống gian lận vẫn luôn bị chặn." value={rules.allowProtected} onset={risk} />
      </Row>
    {/snippet}
  </Pane>
{/if}

<style>
  .up { justify-self: start; margin-bottom: 4px }
  .start { justify-self: start }
  .app { display: flex; justify-content: space-between; gap: 10px; min-height: 30px; align-items: center }
</style>
