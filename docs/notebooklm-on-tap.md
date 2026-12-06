# Prompt ôn tập trọng tâm trên NotebookLM

Cách dùng: tạo notebook mới, thêm nguồn là giáo trình `BAI GIANG LSĐ 2021.pdf` (và các file đề nếu có), rồi dán lần lượt các prompt dưới đây. Phần "Nhóm kiến thức" lấy từ thống kê câu làm sai của bạn.

## 1. Prompt tổng (dán đầu tiên)

```
Bạn là gia sư môn Lịch sử Đảng Cộng sản Việt Nam. CHỈ dựa vào các nguồn đã tải lên, không dùng kiến thức ngoài; nếu nguồn không nói rõ thì nói "nguồn không nêu". Tôi sẽ đưa các nhóm kiến thức mình hay làm sai trong trắc nghiệm. Với mỗi nhóm, hãy:
1) Tóm tắt kiến thức cốt lõi trong tối đa 10 gạch đầu dòng (mốc thời gian, tên văn kiện/hội nghị, địa điểm, nhân vật, số liệu), kèm trích dẫn nguồn.
2) Lập bảng so sánh những khái niệm dễ nhầm với nhau (ví dụ Cương lĩnh 2/1930 vs Luận cương 10/1930).
3) Đưa 1-2 mẹo nhớ ngắn.
4) Ra 5 câu trắc nghiệm 4 đáp án có độ khó giống đề thi, đáp án đặt ở cuối kèm giải thích vì sao các đáp án còn lại sai.
Trả lời ngắn gọn, ưu tiên bảng và gạch đầu dòng.
```

## 2. Danh sách nhóm kiến thức sai (xếp theo số câu sai giảm dần trong từng chương)

### Chương 1 (1930-1945)

- **Phong trào dân chủ 1936-1939 và chủ trương của Đảng** (20 câu sai) — nhầm thường gặp: Đáp án chọn lệch về hướng chiến lược 1930 (độc lập dân tộc, bạo lực, giành chính quyền, đế quốc và phong kiến) trong khi 1936-39 chỉ đòi dân chủ, hợp pháp; lẫn tên mặt trận (Việt Minh 1941, Dân tộc thống nhất 1939); nhầm 'tập dượt thứ hai' với 'thứ nhất'.
- **Chính sách thực dân Pháp, giai cấp và đặc điểm giai cấp công nhân VN** (11 câu sai) — nhầm thường gặp: Nhầm giữa các mốc 1925 và 1930 (tự giác từng bước vs hoàn toàn); chọn đáp án 'đẹp' hoặc đầy đủ hơn (thêm thợ thủ công, cả a-b-c, tư sản nói chung) thay vì đáp án đặc trưng; nhầm 'nửa bảo hộ' với 'thuộc Pháp'.
- **Xây dựng lực lượng, căn cứ địa và các khởi nghĩa vũ trang 1940-1945** (11 câu sai) — nhầm thường gặp: Lẫn tên các chiến khu và tên người gắn với vùng (Hoàng Hoa Thám, Trần Hưng Đạo); nhầm Bắc Sơn với Nam Kỳ về lá cờ đỏ sao vàng; nhầm thời điểm (đầu/cuối 1941, 12/1944 và 5/1945) và nhầm căn cứ cũ (Cao Bằng, Việt Bắc) với căn cứ chính 6/1945.
- **Phong trào yêu nước trong nước đầu thế kỷ XX đến 1929** (10 câu sai) — nhầm thường gặp: Lẫn tên các tổ chức/nhân vật yêu nước (VNQDĐ với Đảng Lập hiến, Phan Bội Châu với người sáng lập VNQDĐ); nhầm 1924 với 1925; gán sự kiện của Nguyễn Ái Quốc (Cách mạng Tháng Mười) vào lời ví 'chim én'; coi VNQDĐ theo khuynh hướng vô sản; hiểu phong trào chống độc quyền cảng là vận động chính trị thay vì tranh chấp quyền lợi.
- **Chuyển hướng chiến lược 1939-1941: các Hội nghị Trung ương** (10 câu sai) — nhầm thường gặp: Lẫn ba hội nghị 11/1939, 11/1940, 5/1941 (năm, chủ trì, nội dung); nhầm với HN 10/1930; chọn nội dung chung chung (hoạt động bí mật) thay vì lý do 'giương cao cờ giải phóng dân tộc'; nhầm địa điểm Cao Bằng/Tuyên Quang.
- **Tổng khởi nghĩa tháng Tám 1945 và ý nghĩa** (10 câu sai) — nhầm thường gặp: Nhầm các sự kiện ở Tân Trào (hội nghị Đảng với Quốc dân Đại hội, Thư kêu gọi của Hồ Chí Minh); nhầm nguyên nhân khách quan với chủ quan; nhầm ý nghĩa quốc tế với ý nghĩa dân tộc; lẫn thời điểm phát lệnh (đảo chính 3/1945 vs Nhật đầu hàng).
- **Nhật đảo chính Pháp 9/3/1945 và Cao trào kháng Nhật cứu nước** (8 câu sai) — nhầm thường gặp: Nhầm Nhật - Pháp thay vì chỉ Nhật; xác định kẻ thù chính là thực dân Pháp; lẫn người triệu tập (Tổng bộ Việt Minh); nhầm hình thức khởi nghĩa từng phần với du kích cục bộ; nhầm sự kiện 9/3 với Nhật vào Lạng Sơn (1940).
- **Luận cương chính trị tháng 10-1930 và Hội nghị Trung ương lần 1** (7 câu sai) — nhầm thường gặp: Lẫn Cương lĩnh với Luận cương (chiến lược vs lực lượng); nhầm địa điểm (Quảng Châu - Hương Cảng) và chủ trì (Nguyễn Ái Quốc - Trần Phú); lệch số (6/7 ủy viên) và tháng đổi tên (10/12).
- **Phong trào cách mạng 1930-1931 và Xô viết Nghệ - Tĩnh** (7 câu sai) — nhầm thường gặp: Hay chọn 'đầu 1931' thay vì 'cuối 1930'; chọn nguyên nhân trực tiếp (khủng bố sau Yên Bái) thay vì nguyên nhân cơ bản; nhầm đỉnh cao với sự kiện 1/5/1930; xếp khẩu hiệu vào mục tiêu xã hội thay vì chính trị.
- **Nguyễn Ái Quốc tìm đường cứu nước (1911-1925)** (5 câu sai) — nhầm thường gặp: Hay chọn 1917 thay vì 1920 (nhầm ảnh hưởng với bước lựa chọn); nhầm hoạt động ở Liên Xô với sự kiện Tours (bỏ phiếu Quốc tế III); lệch năm 1924/1925 quanh Quảng Châu.
- **Hội VN Cách mạng Thanh niên và sự ra đời ba tổ chức cộng sản (1925-1929)** (5 câu sai) — nhầm thường gặp: Nhầm năm/tháng thành lập (1926-1927, 6/1927, 7/1929); coi Hội VNCMTN là tổ chức cộng sản đầu tiên; coi công việc truyền bá lý luận là hoạt động chính thay vì 'vô sản hóa'.
- **Hội nghị thành lập Đảng 2/1930 và Cương lĩnh chính trị đầu tiên** (4 câu sai) — nhầm thường gặp: Gán vai trò ủy nhiệm của Quốc tế Cộng sản; nhầm Trịnh Đình Cửu với Trần Phú; chọn đáp án chi tiết kiểu Luận cương (hình thức bạo lực, điền địa) thay vì đúng câu từ Cương lĩnh; lệch ngày 18-2/28-2.

### Chương 2 (1945-1975)

- **Miền Nam 1954-1960: Chiến tranh đơn phương, Đồng khởi** (13 câu sai) — nhầm thường gặp: Nhầm các chiến lược (đơn phương/đặc biệt), nhầm người (Phạm Văn Đồng, Huỳnh Tấn Phát), nhầm ngày tháng gần nhau (5/7, 10/10/1959, 8/1955), nhầm 'quyết định nhất' với 'quyết định trực tiếp', nhầm ý nghĩa Đồng khởi (thất bại Chiến tranh đặc biệt là sai).
- **Việt Nam hóa chiến tranh, 1972 và Hiệp định Pari** (13 câu sai) — nhầm thường gặp: Nhầm tổng thống (Kennơđi), nhầm mức độ ('phá sản hoàn toàn' vs 'giáng đòn nặng nề'), nhầm hướng tiến công, nhầm điều khoản Pari với Giơnevơ, nhầm năm 1971/72, nhầm Pari 1973 với 1954.
- **Sách lược hòa hoãn với Tưởng, Pháp và Nam Bộ kháng chiến (1945-1947)** (12 câu sai) — nhầm thường gặp: Nhầm quân Anh với Mĩ; nhầm lĩnh vực nhân nhượng (kinh tế – văn hóa vs quân sự/chính trị); nhầm mục đích Hiệp định Sơ bộ với đối phó Tưởng; nhầm chỉ thị Hòa để tiến với Toàn quốc kháng chiến; nhầm địa điểm; nhầm thất bại bước đầu với phá sản hoàn toàn.
- **Xây dựng chính quyền, giặc đói – giặc dốt – tài chính (1945-1946)** (11 câu sai) — nhầm thường gặp: Nhầm năm/tháng (6/1/1945 thay vì 1946, 9 thay vì 11/1946), nhầm số liệu tài chính, nhầm biện pháp lâu dài (nhường cơm sẻ áo) với biện pháp căn bản (tăng gia sản xuất), nhầm nhiệm vụ chống đế quốc với nhiệm vụ ruộng đất.
- **Đại hội II (1951) và Mặt trận** (11 câu sai) — nhầm thường gặp: Nhầm thời gian/địa điểm (tháng 3, Việt Bắc), nhầm văn kiện (Luận cương 1930), nhầm Tổng Bí thư (Lê Duẩn), nhầm kim chỉ nam với tư tưởng Hồ Chí Minh, nhầm số kỳ đại hội, nhầm tên mặt trận (Việt Minh/Liên Việt).
- **Điện Biên Phủ và Hiệp định Giơnevơ (1953-1954)** (10 câu sai) — nhầm thường gặp: Nhầm phương châm (đánh chắc tiến chắc là phương châm cuối), nhầm đại đoàn, nhầm địa điểm hội nghị (Pari), nhầm ngày kết thúc, nhầm chiến dịch phá sản Nava với Việt Bắc, chọn 'Cả A,B,C' hay phương án đơn sai.
- **Chiến tranh cục bộ (1965-1968) và phá hoại lần 1** (10 câu sai) — nhầm thường gặp: Nhầm năm/tháng sát nhau (1964/1965, 3/4-1965), nhầm chiến thắng với ý nghĩa, nhầm hội nghị quyết định (TW 13 vs Bộ Chính trị), nhầm chiến lược bị phá sản.
- **Tổng tiến công mùa Xuân 1975 và thống nhất đất nước** (10 câu sai) — nhầm thường gặp: Nhầm địa danh trọng điểm (Plâyku vs Buôn Ma Thuột, Phan Rang vs Châu Đốc), nhầm hội nghị (TW 23 vs Bộ Chính trị), nhầm sự kiện kết thúc (2/5 vs cả đợt Tổng tiến công), nhầm nghệ thuật quân sự tương đồng.
- **Các chiến dịch 1947-1950 và kế hoạch của Pháp** (9 câu sai) — nhầm thường gặp: Nhầm Đông Khê/Đèo Bông Lau (Biên giới vs Việt Bắc); nhầm Việt Bắc 1947 với Biên giới 1950; nhầm năm 1945/1949; không nhận ra đáp án 'Cả A, B, C'.
- **Chiến tranh đặc biệt (1961-1965)** (9 câu sai) — nhầm thường gặp: Nhầm thủ đoạn chủ yếu (viện trợ vs ấp chiến lược), nhầm ý nghĩa Ấp Bắc (đánh dấu bước đầu) với phá sản hoàn toàn, nhầm khẩu hiệu phong trào, nhầm tên người/số liệu.
- **Đường lối, tác phẩm, thi đua ái quốc và ngoại giao kháng chiến** (7 câu sai) — nhầm thường gặp: Nhầm tác giả (Hồ Chí Minh thay Trường Chinh), nhầm năm 1946 với 1948, nhầm tháng 6/7, chọn đáp án tổng hợp sai, nhầm thứ tự Liên Xô – Trung Quốc và năm 1945 – 1950.
- **Ruộng đất và tổng kết kháng chiến chống Pháp** (6 câu sai) — nhầm thường gặp: Nhầm số đợt giảm tô, nhầm tên văn kiện (Chính sách vs Cương lĩnh), nhầm nguyên nhân khách quan với chủ quan, nhầm 9/10 năm, chọn một phương án đơn thay vì 'Cả A, B, C'.
- **So sánh các chiến lược và hai cuộc kháng chiến** (5 câu sai) — nhầm thường gặp: Chọn đặc điểm của 1 chiến lược cụ thể thay vì điểm chung của tất cả; nhầm điểm giống nhau của hai cuộc kháng chiến với đặc điểm chung hay phương tiện.
- **Mĩ can thiệp vào chiến tranh Đông Dương (1950-1954)** (4 câu sai) — nhầm thường gặp: Nhầm các lĩnh vực viện trợ (chỉ quân sự), nhầm số liệu %, nhầm nguyên nhân Mĩ can thiệp (cùng phe tư bản thay vì thay chân Pháp), nhầm âm mưu có/không.

### Chương 3 (1975-nay, Đổi mới)

- **Xây dựng CNXH 1975-1981: Đại hội IV, V và các mốc đối ngoại, Nhà nước** (10 câu sai) — nhầm thường gặp: Nhầm các mốc năm sát nhau (1977/1978, 1980/1981, 4-1976/7-1976), nhầm con số (5 thay vì 4 hoặc 2), nhầm số hội nghị (5 thay vì 6) và nhầm Chỉ thị 100 (nông nghiệp) với quyền tự chủ xí nghiệp quốc doanh; nhầm ĐH III với ĐH V về nông nghiệp.
- **Đại hội VI (1986): bối cảnh, quan điểm và nội dung đổi mới** (10 câu sai) — nhầm thường gặp: Hay chọn 'chính trị' làm trọng tâm hoặc 'xây dựng CNXH/hoàn thành CNXH' làm mục tiêu; nhầm nguyên nhân khách quan với chủ quan (khủng hoảng trong nước vs tác động cách mạng KH-KT); nhầm thành tựu 'thoát khủng hoảng' (1991-1995) với đường lối đúng (1986-1990).
- **Kinh tế thị trường định hướng XHCN, thành phần kinh tế và thể chế** (10 câu sai) — nhầm thường gặp: Chọn kinh tế tư nhân thay vì kinh tế nhà nước là chủ đạo; nhầm ĐH VI với ĐH IX; nhầm số thành phần 3/5/6; lẫn các đặc điểm thị trường (tính độc lập, pháp quy, giá cung-cầu) khi đối chiếu với cơ chế cũ.
- **Cơ chế quản lý tập trung quan liêu, bao cấp trước đổi mới** (8 câu sai) — nhầm thường gặp: Chọn mãi đặc điểm 'chỉ tiêu pháp lệnh' cho mọi câu hỏi về đặc điểm; lẫn giữa 'tác hại lớn nhất' (không tạo động lực) với 'giảm năng suất, chất lượng, hiệu quả', và lẫn các tác hại với nhau.
- **Đại hội VII-IX: Cương lĩnh, CNH-HĐH và phát triển đường lối** (8 câu sai) — nhầm thường gặp: Dồn các mốc ĐH VI/VII/VIII và VIII/IX: chọn ĐH VI cho Cương lĩnh, ĐH VIII cho 'quốc sách hàng đầu', ĐH IX cho mục tiêu 2020; chọn 5 thay vì 4 cương lĩnh.
- **Hội nhập quốc tế và đường lối đối ngoại** (8 câu sai) — nhầm thường gặp: Hoán đổi cơ sở của các chủ trương (giải tỏa đối đầu vs toàn cầu hóa); nhầm ĐH VII/IX/X về tuyên bố đối ngoại; chọn 'sự giúp đỡ của quốc tế' thay vì 'vốn, KH-KT'; nhầm 1995 với 1996 (AFTA).
- **Đường lối văn hóa và xây dựng con người** (7 câu sai) — nhầm thường gặp: Nhầm mốc năm gần nhau (1943/1945, 1946/1947), nhầm 'văn hóa hóa' vào nguyên tắc; nhầm các quan điểm văn hóa với nhau (nền văn hóa tiên tiến vs văn hóa là nền tảng vs xây dựng con người); nhầm số hội nghị 6/9.
- **Chính sách xã hội và các quan điểm giải quyết vấn đề xã hội** (6 câu sai) — nhầm thường gặp: Hay chọn đáp án chung chung 'kinh tế là cơ sở, tiền đề của chính sách xã hội' cho mọi câu, thay vì phân biệt mục đích vs tác động trực tiếp; lẫn các quan điểm chỉ đạo (thể chế gắn kết / kết hợp mục tiêu / GDP-HDI).
- **Hệ thống chính trị Việt Nam** (5 câu sai) — nhầm thường gặp: Gán các khái niệm mới cho ĐH VI thay vì HN6 khoá VI; lẫn vai trò các thành tố (Đảng - Nhà nước - Mặt trận); chọn đáp án tổng hợp 'cả A và B'.

## 3. Prompt cho từng nhóm (thay [TÊN NHÓM] bằng tên ở mục 2; ưu tiên các nhóm sai nhiều nhất)

```
Ôn nhóm kiến thức: [TÊN NHÓM]. Theo đúng quy tắc ở prompt tổng, hãy: (a) tóm tắt cốt lõi kèm trích dẫn; (b) nêu các cặp dễ nhầm và cách phân biệt; (c) ra 8 câu trắc nghiệm từ dễ đến khó rồi chờ tôi trả lời từng câu, sau mỗi câu chấm đúng/sai và giải thích; (d) cuối cùng liệt kê những điểm tôi vẫn còn sai để ôn lại.
```

## 4. Prompt ôn nhanh cuối ngày

```
Tạo cho tôi tờ ghi nhớ (cheat sheet) một trang cho các nhóm: <dán 3-5 tên nhóm>. Dạng bảng 3 cột: Sự kiện/văn kiện | Thời gian - địa điểm - nhân vật | Điểm hay bị nhầm. Sau đó đố tôi 10 câu hỏi nhanh dạng điền khuyết.
```

## 5. Gợi ý trọng điểm theo nhóm (chỉ là gợi ý từ phân tích câu sai, NotebookLM cần đối chiếu lại với giáo trình)

### Phong trào dân chủ 1936-1939 và chủ trương của Đảng (20 câu sai, c1)
- ĐH VII Quốc tế Cộng sản: 25-7 đến 20-8-1935; kẻ thù nguy hiểm trước mắt: chủ nghĩa phát xít
- Ban lãnh đạo ở nước ngoài: Lê Hồng Phong
- Hội nghị 7-1936: tạm gác độc lập dân tộc, cách mạng ruộng đất; lập Mặt trận nhân dân phản đế Đông Dương
- Đối tượng: một bộ phận đế quốc xâm lược và tay sai; mục tiêu trước mắt: các quyền dân chủ đơn sơ
- Mặt trận đổi tên thành Mặt trận Dân chủ Đông Dương (3/1938)
- Báo công khai: Tiền phong, Dân chúng, Lao động; sách Vấn đề dân cày (Trường Chinh, Võ Nguyên Giáp)
- Đông Dương Đại hội 1936; mít tinh 1/5/1938; lần đầu đấu tranh nghị trường
- Ý nghĩa: cuộc tập dượt thứ hai (không phải đầu tiên); xây dựng lực lượng chính trị quần chúng; kết thúc do CTTG2 bùng nổ

### Miền Nam 1954-1960: Chiến tranh đơn phương, Đồng khởi (13 câu sai, c2)
- 7/7/1954: Mĩ đưa Diệm lên làm thủ tướng
- Chiến lược 1954-60: Chiến tranh đơn phương (không phải đặc biệt)
- 8/1956: Đề cương cách mạng miền Nam do Lê Duẩn chủ trì
- Hội nghị 15 (1959): con đường cơ bản là khởi nghĩa giành chính quyền; luật 10/59 ngày 6/5/1959
- Đồng khởi 1959-60: chuyển từ giữ gìn lực lượng sang tiến công; đánh bại chiến lược đơn phương
- Đại hội III (9/1960): Lê Duẩn Bí thư thứ nhất; cách mạng XHCN miền Bắc giữ vai trò quyết định nhất
- Chủ tịch Mặt trận DTGP đầu tiên: Nguyễn Hữu Thọ (12/1960)
- Pháp rút quân khi chưa thực hiện hiệp thương tổng tuyển cử

### Việt Nam hóa chiến tranh, 1972 và Hiệp định Pari (13 câu sai, c2)
- Việt Nam hóa chiến tranh do Ních-xơn
- 3/1970: đảo chính Campuchia; Lam Sơn 719 (1971) hướng đường 9 – Nam Lào, bị đánh bại
- Tiến công 1972: hướng chủ yếu Quảng Trị; giáng đòn nặng nề (không phải phá sản hoàn toàn)
- Phá hoại lần 2: cứu nguy cho Việt Nam hóa, tạo thế mạnh đàm phán
- Pari 27/1/1973: độc lập, chủ quyền, thống nhất, toàn vẹn lãnh thổ; Mĩ rút quân là điều khoản quyết định
- Pari căn bản hoàn thành nhiệm vụ đánh cho Mĩ cút
- Pari không có tập kết, chuyển quân (đó là Giơnevơ)

### Sách lược hòa hoãn với Tưởng, Pháp và Nam Bộ kháng chiến (1945-1947) (12 câu sai, c2)
- Quân Anh vào Nam từ vĩ tuyến 16 (Tưởng vào Bắc)
- Nhân nhượng Tưởng: kinh tế, chính trị (không phải văn hóa/quân sự)
- Sơ bộ 6/3/1946: phân hóa kẻ thù; chỉ thị Hòa để tiến 9/3/1946
- Tạm ước 14/9/1946: nhân nhượng kinh tế, văn hóa; đình chỉ xung đột ở Nam, đàm phán lại 1-1947
- Hiệp ước Hoa – Pháp ký ở Trùng Khánh
- 23-9-1945 Nam Bộ kháng chiến; phong trào Nam tiến
- Đô thị phía Bắc vĩ tuyến 16: làm thất bại bước đầu kế hoạch đánh nhanh thắng nhanh

### Chính sách thực dân Pháp, giai cấp và đặc điểm giai cấp công nhân VN (11 câu sai, c1)
- Công nhân ra đời trong khai thác lần 1, trước giai cấp tư sản
- Đặc điểm cơ bản: vừa ra đời đã chịu ảnh hưởng Cách mạng tháng Mười Nga
- Nông dân: yêu cầu bức thiết nhất là độc lập dân tộc (chứ không chỉ giảm tô)
- Bãi công Ba Son 1925: bước chuyển tự phát -> tự giác; 1930: hoàn toàn tự giác
- Chính sách cai trị: mọi quyền hành nằm trong tay người Pháp; chia để trị (Nam Kỳ là đất thuộc Pháp)
- Đại địa chủ phong kiến là bộ phận không đứng về phía nhân dân chống Pháp
- Giai cấp có trước khai thác: nông dân và địa chủ phong kiến (thợ thủ công chưa phải)

### Xây dựng lực lượng, căn cứ địa và các khởi nghĩa vũ trang 1940-1945 (11 câu sai, c1)
- Bắc Sơn: 27/9/1940; căn cứ địa đầu tiên Bắc Sơn - Võ Nhai
- Cờ đỏ sao vàng lần đầu xuất hiện ở khởi nghĩa Nam Kỳ (11/1940)
- Đội vũ trang 12 chiến sĩ ở Cao Bằng: đầu 1941
- Hội Văn hóa cứu quốc: 1943
- Chiến khu Trần Hưng Đạo (Chí Linh - Đông Triều), Quang Trung (Hòa - Ninh - Thanh), Nguyễn Tri Phương (Nam Kỳ), Hoàng Hoa Thám (Bắc Sơn)
- Việt Nam Giải phóng quân: 5/1945
- Khu giải phóng Việt Bắc thành lập 4/6/1945, thủ đô Tân Trào; căn cứ chính từ 6/1945

### Xây dựng chính quyền, giặc đói – giặc dốt – tài chính (1945-1946) (11 câu sai, c2)
- Kho bạc còn hơn 1,2 triệu đồng; kêu gọi tinh thần tự nguyện đóng góp (Quỹ độc lập, Tuần lễ vàng)
- Biện pháp căn bản chống đói: tăng gia sản xuất
- Tổng tuyển cử 6/1/1946; Hiến pháp đầu tiên thông qua 11/1946
- Hà Nội là thủ đô năm 1946
- Đảng tự giải tán 11-11-1945, rút vào hoạt động bí mật dưới danh nghĩa Hội nghiên cứu chủ nghĩa Mác ở Đông Dương
- Tháng 5/1946 đổi tên thành Vệ quốc đoàn → Quân đội quốc gia Việt Nam
- Kẻ thù chính 1945-1954: thực dân Pháp; nhiệm vụ hàng đầu: chống đế quốc giành độc lập

### Đại hội II (1951) và Mặt trận (11 câu sai, c2)
- Đại hội II: tháng 2-1951, Vinh Quang, Chiêm Hóa, Tuyên Quang
- Văn kiện: Chính cương Đảng Lao động Việt Nam; kim chỉ nam là chủ nghĩa Mác-Lênin
- Hai đối tượng cách mạng: thực dân Pháp (đế quốc xâm lược) và phong kiến phản động
- Tổng Bí thư: Trường Chinh
- Cơ quan ngôn luận: báo Nhân dân; lực lượng cách mạng: nhân dân
- 3/1951: Liên Việt (Mặt trận Liên hiệp quốc dân) và khối liên minh Việt – Miên – Lào
- Trước 1951 có 2 kỳ đại hội: 3-1935 và 2-1951

### Phong trào yêu nước trong nước đầu thế kỷ XX đến 1929 (10 câu sai, c1)
- Cần Vương: Hương Khê (Phan Đình Phùng) kéo dài nhất
- Đầu TK XX: lãnh đạo là Nho học trẻ đang tư sản hóa
- Đảng Lập hiến 1923 (Nguyễn Phan Long, Bùi Quang Chiêu)
- Chống độc quyền cảng Sài Gòn: xung đột quyền lợi tư sản Việt - tư sản Pháp
- Hai sự kiện tiêu biểu 1919-1926: đòi thả Phan Bội Châu (1925) và đám tang Phan Châu Trinh (1926)
- Việt Nam Quốc dân Đảng 1927: khuynh hướng dân chủ tư sản, sáng lập có Phạm Tuấn Tài
- Quang Phục hội chuyển về hoạt động trong nước khi chiến tranh bước vào giai đoạn quyết liệt
- Tiếng bom Phạm Hồng Thái (Sa Diện 1924) được Nguyễn Ái Quốc ví như 'chim én nhỏ báo hiệu mùa xuân'

### Chuyển hướng chiến lược 1939-1941: các Hội nghị Trung ương (10 câu sai, c1)
- CTTG2 bùng nổ 1939
- HN 11/1939: giương cao cờ giải phóng dân tộc; lần đầu chủ trương lập chính quyền cộng hòa dân chủ
- HN 11/1940 (Đình Bảng, Bắc Ninh): Trường Chinh chủ trì
- HN 5/1941 (Cao Bằng, Pác Bó): Nguyễn Ái Quốc chủ trì; giải phóng dân tộc bức thiết nhất
- HN 5/1941 giải quyết vấn đề dân tộc trong khuôn khổ từng nước Đông Dương
- Tuyên ngôn Việt Minh: 10/1941
- Chọn Cao Bằng vì có lực lượng chính trị được tổ chức phát triển

### Tổng khởi nghĩa tháng Tám 1945 và ý nghĩa (10 câu sai, c1)
- Hội nghị toàn quốc Tân Trào: 13-15/8/1945
- Phát lệnh Tổng khởi nghĩa khi nhận tin Nhật đầu hàng Đồng minh
- Quốc dân Đại hội Tân Trào: thành lập Ủy ban dân tộc giải phóng (Hồ Chí Minh làm chủ tịch), quy định quốc kỳ, quốc ca
- Phải khởi nghĩa trước khi quân Đồng minh vào: kẻ thù cũ gục, kẻ thù mới chưa đến, v.v.
- Nguyên nhân khách quan: chiến thắng của Đồng minh
- Ý nghĩa quốc tế: cổ vũ thuộc địa tự giải phóng
- Chỉ thị 25/11/1945: củng cố bảo vệ chính quyền cách mạng là trung tâm

### Điện Biên Phủ và Hiệp định Giơnevơ (1953-1954) (10 câu sai, c2)
- Chủ trương quân sự Đông Xuân 1953-54: tập trung tiêu diệt sinh lực địch, buộc phân tán lực lượng (Điện Biên Phủ, Xênô, Luông Phabang, Plâyku)
- Nava: 16.200 quân, 3 phân khu, 49 cứ điểm - tập đoàn cứ điểm mạnh nhất Đông Dương
- Phương châm ban đầu: đánh nhanh, thắng nhanh (sau đổi thành đánh chắc, tiến chắc)
- Cờ Quyết chiến quyết thắng: Đại đoàn 312
- Điện Biên Phủ làm phá sản kế hoạch Nava
- Giơnevơ khai mạc 8-5-1954, kết thúc 21-7-1954; trưởng đoàn Phạm Văn Đồng
