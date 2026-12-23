#!/usr/bin/env python3
"""Draws the original walking animals in data/chibi: 512x128, facing right, three steps and a cheerful pose. Needs cairocffi."""
import math, pathlib
import cairocffi as cairo
OUT = pathlib.Path(__file__).resolve().parent.parent / 'data/chibi'
def rgb(h, a=1.0): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16)/255 for i in (0, 2, 4)) + (a,)
def mix(a, b, t): A, B = rgb(a), rgb(b); return '#%02x%02x%02x' % tuple(round(255*(A[i]*(1-t)+B[i]*t)) for i in range(3))

class Pen:
    def __init__(s, c, line): s.c, s.line = c, line
    def ell(s, x, y, rx, ry, rot=0):
        c = s.c; c.save(); c.translate(x, y); c.rotate(rot); c.scale(rx, ry); c.new_sub_path(); c.arc(0, 0, 1, 0, 2*math.pi); c.restore()
    def curve(s, pts):
        c = s.c; c.move_to(*pts[0])
        for i in range(1, len(pts), 3): c.curve_to(*pts[i], *pts[i+1], *pts[i+2])
    def paint(s, col, box, w=2.6, shade=None, light=None):
        """Fill the current path softly lit from the upper right, then ink it."""
        c = s.c; x, y, r = box; path = c.copy_path()
        g = cairo.RadialGradient(x+r*.35, y-r*.55, r*.1, x, y, r*1.35)
        g.add_color_stop_rgba(0, *rgb(light or mix(col, '#ffffff', .28))); g.add_color_stop_rgba(.55, *rgb(col)); g.add_color_stop_rgba(1, *rgb(shade or mix(col, '#2a1a3a', .34)))
        c.set_source(g); c.fill()
        if w: c.append_path(path); c.set_source_rgba(*rgb(s.line)); c.set_line_width(w); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
    def clip_blob(s, shape, blobs):
        c = s.c; c.save(); shape(); c.clip()
        for col, args in blobs: s.ell(*args); c.set_source_rgba(*rgb(col)); c.fill()
        c.restore()
    def flat(s, col, a=1): s.c.set_source_rgba(*rgb(col, a)); s.c.fill()
    def ink(s, w, col=None): s.c.set_source_rgba(*rgb(col or s.line)); s.c.set_line_width(w); s.c.set_line_cap(cairo.LINE_CAP_ROUND); s.c.stroke()

def eye(p, x, y, r=6.2, iris='#3a2a1a', happy=False):
    if happy: p.c.new_sub_path(); p.c.arc(x, y+2, r*.8, math.pi*1.08, math.pi*1.92); p.ink(2.6); return
    p.ell(x, y, r*.82, r); p.flat('#1a1214'); p.ell(x, y+r*.28, r*.62, r*.6); p.flat(iris)
    p.ell(x+r*.26, y-r*.36, r*.32, r*.36); p.flat('#ffffff'); p.ell(x-r*.3, y+r*.42, r*.15, r*.16); p.flat('#ffffff', .85)
def cheek(p, x, y, col='#ff8c8c'): p.ell(x, y, 5, 3); p.flat(col, .55)
def smile(p, x, y, s=1): c = p.c; c.move_to(x-4*s, y); c.curve_to(x-3*s, y+3.6*s, x-.4, y+3.4*s, x, y+.6); c.curve_to(x+.4, y+3.4*s, x+3*s, y+3.6*s, x+4*s, y); p.ink(1.7)

def quad(p, f, k):
    """A four-legged animal; `k` holds colours and parts."""
    c = p.c; ph = f*math.pi/2; bob = [0, -2.2, 0, -2.2][f]; col, belly, sock = k['col'], k['belly'], k.get('sock', k['col']); L = k.get('leg', 17); by = 86+bob; bl = k.get('long', 25)
    def leg(x, a, far):
        base = mix(col, '#2a1a3a', .3) if far else col; dx = math.sin(a)*8; lift = max(0, math.cos(a))*4.5
        x2, y2 = x+dx, by+13+L-lift
        def shape():
            c.move_to(x-5.6, by+6); c.curve_to(x-5.6, by+14, x2-5.8, y2-9, x2-5.4, y2-3); c.curve_to(x2-5.4, y2+1.6, x2+7.4, y2+1.6, x2+7.2, y2-3); c.curve_to(x2+6.4, y2-9, x+6, by+14, x+6, by+6); c.close_path()
        shape(); p.paint(base, (x, y2-8, 13)); p.clip_blob(shape, [(mix(sock, '#2a1a3a', .3) if far else sock, (x2, y2+1, 10, k.get('sockh', 0) or .01))])
        shape(); p.ink(2.6)
    leg(48-bl*.35, ph+math.pi*.5, True); leg(54+bl*.55, ph+math.pi*1.5, True)
    k['tail'](p, f, 50-bl, by-4)
    def body(): p.ell(54, by, bl+3, 17.5)
    body(); p.paint(col, (54, by, bl+4)); p.clip_blob(body, [(belly, (57, by+17, bl*.85, 10))] + [(cc, (x, by+y, a, b)) for cc, x, y, a, b in k.get('spots', [])]); body(); p.ink(2.6)
    if 'coat' in k: k['coat'](p, f, by)
    leg(43-bl*.35, ph+math.pi*1.5, False); leg(59+bl*.55, ph+math.pi*.5, False)
    hx, hy = k.get('head', (79, 54)); hy += [0, -1.4, .6, -1.4][f]; k['face'](p, f, hx, hy)

def head(p, x, y, rx, ry, col, blobs=()):
    s = lambda: p.ell(x, y, rx, ry); s(); p.paint(col, (x, y, rx)); p.clip_blob(s, blobs); s(); p.ink(2.6)
def ear(p, x, y, w, h, lean, col, inner):
    c = p.c
    for sc, cc, ln in ((1, col, 2.6), (.52, inner, 0)):
        W, H, yy = w*sc, h*sc, y+(0 if sc == 1 else 1)
        c.move_to(x-W, yy); c.curve_to(x-W*.9, yy-H*.6, x+lean*sc-W*.35, yy-H, x+lean*sc, yy-H); c.curve_to(x+lean*sc+W*.35, yy-H, x+W*.95, yy-H*.55, x+W, yy); c.close_path()
        if ln: p.paint(cc, (x, y-h*.4, h))
        else: p.flat(cc)
def tail_up(col, tip=None, w=9, curl=1.0):
    def d(p, f, x, y):
        c = p.c; s = math.sin(f*math.pi/2)*5; pts = (x+6, y, x-14, y-4, x-20*curl+s, y-22, x-9+s, y-37)
        for ww, cc in ((w+5, p.line), (w, col)): c.move_to(*pts[:2]); c.curve_to(*pts[2:]); p.ink(ww, cc)
        if tip: c.move_to(x-13.5+s, y-29); c.curve_to(x-12.5+s, y-32, x-11+s, y-35, x-9+s, y-37); p.ink(w, tip)
    return d
def tail_fluffy(col, tip, rings=None):
    def d(p, f, x, y):
        c = p.c; s = math.sin(f*math.pi/2)*4
        def sh(): c.move_to(x+8, y-4); c.curve_to(x-8, y-6, x-14+s, y-30, x-26+s, y-28); c.curve_to(x-38+s, y-24, x-32+s, y+2, x-12, y+8); c.curve_to(x-2, y+10, x+8, y+6, x+8, y-4); c.close_path()
        sh(); p.paint(col, (x-14, y-8, 24)); p.clip_blob(sh, [(tip, (x-29+s, y-24, 9, 10))] + ([(rings, (x-20+s*.6, y-10, 3, 20, .7)), (rings, (x-8, y-2, 3, 20, .5))] if rings else [])); sh(); p.ink(2.6)
    return d
def stub(col):
    def d(p, f, x, y): p.ell(x+1, y-6+math.sin(f*math.pi/2)*1.5, 7, 6); p.paint(col, (x, y-6, 7))
    return d

def cat(col, belly, iris, blobs=(), spots=(), inner='#f4a6b4', scarf=None):
    def face(p, f, x, y):
        ear(p, x-15, y-15, 10, 22, -4, col, inner); ear(p, x+13, y-17, 10, 22, 4, col, inner)
        head(p, x, y, 27, 23, col, [(cc, (x+a, y+b, w, h)) for cc, a, b, w, h in blobs] + [(belly, (x+10, y+14, 14, 10))])
        eye(p, x-3, y, 6.6, iris, f == 3); eye(p, x+17, y, 6.2, iris, f == 3); p.ell(x+9, y+6.6, 2.2, 1.6); p.flat('#e2748a'); smile(p, x+9, y+8.2); cheek(p, x-9, y+9); cheek(p, x+22, y+8)
        for s in (-1, 1):
            for i in (0, 1): p.c.move_to(x+9+s*13, y+7+i*3.4); p.c.line_to(x+9+s*24, y+5+i*5.4); p.ink(1)
        if scarf:
            c = p.c; c.move_to(x-20, y+17); c.curve_to(x-6, y+28, x+10, y+28, x+20, y+17); c.line_to(x+19, y+24); c.curve_to(x+8, y+34, x-8, y+34, x-20, y+24); c.close_path(); p.paint(scarf, (x, y+24, 18)); w = math.sin(f*math.pi/2)*3
            c.move_to(x-17, y+22); c.curve_to(x-28, y+20+w, x-34, y+28, x-42, y+22+w); c.line_to(x-40, y+32+w); c.curve_to(x-32, y+36, x-26, y+30, x-14, y+30); c.close_path(); p.paint(scarf, (x-28, y+26, 14))
    return dict(col=col, belly=belly, spots=spots, sock=belly, sockh=6, tail=tail_up(col), face=face)

def corgi_face(p, f, x, y):
    ear(p, x-14, y-13, 10, 25, -5, '#e8913c', '#f7c1a6'); ear(p, x+12, y-15, 10, 25, 5, '#e8913c', '#f7c1a6'); W = '#fff6ea'
    head(p, x, y, 26, 22, '#e8913c', [(W, (x+9, y+13, 17, 13)), (W, (x+8, y-10, 4.6, 16))])
    eye(p, x-2, y, 5.6, '#4a2a14', f == 3); eye(p, x+18, y, 5.2, '#4a2a14', f == 3); p.ell(x+11, y+6, 3.8, 2.8); p.flat('#2a1a1e')
    p.ell(x+11, y+14.5, 3.4, 5); p.flat('#f07a8c'); smile(p, x+11, y+9.6, 1.2); cheek(p, x-9, y+9)
def capy_face(p, f, x, y):
    C = '#b07a4c'
    for d in (-12, 8): p.ell(x+d, y-17, 5.4, 5); p.paint(C, (x+d, y-17, 6))
    c = p.c
    def sh(): c.move_to(x-23, y); c.curve_to(x-24, y-20, x-6, y-22, x+6, y-20); c.curve_to(x+22, y-17, x+30, y-8, x+29, y+6); c.curve_to(x+28, y+18, x+12, y+19, x, y+18); c.curve_to(x-14, y+18, x-23, y+12, x-23, y); c.close_path()
    sh(); p.paint(C, (x+2, y, 28)); p.clip_blob(sh, [('#7e5434', (x+28, y+4, 11, 13))]); sh(); p.ink(2.6)
    c.move_to(x-5, y-4); c.line_to(x+4, y-4); p.ink(2.8); p.ell(x+25, y-3, 1.6, 2.2); p.flat('#3a2418'); c.move_to(x+16, y+10); c.curve_to(x+19, y+13, x+23, y+13, x+26, y+10); p.ink(1.8); cheek(p, x-3, y+5)
    oy = y-29+[0, 1, 0, -1][f]; p.ell(x-1, oy, 8.6, 8); p.paint('#f59a23', (x-1, oy, 9)); p.ell(x+4, oy-8.5, 5, 2.4, -.4); p.paint('#5aa04a', (x+4, oy-8, 5), 1.6)
def panda_face(p, f, x, y):
    R, W, K = '#c4532a', '#fff3e4', '#3a1f1c'
    for d in (-17, 14): p.ell(x+d, y-15, 8.6, 8.6); p.paint(W, (x+d, y-15, 9)); p.ell(x+d, y-14, 4.6, 4.8); p.flat(K)
    head(p, x, y, 27, 22, R, [(W, (x+9, y+13, 14, 9)), (W, (x-7, y-8, 7, 4.4)), (W, (x+20, y-8, 6.4, 4.4)), (W, (x-22, y+6, 8, 9)), ('#8a3418', (x-5, y+10, 4, 9)), ('#8a3418', (x+20, y+10, 3.6, 9))])
    eye(p, x-3, y+1, 5.4, '#2a1410', f == 3); eye(p, x+16, y+1, 5, '#2a1410', f == 3); p.ell(x+8, y+7, 3.2, 2.4); p.flat(K); smile(p, x+8, y+10)
def hedgehog(p, f, k):
    c = p.c; bob = [0, -2, 0, -2][f]; y = 88+bob
    for i, x in enumerate((44, 58, 74, 86)): a = f*math.pi/2+i*math.pi*.5; p.ell(x+math.sin(a)*5, 112-max(0, math.cos(a))*4, 7, 5); p.paint('#e8c39a', (x, 110, 7))
    def spikes(r, n, a0, a1, amp):
        for i in range(n*2+1): a = a0+(a1-a0)*i/(n*2); R = r+(amp if i % 2 else 0); q = (58+math.cos(a)*R*1.12, y+2+math.sin(a)*R*.95); (c.line_to if i else c.move_to)(*q)
        c.close_path()
    spikes(33, 13, math.pi*.86, math.pi*1.98, 9); p.paint('#6a4a3c', (56, y-6, 42)); spikes(23, 10, math.pi*.95, math.pi*1.9, 7); p.flat('#8c6650', .9); spikes(13, 7, math.pi, math.pi*1.86, 6); p.flat('#ab8468', .8)
    def sh(): c.move_to(66, y-18); c.curve_to(84, y-24, 98, y-8, 109, y+3); c.curve_to(112, y+7, 108, y+10, 103, y+11); c.curve_to(92, y+22, 48, y+24, 38, y+15); c.curve_to(52, y+8, 60, y, 66, y-18); c.close_path()
    sh(); p.paint('#f2d3ac', (80, y+2, 34)); p.ell(75, y-15, 7, 7.4); p.paint('#e8b98e', (75, y-15, 8)); eye(p, 88, y-3, 5.8, '#2a1a14', f == 3); p.ell(109, y+3, 4, 3.6); p.flat('#2a1a1e'); smile(p, 97, y+9.4); cheek(p, 82, y+7)
    p.ell(48, y-31, 7.6, 7); p.paint('#d8402f', (48, y-31, 8)); c.move_to(48, y-37); c.curve_to(48, y-41, 50, y-43, 52, y-44); p.ink(2); p.ell(56, y-41, 4.4, 2.2, -.3); p.flat('#5aa04a')
def penguin(p, f, k):
    c = p.c; t = [-.09, 0, .09, 0][f]; bob = [0, -3, 0, -3][f]
    for i, x in enumerate((54, 74)): p.ell(x+(4 if (f//2 == i) else -2), 114-(4 if f == 1+2*i else 0), 9, 4.6); p.paint('#f5a02c', (x, 112, 9))
    c.save(); c.translate(64, 112); c.rotate(t); c.translate(-64, -112+bob); N = '#2f4562'
    p.ell(39, 82, 7, 19, .5+t*3); p.paint(N, (39, 82, 18)); s = lambda: p.ell(64, 72, 29, 41); s(); p.paint(N, (64, 70, 42)); p.clip_blob(s, [('#fbf7f0', (72, 84, 21, 31)), ('#fbf7f0', (66, 54, 12, 13)), ('#fbf7f0', (83, 54, 11, 13))]); s(); p.ink(2.6)
    eye(p, 66, 55, 5.6, '#1a2436', f == 3); eye(p, 85, 55, 5.2, '#1a2436', f == 3); c.move_to(70, 62); c.curve_to(76, 58, 84, 59, 88, 63); c.curve_to(83, 69, 74, 69, 70, 62); c.close_path(); p.paint('#f5a02c', (78, 63, 9), 2); cheek(p, 60, 65); cheek(p, 90, 64)
    p.ell(58, 86, 6.4, 18, -.5+t*3); p.paint(mix(N, '#ffffff', .08), (58, 84, 18)); c.move_to(40, 72); c.curve_to(52, 82, 76, 82, 90, 71); c.line_to(90, 79); c.curve_to(76, 90, 50, 90, 39, 80); c.close_path(); p.paint('#d9473f', (64, 78, 26)); c.move_to(44, 80); c.line_to(34, 98+t*30); c.line_to(45, 101+t*30); c.line_to(54, 84); c.close_path(); p.paint('#d9473f', (44, 90, 12)); c.restore()
def duck(p, f, k):
    c = p.c; bob = [0, -2.6, 0, -2.6][f]; y = 88+bob; Y = '#ffd34a'
    for i, x in enumerate((50, 64)):
        a = f*math.pi/2+i*math.pi; X, yy = x+math.sin(a)*9, 114-max(0, math.cos(a))*5; c.move_to(x, y+14); c.line_to(X, yy-3); p.ink(4.6); c.move_to(x, y+14); c.line_to(X, yy-3); p.ink(2, '#f08c28'); p.ell(X+4, yy, 7.6, 3.4); p.paint('#f08c28', (X+4, yy, 7), 2)
    c.move_to(20, y-14); c.curve_to(26, y+26, 80, y+28, 86, y+2); c.curve_to(88, y-14, 70, y-18, 58, y-10); c.curve_to(44, y-2, 32, y-4, 20, y-14); c.close_path(); p.paint(Y, (54, y+2, 34)); head(p, 78, y-30, 21, 20, Y)
    c.move_to(74, y-49); c.curve_to(70, y-57, 78, y-60, 80, y-56); c.curve_to(82, y-60, 88, y-57, 83, y-49); p.ink(2.4); c.move_to(93, y-31); c.curve_to(102, y-35, 112, y-30, 112, y-26); c.curve_to(106, y-20, 96, y-20, 92, y-23); c.close_path(); p.paint('#f08c28', (102, y-27, 11)); c.move_to(95, y-26.5); c.line_to(109, y-26.5); p.ink(1.5)
    eye(p, 84, y-34, 5.8, '#2a1a14', f == 3); cheek(p, 78, y-23); w = [0, 5, 0, -3][f]; c.move_to(34, y-2); c.curve_to(44, y-10-w, 62, y-8, 66, y); c.curve_to(62, y+14, 42, y+16, 34, y-2); c.close_path(); p.paint(mix(Y, '#f0a020', .25), (50, y+2, 18))
def axolotl_face(p, f, x, y):
    P = '#ffc0d0'; c = p.c
    for s, X in ((-1, x-20), (1, x+20)):
        for i, a in enumerate((-.75, -.1, .5)):
            w = math.sin(f*math.pi/2+i)*.12; q = a*s+w if s > 0 else math.pi-a+w; X2, Y2 = X+math.cos(q if s > 0 else math.pi-a+w)*19*1, y-4+math.sin(a+w)*19
            for W, cc in ((10, p.line), (5.6, '#f0628c')): c.move_to(X-s*4, y-2+i*3); c.line_to(X2, Y2); p.ink(W, cc)
    head(p, x, y, 28, 20, P, [('#ffe3ea', (x+6, y+14, 20, 9))]); eye(p, x-9, y-1, 5, '#3a1a2a', f == 3); eye(p, x+18, y-1, 5, '#3a1a2a', f == 3); c.move_to(x-3, y+6); c.curve_to(x+2, y+12, x+9, y+12, x+13, y+6); p.ink(2); cheek(p, x-15, y+7, '#ff6a8c'); cheek(p, x+23, y+7, '#ff6a8c')
def fin(col, edge):
    def d(p, f, x, y):
        c = p.c; s = math.sin(f*math.pi/2)*6; c.move_to(x+10, y-10); c.curve_to(x-8, y-24, x-24, y-22+s, x-34, y-8+s); c.curve_to(x-26, y+6+s, x-8, y+10, x+10, y+8); c.close_path(); p.paint(col, (x-10, y-4, 24), 2.6, edge)
    return d

K = '#2b2733'
ALL = {
 'cat-midnight': (quad, cat(K, '#3d3848', '#f2c230', scarf='#d9473f'), '#120f18'),
 'cat-calico': (quad, cat('#fbf3e6', '#ffffff', '#5a9a5a', [('#e8913c', -16, -14, 17, 15), ('#4a3a3a', 20, -16, 15, 13)], [('#e8913c', 40, -10, 13, 10), ('#4a3a3a', 66, -14, 10, 8)]), '#4a2f2a'),
 'cat-smoke': (quad, cat('#8b96a8', '#dfe5ee', '#4aa0d8', [('#6f7b8f', -2, -22, 4, 9), ('#6f7b8f', 8, -23, 3.4, 8), ('#6f7b8f', -12, -20, 3.4, 8)], [('#6f7b8f', 44, -14, 3.6, 12), ('#6f7b8f', 56, -15, 3.6, 12), ('#6f7b8f', 34, -12, 3.4, 11)]), '#2c3140'),
 'corgi': (quad, dict(col='#e8913c', belly='#fff6ea', sock='#fff6ea', sockh=8, leg=11, long=29, tail=stub('#e8913c'), face=corgi_face, head=(80, 57)), '#4a2a1a'),
 'capybara': (quad, dict(col='#b07a4c', belly='#c89a6c', sock='#7e5434', sockh=5, leg=12, long=30, tail=stub('#b07a4c'), face=capy_face, head=(80, 62)), '#3a2418'),
 'red-panda': (quad, dict(col='#c4532a', belly='#3a1f1c', sock='#3a1f1c', sockh=16, leg=14, tail=tail_fluffy('#c4532a', '#8a3418', '#f0a870'), face=panda_face, head=(80, 56)), '#3a1714'),
 'axolotl': (quad, dict(col='#ffc0d0', belly='#ffe3ea', leg=9, long=28, tail=fin('#ffc0d0', '#f0789c'), face=axolotl_face, head=(80, 64)), '#8a3a58'),
 'hedgehog': (hedgehog, {}, '#3a261e'), 'penguin': (penguin, {}, '#141c2a'), 'duckling': (duck, {}, '#6a4210'),
}
if __name__ == '__main__':
    for name, (draw, k, line) in ALL.items():
        im = cairo.ImageSurface(cairo.FORMAT_ARGB32, 512, 128)
        for f in range(4):
            c = cairo.Context(im); c.rectangle(f*128, 0, 128, 128); c.clip(); c.translate(f*128+9, 7 if f < 3 else 2); c.scale(.93, .93); draw(Pen(c, line), f, k)
        im.write_to_png(str(OUT/f'{name}.png'))
    print(len(list(OUT.glob('*.png'))))
