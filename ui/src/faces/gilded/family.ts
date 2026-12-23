import { family } from '../kit/family'
export default family({
  name: 'Kim ấn', note: 'Chữ gô-tích, vàng chạm lá ô rô, dấu sáp và gai', fonts: ['Grenze Gotisch', 'Cormorant SC', 'Cormorant'],
  load: () => import('./index'),
  kinds: {
    clock: ['Ấn mặt trời', 'Chữ gô-tích', 'Lưỡi kiếm'], date: ['Dấu sáp', 'Dòng khắc'], month: ['Sách giờ'], lunar: ['Trăng khắc'], worldclock: ['Ba vương quốc'],
    media: ['Thanh boss', 'Tên vùng đất'], vinyl: ['Huy chương'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Hàng gai'],
    weather: ['Lá bài'], forecast: ['Năm lá'], system: ['Máu, mana, sức'], network: ['Thanh khắc'], disks: ['Thanh khắc'], battery: ['Bình thuốc'], peripherals: ['Trang bị'],
    countdown: ['Đồng hồ cát'], year: ['Thanh kiếm'], pomodoro: ['Ngọn nến'], compass: ['Hoa gió'], text: ['Chữ lớn', 'Chữ thường'], quote: ['Mô tả vật phẩm'], note: ['Thư tay'], todo: ['Nhiệm vụ'], habit: ['Bảy cổ ngữ'], image: ['Vòm cửa'], status: ['Giao ước'],
  },
})
