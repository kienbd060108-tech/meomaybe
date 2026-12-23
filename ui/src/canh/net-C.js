// @ts-nocheck
// Made by tools/canh-port.py. Change design/mau50 instead.
import{KIT}from'./kit.js';
(() => {
  const PI = Math.PI;
  const TAU = PI * 2;
  const cl = (v, a = 0, b = 1) => {
    const n = Number(v);
    return Number.isFinite(n) ? (n < a ? a : n > b ? b : n) : a;
  };
  const f = (n) => (Number.isFinite(n) ? +n.toFixed(2) : 0);
  const hsh = (i, s = 1) => {
    const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const normV = (v) => (Array.isArray(v) && v.length ? v.map((x) => cl(x)) : [0]);
  const gx = (i, n, w, pad = 0) => (n <= 1 ? w * 0.5 : pad + (i / (n - 1)) * (w - pad * 2));
  const gy = (val, h, pad = 0) => pad + (1 - cl(val)) * (h - pad * 2);

  // Compound path fragment builders
  const pRect = (x, y, w, h) =>
    w > 0 && h > 0 ? `M${f(x)},${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z` : '';
  const pDot = (cx, cy, r) =>
    r > 0 ? `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1,0 ${f(r * 2)},0a${f(r)},${f(r)} 0 1,0 ${f(-r * 2)},0` : '';
  const pLine = (x1, y1, x2, y2) => `M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}`;
  const pStar4 = (cx, cy, r) =>
    `M${f(cx)},${f(cy - r)}Q${f(cx)},${f(cy)} ${f(cx + r)},${f(cy)}Q${f(cx)},${f(cy)} ${f(cx)},${f(cy + r)}Q${f(cx)},${f(cy)} ${f(cx - r)},${f(cy)}Q${f(cx)},${f(cy)} ${f(cx)},${f(cy - r)}Z`;

  // Safe circular arc from a0 to a1 (clockwise), splitting full circles cleanly
  const arcD = (r, a0, a1) => {
    const da = a1 - a0;
    if (Math.abs(da) < 0.002) return '';
    if (Math.abs(da) >= TAU - 0.004) {
      const am = a0 + PI;
      const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
      const xm = Math.cos(am) * r, ym = Math.sin(am) * r;
      return `M${f(x0)},${f(y0)}A${f(r)},${f(r)} 0 1,1 ${f(xm)},${f(ym)}A${f(r)},${f(r)} 0 1,1 ${f(x0)},${f(y0)}`;
    }
    const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
    const x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r;
    const lg = da > PI ? 1 : 0;
    return `M${f(x0)},${f(y0)}A${f(r)},${f(r)} 0 ${lg},1 ${f(x1)},${f(y1)}`;
  };

  // Annular wedge segment strictly between rIn and rOut
  const wedgeD = (rIn, rOut, a0, a1) => {
    const da = a1 - a0;
    if (da <= 0.002) return '';
    const lg = da > PI ? 1 : 0;
    const ox0 = Math.cos(a0) * rOut, oy0 = Math.sin(a0) * rOut;
    const ox1 = Math.cos(a1) * rOut, oy1 = Math.sin(a1) * rOut;
    const ix1 = Math.cos(a1) * rIn, iy1 = Math.sin(a1) * rIn;
    const ix0 = Math.cos(a0) * rIn, iy0 = Math.sin(a0) * rIn;
    return `M${f(ox0)},${f(oy0)}A${f(rOut)},${f(rOut)} 0 ${lg},1 ${f(ox1)},${f(oy1)}L${f(ix1)},${f(iy1)}A${f(rIn)},${f(rIn)} 0 ${lg},0 ${f(ix0)},${f(iy0)}Z`;
  };

  // Rotated ellipse as path (cx, cy, rx, ry, deg, a0..a1)
  const rotEllArc = (cx, cy, rx, ry, deg, a0 = 0, a1 = TAU, steps = 28) => {
    const rad = (deg * PI) / 180;
    const ca = Math.cos(rad), sa = Math.sin(rad);
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const t = a0 + ((a1 - a0) * i) / steps;
      const lx = Math.cos(t) * rx, ly = Math.sin(t) * ry;
      const x = cx + lx * ca - ly * sa;
      const y = cy + lx * sa + ly * ca;
      d += (i === 0 ? 'M' : 'L') + `${f(x)},${f(y)}`;
    }
    if (Math.abs(a1 - a0 - TAU) < 0.01) d += 'Z';
    return d;
  };

  // Smooth cubic polyline through points
  const smoothD = (pts, tension = 0.25) => {
    if (!pts.length) return '';
    if (pts.length === 1) return pDot(pts[0][0], pts[0][1], 1);
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1x = p1[0] + (p2[0] - p0[0]) * tension;
      const c1y = p1[1] + (p2[1] - p0[1]) * tension;
      const c2x = p2[0] - (p3[0] - p1[0]) * tension;
      const c2y = p2[1] - (p3[1] - p1[1]) * tension;
      d += `C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  };

  // Helper: small perched bird silhouette sitting at (x, y) facing dir (+1 or -1)
  const pBird = (x, y, sc, dir = 1) => {
    const k = sc;
    const d = dir;
    return `M${f(x - 2.2 * k * d)},${f(y)}Q${f(x - 0.5 * k * d)},${f(y - 2.6 * k)} ${f(x + 1.4 * k * d)},${f(y - 2.1 * k)}Q${f(x + 2.3 * k * d)},${f(y - 2.7 * k)} ${f(x + 2.8 * k * d)},${f(y - 1.9 * k)}L${f(x + 3.6 * k * d)},${f(y - 1.7 * k)}L${f(x + 2.7 * k * d)},${f(y - 1.2 * k)}Q${f(x + 2.0 * k * d)},${f(y + 0.1 * k)} ${f(x + 0.2 * k * d)},${f(y + 0.1 * k)}L${f(x - 3.3 * k * d)},${f(y + 0.9 * k)}Z`;
  };

  // Helper: small rotated bootprint (sole + heel) at (cx, cy), scale sc, angle rad
  const pBoot = (cx, cy, sc, ang) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const pt = (lx, ly) => `${f(cx + lx * ca - ly * sa)},${f(cy + lx * sa + ly * ca)}`;
    // Forefoot rounded polygon + separate heel pad
    const sole = `M${pt(0.2 * sc, -1.6 * sc)}L${pt(2.6 * sc, -1.7 * sc)}Q${pt(3.9 * sc, 0)} ${pt(2.5 * sc, 1.7 * sc)}L${pt(0.2 * sc, 1.4 * sc)}Q${pt(-0.3 * sc, 0)} ${pt(0.2 * sc, -1.6 * sc)}Z`;
    const heel = `M${pt(-0.7 * sc, -1.3 * sc)}L${pt(-2.5 * sc, -1.3 * sc)}Q${pt(-3.3 * sc, 0)} ${pt(-2.5 * sc, 1.3 * sc)}L${pt(-0.7 * sc, 1.2 * sc)}Z`;
    return sole + heel;
  };

  // Helper: small 1960s rocket silhouette pointing along angle `ang` (0 = right, -PI/2 = up)
  const pRocket = (cx, cy, sc, ang) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const pt = (lx, ly) => `${f(cx + lx * ca - ly * sa)},${f(cy + lx * sa + ly * ca)}`;
    const body = `M${pt(3.8 * sc, 0)}Q${pt(1.6 * sc, -1.5 * sc)} ${pt(-1.8 * sc, -1.3 * sc)}L${pt(-2.6 * sc, -0.9 * sc)}L${pt(-2.6 * sc, 0.9 * sc)}L${pt(-1.8 * sc, 1.3 * sc)}Q${pt(1.6 * sc, 1.5 * sc)} ${pt(3.8 * sc, 0)}Z`;
    const fins = `M${pt(-0.8 * sc, -1.2 * sc)}L${pt(-3.1 * sc, -2.5 * sc)}L${pt(-2.4 * sc, -0.9 * sc)}ZM${pt(-0.8 * sc, 1.2 * sc)}L${pt(-3.1 * sc, 2.5 * sc)}L${pt(-2.4 * sc, 0.9 * sc)}Z`;
    return { body, fins };
  };

  // =========================================================================
  // 35 — Quảng cáo phai: quảng cáo vẽ tay phai trên gạch, bong theo mạch gạch
  // =========================================================================
  KIT['35'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const rows = h >= 14 ? 2 : 1;
      const gap = Math.max(1.2, Math.min(2.2, h * 0.1));
      const rh = (h - gap * (rows + 1)) / rows;
      const bw = Math.max(14, Math.min(28, w / 10));
      let bg = '', ink = '', acc = '', chip = '';
      for (let r = 0; r < rows; r++) {
        const y = gap + r * (rh + gap);
        const off = r % 2 ? bw * 0.5 : 0;
        for (let i = -1; i * bw + off < w; i++) {
          const x0 = Math.max(gap, i * bw + off + gap * 0.5);
          const x1 = Math.min(w - gap, (i + 1) * bw + off - gap * 0.5);
          const tw = x1 - x0;
          if (tw < 2) continue;
          const mid = (x0 + x1) * 0.5 / w;
          const fl = hsh(i + r * 31, 35);
          if (mid <= p) {
            // Paint flakes along mortar corners near frontier
            const edge = p - mid < 0.08 ? 0.35 + fl * 0.45 : 0;
            const cut = edge * Math.min(tw * 0.35, rh * 0.45);
            const path = cut > 0.6
              ? `M${f(x0)},${f(y)}H${f(x1 - cut)}L${f(x1)},${f(y + cut)}V${f(y + rh)}H${f(x0)}Z`
              : pRect(x0, y, tw, rh);
            if (fl > 0.62) acc += path;
            else ink += path;
            if (fl > 0.45) chip += pRect(x0 + tw * 0.12, y + rh * 0.72, tw * 0.25, Math.max(0.8, rh * 0.18));
          } else {
            bg += pRect(x0, y, tw, rh);
          }
        }
      }
      return `<path d="${bg}" fill="${c.dim}" fill-opacity="0.2" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="0.7"/>` +
        `<path d="${ink}" fill="${c.ink}" fill-opacity="0.88"/>` +
        `<path d="${acc}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<path d="${chip}" fill="${c.dim}" fill-opacity="0.4"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const r0 = r * 0.66, r1 = r * 0.805, r2 = r * 0.835, r3 = r * 0.965;
      const n = 16;
      const mg = 0.04;
      let bg = '', ink = '', acc = '';
      const courses = [[r0, r1, 0], [r2, r3, 0.5]];
      for (let k = 0; k < 2; k++) {
        const [ri, ro, stg] = courses[k];
        for (let i = 0; i < n; i++) {
          const t0 = (i + stg) / n;
          const t1 = (i + 1 + stg) / n;
          const a0 = -PI / 2 + t0 * TAU + mg;
          const a1 = -PI / 2 + t1 * TAU - mg;
          const frac = ((i + 0.5 + stg) % n) / n;
          const seg = wedgeD(ri, ro, a0, a1);
          if (frac <= p && p > 0.005) {
            if (hsh(i + k * 23, 35) > 0.58) acc += seg;
            else ink += seg;
          } else {
            bg += seg;
          }
        }
      }
      return `<path d="${bg}" fill="${c.dim}" fill-opacity="0.18" stroke="${c.dim}" stroke-opacity="0.3" stroke-width="0.7"/>` +
        `<path d="${ink}" fill="${c.ink}" fill-opacity="0.88"/>` +
        `<path d="${acc}" fill="${c.acc}" fill-opacity="0.9"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const bw = w / n;
      const gap = Math.max(1, bw * 0.14);
      const courseH = Math.max(4, h / 6);
      let bg = '', ink = '', acc = '', mortar = '';
      for (let i = 0; i < n; i++) {
        const x = i * bw + gap * 0.5;
        const cw = Math.max(1.5, bw - gap);
        const bh = Math.max(2, arr[i] * (h - 2));
        const yTop = h - bh;
        bg += pRect(x, h - Math.max(2, h * 0.08), cw, Math.max(2, h * 0.08));
        // Split each column into mortar-separated bricks
        for (let y = h; y > yTop + 0.5; y -= courseH) {
          const by0 = Math.max(yTop, y - courseH + 1);
          const by1 = y - 0.8;
          if (by1 - by0 < 0.8) continue;
          const fl = hsh(i * 11 + Math.round(y), 35);
          const isTop = by0 <= yTop + 1;
          const chip = isTop && fl > 0.5 ? Math.min(cw * 0.25, (by1 - by0) * 0.45) : 0;
          const bPath = chip > 0.5
            ? `M${f(x)},${f(by0 + chip)}L${f(x + chip)},${f(by0)}H${f(x + cw)}V${f(by1)}H${f(x)}Z`
            : pRect(x, by0, cw, by1 - by0);
          if (isTop || fl > 0.68) acc += bPath;
          else ink += bPath;
        }
      }
      for (let y = h - courseH; y > 2; y -= courseH) mortar += pLine(0, y, w, y);
      return `<path d="${bg}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<path d="${ink}" fill="${c.ink}" fill-opacity="0.86"/>` +
        `<path d="${acc}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<path d="${mortar}" stroke="${c.dim}" stroke-opacity="0.2" stroke-width="0.6" stroke-dasharray="3,2"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(4, h * 0.1);
      let grid = '', main = '', ghost = '', stamps = '';
      for (let r = 1; r <= 3; r++) {
        const y = (h * r) / 4;
        grid += pLine(0, y, w, y);
      }
      for (let i = 0; i < n; i++) {
        const x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        const jit = (hsh(i, 35) - 0.5) * 1.4;
        main += (i === 0 ? 'M' : 'L') + `${f(x)},${f(y)}`;
        ghost += (i === 0 ? 'M' : 'L') + `${f(x)},${f(cl(y + 2 + jit, 0, h))}`;
        if (i % Math.max(1, Math.floor(n / 8)) === 0 || i === n - 1) {
          stamps += pRect(cl(x - 2.5, 0, w - 5), cl(y - 1.5, 0, h - 3), 5, 3);
        }
      }
      return `<path d="${grid}" stroke="${c.dim}" stroke-opacity="0.2" stroke-width="0.8" stroke-dasharray="10,4"/>` +
        `<path d="${ghost}" fill="none" stroke="${c.acc}" stroke-opacity="0.42" stroke-width="2.6" stroke-dasharray="7,2"/>` +
        `<path d="${main}" fill="none" stroke="${c.ink}" stroke-width="1.8" stroke-linecap="square"/>` +
        `<path d="${stamps}" fill="${c.acc}" fill-opacity="0.9"/>`;
    },
    mark(on, s, c) {
      const g = s * 0.08, rh = (s - g * 3) * 0.5;
      const bricks = pRect(g, g, s * 0.48, rh) + pRect(g + s * 0.53, g, s - g * 2 - s * 0.53, rh) +
        pRect(g, g * 2 + rh, s * 0.3, rh) + pRect(g + s * 0.35, g * 2 + rh, s - g * 2 - s * 0.35, rh);
      if (!on) {
        return `<path d="${bricks}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="${f(Math.max(0.8, s * 0.04))}"/>`;
      }
      return `<path d="${bricks}" fill="${c.ink}" fill-opacity="0.28" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="0.7"/>` +
        `<path d="M${f(s * 0.2)},${f(s * 0.54)}L${f(s * 0.42)},${f(s * 0.76)}L${f(s * 0.82)},${f(s * 0.26)}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.14)}" stroke-linecap="square" stroke-linejoin="miter"/>` +
        `<path d="M${f(s * 0.22)},${f(s * 0.52)}L${f(s * 0.42)},${f(s * 0.72)}L${f(s * 0.8)},${f(s * 0.25)}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.05)}" stroke-dasharray="3,1.5"/>`;
    },
    cell(on, today, s, c) {
      const m = s * 0.1, iw = s - m * 2, rh = (iw - m * 0.6) * 0.5;
      const b1 = pRect(m, m, iw * 0.56, rh) + pRect(m + iw * 0.64, m, iw * 0.36, rh);
      const b2 = pRect(m, m + rh + m * 0.6, iw * 0.36, rh) + pRect(m + iw * 0.44, m + rh + m * 0.6, iw * 0.56, rh);
      const corners = `M${f(s * 0.04)},${f(s * 0.28)}V${f(s * 0.04)}H${f(s * 0.28)}M${f(s * 0.72)},${f(s * 0.04)}H${f(s * 0.96)}V${f(s * 0.28)}M${f(s * 0.96)},${f(s * 0.72)}V${f(s * 0.96)}H${f(s * 0.72)}M${f(s * 0.28)},${f(s * 0.96)}H${f(s * 0.04)}V${f(s * 0.72)}`;
      let out = '';
      if (on) {
        out += `<path d="${b1}" fill="${c.ink}" fill-opacity="0.9"/>` +
          `<path d="${b2}" fill="${c.acc}" fill-opacity="0.88"/>`;
      } else {
        out += `<path d="${b1 + b2}" fill="${c.dim}" fill-opacity="0.18" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="0.7"/>`;
      }
      if (today) {
        out += `<path d="${corners}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.08))}" stroke-linecap="square"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      let mortar = '';
      for (let i = 1; i <= 4; i++) {
        const y = s * (0.18 + i * 0.14);
        const dy = Math.abs(y - cy);
        if (dy < r) {
          const dx = Math.sqrt(r * r - dy * dy);
          mortar += pLine(cx - dx, y, cx + dx, y);
        }
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.22" stroke="${c.ink}" stroke-width="${f(s * 0.05)}" stroke-dasharray="${f(s * 0.35)},${f(s * 0.06)}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.68)}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.07)}" stroke-dasharray="${f(s * 0.28)},${f(s * 0.05)}"/>` +
        `<path d="${mortar}" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="${f(Math.max(0.8, s * 0.025))}"/>` +
        `<path d="${pStar4(cx, cy, r * 0.32)}" fill="${c.ink}" fill-opacity="0.92"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.1)}" fill="${c.acc}"/>`;
    },
    sep(w, c) {
      const bw = Math.max(12, Math.min(26, w / 12));
      let d1 = '', d2 = '';
      for (let x = 2, i = 0; x < w - 4; x += bw + 3, i++) {
        const tw = Math.min(bw, w - 2 - x);
        const dist = Math.abs((x + tw * 0.5) / w - 0.5);
        if (dist < 0.22) d2 += pRect(x, 2, tw, 4);
        else d1 += pRect(x, 3, tw, 3);
      }
      return `<path d="${d1}" fill="${c.dim}" fill-opacity="0.38"/>` +
        `<path d="${d2}" fill="${c.acc}" fill-opacity="0.88"/>` +
        `<line x1="0" y1="8.5" x2="${f(w)}" y2="8.5" stroke="${c.ink}" stroke-opacity="0.35" stroke-width="0.8" stroke-dasharray="8,4"/>`;
    }
  };

  // =========================================================================
  // 36 — Tiệm góc phố: chữ biển hiệu cửa tiệm Nhật, ống đèn viền
  // =========================================================================
  KIT['36'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const pad = 1.5, iw = w - pad * 2, ih = h - pad * 2;
      const rx = Math.min(4, ih * 0.35);
      const segs = Math.max(6, Math.min(16, Math.round(iw / 18)));
      const gap = 2.5, sw = (iw - 6 - gap * (segs - 1)) / segs;
      let lit = '', core = '', dim = '';
      for (let i = 0; i < segs; i++) {
        const x = pad + 3 + i * (sw + gap);
        const frac = (i + 0.5) / segs;
        if (frac <= p && p > 0.005) {
          lit += pRect(x, pad + 2.5, sw, Math.max(1.5, ih - 5));
          core += pRect(x + sw * 0.2, pad + ih * 0.38, sw * 0.6, Math.max(1, ih * 0.24));
        } else {
          dim += pRect(x, pad + 2.5, sw, Math.max(1.5, ih - 5));
        }
      }
      // Outer neon tube border with electrode gap on right side
      const border = `M${f(pad + rx)},${f(pad)}H${f(w - pad - rx)}Q${f(w - pad)},${f(pad)} ${f(w - pad)},${f(pad + rx)}V${f(h * 0.36)}M${f(w - pad)},${f(h * 0.64)}V${f(h - pad - rx)}Q${f(w - pad)},${f(h - pad)} ${f(w - pad - rx)},${f(h - pad)}H${f(pad + rx)}Q${f(pad)},${f(h - pad)} ${f(pad)},${f(h - pad - rx)}V${f(pad + rx)}Q${f(pad)},${f(pad)} ${f(pad + rx)},${f(pad)}`;
      return `<path d="${border}" fill="none" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.2"/>` +
        `<path d="${dim}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="0.6"/>` +
        `<path d="${lit}" fill="${c.acc}" fill-opacity="0.88"/>` +
        `<path d="${core}" fill="${c.ink}" fill-opacity="0.95"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const rMid = r * 0.81, rIn = r * 0.72, rOut = r * 0.91;
      const segs = 12;
      let off = '', on = '', fil = '';
      for (let i = 0; i < segs; i++) {
        const a0 = -PI / 2 + (i / segs) * TAU + 0.06;
        const a1 = -PI / 2 + ((i + 1) / segs) * TAU - 0.06;
        const frac = (i + 0.5) / segs;
        if (frac <= p && p > 0.005) {
          on += wedgeD(rIn, rOut, a0, a1);
          fil += arcD(rMid, a0 + 0.03, a1 - 0.03);
        } else {
          off += wedgeD(rIn, rOut, a0, a1);
        }
      }
      // Outer neon frame rail with 4 electrode breaks
      let rail = '';
      for (let k = 0; k < 4; k++) {
        const a0 = -PI / 2 + (k * PI) / 2 + 0.08;
        const a1 = -PI / 2 + ((k + 1) * PI) / 2 - 0.08;
        rail += arcD(r * 0.96, a0, a1) + arcD(r * 0.66, a0, a1);
      }
      return `<path d="${rail}" fill="none" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.1"/>` +
        `<path d="${off}" fill="${c.dim}" fill-opacity="0.15"/>` +
        `<path d="${on}" fill="${c.acc}" fill-opacity="0.85"/>` +
        `<path d="${fil}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.5, r * 0.045))}" stroke-linecap="round"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const bw = w / n;
      const gap = Math.max(1.2, bw * 0.22);
      let boxes = '', bright = '', caps = '';
      for (let i = 0; i < n; i++) {
        const x = i * bw + gap * 0.5;
        const cw = Math.max(1.6, bw - gap);
        const bh = Math.max(3, arr[i] * (h - 3));
        const y = h - bh;
        boxes += pRect(x, y + 1.5, cw, Math.max(1, bh - 1.5));
        if (arr[i] > 0.45) {
          bright += pRect(x + cw * 0.25, y + 3, Math.max(0.8, cw * 0.5), Math.max(1, bh - 4.5));
        }
        caps += pLine(x, y, x + cw, y);
      }
      return `<path d="${boxes}" fill="${c.acc}" fill-opacity="0.32" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="0.8"/>` +
        `<path d="${bright}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<path d="${caps}" stroke="${c.ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(4, h * 0.12);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const d = smoothD(pts, 0.18);
      let clamps = '';
      for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 6))) {
        clamps += pLine(pts[i][0], cl(pts[i][1] - 3, 0, h), pts[i][0], cl(pts[i][1] + 3, 0, h));
      }
      return `<path d="${d}" fill="none" stroke="${c.acc}" stroke-opacity="0.32" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="${c.acc}" stroke-opacity="0.9" stroke-width="2" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="${c.ink}" stroke-width="0.9" stroke-linecap="round"/>` +
        `<path d="${clamps}" stroke="${c.dim}" stroke-width="1.2"/>`;
    },
    mark(on, s, c) {
      const p = s * 0.14;
      const hangers = pLine(s * 0.3, s * 0.04, s * 0.3, p) + pLine(s * 0.7, s * 0.04, s * 0.7, p);
      if (!on) {
        return `<path d="${hangers}" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1"/>` +
          `<rect x="${f(p)}" y="${f(p)}" width="${f(s - p * 2)}" height="${f(s - p * 1.6)}" rx="${f(s * 0.08)}" fill="${c.dim}" fill-opacity="0.14" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.1"/>`;
      }
      return `<path d="${hangers}" stroke="${c.ink}" stroke-width="1.2"/>` +
        `<rect x="${f(p)}" y="${f(p)}" width="${f(s - p * 2)}" height="${f(s - p * 1.6)}" rx="${f(s * 0.08)}" fill="${c.acc}" fill-opacity="0.88" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, s * 0.06))}"/>` +
        `<path d="M${f(s * 0.32)},${f(s * 0.38)}H${f(s * 0.68)}M${f(s * 0.5)},${f(s * 0.32)}V${f(s * 0.74)}M${f(s * 0.36)},${f(s * 0.56)}H${f(s * 0.64)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, s * 0.07))}" stroke-linecap="round"/>`;
    },
    cell(on, today, s, c) {
      const m = s * 0.14;
      const frame = `<rect x="${f(m)}" y="${f(m)}" width="${f(s - m * 2)}" height="${f(s - m * 2)}" rx="${f(s * 0.1)}"`;
      let out = '';
      if (on) {
        out += `${frame} fill="${c.acc}" fill-opacity="0.82" stroke="${c.ink}" stroke-width="1.2"/>` +
          `<line x1="${f(s * 0.32)}" y1="${f(s * 0.5)}" x2="${f(s * 0.68)}" y2="${f(s * 0.5)}" stroke="${c.ink}" stroke-width="${f(Math.max(1.5, s * 0.1))}" stroke-linecap="round"/>`;
      } else {
        out += `${frame} fill="${c.dim}" fill-opacity="0.14" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="0.9" stroke-dasharray="${f(s * 0.55)},${f(s * 0.12)}"/>`;
      }
      if (today) {
        out += `<rect x="${f(s * 0.04)}" y="${f(s * 0.04)}" width="${f(s * 0.92)}" height="${f(s * 0.92)}" rx="${f(s * 0.14)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, s * 0.07))}" stroke-dasharray="${f(s * 0.8)},${f(s * 0.16)}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.42;
      const brackets = pLine(s * 0.03, cy - r * 0.35, cx - r, cy - r * 0.35) + pLine(s * 0.03, cy + r * 0.35, cx - r, cy + r * 0.35);
      return `<path d="${brackets}" stroke="${c.dim}" stroke-width="${f(s * 0.045)}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.2" stroke="${c.acc}" stroke-width="${f(s * 0.06)}" stroke-dasharray="${f(r * 1.45)},${f(r * 0.12)}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.74)}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.035)}"/>` +
        `<rect x="${f(cx - r * 0.44)}" y="${f(cy - r * 0.22)}" width="${f(r * 0.88)}" height="${f(r * 0.44)}" rx="${f(s * 0.05)}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<line x1="${f(cx - r * 0.26)}" y1="${f(cy)}" x2="${f(cx + r * 0.26)}" y2="${f(cy)}" stroke="${c.ink}" stroke-width="${f(s * 0.06)}" stroke-linecap="round"/>`;
    },
    sep(w, c) {
      const bw = Math.min(34, w * 0.18), bx = (w - bw) * 0.5;
      return `<line x1="2" y1="5" x2="${f(bx - 4)}" y2="5" stroke="${c.dim}" stroke-opacity="0.6" stroke-width="1.4" stroke-linecap="round"/>` +
        `<line x1="${f(bx + bw + 4)}" y1="5" x2="${f(w - 2)}" y2="5" stroke="${c.dim}" stroke-opacity="0.6" stroke-width="1.4" stroke-linecap="round"/>` +
        `<rect x="${f(bx)}" y="1.5" width="${f(bw)}" height="7" rx="2.5" fill="${c.acc}" fill-opacity="0.25" stroke="${c.acc}" stroke-width="1.2"/>` +
        `<line x1="${f(bx + 5)}" y1="5" x2="${f(bx + bw - 5)}" y2="5" stroke="${c.ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
  };

  // =========================================================================
  // 37 — Vạch qua đường: vạch sơn trắng qua đường, mép mòn
  // =========================================================================
  KIT['37'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const n = Math.max(8, Math.min(18, Math.round(w / 20)));
      const slot = w / n;
      const bw = slot * 0.62;
      const y0 = 2, y1 = h - 2;
      let onD = '', accD = '', offD = '';
      for (let i = 0; i < n; i++) {
        const x = i * slot + (slot - bw) * 0.5;
        const w1 = hsh(i, 37) * 1.4, w2 = hsh(i + 19, 37) * 1.4;
        // Worn-edge trapezoid stripe
        const poly = `M${f(x + w1)},${f(y0)}L${f(x + bw - w2 * 0.5)},${f(y0 + w2 * 0.4)}L${f(x + bw)},${f(y1 - w1 * 0.4)}L${f(x + w2 * 0.5)},${f(y1)}Z`;
        const frac = (i + 0.5) / n;
        if (frac <= p && p > 0.005) {
          onD += poly;
          if (p - frac < 1.2 / n) accD += poly;
        } else {
          offD += poly;
        }
      }
      return `<line x1="0" y1="0.8" x2="${f(w)}" y2="0.8" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.8"/>` +
        `<line x1="0" y1="${f(h - 0.8)}" x2="${f(w)}" y2="${f(h - 0.8)}" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.8"/>` +
        `<path d="${offD}" fill="${c.dim}" fill-opacity="0.2"/>` +
        `<path d="${onD}" fill="${c.ink}" fill-opacity="0.92"/>` +
        `<path d="${accD}" fill="${c.acc}" fill-opacity="0.95"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const n = 20;
      const rIn = r * 0.66, rOut = r * 0.95;
      let onD = '', offD = '', tipD = '';
      for (let i = 0; i < n; i++) {
        const a0 = -PI / 2 + (i / n) * TAU + 0.04;
        const a1 = -PI / 2 + ((i + 0.62) / n) * TAU;
        const wear = hsh(i, 37) * r * 0.03;
        const seg = wedgeD(rIn + wear, rOut - wear * 0.7, a0, a1);
        const frac = (i + 0.5) / n;
        if (frac <= p && p > 0.005) {
          if (p - frac < 1.2 / n) tipD += seg;
          else onD += seg;
        } else {
          offD += seg;
        }
      }
      return `<circle cx="0" cy="0" r="${f(r * 0.98)}" fill="none" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="0.9" stroke-dasharray="5,4"/>` +
        `<path d="${offD}" fill="${c.dim}" fill-opacity="0.18"/>` +
        `<path d="${onD}" fill="${c.ink}" fill-opacity="0.92"/>` +
        `<path d="${tipD}" fill="${c.acc}" fill-opacity="0.95"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n, bw = Math.max(1.8, slot * 0.66);
      let bars = '', scuff = '', tips = '';
      for (let i = 0; i < n; i++) {
        const x = i * slot + (slot - bw) * 0.5;
        const bh = Math.max(2, arr[i] * (h - 2));
        const y = h - bh;
        const slant = (hsh(i, 37) - 0.5) * Math.min(3, bh * 0.25);
        bars += `M${f(x)},${f(cl(y + slant, 0, h - 1))}L${f(x + bw)},${f(cl(y - slant, 0, h - 1))}V${f(h)}H${f(x)}Z`;
        if (bh > h * 0.45) {
          scuff += pLine(x, y + bh * 0.35, x + bw, y + bh * 0.35);
          tips += pRect(x, cl(y, 0, h - 2), bw, Math.min(2.5, bh * 0.2));
        }
      }
      return `<path d="${bars}" fill="${c.ink}" fill-opacity="0.88"/>` +
        `<path d="${tips}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<path d="${scuff}" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="2,1"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(4, h * 0.12);
      let main = '', side = '', studs = '';
      for (let i = 0; i < n; i++) {
        const x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        main += (i === 0 ? 'M' : 'L') + `${f(x)},${f(y)}`;
        side += (i === 0 ? 'M' : 'L') + `${f(x)},${f(cl(y + 3.2, 0, h))}`;
        if (i % Math.max(1, Math.floor(n / 6)) === 0) {
          studs += `M${f(x)},${f(cl(y - 2.4, 0, h))}L${f(cl(x + 2.4, 0, w))},${f(y)}L${f(x)},${f(cl(y + 2.4, 0, h))}L${f(cl(x - 2.4, 0, w))},${f(y)}Z`;
        }
      }
      return `<path d="${side}" fill="none" stroke="${c.acc}" stroke-opacity="0.65" stroke-width="1.4" stroke-dasharray="6,4"/>` +
        `<path d="${main}" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-dasharray="14,1.8,8,1.5"/>` +
        `<path d="${studs}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      const m = s * 0.14;
      if (!on) {
        return `<line x1="${f(m)}" y1="${f(m)}" x2="${f(s - m)}" y2="${f(m)}" stroke="${c.dim}" stroke-opacity="0.5" stroke-width="1.2"/>` +
          `<line x1="${f(m)}" y1="${f(s - m)}" x2="${f(s - m)}" y2="${f(s - m)}" stroke="${c.dim}" stroke-opacity="0.5" stroke-width="1.2"/>` +
          `<rect x="${f(s * 0.25)}" y="${f(s * 0.28)}" width="${f(s * 0.18)}" height="${f(s * 0.44)}" fill="${c.dim}" fill-opacity="0.22"/>` +
          `<rect x="${f(s * 0.57)}" y="${f(s * 0.28)}" width="${f(s * 0.18)}" height="${f(s * 0.44)}" fill="${c.dim}" fill-opacity="0.22"/>`;
      }
      const stripes = pRect(s * 0.14, s * 0.2, s * 0.18, s * 0.6) +
        pRect(s * 0.41, s * 0.16, s * 0.18, s * 0.68) +
        pRect(s * 0.68, s * 0.2, s * 0.18, s * 0.6);
      return `<path d="${stripes}" fill="${c.ink}" fill-opacity="0.92"/>` +
        `<path d="M${f(s * 0.18)},${f(s * 0.54)}L${f(s * 0.42)},${f(s * 0.78)}L${f(s * 0.84)},${f(s * 0.28)}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.13)}" stroke-linecap="square"/>`;
    },
    cell(on, today, s, c) {
      const w3 = s * 0.16, y = s * 0.22, bh = s * 0.56;
      const bars = pRect(s * 0.15, y, w3, bh) + pRect(s * 0.42, y - s * 0.03, w3, bh + s * 0.06) + pRect(s * 0.69, y, w3, bh);
      let out = '';
      if (on) {
        out += `<path d="${bars}" fill="${c.ink}" fill-opacity="0.94"/>`;
      } else {
        out += `<path d="${bars}" fill="${c.dim}" fill-opacity="0.2"/>`;
      }
      if (today) {
        out += `<rect x="${f(s * 0.05)}" y="${f(s * 0.05)}" width="${f(s * 0.9)}" height="${f(s * 0.9)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.08))}"/>` +
          `<line x1="${f(s * 0.12)}" y1="${f(s * 0.14)}" x2="${f(s * 0.88)}" y2="${f(s * 0.14)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, s * 0.06))}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      let zebra = '';
      for (let i = -2; i <= 2; i++) {
        const xTop = cx + i * r * 0.22;
        const xBot = cx + i * r * 0.34;
        const wTop = r * 0.11, wBot = r * 0.17;
        zebra += `M${f(xTop - wTop * 0.5)},${f(cy + r * 0.06)}L${f(xTop + wTop * 0.5)},${f(cy + r * 0.06)}L${f(xBot + wBot * 0.5)},${f(cy + r * 0.72)}L${f(xBot - wBot * 0.5)},${f(cy + r * 0.72)}Z`;
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.ink}" stroke-width="${f(s * 0.045)}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy - r * 0.28)}" r="${f(r * 0.22)}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<line x1="${f(cx - r * 0.82)}" y1="${f(cy)}" x2="${f(cx + r * 0.82)}" y2="${f(cy)}" stroke="${c.ink}" stroke-width="${f(s * 0.035)}"/>` +
        `<path d="${zebra}" fill="${c.ink}" fill-opacity="0.92"/>`;
    },
    sep(w, c) {
      let zebra = '';
      const n = Math.max(8, Math.min(26, Math.round(w / 18)));
      const slot = w / n;
      for (let i = 0; i < n; i++) {
        const x = i * slot + slot * 0.18;
        const bw = slot * 0.56;
        zebra += pRect(x, 2.5, bw, 5);
      }
      return `<line x1="0" y1="1" x2="${f(w)}" y2="1" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="0.8"/>` +
        `<path d="${zebra}" fill="${c.ink}" fill-opacity="0.72"/>` +
        `<line x1="${f(w * 0.32)}" y1="9" x2="${f(w * 0.68)}" y2="9" stroke="${c.acc}" stroke-width="1.4"/>`;
    }
  };

  // =========================================================================
  // 38 — Trên dây điện: đồ vật kẹp lủng lẳng trên dây điện: kẹp gỗ, chim đậu
  // =========================================================================
  KIT['38'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const yWire = Math.max(4, h * 0.36);
      const sag = Math.min(3.5, h * 0.16);
      const wireY = (t) => yWire + 4 * sag * t * (1 - t);
      const px = p * (w - 8) + 4;
      const wireD = `M2,${f(yWire)}Q${f(w * 0.5)},${f(yWire + sag * 2)} ${f(w - 2)},${f(yWire)}`;
      const wire2 = `M2,${f(Math.min(h - 1, yWire + 3))}Q${f(w * 0.5)},${f(Math.min(h - 1, yWire + 3 + sag * 2.2))} ${f(w - 2)},${f(Math.min(h - 1, yWire + 3))}`;
      const n = Math.max(6, Math.min(14, Math.round(w / 28)));
      let onPins = '', accClips = '', offPins = '';
      const tagH = Math.max(3, h - yWire - sag - 1.5);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = 4 + t * (w - 8);
        const wy = wireY(t);
        const pw = Math.min(4.5, (w / n) * 0.28);
        const th = Math.min(tagH, h - wy - 0.8);
        if (t <= p && p > 0.005) {
          onPins += pRect(x - pw * 0.5, wy, pw, th);
          accClips += pRect(x - pw * 0.7, Math.max(0.5, wy - 1.8), pw * 1.4, 2.2);
        } else {
          offPins += pRect(x - pw * 0.4, wy, pw * 0.8, Math.max(2, th * 0.7));
        }
      }
      const bSc = Math.min(2.4, Math.max(1.2, yWire * 0.34));
      const bpx = cl(px, bSc * 3.4, w - bSc * 3.7);
      const bird = p > 0.03 ? `<path d="${pBird(bpx, Math.max(bSc * 2.8, wireY(p)), bSc, 1)}" fill="${c.acc}"/>` : '';
      return `<path d="${wire2}" fill="none" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="0.8"/>` +
        `<path d="${wireD}" fill="none" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="1.2"/>` +
        `<path d="${offPins}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<path d="${onPins}" fill="${c.ink}" fill-opacity="0.9"/>` +
        `<path d="${accClips}" fill="${c.acc}" fill-opacity="0.92"/>` +
        bird;
    },
    ring(p, r, c) {
      p = cl(p);
      const rW = r * 0.82;
      const n = 14;
      let onP = '', accP = '', offP = '';
      for (let i = 0; i < n; i++) {
        const frac = (i + 0.5) / n;
        const a = -PI / 2 + frac * TAU;
        const ca = Math.cos(a), sa = Math.sin(a);
        const x0 = ca * (rW - r * 0.12), y0 = sa * (rW - r * 0.12);
        const x1 = ca * (rW + r * 0.09), y1 = sa * (rW + r * 0.09);
        const pin = pLine(x0, y0, x1, y1);
        if (frac <= p && p > 0.005) {
          onP += pin;
          accP += pDot(ca * rW, sa * rW, Math.max(1.5, r * 0.032));
        } else {
          offP += pin;
        }
      }
      // Perched bird at active angle p
      const ap = -PI / 2 + p * TAU;
      const bx = Math.cos(ap) * (rW + r * 0.04), by = Math.sin(ap) * (rW + r * 0.04);
      const activeArc = arcD(rW, -PI / 2, ap);
      return `<circle cx="0" cy="0" r="${f(rW)}" fill="none" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="1.1"/>` +
        `<circle cx="0" cy="0" r="${f(r * 0.72)}" fill="none" stroke="${c.dim}" stroke-opacity="0.2" stroke-width="0.8"/>` +
        `<path d="${activeArc}" fill="none" stroke="${c.ink}" stroke-width="1.8"/>` +
        `<path d="${offP}" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="${f(Math.max(1.4, r * 0.035))}" stroke-linecap="round"/>` +
        `<path d="${onP}" stroke="${c.ink}" stroke-width="${f(Math.max(1.8, r * 0.045))}" stroke-linecap="round"/>` +
        `<path d="${accP}" fill="${c.acc}"/>` +
        (p > 0.01 ? `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(Math.max(2.5, r * 0.055))}" fill="${c.acc}"/>` : '');
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n;
      let poles = '', pins = '', birds = '';
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * slot;
        const bh = Math.max(3, arr[i] * (h - 4));
        const y = h - bh;
        poles += pLine(x, h, x, y + 2);
        const pw = Math.min(4, slot * 0.45);
        pins += pRect(x - pw * 0.5, y, pw, Math.min(4.5, bh * 0.35));
        if (arr[i] > 0.72 && i % 2 === 0 && y > 7) {
          birds += pBird(cl(x, 7.5, w - 8.5), y, Math.min(2.1, slot * 0.22), i % 4 === 0 ? 1 : -1);
        }
      }
      return `<line x1="0" y1="${f(h - 1)}" x2="${f(w)}" y2="${f(h - 1)}" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.1"/>` +
        `<path d="${poles}" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="${f(Math.max(1.2, Math.min(2.6, slot * 0.25)))}"/>` +
        `<path d="${pins}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<path d="${birds}" fill="${c.ink}"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      let wire = '', wire2 = '', ins = '', birds = '';
      for (let i = 0; i < n - 1; i++) {
        const x0 = gx(i, n, w, pad), y0 = gy(arr[i], h, pad);
        const x1 = gx(i + 1, n, w, pad), y1 = gy(arr[i + 1], h, pad);
        const mx = (x0 + x1) * 0.5, my = Math.min(h - 1, (y0 + y1) * 0.5 + 3.5);
        wire += (i === 0 ? `M${f(x0)},${f(y0)}` : '') + `Q${f(mx)},${f(my)} ${f(x1)},${f(y1)}`;
        wire2 += (i === 0 ? `M${f(x0)},${f(Math.min(h - 1, y0 + 4))}` : '') + `Q${f(mx)},${f(Math.min(h - 1, my + 4.5))} ${f(x1)},${f(Math.min(h - 1, y1 + 4))}`;
      }
      if (n === 1) wire = pLine(pad, gy(arr[0], h, pad), w - pad, gy(arr[0], h, pad));
      let bestI = 0;
      for (let i = 0; i < n; i++) {
        if (arr[i] > arr[bestI]) bestI = i;
        if (i % Math.max(1, Math.floor(n / 6)) === 0 || i === n - 1) {
          ins += pDot(gx(i, n, w, pad), gy(arr[i], h, pad), 1.8);
        }
      }
      const bx = cl(gx(bestI, n, w, pad), 8, w - 9), by = cl(gy(arr[bestI], h, pad), 6.5, h - 2.5);
      if (h > 10) birds = pBird(bx, by, 2.2, 1);
      return `<path d="${wire2}" fill="none" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="0.9"/>` +
        `<path d="${wire}" fill="none" stroke="${c.ink}" stroke-width="1.5"/>` +
        `<path d="${ins}" fill="${c.dim}"/>` +
        `<path d="${birds}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      const wire = `M${f(s * 0.06)},${f(s * 0.44)}Q${f(s * 0.5)},${f(s * 0.56)} ${f(s * 0.94)},${f(s * 0.44)}`;
      if (!on) {
        return `<path d="${wire}" fill="none" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.3"/>` +
          `<circle cx="${f(s * 0.14)}" cy="${f(s * 0.46)}" r="${f(s * 0.06)}" fill="${c.dim}" fill-opacity="0.55"/>` +
          `<circle cx="${f(s * 0.86)}" cy="${f(s * 0.46)}" r="${f(s * 0.06)}" fill="${c.dim}" fill-opacity="0.55"/>`;
      }
      return `<path d="${wire}" fill="none" stroke="${c.ink}" stroke-width="1.4"/>` +
        `<path d="${pBird(s * 0.46, s * 0.49, s * 0.11, 1)}" fill="${c.ink}"/>` +
        `<rect x="${f(s * 0.64)}" y="${f(s * 0.47)}" width="${f(s * 0.14)}" height="${f(s * 0.34)}" rx="1" fill="${c.acc}"/>` +
        `<circle cx="${f(s * 0.71)}" cy="${f(s * 0.48)}" r="${f(s * 0.06)}" fill="${c.ink}"/>`;
    },
    cell(on, today, s, c) {
      const wire = `M${f(s * 0.08)},${f(s * 0.54)}Q${f(s * 0.5)},${f(s * 0.66)} ${f(s * 0.92)},${f(s * 0.54)}`;
      let out = `<path d="${wire}" fill="none" stroke="${on ? c.ink : c.dim}" stroke-opacity="${on ? '0.85' : '0.45'}" stroke-width="1.1"/>`;
      if (on) {
        out += `<path d="${pBird(s * 0.46, s * 0.58, s * 0.11, 1)}" fill="${c.ink}"/>` +
          `<rect x="${f(s * 0.62)}" y="${f(s * 0.57)}" width="${f(s * 0.14)}" height="${f(s * 0.28)}" rx="1" fill="${c.acc}"/>`;
      }
      if (today) {
        out += `<path d="M${f(s * 0.1)},${f(s * 0.16)}V${f(s * 0.86)}M${f(s * 0.9)},${f(s * 0.16)}V${f(s * 0.86)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.08))}" stroke-linecap="round"/>` +
          `<circle cx="${f(s * 0.1)}" cy="${f(s * 0.54)}" r="${f(s * 0.07)}" fill="${c.acc}"/>` +
          `<circle cx="${f(s * 0.9)}" cy="${f(s * 0.54)}" r="${f(s * 0.07)}" fill="${c.acc}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const w1 = `M${f(cx - r * 0.92)},${f(cy - r * 0.16)}Q${f(cx)},${f(cy + r * 0.08)} ${f(cx + r * 0.92)},${f(cy - r * 0.16)}`;
      const w2 = `M${f(cx - r * 0.94)},${f(cy + r * 0.22)}Q${f(cx)},${f(cy + r * 0.46)} ${f(cx + r * 0.94)},${f(cy + r * 0.22)}`;
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.ink}" stroke-width="${f(s * 0.035)}"/>` +
        `<path d="${w1}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.03)}"/>` +
        `<path d="${w2}" fill="none" stroke="${c.dim}" stroke-width="${f(s * 0.025)}"/>` +
        `<path d="${pBird(cx - r * 0.24, cy - r * 0.05, s * 0.055, 1)}" fill="${c.ink}"/>` +
        `<path d="${pBird(cx + r * 0.24, cy - r * 0.05, s * 0.055, -1)}" fill="${c.ink}"/>` +
        `<rect x="${f(cx - r * 0.08)}" y="${f(cy + r * 0.34)}" width="${f(r * 0.16)}" height="${f(r * 0.34)}" rx="1.5" fill="${c.acc}"/>`;
    },
    sep(w, c) {
      const wire = `M2,2.5Q${f(w * 0.5)},7.5 ${f(w - 2)},2.5`;
      return `<path d="${wire}" fill="none" stroke="${c.dim}" stroke-opacity="0.65" stroke-width="1.2"/>` +
        `<circle cx="4" cy="2.8" r="1.4" fill="${c.ink}"/><circle cx="${f(w - 4)}" cy="2.8" r="1.4" fill="${c.ink}"/>` +
        `<path d="${pBird(w * 0.38, 4.9, 1.5, 1)}" fill="${c.ink}"/>` +
        `<rect x="${f(w * 0.65)}" y="4.5" width="3.2" height="5" rx="0.8" fill="${c.acc}"/>`;
    }
  };

  // =========================================================================
  // 39 — Quán ven biển: sơn cọ tròn tay kiểu quán biển: sóng, lá dừa, ván lướt
  // =========================================================================
  KIT['39'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const cy = h * 0.5, rx = Math.min(18, w * 0.14);
      // Surfboard outer silhouette
      const board = `M2,${f(cy)}Q${f(rx)},1 ${f(w * 0.5)},1Q${f(w - rx)},1 ${f(w - 2)},${f(cy)}Q${f(w - rx)},${f(h - 1)} ${f(w * 0.5)},${f(h - 1)}Q${f(rx)},${f(h - 1)} 2,${f(cy)}Z`;
      // Filled brush-wave band up to p*w
      const fx = Math.max(4, p * (w - 4));
      let wave = '';
      if (p > 0.01) {
        const steps = Math.max(4, Math.min(14, Math.round(fx / 16)));
        wave = `M4,${f(cy)}`;
        for (let i = 0; i < steps; i++) {
          const x0 = 4 + (i / steps) * (fx - 4);
          const x1 = 4 + ((i + 1) / steps) * (fx - 4);
          const xm = (x0 + x1) * 0.5;
          const amp = (i % 2 === 0 ? -1 : 1) * Math.min(h * 0.28, 5);
          wave += `Q${f(xm)},${f(cy + amp)} ${f(x1)},${f(cy)}`;
        }
      }
      return `<path d="${board}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.3" stroke-linejoin="round"/>` +
        `<line x1="6" y1="${f(cy)}" x2="${f(w - 6)}" y2="${f(cy)}" stroke="${c.dim}" stroke-opacity="0.3" stroke-width="0.9" stroke-linecap="round"/>` +
        (p > 0.01 ? `<line x1="5" y1="${f(cy)}" x2="${f(fx)}" y2="${f(cy)}" stroke="${c.ink}" stroke-width="${f(Math.max(3, h * 0.42))}" stroke-linecap="round"/>` +
          `<path d="${wave}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.8, h * 0.2))}" stroke-linecap="round"/>` : '');
    },
    ring(p, r, c) {
      p = cl(p);
      const rMid = r * 0.81;
      // Scalloped ocean wave path around the ring
      const segs = 18;
      let fullWave = '', actWave = '', fronds = '';
      for (let i = 0; i < segs; i++) {
        const a0 = -PI / 2 + (i / segs) * TAU;
        const a1 = -PI / 2 + ((i + 1) / segs) * TAU;
        const am = (a0 + a1) * 0.5;
        const x0 = Math.cos(a0) * (r * 0.74), y0 = Math.sin(a0) * (r * 0.74);
        const xm = Math.cos(am) * (r * 0.94), ym = Math.sin(am) * (r * 0.94);
        const x1 = Math.cos(a1) * (r * 0.74), y1 = Math.sin(a1) * (r * 0.74);
        const q = `M${f(x0)},${f(y0)}Q${f(xm)},${f(ym)} ${f(x1)},${f(y1)}`;
        fullWave += q;
        const frac = (i + 0.5) / segs;
        if (frac <= p && p > 0.005) {
          actWave += q;
          if (i % 3 === 0) {
            fronds += pLine(Math.cos(am) * (r * 0.67), Math.sin(am) * (r * 0.67), Math.cos(am) * (r * 0.88), Math.sin(am) * (r * 0.88));
          }
        }
      }
      return `<path d="${fullWave}" fill="none" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="${f(Math.max(2, r * 0.06))}" stroke-linecap="round"/>` +
        `<path d="${actWave}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(2.6, r * 0.075))}" stroke-linecap="round"/>` +
        `<path d="${arcD(rMid, -PI / 2, -PI / 2 + p * TAU)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(2.2, r * 0.065))}" stroke-linecap="round"/>` +
        `<path d="${fronds}" stroke="${c.ink}" stroke-width="1.5" stroke-linecap="round"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n, bw = Math.max(2.5, slot * 0.72);
      let boards = '', stripes = '';
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slot;
        const bh = Math.max(4, arr[i] * (h - 2));
        const y = h - bh;
        const hw = bw * 0.5;
        // Pointed surfboard standing upright from y=h
        boards += `M${f(cx)},${f(y)}Q${f(cx + hw * 1.15)},${f(y + bh * 0.45)} ${f(cx + hw * 0.7)},${f(h)}H${f(cx - hw * 0.7)}Q${f(cx - hw * 1.15)},${f(y + bh * 0.45)} ${f(cx)},${f(y)}Z`;
        if (bh > 8) stripes += pLine(cx, y + 2.5, cx, h - 1);
      }
      return `<path d="${boards}" fill="${c.ink}" fill-opacity="0.86"/>` +
        `<path d="${stripes}" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, bw * 0.2))}" stroke-linecap="round"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const d1 = smoothD(pts, 0.3);
      const pts2 = pts.map(([x, y]) => [x, cl(y + 4, 0, h - 1)]);
      const d2 = smoothD(pts2, 0.3);
      let drops = '';
      for (let i = 1; i < n - 1; i++) {
        if (arr[i] >= arr[i - 1] && arr[i] >= arr[i + 1] && pts[i][1] > 4) {
          drops += pDot(pts[i][0], pts[i][1] - 3.5, 1.5);
        }
      }
      return `<path d="${d2}" fill="none" stroke="${c.acc}" stroke-opacity="0.6" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="${d1}" fill="none" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="${drops}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5;
      const board = `M${f(cx)},${f(s * 0.1)}Q${f(s * 0.76)},${f(s * 0.45)} ${f(s * 0.64)},${f(s * 0.88)}H${f(s * 0.36)}Q${f(s * 0.24)},${f(s * 0.45)} ${f(cx)},${f(s * 0.1)}Z`;
      if (!on) {
        return `<path d="${board}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.3" stroke-linejoin="round"/>`;
      }
      const frond = `M${f(s * 0.14)},${f(s * 0.76)}Q${f(s * 0.2)},${f(s * 0.38)} ${f(s * 0.08)},${f(s * 0.24)}M${f(s * 0.86)},${f(s * 0.76)}Q${f(s * 0.8)},${f(s * 0.38)} ${f(s * 0.92)},${f(s * 0.24)}`;
      return `<path d="${frond}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.08))}" stroke-linecap="round"/>` +
        `<path d="${board}" fill="${c.ink}" fill-opacity="0.92"/>` +
        `<line x1="${f(cx)}" y1="${f(s * 0.2)}" x2="${f(cx)}" y2="${f(s * 0.82)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.09))}" stroke-linecap="round"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5;
      let out = '';
      if (on) {
        out += `<path d="M${f(cx)},${f(s * 0.14)}Q${f(s * 0.76)},${f(s * 0.48)} ${f(s * 0.62)},${f(s * 0.84)}H${f(s * 0.38)}Q${f(s * 0.24)},${f(s * 0.48)} ${f(cx)},${f(s * 0.14)}Z" fill="${c.ink}" fill-opacity="0.92"/>` +
          `<line x1="${f(cx)}" y1="${f(s * 0.26)}" x2="${f(cx)}" y2="${f(s * 0.76)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.3, s * 0.08))}" stroke-linecap="round"/>`;
      } else {
        out += `<path d="M${f(s * 0.16)},${f(s * 0.56)}Q${f(s * 0.34)},${f(s * 0.38)} ${f(s * 0.5)},${f(s * 0.56)}T${f(s * 0.84)},${f(s * 0.56)}" fill="none" stroke="${c.dim}" stroke-opacity="0.48" stroke-width="1.4" stroke-linecap="round"/>`;
      }
      if (today) {
        out += `<circle cx="${f(cx)}" cy="${f(s * 0.5)}" r="${f(s * 0.44)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.5, s * 0.08))}" stroke-linecap="round" stroke-dasharray="${f(s * 0.48)},${f(s * 0.16)}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const waves = `M${f(cx - r * 0.84)},${f(cy + r * 0.22)}Q${f(cx - r * 0.42)},${f(cy - r * 0.02)} ${f(cx)},${f(cy + r * 0.22)}T${f(cx + r * 0.84)},${f(cy + r * 0.22)}` +
        `M${f(cx - r * 0.72)},${f(cy + r * 0.48)}Q${f(cx - r * 0.36)},${f(cy + r * 0.26)} ${f(cx)},${f(cy + r * 0.48)}T${f(cx + r * 0.72)},${f(cy + r * 0.48)}`;
      const palm = `M${f(cx)},${f(cy - r * 0.08)}Q${f(cx - r * 0.35)},${f(cy - r * 0.55)} ${f(cx - r * 0.65)},${f(cy - r * 0.3)}` +
        `M${f(cx)},${f(cy - r * 0.08)}Q${f(cx + r * 0.35)},${f(cy - r * 0.55)} ${f(cx + r * 0.65)},${f(cy - r * 0.3)}` +
        `M${f(cx)},${f(cy - r * 0.08)}Q${f(cx - r * 0.1)},${f(cy - r * 0.66)} ${f(cx - r * 0.35)},${f(cy - r * 0.68)}` +
        `M${f(cx)},${f(cy - r * 0.08)}Q${f(cx + r * 0.1)},${f(cy - r * 0.66)} ${f(cx + r * 0.35)},${f(cy - r * 0.68)}`;
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.14" stroke="${c.ink}" stroke-width="${f(s * 0.055)}" stroke-linecap="round"/>` +
        `<path d="${palm}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.045)}" stroke-linecap="round"/>` +
        `<path d="${waves}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.06)}" stroke-linecap="round"/>`;
    },
    sep(w, c) {
      const n = Math.max(6, Math.min(18, Math.round(w / 22)));
      const sw = w / n;
      let wave = 'M2,5.5';
      for (let i = 0; i < n; i++) {
        const x1 = (i + 1) * sw, xm = (i + 0.5) * sw;
        wave += `Q${f(xm)},${i % 2 === 0 ? '2' : '9'} ${f(Math.min(w - 2, x1))},5.5`;
      }
      const mid = w * 0.5, bw = Math.min(24, w * 0.14);
      const board = `M${f(mid - bw)},5Q${f(mid)},1.5 ${f(mid + bw)},5Q${f(mid)},8.5 ${f(mid - bw)},5Z`;
      return `<path d="${wave}" fill="none" stroke="${c.acc}" stroke-opacity="0.72" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="${board}" fill="${c.ink}" fill-opacity="0.92"/>`;
    }
  };

  // =========================================================================
  // 40 — Nửa vầng: cung sáng khí quyển, sáng ở đáy và tắt dần lên trên
  // =========================================================================
  KIT['40'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const fx = p * w;
      const by = h - 1.2;
      // Faint atmospheric base line spanning full w
      let out = `<path d="M1,${f(by)}Q${f(w * 0.5)},${f(h)} ${f(w - 1)},${f(by)}" fill="none" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="1.2"/>`;
      if (p > 0.005) {
        // 4 stacked atmospheric glow layers rising from bottom, fading upward
        const layers = [
          [0.08, c.dim, 0.14],
          [0.32, c.dim, 0.28],
          [0.58, c.acc, 0.55],
          [0.82, c.ink, 0.96]
        ];
        for (let k = 0; k < layers.length; k++) {
          const [yt, col, op] = layers[k];
          const y = yt * (h - 2) + 1;
          const bh = Math.max(1.2, h - y);
          const inset = (3 - k) * Math.min(6, fx * 0.08);
          const x0 = inset, x1 = Math.max(x0 + 1, fx - inset * 0.5);
          out += `<path d="M${f(x0)},${f(h)}Q${f((x0 + x1) * 0.5)},${f(Math.max(0.5, y - bh * 0.15))} ${f(x1)},${f(h)}Z" fill="${col}" fill-opacity="${op}"/>`;
        }
        out += `<line x1="1" y1="${f(by)}" x2="${f(fx)}" y2="${f(by)}" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>`;
      }
      return out;
    },
    ring(p, r, c) {
      p = cl(p);
      const a0 = -PI / 2, a1 = a0 + p * TAU;
      let out = `<circle cx="0" cy="0" r="${f(r * 0.94)}" fill="none" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="1"/>`;
      if (p > 0.005) {
        // Bright outer rim fading inward toward 0.65r
        const bands = [
          [0.95, 2.2, c.ink, 0.98],
          [0.89, r * 0.08, c.acc, 0.58],
          [0.80, r * 0.1, c.dim, 0.3],
          [0.71, r * 0.09, c.dim, 0.13]
        ];
        for (let k = 0; k < bands.length; k++) {
          const [rf, sw, col, op] = bands[k];
          const shrink = k * 0.04 * Math.min(1, p * 4);
          const d = arcD(r * rf, a0 + shrink, Math.max(a0 + shrink + 0.01, a1 - shrink));
          if (d) out += `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${f(Math.max(1.2, sw))}" stroke-linecap="round"/>`;
        }
      }
      return out;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const makeRibbon = (scale) => {
        const pts = arr.map((val, i) => [gx(i, n, w, 1), h - Math.max(1, val * (h - 2) * scale)]);
        return `M0,${f(h)}L${f(pts[0][0])},${f(pts[0][1])}` + smoothD(pts, 0.25).replace(/^M[^C]*/, '') + `L${f(w)},${f(h)}Z`;
      };
      let rays = '';
      for (let i = 0; i < n; i++) {
        const x = gx(i, n, w, 1);
        rays += pLine(x, h, x, h - Math.max(1, arr[i] * (h - 2)));
      }
      return `<path d="${makeRibbon(1)}" fill="${c.dim}" fill-opacity="0.16"/>` +
        `<path d="${makeRibbon(0.68)}" fill="${c.acc}" fill-opacity="0.34"/>` +
        `<path d="${makeRibbon(0.36)}" fill="${c.ink}" fill-opacity="0.65"/>` +
        `<path d="${rays}" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="0.8"/>` +
        `<line x1="0" y1="${f(h - 1)}" x2="${f(w)}" y2="${f(h - 1)}" stroke="${c.ink}" stroke-width="2"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const d0 = smoothD(pts, 0.22);
      const shift = (dy) => smoothD(pts.map(([x, y]) => [x, cl(y - dy, 2.2, h - 1)]), 0.22);
      return `<path d="${shift(6)}" fill="none" stroke="${c.dim}" stroke-opacity="0.15" stroke-width="4.5" stroke-linecap="round"/>` +
        `<path d="${shift(3.5)}" fill="none" stroke="${c.dim}" stroke-opacity="0.3" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="${shift(1.6)}" fill="none" stroke="${c.acc}" stroke-opacity="0.62" stroke-width="2" stroke-linecap="round"/>` +
        `<path d="${d0}" fill="none" stroke="${c.ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5, cy = s * 0.44, r = s * 0.4;
      if (!on) {
        return `<path d="M${f(cx - r)},${f(cy)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r)},${f(cy)}" fill="none" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.3" stroke-linecap="round"/>`;
      }
      return `<path d="M${f(cx - r)},${f(cy)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r)},${f(cy)}Q${f(cx)},${f(cy + r * 0.35)} ${f(cx - r)},${f(cy)}Z" fill="${c.dim}" fill-opacity="0.24"/>` +
        `<path d="M${f(cx - r * 0.92)},${f(cy + r * 0.12)}A${f(r * 0.94)},${f(r * 0.94)} 0 0,0 ${f(cx + r * 0.92)},${f(cy + r * 0.12)}Q${f(cx)},${f(cy + r * 0.62)} ${f(cx - r * 0.92)},${f(cy + r * 0.12)}Z" fill="${c.acc}" fill-opacity="0.68"/>` +
        `<path d="M${f(cx - r * 0.85)},${f(cy + r * 0.25)}A${f(r * 0.9)},${f(r * 0.9)} 0 0,0 ${f(cx + r * 0.85)},${f(cy + r * 0.25)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.8, s * 0.09))}" stroke-linecap="round"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5, r = s * 0.36;
      let out = '';
      if (on) {
        out += `<path d="M${f(cx - r)},${f(s * 0.42)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r)},${f(s * 0.42)}Q${f(cx)},${f(s * 0.6)} ${f(cx - r)},${f(s * 0.42)}Z" fill="${c.acc}" fill-opacity="0.65"/>` +
          `<path d="M${f(cx - r)},${f(s * 0.46)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r)},${f(s * 0.46)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.8, s * 0.1))}" stroke-linecap="round"/>`;
      } else {
        out += `<path d="M${f(cx - r * 0.85)},${f(s * 0.5)}A${f(r * 0.85)},${f(r * 0.85)} 0 0,0 ${f(cx + r * 0.85)},${f(s * 0.5)}" fill="none" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="1.2" stroke-linecap="round"/>`;
      }
      if (today) {
        out += `<circle cx="${f(cx)}" cy="${f(s * 0.5)}" r="${f(s * 0.44)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, s * 0.07))}"/>` +
          `<circle cx="${f(cx)}" cy="${f(s * 0.22)}" r="${f(s * 0.06)}" fill="${c.ink}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.46, r = s * 0.44;
      return `<path d="M${f(cx - r)},${f(cy)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r)},${f(cy)}Z" fill="${c.dim}" fill-opacity="0.18"/>` +
        `<path d="M${f(cx - r * 0.96)},${f(cy + r * 0.1)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r * 0.96)},${f(cy + r * 0.1)}Q${f(cx)},${f(cy + r * 0.55)} ${f(cx - r * 0.96)},${f(cy + r * 0.1)}Z" fill="${c.dim}" fill-opacity="0.34"/>` +
        `<path d="M${f(cx - r * 0.86)},${f(cy + r * 0.34)}A${f(r)},${f(r)} 0 0,0 ${f(cx + r * 0.86)},${f(cy + r * 0.34)}Q${f(cx)},${f(cy + r * 0.82)} ${f(cx - r * 0.86)},${f(cy + r * 0.34)}Z" fill="${c.acc}" fill-opacity="0.72"/>` +
        `<path d="M${f(cx - r * 0.78)},${f(cy + r * 0.46)}A${f(r * 0.96)},${f(r * 0.96)} 0 0,0 ${f(cx + r * 0.78)},${f(cy + r * 0.46)}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.065)}" stroke-linecap="round"/>` +
        `<circle cx="${f(cx - r * 0.22)}" cy="${f(cy + r * 0.42)}" r="${f(s * 0.02)}" fill="${c.ink}" fill-opacity="0.6"/>` +
        `<circle cx="${f(cx + r * 0.28)}" cy="${f(cy + r * 0.3)}" r="${f(s * 0.018)}" fill="${c.ink}" fill-opacity="0.5"/>`;
    },
    sep(w, c) {
      return `<path d="M${f(w * 0.14)},2Q${f(w * 0.5)},8 ${f(w * 0.86)},2" fill="none" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="3.5" stroke-linecap="round"/>` +
        `<path d="M${f(w * 0.08)},3.5Q${f(w * 0.5)},9 ${f(w * 0.92)},3.5" fill="none" stroke="${c.acc}" stroke-opacity="0.62" stroke-width="2" stroke-linecap="round"/>` +
        `<path d="M2,4Q${f(w * 0.5)},9.5 ${f(w - 2)},4" fill="none" stroke="${c.ink}" stroke-width="1.3" stroke-linecap="round"/>`;
    }
  };

  // =========================================================================
  // 41 — Bạc lỏng: giọt kim loại lỏng: viên thuốc bóng có dải phản chiếu
  // =========================================================================
  KIT['41'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const rx = h * 0.5;
      const fx = p * w;
      let out = `<rect x="0.8" y="0.8" width="${f(w - 1.6)}" height="${f(h - 1.6)}" rx="${f(rx)}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="0.9"/>`;
      if (fx > 2) {
        const bw = Math.max(h * 0.7, fx);
        const cw = Math.min(w - 1.6, bw);
        const cr = Math.min(h * 0.46, cw * 0.5);
        // Glossy mercury pill body + lower steel shade + crisp top white specular streak
        out += `<rect x="0.8" y="0.8" width="${f(cw)}" height="${f(h - 1.6)}" rx="${f(cr)}" fill="${c.dim}" fill-opacity="0.72" stroke="${c.ink}" stroke-width="1"/>` +
          `<rect x="${f(1.8)}" y="${f(h * 0.16)}" width="${f(Math.max(1, cw - 3))}" height="${f(Math.max(1.5, h * 0.46))}" rx="${f(cr * 0.6)}" fill="${c.ink}" fill-opacity="0.75"/>` +
          `<line x1="${f(Math.min(cw - 2, cr * 0.9 + 1))}" y1="${f(h * 0.28)}" x2="${f(Math.max(cr * 0.9 + 1.5, cw - cr * 0.85))}" y2="${f(h * 0.28)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, h * 0.14))}" stroke-linecap="round"/>`;
        // Trailing detached chrome bead
        if (cw + h * 0.9 < w - 2) {
          const dx = cw + h * 0.55;
          const dr = Math.min(h * 0.24, 3.5);
          out += `<circle cx="${f(dx)}" cy="${f(h * 0.5)}" r="${f(dr)}" fill="${c.ink}" fill-opacity="0.82"/>` +
            `<circle cx="${f(dx - dr * 0.3)}" cy="${f(h * 0.5 - dr * 0.3)}" r="${f(dr * 0.32)}" fill="${c.acc}"/>`;
        }
      }
      return out;
    },
    ring(p, r, c) {
      p = cl(p);
      const rMid = r * 0.81, sw = r * 0.22;
      const a0 = -PI / 2, a1 = a0 + p * TAU;
      let out = `<circle cx="0" cy="0" r="${f(rMid)}" fill="none" stroke="${c.dim}" stroke-opacity="0.2" stroke-width="${f(sw)}"/>`;
      if (p > 0.008) {
        const body = arcD(rMid, a0, a1);
        const spec = arcD(rMid + sw * 0.24, a0 + 0.04, Math.max(a0 + 0.05, a1 - 0.04));
        const rim = arcD(rMid - sw * 0.28, a0 + 0.06, Math.max(a0 + 0.07, a1 - 0.06));
        out += `<path d="${body}" fill="none" stroke="${c.dim}" stroke-opacity="0.85" stroke-width="${f(sw)}" stroke-linecap="round"/>` +
          `<path d="${body}" fill="none" stroke="${c.ink}" stroke-opacity="0.78" stroke-width="${f(sw * 0.65)}" stroke-linecap="round"/>` +
          `<path d="${spec}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, sw * 0.2))}" stroke-linecap="round"/>` +
          `<path d="${rim}" fill="none" stroke="${c.ink}" stroke-opacity="0.55" stroke-width="1" stroke-linecap="round"/>`;
        if (p < 0.92) {
          const ab = a1 + 0.22;
          const bx = Math.cos(ab) * rMid, by = Math.sin(ab) * rMid, br = Math.max(2, sw * 0.26);
          out += `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(br)}" fill="${c.ink}" fill-opacity="0.85"/>` +
            `<circle cx="${f(bx - br * 0.3)}" cy="${f(by - br * 0.3)}" r="${f(br * 0.35)}" fill="${c.acc}"/>`;
        }
      }
      return out;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n, pw = Math.max(2.6, slot * 0.72);
      let body = '', mid = '', spec = '';
      for (let i = 0; i < n; i++) {
        const x = i * slot + (slot - pw) * 0.5;
        const bh = Math.max(3, arr[i] * (h - 2));
        const y = h - bh;
        const rx = Math.min(pw * 0.5, bh * 0.5);
        // Glossy vertical chrome capsule path
        body += `M${f(x)},${f(y + rx)}A${f(rx)},${f(rx)} 0 0,1 ${f(x + pw)},${f(y + rx)}V${f(h)}H${f(x)}Z`;
        if (bh > 5) {
          mid += pLine(x + pw * 0.5, y + rx, x + pw * 0.5, h - 1);
          spec += pLine(x + pw * 0.26, y + rx * 0.85, x + pw * 0.26, Math.min(h - 1, y + bh * 0.72));
        }
      }
      return `<path d="${body}" fill="${c.dim}" fill-opacity="0.75"/>` +
        `<path d="${mid}" stroke="${c.ink}" stroke-opacity="0.8" stroke-width="${f(Math.max(1.2, pw * 0.42))}" stroke-linecap="round"/>` +
        `<path d="${spec}" stroke="${c.acc}" stroke-width="${f(Math.max(0.9, pw * 0.16))}" stroke-linecap="round"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const d = smoothD(pts, 0.34);
      const specD = smoothD(pts.map(([x, y]) => [x, cl(y - 1.3, 0.5, h - 0.5)]), 0.34);
      let beads = '';
      for (let i = 1; i < n - 1; i++) {
        if (arr[i] > arr[i - 1] && arr[i] >= arr[i + 1]) {
          beads += pDot(pts[i][0], pts[i][1], 2.6);
        }
      }
      return `<path d="${d}" fill="none" stroke="${c.dim}" stroke-opacity="0.72" stroke-width="5.2" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="${c.ink}" stroke-opacity="0.88" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="${specD}" fill="none" stroke="${c.acc}" stroke-width="1.1" stroke-linecap="round"/>` +
        `<path d="${beads}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5;
      const drop = `M${f(cx)},${f(s * 0.12)}C${f(s * 0.78)},${f(s * 0.38)} ${f(s * 0.86)},${f(s * 0.72)} ${f(cx)},${f(s * 0.88)}C${f(s * 0.14)},${f(s * 0.72)} ${f(s * 0.22)},${f(s * 0.38)} ${f(cx)},${f(s * 0.12)}Z`;
      if (!on) {
        return `<path d="${drop}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.52" stroke-width="1.2"/>`;
      }
      return `<path d="${drop}" fill="${c.dim}" fill-opacity="0.82" stroke="${c.ink}" stroke-width="1.2"/>` +
        `<ellipse cx="${f(cx)}" cy="${f(s * 0.58)}" rx="${f(s * 0.24)}" ry="${f(s * 0.22)}" fill="${c.ink}" fill-opacity="0.78"/>` +
        `<path d="M${f(s * 0.36)},${f(s * 0.44)}Q${f(s * 0.3)},${f(s * 0.6)} ${f(s * 0.42)},${f(s * 0.72)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.5, s * 0.08))}" stroke-linecap="round"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      let out = '';
      if (on) {
        out += `<rect x="${f(s * 0.18)}" y="${f(s * 0.26)}" width="${f(s * 0.64)}" height="${f(s * 0.48)}" rx="${f(s * 0.24)}" fill="${c.dim}" fill-opacity="0.82" stroke="${c.ink}" stroke-width="1.1"/>` +
          `<line x1="${f(s * 0.32)}" y1="${f(s * 0.4)}" x2="${f(s * 0.64)}" y2="${f(s * 0.4)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.09))}" stroke-linecap="round"/>`;
      } else {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.2)}" fill="${c.dim}" fill-opacity="0.22" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="0.9"/>`;
      }
      if (today) {
        out += `<rect x="${f(s * 0.05)}" y="${f(s * 0.05)}" width="${f(s * 0.9)}" height="${f(s * 0.9)}" rx="${f(s * 0.3)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.3, s * 0.07))}"/>` +
          `<path d="M${f(s * 0.18)},${f(s * 0.12)}H${f(s * 0.44)}" stroke="${c.acc}" stroke-width="1.6" stroke-linecap="round"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.42;
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.32" stroke="${c.ink}" stroke-width="${f(s * 0.09)}"/>` +
        `<path d="M${f(cx - r * 0.65)},${f(cy - r * 0.48)}A${f(r * 0.82)},${f(r * 0.82)} 0 0,1 ${f(cx + r * 0.52)},${f(cy - r * 0.62)}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.055)}" stroke-linecap="round"/>` +
        `<path d="M${f(cx + r * 0.68)},${f(cy + r * 0.36)}A${f(r * 0.78)},${f(r * 0.78)} 0 0,1 ${f(cx - r * 0.35)},${f(cy + r * 0.7)}" fill="none" stroke="${c.acc}" stroke-opacity="0.7" stroke-width="${f(s * 0.035)}" stroke-linecap="round"/>` +
        `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(r * 0.36)}" ry="${f(r * 0.28)}" fill="${c.dim}" fill-opacity="0.8" stroke="${c.ink}" stroke-width="${f(s * 0.035)}"/>` +
        `<path d="M${f(cx - r * 0.2)},${f(cy - r * 0.1)}Q${f(cx)},${f(cy - r * 0.22)} ${f(cx + r * 0.18)},${f(cy - r * 0.08)}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.04)}" stroke-linecap="round"/>`;
    },
    sep(w, c) {
      const mid = w * 0.5;
      const spindle = `M2,5Q${f(mid * 0.5)},2 ${f(mid)},1.5Q${f(mid * 1.5)},2 ${f(w - 2)},5Q${f(mid * 1.5)},8 ${f(mid)},8.5Q${f(mid * 0.5)},8 2,5Z`;
      return `<path d="${spindle}" fill="${c.dim}" fill-opacity="0.75" stroke="${c.ink}" stroke-width="0.9"/>` +
        `<path d="M${f(w * 0.24)},3.4Q${f(mid)},2.3 ${f(w * 0.76)},3.4" fill="none" stroke="${c.acc}" stroke-width="1.3" stroke-linecap="round"/>` +
        `<circle cx="${f(w * 0.06)}" cy="5" r="1.4" fill="${c.acc}"/>` +
        `<circle cx="${f(w * 0.94)}" cy="5" r="1.4" fill="${c.acc}"/>`;
    }
  };

  // =========================================================================
  // 42 — Sau dãy núi: bóng dãy núi xếp lớp và hàng thông
  // =========================================================================
  KIT['42'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const peaks = 14;
      // Distant misty ridge across full w
      let far = `M0,${f(h)}`;
      for (let i = 0; i <= peaks; i++) {
        const x = (i / peaks) * w;
        const y = i % 2 === 0 ? h * (0.45 + hsh(i, 42) * 0.3) : h * (0.08 + hsh(i + 7, 42) * 0.34);
        far += `L${f(x)},${f(y)}`;
      }
      far += `L${f(w)},${f(h)}Z`;
      // Active sunlit mountain ridge + tiny pine spikes up to p*w
      const fx = p * w;
      let near = '', pines = '';
      if (fx > 2) {
        const steps = Math.max(3, Math.round((fx / w) * 18));
        near = `M0,${f(h)}`;
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * fx;
          const y = i % 2 === 1 ? h * (0.14 + hsh(i + 3, 42) * 0.34) : h * (0.58 + hsh(i + 11, 42) * 0.24);
          near += `L${f(x)},${f(y)}`;
          if (i % 2 === 0 && i > 0 && i < steps) {
            const ph = Math.min(h * 0.42, 7);
            pines += `M${f(x)},${f(Math.max(1, y - ph))}L${f(x + 2.2)},${f(h)}H${f(x - 2.2)}Z`;
          }
        }
        near += `L${f(fx)},${f(h)}Z`;
      }
      return `<path d="${far}" fill="${c.dim}" fill-opacity="0.22"/>` +
        (near ? `<path d="${near}" fill="${c.ink}" fill-opacity="0.84"/>` : '') +
        (pines ? `<path d="${pines}" fill="${c.acc}" fill-opacity="0.92"/>` : '');
    },
    ring(p, r, c) {
      p = cl(p);
      const rBase = r * 0.65;
      const n = 24;
      let farD = '', onD = '', pineD = '';
      for (let i = 0; i < n; i++) {
        const a0 = -PI / 2 + (i / n) * TAU;
        const a1 = -PI / 2 + ((i + 1) / n) * TAU;
        const am = (a0 + a1) * 0.5;
        const pk = r * (0.8 + hsh(i, 42) * 0.16);
        const tri = `M${f(Math.cos(a0) * rBase)},${f(Math.sin(a0) * rBase)}L${f(Math.cos(am) * pk)},${f(Math.sin(am) * pk)}L${f(Math.cos(a1) * rBase)},${f(Math.sin(a1) * rBase)}Z`;
        const frac = (i + 0.5) / n;
        if (frac <= p && p > 0.005) {
          onD += tri;
          if (i % 2 === 0) {
            const ph = r * 0.77;
            const ap0 = am - 0.05, ap1 = am + 0.05;
            pineD += `M${f(Math.cos(ap0) * rBase)},${f(Math.sin(ap0) * rBase)}L${f(Math.cos(am) * ph)},${f(Math.sin(am) * ph)}L${f(Math.cos(ap1) * rBase)},${f(Math.sin(ap1) * rBase)}Z`;
          }
        } else {
          farD += tri;
        }
      }
      return `<circle cx="0" cy="0" r="${f(rBase)}" fill="none" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="1"/>` +
        `<path d="${farD}" fill="${c.dim}" fill-opacity="0.2"/>` +
        `<path d="${onD}" fill="${c.ink}" fill-opacity="0.86"/>` +
        `<path d="${pineD}" fill="${c.acc}" fill-opacity="0.92"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n;
      let back = `M0,${f(h)}`, front = '', pines = '';
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slot;
        const bh = Math.max(3, arr[i] * (h - 2));
        const y = h - bh;
        back += `L${f(cx)},${f(cl(y + h * 0.12, 1, h))}`;
        const hw = Math.max(2, slot * 0.65);
        front += `M${f(Math.max(0, cx - hw))},${f(h)}L${f(cx)},${f(y)}L${f(Math.min(w, cx + hw))},${f(h)}Z`;
        if (arr[i] > 0.45) {
          const pw = Math.max(1.2, slot * 0.25);
          pines += `M${f(cx)},${f(y)}L${f(cx + pw)},${f(y + bh * 0.4)}H${f(cx - pw)}Z`;
        }
      }
      back += `L${f(w)},${f(h)}Z`;
      return `<path d="${back}" fill="${c.dim}" fill-opacity="0.26"/>` +
        `<path d="${front}" fill="${c.ink}" fill-opacity="0.78"/>` +
        `<path d="${pines}" fill="${c.acc}" fill-opacity="0.9"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(4, h * 0.1);
      let poly = `M0,${f(h)}`, crest = '', sub = '', pines = '';
      for (let i = 0; i < n; i++) {
        const x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        poly += `L${f(x)},${f(y)}`;
        crest += (i === 0 ? 'M' : 'L') + `${f(x)},${f(y)}`;
        sub += (i === 0 ? 'M' : 'L') + `${f(x)},${f(cl(y + 4, 0, h))}`;
        if (i % Math.max(1, Math.floor(n / 7)) === 0 && y < h - 5) {
          pines += `M${f(x)},${f(Math.max(1, y - 4))}L${f(x + 2.2)},${f(y + 2)}H${f(x - 2.2)}Z`;
        }
      }
      poly += `L${f(w)},${f(h)}Z`;
      return `<path d="${poly}" fill="${c.dim}" fill-opacity="0.2"/>` +
        `<path d="${sub}" fill="none" stroke="${c.acc}" stroke-opacity="0.65" stroke-width="1.3"/>` +
        `<path d="${crest}" fill="none" stroke="${c.ink}" stroke-width="1.8" stroke-linejoin="miter"/>` +
        `<path d="${pines}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      const m1 = `M${f(s * 0.08)},${f(s * 0.84)}L${f(s * 0.38)},${f(s * 0.24)}L${f(s * 0.68)},${f(s * 0.84)}Z`;
      const m2 = `M${f(s * 0.44)},${f(s * 0.84)}L${f(s * 0.7)},${f(s * 0.38)}L${f(s * 0.94)},${f(s * 0.84)}Z`;
      if (!on) {
        return `<path d="${m1 + m2}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.52" stroke-width="1.1"/>`;
      }
      const pine = `M${f(s * 0.22)},${f(s * 0.56)}L${f(s * 0.3)},${f(s * 0.84)}H${f(s * 0.14)}ZM${f(s * 0.8)},${f(s * 0.54)}L${f(s * 0.88)},${f(s * 0.84)}H${f(s * 0.72)}Z`;
      return `<path d="${m1}" fill="${c.ink}" fill-opacity="0.9"/>` +
        `<path d="${m2}" fill="${c.acc}" fill-opacity="0.88"/>` +
        `<path d="${pine}" fill="${c.ink}"/>`;
    },
    cell(on, today, s, c) {
      const pk = `M${f(s * 0.1)},${f(s * 0.82)}L${f(s * 0.44)},${f(s * 0.24)}L${f(s * 0.72)},${f(s * 0.82)}Z`;
      const pk2 = `M${f(s * 0.46)},${f(s * 0.82)}L${f(s * 0.72)},${f(s * 0.4)}L${f(s * 0.92)},${f(s * 0.82)}Z`;
      let out = '';
      if (on) {
        out += `<path d="${pk}" fill="${c.ink}" fill-opacity="0.92"/>` +
          `<path d="${pk2}" fill="${c.acc}" fill-opacity="0.88"/>`;
      } else {
        out += `<path d="M${f(s * 0.14)},${f(s * 0.76)}L${f(s * 0.46)},${f(s * 0.42)}L${f(s * 0.72)},${f(s * 0.64)}L${f(s * 0.88)},${f(s * 0.52)}" fill="none" stroke="${c.dim}" stroke-opacity="0.48" stroke-width="1.2"/>`;
      }
      if (today) {
        out += `<polygon points="${f(s * 0.5)},${f(s * 0.04)} ${f(s * 0.96)},${f(s * 0.5)} ${f(s * 0.5)},${f(s * 0.96)} ${f(s * 0.04)},${f(s * 0.5)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, s * 0.07))}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const far = `M${f(cx - r * 0.84)},${f(cy + r * 0.28)}L${f(cx - r * 0.3)},${f(cy - r * 0.42)}L${f(cx + r * 0.06)},${f(cy + r * 0.04)}L${f(cx + r * 0.42)},${f(cy - r * 0.28)}L${f(cx + r * 0.84)},${f(cy + r * 0.28)}Z`;
      const near = `M${f(cx - r * 0.76)},${f(cy + r * 0.52)}L${f(cx - r * 0.08)},${f(cy - r * 0.12)}L${f(cx + r * 0.26)},${f(cy + r * 0.24)}L${f(cx + r * 0.56)},${f(cy + r * 0.02)}L${f(cx + r * 0.76)},${f(cy + r * 0.52)}Z`;
      let pines = '';
      for (let i = -3; i <= 3; i++) {
        const px = cx + i * r * 0.2, py = cy + r * 0.56;
        pines += `M${f(px)},${f(py - r * 0.26)}L${f(px + r * 0.07)},${f(py)}H${f(px - r * 0.07)}Z`;
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.14" stroke="${c.dim}" stroke-width="${f(s * 0.035)}"/>` +
        `<circle cx="${f(cx + r * 0.22)}" cy="${f(cy - r * 0.44)}" r="${f(r * 0.14)}" fill="${c.acc}" fill-opacity="0.88"/>` +
        `<path d="${far}" fill="${c.dim}" fill-opacity="0.45"/>` +
        `<path d="${near}" fill="${c.ink}" fill-opacity="0.88"/>` +
        `<path d="${pines}" fill="${c.acc}"/>`;
    },
    sep(w, c) {
      const m = w * 0.5;
      const far = `M2,9L${f(w * 0.22)},4.5L${f(w * 0.36)},7L${f(m)},1.8L${f(w * 0.64)},7L${f(w * 0.78)},4.5L${f(w - 2)},9`;
      const pines = `M${f(m - 12)},9L${f(m - 9)},3.5L${f(m - 6)},9ZM${f(m - 3)},9L${f(m)},2.5L${f(m + 3)},9ZM${f(m + 6)},9L${f(m + 9)},3.5L${f(m + 12)},9Z`;
      return `<path d="${far}" fill="none" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.2"/>` +
        `<path d="${pines}" fill="${c.acc}" fill-opacity="0.9"/>`;
    }
  };

  // =========================================================================
  // 43 — Chìm trong mây: mép mây bắt nắng: nét lượn sóng, phía dưới chìm mất
  // =========================================================================
  KIT['43'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const puffs = Math.max(6, Math.min(18, Math.round(w / 22)));
      const pw = w / puffs;
      const buildRim = (endX, yTop, amp) => {
        if (endX <= 1) return '';
        let d = `M0,${f(yTop + amp)}`;
        for (let i = 0; i < puffs; i++) {
          const x0 = i * pw, x1 = Math.min(endX, (i + 1) * pw);
          if (x0 >= endX) break;
          const xm = (x0 + x1) * 0.5;
          const bump = amp * (0.7 + hsh(i, 43) * 0.55);
          d += `Q${f(xm)},${f(Math.max(1, yTop - bump))} ${f(x1)},${f(yTop + amp * 0.6)}`;
        }
        return d;
      };
      const fx = p * w;
      const fullRim = buildRim(w, h * 0.38, Math.min(4, h * 0.24));
      let out = `<path d="${fullRim}" fill="none" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="1.2"/>`;
      if (fx > 2) {
        const topRim = buildRim(fx, h * 0.34, Math.min(4.5, h * 0.28));
        const midRim = buildRim(fx, h * 0.6, Math.min(3, h * 0.18));
        // Fading open-bottom cloud body
        out += `<path d="${topRim}L${f(fx)},${f(h * 0.88)}L0,${f(h * 0.88)}Z" fill="${c.dim}" fill-opacity="0.22"/>` +
          `<path d="${midRim}" fill="none" stroke="${c.acc}" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>` +
          `<path d="${topRim}" fill="none" stroke="${c.ink}" stroke-width="2.1" stroke-linecap="round"/>`;
      }
      return out;
    },
    ring(p, r, c) {
      p = cl(p);
      const n = 20;
      const rMid = r * 0.78, rOut = r * 0.96, rIn = r * 0.66;
      let bg = '', glow = '', rim = '';
      for (let i = 0; i < n; i++) {
        const a0 = -PI / 2 + (i / n) * TAU;
        const a1 = -PI / 2 + ((i + 1) / n) * TAU;
        const am = (a0 + a1) * 0.5;
        const rBump = r * (0.9 + hsh(i, 43) * 0.06);
        const arc = `M${f(Math.cos(a0) * rMid)},${f(Math.sin(a0) * rMid)}Q${f(Math.cos(am) * rBump)},${f(Math.sin(am) * rBump)} ${f(Math.cos(a1) * rMid)},${f(Math.sin(a1) * rMid)}`;
        const frac = (i + 0.5) / n;
        if (frac <= p && p > 0.005) {
          rim += arc;
          glow += `M${f(Math.cos(a0) * rIn)},${f(Math.sin(a0) * rIn)}Q${f(Math.cos(am) * rOut)},${f(Math.sin(am) * rOut)} ${f(Math.cos(a1) * rIn)},${f(Math.sin(a1) * rIn)}`;
        } else {
          bg += arc;
        }
      }
      return `<path d="${bg}" fill="none" stroke="${c.dim}" stroke-opacity="0.25" stroke-width="1.3" stroke-linecap="round"/>` +
        `<path d="${glow}" fill="${c.acc}" fill-opacity="0.22" stroke="${c.acc}" stroke-opacity="0.45" stroke-width="2"/>` +
        `<path d="${rim}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(2, r * 0.045))}" stroke-linecap="round"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n;
      const makeDeck = (scale, yShift) => {
        let d = `M0,${f(h)}`;
        for (let i = 0; i < n; i++) {
          const x0 = i * slot, x1 = (i + 1) * slot, xm = (x0 + x1) * 0.5;
          const bh = Math.max(2, arr[i] * (h - 3) * scale);
          const y = cl(h - bh + yShift, 1.5, h);
          const yBase = cl(y + Math.min(6, bh * 0.35), 2, h);
          if (i === 0) d += `L0,${f(yBase)}`;
          d += `Q${f(xm)},${f(Math.max(1, y - 3))} ${f(x1)},${f(yBase)}`;
        }
        return d;
      };
      const top = makeDeck(1, 0);
      const mid = makeDeck(0.68, 2);
      const low = makeDeck(0.36, 4);
      return `<path d="${low}L${f(w)},${f(h)}Z" fill="${c.dim}" fill-opacity="0.18"/>` +
        `<path d="${mid}L${f(w)},${f(h)}Z" fill="${c.acc}" fill-opacity="0.24"/>` +
        `<path d="${mid}" fill="none" stroke="${c.acc}" stroke-opacity="0.72" stroke-width="1.6"/>` +
        `<path d="${top}" fill="none" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      const makeScallop = (dy) => {
        if (n === 1) return pLine(pad, cl(gy(arr[0], h, pad) + dy, 1, h), w - pad, cl(gy(arr[0], h, pad) + dy, 1, h));
        let d = `M${f(gx(0, n, w, pad))},${f(cl(gy(arr[0], h, pad) + dy, 1, h))}`;
        for (let i = 0; i < n - 1; i++) {
          const x0 = gx(i, n, w, pad), y0 = cl(gy(arr[i], h, pad) + dy, 1, h);
          const x1 = gx(i + 1, n, w, pad), y1 = cl(gy(arr[i + 1], h, pad) + dy, 1, h);
          const xm = (x0 + x1) * 0.5, ym = Math.max(1, Math.min(y0, y1) - 4);
          d += `Q${f(xm)},${f(ym)} ${f(x1)},${f(y1)}`;
        }
        return d;
      };
      return `<path d="${makeScallop(6)}" fill="none" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="${makeScallop(3)}" fill="none" stroke="${c.acc}" stroke-opacity="0.62" stroke-width="2" stroke-linecap="round"/>` +
        `<path d="${makeScallop(0)}" fill="none" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>`;
    },
    mark(on, s, c) {
      const rim = `M${f(s * 0.1)},${f(s * 0.64)}Q${f(s * 0.24)},${f(s * 0.36)} ${f(s * 0.42)},${f(s * 0.52)}Q${f(s * 0.56)},${f(s * 0.26)} ${f(s * 0.72)},${f(s * 0.52)}Q${f(s * 0.84)},${f(s * 0.42)} ${f(s * 0.92)},${f(s * 0.64)}`;
      if (!on) {
        return `<path d="${rim}" fill="none" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.3" stroke-linecap="round"/>`;
      }
      return `<circle cx="${f(s * 0.54)}" cy="${f(s * 0.36)}" r="${f(s * 0.18)}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<path d="${rim}L${f(s * 0.86)},${f(s * 0.82)}L${f(s * 0.16)},${f(s * 0.82)}Z" fill="${c.dim}" fill-opacity="0.25"/>` +
        `<path d="${rim}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.8, s * 0.09))}" stroke-linecap="round"/>`;
    },
    cell(on, today, s, c) {
      const rim = `M${f(s * 0.12)},${f(s * 0.66)}Q${f(s * 0.28)},${f(s * 0.38)} ${f(s * 0.46)},${f(s * 0.54)}Q${f(s * 0.62)},${f(s * 0.32)} ${f(s * 0.88)},${f(s * 0.66)}`;
      let out = '';
      if (on) {
        out += `<path d="${rim}L${f(s * 0.84)},${f(s * 0.86)}L${f(s * 0.16)},${f(s * 0.86)}Z" fill="${c.acc}" fill-opacity="0.34"/>` +
          `<path d="${rim}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.8, s * 0.1))}" stroke-linecap="round"/>`;
      } else {
        out += `<path d="${rim}" fill="none" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="1.2" stroke-linecap="round"/>`;
      }
      if (today) {
        out += `<circle cx="${f(s * 0.5)}" cy="${f(s * 0.26)}" r="${f(s * 0.16)}" fill="${c.acc}"/>` +
          `<path d="M${f(s * 0.16)},${f(s * 0.32)}A${f(s * 0.36)},${f(s * 0.36)} 0 0,1 ${f(s * 0.84)},${f(s * 0.32)}" fill="none" stroke="${c.acc}" stroke-width="1.2" stroke-linecap="round"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const c1 = `M${f(cx - r * 0.88)},${f(cy + r * 0.12)}Q${f(cx - r * 0.54)},${f(cy - r * 0.18)} ${f(cx - r * 0.2)},${f(cy + r * 0.06)}Q${f(cx + r * 0.08)},${f(cy - r * 0.22)} ${f(cx + r * 0.38)},${f(cy + r * 0.06)}Q${f(cx + r * 0.66)},${f(cy - r * 0.12)} ${f(cx + r * 0.88)},${f(cy + r * 0.12)}`;
      const c2 = `M${f(cx - r * 0.72)},${f(cy + r * 0.42)}Q${f(cx - r * 0.32)},${f(cy + r * 0.16)} ${f(cx + r * 0.04)},${f(cy + r * 0.38)}Q${f(cx + r * 0.38)},${f(cy + r * 0.16)} ${f(cx + r * 0.72)},${f(cy + r * 0.42)}`;
      return `<path d="M${f(cx - r)},${f(cy + r * 0.1)}A${f(r)},${f(r)} 0 1,1 ${f(cx + r)},${f(cy + r * 0.1)}" fill="${c.dim}" fill-opacity="0.14" stroke="${c.acc}" stroke-opacity="0.65" stroke-width="${f(s * 0.035)}" stroke-linecap="round"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy - r * 0.34)}" r="${f(r * 0.22)}" fill="${c.acc}" fill-opacity="0.9"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy - r * 0.34)}" r="${f(r * 0.12)}" fill="${c.ink}"/>` +
        `<path d="${c1}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.055)}" stroke-linecap="round"/>` +
        `<path d="${c2}" fill="none" stroke="${c.acc}" stroke-opacity="0.6" stroke-width="${f(s * 0.04)}" stroke-linecap="round"/>`;
    },
    sep(w, c) {
      const n = Math.max(6, Math.min(20, Math.round(w / 20)));
      const sw = w / n;
      let d1 = 'M1,5.5', d2 = 'M4,8';
      for (let i = 0; i < n; i++) {
        const x1 = Math.min(w - 1, (i + 1) * sw), xm = (i * sw + x1) * 0.5;
        d1 += `Q${f(xm)},${f(1.5 + hsh(i, 43) * 2)} ${f(x1)},5.5`;
        if (i < n - 1) d2 += `Q${f(xm + sw * 0.25)},5.5 ${f(Math.min(w - 4, x1 + sw * 0.25))},8`;
      }
      return `<path d="${d2}" fill="none" stroke="${c.acc}" stroke-opacity="0.42" stroke-width="1.3" stroke-linecap="round"/>` +
        `<path d="${d1}" fill="none" stroke="${c.ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
  };

  // =========================================================================
  // 44 — Núi soi hồ: nét mảnh có gợn nước, bản soi rung bên dưới
  // =========================================================================
  KIT['44'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const wl = h * 0.5;
      const fx = p * w;
      let out = `<line x1="0" y1="${f(wl)}" x2="${f(w)}" y2="${f(wl)}" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="0.9"/>`;
      if (fx > 1) {
        // Crisp upper reflection bar
        const bh = Math.max(1.5, wl - 2);
        out += `<rect x="0" y="${f(wl - bh)}" width="${f(fx)}" height="${f(bh)}" fill="${c.ink}" fill-opacity="0.9"/>` +
          `<rect x="${f(Math.max(0, fx - 4))}" y="${f(wl - bh)}" width="${f(Math.min(4, fx))}" height="${f(bh)}" fill="${c.acc}"/>`;
        // Shimmering horizontally offset reflection slices below waterline
        let refl = '';
        const slices = Math.max(2, Math.min(4, Math.floor((h - wl) / 2.2)));
        for (let k = 0; k < slices; k++) {
          const sy = wl + 1.5 + k * ((h - wl - 2) / slices);
          const jit = (hsh(k, 44) - 0.5) * 6;
          const x0 = cl(jit, 0, w), x1 = cl(fx + jit * 0.7 - k * 2, x0, w);
          refl += pLine(x0, sy, x1, sy);
        }
        out += `<path d="${refl}" stroke="${c.dim}" stroke-opacity="0.48" stroke-width="1.1" stroke-dasharray="9,2.5,5,2"/>`;
      }
      return out;
    },
    ring(p, r, c) {
      p = cl(p);
      const rMain = r * 0.88, rRef = r * 0.74;
      const a0 = -PI / 2, a1 = a0 + p * TAU;
      let out = `<circle cx="0" cy="0" r="${f(rMain)}" fill="none" stroke="${c.dim}" stroke-opacity="0.24" stroke-width="1"/>` +
        `<circle cx="0" cy="0" r="${f(r * 0.81)}" fill="none" stroke="${c.dim}" stroke-opacity="0.18" stroke-width="0.7" stroke-dasharray="3,3"/>`;
      if (p > 0.005) {
        // Crisp outer line + rippled shimmering inner mirror reflection arc
        out += `<path d="${arcD(rMain, a0, a1)}" fill="none" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>` +
          `<path d="${arcD(rRef, a0, a1)}" fill="none" stroke="${c.dim}" stroke-opacity="0.52" stroke-width="1.6" stroke-dasharray="4,2.5,2,2"/>` +
          `<path d="${arcD(r * 0.67, a0, a1)}" fill="none" stroke="${c.acc}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="2.5,3.5"/>` +
          `<circle cx="${f(Math.cos(a1) * rMain)}" cy="${f(Math.sin(a1) * rMain)}" r="${f(Math.max(2.2, r * 0.04))}" fill="${c.acc}"/>`;
      }
      return out;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const wl = h * 0.64;
      const slot = w / n;
      let up = '', tips = '', down = '';
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * slot;
        const bh = Math.max(2, arr[i] * (wl - 2));
        up += pLine(x, wl, x, wl - bh);
        if (arr[i] > 0.55) tips += pDot(x, wl - bh, Math.min(2, slot * 0.22));
        // Inverted trembling reflection below waterline down to y=h
        const rh = Math.max(1.5, arr[i] * (h - wl - 1));
        const jit = (hsh(i, 44) - 0.5) * Math.min(3, slot * 0.4);
        down += pLine(cl(x + jit, 0.5, w - 0.5), wl + 1.5, cl(x - jit * 0.6, 0.5, w - 0.5), Math.min(h, wl + 1.5 + rh));
      }
      return `<line x1="0" y1="${f(wl)}" x2="${f(w)}" y2="${f(wl)}" stroke="${c.dim}" stroke-opacity="0.5" stroke-width="0.9"/>` +
        `<path d="${up}" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, Math.min(2.4, slot * 0.32)))}" stroke-linecap="round"/>` +
        `<path d="${tips}" fill="${c.acc}"/>` +
        `<path d="${down}" stroke="${c.dim}" stroke-opacity="0.44" stroke-width="${f(Math.max(1, Math.min(2, slot * 0.28)))}" stroke-dasharray="2.2,1.6"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const wl = h * 0.62, pad = Math.min(4, h * 0.1);
      let topD = '', refD = '';
      for (let i = 0; i < n; i++) {
        const x = gx(i, n, w, pad);
        const y = pad + (1 - arr[i]) * (wl - pad - 1);
        const ry = Math.min(h - 1, wl + (wl - y) * 0.52);
        const jit = (hsh(i, 44) - 0.5) * 3;
        topD += (i === 0 ? 'M' : 'L') + `${f(x)},${f(y)}`;
        refD += (i === 0 ? 'M' : 'L') + `${f(cl(x + jit, 0, w))},${f(ry)}`;
      }
      return `<line x1="0" y1="${f(wl)}" x2="${f(w)}" y2="${f(wl)}" stroke="${c.acc}" stroke-opacity="0.5" stroke-width="0.9"/>` +
        `<path d="${topD}" fill="none" stroke="${c.ink}" stroke-width="1.5"/>` +
        `<path d="${refD}" fill="none" stroke="${c.dim}" stroke-opacity="0.48" stroke-width="1.2" stroke-dasharray="4,2"/>`;
    },
    mark(on, s, c) {
      const wl = s * 0.54;
      const fuji = `M${f(s * 0.14)},${f(wl)}L${f(s * 0.42)},${f(s * 0.18)}H${f(s * 0.58)}L${f(s * 0.86)},${f(wl)}`;
      if (!on) {
        return `<line x1="${f(s * 0.1)}" y1="${f(wl)}" x2="${f(s * 0.9)}" y2="${f(wl)}" stroke="${c.dim}" stroke-opacity="0.5" stroke-width="1"/>` +
          `<path d="${fuji}" fill="none" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="1.1"/>`;
      }
      const refl = pLine(s * 0.22, s * 0.64, s * 0.78, s * 0.64) + pLine(s * 0.3, s * 0.74, s * 0.7, s * 0.74) + pLine(s * 0.4, s * 0.84, s * 0.6, s * 0.84);
      return `<path d="${fuji}Z" fill="${c.ink}" fill-opacity="0.16" stroke="${c.ink}" stroke-width="1.4"/>` +
        `<path d="M${f(s * 0.37)},${f(s * 0.27)}L${f(s * 0.42)},${f(s * 0.18)}H${f(s * 0.58)}L${f(s * 0.63)},${f(s * 0.27)}Z" fill="${c.acc}"/>` +
        `<line x1="${f(s * 0.08)}" y1="${f(wl)}" x2="${f(s * 0.92)}" y2="${f(wl)}" stroke="${c.ink}" stroke-opacity="0.7" stroke-width="1"/>` +
        `<path d="${refl}" stroke="${c.dim}" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round"/>`;
    },
    cell(on, today, s, c) {
      const wl = s * 0.52;
      let out = `<line x1="${f(s * 0.12)}" y1="${f(wl)}" x2="${f(s * 0.88)}" y2="${f(wl)}" stroke="${c.dim}" stroke-opacity="0.5" stroke-width="0.9"/>`;
      if (on) {
        out += `<path d="M${f(s * 0.2)},${f(wl)}L${f(s * 0.5)},${f(s * 0.18)}L${f(s * 0.8)},${f(wl)}Z" fill="${c.ink}" fill-opacity="0.9"/>` +
          `<path d="${pLine(s * 0.24, s * 0.64, s * 0.76, s * 0.64) + pLine(s * 0.36, s * 0.76, s * 0.64, s * 0.76)}" stroke="${c.dim}" stroke-opacity="0.62" stroke-width="1.2" stroke-linecap="round"/>`;
      }
      if (today) {
        out += `<rect x="${f(s * 0.05)}" y="${f(s * 0.05)}" width="${f(s * 0.9)}" height="${f(s * 0.9)}" rx="2" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, s * 0.07))}"/>` +
          `<circle cx="${f(s * 0.5)}" cy="${f(s * 0.2)}" r="${f(s * 0.07)}" fill="${c.acc}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const fuji = `M${f(cx - r * 0.72)},${f(cy)}L${f(cx - r * 0.14)},${f(cy - r * 0.56)}H${f(cx + r * 0.14)}L${f(cx + r * 0.72)},${f(cy)}Z`;
      let ripples = '';
      for (let k = 1; k <= 4; k++) {
        const y = cy + k * r * 0.15;
        const hw = r * (0.68 - k * 0.12);
        const jit = (k % 2 === 0 ? 1 : -1) * r * 0.06;
        ripples += pLine(cx - hw + jit, y, cx + hw + jit, y);
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="${f(s * 0.03)}"/>` +
        `<path d="${fuji}" fill="${c.ink}" fill-opacity="0.22" stroke="${c.ink}" stroke-width="${f(s * 0.032)}"/>` +
        `<line x1="${f(cx - r * 0.92)}" y1="${f(cy)}" x2="${f(cx + r * 0.92)}" y2="${f(cy)}" stroke="${c.acc}" stroke-width="${f(s * 0.03)}"/>` +
        `<path d="${ripples}" stroke="${c.dim}" stroke-opacity="0.65" stroke-width="${f(s * 0.03)}" stroke-linecap="round"/>` +
        `<circle cx="${f(cx - r * 0.46)}" cy="${f(cy - r * 0.44)}" r="${f(s * 0.035)}" fill="${c.acc}"/>` +
        `<circle cx="${f(cx + r * 0.48)}" cy="${f(cy - r * 0.38)}" r="${f(s * 0.03)}" fill="${c.acc}"/>`;
    },
    sep(w, c) {
      const m = w * 0.5;
      return `<line x1="1" y1="4.5" x2="${f(w - 1)}" y2="4.5" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="1"/>` +
        `<path d="M${f(m - 9)},4.5L${f(m - 2)},1H${f(m + 2)}L${f(m + 9)},4.5" fill="none" stroke="${c.acc}" stroke-width="1.1"/>` +
        `<line x1="${f(m - 26)}" y1="6.8" x2="${f(m + 24)}" y2="6.8" stroke="${c.dim}" stroke-opacity="0.52" stroke-width="0.9" stroke-dasharray="7,3"/>` +
        `<line x1="${f(m - 14)}" y1="8.8" x2="${f(m + 16)}" y2="8.8" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.8" stroke-dasharray="5,3"/>`;
    }
  };

  // =========================================================================
  // 45 — Cột điện tuyết: nốt nhạc và chim trên năm sợi dây điện
  // =========================================================================
  KIT['45'] = {
    bar(p, w, h, c) {
      p = cl(p);
      // 5 horizontal staff power wires
      let staff = '';
      const y0 = Math.max(1.5, h * 0.16), y1 = h - Math.max(1.5, h * 0.16);
      const step = (y1 - y0) / 4;
      for (let k = 0; k < 5; k++) staff += pLine(2, y0 + k * step, w - 2, y0 + k * step);
      staff += pLine(2, y0, 2, y1) + pLine(w - 2, y0, w - 2, y1);

      const n = Math.max(6, Math.min(14, Math.round(w / 24)));
      let onHeads = '', onStems = '', offHeads = '', beams = '';
      const nr = Math.max(1.4, Math.min(2.8, step * 0.75));
      for (let i = 0; i < n; i++) {
        const frac = (i + 0.5) / n;
        const x = 6 + frac * (w - 12);
        const lineIdx = Math.floor(hsh(i, 45) * 4.99);
        const ny = y0 + lineIdx * step;
        if (frac <= p && p > 0.005) {
          onHeads += pDot(x, ny, nr);
          const stemTop = Math.max(0.8, ny - Math.min(h * 0.45, 7));
          onStems += pLine(x + nr * 0.8, ny, x + nr * 0.8, stemTop);
          if (i % 2 === 1) {
            const px = 6 + ((i - 0.5) / n) * (w - 12);
            const pny = y0 + Math.floor(hsh(i - 1, 45) * 4.99) * step;
            const pTop = Math.max(0.8, pny - Math.min(h * 0.45, 7));
            beams += pLine(px + nr * 0.8, pTop, x + nr * 0.8, stemTop);
          }
        } else {
          offHeads += pDot(x, ny, nr * 0.8);
        }
      }
      return `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="0.7"/>` +
        `<path d="${offHeads}" fill="none" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.9"/>` +
        `<path d="${onStems}" stroke="${c.ink}" stroke-width="1.1"/>` +
        `<path d="${beams}" stroke="${c.acc}" stroke-width="1.8"/>` +
        `<path d="${onHeads}" fill="${c.ink}"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      // 5 concentric circular staff wires between 0.66r and 0.94r
      let staff = '';
      const r0 = r * 0.66, dr = (r * 0.94 - r0) / 4;
      for (let k = 0; k < 5; k++) staff += arcD(r0 + k * dr, 0, TAU);
      const n = 14;
      let onH = '', onS = '', offH = '';
      const nr = Math.max(1.8, dr * 0.65);
      for (let i = 0; i < n; i++) {
        const frac = (i + 0.5) / n;
        const a = -PI / 2 + frac * TAU;
        const k = Math.floor(hsh(i, 45) * 4.99);
        const rk = r0 + k * dr;
        const cx = Math.cos(a) * rk, cy = Math.sin(a) * rk;
        if (frac <= p && p > 0.005) {
          onH += pDot(cx, cy, nr);
          const rOut = Math.min(r * 0.97, rk + dr * 1.6);
          onS += pLine(cx, cy, Math.cos(a + 0.04) * rOut, Math.sin(a + 0.04) * rOut);
        } else {
          offH += pDot(cx, cy, nr * 0.78);
        }
      }
      return `<path d="${staff}" fill="none" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="0.75"/>` +
        `<path d="${arcD(r0 + dr * 2, -PI / 2, -PI / 2 + p * TAU)}" fill="none" stroke="${c.acc}" stroke-opacity="0.5" stroke-width="1.4"/>` +
        `<path d="${offH}" fill="none" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.9"/>` +
        `<path d="${onS}" stroke="${c.ink}" stroke-width="1.2"/>` +
        `<path d="${onH}" fill="${c.acc}"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      let staff = '';
      for (let k = 0; k < 5; k++) {
        const y = h * (0.18 + k * 0.16);
        staff += pLine(0, y, w, y);
      }
      const slot = w / n;
      let stems = '', heads = '', beams = '';
      const nr = Math.max(1.5, Math.min(3.2, slot * 0.34));
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * slot;
        const bh = Math.max(3, arr[i] * (h - nr * 2 - 2));
        const y = h - bh;
        stems += pLine(x + nr * 0.6, h, x + nr * 0.6, y);
        heads += pDot(x, y, nr);
        if (i > 0 && i % 2 === 1) {
          const px = (i - 0.5) * slot;
          const py = h - Math.max(3, arr[i - 1] * (h - nr * 2 - 2));
          beams += pLine(px + nr * 0.6, py, x + nr * 0.6, y);
        }
      }
      return `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.26" stroke-width="0.7"/>` +
        `<path d="${stems}" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="1.1"/>` +
        `<path d="${beams}" stroke="${c.acc}" stroke-opacity="0.85" stroke-width="1.6"/>` +
        `<path d="${heads}" fill="${c.ink}"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      let staff = '';
      for (let k = 0; k < 5; k++) staff += pLine(0, pad + (k / 4) * (h - pad * 2), w, pad + (k / 4) * (h - pad * 2));
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const slur = smoothD(pts, 0.3);
      let heads = '', stems = '';
      const step = Math.max(1, Math.floor(n / 8));
      for (let i = 0; i < n; i += step) {
        const [x, y] = pts[i];
        heads += pDot(x, y, 2.2);
        stems += pLine(x + 2, y, x + 2, Math.max(1, y - 7));
      }
      return `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="0.7"/>` +
        `<path d="${slur}" fill="none" stroke="${c.ink}" stroke-width="1.5"/>` +
        `<path d="${stems}" stroke="${c.ink}" stroke-width="1.1"/>` +
        `<path d="${heads}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      let staff = '';
      for (let k = 0; k < 5; k++) {
        const y = s * (0.2 + k * 0.15);
        staff += pLine(s * 0.08, y, s * 0.92, y);
      }
      if (!on) {
        return `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="0.9"/>`;
      }
      return `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="0.8"/>` +
        `<path d="M${f(s * 0.36)},${f(s * 0.7)}V${f(s * 0.24)}L${f(s * 0.74)},${f(s * 0.16)}V${f(s * 0.62)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.3, s * 0.07))}" stroke-linejoin="round"/>` +
        `<ellipse cx="${f(s * 0.3)}" cy="${f(s * 0.7)}" rx="${f(s * 0.1)}" ry="${f(s * 0.075)}" fill="${c.acc}"/>` +
        `<ellipse cx="${f(s * 0.68)}" cy="${f(s * 0.62)}" rx="${f(s * 0.1)}" ry="${f(s * 0.075)}" fill="${c.acc}"/>`;
    },
    cell(on, today, s, c) {
      let staff = '';
      for (let k = 0; k < 4; k++) staff += pLine(s * 0.1, s * (0.24 + k * 0.17), s * 0.9, s * (0.24 + k * 0.17));
      let out = `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="0.8"/>`;
      if (on) {
        out += `<path d="M${f(s * 0.54)},${f(s * 0.68)}V${f(s * 0.22)}Q${f(s * 0.76)},${f(s * 0.28)} ${f(s * 0.74)},${f(s * 0.44)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.4, s * 0.08))}" stroke-linecap="round"/>` +
          `<ellipse cx="${f(s * 0.44)}" cy="${f(s * 0.68)}" rx="${f(s * 0.14)}" ry="${f(s * 0.1)}" fill="${c.acc}"/>`;
      }
      if (today) {
        out += `<path d="M${f(s * 0.12)},${f(s * 0.12)}V${f(s * 0.88)}M${f(s * 0.88)},${f(s * 0.12)}V${f(s * 0.88)}" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.08))}" stroke-linecap="round"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      let staff = '';
      for (let k = -2; k <= 2; k++) {
        const y = cy + k * r * 0.22;
        const dx = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))) * 0.94;
        staff += `M${f(cx - dx)},${f(y)}Q${f(cx)},${f(y + r * 0.1)} ${f(cx + dx)},${f(y)}`;
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.14" stroke="${c.dim}" stroke-width="${f(s * 0.032)}"/>` +
        `<path d="${staff}" fill="none" stroke="${c.dim}" stroke-opacity="0.58" stroke-width="${f(s * 0.02)}"/>` +
        `<path d="M${f(cx - r * 0.2)},${f(cy + r * 0.22)}V${f(cy - r * 0.34)}L${f(cx + r * 0.32)},${f(cy - r * 0.46)}V${f(cy + r * 0.1)}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.045)}"/>` +
        `<ellipse cx="${f(cx - r * 0.28)}" cy="${f(cy + r * 0.22)}" rx="${f(r * 0.13)}" ry="${f(r * 0.09)}" fill="${c.acc}"/>` +
        `<ellipse cx="${f(cx + r * 0.24)}" cy="${f(cy + r * 0.1)}" rx="${f(r * 0.13)}" ry="${f(r * 0.09)}" fill="${c.acc}"/>` +
        `<path d="${pBird(cx + r * 0.34, cy - r * 0.42, s * 0.045, -1)}" fill="${c.ink}"/>`;
    },
    sep(w, c) {
      let staff = '';
      for (let k = 0; k < 5; k++) staff += pLine(1, 1 + k * 2, w - 1, 1 + k * 2);
      const m = w * 0.5;
      return `<path d="${staff}" stroke="${c.dim}" stroke-opacity="0.42" stroke-width="0.7"/>` +
        `<path d="M${f(m - 7)},7V2L${f(m + 7)},1V6" fill="none" stroke="${c.ink}" stroke-width="1.2"/>` +
        `<circle cx="${f(m - 8.5)}" cy="7" r="1.6" fill="${c.acc}"/>` +
        `<circle cx="${f(m + 5.5)}" cy="6" r="1.6" fill="${c.acc}"/>`;
    }
  };

  // =========================================================================
  // 46 — Thành phố số: chấm đèn thành phố: lưới chấm sáng tối
  // =========================================================================
  KIT['46'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const rows = h >= 16 ? 3 : 2;
      const sp = Math.max(4, h / rows);
      const cols = Math.max(12, Math.min(48, Math.floor(w / sp)));
      const dx = w / cols, dy = h / rows;
      const rad = Math.max(1, Math.min(dx, dy) * 0.34);
      let dimD = '', accD = '', inkD = '';
      for (let i = 0; i < cols; i++) {
        const frac = (i + 0.5) / cols;
        const x = (i + 0.5) * dx;
        for (let r = 0; r < rows; r++) {
          const y = (r + 0.5) * dy;
          const v = hsh(i * 7 + r * 29, 46);
          if (frac <= p && p > 0.005) {
            if (v > 0.56 || p - frac < 1.3 / cols) inkD += pDot(x, y, rad);
            else if (v > 0.2) accD += pDot(x, y, rad * 0.85);
            else dimD += pDot(x, y, rad * 0.65);
          } else {
            dimD += pDot(x, y, rad * 0.6);
          }
        }
      }
      return `<path d="${dimD}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<path d="${accD}" fill="${c.acc}" fill-opacity="0.82"/>` +
        `<path d="${inkD}" fill="${c.ink}" fill-opacity="0.96"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const tracks = [r * 0.69, r * 0.81, r * 0.93];
      const n = 28;
      const rad = Math.max(1.3, r * 0.036);
      let dimD = '', accD = '', inkD = '';
      for (let i = 0; i < n; i++) {
        const frac = (i + 0.5) / n;
        const a = -PI / 2 + frac * TAU;
        for (let k = 0; k < 3; k++) {
          const cx = Math.cos(a) * tracks[k], cy = Math.sin(a) * tracks[k];
          const v = hsh(i * 13 + k * 5, 46);
          if (frac <= p && p > 0.005) {
            if (v > 0.52 || p - frac < 1.3 / n) inkD += pDot(cx, cy, rad);
            else if (v > 0.18) accD += pDot(cx, cy, rad * 0.85);
            else dimD += pDot(cx, cy, rad * 0.55);
          } else {
            dimD += pDot(cx, cy, rad * 0.55);
          }
        }
      }
      return `<path d="${dimD}" fill="${c.dim}" fill-opacity="0.2"/>` +
        `<path d="${accD}" fill="${c.acc}" fill-opacity="0.82"/>` +
        `<path d="${inkD}" fill="${c.ink}" fill-opacity="0.96"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n;
      const rows = Math.max(4, Math.min(10, Math.round(h / 5)));
      const dy = h / rows;
      const rad = Math.max(1, Math.min(slot * 0.34, dy * 0.35));
      let dimD = '', accD = '', inkD = '';
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * slot;
        const litRows = Math.round(arr[i] * rows);
        for (let r = 0; r < rows; r++) {
          const y = h - (r + 0.5) * dy;
          if (r < litRows) {
            const vH = hsh(i * 17 + r * 3, 46);
            if (r === litRows - 1 || vH > 0.62) inkD += pDot(x, y, rad);
            else if (vH > 0.18) accD += pDot(x, y, rad * 0.85);
            else dimD += pDot(x, y, rad * 0.6);
          } else if (r === 0) {
            dimD += pDot(x, y, rad * 0.55);
          }
        }
      }
      return `<path d="${dimD}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<path d="${accD}" fill="${c.acc}" fill-opacity="0.84"/>` +
        `<path d="${inkD}" fill="${c.ink}" fill-opacity="0.98"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(4, h * 0.12);
      let grid = '', trail = '', nodes = '', halos = '';
      for (let gxI = 0; gxI < 12; gxI++) {
        for (let gyI = 0; gyI < 3; gyI++) {
          grid += pDot(((gxI + 0.5) / 12) * w, ((gyI + 0.5) / 3) * h, 1);
        }
      }
      for (let i = 0; i < n; i++) {
        const x = gx(i, n, w, pad), y = gy(arr[i], h, pad);
        trail += (i === 0 ? 'M' : 'L') + `${f(x)},${f(y)}`;
        nodes += pDot(x, y, 2);
        if (arr[i] > 0.65) halos += pDot(x, y, 4);
      }
      return `<path d="${grid}" fill="${c.dim}" fill-opacity="0.18"/>` +
        `<path d="${trail}" fill="none" stroke="${c.acc}" stroke-opacity="0.65" stroke-width="1.4" stroke-dasharray="2,2"/>` +
        `<path d="${halos}" fill="${c.acc}" fill-opacity="0.28"/>` +
        `<path d="${nodes}" fill="${c.ink}"/>`;
    },
    mark(on, s, c) {
      let dimD = '', accD = '', inkD = '';
      const rad = s * 0.09;
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 3; col++) {
          const cx = s * (0.22 + col * 0.28), cy = s * (0.22 + r * 0.28);
          if (!on) {
            dimD += pDot(cx, cy, rad * 0.72);
          } else {
            const isCheck = (r === 1 && col === 0) || (r === 2 && col === 1) || (r === 1 && col === 2) || (r === 0 && col === 2);
            if (isCheck) inkD += pDot(cx, cy, rad * 1.15);
            else accD += pDot(cx, cy, rad * 0.75);
          }
        }
      }
      return (dimD ? `<path d="${dimD}" fill="${c.dim}" fill-opacity="0.32"/>` : '') +
        (accD ? `<path d="${accD}" fill="${c.acc}" fill-opacity="0.42"/>` : '') +
        (inkD ? `<path d="${inkD}" fill="${c.ink}"/>` : '');
    },
    cell(on, today, s, c) {
      let d1 = '', d2 = '';
      const rad = s * 0.085;
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 3; col++) {
          const cx = s * (0.24 + col * 0.26), cy = s * (0.24 + r * 0.26);
          if (on) {
            if ((r + col) % 2 === 0) d1 += pDot(cx, cy, rad * 1.15);
            else d2 += pDot(cx, cy, rad * 0.85);
          } else if (r !== 1 || col !== 1) {
            d2 += pDot(cx, cy, rad * 0.6);
          }
        }
      }
      let out = on
        ? `<path d="${d2}" fill="${c.acc}" fill-opacity="0.82"/><path d="${d1}" fill="${c.ink}"/>`
        : `<path d="${d2}" fill="${c.dim}" fill-opacity="0.26"/>`;
      if (today) {
        const cd = pDot(s * 0.09, s * 0.09, s * 0.065) + pDot(s * 0.91, s * 0.09, s * 0.065) +
          pDot(s * 0.91, s * 0.91, s * 0.065) + pDot(s * 0.09, s * 0.91, s * 0.065);
        out += `<rect x="${f(s * 0.06)}" y="${f(s * 0.06)}" width="${f(s * 0.88)}" height="${f(s * 0.88)}" fill="none" stroke="${c.acc}" stroke-opacity="0.7" stroke-width="1" stroke-dasharray="2,2"/>` +
          `<path d="${cd}" fill="${c.acc}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      let dimD = '', accD = '', inkD = '';
      const rings = [0.22, 0.44, 0.68, 0.9];
      const counts = [6, 12, 18, 24];
      for (let k = 0; k < rings.length; k++) {
        const rr = r * rings[k], n = counts[k];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          const v = hsh(i * 11 + k * 7, 46);
          const dr = s * (k < 2 ? 0.032 : 0.022);
          if (k === 0 || v > 0.65) inkD += pDot(x, y, dr);
          else if (v > 0.28) accD += pDot(x, y, dr * 0.9);
          else dimD += pDot(x, y, dr * 0.7);
        }
      }
      return `<path d="${dimD}" fill="${c.dim}" fill-opacity="0.32"/>` +
        `<path d="${accD}" fill="${c.acc}" fill-opacity="0.82"/>` +
        `<path d="${inkD}" fill="${c.ink}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.055)}" fill="${c.acc}"/>`;
    },
    sep(w, c) {
      const n = Math.max(14, Math.min(48, Math.round(w / 9)));
      let dimD = '', accD = '', inkD = '';
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * w;
        const dist = Math.abs((i + 0.5) / n - 0.5);
        const y = 3 + hsh(i, 46) * 4;
        if (dist < 0.16) inkD += pDot(x, y, 1.5);
        else if (dist < 0.34) accD += pDot(x, y, 1.2);
        else dimD += pDot(x, 5, 0.95);
      }
      return `<path d="${dimD}" fill="${c.dim}" fill-opacity="0.35"/>` +
        `<path d="${accD}" fill="${c.acc}" fill-opacity="0.78"/>` +
        `<path d="${inkD}" fill="${c.ink}"/>`;
    }
  };

  // =========================================================================
  // 47 — Vết trên tuyết: vết lõm trên tuyết và dấu giày, bóng trong
  // =========================================================================
  KIT['47'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const n = Math.max(5, Math.min(12, Math.round(w / 28)));
      const slot = w / n;
      const sc = Math.max(1.2, Math.min(2.6, h * 0.14));
      let offBoots = '', onBoots = '', onShad = '', lead = '';
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slot;
        const cy = h * (i % 2 === 0 ? 0.36 : 0.64);
        const ang = i % 2 === 0 ? -0.14 : 0.14;
        const bp = pBoot(cx, cy, sc, ang);
        const frac = (i + 0.5) / n;
        if (frac <= p && p > 0.005) {
          onShad += pBoot(cx - 0.8, cy - 0.8, sc, ang);
          if (p - frac < 1.15 / n) lead += bp;
          else onBoots += bp;
        } else {
          offBoots += bp;
        }
      }
      // Recessed snow trench trough
      return `<rect x="1" y="1" width="${f(w - 2)}" height="${f(h - 2)}" rx="${f(h * 0.4)}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.9"/>` +
        `<path d="M${f(h * 0.5)},2H${f(w - h * 0.5)}" stroke="${c.ink}" stroke-opacity="0.32" stroke-width="1.2" stroke-linecap="round"/>` +
        `<path d="${offBoots}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<path d="${onShad}" fill="${c.ink}" fill-opacity="0.38"/>` +
        `<path d="${onBoots}" fill="${c.ink}" fill-opacity="0.88"/>` +
        `<path d="${lead}" fill="${c.acc}" fill-opacity="0.95"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const rMid = r * 0.81, n = 14;
      const sc = Math.max(1.4, r * 0.032);
      let offB = '', onB = '', lead = '';
      for (let i = 0; i < n; i++) {
        const frac = (i + 0.5) / n;
        const a = -PI / 2 + frac * TAU;
        const rr = rMid + (i % 2 === 0 ? -r * 0.045 : r * 0.045);
        const cx = Math.cos(a) * rr, cy = Math.sin(a) * rr;
        const bp = pBoot(cx, cy, sc, a + PI / 2);
        if (frac <= p && p > 0.005) {
          if (p - frac < 1.15 / n) lead += bp;
          else onB += bp;
        } else {
          offB += bp;
        }
      }
      return `<circle cx="0" cy="0" r="${f(rMid)}" fill="none" stroke="${c.dim}" stroke-opacity="0.18" stroke-width="${f(r * 0.24)}"/>` +
        `<circle cx="0" cy="0" r="${f(r * 0.93)}" fill="none" stroke="${c.ink}" stroke-opacity="0.25" stroke-width="1"/>` +
        `<path d="${offB}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<path d="${onB}" fill="${c.ink}" fill-opacity="0.86"/>` +
        `<path d="${lead}" fill="${c.acc}"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n, bw = Math.max(2.6, slot * 0.68);
      let pits = '', innerShad = '', markers = '';
      for (let i = 0; i < n; i++) {
        const x = i * slot + (slot - bw) * 0.5;
        const bh = Math.max(4, arr[i] * (h - 2));
        const y = h - bh;
        const rx = Math.min(bw * 0.45, bh * 0.4);
        pits += `M${f(x)},${f(y + rx)}A${f(rx)},${f(rx)} 0 0,1 ${f(x + bw)},${f(y + rx)}V${f(h)}H${f(x)}Z`;
        // Top-left recessed inner shadow arc inside each snow trough
        innerShad += `M${f(x + 0.9)},${f(h - 1)}V${f(y + rx)}A${f(rx)},${f(rx)} 0 0,1 ${f(x + bw * 0.85)},${f(y + 1)}`;
        if (arr[i] > 0.65) markers += pDot(x + bw * 0.5, y + rx, Math.min(2, bw * 0.25));
      }
      return `<path d="${pits}" fill="${c.dim}" fill-opacity="0.26"/>` +
        `<path d="${innerShad}" fill="none" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="1.4" stroke-linecap="round"/>` +
        `<path d="${markers}" fill="${c.acc}"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const groove = smoothD(pts, 0.28);
      const innerShad = smoothD(pts.map(([x, y]) => [cl(x - 1, 0, w), cl(y - 1.2, 0.5, h)]), 0.28);
      let poles = '';
      for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 7))) {
        poles += pDot(pts[i][0], pts[i][1], 2.2);
      }
      return `<path d="${groove}" fill="none" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="5.5" stroke-linecap="round"/>` +
        `<path d="${innerShad}" fill="none" stroke="${c.ink}" stroke-opacity="0.88" stroke-width="1.8" stroke-linecap="round"/>` +
        `<path d="${poles}" fill="${c.acc}"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      if (!on) {
        return `<rect x="${f(s * 0.12)}" y="${f(s * 0.12)}" width="${f(s * 0.76)}" height="${f(s * 0.76)}" rx="${f(s * 0.22)}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.1"/>` +
          `<path d="M${f(s * 0.22)},${f(s * 0.22)}H${f(s * 0.74)}" stroke="${c.ink}" stroke-opacity="0.3" stroke-width="1.2" stroke-linecap="round"/>`;
      }
      const bp = pBoot(cx, cy, s * 0.11, -PI / 2);
      const sh = pBoot(cx - s * 0.04, cy - s * 0.04, s * 0.11, -PI / 2);
      return `<path d="${sh}" fill="${c.dim}" fill-opacity="0.42"/>` +
        `<path d="${bp}" fill="${c.ink}" fill-opacity="0.92"/>` +
        `<circle cx="${f(cx)}" cy="${f(s * 0.72)}" r="${f(s * 0.075)}" fill="${c.acc}"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      let out = `<rect x="${f(s * 0.1)}" y="${f(s * 0.1)}" width="${f(s * 0.8)}" height="${f(s * 0.8)}" rx="${f(s * 0.22)}" fill="${c.dim}" fill-opacity="${on ? '0.24' : '0.12'}"/>`;
      if (on) {
        out += `<path d="${pBoot(cx, cy, s * 0.1, -PI / 2)}" fill="${c.ink}" fill-opacity="0.92"/>`;
      } else {
        out += `<path d="M${f(s * 0.24)},${f(s * 0.24)}Q${f(s * 0.5)},${f(s * 0.18)} ${f(s * 0.76)},${f(s * 0.24)}" fill="none" stroke="${c.ink}" stroke-opacity="0.32" stroke-width="1.1" stroke-linecap="round"/>`;
      }
      if (today) {
        out += `<rect x="${f(s * 0.04)}" y="${f(s * 0.04)}" width="${f(s * 0.92)}" height="${f(s * 0.92)}" rx="${f(s * 0.26)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.08))}"/>` +
          `<polygon points="${f(s * 0.74)},${f(s * 0.12)} ${f(s * 0.88)},${f(s * 0.26)} ${f(s * 0.74)},${f(s * 0.26)}" fill="${c.acc}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const b1 = pBoot(cx - r * 0.28, cy + r * 0.14, s * 0.075, -PI * 0.56);
      const b2 = pBoot(cx + r * 0.28, cy - r * 0.14, s * 0.075, -PI * 0.44);
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.22" stroke="${c.dim}" stroke-width="${f(s * 0.03)}"/>` +
        `<path d="M${f(cx - r * 0.72)},${f(cy + r * 0.48)}A${f(r * 0.86)},${f(r * 0.86)} 0 0,1 ${f(cx + r * 0.52)},${f(cy - r * 0.7)}" fill="none" stroke="${c.ink}" stroke-opacity="0.52" stroke-width="${f(s * 0.05)}" stroke-linecap="round"/>` +
        `<path d="${b1 + b2}" fill="${c.ink}" fill-opacity="0.9"/>` +
        `<polygon points="${f(cx)},${f(cy - r * 0.64)} ${f(cx + r * 0.14)},${f(cy - r * 0.44)} ${f(cx - r * 0.14)},${f(cy - r * 0.44)}" fill="${c.acc}"/>`;
    },
    sep(w, c) {
      const n = Math.max(6, Math.min(18, Math.round(w / 24)));
      const slot = w / n;
      let boots = '';
      for (let i = 0; i < n; i++) {
        boots += pBoot((i + 0.5) * slot, i % 2 === 0 ? 3.5 : 6.5, 1.15, i % 2 === 0 ? -0.1 : 0.1);
      }
      return `<line x1="2" y1="5" x2="${f(w - 2)}" y2="5" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="2.4" stroke-linecap="round"/>` +
        `<path d="${boots}" fill="${c.ink}" fill-opacity="0.72"/>` +
        `<circle cx="${f(w * 0.5)}" cy="5" r="2.2" fill="${c.acc}"/>`;
    }
  };

  // =========================================================================
  // 48 — Poster tên lửa: poster vũ trụ thập niên 60: tên lửa, vòng tròn phẳng, tia sao
  // =========================================================================
  KIT['48'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const cy = h * 0.5;
      const sc = Math.max(1.2, Math.min(3.2, h * 0.16));
      const rx = cl(sc * 3.2 + p * (w - sc * 7.2), sc * 3.2, w - sc * 4);
      const rkt = pRocket(rx, cy, sc, 0);
      // Geometric planet milestones along track
      let planets = '';
      for (let k = 1; k <= 3; k++) {
        const px = w * (k * 0.25);
        planets += pDot(px, cy, Math.min(h * 0.24, 3.5));
      }
      return `<line x1="2" y1="${f(cy)}" x2="${f(w - 2)}" y2="${f(cy)}" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="1.2" stroke-dasharray="4,3"/>` +
        `<path d="${planets}" fill="${c.dim}" fill-opacity="0.35"/>` +
        (p > 0.01 ? `<rect x="2" y="${f(cy - h * 0.22)}" width="${f(Math.max(1, rx - sc * 2.4))}" height="${f(h * 0.44)}" fill="${c.acc}" fill-opacity="0.78"/>` +
          `<line x1="2" y1="${f(cy)}" x2="${f(Math.max(2, rx - sc * 2.4))}" y2="${f(cy)}" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, h * 0.14))}"/>` : '') +
        `<path d="${rkt.fins}" fill="${c.acc}"/>` +
        `<path d="${rkt.body}" fill="${c.ink}"/>` +
        `<path d="${pStar4(w - Math.min(6, h * 0.4), cy, Math.min(4.5, h * 0.34))}" fill="${c.ink}" fill-opacity="${p > 0.92 ? '1' : '0.45'}"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const rMid = r * 0.81;
      const a0 = -PI / 2, a1 = a0 + p * TAU;
      let stars = '';
      for (let k = 0; k < 4; k++) {
        const a = -PI / 2 + (k * PI) / 2;
        stars += pStar4(Math.cos(a) * rMid, Math.sin(a) * rMid, Math.max(3, r * 0.06));
      }
      const rx = Math.cos(a1) * rMid, ry = Math.sin(a1) * rMid;
      const rkt = pRocket(rx, ry, Math.max(1.8, r * 0.042), a1 + PI / 2);
      return `<circle cx="0" cy="0" r="${f(rMid)}" fill="none" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="1.4" stroke-dasharray="5,4"/>` +
        `<circle cx="0" cy="0" r="${f(r * 0.67)}" fill="none" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="1"/>` +
        `<path d="${stars}" fill="${c.dim}" fill-opacity="0.45"/>` +
        (p > 0.008 ? `<path d="${arcD(rMid, a0, a1)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(3, r * 0.08))}"/>` +
          `<path d="${arcD(rMid, a0, a1)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, r * 0.025))}"/>` : '') +
        `<path d="${rkt.fins}" fill="${c.acc}"/>` +
        `<path d="${rkt.body}" fill="${c.ink}"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n, bw = Math.max(2, slot * 0.56);
      let shafts = '', cones = '', stars = '';
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slot;
        const bh = Math.max(4, arr[i] * (h - 4));
        const y = h - bh;
        const coneH = Math.min(bw * 1.1, bh * 0.45);
        shafts += pRect(cx - bw * 0.5, y + coneH, bw, Math.max(1, bh - coneH));
        cones += `M${f(cx)},${f(y)}L${f(cx + bw * 0.5)},${f(y + coneH)}H${f(cx - bw * 0.5)}Z`;
        if (arr[i] > 0.72 && y > 4) stars += pStar4(cx, Math.max(2.5, y - 3), 2.4);
      }
      return `<path d="${shafts}" fill="${c.ink}" fill-opacity="0.88"/>` +
        `<path d="${cones}" fill="${c.acc}" fill-opacity="0.95"/>` +
        `<path d="${stars}" fill="${c.dim}"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(5, h * 0.14);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const curve = smoothD(pts, 0.28);
      let planets = '', stars = '';
      const step = Math.max(1, Math.floor(n / 5));
      for (let i = 0; i < n; i += step) {
        if (i % (step * 2) === 0) planets += pDot(pts[i][0], pts[i][1], 3);
        else stars += pStar4(pts[i][0], pts[i][1], 3.8);
      }
      return `<line x1="0" y1="${f(h * 0.5)}" x2="${f(w)}" y2="${f(h * 0.5)}" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="1"/>` +
        `<path d="${curve}" fill="none" stroke="${c.acc}" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="${curve}" fill="none" stroke="${c.ink}" stroke-width="1" stroke-dasharray="6,4"/>` +
        `<path d="${planets}" fill="${c.dim}"/>` +
        `<path d="${stars}" fill="${c.ink}"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      if (!on) {
        return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.36)}" fill="${c.dim}" fill-opacity="0.16" stroke="${c.dim}" stroke-opacity="0.52" stroke-width="1.2" stroke-dasharray="3,2"/>` +
          `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.12)}" fill="${c.dim}" fill-opacity="0.35"/>`;
      }
      const rkt = pRocket(cx, cy + s * 0.04, s * 0.11, -PI / 2);
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.42)}" fill="${c.dim}" fill-opacity="0.24"/>` +
        `<path d="${rkt.fins}" fill="${c.acc}"/>` +
        `<path d="${rkt.body}" fill="${c.ink}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy - s * 0.03)}" r="${f(s * 0.06)}" fill="${c.acc}"/>` +
        `<path d="${pStar4(s * 0.8, s * 0.22, s * 0.12)}" fill="${c.ink}"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      let out = '';
      if (on) {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.34)}" fill="${c.acc}" fill-opacity="0.9"/>` +
          `<path d="${pStar4(cx, cy, s * 0.24)}" fill="${c.ink}"/>`;
      } else {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.18)}" fill="${c.dim}" fill-opacity="0.32"/>`;
      }
      if (today) {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.45)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, s * 0.07))}"/>` +
          `<path d="${pLine(cx, s * 0.02, cx, s * 0.14) + pLine(cx, s * 0.86, cx, s * 0.98) + pLine(s * 0.02, cy, s * 0.14, cy) + pLine(s * 0.86, cy, s * 0.98, cy)}" stroke="${c.acc}" stroke-width="1.3"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const rkt = pRocket(cx, cy, s * 0.105, -PI / 2);
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.dim}" fill-opacity="0.22"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.72)}" fill="none" stroke="${c.ink}" stroke-opacity="0.45" stroke-width="${f(s * 0.025)}"/>` +
        `<path d="${rkt.fins}" fill="${c.acc}"/>` +
        `<path d="${rkt.body}" fill="${c.ink}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy - s * 0.04)}" r="${f(s * 0.045)}" fill="${c.acc}"/>` +
        `<circle cx="${f(cx - r * 0.56)}" cy="${f(cy - r * 0.36)}" r="${f(r * 0.14)}" fill="${c.acc}"/>` +
        `<path d="${pStar4(cx + r * 0.54, cy - r * 0.42, r * 0.2) + pStar4(cx - r * 0.5, cy + r * 0.44, r * 0.14)}" fill="${c.ink}"/>`;
    },
    sep(w, c) {
      const m = w * 0.5;
      return `<line x1="2" y1="5" x2="${f(w - 2)}" y2="5" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.2"/>` +
        `<circle cx="${f(m)}" cy="5" r="3.8" fill="${c.acc}"/>` +
        `<path d="${pStar4(m - Math.min(26, w * 0.18), 5, 3.8) + pStar4(m + Math.min(26, w * 0.18), 5, 3.8)}" fill="${c.ink}"/>` +
        `<circle cx="${f(m - Math.min(44, w * 0.3))}" cy="5" r="1.6" fill="${c.dim}"/>` +
        `<circle cx="${f(m + Math.min(44, w * 0.3))}" cy="5" r="1.6" fill="${c.dim}"/>`;
    }
  };

  // =========================================================================
  // 49 — Tám hành tinh: hành tinh nhỏ có vành và quỹ đạo
  // =========================================================================
  KIT['49'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const cy = h * 0.5;
      const radii = [0.18, 0.24, 0.27, 0.21, 0.42, 0.36, 0.3, 0.28];
      const maxR = Math.min(h * 0.44, w / 22);
      let offP = '', onInk = '', onAcc = '', rings = '', halos = '';
      for (let i = 0; i < 8; i++) {
        const frac = (i + 0.5) / 8;
        const x = 6 + frac * (w - 12);
        const rad = Math.max(1.8, maxR * (radii[i] / 0.42));
        const hasRing = i === 5 || i === 6;
        if (frac <= p && p > 0.005) {
          if (i % 2 === 0) onInk += pDot(x, cy, rad);
          else onAcc += pDot(x, cy, rad);
          if (hasRing) rings += rotEllArc(x, cy, rad * 1.9, rad * 0.48, -20, 0, TAU, 16);
          if (p - frac < 0.14) halos += pDot(x, cy, Math.min(h * 0.47, rad + 2.5));
        } else {
          offP += pDot(x, cy, rad);
          if (hasRing) rings += rotEllArc(x, cy, rad * 1.7, rad * 0.42, -20, 0, TAU, 14);
        }
      }
      return `<line x1="2" y1="${f(cy)}" x2="${f(w - 2)}" y2="${f(cy)}" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.9"/>` +
        (p > 0.005 ? `<line x1="2" y1="${f(cy)}" x2="${f(2 + p * (w - 4))}" y2="${f(cy)}" stroke="${c.acc}" stroke-opacity="0.6" stroke-width="1.2"/>` : '') +
        `<path d="${offP}" fill="none" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="1"/>` +
        `<path d="${halos}" fill="none" stroke="${c.acc}" stroke-opacity="0.7" stroke-width="1"/>` +
        `<path d="${onInk}" fill="${c.ink}"/>` +
        `<path d="${onAcc}" fill="${c.acc}"/>` +
        `<path d="${rings}" fill="none" stroke="${c.ink}" stroke-opacity="0.82" stroke-width="0.9"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      const r1 = r * 0.74, r2 = r * 0.87;
      const sizes = [0.04, 0.052, 0.056, 0.045, 0.082, 0.072, 0.06, 0.058];
      let offP = '', onInk = '', onAcc = '', rings = '';
      for (let i = 0; i < 8; i++) {
        const frac = (i + 0.5) / 8;
        const a = -PI / 2 + frac * TAU;
        const rr = i % 2 === 0 ? r2 : r1;
        const cx = Math.cos(a) * rr, cy = Math.sin(a) * rr;
        const pr = Math.max(2, r * sizes[i]);
        const hasRing = i === 5 || i === 6;
        if (frac <= p && p > 0.005) {
          if (i % 2 === 0) onInk += pDot(cx, cy, pr);
          else onAcc += pDot(cx, cy, pr);
          if (hasRing) rings += rotEllArc(cx, cy, pr * 1.85, pr * 0.45, -24, 0, TAU, 16);
        } else {
          offP += pDot(cx, cy, pr * 0.85);
        }
      }
      return `<circle cx="0" cy="0" r="${f(r1)}" fill="none" stroke="${c.dim}" stroke-opacity="0.25" stroke-width="0.9"/>` +
        `<circle cx="0" cy="0" r="${f(r2)}" fill="none" stroke="${c.dim}" stroke-opacity="0.32" stroke-width="1"/>` +
        `<path d="${arcD(r2, -PI / 2, -PI / 2 + p * TAU)}" fill="none" stroke="${c.acc}" stroke-opacity="0.7" stroke-width="1.4"/>` +
        `<path d="${offP}" fill="none" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="1"/>` +
        `<path d="${onInk}" fill="${c.ink}"/>` +
        `<path d="${onAcc}" fill="${c.acc}"/>` +
        `<path d="${rings}" fill="none" stroke="${c.ink}" stroke-width="1"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n;
      let tethers = '', orbs = '', accOrbs = '', rings = '';
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slot;
        const rad = Math.max(1.6, Math.min(slot * 0.36, 4.5) * (0.65 + hsh(i, 49) * 0.55));
        const bh = Math.max(rad + 2, arr[i] * (h - rad - 1.5));
        const cy = h - bh;
        tethers += pLine(cx, h, cx, cy);
        if (i % 3 === 0) accOrbs += pDot(cx, cy, rad);
        else orbs += pDot(cx, cy, rad);
        if (i % 4 === 1) rings += rotEllArc(cx, cy, rad * 1.8, rad * 0.45, -22, 0, TAU, 12);
      }
      return `<path d="${tethers}" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="0.9" stroke-dasharray="2,2"/>` +
        `<path d="${orbs}" fill="${c.ink}"/>` +
        `<path d="${accOrbs}" fill="${c.acc}"/>` +
        `<path d="${rings}" fill="none" stroke="${c.ink}" stroke-opacity="0.85" stroke-width="0.9"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(6, h * 0.16);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const orbit = smoothD(pts, 0.32);
      let orbs = '', accOrbs = '', rings = '';
      const step = Math.max(1, Math.floor(n / 8));
      for (let i = 0, k = 0; i < n; i += step, k++) {
        const [x, y] = pts[i];
        const rad = 1.8 + (k % 3) * 0.9;
        if (k % 2 === 0) orbs += pDot(x, y, rad);
        else accOrbs += pDot(x, y, rad);
        if (k === 2 || k === 5) rings += rotEllArc(x, y, rad * 1.9, rad * 0.5, -20, 0, TAU, 14);
      }
      return `<path d="${orbit}" fill="none" stroke="${c.dim}" stroke-opacity="0.55" stroke-width="1.2"/>` +
        `<path d="${orbs}" fill="${c.ink}"/>` +
        `<path d="${accOrbs}" fill="${c.acc}"/>` +
        `<path d="${rings}" fill="none" stroke="${c.ink}" stroke-width="0.9"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      if (!on) {
        return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.38)}" fill="none" stroke="${c.dim}" stroke-opacity="0.42" stroke-width="1"/>` +
          `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.14)}" fill="none" stroke="${c.dim}" stroke-opacity="0.5" stroke-width="1"/>`;
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.42)}" fill="none" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="0.9"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.22)}" fill="${c.acc}"/>` +
        `<path d="${rotEllArc(cx, cy, s * 0.4, s * 0.12, -24, 0, TAU, 20)}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1.2, s * 0.07))}"/>` +
        `<circle cx="${f(cx + s * 0.32)}" cy="${f(cy - s * 0.28)}" r="${f(s * 0.065)}" fill="${c.ink}"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      let out = '';
      if (on) {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.23)}" fill="${c.ink}"/>` +
          `<path d="${rotEllArc(cx, cy, s * 0.4, s * 0.12, -24, 0, TAU, 18)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.2, s * 0.075))}"/>`;
      } else {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.15)}" fill="none" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1"/>`;
      }
      if (today) {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.44)}" fill="none" stroke="${c.acc}" stroke-width="1.2"/>` +
          `<circle cx="${f(cx + s * 0.31)}" cy="${f(cy - s * 0.31)}" r="${f(s * 0.085)}" fill="${c.acc}"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const orbR = [0.36, 0.62, 0.88];
      const angles = [0.4, 2.2, 4.1, 0.9, 3.0, 5.2, 1.5, 4.7];
      const tracks = [0, 0, 1, 1, 1, 2, 2, 2];
      let orbs = '', accOrbs = '', rings = '';
      for (let i = 0; i < 8; i++) {
        const rr = r * orbR[tracks[i]];
        const px = cx + Math.cos(angles[i]) * rr, py = cy + Math.sin(angles[i]) * rr;
        const pr = s * (0.032 + (i % 3) * 0.014);
        if (i % 2 === 0) orbs += pDot(px, py, pr);
        else accOrbs += pDot(px, py, pr);
        if (i === 5) rings += rotEllArc(px, py, pr * 2.1, pr * 0.55, -22, 0, TAU, 16);
      }
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * orbR[0])}" fill="none" stroke="${c.dim}" stroke-opacity="0.4" stroke-width="0.8"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * orbR[1])}" fill="none" stroke="${c.dim}" stroke-opacity="0.35" stroke-width="0.8"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * orbR[2])}" fill="none" stroke="${c.dim}" stroke-opacity="0.3" stroke-width="0.8"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.15)}" fill="${c.acc}"/>` +
        `<path d="${orbs}" fill="${c.ink}"/>` +
        `<path d="${accOrbs}" fill="${c.acc}"/>` +
        `<path d="${rings}" fill="none" stroke="${c.ink}" stroke-width="1.1"/>`;
    },
    sep(w, c) {
      const m = w * 0.5;
      const pts = [-0.36, -0.22, -0.1, 0, 0.1, 0.22, 0.36];
      const rs = [1.4, 2, 2.5, 3.4, 2.5, 2, 1.4];
      let orbs = '';
      for (let i = 0; i < pts.length; i++) {
        if (i !== 3) orbs += pDot(m + pts[i] * w, 5, rs[i]);
      }
      return `<line x1="2" y1="5" x2="${f(w - 2)}" y2="5" stroke="${c.dim}" stroke-opacity="0.42" stroke-width="0.8"/>` +
        `<path d="${orbs}" fill="${c.ink}" fill-opacity="0.85"/>` +
        `<circle cx="${f(m)}" cy="5" r="3.2" fill="${c.acc}"/>` +
        `<path d="${rotEllArc(m, 5, 8.5, 2.1, -18, 0, TAU, 18)}" fill="none" stroke="${c.ink}" stroke-width="1"/>`;
    }
  };

  // =========================================================================
  // 50 — Vành đai: vành đai elip nghiêng, bụi hạt
  // =========================================================================
  KIT['50'] = {
    bar(p, w, h, c) {
      p = cl(p);
      const cy = h * 0.5, rx = w * 0.48, ry = Math.max(1.6, h * 0.34);
      const deg = -Math.min(2.2, ((h * 0.1) / Math.max(1, rx)) * (180 / PI));
      const fullOuter = rotEllArc(w * 0.5, cy, rx, ry, deg, 0, TAU, 36);
      const fullInner = rotEllArc(w * 0.5, cy, rx * 0.86, ry * 0.62, deg, 0, TAU, 32);
      // Active sweeping dust-ring ribbon up to p*w + scattered cosmic dust grains
      const fx = p * w;
      let dustOn = '', dustOff = '';
      for (let i = 0; i < 30; i++) {
        const t = hsh(i, 50);
        const x = 3 + t * (w - 6);
        const y = cl(cy + (hsh(i + 17, 50) - 0.5) * (h - 2.5), 1, h - 1);
        const dr = 0.7 + hsh(i + 31, 50) * 1.1;
        if (x <= fx && p > 0.005) dustOn += pDot(x, y, dr);
        else dustOff += pDot(x, y, dr * 0.8);
      }
      return `<path d="${fullOuter}" fill="none" stroke="${c.dim}" stroke-opacity="0.28" stroke-width="1.2"/>` +
        `<path d="${fullInner}" fill="none" stroke="${c.dim}" stroke-opacity="0.2" stroke-width="0.9"/>` +
        `<path d="${dustOff}" fill="${c.dim}" fill-opacity="0.28"/>` +
        (fx > 2 ? `<path d="M2,${f(cy + ry * 0.25)}Q${f(fx * 0.5)},${f(Math.max(1, cy - ry * 0.75))} ${f(fx)},${f(cy - ry * 0.1)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.8, h * 0.2))}" stroke-linecap="round"/>` +
          `<path d="M2,${f(cy + ry * 0.45)}Q${f(fx * 0.5)},${f(Math.max(2, cy - ry * 0.2))} ${f(fx)},${f(cy + ry * 0.2)}" fill="none" stroke="${c.ink}" stroke-opacity="0.88" stroke-width="${f(Math.max(1.1, h * 0.1))}" stroke-linecap="round"/>` : '') +
        `<path d="${dustOn}" fill="${c.ink}" fill-opacity="0.92"/>`;
    },
    ring(p, r, c) {
      p = cl(p);
      // Multi-band concentric planetary rings with Cassini division + dust particles
      const rA = r * 0.94, rB = r * 0.85, rC = r * 0.72;
      const a0 = -PI / 2, a1 = a0 + p * TAU;
      let dustOn = '', dustOff = '';
      for (let i = 0; i < 36; i++) {
        const frac = i / 36;
        const a = -PI / 2 + frac * TAU + (hsh(i, 50) - 0.5) * 0.1;
        const rr = r * (0.66 + hsh(i + 13, 50) * 0.3);
        const cx = Math.cos(a) * rr, cy = Math.sin(a) * rr;
        const dr = Math.max(0.9, r * (0.012 + hsh(i + 29, 50) * 0.014));
        if (frac <= p && p > 0.005) dustOn += pDot(cx, cy, dr);
        else dustOff += pDot(cx, cy, dr * 0.8);
      }
      return `<circle cx="0" cy="0" r="${f(rA)}" fill="none" stroke="${c.dim}" stroke-opacity="0.22" stroke-width="${f(r * 0.04)}"/>` +
        `<circle cx="0" cy="0" r="${f(rB)}" fill="none" stroke="${c.dim}" stroke-opacity="0.26" stroke-width="${f(r * 0.055)}"/>` +
        `<circle cx="0" cy="0" r="${f(rC)}" fill="none" stroke="${c.dim}" stroke-opacity="0.18" stroke-width="${f(r * 0.035)}"/>` +
        `<path d="${dustOff}" fill="${c.dim}" fill-opacity="0.26"/>` +
        (p > 0.005 ? `<path d="${arcD(rA, a0, a1)}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.5, r * 0.042))}" stroke-linecap="round"/>` +
          `<path d="${arcD(rB, a0, a1)}" fill="none" stroke="${c.ink}" stroke-opacity="0.9" stroke-width="${f(Math.max(2, r * 0.055))}" stroke-linecap="round"/>` +
          `<path d="${arcD(rC, a0, a1)}" fill="none" stroke="${c.dim}" stroke-opacity="0.65" stroke-width="${f(Math.max(1.2, r * 0.03))}" stroke-linecap="round"/>` : '') +
        `<path d="${dustOn}" fill="${c.acc}" fill-opacity="0.95"/>`;
    },
    wave(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const slot = w / n;
      let slices = '', gold = '', dust = '';
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slot;
        const bh = Math.max(3, arr[i] * (h - 4));
        const y = h - bh;
        const rx = Math.max(1.8, slot * 0.44);
        // Slanted elliptical ring-slice rising from y=h
        slices += pLine(cl(cx - rx * 0.4, 0.5, w - 0.5), h, cl(cx + rx * 0.4, 0.5, w - 0.5), y + 1.5);
        const ey = Math.min(h - 2.4, y + 2);
        const ery = Math.min(1.6, bh * 0.25);
        gold += rotEllArc(cl(cx, rx + 0.5, w - rx - 0.5), ey, rx, ery, -12, 0, TAU, 10);
        if (arr[i] > 0.35) {
          dust += pDot(cl(cx + (hsh(i, 50) - 0.5) * slot, 1, w - 1), Math.max(1.2, y - 1.5), 1.1);
        }
      }
      return `<path d="${slices}" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="${f(Math.max(1.2, slot * 0.22))}" stroke-linecap="round"/>` +
        `<path d="${gold}" fill="none" stroke="${c.acc}" stroke-width="1.2"/>` +
        `<path d="${dust}" fill="${c.ink}"/>`;
    },
    line(v, w, h, c) {
      const arr = normV(v), n = arr.length;
      const pad = Math.min(6, h * 0.16);
      const pts = arr.map((val, i) => [gx(i, n, w, pad), gy(val, h, pad)]);
      const dMid = smoothD(pts, 0.32);
      const dTop = smoothD(pts.map(([x, y]) => [x, cl(y - 3, 0.5, h - 0.5)]), 0.32);
      const dBot = smoothD(pts.map(([x, y]) => [x, cl(y + 3.2, 0.5, h - 0.5)]), 0.32);
      let dust = '';
      for (let i = 0; i < n; i++) {
        const dy = (hsh(i, 50) - 0.5) * 9;
        dust += pDot(pts[i][0], cl(pts[i][1] + dy, 1, h - 1), 1.1);
      }
      return `<path d="${dBot}" fill="none" stroke="${c.dim}" stroke-opacity="0.48" stroke-width="1.1"/>` +
        `<path d="${dMid}" fill="none" stroke="${c.ink}" stroke-width="1.8"/>` +
        `<path d="${dTop}" fill="none" stroke="${c.acc}" stroke-opacity="0.88" stroke-width="1.1"/>` +
        `<path d="${dust}" fill="${c.ink}" fill-opacity="0.85"/>`;
    },
    mark(on, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      const e1 = rotEllArc(cx, cy, s * 0.44, s * 0.16, -24, 0, TAU, 22);
      if (!on) {
        return `<path d="${e1}" fill="none" stroke="${c.dim}" stroke-opacity="0.45" stroke-width="1.2"/>` +
          `<circle cx="${f(s * 0.24)}" cy="${f(s * 0.26)}" r="${f(s * 0.04)}" fill="${c.dim}" fill-opacity="0.4"/>` +
          `<circle cx="${f(s * 0.78)}" cy="${f(s * 0.74)}" r="${f(s * 0.04)}" fill="${c.dim}" fill-opacity="0.4"/>`;
      }
      const e2 = rotEllArc(cx, cy, s * 0.34, s * 0.11, -24, 0, TAU, 20);
      const dust = pDot(s * 0.2, s * 0.26, s * 0.045) + pDot(s * 0.82, s * 0.72, s * 0.045) + pDot(s * 0.74, s * 0.22, s * 0.035);
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.2)}" fill="${c.dim}" fill-opacity="0.72"/>` +
        `<path d="${e1}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.4, s * 0.075))}"/>` +
        `<path d="${e2}" fill="none" stroke="${c.ink}" stroke-width="${f(Math.max(1, s * 0.045))}"/>` +
        `<path d="${dust}" fill="${c.ink}"/>`;
    },
    cell(on, today, s, c) {
      const cx = s * 0.5, cy = s * 0.5;
      const outer = rotEllArc(cx, cy, s * 0.44, s * 0.17, -24, 0, TAU, 20);
      const inner = rotEllArc(cx, cy, s * 0.33, s * 0.11, -24, 0, TAU, 18);
      let out = '';
      if (on) {
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.18)}" fill="${c.ink}" fill-opacity="0.88"/>` +
          `<path d="${outer}" fill="none" stroke="${c.acc}" stroke-width="${f(Math.max(1.3, s * 0.08))}"/>` +
          `<path d="${inner}" fill="none" stroke="${c.ink}" stroke-width="0.9"/>`;
      } else {
        out += `<path d="${outer}" fill="none" stroke="${c.dim}" stroke-opacity="0.38" stroke-width="1"/>`;
      }
      if (today) {
        const sparkles = pDot(s * 0.16, s * 0.2, s * 0.07) + pDot(s * 0.84, s * 0.22, s * 0.055) +
          pDot(s * 0.82, s * 0.82, s * 0.07) + pDot(s * 0.18, s * 0.8, s * 0.055);
        out += `<path d="${sparkles}" fill="${c.acc}"/>` +
          `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.45)}" fill="none" stroke="${c.acc}" stroke-opacity="0.65" stroke-width="1" stroke-dasharray="2,2.5"/>`;
      }
      return out;
    },
    disc(s, c) {
      const cx = s * 0.5, cy = s * 0.5, r = s * 0.44;
      const backA = rotEllArc(cx, cy, r * 1.04, r * 0.32, -24, PI, TAU, 18);
      const frontA = rotEllArc(cx, cy, r * 1.04, r * 0.32, -24, 0, PI, 18);
      const frontB = rotEllArc(cx, cy, r * 0.84, r * 0.24, -24, 0, PI, 18);
      const backB = rotEllArc(cx, cy, r * 0.84, r * 0.24, -24, PI, TAU, 18);
      let dust = '';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const dx = Math.cos(a) * r * (0.95 + hsh(i, 50) * 0.12);
        const dy = Math.sin(a) * r * 0.38;
        const rad = (-24 * PI) / 180;
        const px = cl(cx + dx * Math.cos(rad) - dy * Math.sin(rad), 1, s - 1);
        const py = cl(cy + dx * Math.sin(rad) + dy * Math.cos(rad), 1, s - 1);
        dust += pDot(px, py, s * 0.018);
      }
      return `<path d="${backA}" fill="none" stroke="${c.acc}" stroke-opacity="0.7" stroke-width="${f(s * 0.045)}"/>` +
        `<path d="${backB}" fill="none" stroke="${c.ink}" stroke-opacity="0.55" stroke-width="${f(s * 0.025)}"/>` +
        `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.44)}" fill="${c.dim}" fill-opacity="0.82"/>` +
        `<path d="M${f(cx - r * 0.3)},${f(cy - r * 0.3)}A${f(r * 0.42)},${f(r * 0.42)} 0 0,1 ${f(cx + r * 0.32)},${f(cy - r * 0.2)}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.045)}" stroke-linecap="round"/>` +
        `<path d="${frontB}" fill="none" stroke="${c.ink}" stroke-width="${f(s * 0.032)}" stroke-linecap="round"/>` +
        `<path d="${frontA}" fill="none" stroke="${c.acc}" stroke-width="${f(s * 0.052)}" stroke-linecap="round"/>` +
        `<path d="${dust}" fill="${c.ink}" fill-opacity="0.9"/>`;
    },
    sep(w, c) {
      const m = w * 0.5, rx = w * 0.48;
      const deg = -Math.min(1.5, (1.1 / Math.max(1, rx)) * (180 / PI));
      const e1 = rotEllArc(m, 5, rx, 3.2, deg, 0, TAU, 32);
      const e2 = rotEllArc(m, 5, rx * 0.78, 1.8, deg, 0, TAU, 28);
      let dust = '';
      for (let i = 0; i < 16; i++) {
        const x = 4 + hsh(i, 50) * (w - 8);
        const y = 1.5 + hsh(i + 7, 50) * 7;
        dust += pDot(x, y, 0.9);
      }
      return `<path d="${e1}" fill="none" stroke="${c.acc}" stroke-opacity="0.78" stroke-width="1.2"/>` +
        `<path d="${e2}" fill="none" stroke="${c.ink}" stroke-opacity="0.72" stroke-width="0.9"/>` +
        `<path d="${dust}" fill="${c.dim}" fill-opacity="0.65"/>`;
    }
  };
})();
