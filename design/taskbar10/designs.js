// Ten taskbars. make(img) prepares what stands still and returns draw(g, t): t in seconds.
const D = {}

/* ---- 1. Ink stroke and scarf ---- */
D.scarf = img => {
  const R = rng(7), ink = [16, 15, 16]
  const stroke = layer(g => {
    for (let b = 0; b < 230; b++) {
      const v = b / 229, y0 = lerp(1037, 1083, v) + (R() - .5) * 2, start = 34 + Math.pow(R(), 2.2) * 210 + Math.abs(v - .45) * 130, dry = .25 + R() * .5
      g.lineWidth = .7 + R() * 1.3
      for (let x = start; x < W; x += 9) {
        const wet = step(120, 560, x) * .72 + step(560, 1000, x) * .5, n = noise(x * .011, b * .37) * .6 + noise(x * .05, b * 1.7) * .4
        const a = clamp((wet + n - dry) * 2.2); if (a < .04) continue
        const y = x => y0 + Math.sin(x * .0031 + 1) * 3.2 + (noise(x * .004, 5) - .5) * 7 * (1 - v)
        g.strokeStyle = rgb(ink, a * .92); g.beginPath(); g.moveTo(x, y(x)); g.lineTo(x + 9.6, y(x + 9.6)); g.stroke()
      }
    }
    for (let i = 0; i < 130; i++) { const x = 40 + R() * 620, y = 1050 - Math.pow(R(), 2) * 66 + (R() - .3) * 14, r = Math.pow(R(), 5) * 4.6 + .4; g.fillStyle = rgb(ink, .55 + R() * .4); g.beginPath(); g.ellipse(x, y, r * (1 + R()), r, R() * 3, 0, TAU); g.fill() }
  })
  return (g, t) => {
    put(g, stroke)
    const mid = x => 1056 + Math.sin(x * .0068 - t * .9) * 13 + Math.sin(x * .0171 - t * 1.35 + 2) * 5 - step(1420, 1840, x) * 50, turn = x => x * .0093 - t * .62
    const a = 470, z = 1790, tone = [[92, 3, 14], [212, 22, 34], [255, 84, 76]]
    for (let x = a; x < z; x += 2) {
      const f = turn(x), c = Math.cos(f), w = (13.5 * Math.abs(c) + 2.4) * step(a - 4, a + 210, x) * (1 - .5 * step(1640, z, x)), s = clamp(.5 + .5 * Math.sin(f * 1 + .6)), col = s < .6 ? mix(tone[0], tone[1], s / .6) : mix(tone[1], tone[2], (s - .6) / .4)
      const y = mid(x)
      const fade = clamp((z - x) / 90) * .96
      g.fillStyle = rgb(col, fade); g.fillRect(x, y - w, 2.4, w * 2)
      g.fillStyle = rgb([255, 190, 176], .32 * s * fade); g.fillRect(x, y - w, 2.4, 1.1); g.fillStyle = rgb([40, 0, 6], .5 * fade); g.fillRect(x, y + w - 1.2, 2.4, 1.2)
    }
    for (let i = 0; i < 9; i++) { const o = (i - 4) * .8, l = 26 + hash(i, 4) * 60; g.beginPath(); for (let k = 0; k <= 8; k++) { const x = a + 40 - l * k / 8, y = mid(a + 40) + o + Math.sin(k * .7 + i - t * 1.6) * k * .7; k ? g.lineTo(x, y) : g.moveTo(x, y) } g.strokeStyle = `rgba(${150 + hash(i) * 70 | 0},18,30,.85)`; g.lineWidth = .9; g.stroke() }
    for (const q of [-.55, -.15, .3, .62]) { g.beginPath(); for (let x = a + 40; x < z - 40; x += 8) { const c = Math.cos(turn(x)), y = mid(x) + q * 13 * Math.abs(c); x === a + 40 ? g.moveTo(x, y) : g.lineTo(x, y) } g.strokeStyle = 'rgba(60,0,10,.34)'; g.lineWidth = .8; g.stroke() }
    // Icons lie on a dab of ink, so the scarf runs behind them.
    for (const c of cells) { const l = g.createRadialGradient(c.x, CY, 6, c.x, CY, 25); l.addColorStop(0, 'rgba(10,9,10,.82)'); l.addColorStop(.62, 'rgba(10,9,10,.62)'); l.addColorStop(1, 'rgba(10,9,10,0)'); g.fillStyle = l; g.fillRect(c.x - 25, CY - 20, 50, 40) }
    icons(g, '#f4f0ea')
    for (const c of cells) if (c.on) { const w = c.on > 1 ? 17 : 7; g.fillStyle = c.on > 1 ? '#f4f0ea' : '#d8cfc6'; g.beginPath(); g.moveTo(c.x - w, 1077); g.quadraticCurveTo(c.x, 1073.4, c.x + w, 1075.4); g.quadraticCurveTo(c.x + 2, 1077.6, c.x - w, 1077); g.fill() }
    text(g, '10:49', 268, 1063, "700 31px 'Imbue',serif", '#f4f0ea'); text(g, 'Thứ năm 24.12', 350, 1064, "500 15px 'Hanken Grotesk',sans-serif", '#cfc8c0')
    tray(g, 1812, '#f4f0ea')
  }
}

/* ---- 2. Raft of petals on the lake ---- */
D.petals = img => {
  const R = rng(21)
  const petal = (g, x, y, r, a, c, sh = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, sh); g.fillStyle = c; g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * .7, -r * .95, r * .55, -r * .95, r, -r * .22); g.lineTo(r * .74, 0); g.lineTo(r, r * .22); g.bezierCurveTo(r * .55, r * .95, -r * .7, r * .95, -r, 0); g.fill(); g.restore() }
  const hue = () => { const k = R(); return k < .5 ? mix([255, 226, 222], [252, 196, 196], R()) : k < .85 ? mix([246, 168, 160], [255, 205, 178], R()) : [255, 244, 236] }
  // Petals gather into rafts at both ends and thin out under the apps.
  const raft = []; for (let i = 0; i < 1500; i++) { const x = R() * W, edge = Math.max(step(560, 120, x), step(1280, 1470, x) * step(1600, 1500, x), step(1810, 1860, x)), y = 1041 + Math.pow(R(), .9) * 40 + (1 - edge) * 5, clump = fbm(x * .012, y * .05); if (R() > edge * 1.25 * step(.36, .62, clump) + (x > 1590 && x < 1815 ? 0 : Math.abs(x - 960) < 230 ? .012 : .045)) continue; raft.push({ x, y, r: 2.6 + R() * 3.6 + (y - 1040) * .05, a: R() * TAU, c: hue(), p: R() * TAU }) } raft.sort((a, b) => a.y - b.y)
  const air = Array.from({ length: 26 }, () => ({ x: R() * W, y: R() * 260, s: 12 + R() * 16, r: 3 + R() * 3, p: R() * 9, c: hue() }))
  return (g, t) => {
    const k = grad(g, 0, 1020, 0, 1080, [0, 'rgba(0,0,0,0)'], [.35, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,1)'])
    g.save(); water(g, img, 1016, 1080, 7, t, y => y - 6); g.restore()
    g.fillStyle = grad(g, 0, 1014, 0, 1080, [0, 'rgba(15,72,98,0)'], [.45, 'rgba(12,64,90,.38)'], [1, 'rgba(8,44,68,.66)']); g.fillRect(0, 1014, W, 66)
    // Low sun on the ripples.
    for (let i = 0; i < 150; i++) { const x = (hash(i, 1) * W + Math.sin(t * .4 + i) * 9), y = 1026 + hash(i, 2) * 52, near = Math.exp(-Math.pow((x - 930) / 420, 2)), a = clamp(Math.sin(t * (1 + hash(i, 3)) + i * 2.4)) * (.12 + .5 * near); g.fillStyle = `rgba(255,${200 - hash(i, 4) * 40 | 0},140,${a})`; g.beginPath(); g.ellipse(x, y, 7 + hash(i, 5) * 20, .9, 0, 0, TAU); g.fill() }
    for (const c of cells) if (c.on) for (let j = 0; j < 3; j++) { const q = ((t * .28 + j / 3 + c.i * .13) % 1), a = (1 - q) * (c.on > 1 ? .85 : .4); g.strokeStyle = c.on > 1 ? `rgba(255,214,150,${a})` : `rgba(226,244,248,${a})`; g.lineWidth = 1.3; g.beginPath(); g.ellipse(c.x, 1073, 9 + q * (c.on > 1 ? 40 : 24), 2 + q * 5, 0, 0, TAU); g.stroke() }
    for (const p of raft) { const x = p.x + Math.sin(t * .35 + p.y * .1) * 5, y = p.y + Math.sin(t * .9 + p.p) * .9; g.globalAlpha = .28; petal(g, x + 1, y + 2.2, p.r, p.a, '#0b3248', .62); g.globalAlpha = 1; petal(g, x, y, p.r, p.a + Math.sin(t * .4 + p.p) * .15, rgb(p.c), .72) }
    for (const p of air) { const q = (p.y + t * p.s) % 250, x = (p.x + t * 14 + Math.sin(t * .9 + p.p) * 26) % W; g.globalAlpha = clamp((250 - q) / 40) * clamp(q / 40) * .95; petal(g, x, 826 + q, p.r, t * .8 + p.p, rgb(p.c), .35 + .65 * Math.abs(Math.sin(t * 1.3 + p.p))) } g.globalAlpha = 1
    icons(g, '#fff', c => Math.sin(t * 1.3 + c.i * .7) * 1.1)
    text(g, '10:49', 1640, 1061, "600 27px 'Cormorant',serif", '#fff'); tray(g, 1735, '#fff')
  }
}

/* ---- 3. Ridges in the mist ---- */
D.ridges = () => {
  const ridge = (x, k) => [
    1010 - fbm(x * .0042 + 3, 1) * 66 + 34, 1036 - Math.pow(fbm(x * .0061 + 20, 2), 1.5) * 74 + 22, 1050 - fbm(x * .0085 + 41, 3) * 46 + 18, 1072 - fbm(x * .011 + 70, 4) * 34 * (.35 + .65 * Math.abs(x - 960) / 960) + 6][k]
  const tone = [[92, 82, 71], [63, 55, 47], [38, 33, 28], [9, 8, 7]]
  const pine = (g, x, y, h, c, s) => { const r = rng(s); g.strokeStyle = g.fillStyle = c; g.lineWidth = Math.max(.7, h * .03); g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y - h); g.stroke(); const n = Math.max(6, h / 2.6 | 0); for (let i = 0; i < n; i++) { const q = i / n, yy = y - h + q * h * .95, w = h * (.03 + q * .24) * (.65 + r() * .55); g.beginPath(); g.moveTo(x - w, yy + h * .06 + r() * 1.5); g.quadraticCurveTo(x - w * .3, yy + h * .01, x, yy - h * .045); g.quadraticCurveTo(x + w * .3, yy + h * .01, x + w * (.75 + r() * .4), yy + h * .06); g.quadraticCurveTo(x, yy + h * .03, x - w, yy + h * .06); g.fill() } }
  const L = [0, 1, 2, 3].map(k => layer(g => {
    const p = [[0, 1090]]; for (let x = 0; x <= W; x += 3) p.push([x, ridge(x, k) + (noise(x * .11, k) - .5) * 3.4]); p.push([W, 1090]); path(g, p, 1)
    g.fillStyle = grad(g, 0, 975, 0, 1080, [0, rgb(tone[k])], [k > 2 ? 1 : .9, rgb(k > 2 ? [3, 3, 3] : mix(tone[k], [150, 134, 114], .3 - k * .1))]); g.fill()
    if (k < 3) { g.save(); g.clip(); const r = rng(k + 9); for (let i = 0; i < 420; i++) { const x = r() * W, y = ridge(x, k) + r() * 26, l = 4 + r() * 13; g.strokeStyle = rgb([232, 214, 188], .05 + r() * .1); g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .55, y + l); g.stroke() } g.restore() }
    const r = rng(40 + k); if (k) for (let i = 0; i < [0, 210, 120, 150][k]; i++) { const x = r() * W, mid = Math.abs(x - 960) < 260; if (k === 3 && (mid && r() > .12 || x > 1655 && x < 1865)) continue; pine(g, x, ridge(x, k) + 2, [0, 6, 10, mid ? 12 : 20 + r() * 27][k] * (.7 + r() * .6), rgb(mix(tone[k], [0, 0, 0], k > 2 ? .2 : .38)), i * 7 + k) }
    if (k === 2) { const x = 468, y = ridge(x, 2) + 3; g.fillStyle = '#15110e'; for (let i = 0; i < 4; i++) { const w = 13 - i * 2.3, yy = y - i * 8.4; path(g, [[x - w * .62, yy], [x - w * .62, yy - 6], [x + w * .62, yy - 6], [x + w * .62, yy]], 1); g.fill(); g.beginPath(); g.moveTo(x - w - 3, yy - 4.4); g.quadraticCurveTo(x - w * .5, yy - 7, x, yy - 9.6); g.quadraticCurveTo(x + w * .5, yy - 7, x + w + 3, yy - 4.4); g.closePath(); g.fill() } g.fillRect(x - .6, y - 45, 1.2, 12); g.fillStyle = '#ffc878'; g.fillRect(x - 3.4, y - 4.6, 2.4, 3); g.fillRect(x + 1.2, y - 4.6, 2.4, 3) }
  }))
  const mist = layer(g => { const r = rng(3); for (let i = 0; i < 240; i++) { const x = r() * W, y = 1012 + r() * 62, w = 60 + r() * 190; g.save(); g.translate(x, y); g.scale(1, .085); glow(g, 0, 0, w, [226, 208, 184], .10 + r() * .10); g.restore() } })
  return (g, t) => {
    g.fillStyle = grad(g, 0, 985, 0, 1060, [0, 'rgba(134,118,100,0)'], [1, 'rgba(134,118,100,.36)']); g.fillRect(0, 985, W, 95)
    const drift = (v, a) => { const x = (t * v) % W; g.globalAlpha = a; g.drawImage(mist, x - W, TOP); g.drawImage(mist, x, TOP); g.globalAlpha = 1 }
    put(g, L[0]); drift(5, .55); put(g, L[1]); drift(8, .7)
    g.strokeStyle = 'rgba(20,16,13,.9)'; g.lineWidth = 1.3; for (let i = 0; i < 9; i++) { const x = (t * 17 + i * 23 + (i % 2) * 12) % 2100 - 60, y = 1004 - i * 2.1 + (i % 3) * 6 + Math.sin(t + i) * 2, f = Math.sin(t * 5 + i) * 2.8; g.beginPath(); g.moveTo(x - 5.5, y - f); g.quadraticCurveTo(x - 2, y - 2, x, y); g.quadraticCurveTo(x + 2, y - 2, x + 5.5, y - f); g.stroke() }
    put(g, L[2]); drift(12, .8)
    glow(g, 468, 1052, 20 + Math.sin(t * 2) * 1.5, [255, 190, 100], .5)
    put(g, L[3]); g.save(); g.translate(960, 1066); g.scale(1, .11); glow(g, 0, 0, 340, [6, 5, 4], .95); glow(g, 0, 0, 300, [6, 5, 4], .8); g.restore()
    icons(g, '#f2e7d6')
    for (const c of cells) if (c.on) { const w = c.on > 1 ? 11 : 6, h = c.on > 1 ? 7 : 4; path(g, [[c.x - w, 1080], [c.x - w * .3, 1080 - h * .72], [c.x, 1080 - h], [c.x + w * .4, 1080 - h * .55], [c.x + w, 1080]], 1); g.fillStyle = c.on > 1 ? '#f4e2c4' : '#a8977f'; g.fill() }
    text(g, '10:49', 1712, 1060, "400 30px 'Big Shoulders',sans-serif", '#f2e7d6', 'center'); tray(g, 1778, '#f2e7d6')
  }
}

/* ---- 4. Moon base poster ---- */
D.base = () => {
  const M = '#46212f', C = '#ff7b5c', S = '#fcd397', G = '#6fb391', K = '#2c131d'
  const dune = x => 1046 - Math.sin(x * .0041 + .6) * 9 - Math.sin(x * .0113) * 3 - 5 * Math.exp(-Math.pow((x - 960) / 330, 4)) - 9 * step(1300, 1560, x) - 4 * step(1780, 1860, x) - 8 * step(520, 300, x)
  const still = layer(g => {
    const crest = (f, c) => { g.beginPath(); g.moveTo(0, 1090); for (let x = 0; x <= W; x += 4) g.lineTo(x, f(x)); g.lineTo(W, 1090); g.fillStyle = c; g.fill() }
    crest(x => dune(x + 300) - 9, C)
    // Structures stand behind the front dune.
    const dome = (x, r, c = M) => { const y = dune(x) + 3; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill(); g.save(); g.clip(); g.fillStyle = C; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x - r * .15 + i * r * .34, y, r * .06, r * 1.1, 0, 0, TAU); g.fill() } g.fillStyle = S; g.beginPath(); g.ellipse(x - r * .5, y - r * .42, r * .13, r * .34, .6, 0, TAU); g.fill(); g.restore() }
    const mast = (x, h, y = dune(x) + 4) => { g.strokeStyle = M; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.moveTo(x - 7, y); g.lineTo(x, y - h * .7); g.lineTo(x + 7, y); g.stroke(); g.lineWidth = 1.2; for (let i = 1; i < 5; i++) { const q = i / 6; g.beginPath(); g.moveTo(x - 7 * (1 - q), y - h * .7 * q); g.lineTo(x + 7 * (1 - q), y - h * .7 * q); g.stroke() } }
    dome(330, 27); dome(388, 16); dome(276, 13); mast(436, 52); mast(1392, 62); dome(1450, 24); dome(1500, 14)
    g.save(); g.translate(1326, dune(1326) - 21); g.rotate(-.62); g.fillStyle = M; g.beginPath(); g.arc(0, 0, 18, 0, Math.PI); g.fill(); g.fillStyle = S; g.beginPath(); g.ellipse(0, 0, 18, 3.6, 0, 0, TAU); g.fill(); g.strokeStyle = M; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -15); g.stroke(); g.fillStyle = C; g.beginPath(); g.arc(0, -16, 3, 0, TAU); g.fill(); g.restore(); g.fillStyle = M; path(g, [[1319, 1060], [1324, dune(1326) - 14], [1329, dune(1326) - 14], [1335, 1060]], 1); g.fill()
    g.strokeStyle = M; g.lineWidth = 5; g.beginPath(); g.moveTo(404, dune(404) - 2); g.lineTo(560, dune(560) + 2); g.stroke(); g.strokeStyle = C; g.lineWidth = 1.6; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(404, dune(404) - 3); g.lineTo(560, dune(560) + 1); g.stroke(); g.setLineDash([])
    crest(dune, M)
    // The poster's own torn highlights.
    const r = rng(12); g.save(); g.beginPath(); g.moveTo(0, 1090); for (let x = 0; x <= W; x += 4) g.lineTo(x, dune(x)); g.lineTo(W, 1090); g.clip()
    for (let i = 0; i < 46; i++) { const x = r() * W; if (x > 700 && x < 1230) continue; const y = dune(x) + r() * 16, l = 26 + r() * 90, h = 2 + r() * 5; const p = [[x, y]]; for (let q = .12; q < 1; q += .14) p.push([x + l * q, y + q * 9 - h * Math.sin(q * 3.1) * (.5 + r() * .7)]); p.push([x + l, y + 11]); for (let q = .9; q > .1; q -= .16) p.push([x + l * q, y + q * 10 + h * .5 * r()]); path(g, p, 1); g.fillStyle = r() > .22 ? C : S; g.fill() }
    for (let i = 0; i < 9; i++) { const x = 60 + r() * 1780; if (x > 690 && x < 1240) continue; const y = 1068 + r() * 8, w = 9 + r() * 15; g.fillStyle = K; g.beginPath(); g.ellipse(x, y, w, w * .24, 0, 0, TAU); g.fill(); g.strokeStyle = C; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + .8, w, w * .24, 0, .1, Math.PI - .1); g.stroke() }
    g.restore()
  })
  const front = layer(g => { g.save(); g.beginPath(); g.rect(0, 1000, W, 80); g.clip(); g.restore() })
  return (g, t) => {
    const x = 520 + (t * 13) % 860, behind = dune(x + 300) - 9
    put(g, still)
    // A rover on its round along the crest.
    const a = Math.atan2(dune(x + 14) - dune(x - 14), 28); g.save(); g.translate(x, dune(x) - 5 + Math.sin(t * 7) * .4); g.rotate(a); g.fillStyle = C; g.beginPath(); g.roundRect(-15, -11, 24, 9, 3); g.fill(); g.fillStyle = M; g.fillRect(-15, -7.4, 24, 1.6); g.fillStyle = G; g.beginPath(); g.moveTo(9, -3); g.lineTo(9, -11); g.quadraticCurveTo(18, -10, 18, -3); g.fill(); g.strokeStyle = M; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-10, -11); g.lineTo(-13, -22); g.stroke(); g.fillStyle = Math.sin(t * 4) > 0 ? C : M; g.beginPath(); g.arc(-13, -23, 2, 0, TAU); g.fill(); for (const w of [-11, 0, 12]) { g.fillStyle = K; g.beginPath(); g.arc(w, 1, 4.3, 0, TAU); g.fill(); g.fillStyle = C; g.beginPath(); g.arc(w, 1, 1.5, 0, TAU); g.fill() } g.restore()
    for (const [i, x, h] of [[0, 436, 52], [1, 1392, 62]]) { const on = Math.sin(t * 2.4 + i * 2) > .2; g.fillStyle = on ? '#ff4a2c' : M; g.beginPath(); g.arc(x, dune(x) + 4 - h, 3, 0, TAU); g.fill() }
    // Running apps get a flag planted beside them; the one in front has the big one.
    for (const c of cells) if (c.on) { const b = c.on > 1, x = c.x + 15, y = 1078, h = b ? 36 : 14; g.strokeStyle = S; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); const w = b ? 15 : 7, f = b ? 9 : 5, q = i => Math.sin(t * 4 - i * 1.4 + c.i) * (b ? 1.5 : .7); g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + w * .5, y - h + q(1) * 2, x + w, y - h + q(2)); g.lineTo(x + w, y - h + f + q(2)); g.quadraticCurveTo(x + w * .5, y - h + f + q(1) * 2, x, y - h + f); g.fillStyle = b ? S : G; g.fill() }
    icons(g, S, () => 0, 1062)
    text(g, '10:49', 172, 1063, "800 27px 'Barlow Condensed',sans-serif", S, 'center'); tray(g, 1760, S, 1062)
  }
}

/* ---- 5. Neon on wet asphalt ---- */
D.rain = img => {
  const R = rng(5)
  const grit = layer(g => { for (let i = 0; i < 15000; i++) { const y = 1036 + R() * 44; g.fillStyle = R() > .5 ? `rgba(255,255,255,${R() * .09})` : `rgba(0,0,0,${R() * .34})`; g.fillRect(R() * W, y, .8 + R() * 1.6, .8) } })
  const pool = x => step(.38, .6, fbm(x * .0052 + 4, 2) * .75 + .25 * Math.exp(-Math.pow((x - 960) / 330, 2)) + .06)
  const mask = layer(g => { for (let y = 1036; y < 1080; y += 1) for (let x = 0; x < W; x += 3) { const v = step(.4, .56, fbm(x * .0056 + 4, y * .045) + .13 * Math.exp(-Math.pow((x - 960) / 330, 2)) - Math.abs(y - 1060) * .004); if (v > .02) { g.fillStyle = `rgba(0,0,0,${v})`; g.fillRect(x, y, 3, 1) } } })
  let up
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H - TOP; const q = c2.getContext('2d')
  const drops = Array.from({ length: 34 }, (_, i) => ({ x: R() * W, y: 1042 + R() * 34, p: R() * 1.6, s: .55 + R() * .5 }))
  const tint = [[255, 96, 176], [79, 240, 228], [255, 150, 90], [190, 120, 255]]
  return (g, t) => {
    g.fillStyle = grad(g, 0, 1026, 0, 1080, [0, 'rgba(8,8,11,0)'], [.2, 'rgba(8,8,11,.9)'], [1, 'rgba(6,6,9,.97)']); g.fillRect(0, 1026, W, 54); put(g, grit)
    // The street above, upside down, stretched towards the viewer.
    q.setTransform(1, 0, 0, 1, 0, -TOP); q.clearRect(0, TOP, W, H); q.globalCompositeOperation = 'source-over'; up ??= (() => { const c = document.createElement('canvas'); c.width = W; c.height = 60; const u = c.getContext('2d'); u.filter = 'blur(2.6px) saturate(1.45) brightness(1.15)'; u.translate(0, 60); u.scale(1, -1); u.drawImage(img, 0, 300, W, 330, 0, 0, W, 60); u.clearRect(40, 0, 320, 60); return c })()
    for (let y = 1034; y < 1080; y++) { const dx = Math.sin(y * .8 + t * 2.2) * 2.6 + Math.sin(y * .31 - t * 1.3) * 3.4; q.drawImage(up, 0, (y - 1034) * 1.25 | 0, W, 1, dx, y, W, 1) }
    q.globalCompositeOperation = 'lighter'; for (const c of cells) { if (!c.on) continue; const k = tint[c.i % 4], a = c.on > 1 ? .9 : .4, w = c.on > 1 ? 22 : 13; for (let y = 1066; y < 1080; y += 1) { const dx = Math.sin(y * .9 + t * 3 + c.i) * 3; q.fillStyle = grad(q, c.x - w, 0, c.x + w, 0, [0, rgb(k, 0)], [.5, rgb(k, a)], [1, rgb(k, 0)]); q.fillRect(c.x - w + dx, y, w * 2, 1) } }
    q.globalCompositeOperation = 'destination-in'; q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(mask, 0, 0); q.setTransform(1, 0, 0, 1, 0, -TOP); q.globalCompositeOperation = 'source-over'
    put(g, c2)
    g.strokeStyle = 'rgba(255,170,214,.2)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x < W; x += 6) { const y = 1035.5 + (noise(x * .05) - .5) * 1.6; x ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke()
    for (const d of drops) { const u = ((t * d.s + d.p) % 1.7); if (u < 1) { const r = 2 + u * 21, a = (1 - u) * .62; g.strokeStyle = `rgba(255,205,232,${a})`; g.lineWidth = 1; g.beginPath(); g.ellipse(d.x, d.y, r, r * .27, 0, 0, TAU); g.stroke(); if (u < .16) { g.fillStyle = `rgba(255,235,246,${.9 - u * 5})`; for (const s of [-1, 0, 1]) g.fillRect(d.x + s * u * 40, d.y - 14 * u * (1 - Math.abs(s) * .3) * 2, 1.2, 2.4) } } else { const f = (u - 1) / .7; g.strokeStyle = 'rgba(214,226,255,.34)'; g.lineWidth = 1; const y = d.y - (1 - f) * 240; if (y > TOP) { g.beginPath(); g.moveTo(d.x + (1 - f) * 16, y); g.lineTo(d.x + (1 - f) * 16 - 1.3, y + 20); g.stroke() } } }
    icons(g, '#ffe6f3', () => 0, 1057)
    const flick = noise(t * 9) > .2 ? 1 : .55; g.save(); g.shadowColor = '#ff4fa6'; g.shadowBlur = 13; g.globalAlpha = flick; for (const _ of [0, 1]) text(g, '10:49', 1690, 1056, "400 29px 'Jura',sans-serif", '#ffd9ec', 'center'); g.restore()
    g.save(); g.translate(1690, 1083); g.scale(1, -.42); g.globalAlpha = .4 * flick; text(g, '10:49', Math.sin(t * 3) * 1.5, 18, "400 29px 'Jura',sans-serif", '#ff7ab8', 'center'); g.restore()
    tray(g, 1768, '#ffe6f3', 1057)
  }
}

/* ---- 6. Engraved blade ---- */
D.blade = () => {
  const lobe = x => { const u = x / 58, i = Math.floor(u), f = u - i, h = .55 + hash(i, 8) * .6; return Math.pow(Math.sin(f * Math.PI), .62) * 10 * h + Math.sin(x * .19) * .8 }
  const tip = 52, guard = 1474, back = x => x < tip + 190 ? lerp(1066, 1031, Math.pow((x - tip) / 190, .62)) : 1031 + (x - 242) * .0016, plain = x => Math.exp(-Math.pow((x - 960) / 232, 8)), hamon = x => 1070 + 5 * plain(x) - lobe(x) * step(tip, tip + 150, x) * (1 - .62 * plain(x))
  const still = layer(g => {
    const R = rng(4)
    const body = () => { g.beginPath(); g.moveTo(tip, 1066); for (let x = tip; x < guard; x += 5) g.lineTo(x, back(x)); g.lineTo(guard, 1084); g.lineTo(tip + 70, 1084); g.quadraticCurveTo(tip + 20, 1080, tip, 1066); g.closePath() }
    body(); g.fillStyle = '#000'; g.fill(); g.save(); body(); g.clip()
    // Steel by lines: swelling strokes, as a graver cuts them.
    for (let x = tip; x < guard; x += 2.6) { const y0 = back(x), l = 3.5 + 4.5 * fbm(x * .013, 3) + 3 * fbm(x * .09, 5), w = .5 + 1.25 * fbm(x * .021, 9); path(g, [[x - w, y0], [x + w, y0], [x + 3.4, y0 + l]], 1); g.fillStyle = '#fff'; g.fill() }
    for (let k = 0; k < 13; k++) { g.beginPath(); let up = true; for (let x = tip; x < guard; x += 4) { const y = hamon(x) + k * 1.9 + .6, a = fbm(x * .017 + k, k) > .3 + k * .02; if (y > 1080 || !a) { up = true; continue } up ? g.moveTo(x, y) : g.lineTo(x, y); up = false } g.strokeStyle = '#fff'; g.lineWidth = 1.25 - k * .035; g.stroke() }
    g.beginPath(); for (let x = tip; x < guard; x += 3) g.lineTo(x, hamon(x)); g.strokeStyle = '#fff'; g.lineWidth = 1.7; g.stroke()
    for (let i = 0; i < 620; i++) { const x = tip + R() * (guard - tip), y = hamon(x) - 1 - Math.pow(R(), 2.4) * 11, r = .35 + R() * .55; if (Math.abs(x - 960) < 236 && y < 1062) continue; g.fillStyle = '#fff'; g.fillRect(x, y, r * 2, r * 2) }
    g.restore(); g.beginPath(); for (let x = tip; x <= guard; x += 5) x === tip ? (g.moveTo(tip + 70, 1084), g.quadraticCurveTo(tip + 20, 1080, tip, 1066)) : g.lineTo(x, back(x)); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke()
    // Collar and guard.
    g.fillStyle = '#fff'; g.fillRect(guard - 34, 1029, 34, 55); g.fillStyle = '#000'; for (let i = 0; i < 15; i++) { g.save(); g.beginPath(); g.rect(guard - 32, 1031, 30, 50); g.clip(); g.lineWidth = 1.2; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(guard - 40 + i * 5 - 24, 1082); g.lineTo(guard - 40 + i * 5 + 10, 1029); g.stroke(); g.restore() }
    // Handle: ray skin and crossed cord; tray and clock lie in it.
    const h0 = guard + 21; g.fillStyle = '#000'; g.beginPath(); g.roundRect(h0, 1034, W - h0 + 20, 54, 5); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke()
    for (let i = 0; i < 1500; i++) { const x = h0 + 4 + R() * (W - h0), y = 1037 + R() * 43; g.fillStyle = `rgba(255,255,255,${.25 + R() * .4})`; g.beginPath(); g.arc(x, y, .5 + R() * .7, 0, TAU); g.fill() }
    for (let i = -1; i < 9; i++) { const x = h0 + 16 + i * 52; if (i > 1) { continue } for (const s of [1, -1]) { path(g, s > 0 ? [[x - 8, 1034], [x + 9, 1034], [x + 61, 1088], [x + 44, 1088]] : [[x + 44, 1034], [x + 61, 1034], [x + 9, 1088], [x - 8, 1088]], 1); g.fillStyle = '#000'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.lineWidth = .8; for (const o of [4, 8, 12]) { g.beginPath(); s > 0 ? (g.moveTo(x - 8 + o, 1034), g.lineTo(x + 44 + o, 1088)) : (g.moveTo(x + 44 + o, 1034), g.lineTo(x - 8 + o, 1088)); g.stroke() } } }
    g.fillStyle = '#000'; g.beginPath(); g.roundRect(1622, 1040, 292, 36, 3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); g.strokeRect(1626, 1044, 284, 28)
    g.save(); g.translate(guard + 11, 1062); g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 14, 50, 0, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 1; g.beginPath(); g.ellipse(-3, 0, 9, 44, 0, 0, TAU); g.stroke(); for (let a = -1.4; a < 1.45; a += .115) { g.lineWidth = 1.2 + Math.cos(a * 2) * .5; g.beginPath(); g.moveTo(9 * Math.cos(a) - 2, 44 * Math.sin(a)); g.lineTo(13.4 * Math.cos(a), 49 * Math.sin(a)); g.stroke() } g.restore()
  })
  const ray = document.createElement('canvas'); ray.width = W; ray.height = H - TOP; const q = ray.getContext('2d')
  return (g, t) => {
    put(g, still)
    // Light runs down the edge: only where the graver left white.
    const p = (t * 330) % 3000 - 200; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, 300); q.drawImage(still, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = grad(q, p - 130, 0, p + 130, 40, [0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']); q.fillRect(0, 0, guard - 34, 300); g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(3px)'; g.beginPath(); g.rect(0, 1010, guard - 34, 70); g.clip(); g.globalAlpha = .55; g.drawImage(ray, 0, TOP); g.restore()
    if (p > tip && p < guard) { g.save(); g.translate(p, back(p)); g.fillStyle = '#fff'; for (const a of [0, Math.PI / 2]) { g.save(); g.rotate(a); path(g, [[-22, 0], [0, -1.4], [22, 0], [0, 1.4]], 1); g.fill(); g.restore() } g.restore() }
    icons(g, '#fff', () => 0, 1054)
    for (const c of cells) if (c.on) { const b = c.on > 1; for (let i = 0; i < (b ? 9 : 3); i++) { const o = (i - (b ? 4 : 1)) * 3.2, h = b ? 7 - Math.abs(i - 4) * 1.1 : 3; path(g, [[c.x + o - 1.1, 1079], [c.x + o + 1.1, 1079], [c.x + o + 2.6, 1079 - h]], 1); g.fillStyle = '#000'; g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#fff'; g.fill() } }
    text(g, '10:49', 1694, 1059, "700 26px 'Imbue',serif", '#fff', 'center'); tray(g, 1766, '#fff', 1058)
  }
}

/* ---- 7. Koi under the bar ---- */
D.koi = img => {
  const pad = (g, x, y, r, a, sq = .62) => { g.save(); g.translate(x, y); g.scale(1, sq); g.rotate(a); g.fillStyle = 'rgba(3,26,20,.42)'; g.beginPath(); g.arc(3, 8, r, .24, TAU - .02); g.lineTo(3, 8); g.fill(); const l = g.createRadialGradient(-r * .2, -r * .3, 1, 0, 0, r); l.addColorStop(0, '#a9cf72'); l.addColorStop(.7, '#6da04a'); l.addColorStop(1, '#4c7c39'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 0); for (let q = .22; q < TAU; q += .12) g.lineTo(Math.cos(q) * r * (1 + Math.sin(q * 7) * .018), Math.sin(q) * r * (1 + Math.sin(q * 7) * .018)); g.closePath(); g.fill(); g.strokeStyle = 'rgba(226,214,120,.75)'; g.lineWidth = Math.max(1, r * .05); g.stroke(); g.strokeStyle = 'rgba(214,236,170,.6)'; g.lineWidth = Math.max(.7, r * .028); for (let q = .5; q < TAU - .2; q += .48) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(q) * r * .9, Math.sin(q) * r * .9); g.stroke() } g.restore() }
  const bloom = (g, x, y, s) => { g.save(); g.translate(x, y); const leaf = (a, l, w, c0, c1) => { g.save(); g.rotate(a); g.fillStyle = grad(g, 0, 0, 0, -l, [0, c0], [1, c1]); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -l * .35, -w * .75, -l * .8, 0, -l); g.bezierCurveTo(w * .75, -l * .8, w, -l * .35, 0, 0); g.fill(); g.strokeStyle = 'rgba(196,86,110,.3)'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -l * .84); g.stroke(); g.restore() }; for (const [n, l, w, sp, c] of [[8, 27, 8, 1.42, ['#f7a9b8', '#ffe2e4']], [7, 25, 7, 1.02, ['#f9bcc6', '#fff0ee']], [5, 21, 6.5, .58, ['#fbd0d3', '#fffaf5']]]) for (let i = 0; i < n; i++) leaf((i / (n - 1) - .5) * 2 * sp, l * s, w * s, ...c); g.fillStyle = '#f5c64a'; g.beginPath(); g.ellipse(0, -5 * s, 5 * s, 3 * s, 0, 0, TAU); g.fill(); g.restore() }
  const still = layer(g => { pad(g, 556, 1066, 34, 2.1); pad(g, 612, 1074, 20, 4.4); pad(g, 1316, 1070, 27, .7); pad(g, 1366, 1062, 17, 3.2); pad(g, 1560, 1074, 22, 5.2); bloom(g, 566, 1062, 1.15) })
  const fish = [[0, 34, 1.18, '#f6f1e4', '#e2512d', 11], [660, 25, 1, '#ff8d3a', '#fff1dc', 5], [1180, 41, .92, '#f4d463', '#e9a92f', 3], [1560, 29, .92, '#f7f3ea', '#22262b', 8]]
  const koi = (g, [x0, v, s, body, spot, seed], t, k) => {
    const len = 104 * s, X = (x0 + t * v) % (W + 400) - 160, py = x => 1052 + Math.sin(x * .006 + k * 2) * 10, N = 22, sp = []
    for (let i = 0; i < N; i++) { const q = i / (N - 1), x = X - q * len; sp.push([x, py(x) + Math.sin(q * 5.2 - t * v * .16 + k) * (1 + q * q * 9) * s, q]) }
    const wid = q => s * 12.5 * (q < .24 ? Math.sqrt(q / .24) * .97 : Math.pow(1 - (q - .24) / .76, .72)) + (q > .9 ? .9 : 0), side = d => sp.map(([x, y, q]) => [x, y + d * wid(q) * .82])
    const shape = () => smooth(g, [...side(-1), ...side(1).reverse()], 1)
    g.save(); g.translate(7, 9); g.globalAlpha = .3; shape(); g.fillStyle = '#021a14'; g.fill(); g.restore()
    const fin = (i, d, l) => { const [x, y, q] = sp[i], w = wid(q) * .7, f = Math.sin(t * 2.6 + k + i) * 3; g.beginPath(); g.moveTo(x + 4 * s, y + d * w); g.quadraticCurveTo(x - l * .3, y + d * (w + l * .85), x - l, y + d * (w + l * .62) + f); g.quadraticCurveTo(x - l * .6, y + d * (w + 2), x - 7 * s, y + d * w); g.fillStyle = 'rgba(255,248,236,.72)'; g.fill() }
    for (const d of [-1, 1]) { fin(6, d, 17 * s); fin(13, d, 9 * s) }
    const [ex, ey] = sp[N - 1], w = Math.sin(5.2 - t * v * .16 + k - .5) * 8 * s; g.fillStyle = 'rgba(255,246,232,.82)'; g.beginPath(); g.moveTo(ex + 5, ey); g.bezierCurveTo(ex - 9 * s, ey - 3, ex - 21 * s, ey - 13 * s + w, ex - 31 * s, ey - 11 * s + w); g.quadraticCurveTo(ex - 19 * s, ey + w * .5, ex - 29 * s, ey + 11 * s + w); g.bezierCurveTo(ex - 19 * s, ey + 10 * s, ex - 9 * s, ey + 3, ex + 5, ey); g.fill()
    shape(); g.fillStyle = body; g.fill(); g.save(); g.clip(); const r = rng(seed); g.fillStyle = spot; for (let i = 0; i < 6; i++) { const [x, y] = sp[1 + r() * 17 | 0], z = (5 + r() * 9) * s; g.beginPath(); for (let a = 0; a < TAU; a += .5) g.lineTo(x + Math.cos(a) * z * (.8 + r() * .5), y + (r() - .5) * 2 + Math.sin(a) * z * (.6 + r() * .4)); g.fill() }
    for (let i = 3; i < 19; i++) for (const o of [-.55, 0, .55]) { const [x, y, q] = sp[i]; g.strokeStyle = 'rgba(120,50,10,.17)'; g.lineWidth = .8; g.beginPath(); g.arc(x, y + o * wid(q), 2.6 * s, Math.PI * .6, Math.PI * 1.4); g.stroke() } g.restore()
    smooth(g, sp.slice(4, 17).map(([x, y]) => [x, y])); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2 * s; g.stroke()
    const [hx, hy] = sp[2]; g.fillStyle = '#1a1512'; for (const d of [-1, 1]) { g.beginPath(); g.arc(hx + 1.5, hy + d * 5 * s, 1.5 * s, 0, TAU); g.fill() }
  }
  return (g, t) => {
    water(g, img, 1022, 1080, 4, t * .8)
    g.fillStyle = grad(g, 0, 1012, 0, 1080, [0, 'rgba(4,38,32,0)'], [.5, 'rgba(4,38,32,.42)'], [1, 'rgba(3,28,24,.72)']); g.fillRect(0, 1012, W, 68)
    fish.forEach((f, k) => koi(g, f, t + 14, k))
    // Net of light on the water.
    g.save(); g.globalCompositeOperation = 'screen'; g.lineWidth = 1.1; for (let k = 0; k < 5; k++) { g.beginPath(); for (let x = 0; x <= W; x += 11) { const y = 1030 + k * 11 + Math.sin(x * .021 + t * .7 + k * 1.9) * 6 + Math.sin(x * .047 - t * .9 + k) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y) } g.strokeStyle = `rgba(206,244,214,${.13 + .05 * Math.sin(t + k)})`; g.stroke() } g.restore()
    put(g, still)
    for (const c of cells) if (c.on) { pad(g, c.x, 1063 + Math.sin(t * 1.2 + c.i) * .8, c.on > 1 ? 23 : 18, c.i * 1.7 + Math.sin(t * .3 + c.i) * .1, .74); if (c.on > 1) for (let j = 0; j < 2; j++) { const q = (t * .35 + j / 2) % 1; g.strokeStyle = `rgba(240,252,230,${(1 - q) * .7})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(c.x, 1066, 23 + q * 22, 14 + q * 9, 0, 0, TAU); g.stroke() } }
    icons(g, '#fdf6e4', c => c.on ? Math.sin(t * 1.2 + c.i) * .8 : 0)
    text(g, '10:49', 1650, 1061, "600 28px 'Charm','Cormorant',serif", '#fdf6e4', 'center'); tray(g, 1726, '#fdf6e4')
  }
}

/* ---- 8. Lanterns on the river ---- */
D.lanterns = img => {
  const lamp = (g, x, y, s, lit, t, seed, sign) => {
    const w = 19 * s, h = 37 * s, f = lit * (.9 + .1 * noise(t * 5, seed)); if (lit) glow(g, x, y - h * .45, 58 * s, [255, 176, 84], .5 * f)
    // Its light on the water, broken by ripples.
    if (lit) for (let i = 0; i < 9; i++) { const q = i / 9, yy = y + 3 + i * 1.9; g.fillStyle = `rgba(255,190,104,${(1 - q) * .55 * f})`; g.beginPath(); g.ellipse(x + Math.sin(t * 2.4 + i * 1.3 + seed) * 2.6, yy, w * (1.05 - q * .35), 1, 0, 0, TAU); g.fill() }
    g.fillStyle = '#2a1210'; g.beginPath(); g.roundRect(x - w - 3 * s, y - 2 * s, w * 2 + 6 * s, 5 * s, 1.5); g.fill(); g.fillStyle = '#7a3b26'; g.fillRect(x - w - 3 * s, y - 2 * s, w * 2 + 6 * s, 1.2)
    path(g, [[x - w * .9, y - 2 * s], [x - w, y - h], [x + w, y - h], [x + w * .9, y - 2 * s]], 1)
    if (lit) { const l = g.createRadialGradient(x, y - h * .32, 2, x, y - h * .45, h * .9); l.addColorStop(0, '#fffbe6'); l.addColorStop(.45, '#ffe5ac'); l.addColorStop(1, '#f09a4c'); g.fillStyle = l } else g.fillStyle = grad(g, 0, y - h, 0, y, [0, '#6e3a34'], [1, '#8d4e3f'])
    g.fill(); const r = rng(seed + 3); g.save(); g.clip(); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${lit ? '170,84,30' : '30,10,10'},${.05 + r() * .13})`; g.lineWidth = .6; const xx = x - w + r() * w * 2, yy = y - r() * h; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (r() - .5) * 15, yy + (r() - .5) * 11); g.stroke() } g.restore()
    path(g, [[x - w * .9, y - 2 * s], [x - w, y - h], [x + w, y - h], [x + w * .9, y - 2 * s]], 1); g.strokeStyle = lit ? '#7b3a1e' : '#3a1a17'; g.lineWidth = 1.5 * s; g.stroke(); g.fillStyle = '#4a201a'; g.fillRect(x - w - 1.5 * s, y - h - 1.5 * s, w * 2 + 3 * s, 3 * s)
  }
  const far = Array.from({ length: 13 }, (_, i) => ({ x: hash(i, 3) * W, y: 1030 + hash(i, 4) * 26, s: .34 + hash(i, 4) * .34, v: 4 + hash(i, 6) * 6, i })).sort((a, b) => a.y - b.y)
  return (g, t) => {
    water(g, img, 1020, 1080, 8, t)
    g.fillStyle = grad(g, 0, 1008, 0, 1080, [0, 'rgba(52,8,14,0)'], [.5, 'rgba(48,7,14,.5)'], [1, 'rgba(30,3,10,.82)']); g.fillRect(0, 1008, W, 72)
    for (let i = 0; i < 90; i++) { const x = hash(i, 1) * W + Math.sin(t * .5 + i) * 12, y = 1030 + hash(i, 2) * 50; g.fillStyle = `rgba(255,178,110,${clamp(Math.sin(t * 1.4 + i * 3)) * .24})`; g.beginPath(); g.ellipse(x, y, 10 + hash(i, 9) * 26, .9, 0, 0, TAU); g.fill() }
    for (const f of far) { const x = (f.x + t * f.v) % (W + 80) - 40; if (x > 1590 && x < 1840) continue; if (x > 700 && x < 1220) g.globalAlpha = .35; lamp(g, x, f.y + Math.sin(t + f.i) * 1.2, f.s, 1, t, f.i); g.globalAlpha = 1 }
    lamp(g, 1660, 1072 + Math.sin(t * .8) * .8, 1.05, .9, t, 71); lamp(g, 262, 1074 + Math.sin(t * .8 + 2) * .8, .92, .8, t, 72); lamp(g, 322, 1077 + Math.sin(t * .9 + 4) * .8, .66, .8, t, 73)
    for (const c of cells) { const b = Math.sin(t * 1.1 + c.i * .8) * 1.1; lamp(g, c.x, 1076 + b - (c.on > 1 ? 3 : 0), c.on > 1 ? 1.08 : .97, c.on ? (c.on > 1 ? 1.15 : .72) : 0, t, c.i) }
    for (let i = 0; i < 22; i++) { const q = (t * .09 * (.6 + hash(i, 7)) + hash(i, 8)) % 1; g.fillStyle = `rgba(255,${190 - hash(i, 2) * 60 | 0},96,${Math.sin(q * Math.PI) * .85})`; g.beginPath(); g.arc(hash(i, 5) * W + Math.sin(t + i) * 12, 1064 - q * 190, .8 + hash(i, 6) * 1.1, 0, TAU); g.fill() }
    icons(g, '#5a2414', c => Math.sin(t * 1.1 + c.i * .8) * 1.1 - (c.on > 1 ? 4 : 0), 1057)
    text(g, '10', 1660, 1048 + Math.sin(t * .8) * .8, "700 19px 'Charm',serif", '#6b2a16', 'center'); text(g, '49', 1660, 1063 + Math.sin(t * .8) * .8, "700 19px 'Charm',serif", '#6b2a16', 'center'); tray(g, 1732, '#ffe6bf')
  }
}

/* ---- 9. Leaded glass ---- */
D.glass = () => {
  const pal = [[88, 52, 170], [142, 104, 236], [206, 150, 54], [240, 196, 96], [168, 40, 78], [44, 88, 176], [214, 200, 250], [70, 30, 104]], R = rng(31), lead = '#0b080c'
  // Quarries: a skewed net of points, so no two panes are alike.
  const cols = 97, rows = 4, P = (i, j) => [i * 20 + (hash(i, j) - .5) * 11 + (j % 2) * 10 - 10, 1040 + j * 13.6 + (j && j < rows - 1 ? (hash(i, j + 50) - .5) * 7 : 0)]
  const panes = []; for (let i = 0; i < cols; i++) for (let j = 0; j < rows - 1; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; if (hash(i, j + 9) > .5) panes.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else panes.push(q) }
  const all = panes.map((p, i) => { const x = p.reduce((a, b) => a + b[0], 0) / p.length, y = p.reduce((a, b) => a + b[1], 0) / p.length, band = Math.floor(fbm(x * .006, 2) * 11); return { p, x, y, c: pal[(band + (R() * 2.4 | 0)) % pal.length], k: .55 + R() * .5, i } })
  const seat = c => { const w = 19, y = 1044, h = c.on > 1 ? 34 : 24; g => 0; return [[c.x - w, 1082], [c.x - w, y], ...Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [c.x - w * Math.cos(q * Math.PI / 2) ** .8, y - h * Math.sin(q * Math.PI / 2) ** 1.25] }), ...Array.from({ length: 9 }, (_, i) => { const q = 1 - i / 8; return [c.x + w * Math.cos(q * Math.PI / 2) ** .8, y - h * Math.sin(q * Math.PI / 2) ** 1.25] }), [c.x + w, 1082]] }
  const came = layer(g => {
    g.lineJoin = 'round'; for (const a of all) { path(g, a.p, 1); g.strokeStyle = lead; g.lineWidth = 2.8; g.stroke() } for (const a of all) { path(g, a.p, 1); g.strokeStyle = 'rgba(190,176,160,.26)'; g.lineWidth = .7; g.stroke() }
    // Cornice of small trefoils, broken where the apps stand.
    g.fillStyle = '#120d10'; g.fillRect(0, 1036, W, 5); g.fillStyle = grad(g, 0, 1036, 0, 1039, [0, '#e2b45c'], [1, '#6b4a1c']); g.fillRect(0, 1036, W, 1.6)
    for (let x = 14; x < W; x += 28) { if (Math.abs(x - 960) < 226) continue; g.save(); g.translate(x, 1036); g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(-10, -9, 0, -17); g.quadraticCurveTo(10, -9, 11, 0); g.closePath(); g.fillStyle = '#120d10'; g.fill(); g.strokeStyle = '#b98a3c'; g.lineWidth = 1.1; g.stroke(); g.fillStyle = '#8f6cf0'; for (const [a, b] of [[0, -8.6], [-3.4, -3.6], [3.4, -3.6]]) { g.beginPath(); g.arc(a, b, 2.5, 0, TAU); g.fill() } g.strokeStyle = '#e2b45c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -17); g.lineTo(0, -23); g.moveTo(-2.4, -20.6); g.lineTo(2.4, -20.6); g.stroke(); g.restore() }
    for (const c of cells) { path(g, seat(c), 1); g.strokeStyle = '#120d10'; g.lineWidth = 6; g.stroke() }
  })
  const front = layer(g => { for (const c of cells) { path(g, seat(c), 1); g.strokeStyle = '#d9a94f'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = 'rgba(255,240,200,.5)'; g.lineWidth = .6; g.stroke() } })
  const seed = layer(g => { for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${R() * .2})`; g.fillRect(R() * W, 1041 + R() * 39, 1 + R() * 2.4, .7) } })
  return (g, t) => {
    const s = (Math.sin(t * .32) * .5 + .5) * (W + 300) - 150
    for (const a of all) { const near = Math.exp(-Math.pow((a.x - s + (a.y - 1040) * 1.8) / 210, 2)), l = a.k * (.42 + .95 * near) + .05 * Math.sin(t * 1.6 + a.i); path(g, a.p, 1); g.fillStyle = rgb(near > .25 ? mix(a.c, [255, 240, 214], (near - .25) * .5) : a.c.map(v => Math.min(255, v * Math.min(1.1, l + .18)) | 0), .95); g.fill() }
    put(g, seed); put(g, came)
    for (const c of cells) { path(g, seat(c), 1); const k = c.on > 1 ? 1 : c.on ? .5 : .12, l = g.createRadialGradient(c.x, 1052, 2, c.x, 1050, 44); l.addColorStop(0, rgb(mix([22, 14, 30], [255, 214, 130], k * .62))); l.addColorStop(1, rgb(mix([14, 9, 20], [112, 66, 178], k * .8))); g.fillStyle = l; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(8,5,10,.6)'; g.lineWidth = 1.2; g.beginPath(); for (let a = -2.6; a < -.4; a += .37) { g.moveTo(c.x + Math.cos(a) * 17, 1056 + Math.sin(a) * 17); g.lineTo(c.x + Math.cos(a) * 48, 1056 + Math.sin(a) * 48) } g.stroke(); g.restore() }
    put(g, front)
    // Coloured light falls out of the window.
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = -2; i < 3; i++) { const x = s + i * 70; g.fillStyle = grad(g, 0, 1036, 0, 930, [0, `rgba(${i % 2 ? '170,130,255' : '255,206,120'},.17)`], [1, 'rgba(0,0,0,0)']); path(g, [[x - 20, 1036], [x + 20, 1036], [x + 80, 930], [x + 14, 930]], 1); g.fill() } g.restore()
    g.fillStyle = 'rgba(12,8,16,.78)'; g.beginPath(); g.roundRect(1604, 1043, 262, 35, 4); g.fill(); g.strokeStyle = '#d9a94f'; g.lineWidth = 1.3; g.stroke()
    icons(g, '#ffeec8', () => 0, 1056); text(g, '10:49', 1652, 1062, "400 27px 'Grenze Gotisch',serif", '#ffe4ad', 'center'); tray(g, 1722, '#ffe4ad', 1061)
  }
}

/* ---- 10. Silver silk ---- */
D.silk = () => (g, t) => {
  g.fillStyle = grad(g, 0, 1000, 0, 1080, [0, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,.86)'], [1, '#000']); g.fillRect(0, 1000, W, 80)
  const sheet = (n, y0, amp, f, sp, ph, lit) => { for (let k = 0; k < n; k++) { const q = k / (n - 1), p = []; for (let x = -10; x <= W + 10; x += 16) { const calm = 1 - .72 * Math.exp(-Math.pow((x - 960) / 250, 4)), fold = Math.sin(x * f + t * sp + ph + q * 1.1) * amp + Math.sin(x * f * 2.3 - t * sp * .7 + q * 2.4 + ph) * amp * .36; p.push([x, y0 + fold * calm + (q - .5) * (13 + 25 * Math.abs(Math.sin(x * f * .5 + ph + t * sp * .4))) * lerp(1, 1.05, calm)]) } const v = Math.pow(Math.sin(q * Math.PI * 2.4 + t * .4 + ph) * .5 + .5, 2.4); smooth(g, p); g.strokeStyle = grad(g, 0, 0, W, 0, ...[0, .17, .33, .5, .68, .84, 1].map((o, i) => { const s = Math.pow(Math.sin(o * 11 + ph + t * .33 + q * 2.6) * .5 + .5, 2), b = 90 + 165 * s | 0; return [o, `rgba(${b},${b},${b + 6 > 255 ? 255 : b + 6},${Math.min(1, .1 + 1.5 * v * s + .25 * s) * lit * (o === .5 ? .5 : 1)})`] })); g.lineWidth = 1.1; g.stroke() } }
  g.save(); g.globalCompositeOperation = 'lighter'; sheet(46, 1052, 19, .0058, .42, 0, 1); sheet(40, 1048, 24, .0041, -.33, 2.2, .9); g.restore()
  g.fillStyle = grad(g, 700, 0, 1220, 0, [0, 'rgba(0,0,0,0)'], [.12, 'rgba(0,0,0,.6)'], [.88, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']); g.fillRect(700, 1040, 520, 32)
  icons(g, '#fff', () => 0, 1057)
  // One bright thread lifts under each open app.
  const y = x => { let v = 1077; for (const c of cells) if (c.on) v -= (c.on > 1 ? 6 : 2.6) * Math.exp(-Math.pow((x - c.x) / (c.on > 1 ? 15 : 9), 2)); return v }; const p = []; for (let x = 690; x <= 1230; x += 3) p.push([x, y(x)]); smooth(g, p); g.strokeStyle = grad(g, 690, 0, 1230, 0, [0, 'rgba(255,255,255,0)'], [.2, 'rgba(255,255,255,.75)'], [.5, '#fff'], [.8, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']); g.lineWidth = 1.5; g.stroke(); const a = cells.find(c => c.on > 1); glow(g, a.x, 1074, 22, [255, 255, 255], .4)
  g.fillStyle = grad(g, 1580, 0, 1900, 0, [0, 'rgba(0,0,0,0)'], [.2, 'rgba(0,0,0,.72)'], [.8, 'rgba(0,0,0,.72)'], [1, 'rgba(0,0,0,0)']); g.fillRect(1580, 1040, 320, 40)
  text(g, '10:49', 1672, 1061, "500 25px 'Unbounded',sans-serif", '#fff', 'center'); tray(g, 1746, '#fff')
}
