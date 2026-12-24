"""End to end against the real core. python3 src/hud/test/test_hud.py
HUD_URL as in shots.py. Fails on console errors, clipped labels and controls under 24 px."""
import json, os, sys, time, urllib.request
from playwright.sync_api import sync_playwright, expect
URL = os.environ.get('HUD_URL', 'http://127.0.0.1:5711/hud.html')
BASE = URL.rsplit('/', 1)[0]
SECTIONS = ['Bộ cảnh', 'Hình nền', 'Widget', 'Taskbar', 'Window', 'Kính app', 'Windhawk']
# Refusals the dev server is meant to give: tests that cause one say so.
errors, allow = [], [False]

def core(cmd, **args):
    req = urllib.request.Request(BASE + '/call', json.dumps({'cmd': cmd, 'args': args}).encode(), {'content-type': 'application/json'})
    return json.load(urllib.request.urlopen(req))

AUDIT = """() => {
  const bad = [], seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('[inert], .frame, .sr') }
  for (const e of document.querySelectorAll('button, select, input, textarea, label.button')) {
    if (!seen(e) || e.closest('.sr')) continue
    const r = e.getBoundingClientRect(), host = e.closest('label') ?? e
    const h = Math.max(r.height, host.getBoundingClientRect().height), w = Math.max(r.width, host.getBoundingClientRect().width)
    if (h < 23.5 || w < 23.5) bad.push(`nhỏ ${Math.round(w)}x${Math.round(h)}: ${e.getAttribute('aria-label') || e.textContent.trim().slice(0, 40)}`)
  }
  for (const e of document.querySelectorAll('.hud *')) {
    if (!seen(e) || e.closest('.prints, #hits, select, textarea, input, .fonts, svg')) continue
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && e.clientWidth) bad.push('cắt chữ: ' + e.textContent.trim().slice(0, 50))
    const p = e.closest('aside .sheet, header, .strip, .left'), r = e.getBoundingClientRect(), b = p?.getBoundingClientRect()
    if (b && (r.right > b.right + 1 || r.left < b.left - 1)) bad.push('tràn mép: ' + e.textContent.trim().slice(0, 50))
    if (parseFloat(getComputedStyle(e).fontSize) < 11.5) bad.push('chữ nhỏ: ' + e.textContent.trim().slice(0, 40))
  }
  return [...new Set(bad)]
}"""

def main():
    failed = 0
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        def fresh(w=1240, h=780, **kw):
            pg = b.new_page(viewport={'width': w, 'height': h}, **kw)
            # Small pictures of online wallpapers come from the network, which a test does not have.
            pg.route('**/cache/online/thumbs/**', lambda r: r.fulfill(body=b'<svg xmlns="http://www.w3.org/2000/svg" width="9" height="5"/>', content_type='image/svg+xml'))
            pg.on('console', lambda m: m.type == 'error' and not allow[0] and errors.append(m.text))
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.goto(URL); pg.wait_for_selector('.taskbar'); return pg
        def sec(pg, n): pg.locator('nav button', has_text=n).click(); pg.wait_for_timeout(250)
        def audit(pg, where): bad = pg.evaluate(AUDIT); assert not bad, f'{where}: {bad}'
        def rows(pg):
            for r in [x.get_attribute('data-row') for x in pg.locator('[data-row]').all()]:
                pg.locator(f'[data-row="{r}"] .toggle').click(); pg.wait_for_timeout(330)
                assert pg.locator('.row.open').count() == 1, f'{r}: chỉ một mục được mở'
                yield r

        def every_section():
            for size in ((1240, 780), (1000, 640), (1600, 1000)):
                pg = fresh(*size)
                for n in SECTIONS + [None]:
                    if n: sec(pg, n)
                    else: pg.locator('.gear').click(); pg.wait_for_timeout(250)
                    audit(pg, f'{size} {n}')
                    for r in rows(pg):
                        audit(pg, f'{size} {n}/{r}')
                        # The core has no `monitors` command yet; the row says so in words.
                        if r == 'screens': pg.wait_for_timeout(200); errors[:] = [e for e in errors if '400' not in e]
                sec(pg, 'Widget'); pg.locator('.layers .name').first.click(); pg.wait_for_timeout(250)
                for r in rows(pg): audit(pg, f'{size} widget/{r}')
                pg.close()

        def change_and_undo():
            pg = fresh(); sec(pg, 'Taskbar')
            box = pg.get_by_label('Chiều cao, nhập số'); before = core('state')['look']['taskbar']['height']
            box.fill('61'); box.press('Enter'); pg.wait_for_timeout(400)
            assert core('state')['look']['taskbar']['height'] == 61
            pg.locator('h1').click(); pg.keyboard.press('Control+z'); pg.wait_for_timeout(400)
            assert core('state')['look']['taskbar']['height'] == before; expect(box).to_have_value(str(round(before)))
            pg.keyboard.press('Control+y'); pg.wait_for_timeout(400); expect(box).to_have_value('61')
            pg.get_by_label('Chiều cao', exact=True).dblclick(); pg.wait_for_timeout(500); expect(box).to_have_value('44')
            pg.close()

        def slider_is_instant():
            pg = fresh(); sec(pg, 'Taskbar')
            s = pg.get_by_label('Chiều cao', exact=True); s.focus()
            lag = pg.evaluate("""async el => { const out = []; for (let i = 0; i < 20; i++) { const t = performance.now(); el.value = 34 + i; el.dispatchEvent(new Event('input', { bubbles: true })); await Promise.resolve(); await new Promise(requestAnimationFrame); out.push(performance.now() - t) } return out.sort((a, b) => a - b)[10] }""", s.element_handle())
            print(f'    thanh trượt tới sân khấu: {lag:.0f} ms (giữa)'); assert lag < 60
            pg.close()

        def theme_moves_every_control():
            pg = fresh(); themes = core('themes'); assert themes, 'chưa có bộ cảnh'
            now = core('state')['theme']; t = next(t for t in themes[:4] if t['id'] != now)
            sec(pg, 'Bộ cảnh'); pg.locator(f'.strip [data-id="{t["id"]}"]').click(); pg.wait_for_timeout(700)
            look = core('state')['look']; assert core('state')['theme'] == t['id']
            sec(pg, 'Taskbar'); expect(pg.get_by_label('Chiều cao, nhập số')).to_have_value(str(round(look['taskbar']['height'])))
            sec(pg, 'Widget'); expect(pg.locator('.layers [data-k]')).to_have_count(len(look['widgets']['layers']))
            sec(pg, 'Kính app'); expect(pg.get_by_label('Khi đang dùng, nhập số')).to_have_value(str(round(look['glass']['focus'] * 100)))
            sec(pg, 'Bộ cảnh'); pg.keyboard.press('Control+z'); pg.wait_for_timeout(500); assert core('state')['theme'] == now
            pg.close()

        def hover_does_not_apply():
            pg = fresh(); sec(pg, 'Bộ cảnh'); rev = core('state')['rev']
            pg.locator('.strip [data-id]').nth(2).hover(); expect(pg.locator('.caption')).to_contain_text('xem thử')
            assert core('state')['rev'] == rev; pg.mouse.move(400, 200); expect(pg.locator('.caption')).not_to_contain_text('xem thử'); pg.close()

        def finder():
            pg = fresh()
            for q, title in (('kieng app', None), ('hoa tiet', 'Hoạ tiết hai đầu'), ('phím tắt', 'Phím tắt'), ('dung hinh', 'Khi nào đứng hình')):
                pg.keyboard.press('Control+k'); pg.keyboard.type(q); pg.wait_for_timeout(300)
                if title is None: pg.keyboard.press('Escape'); continue
                pg.keyboard.press('Enter'); pg.wait_for_timeout(400); expect(pg.locator('.row.open .title')).to_have_text(title)
            here = pg.locator('.row.open').get_attribute('data-row'); pg.keyboard.press('Alt+ArrowLeft'); pg.wait_for_timeout(300)
            assert pg.locator('.row.open').get_attribute('data-row') != here; pg.close()

        def library():
            pg = fresh(); sec(pg, 'Hình nền'); pg.get_by_role('button', name='Mở kho hình').click(); pg.wait_for_timeout(900)
            assert pg.locator('.sheet .print').count() < 60, 'kho phải ảo hoá'
            cdp = pg.context.new_cdp_session(pg); cdp.send('Performance.enable')
            spent = lambda: sum(m['value'] for m in cdp.send('Performance.getMetrics')['metrics'] if m['name'] in ('ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'))
            # Our own work per step, not the software rasteriser of a headless browser.
            t = spent(); pg.evaluate("async () => { const el = document.querySelector('.sheet .prints'); for (let i = 0; i < 50; i++) { el.scrollTop = i * 260; await new Promise(requestAnimationFrame) } }")
            ms = (spent() - t) / 50 * 1000; print(f'    cuộn kho: {ms:.1f} ms mỗi bước'); assert ms < 40
            pg.get_by_label('Tìm trong kho hình nền').fill('xe va dua dem'); pg.wait_for_timeout(600); assert pg.locator('.sheet .print').count() > 0
            pg.get_by_label('Tìm trong kho hình nền').fill('zzzz'); pg.wait_for_timeout(600); expect(pg.locator('.empty')).to_contain_text('Không có gì khớp'); audit(pg, 'kho'); pg.close()

        def widgets():
            pg = fresh(); sec(pg, 'Widget'); n = len(core('state')['look']['widgets']['layers'])
            pg.get_by_role('button', name='Thêm widget').click(); pg.wait_for_timeout(500); pg.get_by_label('Tìm trong thêm widget').fill('viec can'); pg.locator('[data-id=todo]').click(); pg.wait_for_timeout(700)
            ls = core('state')['look']['widgets']['layers']; assert len(ls) == n + 1 and ls[-1]['kind'] == 'todo'
            pg.get_by_label('Thêm việc').fill('Ôn thi'); pg.get_by_label('Thêm việc').press('Enter'); pg.wait_for_timeout(400)
            assert core('state')['look']['widgets']['layers'][-1]['props']['items'][-1]['text'] == 'Ôn thi'
            sec(pg, 'Widget'); g = pg.locator('.grip'); a, z = g.first.bounding_box(), g.nth(1).bounding_box()
            pg.mouse.move(a['x'] + 8, a['y'] + 8); pg.mouse.down(); pg.mouse.move(z['x'] + 8, z['y'] + 12, steps=5); pg.mouse.up(); pg.wait_for_timeout(400)
            assert core('state')['look']['widgets']['layers'][-2]['kind'] == 'todo', 'kéo đổi thứ tự'
            pg.get_by_label('Xoá Việc cần làm').click(); pg.wait_for_timeout(400); assert len(core('state')['look']['widgets']['layers']) == n; pg.close()

        def save_rename_delete():
            pg = fresh(); sec(pg, 'Bộ cảnh'); pg.locator('[data-row=save] .toggle').click(); pg.get_by_label('Tên bộ cảnh').fill('Phòng học'); pg.get_by_role('button', name='Lưu', exact=True).click(); pg.wait_for_timeout(500)
            pg.locator('[data-row=mine] .toggle').click(); pg.wait_for_timeout(300); pg.get_by_label('Đổi tên Phòng học').click(); pg.get_by_label('Tên mới').fill('Phòng tối'); pg.keyboard.press('Enter'); pg.wait_for_timeout(700)
            names = [t['name'] for t in core('themes') if not t['builtIn']]; assert 'Phòng tối' in names and 'Phòng học' not in names, names
            pg.get_by_label('Xoá Phòng tối').click(); pg.get_by_role('button', name='Xoá bộ này').click(); pg.wait_for_timeout(500)
            assert not [t for t in core('themes') if not t['builtIn'] and t['name'] == 'Phòng tối']; pg.close()

        def limits_are_said():
            pg = b.new_page(); said = 'Thanh ôm vừa icon chỉ nằm được ở giữa.'
            pg.route('**/events', lambda r: r.fulfill(content_type='text/event-stream', body='data: ' + json.dumps({'event': 'limits', 'payload': [said]}) + '\n\n'))
            pg.goto(URL); pg.wait_for_selector('.taskbar'); sec(pg, 'Taskbar'); expect(pg.locator('aside [role=status]')).to_contain_text(said); pg.close()

        def refusals_speak():
            allow[0] = True; pg = fresh(); sec(pg, 'Kính app'); pg.get_by_role('button', name='Chỉ vào một cửa sổ').click()
            expect(pg.locator('.toast.bad')).to_contain_text('Windows'); pg.close(); allow[0] = False

        def risk_needs_a_tick():
            pg = fresh(); sec(pg, 'Kính app'); pg.locator('[data-row=guard] .toggle').click(); pg.wait_for_timeout(300); pg.locator('[data-row=guard] .switch').click()
            yes = pg.get_by_role('button', name='Vẫn cho phép'); expect(yes).to_be_disabled(); pg.keyboard.press('Escape'); assert not core('state')['prefs']['glass']['allowProtected']; pg.close()

        def keyboard_and_calm():
            pg = fresh(reduced_motion='reduce'); sec(pg, 'Taskbar'); pg.locator('.strip [data-i]').first.focus(); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(150)
            assert pg.evaluate("document.activeElement.dataset.i") == '1'; assert pg.evaluate("getComputedStyle(document.activeElement).outlineStyle") == 'solid'
            pg.keyboard.press('Control+2'); pg.wait_for_timeout(200); expect(pg.locator('nav [aria-current]')).to_have_text('Hình nền'); pg.close()

        core('theme_apply', id=core('themes')[0]['id'])
        only = sys.argv[1] if len(sys.argv) > 1 else ''
        for t in (every_section, change_and_undo, slider_is_instant, theme_moves_every_control, hover_does_not_apply, finder, library, widgets, save_rename_delete, limits_are_said, refusals_speak, risk_needs_a_tick, keyboard_and_calm):
            if only not in t.__name__: continue
            errors.clear()
            try: t(); assert not errors, f'lỗi console: {errors[:3]}'; print('ok  ', t.__name__)
            except Exception as e: failed += 1; allow[0] = False; print('HỎNG', t.__name__, str(e)[:900])
        b.close()
    sys.exit(failed > 0)
main()
