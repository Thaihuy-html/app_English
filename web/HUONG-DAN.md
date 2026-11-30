# Cài RolePlay English lên hosting Mắt Bão

Bản web có đăng nhập. Người dùng tự đăng ký (tên, số điện thoại, mật khẩu) và được 10 lượt miễn phí mỗi ngày; muốn nhiều hơn thì mua gói tháng (100 lượt/ngày), bạn bật gói trong trang quản trị. Phần AI dùng API key của bạn.

## Cần chuẩn bị
1. **Hosting Linux có PHP 7.4 trở lên.** Hầu hết gói hosting Linux của Mắt Bão đều đáp ứng. Gói Windows hosting thì không dùng được.
2. **Tên miền đã trỏ về hosting và đã bật SSL (https).** Trình duyệt chỉ cho dùng micro trên trang https.
3. **API key của Anthropic:**
   - Vào https://console.anthropic.com và đăng ký.
   - Vào **Billing** và nạp tiền (tối thiểu 5 USD).
   - Vào **API Keys**, bấm **Create Key** rồi chép key. Key bắt đầu bằng `sk-ant-`.

## Các bước cài
1. **Tải gói cài:** dùng file `roleplay-web.zip` trong thư mục `dist/` của dự án. Hoặc tải ZIP của repo trên GitHub rồi lấy thư mục `web/`.
2. **Đăng nhập trang quản lý hosting** (cPanel hoặc DirectAdmin, Mắt Bão gửi trong email) và mở **File Manager**.
3. Vào thư mục **public_html**, tạo thư mục mới **`english`** rồi vào trong đó. App sẽ chạy ở `tenmien.com/english/`.
   - ⚠️ Nếu tên miền đã có trang hoặc app khác (ví dụ `solar-app`), **không giải nén thẳng vào `public_html`** hay vào thư mục của app khác. Gói cài có `.htaccess`, `index.html` và `api.php`, có thể ghi đè file cùng tên và làm hỏng trang đang chạy.
   - Muốn địa chỉ riêng như `english.tenmien.com`: tạo **Subdomain** trong cPanel và trỏ vào thư mục `public_html/english`.
4. Bấm **Upload** và tải `roleplay-web.zip` lên. Sau đó bấm chuột phải vào file, chọn **Extract** để giải nén ngay tại thư mục đó.
   - Sau khi giải nén phải thấy `index.html`, `api.php`, `admin.html`, thư mục `assets/` và `data/`.
   - Nếu chúng nằm trong một thư mục con `web/`, hãy chuyển hết ra ngoài.
5. **Tạo file cấu hình:** đổi tên `config.sample.php` thành `config.php`, rồi bấm **Edit** và sửa:
   - `anthropic_api_key`: dán API key.
   - `admin_password`: đặt mật khẩu quản trị thật mạnh, có thể đổi luôn `admin_username`.
   - `free_daily_limit`, `paid_daily_limit`: số lượt mỗi ngày của gói miễn phí (10) và gói tháng (100).
   - `plan_price`, `admin_phone`: giá gói tháng và số điện thoại/Zalo hiện trong hộp "Mua thêm lượt".
   - Bấm **Save**.
6. **Cấp quyền ghi cho thư mục `data/`:** bấm chuột phải vào `data`, chọn **Permissions** (hoặc Change Permissions) và đặt **755**. Nếu sau này tạo tài khoản báo lỗi ghi file, đổi thành **775**.
7. **Kiểm tra PHP:** trong cPanel, mở **Select PHP Version** (hoặc PHP Selector) và chọn **PHP 8.x**. Đảm bảo extension **curl** đã bật (thường bật sẵn).

## Dùng thử
1. Mở `https://tenmien-cua-ban/` (hoặc `/hoc/`) và đăng nhập bằng tài khoản quản trị vừa đặt.
2. Người dùng tự đăng ký ở trang đầu. Khi có người mua gói tháng, bấm **Quản trị** ở góc trên, tìm tên hoặc số điện thoại rồi bấm **+30 ngày**. Bạn cũng có thể tự tạo tài khoản cho ai đó ở form phía trên.
3. Gửi cho họ địa chỉ trang, tên đăng nhập và mật khẩu.
4. Người dùng nên dùng **Chrome hoặc Edge trên máy tính**. Lần đầu bấm 🎤, trình duyệt hỏi quyền micro, chọn **Cho phép**.

## Chi phí
- Mỗi câu nói = 1 lượt, chấm điểm cuối buổi = 1 lượt. Lượt được đặt lại lúc 0 giờ (giờ Việt Nam).
- Với model Haiku, một buổi luyện khoảng 20 câu tốn khoảng vài trăm đến vài nghìn đồng. Xem số tiền đã dùng ở console.anthropic.com, mục **Usage**.
- Nên đặt **giới hạn chi tiêu mỗi tháng** trong console.anthropic.com (Settings → Limits) để không bị trừ quá tay.

## Bảo mật
- API key và mật khẩu quản trị nằm trong `config.php` trên hosting. Trình duyệt không bao giờ thấy chúng.
- Mật khẩu người dùng được mã hoá, kể cả bạn cũng không xem lại được. Quên thì đặt mật khẩu mới trong trang Quản trị.
- Nhập sai mật khẩu 10 lần thì bị chặn đăng nhập 15 phút.
- **Không đưa `config.php` lên GitHub.** File này đã được loại trừ sẵn bằng `.gitignore`.

## Cập nhật phiên bản mới
Chỉ tải lên và ghi đè các file `index.html`, `admin.html`, `api.php`, `lib.php` và thư mục `assets/`. **Đừng ghi đè** `config.php` và thư mục `data/`, vì chúng chứa cấu hình và tài khoản của bạn.

## Lỗi thường gặp
| Hiện tượng | Cách xử lý |
|---|---|
| "Chưa có file config.php" | Đổi tên `config.sample.php` thành `config.php` (bước 5) |
| "Không mở được data/…" | Cấp quyền ghi cho thư mục `data/` (bước 6) |
| "API key trong config.php không đúng" | Chép lại key từ console.anthropic.com |
| "Claude báo lỗi: … credit balance …" | Tài khoản API hết tiền, nạp thêm ở mục Billing |
| Bấm 🎤 không có gì | Trang phải chạy bằng **https**, dùng Chrome hoặc Edge, và cho phép micro |
