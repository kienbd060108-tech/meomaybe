"""Photographs every section and state. python3 src/hud/test/shots.py [name filter] [WxH] [dark|light]
Needs the page on HUD_URL (default http://127.0.0.1:5711/hud.html) in front of mm-dev or dev/mock.mjs."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
URL = os.environ.get('HUD_URL', 'http://127.0.0.1:5711/hud.html')
OUT = pathlib.Path(__file__).resolve().parents[4] / 'shots/hud'
want = sys.argv[1] if len(sys.argv) > 1 else ''
sizes = [tuple(map(int, sys.argv[2].split('x')))] if len(sys.argv) > 2 else [(1240, 780), (1000, 640), (1600, 1000)]
tones = [sys.argv[3]] if len(sys.argv) > 3 else ['dark', 'light']

def sec(n): return lambda p: p.locator('nav button', has_text=n).click()
def row(n, r):
    def f(p): sec(n)(p); p.locator(f'[data-row={r}] .toggle').click(); p.wait_for_timeout(500)
    return f
def gear(r=None):
    def f(p):
        p.get_by_label('Máy và cài đặt').first.click(); p.wait_for_timeout(300)
        if r: p.locator(f'[data-row={r}] .toggle').click(); p.wait_for_timeout(500)
    return f
def more(n):
    def f(p): sec(n)(p); p.wait_for_timeout(300); p.locator('.strip .head .button').click(); p.wait_for_timeout(900)
    return f
def widget(r=None):
    def f(p):
        sec('Widget')(p); p.locator('.layers .name').first.click(); p.wait_for_timeout(300)
        if r: p.locator(f'[data-row={r}] .toggle').click(); p.wait_for_timeout(500)
    return f
def app(p): sec('Kính app')(p); p.wait_for_timeout(500); p.locator('.prints button[data-id]').first.click()
def risk(p): row('Kính app', 'guard')(p); p.locator('[data-row=guard] .switch').click(); p.wait_for_timeout(200)
def finder(q):
    def f(p): p.keyboard.press('Control+k'); p.wait_for_timeout(200); p.keyboard.type(q); p.wait_for_timeout(700)
    return f
def hover(p): sec('Bộ cảnh')(p); p.locator('.prints button[data-id]').nth(2).hover(); p.wait_for_timeout(700)
def toast(p): sec('Bộ cảnh')(p); p.locator('.prints button[data-id]').nth(1).click(); p.mouse.move(400, 200); p.wait_for_timeout(700)
def web(p): more('Hình nền')(p); p.get_by_role('radio', name='Trên mạng').click(); p.get_by_label('Tìm trong kho hình nền').fill('skyline'); p.wait_for_timeout(1500)

states = {
    '01-themes': sec('Bộ cảnh'), '02-themes-hover': hover, '03-themes-sheet': more('Bộ cảnh'), '04-toast': toast,
    '10-wall': sec('Hình nền'), '11-wall-tone': row('Hình nền', 'tone'), '12-wall-overlay': row('Hình nền', 'overlay'), '13-wall-play': row('Hình nền', 'play'), '14-wall-pause': row('Hình nền', 'pause'), '15-wall-palette': row('Hình nền', 'palette'), '16-library': more('Hình nền'), '17-online': web,
    '20-widgets': sec('Widget'), '21-kinds': lambda p: (sec('Widget')(p), p.get_by_role('button', name='Thêm widget').click(), p.wait_for_timeout(1500)), '22-widget': widget(), '23-widget-content': widget('spot'), '24-widget-font': widget('font'),
    '30-bar': sec('Taskbar'), '31-bar-shape': row('Taskbar', 'shape'), '32-bar-stuff': row('Taskbar', 'stuff'), '33-bar-rim': row('Taskbar', 'rim'), '34-bar-ornament': row('Taskbar', 'ornament'), '35-bar-hide': row('Taskbar', 'hide'), '36-bar-chibi': row('Taskbar', 'chibi'), '37-bar-trail': row('Taskbar', 'trail'), '38-bars': more('Taskbar'),
    '40-glass': sec('Kính app'), '41-glass-app': app, '42-glass-risk': risk,
    '50-wind': sec('Windhawk'), '51-wind-json': row('Windhawk', 'found'), '52-winds': more('Windhawk'),
    '60-gear': gear(), '61-gear-keys': gear('keys'), '62-gear-backup': gear('backup'), '63-gear-secrets': gear('secrets'),
    '70-finder': finder('vien'), '71-finder-none': finder('zzzz'),
}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for tone in tones:
        for w, h in sizes:
            pg = b.new_page(viewport={'width': w, 'height': h})
            pg.on('console', lambda m: m.type == 'error' and print('  console:', m.text[:300]))
            pg.on('pageerror', lambda e: print('  error:', str(e)[:300]))
            for name, go in states.items():
                if want and not any(name.startswith(x) or x in name for x in want.split(',')): continue
                pg.goto(URL); pg.wait_for_selector('.taskbar', timeout=20000)
                pg.evaluate("t => fetch('/call',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cmd:'patch',args:{ptr:'/prefs/hud/tone',value:t}})})", tone)
                pg.wait_for_timeout(500)
                try: go(pg); pg.wait_for_timeout(500)
                except Exception as e: print('FAILED', name, str(e)[:200])
                d = OUT / f'{tone}-{w}x{h}'; d.mkdir(parents=True, exist_ok=True)
                pg.screenshot(path=str(d / f'{name}.png'))
            pg.close()
    b.close()

def sheet(folder, names, to, cols=3, w=940):
    """One picture to review many."""
    from PIL import Image
    ims = [Image.open(OUT / folder / f'{n}.png').convert('RGB') for n in names if (OUT / folder / f'{n}.png').exists()]
    h = int(w * ims[0].height / ims[0].width)
    c = Image.new('RGB', (cols * (w + 8), -(-len(ims) // cols) * (h + 8)), '#f0f')
    for i, im in enumerate(ims): c.paste(im.resize((w, h), Image.LANCZOS), (i % cols * (w + 8), i // cols * (h + 8)))
    c.save(to)
if os.environ.get('SHEET'):
    names = [n for n in states if not want or any(n.startswith(x) or x in n for x in want.split(','))]
    for tone in tones:
        for w, h in sizes: sheet(f'{tone}-{w}x{h}', names, f"{os.environ['SHEET']}-{tone}-{w}.png")
