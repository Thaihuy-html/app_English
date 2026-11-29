# Nhật ký dự án RolePlay English

Web luyện giao tiếp tiếng Anh nhập vai cho người Việt.

## Đường dẫn

| | Địa chỉ | Dùng để |
|---|---|---|
| **Web chính (có đăng nhập)** | https://english.ezsolar.vn | Người dùng đăng nhập bằng tài khoản do quản trị viên cấp. AI: Google Gemini |
| Trang quản trị | https://english.ezsolar.vn/admin.html | Cấp, sửa, khoá, xoá tài khoản, đặt lượt mỗi ngày |
| Bản trong claude.ai | https://claude.ai/artifact/5fYX1P5Q5hL3dPRue664As | Chủ dự án tự luyện bằng gói Claude Pro |
| Trang giới thiệu (GitHub Pages) | https://thaihuy-html.github.io/app_English/ | Cửa vào: nút mở bản claude.ai và bản API key |
| Mã nguồn | https://github.com/Thaihuy-html/app_English | Repo **công khai**. Không đưa mật khẩu, key hay `config.php` lên đây |

## Cấu trúc thư mục

| File | Vai trò |
|---|---|
| `web/` | **Bản web chính** (PHP), đang chạy ở english.ezsolar.vn |
| `web/index.html`, `web/assets/app.js`, `web/assets/app.css` | Giao diện: đăng nhập, chọn tình huống, hội thoại |
| `web/admin.html`, `web/assets/admin.js` | Trang quản trị tài khoản |
| `web/api.php`, `web/lib.php` | Máy chủ: đăng nhập, giới hạn lượt, gọi AI (Gemini hoặc Claude) |
| `web/config.sample.php` | Mẫu cấu hình. Trên máy chủ đổi tên thành `config.php` |
| `web/assets/scenarios.js` | Bản sao `scenarios.js` dùng cho bản web |
| `web/HUONG-DAN.md` | Hướng dẫn cài lên hosting |
| `dist/roleplay-web.zip` | Gói cài sẵn của `web/` |
| `pro/src/`, `pro/build.sh`, `pro/roleplay-pro.html` | Bản chạy trong claude.ai (artifact) |
| `index.html` | Trang giới thiệu trên GitHub Pages |
| `api.html`, `app.js`, `style.css`, `scenarios.js` | Bản web cũ: người dùng tự nhập Anthropic API key trên trình duyệt, có chế độ demo |

## Hiện trạng (29/11/2026)

- **english.ezsolar.vn đang chạy.** Đã đăng nhập và trò chuyện thật, AI sửa lỗi đúng.
- **AI:** Google Gemini, gói miễn phí. Model chính `gemini-3.5-flash`, dự phòng `gemini-3.1-flash-lite` và `gemini-flash-lite-latest`.
- **Tài khoản:** quản trị `admin` (mật khẩu chỉ nằm trong `config.php` trên máy chủ); người dùng `thaihuy`, `nhuquynh`.
- **Lượt dùng:** 300 lượt/ngày cho mỗi người dùng và cho tài khoản mới. Quản trị 300 lượt/ngày.
- **Tên miền:** DNS của ezsolar.vn do **Cloudflare** quản lý. Bản ghi `english` loại A trỏ về máy chủ hosting, đang bật proxy (đám mây cam), nên https dùng chứng chỉ của Cloudflare.
- **Hosting:** 1Panel + LiteSpeed. App nằm ở `~/domains/english.ezsolar.vn` (addon domain, ngoài `public_html`). **Không đụng gì của `solar-app`** (ezsolar.vn).

## Các việc đã làm

### 1. Bản web đầu tiên (dùng Anthropic API key trên trình duyệt)
- 8 tình huống: quán cà phê, sân bay, phỏng vấn xin việc, khách sạn, khám bác sĩ, mua sắm, hỏi đường, làm quen ở bữa tiệc. Người dùng cũng tự tạo được tình huống riêng.
- 3 trình độ: Cơ bản (A1–A2), Trung cấp (B1–B2), Nâng cao (C1–C2).
- Sau mỗi câu, AI sửa lỗi kèm giải thích bằng tiếng Việt, gợi ý câu trả lời 💡 và có bản dịch tiếng Việt.
- Mỗi tình huống có danh sách nhiệm vụ tự đánh dấu khi hoàn thành. Cuối buổi có chấm điểm ngữ pháp, từ vựng, độ trôi chảy và nhiệm vụ.
- Micro và giọng đọc dùng Web Speech API (Chrome/Edge). Không có key thì chạy chế độ demo.

### 2. Bản trong claude.ai (dùng gói Claude Pro)
- Gói Claude Pro không có API key, nên làm bản chạy trong claude.ai. Bản này gọi Claude bằng tài khoản **của người xem** (capability `sample`). Giọng đọc dùng `tts`, micro dùng `dictation`.
- Sửa lỗi: không nghe thấy giọng đọc (tự chuyển sang giọng trình duyệt, hiện lý do lỗi); micro thu lại giọng đọc từ loa (micro và giọng đọc không chạy cùng lúc); câu cũ lặp lại ở lượt sau.
- **Chế độ rảnh tay:** bấm 🎤 một lần, micro mở suốt buổi, ngừng nói **3 giây** thì tự gửi.
- **Cuộn hội thoại:** chỉ cuộn khi tin mới tràn màn hình, đưa câu vừa nói lên đầu khung.

### 3. GitHub và GitHub Pages
- Repo https://github.com/Thaihuy-html/app_English, nhánh `main`. Commit và đẩy lên sau mỗi thay đổi.
- GitHub Pages chạy trang giới thiệu `index.html`. Bản API key cũ chuyển sang `api.html`.

### 4. Bản web có đăng nhập (`web/`)
- Mục đích: người khác dùng app bằng **tài khoản do chủ dự án cấp**. Gói Claude Pro không chia sẻ được, nên AI chạy bằng API key đặt trên máy chủ.
- **Máy chủ PHP** (`api.php`, `lib.php`, PHP 7.4+):
  - Đăng nhập bằng phiên PHP (cookie httponly, chỉ dùng trong thư mục app). Mật khẩu mã hoá bằng `password_hash`. Sai 10 lần thì chặn 15 phút.
  - Tài khoản quản trị khai báo trong `config.php`. Người dùng lưu trong `data/users.php`. Lượt mỗi ngày tính theo giờ Việt Nam.
  - Gọi AI từ máy chủ, nên key không lộ ra trình duyệt. Lời nhắc hệ thống do máy chủ tạo, nên không ai dùng key cho việc khác được.
  - File dữ liệu có đuôi `.php` và dòng chặn ở đầu. `config.php`, `lib.php`, `data/` đều trả về 403 khi mở qua web.
  - POST bắt buộc là JSON để chặn gửi chéo trang.
- **App:** đủ tính năng như bản claude.ai. Micro **tự bật lại sau khi AI đọc xong**. Có chọn giọng đọc và tốc độ đọc.
- **Trang quản trị:** tạo, sửa, khoá, xoá tài khoản; đặt lượt mỗi ngày; xem số lượt đã dùng hôm nay.

### 5. Cài lên hosting (english.ezsolar.vn)
- Kết nối SSH bằng khoá riêng cho dự án. Thông tin kết nối và bản sao khoá nằm ở **`D:\SSH-backup\DOC-TOI.txt`** trên máy của chủ dự án, không ghi vào repo công khai.
- `ezsolar.vn/english/` không dùng được vì `.htaccess` của solar-app chuyển mọi đường dẫn vào solar-app. Vì vậy dùng subdomain `english.ezsolar.vn`.
- 1Panel tạo addon domain `english.ezsolar.vn` với thư mục `~/domains/english.ezsolar.vn`. App được chuyển vào đó. Trang mặc định của 1Panel đổi tên thành `index.htm.mac-dinh-1panel`.
- DNS: thêm bản ghi `english` ở **Cloudflare** (trang DNS khác không có tác dụng vì NS là Cloudflare).
- Sửa lỗi sau khi cài: khung "Nhận xét buổi luyện tập" hiện đè lên form đăng nhập vì CSS ghi đè thuộc tính `hidden`. Đã thêm `[hidden] { display: none !important; }`.
- Thêm số phiên bản vào đường dẫn CSS/JS (`?v=...`) để Cloudflare và trình duyệt không dùng bản cũ.

### 6. Chuyển sang Google Gemini
- Máy chủ chọn được nhà cung cấp bằng `provider` trong `config.php`: `gemini` hoặc `anthropic`. Giao diện dùng chữ "AI" thay cho "Claude".
- `gemini-2.5-flash` đã ngừng cho người dùng mới (lỗi 404), nên đổi sang `gemini-3.5-flash`. Khi gặp lỗi 404, 429, 500 hoặc 503, máy chủ tự thử model dự phòng.
- Thử thật: AI mở lời trong 3 giây. Với câu "i want one latte big size", AI sửa thành "I would like a large latte, please." và giải thích bằng tiếng Việt (4 giây).

### 7. Thiết kế lại giao diện
- **Ý tưởng:** mỗi tình huống là một "cảnh diễn". Lời sửa lỗi như **nét bút đỏ của giáo viên** (nhãn viết tay "Nên nói", câu đúng gạch chân lượn sóng đỏ). Nói đúng thì có nhãn xanh "Chuẩn rồi!".
- Màu nhấn xanh cobalt, đỏ cho phần sửa bài, xanh lá cho nhiệm vụ xong. Có giao diện sáng và tối theo máy. Font: Bricolage Grotesque, Inter, Caveat.
- **Điện thoại:** hội thoại toàn màn hình, nút 🎤 to ở đáy. Bấm vòng tiến độ nhiệm vụ để mở bảng trượt (nhiệm vụ, từ vựng, giọng nói). Ô nhập cỡ chữ 16px để iPhone không tự phóng to.
- **Máy tính bảng:** lưới 3 cột, bảng trượt. **Máy tính:** lưới 4 cột, cột nhiệm vụ cố định.
- Nút micro hiện trạng thái: 🎤 Nói → ⏹ Tắt mic (đỏ) → ⏳ Chờ AI (xám).
- Đã kiểm tra bằng ảnh chụp Chrome ở 390px, 820px và 1366px, sáng và tối. Chưa thử trên điện thoại thật.

### 8. Tăng lượt dùng
- `default_daily_limit`: 60 → **300**. Tài khoản `thaihuy`, `nhuquynh`: 60 → **300** lượt/ngày.

## Cách vận hành

- **Cấp hoặc sửa tài khoản:** đăng nhập `admin` → **Quản trị**.
- **Đổi Gemini key:** mở Terminal trong 1Panel, chạy lần lượt:
  ```
  read -s -p "Dan key: " K; echo
  sed -i "s|'gemini_api_key' => '[^']*'|'gemini_api_key' => '$K'|" ~/domains/english.ezsolar.vn/config.php; unset K; echo XONG
  ```
- **Quay về Claude:** trong `config.php`, đổi `'provider' => 'gemini'` thành `'anthropic'` và điền `anthropic_api_key`.
- **Cập nhật code:** sửa trong `web/`, **đổi số `?v=` trong `index.html` và `admin.html`**, rồi tải lên `~/domains/english.ezsolar.vn`. Không ghi đè `config.php` và `data/`.
- **Thu hồi quyền SSH của khoá dự án:** trong Terminal của 1Panel, chạy `sed -i '/rp-deploy/d' ~/.ssh/authorized_keys`.

## Ghi chú quan trọng
- **Không có cách hợp lệ để người khác dùng gói Claude Pro của chủ dự án**, dù qua link artifact, GitHub Pages hay web riêng. Link artifact luôn tính lượt vào tài khoản của người mở. Chia sẻ đăng nhập hoặc token Pro là vi phạm điều khoản và có thể bị khoá tài khoản.
- Gemini gói miễn phí giới hạn số lượt mỗi phút và mỗi ngày. Khi nhiều người dùng cùng lúc, có thể gặp thông báo "hết lượt miễn phí". Ở gói miễn phí, Google có thể dùng nội dung trò chuyện để cải thiện sản phẩm.
- Micro không có trên Safari của iPhone. Trên iPhone người dùng gõ phím và nghe AI đọc. Muốn nói bằng micro thì dùng Chrome (Android) hoặc Chrome/Edge (máy tính).

## Việc còn lại
- [ ] **Đổi Gemini key:** key hiện tại đã dán trong chat. Tạo key mới ở https://aistudio.google.com/apikey, xoá key cũ, dán key mới bằng lệnh ở mục "Cách vận hành".
- [ ] **Đổi mật khẩu** đã dán trong chat lúc đầu (mật khẩu hosting/deploy), nếu chưa đổi.
- [ ] Thử web trên điện thoại thật (Android Chrome, iPhone Safari).
- [ ] (Tuỳ chọn) Bật trả phí Gemini nếu người dùng hay gặp lỗi "hết lượt miễn phí".
- [ ] (Tuỳ chọn) Chia sẻ artifact claude.ai nếu muốn người có tài khoản Claude dùng bản đó.
- [ ] Sau khi chép `D:\SSH-backup` sang nơi an toàn (USB, trình quản lý mật khẩu), xoá thư mục này khỏi ổ D.
