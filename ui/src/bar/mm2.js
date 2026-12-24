import { D } from './ten.js'
import { W, H, TOP, BAR, CY, TAU, cells, mid, half, tx, kx, now, out, free, left, rng, lerp, clamp, step, hash, noise, fbm, mix, hex, rgb, sheet, layer, put, grad, glow, path, smooth, text, water } from './kit.js'
import * as P from './parts.js'
const { all, still, slide, lit, v, css, lift, dark, pale, spots, fade, calm, pond, sea, grass, daisy, lily, hills, crag, city, roofs, clouds, smoke, road, wall, planks, steel, circuit, neonGrid, paper, brush, silk, lava, ice, star, stars, limb, halftone, rays, speed, contour, pattern, trim, filigree, rope, wires, tracks, fence, pine, bare, palm, birch, bamboo, round, trees, torii, sword, lamp, lantern, ring, crow, car, ride, fall, motes, bubbles, rain, flock, meteor, bolt, sweep, flames, levels, seats, clock } = P

// 37 taskbar vẽ tay hòa vào hình nền (meomaybe 7.3)

/* 1. Hào quang thứ hai: bệ đá đen khắc vòng chiêm tinh vàng đồng của bức tượng thiên thần. */
D['mm-hao-quang-thu-hai'] = () => all(
  fade('#0e0d0e', .92, 1018, 1044),
  still(g => {
    g.fillStyle = grad(g, 0, 1038, 0, 1080, [0, '#1a1716'], [.25, '#110f10'], [1, '#080708'])
    g.fillRect(0, 1038, W, 42)
    g.fillStyle = css('#cf9d4b', .55)
    g.fillRect(0, 1038, W, 1.4)
    g.fillStyle = css('#cf9d4b', .22)
    g.fillRect(0, 1042, W, .8)
    // Vòng hào quang chiêm tinh vàng đồng hai bên (đặt vào khoảng tối thoáng tránh đè thanh GPU)
    for (const [cx, r] of [[468, 56], [1418, 56]]) {
      const cy = 1048
      g.strokeStyle = css('#cf9d4b', .62)
      g.lineWidth = 1.2
      for (const k of [1, .82, .56]) {
        g.beginPath(); g.arc(cx, cy, r * k, Math.PI * 1.04, Math.PI * 1.96); g.stroke()
      }
      // Vòng xoắn hoa văn hào quang giống vòng trong của tượng
      g.strokeStyle = css('#ece0c8', .32)
      g.lineWidth = .9
      for (let i = 0; i < 16; i++) {
        const a = Math.PI + (i + .5) * Math.PI / 16
        g.beginPath()
        g.ellipse(cx + Math.cos(a) * r * .68, cy + Math.sin(a) * r * .68, r * .13, r * .055, a + Math.PI / 2, 0, TAU)
        g.stroke()
      }
      // Mũi kim hướng tâm vàng và viên ngọc đỏ thẫm
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + i * Math.PI / 8, l = i % 2 ? r * .12 : r * .22
        path(g, [
          [cx + Math.cos(a) * (r * .84), cy + Math.sin(a) * (r * .84)],
          [cx + Math.cos(a - .05) * (r * .84 + l * .4), cy + Math.sin(a - .05) * (r * .84 + l * .4)],
          [cx + Math.cos(a) * (r * .84 + l), cy + Math.sin(a) * (r * .84 + l)],
          [cx + Math.cos(a + .05) * (r * .84 + l * .4), cy + Math.sin(a + .05) * (r * .84 + l * .4)]
        ], 1)
        g.fillStyle = i % 4 === 0 ? '#c0393f' : '#cf9d4b'
        g.fill()
      }
      g.fillStyle = '#c0393f'
      g.beginPath(); g.arc(cx, cy, 4.4, 0, TAU); g.fill()
      g.strokeStyle = '#cf9d4b'; g.lineWidth = 1.2; g.stroke()
    }
    // Thanh viền uốn lượn giống thanh nhạc dưới chân tượng
    for (const [a, b] of [[78, 355], [1230, 1320]]) {
      g.strokeStyle = css('#cf9d4b', .7); g.lineWidth = 1.2
      g.beginPath(); g.moveTo(a, 1054); g.lineTo(b, 1054); g.stroke()
      g.fillStyle = '#c0393f'; g.fillRect(a + 8, 1052.6, (b - a) * .36, 2.8)
      for (const x of [a, b]) {
        g.beginPath(); g.arc(x, 1054, 3, 0, TAU); g.fillStyle = '#cf9d4b'; g.fill()
      }
    }
  }),
  (g, t) => {
    for (const [cx, r, s] of [[468, 56, .18], [1418, 56, -.14]]) {
      const a = Math.PI * 1.5 + Math.sin(t * s) * 1.15
      g.strokeStyle = css('#ece0c8', .85); g.lineWidth = 1.3
      g.beginPath(); g.moveTo(cx, 1048); g.lineTo(cx + Math.cos(a) * r * .92, 1048 + Math.sin(a) * r * .92); g.stroke()
      glow(g, cx + Math.cos(a) * r * .92, 1048 + Math.sin(a) * r * .92, 14, [207, 157, 75], .65)
      star(g, cx + Math.cos(a) * r * .92, 1048 + Math.sin(a) * r * .92, 5.5, '#ece0c8', .9)
    }
  },
  motes({ c: ['#cf9d4b', '#c0393f'], n: 24, v: -8, y0: 940, r: 1.4, halo: 4, seed: 101 }),
  calm('#0e0d0e', .58),
  seats('gem', '#cf9d4b', '#2b1b14'),
  clock({ f: 'Cormorant', w: 600, s: 29, c: '#ece0c8' })
)

/* 2. Lưỡi kiếm cuối: nền khắc gỗ đen trắng cùng thanh trường kiếm chuôi đỏ đặt ngang mép đáy. */
D['mm-luoi-kiem-cuoi'] = () => all(
  fade('#070708', .94, 1020, 1042),
  still(g => {
    const R = rng(202)
    // Nét khắc gỗ (woodcut hatching) mờ dần lên từ cạnh đen ở hai bên
    g.strokeStyle = css('#ece6da', .2)
    g.lineWidth = .8
    for (let x = 10; x < W - 10; x += 6) {
      if (out(x) < 16 || x > kx - 70) continue
      const h = (12 + fbm(x * .014, 2) * 34) * lift(x, .1)
      g.beginPath(); g.moveTo(x, 1042); g.lineTo(x + 5, 1042 - h); g.stroke()
      if (R() < .55) {
        g.beginPath(); g.moveTo(x - 4, 1044 - h * .4); g.lineTo(x + 9, 1044 - h * .65); g.stroke()
      }
    }
    // Thanh trường kiếm khắc nét đặt ngang bên trái (chuôi đỏ, hộ thủ vàng đồng, lưỡi thép dài)
    const y = 1054
    g.fillStyle = '#3b1518'
    g.beginPath(); g.roundRect(78, y - 4.5, 86, 9, 3); g.fill()
    g.strokeStyle = '#b8343a'; g.lineWidth = 2.2
    for (let i = 0; i < 8; i++) {
      g.beginPath(); g.moveTo(86 + i * 9.5, y - 4.5); g.lineTo(92 + i * 9.5, y + 4.5); g.stroke()
    }
    // Chuôi quả trám vàng
    path(g, [[62, y], [72, y - 7], [82, y], [72, y + 7]], 1)
    g.fillStyle = '#d0a458'; g.fill()
    // Hộ thủ uốn chữ S giống thanh kiếm dưới chữ XI XI
    g.strokeStyle = '#b8343a'; g.lineWidth = 3.2; g.lineCap = 'round'
    g.beginPath(); g.moveTo(168, y - 16); g.quadraticCurveTo(156, y - 12, 166, y); g.quadraticCurveTo(176, y + 12, 164, y + 16); g.stroke()
    g.strokeStyle = '#d0a458'; g.lineWidth = 1.4; g.stroke()
    // Lưỡi kiếm thép ánh bạc có rãnh huyết
    path(g, [[170, y - 4.5], [648, y - 2.2], [684, y], [648, y + 2.2], [170, y + 4.5]], 1)
    g.fillStyle = grad(g, 0, y - 5, 0, y + 5, [0, '#ece6da'], [.48, '#8a857e'], [.52, '#2d2b2a'], [1, '#6a6660'])
    g.fill()
    g.fillStyle = '#b8343a'; g.fillRect(174, y - .9, 175, 1.8)
    // Hoa văn đoản kiếm đối xứng bên phải trước đồng hồ
    path(g, [[1565, y], [1545, y - 3.2], [1265, y - 1.8], [1240, y], [1265, y + 1.8], [1545, y + 3.2]], 1)
    g.fillStyle = grad(g, 0, y - 3, 0, y + 3, [0, '#ece6da'], [.5, '#686460'], [1, '#262425'])
    g.fill()
    g.strokeStyle = '#d0a458'; g.lineWidth = 2
    g.beginPath(); g.moveTo(1545, y - 10); g.lineTo(1545, y + 10); g.stroke()
  }),
  (g, t) => {
    // Tia sáng chạy dọc lưỡi kiếm bên trái
    const x = 175 + ((t * 145) % 520)
    g.globalCompositeOperation = 'lighter'
    glow(g, x, 1054, 24, [236, 230, 218], .55)
    star(g, x, 1054, 7, '#ece6da', .9)
  },
  fall({ shape: 'ash', cols: ['#ece6da', '#d0a458', '#b8343a'], n: 18, r: 2.8, v: -15, wind: 10, y0: 930, seed: 204 }),
  calm('#070708', .6),
  seats('shield', '#d0a458', '#1a181c'),
  clock({ f: 'Imbue', w: 600, s: 32, c: '#ece6da' })
)

/* 3. Hội Bạc: gai kim loại bạc lỏng (chrome sigil) uốn đối xứng từ hai mép và dấu sáp đỏ. */
D['mm-hoi-bac'] = () => all(
  fade('#08090b', .95, 1018, 1040),
  still(g => {
    const thorn = (x0, d) => {
      const X = q => x0 + d * q
      // Các nhánh gai bạc lỏng sắc lẹm đan xen kiểu cyber-sigilism lấy từ ấn bạc giữa hình
      const curves = [
        [[0, 12], [58, -32], [145, -56], [238, -8], [142, -36], [56, -14], [14, 18]],
        [[86, 10], [164, -44], [270, -64], [362, -16], [262, -46], [164, -22], [102, 16]],
        [[186, 12], [282, -26], [392, -42], [496, -2], [386, -26], [284, -10], [202, 16]],
        [[28, 4], [12, -36], [54, -52], [32, -24], [52, 8]],
        [[198, -14], [242, -58], [308, -46], [250, -34], [218, -4]],
        [[338, -6], [398, -38], [456, -28], [404, -18], [354, 4]]
      ]
      for (const pts of curves) {
        g.beginPath(); g.moveTo(X(pts[0][0]), 1044 + pts[0][1])
        for (let i = 1; i < pts.length; i += 2) {
          const p1 = pts[i], p2 = pts[i + 1] ?? pts[0]
          g.quadraticCurveTo(X(p1[0]), 1044 + p1[1], X(p2[0]), 1044 + p2[1])
        }
        g.closePath()
        g.fillStyle = grad(g, 0, 982, 0, 1064, [0, '#eef0f4'], [.38, '#c9d2de'], [.68, '#1a202b'], [1, '#8fa6c4'])
        g.fill()
        g.strokeStyle = css('#eef0f4', .88); g.lineWidth = .85; g.stroke()
      }
    }
    thorn(112, 1)
    thorn(1585, -1)
    g.fillStyle = css('#8fa6c4', .38); g.fillRect(0, 1040, W, 1.2)
    // Con dấu sáp đỏ tròn nhỏ bên trái gợi dấu lịch 24 trong hình
    const sx = 62, sy = 1058
    g.fillStyle = '#6e161d'
    g.beginPath(); g.arc(sx, sy, 15, 0, TAU); g.fill()
    g.fillStyle = '#9e262e'
    g.beginPath(); g.arc(sx, sy, 11.5, 0, TAU); g.fill()
    g.strokeStyle = css('#eef0f4', .35); g.lineWidth = 1; g.stroke()
    star(g, sx, sy, 6.5, '#eef0f4', .75)
  }),
  sweep({ c: '#eef0f4', v: 310, w: 96, y0: 1039, a: .22, pause: 900 }),
  (g, t) => {
    for (const [x, y, p] of [[166, 994, 0], [382, 984, 1.7], [510, 1018, 3.2], [1315, 984, 2.3], [1530, 994, 4.1]]) {
      const k = Math.pow(Math.max(0, Math.sin(t * 1.4 + p)), 6)
      if (k > .06) star(g, x, y, 10 * k, '#eef0f4', k)
    }
  },
  calm('#08090b', .66),
  seats('shard', '#c9d2de', '#8fa6c4'),
  clock({ f: 'Grenze Gotisch', w: 600, s: 29, c: '#eef0f4' })
)

/* 4. Kẻ khoác đêm: triền đồi cỏ đêm lấm tấm hoa trắng nhỏ, vòng nhật nguyệt trái và chân trời ấm bên phải. */
D['mm-ke-khoac-dem'] = () => all(
  still(g => {
    // Quầng sáng ấm áp xa xôi ở chân trời bên phải giống nền
    glow(g, 1450, 1044, 210, [216, 180, 119], .22)
    glow(g, 380, 1032, 240, [110, 152, 224], .14)
  }),
  hills({ cols: ['#16223b', '#0e1629', '#070b16'], h: 42, y: 1054, seed: 41, rim: '#6b8ec9' }),
  still(g => {
    // Biểu tượng vòng mặt trăng tia sáng mảnh góc trái giống widget Ngày 16
    const x = 136, y = 1042
    glow(g, x, y, 36, [169, 196, 255], .34)
    g.strokeStyle = css('#eef2fb', .62); g.lineWidth = 1
    for (let i = 0; i < 20; i++) {
      const a = i * TAU / 20, l = i % 2 ? 18 : 24
      g.beginPath(); g.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
    }
    g.fillStyle = '#0c1426'; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill()
    g.strokeStyle = '#a9c4ff'; g.lineWidth = 1.5; g.stroke()
    g.fillStyle = '#eef2fb'
    g.beginPath(); g.arc(x, y, 9, Math.PI * .35, Math.PI * 1.45); g.ellipse(x + 2, y, 5.2, 9, 0, Math.PI * 1.45, Math.PI * .35, true); g.fill()
  }),
  grass({ cols: ['#1c2b47', '#10192c', '#070b16'], h: 36, n: 290, wind: .75, seed: 44, flowers: { cols: ['#eef2fb', '#d8b477', '#a9c4ff'], n: 44, r: 2.3 } }),
  smoke({ c: '#7fa4dc', a: .1, y: 1032, n: 10, r: 170, v: 8, seed: 45 }),
  stars({ n: 55, y0: 960, y1: 1035, c: '#eef2fb', seed: 46 }),
  calm('#080d1a', .55),
  seats('moon', '#a9c4ff', '#162138'),
  clock({ f: 'Fraunces', w: 600, s: 26, c: '#eef2fb' })
)

/* 5. Trại lửa dưới thành: tường thành đá phủ tuyết, bánh xe gỗ cũ và lò đuốc gác cháy ấm hai bên. */
D['mm-trai-lua-duoi-thanh'] = () => all(
  wall({ c: '#29323e', gap: '#0e1218', y: 1038, h: 13, seed: 51, hi: .2 }),
  still(g => {
    // Cửa châu mai tường thành và lớp tuyết đọng hai bên
    for (let x = 24; x < W - 24; x += 66) {
      if (out(x + 22) < 28 || x > kx - 95) continue
      const h = 14 + (hash(x, 5) * 14)
      g.fillStyle = grad(g, 0, 1038 - h, 0, 1044, [0, '#3e4a59'], [1, '#1a2029'])
      g.fillRect(x, 1038 - h, 42, h + 6)
      // Tuyết phủ đỉnh tường thành
      g.fillStyle = '#dce8f4'
      g.beginPath(); g.moveTo(x - 1, 1038 - h + 3); g.quadraticCurveTo(x + 21, 1038 - h - 5, x + 43, 1038 - h + 3); g.lineTo(x + 42, 1038 - h + 6); g.lineTo(x, 1038 - h + 6); g.fill()
    }
    // Bánh xe gỗ phủ tuyết bên trái giống đống đổ nát dưới thành
    const wx = 132, wy = 1044
    g.strokeStyle = '#47362b'; g.lineWidth = 4
    g.beginPath(); g.arc(wx, wy, 22, 0, TAU); g.stroke()
    g.lineWidth = 2
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8
      g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a) * 21, wy + Math.sin(a) * 21); g.stroke()
    }
    g.strokeStyle = '#cfe0f0'; g.lineWidth = 2.4
    g.beginPath(); g.arc(wx, wy, 22, Math.PI * 1.15, Math.PI * 1.85); g.stroke()
    // Đế chảo lửa sắt gắn đúng khe giữa các lỗ châu mai tường thành
    for (const bx of [474, 606, 1332, 1464]) {
      g.fillStyle = '#181c22'
      g.fillRect(bx - 2.5, 1020, 5, 22)
      path(g, [[bx - 13, 1012], [bx + 13, 1012], [bx + 8, 1022], [bx - 8, 1022]], 1)
      g.fill()
      g.strokeStyle = '#5a6674'; g.lineWidth = 1; g.stroke()
    }
  }),
  (g, t) => {
    g.globalCompositeOperation = 'lighter'
    for (const [i, bx] of [474, 606, 1332, 1464].entries()) {
      const f = .78 + .22 * noise(t * 7 + i * 4)
      glow(g, bx, 1006, 56 * f, [227, 154, 79], .58 * f)
      for (const [col, w, h] of [['#d4642a', 10, 20], ['#e39a4f', 7, 15], ['#fff0c4', 3.6, 9]]) {
        const s = Math.sin(t * 9 + i * 2 + w) * 2.5
        g.fillStyle = col
        g.beginPath(); g.moveTo(bx - w, 1012); g.quadraticCurveTo(bx - w * .6, 1012 - h * .6, bx + s, 1012 - h * f); g.quadraticCurveTo(bx + w * .6, 1012 - h * .6, bx + w, 1012); g.fill()
      }
    }
  },
  motes({ c: ['#e39a4f', '#ffd28a'], n: 24, v: -20, y0: 930, y1: 1025, r: 1.4, halo: 4, seed: 53 }),
  fall({ shape: 'flake', cols: ['#e8f2fc', '#b4cce4'], n: 28, r: 2.5, v: 18, wind: 14, tumble: false, seed: 55 }),
  calm('#12161c', .6),
  seats('flame', '#e39a4f', '#8fb6d6'),
  clock({ f: 'Podkova', w: 700, s: 26, c: '#f1ebdf' })
)

/* 6. Đàn chim báo trận: mây sáng xanh trời, chuỗi ngọc trai, viền giáp thép và cờ đuôi nheo bay cùng chim trắng. */
D['mm-dan-chim-bao-tran'] = () => all(
  clouds({ cols: ['#f6f9fd', '#dce9f7', '#bdd4ec'], h: 36, y: 1054, r: 22, speed: 2.5, seed: 61 }),
  still(g => {
    // Mảng giáp thép xanh đậm bên mép trái và chân cột cờ bên phải (giữ vùng khay phải sáng mây sạch cho chữ đen)
    path(g, [[0, 1080], [0, 1034], [195, 1044], [285, 1080]], 1)
    g.fillStyle = grad(g, 0, 1034, 240, 1080, [0, '#2a4568'], [.5, '#172942'], [1, '#4c739e'])
    g.fill()
    g.strokeStyle = css('#ffffff', .65); g.lineWidth = 1.4; g.stroke()
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#c89b6e'
      g.beginPath(); g.arc(24 + i * 44, 1044 + i * 3, 2.4, 0, TAU); g.fill()
    }
    // Bệ giáp thép nhỏ đỡ chân cột cờ hiệu bên phải giữa
    path(g, [[1222, 1080], [1268, 1052], [1372, 1052], [1416, 1080]], 1)
    g.fillStyle = grad(g, 1222, 1052, 1416, 1080, [0, '#4c739e'], [.5, '#1b314f'], [1, '#2c486d'])
    g.fill()
    g.strokeStyle = css('#ffffff', .7); g.lineWidth = 1.2; g.stroke()
    for (const rx of [1278, 1306, 1360]) {
      g.fillStyle = '#c89b6e'; g.beginPath(); g.arc(rx, 1062, 2.2, 0, TAU); g.fill()
    }
    // Chuỗi hạt ngọc trai vắt ngang bên trái (gợi vòng ngọc trai trên cổ giáp)
    const p0 = 260, p1 = 620
    g.strokeStyle = css('#1f5a94', .4); g.lineWidth = 1
    g.beginPath(); g.moveTo(p0, 1042); g.quadraticCurveTo((p0 + p1) / 2, 1068, p1, 1042); g.stroke()
    for (let i = 0; i <= 22; i++) {
      const u = i / 22, x = lerp(p0, p1, u), y = 1042 + Math.sin(u * Math.PI) * 14
      g.fillStyle = '#0f1c33'; g.beginPath(); g.arc(x + .8, y + 1.2, 4.4, 0, TAU); g.fill()
      g.fillStyle = grad(g, x - 3, y - 3, x + 3, y + 3, [0, '#ffffff'], [.6, '#dfe8f2'], [1, '#8da4bf'])
      g.beginPath(); g.arc(x, y, 4.4, 0, TAU); g.fill()
    }
    // Cán cờ hiệu bên phải
    g.fillStyle = '#253954'; g.fillRect(1332, 990, 3.2, 86)
    g.fillStyle = '#8a3a1c'; g.beginPath(); g.arc(1333.6, 988, 4, 0, TAU); g.fill()
  }),
  (g, t) => {
    // Lá cờ hiệu nâu đỏ bay phấp phới trong gió trời
    const x = 1335, y = 994, w = 88
    g.fillStyle = '#8a3a1c'
    g.beginPath(); g.moveTo(x, y)
    for (let i = 1; i <= 10; i++) {
      const u = i / 10
      g.lineTo(x + u * w, y + Math.sin(t * 4.5 - u * 4.2) * 5 * u)
    }
    g.lineTo(x + w * .82, y + 10 + Math.sin(t * 4.5 - 3.6) * 4)
    for (let i = 10; i >= 0; i--) {
      const u = i / 10
      g.lineTo(x + u * w, y + 20 + Math.sin(t * 4.5 - u * 4.2) * 5 * u)
    }
    g.closePath(); g.fill()
    g.strokeStyle = '#f4f8fc'; g.lineWidth = 1.4
    g.beginPath(); g.moveTo(x + 4, y + 10); g.lineTo(x + w * .68, y + 10 + Math.sin(t * 4.5 - 2.6) * 3.5); g.stroke()
  },
  flock({ c: '#ffffff', n: 10, y: 920, v: 26, s: 1.25, spread: 70, seed: 64 }),
  fall({ shape: 'feather', cols: ['#ffffff', '#eef5fc'], n: 10, r: 5.5, v: 13, wind: 18, seed: 66 }),
  calm('#dce8f5', .72),
  seats('wing', '#1f5a94', '#8a3a1c'),
  clock({ f: 'Cormorant', w: 700, s: 29, c: '#0f1c33' })
)

/* 7. Nguyệt thực đỏ: mặt hồ đỏ rực soi bóng trăng lớn, gốc cây ngập nước và quạ đen đậu trên cọc. */
D['mm-nguyet-thuc-do'] = img => all(
  pond(img, { c: '#1a0406', a: .62, amp: 5, y0: 1024, glint: '#f0b070', ga: .5, n: 75, v: .7 }),
  smoke({ c: '#cc3528', a: .14, y: 1030, n: 12, r: 190, flat: .2, v: 7, seed: 71 }),
  still(g => {
    // Gốc cây rừng ngập nước vươn cành khô tự nhiên hai bên hòa vào rừng đỏ
    for (const [x, h, s] of [[68, 118, 71], [192, 92, 72], [568, 78, 73], [1348, 86, 74], [1544, 112, 75]]) {
      bare(g, x, 1074, h, '#170305', s)
      path(g, [[x - 14, 1076], [x - 5, 1046], [x + 5, 1046], [x + 14, 1076]], 1)
      g.fillStyle = '#150305'; g.fill()
    }
    // Hai cọc cây có quạ đen đậu giống giữa hồ trong ảnh
    for (const [sx, sh, dir] of [[448, 36, 1], [1262, 42, -1]]) {
      path(g, [[sx - 9, 1072], [sx - 5, 1072 - sh], [sx + 5, 1072 - sh + 3], [sx + 10, 1072]], 1)
      g.fillStyle = '#160305'; g.fill()
      g.save(); g.translate(sx, 1072 - sh - 6); g.scale(dir, 1)
      g.fillStyle = '#120204'
      g.beginPath(); g.ellipse(0, 0, 7.5, 4.8, -.4, 0, TAU); g.fill()
      g.beginPath(); g.arc(6.5, -5.5, 3.6, 0, TAU); g.fill()
      path(g, [[9, -6.5], [14, -4.5], [9, -4]], 1); g.fill()
      path(g, [[-5, 2], [-15, 7], [-11, 9], [-3, 5]], 1); g.fill()
      g.restore()
    }
  }),
  (g, t) => {
    // Vòng sóng nước lan quanh gốc cây ngập nước
    for (const [i, x] of [68, 448, 568, 1262, 1544].entries()) {
      const q = (t * .26 + i * .23) % 1
      g.strokeStyle = css('#f0b070', (1 - q) * .5)
      g.lineWidth = 1.1
      g.beginPath(); g.ellipse(x, 1066, 14 + q * 44, 2.5 + q * 6, 0, 0, TAU); g.stroke()
    }
  },
  flock({ c: '#210508', n: 5, y: 924, v: 18, s: 1.15, spread: 44, seed: 74 }),
  calm('#1a0406', .45),
  seats('ripple', '#f0b070', '#ff5a48'),
  clock({ f: 'Yeseva One', w: 400, s: 26, c: '#ffe9dc', mode: 'ghost', y: 1057 })
)

/* 8. Đầu lâu điểm ảnh: bảng ma trận chấm LED đen tuyền, sóng nhịp thở ("Còn thở") và điểm ảnh đỏ rã rời. */
D['mm-dau-lau-diem-anh'] = () => all(
  still(g => {
    g.fillStyle = '#050505'; g.fillRect(0, 1036, W, 44)
    g.fillStyle = '#181616'; g.fillRect(0, 1036, W, 1)
    // Lưới điểm ảnh tắt mờ dọc toàn bộ thanh tác vụ
    g.fillStyle = '#1c1a1a'
    for (let y = 1043; y <= 1074; y += 6.5) {
      for (let x = 14; x < W - 12; x += 7) {
        if (out(x) < 10 || x > kx - 60) continue
        g.beginPath(); g.arc(x, y, 1.7, 0, TAU); g.fill()
      }
    }
    // Vòng đồng hồ đo nhỏ góc trái giống bộ dial 62/80/70
    const cx = 56, cy = 1058
    g.strokeStyle = '#2a2727'; g.lineWidth = 2.6
    g.beginPath(); g.arc(cx, cy, 13, 0, TAU); g.stroke()
    g.strokeStyle = '#ff352b'
    g.beginPath(); g.arc(cx, cy, 13, -Math.PI * .7, Math.PI * .5); g.stroke()
    g.fillStyle = '#f4f1ee'; g.beginPath(); g.arc(cx, cy, 2.2, 0, TAU); g.fill()
  }),
  (g, t) => {
    // Sóng nhịp tim ma trận chấm chạy dọc hai cánh
    const pulse = u => {
      const q = ((u % 1) + 1) % 1
      if (q < .08) return Math.sin(q / .08 * Math.PI) * .35
      if (q > .14 && q < .20) return -Math.sin((q - .14) / .06 * Math.PI) * .45
      if (q >= .20 && q < .27) return Math.sin((q - .20) / .07 * Math.PI)
      if (q >= .27 && q < .33) return -Math.sin((q - .27) / .06 * Math.PI) * .55
      return 0
    }
    for (const [x0, x1] of [[98, 700], [1225, 1590]]) {
      for (let x = x0; x < x1; x += 7) {
        const val = pulse(x * .0036 - t * .55)
        const row = Math.round(2.5 - val * 2.2)
        const py = 1043 + clamp(row, 0, 4) * 6.5
        const hot = Math.abs(val) > .45
        g.fillStyle = hot ? '#ff352b' : '#d9d2cb'
        g.beginPath(); g.arc(x, py, hot ? 2.2 : 1.8, 0, TAU); g.fill()
        if (hot) {
          g.fillStyle = css('#ff352b', .35)
          g.beginPath(); g.arc(x, py, 4.4, 0, TAU); g.fill()
        }
      }
    }
  },
  fall({ shape: 'square', cols: ['#ff352b', '#b81d18', '#d9d2cb'], n: 26, r: 3.4, v: -20, wind: 4, y0: 930, tumble: false, spin: 0, seed: 82 }),
  calm('#050505', .62),
  seats('dots', '#ff352b'),
  clock({ f: 'Handjet', w: 600, s: 26, c: '#ff352b', c2: '#0c0808', mode: 'led' })
)

/* 9. Hiệp sĩ mực: giấy dó xé mép, sàn gỗ nét mực phối cảnh tỏa từ giữa và triện son đỏ. */
D['mm-hiep-si-muc'] = () => all(
  paper({ c: '#f6f5f2', y: 1038, tear: 3.2, seed: 91, fibre: '#ffffff', shadow: .2, spec: '#3c4f63' }),
  still(g => {
    // Nét sàn gỗ phối cảnh mực đen tiếp nối góc nhọn dưới chân hiệp sĩ
    g.strokeStyle = css('#121212', .55); g.lineWidth = 1.2
    for (let i = -14; i <= 14; i++) {
      if (i === 0) continue
      const x1 = mid + i * 26, x2 = mid + i * 94
      if (Math.abs(x1 - mid) < 40) continue
      g.beginPath(); g.moveTo(x1, 1039); g.lineTo(x2, 1080); g.stroke()
    }
    // Nét bút mực khô sượt ngang hai đầu giấy
    const R = rng(92)
    for (const [x0, x1] of [[24, 490], [1260, 1560]]) {
      for (let i = 0; i < 8; i++) {
        g.strokeStyle = css('#121212', .08 + R() * .16)
        g.lineWidth = .7 + R() * 1.4
        const y = 1044 + i * 3.8
        g.beginPath(); g.moveTo(x0 + R() * 30, y); g.lineTo(x1 - R() * 40, y + (R() - .5) * 2); g.stroke()
      }
    }
    // Con triện son đỏ cổ bên trái
    const sx = 86, sy = 1058
    g.fillStyle = '#a3241c'
    g.beginPath(); g.roundRect(sx - 13, sy - 13, 26, 26, 2); g.fill()
    g.strokeStyle = '#f6f5f2'; g.lineWidth = 1.5
    g.strokeRect(sx - 9, sy - 9, 18, 18)
    g.beginPath(); g.moveTo(sx, sy - 9); g.lineTo(sx, sy + 9); g.moveTo(sx - 9, sy); g.lineTo(sx + 9, sy); g.stroke()
    // Vệt mực xanh chàm mảnh bên phải
    g.fillStyle = css('#3c4f63', .72); g.fillRect(1310, 1058, 175, 2.4)
  }),
  fall({ shape: 'ash', cols: ['#121212', '#3c4f63', '#a3241c'], n: 16, r: 2.8, v: 16, wind: 10, y0: 930, seed: 94 }),
  calm('#f6f5f2', .78),
  seats('enso', '#121212'),
  clock({ f: 'Shippori', w: 700, s: 22, c: '#a3241c', mode: 'stamp' })
)

/* 10. Rìa cực quang: chân trời hành tinh tím cong ngoài quỹ đạo, rèm cực quang xanh ngọc và sóng đo mạng. */
D['mm-ria-cuc-quang'] = () => all(
  limb({ c: '#261b4f', air: '#37e0a4', y: 1036, r: 6400, seed: 103 }),
  (g, t) => {
    // Rèm cực quang xanh ngọc - tím dựng dọc hai bên chân trời
    g.globalCompositeOperation = 'lighter'
    for (const [x0, x1] of [[40, 680], [1230, 1580]]) {
      for (let x = x0; x <= x1; x += 14) {
        const w = Math.sin(x * .014 + t * .55) * .5 + Math.sin(x * .031 - t * .38) * .5
        if (w < -.1) continue
        const h = 42 + (w + .1) * 56, col = Math.sin(x * .009 + t * .2) > 0 ? '#37e0a4' : '#a77cf0'
        g.fillStyle = grad(g, 0, 1040 - h, 0, 1044, [0, css(col, 0)], [.55, css(col, .34 * (w + .25))], [1, css(col, .08)])
        g.fillRect(x, 1040 - h, 10, h + 4)
      }
    }
    // Sóng đo băng thông giống góc phải hình (640 KB/s)
    g.globalCompositeOperation = 'source-over'
    g.strokeStyle = css('#ecfff7', .65); g.lineWidth = 1.2
    g.beginPath()
    for (let x = 1245; x <= 1565; x += 4) {
      const q = (x - 1245) / 320, y = 1058 - Math.sin(q * TAU * 3.5 - t * 1.4) * 9 * Math.sin(q * Math.PI)
      x === 1245 ? g.moveTo(x, y) : g.lineTo(x, y)
    }
    g.stroke()
    g.strokeStyle = css('#37e0a4', .45); g.lineWidth = 1
    g.beginPath()
    for (let x = 1245; x <= 1565; x += 4) {
      const q = (x - 1245) / 320, y = 1064 + Math.cos(q * TAU * 2.5 - t * .9) * 5 * Math.sin(q * Math.PI)
      x === 1245 ? g.moveTo(x, y) : g.lineTo(x, y)
    }
    g.stroke()
    // Vệ tinh nhỏ lướt dọc đường chân trời quỹ đạo
    const sx = ((t * 28) % (W + 120)) - 60
    const sy = 1034 + ((sx - mid) * (sx - mid)) / 12800
    glow(g, sx, sy, 14, [55, 224, 164], .8)
    g.fillStyle = '#ecfff7'; g.beginPath(); g.arc(sx, sy, 2.2, 0, TAU); g.fill()
  },
  stars({ n: 55, y0: 950, y1: 1028, c: '#ecfff7', seed: 106 }),
  calm('#090b1d', .56),
  seats('tube', '#37e0a4'),
  clock({ f: 'Jura', w: 600, s: 26, c: '#ecfff7' })
)

/* 11. Ngân hà nghiêng: dải bụi thiên hà cam đào nghiêng 28 độ vắt qua nền tím đậm cùng sao băng chéo. */
D['mm-ngan-ha-nghieng'] = () => all(
  fade('#170d20', .9, 1014, 1042),
  still(g => {
    // Dải bụi ngân hà nghiêng mềm mại không cạnh cứng đồng bộ góc nghiêng của ảnh
    for (const [cx, cy, col, rx, ry, a] of [
      [330, 1062, '#8fa2ff', 290, 44, .22],
      [420, 1058, '#ff9a6c', 235, 34, .34],
      [455, 1054, '#fff2e8', 135, 16, .24],
      [1425, 1060, '#ff9a6c', 220, 34, .28],
      [1355, 1064, '#8fa2ff', 250, 42, .22]
    ]) {
      g.save()
      g.translate(cx, cy)
      g.rotate(-.46)
      g.scale(1, ry / rx)
      glow(g, 0, 0, rx, v(col), a)
      g.restore()
    }
    // Các vạch góc nghiêng mỏng gợi con số 1113 nghiêng
    g.strokeStyle = css('#ff9a6c', .42); g.lineWidth = 1.1
    for (const x of [140, 210, 560, 1270, 1510]) {
      g.beginPath(); g.moveTo(x - 16, 1076); g.lineTo(x + 28, 1038); g.stroke()
    }
  }),
  stars({ n: 120, y0: 970, y1: 1076, c: '#fff2e8', seed: 112 }),
  (g, t) => {
    for (const [x, y, p, c] of [[280, 1048, 0, '#ff9a6c'], [465, 1022, 1.4, '#fff2e8'], [615, 1052, 2.8, '#8fa2ff'], [1345, 1046, .9, '#ff9a6c'], [1488, 1028, 3.6, '#8fa2ff']]) {
      const k = .45 + .55 * Math.sin(t * 1.6 + p)
      star(g, x, y, 7.5 * k, c, k)
    }
  },
  meteor({ c: '#ff9a6c', every: 5.2, y: 940, len: 240, seed: 115 }),
  calm('#140b1c', .56),
  seats('slab', '#ff9a6c', '#2b193c'),
  clock({ f: 'Imbue', w: 600, s: 21, c: '#fff2e8', c2: '#ff9a6c', mode: 'stack' })
)

/* 12. Tinh vân lửa: khí tinh vân lam ngọc và cam rực cùng thước chia độ hải trình nhật ký tàu. */
D['mm-tinh-van-lua'] = () => all(
  fade('#04161c', .88, 1012, 1044),
  smoke({ c: '#298994', a: .18, y: 1042, n: 14, r: 170, v: 9, seed: 121 }),
  smoke({ c: '#ff8a4a', a: .12, y: 1032, n: 10, r: 140, v: -6, seed: 122 }),
  still(g => {
    // Thước chia độ thiên văn của nhật ký tàu vũ trụ dọc hai cánh
    g.strokeStyle = css('#4fd0c0', .48); g.lineWidth = 1
    g.beginPath(); g.moveTo(40, 1040); g.lineTo(mid - half - 28, 1040); g.moveTo(mid + half + 28, 1040); g.lineTo(kx - 66, 1040); g.stroke()
    for (let x = 50; x < W - 40; x += 14) {
      if (out(x) < 28 || x > kx - 70) continue
      const big = (x - 50) % 70 === 0
      g.strokeStyle = big ? css('#ff8a4a', .8) : css('#4fd0c0', .38)
      g.beginPath(); g.moveTo(x, 1040); g.lineTo(x, 1040 - (big ? 11 : 5)); g.stroke()
    }
    text(g, 'NGÀY 357', 54, 1058, "600 12px 'Saira',sans-serif", css('#4fd0c0', .75))
    text(g, 'KÝ HIỆU 04', 1244, 1058, "600 12px 'Saira',sans-serif", css('#ff8a4a', .75))
  }),
  (g, t) => {
    // Ngôi sao 4 cánh nhiễu xạ rực sáng như trong lõi tinh vân
    g.globalCompositeOperation = 'lighter'
    for (const [x, y, r, c, p] of [[240, 1024, 14, '#4fd0c0', 0], [540, 1014, 18, '#ff8a4a', 1.8], [1390, 1022, 16, '#fbf1e2', 3.1], [1530, 1012, 12, '#4fd0c0', 4.4]]) {
      const k = .6 + .4 * Math.sin(t * 1.8 + p)
      glow(g, x, y, r * 2.1, v(c), .35 * k)
      star(g, x, y, r * k, '#fbf1e2', .95 * k)
    }
  },
  motes({ c: ['#ff8a4a', '#4fd0c0'], n: 32, v: -10, y0: 930, r: 1.5, halo: 5, seed: 125 }),
  calm('#04151b', .54),
  seats('halo', '#ff8a4a'),
  clock({ f: 'Saira', w: 600, s: 25, c: '#fbf1e2' })
)

/* 13. Trạm quỹ đạo: vách thép trạm không gian, đường cong hành tinh xanh bên phải và trạm năng lượng mặt trời bay ngang. */
D['mm-tram-quy-dao'] = () => all(
  still(g => {
    // Đường cong hành tinh xanh lam tiếp nối góc phải dưới hình nền
    const cx = 1480, r = 1650, y = 1024
    for (let i = 14; i > 0; i--) {
      g.beginPath(); g.arc(cx, y + r, r + i * 1.6, Math.PI * 1.25, Math.PI * 1.75)
      g.strokeStyle = css('#8f9dff', .05 * (1 - i / 15) * 2.6); g.lineWidth = 3; g.stroke()
    }
    g.beginPath(); g.arc(cx, y + r, r, Math.PI * 1.22, Math.PI * 1.78)
    g.fillStyle = grad(g, 0, y, 0, 1080, [0, '#364d8f'], [.35, '#131d42'], [1, '#060916'])
    g.fill()
    g.strokeStyle = css('#eef0fb', .8); g.lineWidth = 1.4; g.stroke()
  }),
  steel({ c: '#121624', y: 1042, seam: 260, bolt: false, cut: 8, seed: 131 }),
  still(g => {
    // Thanh đèn trạng thái bảng bay bên trái giống bảng chia ô trên nền
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i < 9 ? '#8f9dff' : i < 12 ? '#ffc27a' : '#22273a'
      g.fillRect(62 + i * 14, 1054, 9, 10)
    }
    g.strokeStyle = css('#8f9dff', .35); g.lineWidth = 1
    g.strokeRect(56, 1049, 232, 20)
  }),
  ride({ v: 18, at: 1200, draw: (g, x, t) => {
    const y = 1018 + Math.sin(t * .6) * 2
    g.save(); g.translate(x, y)
    // Giàn pin mặt trời và khoang trạm quỹ đạo thu nhỏ
    g.fillStyle = '#304378'
    for (const o of [-32, -16, 12, 28]) g.fillRect(o, -9, 11, 18)
    g.strokeStyle = '#8f9dff'; g.lineWidth = .8
    for (const o of [-32, -16, 12, 28]) g.strokeRect(o, -9, 11, 18)
    g.fillStyle = '#d4dcf2'; g.fillRect(-38, -1.6, 80, 3.2)
    g.fillStyle = '#eef0fb'; g.beginPath(); g.roundRect(-8, -4.5, 16, 9, 2); g.fill()
    if (Math.sin(t * 4) > 0) {
      glow(g, 0, -6, 10, [255, 194, 122], .85)
      g.fillStyle = '#ffc27a'; g.beginPath(); g.arc(0, -6, 1.8, 0, TAU); g.fill()
    }
    g.restore()
  } }),
  stars({ n: 50, y0: 940, y1: 1030, c: '#eef0fb', seed: 134 }),
  calm('#060811', .58),
  seats('cap', '#8f9dff', '#181c2e'),
  clock({ f: 'Barlow Condensed', w: 700, s: 23, c: '#eef0fb', c2: '#151824', mode: 'flip' })
)

/* 14. Chân trời sự kiện: các cung thấu kính hấp dẫn vàng cam uốn quanh hố đen và quỹ đạo hành tinh xoay. */
D['mm-chan-troi-su-kien'] = () => all(
  fade('#050505', .94, 1016, 1044),
  still(g => {
    // Dải đĩa bồi tụ bẻ cong ánh sáng kiểu thấu kính hấp dẫn hai bên
    for (let i = 0; i < 6; i++) {
      const o = i * 4.5
      g.strokeStyle = css(i < 3 ? '#ff9d4a' : '#ffd9a0', .38 - i * .05)
      g.lineWidth = 2.4 - i * .26
      g.beginPath(); g.moveTo(0, 1052 + o); g.bezierCurveTo(360, 1012 + o, 680, 1072 - o * .4, mid - half - 18, 1058); g.stroke()
      g.beginPath(); g.moveTo(mid + half + 18, 1058); g.bezierCurveTo(1320, 1074 - o * .4, 1520, 1010 + o, W, 1050 + o); g.stroke()
    }
    // Cung nhật động và đường chân trời độ cao bên trái (gợi Mọc 06:31 - Lặn 17:21)
    const ox = 250, oy = 1058
    g.strokeStyle = css('#ffd9a0', .45); g.lineWidth = 1
    g.beginPath(); g.moveTo(ox - 135, oy); g.lineTo(ox + 135, oy); g.stroke()
    for (let x = ox - 130; x <= ox + 130; x += 13) {
      g.beginPath(); g.moveTo(x, oy); g.lineTo(x, oy - (x % 26 === 0 ? 5 : 2.5)); g.stroke()
    }
    g.setLineDash([2.5, 3])
    g.beginPath(); g.arc(ox, oy + 26, 98, Math.PI * 1.15, Math.PI * 1.85); g.stroke()
    g.setLineDash([])
    // Vòng quỹ đạo tròn tinh tế bên phải
    g.strokeStyle = css('#ffd9a0', .36); g.lineWidth = 1
    g.beginPath(); g.arc(1410, 1058, 44, Math.PI, TAU); g.stroke()
  }),
  (g, t) => {
    g.globalCompositeOperation = 'lighter'
    // Hành tinh cam và mặt trăng trắng chạy trên quỹ đạo trái & phải
    const a1 = Math.PI * 1.5 + Math.sin(t * .42) * .95
    const px = 250 + Math.cos(a1) * 98, py = 1084 + Math.sin(a1) * 98
    glow(g, px, py, 18, [255, 157, 74], .7)
    g.fillStyle = '#ff9d4a'; g.beginPath(); g.arc(px, py, 4.4, 0, TAU); g.fill()
    g.strokeStyle = '#fff1df'; g.lineWidth = 1.2; g.stroke()
    const a2 = Math.PI * 1.5 + Math.cos(t * .55) * 1.2
    const mx = 1410 + Math.cos(a2) * 44, my = 1058 + Math.sin(a2) * 44
    glow(g, mx, my, 14, [255, 241, 223], .65)
    g.fillStyle = '#fff1df'; g.beginPath(); g.arc(mx, my, 3.6, 0, TAU); g.fill()
    // Hạt bụi bồi tụ lướt dọc đường cong hấp dẫn
    for (let i = 0; i < 20; i++) {
      const q = (t * (.08 + hash(i, 1) * .09) + hash(i, 2)) % 1
      const x = q * W
      if (out(x) < 12 || x > kx - 60) continue
      const y = 1044 + Math.sin(x * .009 + i) * 14
      g.fillStyle = css(i % 2 ? '#ff9d4a' : '#ffd9a0', .65)
      g.beginPath(); g.ellipse(x, y, 5, 1.1, -.15, 0, TAU); g.fill()
    }
  },
  calm('#050505', .6),
  seats('ring', '#ff9d4a', '#ffd9a0'),
  clock({ f: 'Cormorant', w: 600, s: 29, c: '#fff1df' })
)

/* 15. Hai nửa bóng tối: nửa trái đen tuyền có vòng thiên cầu xanh băng, nửa phải tím vũ trụ có biểu đồ hố trăng. */
D['mm-hai-nua-bong-toi'] = () => all(
  still(g => {
    // Chia đôi nền đúng ranh giới sáng tối ở giữa màn hình
    g.fillStyle = grad(g, 0, 1020, 0, 1046, [0, css('#050a1e', 0)], [1, css('#050a1e', .92)])
    g.fillRect(0, 1020, mid, 60)
    g.fillStyle = grad(g, 0, 1020, 0, 1046, [0, css('#190d34', 0)], [1, css('#190d34', .92)])
    g.fillRect(mid, 1020, W - mid, 60)
    // Khe tinh vân lam băng dọc ở ranh giới giữa hai nửa
    glow(g, mid, 1046, 150, [111, 200, 255], .22)
    // Nửa trái: vòng cung thiên cầu (armillary) chia vạch giờ giống đồng hồ sao bên trái hình
    const ax = 240, ay = 1064
    g.strokeStyle = css('#6fc8ff', .55); g.lineWidth = 1.1
    for (const r of [64, 52, 34]) {
      g.beginPath(); g.arc(ax, ay, r, Math.PI * 1.05, Math.PI * 1.95); g.stroke()
    }
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI + i * Math.PI / 18
      g.beginPath(); g.moveTo(ax + Math.cos(a) * 52, ay + Math.sin(a) * 52); g.lineTo(ax + Math.cos(a) * (i % 3 ? 58 : 64), ay + Math.sin(a) * (i % 3 ? 58 : 64)); g.stroke()
    }
    // Nửa phải: đĩa hố trăng nét trắng tối giản giống biểu tượng Ngày 16
    const lx = 1438, ly = 1054
    g.strokeStyle = css('#eef2ff', .75); g.lineWidth = 1.4
    g.beginPath(); g.arc(lx, ly, 24, 0, TAU); g.stroke()
    g.strokeStyle = css('#c69bff', .6); g.lineWidth = 1
    g.beginPath(); g.arc(lx, ly, 29, Math.PI * .9, Math.PI * 2.1); g.stroke()
    for (const [dx, dy, r] of [[-7, -5, 4.5], [6, 4, 6], [-4, 8, 3], [8, -8, 2.6]]) {
      g.strokeStyle = css('#eef2ff', .7); g.beginPath(); g.arc(lx + dx, ly + dy, r, 0, TAU); g.stroke()
    }
  }),
  (g, t) => {
    const a = Math.PI * 1.5 + Math.sin(t * .3) * 1.1
    g.strokeStyle = css('#eef2ff', .85); g.lineWidth = 1.3
    g.beginPath(); g.moveTo(240, 1064); g.lineTo(240 + Math.cos(a) * 60, 1064 + Math.sin(a) * 60); g.stroke()
    glow(g, 240 + Math.cos(a) * 60, 1064 + Math.sin(a) * 60, 12, [111, 200, 255], .7)
  },
  motes({ c: ['#6fc8ff', '#c69bff'], n: 24, v: -6, y0: 940, r: 1.4, halo: 4, seed: 155 }),
  calm('#090d22', .52),
  seats('reticle', '#6fc8ff'),
  clock({ f: 'Red Rose', w: 500, s: 25, c: '#eef2ff' })
)

/* 16. Cổng ánh sáng: vành chia độ đồng hồ lặn bằng thép xước, xoáy cổng sáng xanh bên trái và đường đo độ sâu bên phải. */
D['mm-cong-anh-sang'] = () => all(
  fade('#060913', .9, 1012, 1040),
  still(g => {
    // Vầng sáng cổng không gian xanh dương - tím tỏa từ cánh trái cùng vòng cung năng lượng
    glow(g, 330, 1044, 240, [127, 224, 255], .26)
    glow(g, 420, 1048, 180, [143, 176, 255], .22)
    g.strokeStyle = css('#7fe0ff', .42); g.lineWidth = 1.4
    g.beginPath(); g.arc(330, 1110, 116, Math.PI * 1.18, Math.PI * 1.82); g.stroke()
    g.strokeStyle = css('#8fb0ff', .28); g.lineWidth = 1
    g.beginPath(); g.arc(330, 1110, 134, Math.PI * 1.22, Math.PI * 1.78); g.stroke()
    // Thanh vành xoay đồng hồ lặn (knurled bezel track) dọc mép trên taskbar
    g.fillStyle = grad(g, 0, 1036, 0, 1046, [0, '#3a4a63'], [.5, '#192234'], [1, '#0b101c'])
    g.fillRect(0, 1036, W, 10)
    // Răng khía và vạch chia 60 giây trên vành đồng hồ
    for (let x = 8; x < W - 8; x += 12) {
      const maj = x % 60 === 8
      g.fillStyle = maj ? '#ecf1ff' : css('#8fb0ff', .55)
      g.fillRect(x, 1037.5, maj ? 2 : 1, maj ? 7 : 4.5)
    }
    // Mũi tam giác dạ quang xanh ở mốc giữa trái
    path(g, [[330, 1046], [324, 1036], [336, 1036]], 1)
    g.fillStyle = '#7fe0ff'; g.fill()
    // Đường đáy độ sâu chấm đứt giống thanh nhạc bên phải hình
    g.strokeStyle = css('#8fb0ff', .5); g.lineWidth = 1.2
    g.setLineDash([3, 3])
    g.beginPath(); g.moveTo(1235, 1052)
    g.bezierCurveTo(1310, 1076, 1380, 1046, 1450, 1070)
    g.bezierCurveTo(1490, 1078, 1525, 1052, 1575, 1054)
    g.stroke(); g.setLineDash([])
  }),
  (g, t) => {
    // Điểm đo sáng chạy dọc đường cong độ sâu bên phải
    const u = (t * .18) % 1, x = lerp(1240, 1570, u)
    const y = 1061 + Math.sin(u * TAU * 1.5) * 9
    glow(g, x, y, 14, [127, 224, 255], .85)
    g.fillStyle = '#ecf1ff'; g.beginPath(); g.arc(x, y, 2.8, 0, TAU); g.fill()
  },
  motes({ c: ['#7fe0ff', '#8fb0ff'], n: 26, v: -8, y0: 940, r: 1.4, halo: 4.5, seed: 164 }),
  calm('#060913', .56),
  seats('gear', '#7fe0ff', '#17233a'),
  clock({ f: 'Jura', w: 600, s: 20, c: '#ecf1ff', c2: '#0d1528', mode: 'hands' })
)

/* 17. Ngân hà đóng chai: đáy chai thủy tinh nét truyện tranh đựng nước ngân hà tím dập dềnh, phi hành gia tý hon và sao Thổ. */
D['mm-ngan-ha-dong-chai'] = () => all(
  (g, t) => {
    // Chất lỏng ngân hà tím dập dềnh có viền mực đen đậm kiểu truyện tranh
    const waveY = x => 1035 + Math.sin(x * .011 + t * 1.5) * 3.8 * lift(x, .25) + Math.sin(x * .024 - t * 1.1) * 1.8
    g.beginPath(); g.moveTo(0, 1084)
    for (let x = 0; x <= W; x += 12) g.lineTo(x, waveY(x))
    g.lineTo(W, 1084); g.closePath()
    g.fillStyle = grad(g, 0, 1030, 0, 1080, [0, '#462c82'], [.35, '#2a1a52'], [1, '#180d36'])
    g.fill()
    // Mặt thoáng lấp lánh màu hồng tím + nét mực đen
    g.beginPath()
    for (let x = 0; x <= W; x += 12) x ? g.lineTo(x, waveY(x)) : g.moveTo(x, waveY(x))
    g.strokeStyle = '#ff9ccb'; g.lineWidth = 3.2; g.stroke()
    g.strokeStyle = '#120826'; g.lineWidth = 2; g.stroke()
    // Phi hành gia tý hon nổi bồng bềnh bên trái trong nước ngân hà
    const ax = 248, ay = 1044 + Math.sin(t * 1.6) * 4.5
    g.save(); g.translate(ax, ay); g.rotate(-.22 + Math.sin(t * 1.1) * .12)
    g.fillStyle = '#fff4fb'; g.strokeStyle = '#120826'; g.lineWidth = 1.6
    // Ba lô và thân áo phi hành gia
    g.beginPath(); g.roundRect(-11, -7, 7, 13, 2); g.fill(); g.stroke()
    g.beginPath(); g.roundRect(-5, -8, 12, 16, 4); g.fill(); g.stroke()
    // Mũ bảo hộ kính vàng
    g.beginPath(); g.arc(1, -14, 7.5, 0, TAU); g.fill(); g.stroke()
    g.fillStyle = '#ffd45e'; g.beginPath(); g.ellipse(3, -14, 4.8, 3.6, 0, 0, TAU); g.fill(); g.stroke()
    // Tay vẫy và hai chân
    g.strokeStyle = '#fff4fb'; g.lineWidth = 3.4; g.lineCap = 'round'
    g.beginPath(); g.moveTo(6, -4); g.lineTo(14, -9 + Math.sin(t * 3) * 2); g.moveTo(-2, 8); g.lineTo(-6, 15); g.moveTo(4, 8); g.lineTo(9, 14); g.stroke()
    g.restore()
    // Hành tinh sao Thổ hồng vàng nổi nhẹ bên phải
    const sx = 1435, sy = 1042 + Math.cos(t * 1.3) * 3.5
    g.save(); g.translate(sx, sy); g.rotate(-.25)
    g.strokeStyle = '#ffd45e'; g.lineWidth = 2.6
    g.beginPath(); g.ellipse(0, 0, 22, 6, 0, 0, TAU); g.stroke()
    g.fillStyle = '#ff9ccb'; g.strokeStyle = '#120826'; g.lineWidth = 1.6
    g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill(); g.stroke()
    g.strokeStyle = '#ffd45e'; g.lineWidth = 2.4
    g.beginPath(); g.ellipse(0, 0, 22, 6, 0, 0, Math.PI); g.stroke()
    g.restore()
  },
  still(g => {
    // Vệt bóng phản chiếu thành chai thủy tinh hai đầu và ngôi sao 4 cánh nét truyện tranh
    g.strokeStyle = css('#fff4fb', .42); g.lineWidth = 3; g.lineCap = 'round'
    g.beginPath(); g.moveTo(22, 1044); g.lineTo(22, 1072); g.moveTo(32, 1048); g.lineTo(32, 1064); g.stroke()
    g.beginPath(); g.moveTo(1898, 1044); g.lineTo(1898, 1072); g.stroke()
    for (const [x, y, r] of [[126, 1014, 7], [462, 1020, 6], [625, 1016, 8], [1310, 1018, 7], [1540, 1014, 6]]) {
      star(g, x, y, r, '#ffd45e', .95)
    }
  }),
  bubbles({ c: '#ff9ccb', n: 20, v: 18, y0: 960, r: 4.2, seed: 174 }),
  calm('#1d103d', .52),
  seats('tape', '#ffd45e', '#ff9ccb'),
  clock({ f: 'Shantell Sans', w: 600, s: 21, c: '#2a1a52', c2: '#ffd45e', mode: 'tag' })
)

/* 18. Số đứng trên núi: triền đá Dolomites tím thẫm bắt viền ráng hồng đào hoàng hôn và mốc cao độ. */
D['mm-so-dung-tren-nui'] = () => all(
  crag({ c: '#202a3d', hi: '#5a4d54', h: 48, seed: 181, y: 1068, lo: .22, w: 30 }),
  hills({ cols: ['#2c394d', '#1b2433'], h: 32, y: 1060, seed: 182, rim: '#f0c79f' }),
  still(g => {
    // Mốc trắc địa và đường đồng cao mảnh màu đồng đỏ trên sườn núi tối
    g.strokeStyle = css('#f0c79f', .38); g.lineWidth = 1
    for (const [x, y, lbl] of [[156, 1058, '3152M'], [510, 1062, '2840M'], [1372, 1060, '3024M']]) {
      path(g, [[x, y - 8], [x - 6, y + 2], [x + 6, y + 2]], 1)
      g.fillStyle = '#f0c79f'; g.fill()
      text(g, lbl, x + 12, y - 2, "600 11px 'Hanken Grotesk',sans-serif", css('#f0c79f', .7))
    }
  }),
  smoke({ c: '#e0ad89', a: .12, y: 1062, n: 12, r: 180, flat: .22, v: 6, seed: 184 }),
  motes({ c: '#f0c79f', n: 14, v: -4, y0: 960, r: 1.2, halo: 3.5, seed: 185 }),
  calm('#151c29', .58),
  seats('notch', '#f0c79f'),
  clock({ f: 'Imbue', w: 700, s: 32, c: '#f5dec6' })
)

/* 19. Ga núi: đường ray rải đá qua rừng thông, đoàn tàu hỏa sọc đỏ vàng rọi đèn pha và cột tín hiệu nháy đèn. */
D['mm-ga-nui'] = () => all(
  trees({ draw: pine, c: ['#1a291a', '#111d13'], n: 38, h: 48, y: 1062, lo: .2, seed: 191 }),
  tracks({ c: '#9aa0a8', tie: '#3a2b1e', y: 1067, bed: '#17150f' }),
  ride({ v: 44, at: 320, draw: (g, x, t) => {
    const y = 1064
    // Ba toa hàng nối đuôi
    for (let i = 3; i >= 1; i--) {
      const cx = x - i * 68
      g.fillStyle = i % 2 ? '#5d1a19' : '#3d2a20'
      g.beginPath(); g.roundRect(cx - 30, y - 20, 60, 17, 2); g.fill()
      g.fillStyle = '#f0b030'; g.fillRect(cx - 28, y - 10, 56, 2.4)
      g.fillStyle = '#141210'
      for (const wx of [-20, -12, 12, 20]) { g.beginPath(); g.arc(cx + wx, y - 2, 3.2, 0, TAU); g.fill() }
    }
    // Đầu máy diesel sọc đỏ vàng giống tàu hỏa núi 7018
    g.fillStyle = '#6e1918'
    g.beginPath(); g.roundRect(x - 32, y - 22, 66, 19, 2.5); g.fill()
    g.fillStyle = '#8a8e94'; g.fillRect(x + 12, y - 24, 20, 21)
    g.fillStyle = '#f0b030'
    for (let k = 0; k < 3; k++) g.fillRect(x - 28, y - 13 + k * 3.4, 60, 1.8)
    g.fillStyle = '#fff0b8'; g.fillRect(x + 19, y - 21, 9, 6)
    g.fillStyle = '#141210'
    for (const wx of [-22, -12, 10, 20]) { g.beginPath(); g.arc(x + wx, y - 2, 3.6, 0, TAU); g.fill() }
    // Luồng đèn pha vàng ấm rọi dọc đường ray
    g.save(); g.globalCompositeOperation = 'lighter'
    g.fillStyle = grad(g, x + 34, 0, x + 190, 0, [0, css('#f0b030', .55)], [1, css('#f0b030', 0)])
    path(g, [[x + 34, y - 15], [x + 190, y - 28], [x + 190, y + 6], [x + 34, y - 7]], 1); g.fill()
    glow(g, x + 34, y - 12, 18, [240, 176, 48], .85)
    g.restore()
    void t
  } }),
  still(g => {
    // Cột tín hiệu ga núi bên trái
    g.fillStyle = '#2c2924'; g.fillRect(184, 996, 4, 68)
    g.fillStyle = '#1b1915'; g.beginPath(); g.roundRect(179, 998, 14, 24, 3); g.fill()
    g.strokeStyle = '#6e685c'; g.lineWidth = 1; g.stroke()
  }),
  (g, t) => {
    const on = Math.floor(t * 1.1) % 2 === 0
    g.fillStyle = on ? '#f0b030' : '#3a2c12'
    g.beginPath(); g.arc(186, 1005, 3.6, 0, TAU); g.fill()
    g.fillStyle = on ? '#3a1612' : '#d8553a'
    g.beginPath(); g.arc(186, 1015, 3.6, 0, TAU); g.fill()
    glow(g, 186, on ? 1005 : 1015, 16, on ? [240, 176, 48] : [216, 85, 58], .6)
  },
  calm('#14120d', .58),
  seats('ticket', '#f0b030', '#2b251a', '#17150f'),
  clock({ f: 'Big Shoulders', w: 700, s: 25, c: '#f7eedb', c2: '#1a1710', mode: 'plate' })
)

/* 20. Tờ lịch bình minh: sống núi chàm sương sớm, đường đồng mức địa hình và thẻ lịch tháng Mười Hai có dấu ngày 24 đỏ. */
D['mm-to-lich-binh-minh'] = () => all(
  hills({ cols: ['#2d445c', '#1e3044', '#13202e'], h: 36, y: 1058, seed: 201, rim: '#d9dfe2' }),
  contour({ c: '#9fc0d4', y: 1036, n: 7, a: .32, amp: 24, f: .0045, speed: .07, gap: 6.5 }),
  still(g => {
    // Ánh hồng bình minh mảnh khảnh chạm đỉnh núi bên phải
    glow(g, 1455, 1032, 160, [217, 223, 226], .18)
    glow(g, 1490, 1034, 95, [224, 152, 120], .18)
    // Thẻ lịch tối giản bên trái với dãy chấm ngày tháng và ô ngày 24 đỏ gạch
    g.fillStyle = css('#162230', .85)
    g.beginPath(); g.roundRect(54, 1044, 196, 30, 3); g.fill()
    g.strokeStyle = css('#d9dfe2', .36); g.lineWidth = 1; g.stroke()
    g.fillStyle = '#b3401f'; g.fillRect(54, 1044, 4, 30)
    text(g, 'THÁNG 12', 68, 1059, "600 11px 'Hanken Grotesk',sans-serif", '#d9dfe2')
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i === 3 ? '#b3401f' : css('#d9dfe2', i === 6 ? .8 : .32)
      g.beginPath(); g.arc(146 + i * 14, 1059, i === 3 ? 4.2 : 2.1, 0, TAU); g.fill()
    }
    text(g, '24', 146 + 42, 1059.5, "700 7px 'Hanken Grotesk',sans-serif", '#ffffff', 'center')
  }),
  smoke({ c: '#d9dfe2', a: .1, y: 1046, n: 10, r: 190, flat: .18, v: 5, seed: 205 }),
  calm('#13202e', .56),
  seats('flag', '#b3401f', '#d9dfe2'),
  clock({ f: 'Podkova', w: 600, s: 25, c: '#e8eff2' })
)

/* 21. Thung lũng mật ong: cầu đá vòm cổ điển và đền mái vòm bên phải, đĩa than quay ấm áp bên trái cùng nắng mật. */
D['mm-thung-lung-mat-ong'] = () => all(
  rays({ c: '#ffab4a', n: 24, x: 1350, y: 1120, a: .14, r0: 260, seed: 211, w: .018, speed: .18 }),
  hills({ cols: ['#422210', '#2b1509', '#1b0c05'], h: 36, y: 1058, seed: 212, rim: '#ffab4a' }),
  still(g => {
    // Cầu máng đá vòm cổ điển và bóng đền mái vòm trên vách phải (lấy trực tiếp từ tranh)
    g.fillStyle = '#241208'
    g.fillRect(1218, 1034, 362, 46)
    g.fillStyle = '#3d200e'; g.fillRect(1218, 1031, 362, 4)
    g.fillStyle = css('#ffab4a', .55); g.fillRect(1218, 1031, 362, 1.4)
    // Các vòm cầu xuyên sáng ánh mật và mạch đá trụ cầu cổ điển
    for (let x = 1236; x <= 1536; x += 48) {
      g.beginPath(); g.moveTo(x, 1080); g.lineTo(x, 1050); g.arc(x + 15, 1050, 15, Math.PI, 0); g.lineTo(x + 30, 1080); g.closePath()
      g.fillStyle = grad(g, 0, 1036, 0, 1080, [0, css('#ffab4a', .44)], [1, css('#1b0c05', .92)])
      g.fill()
      g.strokeStyle = css('#e8704a', .48); g.lineWidth = 1; g.stroke()
      g.fillStyle = css('#ffab4a', .22)
      for (let my = 1044; my < 1076; my += 9) g.fillRect(x - 14, my, 10, .8)
    }
    // Mái vòm đền cổ nhô cao bên phải cầu
    const dx = 1494, dy = 1031
    g.fillStyle = '#241208'
    g.fillRect(dx - 24, dy - 16, 48, 17)
    g.beginPath(); g.arc(dx, dy - 16, 22, Math.PI, 0); g.fill()
    g.fillRect(dx - 2, dy - 44, 4, 8)
    g.strokeStyle = css('#ffab4a', .6); g.lineWidth = 1.2
    g.beginPath(); g.arc(dx, dy - 16, 22, Math.PI * 1.1, Math.PI * 1.65); g.stroke()
    // Khóm tán lá rừng sơn dầu bắt nắng mật ong mềm mại bên trái
    const R = rng(213)
    for (let i = 0; i < 34; i++) {
      const lx = 8 + i * 11 + (R() - .5) * 14, ly = 1034 + Math.sin(i * .35) * 10 + R() * 14, rad = 9 + R() * 12
      g.fillStyle = i % 3 === 0 ? css('#593212', .85) : i % 3 === 1 ? css('#2e1709', .92) : css('#7a481a', .62)
      g.beginPath(); g.arc(lx, ly, rad, 0, TAU); g.fill()
      if (R() < .45) {
        g.fillStyle = css('#ffab4a', .32)
        g.beginPath(); g.arc(lx + rad * .28, ly - rad * .28, rad * .42, 0, TAU); g.fill()
      }
    }
  }),
  (g, t) => {
    // Nửa đĩa than màu kem quay chậm bên trái (gợi widget đĩa than Ngày 16)
    const vx = 478, vy = 1068
    g.save(); g.translate(vx, vy); g.rotate(t * .7)
    g.fillStyle = '#f2e0be'; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill()
    g.strokeStyle = css('#8a5a2c', .35); g.lineWidth = .8
    for (const r of [22, 18, 14]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke() }
    g.fillStyle = '#ffab4a'; g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.fill()
    g.fillStyle = '#2a1509'; g.beginPath(); g.arc(0, 0, 2.2, 0, TAU); g.fill()
    g.strokeStyle = css('#ffeccb', .7); g.lineWidth = 1.2
    g.beginPath(); g.moveTo(10, 0); g.lineTo(24, 0); g.stroke()
    g.restore()
  },
  motes({ c: ['#ffab4a', '#ffeccb', '#e8704a'], n: 26, v: -8, y0: 930, r: 1.5, halo: 4.5, seed: 215 }),
  calm('#241107', .58),
  seats('arch', '#ffab4a', '#2a1509', '#ffeccb'),
  clock({ f: 'Fraunces', w: 600, s: 26, c: '#ffeccb' })
)

/* 22. Sứa đèn lồng: đáy biển đá đen lởm chởm, những con sứa hồng phát sáng co bóp cùng cờ lặn đỏ trắng. */
D['mm-sua-den-long'] = () => all(
  crag({ c: '#071422', hi: '#2a4a66', h: 42, seed: 221, y: 1070, lo: .24, w: 28 }),
  still(g => {
    // Cờ báo hiệu thợ lặn (đỏ sọc chéo trắng) góc trái giống "Độ sâu mười mét"
    g.fillStyle = '#d4e8f0'; g.fillRect(68, 1006, 2.2, 54)
    g.fillStyle = '#c8343a'; g.fillRect(70, 1008, 28, 18)
    path(g, [[70, 1008], [76, 1008], [98, 1022], [98, 1026], [92, 1026], [70, 1012]], 1)
    g.fillStyle = '#ffffff'; g.fill()
  }),
  (g, t) => {
    // Sứa đèn lồng bán trong suốt co bóp nhẹ và thả xúc tu hai bên
    const jelly = (x, baseY, r, ph, tint) => {
      const p = Math.sin(t * 1.45 + ph), y = baseY - p * 5, rx = r * (1 + p * .08), ry = r * (.76 - p * .08)
      glow(g, x, y, r * 2.2, v(tint), .28)
      // Xúc tu uốn lượn mềm
      g.strokeStyle = css(tint, .5); g.lineWidth = 1.1
      for (let i = -2; i <= 2; i++) {
        g.beginPath(); g.moveTo(x + i * r * .28, y + 2)
        for (let k = 1; k <= 5; k++) {
          g.lineTo(x + i * r * .32 + Math.sin(t * 2.2 + ph + k * .9 + i) * 4, y + 2 + k * r * .55)
        }
        g.stroke()
      }
      // Dù sứa mờ sáng và ba vòng phát quang đặc trưng trong ảnh
      g.fillStyle = grad(g, x, y - ry, x, y + 3, [0, css('#e8fbff', .72)], [.65, css(tint, .36)], [1, css(tint, .08)])
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI, TAU); g.closePath(); g.fill()
      g.strokeStyle = css('#e8fbff', .75); g.lineWidth = 1.1; g.stroke()
      g.strokeStyle = css('#e8fbff', .65); g.lineWidth = 1.2
      for (const o of [-r * .36, 0, r * .36]) {
        g.beginPath(); g.arc(x + o, y - ry * .32, r * .16, 0, TAU); g.stroke()
      }
    }
    jelly(285, 1016, 20, 0, '#ffa3b8')
    jelly(530, 1026, 14, 1.9, '#6fe0f0')
    jelly(1388, 1014, 22, 3.1, '#ffa3b8')
    jelly(1524, 1028, 13, 4.7, '#6fe0f0')
  },
  bubbles({ c: '#e8fbff', n: 24, v: 20, y0: 930, r: 4.5, seed: 224 }),
  calm('#061a2b', .58),
  seats('bubble', '#ffa3b8', '#6fe0f0'),
  clock({ f: 'Onest', w: 600, s: 25, c: '#e8fbff' })
)

/* 23. Suối ngọc: dòng suối rừng xanh ngọc bích chảy qua tảng đá rêu, rễ cây cổ thụ hai bờ và đom đóm vàng. */
D['mm-suoi-ngoc'] = img => all(
  pond(img, { c: '#04211c', a: .54, amp: 6, y0: 1024, glint: '#54e0b8', ga: .5, n: 80, v: .95 }),
  still(g => {
    // Tảng đá suối gồ ghề tự nhiên phủ đám rêu lốm đốm và rễ cây cổ thụ uốn lượn
    const rock = (x, y, rx, ry, sd) => {
      const R = rng(sd), pts = []
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU, k = .82 + R() * .34
        pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k * (a > Math.PI ? 1.12 : .85)])
      }
      smooth(g, pts, 1)
      g.fillStyle = grad(g, x, y - ry, x, y + ry, [0, '#1e4232'], [.48, '#0e241d'], [1, '#04120f'])
      g.fill()
      g.save(); g.clip()
      // Khe đá tối và các đám rêu non đốm nắng vàng xanh
      for (let i = 0; i < 24; i++) {
        const mx = x + (R() - .5) * rx * 1.4, my = y - ry * .25 - R() * ry * .75
        g.fillStyle = R() > .3 ? css('#4e9e56', .25 + R() * .35) : css('#d4d868', .25 + R() * .28)
        g.beginPath(); g.arc(mx, my, 2.5 + R() * 6, 0, TAU); g.fill()
      }
      g.restore()
    }
    rock(96, 1060, 66, 26, 231)
    rock(234, 1068, 48, 19, 232)
    rock(586, 1070, 40, 16, 233)
    rock(1335, 1068, 46, 18, 234)
    rock(1528, 1058, 68, 26, 236)
    // Rễ cây cổ thụ gồ ghề bám mép bờ trái
    g.strokeStyle = '#0c1c14'; g.lineWidth = 7; g.lineCap = 'round'
    g.beginPath(); g.moveTo(-4, 1002); g.bezierCurveTo(28, 1022, 46, 1048, 94, 1060); g.stroke()
    g.lineWidth = 4
    g.beginPath(); g.moveTo(14, 1014); g.bezierCurveTo(54, 1036, 92, 1044, 142, 1068); g.stroke()
  }),
  (g, t) => {
    // Vệt bọt nước xanh trắng lượn quanh tảng đá suối
    g.strokeStyle = css('#e9fff3', .48); g.lineWidth = 1.4; g.lineCap = 'round'
    for (const [x, rx, p] of [[234, 54, 0], [586, 46, 1.8], [1335, 52, 3.1]]) {
      const s = Math.sin(t * 2.1 + p) * 6
      g.beginPath(); g.moveTo(x - rx, 1064); g.quadraticCurveTo(x + s, 1076, x + rx + 18, 1064); g.stroke()
    }
  },
  motes({ c: ['#ffce7a', '#54e0b8'], n: 28, v: -6, y0: 930, r: 1.5, halo: 5, seed: 235 }),
  calm('#041c17', .52),
  seats('stone', '#54e0b8', '#153a32'),
  clock({ f: 'Yeseva One', w: 400, s: 26, c: '#e9fff3' })
)

/* 24. Núi soi bóng: bãi triều phẳng như gương phản chiếu đỉnh tuyết hồng cam, viền bọt sóng bắc cực và đồng hồ thủy triều. */
D['mm-nui-soi-bong'] = img => all(
  pond(img, { c: '#0b131c', a: .54, amp: 3.2, y0: 1024, glint: '#ff9a5c', ga: .48, n: 68, v: .5 }),
  smoke({ c: '#9fc4ff', a: .09, y: 1032, n: 10, r: 200, flat: .14, v: 5, seed: 241 }),
  still(g => {
    // Phủ dải cát ướt bãi triều tối êm góc trái để che bóng lộn ngược của cụm phím cam trên nền
    g.fillStyle = grad(g, 0, 1024, 520, 1024, [0, css('#0b131c', .92)], [.72, css('#0b131c', .88)], [1, css('#0b131c', 0)])
    g.fillRect(0, 1026, 520, 54)
    // Vòng đồng hồ chân trời thủy triều tối giản bên trái (gợi Tokyo/Paris/New York góc phải trên)
    const cx = 136, cy = 1058, r = 17
    g.strokeStyle = css('#eff4fa', .65); g.lineWidth = 1.1
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke()
    g.fillStyle = css('#9fc4ff', .24)
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI); g.fill()
    g.strokeStyle = css('#eff4fa', .5); g.lineWidth = .8
    for (let y = cy + 3; y < cy + r; y += 3.5) {
      const dx = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)))
      g.beginPath(); g.moveTo(cx - dx, y); g.lineTo(cx + dx, y); g.stroke()
    }
    g.fillStyle = '#ff9a5c'; g.beginPath(); g.arc(cx + r * .6, cy - r * .78, 3.2, 0, TAU); g.fill()
  }),
  (g, t) => {
    // Đường bọt sóng triều cực mảnh rút ra rút vào dọc hai mép bãi biển
    const dy = Math.sin(t * .65) * 4
    g.strokeStyle = css('#eff4fa', .42); g.lineWidth = 1.2
    for (const [a, b] of [[190, 680], [1230, 1580]]) {
      g.beginPath()
      for (let x = a; x <= b; x += 12) {
        const y = 1044 + dy + Math.sin(x * .02 + t * .8) * 2
        x === a ? g.moveTo(x, y) : g.lineTo(x, y)
      }
      g.stroke()
    }
  },
  calm('#0a121b', .48),
  seats('wave', '#ff9a5c'),
  clock({ f: 'Cormorant', w: 600, s: 27, c: '#eff4fa', mode: 'ghost', y: 1057 })
)

/* 25. Đừng nhìn xuống: vách đá vực xanh nét truyện tranh chấm tram cam, dây leo núi đỏ và đèn lồng leo núi đung đưa. */
D['mm-dung-nhin-xuong'] = () => all(
  crag({ c: '#112a52', hi: '#ff7a4a', h: 46, seed: 251, y: 1068, lo: .22, w: 30 }),
  halftone({ c: '#ff7a4a', y: 1042, d: 8, pow: 1.3, a: .3 }),
  still(g => {
    // Mỏm vách đá sa thạch cam có đường nứt mực truyện tranh nhô ra bên phải (đồng điệu nét vẽ vách đá trên hình)
    path(g, [[1424, 1080], [1442, 1050], [1462, 1038], [1484, 1026], [1518, 1022], [1546, 1014], [1578, 1026], [1606, 1038], [1618, 1080]], 1)
    g.fillStyle = grad(g, 1424, 1014, 1605, 1080, [0, '#ff7a4a'], [.45, '#bd4826'], [.78, '#302c48'], [1, '#122648'])
    g.fill()
    g.strokeStyle = '#07142b'; g.lineWidth = 2.4; g.stroke()
    // Đường nứt đá và nét chải mực kiểu truyện tranh trên mỏm đá
    g.strokeStyle = css('#07142b', .8); g.lineWidth = 1.3
    g.beginPath()
    g.moveTo(1546, 1014); g.lineTo(1532, 1044); g.lineTo(1542, 1076)
    g.moveTo(1484, 1026); g.lineTo(1494, 1054); g.lineTo(1482, 1076)
    g.moveTo(1532, 1044); g.lineTo(1574, 1056)
    g.stroke()
    // Móc đinh leo núi (piton) và khóa carabiner
    for (const [px, py] of [[118, 1040], [580, 1040], [1478, 1032]]) {
      g.fillStyle = '#c8d4e0'; g.strokeStyle = '#07142b'; g.lineWidth = 1.6
      g.beginPath(); g.roundRect(px - 4, py - 4, 8, 11, 3); g.fill(); g.stroke()
    }
  }),
  (g, t) => {
    // Dây leo núi màu đỏ cam võng qua vực và chiếc đèn lồng đồng đung đưa theo gió
    const sw = Math.sin(t * 1.6) * 5
    g.strokeStyle = '#07142b'; g.lineWidth = 4.6; g.lineCap = 'round'
    g.beginPath(); g.moveTo(118, 1044); g.quadraticCurveTo(350 + sw, 1072, 580, 1044); g.stroke()
    g.strokeStyle = '#ff4d2e'; g.lineWidth = 2.4; g.stroke()
    // Đèn lồng leo núi treo ở điểm võng bên trái
    const lx = 348 + sw * .8, ly = 1058
    g.save(); g.translate(lx, ly); g.rotate(sw * .025)
    glow(g, 0, 8, 28, [255, 193, 77], .65)
    g.fillStyle = '#24344d'; g.fillRect(-5, -2, 10, 3)
    g.fillStyle = '#ffc14d'; g.strokeStyle = '#07142b'; g.lineWidth = 1.4
    g.beginPath(); g.roundRect(-4.5, 1, 9, 12, 2); g.fill(); g.stroke()
    g.fillStyle = '#fff6dc'; g.fillRect(-2, 3, 4, 8)
    g.restore()
    // Vòng dây leo núi thả lỏng bên vách phải
    g.strokeStyle = '#07142b'; g.lineWidth = 4
    g.beginPath(); g.moveTo(1478, 1036); g.quadraticCurveTo(1446 + sw * .6, 1068, 1492, 1074); g.stroke()
    g.strokeStyle = '#ff4d2e'; g.lineWidth = 2.2; g.stroke()
  },
  speed({ c: '#fff1df', n: 18, y0: 950, y1: 1034, v: 540, a: .22, len: 160, th: 1.1, seed: 256 }),
  calm('#0c2347', .58),
  seats('tag', '#ff7a4a', '#153160', '#ffc14d'),
  clock({ f: 'Bungee', w: 400, s: 20, c: '#fff1df', c2: '#0c2347', mode: 'outline' })
)

/* 26. Vạch xuất phát: sợi carbon F1, gờ bó vỉa đỏ trắng, dàn 5 đèn đề-pa và thanh báo vòng tua chỗ ngồi riêng. */
D['mm-vach-xuat-phat'] = () => all(
  pattern({ kind: 'weave', c: '#111114', line: '#2a2a30', y: 1038, s: 10, a: .55 }),
  still(g => {
    // Gờ bó vỉa đường đua F1 sơn đỏ trắng chéo hai vai đường
    for (const [x0, x1] of [[0, 210], [1395, 1590]]) {
      for (let x = x0, i = 0; x < x1; x += 26, i++) {
        path(g, [[x, 1038], [x + 26, 1038], [x + 18, 1047], [x - 8, 1047]], 1)
        g.fillStyle = i % 2 ? '#f5f5f5' : '#ff2d2d'
        g.fill()
      }
    }
    // Hộp dàn 5 đèn xuất phát F1 bên trái
    g.fillStyle = '#0b0b0d'; g.beginPath(); g.roundRect(262, 1044, 154, 28, 4); g.fill()
    g.strokeStyle = '#38383e'; g.lineWidth = 1.2; g.stroke()
    // Cánh khuếch tán khí động học carbon hai bên cụm icon
    for (const x of [660, 682, 704, 1216, 1238, 1260]) {
      g.fillStyle = '#1d1d22'; g.fillRect(x, 1040, 3, 40)
      g.fillStyle = '#3a3a42'; g.fillRect(x, 1040, 1, 40)
    }
  }),
  (g, t) => {
    // Chuỗi đếm ngược 5 đèn đỏ xuất phát F1 (tắt đồng loạt báo xuất phát!)
    const stepOn = Math.floor(t * 1.4) % 7
    for (let i = 0; i < 5; i++) {
      const lx = 283 + i * 28, litOn = stepOn < 5 ? i <= stepOn : false
      g.fillStyle = '#18181b'; g.beginPath(); g.arc(lx, 1058, 9.5, 0, TAU); g.fill()
      g.fillStyle = litOn ? '#ff2d2d' : '#2c1012'
      g.beginPath(); g.arc(lx, 1058, 6.8, 0, TAU); g.fill()
      if (litOn) glow(g, lx, 1058, 18, [255, 45, 45], .65)
    }
    // Đèn mưa LED sau đuôi xe F1 chớp nhịp hai bên cạnh phải/trái
    const rainOn = Math.sin(t * 12) > 0
    for (const rx of [520, 1320]) {
      g.fillStyle = '#16161a'; g.fillRect(rx - 6, 1050, 12, 18)
      g.fillStyle = rainOn ? '#ff2d2d' : '#4a1012'
      for (let r = 0; r < 3; r++) g.fillRect(rx - 3.5, 1052 + r * 5, 7, 3)
      if (rainOn) glow(g, rx, 1059, 20, [255, 45, 45], .55)
    }
  },
  speed({ c: '#ff2d2d', n: 20, y0: 1042, y1: 1076, v: 960, a: .42, len: 250, th: 1.5, seed: 263 }),
  calm('#050506', .62),
  // Chỗ ngồi vẽ riêng kiểu ô xuất phát F1 + vạch vòng tua LED đỏ/trắng
  (g, t) => {
    for (const c of cells) {
      g.strokeStyle = css('#e0e0e0', c.on > 1 ? .85 : .25); g.lineWidth = 1.4
      g.beginPath(); g.moveTo(c.x - 19, 1046); g.lineTo(c.x - 19, 1042); g.lineTo(c.x + 19, 1042); g.lineTo(c.x + 19, 1046); g.stroke()
      if (!c.on) continue
      const b = c.on > 1, n = b ? 5 : 2
      for (let i = 0; i < n; i++) {
        g.fillStyle = i >= 3 ? '#ff2d2d' : '#f5f5f5'
        g.fillRect(c.x - (n * 6) / 2 + i * 6 + .5, 1074.5, 4.5, 3)
      }
      if (b) glow(g, c.x, 1076, 28, [255, 45, 45], .48 + .12 * Math.sin(t * 5))
    }
  },
  clock({ f: 'Tektur', w: 700, s: 23, c: '#ff2d2d', c2: '#0a0a0c', mode: 'led' })
)

/* 27. Báo cáo giấy đen: các lớp ruy-băng giấy da đen gấp nếp điêu khắc bắt viền sáng xanh bạc và nếp gấp chỗ ngồi riêng. */
D['mm-bao-cao-giay-den'] = () => all(
  still(g => {
    const R = rng(271)
    g.fillStyle = '#090d12'; g.fillRect(0, 1038, W, 42)
    // Năm lớp giấy đen uốn lượn gấp nếp 3D với viền sáng xanh băng mảnh dọc sống gấp
    const folds = [
      { y: 1034, amp: 24, ph: .4, c0: '#1c2633', c1: '#0a0f15', rim: '#8fc1e8', a: .65 },
      { y: 1044, amp: 18, ph: 2.1, c0: '#18212c', c1: '#080c11', rim: '#d8c3a0', a: .36 },
      { y: 1054, amp: 14, ph: 3.8, c0: '#141c26', c1: '#06090d', rim: '#8fc1e8', a: .52 },
      { y: 1064, amp: 10, ph: 5.2, c0: '#121821', c1: '#05070a', rim: '#e9eef4', a: .34 }
    ]
    for (const f of folds) {
      g.beginPath(); g.moveTo(0, 1084)
      for (let x = 0; x <= W; x += 12) {
        const z = lift(x, .16)
        const q = f.y - (Math.sin(x * .0052 + f.ph) * .65 + Math.cos(x * .011 - f.ph) * .35) * f.amp * z
        g.lineTo(x, q)
      }
      g.lineTo(W, 1084); g.closePath()
      g.fillStyle = grad(g, 0, f.y - f.amp, 0, 1080, [0, f.c0], [.3, f.c1], [1, '#05070a'])
      g.fill()
      g.beginPath()
      for (let x = 0; x <= W; x += 12) {
        const z = lift(x, .16)
        const q = f.y - (Math.sin(x * .0052 + f.ph) * .65 + Math.cos(x * .011 - f.ph) * .35) * f.amp * z
        x ? g.lineTo(x, q) : g.moveTo(x, q)
      }
      g.strokeStyle = css(f.rim, f.a); g.lineWidth = 1.25; g.stroke()
    }
    // Hạt vân giấy nhám tinh tế giống bề mặt da/giấy đen trong ảnh
    for (let i = 0; i < 2400; i++) {
      const x = R() * W, y = 1040 + R() * 40
      g.fillStyle = R() > .5 ? css('#8fc1e8', R() * .07) : css('#000000', R() * .24)
      g.fillRect(x, y, 1.3, 1.1)
    }
  }),
  sweep({ c: '#8fc1e8', v: 155, w: 200, y0: 1038, a: .14, pause: 1100 }),
  calm('#0b1016', .52),
  // Chỗ ngồi vẽ riêng kiểu sống gấp giấy đen bắt ánh bạc
  (g, t) => {
    for (const c of cells) {
      if (!c.on) continue
      const b = c.on > 1, w = b ? 20 : 10
      path(g, [[c.x - w, 1078], [c.x, 1072.5], [c.x + w, 1078]], 1)
      g.fillStyle = css('#18222e', b ? .9 : .6); g.fill()
      g.strokeStyle = css(b ? '#8fc1e8' : '#d8c3a0', b ? .95 : .55); g.lineWidth = b ? 1.6 : 1
      g.beginPath(); g.moveTo(c.x - w, 1078); g.lineTo(c.x, 1072.5); g.lineTo(c.x + w, 1078); g.stroke()
      if (b) glow(g, c.x, 1074, 24, [143, 193, 232], .38 + .1 * Math.sin(t * 1.5))
    }
  },
  clock({ f: 'Imbue', w: 600, s: 31, c: '#e9eef4' })
)

/* 28. Cỏ ướt: thảm cỏ đồng xanh rêu đẫm mưa gió, bông cỏ cong trĩu giọt sương và mưa rơi xiên. */
D['mm-co-uot'] = () => all(
  smoke({ c: '#c8d4c5', a: .1, y: 1030, n: 10, r: 190, flat: .2, v: 9, seed: 281 }),
  grass({ cols: ['#4b5e46', '#2e3c2c', '#171f19'], h: 44, n: 350, wind: .9, lo: .26, seed: 282 }),
  (g, t) => {
    // Bông cỏ dại cao cong mềm hai bên đọng những giọt nước mưa long lanh
    const stalks = [[112, 66, .35], [268, 74, .42], [442, 58, .3], [615, 64, .38], [1284, 62, .34], [1448, 72, .4], [1560, 56, .28]]
    for (const [i, [x, h, bend]] of stalks.entries()) {
      const sw = Math.sin(t * 1.8 + i * 1.4) * 7, tx = x + h * bend + sw, ty = 1078 - h
      g.strokeStyle = '#627858'; g.lineWidth = 1.5
      g.beginPath(); g.moveTo(x, 1080); g.quadraticCurveTo(x + sw * .3, 1078 - h * .65, tx, ty); g.stroke()
      // Bông hạt cỏ màu rơm nhạt
      g.fillStyle = '#d9c69a'
      for (let k = 0; k < 5; k++) {
        const u = k / 5
        g.beginPath(); g.ellipse(lerp(tx - 10, tx + 2, u), lerp(ty + 6, ty - 2, u), 3.4, 1.5, -.35, 0, TAU); g.fill()
      }
      // Giọt mưa treo ở đầu ngọn cỏ
      const dropY = ty + 4 + ((t * 14 + i * 9) % 10 > 8 ? ((t * 14 + i * 9) % 10 - 8) * 12 : 0)
      g.fillStyle = css('#f0f3ec', .85)
      g.beginPath(); g.arc(tx + 2, dropY, 2.2, 0, TAU); g.fill()
    }
  },
  rain({ c: '#dce6da', n: 50, a: .34, slant: .14, v: 620, y0: 840, ground: 1068, seed: 285 }),
  calm('#18201a', .56),
  seats('leaf', '#b9d98c', '#6e845c'),
  clock({ f: 'Cormorant', w: 500, s: 28, c: '#f0f3ec' })
)

/* 29. Kính đỏ: dải kính đen mờ hắt vệt quang phổ đỏ chéo và thước kẹp vạch chia chuẩn xác có con trỏ đỏ trượt. */
D['mm-kinh-do'] = () => all(
  fade('#07080c', .94, 1018, 1042),
  still(g => {
    // Vệt ánh sáng đỏ - xanh mờ xuyên kính sọc chéo (dùng quầng elip mềm để không tạo cạnh cắt vuông trên nền đen)
    for (const [cx, cy, rx, ry, col, a] of [
      [190, 1054, 155, 58, '#ff4b52', .38],
      [420, 1056, 130, 48, '#ff4b52', .28],
      [560, 1058, 110, 40, '#8fb9d8', .22],
      [1350, 1054, 148, 56, '#ff4b52', .36],
      [1520, 1058, 108, 42, '#8fb9d8', .22]
    ]) {
      g.save(); g.translate(cx, cy); g.rotate(-.74); g.scale(1, ry / rx)
      glow(g, 0, 0, rx, v(col), a)
      g.restore()
    }
    // Thước chia vạch kỹ thuật chính xác (vernier scale) dọc hai cánh giống đồng hồ & thanh pin
    g.strokeStyle = css('#fdf4f4', .45); g.lineWidth = 1
    for (const [x0, x1] of [[42, 690], [1228, 1592]]) {
      g.beginPath(); g.moveTo(x0, 1042); g.lineTo(x1, 1042); g.stroke()
      for (let x = x0, i = 0; x <= x1; x += 8, i++) {
        const h = i % 10 === 0 ? 11 : i % 5 === 0 ? 7 : 4
        g.strokeStyle = i % 10 === 0 ? css('#fdf4f4', .78) : css('#8fb9d8', .36)
        g.beginPath(); g.moveTo(x, 1042); g.lineTo(x, 1042 + h); g.stroke()
      }
    }
  }),
  (g, t) => {
    // Hai kim chỉ tam giác đỏ trượt êm trên thước kẹp trái & phải
    for (const [a, b, sp, ph] of [[58, 674, .22, 0], [1244, 1576, .3, 1.8]]) {
      const x = lerp(a, b, .5 + .45 * Math.sin(t * sp + ph))
      glow(g, x, 1042, 18, [255, 75, 82], .6)
      path(g, [[x, 1042], [x - 5, 1034], [x + 5, 1034]], 1)
      g.fillStyle = '#ff4b52'; g.fill()
      g.fillStyle = css('#ff4b52', .75); g.fillRect(x - .6, 1042, 1.2, 22)
    }
  },
  calm('#07080c', .6),
  seats('beam', '#ff4b52'),
  clock({ f: 'Unbounded', w: 600, s: 21, c: '#fdf4f4' })
)

/* 30. Tượng đọc mã: mạch điện xanh lục CRT, dải ký tự ASCII cổ điển nhấp nháy và con trỏ dòng lệnh. */
D['mm-tuong-doc-ma'] = () => all(
  circuit({ c: '#1b5a25', hot: '#7fe07a', ground: '#07160a', a: .95, n: 30, y: 1038, up: 20, speed: 88, seed: 301 }),
  still(g => {
    // Đường quét màn hình CRT cực mảnh
    g.fillStyle = css('#000000', .28)
    for (let y = 1038; y < 1080; y += 3) g.fillRect(0, y, W, 1)
  }),
  (g, t) => {
    // Dải hoa văn ký tự ASCII ($6X+;:.) chạy chậm kiểu bức tượng mã hóa trong ảnh
    const chars = '.:;+xX6$#@', tick = Math.floor(t * 2.5)
    g.font = "600 11px 'JetBrains Mono',monospace"
    g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const [x0, cols] of [[42, 42], [1234, 24]]) {
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < cols; i++) {
          const idx = Math.floor(noise(i * .24 + tick * .15, r * 3.1) * chars.length)
          const bright = idx > 6
          g.fillStyle = bright ? '#d6e07a' : css('#7fe07a', .28 + idx * .07)
          g.fillText(chars[clamp(idx, 0, chars.length - 1)], x0 + i * 11, 1051 + r * 14)
        }
      }
    }
    // Con trỏ khối xanh lục nhấp nháy bên trái
    if (Math.floor(t * 2) % 2 === 0) {
      g.fillStyle = '#7fe07a'; g.fillRect(514, 1046, 7, 22)
    }
  },
  calm('#07160a', .58),
  seats('hex', '#7fe07a', '#0c2410'),
  clock({ f: 'JetBrains Mono', w: 600, s: 23, c: '#dcf5d8' })
)

/* 31. Vàng sơn mài: nền sơn mài cánh gián tối phủ bụi vàng quỳ và những mạch vàng ròng kintsugi uốn lượn. */
D['mm-vang-son-mai'] = () => all(
  still(g => {
    const R = rng(311)
    g.fillStyle = grad(g, 0, 1034, 0, 1080, [0, css('#1e0e06', 0)], [.22, '#180c06'], [.65, '#0e0704'], [1, '#060403'])
    g.fillRect(0, 1034, W, 46)
    // Hạt bụi vàng maki-e rắc mịn trên lớp sơn mài tối
    for (let i = 0; i < 420; i++) {
      const x = R() * W, y = 1038 + R() * 42
      g.fillStyle = css(R() > .35 ? '#e8b04a' : '#d9804a', .14 + R() * .42)
      g.beginPath(); g.arc(x, y, .5 + R() * 1.1, 0, TAU); g.fill()
    }
    // Các mạch vàng quỳ (kintsugi) dát bóng hai bên cánh
    const vein = (pts) => {
      smooth(g, pts)
      g.strokeStyle = css('#7a4318', .85); g.lineWidth = 4.6; g.stroke()
      g.strokeStyle = grad(g, 0, 1036, 0, 1080, [0, '#fff3d6'], [.45, '#e8b04a'], [1, '#b56e28'])
      g.lineWidth = 2.4; g.stroke()
      g.strokeStyle = css('#fff3d6', .75); g.lineWidth = .7; g.stroke()
    }
    vein([[0, 1068], [130, 1054], [260, 1066], [390, 1044], [540, 1058], [670, 1052]])
    vein([[190, 1058], [240, 1040], [310, 1042]])
    vein([[420, 1048], [485, 1072], [565, 1070]])
    vein([[1230, 1054], [1330, 1044], [1445, 1064], [1565, 1046], [1605, 1050]])
    vein([[1360, 1048], [1415, 1039], [1490, 1042]])
  }),
  sweep({ c: '#fff3d6', v: 175, w: 115, y0: 1038, a: .24, pause: 960 }),
  motes({ c: ['#e8b04a', '#d9804a', '#fff3d6'], n: 22, v: -6, y0: 940, r: 1.3, halo: 4, seed: 314 }),
  calm('#090604', .56),
  seats('coin', '#e8b04a', '#5a3816'),
  clock({ f: 'Yeseva One', w: 400, s: 26, c: '#fff3d6' })
)

/* 32. Một hơi thở: dãy núi sương nâu trầm thở theo nhịp 4 giây hít vào - 6 giây thở ra cùng triện gỗ đỏ. */
D['mm-mot-hoi-tho'] = () => all(
  hills({ cols: ['#5e3c34', '#3d241f', '#231412'], h: 34, y: 1056, seed: 321, haze: '#dfe6da' }),
  (g, t) => {
    // Nhịp thở thiền 10 giây: 4 giây hít vào (dâng nhẹ), 6 giây thở ra (lắng êm)
    const cyc = t % 10
    const b = cyc < 4 ? step(0, 4, cyc) : 1 - step(4, 10, cyc)
    // Lớp sương sáng ấm dâng lên hạ xuống theo đúng hơi thở
    g.fillStyle = grad(g, 0, 1004 - b * 18, 0, 1058, [0, css('#dfe6da', 0)], [.55, css('#dfe6da', .08 + b * .12)], [1, css('#37606a', 0)])
    g.fillRect(0, 986, W, 74)
    // Vòng mực thở (ensō) nở nhẹ góc trái
    const ex = 114, ey = 1052, r = 16 + b * 4
    g.strokeStyle = css('#dfe6da', .38 + b * .32); g.lineWidth = 2.6; g.lineCap = 'round'
    g.beginPath(); g.arc(ex, ey, r, .35, Math.PI * 1.95); g.stroke()
    g.fillStyle = '#9c3520'; g.fillRect(ex + 13, ey + 6, 9, 9)
    // Thanh đo nhịp thở cực mảnh bên phải
    g.fillStyle = css('#dfe6da', .18); g.fillRect(1310, 1058, 220, 2)
    g.fillStyle = css('#dfe6da', .75); g.fillRect(1310, 1058, 220 * b, 2)
  },
  smoke({ c: '#dfe6da', a: .1, y: 1044, n: 10, r: 200, flat: .16, v: 5, seed: 325 }),
  calm('#211312', .55),
  seats('seal', '#9c3520'),
  clock({ f: 'Shippori', w: 600, s: 26, c: '#f2ebdf' })
)

/* 33. Ánh mắt đỏ: viền ren hoa đỏ đen cầu kỳ, họa tiết ren bông hoa đối xứng và cánh hồng đỏ rơi chậm. */
D['mm-anh-mat-do'] = () => all(
  fade('#0a0304', .95, 1016, 1042),
  trim({ kind: 'lace', c: '#ff3b34', y: 1039, step: 28, a: .7 }),
  still(g => {
    // Họa tiết ren hoa đỏ thẫm đối xứng gợi cổ áo và khăn che mắt ren trong ảnh
    const rosette = (cx, cy, r) => {
      g.strokeStyle = css('#ff3b34', .72); g.lineWidth = 1.1
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8
        g.beginPath(); g.ellipse(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .46, r * .2, a, 0, TAU); g.stroke()
      }
      g.beginPath(); g.arc(cx, cy, r * .22, 0, TAU); g.fillStyle = '#ff3b34'; g.fill()
      g.strokeStyle = css('#d9a08a', .45); g.beginPath(); g.arc(cx, cy, r * 1.1, 0, TAU); g.stroke()
    }
    for (const [x, y, r] of [[150, 1056, 15], [340, 1058, 12], [530, 1056, 15], [1310, 1056, 15], [1465, 1058, 12]]) {
      rosette(x, y, r)
    }
    // Dây ren uốn nối các bông hoa
    g.strokeStyle = css('#ff3b34', .45); g.lineWidth = 1
    g.beginPath(); g.moveTo(40, 1056); g.quadraticCurveTo(245, 1040, 435, 1058); g.quadraticCurveTo(560, 1068, 690, 1052); g.stroke()
    // Vài lỗ đục phim nhỏ góc phải gợi khung bìa nhạc kiểu dải phim
    g.fillStyle = css('#ffeae6', .45)
    for (let x = 1522; x <= 1586; x += 10) g.fillRect(x, 1046, 5, 3.5)
  }),
  (g, t) => {
    // Ánh nền đỏ nhung thở chậm sau lớp ren
    const k = .12 + .08 * Math.sin(t * .9)
    glow(g, 340, 1058, 180, [255, 59, 52], k)
    glow(g, 1390, 1058, 160, [255, 59, 52], k)
  },
  fall({ shape: 'petal', cols: ['#ff3b34', '#9e1015', '#d9a08a'], n: 18, r: 4.4, v: 17, wind: 14, y0: 930, seed: 334 }),
  calm('#0a0304', .62),
  seats('flower', '#ff3b34', '#4d0a0f'),
  clock({ f: 'Red Rose', w: 600, s: 25, c: '#ffeae6' })
)

/* 34. Thánh nữ lam: dây chuỗi hạt bạc rủ võng đung đưa dưới ánh lam mờ, hoa văn bạc cổ và làn khói hương. */
D['mm-thanh-nu-lam'] = () => all(
  fade('#030707', .95, 1014, 1042),
  filigree({ c: '#8fd6cf', c2: '#142b2b', y: 1058, s: .66, a: .5, reach: 195 }),
  (g, t) => {
    // Dây chuỗi hạt bạc rủ mềm hình dây xích (catenary) lấy từ sợi dây chuyền hạt bạc trong ảnh
    const chain = (x0, x1, sag, n, ph) => {
      const sw = Math.sin(t * .8 + ph) * 3
      g.strokeStyle = css('#8fd6cf', .34); g.lineWidth = .8
      g.beginPath()
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = lerp(x0, x1, u), y = 1040 + Math.sin(u * Math.PI) * (sag + sw)
        i ? g.lineTo(x, y) : g.moveTo(x, y)
      }
      g.stroke()
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = lerp(x0, x1, u), y = 1040 + Math.sin(u * Math.PI) * (sag + sw)
        g.fillStyle = '#142626'; g.beginPath(); g.arc(x + .5, y + .8, 2.6, 0, TAU); g.fill()
        g.fillStyle = i % 5 === 0 ? '#cbb58a' : '#e6f3f1'
        g.beginPath(); g.arc(x, y, i % 5 === 0 ? 2.8 : 2.1, 0, TAU); g.fill()
      }
      // Mặt dây chuyền bạc mảnh rủ ở điểm trũng nhất
      const mx = (x0 + x1) / 2, my = 1040 + sag + sw
      g.strokeStyle = '#cbb58a'; g.lineWidth = 1.2
      g.beginPath(); g.moveTo(mx, my + 2); g.lineTo(mx, my + 11); g.moveTo(mx - 3.5, my + 6); g.lineTo(mx + 3.5, my + 6); g.stroke()
    }
    chain(295, 675, 22, 24, 0)
    chain(1228, 1582, 24, 22, 2.2)
  },
  smoke({ c: '#8fd6cf', a: .1, y: 1036, n: 10, r: 175, flat: .24, v: 6, seed: 344 }),
  calm('#030707', .62),
  seats('candle', '#8fd6cf', '#cbb58a'),
  clock({ f: 'Grenze Gotisch', w: 500, s: 29, c: '#e6f3f1' })
)

/* 35. Con mắt canh: vệt nước mắt trắng rơi thẳng từ giữa màn hình loang sóng đỏ và đôi mắt khắc đỏ thỉnh thoảng chớp. */
D['mm-con-mat-canh'] = () => all(
  fade('#170708', .95, 1018, 1040),
  still(g => {
    g.fillStyle = '#ff4a33'; g.fillRect(0, 1038, mid - 24, 1.8); g.fillRect(mid + 24, 1038, W - mid - 24, 1.8)
    // Khung đỏ đồ họa hai bên giống ô vuông đỏ sau con mắt
    for (const x of [190, 1380]) {
      g.fillStyle = '#5c1112'; g.fillRect(x, 1044, 96, 30)
      g.strokeStyle = '#ff4a33'; g.lineWidth = 1.2; g.strokeRect(x, 1044, 96, 30)
    }
  }),
  (g, t) => {
    // Hứng đúng vệt nước mắt trắng của hình nền tại x = 968, tạo giọt nước rơi và vòng sóng lan đỏ trắng
    const tx = mid + 8
    const dq = (t * .7) % 1
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(tx, 982 + dq * 58, 2.3, 4.4, 0, 0, TAU); g.fill()
    for (let j = 0; j < 2; j++) {
      const rq = (t * .55 + j * .5) % 1
      g.strokeStyle = css(j ? '#ff4a33' : '#fbe6df', (1 - rq) * .72); g.lineWidth = 1.25
      g.beginPath(); g.ellipse(tx, 1041, 6 + rq * 44, 1.5 + rq * 5.2, 0, 0, TAU); g.stroke()
    }
    // Hai con mắt khắc đỏ hai cánh chớp mắt bất chợt ("Nó chớp mắt lúc bạn không nhìn.")
    const eye = (cx, cy, ph) => {
      const c = (t + ph) % 6.4
      const open = c < .14 ? 1 - c / .14 : c < .3 ? (c - .14) / .16 : 1
      const ry = Math.max(.8, 10 * open)
      g.fillStyle = '#170708'
      g.beginPath(); g.moveTo(cx - 28, cy); g.quadraticCurveTo(cx, cy - ry * 1.4, cx + 28, cy); g.quadraticCurveTo(cx, cy + ry * 1.4, cx - 28, cy); g.closePath(); g.fill()
      g.save(); g.clip()
      const look = Math.sin(t * .5 + ph) * 5
      g.fillStyle = '#ff4a33'; g.beginPath(); g.arc(cx + look, cy, 8.5, 0, TAU); g.fill()
      g.fillStyle = '#0d0304'; g.beginPath(); g.arc(cx + look, cy, 4.2, 0, TAU); g.fill()
      g.fillStyle = '#fbe6df'; g.beginPath(); g.arc(cx + look + 2.4, cy - 2, 1.5, 0, TAU); g.fill()
      g.restore()
      g.strokeStyle = '#ff4a33'; g.lineWidth = 1.4
      g.beginPath(); g.moveTo(cx - 28, cy); g.quadraticCurveTo(cx, cy - ry * 1.4, cx + 28, cy); g.quadraticCurveTo(cx, cy + ry * 1.4, cx - 28, cy); g.stroke()
    }
    eye(238, 1059, 0)
    eye(1428, 1059, 2.7)
  },
  motes({ c: ['#ff4a33', '#d6b08a'], n: 14, v: -8, y0: 950, r: 1.3, halo: 3.5, seed: 355 }),
  calm('#170708', .54),
  seats('web', '#ff4a33'),
  clock({ f: 'Big Shoulders', w: 700, s: 29, c: '#fbe6df' })
)

/* 36. Đêm sơn dầu: dòng kênh ánh trăng vàng dưới vòm cầu tranh cổ, lau sậy đung đưa và la bàn đồng góc phải. */
D['mm-dem-son-dau'] = img => all(
  pond(img, { c: '#120d09', a: .6, amp: 4.5, y0: 1026, glint: '#d0a054', ga: .48, n: 64, v: .5 }),
  still(g => {
    // Đường chỉ khung tranh sơn dầu mạ vàng cũ cực mảnh ở chân đáy
    g.fillStyle = css('#d0a054', .38); g.fillRect(0, 1077, W, 1.4)
    g.fillStyle = css('#a85a3a', .32); g.fillRect(0, 1074.5, W, .9)
    // Hoa gió la bàn cổ bằng đồng vàng bên phải (gợi biểu tượng hướng Nam trong tranh)
    const cx = 1482, cy = 1058, r = 24
    g.strokeStyle = css('#d0a054', .7); g.lineWidth = 1.1
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke()
    g.beginPath(); g.arc(cx, cy, r * .78, 0, TAU); g.stroke()
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, l = i % 2 ? r * .55 : r * .92
      path(g, [
        [cx, cy],
        [cx + Math.cos(a - .16) * r * .24, cy + Math.sin(a - .16) * r * .24],
        [cx + Math.cos(a) * l, cy + Math.sin(a) * l],
        [cx + Math.cos(a + .16) * r * .24, cy + Math.sin(a + .16) * r * .24]
      ], 1)
      g.fillStyle = i % 2 ? '#a85a3a' : '#d0a054'; g.fill()
    }
    g.fillStyle = '#f0e2c4'; g.beginPath(); g.arc(cx, cy, 2.8, 0, TAU); g.fill()
  }),
  (g, t) => {
    // Khóm cỏ lau sậy bờ kênh Hà Lan đung đưa trước bóng trăng vàng
    const reeds = [[68, 66], [96, 52], [134, 72], [176, 48], [534, 58], [568, 68], [608, 46], [1268, 60], [1310, 70], [1348, 50]]
    for (const [i, [x, h]] of reeds.entries()) {
      const sw = Math.sin(t * 1.15 + i * 1.3) * 5
      g.strokeStyle = '#1b140d'; g.lineWidth = 2.2
      g.beginPath(); g.moveTo(x, 1082); g.quadraticCurveTo(x + sw * .4, 1080 - h * .55, x + sw, 1080 - h); g.stroke()
      if (i % 2 === 0) {
        // Bông cỏ nến nâu sẫm
        g.fillStyle = '#2d1c10'
        g.beginPath(); g.ellipse(x + sw * .9, 1080 - h + 9, 3.2, 9.5, sw * .03, 0, TAU); g.fill()
      }
      // Lá lau mảnh uốn cong
      g.strokeStyle = '#261c12'; g.lineWidth = 1.4
      g.beginPath(); g.moveTo(x, 1082); g.quadraticCurveTo(x + 12, 1080 - h * .45, x + 22 + sw, 1080 - h * .6); g.stroke()
    }
  },
  motes({ c: ['#d0a054', '#a85a3a'], n: 18, v: -5, y0: 940, r: 1.3, halo: 3.5, seed: 365 }),
  calm('#120d09', .52),
  seats('dab', '#d0a054', '#2a1d12'),
  clock({ f: 'Cormorant', w: 700, s: 29, c: '#f0e2c4' })
)

/* 37. Dưới tàn đèn: lan can bãi đỗ xe đêm mưa, đồng hồ kim VU vàng ấm bên trái, luồng đèn đường xanh và dãy sao đi bộ đêm. */
D['mm-duoi-tan-den'] = () => all(
  road({ c: '#0c1218', line: '', y: 1040, edge: '#3b5868', grain: 2200 }),
  still(g => {
    // Lan can bê tông và cột đèn đường thép bãi đỗ xe hai bên (tránh cụm phím vàng G D S S O T)
    g.fillStyle = '#152028'
    for (const x of [646, 1340]) {
      g.fillRect(x - 2.5, 976, 5, 68)
      g.fillRect(x - 16, 976, 32, 3.2)
      g.fillStyle = '#c8e4ee'; g.fillRect(x - 12, 979, 24, 2.2)
      g.fillStyle = '#152028'
    }
    // Mặt đồng hồ đo kim cơ VU màu vàng hổ phách (gợi bộ đồng hồ giờ/phút góc trái trên)
    const mx = 170, my = 1058
    g.fillStyle = '#181410'; g.beginPath(); g.roundRect(mx - 62, my - 17, 124, 34, 4); g.fill()
    g.fillStyle = grad(g, 0, my - 14, 0, my + 14, [0, '#f5e0a8'], [1, '#c89b4e'])
    g.beginPath(); g.roundRect(mx - 57, my - 13, 114, 26, 2.5); g.fill()
    g.strokeStyle = '#362716'; g.lineWidth = 1
    g.beginPath(); g.arc(mx, my + 16, 27, Math.PI * 1.18, Math.PI * 1.82); g.stroke()
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 1.18 + i * Math.PI * .64 / 10
      g.strokeStyle = i >= 8 ? '#b83228' : '#2c1f12'
      g.beginPath(); g.moveTo(mx + Math.cos(a) * 23, my + 16 + Math.sin(a) * 23); g.lineTo(mx + Math.cos(a) * 27, my + 16 + Math.sin(a) * 27); g.stroke()
    }
    // 7 ngôi sao rỗng nhỏ bên phải giống hàng "Đi bộ đêm" (T6..T5)
    for (let i = 0; i < 7; i++) {
      const sx = 1418 + i * 24, sy = 1058
      g.strokeStyle = css(i < 3 ? '#d8b46a' : '#6fa8b8', i < 3 ? .85 : .42); g.lineWidth = 1.1
      g.beginPath()
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 3 : 6.8
        k ? g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r) : g.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r)
      }
      g.closePath(); g.stroke()
    }
  }),
  (g, t) => {
    // Luồng ánh đèn cao áp xanh lạnh soi xuyên mưa đêm
    g.save(); g.globalCompositeOperation = 'lighter'
    for (const [i, x] of [646, 1340].entries()) {
      const fl = .9 + .1 * Math.sin(t * 2.4 + i)
      g.fillStyle = grad(g, 0, 980, 0, 1080, [0, css('#6fa8b8', .32 * fl)], [1, css('#6fa8b8', 0)])
      path(g, [[x - 14, 980], [x + 14, 980], [x + 92, 1080], [x - 92, 1080]], 1); g.fill()
      glow(g, x, 982, 34, [180, 224, 236], .42 * fl)
    }
    g.restore()
    // Kim đồng hồ VU dao động êm trong ô vàng ấm bên trái
    const mx = 170, my = 1074
    const ang = Math.PI * 1.5 + Math.sin(t * .9) * .36 + Math.sin(t * 2.3) * .08
    g.strokeStyle = '#24140a'; g.lineWidth = 1.6; g.lineCap = 'round'
    g.beginPath(); g.moveTo(mx, my - 3); g.lineTo(mx + Math.cos(ang) * 26, my + Math.sin(ang) * 26); g.stroke()
    glow(g, 170, 1058, 56, [216, 180, 106], .2)
  },
  rain({ c: '#92c0d0', n: 48, a: .32, slant: .1, v: 640, y0: 840, ground: 1068, seed: 374 }),
  calm('#06090c', .56),
  seats('window', '#d8b46a', '#142028'),
  clock({ f: 'Hanken Grotesk', w: 700, s: 24, c: '#e8edf0' })
)
