import http.server,threading,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/mau50/pub'));u=f'http://127.0.0.1:{srv.server_address[1]}/index.html';threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport=dict(width=1440,height=900));g=c.new_page();bad=[]
    g.on('pageerror',lambda e:bad.append(str(e)));g.on('response',lambda r:r.status>=400 and bad.append(r.url));g.on('console',lambda m:m.type=='error' and bad.append(m.text))
    g.goto(u);g.wait_for_timeout(1500);g.screenshot(path='work/u1.png',full_page=True)
    ks=g.eval_on_selector_all('#kinds button','e=>e.map(x=>x.dataset.k)');print(len(ks))
    for k in ks:
        g.click(f'#kinds [data-k={k}]');g.wait_for_timeout(150);n=g.locator('.wg').count();t=g.inner_text('#tua');
        if k not in('desk','clock') and n<1: bad.append('trống '+k)
    g.click('#kinds [data-k=battery]');g.click('#grid button:nth-child(21)');g.wait_for_timeout(900);print(g.inner_text('#ten'),g.evaluate('location.hash'),g.inner_text('#bo'))
    g.click('#bo');g.click('#kinds [data-k=desk]');print(g.inner_text('#dem'));g.click('#bo');g.click('#chep');print(g.input_value('#out'))
    g.reload();g.wait_for_timeout(500);print(g.inner_text('#dem'));g.goto(u+'#canh-31-media');g.reload();g.wait_for_timeout(1200);g.screenshot(path='work/u2.png')
    g.click('#raw');print('gốc',g.locator('.wg').count());g.click('#raw')
    m=b.new_context(viewport=dict(width=390,height=844)).new_page();m.goto(u+'#canh-25-habit');m.wait_for_timeout(1200);print('tràn ngang',m.evaluate('document.documentElement.scrollWidth-innerWidth'));m.screenshot(path='work/u3.png')
    print('LỖI',bad)
