"""Shows every shipped scene set the way the desktop does. Usage: canh.py <out folder> [numbers…]; web wallpapers come from $CANH_IMG/<n>.jpg."""
import sys, os, json, re
from playwright.sync_api import sync_playwright
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../../'
sets = json.load(open(R + 'data/themes/00-canh.json')); nums = sys.argv[2:] or [s['id'][5:] for s in sets]
web = {s['look']['wallpaper']['item'][4:]: s['id'][5:] for s in sets if s['look']['wallpaper']['item'].startswith('web:')}
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport=dict(width=1600, height=900)); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None)
    pg.route(re.compile('/test-web/'), lambda r: r.fulfill(path=f"{os.environ['CANH_IMG']}/{web[r.request.url.split('/')[-1]]}.jpg"))
    for n in nums:
        pg.goto(f'http://127.0.0.1:5199/src/scene/dev/index.html?set=canh-{n}')
        try: pg.wait_for_selector('.canh svg, .canh .e', timeout=20000)
        except Exception: errs.append('nothing drawn')
        pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(1300)
        r = pg.evaluate('[...document.querySelectorAll(".canh")].filter(e=>/NaN|undefined/.test(e.innerHTML)).map(e=>e.closest(".frame").dataset.widget)')
        if r or errs: bad += 1; print(n, r, errs); errs.clear()
        pg.screenshot(path=f'{out}/{n}.jpg', type='jpeg', quality=88)
    b.close()
print(len(nums), 'sets,', bad, 'with problems'); sys.exit(bool(bad))
