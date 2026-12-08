# RolePlay English dùng chung tài khoản và thanh toán SePay với IELTS Path

Ngày: 2026-12-08

## Mục tiêu
- roleplay.englishpath.vn đăng ký và đăng nhập giống ielts.englishpath.vn: email + mật khẩu, nút Google, quên mật khẩu qua email.
- Dùng **cùng một tài khoản** EnglishPath (cùng bảng `users` trong MySQL của IELTS Path).
- Thanh toán tự động: quét VietQR, SePay gọi webhook, gói tự bật. Không cần nhắn Zalo.

## Quyết định của chủ site
- **Gói tách riêng**: RolePlay có gói riêng, Premium IELTS giữ nguyên.
- **Gói RolePlay theo 1/3/12 tháng**: 200.000đ / 500.000đ / 1.600.000đ (sửa được trong `config/roleplay.php`). Gói trả phí 100 lượt/ngày, miễn phí 10 lượt/ngày.
- **4 tài khoản cũ**: người dùng đăng ký lại bằng email; admin đặt ngày hết hạn gói như cũ trong trang Quản trị. Hệ thống tài khoản file JSON cũ bị tắt.

## Kiến trúc
Laravel (api.englishpath.vn) là nơi duy nhất giữ tài khoản, lượt dùng và thanh toán.

- **Bảng `users`**: thêm cột `roleplay_until` (datetime, null là gói miễn phí).
- **Bảng mới `roleplay_usage`** (user_id, day, count): đếm lượt theo ngày giờ Việt Nam.
- **`config/roleplay.php`**: giới hạn lượt, danh sách gói, model Gemini, `ROLEPLAY_GEMINI_API_KEY` (trống thì dùng `GEMINI_API_KEY`).
- **API mới**, cần đăng nhập:
  - `GET /roleplay/me`
  - `POST /roleplay/chat`
  - `POST /roleplay/feedback`
  - `POST /roleplay/tts`

  Lời nhắc hệ thống, xử lý ghi âm, model dự phòng và làm sạch JSON được chuyển nguyên từ `web/lib.php` và `web/api.php` sang service `App\Services\Roleplay\RoleplayAi`.
- **Thanh toán**:
  - Gói RolePlay (`rp_month`, `rp_quarter`, `rp_year`) dùng chung bảng `orders`. Mã đơn bắt đầu bằng `RP`, gói IELTS vẫn bắt đầu bằng `IP`.
  - Webhook SePay hiện có nhận cả hai loại mã. `markPaid` cộng ngày vào `roleplay_until` hoặc `premium_until` tuỳ gói.
  - `GET /plans?product=roleplay` trả gói RolePlay. Mặc định vẫn trả gói IELTS, nên trang Bảng giá IELTS không đổi.
- **Quản trị**:
  - `/admin/users` trả thêm `roleplay_until` và số lượt hôm nay.
  - Thêm `POST /admin/users/{id}/roleplay` (đặt ngày hết hạn hoặc +30 ngày).
  - Trang `roleplay.../admin.html` gọi các API này.
- **Đăng ký từ RolePlay**:
  - Không bắt buộc `target_band`, mặc định 6.5.
  - Email quên mật khẩu nhận tham số `site=roleplay`: liên kết mở trang đặt lại mật khẩu của RolePlay, tiêu đề email ghi "EnglishPath".
- **CORS**: `FRONTEND_URL` thêm `https://roleplay.englishpath.vn`.

## Frontend RolePlay
- Phần đăng nhập gồm 3 thẻ: Đăng nhập, Đăng ký (họ tên, email, mật khẩu ≥ 8), Quên mật khẩu. Có nút "Đăng nhập bằng Google" và ghi chú "Dùng chung tài khoản với IELTS Path".
- Token Sanctum được lưu trong localStorage `englishpath:token`.
- Thêm trang `reset-password.html`.
- Hộp "Mua gói":
  1. Chọn 1/3/12 tháng.
  2. Hiện mã QR, số tài khoản và nội dung chuyển khoản.
  3. Cứ 4 giây tự kiểm tra đơn; khi đã thanh toán thì báo thành công và cập nhật lượt.
- Giữ giao diện "vở học trò".
- `web/api.php` chỉ còn trả lỗi 410 cho bản cũ. Thư mục `data/` cũ giữ làm bản lưu.

## Bên ngoài cần làm
- Google Cloud Console: thêm `https://roleplay.englishpath.vn` vào Authorized JavaScript origins của OAuth client "IELTS Path web".
- SePay: không đổi gì. Webhook và tài khoản ACB vẫn giữ nguyên.

## Kiểm thử
- Test Laravel (PHPUnit) cho:
  - gói và lượt dùng: hết lượt trả 429, lượt được đếm lại sau 0 giờ;
  - đơn có mã RP và webhook cộng đúng `roleplay_until`;
  - `/plans` lọc đúng gói theo sản phẩm;
  - quản trị đặt hạn gói;
  - đăng ký không cần band.

  Phần gọi AI được giả lập bằng `Http::fake`.
- Thử giao diện trên trình duyệt với API local.
- Sau khi deploy:
  - đăng ký thật một tài khoản thử;
  - tạo đơn và kiểm tra mã QR;
  - giả lập webhook ký đúng khoá cho một đơn thử giá 2.000đ (hoặc chủ site chuyển thật).
