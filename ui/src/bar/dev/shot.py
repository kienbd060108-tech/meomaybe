"""Pictures of the drawn taskbars over their own wallpapers.  shot.py <wallpaper dir> <out dir> [t] [ids…]   (scene dev server on 5199)
ALONE=1 saves only the bar at half size as webp: the small pictures the settings window shows."""
import sys, os, base64
from playwright.sync_api import sync_playwright
bg, out = sys.argv[1:3]; t = float(sys.argv[3]) if len(sys.argv) > 3 else 6; alone = bool(os.environ.get('ALONE'))
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.on('pageerror', lambda e: print('ERR', e))
    g.route('**/bg/*', lambda r: r.fulfill(path=os.path.join(bg, r.request.url.split('/')[-1])))
    g.goto('http://127.0.0.1:5199/src/bar/dev/shot.html'); g.wait_for_function('window.up')
    for i in sys.argv[4:] or g.evaluate('ids()'):
        try: r = g.evaluate('([i,t,a])=>shot(i,"/bg/"+i+".jpg",t,{alone:a,scale:a?.5:1})', [i, t, alone])
        except Exception as e: print(i, 'FAIL', str(e)[:300]); continue
        open(f"{out}/{i}.{'webp' if alone else 'jpg'}", 'wb').write(base64.b64decode(r[0].split(',')[1])); print(i, r[1], r[2], flush=True)
