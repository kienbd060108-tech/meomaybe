"""Cuts the signs this family draws out of Shippori Mincho (OFL), one small file instead of a hundred.
python3 kanji.py   (needs fonttools and brotli)"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
SIGNS = '〇一二三四五六七八九十時分年月日火水木金土曜東西南北晴曇雨雪霧雷空昼夜鼠鍵音今待力記光下上電録言休集中静風度書'
here = Path(__file__).parent
f = TTFont(here / '../../../node_modules/@fontsource/shippori-mincho/files/shippori-mincho-japanese-700-normal.woff2')
missing = [c for c in SIGNS if ord(c) not in f.getBestCmap()]
assert not missing, missing
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['vert']
s = subset.Subsetter(o); s.populate(text=SIGNS); s.subset(f)
f.flavor = 'woff2'; f.save(here / 'shippori-700.woff2')
