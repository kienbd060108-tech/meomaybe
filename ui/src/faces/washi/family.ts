import { family } from '../kit/family'
export default family({
  name: 'Mực và giấy', note: 'Nét cọ, triện son, rèm noren, núi và sóng mực', fonts: ['Charm', 'Cormorant', 'Shippori Mincho'],
  load: () => import('./index'),
  kinds: {
    clock: ['Vòng mực', 'Núi mực', 'Cột dọc'], date: ['Nét ngang'], month: ['Tháng khoanh son'], lunar: ['Trăng và cỏ lau'], worldclock: ['Rèm noren'],
    media: ['Thuyền trên sóng', 'Nét cọ'], vinyl: ['Quạt tròn'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Núi theo nhạc'],
    weather: ['Trời vẽ mực'], forecast: ['Năm cột trời'], system: ['Nét cọ'], network: ['Nét cọ'], disks: ['Nét cọ'], battery: ['Đèn lồng giấy'], peripherals: ['Hai con triện'],
    countdown: ['Đốt tre'], year: ['Mười hai nét'], pomodoro: ['Nén hương'], compass: ['Kim mực'], text: ['Thư pháp', 'Chữ thường'], quote: ['Câu treo'], note: ['Giấy kẻ son'], todo: ['Gạch bằng cọ'], habit: ['Thẻ đóng dấu'], image: ['Tranh cuộn'], status: ['Con triện'],
  },
})
