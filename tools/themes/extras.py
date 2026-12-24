#!/usr/bin/env python3
"""Gives every shipped set its light, its Start menu and the pieces from Lumen that suit it.

  python3 tools/themes/extras.py <dir>

<dir> holds `rects.json` ({set: [[widget id, left, top, right, bottom], …]} at 1920x1080, without the pieces added here)
and `<set>.jpg`, a picture of each set. Which piece suits which set is written down in `extras/*.json`; where it goes is
worked out here: free of the widgets, off the busy parts of the picture, in line with what is there. Runs again safely.
"""
import json, sys, glob, os
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).parent
DATA = HERE / '../../data'
PRE = 'lm-'
rd = lambda p: json.load(open(p, encoding='utf-8'))
aura_of, start_of, lumen_of = (rd(HERE / 'extras' / f'{n}.json') for n in ('aura', 'start', 'lumen'))
auras = {a['id']: {k: v for k, v in a.items() if k not in ('id', 'name', 'group')} for a in rd(DATA / 'aura/aura.json')}
starts = {s['id']: {**{k: v for k, v in s.items() if k not in ('id', 'name', 'group')}, 'matchBar': False} for s in rd(DATA / 'start/start.json')}
starts |= {f'bar-{l}': {'layout': l, 'matchBar': True} for l in ('list', 'grid', 'split', 'search', 'poster')}

# Room each drawing needs at scale 1, with its longest content: (width, height), scale, props.
SIZE = {
    ('dock', 0): (360, 74), ('dock', 1): (440, 84), ('dock', 2): (400, 92), ('dock', 3): (390, 116), ('dock', 4): (380, 92), ('dock', 5): (640, 44),
    ('controls', 0): (330, 160), ('controls', 1): (330, 215), ('controls', 2): (330, 312), ('controls', 3): (330, 220),
    ('coverflow', 0): (860, 262), ('coverflow', 1): (730, 270), ('coverflow', 2): (300, 360), ('coverflow', 3): (640, 240), ('coverflow', 4): (560, 600),
}
SCALE = {'dock': 1, 'controls': .9, 'coverflow': .68}
PROPS = {'dock': lambda c: {'size': 40 if c == 5 else 48}, 'controls': lambda c: {'parts': ['sound', 'mic', 'light'] if c in (1, 2) else ['sound', 'mic']}, 'coverflow': lambda c: {}}


def calm(path):
    """Integral image of how much goes on around each spot."""
    g = np.asarray(Image.open(path).convert('L').resize((480, 270)), float) / 255
    e = np.abs(np.diff(g, axis=1, prepend=g[:, :1])) + np.abs(np.diff(g, axis=0, prepend=g[:1]))
    return np.pad(e, ((1, 0), (1, 0))).cumsum(0).cumsum(1)


def busy(c, x, y, w, h):
    a, b, p, q = int(x / 4), int(y / 4), max(int(x / 4) + 1, int((x + w) / 4)), max(int(y / 4) + 1, int((y + h) / 4))
    return (c[q, p] - c[b, p] - c[q, a] + c[b, a]) / ((p - a) * (q - b))


def place(c, taken, w, h, floor):
    best = None
    xs = {72, 96, 1848 - w, 1824 - w, (1920 - w) / 2} | {r[0] for r in taken} | {r[2] - w for r in taken} | {(r[0] + r[2] - w) / 2 for r in taken} | set(range(72, int(1849 - w), 96))
    ys = {72, 96, floor - h} | {r[1] for r in taken} | {r[3] - h for r in taken} | {r[3] + 40 for r in taken} | {r[1] - 40 - h for r in taken} | set(range(72, int(floor - h) + 1, 72))
    for x in xs:
        for y in ys:
            if x < 60 or y < 60 or x + w > 1860 or y + h > floor: continue
            if any(x < r[2] + 34 and x + w > r[0] - 34 and y < r[3] + 30 and y + h > r[1] - 30 for r in taken): continue
            line = any(abs(v) < 3 for r in taken for v in (x - r[0], x + w - r[2], x + w / 2 - (r[0] + r[2]) / 2))
            edge = min(x - 60, 1860 - x - w, y - 60, floor - y - h) / 540
            cost = busy(c, x, y, w, h) * 14 + edge * .55 - line * .16 - (abs(x + w / 2 - 960) < 3 and y + h > floor - 6) * .1
            if best is None or cost < best[0]: best = (cost, x, y)
    return best


def main(where):
    rects = rd(Path(where) / 'rects.json')
    tally, left_out = {}, []
    for f in sorted(glob.glob(str(DATA / 'themes/*.json'))):
        doc = rd(f)
        sets = doc if isinstance(doc, list) else doc['themes']
        for t in sets:
            look, tid = t['look'], t['id']
            look['aura'] = {**auras[aura_of[tid]], 'preset': aura_of[tid], 'enabled': True}
            look['start'] = {**starts[start_of[tid]], 'enabled': True}
            layers = [l for l in look['widgets']['layers'] if not l.get('id', '').startswith(PRE)]
            taken = [r[1:] for r in rects.get(tid, []) if r[0] and not str(r[0]).startswith(PRE)]
            bar = look['taskbar']
            floor = 1080 - (bar.get('height', 44) + 2 * bar.get('gap', 0) + 26 if bar.get('enabled', True) else 70)
            pic = Path(where) / f'{tid}.jpg'
            if pic.exists() and taken:
                c = calm(pic)
                for n, m in enumerate(lumen_of.get(tid, [])):
                    kind, cut = m['kind'], m.get('cut', 0)
                    if kind == 'coverflow' and any(l['kind'] in ('media', 'vinyl', 'coverflow') for l in layers): continue
                    s = SCALE[kind]
                    w, h = (v * s for v in SIZE[kind, cut])
                    got = place(c, taken, w, h, floor)
                    if not got or got[0] > .95:
                        left_out.append((tid, kind, got and round(got[0], 2)))
                        continue
                    _, x, y = got
                    taken.append((x, y, x + w, y + h))
                    right, low = x + w / 2 > 960, y + h / 2 > 540
                    face = next((l['face'] for l in layers if l['kind'] == 'clock'), layers[0]['face'] if layers else 'editorial')
                    layers.append({'id': f'{PRE}{kind}', 'kind': kind, 'face': face, 'cut': cut, 'anchor': f"{'bottom' if low else 'top'}-{'right' if right else 'left'}",
                                   'x': round(1920 - x - w if right else x, 1), 'y': round(1080 - y - h if low else y, 1), 'scale': s,
                                   'plate': m.get('plate') or 'none', 'effect': m.get('effect') or '', 'props': PROPS[kind](cut)})
                    tally[kind, cut] = tally.get((kind, cut), 0) + 1
            look['widgets']['layers'] = layers
        with open(f, 'w', encoding='utf-8') as out:
            json.dump(doc, out, ensure_ascii=False, separators=(',', ':'))
    print(sorted(tally.items()), len(left_out), 'left out', left_out[:12])


main(sys.argv[1])
