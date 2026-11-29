# Nhật ký dự án RolePlay English

Web luyện giao tiếp tiếng Anh nhập vai cho người Việt.

- Mã nguồn: https://github.com/Thaihuy-html/app_English
- Trang web (GitHub Pages, cần bật trong Settings → Pages): https://thaihuy-html.github.io/app_English/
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

## Ghi chú quan trọng
- Không có cách hợp lệ để dùng tài khoản Claude Pro trên trang ngoài claude.ai, ví dụ GitHub Pages. Lấy token đăng nhập dán vào trang là vi phạm điều khoản và làm lộ tài khoản.
- Người khác dùng bản trong claude.ai: artifact phải được chia sẻ (Share), họ đăng nhập claude.ai và lượt dùng tính vào tài khoản của họ. Người ngoài tổ chức của chủ artifact **không có micro và giọng Claude**, chỉ gõ phím và nghe giọng trình duyệt.
- Người khác dùng bản API key: micro và giọng đọc trình duyệt dùng được, nhưng cần API key riêng của họ. Không có key thì chạy chế độ demo.

## Việc còn lại
- [ ] Bật GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.
- [ ] Chia sẻ artifact (nút Share trên claude.ai) nếu muốn người khác dùng.
- [ ] (Tuỳ chọn) Thêm chế độ rảnh tay, chờ 3 giây tự gửi và cách cuộn mới vào bản API key.
