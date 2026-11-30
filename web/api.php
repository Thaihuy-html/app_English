<?php
// API cho RolePlay English: đăng nhập, hội thoại với Claude, chấm điểm, quản lý tài khoản.
require __DIR__ . '/lib.php';

start_session();
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// Chặn gửi chéo trang: mọi POST phải là JSON (trình duyệt không cho trang khác gửi JSON tới đây).
if ($method === 'POST' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    fail(415, 'Yêu cầu không hợp lệ.');
}

const LEVELS = [
    'beginner' => 'Beginner (CEFR A1-A2): short, simple sentences and very common words.',
    'intermediate' => 'Intermediate (CEFR B1-B2): natural everyday English with some common idioms.',
    'advanced' => 'Advanced (CEFR C1-C2): rich, native-like English with idioms and nuance.',
];

function me_payload($u) {
    return [
        'username' => $u['username'],
        'name' => $u['name'],
        'is_admin' => $u['is_admin'],
        'daily_limit' => $u['daily_limit'],
        'plan' => $u['plan'],
        'plan_until' => $u['plan_until'],
        'used_today' => usage_today($u['username']),
        'shop' => shop_info(),
    ];
}

function username_in($v) {
    $name = strtolower(str_in($v, 40));
    if (!preg_match('/^[a-z0-9._-]{3,40}$/', $name)) fail(400, 'Tên đăng nhập 3–40 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới.');
    if ($name === strtolower((string)cfg('admin_username'))) fail(400, 'Tên đăng nhập này đã có người dùng.');
    return $name;
}

// Lấy và kiểm tra tình huống người dùng gửi lên. Lời nhắc hệ thống luôn do máy chủ tạo,
// nên API key không thể bị dùng cho việc khác ngoài luyện hội thoại.
function scenario_in() {
    $s = body()['scenario'] ?? [];
    if (!is_array($s)) fail(400, 'Thiếu tình huống.');
    $goals = [];
    foreach (array_slice(is_array($s['goals'] ?? null) ? $s['goals'] : [], 0, 8) as $g) $goals[] = str_in($g, 120);
    $sc = [
        'setting' => str_in($s['setting'] ?? '', 600),
        'aiRole' => str_in($s['aiRole'] ?? '', 120),
        'userRole' => str_in($s['userRole'] ?? '', 120),
        'goals' => $goals,
    ];
    if ($sc['setting'] === '' || $sc['aiRole'] === '') fail(400, 'Thiếu bối cảnh hoặc vai của AI.');
    return $sc;
}

function level_in() {
    $l = body()['level'] ?? 'beginner';
    return LEVELS[$l] ?? LEVELS['beginner'];
}

function check_quota($u) {
    $used = usage_today($u['username']);
    if ($used >= $u['daily_limit']) {
        if ($u['plan'] === 'free') {
            fail(429, "Bạn đã dùng hết {$u['daily_limit']} lượt miễn phí hôm nay. Mua gói tháng để có " . paid_limit() . " lượt mỗi ngày.");
        }
        fail(429, "Bạn đã dùng hết {$u['daily_limit']} lượt hôm nay. Ngày mai quay lại nhé!");
    }
}

switch ("$method $action") {

case 'GET me':
    $u = current_user();
    respond(['user' => $u ? me_payload($u) : null]);

case 'POST login':
    $ip = client_ip();
    if (login_guard($ip) >= 10) fail(429, 'Bạn nhập sai quá nhiều lần. Hãy thử lại sau 15 phút.');
    $name = str_in(body()['username'] ?? '', 60);
    $pass = (string)(body()['password'] ?? '');
    $ok = false;
    if ($name !== '' && hash_equals((string)cfg('admin_username'), $name)) {
        $ok = hash_equals((string)cfg('admin_password'), $pass);
    } else {
        $rec = store_read('users')[strtolower($name)] ?? null;
        $ok = $rec && empty($rec['disabled']) && password_verify($pass, $rec['hash']);
        $name = strtolower($name);
    }
    if (!$ok) { login_guard($ip, true); fail(401, 'Sai tên đăng nhập hoặc mật khẩu.'); }
    login_guard($ip, false);
    session_regenerate_id(true);
    $_SESSION['user'] = $name;
    respond(['user' => me_payload(current_user())]);

case 'POST register':
    $ip = client_ip();
    if (register_guard($ip) >= 3) fail(429, 'Bạn đã tạo nhiều tài khoản hôm nay. Hãy thử lại vào ngày mai.');
    $b = body();
    $name = username_in($b['username'] ?? '');
    $phone = normalize_phone($b['phone'] ?? '');
    if ($phone === '') fail(400, 'Số điện thoại chưa đúng. Nhập 10 số, ví dụ 0912345678.');
    $pass = (string)($b['password'] ?? '');
    if (strlen($pass) < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
    if (strlen($pass) > 200) fail(400, 'Mật khẩu quá dài.');
    $err = store_update('users', function (&$users) use ($name, $phone, $pass) {
        if (isset($users[$name])) return 'Tên đăng nhập này đã có người dùng. Hãy chọn tên khác.';
        foreach ($users as $r) if (($r['phone'] ?? '') === $phone) return 'Số điện thoại này đã đăng ký tài khoản. Hãy đăng nhập, hoặc nhắn quản trị viên nếu quên mật khẩu.';
        $users[$name] = ['name' => '', 'phone' => $phone, 'hash' => password_hash($pass, PASSWORD_DEFAULT),
                         'plan_until' => '', 'disabled' => false, 'created' => date('Y-m-d'), 'created_at' => time()];
        return null;
    });
    if ($err) fail(400, $err);
    register_guard($ip, true);
    session_regenerate_id(true);
    $_SESSION['user'] = $name;
    respond(['user' => me_payload(current_user())]);

case 'POST logout':
    $_SESSION = [];
    session_destroy();
    respond(['ok' => true]);

case 'POST chat':
    $u = require_user();
    check_quota($u);
    $sc = scenario_in();
    $level = level_in();
    $history = body()['history'] ?? [];
    if (!is_array($history)) fail(400, 'Lịch sử hội thoại không hợp lệ.');
    // Tiết kiệm token: chỉ gửi 12 tin gần nhất (6 lượt), câu cũ của AI chỉ giữ phần "reply".
    $history = array_slice($history, -12);
    $messages = [];
    foreach ($history as $m) {
        $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
        $content = str_in($m['content'] ?? '', 4000);
        if ($content === '') continue;
        if ($role === 'assistant') {
            $old = json_decode((string)clean_json($content, 'reply'), true);
            if ($old) $content = json_encode(['reply' => $old['reply']], JSON_UNESCAPED_UNICODE);
        }
        $messages[] = ['role' => $role, 'content' => $content];
    }
    $wantVi = !empty(body()['vi']);
    // Lượt đầu: chưa có câu nào của người học, yêu cầu AI mở lời.
    if (!$messages || $messages[0]['role'] !== 'user') {
        array_unshift($messages, ['role' => 'user', 'content' => '[Start the role-play now. Greet the learner in character and open the conversation.]']);
    }
    if (end($messages)['role'] !== 'user') fail(400, 'Lượt cuối phải là câu của người học.');

    // Câu nói dạng ghi âm (WAV, base64): AI vừa nghe, vừa chép lại ("heard"), vừa trả lời trong 1 lần gọi.
    $audio = body()['audio'] ?? null;
    $heardRule = $heardField = '';
    if ($audio !== null) {
        if (!is_string($audio) || $audio === '' || strlen($audio) > 6000000 || !preg_match('/^[A-Za-z0-9+\/=]+$/', $audio)) fail(400, 'Đoạn ghi âm không hợp lệ hoặc quá dài (tối đa khoảng 45 giây).');
        if ((cfg('provider') ?: 'anthropic') !== 'gemini') fail(400, 'Nói bằng ghi âm cần AI Gemini. Hãy gõ câu trả lời.');
        $messages[count($messages) - 1]['content'] = ['audio' => $audio, 'text' => '(learner speaking, audio attached)'];
        $heardRule = "\nThe learner's last message is AUDIO: write exactly what they said in \"heard\" (verbatim, keep their mistakes, do not correct it there). If there is no clear speech (silence, noise, not English), set heard to \"\" and reply briefly asking them to say it again.";
        $heardField = '"heard":"verbatim transcript",';
    }
    $goals = [];
    foreach ($sc['goals'] as $i => $g) $goals[] = "$i: $g";
    // Lời nhắc ngắn gọn để tiết kiệm token; chỉ dịch tiếng Việt khi người dùng bật "Hiện bản dịch".
    $viField = $heardField . ($wantVi ? '"reply_vi":"Vietnamese translation",' : '');
    $system = "English role-play partner for Vietnamese learners.
Scene: {$sc['setting']}
You: {$sc['aiRole']}. Learner: {$sc['userRole']}. Level: $level
Goals (index: goal): " . implode('; ', $goals) . "
Stay in character; 1-2 short sentences, usually ending with a question; steer toward the goals; stay on this scene. Judge only the learner's last message (grammar, word choice, naturalness).
Output ONLY JSON:
{\"reply\":\"English\",$viField\"correction\":null|{\"ok\":true,\"explanation_vi\":\"short Vietnamese praise\"}|{\"ok\":false,\"corrected\":\"better sentence\",\"explanation_vi\":\"short Vietnamese reason\"},\"suggestions\":[\"2 short possible learner replies\"],\"goals_done\":[indexes done so far]}
correction=null if the learner has not spoken yet.$heardRule";
    $text = call_ai($system, $messages, 600, 'reply');
    $used = usage_add($u['username']);
    respond(['text' => $text, 'used_today' => $used, 'daily_limit' => $u['daily_limit'], 'tokens' => $GLOBALS['ai_tokens'] ?? null]);

case 'POST feedback':
    $u = require_user();
    check_quota($u);
    $sc = scenario_in();
    $level = level_in();
    $lines = [];
    foreach (array_slice(is_array(body()['transcript'] ?? null) ? body()['transcript'] : [], -60) as $t) {
        $who = ($t['who'] ?? '') === 'user' ? 'LEARNER' : 'AI';
        $lines[] = "$who: " . str_in($t['text'] ?? '', 1000);
    }
    if (!$lines) fail(400, 'Chưa có hội thoại để chấm.');
    $system = "You are an encouraging English teacher for Vietnamese learners. Evaluate ONLY the LEARNER's lines. Level: $level
Respond with ONLY JSON:
{\"scores\":{\"grammar\":0-10,\"vocabulary\":0-10,\"fluency\":0-10,\"task\":0-10},\"summary_vi\":\"2-3 sentences in Vietnamese\",\"strengths_vi\":[\"...\"],\"improvements\":[{\"original\":\"learner sentence\",\"better\":\"improved\",\"why_vi\":\"Vietnamese explanation\"}],\"new_phrases\":[{\"en\":\"useful phrase\",\"vi\":\"meaning\"}]}";
    $prompt = "Scenario: {$sc['setting']}\nGoals: " . implode('; ', $sc['goals']) . "\n\n" . implode("\n", $lines);
    $text = call_ai($system, [['role' => 'user', 'content' => $prompt]], 1500, 'scores');
    $used = usage_add($u['username']);
    respond(['text' => $text, 'used_today' => $used, 'daily_limit' => $u['daily_limit']]);

// Giọng đọc do Gemini tạo (dùng trên iPhone: Safari tắt tiếng micro khi dùng giọng đọc có sẵn của trình duyệt)
case 'POST tts':
    require_user();
    $text = str_in(body()['text'] ?? '', 500);
    if ($text === '') fail(400, 'Thiếu nội dung cần đọc.');
    if ((cfg('provider') ?: 'anthropic') !== 'gemini') fail(400, 'Giọng đọc máy chủ cần Gemini.');
    $key = (string)cfg('gemini_api_key');
    // Model nhanh nhất đo được: gemini-3.8-flash-lite-tts (khoảng 2,3–3 giây), gửi thẳng câu cần đọc
    $models = array_values(array_unique([cfg('gemini_tts_model') ?: 'gemini-3.8-flash-lite-tts', 'gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview']));
    foreach ($models as $model) {
        $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent');
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 15,
            CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-goog-api-key: ' . $key],
            CURLOPT_POSTFIELDS => json_encode([
                'contents' => [['parts' => [['text' => $text]]]],
                'generationConfig' => ['responseModalities' => ['AUDIO'], 'speechConfig' => ['voiceConfig' => ['prebuiltVoiceConfig' => ['voiceName' => cfg('gemini_tts_voice') ?: 'Kore']]]],
            ], JSON_UNESCAPED_UNICODE)]);
        $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
        $part = $code === 200 ? (json_decode($res, true)['candidates'][0]['content']['parts'][0]['inlineData'] ?? null) : null;
        if (!$part || empty($part['data'])) continue;
        $mime = $part['mimeType'] ?? 'audio/L16;rate=24000';
        $bin = base64_decode($part['data']);
        // Luôn trả về WAV để iPhone phát bằng trình phát âm thanh thường (không bị nút gạt im lặng chặn)
        if (stripos($mime, 'wav') === false) {
            $rate = preg_match('/rate=(\d+)/', $mime, $mm) ? (int)$mm[1] : 24000;
            $bin = 'RIFF' . pack('V', 36 + strlen($bin)) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, $rate, $rate * 2, 2, 16) . 'data' . pack('V', strlen($bin)) . $bin;
        }
        respond(['mime' => 'audio/wav', 'data' => base64_encode($bin)]);
    }
    fail(502, 'Không tạo được giọng đọc.');

// ---------- Quản trị ----------
case 'GET users':
    require_admin();
    $users = store_read('users');
    $usage = store_read('usage')[today()] ?? [];
    $out = [];
    foreach ($users as $name => $r) {
        $out[] = [
            'username' => $name,
            'name' => $r['name'] ?? '',
            'phone' => $r['phone'] ?? '',
            'disabled' => !empty($r['disabled']),
            'created' => $r['created'] ?? '',
            'created_at' => (int)($r['created_at'] ?? 0),
            'used_today' => (int)($usage[$name] ?? 0),
        ] + plan_of($r);
    }
    // Người mới nhất lên đầu
    usort($out, function ($a, $b) { return [$b['created'], $b['created_at']] <=> [$a['created'], $a['created_at']]; });
    respond(['users' => $out, 'shop' => shop_info(), 'today' => today()]);

case 'POST user_save':
    require_admin();
    $b = body();
    $name = username_in($b['username'] ?? '');
    $pass = (string)($b['password'] ?? '');
    $isNew = !isset(store_read('users')[$name]);
    if ($isNew && strlen($pass) < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
    if ($pass !== '' && strlen($pass) < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
    $phoneIn = trim((string)($b['phone'] ?? ''));
    $phone = $phoneIn === '' ? '' : normalize_phone($phoneIn);
    if ($phoneIn !== '' && $phone === '') fail(400, 'Số điện thoại chưa đúng. Nhập 10 số, ví dụ 0912345678.');
    $until = trim((string)($b['plan_until'] ?? ''));
    if ($until !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $until)) fail(400, 'Ngày hết hạn gói không hợp lệ.');
    $err = store_update('users', function (&$users) use ($name, $b, $pass, $phone, $until) {
        foreach ($users as $n => $r) if ($n !== $name && $phone !== '' && ($r['phone'] ?? '') === $phone) return "Số điện thoại này đã thuộc tài khoản $n.";
        $r = $users[$name] ?? ['created' => date('Y-m-d'), 'created_at' => time()];
        $r['name'] = str_in($b['name'] ?? '', 80);
        $r['phone'] = $phone;
        $r['plan_until'] = $until;
        unset($r['daily_limit']); // bỏ số lượt riêng kiểu cũ: số lượt giờ theo gói
        $r['disabled'] = !empty($b['disabled']);
        if ($pass !== '') $r['hash'] = password_hash($pass, PASSWORD_DEFAULT);
        $users[$name] = $r;
        return null;
    });
    if ($err) fail(400, $err);
    respond(['ok' => true, 'created' => $isNew]);

// Gia hạn gói tháng thêm 30 ngày (nối tiếp nếu còn hạn)
case 'POST user_extend':
    require_admin();
    $name = strtolower(str_in(body()['username'] ?? '', 40));
    $until = store_update('users', function (&$users) use ($name) {
        if (!isset($users[$name])) return null;
        $users[$name]['plan_until'] = plan_extend((string)($users[$name]['plan_until'] ?? ''), shop_info()['days']);
        return $users[$name]['plan_until'];
    });
    if (!$until) fail(404, 'Không tìm thấy tài khoản.');
    respond(['ok' => true, 'plan_until' => $until]);

case 'POST user_delete':
    require_admin();
    $name = strtolower(str_in(body()['username'] ?? '', 40));
    store_update('users', function (&$users) use ($name) { unset($users[$name]); });
    respond(['ok' => true]);

default:
    fail(404, 'Không có chức năng này.');
}
