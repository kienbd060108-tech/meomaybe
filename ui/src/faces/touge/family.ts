import { family } from '../kit/family'
export default family({
  name: 'Đèo đêm', note: 'Vòng tua, số công-tơ-mét, biển số và đề-can đường đèo', fonts: ['Big Shoulders', 'Big Shoulders Stencil', 'Barlow Condensed'],
  load: () => import('./index'),
  kinds: {
    clock: ['Vòng tua', 'Công-tơ-mét', 'Đề-can'], date: ['Biển số'], month: ['Bảng lịch đua'], lunar: ['Đèn pha'], worldclock: ['Ba chặng'],
    media: ['Đường đèo', 'Đề-can'], vinyl: ['Mâm xe'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Đèn sang số'],
    weather: ['Đồng hồ nhiệt'], forecast: ['Năm chặng'], system: ['Đồng hồ turbo'], network: ['Đồng hồ turbo'], disks: ['Vạch LCD'], battery: ['Kim xăng'], peripherals: ['Bảng cấu hình'],
    countdown: ['Công-tơ-mét'], year: ['Quãng đường'], pomodoro: ['Bấm giờ'], compass: ['Kim hướng'], text: ['Đề-can', 'Chữ thường'], quote: ['Khẩu hiệu'], note: ['Băng keo'], todo: ['Kiểm tra xe'], habit: ['Chuỗi chặng'], image: ['Ảnh dán'], status: ['Đề-can'],
  },
})
