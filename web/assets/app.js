// ===== RolePlay English – bản web có đăng nhập =====
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const state = { user: null, level: "beginner", sc: null, history: [], transcript: [], goalsDone: new Set(), suggestions: [], busy: false };

// ---------- Gọi máy chủ (api.englishpath.vn, xem ep.js) ----------
async function api(path, body) {
  try {
    return await epApi(path, body === undefined ? {} : { method: "POST", body });
  } catch (err) {
    if (err.status === 401 && state.user) showLogin();
    // Hết lượt miễn phí: mời mua gói
    if (err.status === 429 && err.code === "free_limit") setTimeout(openBuy, 300);
    throw err;
  }
}
function parseJson(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) throw new Error("AI trả lời sai định dạng, hãy gửi lại.");
  return JSON.parse(m[0]);
}

// ---------- Đăng nhập ----------
function show(view) {
  for (const v of ["loginView", "homeView", "chatView"]) $(v).hidden = v !== view;
  document.body.classList.toggle("in-chat", view === "chatView");
  closePanel();
  if (view !== "chatView") window.scrollTo(0, 0);
}

// ---------- Bảng nhiệm vụ / từ vựng / cài đặt (trượt lên trên điện thoại & máy tính bảng) ----------
const isSheet = () => matchMedia("(max-width: 1023px)").matches;
function openPanel() {
  if (!isSheet()) return;
  $("rail").classList.add("open"); $("railBackdrop").hidden = false;
  $("panelBtn").setAttribute("aria-expanded", "true");
}
function closePanel() {
  $("rail").classList.remove("open"); $("railBackdrop").hidden = true;
  $("panelBtn").setAttribute("aria-expanded", "false");
}
$("panelBtn").onclick = () => ($("rail").classList.contains("open") ? closePanel() : openPanel());
$("railClose").onclick = $("railBackdrop").onclick = closePanel;
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePanel(); $("fbModal").hidden = true; if (!$("buyModal").hidden) closeBuy(); } });
function showLogin() {
  stopMic(); stopSpeaking(); stopPoll();
  state.user = null; state.rp = null; $("userBar").hidden = true; $("buyModal").hidden = true; show("loginView");
  authTab("login");
}
// user: tài khoản EnglishPath; rp: gói và lượt RolePlay (GET /roleplay/me)
function setUser(user, rp) {
  state.user = user; state.rp = rp;
  $("userBar").hidden = false;
  $("userName").textContent = user.name || user.email;
  $("userName").title = user.email;
  $("adminLink").hidden = !user.is_admin;
  $("buyBtn").hidden = rp.plan === "admin";
  $("buyBtn").textContent = rp.plan === "paid" ? "Gia hạn" : "Mua gói";
  updateQuota(rp.used_today, rp.daily_limit);
}
async function loadMe() {
  const { user, roleplay } = await api("/roleplay/me");
  setUser(user, roleplay);
  return roleplay;
}
function updateQuota(used, limit) {
  const rp = state.rp;
  if (!rp) return;
  rp.used_today = used; rp.daily_limit = limit;
  const left = Math.max(0, Number(limit) - Number(used));
  const tag = rp.plan === "paid" ? `<span class="plan-tag" title="Gói RolePlay đến hết ngày ${vnDate(rp.plan_until)}">Gói RolePlay · đến ${vnDate(rp.plan_until).slice(0, 5)}</span>`
    : rp.plan === "free" ? '<span class="plan-tag free">Miễn phí</span>' : "";
  $("quota").innerHTML = `${tag}<span class="q-l">Hôm nay: </span>${Number(used)}/${Number(limit)} lượt`;
  $("quota").classList.toggle("low", rp.plan === "free" && left <= 2);
}

// ---------- Mua gói RolePlay: chọn gói → quét QR → SePay báo đã nhận tiền → gói tự bật ----------
let plans = null, pollTimer = null;
const POLL_MS = 4000, POLL_FOR_MS = 20 * 60 * 1000;
function buyStep(step) {
  for (const [id, k] of [["buyPick", "pick"], ["buyPay", "pay"], ["buyDone", "done"]]) $(id).hidden = k !== step;
}
function stopPoll() { clearInterval(pollTimer); pollTimer = null; }
function closeBuy() { stopPoll(); $("buyModal").hidden = true; }
async function openBuy() {
  const rp = state.rp; if (!rp) return;
  stopPoll(); buyStep("pick"); $("buyErr").textContent = "";
  const left = Math.max(0, rp.daily_limit - rp.used_today);
  $("buyLead").textContent = rp.plan === "paid"
    ? `Gói của bạn còn đến hết ngày ${vnDate(rp.plan_until)}. Gia hạn thêm sẽ được cộng nối tiếp.`
    : left === 0
      ? `Bạn đã dùng hết ${rp.daily_limit} lượt miễn phí hôm nay. Mua gói để nói tiếp ngay, ${rp.paid_limit} lượt mỗi ngày.`
      : `Tài khoản miễn phí có ${rp.free_limit} lượt mỗi ngày. Gói RolePlay cho bạn ${rp.paid_limit} lượt mỗi ngày.`;
  $("buyModal").hidden = false;
  try {
    plans ??= (await epApi("/plans?product=roleplay")).data;
    renderPlans();
  } catch (err) { $("planList").innerHTML = ""; $("buyErr").textContent = err.message; }
}
function renderPlans() {
  const month = plans.find((p) => p.days <= 31);
  $("planList").innerHTML = plans.map((p) => {
    const months = Math.max(1, Math.round(p.days / 30));
    const save = month && months > 1 ? Math.round((1 - p.price / (month.price * months)) * 100) : 0;
    const hot = months === 3;
    return `<button type="button" class="plan3${hot ? " hot" : ""}" data-plan="${esc(p.id)}">
      ${hot ? '<span class="plan-flag">Phổ biến</span>' : save > 0 ? `<span class="plan-flag soft">Tiết kiệm ${save}%</span>` : ""}
      <b>${months} tháng</b>
      <span class="plan-price">${vnd(p.price)}</span>
      <small>${months > 1 ? `≈ ${vnd(Math.round(p.price / months / 1000) * 1000)}/tháng` : `${state.rp.paid_limit} lượt/ngày`}</small>
      <span class="plan-go">Chọn</span>
    </button>`;
  }).join("");
}
$("planList").onclick = (e) => { const b = e.target.closest("[data-plan]"); if (b) checkout(b.dataset.plan, b); };
async function checkout(planId, btn) {
  $("buyErr").textContent = ""; btn.disabled = true;
  let order;
  try { order = (await api("/orders", { plan: planId })).data; }
  catch (err) { $("buyErr").textContent = err.message; btn.disabled = false; return; }
  btn.disabled = false;
  $("payTitle").textContent = `Thanh toán ${order.plan_name}`;
  $("payQr").src = order.qr_url; $("payQr").alt = `Mã QR chuyển khoản ${vnd(order.amount)}`;
  const row = (k, v, copy, cls = "") => `<dt>${k}</dt><dd class="${cls}"><b>${esc(v)}</b>${copy ? `<button type="button" class="btn ghost small" data-copy="${esc(copy)}">Chép</button>` : ""}</dd>`;
  $("payKv").innerHTML = row("Ngân hàng", order.bank.bank_id) + row("Số tài khoản", order.bank.account_no, order.bank.account_no)
    + row("Chủ tài khoản", order.bank.account_name || "") + row("Số tiền", vnd(order.amount), String(order.amount))
    + row("Nội dung", order.code, order.code, "code");
  $("payHelp").innerHTML = `Đã chuyển khoản mà sau 10 phút gói chưa bật? Nhắn <a href="https://m.me/61597348195182" target="_blank" rel="noopener">Messenger</a> hoặc email <a href="mailto:englishpath.vn@gmail.com">englishpath.vn@gmail.com</a> kèm mã <b>${esc(order.code)}</b>.`;
  $("payStatus").innerHTML = '<span class="spin" aria-hidden="true"></span>Đang chờ thanh toán… Trang tự cập nhật khi nhận được tiền.';
  buyStep("pay");
  const started = Date.now();
  stopPoll();
  pollTimer = setInterval(async () => {
    if (Date.now() - started > POLL_FOR_MS) {
      stopPoll();
      $("payStatus").textContent = "Đã dừng tự kiểm tra. Nếu bạn đã chuyển khoản, hãy tải lại trang sau ít phút.";
      return;
    }
    try {
      const { data } = await epApi(`/orders/${encodeURIComponent(order.code)}`);
      if (data.status === "paid") { stopPoll(); paid(data); }
    } catch { /* mạng chập chờn: kiểm tra lại lần sau */ }
  }, POLL_MS);
}
async function paid(order) {
  let rp = state.rp;
  try { rp = await loadMe(); } catch {}
  $("doneText").textContent = `${order.plan_name} đã được kích hoạt: ${rp.paid_limit} lượt mỗi ngày đến hết ngày ${vnDate(rp.plan_until)}.`;
  buyStep("done");
}
$("payKv").onclick = async (e) => {
  const b = e.target.closest("[data-copy]"); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Đã chép"; setTimeout(() => (b.textContent = "Chép"), 1500); } catch {}
};
$("buyBack").onclick = () => { stopPoll(); buyStep("pick"); };
$("buyBtn").onclick = openBuy;
$("buyX").onclick = closeBuy;
$("doneBtn").onclick = () => { closeBuy(); if (!$("chatView").hidden) $("input").focus(); };
$("buyModal").onclick = (e) => { if (e.target === $("buyModal") && $("buyPay").hidden) closeBuy(); };

// ---------- Đăng nhập / đăng ký / quên mật khẩu (tài khoản EnglishPath) ----------
function authTab(tab) {
  $("tabLogin").setAttribute("aria-selected", String(tab === "login")); $("tabRegister").setAttribute("aria-selected", String(tab === "register"));
  $("authTabs").hidden = tab === "forgot";
  $("loginForm").hidden = tab !== "login"; $("registerForm").hidden = tab !== "register"; $("forgotForm").hidden = tab !== "forgot";
  document.querySelector(".google-wrap").classList.toggle("off", tab === "forgot");
  $("authErr").textContent = "";
  epGoogleButton($("googleSlot"), { text: tab === "register" ? "signup_with" : "signin_with", onDone: afterAuth, onError: (m) => ($("authErr").textContent = m) });
  setTimeout(() => $({ login: "loginEmail", register: "regName", forgot: "forgotEmail" }[tab]).focus(), 0);
}
$("tabLogin").onclick = () => authTab("login");
$("tabRegister").onclick = () => authTab("register");
$("forgotLink").onclick = (e) => { e.preventDefault(); $("forgotEmail").value = $("loginEmail").value; $("forgotOk").hidden = true; authTab("forgot"); };
$("loginView").addEventListener("click", (e) => {
  const a = e.target.closest("[data-tab]"); if (a) { e.preventDefault(); authTab(a.dataset.tab); }
  const eye = e.target.closest(".pass-eye");
  if (eye) { const i = eye.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; eye.setAttribute("aria-label", i.type === "password" ? "Hiện mật khẩu" : "Ẩn mật khẩu"); }
});
// Mở từ email "Gia hạn ngay" (?buy=1): vào xong thì mở luôn hộp Mua gói
let wantBuy = new URLSearchParams(location.search).has("buy");
function buyIfAsked() {
  if (!wantBuy) return;
  wantBuy = false; history.replaceState(null, "", location.pathname);
  openBuy();
}
async function afterAuth(res) {
  epToken.set(res.token);
  $("loginPass").value = $("regPass").value = "";
  try { await loadMe(); show("homeView"); buyIfAsked(); }
  catch (err) { $("authErr").textContent = err.message; }
}
// Gửi form: khoá nút, báo lỗi ở #authErr
async function submitAuth(btn, busyText, fn) {
  $("authErr").textContent = "";
  const label = btn.textContent; btn.disabled = true; btn.textContent = busyText;
  try { await fn(); } catch (err) { $("authErr").textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = label; }
}
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
$("loginForm").onsubmit = (e) => {
  e.preventDefault();
  const email = $("loginEmail").value.trim(), password = $("loginPass").value;
  if (!emailOk(email)) { $("authErr").textContent = "Email chưa đúng."; return; }
  if (!password) { $("authErr").textContent = "Hãy nhập mật khẩu."; return; }
  submitAuth($("loginBtn"), "Đang đăng nhập…", async () => afterAuth(await epApi("/login", { method: "POST", body: { email, password } })));
};
$("registerForm").onsubmit = (e) => {
  e.preventDefault();
  const name = $("regName").value.trim(), email = $("regEmail").value.trim(), password = $("regPass").value;
  if (name.length < 2) { $("authErr").textContent = "Họ tên cần ít nhất 2 ký tự."; return; }
  if (!emailOk(email)) { $("authErr").textContent = "Email chưa đúng."; return; }
  if (password.length < 8) { $("authErr").textContent = "Mật khẩu cần ít nhất 8 ký tự."; return; }
  submitAuth($("regBtn"), "Đang tạo tài khoản…", async () => afterAuth(await epApi("/register", { method: "POST", body: { name, email, password } })));
};
$("forgotForm").onsubmit = (e) => {
  e.preventDefault();
  const email = $("forgotEmail").value.trim();
  if (!emailOk(email)) { $("authErr").textContent = "Email chưa đúng."; return; }
  submitAuth($("forgotBtn"), "Đang gửi…", async () => {
    const r = await epApi("/forgot-password", { method: "POST", body: { email, site: "roleplay" } });
    $("forgotOk").textContent = r.message; $("forgotOk").hidden = false;
  });
};
$("logoutBtn").onclick = async () => { try { await epApi("/logout", { method: "POST" }); } catch {} epToken.clear(); showLogin(); };

// ---------- Trang chọn tình huống ----------
function renderHome() {
  $("scenarioGrid").innerHTML = SCENARIOS.map((s, i) => `
    <button class="scene" data-i="${i}">
      <span class="scene-tile" aria-hidden="true">${s.emoji}</span>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.desc)}</p>
      <span class="cast"><span>AI: ${esc(s.aiRole)}</span><span>Bạn: ${esc(s.userRole)}</span></span>
    </button>`).join("");
}
$("scenarioGrid").onclick = (e) => { const c = e.target.closest(".scene"); if (c) start(SCENARIOS[c.dataset.i]); };
$("levels").onclick = (e) => {
  const b = e.target.closest(".seg-btn"); if (!b) return;
  document.querySelectorAll("#levels .seg-btn").forEach((c) => c.setAttribute("aria-pressed", c === b));
  state.level = b.dataset.level; ls.set("level", state.level);
};
$("customForm").onsubmit = (e) => {
  e.preventDefault();
  const ai = $("customRole").value.trim(), me = $("customUser").value.trim(), set = $("customSetting").value.trim();
  if (!ai || !set) { $("customRole").focus(); $("customRole").placeholder = "Nhập vai của AI và bối cảnh trước"; return; }
  start({ emoji: "✨", title: "Tình huống tự tạo", desc: set, aiRole: ai, userRole: me || "Bạn",
    setting: `${set}. The AI plays: ${ai}. The user plays: ${me || "themselves"}.`, goals: ["Hoàn thành cuộc hội thoại một cách tự nhiên"], vocab: [] });
};
$("homeBtn").onclick = $("backBtn").onclick = () => { if (!state.user) return; stopSpeaking(); stopMic(); show("homeView"); };

// ---------- Hội thoại ----------
function start(sc) {
  Object.assign(state, { sc, history: [], transcript: [], goalsDone: new Set(), suggestions: [] });
  $("sceneIc").textContent = sc.emoji; $("sceneTitle").textContent = sc.title;
  $("sceneAi").textContent = sc.aiRole; $("sceneUser").textContent = sc.userRole;
  $("vocab").innerHTML = sc.vocab.map((v) => `<button>${esc(v)}</button>`).join("") || '<span class="muted">—</span>';
  renderGoals();
  $("messages").innerHTML = '<div class="spacer" id="spacer"></div>'; turnStart = null;
  $("suggestions").innerHTML = "";
  show("chatView");
  turn(null);
}
$("vocab").onclick = (e) => { if (e.target.tagName === "BUTTON") speak(e.target.textContent); };
function renderGoals() {
  const goals = state.sc.goals;
  $("goals").innerHTML = goals.map((g, i) => `<li class="${state.goalsDone.has(i) ? "done" : ""}">${esc(g)}</li>`).join("");
  const done = goals.filter((_, i) => state.goalsDone.has(i)).length;
  $("goalProg").textContent = `${done}/${goals.length}`;
  $("progRing").style.strokeDashoffset = String(94.25 * (1 - (goals.length ? done / goals.length : 0)));
}

// Chỉ cuộn khi nội dung mới tràn khỏi khung. Khi đó nhảy một lần để câu bạn vừa nói nằm ở đầu khung.
let turnStart = null;
function post(el) { $("messages").insertBefore(el, $("spacer")); return el; }
function reveal(el) {
  requestAnimationFrame(() => {
    const m = $("messages"), sp = $("spacer");
    if (!el.isConnected) return;
    const elBottom = el.offsetTop + el.offsetHeight;
    if (elBottom <= m.scrollTop + m.clientHeight - 8) return;
    const pad = 12;
    const anchor = turnStart && turnStart.isConnected && elBottom - turnStart.offsetTop + pad <= m.clientHeight ? turnStart : el;
    const target = Math.max(0, anchor.offsetTop - pad);
    sp.style.height = Math.max(0, target + m.clientHeight - sp.offsetTop) + "px";
    m.scrollTo({ top: target, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}
function addMsg(who, text, vi) {
  const el = document.createElement("div");
  el.className = `msg ${who}`;
  el.innerHTML = `<div class="who">${esc(who === "ai" ? state.sc.aiRole : "Bạn")}</div>
    <div class="bubble">${esc(text)}${who === "ai" ? '<button class="speak" title="Nghe lại">🔊</button>' : ""}${vi ? `<span class="vi" ${$("showVi").checked ? "" : "hidden"}>${esc(vi)}</span>` : ""}</div>`;
  const sp = el.querySelector(".speak"); if (sp) sp.onclick = () => speak(text);
  post(el); if (who === "user") turnStart = el; reveal(el);
  state.transcript.push({ who, text });
  return el;
}
function addNote(parent, c) {
  if (!c) return;
  const n = document.createElement("div");
  if (c.system) { n.className = "note sys"; n.textContent = c.system; }
  else if (c.ok) { n.className = "note good"; n.innerHTML = `<span class="pen-label">Chuẩn rồi!</span> ${esc(c.explanation_vi)}`; }
  else { n.className = "note fix"; n.innerHTML = `<span class="pen-label">Nên nói</span><span class="better">${esc(c.corrected)}</span><span class="why">${esc(c.explanation_vi)}</span>`; }
  if (parent) parent.appendChild(n); else post(n);
  reveal(parent || n);
}
$("showVi").onchange = () => { ls.set("showVi", $("showVi").checked); document.querySelectorAll(".bubble .vi").forEach((v) => (v.hidden = !$("showVi").checked)); };
$("autoSpeak").onchange = () => ls.set("autoSpeak", $("autoSpeak").checked);
$("hintBtn").onclick = () => {
  const box = $("suggestions");
  if (box.children.length) { box.innerHTML = ""; return; }
  box.innerHTML = state.suggestions.map((s) => `<button>${esc(s)}</button>`).join("");
};
$("suggestions").onclick = (e) => { if (e.target.tagName === "BUTTON") { $("input").value = e.target.textContent; $("input").focus(); } };
$("composer").onsubmit = (e) => {
  e.preventDefault();
  const t = $("input").value.trim();
  if (!t || state.busy) return;
  $("input").value = "";
  turn(t, addMsg("user", t));
};

function scenarioPayload() {
  const { setting, aiRole, userRole, goals } = state.sc;
  return { setting, aiRole, userRole, goals };
}

async function turn(userText, userEl, audio) {
  mute(); // micro bỏ qua mọi tiếng trong lúc AI trả lời và đọc
  state.busy = true; $("sendBtn").disabled = true; $("suggestions").innerHTML = "";
  const typing = document.createElement("div");
  typing.className = "msg ai"; typing.innerHTML = '<div class="bubble typing"><i></i><i></i><i></i></div>';
  post(typing); reveal(typing);
  const history = userText == null ? [] : [...state.history, { role: "user", content: audio ? "(audio)" : userText }];
  try {
    const payload = { scenario: scenarioPayload(), level: state.level, history, vi: $("showVi").checked };
    if (audio) payload.audio = audio;
    const res = await api("/roleplay/chat", payload);
    updateQuota(res.used_today, res.daily_limit);
    const r = parseJson(res.text);
    if (audio) {
      // Ghi âm: thay "🎤 …" bằng câu AI nghe được; không nghe rõ thì bỏ lượt này
      const heard = String(r.heard || "").trim();
      if (!heard) {
        typing.remove(); userEl.remove(); state.transcript.pop();
        addNote(null, { system: "Mình chưa nghe rõ, bạn nói lại nhé." });
        state.busy = false; $("sendBtn").disabled = false; unmute();
        return;
      }
      userEl.querySelector(".bubble").textContent = heard;
      state.transcript[state.transcript.length - 1].text = heard;
      history[history.length - 1] = { role: "user", content: heard };
    }
    // Lượt mở đầu: máy chủ tự thêm lời nhắc mở đầu, nên chỉ lưu câu trả lời của AI kèm lời nhắc đó.
    state.history = userText == null
      ? [{ role: "user", content: "[Start the role-play now. Greet the learner in character and open the conversation.]" }, { role: "assistant", content: res.text }]
      : [...history, { role: "assistant", content: res.text }];
    typing.remove();
    if (userEl) addNote(userEl, r.correction);
    addMsg("ai", r.reply, r.reply_vi);
    (r.goals_done || []).forEach((i) => state.goalsDone.add(Number(i)));
    renderGoals();
    state.suggestions = Array.isArray(r.suggestions) ? r.suggestions.map(String) : [];
    state.busy = false; $("sendBtn").disabled = false;
    await afterAiReply(r.reply);
  } catch (err) {
    typing.remove();
    addNote(null, { system: err.message });
    if (userText && !audio) $("input").value = userText;
    if (userEl) { userEl.remove(); state.transcript.pop(); }
    state.busy = false; $("sendBtn").disabled = false;
    unmute();
  }
  if (!handsFree) $("input").focus();
}

// ---------- Chấm điểm ----------
$("endBtn").onclick = async () => {
  if (!state.transcript.some((t) => t.who === "user")) { addNote(null, { system: "Bạn hãy nói ít nhất một câu trước khi chấm điểm." }); return; }
  stopMic(); stopSpeaking();
  $("fbModal").hidden = false; $("fbBody").innerHTML = '<p class="muted">AI đang chấm điểm…</p>';
  try {
    const res = await api("/roleplay/feedback", { scenario: scenarioPayload(), level: state.level, transcript: state.transcript });
    updateQuota(res.used_today, res.daily_limit);
    renderFeedback(parseJson(res.text));
  } catch (err) { $("fbBody").innerHTML = `<p class="note">${esc(err.message)}</p>`; }
};
function renderFeedback(f) {
  const s = f.scores || {}, L = { grammar: "Ngữ pháp", vocabulary: "Từ vựng", fluency: "Trôi chảy", task: "Nhiệm vụ" };
  const list = (a, fn) => (Array.isArray(a) && a.length ? `<ul>${a.map(fn).join("")}</ul>` : "");
  $("fbBody").innerHTML = `<div class="scores">${Object.keys(L).map((k) => `<div class="score"><b>${esc(s[k] ?? "–")}</b><small>${L[k]}</small></div>`).join("")}</div>
    <p>${esc(f.summary_vi)}</p>
    ${f.strengths_vi?.length ? `<h3>Điểm mạnh</h3>${list(f.strengths_vi, (x) => `<li>${esc(x)}</li>`)}` : ""}
    ${f.improvements?.length ? `<h3>Cần cải thiện</h3>${list(f.improvements, (x) => `<li>${x.original ? `<s>${esc(x.original)}</s> → ` : ""}<b>${esc(x.better)}</b><br><small class="muted">${esc(x.why_vi)}</small></li>`)}` : ""}
    ${f.new_phrases?.length ? `<h3>Cụm từ nên học</h3>${list(f.new_phrases, (x) => `<li><b>${esc(x.en)}</b> — ${esc(x.vi)}</li>`)}` : ""}`;
}
$("fbClose").onclick = () => ($("fbModal").hidden = true);
$("fbNew").onclick = () => { $("fbModal").hidden = true; show("homeView"); };

// ---------- Giọng đọc (trình duyệt) ----------
function voiceNote(msg) { const n = $("voiceNote"); n.textContent = msg; n.hidden = !msg; }
let voices = [];
function loadVoices() {
  if (!("speechSynthesis" in window)) { voiceNote("Trình duyệt này không đọc được thành tiếng. Hãy dùng Chrome hoặc Edge."); return; }
  voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  // Ưu tiên giọng "Natural"/"Online" (Edge) và Google (Chrome) vì nghe tự nhiên hơn
  const score = (v) => (/natural/i.test(v.name) ? 3 : 0) + (/online|google/i.test(v.name) ? 2 : 0) + (v.lang === "en-US" ? 1 : 0);
  voices.sort((a, b) => score(b) - score(a));
  const saved = ls.get("voice", "");
  $("voice").innerHTML = voices.map((v) => `<option value="${esc(v.name)}">${esc(v.name.replace(/^Microsoft /, ""))} (${esc(v.lang)})</option>`).join("");
  if (saved && voices.some((v) => v.name === saved)) $("voice").value = saved;
}
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
$("voice").onchange = () => ls.set("voice", $("voice").value);
$("rate").onchange = () => ls.set("rate", $("rate").value);
$("testVoice").onclick = () => speak("Hello! Can you hear me? Let's practice English together.");

// Giọng đọc có sẵn của trình duyệt
function speakBrowser(text) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.name === $("voice").value) || voices[0];
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    u.rate = Number($("rate").value) || 1;
    const guard = setTimeout(resolve, 3000 + text.split(/\s+/).length * 600); // phòng khi onend không bắn
    u.onend = () => { clearTimeout(guard); resolve(); };
    u.onerror = (e) => {
      clearTimeout(guard);
      if (e.error !== "interrupted" && e.error !== "canceled") voiceNote(`Không phát được âm thanh (${e.error}). Kiểm tra loa và âm lượng.`);
      resolve();
    };
    speechSynthesis.speak(u);
  });
}
function stopSpeaking() { try { speechSynthesis.cancel(); } catch {} try { vad.ttsSrc && vad.ttsSrc.stop(); } catch {} try { ttsAudio.pause(); } catch {} }

// Đọc câu. Trên iPhone khi micro đang mở (kiểu "audio"), Safari tắt tiếng micro nếu dùng giọng đọc của trình duyệt:
//  - cách 1: tắt hẳn micro trong lúc đọc bằng giọng Safari, đọc xong mở lại;
//  - cách 2 (tự chuyển nếu micro vẫn bị tắt tiếng): giọng đọc do Gemini tạo, phát qua cùng kênh âm thanh với micro.
// iPhone/iPad: dùng giọng Gemini ngay từ đầu khi micro đang mở (giọng Safari làm Safari tắt tiếng micro)
let ttsMode = "browser"; // iPhone/iPad: đặt thành "server" ngay sau khi biết là iPhone (xem IS_IOS)
async function speak(text) {
  const micOpen = micMode === "audio" && handsFree && vad.ac;
  if (!micOpen) return speakBrowser(text);
  const wasMuted = muted;
  if (!wasMuted) { muted = true; resetSpeech(); updateMicUi(); }   // bấm 🔊 khi đang nghe: không thu lại tiếng đọc
  try {
    if (ttsMode === "server") {
      try { await speakServer(text); return; } catch (e) { vad.lastErr = "tts:" + (e.message || e); }
    }
    releaseMic();
    await speakBrowser(text);
  } finally {
    if (!wasMuted) { setTimeout(() => { muted = false; resetSpeech(); updateMicUi(); rebuildMic().then(verifyMicSoon); }, ECHO_GRACE_MS); }
  }
}
// Trình phát âm thanh thường (không bị nút gạt im lặng của iPhone chặn, phát ra loa ngoài).
// iPhone chỉ cho phát sau một lần chạm: mở khoá bằng một đoạn im lặng ngay trong cú chạm 🎤.
const ttsAudio = new Audio();
ttsAudio.setAttribute("playsinline", "");
ttsAudio.preload = "auto";
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
function unlockAudio() {
  try { ttsAudio.src = SILENT_WAV; const p = ttsAudio.play(); if (p) p.catch(() => {}); } catch {}
}
function b64ToBytes(b64) { const bin = atob(b64); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
async function fetchTts(text) { const r = await api("/roleplay/tts", { text: String(text).slice(0, 500) }); return b64ToBytes(r.data); }
function playWavElement(bytes) {
  return new Promise((done, fail) => {
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
    let guard = null;
    const finish = (ok, err) => { clearTimeout(guard); ttsAudio.onended = ttsAudio.onerror = null; URL.revokeObjectURL(url); ok ? done() : fail(err); };
    ttsAudio.onended = () => finish(true);
    ttsAudio.onerror = () => finish(false, new Error("audio-error"));
    ttsAudio.src = url;
    ttsAudio.playbackRate = Number($("rate").value) || 1;
    const sec = Math.max(1, (bytes.length - 44) / 48000);              // WAV 24 kHz 16-bit
    guard = setTimeout(() => finish(true), (sec / ttsAudio.playbackRate) * 1000 + 2500);
    const p = ttsAudio.play();
    if (p) p.catch((e) => finish(false, e));
  });
}
// Dự phòng: phát qua bộ xử lý âm thanh của trang (cùng kênh với micro)
async function playWavContext(bytes) {
  const buf = await new Promise((ok, no) => vad.ac.decodeAudioData(bytes.buffer.slice(0), ok, no));
  if (vad.ac.state !== "running") { try { await vad.ac.resume(); } catch {} }
  await new Promise((done) => {
    const src = vad.ac.createBufferSource(); vad.ttsSrc = src;
    src.buffer = buf; src.playbackRate.value = Number($("rate").value) || 1;
    src.connect(vad.ac.destination);
    const guard = setTimeout(done, (buf.duration / src.playbackRate.value) * 1000 + 1500);
    src.onended = () => { clearTimeout(guard); vad.ttsSrc = null; done(); };
    src.start();
  });
}
async function playWav(bytes) {
  try { await playWavElement(bytes); }
  catch (e) { vad.lastErr = "audio:" + (e && e.name || e); if (vad.ac) await playWavContext(bytes); }
}
// Tách câu trả lời: câu đầu và phần còn lại tạo giọng song song, câu đầu phát ngay khi xong
async function speakServer(text) {
  const parts = String(text).match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [String(text)];
  const first = parts[0].trim(), rest = parts.slice(1).join(" ").trim();
  const p1 = fetchTts(first), p2 = rest ? fetchTts(rest) : null;
  if (p2) p2.catch(() => {});
  await playWav(await p1);
  if (p2) await playWav(await p2);
}
// Tắt hẳn micro (giữ bộ xử lý âm thanh) để Safari không tắt tiếng micro khi phát giọng đọc
function releaseMic() {
  try { vad.src && vad.src.disconnect(); } catch {}
  try { vad.stream && vad.stream.getTracks().forEach((t) => t.stop()); } catch {}
  vad.src = null; vad.stream = null;
}
// 1,5 giây sau khi mở lại micro: nếu micro vẫn bị tắt tiếng thì chuyển sang giọng đọc của Gemini cho các lượt sau
function verifyMicSoon() {
  setTimeout(() => {
    if (!(handsFree && micMode === "audio" && vad.ac) || muted) return;
    if (audioDead()) {
      if (ttsMode !== "server") { ttsMode = "server"; vad.lastErr = "đổi sang giọng Gemini"; }
      rebuildMic();
    }
  }, 1500);
}

// ---------- Micro: hội thoại rảnh tay ----------
// Bấm 🎤 một lần cho cả buổi. Trong lúc AI trả lời và đọc, micro bỏ qua mọi tiếng (không thu lại tiếng loa).
// Bạn ngừng nói 2 giây thì câu được gửi tự động. Có 3 cách nghe, chọn tự động:
//  - "sr": nhận giọng nói của trình duyệt (Chrome/Edge máy tính, Android): chữ hiện ngay khi nói.
//  - "audio": iPhone/iPad (Safari bắt chạm mỗi lần nếu dùng "sr"): giữ micro mở suốt buổi, tự đo âm lượng
//    để biết lúc bắt đầu/ngừng nói, gửi đoạn ghi âm (WAV) cho AI vừa nghe vừa trả lời.
//  - "tap": dự phòng cuối cùng: mỗi lượt chạm 🎤 một lần.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const SILENCE_MS = 2000, ECHO_GRACE_MS = 400;
const IS_IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (IS_IOS) ttsMode = "server";
const AC = window.AudioContext || window.webkitAudioContext;
const AUDIO_OK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && AC);
let micMode = (IS_IOS || !SR) && AUDIO_OK ? "audio" : SR ? "sr" : "none";
let tapMode = micMode === "sr" && IS_IOS; // chỉ dùng khi iPhone không ghi âm được
let needTap = false;
let rec = null, recOn = false, handsFree = false, muted = false, draft = "", partial = "", silenceTimer = null, startWatch = null;

function showDraft() { $("input").value = (draft + (partial ? " " + partial : "")).trim(); }
function clearDraft() { draft = ""; partial = ""; clearTimeout(silenceTimer); }
function updateMicUi() {
  const btn = $("micBtn");
  const ready = handsFree && needTap && !muted;
  const listening = handsFree && !muted && !needTap;
  btn.classList.toggle("on", listening);
  btn.classList.toggle("waiting", handsFree && muted);
  btn.classList.toggle("ready", ready);
  let ic = "🎤", lbl = "Nói", aria = "Bật micro để nói";
  if (handsFree && muted) { ic = "⏳"; lbl = "Chờ AI"; aria = "AI đang trả lời"; }
  else if (ready) { ic = "🎤"; lbl = "Chạm để nói"; aria = "Chạm để nói lượt tiếp theo"; }
  else if (listening) {
    ic = "⏹";
    lbl = micMode === "audio" ? (vad.speaking ? "Đang nghe" : "Tắt mic") : tapMode ? "Đang nghe" : "Tắt mic";
    aria = tapMode ? "Đang nghe, chạm để gửi ngay" : "Tắt micro";
  }
  btn.innerHTML = `<span class="ic" aria-hidden="true">${ic}</span><span class="lbl">${lbl}</span>`;
  btn.setAttribute("aria-label", aria);
  $("input").placeholder = !handsFree ? "Nhập câu tiếng Anh…"
    : muted ? "Chờ AI nói xong…" : ready ? "Hoặc gõ câu…"
    : micMode === "audio" ? (vad.speaking ? "Đang nghe…" : "Cứ nói, ngừng 2 giây là gửi…") : "Mời bạn nói…";
}

// ===== Cách "audio": micro mở suốt buổi + tự nhận biết lúc nói (dùng cho iPhone/iPad) =====
const vad = { ac: null, stream: null, src: null, proc: null, pre: [], pcm: [], speaking: false, voicedMs: 0, onsetMs: 0, silentMs: 0, totalMs: 0, floor: 0.008,
  lastFrame: 0, zeroMs: 0, lastRms: 0, fails: 0, fixes: 0, rebuilding: false, timer: null, lastErr: "" };
const MIC_OPTS = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } };
async function startAudio() {
  // Gọi ngay trong cú chạm: iPhone chỉ cho mở micro và bật âm thanh lúc người dùng chạm
  vad.ac = new AC();
  vad.ac.resume();
  vad.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  vad.src = vad.ac.createMediaStreamSource(vad.stream);
  vad.proc = vad.ac.createScriptProcessor(4096, 1, 1);
  vad.proc.onaudioprocess = onAudio;
  vad.src.connect(vad.proc);
  vad.proc.connect(vad.ac.destination); // cần nối ra loa để trình duyệt chạy bộ xử lý (đầu ra là im lặng)
  vad.lastFrame = Date.now(); vad.zeroMs = 0; vad.fails = 0;
  // iPhone hay tạm dừng âm thanh của trang khi phát giọng đọc: tự đánh thức lại
  vad.ac.onstatechange = () => { if (handsFree && vad.ac && vad.ac.state !== "running") vad.ac.resume().catch(() => {}); };
  clearInterval(vad.timer); vad.timer = setInterval(checkAudio, 500);
}
// Micro còn sống không? (không nhận khung âm thanh, hoặc toàn im lặng tuyệt đối = iPhone đã tắt tiếng micro)
function audioDead() {
  const tr = vad.stream && vad.stream.getAudioTracks()[0];
  return !vad.ac || vad.ac.state !== "running" || !tr || tr.readyState !== "live" || tr.muted
    || Date.now() - vad.lastFrame > 1200 || vad.zeroMs > 1500;
}
// Đánh thức lại bộ xử lý âm thanh; nếu micro đã bị ngắt thì mở lại micro và nối vào bộ xử lý cũ
async function rebuildMic() {
  if (!vad.ac) return;
  try { if (vad.ac.state !== "running") await vad.ac.resume(); } catch (e) { vad.lastErr = "resume:" + e.name; }
  const tr = vad.stream && vad.stream.getAudioTracks()[0];
  if (!tr || tr.readyState !== "live" || tr.muted || vad.zeroMs > 1500 || Date.now() - vad.lastFrame > 1200) {
    try {
      const s = await navigator.mediaDevices.getUserMedia(MIC_OPTS);
      try { vad.src && vad.src.disconnect(); } catch {}
      try { vad.stream && vad.stream.getTracks().forEach((t) => t.stop()); } catch {}
      vad.stream = s; vad.src = vad.ac.createMediaStreamSource(s); vad.src.connect(vad.proc);
      vad.zeroMs = 0; vad.lastFrame = Date.now(); vad.fixes++;
    } catch (e) { vad.lastErr = "mic:" + e.name; }
  }
}
function checkAudio() {
  if (!(handsFree && micMode === "audio" && vad.ac) || muted || state.busy) return;
  if (!audioDead()) { vad.fails = 0; if (needTap) { needTap = false; updateMicUi(); } return; }
  if (vad.rebuilding) return;
  vad.rebuilding = true; vad.fails++;
  rebuildMic().finally(() => { vad.rebuilding = false; });
  if (vad.fails >= 4 && !needTap) { needTap = true; updateMicUi(); } // tự sửa không được: chờ người dùng chạm
}
function stopAudio() {
  clearInterval(vad.timer); vad.timer = null;
  try { vad.proc && (vad.proc.onaudioprocess = null, vad.proc.disconnect()); } catch {}
  try { vad.src && vad.src.disconnect(); } catch {}
  try { vad.stream && vad.stream.getTracks().forEach((t) => t.stop()); } catch {}
  try { vad.ac && vad.ac.close(); } catch {}
  Object.assign(vad, { ac: null, stream: null, src: null, proc: null, pre: [], pcm: [], speaking: false, voicedMs: 0, onsetMs: 0, silentMs: 0, totalMs: 0 });
}
function resetSpeech() { vad.pre = []; vad.pcm = []; vad.speaking = false; vad.voicedMs = vad.onsetMs = vad.silentMs = vad.totalMs = 0; }
function onAudio(e) {
  const x = e.inputBuffer.getChannelData(0);
  const frameMs = (x.length / vad.ac.sampleRate) * 1000;
  let sum = 0; for (let i = 0; i < x.length; i++) sum += x[i] * x[i];
  const rms = Math.sqrt(sum / x.length);
  vad.lastFrame = Date.now(); vad.lastRms = rms; vad.zeroMs = rms === 0 ? vad.zeroMs + frameMs : 0;
  if (!handsFree || muted || state.busy) { if (vad.speaking || vad.pre.length) { resetSpeech(); updateMicUi(); } return; }
  const thr = Math.max(0.012, vad.floor * 3);
  const frame = new Float32Array(x);
  if (!vad.speaking) {
    vad.pre.push(frame); if (vad.pre.length > 5) vad.pre.shift();      // giữ ~0,4 giây trước khi nói để không mất âm đầu
    if (rms > thr) { vad.onsetMs += frameMs; } else { vad.onsetMs = 0; vad.floor = vad.floor * 0.95 + rms * 0.05; }
    if (vad.onsetMs >= 150) {                                            // bắt đầu nói
      vad.speaking = true; vad.pcm = vad.pre.slice(); vad.pre = []; vad.voicedMs = vad.onsetMs; vad.silentMs = 0; vad.totalMs = 0;
      updateMicUi();
    }
    return;
  }
  vad.pcm.push(frame); vad.totalMs += frameMs;
  if (rms > thr * 0.7) { vad.silentMs = 0; vad.voicedMs += frameMs; } else vad.silentMs += frameMs;
  if (vad.silentMs >= SILENCE_MS || vad.totalMs >= 40000) {              // ngừng nói 2 giây (hoặc quá 40 giây)
    const pcm = vad.pcm, voiced = vad.voicedMs, sr = vad.ac.sampleRate;
    resetSpeech(); updateMicUi();
    if (voiced >= 400) sendAudio(pcm, sr);                               // bỏ qua tiếng động ngắn
  }
}
// Ghép, giảm về 16 kHz một kênh, đóng gói WAV 16-bit rồi chuyển base64
function encodeWavB64(chunks, sr) {
  const len = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(len); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const target = 16000, ratio = sr / target, n = Math.floor(len / ratio);
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, target, true); v.setUint32(28, target * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio), b = Math.min(len, Math.floor((i + 1) * ratio));
    let s = 0; for (let j = a; j < b; j++) s += all[j]; s = b > a ? s / (b - a) : all[a] || 0;
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf); let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function sendAudio(pcm, sr) {
  if (state.busy) return;
  const b64 = encodeWavB64(pcm, sr);
  turn("(audio)", addMsg("user", "🎤 …"), b64);
}

// ===== Cách "sr": nhận giọng nói của trình duyệt =====
// Bật lại nhận giọng nói bị lỗi/chậm: thử lại tối đa 3 lần rồi mới chuyển sang "Chạm để nói"
let srFails = 0;
function srRetry() {
  srFails++;
  if (srFails >= 3) {
    tapMode = true; needTap = true; updateMicUi();
    voiceNote("Trình duyệt không tự bật lại micro được, tạm thời chạm 🎤 mỗi lần nói. Nếu vẫn vậy, hãy tải lại trang.");
    return;
  }
  setTimeout(() => { if (handsFree && !muted && !recOn) startRec(); }, 400 * srFails);
}
function startRec() {
  if (!SR || !handsFree || muted || recOn) return;
  needTap = false;
  rec = new SR();
  rec.lang = "en-US"; rec.continuous = !tapMode; rec.interimResults = true;
  let started = false;
  rec.onstart = () => {
    started = true; srFails = 0;
    // Máy tính / Android: chạm một lần chạy được thì quay lại chế độ rảnh tay
    if (tapMode && !IS_IOS) { tapMode = false; voiceNote(""); }
  };
  rec.onresult = (e) => {
    if (muted) return;
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) draft = (draft + " " + r[0].transcript).trim();
      else interim += r[0].transcript;
    }
    partial = interim.trim(); showDraft(); armSilence();
  };
  rec.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      // Bị chặn khi tự bật lại: thử lại vài lần, sau đó mới chuyển sang "Chạm để nói"
      if (!tapMode) { recOn = false; rec.onend = null; srRetry(); return; }
      handsFree = false; needTap = false; updateMicUi();
      voiceNote("Trình duyệt chặn micro. Bấm biểu tượng ổ khoá cạnh địa chỉ trang, cho phép Micro rồi bấm 🎤 lại.");
    } else if (e.error === "audio-capture") {
      handsFree = false; needTap = false; updateMicUi(); voiceNote("Không tìm thấy micro. Hãy cắm micro hoặc tai nghe có micro.");
    }
  };
  rec.onend = () => {
    recOn = false; clearTimeout(startWatch);
    if (!handsFree || muted) return;
    if (tapMode) {
      if ((draft || partial) && !state.busy) { if (!draft) draft = partial; partial = ""; showDraft(); $("composer").requestSubmit(); }
      else { needTap = true; updateMicUi(); }
      return;
    }
    setTimeout(startRec, 250); // Chrome tự ngắt sau một lúc im lặng: bật lại
  };
  // start() có thể báo lỗi khi phiên cũ chưa đóng hẳn: thử lại sau một chút, không bắt người dùng chạm
  try { rec.start(); recOn = true; } catch { recOn = false; rec = null; if (tapMode) { needTap = true; updateMicUi(); } else srRetry(); return; }
  clearTimeout(startWatch);
  // Edge/Chrome đôi khi bật micro chậm: chờ 5 giây, rồi thử lại thay vì chuyển hẳn sang "Chạm để nói"
  if (!tapMode) startWatch = setTimeout(() => {
    if (!started && handsFree && !muted && recOn) { stopRec(); srRetry(); }
  }, 5000);
  updateMicUi();
}
function stopRec() { recOn = false; clearTimeout(startWatch); if (rec) { rec.onend = null; try { rec.abort(); } catch {} rec = null; } }

// ===== Dùng chung =====
function mute() { muted = true; needTap = false; clearDraft(); stopRec(); if (micMode === "audio") resetSpeech(); updateMicUi(); }
function unmute() {
  setTimeout(() => {
    muted = false; clearDraft();
    if (handsFree && micMode === "audio") { resetSpeech(); vad.fails = 0; needTap = false; updateMicUi(); rebuildMic().then(verifyMicSoon); return; } // mở lại micro, nghe tiếp
    if (handsFree && tapMode) { needTap = true; updateMicUi(); return; }          // chờ người dùng chạm
    updateMicUi(); startRec();
  }, handsFree ? ECHO_GRACE_MS : 0);
}
async function afterAiReply(text) {
  if (text && $("autoSpeak").checked) await speak(text);
  unmute();
}
function stopMic() { handsFree = false; needTap = false; clearDraft(); stopRec(); if (micMode === "audio") stopAudio(); updateMicUi(); }
function armSilence() {
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => {
    if (!handsFree || muted || state.busy) return;
    if (partial) { armSilence(); return; } // vẫn đang nói dở
    if (draft) $("composer").requestSubmit();
  }, SILENCE_MS);
}
document.addEventListener("visibilitychange", () => { if (document.hidden && handsFree) stopMic(); });
$("micBtn").onclick = () => {
  if (micMode === "none") { voiceNote("Trình duyệt này không hỗ trợ micro. Hãy dùng Safari (iPhone), Chrome hoặc Edge."); return; }
  if (handsFree && muted) return;                       // AI đang trả lời
  if (micMode === "audio") {
    if (handsFree && needTap) { needTap = false; vad.fails = 0; rebuildMic(); updateMicUi(); return; } // chạm để mở lại micro
    if (handsFree) { stopMic(); return; }
    stopSpeaking();
    unlockAudio(); // mở khoá trình phát âm thanh trong cú chạm (iPhone)
    handsFree = true; muted = state.busy; resetSpeech(); updateMicUi();
    startAudio().catch((err) => {
      stopMic();
      if (SR) { micMode = "sr"; tapMode = IS_IOS; voiceNote("Không mở được micro kiểu ghi âm, chuyển sang kiểu chạm để nói."); }
      else voiceNote(IS_IOS ? "iPhone chặn micro. Vào Cài đặt → Safari → Micro → Cho phép, rồi chạm 🎤 lại."
        : "Trình duyệt chặn micro. Bấm biểu tượng ổ khoá cạnh địa chỉ trang, cho phép Micro rồi bấm 🎤 lại.");
    });
    return;
  }
  if (handsFree && needTap) { stopSpeaking(); clearDraft(); $("input").value = ""; startRec(); return; }
  if (handsFree && tapMode && recOn) {
    const t = (draft + " " + partial).trim();
    if (t) { draft = t; partial = ""; stopRec(); showDraft(); $("composer").requestSubmit(); }
    else { stopRec(); needTap = true; updateMicUi(); }
    return;
  }
  if (handsFree) { stopMic(); return; }
  stopSpeaking();
  srFails = 0; if (!IS_IOS) tapMode = false; voiceNote(""); // mỗi lần bật micro: thử lại chế độ rảnh tay
  handsFree = true; muted = state.busy; clearDraft(); $("input").value = "";
  updateMicUi(); startRec();
};

// ---------- Chẩn đoán micro (mở trang với địa chỉ có #debug) ----------
if (/debug/.test(location.hash)) {
  const d = document.createElement("pre");
  d.style.cssText = "position:fixed;left:4px;top:4px;z-index:99;margin:0;padding:6px 8px;max-width:96vw;white-space:pre-wrap;font:11px/1.35 monospace;background:rgba(0,0,0,.78);color:#7CFC9A;border-radius:8px;pointer-events:none";
  document.body.appendChild(d);
  setInterval(() => {
    const tr = vad.stream && vad.stream.getAudioTracks()[0];
    d.textContent = `mode=${micMode} ios=${IS_IOS} handsFree=${handsFree} muted=${muted} busy=${state.busy} needTap=${needTap}
ac=${vad.ac ? vad.ac.state : "-"} track=${tr ? tr.readyState + (tr.muted ? "/MUTED" : "/on") : "-"} khung=${vad.lastFrame ? Date.now() - vad.lastFrame : "-"}ms
rms=${vad.lastRms.toFixed(4)} nền=${vad.floor.toFixed(4)} nói=${vad.speaking} zero=${Math.round(vad.zeroMs)}ms
giọng=${ttsMode} sửa=${vad.fixes} lỗi=${vad.fails} ${vad.lastErr} tts=${window.speechSynthesis && speechSynthesis.speaking}`;
  }, 300);
}

// ---------- Khởi động ----------
(async () => {
  state.level = ls.get("level", "beginner");
  document.querySelectorAll("#levels .seg-btn").forEach((c) => c.setAttribute("aria-pressed", c.dataset.level === state.level));
  $("showVi").checked = ls.get("showVi", false);
  $("autoSpeak").checked = ls.get("autoSpeak", true);
  $("rate").value = ls.get("rate", "1");
  renderHome(); updateMicUi();
  if (!epToken.get()) { showLogin(); return; }
  try { await loadMe(); show("homeView"); buyIfAsked(); }
  catch (err) { showLogin(); if (err.status !== 401) $("authErr").textContent = err.message; }
})();
