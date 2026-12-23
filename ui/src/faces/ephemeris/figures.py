"""Cuts the figures out of Cormorant with the lining shapes as the default ones, so that digits stand on the line without a font feature.
python3 figures.py   (needs fonttools and brotli)"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
here = Path(__file__).parent
src = here / '../../../node_modules/@fontsource-variable/cormorant/files/cormorant-latin-wght-normal.woff2'
f = TTFont(src)
gsub, swap = f['GSUB'].table, {}
for tag in ('lnum', 'tnum'):   # lining first, then the tabular form of what that gave
    step = {}
    for r in gsub.FeatureList.FeatureRecord:
        if r.FeatureTag == tag:
            for i in r.Feature.LookupListIndex:
                for t in gsub.LookupList.Lookup[i].SubTable:
                    t = getattr(t, 'ExtSubTable', t)
                    step.update(getattr(t, 'mapping', {}))
    for c in '0123456789':
        g = swap.get(ord(c), f.getBestCmap()[ord(c)]); swap[ord(c)] = step.get(g, g)
print(swap)
for t in f['cmap'].tables: t.cmap.update({k: v for k, v in swap.items() if k in t.cmap})
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']
s = subset.Subsetter(o); s.populate(unicodes=list(swap)); s.subset(f)
f.flavor = 'woff2'; f.save(here / 'figures.woff2')
