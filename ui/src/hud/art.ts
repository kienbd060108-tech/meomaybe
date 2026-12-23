import catalog from '../../../data/taskbar/art/catalog.json'

// Ids of things that live in `data/` and in the taskbar painter.
export type Art = { id: string; name: string; style: string; src: string }

export const pictures: Art[] = catalog.items.map(i => ({ id: `art:${i.id}`, name: sentence(i.name), style: i.style, src: `/data/taskbar/art/${i.file}` }))
const moving = ['GT-R trong mưa', 'Nhật thực đỏ', 'Phố mưa', 'Rồng trên núi tuyết', 'Mây hồng', 'Đèn hậu GT-R', 'Drift khói lam đỏ', 'Đêm Night City', 'Phố neon', 'Võ sĩ dưới trăng', 'Nhà gỗ trong rừng', 'Trăng tím', 'Vòng quay hoang', 'Phố đèn lồng', 'Mũ phi hành gia', 'Phú Sĩ hoàng hôn', 'Chrome lỏng']
export const loops: Art[] = moving.map((name, i) => {
  const id = `anim-tb-${String(i + 6).padStart(2, '0')}`
  return { id: `anim:${id}`, name, style: '', src: `/data/taskbar/anim/${id}.gif` }
})
/** Ids of `crates/paint/src/eyes.rs`, with the two iris colours the small drawing needs. */
export const eyes: (Art & { iris: string; deep: string })[] = [
  ['azure', 'Lam ngọc', '#6fd6ff', '#0c2350'], ['crimson', 'Đỏ máu', '#ff5a3c', '#2c0208'], ['cat-gold', 'Mắt mèo vàng', '#ffe25c', '#4a2305'], ['violet-star', 'Sao tím', '#ff8fd8', '#22104e'],
  ['frost', 'Băng giá', '#e2f8ff', '#28506e'], ['dusk', 'Lục chiều', '#a8efc0', '#0c2f2c'], ['wolf', 'Mắt sói', '#e9e2bd', '#272d35'], ['twin', 'Hai màu', '#7dffe0', '#4a0c26'],
].map(([k, name, iris, deep]) => ({ id: `eyes:${k}`, name, style: '', src: '', iris, deep }))

function sentence(s: string) { return s.charAt(0) + s.slice(1).toLowerCase().replace(/gt-r|r34|jdm|3d|phú sĩ|skyline|konbini/g, m => m === 'phú sĩ' ? 'Phú Sĩ' : m === 'skyline' ? 'Skyline' : m === 'konbini' ? m : m.toUpperCase()) }

const all = [...pictures, ...loops, ...eyes]
export const artOf = (id: string) => all.find(a => a.id === id)
export const artName = (id: string) => artOf(id)?.name ?? (id.startsWith('file:') ? id.split(/[\\/]/).at(-1)! : id)

/** Ids of `crates/paint/src/ornament`. White means the ornament's own colour. */
export const ornaments: Record<string, string> = {
  '': 'Để trơn', 'sakura-branch': 'Cành anh đào', maple: 'Lá phong', 'gothic-thorns': 'Gai gothic', 'filigree-vine': 'Dây vàng cổ', 'katana-slash': 'Kiếm khí', speedline: 'Vệt tốc độ', lightning: 'Tia sét',
  embers: 'Than hồng', crystal: 'Pha lê', 'neon-circuit': 'Mạch neon', 'rune-ring': 'Vòng cổ ngữ', 'sound-wave': 'Sóng nhạc', constellation: 'Chòm sao', chequer: 'Cờ ca-rô', carbon: 'Sợi carbon',
  'blood-drip': 'Máu chảy', 'dragon-scale': 'Vảy rồng', bubbles: 'Bọt nước', 'ink-splash': 'Mực vẩy', paw: 'Chân mèo',
}
/** Ids of `crates/paint/src/trail.rs`. */
export const trails: Record<string, string> = {
  '': 'Không', petals: 'Cánh hoa', sparks: 'Tia sáng', bubbles: 'Bong bóng', embers: 'Tàn lửa', snow: 'Tuyết', fireflies: 'Đom đóm', 'neon-ribbon': 'Dải neon', slash: 'Kiếm khí', ink: 'Mực loang', pixel: 'Điểm ảnh', notes: 'Nốt nhạc',
}

export const cast: { id: string; name: string }[] = [
  ['cat-midnight', 'Mèo khăn đỏ'], ['cat-calico', 'Mèo tam thể'], ['cat-smoke', 'Mèo khói'], ['corgi', 'Corgi'], ['capybara', 'Capybara đội cam'],
  ['red-panda', 'Gấu trúc đỏ'], ['axolotl', 'Kỳ giông hồng'], ['hedgehog', 'Nhím đội táo'], ['penguin', 'Cánh cụt'], ['duckling', 'Vịt con'],
  ['anime', 'Mèo tai nghe'], ['gojo-six-eyes', 'Gojo'], ['tanjiro-water', 'Tanjiro'], ['nezuko-bamboo', 'Nezuko'], ['luffy-strawhat', 'Luffy'], ['zoro-swords', 'Zoro'],
  ['naruto-fox', 'Naruto'], ['sasuke-flame', 'Sasuke'], ['goku-saiyan', 'Goku'], ['ichigo-reaper', 'Ichigo'], ['levi-scout', 'Levi'], ['killua-spark', 'Killua'],
  ['kaneki-mask', 'Kaneki'], ['sukuna-curse', 'Sukuna'], ['denji-saw', 'Denji'], ['power-fiend', 'Power'], ['makima-suit', 'Makima'], ['pochita-pup', 'Pochita'],
  ['frieren-mage', 'Frieren'], ['anya-esper', 'Anya'], ['yor-assassin', 'Yor'], ['rem-maid', 'Rem'], ['zero-two-horn', 'Zero Two'], ['miku-idol', 'Miku'],
  ['guts-berserk', 'Guts'], ['alucard-coat', 'Alucard'], ['shadow-monarch', 'Jin-woo'], ['shinigami-apple', 'Ryuk'], ['forest-totoro', 'Totoro'], ['noface-spirit', 'Vô Diện'],
  ['neo-matrix', 'Neo'], ['wick-suit', 'John Wick'], ['joker-clown', 'Joker'], ['captain-shield', 'Captain'], ['thunder-god', 'Thor'], ['vampire-noble', 'Ma cà rồng'],
  ['cars-jdm', 'Tay đua'], ['cyberpunk', 'Hacker neon'], ['gothic', 'Dơi quý tộc'], ['dark', 'Quỷ nhỏ cầm đèn'], ['fantasy', 'Cáo trắng'], ['japanese-lofi', 'Shiba uống trà'],
  ['space-cosmic', 'Mèo phi hành gia'], ['nature-landscape', 'Cá ngọc'], ['minimal-abstract', 'Giọt ngọc'],
].map(([id, name]) => ({ id, name }))
