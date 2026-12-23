import sys,http.server,threading,functools,cv2,glob
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',7811),functools.partial(H,directory='/home/claude/mau50/out')); threading.Thread(target=srv.serve_forever,daemon=True).start()
want=sys.argv[1:] or [f'{i:02d}' for i in range(1,51)]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport=dict(width=1600,height=900)); pg.on('console',lambda m:print('LOG',m.text) if m.type=='error' else 0); pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://127.0.0.1:7811/dev.html?t=2026-12-24T03:52:18')
    for n in want:
        pg.evaluate("async n=>{render(st,SC.find(s=>s.n===n));await document.fonts.ready;await Promise.all([...document.fonts].map(f=>f.status==='loading'?f.loaded:0));const u=[`img/${n}.jpg`,`fg/${n}.webp`];await Promise.all(u.map(x=>new Promise(r=>{const i=new Image;i.onload=i.onerror=r;i.src=x})))}",n)
        pg.wait_for_timeout(120); pg.screenshot(path=f'/home/claude/mau50/work/s{n}.jpg',type='jpeg',quality=88)
    b.close()
for k in range(0,len(want),6):
    r=[cv2.resize(cv2.imread(f'/home/claude/mau50/work/s{n}.jpg'),(960,540),interpolation=cv2.INTER_AREA) for n in want[k:k+6]]
    for n,i in zip(want[k:k+6],r): cv2.putText(i,n,(6,24),0,.7,(0,255,255),2)
    while len(r)%2: r.append(r[0]*0)
    cv2.imwrite(f'/home/claude/mau50/work/sheet{k//6}.jpg',cv2.vconcat([cv2.hconcat(r[j:j+2]) for j in range(0,len(r),2)]),[1,86])
