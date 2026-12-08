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
- **AI:** Google Gemini, **key trả phí**. Mỗi lượt gọi **1 model** `gemini-3.5-flash-lite` (tắt suy nghĩ ngầm); khi lỗi thì lần lượt thử `gemini-3.5-flash`, `gemini-3.1-flash-lite`, `gemini-flash-lite-latest`. Khoảng **1,5–2 giây** và **300–500 token** mỗi lượt.
- **Tài khoản:** quản trị `admin` (mật khẩu chỉ nằm trong `config.php` trên máy chủ); người dùng `thaihuy`, `nhuquynh`.
- **Lượt dùng:** 300 lượt/ngày cho mỗi người dùng và cho tài khoản mới. Quản trị 300 lượt/ngày.
- **Nói bằng micro, đã chạy trên iPhone thật (Safari):** chạm 🎤 một lần cho cả buổi, nói liên tục nhiều câu, nghe được giọng AI. Ngừng nói 2 giây thì tự gửi.
  - iPhone/iPad: ghi âm WAV gửi Gemini (vừa nghe vừa trả lời); giọng AI do Gemini tạo (`gemini-3.8-flash-lite-tts`), phát bằng thẻ `<audio>`. Từ lúc ngừng nói đến lúc nghe AI đáp khoảng 6–7 giây.
  - Máy tính, Android: nhận giọng nói của trình duyệt (chữ hiện ngay khi nói), giọng đọc của trình duyệt.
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

### 9. Tăng tốc độ trả lời
- **Nguyên nhân chậm** (đo trên máy chủ với lời nhắc thật): gói miễn phí của Gemini rất chập chờn. `gemini-3.5-flash` "suy nghĩ ngầm" khoảng 500 token trước khi trả lời, có lần mất 45 giây, có lần treo 60 giây, nhiều lần báo quá tải 503. Mã cũ còn chờ tới 60 giây cho mỗi model rồi mới thử model khác.
- **Đã sửa:**
  - Tắt suy nghĩ ngầm (`thinkingLevel: minimal`). Model không hỗ trợ thì tự gửi lại không kèm tuỳ chọn này.
  - **Gửi song song** tới 2 model bằng `curl_multi` và lấy câu về trước. Model chính đổi sang `gemini-3.5-flash-lite` (nhanh nhất, khoảng 1,2–1,8 giây).
  - Mỗi model chỉ chờ tối đa 10 giây, sau đó chuyển sang model dự phòng.
  - **Kiểm tra định dạng:** model "lite" đôi khi trả JSON lặp hoặc hỏng. Hàm `clean_json()` lấy đối tượng JSON hợp lệ đầu tiên có khoá bắt buộc (`reply` cho hội thoại, `scores` cho chấm điểm). Câu trả lời hỏng bị bỏ để lấy câu của model khác. Trình duyệt chỉ nhận JSON đã chuẩn hoá.
- **Kết quả đo lại trên english.ezsolar.vn:** 8 lượt hội thoại, 6 lượt mất 1,6–2,5 giây, 2 lượt mất 7–11 giây (Gemini miễn phí bị nghẽn), 0 lượt lỗi định dạng. Chấm điểm 2,2–2,6 giây.
- Vẫn có lúc chậm vì gói miễn phí. Muốn ổn định: bật trả phí Gemini hoặc chuyển `provider` sang `anthropic` (Claude Haiku).

### 10. Chuyển sang key Gemini trả phí
- Đo từng model, 4 lần mỗi model: `gemini-flash-lite-latest` 1,1–1,3s, `gemini-3.5-flash-lite` 1,2–1,7s, `gemini-3.1-flash-lite` 1,6–2,0s, `gemini-3.5-flash` 1,6–2,1s, `gemini-3.8-flash` 3,0–4,2s, `gemini-flash-latest` 5,9–7,2s. Không lượt nào lỗi hay treo.
- Giữ cấu hình: chạy song song `gemini-3.5-flash-lite` và `gemini-3.5-flash`.
- Đo qua app: **8/8 lượt thành công, 1,5–2,9 giây**.

### 11. Giảm hao token
- **Nguyên nhân hao:** (1) gửi song song 2 model nên tốn gấp đôi; (2) mỗi lượt gửi lại tới 40 tin cũ, câu cũ của AI kèm cả bản dịch, gợi ý, lời sửa; (3) luôn tạo bản dịch tiếng Việt dù người dùng tắt; (4) lời nhắc hệ thống dài.
- **Đã sửa:**
  - Mặc định chỉ gọi 1 model. Bật lại chạy song song bằng `gemini_race => true` trong `config.php` nếu Gemini hay nghẽn.
  - Chỉ gửi **12 tin gần nhất** (6 lượt). Câu cũ của AI rút gọn còn `{"reply": "..."}`. Tiến độ nhiệm vụ vẫn cộng dồn ở trình duyệt.
  - **Chỉ dịch khi bật "Hiện bản dịch tiếng Việt"** (trình duyệt gửi `vi: true`). Câu cũ không có bản dịch nếu lúc đó đang tắt.
  - Lời nhắc hệ thống viết gọn lại, câu trả lời 1–2 câu ngắn, 2 câu gợi ý thay vì 3.
  - API trả thêm `tokens` (số token Google báo) để theo dõi.
- **Đo trên cùng đoạn hội thoại 8 lượt (gọi Gemini thật):** cũ **14.413 token**, mới **3.159 token**, giảm khoảng **78%**.
- **Thử qua app thật:** 5 lượt, mỗi lượt 312–489 token, 1,5–3,6 giây, sửa lỗi vẫn đúng.

### 12. Giảm thời gian chờ im lặng
- Web english.ezsolar.vn: người dùng ngừng nói **2 giây** thì câu được tự gửi (trước là 3 giây). Sửa `SILENCE_MS` trong `web/assets/app.js`.
- Bản trong claude.ai cũng đổi sang **2 giây** (`pro/src/app-pro.js`, đã build lại và publish lên artifact).

### 13. Sửa micro trên iPhone (Safari)
- **Lỗi:** trên iPhone chỉ nói được câu đầu tiên. Từ câu thứ 2, app tự bật lại micro sau khi AI đọc xong, nhưng Safari **chỉ cho mở micro ngay trong lúc người dùng chạm**. Safari không báo lỗi, nên nút vẫn hiện "Tắt mic" mà micro không thu gì.
- **Sửa:**
  - Trên iPhone/iPad (nhận ra qua trình duyệt): **"Chạm để nói"**. Sau khi AI đọc xong, nút 🎤 chuyển màu xanh, nhấp nháy, ghi "Chạm để nói". Chạm một lần rồi nói; câu được gửi khi ngừng nói hoặc khi Safari kết thúc nghe. Đang nghe mà chạm lần nữa thì gửi ngay.
  - Trên các máy khác: nếu trình duyệt báo chặn hoặc không mở được micro sau 2,5 giây, app tự chuyển sang kiểu "Chạm để nói" thay vì im lặng.
  - Nút micro có 4 trạng thái: 🎤 Nói → ⏹ Đang nghe / Tắt mic (đỏ) → ⏳ Chờ AI (xám) → 🎤 Chạm để nói (xanh, chỉ trên iPhone).
- **Đã thử** bằng Chrome chạy ngầm giả làm iPhone, với micro và giọng đọc giả: câu 1, chạm, câu 2 đều được nhận và gửi; nút trở lại "Chạm để nói" sau mỗi lượt. **Chưa thử trên iPhone thật.**

### 14. iPhone: nói liên tục, không cần chạm mỗi câu
- **Vấn đề:** kiểu "Chạm để nói" ở mục 13 bất tiện. Nguyên nhân gốc: tính năng nhận giọng nói của Safari bắt chạm mỗi lần bật.
- **Cách mới trên iPhone/iPad:** micro kiểu ghi âm thường (`getUserMedia`), **chạm 🎤 một lần cho cả buổi**:
  - Micro giữ mở suốt buổi. App đo âm lượng để biết lúc **bắt đầu nói** (vượt ngưỡng 150 ms, có giữ 0,4 giây trước đó để không mất âm đầu) và **ngừng nói** (im 2 giây). Ngưỡng tự điều chỉnh theo tiếng ồn nền. Tiếng động ngắn dưới 0,4 giây bị bỏ qua. Mỗi câu tối đa 40 giây.
  - Lúc AI đang trả lời và đọc, app bỏ qua mọi tiếng thu được. Micro có bật khử tiếng vọng, giảm ồn, tự cân âm lượng.
  - Câu nói được đóng gói thành **WAV 16 kHz một kênh** (khoảng 32 KB/giây), gửi lên máy chủ. **Gemini vừa nghe, vừa chép lại câu (`heard`, giữ nguyên lỗi), vừa sửa và trả lời trong 1 lần gọi.** Không nghe rõ thì báo "Mình chưa nghe rõ, bạn nói lại nhé."
  - Bong bóng của người dùng hiện "🎤 …" trước, rồi thay bằng câu AI nghe được.
- **Máy tính, Android:** giữ cách cũ (nhận giọng nói của trình duyệt, chữ hiện ngay khi nói). Kiểu "Chạm để nói" chỉ còn là dự phòng.
- **Máy chủ:** `api.php` nhận thêm `audio` (base64 WAV, tối đa khoảng 45 giây), chỉ khi dùng Gemini. `lib.php` gửi audio qua `inlineData`.
- **Đã kiểm tra:**
  - Đưa 2 câu đọc bằng giọng Windows (cách nhau 3 giây im lặng) vào bộ nhận biết: tách đúng 2 câu (4,0 giây và 3,1 giây).
  - Gemini chép lại 2 file WAV do app tạo: "I want one latte, big size." và "to go please". Đúng.
  - Gửi ghi âm qua máy chủ thật: nghe đúng, sửa đúng, 2,9 giây, khoảng 520 token (gõ phím khoảng 350 token).
  - Giao diện giả iPhone không lỗi JavaScript.
- **Chưa thử trên iPhone thật.** Cần xem giọng đọc của AI có bị nhỏ hoặc phát ra loa thoại khi micro đang mở không (iPhone đôi khi làm vậy).

### 15. iPhone vẫn chỉ nói được câu đầu: tự sửa micro + chẩn đoán
- **Báo lỗi:** sau mục 14, iPhone vẫn chỉ nhận câu đầu tiên.
- **Phỏng đoán:** khi Safari phát giọng đọc của AI, iPhone tạm dừng âm thanh của trang (AudioContext chuyển sang "interrupted"/"suspended") và/hoặc tắt tiếng micro (track muted, chỉ thu số 0), rồi không tự mở lại. Cũng có thể Safari dùng trang cũ đã lưu.
- **Đã sửa:**
  - Sau mỗi lần AI đọc xong: gọi `rebuildMic()` để đánh thức AudioContext; nếu micro đã bị ngắt thì mở lại micro và nối vào bộ xử lý cũ.
  - Bộ canh mỗi 0,5 giây (`checkAudio`): không nhận khung âm thanh quá 1,2 giây, toàn im lặng tuyệt đối quá 1,5 giây, track bị tắt tiếng, hoặc AudioContext không chạy thì tự sửa. Tự sửa 4 lần không được thì nút hiện "Chạm để nói"; chạm vào thì mở lại micro.
  - `AudioContext.onstatechange`: bị dừng thì tự đánh thức.
  - `.htaccess`: trang HTML gửi `Cache-Control: no-cache` để điện thoại luôn lấy bản mới.
  - **Bảng chẩn đoán:** mở `https://english.ezsolar.vn/#debug` để thấy trạng thái micro (mode, ac, track, khung, rms, nói, sửa, lỗi).
- **Đã kiểm tra bằng giả lập:** câu 1 được gửi → giả iPhone ngắt (AudioContext interrupted, micro tắt tiếng, khung toàn 0) → phát hiện micro chết → tự sửa (AudioContext chạy lại, mở lại micro 1 lần) → câu 2 được gửi. **Chưa thử trên iPhone thật.**

### 16. Nguyên nhân thật trên iPhone: giọng đọc Safari làm Safari tắt tiếng micro
- **Bằng chứng:** ảnh chụp iPhone (Safari, không tai nghe) cho thấy câu 1 được nghe đúng ("Hello, nice to meet you too."). Sau khi AI đọc câu trả lời, **biểu tượng micro trên thanh địa chỉ Safari có gạch chéo**, tức Safari đã tắt tiếng micro. Mở lại micro từ trang không gỡ được.
- **Sửa (hai lớp, tự chọn):**
  1. Trên iPhone khi micro đang mở: **tắt hẳn micro trong lúc đọc** bằng giọng Safari (`releaseMic`), đọc xong mở lại micro.
  2. 1,5 giây sau khi mở lại, nếu micro vẫn bị tắt tiếng (`verifyMicSoon`): **chuyển sang giọng đọc do Gemini tạo** cho các lượt sau (`ttsMode = "server"`). Âm thanh phát qua cùng AudioContext với micro, giống ứng dụng gọi điện, nên Safari không tắt tiếng micro. Lượt đang hỏng sẽ hiện "Chạm để nói" để mở lại micro bằng một cú chạm.
- **Máy chủ:** thêm `POST api.php?action=tts`, gọi `gemini-2.5-flash-preview-tts` (dự phòng `gemini-3.1-flash-tts-preview`), giọng "Kore", trả về PCM 24 kHz. Đo: khoảng 4,1 giây cho 3 giây âm thanh, khoảng 100–200 token âm thanh mỗi câu. Đổi model/giọng bằng `gemini_tts_model`, `gemini_tts_voice` trong `config.php`.
- Khi bấm 🔊 trong lúc micro đang nghe, app tạm bỏ qua tiếng thu được để không thu lại giọng đọc.
- **Đã kiểm tra bằng giả lập:** lượt 1 đọc bằng giọng Safari → micro mở lại vẫn bị tắt tiếng → chuyển sang giọng Gemini; lượt 2 đọc bằng giọng Gemini → micro còn sống. Gọi `tts` trên máy chủ thật: HTTP 200, 4,1 giây. **Chưa thử trên iPhone thật.**
- Bảng chẩn đoán `#debug` có thêm `giọng=browser|server`.

### 17. iPhone dùng giọng Gemini ngay từ đầu
- Báo lỗi: "cả Chrome và Safari đều không nói được" (trên iPhone, Chrome dùng chung bộ máy WebKit với Safari).
- Trên iPhone/iPad, khi micro đang mở, **luôn dùng giọng đọc Gemini ngay từ đầu** (`ttsMode = "server"`), không thử giọng Safari trước, để lượt đầu không bị Safari tắt tiếng micro.
- Suýt gây lỗi tải trang (dùng `IS_IOS` trước khi khai báo). Đã sửa và kiểm tra bằng cách chạy cả file trong môi trường giả iPhone Chrome.
- Đang chờ ảnh chụp `#debug` từ iPhone để biết chính xác chỗ hỏng.

### 18. iPhone: câu 2 đã chạy; sửa "không nghe giọng AI" và "xử lý chậm"
- **Kết quả từ iPhone:** câu thứ 2 đã nói được (lỗi Safari tắt tiếng micro đã hết), nhưng xử lý rất chậm và không nghe giọng AI.
- **Không nghe giọng AI:** giọng Gemini trước đây phát qua AudioContext. Trên iPhone, kiểu phát này bị nút gạt im lặng (Ring/Silent) chặn, hoặc bị đẩy ra loa thoại. Đã đổi sang phát bằng **thẻ `<audio>` thường** (không bị nút gạt chặn, ra loa ngoài), mở khoá trong cú chạm 🎤 đầu tiên. Nếu thẻ `<audio>` bị chặn thì phát qua AudioContext như cũ. Máy chủ luôn trả về WAV (tự thêm đầu WAV nếu Gemini trả PCM).
- **Chậm:** một lượt gồm chờ im 2 giây, gửi ghi âm, AI trả lời khoảng 3 giây, tạo giọng 4–6 giây.
  - Đổi model giọng sang `gemini-3.8-flash-lite-tts`, bỏ lời dặn "Say in…": đo 2,3–3,0 giây (trước 3,7–5,8 giây).
  - Tách câu trả lời thành câu đầu và phần còn lại, **tạo giọng song song**; câu đầu phát ngay khi xong (khoảng 2–3 giây), phần sau được tạo trong lúc đang đọc.
- **Đã kiểm tra:** `tts` trên máy chủ thật trả WAV 24 kHz trong 3,1–3,6 giây. Giả lập iPhone: đọc bằng giọng Gemini qua `<audio>`, micro vẫn nghe tiếp.
- ✅ **Đã xác nhận trên iPhone thật (Safari, không tai nghe):** nói liên tục nhiều câu, không cần chạm lại, nghe được giọng AI. Người dùng báo "ok rồi".
- **Tóm tắt hành trình sửa micro trên iPhone (mục 13–18):** nhận giọng nói của Safari bắt chạm mỗi lần (mục 13) → chuyển sang ghi âm + Gemini nghe (mục 14) → Safari vẫn tắt tiếng micro sau khi AI đọc (ảnh chụp: biểu tượng micro gạch chéo trên thanh địa chỉ) → nguyên nhân là **giọng đọc có sẵn của Safari** → dùng giọng Gemini (mục 16–17) → giọng Gemini qua AudioContext không nghe được → phát bằng thẻ `<audio>` (mục 18).

### 19. Thêm tình huống "Gọi món ở nhà hàng" 🍽️
- AI là Daniel, phục vụ bàn ở một nhà hàng tại Chicago; người học là thực khách.
- 4 nhiệm vụ: xin thực đơn / hỏi món nên thử; gọi món chính và đồ uống; hỏi thành phần hoặc báo dị ứng; gọi tính tiền và thanh toán.
- 10 từ/cụm từ: menu, starter / main course / dessert, I'd like…, What do you recommend?, medium-rare / well-done, allergic to, side dish, the check / the bill, tip, Can I get this to go?
- 6 câu mẫu cho chế độ demo (bản API key).
- Thêm vào `scenarios.js` (dùng chung), chép sang `web/assets/scenarios.js`, build lại bản claude.ai và đưa lên. Số tình huống 8 → **9** trên trang giới thiệu GitHub Pages và trang web.
- **Thử thật trên english.ezsolar.vn:** AI mở lời như phục vụ bàn (1,7 giây). Với câu "i want eat one steak and i am allergy with peanut", AI sửa thành "I want to eat a steak, and I am allergic to peanuts." và giải thích dùng "allergic to" thay vì "allergy with" (1,7 giây).

### 20. Máy tính lại phải "Chạm để nói" mỗi câu (lỗi do phần dự phòng cho iPhone)
- **Báo lỗi:** trên máy tính Windows, nút hiện "Chạm để nói", mỗi câu phải bấm lại, dù trước đây đã chạy rảnh tay.
- **Nguyên nhân:** phần dự phòng thêm ở mục 13 quá nhạy. Chỉ cần nhận giọng nói của Chrome/Edge bật lại lỗi **một lần** (start() báo lỗi khi phiên cũ chưa đóng, hoặc Edge bật micro chậm hơn 2,5 giây, hoặc báo "not-allowed" tạm thời) là app chuyển hẳn sang "Chạm để nói" cho cả buổi.
- **Sửa (`srRetry`):**
  - Lỗi khi bật lại thì **tự thử lại** (chờ 0,4 / 0,8 giây). Chỉ sau **3 lần** liên tiếp thất bại mới chuyển sang "Chạm để nói" và báo cho người dùng.
  - Thời gian chờ micro bật lên tăng từ 2,5 lên **5 giây**. Quá hạn thì thử lại, không chuyển hẳn.
  - Đang ở "Chạm để nói" mà chạm một lần chạy được thì **quay lại chế độ rảnh tay** (máy tính, Android). Mỗi lần bấm 🎤 để bắt đầu cũng thử lại chế độ rảnh tay từ đầu.
- **Đã kiểm tra bằng giả lập Edge trên Windows:** bật lại lỗi một lần, bật chậm 3,5 giây, bị từ chối một lần → đều **tự nghe tiếp, không cần chạm**. Lần nào cũng lỗi → sau 3 lần mới hiện "Chạm để nói".

### 21. Giao diện mới "vở học trò" cho bản web (2026-11-30)
- Người dùng thấy giao diện cũ đơn điệu. Chọn mẫu **C. Vở học trò, bút đỏ** trong 3 mẫu (A tươi sáng, B hiện đại tím, C vở học trò). Chế độ tối: **vở kẻ dòng nền xanh than**. Chỉ làm cho bản web, chưa đổi bản claude.ai/GitHub Pages.
- Thiết kế: `docs/superpowers/specs/2026-11-30-giao-dien-vo-hoc-tro-design.md`.
- **Chỉ viết lại `web/assets/app.css`**, giữ nguyên `app.js` (logic micro/giọng đọc không đổi). `index.html`, `admin.html`: phông Fraunces thay Bricolage Grotesque, màu `theme-color`, `?v=202611301500`.
- Nền giấy kẻ dòng; thẻ/nút viền mực, bóng cứng; thẻ tình huống nghiêng xen kẽ, ô biểu tượng 4 màu; nhãn băng dính vàng; lời sửa khung đỏ nét đứt, câu đúng gạch chân lượn sóng; câu gợi ý như giấy nhớ; điểm số viết tay đỏ; micro tròn đỏ.
- **Đã kiểm tra:** chụp bằng Playwright (Chrome có sẵn, API giả) ở 390px và 1280px, sáng và tối: không lỗi trang, không cuộn ngang. Đưa lên máy chủ (bản cũ sao lưu ở `~/bak-giaodien/`), trang thật tải đúng CSS và phông mới.
- **Chưa thử trên iPhone thật** sau khi đổi giao diện.
- Phông viết tay Caveat hiển thị tiếng Việt có dấu hơi nguệch ngoạc; nếu khó đọc thì đổi các chỗ đó sang chữ thường màu đỏ.

### 22. Thêm tình huống "Đặt tour du lịch" 🧳 và giao diện mới cho bản claude.ai (2026-11-30)
- **Tình huống mới:** AI là Chloe, nhân viên quầy thông tin du lịch ở Sydney; người học là khách du lịch muốn hỏi điểm tham quan và đặt tour trong ngày (Blue Mountains, du thuyền, Bondi…).
  - 4 nhiệm vụ: hỏi điểm/tour nên đi; hỏi lịch trình và giờ đón; hỏi giá và những gì đã bao gồm; đặt tour và thanh toán.
  - 10 từ/cụm từ: sightseeing, a day trip, itinerary, pick-up / drop-off, What's included?, entrance fee, guided tour, book / make a reservation, Is there a discount?, Do I need to bring anything?
  - 6 câu mẫu cho chế độ demo.
  - Thêm vào `scenarios.js`, chép sang `web/assets/scenarios.js`. Số tình huống 9 → **10** trên trang web, trang giới thiệu GitHub Pages (thêm dòng 🧳). `api.html` dùng chung `scenarios.js` nên tự có.
- **Bản claude.ai:** đổi `pro/src/head.html` sang giao diện "vở học trò" (cùng màu, phông, kiểu thẻ với bản web; nền tối theo cả `prefers-color-scheme` và `data-theme`). `app-pro.js` chỉ đổi phần hiển thị lời sửa lỗi sang kiểu bút đỏ (`note fix/good/sys`). Thêm `[hidden]{display:none!important}`. Build lại và cập nhật artifact (phiên bản 10, giữ capability `sample`, `tts`, `dictation`).
- Bản web: `?v=202611301700`, đưa `index.html`, `admin.html`, `assets/scenarios.js` lên máy chủ. Gói `dist/roleplay-web.zip` đã đóng lại.
- **Đã kiểm tra:** chụp bằng Playwright bản claude.ai (sáng/tối, 390px và 1280px, hội thoại tình huống du lịch, hộp chấm điểm): không lỗi, không cuộn ngang. Trang web thật đã có "10 tình huống" và file tình huống mới.
- **Chưa thử trò chuyện thật** với tình huống du lịch (bước gọi AI bằng tài khoản quản trị bị chặn quyền). Nên thử một lượt trên web và trong claude.ai.

### 23. Bán gói: tự đăng ký miễn phí 10 lượt/ngày, gói tháng 200k = 100 lượt/ngày (2026-11-30)
- **Đăng ký:** thẻ Đăng nhập / Đăng ký trên trang đầu. Đăng ký cần tên đăng nhập, số điện thoại (chuẩn hoá về 0xxxxxxxxx, nhận cả +84), mật khẩu ≥ 6 ký tự; xong tự đăng nhập. Mỗi SĐT 1 tài khoản; mỗi địa chỉ mạng tối đa 3 tài khoản/ngày (`data/register_attempts.php`).
- **Gói:** miễn phí 10 lượt/ngày; gói tháng 100 lượt/ngày đến hết ngày `plan_until` (giờ VN), hết hạn tự về miễn phí. Admin vẫn 300. Bỏ số lượt riêng từng người (`daily_limit` cũ bị bỏ qua) → **mọi tài khoản cũ về gói miễn phí**.
- **Mua thêm lượt:** người dùng miễn phí thấy nút vàng "Mua thêm lượt"; hết lượt thì hộp mua tự mở. Hộp hiện so sánh 10 / 100 lượt, giá 200.000đ, 3 bước (nhắn Zalo/gọi 0937456203, gửi tên đăng nhập có nút Chép, chuyển khoản), nút **Nhắn Zalo** (zalo.me/0937456203) và **Gọi**.
- **Quản trị:** bảng có SĐT (bấm để mở Zalo), gói (Miễn phí / Tháng đến … / Hết hạn …), lượt hôm nay; người mới lên đầu; ô tìm theo tên/SĐT; dòng tổng (số tài khoản, số đang trả phí, số đăng ký hôm nay). Nút **"+30 ngày"**: còn hạn thì cộng nối tiếp, hết hạn thì tính từ hôm nay. Form sửa: SĐT, mật khẩu, ngày hết hạn gói (trống = miễn phí), tên hiển thị, khoá.
- **API mới:** `POST register`, `POST user_extend`; `me` trả thêm `plan`, `plan_until`, `shop`. Cấu hình (mặc định trong code, không cần sửa `config.php`): `free_daily_limit` 10, `paid_daily_limit` 100, `plan_price` 200000, `admin_phone` '0937456203'. `default_daily_limit` không còn dùng.
- **Sửa lỗi cũ:** web chạy sau Cloudflare nên máy chủ chỉ thấy IP của Cloudflare → chống dò mật khẩu có thể khoá nhầm nhiều người. Nay đọc `CF-Connecting-IP` (`client_ip()`).
- **Sửa phông dự phòng:** Georgia hiển thị dấu tiếng Việt bị vỡ ("tiê ́ng") khi Fraunces chưa tải xong → đổi sang Times New Roman (cả bản web và bản claude.ai, đã cập nhật artifact).
- **Đã kiểm tra trên máy (PHP 8.2, máy chủ thử):** đăng ký đúng/sai (trùng SĐT, trùng tên, SĐT sai, tên admin, mật khẩu ngắn), giới hạn 3 tài khoản/IP, hết 10 lượt → 429 + hộp mua, +30 ngày hai lần (30/12 → 29/01), đặt ngày quá khứ → về miễn phí, người thường gọi `user_extend` → 403, tài khoản cũ → 10 lượt. Chụp màn hình điện thoại/máy tính, sáng/tối: không lỗi, không cuộn ngang.
- **Đưa lên:** `?v=202611302100`; sao lưu bản cũ và dữ liệu ở `~/bak-dangky-202611301737/`. Trên trang thật đã thử các bước không tạo tài khoản (SĐT sai, tên admin, `user_extend` khi chưa đăng nhập). **Chưa đăng ký thử tài khoản thật** trên english.ezsolar.vn.
- Giới hạn đã biết: ai gọi thẳng vào máy chủ (không qua Cloudflare) có thể giả `CF-Connecting-IP` để lách giới hạn 3 tài khoản/ngày; vẫn bị chặn 1 SĐT/1 tài khoản.

### 24. Thêm tình huống "Đi siêu thị" 🛒 (2026-11-30)
- AI là Mia, nhân viên một siêu thị ở Toronto (vừa chỉ chỗ hàng vừa đứng quầy thu ngân); người học là khách đi chợ.
- 4 nhiệm vụ: hỏi chỗ để món hàng; hỏi giá hoặc khuyến mãi; hỏi về hàng tươi (hạn dùng, cân ký); thanh toán ở quầy (túi, thẻ thành viên).
- 10 từ/cụm từ: aisle, Where can I find…?, on sale / buy one, get one free, best before / expiry date, a carton of milk / a dozen eggs, per kilo, fresh / frozen, checkout / cashier, reusable bag, loyalty card. 6 câu mẫu cho chế độ demo.
- Số tình huống 10 → **11** (trang web, GitHub Pages). Bản web `?v=202611302200` đã đưa lên; artifact claude.ai phiên bản 12; gói zip đóng lại.
- **Đã kiểm tra:** file tình huống chạy được (11 tình huống), trang thật hiện "11 tình huống" và tải được tình huống mới. Chưa trò chuyện thật với tình huống này.

### 25. Thông tin liên hệ ở trang đăng nhập (2026-11-30)
- Khung "Liên hệ · mua gói tháng" dưới danh sách giới thiệu: số **0937 456 203** viết tay màu đỏ (bấm để gọi), nút **Zalo** và **Gọi**. Dưới nút Đăng nhập: "Quên mật khẩu? Nhắn Zalo 0937456203".
- Số điện thoại ghi thẳng trong `index.html` (trang chưa đăng nhập chưa đọc được cấu hình); nếu đổi số thì sửa cả `index.html` và `admin_phone` trong `config.php`.
- Kiểm tra: chụp 360px, 390px, 1280px, không cuộn ngang. Đã đưa lên (`?v=202611302300`).

### 26. Thêm tình huống "Đi khám nha sĩ" 🦷 (2026-11-30)
- AI là Dr. Kim, nha sĩ ở một phòng khám tại Seattle; người học bị đau răng vài ngày, đến khám.
- 4 nhiệm vụ: mô tả chỗ đau răng; nói mức độ đau, ê buốt khi nào; hỏi cách điều trị và chi phí; đặt lịch hẹn tái khám.
- 10 từ/cụm từ: toothache, cavity / filling, sensitive to cold / hot, my gums are bleeding, check-up / cleaning, wisdom tooth, numb / anesthetic, X-ray, Will it hurt?, follow-up appointment. 6 câu mẫu cho chế độ demo.
- Số tình huống 11 → **12** (trang web, GitHub Pages). Bản web `?v=202611302330` đã đưa lên; artifact claude.ai phiên bản 13; gói zip đóng lại.
- **Đã kiểm tra:** file tình huống chạy được (12 tình huống), trang thật hiện "12 tình huống" và tải được tình huống mới. Chưa trò chuyện thật với tình huống này.

### 27. Dùng chung tài khoản EnglishPath và thanh toán tự động SePay (2026-12-08)
- roleplay.englishpath.vn **bỏ kho tài khoản riêng** (file `data/users.php`). Đăng nhập/đăng ký giống ielts.englishpath.vn: **email + mật khẩu**, **nút Google**, **quên mật khẩu qua email** (link về `roleplay.englishpath.vn/reset-password.html`). Cùng một tài khoản cho cả IELTS Path và RolePlay.
- Tài khoản, lượt dùng và thanh toán nằm ở Laravel của IELTS Path (`D:\ielts 6.0\backend`, commit `7bbac13`, api.englishpath.vn):
  - cột `users.roleplay_until`, bảng `roleplay_usage` (lượt theo ngày giờ VN);
  - API `/roleplay/me`, `/roleplay/chat`, `/roleplay/feedback`, `/roleplay/tts` (chuyển nguyên lời nhắc và cách gọi Gemini từ `lib.php` cũ);
  - gói **RolePlay 1/3/12 tháng: 200k / 500k / 1,6 triệu**, 100 lượt/ngày; miễn phí 10 lượt/ngày. Mã đơn `RP…` (IELTS vẫn `IP…`), dùng chung webhook SePay và tài khoản ACB.
  - **Mua gói bên nào dùng bên đó:** gói RolePlay chỉ cộng `roleplay_until`, Premium IELTS chỉ cộng `premium_until`.
- Hộp "Mua gói": chọn gói → mã VietQR + số tài khoản + nội dung → cứ 4 giây tự kiểm tra → báo thành công, cập nhật lượt.
- Trang Quản trị RolePlay (`admin.html`): đăng nhập bằng tài khoản EnglishPath có quyền quản trị (như IELTS). Tìm theo email/tên, **+30 ngày**, **Đặt ngày** hết hạn, **Kết thúc** gói; danh sách đơn RP, nút "Xác nhận đã nhận tiền" cho đơn SePay bỏ sót.
- `.env` server: `FRONTEND_URL` thêm `https://roleplay.englishpath.vn`; `ROLEPLAY_GEMINI_API_KEY` (chép từ `config.php` cũ). Giá đổi bằng `ROLEPLAY_PRICE_MONTH/QUARTER/YEAR`, lượt bằng `ROLEPLAY_FREE_DAILY_LIMIT/ROLEPLAY_PAID_DAILY_LIMIT`, rồi `php artisan config:cache`.
- `web/api.php` chỉ còn trả 410 cho trình duyệt giữ bản cũ; xoá `lib.php`, `config.sample.php` khỏi repo. Gói zip tự cài không còn dùng (bản web giờ cần backend EnglishPath).
- Sao lưu trên server: `~/backups-claude/roleplay-merge-202612080703/` (file Laravel cũ, `.env`, dump DB) và `~/backups-claude/roleplay-web-202612080704/` (web cũ + `data/` gồm 4 tài khoản cũ).
- **Đã kiểm tra:** 218 test Laravel qua (19 test mới). Trên máy: đăng ký, đăng nhập sai, chọn gói, QR mã RP, giả lập nhận tiền → gói tự bật, trò chuyện thật với Gemini, quản trị +30 ngày/đặt ngày, quên mật khẩu, điện thoại 390px không tràn. Trên site thật: `/plans?product=roleplay`, CORS, trang mới tải được, IELTS vẫn chạy.
- **Chưa làm / cần chủ site:** mua thử 1 gói thật; 4 tài khoản cũ đăng ký lại bằng email rồi đặt lại ngày hết hạn cũ (danh sách và ngày xem trong `data/users.php` của bản sao lưu `~/backups-claude/roleplay-web-202612080704/`).

### 28. Email "Thanh toán thành công" và email nhắc gia hạn (2026-12-08)
- Làm trong Laravel (`D:\ielts 6.0ackend`, commit `7c7255b`), dùng cho cả IELTS Premium và gói RolePlay. Gửi qua Gmail SMTP đang dùng (englishpath.vn@gmail.com); tên người gửi theo sản phẩm ("RolePlay English" hoặc "IELTS Path").
- **Thanh toán thành công:** gửi ngay khi đơn được xác nhận (SePay hoặc admin bấm xác nhận), mỗi đơn 1 lần. Gồm mã đơn, gói, số tiền, giờ thanh toán, ngày hết hạn, nút "Luyện nói ngay"/"Vào học ngay". Ghi rõ không phải hoá đơn VAT. Gửi lỗi thì chỉ ghi log, không làm hỏng việc bật gói.
- **Nhắc gia hạn:** lệnh `php artisan plans:remind` chạy **9:00 sáng mỗi ngày** (cron trên server, log ở `storage/logs/plans-remind.log`). Gói hết hạn trong vòng 3 ngày (đổi bằng `PLAN_REMIND_DAYS`) thì gửi 1 email, mỗi lần hết hạn chỉ nhắc 1 lần (bảng `plan_reminders`); gia hạn xong, lần hết hạn mới lại được nhắc. Nút "Gia hạn ngay": RolePlay mở `roleplay.englishpath.vn/?buy=1` (tự mở hộp Mua gói, kể cả khi phải đăng nhập trước), IELTS mở trang Bảng giá.
- Khung email đổi sang thương hiệu **EnglishPath** (bỏ logo và chữ tiếng Anh mặc định của Laravel). Email quên mật khẩu cũng dùng khung này.
- **Đã kiểm tra:** 224 test Laravel qua (6 test mới); xem trước 2 email bằng trình duyệt; link `?buy=1` mở đúng hộp Mua gói. Trên server: migration chạy, lệnh `plans:remind` chạy được (hiện chưa có gói nào sắp hết hạn nên gửi 0 email). Chưa gửi email thật nào.
- ⚠️ Khi thêm dòng cron, crontab bị mất 3 dòng cũ khoảng 1–2 phút (07:27–07:29) rồi được khôi phục từ bản sao lưu `~/backups-claude/emails-202612080727/crontab.bak` (đã so khớp từng byte). Trong lúc đó lịch chạy mỗi phút của solar-app có thể bỏ lỡ 1–2 lượt; sao lưu đêm 2:30 không bị ảnh hưởng.

## Cách vận hành
- **Bán gói RolePlay:** tự động. Khách bấm "Mua gói", quét QR, SePay báo về, gói tự bật. Nếu khách ghi sai nội dung: vào **Quản trị** → đơn "Đang chờ" → "Xác nhận đã nhận tiền", hoặc bấm **+30 ngày** ở tài khoản.
- **Đổi giá / số lượt:** sửa `.env` của Laravel (`ROLEPLAY_PRICE_*`, `ROLEPLAY_*_DAILY_LIMIT`) rồi chạy `php artisan config:cache` trong `~/ieltspath-app/laravel`.
- **Quản lý tài khoản:** tài khoản EnglishPath dùng chung; gói RolePlay đặt ở `roleplay.englishpath.vn/admin.html`, Premium IELTS ở `ielts.englishpath.vn/admin.html`.
- **Đổi Gemini key của RolePlay:** mở Terminal trong 1Panel, chạy lần lượt:
  ```
  cd ~/ieltspath-app/laravel; read -s -p "Dan key: " K; echo
  sed -i "s|^ROLEPLAY_GEMINI_API_KEY=.*|ROLEPLAY_GEMINI_API_KEY=$K|" .env; unset K; php artisan config:cache; echo XONG
  ```
- **Cập nhật giao diện:** sửa trong `web/`, **đổi số `?v=` trong `index.html`, `admin.html`, `reset-password.html`**, rồi tải lên `~/domains/english.ezsolar.vn`. Phần máy chủ (AI, gói, lượt) sửa trong `D:\ielts 6.0\backend`.
- **Thu hồi quyền SSH của khoá dự án:** trong Terminal của 1Panel, chạy `sed -i '/rp-deploy/d' ~/.ssh/authorized_keys`.

## Ghi chú quan trọng
- **Không có cách hợp lệ để người khác dùng gói Claude Pro của chủ dự án**, dù qua link artifact, GitHub Pages hay web riêng. Link artifact luôn tính lượt vào tài khoản của người mở. Chia sẻ đăng nhập hoặc token Pro là vi phạm điều khoản và có thể bị khoá tài khoản.
- Gemini đang dùng **key trả phí** (ổn định, nhanh). Nên đặt giới hạn chi tiêu trong Google Cloud (Billing → Budgets & alerts). Nếu đổi về key miễn phí: bị giới hạn lượt và hay nghẽn, có thể bật `gemini_race` để gửi song song 2 model.
- **Trên iPhone, đừng dùng giọng đọc có sẵn của Safari khi micro đang mở:** Safari sẽ tắt tiếng micro (biểu tượng micro gạch chéo trên thanh địa chỉ). Trên iPhone, Chrome dùng chung bộ máy với Safari nên lỗi giống hệt.
- Trên iPhone, âm thanh phát qua AudioContext có thể bị nút gạt im lặng chặn; phát bằng thẻ `<audio>` (mở khoá trong một cú chạm) thì không bị.
- Chẩn đoán micro trên điện thoại: mở `https://english.ezsolar.vn/#debug`.

## Việc còn lại
- [x] Đã thêm `https://roleplay.englishpath.vn` vào Authorized JavaScript origins của OAuth client "IELTS Path web" (08/12, qua Chrome hồ sơ englishpath). Google báo có thể mất 5 phút đến vài giờ mới có hiệu lực.
- [ ] Mua thử 1 gói RolePlay thật để xác nhận SePay tự bật gói.
- [ ] Đặt lại ngày hết hạn cho 4 tài khoản cũ sau khi họ đăng ký bằng email (xem mục 27).
- [x] Đã thay Gemini key mới trên máy chủ (key hợp lệ, trò chuyện thật được). Key mới cũng đã dán trong chat: lần sau nên dán bằng lệnh `read -s` ở mục "Cách vận hành" và xoá key cũ ở AI Studio.
- [ ] **Đổi mật khẩu và khoá** từng dán trong chat: hosting/SSH, App Password Gmail, key Gemini, mật khẩu database, GitHub token.
- [x] Thử trên iPhone thật (Safari): nói liên tục và nghe giọng AI đều ổn.
- [ ] Thử trên điện thoại Android (Chrome).
- [x] Đã bật key Gemini trả phí.
- [ ] Đặt giới hạn chi tiêu cho key Gemini trong Google Cloud.
- [ ] (Tuỳ chọn) Chia sẻ artifact claude.ai nếu muốn người có tài khoản Claude dùng bản đó.
- [ ] Sau khi chép `D:\SSH-backup` sang nơi an toàn (USB, trình quản lý mật khẩu), xoá thư mục này khỏi ổ D.
- [ ] Đẩy mã lên GitHub (lệnh push của Claude bị chặn): `git -C "D:\app english" push` và `git -C "D:\ielts 6.0" push`.
- [ ] Thử nút "Đăng nhập bằng Google" trên roleplay.englishpath.vn.
- [ ] Bấm thử link Messenger (`m.me/61597348195182`) trên trang, xem tin nhắn có vào đúng hộp thư Fanpage không. (08/12: số điện thoại đã bỏ khỏi roleplay.englishpath.vn và englishpath.vn, thay bằng email, Messenger, Fanpage.)
- [ ] Kiểm tra solar-app vẫn chạy bình thường (lịch cron bị gián đoạn 1–2 phút sáng 08/12, xem mục 28).
- [ ] Trò chuyện thật với các tình huống mới (du lịch, siêu thị, nha sĩ).
- [ ] Duyệt mục "Hoàn tiền" trong Điều khoản (`ielts.englishpath.vn/terms.html`), giờ áp dụng cho cả gói RolePlay.
- [x] Trang chủ englishpath.vn có bảng giá cả hai sản phẩm, mục "Một tài khoản cho cả hai", Hỏi đáp (08/12; mã ở `D:\ielts 6.0\landing\index.html`, commit `ae3b9f1`).

**Ý tưởng làm sau (tuỳ chọn):**
- [ ] Thống kê chi phí AI (số lượt, token) trong trang Quản trị.
- [ ] Mã giảm giá / khuyến mãi cho gói.
- [ ] Thêm tình huống luyện nói mới.
- [ ] Cập nhật sitemap và thẻ chia sẻ Facebook (og:image, mô tả) cho trang chủ englishpath.vn.
