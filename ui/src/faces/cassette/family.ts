import { family } from '../kit/family'
export default family({
  name: 'Băng cát-xét', note: 'Băng từ, bìa đĩa, kim VU và chữ viết tay trên giấy', fonts: ['Shantell Sans', 'Podkova'],
  load: () => import('./index'),
  kinds: {
    clock: ['Cuộn băng', 'Hai kim VU', 'Băng keo giấy'], date: ['Bìa J-card'], month: ['Tờ ruột băng'], lunar: ['Đĩa trăng'], worldclock: ['Ba gáy băng'],
    media: ['Cuộn băng', 'Bìa J-card'], vinyl: ['Đĩa trong bìa'], lyrics: ['Một dòng', 'Xếp dòng'], visualizer: ['Cặp kim VU'],
    weather: ['Nhãn dán'], forecast: ['Danh sách bài'], system: ['Kim VU'], network: ['Kim VU'], disks: ['Cuộn phim từ'], battery: ['Pin tiểu'], peripherals: ['Gáy băng'],
    countdown: ['Tem tròn'], year: ['Máy băng cối'], pomodoro: ['Mặt A, mặt B'], compass: ['Cần đĩa than'], text: ['Chữ cắt dán', 'Chữ thường'], quote: ['Giấy xé'], note: ['Giấy kẻ'], todo: ['Danh sách bài'], habit: ['Bảy nhãn sao'], image: ['Ảnh lấy ngay'], status: ['Nhãn dập nổi'],
  },
})
