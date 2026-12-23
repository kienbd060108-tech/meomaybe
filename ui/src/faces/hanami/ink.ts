import { curve, seeded, taper } from '../kit/draw'
const f = (n: number) => +n.toFixed(2)

/** One pull of a wide flat brush in a 100 x 40 box: a bundle of bristles that touch down and lift off at slightly different moments. */
export function brush(seed = 1, bristles = 26): string {
  const rnd = seeded(seed), hs = 34 / bristles
  let d = ''
  for (let i = 0; i < bristles; i++) {
    const y = 3 + i * hs, edge = Math.abs(i / (bristles - 1) - .5) * 2
    const x0 = 1.5 + rnd() * 3 + edge * edge * 4, x1 = 97.5 - rnd() * rnd() * 17 - edge ** 3 * 5, bow = (rnd() - .5) * .7, thin = .55 + rnd() * .5
    d += `M${f(x0)} ${f(y)}C30 ${f(y + bow - .7)} 70 ${f(y + bow - .9)} ${f(x1)} ${f(y + hs * .4)}L${f(x1 - 2)} ${f(y + hs * thin)}C70 ${f(y + hs * 1.45 + bow - .9)} 30 ${f(y + hs * 1.5 + bow - .7)} ${f(x0 + .6)} ${f(y + hs * 1.35)}Z`
  }
  return d
}
/** Petal with its notch, base at 0,0, pointing up, 1 unit long. */
export const petal = (s: number) => `M0 0C${f(-s * .5)} ${f(-s * .28)} ${f(-s * .44)} ${f(-s * .84)} ${f(-s * .13)} ${f(-s)}L0 ${f(-s * .84)}L${f(s * .13)} ${f(-s)}C${f(s * .44)} ${f(-s * .84)} ${f(s * .5)} ${f(-s * .28)} 0 0Z`
/** A winding branch in a 640 x 90 box and the places where blossoms sit on it. */
export const BRANCH: [number, number][] = [[4, 74], [60, 66], [118, 70], [180, 54], [246, 58], [312, 44], [380, 50], [446, 36], [512, 42], [574, 26], [636, 20]]
export const branch = taper(BRANCH, t => 9 * (1 - t) + 2.2) + [[118, 70, -36, 44], [246, 58, 30, 30], [312, 44, -40, 40], [446, 36, 34, 32], [512, 42, -30, 30]].map(([x, y, a, l]) => { const r = a * Math.PI / 180; return taper([[x, y], [x + Math.cos(r) * l * .5, y + Math.sin(r) * l * .5 - 3], [x + Math.cos(r) * l, y + Math.sin(r) * l]], t => 4.4 * (1 - t) + 1) }).join('')
export const SPOTS: [number, number, number][] = [[36, 60, 13], [86, 78, 11], [153, 44, 16], [186, 66, 12], [232, 44, 13], [272, 73, 15], [343, 18, 16], [366, 60, 12], [414, 32, 13], [472, 55, 15], [537, 27, 16], [590, 38, 12], [626, 12, 15]]
/** Bank of mist drawn as stacked round-ended bands. */
export const mist = (rows: [number, number, number][]) => rows.map(([x0, x1, y]) => `M${x0} ${y}H${x1}a7 7 0 0 1 0 14H${x0}a7 7 0 0 1 0 -14Z`).join('')
export const blob = (n: number, r: number, seed: number) => { const rnd = seeded(seed); return curve(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = r * (1 + (rnd() - .5) * .022); return [Math.cos(a) * k, Math.sin(a) * k] as [number, number] }), true) }

const DIGIT = '〇一二三四五六七八九'
export function kanji(n: number): string {
  if (n < 10) return DIGIT[n]
  const t = Math.floor(n / 10), u = n % 10
  return (t > 1 ? DIGIT[t] : '') + '十' + (u ? DIGIT[u] : '')
}
export const kTime = (d: Date) => [kanji(d.getHours()) + '時', kanji(d.getMinutes()) + '分']
export const kDay = (d: Date) => '日月火水木金土'[d.getDay()] + '曜日'
export const kPart = (d: Date) => { const h = d.getHours(); return h < 4 ? '夜' : h < 11 ? '朝' : h < 16 ? '昼' : h < 19 ? '夕' : '夜' }
export const kSky: Record<string, string> = { clear: '晴', 'clear-night': '星', partly: '晴', 'partly-night': '月', cloudy: '曇', fog: '霧', drizzle: '雨', rain: '雨', showers: '雨', sleet: '雪', snow: '雪', storm: '雷', unknown: '空' }
