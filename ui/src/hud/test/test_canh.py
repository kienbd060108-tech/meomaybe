"""A set born from a scene, then a kind the scenes do not draw: the page must survive. Needs the pages of test_hud.py."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]; pg=b.new_page(viewport=dict(width=1240,height=780)); pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:print(m.text[:300]) if m.type=='error' and '40' not in m.text else None)
    pg.goto('http://127.0.0.1:5711/hud.html'); pg.wait_for_timeout(1500)
    assert (pg.evaluate("fetch('/call',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cmd:'theme_apply',args:{id:'canh-59'}})}).then(r=>r.status)")) == 200; pg.wait_for_timeout(1500)
    pg.get_by_role('button',name='Widget',exact=True).first.click(); pg.wait_for_timeout(1000)
    pg.get_by_role('button',name='Thêm widget').click(); pg.wait_for_timeout(1500); pg.get_by_role('searchbox').fill('dock'); pg.wait_for_timeout(1500)
    pg.locator('.sheet').get_by_role('button',name='Dock ứng dụng').first.click(); pg.wait_for_timeout(2500)
    assert pg.locator('h1').all_inner_texts() == ['Dock ứng dụng'] and not errs, errs; b.close()
print('ok')
