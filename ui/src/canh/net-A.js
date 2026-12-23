// @ts-nocheck
// Made by tools/canh-port.py. Change design/mau50 instead.
import{KIT}from'./kit.js';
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

  function rectD(x, y, w, h) {
    if (w <= 0.05 || h <= 0.05) return '';
    return 'M' + f(x) + ' ' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z';
  }

  function rrectD(x, y, w, h, rx) {
    if (w <= 0.05 || h <= 0.05) return '';
    var r = cl(rx || 0, 0, Math.min(w, h) / 2);
    if (r < 0.08) return rectD(x, y, w, h);
    return 'M' + f(x + r) + ' ' + f(y) +
      'h' + f(w - 2 * r) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(r) + ' ' + f(r) +
      'v' + f(h - 2 * r) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(-r) + ' ' + f(r) +
      'h' + f(-(w - 2 * r)) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(-r) + ' ' + f(-r) +
      'v' + f(-(h - 2 * r)) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(r) + ' ' + f(-r) + 'Z';
  }

  function diaD(cx, cy, rx, ry) {
    return 'M' + f(cx) + ' ' + f(cy - ry) + 'L' + f(cx + rx) + ' ' + f(cy) +
      'L' + f(cx) + ' ' + f(cy + ry) + 'L' + f(cx - rx) + ' ' + f(cy) + 'Z';
  }

  function rotRectD(cx, cy, w, h, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang), hw = w / 2, hh = h / 2;
    var x1 = cx - hw * ca + hh * sa, y1 = cy - hw * sa - hh * ca;
    var x2 = cx + hw * ca + hh * sa, y2 = cy + hw * sa - hh * ca;
    var x3 = cx + hw * ca - hh * sa, y3 = cy + hw * sa + hh * ca;
    var x4 = cx - hw * ca - hh * sa, y4 = cy - hw * sa + hh * ca;
    return 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2) +
      'L' + f(x3) + ' ' + f(y3) + 'L' + f(x4) + ' ' + f(y4) + 'Z';
  }

  // =========================================================================
  // 01 - Vệt bình minh: sợi sáng mảnh nằm ngang như chân trời, đầu sợi có chấm bình minh cam
  // =========================================================================
  KIT['01'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var y = h * 0.56, r = Math.min(h * 0.34, 6.5);
      var x0 = r, x1 = w - r, x = x0 + (x1 - x0) * p;
      var s = [];
      // Faint atmospheric horizon tracks
      s.push('<line x1="' + f(x0) + '" y1="' + f(y) + '" x2="' + f(x1) + '" y2="' + f(y) + '" stroke="' + c.dim + '" stroke-width="' + f(Math.max(0.8, h * 0.08)) + '" opacity="0.28"/>');
      s.push('<line x1="' + f(x0) + '" y1="' + f(y - h * 0.2) + '" x2="' + f(x1) + '" y2="' + f(y - h * 0.2) + '" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.14"/>');
      s.push('<line x1="' + f(x0) + '" y1="' + f(y + h * 0.2) + '" x2="' + f(x1) + '" y2="' + f(y + h * 0.2) + '" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.12"/>');
      if (p > 0.005) {
        // Tapered dawn horizon filament (wide glow near sunrise dot)
        var tH = Math.max(0.7, h * 0.14);
        s.push('<path d="M' + f(x0) + ' ' + f(y) + 'L' + f(x) + ' ' + f(y - tH * 1.4) + 'L' + f(x) + ' ' + f(y + tH * 1.4) + 'Z" fill="' + c.acc + '" opacity="0.22"/>');
        s.push('<path d="M' + f(x0) + ' ' + f(y) + 'L' + f(x) + ' ' + f(y - tH * 0.55) + 'L' + f(x) + ' ' + f(y + tH * 0.55) + 'Z" fill="' + c.ink + '" opacity="0.95"/>');
        // Horizontal dawn flare wings
        var fl = Math.min(w * 0.08, h * 1.6);
        var fx0 = cl(x - fl, 0.5, w - 0.5), fx1 = cl(x + fl, 0.5, w - 0.5);
        s.push('<line x1="' + f(fx0) + '" y1="' + f(y) + '" x2="' + f(fx1) + '" y2="' + f(y) + '" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1, h * 0.12)) + '" opacity="0.7"/>');
        // Orange dawn dot + halo + hot core
        s.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + c.acc + '" opacity="0.32"/>');
        s.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * 0.62) + '" fill="' + c.acc + '"/>');
        s.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * 0.28) + '" fill="' + c.ink + '"/>');
      } else {
        s.push('<circle cx="' + f(x0) + '" cy="' + f(y) + '" r="' + f(r * 0.35) + '" fill="' + c.dim + '" opacity="0.45"/>');
      }
      return s.join('');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.81, ro = r * 0.90, ri = r * 0.72;
      var s = [];
      // Thin horizon orbit & atmosphere rings
      s.push('<circle cx="0" cy="0" r="' + f(rm) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(Math.max(0.8, r * 0.016)) + '" opacity="0.28"/>');
      s.push('<circle cx="0" cy="0" r="' + f(ro) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.14"/>');
      s.push('<circle cx="0" cy="0" r="' + f(ri) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.14"/>');
      // 4 fine dawn horizon needle ticks
      var td = '';
      for (var i = 0; i < 4; i++) {
        var ta = TOP + i * PI / 2;
        td += 'M' + f(px(r * 0.66, ta)) + ' ' + f(py(r * 0.66, ta)) + 'L' + f(px(r * 0.72, ta)) + ' ' + f(py(r * 0.72, ta));
      }
      s.push('<path d="' + td + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.4"/>');
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        // Soft orange dawn aura arc + razor-thin bright filament
        s.push('<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(r * 0.09) + '" opacity="0.22" stroke-linecap="round"/>');
        s.push('<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.025)) + '" stroke-linecap="round"/>');
        s.push('<path d="' + arcD(rm + r * 0.055, Math.max(TOP, a2 - 0.6), a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.55"/>');
        // Leading dawn sun dot with tangential flare
        var ex = px(rm, a2), ey = py(rm, a2);
        var dr = r * 0.078;
        var tx = -Math.sin(a2) * dr * 2.2, ty = Math.cos(a2) * dr * 2.2;
        s.push('<line x1="' + f(ex - tx) + '" y1="' + f(ey - ty) + '" x2="' + f(ex + tx) + '" y2="' + f(ey + ty) + '" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1, r * 0.02)) + '" opacity="0.7"/>');
        s.push('<circle cx="' + f(ex) + '" cy="' + f(ey) + '" r="' + f(dr * 1.35) + '" fill="' + c.acc + '" opacity="0.3"/>');
        s.push('<circle cx="' + f(ex) + '" cy="' + f(ey) + '" r="' + f(dr * 0.78) + '" fill="' + c.acc + '"/>');
        s.push('<circle cx="' + f(ex) + '" cy="' + f(ey) + '" r="' + f(dr * 0.34) + '" fill="' + c.ink + '"/>');
      }
      return s.join('');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, yBase = h - 1;
      var dimD = '', inkD = '', accD = '', flareD = '';
      var dr = cl(step * 0.22, 1.2, 3.2);
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var len = v[i] * (h - dr * 2 - 2);
        var yTop = yBase - len;
        dimD += 'M' + f(x) + ' ' + f(yBase) + 'V' + f(Math.max(dr, yTop - 3));
        if (v[i] > 0.03) {
          inkD += 'M' + f(x) + ' ' + f(yBase) + 'V' + f(yTop);
          accD += dotD(x, yTop, dr * (0.65 + 0.35 * v[i]));
          var fw = step * 0.34;
          flareD += 'M' + f(cl(x - fw, 0.5, w - 0.5)) + ' ' + f(yTop) + 'H' + f(cl(x + fw, 0.5, w - 0.5));
        }
      }
      return '<line x1="0" y1="' + f(yBase) + '" x2="' + f(w) + '" y2="' + f(yBase) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.45"/>' +
        '<path d="' + dimD + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.22"/>' +
        '<path d="' + inkD + '" stroke="' + c.ink + '" stroke-width="1.15" opacity="0.88"/>' +
        '<path d="' + flareD + '" stroke="' + c.acc + '" stroke-width="0.8" opacity="0.55"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = Math.min(4.5, h * 0.12);
      var pts = [];
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      var d2 = 'M' + f(pts[0][0]) + ' ' + f(cl(pts[0][1] + 2.5, 0.5, h - 0.5));
      for (var j = 1; j < n; j++) {
        d += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        d2 += 'L' + f(pts[j][0]) + ' ' + f(cl(pts[j][1] + 2.5, 0.5, h - 0.5));
      }
      var lx = pts[n - 1][0], ly = pts[n - 1][1];
      var fl = Math.min(w * 0.06, 14);
      return '<line x1="0" y1="' + f(h - 1) + '" x2="' + f(w) + '" y2="' + f(h - 1) + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.25"/>' +
        '<path d="' + d2 + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.3"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.2"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.25"/>' +
        '<line x1="' + f(cl(lx - fl, 0.5, w - 0.5)) + '" y1="' + f(ly) + '" x2="' + f(cl(lx + fl * 0.35, 0.5, w - 0.5)) + '" y2="' + f(ly) + '" stroke="' + c.acc + '" stroke-width="1.2" opacity="0.75"/>' +
        '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(pad * 0.9) + '" fill="' + c.acc + '" opacity="0.32"/>' +
        '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(pad * 0.55) + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + f(pad * 0.22) + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5, y = s * 0.62;
      if (!on) {
        return '<line x1="' + f(s * 0.12) + '" y1="' + f(y) + '" x2="' + f(s * 0.88) + '" y2="' + f(y) + '" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.5"/>' +
          '<path d="' + arcD(s * 0.24, PI, TAU, m, y) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.38"/>';
      }
      return '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.04) + '" r="' + f(s * 0.3) + '" fill="' + c.acc + '" opacity="0.24"/>' +
        '<path d="M' + f(s * 0.08) + ' ' + f(y) + 'L' + f(m) + ' ' + f(y - s * 0.08) + 'L' + f(s * 0.92) + ' ' + f(y) + 'L' + f(m) + ' ' + f(y + s * 0.08) + 'Z" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.02) + '" r="' + f(s * 0.17) + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.02) + '" r="' + f(s * 0.075) + '" fill="' + c.ink + '"/>' +
        '<path d="M' + f(m - s * 0.04) + ' ' + f(s * 0.18) + 'A' + f(s * 0.09) + ' ' + f(s * 0.09) + ' 0 1 0 ' + f(m + s * 0.07) + ' ' + f(s * 0.25) + 'A' + f(s * 0.07) + ' ' + f(s * 0.07) + ' 0 1 1 ' + f(m - s * 0.04) + ' ' + f(s * 0.18) + 'Z" fill="' + c.ink + '" opacity="0.85"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5, y = s * 0.68;
      if (!on && !today) {
        return '<line x1="' + f(s * 0.18) + '" y1="' + f(y) + '" x2="' + f(s * 0.82) + '" y2="' + f(y) + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.35"/>';
      }
      if (!on && today) {
        return '<line x1="' + f(s * 0.1) + '" y1="' + f(y) + '" x2="' + f(s * 0.9) + '" y2="' + f(y) + '" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.85"/>' +
          '<path d="' + arcD(s * 0.22, PI, TAU, m, y) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(s * 0.24) + '" r="' + f(s * 0.065) + '" fill="' + c.ink + '"/>';
      }
      if (on && !today) {
        return '<line x1="' + f(s * 0.12) + '" y1="' + f(y) + '" x2="' + f(s * 0.88) + '" y2="' + f(y) + '" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<path d="M' + f(m - s * 0.22) + ' ' + f(y) + 'A' + f(s * 0.22) + ' ' + f(s * 0.22) + ' 0 0 1 ' + f(m + s * 0.22) + ' ' + f(y) + 'Z" fill="' + c.acc + '"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.06) + '" r="' + f(s * 0.07) + '" fill="' + c.ink + '"/>';
      }
      // on && today
      return '<path d="' + arcD(s * 0.4, PI * 1.12, PI * 1.88, m, y) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.85"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.05) + '" r="' + f(s * 0.26) + '" fill="' + c.acc + '" opacity="0.32"/>' +
        '<path d="M' + f(s * 0.06) + ' ' + f(y) + 'L' + f(m) + ' ' + f(y - s * 0.08) + 'L' + f(s * 0.94) + ' ' + f(y) + 'L' + f(m) + ' ' + f(y + s * 0.08) + 'Z" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.04) + '" r="' + f(s * 0.16) + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y - s * 0.04) + '" r="' + f(s * 0.065) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, hy = s * 0.66, r = s * 0.44;
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + arcD(r * 0.72, PI * 1.12, PI * 1.88, m, hy) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.35"/>' +
        '<path d="' + arcD(r * 0.48, PI * 1.1, PI * 1.9, m, hy) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2" opacity="0.45"/>' +
        '<path d="M' + f(m - r * 0.3) + ' ' + f(hy) + 'A' + f(r * 0.3) + ' ' + f(r * 0.3) + ' 0 0 1 ' + f(m + r * 0.3) + ' ' + f(hy) + 'Z" fill="' + c.acc + '"/>' +
        '<path d="M' + f(m - r * 0.14) + ' ' + f(hy) + 'A' + f(r * 0.14) + ' ' + f(r * 0.14) + ' 0 0 1 ' + f(m + r * 0.14) + ' ' + f(hy) + 'Z" fill="' + c.ink + '"/>' +
        '<path d="M' + f(m - r * 0.94) + ' ' + f(hy) + 'L' + f(m) + ' ' + f(hy - s * 0.025) + 'L' + f(m + r * 0.94) + ' ' + f(hy) + 'L' + f(m) + ' ' + f(hy + s * 0.025) + 'Z" fill="' + c.ink + '"/>' +
        '<line x1="' + f(m - r * 0.6) + '" y1="' + f(hy + s * 0.07) + '" x2="' + f(m + r * 0.6) + '" y2="' + f(hy + s * 0.07) + '" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.35"/>' +
        '<path d="M' + f(m - s * 0.03) + ' ' + f(s * 0.21) + 'A' + f(s * 0.065) + ' ' + f(s * 0.065) + ' 0 1 0 ' + f(m + s * 0.05) + ' ' + f(s * 0.26) + 'A' + f(s * 0.052) + ' ' + f(s * 0.052) + ' 0 1 1 ' + f(m - s * 0.03) + ' ' + f(s * 0.21) + 'Z" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, y = 5;
      return '<line x1="0" y1="' + f(y) + '" x2="' + f(w) + '" y2="' + f(y) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.32"/>' +
        '<path d="M' + f(w * 0.15) + ' ' + f(y) + 'L' + f(m) + ' ' + f(y - 1.4) + 'L' + f(w * 0.85) + ' ' + f(y) + 'L' + f(m) + ' ' + f(y + 1.4) + 'Z" fill="' + c.ink + '" opacity="0.85"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y) + '" r="3.6" fill="' + c.acc + '" opacity="0.3"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y) + '" r="2.1" fill="' + c.acc + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(y) + '" r="0.9" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 02 - Bụi đỏ: tàn lửa và khói đỏ, nét nhòe, hạt than bay
  // =========================================================================
  KIT['02'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var my = h * 0.54, n = Math.min(22, Math.max(10, Math.floor(w / 22)));
      var bgD = '', smokeD = '', hotD = '', sparkD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var cx = t * w;
        var cy = my + (rnd(i, 1) - 0.5) * h * 0.28;
        var rr = cl(h * (0.28 + 0.18 * rnd(i, 2)), 1.6, h * 0.45);
        cy = cl(cy, rr, h - rr);
        cx = cl(cx, rr, w - rr);
        if (t <= p) {
          smokeD += dotD(cx, cy, rr);
          if (rnd(i, 3) > 0.35) hotD += dotD(cx + (rnd(i, 4) - 0.5) * 2, cy, rr * 0.52);
        } else {
          bgD += dotD(cx, cy, rr * 0.78);
        }
      }
      // Flying charcoal/ember sparks around the burning edge
      var ex = cl(p * w, 2, w - 2);
      if (p > 0.01) {
        for (var j = 0; j < 9; j++) {
          var sx = cl(ex - rnd(j, 7) * Math.min(w * 0.22, 46) + (rnd(j, 8) - 0.35) * 14, 1.5, w - 1.5);
          var sy = cl(my + (rnd(j, 9) - 0.62) * h * 0.78, 1.2, h - 1.2);
          var sr = cl(h * (0.08 + 0.07 * rnd(j, 10)), 0.8, 2.2);
          sparkD += diaD(sx, sy, sr * 1.2, sr * 0.8);
        }
      }
      var out = '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.18"/>';
      if (p > 0.01) {
        out += '<path d="' + smokeD + '" fill="' + c.acc + '" opacity="0.34"/>' +
          '<path d="' + hotD + '" fill="' + c.acc + '" opacity="0.65"/>' +
          '<line x1="2" y1="' + f(my) + '" x2="' + f(ex) + '" y2="' + f(my) + '" stroke="' + c.acc + '" stroke-width="' + f(h * 0.24) + '" opacity="0.32" stroke-linecap="round"/>' +
          '<line x1="2" y1="' + f(my) + '" x2="' + f(ex) + '" y2="' + f(my) + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.9, h * 0.09)) + '" opacity="0.85" stroke-dasharray="6 4 2 5"/>' +
          '<path d="' + sparkD + '" fill="' + c.ink + '" opacity="0.92"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.81, bw = r * 0.14;
      var s = [];
      // Smoky dim wreath
      var bgD = '', smD = '', spD = '';
      var n = 28;
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var rr = r * (0.76 + 0.1 * rnd(i, 1));
        var pr = r * (0.055 + 0.045 * rnd(i, 2));
        if (t <= p) {
          smD += dotD(px(rr, a), py(rr, a), pr);
          if (rnd(i, 3) > 0.45) {
            var sr = r * (0.68 + 0.24 * rnd(i, 4));
            var sa = a + (rnd(i, 5) - 0.5) * 0.14;
            spD += diaD(px(sr, sa), py(sr, sa), r * 0.025, r * 0.018);
          }
        } else {
          bgD += dotD(px(rr, a), py(rr, a), pr * 0.78);
        }
      }
      s.push('<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.18"/>');
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        s.push('<path d="' + smD + '" fill="' + c.acc + '" opacity="0.35"/>');
        s.push('<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(bw * 1.15) + '" opacity="0.26" stroke-linecap="round"/>');
        s.push('<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(bw * 0.5) + '" opacity="0.72" stroke-linecap="round"/>');
        s.push('<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, r * 0.018)) + '" opacity="0.85" stroke-dasharray="5 6 2 4"/>');
        s.push('<path d="' + spD + '" fill="' + c.ink + '"/>');
        // Hot ember tip
        s.push('<circle cx="' + f(px(rm, a2)) + '" cy="' + f(py(rm, a2)) + '" r="' + f(r * 0.075) + '" fill="' + c.acc + '" opacity="0.45"/>');
        s.push('<path d="' + diaD(px(rm, a2), py(rm, a2), r * 0.045, r * 0.045) + '" fill="' + c.ink + '"/>');
      }
      return s.join('');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var dimD = '', accD = '', spD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var colH = v[i] * (h - 5);
        var puffs = Math.max(2, Math.min(5, Math.ceil(colH / 10)));
        for (var k = 0; k < puffs; k++) {
          var kt = (k + 0.5) / puffs;
          var py0 = h - kt * colH;
          var pr = cl(step * (0.44 - kt * 0.14), 1.4, Math.min(step * 0.65, h * 0.25));
          var rMax = pr * 1.15;
          var px0 = cl(x + (rnd(i * 7 + k, 2) - 0.5) * step * 0.42, rMax, w - rMax);
          py0 = cl(py0, rMax, h - rMax);
          dimD += dotD(px0, py0, rMax);
          if (v[i] > 0.06) accD += dotD(px0, py0, pr * 0.68);
        }
        if (v[i] > 0.08) {
          var sy = cl(h - colH - 2.5 - rnd(i, 5) * 2.5, 1.5, h - 2);
          var sx = cl(x + (rnd(i, 6) - 0.5) * step * 0.5, 1.5, w - 1.5);
          spD += diaD(sx, sy, Math.min(2.2, step * 0.2), Math.min(1.6, step * 0.16));
        }
      }
      return '<path d="' + dimD + '" fill="' + c.dim + '" opacity="0.2"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '" opacity="0.52"/>' +
        '<path d="' + spD + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = Math.min(5, h * 0.14);
      var d = '', spD = '', smD = '';
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
        if (i % 2 === 0) {
          var pr = cl(h * (0.08 + 0.05 * rnd(i, 1)), 2, 7);
          smD += dotD(cl(x, pr, w - pr), cl(y + (rnd(i, 2) - 0.4) * 3, pr, h - pr), pr);
        }
        if (rnd(i, 3) > 0.45) {
          var sy = cl(y - 2 - rnd(i, 4) * 5, 1.5, h - 1.5);
          spD += diaD(x, sy, 1.8, 1.3);
        }
      }
      return '<path d="' + smD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="6.5" opacity="0.18" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2.6" opacity="0.62" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="4 4 1 3" opacity="0.9"/>' +
        '<path d="' + spD + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5;
      if (!on) {
        return '<circle cx="' + f(m - s * 0.05) + '" cy="' + f(m + s * 0.04) + '" r="' + f(s * 0.28) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.38" stroke-dasharray="3 3"/>' +
          '<circle cx="' + f(m + s * 0.06) + '" cy="' + f(m - s * 0.05) + '" r="' + f(s * 0.22) + '" fill="' + c.dim + '" opacity="0.16"/>';
      }
      var sp = diaD(s * 0.2, s * 0.24, s * 0.07, s * 0.05) +
        diaD(s * 0.82, s * 0.2, s * 0.06, s * 0.05) +
        diaD(s * 0.78, s * 0.78, s * 0.05, s * 0.04) +
        diaD(s * 0.24, s * 0.78, s * 0.05, s * 0.04);
      return '<circle cx="' + f(m - s * 0.05) + '" cy="' + f(m + s * 0.05) + '" r="' + f(s * 0.36) + '" fill="' + c.acc + '" opacity="0.28"/>' +
        '<circle cx="' + f(m + s * 0.06) + '" cy="' + f(m - s * 0.04) + '" r="' + f(s * 0.26) + '" fill="' + c.acc + '" opacity="0.58"/>' +
        '<path d="' + diaD(m, m, s * 0.16, s * 0.22) + '" fill="' + c.ink + '"/>' +
        '<path d="' + sp + '" fill="' + c.ink + '" opacity="0.9"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5;
      if (!on && !today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.22) + '" fill="' + c.dim + '" opacity="0.22"/>' +
          '<circle cx="' + f(s * 0.7) + '" cy="' + f(s * 0.32) + '" r="' + f(s * 0.06) + '" fill="' + c.dim + '" opacity="0.35"/>';
      }
      if (!on && today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.36) + '" fill="none" stroke="' + c.acc + '" stroke-width="2" opacity="0.45"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.34) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2" stroke-dasharray="4 3"/>' +
          '<path d="' + diaD(s * 0.78, s * 0.22, s * 0.08, s * 0.07) + diaD(s * 0.22, s * 0.78, s * 0.07, s * 0.06) + '" fill="' + c.ink + '"/>';
      }
      if (on && !today) {
        return '<circle cx="' + f(m - s * 0.06) + '" cy="' + f(m + s * 0.06) + '" r="' + f(s * 0.32) + '" fill="' + c.acc + '" opacity="0.38"/>' +
          '<circle cx="' + f(m + s * 0.04) + '" cy="' + f(m - s * 0.04) + '" r="' + f(s * 0.24) + '" fill="' + c.acc + '" opacity="0.72"/>' +
          '<path d="' + diaD(m, m, s * 0.13, s * 0.16) + '" fill="' + c.ink + '"/>';
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.42) + '" fill="' + c.acc + '" opacity="0.3"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.29) + '" fill="' + c.acc + '" opacity="0.85"/>' +
        '<path d="' + diaD(m, m, s * 0.18, s * 0.18) + '" fill="' + c.ink + '"/>' +
        '<path d="' + diaD(s * 0.18, s * 0.18, s * 0.07, s * 0.07) + diaD(s * 0.82, s * 0.18, s * 0.07, s * 0.07) + diaD(s * 0.82, s * 0.82, s * 0.07, s * 0.07) + diaD(s * 0.18, s * 0.82, s * 0.07, s * 0.07) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.42;
      var sm = '', sp = '';
      for (var i = 0; i < 14; i++) {
        var a = i * TAU / 14;
        var rr = r * (0.52 + 0.28 * rnd(i, 1));
        sm += dotD(m + px(rr, a), m + py(rr, a), s * (0.06 + 0.05 * rnd(i, 2)));
        var sr = r * (0.28 + 0.64 * rnd(i, 3));
        var sa = a + 0.2;
        sp += diaD(m + px(sr, sa), m + py(sr, sa), s * 0.024, s * 0.018);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="' + c.dim + '" opacity="0.16"/>' +
        '<path d="' + sm + '" fill="' + c.acc + '" opacity="0.34"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.72) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.06) + '" opacity="0.32"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.26) + '" fill="' + c.acc + '" opacity="0.78"/>' +
        '<path d="' + diaD(m, m, s * 0.08, s * 0.08) + sp + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var n = 10, sm = '', sp = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * w / n;
        var y = 5 + Math.sin(i * 1.1) * 1.6;
        sm += dotD(x, y, 2.6 + rnd(i, 1) * 1.6);
        if (i % 2 === 0) sp += diaD(x + 3, cl(y - 2.2, 1.2, 8.8), 1.3, 1);
      }
      return '<path d="' + sm + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="M0 5 Q' + f(w * 0.25) + ' 2.2 ' + f(w * 0.5) + ' 5 T' + f(w) + ' 5" fill="none" stroke="' + c.acc + '" stroke-width="2.4" opacity="0.35"/>' +
        '<path d="M0 5 Q' + f(w * 0.25) + ' 7.4 ' + f(w * 0.5) + ' 5 T' + f(w) + ' 5" fill="none" stroke="' + c.acc + '" stroke-width="1" opacity="0.65" stroke-dasharray="7 5"/>' +
        '<path d="' + sp + '" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 03 - Gương trời: nét khắc đồng hồ mảnh, có bản soi mờ phía dưới
  // =========================================================================
  KIT['03'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var my = h * 0.56, topY = Math.max(1, my - h * 0.38), botY = Math.min(h - 1, my + h * 0.34);
      var x0 = 3, x1 = w - 3, x = x0 + (x1 - x0) * p;
      var n = Math.min(36, Math.max(12, Math.floor(w / 14)));
      var tUp = '', tDn = '';
      for (var i = 0; i <= n; i++) {
        var tx = x0 + (i / n) * (x1 - x0);
        var maj = (i % 4 === 0);
        var len = maj ? (my - topY) * 0.85 : (my - topY) * 0.42;
        tUp += 'M' + f(tx) + ' ' + f(my) + 'V' + f(my - len);
        tDn += 'M' + f(tx) + ' ' + f(my + 0.8) + 'V' + f(Math.min(botY, my + 0.8 + len * 0.72));
      }
      var s = [];
      // Engraved upper dial ticks & faint mirrored lower ticks
      s.push('<path d="' + tUp + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.4"/>');
      s.push('<path d="' + tDn + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.16" stroke-dasharray="1.5 1.2"/>');
      // Mirror horizon line
      s.push('<line x1="' + f(x0) + '" y1="' + f(my) + '" x2="' + f(x1) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>');
      if (p > 0.005) {
        // Active engraved needle rail (upper)
        s.push('<line x1="' + f(x0) + '" y1="' + f(my - h * 0.14) + '" x2="' + f(x) + '" y2="' + f(my - h * 0.14) + '" stroke="' + c.ink + '" stroke-width="1.2"/>');
        s.push('<line x1="' + f(x0) + '" y1="' + f(my - h * 0.28) + '" x2="' + f(x) + '" y2="' + f(my - h * 0.28) + '" stroke="' + c.acc + '" stroke-width="0.75" opacity="0.85"/>');
        // Faint mirror reflection of active bar below horizon
        s.push('<line x1="' + f(x0) + '" y1="' + f(my + h * 0.14) + '" x2="' + f(x) + '" y2="' + f(my + h * 0.14) + '" stroke="' + c.ink + '" stroke-width="1" opacity="0.22" stroke-dasharray="8 2 4 2"/>');
        s.push('<line x1="' + f(x0) + '" y1="' + f(my + h * 0.26) + '" x2="' + f(x) + '" y2="' + f(my + h * 0.26) + '" stroke="' + c.acc + '" stroke-width="0.7" opacity="0.18"/>');
        // Watch-hand diamond jewel + faint mirrored reflection
        var dr = Math.min(h * 0.26, 4.5);
        s.push('<path d="' + diaD(x, my - h * 0.14, dr * 0.9, dr) + '" fill="' + c.acc + '"/>');
        s.push('<path d="' + diaD(x, Math.min(h - dr * 0.7, my + h * 0.16), dr * 0.85, dr * 0.75) + '" fill="' + c.acc + '" opacity="0.26"/>');
      }
      return s.join('');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rOut = r * 0.95, rMid = r * 0.83, rIn = r * 0.68;
      var ticks = '', card = '';
      for (var i = 0; i < 36; i++) {
        var a = TOP + i * TAU / 36;
        var maj = (i % 3 === 0);
        var r1 = maj ? rIn : r * 0.76, r2 = rOut;
        ticks += 'M' + f(px(r1, a)) + ' ' + f(py(r1, a)) + 'L' + f(px(r2, a)) + ' ' + f(py(r2, a));
        if (i % 9 === 0) card += diaD(px(r * 0.83, a), py(r * 0.83, a), r * 0.032, r * 0.032);
      }
      var s = [];
      s.push('<circle cx="0" cy="0" r="' + f(rOut) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.35"/>');
      s.push('<circle cx="0" cy="0" r="' + f(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.22"/>');
      s.push('<path d="' + ticks + '" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.34"/>');
      s.push('<path d="' + card + '" fill="' + c.acc + '" opacity="0.5"/>');
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        // Double fine engraved active arc + faint inner mirror-ghost arc
        s.push('<path d="' + arcD(rMid, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.022)) + '"/>');
        s.push('<path d="' + arcD(r * 0.9, TOP, a2) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.85"/>');
        s.push('<path d="' + arcD(r * 0.73, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.24" stroke-dasharray="3 2"/>');
        // Watch-hand pointer at leading angle
        var ax = px(rOut, a2), ay = py(rOut, a2);
        var bx = px(rIn, a2), by = py(rIn, a2);
        s.push('<line x1="' + f(bx) + '" y1="' + f(by) + '" x2="' + f(ax) + '" y2="' + f(ay) + '" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1.2, r * 0.024)) + '"/>');
        s.push('<path d="' + diaD(px(rMid, a2), py(rMid, a2), r * 0.048, r * 0.048) + '" fill="' + c.acc + '"/>');
      }
      return s.join('');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var my = h * 0.72, upH = my - 2.5, dnH = h - my - 1.5;
      var upD = '', dnD = '', jewelD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var len = v[i] * upH;
        var yTop = my - len;
        var yBot = my + v[i] * dnH;
        upD += 'M' + f(x) + ' ' + f(my) + 'V' + f(yTop);
        dnD += 'M' + f(x) + ' ' + f(my + 1) + 'V' + f(yBot);
        if (v[i] > 0.05) {
          var dr = Math.min(2.2, step * 0.22);
          jewelD += diaD(x, yTop, dr * 0.85, dr);
        }
      }
      return '<line x1="0" y1="' + f(my) + '" x2="' + f(w) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>' +
        '<path d="' + upD + '" stroke="' + c.ink + '" stroke-width="1.05"/>' +
        '<path d="' + jewelD + '" fill="' + c.acc + '"/>' +
        '<path d="' + dnD + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.26" stroke-dasharray="2 1.5"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 2.5, my = h * 0.73;
      var dUp = '', dDn = '', nodes = '';
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var yUp = pad + (1 - v[i]) * (my - pad - 1);
        var yDn = my + 1 + v[i] * (h - my - pad - 1);
        dUp += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(yUp);
        dDn += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(yDn);
        if (i === 0 || i === n - 1 || i % Math.max(1, Math.floor(n / 6)) === 0) {
          nodes += diaD(x, yUp, 2.1, 2.1);
        }
      }
      return '<line x1="0" y1="' + f(my) + '" x2="' + f(w) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.42"/>' +
        '<path d="' + dDn + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.25" stroke-dasharray="3 2"/>' +
        '<path d="' + dUp + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<path d="' + nodes + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5, my = s * 0.58;
      if (!on) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.34) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.45"/>' +
          '<path d="M' + f(m) + ' ' + f(s * 0.14) + 'V' + f(s * 0.24) + 'M' + f(m) + ' ' + f(s * 0.76) + 'V' + f(s * 0.86) + 'M' + f(s * 0.14) + ' ' + f(m) + 'H' + f(s * 0.24) + 'M' + f(s * 0.76) + ' ' + f(m) + 'H' + f(s * 0.86) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>';
      }
      return '<circle cx="' + f(m) + '" cy="' + f(s * 0.42) + '" r="' + f(s * 0.3) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>' +
        '<path d="M' + f(m) + ' ' + f(s * 0.1) + 'V' + f(s * 0.54) + 'M' + f(s * 0.24) + ' ' + f(s * 0.42) + 'H' + f(s * 0.76) + '" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.8"/>' +
        '<path d="' + diaD(m, s * 0.42, s * 0.13, s * 0.16) + '" fill="' + c.acc + '"/>' +
        '<line x1="' + f(s * 0.12) + '" y1="' + f(my) + '" x2="' + f(s * 0.88) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' +
        '<path d="' + diaD(m, s * 0.76, s * 0.12, s * 0.12) + '" fill="' + c.acc + '" opacity="0.28"/>' +
        '<path d="' + arcD(s * 0.28, 0.15, PI - 0.15, m, my) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.25" stroke-dasharray="2 1.5"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5, my = s * 0.62;
      if (!on && !today) {
        return '<line x1="' + f(s * 0.2) + '" y1="' + f(my) + '" x2="' + f(s * 0.8) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.35"/>' +
          '<line x1="' + f(m) + '" y1="' + f(s * 0.3) + '" x2="' + f(m) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.3"/>';
      }
      if (!on && today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.38) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
          '<path d="M' + f(m) + ' ' + f(s * 0.12) + 'V' + f(s * 0.24) + 'M' + f(m) + ' ' + f(s * 0.76) + 'V' + f(s * 0.88) + 'M' + f(s * 0.12) + ' ' + f(m) + 'H' + f(s * 0.24) + 'M' + f(s * 0.76) + ' ' + f(m) + 'H' + f(s * 0.88) + '" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      if (on && !today) {
        return '<line x1="' + f(s * 0.14) + '" y1="' + f(my) + '" x2="' + f(s * 0.86) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>' +
          '<path d="' + diaD(m, s * 0.38, s * 0.17, s * 0.22) + '" fill="' + c.ink + '"/>' +
          '<path d="' + diaD(m, s * 0.79, s * 0.14, s * 0.14) + '" fill="' + c.ink + '" opacity="0.28"/>';
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.41) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>' +
        '<line x1="' + f(s * 0.14) + '" y1="' + f(my) + '" x2="' + f(s * 0.86) + '" y2="' + f(my) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.55"/>' +
        '<path d="' + diaD(m, s * 0.38, s * 0.16, s * 0.22) + '" fill="' + c.acc + '"/>' +
        '<path d="' + diaD(m, s * 0.78, s * 0.13, s * 0.12) + '" fill="' + c.acc + '" opacity="0.32"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(s * 0.38) + '" r="' + f(s * 0.06) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44, my = s * 0.65;
      var tk = '';
      for (var i = 0; i < 16; i++) {
        var a = i * TAU / 16;
        tk += 'M' + f(m + px(r * 0.84, a)) + ' ' + f(m + py(r * 0.84, a)) + 'L' + f(m + px(r, a)) + ' ' + f(m + py(r, a));
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.45"/>' +
        '<path d="' + tk + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(s * 0.42) + '" r="' + f(r * 0.48) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>' +
        '<path d="M' + f(m) + ' ' + f(s * 0.16) + 'V' + f(my) + 'M' + f(m - r * 0.55) + ' ' + f(s * 0.42) + 'H' + f(m + r * 0.55) + '" stroke="' + c.ink + '" stroke-width="0.95"/>' +
        '<path d="' + diaD(m, s * 0.42, s * 0.07, s * 0.07) + '" fill="' + c.acc + '"/>' +
        '<line x1="' + f(m - r * 0.88) + '" y1="' + f(my) + '" x2="' + f(m + r * 0.88) + '" y2="' + f(my) + '" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.65"/>' +
        '<path d="' + arcD(r * 0.46, 0.15, PI - 0.15, m, my) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.26" stroke-dasharray="3 2"/>' +
        '<line x1="' + f(m) + '" y1="' + f(my + 1.5) + '" x2="' + f(m) + '" y2="' + f(s * 0.88) + '" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.26" stroke-dasharray="2 1.5"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, y = 5, tkUp = '', tkDn = '';
      var n = 12;
      for (var i = 1; i < n; i++) {
        var x = i * w / n;
        var h1 = (i % 2 === 0) ? 2.8 : 1.5;
        tkUp += 'M' + f(x) + ' ' + f(y) + 'V' + f(y - h1);
        tkDn += 'M' + f(x) + ' ' + f(y + 0.6) + 'V' + f(y + 0.6 + h1 * 0.72);
      }
      return '<line x1="0" y1="' + f(y) + '" x2="' + f(w) + '" y2="' + f(y) + '" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.7"/>' +
        '<path d="' + tkUp + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' +
        '<path d="' + tkDn + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.2"/>' +
        '<path d="' + diaD(m, y - 1.6, 3.2, 2.2) + '" fill="' + c.acc + '"/>' +
        '<path d="' + diaD(m, y + 2, 2.8, 1.6) + '" fill="' + c.acc + '" opacity="0.26"/>';
    }
  };

  // =========================================================================
  // 04 - Cực quang: màn cực quang: các dải dọc cao thấp phai dần lên trên
  // =========================================================================
  KIT['04'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var n = Math.min(44, Math.max(18, Math.floor(w / 9)));
      var step = w / n, sw = Math.max(1.2, step * 0.55);
      var bgD = '', lowD = '', midD = '', topD = '', hemD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var x = t * w;
        var wave = 0.55 + 0.45 * Math.sin(i * 0.55 + 0.4);
        var base = h - 1 - (0.08 + 0.14 * Math.sin(i * 0.32)) * h;
        var colH = Math.max(2, (base - 0.8) * (0.45 + 0.55 * wave));
        var yTop = cl(base - colH, 0.8, h - 1);
        if (t <= p) {
          var y1 = base - colH * 0.36;
          var y2 = base - colH * 0.7;
          lowD += 'M' + f(x) + ' ' + f(base) + 'V' + f(y1);
          midD += 'M' + f(x) + ' ' + f(y1) + 'V' + f(y2);
          topD += 'M' + f(x) + ' ' + f(y2) + 'V' + f(yTop);
          hemD += (hemD ? 'L' : 'M') + f(x) + ' ' + f(base);
        } else {
          bgD += 'M' + f(x) + ' ' + f(base) + 'V' + f(yTop);
        }
      }
      var out = '<path d="' + bgD + '" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.8) + '" opacity="0.16"/>';
      if (p > 0.005) {
        out += '<path d="' + topD + '" stroke="' + c.acc + '" stroke-width="' + f(sw) + '" opacity="0.28"/>' +
          '<path d="' + midD + '" stroke="' + c.dim + '" stroke-width="' + f(sw) + '" opacity="0.58"/>' +
          '<path d="' + lowD + '" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" opacity="0.92"/>' +
          '<path d="' + hemD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var n = 44, rIn = r * 0.66;
      var bgD = '', lowD = '', midD = '', topD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var hFrac = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(i * 0.65));
        var len = r * 0.31 * hFrac;
        var r1 = rIn + len * 0.38, r2 = rIn + len * 0.72, r3 = rIn + len;
        if (t <= p) {
          lowD += 'M' + f(px(rIn, a)) + ' ' + f(py(rIn, a)) + 'L' + f(px(r1, a)) + ' ' + f(py(r1, a));
          midD += 'M' + f(px(r1, a)) + ' ' + f(py(r1, a)) + 'L' + f(px(r2, a)) + ' ' + f(py(r2, a));
          topD += 'M' + f(px(r2, a)) + ' ' + f(py(r2, a)) + 'L' + f(px(r3, a)) + ' ' + f(py(r3, a));
        } else {
          bgD += 'M' + f(px(rIn, a)) + ' ' + f(py(rIn, a)) + 'L' + f(px(r3, a)) + ' ' + f(py(r3, a));
        }
      }
      var sw = cl(r * 0.045, 1.5, 4.5);
      var out = '<circle cx="0" cy="0" r="' + f(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.28"/>' +
        '<path d="' + bgD + '" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.75) + '" opacity="0.16"/>';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        out += '<path d="' + topD + '" stroke="' + c.acc + '" stroke-width="' + f(sw) + '" opacity="0.32"/>' +
          '<path d="' + midD + '" stroke="' + c.dim + '" stroke-width="' + f(sw) + '" opacity="0.62"/>' +
          '<path d="' + lowD + '" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" opacity="0.95"/>' +
          '<path d="' + arcD(rIn, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.022)) + '"/>';
      }
      return out;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, sw = Math.max(1.4, step * 0.56);
      var lowD = '', midD = '', topD = '', hem = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var len = v[i] * (h - 2);
        var y0 = h - 0.8;
        hem += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y0 - Math.min(2, len * 0.1));
        if (len > 0.5) {
          var y1 = y0 - len * 0.35;
          var y2 = y0 - len * 0.7;
          var y3 = y0 - len;
          lowD += 'M' + f(x) + ' ' + f(y0) + 'V' + f(y1);
          midD += 'M' + f(x) + ' ' + f(y1) + 'V' + f(y2);
          topD += 'M' + f(x) + ' ' + f(y2) + 'V' + f(y3);
        }
      }
      return '<path d="' + topD + '" stroke="' + c.acc + '" stroke-width="' + f(sw) + '" opacity="0.28"/>' +
        '<path d="' + midD + '" stroke="' + c.dim + '" stroke-width="' + f(sw) + '" opacity="0.58"/>' +
        '<path d="' + lowD + '" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" opacity="0.95"/>' +
        '<path d="' + hem + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 2;
      var rib = '', lowD = '', topD = '';
      var rays = Math.min(32, Math.max(14, n * 2));
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        rib += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
      }
      for (var j = 0; j < rays; j++) {
        var t = j / (rays - 1);
        var idx = t * (n - 1);
        var i0 = Math.floor(idx), i1 = Math.min(n - 1, i0 + 1);
        var val = v[i0] + (v[i1] - v[i0]) * (idx - i0);
        var rx = pad + t * (w - pad * 2);
        var ry = pad + (1 - val) * (h - pad * 2);
        var up = (h * 0.25 + h * 0.22 * rnd(j, 1));
        var yMid = cl(ry - up * 0.45, pad, h - pad);
        var yTop = cl(ry - up, pad, h - pad);
        lowD += 'M' + f(rx) + ' ' + f(ry) + 'V' + f(yMid);
        topD += 'M' + f(rx) + ' ' + f(yMid) + 'V' + f(yTop);
      }
      var sw = cl((w / rays) * 0.55, 1.2, 4.5);
      return '<path d="' + topD + '" stroke="' + c.acc + '" stroke-width="' + f(sw) + '" opacity="0.25"/>' +
        '<path d="' + lowD + '" stroke="' + c.dim + '" stroke-width="' + f(sw) + '" opacity="0.52"/>' +
        '<path d="' + rib + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>';
    },
    mark: function (on, s, c) {
      var hs = [0.42, 0.72, 0.88, 0.62, 0.48];
      if (!on) {
        var d0 = '';
        for (var i = 0; i < 3; i++) {
          var x0 = s * (0.28 + i * 0.22);
          d0 += 'M' + f(x0) + ' ' + f(s * 0.78) + 'V' + f(s * (0.45 - (i === 1 ? 0.1 : 0)));
        }
        return '<path d="' + d0 + '" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.42"/>' +
          '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.78) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.7) + ' ' + f(s * 0.84) + ' ' + f(s * 0.78) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>';
      }
      var lo = '', hi = '';
      for (var j = 0; j < 5; j++) {
        var x = s * (0.18 + j * 0.16);
        var yB = s * (0.82 - 0.08 * Math.sin(j * 1.2));
        var len = s * 0.68 * hs[j];
        lo += 'M' + f(x) + ' ' + f(yB) + 'V' + f(yB - len * 0.5);
        hi += 'M' + f(x) + ' ' + f(yB - len * 0.5) + 'V' + f(yB - len);
      }
      return '<path d="' + hi + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.09) + '" opacity="0.45"/>' +
        '<path d="' + lo + '" stroke="' + c.ink + '" stroke-width="' + f(s * 0.09) + '" opacity="0.95"/>' +
        '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.82) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.7) + ' ' + f(s * 0.88) + ' ' + f(s * 0.8) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="M' + f(s * 0.3) + ' ' + f(s * 0.78) + 'V' + f(s * 0.54) + 'M' + f(s * 0.5) + ' ' + f(s * 0.76) + 'V' + f(s * 0.44) + 'M' + f(s * 0.7) + ' ' + f(s * 0.78) + 'V' + f(s * 0.56) + '" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.32"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.82) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.68) + ' ' + f(s * 0.86) + ' ' + f(s * 0.82) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.6"/>' +
          '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.32) + 'V' + f(s * 0.16) + 'H' + f(s * 0.34) + 'M' + f(s * 0.66) + ' ' + f(s * 0.16) + 'H' + f(s * 0.84) + 'V' + f(s * 0.32) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>';
      }
      var hs = [0.45, 0.75, 0.9, 0.68, 0.5];
      var lo = '', hi = '';
      for (var i = 0; i < 5; i++) {
        var x = s * (0.18 + i * 0.16);
        var yb = s * 0.82, len = s * 0.64 * hs[i];
        lo += 'M' + f(x) + ' ' + f(yb) + 'V' + f(yb - len * 0.5);
        hi += 'M' + f(x) + ' ' + f(yb - len * 0.5) + 'V' + f(yb - len);
      }
      var base = '<path d="' + hi + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.1) + '" opacity="0.5"/>' +
        '<path d="' + lo + '" stroke="' + c.ink + '" stroke-width="' + f(s * 0.1) + '"/>';
      if (!today) return base;
      return base + '<path d="M' + f(s * 0.1) + ' ' + f(s * 0.86) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.75) + ' ' + f(s * 0.9) + ' ' + f(s * 0.86) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.16) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.08) + ' ' + f(s * 0.84) + ' ' + f(s * 0.16) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var lo = '', hi = '', st = '';
      for (var i = 0; i < 15; i++) {
        var t = (i + 0.5) / 15;
        var x = m - r * 0.78 + t * r * 1.56;
        var yb = m + r * 0.25 + Math.sin(t * PI * 2.2) * r * 0.22;
        var len = r * (0.42 + 0.36 * Math.sin(t * PI));
        var yTop = cl(yb - len, m - r * 0.86, yb);
        var yMid = (yb + yTop) * 0.52;
        lo += 'M' + f(x) + ' ' + f(yb) + 'V' + f(yMid);
        hi += 'M' + f(x) + ' ' + f(yMid) + 'V' + f(yTop);
      }
      st += dotD(m - r * 0.45, m - r * 0.52, s * 0.018) + dotD(m + r * 0.38, m - r * 0.58, s * 0.022) + dotD(m + r * 0.52, m - r * 0.32, s * 0.015);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + hi + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.036) + '" opacity="0.42"/>' +
        '<path d="' + lo + '" stroke="' + c.ink + '" stroke-width="' + f(s * 0.036) + '" opacity="0.92"/>' +
        '<path d="' + st + '" fill="' + c.ink + '" opacity="0.8"/>';
    },
    sep: function (w, c) {
      var n = Math.min(40, Math.max(16, Math.floor(w / 10)));
      var lo = '', hi = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * w / n;
        var len = 3 + 4.5 * (0.5 + 0.5 * Math.sin(i * 0.6));
        lo += 'M' + f(x) + ' 8.8V' + f(8.8 - len * 0.45);
        hi += 'M' + f(x) + ' ' + f(8.8 - len * 0.45) + 'V' + f(8.8 - len);
      }
      return '<path d="' + hi + '" stroke="' + c.acc + '" stroke-width="1.6" opacity="0.35"/>' +
        '<path d="' + lo + '" stroke="' + c.ink + '" stroke-width="1.6" opacity="0.88"/>' +
        '<path d="M0 8.8 Q' + f(w * 0.25) + ' 7.4 ' + f(w * 0.5) + ' 8.8 T' + f(w) + ' 8.8" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
    }
  };

  // =========================================================================
  // 05 - Ba tháp: tháp trụ trắng có đai đèn hồng ở đỉnh
  // =========================================================================
  KIT['05'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var pad = 1, bh = h - pad * 2, y = pad;
      var pw = Math.max(0, (w - pad * 2) * p);
      var colW = cl(h * 0.42, 4, 10);
      var s = [];
      // Unfilled cylindrical shaft track
      s.push('<rect x="' + f(pad) + '" y="' + f(y) + '" width="' + f(w - pad * 2) + '" height="' + f(bh) + '" fill="' + c.dim + '" opacity="0.22"/>');
      s.push('<line x1="' + f(pad) + '" y1="' + f(y + bh * 0.26) + '" x2="' + f(w - pad) + '" y2="' + f(y + bh * 0.26) + '" stroke="' + c.ink + '" stroke-width="0.7" opacity="0.22"/>');
      // Subtle bay collar markers along unfilled track
      var bays = 5, bd = '';
      for (var i = 1; i < bays; i++) {
        var bx = pad + (i / bays) * (w - pad * 2);
        bd += 'M' + f(bx) + ' ' + f(y) + 'V' + f(y + bh);
      }
      s.push('<path d="' + bd + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.32"/>');
      if (pw > 1) {
        // White cylindrical monolith shaft with cylinder shading
        s.push('<rect x="' + f(pad) + '" y="' + f(y) + '" width="' + f(pw) + '" height="' + f(bh) + '" fill="' + c.ink + '" opacity="0.88"/>');
        s.push('<rect x="' + f(pad) + '" y="' + f(y + bh * 0.65) + '" width="' + f(pw) + '" height="' + f(bh * 0.35) + '" fill="' + c.dim + '" opacity="0.45"/>');
        // Glowing pink collar band near leading summit!
        var cx = Math.max(pad, pad + pw - colW * 1.4);
        var cw = Math.min(colW, pw);
        s.push('<rect x="' + f(cx - 1) + '" y="' + f(y) + '" width="' + f(Math.min(cw + 2, w - pad - Math.max(pad, cx - 1))) + '" height="' + f(bh) + '" fill="' + c.acc + '" opacity="0.32"/>');
        s.push('<rect x="' + f(cx) + '" y="' + f(y) + '" width="' + f(cw) + '" height="' + f(bh) + '" fill="' + c.acc + '"/>');
      }
      return s.join('');
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var n = 24, rIn = r * 0.65, rOut = r * 0.96, rCol1 = r * 0.87, rCol2 = r * 0.92;
      var pw = cl(r * 0.085, 2.6, 11);
      var bgD = '', bodyD = '', colD = '', capD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var len = rOut - rIn;
        var rc = (rIn + rOut) * 0.5;
        if (t <= p) {
          bodyD += rotRectD(px(rc, a), py(rc, a), len, pw, a);
          colD += rotRectD(px((rCol1 + rCol2) * 0.5, a), py((rCol1 + rCol2) * 0.5, a), rCol2 - rCol1, pw * 1.06, a);
          capD += rotRectD(px(rOut - r * 0.015, a), py(rOut - r * 0.015, a), r * 0.03, pw, a);
        } else {
          bgD += rotRectD(px(rc, a), py(rc, a), len, pw * 0.85, a);
        }
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + bodyD + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<path d="' + colD + '" fill="' + c.acc + '"/>' +
        '<path d="' + capD + '" fill="' + c.ink + '"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, bw = Math.max(2, step * 0.62);
      var bodyD = '', shadeD = '', colD = '', glowD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step - bw * 0.5;
        var bh = Math.max(2, v[i] * (h - 2));
        var y = h - bh;
        bodyD += rectD(x, y, bw, bh);
        shadeD += rectD(x + bw * 0.62, y, bw * 0.38, bh);
        if (bh >= 4) {
          var ch = cl(bh * 0.16, 1.5, 4);
          var cy = y + Math.min(ch * 0.9, bh * 0.15);
          colD += rectD(x, cy, bw, ch);
          glowD += rectD(cl(x - 0.8, 0, w), cy - 0.5, Math.min(bw + 1.6, w - cl(x - 0.8, 0, w)), ch + 1);
        }
      }
      return '<path d="' + bodyD + '" fill="' + c.ink + '" opacity="0.9"/>' +
        '<path d="' + shadeD + '" fill="' + c.dim + '" opacity="0.45"/>' +
        '<path d="' + glowD + '" fill="' + c.acc + '" opacity="0.32"/>' +
        '<path d="' + colD + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 2.5;
      var lineD = '', towerD = '', colD = '';
      var stride = Math.max(1, Math.floor(n / 10));
      var tw = cl((w / Math.min(n, 10)) * 0.24, 3, 9);
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        lineD += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
        if (i % stride === 0 || i === n - 1) {
          var tx = cl(x - tw * 0.5, 0.5, w - tw - 0.5);
          var bh = h - y;
          towerD += rectD(tx, y, tw, bh);
          if (bh > 4) colD += rectD(tx, y + Math.min(2.5, bh * 0.2), tw, Math.min(2.4, bh * 0.2));
        }
      }
      return '<path d="' + towerD + '" fill="' + c.dim + '" opacity="0.3"/>' +
        '<path d="' + lineD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<path d="' + colD + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<rect x="' + f(s * 0.36) + '" y="' + f(s * 0.14) + '" width="' + f(s * 0.28) + '" height="' + f(s * 0.74) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.5"/>' +
          '<line x1="' + f(s * 0.36) + '" y1="' + f(s * 0.28) + '" x2="' + f(s * 0.64) + '" y2="' + f(s * 0.28) + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>';
      }
      // Three monolith towers with pink top collars!
      var bodies = rectD(s * 0.14, s * 0.34, s * 0.18, s * 0.54) +
        rectD(s * 0.41, s * 0.14, s * 0.2, s * 0.74) +
        rectD(s * 0.7, s * 0.44, s * 0.16, s * 0.44);
      var collars = rectD(s * 0.14, s * 0.42, s * 0.18, s * 0.08) +
        rectD(s * 0.41, s * 0.23, s * 0.2, s * 0.09) +
        rectD(s * 0.7, s * 0.51, s * 0.16, s * 0.07);
      return '<path d="' + bodies + '" fill="' + c.ink + '"/>' +
        '<path d="' + collars + '" fill="' + c.acc + '"/>' +
        '<line x1="' + f(s * 0.08) + '" y1="' + f(s * 0.88) + '" x2="' + f(s * 0.92) + '" y2="' + f(s * 0.88) + '" stroke="' + c.dim + '" stroke-width="1.2"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<rect x="' + f(s * 0.38) + '" y="' + f(s * 0.24) + '" width="' + f(s * 0.24) + '" height="' + f(s * 0.62) + '" fill="' + c.dim + '" opacity="0.25"/>';
      }
      if (!on && today) {
        return '<rect x="' + f(s * 0.32) + '" y="' + f(s * 0.14) + '" width="' + f(s * 0.36) + '" height="' + f(s * 0.72) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<rect x="' + f(s * 0.32) + '" y="' + f(s * 0.26) + '" width="' + f(s * 0.36) + '" height="' + f(s * 0.12) + '" fill="' + c.acc + '"/>';
      }
      if (on && !today) {
        return '<rect x="' + f(s * 0.34) + '" y="' + f(s * 0.16) + '" width="' + f(s * 0.32) + '" height="' + f(s * 0.7) + '" fill="' + c.ink + '"/>' +
          '<rect x="' + f(s * 0.54) + '" y="' + f(s * 0.16) + '" width="' + f(s * 0.12) + '" height="' + f(s * 0.7) + '" fill="' + c.dim + '" opacity="0.45"/>' +
          '<rect x="' + f(s * 0.34) + '" y="' + f(s * 0.27) + '" width="' + f(s * 0.32) + '" height="' + f(s * 0.11) + '" fill="' + c.acc + '"/>';
      }
      // on && today: 3 towers + glowing halo base
      var b = rectD(s * 0.14, s * 0.36, s * 0.18, s * 0.5) +
        rectD(s * 0.4, s * 0.14, s * 0.22, s * 0.72) +
        rectD(s * 0.7, s * 0.42, s * 0.16, s * 0.44);
      var k = rectD(s * 0.14, s * 0.44, s * 0.18, s * 0.09) +
        rectD(s * 0.4, s * 0.24, s * 0.22, s * 0.11) +
        rectD(s * 0.7, s * 0.49, s * 0.16, s * 0.08);
      return '<path d="' + b + '" fill="' + c.ink + '"/>' +
        '<path d="' + k + '" fill="' + c.acc + '"/>' +
        '<line x1="' + f(s * 0.08) + '" y1="' + f(s * 0.88) + '" x2="' + f(s * 0.92) + '" y2="' + f(s * 0.88) + '" stroke="' + c.acc + '" stroke-width="1.5"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      // 3 iconic towers on gentle horizon hill
      var t1 = rectD(s * 0.2, s * 0.34, s * 0.11, s * 0.4);
      var t2 = rectD(s * 0.46, s * 0.44, s * 0.08, s * 0.3);
      var t3 = rectD(s * 0.66, s * 0.2, s * 0.14, s * 0.54);
      var sh = rectD(s * 0.27, s * 0.34, s * 0.04, s * 0.4) +
        rectD(s * 0.51, s * 0.44, s * 0.03, s * 0.3) +
        rectD(s * 0.75, s * 0.2, s * 0.05, s * 0.54);
      var col = rectD(s * 0.2, s * 0.4, s * 0.11, s * 0.045) +
        rectD(s * 0.46, s * 0.48, s * 0.08, s * 0.038) +
        rectD(s * 0.66, s * 0.27, s * 0.14, s * 0.055);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.45"/>' +
        '<path d="' + t1 + t2 + t3 + '" fill="' + c.ink + '"/>' +
        '<path d="' + sh + '" fill="' + c.dim + '" opacity="0.45"/>' +
        '<path d="' + col + '" fill="' + c.acc + '"/>' +
        '<path d="M' + f(m - r * 0.86) + ' ' + f(s * 0.74) + 'Q' + f(m) + ' ' + f(s * 0.64) + ' ' + f(m + r * 0.86) + ' ' + f(s * 0.74) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4"/>';
    },
    sep: function (w, c) {
      var xs = [w * 0.22, w * 0.5, w * 0.76];
      var b = '', k = '';
      for (var i = 0; i < 3; i++) {
        var tw = i === 1 ? 5 : 3.6;
        var th = i === 1 ? 8 : 6.2;
        var y = 9.2 - th;
        b += rectD(xs[i] - tw / 2, y, tw, th);
        k += rectD(xs[i] - tw / 2, y + 1.4, tw, 1.5);
      }
      return '<line x1="0" y1="9.2" x2="' + f(w) + '" y2="9.2" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + b + '" fill="' + c.ink + '"/>' +
        '<path d="' + k + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 06 - Mây hồng: cụm mây tròn chồng lên nhau, bông xốp
  // =========================================================================
  KIT['06'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var r = cl(h * 0.38, 2.5, 9.5);
      var n = Math.min(28, Math.max(10, Math.floor(w / (r * 1.4))));
      var bgD = '', baseD = '', midD = '', topD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var cx = cl(r + t * (w - r * 2), r, w - r);
        var pr = r * (0.72 + 0.34 * (0.5 + 0.5 * Math.sin(i * 1.7)));
        var cy = cl(h - pr * 0.95 - (i % 2) * h * 0.14, pr, h - pr);
        if (t <= p) {
          baseD += dotD(cx, cl(cy + pr * 0.2, pr, h - pr), pr);
          midD += dotD(cx, cy, pr * 0.9);
          topD += dotD(cl(cx - pr * 0.16, pr * 0.6, w - pr * 0.6), cl(cy - pr * 0.22, pr * 0.6, h - pr * 0.6), pr * 0.58);
        } else {
          bgD += dotD(cx, cy, pr * 0.82);
        }
      }
      var out = '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>';
      if (p > 0.005) {
        out += '<path d="' + baseD + '" fill="' + c.dim + '" opacity="0.52"/>' +
          '<path d="' + midD + '" fill="' + c.acc + '" opacity="0.88"/>' +
          '<path d="' + topD + '" fill="' + c.ink + '" opacity="0.95"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var n = 26, rm = r * 0.81;
      var bgD = '', shD = '', midD = '', hiD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var pr = r * (0.095 + 0.042 * Math.sin(i * 2.1));
        var rr = cl(rm + (i % 2 === 0 ? -r * 0.02 : r * 0.02), r * 0.64 + pr, r * 0.98 - pr);
        var cx = px(rr, a), cy = py(rr, a);
        if (t <= p) {
          shD += dotD(cx, cy, pr);
          midD += dotD(cx * 0.98, cy * 0.98, pr * 0.86);
          hiD += dotD(cx + pr * 0.14, cy - pr * 0.16, pr * 0.54);
        } else {
          bgD += dotD(cx, cy, pr * 0.82);
        }
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + shD + '" fill="' + c.dim + '" opacity="0.48"/>' +
        '<path d="' + midD + '" fill="' + c.acc + '" opacity="0.9"/>' +
        '<path d="' + hiD + '" fill="' + c.ink + '"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var shD = '', midD = '', topD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var colH = Math.max(3, v[i] * (h - 2));
        var pr = cl(step * 0.56, 2, Math.min(11, h * 0.26));
        var puffs = Math.max(1, Math.min(5, Math.ceil(colH / (pr * 1.15))));
        for (var k = 0; k < puffs; k++) {
          var kt = puffs === 1 ? 0.5 : k / (puffs - 1);
          var cr = pr * (1.0 - kt * 0.25);
          var cx = cl(x + (k % 2 === 0 ? -1 : 1) * cr * 0.2, cr, w - cr);
          var cy = cl(h - cr - kt * Math.max(0, colH - cr * 1.8), cr, h - cr);
          shD += dotD(cx, cl(cy + cr * 0.18, cr, h - cr), cr);
          midD += dotD(cx, cy, cr * 0.88);
          if (k === puffs - 1) topD += dotD(cl(cx - cr * 0.15, cr * 0.5, w - cr * 0.5), cl(cy - cr * 0.15, cr * 0.5, h - cr * 0.5), cr * 0.62);
        }
      }
      return '<path d="' + shD + '" fill="' + c.dim + '" opacity="0.45"/>' +
        '<path d="' + midD + '" fill="' + c.acc + '" opacity="0.82"/>' +
        '<path d="' + topD + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = Math.min(8, h * 0.22);
      var shD = '', midD = '', topD = '', crest = '';
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        var pr = cl((w / n) * 0.52, 3, Math.min(pad * 0.95, 9));
        shD += dotD(x, cl(y + pr * 0.45, pr, h - pr), pr);
        midD += dotD(x, cl(y + pr * 0.1, pr, h - pr), pr * 0.88);
        topD += dotD(x, cl(y - pr * 0.15, pr * 0.6, h - pr * 0.6), pr * 0.55);
        crest += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(cl(y - pr * 0.45, 1, h - 1));
      }
      return '<path d="' + shD + '" fill="' + c.dim + '" opacity="0.32"/>' +
        '<path d="' + midD + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<path d="' + topD + '" fill="' + c.ink + '" opacity="0.95"/>' +
        '<path d="' + crest + '" fill="none" stroke="' + c.ink + '" stroke-width="1" opacity="0.7"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="M' + f(s * 0.24) + ' ' + f(s * 0.72) + 'A' + f(s * 0.16) + ' ' + f(s * 0.16) + ' 0 0 1 ' + f(s * 0.28) + ' ' + f(s * 0.42) + 'A' + f(s * 0.22) + ' ' + f(s * 0.22) + ' 0 0 1 ' + f(s * 0.7) + ' ' + f(s * 0.42) + 'A' + f(s * 0.16) + ' ' + f(s * 0.16) + ' 0 0 1 ' + f(s * 0.76) + ' ' + f(s * 0.72) + 'Z" fill="none" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.52"/>';
      }
      var sh = dotD(s * 0.3, s * 0.62, s * 0.2) + dotD(s * 0.7, s * 0.62, s * 0.19) + dotD(s * 0.5, s * 0.56, s * 0.24);
      var md = dotD(s * 0.32, s * 0.56, s * 0.18) + dotD(s * 0.68, s * 0.56, s * 0.17) + dotD(s * 0.5, s * 0.46, s * 0.24);
      var hi = dotD(s * 0.46, s * 0.36, s * 0.16) + dotD(s * 0.64, s * 0.46, s * 0.11);
      return '<path d="' + sh + '" fill="' + c.dim + '" opacity="0.55"/>' +
        '<path d="' + md + '" fill="' + c.acc + '"/>' +
        '<path d="' + hi + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="' + dotD(s * 0.38, s * 0.58, s * 0.14) + dotD(s * 0.6, s * 0.56, s * 0.16) + '" fill="' + c.dim + '" opacity="0.28"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.24) + ' ' + f(s * 0.74) + 'A' + f(s * 0.16) + ' ' + f(s * 0.16) + ' 0 0 1 ' + f(s * 0.28) + ' ' + f(s * 0.44) + 'A' + f(s * 0.22) + ' ' + f(s * 0.22) + ' 0 0 1 ' + f(s * 0.7) + ' ' + f(s * 0.44) + 'A' + f(s * 0.16) + ' ' + f(s * 0.16) + ' 0 0 1 ' + f(s * 0.76) + ' ' + f(s * 0.74) + 'Z" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<circle cx="' + f(s * 0.5) + '" cy="' + f(s * 0.36) + '" r="' + f(s * 0.08) + '" fill="' + c.ink + '"/>';
      }
      if (on && !today) {
        return '<path d="' + dotD(s * 0.32, s * 0.6, s * 0.18) + dotD(s * 0.68, s * 0.6, s * 0.17) + dotD(s * 0.5, s * 0.48, s * 0.22) + '" fill="' + c.acc + '"/>' +
          '<path d="' + dotD(s * 0.47, s * 0.4, s * 0.14) + '" fill="' + c.ink + '"/>';
      }
      return '<circle cx="' + f(s * 0.5) + '" cy="' + f(s * 0.5) + '" r="' + f(s * 0.44) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" stroke-dasharray="4 2.5"/>' +
        '<path d="' + dotD(s * 0.32, s * 0.62, s * 0.17) + dotD(s * 0.68, s * 0.62, s * 0.16) + dotD(s * 0.5, s * 0.5, s * 0.22) + '" fill="' + c.dim + '" opacity="0.5"/>' +
        '<path d="' + dotD(s * 0.34, s * 0.56, s * 0.15) + dotD(s * 0.66, s * 0.56, s * 0.15) + dotD(s * 0.5, s * 0.44, s * 0.2) + '" fill="' + c.acc + '"/>' +
        '<path d="' + dotD(s * 0.48, s * 0.36, s * 0.13) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var sc = '';
      for (var i = 0; i < 12; i++) {
        var a = i * TAU / 12;
        sc += dotD(m + px(r * 0.84, a), m + py(r * 0.84, a), s * 0.068);
      }
      var sh = dotD(s * 0.34, s * 0.62, s * 0.15) + dotD(s * 0.66, s * 0.62, s * 0.15) + dotD(s * 0.5, s * 0.54, s * 0.19);
      var md = dotD(s * 0.36, s * 0.54, s * 0.14) + dotD(s * 0.64, s * 0.54, s * 0.13) + dotD(s * 0.5, s * 0.43, s * 0.19);
      var hi = dotD(s * 0.46, s * 0.35, s * 0.12) + dotD(s * 0.61, s * 0.45, s * 0.085);
      return '<path d="' + sc + '" fill="' + c.dim + '" opacity="0.28"/>' +
        '<path d="' + sh + '" fill="' + c.dim + '" opacity="0.6"/>' +
        '<path d="' + md + '" fill="' + c.acc + '"/>' +
        '<path d="' + hi + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var n = Math.min(26, Math.max(10, Math.floor(w / 16)));
      var d1 = '', d2 = '', d3 = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var x = cl(4 + t * (w - 8), 3.5, w - 3.5);
        var env = Math.sin(t * PI);
        var pr = 1.6 + env * 2.4;
        var y = 6.2 - env * 1.2;
        d1 += dotD(x, cl(y + 0.8, pr, 10 - pr), pr);
        if (env > 0.35) d2 += dotD(x, y, pr * 0.82);
        if (env > 0.65) d3 += dotD(x - 0.5, y - 0.6, pr * 0.52);
      }
      return '<path d="' + d1 + '" fill="' + c.dim + '" opacity="0.35"/>' +
        '<path d="' + d2 + '" fill="' + c.acc + '" opacity="0.85"/>' +
        '<path d="' + d3 + '" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 07 - Khắc thép: khắc gỗ đen trắng: gạch chéo song song, viền đậm
  // =========================================================================
  KIT['07'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var sw = cl(h * 0.14, 1.3, 2.4), pad = sw * 0.6;
      var x0 = pad, y0 = pad, iw = w - pad * 2, ih = h - pad * 2;
      var fillX = x0 + iw * p;
      // Parallel 45-degree diagonal woodcut hatching
      var step = Math.max(4, h * 0.32);
      var bgH = '', fgH = '';
      for (var s0 = -ih; s0 < iw + ih; s0 += step) {
        // Line from (x0+s0, y0+ih) to (x0+s0+ih, y0)
        var ax = x0 + s0, ay = y0 + ih;
        var bx = x0 + s0 + ih, by = y0;
        // Clip to [x0, x0+iw]
        var tMin = 0, tMax = 1;
        if (ax < x0) tMin = Math.max(tMin, (x0 - ax) / (bx - ax));
        if (bx > x0 + iw) tMax = Math.min(tMax, (x0 + iw - ax) / (bx - ax));
        if (tMin >= tMax) continue;
        var cx1 = ax + (bx - ax) * tMin, cy1 = ay + (by - ay) * tMin;
        var cx2 = ax + (bx - ax) * tMax, cy2 = ay + (by - ay) * tMax;
        if (cx2 <= fillX) {
          fgH += 'M' + f(cx1) + ' ' + f(cy1) + 'L' + f(cx2) + ' ' + f(cy2);
        } else if (cx1 >= fillX) {
          bgH += 'M' + f(cx1) + ' ' + f(cy1) + 'L' + f(cx2) + ' ' + f(cy2);
        } else {
          var tm = (fillX - cx1) / (cx2 - cx1);
          var my = cy1 + (cy2 - cy1) * tm;
          fgH += 'M' + f(cx1) + ' ' + f(cy1) + 'L' + f(fillX) + ' ' + f(my);
          bgH += 'M' + f(fillX) + ' ' + f(my) + 'L' + f(cx2) + ' ' + f(cy2);
        }
      }
      var out = '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(iw) + '" height="' + f(ih) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(sw) + '" opacity="0.45"/>' +
        '<path d="' + bgH + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.22"/>';
      if (p > 0.005) {
        out += '<path d="' + fgH + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, sw * 0.85)) + '"/>' +
          '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(Math.max(1, fillX - x0)) + '" height="' + f(ih) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(sw * 1.1) + '"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rOut = r * 0.95, rIn = r * 0.67, sw = cl(r * 0.032, 1.5, 4);
      var n = 48, bgH = '', fgH = '';
      var slant = 0.24; // slanted woodcut chisel strokes
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var seg = 'M' + f(px(rIn, a - slant * 0.5)) + ' ' + f(py(rIn, a - slant * 0.5)) +
          'L' + f(px(rOut, a + slant * 0.5)) + ' ' + f(py(rOut, a + slant * 0.5));
        if (t <= p) fgH += seg;
        else bgH += seg;
      }
      var out = '<circle cx="0" cy="0" r="' + f(rOut) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.7) + '" opacity="0.35"/>' +
        '<circle cx="0" cy="0" r="' + f(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.65) + '" opacity="0.3"/>' +
        '<path d="' + bgH + '" stroke="' + c.dim + '" stroke-width="0.85" opacity="0.24"/>';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        out += '<path d="' + fgH + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, sw * 0.72)) + '"/>' +
          '<path d="' + arcD(rOut, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(sw * 1.15) + '"/>' +
          '<path d="' + arcD(rIn, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(sw * 0.9) + '"/>' +
          '<line x1="' + f(px(rIn, a2)) + '" y1="' + f(py(rIn, a2)) + '" x2="' + f(px(rOut, a2)) + '" y2="' + f(py(rOut, a2)) + '" stroke="' + c.ink + '" stroke-width="' + f(sw * 1.2) + '"/>';
      }
      return out;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, bw = Math.max(2.5, step * 0.68);
      var boxD = '', hatchD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step - bw * 0.5;
        var bh = Math.max(2, v[i] * (h - 2));
        var y = h - bh - 0.8;
        boxD += rectD(x, y, bw, bh);
        var hs = Math.max(3.5, bw * 0.65);
        for (var hy = y + hs; hy < h - 0.8 + bw; hy += hs) {
          var y1 = Math.min(h - 0.8, hy), x1 = x + (hy - y1);
          var y2 = Math.max(y, hy - bw), x2 = x + (hy - y2);
          if (x1 < x + bw && x2 > x && y1 > y2) {
            hatchD += 'M' + f(cl(x1, x, x + bw)) + ' ' + f(y1) + 'L' + f(cl(x2, x, x + bw)) + ' ' + f(y2);
          }
        }
      }
      return '<path d="' + hatchD + '" stroke="' + c.dim + '" stroke-width="1"/>' +
        '<path d="' + boxD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.45"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 2;
      var d = '', hatch = '';
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
      }
      // 45-degree engraving hatches descending under the ridge
      var cols = Math.min(34, Math.max(14, Math.floor(w / 8)));
      for (var j = 0; j < cols; j++) {
        var t = j / (cols - 1);
        var idx = t * (n - 1);
        var i0 = Math.floor(idx), i1 = Math.min(n - 1, i0 + 1);
        var val = v[i0] + (v[i1] - v[i0]) * (idx - i0);
        var rx = pad + t * (w - pad * 2);
        var ry = pad + (1 - val) * (h - pad * 2);
        var drop = Math.min(h - pad - ry, rx - pad);
        if (drop > 2) {
          hatch += 'M' + f(rx) + ' ' + f(ry) + 'L' + f(rx - drop) + ' ' + f(ry + drop);
        }
      }
      return '<path d="' + hatch + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.58"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="2.1"/>' +
        '<line x1="' + f(pad) + '" y1="' + f(h - pad) + '" x2="' + f(w - pad) + '" y2="' + f(h - pad) + '" stroke="' + c.ink + '" stroke-width="1.3"/>';
    },
    mark: function (on, s, c) {
      var p = s * 0.14, b = s - p * 2;
      if (!on) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.8" opacity="0.55"/>';
      }
      var h = 'M' + f(p) + ' ' + f(p + b * 0.5) + 'L' + f(p + b * 0.5) + ' ' + f(p) +
        'M' + f(p) + ' ' + f(p + b) + 'L' + f(p + b) + ' ' + f(p) +
        'M' + f(p + b * 0.5) + ' ' + f(p + b) + 'L' + f(p + b) + ' ' + f(p + b * 0.5);
      return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.2"/>' +
        '<path d="' + h + '" stroke="' + c.dim + '" stroke-width="1.4"/>' +
        '<path d="M' + f(p + b * 0.2) + ' ' + f(p + b * 0.2) + 'L' + f(p + b * 0.8) + ' ' + f(p + b * 0.8) + '" stroke="' + c.ink + '" stroke-width="2.2"/>';
    },
    cell: function (on, today, s, c) {
      var p = s * 0.14, b = s - p * 2;
      var diag = 'M' + f(p) + ' ' + f(p + b * 0.5) + 'L' + f(p + b * 0.5) + ' ' + f(p) +
        'M' + f(p) + ' ' + f(p + b) + 'L' + f(p + b) + ' ' + f(p) +
        'M' + f(p + b * 0.5) + ' ' + f(p + b) + 'L' + f(p + b) + ' ' + f(p + b * 0.5);
      if (!on && !today) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.35"/>' +
          '<line x1="' + f(p) + '" y1="' + f(p + b) + '" x2="' + f(p + b) + '" y2="' + f(p) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.25"/>';
      }
      if (!on && today) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.2"/>' +
          '<rect x="' + f(p + 3) + '" y="' + f(p + 3) + '" width="' + f(b - 6) + '" height="' + f(b - 6) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>';
      }
      if (on && !today) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8"/>' +
          '<path d="' + diag + '" stroke="' + c.ink + '" stroke-width="1.4"/>';
      }
      // on && today: heavy border + cross-hatch
      var cross = 'M' + f(p) + ' ' + f(p + b * 0.5) + 'L' + f(p + b * 0.5) + ' ' + f(p + b) +
        'M' + f(p) + ' ' + f(p) + 'L' + f(p + b) + ' ' + f(p + b) +
        'M' + f(p + b * 0.5) + ' ' + f(p) + 'L' + f(p + b) + ' ' + f(p + b * 0.5);
      return '<rect x="' + f(s * 0.08) + '" y="' + f(s * 0.08) + '" width="' + f(s * 0.84) + '" height="' + f(s * 0.84) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.4"/>' +
        '<path d="' + diag + cross + '" stroke="' + c.ink + '" stroke-width="1.35"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44, ri = s * 0.25;
      var hd = '';
      for (var i = 0; i < 24; i++) {
        var a = i * TAU / 24;
        hd += 'M' + f(m + px(ri, a - 0.14)) + ' ' + f(m + py(ri, a - 0.14)) +
          'L' + f(m + px(r, a + 0.14)) + ' ' + f(m + py(r, a + 0.14));
      }
      return '<path d="' + hd + '" stroke="' + c.dim + '" stroke-width="1.15"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.3"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(ri) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + diaD(m, m, ri * 0.62, ri * 0.62) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var hd = '', step = 6;
      for (var x = 6; x < w - 6; x += step) {
        hd += 'M' + f(x) + ' 8L' + f(x + 4) + ' 2';
      }
      return '<line x1="2" y1="2" x2="' + f(w - 2) + '" y2="2" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<line x1="2" y1="8" x2="' + f(w - 2) + '" y2="8" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<path d="' + hd + '" stroke="' + c.dim + '" stroke-width="1.2"/>';
    }
  };

  // =========================================================================
  // 08 - Trời Phú Sĩ: in lưới poster du lịch: mảng phẳng, tam giác núi, cánh hoa
  // =========================================================================
  function fujiD(cx, base, bw, bh) {
    // Iconic truncated-top Mt. Fuji polygon
    var tw = bw * 0.24;
    return 'M' + f(cx - bw * 0.5) + ' ' + f(base) +
      'L' + f(cx - tw * 0.5) + ' ' + f(base - bh) +
      'H' + f(cx + tw * 0.5) +
      'L' + f(cx + bw * 0.5) + ' ' + f(base) + 'Z';
  }
  function snowD(cx, base, bw, bh) {
    // Jagged flat screenprint snow-cap on Fuji
    var topY = base - bh, sY = base - bh * 0.58;
    var tw = bw * 0.24, sw = bw * 0.56;
    return 'M' + f(cx - tw * 0.5) + ' ' + f(topY) +
      'H' + f(cx + tw * 0.5) +
      'L' + f(cx + sw * 0.5) + ' ' + f(sY) +
      'L' + f(cx + sw * 0.16) + ' ' + f(sY - bh * 0.1) +
      'L' + f(cx) + ' ' + f(sY + bh * 0.08) +
      'L' + f(cx - sw * 0.18) + ' ' + f(sY - bh * 0.1) +
      'L' + f(cx - sw * 0.5) + ' ' + f(sY) + 'Z';
  }
  function petalD(cx, cy, r, ang) {
    // Notched flat sakura petal
    var ca = Math.cos(ang), sa = Math.sin(ang);
    function pt(lx, ly) { return f(cx + lx * ca - ly * sa) + ' ' + f(cy + lx * sa + ly * ca); }
    return 'M' + pt(0, r) + 'L' + pt(-r * 0.55, 0) + 'L' + pt(-r * 0.32, -r) +
      'L' + pt(0, -r * 0.65) + 'L' + pt(r * 0.32, -r) + 'L' + pt(r * 0.55, 0) + 'Z';
  }

  KIT['08'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var base = h - 1, bh = h - 2;
      var pw = w * p;
      var n = Math.min(18, Math.max(6, Math.floor(w / (h * 1.4))));
      var seg = w / n;
      var bgM = '', fgM = '', snM = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * seg;
        var t = cx / w;
        var bw = seg * 0.94;
        if (t <= p) {
          fgM += fujiD(cx, base, bw, bh);
          snM += snowD(cx, base, bw, bh);
        } else {
          bgM += fujiD(cx, base, bw, bh * 0.82);
        }
      }
      var out = '<rect x="0" y="' + f(base - 1.2) + '" width="' + f(w) + '" height="1.2" fill="' + c.dim + '" opacity="0.35"/>' +
        '<path d="' + bgM + '" fill="' + c.dim + '" opacity="0.24"/>';
      if (p > 0.005) {
        out += '<path d="' + fgM + '" fill="' + c.acc + '"/>' +
          '<path d="' + snM + '" fill="' + c.ink + '"/>' +
          '<path d="' + petalD(cl(pw, h * 0.4, w - h * 0.4), h * 0.5, Math.min(h * 0.44, 6), 0.6) + '" fill="' + c.ink + '"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rIn = r * 0.66, rOut = r * 0.95, rm = (rIn + rOut) * 0.5;
      var n = 20, bgT = '', fgT = '', snT = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU, da = TAU / n * 0.42;
        var x1 = px(rIn, a - da), y1 = py(rIn, a - da);
        var x2 = px(rIn, a + da), y2 = py(rIn, a + da);
        var x3 = px(rOut, a), y3 = py(rOut, a);
        var tri = 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x3) + ' ' + f(y3) + 'L' + f(x2) + ' ' + f(y2) + 'Z';
        if (t <= p) {
          fgT += tri;
          var rs = rIn + (rOut - rIn) * 0.56;
          snT += 'M' + f(px(rs, a - da * 0.42)) + ' ' + f(py(rs, a - da * 0.42)) +
            'L' + f(x3) + ' ' + f(y3) +
            'L' + f(px(rs, a + da * 0.42)) + ' ' + f(py(rs, a + da * 0.42)) + 'Z';
        } else {
          bgT += tri;
        }
      }
      var out = '<path d="' + bgT + '" fill="' + c.dim + '" opacity="0.24"/>';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        out += '<path d="' + fgT + '" fill="' + c.acc + '"/>' +
          '<path d="' + snT + '" fill="' + c.ink + '"/>' +
          '<path d="' + petalD(px(rm, a2), py(rm, a2), r * 0.09, a2 + PI / 2) + '" fill="' + c.ink + '"/>';
      }
      return out;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var mtD = '', snD = '';
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(2, v[i] * (h - 2));
        var bw = step * 1.12;
        // Clamp mountain base corners cleanly within 0..w
        var xL = Math.max(0, cx - bw * 0.5), xR = Math.min(w, cx + bw * 0.5);
        var tw = Math.min(bw * 0.24, (xR - xL) * 0.4);
        mtD += 'M' + f(xL) + ' ' + f(h) + 'L' + f(cx - tw * 0.5) + ' ' + f(h - bh) +
          'H' + f(cx + tw * 0.5) + 'L' + f(xR) + ' ' + f(h) + 'Z';
        if (bh > 5) snD += snowD(cx, h, xR - xL, bh);
      }
      return '<path d="' + mtD + '" fill="' + c.acc + '"/>' +
        '<path d="' + snD + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 2;
      var area = 'M' + f(pad) + ' ' + f(h - pad);
      var ridge = '', snow = '', petals = '';
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        area += 'L' + f(x) + ' ' + f(y);
        ridge += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
        // Flat snow cap on local peaks
        if (i > 0 && i < n - 1 && v[i] >= v[i - 1] && v[i] >= v[i + 1] && v[i] > 0.35) {
          var sw = Math.min(18, (w / n) * 1.4), sh = Math.min(10, (h - y) * 0.32);
          snow += 'M' + f(x) + ' ' + f(y) + 'L' + f(x + sw * 0.5) + ' ' + f(y + sh) +
            'L' + f(x) + ' ' + f(y + sh * 0.72) + 'L' + f(x - sw * 0.5) + ' ' + f(y + sh) + 'Z';
        }
      }
      area += 'L' + f(w - pad) + ' ' + f(h - pad) + 'Z';
      petals += petalD(w * 0.22, h * 0.22, Math.min(4.5, h * 0.1), 0.5) +
        petalD(w * 0.78, h * 0.2, Math.min(4, h * 0.09), -0.6);
      return '<path d="' + area + '" fill="' + c.acc + '" opacity="0.58"/>' +
        '<path d="' + snow + '" fill="' + c.ink + '"/>' +
        '<path d="' + ridge + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<path d="' + petals + '" fill="' + c.ink + '" opacity="0.88"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="' + fujiD(s * 0.5, s * 0.82, s * 0.76, s * 0.58) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.55"/>';
      }
      return '<path d="' + fujiD(s * 0.5, s * 0.84, s * 0.78, s * 0.62) + '" fill="' + c.acc + '"/>' +
        '<path d="' + snowD(s * 0.5, s * 0.84, s * 0.78, s * 0.62) + '" fill="' + c.ink + '"/>' +
        '<path d="' + petalD(s * 0.8, s * 0.24, s * 0.12, 0.5) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="' + fujiD(s * 0.5, s * 0.78, s * 0.62, s * 0.44) + '" fill="' + c.dim + '" opacity="0.26"/>';
      }
      if (!on && today) {
        return '<rect x="' + f(s * 0.1) + '" y="' + f(s * 0.1) + '" width="' + f(s * 0.8) + '" height="' + f(s * 0.8) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<path d="' + fujiD(s * 0.5, s * 0.78, s * 0.56, s * 0.42) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      if (on && !today) {
        return '<path d="' + fujiD(s * 0.5, s * 0.84, s * 0.76, s * 0.62) + '" fill="' + c.acc + '"/>' +
          '<path d="' + snowD(s * 0.5, s * 0.84, s * 0.76, s * 0.62) + '" fill="' + c.ink + '"/>';
      }
      // on && today: bold travel poster card
      return '<rect x="' + f(s * 0.08) + '" y="' + f(s * 0.08) + '" width="' + f(s * 0.84) + '" height="' + f(s * 0.84) + '" fill="' + c.ink + '" opacity="0.22" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<path d="' + fujiD(s * 0.5, s * 0.82, s * 0.68, s * 0.54) + '" fill="' + c.acc + '"/>' +
        '<path d="' + snowD(s * 0.5, s * 0.82, s * 0.68, s * 0.54) + '" fill="' + c.ink + '"/>' +
        '<path d="' + petalD(s * 0.78, s * 0.24, s * 0.11, 0.4) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="' + c.dim + '" opacity="0.16" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(s * 0.34) + '" r="' + f(s * 0.12) + '" fill="' + c.acc + '"/>' +
        '<path d="' + fujiD(m, s * 0.78, s * 0.72, s * 0.48) + '" fill="' + c.acc + '"/>' +
        '<path d="' + snowD(m, s * 0.78, s * 0.72, s * 0.48) + '" fill="' + c.ink + '"/>' +
        '<path d="' + petalD(s * 0.26, s * 0.3, s * 0.075, -0.5) + petalD(s * 0.76, s * 0.36, s * 0.07, 0.7) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5;
      return '<line x1="0" y1="8.5" x2="' + f(w) + '" y2="8.5" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.45"/>' +
        '<path d="' + fujiD(m, 8.5, 20, 7.5) + '" fill="' + c.acc + '"/>' +
        '<path d="' + snowD(m, 8.5, 20, 7.5) + '" fill="' + c.ink + '"/>' +
        '<path d="' + petalD(m - 18, 5, 3.2, -0.5) + petalD(m + 18, 5, 3.2, 0.5) + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 09 - Vệt đèn đỏ: ống neon đỏ có đầu bịt và khoảng hở
  // =========================================================================
  KIT['09'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var my = h * 0.5, segs = Math.min(8, Math.max(4, Math.floor(w / 46)));
      var gap = cl(w * 0.025, 5, 11), capW = cl(h * 0.22, 2.2, 4.5);
      var segW = (w - gap * (segs - 1)) / segs;
      var tubeH = cl(h * 0.36, 2.6, 8), capH = Math.min(h - 1, tubeH * 1.65);
      var bgT = '', fgT = '', glowT = '', coreT = '', capD = '';
      for (var i = 0; i < segs; i++) {
        var sx = i * (segW + gap);
        var x1 = sx + capW, x2 = sx + segW - capW;
        if (x2 <= x1) continue;
        // Electrode end-caps on both ends of each glass tube
        capD += rectD(sx, my - capH * 0.5, capW, capH) + rectD(x2, my - capH * 0.5, capW, capH);
        var segStart = sx / w, segEnd = (sx + segW) / w;
        var lit = cl((p - segStart) / (segEnd - segStart), 0, 1);
        bgT += 'M' + f(x1) + ' ' + f(my) + 'H' + f(x2);
        if (lit > 0.02) {
          var lx = x1 + (x2 - x1) * lit;
          glowT += 'M' + f(x1) + ' ' + f(my) + 'H' + f(lx);
          fgT += 'M' + f(x1) + ' ' + f(my) + 'H' + f(lx);
          coreT += 'M' + f(x1) + ' ' + f(my) + 'H' + f(lx);
        }
      }
      return '<path d="' + bgT + '" stroke="' + c.dim + '" stroke-width="' + f(tubeH) + '" opacity="0.22"/>' +
        '<path d="' + glowT + '" stroke="' + c.acc + '" stroke-width="' + f(Math.min(h - 0.8, tubeH * 2.1)) + '" opacity="0.28"/>' +
        '<path d="' + fgT + '" stroke="' + c.acc + '" stroke-width="' + f(tubeH) + '"/>' +
        '<path d="' + coreT + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, tubeH * 0.34)) + '"/>' +
        '<path d="' + capD + '" fill="' + c.dim + '"/>';
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.81, segs = 8, gap = 0.14;
      var segA = TAU / segs, tw = cl(r * 0.085, 3, 12);
      var bgT = '', glowT = '', fgT = '', coreT = '', caps = '';
      for (var i = 0; i < segs; i++) {
        var a1 = TOP + i * segA + gap * 0.5;
        var a2 = TOP + (i + 1) * segA - gap * 0.5;
        // Perpendicular electrode end-caps at both ends of each neon arc
        caps += rotRectD(px(rm, a1), py(rm, a1), tw * 1.45, r * 0.032, a1) +
          rotRectD(px(rm, a2), py(rm, a2), tw * 1.45, r * 0.032, a2);
        bgT += arcD(rm, a1, a2);
        var s0 = i / segs, s1 = (i + 1) / segs;
        var lit = cl((p - s0) / (s1 - s0), 0, 1);
        if (lit > 0.02) {
          var la = a1 + (a2 - a1) * lit;
          var segArc = arcD(rm, a1, la);
          glowT += segArc; fgT += segArc; coreT += segArc;
        }
      }
      return '<path d="' + bgT + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(tw) + '" opacity="0.22"/>' +
        '<path d="' + glowT + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(tw * 2.1) + '" opacity="0.26"/>' +
        '<path d="' + fgT + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(tw) + '"/>' +
        '<path d="' + coreT + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, tw * 0.34)) + '"/>' +
        '<path d="' + caps + '" fill="' + c.dim + '"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var tw = cl(step * 0.42, 2, 6), capH = 2.2, gap = 2;
      var tubeD = '', coreD = '', capD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var len = v[i] * (h - gap - capH * 2 - 1);
        var yBot = h - gap;
        capD += rectD(x - tw * 0.72, yBot - capH, tw * 1.44, capH);
        if (len > 1.5) {
          var yTop = yBot - capH - len;
          tubeD += 'M' + f(x) + ' ' + f(yBot - capH) + 'V' + f(yTop);
          coreD += 'M' + f(x) + ' ' + f(yBot - capH) + 'V' + f(yTop);
          capD += rectD(x - tw * 0.72, Math.max(0.5, yTop - capH), tw * 1.44, capH);
        }
      }
      return '<path d="' + tubeD + '" stroke="' + c.acc + '" stroke-width="' + f(tw * 1.9) + '" opacity="0.26"/>' +
        '<path d="' + tubeD + '" stroke="' + c.acc + '" stroke-width="' + f(tw) + '"/>' +
        '<path d="' + coreD + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.9, tw * 0.35)) + '"/>' +
        '<path d="' + capD + '" fill="' + c.dim + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 4;
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push([pad + (i / (n - 1)) * (w - pad * 2), pad + (1 - v[i]) * (h - pad * 2)]);
      }
      // Split into 3-4 gapped neon tube sections with end-caps
      var segs = Math.min(4, Math.max(2, Math.floor(n / 3)));
      var d = '', caps = '';
      for (var s0 = 0; s0 < segs; s0++) {
        var a = Math.floor(s0 * n / segs);
        var b = Math.min(n - 1, Math.floor((s0 + 1) * n / segs) - 1);
        if (b <= a) continue;
        d += 'M' + f(pts[a][0]) + ' ' + f(pts[a][1]);
        for (var j = a + 1; j <= b; j++) d += 'L' + f(pts[j][0]) + ' ' + f(pts[j][1]);
        caps += rectD(pts[a][0] - 2, pts[a][1] - 2.5, 4, 5) + rectD(pts[b][0] - 2, pts[b][1] - 2.5, 4, 5);
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="6.5" opacity="0.26" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1" stroke-linejoin="round"/>' +
        '<path d="' + caps + '" fill="' + c.dim + '"/>';
    },
    mark: function (on, s, c) {
      var r = s * 0.34, m = s * 0.5;
      var d = arcD(r, 0.5, TAU - 0.5, m, m);
      var c1 = dotD(m + px(r, 0.5), m + py(r, 0.5), s * 0.065);
      var c2 = dotD(m + px(r, TAU - 0.5), m + py(r, TAU - 0.5), s * 0.065);
      if (!on) {
        return '<path d="' + d + '" fill="none" stroke="' + c.dim + '" stroke-width="2" opacity="0.4"/>' +
          '<path d="' + c1 + c2 + '" fill="' + c.dim + '" opacity="0.65"/>';
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.18) + '" opacity="0.32"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.1) + '"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.038)) + '"/>' +
        '<path d="' + c1 + c2 + '" fill="' + c.dim + '"/>';
    },
    cell: function (on, today, s, c) {
      var p = s * 0.16, e = s - p;
      var capL = rectD(p - 1, s * 0.41, 2.2, s * 0.18) + rectD(e - 1.2, s * 0.41, 2.2, s * 0.18);
      if (!on && !today) {
        return '<line x1="' + f(p + 1) + '" y1="' + f(s * 0.5) + '" x2="' + f(e - 1) + '" y2="' + f(s * 0.5) + '" stroke="' + c.dim + '" stroke-width="2" opacity="0.28"/>' +
          '<path d="' + capL + '" fill="' + c.dim + '" opacity="0.45"/>';
      }
      if (!on && today) {
        var g = 'M' + f(p) + ' ' + f(s * 0.36) + 'V' + f(p) + 'H' + f(s * 0.38) +
          'M' + f(s * 0.62) + ' ' + f(p) + 'H' + f(e) + 'V' + f(s * 0.36) +
          'M' + f(e) + ' ' + f(s * 0.64) + 'V' + f(e) + 'H' + f(s * 0.62) +
          'M' + f(s * 0.38) + ' ' + f(e) + 'H' + f(p) + 'V' + f(s * 0.64);
        return '<path d="' + g + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.35"/>' +
          '<path d="' + g + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<path d="' + g + '" fill="none" stroke="' + c.ink + '" stroke-width="0.7"/>';
      }
      if (on && !today) {
        return '<line x1="' + f(p + 1.5) + '" y1="' + f(s * 0.5) + '" x2="' + f(e - 1.5) + '" y2="' + f(s * 0.5) + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.3) + '" opacity="0.32"/>' +
          '<line x1="' + f(p + 1.5) + '" y1="' + f(s * 0.5) + '" x2="' + f(e - 1.5) + '" y2="' + f(s * 0.5) + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.16) + '"/>' +
          '<line x1="' + f(p + 1.5) + '" y1="' + f(s * 0.5) + '" x2="' + f(e - 1.5) + '" y2="' + f(s * 0.5) + '" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<path d="' + capL + '" fill="' + c.dim + '"/>';
      }
      // on && today: neon loop frame + inner blazing neon tube
      var ring = arcD(s * 0.38, 0.35, PI - 0.35, s * 0.5, s * 0.5) + arcD(s * 0.38, PI + 0.35, TAU - 0.35, s * 0.5, s * 0.5);
      return '<path d="' + ring + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.35"/>' +
        '<path d="' + ring + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
        '<line x1="' + f(s * 0.24) + '" y1="' + f(s * 0.5) + '" x2="' + f(s * 0.76) + '" y2="' + f(s * 0.5) + '" stroke="' + c.acc + '" stroke-width="4.5" opacity="0.4"/>' +
        '<line x1="' + f(s * 0.24) + '" y1="' + f(s * 0.5) + '" x2="' + f(s * 0.76) + '" y2="' + f(s * 0.5) + '" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + rectD(s * 0.2, s * 0.4, 2, s * 0.2) + rectD(s * 0.76, s * 0.4, 2, s * 0.2) + '" fill="' + c.dim + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r1 = s * 0.42, r2 = s * 0.28;
      var a = arcD(r1, 0.22, PI - 0.22, m, m) + arcD(r1, PI + 0.22, TAU - 0.22, m, m) +
        arcD(r2, -PI / 2 + 0.35, PI / 2 - 0.35, m, m) + arcD(r2, PI / 2 + 0.35, 3 * PI / 2 - 0.35, m, m);
      var caps = rotRectD(m + px(r1, 0.22), m + py(r1, 0.22), s * 0.08, s * 0.03, 0.22) +
        rotRectD(m + px(r1, PI - 0.22), m + py(r1, PI - 0.22), s * 0.08, s * 0.03, PI - 0.22) +
        rotRectD(m + px(r1, PI + 0.22), m + py(r1, PI + 0.22), s * 0.08, s * 0.03, PI + 0.22) +
        rotRectD(m + px(r1, TAU - 0.22), m + py(r1, TAU - 0.22), s * 0.08, s * 0.03, TAU - 0.22);
      return '<path d="' + a + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.095) + '" opacity="0.28"/>' +
        '<path d="' + a + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.045) + '"/>' +
        '<path d="' + a + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.016)) + '"/>' +
        '<line x1="' + f(s * 0.32) + '" y1="' + f(m) + '" x2="' + f(s * 0.68) + '" y2="' + f(m) + '" stroke="' + c.acc + '" stroke-width="' + f(s * 0.05) + '"/>' +
        '<line x1="' + f(s * 0.32) + '" y1="' + f(m) + '" x2="' + f(s * 0.68) + '" y2="' + f(m) + '" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.018)) + '"/>' +
        '<path d="' + caps + '" fill="' + c.dim + '"/>';
    },
    sep: function (w, c) {
      var g = Math.min(12, w * 0.05), cw = 3.5;
      var s1 = w * 0.28, s2 = w * 0.72;
      var tubes = 'M' + f(cw) + ' 5H' + f(s1 - g - cw) +
        'M' + f(s1 + cw) + ' 5H' + f(s2 - cw) +
        'M' + f(s2 + g + cw) + ' 5H' + f(w - cw);
      var caps = rectD(0, 2.5, cw, 5) + rectD(s1 - g - cw, 2.5, cw, 5) +
        rectD(s1, 2.5, cw, 5) + rectD(s2 - cw, 2.5, cw, 5) +
        rectD(s2 + g, 2.5, cw, 5) + rectD(w - cw, 2.5, cw, 5);
      return '<path d="' + tubes + '" stroke="' + c.acc + '" stroke-width="5.2" opacity="0.28"/>' +
        '<path d="' + tubes + '" stroke="' + c.acc + '" stroke-width="2.4"/>' +
        '<path d="' + tubes + '" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<path d="' + caps + '" fill="' + c.dim + '"/>';
    }
  };

  // =========================================================================
  // 10 - Mặt trời đỏ: mảng khoét trong mặt trời: các vạch ngang dày dần kiểu hoàng hôn retro
  // =========================================================================
  KIT['10'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      // Horizontal retro sunset bands growing progressively thicker from top to bottom
      var strips = [
        { y: 0.04, t: 0.08 },
        { y: 0.20, t: 0.13 },
        { y: 0.42, t: 0.19 },
        { y: 0.70, t: 0.28 }
      ];
      var pw = w * p;
      var bgD = '', fgD = '', accD = '';
      for (var i = 0; i < strips.length; i++) {
        var sy = strips[i].y * h, sh = strips[i].t * h;
        bgD += rectD(0, sy, w, sh);
        if (pw > 0.5) {
          if (i < 2) fgD += rectD(0, sy, pw, sh);
          else accD += rectD(0, sy, pw, sh);
        }
      }
      var out = '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.24"/>';
      if (pw > 0.5) {
        out += '<path d="' + fgD + '" fill="' + c.ink + '"/>' +
          '<path d="' + accD + '" fill="' + c.acc + '"/>' +
          '<line x1="' + f(cl(pw, 0.8, w - 0.8)) + '" y1="0" x2="' + f(cl(pw, 0.8, w - 0.8)) + '" y2="' + f(h) + '" stroke="' + c.acc + '" stroke-width="1.5"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // 4 concentric retro sunset bands thickening progressively inward (outer thin -> inner thick)
      var bands = [
        { rad: r * 0.94, sw: r * 0.025, col: c.dim },
        { rad: r * 0.88, sw: r * 0.042, col: c.ink },
        { rad: r * 0.80, sw: r * 0.062, col: c.ink },
        { rad: r * 0.695, sw: r * 0.085, col: c.acc }
      ];
      var s = [];
      for (var i = 0; i < bands.length; i++) {
        s.push('<circle cx="0" cy="0" r="' + f(bands[i].rad) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(bands[i].sw) + '" opacity="0.2"/>');
      }
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        for (var j = 0; j < bands.length; j++) {
          s.push('<path d="' + arcD(bands[j].rad, TOP, a2) + '" fill="none" stroke="' + bands[j].col + '" stroke-width="' + f(bands[j].sw) + '"/>');
        }
        // Horizontal retro sunset slice-ticks at leading edge
        var ex = px(r * 0.81, a2), ey = py(r * 0.81, a2);
        s.push('<line x1="' + f(px(r * 0.65, a2)) + '" y1="' + f(py(r * 0.65, a2)) + '" x2="' + f(px(r * 0.96, a2)) + '" y2="' + f(py(r * 0.96, a2)) + '" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1.5, r * 0.025)) + '"/>');
      }
      return s.join('');
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, bw = Math.max(2, step * 0.72);
      // Horizontal sunset slices that thicken progressively toward y=h
      var bands = 7;
      var topD = '', botD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step - bw * 0.5;
        var maxH = v[i] * (h - 1);
        var yMin = h - maxH;
        for (var b = 0; b < bands; b++) {
          // b=0 top (thin), b=bands-1 bottom (thick)
          var t0 = b / bands, t1 = (b + 1) / bands;
          var slotY = t0 * h, slotH = (t1 - t0) * h;
          var fillFrac = 0.28 + 0.64 * (b / (bands - 1));
          var barH = slotH * fillFrac;
          var barY = slotY + (slotH - barH);
          if (barY + barH > yMin + 0.5) {
            var cy = Math.max(barY, yMin);
            var ch = barY + barH - cy;
            if (ch > 0.4) {
              if (b < 4) topD += rectD(x, cy, bw, ch);
              else botD += rectD(x, cy, bw, ch);
            }
          }
        }
      }
      return '<path d="' + topD + '" fill="' + c.ink + '"/>' +
        '<path d="' + botD + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 1.5;
      // Progressive-thickness horizontal retro slices clipped under the curve v!
      var slices = 8;
      var topD = '', botD = '', ridge = '';
      var xs = [], ys = [];
      for (var i = 0; i < n; i++) {
        xs.push(pad + (i / (n - 1)) * (w - pad * 2));
        ys.push(pad + (1 - v[i]) * (h - pad * 2));
        ridge += (i === 0 ? 'M' : 'L') + f(xs[i]) + ' ' + f(ys[i]);
      }
      for (var b = 0; b < slices; b++) {
        var slotH = (h - pad * 2) / slices;
        var fillH = slotH * (0.24 + 0.66 * (b / (slices - 1)));
        var by = pad + b * slotH + (slotH - fillH);
        var yTest = by + fillH * 0.5;
        // Draw horizontal segments where curve is above yTest
        for (var k = 0; k < n - 1; k++) {
          if (ys[k] <= yTest && ys[k + 1] <= yTest) {
            var seg = rectD(xs[k], by, xs[k + 1] - xs[k] + 0.3, fillH);
            if (b < 4) topD += seg; else botD += seg;
          } else if (ys[k] <= yTest || ys[k + 1] <= yTest) {
            var t = (yTest - ys[k]) / (ys[k + 1] - ys[k]);
            var mx = xs[k] + t * (xs[k + 1] - xs[k]);
            var sx = ys[k] <= yTest ? xs[k] : mx;
            var sw = ys[k] <= yTest ? mx - xs[k] : xs[k + 1] - mx;
            if (sw > 0.5) {
              var s2 = rectD(sx, by, sw, fillH);
              if (b < 4) topD += s2; else botD += s2;
            }
          }
        }
      }
      return '<path d="' + topD + '" fill="' + c.ink + '" opacity="0.82"/>' +
        '<path d="' + botD + '" fill="' + c.acc + '" opacity="0.92"/>' +
        '<path d="' + ridge + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5, r = s * 0.38;
      if (!on) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.48"/>' +
          '<line x1="' + f(m - r * 0.85) + '" y1="' + f(m + r * 0.25) + '" x2="' + f(m + r * 0.85) + '" y2="' + f(m + r * 0.25) + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
          '<line x1="' + f(m - r * 0.72) + '" y1="' + f(m + r * 0.58) + '" x2="' + f(m + r * 0.72) + '" y2="' + f(m + r * 0.58) + '" stroke="' + c.dim + '" stroke-width="1.5" opacity="0.4"/>';
      }
      // Sliced retro sun disc: solid upper dome + progressive horizontal bottom slices
      var y0 = m + r * 0.05;
      var dome = 'M' + f(m - r) + ' ' + f(y0) + 'A' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(m + r) + ' ' + f(y0) + 'Z';
      var bars = '';
      var ys = [0.22, 0.46, 0.72], hs = [0.1, 0.13, 0.16];
      for (var i = 0; i < ys.length; i++) {
        var dy = ys[i] * r;
        var hw = Math.sqrt(Math.max(0, r * r - dy * dy));
        bars += rectD(m - hw, m + dy, hw * 2, hs[i] * r);
      }
      return '<path d="' + dome + '" fill="' + c.ink + '"/>' +
        '<path d="' + bars + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5, r = s * 0.38;
      if (!on && !today) {
        return '<path d="' + rectD(s * 0.22, s * 0.26, s * 0.56, s * 0.07) +
          rectD(s * 0.22, s * 0.44, s * 0.56, s * 0.12) +
          rectD(s * 0.22, s * 0.66, s * 0.56, s * 0.18) + '" fill="' + c.dim + '" opacity="0.32"/>';
      }
      if (!on && today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.7"/>' +
          '<path d="' + rectD(m - r * 0.85, m + r * 0.15, r * 1.7, s * 0.07) +
          rectD(m - r * 0.65, m + r * 0.48, r * 1.3, s * 0.11) + '" fill="' + c.acc + '"/>';
      }
      var dome = 'M' + f(m - r) + ' ' + f(m + r * 0.05) + 'A' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(m + r) + ' ' + f(m + r * 0.05) + 'Z';
      var bars = rectD(m - r * 0.92, m + r * 0.24, r * 1.84, r * 0.14) +
        rectD(m - r * 0.72, m + r * 0.52, r * 1.44, r * 0.18) +
        rectD(m - r * 0.44, m + r * 0.8, r * 0.88, r * 0.16);
      if (on && !today) {
        return '<path d="' + dome + '" fill="' + c.ink + '"/>' +
          '<path d="' + bars + '" fill="' + c.acc + '"/>';
      }
      return '<path d="M' + f(s * 0.08) + ' ' + f(s * 0.26) + 'V' + f(s * 0.08) + 'H' + f(s * 0.26) +
        'M' + f(s * 0.74) + ' ' + f(s * 0.08) + 'H' + f(s * 0.92) + 'V' + f(s * 0.26) +
        'M' + f(s * 0.92) + ' ' + f(s * 0.74) + 'V' + f(s * 0.92) + 'H' + f(s * 0.74) +
        'M' + f(s * 0.26) + ' ' + f(s * 0.92) + 'H' + f(s * 0.08) + 'V' + f(s * 0.74) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
        '<path d="' + dome + '" fill="' + c.acc + '"/>' +
        '<path d="' + bars + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.42;
      var dome = 'M' + f(m - r) + ' ' + f(m - r * 0.02) + 'A' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(m + r) + ' ' + f(m - r * 0.02) + 'Z';
      var slices = [
        { dy: 0.08, h: 0.14 },
        { dy: 0.30, h: 0.12 },
        { dy: 0.51, h: 0.10 },
        { dy: 0.70, h: 0.09 },
        { dy: 0.86, h: 0.08 }
      ];
      var b1 = '', b2 = '';
      for (var i = 0; i < slices.length; i++) {
        var dy = slices[i].dy * r;
        var hw = Math.sqrt(Math.max(0, r * r - dy * dy));
        var d = rectD(m - hw, m + dy, hw * 2, slices[i].h * r);
        if (i < 2) b1 += d; else b2 += d;
      }
      return '<path d="' + dome + b1 + '" fill="' + c.ink + '"/>' +
        '<path d="' + b2 + '" fill="' + c.acc + '"/>' +
        '<line x1="' + f(s * 0.08) + '" y1="' + f(m + r * 0.96) + '" x2="' + f(s * 0.92) + '" y2="' + f(m + r * 0.96) + '" stroke="' + c.acc + '" stroke-width="1.6"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5;
      return '<rect x="0" y="1" width="' + f(w) + '" height="1.1" fill="' + c.dim + '" opacity="0.5"/>' +
        '<rect x="0" y="3.5" width="' + f(w) + '" height="1.9" fill="' + c.ink + '"/>' +
        '<rect x="0" y="6.8" width="' + f(w) + '" height="2.8" fill="' + c.acc + '"/>' +
        '<path d="M' + f(m - 12) + ' 6.8 A12 6.4 0 0 1 ' + f(m + 12) + ' 6.8 Z" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 11 - Bốn đèn hậu: đèn hậu LED tròn và vạch LED nhiều đốt
  // =========================================================================
  KIT['11'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var my = h * 0.5, rad = Math.min(h * 0.44, 11);
      // Reserve right/left space or embed twin GT-R circular LED tail-lights + segmented LED strip!
      var stripX0 = 1, stripX1 = w - rad * 2.2 - 3;
      var stripW = Math.max(20, stripX1 - stripX0);
      var segs = Math.min(28, Math.max(10, Math.floor(stripW / 10)));
      var gap = 2.2, segW = (stripW - gap * (segs - 1)) / segs;
      var sh = cl(h * 0.54, 4, 14), sy = my - sh * 0.5;
      var bgD = '', fgD = '', coreD = '';
      for (var i = 0; i < segs; i++) {
        var sx = stripX0 + i * (segW + gap);
        var t = (i + 0.5) / segs;
        if (t <= p) {
          fgD += rrectD(sx, sy, segW, sh, 1.4);
          coreD += rrectD(sx + segW * 0.22, sy + sh * 0.28, segW * 0.56, sh * 0.44, 0.8);
        } else {
          bgD += rrectD(sx, sy, segW, sh, 1.4);
        }
      }
      // Circular LED tail-light indicator on right cap
      var cx = w - rad - 1, lit = p > 0.05;
      var out = '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + fgD + '" fill="' + c.acc + '"/>' +
        '<path d="' + coreD + '" fill="' + c.ink + '" opacity="0.9"/>' +
        '<circle cx="' + f(cx) + '" cy="' + f(my) + '" r="' + f(rad * 0.85) + '" fill="none" stroke="' + (lit ? c.acc : c.dim) + '" stroke-width="' + f(Math.max(1.8, rad * 0.32)) + '" opacity="' + (lit ? '0.95' : '0.28') + '"/>' +
        '<circle cx="' + f(cx) + '" cy="' + f(my) + '" r="' + f(rad * 0.85) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.8, rad * 0.1)) + '" opacity="' + (lit ? '0.9' : '0.15') + '"/>';
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Iconic GT-R circular segmented LED tail-light ring!
      var rm = r * 0.82, rIn = r * 0.70, n = 24;
      var sw = cl(r * 0.11, 3.5, 16), gap = 0.06;
      var bgD = '', glowD = '', fgD = '', coreD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a1 = TOP + (i / n) * TAU + gap * 0.5;
        var a2 = TOP + ((i + 1) / n) * TAU - gap * 0.5;
        var seg = arcD(rm, a1, a2);
        if (t <= p) {
          glowD += seg; fgD += seg;
          coreD += dotD(px(rm, (a1 + a2) * 0.5), py(rm, (a1 + a2) * 0.5), r * 0.022);
        } else {
          bgD += seg;
        }
      }
      var out = '<circle cx="0" cy="0" r="' + f(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(Math.max(1.2, r * 0.025)) + '" opacity="0.22"/>' +
        '<path d="' + bgD + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(sw) + '" opacity="0.22"/>';
      if (p > 0.005) {
        var aEnd = TOP + p * TAU;
        out += '<path d="' + glowD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(sw * 1.65) + '" opacity="0.25"/>' +
          '<path d="' + fgD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(sw) + '"/>' +
          '<path d="' + coreD + '" fill="' + c.ink + '"/>' +
          '<path d="' + arcD(rIn, TOP, aEnd) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(Math.max(1.5, r * 0.032)) + '" opacity="0.85"/>';
      }
      return out;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, bw = Math.max(2, step * 0.72);
      var rows = Math.max(5, Math.min(10, Math.floor(h / 7)));
      var gap = 1.6, rh = (h - gap * (rows - 1)) / rows;
      var dimD = '', accD = '', inkD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step - bw * 0.5;
        var litRows = Math.round(v[i] * rows);
        for (var r0 = 0; r0 < rows; r0++) {
          var y = h - (r0 + 1) * rh - r0 * gap;
          if (r0 < litRows) {
            if (r0 === litRows - 1) inkD += rrectD(x, y, bw, rh, 1);
            else accD += rrectD(x, y, bw, rh, 1);
          } else if (r0 === 0) {
            dimD += rrectD(x, y, bw, rh, 1);
          }
        }
      }
      return '<path d="' + dimD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>' +
        '<path d="' + inkD + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 4;
      var d = '', rings = '', cores = '';
      var stride = Math.max(1, Math.floor(n / 7));
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
        if (i % stride === 0 || i === n - 1) {
          rings += arcD(3.2, 0, TAU, x, y);
          cores += dotD(x, y, 1.1);
        }
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="4.2" opacity="0.25" stroke-dasharray="6 3"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2" stroke-dasharray="6 3"/>' +
        '<path d="' + rings + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
        '<path d="' + cores + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var m = s * 0.5, r = s * 0.34;
      if (!on) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(s * 0.1) + '" opacity="0.35"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.5) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.28"/>';
      }
      var segs = '';
      for (var i = 0; i < 8; i++) {
        segs += arcD(r, i * TAU / 8 + 0.1, (i + 1) * TAU / 8 - 0.1, m, m);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.22) + '" opacity="0.3"/>' +
        '<path d="' + segs + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.12) + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1, s * 0.04)) + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.32) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var m = s * 0.5, r = s * 0.34;
      if (!on && !today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.82) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.8" opacity="0.3"/>';
      }
      if (!on && today) {
        var seg = arcD(r, 0.15, PI / 2 - 0.15, m, m) + arcD(r, PI / 2 + 0.15, PI - 0.15, m, m) +
          arcD(r, PI + 0.15, 3 * PI / 2 - 0.15, m, m) + arcD(r, 3 * PI / 2 + 0.15, TAU - 0.15, m, m);
        return '<path d="' + seg + '" fill="none" stroke="' + c.acc + '" stroke-width="2.2"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.08) + '" fill="' + c.ink + '"/>';
      }
      if (on && !today) {
        return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.2) + '" opacity="0.32"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.13) + '"/>' +
          '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      // on && today: iconic twin GT-R tail-lights side-by-side!
      var rL = s * 0.22, rR = s * 0.17;
      return '<circle cx="' + f(s * 0.33) + '" cy="' + f(m) + '" r="' + f(rL) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.14) + '" opacity="0.35"/>' +
        '<circle cx="' + f(s * 0.33) + '" cy="' + f(m) + '" r="' + f(rL) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.09) + '"/>' +
        '<circle cx="' + f(s * 0.33) + '" cy="' + f(m) + '" r="' + f(rL) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<circle cx="' + f(s * 0.72) + '" cy="' + f(m) + '" r="' + f(rR) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.12) + '" opacity="0.35"/>' +
        '<circle cx="' + f(s * 0.72) + '" cy="' + f(m) + '" r="' + f(rR) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.08) + '"/>' +
        '<circle cx="' + f(s * 0.72) + '" cy="' + f(m) + '" r="' + f(rR) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.8"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      // Four GT-R tail-lights in iconic 2+2 formation!
      var lights = [
        [s * 0.22, s * 0.46, s * 0.085],
        [s * 0.38, s * 0.46, s * 0.065],
        [s * 0.62, s * 0.46, s * 0.065],
        [s * 0.78, s * 0.46, s * 0.085]
      ];
      var gD = '', rD = '', iD = '', segs = '';
      for (var i = 0; i < lights.length; i++) {
        var l = lights[i];
        gD += arcD(l[2], 0, TAU, l[0], l[1]);
        rD += arcD(l[2], 0, TAU, l[0], l[1]);
        iD += arcD(l[2], 0, TAU, l[0], l[1]);
      }
      for (var k = 0; k < 6; k++) {
        segs += rrectD(s * (0.26 + k * 0.085), s * 0.68, s * 0.06, s * 0.055, 1);
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.38"/>' +
        '<path d="' + gD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.065) + '" opacity="0.3"/>' +
        '<path d="' + rD + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.036) + '"/>' +
        '<path d="' + iD + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(0.8, s * 0.012)) + '"/>' +
        '<path d="' + segs + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, segs = '';
      var n = Math.min(18, Math.max(6, Math.floor((w - 60) / 14)));
      var span = Math.max(20, w - 54), sx0 = (w - span) * 0.5, sw = span / n * 0.62;
      for (var i = 0; i < n; i++) {
        segs += rrectD(sx0 + (i + 0.19) * (span / n), 3.8, sw, 2.4, 0.8);
      }
      var rings = arcD(3.2, 0, TAU, 6, 5) + arcD(2.3, 0, TAU, 15, 5) +
        arcD(2.3, 0, TAU, w - 15, 5) + arcD(3.2, 0, TAU, w - 6, 5);
      return '<path d="' + segs + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<path d="' + rings + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
        '<path d="' + rings + '" fill="none" stroke="' + c.ink + '" stroke-width="0.6"/>';
    }
  };

  // =========================================================================
  // 12 - Trần hầm: ô đèn trần hầm hình chữ nhật bo góc, nhỏ dần theo phối cảnh
  // =========================================================================
  KIT['12'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      // Perspective-receding rounded-rect ceiling light panels: large at left -> small & dense at right
      var n = 14, bgD = '', fgD = '', rimD = '';
      var my = h * 0.5;
      // Perspective mapping u -> x = w * (1 - (1 - u)^1.65)
      for (var i = 0; i < n; i++) {
        var u0 = i / n, u1 = (i + 0.72) / n;
        var x0 = w * (1 - Math.pow(1 - u0, 1.55));
        var x1 = w * (1 - Math.pow(1 - u1, 1.55));
        var scale = 1 - 0.62 * ((u0 + u1) * 0.5);
        var ph = cl((h - 2) * scale, 2.5, h - 2);
        var pw = Math.max(1.5, x1 - x0);
        var y = my - ph * 0.5;
        var rx = Math.min(pw, ph) * 0.34;
        var midT = ((x0 + x1) * 0.5) / w;
        if (midT <= p) {
          fgD += rrectD(x0, y, pw, ph, rx);
          rimD += rrectD(x0, y, pw, ph, rx);
        } else {
          bgD += rrectD(x0, y, pw, ph, rx);
        }
      }
      // Subtle converging tunnel roof guide rails
      return '<line x1="0" y1="0.8" x2="' + f(w) + '" y2="' + f(h * 0.32) + '" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.28"/>' +
        '<line x1="0" y1="' + f(h - 0.8) + '" x2="' + f(w) + '" y2="' + f(h * 0.68) + '" stroke="' + c.dim + '" stroke-width="0.75" opacity="0.28"/>' +
        '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + rimD + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6" opacity="0.55"/>' +
        '<path d="' + fgD + '" fill="' + c.ink + '"/>';
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Concentric perspective tunnel light tiles: outer larger ring + inner smaller receding ring!
      var n = 16, rOut = r * 0.88, rIn = r * 0.71;
      var bgD = '', fgD = '', accD = '';
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var w1 = r * 0.12, h1 = r * 0.16;
        var w2 = r * 0.075, h2 = r * 0.095;
        var oTile = rotRectD(px(rOut, a), py(rOut, a), w1, h1, a);
        var iTile = rotRectD(px(rIn, a), py(rIn, a), w2, h2, a);
        if (t <= p) {
          fgD += oTile;
          accD += iTile;
        } else {
          bgD += oTile + iTile;
        }
      }
      return '<circle cx="0" cy="0" r="' + f(r * 0.96) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.26"/>' +
        '<circle cx="0" cy="0" r="' + f(r * 0.65) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.22"/>' +
        '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.2"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<path d="' + fgD + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.9"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var inkD = '', accD = '';
      // Each column is a receding vertical stack of rounded-rect tunnel lights shrinking upward!
      for (var i = 0; i < n; i++) {
        var cx = (i + 0.5) * step;
        var colH = Math.max(3, v[i] * (h - 2));
        var count = Math.max(1, Math.min(5, Math.ceil(colH / 10)));
        var yCur = h - 1;
        for (var k = 0; k < count; k++) {
          var kt = k / Math.max(1, count - 1);
          var sc = 1 - 0.52 * kt;
          var tw = cl(step * 0.74 * sc, 2, step * 0.82);
          var th = cl((colH / count) * 0.68 * (1 - 0.25 * kt), 1.6, 10);
          var y = cl(yCur - th, 0.8, h - th - 0.5);
          var tile = rrectD(cx - tw * 0.5, y, tw, th, Math.min(tw, th) * 0.32);
          if (k === count - 1 && count > 1) accD += tile;
          else inkD += tile;
          yCur = y - Math.max(1.2, (colH / count) * 0.32);
        }
      }
      return '<path d="' + inkD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      var d = '', tiles = '';
      var stride = Math.max(1, Math.floor(n / 10));
      for (var i = 0; i < n; i++) {
        var t = i / (n - 1);
        var x = pad + t * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
        if (i % stride === 0 || i === n - 1) {
          var sc = 1 - 0.45 * t;
          var tw = 9 * sc, th = 4.4 * sc;
          tiles += rrectD(cl(x - tw * 0.5, 0.5, w - tw - 0.5), cl(y - th * 0.5, 0.5, h - th - 0.5), tw, th, th * 0.36);
        }
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.4"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2.2" opacity="0.45"/>' +
        '<path d="' + tiles + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.8"/>';
    },
    mark: function (on, s, c) {
      var arch = 'M' + f(s * 0.12) + ' ' + f(s * 0.86) + 'A' + f(s * 0.38) + ' ' + f(s * 0.44) + ' 0 0 1 ' + f(s * 0.88) + ' ' + f(s * 0.86);
      if (!on) {
        return '<path d="' + arch + '" fill="none" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.45"/>' +
          '<path d="' + rrectD(s * 0.32, s * 0.54, s * 0.36, s * 0.16, s * 0.05) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.42"/>';
      }
      return '<path d="' + arch + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4" opacity="0.7"/>' +
        '<path d="' + rrectD(s * 0.22, s * 0.64, s * 0.56, s * 0.17, s * 0.06) +
        rrectD(s * 0.31, s * 0.43, s * 0.38, s * 0.13, s * 0.045) + '" fill="' + c.ink + '"/>' +
        '<path d="' + rrectD(s * 0.39, s * 0.28, s * 0.22, s * 0.09, s * 0.03) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="' + rrectD(s * 0.24, s * 0.36, s * 0.52, s * 0.28, s * 0.09) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.32"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.86) + 'A' + f(s * 0.38) + ' ' + f(s * 0.44) + ' 0 0 1 ' + f(s * 0.88) + ' ' + f(s * 0.86) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<path d="' + rrectD(s * 0.28, s * 0.48, s * 0.44, s * 0.18, s * 0.06) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      if (on && !today) {
        return '<path d="' + rrectD(s * 0.18, s * 0.54, s * 0.64, s * 0.24, s * 0.08) + '" fill="' + c.ink + '"/>' +
          '<path d="' + rrectD(s * 0.3, s * 0.26, s * 0.4, s * 0.17, s * 0.06) + '" fill="' + c.acc + '"/>';
      }
      return '<path d="M' + f(s * 0.08) + ' ' + f(s * 0.88) + 'A' + f(s * 0.42) + ' ' + f(s * 0.48) + ' 0 0 1 ' + f(s * 0.92) + ' ' + f(s * 0.88) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<path d="' + rrectD(s * 0.18, s * 0.64, s * 0.64, s * 0.18, s * 0.06) +
        rrectD(s * 0.28, s * 0.42, s * 0.44, s * 0.14, s * 0.05) + '" fill="' + c.ink + '"/>' +
        '<path d="' + rrectD(s * 0.37, s * 0.25, s * 0.26, s * 0.1, s * 0.04) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      // Receding perspective tunnel arches + twin rows of shrinking ceiling lights!
      var arches = '', lights = '', farL = '';
      for (var k = 0; k < 4; k++) {
        var sc = 1 - k * 0.2;
        var rk = r * sc;
        var cy = m + k * s * 0.045;
        arches += arcD(rk, PI * 1.05, PI * 1.95, m, cy);
        var lw = s * 0.12 * sc, lh = s * 0.055 * sc;
        var lx1 = m - rk * 0.46 - lw * 0.5, lx2 = m + rk * 0.46 - lw * 0.5;
        var ly = cy - rk * 0.72;
        var pair = rrectD(lx1, ly, lw, lh, lh * 0.35) + rrectD(lx2, ly, lw, lh, lh * 0.35);
        if (k < 2) lights += pair; else farL += pair;
      }
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>' +
        '<path d="' + arches + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>' +
        '<path d="' + lights + '" fill="' + c.ink + '"/>' +
        '<path d="' + farL + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      // Symmetrical perspective tunnel ceiling lights shrinking toward both ends
      var n = 11, m = w * 0.5, inkD = '', accD = '', dimD = '';
      for (var i = 0; i < n; i++) {
        var t = (i / (n - 1)) * 2 - 1; // -1..1
        var dist = Math.abs(t);
        var sc = 1 - 0.65 * dist;
        var x = m + Math.sign(t) * Math.pow(dist, 0.8) * (m - 6);
        var pw = 12 * sc, ph = 5.4 * sc;
        var d = rrectD(cl(x - pw * 0.5, 0.5, w - pw - 0.5), 5 - ph * 0.5, pw, ph, ph * 0.35);
        if (dist < 0.25) inkD += d;
        else if (dist < 0.65) accD += d;
        else dimD += d;
      }
      return '<path d="' + dimD + '" fill="' + c.dim + '" opacity="0.5"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '" opacity="0.82"/>' +
        '<path d="' + inkD + '" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 13 - Khói lốp: vệt lốp cao su: nét kép đứt gãy, khói loang
  // =========================================================================
  KIT['13'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var y1 = h * 0.3, y2 = h * 0.72, sw = cl(h * 0.16, 1.4, 3.8);
      var pw = w * p;
      // Spreading tire-smoke puffs behind the skidding wheel
      var smD = '', nSm = 10;
      for (var i = 0; i < nSm; i++) {
        var t = (i + 0.5) / nSm;
        if (t <= p + 0.04 && p > 0.02) {
          var sx = cl(t * w, h * 0.3, w - h * 0.3);
          var sy = h * (0.28 + 0.44 * rnd(i, 1));
          var sr = cl(h * (0.28 + 0.16 * rnd(i, 2)), 2, h * 0.45);
          smD += dotD(sx, cl(sy, sr, h - sr), sr);
        }
      }
      var out = '<line x1="1" y1="' + f(y1) + '" x2="' + f(w - 1) + '" y2="' + f(y1) + '" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.85) + '" opacity="0.22" stroke-dasharray="10 5 4 4"/>' +
        '<line x1="1" y1="' + f(y2) + '" x2="' + f(w - 1) + '" y2="' + f(y2) + '" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.85) + '" opacity="0.22" stroke-dasharray="8 6 12 4"/>';
      if (p > 0.005) {
        out += '<path d="' + smD + '" fill="' + c.dim + '" opacity="0.26"/>' +
          '<line x1="1" y1="' + f(y1) + '" x2="' + f(pw) + '" y2="' + f(y1) + '" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" stroke-dasharray="14 3 6 3 10 2"/>' +
          '<line x1="1" y1="' + f(y2) + '" x2="' + f(pw) + '" y2="' + f(y2) + '" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" stroke-dasharray="10 3 12 3 5 3"/>' +
          // Drift magenta slash at skid front
          '<path d="M' + f(cl(pw - h * 0.45, 1, w - 1)) + ' ' + f(h * 0.9) + 'L' + f(cl(pw, 1, w - 1)) + ' ' + f(h * 0.1) + '" stroke="' + c.acc + '" stroke-width="' + f(Math.max(2, sw * 1.1)) + '"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Twin broken rubber donut-drift tracks + spreading tire smoke
      var r1 = r * 0.72, r2 = r * 0.89, sw = cl(r * 0.055, 2, 7.5);
      var smD = '';
      for (var i = 0; i < 18; i++) {
        var t = (i + 0.5) / 18;
        if (t <= p && p > 0.02) {
          var a = TOP + t * TAU;
          var pr = r * (0.065 + 0.04 * rnd(i, 2));
          var rr = cl(r * 0.8 + (rnd(i, 3) - 0.5) * r * 0.1, r * 0.64 + pr, r * 0.98 - pr);
          smD += dotD(px(rr, a), py(rr, a), pr);
        }
      }
      var out = '<circle cx="0" cy="0" r="' + f(r1) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.8) + '" opacity="0.22" stroke-dasharray="9 5 4 4"/>' +
        '<circle cx="0" cy="0" r="' + f(r2) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + f(sw * 0.8) + '" opacity="0.22" stroke-dasharray="7 4 11 5"/>';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        out += '<path d="' + smD + '" fill="' + c.dim + '" opacity="0.24"/>' +
          '<path d="' + arcD(r1, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" stroke-dasharray="14 3 6 3 9 2"/>' +
          '<path d="' + arcD(r2, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(sw) + '" stroke-dasharray="11 3 13 3 5 3"/>' +
          '<line x1="' + f(px(r * 0.66, a2)) + '" y1="' + f(py(r * 0.66, a2)) + '" x2="' + f(px(r * 0.95, a2)) + '" y2="' + f(py(r * 0.95, a2)) + '" stroke="' + c.acc + '" stroke-width="' + f(Math.max(2, sw * 0.95)) + '"/>';
      }
      return out;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var trD = '', smD = '', accD = '';
      var dx = Math.max(1.2, step * 0.18);
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var len = Math.max(2, v[i] * (h - 4));
        var yTop = h - len;
        trD += 'M' + f(x - dx) + ' ' + f(h) + 'V' + f(yTop) + 'M' + f(x + dx) + ' ' + f(h) + 'V' + f(yTop);
        var sr = cl(step * 0.36, 1.8, 7);
        smD += dotD(cl(x, sr, w - sr), cl(yTop + sr * 0.6, sr, h - sr), sr);
        if (v[i] > 0.65) accD += 'M' + f(x - dx * 1.4) + ' ' + f(yTop + 2) + 'L' + f(x + dx * 1.4) + ' ' + f(Math.max(1, yTop - 1));
      }
      return '<path d="' + smD + '" fill="' + c.dim + '" opacity="0.28"/>' +
        '<path d="' + trD + '" stroke="' + c.ink + '" stroke-width="' + f(cl(step * 0.16, 1.1, 2.8)) + '" stroke-dasharray="6 2 3 2"/>' +
        '<path d="' + accD + '" stroke="' + c.acc + '" stroke-width="1.8"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 4;
      var d1 = '', d2 = '', smD = '';
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        var y1 = cl(y - 2.2, 1.2, h - 1.2), y2 = cl(y + 2.2, 1.2, h - 1.2);
        d1 += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y1);
        d2 += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y2);
        if (i % 2 === 0) {
          var sr = cl(h * 0.1, 2.5, 7);
          smD += dotD(cl(x, sr, w - sr), cl(y + 2, sr, h - sr), sr);
        }
      }
      return '<path d="' + smD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + d1 + '" fill="none" stroke="' + c.ink + '" stroke-width="1.7" stroke-dasharray="10 3 4 2"/>' +
        '<path d="' + d2 + '" fill="none" stroke="' + c.ink + '" stroke-width="1.7" stroke-dasharray="7 2 11 3"/>' +
        '<path d="' + d1 + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" opacity="0.65" stroke-dasharray="3 14"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.7) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.25) + ' ' + f(s * 0.84) + ' ' + f(s * 0.56) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.5" opacity="0.45" stroke-dasharray="4 3"/>' +
          '<path d="M' + f(s * 0.18) + ' ' + f(s * 0.84) + 'Q' + f(s * 0.5) + ' ' + f(s * 0.4) + ' ' + f(s * 0.82) + ' ' + f(s * 0.7) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.5" opacity="0.45" stroke-dasharray="4 3"/>';
      }
      return '<path d="' + dotD(s * 0.34, s * 0.58, s * 0.22) + dotD(s * 0.62, s * 0.44, s * 0.2) + '" fill="' + c.dim + '" opacity="0.32"/>' +
        '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.68) + 'Q' + f(s * 0.48) + ' ' + f(s * 0.2) + ' ' + f(s * 0.86) + ' ' + f(s * 0.48) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.1" stroke-dasharray="7 2 4 2"/>' +
        '<path d="M' + f(s * 0.18) + ' ' + f(s * 0.84) + 'Q' + f(s * 0.52) + ' ' + f(s * 0.38) + ' ' + f(s * 0.84) + ' ' + f(s * 0.64) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.1" stroke-dasharray="5 2 8 2"/>' +
        '<line x1="' + f(s * 0.72) + '" y1="' + f(s * 0.22) + '" x2="' + f(s * 0.88) + '" y2="' + f(s * 0.76) + '" stroke="' + c.acc + '" stroke-width="2"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<line x1="' + f(s * 0.2) + '" y1="' + f(s * 0.4) + '" x2="' + f(s * 0.8) + '" y2="' + f(s * 0.4) + '" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.32" stroke-dasharray="4 3"/>' +
          '<line x1="' + f(s * 0.2) + '" y1="' + f(s * 0.64) + '" x2="' + f(s * 0.8) + '" y2="' + f(s * 0.64) + '" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.32" stroke-dasharray="4 3"/>';
      }
      if (!on && today) {
        return '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.32) + 'V' + f(s * 0.14) + 'H' + f(s * 0.34) +
          'M' + f(s * 0.86) + ' ' + f(s * 0.68) + 'V' + f(s * 0.86) + 'H' + f(s * 0.66) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
          '<line x1="' + f(s * 0.22) + '" y1="' + f(s * 0.42) + '" x2="' + f(s * 0.78) + '" y2="' + f(s * 0.42) + '" stroke="' + c.dim + '" stroke-width="1.4" stroke-dasharray="4 2"/>' +
          '<line x1="' + f(s * 0.22) + '" y1="' + f(s * 0.62) + '" x2="' + f(s * 0.78) + '" y2="' + f(s * 0.62) + '" stroke="' + c.dim + '" stroke-width="1.4" stroke-dasharray="4 2"/>';
      }
      if (on && !today) {
        return '<circle cx="' + f(s * 0.5) + '" cy="' + f(s * 0.52) + '" r="' + f(s * 0.32) + '" fill="' + c.dim + '" opacity="0.3"/>' +
          '<path d="M' + f(s * 0.14) + ' ' + f(s * 0.66) + 'L' + f(s * 0.86) + ' ' + f(s * 0.32) + '" stroke="' + c.ink + '" stroke-width="2.2" stroke-dasharray="6 2"/>' +
          '<path d="M' + f(s * 0.18) + ' ' + f(s * 0.82) + 'L' + f(s * 0.88) + ' ' + f(s * 0.48) + '" stroke="' + c.ink + '" stroke-width="2.2" stroke-dasharray="5 2"/>';
      }
      return '<path d="' + dotD(s * 0.44, s * 0.52, s * 0.32) + dotD(s * 0.64, s * 0.48, s * 0.24) + '" fill="' + c.dim + '" opacity="0.34"/>' +
        '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.62) + 'L' + f(s * 0.84) + ' ' + f(s * 0.26) + '" stroke="' + c.ink + '" stroke-width="2.3" stroke-dasharray="6 2"/>' +
        '<path d="M' + f(s * 0.16) + ' ' + f(s * 0.8) + 'L' + f(s * 0.88) + ' ' + f(s * 0.44) + '" stroke="' + c.ink + '" stroke-width="2.3" stroke-dasharray="5 2"/>' +
        '<path d="M' + f(s * 0.12) + ' ' + f(s * 0.28) + 'L' + f(s * 0.28) + ' ' + f(s * 0.12) + 'H' + f(s * 0.88) + 'V' + f(s * 0.72) + 'L' + f(s * 0.72) + ' ' + f(s * 0.88) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.7"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.42;
      var sm = dotD(s * 0.68, s * 0.66, s * 0.14) + dotD(s * 0.78, s * 0.54, s * 0.1) + dotD(s * 0.54, s * 0.76, s * 0.11);
      return '<path d="' + sm + '" fill="' + c.dim + '" opacity="0.34"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.08) + '" stroke-dasharray="' + f(s * 0.09) + ' ' + f(s * 0.04) + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r * 0.72) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(s * 0.04) + '"/>' +
        '<path d="' + arcD(r * 0.52, -0.6, 0.9, m, m) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + f(s * 0.07) + '"/>' +
        '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(s * 0.08) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5;
      var sm = dotD(m - 12, 5, 3.2) + dotD(m, 4.5, 3.8) + dotD(m + 12, 5.4, 3);
      return '<path d="' + sm + '" fill="' + c.dim + '" opacity="0.28"/>' +
        '<line x1="0" y1="3" x2="' + f(w) + '" y2="3" stroke="' + c.ink + '" stroke-width="1.6" stroke-dasharray="14 4 6 3"/>' +
        '<line x1="0" y1="7" x2="' + f(w) + '" y2="7" stroke="' + c.ink + '" stroke-width="1.6" stroke-dasharray="9 3 15 4"/>' +
        '<line x1="' + f(m - 5) + '" y1="9" x2="' + f(m + 5) + '" y2="1" stroke="' + c.acc + '" stroke-width="2"/>';
    }
  };

  // =========================================================================
  // 14 - Sơn mặt đường: vạch sơn đường: khối chữ nhật xiên, mép bong
  // =========================================================================
  function skewChipD(x, y, w, h, sk, seed) {
    // Skewed parallelogram road-paint block with deterministic chipped/flaking notches
    var x0 = x + sk, x1 = x + w + sk, x2 = x + w, x3 = x;
    var n1 = 0.25 + 0.5 * rnd(seed, 1);
    var n2 = 0.25 + 0.5 * rnd(seed, 2);
    var ch = Math.min(h * 0.22, 2.5);
    var tx = x0 + (x1 - x0) * n1, bx = x3 + (x2 - x3) * n2;
    return 'M' + f(x0) + ' ' + f(y) +
      'L' + f(tx - 1.2) + ' ' + f(y) + 'L' + f(tx) + ' ' + f(y + ch) + 'L' + f(tx + 1.5) + ' ' + f(y) +
      'L' + f(x1) + ' ' + f(y) + 'L' + f(x2) + ' ' + f(y + h) +
      'L' + f(bx + 1.5) + ' ' + f(y + h) + 'L' + f(bx) + ' ' + f(y + h - ch) + 'L' + f(bx - 1.2) + ' ' + f(y + h) +
      'L' + f(x3) + ' ' + f(y + h) + 'Z';
  }

  KIT['14'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var sk = cl(h * 0.45, 3, 10);
      var n = Math.min(18, Math.max(7, Math.floor(w / 24)));
      var gap = 4, usable = w - sk - 2;
      var bw = Math.max(4, (usable - gap * (n - 1)) / n);
      var bgD = '', fgD = '', accD = '', flkD = '';
      var lastActive = -1;
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        if (t <= p) lastActive = i;
      }
      for (var j = 0; j < n; j++) {
        var x = 1 + j * (bw + gap);
        var shape = skewChipD(x, 1, bw, h - 2, sk, j + 1);
        if (j <= lastActive) {
          if (j === lastActive) accD += shape;
          else fgD += shape;
          // Tiny detached flaking paint chips along worn edges
          var fx = cl(x + bw * rnd(j, 4) + sk * 0.5, 1, w - 3);
          flkD += rectD(fx, j % 2 === 0 ? 0.5 : h - 2.2, 2.2, 1.4);
        } else {
          bgD += shape;
        }
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + fgD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>' +
        '<path d="' + flkD + '" fill="' + c.ink + '" opacity="0.65"/>';
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var n = 18, rIn = r * 0.67, rOut = r * 0.95;
      var skewA = 0.085, gapA = 0.055;
      var bgD = '', fgD = '', accD = '', flkD = '';
      var last = -1;
      for (var k = 0; k < n; k++) if ((k + 0.5) / n <= p) last = k;
      for (var i = 0; i < n; i++) {
        var a1 = TOP + (i / n) * TAU + gapA * 0.5;
        var a2 = TOP + ((i + 1) / n) * TAU - gapA * 0.5;
        // Skewed curved road-paint parallelogram block
        var o1 = a1 + skewA, o2 = a2 + skewA;
        var chip = (rnd(i, 1) > 0.4) ? r * 0.025 : 0;
        var am = (o1 + o2) * 0.5;
        var poly = 'M' + f(px(rIn, a1)) + ' ' + f(py(rIn, a1)) +
          'L' + f(px(rOut, o1)) + ' ' + f(py(rOut, o1)) +
          'L' + f(px(rOut - chip, am)) + ' ' + f(py(rOut - chip, am)) +
          'L' + f(px(rOut, o2)) + ' ' + f(py(rOut, o2)) +
          'L' + f(px(rIn, a2)) + ' ' + f(py(rIn, a2)) + 'Z';
        if (i <= last) {
          if (i === last) accD += poly;
          else fgD += poly;
          flkD += dotD(px(rOut + r * 0.015, am), py(rOut + r * 0.015, am), r * 0.014);
        } else {
          bgD += poly;
        }
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + fgD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>' +
        '<path d="' + flkD + '" fill="' + c.dim + '" opacity="0.6"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var bw = Math.max(2, step * 0.64), sk = Math.min(4, step * 0.32);
      var inkD = '', accD = '', flkD = '';
      for (var i = 0; i < n; i++) {
        var x = cl((i + 0.5) * step - bw * 0.5 - sk * 0.5, 0.5, w - bw - sk - 0.5);
        var bh = Math.max(2, v[i] * (h - 3));
        var y = h - bh;
        var s0 = skewChipD(x, y, bw, bh, sk, i + 10);
        if (v[i] > 0.72) accD += s0;
        else inkD += s0;
        if (bh > 5) {
          flkD += rectD(cl(x + sk + bw * 0.2, 0.5, w - 2.5), Math.max(0.5, y - 2.2), 2, 1.4);
        }
      }
      return '<path d="' + inkD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>' +
        '<path d="' + flkD + '" fill="' + c.dim + '" opacity="0.65"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3;
      var strokes = '', flk = '';
      for (var i = 0; i < n - 1; i++) {
        var x1 = pad + (i / (n - 1)) * (w - pad * 2);
        var y1 = pad + (1 - v[i]) * (h - pad * 2);
        var x2 = pad + ((i + 1) / (n - 1)) * (w - pad * 2);
        var y2 = pad + (1 - v[i + 1]) * (h - pad * 2);
        // Slightly gapped skewed paint dashes along the curve
        var mx1 = x1 + (x2 - x1) * 0.08, my1 = y1 + (y2 - y1) * 0.08;
        var mx2 = x1 + (x2 - x1) * 0.92, my2 = y1 + (y2 - y1) * 0.92;
        strokes += 'M' + f(mx1) + ' ' + f(my1) + 'L' + f(mx2) + ' ' + f(my2);
        if (i % 2 === 0) {
          flk += rectD(cl((mx1 + mx2) * 0.5, 1, w - 3), cl((my1 + my2) * 0.5 - 3.5, 0.5, h - 2), 2.4, 1.5);
        }
      }
      return '<path d="' + strokes + '" stroke="' + c.ink + '" stroke-width="3.6"/>' +
        '<path d="' + strokes + '" stroke="' + c.acc + '" stroke-width="1" opacity="0.7" stroke-dasharray="4 8"/>' +
        '<path d="' + flk + '" fill="' + c.dim + '" opacity="0.7"/>';
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="' + skewChipD(s * 0.12, s * 0.24, s * 0.56, s * 0.52, s * 0.18, 2) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.5" opacity="0.5"/>';
      }
      return '<path d="' + skewChipD(s * 0.1, s * 0.22, s * 0.56, s * 0.56, s * 0.2, 5) + '" fill="' + c.ink + '"/>' +
        '<path d="M' + f(s * 0.62) + ' ' + f(s * 0.22) + 'H' + f(s * 0.78) + 'L' + f(s * 0.58) + ' ' + f(s * 0.78) + 'H' + f(s * 0.42) + 'Z" fill="' + c.acc + '"/>' +
        '<path d="' + rectD(s * 0.82, s * 0.28, s * 0.08, s * 0.06) + rectD(s * 0.14, s * 0.82, s * 0.09, s * 0.06) + '" fill="' + c.dim + '"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<path d="' + skewChipD(s * 0.14, s * 0.26, s * 0.52, s * 0.48, s * 0.18, 1) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.34"/>';
      }
      if (!on && today) {
        return '<path d="' + skewChipD(s * 0.12, s * 0.2, s * 0.56, s * 0.6, s * 0.2, 3) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
          '<rect x="' + f(s * 0.76) + '" y="' + f(s * 0.14) + '" width="' + f(s * 0.1) + '" height="' + f(s * 0.08) + '" fill="' + c.ink + '"/>';
      }
      if (on && !today) {
        return '<path d="' + skewChipD(s * 0.12, s * 0.22, s * 0.56, s * 0.56, s * 0.18, 4) + '" fill="' + c.ink + '"/>' +
          '<rect x="' + f(s * 0.76) + '" y="' + f(s * 0.74) + '" width="' + f(s * 0.09) + '" height="' + f(s * 0.07) + '" fill="' + c.dim + '"/>';
      }
      return '<path d="' + skewChipD(s * 0.08, s * 0.18, s * 0.58, s * 0.64, s * 0.22, 6) + '" fill="' + c.ink + '"/>' +
        '<path d="M' + f(s * 0.52) + ' ' + f(s * 0.18) + 'H' + f(s * 0.72) + 'L' + f(s * 0.5) + ' ' + f(s * 0.82) + 'H' + f(s * 0.3) + 'Z" fill="' + c.acc + '"/>' +
        '<path d="' + rectD(s * 0.84, s * 0.22, s * 0.09, s * 0.07) + rectD(s * 0.08, s * 0.82, s * 0.09, s * 0.07) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var stripes = skewChipD(s * 0.16, s * 0.24, s * 0.16, s * 0.52, s * 0.16, 1) +
        skewChipD(s * 0.54, s * 0.24, s * 0.16, s * 0.52, s * 0.16, 2);
      var mid = skewChipD(s * 0.36, s * 0.2, s * 0.14, s * 0.6, s * 0.16, 3);
      var chips = rectD(s * 0.76, s * 0.22, s * 0.05, s * 0.04) + rectD(s * 0.2, s * 0.78, s * 0.06, s * 0.04);
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.3" stroke-dasharray="10 3 4 2" opacity="0.5"/>' +
        '<path d="' + stripes + '" fill="' + c.ink + '"/>' +
        '<path d="' + mid + '" fill="' + c.acc + '"/>' +
        '<path d="' + chips + '" fill="' + c.ink + '" opacity="0.7"/>';
    },
    sep: function (w, c) {
      var n = Math.min(16, Math.max(6, Math.floor(w / 24)));
      var gap = 5, sk = 4, bw = (w - sk - gap * (n - 1)) / n;
      var d1 = '', d2 = '';
      for (var i = 0; i < n; i++) {
        var x = i * (bw + gap);
        var p0 = skewChipD(x, 2, bw, 6, sk, i + 1);
        if (Math.abs(i - (n - 1) * 0.5) < 1.2) d2 += p0;
        else d1 += p0;
      }
      return '<path d="' + d1 + '" fill="' + c.ink + '" opacity="0.78"/>' +
        '<path d="' + d2 + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 15 - Hộp đèn cao tầng: biển hộp đèn: khối phẳng trên nền hồng sáng, đinh vít bốn góc
  // =========================================================================
  function screwsD(x, y, w, h, sr) {
    var o = sr * 1.9;
    return dotD(x + o, y + o, sr) + dotD(x + w - o, y + o, sr) +
      dotD(x + o, y + h - o, sr) + dotD(x + w - o, y + h - o, sr);
  }

  KIT['15'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var sw = cl(h * 0.12, 1.2, 2.2), pad = sw * 0.6;
      var iw = w - pad * 2, ih = h - pad * 2;
      var sr = cl(h * 0.085, 0.8, 1.8);
      var inPad = sr * 3.6;
      var trackX = pad + inPad, trackW = Math.max(4, iw - inPad * 2);
      var trackY = pad + Math.max(1.5, ih * 0.18), trackH = Math.max(2, ih - Math.max(3, ih * 0.36));
      var fillW = trackW * p;
      var out = '<rect x="' + f(pad) + '" y="' + f(pad) + '" width="' + f(iw) + '" height="' + f(ih) + '" fill="' + c.dim + '" opacity="0.16"/>' +
        '<rect x="' + f(pad) + '" y="' + f(pad) + '" width="' + f(iw) + '" height="' + f(ih) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(sw) + '"/>' +
        '<path d="' + screwsD(pad, pad, iw, ih, sr) + '" fill="' + c.ink + '"/>' +
        '<rect x="' + f(trackX) + '" y="' + f(trackY) + '" width="' + f(trackW) + '" height="' + f(trackH) + '" fill="' + c.dim + '" opacity="0.22"/>';
      if (fillW > 0.8) {
        out += '<rect x="' + f(trackX) + '" y="' + f(trackY) + '" width="' + f(fillW) + '" height="' + f(trackH) + '" fill="' + c.acc + '"/>' +
          '<rect x="' + f(trackX + Math.max(0, fillW - 3)) + '" y="' + f(trackY) + '" width="' + f(Math.min(3, fillW)) + '" height="' + f(trackH) + '" fill="' + c.ink + '"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // 12 bolted commercial signboard plaques around annulus + 4 cardinal corner-rivet brackets
      var n = 12, rIn = r * 0.67, rOut = r * 0.94, rm = (rIn + rOut) * 0.5;
      var bgD = '', fgD = '', frameD = '', rvD = '';
      var bh = r * 0.22, bw = (TAU * rm / n) * 0.78;
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var a = TOP + t * TAU;
        var box = rotRectD(px(rm, a), py(rm, a), bh, bw, a);
        frameD += box;
        if (t <= p) fgD += rotRectD(px(rm, a), py(rm, a), bh * 0.68, bw * 0.78, a);
        else bgD += rotRectD(px(rm, a), py(rm, a), bh * 0.68, bw * 0.78, a);
        // Rivet dots on outer edges of each plaque
        var ra = a + (bw / rm) * 0.36, rb = a - (bw / rm) * 0.36;
        rvD += dotD(px(rOut - r * 0.03, ra), py(rOut - r * 0.03, ra), r * 0.014) +
          dotD(px(rOut - r * 0.03, rb), py(rOut - r * 0.03, rb), r * 0.014);
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + fgD + '" fill="' + c.acc + '"/>' +
        '<path d="' + frameD + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.2, r * 0.02)) + '"/>' +
        '<path d="' + rvD + '" fill="' + c.ink + '"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, bw = Math.max(3, step * 0.72);
      var frameD = '', fillD = '', rvD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step - bw * 0.5;
        var bh = Math.max(3, v[i] * (h - 2));
        var y = h - bh - 0.8;
        frameD += rectD(x, y, bw, bh);
        if (bw > 4 && bh > 4) {
          fillD += rectD(x + 1.5, y + 1.5, bw - 3, bh - 3);
        } else {
          fillD += rectD(x, y, bw, bh);
        }
        if (bw >= 6 && bh >= 8) {
          rvD += screwsD(x, y, bw, bh, 0.75);
        }
      }
      return '<path d="' + fillD + '" fill="' + c.acc + '" opacity="0.82"/>' +
        '<path d="' + frameD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.35"/>' +
        '<path d="' + rvD + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3.5;
      // Stepped architectural signboard chart with bolted vertex plaques
      var d = '', area = '', plaques = '', rv = '';
      var stride = Math.max(1, Math.floor(n / 7));
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        if (i === 0) {
          d += 'M' + f(x) + ' ' + f(y);
          area += 'M' + f(x) + ' ' + f(h - pad) + 'L' + f(x) + ' ' + f(y);
        } else {
          var prevX = pad + ((i - 1) / (n - 1)) * (w - pad * 2);
          var mx = (prevX + x) * 0.5;
          d += 'H' + f(mx) + 'V' + f(y) + 'H' + f(x);
          area += 'H' + f(mx) + 'V' + f(y) + 'H' + f(x);
        }
        if (i % stride === 0 || i === n - 1) {
          var px0 = cl(x - 3.5, 0.8, w - 7.8), py0 = cl(y - 3.5, 0.8, h - 7.8);
          plaques += rectD(px0, py0, 7, 7);
          rv += screwsD(px0, py0, 7, 7, 0.6);
        }
      }
      area += 'L' + f(w - pad) + ' ' + f(h - pad) + 'Z';
      return '<path d="' + area + '" fill="' + c.acc + '" opacity="0.22"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + plaques + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<path d="' + rv + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var p = s * 0.12, b = s - p * 2, sr = s * 0.05;
      if (!on) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.55"/>' +
          '<path d="' + screwsD(p, p, b, b, sr) + '" fill="' + c.dim + '" opacity="0.6"/>';
      }
      return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<rect x="' + f(s * 0.28) + '" y="' + f(s * 0.42) + '" width="' + f(s * 0.44) + '" height="' + f(s * 0.16) + '" fill="' + c.ink + '"/>' +
        '<path d="' + screwsD(p, p, b, b, sr) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var p = s * 0.12, b = s - p * 2, sr = s * 0.055;
      if (!on && !today) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.38"/>' +
          '<path d="' + screwsD(p, p, b, b, sr * 0.85) + '" fill="' + c.dim + '" opacity="0.45"/>';
      }
      if (!on && today) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="none" stroke="' + c.acc + '" stroke-width="2"/>' +
          '<path d="' + screwsD(p, p, b, b, sr) + '" fill="' + c.ink + '"/>';
      }
      if (on && !today) {
        return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="' + c.ink + '"/>' +
          '<rect x="' + f(s * 0.28) + '" y="' + f(s * 0.42) + '" width="' + f(s * 0.44) + '" height="' + f(s * 0.16) + '" fill="' + c.acc + '"/>' +
          '<path d="' + screwsD(p, p, b, b, sr * 0.9) + '" fill="' + c.dim + '"/>';
      }
      return '<rect x="' + f(s * 0.08) + '" y="' + f(s * 0.08) + '" width="' + f(s * 0.84) + '" height="' + f(s * 0.84) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="2"/>' +
        '<rect x="' + f(s * 0.28) + '" y="' + f(s * 0.34) + '" width="' + f(s * 0.44) + '" height="' + f(s * 0.32) + '" fill="' + c.ink + '"/>' +
        '<path d="' + screwsD(s * 0.08, s * 0.08, s * 0.84, s * 0.84, sr) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var p = s * 0.1, b = s - p * 2, sr = s * 0.028;
      // Stacked skyscraper lightbox signs inside bolted frame!
      var signs = rectD(s * 0.2, s * 0.22, s * 0.26, s * 0.56) +
        rectD(s * 0.52, s * 0.22, s * 0.28, s * 0.24) +
        rectD(s * 0.52, s * 0.52, s * 0.28, s * 0.26);
      var bars = rectD(s * 0.26, s * 0.3, s * 0.14, s * 0.12) +
        rectD(s * 0.26, s * 0.48, s * 0.14, s * 0.22) +
        rectD(s * 0.58, s * 0.3, s * 0.16, s * 0.08) +
        rectD(s * 0.58, s * 0.6, s * 0.16, s * 0.1);
      return '<rect x="' + f(p) + '" y="' + f(p) + '" width="' + f(b) + '" height="' + f(b) + '" fill="' + c.dim + '" opacity="0.18" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + signs + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<path d="' + bars + '" fill="' + c.ink + '"/>' +
        '<path d="' + screwsD(p, p, b, b, sr) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var h = 7, y = 1.5;
      return '<rect x="1" y="' + f(y) + '" width="' + f(w - 2) + '" height="' + f(h) + '" fill="' + c.dim + '" opacity="0.18" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<rect x="' + f(w * 0.22) + '" y="' + f(y + 1.8) + '" width="' + f(w * 0.56) + '" height="3.4" fill="' + c.acc + '"/>' +
        '<path d="' + dotD(5, 5, 1.3) + dotD(w - 5, 5, 1.3) + dotD(w * 0.5, 5, 1.3) + '" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 16 - Khắc bê tông: phun sơn stencil: hình bị ngắt bởi cầu nối, ô vuông cứng
  // =========================================================================
  function stencilBoxD(x, y, w, h, br) {
    // Hard-edged square/rect outline cleanly split by 4 midpoint stencil bridges!
    var cx = x + w * 0.5, cy = y + h * 0.5, hb = br * 0.5;
    return 'M' + f(x) + ' ' + f(cy - hb) + 'V' + f(y) + 'H' + f(cx - hb) +
      'M' + f(cx + hb) + ' ' + f(y) + 'H' + f(x + w) + 'V' + f(cy - hb) +
      'M' + f(x + w) + ' ' + f(cy + hb) + 'V' + f(y + h) + 'H' + f(cx + hb) +
      'M' + f(cx - hb) + ' ' + f(y + h) + 'H' + f(x) + 'V' + f(cy + hb);
  }

  KIT['16'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      // Hard-edged stencil blocks cleanly split by horizontal + vertical stencil bridge cuts!
      var n = Math.min(14, Math.max(6, Math.floor(w / 28)));
      var br = cl(h * 0.16, 1.8, 3.6);
      var bw = (w - 2 - br * (n - 1)) / n;
      var hh = (h - 2 - br) * 0.5;
      var bgD = '', fgD = '', accD = '';
      var last = -1;
      for (var k = 0; k < n; k++) if ((k + 0.5) / n <= p) last = k;
      for (var i = 0; i < n; i++) {
        var x = 1 + i * (bw + br);
        // Each stencil unit is split horizontally by a clean bridge gap
        var unit = rectD(x, 1, bw, hh) + rectD(x, 1 + hh + br, bw, hh);
        if (i <= last) {
          if (i === last) accD += unit;
          else fgD += unit;
        } else {
          bgD += unit;
        }
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + fgD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>';
    },
    ring: function (p, r, c) {
      p = cl01(p);
      // Octagonal/hard-edged concrete stencil ring split cleanly by 8 stencil bridges!
      var n = 8, rIn = r * 0.67, rOut = r * 0.95;
      var brA = 0.085;
      var bgD = '', fgD = '', accD = '';
      var last = -1;
      for (var k = 0; k < n; k++) if ((k + 0.5) / n <= p) last = k;
      for (var i = 0; i < n; i++) {
        var a1 = TOP + (i / n) * TAU + brA * 0.5;
        var a2 = TOP + ((i + 1) / n) * TAU - brA * 0.5;
        // Rigid hard-edged chamfered stencil trapezoid (straight edges, no soft curves!)
        var am = (a1 + a2) * 0.5;
        var poly = 'M' + f(px(rIn, a1)) + ' ' + f(py(rIn, a1)) +
          'L' + f(px(rOut, a1)) + ' ' + f(py(rOut, a1)) +
          'L' + f(px(rOut, am)) + ' ' + f(py(rOut, am)) +
          'L' + f(px(rOut, a2)) + ' ' + f(py(rOut, a2)) +
          'L' + f(px(rIn, a2)) + ' ' + f(py(rIn, a2)) +
          'L' + f(px(rIn, am)) + ' ' + f(py(rIn, am)) + 'Z';
        if (i <= last) {
          if (i === last) accD += poly;
          else fgD += poly;
        } else {
          bgD += poly;
        }
      }
      return '<path d="' + bgD + '" fill="' + c.dim + '" opacity="0.22"/>' +
        '<path d="' + fgD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>';
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n, bw = Math.max(2.5, step * 0.7);
      var br = 2.2;
      var inkD = '', accD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step - bw * 0.5;
        var bh = Math.max(2, v[i] * (h - 2));
        var y = h - bh;
        // Split tall stencil column with crisp horizontal stencil bridge!
        if (bh > 12) {
          var topH = Math.min(5, bh * 0.24);
          var botH = bh - topH - br;
          if (v[i] > 0.72) accD += rectD(x, y, bw, topH);
          else inkD += rectD(x, y, bw, topH);
          inkD += rectD(x, y + topH + br, bw, botH);
        } else {
          inkD += rectD(x, y, bw, bh);
        }
      }
      return '<path d="' + inkD + '" fill="' + c.ink + '"/>' +
        '<path d="' + accD + '" fill="' + c.acc + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 3;
      // Hard-edged stencil line broken by regular crisp bridge cuts + hard square markers
      var segs = '', sqs = '';
      var stride = Math.max(1, Math.floor(n / 6));
      for (var i = 0; i < n - 1; i++) {
        var x1 = pad + (i / (n - 1)) * (w - pad * 2);
        var y1 = pad + (1 - v[i]) * (h - pad * 2);
        var x2 = pad + ((i + 1) / (n - 1)) * (w - pad * 2);
        var y2 = pad + (1 - v[i + 1]) * (h - pad * 2);
        // Leave narrow stencil bridge gaps at ends of each segment
        segs += 'M' + f(x1 + (x2 - x1) * 0.1) + ' ' + f(y1 + (y2 - y1) * 0.1) +
          'L' + f(x1 + (x2 - x1) * 0.9) + ' ' + f(y1 + (y2 - y1) * 0.9);
        if (i % stride === 0) sqs += rectD(cl(x1 - 2.5, 0.5, w - 5.5), cl(y1 - 2.5, 0.5, h - 5.5), 5, 5);
      }
      var lx = w - pad, ly = pad + (1 - v[n - 1]) * (h - pad * 2);
      sqs += rectD(cl(lx - 2.5, 0.5, w - 5.5), cl(ly - 2.5, 0.5, h - 5.5), 5, 5);
      return '<path d="' + segs + '" stroke="' + c.ink + '" stroke-width="2.2"/>' +
        '<path d="' + sqs + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var p = s * 0.12, b = s - p * 2, br = s * 0.14;
      if (!on) {
        return '<path d="' + stencilBoxD(p, p, b, b, br) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.8" opacity="0.5"/>';
      }
      // Bridged stencil frame + split rigid amber inner stencil square!
      var ip = s * 0.28, iw = s * 0.44, gap = s * 0.09, hw = (iw - gap) * 0.5;
      return '<path d="' + stencilBoxD(p, p, b, b, br) + '" fill="none" stroke="' + c.ink + '" stroke-width="2"/>' +
        '<path d="' + rectD(ip, ip, hw, iw) + rectD(ip + hw + gap, ip, hw, iw) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var p = s * 0.12, b = s - p * 2, br = s * 0.18;
      if (!on && !today) {
        return '<path d="' + stencilBoxD(p, p, b, b, br) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.34"/>';
      }
      if (!on && today) {
        return '<path d="' + stencilBoxD(p, p, b, b, br) + '" fill="none" stroke="' + c.acc + '" stroke-width="2"/>';
      }
      var ip = s * 0.22, iw = s * 0.56, gap = s * 0.11, hw = (iw - gap) * 0.5;
      if (on && !today) {
        return '<path d="' + rectD(ip, ip, hw, iw) + rectD(ip + hw + gap, ip, hw, iw) + '" fill="' + c.ink + '"/>';
      }
      return '<path d="' + stencilBoxD(s * 0.08, s * 0.08, s * 0.84, s * 0.84, br) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + rectD(s * 0.26, s * 0.26, s * 0.19, s * 0.48) + rectD(s * 0.55, s * 0.26, s * 0.19, s * 0.48) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var p = s * 0.1, b = s - p * 2, br = s * 0.1;
      // Brutalist stenciled seal with 4 cardinal bridge breaks + split core blocks
      var inner = rectD(s * 0.24, s * 0.24, s * 0.21, s * 0.21) +
        rectD(s * 0.55, s * 0.24, s * 0.21, s * 0.21) +
        rectD(s * 0.24, s * 0.55, s * 0.21, s * 0.21) +
        rectD(s * 0.55, s * 0.55, s * 0.21, s * 0.21);
      return '<path d="' + stencilBoxD(p, p, b, b, br) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(2, s * 0.05)) + '"/>' +
        '<path d="' + inner + '" fill="' + c.ink + '" opacity="0.82"/>' +
        '<rect x="' + f(s * 0.41) + '" y="' + f(s * 0.24) + '" width="' + f(s * 0.18) + '" height="' + f(s * 0.52) + '" fill="' + c.acc + '" opacity="0.9"/>' +
        '<rect x="' + f(s * 0.24) + '" y="' + f(s * 0.46) + '" width="' + f(s * 0.52) + '" height="' + f(s * 0.08) + '" fill="' + c.dim + '" opacity="0.35"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, n = 8, br = 4;
      var sw = (w - br * (n - 1)) / n;
      var d1 = '', d2 = '';
      for (var i = 0; i < n; i++) {
        var x = i * (sw + br);
        if (i === 3 || i === 4) d2 += rectD(x, 2.5, sw, 5);
        else d1 += rectD(x, 3.2, sw, 3.6);
      }
      return '<path d="' + d1 + '" fill="' + c.ink + '" opacity="0.72"/>' +
        '<path d="' + d2 + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 17 - Qua ô cửa vỡ: nét phấn mảnh nhìn qua bụi, có tia đèn pha hình nón
  // =========================================================================
  KIT['17'] = {
    bar: function (p, w, h, c) {
      p = cl01(p);
      var y = h * 0.62, pw = w * p;
      // Scattered chalk dust motes
      var dust = '';
      for (var i = 0; i < 12; i++) {
        dust += dotD(cl(rnd(i, 1) * w, 1, w - 1), cl(rnd(i, 2) * h, 1, h - 1), 0.7 + rnd(i, 3) * 0.7);
      }
      var out = '<path d="' + dust + '" fill="' + c.dim + '" opacity="0.38"/>' +
        '<line x1="1" y1="' + f(y) + '" x2="' + f(w - 1) + '" y2="' + f(y) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.32" stroke-dasharray="5 3 2 3"/>';
      if (p > 0.005) {
        // Translucent conical searchlight beam fanning from a high light source onto the active bar!
        var srcX = cl(pw * 0.82, 3, w - 3), srcY = 1.2;
        var coneL = cl(pw - Math.max(12, h * 1.4), 0.5, w - 0.5);
        var coneR = cl(pw + Math.min(8, h * 0.6), 0.5, w - 0.5);
        out += '<polygon points="' + f(srcX) + ',' + f(srcY) + ' ' + f(coneL) + ',' + f(h - 0.5) + ' ' + f(coneR) + ',' + f(h - 0.5) + '" fill="' + c.acc + '" opacity="0.28"/>' +
          '<polygon points="' + f(srcX) + ',' + f(srcY) + ' ' + f((srcX + coneL) * 0.5) + ',' + f(h - 0.5) + ' ' + f((srcX + coneR) * 0.5) + ',' + f(h - 0.5) + '" fill="' + c.acc + '" opacity="0.24"/>' +
          '<line x1="1" y1="' + f(y) + '" x2="' + f(pw) + '" y2="' + f(y) + '" stroke="' + c.ink + '" stroke-width="1.25" stroke-dasharray="9 1.5 4 1.5"/>' +
          '<circle cx="' + f(srcX) + '" cy="' + f(srcY + 1) + '" r="' + f(Math.min(2.4, h * 0.18)) + '" fill="' + c.ink + '"/>';
      }
      return out;
    },
    ring: function (p, r, c) {
      p = cl01(p);
      var rm = r * 0.81, rIn = r * 0.66, rOut = r * 0.96;
      var dust = '';
      for (var i = 0; i < 16; i++) {
        var a = rnd(i, 1) * TAU;
        var rr = r * (0.67 + 0.28 * rnd(i, 2));
        dust += dotD(px(rr, a), py(rr, a), r * (0.008 + 0.008 * rnd(i, 3)));
      }
      var out = '<path d="' + dust + '" fill="' + c.dim + '" opacity="0.4"/>' +
        '<circle cx="0" cy="0" r="' + f(rm) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.3" stroke-dasharray="6 3 2 3"/>';
      if (p > 0.005) {
        var a2 = TOP + p * TAU;
        // Conical searchlight beam sweeping tangentially back from the active headlight point within [0.65r..0.97r]!
        var sx = px(rm, a2), sy = py(rm, a2);
        var aBack = a2 - Math.min(0.45, p * TAU * 0.85);
        var b1x = px(rOut, aBack), b1y = py(rOut, aBack);
        var b2x = px(rIn, aBack), b2y = py(rIn, aBack);
        out += '<polygon points="' + f(sx) + ',' + f(sy) + ' ' + f(b1x) + ',' + f(b1y) + ' ' + f(b2x) + ',' + f(b2y) + '" fill="' + c.acc + '" opacity="0.3"/>' +
          '<path d="' + arcD(rm, TOP, a2) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + f(Math.max(1.1, r * 0.02)) + '" stroke-dasharray="8 1.5 3 1.5"/>' +
          '<circle cx="' + f(sx) + '" cy="' + f(sy) + '" r="' + f(r * 0.055) + '" fill="' + c.acc + '" opacity="0.45"/>' +
          '<circle cx="' + f(sx) + '" cy="' + f(sy) + '" r="' + f(r * 0.028) + '" fill="' + c.ink + '"/>';
      }
      return out;
    },
    wave: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, step = w / n;
      var coneD = '', coreD = '', dotD0 = '', dustD = '';
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var len = Math.max(2, v[i] * (h - 3));
        var yTop = h - len;
        // Conical searchlight beam fanning down from headlight speck at (x, yTop) to base at y=h!
        var spread = step * 0.44;
        var xL = cl(x - spread, 0, w), xR = cl(x + spread, 0, w);
        coneD += 'M' + f(x) + ' ' + f(yTop) + 'L' + f(xL) + ' ' + f(h) + 'H' + f(xR) + 'Z';
        coreD += 'M' + f(x) + ' ' + f(yTop) + 'V' + f(h);
        if (v[i] > 0.05) dotD0 += dotD(x, yTop, cl(step * 0.16, 1, 2.2));
        if (i % 2 === 0) dustD += dotD(cl(x + (rnd(i, 2) - 0.5) * step, 1, w - 1), cl(yTop + len * rnd(i, 3), 1, h - 1), 0.75);
      }
      return '<path d="' + coneD + '" fill="' + c.acc + '" opacity="0.28"/>' +
        '<path d="' + coreD + '" stroke="' + c.ink + '" stroke-width="0.85" opacity="0.65" stroke-dasharray="3 2"/>' +
        '<path d="' + dustD + '" fill="' + c.dim + '" opacity="0.45"/>' +
        '<path d="' + dotD0 + '" fill="' + c.ink + '"/>';
    },
    line: function (v, w, h, c) {
      v = normV(v);
      var n = v.length, pad = 2.5;
      var d = '', cones = '', lamps = '', dust = '';
      var stride = Math.max(1, Math.floor(n / 4));
      for (var i = 0; i < n; i++) {
        var x = pad + (i / (n - 1)) * (w - pad * 2);
        var y = pad + (1 - v[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : 'L') + f(x) + ' ' + f(y);
        if (i > 0 && i < n - 1 && i % stride === 0) {
          var sp = Math.min(22, (h - y) * 0.42);
          cones += 'M' + f(x) + ' ' + f(y) + 'L' + f(cl(x - sp, 0.5, w - 0.5)) + ' ' + f(h - 0.5) + 'H' + f(cl(x + sp * 0.55, 0.5, w - 0.5)) + 'Z';
          lamps += dotD(x, y, 2);
        }
      }
      for (var k = 0; k < 10; k++) dust += dotD(cl(rnd(k, 4) * w, 1, w - 1), cl(rnd(k, 5) * h, 1, h - 1), 0.8);
      return '<path d="' + cones + '" fill="' + c.acc + '" opacity="0.24"/>' +
        '<path d="' + dust + '" fill="' + c.dim + '" opacity="0.4"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.15" stroke-dasharray="6 1.5 2 1.5"/>' +
        '<path d="' + lamps + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      // Jagged broken window frame outline in fine chalk
      var win = 'M' + f(s * 0.14) + ' ' + f(s * 0.84) + 'V' + f(s * 0.18) + 'L' + f(s * 0.42) + ' ' + f(s * 0.14) +
        'L' + f(s * 0.54) + ' ' + f(s * 0.24) + 'L' + f(s * 0.86) + ' ' + f(s * 0.18) + 'V' + f(s * 0.84) + 'Z';
      if (!on) {
        return '<path d="' + win + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.48" stroke-dasharray="4 2"/>' +
          '<circle cx="' + f(s * 0.6) + '" cy="' + f(s * 0.5) + '" r="0.8" fill="' + c.dim + '" opacity="0.4"/>';
      }
      return '<polygon points="' + f(s * 0.72) + ',' + f(s * 0.28) + ' ' + f(s * 0.18) + ',' + f(s * 0.82) + ' ' + f(s * 0.62) + ',' + f(s * 0.82) + '" fill="' + c.acc + '" opacity="0.48"/>' +
        '<path d="' + win + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<circle cx="' + f(s * 0.72) + '" cy="' + f(s * 0.28) + '" r="' + f(s * 0.08) + '" fill="' + c.ink + '"/>' +
        '<path d="' + dotD(s * 0.36, s * 0.56, 0.9) + dotD(s * 0.52, s * 0.68, 0.8) + '" fill="' + c.ink + '" opacity="0.75"/>';
    },
    cell: function (on, today, s, c) {
      var win = 'M' + f(s * 0.12) + ' ' + f(s * 0.86) + 'V' + f(s * 0.18) + 'L' + f(s * 0.44) + ' ' + f(s * 0.12) +
        'L' + f(s * 0.58) + ' ' + f(s * 0.24) + 'L' + f(s * 0.88) + ' ' + f(s * 0.16) + 'V' + f(s * 0.86) + 'Z';
      if (!on && !today) {
        return '<path d="' + dotD(s * 0.32, s * 0.42, 0.9) + dotD(s * 0.64, s * 0.58, 1) + dotD(s * 0.48, s * 0.66, 0.7) + '" fill="' + c.dim + '" opacity="0.35"/>' +
          '<path d="M' + f(s * 0.18) + ' ' + f(s * 0.82) + 'H' + f(s * 0.82) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.3"/>';
      }
      if (!on && today) {
        return '<path d="' + win + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3" stroke-dasharray="5 1.5"/>' +
          '<circle cx="' + f(s * 0.7) + '" cy="' + f(s * 0.32) + '" r="' + f(s * 0.09) + '" fill="' + c.acc + '"/>';
      }
      if (on && !today) {
        return '<polygon points="' + f(s * 0.72) + ',' + f(s * 0.2) + ' ' + f(s * 0.16) + ',' + f(s * 0.86) + ' ' + f(s * 0.62) + ',' + f(s * 0.86) + '" fill="' + c.acc + '" opacity="0.62"/>' +
          '<circle cx="' + f(s * 0.72) + '" cy="' + f(s * 0.2) + '" r="' + f(s * 0.085) + '" fill="' + c.ink + '"/>';
      }
      return '<polygon points="' + f(s * 0.3) + ',' + f(s * 0.28) + ' ' + f(s * 0.18) + ',' + f(s * 0.84) + ' ' + f(s * 0.66) + ',' + f(s * 0.84) + '" fill="' + c.acc + '" opacity="0.45"/>' +
        '<polygon points="' + f(s * 0.74) + ',' + f(s * 0.28) + ' ' + f(s * 0.36) + ',' + f(s * 0.84) + ' ' + f(s * 0.84) + ',' + f(s * 0.84) + '" fill="' + c.acc + '" opacity="0.45"/>' +
        '<path d="' + win + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<circle cx="' + f(s * 0.3) + '" cy="' + f(s * 0.28) + '" r="' + f(s * 0.07) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(s * 0.74) + '" cy="' + f(s * 0.28) + '" r="' + f(s * 0.07) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var m = s * 0.5, r = s * 0.44;
      var dust = '';
      for (var i = 0; i < 10; i++) dust += dotD(s * (0.2 + 0.6 * rnd(i, 1)), s * (0.2 + 0.6 * rnd(i, 2)), s * 0.012);
      // Through-broken-window jagged frame + twin crossing conical airship headlights!
      var jagged = 'M' + f(s * 0.16) + ' ' + f(s * 0.78) + 'V' + f(s * 0.28) + 'L' + f(s * 0.38) + ' ' + f(s * 0.2) +
        'L' + f(s * 0.48) + ' ' + f(s * 0.3) + 'L' + f(s * 0.72) + ' ' + f(s * 0.22) + 'L' + f(s * 0.84) + ' ' + f(s * 0.3) + 'V' + f(s * 0.78) + 'Z';
      return '<circle cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(r) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" stroke-dasharray="5 2.5" opacity="0.45"/>' +
        '<polygon points="' + f(s * 0.36) + ',' + f(s * 0.34) + ' ' + f(s * 0.2) + ',' + f(s * 0.78) + ' ' + f(s * 0.58) + ',' + f(s * 0.78) + '" fill="' + c.acc + '" opacity="0.34"/>' +
        '<polygon points="' + f(s * 0.68) + ',' + f(s * 0.32) + ' ' + f(s * 0.42) + ',' + f(s * 0.78) + ' ' + f(s * 0.8) + ',' + f(s * 0.78) + '" fill="' + c.acc + '" opacity="0.38"/>' +
        '<path d="' + jagged + '" fill="none" stroke="' + c.ink + '" stroke-width="1.15" stroke-dasharray="6 1.5"/>' +
        '<circle cx="' + f(s * 0.36) + '" cy="' + f(s * 0.34) + '" r="' + f(s * 0.032) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(s * 0.68) + '" cy="' + f(s * 0.32) + '" r="' + f(s * 0.035) + '" fill="' + c.ink + '"/>' +
        '<path d="' + dust + '" fill="' + c.ink + '" opacity="0.55"/>';
    },
    sep: function (w, c) {
      var m = w * 0.5, dust = '';
      for (var i = 0; i < 8; i++) dust += dotD(cl(rnd(i, 7) * w, 2, w - 2), cl(1.5 + rnd(i, 8) * 7, 1, 9), 0.75);
      return '<path d="' + dust + '" fill="' + c.dim + '" opacity="0.45"/>' +
        '<polygon points="' + f(m - 10) + ',1.5 ' + f(m - 24) + ',9.2 ' + f(m + 2) + ',9.2" fill="' + c.acc + '" opacity="0.32"/>' +
        '<polygon points="' + f(m + 10) + ',1.5 ' + f(m - 2) + ',9.2 ' + f(m + 24) + ',9.2" fill="' + c.acc + '" opacity="0.32"/>' +
        '<line x1="0" y1="8.8" x2="' + f(w) + '" y2="8.8" stroke="' + c.ink + '" stroke-width="0.95" stroke-dasharray="8 2 3 2" opacity="0.8"/>' +
        '<circle cx="' + f(m - 10) + '" cy="1.8" r="1.2" fill="' + c.ink + '"/>' +
        '<circle cx="' + f(m + 10) + '" cy="1.8" r="1.2" fill="' + c.ink + '"/>';
    }
  };
})();
