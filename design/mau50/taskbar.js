// Thiết kế taskbar: Antigravity, theo đề bài của Claude
const TB=[
{
"n": "01",
"shape": "full",
"material": {
"kind": "tint",
"color": "#060910",
"color2": "#0d1422",
"opacity": 0.92
},
"radius": 0,
"rim": {
"style": "hairline",
"color": "#4da8e8",
"opacity": 0.55
},
"indicator": {
"style": "underline",
"color": "#ffd27a"
},
"icon": 16,
"ink": "#eaf2fc",
"texture": "none",
"why": "Dải đen chạy hết đáy hòa vào bóng đường chân trời thành phố bên dưới người chạy, chỉ giữ một sợi viền xanh mảnh bắt theo vệt sáng bình minh."
},
{
"n": "02",
"shape": "floating",
"material": {
"kind": "gradient",
"color": "#26131f",
"color2": "#4d1d2b",
"opacity": 0.84
},
"radius": 14,
"rim": {
"style": "glow",
"color": "#e83b54",
"opacity": 0.48
},
"indicator": {
"style": "glow",
"color": "#ff475f"
},
"icon": 16,
"ink": "#fde8ec",
"texture": "mist",
"why": "Thanh nổi chuyển từ tím than sang đỏ sẫm phủ làn khói mỏng ăn khớp đám bụi đỏ cuộn dưới chân ngọn đồi có bóng người ngồi."
},
{
"n": "03",
"shape": "rounded",
"material": {
"kind": "glass",
"color": "#14233e",
"color2": "#1d2f4d",
"opacity": 0.64
},
"radius": 12,
"rim": {
"style": "hairline",
"color": "#9dc8ea",
"opacity": 0.52
},
"indicator": {
"style": "dot",
"color": "#ffedc2"
},
"icon": 16,
"ink": "#eef5fd",
"texture": "water",
"why": "Kính mờ xanh thẫm mang vân mặt nước soi ngược đám mây đêm dưới chân tượng thánh giá, chấm sáng lấy đúng sắc mặt trời phía phải."
},
{
"n": "04",
"shape": "islands",
"material": {
"kind": "glass",
"color": "#14203b",
"color2": "#253161",
"opacity": 0.74
},
"radius": 16,
"rim": {
"style": "glow",
"color": "#5ef2d6",
"opacity": 0.55
},
"indicator": {
"style": "bar",
"color": "#5ef2d6"
},
"icon": 20,
"ink": "#eaf7ff",
"texture": "snow",
"why": "Các cụm đảo tách rời gợi những mảng băng tuyết nứt dưới tiền cảnh xanh thẫm, viền và vạch báo bắt ánh xanh ngọc của dải cực quang."
},
{
"n": "05",
"shape": "triple",
"material": {
"kind": "tint",
"color": "#14312b",
"color2": "#193a32",
"opacity": 0.88
},
"radius": 10,
"rim": {
"style": "hairline",
"color": "#5ec8f0",
"opacity": 0.46
},
"indicator": {
"style": "bar",
"color": "#5cd6ff"
},
"icon": 20,
"ink": "#e6f8f3",
"texture": "none",
"why": "Bố cục ba khối đồng điệu với ba ngọn tháp trắng đứng trên đồng cỏ xanh thẫm, còn vạch báo mượn sắc đèn xanh trên đỉnh tháp."
},
{
"n": "06",
"shape": "floating",
"material": {
"kind": "gradient",
"color": "#382650",
"color2": "#43295c",
"opacity": 0.82
},
"radius": 20,
"rim": {
"style": "brush",
"color": "#ffa082",
"opacity": 0.48
},
"indicator": {
"style": "dot",
"color": "#ffa684"
},
"icon": 20,
"ink": "#fff0f6",
"texture": "none",
"why": "Thanh nổi màu tím chạng vạng trùng sắc thảm hoa dưới chân cô gái và chú mèo, viền cọ mềm ánh cam hồng lấy từ khối mây tích sáng nắng."
},
{
"n": "07",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#0b0c0e",
"color2": "#1c1e22",
"opacity": 0.94
},
"radius": 2,
"rim": {
"style": "notched",
"color": "#cfd3db",
"opacity": 0.62
},
"indicator": {
"style": "bar",
"color": "#f4f6f9"
},
"icon": 16,
"ink": "#f5f6f8",
"texture": "brushed-metal",
"why": "Góc vát sắc cạnh cùng khía viền bạc trên nền đen mực mô phỏng lưỡi kiếm khắc chữ Hán và chuôi thép chéo góc đáy phải."
},
{
"n": "08",
"shape": "rounded",
"material": {
"kind": "gradient",
"color": "#8e8774",
"color2": "#bd9c68",
"opacity": 0.9
},
"radius": 10,
"rim": {
"style": "brush",
"color": "#f7ebd2",
"opacity": 0.55
},
"indicator": {
"style": "dot",
"color": "#febf4d"
},
"icon": 24,
"ink": "#14181a",
"texture": "asphalt",
"why": "Sắc xám đất pha vàng cỏ khô hòa vào lề đường nhựa dưới bánh chiếc Skyline trắng trước núi Phú Sĩ, nét viền cọ giữ đúng chất tranh poster."
},
{
"n": "09",
"shape": "bevel",
"material": {
"kind": "gradient",
"color": "#4f1512",
"color2": "#21272e",
"opacity": 0.88
},
"radius": 4,
"rim": {
"style": "glow",
"color": "#ff4d07",
"opacity": 0.68
},
"indicator": {
"style": "glow",
"color": "#ff4d07"
},
"icon": 24,
"ink": "#f8f3f0",
"texture": "asphalt",
"why": "Mặt nhựa đường ướt chuyển từ vệt phản chiếu đỏ rực bên trái sang xám lạnh bên phải dưới gầm chiếc GT-R, mép vát hắt đúng ánh neon đỏ."
},
{
"n": "10",
"shape": "full",
"material": {
"kind": "tint",
"color": "#060e1a",
"color2": "#0b0a14",
"opacity": 0.9
},
"radius": 0,
"rim": {
"style": "glow",
"color": "#ff0f4b",
"opacity": 0.65
},
"indicator": {
"style": "bar",
"color": "#ff1750"
},
"icon": 20,
"ink": "#f2f6ff",
"texture": "water",
"why": "Thanh trải kín mặt nước tối đen dưới bóng xe thể thao, đường phát sáng đỏ thẫm chạy dọc mép trên như bóng vầng mặt trời đỏ loang dưới gầm."
},
{
"n": "11",
"shape": "islands",
"material": {
"kind": "tint",
"color": "#1c2426",
"color2": "#232c2f",
"opacity": 0.92
},
"radius": 16,
"rim": {
"style": "hairline",
"color": "#ff7322",
"opacity": 0.48
},
"indicator": {
"style": "dot",
"color": "#ff7322"
},
"icon": 24,
"ink": "#edf3f5",
"texture": "asphalt",
"why": "Bốn cụm đảo tối xám đặt trên mặt đường nhựa đêm dưới biển số DEVEL 88, dùng chấm tròn cam đỏ nhắc thẳng đến bốn vòng đèn hậu."
},
{
"n": "12",
"shape": "full",
"material": {
"kind": "gradient",
"color": "#2a2722",
"color2": "#332c24",
"opacity": 0.92
},
"radius": 0,
"rim": {
"style": "notched",
"color": "#d9ae72",
"opacity": 0.45
},
"indicator": {
"style": "underline",
"color": "#ec723f"
},
"icon": 20,
"ink": "#f6f0e6",
"texture": "asphalt",
"why": "Dải nhựa đường nâu trầm chạy xuyên suốt đáy như mặt đường trong hầm xe, khía viền gợi nhịp dãy đèn trần và vạch báo cam lấy từ đèn hậu."
},
{
"n": "13",
"shape": "floating",
"material": {
"kind": "glass",
"color": "#041624",
"color2": "#0c2536",
"opacity": 0.78
},
"radius": 14,
"rim": {
"style": "brush",
"color": "#cfe5f2",
"opacity": 0.48
},
"indicator": {
"style": "bar",
"color": "#fe842e"
},
"icon": 20,
"ink": "#eef7fc",
"texture": "asphalt",
"why": "Thanh kính xanh đen ôm sát mặt sân nhựa in vệt lốp của chiếc xe drift, nét viền cọ trắng mờ mượn từ cuộn khói lốp phía sau đuôi xe."
},
{
"n": "14",
"shape": "triple",
"material": {
"kind": "gradient",
"color": "#3d2052",
"color2": "#1f173e",
"opacity": 0.86
},
"radius": 12,
"rim": {
"style": "glow",
"color": "#e05688",
"opacity": 0.55
},
"indicator": {
"style": "underline",
"color": "#f06896"
},
"icon": 24,
"ink": "#f9f0fd",
"texture": "asphalt",
"why": "Ba đoạn thanh tím chuyển xanh đậm ăn theo vệt nhựa đường ướt phản chiếu ráng chiều dưới gầm chiếc GT-R trắng."
},
{
"n": "15",
"shape": "bevel",
"material": {
"kind": "glass",
"color": "#14120a",
"color2": "#21180e",
"opacity": 0.86
},
"radius": 4,
"rim": {
"style": "glow",
"color": "#ff7ad2",
"opacity": 0.62
},
"indicator": {
"style": "glow",
"color": "#ff8cd6"
},
"icon": 20,
"ink": "#faf5ea",
"texture": "glass-pane",
"why": "Góc vát tối màu kính xe đậu giữa hẻm cao ốc cyberpunk, ánh viền hồng neon hắt thẳng từ các hộp đèn dọc trên mặt tòa nhà."
},
{
"n": "16",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#333842",
"color2": "#414751",
"opacity": 0.93
},
"radius": 2,
"rim": {
"style": "hairline",
"color": "#9ca5b2",
"opacity": 0.52
},
"indicator": {
"style": "bar",
"color": "#f5ebd0"
},
"icon": 16,
"ink": "#f1f4f8",
"texture": "concrete",
"why": "Khối vát xám lạnh mang chất bê tông đồng bộ với dãy công trình nguyên khối ở mép dưới, vạch báo vàng ngà lấy từ nắng hắt lên đỉnh tháp giữa."
},
{
"n": "17",
"shape": "full",
"material": {
"kind": "gradient",
"color": "#131e16",
"color2": "#063144",
"opacity": 0.9
},
"radius": 0,
"rim": {
"style": "hairline",
"color": "#26c4e0",
"opacity": 0.5
},
"indicator": {
"style": "dot",
"color": "#22bfde"
},
"icon": 16,
"ink": "#e6f8fb",
"texture": "concrete",
"why": "Dải bê tông tối chuyển từ rêu xám sang xanh lam hắt sáng giống nền căn phòng bỏ hoang dưới ô cửa vỡ, chấm cyan khớp luồng đèn tàu bay ngoài trời."
},
{
"n": "18",
"shape": "rounded",
"material": {
"kind": "tint",
"color": "#181811",
"color2": "#201f15",
"opacity": 0.92
},
"radius": 10,
"rim": {
"style": "notched",
"color": "#fba900",
"opacity": 0.6
},
"indicator": {
"style": "bar",
"color": "#fba900"
},
"icon": 20,
"ink": "#f8f5e6",
"texture": "asphalt",
"why": "Bo tròn nhẹ theo đường cong làn xe tối trong hầm, rãnh khía và vạch báo vàng rực đồng điệu với tấm bảng quảng cáo sáng trên vách hầm."
},
{
"n": "19",
"shape": "islands",
"material": {
"kind": "glass",
"color": "#161515",
"color2": "#24171c",
"opacity": 0.74
},
"radius": 18,
"rim": {
"style": "glow",
"color": "#ff7ab8",
"opacity": 0.65
},
"indicator": {
"style": "glow",
"color": "#ff7ab8"
},
"icon": 20,
"ink": "#fdf0f6",
"texture": "water",
"why": "Các đảo kính tối mang vân nước nằm trên mặt hồ tròn quanh gốc đào neon, viền hồng phát sáng như bóng hoa đổ xuống làn nước đêm."
},
{
"n": "20",
"shape": "rounded",
"material": {
"kind": "glass",
"color": "#343e3d",
"color2": "#43494f",
"opacity": 0.78
},
"radius": 12,
"rim": {
"style": "none",
"color": "#3b4443",
"opacity": 0.0
},
"indicator": {
"style": "glow",
"color": "#ebb12a"
},
"icon": 16,
"ink": "#f2f6f5",
"texture": "mist",
"why": "Kính xám rêu không viền phủ lớp sương mờ tan vào chân cỏ mù mịt, chỉ nổi điểm sáng vàng hổ phách từ cụm đèn pha xe địa hình."
},
{
"n": "21",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#0a1114",
"color2": "#171416",
"opacity": 0.94
},
"radius": 2,
"rim": {
"style": "brush",
"color": "#c40011",
"opacity": 0.62
},
"indicator": {
"style": "dot",
"color": "#fffdf5"
},
"icon": 20,
"ink": "#f5ecea",
"texture": "stone",
"why": "Bệ đá tối cắt vát như mỏm đá dưới chân quỷ tướng giáp đen, nét viền cọ đỏ máu và chấm trắng sáng lấy từ vầng trăng tròn sau lưng."
},
{
"n": "22",
"shape": "floating",
"material": {
"kind": "gradient",
"color": "#281b54",
"color2": "#1a133d",
"opacity": 0.85
},
"radius": 18,
"rim": {
"style": "glow",
"color": "#fe00da",
"opacity": 0.65
},
"indicator": {
"style": "glow",
"color": "#ff2ae0"
},
"icon": 20,
"ink": "#faedff",
"texture": "stone",
"why": "Thanh đá tím thẫm nổi trên mặt đất hẻm núi có vệt sáng chạy dọc vào vòm đá, phát sáng hồng rực theo đĩa mặt trời tím khổng lồ."
},
{
"n": "23",
"shape": "floating",
"material": {
"kind": "gradient",
"color": "#2c4028",
"color2": "#425c39",
"opacity": 0.86
},
"radius": 20,
"rim": {
"style": "hairline",
"color": "#e5f0be",
"opacity": 0.48
},
"indicator": {
"style": "dot",
"color": "#f8fcc8"
},
"icon": 20,
"ink": "#f6faee",
"texture": "none",
"why": "Thanh bo tròn xanh cỏ sẫm chuyển sáng sang phải như triền đồi dưới chân lữ khách đội nón, chấm vàng kem gợi nắng chiếu trên mây hạ."
},
{
"n": "24",
"shape": "triple",
"material": {
"kind": "tint",
"color": "#8194a9",
"color2": "#8a9eb3",
"opacity": 0.9
},
"radius": 6,
"rim": {
"style": "none",
"color": "#8194a9",
"opacity": 0.0
},
"indicator": {
"style": "bar",
"color": "#ffffff"
},
"icon": 16,
"ink": "#0d1a29",
"texture": "concrete",
"why": "Ba mảng bê tông xanh xám phẳng không viền lặp nhịp ban công tòa nhà trắng trong bóng râm, dùng vạch trắng thuần như nắng gắt trên tường."
},
{
"n": "25",
"shape": "floating",
"material": {
"kind": "glass",
"color": "#1e2e3d",
"color2": "#252b36",
"opacity": 0.74
},
"radius": 16,
"rim": {
"style": "brush",
"color": "#e7b67e",
"opacity": 0.48
},
"indicator": {
"style": "glow",
"color": "#f5be76"
},
"icon": 20,
"ink": "#fff7e8",
"texture": "water",
"why": "Thanh kính xanh hồ mang gợn nước đặt dưới con thuyền nhỏ giữa gốc cây cổ thụ và dãy nhà gỗ, ánh vàng ấm loang từ đèn lồng ven bờ."
},
{
"n": "26",
"shape": "full",
"material": {
"kind": "tint",
"color": "#2f301b",
"color2": "#3e3a28",
"opacity": 0.91
},
"radius": 0,
"rim": {
"style": "brush",
"color": "#9c9478",
"opacity": 0.42
},
"indicator": {
"style": "underline",
"color": "#d9d3c3"
},
"icon": 16,
"ink": "#f2efe4",
"texture": "none",
"why": "Thanh phẳng màu rêu đất sẫm hòa vào bãi cỏ ẩm và lối mòn trước căn nhà tranh dưới chân ba tháp nguội, vạch báo xám bạc theo ánh mây đục."
},
{
"n": "27",
"shape": "islands",
"material": {
"kind": "gradient",
"color": "#182b12",
"color2": "#2c421c",
"opacity": 0.88
},
"radius": 14,
"rim": {
"style": "notched",
"color": "#64d4f5",
"opacity": 0.52
},
"indicator": {
"style": "bar",
"color": "#1bc4ff"
},
"icon": 20,
"ink": "#effbe9",
"texture": "none",
"why": "Các cụm đảo xanh lá đậm nối khoảng đất giữa hai nhà thám hiểm, khía viền và vạch báo xanh dương sáng nhắc đến mạch cổ ngữ trên cột đá giữa trời."
},
{
"n": "28",
"shape": "floating",
"material": {
"kind": "clear",
"color": "#0b1a34",
"color2": "#11254a",
"opacity": 0.38
},
"radius": 22,
"rim": {
"style": "glow",
"color": "#4ab8ff",
"opacity": 0.52
},
"indicator": {
"style": "dot",
"color": "#8ce0ff"
},
"icon": 16,
"ink": "#ecf7ff",
"texture": "none",
"why": "Lớp nền gần trong suốt màu xanh chàm để lộ gợn đồi đêm dưới bóng cô gái, chấm sáng nhỏ li ti gợi sao băng và chòm sao trên vòm trời."
},
{
"n": "29",
"shape": "triple",
"material": {
"kind": "glass",
"color": "#205563",
"color2": "#286575",
"opacity": 0.8
},
"radius": 14,
"rim": {
"style": "brush",
"color": "#9ee8f2",
"opacity": 0.5
},
"indicator": {
"style": "dot",
"color": "#e6fcff"
},
"icon": 16,
"ink": "#f2feff",
"texture": "snow",
"why": "Ba phần thanh kính xanh ngọc phủ tuyết nằm giữa các khoảng trống thân bạch dương, chấm trắng băng lấy từ ánh sáng sau bóng rồng trên đỉnh núi."
},
{
"n": "30",
"shape": "triple",
"material": {
"kind": "tint",
"color": "#050507",
"color2": "#0e0f12",
"opacity": 0.96
},
"radius": 0,
"rim": {
"style": "notched",
"color": "#969aa3",
"opacity": 0.5
},
"indicator": {
"style": "bar",
"color": "#f0f1f5"
},
"icon": 16,
"ink": "#eceef2",
"texture": "none",
"why": "Ba phân đoạn đen tuyền góc vuông phản chiếu bố cục ba ô kính vòm nhà thờ đơn sắc, khía viền và vạch trắng gợi tia sáng xuyên hoa văn kính."
},
{
"n": "31",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#0d1115",
"color2": "#161c22",
"opacity": 0.92
},
"radius": 4,
"rim": {
"style": "notched",
"color": "#7b91a6",
"opacity": 0.5
},
"indicator": {
"style": "underline",
"color": "#cde3f5"
},
"icon": 20,
"ink": "#e8f0f7",
"texture": "stone",
"why": "Góc vát đá sẫm với vết khía thép lạnh ăn vào đống đổ nát dưới cây cầu sập, vạch báo trắng xanh bắt ánh trăng bão sau vòng quay gãy."
},
{
"n": "32",
"shape": "rounded",
"material": {
"kind": "gradient",
"color": "#9a9b9d",
"color2": "#aeafb1",
"opacity": 0.88
},
"radius": 14,
"rim": {
"style": "none",
"color": "#959596",
"opacity": 0.0
},
"indicator": {
"style": "glow",
"color": "#ffffff"
},
"icon": 16,
"ink": "#141518",
"texture": "stone",
"why": "Thanh bo tròn xám đá không viền hòa liền vào lớp mây xám ôm lấy chân bức tượng thiên thần điêu khắc, chỉ để vầng sáng trắng tán xạ nhẹ."
},
{
"n": "33",
"shape": "rounded",
"material": {
"kind": "gradient",
"color": "#2f272c",
"color2": "#4e332e",
"opacity": 0.9
},
"radius": 8,
"rim": {
"style": "brush",
"color": "#f09652",
"opacity": 0.56
},
"indicator": {
"style": "glow",
"color": "#f78836"
},
"icon": 20,
"ink": "#fff3e6",
"texture": "wood",
"why": "Vân gỗ nâu trầm pha ánh đỏ ấm bắt màu vách nhà machiya phố Gion hai bên con hẻm, điểm báo sáng cam hệt ngọn đèn đường trước chùa năm tầng."
},
{
"n": "34",
"shape": "full",
"material": {
"kind": "tint",
"color": "#4f382b",
"color2": "#5e4232",
"opacity": 0.88
},
"radius": 0,
"rim": {
"style": "hairline",
"color": "#e5bb78",
"opacity": 0.48
},
"indicator": {
"style": "underline",
"color": "#f8d190"
},
"icon": 24,
"ink": "#fff5e2",
"texture": "snow",
"why": "Dải nâu hổ phách phủ tuyết kéo suốt đáy như lề dưới khung băng VHS có chữ SP và 00:00:15, vạch vàng lấy đúng sắc đèn đường mùa đông."
},
{
"n": "35",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#2b221b",
"color2": "#36281d",
"opacity": 0.92
},
"radius": 4,
"rim": {
"style": "hairline",
"color": "#b87c52",
"opacity": 0.45
},
"indicator": {
"style": "dot",
"color": "#fc2818"
},
"icon": 20,
"ink": "#f7ede3",
"texture": "brick",
"why": "Góc vát màu nâu gạch tối ăn khớp bức tường gạch vỉa hè bên phải con phố đêm, chấm đỏ rực bắt theo cụm đèn hậu chiếc xe cơ bắp đang chạy xa."
},
{
"n": "36",
"shape": "islands",
"material": {
"kind": "glass",
"color": "#0d1716",
"color2": "#191913",
"opacity": 0.82
},
"radius": 12,
"rim": {
"style": "glow",
"color": "#fb9215",
"opacity": 0.56
},
"indicator": {
"style": "glow",
"color": "#fb9215"
},
"icon": 20,
"ink": "#f2f7f4",
"texture": "asphalt",
"why": "Các đảo kính tối màu nhựa đường ướt góc tiệm giặt tự động ban đêm, viền và điểm báo cam rực hắt ra từ máy bán nước và biển hiệu góc phố."
},
{
"n": "37",
"shape": "triple",
"material": {
"kind": "gradient",
"color": "#58536d",
"color2": "#6d5a64",
"opacity": 0.9
},
"radius": 8,
"rim": {
"style": "notched",
"color": "#f7dfd0",
"opacity": 0.56
},
"indicator": {
"style": "underline",
"color": "#ffc355"
},
"icon": 20,
"ink": "#fff8f2",
"texture": "asphalt",
"why": "Ba đoạn thanh tím tro pha hồng đất gợi nhịp vạch trắng qua đường trên mặt nhựa chiều tà, gạch chân vàng cam hứng thẳng ánh nắng hoàng hôn."
},
{
"n": "38",
"shape": "full",
"material": {
"kind": "gradient",
"color": "#b3c6de",
"color2": "#92b2d8",
"opacity": 0.9
},
"radius": 0,
"rim": {
"style": "hairline",
"color": "#ffffff",
"opacity": 0.65
},
"indicator": {
"style": "bar",
"color": "#267ae0"
},
"icon": 20,
"ink": "#0d1c33",
"texture": "asphalt",
"why": "Thanh trải kín mặt đường nhựa phủ bóng xanh mát dưới khu phố ngày nắng, sợi viền trắng mảnh nhắc vạch kẻ đường và dây điện trên nền trời."
},
{
"n": "39",
"shape": "floating",
"material": {
"kind": "tint",
"color": "#91acc6",
"color2": "#9fb6cd",
"opacity": 0.9
},
"radius": 16,
"rim": {
"style": "hairline",
"color": "#ffffff",
"opacity": 0.65
},
"indicator": {
"style": "dot",
"color": "#ff9e42"
},
"icon": 20,
"ink": "#0e2138",
"texture": "concrete",
"why": "Thanh nổi xanh nhạt vân bê tông hòa với vỉa hè sáng nắng trước quán Lani Cafe, chấm cam ấm gợi ánh nắng trưa rọi lên mái ngói ven biển."
},
{
"n": "40",
"shape": "rounded",
"material": {
"kind": "clear",
"color": "#0c172e",
"color2": "#182545",
"opacity": 0.42
},
"radius": 20,
"rim": {
"style": "glow",
"color": "#cfe4f9",
"opacity": 0.68
},
"indicator": {
"style": "underline",
"color": "#e4f2ff"
},
"icon": 16,
"ink": "#eef5ff",
"texture": "none",
"why": "Thanh bo cong gần trong suốt màu xanh vũ trụ nằm sát cung sáng trắng xanh ở đáy quả cầu, giữ viền phát sáng mảnh như khí quyển hành tinh."
},
{
"n": "41",
"shape": "floating",
"material": {
"kind": "glass",
"color": "#0b0c0e",
"color2": "#1d1f24",
"opacity": 0.7
},
"radius": 24,
"rim": {
"style": "hairline",
"color": "#dce0e8",
"opacity": 0.56
},
"indicator": {
"style": "bar",
"color": "#f5f7fa"
},
"icon": 16,
"ink": "#f5f7fa",
"texture": "brushed-metal",
"why": "Thanh nổi bo tròn tối đa phủ ánh kim xước mịn trên nền đen tuyền, phản chiếu đúng độ bóng sắc lạnh của dải bạc lỏng uốn lượn."
},
{
"n": "42",
"shape": "full",
"material": {
"kind": "clear",
"color": "#060605",
"color2": "#12110e",
"opacity": 0.45
},
"radius": 0,
"rim": {
"style": "none",
"color": "#060605",
"opacity": 0.0
},
"indicator": {
"style": "dot",
"color": "#f4e9d8"
},
"icon": 16,
"ink": "#f2ece2",
"texture": "none",
"why": "Nền đen trong suốt không viền tan hẳn vào bóng núi đen kịt chiếm trọn mép dưới, chỉ chừa chấm sáng vàng nâu lấy từ quầng nắng sau dãy núi."
},
{
"n": "43",
"shape": "rounded",
"material": {
"kind": "gradient",
"color": "#070e17",
"color2": "#131922",
"opacity": 0.86
},
"radius": 16,
"rim": {
"style": "glow",
"color": "#f5b450",
"opacity": 0.52
},
"indicator": {
"style": "glow",
"color": "#fec05d"
},
"icon": 16,
"ink": "#fcf3e4",
"texture": "mist",
"why": "Thanh bo mềm xanh đen phủ chất mây sương nằm gọn trong biển mây tối, đường viền hắt sáng vàng cam đón đúng tia nắng mặt trời mọc trên đường chân trời."
},
{
"n": "44",
"shape": "islands",
"material": {
"kind": "glass",
"color": "#5292a0",
"color2": "#5ba0b2",
"opacity": 0.82
},
"radius": 16,
"rim": {
"style": "hairline",
"color": "#ffe1b8",
"opacity": 0.55
},
"indicator": {
"style": "underline",
"color": "#ffaf52"
},
"icon": 20,
"ink": "#07161d",
"texture": "water",
"why": "Các cụm đảo kính xanh ngọc mang vân nước đặt ngay trên bóng núi Phú Sĩ soi xuống mặt hồ phẳng, gạch chân vàng cam lấy từ nắng bình minh trên đỉnh tuyết."
},
{
"n": "45",
"shape": "triple",
"material": {
"kind": "glass",
"color": "#2c4a8d",
"color2": "#355394",
"opacity": 0.8
},
"radius": 12,
"rim": {
"style": "hairline",
"color": "#d4a6c2",
"opacity": 0.52
},
"indicator": {
"style": "dot",
"color": "#f0a6be"
},
"icon": 16,
"ink": "#f2f6ff",
"texture": "snow",
"why": "Ba khối kính xanh lam đậm vân tuyết ăn khớp thung lũng tuyết chạng vạng bên cạnh cột điện góc trái, điểm báo hồng phấn mượn ánh trời hoàng hôn."
},
{
"n": "46",
"shape": "islands",
"material": {
"kind": "tint",
"color": "#0d1a1b",
"color2": "#132325",
"opacity": 0.9
},
"radius": 14,
"rim": {
"style": "none",
"color": "#0d1a1b",
"opacity": 0.0
},
"indicator": {
"style": "dot",
"color": "#f7b138"
},
"icon": 16,
"ink": "#f7f3e6",
"texture": "none",
"why": "Các đảo nhỏ không viền xanh đen hòa vào sườn đồi tối phía dưới thành phố cảng, chấm báo vàng rực lặp lại những cụm đèn phố lấp lánh dưới chân núi Phú Sĩ."
},
{
"n": "47",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#9b988f",
"color2": "#a6a39a",
"opacity": 0.9
},
"radius": 6,
"rim": {
"style": "none",
"color": "#9b988f",
"opacity": 0.0
},
"indicator": {
"style": "bar",
"color": "#f28e3d"
},
"icon": 20,
"ink": "#161614",
"texture": "snow",
"why": "Thanh vát nhẹ màu tuyết xám ấm không viền áp phẳng lên sườn tuyết trước rặng thông, vạch cam lửa bắt đúng mảng nắng hoàng hôn rọi đỏ vách núi đá."
},
{
"n": "48",
"shape": "bevel",
"material": {
"kind": "tint",
"color": "#f5cc90",
"color2": "#fcd499",
"opacity": 0.94
},
"radius": 4,
"rim": {
"style": "brush",
"color": "#db5a39",
"opacity": 0.65
},
"indicator": {
"style": "bar",
"color": "#ff6a3d"
},
"icon": 24,
"ink": "#1b2228",
"texture": "paper",
"why": "Thanh vát vàng kem vân giấy in khớp hoàn toàn với nền cát phẳng chân poster tên lửa thập niên 60, viền cọ và vạch báo cam san hô lấy từ ngọn lửa phóng."
},
{
"n": "49",
"shape": "islands",
"material": {
"kind": "clear",
"color": "#041430",
"color2": "#082047",
"opacity": 0.46
},
"radius": 20,
"rim": {
"style": "glow",
"color": "#26c6ff",
"opacity": 0.56
},
"indicator": {
"style": "dot",
"color": "#45d4ff"
},
"icon": 20,
"ink": "#ebf7ff",
"texture": "none",
"why": "Các cụm đảo nổi rời trong suốt trên nền không gian xanh thẫm gợi nhịp tám hành tinh trôi quanh phi hành gia, ánh viền và chấm xanh bắt tinh vân bên dưới."
},
{
"n": "50",
"shape": "triple",
"material": {
"kind": "glass",
"color": "#161822",
"color2": "#242634",
"opacity": 0.74
},
"radius": 18,
"rim": {
"style": "glow",
"color": "#f2e07c",
"opacity": 0.56
},
"indicator": {
"style": "underline",
"color": "#f1f07c"
},
"icon": 16,
"ink": "#f7f4eb",
"texture": "none",
"why": "Ba mảng kính tối màu vũ trụ tách nhịp dưới hành tinh hồng nghiêng, viền phát sáng và vạch vàng nhạt lặp sắc rực của vành đai bao quanh."
}
];
