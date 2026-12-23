#!/usr/bin/env python3
"""docs/research/windhawk-themes.json + the hand mapping below -> data/windhawk.json (community group only; fusions live in data/windhawk-fusion.json)."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = {t['id']: t for t in json.loads((root/'docs/research/windhawk-themes.json').read_text())}
# id: shape, height, radius, gap, hug, align, material(kind,color,color2,opacity), rim(style,color,color2,width,opacity), indicator(style,color), hide, native[], missing[]
D, L = '#1c1c1e', '#f3f3f3'
G = ('gradient', '#808080', '#404040', 1, .31)
N = ('none', '#ffffff', '#ffffff', 1, 0)
S = ('system', '#ffffff')
nut, thenut, bay, anh, khay, hover = 'Nền riêng cho từng nút', 'Nền bong bóng riêng cho từng nút', 'Bay ra khỏi mép với hiệu ứng XAML', 'Họa tiết ảnh trên từng nút', 'Nền khay riêng khác nền dock', 'Hiệu ứng rê chuột của Windows 11'
M = {
'21996taskbar': ('full',48,0,0,0,'center',('acrylic','#2b2b2b','#2b2b2b',.5),N,S,[],['Nền Acrylic mờ một nửa','Bỏ đường viền trên'],[hover]),
'aeris': ('full',48,0,0,0,'center',('acrylic',D,D,.45),('hairline','#ffffff','#ffffff',1,.05),('none','#ffffff'),[],['Nền Acrylic liền dải','Viền trên rất nhạt'],['Ẩn vạch app đang chạy']),
'blob': ('full',48,0,0,0,'center',('clear',D,D,0),N,('glow','#8ab4ff'),[],['Nền trong suốt','Đốm sáng dưới app đang mở'],[thenut]),
'borderless': ('floating',50,6,2,1,'center',('glass',D,D,.5),N,S,[],['Dock ôm vừa icon','Bo góc 6','Bỏ viền'],['Bỏ bóng của cửa sổ phụ']),
'bottomdensy': ('full',40,0,0,0,'left',('clear',D,D,0),N,('bar','#ffffff'),[],['Nền trong suốt','Icon sát trái'],['Dồn khít khoảng cách icon']),
'bubbles': ('islands',48,20,4,1,'center',('tint','#202020','#202020',.92),('hairline','#9a9a9a','#9a9a9a',2,.6),S,[],['Từng cụm bo tròn 20','Viền dày 2'],[thenut]),
'cleanslate': ('full',48,0,0,0,'left',('acrylic','#0a4a86','#0a4a86',.4),N,S,['weather'],['Nền theo màu nhấn','Icon sát trái','Ẩn thời tiết'],[khay]),
'command-center': ('islands',46,6,3,1,'center',('acrylic','#1f2937','#1f2937',.6),N,('bar','#7dd3fc'),[],['Thanh trong suốt, từng cụm có nền riêng','Bo góc 6'],[nut,hover]),
'darkglassdock': ('islands',48,14,6,1,'center',('glass','#000000','#000000',.19),('gradient','#878787','#1c1c1c',1,.27),S,[],['Dock và khay tách rời','Kính đen 19%','Viền chuyển sắc'],[hover]),
'docklike': ('attached-top',48,8,0,1,'center',('acrylic','#ffffff','#ffffff',.8),('hairline','#000000','#000000',1,.12),S,[],['Dock dính mép, bo hai góc trên','Nền sáng 80%'],[khay]),
'fluentglass': ('floating',54,8,12,1,'center',('glass','#101010','#101010',.3),G,S,[],['Dock nổi cách mép 12','Bo góc 8','Viền chuyển sắc'],['Chỉnh bán kính mờ']),
'fluid': ('full',48,0,0,0,'center',('glass',D,D,.6),N,('bar','#a5b4fc'),[],['Vạch chỉ báo gọn'],[nut,hover]),
'frostedacrylic': ('floating',50,4,3,0,'center',('glass','#ffffff','#ffffff',.125),G,S,[],['Dải kính sương gần hết chiều ngang','Bo góc 4'],['Chỉnh bán kính mờ']),
'frostyglass': ('islands',50,10,4,1,'center',('glass','#1b1b1b','#1b1b1b',.3),G,S,[],['Dock và khay tách rời','Bo góc 10'],['Chỉnh bán kính mờ']),
'layermicaui': ('islands',46,10,3,1,'left',('acrylic','#2a2a2e','#2a2a2e',.6),('hairline','#ffffff','#ffffff',1,.08),('bar','#4cc2ff'),[],['Các khối tách rời sát trái','Bo góc 10'],['Chất liệu Mica']),
'liquidglass': ('islands',48,16,6,1,'center',('glass','#0c0c0c','#0c0c0c',.22),('gradient','#d0d0d0','#404040',1,.4),S,[],['Kính trong, viền sáng phía trên'],['Khúc xạ thấu kính']),
'liquidglass2': ('islands',50,22,6,1,'center',('glass','#090909','#090909',.1),('gradient','#e0e0e0','#707070',1,.45),('dot','#ffffff'),[],['Viên nang kính rất trong','Viền ánh sáng'],['Khúc xạ thấu kính','Tăng độ rực màu phía sau']),
'liquidminimal': ('islands',48,18,4,1,'center',('glass','#0b0c10','#0b0c10',.5),('gradient','#ffffff','#4cc2ff',1,.7),('glow','#4cc2ff'),[],['Kính đen 50%','Viền trắng sang màu nhấn','Bo góc 18'],[nut]),
'lucent': ('full',48,0,0,0,'center',('tint','#050507','#17181d',.92),N,('glow','#4cc2ff'),[],['Dải tối chuyển sắc','Quầng sáng dưới app'],['Quầng sáng theo từng nút']),
'lumipill': ('floating',48,24,5,1,'center',('glass','#2a2a2e','#2a2a2e',.55),('gradient','#ffffff','#3a3a3a',1,.5),('dot','#ffffff'),[],['Một viên nang tự co theo số app','Viền sáng trên'],['Màn phụ chỉ có đồng hồ']),
'luminosity': ('floating',50,15,5,1,'center',('glass','#3a3a3a','#3a3a3a',.35),('hairline','#ffffff','#ffffff',1,.125),S,[],['Dock nổi bo góc 15'],['Lớp phủ độ sáng của Acrylic 11']),
'matter': ('islands',48,8,5,1,'center',('acrylic','#101012','#101012',.8),N,S,[],['Thanh trong suốt, cụm có nền Acrylic'],[nut]),
'minecraft-hotbar': ('bevel',56,0,8,1,'center',('tint','#8b8b8b','#373737',.95),('double','#ffffff','#373737',2,.8),('bar','#ffffff'),[],['Khối xám cạnh vuông, viền hai lớp'],['Ô vật phẩm theo từng nút',anh]),
'notchdock': ('attached-top',48,18,0,1,'center',('tint','#000000','#000000',1),N,('dot','#ffffff'),[],['Khối đen liền mép dưới','Khay cùng kiểu'],['Đường cong chữ S ở hai đầu']),
'os26-liquid-glass': ('floating',50,20,5,0,'center',('glass','#101010','#101010',.18),('gradient','#ffffff','#808080',1,.25),('dot','#ffffff'),[],['Dải kính nổi bo góc 20','Viền trắng 25%'],[anh]),
'one-ui-8-5': ('floating',52,25,5,0,'center',('glass','#101010','#101010',.18),('hairline','#ffffff','#ffffff',1,.25),('dot','#ffffff'),[],['Dải kính nổi bo góc 25'],[anh]),
'oversimplified-accentuated': ('full',48,0,0,0,'center',('acrylic','#000000','#000000',.6),N,('underline','#4cc2ff'),['task-view','search','weather'],['Nền đen mờ','Ẩn tìm kiếm, tác vụ, thời tiết','Vạch màu nhấn'],[hover]),
'pills': ('islands',46,23,4,1,'center',('glass','#26272b','#26272b',.6),N,('bar','#ffffff'),[],['Các viên nang tách rời'],['Mỗi nút một viên nang có nhãn']),
'plasma': ('full',44,0,0,0,'left',('glass','#2a2e32','#2a2e32',.8),('hairline','#ffffff','#ffffff',1,.1),('underline','#3daee9'),[],['Dải xám than của KDE Plasma','Vạch xanh Breeze'],['Ảnh chỉ báo tải từ mạng']),
'rosepine': ('full',48,0,0,0,'center',('clear','#191724','#191724',0),N,('dot','#ebbcba'),[],['Nền trong suốt','Chấm hồng Rosé Pine'],[khay]),
'simplytransparent': ('full',48,0,0,0,'center',('clear','#000000','#000000',0),N,S,[],['Nền trong suốt'],[]),
'squircle': ('full',48,0,0,0,'center',('clear','#000000','#000000',0),N,('dot','#ffffff'),[],['Nền trong suốt'],['Icon cắt góc squircle',khay]),
'sunvalley': ('full',40,0,0,0,'left',('acrylic','#1f1f1f','#1f1f1f',.6),('hairline','#ffffff','#ffffff',1,.12),('underline','#4cc2ff'),[],['Kiểu Windows 10, icon trái','Nền Acrylic'],[hover]),
'surface': ('islands',50,20,10,1,'center',('glass','#ffffff','#ffffff',.07),('hairline','#ffffff','#ffffff',1,.25),S,[],['Kính trắng 7%','Cách mép 10','Bo góc 20'],[khay]),
'taskbartostatusbar': ('full',30,0,0,0,'left',('tint','#000000','#000000',1),N,('none','#ffffff'),['search','task-view','weather','action-center','show-desktop'],['Thanh trạng thái đen, thấp','Chỉ còn khay và đồng hồ'],['Đồng hồ một dòng']),
'taskbarxii': ('islands',48,4,2,1,'center',('acrylic','#2b2b2b','#2b2b2b',.6),N,('bar','#4cc2ff'),[],['Dock giữa, khay tách rời','Bo góc 4'],[]),
'tintedglass': ('full',48,0,0,0,'center',('glass','#000000','#000000',.5),('hairline','#ffffff','#ffffff',1,.1),S,[],['Kính đen 50%','Viền trắng 10%'],['Chỉnh bán kính mờ']),
'translucenttaskbar': ('full',48,0,0,0,'center',('glass','#323232','#323232',.145),N,S,[],['Kính xám 14%'],['Kính cho cửa sổ phụ']),
'ultrawidefriendly': ('islands',46,10,3,1,'right',('tint','#2d2d2d','#2d2d2d',.95),N,S,[],['Hai khối gom về bên phải','Bo góc 10'],[]),
'winvista': ('full',34,0,0,0,'left',('glass','#1b2126','#b5b9bc',.7),('gradient','#ffffff','#1b2126',1,.6),('glow','#9fd8ff'),[],['Kính đen bóng của Vista','Icon trái, thanh thấp'],['Nút Start hình cầu']),
'winxp': ('full',34,0,0,0,'left',('tint','#245edb','#1941a5',1),('hairline','#8fb8ff','#8fb8ff',1,.9),('bar','#ffffff'),['search','task-view','weather'],['Dải xanh Luna chuyển sắc','Icon trái'],['Nút Start xanh lá','Font Tahoma trên nút']),
'windowglass': ('islands',50,25,4,1,'center',('glass','#2a2a2a','#2a2a2a',.55),G,S,[],['Khối kính bo góc 25'],['Bốn biến thể kính của tác giả']),
'windows7': ('full',42,0,0,0,'left',('glass','#3a6ea5','#8fb9e0',.45),('gradient','#ffffff','#2f5578',1,.7),('glow','#cfe8ff'),['search','task-view','weather'],['Kính Aero xanh','Icon trái'],['Nút Start hình cầu',anh]),
'xdark': ('islands',48,13,5,1,'center',('tint','#000000','#000000',1),N,('dot','#d8b25a'),[],['Khối đen tuyền bo góc 13','Chỉ báo vàng kim'],[]),
}
assert set(M) == set(src), set(M) ^ set(src)
KEYS = {'task-view': 'taskView', 'action-center': 'actionCenter', 'show-desktop': 'showDesktop'}
out = []
for id, (shape, h, r, gap, hug, align, mat, rim, ind, hide, native, missing) in M.items():
    bar = dict(enabled=True, shape=shape, height=h, radius=r, gap=gap, hug=bool(hug), align=align, centerStart=align == 'center',
        material=dict(kind=mat[0], color=mat[1], color2=mat[2], opacity=mat[3]),
        rim=dict(style=rim[0], color=rim[1], color2=rim[2], width=rim[3], opacity=rim[4]),
        indicator=dict(style='system' if ind[0] == 'none' else ind[0], color=ind[1]), hide={KEYS.get(k, k): True for k in hide})
    t = src[id]
    out.append(dict(author=t['author'], group='community', native=native, unsupported=missing,
        theme=dict(id='wh-' + id, name=t['name'], collection='Windhawk', author=t['author'], note='', builtIn=True, look=dict(taskbar=bar))))
fusion = root/'data/windhawk-fusion.json'
if fusion.exists(): out += json.loads(fusion.read_text())
(root/'data/windhawk.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(len(out))
