"""Draws every family x kind x cut and fails when text is cut, leaves its widget, runs into other text, or the console complains.
Start the page server first:  npx vite --config src/scene/dev/vite.config.mjs      then:  python3 src/scene/dev/clip.py [family]"""
import sys
from playwright.sync_api import sync_playwright

FAMILIES = ['editorial', 'dotmatrix', 'gilded', 'cockpit', 'touge', 'hanami', 'flap', 'cassette', 'ephemeris', 'dive', 'popcut', 'washi']
JS = r'''() => {
  const out = [], cv = document.createElement('canvas').getContext('2d')
  // Ink box of each line: the browser's line rect is as tall as the font allows, the letters themselves are not.
  const inks = cell => {
    const res = [], walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const n = walk.currentNode, el = n.parentElement
      if (!n.data.trim() || el.closest('[data-roll],[data-copy],[aria-hidden=true]')) continue
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue
      const across = cs.writingMode === 'horizontal-tb' && !el.closest('svg')
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      let start = 0, top = null
      const lines = []
      const r = document.createRange()
      for (let i = 0; i < n.data.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getClientRects()[0]; if (!b || !b.width || !n.data[i].trim()) continue; const key = across ? b.top : b.left; if (top == null || Math.abs(key - top) > 4) { lines.push({ s: i, e: i + 1 }); top = key } else lines.at(-1).e = i + 1 }
      for (const l of lines) {
        r.setStart(n, l.s); r.setEnd(n, l.e)
        const b = r.getBoundingClientRect(); let box = { l: b.left, r: b.right, t: b.top, b: b.bottom }
        if (across) { const m = cv.measureText(n.data.slice(l.s, l.e)), asc = m.fontBoundingBoxAscent, k = b.height / (asc + m.fontBoundingBoxDescent), base = b.top + asc * k; box.t = base - m.actualBoundingBoxAscent * k; box.b = base + m.actualBoundingBoxDescent * k }
        else if (cs.writingMode === 'vertical-rl') { const m = cv.measureText(n.data.slice(l.s, l.e)), k = b.width / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent); if (k <= 1.05) { box.r -= (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) * k; box.l += (m.fontBoundingBoxDescent - m.actualBoundingBoxDescent) * k } }
        res.push({ ...box, el, node: n, text: n.data.slice(l.s, l.e), across })
      }
    }
    return res
  }
  for (const cell of document.querySelectorAll('[data-name]')) {
    const name = cell.dataset.name, c = cell.getBoundingClientRect(), list = inks(cell)
    if (!c.width || !cell.firstElementChild) { out.push(`${name}: nothing drawn`); continue }
    for (const k of list) {
      const slack = 4 + Math.min(k.b - k.t, k.r - k.l) * .14   // leaning type reaches a little past its line on purpose
      const over = Math.max(c.left - k.l, k.r - c.right, c.top - k.t, k.b - c.bottom)
      if (over > slack) out.push(`${name}: "${k.text}" leaves the widget by ${over.toFixed(0)} px`)
      for (let e = k.el; e && e !== cell.parentElement; e = e.parentElement) {
        const cs = getComputedStyle(e)
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const b = e.getBoundingClientRect(); if (k.l < b.left - 1 || k.r > b.right + 1 || k.t < b.top - 1 || k.b > b.bottom + 1) out.push(`${name}: "${k.text}" is cut by its box`) }
      }
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (!a.across || !b.across) continue
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t)
      if (w > 3 && h > Math.max(2, .06 * Math.min(a.b - a.t, b.b - b.t))) out.push(`${name}: "${a.text}" touches "${b.text}" (${w.toFixed(0)} x ${h.toFixed(0)})`)
    }
  }
  return { cells: document.querySelectorAll('[data-name]').length, out }
}'''

bad = total = 0
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for fam in sys.argv[1:] or FAMILIES:
        for size in ('1', '1.5'):
            for turned in ('', '&v=1'):
                page = browser.new_page(viewport={'width': 2200, 'height': 1400})
                errors = []
                page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and '404' not in m.text else None)
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.clock.install(time='2026-12-23T20:41:08+07:00')
                page.goto(f'http://127.0.0.1:5199/src/scene/dev/index.html?face={fam}&t={size}{turned}')
                try: page.wait_for_function("(c => c.length > 0 && c.every(e => e.firstElementChild))([...document.querySelectorAll('[data-name]')])", timeout=20000)
                except Exception: pass   # reported below as "nothing drawn"
                page.clock.run_for(2000); page.wait_for_timeout(500); page.evaluate('document.fonts.ready')
                r = page.evaluate(JS)
                total += r['cells']
                for line in r['out'] + errors: print(f'  x{size}{" dọc" if turned else ""} {line}')
                bad += len(r['out']) + len(errors)
                page.close()
    browser.close()
print(f'{total} widgets drawn, {bad} problems')
sys.exit(bool(bad))
