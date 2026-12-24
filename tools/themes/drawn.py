#!/usr/bin/env python3
"""Gives every shipped set the taskbar that was drawn for it (ui/src/bar): `draw` is the id of the set itself.
The light around the screen then leaves the bottom edge to the drawing."""
import json, glob, re
from pathlib import Path
R = Path(__file__).parent / '../..'
src = ''.join(p.read_text() for p in (R / 'ui/src/bar').glob('*.js'))
have = set(re.findall(r"^D\['([\w-]+)'\]", src, re.M)); pale = set(re.findall(r"'([\w-]+)'", re.search(r'PALE = \[(.*?)\]', src, re.S)[1]))
left = []
for f in sorted((R / 'data/themes').glob('*.json')):
    raw = f.read_text(); d = json.loads(raw); T = d if isinstance(d, list) else d['themes']
    for t in T:
        b = t['look']['taskbar']; b.pop('draw', 0); b.pop('drawPale', 0)
        a = t['look'].get('aura', {})
        if t['id'] in have and a: a['sides'] = {'all': 'arch', 'ends': 'top', 'bottom': 'sides'}.get(a.get('sides', 'all'), a.get('sides', 'all'))
        if t['id'] in have: b['draw'] = t['id']; b['edge'] = 'bottom'; b.update({'drawPale': True} if t['id'] in pale else {})
        else: left.append(t['id'])
    f.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':') if '\n' not in raw.strip() else None, indent=None if '\n' not in raw.strip() else 1) + ('\n' if raw.endswith('\n') else ''))
print(len(have), 'drawn, still without:', left)
