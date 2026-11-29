// ===== RolePlay English – bản web có đăng nhập =====
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const state = { user: null, level: "beginner", sc: null, history: [], transcript: [], goalsDone: new Set(), suggestions: [], busy: false };

// ---------- Gọi máy chủ ----------
async function api(action, data) {
  const opt = data === undefined ? { credentials: "same-origin" }
    : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
  let r;
  try { r = await fetch(`api.php?action=${action}`, opt); }
  catch { throw new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && action !== "login") { showLogin(); throw new Error("Phiên đăng nhập đã hết, hãy đăng nhập lại."); }
  if (!r.ok) throw new Error(j.error || `Máy chủ báo lỗi ${r.status}.`);
  return j;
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
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePanel(); $("fbModal").hidden = true; } });
function showLogin() {
  stopMic(); stopSpeaking();
  state.user = null; $("userBar").hidden = true; show("loginView");
  setTimeout(() => $("loginUser").focus(), 0);
}
function setUser(u) {
  state.user = u;
  $("userBar").hidden = false;
  $("userName").textContent = u.name || u.username;
  $("adminLink").hidden = !u.is_admin;
  updateQuota(u.used_today, u.daily_limit);
}
function updateQuota(used, limit) {
  if (!state.user) return;
  state.user.used_today = used; state.user.daily_limit = limit;
  $("quota").innerHTML = `<span class="q-l">Hôm nay: </span>${Number(used)}/${Number(limit)} lượt`;
}
$("loginForm").onsubmit = async (e) => {
  e.preventDefault();
  $("loginErr").textContent = ""; $("loginBtn").disabled = true;
  try {
    const { user } = await api("login", { username: $("loginUser").value.trim(), password: $("loginPass").value });
    $("loginPass").value = "";
    setUser(user); show("homeView");
  } catch (err) { $("loginErr").textContent = err.message; }
  finally { $("loginBtn").disabled = false; }
};
$("logoutBtn").onclick = async () => { try { await api("logout", {}); } catch {} showLogin(); };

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

async function turn(userText, userEl) {
  mute(); // micro bỏ qua mọi tiếng trong lúc AI trả lời và đọc
  state.busy = true; $("sendBtn").disabled = true; $("suggestions").innerHTML = "";
  const typing = document.createElement("div");
  typing.className = "msg ai"; typing.innerHTML = '<div class="bubble typing"><i></i><i></i><i></i></div>';
  post(typing); reveal(typing);
  const history = userText == null ? [] : [...state.history, { role: "user", content: userText }];
  try {
    const res = await api("chat", { scenario: scenarioPayload(), level: state.level, history, vi: $("showVi").checked });
    updateQuota(res.used_today, res.daily_limit);
    const r = parseJson(res.text);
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
    if (userText) $("input").value = userText;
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
    const res = await api("feedback", { scenario: scenarioPayload(), level: state.level, transcript: state.transcript });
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

function speak(text) {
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
function stopSpeaking() { try { speechSynthesis.cancel(); } catch {} }

// ---------- Micro: hội thoại rảnh tay ----------
// Bấm 🎤 một lần: micro tắt trong lúc AI trả lời và đọc (không thu lại tiếng loa),
// rồi tự bật lại khi AI đọc xong. Bạn ngừng nói 2 giây thì câu được gửi tự động.
// iPhone/iPad (và trình duyệt nào không cho tự bật lại micro): mỗi lượt chạm 🎤 một lần
// ("Chạm để nói"), vì Safari chỉ cho mở micro ngay trong lúc người dùng chạm.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const SILENCE_MS = 2000, ECHO_GRACE_MS = 400;
const IS_IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let tapMode = IS_IOS;   // true: mỗi lượt chạm để nói
let needTap = false;    // đang chờ người dùng chạm để nói lượt tiếp theo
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
  else if (listening) { ic = "⏹"; lbl = tapMode ? "Đang nghe" : "Tắt mic"; aria = tapMode ? "Đang nghe, chạm để gửi ngay" : "Tắt micro"; }
  btn.innerHTML = `<span class="ic" aria-hidden="true">${ic}</span><span class="lbl">${lbl}</span>`;
  btn.setAttribute("aria-label", aria);
  $("input").placeholder = !handsFree ? "Nhập câu tiếng Anh…"
    : muted ? "Chờ AI nói xong…" : ready ? "Hoặc gõ câu…" : "Mời bạn nói…";
}
function startRec() {
  if (!SR || !handsFree || muted || recOn) return;
  needTap = false;
  rec = new SR();
  rec.lang = "en-US"; rec.continuous = !tapMode; rec.interimResults = true;
  let started = false;
  rec.onstart = () => { started = true; };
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
      // Bị chặn khi tự bật lại (không có cú chạm): chuyển sang "Chạm để nói" thay vì tắt hẳn
      if (!tapMode) { tapMode = true; needTap = true; updateMicUi(); return; }
      handsFree = false; needTap = false; updateMicUi();
      voiceNote(IS_IOS ? "iPhone chặn micro. Vào Cài đặt → Safari → Micro → Cho phép, rồi chạm 🎤 lại."
        : "Trình duyệt chặn micro. Bấm biểu tượng ổ khoá cạnh địa chỉ trang, cho phép Micro rồi bấm 🎤 lại.");
    } else if (e.error === "audio-capture") {
      handsFree = false; needTap = false; updateMicUi(); voiceNote("Không tìm thấy micro. Hãy cắm micro hoặc tai nghe có micro.");
    }
  };
  rec.onend = () => {
    recOn = false; clearTimeout(startWatch);
    if (!handsFree || muted) return;
    if (tapMode) {
      // Kiểu chạm: hết lượt nghe thì gửi câu đã nói, nếu chưa nói gì thì chờ chạm lại
      if ((draft || partial) && !state.busy) { if (!draft) draft = partial; partial = ""; showDraft(); $("composer").requestSubmit(); }
      else { needTap = true; updateMicUi(); }
      return;
    }
    // Chrome tự ngắt nhận diện sau một lúc im lặng: bật lại nếu vẫn đang ở chế độ rảnh tay
    setTimeout(startRec, 250);
  };
  try { rec.start(); recOn = true; } catch { recOn = false; needTap = true; }
  // Trình duyệt không báo lỗi nhưng cũng không mở micro: sau 2,5 giây chuyển sang "Chạm để nói"
  clearTimeout(startWatch);
  if (!tapMode) startWatch = setTimeout(() => {
    if (!started && handsFree && !muted && recOn) { stopRec(); tapMode = true; needTap = true; updateMicUi(); }
  }, 2500);
  updateMicUi();
}
function stopRec() { recOn = false; clearTimeout(startWatch); if (rec) { rec.onend = null; try { rec.abort(); } catch {} rec = null; } }
function mute() { muted = true; needTap = false; clearDraft(); stopRec(); updateMicUi(); }
function unmute() {
  setTimeout(() => {
    muted = false; clearDraft();
    if (handsFree && tapMode) { needTap = true; updateMicUi(); return; } // chờ người dùng chạm
    updateMicUi(); startRec();
  }, handsFree ? ECHO_GRACE_MS : 0);
}
async function afterAiReply(text) {
  if (text && $("autoSpeak").checked) await speak(text);
  unmute();
}
function stopMic() { handsFree = false; needTap = false; clearDraft(); stopRec(); updateMicUi(); }
function armSilence() {
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => {
    if (!handsFree || muted || state.busy) return;
    if (partial) { armSilence(); return; } // vẫn đang nói dở
    if (draft) $("composer").requestSubmit();
  }, SILENCE_MS);
}
$("micBtn").onclick = () => {
  if (!SR) { voiceNote("Trình duyệt này không hỗ trợ nói. Hãy dùng Safari mới trên iPhone, hoặc Chrome / Edge."); return; }
  if (handsFree && muted) return;                       // AI đang trả lời
  if (handsFree && needTap) { stopSpeaking(); clearDraft(); $("input").value = ""; startRec(); return; } // chạm để nói lượt mới
  if (handsFree && tapMode && recOn) {                  // đang nghe kiểu chạm: chạm lần nữa để gửi ngay
    const t = (draft + " " + partial).trim();
    if (t) { draft = t; partial = ""; stopRec(); showDraft(); $("composer").requestSubmit(); }
    else { stopRec(); needTap = true; updateMicUi(); }
    return;
  }
  if (handsFree) { stopMic(); return; }
  stopSpeaking();
  handsFree = true; muted = state.busy; clearDraft(); $("input").value = "";
  updateMicUi(); startRec();
};

// ---------- Khởi động ----------
(async () => {
  state.level = ls.get("level", "beginner");
  document.querySelectorAll("#levels .seg-btn").forEach((c) => c.setAttribute("aria-pressed", c.dataset.level === state.level));
  $("showVi").checked = ls.get("showVi", false);
  $("autoSpeak").checked = ls.get("autoSpeak", true);
  $("rate").value = ls.get("rate", "1");
  renderHome(); updateMicUi();
  try {
    const { user } = await api("me");
    if (user) { setUser(user); show("homeView"); } else showLogin();
  } catch (err) { showLogin(); $("loginErr").textContent = err.message; }
})();
