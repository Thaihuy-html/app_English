# Nhật ký dự án RolePlay English

Web luyện giao tiếp tiếng Anh nhập vai cho người Việt.

- Mã nguồn: https://github.com/Thaihuy-html/app_English
- Trang web (GitHub Pages): https://thaihuy-html.github.io/app_English/
- Bản dùng tài khoản Claude (artifact trên claude.ai): https://claude.ai/artifact/5fYX1P5Q5hL3dPRue664As

## Cấu trúc thư mục

| File | Vai trò |
|---|---|
| `index.html` | Trang giới thiệu (cửa vào) trên GitHub Pages, có nút mở bản trong claude.ai |
| `api.html`, `app.js`, `style.css` | Bản web dùng Anthropic API key, có chế độ demo khi chưa nhập key |
| `scenarios.js` | 8 tình huống nhập vai, dùng chung cho cả hai bản |
| `pro/src/head.html`, `pro/src/app-pro.js` | Mã nguồn bản chạy trong claude.ai |
| `pro/build.sh` | Ghép mã nguồn bản Pro thành `pro/roleplay-pro.html` để publish |
| `README.md` | Hướng dẫn chạy |
| `web/` | **Bản web có đăng nhập** (PHP) để cài lên hosting Mắt Bão: `index.html` app, `admin.html` quản trị, `api.php` + `lib.php` máy chủ, `config.sample.php` mẫu cấu hình, `HUONG-DAN.md` cách cài |
| `dist/roleplay-web.zip` | Gói cài sẵn của thư mục `web/` để tải lên hosting |

## Các việc đã làm (29/11/2026)

### 1. Bản web dùng API key
- Có 8 tình huống: quán cà phê, sân bay, phỏng vấn xin việc, khách sạn, khám bác sĩ, mua sắm, hỏi đường, làm quen ở bữa tiệc. Người dùng cũng tự tạo được tình huống riêng.
- Có 3 trình độ: Cơ bản (A1–A2), Trung cấp (B1–B2), Nâng cao (C1–C2).
- Sau mỗi câu, AI sửa lỗi kèm giải thích bằng tiếng Việt, gợi ý câu trả lời 💡 và có bản dịch tiếng Việt.
- Mỗi tình huống có danh sách nhiệm vụ tự đánh dấu khi hoàn thành. Cuối buổi có chấm điểm ngữ pháp, từ vựng, độ trôi chảy và nhiệm vụ.
- Nói bằng micro và nghe AI đọc qua Web Speech API (Chrome/Edge).
- API key chỉ lưu trong trình duyệt (localStorage) và gọi thẳng tới api.anthropic.com. Không có key thì chạy chế độ demo với kịch bản mẫu.

### 2. Bản dùng tài khoản Claude Pro (artifact trên claude.ai)
- Gói Claude Pro không có API key, nên tôi làm thêm bản chạy trong claude.ai. Bản này gọi Claude bằng tài khoản của người xem qua capability `sample`.
- Giọng đọc dùng capability `tts`. Nếu giọng Claude lỗi thì tự chuyển sang giọng của trình duyệt. Có nút "Nghe thử giọng đọc".
- Micro dùng capability `dictation`.

### 3. Sửa lỗi và cải tiến bản Pro
- **Lỗi không nghe thấy giọng đọc:** lỗi của giọng Claude bị nuốt mất nên không biết nguyên nhân. Đã thêm dòng hiện lý do lỗi và tự chuyển sang giọng trình duyệt.
- **Lỗi micro thu lại giọng đọc của Claude từ loa:** micro và giọng đọc giờ không bao giờ chạy cùng lúc.
- **Chế độ hội thoại rảnh tay:** bấm 🎤 một lần thì micro mở suốt buổi. Trong lúc Claude trả lời và đọc, trang bỏ qua tiếng thu được. Người dùng ngừng nói thì câu được tự gửi. Trang không được phép tự bật micro nếu người dùng không bấm, nên không làm cách "tự bật mic sau mỗi lượt".
- **Lỗi câu cũ lặp lại ở lượt sau:** mỗi lần gửi, trang xóa bản nháp và bỏ qua chữ đến muộn.
- Thời gian chờ im lặng trước khi tự gửi tăng từ 1,5 giây lên **3 giây**.
- **Cuộn hội thoại:** trước đây khung không có chiều cao cố định nên cả trang dài ra. Giờ khung cố định theo màn hình và chỉ cuộn khi tin mới tràn ra ngoài. Khi cuộn, trang đưa câu người dùng vừa nói lên đầu khung và chừa chỗ trống bên dưới, nên không cuộn liên tục.

### 4. Git và GitHub
- Khởi tạo git ở máy, commit sau mỗi lần thay đổi.
- Đẩy lên https://github.com/Thaihuy-html/app_English, nhánh `main`.

### 5. Trang cửa vào cho GitHub Pages
- `index.html` mới là trang giới thiệu, gồm hội thoại mẫu, các bước sử dụng, danh sách tình huống, bảng so sánh hai cách dùng, nút "Mở trong Claude" và nút "Dùng bằng API key".
- Bản API key chuyển sang `api.html`.

### 6. Bản web có đăng nhập cho hosting Mắt Bão (thư mục `web/`)
- Người dùng muốn người khác dùng app giống mình nhưng **bằng tài khoản do mình cấp**. Gói Claude Pro không chia sẻ được, nên dùng API key của chủ app, đặt trên máy chủ.
- **Máy chủ PHP** (`api.php`, `lib.php`), chạy trên hosting Linux PHP 7.4+:
  - Đăng nhập bằng phiên PHP (cookie httponly). Mật khẩu mã hoá bằng `password_hash`. Sai 10 lần thì chặn 15 phút.
  - Tài khoản quản trị khai báo trong `config.php`. Người dùng thường lưu trong `data/users.php`.
  - Giới hạn lượt mỗi ngày cho từng người (giờ Việt Nam).
  - Gọi Claude API từ máy chủ, nên API key không lộ ra trình duyệt. Lời nhắc hệ thống do máy chủ tạo, nên người dùng không thể dùng key cho việc khác.
  - Dữ liệu lưu thành file `.php` có dòng chặn ở đầu, nên mở qua web chỉ ra 404 dù máy chủ bỏ qua `.htaccess`.
  - POST bắt buộc là JSON để chặn gửi chéo trang.
  - `.htaccess` của app có `RewriteEngine On` riêng để rewrite của thư mục cha không áp vào app.
  - Trên `ezsolar.vn`, `.htaccess` gốc chuyển mọi đường dẫn vào `solar-app/public`, nên `ezsolar.vn/english/` không dùng được. Phải dùng subdomain `english.ezsolar.vn`.
  - Cookie đăng nhập chỉ dùng trong thư mục của app (vd `/english/`), không lẫn với app khác cùng tên miền (trên tên miền này đang có `solar-app`).
- **App** (`index.html`, `assets/app.js`): đủ tính năng như bản Pro. Micro dùng Web Speech API của Chrome/Edge và **tự bật lại sau khi AI đọc xong**. Ngừng nói 3 giây thì tự gửi. Cuộn hội thoại kiểu mới. Có chọn giọng đọc (ưu tiên giọng Natural của Edge) và tốc độ đọc.
- **Trang quản trị** (`admin.html`): tạo, sửa, khoá, xoá tài khoản; đặt lượt mỗi ngày; xem số lượt đã dùng hôm nay.
- **Đã chạy thử** bằng PHP 8.2 trên máy, với API key giả. Kết quả đúng: đăng nhập, sai mật khẩu, tạo/sửa/khoá/xoá tài khoản, người thường không vào được quản trị, hết lượt bị chặn, file dữ liệu và `config.php` không xem được qua web, tiếng Việt có dấu lưu đúng.
- **Chưa chạy thử**: gọi Claude thật (cần API key thật), giao diện trên trình duyệt, và cài lên hosting Mắt Bão.

### 7. Sửa lỗi bản web sau khi cài
- **Khung “Nhận xét buổi luyện tập” hiện đè lên form đăng nhập:** CSS `.modal { display: grid }` ghi đè thuộc tính `hidden`. Bản trong claude.ai không bị vì khung trang có sẵn quy tắc này. Đã thêm `[hidden] { display: none !important; }` vào `assets/app.css`.
- Thêm số phiên bản vào đường dẫn CSS/JS (`?v=...`) để Cloudflare và trình duyệt không dùng bản cũ sau mỗi lần cập nhật. **Mỗi lần sửa CSS/JS phải đổi số này trong `index.html` và `admin.html`.**

### 8. Thiết kế lại giao diện web (english.ezsolar.vn)
- **Ý tưởng:** mỗi tình huống là một “cảnh diễn”. Lời sửa lỗi trình bày như **nét bút đỏ của giáo viên** (nhãn chữ viết tay “Nên nói”, câu đúng gạch chân lượn sóng đỏ). Câu đúng thì có nhãn xanh “Chuẩn rồi!”.
- **Màu và chữ:** nền xám xanh nhạt, chữ đậm màu mực, màu nhấn xanh cobalt, đỏ bút sửa bài, xanh lá cho nhiệm vụ xong. Có đủ giao diện sáng và tối theo máy. Font: Bricolage Grotesque (tiêu đề), Inter (nội dung), Caveat (nhãn bút đỏ).
- **Điện thoại (<700px):** hội thoại toàn màn hình, ẩn thanh trên cùng. Nút 🎤 tròn to dưới ngón cái, nút gửi ↑, gợi ý cuộn ngang. Vòng tiến độ nhiệm vụ trên đầu, bấm vào mở **bảng trượt từ dưới lên** (nhiệm vụ, từ vựng, giọng nói). Nhận xét cuối buổi cũng trượt lên từ đáy. Ô nhập cỡ chữ 16px để iPhone không tự phóng to. Có tính vùng an toàn (tai thỏ, thanh home). Khi đã đăng nhập chỉ giữ logo trên thanh trên cùng.
- **Máy tính bảng (700–1023px):** lưới 3 cột, hội thoại rộng, bảng nhiệm vụ trượt lên.
- **Máy tính (≥1024px):** lưới 4 cột, cột nhiệm vụ cố định bên phải.
- Trang chủ có 3 bước Nói → Được sửa → Chấm điểm, chọn trình độ dạng nút gạt, thẻ tình huống ghi rõ vai AI và vai bạn. Trang đăng nhập có phần giới thiệu.
- Nút micro hiện trạng thái: 🎤 Nói, ⏹ Tắt mic (đỏ, nhấp nháy), ⏳ Chờ AI (xám).
- **Đã kiểm tra bằng ảnh chụp Chrome chạy ngầm** (dữ liệu giả, không gọi máy chủ) ở 390px, 820px và 1366px, cả sáng lẫn tối: đăng nhập, trang chủ, hội thoại, bảng trượt, nhận xét.

### 9. Tăng lượt dùng
- Lượt mỗi ngày cho tài khoản mới (`default_daily_limit` trong `config.php` trên máy chủ): 60 → **300**.
- Hai tài khoản đang có `thaihuy` và `nhuquynh`: 60 → **300** lượt/ngày.

## Ghi chú quan trọng
- Không có cách hợp lệ để dùng tài khoản Claude Pro trên trang ngoài claude.ai, ví dụ GitHub Pages. Lấy token đăng nhập dán vào trang là vi phạm điều khoản và làm lộ tài khoản.
- Người khác dùng bản trong claude.ai: artifact phải được chia sẻ (Share), họ đăng nhập claude.ai và lượt dùng tính vào tài khoản của họ. Người ngoài tổ chức của chủ artifact **không có micro và giọng Claude**, chỉ gõ phím và nghe giọng trình duyệt.
- Người khác dùng bản API key: micro và giọng đọc trình duyệt dùng được, nhưng cần API key riêng của họ. Không có key thì chạy chế độ demo.

## Việc còn lại
- [x] Bật GitHub Pages (main / root): trang đã chạy tại https://thaihuy-html.github.io/app_English/
- [ ] Chia sẻ artifact (nút Share trên claude.ai) nếu muốn người khác dùng.
- [x] Làm bản web có đăng nhập (thư mục `web/`), có đủ chế độ rảnh tay, chờ 3 giây tự gửi và cách cuộn mới.
- [ ] Tạo API key ở console.anthropic.com và nạp tiền.
- [x] Kết nối SSH (khoá `~/.ssh/roleplay_matbao`, máy 202.92.5.66 cổng 65333, tài khoản jucjluuvhosting, hosting 1Panel + LiteSpeed). App nằm ở **`~/domains/english.ezsolar.vn`** (thư mục gốc của addon domain do 1Panel tạo, ngoài `public_html` nên không bị rewrite của solar-app). Đã tạo `config.php` (mật khẩu quản trị ngẫu nhiên, quyền 600). Trang mặc định của 1Panel đổi tên thành `index.htm.mac-dinh-1panel`. Không sửa gì của `solar-app`.
- [x] Kiểm tra trên máy chủ (gọi thẳng IP): trang chính, đăng nhập quản trị đúng; `config.php`, `lib.php`, `data/` trả về 403; báo đúng lỗi “chưa điền API key”.
- [ ] Thêm bản ghi DNS **ở Cloudflare** (NS của ezsolar.vn là Cloudflare): `english` loại A → `202.92.5.66`, Proxy: DNS only (xám).
- [x] 1Panel → Tên miền: đã thêm addon domain `english.ezsolar.vn` (PHP 8.5).
- [ ] Trong 1Panel → SSL Certificates: cấp SSL cho `english.ezsolar.vn`.
- [x] Thêm hỗ trợ **Google Gemini** (config `provider`: `anthropic` | `gemini`, `gemini_api_key`, `gemini_model`). Giao diện web đổi chữ “Claude” thành “AI”. Máy chủ đang đặt `provider = gemini`.
- [x] Đã thêm Gemini API key vào `config.php` trên máy chủ. Key hợp lệ.
- [x] `gemini-2.5-flash` đã ngừng cho người dùng mới (lỗi 404), nên đổi sang **`gemini-3.5-flash`**, với model dự phòng `gemini-3.1-flash-lite` và `gemini-flash-lite-latest`. Máy chủ tự thử model dự phòng khi gặp lỗi 404, 429, 500 hoặc 503 (lúc thử, `gemini-3.8-flash` và `gemini-flash-latest` đang quá tải).
- [x] **Đã thử trò chuyện thật trên english.ezsolar.vn:** lượt 1 AI mở lời (3 giây). Lượt 2 nói “i want one latte big size” thì AI sửa thành “I would like a large latte, please.”, giải thích bằng tiếng Việt và đánh dấu xong nhiệm vụ 1 (4 giây).
- [ ] Nên tạo Gemini key mới để thay key đã dán trong chat (xoá key cũ ở AI Studio).
- [ ] Đăng nhập quản trị, tạo tài khoản cho người dùng.
