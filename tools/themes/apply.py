#!/usr/bin/env python3
"""Every built-in theme and every fusion goes through the real core and must come out exactly as written.
  CARGO_TARGET_DIR=/tmp/target-themes cargo build -p mm-dev && python3 tools/themes/apply.py"""
import json, os, pathlib, subprocess, sys, tempfile, time, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent.parent; PORT = os.environ.get('MM_PORT', '7731')
DEV = pathlib.Path(os.environ.get('CARGO_TARGET_DIR', '/tmp/target-themes'))/'debug/mm-dev'
def call(cmd, **args):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PORT}/call', json.dumps({'cmd': cmd, 'args': args}).encode(), {'content-type': 'application/json'}), timeout=30))
    except urllib.error.HTTPError as e: raise SystemExit(f'{cmd} {args}: {e.read().decode()}')
def diff(want, got, path=''):
    """Only what the file says is compared; the core holds 32-bit floats."""
    if isinstance(want, dict): return [d for k, v in want.items() for d in (diff(v, got.get(k), f'{path}/{k}') if isinstance(got, dict) else [f'{path}: mất'])]
    if isinstance(want, list): return [f'{path}: {len(want)} -> {len(got)}'] if len(want) != len(got) else [d for i, v in enumerate(want) for d in diff(v, got[i], f'{path}/{i}')]
    if isinstance(want, (int, float)) and not isinstance(want, bool): return [] if isinstance(got, (int, float)) and abs(want-got) < 1e-3 else [f'{path}: {want} -> {got}']
    return [] if want == got else [f'{path}: {want!r} -> {got!r}']
bad = 0; n = 0
with tempfile.TemporaryDirectory() as user:
    p = subprocess.Popen([DEV], cwd=ROOT, env={**os.environ, 'MM_PORT': PORT, 'MM_USER': user, 'MM_DATA': str(ROOT/'data')}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try: call('state'); break
            except (OSError, urllib.error.URLError): time.sleep(.25)
        faces = {d.name for d in (ROOT/'ui/src/faces').iterdir() if (d/'family.ts').exists()}; chibi = {f.stem for f in (ROOT/'data/chibi').glob('*.png')}
        jobs = [('theme_apply', t) for f in sorted((ROOT/'data/themes').glob('*.json')) for t in json.loads(f.read_text())] + [('windhawk_apply', e['theme']) for e in json.loads((ROOT/'data/windhawk.json').read_text()) if e['group'] == 'fusion']
        for cmd, t in jobs:
            before = call('state')['look'] if cmd == 'windhawk_apply' else None
            call(cmd, id=t['id']); look = call('state')['look']; out = diff(t['look'], look); n += 1
            if before: out += [f'/{s}: đổi dù không khai' for s in before if s not in t['look'] and before[s] != look[s]]
            item = call('item', id=look['wallpaper']['item'])
            if not item.get('src'): out.append('không có hình nền')
            out += [f"họ {w['face']} chưa có" for w in look['widgets']['layers'] if w['face'] not in faces] + [f'chibi {c}' for c in look['chibi']['cast'] if c not in chibi]
            a = look['taskbar']['material']['art']
            if a.split(':')[0] in ('art', 'anim') and not (ROOT/'data/taskbar'/a.replace(':', '/')).with_suffix('.jpg' if a[1] == 'r' else '.gif').exists(): out.append(a)
            if out: bad += 1; print(t['id'], '|', '; '.join(out[:6]))
    finally: p.terminate(); p.wait()
print(f'{n} applied, {bad} changed by the core'); sys.exit(bool(bad))
