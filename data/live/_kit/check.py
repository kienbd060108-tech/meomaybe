#!/usr/bin/env python3
"""Runs every live wallpaper in Chromium and checks the host protocol: pause, palette, params, pointer, audio,
resize, context loss, and a quiet console. Usage: check.py [id …]"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
STYLES = {'anime', 'cars-jdm', 'cyberpunk', 'gothic', 'fantasy', 'dark', 'japanese-lofi', 'space-cosmic', 'nature-landscape', 'minimal-abstract'}
QUIET = {'top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right'}
IGNORE = ('GPU stall', 'Mipmap generated', 'software WebGL')
ids = sys.argv[1:] or sorted(p.parent.name for p in ROOT.glob('*/pack.json'))
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for i in ids:
        fails, log = [], []
        def need(ok, what):
            if not ok: fails.append(what)
        pack = json.loads((ROOT / i / 'pack.json').read_text())
        need(pack['id'] == i and pack['style'] in STYLES and pack['quiet'] in QUIET and len(pack['palette']) == 5 and pack['name'] and pack['note'], 'pack.json')
        need((ROOT / i / 'thumb.jpg').stat().st_size > 3000, 'thumb.jpg')
        pg = b.new_page(viewport={'width': 320, 'height': 180})
        pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and not any(x in m.text for x in IGNORE) else None)
        pg.on('pageerror', lambda e: log.append(str(e)))
        pg.on('request', lambda r: log.append('request ' + r.url) if not r.url.startswith(('file://', 'data:')) else None)
        try:
            pg.goto((ROOT / i / 'index.html').as_uri())
            post = lambda m: pg.evaluate('m=>postMessage({type:"mm",...m},"*")', m)
            state = lambda: pg.evaluate('MM.state()')
            moved = lambda t: pg.wait_for_function('t=>MM.state().t>t+.05', arg=t, timeout=90000)
            moved(0)
            need(pg.evaluate('JSON.stringify(MM.pack)') == json.dumps({k: v for k, v in pack.items() if k != 'thumb'}, ensure_ascii=False, separators=(',', ':')), 'pack.json differs from the page')
            s0 = state()
            q = pack['params'][0]
            post({'params': {q['id']: q['min'], 'nonsense': 1, 'fps': 60}, 'pointer': {'x': .25, 'y': .75, 'down': True}, 'audio': {'bins': [.5] * 48, 'level': .6, 'bass': .7},
                  'palette': ['#ffffff', '#101010', '#405060', '#8090a0', '#c0d0e0']})
            moved(s0['t'])
            s = state()
            need(s['params'][q['id']] == q['min'] and 'nonsense' not in s['params'], 'params')
            need(s['pal'] != s0['pal'], 'palette')
            need(abs(s['pointer'][0] - .25) + abs(s['pointer'][1] - .25) + abs(s['pointer'][2] - 1) < 1e-6, 'pointer')
            need(s['audio'] > .02, 'audio')
            post({'palette': {'mode': 'wallpaper', 'ground': '#000000', 'ink': '#ffffff', 'muted': '#888888', 'accent': '#ff0000', 'accent2': '#00ff00'}})
            pg.wait_for_timeout(80)
            need(state()['pal'] == s0['pal'], 'own palette object must keep the original colours')
            pg.wait_for_function('getComputedStyle(document.querySelector("canvas")).opacity==1', timeout=20000)  # the opening fade is not motion
            post({'paused': True}); pg.wait_for_timeout(500)  # let the last frame reach the screen
            a, sa = pg.screenshot(), state(); pg.wait_for_timeout(500)
            need(not sa['running'] and state()['t'] == sa['t'], 'pause stops the loop')
            need(pg.screenshot() == a and len(set(a)) > 50, 'paused picture stays')
            pg.set_viewport_size({'width': 200, 'height': 300}); pg.wait_for_timeout(1200)
            need(state()['w'] == 200 and not state()['running'], 'resize while paused')
            post({'paused': False}); moved(sa['t'])
            pg.evaluate('()=>{const g=document.querySelector("canvas").getContext("webgl2");window.L=g.getExtension("WEBGL_lose_context");L.loseContext();setTimeout(()=>L.restoreContext(),200)}')
            pg.wait_for_function('!MM.state().running', timeout=20000); pg.wait_for_function('MM.state().running', timeout=90000); moved(state()['t'])
        except Exception as e:
            fails.append(str(e).split('\n')[0])
        log = [x for x in dict.fromkeys(log) if 'CONTEXT_LOST' not in x and 'context lost' not in x.lower()]
        print(('ok   ' if not fails and not log else 'FAIL ') + i, fails or '', log[:3] or '', flush=True)
        bad += bool(fails or log)
        pg.close()
    b.close()
sys.exit(1 if bad else 0)
