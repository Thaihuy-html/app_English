<?php
// Hàm dùng chung cho api.php. Chạy được trên PHP 7.4 trở lên.

const DATA_DIR = __DIR__ . '/data';
// File dữ liệu có đuôi .php và dòng chặn ở đầu: dù máy chủ bỏ qua .htaccess, mở file qua web cũng chỉ ra trang trống.
const DATA_GUARD = "<?php http_response_code(404); exit; ?>
";

function data_path($name) { return DATA_DIR . "/$name.php"; }
function data_decode($raw) {
    if (strpos($raw, DATA_GUARD) === 0) $raw = substr($raw, strlen(DATA_GUARD));
    $d = $raw ? json_decode($raw, true) : [];
    return is_array($d) ? $d : [];
}

function cfg($key = null) {
    static $c = null;
    if ($c === null) {
        $file = __DIR__ . '/config.php';
        if (!is_file($file)) fail(500, 'Chưa có file config.php. Hãy đổi tên config.sample.php thành config.php và điền thông tin.');
        $c = require $file;
    }
    return $key === null ? $c : ($c[$key] ?? null);
}

function respond($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail($code, $message) {
    respond(['error' => $message], $code);
}

function body() {
    static $b = null;
    if ($b === null) {
        $raw = file_get_contents('php://input');
        $b = $raw === '' ? [] : json_decode($raw, true);
        if (!is_array($b)) fail(400, 'Dữ liệu gửi lên không hợp lệ.');
    }
    return $b;
}

function str_in($v, $max) {
    if (!is_string($v)) return '';
    $v = trim($v);
    return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}

// ---------- Lưu trữ JSON có khoá file ----------
// Đọc - sửa - ghi một file JSON trong data/ một cách an toàn khi nhiều người dùng cùng lúc.
function store_update($name, callable $fn) {
    if (!is_dir(DATA_DIR) && !mkdir(DATA_DIR, 0755, true)) fail(500, 'Không tạo được thư mục data/. Hãy cấp quyền ghi cho thư mục web.');
    $fh = fopen(data_path($name), 'c+');
    if (!$fh) fail(500, "Không mở được data/$name.php. Hãy cấp quyền ghi cho thư mục data/.");
    flock($fh, LOCK_EX);
    $data = data_decode(stream_get_contents($fh));
    $result = $fn($data);
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, DATA_GUARD . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    return $result;
}

function store_read($name) {
    $path = data_path($name);
    if (!is_file($path)) return [];
    $fh = fopen($path, 'r');
    flock($fh, LOCK_SH);
    $data = data_decode(stream_get_contents($fh));
    flock($fh, LOCK_UN);
    fclose($fh);
    return $data;
}

// ---------- Phiên đăng nhập ----------
function start_session() {
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('rpe_session');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30,
        // Cookie chỉ dùng trong thư mục của app (vd /english/), không lẫn với app khác cùng tên miền
        'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
    session_start();
}

// ---------- Gói dùng ----------
// Miễn phí: free_daily_limit lượt/ngày. Gói tháng: paid_daily_limit lượt/ngày đến hết ngày plan_until (giờ Việt Nam).
function free_limit() { return (int)(cfg('free_daily_limit') ?? 10); }
function paid_limit() { return (int)(cfg('paid_daily_limit') ?? 100); }
function plan_of($rec) {
    $until = (string)($rec['plan_until'] ?? '');
    $paid = $until !== '' && $until >= today();
    return ['plan' => $paid ? 'paid' : 'free', 'plan_until' => $until, 'daily_limit' => $paid ? paid_limit() : free_limit()];
}
function shop_info() {
    return ['phone' => (string)(cfg('admin_phone') ?? '0937456203'), 'price' => (int)(cfg('plan_price') ?? 200000),
            'days' => 30, 'free_limit' => free_limit(), 'paid_limit' => paid_limit()];
}
// Ngày cuối của gói sau khi gia hạn thêm $days ngày: còn hạn thì nối tiếp, hết hạn thì tính từ hôm nay.
function plan_extend($until, $days) {
    $from = ($until !== '' && $until >= today()) ? $until : today();
    $d = new DateTime($from, new DateTimeZone('Asia/Ho_Chi_Minh'));
    $d->modify("+$days days");
    return $d->format('Y-m-d');
}

// Số điện thoại Việt Nam về dạng 0xxxxxxxxx; sai định dạng trả về ''.
function normalize_phone($p) {
    $p = preg_replace('/[\s.\-()]/', '', (string)$p);
    if (strpos($p, '+84') === 0) $p = '0' . substr($p, 3);
    elseif (preg_match('/^84\d{9}$/', $p)) $p = '0' . substr($p, 2);
    return preg_match('/^0[35789]\d{8}$/', $p) ? $p : '';
}

function current_user() {
    $u = $_SESSION['user'] ?? null;
    if (!$u) return null;
    if ($u === cfg('admin_username')) {
        return ['username' => $u, 'name' => 'Quản trị', 'is_admin' => true, 'plan' => 'admin', 'plan_until' => '', 'daily_limit' => (int)cfg('admin_daily_limit')];
    }
    $users = store_read('users');
    $rec = $users[$u] ?? null;
    if (!$rec || !empty($rec['disabled'])) { $_SESSION = []; return null; }
    return ['username' => $u, 'name' => ($rec['name'] ?? '') ?: $u, 'is_admin' => false] + plan_of($rec);
}

function require_user() {
    $u = current_user();
    if (!$u) fail(401, 'Bạn cần đăng nhập.');
    return $u;
}

function require_admin() {
    $u = require_user();
    if (!$u['is_admin']) fail(403, 'Chỉ quản trị viên mới làm được việc này.');
    return $u;
}

// ---------- Lượt dùng mỗi ngày (giờ Việt Nam) ----------
function today() {
    $d = new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    return $d->format('Y-m-d');
}

function usage_today($username) {
    $u = store_read('usage');
    return (int)($u[today()][$username] ?? 0);
}

function usage_add($username) {
    return store_update('usage', function (&$u) use ($username) {
        $t = today();
        foreach (array_keys($u) as $day) if ($day !== $t) unset($u[$day]); // chỉ giữ hôm nay
        $u[$t][$username] = (int)($u[$t][$username] ?? 0) + 1;
        return $u[$t][$username];
    });
}

// Địa chỉ thật của người dùng. Web chạy sau Cloudflare nên REMOTE_ADDR chỉ là máy của Cloudflare.
function client_ip() {
    $cf = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '';
    if ($cf !== '' && filter_var($cf, FILTER_VALIDATE_IP)) return $cf;
    return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

// Đếm số tài khoản đã đăng ký từ một địa chỉ trong hôm nay ($add = true để cộng thêm 1).
function register_guard($ip, $add = false) {
    return store_update('register_attempts', function (&$a) use ($ip, $add) {
        $t = today();
        foreach (array_keys($a) as $day) if ($day !== $t) unset($a[$day]);
        if ($add) $a[$t][$ip] = (int)($a[$t][$ip] ?? 0) + 1;
        return (int)($a[$t][$ip] ?? 0);
    });
}

// ---------- Chống dò mật khẩu ----------
function login_guard($ip, $failed = null) {
    return store_update('login_attempts', function (&$a) use ($ip, $failed) {
        $now = time();
        foreach ($a as $k => $v) if ($now - $v['t'] > 900) unset($a[$k]);
        if ($failed === true) $a[$ip] = ['n' => ($a[$ip]['n'] ?? 0) + 1, 't' => $now];
        if ($failed === false) unset($a[$ip]);
        return (int)($a[$ip]['n'] ?? 0);
    });
}

// ---------- Gọi AI: chọn nhà cung cấp theo config 'provider' ('anthropic' hoặc 'gemini') ----------
function call_ai($system, $messages, $max_tokens, $need = null) {
    if ((cfg('provider') ?: 'anthropic') === 'gemini') return call_gemini($system, $messages, $max_tokens, $need);
    $clean = clean_json(call_claude($system, $messages, $max_tokens), $need);
    if ($clean === null) fail(502, 'AI trả lời sai định dạng, hãy gửi lại.');
    return $clean;
}

// Lấy đối tượng JSON hợp lệ đầu tiên trong câu trả lời của AI (bỏ chữ thừa, câu lặp, khối ```),
// kiểm tra có khoá bắt buộc, rồi trả về JSON đã chuẩn hoá. Sai định dạng thì trả về null.
function clean_json($text, $need = null) {
    $len = strlen($text);
    for ($start = strpos($text, '{'); $start !== false; $start = strpos($text, '{', $start + 1)) {
        $depth = 0; $inStr = false; $esc = false;
        for ($i = $start; $i < $len; $i++) {
            $ch = $text[$i];
            if ($inStr) {
                if ($esc) $esc = false;
                elseif ($ch === '\\') $esc = true;
                elseif ($ch === '"') $inStr = false;
                continue;
            }
            if ($ch === '"') $inStr = true;
            elseif ($ch === '{') $depth++;
            elseif ($ch === '}' && --$depth === 0) {
                $obj = json_decode(substr($text, $start, $i - $start + 1), true);
                if (is_array($obj) && ($need === null || array_key_exists($need, $obj))) {
                    return json_encode($obj, JSON_UNESCAPED_UNICODE);
                }
                break;
            }
        }
    }
    return null;
}

// Gửi song song tới nhiều model Gemini, lấy câu trả lời về trước (gói miễn phí hay quá tải / treo).
function gemini_handle($model, $body, $key, $timeout) {
    $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => $timeout,
        CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-goog-api-key: ' . $key],
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
    ]);
    return $ch;
}

function gemini_text($data) {
    $text = '';
    foreach ($data['candidates'][0]['content']['parts'] ?? [] as $p) {
        if (empty($p['thought']) && isset($p['text'])) $text .= $p['text'];
    }
    return $text;
}

function call_gemini($system, $messages, $max_tokens, $need = null) {
    $key = (string)cfg('gemini_api_key');
    if ($key === '' || strpos($key, 'AIza...') === 0) fail(500, 'Quản trị viên chưa điền Gemini API key trong config.php.');
    @set_time_limit(120);
    // Chạy đua 2 model đầu danh sách; các model sau dùng khi cả 2 đều lỗi.
    $fallback = cfg('gemini_fallback_models');
    $models = array_values(array_unique(array_filter(array_merge(
        [cfg('gemini_model') ?: 'gemini-3.5-flash-lite'],
        is_array($fallback) ? $fallback : ['gemini-3.5-flash', 'gemini-3.1-flash-lite']
    ))));
    $contents = [];
    foreach ($messages as $m) {
        $parts = is_array($m['content'])   // câu nói dạng ghi âm
            ? [['inlineData' => ['mimeType' => 'audio/wav', 'data' => $m['content']['audio']]], ['text' => $m['content']['text']]]
            : [['text' => $m['content']]];
        $contents[] = ['role' => $m['role'] === 'assistant' ? 'model' : 'user', 'parts' => $parts];
    }
    $makeBody = function ($thinking) use ($system, $contents, $max_tokens) {
        $gen = ['maxOutputTokens' => max(2048, $max_tokens * 3), 'responseMimeType' => 'application/json'];
        // Tắt "suy nghĩ" để trả lời nhanh (câu hội thoại ngắn không cần).
        if ($thinking) $gen['thinkingConfig'] = ['thinkingLevel' => 'minimal'];
        return ['systemInstruction' => ['parts' => [['text' => $system]]], 'contents' => $contents, 'generationConfig' => $gen];
    };

    $lastCode = 0; $lastMsg = '';
    $mh = curl_multi_init();
    $live = []; // id => [model, thinking, handle]
    $add = function ($model, $thinking, $timeout) use (&$live, $mh, $makeBody, $key) {
        $ch = gemini_handle($model, $makeBody($thinking), $key, $timeout);
        curl_multi_add_handle($mh, $ch);
        $live[(int)$ch] = [$model, $thinking, $ch];
    };
    // Mặc định chỉ gọi 1 model (tiết kiệm token). Bật 'gemini_race' => true để gửi song song 2 model khi mạng hay nghẽn.
    $raceN = cfg('gemini_race') ? 2 : 1;
    foreach (array_slice($models, 0, $raceN) as $m) $add($m, true, 10);

    $result = null;
    while ($live && $result === null) {
        curl_multi_exec($mh, $running);
        if (curl_multi_select($mh, 0.2) === -1) usleep(50000);
        while ($info = curl_multi_info_read($mh)) {
            $ch = $info['handle'];
            [$model, $thinking] = $live[(int)$ch];
            unset($live[(int)$ch]);
            $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $res = curl_multi_getcontent($ch);
            curl_multi_remove_handle($mh, $ch);
            curl_close($ch);
            $data = $res ? json_decode($res, true) : null;
            if ($code === 200) {
                $text = gemini_text($data);
                if (($clean = clean_json($text, $need)) !== null) { $result = $clean; $GLOBALS['ai_tokens'] = $data['usageMetadata'] ?? null; break; }
                $lastCode = 502; $lastMsg = 'Gemini trả lời sai định dạng';
                continue;
            }
            $msg = $data['error']['message'] ?? ($code ? "lỗi $code" : 'hết thời gian chờ');
            // Model không hỗ trợ tắt suy nghĩ: gửi lại ngay, không kèm tuỳ chọn đó.
            if ($code === 400 && $thinking && stripos($msg, 'thinking') !== false) { $add($model, false, 10); continue; }
            if ($code === 400 && stripos($msg, 'API key') !== false) fail(500, 'Gemini API key trong config.php không đúng. Báo quản trị viên kiểm tra lại.');
            if ($code === 403) fail(500, 'Gemini từ chối API key (403). Báo quản trị viên kiểm tra lại key.');
            $lastCode = $code; $lastMsg = $msg;
        }
    }
    foreach ($live as $l) { curl_multi_remove_handle($mh, $l[2]); curl_close($l[2]); } // bỏ model chậm hơn
    curl_multi_close($mh);
    if ($result !== null) return $result;

    // Cả 2 model đều lỗi: thử lần lượt các model dự phòng, chờ ngắn.
    foreach (array_slice($models, $raceN) as $model) {
        foreach ([true, false] as $thinking) {
            $ch = gemini_handle($model, $makeBody($thinking), $key, 10);
            $res = curl_exec($ch);
            $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            $data = $res ? json_decode($res, true) : null;
            if ($code === 200 && ($clean = clean_json(gemini_text($data), $need)) !== null) { $GLOBALS['ai_tokens'] = $data['usageMetadata'] ?? null; return $clean; }
            if ($code === 200) { $lastCode = 502; $lastMsg = 'Gemini trả lời sai định dạng'; break; }
            $msg = $data['error']['message'] ?? ($code ? "lỗi $code" : 'hết thời gian chờ');
            $lastCode = $code; $lastMsg = $msg;
            if (!($code === 400 && $thinking && stripos($msg, 'thinking') !== false)) break;
        }
    }
    if ($lastCode === 429) fail(503, 'Đã hết lượt miễn phí của Gemini trong lúc này. Đợi một chút rồi gửi lại.');
    if (in_array($lastCode, [0, 500, 503], true)) fail(503, 'Gemini đang quá tải. Đợi vài giây rồi gửi lại.');
    if ($lastCode === 502) fail(502, 'AI trả lời sai định dạng, hãy gửi lại.');
    fail(502, 'Gemini báo lỗi: ' . $lastMsg);
}

// ---------- Gọi Claude ----------
function call_claude($system, $messages, $max_tokens) {
    $key = cfg('anthropic_api_key');
    if (!$key || strpos($key, 'sk-ant-...') === 0) fail(500, 'Quản trị viên chưa điền API key trong config.php.');
    $ch = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 90,
        CURLOPT_HTTPHEADER => [
            'content-type: application/json',
            'x-api-key: ' . $key,
            'anthropic-version: 2023-06-01',
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'model' => cfg('model') ?: 'claude-haiku-5-5',
            'max_tokens' => $max_tokens,
            'system' => $system,
            'messages' => $messages,
        ], JSON_UNESCAPED_UNICODE),
    ]);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($res === false) fail(502, 'Máy chủ không kết nối được tới Claude: ' . $err);
    $data = json_decode($res, true);
    if ($code !== 200) {
        $msg = $data['error']['message'] ?? "lỗi $code";
        if ($code === 429 || $code === 529) fail(503, 'Claude đang quá tải, hãy gửi lại sau ít giây.');
        if ($code === 401) fail(500, 'API key trong config.php không đúng. Báo quản trị viên kiểm tra lại.');
        fail(502, 'Claude báo lỗi: ' . $msg);
    }
    $text = '';
    foreach ($data['content'] ?? [] as $b) if (($b['type'] ?? '') === 'text') $text .= $b['text'];
    return $text;
}
