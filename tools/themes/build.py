#!/usr/bin/env python3
"""src/<collection>.py (a list SETS of kit.theme calls) -> data/themes/<collection>.json, src/fusion.py -> data/windhawk-fusion.json."""
import importlib, json, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent
sys.path[:0] = [str(HERE), str(HERE/'src')]
FILES = {'anime': 'Anime', 'jdm': 'JDM', 'cyberpunk': 'Cyberpunk', 'darkfantasy': 'Dark Fantasy', 'nhatban': 'Nhật Bản', 'vutru': 'Vũ trụ', 'thiennhien': 'Thiên nhiên', 'toigian': 'Tối giản', 'tram': 'Trầm'}
def themes(files=(*FILES, 'fusion')):
    out = []
    for f in files:
        if not (HERE/'src'/f'{f}.py').exists(): continue
        for t in importlib.import_module(f).SETS: out.append({**t, '_file': f, 'collection': FILES.get(f, 'Windhawk Fusion')})
    ids = [t['id'] for t in out]; assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
    return out
clean = lambda t: {k: v for k, v in t.items() if k[0] != '_'}
if __name__ == '__main__':
    every = themes()
    for f in FILES:
        l = [clean(t) for t in every if t['_file'] == f]
        if l: (ROOT/'data/themes'/f'{f}.json').write_text(json.dumps(l, ensure_ascii=False, indent=1)+'\n'); print(f, len(l))
    l = [dict(theme=clean(t), author='meomaybe', group='fusion', native=t['_native'], unsupported=[]) for t in every if t['_file'] == 'fusion']
    if l: (ROOT/'data/windhawk-fusion.json').write_text(json.dumps(l, ensure_ascii=False, indent=1)+'\n'); print('fusion', len(l))
