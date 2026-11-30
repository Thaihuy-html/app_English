<?php
// ===== CẤU HÌNH =====
// Đổi tên file này thành config.php rồi điền thông tin. KHÔNG đưa config.php lên GitHub.

return [
    // Nhà cung cấp AI: 'anthropic' (Claude) hoặc 'gemini' (Google Gemini, có gói miễn phí)
    'provider' => 'anthropic',

    // Gemini: lấy key miễn phí ở https://aistudio.google.com/apikey (bắt đầu bằng AIza)
    'gemini_api_key' => 'AIza...',
    'gemini_model' => 'gemini-3.5-flash-lite',
    // Model dự phòng, dùng lần lượt khi model chính lỗi
    'gemini_fallback_models' => ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'],
    // true = gửi song song model chính và model dự phòng đầu tiên, lấy câu về trước (nhanh hơn khi Gemini nghẽn, nhưng tốn gấp đôi token)
    'gemini_race' => false,

    // Claude: API key tạo ở https://console.anthropic.com (Settings → API Keys)
    'anthropic_api_key' => 'sk-ant-...',

    // Model dùng cho hội thoại. Haiku rẻ và nhanh; Sonnet hay hơn nhưng đắt hơn.
    // 'claude-haiku-5-5' | 'claude-sonnet-5-5'
    'model' => 'claude-haiku-5-5',

    // Tài khoản quản trị (bạn). Dùng để đăng nhập trang admin.html và cấp tài khoản cho người khác.
    'admin_username' => 'admin',
    'admin_password' => 'DOI-MAT-KHAU-NAY',

    // Gói dùng (mỗi câu nói = 1 lượt, chấm điểm = 1 lượt). Người dùng tự đăng ký được gói miễn phí;
    // gói tháng do quản trị viên bật trong trang quản trị (nút "+30 ngày") sau khi nhận tiền.
    'free_daily_limit' => 10,
    'paid_daily_limit' => 100,
    'plan_price' => 200000,          // giá gói tháng (đồng), hiện trong hộp "Mua thêm lượt"
    'admin_phone' => '0937456203',   // số điện thoại / Zalo để người dùng liên hệ mua gói

    // Số lượt tối đa mỗi ngày của tài khoản quản trị.
    'admin_daily_limit' => 300,
];
