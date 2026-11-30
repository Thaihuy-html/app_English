# Giao diện "Vở học trò" cho bản web

Ngày: 2026-11-30 · Phạm vi: chỉ bản web (`web/`, english.ezsolar.vn)

## Mục tiêu
Giao diện hiện tại đơn điệu. Đổi sang phong cách "vở học trò, bút đỏ" (mẫu C), hợp với chủ đề luyện nói có giáo viên sửa lỗi.

## Quyết định
- Phong cách: mẫu C, vở học trò.
- Chế độ tối: vở kẻ dòng nền xanh than (tự đổi theo cài đặt máy như hiện nay).
- Cách làm: viết lại `web/assets/app.css`. Không đổi `app.js` (giữ nguyên logic micro/giọng đọc). `index.html`, `admin.html` chỉ đổi phông chữ, màu `theme-color` và số `?v=`.

## Thiết kế
- **Nền:** giấy kem `#FBF7EC` với dòng kẻ xanh nhạt cách 24px. Tối: `#171B24`, dòng kẻ `#232A38`.
- **Màu:** mực `#1F2A44` (tối: `#E6E4DC`), bút đỏ `#D9472F`/`#E25C4A` (tối: `#FF7A68`), xanh lá cho "đúng", băng dính vàng `#FFE68A` (tối: `#C9A93A`).
- **Chữ:** tiêu đề Fraunces (có chân), chữ thường Inter, viết tay Caveat (từ nhấn, nhãn "Nên nói", "Chuẩn rồi!", điểm số).
- **Thẻ/nút/ô nhập:** viền mực 1.5–2px, bo góc nhỏ (6–8px), bóng cứng `3px 3px 0` màu mực (tối: đen).
- **Thẻ tình huống:** nghiêng xen kẽ ±0,8°, rê chuột thì thẳng lại và nhấc lên.
- **Nhãn băng dính:** dòng eyebrow và tiêu đề mục trong cột nhiệm vụ.
- **Hội thoại:** AI = thẻ trắng viền mực; người học = nền mực chữ sáng. Sửa lỗi: nhãn viết tay đỏ, câu đúng gạch chân lượn sóng đỏ. Khen: viết tay xanh lá.
- **Micro:** tròn, đỏ, viền mực, bóng cứng; giữ các trạng thái `on`, `ready`, `waiting` và hiệu ứng nhấp nháy.
- **Không đổi:** bố cục 3 cỡ màn hình, kích thước vùng chạm (≥ 44px), tên class mà `app.js`/`admin.js` dùng.

## Kiểm tra
- Chụp màn hình đăng nhập, chọn tình huống, hội thoại, bảng trượt, hộp chấm điểm, quản trị; cỡ 390px và 1280px; sáng và tối.
- Không có cuộn ngang ở 390px.
- Sau khi đưa lên: thử trên iPhone thật (micro vẫn chạy như trước).
