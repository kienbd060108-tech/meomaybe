<script lang="ts">
  import { app } from '../../lib/state.svelte'
  import { call } from '../../lib/api'
  import { act, files, item, saveAs, set, ui } from '../core.svelte'
  import { feed } from '../../lib/data.svelte'
  import HotKey from '../parts/HotKey.svelte'
  import Icon from '../parts/Icon.svelte'
  import Row from '../parts/Row.svelte'
  import Segment from '../parts/Segment.svelte'
  import Slider from '../parts/Slider.svelte'
  import Switch from '../parts/Switch.svelte'
  import { num } from '../words'
  import Pane from './Pane.svelte'

  const prefs = $derived(app.snap!.prefs)
  const s = $derived(feed.stats)
  const gb = (b: number) => num(b / 1073741824, 1)
  const line = (k: 'cpu' | 'ram') => feed.history.filter(h => h[k] !== null).map((h, i, all) => `${i ? 'L' : 'M'}${100 - ((all.length - 1 - i) / 59) * 100} ${30 - (Math.min(100, h[k]!) / 100) * 28}`).join('')
  const up = (sec: number) => sec > 86400 ? `${Math.floor(sec / 86400)} ngày ${Math.floor((sec % 86400) / 3600)} giờ` : `${Math.floor(sec / 3600)} giờ ${Math.floor((sec % 3600) / 60)} phút`

  type Backup = { name: string; at: number }
  let backups = $state<Backup[] | null>(null)
  $effect(() => { if (ui.row === 'backup' && !backups) void act<Backup[]>('backups').then(b => (backups = Array.isArray(b) ? b : [])) })
  async function out() { const path = await saveAs('meomaybe-cau-hinh.json'); if (path) await act('config_export', { path }, 'Đã xuất cấu hình.') }
  async function take() { const [path] = await files('json'); if (path) await act('config_import', { path }, 'Đã nhập cấu hình.') }
  const back = (b: Backup) => (ui.dialog = { title: 'Quay về bản sao lưu này?', body: ['Cảnh và cài đặt trở lại như lúc đó. Bản hiện tại được cất thành một bản sao lưu mới trước khi đổi.'], yes: 'Quay về', run: () => void act('backup_restore', { name: b.name }, 'Đã quay về bản sao lưu.') })

  const providers = [['pexels', 'Pexels'], ['unsplash', 'Unsplash'], ['pixabay', 'Pixabay']] as const
  let has = $state<Record<string, boolean>>({}), typed = $state<Record<string, string>>({})
  const look = async () => { for (const [p] of providers) has[p] = !!(await call('secret_has', { provider: p }).catch(() => false)) }
  $effect(() => { if (ui.row === 'secrets') void look() })
  async function keep(p: string) { if (await act('secret_set', { provider: p, key: typed[p]?.trim() ?? '' }, typed[p]?.trim() ? 'Đã cất khoá. Chỉ tài khoản Windows này mở được.' : 'Đã xoá khoá.')) { typed[p] = ''; await look() } }

  const everything = () => (ui.dialog = { title: 'Trả lại Windows như cũ?', body: ['Taskbar, hình nền và mọi cửa sổ trở về như trước khi có meomaybe. Cài đặt và các bộ của bạn vẫn được giữ, bật lại lúc nào cũng được.'], yes: 'Trả lại Windows', run: () => void act('restore', {}, 'Windows đã về như cũ.') })
  const wipe = () => (ui.dialog = { title: 'Đặt lại toàn bộ cảnh?', body: ['Hình nền, taskbar, widget, chibi, vệt chuột, kính app và màu về mặc định. Các bộ bạn đã lưu không mất.'], yes: 'Đặt lại', run: () => void act('reset', { section: 'all' }, 'Đã đặt lại toàn bộ cảnh.', true) })
  const bg = $derived(prefs.hud.background)
  let news = $state<{ now: string; latest: string; newer: boolean } | null>(null)
  async function check() { news = (await act<{ now: string; latest: string; newer: boolean }>('update_check')) ?? null }
</script>

{#snippet meter(name: string, k: 'cpu' | 'ram', value: number | null, more: string)}
  <div class="meter">
    <span>{name}</span><strong>{value === null ? 'Chưa có' : `${Math.round(value)}%`}</strong><span class="hint">{more}</span>
    <svg viewBox="0 0 100 31" preserveAspectRatio="none" role="img" aria-label="{name} trong một phút qua"><path d={line(k)} fill="none" stroke="var(--ink2)" stroke-width="1.5" vector-effect="non-scaling-stroke" /><path d="M0 30.5H100" stroke="var(--s4)" vector-effect="non-scaling-stroke" /></svg>
  </div>
{/snippet}

<Pane title="Máy và cài đặt" note={s?.uptime ? `Máy đã bật ${up(s.uptime)}` : 'Đang đợi số liệu của máy'}>
  {#snippet main()}
    <div class="meters">{@render meter('CPU', 'cpu', s?.cpu ?? null, s?.cpuTemp != null ? `${Math.round(s.cpuTemp)} °C` : 'cả máy')}{@render meter('RAM', 'ram', s?.ram ?? null, s?.ramUsed && s.ramTotal ? `${gb(s.ramUsed)} trên ${gb(s.ramTotal)} GB` : '')}</div>
  {/snippet}
  {#snippet rows()}
    <Row id="keys" title="Phím tắt" value={prefs.hotkey} keys={['/prefs/hotkey', '/prefs/editHotkey']}>
      <HotKey ptr="/prefs/hotkey" label="Ẩn hiện cửa sổ này" />
      <HotKey ptr="/prefs/editHotkey" label="Chỉnh widget trên màn hình" />
      <p class="hint">Trong cửa sổ này: Ctrl+K tìm mọi thứ, Ctrl+Z hoàn tác, Ctrl+Y làm lại, Alt+Trái quay lại, Ctrl+1 đến 6 đổi phần.</p>
    </Row>
    <Row id="start" title="Khởi động và khay" value={prefs.autostart ? 'Mở cùng Windows' : 'Tự mở bằng tay'} keys={['/prefs/autostart', '/prefs/closeToTray']}>
      <Switch ptr="/prefs/autostart" label="Mở cùng Windows" hint="Chạy lặng lẽ dưới khay, không bật cửa sổ này lên." />
      <Switch ptr="/prefs/closeToTray" label="Bấm đóng thì thu xuống khay" hint="Tắt đi thì bấm đóng là thoát hẳn và trả Windows về như cũ." />
    </Row>
    <Row id="face" title="Cửa sổ này" value={{ auto: 'Sáng tối theo hình nền', dark: 'Luôn tối', light: 'Luôn sáng' }[prefs.hud.tone] + (bg ? ', có ảnh nền' : '')} keys={['/prefs/hud']}>
      <Segment ptr="/prefs/hud/tone" label="Sáng tối" options={{ auto: 'Theo hình', dark: 'Tối', light: 'Sáng' }} />
      <div class="line"><button class="button" onclick={() => (ui.sheet = { kind: 'library', pick: { title: 'Ảnh nền cho cửa sổ này', done: i => set('/prefs/hud/background', i.id) } })}><Icon name="image" />{bg ? 'Đổi ảnh nền' : 'Chọn ảnh nền'}</button>{#if bg}<span class="hint fill cut">{item(bg)?.name ?? ''}</span><button class="link" onclick={() => set('/prefs/hud/background', '')}>Bỏ ảnh</button>{/if}</div>
      {#if bg}<Slider ptr="/prefs/hud/backgroundDim" label="Làm dịu ảnh" min={0.2} max={0.95} />{/if}
    </Row>
    <Row id="backup" title="Sao lưu" value={backups ? `${backups.length} bản tự lưu` : 'Tự lưu mỗi lần đổi'}>
      <div class="wrap"><button class="button" onclick={out}><Icon name="upload-simple" />Xuất cấu hình</button><button class="button" onclick={take}><Icon name="download-simple" />Nhập cấu hình</button></div>
      <ul class="tight backs">{#each backups ?? [] as b (b.name)}<li class="line"><span class="fill cut">{b.at ? new Date(b.at).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }) : b.name}</span><button class="link" onclick={() => back(b)}>Quay về bản này</button></li>{:else}<li class="hint">Chưa có bản nào. meomaybe tự cất một bản mỗi khi bạn đổi cài đặt.</li>{/each}</ul>
    </Row>
    <Row id="news" title="Bản mới và ghi công" value={news ? (news.newer ? `Có bản ${news.latest}` : 'Đang dùng bản mới nhất') : 'Hỏi GitHub khi bạn bấm'}>
      <div class="wrap"><button class="button" onclick={check}><Icon name="arrow-counter-clockwise" />Kiểm tra bản mới</button>{#if news?.newer}<button class="button main" onclick={() => act('tools_open', { id: 'release' })}><Icon name="download-simple" />Mở trang tải bản {news.latest}</button>{/if}</div>
      <p class="hint">Dock ứng dụng, bảng điều khiển loa và màn hình lấy từ Lumen của Nhat Ng, giấy phép MIT. Hình nền trên mạng là của tác giả từng ảnh, xem ở trang nguồn của ảnh.</p>
    </Row>
    <Row id="secrets" title="Khoá API tìm hình" value="Chỉ cần cho Pexels, Unsplash, Pixabay">
      {#each providers as [p, name] (p)}
        <form class="line" onsubmit={e => { e.preventDefault(); void keep(p) }}><span class="who">{name}</span><input class="field" type="password" autocomplete="off" bind:value={typed[p]} placeholder={has[p] ? 'Đã có khoá, dán để thay' : 'Dán khoá vào đây'} aria-label="Khoá {name}" /><button class="button" disabled={!typed[p]?.trim()}>Cất</button></form>
        {#if has[p]}<button class="link drop" onclick={() => { typed[p] = ''; void keep(p) }}>Xoá khoá {name}</button>{/if}
      {/each}
      <p class="hint">Khoá được Windows mã hoá và không bao giờ hiện lại, kể cả ở đây. Wallhaven không cần khoá.</p>
    </Row>
    <Row id="restore" title="Trả lại Windows như cũ" value="Một lần bấm">
      <p class="hint">Dùng khi bạn muốn nghỉ meomaybe, hoặc thấy taskbar có gì lạ.</p>
      <div class="wrap"><button class="button main" onclick={everything}>Trả lại Windows</button><button class="button" onclick={wipe}>Chỉ đặt lại cảnh</button><button class="button" onclick={() => act('quit')}>Thoát hẳn</button></div>
    </Row>
    <Row id="about" title="Giới thiệu" value="meomaybe 7">
      <p>meomaybe 7, làm riêng cho Windows 10 64-bit.</p>
      <p class="hint">Kiểu taskbar cộng đồng: windows-11-taskbar-styling-guide của Ramen Software và các tác giả. Hình trên mạng: Wallhaven và các nguồn bạn chọn. Biểu tượng: Phosphor. Chữ: Onest.</p>
    </Row>
  {/snippet}
</Pane>

<style>
  .meters { display: grid; grid-template-columns: 1fr 1fr; gap: 22px }
  .meter { display: grid; grid-template-columns: auto 1fr; column-gap: 8px; align-items: baseline }
  .meter strong { font-weight: 560; font-size: 15px; text-align: right; font-variant-numeric: tabular-nums } .meter .hint { grid-column: 1 / -1; font-variant-numeric: tabular-nums; min-height: 17px }
  svg { grid-column: 1 / -1; width: 100%; height: 34px; margin-top: 6px }
  .who { width: 62px; flex: none } .drop { justify-self: start; margin: -4px 0 0 70px }
  .backs { max-height: 190px; overflow-y: auto }
</style>
