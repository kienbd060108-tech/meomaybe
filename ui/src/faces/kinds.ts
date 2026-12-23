/** Every widget kind: its Vietnamese name, what a new one starts with, and what the in-place panel lets you type. */
export interface Field { key: string; label: string; type: 'text' | 'long' | 'date' | 'image' | 'zones' | 'number' }
export interface Kind { id: string; name: string; props: Record<string, any>; fields: Field[] }
const kind = (id: string, name: string, props: Record<string, any> = {}, fields: Field[] = []): Kind => ({ id, name, props, fields })

export const KINDS: Kind[] = [
  kind('clock', 'Đồng hồ'),
  kind('worldclock', 'Đồng hồ thế giới', { zones: [{ city: 'Tokyo', tz: 'Asia/Tokyo' }, { city: 'Paris', tz: 'Europe/Paris' }, { city: 'New York', tz: 'America/New_York' }] }, [{ key: 'zones', label: 'Thành phố', type: 'zones' }]),
  kind('date', 'Ngày'),
  kind('month', 'Lịch tháng'),
  kind('lunar', 'Âm lịch'),
  kind('countdown', 'Đếm ngược', { target: '2027-02-06', name: 'Tết Nguyên đán' }, [{ key: 'name', label: 'Đếm tới', type: 'text' }, { key: 'target', label: 'Ngày', type: 'date' }]),
  kind('year', 'Tiến độ năm'),
  kind('media', 'Đang phát'),
  kind('vinyl', 'Đĩa nhạc'),
  kind('lyrics', 'Lời bài hát'),
  kind('visualizer', 'Sóng nhạc'),
  kind('weather', 'Thời tiết'),
  kind('forecast', 'Dự báo'),
  kind('system', 'Máy'),
  kind('network', 'Mạng'),
  kind('disks', 'Ổ đĩa'),
  kind('battery', 'Pin'),
  kind('peripherals', 'Chuột và bàn phím'),
  kind('text', 'Chữ tự do', { text: 'Chữ của bạn' }, [{ key: 'text', label: 'Chữ', type: 'long' }]),
  kind('image', 'Ảnh', { src: '', caption: '', size: 320 }, [{ key: 'src', label: 'Ảnh', type: 'image' }, { key: 'caption', label: 'Chú thích', type: 'text' }, { key: 'size', label: 'Cỡ ảnh', type: 'number' }]),
  kind('note', 'Ghi chú', { text: 'Nhớ mua sữa\nTrả sách thư viện trước thứ sáu' }, [{ key: 'text', label: 'Nội dung', type: 'long' }]),
  kind('todo', 'Việc cần làm', { items: [{ text: 'Nộp bài tập giải tích', done: true }, { text: 'Gọi cho mẹ', done: false }, { text: 'Dọn bàn học', done: false }] }),
  kind('habit', 'Thói quen', { name: 'Đọc sách', days: [] }, [{ key: 'name', label: 'Tên thói quen', type: 'text' }]),
  kind('pomodoro', 'Pomodoro', { work: 25, rest: 5, start: 0, left: 0, resting: false, round: 1 }, [{ key: 'work', label: 'Phút tập trung', type: 'number' }, { key: 'rest', label: 'Phút nghỉ', type: 'number' }]),
  kind('quote', 'Trích dẫn', { text: 'Đi chậm cũng được, miễn là đừng dừng lại.', by: 'Khổng Tử' }, [{ key: 'text', label: 'Câu', type: 'long' }, { key: 'by', label: 'Của ai', type: 'text' }]),
  kind('compass', 'La bàn mặt trời'),
  kind('dock', 'Dock ứng dụng', { items: [], size: 56 }, [{ key: 'size', label: 'Cỡ icon', type: 'number' }]),
  kind('controls', 'Bảng điều khiển', { parts: ['sound', 'mic', 'displays'] }),
  kind('coverflow', 'Bìa xếp lớp'),
  kind('status', 'Trạng thái', { text: 'Đang học bài' }, [{ key: 'text', label: 'Đang làm gì', type: 'text' }]),
]
export const kindOf = (id: string) => KINDS.find(k => k.id === id) ?? KINDS[0]
