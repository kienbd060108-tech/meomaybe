// @ts-nocheck
// Made by tools/canh-port.py. Change design/mau50 instead.
import{KIT}from'./kit.js';
(function () {
  function cl(x, a, b) {
    if (typeof x !== 'number' || !isFinite(x)) return a;
    return x < a ? a : x > b ? b : x;
  }
  function n(x) {
    if (typeof x !== 'number' || !isFinite(x)) return '0';
    var v = Math.round(x * 100) / 100;
    return v === 0 ? '0' : String(v);
  }
  function p01(p) { return cl(+p, 0, 1); }
  function det(i, seed) {
    var x = Math.sin((i + 1) * 12.9898 + (seed || 0) * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  function arr(v) {
    if (!Array.isArray(v) || v.length === 0) return [0.5];
    var out = new Array(v.length);
    for (var i = 0; i < v.length; i++) out[i] = cl(+v[i], 0, 1);
    return out;
  }
  function px(r, a) { return r * Math.cos(a); }
  function py(r, a) { return r * Math.sin(a); }
  function arcAtD(cx, cy, r, a0, a1) {
    var span = a1 - a0;
    if (span <= 0.0005) return '';
    if (span >= Math.PI * 2 - 0.001) {
      var am = a0 + Math.PI;
      return 'M' + n(cx + px(r, a0)) + ' ' + n(cy + py(r, a0)) +
        ' A' + n(r) + ' ' + n(r) + ' 0 1 1 ' + n(cx + px(r, am)) + ' ' + n(cy + py(r, am)) +
        ' A' + n(r) + ' ' + n(r) + ' 0 1 1 ' + n(cx + px(r, a0)) + ' ' + n(cy + py(r, a0));
    }
    var lg = span > Math.PI ? 1 : 0;
    return 'M' + n(cx + px(r, a0)) + ' ' + n(cy + py(r, a0)) +
      ' A' + n(r) + ' ' + n(r) + ' 0 ' + lg + ' 1 ' + n(cx + px(r, a1)) + ' ' + n(cy + py(r, a1));
  }
  function arcD(r, a0, a1) {
    return arcAtD(0, 0, r, a0, a1);
  }
  function wedgeD(rIn, rOut, a0, a1) {
    var span = a1 - a0;
    if (span <= 0.0005) return '';
    if (span >= Math.PI * 2 - 0.002) {
      return wedgeD(rIn, rOut, a0, a0 + Math.PI) + ' ' + wedgeD(rIn, rOut, a0 + Math.PI, a0 + Math.PI * 2 - 0.002);
    }
    var lg = span > Math.PI ? 1 : 0;
    return 'M' + n(px(rOut, a0)) + ' ' + n(py(rOut, a0)) +
      ' A' + n(rOut) + ' ' + n(rOut) + ' 0 ' + lg + ' 1 ' + n(px(rOut, a1)) + ' ' + n(py(rOut, a1)) +
      ' L' + n(px(rIn, a1)) + ' ' + n(py(rIn, a1)) +
      ' A' + n(rIn) + ' ' + n(rIn) + ' 0 ' + lg + ' 0 ' + n(px(rIn, a0)) + ' ' + n(py(rIn, a0)) + ' Z';
  }
  function chamfRectD(x, y, w, h, cut) {
    var k = Math.min(cut, w * 0.45, h * 0.45);
    return 'M' + n(x + k) + ' ' + n(y) +
      ' L' + n(x + w) + ' ' + n(y) +
      ' L' + n(x + w) + ' ' + n(y + h - k) +
      ' L' + n(x + w - k) + ' ' + n(y + h) +
      ' L' + n(x) + ' ' + n(y + h) +
      ' L' + n(x) + ' ' + n(y + k) + ' Z';
  }
  function octChamfD(x, y, w, h, cut) {
    var k = Math.min(cut, w * 0.4, h * 0.4);
    return 'M' + n(x + k) + ' ' + n(y) +
      ' L' + n(x + w - k) + ' ' + n(y) +
      ' L' + n(x + w) + ' ' + n(y + k) +
      ' L' + n(x + w) + ' ' + n(y + h - k) +
      ' L' + n(x + w - k) + ' ' + n(y + h) +
      ' L' + n(x + k) + ' ' + n(y + h) +
      ' L' + n(x) + ' ' + n(y + h - k) +
      ' L' + n(x) + ' ' + n(y + k) + ' Z';
  }
  function sakuraD(cx, cy, R, rot) {
    var d = '';
    for (var i = 0; i < 5; i++) {
      var a = (rot || 0) - Math.PI / 2 + i * Math.PI * 2 / 5;
      var aL = a - 0.42, aR = a + 0.42;
      var c1x = cx + Math.cos(aL) * R * 0.72, c1y = cy + Math.sin(aL) * R * 0.72;
      var c2x = cx + Math.cos(aR) * R * 0.72, c2y = cy + Math.sin(aR) * R * 0.72;
      var t1x = cx + Math.cos(a - 0.14) * R, t1y = cy + Math.sin(a - 0.14) * R;
      var ntx = cx + Math.cos(a) * R * 0.76, nty = cy + Math.sin(a) * R * 0.76;
      var t2x = cx + Math.cos(a + 0.14) * R, t2y = cy + Math.sin(a + 0.14) * R;
      d += 'M' + n(cx) + ' ' + n(cy) +
        ' Q' + n(c1x) + ' ' + n(c1y) + ' ' + n(t1x) + ' ' + n(t1y) +
        ' L' + n(ntx) + ' ' + n(nty) +
        ' L' + n(t2x) + ' ' + n(t2y) +
        ' Q' + n(c2x) + ' ' + n(c2y) + ' ' + n(cx) + ' ' + n(cy) + ' Z ';
    }
    return d.trim();
  }
  function star4D(cx, cy, R, rIn) {
    var ri = rIn || R * 0.28;
    return 'M' + n(cx) + ' ' + n(cy - R) +
      ' L' + n(cx + ri) + ' ' + n(cy - ri) +
      ' L' + n(cx + R) + ' ' + n(cy) +
      ' L' + n(cx + ri) + ' ' + n(cy + ri) +
      ' L' + n(cx) + ' ' + n(cy + R) +
      ' L' + n(cx - ri) + ' ' + n(cy + ri) +
      ' L' + n(cx - R) + ' ' + n(cy) +
      ' L' + n(cx - ri) + ' ' + n(cy - ri) + ' Z';
  }
  function leafD(cx, cy, len, wid, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var tx = cx + ca * len * 0.5, ty = cy + sa * len * 0.5;
    var bx = cx - ca * len * 0.5, by = cy - sa * len * 0.5;
    var nx = -sa * wid, ny = ca * wid;
    return 'M' + n(bx) + ' ' + n(by) +
      ' Q' + n(cx + nx) + ' ' + n(cy + ny) + ' ' + n(tx) + ' ' + n(ty) +
      ' Q' + n(cx - nx) + ' ' + n(cy - ny) + ' ' + n(bx) + ' ' + n(by) + ' Z';
  }
  function lancetD(x, y, w, h) {
    var archH = Math.min(h * 0.45, w * 0.72);
    var mx = x + w * 0.5;
    return 'M' + n(x) + ' ' + n(y + h) +
      ' L' + n(x) + ' ' + n(y + archH) +
      ' Q' + n(x) + ' ' + n(y + archH * 0.25) + ' ' + n(mx) + ' ' + n(y) +
      ' Q' + n(x + w) + ' ' + n(y + archH * 0.25) + ' ' + n(x + w) + ' ' + n(y + archH) +
      ' L' + n(x + w) + ' ' + n(y + h) + ' Z';
  }
  function cloud3D(cx, cy, w, h) {
    var x0 = cx - w * 0.48, x1 = cx + w * 0.48, yb = cy + h * 0.36;
    return 'M' + n(x0 + w * 0.14) + ' ' + n(yb) +
      ' A' + n(w * 0.18) + ' ' + n(h * 0.28) + ' 0 1 1 ' + n(cx - w * 0.18) + ' ' + n(cy - h * 0.08) +
      ' A' + n(w * 0.24) + ' ' + n(h * 0.38) + ' 0 1 1 ' + n(cx + w * 0.2) + ' ' + n(cy - h * 0.05) +
      ' A' + n(w * 0.17) + ' ' + n(h * 0.26) + ' 0 1 1 ' + n(x1 - w * 0.12) + ' ' + n(yb) + ' Z';
  }
  function lanternD(cx, cy, rw, rh) {
    var capW = rw * 0.56, capH = Math.max(1, rh * 0.16);
    var body = 'M' + n(cx - capW) + ' ' + n(cy - rh + capH) +
      ' C' + n(cx - rw * 1.15) + ' ' + n(cy - rh * 0.45) + ' ' + n(cx - rw * 1.15) + ' ' + n(cy + rh * 0.45) + ' ' + n(cx - capW) + ' ' + n(cy + rh - capH) +
      ' L' + n(cx + capW) + ' ' + n(cy + rh - capH) +
      ' C' + n(cx + rw * 1.15) + ' ' + n(cy + rh * 0.45) + ' ' + n(cx + rw * 1.15) + ' ' + n(cy - rh * 0.45) + ' ' + n(cx + capW) + ' ' + n(cy - rh + capH) + ' Z';
    return body;
  }
  function lanternRibsD(cx, cy, rw, rh) {
    var y1 = cy - rh * 0.34, y2 = cy, y3 = cy + rh * 0.34;
    var w1 = rw * 0.88, w2 = rw * 0.96, w3 = rw * 0.88;
    return 'M' + n(cx - w1) + ' ' + n(y1) + ' Q' + n(cx) + ' ' + n(y1 + rh * 0.12) + ' ' + n(cx + w1) + ' ' + n(y1) +
      ' M' + n(cx - w2) + ' ' + n(y2) + ' Q' + n(cx) + ' ' + n(y2 + rh * 0.12) + ' ' + n(cx + w2) + ' ' + n(y2) +
      ' M' + n(cx - w3) + ' ' + n(y3) + ' Q' + n(cx) + ' ' + n(y3 + rh * 0.12) + ' ' + n(cx + w3) + ' ' + n(y3);
  }
  function kifudaD(x, y, w, h, cut) {
    var k = Math.min(cut, w * 0.3, h * 0.25);
    return 'M' + n(x + k) + ' ' + n(y) +
      ' L' + n(x + w - k) + ' ' + n(y) +
      ' L' + n(x + w) + ' ' + n(y + k) +
      ' L' + n(x + w) + ' ' + n(y + h) +
      ' L' + n(x) + ' ' + n(y + h) +
      ' L' + n(x) + ' ' + n(y + k) + ' Z';
  }
  function sampleIdx(len, maxN) {
    var out = [];
    if (len <= maxN) {
      for (var i = 0; i < len; i++) out.push(i);
      return out;
    }
    for (var j = 0; j < maxN; j++) {
      out.push(Math.round(j * (len - 1) / (maxN - 1)));
    }
    return out;
  }

  // =========================================================================
  // 18: Bảng quảng cáo — đồ họa thể thao: hình bình hành xiên, góc cắt
  // =========================================================================
  KIT['18'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pad = Math.min(1.5, h * 0.14);
      var ih = Math.max(2, h - pad * 2);
      var sk = Math.min(ih * 0.45, w * 0.06);
      var cut = Math.min(ih * 0.4, 8);
      var segs = Math.max(8, Math.min(22, Math.floor(w / Math.max(12, ih * 1.15))));
      var usable = Math.max(4, w - pad * 2 - sk);
      var gap = Math.max(1.5, Math.min(3.5, usable / segs * 0.22));
      var sw = (usable - gap * (segs - 1)) / segs;
      var lit = Math.round(p * segs);
      var dInk = '', dDim = '', dAcc = '';
      for (var i = 0; i < segs; i++) {
        var x0 = pad + i * (sw + gap);
        var y0 = pad + 1, y1 = h - pad - 1;
        var poly = 'M' + n(x0 + sk) + ' ' + n(y0) +
          ' L' + n(x0 + sk + sw) + ' ' + n(y0) +
          ' L' + n(x0 + sw) + ' ' + n(y1) +
          ' L' + n(x0) + ' ' + n(y1) + ' Z ';
        if (p > 0 && i < lit) {
          if (i === lit - 1) dAcc += poly;
          else dInk += poly;
        } else {
          dDim += poly;
        }
      }
      var frame = chamfRectD(pad * 0.5, pad * 0.5, w - pad, h - pad, cut);
      var s = '<path d="' + frame + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.45"/>';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.18"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rIn = r * 0.70, rOut = r * 0.94;
      var segs = 24;
      var step = Math.PI * 2 / segs;
      var gap = step * 0.22;
      var skew = step * 0.24;
      var lit = Math.round(p * segs);
      var dInk = '', dDim = '', dAcc = '';
      for (var i = 0; i < segs; i++) {
        var a0 = -Math.PI / 2 + i * step;
        var a1 = a0 + step - gap;
        var poly = 'M' + n(px(rOut, a0 + skew)) + ' ' + n(py(rOut, a0 + skew)) +
          ' L' + n(px(rOut, a1 + skew)) + ' ' + n(py(rOut, a1 + skew)) +
          ' L' + n(px(rIn, a1)) + ' ' + n(py(rIn, a1)) +
          ' L' + n(px(rIn, a0)) + ' ' + n(py(rIn, a0)) + ' Z ';
        if (p > 0 && i < lit) {
          if (i >= lit - 2 && lit > 2 || i === lit - 1) dAcc += poly;
          else dInk += poly;
        } else {
          dDim += poly;
        }
      }
      var ticks = '';
      for (var k = 0; k < 4; k++) {
        var ak = -Math.PI / 2 + k * Math.PI / 2;
        ticks += 'M' + n(px(r * 0.65, ak)) + ' ' + n(py(r * 0.65, ak)) +
          ' L' + n(px(r * 0.68, ak)) + ' ' + n(py(r * 0.68, ak)) +
          ' M' + n(px(r * 0.96, ak)) + ' ' + n(py(r * 0.96, ak)) +
          ' L' + n(px(r * 0.99, ak)) + ' ' + n(py(r * 0.99, ak)) + ' ';
      }
      var s = '<path d="' + ticks.trim() + '" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.55"/>';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.22"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v);
      var m = a.length;
      var sk = Math.min(w / m * 0.45, h * 0.14);
      var step = (w - sk) / m;
      var bw = Math.max(1.5, step * 0.72);
      var dInk = '', dAcc = '', dDim = '';
      for (var i = 0; i < m; i++) {
        var val = a[i];
        var bh = Math.max(2, val * (h - 3));
        var x0 = i * step;
        var yTop = h - bh;
        var capH = Math.min(3.2, bh * 0.35);
        var sTop = sk * (bh / Math.max(1, h));
        dDim += 'M' + n(x0 + sk * 0.5) + ' ' + n(h - 1.5) + ' L' + n(x0 + sk * 0.5 + bw) + ' ' + n(h - 1.5) + ' ';
        dInk += 'M' + n(x0 + sTop) + ' ' + n(yTop + capH) +
          ' L' + n(x0 + sTop + bw) + ' ' + n(yTop + capH) +
          ' L' + n(x0 + bw) + ' ' + n(h) +
          ' L' + n(x0) + ' ' + n(h) + ' Z ';
        if (val > 0.15) {
          dAcc += 'M' + n(x0 + sTop + 0.4) + ' ' + n(yTop) +
            ' L' + n(x0 + sTop + bw + 0.4) + ' ' + n(yTop) +
            ' L' + n(x0 + sTop + bw) + ' ' + n(yTop + capH * 0.85) +
            ' L' + n(x0 + sTop) + ' ' + n(yTop + capH * 0.85) + ' Z ';
        }
      }
      return '<path d="' + dDim.trim() + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.3"/>' +
        '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.88"/>' +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v);
      var m = a.length;
      var pad = 3;
      var pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var poly = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        var mx = p0[0] + (p1[0] - p0[0]) * 0.25;
        poly += ' L' + n(mx) + ' ' + n(p0[1]) + ' L' + n(p1[0]) + ' ' + n(p1[1]);
      }
      var area = poly + ' L' + n(pts[m - 1][0]) + ' ' + n(h - 1) + ' L' + n(pts[0][0]) + ' ' + n(h - 1) + ' Z';
      var idxs = sampleIdx(m, 8);
      var nodes = '';
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        nodes += 'M' + n(pt0[0] - 2) + ' ' + n(pt0[1] - 2) +
          ' L' + n(pt0[0] + 3) + ' ' + n(pt0[1] - 2) +
          ' L' + n(pt0[0] + 2) + ' ' + n(pt0[1] + 2) +
          ' L' + n(pt0[0] - 3) + ' ' + n(pt0[1] + 2) + ' Z ';
      }
      var last = pts[m - 1];
      var s = '<path d="' + area + '" fill="' + c.dim + '" opacity="0.16"/>' +
        '<path d="' + poly + '" fill="none" stroke="' + c.ink + '" stroke-width="2" stroke-linejoin="bevel"/>' +
        '<path d="' + nodes.trim() + '" fill="' + c.ink + '" opacity="0.75"/>' +
        '<polygon points="' + n(last[0] - 3) + ',' + n(last[1] - 3) + ' ' + n(last[0] + 3) + ',' + n(last[1] - 3) + ' ' + n(last[0] + 1.5) + ',' + n(last[1] + 3) + ' ' + n(last[0] - 4.5) + ',' + n(last[1] + 3) + '" fill="' + c.acc + '"/>';
      return s;
    },
    mark: function (on, s, c) {
      var pad = s * 0.1, sz = s - pad * 2, cut = s * 0.22;
      var box = chamfRectD(pad, pad, sz, sz, cut);
      if (!on) {
        return '<path d="' + box + '" fill="none" stroke="' + c.dim + '" stroke-width="' + n(Math.max(1.2, s * 0.08)) + '" opacity="0.65"/>' +
          '<polygon points="' + n(s * 0.72) + ',' + n(s * 0.18) + ' ' + n(s * 0.84) + ',' + n(s * 0.18) + ' ' + n(s * 0.78) + ',' + n(s * 0.3) + ' ' + n(s * 0.66) + ',' + n(s * 0.3) + '" fill="' + c.dim + '" opacity="0.4"/>';
      }
      return '<path d="' + box + '" fill="' + c.ink + '"/>' +
        '<polygon points="' + n(s * 0.24) + ',' + n(s * 0.52) + ' ' + n(s * 0.34) + ',' + n(s * 0.44) + ' ' + n(s * 0.45) + ',' + n(s * 0.62) + ' ' + n(s * 0.76) + ',' + n(s * 0.24) + ' ' + n(s * 0.84) + ',' + n(s * 0.32) + ' ' + n(s * 0.45) + ',' + n(s * 0.78) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var pad = s * 0.08, sz = s - pad * 2, cut = s * 0.22;
      var box = chamfRectD(pad, pad, sz, sz, cut);
      if (!on && !today) {
        return '<path d="' + box + '" fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>';
      }
      if (on && !today) {
        return '<path d="' + box + '" fill="' + c.ink + '" opacity="0.88"/>' +
          '<polygon points="' + n(s * 0.62) + ',' + n(pad) + ' ' + n(s * 0.8) + ',' + n(pad) + ' ' + n(s * 0.56) + ',' + n(s - pad) + ' ' + n(s * 0.38) + ',' + n(s - pad) + '" fill="' + c.acc + '" opacity="0.45"/>';
      }
      if (!on && today) {
        return '<path d="' + box + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
          '<polygon points="' + n(s * 0.34) + ',' + n(s * 0.32) + ' ' + n(s * 0.72) + ',' + n(s * 0.32) + ' ' + n(s * 0.64) + ',' + n(s * 0.68) + ' ' + n(s * 0.26) + ',' + n(s * 0.68) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      return '<path d="' + box + '" fill="' + c.acc + '"/>' +
        '<polygon points="' + n(s * 0.26) + ',' + n(s * 0.76) + ' ' + n(s * 0.46) + ',' + n(s * 0.24) + ' ' + n(s * 0.68) + ',' + n(s * 0.24) + ' ' + n(s * 0.48) + ',' + n(s * 0.76) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.45;
      var oct = octChamfD(cx - R, cy - R, R * 2, R * 2, R * 0.45);
      var blades = '';
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        var a2 = a + 0.34;
        blades += 'M' + n(cx + px(R * 0.32, a)) + ' ' + n(cy + py(R * 0.32, a)) +
          ' L' + n(cx + px(R * 0.82, a + 0.16)) + ' ' + n(cy + py(R * 0.82, a + 0.16)) +
          ' L' + n(cx + px(R * 0.82, a2 + 0.16)) + ' ' + n(cy + py(R * 0.82, a2 + 0.16)) +
          ' L' + n(cx + px(R * 0.32, a2)) + ' ' + n(cy + py(R * 0.32, a2)) + ' Z ';
      }
      var hub = octChamfD(cx - R * 0.22, cy - R * 0.22, R * 0.44, R * 0.44, R * 0.12);
      return '<path d="' + oct + '" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.ink + '" stroke-width="' + n(Math.max(1.2, s * 0.035)) + '"/>' +
        '<path d="' + blades.trim() + '" fill="' + c.ink + '" opacity="0.82"/>' +
        '<path d="' + hub + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.09) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var stripes = '';
      for (var i = -1; i <= 1; i++) {
        var x = mid + i * 11 - 4;
        stripes += 'M' + n(x + 3) + ' 2 L' + n(x + 9) + ' 2 L' + n(x + 6) + ' 8 L' + n(x) + ' 8 Z ';
      }
      return '<line x1="2" y1="5" x2="' + n(Math.max(4, mid - 22)) + '" y2="5" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.5"/>' +
        '<line x1="' + n(Math.min(w - 4, mid + 22)) + '" y1="5" x2="' + n(w - 2) + '" y2="5" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.5"/>' +
        '<path d="' + stripes.trim() + '" fill="' + c.acc + '"/>' +
        '<polygon points="0,3 5,3 3,7 0,7" fill="' + c.ink + '"/>' +
        '<polygon points="' + n(w - 3) + ',3 ' + n(w) + ',3 ' + n(w) + ',7 ' + n(w - 5) + ',7" fill="' + c.ink + '"/>';
    }
  };

  // =========================================================================
  // 19: Đào neon — neon mảnh hồng, cánh hoa đào năm cánh
  // =========================================================================
  KIT['19'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cy = h * 0.5;
      var pad = Math.min(h * 0.48, 8);
      var x0 = pad, x1 = Math.max(x0 + 2, w - pad);
      var xp = x0 + (x1 - x0) * p;
      var rF = Math.min(h * 0.44, 9);
      var s = '<line x1="' + n(x0) + '" y1="' + n(cy) + '" x2="' + n(x1) + '" y2="' + n(cy) + '" stroke="' + c.dim + '" stroke-width="' + n(Math.max(1.2, h * 0.14)) + '" stroke-linecap="round" opacity="0.28"/>';
      if (p > 0.005) {
        s += '<line x1="' + n(x0) + '" y1="' + n(cy) + '" x2="' + n(xp) + '" y2="' + n(cy) + '" stroke="' + c.ink + '" stroke-width="' + n(Math.min(h * 0.52, 6)) + '" stroke-linecap="round" opacity="0.24"/>' +
          '<line x1="' + n(x0) + '" y1="' + n(cy) + '" x2="' + n(xp) + '" y2="' + n(cy) + '" stroke="' + c.ink + '" stroke-width="' + n(Math.max(1.2, Math.min(h * 0.2, 2.4))) + '" stroke-linecap="round"/>';
        var bCount = Math.min(4, Math.floor((xp - x0) / Math.max(26, rF * 4)));
        var smallB = '';
        for (var i = 1; i <= bCount; i++) {
          var bx = x0 + (xp - x0) * i / (bCount + 1);
          var by = cy + (i % 2 === 0 ? -1 : 1) * Math.min(h * 0.14, 2.5);
          smallB += sakuraD(bx, by, rF * 0.62, i * 0.7) + ' ';
        }
        if (smallB) s += '<path d="' + smallB.trim() + '" fill="' + c.ink + '" opacity="0.55"/>';
        s += '<path d="' + sakuraD(xp, cy, rF, p * 3) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.7" opacity="0.95"/>' +
          '<circle cx="' + n(xp) + '" cy="' + n(cy) + '" r="' + n(rF * 0.24) + '" fill="' + c.acc + '"/>';
      } else {
        s += '<path d="' + sakuraD(x0, cy, rF * 0.75, 0) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rMid = r * 0.80, rIn = r * 0.71, rOut = r * 0.89;
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var s = '<circle cx="0" cy="0" r="' + n(rMid) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.28"/>' +
        '<circle cx="0" cy="0" r="' + n(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.18"/>';
      if (p > 0.005) {
        var ad = arcD(rMid, a0, a1);
        var adOut = arcD(rOut, a0, a1);
        s += '<path d="' + ad + '" fill="none" stroke="' + c.ink + '" stroke-width="' + n(Math.min(r * 0.1, 7)) + '" stroke-linecap="round" opacity="0.22"/>' +
          '<path d="' + ad + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
          '<path d="' + adOut + '" fill="none" stroke="' + c.acc + '" stroke-width="0.9" stroke-linecap="round" opacity="0.65"/>';
        var bls = '', blCount = Math.max(1, Math.min(6, Math.floor(p * 6)));
        var fR = Math.min(r * 0.11, 11);
        for (var i = 0; i < blCount; i++) {
          var ai = a0 + (a1 - a0) * (i + 0.5) / blCount;
          bls += sakuraD(px(rMid, ai), py(rMid, ai), fR * 0.72, ai) + ' ';
        }
        s += '<path d="' + bls.trim() + '" fill="' + c.ink + '" opacity="0.75"/>' +
          '<path d="' + sakuraD(px(rMid, a1), py(rMid, a1), fR, a1) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.9"/>' +
          '<circle cx="' + n(px(rMid, a1)) + '" cy="' + n(py(rMid, a1)) + '" r="' + n(fR * 0.28) + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m;
      var dGlow = '', dCore = '', dBlos = '', dDot = '';
      var fR = Math.min(step * 0.46, h * 0.16, 6.5);
      for (var i = 0; i < m; i++) {
        var cx = (i + 0.5) * step;
        var yt = Math.max(fR + 1, h - a[i] * (h - fR - 2));
        dGlow += 'M' + n(cx) + ' ' + n(h) + ' L' + n(cx) + ' ' + n(yt) + ' ';
        dCore += 'M' + n(cx) + ' ' + n(h) + ' L' + n(cx) + ' ' + n(yt) + ' ';
        if (a[i] > 0.35 && (m <= 20 || i % 2 === 0)) {
          dBlos += sakuraD(cx, yt, fR, i * 0.5) + ' ';
        } else {
          dDot += 'M' + n(cx - 1.2) + ' ' + n(yt) + ' L' + n(cx + 1.2) + ' ' + n(yt) + ' ';
        }
      }
      return '<path d="' + dGlow.trim() + '" stroke="' + c.ink + '" stroke-width="' + n(Math.min(step * 0.55, 5.5)) + '" stroke-linecap="round" opacity="0.22"/>' +
        '<path d="' + dCore.trim() + '" stroke="' + c.ink + '" stroke-width="1.4" stroke-linecap="round"/>' +
        (dDot ? '<path d="' + dDot.trim() + '" stroke="' + c.acc + '" stroke-width="2.2" stroke-linecap="round"/>' : '') +
        (dBlos ? '<path d="' + dBlos.trim() + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.6"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 5;
      var d = '', dRef = '', pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
        dRef += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(Math.min(h - 1, y + 4));
      }
      var blos = '', idxs = sampleIdx(m, 6);
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        blos += sakuraD(pt0[0], pt0[1], 4.2, k * 0.9) + ' ';
      }
      var last = pts[m - 1];
      return '<path d="' + dRef + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.28"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.22"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + blos.trim() + '" fill="' + c.ink + '" opacity="0.8"/>' +
        '<circle cx="' + n(last[0]) + '" cy="' + n(last[1]) + '" r="2.2" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.42;
      var fl = sakuraD(cx, cy, R, 0);
      if (!on) {
        return '<path d="' + fl + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.65"/>';
      }
      return '<path d="' + fl + '" fill="' + c.ink + '" opacity="0.26" stroke="' + c.ink + '" stroke-width="2.4"/>' +
        '<path d="' + fl + '" fill="' + c.ink + '" opacity="0.9"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.28) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.36;
      if (!on && !today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.34) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.34"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.08) + '" fill="' + c.dim + '" opacity="0.35"/>';
      }
      if (on && !today) {
        return '<path d="' + sakuraD(cx, cy, R, 0) + '" fill="' + c.ink + '" opacity="0.9"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.25) + '" fill="' + c.acc + '"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.43) + '" fill="none" stroke="' + c.acc + '" stroke-width="2.4" opacity="0.3"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.43) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
          '<path d="' + sakuraD(cx, cy, R * 0.85, 0) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.44) + '" fill="' + c.acc + '" fill-opacity="0.2" stroke="' + c.acc + '" stroke-width="1.4"/>' +
        '<path d="' + sakuraD(cx, cy, R * 0.96, 0.3) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.28) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.ink + '" stroke-width="3.2" opacity="0.22"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.72) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>' +
        '<path d="' + sakuraD(cx, cy, R * 0.62, 0) + '" fill="' + c.ink + '" fill-opacity="0.25" stroke="' + c.ink + '" stroke-width="1.1"/>' +
        '<path d="' + sakuraD(cx, cy, R * 0.34, Math.PI / 5) + '" fill="' + c.acc + '" opacity="0.9"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.1) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      return '<line x1="2" y1="5" x2="' + n(w - 2) + '" y2="5" stroke="' + c.ink + '" stroke-width="3" opacity="0.18"/>' +
        '<line x1="2" y1="5" x2="' + n(Math.max(4, mid - 8)) + '" y2="5" stroke="' + c.ink + '" stroke-width="1.1" opacity="0.85"/>' +
        '<line x1="' + n(Math.min(w - 4, mid + 8)) + '" y1="5" x2="' + n(w - 2) + '" y2="5" stroke="' + c.ink + '" stroke-width="1.1" opacity="0.85"/>' +
        '<path d="' + sakuraD(mid, 5, 4.4, 0) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.6"/>' +
        '<circle cx="' + n(mid) + '" cy="5" r="1.2" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 20: Trong sương — nét trắng tan dần xuống dưới như sương
  // =========================================================================
  KIT['20'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pw = w * p;
      var s = '<line x1="1" y1="1.5" x2="' + n(w - 1) + '" y2="1.5" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.28"/>' +
        '<line x1="1" y1="' + n(h * 0.5) + '" x2="' + n(w - 1) + '" y2="' + n(h * 0.5) + '" stroke="' + c.dim + '" stroke-width="1" stroke-dasharray="6 6" opacity="0.16"/>';
      if (p > 0.005) {
        var rows = 5;
        for (var i = 0; i < rows; i++) {
          var t = i / (rows - 1);
          var y = 1.5 + t * Math.max(1, h - 3);
          var op = 0.95 * Math.pow(1 - t * 0.88, 1.4);
          var sw = Math.max(0.7, (1 - t * 0.55) * Math.min(2.4, h * 0.22));
          if (i < 2) {
            s += '<line x1="1" y1="' + n(y) + '" x2="' + n(Math.max(2, pw - i * 1.5)) + '" y2="' + n(y) + '" stroke="' + c.ink + '" stroke-width="' + n(sw) + '" opacity="' + n(op) + '"/>';
          } else {
            var segs = Math.max(2, Math.min(12, Math.floor(pw / (10 + i * 5))));
            var d = '';
            for (var j = 0; j < segs; j++) {
              var sx = 1 + (pw - 2) * (j + det(j, i) * 0.3) / segs;
              var sl = Math.max(2, (pw / segs) * (0.62 - t * 0.35));
              if (sx < pw - 1) d += 'M' + n(sx) + ' ' + n(y) + ' L' + n(Math.min(pw, sx + sl)) + ' ' + n(y) + ' ';
            }
            if (d) s += '<path d="' + d.trim() + '" stroke="' + c.ink + '" stroke-width="' + n(sw) + '" opacity="' + n(op) + '"/>';
          }
        }
        var bx = cl(pw, 3, w - 3);
        var coneR = Math.min(h * 0.85, 14);
        s += '<polygon points="' + n(bx) + ',' + n(h * 0.35) + ' ' + n(Math.min(w - 1, bx + coneR)) + ',' + n(Math.max(1, h * 0.12)) + ' ' + n(Math.min(w - 1, bx + coneR)) + ',' + n(Math.min(h - 1, h * 0.85)) + '" fill="' + c.acc + '" opacity="0.28"/>' +
          '<circle cx="' + n(bx) + '" cy="' + n(h * 0.35) + '" r="' + n(Math.min(2.6, h * 0.24)) + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var s = '<circle cx="0" cy="0" r="' + n(r * 0.94) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.26"/>' +
        '<circle cx="0" cy="0" r="' + n(r * 0.80) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" stroke-dasharray="4 6" opacity="0.14"/>';
      if (p > 0.005) {
        var layers = 5;
        for (var i = 0; i < layers; i++) {
          var t = i / (layers - 1);
          var ri = r * (0.94 - t * 0.26);
          var op = 0.95 * Math.pow(1 - t * 0.86, 1.45);
          var sw = Math.max(0.8, (1 - t * 0.5) * 2.4);
          var da = i >= 2 ? ' stroke-dasharray="' + n(8 - i * 1.4) + ' ' + n(3 + i * 2) + '"' : '';
          s += '<path d="' + arcD(ri, a0, a1) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + n(sw) + '"' + da + ' opacity="' + n(op) + '"/>';
        }
        var hx = px(r * 0.92, a1), hy = py(r * 0.92, a1);
        s += '<circle cx="' + n(hx) + '" cy="' + n(hy) + '" r="' + n(Math.min(r * 0.06, 5)) + '" fill="' + c.acc + '" opacity="0.35"/>' +
          '<circle cx="' + n(hx) + '" cy="' + n(hy) + '" r="' + n(Math.min(r * 0.03, 2.5)) + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(1.5, step * 0.68);
      var dTop = '', dMid = '', dLow = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(2, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        var h1 = bh * 0.28, h2 = bh * 0.34, h3 = bh * 0.38;
        dTop += 'M' + n(x) + ' ' + n(yt) + ' h' + n(bw) + ' v' + n(h1) + ' h' + n(-bw) + ' Z ';
        dMid += 'M' + n(x) + ' ' + n(yt + h1) + ' h' + n(bw) + ' v' + n(h2) + ' h' + n(-bw) + ' Z ';
        dLow += 'M' + n(x + bw * 0.15) + ' ' + n(yt + h1 + h2) + ' h' + n(bw * 0.7) + ' v' + n(h3 * 0.85) + ' h' + n(-bw * 0.7) + ' Z ';
        if (a[i] > 0.78) {
          dAcc += 'M' + n(x) + ' ' + n(yt) + ' L' + n(x + bw) + ' ' + n(yt) + ' ';
        }
      }
      return '<path d="' + dLow.trim() + '" fill="' + c.dim + '" opacity="0.14"/>' +
        '<path d="' + dMid.trim() + '" fill="' + c.ink + '" opacity="0.42"/>' +
        '<path d="' + dTop.trim() + '" fill="' + c.ink + '" opacity="0.92"/>' +
        (dAcc ? '<path d="' + dAcc.trim() + '" stroke="' + c.acc + '" stroke-width="2"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 3;
      var pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var s = '';
      var drops = [0, 3.5, 8, 13];
      var ops = [0.95, 0.46, 0.22, 0.09];
      for (var k = drops.length - 1; k >= 0; k--) {
        var d = '';
        for (var j = 0; j < m; j++) {
          var yy = Math.min(h - 1, pts[j][1] + drops[k]);
          d += (j === 0 ? 'M' : ' L') + n(pts[j][0]) + ' ' + n(yy);
        }
        var da = k >= 2 ? ' stroke-dasharray="' + n(9 - k * 2) + ' ' + n(k * 3) + '"' : '';
        s += '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="' + n(k === 0 ? 1.8 : 1.2) + '"' + da + ' opacity="' + ops[k] + '"/>';
      }
      var last = pts[m - 1];
      s += '<circle cx="' + n(last[0]) + '" cy="' + n(last[1]) + '" r="4.5" fill="' + c.acc + '" opacity="0.28"/>' +
        '<circle cx="' + n(last[0]) + '" cy="' + n(last[1]) + '" r="2.1" fill="' + c.acc + '"/>';
      return s;
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<line x1="' + n(s * 0.16) + '" y1="' + n(s * 0.24) + '" x2="' + n(s * 0.84) + '" y2="' + n(s * 0.24) + '" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.65"/>' +
          '<line x1="' + n(s * 0.22) + '" y1="' + n(s * 0.5) + '" x2="' + n(s * 0.78) + '" y2="' + n(s * 0.5) + '" stroke="' + c.dim + '" stroke-width="1" stroke-dasharray="3 3" opacity="0.35"/>' +
          '<line x1="' + n(s * 0.3) + '" y1="' + n(s * 0.74) + '" x2="' + n(s * 0.7) + '" y2="' + n(s * 0.74) + '" stroke="' + c.dim + '" stroke-width="0.9" stroke-dasharray="2 4" opacity="0.18"/>';
      }
      return '<rect x="' + n(s * 0.12) + '" y="' + n(s * 0.14) + '" width="' + n(s * 0.76) + '" height="' + n(s * 0.18) + '" fill="' + c.ink + '" opacity="0.95"/>' +
        '<rect x="' + n(s * 0.15) + '" y="' + n(s * 0.34) + '" width="' + n(s * 0.70) + '" height="' + n(s * 0.16) + '" fill="' + c.ink + '" opacity="0.52"/>' +
        '<rect x="' + n(s * 0.20) + '" y="' + n(s * 0.53) + '" width="' + n(s * 0.60) + '" height="' + n(s * 0.13) + '" fill="' + c.ink + '" opacity="0.24"/>' +
        '<line x1="' + n(s * 0.26) + '" y1="' + n(s * 0.76) + '" x2="' + n(s * 0.74) + '" y2="' + n(s * 0.76) + '" stroke="' + c.ink + '" stroke-width="1" stroke-dasharray="3 3" opacity="0.12"/>' +
        '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.32) + '" r="' + n(s * 0.14) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<line x1="' + n(s * 0.16) + '" y1="' + n(s * 0.28) + '" x2="' + n(s * 0.84) + '" y2="' + n(s * 0.28) + '" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.4"/>' +
          '<line x1="' + n(s * 0.26) + '" y1="' + n(s * 0.58) + '" x2="' + n(s * 0.74) + '" y2="' + n(s * 0.58) + '" stroke="' + c.dim + '" stroke-width="0.9" stroke-dasharray="2 3" opacity="0.22"/>';
      }
      if (on && !today) {
        return '<rect x="' + n(s * 0.12) + '" y="' + n(s * 0.14) + '" width="' + n(s * 0.76) + '" height="' + n(s * 0.24) + '" fill="' + c.ink + '" opacity="0.92"/>' +
          '<rect x="' + n(s * 0.14) + '" y="' + n(s * 0.40) + '" width="' + n(s * 0.72) + '" height="' + n(s * 0.20) + '" fill="' + c.ink + '" opacity="0.46"/>' +
          '<rect x="' + n(s * 0.20) + '" y="' + n(s * 0.64) + '" width="' + n(s * 0.60) + '" height="' + n(s * 0.16) + '" fill="' + c.ink + '" opacity="0.18"/>';
      }
      if (!on && today) {
        return '<line x1="' + n(s * 0.14) + '" y1="' + n(s * 0.2) + '" x2="' + n(s * 0.86) + '" y2="' + n(s * 0.2) + '" stroke="' + c.ink + '" stroke-width="1.6"/>' +
          '<polygon points="' + n(s * 0.5) + ',' + n(s * 0.36) + ' ' + n(s * 0.82) + ',' + n(s * 0.84) + ' ' + n(s * 0.18) + ',' + n(s * 0.84) + '" fill="' + c.acc + '" opacity="0.32"/>' +
          '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.38) + '" r="' + n(s * 0.12) + '" fill="' + c.acc + '"/>';
      }
      return '<rect x="' + n(s * 0.10) + '" y="' + n(s * 0.12) + '" width="' + n(s * 0.80) + '" height="' + n(s * 0.24) + '" fill="' + c.ink + '"/>' +
        '<rect x="' + n(s * 0.12) + '" y="' + n(s * 0.38) + '" width="' + n(s * 0.76) + '" height="' + n(s * 0.20) + '" fill="' + c.ink + '" opacity="0.52"/>' +
        '<rect x="' + n(s * 0.18) + '" y="' + n(s * 0.62) + '" width="' + n(s * 0.64) + '" height="' + n(s * 0.18) + '" fill="' + c.ink + '" opacity="0.22"/>' +
        '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.48) + '" r="' + n(s * 0.22) + '" fill="' + c.acc + '" opacity="0.4"/>' +
        '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.48) + '" r="' + n(s * 0.12) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var sOut = '<path d="' + arcAtD(cx, cy, R, Math.PI, Math.PI * 2) + '" fill="none" stroke="' + c.ink + '" stroke-width="2" opacity="0.95"/>' +
        '<path d="' + arcAtD(cx, cy, R * 0.78, Math.PI * 1.05, Math.PI * 1.95) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5" opacity="0.6"/>' +
        '<path d="' + arcAtD(cx, cy, R * 0.56, Math.PI * 1.1, Math.PI * 1.9) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.38"/>';
      for (var i = 0; i < 4; i++) {
        var y = cy + R * (0.1 + i * 0.22);
        var halfW = Math.sqrt(Math.max(0.01, R * R - (y - cy) * (y - cy)));
        sOut += '<line x1="' + n(cx - halfW) + '" y1="' + n(y) + '" x2="' + n(cx + halfW) + '" y2="' + n(y) + '" stroke="' + c.dim + '" stroke-width="1.1" stroke-dasharray="' + n(6 - i) + ' ' + n(2 + i * 2) + '" opacity="' + n(0.45 - i * 0.1) + '"/>';
      }
      sOut += '<circle cx="' + n(cx) + '" cy="' + n(cy + R * 0.08) + '" r="' + n(R * 0.24) + '" fill="' + c.acc + '" opacity="0.28"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy + R * 0.08) + '" r="' + n(R * 0.11) + '" fill="' + c.acc + '"/>';
      return sOut;
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      return '<line x1="2" y1="2" x2="' + n(w - 2) + '" y2="2" stroke="' + c.ink + '" stroke-width="1.3" opacity="0.88"/>' +
        '<line x1="8" y1="5" x2="' + n(Math.max(10, w - 8)) + '" y2="5" stroke="' + c.dim + '" stroke-width="1" stroke-dasharray="10 5" opacity="0.38"/>' +
        '<line x1="16" y1="8" x2="' + n(Math.max(18, w - 16)) + '" y2="8" stroke="' + c.dim + '" stroke-width="0.8" stroke-dasharray="5 8" opacity="0.18"/>' +
        '<circle cx="' + n(mid) + '" cy="2" r="2" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 21: Trăng quỷ tướng — nét mực khắc quanh trăng, lưỡi kiếm cong, dấu triện vuông đỏ
  // =========================================================================
  KIT['21'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cy = h * 0.5;
      var guardX = Math.min(10, w * 0.08);
      var tipX = w - 2;
      var bw = Math.max(2, Math.min(h * 0.34, 8));
      var fullBlade = 'M' + n(guardX) + ' ' + n(cy - bw * 0.65) +
        ' Q' + n(w * 0.52) + ' ' + n(cy - bw * 1.15) + ' ' + n(tipX) + ' ' + n(cy - bw * 0.15) +
        ' L' + n(tipX - bw * 1.3) + ' ' + n(cy + bw * 0.75) +
        ' Q' + n(w * 0.52) + ' ' + n(cy + bw * 0.35) + ' ' + n(guardX) + ' ' + n(cy + bw * 0.55) + ' Z';
      var s = '<path d="' + fullBlade + '" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.48"/>' +
        '<rect x="1" y="' + n(cy - bw * 0.35) + '" width="' + n(Math.max(2, guardX - 2)) + '" height="' + n(bw * 0.7) + '" fill="' + c.dim + '" opacity="0.55"/>' +
        '<line x1="' + n(guardX) + '" y1="' + n(Math.max(1, cy - bw * 1.15)) + '" x2="' + n(guardX) + '" y2="' + n(Math.min(h - 1, cy + bw * 1.15)) + '" stroke="' + c.ink + '" stroke-width="2"/>';
      if (p > 0.005) {
        var pxTip = guardX + (tipX - guardX) * p;
        var midX = guardX + (pxTip - guardX) * 0.55;
        var actBlade = 'M' + n(guardX) + ' ' + n(cy - bw * 0.65) +
          ' Q' + n(midX) + ' ' + n(cy - bw * 1.12) + ' ' + n(pxTip) + ' ' + n(cy - bw * 0.15) +
          ' L' + n(Math.max(guardX, pxTip - Math.min(bw * 1.2, (pxTip - guardX) * 0.4))) + ' ' + n(cy + bw * 0.7) +
          ' Q' + n(midX) + ' ' + n(cy + bw * 0.35) + ' ' + n(guardX) + ' ' + n(cy + bw * 0.55) + ' Z';
        var sealSz = Math.min(h - 2, 10);
        var sx = cl(pxTip - sealSz * 0.5, guardX + 2, w - sealSz - 1);
        var sy = cy - sealSz * 0.5;
        s += '<path d="' + actBlade + '" fill="' + c.ink + '" opacity="0.94"/>' +
          '<rect x="' + n(sx) + '" y="' + n(sy) + '" width="' + n(sealSz) + '" height="' + n(sealSz) + '" fill="' + c.acc + '"/>' +
          '<line x1="' + n(sx + sealSz * 0.25) + '" y1="' + n(sy + sealSz * 0.5) + '" x2="' + n(sx + sealSz * 0.75) + '" y2="' + n(sy + sealSz * 0.5) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rMid = r * 0.82, rIn = r * 0.70, rOut = r * 0.94;
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var ticks = '';
      for (var i = 0; i < 24; i++) {
        var ai = a0 + i * Math.PI * 2 / 24;
        var len = i % 3 === 0 ? r * 0.10 : r * 0.05;
        ticks += 'M' + n(px(rOut - len, ai)) + ' ' + n(py(rOut - len, ai)) +
          ' L' + n(px(rOut, ai)) + ' ' + n(py(rOut, ai)) + ' ';
      }
      var s = '<circle cx="0" cy="0" r="' + n(rMid) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.32"/>' +
        '<path d="' + ticks.trim() + '" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.45"/>';
      if (p > 0.005) {
        s += '<path d="' + wedgeD(r * 0.75, r * 0.87, a0, a1) + '" fill="' + c.ink + '" opacity="0.9"/>' +
          '<path d="' + arcD(r * 0.71, a0, a1) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.55"/>';
        var seal = Math.min(r * 0.16, 12);
        var hx = px(r * 0.82, a1), hy = py(r * 0.82, a1);
        s += '<rect x="' + n(hx - seal * 0.5) + '" y="' + n(hy - seal * 0.5) + '" width="' + n(seal) + '" height="' + n(seal) + '" fill="' + c.acc + '"/>' +
          '<path d="M' + n(hx - seal * 0.25) + ' ' + n(hy) + ' H' + n(hx + seal * 0.25) + ' M' + n(hx) + ' ' + n(hy - seal * 0.25) + ' V' + n(hy + seal * 0.25) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(2, step * 0.65);
      var dInk = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(3, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        dInk += 'M' + n(x) + ' ' + n(h) +
          ' Q' + n(x + bw * 0.1) + ' ' + n(h - bh * 0.55) + ' ' + n(x + bw * 0.85) + ' ' + n(yt) +
          ' Q' + n(x + bw * 0.95) + ' ' + n(h - bh * 0.45) + ' ' + n(x + bw) + ' ' + n(h) + ' Z ';
        if (a[i] > 0.72) {
          var sq = Math.min(bw * 0.85, 5);
          dAcc += 'M' + n(x + (bw - sq) * 0.5) + ' ' + n(Math.min(h - sq, yt + bh * 0.25)) + ' h' + n(sq) + ' v' + n(sq) + ' h' + n(-sq) + ' Z ';
        }
      }
      return '<line x1="0" y1="' + n(h - 0.8) + '" x2="' + n(w) + '" y2="' + n(h - 0.8) + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.4"/>' +
        '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.9"/>' +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 4, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var top = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      var bot = '';
      for (var j = 1; j < m; j++) {
        var t = j / (m - 1);
        var th = 0.8 + Math.sin(t * Math.PI) * 2.4;
        top += ' L' + n(pts[j][0]) + ' ' + n(Math.max(1, pts[j][1] - th * 0.5));
      }
      for (var j2 = m - 1; j2 >= 0; j2--) {
        var t2 = m === 1 ? 0.5 : j2 / (m - 1);
        var th2 = 0.8 + Math.sin(t2 * Math.PI) * 2.4;
        bot += ' L' + n(pts[j2][0]) + ' ' + n(Math.min(h - 1, pts[j2][1] + th2 * 0.5));
      }
      var last = pts[m - 1];
      var seal = 7;
      var sx = cl(last[0] - seal * 0.5, 1, w - seal - 1);
      var sy = cl(last[1] - seal * 0.5, 1, h - seal - 1);
      return '<path d="M' + n(w * 0.15) + ' ' + n(h - 2) + ' Q' + n(w * 0.5) + ' ' + n(h * 0.18) + ' ' + n(w * 0.85) + ' ' + n(h - 2) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" stroke-dasharray="3 4" opacity="0.35"/>' +
        '<path d="' + top + bot + ' Z" fill="' + c.ink + '" opacity="0.92"/>' +
        '<rect x="' + n(sx) + '" y="' + n(sy) + '" width="' + seal + '" height="' + seal + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var pad = s * 0.14, sz = s - pad * 2;
      if (!on) {
        return '<rect x="' + n(pad) + '" y="' + n(pad) + '" width="' + n(sz) + '" height="' + n(sz) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.62"/>' +
          '<path d="M' + n(s * 0.28) + ' ' + n(s * 0.72) + ' Q' + n(s * 0.5) + ' ' + n(s * 0.55) + ' ' + n(s * 0.72) + ' ' + n(s * 0.28) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.35"/>';
      }
      return '<rect x="' + n(pad) + '" y="' + n(pad) + '" width="' + n(sz) + '" height="' + n(sz) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + n(s * 0.3) + ' ' + n(s * 0.32) + ' H' + n(s * 0.7) + ' M' + n(s * 0.5) + ' ' + n(s * 0.26) + ' V' + n(s * 0.74) + ' M' + n(s * 0.32) + ' ' + n(s * 0.68) + ' H' + n(s * 0.68) + '" stroke="' + c.ink + '" stroke-width="' + n(Math.max(1.2, s * 0.08)) + '"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5;
      if (!on && !today) {
        return '<rect x="' + n(s * 0.18) + '" y="' + n(s * 0.18) + '" width="' + n(s * 0.64) + '" height="' + n(s * 0.64) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.36"/>';
      }
      if (on && !today) {
        return '<rect x="' + n(s * 0.16) + '" y="' + n(s * 0.16) + '" width="' + n(s * 0.68) + '" height="' + n(s * 0.68) + '" fill="' + c.acc + '" opacity="0.92"/>' +
          '<path d="M' + n(s * 0.32) + ' ' + n(s * 0.5) + ' H' + n(s * 0.68) + ' M' + n(s * 0.5) + ' ' + n(s * 0.3) + ' V' + n(s * 0.7) + '" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.42) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
          '<path d="M' + n(s * 0.26) + ' ' + n(s * 0.72) + ' Q' + n(s * 0.48) + ' ' + n(s * 0.48) + ' ' + n(s * 0.74) + ' ' + n(s * 0.24) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.44) + '" fill="' + c.ink + '" fill-opacity="0.18" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<rect x="' + n(s * 0.26) + '" y="' + n(s * 0.26) + '" width="' + n(s * 0.48) + '" height="' + n(s * 0.48) + '" fill="' + c.acc + '"/>' +
        '<line x1="' + n(s * 0.36) + '" y1="' + n(cy) + '" x2="' + n(s * 0.64) + '" y2="' + n(cy) + '" stroke="' + c.ink + '" stroke-width="1.2"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.43;
      var blade = 'M' + n(cx - R * 0.85) + ' ' + n(cy + R * 0.42) +
        ' Q' + n(cx + R * 0.05) + ' ' + n(cy + R * 0.12) + ' ' + n(cx + R * 0.88) + ' ' + n(cy - R * 0.5) +
        ' L' + n(cx + R * 0.72) + ' ' + n(cy - R * 0.2) +
        ' Q' + n(cx + R * 0.02) + ' ' + n(cy + R * 0.36) + ' ' + n(cx - R * 0.78) + ' ' + n(cy + R * 0.56) + ' Z';
      var seal = R * 0.4;
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="' + c.ink + '" fill-opacity="0.14" stroke="' + c.ink + '" stroke-width="1.6"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.84) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.6"/>' +
        '<path d="' + blade + '" fill="' + c.ink + '"/>' +
        '<rect x="' + n(cx - R * 0.44) + '" y="' + n(cy - R * 0.5) + '" width="' + n(seal) + '" height="' + n(seal) + '" fill="' + c.acc + '"/>' +
        '<path d="M' + n(cx - R * 0.34) + ' ' + n(cy - R * 0.3) + ' H' + n(cx - R * 0.14) + ' M' + n(cx - R * 0.24) + ' ' + n(cy - R * 0.42) + ' V' + n(cy - R * 0.18) + '" stroke="' + c.ink + '" stroke-width="1"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var blade = 'M2 6 Q' + n(mid) + ' 1 ' + n(w - 2) + ' 4 L' + n(w - 10) + ' 7 Q' + n(mid) + ' 4 2 7 Z';
      return '<path d="' + blade + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<rect x="' + n(mid - 3.5) + '" y="1.5" width="7" height="7" fill="' + c.acc + '"/>' +
        '<line x1="' + n(mid - 1.5) + '" y1="5" x2="' + n(mid + 1.5) + '" y2="5" stroke="' + c.ink + '" stroke-width="0.9"/>';
    }
  };

  // =========================================================================
  // 22: Mặt trời tím — mặt trời synthwave cắt vạch ngang, lưới phối cảnh
  // =========================================================================
  KIT['22'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pw = w * p;
      var grid = 'M0 ' + n(h - 0.8) + ' H' + n(w) + ' M0 0.8 H' + n(w) + ' ';
      var cols = 10;
      for (var i = 0; i <= cols; i++) {
        var xb = w * i / cols;
        var xt = w * 0.5 + (xb - w * 0.5) * 0.86;
        grid += 'M' + n(xt) + ' 1 L' + n(xb) + ' ' + n(h - 1) + ' ';
      }
      var s = '<path d="' + grid.trim() + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.34"/>';
      if (p > 0.005) {
        var bands = Math.max(3, Math.min(6, Math.floor(h / 3.2)));
        var dInk = '', dAcc = '';
        for (var b = 0; b < bands; b++) {
          var t = b / bands;
          var y0 = 1 + t * (h - 2);
          var bh = ((h - 2) / bands) * (0.86 - t * 0.42);
          var rect = 'M1 ' + n(y0) + ' H' + n(Math.max(2, pw)) + ' V' + n(y0 + bh) + ' H1 Z ';
          if (b >= bands - 2) dAcc += rect;
          else dInk += rect;
        }
        if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
        if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rIn = r * 0.67, rOut = r * 0.95;
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var rays = '';
      for (var i = 0; i < 16; i++) {
        var ai = a0 + i * Math.PI * 2 / 16;
        rays += 'M' + n(px(rIn, ai)) + ' ' + n(py(rIn, ai)) + ' L' + n(px(rOut, ai)) + ' ' + n(py(rOut, ai)) + ' ';
      }
      var s = '<circle cx="0" cy="0" r="' + n(rOut) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.32"/>' +
        '<circle cx="0" cy="0" r="' + n(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.32"/>' +
        '<path d="' + rays.trim() + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.28"/>';
      if (p > 0.005) {
        var bands = 5;
        for (var b = 0; b < bands; b++) {
          var t = b / bands;
          var rb0 = rIn + (rOut - rIn) * (b / bands);
          var rb1 = rb0 + (rOut - rIn) / bands * (0.84 - t * 0.34);
          var col = b === 0 ? c.acc : c.ink;
          s += '<path d="' + wedgeD(rb0, rb1, a0, a1) + '" fill="' + col + '" opacity="' + n(0.95 - t * 0.12) + '"/>';
        }
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(2, step * 0.72);
      var grid = 'M0 ' + n(h - 0.8) + ' H' + n(w) + ' M0 ' + n(h * 0.72) + ' H' + n(w) + ' ';
      for (var g = 0; g <= 8; g++) {
        var gx = w * g / 8;
        grid += 'M' + n(w * 0.5 + (gx - w * 0.5) * 0.6) + ' ' + n(h * 0.72) + ' L' + n(gx) + ' ' + n(h) + ' ';
      }
      var dInk = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(3, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        var slices = Math.max(2, Math.min(5, Math.floor(bh / 4.5)));
        for (var k = 0; k < slices; k++) {
          var tk = k / slices;
          var sy = yt + tk * bh;
          var sh = (bh / slices) * (0.85 - tk * 0.36);
          var seg = 'M' + n(x) + ' ' + n(sy) + ' h' + n(bw) + ' v' + n(sh) + ' h' + n(-bw) + ' Z ';
          if (k === slices - 1) dAcc += seg;
          else dInk += seg;
        }
      }
      return '<path d="' + grid.trim() + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.3"/>' +
        '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.9"/>' +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 3, hy = h * 0.74;
      var grid = 'M0 ' + n(hy) + ' H' + n(w) + ' M0 ' + n(hy + (h - hy) * 0.45) + ' H' + n(w) + ' M0 ' + n(h - 0.8) + ' H' + n(w) + ' ';
      for (var g = 0; g <= 8; g++) {
        var xb = w * g / 8;
        var xt = w * 0.5 + (xb - w * 0.5) * 0.48;
        grid += 'M' + n(xt) + ' ' + n(hy) + ' L' + n(xb) + ' ' + n(h) + ' ';
      }
      var d = '', peakIdx = 0;
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
        if (a[i] > a[peakIdx]) peakIdx = i;
      }
      var px0 = m === 1 ? w * 0.5 : pad + (w - pad * 2) * peakIdx / (m - 1);
      var py0 = pad + (1 - a[peakIdx]) * (h - pad * 2);
      return '<path d="' + grid.trim() + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.34"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="2" stroke-linejoin="miter"/>' +
        '<circle cx="' + n(px0) + '" cy="' + n(py0) + '" r="3.5" fill="' + c.acc + '"/>' +
        '<line x1="' + n(px0 - 4) + '" y1="' + n(py0 + 1) + '" x2="' + n(px0 + 4) + '" y2="' + n(py0 + 1) + '" stroke="' + c.dim + '" stroke-width="0.9"/>';
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.48, R = s * 0.38;
      if (!on) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.55"/>' +
          '<path d="M' + n(s * 0.1) + ' ' + n(s * 0.84) + ' H' + n(s * 0.9) + ' M' + n(s * 0.35) + ' ' + n(s * 0.84) + ' L' + n(s * 0.2) + ' ' + n(s * 0.96) + ' M' + n(s * 0.65) + ' ' + n(s * 0.84) + ' L' + n(s * 0.8) + ' ' + n(s * 0.96) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.45"/>';
      }
      var slices = '';
      var ys = [-0.85, -0.35, 0.1, 0.52], hs = [0.42, 0.32, 0.24, 0.16];
      for (var i = 0; i < 4; i++) {
        var y = cy + R * ys[i], bh = R * hs[i];
        var dy = (y + bh * 0.5) - cy;
        var hw = Math.sqrt(Math.max(0.01, R * R - dy * dy));
        slices += 'M' + n(cx - hw) + ' ' + n(y) + ' H' + n(cx + hw) + ' V' + n(y + bh) + ' H' + n(cx - hw) + ' Z ';
      }
      return '<path d="' + slices.trim() + '" fill="' + c.ink + '"/>' +
        '<line x1="' + n(s * 0.08) + '" y1="' + n(s * 0.88) + '" x2="' + n(s * 0.92) + '" y2="' + n(s * 0.88) + '" stroke="' + c.acc + '" stroke-width="1.5"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.46, R = s * 0.34;
      var persp = 'M' + n(s * 0.1) + ' ' + n(s * 0.78) + ' H' + n(s * 0.9) +
        ' M' + n(s * 0.3) + ' ' + n(s * 0.78) + ' L' + n(s * 0.12) + ' ' + n(s * 0.94) +
        ' M' + n(s * 0.5) + ' ' + n(s * 0.78) + ' V' + n(s * 0.94) +
        ' M' + n(s * 0.7) + ' ' + n(s * 0.78) + ' L' + n(s * 0.88) + ' ' + n(s * 0.94);
      var sun = '';
      var ys = [-0.8, -0.25, 0.25], hs = [0.42, 0.32, 0.22];
      for (var i = 0; i < 3; i++) {
        var y = cy + R * ys[i], bh = R * hs[i];
        var dy = (y + bh * 0.5) - cy;
        var hw = Math.sqrt(Math.max(0.01, R * R - dy * dy));
        sun += 'M' + n(cx - hw) + ' ' + n(y) + ' H' + n(cx + hw) + ' V' + n(y + bh) + ' H' + n(cx - hw) + ' Z ';
      }
      if (!on && !today) {
        return '<path d="' + persp + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>';
      }
      if (on && !today) {
        return '<path d="' + sun.trim() + '" fill="' + c.ink + '" opacity="0.9"/>' +
          '<line x1="' + n(s * 0.14) + '" y1="' + n(s * 0.84) + '" x2="' + n(s * 0.86) + '" y2="' + n(s * 0.84) + '" stroke="' + c.dim + '" stroke-width="1"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<path d="' + persp + '" stroke="' + c.acc + '" stroke-width="1.3"/>';
      }
      return '<rect x="' + n(s * 0.06) + '" y="' + n(s * 0.06) + '" width="' + n(s * 0.88) + '" height="' + n(s * 0.88) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.5"/>' +
        '<path d="' + sun.trim() + '" fill="' + c.ink + '"/>' +
        '<path d="' + persp + '" stroke="' + c.acc + '" stroke-width="1.1"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var sun = '';
      var bands = 6;
      for (var i = 0; i < bands; i++) {
        var t = i / bands;
        var y = (cy - R * 0.88) + t * (R * 1.12);
        var bh = (R * 1.12 / bands) * (0.88 - t * 0.48);
        var dy = (y + bh * 0.5) - cy;
        var hw = Math.sqrt(Math.max(0.01, (R * 0.88) * (R * 0.88) - dy * dy));
        sun += 'M' + n(cx - hw) + ' ' + n(y) + ' H' + n(cx + hw) + ' V' + n(y + bh) + ' H' + n(cx - hw) + ' Z ';
      }
      var hy = cy + R * 0.28;
      var grid = 'M' + n(cx - R * 0.9) + ' ' + n(hy) + ' H' + n(cx + R * 0.9) +
        ' M' + n(cx - R * 0.72) + ' ' + n(cy + R * 0.58) + ' H' + n(cx + R * 0.72) + ' ';
      for (var g = -3; g <= 3; g++) {
        grid += 'M' + n(cx + g * R * 0.14) + ' ' + n(hy) + ' L' + n(cx + g * R * 0.28) + ' ' + n(cy + R * 0.84) + ' ';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.55"/>' +
        '<path d="' + sun.trim() + '" fill="' + c.ink + '" opacity="0.92"/>' +
        '<path d="' + grid.trim() + '" stroke="' + c.acc + '" stroke-width="1.1"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var grid = 'M1 5 H' + n(w - 1) + ' ';
      for (var i = -5; i <= 5; i++) {
        var xt = mid + i * (w * 0.06);
        var xb = mid + i * (w * 0.09);
        if (xb > 1 && xb < w - 1) grid += 'M' + n(xt) + ' 5 L' + n(xb) + ' 9.5 ';
      }
      return '<path d="' + grid.trim() + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.48"/>' +
        '<path d="M' + n(mid - 7) + ' 4.5 A7 4.2 0 0 1 ' + n(mid + 7) + ' 4.5 Z" fill="' + c.ink + '"/>' +
        '<line x1="' + n(mid - 6) + '" y1="3.4" x2="' + n(mid + 6) + '" y2="3.4" stroke="' + c.acc + '" stroke-width="0.8"/>';
    }
  };

  // =========================================================================
  // 23: Mây hạ — cụm mây kem và ngọn cỏ cong
  // =========================================================================
  KIT['23'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pw = w * p;
      var puffs = Math.max(6, Math.min(18, Math.floor(w / Math.max(14, h * 0.9))));
      var step = (w - 4) / puffs;
      var yb = h - 1.2;
      var rP = Math.min(step * 0.54, h * 0.44);
      var dimD = 'M2 ' + n(yb);
      for (var i = 0; i < puffs; i++) {
        var px0 = 2 + (i + 0.5) * step;
        var ri = rP * (0.78 + 0.25 * det(i, 23));
        dimD += ' Q' + n(px0) + ' ' + n(Math.max(1, yb - ri * 1.9)) + ' ' + n(2 + (i + 1) * step) + ' ' + n(yb);
      }
      var s = '<path d="' + dimD + ' Z" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.dim + '" stroke-width="1" opacity="0.42"/>';
      if (p > 0.005) {
        var litN = Math.max(1, Math.round(p * puffs));
        var xEnd = Math.max(6, pw);
        var lStep = (xEnd - 2) / litN;
        var actD = 'M2 ' + n(yb);
        var sunRim = '';
        for (var j = 0; j < litN; j++) {
          var sx = 2 + j * lStep, ex = 2 + (j + 1) * lStep, mx = (sx + ex) * 0.5;
          var rj = Math.min(h - 2, rP * (0.82 + 0.26 * det(j, 23)) * 1.9);
          var ty = Math.max(1.2, yb - rj);
          actD += ' Q' + n(mx) + ' ' + n(ty) + ' ' + n(ex) + ' ' + n(yb);
          if (j % 2 === 0) sunRim += 'M' + n(sx + lStep * 0.22) + ' ' + n(ty + rj * 0.42) + ' Q' + n(mx) + ' ' + n(ty + 0.6) + ' ' + n(ex - lStep * 0.22) + ' ' + n(ty + rj * 0.42) + ' ';
        }
        var grass = '';
        var gn = Math.min(10, litN + 2);
        for (var g = 0; g < gn; g++) {
          var gx = 4 + (xEnd - 6) * g / Math.max(1, gn - 1);
          var gh = Math.min(h * 0.55, 6 + det(g, 7) * 4);
          grass += 'M' + n(gx) + ' ' + n(yb) + ' Q' + n(gx + 1) + ' ' + n(yb - gh * 0.6) + ' ' + n(gx + 4) + ' ' + n(yb - gh) + ' ';
        }
        s += '<path d="' + actD + ' Z" fill="' + c.ink + '" opacity="0.92"/>' +
          (sunRim ? '<path d="' + sunRim.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3" stroke-linecap="round"/>' : '') +
          '<path d="' + grass.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var puffs = 16;
      var rBase = r * 0.74, rTop = r * 0.94;
      var step = Math.PI * 2 / puffs;
      var lit = Math.round(p * puffs);
      var dDim = '', dInk = '', dGrass = '';
      for (var i = 0; i < puffs; i++) {
        var ia0 = a0 + i * step, ia1 = ia0 + step, iam = (ia0 + ia1) * 0.5;
        var rt = rBase + (rTop - rBase) * (0.72 + 0.28 * det(i, 23));
        var puff = 'M' + n(px(rBase, ia0)) + ' ' + n(py(rBase, ia0)) +
          ' Q' + n(px(rt * 1.06, iam)) + ' ' + n(py(rt * 1.06, iam)) + ' ' + n(px(rBase, ia1)) + ' ' + n(py(rBase, ia1)) +
          ' A' + n(rBase) + ' ' + n(rBase) + ' 0 0 0 ' + n(px(rBase, ia0)) + ' ' + n(py(rBase, ia0)) + ' Z ';
        if (p > 0 && i < lit) {
          dInk += puff;
          var ga = ia0 + step * 0.35;
          var gx0 = px(r * 0.66, ga), gy0 = py(r * 0.66, ga);
          var gx1 = px(r * 0.78, ga + 0.16), gy1 = py(r * 0.78, ga + 0.16);
          dGrass += 'M' + n(gx0) + ' ' + n(gy0) + ' Q' + n(px(r * 0.73, ga + 0.04)) + ' ' + n(py(r * 0.73, ga + 0.04)) + ' ' + n(gx1) + ' ' + n(gy1) + ' ';
        } else {
          dDim += puff;
        }
      }
      var s = '';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" fill-opacity="0.14" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.38"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      if (dGrass) s += '<path d="' + dGrass.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3" stroke-linecap="round"/>';
      if (p > 0.005) s += '<path d="' + arcD(r * 0.94, a0, a1) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2" opacity="0.7"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m;
      var dGrass = '', dCloud = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var bx = (i + 0.5) * step;
        var bh = Math.max(4, a[i] * (h - 4));
        var bend = (det(i, 23) - 0.25) * Math.min(step * 1.4, 10);
        var tx = cl(bx + bend, 1, w - 1);
        var ty = h - bh;
        dGrass += 'M' + n(bx) + ' ' + n(h) + ' Q' + n(bx + bend * 0.2) + ' ' + n(h - bh * 0.62) + ' ' + n(tx) + ' ' + n(ty) + ' ';
        if (a[i] > 0.65 && (m <= 18 || i % 3 === 0)) {
          var cr = Math.min(step * 0.65, 5.5);
          dCloud += cloud3D(cl(tx, cr + 1, w - cr - 1), Math.max(cr + 1, ty), cr * 2, cr * 1.2) + ' ';
        } else if (a[i] > 0.45) {
          dAcc += 'M' + n(tx) + ' ' + n(ty) + ' L' + n(cl(tx + 1.5, 1, w - 1)) + ' ' + n(Math.max(1, ty - 1.5)) + ' ';
        }
      }
      return '<path d="' + dGrass.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="' + n(Math.max(1.3, Math.min(2.6, step * 0.34))) + '" stroke-linecap="round" opacity="0.85"/>' +
        (dCloud ? '<path d="' + dCloud.trim() + '" fill="' + c.ink + '" opacity="0.95"/>' : '') +
        (dAcc ? '<path d="' + dAcc.trim() + '" stroke="' + c.acc + '" stroke-width="1.8" stroke-linecap="round"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 4, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        var mx = (p0[0] + p1[0]) * 0.5;
        var my = Math.max(2, Math.min(p0[1], p1[1]) - 3.5);
        d += ' Q' + n(mx) + ' ' + n(my) + ' ' + n(p1[0]) + ' ' + n(p1[1]);
      }
      var grass = '';
      var gn = Math.min(14, Math.max(6, Math.floor(w / 18)));
      for (var g = 0; g < gn; g++) {
        var gx = pad + (w - pad * 2) * g / (gn - 1);
        var gh = 4 + det(g, 9) * 5;
        grass += 'M' + n(gx) + ' ' + n(h - 0.8) + ' Q' + n(gx + 1) + ' ' + n(h - gh * 0.6) + ' ' + n(gx + 3.5) + ' ' + n(h - gh) + ' ';
      }
      var last = pts[m - 1];
      return '<path d="' + grass.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" stroke-linecap="round" opacity="0.55"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="' + cloud3D(cl(last[0], 6, w - 6), cl(last[1], 4, h - 4), 10, 6) + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var cld = cloud3D(s * 0.5, s * 0.46, s * 0.78, s * 0.56);
      if (!on) {
        return '<path d="' + cld + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.6"/>';
      }
      var gr = 'M' + n(s * 0.28) + ' ' + n(s * 0.88) + ' Q' + n(s * 0.30) + ' ' + n(s * 0.72) + ' ' + n(s * 0.38) + ' ' + n(s * 0.66) +
        ' M' + n(s * 0.56) + ' ' + n(s * 0.88) + ' Q' + n(s * 0.60) + ' ' + n(s * 0.70) + ' ' + n(s * 0.70) + ' ' + n(s * 0.64);
      return '<path d="' + cld + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<path d="' + gr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3" stroke-linecap="round"/>';
    },
    cell: function (on, today, s, c) {
      var cld = cloud3D(s * 0.5, s * 0.46, s * 0.76, s * 0.54);
      var gr = 'M' + n(s * 0.32) + ' ' + n(s * 0.86) + ' Q' + n(s * 0.34) + ' ' + n(s * 0.64) + ' ' + n(s * 0.46) + ' ' + n(s * 0.54) +
        ' M' + n(s * 0.56) + ' ' + n(s * 0.86) + ' Q' + n(s * 0.60) + ' ' + n(s * 0.62) + ' ' + n(s * 0.74) + ' ' + n(s * 0.56);
      if (!on && !today) {
        return '<path d="M' + n(s * 0.46) + ' ' + n(s * 0.82) + ' Q' + n(s * 0.48) + ' ' + n(s * 0.52) + ' ' + n(s * 0.62) + ' ' + n(s * 0.38) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" stroke-linecap="round" opacity="0.45"/>';
      }
      if (on && !today) {
        return '<path d="' + cld + '" fill="' + c.ink + '" opacity="0.92"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.5) + '" r="' + n(s * 0.42) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>' +
          '<path d="' + gr + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4" stroke-linecap="round"/>';
      }
      return '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.5) + '" r="' + n(s * 0.44) + '" fill="' + c.acc + '" fill-opacity="0.28" stroke="' + c.acc + '" stroke-width="1.3"/>' +
        '<path d="' + cld + '" fill="' + c.ink + '"/>' +
        '<path d="' + gr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3" stroke-linecap="round"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var gr = '';
      for (var i = -2; i <= 2; i++) {
        var bx = cx + i * R * 0.24, by = cy + R * 0.78;
        var gh = R * (0.38 + (2 - Math.abs(i)) * 0.08);
        gr += 'M' + n(bx) + ' ' + n(by) + ' Q' + n(bx + R * 0.04) + ' ' + n(by - gh * 0.6) + ' ' + n(bx + R * 0.16) + ' ' + n(by - gh) + ' ';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<path d="' + cloud3D(cx, cy - R * 0.12, R * 1.45, R * 0.92) + '" fill="' + c.ink + '" opacity="0.95"/>' +
        '<path d="' + gr.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="1.5" stroke-linecap="round"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var gr = 'M' + n(mid - 16) + ' 8 Q' + n(mid - 15) + ' 4 ' + n(mid - 12) + ' 2.5' +
        ' M' + n(mid + 12) + ' 8 Q' + n(mid + 13) + ' 4 ' + n(mid + 16) + ' 2.5';
      return '<line x1="2" y1="7.5" x2="' + n(w - 2) + '" y2="7.5" stroke="' + c.dim + '" stroke-width="1" opacity="0.48"/>' +
        '<path d="' + cloud3D(mid, 5, 16, 8) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.7"/>' +
        '<path d="' + gr + '" fill="none" stroke="' + c.acc + '" stroke-width="1.1" stroke-linecap="round"/>';
    }
  };

  // =========================================================================
  // 24: Tường nắng — sơn tường bạc màu qua khuôn, khối ban công xếp tầng
  // =========================================================================
  KIT['24'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var bays = Math.max(5, Math.min(14, Math.floor(w / Math.max(18, h * 1.4))));
      var gap = 2.5;
      var bw = (w - 2 - gap * (bays - 1)) / bays;
      var lit = Math.round(p * bays);
      var dInk = '', dShad = '', dDim = '';
      var pad = 1, ih = Math.max(3, h - 2);
      for (var i = 0; i < bays; i++) {
        var x = 1 + i * (bw + gap);
        var stepH = ih * (i % 2 === 0 ? 0.55 : 0.42);
        var ledge = 'M' + n(x) + ' ' + n(pad) + ' H' + n(x + bw) + ' V' + n(pad + stepH) + ' H' + n(x + bw * 0.35) + ' V' + n(h - pad) + ' H' + n(x) + ' Z ';
        var shadow = 'M' + n(x + bw * 0.35) + ' ' + n(pad + stepH) + ' H' + n(x + bw) + ' L' + n(x + bw) + ' ' + n(h - pad) + ' L' + n(x + bw * 0.35) + ' ' + n(h - pad) + ' Z ';
        if (p > 0 && i < lit) {
          dInk += ledge;
          dShad += shadow;
        } else {
          dDim += ledge;
        }
      }
      var s = '';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" stroke-dasharray="6 2" opacity="0.4"/>';
      if (dShad) s += '<path d="' + dShad.trim() + '" fill="' + c.acc + '" opacity="0.52"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var bays = 16;
      var step = Math.PI * 2 / bays;
      var gap = step * 0.16;
      var lit = Math.round(p * bays);
      var dInk = '', dShad = '', dDim = '';
      for (var i = 0; i < bays; i++) {
        var a0 = -Math.PI / 2 + i * step;
        var a1 = a0 + step - gap;
        var rM = r * (i % 2 === 0 ? 0.80 : 0.84);
        var wOut = wedgeD(rM, r * 0.95, a0, a1);
        var wIn = wedgeD(r * 0.68, rM, a0, a0 + (a1 - a0) * 0.55);
        var wSh = wedgeD(r * 0.68, rM, a0 + (a1 - a0) * 0.55, a1);
        if (p > 0 && i < lit) {
          dInk += wOut + ' ' + wIn + ' ';
          dShad += wSh + ' ';
        } else {
          dDim += wOut + ' ';
        }
      }
      var s = '';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.34"/>';
      if (dShad) s += '<path d="' + dShad.trim() + '" fill="' + c.acc + '" opacity="0.48"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(2.5, step * 0.78);
      var dInk = '', dShad = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(4, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        var tiers = Math.max(2, Math.min(4, Math.floor(bh / 7)));
        var th = bh / tiers;
        for (var t = 0; t < tiers; t++) {
          var ty = yt + t * th;
          var slabH = th * 0.55;
          dInk += 'M' + n(x) + ' ' + n(ty) + ' h' + n(bw) + ' v' + n(slabH) + ' h' + n(-bw) + ' Z ';
          dShad += 'M' + n(x + bw * 0.16) + ' ' + n(ty + slabH) + ' h' + n(bw * 0.84) + ' v' + n(th - slabH) + ' Z ';
        }
      }
      return '<path d="' + dShad.trim() + '" fill="' + c.acc + '" opacity="0.48"/>' +
        '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 3, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var dTop = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      var dShad = '';
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        dTop += ' H' + n(p1[0]) + ' V' + n(p1[1]);
        var shY = Math.min(h - 1, p0[1] + 5);
        dShad += 'M' + n(p0[0]) + ' ' + n(p0[1]) + ' H' + n(p1[0]) + ' L' + n(p1[0]) + ' ' + n(shY) + ' L' + n(Math.min(p1[0], p0[0] + 4)) + ' ' + n(shY) + ' Z ';
      }
      return '<path d="' + dShad.trim() + '" fill="' + c.acc + '" opacity="0.34"/>' +
        '<path d="' + dTop + '" fill="none" stroke="' + c.ink + '" stroke-width="2" stroke-dasharray="14 2"/>';
    },
    mark: function (on, s, c) {
      var pad = s * 0.12, sz = s - pad * 2;
      if (!on) {
        return '<path d="M' + n(pad) + ' ' + n(pad + sz * 0.35) + ' V' + n(pad) + ' H' + n(pad + sz * 0.65) +
          ' M' + n(pad + sz) + ' ' + n(pad + sz * 0.65) + ' V' + n(pad + sz) + ' H' + n(pad + sz * 0.35) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.6"/>';
      }
      return '<rect x="' + n(pad) + '" y="' + n(pad) + '" width="' + n(sz) + '" height="' + n(sz * 0.34) + '" fill="' + c.ink + '"/>' +
        '<polygon points="' + n(pad) + ',' + n(pad + sz * 0.34) + ' ' + n(pad + sz) + ',' + n(pad + sz * 0.34) + ' ' + n(pad + sz) + ',' + n(pad + sz * 0.56) + ' ' + n(pad + sz * 0.24) + ',' + n(pad + sz * 0.56) + '" fill="' + c.acc + '" opacity="0.58"/>' +
        '<rect x="' + n(pad) + '" y="' + n(pad + sz * 0.58) + '" width="' + n(sz * 0.78) + '" height="' + n(sz * 0.36) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var pad = s * 0.1, sz = s - pad * 2;
      var stencil = 'M' + n(pad) + ' ' + n(pad + sz * 0.4) + ' V' + n(pad) + ' H' + n(pad + sz * 0.6) +
        ' M' + n(pad + sz) + ' ' + n(pad + sz * 0.6) + ' V' + n(pad + sz) + ' H' + n(pad + sz * 0.4);
      if (!on && !today) {
        return '<path d="' + stencil + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.4"/>';
      }
      if (on && !today) {
        return '<rect x="' + n(pad) + '" y="' + n(pad) + '" width="' + n(sz) + '" height="' + n(sz * 0.44) + '" fill="' + c.ink + '" opacity="0.9"/>' +
          '<polygon points="' + n(pad) + ',' + n(pad + sz * 0.44) + ' ' + n(pad + sz) + ',' + n(pad + sz * 0.44) + ' ' + n(pad + sz) + ',' + n(pad + sz) + ' ' + n(pad + sz * 0.35) + ',' + n(pad + sz) + '" fill="' + c.acc + '" opacity="0.5"/>';
      }
      if (!on && today) {
        return '<path d="' + stencil + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
          '<rect x="' + n(s * 0.28) + '" y="' + n(s * 0.28) + '" width="' + n(s * 0.44) + '" height="' + n(s * 0.44) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" stroke-dasharray="5 2"/>';
      }
      return '<rect x="' + n(pad) + '" y="' + n(pad) + '" width="' + n(sz) + '" height="' + n(sz) + '" fill="' + c.acc + '" opacity="0.38"/>' +
        '<rect x="' + n(pad) + '" y="' + n(pad) + '" width="' + n(sz) + '" height="' + n(sz * 0.34) + '" fill="' + c.ink + '"/>' +
        '<rect x="' + n(pad) + '" y="' + n(pad + sz * 0.56) + '" width="' + n(sz * 0.72) + '" height="' + n(sz * 0.36) + '" fill="' + c.ink + '"/>' +
        '<path d="' + stencil + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var blocks = '';
      for (var i = 0; i < 4; i++) {
        var y = cy - R * 0.58 + i * R * 0.32;
        var wB = R * (1.2 - i * 0.14);
        blocks += 'M' + n(cx - R * 0.62) + ' ' + n(y) + ' h' + n(wB) + ' v' + n(R * 0.16) + ' h' + n(-wB) + ' Z ';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" stroke-dasharray="16 4" opacity="0.65"/>' +
        '<polygon points="' + n(cx - R * 0.5) + ',' + n(cy - R * 0.42) + ' ' + n(cx + R * 0.65) + ',' + n(cy + R * 0.58) + ' ' + n(cx - R * 0.5) + ',' + n(cy + R * 0.58) + '" fill="' + c.acc + '" opacity="0.32"/>' +
        '<path d="' + blocks.trim() + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var b = '';
      for (var i = -1; i <= 1; i++) {
        var x = mid + i * 16 - 5;
        b += 'M' + n(x) + ' 2 h10 v3 h-10 Z ';
      }
      return '<line x1="2" y1="5" x2="' + n(w - 2) + '" y2="5" stroke="' + c.dim + '" stroke-width="1" stroke-dasharray="14 3" opacity="0.5"/>' +
        '<path d="' + b.trim() + '" fill="' + c.ink + '"/>' +
        '<polygon points="' + n(mid - 21) + ',5 ' + n(mid + 21) + ',5 ' + n(mid + 24) + ',8.5 ' + n(mid - 18) + ',8.5" fill="' + c.acc + '" opacity="0.35"/>';
    }
  };

  // =========================================================================
  // 25: Đèn trên hồ — đèn lồng giấy: cái sáng, cái tắt, có gân ngang
  // =========================================================================
  KIT['25'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cnt = Math.max(5, Math.min(16, Math.floor(w / Math.max(16, h * 1.15))));
      var step = (w - 4) / cnt;
      var rw = Math.min(step * 0.36, h * 0.36);
      var rh = Math.min(h * 0.42, rw * 1.25);
      var cy = h * 0.52;
      var lit = Math.round(p * cnt);
      var cord = 'M2 ' + n(Math.max(1, cy - rh - 1));
      var dLit = '', dUnlit = '', dRib = '', dCore = '';
      for (var i = 0; i < cnt; i++) {
        var lx = 2 + (i + 0.5) * step;
        var sag = Math.sin((i + 0.5) / cnt * Math.PI) * Math.min(2, h * 0.08);
        var ly = cl(cy + sag, rh + 1.5, h - rh - 1);
        cord += ' L' + n(lx) + ' ' + n(ly - rh);
        var lD = lanternD(lx, ly, rw, rh);
        dRib += lanternRibsD(lx, ly, rw, rh) + ' ';
        if (p > 0 && i < lit) {
          dLit += lD + ' ';
          dCore += 'M' + n(lx - rw * 0.4) + ' ' + n(ly) + ' A' + n(rw * 0.4) + ' ' + n(rh * 0.45) + ' 0 1 0 ' + n(lx + rw * 0.4) + ' ' + n(ly) + ' A' + n(rw * 0.4) + ' ' + n(rh * 0.45) + ' 0 1 0 ' + n(lx - rw * 0.4) + ' ' + n(ly) + ' Z ';
        } else {
          dUnlit += lD + ' ';
        }
      }
      cord += ' L' + n(w - 2) + ' ' + n(Math.max(1, cy - rh - 1));
      var s = '<path d="' + cord + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>';
      if (dUnlit) s += '<path d="' + dUnlit.trim() + '" fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.42"/>';
      if (dLit) s += '<path d="' + dLit.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      if (dCore) s += '<path d="' + dCore.trim() + '" fill="' + c.acc + '" opacity="0.72"/>';
      if (dRib) s += '<path d="' + dRib.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="0.65" opacity="0.55"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var cnt = 12;
      var rMid = r * 0.81;
      var rw = Math.min(r * 0.09, 10), rh = Math.min(r * 0.11, 12);
      var lit = Math.round(p * cnt);
      var dLit = '', dUnlit = '', dRib = '', dCore = '';
      for (var i = 0; i < cnt; i++) {
        var a = -Math.PI / 2 + i * Math.PI * 2 / cnt;
        var lx = px(rMid, a), ly = py(rMid, a);
        var lD = lanternD(lx, ly, rw, rh);
        dRib += lanternRibsD(lx, ly, rw, rh) + ' ';
        if (p > 0 && i < lit) {
          dLit += lD + ' ';
          dCore += 'M' + n(lx - rw * 0.36) + ' ' + n(ly) + ' A' + n(rw * 0.36) + ' ' + n(rh * 0.42) + ' 0 1 0 ' + n(lx + rw * 0.36) + ' ' + n(ly) + ' A' + n(rw * 0.36) + ' ' + n(rh * 0.42) + ' 0 1 0 ' + n(lx - rw * 0.36) + ' ' + n(ly) + ' Z ';
        } else {
          dUnlit += lD + ' ';
        }
      }
      var s = '<circle cx="0" cy="0" r="' + n(rMid) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.35"/>';
      if (dUnlit) s += '<path d="' + dUnlit.trim() + '" fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.42"/>';
      if (dLit) s += '<path d="' + dLit.trim() + '" fill="' + c.ink + '" opacity="0.92"/>';
      if (dCore) s += '<path d="' + dCore.trim() + '" fill="' + c.acc + '" opacity="0.72"/>';
      if (dRib) s += '<path d="' + dRib.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="0.6" opacity="0.52"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m;
      var rw = Math.min(step * 0.38, 6.5), rh = Math.min(h * 0.16, rw * 1.25);
      var dLit = '', dDim = '', dRib = '', dRef = '';
      for (var i = 0; i < m; i++) {
        var cx = (i + 0.5) * step;
        var ly = cl(h - a[i] * (h - rh * 2 - 2) - rh - 1, rh + 1, h - rh - 1);
        var lD = lanternD(cx, ly, rw, rh);
        if (a[i] > 0.35) {
          dLit += lD + ' ';
          dRib += lanternRibsD(cx, ly, rw, rh) + ' ';
        } else {
          dDim += lD + ' ';
        }
        dRef += 'M' + n(cx) + ' ' + n(ly + rh) + ' L' + n(cx) + ' ' + n(h) + ' ';
      }
      return '<path d="' + dRef.trim() + '" stroke="' + c.acc + '" stroke-width="1" stroke-dasharray="2 3" opacity="0.36"/>' +
        (dDim ? '<path d="' + dDim.trim() + '" fill="' + c.dim + '" fill-opacity="0.18" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' : '') +
        (dLit ? '<path d="' + dLit.trim() + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.7"/>' : '') +
        (dRib ? '<path d="' + dRib.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="0.6" opacity="0.65"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 6, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        d += ' Q' + n((p0[0] + p1[0]) * 0.5) + ' ' + n(Math.min(h - 2, (p0[1] + p1[1]) * 0.5 + 3)) + ' ' + n(p1[0]) + ' ' + n(p1[1]);
      }
      var idxs = sampleIdx(m, 7);
      var dL = '', dR = '';
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        dL += lanternD(pt0[0], pt0[1], 3.8, 4.8) + ' ';
        dR += lanternRibsD(pt0[0], pt0[1], 3.8, 4.8) + ' ';
      }
      return '<line x1="2" y1="' + n(h - 1.5) + '" x2="' + n(w - 2) + '" y2="' + n(h - 1.5) + '" stroke="' + c.acc + '" stroke-width="0.9" stroke-dasharray="8 6" opacity="0.32"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.7"/>' +
        '<path d="' + dL.trim() + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.7"/>' +
        '<path d="' + dR.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="0.6" opacity="0.7"/>';
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, rw = s * 0.3, rh = s * 0.38;
      var lD = lanternD(cx, cy, rw, rh);
      var rD = lanternRibsD(cx, cy, rw, rh);
      if (!on) {
        return '<path d="' + lD + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.6"/>' +
          '<path d="' + rD + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.44) + '" fill="' + c.acc + '" opacity="0.22"/>' +
        '<path d="' + lD + '" fill="' + c.ink + '"/>' +
        '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rw * 0.45) + '" ry="' + n(rh * 0.5) + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<path d="' + rD + '" fill="none" stroke="' + c.acc + '" stroke-width="0.85"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.48, rw = s * 0.28, rh = s * 0.34;
      var lD = lanternD(cx, cy, rw, rh), rD = lanternRibsD(cx, cy, rw, rh);
      if (!on && !today) {
        return '<path d="' + lD + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>' +
          '<path d="' + rD + '" fill="none" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.32"/>';
      }
      if (on && !today) {
        return '<path d="' + lD + '" fill="' + c.ink + '" opacity="0.92"/>' +
          '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rw * 0.4) + '" ry="' + n(rh * 0.46) + '" fill="' + c.acc + '" opacity="0.68"/>' +
          '<path d="' + rD + '" fill="none" stroke="' + c.acc + '" stroke-width="0.7"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.43) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>' +
          '<path d="' + lD + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>' +
          '<path d="' + rD + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.45) + '" fill="' + c.acc + '" opacity="0.28"/>' +
        '<path d="' + lD + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rw * 0.45) + '" ry="' + n(rh * 0.5) + '" fill="' + c.acc + '" opacity="0.8"/>' +
        '<path d="' + rD + '" fill="none" stroke="' + c.acc + '" stroke-width="0.75"/>' +
        '<line x1="' + n(s * 0.28) + '" y1="' + n(s * 0.9) + '" x2="' + n(s * 0.72) + '" y2="' + n(s * 0.9) + '" stroke="' + c.acc + '" stroke-width="1.1"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.45, rw = s * 0.34, rh = s * 0.36;
      var lD = lanternD(cx, cy, rw, rh), rD = lanternRibsD(cx, cy, rw, rh);
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.42) + '" fill="' + c.acc + '" opacity="0.16"/>' +
        '<path d="' + lD + '" fill="' + c.ink + '" opacity="0.92"/>' +
        '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rw * 0.46) + '" ry="' + n(rh * 0.52) + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<path d="' + rD + '" fill="none" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<rect x="' + n(cx - rw * 0.56) + '" y="' + n(cy - rh) + '" width="' + n(rw * 1.12) + '" height="' + n(rh * 0.16) + '" fill="' + c.dim + '"/>' +
        '<rect x="' + n(cx - rw * 0.56) + '" y="' + n(cy + rh * 0.84) + '" width="' + n(rw * 1.12) + '" height="' + n(rh * 0.16) + '" fill="' + c.dim + '"/>' +
        '<line x1="' + n(cx - rw * 0.75) + '" y1="' + n(s * 0.88) + '" x2="' + n(cx + rw * 0.75) + '" y2="' + n(s * 0.88) + '" stroke="' + c.acc + '" stroke-width="1.2" opacity="0.65"/>' +
        '<line x1="' + n(cx - rw * 0.45) + '" y1="' + n(s * 0.94) + '" x2="' + n(cx + rw * 0.45) + '" y2="' + n(s * 0.94) + '" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.45"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var dL = lanternD(mid, 5, 4, 4.2);
      var dSide = lanternD(mid - 20, 5.2, 2.6, 3) + ' ' + lanternD(mid + 20, 5.2, 2.6, 3);
      return '<path d="M2 2 Q' + n(mid) + ' 4.2 ' + n(w - 2) + ' 2" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.52"/>' +
        '<path d="' + dSide + '" fill="' + c.dim + '" fill-opacity="0.35" stroke="' + c.dim + '" stroke-width="0.7"/>' +
        '<path d="' + dL + '" fill="' + c.ink + '"/>' +
        '<path d="' + lanternRibsD(mid, 5, 4, 4.2) + '" fill="none" stroke="' + c.acc + '" stroke-width="0.7"/>';
    }
  };

  // =========================================================================
  // 26: Tháp nguội — số sơn công nghiệp trên bê tông cong, vạch chia mức nước
  // =========================================================================
  KIT['26'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pw = w * p;
      var ticks = '', numT = 20;
      for (var i = 0; i <= numT; i++) {
        var tx = 2 + (w - 4) * i / numT;
        var maj = i % 5 === 0;
        var th = maj ? h * 0.52 : h * 0.28;
        ticks += 'M' + n(tx) + ' ' + n(h - 1) + ' V' + n(h - 1 - th) + ' ';
      }
      var s = '<path d="M2 ' + n(h - 1) + ' H' + n(w - 2) + ' ' + ticks.trim() + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.48"/>';
      if (p > 0.005) {
        var barH = Math.max(2.5, h * 0.42);
        var px1 = Math.max(4, pw);
        var actTicks = '';
        for (var j = 0; j <= numT; j++) {
          var tx2 = 2 + (w - 4) * j / numT;
          if (tx2 > px1) break;
          if (j % 2 === 0) actTicks += 'M' + n(tx2) + ' ' + n(h - 1) + ' V' + n(h - 1 - (j % 5 === 0 ? h * 0.52 : h * 0.3)) + ' ';
        }
        s += '<rect x="2" y="1.5" width="' + n(px1 - 2) + '" height="' + n(barH) + '" fill="' + c.ink + '" opacity="0.86"/>' +
          '<path d="' + actTicks.trim() + '" stroke="' + c.ink + '" stroke-width="1.2"/>' +
          '<polygon points="' + n(px1) + ',' + n(barH + 1.5) + ' ' + n(Math.max(2, px1 - 3.5)) + ',' + n(Math.min(h - 1, barH + 6)) + ' ' + n(Math.min(w - 1, px1 + 3.5)) + ',' + n(Math.min(h - 1, barH + 6)) + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var rIn = r * 0.68, rOut = r * 0.95;
      var ticks = '';
      for (var i = 0; i < 36; i++) {
        var ai = a0 + i * Math.PI * 2 / 36;
        var len = i % 9 === 0 ? r * 0.14 : (i % 3 === 0 ? r * 0.09 : r * 0.05);
        ticks += 'M' + n(px(rIn, ai)) + ' ' + n(py(rIn, ai)) + ' L' + n(px(rIn + len, ai)) + ' ' + n(py(rIn + len, ai)) + ' ';
      }
      var s = '<circle cx="0" cy="0" r="' + n(r * 0.88) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.3"/>' +
        '<path d="' + ticks.trim() + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.46"/>';
      if (p > 0.005) {
        s += '<path d="' + wedgeD(r * 0.83, r * 0.94, a0, a1) + '" fill="' + c.ink + '" opacity="0.85"/>' +
          '<path d="' + arcD(r * 0.80, a0, a1) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>';
        var p1x = px(r * 0.67, a1), p1y = py(r * 0.67, a1);
        var p2x = px(r * 0.82, a1 - 0.07), p2y = py(r * 0.82, a1 - 0.07);
        var p3x = px(r * 0.82, a1 + 0.07), p3y = py(r * 0.82, a1 + 0.07);
        s += '<polygon points="' + n(p1x) + ',' + n(p1y) + ' ' + n(p2x) + ',' + n(p2y) + ' ' + n(p3x) + ',' + n(p3y) + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(2.5, step * 0.72);
      var dInk = '', dTick = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(4, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        var pinch = bw * 0.16;
        dInk += 'M' + n(x) + ' ' + n(h) +
          ' Q' + n(x + pinch) + ' ' + n(h - bh * 0.55) + ' ' + n(x + pinch * 0.5) + ' ' + n(yt) +
          ' H' + n(x + bw - pinch * 0.5) +
          ' Q' + n(x + bw - pinch) + ' ' + n(h - bh * 0.55) + ' ' + n(x + bw) + ' ' + n(h) + ' Z ';
        dTick += 'M' + n(x + bw * 0.2) + ' ' + n(yt + bh * 0.35) + ' H' + n(x + bw * 0.8) + ' ';
      }
      return '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.84"/>' +
        '<path d="' + dTick.trim() + '" stroke="' + c.acc + '" stroke-width="1.2" opacity="0.8"/>';
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 6, d = '', pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = 3 + (1 - a[i]) * (h - 6);
        pts.push([x, y]);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
      }
      var scale = 'M1 3 V' + n(h - 3) + ' M' + n(w - 1) + ' 3 V' + n(h - 3) + ' ';
      for (var t = 0; t <= 4; t++) {
        var ty = 3 + (h - 6) * t / 4;
        scale += 'M1 ' + n(ty) + ' H5 M' + n(w - 5) + ' ' + n(ty) + ' H' + n(w - 1) + ' ';
      }
      var last = pts[m - 1];
      return '<path d="' + scale.trim() + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.5"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<polygon points="' + n(last[0] - 4) + ',' + n(last[1]) + ' ' + n(last[0] + 1) + ',' + n(last[1] - 3) + ' ' + n(last[0] + 1) + ',' + n(last[1] + 3) + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var p = s * 0.14;
      var br = 'M' + n(p + s * 0.16) + ' ' + n(p) + ' H' + n(p) + ' V' + n(s - p) + ' H' + n(p + s * 0.16) +
        ' M' + n(s - p - s * 0.16) + ' ' + n(p) + ' H' + n(s - p) + ' V' + n(s - p) + ' H' + n(s - p - s * 0.16);
      if (!on) {
        return '<path d="' + br + '" fill="none" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.6"/>' +
          '<path d="M' + n(s * 0.34) + ' ' + n(s * 0.35) + ' H' + n(s * 0.66) + ' M' + n(s * 0.34) + ' ' + n(s * 0.65) + ' H' + n(s * 0.66) + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>';
      }
      return '<path d="' + br + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<rect x="' + n(s * 0.24) + '" y="' + n(s * 0.24) + '" width="' + n(s * 0.52) + '" height="' + n(s * 0.52) + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<line x1="' + n(s * 0.24) + '" y1="' + n(s * 0.5) + '" x2="' + n(s * 0.76) + '" y2="' + n(s * 0.5) + '" stroke="' + c.acc + '" stroke-width="1.6"/>';
    },
    cell: function (on, today, s, c) {
      var p = s * 0.12;
      var br = 'M' + n(p + s * 0.2) + ' ' + n(p) + ' H' + n(p) + ' V' + n(s - p) + ' H' + n(p + s * 0.2) +
        ' M' + n(s - p - s * 0.2) + ' ' + n(p) + ' H' + n(s - p) + ' V' + n(s - p) + ' H' + n(s - p - s * 0.2);
      if (!on && !today) {
        return '<path d="' + br + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.38"/>' +
          '<line x1="' + n(s * 0.35) + '" y1="' + n(s * 0.5) + '" x2="' + n(s * 0.65) + '" y2="' + n(s * 0.5) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.35"/>';
      }
      if (on && !today) {
        return '<rect x="' + n(s * 0.16) + '" y="' + n(s * 0.18) + '" width="' + n(s * 0.68) + '" height="' + n(s * 0.64) + '" fill="' + c.ink + '" opacity="0.86"/>' +
          '<path d="M' + n(s * 0.16) + ' ' + n(s * 0.42) + ' H' + n(s * 0.42) + ' M' + n(s * 0.16) + ' ' + n(s * 0.62) + ' H' + n(s * 0.54) + '" stroke="' + c.acc + '" stroke-width="1.1"/>';
      }
      if (!on && today) {
        return '<path d="' + br + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
          '<path d="M' + n(s * 0.32) + ' ' + n(s * 0.34) + ' H' + n(s * 0.68) + ' M' + n(s * 0.32) + ' ' + n(s * 0.5) + ' H' + n(s * 0.68) + ' M' + n(s * 0.32) + ' ' + n(s * 0.66) + ' H' + n(s * 0.68) + '" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      return '<path d="' + br + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>' +
        '<rect x="' + n(s * 0.22) + '" y="' + n(s * 0.22) + '" width="' + n(s * 0.56) + '" height="' + n(s * 0.56) + '" fill="' + c.ink + '"/>' +
        '<line x1="' + n(s * 0.16) + '" y1="' + n(s * 0.5) + '" x2="' + n(s * 0.84) + '" y2="' + n(s * 0.5) + '" stroke="' + c.acc + '" stroke-width="1.6"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var tower = 'M' + n(cx - R * 0.44) + ' ' + n(cy + R * 0.66) +
        ' Q' + n(cx - R * 0.22) + ' ' + n(cy - R * 0.05) + ' ' + n(cx - R * 0.32) + ' ' + n(cy - R * 0.56) +
        ' H' + n(cx + R * 0.32) +
        ' Q' + n(cx + R * 0.22) + ' ' + n(cy - R * 0.05) + ' ' + n(cx + R * 0.44) + ' ' + n(cy + R * 0.66) + ' Z';
      var ticks = '';
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI * 2 / 12;
        ticks += 'M' + n(cx + px(R * 0.84, a)) + ' ' + n(cy + py(R * 0.84, a)) + ' L' + n(cx + px(R, a)) + ' ' + n(cy + py(R, a)) + ' ';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.52"/>' +
        '<path d="' + ticks.trim() + '" stroke="' + c.dim + '" stroke-width="1" opacity="0.55"/>' +
        '<path d="' + tower + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<path d="M' + n(cx - R * 0.26) + ' ' + n(cy - R * 0.12) + ' H' + n(cx + R * 0.26) + ' M' + n(cx - R * 0.3) + ' ' + n(cy + R * 0.16) + ' H' + n(cx + R * 0.3) + '" stroke="' + c.acc + '" stroke-width="1.5"/>';
    },
    sep: function (w, c) {
      var ticks = '', cnt = 16;
      for (var i = 0; i <= cnt; i++) {
        var x = 2 + (w - 4) * i / cnt;
        ticks += 'M' + n(x) + ' 3 V' + (i % 4 === 0 ? '8.5' : '6') + ' ';
      }
      var mid = w * 0.5;
      return '<line x1="2" y1="3" x2="' + n(w - 2) + '" y2="3" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.55"/>' +
        '<path d="' + ticks.trim() + '" stroke="' + c.ink + '" stroke-width="1" opacity="0.72"/>' +
        '<polygon points="' + n(mid) + ',2 ' + n(mid - 3.5) + ',8.5 ' + n(mid + 3.5) + ',8.5" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 27: Cột trời — mạch cổ ngữ phát sáng: nét gãy khúc, nút tròn
  // =========================================================================
  KIT['27'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cy = h * 0.5, jh = Math.min(h * 0.32, 6);
      var nodes = Math.max(4, Math.min(10, Math.floor(w / 32)));
      var dAll = 'M4 ' + n(cy);
      var pts = [[4, cy]];
      for (var i = 1; i <= nodes; i++) {
        var xPrev = 4 + (w - 8) * (i - 1) / nodes;
        var xCur = 4 + (w - 8) * i / nodes;
        var yCur = cy + (i % 2 === 1 ? -jh : jh) * (i === nodes ? 0 : 1);
        var xMid = xPrev + (xCur - xPrev) * 0.45;
        dAll += ' L' + n(xMid) + ' ' + n(pts[pts.length - 1][1]) + ' L' + n(xMid + Math.min(jh, (xCur - xPrev) * 0.25)) + ' ' + n(yCur) + ' L' + n(xCur) + ' ' + n(yCur);
        pts.push([xCur, yCur]);
      }
      var s = '<path d="' + dAll + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.34"/>';
      if (p > 0.005) {
        var xp = 4 + (w - 8) * p;
        var dAct = 'M4 ' + n(cy), litPts = [[4, cy]];
        for (var j = 1; j < pts.length; j++) {
          var p0 = pts[j - 1], p1 = pts[j];
          if (p0[0] >= xp) break;
          var xm = p0[0] + (p1[0] - p0[0]) * 0.45;
          var xm2 = xm + Math.min(jh, (p1[0] - p0[0]) * 0.25);
          if (xp <= xm) {
            dAct += ' L' + n(xp) + ' ' + n(p0[1]);
            litPts.push([xp, p0[1]]);
            break;
          }
          dAct += ' L' + n(xm) + ' ' + n(p0[1]);
          if (xp <= xm2) {
            var ty = p0[1] + (p1[1] - p0[1]) * ((xp - xm) / Math.max(0.01, xm2 - xm));
            dAct += ' L' + n(xp) + ' ' + n(ty);
            litPts.push([xp, ty]);
            break;
          }
          dAct += ' L' + n(xm2) + ' ' + n(p1[1]);
          if (xp < p1[0]) {
            dAct += ' L' + n(xp) + ' ' + n(p1[1]);
            litPts.push([xp, p1[1]]);
            break;
          }
          dAct += ' L' + n(p1[0]) + ' ' + n(p1[1]);
          litPts.push(p1);
        }
        var nr = Math.min(2.6, h * 0.24);
        var nd = '';
        for (var k = 0; k < litPts.length; k++) {
          nd += '<circle cx="' + n(litPts[k][0]) + '" cy="' + n(litPts[k][1]) + '" r="' + n(nr) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.1"/>';
        }
        var endPt = litPts[litPts.length - 1];
        s += '<path d="' + dAct + '" fill="none" stroke="' + c.acc + '" stroke-width="4" opacity="0.26"/>' +
          '<path d="' + dAct + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<path d="' + dAct + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9"/>' +
          nd +
          '<circle cx="' + n(endPt[0]) + '" cy="' + n(endPt[1]) + '" r="' + n(Math.min(h * 0.42, nr * 1.65)) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.1"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var segs = 12, a0 = -Math.PI / 2;
      var step = Math.PI * 2 / segs;
      var rA = r * 0.75, rB = r * 0.89;
      var dAll = '', dAct = '', nodes = '';
      var lit = Math.ceil(p * segs);
      for (var i = 0; i < segs; i++) {
        var ia0 = a0 + i * step, ia1 = ia0 + step;
        var rr0 = i % 2 === 0 ? rA : rB;
        var rr1 = (i + 1) % 2 === 0 ? rA : rB;
        var midA = ia0 + step * 0.55;
        var seg = 'M' + n(px(rr0, ia0)) + ' ' + n(py(rr0, ia0)) +
          ' L' + n(px(rr0, midA)) + ' ' + n(py(rr0, midA)) +
          ' L' + n(px(rr1, ia1)) + ' ' + n(py(rr1, ia1)) + ' ';
        dAll += seg;
        if (p > 0 && i < lit) {
          dAct += seg;
          nodes += '<circle cx="' + n(px(rr0, ia0)) + '" cy="' + n(py(rr0, ia0)) + '" r="' + n(Math.min(r * 0.045, 3.8)) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.1"/>';
        }
      }
      var s = '<path d="' + dAll.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.3"/>';
      if (dAct) {
        var aEnd = a0 + p * Math.PI * 2;
        s += '<path d="' + dAct.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="4.2" opacity="0.24"/>' +
          '<path d="' + dAct.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<path d="' + dAct.trim() + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9"/>' +
          nodes +
          '<circle cx="' + n(px(r * 0.82, aEnd)) + '" cy="' + n(py(r * 0.82, aEnd)) + '" r="' + n(Math.min(r * 0.075, 6)) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.3"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m;
      var dTrace = '', dNode = '';
      var nr = Math.min(step * 0.3, 2.8);
      for (var i = 0; i < m; i++) {
        var cx = (i + 0.5) * step;
        var bh = Math.max(4, a[i] * (h - nr - 2));
        var yt = h - bh;
        var jog = (i % 2 === 0 ? 1 : -1) * Math.min(step * 0.25, 3.5);
        var x1 = cl(cx + jog, nr + 1, w - nr - 1);
        var ym = h - bh * 0.5;
        dTrace += 'M' + n(cx) + ' ' + n(h) + ' V' + n(ym + 2) + ' L' + n(x1) + ' ' + n(ym - 2) + ' V' + n(yt) + ' ';
        dNode += 'M' + n(x1 - nr) + ' ' + n(yt) + ' A' + n(nr) + ' ' + n(nr) + ' 0 1 0 ' + n(x1 + nr) + ' ' + n(yt) + ' A' + n(nr) + ' ' + n(nr) + ' 0 1 0 ' + n(x1 - nr) + ' ' + n(yt) + ' Z ';
      }
      return '<path d="' + dTrace.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.22"/>' +
        '<path d="' + dTrace.trim() + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<path d="' + dNode.trim() + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="0.9"/>';
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 5, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        var dx = p1[0] - p0[0], dy = p1[1] - p0[1];
        var jog = Math.min(Math.abs(dx) * 0.45, Math.abs(dy));
        d += ' L' + n(p0[0] + dx * 0.35) + ' ' + n(p0[1]) + ' L' + n(p0[0] + dx * 0.35 + jog * 0.5) + ' ' + n(p1[1]) + ' L' + n(p1[0]) + ' ' + n(p1[1]);
      }
      var idxs = sampleIdx(m, 8), nd = '';
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        nd += '<circle cx="' + n(pt0[0]) + '" cy="' + n(pt0[1]) + '" r="2.2" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1"/>';
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="4" opacity="0.22"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="0.8"/>' + nd;
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.5, d = s * 0.36;
      var rune = 'M' + n(cx) + ' ' + n(cy - d) + ' L' + n(cx + d) + ' ' + n(cy) + ' L' + n(cx) + ' ' + n(cy + d) + ' L' + n(cx - d) + ' ' + n(cy) + ' Z';
      if (!on) {
        return '<path d="' + rune + '" fill="none" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.58"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.1) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.5"/>';
      }
      return '<path d="' + rune + '" fill="' + c.acc + '" fill-opacity="0.22" stroke="' + c.acc + '" stroke-width="1.4"/>' +
        '<path d="M' + n(cx) + ' ' + n(cy - d) + ' V' + n(cy - s * 0.14) + ' M' + n(cx) + ' ' + n(cy + s * 0.14) + ' V' + n(cy + d) + ' M' + n(cx - d) + ' ' + n(cy) + ' H' + n(cx - s * 0.14) + ' M' + n(cx + s * 0.14) + ' ' + n(cy) + ' H' + n(cx + d) + '" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.14) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.2"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5;
      var tr = 'M' + n(s * 0.16) + ' ' + n(s * 0.78) + ' L' + n(s * 0.36) + ' ' + n(s * 0.5) + ' H' + n(s * 0.64) + ' L' + n(s * 0.84) + ' ' + n(s * 0.22);
      if (!on && !today) {
        return '<path d="' + tr + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.35"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.08) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>';
      }
      if (on && !today) {
        return '<path d="' + tr + '" fill="none" stroke="' + c.acc + '" stroke-width="2.4" opacity="0.26"/>' +
          '<path d="' + tr + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.17) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      if (!on && today) {
        return '<path d="' + octChamfD(s * 0.08, s * 0.08, s * 0.84, s * 0.84, s * 0.2) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.14) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      return '<path d="' + octChamfD(s * 0.08, s * 0.08, s * 0.84, s * 0.84, s * 0.2) + '" fill="' + c.acc + '" fill-opacity="0.26" stroke="' + c.acc + '" stroke-width="1.5"/>' +
        '<path d="' + tr + '" fill="none" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.18) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.2"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var spire = 'M' + n(cx) + ' ' + n(cy - R * 0.86) + ' V' + n(cy + R * 0.86) +
        ' M' + n(cx - R * 0.55) + ' ' + n(cy - R * 0.32) + ' L' + n(cx - R * 0.24) + ' ' + n(cy - R * 0.02) + ' V' + n(cy + R * 0.55) +
        ' M' + n(cx + R * 0.55) + ' ' + n(cy - R * 0.32) + ' L' + n(cx + R * 0.24) + ' ' + n(cy - R * 0.02) + ' V' + n(cy + R * 0.55);
      return '<path d="' + octChamfD(cx - R, cy - R, R * 2, R * 2, R * 0.46) + '" fill="' + c.acc + '" fill-opacity="0.1" stroke="' + c.acc + '" stroke-width="1.4"/>' +
        '<path d="' + spire + '" fill="none" stroke="' + c.acc + '" stroke-width="3.2" opacity="0.24"/>' +
        '<path d="' + spire + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy - R * 0.52) + '" r="' + n(R * 0.1) + '" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.18) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<circle cx="' + n(cx - R * 0.55) + '" cy="' + n(cy - R * 0.32) + '" r="' + n(R * 0.08) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + n(cx + R * 0.55) + '" cy="' + n(cy - R * 0.32) + '" r="' + n(R * 0.08) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var d = 'M3 5 H' + n(Math.max(6, mid - 22)) + ' L' + n(Math.max(8, mid - 16)) + ' 2 H' + n(Math.min(w - 8, mid + 16)) + ' L' + n(Math.min(w - 6, mid + 22)) + ' 5 H' + n(w - 3);
      return '<path d="' + d + '" fill="none" stroke="' + c.acc + '" stroke-width="2.6" opacity="0.24"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>' +
        '<circle cx="' + n(mid) + '" cy="5" r="3" fill="' + c.ink + '" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<circle cx="' + n(Math.max(5, mid - 22)) + '" cy="5" r="1.6" fill="' + c.acc + '"/>' +
        '<circle cx="' + n(Math.min(w - 5, mid + 22)) + '" cy="5" r="1.6" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 28: Chòm sao — chòm sao: chấm sáng to nhỏ nối bằng đường mảnh
  // =========================================================================
  KIT['28'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cnt = Math.max(7, Math.min(18, Math.floor(w / 22)));
      var pad = Math.min(5, h * 0.38);
      var pts = [];
      for (var i = 0; i < cnt; i++) {
        var x = pad + (w - pad * 2) * i / (cnt - 1);
        var y = h * 0.5 + (det(i, 28) - 0.5) * Math.max(1, h - pad * 2);
        var sr = 1.1 + det(i, 5) * Math.min(2.2, h * 0.16);
        pts.push([x, y, sr]);
      }
      var dAll = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var j = 1; j < cnt; j++) dAll += ' L' + n(pts[j][0]) + ' ' + n(pts[j][1]);
      var lit = Math.round(p * (cnt - 1));
      var dDimDots = '', dAct = '', dInkDots = '', dStars = '';
      for (var k = 0; k < cnt; k++) {
        var xk = pts[k][0], yk = pts[k][1], rk = pts[k][2];
        if (p > 0 && k <= lit) {
          dAct += (k === 0 ? 'M' : ' L') + n(xk) + ' ' + n(yk);
          if (k === lit || (k % 3 === 0 && rk > 2)) {
            var sR = Math.max(1.5, Math.min(yk - 0.5, h - yk - 0.5, xk - 0.5, w - xk - 0.5, h * 0.42, rk * 2.1));
            dStars += star4D(xk, yk, sR, sR * 0.24) + ' ';
          } else {
            dInkDots += 'M' + n(xk - rk) + ' ' + n(yk) + ' A' + n(rk) + ' ' + n(rk) + ' 0 1 0 ' + n(xk + rk) + ' ' + n(yk) + ' A' + n(rk) + ' ' + n(rk) + ' 0 1 0 ' + n(xk - rk) + ' ' + n(yk) + ' Z ';
          }
        } else {
          var dr = Math.max(0.9, rk * 0.65);
          dDimDots += 'M' + n(xk - dr) + ' ' + n(yk) + ' A' + n(dr) + ' ' + n(dr) + ' 0 1 0 ' + n(xk + dr) + ' ' + n(yk) + ' A' + n(dr) + ' ' + n(dr) + ' 0 1 0 ' + n(xk - dr) + ' ' + n(yk) + ' Z ';
        }
      }
      var s = '<path d="' + dAll + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.32"/>';
      if (dDimDots) s += '<path d="' + dDimDots.trim() + '" fill="' + c.dim + '" opacity="0.38"/>';
      if (dAct) s += '<path d="' + dAct + '" fill="none" stroke="' + c.ink + '" stroke-width="1" opacity="0.82"/>';
      if (dInkDots) s += '<path d="' + dInkDots.trim() + '" fill="' + c.ink + '"/>';
      if (dStars) s += '<path d="' + dStars.trim() + '" fill="' + c.acc + '"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var cnt = 16;
      var pts = [];
      for (var i = 0; i < cnt; i++) {
        var a = -Math.PI / 2 + i * Math.PI * 2 / cnt;
        var rr = r * (0.72 + det(i, 28) * 0.20);
        var sr = Math.min(r * 0.045, 1.4 + det(i, 11) * 2.4);
        pts.push([px(rr, a), py(rr, a), sr]);
      }
      var dAll = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var j = 1; j < cnt; j++) dAll += ' L' + n(pts[j][0]) + ' ' + n(pts[j][1]);
      dAll += ' Z';
      var lit = Math.round(p * cnt);
      var dAct = '', dInk = '', dDim = '', dAcc = '';
      for (var k = 0; k < cnt; k++) {
        var xk = pts[k][0], yk = pts[k][1], rk = pts[k][2];
        if (p > 0 && k < lit) {
          dAct += (k === 0 ? 'M' : ' L') + n(xk) + ' ' + n(yk);
          if (k === lit - 1 || k % 4 === 0) dAcc += star4D(xk, yk, rk * 2.1, rk * 0.45) + ' ';
          else dInk += 'M' + n(xk - rk) + ' ' + n(yk) + ' A' + n(rk) + ' ' + n(rk) + ' 0 1 0 ' + n(xk + rk) + ' ' + n(yk) + ' A' + n(rk) + ' ' + n(rk) + ' 0 1 0 ' + n(xk - rk) + ' ' + n(yk) + ' Z ';
        } else {
          var dr = rk * 0.65;
          dDim += 'M' + n(xk - dr) + ' ' + n(yk) + ' A' + n(dr) + ' ' + n(dr) + ' 0 1 0 ' + n(xk + dr) + ' ' + n(yk) + ' A' + n(dr) + ' ' + n(dr) + ' 0 1 0 ' + n(xk - dr) + ' ' + n(yk) + ' Z ';
        }
      }
      if (p >= 0.999) dAct += ' Z';
      var s = '<path d="' + dAll + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.3"/>';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.36"/>';
      if (dAct) s += '<path d="' + dAct + '" fill="none" stroke="' + c.ink + '" stroke-width="1" opacity="0.82"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m;
      var maxSr = 1.2 + Math.min(2.6, step * 0.35);
      var padTop = Math.min(h * 0.3, maxSr * 1.9 + 1);
      var dLines = '', dChain = '', dDots = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var cx = (i + 0.5) * step;
        var yt = cl(h - a[i] * (h - padTop - 2) - 2, padTop, h - 2);
        var sr = 1.2 + a[i] * Math.min(2.6, step * 0.35);
        dLines += 'M' + n(cx) + ' ' + n(h) + ' L' + n(cx) + ' ' + n(yt) + ' ';
        dChain += (i === 0 ? 'M' : ' L') + n(cx) + ' ' + n(yt);
        if (a[i] > 0.7) {
          var sR = Math.min(yt - 0.6, cx - 0.6, w - cx - 0.6, sr * 1.85);
          dAcc += star4D(cx, yt, sR, sR * 0.25) + ' ';
        } else dDots += 'M' + n(cx - sr) + ' ' + n(yt) + ' A' + n(sr) + ' ' + n(sr) + ' 0 1 0 ' + n(cx + sr) + ' ' + n(yt) + ' A' + n(sr) + ' ' + n(sr) + ' 0 1 0 ' + n(cx - sr) + ' ' + n(yt) + ' Z ';
      }
      return '<path d="' + dLines.trim() + '" stroke="' + c.dim + '" stroke-width="0.65" opacity="0.35"/>' +
        '<path d="' + dChain + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.72"/>' +
        (dDots ? '<path d="' + dDots.trim() + '" fill="' + c.ink + '"/>' : '') +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 5, d = '', dDots = '', dStars = '';
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
        var sr = 1.2 + det(i, 3) * 1.8;
        if (i === m - 1 || a[i] > 0.78) dStars += star4D(x, y, 4.4, 1.1) + ' ';
        else if (m <= 24 || i % 2 === 0) dDots += 'M' + n(x - sr) + ' ' + n(y) + ' A' + n(sr) + ' ' + n(sr) + ' 0 1 0 ' + n(x + sr) + ' ' + n(y) + ' A' + n(sr) + ' ' + n(sr) + ' 0 1 0 ' + n(x - sr) + ' ' + n(y) + ' Z ';
      }
      return '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="0.95" opacity="0.78"/>' +
        (dDots ? '<path d="' + dDots.trim() + '" fill="' + c.ink + '"/>' : '') +
        (dStars ? '<path d="' + dStars.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    mark: function (on, s, c) {
      if (!on) {
        return '<path d="M' + n(s * 0.22) + ' ' + n(s * 0.68) + ' L' + n(s * 0.52) + ' ' + n(s * 0.24) + ' L' + n(s * 0.78) + ' ' + n(s * 0.62) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.48"/>' +
          '<circle cx="' + n(s * 0.22) + '" cy="' + n(s * 0.68) + '" r="' + n(s * 0.08) + '" fill="' + c.dim + '" opacity="0.55"/>' +
          '<circle cx="' + n(s * 0.52) + '" cy="' + n(s * 0.24) + '" r="' + n(s * 0.09) + '" fill="' + c.dim + '" opacity="0.55"/>' +
          '<circle cx="' + n(s * 0.78) + '" cy="' + n(s * 0.62) + '" r="' + n(s * 0.08) + '" fill="' + c.dim + '" opacity="0.55"/>';
      }
      return '<path d="M' + n(s * 0.22) + ' ' + n(s * 0.72) + ' L' + n(s * 0.5) + ' ' + n(s * 0.46) + ' L' + n(s * 0.8) + ' ' + n(s * 0.24) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>' +
        '<path d="' + star4D(s * 0.5, s * 0.46, s * 0.34, s * 0.09) + '" fill="' + c.acc + '"/>' +
        '<circle cx="' + n(s * 0.22) + '" cy="' + n(s * 0.72) + '" r="' + n(s * 0.09) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + n(s * 0.8) + '" cy="' + n(s * 0.24) + '" r="' + n(s * 0.11) + '" fill="' + c.ink + '"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5;
      if (!on && !today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.1) + '" fill="' + c.dim + '" opacity="0.4"/>';
      }
      if (on && !today) {
        return '<path d="M' + n(s * 0.22) + ' ' + n(s * 0.72) + ' L' + n(cx) + ' ' + n(s * 0.32) + ' L' + n(s * 0.78) + ' ' + n(s * 0.62) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>' +
          '<circle cx="' + n(s * 0.22) + '" cy="' + n(s * 0.72) + '" r="' + n(s * 0.1) + '" fill="' + c.ink + '"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(s * 0.32) + '" r="' + n(s * 0.15) + '" fill="' + c.ink + '"/>' +
          '<circle cx="' + n(s * 0.78) + '" cy="' + n(s * 0.62) + '" r="' + n(s * 0.11) + '" fill="' + c.acc + '"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.42) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2" stroke-dasharray="4 2"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.13) + '" fill="' + c.ink + '"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.43) + '" fill="' + c.acc + '" fill-opacity="0.18" stroke="' + c.acc + '" stroke-width="1.2"/>' +
        '<path d="' + star4D(cx, cy, s * 0.36, s * 0.1) + '" fill="' + c.ink + '"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.1) + '" fill="' + c.acc + '"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var pts = [
        [cx - R * 0.64, cy + R * 0.12],
        [cx - R * 0.32, cy - R * 0.18],
        [cx + R * 0.04, cy - R * 0.06],
        [cx + R * 0.36, cy - R * 0.38],
        [cx + R * 0.64, cy + R * 0.04],
        [cx + R * 0.24, cy + R * 0.34]
      ];
      var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var i = 1; i < pts.length; i++) d += ' L' + n(pts[i][0]) + ' ' + n(pts[i][1]);
      d += ' L' + n(pts[2][0]) + ' ' + n(pts[2][1]);
      var stars = '<path d="' + star4D(pts[3][0], pts[3][1], R * 0.22, R * 0.05) + '" fill="' + c.acc + '"/>' +
        '<path d="' + star4D(pts[0][0], pts[0][1], R * 0.16, R * 0.04) + '" fill="' + c.ink + '"/>';
      for (var j = 0; j < pts.length; j++) {
        if (j === 0 || j === 3) continue;
        stars += '<circle cx="' + n(pts[j][0]) + '" cy="' + n(pts[j][1]) + '" r="' + n(R * (0.055 + (j % 2) * 0.03)) + '" fill="' + c.ink + '"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="0.95" opacity="0.8"/>' + stars;
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      var pts = [[6, 5], [w * 0.26, 3.2], [mid, 5], [w * 0.74, 6.8], [w - 6, 5]];
      var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      for (var i = 1; i < pts.length; i++) d += ' L' + n(pts[i][0]) + ' ' + n(pts[i][1]);
      return '<path d="' + d + '" fill="none" stroke="' + c.dim + '" stroke-width="0.85" opacity="0.6"/>' +
        '<circle cx="' + n(pts[1][0]) + '" cy="' + n(pts[1][1]) + '" r="1.5" fill="' + c.ink + '"/>' +
        '<circle cx="' + n(pts[3][0]) + '" cy="' + n(pts[3][1]) + '" r="1.5" fill="' + c.ink + '"/>' +
        '<path d="' + star4D(mid, 5, 4.4, 1.1) + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 29: Rừng bạch dương — thân bạch dương có vằn ngang, lá đỏ rơi
  // =========================================================================
  KIT['29'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pw = w * p;
      var pad = Math.min(2, h * 0.16);
      var bh = Math.max(3, h - pad * 2);
      var s = '<rect x="1" y="' + n(pad) + '" width="' + n(w - 2) + '" height="' + n(bh) + '" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>';
      if (p > 0.005) {
        var bw = Math.max(3, pw - 2);
        var marks = '', cnt = Math.min(24, Math.max(4, Math.floor(bw / 10)));
        for (var i = 0; i < cnt; i++) {
          var mx = 3 + (bw - 4) * (i + 0.3) / cnt;
          var my0 = pad + det(i, 29) * bh * 0.45;
          var ml = bh * (0.28 + det(i, 7) * 0.38);
          marks += 'M' + n(mx) + ' ' + n(my0) + ' V' + n(Math.min(pad + bh - 0.5, my0 + ml)) + ' ';
        }
        var lx = cl(pw, 5, w - 5);
        var lLen = Math.min(h * 0.72, 11);
        s += '<rect x="1" y="' + n(pad) + '" width="' + n(bw) + '" height="' + n(bh) + '" fill="' + c.ink + '" opacity="0.92"/>' +
          '<path d="' + marks.trim() + '" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.72"/>' +
          '<path d="' + leafD(lx, h * 0.48, lLen, lLen * 0.34, -0.55) + '" fill="' + c.acc + '"/>';
        if (bw > 30) {
          s += '<path d="' + leafD(lx - lLen * 1.1, h * 0.65, lLen * 0.78, lLen * 0.26, 0.45) + '" fill="' + c.acc + '" opacity="0.82"/>';
        }
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rIn = r * 0.71, rOut = r * 0.93;
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var s = '<path d="' + wedgeD(rIn, rOut, 0, Math.PI * 2) + '" fill="' + c.dim + '" opacity="0.16"/>' +
        '<circle cx="0" cy="0" r="' + n(rOut) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.34"/>';
      if (p > 0.005) {
        var barks = '', cnt = Math.max(4, Math.min(24, Math.floor(p * 26)));
        for (var i = 0; i < cnt; i++) {
          var ai = a0 + (a1 - a0) * (i + 0.5) / cnt;
          var r0 = rIn + (rOut - rIn) * det(i, 29) * 0.45;
          var r1 = Math.min(rOut - 0.5, r0 + (rOut - rIn) * (0.32 + det(i, 4) * 0.35));
          barks += 'M' + n(px(r0, ai)) + ' ' + n(py(r0, ai)) + ' L' + n(px(r1, ai)) + ' ' + n(py(r1, ai)) + ' ';
        }
        var leaves = '', lcnt = Math.max(1, Math.min(5, Math.ceil(p * 5)));
        var lSz = Math.min(r * 0.16, 12);
        for (var j = 0; j < lcnt; j++) {
          var al = a0 + (a1 - a0) * (j + 1) / lcnt;
          leaves += leafD(px(r * 0.82, al), py(r * 0.82, al), lSz, lSz * 0.35, al + 0.6) + ' ';
        }
        s += '<path d="' + wedgeD(rIn, rOut, a0, a1) + '" fill="' + c.ink + '" opacity="0.92"/>' +
          '<path d="' + barks.trim() + '" stroke="' + c.dim + '" stroke-width="1.3" opacity="0.65"/>' +
          '<path d="' + leaves.trim() + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(2.5, step * 0.62);
      var dTrunk = '', dBark = '', dLeaf = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(4, a[i] * (h - 3));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        dTrunk += 'M' + n(x + bw * 0.1) + ' ' + n(yt) + ' H' + n(x + bw * 0.9) + ' L' + n(x + bw) + ' ' + n(h) + ' H' + n(x) + ' Z ';
        var stripes = Math.max(1, Math.min(4, Math.floor(bh / 8)));
        for (var k = 0; k < stripes; k++) {
          var sy = yt + bh * (0.2 + k * 0.22);
          var sx0 = x + bw * (0.1 + det(i * 5 + k, 29) * 0.3);
          dBark += 'M' + n(sx0) + ' ' + n(sy) + ' H' + n(Math.min(x + bw * 0.9, sx0 + bw * 0.5)) + ' ';
        }
        if (a[i] > 0.52 && (m <= 20 || i % 2 === 0)) {
          var lSz = Math.min(step * 0.85, 7);
          dLeaf += leafD(cl(x + bw * 0.5 + (det(i, 8) - 0.5) * 4, lSz * 0.5, w - lSz * 0.5), Math.max(lSz * 0.5, yt), lSz, lSz * 0.34, det(i, 2) * 2 - 1) + ' ';
        }
      }
      return '<path d="' + dTrunk.trim() + '" fill="' + c.ink + '" opacity="0.9"/>' +
        '<path d="' + dBark.trim() + '" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.72"/>' +
        (dLeaf ? '<path d="' + dLeaf.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 4, d = '', pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
      }
      var trunks = '';
      for (var t = 1; t <= 5; t++) {
        var tx = w * t / 6;
        trunks += 'M' + n(tx) + ' 2 V' + n(h - 2) + ' M' + n(tx - 2) + ' ' + n(h * 0.35) + ' H' + n(tx + 1) + ' M' + n(tx - 1) + ' ' + n(h * 0.65) + ' H' + n(tx + 2) + ' ';
      }
      var idxs = sampleIdx(m, 5), leaves = '';
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        leaves += leafD(pt0[0], pt0[1], 7.5, 2.5, k % 2 === 0 ? -0.5 : 0.6) + ' ';
      }
      return '<path d="' + trunks.trim() + '" stroke="' + c.dim + '" stroke-width="2" opacity="0.24"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="' + leaves.trim() + '" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var lf = leafD(s * 0.5, s * 0.5, s * 0.78, s * 0.28, -0.78);
      if (!on) {
        return '<path d="' + lf + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.6"/>' +
          '<line x1="' + n(s * 0.24) + '" y1="' + n(s * 0.76) + '" x2="' + n(s * 0.76) + '" y2="' + n(s * 0.24) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>';
      }
      return '<path d="' + lf + '" fill="' + c.acc + '"/>' +
        '<line x1="' + n(s * 0.24) + '" y1="' + n(s * 0.76) + '" x2="' + n(s * 0.74) + '" y2="' + n(s * 0.26) + '" stroke="' + c.ink + '" stroke-width="1.1"/>';
    },
    cell: function (on, today, s, c) {
      var trunk = '<rect x="' + n(s * 0.34) + '" y="' + n(s * 0.14) + '" width="' + n(s * 0.32) + '" height="' + n(s * 0.72) + '" ';
      if (!on && !today) {
        return trunk + 'fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>' +
          '<line x1="' + n(s * 0.38) + '" y1="' + n(s * 0.44) + '" x2="' + n(s * 0.58) + '" y2="' + n(s * 0.44) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.35"/>';
      }
      if (on && !today) {
        return trunk + 'fill="' + c.ink + '" opacity="0.9"/>' +
          '<path d="M' + n(s * 0.36) + ' ' + n(s * 0.34) + ' H' + n(s * 0.58) + ' M' + n(s * 0.42) + ' ' + n(s * 0.62) + ' H' + n(s * 0.64) + '" stroke="' + c.dim + '" stroke-width="1"/>' +
          '<path d="' + leafD(s * 0.72, s * 0.32, s * 0.42, s * 0.15, -0.6) + '" fill="' + c.acc + '"/>';
      }
      if (!on && today) {
        return '<rect x="' + n(s * 0.1) + '" y="' + n(s * 0.1) + '" width="' + n(s * 0.8) + '" height="' + n(s * 0.8) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.5"/>' +
          '<path d="' + leafD(s * 0.5, s * 0.5, s * 0.54, s * 0.18, -0.75) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>';
      }
      return '<rect x="' + n(s * 0.1) + '" y="' + n(s * 0.1) + '" width="' + n(s * 0.8) + '" height="' + n(s * 0.8) + '" fill="' + c.ink + '" fill-opacity="0.22" stroke="' + c.ink + '" stroke-width="1.3"/>' +
        '<path d="' + leafD(s * 0.5, s * 0.5, s * 0.66, s * 0.24, -0.75) + '" fill="' + c.acc + '"/>' +
        '<line x1="' + n(s * 0.28) + '" y1="' + n(s * 0.72) + '" x2="' + n(s * 0.72) + '" y2="' + n(s * 0.28) + '" stroke="' + c.ink + '" stroke-width="1.1"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var trunks = '<rect x="' + n(cx - R * 0.52) + '" y="' + n(cy - R * 0.76) + '" width="' + n(R * 0.2) + '" height="' + n(R * 1.52) + '" fill="' + c.ink + '" opacity="0.88"/>' +
        '<rect x="' + n(cx - R * 0.08) + '" y="' + n(cy - R * 0.84) + '" width="' + n(R * 0.22) + '" height="' + n(R * 1.68) + '" fill="' + c.ink + '"/>' +
        '<rect x="' + n(cx + R * 0.34) + '" y="' + n(cy - R * 0.72) + '" width="' + n(R * 0.18) + '" height="' + n(R * 1.44) + '" fill="' + c.ink + '" opacity="0.82"/>';
      var bark = 'M' + n(cx - R * 0.5) + ' ' + n(cy - R * 0.2) + ' h' + n(R * 0.14) +
        ' M' + n(cx - R * 0.06) + ' ' + n(cy + R * 0.18) + ' h' + n(R * 0.16) +
        ' M' + n(cx - R * 0.04) + ' ' + n(cy - R * 0.4) + ' h' + n(R * 0.14) +
        ' M' + n(cx + R * 0.36) + ' ' + n(cy + R * 0.05) + ' h' + n(R * 0.12);
      var leaves = leafD(cx - R * 0.32, cy - R * 0.48, R * 0.42, R * 0.14, -0.5) + ' ' +
        leafD(cx + R * 0.22, cy - R * 0.18, R * 0.46, R * 0.16, 0.45) + ' ' +
        leafD(cx - R * 0.18, cy + R * 0.44, R * 0.38, R * 0.13, -0.8) + ' ' +
        leafD(cx + R * 0.46, cy + R * 0.32, R * 0.34, R * 0.12, 0.8);
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.dim + '" stroke-width="1.2"/>' +
        trunks +
        '<path d="' + bark + '" stroke="' + c.dim + '" stroke-width="1.3"/>' +
        '<path d="' + leaves + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      return '<line x1="2" y1="5" x2="' + n(w - 2) + '" y2="5" stroke="' + c.ink + '" stroke-width="2" opacity="0.72"/>' +
        '<path d="M' + n(w * 0.2) + ' 4 V6.5 M' + n(w * 0.36) + ' 3.5 V6 M' + n(w * 0.64) + ' 4 V6.5 M' + n(w * 0.8) + ' 3.5 V6" stroke="' + c.dim + '" stroke-width="1.1"/>' +
        '<path d="' + leafD(mid - 5, 4.2, 8.5, 2.8, -0.45) + ' ' + leafD(mid + 6, 5.8, 7.5, 2.5, 0.55) + '" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 30: Ô kính — kính ghép chì nhà thờ: ô cửa vòm, mảnh kính tam giác
  // =========================================================================
  KIT['30'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cnt = Math.max(6, Math.min(18, Math.floor(w / Math.max(14, h * 1.1))));
      var step = (w - 2) / cnt;
      var lit = Math.round(p * cnt);
      var dDim = '', dInkA = '', dInkB = '', dAcc = '', dLead = '';
      for (var i = 0; i < cnt; i++) {
        var x0 = 1 + i * step, x1 = x0 + step, xm = (x0 + x1) * 0.5;
        var y0 = 1, y1 = h - 1, ym = h * 0.5;
        var t1 = 'M' + n(x0) + ' ' + n(y1) + ' L' + n(xm) + ' ' + n(y0) + ' L' + n(x1) + ' ' + n(y1) + ' Z ';
        var t2 = 'M' + n(x0) + ' ' + n(y0) + ' L' + n(x1) + ' ' + n(y0) + ' L' + n(xm) + ' ' + n(ym) + ' Z ';
        dLead += 'M' + n(x0) + ' ' + n(y1) + ' L' + n(xm) + ' ' + n(y0) + ' L' + n(x1) + ' ' + n(y1) + ' M' + n(x0) + ' ' + n(y0) + ' V' + n(y1) + ' ';
        if (p > 0 && i < lit) {
          if (i === lit - 1) dAcc += t1 + t2;
          else if (i % 2 === 0) { dInkA += t1; dInkB += t2; }
          else { dInkB += t1; dInkA += t2; }
        } else {
          dDim += t1;
        }
      }
      var s = '<rect x="1" y="1" width="' + n(w - 2) + '" height="' + n(h - 2) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.45"/>';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.14"/>';
      if (dInkB) s += '<path d="' + dInkB.trim() + '" fill="' + c.ink + '" opacity="0.48"/>';
      if (dInkA) s += '<path d="' + dInkA.trim() + '" fill="' + c.ink + '" opacity="0.88"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      s += '<path d="' + dLead.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.68"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var cnt = 16;
      var step = Math.PI * 2 / cnt;
      var rIn = r * 0.67, rMid = r * 0.81, rOut = r * 0.96;
      var lit = Math.round(p * cnt);
      var dLead = '', dInkA = '', dInkB = '', dAcc = '', dDim = '';
      for (var i = 0; i < cnt; i++) {
        var a0 = -Math.PI / 2 + i * step, a1 = a0 + step, am = (a0 + a1) * 0.5;
        var triOut = 'M' + n(px(rMid, a0)) + ' ' + n(py(rMid, a0)) + ' L' + n(px(rOut, am)) + ' ' + n(py(rOut, am)) + ' L' + n(px(rMid, a1)) + ' ' + n(py(rMid, a1)) + ' Z ';
        var triIn = 'M' + n(px(rIn, a0)) + ' ' + n(py(rIn, a0)) + ' L' + n(px(rMid, am)) + ' ' + n(py(rMid, am)) + ' L' + n(px(rIn, a1)) + ' ' + n(py(rIn, a1)) + ' Z ';
        dLead += 'M' + n(px(rIn, a0)) + ' ' + n(py(rIn, a0)) + ' L' + n(px(rOut, a0)) + ' ' + n(py(rOut, a0)) +
          ' M' + n(px(rMid, a0)) + ' ' + n(py(rMid, a0)) + ' L' + n(px(rOut, am)) + ' ' + n(py(rOut, am)) + ' L' + n(px(rMid, a1)) + ' ' + n(py(rMid, a1)) + ' ';
        if (p > 0 && i < lit) {
          if (i === lit - 1) dAcc += triOut + triIn;
          else { dInkA += triOut; dInkB += triIn; }
        } else {
          dDim += triOut;
        }
      }
      var s = '<circle cx="0" cy="0" r="' + n(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.45"/>' +
        '<circle cx="0" cy="0" r="' + n(rOut) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.45"/>';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.14"/>';
      if (dInkB) s += '<path d="' + dInkB.trim() + '" fill="' + c.ink + '" opacity="0.45"/>';
      if (dInkA) s += '<path d="' + dInkA.trim() + '" fill="' + c.ink + '" opacity="0.88"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      s += '<path d="' + dLead.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.6"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(3, step * 0.78);
      var dArch = '', dLead = '', dHi = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(5, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        var ld = lancetD(x, yt, bw, bh);
        if (a[i] > 0.72) dHi += ld + ' ';
        else dArch += ld + ' ';
        dLead += 'M' + n(x + bw * 0.5) + ' ' + n(yt) + ' V' + n(h) +
          ' M' + n(x) + ' ' + n(yt + bh * 0.45) + ' L' + n(x + bw) + ' ' + n(yt + bh * 0.72) +
          ' M' + n(x + bw) + ' ' + n(yt + bh * 0.45) + ' L' + n(x) + ' ' + n(yt + bh * 0.72) + ' ';
      }
      return (dArch ? '<path d="' + dArch.trim() + '" fill="' + c.ink + '" fill-opacity="0.58" stroke="' + c.dim + '" stroke-width="0.9"/>' : '') +
        (dHi ? '<path d="' + dHi.trim() + '" fill="' + c.acc + '" fill-opacity="0.9" stroke="' + c.dim + '" stroke-width="0.9"/>' : '') +
        '<path d="' + dLead.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.72"/>';
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 3, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var dA = '', dB = '', dTop = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]), dLead = '';
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        dTop += ' L' + n(p1[0]) + ' ' + n(p1[1]);
        var t1 = 'M' + n(p0[0]) + ' ' + n(p0[1]) + ' L' + n(p1[0]) + ' ' + n(p1[1]) + ' L' + n(p0[0]) + ' ' + n(h - 1) + ' Z ';
        var t2 = 'M' + n(p1[0]) + ' ' + n(p1[1]) + ' L' + n(p1[0]) + ' ' + n(h - 1) + ' L' + n(p0[0]) + ' ' + n(h - 1) + ' Z ';
        if (j % 2 === 0) { dA += t1; dB += t2; } else { dB += t1; dA += t2; }
        dLead += 'M' + n(p1[0]) + ' ' + n(p1[1]) + ' L' + n(p0[0]) + ' ' + n(h - 1) + ' ';
      }
      return (dB ? '<path d="' + dB.trim() + '" fill="' + c.dim + '" opacity="0.2"/>' : '') +
        (dA ? '<path d="' + dA.trim() + '" fill="' + c.ink + '" opacity="0.34"/>' : '') +
        (dLead ? '<path d="' + dLead.trim() + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.5"/>' : '') +
        '<path d="' + dTop + '" fill="none" stroke="' + c.acc + '" stroke-width="1.8"/>';
    },
    mark: function (on, s, c) {
      var ld = lancetD(s * 0.2, s * 0.1, s * 0.6, s * 0.8);
      if (!on) {
        return '<path d="' + ld + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.6"/>' +
          '<path d="M' + n(s * 0.5) + ' ' + n(s * 0.1) + ' V' + n(s * 0.9) + ' M' + n(s * 0.2) + ' ' + n(s * 0.52) + ' H' + n(s * 0.8) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.45"/>';
      }
      return '<path d="' + ld + '" fill="' + c.ink + '" fill-opacity="0.42" stroke="' + c.acc + '" stroke-width="1.3"/>' +
        '<polygon points="' + n(s * 0.5) + ',' + n(s * 0.14) + ' ' + n(s * 0.78) + ',' + n(s * 0.54) + ' ' + n(s * 0.22) + ',' + n(s * 0.54) + '" fill="' + c.acc + '" opacity="0.9"/>' +
        '<polygon points="' + n(s * 0.22) + ',' + n(s * 0.54) + ' ' + n(s * 0.5) + ',' + n(s * 0.88) + ' ' + n(s * 0.22) + ',' + n(s * 0.88) + '" fill="' + c.ink + '" opacity="0.75"/>' +
        '<path d="M' + n(s * 0.5) + ' ' + n(s * 0.12) + ' V' + n(s * 0.9) + ' M' + n(s * 0.2) + ' ' + n(s * 0.54) + ' H' + n(s * 0.8) + '" stroke="' + c.dim + '" stroke-width="0.9"/>';
    },
    cell: function (on, today, s, c) {
      var ld = lancetD(s * 0.18, s * 0.1, s * 0.64, s * 0.8);
      if (!on && !today) {
        return '<path d="' + ld + '" fill="none" stroke="' + c.dim + '" stroke-width="0.95" opacity="0.38"/>';
      }
      if (on && !today) {
        return '<path d="' + ld + '" fill="' + c.ink + '" fill-opacity="0.72" stroke="' + c.dim + '" stroke-width="1"/>' +
          '<polygon points="' + n(s * 0.5) + ',' + n(s * 0.14) + ' ' + n(s * 0.78) + ',' + n(s * 0.56) + ' ' + n(s * 0.5) + ',' + n(s * 0.86) + '" fill="' + c.acc + '" opacity="0.55"/>' +
          '<line x1="' + n(s * 0.5) + '" y1="' + n(s * 0.12) + '" x2="' + n(s * 0.5) + '" y2="' + n(s * 0.88) + '" stroke="' + c.dim + '" stroke-width="0.8"/>';
      }
      if (!on && today) {
        return '<path d="' + lancetD(s * 0.12, s * 0.06, s * 0.76, s * 0.88) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<polygon points="' + n(s * 0.5) + ',' + n(s * 0.28) + ' ' + n(s * 0.72) + ',' + n(s * 0.58) + ' ' + n(s * 0.5) + ',' + n(s * 0.82) + ' ' + n(s * 0.28) + ',' + n(s * 0.58) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>';
      }
      return '<path d="' + lancetD(s * 0.12, s * 0.06, s * 0.76, s * 0.88) + '" fill="' + c.ink + '" fill-opacity="0.38" stroke="' + c.acc + '" stroke-width="1.6"/>' +
        '<polygon points="' + n(s * 0.5) + ',' + n(s * 0.12) + ' ' + n(s * 0.82) + ',' + n(s * 0.56) + ' ' + n(s * 0.18) + ',' + n(s * 0.56) + '" fill="' + c.acc + '"/>' +
        '<polygon points="' + n(s * 0.22) + ',' + n(s * 0.58) + ' ' + n(s * 0.78) + ',' + n(s * 0.58) + ' ' + n(s * 0.5) + ',' + n(s * 0.9) + '" fill="' + c.ink + '" opacity="0.85"/>' +
        '<line x1="' + n(s * 0.5) + '" y1="' + n(s * 0.1) + '" x2="' + n(s * 0.5) + '" y2="' + n(s * 0.92) + '" stroke="' + c.dim + '" stroke-width="0.9"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      var dA = '', dB = '', dLead = '';
      for (var i = 0; i < 8; i++) {
        var a0 = i * Math.PI / 4, a1 = a0 + Math.PI / 4, am = (a0 + a1) * 0.5;
        var tri = 'M' + n(cx) + ' ' + n(cy) + ' L' + n(cx + px(R * 0.92, a0)) + ' ' + n(cy + py(R * 0.92, a0)) + ' L' + n(cx + px(R * 0.98, am)) + ' ' + n(cy + py(R * 0.98, am)) + ' L' + n(cx + px(R * 0.92, a1)) + ' ' + n(cy + py(R * 0.92, a1)) + ' Z ';
        if (i % 2 === 0) dA += tri; else dB += tri;
        dLead += 'M' + n(cx) + ' ' + n(cy) + ' L' + n(cx + px(R, a0)) + ' ' + n(cy + py(R, a0)) + ' ';
      }
      return '<path d="' + dB.trim() + '" fill="' + c.ink + '" opacity="0.34"/>' +
        '<path d="' + dA.trim() + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.5"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.56) + '" fill="none" stroke="' + c.dim + '" stroke-width="1"/>' +
        '<path d="' + dLead.trim() + '" stroke="' + c.dim + '" stroke-width="1"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.16) + '" fill="' + c.acc + '" stroke="' + c.dim + '" stroke-width="1"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5, d = '';
      var step = 12, cnt = Math.min(20, Math.floor((w - 16) / step));
      var xStart = mid - cnt * step * 0.5;
      for (var i = 0; i < cnt; i++) {
        var x = xStart + i * step;
        d += 'M' + n(x) + ' 5 L' + n(x + step * 0.5) + ' 2 L' + n(x + step) + ' 5 L' + n(x + step * 0.5) + ' 8 Z ';
      }
      return '<line x1="2" y1="5" x2="' + n(w - 2) + '" y2="5" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.45"/>' +
        '<path d="' + d.trim() + '" fill="' + c.ink + '" fill-opacity="0.32" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        '<path d="' + lancetD(mid - 3.5, 1, 7, 8) + '" fill="' + c.acc + '" stroke="' + c.dim + '" stroke-width="0.8"/>';
    }
  };

  // =========================================================================
  // 31: Vòng quay gãy — khung sắt vòng quay: nan hoa, cabin tròn
  // =========================================================================
  KIT['31'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var y0 = 1.5, y1 = h - 1.5, ym = h * 0.5;
      var bays = Math.max(6, Math.min(18, Math.floor(w / Math.max(14, h * 1.15))));
      var step = (w - 4) / bays;
      var lit = Math.round(p * bays);
      var rCab = Math.min(h * 0.34, step * 0.3, 5.5);
      var dDimTruss = 'M2 ' + n(y0) + ' H' + n(w - 2) + ' M2 ' + n(y1) + ' H' + n(w - 2) + ' ';
      var dActTruss = '', dDimCab = '', dActCab = '';
      for (var i = 0; i < bays; i++) {
        var x0 = 2 + i * step, x1 = x0 + step, xm = (x0 + x1) * 0.5;
        var diag = 'M' + n(x0) + ' ' + n(y1) + ' L' + n(xm) + ' ' + n(y0) + ' L' + n(x1) + ' ' + n(y1) + ' ';
        var cab = 'M' + n(xm - rCab) + ' ' + n(ym) + ' A' + n(rCab) + ' ' + n(rCab) + ' 0 1 0 ' + n(xm + rCab) + ' ' + n(ym) + ' A' + n(rCab) + ' ' + n(rCab) + ' 0 1 0 ' + n(xm - rCab) + ' ' + n(ym) + ' Z ';
        if (p > 0 && i < lit) {
          dActTruss += diag + 'M' + n(x0) + ' ' + n(y0) + ' H' + n(x1) + ' M' + n(x0) + ' ' + n(y1) + ' H' + n(x1) + ' ';
          if (i % 2 === 0 || i === lit - 1) dActCab += cab;
        } else {
          if (i !== bays - 2) dDimTruss += diag; // subtle broken-strut gap
          if (i % 2 === 0) dDimCab += cab;
        }
      }
      var s = '<path d="' + dDimTruss.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.38"/>';
      if (dDimCab) s += '<path d="' + dDimCab.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.38"/>';
      if (dActTruss) s += '<path d="' + dActTruss.trim() + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2" opacity="0.88"/>';
      if (dActCab) s += '<path d="' + dActCab.trim() + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rIn = r * 0.69, rOut = r * 0.87, rCabPos = r * 0.91;
      var cR = Math.min(r * 0.065, 6.5);
      var cnt = 12;
      var step = Math.PI * 2 / cnt;
      var lit = Math.round(p * cnt);
      var dDimS = '', dActS = '', dDimC = '', dActC = '';
      for (var i = 0; i < cnt; i++) {
        var a0 = -Math.PI / 2 + i * step, a1 = a0 + step;
        var sp = 'M' + n(px(rIn, a0)) + ' ' + n(py(rIn, a0)) + ' L' + n(px(rOut, a0)) + ' ' + n(py(rOut, a0)) +
          ' M' + n(px(rIn, a0)) + ' ' + n(py(rIn, a0)) + ' L' + n(px(rOut, a1)) + ' ' + n(py(rOut, a1)) + ' ';
        var cx = px(rCabPos, a0), cy = py(rCabPos, a0);
        var cab = 'M' + n(cx - cR) + ' ' + n(cy) + ' A' + n(cR) + ' ' + n(cR) + ' 0 1 0 ' + n(cx + cR) + ' ' + n(cy) + ' A' + n(cR) + ' ' + n(cR) + ' 0 1 0 ' + n(cx - cR) + ' ' + n(cy) + ' Z ';
        if (p > 0 && i < lit) {
          dActS += sp;
          dActC += cab;
        } else {
          if (i !== cnt - 2) dDimS += sp; // broken spoke character
          dDimC += cab;
        }
      }
      var a0s = -Math.PI / 2, a1s = a0s + p * Math.PI * 2;
      var s = '<circle cx="0" cy="0" r="' + n(rIn) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.32"/>' +
        '<circle cx="0" cy="0" r="' + n(rOut) + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.32"/>';
      if (dDimS) s += '<path d="' + dDimS.trim() + '" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.34"/>';
      if (dDimC) s += '<path d="' + dDimC.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.38"/>';
      if (p > 0.005) {
        s += '<path d="' + arcD(rIn, a0s, a1s) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
          '<path d="' + arcD(rOut, a0s, a1s) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
          '<path d="' + dActS.trim() + '" stroke="' + c.ink + '" stroke-width="1" opacity="0.82"/>' +
          '<path d="' + dActC.trim() + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m;
      var cR = Math.min(step * 0.34, 4.5);
      var dSpoke = '', dCab = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var cx = (i + 0.5) * step;
        var yt = cl(h - a[i] * (h - cR * 2 - 2) - cR - 1, cR + 1, h - cR - 1);
        var spread = Math.min(step * 0.28, 3);
        dSpoke += 'M' + n(cx - spread) + ' ' + n(h) + ' L' + n(cx) + ' ' + n(yt + cR) + ' L' + n(cx + spread) + ' ' + n(h) + ' ';
        var cab = 'M' + n(cx - cR) + ' ' + n(yt) + ' A' + n(cR) + ' ' + n(cR) + ' 0 1 0 ' + n(cx + cR) + ' ' + n(yt) + ' A' + n(cR) + ' ' + n(cR) + ' 0 1 0 ' + n(cx - cR) + ' ' + n(yt) + ' Z ';
        if (a[i] > 0.65) dAcc += cab;
        else dCab += cab;
      }
      return '<path d="' + dSpoke.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.58"/>' +
        (dCab ? '<path d="' + dCab.trim() + '" fill="' + c.ink + '" fill-opacity="0.35" stroke="' + c.ink + '" stroke-width="1"/>' : '') +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 5, pts = [], d = '', struts = '';
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
      }
      var idxs = sampleIdx(m, 9), cabs = '';
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        struts += 'M' + n(pt0[0]) + ' ' + n(pt0[1] + 2.8) + ' V' + n(h - 1) + ' ';
        cabs += 'M' + n(pt0[0] - 2.8) + ' ' + n(pt0[1]) + ' A2.8 2.8 0 1 0 ' + n(pt0[0] + 2.8) + ' ' + n(pt0[1]) + ' A2.8 2.8 0 1 0 ' + n(pt0[0] - 2.8) + ' ' + n(pt0[1]) + ' Z ';
      }
      var last = pts[m - 1];
      return '<path d="' + struts.trim() + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.36"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<path d="' + cabs.trim() + '" fill="' + c.dim + '" fill-opacity="0.25" stroke="' + c.ink + '" stroke-width="1"/>' +
        '<circle cx="' + n(last[0]) + '" cy="' + n(last[1]) + '" r="3.4" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1"/>';
    },
    mark: function (on, s, c) {
      var cx = s * 0.5, cy = s * 0.58, cr = s * 0.28;
      var hanger = 'M' + n(cx - s * 0.14) + ' ' + n(s * 0.12) + ' L' + n(cx) + ' ' + n(cy - cr) + ' L' + n(cx + s * 0.14) + ' ' + n(s * 0.12);
      if (!on) {
        return '<path d="' + hanger + '" fill="none" stroke="' + c.dim + '" stroke-width="1" opacity="0.55"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(cr) + '" fill="none" stroke="' + c.dim + '" stroke-width="1.2" opacity="0.6"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(s * 0.5) + '" r="' + n(s * 0.42) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>' +
        '<path d="M' + n(cx) + ' ' + n(s * 0.08) + ' V' + n(s * 0.92) + ' M' + n(s * 0.08) + ' ' + n(s * 0.5) + ' H' + n(s * 0.92) + '" stroke="' + c.dim + '" stroke-width="0.9"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(s * 0.5) + '" r="' + n(s * 0.22) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1.1"/>';
    },
    cell: function (on, today, s, c) {
      var cx = s * 0.5, cy = s * 0.5;
      if (!on && !today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.28) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>';
      }
      if (on && !today) {
        return '<path d="M' + n(cx) + ' ' + n(s * 0.14) + ' V' + n(s * 0.86) + ' M' + n(s * 0.14) + ' ' + n(cy) + ' H' + n(s * 0.86) + '" stroke="' + c.dim + '" stroke-width="0.8"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.3) + '" fill="' + c.ink + '" opacity="0.9"/>';
      }
      if (!on && today) {
        return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.42) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4"/>' +
          '<path d="M' + n(cx) + ' ' + n(s * 0.1) + ' V' + n(s * 0.9) + ' M' + n(s * 0.1) + ' ' + n(cy) + ' H' + n(s * 0.9) + '" stroke="' + c.acc + '" stroke-width="0.8" opacity="0.65"/>' +
          '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.18) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>';
      }
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.43) + '" fill="' + c.acc + '" fill-opacity="0.22" stroke="' + c.acc + '" stroke-width="1.4"/>' +
        '<path d="M' + n(s * 0.2) + ' ' + n(s * 0.2) + ' L' + n(s * 0.8) + ' ' + n(s * 0.8) + ' M' + n(s * 0.8) + ' ' + n(s * 0.2) + ' L' + n(s * 0.2) + ' ' + n(s * 0.8) + '" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(s * 0.24) + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="1"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.48, R = s * 0.38;
      var spokes = '', cabs = '';
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        var len = i === 1 ? R * 0.62 : R; // one snapped spoke
        spokes += 'M' + n(cx) + ' ' + n(cy) + ' L' + n(cx + px(len, a)) + ' ' + n(cy + py(len, a)) + ' ';
        if (i !== 1) {
          var kx = cx + px(R, a), ky = cy + py(R, a), cr = R * 0.16;
          cabs += 'M' + n(kx - cr) + ' ' + n(ky) + ' A' + n(cr) + ' ' + n(cr) + ' 0 1 0 ' + n(kx + cr) + ' ' + n(ky) + ' A' + n(cr) + ' ' + n(cr) + ' 0 1 0 ' + n(kx - cr) + ' ' + n(ky) + ' Z ';
        }
      }
      var legs = 'M' + n(cx - R * 0.55) + ' ' + n(s * 0.94) + ' L' + n(cx) + ' ' + n(cy) + ' L' + n(cx + R * 0.55) + ' ' + n(s * 0.94);
      return '<path d="' + legs + '" fill="none" stroke="' + c.dim + '" stroke-width="1.5"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.4"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.78) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.65"/>' +
        '<path d="' + spokes.trim() + '" stroke="' + c.ink + '" stroke-width="0.9" opacity="0.82"/>' +
        '<path d="' + cabs.trim() + '" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.12) + '" fill="' + c.ink + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5, z = '';
      var step = 10, cnt = Math.min(20, Math.floor((w - 8) / step));
      var x0 = mid - cnt * step * 0.5;
      for (var i = 0; i < cnt; i++) {
        var x = x0 + i * step;
        z += 'M' + n(x) + ' 7 L' + n(x + step * 0.5) + ' 3 L' + n(x + step) + ' 7 ';
      }
      return '<line x1="2" y1="3" x2="' + n(w - 2) + '" y2="3" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' +
        '<line x1="2" y1="7" x2="' + n(w - 2) + '" y2="7" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.5"/>' +
        '<path d="' + z.trim() + '" fill="none" stroke="' + c.ink + '" stroke-width="0.75" opacity="0.55"/>' +
        '<circle cx="' + n(mid) + '" cy="5" r="3.4" fill="' + c.acc + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
    }
  };

  // =========================================================================
  // 32: Tượng trên mây — chữ in báo mảnh đậm tương phản, kẻ dòng mảnh, không trang trí thừa
  // =========================================================================
  KIT['32'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var cy = h * 0.5, pw = w * p;
      var slabH = Math.max(3, h * 0.56);
      var s = '<line x1="1" y1="' + n(cy) + '" x2="' + n(w - 1) + '" y2="' + n(cy) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.55"/>' +
        '<line x1="1" y1="1" x2="1" y2="' + n(h - 1) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.7"/>' +
        '<line x1="' + n(w - 1) + '" y1="1" x2="' + n(w - 1) + '" y2="' + n(h - 1) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.7"/>';
      if (p > 0.005) {
        var xEnd = cl(pw, 2, w - 1);
        s += '<rect x="1" y="' + n(cy - slabH * 0.5) + '" width="' + n(xEnd - 1) + '" height="' + n(slabH) + '" fill="' + c.ink + '"/>' +
          '<line x1="' + n(xEnd) + '" y1="0.8" x2="' + n(xEnd) + '" y2="' + n(h - 0.8) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var rMid = r * 0.82, rIn = r * 0.72, rOut = r * 0.92;
      var a0 = -Math.PI / 2, a1 = a0 + p * Math.PI * 2;
      var ticks = '';
      for (var i = 0; i < 4; i++) {
        var ak = a0 + i * Math.PI / 2;
        ticks += 'M' + n(px(r * 0.66, ak)) + ' ' + n(py(r * 0.66, ak)) + ' L' + n(px(r * 0.97, ak)) + ' ' + n(py(r * 0.97, ak)) + ' ';
      }
      var s = '<circle cx="0" cy="0" r="' + n(rMid) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.55"/>' +
        '<path d="' + ticks.trim() + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.55"/>';
      if (p > 0.005) {
        s += '<path d="' + wedgeD(rIn, rOut, a0, a1) + '" fill="' + c.ink + '"/>' +
          '<line x1="' + n(px(r * 0.65, a0)) + '" y1="' + n(py(r * 0.65, a0)) + '" x2="' + n(px(r * 0.98, a0)) + '" y2="' + n(py(r * 0.98, a0)) + '" stroke="' + c.ink + '" stroke-width="0.9"/>' +
          '<line x1="' + n(px(r * 0.65, a1)) + '" y1="' + n(py(r * 0.65, a1)) + '" x2="' + n(px(r * 0.98, a1)) + '" y2="' + n(py(r * 0.98, a1)) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      }
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(1.8, step * 0.52);
      var dStems = '', dSerifs = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(2, a[i] * (h - 2));
        var cx = (i + 0.5) * step;
        var yt = h - bh;
        if (i % 2 === 0) {
          dStems += 'M' + n(cx - bw * 0.5) + ' ' + n(yt) + ' h' + n(bw) + ' V' + n(h) + ' h' + n(-bw) + ' Z ';
        } else {
          dSerifs += 'M' + n(cx) + ' ' + n(yt) + ' V' + n(h) + ' ';
        }
        dSerifs += 'M' + n(cx - step * 0.36) + ' ' + n(yt) + ' H' + n(cx + step * 0.36) + ' ';
      }
      return '<line x1="0" y1="' + n(h - 0.5) + '" x2="' + n(w) + '" y2="' + n(h - 0.5) + '" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        (dStems ? '<path d="' + dStems.trim() + '" fill="' + c.ink + '"/>' : '') +
        '<path d="' + dSerifs.trim() + '" stroke="' + c.ink + '" stroke-width="0.85"/>';
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 3, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
      }
      var dThick = '', dThin = '';
      for (var j = 1; j < m; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        if (p1[1] < p0[1]) dThin += 'M' + n(p0[0]) + ' ' + n(p0[1]) + ' L' + n(p1[0]) + ' ' + n(p1[1]) + ' ';
        else dThick += 'M' + n(p0[0]) + ' ' + n(p0[1]) + ' L' + n(p1[0]) + ' ' + n(p1[1]) + ' ';
      }
      var rules = 'M0 ' + n(h * 0.25) + ' H' + n(w) + ' M0 ' + n(h * 0.5) + ' H' + n(w) + ' M0 ' + n(h * 0.75) + ' H' + n(w);
      return '<path d="' + rules + '" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.32"/>' +
        (dThin ? '<path d="' + dThin.trim() + '" fill="none" stroke="' + c.ink + '" stroke-width="0.85"/>' : '') +
        (dThick ? '<path d="' + dThick.trim() + '" fill="none" stroke="' + c.ink + '" stroke-width="2.6" stroke-linecap="butt"/>' : '') +
        '<line x1="' + n(pts[m - 1][0]) + '" y1="1" x2="' + n(pts[m - 1][0]) + '" y2="' + n(h - 1) + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.5"/>';
    },
    mark: function (on, s, c) {
      var p = s * 0.14, sz = s - p * 2;
      if (!on) {
        return '<rect x="' + n(p) + '" y="' + n(p) + '" width="' + n(sz) + '" height="' + n(sz) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.85"/>';
      }
      return '<rect x="' + n(p) + '" y="' + n(p) + '" width="' + n(sz) + '" height="' + n(sz) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<polygon points="' + n(s * 0.24) + ',' + n(s * 0.52) + ' ' + n(s * 0.36) + ',' + n(s * 0.46) + ' ' + n(s * 0.48) + ',' + n(s * 0.76) + ' ' + n(s * 0.42) + ',' + n(s * 0.76) + '" fill="' + c.ink + '"/>' +
        '<line x1="' + n(s * 0.45) + '" y1="' + n(s * 0.74) + '" x2="' + n(s * 0.78) + '" y2="' + n(s * 0.24) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
    },
    cell: function (on, today, s, c) {
      if (!on && !today) {
        return '<line x1="' + n(s * 0.22) + '" y1="' + n(s * 0.82) + '" x2="' + n(s * 0.78) + '" y2="' + n(s * 0.82) + '" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.55"/>';
      }
      if (on && !today) {
        return '<rect x="' + n(s * 0.24) + '" y="' + n(s * 0.22) + '" width="' + n(s * 0.52) + '" height="' + n(s * 0.56) + '" fill="' + c.ink + '"/>' +
          '<line x1="' + n(s * 0.14) + '" y1="' + n(s * 0.78) + '" x2="' + n(s * 0.86) + '" y2="' + n(s * 0.78) + '" stroke="' + c.ink + '" stroke-width="0.8"/>';
      }
      if (!on && today) {
        return '<rect x="' + n(s * 0.12) + '" y="' + n(s * 0.12) + '" width="' + n(s * 0.76) + '" height="' + n(s * 0.76) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>' +
          '<path d="M' + n(s * 0.04) + ' ' + n(s * 0.12) + ' H' + n(s * 0.2) + ' M' + n(s * 0.8) + ' ' + n(s * 0.88) + ' H' + n(s * 0.96) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
      }
      return '<rect x="' + n(s * 0.08) + '" y="' + n(s * 0.08) + '" width="' + n(s * 0.84) + '" height="' + n(s * 0.84) + '" fill="none" stroke="' + c.ink + '" stroke-width="1"/>' +
        '<rect x="' + n(s * 0.24) + '" y="' + n(s * 0.24) + '" width="' + n(s * 0.52) + '" height="' + n(s * 0.52) + '" fill="' + c.ink + '"/>' +
        '<path d="M' + n(s * 0.04) + ' ' + n(s * 0.08) + ' H' + n(s * 0.22) + ' M' + n(s * 0.78) + ' ' + n(s * 0.92) + ' H' + n(s * 0.96) + '" stroke="' + c.ink + '" stroke-width="1.2"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.5, R = s * 0.44;
      return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="none" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * 0.76) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.6"/>' +
        '<rect x="' + n(cx - R * 0.16) + '" y="' + n(cy - R * 0.64) + '" width="' + n(R * 0.32) + '" height="' + n(R * 1.28) + '" fill="' + c.ink + '"/>' +
        '<line x1="' + n(cx - R * 0.56) + '" y1="' + n(cy - R * 0.64) + '" x2="' + n(cx + R * 0.56) + '" y2="' + n(cy - R * 0.64) + '" stroke="' + c.ink + '" stroke-width="0.9"/>' +
        '<line x1="' + n(cx - R * 0.56) + '" y1="' + n(cy + R * 0.64) + '" x2="' + n(cx + R * 0.56) + '" y2="' + n(cy + R * 0.64) + '" stroke="' + c.ink + '" stroke-width="0.9"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      return '<line x1="2" y1="6.5" x2="' + n(w - 2) + '" y2="6.5" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        '<rect x="' + n(Math.max(4, mid - w * 0.14)) + '" y="2.5" width="' + n(Math.min(w - 8, w * 0.28)) + '" height="2.4" fill="' + c.ink + '"/>' +
        '<line x1="2" y1="4.5" x2="2" y2="8.5" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        '<line x1="' + n(w - 2) + '" y1="4.5" x2="' + n(w - 2) + '" y2="8.5" stroke="' + c.dim + '" stroke-width="0.8"/>';
    }
  };

  // =========================================================================
  // 33: Biển gỗ Gion — đóng dấu và viết mực trên thẻ gỗ, lỗ dây treo
  // =========================================================================
  KIT['33'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pad = 1, ih = Math.max(4, h - 2);
      var cut = Math.min(ih * 0.3, 6);
      var holeX = Math.min(8, w * 0.08), holeR = Math.min(ih * 0.2, 2.2);
      var tag = 'M' + n(pad + cut) + ' ' + n(pad) + ' H' + n(w - pad - cut) + ' L' + n(w - pad) + ' ' + n(pad + cut) +
        ' V' + n(h - pad - cut) + ' L' + n(w - pad - cut) + ' ' + n(h - pad) + ' H' + n(pad + cut) + ' L' + n(pad) + ' ' + n(h - pad - cut) + ' V' + n(pad + cut) + ' Z';
      var s = '<path d="' + tag + '" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.dim + '" stroke-width="1" opacity="0.65"/>' +
        '<line x1="' + n(holeX + 4) + '" y1="' + n(h * 0.32) + '" x2="' + n(w - 6) + '" y2="' + n(h * 0.32) + '" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.3"/>' +
        '<line x1="' + n(holeX + 4) + '" y1="' + n(h * 0.72) + '" x2="' + n(w - 6) + '" y2="' + n(h * 0.72) + '" stroke="' + c.dim + '" stroke-width="0.6" opacity="0.3"/>' +
        '<circle cx="' + n(holeX) + '" cy="' + n(h * 0.5) + '" r="' + n(holeR) + '" fill="none" stroke="' + c.dim + '" stroke-width="1"/>';
      if (p > 0.005) {
        var xStart = holeX + holeR + 3;
        var xEnd = cl(xStart + (w - xStart - 5) * p, xStart + 2, w - 5);
        var sw = Math.max(2, ih * 0.42);
        var brush = 'M' + n(xStart) + ' ' + n(h * 0.5 - sw * 0.42) +
          ' Q' + n((xStart + xEnd) * 0.5) + ' ' + n(h * 0.5 - sw * 0.58) + ' ' + n(xEnd) + ' ' + n(h * 0.5 - sw * 0.28) +
          ' L' + n(xEnd) + ' ' + n(h * 0.5 + sw * 0.36) +
          ' Q' + n((xStart + xEnd) * 0.5) + ' ' + n(h * 0.5 + sw * 0.52) + ' ' + n(xStart) + ' ' + n(h * 0.5 + sw * 0.42) + ' Z';
        var st = Math.min(ih * 0.62, 8);
        s += '<path d="' + brush + '" fill="' + c.ink + '" opacity="0.9"/>' +
          '<rect x="' + n(cl(xEnd - st * 0.5, xStart, w - st - 3)) + '" y="' + n(h * 0.5 - st * 0.5) + '" width="' + n(st) + '" height="' + n(st) + '" fill="' + c.acc + '"/>';
      }
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var cnt = 12, rIn = r * 0.69, rOut = r * 0.94;
      var step = Math.PI * 2 / cnt, gap = step * 0.14;
      var lit = Math.round(p * cnt);
      var dDim = '', dInk = '', dAcc = '', dHole = '';
      for (var i = 0; i < cnt; i++) {
        var a0 = -Math.PI / 2 + i * step + gap * 0.5, a1 = a0 + step - gap;
        var am = (a0 + a1) * 0.5;
        var wd = wedgeD(rIn, rOut, a0, a1);
        var hx = px(r * 0.90, am), hy = py(r * 0.90, am), hr = Math.min(r * 0.025, 2.2);
        dHole += 'M' + n(hx - hr) + ' ' + n(hy) + ' A' + n(hr) + ' ' + n(hr) + ' 0 1 0 ' + n(hx + hr) + ' ' + n(hy) + ' A' + n(hr) + ' ' + n(hr) + ' 0 1 0 ' + n(hx - hr) + ' ' + n(hy) + ' Z ';
        if (p > 0 && i < lit) {
          dInk += wd + ' ';
          if (i === lit - 1 || i % 4 === 0) {
            var sx = px(r * 0.78, am), sy = py(r * 0.78, am), sr = Math.min(r * 0.055, 4.5);
            dAcc += 'M' + n(sx - sr) + ' ' + n(sy - sr) + ' h' + n(sr * 2) + ' v' + n(sr * 2) + ' h' + n(-sr * 2) + ' Z ';
          }
        } else {
          dDim += wd + ' ';
        }
      }
      var s = '';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" fill-opacity="0.14" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.45"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.88" stroke="' + c.dim + '" stroke-width="0.8"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>';
      s += '<path d="' + dHole.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8" opacity="0.7"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(3, step * 0.72);
      var dTag = '', dInk = '', dAcc = '', dHole = '';
      for (var i = 0; i < m; i++) {
        var bh = Math.max(6, a[i] * (h - 2));
        var x = i * step + (step - bw) * 0.5;
        var yt = h - bh;
        dTag += kifudaD(x, yt, bw, bh, Math.min(bw * 0.25, 3)) + ' ';
        var hr = Math.min(bw * 0.14, 1.5);
        var hx = x + bw * 0.5, hy = yt + Math.min(bh * 0.2, 3.5);
        dHole += 'M' + n(hx - hr) + ' ' + n(hy) + ' A' + n(hr) + ' ' + n(hr) + ' 0 1 0 ' + n(hx + hr) + ' ' + n(hy) + ' A' + n(hr) + ' ' + n(hr) + ' 0 1 0 ' + n(hx - hr) + ' ' + n(hy) + ' Z ';
        dInk += 'M' + n(hx) + ' ' + n(hy + hr + 1.5) + ' V' + n(h - 2) + ' ';
        if (a[i] > 0.65) {
          var sq = Math.min(bw * 0.55, 4.5);
          dAcc += 'M' + n(hx - sq * 0.5) + ' ' + n(Math.min(h - sq - 1, hy + hr + 2)) + ' h' + n(sq) + ' v' + n(sq) + ' h' + n(-sq) + ' Z ';
        }
      }
      return '<path d="' + dTag.trim() + '" fill="' + c.dim + '" fill-opacity="0.22" stroke="' + c.dim + '" stroke-width="0.9"/>' +
        '<path d="' + dInk.trim() + '" stroke="' + c.ink + '" stroke-width="' + n(Math.max(1.2, bw * 0.28)) + '" stroke-linecap="round"/>' +
        '<path d="' + dHole.trim() + '" fill="none" stroke="' + c.dim + '" stroke-width="0.8"/>' +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 5, pts = [], d = '';
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var y = pad + (1 - a[i]) * (h - pad * 2);
        pts.push([x, y]);
        d += (i === 0 ? 'M' : ' L') + n(x) + ' ' + n(y);
      }
      var last = pts[m - 1];
      return '<line x1="2" y1="' + n(h * 0.28) + '" x2="' + n(w - 2) + '" y2="' + n(h * 0.28) + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.26"/>' +
        '<line x1="2" y1="' + n(h * 0.68) + '" x2="' + n(w - 2) + '" y2="' + n(h * 0.68) + '" stroke="' + c.dim + '" stroke-width="0.7" opacity="0.26"/>' +
        '<circle cx="4" cy="4" r="1.8" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>' +
        '<circle cx="' + n(w - 4) + '" cy="4" r="1.8" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.5"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="' + n(cl(last[0] - 3.5, 1, w - 8)) + '" y="' + n(cl(last[1] - 3.5, 1, h - 8)) + '" width="7" height="7" fill="' + c.acc + '"/>';
    },
    mark: function (on, s, c) {
      var kd = kifudaD(s * 0.18, s * 0.08, s * 0.64, s * 0.84, s * 0.14);
      var hole = '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.22) + '" r="' + n(s * 0.07) + '" fill="none" stroke="' + c.dim + '" stroke-width="1"/>';
      if (!on) {
        return '<path d="' + kd + '" fill="' + c.dim + '" fill-opacity="0.1" stroke="' + c.dim + '" stroke-width="1.1" opacity="0.62"/>' + hole;
      }
      return '<path d="' + kd + '" fill="' + c.dim + '" fill-opacity="0.22" stroke="' + c.ink + '" stroke-width="1.2"/>' + hole +
        '<path d="M' + n(s * 0.34) + ' ' + n(s * 0.44) + ' H' + n(s * 0.66) + ' M' + n(s * 0.5) + ' ' + n(s * 0.36) + ' V' + n(s * 0.78) + '" stroke="' + c.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<rect x="' + n(s * 0.56) + '" y="' + n(s * 0.62) + '" width="' + n(s * 0.2) + '" height="' + n(s * 0.2) + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var kd = kifudaD(s * 0.16, s * 0.08, s * 0.68, s * 0.84, s * 0.14);
      var hole = '<circle cx="' + n(s * 0.5) + '" cy="' + n(s * 0.22) + '" r="' + n(s * 0.065) + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>';
      if (!on && !today) {
        return '<path d="' + kd + '" fill="none" stroke="' + c.dim + '" stroke-width="0.9" opacity="0.4"/>' + hole;
      }
      if (on && !today) {
        return '<path d="' + kd + '" fill="' + c.dim + '" fill-opacity="0.22" stroke="' + c.ink + '" stroke-width="1.1"/>' + hole +
          '<line x1="' + n(s * 0.5) + '" y1="' + n(s * 0.36) + '" x2="' + n(s * 0.5) + '" y2="' + n(s * 0.8) + '" stroke="' + c.ink + '" stroke-width="2.4" stroke-linecap="round"/>';
      }
      if (!on && today) {
        return '<path d="' + kd + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' + hole +
          '<rect x="' + n(s * 0.36) + '" y="' + n(s * 0.44) + '" width="' + n(s * 0.28) + '" height="' + n(s * 0.28) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.2"/>';
      }
      return '<path d="' + kd + '" fill="' + c.ink + '" fill-opacity="0.18" stroke="' + c.ink + '" stroke-width="1.4"/>' + hole +
        '<rect x="' + n(s * 0.3) + '" y="' + n(s * 0.4) + '" width="' + n(s * 0.4) + '" height="' + n(s * 0.4) + '" fill="' + c.acc + '"/>' +
        '<line x1="' + n(s * 0.38) + '" y1="' + n(s * 0.6) + '" x2="' + n(s * 0.62) + '" y2="' + n(s * 0.6) + '" stroke="' + c.ink + '" stroke-width="1.1"/>';
    },
    disc: function (s, c) {
      var cx = s * 0.5, cy = s * 0.54, R = s * 0.40;
      return '<path d="M' + n(cx - R * 0.2) + ' ' + n(s * 0.14) + ' Q' + n(cx) + ' ' + n(s * 0.02) + ' ' + n(cx + R * 0.2) + ' ' + n(s * 0.14) + '" fill="none" stroke="' + c.acc + '" stroke-width="1.4"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R) + '" fill="' + c.dim + '" fill-opacity="0.2" stroke="' + c.ink + '" stroke-width="1.5"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy - R * 0.72) + '" r="' + n(R * 0.11) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.1"/>' +
        '<path d="M' + n(cx - R * 0.5) + ' ' + n(cy - R * 0.12) + ' Q' + n(cx) + ' ' + n(cy - R * 0.34) + ' ' + n(cx + R * 0.5) + ' ' + n(cy + R * 0.08) + ' Q' + n(cx + R * 0.1) + ' ' + n(cy + R * 0.44) + ' ' + n(cx - R * 0.42) + ' ' + n(cy + R * 0.26) + '" fill="none" stroke="' + c.ink + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<rect x="' + n(cx + R * 0.16) + '" y="' + n(cy + R * 0.16) + '" width="' + n(R * 0.36) + '" height="' + n(R * 0.36) + '" fill="' + c.acc + '"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5;
      return '<rect x="2" y="2" width="' + n(w - 4) + '" height="6" fill="' + c.dim + '" fill-opacity="0.16" stroke="' + c.dim + '" stroke-width="0.9"/>' +
        '<circle cx="7" cy="5" r="1.4" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>' +
        '<circle cx="' + n(w - 7) + '" cy="5" r="1.4" fill="none" stroke="' + c.dim + '" stroke-width="0.9"/>' +
        '<line x1="' + n(Math.max(12, mid - 24)) + '" y1="5" x2="' + n(Math.min(w - 12, mid + 24)) + '" y2="5" stroke="' + c.ink + '" stroke-width="1.6"/>' +
        '<rect x="' + n(mid - 2.5) + '" y="2.5" width="5" height="5" fill="' + c.acc + '"/>';
    }
  };

  // =========================================================================
  // 34: Băng VHS — điểm ảnh OSD của đầu băng: khối vuông, răng cưa
  // =========================================================================
  KIT['34'] = {
    bar: function (p, w, h, c) {
      p = p01(p);
      var pxSz = Math.max(3, Math.min(h - 3, 10));
      var step = pxSz + Math.max(2, Math.round(pxSz * 0.35));
      var brW = Math.max(3, Math.round(pxSz * 0.5));
      var usable = Math.max(step, w - brW * 2 - 4);
      var cnt = Math.max(5, Math.min(28, Math.floor(usable / step)));
      var xStart = (w - (cnt * step - (step - pxSz))) * 0.5;
      var y0 = Math.round((h - pxSz) * 0.5);
      var lit = Math.round(p * cnt);
      var dInk = '', dAcc = '', dDim = '';
      for (var i = 0; i < cnt; i++) {
        var bx = xStart + i * step;
        if (p > 0 && i < lit) {
          var jitter = i === lit - 1 ? 1 : 0;
          dInk += 'M' + n(bx) + ' ' + n(y0) + ' h' + n(pxSz) + ' v' + n(pxSz) + ' h' + n(-pxSz) + ' Z ';
          if (i === lit - 1 || i % 4 === 0) {
            dAcc += 'M' + n(Math.min(w - pxSz, bx + 1.5)) + ' ' + n(Math.min(h - pxSz, y0 + jitter)) + ' h' + n(pxSz) + ' v' + n(pxSz) + ' h' + n(-pxSz) + ' Z ';
          }
        } else {
          var ds = Math.max(2, pxSz * 0.4);
          var dy = (h - ds) * 0.5;
          dDim += 'M' + n(bx + (pxSz - ds) * 0.5) + ' ' + n(dy) + ' h' + n(ds) + ' v' + n(ds) + ' h' + n(-ds) + ' Z ';
        }
      }
      var br = 'M' + n(brW + 1) + ' 1 H1 V' + n(h - 1) + ' H' + n(brW + 1) +
        ' M' + n(w - brW - 1) + ' 1 H' + n(w - 1) + ' V' + n(h - 1) + ' H' + n(w - brW - 1);
      var s = '<path d="' + br + '" fill="none" stroke="' + c.dim + '" stroke-width="1.4" opacity="0.55"/>';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.34"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '" opacity="0.72"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '"/>';
      return s;
    },
    ring: function (p, r, c) {
      p = p01(p);
      var cnt = 24;
      var rMid = r * 0.81;
      var ps = Math.max(3, Math.min(r * 0.14, 11));
      var lit = Math.round(p * cnt);
      var dDim = '', dAcc = '', dInk = '';
      for (var i = 0; i < cnt; i++) {
        var a = -Math.PI / 2 + i * Math.PI * 2 / cnt;
        // Snap pixel blocks to coarse grid for authentic jagged OSD staircase
        var g = Math.max(2, ps * 0.55);
        var qx = Math.round(px(rMid, a) / g) * g;
        var qy = Math.round(py(rMid, a) / g) * g;
        // Keep strictly in [0.65r, 0.96r]
        var dist = Math.sqrt(qx * qx + qy * qy) || rMid;
        var minD = r * 0.66 + ps * 0.75, maxD = r * 0.95 - ps * 0.75;
        if (dist < minD) { qx = qx / dist * minD; qy = qy / dist * minD; }
        else if (dist > maxD) { qx = qx / dist * maxD; qy = qy / dist * maxD; }
        var sq = 'M' + n(qx - ps * 0.5) + ' ' + n(qy - ps * 0.5) + ' h' + n(ps) + ' v' + n(ps) + ' h' + n(-ps) + ' Z ';
        if (p > 0 && i < lit) {
          dInk += sq;
          if (i === lit - 1 || i % 5 === 0) {
            var gx = qx + px(ps * 0.25, a + Math.PI * 0.5), gy = qy + py(ps * 0.25, a + Math.PI * 0.5);
            dAcc += 'M' + n(gx - ps * 0.5) + ' ' + n(gy - ps * 0.5) + ' h' + n(ps) + ' v' + n(ps) + ' h' + n(-ps) + ' Z ';
          }
        } else {
          var ds = ps * 0.5;
          dDim += 'M' + n(qx - ds * 0.5) + ' ' + n(qy - ds * 0.5) + ' h' + n(ds) + ' v' + n(ds) + ' h' + n(-ds) + ' Z ';
        }
      }
      var s = '';
      if (dDim) s += '<path d="' + dDim.trim() + '" fill="' + c.dim + '" opacity="0.32"/>';
      if (dAcc) s += '<path d="' + dAcc.trim() + '" fill="' + c.acc + '" opacity="0.72"/>';
      if (dInk) s += '<path d="' + dInk.trim() + '" fill="' + c.ink + '"/>';
      return s;
    },
    wave: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var step = w / m, bw = Math.max(2, Math.floor(step * 0.72));
      var brickH = Math.max(2.5, Math.min(5, h / 8));
      var gapY = 1.2;
      var dInk = '', dAcc = '';
      for (var i = 0; i < m; i++) {
        var rows = Math.max(1, Math.round(a[i] * Math.floor(h / (brickH + gapY))));
        var x = Math.round(i * step + (step - bw) * 0.5);
        for (var k = 0; k < rows; k++) {
          var y = h - (k + 1) * (brickH + gapY) + gapY;
          if (y < 0) break;
          var br = 'M' + n(x) + ' ' + n(y) + ' h' + n(bw) + ' v' + n(brickH) + ' h' + n(-bw) + ' Z ';
          if (k === rows - 1 && a[i] > 0.65) dAcc += br;
          else dInk += br;
        }
      }
      return (dInk ? '<path d="' + dInk.trim() + '" fill="' + c.ink + '" opacity="0.9"/>' : '') +
        (dAcc ? '<path d="' + dAcc.trim() + '" fill="' + c.acc + '"/>' : '');
    },
    line: function (v, w, h, c) {
      var a = arr(v), m = a.length;
      var pad = 3, pts = [];
      for (var i = 0; i < m; i++) {
        var x = m === 1 ? w * 0.5 : pad + (w - pad * 2) * i / (m - 1);
        var qy = Math.round((pad + (1 - a[i]) * (h - pad * 2)) / 3) * 3;
        pts.push([x, cl(qy, pad, h - pad)]);
      }
      var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
      var dGhost = 'M' + n(Math.min(w - 1, pts[0][0] + 1.8)) + ' ' + n(pts[0][1]);
      for (var j = 1; j < m; j++) {
        var xm = (pts[j - 1][0] + pts[j][0]) * 0.5;
        d += ' H' + n(xm) + ' V' + n(pts[j][1]) + ' H' + n(pts[j][0]);
        dGhost += ' H' + n(Math.min(w - 1, xm + 1.8)) + ' V' + n(pts[j][1]) + ' H' + n(Math.min(w - 1, pts[j][0] + 1.8));
      }
      var idxs = sampleIdx(m, 8), sqs = '';
      for (var k = 0; k < idxs.length; k++) {
        var pt0 = pts[idxs[k]];
        sqs += 'M' + n(pt0[0] - 2) + ' ' + n(pt0[1] - 2) + ' h4 v4 h-4 Z ';
      }
      return '<path d="' + dGhost + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6" opacity="0.58"/>' +
        '<path d="' + d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.8"/>' +
        '<path d="' + sqs.trim() + '" fill="' + c.ink + '"/>';
    },
    mark: function (on, s, c) {
      var u = s / 8;
      if (!on) {
        return '<rect x="' + n(u) + '" y="' + n(u) + '" width="' + n(u * 6) + '" height="' + n(u * 6) + '" fill="none" stroke="' + c.dim + '" stroke-width="' + n(Math.max(1.2, u * 0.5)) + '" opacity="0.6"/>' +
          '<rect x="' + n(u * 3.5) + '" y="' + n(u * 3.5) + '" width="' + n(u) + '" height="' + n(u) + '" fill="' + c.dim + '" opacity="0.45"/>';
      }
      // Jagged staircase pixel checkmark + chroma shift
      var pxChk = 'M' + n(u * 1.5) + ' ' + n(u * 4.5) + ' h' + n(u) + ' v' + n(u) + ' h' + n(u) + ' v' + n(u) + ' h' + n(u) + ' v' + n(-u) + ' h' + n(u) + ' v' + n(-u) + ' h' + n(u) + ' v' + n(-u) + ' h' + n(u) + ' v' + n(-u) + ' h' + n(-u) + ' v' + n(u) + ' h' + n(-u) + ' v' + n(u) + ' h' + n(-u) + ' v' + n(u) + ' h' + n(-u) + ' v' + n(-u) + ' h' + n(-u) + ' Z';
      return '<rect x="' + n(u * 1.4) + '" y="' + n(u) + '" width="' + n(u * 6) + '" height="' + n(u * 6) + '" fill="none" stroke="' + c.acc + '" stroke-width="' + n(Math.max(1.2, u * 0.5)) + '" opacity="0.65"/>' +
        '<rect x="' + n(u) + '" y="' + n(u) + '" width="' + n(u * 6) + '" height="' + n(u * 6) + '" fill="none" stroke="' + c.ink + '" stroke-width="' + n(Math.max(1.2, u * 0.5)) + '"/>' +
        '<path d="' + pxChk + '" fill="' + c.acc + '"/>';
    },
    cell: function (on, today, s, c) {
      var u = s / 8;
      var br = 'M' + n(u * 2.5) + ' ' + n(u * 0.8) + ' H' + n(u * 0.8) + ' V' + n(u * 7.2) + ' H' + n(u * 2.5) +
        ' M' + n(u * 5.5) + ' ' + n(u * 0.8) + ' H' + n(u * 7.2) + ' V' + n(u * 7.2) + ' H' + n(u * 5.5);
      if (!on && !today) {
        return '<rect x="' + n(u * 3) + '" y="' + n(u * 3) + '" width="' + n(u * 2) + '" height="' + n(u * 2) + '" fill="' + c.dim + '" opacity="0.38"/>';
      }
      if (on && !today) {
        return '<rect x="' + n(u * 2) + '" y="' + n(u * 2) + '" width="' + n(u * 4) + '" height="' + n(u * 4) + '" fill="' + c.ink + '"/>' +
          '<rect x="' + n(u * 1.2) + '" y="' + n(u * 3) + '" width="' + n(u * 5.6) + '" height="' + n(u * 2) + '" fill="' + c.ink + '"/>' +
          '<rect x="' + n(u * 3) + '" y="' + n(u * 1.2) + '" width="' + n(u * 2) + '" height="' + n(u * 5.6) + '" fill="' + c.ink + '"/>';
      }
      if (!on && today) {
        return '<path d="' + br + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
          '<rect x="' + n(u * 2.8) + '" y="' + n(u * 2.8) + '" width="' + n(u * 2.4) + '" height="' + n(u * 2.4) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.2"/>';
      }
      return '<path d="' + br + '" fill="none" stroke="' + c.acc + '" stroke-width="1.6"/>' +
        '<rect x="' + n(u * 2.6) + '" y="' + n(u * 2.2) + '" width="' + n(u * 3.6) + '" height="' + n(u * 3.6) + '" fill="' + c.acc + '" opacity="0.72"/>' +
        '<rect x="' + n(u * 2) + '" y="' + n(u * 2.2) + '" width="' + n(u * 3.6) + '" height="' + n(u * 3.6) + '" fill="' + c.ink + '"/>';
    },
    disc: function (s, c) {
      var u = s / 12;
      // Pixelated staircase circle ring + cassette reel teeth + VHS tracking bars
      var ring = 'M' + n(u * 4) + ' ' + n(u) + ' H' + n(u * 8) + ' V' + n(u * 2) + ' H' + n(u * 10) + ' V' + n(u * 4) + ' H' + n(u * 11) +
        ' V' + n(u * 8) + ' H' + n(u * 10) + ' V' + n(u * 10) + ' H' + n(u * 8) + ' V' + n(u * 11) + ' H' + n(u * 4) + ' V' + n(u * 10) +
        ' H' + n(u * 2) + ' V' + n(u * 8) + ' H' + n(u) + ' V' + n(u * 4) + ' H' + n(u * 2) + ' V' + n(u * 2) + ' H' + n(u * 4) + ' Z';
      var hub = 'M' + n(u * 4.5) + ' ' + n(u * 4.5) + ' h' + n(u * 3) + ' v' + n(u * 3) + ' h' + n(-u * 3) + ' Z ' +
        'M' + n(u * 5.5) + ' ' + n(u * 3) + ' h' + n(u) + ' v' + n(u * 1.5) + ' h' + n(-u) + ' Z ' +
        'M' + n(u * 5.5) + ' ' + n(u * 7.5) + ' h' + n(u) + ' v' + n(u * 1.5) + ' h' + n(-u) + ' Z ' +
        'M' + n(u * 3) + ' ' + n(u * 5.5) + ' h' + n(u * 1.5) + ' v' + n(u) + ' h' + n(-u * 1.5) + ' Z ' +
        'M' + n(u * 7.5) + ' ' + n(u * 5.5) + ' h' + n(u * 1.5) + ' v' + n(u) + ' h' + n(-u * 1.5) + ' Z';
      return '<path d="' + ring + '" fill="none" stroke="' + c.acc + '" stroke-width="' + n(Math.max(1.2, u * 0.5)) + '" opacity="0.45" transform="translate(' + n(u * 0.4) + ',0)"/>' +
        '<path d="' + ring + '" fill="' + c.dim + '" fill-opacity="0.14" stroke="' + c.ink + '" stroke-width="' + n(Math.max(1.2, u * 0.5)) + '"/>' +
        '<path d="' + hub + '" fill="' + c.acc + '"/>' +
        '<rect x="' + n(u * 5.2) + '" y="' + n(u * 5.2) + '" width="' + n(u * 1.6) + '" height="' + n(u * 1.6) + '" fill="' + c.ink + '"/>' +
        '<rect x="' + n(u * 1.5) + '" y="' + n(u * 8.6) + '" width="' + n(u * 9) + '" height="' + n(u * 0.6) + '" fill="' + c.ink + '" opacity="0.5"/>';
    },
    sep: function (w, c) {
      var mid = w * 0.5, d = '';
      var cnt = Math.min(28, Math.floor((w - 8) / 8));
      var x0 = (w - cnt * 8) * 0.5;
      for (var i = 0; i < cnt; i++) {
        var x = x0 + i * 8;
        var y = (i === Math.floor(cnt / 2) || i === Math.floor(cnt / 2) - 1) ? 2 : 4;
        d += 'M' + n(x) + ' ' + y + ' h4 v2 h-4 Z ';
      }
      return '<path d="' + d.trim() + '" fill="' + c.dim + '" opacity="0.65"/>' +
        '<rect x="' + n(mid - 3) + '" y="2" width="6" height="6" fill="' + c.acc + '" opacity="0.72"/>' +
        '<rect x="' + n(mid - 5) + '" y="2" width="6" height="6" fill="' + c.ink + '"/>';
    }
  };
})();
