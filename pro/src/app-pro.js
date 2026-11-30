// ===== RolePlay English – bản dùng tài khoản Claude (Artifact) =====
const $ = (id) => document.getElementById(id);
const LEVELS = {
  beginner: "Beginner (CEFR A1-A2): short, simple sentences and very common words.",
  intermediate: "Intermediate (CEFR B1-B2): natural everyday English with some common idioms.",
  advanced: "Advanced (CEFR C1-C2): rich, native-like English with idioms and nuance.",
};
const state = { level: "beginner", sc: null, turns: [], transcript: [], goalsDone: new Set(), suggestions: [], busy: false };
let sample = null, tts = null, dict = null;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ERR = {
  not_granted: "Bạn chưa cho phép trang dùng Claude. Hãy mở menu Permissions của trang để bật lại.",
  rate_limited: "Bạn đã gửi quá nhanh hoặc đã hết lượt dùng. Đợi một lát rồi gửi lại.",
};
const errText = (e) => ERR[e?.code] || `Claude chưa trả lời được (${e?.code || "lỗi"}). Hãy gửi lại.`;

// ---------- capabilities ----------
(async () => {
  const use = (n) => (window.claude?.use ? window.claude.use(n) : Promise.resolve(null));
  [sample, tts, dict] = await Promise.all([use("sample"), use("tts"), use("dictation")]);
  const st = $("status");
  if (sample) { st.textContent = "Đang dùng tài khoản Claude của bạn"; st.classList.remove("off"); }
  else st.textContent = "Mở trang này trong claude.ai để trò chuyện với Claude";
  if (dict) setupDictation();
  if (!tts) voiceNote("Giọng Claude không có ở đây, trang sẽ dùng giọng đọc của trình duyệt.");
})();

// ---------- home ----------
function renderHome() {
  $("scenarioGrid").innerHTML = SCENARIOS.map((s, i) => `
    <button class="card" data-i="${i}"><span class="ic">${s.emoji}</span><h3>${esc(s.title)}</h3>
    <p>${esc(s.desc)}</p><span class="meta">${esc(s.aiRole)}</span></button>`).join("");
}
$("scenarioGrid").onclick = (e) => { const c = e.target.closest(".card"); if (c) start(SCENARIOS[c.dataset.i]); };
$("levels").onclick = (e) => {
  const b = e.target.closest(".chip"); if (!b) return;
  document.querySelectorAll("#levels .chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
  state.level = b.dataset.level;
};
$("customForm").onsubmit = (e) => {
  e.preventDefault();
  const ai = $("customRole").value.trim(), me = $("customUser").value.trim(), set = $("customSetting").value.trim();
  if (!ai || !set) { $("customRole").focus(); $("customRole").placeholder = "Nhập vai của Claude và bối cảnh trước"; return; }
  start({ emoji: "✨", title: "Tình huống tự tạo", desc: set, aiRole: ai, userRole: me || "Bạn",
    setting: `${set}. The AI plays: ${ai}. The user plays: ${me || "themselves"}.`, goals: ["Hoàn thành cuộc hội thoại một cách tự nhiên"], vocab: [] });
};
function show(view) { $("homeView").hidden = view !== "home"; $("chatView").hidden = view !== "chat"; }
$("homeBtn").onclick = $("backBtn").onclick = () => { stopSpeaking(); stopMic(); show("home"); };

// ---------- chat ----------
function start(sc) {
  Object.assign(state, { sc, turns: [], transcript: [], goalsDone: new Set(), suggestions: [] });
  $("sceneIc").textContent = sc.emoji; $("sceneTitle").textContent = sc.title;
  $("sceneAi").textContent = sc.aiRole; $("sceneUser").textContent = sc.userRole;
  $("vocab").innerHTML = sc.vocab.map((v) => `<button>${esc(v)}</button>`).join("") || '<span class="muted">—</span>';
  renderGoals(); $("messages").innerHTML = '<div class="spacer" id="spacer"></div>'; turnStart = null; $("suggestions").innerHTML = "";
  show("chat");
  if (!sample) { addNote(null, { system: "Trang này cần chạy trong claude.ai để Claude đóng vai. Hãy mở link artifact trong claude.ai." }); return; }
  turn(null);
}
$("testVoice").onclick = () => speak("Hello! Can you hear me? Let's practice English together.");
$("vocab").onclick =(e) => { if (e.target.tagName === "BUTTON") speak(e.target.textContent); };
function renderGoals() {
  $("goals").innerHTML = state.sc.goals.map((g, i) => `<li class="${state.goalsDone.has(i) ? "done" : ""}">${esc(g)}</li>`).join("");
}
// Chỉ cuộn khi nội dung mới tràn khỏi màn hình. Khi đó nhảy một lần để câu bạn vừa nói nằm ở đầu khung,
// chừa chỗ trống bên dưới cho các lượt tiếp theo -> không cuộn liên tục mỗi lần có tin mới.
let turnStart = null;
function post(el) { const m = $("messages"); m.insertBefore(el, $("spacer")); return el; }
function reveal(el) {
  requestAnimationFrame(() => {
    const m = $("messages"), sp = $("spacer");
    if (!el.isConnected) return;
    const elBottom = el.offsetTop + el.offsetHeight;
    if (elBottom <= m.scrollTop + m.clientHeight - 8) return; // vẫn nhìn thấy: không cuộn
    const pad = 12;
    const anchor = turnStart && turnStart.isConnected && elBottom - turnStart.offsetTop + pad <= m.clientHeight ? turnStart : el;
    const target = Math.max(0, anchor.offsetTop - pad);
    // chừa đủ khoảng trống bên dưới để có thể đưa anchor lên đầu khung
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
  if (c.system) { n.className = "note sys"; n.innerHTML = `<b>Lưu ý</b>${esc(c.system)}`; }
  else if (c.ok) { n.className = "note good"; n.innerHTML = `<span class="pen-label">Chuẩn rồi!</span> ${esc(c.explanation_vi)}`; }
  else { n.className = "note fix"; n.innerHTML = `<span class="pen-label">Nên nói</span><span class="better">${esc(c.corrected)}</span><span class="why">${esc(c.explanation_vi)}</span>`; }
  if (parent) parent.appendChild(n); else post(n);
  reveal(parent || n);
}
$("showVi").onchange = () => document.querySelectorAll(".bubble .vi").forEach((v) => (v.hidden = !$("showVi").checked));
$("hintBtn").onclick = () => {
  const box = $("suggestions");
  if (box.children.length) { box.innerHTML = ""; return; }
  box.innerHTML = state.suggestions.map((s) => `<button>${esc(s)}</button>`).join("");
};
$("suggestions").onclick = (e) => { if (e.target.tagName === "BUTTON") { $("input").value = e.target.textContent; $("input").focus(); } };
$("composer").onsubmit = (e) => {
  e.preventDefault();
  const t = $("input").value.trim();
  if (!t || state.busy || !sample) return;
  $("input").value = "";
  turn(t, addMsg("user", t));
};

function rules() {
  const sc = state.sc;
  return `You are an English conversation partner in a role-play app for Vietnamese learners.
SCENARIO: ${sc.setting}
YOU PLAY: ${sc.aiRole}. THE LEARNER PLAYS: ${sc.userRole}.
LEARNER LEVEL: ${LEVELS[state.level]}
LEARNER GOALS (indexed from 0): ${sc.goals.map((g, i) => `${i}: ${g}`).join("; ")}
RULES: Stay in character. Reply in English, 1-3 sentences, usually ending with a question. Gently steer so the learner can complete the goals. Teaching goes only in "correction". Evaluate the learner's LAST message for grammar, vocabulary and naturalness.
Respond with ONLY a JSON object, no markdown fences:
{"reply":"in-character English reply","reply_vi":"Vietnamese translation of reply",
"correction": null | {"ok":true,"explanation_vi":"short praise in Vietnamese"} | {"ok":false,"corrected":"better version of learner's sentence","explanation_vi":"short Vietnamese explanation"},
"suggestions":["2-3 English replies the learner could say next, at their level"],
"goals_done":[indexes of goals completed so far]}
"correction" is null on the first turn.

[The role-play starts now. Greet the learner in character and open the conversation.]`;
}
function parse(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) throw { code: "bad_json" };
  return JSON.parse(m[0]);
}

async function turn(userText, userEl) {
  mute(); // bỏ qua micro trong lúc Claude trả lời và đọc; cũng xoá bản nháp cũ
  state.busy = true; $("sendBtn").disabled = true; $("suggestions").innerHTML = "";
  const typing = document.createElement("div");
  typing.className = "msg ai"; typing.innerHTML = '<div class="bubble typing"><i></i><i></i><i></i></div>';
  post(typing); reveal(typing);
  const turns = userText == null ? [{ role: "user", content: rules() }] : [...state.turns, { role: "user", content: userText }];
  try {
    const { text } = await sample(turns, { cache: false, modelTier: "quick" });
    const r = parse(text);
    state.turns = [...turns, { role: "assistant", content: text }];
    typing.remove();
    if (userEl) addNote(userEl, r.correction);
    addMsg("ai", r.reply, r.reply_vi);
    (r.goals_done || []).forEach((i) => state.goalsDone.add(Number(i)));
    renderGoals();
    state.suggestions = Array.isArray(r.suggestions) ? r.suggestions.map(String) : [];
    afterAiReply(r.reply);
  } catch (e) {
    typing.remove();
    addNote(null, { system: errText(e) });
    unmute();
    if (userText) $("input").value = userText;
    if (userEl) { userEl.remove(); state.transcript.pop(); }
  } finally {
    state.busy = false; $("sendBtn").disabled = false; $("input").focus();
  }
}

// ---------- feedback ----------
$("endBtn").onclick = async () => {
  if (!state.transcript.some((t) => t.who === "user")) { addNote(null, { system: "Bạn hãy nói ít nhất một câu trước khi chấm điểm." }); return; }
  if (!sample) return;
  $("fbModal").hidden = false; $("fbBody").innerHTML = '<p class="muted">Claude đang chấm điểm… (có thể mất khoảng 30 giây)</p>';
  const convo = state.transcript.map((t) => `${t.who === "ai" ? "AI" : "LEARNER"}: ${t.text}`).join("\n");
  try {
    const { text } = await sample(`You are an encouraging English teacher for Vietnamese learners. Evaluate ONLY the LEARNER's lines. Level: ${LEVELS[state.level]}
Scenario: ${state.sc.setting}
Goals: ${state.sc.goals.join("; ")}

${convo}

Respond with ONLY JSON:
{"scores":{"grammar":0-10,"vocabulary":0-10,"fluency":0-10,"task":0-10},"summary_vi":"2-3 sentences in Vietnamese","strengths_vi":["..."],"improvements":[{"original":"learner sentence","better":"improved","why_vi":"Vietnamese explanation"}],"new_phrases":[{"en":"useful phrase","vi":"meaning"}]}`, { cache: false });
    renderFeedback(parse(text));
  } catch (e) { $("fbBody").innerHTML = `<p class="note">${esc(errText(e))}</p>`; }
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
$("fbNew").onclick = () => { $("fbModal").hidden = true; show("home"); };

// ---------- voice out ----------
let ttsBroken = false;
function voiceNote(msg) {
  const n = $("voiceNote"); if (!n) return;
  n.textContent = msg; n.hidden = !msg;
}
// Đọc bằng giọng trình duyệt; resolve khi đọc xong.
function browserSpeak(text) {
  return new Promise((resolve) => {
    try {
      if (!("speechSynthesis" in window)) throw new Error("no_tts");
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      const vs = speechSynthesis.getVoices();
      const v = vs.find((x) => x.lang === "en-US") || vs.find((x) => x.lang.startsWith("en"));
      if (v) u.voice = v;
      const guard = setTimeout(resolve, 2500 + text.split(/\s+/).length * 500); // phòng khi onend không bắn
      u.onend = () => { clearTimeout(guard); resolve(); };
      u.onerror = (e) => { clearTimeout(guard); if (e.error !== "interrupted" && e.error !== "canceled") voiceNote(`Không phát được âm thanh (${e.error}). Kiểm tra loa và âm lượng của tab.`); resolve(); };
      speechSynthesis.speak(u);
    } catch { voiceNote("Trình duyệt này không đọc được thành tiếng. Hãy thử Chrome hoặc Edge."); resolve(); }
  });
}
// Đọc câu; resolve khi đọc xong. Khi micro đang mở (rảnh tay), giọng Claude báo "busy" nên dùng giọng trình duyệt.
async function speak(text) {
  if (tts && !ttsBroken && !listening) {
    try { await tts.speak(text, { language: "en" }); voiceNote(""); return; }
    catch (e) {
      const code = e?.code || "error";
      if (["viewer_stopped", "cancelled", "stopped", "replaced"].includes(code)) return;
      if (code === "not_granted" || code === "unavailable") ttsBroken = true;
      if (code !== "busy") voiceNote(`Giọng Claude chưa dùng được (${code}), đang dùng giọng của trình duyệt.`);
    }
  }
  await browserSpeak(text);
}
function stopSpeaking() { try { tts?.stop(); } catch {} try { speechSynthesis.cancel(); } catch {} }

// ---------- voice in: chế độ hội thoại rảnh tay ----------
// Bấm 🎤 một lần: micro mở suốt buổi. Lúc Claude đang trả lời/đang đọc thì bỏ qua mọi tiếng thu được
// (tránh thu lại giọng từ loa). Bạn ngừng nói ~2 giây thì câu được gửi tự động.
let listening = false, handsFree = false, muted = false, draft = "", partial = "", silenceTimer = null;
const SILENCE_MS = 2000, ECHO_GRACE_MS = 800;

function showDraft() { $("input").value = (draft + (partial ? " " + partial : "")).trim(); }
function clearDraft() { draft = ""; partial = ""; clearTimeout(silenceTimer); }
function mute() { muted = true; clearDraft(); updateMicUi(); }
function unmute() {
  if (!handsFree) { muted = false; updateMicUi(); return; }
  setTimeout(() => { clearDraft(); muted = false; updateMicUi(); }, ECHO_GRACE_MS);
}
function updateMicUi() {
  const btn = $("micBtn");
  btn.classList.toggle("on", handsFree);
  btn.textContent = handsFree ? "⏹ Tắt mic" : "🎤";
  $("input").placeholder = !handsFree ? "Trả lời bằng tiếng Anh… (bấm 🎤 để nói)"
    : muted ? "Chờ Claude nói xong…" : "Mời bạn nói… (ngừng 2 giây là tự gửi)";
}

// Gọi sau khi Claude trả lời xong (hoặc lỗi): đọc câu rồi mở lại micro.
async function afterAiReply(text) {
  if (text && $("autoSpeak").checked) await speak(text);
  unmute();
}

function setupDictation() {
  const btn = $("micBtn"); btn.hidden = false;
  updateMicUi();
  dict.onPartial(({ text }) => {
    if (muted || !handsFree) return;
    partial = text.trim(); showDraft(); armSilence();
  });
  dict.onFinal(({ text }) => {
    if (muted || !handsFree) return;
    draft = (draft + " " + text).trim(); partial = ""; showDraft(); armSilence();
  });
  dict.onState(({ state: s, reason }) => {
    listening = s !== "idle";
    if (s === "idle") {
      if (reason === "unavailable" || reason === "not_granted") btn.hidden = true;
      if (handsFree) { handsFree = false; clearDraft(); }
      if (reason === "hidden") voiceNote("Micro đã tắt vì bạn rời tab. Bấm 🎤 để bật lại.");
    }
    updateMicUi();
  });
  btn.onclick = () => {
    if (handsFree) { handsFree = false; clearDraft(); dict.stop().catch(() => {}); updateMicUi(); return; }
    stopSpeaking();
    handsFree = true; muted = state.busy; clearDraft();
    $("input").value = "";
    updateMicUi();
    // start() phải gọi đồng bộ ngay trong cú bấm
    dict.start({ language: "en-US" }).catch((e) => {
      handsFree = false; updateMicUi();
      if (e?.code === "not_granted" || e?.code === "unavailable") btn.hidden = true;
    });
  };
}
function armSilence() {
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => {
    if (!handsFree || muted || state.busy) return;
    if (partial) { armSilence(); return; } // vẫn đang nói dở
    if (draft) $("composer").requestSubmit();
  }, SILENCE_MS);
}
function stopMic() { if (handsFree) { handsFree = false; clearDraft(); dict?.stop().catch(() => {}); updateMicUi(); } }

renderHome();
