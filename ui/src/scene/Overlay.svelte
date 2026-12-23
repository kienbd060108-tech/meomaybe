<script lang="ts">
  // Falling and floating things over the picture. One canvas, 30 frames a second, nothing at all while held.
  import { seeded } from '../faces/kit/draw'
  let { kind, amount, held, width, height, accent }: { kind: string; amount: number; held: boolean; width: number; height: number; accent: string } = $props()

  interface Bit { x: number; y: number; z: number; r: number; a: number; s: number; w: number }
  const TAU = Math.PI * 2
  const COUNT: Record<string, number> = { petals: 46, rain: 220, snow: 150, embers: 80, bubbles: 40, dust: 70, stars: 90, fireflies: 34 }

  /** Each particle picture is painted once and then only stamped. */
  function sprite(kind: string, color: string) {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const g = c.getContext('2d')!
    const glow = (stops: [number, string][]) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(s => r.addColorStop(...s)); g.fillStyle = r; g.fillRect(0, 0, 64, 64) }
    if (kind === 'petals') {
      const r = g.createLinearGradient(12, 8, 50, 58); r.addColorStop(0, '#fff2f5'); r.addColorStop(.55, '#ffc4d4'); r.addColorStop(1, '#ee8fae')
      g.fillStyle = r; g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 44, 8, 12, 25, 6); g.quadraticCurveTo(31, 12, 32, 16); g.quadraticCurveTo(33, 12, 39, 6); g.bezierCurveTo(56, 12, 60, 44, 32, 60); g.fill()
      g.strokeStyle = '#d9708f55'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 56); g.quadraticCurveTo(30, 36, 32, 20); g.stroke()
    } else if (kind === 'snow') glow([[0, '#ffff'], [.35, '#fffc'], [1, '#fff0']])
    else if (kind === 'embers') glow([[0, '#fff6d8'], [.18, '#ffc45e'], [.42, '#ff6a1fb0'], [1, '#ff3c0000']])
    else if (kind === 'fireflies') glow([[0, '#fbffd8'], [.14, '#e8ff8a'], [.4, '#c7f04a55'], [1, '#b8e03000']])
    else if (kind === 'dust' || kind === 'stars') glow([[0, '#ffff'], [.2, '#fffc'], [.5, color + '40'], [1, '#fff0']])
    else if (kind === 'bubbles') {
      g.strokeStyle = '#ffffffa0'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.stroke()
      const r = g.createRadialGradient(24, 22, 2, 32, 32, 30); r.addColorStop(0, '#ffffff66'); r.addColorStop(.5, '#ffffff08'); r.addColorStop(1, '#ffffff30'); g.fillStyle = r; g.fill()
      g.strokeStyle = '#fffd'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(32, 32, 20, 3.5, 4.5); g.stroke()
    }
    return c
  }

  function paint(canvas: HTMLCanvasElement) {
    let bits: Bit[] = [], picture: HTMLCanvasElement
    $effect(() => {
      canvas.width = width; canvas.height = height
      picture = sprite(kind, accent)
      const rnd = seeded(7), n = Math.round((COUNT[kind] ?? 0) * amount * 2 * Math.min(2, width * height / 2_073_600))
      bits = Array.from({ length: n }, () => ({ x: rnd() * width, y: rnd() * height, z: .35 + rnd() * .65, r: rnd() * TAU, a: rnd() * TAU, s: rnd() - .5, w: rnd() * TAU }))
      draw(0)
    })
    function draw(dt: number) {
      const g = canvas.getContext('2d')!, u = Math.min(width / 1920, height / 1080), now = clock
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, width, height)
      if (kind === 'rain') { g.strokeStyle = '#dcebff'; g.lineCap = 'round' }
      for (const b of bits) {
        if (kind === 'rain') {
          b.y += 1250 * b.z * dt * u; b.x -= 170 * b.z * dt * u
          if (b.y > height + 40) { b.y = -40; b.x = (b.x + width * .37) % (width * 1.15) }
          g.globalAlpha = .12 + b.z * .26; g.lineWidth = b.z * 1.5 * u; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + 5 * b.z * u, b.y - 34 * b.z * u); g.stroke()
          continue
        }
        let size = 8, alpha = 1, sx = 1
        if (kind === 'petals') { b.y += (38 + 46 * b.z) * dt * u; b.x -= (46 * b.z + 26 * Math.sin(now * .7 + b.w)) * dt * u; b.r += (b.s + .5) * dt; sx = .35 + .65 * Math.abs(Math.cos(now * (.5 + b.z * .5) + b.a)); size = 10 + 18 * b.z * b.z; alpha = .55 + .45 * b.z }
        if (kind === 'snow') { b.y += (30 + 70 * b.z) * dt * u; b.x += Math.sin(now * .6 + b.w) * 16 * dt * u; size = 3 + 9 * b.z * b.z; alpha = .35 + .6 * b.z }
        if (kind === 'embers') { b.y -= (34 + 80 * b.z) * dt * u; b.x += (Math.sin(now * 1.3 + b.w) * 26 + 12) * dt * u; size = 4 + 9 * b.z * b.z; alpha = Math.max(0, Math.min(1, b.y / height * 1.5)) * (.55 + .45 * Math.sin(now * 5 + b.a)) }
        if (kind === 'bubbles') { b.y -= (24 + 64 * b.z) * dt * u; b.x += Math.sin(now * 1.1 + b.w) * 18 * dt * u; size = 6 + 34 * b.z * b.z * b.z; alpha = .35 + .4 * b.z }
        if (kind === 'dust') { b.x += (6 * b.z + 5 * Math.sin(now * .3 + b.w)) * dt * u; b.y -= 5 * b.z * dt * u; size = 3 + 5 * b.z; alpha = .16 + .3 * b.z * (1 + Math.sin(now * .8 + b.a)) / 2 }
        if (kind === 'stars') { size = 2 + 6 * b.z * b.z; alpha = .2 + .7 * b.z * (1 + Math.sin(now * (.6 + b.z) + b.a)) / 2 }
        if (kind === 'fireflies') { b.x += Math.cos(now * .5 + b.w) * 22 * dt * u; b.y += Math.sin(now * .43 + b.a) * 18 * dt * u; size = 12 + 16 * b.z; alpha = Math.max(0, Math.sin(now * (.7 + b.s * .4) + b.a)) ** 2 }
        const m = 40
        if (b.y > height + m) { b.y = -m; b.x = (b.x + width * .41) % width } else if (b.y < -m) { b.y = height + m; b.x = (b.x + width * .41) % width }
        if (b.x < -m) b.x = width + m; else if (b.x > width + m) b.x = -m
        const k = size * u / 64
        g.globalAlpha = alpha
        const c = Math.cos(b.r), s = Math.sin(b.r)
        g.setTransform(c * k * sx, s * k * sx, -s * k, c * k, b.x, b.y)
        g.drawImage(picture, -32, -32)
        if (kind === 'rain') g.setTransform(1, 0, 0, 1, 0, 0)
      }
      g.globalAlpha = 1
    }
    let clock = 3
    $effect(() => {
      if (held) return
      let id = 0, last = performance.now()
      const frame = (t: number) => {
        id = requestAnimationFrame(frame)
        if (t - last < 31) return
        const dt = Math.min(.1, (t - last) / 1000); last = t; clock += dt; draw(dt)
      }
      id = requestAnimationFrame(frame)
      return () => cancelAnimationFrame(id)
    })
  }
</script>
{#if kind in COUNT && amount > 0 && width > 0}{#key kind}<canvas {@attach paint}></canvas>{/key}{/if}
<style>canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }</style>
