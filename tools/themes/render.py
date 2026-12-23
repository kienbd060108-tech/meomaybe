#!/usr/bin/env python3
"""Draws themes with the real Stage and the real taskbar painter, into sheets of 20, and checks them.
  render.py sizes                       natural size of every widget -> sizes.json (used by kit.py)
  render.py [--sheet NAME] FILTER...    ids containing FILTER, or a collection file name such as `anime`; `fusion` for the Windhawk set
Needs the bar painter once: CARGO_TARGET_DIR=/tmp/target-themes cargo build --release --manifest-path tools/themes/bars/Cargo.toml"""
import json, os, pathlib, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent; OUT = pathlib.Path('/tmp/ts/out'); SHEETS = ROOT/'shots/themes'
PORT = os.environ.get('PORT', '5207'); URL = f'http://127.0.0.1:{PORT}/@fs{HERE}/page/index.html'
BARS = pathlib.Path('/tmp/target-themes/release/bars')
if not BARS.exists(): BARS = pathlib.Path('/tmp/target-themes/release/mm-theme-bars')
os.makedirs('/tmp/ts/still', exist_ok=True)
NOW = '2026-12-23T20:41:08+07:00'

class Stage:
    def __enter__(s):
        s.srv = subprocess.Popen(['node_modules/.bin/vite', '--config', str(HERE/'page/vite.config.mjs')], cwd=ROOT/'ui', env={**os.environ, 'PORT': PORT, 'MM_NOW': NOW}, stdout=open('/tmp/ts/vite.log', 'w'), stderr=subprocess.STDOUT)
        for _ in range(80):
            try: urllib.request.urlopen(URL, timeout=2); break
            except Exception: time.sleep(.5)
        s.pw = sync_playwright().start()
        s.br = s.pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        s.page = s.br.new_page(viewport={'width': 1920, 'height': 1080}); s.errors = []
        s.page.on('pageerror', lambda e: s.errors.append(str(e)))
        s.page.clock.install(time=NOW)
        s.page.goto(URL)
        for _ in range(120):   # the page's own clock is frozen, so wait from out here
            if s.page.evaluate('!!window.show'): break
            s.page.wait_for_timeout(500)
        s.page.clock.run_for(500)
        return s
    def __exit__(s, *a):
        s.br.close(); s.pw.stop(); s.srv.terminate(); s.srv.wait()
    def show(s, look, again=True):
        s.page.evaluate('l => show(l)', look)
        n = len([w for w in look['widgets']['layers'] if not w.get('hidden')])
        for i in range(40):
            s.page.clock.run_for(250); s.page.wait_for_timeout(60)
            if s.page.evaluate("n => shown() && [...document.querySelectorAll('[data-face]')].filter(e => e.offsetWidth > 0).length >= n && [...document.images].every(i => i.complete)", n): break
        else:
            if again:   # another session saved a source file and Vite reloaded the page under us
                s.page.goto(URL)
                while not s.page.evaluate('!!window.show'): s.page.wait_for_timeout(300)
                return s.show(look, False)
            print('  !! not everything was drawn')
        s.page.evaluate('document.fonts.ready'); s.page.clock.run_for(5000 if any(w['face'] == 'flap' for w in look['widgets']['layers']) else 1200); s.page.wait_for_timeout(420)   # CSS fades run on real time

BOX = '''() => [...document.querySelectorAll('[data-widget]')].map(e => { const b = e.querySelector('.turn').getBoundingClientRect(), v = e.querySelector('.veil'), c = getComputedStyle(e), i = [1e9, 1e9, -1e9, -1e9]
  for (const x of e.querySelectorAll('[data-face] *')) { const r = x.getBoundingClientRect(), s = getComputedStyle(x); if (r.width < 1 || r.height < 1 || s.visibility === 'hidden' || x.closest('[data-roll]')) continue; if (!(x instanceof SVGElement && !(x instanceof SVGSVGElement)) && ![...x.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && x.tagName !== 'IMG') continue; i[0] = Math.min(i[0], r.left); i[1] = Math.min(i[1], r.top); i[2] = Math.max(i[2], r.right); i[3] = Math.max(i[3], r.bottom) }
  return { id: e.dataset.widget, box: [b.left, b.top, b.right, b.bottom], inner: i[0] < 1e9 ? i : null, veil: v ? +getComputedStyle(v).opacity : 0, ink: c.getPropertyValue('--ink').trim() } })'''

lin = lambda v: v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
def lum(rgb): return .2126*lin(rgb[0]/255)+.7152*lin(rgb[1]/255)+.0722*lin(rgb[2]/255)
def hexlum(h): return lum([int(h[i:i+2], 16) for i in (1, 3, 5)])
def ratio(a, b): return (max(a, b)+.05)/(min(a, b)+.05)

def check(t, boxes, bare):
    """Out of the stage, on the taskbar, on another widget, too little contrast on what is really behind it."""
    L, bad = t['look'], []; tb, W = L['taskbar'], {w['id']: w for w in L['widgets']['layers']}
    allow = {frozenset(p) for p in t.get('_over', [])}
    lo = [30, 30, 1890, 1050]
    if tb['enabled']:
        d = tb['height'] + (0 if tb['shape'] in ('full', 'attached-top') else tb['gap']) + 8
        i = {'left': 0, 'top': 1, 'right': 2, 'bottom': 3}[tb['edge']]; lo[i] = d if i < 2 else (1920, 1080)[i-2]-d
    for b in boxes:
        x = b['inner'] or b['box']; bled = W[b['id']]['props'].get('_bleed')
        over = max(lo[0]-x[0], lo[1]-x[1], x[2]-lo[2], x[3]-lo[3])
        if over > 2 and b['id'] not in t.get('_bleed', []): bad.append(f"{b['id']} ra ngoài {over:.0f} [{' '.join(f'{v:.0f}' for v in x)}]")
        c = [max(0, min(v, m)) for v, m in zip(x, (1919, 1079, 1919, 1079))]
        if c[2]-c[0] > 4 and c[3]-c[1] > 4:
            r = bare.crop([int(v) for v in c]).resize((12, 6), Image.BOX); g = sorted(ratio(lum(p), hexlum(b['ink'])) for p in (r.getpixel((x, y)) for x in range(12) for y in range(6)))
            if g[len(g)//4] < 3: bad.append(f"{b['id']} tương phản {g[len(g)//4]:.1f}")
        if b['veil'] > .42 and W[b['id']]['plate'] == 'none': bad.append(f"{b['id']} màn {b['veil']:.2f}")
    for i, a in enumerate(boxes):
        for b in boxes[i+1:]:
            if frozenset((a['id'], b['id'])) in allow: continue
            p, q = a['inner'] or a['box'], b['inner'] or b['box']
            w, h = min(p[2], q[2])-max(p[0], q[0]), min(p[3], q[3])-max(p[1], q[1])
            if w > 6 and h > 6: bad.append(f"{a['id']} đè {b['id']} {w:.0f}x{h:.0f}")
    for w in W.values():
        if w['kind'] not in ('clock', 'lyrics', 'text') and w['scale']*w['textScale'] < .68: bad.append(f"{w['id']} chữ nhỏ {w['scale']*w['textScale']:.2f}")
    P = L['palette']
    for k in ("ink", "muted", "accent", "accent2"):
        if ratio(hexlum(P[k]), hexlum(P['ground'])) < (4.5 if k == 'ink' else 3): bad.append(f'bảng màu {k}')
    return bad

def sheet(items, name, cols=4, w=480, h=270):
    F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13); SHEETS.mkdir(parents=True, exist_ok=True)
    for n in range(0, len(items), 20):
        part = items[n:n+20]; S = Image.new('RGB', (cols*w, -(-len(part)//cols)*(h+18)), '#000'); d = ImageDraw.Draw(S)
        for i, (lab, p) in enumerate(part):
            x, y = i % cols*w, i//cols*(h+18); S.paste(Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS), (x, y+18)); d.text((x+4, y+1), lab, font=F, fill='#ffe45c')
        out = SHEETS/f"{name}{'' if len(items) <= 20 else f'-{n//20+1}'}.jpg"; S.save(out, quality=88); print(out)

def render(themes, name):
    OUT.mkdir(parents=True, exist_ok=True); jobs = []; total = 0
    with Stage() as st:
        for t in themes:
            st.show(t['look']); raw = OUT/f"{t['id']}.raw.png"
            st.page.screenshot(path=raw); boxes = st.page.evaluate(BOX)
            st.page.add_style_tag(content='[data-face]{opacity:0!important}').evaluate('e => e.id = "bare"')
            st.page.screenshot(path='/tmp/ts/bare.jpg', type='jpeg', quality=70); st.page.evaluate('document.getElementById("bare").remove()')
            bad = check(t, boxes, Image.open('/tmp/ts/bare.jpg').convert('RGB')); total += len(bad)
            if bad: print(t['id'], '|', '; '.join(bad), flush=True)
            jobs.append({'shot': str(raw), 'out': str(OUT/f"{t['id']}.png"), 'look': t['look']})
        for e in set(st.errors): print('page error:', e)
    pathlib.Path('/tmp/ts/jobs.json').write_text(json.dumps(jobs)); subprocess.run([BARS, '/tmp/ts/jobs.json'], check=True)
    for j in jobs: os.remove(j['shot'])
    if name: sheet([(f"{t['id']}  {t['name']}", OUT/f"{t['id']}.png") for t in themes], name)
    print(f'{len(themes)} themes, {total} findings')

def sizes():
    kinds = json.loads(json.dumps({})); out = json.loads((HERE/'sizes.json').read_text()) if (HERE/'sizes.json').exists() else {}
    from kit import DEFAULTS, blank
    with Stage() as st:
        for fam, ks in st.page.evaluate('cuts').items():
            if len(sys.argv) > 2 and fam not in sys.argv[2:]: continue
            for o in ('horizontal', 'vertical'):
                ls = [{**blank(k, fam, c), 'id': f'{k}{c}', 'orient': o, 'x': 0, 'y': 0} for k, n in ks.items() for c in range(n)]
                st.show({'wallpaper': {'item': 'img:style-minimal-abstract-01', 'fit': 'fill', 'filter': dict(blur=0, brightness=1, contrast=1, saturation=1, vignette=0, tint='#000000', tintAmount=0), 'weather': '', 'weatherAmount': 0, 'parallax': 0, 'params': {}, 'perMonitor': {}}, 'palette': dict(mode='fixed', dark=True, ground='#101010', ink='#ffffff', muted='#cccccc', accent='#ff4444', accent2='#44ddff'), 'widgets': {'enabled': True, 'textScale': 1, 'layers': ls}})
                for b in st.page.evaluate(BOX): out[f"{fam}/{b['id']}{'v' if o == 'vertical' else ''}"] = [round(b['box'][2]-b['box'][0]), round(b['box'][3]-b['box'][1])]
    (HERE/'sizes.json').write_text('{\n'+',\n'.join(f'{json.dumps(k)}:{json.dumps(v)}' for k, v in sorted(out.items()))+'\n}\n'); print(len(out))

if __name__ == '__main__':
    sys.path.insert(0, str(HERE)); a = sys.argv[1:]
    if a[:1] == ['sizes']: sizes(); sys.exit()
    name = ''
    if '--sheet' in a: i = a.index('--sheet'); name = a[i+1]; del a[i:i+2]
    import build
    every = build.themes(); pick = [t for t in every if not a or any(f == t['_file'] or f in t['id'].split(' ') or (f.startswith('~') and f[1:] in t['id']) for f in a)]
    render(pick, name or (a[0] if len(a) == 1 else ''))
