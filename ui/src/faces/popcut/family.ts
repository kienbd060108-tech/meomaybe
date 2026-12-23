import { family } from '../kit/family'
export default family({
  name: 'Giấy cắt', note: 'Chữ cắt bằng kéo, giấy màu, chấm in và băng dính', fonts: ['Dela Gothic One', 'Jaro', 'Lexend'],
  load: () => import('./index'),
  kinds: {
    clock: ['Bốn số cắt rời', 'Chữ cắt báo', 'Mặt giấy'], date: ['Số cắt rời'], month: ['Tờ lịch dán'], lunar: ['Trăng giấy'], worldclock: ['Ba mặt giấy'],
    media: ['Đường kéo cắt', 'Tên cắt rời'], vinyl: ['Đĩa giấy'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Dải giấy'],
    weather: ['Trời cắt dán'], forecast: ['Năm mảnh trời'], system: ['Dải giấy'], network: ['Dải giấy'], disks: ['Dải giấy'], battery: ['Pin giấy'], peripherals: ['Nhãn cắt'],
    countdown: ['Số cắt rời'], year: ['Bánh giấy'], pomodoro: ['Đường kéo cắt'], compass: ['Mũi tên giấy'], text: ['Chữ cắt rời', 'Chữ thường'], quote: ['Câu cắt báo'], note: ['Giấy dán'], todo: ['Danh sách dán'], habit: ['Bảy mảnh'], image: ['Ảnh cắt'], status: ['Tiếng nổ giấy'],
  },
})
