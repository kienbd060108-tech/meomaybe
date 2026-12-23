import { family } from '../kit/family'
export default family({
  name: 'Anh đào', note: 'Áp phích anime: chữ khối, vệt cọ, chữ Hán dựng dọc, cành hoa nở theo bài hát', fonts: ['Dela Gothic One', 'Potta One', 'Shippori Mincho', 'Lexend'],
  load: () => import('./index'),
  kinds: {
    clock: ['Áp phích', 'Cột chữ Hán', 'Vệt cọ'], date: ['Mặt trời đỏ'], month: ['Lịch hoa'], lunar: ['Trăng sau mây'], worldclock: ['Ba bầu trời'],
    media: ['Cành hoa', 'Tựa phim'], vinyl: ['Ô giấy'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Nét tốc độ'],
    weather: ['Chữ trời'], forecast: ['Năm chữ'], system: ['Thẻ nhân vật'], network: ['Vệt mực'], disks: ['Vệt mực'], battery: ['Vệt mực'], peripherals: ['Đạo cụ'],
    countdown: ['Mặt trời đỏ'], year: ['Cành mười hai tháng'], pomodoro: ['Mặt trời mọc'], compass: ['Bốn hướng'], text: ['Chữ khối', 'Chữ thường'], quote: ['Lời thoại'], note: ['Thẻ giấy'], todo: ['Danh sách hoa'], habit: ['Bảy bông'], image: ['Ảnh vệt cọ'], status: ['Tâm trạng'],
  },
})
