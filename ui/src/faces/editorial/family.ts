import { family } from '../kit/family'
export default family({
  name: 'Tạp chí', note: 'Số khổng lồ và câu chữ, không đường kẻ, không khung', fonts: ['Imbue', 'Hanken Grotesk'],
  load: () => import('./index'),
  kinds: {
    clock: ['Giờ lớn', 'Câu giờ', 'Đậm và mảnh'], date: ['Số ngày', 'Câu ngày'], month: ['Trang lịch'], lunar: ['Trăng'], worldclock: ['Ba thành phố'],
    media: ['Tựa bài', 'Bìa lớn'], vinyl: ['Đĩa trong bìa'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Dãy núi'],
    weather: ['Câu thời tiết', 'Nhiệt độ lớn'], forecast: ['Năm ngày'], system: ['Đoạn văn', 'Ba con số'], network: ['Đoạn văn'], disks: ['Đoạn văn'], battery: ['Đoạn văn'], peripherals: ['Đoạn văn'],
    countdown: ['Con số'], year: ['Con số'], pomodoro: ['Con số'], compass: ['Hướng nắng'], text: ['Chữ lớn', 'Chữ thường'], quote: ['Trích lớn'], note: ['Ghi chép'], todo: ['Danh sách'], habit: ['Chuỗi ngày'], image: ['Ảnh in'], status: ['Dòng trạng thái'],
  },
})
