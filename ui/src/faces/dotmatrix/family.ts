import { family } from '../kit/family'
export default family({
  name: 'Chấm', note: 'Mọi thứ đều ghép từ chấm tròn, một chấm màu duy nhất chỉ hiện tại', fonts: ['Handjet'],
  load: () => import('./index'),
  kinds: {
    clock: ['Bảng chấm', 'Mặt chấm', 'Hai tầng'], date: ['Ngày trong tháng'], month: ['Lịch chấm'], lunar: ['Trăng chấm'], worldclock: ['Mặt nhỏ'],
    media: ['Bìa chấm', 'Dòng chấm'], vinyl: ['Đĩa chấm'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Cột chấm'],
    weather: ['Hình chấm'], forecast: ['Cột nhiệt'], system: ['Trăm chấm'], network: ['Nhịp mạng'], disks: ['Trăm chấm'], battery: ['Trăm chấm'], peripherals: ['Hình chấm'],
    countdown: ['Chấm còn lại'], year: ['Cả năm'], pomodoro: ['Vòng phút'], compass: ['Vòng hướng'], text: ['Chữ lớn', 'Chữ thường'], quote: ['Trích dẫn'], note: ['Ghi chú'], todo: ['Ô chấm'], habit: ['Năm tuần'], image: ['Ảnh chấm'], status: ['Đèn báo'],
  },
})
