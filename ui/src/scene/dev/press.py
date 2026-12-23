"""Presses widgets the way the real desktop does: only by the pointer the core reports."""
from playwright.sync_api import sync_playwright
import json, sys
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport=dict(width=1600, height=900)); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/system/icon/**', lambda r: r.fulfill(body=b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#58f"/></svg>', content_type='image/svg+xml'))
    call = lambda cmd, args={}: pg.evaluate("async([cmd,args])=>(await fetch('/call',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cmd,args})})).json()", [cmd, args])
    pg.goto('http://127.0.0.1:5199/src/scene/dev/index.html?lumen&gap=470'); pg.wait_for_selector('.panel section'); pg.wait_for_timeout(1200)
    def at(sel, down, fx=.5):
        r = pg.evaluate('s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height]}', sel)
        call('pointer', {'x': (r[0] + r[2] * fx) / 1600, 'y': (r[1] + r[3] / 2) / 900, 'down': down}); pg.wait_for_timeout(90)
    at('.slide', False, .2); at('.slide', True, .2); at('.slide', True, .9); at('.slide', False, .9); pg.wait_for_timeout(400)
    ok = {'volume': pg.inner_text('.panel b') == '90'}
    at('.devs button:nth-child(2)', True); at('.devs button:nth-child(2)', False); pg.wait_for_timeout(300)
    ok['device'] = pg.evaluate("document.querySelector('.devs button:nth-child(2)').classList.contains('on')")
    at('.keys button:nth-child(3)', True); at('.keys button:nth-child(3)', False)
    at('.dock button', False); pg.wait_for_timeout(250); pg.screenshot(path='/tmp/press.jpg', type='jpeg', quality=88)
    ok['hover'] = pg.evaluate("document.querySelector('.dock button').classList.contains('hot')")
    at('.dock button', True); at('.dock button', False)
    # Pressed on one thing and let go on another: nothing happens.
    at('.dock button:nth-child(2)', True); at('.slide', False)
    log = call('log'); ok['next'] = {'do': 'next'} in log; ok['launch'] = [x for x in log if isinstance(x, dict) and 'target' in x] == [{'target': 'C:\\a', 'do': 'open'}]
    b.close()
print(ok, errs); sys.exit(not all(ok.values()) or bool(errs))
