// @ts-nocheck
// Made by tools/canh-port.py. Change design/mau50 instead.
import{KIT}from'./kit.js';
// Bộ nét: Antigravity, theo đề bài của Claude
(function () {
  var PI = Math.PI, TAU = PI * 2, TOP = -PI / 2;

  function cl(v, a, b) {
    var n = Number(v);
    if (!Number.isFinite(n)) return a;
    return n < a ? a : n > b ? b : n;
  }
  function cl01(v) { return cl(v, 0, 1); }
  function f(n) {
    if (!Number.isFinite(n)) return '0';
    var r = Math.round(n * 100) / 100;
    return r === 0 ? '0' : String(r);
  }
  function hsh(i, s) {
    var x = Math.sin((i + 1) * 127.1 + (s || 1) * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function normV(v) {
    if (!Array.isArray(v) || v.length === 0) return [0.5, 0.5];
    if (v.length === 1) return [cl01(v[0]), cl01(v[0])];
    var out = new Array(v.length);
    for (var i = 0; i < v.length; i++) out[i] = cl01(v[i]);
    return out;
  }
  function gx(i, n, w, pad) {
    pad = pad || 0;
    return n <= 1 ? w * 0.5 : pad + (i / (n - 1)) * (w - pad * 2);
  }
  function gy(val, h, pad) {
    pad = pad || 0;
    return pad + (1 - cl01(val)) * (h - pad * 2);
  }
  function P(d, attrs) {
    return d ? '<path d="' + d + '" ' + attrs + '/>' : '';
  }

  // Basic compound path primitives
  function pLine(x1, y1, x2, y2) {
    return 'M' + f(x1) + ',' + f(y1) + 'L' + f(x2) + ',' + f(y2);
  }
  function pRect(x, y, w, h) {
    if (w <= 0.05 || h <= 0.05) return '';
    return 'M' + f(x) + ',' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z';
  }
  function pDot(cx, cy, r) {
    if (r <= 0.05) return '';
    return 'M' + f(cx - r) + ',' + f(cy) +
      'a' + f(r) + ',' + f(r) + ' 0 1,0 ' + f(r * 2) + ',0' +
      'a' + f(r) + ',' + f(r) + ' 0 1,0 ' + f(-r * 2) + ',0';
  }
  function pCircleStroke(cx, cy, r) {
    if (r <= 0.05) return '';
    return 'M' + f(cx - r) + ',' + f(cy) +
      'A' + f(r) + ',' + f(r) + ' 0 1,1 ' + f(cx + r) + ',' + f(cy) +
      'A' + f(r) + ',' + f(r) + ' 0 1,1 ' + f(cx - r) + ',' + f(cy);
  }
  function arcD(r, a0, a1, cx, cy) {
    cx = cx || 0; cy = cy || 0;
    var da = a1 - a0;
    if (Math.abs(da) < 0.002 || r <= 0.05) return '';
    if (Math.abs(da) >= TAU - 0.004) {
      var am = a0 + PI;
      return 'M' + f(cx + Math.cos(a0) * r) + ',' + f(cy + Math.sin(a0) * r) +
        'A' + f(r) + ',' + f(r) + ' 0 1,1 ' + f(cx + Math.cos(am) * r) + ',' + f(cy + Math.sin(am) * r) +
        'A' + f(r) + ',' + f(r) + ' 0 1,1 ' + f(cx + Math.cos(a0) * r) + ',' + f(cy + Math.sin(a0) * r);
    }
    var lg = Math.abs(da) > PI ? 1 : 0;
    var sw = da >= 0 ? 1 : 0;
    return 'M' + f(cx + Math.cos(a0) * r) + ',' + f(cy + Math.sin(a0) * r) +
      'A' + f(r) + ',' + f(r) + ' 0 ' + lg + ',' + sw + ' ' +
      f(cx + Math.cos(a1) * r) + ',' + f(cy + Math.sin(a1) * r);
  }
  function pStar4(cx, cy, r, ri) {
    if (r <= 0.1) return '';
    var k = ri !== undefined ? ri : r * 0.24;
    return 'M' + f(cx) + ',' + f(cy - r) +
      'Q' + f(cx + k * 0.35) + ',' + f(cy - k * 0.35) + ' ' + f(cx + r) + ',' + f(cy) +
      'Q' + f(cx + k * 0.35) + ',' + f(cy + k * 0.35) + ' ' + f(cx) + ',' + f(cy + r) +
      'Q' + f(cx - k * 0.35) + ',' + f(cy + k * 0.35) + ' ' + f(cx - r) + ',' + f(cy) +
      'Q' + f(cx - k * 0.35) + ',' + f(cy - k * 0.35) + ' ' + f(cx) + ',' + f(cy - r) + 'Z';
  }
  function pHexCrystal(cx, cy, r, rot) {
    if (r <= 0.2) return '';
    rot = rot || 0;
    var d = '';
    for (var i = 0; i < 6; i++) {
      var a = rot + i * PI / 3;
      d += (i === 0 ? 'M' : 'L') + f(cx + Math.cos(a) * r) + ',' + f(cy + Math.sin(a) * r);
    }
    return d + 'Z';
  }
  function pSparkStreak(cx, cy, len, wid, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var hx = cx + ca * len * 0.58, hy = cy + sa * len * 0.58;
    var tx = cx - ca * len * 0.42, ty = cy - sa * len * 0.42;
    var sx = cx + ca * len * 0.12, sy = cy + sa * len * 0.12;
    var nx = -sa * wid, ny = ca * wid;
    return 'M' + f(hx) + ',' + f(hy) +
      'Q' + f(sx + nx) + ',' + f(sy + ny) + ' ' + f(tx) + ',' + f(ty) +
      'Q' + f(sx - nx) + ',' + f(sy - ny) + ' ' + f(hx) + ',' + f(hy) + 'Z';
  }
  // Tilted 5-round-petal flower seen at an angle (foreshortened ellipse of 5 rounded petals)
  function pTiltFlower(cx, cy, rx, ry, rot) {
    rot = rot || 0;
    var cr = Math.cos(rot), sr = Math.sin(rot);
    var d = '';
    for (var i = 0; i < 5; i++) {
      var a = TOP + i * TAU / 5 + 0.18;
      var aL = a - 0.52, aR = a + 0.52;
      var lx1 = Math.cos(aL) * rx * 0.85, ly1 = Math.sin(aL) * ry * 0.85;
      var lx2 = Math.cos(a) * rx, ly2 = Math.sin(a) * ry;
      var lx3 = Math.cos(aR) * rx * 0.85, ly3 = Math.sin(aR) * ry * 0.85;
      var px1 = cx + lx1 * cr - ly1 * sr, py1 = cy + lx1 * sr + ly1 * cr;
      var px2 = cx + lx2 * cr - ly2 * sr, py2 = cy + lx2 * sr + ly2 * cr;
      var px3 = cx + lx3 * cr - ly3 * sr, py3 = cy + lx3 * sr + ly3 * cr;
      d += 'M' + f(cx) + ',' + f(cy) +
        'Q' + f(px1) + ',' + f(py1) + ' ' + f(px2) + ',' + f(py2) +
        'Q' + f(px3) + ',' + f(py3) + ' ' + f(cx) + ',' + f(cy) + 'Z';
    }
    return d;
  }
  // Simple V-shaped seagull
  function pGull(cx, cy, span, dip) {
    dip = dip !== undefined ? dip : span * 0.34;
    return 'M' + f(cx - span) + ',' + f(cy + dip * 0.35) +
      'Q' + f(cx - span * 0.45) + ',' + f(cy - dip * 0.75) + ' ' + f(cx) + ',' + f(cy + dip * 0.5) +
      'Q' + f(cx + span * 0.45) + ',' + f(cy - dip * 0.75) + ' ' + f(cx + span) + ',' + f(cy + dip * 0.35);
  }
  // Outstretched-wing crow silhouette (simple dark flying bird shape)
  function pCrow(cx, cy, sc, ang) {
    ang = ang || 0;
    var ca = Math.cos(ang), sa = Math.sin(ang);
    function pt(lx, ly) {
      return f(cx + lx * ca - ly * sa) + ',' + f(cy + lx * sa + ly * ca);
    }
    return 'M' + pt(0, -0.35 * sc) +
      'Q' + pt(-0.75 * sc, -1.15 * sc) + ' ' + pt(-2.25 * sc, -0.55 * sc) +
      'Q' + pt(-1.35 * sc, -0.15 * sc) + ' ' + pt(-0.55 * sc, 0.25 * sc) +
      'L' + pt(-0.22 * sc, 0.72 * sc) + 'L' + pt(0, 0.45 * sc) + 'L' + pt(0.22 * sc, 0.72 * sc) +
      'L' + pt(0.55 * sc, 0.25 * sc) +
      'Q' + pt(1.35 * sc, -0.15 * sc) + ' ' + pt(2.25 * sc, -0.55 * sc) +
      'Q' + pt(0.75 * sc, -1.15 * sc) + ' ' + pt(0, -0.35 * sc) + 'Z';
  }
  // Drifting curved feather
  function pFeather(cx, cy, len, wid, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang);
    function pt(lx, ly) {
      return f(cx + lx * ca - ly * sa) + ',' + f(cy + lx * sa + ly * ca);
    }
    return 'M' + pt(-len * 0.5, 0.1 * wid) +
      'Q' + pt(-len * 0.05, -wid) + ' ' + pt(len * 0.5, -0.15 * wid) +
      'Q' + pt(len * 0.1, wid * 0.85) + ' ' + pt(-len * 0.5, 0.1 * wid) + 'Z';
  }
  // Upright diamond spearhead + shaft
  function pSpear(x, yTop, yBot, hw, hh) {
    var tip = 'M' + f(x) + ',' + f(yTop) +
      'L' + f(x + hw) + ',' + f(yTop + hh * 0.62) +
      'L' + f(x) + ',' + f(yTop + hh) +
      'L' + f(x - hw) + ',' + f(yTop + hh * 0.62) + 'Z';
    var shaft = yBot > yTop + hh ? pLine(x, yTop + hh * 0.88, x, yBot) : '';
    return { tip: tip, shaft: shaft };
  }
  // Distant outstretched-wing silhouette (swept soaring wings seen from afar, non-humanoid)
  function pWingSilhouette(cx, cy, sc, tilt) {
    tilt = tilt || 0;
    var ca = Math.cos(tilt), sa = Math.sin(tilt);
    function pt(lx, ly) {
      return f(cx + lx * ca - ly * sa) + ',' + f(cy + lx * sa + ly * ca);
    }
    return 'M' + pt(0, -0.25 * sc) +
      'C' + pt(-0.65 * sc, -1.35 * sc) + ' ' + pt(-1.85 * sc, -1.25 * sc) + ' ' + pt(-2.55 * sc, -0.25 * sc) +
      'Q' + pt(-1.45 * sc, -0.35 * sc) + ' ' + pt(-0.55 * sc, 0.35 * sc) +
      'L' + pt(0, 0.72 * sc) +
      'L' + pt(0.55 * sc, 0.35 * sc) +
      'Q' + pt(1.45 * sc, -0.35 * sc) + ' ' + pt(2.55 * sc, -0.25 * sc) +
      'C' + pt(1.85 * sc, -1.25 * sc) + ' ' + pt(0.65 * sc, -1.35 * sc) + ' ' + pt(0, -0.25 * sc) + 'Z';
  }
  // Miniature 8-spoked wheel with 8 tip spheres
  function pWheel8(cx, cy, rOuter) {
    var rRim = rOuter * 0.66, rHub = rOuter * 0.22, rOrb = rOuter * 0.145;
    var rim = pCircleStroke(cx, cy, rRim) + pCircleStroke(cx, cy, rHub);
    var spokes = '', orbs = '';
    for (var i = 0; i < 8; i++) {
      var a = TOP + i * TAU / 8;
      var ca = Math.cos(a), sa = Math.sin(a);
      spokes += pLine(cx + ca * rHub, cy + sa * rHub, cx + ca * (rOuter - rOrb * 1.1), cy + sa * (rOuter - rOrb * 1.1));
      orbs += pDot(cx + ca * (rOuter - rOrb), cy + sa * (rOuter - rOrb), rOrb);
    }
    return { rim: rim, spokes: spokes, orbs: orbs };
  }
  // Ragged ink crescent moon path (center cx, cy, outer radius R, opening angle)
  function pRaggedCrescent(cx, cy, R, openAng, seed) {
    var steps = 22;
    var aStart = openAng + 0.58;
    var aEnd = openAng + TAU - 0.58;
    var d = '';
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var a = aStart + (aEnd - aStart) * t;
      var taper = Math.sin(t * PI);
      var jag = (hsh(i * 3, seed || 72) - 0.38) * 0.16 * R * taper;
      var rr = cl(R * 0.92 + jag, R * 0.4, R);
      d += (i === 0 ? 'M' : 'L') + f(cx + Math.cos(a) * rr) + ',' + f(cy + Math.sin(a) * rr);
    }
    for (var j = steps; j >= 0; j--) {
      var t2 = j / steps;
      var a2 = aStart + (aEnd - aStart) * t2;
      var bell = Math.sin(t2 * PI);
      var thickness = R * (0.04 + 0.34 * bell * bell);
      var jag2 = (hsh(j * 5 + 17, seed || 72) - 0.5) * 0.06 * R * bell;
      var rIn = Math.max(R * 0.35, R * 0.9 - thickness + jag2);
      d += 'L' + f(cx + Math.cos(a2) * rIn) + ',' + f(cy + Math.sin(a2) * rIn);
    }
    return d + 'Z';
  }

  // =========================================================================
  // 64 — Bánh xe tám nan: bánh xe tám nan có tám quả cầu ở đầu nan; lông trắng quét thành vệt cọ khô
  // =========================================================================
  KIT['64'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = Math.min(h * 0.45, 9), x0 = pad, x1 = w - pad;
      var span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      var bgTrack = '', bgOrbs = '', dryFine = '', dryMain = '', litOrbs = '';
      // Faint dry-brush track lines + 8 wheel-spoke bead stations
      for (var k = -1; k <= 1; k++) {
        var yy = cl(cy + k * h * 0.22, 1, h - 1);
        bgTrack += pLine(x0, yy, x1, yy);
      }
      var orbR = cl(h * 0.14, 1.3, 3.2);
      for (var i = 0; i < 8; i++) {
        var t = (i + 0.5) / 8;
        var sx = x0 + span * t;
        var isLit = t <= p && p > 0.005;
        var stem = pLine(sx, cl(cy - h * 0.34, 1, h - 1), sx, cl(cy + h * 0.34, 1, h - 1));
        if (isLit) {
          dryFine += stem;
          litOrbs += pDot(sx, cl(cy - h * 0.34, orbR, h - orbR), orbR) + pDot(sx, cl(cy + h * 0.34, orbR, h - orbR), orbR);
        } else {
          bgTrack += stem;
          bgOrbs += pDot(sx, cl(cy - h * 0.34, orbR, h - orbR), orbR * 0.85) + pDot(sx, cl(cy + h * 0.34, orbR, h - orbR), orbR * 0.85);
        }
      }
      // Swept dry-brush white fur streaks filling 0..p
      if (p > 0.005) {
        for (var b = 0; b < 5; b++) {
          var off = (b - 2) * h * 0.13;
          var segStart = x0 + hsh(b, 64) * Math.min(10, (px - x0) * 0.15);
          var segEnd = cl(px - hsh(b + 7, 64) * Math.min(8, (px - x0) * 0.18), segStart, px);
          var yA = cl(cy + off, 1, h - 1);
          var yM = cl(cy + off + (hsh(b + 3, 64) - 0.5) * h * 0.14, 1, h - 1);
          var yB = cl(cy + off * 0.55, 1, h - 1);
          var curve = 'M' + f(segStart) + ',' + f(yA) + 'Q' + f((segStart + segEnd) * 0.5) + ',' + f(yM) + ' ' + f(segEnd) + ',' + f(yB);
          if (b % 2 === 0) dryMain += curve;
          else dryFine += curve;
        }
      }
      // Miniature rolling 8-spoked wheel marker at tip
      var wr = cl(h * 0.44, 3.2, 11);
      var wx = cl(px, wr + 0.5, w - wr - 0.5);
      var wh = pWheel8(wx, cy, wr);
      var out = P(bgTrack, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.25" stroke-width="0.9" stroke-dasharray="6,3"') +
        P(bgOrbs, 'fill="' + c.dim + '" fill-opacity="0.3"') +
        P(dryFine, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.72" stroke-width="' + f(Math.max(0.9, h * 0.08)) + '" stroke-linecap="round"') +
        P(dryMain, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.92" stroke-width="' + f(Math.max(1.3, h * 0.13)) + '" stroke-linecap="round"') +
        P(litOrbs, 'fill="' + c.acc + '" fill-opacity="0.95"');
      if (p > 0.005) {
        out += P(wh.rim + wh.spokes, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.9, wr * 0.14)) + '"') +
          P(wh.orbs, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.5"');
      } else {
        out += P(wh.rim + wh.spokes, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="0.9"') +
          P(wh.orbs, 'fill="' + c.dim + '" fill-opacity="0.4"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rIn = r * 0.67, rMid = r * 0.77, rTip = r * 0.90, rOrb = r * 0.056;
      var bgRim = pCircleStroke(0, 0, rMid) + pCircleStroke(0, 0, rIn);
      var bgSpokes = '', bgOrbs = '', litSpokes = '', litOrbs = '', bristles = '';
      for (var i = 0; i < 8; i++) {
        var frac = i / 8;
        var a = TOP + frac * TAU;
        var ca = Math.cos(a), sa = Math.sin(a);
        var sp = pLine(ca * rIn, sa * rIn, ca * (rTip - rOrb * 0.6), sa * (rTip - rOrb * 0.6));
        var orb = pDot(ca * rTip, sa * rTip, rOrb);
        var active = p > 0.005 && (frac <= p + 0.001 || (p >= 0.995));
        if (active) {
          litSpokes += sp;
          litOrbs += orb;
        } else {
          bgSpokes += sp;
          bgOrbs += orb;
        }
      }
      var litArc = '';
      if (p > 0.005) {
        var aEnd = TOP + p * TAU;
        litArc = arcD(rMid, TOP, aEnd);
        // Dry-brush pale fur strokes sweeping along active arc
        for (var k = 0; k < 4; k++) {
          var rk = cl(rIn + (rTip - rIn - rOrb) * (0.18 + k * 0.24), r * 0.66, r * 0.93);
          var off0 = hsh(k, 64) * 0.12 * p * TAU;
          var off1 = hsh(k + 5, 64) * 0.09 * p * TAU;
          if (p * TAU - off0 - off1 > 0.04) {
            bristles += arcD(rk, TOP + off0, aEnd - off1);
          }
        }
      }
      return P(bgRim + bgSpokes, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.26" stroke-width="' + f(Math.max(1, r * 0.024)) + '"') +
        P(bgOrbs, 'fill="' + c.dim + '" fill-opacity="0.26"') +
        P(bristles, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.58" stroke-width="' + f(Math.max(0.8, r * 0.018)) + '" stroke-dasharray="8,3,3,2" stroke-linecap="round"') +
        P(litArc, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.8, r * 0.048)) + '" stroke-linecap="round"') +
        P(litSpokes, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.5, r * 0.036)) + '" stroke-linecap="round"') +
        P(litOrbs, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.7, r * 0.015)) + '"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var base = '', main = '', fine = '', orbs = '';
      var orbR = cl(step * 0.2, 1.1, 2.8);
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(2, arr[i] * (h - orbR * 2 - 2));
        var yTop = cl(h - bh, orbR + 1, h - 1);
        var bend = (hsh(i, 64) - 0.5) * Math.min(step * 0.45, 5);
        // Dry-brush pale fur tuft (3 fanned bristle strokes)
        main += 'M' + f(cx) + ',' + f(h) + 'Q' + f(cl(cx + bend, 0.5, w - 0.5)) + ',' + f(h - bh * 0.55) + ' ' + f(cl(cx + bend * 0.4, 0.5, w - 0.5)) + ',' + f(yTop);
        var spread = Math.min(step * 0.28, 3.2);
        fine += 'M' + f(cl(cx - spread, 0.5, w - 0.5)) + ',' + f(h) + 'Q' + f(cl(cx - spread * 0.5 + bend, 0.5, w - 0.5)) + ',' + f(h - bh * 0.48) + ' ' + f(cl(cx - spread * 0.35, 0.5, w - 0.5)) + ',' + f(cl(yTop + bh * 0.16, 1, h)) +
          'M' + f(cl(cx + spread, 0.5, w - 0.5)) + ',' + f(h) + 'Q' + f(cl(cx + spread * 0.5 + bend, 0.5, w - 0.5)) + ',' + f(h - bh * 0.45) + ' ' + f(cl(cx + spread * 0.4, 0.5, w - 0.5)) + ',' + f(cl(yTop + bh * 0.22, 1, h));
        base += pLine(cl(cx - step * 0.36, 0, w), h - 0.8, cl(cx + step * 0.36, 0, w), h - 0.8);
        if (arr[i] > 0.24) {
          orbs += pDot(cl(cx + bend * 0.4, orbR, w - orbR), yTop, orbR);
        }
      }
      return P(base, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="1.2"') +
        P(fine, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.48" stroke-width="0.9" stroke-linecap="round"') +
        P(main, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.9" stroke-width="' + f(cl(step * 0.22, 1.2, 2.8)) + '" stroke-linecap="round"') +
        P(orbs, 'fill="' + c.acc + '" fill-opacity="0.95"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var main = '', br1 = '', br2 = '', orbs = '', guides = '';
      for (var g = 1; g <= 2; g++) guides += pLine(0, h * g / 3, w, h * g / 3);
      var stride = Math.max(1, Math.floor(n / 8));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        var j1 = (hsh(i, 64) - 0.5) * 3.2;
        var j2 = (hsh(i + 19, 64) - 0.5) * 4.4;
        main += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        br1 += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y + 1.8 + j1, 1, h - 1));
        br2 += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y - 1.8 + j2, 1, h - 1));
        if (i % stride === 0 || i === n - 1) {
          orbs += pDot(x, y, 2.3);
        }
      }
      return P(guides, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.18" stroke-width="0.7" stroke-dasharray="5,4"') +
        P(br2, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.38" stroke-width="0.9" stroke-dasharray="8,3,2,2"') +
        P(br1, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.55" stroke-width="1.1" stroke-dasharray="12,3"') +
        P(main, 'fill="none" stroke="' + c.ink + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') +
        P(orbs, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.7"');
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var wh = pWheel8(cx, cy, R);
      if (!on) {
        return P(wh.rim + wh.spokes, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="' + f(Math.max(0.8, s * 0.055)) + '"') +
          P(wh.orbs, 'fill="' + c.dim + '" fill-opacity="0.32"');
      }
      var swish = arcD(R * 0.88, -PI * 0.85, -PI * 0.1, cx, cy) + arcD(R * 0.88, PI * 0.15, PI * 0.9, cx, cy);
      return P(swish, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.5" stroke-width="' + f(Math.max(0.8, s * 0.06)) + '" stroke-dasharray="4,2"') +
        P(wh.rim + wh.spokes, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, s * 0.085)) + '"') +
        P(wh.orbs, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.6"') +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(R * 0.18) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.37;
      var wh = pWheel8(cx, cy, R);
      var out = '';
      if (on) {
        out += P(wh.rim + wh.spokes, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.075)) + '"') +
          P(wh.orbs, 'fill="' + c.acc + '"') +
          '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(R * 0.22) + '" fill="' + c.ink + '"/>';
      } else {
        out += P(pCircleStroke(cx, cy, R * 0.65), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.38" stroke-width="0.9"') +
          P(wh.orbs, 'fill="' + c.dim + '" fill-opacity="0.22"');
      }
      if (today) {
        var frame = arcD(s * 0.45, -PI * 0.92, -PI * 0.08, cx, cy) + arcD(s * 0.45, PI * 0.08, PI * 0.92, cx, cy);
        out += P(frame, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="' + f(Math.max(1.2, s * 0.075)) + '" stroke-linecap="round"');
      }
      return out;
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.43;
      var wh = pWheel8(cx, cy, R * 0.88);
      var fur = '', furFine = '';
      for (var i = 0; i < 8; i++) {
        var a0 = i * TAU / 8 + 0.14;
        var rr = R * (0.91 + hsh(i, 64) * 0.08);
        var arc = arcD(rr, a0, a0 + 0.44, cx, cy);
        if (i % 2 === 0) fur += arc;
        else furFine += arc;
      }
      return P(furFine, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="' + f(s * 0.022) + '" stroke-linecap="round"') +
        P(fur, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.55" stroke-width="' + f(s * 0.032) + '" stroke-dasharray="10,3,4,2" stroke-linecap="round"') +
        P(wh.rim, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.042) + '"') +
        P(wh.spokes, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.028) + '"') +
        P(wh.orbs, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.8, s * 0.015)) + '"') +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(R * 0.14) + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var mx = w * 0.5, cy = 5;
      var wh = pWheel8(mx, cy, 4.4);
      var brush1 = 'M2,5Q' + f(w * 0.25) + ',3.2 ' + f(mx - 7) + ',5M' + f(mx + 7) + ',5Q' + f(w * 0.75) + ',6.8 ' + f(w - 2) + ',5';
      var brush2 = 'M' + f(w * 0.08) + ',6.6Q' + f(w * 0.28) + ',5.2 ' + f(mx - 8) + ',6.2M' + f(mx + 8) + ',3.8Q' + f(w * 0.72) + ',4.8 ' + f(w * 0.92) + ',3.4';
      return P(brush2, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="0.9" stroke-dasharray="9,3,3,2"') +
        P(brush1, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="1.4" stroke-linecap="round"') +
        P(wh.rim + wh.spokes, 'fill="none" stroke="' + c.ink + '" stroke-width="0.85"') +
        P(wh.orbs, 'fill="' + c.acc + '"');
    }
  };

  // =========================================================================
  // 65 — Kính tròn: tròng kính tròn gọng mảnh, vệt phản chiếu chéo, tinh thể băng; nét viền lệch ba lớp như tán sắc
  // =========================================================================
  KIT['65'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var r = Math.min(h * 0.42, 10), pad = 2.2;
      var x0 = pad, x1 = w - pad, y0 = pad, y1 = h - pad;
      var bw = Math.max(2, x1 - x0), bh = Math.max(2, y1 - y0), rr = Math.min(r, bh * 0.5);
      function capPath(dx, dy, len) {
        var rx = cl(x0 + dx, 0.4, w - 0.8), ry = cl(y0 + dy, 0.4, h - 0.8);
        var rw = cl(len, 1, w - rx - 0.4), rh = cl(bh, 1, h - ry - 0.4);
        var cr = Math.min(rr, rw * 0.48, rh * 0.48);
        return 'M' + f(rx + cr) + ',' + f(ry) + 'H' + f(rx + rw - cr) +
          'A' + f(cr) + ',' + f(cr) + ' 0 0,1 ' + f(rx + rw) + ',' + f(ry + cr) +
          'V' + f(ry + rh - cr) + 'A' + f(cr) + ',' + f(cr) + ' 0 0,1 ' + f(rx + rw - cr) + ',' + f(ry + rh) +
          'H' + f(rx + cr) + 'A' + f(cr) + ',' + f(cr) + ' 0 0,1 ' + f(rx) + ',' + f(ry + rh - cr) +
          'V' + f(ry + cr) + 'A' + f(cr) + ',' + f(cr) + ' 0 0,1 ' + f(rx + cr) + ',' + f(ry) + 'Z';
      }
      var shift = Math.min(1.5, h * 0.08);
      var out = P(capPath(-shift, 0, bw), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.34" stroke-width="0.8"') +
        P(capPath(shift, 0, bw), 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.26" stroke-width="0.8"') +
        P(capPath(0, 0, bw), 'fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="0.9"');
      if (p > 0.005) {
        var fw = bw * p;
        // 3-layer chromatic dispersion outline + glass fill
        out += P(capPath(-shift, -shift * 0.4, fw), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.65" stroke-width="0.95"') +
          P(capPath(shift, shift * 0.4, fw), 'fill="' + c.acc + '" fill-opacity="0.22" stroke="' + c.acc + '" stroke-opacity="0.88" stroke-width="1"') +
          P(capPath(0, 0, fw), 'fill="' + c.ink + '" fill-opacity="0.18" stroke="' + c.ink + '" stroke-width="1.1"');
        // Diagonal glass reflection streaks + ice crystal facets
        var refl = '', ice = '';
        var step = Math.max(18, bh * 1.4);
        for (var rx = x0 + 6; rx < x0 + fw - 4; rx += step) {
          var sx1 = cl(rx + bh * 0.55, x0 + 2, x0 + fw - 1.5);
          refl += pLine(rx, y1 - 1.5, sx1, y0 + 1.5);
          if (sx1 + 3 < x0 + fw - 2) {
            refl += pLine(rx + 3.2, y1 - 1.5, cl(sx1 + 3.2, x0 + 2, x0 + fw - 1.5), y0 + 1.5);
          }
        }
        var tipX = cl(x0 + fw - rr * 0.55, x0 + 3, x1 - 3);
        ice += pHexCrystal(tipX, h * 0.5, Math.min(bh * 0.34, 4.6), 0.25);
        out += P(refl, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.72" stroke-width="1.15" stroke-linecap="round"') +
          P(ice, 'fill="' + c.acc + '" fill-opacity="0.85" stroke="' + c.ink + '" stroke-width="0.7"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rMid = r * 0.80, rIn = r * 0.69, rOut = r * 0.91;
      var sh = cl(r * 0.022, 1, 2.4);
      // 3-layer chromatic offset eyeglass rims
      var out = P(pCircleStroke(-sh, 0, rMid), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="1"') +
        P(pCircleStroke(sh, 0, rMid), 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.22" stroke-width="1"') +
        P(pCircleStroke(0, 0, rMid), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.35" stroke-width="' + f(Math.max(1, r * 0.018)) + '"');
      if (p > 0.005) {
        var a1 = TOP + p * TAU;
        // Tri-chromatic dispersed progress arcs
        out += P(arcD(rMid, TOP, a1, -sh, -sh * 0.5), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.65" stroke-width="' + f(Math.max(1.2, r * 0.026)) + '"') +
          P(arcD(rMid, TOP, a1, sh, sh * 0.5), 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.9" stroke-width="' + f(Math.max(1.4, r * 0.03)) + '"') +
          P(arcD(rMid, TOP, a1, 0, 0), 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.6, r * 0.032)) + '" stroke-linecap="round"');
        // Diagonal glass reflections & ice crystals strictly in [0.66*r, 0.96*r]
        var refl = '', crystals = '';
        var nSeg = Math.max(2, Math.floor(p * 12));
        for (var i = 0; i < nSeg; i++) {
          var a = TOP + (i + 0.5) / 12 * TAU;
          if ((i + 0.5) / 12 > p) break;
          var xA = Math.cos(a - 0.06) * rIn, yA = Math.sin(a - 0.06) * rIn;
          var xB = Math.cos(a + 0.08) * rOut, yB = Math.sin(a + 0.08) * rOut;
          refl += pLine(xA, yA, xB, yB);
          if (i % 3 === 0) {
            crystals += pHexCrystal(Math.cos(a) * rMid, Math.sin(a) * rMid, r * 0.048, a);
          }
        }
        // Ice crystal at leading edge
        crystals += pHexCrystal(Math.cos(a1) * rMid, Math.sin(a1) * rMid, r * 0.062, a1);
        out += P(refl, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.62" stroke-width="1"') +
          P(crystals, 'fill="' + c.acc + '" fill-opacity="0.88" stroke="' + c.ink + '" stroke-width="0.7"');
      }
      return out;
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var bw = w / n, gap = Math.max(1.5, bw * 0.24), cw = Math.max(1.5, bw - gap);
      var sh = cl(bw * 0.09, 0.6, 1.5);
      var chL = '', chR = '', main = '', glare = '', ice = '';
      for (var i = 0; i < n; i++) {
        var x = i * bw + gap * 0.5;
        var bh = Math.max(2, arr[i] * (h - 2));
        var y = h - bh;
        var prism = 'M' + f(x + cw * 0.5) + ',' + f(y) +
          'L' + f(x + cw) + ',' + f(Math.min(h, y + cw * 0.65)) +
          'V' + f(h) + 'H' + f(x) + 'V' + f(Math.min(h, y + cw * 0.65)) + 'Z';
        main += prism;
        chL += pLine(cl(x - sh, 0, w), Math.min(h, y + cw * 0.65), cl(x - sh, 0, w), h);
        chR += pLine(cl(x + cw + sh, 0, w), Math.min(h, y + cw * 0.65), cl(x + cw + sh, 0, w), h);
        if (bh > cw * 1.4) {
          glare += pLine(x + cw * 0.15, cl(y + bh * 0.45, 0, h), x + cw * 0.85, cl(y + bh * 0.22, 0, h));
        }
        if (arr[i] > 0.55) {
          ice += pHexCrystal(x + cw * 0.5, cl(y + cw * 0.7, 2, h - 2), Math.min(cw * 0.36, 2.8), i * 0.4);
        }
      }
      return P(chL, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.55" stroke-width="0.9"') +
        P(chR, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.82" stroke-width="0.95"') +
        P(main, 'fill="' + c.acc + '" fill-opacity="0.22" stroke="' + c.ink + '" stroke-opacity="0.88" stroke-width="0.95"') +
        P(glare, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.72" stroke-width="0.9"') +
        P(ice, 'fill="' + c.ink + '" fill-opacity="0.8"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.12), sh = 1.6;
      var dDim = '', dAcc = '', dInk = '', ice = '', refl = '';
      var stride = Math.max(1, Math.floor(n / 6));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        var cmd = i === 0 ? 'M' : 'L';
        dDim += cmd + f(cl(x - sh, 0.5, w - 0.5)) + ',' + f(cl(y - sh * 0.6, 0.5, h - 0.5));
        dAcc += cmd + f(cl(x + sh, 0.5, w - 0.5)) + ',' + f(cl(y + sh * 0.6, 0.5, h - 0.5));
        dInk += cmd + f(x) + ',' + f(y);
        if (i % stride === 0 || i === n - 1) {
          ice += pHexCrystal(x, y, 2.8, i * 0.5);
          refl += pLine(cl(x - 3.5, 0, w), cl(y + 3.5, 0, h), cl(x + 3.5, 0, w), cl(y - 3.5, 0, h));
        }
      }
      return P(dDim, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.52" stroke-width="1.2"') +
        P(dAcc, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.78" stroke-width="1.35"') +
        P(dInk, 'fill="none" stroke="' + c.ink + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"') +
        P(refl, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.48" stroke-width="0.75"') +
        P(ice, 'fill="' + c.acc + '" fill-opacity="0.88" stroke="' + c.ink + '" stroke-width="0.65"');
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, r = s * 0.39, sh = s * 0.045;
      if (!on) {
        return P(pCircleStroke(cx - sh, cy, r), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.3" stroke-width="0.8"') +
          P(pCircleStroke(cx, cy, r), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.6" stroke-width="' + f(Math.max(0.9, s * 0.055)) + '"');
      }
      var refl = pLine(cx - r * 0.58, cy + r * 0.36, cx + r * 0.36, cy - r * 0.58) +
        pLine(cx - r * 0.22, cy + r * 0.58, cx + r * 0.58, cy - r * 0.22);
      return P(pCircleStroke(cx - sh, cy - sh * 0.5, r), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.65" stroke-width="1"') +
        P(pCircleStroke(cx + sh, cy + sh * 0.5, r), 'fill="' + c.acc + '" fill-opacity="0.26" stroke="' + c.acc + '" stroke-width="1.1"') +
        P(pCircleStroke(cx, cy, r), 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.1, s * 0.065)) + '"') +
        P(refl, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.85" stroke-width="' + f(Math.max(1, s * 0.065)) + '" stroke-linecap="round"') +
        P(pHexCrystal(cx, cy, r * 0.36, 0.3), 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.65"');
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5, r = s * 0.35, sh = s * 0.05;
      var out = '';
      if (on) {
        var refl = pLine(cx - r * 0.55, cy + r * 0.35, cx + r * 0.35, cy - r * 0.55);
        out += P(pCircleStroke(cx - sh, cy, r), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.6" stroke-width="0.9"') +
          P(pCircleStroke(cx + sh, cy, r), 'fill="' + c.acc + '" fill-opacity="0.34" stroke="' + c.acc + '" stroke-width="1"') +
          P(pCircleStroke(cx, cy, r), 'fill="none" stroke="' + c.ink + '" stroke-width="1.05"') +
          P(refl, 'fill="none" stroke="' + c.ink + '" stroke-width="1.15" stroke-linecap="round"') +
          P(pHexCrystal(cx + r * 0.2, cy + r * 0.2, r * 0.26, 0.2), 'fill="' + c.ink + '"');
      } else {
        out += P(pCircleStroke(cx, cy, r), 'fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-opacity="0.42" stroke-width="0.9"');
      }
      if (today) {
        var cr = s * 0.45;
        var diag = pLine(s * 0.1, s * 0.24, s * 0.24, s * 0.1) + pLine(s * 0.76, s * 0.9, s * 0.9, s * 0.76);
        out += P(pCircleStroke(cx, cy, cr), 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-opacity="0.88" stroke-width="1.1" stroke-dasharray="4,2.5"') +
          P(diag, 'fill="none" stroke="' + c.acc + '" stroke-width="1.1" stroke-linecap="round"');
      }
      return out;
    },
    disc: function (s, c) {
      // Pair of thin-rimmed round eyeglasses with 3-layer chromatic shift, diagonal glare, ice crystals
      var cy = s * 0.52, r = s * 0.205, lx = s * 0.275, rx = s * 0.725, sh = s * 0.016;
      var bridge = 'M' + f(lx + r) + ',' + f(cy - r * 0.1) + 'Q' + f(s * 0.5) + ',' + f(cy - r * 0.55) + ' ' + f(rx - r) + ',' + f(cy - r * 0.1) +
        pLine(s * 0.04, cy - r * 0.12, lx - r, cy - r * 0.08) +
        pLine(rx + r, cy - r * 0.08, s * 0.96, cy - r * 0.12);
      var lenses = pCircleStroke(lx, cy, r) + pCircleStroke(rx, cy, r);
      var lensesL = pCircleStroke(lx - sh, cy - sh * 0.6, r) + pCircleStroke(rx - sh, cy - sh * 0.6, r);
      var lensesR = pCircleStroke(lx + sh, cy + sh * 0.6, r) + pCircleStroke(rx + sh, cy + sh * 0.6, r);
      var refl = pLine(lx - r * 0.58, cy + r * 0.42, lx + r * 0.42, cy - r * 0.58) +
        pLine(lx - r * 0.18, cy + r * 0.62, lx + r * 0.62, cy - r * 0.18) +
        pLine(rx - r * 0.58, cy + r * 0.42, rx + r * 0.42, cy - r * 0.58) +
        pLine(rx - r * 0.18, cy + r * 0.62, rx + r * 0.62, cy - r * 0.18);
      var crystals = pHexCrystal(s * 0.5, s * 0.22, s * 0.075, 0.2) +
        pHexCrystal(s * 0.18, s * 0.82, s * 0.055, 0.6) +
        pHexCrystal(s * 0.82, s * 0.2, s * 0.05, 0.4) +
        pHexCrystal(s * 0.52, s * 0.82, s * 0.045, 0.9);
      return P(lensesL, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.6" stroke-width="' + f(s * 0.02) + '"') +
        P(lensesR, 'fill="' + c.acc + '" fill-opacity="0.22" stroke="' + c.acc + '" stroke-opacity="0.9" stroke-width="' + f(s * 0.022) + '"') +
        P(lenses + bridge, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.024) + '" stroke-linecap="round"') +
        P(refl, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="' + f(s * 0.025) + '" stroke-linecap="round"') +
        P(crystals, 'fill="' + c.acc + '" fill-opacity="0.72" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.7, s * 0.012)) + '"');
    },
    sep: function (w, c) {
      var mx = w * 0.5;
      var lineDim = pLine(3, 4.1, mx - 6, 4.1) + pLine(mx + 6, 4.1, w - 3, 4.1);
      var lineAcc = pLine(5, 5.9, mx - 6, 5.9) + pLine(mx + 6, 5.9, w - 5, 5.9);
      var lineInk = pLine(4, 5, mx - 4.4, 5) + pLine(mx + 4.4, 5, w - 4, 5);
      var lens = pCircleStroke(mx, 5, 3.8);
      var refl = pLine(mx - 2.2, 7, mx + 2.2, 3);
      var ice = pHexCrystal(w * 0.22, 5, 2.2, 0.2) + pHexCrystal(w * 0.78, 5, 2.2, 0.2);
      return P(lineDim, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.5" stroke-width="0.8"') +
        P(lineAcc, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.75" stroke-width="0.85"') +
        P(lineInk + lens, 'fill="none" stroke="' + c.ink + '" stroke-width="1"') +
        P(refl, 'fill="none" stroke="' + c.acc + '" stroke-width="1"') +
        P(ice, 'fill="' + c.acc + '" fill-opacity="0.8" stroke="' + c.ink + '" stroke-width="0.55"');
    }
  };

  // =========================================================================
  // 66 — Tàn lửa: tàn lửa bay rải theo gió, mỗi hạt là vệt ngắn nhọn đầu; vòng mống mắt có tia tỏa
  // =========================================================================
  KIT['66'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = Math.min(h * 0.45, 9), x0 = pad, x1 = w - pad;
      var span = Math.max(1, x1 - x0), px = x0 + span * p;
      // Wind trajectory lines
      var wind = 'M' + f(x0) + ',' + f(cy + h * 0.14) + 'Q' + f(w * 0.5) + ',' + f(cy - h * 0.2) + ' ' + f(x1) + ',' + f(cy + h * 0.08) +
        'M' + f(x0) + ',' + f(cy - h * 0.1) + 'Q' + f(w * 0.45) + ',' + f(cy + h * 0.18) + ' ' + f(x1) + ',' + f(cy - h * 0.14);
      var dimSparks = '', accSparks = '', inkSparks = '';
      var count = Math.min(34, Math.max(14, Math.floor(w / 11)));
      for (var i = 0; i < count; i++) {
        var t = (i + 0.4) / count;
        var sx = x0 + span * t;
        var sy = cl(cy + (hsh(i, 66) - 0.5) * h * 0.66, 1.8, h - 1.8);
        var slen = cl(h * (0.35 + hsh(i + 9, 66) * 0.42), 4, 14);
        var swid = cl(h * (0.08 + hsh(i + 15, 66) * 0.06), 0.7, 2);
        var ang = -0.26 + (hsh(i + 23, 66) - 0.5) * 0.28;
        var sp = pSparkStreak(cl(sx, slen * 0.6, w - slen * 0.6), sy, slen, swid, ang);
        if (t <= p && p > 0.005) {
          if (hsh(i + 3, 66) > 0.42) accSparks += sp;
          else inkSparks += sp;
        } else {
          dimSparks += sp;
        }
      }
      // Radiant optical iris-ring spark at frontier p
      var ir = cl(h * 0.42, 3, 10), ix = cl(px, ir + 0.5, w - ir - 0.5);
      var irisRays = '';
      for (var r = 0; r < 10; r++) {
        var a = r * TAU / 10;
        irisRays += pLine(ix + Math.cos(a) * ir * 0.45, cy + Math.sin(a) * ir * 0.45, ix + Math.cos(a) * ir, cy + Math.sin(a) * ir);
      }
      var out = P(wind, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.22" stroke-width="0.8"') +
        P(dimSparks, 'fill="' + c.dim + '" fill-opacity="0.28"') +
        P(inkSparks, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(accSparks, 'fill="' + c.acc + '" fill-opacity="0.95"');
      if (p > 0.005) {
        out += P(pCircleStroke(ix, cy, ir) + pCircleStroke(ix, cy, ir * 0.45), 'fill="none" stroke="' + c.acc + '" stroke-width="0.95"') +
          P(irisRays, 'fill="none" stroke="' + c.ink + '" stroke-width="0.85"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Radial iris-aperture ring strictly in [0.65*r, 0.96*r] + swirling pointed embers
      var rIn = r * 0.66, rMid = r * 0.78, rOut = r * 0.92;
      var bgRim = pCircleStroke(0, 0, rIn) + pCircleStroke(0, 0, rOut);
      var bgRays = '', accRays = '', inkRays = '', embers = '';
      var nRays = 40;
      for (var i = 0; i < nRays; i++) {
        var t = i / nRays;
        var a = TOP + t * TAU;
        var ca = Math.cos(a), sa = Math.sin(a);
        var lenK = (i % 2 === 0 ? 1 : 0.66) * (0.85 + hsh(i, 66) * 0.15);
        var r2 = rIn + (rOut - rIn) * lenK;
        var seg = pLine(ca * rIn, sa * rIn, ca * r2, sa * r2);
        if (p > 0.005 && t <= p) {
          if (i % 3 === 0) inkRays += seg;
          else accRays += seg;
          if (i % 4 === 1) {
            var er = rMid + (hsh(i + 7, 66) - 0.5) * (rOut - rIn) * 0.5;
            embers += pSparkStreak(Math.cos(a) * er, Math.sin(a) * er, r * 0.12, r * 0.018, a + PI * 0.46);
          }
        } else {
          bgRays += seg;
        }
      }
      var litArc = p > 0.005 ? arcD(rIn, TOP, TOP + p * TAU) + arcD(rOut, TOP, TOP + p * TAU) : '';
      return P(bgRim + bgRays, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.24" stroke-width="' + f(Math.max(0.8, r * 0.014)) + '"') +
        P(accRays, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.92" stroke-width="' + f(Math.max(1.1, r * 0.02)) + '" stroke-linecap="round"') +
        P(inkRays, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.9" stroke-width="' + f(Math.max(0.9, r * 0.016)) + '" stroke-linecap="round"') +
        P(litArc, 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1.2, r * 0.022)) + '"') +
        P(embers, 'fill="' + c.ink + '" fill-opacity="0.95"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var dimS = '', inkS = '', accS = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(2, arr[i] * (h - 2));
        // Each column = slanted wind-blown stream of pointed ember streaks rising from y=h
        var pieces = Math.max(1, Math.min(4, Math.ceil(bh / Math.max(6, h * 0.22))));
        for (var k = 0; k < pieces; k++) {
          var kt = (k + 0.5) / pieces;
          var drift = kt * Math.min(step * 0.36, 4.5);
          var sx = cl(cx + drift, 1.5, w - 1.5);
          var sy = cl(h - bh * kt, 1.8, h - 1.2);
          var slen = cl(bh / pieces * 0.92, 3, Math.min(14, h * 0.34));
          var swid = cl(step * 0.16 * (1 - kt * 0.35), 0.7, 2.3);
          var sp = pSparkStreak(sx, sy, slen, swid, -PI * 0.43 + (hsh(i * 5 + k, 66) - 0.5) * 0.18);
          if (k === pieces - 1 && arr[i] > 0.45) accS += sp;
          else if (k === 0) dimS += sp;
          else inkS += sp;
        }
      }
      return P(dimS, 'fill="' + c.dim + '" fill-opacity="0.55"') +
        P(inkS, 'fill="' + c.ink + '" fill-opacity="0.88"') +
        P(accS, 'fill="' + c.acc + '" fill-opacity="0.96"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var main = '', sparks = '', rays = '', wind = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        main += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        wind += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y + 2.8, 1, h - 1));
        if (i % stride === 0 || i === n - 1) {
          var dy = i > 0 ? gy(arr[i], h, pad) - gy(arr[i - 1], h, pad) : -1;
          var dx = i > 0 ? gx(i, n, w, pad) - gx(i - 1, n, w, pad) : 4;
          var ang = Math.atan2(dy, dx);
          sparks += pSparkStreak(cl(x + 2, 5.5, w - 5.5), cl(y - 2.5, 5.5, h - 5.5), 8.5, 1.5, ang - 0.22);
          if (arr[i] > 0.65) {
            for (var k = 0; k < 6; k++) {
              var a = k * TAU / 6;
              rays += pLine(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, cl(x + Math.cos(a) * 4.5, 0.5, w - 0.5), cl(y + Math.sin(a) * 4.5, 0.5, h - 0.5));
            }
          }
        }
      }
      return P(wind, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.34" stroke-width="1" stroke-dasharray="6,3"') +
        P(main, 'fill="none" stroke="' + c.acc + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') +
        P(rays, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="0.8"') +
        P(sparks, 'fill="' + c.ink + '" fill-opacity="0.92"');
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, rOut = s * 0.42, rIn = s * 0.2;
      var rays = '';
      for (var i = 0; i < 12; i++) {
        var a = i * TAU / 12;
        rays += pLine(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn, cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      }
      if (!on) {
        return P(pCircleStroke(cx, cy, rOut * 0.9), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.5" stroke-width="1"') +
          P(rays, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="0.75"');
      }
      var sparks = pSparkStreak(s * 0.22, s * 0.22, s * 0.26, s * 0.045, -0.55) +
        pSparkStreak(s * 0.8, s * 0.78, s * 0.26, s * 0.045, -0.55);
      return P(pCircleStroke(cx, cy, rOut) + pCircleStroke(cx, cy, rIn), 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1, s * 0.06)) + '"') +
        P(rays, 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(0.9, s * 0.05)) + '"') +
        P(sparks, 'fill="' + c.ink + '"') +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(rIn * 0.45) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5, rOut = s * 0.36, rIn = s * 0.16;
      var rays = '';
      for (var i = 0; i < 10; i++) {
        var a = i * TAU / 10;
        rays += pLine(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn, cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      }
      var out = '';
      if (on) {
        out += P(pCircleStroke(cx, cy, rOut), 'fill="' + c.acc + '" fill-opacity="0.16" stroke="' + c.acc + '" stroke-width="1"') +
          P(rays, 'fill="none" stroke="' + c.acc + '" stroke-width="0.95"') +
          '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(rIn * 0.72) + '" fill="' + c.ink + '"/>';
      } else {
        out += P(pCircleStroke(cx, cy, rOut * 0.85), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.38" stroke-width="0.85" stroke-dasharray="2.5,2"');
      }
      if (today) {
        var sp = pSparkStreak(s * 0.18, s * 0.18, s * 0.24, s * 0.045, -0.5) +
          pSparkStreak(s * 0.82, s * 0.82, s * 0.24, s * 0.045, -0.5) +
          pSparkStreak(s * 0.82, s * 0.18, s * 0.22, s * 0.04, -0.5);
        out += P(sp, 'fill="' + (on ? c.ink : c.acc) + '"') +
          P(pCircleStroke(cx, cy, s * 0.45), 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-opacity="0.85" stroke-width="1"');
      }
      return out;
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, rOut = s * 0.42, rIn = s * 0.19;
      var raysA = '', raysI = '', embersA = '', embersI = '';
      for (var i = 0; i < 36; i++) {
        var a = i * TAU / 36;
        var len = i % 2 === 0 ? rOut : rIn + (rOut - rIn) * 0.68;
        var seg = pLine(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
        if (i % 3 === 0) raysI += seg;
        else raysA += seg;
      }
      for (var k = 0; k < 12; k++) {
        var ex = cl(s * (0.12 + hsh(k, 66) * 0.76), s * 0.08, s * 0.92);
        var ey = cl(s * (0.12 + hsh(k + 13, 66) * 0.76), s * 0.08, s * 0.92);
        var sp = pSparkStreak(ex, ey, s * (0.09 + hsh(k + 5, 66) * 0.08), s * 0.016, -0.45 + (hsh(k + 9, 66) - 0.5) * 0.25);
        if (k % 2 === 0) embersI += sp;
        else embersA += sp;
      }
      return P(pCircleStroke(cx, cy, rOut) + pCircleStroke(cx, cy, rIn), 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.022) + '"') +
        P(raysA, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.85" stroke-width="' + f(s * 0.015) + '"') +
        P(raysI, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.72" stroke-width="' + f(s * 0.012) + '"') +
        P(embersA, 'fill="' + c.dim + '" fill-opacity="0.88"') +
        P(embersI, 'fill="' + c.ink + '" fill-opacity="0.95"');
    },
    sep: function (w, c) {
      var mx = w * 0.5, cy = 5;
      var wind = 'M2,6.5Q' + f(w * 0.25) + ',3.5 ' + f(mx - 6) + ',5M' + f(mx + 6) + ',5Q' + f(w * 0.75) + ',6.5 ' + f(w - 2) + ',3.5';
      var sparks = '', rays = '';
      var n = Math.min(14, Math.max(6, Math.floor(w / 28)));
      for (var i = 0; i < n; i++) {
        var sx = 10 + (i / (n - 1)) * (w - 20);
        if (Math.abs(sx - mx) < 8) continue;
        var sy = cl(5 + (hsh(i, 66) - 0.5) * 5.2, 1.5, 8.5);
        sparks += pSparkStreak(sx, sy, 8.5, 1.2, -0.22);
      }
      for (var k = 0; k < 8; k++) {
        var a = k * TAU / 8;
        rays += pLine(mx + Math.cos(a) * 1.8, cy + Math.sin(a) * 1.8, mx + Math.cos(a) * 4.4, cy + Math.sin(a) * 4.4);
      }
      return P(wind, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.4" stroke-width="0.85"') +
        P(sparks, 'fill="' + c.ink + '" fill-opacity="0.88"') +
        P(pCircleStroke(mx, cy, 4.2), 'fill="none" stroke="' + c.acc + '" stroke-width="0.85"') +
        P(rays, 'fill="none" stroke="' + c.acc + '" stroke-width="0.8"');
    }
  };

  // =========================================================================
  // 67 — Đồng hoa xanh: hoa năm cánh tròn nhìn nghiêng, cuống mảnh, nhị chấm ở giữa; cỏ
  // =========================================================================
  KIT['67'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = Math.min(h * 0.45, 9), x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      var grassDim = '', grassLit = '', stems = '', flLit = '', flDim = '', stamens = '';
      var nGrass = Math.min(36, Math.max(14, Math.floor(w / 10)));
      for (var g = 0; g < nGrass; g++) {
        var gt = (g + 0.5) / nGrass;
        var gx0 = x0 + span * gt;
        var lean = (hsh(g, 67) - 0.45) * Math.min(h * 0.5, 7);
        var gh = h * (0.35 + hsh(g + 5, 67) * 0.45);
        var blade = 'M' + f(gx0) + ',' + f(h - 0.6) + 'Q' + f(cl(gx0 + lean * 0.5, 0.5, w - 0.5)) + ',' + f(h - gh * 0.55) + ' ' + f(cl(gx0 + lean, 0.5, w - 0.5)) + ',' + f(cl(h - gh, 1, h - 1));
        if (gt <= p && p > 0.005) grassLit += blade;
        else grassDim += blade;
      }
      var nFl = Math.min(16, Math.max(6, Math.floor(w / 24)));
      var rx = cl(h * 0.34, 2.8, 7.2), ry = rx * 0.58;
      for (var i = 0; i < nFl; i++) {
        var t = (i + 0.5) / nFl;
        var fx = x0 + span * t;
        var fy = cl(h * (0.34 + (hsh(i + 11, 67) - 0.5) * 0.24), ry + 1, h - ry - 2);
        var rot = (hsh(i + 3, 67) - 0.5) * 0.42;
        var st = 'M' + f(fx - 1.5) + ',' + f(h - 0.6) + 'Q' + f(fx - 2.2) + ',' + f((h + fy) * 0.5) + ' ' + f(fx) + ',' + f(fy);
        if (t <= p && p > 0.005) {
          stems += st;
          flLit += pTiltFlower(fx, fy, rx, ry, rot);
          stamens += pDot(fx, fy, Math.max(0.8, ry * 0.28));
        } else {
          grassDim += st;
          flDim += pTiltFlower(fx, fy, rx * 0.72, ry * 0.72, rot);
        }
      }
      var ground = pLine(x0, h - 0.8, x1, h - 0.8);
      var groundLit = p > 0.005 ? pLine(x0, h - 0.8, px, h - 0.8) : '';
      return P(ground + grassDim, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="0.9" stroke-linecap="round"') +
        P(flDim, 'fill="' + c.dim + '" fill-opacity="0.22"') +
        P(grassLit + groundLit, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.68" stroke-width="1.05" stroke-linecap="round"') +
        P(stems, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.72" stroke-width="0.9"') +
        P(flLit, 'fill="' + c.acc + '" fill-opacity="0.92" stroke="' + c.ink + '" stroke-opacity="0.55" stroke-width="0.5"') +
        P(stamens, 'fill="' + c.ink + '"');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rIn = r * 0.67, rMid = r * 0.80, rOut = r * 0.94;
      var bgGrass = pCircleStroke(0, 0, rIn + r * 0.04);
      var bgFl = '', litStems = '', litFl = '', stamens = '', litGrass = '';
      var n = 12;
      var rx = r * 0.088, ry = rx * 0.58;
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var ca = Math.cos(a), sa = Math.sin(a);
        var cx = ca * (rMid + r * 0.03), cy = sa * (rMid + r * 0.03);
        var stem = 'M' + f(Math.cos(a - 0.14) * rIn) + ',' + f(Math.sin(a - 0.14) * rIn) +
          'Q' + f(Math.cos(a - 0.04) * rMid) + ',' + f(Math.sin(a - 0.04) * rMid) + ' ' + f(cx) + ',' + f(cy);
        var blade = 'M' + f(Math.cos(a + 0.08) * rIn) + ',' + f(Math.sin(a + 0.08) * rIn) +
          'Q' + f(Math.cos(a + 0.15) * rMid) + ',' + f(Math.sin(a + 0.15) * rMid) + ' ' + f(Math.cos(a + 0.2) * rOut) + ',' + f(Math.sin(a + 0.2) * rOut);
        if (p > 0.005 && t <= p) {
          litStems += stem;
          litGrass += blade;
          litFl += pTiltFlower(cx, cy, rx, ry, a + PI * 0.5);
          stamens += pDot(cx, cy, rx * 0.22);
        } else {
          bgGrass += stem + blade;
          bgFl += pTiltFlower(cx, cy, rx * 0.72, ry * 0.72, a + PI * 0.5);
        }
      }
      var litRim = p > 0.005 ? arcD(rIn + r * 0.04, TOP, TOP + p * TAU) : '';
      return P(bgGrass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.24" stroke-width="0.9"') +
        P(bgFl, 'fill="' + c.dim + '" fill-opacity="0.2"') +
        P(litRim + litGrass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.72" stroke-width="' + f(Math.max(1, r * 0.018)) + '" stroke-linecap="round"') +
        P(litStems, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.78" stroke-width="' + f(Math.max(0.9, r * 0.016)) + '"') +
        P(litFl, 'fill="' + c.acc + '" fill-opacity="0.94" stroke="' + c.ink + '" stroke-opacity="0.55" stroke-width="0.6"') +
        P(stamens, 'fill="' + c.ink + '"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var rx = cl(step * 0.44, 2.2, 6.2), ry = rx * 0.58;
      var grass = '', stems = '', flowers = '', stamens = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - ry * 2 - 2));
        var sway = (hsh(i, 67) - 0.5) * Math.min(step * 0.5, 5);
        var tx = cl(cx + sway, rx + 0.5, w - rx - 0.5);
        var ty = cl(h - bh, ry + 1, h - 2);
        stems += 'M' + f(cx) + ',' + f(h) + 'Q' + f(cl(cx + sway * 0.35, 0.5, w - 0.5)) + ',' + f(h - bh * 0.5) + ' ' + f(tx) + ',' + f(ty);
        // Side grass blades flanking each stem
        var gH = bh * (0.45 + hsh(i + 7, 67) * 0.35);
        grass += 'M' + f(cl(cx - step * 0.22, 0.5, w - 0.5)) + ',' + f(h) + 'Q' + f(cl(cx - step * 0.35, 0.5, w - 0.5)) + ',' + f(h - gH * 0.6) + ' ' + f(cl(cx - step * 0.14, 0.5, w - 0.5)) + ',' + f(cl(h - gH, 1, h)) +
          'M' + f(cl(cx + step * 0.22, 0.5, w - 0.5)) + ',' + f(h) + 'Q' + f(cl(cx + step * 0.35, 0.5, w - 0.5)) + ',' + f(h - gH * 0.55) + ' ' + f(cl(cx + step * 0.18, 0.5, w - 0.5)) + ',' + f(cl(h - gH * 0.85, 1, h));
        if (arr[i] > 0.18) {
          var scale = 0.72 + arr[i] * 0.32;
          flowers += pTiltFlower(tx, ty, rx * scale, ry * scale, sway * 0.08);
          stamens += pDot(tx, ty, Math.max(0.75, ry * scale * 0.28));
        }
      }
      return P(grass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.52" stroke-width="0.95" stroke-linecap="round"') +
        P(stems, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.72" stroke-width="1" stroke-linecap="round"') +
        P(flowers, 'fill="' + c.acc + '" fill-opacity="0.92" stroke="' + c.ink + '" stroke-opacity="0.48" stroke-width="0.5"') +
        P(stamens, 'fill="' + c.ink + '"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(6, h * 0.16);
      var vine = '', grass = '', flowers = '', stamens = '';
      var stride = Math.max(1, Math.floor(n / 7));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        vine += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        if (i % Math.max(1, Math.floor(n / 14)) === 0) {
          var gx1 = cl(x + (hsh(i, 67) - 0.5) * 6, 1, w - 1);
          grass += 'M' + f(x) + ',' + f(h - 0.8) + 'Q' + f(gx1) + ',' + f((h + y) * 0.55) + ' ' + f(x) + ',' + f(cl(y + 2, 1, h - 1));
        }
        if (i % stride === 0 || i === n - 1) {
          flowers += pTiltFlower(x, y, 4.8, 3, (hsh(i + 4, 67) - 0.5) * 0.45);
          stamens += pDot(x, y, 1.15);
        }
      }
      return P(grass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.34" stroke-width="0.85"') +
        P(vine, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.85" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"') +
        P(flowers, 'fill="' + c.acc + '" fill-opacity="0.94" stroke="' + c.ink + '" stroke-opacity="0.5" stroke-width="0.5"') +
        P(stamens, 'fill="' + c.ink + '"');
    },
    mark: function (on, s, c) {
      var cx = s * 0.52, cy = s * 0.36;
      var stem = 'M' + f(s * 0.44) + ',' + f(s * 0.92) + 'Q' + f(s * 0.38) + ',' + f(s * 0.62) + ' ' + f(cx) + ',' + f(cy);
      var grass = 'M' + f(s * 0.25) + ',' + f(s * 0.92) + 'Q' + f(s * 0.22) + ',' + f(s * 0.68) + ' ' + f(s * 0.34) + ',' + f(s * 0.58) +
        'M' + f(s * 0.68) + ',' + f(s * 0.92) + 'Q' + f(s * 0.78) + ',' + f(s * 0.7) + ' ' + f(s * 0.62) + ',' + f(s * 0.6);
      if (!on) {
        return P(stem + grass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.48" stroke-width="' + f(Math.max(0.9, s * 0.055)) + '" stroke-linecap="round"') +
          '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(s * 0.14) + '" ry="' + f(s * 0.09) + '" fill="none" stroke="' + c.dim + '" stroke-opacity="0.5" stroke-width="0.9"/>';
      }
      var fl = pTiltFlower(cx, cy, s * 0.35, s * 0.22, -0.18);
      return P(grass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.72" stroke-width="' + f(Math.max(0.9, s * 0.055)) + '" stroke-linecap="round"') +
        P(stem, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.06)) + '" stroke-linecap="round"') +
        P(fl, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-opacity="0.6" stroke-width="0.6"') +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(s * 0.065) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.52, cy = s * 0.42;
      var stem = 'M' + f(s * 0.45) + ',' + f(s * 0.88) + 'Q' + f(s * 0.4) + ',' + f(s * 0.65) + ' ' + f(cx) + ',' + f(cy);
      var out = '';
      if (on) {
        out += P(stem, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="1"') +
          P(pTiltFlower(cx, cy, s * 0.33, s * 0.21, -0.15), 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-opacity="0.55" stroke-width="0.5"') +
          '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(s * 0.065) + '" fill="' + c.ink + '"/>';
      } else {
        var blades = 'M' + f(s * 0.35) + ',' + f(s * 0.84) + 'Q' + f(s * 0.3) + ',' + f(s * 0.55) + ' ' + f(s * 0.44) + ',' + f(s * 0.42) +
          'M' + f(s * 0.62) + ',' + f(s * 0.84) + 'Q' + f(s * 0.68) + ',' + f(s * 0.6) + ' ' + f(s * 0.56) + ',' + f(s * 0.48);
        out += P(blades, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="0.95" stroke-linecap="round"');
      }
      if (today) {
        var br = 'M' + f(s * 0.1) + ',' + f(s * 0.32) + 'V' + f(s * 0.1) + 'H' + f(s * 0.32) +
          'M' + f(s * 0.68) + ',' + f(s * 0.1) + 'H' + f(s * 0.9) + 'V' + f(s * 0.32) +
          'M' + f(s * 0.1) + ',' + f(s * 0.68) + 'V' + f(s * 0.9) + 'H' + f(s * 0.9) + 'V' + f(s * 0.68);
        out += P(br, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.15" stroke-linecap="round"');
      }
      return out;
    },
    disc: function (s, c) {
      var grass = '', stems = '', flowers = '', stamens = '';
      for (var g = 0; g < 14; g++) {
        var gx0 = s * (0.14 + g * 0.72 / 13);
        var lean = (hsh(g, 67) - 0.5) * s * 0.22;
        var gh = s * (0.2 + hsh(g + 9, 67) * 0.24);
        grass += 'M' + f(gx0) + ',' + f(s * 0.9) + 'Q' + f(cl(gx0 + lean * 0.5, s * 0.06, s * 0.94)) + ',' + f(s * 0.9 - gh * 0.6) + ' ' + f(cl(gx0 + lean, s * 0.06, s * 0.94)) + ',' + f(s * 0.9 - gh);
      }
      var pts = [
        [0.5, 0.36, 0.18, 0.11, -0.12],
        [0.28, 0.5, 0.14, 0.088, -0.35],
        [0.72, 0.48, 0.145, 0.09, 0.28],
        [0.37, 0.25, 0.11, 0.068, -0.22],
        [0.64, 0.27, 0.115, 0.07, 0.22],
        [0.51, 0.61, 0.13, 0.082, 0.08]
      ];
      for (var i = 0; i < pts.length; i++) {
        var fx = s * pts[i][0], fy = s * pts[i][1], rx = s * pts[i][2], ry = s * pts[i][3], rot = pts[i][4];
        stems += 'M' + f(s * (0.42 + i * 0.03)) + ',' + f(s * 0.9) + 'Q' + f((s * 0.5 + fx) * 0.5) + ',' + f((s * 0.9 + fy) * 0.5) + ' ' + f(fx) + ',' + f(fy);
        flowers += pTiltFlower(fx, fy, rx, ry, rot);
        stamens += pDot(fx, fy, ry * 0.3);
      }
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.44), 'fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-opacity="0.38" stroke-width="' + f(s * 0.016) + '"') +
        P(grass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.72" stroke-width="' + f(s * 0.018) + '" stroke-linecap="round"') +
        P(stems, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.8" stroke-width="' + f(s * 0.018) + '"') +
        P(flowers, 'fill="' + c.acc + '" fill-opacity="0.94" stroke="' + c.ink + '" stroke-opacity="0.6" stroke-width="' + f(Math.max(0.6, s * 0.01)) + '"') +
        P(stamens, 'fill="' + c.ink + '"');
    },
    sep: function (w, c) {
      var vine = 'M2,7.5Q' + f(w * 0.25) + ',4 ' + f(w * 0.5) + ',6.5T' + f(w - 2) + ',6.5';
      var grass = '', fl = '', st = '';
      var xs = [w * 0.24, w * 0.5, w * 0.76];
      for (var i = 0; i < xs.length; i++) {
        fl += pTiltFlower(xs[i], 4.2, 4.6, 2.7, (i - 1) * 0.22);
        st += pDot(xs[i], 4.2, 0.95);
        grass += 'M' + f(xs[i] - 8) + ',9Q' + f(xs[i] - 5) + ',5 ' + f(xs[i] - 3) + ',4M' + f(xs[i] + 8) + ',9Q' + f(xs[i] + 5) + ',5 ' + f(xs[i] + 3) + ',4';
      }
      return P(grass, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.5" stroke-width="0.85"') +
        P(vine, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.75" stroke-width="1"') +
        P(fl, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-opacity="0.45" stroke-width="0.45"') +
        P(st, 'fill="' + c.ink + '"');
    }
  };

  // =========================================================================
  // 68 — Đường làng: vũng nước phản chiếu trên đường đất, cọc rào gỗ đứng nối dây, lá cây lốm đốm nắng
  // =========================================================================
  KIT['68'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 3, x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      var nPosts = Math.min(18, Math.max(7, Math.floor(w / 26)));
      var postW = cl(h * 0.14, 1.8, 3.6);
      var wireY1 = h * 0.28, wireY2 = h * 0.54;
      var dimPosts = '', litPosts = '', dimWire = '', litWire = '', puddles = '', ripples = '', dapples = '';
      for (var i = 0; i < nPosts; i++) {
        var t = i / (nPosts - 1);
        var sx = x0 + span * t;
        var isLit = t <= p && p > 0.005;
        var post = pRect(cl(sx - postW * 0.5, 0, w - postW), h * 0.12, postW, h * 0.72);
        if (isLit) litPosts += post;
        else dimPosts += post;
        if (i < nPosts - 1) {
          var nx = x0 + span * ((i + 1) / (nPosts - 1));
          var mx = (sx + nx) * 0.5;
          var w1 = 'M' + f(sx) + ',' + f(wireY1) + 'Q' + f(mx) + ',' + f(wireY1 + h * 0.14) + ' ' + f(nx) + ',' + f(wireY1);
          var w2 = 'M' + f(sx) + ',' + f(wireY2) + 'Q' + f(mx) + ',' + f(wireY2 + h * 0.12) + ' ' + f(nx) + ',' + f(wireY2);
          if ((i + 0.5) / (nPosts - 1) <= p && p > 0.005) litWire += w1 + w2;
          else dimWire += w1 + w2;
          // Road puddle with reflection shimmer & sunlit leaf dapples in active span
          if ((i + 0.5) / (nPosts - 1) <= p && p > 0.005) {
            var pw = (nx - sx) * 0.42;
            puddles += 'M' + f(mx - pw) + ',' + f(h * 0.82) +
              'Q' + f(mx) + ',' + f(h * 0.64) + ' ' + f(mx + pw) + ',' + f(h * 0.82) +
              'Q' + f(mx) + ',' + f(h * 0.98) + ' ' + f(mx - pw) + ',' + f(h * 0.82) + 'Z';
            ripples += pLine(mx - pw * 0.65, h * 0.82, mx + pw * 0.65, h * 0.82);
            dapples += pDot(mx + (hsh(i, 68) - 0.5) * pw, cl(h * 0.22 + hsh(i + 5, 68) * h * 0.22, 1.5, h - 1.5), cl(h * 0.09, 1.1, 2.2));
          }
        }
      }
      return P(dimWire, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="0.9"') +
        P(dimPosts, 'fill="' + c.dim + '" fill-opacity="0.26"') +
        P(puddles, 'fill="' + c.acc + '" fill-opacity="0.46"') +
        P(ripples, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.88" stroke-width="0.9"') +
        P(litWire, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.88" stroke-width="1.05"') +
        P(litPosts, 'fill="' + c.ink + '" fill-opacity="0.86"') +
        P(dapples, 'fill="' + c.ink + '" fill-opacity="0.9"');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rIn = r * 0.67, rMid = r * 0.80, rOut = r * 0.94;
      var n = 16;
      var bgPosts = '', bgWire = '', litPosts = '', litWire = '', puddles = '', dapples = '';
      for (var i = 0; i < n; i++) {
        var t = i / n;
        var a = TOP + t * TAU, aNext = TOP + ((i + 1) / n) * TAU, aMid = (a + aNext) * 0.5;
        var post = pLine(Math.cos(a) * rIn, Math.sin(a) * rIn, Math.cos(a) * rOut, Math.sin(a) * rOut);
        var wire = 'M' + f(Math.cos(a) * (rMid + r * 0.04)) + ',' + f(Math.sin(a) * (rMid + r * 0.04)) +
          'Q' + f(Math.cos(aMid) * (rMid - r * 0.04)) + ',' + f(Math.sin(aMid) * (rMid - r * 0.04)) + ' ' +
          f(Math.cos(aNext) * (rMid + r * 0.04)) + ',' + f(Math.sin(aNext) * (rMid + r * 0.04));
        if (p > 0.005 && t <= p) {
          litPosts += post;
          litWire += wire;
          puddles += arcD(rIn + r * 0.04, a + 0.05, aNext - 0.05);
          dapples += pDot(Math.cos(aMid) * (rOut - r * 0.03), Math.sin(aMid) * (rOut - r * 0.03), r * (0.022 + hsh(i, 68) * 0.016));
        } else {
          bgPosts += post;
          bgWire += wire;
        }
      }
      return P(bgWire, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.25" stroke-width="0.9"') +
        P(bgPosts, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.3" stroke-width="' + f(Math.max(1.5, r * 0.032)) + '" stroke-linecap="square"') +
        P(puddles, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.52" stroke-width="' + f(Math.max(2.5, r * 0.055)) + '" stroke-linecap="round"') +
        P(litWire, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.92" stroke-width="' + f(Math.max(1, r * 0.018)) + '"') +
        P(litPosts, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.8, r * 0.036)) + '" stroke-linecap="square"') +
        P(dapples, 'fill="' + c.ink + '" fill-opacity="0.92"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n, pw = cl(step * 0.34, 1.5, 5.2);
      var posts = '', wire = '', puddles = '', dapples = '';
      var prevX = 0, prevY = h;
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - 3));
        var yTop = cl(h - bh, 1.5, h - 2);
        // Rustic notched fence post
        posts += 'M' + f(cx - pw * 0.5) + ',' + f(h) + 'V' + f(yTop + pw * 0.45) +
          'L' + f(cx) + ',' + f(yTop) + 'L' + f(cx + pw * 0.5) + ',' + f(yTop + pw * 0.45) + 'V' + f(h) + 'Z';
        // Sagging fence wire linking neighboring posts
        var wy = cl(yTop + bh * 0.28, 2, h - 2);
        if (i > 0) {
          wire += 'M' + f(prevX) + ',' + f(prevY) + 'Q' + f((prevX + cx) * 0.5) + ',' + f(cl(Math.max(prevY, wy) + 3, 2, h - 1)) + ' ' + f(cx) + ',' + f(wy);
        }
        prevX = cx; prevY = wy;
        // Reflection puddle ripple near base + sunlit leaf dapple near top
        puddles += pLine(cl(cx - step * 0.4, 0, w), h - 1.4, cl(cx + step * 0.4, 0, w), h - 1.4);
        if (arr[i] > 0.3) {
          dapples += pDot(cl(cx + (hsh(i, 68) - 0.5) * step * 0.45, 1.5, w - 1.5), cl(yTop - 1.5 + hsh(i + 4, 68) * 3, 1.5, h - 2), cl(step * 0.14, 1, 2.2));
        }
      }
      return P(puddles, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.55" stroke-width="2.2" stroke-linecap="round"') +
        P(posts, 'fill="' + c.dim + '" fill-opacity="0.55" stroke="' + c.ink + '" stroke-opacity="0.85" stroke-width="0.7"') +
        P(wire, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.92" stroke-width="1.15"') +
        P(dapples, 'fill="' + c.ink + '" fill-opacity="0.92"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var wire = '', posts = '', refl = '', dapples = '';
      var stride = Math.max(1, Math.floor(n / 9));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        if (i === 0) {
          wire += 'M' + f(x) + ',' + f(y);
        } else {
          var px = gx(i - 1, n, w, pad), py = gy(arr[i - 1], h, pad);
          wire += 'Q' + f((px + x) * 0.5) + ',' + f(cl((py + y) * 0.5 + 3.2, 1, h - 1)) + ' ' + f(x) + ',' + f(y);
        }
        if (i % stride === 0 || i === n - 1) {
          posts += pLine(x, cl(y - 2, 0.5, h - 1), x, h - 0.8);
          var rw = Math.min(12, w * 0.06);
          refl += pLine(cl(x - rw, 0.5, w - 0.5), cl(h - 2.5 - (h - y) * 0.18, 1, h - 1), cl(x + rw, 0.5, w - 0.5), cl(h - 2.5 - (h - y) * 0.18, 1, h - 1));
          dapples += pDot(cl(x + 3, 1.5, w - 1.5), cl(y - 2.5, 1.5, h - 1.5), 1.8);
        }
      }
      return P(posts, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="square"') +
        P(refl, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round"') +
        P(wire, 'fill="none" stroke="' + c.acc + '" stroke-width="1.65"') +
        P(dapples, 'fill="' + c.ink + '" fill-opacity="0.92"');
    },
    mark: function (on, s, c) {
      var posts = pRect(s * 0.14, s * 0.16, s * 0.11, s * 0.56) + pRect(s * 0.75, s * 0.16, s * 0.11, s * 0.56);
      var wire = 'M' + f(s * 0.2) + ',' + f(s * 0.3) + 'Q' + f(s * 0.5) + ',' + f(s * 0.44) + ' ' + f(s * 0.8) + ',' + f(s * 0.3);
      var pud = 'M' + f(s * 0.16) + ',' + f(s * 0.78) + 'Q' + f(s * 0.5) + ',' + f(s * 0.62) + ' ' + f(s * 0.84) + ',' + f(s * 0.78) +
        'Q' + f(s * 0.5) + ',' + f(s * 0.94) + ' ' + f(s * 0.16) + ',' + f(s * 0.78) + 'Z';
      if (!on) {
        return P(posts, 'fill="' + c.dim + '" fill-opacity="0.35"') +
          P(wire, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="1"') +
          P(pud, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.42" stroke-width="0.9"');
      }
      var ripples = pLine(s * 0.3, s * 0.78, s * 0.7, s * 0.78) + pLine(s * 0.38, s * 0.84, s * 0.62, s * 0.84);
      var dap = pDot(s * 0.42, s * 0.22, s * 0.065) + pDot(s * 0.6, s * 0.18, s * 0.05) + pDot(s * 0.52, s * 0.34, s * 0.055);
      return P(pud, 'fill="' + c.acc + '" fill-opacity="0.72"') +
        P(posts, 'fill="' + c.ink + '"') +
        P(wire, 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1, s * 0.06)) + '"') +
        P(ripples, 'fill="none" stroke="' + c.ink + '" stroke-width="1" stroke-linecap="round"') +
        P(dap, 'fill="' + c.ink + '"');
    },
    cell: function (on, today, s, c) {
      var pud = 'M' + f(s * 0.14) + ',' + f(s * 0.62) + 'Q' + f(s * 0.5) + ',' + f(s * 0.36) + ' ' + f(s * 0.86) + ',' + f(s * 0.62) +
        'Q' + f(s * 0.5) + ',' + f(s * 0.88) + ' ' + f(s * 0.14) + ',' + f(s * 0.62) + 'Z';
      var out = '';
      if (on) {
        var rip = pLine(s * 0.28, s * 0.58, s * 0.72, s * 0.58) + pLine(s * 0.36, s * 0.68, s * 0.64, s * 0.68);
        var dap = pDot(s * 0.34, s * 0.28, s * 0.065) + pDot(s * 0.66, s * 0.24, s * 0.055);
        out += P(pud, 'fill="' + c.acc + '" fill-opacity="0.82"') +
          P(rip, 'fill="none" stroke="' + c.ink + '" stroke-width="1.05" stroke-linecap="round"') +
          P(dap, 'fill="' + c.ink + '"');
      } else {
        out += P(pud, 'fill="' + c.dim + '" fill-opacity="0.14" stroke="' + c.dim + '" stroke-opacity="0.4" stroke-width="0.85"');
      }
      if (today) {
        var posts = pLine(s * 0.1, s * 0.12, s * 0.1, s * 0.88) + pLine(s * 0.9, s * 0.12, s * 0.9, s * 0.88);
        var wire = 'M' + f(s * 0.1) + ',' + f(s * 0.18) + 'Q' + f(s * 0.5) + ',' + f(s * 0.32) + ' ' + f(s * 0.9) + ',' + f(s * 0.18);
        out += P(posts, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.6" stroke-linecap="square"') +
          P(wire, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1"');
      }
      return out;
    },
    disc: function (s, c) {
      // Roadside puddle reflection + receding fence posts & wires + sunlit dappled foliage top
      var posts = pRect(s * 0.14, s * 0.36, s * 0.055, s * 0.34) +
        pRect(s * 0.28, s * 0.42, s * 0.04, s * 0.24) +
        pRect(s * 0.805, s * 0.36, s * 0.055, s * 0.34) +
        pRect(s * 0.68, s * 0.42, s * 0.04, s * 0.24);
      var wires = 'M' + f(s * 0.16) + ',' + f(s * 0.44) + 'Q' + f(s * 0.23) + ',' + f(s * 0.51) + ' ' + f(s * 0.3) + ',' + f(s * 0.47) +
        'M' + f(s * 0.16) + ',' + f(s * 0.57) + 'Q' + f(s * 0.23) + ',' + f(s * 0.62) + ' ' + f(s * 0.3) + ',' + f(s * 0.58) +
        'M' + f(s * 0.83) + ',' + f(s * 0.44) + 'Q' + f(s * 0.76) + ',' + f(s * 0.51) + ' ' + f(s * 0.7) + ',' + f(s * 0.47) +
        'M' + f(s * 0.83) + ',' + f(s * 0.57) + 'Q' + f(s * 0.76) + ',' + f(s * 0.62) + ' ' + f(s * 0.7) + ',' + f(s * 0.58);
      var puddle = 'M' + f(s * 0.18) + ',' + f(s * 0.76) +
        'Q' + f(s * 0.5) + ',' + f(s * 0.58) + ' ' + f(s * 0.82) + ',' + f(s * 0.76) +
        'Q' + f(s * 0.5) + ',' + f(s * 0.94) + ' ' + f(s * 0.18) + ',' + f(s * 0.76) + 'Z';
      var ripples = pLine(s * 0.3, s * 0.73, s * 0.7, s * 0.73) +
        pLine(s * 0.26, s * 0.79, s * 0.74, s * 0.79) +
        pLine(s * 0.38, s * 0.85, s * 0.62, s * 0.85);
      var dap = '';
      for (var i = 0; i < 12; i++) {
        var dx = s * (0.18 + hsh(i, 68) * 0.64);
        var dy = s * (0.14 + hsh(i + 9, 68) * 0.22);
        dap += pDot(dx, dy, s * (0.02 + hsh(i + 3, 68) * 0.024));
      }
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.44), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.4" stroke-width="' + f(s * 0.018) + '"') +
        P(puddle, 'fill="' + c.acc + '" fill-opacity="0.56" stroke="' + c.ink + '" stroke-opacity="0.55" stroke-width="0.9"') +
        P(ripples, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.9" stroke-width="' + f(s * 0.018) + '" stroke-linecap="round"') +
        P(posts, 'fill="' + c.dim + '" stroke="' + c.ink + '" stroke-opacity="0.7" stroke-width="0.8"') +
        P(wires, 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.016) + '"') +
        P(dap, 'fill="' + c.ink + '" fill-opacity="0.86"');
    },
    sep: function (w, c) {
      var n = Math.min(10, Math.max(5, Math.floor(w / 42)));
      var posts = '', wire = '', pud = '', dap = '';
      for (var i = 0; i < n; i++) {
        var sx = 8 + (i / (n - 1)) * (w - 16);
        posts += pLine(sx, 1.5, sx, 8.8);
        if (i < n - 1) {
          var nx = 8 + ((i + 1) / (n - 1)) * (w - 16);
          var mx = (sx + nx) * 0.5;
          wire += 'M' + f(sx) + ',3.5Q' + f(mx) + ',6.8 ' + f(nx) + ',3.5';
          if (i % 2 === 0) pud += pLine(mx - 6, 8.2, mx + 6, 8.2);
          dap += pDot(mx, 2.2, 1.15);
        }
      }
      return P(posts, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.65" stroke-width="1.6"') +
        P(wire, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.85" stroke-width="1"') +
        P(pud, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.5" stroke-width="1.8" stroke-linecap="round"') +
        P(dap, 'fill="' + c.ink + '" fill-opacity="0.9"');
    }
  };

  // =========================================================================
  // 69 — Sao chổi: đầu sáng nhọn, đuôi hai dải cong xòe dần, bụi sao bốn cánh
  // =========================================================================
  KIT['69'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = Math.min(h * 0.45, 9), x0 = pad, x1 = w - pad;
      var span = Math.max(1, x1 - x0), px = x0 + span * p;
      // Faint celestial trajectory + dim stardust
      var track = 'M' + f(x0) + ',' + f(cy + h * 0.16) + 'Q' + f(w * 0.5) + ',' + f(cy - h * 0.18) + ' ' + f(x1) + ',' + f(cy);
      var dimStars = '', litStars = '';
      for (var i = 0; i < 8; i++) {
        var t = (i + 0.5) / 8;
        var sx = x0 + span * t;
        var sy = cl(cy + (hsh(i, 69) - 0.5) * h * 0.68, 2, h - 2);
        var sr = cl(h * (0.14 + hsh(i + 5, 69) * 0.12), 1.6, 3.8);
        var st = pStar4(sx, sy, sr);
        if (t <= p && p > 0.005) litStars += st;
        else dimStars += st;
      }
      var out = P(track, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.26" stroke-width="0.9" stroke-dasharray="6,4"') +
        P(dimStars, 'fill="' + c.dim + '" fill-opacity="0.3"');
      if (p > 0.005) {
        var yHead = cy;
        var mx = (x0 + px) * 0.5;
        // Twin curved diverging tail ribbons (fanning from sharp head back to x0)
        var dustTail = 'M' + f(px) + ',' + f(yHead) +
          'Q' + f(mx) + ',' + f(cl(cy - h * 0.12, 1, h - 1)) + ' ' + f(x0) + ',' + f(cl(cy + h * 0.36, 1, h - 1)) +
          'L' + f(x0) + ',' + f(cl(cy + h * 0.04, 1, h - 1)) +
          'Q' + f(mx) + ',' + f(cl(cy - h * 0.04, 1, h - 1)) + ' ' + f(px) + ',' + f(yHead) + 'Z';
        var ionTail = 'M' + f(px) + ',' + f(yHead) +
          'Q' + f(mx) + ',' + f(cl(cy - h * 0.24, 1, h - 1)) + ' ' + f(x0) + ',' + f(cl(cy - h * 0.34, 1, h - 1)) +
          'L' + f(x0) + ',' + f(cl(cy - h * 0.1, 1, h - 1)) +
          'Q' + f(mx) + ',' + f(cl(cy - h * 0.12, 1, h - 1)) + ' ' + f(px) + ',' + f(yHead) + 'Z';
        // Sharp pointed bright comet nucleus at px
        var hr = cl(h * 0.34, 2.8, 7.5);
        var head = 'M' + f(cl(px + hr * 1.1, 0.5, w - 0.5)) + ',' + f(yHead) +
          'L' + f(cl(px - hr * 0.3, 0.5, w - 0.5)) + ',' + f(cl(yHead - hr * 0.58, 0.5, h - 0.5)) +
          'L' + f(cl(px - hr * 0.9, 0.5, w - 0.5)) + ',' + f(yHead) +
          'L' + f(cl(px - hr * 0.3, 0.5, w - 0.5)) + ',' + f(cl(yHead + hr * 0.58, 0.5, h - 0.5)) + 'Z';
        out += P(dustTail, 'fill="' + c.dim + '" fill-opacity="0.46"') +
          P(ionTail, 'fill="' + c.acc + '" fill-opacity="0.84"') +
          P(litStars, 'fill="' + c.ink + '" fill-opacity="0.92"') +
          P(head, 'fill="' + c.ink + '"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rMid = r * 0.80, rIn = r * 0.68, rOut = r * 0.93;
      var bg = pCircleStroke(0, 0, rMid);
      var bgStars = '', litStars = '';
      for (var i = 0; i < 10; i++) {
        var t = (i + 0.3) / 10;
        var a = TOP + t * TAU;
        var rr = rIn + (rOut - rIn) * (0.2 + hsh(i, 69) * 0.65);
        var st = pStar4(Math.cos(a) * rr, Math.sin(a) * rr, r * (0.028 + hsh(i + 4, 69) * 0.022));
        if (p > 0.005 && t <= p) litStars += st;
        else bgStars += st;
      }
      var out = P(bg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.22" stroke-width="0.9" stroke-dasharray="5,4"') +
        P(bgStars, 'fill="' + c.dim + '" fill-opacity="0.28"');
      if (p > 0.005) {
        // Two diverging curved comet tail ribbons along TOP .. TOP + p*TAU
        var steps = Math.max(8, Math.ceil(p * 36));
        var aEnd = TOP + p * TAU;
        var dOuter = '', dInner = '';
        // Ribbon 1 (outer ion tail fanning outward)
        var t1A = '', t1B = '', t2A = '', t2B = '';
        for (var k = 0; k <= steps; k++) {
          var u = k / steps; // 0 = tail end, 1 = sharp comet head
          var a = TOP + u * p * TAU;
          var spread = (1 - u);
          var r1o = rMid + r * 0.13 * spread + r * 0.015;
          var r1i = rMid + r * 0.03 * spread;
          var r2o = rMid - r * 0.01 * spread;
          var r2i = rMid - r * 0.12 * spread - r * 0.015;
          t1A += (k === 0 ? 'M' : 'L') + f(Math.cos(a) * r1o) + ',' + f(Math.sin(a) * r1o);
          t2A += (k === 0 ? 'M' : 'L') + f(Math.cos(a) * r2o) + ',' + f(Math.sin(a) * r2o);
        }
        for (var k2 = steps; k2 >= 0; k2--) {
          var u2 = k2 / steps;
          var a2 = TOP + u2 * p * TAU;
          var spread2 = (1 - u2);
          var r1ib = rMid + r * 0.03 * spread2;
          var r2ib = rMid - r * 0.12 * spread2 - r * 0.015;
          t1B += 'L' + f(Math.cos(a2) * r1ib) + ',' + f(Math.sin(a2) * r1ib);
          t2B += 'L' + f(Math.cos(a2) * r2ib) + ',' + f(Math.sin(a2) * r2ib);
        }
        dOuter = t1A + t1B + 'Z';
        dInner = t2A + t2B + 'Z';
        // Sharp comet head at aEnd pointing tangentially
        var hx = Math.cos(aEnd) * rMid, hy = Math.sin(aEnd) * rMid;
        var tang = aEnd + PI * 0.5;
        var head = pSparkStreak(hx, hy, r * 0.16, r * 0.045, tang);
        out += P(dInner, 'fill="' + c.dim + '" fill-opacity="0.52"') +
          P(dOuter, 'fill="' + c.acc + '" fill-opacity="0.88"') +
          P(litStars, 'fill="' + c.ink + '" fill-opacity="0.92"') +
          P(head, 'fill="' + c.ink + '"');
      }
      return out;
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var dust = '', ion = '', heads = '', stars = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - 3));
        var yTop = cl(h - bh, 1.5, h - 2);
        var spread = Math.min(step * 0.42, 5.5);
        // Twin diverging curved comet tails rising to sharp head at yTop
        ion += 'M' + f(cx) + ',' + f(yTop) +
          'Q' + f(cl(cx - spread * 0.2, 0.5, w - 0.5)) + ',' + f(h - bh * 0.45) + ' ' + f(cl(cx - spread, 0.5, w - 0.5)) + ',' + f(h) +
          'H' + f(cl(cx - spread * 0.15, 0.5, w - 0.5)) + 'Z';
        dust += 'M' + f(cx) + ',' + f(yTop) +
          'Q' + f(cl(cx + spread * 0.35, 0.5, w - 0.5)) + ',' + f(h - bh * 0.45) + ' ' + f(cl(cx + spread, 0.5, w - 0.5)) + ',' + f(h) +
          'H' + f(cl(cx + spread * 0.12, 0.5, w - 0.5)) + 'Z';
        heads += pSparkStreak(cx, cl(yTop + 1.5, 2, h - 1), cl(bh * 0.25, 3, 7), cl(step * 0.13, 0.8, 2), -PI * 0.5);
        if (arr[i] > 0.42) {
          stars += pStar4(cl(cx + (hsh(i, 69) - 0.5) * step * 0.6, 2, w - 2), cl(yTop + bh * 0.25, 2, h - 2), cl(step * 0.18, 1.4, 3));
        }
      }
      return P(dust, 'fill="' + c.dim + '" fill-opacity="0.48"') +
        P(ion, 'fill="' + c.acc + '" fill-opacity="0.82"') +
        P(heads, 'fill="' + c.ink + '"') +
        P(stars, 'fill="' + c.ink + '" fill-opacity="0.92"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var main = '', tail2 = '', stars = '';
      var stride = Math.max(1, Math.floor(n / 8));
      for (var i = 0; i < n; i++) {
        var t = n <= 1 ? 1 : i / (n - 1);
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        var spread = (1 - t) * Math.min(8, h * 0.22);
        main += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        tail2 += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y + spread, 1, h - 1));
        if (i % stride === 0) {
          stars += pStar4(x, cl(y + (hsh(i, 69) - 0.5) * 6, 2, h - 2), 2.8);
        }
      }
      var lastX = gx(n - 1, n, w, pad), lastY = gy(arr[n - 1], h, pad);
      var head = pStar4(lastX, lastY, 4.8);
      return P(tail2, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.55" stroke-width="1.6" stroke-linecap="round"') +
        P(main, 'fill="none" stroke="' + c.acc + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') +
        P(stars, 'fill="' + c.ink + '" fill-opacity="0.88"') +
        P(head, 'fill="' + c.ink + '"');
    },
    mark: function (on, s, c) {
      if (!on) {
        var arc = 'M' + f(s * 0.14) + ',' + f(s * 0.78) + 'Q' + f(s * 0.45) + ',' + f(s * 0.36) + ' ' + f(s * 0.84) + ',' + f(s * 0.22);
        return P(arc, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3,2"') +
          P(pStar4(s * 0.78, s * 0.26, s * 0.18), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.55" stroke-width="0.9"');
      }
      var t1 = 'M' + f(s * 0.84) + ',' + f(s * 0.2) + 'Q' + f(s * 0.42) + ',' + f(s * 0.28) + ' ' + f(s * 0.1) + ',' + f(s * 0.62) + 'L' + f(s * 0.22) + ',' + f(s * 0.72) + 'Q' + f(s * 0.5) + ',' + f(s * 0.42) + ' ' + f(s * 0.84) + ',' + f(s * 0.2) + 'Z';
      var t2 = 'M' + f(s * 0.84) + ',' + f(s * 0.2) + 'Q' + f(s * 0.55) + ',' + f(s * 0.5) + ' ' + f(s * 0.28) + ',' + f(s * 0.88) + 'L' + f(s * 0.44) + ',' + f(s * 0.9) + 'Q' + f(s * 0.65) + ',' + f(s * 0.54) + ' ' + f(s * 0.84) + ',' + f(s * 0.2) + 'Z';
      return P(t2, 'fill="' + c.dim + '" fill-opacity="0.65"') +
        P(t1, 'fill="' + c.acc + '" fill-opacity="0.95"') +
        P(pStar4(s * 0.8, s * 0.22, s * 0.18) + pStar4(s * 0.26, s * 0.34, s * 0.09), 'fill="' + c.ink + '"');
    },
    cell: function (on, today, s, c) {
      var out = '';
      if (on) {
        var tail = 'M' + f(s * 0.82) + ',' + f(s * 0.22) + 'Q' + f(s * 0.46) + ',' + f(s * 0.34) + ' ' + f(s * 0.16) + ',' + f(s * 0.72) + 'L' + f(s * 0.32) + ',' + f(s * 0.84) + 'Q' + f(s * 0.56) + ',' + f(s * 0.48) + ' ' + f(s * 0.82) + ',' + f(s * 0.22) + 'Z';
        out += P(tail, 'fill="' + c.acc + '" fill-opacity="0.88"') +
          P(pStar4(s * 0.78, s * 0.24, s * 0.18), 'fill="' + c.ink + '"') +
          P(pStar4(s * 0.3, s * 0.34, s * 0.09), 'fill="' + c.dim + '"');
      } else {
        out += P(pStar4(s * 0.5, s * 0.5, s * 0.22), 'fill="' + c.dim + '" fill-opacity="0.26"');
      }
      if (today) {
        var dia = 'M' + f(s * 0.5) + ',' + f(s * 0.06) + 'L' + f(s * 0.94) + ',' + f(s * 0.5) + 'L' + f(s * 0.5) + ',' + f(s * 0.94) + 'L' + f(s * 0.06) + ',' + f(s * 0.5) + 'Z';
        out += P(dia, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.15"');
      }
      return out;
    },
    disc: function (s, c) {
      var hx = s * 0.22, hy = s * 0.66;
      var ion = 'M' + f(hx) + ',' + f(hy) +
        'Q' + f(s * 0.46) + ',' + f(s * 0.26) + ' ' + f(s * 0.92) + ',' + f(s * 0.18) +
        'L' + f(s * 0.92) + ',' + f(s * 0.3) +
        'Q' + f(s * 0.52) + ',' + f(s * 0.36) + ' ' + f(hx) + ',' + f(hy) + 'Z';
      var dust = 'M' + f(hx) + ',' + f(hy) +
        'Q' + f(s * 0.54) + ',' + f(s * 0.42) + ' ' + f(s * 0.92) + ',' + f(s * 0.42) +
        'L' + f(s * 0.9) + ',' + f(s * 0.56) +
        'Q' + f(s * 0.54) + ',' + f(s * 0.52) + ' ' + f(hx) + ',' + f(hy) + 'Z';
      var head = pSparkStreak(hx, hy, s * 0.16, s * 0.045, -2.55) + pStar4(hx, hy, s * 0.1);
      var stars = pStar4(s * 0.32, s * 0.24, s * 0.055) + pStar4(s * 0.68, s * 0.72, s * 0.065) +
        pStar4(s * 0.52, s * 0.78, s * 0.04) + pStar4(s * 0.76, s * 0.14, s * 0.045) +
        pStar4(s * 0.18, s * 0.38, s * 0.038);
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.44), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="' + f(s * 0.015) + '"') +
        P(dust, 'fill="' + c.dim + '" fill-opacity="0.58"') +
        P(ion, 'fill="' + c.acc + '" fill-opacity="0.92"') +
        P(stars, 'fill="' + c.ink + '" fill-opacity="0.88"') +
        P(head, 'fill="' + c.ink + '"');
    },
    sep: function (w, c) {
      var hx = w * 0.74;
      var ion = 'M' + f(hx) + ',5Q' + f(w * 0.42) + ',2.2 3,2.2L3,4.2Q' + f(w * 0.42) + ',4 ' + f(hx) + ',5Z';
      var dust = 'M' + f(hx) + ',5Q' + f(w * 0.42) + ',6.5 3,8.2L3,6.4Q' + f(w * 0.42) + ',5.8 ' + f(hx) + ',5Z';
      var lead = pLine(hx + 4, 5, w - 3, 5);
      var stars = pStar4(hx, 5, 4.2) + pStar4(w * 0.28, 5, 2.2) + pStar4(w * 0.88, 5, 2.2);
      return P(lead, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.35" stroke-width="0.8" stroke-dasharray="4,3"') +
        P(dust, 'fill="' + c.dim + '" fill-opacity="0.55"') +
        P(ion, 'fill="' + c.acc + '" fill-opacity="0.9"') +
        P(stars, 'fill="' + c.ink + '"');
    }
  };

  // =========================================================================
  // 70 — Buồm ra khơi: sóng biển nghiêng nhiều lớp, cánh buồm phồng có nẹp dọc, chim hải âu chữ V
  // =========================================================================
  KIT['70'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 2, x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      // Layered tilted ocean swells
      function waveRibbon(xa, xb, yBase, amp, freq, tilt) {
        if (xb - xa < 2) return '';
        var steps = Math.max(8, Math.ceil((xb - xa) / 14));
        var d = 'M' + f(xa) + ',' + f(h);
        for (var i = 0; i <= steps; i++) {
          var t = i / steps;
          var x = xa + (xb - xa) * t;
          var ph = x * freq;
          var y = cl(yBase - Math.sin(ph) * amp + Math.cos(ph * 2) * amp * 0.25 + tilt * (t - 0.5), 1.2, h - 1);
          d += 'L' + f(x) + ',' + f(y);
        }
        return d + 'L' + f(xb) + ',' + f(h) + 'Z';
      }
      var bgW = waveRibbon(x0, x1, h * 0.66, h * 0.18, 0.085, -h * 0.08);
      var out = P(bgW, 'fill="' + c.dim + '" fill-opacity="0.2" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="0.8"');
      if (p > 0.005) {
        var backSw = waveRibbon(x0, px, h * 0.58, h * 0.2, 0.075, -h * 0.12);
        var foreSw = waveRibbon(x0, px, h * 0.74, h * 0.16, 0.11, -h * 0.08);
        // Billowing battened sail marker at frontier px
        var sh = cl(h * 0.72, 6, 18), sw = sh * 0.72;
        var sx = cl(px - sw * 0.55, x0 + 1, x1 - sw);
        var sy = cl(h * 0.12, 0.8, h - sh - 0.8);
        var sail = 'M' + f(sx) + ',' + f(sy) +
          'Q' + f(sx + sw * 0.65) + ',' + f(sy - sh * 0.06) + ' ' + f(sx + sw) + ',' + f(sy + sh * 0.08) +
          'Q' + f(sx + sw * 1.12) + ',' + f(sy + sh * 0.52) + ' ' + f(sx + sw * 0.92) + ',' + f(sy + sh) +
          'Q' + f(sx + sw * 0.45) + ',' + f(sy + sh * 0.88) + ' ' + f(sx) + ',' + f(sy + sh * 0.95) +
          'Q' + f(sx + sw * 0.18) + ',' + f(sy + sh * 0.48) + ' ' + f(sx) + ',' + f(sy) + 'Z';
        var battens = 'M' + f(sx + sw * 0.36) + ',' + f(sy + sh * 0.03) + 'Q' + f(sx + sw * 0.52) + ',' + f(sy + sh * 0.48) + ' ' + f(sx + sw * 0.34) + ',' + f(sy + sh * 0.92) +
          'M' + f(sx + sw * 0.68) + ',' + f(sy + sh * 0.05) + 'Q' + f(sx + sw * 0.84) + ',' + f(sy + sh * 0.5) + ' ' + f(sx + sw * 0.66) + ',' + f(sy + sh * 0.94);
        var gulls = '';
        if (px - x0 > 26) {
          gulls += pGull(cl(sx - 10, 5, w - 5), cl(h * 0.24, 2, h - 3), Math.min(4.2, h * 0.22));
          if (px - x0 > 55) gulls += pGull(cl(sx - 24, 5, w - 5), cl(h * 0.32, 2, h - 3), Math.min(3.4, h * 0.18));
        }
        out += P(backSw, 'fill="' + c.dim + '" fill-opacity="0.48"') +
          P(foreSw, 'fill="' + c.acc + '" fill-opacity="0.72" stroke="' + c.ink + '" stroke-opacity="0.7" stroke-width="0.9"') +
          P(sail, 'fill="' + c.ink + '" fill-opacity="0.95" stroke="' + c.acc + '" stroke-width="0.7"') +
          P(battens, 'fill="none" stroke="' + c.acc + '" stroke-width="0.8"') +
          P(gulls, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.88" stroke-width="0.95" stroke-linecap="round"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rIn = r * 0.67, rMid = r * 0.80, rOut = r * 0.94;
      // Tilted wave crests around ring + battened sail panels along 0..p + V seagulls
      var bg = pCircleStroke(0, 0, rMid);
      var n = 12;
      var bgWaves = '', litWaves = '', sails = '', battens = '', gulls = '';
      for (var i = 0; i < n; i++) {
        var t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) * 0.5;
        var a0 = TOP + t0 * TAU, a1 = TOP + t1 * TAU, am = TOP + tm * TAU;
        // Tilted curling ocean wave crest strictly in [0.66*r, 0.95*r]
        var waveCrest = 'M' + f(Math.cos(a0) * rIn) + ',' + f(Math.sin(a0) * rIn) +
          'Q' + f(Math.cos(am - 0.04) * rOut) + ',' + f(Math.sin(am - 0.04) * rOut) + ' ' +
          f(Math.cos(a1) * (rIn + r * 0.06)) + ',' + f(Math.sin(a1) * (rIn + r * 0.06));
        if (p > 0.005 && tm <= p) {
          litWaves += waveCrest;
          // Billowing sail segment with vertical batten rib
          var sailSeg = 'M' + f(Math.cos(a0 + 0.04) * (rIn + r * 0.03)) + ',' + f(Math.sin(a0 + 0.04) * (rIn + r * 0.03)) +
            'Q' + f(Math.cos(am) * (rOut - r * 0.01)) + ',' + f(Math.sin(am) * (rOut - r * 0.01)) + ' ' +
            f(Math.cos(a1 - 0.04) * (rIn + r * 0.03)) + ',' + f(Math.sin(a1 - 0.04) * (rIn + r * 0.03)) +
            'Q' + f(Math.cos(am) * (rMid - r * 0.04)) + ',' + f(Math.sin(am) * (rMid - r * 0.04)) + ' ' +
            f(Math.cos(a0 + 0.04) * (rIn + r * 0.03)) + ',' + f(Math.sin(a0 + 0.04) * (rIn + r * 0.03)) + 'Z';
          sails += sailSeg;
          battens += pLine(Math.cos(am) * (rIn + r * 0.06), Math.sin(am) * (rIn + r * 0.06), Math.cos(am) * (rOut - r * 0.04), Math.sin(am) * (rOut - r * 0.04));
          if (i % 3 === 1) {
            gulls += pGull(Math.cos(am) * (rOut - r * 0.02), Math.sin(am) * (rOut - r * 0.02), r * 0.042, r * 0.018);
          }
        } else {
          bgWaves += waveCrest;
        }
      }
      return P(bg + bgWaves, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.25" stroke-width="0.9"') +
        P(sails, 'fill="' + c.acc + '" fill-opacity="0.72" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="0.85"') +
        P(battens, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.72" stroke-width="0.75"') +
        P(litWaves, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.022)) + '" stroke-linecap="round"') +
        P(gulls, 'fill="none" stroke="' + c.ink + '" stroke-width="1" stroke-linecap="round"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var back = '', fore = '', foam = '', gulls = '';
      for (var i = 0; i < n; i++) {
        var x0 = i * step, x1 = (i + 1) * step;
        var bh = Math.max(3, arr[i] * (h - 3));
        var yTop = cl(h - bh, 1.5, h - 2);
        // Tilted curling ocean wave crest per column
        var crestX = cl(x0 + step * 0.72, 0.5, w - 0.5);
        fore += 'M' + f(x0) + ',' + f(h) +
          'Q' + f(x0 + step * 0.25) + ',' + f(h - bh * 0.65) + ' ' + f(crestX) + ',' + f(yTop) +
          'Q' + f(cl(x1 + step * 0.08, 0, w)) + ',' + f(h - bh * 0.42) + ' ' + f(x1) + ',' + f(h) + 'Z';
        back += 'M' + f(x0) + ',' + f(h) +
          'Q' + f(x0 + step * 0.5) + ',' + f(cl(yTop + bh * 0.35, 1, h)) + ' ' + f(x1) + ',' + f(h) + 'Z';
        foam += 'M' + f(cl(crestX - step * 0.28, 0.5, w - 0.5)) + ',' + f(cl(yTop + bh * 0.18, 1, h - 1)) +
          'Q' + f(crestX) + ',' + f(yTop) + ' ' + f(cl(crestX + step * 0.16, 0.5, w - 0.5)) + ',' + f(cl(yTop + bh * 0.24, 1, h - 1));
        if (arr[i] > 0.65 && i % 3 === 0) {
          gulls += pGull(cl(crestX, 4, w - 4), cl(yTop - 2.5, 2, h - 3), cl(step * 0.36, 2.2, 4.8));
        }
      }
      return P(fore, 'fill="' + c.dim + '" fill-opacity="0.46" stroke="' + c.dim + '" stroke-opacity="0.65" stroke-width="0.7"') +
        P(back, 'fill="' + c.acc + '" fill-opacity="0.52"') +
        P(foam, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.92" stroke-width="1.2" stroke-linecap="round"') +
        P(gulls, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.9" stroke-width="0.95" stroke-linecap="round"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var l1 = '', l2 = '', l3 = '', gulls = '';
      var stride = Math.max(1, Math.floor(n / 6));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        var cmd = i === 0 ? 'M' : 'L';
        l1 += cmd + f(x) + ',' + f(y);
        l2 += cmd + f(x) + ',' + f(cl(y + 4 + Math.sin(i * 0.9) * 1.6, 1, h - 1));
        l3 += cmd + f(x) + ',' + f(cl(y + 8 + Math.cos(i * 0.7) * 1.6, 1, h - 1));
        if (i % stride === 0 && arr[i] > 0.5) {
          gulls += pGull(cl(x, 5, w - 5), cl(y - 3.5, 2, h - 3), 3.6);
        }
      }
      return P(l3, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.34" stroke-width="1.1"') +
        P(l2, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.65" stroke-width="1.35"') +
        P(l1, 'fill="none" stroke="' + c.ink + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') +
        P(gulls, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.9" stroke-width="0.95" stroke-linecap="round"');
    },
    mark: function (on, s, c) {
      var wave = 'M' + f(s * 0.1) + ',' + f(s * 0.84) + 'Q' + f(s * 0.32) + ',' + f(s * 0.68) + ' ' + f(s * 0.52) + ',' + f(s * 0.8) + 'T' + f(s * 0.92) + ',' + f(s * 0.74);
      var sail = 'M' + f(s * 0.24) + ',' + f(s * 0.18) +
        'Q' + f(s * 0.56) + ',' + f(s * 0.12) + ' ' + f(s * 0.78) + ',' + f(s * 0.22) +
        'Q' + f(s * 0.88) + ',' + f(s * 0.46) + ' ' + f(s * 0.74) + ',' + f(s * 0.68) +
        'Q' + f(s * 0.48) + ',' + f(s * 0.6) + ' ' + f(s * 0.24) + ',' + f(s * 0.68) +
        'Q' + f(s * 0.34) + ',' + f(s * 0.42) + ' ' + f(s * 0.24) + ',' + f(s * 0.18) + 'Z';
      var ribs = 'M' + f(s * 0.44) + ',' + f(s * 0.17) + 'Q' + f(s * 0.54) + ',' + f(s * 0.42) + ' ' + f(s * 0.42) + ',' + f(s * 0.64) +
        'M' + f(s * 0.62) + ',' + f(s * 0.19) + 'Q' + f(s * 0.72) + ',' + f(s * 0.44) + ' ' + f(s * 0.6) + ',' + f(s * 0.65);
      if (!on) {
        return P(sail, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="0.95"') +
          P(wave, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.48" stroke-width="1"');
      }
      return P(sail, 'fill="' + c.acc + '" fill-opacity="0.92" stroke="' + c.ink + '" stroke-width="0.8"') +
        P(ribs, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="0.9"') +
        P(wave, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.1, s * 0.065)) + '" stroke-linecap="round"') +
        P(pGull(s * 0.78, s * 0.14, s * 0.12), 'fill="none" stroke="' + c.ink + '" stroke-width="0.95" stroke-linecap="round"');
    },
    cell: function (on, today, s, c) {
      var wave = 'M' + f(s * 0.12) + ',' + f(s * 0.78) + 'Q' + f(s * 0.42) + ',' + f(s * 0.6) + ' ' + f(s * 0.88) + ',' + f(s * 0.72);
      var out = '';
      if (on) {
        var sail = 'M' + f(s * 0.24) + ',' + f(s * 0.2) + 'Q' + f(s * 0.56) + ',' + f(s * 0.16) + ' ' + f(s * 0.76) + ',' + f(s * 0.24) +
          'Q' + f(s * 0.84) + ',' + f(s * 0.46) + ' ' + f(s * 0.72) + ',' + f(s * 0.64) +
          'L' + f(s * 0.24) + ',' + f(s * 0.64) + 'Q' + f(s * 0.34) + ',' + f(s * 0.42) + ' ' + f(s * 0.24) + ',' + f(s * 0.2) + 'Z';
        var rib = 'M' + f(s * 0.5) + ',' + f(s * 0.19) + 'Q' + f(s * 0.6) + ',' + f(s * 0.42) + ' ' + f(s * 0.48) + ',' + f(s * 0.64);
        out += P(sail, 'fill="' + c.acc + '" fill-opacity="0.92"') +
          P(rib, 'fill="none" stroke="' + c.ink + '" stroke-width="0.95"') +
          P(wave, 'fill="none" stroke="' + c.ink + '" stroke-width="1.2" stroke-linecap="round"');
      } else {
        out += P(wave, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round"') +
          P('M' + f(s * 0.18) + ',' + f(s * 0.54) + 'Q' + f(s * 0.5) + ',' + f(s * 0.4) + ' ' + f(s * 0.82) + ',' + f(s * 0.5), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="0.85"');
      }
      if (today) {
        var frame = pRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);
        out += P(frame, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.15"') +
          P(pGull(s * 0.74, s * 0.2, s * 0.13), 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1" stroke-linecap="round"');
      }
      return out;
    },
    disc: function (s, c) {
      // Tilted multi-layer ocean waves + billowing ribbed sail (NO logo!) + V seagulls
      var w1 = 'M' + f(s * 0.06) + ',' + f(s * 0.72) + 'Q' + f(s * 0.34) + ',' + f(s * 0.56) + ' ' + f(s * 0.64) + ',' + f(s * 0.64) + 'T' + f(s * 0.94) + ',' + f(s * 0.56) + 'L' + f(s * 0.94) + ',' + f(s * 0.92) + 'H' + f(s * 0.06) + 'Z';
      var w2 = 'M' + f(s * 0.06) + ',' + f(s * 0.82) + 'Q' + f(s * 0.38) + ',' + f(s * 0.66) + ' ' + f(s * 0.7) + ',' + f(s * 0.76) + 'T' + f(s * 0.94) + ',' + f(s * 0.68) + 'L' + f(s * 0.94) + ',' + f(s * 0.94) + 'H' + f(s * 0.06) + 'Z';
      var mast = pLine(s * 0.48, s * 0.14, s * 0.48, s * 0.68);
      var sail = 'M' + f(s * 0.25) + ',' + f(s * 0.2) +
        'Q' + f(s * 0.5) + ',' + f(s * 0.14) + ' ' + f(s * 0.75) + ',' + f(s * 0.22) +
        'Q' + f(s * 0.86) + ',' + f(s * 0.42) + ' ' + f(s * 0.72) + ',' + f(s * 0.62) +
        'Q' + f(s * 0.5) + ',' + f(s * 0.56) + ' ' + f(s * 0.25) + ',' + f(s * 0.62) +
        'Q' + f(s * 0.35) + ',' + f(s * 0.4) + ' ' + f(s * 0.25) + ',' + f(s * 0.2) + 'Z';
      var battens = 'M' + f(s * 0.38) + ',' + f(s * 0.18) + 'Q' + f(s * 0.48) + ',' + f(s * 0.39) + ' ' + f(s * 0.37) + ',' + f(s * 0.59) +
        'M' + f(s * 0.52) + ',' + f(s * 0.17) + 'Q' + f(s * 0.62) + ',' + f(s * 0.39) + ' ' + f(s * 0.5) + ',' + f(s * 0.58) +
        'M' + f(s * 0.65) + ',' + f(s * 0.19) + 'Q' + f(s * 0.75) + ',' + f(s * 0.41) + ' ' + f(s * 0.63) + ',' + f(s * 0.6);
      var gulls = pGull(s * 0.22, s * 0.22, s * 0.085) + pGull(s * 0.8, s * 0.28, s * 0.07) + pGull(s * 0.72, s * 0.14, s * 0.055);
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.45), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.35" stroke-width="' + f(s * 0.016) + '"') +
        P(w1, 'fill="' + c.dim + '" fill-opacity="0.38"') +
        P(w2, 'fill="' + c.dim + '" fill-opacity="0.62" stroke="' + c.ink + '" stroke-opacity="0.7" stroke-width="0.9"') +
        P(mast, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.025) + '"') +
        P(sail, 'fill="' + c.acc + '" fill-opacity="0.92" stroke="' + c.ink + '" stroke-width="' + f(s * 0.018) + '"') +
        P(battens, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.78" stroke-width="' + f(s * 0.014) + '"') +
        P(gulls, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.018) + '" stroke-linecap="round"');
    },
    sep: function (w, c) {
      var mx = w * 0.5;
      var w1 = 'M2,7.5Q' + f(w * 0.18) + ',3 ' + f(w * 0.34) + ',6.5T' + f(w * 0.66) + ',6T' + f(w - 2) + ',5';
      var w2 = 'M4,9Q' + f(w * 0.25) + ',5.2 ' + f(w * 0.5) + ',8T' + f(w - 4) + ',7.5';
      var sail = 'M' + f(mx - 4.5) + ',1.4Q' + f(mx) + ',0.8 ' + f(mx + 4.5) + ',1.6Q' + f(mx + 6) + ',4.4 ' + f(mx + 4) + ',6.8L' + f(mx - 4.5) + ',6.8Q' + f(mx - 3) + ',4 ' + f(mx - 4.5) + ',1.4Z';
      var rib = pLine(mx + 0.5, 1.4, mx + 0.5, 6.8);
      var gulls = pGull(w * 0.24, 3, 4) + pGull(w * 0.76, 2.8, 3.6);
      return P(w2, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="1"') +
        P(w1, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="1.2"') +
        P(sail, 'fill="' + c.acc + '" fill-opacity="0.92"') +
        P(rib, 'fill="none" stroke="' + c.ink + '" stroke-width="0.7"') +
        P(gulls, 'fill="none" stroke="' + c.ink + '" stroke-width="0.9" stroke-linecap="round"');
    }
  };

  // =========================================================================
  // 71 — Dải khăn đỏ: vệt mực cọ: dải khăn uốn có mép tơi, vết mực bắn, lưỡi kiếm mảnh
  // =========================================================================
  KIT['71'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = 2, x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      // Slender sword blade spine spanning full bar (dim unfilled, sharp ink filled)
      var bladeBg = 'M' + f(x0) + ',' + f(cy - 0.8) + 'H' + f(x1 - 7) + 'L' + f(x1) + ',' + f(cy) + 'L' + f(x1 - 7) + ',' + f(cy + 0.8) + 'H' + f(x0) + 'Z';
      var out = P(bladeBg, 'fill="' + c.dim + '" fill-opacity="0.28"');
      if (p > 0.005) {
        // Undulating frayed-edge crimson brush scarf ribbon across 0..p
        var steps = Math.max(10, Math.ceil((px - x0) / 14));
        var topP = '', botP = '';
        for (var i = 0; i <= steps; i++) {
          var t = i / steps;
          var x = x0 + (px - x0) * t;
          var wave = Math.sin(t * PI * 2.6) * h * 0.24;
          var wid = h * (0.18 + 0.14 * Math.sin(t * PI)) * (1 - t * 0.25);
          var fray = (hsh(i, 71) - 0.5) * h * 0.14;
          topP += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(cy + wave - wid + fray, 0.8, h - 0.8));
        }
        for (var j = steps; j >= 0; j--) {
          var t2 = j / steps;
          var x2 = x0 + (px - x0) * t2;
          var wave2 = Math.sin(t2 * PI * 2.6) * h * 0.24;
          var wid2 = h * (0.18 + 0.14 * Math.sin(t2 * PI)) * (1 - t2 * 0.25);
          var fray2 = (hsh(j + 11, 71) - 0.5) * h * 0.14;
          botP += 'L' + f(x2) + ',' + f(cl(cy + wave2 + wid2 + fray2, 0.8, h - 0.8));
        }
        var scarf = topP + botP + 'Z';
        // Slender sharp blade slicing through to px
        var tipL = Math.min(8, (px - x0) * 0.25);
        var blade = 'M' + f(x0) + ',' + f(cy - 1) + 'H' + f(px - tipL) + 'L' + f(px) + ',' + f(cy) + 'L' + f(px - tipL) + ',' + f(cy + 1) + 'H' + f(x0) + 'Z';
        // Ink splatter droplets
        var splatInk = '', splatAcc = '';
        for (var k = 0; k < 10; k++) {
          var kt = (k + 0.3) / 10;
          if (kt > p) break;
          var sx = x0 + span * kt;
          var sy = cl(cy + (hsh(k + 3, 71) - 0.5) * h * 0.82, 1.4, h - 1.4);
          var sr = cl(h * (0.06 + hsh(k + 17, 71) * 0.08), 0.7, 2.1);
          if (k % 2 === 0) splatInk += pDot(sx, sy, sr);
          else splatAcc += pDot(sx, sy, sr * 0.9);
        }
        out += P(scarf, 'fill="' + c.acc + '" fill-opacity="0.92"') +
          P(blade, 'fill="' + c.ink + '" fill-opacity="0.95"') +
          P(splatInk, 'fill="' + c.ink + '" fill-opacity="0.85"') +
          P(splatAcc, 'fill="' + c.acc + '" fill-opacity="0.82"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rMid = r * 0.80, rIn = r * 0.67, rOut = r * 0.94;
      var bg = pCircleStroke(0, 0, rMid);
      var out = P(bg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.26" stroke-width="' + f(Math.max(1, r * 0.018)) + '"');
      if (p > 0.005) {
        // Undulating frayed-edge crimson brush scarf along 0..p strictly inside [0.66*r, 0.95*r]
        var steps = Math.max(10, Math.ceil(p * 40));
        var pA = '', pB = '';
        for (var i = 0; i <= steps; i++) {
          var u = i / steps;
          var a = TOP + u * p * TAU;
          var wob = Math.sin(u * PI * 3.5) * r * 0.045;
          var hw = r * (0.042 + 0.032 * Math.sin(u * PI));
          var fray = (hsh(i, 71) - 0.5) * r * 0.028;
          var ro = cl(rMid + wob + hw + fray, rIn, rOut);
          pA += (i === 0 ? 'M' : 'L') + f(Math.cos(a) * ro) + ',' + f(Math.sin(a) * ro);
        }
        for (var j = steps; j >= 0; j--) {
          var u2 = j / steps;
          var a2 = TOP + u2 * p * TAU;
          var wob2 = Math.sin(u2 * PI * 3.5) * r * 0.045;
          var hw2 = r * (0.042 + 0.032 * Math.sin(u2 * PI));
          var fray2 = (hsh(j + 13, 71) - 0.5) * r * 0.028;
          var ri = cl(rMid + wob2 - hw2 + fray2, rIn, rOut);
          pB += 'L' + f(Math.cos(a2) * ri) + ',' + f(Math.sin(a2) * ri);
        }
        var scarf = pA + pB + 'Z';
        var bladeArc = arcD(rMid, TOP, TOP + p * TAU);
        var splat = '';
        for (var k = 0; k < 12; k++) {
          var t = (k + 0.25) / 12;
          if (t > p) break;
          var ak = TOP + t * TAU;
          var rk = cl(rMid + (hsh(k + 5, 71) - 0.5) * (rOut - rIn) * 0.82, rIn + r * 0.02, rOut - r * 0.02);
          splat += pDot(Math.cos(ak) * rk, Math.sin(ak) * rk, r * (0.015 + hsh(k + 19, 71) * 0.018));
        }
        out += P(scarf, 'fill="' + c.acc + '" fill-opacity="0.9"') +
          P(bladeArc, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.022)) + '" stroke-linecap="round"') +
          P(splat, 'fill="' + c.ink + '" fill-opacity="0.88"');
      }
      return out;
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var blades = '', scarf = '', splat = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - 2));
        var yTop = cl(h - bh, 1, h - 2);
        var hw = cl(step * 0.34, 1.2, 4.8);
        if (i % 3 === 1) {
          // Slender sharp vertical blade stroke
          blades += 'M' + f(cx - hw * 0.36) + ',' + f(h) + 'L' + f(cx - hw * 0.22) + ',' + f(yTop + bh * 0.18) +
            'L' + f(cx) + ',' + f(yTop) + 'L' + f(cx + hw * 0.28) + ',' + f(yTop + bh * 0.18) + 'L' + f(cx + hw * 0.36) + ',' + f(h) + 'Z';
        } else {
          // Undulating frayed crimson brush whip
          var sway = (hsh(i, 71) - 0.5) * Math.min(step * 0.7, 6);
          scarf += 'M' + f(cl(cx - hw * 0.65, 0.5, w - 0.5)) + ',' + f(h) +
            'Q' + f(cl(cx - hw * 0.2 + sway, 0.5, w - 0.5)) + ',' + f(h - bh * 0.5) + ' ' + f(cl(cx + sway * 0.4, 0.5, w - 0.5)) + ',' + f(yTop) +
            'Q' + f(cl(cx + hw * 0.5 + sway, 0.5, w - 0.5)) + ',' + f(h - bh * 0.48) + ' ' + f(cl(cx + hw * 0.55, 0.5, w - 0.5)) + ',' + f(h) + 'Z';
        }
        if (arr[i] > 0.35) {
          splat += pDot(cl(cx + (hsh(i + 7, 71) - 0.5) * step * 0.7, 1.2, w - 1.2), cl(yTop - 1.5, 1.2, h - 1.2), cl(step * 0.11, 0.8, 1.8));
        }
      }
      return P(scarf, 'fill="' + c.acc + '" fill-opacity="0.88"') +
        P(blades, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(splat, 'fill="' + c.ink + '" fill-opacity="0.82"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var blade = '', scarfTop = '', scarfBot = '', splat = '';
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        blade += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        var th = 1.6 + hsh(i, 71) * 2.2;
        scarfTop += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y - th, 0.8, h - 0.8));
      }
      for (var j = n - 1; j >= 0; j--) {
        var x2 = gx(j, n, w, pad), y2 = gy(arr[j], h, pad);
        var th2 = 1.6 + hsh(j + 9, 71) * 2.2;
        scarfBot += 'L' + f(x2) + ',' + f(cl(y2 + th2, 0.8, h - 0.8));
      }
      var stride = Math.max(1, Math.floor(n / 9));
      for (var k = 0; k < n; k += stride) {
        var sx = gx(k, n, w, pad), sy = gy(arr[k], h, pad);
        splat += pDot(cl(sx + (hsh(k + 3, 71) - 0.5) * 7, 1.5, w - 1.5), cl(sy + (hsh(k + 15, 71) - 0.5) * 9, 1.5, h - 1.5), 1.4);
      }
      return P(scarfTop + scarfBot + 'Z', 'fill="' + c.acc + '" fill-opacity="0.72"') +
        P(blade, 'fill="none" stroke="' + c.ink + '" stroke-width="1.5" stroke-linecap="square"') +
        P(splat, 'fill="' + c.ink + '" fill-opacity="0.88"');
    },
    mark: function (on, s, c) {
      var blade = 'M' + f(s * 0.14) + ',' + f(s * 0.86) + 'L' + f(s * 0.86) + ',' + f(s * 0.14) + 'L' + f(s * 0.78) + ',' + f(s * 0.28) + 'L' + f(s * 0.22) + ',' + f(s * 0.84) + 'Z';
      if (!on) {
        return P(blade, 'fill="' + c.dim + '" fill-opacity="0.38"') +
          P(pDot(s * 0.26, s * 0.3, s * 0.06) + pDot(s * 0.74, s * 0.72, s * 0.05), 'fill="' + c.dim + '" fill-opacity="0.35"');
      }
      var scarf = 'M' + f(s * 0.1) + ',' + f(s * 0.44) +
        'C' + f(s * 0.34) + ',' + f(s * 0.18) + ' ' + f(s * 0.62) + ',' + f(s * 0.74) + ' ' + f(s * 0.9) + ',' + f(s * 0.42) +
        'L' + f(s * 0.88) + ',' + f(s * 0.56) +
        'C' + f(s * 0.6) + ',' + f(s * 0.88) + ' ' + f(s * 0.34) + ',' + f(s * 0.34) + ' ' + f(s * 0.12) + ',' + f(s * 0.58) + 'Z';
      var splat = pDot(s * 0.22, s * 0.24, s * 0.065) + pDot(s * 0.78, s * 0.76, s * 0.06) + pDot(s * 0.68, s * 0.24, s * 0.045);
      return P(scarf, 'fill="' + c.acc + '" fill-opacity="0.95"') +
        P(blade, 'fill="' + c.ink + '"') +
        P(splat, 'fill="' + c.ink + '"');
    },
    cell: function (on, today, s, c) {
      var out = '';
      if (on) {
        var scarf = 'M' + f(s * 0.1) + ',' + f(s * 0.46) + 'Q' + f(s * 0.36) + ',' + f(s * 0.2) + ' ' + f(s * 0.54) + ',' + f(s * 0.5) + 'T' + f(s * 0.9) + ',' + f(s * 0.48) +
          'L' + f(s * 0.88) + ',' + f(s * 0.64) + 'Q' + f(s * 0.62) + ',' + f(s * 0.86) + ' ' + f(s * 0.46) + ',' + f(s * 0.58) + 'T' + f(s * 0.12) + ',' + f(s * 0.62) + 'Z';
        var splat = pDot(s * 0.24, s * 0.24, s * 0.06) + pDot(s * 0.78, s * 0.76, s * 0.055);
        out += P(scarf, 'fill="' + c.acc + '" fill-opacity="0.94"') + P(splat, 'fill="' + c.ink + '"');
      } else {
        out += P(pLine(s * 0.24, s * 0.76, s * 0.76, s * 0.24), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.42" stroke-width="1.2" stroke-linecap="round"');
      }
      if (today) {
        var blade = 'M' + f(s * 0.12) + ',' + f(s * 0.88) + 'L' + f(s * 0.88) + ',' + f(s * 0.12);
        var br = 'M' + f(s * 0.08) + ',' + f(s * 0.3) + 'V' + f(s * 0.08) + 'H' + f(s * 0.3) +
          'M' + f(s * 0.7) + ',' + f(s * 0.92) + 'H' + f(s * 0.92) + 'V' + f(s * 0.7);
        out += P(blade, 'fill="none" stroke="' + c.ink + '" stroke-width="1.35"') +
          P(br, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.3"');
      }
      return out;
    },
    disc: function (s, c) {
      // Diagonal slender blade + flowing tattered crimson scarf ribbon + lively ink splatters
      var blade = 'M' + f(s * 0.1) + ',' + f(s * 0.88) + 'L' + f(s * 0.84) + ',' + f(s * 0.12) + 'L' + f(s * 0.9) + ',' + f(s * 0.1) + 'L' + f(s * 0.86) + ',' + f(s * 0.18) + 'L' + f(s * 0.16) + ',' + f(s * 0.92) + 'Z';
      var scarf = 'M' + f(s * 0.08) + ',' + f(s * 0.62) +
        'C' + f(s * 0.24) + ',' + f(s * 0.26) + ' ' + f(s * 0.56) + ',' + f(s * 0.82) + ' ' + f(s * 0.92) + ',' + f(s * 0.44) +
        'L' + f(s * 0.84) + ',' + f(s * 0.54) + 'L' + f(s * 0.9) + ',' + f(s * 0.6) +
        'C' + f(s * 0.54) + ',' + f(s * 0.92) + ' ' + f(s * 0.26) + ',' + f(s * 0.42) + ' ' + f(s * 0.12) + ',' + f(s * 0.74) +
        'L' + f(s * 0.18) + ',' + f(s * 0.66) + 'Z';
      var splatI = '', splatA = '';
      for (var i = 0; i < 14; i++) {
        var sx = s * (0.1 + hsh(i, 71) * 0.8);
        var sy = s * (0.1 + hsh(i + 11, 71) * 0.8);
        var sr = s * (0.012 + hsh(i + 5, 71) * 0.026);
        if (i % 3 === 0) splatA += pDot(sx, sy, sr);
        else splatI += pDot(sx, sy, sr);
      }
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.44), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="' + f(s * 0.015) + '" stroke-dasharray="14,4,4,3"') +
        P(scarf, 'fill="' + c.acc + '" fill-opacity="0.92"') +
        P(blade, 'fill="' + c.ink + '"') +
        P(splatI, 'fill="' + c.ink + '" fill-opacity="0.86"') +
        P(splatA, 'fill="' + c.acc + '" fill-opacity="0.82"');
    },
    sep: function (w, c) {
      var blade = 'M2,4.4H' + f(w - 10) + 'L' + f(w - 2) + ',5L' + f(w - 10) + ',5.6H2Z';
      var scarf = 'M' + f(w * 0.12) + ',6Q' + f(w * 0.3) + ',1.4 ' + f(w * 0.5) + ',5T' + f(w * 0.86) + ',4.4L' + f(w * 0.84) + ',6.4Q' + f(w * 0.68) + ',9 ' + f(w * 0.5) + ',6.5T' + f(w * 0.14) + ',7.4Z';
      var splat = pDot(w * 0.22, 2.2, 1.3) + pDot(w * 0.48, 8.2, 1.1) + pDot(w * 0.72, 2, 1.4) + pDot(w * 0.88, 7.8, 1.2);
      return P(scarf, 'fill="' + c.acc + '" fill-opacity="0.88"') +
        P(blade, 'fill="' + c.ink + '"') +
        P(splat, 'fill="' + c.ink + '" fill-opacity="0.85"');
    }
  };

  // =========================================================================
  // 72 — Trăng lưỡi liềm đen: trăng lưỡi liềm mực đen mép tơi tả, tàn lửa cam cuộn quanh
  // =========================================================================
  KIT['72'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = Math.min(h * 0.45, 9), x0 = pad, x1 = w - pad;
      var span = Math.max(1, x1 - x0), px = x0 + span * p;
      // Faint misty track
      var bg = pLine(x0, cy, x1, cy);
      var out = P(bg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="' + f(Math.max(2, h * 0.28)) + '" stroke-linecap="round"');
      if (p > 0.005) {
        // Ragged-edged black-ink brushstroke body
        var steps = Math.max(10, Math.ceil((px - x0) / 12));
        var topP = '', botP = '';
        for (var i = 0; i <= steps; i++) {
          var t = i / steps;
          var x = x0 + (px - x0) * t;
          var hh = h * (0.24 + 0.12 * Math.sin(t * PI));
          var jag = (hsh(i, 72) - 0.5) * h * 0.2;
          topP += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(cy - hh + jag, 0.8, h - 0.8));
        }
        for (var j = steps; j >= 0; j--) {
          var t2 = j / steps;
          var x2 = x0 + (px - x0) * t2;
          var hh2 = h * (0.24 + 0.12 * Math.sin(t2 * PI));
          var jag2 = (hsh(j + 11, 72) - 0.5) * h * 0.2;
          botP += 'L' + f(x2) + ',' + f(cl(cy + hh2 + jag2, 0.8, h - 0.8));
        }
        // Curling orange ember ribbon spiraling around the ink stroke
        var coil = '', sparks = '';
        for (var k = 0; k <= steps; k++) {
          var u = k / steps;
          var cx = x0 + (px - x0) * u;
          var sy = cl(cy + Math.sin(u * PI * 4.5) * h * 0.36, 1.2, h - 1.2);
          coil += (k === 0 ? 'M' : 'L') + f(cx) + ',' + f(sy);
          if (k % 3 === 1) sparks += pDot(cx, cl(cy - Math.sin(u * PI * 4.5) * h * 0.34, 1.5, h - 1.5), cl(h * 0.09, 0.9, 2));
        }
        // Ragged ink crescent moon at frontier px
        var cr = cl(h * 0.46, 3.6, 11.5);
        var cres = pRaggedCrescent(cl(px, cr + 0.5, w - cr - 0.5), cy, cr, 0, 72);
        out += P(topP + botP + 'Z', 'fill="' + c.ink + '" fill-opacity="0.92"') +
          P(coil, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.92" stroke-width="' + f(Math.max(1.1, h * 0.1)) + '" stroke-linecap="round"') +
          P(sparks, 'fill="' + c.acc + '"') +
          P(cres, 'fill="' + c.ink + '" stroke="' + c.acc + '" stroke-opacity="0.65" stroke-width="0.65"');
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rIn = r * 0.67, rMid = r * 0.81, rOut = r * 0.95;
      var bg = pCircleStroke(0, 0, rMid);
      var out = P(bg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.25" stroke-width="' + f(Math.max(1.4, r * 0.032)) + '"');
      if (p > 0.005) {
        // Ragged tattered ink crescent swelling along TOP .. TOP + p*TAU (strictly in [0.66*r, 0.96*r])
        var steps = Math.max(12, Math.ceil(p * 44));
        var dA = '', dB = '', emberCoil = '', sparks = '';
        for (var i = 0; i <= steps; i++) {
          var u = i / steps;
          var a = TOP + u * p * TAU;
          var bell = Math.sin(u * PI);
          var hw = r * (0.018 + 0.095 * bell);
          var jag = (hsh(i * 3, 72) - 0.35) * r * 0.05 * bell;
          var ro = cl(rMid + hw + jag, rIn, rOut);
          dA += (i === 0 ? 'M' : 'L') + f(Math.cos(a) * ro) + ',' + f(Math.sin(a) * ro);
          var er = cl(rMid + Math.sin(u * PI * 5.5) * r * 0.11, rIn + r * 0.01, rOut - r * 0.01);
          emberCoil += (i === 0 ? 'M' : 'L') + f(Math.cos(a) * er) + ',' + f(Math.sin(a) * er);
          if (i % 4 === 2) {
            var sr = cl(rMid - Math.sin(u * PI * 5.5) * r * 0.1, rIn + r * 0.02, rOut - r * 0.02);
            sparks += pDot(Math.cos(a) * sr, Math.sin(a) * sr, r * (0.016 + hsh(i, 72) * 0.016));
          }
        }
        for (var j = steps; j >= 0; j--) {
          var u2 = j / steps;
          var a2 = TOP + u2 * p * TAU;
          var bell2 = Math.sin(u2 * PI);
          var hw2 = r * (0.018 + 0.095 * bell2);
          var jag2 = (hsh(j * 5 + 9, 72) - 0.5) * r * 0.028 * bell2;
          var ri = cl(rMid - hw2 + jag2, rIn, rOut);
          dB += 'L' + f(Math.cos(a2) * ri) + ',' + f(Math.sin(a2) * ri);
        }
        out += P(dA + dB + 'Z', 'fill="' + c.ink + '" fill-opacity="0.94"') +
          P(emberCoil, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.92" stroke-width="' + f(Math.max(1.2, r * 0.022)) + '" stroke-linecap="round"') +
          P(sparks, 'fill="' + c.acc + '"');
      }
      return out;
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var inkP = '', mist = '', coil = '', sparks = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - 2));
        var yTop = cl(h - bh, 1, h - 2);
        var hw = cl(step * 0.38, 1.4, 5.2);
        var jag = (hsh(i, 72) - 0.5) * Math.min(step * 0.35, 3.5);
        // Ragged curved crescent-hook ink pillar
        inkP += 'M' + f(cl(cx - hw, 0.5, w - 0.5)) + ',' + f(h) +
          'Q' + f(cl(cx - hw * 0.7 + jag, 0.5, w - 0.5)) + ',' + f(h - bh * 0.55) + ' ' + f(cl(cx + jag * 0.5, 0.5, w - 0.5)) + ',' + f(yTop) +
          'Q' + f(cl(cx + hw * 0.35, 0.5, w - 0.5)) + ',' + f(h - bh * 0.45) + ' ' + f(cl(cx + hw * 0.85, 0.5, w - 0.5)) + ',' + f(h) + 'Z';
        mist += pLine(cx, h, cx, cl(yTop + bh * 0.2, 1, h));
        var cy = cl(yTop + bh * 0.35 + Math.sin(i * 1.1) * 3, 2, h - 2);
        coil += (i === 0 ? 'M' : 'L') + f(cx) + ',' + f(cy);
        if (arr[i] > 0.3) {
          sparks += pDot(cl(cx + jag, 1.5, w - 1.5), cl(yTop + 1.5, 1.5, h - 1.5), cl(step * 0.13, 0.9, 2.2));
        }
      }
      return P(mist, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.34" stroke-width="' + f(cl(step * 0.4, 2, 6)) + '"') +
        P(inkP, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(coil, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.9" stroke-width="1.35" stroke-linecap="round"') +
        P(sparks, 'fill="' + c.acc + '"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var inkA = '', inkB = '', coil = '', sparks = '';
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        var j = 1.6 + hsh(i, 72) * 2.2;
        inkA += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y - j, 0.8, h - 0.8));
        var sy = cl(y + Math.sin(i * 1.45) * 4.5, 1.2, h - 1.2);
        coil += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(sy);
        if (i % Math.max(1, Math.floor(n / 10)) === 0) {
          sparks += pDot(x, cl(y - Math.sin(i * 1.45) * 4.5, 1.5, h - 1.5), 1.6);
        }
      }
      for (var k = n - 1; k >= 0; k--) {
        var x2 = gx(k, n, w, pad), y2 = gy(arr[k], h, pad);
        var j2 = 1.6 + hsh(k + 7, 72) * 2.2;
        inkB += 'L' + f(x2) + ',' + f(cl(y2 + j2, 0.8, h - 0.8));
      }
      return P(inkA + inkB + 'Z', 'fill="' + c.ink + '" fill-opacity="0.88"') +
        P(coil, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.95" stroke-width="1.45" stroke-linecap="round"') +
        P(sparks, 'fill="' + c.acc + '"');
    },
    mark: function (on, s, c) {
      var cres = pRaggedCrescent(s * 0.5, s * 0.5, s * 0.43, -0.35, 72);
      if (!on) {
        return P(cres, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.52" stroke-width="' + f(Math.max(0.9, s * 0.055)) + '"');
      }
      var swirl = arcD(s * 0.37, -PI * 0.65, PI * 0.72, s * 0.5, s * 0.5);
      var sp = pDot(s * 0.76, s * 0.28, s * 0.065) + pDot(s * 0.82, s * 0.54, s * 0.05) + pDot(s * 0.64, s * 0.8, s * 0.055);
      return P(cres, 'fill="' + c.ink + '"') +
        P(swirl, 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1.2, s * 0.075)) + '" stroke-linecap="round"') +
        P(sp, 'fill="' + c.acc + '"');
    },
    cell: function (on, today, s, c) {
      var cres = pRaggedCrescent(s * 0.5, s * 0.5, s * 0.39, -0.3, 72);
      var out = '';
      if (on) {
        var coil = arcD(s * 0.34, -PI * 0.45, PI * 0.68, s * 0.5, s * 0.5);
        out += P(cres, 'fill="' + c.ink + '"') +
          P(coil, 'fill="none" stroke="' + c.acc + '" stroke-width="1.35" stroke-linecap="round"') +
          P(pDot(s * 0.78, s * 0.34, s * 0.065) + pDot(s * 0.74, s * 0.68, s * 0.05), 'fill="' + c.acc + '"');
      } else {
        out += P(cres, 'fill="' + c.dim + '" fill-opacity="0.18" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="0.85"');
      }
      if (today) {
        var ring = arcD(s * 0.45, -PI * 0.8, PI * 0.9, s * 0.5, s * 0.5);
        out += P(ring, 'fill="none" stroke="' + c.acc + '" stroke-width="1.3" stroke-linecap="round"') +
          P(pDot(s * 0.16, s * 0.2, s * 0.055) + pDot(s * 0.84, s * 0.8, s * 0.055), 'fill="' + (on ? c.acc : c.ink) + '"');
      }
      return out;
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var mist = pCircleStroke(cx, cy, R * 0.96) + pCircleStroke(cx, cy, R * 0.82);
      var cres = pRaggedCrescent(cx, cy, R, -0.25, 72);
      var swirl1 = 'M' + f(s * 0.62) + ',' + f(s * 0.14) +
        'C' + f(s * 0.92) + ',' + f(s * 0.26) + ' ' + f(s * 0.88) + ',' + f(s * 0.78) + ' ' + f(s * 0.46) + ',' + f(s * 0.88) +
        'C' + f(s * 0.16) + ',' + f(s * 0.92) + ' ' + f(s * 0.14) + ',' + f(s * 0.56) + ' ' + f(s * 0.36) + ',' + f(s * 0.48);
      var swirl2 = 'M' + f(s * 0.7) + ',' + f(s * 0.26) +
        'Q' + f(s * 0.84) + ',' + f(s * 0.52) + ' ' + f(s * 0.6) + ',' + f(s * 0.74);
      var embers = '';
      for (var i = 0; i < 10; i++) {
        var a = -0.9 + i * 0.52;
        var rr = R * (0.58 + hsh(i, 72) * 0.38);
        embers += pDot(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, s * (0.015 + hsh(i + 5, 72) * 0.02));
      }
      return P(mist, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="' + f(s * 0.025) + '" stroke-dasharray="10,4,4,3"') +
        P(cres, 'fill="' + c.ink + '"') +
        P(swirl1, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.95" stroke-width="' + f(s * 0.026) + '" stroke-linecap="round"') +
        P(swirl2, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.65" stroke-width="' + f(s * 0.015) + '" stroke-linecap="round"') +
        P(embers, 'fill="' + c.acc + '"');
    },
    sep: function (w, c) {
      var mx = w * 0.5;
      var cres = pRaggedCrescent(mx, 5, 4.5, -0.2, 72);
      var strokeL = 'M2,5.4L' + f(w * 0.22) + ',4.2L' + f(mx - 7) + ',5.2L' + f(w * 0.22) + ',6Z';
      var strokeR = 'M' + f(mx + 7) + ',4.8L' + f(w * 0.78) + ',4L' + f(w - 2) + ',5L' + f(w * 0.78) + ',6Z';
      var coil = 'M' + f(w * 0.14) + ',6.5Q' + f(w * 0.32) + ',1.6 ' + f(mx - 6) + ',5M' + f(mx + 6) + ',5Q' + f(w * 0.68) + ',8.4 ' + f(w * 0.86) + ',3.5';
      var sp = pDot(mx + 6.5, 2.5, 1.1) + pDot(mx - 6.5, 7.5, 1.1) + pDot(w * 0.28, 3.2, 1) + pDot(w * 0.72, 6.8, 1);
      return P(strokeL + strokeR, 'fill="' + c.ink + '" fill-opacity="0.88"') +
        P(coil, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.9" stroke-width="1.15" stroke-linecap="round"') +
        P(cres, 'fill="' + c.ink + '"') +
        P(sp, 'fill="' + c.acc + '"');
    }
  };

  // =========================================================================
  // 73 — Trăng máu: đàn quạ dang cánh dạng bóng đen đơn giản, lông vũ rơi, vành trăng
  // =========================================================================
  KIT['73'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = 3, x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      // Blood-moon rim rail along bottom + faint upper moon-arc
      var rimBg = pLine(x0, h * 0.76, x1, h * 0.76) + pLine(x0, h * 0.86, x1, h * 0.86);
      var rimLit = p > 0.005 ? pLine(x0, h * 0.76, px, h * 0.76) : '';
      var rimGlow = p > 0.005 ? pLine(x0, h * 0.86, px, h * 0.86) : '';
      var dimCrows = '', litCrows = '', feathers = '';
      var n = Math.min(12, Math.max(5, Math.floor(w / 32)));
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var sx = x0 + span * t;
        var sy = cl(h * (0.34 + (hsh(i, 73) - 0.5) * 0.34), 3, h * 0.68);
        var sc = cl(h * (0.14 + hsh(i + 4, 73) * 0.1), 1.8, 4.8);
        var cr = pCrow(cl(sx, sc * 2.3, w - sc * 2.3), sy, sc, (hsh(i + 9, 73) - 0.5) * 0.35);
        if (t <= p && p > 0.005) {
          litCrows += cr;
          if (i % 2 === 0) {
            feathers += pFeather(cl(sx - sc * 1.4, 2, w - 2), cl(sy + h * 0.24, 2, h - 2), cl(h * 0.32, 3, 7), cl(h * 0.09, 0.8, 1.8), 0.5 + hsh(i, 73) * 0.5);
          }
        } else {
          dimCrows += cr;
        }
      }
      // Blood-moon rim badge at tip p
      var mr = cl(h * 0.4, 3, 9.5);
      var moonTip = p > 0.005 ? pCircleStroke(cl(px, mr + 0.8, w - mr - 0.8), cy, mr) : '';
      return P(rimBg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.28" stroke-width="1"') +
        P(dimCrows, 'fill="' + c.dim + '" fill-opacity="0.24"') +
        P(rimGlow, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.45" stroke-width="2.2"') +
        P(rimLit, 'fill="none" stroke="' + c.acc + '" stroke-width="1.6" stroke-linecap="round"') +
        P(feathers, 'fill="' + c.acc + '" fill-opacity="0.82"') +
        P(litCrows, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(moonTip, 'fill="' + c.acc + '" fill-opacity="0.24" stroke="' + c.acc + '" stroke-width="1.4"');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Crimson blood-moon rim strictly in [0.66*r, 0.96*r] + outstretched crows + falling feathers
      var rIn = r * 0.67, rMid = r * 0.80, rOut = r * 0.93;
      var bg = pCircleStroke(0, 0, rMid) + pCircleStroke(0, 0, rIn);
      var out = P(bg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.26" stroke-width="' + f(Math.max(1.2, r * 0.025)) + '"');
      if (p > 0.005) {
        var aEnd = TOP + p * TAU;
        var rimMain = arcD(rMid, TOP, aEnd);
        var rimInner = arcD(rIn + r * 0.03, TOP, aEnd);
        var crows = '', feathers = '';
        var n = 10;
        for (var i = 0; i < n; i++) {
          var t = (i + 0.4) / n;
          if (t > p) break;
          var a = TOP + t * TAU;
          var rr = rMid + (i % 2 === 0 ? r * 0.04 : -r * 0.03);
          var sc = r * (0.042 + hsh(i, 73) * 0.02);
          crows += pCrow(Math.cos(a) * rr, Math.sin(a) * rr, sc, a + PI * 0.5);
          if (i % 2 === 1) {
            var fa = a - 0.14;
            feathers += pFeather(Math.cos(fa) * (rOut - r * 0.02), Math.sin(fa) * (rOut - r * 0.02), r * 0.09, r * 0.024, fa + 0.6);
          }
        }
        out += P(rimInner, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.4" stroke-width="' + f(Math.max(2.5, r * 0.06)) + '"') +
          P(rimMain, 'fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(2, r * 0.045)) + '" stroke-linecap="round"') +
          P(feathers, 'fill="' + c.acc + '" fill-opacity="0.88"') +
          P(crows, 'fill="' + c.ink + '" fill-opacity="0.95"');
      }
      return out;
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var bars = '', crows = '', feathers = '';
      var rim = pLine(0, h - 1, w, h - 1);
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - 4));
        var yTop = cl(h - bh, 2.5, h - 2);
        var bw = cl(step * 0.34, 1.2, 4.4);
        bars += pRect(cx - bw * 0.5, yTop + 2, bw, Math.max(1, h - yTop - 2));
        if (arr[i] > 0.34 && (i % 2 === 0 || n <= 16)) {
          var sc = cl(step * 0.3, 1.6, 4.4);
          crows += pCrow(cl(cx, sc * 2.2, w - sc * 2.2), cl(yTop, sc * 1.1, h - 2), sc, (hsh(i, 73) - 0.5) * 0.35);
        } else if (arr[i] > 0.18) {
          feathers += pFeather(cl(cx, 2, w - 2), cl(yTop + 2, 2, h - 2), cl(step * 0.55, 3, 7), cl(step * 0.16, 0.9, 2), 0.7 + hsh(i, 73) * 0.5);
        }
      }
      return P(rim, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.7" stroke-width="1.8"') +
        P(bars, 'fill="' + c.acc + '" fill-opacity="0.58"') +
        P(feathers, 'fill="' + c.dim + '" fill-opacity="0.85"') +
        P(crows, 'fill="' + c.ink + '" fill-opacity="0.95"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var main = '', halo = '', crows = '', feathers = '';
      var stride = Math.max(1, Math.floor(n / 7));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        main += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        halo += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y + 2.5, 1, h - 1));
        if (i % stride === 0) {
          crows += pCrow(cl(x, 6, w - 6), cl(y - 3, 3, h - 3), 2.8, (hsh(i, 73) - 0.5) * 0.3);
        } else if (i % stride === Math.floor(stride / 2)) {
          feathers += pFeather(x, cl(y + 4.5, 2, h - 2), 6, 1.5, 0.6);
        }
      }
      return P(halo, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.38" stroke-width="2.4"') +
        P(main, 'fill="none" stroke="' + c.acc + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') +
        P(feathers, 'fill="' + c.acc + '" fill-opacity="0.78"') +
        P(crows, 'fill="' + c.ink + '" fill-opacity="0.95"');
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, r = s * 0.42;
      if (!on) {
        return P(pCircleStroke(cx, cy, r), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.52" stroke-width="' + f(Math.max(1, s * 0.065)) + '"');
      }
      return P(pCircleStroke(cx, cy, r), 'fill="' + c.acc + '" fill-opacity="0.22" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1.4, s * 0.085)) + '"') +
        P(pCrow(cx, cy - s * 0.04, s * 0.16, -0.12), 'fill="' + c.ink + '"') +
        P(pFeather(s * 0.66, s * 0.72, s * 0.24, s * 0.06, 0.65), 'fill="' + c.acc + '"');
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5, r = s * 0.36;
      var out = '';
      if (on) {
        out += P(pCircleStroke(cx, cy, r), 'fill="' + c.acc + '" fill-opacity="0.32" stroke="' + c.acc + '" stroke-width="1.45"') +
          P(pCrow(cx, cy, s * 0.15, -0.1), 'fill="' + c.ink + '"');
      } else {
        out += P(pCircleStroke(cx, cy, r), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.4" stroke-width="0.95"');
      }
      if (today) {
        var eclipse = arcD(s * 0.46, -PI * 0.85, -PI * 0.15, cx, cy) + arcD(s * 0.46, PI * 0.15, PI * 0.85, cx, cy);
        out += P(eclipse, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.25" stroke-linecap="round"') +
          P(pFeather(s * 0.8, s * 0.78, s * 0.22, s * 0.055, 0.7), 'fill="' + c.acc + '"');
      }
      return out;
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.43;
      var moonRim = pCircleStroke(cx, cy, R);
      var innerRim = pCircleStroke(cx, cy, R * 0.86);
      var crows = pCrow(s * 0.5, s * 0.44, s * 0.11, -0.18) +
        pCrow(s * 0.28, s * 0.34, s * 0.075, -0.25) +
        pCrow(s * 0.72, s * 0.38, s * 0.08, -0.08) +
        pCrow(s * 0.36, s * 0.6, s * 0.062, 0.12) +
        pCrow(s * 0.66, s * 0.58, s * 0.055, -0.22);
      var feathers = pFeather(s * 0.24, s * 0.68, s * 0.11, s * 0.028, 0.65) +
        pFeather(s * 0.54, s * 0.76, s * 0.1, s * 0.025, 0.45) +
        pFeather(s * 0.76, s * 0.7, s * 0.09, s * 0.024, 0.95) +
        pFeather(s * 0.48, s * 0.22, s * 0.085, s * 0.022, 0.3);
      return P(moonRim, 'fill="' + c.acc + '" fill-opacity="0.16" stroke="' + c.acc + '" stroke-width="' + f(s * 0.036) + '"') +
        P(innerRim, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.45" stroke-width="' + f(s * 0.015) + '"') +
        P(feathers, 'fill="' + c.acc + '" fill-opacity="0.88"') +
        P(crows, 'fill="' + c.ink + '"');
    },
    sep: function (w, c) {
      var mx = w * 0.5;
      var line = pLine(2, 5, mx - 6, 5) + pLine(mx + 6, 5, w - 2, 5);
      var moon = pCircleStroke(mx, 5, 4.1);
      var crows = pCrow(w * 0.28, 4.6, 2.6, -0.1) + pCrow(w * 0.72, 4.6, 2.6, 0.1) + pCrow(mx, 4.8, 2.1, -0.08);
      var fe = pFeather(w * 0.15, 7, 6.5, 1.5, 0.5) + pFeather(w * 0.85, 7, 6.5, 1.5, 0.5);
      return P(line, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.65" stroke-width="1.1"') +
        P(moon, 'fill="' + c.acc + '" fill-opacity="0.2" stroke="' + c.acc + '" stroke-width="1.25"') +
        P(fe, 'fill="' + c.acc + '" fill-opacity="0.82"') +
        P(crows, 'fill="' + c.ink + '"');
    }
  };

  // =========================================================================
  // 74 — Đạo quân bóng: ngọn lửa tím liếm lên từ bóng đen, ngọn giáo dựng thẳng hàng
  // =========================================================================
  KIT['74'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 3, x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      var n = Math.min(28, Math.max(12, Math.floor(w / 14)));
      var dimShafts = '', dimTips = '', litShafts = '', litTips = '', flames = '';
      var hw = cl(h * 0.11, 1.3, 2.8), hh = cl(h * 0.34, 3.2, 7.5);
      // Dark shadow ground base
      var baseBg = pRect(x0, h * 0.78, span, h * 0.22);
      var baseLit = p > 0.005 ? pRect(x0, h * 0.76, px - x0, h * 0.24) : '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var sx = x0 + span * t;
        var sp = pSpear(sx, cl(h * 0.08, 0.6, h - hh - 2), h - 0.5, hw, hh);
        if (t <= p && p > 0.005) {
          litShafts += sp.shaft;
          litTips += sp.tip;
          // Licking violet flame tongue rising from shadow base
          var fh = h * (0.42 + hsh(i, 74) * 0.36);
          var lean = (hsh(i + 5, 74) - 0.5) * Math.min(span / n * 0.7, 5);
          flames += 'M' + f(cl(sx - hw * 1.4, x0, x1)) + ',' + f(h) +
            'Q' + f(cl(sx - hw + lean, x0, x1)) + ',' + f(h - fh * 0.55) + ' ' + f(cl(sx + lean, x0, x1)) + ',' + f(cl(h - fh, 1, h - 1)) +
            'Q' + f(cl(sx + hw * 1.2 + lean * 0.5, x0, x1)) + ',' + f(h - fh * 0.45) + ' ' + f(cl(sx + hw * 1.4, x0, x1)) + ',' + f(h) + 'Z';
        } else {
          dimShafts += sp.shaft;
          dimTips += sp.tip;
        }
      }
      return P(baseBg, 'fill="' + c.dim + '" fill-opacity="0.22"') +
        P(dimShafts, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.26" stroke-width="0.85"') +
        P(dimTips, 'fill="' + c.dim + '" fill-opacity="0.28"') +
        P(flames, 'fill="' + c.acc + '" fill-opacity="0.72"') +
        P(baseLit, 'fill="' + c.dim + '" fill-opacity="0.62"') +
        P(litShafts, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.82" stroke-width="1"') +
        P(litTips, 'fill="' + c.ink + '"');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Radial rank of spears + licking violet shadow flames strictly in [0.65*r, 0.97*r]
      var rIn = r * 0.66, rMid = r * 0.79, rOut = r * 0.96;
      var n = 24;
      var bgShafts = '', bgTips = '', litShafts = '', litTips = '', flames = '';
      var bgRim = pCircleStroke(0, 0, rIn + r * 0.02);
      for (var i = 0; i < n; i++) {
        var t = i / n;
        var a = TOP + t * TAU;
        var ca = Math.cos(a), sa = Math.sin(a);
        var nx = -sa, ny = ca;
        var rBase = rIn + r * 0.02, rNeck = rOut - r * 0.11;
        var tip = 'M' + f(ca * rOut) + ',' + f(sa * rOut) +
          'L' + f(ca * (rNeck + r * 0.04) + nx * r * 0.024) + ',' + f(sa * (rNeck + r * 0.04) + ny * r * 0.024) +
          'L' + f(ca * rNeck) + ',' + f(sa * rNeck) +
          'L' + f(ca * (rNeck + r * 0.04) - nx * r * 0.024) + ',' + f(sa * (rNeck + r * 0.04) - ny * r * 0.024) + 'Z';
        var shaft = pLine(ca * rBase, sa * rBase, ca * (rNeck + r * 0.02), sa * (rNeck + r * 0.02));
        if (p > 0.005 && t <= p) {
          litShafts += shaft;
          litTips += tip;
          // Licking violet shadow flame tongue rising outward from inner shadow rim
          var af = a + TAU / (n * 2);
          var flR = rIn + (rOut - rIn) * (0.45 + hsh(i, 74) * 0.38);
          var flL = af - 0.07, flRr = af + 0.07;
          flames += 'M' + f(Math.cos(flL) * rBase) + ',' + f(Math.sin(flL) * rBase) +
            'Q' + f(Math.cos(af - 0.03) * rMid) + ',' + f(Math.sin(af - 0.03) * rMid) + ' ' + f(Math.cos(af) * flR) + ',' + f(Math.sin(af) * flR) +
            'Q' + f(Math.cos(af + 0.04) * rMid) + ',' + f(Math.sin(af + 0.04) * rMid) + ' ' + f(Math.cos(flRr) * rBase) + ',' + f(Math.sin(flRr) * rBase) + 'Z';
        } else {
          bgShafts += shaft;
          bgTips += tip;
        }
      }
      var litRim = p > 0.005 ? arcD(rIn + r * 0.02, TOP, TOP + p * TAU) : '';
      return P(bgRim + bgShafts, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.25" stroke-width="0.9"') +
        P(bgTips, 'fill="' + c.dim + '" fill-opacity="0.26"') +
        P(flames, 'fill="' + c.acc + '" fill-opacity="0.78"') +
        P(litRim, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.85" stroke-width="' + f(Math.max(2, r * 0.045)) + '"') +
        P(litShafts, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.85" stroke-width="' + f(Math.max(0.9, r * 0.016)) + '"') +
        P(litTips, 'fill="' + c.ink + '"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var hw = cl(step * 0.24, 1.1, 3.4), hh = cl(step * 0.56, 3.2, 8.5);
      var flames = '', shafts = '', tips = '', shadow = pRect(0, h - Math.max(2, h * 0.1), w, Math.max(2, h * 0.1));
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(hh + 1, arr[i] * (h - 2));
        var yTop = cl(h - bh, 0.8, h - hh);
        var sp = pSpear(cx, yTop, h, hw, hh);
        shafts += sp.shaft;
        tips += sp.tip;
        // Sinuous licking violet flame rising around lower 65% of spear
        var fh = Math.max(3, bh * (0.5 + hsh(i, 74) * 0.32));
        var lean = (hsh(i + 7, 74) - 0.5) * Math.min(step * 0.5, 4);
        var fw = cl(step * 0.44, 1.8, 6.2);
        flames += 'M' + f(cl(cx - fw, 0, w)) + ',' + f(h) +
          'Q' + f(cl(cx - fw * 0.4 + lean, 0, w)) + ',' + f(h - fh * 0.55) + ' ' + f(cl(cx + lean, 0.5, w - 0.5)) + ',' + f(cl(h - fh, 1, h - 1)) +
          'Q' + f(cl(cx + fw * 0.5 + lean * 0.5, 0, w)) + ',' + f(h - fh * 0.48) + ' ' + f(cl(cx + fw, 0, w)) + ',' + f(h) + 'Z';
      }
      return P(flames, 'fill="' + c.acc + '" fill-opacity="0.7"') +
        P(shadow, 'fill="' + c.dim + '" fill-opacity="0.55"') +
        P(shafts, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.78" stroke-width="1"') +
        P(tips, 'fill="' + c.ink + '"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var ridge = '', flameArea = '', shafts = '', tips = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        ridge += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        if (i === 0) flameArea += 'M' + f(x) + ',' + f(h) + 'L' + f(x) + ',' + f(y);
        else {
          var px = gx(i - 1, n, w, pad), py = gy(arr[i - 1], h, pad);
          var dip = cl((py + y) * 0.5 + 4 + hsh(i, 74) * 3, 1, h - 1);
          flameArea += 'Q' + f((px + x) * 0.5) + ',' + f(dip) + ' ' + f(x) + ',' + f(y);
        }
        if (i % stride === 0 || i === n - 1) {
          var sp = pSpear(x, cl(y - 2, 0.5, h - 6), h, 2, 5.5);
          shafts += sp.shaft;
          tips += sp.tip;
        }
      }
      flameArea += 'L' + f(gx(n - 1, n, w, pad)) + ',' + f(h) + 'Z';
      return P(flameArea, 'fill="' + c.acc + '" fill-opacity="0.32"') +
        P(shafts, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.58" stroke-width="1"') +
        P(ridge, 'fill="none" stroke="' + c.acc + '" stroke-width="1.65" stroke-linejoin="round"') +
        P(tips, 'fill="' + c.ink + '"');
    },
    mark: function (on, s, c) {
      var sp1 = pSpear(s * 0.28, s * 0.24, s * 0.92, s * 0.08, s * 0.24);
      var sp2 = pSpear(s * 0.5, s * 0.1, s * 0.92, s * 0.1, s * 0.28);
      var sp3 = pSpear(s * 0.72, s * 0.24, s * 0.92, s * 0.08, s * 0.24);
      if (!on) {
        return P(sp1.shaft + sp2.shaft + sp3.shaft, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.45" stroke-width="1"') +
          P(sp1.tip + sp2.tip + sp3.tip, 'fill="' + c.dim + '" fill-opacity="0.4"');
      }
      var flame = 'M' + f(s * 0.12) + ',' + f(s * 0.92) +
        'Q' + f(s * 0.14) + ',' + f(s * 0.52) + ' ' + f(s * 0.28) + ',' + f(s * 0.42) +
        'Q' + f(s * 0.36) + ',' + f(s * 0.58) + ' ' + f(s * 0.5) + ',' + f(s * 0.28) +
        'Q' + f(s * 0.64) + ',' + f(s * 0.58) + ' ' + f(s * 0.72) + ',' + f(s * 0.42) +
        'Q' + f(s * 0.86) + ',' + f(s * 0.52) + ' ' + f(s * 0.88) + ',' + f(s * 0.92) + 'Z';
      return P(flame, 'fill="' + c.acc + '" fill-opacity="0.78"') +
        P(sp1.shaft + sp2.shaft + sp3.shaft, 'fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.055)) + '"') +
        P(sp1.tip + sp2.tip + sp3.tip, 'fill="' + c.ink + '"');
    },
    cell: function (on, today, s, c) {
      var sp = pSpear(s * 0.5, s * 0.14, s * 0.88, s * 0.11, s * 0.28);
      var out = '';
      if (on) {
        var fl = 'M' + f(s * 0.16) + ',' + f(s * 0.88) +
          'Q' + f(s * 0.22) + ',' + f(s * 0.48) + ' ' + f(s * 0.38) + ',' + f(s * 0.44) +
          'Q' + f(s * 0.5) + ',' + f(s * 0.26) + ' ' + f(s * 0.62) + ',' + f(s * 0.44) +
          'Q' + f(s * 0.78) + ',' + f(s * 0.48) + ' ' + f(s * 0.84) + ',' + f(s * 0.88) + 'Z';
        out += P(fl, 'fill="' + c.acc + '" fill-opacity="0.82"') +
          P(sp.shaft, 'fill="none" stroke="' + c.ink + '" stroke-width="1.2"') +
          P(sp.tip, 'fill="' + c.ink + '"');
      } else {
        out += P(sp.shaft, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.4" stroke-width="1"') +
          P(sp.tip, 'fill="' + c.dim + '" fill-opacity="0.34"');
      }
      if (today) {
        var spL = pSpear(s * 0.22, s * 0.32, s * 0.86, s * 0.07, s * 0.2);
        var spR = pSpear(s * 0.78, s * 0.32, s * 0.86, s * 0.07, s * 0.2);
        var br = 'M' + f(s * 0.08) + ',' + f(s * 0.92) + 'H' + f(s * 0.92) + 'M' + f(s * 0.08) + ',' + f(s * 0.08) + 'H' + f(s * 0.92);
        out += P(spL.shaft + spR.shaft, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="0.9"') +
          P(spL.tip + spR.tip, 'fill="' + (on ? c.ink : c.acc) + '"') +
          P(br, 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-width="1.2"');
      }
      return out;
    },
    disc: function (s, c) {
      // Rank of 7 upright spears rising from dark shadow ground & licking violet flames
      var base = 'M' + f(s * 0.08) + ',' + f(s * 0.8) + 'Q' + f(s * 0.32) + ',' + f(s * 0.7) + ' ' + f(s * 0.5) + ',' + f(s * 0.76) + 'T' + f(s * 0.92) + ',' + f(s * 0.78) + 'L' + f(s * 0.92) + ',' + f(s * 0.92) + 'H' + f(s * 0.08) + 'Z';
      var flames = '', shafts = '', tips = '';
      for (var i = 0; i < 7; i++) {
        var t = i / 6;
        var sx = s * (0.16 + t * 0.68);
        var arch = Math.sin(t * PI);
        var yTop = s * (0.34 - arch * 0.2);
        var sp = pSpear(sx, yTop, s * 0.88, s * (0.025 + arch * 0.012), s * (0.09 + arch * 0.04));
        shafts += sp.shaft;
        tips += sp.tip;
        var fy = s * (0.64 - arch * 0.24 - hsh(i, 74) * 0.08);
        var lean = (hsh(i + 3, 74) - 0.5) * s * 0.07;
        flames += 'M' + f(sx - s * 0.065) + ',' + f(s * 0.86) +
          'Q' + f(sx - s * 0.03 + lean) + ',' + f((s * 0.86 + fy) * 0.5) + ' ' + f(sx + lean) + ',' + f(fy) +
          'Q' + f(sx + s * 0.04 + lean * 0.5) + ',' + f((s * 0.86 + fy) * 0.52) + ' ' + f(sx + s * 0.065) + ',' + f(s * 0.86) + 'Z';
      }
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.45), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.35" stroke-width="' + f(s * 0.016) + '"') +
        P(flames, 'fill="' + c.acc + '" fill-opacity="0.76"') +
        P(base, 'fill="' + c.dim + '" fill-opacity="0.58"') +
        P(shafts, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.86" stroke-width="' + f(s * 0.016) + '"') +
        P(tips, 'fill="' + c.ink + '"');
    },
    sep: function (w, c) {
      var n = Math.min(18, Math.max(7, Math.floor(w / 22)));
      var flames = '', tips = '', shafts = '';
      var base = pLine(2, 8.8, w - 2, 8.8);
      for (var i = 0; i < n; i++) {
        var sx = 8 + (i / (n - 1)) * (w - 16);
        var centerBoost = 1 - Math.abs((i / (n - 1)) - 0.5) * 1.1;
        var yTop = cl(3.2 - centerBoost * 2.2, 0.6, 5);
        var sp = pSpear(sx, yTop, 8.8, 1.8, 4);
        shafts += sp.shaft;
        tips += sp.tip;
        flames += 'M' + f(sx - 4) + ',8.8Q' + f(sx - 1) + ',4.8 ' + f(sx + (hsh(i, 74) - 0.5) * 3) + ',' + f(cl(yTop + 2.2, 2, 7.5)) + 'Q' + f(sx + 2) + ',5.2 ' + f(sx + 4) + ',8.8Z';
      }
      return P(flames, 'fill="' + c.acc + '" fill-opacity="0.68"') +
        P(base, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.65" stroke-width="1.6"') +
        P(shafts, 'fill="none" stroke="' + c.ink + '" stroke-opacity="0.78" stroke-width="0.85"') +
        P(tips, 'fill="' + c.ink + '"');
    }
  };

  // =========================================================================
  // 75 — Bầy cánh tím: bóng có cánh dang rộng nhìn từ xa, chấm sáng bốn cánh
  // =========================================================================
  KIT['75'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var cy = h * 0.5, pad = 4, x0 = pad, x1 = w - pad, span = Math.max(1, x1 - x0);
      var px = x0 + span * p;
      // Distant perspective flight horizon lanes
      var lanes = pLine(x0, cy, x1, cy) + pLine(x0, cl(cy - h * 0.28, 1, h - 1), x1, cl(cy - h * 0.28, 1, h - 1));
      var dimWings = '', inkWings = '', accWings = '', glints = '';
      var n = Math.min(16, Math.max(7, Math.floor(w / 24)));
      for (var i = 0; i < n; i++) {
        var t = (i + 0.45) / n;
        var sx = x0 + span * t;
        var sy = cl(cy + (hsh(i, 75) - 0.5) * h * 0.58, 2.5, h - 2.5);
        var sc = cl(h * (0.12 + hsh(i + 7, 75) * 0.14), 1.6, 5);
        var wng = pWingSilhouette(cl(sx, sc * 2.6, w - sc * 2.6), sy, sc, (hsh(i + 3, 75) - 0.5) * 0.3);
        if (t <= p && p > 0.005) {
          if (i % 3 === 0) inkWings += wng;
          else accWings += wng;
          if (i % 2 === 0) {
            var gr = cl(h * 0.17, 1.8, 4.2);
            glints += pStar4(cl(sx + sc * 1.4, gr + 0.5, w - gr - 0.5), cl(sy - h * 0.18, gr + 0.5, h - gr - 0.5), gr);
          }
        } else {
          dimWings += wng;
        }
      }
      var lgr = cl(h * 0.36, 3.2, 8.5);
      var leadGlint = p > 0.005 ? pStar4(cl(px, lgr + 0.5, w - lgr - 0.5), cy, lgr) : '';
      return P(lanes, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.24" stroke-width="0.8" stroke-dasharray="6,4"') +
        P(dimWings, 'fill="' + c.dim + '" fill-opacity="0.26"') +
        P(accWings, 'fill="' + c.acc + '" fill-opacity="0.88"') +
        P(inkWings, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(glints, 'fill="' + c.acc + '" fill-opacity="0.9"') +
        P(leadGlint, 'fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.6"');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Circling distant spread-wing flock & 4-pointed light glints strictly in [0.65*r, 0.96*r]
      var rIn = r * 0.67, rMid = r * 0.81, rOut = r * 0.94;
      var bg = pCircleStroke(0, 0, rMid);
      var dimW = '', accW = '', inkW = '', glints = '';
      var n = 14;
      for (var i = 0; i < n; i++) {
        var t = (i + 0.4) / n;
        var a = TOP + t * TAU;
        var rr = rMid + (hsh(i, 75) - 0.5) * (rOut - rIn) * 0.52;
        var sc = r * (0.036 + hsh(i + 5, 75) * 0.022);
        var wng = pWingSilhouette(Math.cos(a) * rr, Math.sin(a) * rr, sc, a + PI * 0.5);
        if (p > 0.005 && t <= p) {
          if (i % 2 === 0) inkW += wng;
          else accW += wng;
          var ga = a + 0.16;
          var gr = cl(rMid + (i % 2 === 0 ? r * 0.09 : -r * 0.09), rIn + r * 0.02, rOut - r * 0.02);
          glints += pStar4(Math.cos(ga) * gr, Math.sin(ga) * gr, r * (0.032 + hsh(i + 9, 75) * 0.02));
        } else {
          dimW += wng;
        }
      }
      var litArc = p > 0.005 ? arcD(rMid, TOP, TOP + p * TAU) : '';
      return P(bg, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.22" stroke-width="0.9" stroke-dasharray="4,4"') +
        P(dimW, 'fill="' + c.dim + '" fill-opacity="0.24"') +
        P(litArc, 'fill="none" stroke="' + c.acc + '" stroke-opacity="0.52" stroke-width="' + f(Math.max(1.2, r * 0.02)) + '"') +
        P(accW, 'fill="' + c.acc + '" fill-opacity="0.88"') +
        P(inkW, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(glints, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-opacity="0.45" stroke-width="0.45"');
    },
    wave: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var step = w / n;
      var mist = '', accW = '', inkW = '', glints = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(3, arr[i] * (h - 3));
        var yTop = cl(h - bh, 2.2, h - 2);
        mist += pLine(cx, h, cx, yTop + 2);
        // Perspective stream of rising spread-wing silhouettes
        var count = bh > h * 0.55 ? 2 : 1;
        for (var k = 0; k < count; k++) {
          var ky = cl(yTop + k * bh * 0.38 + 2, 2.5, h - 2.5);
          var sc = cl(step * (0.28 - k * 0.07), 1.4, 4.2);
          var wng = pWingSilhouette(cl(cx, sc * 2.5, w - sc * 2.5), ky, sc, (hsh(i * 3 + k, 75) - 0.5) * 0.25);
          if (k === 0 && arr[i] > 0.5) inkW += wng;
          else accW += wng;
        }
        if (arr[i] > 0.28) {
          glints += pStar4(cx, cl(yTop, 2, h - 2), cl(step * 0.22, 1.5, 3.6));
        }
      }
      return P(mist, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="' + f(cl(step * 0.25, 1.2, 3.6)) + '" stroke-linecap="round"') +
        P(accW, 'fill="' + c.acc + '" fill-opacity="0.84"') +
        P(inkW, 'fill="' + c.ink + '" fill-opacity="0.92"') +
        P(glints, 'fill="' + c.acc + '"');
    },
    line: function (v, w, h, c) {
      var arr = normV(v), n = arr.length;
      var pad = Math.min(5, h * 0.14);
      var trail = '', mist = '', wings = '', glints = '';
      var stride = Math.max(1, Math.floor(n / 7));
      for (var i = 0; i < n; i++) {
        var x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        trail += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(y);
        mist += (i === 0 ? 'M' : 'L') + f(x) + ',' + f(cl(y + 3.5, 1, h - 1));
        if (i % stride === 0) {
          wings += pWingSilhouette(cl(x, 6, w - 6), cl(y - 2.5, 3, h - 3), 2.5, (hsh(i, 75) - 0.5) * 0.25);
        } else if (i % stride === Math.floor(stride / 2)) {
          glints += pStar4(x, cl(y + 2, 2, h - 2), 3);
        }
      }
      return P(mist, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.35" stroke-width="1.4" stroke-dasharray="5,3"') +
        P(trail, 'fill="none" stroke="' + c.acc + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"') +
        P(wings, 'fill="' + c.ink + '" fill-opacity="0.9"') +
        P(glints, 'fill="' + c.acc + '"');
    },
    mark: function (on, s, c) {
      var wng = pWingSilhouette(s * 0.5, s * 0.54, s * 0.17, 0);
      if (!on) {
        return P(wng, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.52" stroke-width="' + f(Math.max(0.9, s * 0.055)) + '"') +
          P(pStar4(s * 0.5, s * 0.24, s * 0.1), 'fill="' + c.dim + '" fill-opacity="0.32"');
      }
      var echo = pWingSilhouette(s * 0.5, s * 0.64, s * 0.13, 0);
      var gl = pStar4(s * 0.24, s * 0.24, s * 0.13) + pStar4(s * 0.78, s * 0.22, s * 0.11) + pStar4(s * 0.5, s * 0.84, s * 0.09);
      return P(echo, 'fill="' + c.acc + '" fill-opacity="0.65"') +
        P(wng, 'fill="' + c.ink + '"') +
        P(gl, 'fill="' + c.acc + '"');
    },
    cell: function (on, today, s, c) {
      var out = '';
      if (on) {
        out += P(pWingSilhouette(s * 0.5, s * 0.56, s * 0.16, 0), 'fill="' + c.ink + '"') +
          P(pStar4(s * 0.5, s * 0.24, s * 0.14), 'fill="' + c.acc + '"') +
          P(pStar4(s * 0.22, s * 0.78, s * 0.08) + pStar4(s * 0.78, s * 0.78, s * 0.08), 'fill="' + c.acc + '" fill-opacity="0.85"');
      } else {
        out += P(pStar4(s * 0.5, s * 0.5, s * 0.18), 'fill="' + c.dim + '" fill-opacity="0.3"');
      }
      if (today) {
        var corners = pStar4(s * 0.14, s * 0.14, s * 0.1) + pStar4(s * 0.86, s * 0.14, s * 0.1) +
          pStar4(s * 0.14, s * 0.86, s * 0.1) + pStar4(s * 0.86, s * 0.86, s * 0.1);
        out += P(pRect(s * 0.14, s * 0.14, s * 0.72, s * 0.72), 'fill="none" stroke="' + (on ? c.ink : c.acc) + '" stroke-opacity="0.72" stroke-width="1"') +
          P(corners, 'fill="' + (on ? c.acc : c.ink) + '"');
      }
      return out;
    },
    disc: function (s, c) {
      // Distant perspective flock of outstretched-wing silhouettes + crisp 4-pointed light glints
      var farW = pWingSilhouette(s * 0.26, s * 0.24, s * 0.045, -0.15) +
        pWingSilhouette(s * 0.74, s * 0.24, s * 0.045, 0.15) +
        pWingSilhouette(s * 0.42, s * 0.2, s * 0.038, -0.08) +
        pWingSilhouette(s * 0.6, s * 0.22, s * 0.036, 0.08);
      var midW = pWingSilhouette(s * 0.28, s * 0.46, s * 0.075, -0.18) +
        pWingSilhouette(s * 0.72, s * 0.46, s * 0.075, 0.18) +
        pWingSilhouette(s * 0.5, s * 0.36, s * 0.068, 0) +
        pWingSilhouette(s * 0.36, s * 0.72, s * 0.06, -0.1) +
        pWingSilhouette(s * 0.66, s * 0.72, s * 0.06, 0.1);
      var foreW = pWingSilhouette(s * 0.5, s * 0.58, s * 0.125, 0);
      var glints = pStar4(s * 0.5, s * 0.16, s * 0.065) +
        pStar4(s * 0.18, s * 0.58, s * 0.055) +
        pStar4(s * 0.82, s * 0.58, s * 0.055) +
        pStar4(s * 0.5, s * 0.84, s * 0.05) +
        pStar4(s * 0.34, s * 0.34, s * 0.038) +
        pStar4(s * 0.66, s * 0.34, s * 0.038);
      return P(pCircleStroke(s * 0.5, s * 0.5, s * 0.44), 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.34" stroke-width="' + f(s * 0.015) + '"') +
        P(farW, 'fill="' + c.dim + '" fill-opacity="0.58"') +
        P(midW, 'fill="' + c.acc + '" fill-opacity="0.86"') +
        P(foreW, 'fill="' + c.ink + '"') +
        P(glints, 'fill="' + c.acc + '" stroke="' + c.ink + '" stroke-opacity="0.4" stroke-width="0.5"');
    },
    sep: function (w, c) {
      var mx = w * 0.5;
      var line = pLine(3, 5, w - 3, 5);
      var wings = pWingSilhouette(mx, 5, 3.4, 0) +
        pWingSilhouette(w * 0.32, 4.8, 2.4, -0.1) +
        pWingSilhouette(w * 0.68, 4.8, 2.4, 0.1) +
        pWingSilhouette(w * 0.18, 5, 1.8, -0.12) +
        pWingSilhouette(w * 0.82, 5, 1.8, 0.12);
      var gl = pStar4(w * 0.41, 5, 2.8) + pStar4(w * 0.59, 5, 2.8) + pStar4(w * 0.08, 5, 2) + pStar4(w * 0.92, 5, 2);
      return P(line, 'fill="none" stroke="' + c.dim + '" stroke-opacity="0.32" stroke-width="0.85"') +
        P(wings, 'fill="' + c.ink + '" fill-opacity="0.9"') +
        P(gl, 'fill="' + c.acc + '"');
    }
  };
})();
