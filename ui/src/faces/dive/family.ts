import { family } from '../kit/family'
export default family({
  name: 'Dưới nước', note: 'Đồng hồ lặn, kim dạ quang, bọt khí và ngấn nước', fonts: ['Lexend', 'Onest'],
  load: () => import('./index'),
  kinds: {
    clock: ['Mặt đồng hồ lặn', 'Ngấn nước', 'Hai giọt nước'], date: ['Mắt kính lồi'], month: ['Lưới bọt khí'], lunar: ['Con nước'], worldclock: ['Ba mặt số'],
    media: ['Hồ sơ lặn', 'Ngấn nước'], vinyl: ['Cửa sổ tàu'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Cột bọt khí'],
    weather: ['Đồng hồ nhiệt nước'], forecast: ['Năm giọt nước'], system: ['Đồng hồ áp suất'], network: ['Máy dò đáy'], disks: ['Ống nước'], battery: ['Bình khí'], peripherals: ['Thẻ thép'],
    countdown: ['Dây lặn'], year: ['Vành xoay'], pomodoro: ['Vành bấm giờ'], compass: ['La bàn đeo tay'], text: ['Ngấn nước', 'Chữ thường'], quote: ['Giọt nước'], note: ['Bảng viết dưới nước'], todo: ['Kiểm tra trước khi lặn'], habit: ['Chuỗi bọt'], image: ['Cửa sổ tàu'], status: ['Phao cờ lặn'],
  },
})
