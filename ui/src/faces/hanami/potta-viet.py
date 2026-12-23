"""Rebuilds the Vietnamese letters of Potta One (OFL) from the font's own letters and tone marks.
The shipped ones let hooks, tildes and dots drift onto the next letter; here every mark sits over the middle of its vowel.
Run from ui/: python3 src/faces/hanami/potta-viet.py"""
import unicodedata as u
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

DIR = 'node_modules/@fontsource/potta-one/files/potta-one-%s-400-normal.woff2'
viet, latin = TTFont(DIR % 'vietnamese'), TTFont(DIR % 'latin')
fonts = [latin, viet]
TONES = {0x300: 'grave', 0x301: 'acute', 0x303: 'tilde', 0x309: 'hook', 0x323: 'dot'}

def find(ch):
    for f in fonts:
        n = f.getBestCmap().get(ord(ch))
        if n: return f.getGlyphSet(), n
    raise KeyError(ch)

def bounds(gs, n):
    p = BoundsPen(gs); gs[n].draw(p); return p.bounds

done = []
for code in [0x128, 0x129, 0x168, 0x169, *range(0x1EA0, 0x1EFA)]:
    ch, marks = chr(code), []
    full = u.normalize('NFD', ch)
    base = u.normalize('NFC', ''.join(c for c in full if ord(c) not in TONES))
    tone = next((ord(c) for c in full if ord(c) in TONES), None)
    if tone is None: continue
    name = viet.getBestCmap().get(code)
    if not name: continue
    gs, b = find('ı' if base == 'i' and tone != 0x323 else base)
    bb = bounds(gs, b)
    # Horns lean to the right of ơ and ư: centre on the plain bowl instead.
    plain = {'ơ': 'o', 'ư': 'u', 'Ơ': 'O', 'Ư': 'U'}.get(base)
    mid = (lambda x: (x[0] + x[2]) / 2)(bounds(*find(plain)) if plain else bb)
    mgs = viet.getGlyphSet(); mn = viet.getBestCmap()[tone]; mb = bounds(mgs, mn)
    stacked = base in 'âêôăÂÊÔĂ'
    k = .82 if stacked else .94
    w = (mb[2] - mb[0]) * k
    if tone == 0x323: x, y = mid - w / 2, mb[1] * k + 6
    elif stacked: x, y = mid - w / 2 + (70 if tone in (0x301, 0x309) else -70 if tone == 0x300 else 0), bb[3] - (70 if tone in (0x300, 0x301, 0x309) and base not in 'ăĂ' else -14)
    else: x, y = mid - w / 2, (bounds(*find(plain)) if plain else bb)[3] + 40
    pen = TTGlyphPen(None)
    gs[b].draw(pen)
    mgs[mn].draw(TransformPen(pen, (k, 0, 0, k, x - mb[0] * k, y - mb[1] * k)))
    g = pen.glyph(); viet['glyf'][name] = g; g.recalcBounds(viet['glyf'])
    viet['hmtx'][name] = (int(gs[b].width), g.xMin)
    done.append(ch)
for r in viet['name'].names:
    if r.nameID in (1, 4, 16): r.string = 'Potta Viet'
    if r.nameID == 6: r.string = 'PottaViet'
hhea = viet['hhea']; viet['OS/2'].usWinAscent = max(viet['OS/2'].usWinAscent, 1200)
viet.flavor = 'woff2'; viet.save('src/faces/hanami/potta-viet.woff2')
print(len(done), ''.join(done))
