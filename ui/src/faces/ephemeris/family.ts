import { family } from '../kit/family'
export default family({
  name: 'Lịch sao', note: 'Bản đồ trời thật của đêm nay, vòng quỹ đạo và thước khắc', fonts: ['Cormorant', 'Jura'],
  load: () => import('./index'),
  kinds: {
    clock: ['Bản đồ trời', 'Thước sao đồng', 'Quỹ đạo'], date: ['Hoàng đạo'], month: ['Bảng tuần trăng'], lunar: ['Trăng khắc'], worldclock: ['Ngày và đêm'],
    media: ['Nối chòm sao', 'Sao chổi'], vinyl: ['Hệ hành tinh'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Nhật hoa'],
    weather: ['Đường mặt trời'], forecast: ['Chòm nhiệt độ'], system: ['Ba quỹ đạo'], network: ['Đường ánh sáng'], disks: ['Thước khắc'], battery: ['Góc phần tư'], peripherals: ['Danh mục sao'],
    countdown: ['Sao trở lại'], year: ['Quanh mặt trời'], pomodoro: ['Nhật thực'], compass: ['Hoa gió'], text: ['Tên thiên thể', 'Chữ thường'], quote: ['Lời đề'], note: ['Sổ quan sát'], todo: ['Chuỗi sao'], habit: ['Bắc Đẩu'], image: ['Thị kính'], status: ['Một vì sao'],
  },
})
