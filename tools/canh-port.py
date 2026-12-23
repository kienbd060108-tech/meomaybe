#!/usr/bin/env python3
"""Turns the scene prototype (design/mau50: plain scripts that share globals) into the modules the app loads.
Usage: tools/canh-port.py [prototype folder]. Rerun after changing a scene, a place or a stroke kit."""
import re, sys, shutil, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
P = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else R / 'design/mau50')
O = R / 'ui/src/canh'
rd = lambda n: (P / n).read_text('utf8')
HEAD = '// @ts-nocheck\n// Made by tools/canh-port.py. Change design/mau50 instead.\n'

eng = rd('engine.js')
eng = eng[eng.index('const fill='):eng.index('// ---- taskbar')]
eng = eng[:eng.index('function layer(')]
eng = eng.replace("s:String(t.s).padStart(2,'0')})[k]??'')", "s:String(t.s).padStart(2,'0'),...t.live})[k]??'').replace(/^[\\s,·]+(?=\\S)|[\\s,·]+$/g,'')")
sc = rd('scenes.js') + '\n'
sc = sc[:sc.index('SC.forEach((s,i)=>Object.assign')]
sc = sc.replace('mây thấp, 15°', '{tr}, {nd}').replace('gió nhẹ, 15°', '{tr}, {nd}').replace('tuyết khô', '{tr}').replace('trời nhiều mây', '{tr}')
sc = re.sub(r'(15°[ ,·]*|15°<br>)(nhiều mây|mây)', lambda m: m[1] + '{tr}', sc).replace('15°', '{nd}')
def swap(a, b):
    global sc
    assert a in sc, a
    sc = sc.replace(a, b)
swap("S(()=>[[463,433,60,.62],[563,443,47,.41],[1038,438,47,.86],[1138,428,60,.28]]", "S(t=>[[463,433,60,t.cpu],[563,443,47,t.ram],[1038,438,47,t.pin],[1138,428,60,0]]")
swap("'CPU 62%'", "'{cpu}'"); swap("'RAM 41%'", "'{ram}'"); swap("'Pin 86%'", "'{pin}'"); swap("'Mạng 28'", "'{mang}'")
swap("'gió 9'", "'{gio}'"); swap("'pin 86'", "'{pin}'"); swap("'CPU 12'", "'{cpu}'"); swap("'RAM 41'", "'{ram}'")
two = rd('scenes2.js')
two, meta = two.split('/*TB2*/')
pl = rd('places.js'); pl = pl[:pl.index('function mountWidget')]
pl = re.sub(r'// chế độ:.*', '', pl)
body = '\n'.join([eng, sc, rd('style.js'), pl, two])
O.mkdir(exist_ok=True)
(O / 'scenes.js').write_text(HEAD + body + '\nexport{SC,ST,PL,fill,quad,node,paint};\n', 'utf8')
for x in 'ABCDE':
    (O / f'net-{x}.js').write_text(HEAD + "import{KIT}from'./kit.js';\n" + rd(f'net-{x}.js'), 'utf8')
D = R / 'data/canh'; (D / 'fg').mkdir(parents=True, exist_ok=True)
for f in (P / 'fg').glob('*.webp'): shutil.copy(f, D / 'fg')
for f in ('tex-mask.png',): shutil.copy(P / f, D)
F = O / 'font'; F.mkdir(exist_ok=True)
for f in (P / 'font').glob('*.woff2'): shutil.copy(f, F)
# Their own names, so they never meet the variable fonts the other families load.
(O / 'fonts.css').write_text(rd('fonts.css').replace('url(font/', 'url(./font/'), 'utf8')
print({f.name: f.stat().st_size // 1024 for f in O.glob('*.js')})

# ---------------------------------------------------------------- themes, catalogue entries and what the HUD lists
import json, http.server, threading, functools, colorsys
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(P)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport=dict(width=1600, height=900))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/dev.html?t=2026-12-24T20:48:18')
    scenes = pg.evaluate("""async()=>{
      await Promise.all([...document.fonts].map(f=>f.load().catch(()=>{})));
      const out=[];
      for(const s of SC){view(st,s,'clock');const S=PL[s.n],o=st.getBoundingClientRect(),k=1600/o.width;let b=[1e9,1e9,-1e9,-1e9];
        st.querySelectorAll('.back>.e,.front>.e').forEach(e=>{let r;const g=e.firstElementChild;
          if(g?.tagName==='svg'){const q=g.getBBox();r=q.width?{left:q.x,top:q.y,right:q.x+q.width,bottom:q.y+q.height}:null}
          else{const q=e.getBoundingClientRect();r={left:(q.left-o.left)*k,top:(q.top-o.top)*k,right:(q.right-o.left)*k,bottom:(q.bottom-o.top)*k}}
          if(r)b=[Math.min(b[0],r.left),Math.min(b[1],r.top),Math.max(b[2],r.right),Math.max(b[3],r.bottom)]});
        const c=[Math.max(0,b[0]),Math.max(0,b[1]),Math.min(1600,b[2]),Math.min(900,b[3])].map(Math.round);
        const at=p=>p.q?[Math.min(...p.q.map(q=>q[0])),Math.min(...p.q.map(q=>q[1]))]:p.b.slice(0,2);
        out.push({n:s.n,id:s.id,ten:s.ten,y:s.y,fg:!!s.fg,cu:s.cu,tb:s.tb,clock:[c[0],c[1],c[2]-c[0],c[3]-c[1]],st:ST.find(x=>x.n===s.n),s:S.s.map(p=>({n:p.n,at:at(p),f:p.z==='f'}))})}
      return out}""")
    b.close()
lum = lambda h: sum(c * int(h[i:i+2], 16) for c, i in ((.2126, 1), (.7152, 3), (.0722, 5))) / 255
def mix(a, b, t): return '#' + ''.join(f'{round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t):02x}' for i in (1, 3, 5))
GROUP = {'anime': 'Anime', 'cars-jdm': 'JDM', 'cyberpunk': 'Cyberpunk', 'dark': 'Dark Fantasy', 'fantasy': 'Dark Fantasy', 'gothic': 'Dark Fantasy', 'japanese-lofi': 'Nhật Bản', 'minimal-abstract': 'Tối giản', 'nature-landscape': 'Thiên nhiên', 'space-cosmic': 'Vũ trụ'}
CAST = {51: 'tanjiro-water nezuko-bamboo', 52: 'tanjiro-water', 53: 'nezuko-bamboo', 54: 'tanjiro-water', 55: 'thunder-god', 56: 'nezuko-bamboo', 57: 'makima-suit', 58: 'makima-suit pochita-pup', 59: 'power-fiend', 60: 'denji-saw pochita-pup',
        61: 'sukuna-curse', 62: 'sukuna-curse', 63: 'gojo-six-eyes', 64: 'sukuna-curse', 65: 'gojo-six-eyes', 66: 'gojo-six-eyes', 67: 'frieren-mage', 68: 'frieren-mage', 70: 'luffy-strawhat zoro-swords', 71: 'zoro-swords', 72: 'ichigo-reaper', 73: 'sasuke-flame', 74: 'shadow-monarch', 75: 'shadow-monarch'}
SHAPE = {'triple': 'triple-pill'}
# What a fresh widget of each kind starts with, the same as adding one by hand.
FIRST = {'habit': {'name': 'Đọc sách', 'days': []}, 'pomodoro': {'work': 25, 'rest': 5}, 'text': {'text': 'Tiệm nắng'}, 'status': {'text': 'Đang học bài'}, 'todo': {'items': []}, 'note': {'text': ''},
         'quote': {'text': 'Đi chậm cũng được, miễn là đừng dừng lại.', 'by': 'Khổng Tử'}, 'countdown': {'name': 'Tết Nguyên đán', 'target': '2027-02-06'},
         'worldclock': {'zones': [{'city': 'Tokyo', 'tz': 'Asia/Tokyo'}, {'city': 'Paris', 'tz': 'Europe/Paris'}, {'city': 'New York', 'tz': 'America/New_York'}]}}
K = 1.2 # 1600 wide drawings on the app's 1920 stage
themes, meta = [], []
for s in scenes:
    n = int(s['n']); web = s['id'].startswith('anime-') and n > 50
    item = f"web:wh-online-{s['id'][6:]}" if web else f"img:style-{s['id']}"
    t, m, c = s['tb'], s['tb']['material'], s['st']
    # The bar carries the scene's ground; its ink reads on it.
    ground, ink = m['color'], t['ink']
    dark = lum(ink) > lum(ground)
    layer = lambda i, kind, x, y, props: {'id': i, 'kind': kind, 'face': f"canh-{s['n']}", 'anchor': 'top-left', 'x': round(x * K, 1), 'y': round(y * K, 1), 'scale': K, 'props': {'pin': True, **props}}
    # A picture frame and a shop sign need something of the person's own; until then they show the date and a small name.
    for p in s['s']: p['n'] = 'date' if p['n'] == 'image' else p['n']
    layers = [layer('clock', 'clock', *s['clock'][:2], {})] + [layer(f"{p['n']}{i}", p['n'], *p['at'], {'slot': i, **({'front': True} if p['f'] else {}), **FIRST.get(p['n'], {})}) for i, p in enumerate(s['s'])]
    kind = {'gradient': 'tint'}.get(m['kind'], m['kind'])
    themes.append({'id': f"canh-{s['n']}", 'name': s['ten'], 'collection': s['y'] if web else GROUP[s['id'].rsplit('-', 1)[0]], 'author': 'meomaybe', 'note': f"Widget và taskbar vẽ riêng cho cảnh này, từ {s['y']}." if web else s['y'] + '.', 'look': {
        'wallpaper': {'item': item, 'fit': 'fill'},
        'taskbar': {'shape': SHAPE.get(t['shape'], t['shape']), 'height': 44, 'radius': t['radius'], 'gap': 8, 'hug': t['shape'] not in ('full', 'rounded', 'triple'), 'smallIcons': t['icon'] <= 16,
                    'material': {'kind': kind, 'color': m['color'], 'color2': m['color2'], 'opacity': m['opacity']},
                    'rim': {'style': t['rim']['style'], 'color': t['rim'].get('color', '#ffffff'), 'color2': t['rim'].get('color', '#ffffff'), 'width': 1, 'opacity': t['rim'].get('opacity', 0), 'glow': .5 if t['rim']['style'] == 'glow' else 0},
                    'indicator': t['indicator'], 'hide': {'search': True, 'taskView': True, 'weather': True, 'showDesktop': True}},
        'widgets': {'layers': layers},
        'chibi': {'enabled': n in CAST, 'cast': CAST.get(n, '').split(), 'size': 64, 'speed': 1},
        'palette': {'mode': 'fixed', 'dark': dark, 'ground': ground, 'ink': ink, 'muted': mix(ink, ground, .25), 'accent': t['indicator']['color'], 'accent2': c['acc']}}})
    # Paper for the HUD's prints: something the scene's ink reads on.
    paper = mix(c['ink'], '#000000', .86) if lum(c['ink']) > .45 else mix(c['ink'], '#ffffff', .86)
    meta.append({'n': s['n'], 'ten': s['ten'], 'y': s['y'] if web else GROUP[s['id'].rsplit('-', 1)[0]], 'item': item, 'fg': s['fg'], 'clock': s['clock'], 'paper': [paper, c['ink'], c['acc']]})
(R / 'data/themes/00-canh.json').write_text(json.dumps(themes, ensure_ascii=False, separators=(',', ':')), 'utf8')
(O / 'meta.ts').write_text('// Made by tools/canh-port.py.\nexport interface Scene { n: string; ten: string; /** Series or collection. */ y: string; item: string; /** Its foreground can cover widgets. */ fg: boolean; /** The clock\'s box on the 1600 × 900 drawing. */ clock: number[]; paper: [string, string, string] }\nexport const SCENES: Scene[] = ' + json.dumps(meta, ensure_ascii=False).replace('}, {', '},\n  {') + '\nconst by = new Map(SCENES.map(s => [s.n, s]))\nexport const sceneOf = (n: string) => by.get(n)\n', 'utf8')
# The old sets these scenes replace.
old = {name for s in scenes for name in s['cu']}
for f in (R / 'data/themes').glob('[a-z]*.json'):
    d = json.loads(f.read_text('utf8')); keep = [x for x in d if x['name'] not in old]
    if len(keep) != len(d): f.write_text(json.dumps(keep, ensure_ascii=False, separators=(',', ':')), 'utf8'); print(f.name, len(d), '->', len(keep))
# Anime wallpapers are never shipped: the app fetches each from Wallhaven when its set is chosen.
C = R / 'data/wallpapers/curated-online-catalog.json'; cat = json.loads(C.read_text('utf8'))
have = {x['id'] for x in cat['items']}
for w in json.loads((P / 'scenes2.json').read_text('utf8')):
    i, e = w['id'], w['ext']
    if f'wh-online-{i}' not in have:
        cat['items'].append({'id': f'wh-online-{i}', 'name': f"{w['ten']}, {w['phim']}", 'style': 'anime', 'thumbUrl': f'https://th.wallhaven.cc/small/{i[:2]}/{i}.jpg', 'downloadUrl': f'https://w.wallhaven.cc/full/{i[:2]}/wallhaven-{i}.{e}', 'sourceUrl': f'https://wallhaven.cc/w/{i}', 'palette': [], 'resolution': '1920x1080'})
cat['total'] = len(cat['items']); C.write_text(json.dumps(cat, ensure_ascii=False, separators=(',', ':')), 'utf8')
print(len(themes), 'bộ cảnh,', cat['total'], 'ảnh trực tuyến')
