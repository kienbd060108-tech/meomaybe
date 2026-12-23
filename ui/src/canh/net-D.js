// @ts-nocheck
// Made by tools/canh-port.py. Change design/mau50 instead.
import{KIT}from'./kit.js';
// Bộ nét: Antigravity, theo đề bài của Claude
(function () {
  var PI = Math.PI, TAU = PI * 2, TOP = -PI / 2;

  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function cl01(v) { return !Number.isFinite(v) ? 0 : cl(v, 0, 1); }
  function f(n) {
    if (!Number.isFinite(n)) return '0';
    var r = Math.round(n * 100) / 100;
    return r === 0 ? '0' : String(r);
  }
  function rnd(i, k) {
    var x = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  function normV(v) {
    if (!Array.isArray(v) || v.length === 0) return [0.5, 0.5];
    if (v.length === 1) return [cl01(v[0]), cl01(v[0])];
    var out = new Array(v.length);
    for (var i = 0; i < v.length; i++) out[i] = cl01(v[i]);
    return out;
  }
  function px(r, a) { return r * Math.cos(a); }
  function py(r, a) { return r * Math.sin(a); }

  function arcD(r, a1, a2, cx, cy) {
    cx = cx || 0; cy = cy || 0;
    var da = a2 - a1;
    if (Math.abs(da) < 1e-4 || r <= 0.05) return '';
    if (Math.abs(da) >= TAU - 1e-3) {
      var m = a1 + PI;
      return 'M' + f(cx + px(r, a1)) + ' ' + f(cy + py(r, a1)) +
        'A' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(cx + px(r, m)) + ' ' + f(cy + py(r, m)) +
        'A' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(cx + px(r, a1)) + ' ' + f(cy + py(r, a1));
    }
    var lg = Math.abs(da) > PI ? 1 : 0;
    var sw = da >= 0 ? 1 : 0;
    return 'M' + f(cx + px(r, a1)) + ' ' + f(cy + py(r, a1)) +
      'A' + f(r) + ' ' + f(r) + ' 0 ' + lg + ' ' + sw + ' ' +
      f(cx + px(r, a2)) + ' ' + f(cy + py(r, a2));
  }

  function dotD(cx, cy, r) {
    if (r <= 0.05) return '';
    return 'M' + f(cx - r) + ' ' + f(cy) +
      'a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(2 * r) + ' 0' +
      'a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(-2 * r) + ' 0';
  }

  function ovalD(cx, cy, rx, ry, ang) {
    if (rx <= 0.05 || ry <= 0.05) return '';
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    var deg = Math.round(((ang || 0) * 180 / PI) * 10) / 10;
    var x1 = cx - rx * ca, y1 = cy - rx * sa;
    var x2 = cx + rx * ca, y2 = cy + rx * sa;
    return 'M' + f(x1) + ' ' + f(y1) +
      'A' + f(rx) + ' ' + f(ry) + ' ' + f(deg) + ' 1 0 ' + f(x2) + ' ' + f(y2) +
      'A' + f(rx) + ' ' + f(ry) + ' ' + f(deg) + ' 1 0 ' + f(x1) + ' ' + f(y1);
  }

  function rectD(x, y, w, h) {
    if (w <= 0.05 || h <= 0.05) return '';
    return 'M' + f(x) + ' ' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z';
  }

  function rrectD(x, y, w, h, rx) {
    if (w <= 0.05 || h <= 0.05) return '';
    var r = cl(rx || 0, 0, Math.min(w, h) / 2);
    if (r < 0.1) return rectD(x, y, w, h);
    return 'M' + f(x + r) + ' ' + f(y) +
      'h' + f(w - 2 * r) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(r) + ' ' + f(r) +
      'v' + f(h - 2 * r) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(-r) + ' ' + f(r) +
      'h' + f(-(w - 2 * r)) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(-r) + ' ' + f(-r) +
      'v' + f(-(h - 2 * r)) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(r) + ' ' + f(-r) + 'Z';
  }

  function rotTriD(cx, cy, r, ang, skew) {
    var sk = skew || 1.25;
    var a1 = ang, a2 = ang + 2.25, a3 = ang - 2.1;
    var x1 = cx + px(r * sk, a1), y1 = cy + py(r * sk, a1);
    var x2 = cx + px(r * 0.85, a2), y2 = cy + py(r * 0.85, a2);
    var x3 = cx + px(r * 0.78, a3), y3 = cy + py(r * 0.78, a3);
    return 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2) + 'L' + f(x3) + ' ' + f(y3) + 'Z';
  }

  // Simple 2-wing butterfly silhouette (Scene 52)
  function bflyD(cx, cy, sz, ang) {
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    function tx(lx, ly) { return cx + lx * ca - ly * sa; }
    function ty(lx, ly) { return cy + lx * sa + ly * ca; }
    return 'M' + f(tx(0, sz * 0.12)) + ' ' + f(ty(0, sz * 0.12)) +
      'C' + f(tx(-sz * 0.55, -sz * 0.78)) + ' ' + f(ty(-sz * 0.55, -sz * 0.78)) + ' ' +
            f(tx(-sz * 1.15, -sz * 0.08)) + ' ' + f(ty(-sz * 1.15, -sz * 0.08)) + ' ' +
            f(tx(-sz * 0.35, sz * 0.42)) + ' ' + f(ty(-sz * 0.35, sz * 0.42)) +
      'Q' + f(tx(-sz * 0.08, sz * 0.52)) + ' ' + f(ty(-sz * 0.08, sz * 0.52)) + ' ' +
            f(tx(0, sz * 0.25)) + ' ' + f(ty(0, sz * 0.25)) +
      'Q' + f(tx(sz * 0.08, sz * 0.52)) + ' ' + f(ty(sz * 0.08, sz * 0.52)) + ' ' +
            f(tx(sz * 0.35, sz * 0.42)) + ' ' + f(ty(sz * 0.35, sz * 0.42)) +
      'C' + f(tx(sz * 1.15, -sz * 0.08)) + ' ' + f(ty(sz * 1.15, -sz * 0.08)) + ' ' +
            f(tx(sz * 0.55, -sz * 0.78)) + ' ' + f(ty(sz * 0.55, -sz * 0.78)) + ' ' +
            f(tx(0, sz * 0.12)) + ' ' + f(ty(0, sz * 0.12)) + 'Z';
  }

  // Planted sword: blade + flat oval guard + hilt (Scene 52)
  // tip at (bx, by), hilt extends len along direction ang (ang=-PI/2 is upright)
  function swordD(bx, by, len, ang, bw) {
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var nx = -sa, ny = ca;
    var w = bw || Math.max(0.9, len * 0.08);
    var gPos = len * 0.72;
    var gw = Math.max(w * 2.4, len * 0.2);
    var gh = Math.max(0.7, len * 0.045);
    var hw = w * 0.72;
    function pt(along, side) {
      return f(bx + ca * along + nx * side) + ' ' + f(by + sa * along + ny * side);
    }
    // Blade polygon + hilt + flat disc guard
    return 'M' + pt(0, 0) +
      'L' + pt(gPos - gh, -w) + 'L' + pt(gPos - gh, -gw) + 'L' + pt(gPos + gh, -gw) +
      'L' + pt(gPos + gh, -hw) + 'L' + pt(len, -hw * 0.85) + 'L' + pt(len, hw * 0.85) +
      'L' + pt(gPos + gh, hw) + 'L' + pt(gPos + gh, gw) + 'L' + pt(gPos - gh, gw) +
      'L' + pt(gPos - gh, w) + 'Z';
  }

  // Shrine gate (Scene 54): upturned top lintel, 2 canted pillars, 2nd tie-beam
  function gateD(cx, by, gw, gh) {
    var topY = by - gh;
    var lintH = Math.max(1.2, gh * 0.14);
    var nukiY = topY + gh * 0.28;
    var nukiH = Math.max(0.9, gh * 0.09);
    var pw = Math.max(1.1, gw * 0.11);
    var topOff = gw * 0.28;
    var botOff = gw * 0.34;
    var up = Math.min(gh * 0.12, gw * 0.08);
    // Upturned curved kasagi lintel
    var d = 'M' + f(cx - gw * 0.52) + ' ' + f(topY - up) +
      'Q' + f(cx) + ' ' + f(topY + up * 0.7) + ' ' + f(cx + gw * 0.52) + ' ' + f(topY - up) +
      'L' + f(cx + gw * 0.46) + ' ' + f(topY + lintH) +
      'Q' + f(cx) + ' ' + f(topY + lintH + up * 0.5) + ' ' + f(cx - gw * 0.46) + ' ' + f(topY + lintH) + 'Z';
    // Second tie-beam (nuki)
    d += rectD(cx - gw * 0.43, nukiY, gw * 0.86, nukiH);
    // Left canted pillar
    d += 'M' + f(cx - topOff - pw * 0.5) + ' ' + f(topY + lintH * 0.6) +
      'L' + f(cx - topOff + pw * 0.5) + ' ' + f(topY + lintH * 0.6) +
      'L' + f(cx - botOff + pw * 0.55) + ' ' + f(by) +
      'L' + f(cx - botOff - pw * 0.55) + ' ' + f(by) + 'Z';
    // Right canted pillar
    d += 'M' + f(cx + topOff - pw * 0.5) + ' ' + f(topY + lintH * 0.6) +
      'L' + f(cx + topOff + pw * 0.5) + ' ' + f(topY + lintH * 0.6) +
      'L' + f(cx + botOff + pw * 0.55) + ' ' + f(by) +
      'L' + f(cx + botOff - pw * 0.55) + ' ' + f(by) + 'Z';
    return d;
  }

  // Flat impasto brushstroke slab with frayed bristled ends (Scene 57)
  function brushD(x, y, bw, bh, seed) {
    if (bw <= 0.5 || bh <= 0.5) return '';
    var j1 = (rnd(seed, 1) - 0.5) * bh * 0.22;
    var j2 = (rnd(seed, 2) - 0.5) * bh * 0.22;
    var fL = Math.min(bw * 0.16, bh * 0.85);
    var fR = Math.min(bw * 0.18, bh * 0.9);
    var x0 = x, x1 = x + bw;
    return 'M' + f(x0 + fL * 0.6) + ' ' + f(y + j1) +
      'L' + f(x1 - fR * 0.3) + ' ' + f(y + j2) +
      'L' + f(x1) + ' ' + f(y + bh * 0.24) +
      'L' + f(x1 - fR * 0.7) + ' ' + f(y + bh * 0.45) +
      'L' + f(x1 - fR * 0.1) + ' ' + f(y + bh * 0.72) +
      'L' + f(x1 - fR * 0.55) + ' ' + f(y + bh + j2 * 0.5) +
      'L' + f(x0 + fL * 0.25) + ' ' + f(y + bh + j1 * 0.5) +
      'L' + f(x0) + ' ' + f(y + bh * 0.74) +
      'L' + f(x0 + fL * 0.65) + ' ' + f(y + bh * 0.5) +
      'L' + f(x0 + fL * 0.12) + ' ' + f(y + bh * 0.26) + 'Z';
  }

  // =========================================================================
  // 51 - Thành cổ tuyết: tuyết đọng trên mái ngói âm dương: các viên ngói cong xếp lớp, viền tuyết trắng dày phía trên
  // =========================================================================
  KIT['51'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 0.8;
      var tw = cl(h * 1.05, 9, 24);
      var cols = cl(Math.floor((w - pad * 2) / tw), 6, 36);
      var step = (w - pad * 2) / cols;
      var yTop = pad + h * 0.08;
      var ySnow = pad + h * 0.38;
      var yBot = h - pad;
      var eaveR = cl(Math.min(step * 0.22, h * 0.15), 0.9, 3.2);
      var xFill = pad + (w - pad * 2) * p;
      var dimTile = '', inkTile = '', eaveDim = '', eaveInk = '', snowFill = '', snowRidge = '';
      for (var i = 0; i < cols; i++) {
        var x0 = pad + i * step, x1 = x0 + step, xm = (x0 + x1) * 0.5;
        var active = (x0 + step * 0.35) <= xFill && p > 0.005;
        var archH = Math.min(h * 0.26, step * 0.32);
        // Concave trough + arched barrel ridge
        var td = 'M' + f(x0) + ' ' + f(yBot - eaveR) +
          'L' + f(x0) + ' ' + f(ySnow) +
          'Q' + f(xm) + ' ' + f(ySnow - archH) + ' ' + f(x1) + ' ' + f(ySnow) +
          'L' + f(x1) + ' ' + f(yBot - eaveR) +
          'Q' + f(xm) + ' ' + f(yBot - eaveR - archH * 0.7) + ' ' + f(x0) + ' ' + f(yBot - eaveR) + 'Z';
        var ed = dotD(xm, yBot - eaveR, eaveR);
        if (active) {
          inkTile += td;
          eaveInk += ed;
        } else {
          dimTile += td;
          eaveDim += ed;
        }
      }
      // Thick scalloped snowdrift cap along top edge up to xFill
      var dimSnow = 'M' + f(pad) + ' ' + f(ySnow) + 'L' + f(w - pad) + ' ' + f(ySnow);
      if (p > 0.005) {
        var sCols = Math.max(1, Math.round(cols * p));
        var sEnd = cl(xFill, pad + 2, w - pad);
        var sStep = (sEnd - pad) / sCols;
        snowFill = 'M' + f(pad) + ' ' + f(ySnow + h * 0.08);
        snowRidge = 'M' + f(pad) + ' ' + f(yTop + h * 0.14);
        for (var j = 0; j < sCols; j++) {
          var sx0 = pad + j * sStep, sx1 = sx0 + sStep, sxm = (sx0 + sx1) * 0.5;
          var puff = yTop + (rnd(j, 51) * 0.12) * h;
          if (j === 0) snowFill += 'L' + f(sx0) + ' ' + f(yTop + h * 0.14);
          snowFill += 'Q' + f(sxm) + ' ' + f(puff) + ' ' + f(sx1) + ' ' + f(yTop + h * 0.16);
          snowRidge += 'Q' + f(sxm) + ' ' + f(puff) + ' ' + f(sx1) + ' ' + f(yTop + h * 0.16);
        }
        snowFill += 'L' + f(sEnd) + ' ' + f(ySnow + h * 0.1) +
          'Q' + f((pad + sEnd) * 0.5) + ' ' + f(ySnow + h * 0.18) + ' ' + f(pad) + ' ' + f(ySnow + h * 0.08) + 'Z';
      }
      return '<path d="' + dimTile + '" fill="' + c.dim + '" opacity="0.2" stroke="' + c.dim + '" stroke-width="0.7"/>' +
        '<path d="' + eaveDim + '" fill="' + c.dim + '" opacity="0.32"/>' +
        '<path d="' + dimSnow + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.35"/>' +
        (inkTile ? '<path d="' + inkTile + '" fill="' + c.ink + '" opacity="0.82" stroke="' + c.dim + '" stroke-width="0.6"/>' : '') +
        (eaveInk ? '<path d="' + eaveInk + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.6"/>' : '') +
        (snowFill ? '<path d="' + snowFill + '" fill="' + c.acc + '" opacity="0.92"/>' : '') +
        (snowRidge ? '<path d="' + snowRidge + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(cl(h * 0.08, 0.8, 1.8)) + '" opacity="0.65"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, rm = r * 0.83, ro = r * 0.96;
      var segs = 20, da = TAU / segs;
      var dimTiles = '', inkTiles = '', dimStuds = '', inkStuds = '', snowD = '';
      var activeN = Math.round(segs * p);
      for (var i = 0; i < segs; i++) {
        var a0 = TOP + i * da, a1 = a0 + da, am = (a0 + a1) * 0.5;
        var isOn = i < activeN && p > 0.005;
        // Scalloped roof-tile wedge between ri and rm
        var d = 'M' + f(px(ri, a0)) + ' ' + f(py(ri, a0)) +
          'L' + f(px(rm, a0)) + ' ' + f(py(rm, a0)) +
          'Q' + f(px(rm + r * 0.045, am)) + ' ' + f(py(rm + r * 0.045, am)) + ' ' + f(px(rm, a1)) + ' ' + f(py(rm, a1)) +
          'L' + f(px(ri, a1)) + ' ' + f(py(ri, a1)) +
          'Q' + f(px(ri + r * 0.03, am)) + ' ' + f(py(ri + r * 0.03, am)) + ' ' + f(px(ri, a0)) + ' ' + f(py(ri, a0)) + 'Z';
        var stud = dotD(px(ri + r * 0.035, am), py(ri + r * 0.035, am), r * 0.025);
        if (isOn) {
          inkTiles += d;
          inkStuds += stud;
          // Thick scalloped snow cap on outer rim
          var sr = ro - r * 0.015 * rnd(i, 51);
          snowD += 'M' + f(px(rm - r * 0.01, a0)) + ' ' + f(py(rm - r * 0.01, a0)) +
            'Q' + f(px(sr, am)) + ' ' + f(py(sr, am)) + ' ' + f(px(rm - r * 0.01, a1)) + ' ' + f(py(rm - r * 0.01, a1)) +
            'L' + f(px(rm - r * 0.05, a1)) + ' ' + f(py(rm - r * 0.05, a1)) +
            'Q' + f(px(rm + r * 0.01, am)) + ' ' + f(py(rm + r * 0.01, am)) + ' ' + f(px(rm - r * 0.05, a0)) + ' ' + f(py(rm - r * 0.05, a0)) + 'Z';
        } else {
          dimTiles += d;
          dimStuds += stud;
        }
      }
      return '<circle cx="0" cy="0" r="' + f(ri) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.35"/>' +
        '<path d="' + dimTiles + '" fill="' + c.dim + '" opacity="0.18" stroke="' + c.dim + '" stroke-width="0.7"/>' +
        '<path d="' + dimStuds + '" fill="' + c.dim + '" opacity="0.35"/>' +
        (inkTiles ? '<path d="' + inkTiles + '" fill="' + c.ink + '" opacity="0.82" stroke="' + c.dim + '" stroke-width="0.65"/>' : '') +
        (inkStuds ? '<path d="' + inkStuds + '" fill="' + c.acc + '"/>' : '') +
        (snowD ? '<path d="' + snowD + '" fill="' + c.acc + '" opacity="0.92" stroke="' + c.ink + '" stroke-width="0.6"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimD = '', tileD = '', snowD = '', studD = '';
      var pad = Math.min(1.5, step * 0.12);
      for (var i = 0; i < n; i++) {
        var x0 = i * step + pad, bw = Math.max(1.5, step - pad * 2), xm = x0 + bw * 0.5;
        var colH = Math.max(2, v[i] * (h - 3));
        var yTop = h - colH;
        // Faint guide tile column
        dimD += 'M' + f(xm) + ' ' + f(h) + 'V' + f(Math.max(2, yTop));
        if (v[i] > 0.04) {
          // Stacked curved tile eaves down the column
          var tiers = cl(Math.floor(colH / Math.max(4, bw * 0.55)), 1, 5);
          var th = colH / tiers;
          for (var t = 0; t < tiers; t++) {
            var ty = yTop + t * th + th * 0.35;
            var ty2 = Math.min(h, ty + th * 0.72);
            var arch = Math.min(th * 0.32, bw * 0.28);
            tileD += 'M' + f(x0) + ' ' + f(ty2) + 'L' + f(x0) + ' ' + f(ty) +
              'Q' + f(xm) + ' ' + f(ty - arch) + ' ' + f(x0 + bw) + ' ' + f(ty) +
              'L' + f(x0 + bw) + ' ' + f(ty2) + 'Z';
          }
          // Thick snow pillow crowning the top tile
          var sh = cl(bw * 0.32, 1.5, 4.5);
          snowD += 'M' + f(x0 - pad * 0.3) + ' ' + f(yTop + sh * 0.85) +
            'Q' + f(xm) + ' ' + f(Math.max(0.5, yTop - sh * 0.55)) + ' ' + f(x0 + bw + pad * 0.3) + ' ' + f(yTop + sh * 0.85) +
            'Q' + f(xm) + ' ' + f(yTop + sh * 1.25) + ' ' + f(x0 - pad * 0.3) + ' ' + f(yTop + sh * 0.85) + 'Z';
          studD += dotD(xm, h - Math.min(2, bw * 0.22), Math.min(1.6, bw * 0.18));
        }
      }
      return '<path d="' + dimD + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.22"/>' +
        '<path d="' + tileD + '" fill="' + c.ink + '" opacity="0.8" stroke="' + c.dim + '" stroke-width="0.55"/>' +
        '<path d="' + studD + '" fill="' + c.dim + '" opacity="0.55"/>' +
        '<path d="' + snowD + '" fill="' + c.acc + '" opacity="0.95"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      // Sagging catenary roof-ridge curve between points + snow cap ribbon
      var roofD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var snowD = 'M' + f(pts[0][0]) + ' ' + f(cl(pts[0][1] - 2.2, 0.6, h - 1));
      var underD = '';
      for (var j = 1; j < n; j++) {
        var mx = (pts[j - 1][0] + pts[j][0]) * 0.5;
        var my = (pts[j - 1][1] + pts[j][1]) * 0.5 + Math.min(4, h * 0.06);
        roofD += 'Q' + f(mx) + ' ' + f(cl(my, pad, h - pad)) + ' ' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        snowD += 'Q' + f(mx) + ' ' + f(cl(my - 2.2, 0.8, h - pad)) + ' ' + f(pts[j][0]) + ' ' + f(cl(pts[j][1] - 2.2, 0.8, h - pad));
        underD += 'M' + f(pts[j][0]) + ' ' + f(pts[j][1]) + 'V' + f(Math.min(h - 1, pts[j][1] + 5));
      }
      var snowRibbon = snowD;
      for (var k = n - 1; k >= 0; k--) {
        snowRibbon += 'L' + f(pts[k][0]) + ' ' + f(cl(pts[k][1] + 0.8, 1, h - 1));
      }
      snowRibbon += 'Z';
      var lp = pts[n - 1];
      return '<path d="' + underD + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.32"/>' +
        '<path d="' + snowRibbon + '" fill="' + c.acc + '" opacity="0.4"/>' +
        '<path d="' + roofD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="' + snowD + '" fill="none" stroke="' + c.acc + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="' + f(lp[0]) + '" cy="' + f(lp[1]) + '" r="2.8" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.2"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="M' + f(s * 0.1) + ' ' + f(s * 0.62) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.28) + ' ' + f(s * 0.9) + ' ' + f(s * 0.62) + 'L' + f(s * 0.84) + ' ' + f(s * 0.8) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.52) + ' ' + f(s * 0.16) + ' ' + f(s * 0.8) + 'Z" fill="none" stroke="' + c.dim + '" stroke-width="1.15" opacity="0.5"/>';
      }
      // 3 overlapping curved roof tiles + thick snowdrift crest + 3 round eave medallions
      var tD = '';
      var studs = '';
      for (var i = 0; i < 3; i++) {
        var x0 = s * (0.1 + i * 0.265), x1 = x0 + s * 0.27, xm = (x0 + x1) * 0.5;
        tD += 'M' + f(x0) + ' ' + f(s * 0.82) + 'L' + f(x0) + ' ' + f(s * 0.46) +
          'Q' + f(xm) + ' ' + f(s * 0.34) + ' ' + f(x1) + ' ' + f(s * 0.46) +
          'L' + f(x1) + ' ' + f(s * 0.82) + 'Z';
        studs += dotD(xm, s * 0.78, s * 0.085);
      }
      var snow = 'M' + f(s * 0.08) + ' ' + f(s * 0.46) +
        'Q' + f(s * 0.24) + ' ' + f(s * 0.16) + ' ' + f(s * 0.44) + ' ' + f(s * 0.26) +
        'Q' + f(s * 0.68) + ' ' + f(s * 0.12) + ' ' + f(s * 0.92) + ' ' + f(s * 0.46) +
        'Q' + f(s * 0.5) + ' ' + f(s * 0.54) + ' ' + f(s * 0.08) + ' ' + f(s * 0.46) + 'Z';
      return '<path d="' + tD + '" fill="' + c.ink + '" stroke="' + c.dim + '" stroke-width="0.7"/>' +
        '<path d="' + snow + '" fill="' + c.acc + '"/>' +
        '<path d="' + studs + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.8"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.65) + 'Q' + f(m) + ' ' + f(s * 0.42) + ' ' + f(s * 0.84) + ' ' + f(s * 0.65) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.38"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.1) + ' ' + f(s * 0.55) + 'Q' + f(m) + ' ' + f(s * 0.16) + ' ' + f(s * 0.9) + ' ' + f(s * 0.55) + 'L' + f(s * 0.82) + ' ' + f(s * 0.84) + 'H' + f(s * 0.18) + 'Z" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.46) + 'Q' + f(m) + ' ' + f(s * 0.24) + ' ' + f(s * 0.84) + ' ' + f(s * 0.46) + '" fill="none" stroke="' + c.acc + '" stroke-width="2" stroke-linecap="round"/>';
      }
      if (on && !today) {
        return '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.46) + 'Q' + f(m) + ' ' + f(s * 0.34) + ' ' + f(s * 0.88) + ' ' + f(s * 0.46) + 'V' + f(s * 0.82) + 'H' + f(s * 0.12) + 'Z" fill="' + c.ink + '"/>' +
          '<path d="M' + f(s * 0.1) + ' ' + f(s * 0.46) + 'Q' + f(s * 0.32) + ' ' + f(s * 0.18) + ' ' + f(m) + ' ' + f(s * 0.28) + 'Q' + f(s * 0.72) + ' ' + f(s * 0.16) + ' ' + f(s * 0.9) + ' ' + f(s * 0.46) + 'Z" fill="' + c.acc + '"/>' +
          '<circle cx="' + f(s * 0.32) + '" cy="' + f(s * 0.76) + '" r="' + f(s * 0.08) + '" fill="' + c.acc + '"/>' +
          '<circle cx="' + f(s * 0.68) + '" cy="' + f(s * 0.76) + '" r="' + f(s * 0.08) + '" fill="' + c.acc + '"/>';
      }
      // on && today: double-tiered snowy pagoda eave + 3 eave medallions
      return '<path d="M' + f(s * 0.08) + ' ' + f(s * 0.56) + 'H' + f(s * 0.92) + 'V' + f(s * 0.86) + 'H' + f(s * 0.08) + 'Z" fill="' + c.ink + '"/>' +
        '<path d="M' + f(s * 0.06) + ' ' + f(s * 0.54) + 'Q' + f(s * 0.3) + ' ' + f(s * 0.34) + ' ' + f(m) + ' ' + f(s * 0.4) + 'Q' + f(s * 0.7) + ' ' + f(s * 0.34) + ' ' + f(s * 0.94) + ' ' + f(s * 0.54) + 'Z" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.2) + ' ' + f(s * 0.36) + 'Q' + f(m) + ' ' + f(s * 0.06) + ' ' + f(s * 0.8) + ' ' + f(s * 0.36) + 'Z" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<path d="' + dotD(s * 0.24, s * 0.79, s * 0.08) + dotD(m, s * 0.79, s * 0.08) + dotD(s * 0.76, s * 0.79, s * 0.08) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, ro = s * 0.45, ri = s * 0.18;
      var tiles = '', snow = '', studs = '';
      var n = 12, da = TAU / n;
      for (var i = 0; i < n; i++) {
        var a0 = TOP + i * da, a1 = a0 + da, am = (a0 + a1) * 0.5;
        tiles += 'M' + f(m + px(ri, a0)) + ' ' + f(m + py(ri, a0)) +
          'L' + f(m + px(ro * 0.86, a0)) + ' ' + f(m + py(ro * 0.86, a0)) +
          'Q' + f(m + px(ro * 0.96, am)) + ' ' + f(m + py(ro * 0.96, am)) + ' ' + f(m + px(ro * 0.86, a1)) + ' ' + f(m + py(ro * 0.86, a1)) +
          'L' + f(m + px(ri, a1)) + ' ' + f(m + py(ri, a1)) + 'Z';
        studs += dotD(m + px(ro * 0.88, am), m + py(ro * 0.88, am), s * 0.032);
        if (i < 6 || i >= 10) {
          snow += 'M' + f(m + px(ro * 0.62, a0)) + ' ' + f(m + py(ro * 0.62, a0)) +
            'Q' + f(m + px(ro, am)) + ' ' + f(m + py(ro, am)) + ' ' + f(m + px(ro * 0.62, a1)) + ' ' + f(m + py(ro * 0.62, a1)) +
            'Q' + f(m + px(ro * 0.72, am)) + ' ' + f(m + py(ro * 0.72, am)) + ' ' + f(m + px(ro * 0.62, a0)) + ' ' + f(m + py(ro * 0.62, a0)) + 'Z';
        }
      }
      return '<path d="' + tiles + '" fill="' + c.ink + '" opacity="0.82" stroke="' + c.dim + '" stroke-width="0.7"/>' +
        '<path d="' + snow + '" fill="' + c.acc + '" opacity="0.9"/>' +
        '<path d="' + studs + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.6"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(ri) + '" fill="' + c.dim + '" opacity="0.35" stroke="' + c.ink + '" stroke-width="1"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(ri * 0.45) + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, step = cl(w / 18, 10, 22);
      var cnt = Math.max(4, Math.floor(w / step));
      var sw = w / cnt;
      var d = 'M0 7.5';
      for (var i = 0; i < cnt; i++) {
        var x0 = i * sw, xm = x0 + sw * 0.5, x1 = x0 + sw;
        d += 'Q' + f(xm) + ' 4.2 ' + f(x1) + ' 7.5';
      }
      var cw = Math.min(w * 0.24, 48);
      var cap = 'M' + f(m - cw * 0.5) + ' 5.8Q' + f(m - cw * 0.2) + ' 1.2 ' + f(m) + ' 2.6Q' + f(m + cw * 0.2) + ' 1.2 ' + f(m + cw * 0.5) + ' 5.8Q' + f(m) + ' 7.4 ' + f(m - cw * 0.5) + ' 5.8Z';
      return '<path d="' + d + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.55"/>' +
        '<path d="' + cap + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.7"/>' +
        '<circle cx="' + f(m) + '" cy="7.6" r="1.5" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 52 - Cánh đồng kiếm: kiếm cắm nghiêng xuống đất (chuôi, chắn tay tròn dẹt, lưỡi) và cánh bướm đơn giản hai cánh, bướm là điểm sáng
  // =========================================================================
  KIT['52'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var yG = h - 1.2;
      var cnt = cl(Math.floor(w / Math.max(12, h * 0.85)), 7, 26);
      var step = (w - 8) / cnt;
      var xFill = 4 + (w - 8) * p;
      var dimSw = '', inkSw = '', accB = '';
      for (var i = 0; i < cnt; i++) {
        var bx = 4 + (i + 0.5) * step;
        var tilt = (rnd(i, 52) - 0.5) * 0.55;
        if (Math.abs(tilt) < 0.12) tilt = (i % 2 === 0 ? 0.2 : -0.2);
        var len = (h - 2.4) * (0.68 + 0.26 * rnd(i, 152));
        var sd = swordD(bx, yG, len, TOP + tilt, cl(h * 0.06, 0.7, 1.5));
        if (bx <= xFill && p > 0.005) {
          inkSw += sd;
          if (i % 4 === 1 && bx < xFill - step) {
            var hx = bx + px(len * 0.9, TOP + tilt), hy = cl(yG + py(len * 0.9, TOP + tilt), 2.5, h - 2.5);
            accB += bflyD(hx, hy, cl(h * 0.16, 1.8, 3.6), tilt);
          }
        } else {
          dimSw += sd;
        }
      }
      var groundDim = 'M1 ' + f(yG) + 'Q' + f(w * 0.5) + ' ' + f(yG - h * 0.12) + ' ' + f(w - 1) + ' ' + f(yG);
      var leadB = '';
      if (p > 0.005) {
        var bsz = cl(h * 0.28, 2.8, 6.2);
        var lx = cl(xFill, bsz + 1, w - bsz - 1);
        var ly = cl(h * 0.36, bsz + 0.8, h - bsz - 0.8);
        leadB = '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(bsz * 1.15) + '" fill="' + c.acc + '" opacity="0.22"/>' +
          '<path d="' + bflyD(lx, ly, bsz, -0.22) + '" fill="' + c.acc + '"/>';
      }
      return '<path d="' + groundDim + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + dimSw + '" fill="' + c.dim + '" opacity="0.25"/>' +
        (inkSw ? '<path d="' + inkSw + '" fill="' + c.ink + '" opacity="0.9"/>' : '') +
        (p > 0.005 ? '<line x1="2" y1="' + f(yG) + '" x2="' + f(xFill) + '" y2="' + f(yG) + '" stroke="' + c.ink + '" stroke-width="1.5"/>' : '') +
        (accB ? '<path d="' + accB + '" fill="' + c.acc + '" opacity="0.72"/>' : '') +
        leadB;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, ro = r * 0.95;
      var n = 18, da = TAU / n;
      var dimSw = '', inkSw = '', accB = '';
      var activeN = Math.round(n * p);
      for (var i = 0; i < n; i++) {
        var a = TOP + (i + 0.5) * da;
        var slant = (i % 2 === 0 ? 0.22 : -0.22) + (rnd(i, 52) - 0.5) * 0.14;
        var len = (ro - ri) * (0.76 + 0.2 * rnd(i, 252));
        var bx = px(ri, a), by = py(ri, a);
        var sd = swordD(bx, by, len, a + slant, r * 0.016);
        if (i < activeN && p > 0.005) {
          inkSw += sd;
          if (i % 5 === 2) {
            var bR = ri + len * 0.85;
            accB += bflyD(px(bR, a + slant * 0.3), py(bR, a + slant * 0.3), r * 0.048, a + PI * 0.5);
          }
        } else {
          dimSw += sd;
        }
      }
      var lead = '';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        var lr = r * 0.84, lx = px(lr, a2), ly = py(lr, a2);
        lead = '<path d="' + arcD(ri, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.02)) + '"/>' +
          '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(r * 0.095) + '" fill="' + c.acc + '" opacity="0.22"/>' +
          '<path d="' + bflyD(lx, ly, r * 0.08, a2 + PI * 0.5) + '" fill="' + c.acc + '"/>';
      }
      return '<circle cx="0" cy="0" r="' + f(ri) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>' +
        '<path d="' + dimSw + '" fill="' + c.dim + '" opacity="0.24"/>' +
        (inkSw ? '<path d="' + inkSw + '" fill="' + c.ink + '" opacity="0.9"/>' : '') +
        (accB ? '<path d="' + accB + '" fill="' + c.acc + '" opacity="0.78"/>' : '') +
        lead;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimSw = '', inkSw = '', accB = '';
      for (var i = 0; i < n; i++) {
        var bx = (i + 0.5) * step;
        var tilt = (rnd(i, 52) - 0.5) * 0.32;
        var len = Math.max(3, v[i] * (h - 6));
        var bw = cl(step * 0.14, 0.7, 2.2);
        dimSw += 'M' + f(bx) + ' ' + f(h) + 'V' + f(Math.max(4, h - len));
        if (v[i] > 0.04) {
          inkSw += swordD(bx, h - 0.8, len, TOP + tilt, bw);
          if (v[i] > 0.55 || i % 5 === 2) {
            var hx = cl(bx + px(len + 3, TOP + tilt), 4, w - 4);
            var hy = cl(h - 0.8 + py(len + 3, TOP + tilt), 3.5, h - 4);
            accB += bflyD(hx, hy, cl(step * 0.34, 2.2, 5), tilt);
          }
        }
      }
      return '<line x1="0" y1="' + f(h - 0.8) + '" x2="' + f(w) + '" y2="' + f(h - 0.8) + '" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.45"/>' +
        '<path d="' + dimSw + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.18"/>' +
        '<path d="' + inkSw + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<path d="' + accB + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var ridge = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var swD = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var j = 1; j < n; j++) {
        ridge += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        if (j % stride === 0 && j < n - 1) {
          var sLen = Math.min(pts[j][1] - 2, h * 0.22);
          if (sLen > 4) {
            swD += swordD(pts[j][0], pts[j][1], sLen, TOP + (j % 2 === 0 ? 0.24 : -0.24), 0.9);
          }
        }
      }
      var area = ridge + 'L' + f(pts[n - 1][0]) + ' ' + f(h - 1) + 'L' + f(pts[0][0]) + ' ' + f(h - 1) + 'Z';
      var lp = pts[n - 1];
      return '<path d="' + area + '" fill="' + c.dim + '" opacity="0.16"/>' +
        '<path d="' + swD + '" fill="' + c.ink + '" opacity="0.75"/>' +
        '<path d="' + ridge + '" fill="none" stroke="' + c.acc + '" stroke-width="1.5" stroke-dasharray="3.5 2.5"/>' +
        '<circle cx="' + f(lp[0]) + '" cy="' + f(lp[1]) + '" r="4.5" fill="' + c.acc + '" opacity="0.25"/>' +
        '<path d="' + bflyD(lp[0], lp[1], 4.2, -0.3) + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.78) + ' ' + f(s * 0.86) + ' ' + f(s * 0.86) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.45"/>' +
          '<path d="' + swordD(s * 0.44, s * 0.84, s * 0.68, TOP + 0.28, s * 0.045) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.5"/>';
      }
      return '<path d="M' + f(s * 0.1) + ' ' + f(s * 0.88) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.78) + ' ' + f(s * 0.9) + ' ' + f(s * 0.88) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<path d="' + swordD(s * 0.36, s * 0.86, s * 0.74, TOP + 0.3, s * 0.055) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(s * 0.68) + '" cy="' + f(s * 0.34) + '" r="' + f(s * 0.22) + '" fill="' + c.acc + '" opacity="0.24"/>' +
        '<path d="' + bflyD(s * 0.68, s * 0.34, s * 0.22, -0.25) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<path d="' + swordD(s * 0.46, s * 0.84, s * 0.6, TOP + 0.22, s * 0.04) + '" fill="' + c.dim + '" opacity="0.34"/>';
      }
      if (!on && today) {
        return '<path d="' + swordD(s * 0.4, s * 0.86, s * 0.66, TOP + 0.25, s * 0.045) + '" fill="' + c.ink + '" opacity="0.72"/>' +
          '<path d="' + bflyD(s * 0.68, s * 0.34, s * 0.2, -0.2) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4"/>';
      }
      if (on && !today) {
        return '<path d="' + swordD(s * 0.38, s * 0.86, s * 0.7, TOP + 0.26, s * 0.055) + '" fill="' + c.ink + '"/>' +
          '<path d="' + bflyD(s * 0.68, s * 0.36, s * 0.22, -0.25) + '" fill="' + c.acc + '"/>';
      }
      // on && today: twin crossed planted swords + glowing central butterfly
      return '<path d="' + swordD(s * 0.34, s * 0.88, s * 0.74, TOP + 0.34, s * 0.055) + swordD(s * 0.68, s * 0.88, s * 0.7, TOP - 0.34, s * 0.05) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(s * 0.36) + '" r="' + f(s * 0.28) + '" fill="' + c.acc + '" opacity="0.28"/>' +
        '<path d="' + bflyD(m, s * 0.36, s * 0.25, 0) + '" fill="' + c.acc + '"/>' +
        '<line x1="' + f(s * 0.14) + '" y1="' + f(s * 0.88) + '" x2="' + f(s * 0.86) + '" y2="' + f(s * 0.88) + '" stroke="' + c.acc + '" stroke-width="1.3"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44, gy = s * 0.74;
      var sw = swordD(s * 0.24, gy, s * 0.4, TOP + 0.32, s * 0.028) +
        swordD(s * 0.4, gy + s * 0.04, s * 0.52, TOP - 0.16, s * 0.032) +
        swordD(s * 0.58, gy + s * 0.03, s * 0.48, TOP + 0.22, s * 0.03) +
        swordD(s * 0.76, gy, s * 0.38, TOP - 0.3, s * 0.026);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>' +
        '<path d="M' + f(s * 0.12) + ' ' + f(gy) + 'Q' + f(m) + ' ' + f(gy + s * 0.08) + ' ' + f(s * 0.88) + ' ' + f(gy) + 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(s * 0.12) + ' ' + f(gy) + 'Z" fill="' + c.dim + '" opacity="0.26"/>' +
        '<path d="' + sw + '" fill="' + c.ink + '" opacity="0.9"/>' +
        '<circle cx="' + f(s * 0.52) + '" cy="' + f(s * 0.3) + '" r="' + f(s * 0.14) + '" fill="' + c.acc + '" opacity="0.22"/>' +
        '<path d="' + bflyD(s * 0.52, s * 0.3, s * 0.13, -0.2) + bflyD(s * 0.72, s * 0.44, s * 0.075, 0.35) + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5;
      var sw = swordD(m - 12, 9, 8.5, TOP + 0.38, 0.8) + swordD(m + 12, 9, 8.5, TOP - 0.38, 0.8);
      return '<line x1="0" y1="8.5" x2="' + f(w) + '" y2="8.5" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>' +
        '<path d="' + sw + '" fill="' + c.ink + '" opacity="0.85"/>' +
        '<path d="' + bflyD(m, 4.2, 3.8, 0) + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 53 - Bỉ ngạn: nhụy hoa bỉ ngạn: sợi cong mảnh vươn dài, đầu sợi có hạt phấn bầu dục, cánh hoa cong ngược
  // =========================================================================
  KIT['53'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var yBase = h * 0.76;
      var cnt = cl(Math.floor(w / Math.max(14, h * 0.9)), 6, 26);
      var step = (w - 8) / cnt;
      var xFill = 4 + (w - 8) * p;
      var dimSt = '', accSt = '', accPet = '', inkAnth = '', dimAnth = '';
      for (var i = 0; i < cnt; i++) {
        var bx = 4 + i * step;
        var active = bx <= xFill && p > 0.005;
        var reach = Math.min(step * 1.45, h * 1.5);
        var tipX = cl(bx + reach, 2, w - 2.5);
        var tipY = cl(h * (0.14 + 0.18 * (i % 2)), 1.6, h - 2);
        var cpx = bx + reach * 0.32, cpy = Math.max(0.8, tipY - h * 0.08);
        var fd = 'M' + f(bx) + ' ' + f(yBase) + 'Q' + f(cpx) + ' ' + f(cpy) + ' ' + f(tipX) + ' ' + f(tipY);
        var ad = ovalD(tipX, tipY, cl(h * 0.11, 1.1, 2.3), cl(h * 0.06, 0.65, 1.3), -0.35);
        if (active) {
          accSt += fd;
          inkAnth += ad;
          // Recurved curled-back crimson petal below baseline
          var px2 = cl(bx - step * 0.45, 1, w - 1);
          accPet += 'M' + f(bx + step * 0.35) + ' ' + f(yBase) +
            'Q' + f(bx) + ' ' + f(Math.min(h - 0.6, yBase + h * 0.36)) + ' ' + f(px2) + ' ' + f(cl(yBase - h * 0.08, 1, h - 1)) +
            'Q' + f(bx + step * 0.05) + ' ' + f(yBase + h * 0.12) + ' ' + f(bx + step * 0.35) + ' ' + f(yBase) + 'Z';
        } else {
          dimSt += fd;
          dimAnth += ad;
        }
      }
      return '<line x1="2" y1="' + f(yBase) + '" x2="' + f(w - 2) + '" y2="' + f(yBase) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.35"/>' +
        '<path d="' + dimSt + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.28"/>' +
        '<path d="' + dimAnth + '" fill="' + c.dim + '" opacity="0.32"/>' +
        (accPet ? '<path d="' + accPet + '" fill="' + c.acc + '" opacity="0.85"/>' : '') +
        (accSt ? '<path d="' + accSt + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(cl(h * 0.06, 0.8, 1.35)) + '" stroke-linecap="round"/>' : '') +
        (inkAnth ? '<path d="' + inkAnth + '" fill="' + c.ink + '"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, ro = r * 0.94;
      var n = 22, da = TAU / n;
      var activeN = Math.round(n * p);
      var dimSt = '', accSt = '', accPet = '', inkAnth = '', dimAnth = '';
      for (var i = 0; i < n; i++) {
        var a0 = TOP + i * da;
        var aTip = a0 + da * 1.45;
        var aMid = a0 + da * 0.55;
        var rTip = ro - r * 0.04 * (i % 2);
        var fd = 'M' + f(px(ri, a0)) + ' ' + f(py(ri, a0)) +
          'Q' + f(px(r * 0.87, aMid)) + ' ' + f(py(r * 0.87, aMid)) + ' ' +
          f(px(rTip, aTip)) + ' ' + f(py(rTip, aTip));
        var ad = ovalD(px(rTip, aTip), py(rTip, aTip), r * 0.028, r * 0.015, aTip + PI * 0.4);
        if (i < activeN && p > 0.005) {
          accSt += fd;
          inkAnth += ad;
          // Recurved petal curling backward along inner edge
          var aBack = a0 - da * 0.75;
          accPet += 'M' + f(px(ri, a0)) + ' ' + f(py(ri, a0)) +
            'Q' + f(px(ri + r * 0.14, a0 - da * 0.2)) + ' ' + f(py(ri + r * 0.14, a0 - da * 0.2)) + ' ' +
            f(px(ri + r * 0.04, aBack)) + ' ' + f(py(ri + r * 0.04, aBack)) +
            'Q' + f(px(ri + r * 0.06, a0 - da * 0.2)) + ' ' + f(py(ri + r * 0.06, a0 - da * 0.2)) + ' ' +
            f(px(ri, a0)) + ' ' + f(py(ri, a0)) + 'Z';
        } else {
          dimSt += fd;
          dimAnth += ad;
        }
      }
      return '<circle cx="0" cy="0" r="' + f(ri) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.32"/>' +
        '<path d="' + dimSt + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.28"/>' +
        '<path d="' + dimAnth + '" fill="' + c.dim + '" opacity="0.32"/>' +
        (p > 0.005 ? '<path d="' + arcD(ri, TOP, TOP + p * TAU) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3" opacity="0.7"/>' : '') +
        (accPet ? '<path d="' + accPet + '" fill="' + c.acc + '" opacity="0.88"/>' : '') +
        (accSt ? '<path d="' + accSt + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(0.9, r * 0.014)) + '" stroke-linecap="round"/>' : '') +
        (inkAnth ? '<path d="' + inkAnth + '" fill="' + c.ink + '"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimD = '', stD = '', petD = '', anthD = '';
      for (var i = 0; i < n; i++) {
        var bx = (i + 0.5) * step;
        var len = Math.max(2, v[i] * (h - 5));
        var dir = (i % 2 === 0 ? 1 : -1);
        var bend = dir * Math.min(step * 0.55, len * 0.26);
        var tipX = cl(bx + bend, 2.5, w - 2.5);
        var tipY = cl(h - 1 - len, 2.2, h - 2);
        dimD += 'M' + f(bx) + ' ' + f(h - 1) + 'V' + f(tipY);
        if (v[i] > 0.04) {
          stD += 'M' + f(bx) + ' ' + f(h - 1) + 'Q' + f(bx - bend * 0.4) + ' ' + f(h - 1 - len * 0.55) + ' ' + f(tipX) + ' ' + f(tipY);
          anthD += ovalD(tipX, tipY, cl(step * 0.18, 1.2, 2.6), cl(step * 0.1, 0.7, 1.5), dir * 0.5);
          // Recurved petal curling outward at base
          var ph = Math.min(len * 0.34, h * 0.24);
          var pw = Math.min(step * 0.45, 7);
          petD += 'M' + f(bx) + ' ' + f(h - 1) +
            'Q' + f(bx) + ' ' + f(h - 1 - ph) + ' ' + f(cl(bx - dir * pw, 0.5, w - 0.5)) + ' ' + f(h - 1 - ph * 0.45) +
            'Q' + f(bx - dir * pw * 0.35) + ' ' + f(h - 1 - ph * 0.2) + ' ' + f(bx) + ' ' + f(h - 1) + 'Z';
        }
      }
      return '<path d="' + dimD + '" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.2"/>' +
        '<path d="' + petD + '" fill="' + c.acc + '" opacity="0.82"/>' +
        '<path d="' + stD + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15" stroke-linecap="round"/>' +
        '<path d="' + anthD + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 4.5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var mainD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var stD = '', anthD = '', petD = '';
      var stride = Math.max(1, Math.floor(n / 9));
      for (var j = 1; j < n; j++) {
        var mx = (pts[j - 1][0] + pts[j][0]) * 0.5;
        var my = (pts[j - 1][1] + pts[j][1]) * 0.5;
        mainD += 'Q' + f(mx) + ' ' + f(my) + ' ' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        if (j % stride === 0) {
          var sx = pts[j][0], sy = pts[j][1];
          var tx = cl(sx + 9, 2, w - 2.5), ty = cl(sy - 9, 2.2, h - 2.5);
          stD += 'M' + f(sx) + ' ' + f(sy) + 'Q' + f(sx + 2) + ' ' + f(ty - 1) + ' ' + f(tx) + ' ' + f(ty);
          anthD += ovalD(tx, ty, 2.1, 1.1, -0.4);
          petD += 'M' + f(sx) + ' ' + f(sy) + 'Q' + f(sx - 4) + ' ' + f(cl(sy + 7, 1, h - 1)) + ' ' + f(cl(sx - 9, 1, w - 1)) + ' ' + f(cl(sy + 3, 1, h - 1)) + 'Z';
        }
      }
      var lp = pts[n - 1];
      return '<path d="' + petD + '" fill="' + c.dim + '" opacity="0.45"/>' +
        '<path d="' + stD + '" fill="none" stroke="' + c.acc + '" stroke-width="0.95" opacity="0.82"/>' +
        '<path d="' + mainD + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
        '<path d="' + anthD + ovalD(lp[0], lp[1], 2.8, 1.6, -0.3) + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5, by = s * 0.84;
      if (!on) {
        return '<path d="M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.34) + ' ' + f(s * 0.44) + ' ' + f(s * 0.24) + ' ' + f(s * 0.22) + 'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.66) + ' ' + f(s * 0.44) + ' ' + f(s * 0.76) + ' ' + f(s * 0.22) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.05" opacity="0.5"/>' +
          '<path d="' + ovalD(s * 0.24, s * 0.22, s * 0.06, s * 0.035, -0.5) + ovalD(s * 0.76, s * 0.22, s * 0.06, s * 0.035, 0.5) + '" fill="' + c.dim + '" opacity="0.5"/>';
      }
      // Recurved petals + 5 long sweeping stamen filaments + oval anthers
      var pet = 'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.3) + ' ' + f(s * 0.54) + ' ' + f(s * 0.08) + ' ' + f(s * 0.68) + 'Q' + f(s * 0.28) + ' ' + f(s * 0.72) + ' ' + f(m) + ' ' + f(by) + 'Z' +
        'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.7) + ' ' + f(s * 0.54) + ' ' + f(s * 0.92) + ' ' + f(s * 0.68) + 'Q' + f(s * 0.72) + ' ' + f(s * 0.72) + ' ' + f(m) + ' ' + f(by) + 'Z';
      var st = '', an = '';
      var tips = [[0.14, 0.36, -0.6], [0.3, 0.18, -0.35], [0.5, 0.12, 0], [0.7, 0.18, 0.35], [0.86, 0.36, 0.6]];
      for (var i = 0; i < tips.length; i++) {
        var tx = s * tips[i][0], ty = s * tips[i][1];
        st += 'M' + f(m) + ' ' + f(by) + 'Q' + f((m + tx) * 0.5) + ' ' + f(ty + s * 0.12) + ' ' + f(tx) + ' ' + f(ty);
        an += ovalD(tx, ty, s * 0.068, s * 0.038, tips[i][2]);
      }
      return '<path d="' + pet + '" fill="' + c.acc + '"/>' +
        '<path d="' + st + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15" stroke-linecap="round"/>' +
        '<path d="' + an + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5, by = s * 0.84;
      if (!on && !today) {
        return '<path d="M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.42) + ' ' + f(s * 0.45) + ' ' + f(s * 0.62) + ' ' + f(s * 0.24) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
          '<path d="' + ovalD(s * 0.62, s * 0.24, s * 0.07, s * 0.04, 0.4) + '" fill="' + c.dim + '" opacity="0.4"/>';
      }
      if (!on && today) {
        var st = 'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.3) + ' ' + f(s * 0.45) + ' ' + f(s * 0.18) + ' ' + f(s * 0.24) +
          'M' + f(m) + ' ' + f(by) + 'V' + f(s * 0.16) +
          'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.7) + ' ' + f(s * 0.45) + ' ' + f(s * 0.82) + ' ' + f(s * 0.24);
        var an = ovalD(s * 0.18, s * 0.24, s * 0.075, s * 0.042, -0.5) + ovalD(m, s * 0.16, s * 0.075, s * 0.042, 0) + ovalD(s * 0.82, s * 0.24, s * 0.075, s * 0.042, 0.5);
        return '<path d="' + st + '" fill="none" stroke="' + c.acc + '" stroke-width="1.1"/>' +
          '<path d="' + an + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>';
      }
      if (on && !today) {
        var pet = 'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.28) + ' ' + f(s * 0.48) + ' ' + f(s * 0.1) + ' ' + f(s * 0.68) + 'Q' + f(s * 0.3) + ' ' + f(s * 0.74) + ' ' + f(m) + ' ' + f(by) + 'Z' +
          'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.72) + ' ' + f(s * 0.48) + ' ' + f(s * 0.9) + ' ' + f(s * 0.68) + 'Q' + f(s * 0.7) + ' ' + f(s * 0.74) + ' ' + f(m) + ' ' + f(by) + 'Z';
        return '<path d="' + pet + '" fill="' + c.acc + '"/>' +
          '<path d="M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.34) + ' ' + f(s * 0.38) + ' ' + f(s * 0.24) + ' ' + f(s * 0.2) + 'M' + f(m) + ' ' + f(by) + 'Q' + f(s * 0.66) + ' ' + f(s * 0.38) + ' ' + f(s * 0.76) + ' ' + f(s * 0.2) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15"/>' +
          '<path d="' + ovalD(s * 0.24, s * 0.2, s * 0.08, s * 0.045, -0.4) + ovalD(s * 0.76, s * 0.2, s * 0.08, s * 0.045, 0.4) + '" fill="' + c.ink + '"/>';
      }
      // on && today: full spider lily burst
      var pet2 = 'M' + f(m) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.22) + ' ' + f(s * 0.44) + ' ' + f(s * 0.06) + ' ' + f(s * 0.64) + 'Q' + f(s * 0.28) + ' ' + f(s * 0.72) + ' ' + f(m) + ' ' + f(s * 0.86) + 'Z' +
        'M' + f(m) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.78) + ' ' + f(s * 0.44) + ' ' + f(s * 0.94) + ' ' + f(s * 0.64) + 'Q' + f(s * 0.72) + ' ' + f(s * 0.72) + ' ' + f(m) + ' ' + f(s * 0.86) + 'Z' +
        'M' + f(m) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.42) + ' ' + f(s * 0.48) + ' ' + f(m) + ' ' + f(s * 0.38) + 'Q' + f(s * 0.58) + ' ' + f(s * 0.48) + ' ' + f(m) + ' ' + f(s * 0.86) + 'Z';
      var st2 = '', an2 = '';
      var arr = [[0.14, 0.32, -0.6], [0.34, 0.16, -0.3], [0.5, 0.12, 0], [0.66, 0.16, 0.3], [0.86, 0.32, 0.6]];
      for (var k = 0; k < arr.length; k++) {
        var x = s * arr[k][0], y = s * arr[k][1];
        st2 += 'M' + f(m) + ' ' + f(s * 0.86) + 'Q' + f((m + x) * 0.5) + ' ' + f(y + s * 0.14) + ' ' + f(x) + ' ' + f(y);
        an2 += ovalD(x, y, s * 0.075, s * 0.042, arr[k][2]);
      }
      return '<path d="' + pet2 + '" fill="' + c.acc + '"/>' +
        '<path d="' + st2 + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<path d="' + an2 + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var pet = '', st = '', an = '';
      for (var i = 0; i < 6; i++) {
        var a = TOP + i * TAU / 6;
        var aC = a + 0.45, aEnd = a + 0.72;
        pet += 'M' + f(m + px(r * 0.16, a)) + ' ' + f(m + py(r * 0.16, a)) +
          'Q' + f(m + px(r * 0.66, a + 0.15)) + ' ' + f(m + py(r * 0.66, a + 0.15)) + ' ' +
          f(m + px(r * 0.56, aEnd)) + ' ' + f(m + py(r * 0.56, aEnd)) +
          'Q' + f(m + px(r * 0.42, aC)) + ' ' + f(m + py(r * 0.42, aC)) + ' ' +
          f(m + px(r * 0.16, a)) + ' ' + f(m + py(r * 0.16, a)) + 'Z';
      }
      for (var j = 0; j < 12; j++) {
        var sa = TOP + j * TAU / 12;
        var saTip = sa + 0.42;
        var rTip = r * (j % 2 === 0 ? 0.96 : 0.84);
        st += 'M' + f(m + px(r * 0.14, sa)) + ' ' + f(m + py(r * 0.14, sa)) +
          'Q' + f(m + px(r * 0.68, sa + 0.12)) + ' ' + f(m + py(r * 0.68, sa + 0.12)) + ' ' +
          f(m + px(rTip, saTip)) + ' ' + f(m + py(rTip, saTip));
        an += ovalD(m + px(rTip, saTip), m + py(rTip, saTip), s * 0.032, s * 0.017, saTip + PI * 0.45);
      }
      return '<path d="' + pet + '" fill="' + c.acc + '" opacity="0.88"/>' +
        '<path d="' + st + '" fill="none" stroke="' + c.acc + '" stroke-width="1" stroke-linecap="round"/>' +
        '<path d="' + an + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.13) + '" fill="' + c.dim + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, span = Math.min(w * 0.44, 140);
      var st = 'M' + f(m) + ' 7Q' + f(m - span * 0.45) + ' 0.8 ' + f(m - span) + ' 3.5' +
        'M' + f(m) + ' 7Q' + f(m + span * 0.45) + ' 0.8 ' + f(m + span) + ' 3.5' +
        'M' + f(m) + ' 7Q' + f(m - span * 0.25) + ' 2.2 ' + f(m - span * 0.58) + ' 2.2' +
        'M' + f(m) + ' 7Q' + f(m + span * 0.25) + ' 2.2 ' + f(m + span * 0.58) + ' 2.2';
      var pet = 'M' + f(m) + ' 7Q' + f(m - 8) + ' 3.5 ' + f(m - 14) + ' 8.5Q' + f(m - 6) + ' 9 ' + f(m) + ' 7Z' +
        'M' + f(m) + ' 7Q' + f(m + 8) + ' 3.5 ' + f(m + 14) + ' 8.5Q' + f(m + 6) + ' 9 ' + f(m) + ' 7Z';
      var an = ovalD(m - span, 3.5, 2.2, 1.1, -0.3) + ovalD(m + span, 3.5, 2.2, 1.1, 0.3) +
        ovalD(m - span * 0.58, 2.2, 1.8, 1, -0.2) + ovalD(m + span * 0.58, 2.2, 1.8, 1, 0.2);
      return '<line x1="0" y1="7.2" x2="' + f(w) + '" y2="7.2" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.32"/>' +
        '<path d="' + pet + '" fill="' + c.acc + '"/>' +
        '<path d="' + st + '" fill="none" stroke="' + c.acc + '" stroke-width="1" stroke-linecap="round"/>' +
        '<path d="' + an + '" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 54 - Cổng đền: cổng đền gỗ: xà ngang cong hai đầu, hai cột hơi nghiêng, thanh ngang thứ hai; bậc đá xếp
  // =========================================================================
  KIT['54'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 1.2, x0 = pad, x1 = w - pad, span = x1 - x0;
      var xFill = x0 + span * p;
      var up = Math.min(h * 0.16, 3.2);
      var lintH = cl(h * 0.18, 1.4, 4.2);
      var nukiY = up + lintH + h * 0.14;
      var nukiH = cl(h * 0.11, 1, 2.5);
      var stY = h - cl(h * 0.24, 2, 5.5);
      // Full ghosted curved top lintel + stone step blocks
      var dimLint = 'M' + f(x0) + ' ' + f(pad) + 'Q' + f(w * 0.5) + ' ' + f(pad + up) + ' ' + f(x1) + ' ' + f(pad) +
        'L' + f(x1 - 2) + ' ' + f(pad + lintH) + 'Q' + f(w * 0.5) + ' ' + f(pad + lintH + up) + ' ' + f(x0 + 2) + ' ' + f(pad + lintH) + 'Z';
      var blocks = cl(Math.floor(span / Math.max(14, h * 1.1)), 5, 22);
      var bw = span / blocks;
      var dimSt = '', inkSt = '', dimPost = '', accPost = '';
      for (var i = 0; i < blocks; i++) {
        var bx = x0 + i * bw, active = (bx + bw * 0.35) <= xFill && p > 0.005;
        var sb = rectD(bx + 0.8, stY, bw - 1.6, h - pad - stY);
        if (active) inkSt += sb; else dimSt += sb;
        // Canted pillar pairs every 2 blocks
        if (i % 2 === 0 && i < blocks - 1) {
          var px0 = bx + bw * 0.65, pw = cl(bw * 0.14, 1.3, 3.2);
          var cant = (i % 4 === 0 ? -1 : 1) * cl(h * 0.08, 0.6, 2);
          var post = 'M' + f(px0) + ' ' + f(pad + lintH * 0.8) + 'L' + f(px0 + pw) + ' ' + f(pad + lintH * 0.8) +
            'L' + f(px0 + pw + cant) + ' ' + f(stY) + 'L' + f(px0 + cant) + ' ' + f(stY) + 'Z';
          if (px0 <= xFill && p > 0.005) accPost += post; else dimPost += post;
        }
      }
      var accTop = '', inkCap = '';
      if (p > 0.005) {
        var xf = cl(xFill, x0 + 3, x1);
        accTop = 'M' + f(x0) + ' ' + f(pad) + 'Q' + f((x0 + xf) * 0.5) + ' ' + f(pad + up) + ' ' + f(xf) + ' ' + f(pad) +
          'L' + f(xf - 1.5) + ' ' + f(pad + lintH) + 'Q' + f((x0 + xf) * 0.5) + ' ' + f(pad + lintH + up) + ' ' + f(x0 + 1.5) + ' ' + f(pad + lintH) + 'Z' +
          rectD(x0 + 1, nukiY, Math.max(1, xf - x0 - 2), nukiH);
        inkCap = 'M' + f(x0) + ' ' + f(pad) + 'Q' + f((x0 + xf) * 0.5) + ' ' + f(pad + up) + ' ' + f(xf) + ' ' + f(pad);
      }
      return '<path d="' + dimLint + dimPost + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + dimSt + '" fill="' + c.dim + '" opacity="0.26"/>' +
        '<rect x="' + f(x0 + 2) + '" y="' + f(nukiY) + '" width="' + f(span - 4) + '" height="' + f(nukiH) + '" fill="' + c.dim + '" opacity="0.18"/>' +
        (inkSt ? '<path d="' + inkSt + '" fill="' + c.dim + '" opacity="0.72" stroke="' + c.ink + '" stroke-width="0.6"/>' : '') +
        (accPost ? '<path d="' + accPost + '" fill="' + c.acc + '" opacity="0.88"/>' : '') +
        (accTop ? '<path d="' + accTop + '" fill="' + c.acc + '"/>' : '') +
        (inkCap ? '<path d="' + inkCap + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(cl(h * 0.08, 0.8, 1.6)) + '"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, rStep = r * 0.74, rNuki = r * 0.84, rTop = r * 0.94;
      var n = 12, da = TAU / n, activeN = Math.round(n * p);
      var dimStone = '', inkStone = '', dimGate = '', accGate = '', inkCap = '';
      for (var i = 0; i < n; i++) {
        var a0 = TOP + i * da, a1 = a0 + da, am = (a0 + a1) * 0.5;
        var isOn = i < activeN && p > 0.005;
        // Stone step block at inner radius
        var st = 'M' + f(px(ri, a0 + 0.03)) + ' ' + f(py(ri, a0 + 0.03)) +
          'L' + f(px(rStep, a0 + 0.03)) + ' ' + f(py(rStep, a0 + 0.03)) +
          'L' + f(px(rStep, a1 - 0.03)) + ' ' + f(py(rStep, a1 - 0.03)) +
          'L' + f(px(ri, a1 - 0.03)) + ' ' + f(py(ri, a1 - 0.03)) + 'Z';
        // Mini shrine gate arch with upturned tips + 2 canted posts + tie-beam
        var ga0 = a0 + da * 0.14, ga1 = a1 - da * 0.14;
        var p0i = a0 + da * 0.24, p0o = a0 + da * 0.29;
        var p1i = a1 - da * 0.24, p1o = a1 - da * 0.29;
        var gd = 'M' + f(px(rTop + r * 0.025, ga0 - 0.04)) + ' ' + f(py(rTop + r * 0.025, ga0 - 0.04)) +
          'Q' + f(px(rTop - r * 0.02, am)) + ' ' + f(py(rTop - r * 0.02, am)) + ' ' +
          f(px(rTop + r * 0.025, ga1 + 0.04)) + ' ' + f(py(rTop + r * 0.025, ga1 + 0.04)) +
          'L' + f(px(rTop - r * 0.04, ga1)) + ' ' + f(py(rTop - r * 0.04, ga1)) +
          'Q' + f(px(rTop - r * 0.06, am)) + ' ' + f(py(rTop - r * 0.06, am)) + ' ' +
          f(px(rTop - r * 0.04, ga0)) + ' ' + f(py(rTop - r * 0.04, ga0)) + 'Z' +
          // Tie-beam
          'M' + f(px(rNuki, ga0)) + ' ' + f(py(rNuki, ga0)) + 'L' + f(px(rNuki, ga1)) + ' ' + f(py(rNuki, ga1)) +
          'L' + f(px(rNuki - r * 0.03, ga1)) + ' ' + f(py(rNuki - r * 0.03, ga1)) + 'L' + f(px(rNuki - r * 0.03, ga0)) + ' ' + f(py(rNuki - r * 0.03, ga0)) + 'Z' +
          // 2 canted pillars
          'M' + f(px(rStep, p0i)) + ' ' + f(py(rStep, p0i)) + 'L' + f(px(rTop - r * 0.03, p0o)) + ' ' + f(py(rTop - r * 0.03, p0o)) +
          'L' + f(px(rTop - r * 0.03, p0o + 0.04)) + ' ' + f(py(rTop - r * 0.03, p0o + 0.04)) + 'L' + f(px(rStep, p0i + 0.045)) + ' ' + f(py(rStep, p0i + 0.045)) + 'Z' +
          'M' + f(px(rStep, p1i)) + ' ' + f(py(rStep, p1i)) + 'L' + f(px(rTop - r * 0.03, p1o)) + ' ' + f(py(rTop - r * 0.03, p1o)) +
          'L' + f(px(rTop - r * 0.03, p1o - 0.04)) + ' ' + f(py(rTop - r * 0.03, p1o - 0.04)) + 'L' + f(px(rStep, p1i - 0.045)) + ' ' + f(py(rStep, p1i - 0.045)) + 'Z';
        if (isOn) {
          inkStone += st;
          accGate += gd;
          inkCap += 'M' + f(px(rTop + r * 0.025, ga0 - 0.04)) + ' ' + f(py(rTop + r * 0.025, ga0 - 0.04)) +
            'Q' + f(px(rTop - r * 0.02, am)) + ' ' + f(py(rTop - r * 0.02, am)) + ' ' +
            f(px(rTop + r * 0.025, ga1 + 0.04)) + ' ' + f(py(rTop + r * 0.025, ga1 + 0.04));
        } else {
          dimStone += st;
          dimGate += gd;
        }
      }
      return '<path d="' + dimStone + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + dimGate + '" fill="' + c.dim + '" opacity="0.2"/>' +
        (inkStone ? '<path d="' + inkStone + '" fill="' + c.dim + '" opacity="0.68" stroke="' + c.ink + '" stroke-width="0.6"/>' : '') +
        (accGate ? '<path d="' + accGate + '" fill="' + c.acc + '"/>' : '') +
        (inkCap ? '<path d="' + inkCap + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var stoneD = '', gateAll = '', capD = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var colH = Math.max(3, v[i] * (h - 4));
        var stH = Math.min(colH * 0.34, h * 0.25);
        var bw = Math.max(2.5, step * 0.84);
        // Stacked stone steps at bottom
        var steps = cl(Math.floor(stH / 3.5), 1, 3);
        for (var k = 0; k < steps; k++) {
          var sw = bw * (1 - k * 0.14);
          var sy = h - (k + 1) * (stH / steps);
          stoneD += rectD(cx - sw * 0.5, sy, sw, Math.max(1, stH / steps - 0.8));
        }
        if (v[i] > 0.06) {
          var gh = Math.max(3, colH - stH);
          var by = h - stH;
          gateAll += gateD(cx, by, bw * 0.92, gh);
          var ty = by - gh, up = Math.min(gh * 0.12, bw * 0.08);
          capD += 'M' + f(cx - bw * 0.48) + ' ' + f(Math.max(0.8, ty - up)) +
            'Q' + f(cx) + ' ' + f(ty + up * 0.7) + ' ' + f(cx + bw * 0.48) + ' ' + f(Math.max(0.8, ty - up));
        }
      }
      return '<path d="' + stoneD + '" fill="' + c.dim + '" opacity="0.58"/>' +
        '<path d="' + gateAll + '" fill="' + c.acc + '" opacity="0.9"/>' +
        '<path d="' + capD + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var stepsD = '', railD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), postsD = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var j = 1; j < n; j++) {
        var x0 = pts[j - 1][0], y0 = pts[j - 1][1], x1 = pts[j][0], y1 = pts[j][1];
        // Stepped stone terrace beneath
        stepsD += rectD(x0, Math.min(h - 2, Math.max(y0, y1) + 4), Math.max(1, x1 - x0 - 1), Math.max(1.5, h - 1 - Math.max(y0, y1) - 4));
        railD += 'Q' + f((x0 + x1) * 0.5) + ' ' + f(cl((y0 + y1) * 0.5 + 2.5, pad, h - pad)) + ' ' + f(x1) + ' ' + f(y1);
        if (j % stride === 0) {
          postsD += 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x1 + (j % 2 === 0 ? 1.5 : -1.5)) + ' ' + f(h - 1);
        }
      }
      var lp = pts[n - 1];
      var gH = Math.min(13, h * 0.35);
      return '<path d="' + stepsD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + postsD + '" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.48"/>' +
        '<path d="' + railD + '" fill="none" stroke="' + c.acc + '" stroke-width="2.1"/>' +
        '<path d="' + railD + '" fill="none" stroke="' + c.ink + '" stroke-width="0.8" opacity="0.75"/>' +
        '<path d="' + gateD(cl(lp[0], 7, w - 7), cl(lp[1] + gH * 0.4, gH + 1, h - 1), 11, gH) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.5"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="' + rectD(s * 0.16, s * 0.78, s * 0.68, s * 0.12) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.45"/>' +
          '<path d="M' + f(s * 0.32) + ' ' + f(s * 0.78) + 'L' + f(s * 0.36) + ' ' + f(s * 0.28) + 'M' + f(s * 0.68) + ' ' + f(s * 0.78) + 'L' + f(s * 0.64) + ' ' + f(s * 0.28) + '" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.45"/>';
      }
      var steps = rectD(s * 0.1, s * 0.82, s * 0.8, s * 0.1) + rectD(s * 0.18, s * 0.72, s * 0.64, s * 0.08);
      return '<path d="' + steps + '" fill="' + c.dim + '" opacity="0.78"/>' +
        '<path d="' + gateD(s * 0.5, s * 0.74, s * 0.78, s * 0.58) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.09) + ' ' + f(s * 0.1) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.2) + ' ' + f(s * 0.91) + ' ' + f(s * 0.1) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<path d="' + rectD(s * 0.22, s * 0.76, s * 0.56, s * 0.1) + '" fill="' + c.dim + '" opacity="0.35"/>' +
          '<path d="M' + f(s * 0.34) + ' ' + f(s * 0.74) + 'L' + f(s * 0.37) + ' ' + f(s * 0.52) + 'M' + f(s * 0.66) + ' ' + f(s * 0.74) + 'L' + f(s * 0.63) + ' ' + f(s * 0.52) + '" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.35"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.1) + ' ' + f(s * 0.22) + 'Q' + f(m) + ' ' + f(s * 0.32) + ' ' + f(s * 0.9) + ' ' + f(s * 0.22) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8" stroke-linecap="round"/>' +
          '<path d="M' + f(s * 0.28) + ' ' + f(s * 0.84) + 'L' + f(s * 0.33) + ' ' + f(s * 0.3) + 'M' + f(s * 0.72) + ' ' + f(s * 0.84) + 'L' + f(s * 0.67) + ' ' + f(s * 0.3) + '" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.8"/>' +
          '<rect x="' + f(s * 0.16) + '" y="' + f(s * 0.82) + '" width="' + f(s * 0.68) + '" height="' + f(s * 0.09) + '" fill="' + c.dim + '" opacity="0.55"/>';
      }
      if (on && !today) {
        return '<rect x="' + f(s * 0.14) + '" y="' + f(s * 0.78) + '" width="' + f(s * 0.72) + '" height="' + f(s * 0.11) + '" fill="' + c.dim + '" opacity="0.72"/>' +
          '<path d="' + gateD(m, s * 0.78, s * 0.76, s * 0.6) + '" fill="' + c.acc + '"/>';
      }
      // on && today: luminous shrine gate + double stone staircase + bright top lintel cap
      return '<path d="' + rectD(s * 0.08, s * 0.82, s * 0.84, s * 0.11) + rectD(s * 0.18, s * 0.71, s * 0.64, s * 0.09) + '" fill="' + c.ink + '" opacity="0.85"/>' +
        '<path d="' + gateD(m, s * 0.73, s * 0.8, s * 0.56) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.08) + ' ' + f(s * 0.11) + 'Q' + f(m) + ' ' + f(s * 0.22) + ' ' + f(s * 0.92) + ' ' + f(s * 0.11) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5" stroke-linecap="round"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var steps = rectD(s * 0.18, s * 0.8, s * 0.64, s * 0.065) +
        rectD(s * 0.24, s * 0.72, s * 0.52, s * 0.06) +
        rectD(s * 0.3, s * 0.65, s * 0.4, s * 0.055);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.45"/>' +
        '<path d="' + steps + '" fill="' + c.dim + '" opacity="0.72"/>' +
        '<path d="' + gateD(m, s * 0.66, s * 0.68, s * 0.46) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.15) + 'Q' + f(m) + ' ' + f(s * 0.25) + ' ' + f(s * 0.86) + ' ' + f(s * 0.15) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4" stroke-linecap="round"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, gw = Math.min(w * 0.28, 36);
      return '<line x1="0" y1="8.5" x2="' + f(w) + '" y2="8.5" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>' +
        '<rect x="' + f(m - gw * 0.55) + '" y="7.5" width="' + f(gw * 1.1) + '" height="2" fill="' + c.dim + '" opacity="0.7"/>' +
        '<path d="' + gateD(m, 8, gw, 6.8) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(m - gw * 0.52) + ' 0.8Q' + f(m) + ' 2.1 ' + f(m + gw * 0.52) + ' 0.8" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
    }
  };

  // =========================================================================
  // 55 - Tia chớp: tia sét gãy khúc nhiều đoạn, nét chính dày kèm nét nhánh mảnh rẽ ra
  // =========================================================================
  KIT['55'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 1.6, mid = h * 0.5;
      var segs = cl(Math.floor(w / 18), 7, 26);
      var xFill = pad + (w - pad * 2) * p;
      var pts = [[pad, mid]];
      for (var i = 1; i < segs; i++) {
        var xi = pad + (i / segs) * (w - pad * 2);
        var amp = (h * 0.34) * (i % 2 === 0 ? 1 : -1) * (0.55 + 0.45 * rnd(i, 55));
        pts.push([xi, cl(mid + amp, pad, h - pad)]);
      }
      pts.push([w - pad, mid]);
      var dimD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var actD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var forkD = '';
      var hasAct = p > 0.005;
      var tipX = pad, tipY = mid;
      for (var j = 1; j < pts.length; j++) {
        var ax = pts[j - 1][0], ay = pts[j - 1][1], bx = pts[j][0], by = pts[j][1];
        dimD += 'L' + f(bx) + ' ' + f(by);
        if (hasAct && ax < xFill) {
          if (bx <= xFill) {
            actD += 'L' + f(bx) + ' ' + f(by);
            tipX = bx; tipY = by;
            if (j % 2 === 1) {
              // Sharp thin branching lightning twig off bend
              var dir = by < mid ? 1 : -1;
              var fx1 = cl(bx + (bx - ax) * 0.35, pad, w - pad);
              var fy1 = cl(by + dir * h * 0.28, pad * 0.7, h - pad * 0.7);
              var fx2 = cl(fx1 + (bx - ax) * 0.32, pad, w - pad);
              var fy2 = cl(fy1 + dir * h * 0.16, pad * 0.7, h - pad * 0.7);
              forkD += 'M' + f(bx) + ' ' + f(by) + 'L' + f(fx1) + ' ' + f(fy1) + 'L' + f(fx2) + ' ' + f(fy2);
            }
          } else {
            var t = (xFill - ax) / Math.max(0.01, bx - ax);
            tipX = xFill; tipY = ay + (by - ay) * t;
            actD += 'L' + f(tipX) + ' ' + f(tipY);
          }
        }
      }
      if (hasAct) {
        // Forking terminal spark at p*w
        var sp = Math.min(h * 0.4, 9);
        forkD += 'M' + f(tipX) + ' ' + f(tipY) + 'L' + f(cl(tipX + sp, pad, w - pad)) + ' ' + f(cl(tipY - sp * 0.7, pad * 0.7, h - pad * 0.7)) +
          'M' + f(tipX) + ' ' + f(tipY) + 'L' + f(cl(tipX + sp * 0.85, pad, w - pad)) + ' ' + f(cl(tipY + sp * 0.75, pad * 0.7, h - pad * 0.7));
      }
      var mainW = cl(h * 0.16, 1.5, 3.6);
      return '<path d="' + dimD + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.32" stroke-linejoin="miter"/>' +
        (hasAct ? '<path d="' + actD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(mainW * 1.9) + '" opacity="0.4" stroke-linejoin="miter"/>' +
          '<path d="' + forkD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(0.8, mainW * 0.45)) + '" stroke-linejoin="miter"/>' +
          '<path d="' + actD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(mainW) + '" stroke-linejoin="miter"/>' +
          '<path d="' + actD + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.9, mainW * 0.45)) + '" stroke-linejoin="miter"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.81, jAmp = r * 0.085;
      var segs = 32;
      var pts = [];
      for (var i = 0; i <= segs; i++) {
        var a = TOP + (i / segs) * TAU;
        var rad = rm + (i === 0 || i === segs ? 0 : (i % 2 === 0 ? 1 : -1) * jAmp * (0.45 + 0.55 * rnd(i, 55)));
        pts.push([px(rad, a), py(rad, a), a, rad]);
      }
      var dimD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var actD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var forkD = '';
      var target = p * segs;
      var hasAct = p > 0.005;
      for (var j = 1; j <= segs; j++) {
        dimD += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        if (hasAct && j - 1 < target) {
          if (j <= target) {
            actD += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
            if (j % 3 === 1) {
              var out = (j % 2 === 0);
              var r1 = out ? Math.min(r * 0.96, pts[j][3] + r * 0.09) : Math.max(r * 0.65, pts[j][3] - r * 0.09);
              var a1 = pts[j][2] + 0.1;
              var r2 = out ? Math.min(r * 0.98, r1 + r * 0.04) : Math.max(r * 0.64, r1 - r * 0.03);
              forkD += 'M' + f(pts[j][0]) + ' ' + f(pts[j][1]) + 'L' + f(px(r1, a1)) + ' ' + f(py(r1, a1)) + 'L' + f(px(r2, a1 + 0.09)) + ' ' + f(py(r2, a1 + 0.09));
            }
          } else {
            var t = target - (j - 1);
            var tx = pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t;
            var ty = pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t;
            actD += 'L' + f(tx) + ' ' + f(ty);
          }
        }
      }
      var mw = Math.max(1.8, r * 0.034);
      return '<path d="' + dimD + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.32" stroke-linejoin="miter"/>' +
        (hasAct ? '<path d="' + actD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(mw * 2) + '" opacity="0.34" stroke-linejoin="miter"/>' +
          '<path d="' + forkD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(0.8, mw * 0.42)) + '" stroke-linejoin="miter"/>' +
          '<path d="' + actD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(mw) + '" stroke-linejoin="miter"/>' +
          '<path d="' + actD + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.9, mw * 0.45)) + '" stroke-linejoin="miter"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimD = '', boltD = '', forkD = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var len = Math.max(2, v[i] * (h - 3));
        var yTop = h - 1 - len;
        dimD += 'M' + f(cx) + ' ' + f(h - 1) + 'V' + f(yTop);
        if (v[i] > 0.04) {
          var amp = Math.min(step * 0.36, 5.5);
          var x1 = cl(cx + (i % 2 === 0 ? amp : -amp), 1, w - 1), y1 = h - 1 - len * 0.72;
          var x2 = cl(cx - (i % 2 === 0 ? amp : -amp), 1, w - 1), y2 = h - 1 - len * 0.38;
          boltD += 'M' + f(cx) + ' ' + f(yTop) + 'L' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2) + 'L' + f(cx) + ' ' + f(h - 1);
          if (v[i] > 0.4) {
            var fx = cl(x1 + (i % 2 === 0 ? amp * 1.1 : -amp * 1.1), 0.8, w - 0.8);
            var fy = cl(y1 + len * 0.22, 1, h - 1);
            forkD += 'M' + f(x1) + ' ' + f(y1) + 'L' + f(fx) + ' ' + f(fy);
          }
        }
      }
      return '<path d="' + dimD + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.18"/>' +
        '<path d="' + boltD + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.34" stroke-linejoin="miter"/>' +
        '<path d="' + forkD + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9"/>' +
        '<path d="' + boltD + '" fill="none" stroke="' + c.acc + '" stroke-width="1.7" stroke-linejoin="miter"/>' +
        '<path d="' + boltD + '" fill="none" stroke="' + c.ink + '" stroke-width="0.8" stroke-linejoin="miter"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), fork = '';
      for (var j = 1; j < n; j++) {
        var ax = pts[j - 1][0], ay = pts[j - 1][1], bx = pts[j][0], by = pts[j][1];
        // Add micro lightning kink between samples
        var mx = (ax + bx) * 0.5, my = cl((ay + by) * 0.5 + (j % 2 === 0 ? -3.2 : 3.2), pad, h - pad);
        d += 'L' + f(mx) + ' ' + f(my) + 'L' + f(bx) + ' ' + f(by);
        if (j % 2 === 0) {
          var dir = (j % 4 === 0 ? -1 : 1);
          fork += 'M' + f(bx) + ' ' + f(by) + 'L' + f(cl(bx + 6, pad, w - pad)) + ' ' + f(cl(by + dir * 7, pad, h - pad)) +
            'L' + f(cl(bx + 10, pad, w - pad)) + ' ' + f(cl(by + dir * 4, pad, h - pad));
        }
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="4.2" opacity="0.28" stroke-linejoin="miter"/>' +
        '<path d="' + fork + '" fill="none" stroke="' + c.acc + '" stroke-width="0.95" opacity="0.85"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2" stroke-linejoin="miter"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" stroke-linejoin="miter"/>';
    },
    mark: function (on, s, c) {
      var bolt = 'M' + f(s * 0.62) + ' ' + f(s * 0.08) + 'L' + f(s * 0.34) + ' ' + f(s * 0.44) + 'L' + f(s * 0.58) + ' ' + f(s * 0.5) + 'L' + f(s * 0.28) + ' ' + f(s * 0.92);
      if (!on) {
        return '<path d="' + bolt + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.46" stroke-linejoin="miter"/>';
      }
      var fk = 'M' + f(s * 0.34) + ' ' + f(s * 0.44) + 'L' + f(s * 0.14) + ' ' + f(s * 0.52) +
        'M' + f(s * 0.58) + ' ' + f(s * 0.5) + 'L' + f(s * 0.84) + ' ' + f(s * 0.4) + 'L' + f(s * 0.9) + ' ' + f(s * 0.56);
      return '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.18) + '" opacity="0.34" stroke-linejoin="miter"/>' +
        '<path d="' + fk + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(0.9, s * 0.055)) + '"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.1) + '" stroke-linejoin="miter"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.045) + '" stroke-linejoin="miter"/>';
    },
    cell: function (on, today, s, c) {
      var bolt = 'M' + f(s * 0.64) + ' ' + f(s * 0.1) + 'L' + f(s * 0.36) + ' ' + f(s * 0.46) + 'L' + f(s * 0.6) + ' ' + f(s * 0.52) + 'L' + f(s * 0.32) + ' ' + f(s * 0.9);
      if (!on && !today) {
        return '<path d="M' + f(s * 0.58) + ' ' + f(s * 0.24) + 'L' + f(s * 0.42) + ' ' + f(s * 0.52) + 'L' + f(s * 0.54) + ' ' + f(s * 0.56) + 'L' + f(s * 0.4) + ' ' + f(s * 0.78) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>';
      }
      if (!on && today) {
        return '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6" stroke-linejoin="miter"/>' +
          '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.28) + 'L' + f(s * 0.24) + ' ' + f(s * 0.14) + 'M' + f(s * 0.86) + ' ' + f(s * 0.72) + 'L' + f(s * 0.76) + ' ' + f(s * 0.86) + '" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      if (on && !today) {
        return '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.38" stroke-linejoin="miter"/>' +
          '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="1.9" stroke-linejoin="miter"/>' +
          '<path d="' + bolt + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" stroke-linejoin="miter"/>' +
          '<path d="M' + f(s * 0.58) + ' ' + f(s * 0.52) + 'L' + f(s * 0.84) + ' ' + f(s * 0.44) + '" stroke="' + c.acc + '" stroke-width="1"/>';
      }
      // on && today: blazing forked strike
      var fk = 'M' + f(s * 0.36) + ' ' + f(s * 0.46) + 'L' + f(s * 0.12) + ' ' + f(s * 0.56) + 'L' + f(s * 0.18) + ' ' + f(s * 0.72) +
        'M' + f(s * 0.6) + ' ' + f(s * 0.52) + 'L' + f(s * 0.88) + ' ' + f(s * 0.4) + 'L' + f(s * 0.8) + ' ' + f(s * 0.24);
      return '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="4.8" opacity="0.38" stroke-linejoin="miter"/>' +
        '<path d="' + fk + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="2.4" stroke-linejoin="miter"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.ink + '" stroke-width="1.15" stroke-linejoin="miter"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var ring = '';
      for (var i = 0; i <= 16; i++) {
        var a = TOP + (i / 16) * TAU;
        var rr = r * (i % 2 === 0 ? 1 : 0.9);
        ring += (i === 0 ? 'M' : 'L') + f(m + px(rr, a)) + ' ' + f(m + py(rr, a));
      }
      ring += 'Z';
      var bolt = 'M' + f(s * 0.72) + ' ' + f(s * 0.14) + 'L' + f(s * 0.44) + ' ' + f(s * 0.42) +
        'L' + f(s * 0.62) + ' ' + f(s * 0.46) + 'L' + f(s * 0.36) + ' ' + f(s * 0.68) +
        'L' + f(s * 0.48) + ' ' + f(s * 0.72) + 'L' + f(s * 0.24) + ' ' + f(s * 0.88);
      var forks = 'M' + f(s * 0.44) + ' ' + f(s * 0.42) + 'L' + f(s * 0.22) + ' ' + f(s * 0.46) + 'L' + f(s * 0.16) + ' ' + f(s * 0.58) +
        'M' + f(s * 0.62) + ' ' + f(s * 0.46) + 'L' + f(s * 0.82) + ' ' + f(s * 0.38) + 'L' + f(s * 0.86) + ' ' + f(s * 0.5) +
        'M' + f(s * 0.36) + ' ' + f(s * 0.68) + 'L' + f(s * 0.64) + ' ' + f(s * 0.76);
      return '<path d="' + ring + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.085) + '" opacity="0.34" stroke-linejoin="miter"/>' +
        '<path d="' + forks + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1, s * 0.024)) + '"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.045) + '" stroke-linejoin="miter"/>' +
        '<path d="' + bolt + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.02) + '" stroke-linejoin="miter"/>';
    },
    sep: function (w, c) {
      var segs = cl(Math.floor(w / 20), 6, 20);
      var d = 'M0 5', fk = '';
      for (var i = 1; i < segs; i++) {
        var x = (i / segs) * w;
        var y = 5 + (i % 2 === 0 ? 3 : -3) * (0.4 + 0.6 * rnd(i, 55));
        d += 'L' + f(x) + ' ' + f(y);
        if (Math.abs(x - w * 0.5) < w * 0.28 && i % 2 === 1) {
          fk += 'M' + f(x) + ' ' + f(y) + 'L' + f(x + 6) + ' ' + f(cl(y + (y < 5 ? -2.8 : 2.8), 0.8, 9.2));
        }
      }
      d += 'L' + f(w) + ' 5';
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2.6" opacity="0.3"/>' +
        '<path d="' + fk + '" fill="none" stroke="' + c.acc + '" stroke-width="0.8"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="0.65"/>';
    }
  };

  // =========================================================================
  // 56 - Trăng tròn: mặt trăng tròn có hố lõm to nhỏ, mảnh tam giác nhỏ bay rải rác
  // =========================================================================
  KIT['56'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 1.2, bh = Math.max(4, h - pad * 2), rCap = bh * 0.48;
      var x0 = pad, x1 = w - pad, xFill = x0 + (x1 - x0) * p;
      var dimCrat = '', accCrat = '', triD = '';
      var n = cl(Math.floor(w / Math.max(14, h * 0.95)), 6, 24);
      for (var i = 0; i < n; i++) {
        var cx = x0 + ((i + 0.5) / n) * (x1 - x0);
        var cy = pad + bh * (0.28 + 0.44 * rnd(i, 56));
        var cr = cl(bh * (0.12 + 0.16 * rnd(i, 156)), 0.9, bh * 0.3);
        var active = cx <= xFill && p > 0.005;
        if (active) {
          accCrat += dotD(cx, cy, cr);
        } else {
          dimCrat += dotD(cx, cy, cr);
        }
        // Drifting small triangle shards scattered near active edge & across bar
        if (i % 2 === 0) {
          var tr = cl(bh * (0.1 + 0.09 * rnd(i, 256)), 1, 3.2);
          var ty = cl(pad + bh * (0.18 + 0.64 * rnd(i, 356)), tr + 0.5, h - tr - 0.5);
          if (active || Math.abs(cx - xFill) < w * 0.12) {
            triD += rotTriD(cx, ty, tr, rnd(i, 456) * TAU);
          }
        }
      }
      var leadMoon = '';
      if (p > 0.005) {
        var mx = cl(xFill, rCap + 1, w - rCap - 1), my = h * 0.5;
        leadMoon = '<circle cx="' + f(mx) + '" cy="' + f(my) + '" r="' + f(rCap) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.9"/>' +
          '<circle cx="' + f(mx - rCap * 0.28) + '" cy="' + f(my - rCap * 0.18) + '" r="' + f(rCap * 0.28) + '" fill="' + c.acc + '" opacity="0.75"/>' +
          '<circle cx="' + f(mx + rCap * 0.25) + '" cy="' + f(my + rCap * 0.26) + '" r="' + f(rCap * 0.16) + '" fill="' + c.dim + '" opacity="0.7"/>';
      }
      return '<path d="' + rrectD(x0, pad, x1 - x0, bh, rCap) + '" fill="' + c.dim + '" opacity="0.16" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        '<path d="' + dimCrat + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.36"/>' +
        (p > 0.005 ? '<path d="' + rrectD(x0, pad, Math.max(2, xFill - x0), bh, rCap) + '" fill="' + c.ink + '" opacity="0.82"/>' : '') +
        (accCrat ? '<path d="' + accCrat + '" fill="' + c.dim + '" opacity="0.45" stroke="' + c.acc + '" stroke-width="0.85"/>' : '') +
        (triD ? '<path d="' + triD + '" fill="' + c.acc + '" opacity="0.88"/>' : '') +
        leadMoon;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.8, band = r * 0.18;
      var dimCrat = '', actCrat = '', triD = '';
      var n = 18;
      for (var i = 0; i < n; i++) {
        var a = TOP + ((i + 0.5) / n) * TAU;
        var rad = rm + (rnd(i, 56) - 0.5) * band * 0.55;
        var cr = r * (0.022 + 0.026 * rnd(i, 156));
        var isOn = (i / n) < p && p > 0.005;
        if (isOn) actCrat += dotD(px(rad, a), py(rad, a), cr);
        else dimCrat += dotD(px(rad, a), py(rad, a), cr);
        // Scattered small triangular shards hovering near outer lunar edge
        var ta = a + 0.08, trR = r * (0.91 + 0.05 * rnd(i, 256));
        if (isOn || i % 3 === 0) {
          triD += rotTriD(px(trR, ta), py(trR, ta), r * (isOn ? 0.032 : 0.02), rnd(i, 356) * TAU);
        }
      }
      var actArc = '';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        actArc = '<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(band) + '" opacity="0.84"/>' +
          '<path d="' + arcD(rm + band * 0.45, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.1" opacity="0.7"/>';
      }
      return '<circle cx="0" cy="0" r="' + f(rm) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(band) + '" opacity="0.16"/>' +
        '<path d="' + dimCrat + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.38"/>' +
        actArc +
        (actCrat ? '<path d="' + actCrat + '" fill="' + c.dim + '" opacity="0.48" stroke="' + c.acc + '" stroke-width="0.9"/>' : '') +
        '<path d="' + triD + '" fill="' + c.acc + '" opacity="0.86"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var bodyD = '', cratD = '', triD = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bw = cl(step * 0.68, 2, 16);
        var colH = Math.max(2, v[i] * (h - 7));
        var yTop = h - colH;
        if (v[i] > 0.04) {
          // Rounded moon-pillar + crater discs inside + drifting triangle shard above
          bodyD += rrectD(cx - bw * 0.5, yTop, bw, colH, bw * 0.48);
          var cr = cl(bw * 0.26, 0.8, 3.2);
          cratD += dotD(cx - bw * 0.1, yTop + cr * 1.4, cr);
          if (colH > bw * 1.5) cratD += dotD(cx + bw * 0.14, yTop + colH * 0.58, cr * 0.7);
          var tr = cl(step * 0.2, 1.4, 3.6);
          triD += rotTriD(cx + (rnd(i, 56) - 0.5) * step * 0.3, Math.max(tr + 0.8, yTop - tr * 1.4), tr, rnd(i, 256) * TAU);
        }
      }
      return '<path d="' + bodyD + '" fill="' + c.ink + '" opacity="0.82"/>' +
        '<path d="' + cratD + '" fill="' + c.dim + '" opacity="0.52" stroke="' + c.acc + '" stroke-width="0.7"/>' +
        '<path d="' + triD + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), beads = '', crats = '', tris = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var j = 1; j < n; j++) {
        d += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        if (j % stride === 0) {
          var br = 2.4 + 1.4 * rnd(j, 56);
          beads += dotD(pts[j][0], pts[j][1], br);
          crats += dotD(pts[j][0] - br * 0.25, pts[j][1] - br * 0.2, br * 0.38);
          var ty = cl(pts[j][1] + (j % 2 === 0 ? -7 : 7), 2.5, h - 2.5);
          tris += rotTriD(pts[j][0], ty, 2.2, rnd(j, 156) * TAU);
        }
      }
      var lp = pts[n - 1];
      return '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.35" opacity="0.82"/>' +
        '<path d="' + beads + '" fill="' + c.ink + '"/>' +
        '<path d="' + crats + '" fill="' + c.dim + '" opacity="0.65"/>' +
        '<path d="' + tris + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(lp[0]) + '" cy="' + f(lp[1]) + '" r="4.2" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<circle cx="' + f(lp[0] - 1.2) + '" cy="' + f(lp[1] - 1) + '" r="1.4" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5, r = s * 0.32;
      if (!on) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.5"/>' +
          '<circle cx="' + f(m - r * 0.3) + '" cy="' + f(m - r * 0.2) + '" r="' + f(r * 0.24) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>';
      }
      var tris = rotTriD(s * 0.14, s * 0.22, s * 0.085, 0.4) +
        rotTriD(s * 0.86, s * 0.26, s * 0.075, 2.1) +
        rotTriD(s * 0.84, s * 0.82, s * 0.09, 4.2) +
        rotTriD(s * 0.18, s * 0.8, s * 0.07, 1.3);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m - r * 0.3) + '" cy="' + f(m - r * 0.22) + '" r="' + f(r * 0.28) + '" fill="' + c.dim + '" stroke="' + c.acc + '" stroke-width="0.8"/>' +
        '<circle cx="' + f(m + r * 0.34) + '" cy="' + f(m + r * 0.22) + '" r="' + f(r * 0.2) + '" fill="' + c.dim + '" opacity="0.7"/>' +
        '<circle cx="' + f(m + r * 0.08) + '" cy="' + f(m - r * 0.42) + '" r="' + f(r * 0.12) + '" fill="' + c.acc + '" opacity="0.8"/>' +
        '<path d="' + tris + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5, r = s * 0.31;
      if (!on && !today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.24) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>' +
          '<circle cx="' + f(m - s * 0.07) + '" cy="' + f(m - s * 0.05) + '" r="' + f(s * 0.06) + '" fill="' + c.dim + '" opacity="0.32"/>';
      }
      if (!on && today) {
        var t3 = rotTriD(s * 0.14, s * 0.18, s * 0.09, 0.6) + rotTriD(s * 0.86, s * 0.22, s * 0.08, 2.3) + rotTriD(s * 0.82, s * 0.84, s * 0.09, 4.1);
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.35"/>' +
          '<circle cx="' + f(m - r * 0.28) + '" cy="' + f(m - r * 0.18) + '" r="' + f(r * 0.25) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>' +
          '<path d="' + t3 + '" fill="' + c.acc + '"/>';
      }
      if (on && !today) {
        var t2 = rotTriD(s * 0.84, s * 0.2, s * 0.085, 2) + rotTriD(s * 0.16, s * 0.82, s * 0.085, 0.5);
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="' + c.ink + '"/>' +
          '<circle cx="' + f(m - r * 0.3) + '" cy="' + f(m - r * 0.2) + '" r="' + f(r * 0.28) + '" fill="' + c.acc + '" opacity="0.8"/>' +
          '<circle cx="' + f(m + r * 0.3) + '" cy="' + f(m + r * 0.26) + '" r="' + f(r * 0.17) + '" fill="' + c.dim + '"/>' +
          '<path d="' + t2 + '" fill="' + c.acc + '"/>';
      }
      // on && today: cratered full moon + burst of 5 drifting triangular shards
      var t5 = rotTriD(s * 0.13, s * 0.16, s * 0.095, 0.5) + rotTriD(s * 0.86, s * 0.18, s * 0.09, 2.2) +
        rotTriD(s * 0.88, s * 0.78, s * 0.095, 3.8) + rotTriD(s * 0.16, s * 0.84, s * 0.085, 5.1) +
        rotTriD(m, s * 0.09, s * 0.075, TOP);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.34) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<circle cx="' + f(m - s * 0.1) + '" cy="' + f(m - s * 0.07) + '" r="' + f(s * 0.095) + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m + s * 0.12) + '" cy="' + f(m + s * 0.09) + '" r="' + f(s * 0.065) + '" fill="' + c.dim + '"/>' +
        '<circle cx="' + f(m + s * 0.03) + '" cy="' + f(m - s * 0.16) + '" r="' + f(s * 0.045) + '" fill="' + c.dim + '"/>' +
        '<path d="' + t5 + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.34;
      var crats = dotD(m - r * 0.34, m - r * 0.22, r * 0.26) +
        dotD(m + r * 0.3, m + r * 0.24, r * 0.2) +
        dotD(m + r * 0.22, m - r * 0.36, r * 0.13) +
        dotD(m - r * 0.14, m + r * 0.42, r * 0.15) +
        dotD(m - r * 0.52, m + r * 0.22, r * 0.1);
      var tris = '';
      for (var i = 0; i < 9; i++) {
        var a = TOP + i * TAU / 9 + 0.18;
        var trR = s * (0.42 + 0.045 * rnd(i, 56));
        tris += rotTriD(m + px(trR, a), m + py(trR, a), s * (0.028 + 0.02 * rnd(i, 156)), a + 0.8);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="' + c.ink + '" opacity="0.9"/>' +
        '<path d="' + crats + '" fill="' + c.dim + '" opacity="0.58" stroke="' + c.acc + '" stroke-width="0.9"/>' +
        '<path d="' + tris + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, tris = '';
      var offs = [-36, -22, -13, 13, 23, 37];
      for (var i = 0; i < offs.length; i++) {
        var x = m + offs[i];
        if (x > 3 && x < w - 3) {
          tris += rotTriD(x, 5 + (i % 2 === 0 ? -2.2 : 2.1), 1.9 + (i % 2) * 0.6, i * 1.1);
        }
      }
      return '<line x1="0" y1="5" x2="' + f(w) + '" y2="5" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.34"/>' +
        '<circle cx="' + f(m) + '" cy="5" r="4.1" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m - 1.3) + '" cy="4.1" r="1.3" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m + 1.4) + '" cy="6.1" r="0.85" fill="' + c.dim + '"/>' +
        '<path d="' + tris + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 57 - Mây chiều cam: nhát cọ dày dẹt của mây chiều: mảng cọ ngắn đầu xơ, xếp so le; cành cây khô chẻ nhánh
  // =========================================================================
  KIT['57'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 0.9, rows = h >= 14 ? 3 : 2;
      var rh = (h - pad * 2) / rows;
      var xFill = pad + (w - pad * 2) * p;
      var dimB = '', accB = '', inkB = '';
      for (var r = 0; r < rows; r++) {
        var y = pad + r * rh;
        var stg = (r % 2) * cl(w * 0.05, 6, 18);
        var segW = cl(h * 1.5, 16, 40);
        var cnt = cl(Math.ceil((w + segW) / segW), 4, 18);
        for (var i = 0; i < cnt; i++) {
          var sx = cl(pad + i * segW - stg * 0.5, pad, w - pad - 2);
          var sw = Math.min(segW * 0.88, w - pad - sx);
          if (sw < 3) continue;
          var bd = brushD(sx, y + 0.2, sw, Math.max(1.8, rh * 0.96), r * 31 + i + 57);
          if (sx + sw * 0.3 <= xFill && p > 0.005) {
            var clipW = Math.min(sw, Math.max(3, xFill - sx));
            var bAct = brushD(sx, y + 0.2, clipW, Math.max(1.8, rh * 0.96), r * 31 + i + 57);
            if (r === 0) inkB += bAct; else accB += bAct;
          } else {
            dimB += bd;
          }
        }
      }
      // Stark forked bare dry branch reaching inward from right end
      var brX = w - pad;
      var twig = 'M' + f(brX) + ' ' + f(h - pad) + 'L' + f(cl(brX - h * 0.9, pad, w - pad)) + ' ' + f(h * 0.55) +
        'L' + f(cl(brX - h * 1.55, pad, w - pad)) + ' ' + f(pad + h * 0.16) +
        'M' + f(cl(brX - h * 0.9, pad, w - pad)) + ' ' + f(h * 0.55) + 'L' + f(cl(brX - h * 1.35, pad, w - pad)) + ' ' + f(h * 0.72) +
        'M' + f(cl(brX - h * 1.25, pad, w - pad)) + ' ' + f(h * 0.35) + 'L' + f(cl(brX - h * 0.95, pad, w - pad)) + ' ' + f(pad + h * 0.1);
      return '<path d="' + dimB + '" fill="' + c.dim + '" opacity="0.24"/>' +
        (accB ? '<path d="' + accB + '" fill="' + c.acc + '" opacity="0.88"/>' : '') +
        (inkB ? '<path d="' + inkB + '" fill="' + c.ink + '" opacity="0.92"/>' : '') +
        '<path d="' + twig + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(cl(h * 0.075, 0.85, 1.5)) + '" opacity="0.78" stroke-linecap="round"/>';
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var dimB = '', accB = '', inkB = '', twigs = '';
      var bands = [
        { rad: r * 0.73, th: r * 0.11, off: 0, n: 10 },
        { rad: r * 0.87, th: r * 0.12, off: 0.3, n: 11 }
      ];
      for (var b = 0; b < 2; b++) {
        var bd = bands[b], da = TAU / bd.n;
        for (var i = 0; i < bd.n; i++) {
          var a0 = TOP + i * da + bd.off * da;
          var a1 = a0 + da * 0.82;
          var frac = ((a0 - TOP + TAU) % TAU) / TAU;
          var isOn = frac < p && p > 0.005;
          var rIn = bd.rad - bd.th * 0.48, rOut = bd.rad + bd.th * 0.48;
          var am = (a0 + a1) * 0.5;
          // Curved impasto slab with bristled notched tips
          var slab = 'M' + f(px(rIn, a0)) + ' ' + f(py(rIn, a0)) +
            'L' + f(px(bd.rad, a0 - 0.04)) + ' ' + f(py(bd.rad, a0 - 0.04)) +
            'L' + f(px(rOut, a0 + 0.02)) + ' ' + f(py(rOut, a0 + 0.02)) +
            'Q' + f(px(rOut + r * 0.015, am)) + ' ' + f(py(rOut + r * 0.015, am)) + ' ' + f(px(rOut, a1)) + ' ' + f(py(rOut, a1)) +
            'L' + f(px(bd.rad, a1 + 0.045)) + ' ' + f(py(bd.rad, a1 + 0.045)) +
            'L' + f(px(rIn, a1 - 0.02)) + ' ' + f(py(rIn, a1 - 0.02)) +
            'Q' + f(px(rIn, am)) + ' ' + f(py(rIn, am)) + ' ' + f(px(rIn, a0)) + ' ' + f(py(rIn, a0)) + 'Z';
          if (isOn) {
            if (b === 1) inkB += slab; else accB += slab;
          } else {
            dimB += slab;
          }
        }
      }
      // 4 sparse forked dry twigs reaching outward from 0.65r
      for (var k = 0; k < 4; k++) {
        var ta = TOP + k * PI * 0.5 + 0.35;
        var rx1 = px(r * 0.65, ta), ry1 = py(r * 0.65, ta);
        var rx2 = px(r * 0.81, ta + 0.08), ry2 = py(r * 0.81, ta + 0.08);
        var rx3 = px(r * 0.95, ta + 0.16), ry3 = py(r * 0.95, ta + 0.16);
        var rx4 = px(r * 0.93, ta - 0.04), ry4 = py(r * 0.93, ta - 0.04);
        twigs += 'M' + f(rx1) + ' ' + f(ry1) + 'L' + f(rx2) + ' ' + f(ry2) + 'L' + f(rx3) + ' ' + f(ry3) +
          'M' + f(rx2) + ' ' + f(ry2) + 'L' + f(rx4) + ' ' + f(ry4);
      }
      return '<path d="' + dimB + '" fill="' + c.dim + '" opacity="0.22"/>' +
        (accB ? '<path d="' + accB + '" fill="' + c.acc + '" opacity="0.86"/>' : '') +
        (inkB ? '<path d="' + inkB + '" fill="' + c.ink + '" opacity="0.9"/>' : '') +
        '<path d="' + twigs + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.72"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var accB = '', inkB = '', twigD = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var colH = Math.max(2, v[i] * (h - 3));
        var yTop = h - colH;
        if (v[i] > 0.05) {
          // Stacked staggered horizontal flat brush dabs
          var layers = cl(Math.floor(colH / 5.5), 1, 5);
          var lh = colH / layers;
          for (var t = 0; t < layers; t++) {
            var bw = cl(step * (0.95 + 0.25 * rnd(i * 7 + t, 57)), 3, 22);
            var stg = (t % 2 === 0 ? -1 : 1) * step * 0.14;
            var bx = cl(cx - bw * 0.5 + stg, 0.5, w - bw - 0.5);
            var by = yTop + t * lh;
            var bd = brushD(bx, by, bw, Math.max(2, lh * 0.78), i * 13 + t);
            if (t === 0) inkB += bd; else accB += bd;
          }
          if (i % 6 === 2) {
            twigD += 'M' + f(cx) + ' ' + f(h) + 'L' + f(cx - step * 0.2) + ' ' + f(yTop + colH * 0.45) +
              'L' + f(cl(cx - step * 0.55, 1, w - 1)) + ' ' + f(Math.max(1, yTop + colH * 0.12)) +
              'M' + f(cx - step * 0.2) + ' ' + f(yTop + colH * 0.45) + 'L' + f(cl(cx + step * 0.35, 1, w - 1)) + ' ' + f(Math.max(1, yTop + colH * 0.18));
          }
        }
      }
      return '<path d="' + accB + '" fill="' + c.acc + '" opacity="0.82"/>' +
        '<path d="' + inkB + '" fill="' + c.ink + '" opacity="0.92"/>' +
        '<path d="' + twigD + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.72"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 4;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var accB = '', twig = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), forks = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var j = 1; j < n; j++) {
        twig += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        if (j % stride === 0) {
          var bw = cl(w * 0.1, 12, 28);
          var bx = cl(pts[j][0] - bw * 0.5, 1, w - bw - 1);
          accB += brushD(bx, cl(pts[j][1] - 2.5, 1, h - 6), bw, 4.5, j + 57);
          forks += 'M' + f(pts[j][0]) + ' ' + f(pts[j][1]) + 'L' + f(cl(pts[j][0] + 7, 1, w - 1)) + ' ' + f(cl(pts[j][1] - 6, 1, h - 1));
        }
      }
      return '<path d="' + accB + '" fill="' + c.acc + '" opacity="0.58"/>' +
        '<path d="' + forks + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.7"/>' +
        '<path d="' + twig + '" fill="none" stroke="' + c.ink + '" stroke-width="1.6"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="M' + f(s * 0.2) + ' ' + f(s * 0.86) + 'L' + f(s * 0.5) + ' ' + f(s * 0.52) + 'L' + f(s * 0.78) + ' ' + f(s * 0.22) + 'M' + f(s * 0.5) + ' ' + f(s * 0.52) + 'L' + f(s * 0.34) + ' ' + f(s * 0.24) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.52" stroke-linecap="round"/>';
      }
      var c1 = brushD(s * 0.14, s * 0.16, s * 0.62, s * 0.2, 1);
      var c2 = brushD(s * 0.26, s * 0.4, s * 0.64, s * 0.22, 2);
      var c3 = brushD(s * 0.08, s * 0.64, s * 0.58, s * 0.2, 3);
      var twig = 'M' + f(s * 0.86) + ' ' + f(s * 0.9) + 'L' + f(s * 0.62) + ' ' + f(s * 0.54) + 'L' + f(s * 0.36) + ' ' + f(s * 0.24) +
        'M' + f(s * 0.62) + ' ' + f(s * 0.54) + 'L' + f(s * 0.76) + ' ' + f(s * 0.28);
      return '<path d="' + c2 + c3 + '" fill="' + c.acc + '"/>' +
        '<path d="' + c1 + '" fill="' + c.ink + '"/>' +
        '<path d="' + twig + '" fill="none" stroke="' + c.dim + '" stroke-width="1.25" stroke-linecap="round"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="' + brushD(s * 0.18, s * 0.42, s * 0.56, s * 0.18, 11) + '" fill="' + c.dim + '" opacity="0.34"/>';
      }
      if (!on && today) {
        return '<path d="' + brushD(s * 0.14, s * 0.32, s * 0.68, s * 0.24, 12) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>' +
          '<path d="M' + f(s * 0.84) + ' ' + f(s * 0.88) + 'L' + f(s * 0.56) + ' ' + f(s * 0.56) + 'L' + f(s * 0.26) + ' ' + f(s * 0.24) + 'M' + f(s * 0.56) + ' ' + f(s * 0.56) + 'L' + f(s * 0.74) + ' ' + f(s * 0.22) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      if (on && !today) {
        return '<path d="' + brushD(s * 0.1, s * 0.2, s * 0.64, s * 0.22, 13) + '" fill="' + c.ink + '"/>' +
          '<path d="' + brushD(s * 0.24, s * 0.46, s * 0.66, s * 0.22, 14) + brushD(s * 0.12, s * 0.7, s * 0.56, s * 0.18, 15) + '" fill="' + c.acc + '"/>';
      }
      // on && today: layered sunset gouache clouds + forked dry branch silhouette
      return '<path d="' + brushD(s * 0.08, s * 0.14, s * 0.7, s * 0.22, 16) + '" fill="' + c.ink + '"/>' +
        '<path d="' + brushD(s * 0.22, s * 0.39, s * 0.72, s * 0.24, 17) + brushD(s * 0.08, s * 0.66, s * 0.66, s * 0.22, 18) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.9) + ' ' + f(s * 0.92) + 'L' + f(s * 0.58) + ' ' + f(s * 0.54) + 'L' + f(s * 0.24) + ' ' + f(s * 0.18) + 'M' + f(s * 0.58) + ' ' + f(s * 0.54) + 'L' + f(s * 0.78) + ' ' + f(s * 0.24) + 'M' + f(s * 0.44) + ' ' + f(s * 0.38) + 'L' + f(s * 0.2) + ' ' + f(s * 0.48) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.45" stroke-linecap="round"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var hi = brushD(s * 0.22, s * 0.18, s * 0.48, s * 0.13, 21) + brushD(s * 0.34, s * 0.32, s * 0.46, s * 0.12, 22);
      var mid = brushD(s * 0.14, s * 0.44, s * 0.64, s * 0.14, 23) + brushD(s * 0.26, s * 0.6, s * 0.54, s * 0.13, 24);
      var twig = 'M' + f(s * 0.82) + ' ' + f(s * 0.84) + 'L' + f(s * 0.62) + ' ' + f(s * 0.58) + 'L' + f(s * 0.44) + ' ' + f(s * 0.34) + 'L' + f(s * 0.34) + ' ' + f(s * 0.2) +
        'M' + f(s * 0.62) + ' ' + f(s * 0.58) + 'L' + f(s * 0.78) + ' ' + f(s * 0.38) +
        'M' + f(s * 0.52) + ' ' + f(s * 0.46) + 'L' + f(s * 0.28) + ' ' + f(s * 0.52);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + mid + '" fill="' + c.acc + '" opacity="0.88"/>' +
        '<path d="' + hi + '" fill="' + c.ink + '" opacity="0.92"/>' +
        '<path d="' + twig + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" stroke-linecap="round"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5;
      var s1 = brushD(m - Math.min(w * 0.34, 70), 1.5, Math.min(w * 0.32, 64), 3.2, 31) +
        brushD(m + 4, 1.8, Math.min(w * 0.28, 56), 3.1, 32);
      var s2 = brushD(m - Math.min(w * 0.22, 46), 5.2, Math.min(w * 0.44, 92), 3.2, 33);
      var twig = 'M0 6.5L' + f(w) + ' 6.5M' + f(m - 12) + ' 6.5L' + f(m - 22) + ' 2.2M' + f(m + 10) + ' 6.5L' + f(m + 20) + ' 2.4';
      return '<path d="' + s2 + '" fill="' + c.acc + '" opacity="0.82"/>' +
        '<path d="' + s1 + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<path d="' + twig + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.7"/>';
    }
  };

  // =========================================================================
  // 58 - Lông quạ: lông vũ quạ: sống lông cong, tơ lông xiên hai bên; các vòng tròn đồng tâm mảnh
  // =========================================================================
  KIT['58'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 1.5, y0 = h * 0.62, y1 = h * 0.42;
      var x0 = pad, x1 = w - pad, xFill = x0 + (x1 - x0) * p;
      var barbN = cl(Math.floor(w / 9), 10, 38);
      var dimB = '', inkB = '', accB = '';
      function spineY(t) { return y0 + (y1 - y0) * t - Math.sin(t * PI) * h * 0.14; }
      for (var i = 1; i < barbN; i++) {
        var t = i / barbN;
        var sx = x0 + (x1 - x0) * t, sy = spineY(t);
        // Tapered feather vane width with realistic split notches
        var env = Math.sin(Math.pow(t, 0.72) * PI);
        var notch = (i % 7 === 3) ? 0.45 : 1;
        var bLen = Math.max(1.2, h * 0.42 * env * notch);
        var bxTop = cl(sx - bLen * 0.65, pad, w - pad), byTop = cl(sy - bLen, 0.7, h - 0.7);
        var bxBot = cl(sx - bLen * 0.55, pad, w - pad), byBot = cl(sy + bLen * 0.85, 0.7, h - 0.7);
        var bd = 'M' + f(sx) + ' ' + f(sy) + 'L' + f(bxTop) + ' ' + f(byTop) +
          'M' + f(sx) + ' ' + f(sy) + 'L' + f(bxBot) + ' ' + f(byBot);
        if (sx <= xFill && p > 0.005) {
          if (i % 3 === 0) accB += bd; else inkB += bd;
        } else {
          dimB += bd;
        }
      }
      var spineAll = 'M' + f(x0) + ' ' + f(y0) + 'Q' + f(w * 0.5) + ' ' + f(h * 0.34) + ' ' + f(x1) + ' ' + f(y1);
      var rings = '';
      if (p > 0.005) {
        var cr = Math.min(h * 0.44, 9);
        var cx = cl(xFill, cr + 1, w - cr - 1), cy = cl(spineY(p), cr + 0.6, h - cr - 0.6);
        rings = '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(cr) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.85" opacity="0.65"/>' +
          '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(cr * 0.62) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9"/>' +
          '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(cr * 0.28) + '" fill="' + c.ink + '"/>';
      }
      var actSpine = p > 0.005 ? 'M' + f(x0) + ' ' + f(y0) + 'Q' + f((x0 + xFill) * 0.5) + ' ' + f(spineY(p * 0.5) - h * 0.04) + ' ' + f(xFill) + ' ' + f(spineY(p)) : '';
      return '<path d="' + spineAll + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.34"/>' +
        '<path d="' + dimB + '" fill="none" stroke="' + c.dim + '" stroke-width="0.85" opacity="0.24"/>' +
        (inkB ? '<path d="' + inkB + '" fill="none" stroke="' + c.ink + '" stroke-width="1.05" opacity="0.88"/>' : '') +
        (accB ? '<path d="' + accB + '" fill="none" stroke="' + c.acc + '" stroke-width="1.05" opacity="0.82"/>' : '') +
        (actSpine ? '<path d="' + actSpine + '" fill="none" stroke="' + c.ink + '" stroke-width="1.45"/>' : '') +
        rings;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.81;
      // Thin concentric target circles in 0.66r..0.96r
      var conC = '<circle cx="0" cy="0" r="' + f(r * 0.67) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.32"/>' +
        '<circle cx="0" cy="0" r="' + f(r * 0.76) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.65" opacity="0.24"/>' +
        '<circle cx="0" cy="0" r="' + f(r * 0.86) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.65" opacity="0.24"/>' +
        '<circle cx="0" cy="0" r="' + f(r * 0.95) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.32"/>';
      var n = 28, dimB = '', inkB = '', accB = '';
      var actN = Math.round(n * p);
      for (var i = 0; i < n; i++) {
        var a = TOP + (i / n) * TAU;
        var sx = px(rm, a), sy = py(rm, a);
        var bOut = r * (i % 6 === 2 ? 0.08 : 0.13);
        var aBack = a - 0.1;
        var d = 'M' + f(sx) + ' ' + f(sy) + 'L' + f(px(rm + bOut, aBack)) + ' ' + f(py(rm + bOut, aBack)) +
          'M' + f(sx) + ' ' + f(sy) + 'L' + f(px(rm - bOut * 0.88, aBack)) + ' ' + f(py(rm - bOut * 0.88, aBack));
        if (i < actN && p > 0.005) {
          if (i % 3 === 0) accB += d; else inkB += d;
        } else {
          dimB += d;
        }
      }
      var actLead = '';
      if (p > 0.005) {
        var a2 = TOP + p * TAU, lx = px(rm, a2), ly = py(rm, a2);
        var er = r * 0.095;
        actLead = '<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.02)) + '"/>' +
          '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(er) + '" fill="none" stroke="' + c.acc + '" stroke-width="1"/>' +
          '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(er * 0.55) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9"/>' +
          '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(er * 0.25) + '" fill="' + c.ink + '"/>';
      }
      return conC +
        '<path d="' + dimB + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.26"/>' +
        (inkB ? '<path d="' + inkB + '" fill="none" stroke="' + c.ink + '" stroke-width="1.05" opacity="0.86"/>' : '') +
        (accB ? '<path d="' + accB + '" fill="none" stroke="' + c.acc + '" stroke-width="1.05" opacity="0.82"/>' : '') +
        actLead;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var spineD = '', barbInk = '', barbAcc = '';
      var maxI = 0;
      for (var m = 1; m < n; m++) if (v[m] > v[maxI]) maxI = m;
      for (var i = 0; i < n; i++) {
        var bx = (i + 0.5) * step;
        var len = Math.max(2, v[i] * (h - 3));
        var dir = i % 2 === 0 ? 1 : -1;
        var bend = dir * Math.min(step * 0.35, 4);
        var tx = cl(bx + bend, 1.5, w - 1.5), ty = h - 1 - len;
        if (v[i] > 0.04) {
          spineD += 'M' + f(bx) + ' ' + f(h - 1) + 'Q' + f(bx - bend * 0.3) + ' ' + f(h - 1 - len * 0.5) + ' ' + f(tx) + ' ' + f(ty);
          var segs = cl(Math.floor(len / 5), 2, 6);
          for (var k = 1; k <= segs; k++) {
            var t = k / (segs + 1);
            var px0 = bx + (tx - bx) * t, py0 = h - 1 - len * t;
            var bl = Math.min(step * 0.42, 5.5) * Math.sin(t * PI);
            var bd = 'M' + f(px0) + ' ' + f(py0) + 'L' + f(cl(px0 - bl, 0.5, w - 0.5)) + ' ' + f(cl(py0 - bl * 0.65, 0.5, h - 0.5)) +
              'M' + f(px0) + ' ' + f(py0) + 'L' + f(cl(px0 + bl, 0.5, w - 0.5)) + ' ' + f(cl(py0 - bl * 0.65, 0.5, h - 0.5));
            if (k === segs) barbAcc += bd; else barbInk += bd;
          }
        }
      }
      var mx = cl((maxI + 0.5) * step, 9, w - 9), my = cl(h - 1 - v[maxI] * (h - 3), 8, h - 8);
      return '<circle cx="' + f(mx) + '" cy="' + f(my) + '" r="7.5" fill="none" stroke="' + c.acc + '" stroke-width="0.7" opacity="0.35"/>' +
        '<circle cx="' + f(mx) + '" cy="' + f(my) + '" r="4.5" fill="none" stroke="' + c.acc + '" stroke-width="0.8" opacity="0.5"/>' +
        '<path d="' + barbInk + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.75"/>' +
        '<path d="' + barbAcc + '" fill="none" stroke="' + c.acc + '" stroke-width="0.95" opacity="0.85"/>' +
        '<path d="' + spineD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), barbs = '', rings = '';
      for (var j = 1; j < n; j++) {
        d += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        var x = pts[j][0], y = pts[j][1];
        barbs += 'M' + f(x) + ' ' + f(y) + 'L' + f(cl(x - 5, 1, w - 1)) + ' ' + f(cl(y - 5, 1, h - 1)) +
          'M' + f(x) + ' ' + f(y) + 'L' + f(cl(x - 5, 1, w - 1)) + ' ' + f(cl(y + 4.5, 1, h - 1));
        if (j % Math.max(2, Math.floor(n / 4)) === 0 && j < n - 1) {
          rings += dotD(x, y, 4) + dotD(x, y, 2);
        }
      }
      var lp = pts[n - 1];
      return '<path d="' + barbs + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>' +
        '<path d="' + rings + '" fill="none" stroke="' + c.acc + '" stroke-width="0.75" opacity="0.55"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<circle cx="' + f(lp[0]) + '" cy="' + f(lp[1]) + '" r="4.8" fill="none" stroke="' + c.acc + '" stroke-width="0.85"/>' +
        '<circle cx="' + f(lp[0]) + '" cy="' + f(lp[1]) + '" r="2.7" fill="none" stroke="' + c.acc + '" stroke-width="0.85"/>' +
        '<circle cx="' + f(lp[0]) + '" cy="' + f(lp[1]) + '" r="1.2" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5;
      if (!on) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.36) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.45"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.2) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.38"/>' +
          '<path d="M' + f(s * 0.22) + ' ' + f(s * 0.78) + 'Q' + f(s * 0.44) + ' ' + f(s * 0.44) + ' ' + f(s * 0.78) + ' ' + f(s * 0.2) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.5"/>';
      }
      var barbs = '';
      for (var i = 1; i <= 5; i++) {
        var t = i / 6;
        var sx = s * (0.2 + 0.62 * t), sy = s * (0.82 - 0.64 * t) - Math.sin(t * PI) * s * 0.06;
        var bl = s * 0.19 * Math.sin(t * PI);
        barbs += 'M' + f(sx) + ' ' + f(sy) + 'L' + f(sx - bl * 1.1) + ' ' + f(sy - bl * 0.35) +
          'M' + f(sx) + ' ' + f(sy) + 'L' + f(sx + bl * 0.35) + ' ' + f(sy + bl * 1.05);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.42) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.85" opacity="0.65"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.26) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9"/>' +
        '<path d="' + barbs + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.44) + ' ' + f(s * 0.42) + ' ' + f(s * 0.84) + ' ' + f(s * 0.14) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5" stroke-linecap="round"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.3) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.38"/>';
      }
      if (!on && today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.42) + '" fill="none" stroke="' + c.acc + '" stroke-width="1"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.26) + '" fill="none" stroke="' + c.acc + '" stroke-width="1"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.1) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      var barbs = '';
      for (var i = 1; i <= 4; i++) {
        var t = i / 5;
        var sx = s * (0.2 + 0.6 * t), sy = s * (0.8 - 0.6 * t);
        var bl = s * 0.18 * Math.sin(t * PI);
        barbs += 'M' + f(sx) + ' ' + f(sy) + 'L' + f(sx - bl) + ' ' + f(sy - bl * 0.3) +
          'M' + f(sx) + ' ' + f(sy) + 'L' + f(sx + bl * 0.3) + ' ' + f(sy + bl);
      }
      if (on && !today) {
        return '<path d="' + barbs + '" fill="none" stroke="' + c.acc + '" stroke-width="1.25" stroke-linecap="round"/>' +
          '<path d="M' + f(s * 0.18) + ' ' + f(s * 0.84) + 'Q' + f(s * 0.46) + ' ' + f(s * 0.44) + ' ' + f(s * 0.82) + ' ' + f(s * 0.16) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5" stroke-linecap="round"/>';
      }
      // on && today: crow feather centered over triple luminous concentric rings
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.44) + '" fill="none" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.3) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.8"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.16) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.85" opacity="0.7"/>' +
        '<path d="' + barbs + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3" stroke-linecap="round"/>' +
        '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.44) + ' ' + f(s * 0.44) + ' ' + f(s * 0.84) + ' ' + f(s * 0.14) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.6" stroke-linecap="round"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5;
      var barbs = '';
      for (var i = 1; i <= 10; i++) {
        var t = i / 11;
        var sx = s * (0.18 + 0.66 * t), sy = s * (0.82 - 0.66 * t) - Math.sin(t * PI) * s * 0.08;
        var notch = (i === 4 || i === 8) ? 0.48 : 1;
        var bl = s * 0.16 * Math.sin(t * PI) * notch;
        barbs += 'M' + f(sx) + ' ' + f(sy) + 'L' + f(sx - bl * 1.15) + ' ' + f(sy - bl * 0.3) +
          'M' + f(sx) + ' ' + f(sy) + 'L' + f(sx + bl * 0.3) + ' ' + f(sy + bl * 1.1);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.44) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.85" opacity="0.45"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.34) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.8" opacity="0.55"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.24) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.85" opacity="0.72"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.14) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' +
        '<path d="' + barbs + '" fill="none" stroke="' + c.ink + '" stroke-width="1.15" opacity="0.9"/>' +
        '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.44) + ' ' + f(s * 0.38) + ' ' + f(s * 0.86) + ' ' + f(s * 0.14) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6" stroke-linecap="round"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, barbs = '';
      var span = Math.min(w * 0.38, 90);
      for (var i = 1; i <= 7; i++) {
        var dx = (i / 8) * span;
        var bl = 3.2 * Math.sin((i / 8) * PI);
        barbs += 'M' + f(m - dx) + ' 5L' + f(m - dx - 3) + ' ' + f(5 - bl) +
          'M' + f(m - dx) + ' 5L' + f(m - dx - 3) + ' ' + f(5 + bl) +
          'M' + f(m + dx) + ' 5L' + f(m + dx + 3) + ' ' + f(5 - bl) +
          'M' + f(m + dx) + ' 5L' + f(m + dx + 3) + ' ' + f(5 + bl);
      }
      return '<line x1="0" y1="5" x2="' + f(w) + '" y2="5" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.38"/>' +
        '<path d="' + barbs + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.75"/>' +
        '<circle cx="' + f(m) + '" cy="5" r="4.2" fill="none" stroke="' + c.acc + '" stroke-width="0.85"/>' +
        '<circle cx="' + f(m) + '" cy="5" r="2.3" fill="none" stroke="' + c.acc + '" stroke-width="0.85"/>' +
        '<circle cx="' + f(m) + '" cy="5" r="0.9" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 59 - Lưới neon: lưới phối cảnh neon chạy về đường chân trời sáng, các vạch hội tụ
  // =========================================================================
  KIT['59'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var yH = h * 0.5, pad = 0.8;
      var xFill = pad + (w - pad * 2) * p;
      var dimG = '', accG = '';
      // Horizon converging rays from top/bottom perspective plane toward horizon midpoint
      var rays = cl(Math.floor(w / 22), 7, 22);
      var vpX = w * 0.5;
      for (var i = 0; i <= rays; i++) {
        var bx = pad + (i / rays) * (w - pad * 2);
        var hx = vpX + (bx - vpX) * 0.42;
        var rd = 'M' + f(bx) + ' ' + f(pad) + 'L' + f(hx) + ' ' + f(yH) + 'L' + f(bx) + ' ' + f(h - pad);
        if (bx <= xFill && p > 0.005) accG += rd; else dimG += rd;
      }
      // Progressively compressed perspective horizontals above & below horizon
      var fracs = [0.16, 0.42];
      for (var k = 0; k < fracs.length; k++) {
        var dy = (h * 0.5 - pad) * fracs[k];
        dimG += 'M' + f(pad) + ' ' + f(yH - dy) + 'H' + f(w - pad) +
          'M' + f(pad) + ' ' + f(yH + dy) + 'H' + f(w - pad);
        if (p > 0.005) {
          accG += 'M' + f(pad) + ' ' + f(yH - dy) + 'H' + f(xFill) +
            'M' + f(pad) + ' ' + f(yH + dy) + 'H' + f(xFill);
        }
      }
      return '<rect x="' + f(pad) + '" y="' + f(pad) + '" width="' + f(w - pad * 2) + '" height="' + f(h - pad * 2) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.3"/>' +
        '<path d="' + dimG + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.34"/>' +
        '<line x1="' + f(pad) + '" y1="' + f(yH) + '" x2="' + f(w - pad) + '" y2="' + f(yH) + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>' +
        (p > 0.005 ? '<path d="' + accG + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.72"/>' +
          '<line x1="' + f(pad) + '" y1="' + f(yH) + '" x2="' + f(xFill) + '" y2="' + f(yH) + '" stroke="' + c.acc + '" stroke-width="' + f(cl(h * 0.22, 2.2, 4.8)) + '" opacity="0.4"/>' +
          '<line x1="' + f(pad) + '" y1="' + f(yH) + '" x2="' + f(xFill) + '" y2="' + f(yH) + '" stroke="' + c.ink + '" stroke-width="' + f(cl(h * 0.09, 1, 2)) + '"/>' +
          '<line x1="' + f(xFill) + '" y1="' + f(pad) + '" x2="' + f(xFill) + '" y2="' + f(h - pad) + '" stroke="' + c.ink + '" stroke-width="1.3"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Quadratically compressed concentric perspective rings in 0.66r..0.97r
      var r0 = r * 0.66, r1 = r * 0.72, r2 = r * 0.82, r3 = r * 0.96;
      var dimR = '', accR = '';
      var n = 24, actN = Math.round(n * p);
      for (var i = 0; i < n; i++) {
        var a = TOP + (i / n) * TAU;
        var rd = 'M' + f(px(r0, a)) + ' ' + f(py(r0, a)) + 'L' + f(px(r3, a)) + ' ' + f(py(r3, a));
        if (i < actN && p > 0.005) accR += rd; else dimR += rd;
      }
      var actArcs = '';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        actArcs = '<path d="' + arcD(r0, TOP, a2) + arcD(r1, TOP, a2) + arcD(r3, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.95" opacity="0.72"/>' +
          '<path d="' + arcD(r2, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(r * 0.065) + '" opacity="0.34"/>' +
          '<path d="' + arcD(r2, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.02)) + '"/>' +
          '<line x1="' + f(px(r0, a2)) + '" y1="' + f(py(r0, a2)) + '" x2="' + f(px(r3, a2)) + '" y2="' + f(py(r3, a2)) + '" stroke="' + c.ink + '" stroke-width="1.5"/>';
      }
      return '<circle cx="0" cy="0" r="' + f(r0) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.3"/>' +
        '<circle cx="0" cy="0" r="' + f(r1) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.25"/>' +
        '<circle cx="0" cy="0" r="' + f(r2) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.32"/>' +
        '<circle cx="0" cy="0" r="' + f(r3) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.3"/>' +
        '<path d="' + dimR + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.3"/>' +
        (accR ? '<path d="' + accR + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.75"/>' : '') +
        actArcs;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimGrid = '', accEdge = '', inkTop = '';
      var vpX = w * 0.5, vpY = h * 0.2;
      // Converging perspective floor lines in background
      for (var g = 0; g <= 8; g++) {
        var gx = (g / 8) * w;
        dimGrid += 'M' + f(vpX + (gx - vpX) * 0.25) + ' ' + f(vpY) + 'L' + f(gx) + ' ' + f(h);
      }
      for (var i = 0; i < n; i++) {
        var x0 = i * step + 1, bw = Math.max(1.5, step - 2), xm = x0 + bw * 0.5;
        var colH = Math.max(2, v[i] * (h - 3));
        var yTop = h - colH;
        if (v[i] > 0.04) {
          // Perspective grid slice tower
          accEdge += 'M' + f(x0) + ' ' + f(h) + 'V' + f(yTop) + 'H' + f(x0 + bw) + 'V' + f(h);
          // Internal compressed horizontal perspective rungs
          var rungs = cl(Math.floor(colH / 7), 1, 5);
          for (var r = 1; r < rungs; r++) {
            var ry = yTop + colH * Math.pow(r / rungs, 1.45);
            dimGrid += 'M' + f(x0) + ' ' + f(ry) + 'H' + f(x0 + bw);
          }
          inkTop += 'M' + f(x0) + ' ' + f(yTop) + 'H' + f(x0 + bw);
        }
      }
      return '<path d="' + dimGrid + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.34"/>' +
        '<line x1="0" y1="' + f(h - 0.8) + '" x2="' + f(w) + '" y2="' + f(h - 0.8) + '" stroke="' + c.acc + '" stroke-width="1.4" opacity="0.75"/>' +
        '<path d="' + accEdge + '" fill="none" stroke="' + c.acc + '" stroke-width="1" opacity="0.82"/>' +
        '<path d="' + inkTop + '" fill="none" stroke="' + c.ink + '" stroke-width="2"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      // Receding perspective backdrop grid
      var bg = '', vpX = w * 0.5;
      for (var g = 0; g <= 8; g++) {
        var bx = (g / 8) * w;
        bg += 'M' + f(vpX + (bx - vpX) * 0.3) + ' ' + f(h * 0.32) + 'L' + f(bx) + ' ' + f(h - 1);
      }
      var hFracs = [0.32, 0.44, 0.62, 0.84];
      for (var k = 0; k < hFracs.length; k++) {
        bg += 'M0 ' + f(h * hFracs[k]) + 'H' + f(w);
      }
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), drops = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var j = 1; j < n; j++) {
        d += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        if (j % stride === 0) drops += 'M' + f(pts[j][0]) + ' ' + f(pts[j][1]) + 'V' + f(h - 1);
      }
      return '<path d="' + bg + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.32"/>' +
        '<path d="' + drops + '" fill="none" stroke="' + c.acc + '" stroke-width="0.8" opacity="0.45"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="3.4" opacity="0.35"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.35"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5;
      if (!on) {
        return '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.82) + 'L' + f(s * 0.34) + ' ' + f(s * 0.44) + 'H' + f(s * 0.66) + 'L' + f(s * 0.86) + ' ' + f(s * 0.82) + 'ZM' + f(m) + ' ' + f(s * 0.44) + 'V' + f(s * 0.82) + 'M' + f(s * 0.24) + ' ' + f(s * 0.62) + 'H' + f(s * 0.76) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.5"/>';
      }
      var g = 'M' + f(s * 0.12) + ' ' + f(s * 0.12) + 'L' + f(s * 0.34) + ' ' + f(m) + 'L' + f(s * 0.12) + ' ' + f(s * 0.88) +
        'M' + f(s * 0.88) + ' ' + f(s * 0.12) + 'L' + f(s * 0.66) + ' ' + f(m) + 'L' + f(s * 0.88) + ' ' + f(s * 0.88) +
        'M' + f(m) + ' ' + f(s * 0.12) + 'V' + f(s * 0.88) +
        'M' + f(s * 0.18) + ' ' + f(s * 0.24) + 'H' + f(s * 0.82) +
        'M' + f(s * 0.18) + ' ' + f(s * 0.76) + 'H' + f(s * 0.82);
      return '<path d="' + g + '" fill="none" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<line x1="' + f(s * 0.08) + '" y1="' + f(m) + '" x2="' + f(s * 0.92) + '" y2="' + f(m) + '" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.4"/>' +
        '<line x1="' + f(s * 0.08) + '" y1="' + f(m) + '" x2="' + f(s * 0.92) + '" y2="' + f(m) + '" stroke="' + c.ink + '" stroke-width="1.4"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<path d="M' + f(s * 0.2) + ' ' + f(s * 0.8) + 'L' + f(m) + ' ' + f(s * 0.45) + 'L' + f(s * 0.8) + ' ' + f(s * 0.8) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.84) + 'L' + f(s * 0.34) + ' ' + f(s * 0.42) + 'H' + f(s * 0.66) + 'L' + f(s * 0.86) + ' ' + f(s * 0.84) + 'Z" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
          '<line x1="' + f(s * 0.1) + '" y1="' + f(s * 0.42) + '" x2="' + f(s * 0.9) + '" y2="' + f(s * 0.42) + '" stroke="' + c.ink + '" stroke-width="1.3"/>';
      }
      if (on && !today) {
        var fl = 'M' + f(s * 0.1) + ' ' + f(s * 0.86) + 'L' + f(s * 0.34) + ' ' + f(s * 0.46) +
          'M' + f(m) + ' ' + f(s * 0.86) + 'V' + f(s * 0.46) +
          'M' + f(s * 0.9) + ' ' + f(s * 0.86) + 'L' + f(s * 0.66) + ' ' + f(s * 0.46) +
          'M' + f(s * 0.18) + ' ' + f(s * 0.7) + 'H' + f(s * 0.82) +
          'M' + f(s * 0.1) + ' ' + f(s * 0.86) + 'H' + f(s * 0.9);
        return '<path d="' + fl + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15"/>' +
          '<line x1="' + f(s * 0.08) + '" y1="' + f(s * 0.46) + '" x2="' + f(s * 0.92) + '" y2="' + f(s * 0.46) + '" stroke="' + c.ink + '" stroke-width="1.6"/>';
      }
      // on && today: dual floor + ceiling perspective neon grid + glowing horizon bar
      var dual = 'M' + f(s * 0.1) + ' ' + f(s * 0.12) + 'L' + f(s * 0.36) + ' ' + f(m) + 'L' + f(s * 0.1) + ' ' + f(s * 0.88) +
        'M' + f(s * 0.9) + ' ' + f(s * 0.12) + 'L' + f(s * 0.64) + ' ' + f(m) + 'L' + f(s * 0.9) + ' ' + f(s * 0.88) +
        'M' + f(m) + ' ' + f(s * 0.12) + 'V' + f(s * 0.88) +
        'M' + f(s * 0.14) + ' ' + f(s * 0.24) + 'H' + f(s * 0.86) +
        'M' + f(s * 0.14) + ' ' + f(s * 0.76) + 'H' + f(s * 0.86);
      return '<path d="' + dual + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15"/>' +
        '<line x1="' + f(s * 0.06) + '" y1="' + f(m) + '" x2="' + f(s * 0.94) + '" y2="' + f(m) + '" stroke="' + c.acc + '" stroke-width="3.6" opacity="0.45"/>' +
        '<line x1="' + f(s * 0.06) + '" y1="' + f(m) + '" x2="' + f(s * 0.94) + '" y2="' + f(m) + '" stroke="' + c.ink + '" stroke-width="1.6"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var grid = '';
      // Perspective rays clipped to circular rim
      var angs = [0.28, 0.62, 1.0, 1.57, 2.14, 2.52, 2.86];
      for (var i = 0; i < angs.length; i++) {
        var a = angs[i];
        grid += 'M' + f(m) + ' ' + f(m) + 'L' + f(m + px(r, a)) + ' ' + f(m + py(r, a)) +
          'M' + f(m) + ' ' + f(m) + 'L' + f(m + px(r, -a)) + ' ' + f(m + py(r, -a));
      }
      // Quadratically compressed horizontal chords inside circle
      var frs = [0.16, 0.36, 0.64];
      for (var k = 0; k < frs.length; k++) {
        var dy = r * frs[k], dx = Math.sqrt(Math.max(0, r * r - dy * dy));
        grid += 'M' + f(m - dx) + ' ' + f(m + dy) + 'H' + f(m + dx) +
          'M' + f(m - dx) + ' ' + f(m - dy) + 'H' + f(m + dx);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.5"/>' +
        '<path d="' + grid + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.72"/>' +
        '<line x1="' + f(m - r) + '" y1="' + f(m) + '" x2="' + f(m + r) + '" y2="' + f(m) + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.06) + '" opacity="0.4"/>' +
        '<line x1="' + f(m - r) + '" y1="' + f(m) + '" x2="' + f(m + r) + '" y2="' + f(m) + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.3, s * 0.025)) + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, rays = '';
      var n = 8;
      for (var i = 0; i <= n; i++) {
        var bx = (i / n) * w;
        var hx = m + (bx - m) * 0.38;
        rays += 'M' + f(bx) + ' 0.8L' + f(hx) + ' 5L' + f(bx) + ' 9.2';
      }
      return '<path d="' + rays + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>' +
        '<line x1="0" y1="5" x2="' + f(w) + '" y2="5" stroke="' + c.acc + '" stroke-width="3" opacity="0.38"/>' +
        '<line x1="0" y1="5" x2="' + f(w) + '" y2="5" stroke="' + c.ink + '" stroke-width="1.15"/>';
    }
  };

  // =========================================================================
  // 60 - Lưỡi cưa: lưỡi cưa xích: thanh dài có hàng răng nhọn xiên đều một phía, mắt xích và đinh tán
  // =========================================================================
  KIT['60'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var tH = cl(h * 0.26, 2, 6.2);
      var barY = tH + 0.5, barH = Math.max(3.5, h - tH * 2 - 1);
      var rad = barH * 0.45;
      var x0 = 1, x1 = w - 1, xFill = x0 + (x1 - x0) * p;
      var pitch = cl(h * 0.65, 7, 16);
      var n = cl(Math.floor((x1 - x0 - rad) / pitch), 6, 36);
      var step = (x1 - x0 - rad) / n;
      var dimTeeth = '', accTeeth = '', dimRiv = '', inkRiv = '', linkD = '';
      for (var i = 0; i < n; i++) {
        var tx = x0 + i * step;
        var active = (tx + step * 0.35) <= xFill && p > 0.005;
        // Forward-raked sharp chainsaw tooth on top + opposing return tooth on bottom
        var td = 'M' + f(tx + step * 0.1) + ' ' + f(barY + 0.5) +
          'L' + f(tx + step * 0.92) + ' ' + f(0.5) +
          'L' + f(tx + step * 0.72) + ' ' + f(barY + 0.5) + 'Z' +
          'M' + f(tx + step * 0.9) + ' ' + f(barY + barH - 0.5) +
          'L' + f(tx + step * 0.08) + ' ' + f(h - 0.5) +
          'L' + f(tx + step * 0.28) + ' ' + f(barY + barH - 0.5) + 'Z';
        var rv = dotD(tx + step * 0.5, barY + barH * 0.5, cl(barH * 0.19, 0.8, 2.2));
        if (active) {
          accTeeth += td;
          inkRiv += rv;
          linkD += rectD(tx + step * 0.12, barY + barH * 0.22, step * 0.76, barH * 0.56);
        } else {
          dimTeeth += td;
          dimRiv += rv;
        }
      }
      return '<path d="' + rrectD(x0, barY, x1 - x0, barH, rad) + '" fill="' + c.dim + '" opacity="0.22" stroke="' + c.dim + '" stroke-width="0.9"/>' +
        '<path d="' + dimTeeth + '" fill="' + c.dim + '" opacity="0.26"/>' +
        '<path d="' + dimRiv + '" fill="' + c.dim + '" opacity="0.4"/>' +
        (p > 0.005 ? '<path d="' + rrectD(x0, barY, Math.max(barH, xFill - x0), barH, rad) + '" fill="' + c.ink + '" opacity="0.86"/>' : '') +
        (linkD ? '<path d="' + linkD + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.7"/>' : '') +
        (accTeeth ? '<path d="' + accTeeth + '" fill="' + c.acc + '"/>' : '') +
        (inkRiv ? '<path d="' + inkRiv + '" fill="' + c.acc + '" stroke="' + c.dim + '" stroke-width="0.5"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.67, rm = r * 0.79, ro = r * 0.97;
      var n = 22, da = TAU / n, activeN = Math.round(n * p);
      var dimT = '', accT = '', dimRiv = '', inkRiv = '', linkD = '';
      for (var i = 0; i < n; i++) {
        var a0 = TOP + i * da, a1 = a0 + da, am = (a0 + a1) * 0.5;
        // Clockwise-raked sharp saw tooth outside rm
        var td = 'M' + f(px(rm, a0 + da * 0.1)) + ' ' + f(py(rm, a0 + da * 0.1)) +
          'L' + f(px(ro, a0 + da * 0.92)) + ' ' + f(py(ro, a0 + da * 0.92)) +
          'L' + f(px(rm, a0 + da * 0.7)) + ' ' + f(py(rm, a0 + da * 0.7)) + 'Z';
        var rv = dotD(px((ri + rm) * 0.5, am), py((ri + rm) * 0.5, am), r * 0.022);
        if (i < activeN && p > 0.005) {
          accT += td;
          inkRiv += rv;
          linkD += 'M' + f(px(ri + r * 0.02, a0 + 0.03)) + ' ' + f(py(ri + r * 0.02, a0 + 0.03)) +
            'L' + f(px(rm - r * 0.02, a0 + 0.03)) + ' ' + f(py(rm - r * 0.02, a0 + 0.03)) +
            'L' + f(px(rm - r * 0.02, a1 - 0.03)) + ' ' + f(py(rm - r * 0.02, a1 - 0.03)) +
            'L' + f(px(ri + r * 0.02, a1 - 0.03)) + ' ' + f(py(ri + r * 0.02, a1 - 0.03)) + 'Z';
        } else {
          dimT += td;
          dimRiv += rv;
        }
      }
      return '<circle cx="0" cy="0" r="' + f((ri + rm) * 0.5) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(rm - ri) + '" opacity="0.2"/>' +
        '<path d="' + dimT + '" fill="' + c.dim + '" opacity="0.26"/>' +
        '<path d="' + dimRiv + '" fill="' + c.dim + '" opacity="0.4"/>' +
        (linkD ? '<path d="' + linkD + '" fill="' + c.ink + '" opacity="0.86" stroke="' + c.dim + '" stroke-width="0.6"/>' : '') +
        (accT ? '<path d="' + accT + '" fill="' + c.acc + '"/>' : '') +
        (inkRiv ? '<path d="' + inkRiv + '" fill="' + c.acc + '"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var barD = '', teethD = '', rivD = '';
      for (var i = 0; i < n; i++) {
        var x0 = i * step + 1, bw = Math.max(2, step * 0.48);
        var colH = Math.max(3, v[i] * (h - 2));
        var yTop = h - colH;
        if (v[i] > 0.04) {
          barD += rrectD(x0, yTop, bw, colH, bw * 0.45);
          // Upward-raked saw teeth along right edge of blade + rivets down center
          var tCnt = cl(Math.floor(colH / 6), 1, 8);
          var th = colH / tCnt;
          var tw = Math.min(step * 0.36, 4.5);
          for (var k = 0; k < tCnt; k++) {
            var ty = yTop + k * th;
            teethD += 'M' + f(x0 + bw) + ' ' + f(ty + th * 0.85) +
              'L' + f(cl(x0 + bw + tw, 1, w - 0.5)) + ' ' + f(Math.max(0.5, ty + th * 0.08)) +
              'L' + f(x0 + bw) + ' ' + f(ty + th * 0.35) + 'Z';
            if (k % 2 === 0) rivD += dotD(x0 + bw * 0.5, ty + th * 0.5, cl(bw * 0.22, 0.7, 1.8));
          }
        }
      }
      return '<path d="' + barD + '" fill="' + c.ink + '" opacity="0.85" stroke="' + c.dim + '" stroke-width="0.6"/>' +
        '<path d="' + teethD + '" fill="' + c.acc + '"/>' +
        '<path d="' + rivD + '" fill="' + c.dim + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 4;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var chain = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), teeth = '', rivs = '';
      for (var j = 1; j < n; j++) {
        var ax = pts[j - 1][0], ay = pts[j - 1][1], bx = pts[j][0], by = pts[j][1];
        chain += 'L' + f(bx) + ' ' + f(by);
        rivs += dotD(bx, by, 1.5);
        // Raked saw tooth leaning forward along segment
        var mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
        teeth += 'M' + f(mx - 2.2) + ' ' + f(my) + 'L' + f(cl(mx + 2.8, 1, w - 1)) + ' ' + f(cl(my - 4.2, 0.8, h - 1)) + 'L' + f(mx + 1.5) + ' ' + f(my) + 'Z';
      }
      return '<path d="' + chain + '" fill="none" stroke="' + c.dim + '" stroke-width="3.6" opacity="0.38" stroke-linejoin="round"/>' +
        '<path d="' + teeth + '" fill="' + c.acc + '"/>' +
        '<path d="' + chain + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="' + rivs + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.5"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="' + rrectD(s * 0.14, s * 0.34, s * 0.72, s * 0.32, s * 0.15) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.15" opacity="0.5"/>' +
          '<circle cx="' + f(s * 0.34) + '" cy="' + f(s * 0.5) + '" r="' + f(s * 0.065) + '" fill="' + c.dim + '" opacity="0.45"/>' +
          '<circle cx="' + f(s * 0.66) + '" cy="' + f(s * 0.5) + '" r="' + f(s * 0.065) + '" fill="' + c.dim + '" opacity="0.45"/>';
      }
      var teeth = '';
      for (var i = 0; i < 4; i++) {
        var tx = s * (0.14 + i * 0.18);
        teeth += 'M' + f(tx) + ' ' + f(s * 0.34) + 'L' + f(tx + s * 0.17) + ' ' + f(s * 0.14) + 'L' + f(tx + s * 0.13) + ' ' + f(s * 0.34) + 'Z' +
          'M' + f(tx + s * 0.16) + ' ' + f(s * 0.66) + 'L' + f(tx) + ' ' + f(s * 0.86) + 'L' + f(tx + s * 0.04) + ' ' + f(s * 0.66) + 'Z';
      }
      return '<path d="' + teeth + '" fill="' + c.acc + '"/>' +
        '<path d="' + rrectD(s * 0.1, s * 0.33, s * 0.8, s * 0.34, s * 0.16) + '" fill="' + c.ink + '" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        '<circle cx="' + f(s * 0.32) + '" cy="' + f(s * 0.5) + '" r="' + f(s * 0.075) + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(s * 0.68) + '" cy="' + f(s * 0.5) + '" r="' + f(s * 0.075) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<path d="' + rrectD(s * 0.18, s * 0.36, s * 0.64, s * 0.28, s * 0.13) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>' +
          '<circle cx="' + f(s * 0.36) + '" cy="' + f(m) + '" r="' + f(s * 0.055) + '" fill="' + c.dim + '" opacity="0.35"/>' +
          '<circle cx="' + f(s * 0.64) + '" cy="' + f(m) + '" r="' + f(s * 0.055) + '" fill="' + c.dim + '" opacity="0.35"/>';
      }
      if (!on && today) {
        var t2 = 'M' + f(s * 0.2) + ' ' + f(s * 0.34) + 'L' + f(s * 0.42) + ' ' + f(s * 0.14) + 'L' + f(s * 0.38) + ' ' + f(s * 0.34) + 'Z' +
          'M' + f(s * 0.52) + ' ' + f(s * 0.34) + 'L' + f(s * 0.74) + ' ' + f(s * 0.14) + 'L' + f(s * 0.7) + ' ' + f(s * 0.34) + 'Z';
        return '<path d="' + t2 + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
          '<path d="' + rrectD(s * 0.12, s * 0.34, s * 0.76, s * 0.34, s * 0.16) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<circle cx="' + f(s * 0.34) + '" cy="' + f(s * 0.51) + '" r="' + f(s * 0.065) + '" fill="' + c.acc + '"/>' +
          '<circle cx="' + f(s * 0.66) + '" cy="' + f(s * 0.51) + '" r="' + f(s * 0.065) + '" fill="' + c.acc + '"/>';
      }
      if (on && !today) {
        var t3 = 'M' + f(s * 0.14) + ' ' + f(s * 0.36) + 'L' + f(s * 0.36) + ' ' + f(s * 0.14) + 'L' + f(s * 0.32) + ' ' + f(s * 0.36) + 'Z' +
          'M' + f(s * 0.42) + ' ' + f(s * 0.36) + 'L' + f(s * 0.64) + ' ' + f(s * 0.14) + 'L' + f(s * 0.6) + ' ' + f(s * 0.36) + 'Z' +
          'M' + f(s * 0.68) + ' ' + f(s * 0.36) + 'L' + f(s * 0.88) + ' ' + f(s * 0.16) + 'L' + f(s * 0.84) + ' ' + f(s * 0.36) + 'Z';
        return '<path d="' + t3 + '" fill="' + c.acc + '"/>' +
          '<path d="' + rrectD(s * 0.1, s * 0.36, s * 0.8, s * 0.34, s * 0.16) + '" fill="' + c.ink + '"/>' +
          '<circle cx="' + f(s * 0.34) + '" cy="' + f(s * 0.53) + '" r="' + f(s * 0.07) + '" fill="' + c.dim + '"/>' +
          '<circle cx="' + f(s * 0.66) + '" cy="' + f(s * 0.53) + '" r="' + f(s * 0.07) + '" fill="' + c.dim + '"/>';
      }
      // on && today: circular toothed sprocket hub with 8 raked teeth + rivets
      var spT = '';
      for (var i = 0; i < 8; i++) {
        var a0 = TOP + i * TAU / 8, a1 = a0 + TAU / 8;
        spT += 'M' + f(m + px(s * 0.27, a0)) + ' ' + f(m + py(s * 0.27, a0)) +
          'L' + f(m + px(s * 0.46, a0 + 0.52)) + ' ' + f(m + py(s * 0.46, a0 + 0.52)) +
          'L' + f(m + px(s * 0.27, a1 - 0.15)) + ' ' + f(m + py(s * 0.27, a1 - 0.15)) + 'Z';
      }
      return '<path d="' + spT + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.28) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.11) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, ri = s * 0.24, rm = s * 0.33, ro = s * 0.46;
      var teeth = '', rivs = '';
      var n = 14, da = TAU / n;
      for (var i = 0; i < n; i++) {
        var a0 = TOP + i * da;
        teeth += 'M' + f(m + px(rm, a0)) + ' ' + f(m + py(rm, a0)) +
          'L' + f(m + px(ro, a0 + da * 0.85)) + ' ' + f(m + py(ro, a0 + da * 0.85)) +
          'L' + f(m + px(rm, a0 + da * 0.62)) + ' ' + f(m + py(rm, a0 + da * 0.62)) + 'Z';
        if (i % 2 === 0) rivs += dotD(m + px((ri + rm) * 0.5, a0 + da * 0.4), m + py((ri + rm) * 0.5, a0 + da * 0.4), s * 0.022);
      }
      var hubR = dotD(m - s * 0.1, m, s * 0.028) + dotD(m + s * 0.1, m, s * 0.028) + dotD(m, m - s * 0.1, s * 0.028) + dotD(m, m + s * 0.1, s * 0.028);
      return '<path d="' + teeth + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(rm) + '" fill="' + c.dim + '" opacity="0.35" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<path d="' + rivs + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(ri) + '" fill="' + c.ink + '"/>' +
        '<path d="' + hubR + '" fill="' + c.dim + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.055) + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, span = Math.min(w * 0.36, 76);
      var teeth = '', rivs = '';
      var n = Math.max(4, Math.floor(span / 8));
      var sw = span / n, x0 = m - span * 0.5;
      for (var i = 0; i < n; i++) {
        var tx = x0 + i * sw;
        teeth += 'M' + f(tx) + ' 5L' + f(tx + sw * 0.9) + ' 1.2L' + f(tx + sw * 0.68) + ' 5Z';
        rivs += dotD(tx + sw * 0.45, 6.8, 1);
      }
      return '<rect x="0" y="5" width="' + f(w) + '" height="3.6" rx="1.8" fill="' + c.dim + '" opacity="0.36"/>' +
        '<rect x="' + f(x0) + '" y="5" width="' + f(span) + '" height="3.6" rx="1.5" fill="' + c.ink + '" opacity="0.88"/>' +
        '<path d="' + teeth + '" fill="' + c.acc + '"/>' +
        '<path d="' + rivs + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 61 - Toa tàu chiều: cửa sổ toa tàu: khung chữ nhật bo góc, tay vịn đứng, đường dây điện chạy ngang võng nhẹ, nhà cao tầng khối hộp
  // =========================================================================
  KIT['61'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 0.9, wh = Math.max(5, h - pad * 2);
      var panes = cl(Math.floor(w / Math.max(36, h * 2.4)), 3, 10);
      var gap = cl(h * 0.22, 2.5, 6);
      var pw = (w - pad * 2 - gap * (panes - 1)) / panes;
      var rx = cl(wh * 0.24, 1.5, 5);
      var xFill = pad + (w - pad * 2) * p;
      var dimFr = '', inkFr = '', dimBld = '', accBld = '', poles = '', wireD = '';
      for (var i = 0; i < panes; i++) {
        var px0 = pad + i * (pw + gap), px1 = px0 + pw;
        var active = (px0 + pw * 0.25) <= xFill && p > 0.005;
        var fr = rrectD(px0, pad, pw, wh, rx);
        if (active) inkFr += fr; else dimFr += fr;
        // Blocky skyline towers inside window
        var bCnt = 3, bw = (pw - 4) / bCnt;
        for (var b = 0; b < bCnt; b++) {
          var bh = wh * (0.28 + 0.45 * rnd(i * 5 + b, 61));
          var bx = px0 + 2 + b * bw;
          var bd = rectD(bx + 0.5, pad + wh - bh, Math.max(1.5, bw - 1), bh);
          if (bx <= xFill && p > 0.005) accBld += bd; else dimBld += bd;
        }
        // Gently sagging catenary power wire across window
        var wy = pad + wh * 0.34;
        wireD += 'M' + f(px0 + 1) + ' ' + f(wy) + 'Q' + f(px0 + pw * 0.5) + ' ' + f(wy + wh * 0.22) + ' ' + f(px1 - 1) + ' ' + f(wy);
        // Vertical stainless grab pole between windows
        if (i < panes - 1) {
          var gx = px1 + gap * 0.5;
          poles += 'M' + f(gx) + ' ' + f(pad * 0.5) + 'V' + f(h - pad * 0.5);
        }
      }
      return '<path d="' + dimBld + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + dimFr + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        (accBld ? '<path d="' + accBld + '" fill="' + c.acc + '" opacity="0.82"/>' : '') +
        '<path d="' + wireD + '" fill="none" stroke="' + c.ink + '" stroke-width="0.75" opacity="0.65"/>' +
        (inkFr ? '<path d="' + inkFr + '" fill="none" stroke="' + c.ink + '" stroke-width="1.25"/>' : '') +
        '<path d="' + poles + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(cl(gap * 0.34, 1, 2)) + '" opacity="0.85"/>';
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, ro = r * 0.96, rm = (ri + ro) * 0.5;
      var panes = 8, da = TAU / panes, activeN = Math.round(panes * p);
      var dimFr = '', inkFr = '', dimBld = '', accBld = '', poles = '', wireD = '';
      for (var i = 0; i < panes; i++) {
        var a0 = TOP + i * da + 0.05, a1 = TOP + (i + 1) * da - 0.05, am = (a0 + a1) * 0.5;
        var isOn = i < activeN && p > 0.005;
        // Curved train window frame
        var fr = 'M' + f(px(ri + 2, a0)) + ' ' + f(py(ri + 2, a0)) +
          'L' + f(px(ro - 2, a0)) + ' ' + f(py(ro - 2, a0)) +
          'A' + f(ro - 2) + ' ' + f(ro - 2) + ' 0 0 1 ' + f(px(ro - 2, a1)) + ' ' + f(py(ro - 2, a1)) +
          'L' + f(px(ri + 2, a1)) + ' ' + f(py(ri + 2, a1)) +
          'A' + f(ri + 2) + ' ' + f(ri + 2) + ' 0 0 0 ' + f(px(ri + 2, a0)) + ' ' + f(py(ri + 2, a0)) + 'Z';
        if (isOn) inkFr += fr; else dimFr += fr;
        // Blocky buildings rising from inner sill
        for (var b = 0; b < 3; b++) {
          var ba0 = a0 + (b + 0.12) * (a1 - a0) / 3, ba1 = a0 + (b + 0.88) * (a1 - a0) / 3;
          var bh = ri + 2 + (ro - ri - 5) * (0.28 + 0.52 * rnd(i * 7 + b, 61));
          var bd = 'M' + f(px(ri + 2, ba0)) + ' ' + f(py(ri + 2, ba0)) +
            'L' + f(px(bh, ba0)) + ' ' + f(py(bh, ba0)) +
            'L' + f(px(bh, ba1)) + ' ' + f(py(bh, ba1)) +
            'L' + f(px(ri + 2, ba1)) + ' ' + f(py(ri + 2, ba1)) + 'Z';
          if (isOn) accBld += bd; else dimBld += bd;
        }
        // Sagging overhead wire across window
        wireD += 'M' + f(px(rm + r * 0.05, a0)) + ' ' + f(py(rm + r * 0.05, a0)) +
          'Q' + f(px(rm - r * 0.04, am)) + ' ' + f(py(rm - r * 0.04, am)) + ' ' +
          f(px(rm + r * 0.05, a1)) + ' ' + f(py(rm + r * 0.05, a1));
        // Vertical stanchion pole between panes
        var pa = TOP + i * da;
        poles += 'M' + f(px(ri, pa)) + ' ' + f(py(ri, pa)) + 'L' + f(px(ro, pa)) + ' ' + f(py(ro, pa));
      }
      return '<path d="' + dimBld + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + dimFr + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        (accBld ? '<path d="' + accBld + '" fill="' + c.acc + '" opacity="0.82"/>' : '') +
        '<path d="' + wireD + '" fill="none" stroke="' + c.ink + '" stroke-width="0.8" opacity="0.65"/>' +
        (inkFr ? '<path d="' + inkFr + '" fill="none" stroke="' + c.ink + '" stroke-width="1.35"/>' : '') +
        '<path d="' + poles + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.4, r * 0.024)) + '" opacity="0.88"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var bldD = '', litWin = '', topAcc = '';
      for (var i = 0; i < n; i++) {
        var x0 = i * step + 0.8, bw = Math.max(2, step - 1.6);
        var colH = Math.max(3, v[i] * (h - 4));
        var yTop = h - colH;
        if (v[i] > 0.04) {
          bldD += rectD(x0, yTop, bw, colH);
          topAcc += 'M' + f(x0) + ' ' + f(yTop) + 'H' + f(x0 + bw);
          // Tiny lit building window slits
          if (bw >= 4 && colH >= 10) {
            var rows = cl(Math.floor(colH / 8), 1, 4);
            for (var r = 0; r < rows; r++) {
              litWin += rectD(x0 + bw * 0.25, yTop + 3 + r * 7, bw * 0.5, 2.2);
            }
          }
        }
      }
      // Gently sagging catenary power wire + 2 vertical commuter grab poles
      var wy = h * 0.26;
      var wire = 'M0 ' + f(wy) + 'Q' + f(w * 0.25) + ' ' + f(wy + h * 0.14) + ' ' + f(w * 0.5) + ' ' + f(wy) +
        'Q' + f(w * 0.75) + ' ' + f(wy + h * 0.14) + ' ' + f(w) + ' ' + f(wy);
      return '<path d="' + bldD + '" fill="' + c.dim + '" opacity="0.65"/>' +
        '<path d="' + litWin + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<path d="' + topAcc + '" fill="none" stroke="' + c.acc + '" stroke-width="1.5"/>' +
        '<path d="' + wire + '" fill="none" stroke="' + c.ink + '" stroke-width="0.95" opacity="0.8"/>' +
        '<line x1="' + f(w * 0.28) + '" y1="0" x2="' + f(w * 0.28) + '" y2="' + f(h) + '" stroke="' + c.ink + '" stroke-width="1.8" opacity="0.85"/>' +
        '<line x1="' + f(w * 0.72) + '" y1="0" x2="' + f(w * 0.72) + '" y2="' + f(h) + '" stroke="' + c.ink + '" stroke-width="1.8" opacity="0.85"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      // Stepped blocky building silhouette + sagging catenary wire along vertices
      var blds = '', wire = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), poles = '';
      var stride = Math.max(1, Math.floor(n / 6));
      for (var j = 1; j < n; j++) {
        var x0 = pts[j - 1][0], y0 = pts[j - 1][1], x1 = pts[j][0], y1 = pts[j][1];
        var my = cl((y0 + y1) * 0.5 + Math.min(5, h * 0.08), pad, h - pad);
        wire += 'Q' + f((x0 + x1) * 0.5) + ' ' + f(my) + ' ' + f(x1) + ' ' + f(y1);
        blds += rectD(x0, Math.min(h - 2, Math.max(y0, y1) + 4), Math.max(1, x1 - x0 - 1.2), Math.max(1, h - 1 - Math.max(y0, y1) - 4));
        if (j % stride === 0) poles += 'M' + f(x1) + ' ' + f(pad) + 'V' + f(h - 1);
      }
      return '<path d="' + blds + '" fill="' + c.dim + '" opacity="0.28"/>' +
        '<path d="' + poles + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1" opacity="0.42"/>' +
        '<path d="' + wire + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
        '<path d="' + rrectD(1, 1, w - 2, h - 2, 5) + '" fill="none" stroke="' + c.ink + '" stroke-width="1" opacity="0.45"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="' + rrectD(s * 0.12, s * 0.16, s * 0.76, s * 0.68, s * 0.14) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.15" opacity="0.5"/>' +
          '<line x1="' + f(s * 0.5) + '" y1="' + f(s * 0.08) + '" x2="' + f(s * 0.5) + '" y2="' + f(s * 0.92) + '" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.45"/>';
      }
      var blds = rectD(s * 0.2, s * 0.52, s * 0.16, s * 0.3) + rectD(s * 0.39, s * 0.4, s * 0.18, s * 0.42) + rectD(s * 0.6, s * 0.56, s * 0.18, s * 0.26);
      return '<path d="' + blds + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.34) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.48) + ' ' + f(s * 0.86) + ' ' + f(s * 0.34) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>' +
        '<path d="' + rrectD(s * 0.12, s * 0.16, s * 0.76, s * 0.68, s * 0.14) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<line x1="' + f(s * 0.5) + '" y1="' + f(s * 0.08) + '" x2="' + f(s * 0.5) + '" y2="' + f(s * 0.92) + '" stroke="' + c.ink + '" stroke-width="1.6"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="' + rrectD(s * 0.16, s * 0.2, s * 0.68, s * 0.6, s * 0.14) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>';
      }
      if (!on && today) {
        return '<path d="' + rrectD(s * 0.12, s * 0.16, s * 0.76, s * 0.68, s * 0.14) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.42) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.58) + ' ' + f(s * 0.86) + ' ' + f(s * 0.42) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>' +
          '<line x1="' + f(s * 0.5) + '" y1="' + f(s * 0.08) + '" x2="' + f(s * 0.5) + '" y2="' + f(s * 0.92) + '" stroke="' + c.ink + '" stroke-width="1.3"/>';
      }
      var blds = rectD(s * 0.18, s * 0.54, s * 0.18, s * 0.28) + rectD(s * 0.39, s * 0.4, s * 0.2, s * 0.42) + rectD(s * 0.62, s * 0.5, s * 0.18, s * 0.32);
      if (on && !today) {
        return '<path d="' + blds + '" fill="' + c.acc + '"/>' +
          '<path d="' + rrectD(s * 0.12, s * 0.16, s * 0.76, s * 0.68, s * 0.14) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<line x1="' + f(s * 0.5) + '" y1="' + f(s * 0.16) + '" x2="' + f(s * 0.5) + '" y2="' + f(s * 0.84) + '" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      // on && today: bright lit train window + double handrails + sunset skyscrapers + sagging wire
      return '<path d="' + rrectD(s * 0.1, s * 0.14, s * 0.8, s * 0.72, s * 0.16) + '" fill="' + c.dim + '" opacity="0.28"/>' +
        '<path d="' + blds + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.32) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.46) + ' ' + f(s * 0.88) + ' ' + f(s * 0.32) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<path d="' + rrectD(s * 0.1, s * 0.14, s * 0.8, s * 0.72, s * 0.16) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<line x1="' + f(s * 0.35) + '" y1="' + f(s * 0.06) + '" x2="' + f(s * 0.35) + '" y2="' + f(s * 0.94) + '" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<line x1="' + f(s * 0.65) + '" y1="' + f(s * 0.06) + '" x2="' + f(s * 0.65) + '" y2="' + f(s * 0.94) + '" stroke="' + c.ink + '" stroke-width="1.5"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var blds = rectD(s * 0.22, s * 0.54, s * 0.11, s * 0.22) + rectD(s * 0.35, s * 0.42, s * 0.13, s * 0.34) +
        rectD(s * 0.5, s * 0.48, s * 0.12, s * 0.28) + rectD(s * 0.64, s * 0.56, s * 0.12, s * 0.2);
      var wires = 'M' + f(s * 0.18) + ' ' + f(s * 0.34) + 'Q' + f(m) + ' ' + f(s * 0.45) + ' ' + f(s * 0.82) + ' ' + f(s * 0.34) +
        'M' + f(s * 0.18) + ' ' + f(s * 0.42) + 'Q' + f(m) + ' ' + f(s * 0.52) + ' ' + f(s * 0.82) + ' ' + f(s * 0.42);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>' +
        '<path d="' + rrectD(s * 0.17, s * 0.22, s * 0.66, s * 0.54, s * 0.12) + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + blds + '" fill="' + c.acc + '" opacity="0.88"/>' +
        '<path d="' + wires + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.78"/>' +
        '<path d="' + rrectD(s * 0.17, s * 0.22, s * 0.66, s * 0.54, s * 0.12) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<line x1="' + f(s * 0.36) + '" y1="' + f(s * 0.1) + '" x2="' + f(s * 0.36) + '" y2="' + f(s * 0.9) + '" stroke="' + c.ink + '" stroke-width="1.6"/>' +
        '<line x1="' + f(s * 0.64) + '" y1="' + f(s * 0.1) + '" x2="' + f(s * 0.64) + '" y2="' + f(s * 0.9) + '" stroke="' + c.ink + '" stroke-width="1.6"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, spans = 4, sw = w / spans;
      var wire = 'M0 2.5', poles = '';
      for (var i = 0; i < spans; i++) {
        var x0 = i * sw, x1 = x0 + sw;
        wire += 'Q' + f((x0 + x1) * 0.5) + ' 7.2 ' + f(x1) + ' 2.5';
        if (i > 0) poles += 'M' + f(x0) + ' 1V9.2';
      }
      var blds = rectD(m - 12, 5.5, 5, 4) + rectD(m - 5, 3.2, 6, 6.3) + rectD(m + 3, 5, 6, 4.5);
      return '<path d="' + blds + '" fill="' + c.acc + '" opacity="0.85"/>' +
        '<path d="' + poles + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.75"/>' +
        '<path d="' + wire + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
    }
  };

  // =========================================================================
  // 62 - Ô kính vòm: cửa sổ vòm khắc gỗ: khung vòm nét đen sần, nan chia ô, các vạch ngang xước ngắn dài
  // =========================================================================
  KIT['62'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 1, bh = Math.max(5, h - pad * 2);
      var bays = cl(Math.floor(w / Math.max(16, h * 1.1)), 5, 22);
      var bw = (w - pad * 2) / bays;
      var xFill = pad + (w - pad * 2) * p;
      var dimArch = '', inkArch = '', muntD = '', scratchAcc = '', scratchDim = '';
      for (var i = 0; i < bays; i++) {
        var x0 = pad + i * bw + 0.8, aw = Math.max(3, bw - 1.6), xm = x0 + aw * 0.5;
        var active = (x0 + aw * 0.3) <= xFill && p > 0.005;
        var aY = pad + Math.min(aw * 0.45, bh * 0.42);
        // Rough-hewn woodblock arched window frame (slight organic notch jitter)
        var j = (rnd(i, 62) - 0.5) * 0.7;
        var ad = 'M' + f(x0) + ' ' + f(h - pad) + 'L' + f(x0 + j) + ' ' + f(aY) +
          'Q' + f(xm) + ' ' + f(pad - 0.2) + ' ' + f(x0 + aw - j) + ' ' + f(aY) +
          'L' + f(x0 + aw) + ' ' + f(h - pad) + 'Z';
        if (active) {
          inkArch += ad;
          // Dividing muntin cross inside arch
          muntD += 'M' + f(xm) + ' ' + f(pad + 1) + 'V' + f(h - pad) +
            'M' + f(x0 + 0.5) + ' ' + f(pad + bh * 0.55) + 'H' + f(x0 + aw - 0.5);
          // Varied short & long horizontal woodcut gouge scratches
          var lines = h >= 14 ? 4 : 2;
          for (var k = 0; k < lines; k++) {
            var sy = pad + bh * (0.24 + 0.62 * (k / Math.max(1, lines - 1)));
            var sLen = aw * (0.35 + 0.5 * rnd(i * 11 + k, 62));
            var sx0 = x0 + (aw - sLen) * rnd(i * 7 + k, 162);
            scratchAcc += 'M' + f(sx0) + ' ' + f(sy) + 'H' + f(sx0 + sLen);
          }
        } else {
          dimArch += ad;
          var sy2 = pad + bh * (0.4 + 0.3 * rnd(i, 262));
          scratchDim += 'M' + f(x0 + aw * 0.2) + ' ' + f(sy2) + 'H' + f(x0 + aw * 0.8);
        }
      }
      return '<path d="' + dimArch + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.4"/>' +
        '<path d="' + scratchDim + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.3"/>' +
        (inkArch ? '<path d="' + inkArch + '" fill="' + c.dim + '" opacity="0.45" stroke="' + c.ink + '" stroke-width="1.6"/>' : '') +
        (scratchAcc ? '<path d="' + scratchAcc + '" fill="none" stroke="' + c.acc + '" stroke-width="0.95" opacity="0.86"/>' : '') +
        (muntD ? '<path d="' + muntD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.15"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, ro = r * 0.96, rArch = r * 0.87;
      var n = 12, da = TAU / n, activeN = Math.round(n * p);
      var dimArch = '', inkArch = '', muntD = '', scrAcc = '', scrDim = '';
      for (var i = 0; i < n; i++) {
        var a0 = TOP + i * da + 0.04, a1 = TOP + (i + 1) * da - 0.04, am = (a0 + a1) * 0.5;
        var isOn = i < activeN && p > 0.005;
        var ad = 'M' + f(px(ri, a0)) + ' ' + f(py(ri, a0)) +
          'L' + f(px(rArch, a0)) + ' ' + f(py(rArch, a0)) +
          'Q' + f(px(ro, am)) + ' ' + f(py(ro, am)) + ' ' + f(px(rArch, a1)) + ' ' + f(py(rArch, a1)) +
          'L' + f(px(ri, a1)) + ' ' + f(py(ri, a1)) + 'Z';
        if (isOn) {
          inkArch += ad;
          muntD += 'M' + f(px(ri, am)) + ' ' + f(py(ri, am)) + 'L' + f(px(ro - r * 0.03, am)) + ' ' + f(py(ro - r * 0.03, am)) +
            'M' + f(px(r * 0.78, a0)) + ' ' + f(py(r * 0.78, a0)) + 'L' + f(px(r * 0.78, a1)) + ' ' + f(py(r * 0.78, a1));
          // Varied short & long woodcut gouge scratches across pane
          for (var k = 0; k < 3; k++) {
            var rr = ri + (rArch - ri) * (0.2 + 0.65 * k / 2);
            var span = (a1 - a0) * (0.4 + 0.45 * rnd(i * 5 + k, 62));
            var sa0 = am - span * 0.5 + (rnd(i + k, 162) - 0.5) * 0.06;
            scrAcc += 'M' + f(px(rr, sa0)) + ' ' + f(py(rr, sa0)) + 'L' + f(px(rr, sa0 + span)) + ' ' + f(py(rr, sa0 + span));
          }
        } else {
          dimArch += ad;
          scrDim += 'M' + f(px(r * 0.78, a0 + 0.06)) + ' ' + f(py(r * 0.78, a0 + 0.06)) + 'L' + f(px(r * 0.78, a1 - 0.06)) + ' ' + f(py(r * 0.78, a1 - 0.06));
        }
      }
      return '<path d="' + dimArch + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.4"/>' +
        '<path d="' + scrDim + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.32"/>' +
        (inkArch ? '<path d="' + inkArch + '" fill="' + c.dim + '" opacity="0.42" stroke="' + c.ink + '" stroke-width="1.8"/>' : '') +
        (scrAcc ? '<path d="' + scrAcc + '" fill="none" stroke="' + c.acc + '" stroke-width="0.95" opacity="0.88"/>' : '') +
        (muntD ? '<path d="' + muntD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var archD = '', muntD = '', scrD = '';
      for (var i = 0; i < n; i++) {
        var x0 = i * step + 1, bw = Math.max(2.2, step - 2), xm = x0 + bw * 0.5;
        var colH = Math.max(3, v[i] * (h - 2));
        var yTop = h - colH;
        if (v[i] > 0.04) {
          var aY = Math.min(h - 1, yTop + Math.min(bw * 0.65, colH * 0.35));
          archD += 'M' + f(x0) + ' ' + f(h) + 'V' + f(aY) + 'Q' + f(xm) + ' ' + f(yTop) + ' ' + f(x0 + bw) + ' ' + f(aY) + 'V' + f(h) + 'Z';
          muntD += 'M' + f(xm) + ' ' + f(yTop + 1) + 'V' + f(h);
          var gCnt = cl(Math.floor(colH / 6), 1, 6);
          for (var k = 0; k < gCnt; k++) {
            var sy = yTop + 3 + k * (colH - 4) / Math.max(1, gCnt);
            var sl = bw * (0.4 + 0.55 * rnd(i * 7 + k, 62));
            scrD += 'M' + f(xm - sl * 0.5) + ' ' + f(sy) + 'H' + f(xm + sl * 0.5);
          }
        }
      }
      return '<path d="' + archD + '" fill="' + c.dim + '" opacity="0.5" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<path d="' + scrD + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.88"/>' +
        '<path d="' + muntD + '" fill="none" stroke="' + c.ink + '" stroke-width="0.95"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var mainD = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]), scrAcc = '', scrDim = '', munts = '';
      var stride = Math.max(1, Math.floor(n / 8));
      for (var j = 1; j < n; j++) {
        var x = pts[j][0], y = pts[j][1];
        mainD += 'L' + f(x) + ' ' + f(y);
        // Short and long horizontal woodcut gouges along curve
        var gl = 6 + 14 * rnd(j, 62);
        scrAcc += 'M' + f(cl(x - gl * 0.5, 1, w - 1)) + ' ' + f(cl(y + 2, 1, h - 1)) + 'H' + f(cl(x + gl * 0.5, 1, w - 1));
        scrDim += 'M' + f(cl(x - gl * 0.8, 1, w - 1)) + ' ' + f(cl(y + 5.5, 1, h - 1)) + 'H' + f(cl(x + gl * 0.6, 1, w - 1));
        if (j % stride === 0) munts += 'M' + f(x) + ' ' + f(y) + 'V' + f(h - 1);
      }
      return '<path d="' + munts + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.45"/>' +
        '<path d="' + scrDim + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.6"/>' +
        '<path d="' + mainD + '" fill="none" stroke="' + c.ink + '" stroke-width="2.4"/>' +
        '<path d="' + scrAcc + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15" opacity="0.9"/>';
    },
    mark: function (on, s, c) {
      var arch = 'M' + f(s * 0.18) + ' ' + f(s * 0.88) + 'V' + f(s * 0.44) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.06) + ' ' + f(s * 0.82) + ' ' + f(s * 0.44) + 'V' + f(s * 0.88) + 'Z';
      if (!on) {
        return '<path d="' + arch + '" fill="none" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.55"/>' +
          '<path d="M' + f(s * 0.5) + ' ' + f(s * 0.24) + 'V' + f(s * 0.88) + 'M' + f(s * 0.18) + ' ' + f(s * 0.56) + 'H' + f(s * 0.82) + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>';
      }
      var scr = 'M' + f(s * 0.26) + ' ' + f(s * 0.36) + 'H' + f(s * 0.68) +
        'M' + f(s * 0.24) + ' ' + f(s * 0.48) + 'H' + f(s * 0.78) +
        'M' + f(s * 0.32) + ' ' + f(s * 0.68) + 'H' + f(s * 0.76) +
        'M' + f(s * 0.22) + ' ' + f(s * 0.78) + 'H' + f(s * 0.62);
      return '<path d="' + arch + '" fill="' + c.dim + '" opacity="0.6" stroke="' + c.ink + '" stroke-width="2"/>' +
        '<path d="' + scr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<path d="M' + f(s * 0.5) + ' ' + f(s * 0.22) + 'V' + f(s * 0.88) + 'M' + f(s * 0.18) + ' ' + f(s * 0.58) + 'H' + f(s * 0.82) + '" stroke="' + c.ink + '" stroke-width="1.5"/>';
    },
    cell: function (on, today, s, c) {
      var arch = 'M' + f(s * 0.18) + ' ' + f(s * 0.88) + 'V' + f(s * 0.44) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.08) + ' ' + f(s * 0.82) + ' ' + f(s * 0.44) + 'V' + f(s * 0.88) + 'Z';
      if (!on && !today) {
        return '<path d="' + arch + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.4"/>';
      }
      if (!on && today) {
        return '<path d="' + arch + '" fill="none" stroke="' + c.ink + '" stroke-width="1.7"/>' +
          '<path d="M' + f(s * 0.24) + ' ' + f(s * 0.48) + 'H' + f(s * 0.76) + 'M' + f(s * 0.32) + ' ' + f(s * 0.68) + 'H' + f(s * 0.7) + '" stroke="' + c.acc + '" stroke-width="1.3"/>';
      }
      if (on && !today) {
        return '<path d="' + arch + '" fill="' + c.dim + '" opacity="0.7" stroke="' + c.ink + '" stroke-width="1.8"/>' +
          '<path d="M' + f(s * 0.24) + ' ' + f(s * 0.44) + 'H' + f(s * 0.74) + 'M' + f(s * 0.28) + ' ' + f(s * 0.72) + 'H' + f(s * 0.66) + '" stroke="' + c.acc + '" stroke-width="1.2"/>' +
          '<path d="M' + f(s * 0.5) + ' ' + f(s * 0.24) + 'V' + f(s * 0.88) + 'M' + f(s * 0.18) + ' ' + f(s * 0.58) + 'H' + f(s * 0.82) + '" stroke="' + c.ink + '" stroke-width="1.4"/>';
      }
      // on && today: bold carved arched window + luminous full woodcut scratches + double muntin grid
      var scr = 'M' + f(s * 0.22) + ' ' + f(s * 0.34) + 'H' + f(s * 0.78) +
        'M' + f(s * 0.2) + ' ' + f(s * 0.46) + 'H' + f(s * 0.8) +
        'M' + f(s * 0.22) + ' ' + f(s * 0.68) + 'H' + f(s * 0.78) +
        'M' + f(s * 0.24) + ' ' + f(s * 0.8) + 'H' + f(s * 0.72) +
        'M' + f(s * 0.06) + ' ' + f(s * 0.52) + 'H' + f(s * 0.14) +
        'M' + f(s * 0.86) + ' ' + f(s * 0.52) + 'H' + f(s * 0.94);
      return '<path d="' + arch + '" fill="' + c.dim + '" stroke="' + c.ink + '" stroke-width="2.2"/>' +
        '<path d="' + scr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.35"/>' +
        '<path d="M' + f(s * 0.5) + ' ' + f(s * 0.2) + 'V' + f(s * 0.88) + 'M' + f(s * 0.18) + ' ' + f(s * 0.56) + 'H' + f(s * 0.82) + '" stroke="' + c.ink + '" stroke-width="1.6"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var arch = 'M' + f(s * 0.28) + ' ' + f(s * 0.84) + 'V' + f(s * 0.4) + 'Q' + f(m) + ' ' + f(s * 0.1) + ' ' + f(s * 0.72) + ' ' + f(s * 0.4) + 'V' + f(s * 0.84) + 'Z';
      var scr = '';
      for (var i = 0; i < 10; i++) {
        var y = s * (0.2 + i * 0.068);
        var x0 = s * (0.14 + 0.16 * rnd(i, 62));
        var len = s * (0.25 + 0.42 * rnd(i, 162));
        scr += 'M' + f(x0) + ' ' + f(y) + 'H' + f(Math.min(s * 0.86, x0 + len));
      }
      var munt = 'M' + f(m) + ' ' + f(s * 0.24) + 'V' + f(s * 0.84) +
        'M' + f(s * 0.28) + ' ' + f(s * 0.46) + 'H' + f(s * 0.72) +
        'M' + f(s * 0.28) + ' ' + f(s * 0.66) + 'H' + f(s * 0.72);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="' + c.dim + '" opacity="0.22" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + scr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.05" opacity="0.82"/>' +
        '<path d="' + arch + '" fill="' + c.dim + '" opacity="0.52" stroke="' + c.ink + '" stroke-width="2.2"/>' +
        '<path d="' + munt + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, scr = '';
      var n = cl(Math.floor(w / 18), 6, 20);
      for (var i = 0; i < n; i++) {
        var x = (i / n) * w + 2;
        var len = (w / n) * (0.45 + 0.5 * rnd(i, 62));
        var y = 2.2 + 5.6 * rnd(i, 162);
        scr += 'M' + f(x) + ' ' + f(y) + 'H' + f(Math.min(w - 1, x + len));
      }
      var arch = 'M' + f(m - 7) + ' 9V4.8Q' + f(m) + ' 0.6 ' + f(m + 7) + ' 4.8V9Z';
      return '<path d="' + scr + '" fill="none" stroke="' + c.acc + '" stroke-width="1" opacity="0.72"/>' +
        '<line x1="0" y1="5" x2="' + f(w) + '" y2="5" stroke="' + c.ink + '" stroke-width="1.4" opacity="0.8"/>' +
        '<path d="' + arch + '" fill="' + c.dim + '" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<line x1="' + f(m) + '" y1="2.8" x2="' + f(m) + '" y2="9" stroke="' + c.acc + '" stroke-width="0.9"/>';
    }
  };

  // =========================================================================
  // 63 - Bóng mực: nét gạch chéo bút sắt trên giấy than: các vạch xiên song song dày mỏng, mép không đều
  // =========================================================================
  KIT['63'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 0.8, xFill = pad + (w - pad * 2) * p;
      var step = cl(h * 0.32, 3.2, 7.5);
      var cnt = cl(Math.floor((w - pad * 2) / step), 14, 72);
      var dx = (w - pad * 2) / cnt;
      var tilt = cl(h * 0.42, 3, 11);
      var dimThin = '', inkThin = '', inkThick = '', accCross = '';
      for (var i = 0; i <= cnt; i++) {
        var x = pad + i * dx;
        // Ragged uneven top & bottom edges (dip-pen stroke irregularity)
        var yTop = cl(pad + h * 0.24 * rnd(i, 63), 0.5, h * 0.42);
        var yBot = cl(h - pad - h * 0.24 * rnd(i, 163), h * 0.58, h - 0.5);
        var xTop = cl(x + tilt * 0.5, pad, w - pad);
        var xBot = cl(x - tilt * 0.5, pad, w - pad);
        var sd = 'M' + f(xBot) + ' ' + f(yBot) + 'L' + f(xTop) + ' ' + f(yTop);
        if (x <= xFill && p > 0.005) {
          if (i % 3 === 0) inkThick += sd; else inkThin += sd;
          // Intersecting reverse-angle dip-pen cross-hatch inside filled region
          if (i % 2 === 0) {
            var cx1 = cl(x - tilt * 0.45, pad, xFill);
            var cx2 = cl(x + tilt * 0.45, pad, xFill);
            var cy1 = cl(pad + h * (0.14 + 0.18 * rnd(i, 263)), 0.6, h * 0.45);
            var cy2 = cl(h - pad - h * (0.14 + 0.18 * rnd(i, 363)), h * 0.55, h - 0.6);
            accCross += 'M' + f(cx1) + ' ' + f(cy1) + 'L' + f(cx2) + ' ' + f(cy2);
          }
        } else if (i % 2 === 0) {
          dimThin += sd;
        }
      }
      return '<path d="' + dimThin + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.34"/>' +
        (inkThin ? '<path d="' + inkThin + '" fill="none" stroke="' + c.ink + '" stroke-width="0.85" opacity="0.78"/>' : '') +
        (inkThick ? '<path d="' + inkThick + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(cl(h * 0.12, 1.3, 2.5)) + '" opacity="0.92"/>' : '') +
        (accCross ? '<path d="' + accCross + '" fill="none" stroke="' + c.acc + '" stroke-width="0.8" opacity="0.85"/>' : '');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var ri = r * 0.66, ro = r * 0.96, rm = (ri + ro) * 0.5;
      var n = 56, da = TAU / n, actN = Math.round(n * p);
      var dimS = '', inkThin = '', inkThick = '', accCross = '';
      for (var i = 0; i < n; i++) {
        var a = TOP + i * da;
        // Ragged uneven inner/outer nib terminations (strictly within 0.64r..0.98r)
        var rIn = ri + r * 0.06 * rnd(i, 63);
        var rOut = ro - r * 0.06 * rnd(i, 163);
        var slant = 0.13;
        var sd = 'M' + f(px(rIn, a - slant)) + ' ' + f(py(rIn, a - slant)) + 'L' + f(px(rOut, a + slant)) + ' ' + f(py(rOut, a + slant));
        if (i < actN && p > 0.005) {
          if (i % 3 === 0) inkThick += sd; else inkThin += sd;
          if (i % 2 === 0) {
            var rIn2 = ri + r * (0.04 + 0.06 * rnd(i, 263));
            var rOut2 = ro - r * (0.04 + 0.06 * rnd(i, 363));
            accCross += 'M' + f(px(rIn2, a + slant * 0.85)) + ' ' + f(py(rIn2, a + slant * 0.85)) +
              'L' + f(px(rOut2, a - slant * 0.85)) + ' ' + f(py(rOut2, a - slant * 0.85));
          }
        } else if (i % 2 === 0) {
          dimS += sd;
        }
      }
      return '<path d="' + dimS + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.34"/>' +
        (inkThin ? '<path d="' + inkThin + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.78"/>' : '') +
        (inkThick ? '<path d="' + inkThick + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.6, r * 0.025)) + '" opacity="0.92"/>' : '') +
        (accCross ? '<path d="' + accCross + '" fill="none" stroke="' + c.acc + '" stroke-width="0.85" opacity="0.86"/>' : '');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimS = '', inkS = '', accX = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var colH = Math.max(2, v[i] * (h - 2));
        var yTop = h - colH;
        var hw = Math.max(1.5, step * 0.44);
        if (v[i] > 0.04) {
          // Parallel slanted dip-pen hatch strokes filling column with ragged uneven ends
          var strokes = cl(Math.floor(colH / 4.2), 2, 10);
          for (var k = 0; k < strokes; k++) {
            var ty = yTop + (k / strokes) * colH;
            var jL = hw * (0.65 + 0.5 * rnd(i * 11 + k, 63));
            var jR = hw * (0.65 + 0.5 * rnd(i * 11 + k, 163));
            var x1 = cl(cx - jL, 0.5, w - 0.5), y1 = cl(ty + 3.2, 0.5, h - 0.5);
            var x2 = cl(cx + jR, 0.5, w - 0.5), y2 = cl(ty - 1.5, 0.5, h - 0.5);
            var sd = 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2);
            if (k % 3 === 0) dimS += sd; else inkS += sd;
            // Intense reverse cross-hatch near column crest
            if (k < Math.max(2, Math.floor(strokes * 0.45))) {
              accX += 'M' + f(x1) + ' ' + f(y2) + 'L' + f(x2) + ' ' + f(y1);
            }
          }
        }
      }
      return '<path d="' + dimS + '" fill="none" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.55"/>' +
        '<path d="' + inkS + '" fill="none" stroke="' + c.ink + '" stroke-width="1.25" opacity="0.88"/>' +
        '<path d="' + accX + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.9"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      var d1 = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var d2 = 'M' + f(pts[0][0]) + ' ' + f(cl(pts[0][1] + 1.5, pad, h - pad));
      var hatchDim = '', hatchInk = '', crossAcc = '';
      for (var j = 1; j < n; j++) {
        var ax = pts[j - 1][0], ay = pts[j - 1][1], bx = pts[j][0], by = pts[j][1];
        d1 += 'L' + f(bx) + ' ' + f(by);
        d2 += 'L' + f(bx) + ' ' + f(cl(by + (rnd(j, 63) - 0.3) * 2.5, pad, h - pad));
        // Ragged slanted dip-pen hatch skirt below curve
        var sub = 2;
        for (var s = 0; s < sub; s++) {
          var t = (s + 0.5) / sub;
          var hx = ax + (bx - ax) * t, hy = ay + (by - ay) * t;
          var drop = (h - hy) * (0.28 + 0.42 * rnd(j * 3 + s, 163));
          var xEnd = cl(hx - drop * 0.45, 0.8, w - 0.8), yEnd = cl(hy + drop, 1, h - 0.8);
          var hd = 'M' + f(hx) + ' ' + f(hy) + 'L' + f(xEnd) + ' ' + f(yEnd);
          if ((j + s) % 2 === 0) hatchInk += hd; else hatchDim += hd;
          if (v[j] > 0.6) {
            crossAcc += 'M' + f(cl(hx - 4, 0.8, w - 0.8)) + ' ' + f(cl(hy + 1, 0.8, h - 0.8)) +
              'L' + f(cl(hx + 3, 0.8, w - 0.8)) + ' ' + f(cl(hy + 7, 0.8, h - 0.8));
          }
        }
      }
      return '<path d="' + hatchDim + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' +
        '<path d="' + hatchInk + '" fill="none" stroke="' + c.ink + '" stroke-width="1" opacity="0.72"/>' +
        '<path d="' + crossAcc + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.85"/>' +
        '<path d="' + d2 + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.6"/>' +
        '<path d="' + d1 + '" fill="none" stroke="' + c.acc + '" stroke-width="1.5"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        var sp = 'M' + f(s * 0.2) + ' ' + f(s * 0.56) + 'L' + f(s * 0.52) + ' ' + f(s * 0.16) +
          'M' + f(s * 0.24) + ' ' + f(s * 0.82) + 'L' + f(s * 0.78) + ' ' + f(s * 0.18) +
          'M' + f(s * 0.48) + ' ' + f(s * 0.84) + 'L' + f(s * 0.84) + ' ' + f(s * 0.42);
        return '<path d="' + sp + '" fill="none" stroke="' + c.dim + '" stroke-width="1.05" opacity="0.52"/>';
      }
      var slThin = '', slThick = '', cross = '';
      for (var i = 0; i < 6; i++) {
        var off = (i - 2.5) * s * 0.13;
        var j1 = (rnd(i, 63) - 0.5) * s * 0.12, j2 = (rnd(i, 163) - 0.5) * s * 0.12;
        var d = 'M' + f(cl(s * 0.12 + off + j1, s * 0.05, s * 0.95)) + ' ' + f(cl(s * 0.82 + off * 0.5, s * 0.06, s * 0.94)) +
          'L' + f(cl(s * 0.78 + off + j2, s * 0.05, s * 0.95)) + ' ' + f(cl(s * 0.16 + off * 0.5, s * 0.06, s * 0.94));
        if (i % 2 === 0) slThick += d; else slThin += d;
        if (i < 5) {
          var o2 = (i - 2) * s * 0.15;
          cross += 'M' + f(cl(s * 0.16 + o2, s * 0.06, s * 0.94)) + ' ' + f(cl(s * 0.18 - o2 * 0.4, s * 0.06, s * 0.94)) +
            'L' + f(cl(s * 0.84 + o2, s * 0.06, s * 0.94)) + ' ' + f(cl(s * 0.84 - o2 * 0.4, s * 0.06, s * 0.94));
        }
      }
      return '<path d="' + slThin + '" fill="none" stroke="' + c.ink + '" stroke-width="0.95" opacity="0.8"/>' +
        '<path d="' + slThick + '" fill="none" stroke="' + c.ink + '" stroke-width="1.85"/>' +
        '<path d="' + cross + '" fill="none" stroke="' + c.acc + '" stroke-width="1.15" opacity="0.92"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="M' + f(s * 0.24) + ' ' + f(s * 0.66) + 'L' + f(s * 0.6) + ' ' + f(s * 0.22) + 'M' + f(s * 0.4) + ' ' + f(s * 0.78) + 'L' + f(s * 0.78) + ' ' + f(s * 0.34) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.44) + 'L' + f(s * 0.44) + ' ' + f(s * 0.1) + 'M' + f(s * 0.56) + ' ' + f(s * 0.9) + 'L' + f(s * 0.88) + ' ' + f(s * 0.56) + 'M' + f(s * 0.12) + ' ' + f(s * 0.56) + 'L' + f(s * 0.44) + ' ' + f(s * 0.9) + 'M' + f(s * 0.56) + ' ' + f(s * 0.1) + 'L' + f(s * 0.88) + ' ' + f(s * 0.44) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.35"/>' +
          '<path d="M' + f(s * 0.34) + ' ' + f(s * 0.66) + 'L' + f(s * 0.66) + ' ' + f(s * 0.34) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>';
      }
      var sl = 'M' + f(s * 0.12) + ' ' + f(s * 0.54) + 'L' + f(s * 0.54) + ' ' + f(s * 0.1) +
        'M' + f(s * 0.14) + ' ' + f(s * 0.76) + 'L' + f(s * 0.74) + ' ' + f(s * 0.14) +
        'M' + f(s * 0.24) + ' ' + f(s * 0.88) + 'L' + f(s * 0.86) + ' ' + f(s * 0.24) +
        'M' + f(s * 0.48) + ' ' + f(s * 0.9) + 'L' + f(s * 0.9) + ' ' + f(s * 0.46);
      if (on && !today) {
        return '<path d="' + sl + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>' +
          '<path d="M' + f(s * 0.18) + ' ' + f(s * 0.66) + 'L' + f(s * 0.66) + ' ' + f(s * 0.18) + 'M' + f(s * 0.36) + ' ' + f(s * 0.84) + 'L' + f(s * 0.84) + ' ' + f(s * 0.36) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>';
      }
      // on && today: intense ragged steel-nib cross-hatch patch
      var cr = 'M' + f(s * 0.1) + ' ' + f(s * 0.34) + 'L' + f(s * 0.68) + ' ' + f(s * 0.9) +
        'M' + f(s * 0.18) + ' ' + f(s * 0.16) + 'L' + f(s * 0.86) + ' ' + f(s * 0.84) +
        'M' + f(s * 0.38) + ' ' + f(s * 0.1) + 'L' + f(s * 0.92) + ' ' + f(s * 0.64);
      return '<path d="' + sl + '" fill="none" stroke="' + c.ink + '" stroke-width="1.7"/>' +
        '<path d="' + cr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.25"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.43;
      var dimS = '', inkThin = '', inkThick = '', accCross = '';
      // Circular patch composed purely of ragged-edge parallel thick/thin slanted nib strokes
      var n = 16;
      for (var i = 0; i < n; i++) {
        var u = ((i + 0.5) / n) * 2 - 1; // -1..1 across diagonal
        var half = Math.sqrt(Math.max(0.02, 1 - u * u)) * r;
        var j1 = (rnd(i, 63) - 0.5) * s * 0.08, j2 = (rnd(i, 163) - 0.5) * s * 0.08;
        // 45-deg slanted strokes
        var cx = m + u * r * 0.707, cy = m + u * r * 0.707;
        var l1 = half + j1, l2 = half + j2;
        var x1 = cl(cx - l1 * 0.707, s * 0.04, s * 0.96), y1 = cl(cy + l1 * 0.707, s * 0.04, s * 0.96);
        var x2 = cl(cx + l2 * 0.707, s * 0.04, s * 0.96), y2 = cl(cy - l2 * 0.707, s * 0.04, s * 0.96);
        var sd = 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2);
        if (Math.abs(u) > 0.78) dimS += sd;
        else if (i % 3 === 0) inkThick += sd;
        else inkThin += sd;
        // Cross-hatched bright core band
        if (i >= 4 && i <= 11 && i % 2 === 0) {
          var cxB = m + u * r * 0.55, cyB = m - u * r * 0.55;
          var h2 = half * 0.78;
          accCross += 'M' + f(cl(cxB - h2 * 0.707, s * 0.06, s * 0.94)) + ' ' + f(cl(cyB - h2 * 0.707, s * 0.06, s * 0.94)) +
            'L' + f(cl(cxB + h2 * 0.707, s * 0.06, s * 0.94)) + ' ' + f(cl(cyB + h2 * 0.707, s * 0.06, s * 0.94));
        }
      }
      return '<path d="' + dimS + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.6"/>' +
        '<path d="' + inkThin + '" fill="none" stroke="' + c.ink + '" stroke-width="1" opacity="0.82"/>' +
        '<path d="' + inkThick + '" fill="none" stroke="' + c.ink + '" stroke-width="2" opacity="0.94"/>' +
        '<path d="' + accCross + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2" opacity="0.92"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, dimS = '', inkS = '', accS = '';
      var n = cl(Math.floor(w / 6), 16, 64);
      var dx = w / n;
      for (var i = 0; i <= n; i++) {
        var x = i * dx;
        var dist = Math.abs(x - m) / (w * 0.5);
        var y1 = cl(0.8 + 3.2 * rnd(i, 63), 0.6, 4.5);
        var y2 = cl(9.2 - 3.2 * rnd(i, 163), 5.5, 9.4);
        var sd = 'M' + f(cl(x - 3.5, 0.5, w - 0.5)) + ' ' + f(y2) + 'L' + f(cl(x + 3.5, 0.5, w - 0.5)) + ' ' + f(y1);
        if (dist > 0.55) {
          if (i % 2 === 0) dimS += sd;
        } else if (dist > 0.22) {
          inkS += sd;
        } else {
          inkS += sd;
          if (i % 2 === 0) {
            accS += 'M' + f(cl(x - 3.2, 0.5, w - 0.5)) + ' ' + f(y1) + 'L' + f(cl(x + 3.2, 0.5, w - 0.5)) + ' ' + f(y2);
          }
        }
      }
      return '<path d="' + dimS + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>' +
        '<path d="' + inkS + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.85"/>' +
        '<path d="' + accS + '" fill="none" stroke="' + c.acc + '" stroke-width="1" opacity="0.92"/>';
    }
  };
})();
