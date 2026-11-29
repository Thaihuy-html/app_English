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
        'used_today' => usage_today($u['username']),
    ];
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
        fail(429, "Bạn đã dùng hết {$u['daily_limit']} lượt hôm nay. Ngày mai quay lại nhé!");
    }
}

switch ("$method $action") {

case 'GET me':
    $u = current_user();
    respond(['user' => $u ? me_payload($u) : null]);

case 'POST login':
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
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
    $history = array_slice($history, -40);
    $messages = [];
    foreach ($history as $m) {
        $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
        $content = str_in($m['content'] ?? '', 4000);
        if ($content === '') continue;
        $messages[] = ['role' => $role, 'content' => $content];
    }
    // Lượt đầu: chưa có câu nào của người học, yêu cầu AI mở lời.
    if (!$messages || $messages[0]['role'] !== 'user') {
        array_unshift($messages, ['role' => 'user', 'content' => '[Start the role-play now. Greet the learner in character and open the conversation.]']);
    }
    if (end($messages)['role'] !== 'user') fail(400, 'Lượt cuối phải là câu của người học.');
    $goals = [];
    foreach ($sc['goals'] as $i => $g) $goals[] = "$i: $g";
    $system = "You are an English conversation partner in a role-play app for Vietnamese learners.
SCENARIO: {$sc['setting']}
YOU PLAY: {$sc['aiRole']}. THE LEARNER PLAYS: {$sc['userRole']}.
LEARNER LEVEL: $level
LEARNER GOALS (indexed from 0): " . implode('; ', $goals) . "
RULES: Stay in character. Reply in English, 1-3 sentences, usually ending with a question. Gently steer so the learner can complete the goals. Teaching goes only in \"correction\". Evaluate the learner's LAST message for grammar, vocabulary and naturalness. Only take part in this English role-play; if the learner asks for something unrelated, steer back to the scenario in character.
Respond with ONLY a JSON object, no markdown fences:
{\"reply\":\"in-character English reply\",\"reply_vi\":\"Vietnamese translation of reply\",
\"correction\": null | {\"ok\":true,\"explanation_vi\":\"short praise in Vietnamese\"} | {\"ok\":false,\"corrected\":\"better version of learner's sentence\",\"explanation_vi\":\"short Vietnamese explanation\"},
\"suggestions\":[\"2-3 English replies the learner could say next, at their level\"],
\"goals_done\":[indexes of goals completed so far]}
\"correction\" is null when the learner has not said anything yet.";
    $text = call_ai($system, $messages, 800, 'reply');
    $used = usage_add($u['username']);
    respond(['text' => $text, 'used_today' => $used, 'daily_limit' => $u['daily_limit']]);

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
            'daily_limit' => (int)$r['daily_limit'],
            'disabled' => !empty($r['disabled']),
            'created' => $r['created'] ?? '',
            'used_today' => (int)($usage[$name] ?? 0),
        ];
    }
    respond(['users' => $out, 'default_daily_limit' => (int)cfg('default_daily_limit')]);

case 'POST user_save':
    require_admin();
    $b = body();
    $name = strtolower(str_in($b['username'] ?? '', 40));
    if (!preg_match('/^[a-z0-9._-]{3,40}$/', $name)) fail(400, 'Tên đăng nhập 3–40 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới.');
    if ($name === strtolower((string)cfg('admin_username'))) fail(400, 'Tên này trùng với tài khoản quản trị.');
    $pass = (string)($b['password'] ?? '');
    $isNew = !isset(store_read('users')[$name]);
    if ($isNew && strlen($pass) < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
    if ($pass !== '' && strlen($pass) < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
    $limit = max(1, min(1000, (int)($b['daily_limit'] ?? cfg('default_daily_limit'))));
    store_update('users', function (&$users) use ($name, $b, $pass, $limit) {
        $r = $users[$name] ?? ['created' => date('Y-m-d')];
        $r['name'] = str_in($b['name'] ?? '', 80);
        $r['daily_limit'] = $limit;
        $r['disabled'] = !empty($b['disabled']);
        if ($pass !== '') $r['hash'] = password_hash($pass, PASSWORD_DEFAULT);
        $users[$name] = $r;
    });
    respond(['ok' => true, 'created' => $isNew]);

case 'POST user_delete':
    require_admin();
    $name = strtolower(str_in(body()['username'] ?? '', 40));
    store_update('users', function (&$users) use ($name) { unset($users[$name]); });
    respond(['ok' => true]);

default:
    fail(404, 'Không có chức năng này.');
}
