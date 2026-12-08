# RolePlay English: bản web (roleplay.englishpath.vn)

Từ 08/12/2026 bản web **không còn tự chạy độc lập** như trước. Tài khoản, lượt dùng, gọi AI và thanh toán đều do backend EnglishPath (Laravel, api.englishpath.vn, mã nguồn ở dự án IELTS Path `backend/`) xử lý. Thư mục này chỉ là giao diện tĩnh.

## Thành phần
- `index.html`, `assets/app.js`, `assets/app.css`, `assets/scenarios.js`: trang luyện nói.
- `assets/ep.js`: gọi API EnglishPath (token đăng nhập, nút Google, định dạng tiền và ngày).
- `admin.html`, `assets/admin.js`: quản lý gói RolePlay (cần tài khoản EnglishPath có quyền quản trị).
- `reset-password.html`: trang đặt lại mật khẩu (mở từ email).
- `api.php`: chỉ báo trình duyệt đang giữ bản cũ tải lại trang.

## Cập nhật
Sửa file, đổi số `?v=` trong các trang `.html`, rồi tải lên `~/domains/english.ezsolar.vn` (thư mục gốc của roleplay.englishpath.vn). Không xoá `config.php` và `data/` cũ (bản lưu tài khoản cũ, đã bị chặn truy cập từ web).

## Chạy thử trên máy
1. Chạy backend IELTS Path ở `http://localhost:8000` (`php artisan serve`).
2. Trong thư mục `web/`: `php -S localhost:5500`, mở `http://localhost:5500`. Trang tự dùng API local khi chạy ở localhost.
