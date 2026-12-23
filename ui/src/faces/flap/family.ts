import { family } from '../kit/family'
export default family({
  name: 'Bảng lật', note: 'Bảng ga với những lá lật thật, có nếp gấp và bản lề', fonts: ['Barlow Condensed'],
  load: () => import('./index'),
  kinds: {
    clock: ['Bốn lá lớn', 'Bảng sảnh chờ', 'Đồng hồ để bàn'], date: ['Lịch lật'], month: ['Tường lá nhỏ'], lunar: ['Trăng ghép lá'], worldclock: ['Giờ các ga'],
    media: ['Chuyến đang chạy', 'Một hàng lá'], vinyl: ['Bìa ghép lá'], lyrics: ['Bảng lời', 'Xếp dòng'], visualizer: ['Tường lật'],
    weather: ['Nhiệt độ ở ga'], forecast: ['Bảng giờ tàu'], system: ['Hàng lá'], network: ['Hàng lá'], disks: ['Hàng lá'], battery: ['Chồng lá'], peripherals: ['Bảng thiết bị'],
    countdown: ['Ba lá lớn'], year: ['Năm mươi hai tuần'], pomodoro: ['Giờ tàu chạy'], compass: ['Tám hướng'], text: ['Lá lớn', 'Chữ thường'], quote: ['Bảng thông báo'], note: ['Vé giấy'], todo: ['Bảng khởi hành'], habit: ['Bảy lá'], image: ['Ảnh hai lá'], status: ['Đèn và lá'],
  },
})
