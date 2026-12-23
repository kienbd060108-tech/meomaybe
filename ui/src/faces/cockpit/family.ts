import { family } from '../kit/family'
export default family({
  name: 'Buồng lái', note: 'Vạch chia, vòng ngắm và đường dẫn bám vào số liệu thật', fonts: ['Saira', 'Chakra Petch'],
  load: () => import('./index'),
  kinds: {
    clock: ['Thước phút', 'Vòng chân trời', 'Băng giờ'], date: ['Ngày rộng'], month: ['Lưới tuần'], lunar: ['Quỹ đạo'], worldclock: ['Một thước ba nơi'],
    media: ['Khung ngắm', 'Dòng gọn'], vinyl: ['Vòng quét'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Trục đối xứng', 'Vòng sóng'],
    weather: ['Đường nhiệt'], forecast: ['Khoảng nhiệt'], system: ['Vệt đo'], network: ['Vệt đo'], disks: ['Thước đo'], battery: ['Thước đo'], peripherals: ['Đường dẫn'],
    countdown: ['Thước đếm'], year: ['Thước năm'], pomodoro: ['Vòng đếm'], compass: ['Băng hướng'], text: ['Chữ rộng', 'Chữ thường'], quote: ['Trích dẫn'], note: ['Ghi chú'], todo: ['Danh mục'], habit: ['Bảy vạch'], image: ['Khung ngắm'], status: ['Tín hiệu'],
  },
})
