# 🎭 RolePlay English

Trang web: https://thaihuy-html.github.io/app_English/

Web luyện giao tiếp tiếng Anh nhập vai cho người Việt.

## Tính năng
- 8 tình huống có sẵn: quán cà phê, sân bay, phỏng vấn xin việc, khách sạn, khám bệnh, mua sắm, hỏi đường, làm quen ở bữa tiệc. Bạn cũng có thể tự tạo tình huống.
- 3 trình độ: Cơ bản, Trung cấp, Nâng cao.
- Nói qua micro (nhận diện giọng nói) và nghe AI đọc câu trả lời (Chrome/Edge).
- Sửa lỗi sau mỗi câu, có giải thích bằng tiếng Việt, gợi ý câu trả lời 💡 và bản dịch.
- Danh sách nhiệm vụ cho từng tình huống, nhận xét và chấm điểm cuối buổi.
- **Chế độ demo** chạy kịch bản mẫu khi chưa có API key.
- **Chế độ AI** dùng Claude API: vào ⚙️ Cài đặt và nhập Anthropic API key. Key chỉ được lưu trong trình duyệt.

## Chạy
`index.html` là trang giới thiệu (cửa vào), có nút mở bản trong claude.ai. Bản dùng API key nằm ở `api.html`. Để chạy ở máy, mở `api.html` bằng trình duyệt, hoặc chạy:
```
npx serve .
```
(Micro cần chạy qua `localhost` hoặc `https`.)

## Lưu ý về API key
Gói Claude Pro/Max **không** bao gồm API key. API key được tạo và tính phí riêng tại https://console.anthropic.com.

## Bản dùng tài khoản Claude Pro (không cần API key)
Thư mục `pro/` chứa bản chạy trong claude.ai (Artifact). Bản này gọi Claude, đọc và nghe giọng nói bằng tài khoản Claude của người xem.
- Sửa mã ở `pro/src/`, rồi chạy `sh pro/build.sh` để ghép thành `pro/roleplay-pro.html`.
- Trang chỉ hoạt động khi mở trong claude.ai.

## Bản web có đăng nhập (cài lên hosting PHP, ví dụ Mắt Bão)
Thư mục `web/` chứa bản có trang đăng nhập và trang quản trị để cấp tài khoản. Phần AI dùng API key của chủ app, đặt trên máy chủ. Gói cài sẵn nằm ở `dist/roleplay-web.zip`. Cách cài xem trong [web/HUONG-DAN.md](web/HUONG-DAN.md).
