"""Shorthand for composing a theme. Coordinates are absolute points of the 1920x1080 stage; the helper turns them into anchor and offset."""
import json, pathlib
HERE = pathlib.Path(__file__).resolve().parent
SIZES = json.loads((HERE/'sizes.json').read_text()) if (HERE/'sizes.json').exists() else {}
DEFAULTS = {
    'worldclock': {'zones': [{'city': 'Tokyo', 'tz': 'Asia/Tokyo'}, {'city': 'Paris', 'tz': 'Europe/Paris'}, {'city': 'New York', 'tz': 'America/New_York'}]},
    'countdown': {'target': '2027-02-06', 'name': 'Tết Nguyên đán'}, 'text': {'text': 'Chữ của bạn'}, 'image': {'src': '', 'caption': '', 'size': 320},
    'note': {'text': 'Nhớ mua sữa\nTrả sách thư viện trước thứ sáu'},
    'todo': {'items': [{'text': 'Nộp bài tập giải tích', 'done': True}, {'text': 'Gọi cho mẹ', 'done': False}, {'text': 'Dọn bàn học', 'done': False}]},
    'habit': {'name': 'Đọc sách', 'days': []}, 'pomodoro': {'work': 25, 'rest': 5, 'start': 0, 'left': 0, 'resting': False, 'round': 1},
    'quote': {'text': 'Đi chậm cũng được, miễn là đừng dừng lại.', 'by': 'Khổng Tử'}, 'status': {'text': 'Đang học bài'}}
def blank(kind, face, cut=0):
    return dict(id=kind, kind=kind, face=face, cut=cut, anchor='top-left', x=96, y=96, scale=1, rot=0, skew=0, opacity=1, blur=0, orient='horizontal', plate='none', ink='', accent='', font='', textScale=1, effect='', locked=False, hidden=False, props=json.loads(json.dumps(DEFAULTS.get(kind, {}))))

def _merge(base, over):
    for k, v in over.items(): base[k] = v
    return base

ANCHOR = {'tl': 'top-left', 't': 'top', 'tr': 'top-right', 'l': 'left', 'c': 'center', 'r': 'right', 'bl': 'bottom-left', 'b': 'bottom', 'br': 'bottom-right'}
GROW = {'clock', 'weather', 'date', 'media', 'lunar', 'countdown', 'worldclock', 'compass', 'battery', 'year', 'forecast', 'status'}
def w(kind, face, at, x, y, width=0, cut=0, **o):
    """`at` names the corner of the widget that sits on the stage point (x, y). `width` in stage units decides the scale; 0 keeps scale 1.
    Extra: id, ts (text scale), rot, skew, ink, accent, fx (effect), up (vertical), op, plate, pin, font, scale, and any prop of the kind."""
    l = blank(kind, face, cut); up = o.pop('up', False)
    # A widget grows with its text, the drawings 40 % as fast; its width is somewhere between.
    ts = o.pop('ts', 1); n = SIZES.get(f"{face}/{kind}{cut}{'v' if up else ''}", [400, 200])[0]
    a = ANCHOR[at]; ax = 0 if 'left' in a else 1 if 'right' in a else .5; ay = 0 if 'top' in a else 1 if 'bottom' in a else .5
    scale = o.pop('scale', 0) or width/n or 1
    if ts == 1 and scale < .8 and kind in GROW:   # small widgets keep their captions readable (about 12 px on a 1080p screen)
        ts = round(min(1.4, .84/scale), 2); scale /= 1+(ts-1)*.4
    scale = round(scale, 3)
    l.update(anchor=a, x=round((x-960) if ax == .5 else (1920-x) if ax else x), y=round((y-540) if ay == .5 else (1080-y) if ay else y),
             scale=scale, textScale=ts, orient='vertical' if up else 'horizontal', id=o.pop('id', l['id']))
    for short, long in dict(fx='effect', op='opacity').items():
        if short in o: l[long] = o.pop(short)
    for k in ('rot', 'skew', 'ink', 'accent', 'plate', 'font', 'opacity', 'effect', 'blur', 'locked'):
        if k in o: l[k] = o.pop(k)
    l['props'].update(o); return l

def pal(ground, ink, muted, accent, accent2, dark=None):
    lum = lambda h: sum(int(h[i:i+2], 16)*k for i, k in ((1, .3), (3, .59), (5, .11)))
    return dict(mode='fixed', dark=lum(ground) < lum(ink) if dark is None else dark, ground=ground, ink=ink, muted=muted, accent=accent, accent2=accent2)

def mat(kind, color='#101216', opacity=.55, color2='', art='', fit='fill', posX=.5, posY=.5, zoom=1, brightness=1, gaze=True):
    return dict(kind=kind, color=color, color2=color2 or color, opacity=opacity, art=art, fit=fit, posX=posX, posY=posY, zoom=zoom, brightness=brightness, gaze=gaze)
clear = lambda: mat('clear', '#000000', 0)
glass = lambda c, o=.5, c2='': mat('glass', c, o, c2)
acrylic = lambda c, o=.6, c2='': mat('acrylic', c, o, c2)
tint = lambda c, o=.85, c2='': mat('tint', c, o, c2)
eyes = lambda id, x=.5, zoom=1, **k: mat('eyes', opacity=1, art='eyes:'+id, posX=x, zoom=zoom, **k)
art = lambda id, y=.5, bright=.8, fit='fill', **k: mat('anim' if id.startswith('anim') else 'image', opacity=1, art=('anim:' if id.startswith('anim') else 'art:')+id, posY=y, brightness=bright, fit=fit, **k)

rim = lambda style='none', color='#ffffff', color2='', width=1, opacity=.8, glow=0: dict(style=style, color=color, color2=color2 or color, width=width, opacity=opacity, glow=glow)
HIDE = dict(s='start', f='search', t='taskView', w='weather', y='tray', c='clock', a='actionCenter', d='showDesktop')
def bar(shape, height, radius, material, edge=None, orn='', ind='system', hide='ftwd', align='center', hug=True, gap=6, at='bottom', offset=0, small=False, vis=0, start=True):
    """orn = 'id' or ('id', colour, opacity); ind = 'style #colour'; hide = letters of HIDE; start = Start travels with the icons."""
    o = (orn, '#ffffff', .9) if isinstance(orn, str) else (*orn, .9)[:3]; i = (ind+' #ffffff').split()
    return dict(enabled=True, edge=at, align=align, offset=offset, centerStart=start, shape=shape, height=height, radius=radius, gap=gap, hug=hug, monitors='all', smallIcons=small, syncStartMenu=True, visualizer=vis,
        material=material, rim=edge or rim(), ornament=dict(kind=o[0], color=o[1], opacity=o[2] if o[0] else .8), indicator=dict(style=i[0], color=i[1]), hide={v: k in hide for k, v in HIDE.items()})

def wall(item, sky='', amount=.4, parallax=0, params=None, **f):
    return dict(item=item if ':' in item else 'img:style-'+item, fit='fill', weather=sky, weatherAmount=amount, parallax=parallax, params=params or {}, perMonitor={},
        filter=dict(blur=0, brightness=1, contrast=1, saturation=1, vignette=0, tint='#000000', tintAmount=0, **{}) | f)

def theme(id, name, note, wallpaper, palette, taskbar, layers, trail='', chibi=(), glass=(.96, .88), ts=1, size=64, amount=.5, over=(), bleed=()):
    """over = pairs of widgets that overlap on purpose, bleed = widgets that leave the stage on purpose; both only tell the checker."""
    seen = {}
    for l in layers:
        seen[l['id']] = seen.get(l['id'], 0)+1
        if seen[l['id']] > 1: l['id'] += str(seen[l['id']])
    t = dict(id='mm-'+id, name=name, collection='', author='meomaybe', note=note, builtIn=True, look=dict(
        wallpaper=wallpaper, taskbar=taskbar, widgets=dict(enabled=True, textScale=ts, layers=layers), chibi=dict(enabled=bool(chibi), cast=list(chibi), size=size, speed=1),
        trail=dict(kind=trail, scope='desktop', amount=amount, color=''), glass=dict(enabled=False, focus=glass[0], idle=glass[1]), palette=palette))
    t['_over'] = [list(p) for p in over]; t['_bleed'] = list(bleed)
    return t

def fusion(id, name, note, wallpaper, palette, taskbar, layers, trail, native, **k):
    t = theme(id, name, note, wallpaper, palette, taskbar, layers, trail, **k); t['id'] = 'wf-'+id
    for s in ('chibi', 'glass'): del t['look'][s]   # a fusion only touches what it is about
    t['_native'] = native; return t
