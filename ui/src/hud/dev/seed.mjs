// Stand-in themes and Windhawk list while data/themes and data/windhawk.json are not in the repository.
// node src/hud/dev/seed.mjs <folder>, then run mm-dev with MM_DATA=<folder>. Real files in data/ always win.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), out = path.resolve(process.argv[2])
fs.rmSync(out, { recursive: true, force: true })
execFileSync('cp', ['-r', path.join(root, 'data'), out])
const json = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), clone = structuredClone
const src = fs.readFileSync(path.join(root, 'ui/src/hud/defaults.ts'), 'utf8')
const { LOOK } = await import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(src, { compilerOptions: { module: 'ESNext', target: 'ES2022' } }).outputText))
const wp = json('data/wallpapers/catalog.json').items

const themeSpecs = [
  ['Đèo đêm', 'JDM', 'cars-jdm-03', 'touge', 'bottom-left', 'speedline', '#e5322b'], ['Lục nhãn', 'Anime', 'anime-05', 'editorial', 'top-left', '', '#7fd8ff'], ['Kim ấn', 'Dark fantasy', 'gothic-04', 'gilded', 'top-right', 'gothic-thorns', '#d7b36a'],
  ['Buồng lái', 'Cyberpunk', 'cyberpunk-06', 'cockpit', 'top-left', 'neon-circuit', '#2fe3ff'], ['Anh đào', 'Anime', 'anime-11', 'hanami', 'top-right', 'sakura-branch', '#ffb7c9'], ['Chấm đỏ', 'Tối giản', 'minimal-abstract-03', 'dotmatrix', 'top-left', '', '#e0243c'],
  ['Ga cuối', 'Nhật Bản', 'japanese-lofi-07', 'touge', 'bottom-left', '', '#ffc800'], ['Băng mưa', 'Nhật Bản', 'japanese-lofi-02', 'hanami', 'top-right', '', '#c5512f'], ['Lịch sao', 'Vũ trụ', 'space-cosmic-04', 'editorial', 'top-left', '', '#e6c98a'],
  ['Lặn sâu', 'Thiên nhiên', 'nature-landscape-09', 'cockpit', 'bottom-right', 'bubbles', '#9fe8ee'], ['Kính nhà thờ', 'Dark fantasy', 'gothic-12', 'gilded', 'top-left', 'rune-ring', '#e9d7a8'], ['Mực đêm', 'Nhật Bản', 'dark-08', 'editorial', 'top-right', '', '#d0452f'],
]
const mk = ([name, collection, w, face, anchor, orn, accent], k) => {
  const i = wp.find(x => x.id === `style-${w}`) ?? wp[k], look = clone(LOOK), mats = [['tint', '#121317', .88], ['glass', '#101318', .42], ['acrylic', '#1b1c24', .5], ['tint', '#0c0f14', .8]][k % 4]
  look.wallpaper.item = `img:${i.id}`
  Object.assign(look.taskbar, { enabled: true, shape: ['bevel', 'floating', 'full', 'islands', 'floating', 'triple-pill'][k % 6], hug: k % 6 !== 2, height: 44 + (k % 3) * 4, radius: 10 + (k % 4) * 5, gap: 8 })
  Object.assign(look.taskbar.material, { kind: mats[0], color: mats[1], color2: mats[1], opacity: mats[2] }); Object.assign(look.taskbar.ornament, { kind: orn, color: accent }); look.taskbar.rim.color = accent; look.taskbar.indicator = { style: 'dot', color: accent }
  Object.assign(look.taskbar.hide, { search: true, taskView: true, weather: true })
  const l = (kind, a, y, props = {}) => ({ id: `${kind}${k}`, kind, face, cut: 0, anchor: a, x: 96, y, scale: 1, rot: 0, skew: 0, opacity: 1, blur: 0, orient: 'horizontal', plate: 'none', ink: '', accent: '', font: '', textScale: 1, effect: '', locked: false, hidden: false, props })
  const far = anchor.includes('left') ? 'top-right' : 'bottom-right'
  look.widgets = { enabled: true, textScale: 1, layers: [l('clock', anchor, 90), l('date', anchor.includes('top') ? 'bottom-left' : 'top-left', 110), l(['media', 'weather', 'quote'][k % 3], far, 96, k % 3 === 2 ? { text: 'Đi chậm cũng là đi' } : {})] }
  look.chibi = { enabled: k % 2 === 0, cast: [['cars-jdm'], ['gojo-six-eyes', 'sukuna-curse'], ['guts-berserk'], ['cyberpunk'], ['nezuko-bamboo', 'tanjiro-water']][k % 5], size: 72, speed: 1 }
  look.trail = { kind: ['slash', 'sparks', 'embers', 'neon-ribbon', 'petals', ''][k % 6], scope: 'desktop', amount: .5, color: '' }; look.glass = { enabled: k % 2 === 1, focus: .95, idle: .84 }
  look.palette = { mode: 'wallpaper', dark: true, ground: '#17191d', ink: '#f2f3f5', muted: '#b4b8c0', accent, accent2: i.palette[4] ?? '#f0b7c6' }
  return { id: `t${k}`, name, collection, author: 'meomaybe', note: `${name} trên nền ${i.name}`, builtIn: true, look }
}

const themes = [...themeSpecs, ...Array.from({ length: 88 }, (_, k) => { const s = themeSpecs[k % 12]; return [`${s[0]} ${k + 2}`, s[1], wp[(k * 11) % 240].id.replace('style-', ''), s[3], ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'][k % 5], s[5], s[6]] })].map(mk)
const made = path.join(out, 'themes')
if (!fs.existsSync(made) || !fs.readdirSync(made).some(f => f.endsWith('.json'))) { fs.mkdirSync(made, { recursive: true }); fs.writeFileSync(path.join(out, 'themes/demo.json'), JSON.stringify(themes)) }

if (!fs.existsSync(path.join(out, 'windhawk.json'))) {
  const hex = c => c?.match(/#(?:[\da-f]{2})?([\da-f]{6})\b/i)?.[1]
  const shape = { splitIslands: 'islands', floatingWidgets: 'islands', floatingDock: 'floating', floatingFull: 'floating', dock: 'attached-top', notch: 'attached-top' }, stuff = { acrylic: 'acrylic', blur: 'glass', transparent: 'clear', solid: 'tint', gradient: 'tint' }
  const list = json('docs/research/windhawk-themes.json').map(t => {
    const look = clone(LOOK), b = look.taskbar, bg = t.background ?? {}, flat = !shape[t.taskbarShape], c = hex(bg.color) ? '#' + hex(bg.color).toLowerCase() : '#14161b'
    Object.assign(b, { enabled: true, shape: shape[t.taskbarShape] ?? 'full', hug: !flat, height: 46, radius: parseFloat(t.cornerRadius) || 10, gap: flat ? 0 : 8, align: t.startCentered === false ? 'left' : 'center' })
    Object.assign(b.material, { kind: stuff[bg.type] ?? 'glass', color: c, color2: c, opacity: bg.type === 'transparent' ? 0 : bg.type === 'solid' ? .92 : .45 }); b.rim.style = t.border ? 'hairline' : 'none'
    return { author: t.author, group: flat ? 'Tràn cạnh' : 'Dock và đảo', native: ['Dáng và nền của thanh', 'Nút Start đi cùng dãy icon'], unsupported: ['Kiểu nút app khi rê chuột: nút của Windows 10 không đổi được kiểu này'], theme: { id: t.id, name: t.name, look: { taskbar: b } } }
  })
  const mix = themes.slice(0, 6).map((t, k) => ({ author: '', group: 'Kết hợp', native: ['Hình nền, taskbar và chibi đi cùng nhau'], unsupported: [], theme: { id: `fusion-${k}`, name: `${list[k * 5].theme.name} và ${t.name.toLowerCase()}`, look: { taskbar: t.look.taskbar, wallpaper: t.look.wallpaper, chibi: t.look.chibi } } }))
  fs.writeFileSync(path.join(out, 'windhawk.json'), JSON.stringify([...mix, ...list]))
}
console.log('data in', out)
