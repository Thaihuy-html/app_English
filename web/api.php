<?php
// RolePlay English đã chuyển sang tài khoản EnglishPath (api.englishpath.vn), dùng chung với IELTS Path.
// File này chỉ còn để trình duyệt đang giữ bản cũ nhận được lời nhắc tải lại trang.
http_response_code(410);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
echo json_encode(['error' => 'RolePlay English đã cập nhật: đăng nhập bằng tài khoản EnglishPath. Hãy tải lại trang (Ctrl+F5).'], JSON_UNESCAPED_UNICODE);
