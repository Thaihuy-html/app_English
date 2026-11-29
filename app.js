// ===== RolePlay English – logic chính =====
const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};

const LEVELS = {
  beginner: "Beginner (CEFR A1-A2): use short, simple sentences and very common words. Speak slowly and clearly.",
  intermediate: "Intermediate (CEFR B1-B2): use natural everyday English with some common idioms.",
  advanced: "Advanced (CEFR C1-C2): use rich, natural, native-like English including idioms and nuanced vocabulary.",
};

const state = {
  level: "beginner",
  scenario: null,
  history: [],      // [{role:'user'|'assistant', content:string}] gửi cho API
  transcript: [],   // [{who:'ai'|'user', text}]
  corrections: [],
  goalsDone: new Set(),
  demoStep: 0,
  lastSuggestions: [],
  busy: false,
};

const settings = () => ({
  apiKey: store.get("apiKey", ""),
  model: store.get("model", "claude-sonnet-5-5"),
  voice: store.get("voice", ""),
  rate: store.get("rate", 1),
});
const isLive = () => !!settings().apiKey;

// ---------- HOME ----------
function renderHome() {
  const grid = $("scenarioGrid");
  grid.innerHTML = "";
  SCENARIOS.forEach((sc) => {
    const b = document.createElement("button");
    b.className = "card";
    b.innerHTML = `<div class="emoji">${sc.emoji}</div><h3>${sc.title}</h3><p>${sc.desc}</p>`;
    b.onclick = () => startScenario(sc);
    grid.appendChild(b);
  });
  updateBadge();
}

$("levels").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll("#levels .chip").forEach((c) => c.classList.remove("active"));
  btn.classList.add("active");
  state.level = btn.dataset.level;
});

$("customStart").onclick = () => {
  const aiRole = $("customRole").value.trim();
  const userRole = $("customUser").value.trim();
  const setting = $("customSetting").value.trim();
  if (!aiRole || !setting) return alert("Hãy nhập ít nhất vai của AI và bối cảnh.");
  if (!isLive()) return alert("Tình huống tự tạo cần API key. Vào ⚙️ Cài đặt để nhập key.");
  startScenario({
    id: "custom", emoji: "✨", title: "Tình huống tự tạo", desc: setting,
    aiRole, userRole: userRole || "Bạn",
    setting: `${setting}. The AI plays: ${aiRole}. The user plays: ${userRole || "themselves"}.`,
    goals: ["Hoàn thành cuộc hội thoại một cách tự nhiên"], vocab: [], demo: [],
  });
};

function showView(name) {
  $("homeView").classList.toggle("hidden", name !== "home");
  $("chatView").classList.toggle("hidden", name !== "chat");
}
$("homeBtn").onclick = $("backBtn").onclick = () => { speechSynthesis.cancel(); showView("home"); };

// ---------- CHAT ----------
function startScenario(sc) {
  Object.assign(state, {
    scenario: sc, history: [], transcript: [], corrections: [],
    goalsDone: new Set(), demoStep: 0, lastSuggestions: [],
  });
  $("sceneEmoji").textContent = sc.emoji;
  $("sceneTitle").textContent = sc.title;
  $("sceneDesc").textContent = sc.desc;
  $("sceneAiRole").textContent = sc.aiRole;
  $("sceneUserRole").textContent = sc.userRole;
  renderGoals();
  $("sceneVocab").innerHTML = sc.vocab.map((v) => `<span title="Bấm để nghe">${v}</span>`).join("") || '<span class="muted">—</span>';
  $("messages").innerHTML = "";
  $("suggestions").innerHTML = "";
  showView("chat");
  aiTurn(null);
}

$("sceneVocab").addEventListener("click", (e) => {
  if (e.target.tagName === "SPAN") speak(e.target.textContent);
});

function renderGoals() {
  $("sceneGoals").innerHTML = state.scenario.goals
    .map((g, i) => `<li class="${state.goalsDone.has(i) ? "done" : ""}">${g}</li>`).join("");
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function addMessage(who, text, vi) {
  const wrap = document.createElement("div");
  wrap.className = `msg ${who}`;
  const name = who === "ai" ? state.scenario.aiRole : "Bạn";
  wrap.innerHTML = `<div class="who">${escapeHtml(name)}</div>
    <div class="bubble">${escapeHtml(text)}${who === "ai" ? '<button class="speak" title="Nghe lại">🔊</button>' : ""}
    ${vi ? `<span class="vi ${$("showVi").checked ? "" : "hidden"}">${escapeHtml(vi)}</span>` : ""}</div>`;
  const sp = wrap.querySelector(".speak");
  if (sp) sp.onclick = () => speak(text);
  $("messages").appendChild(wrap);
  scrollDown();
  state.transcript.push({ who, text });
  return wrap;
}

function addNote(container, correction) {
  const n = document.createElement("div");
  if (!correction) return;
  if (correction.ok) {
    n.className = "note good";
    n.innerHTML = `<b>✅ Tốt lắm!</b>${escapeHtml(correction.explanation_vi || "")}`;
  } else {
    n.className = "note";
    n.innerHTML = `<b>✏️ Nên nói: “${escapeHtml(correction.corrected)}”</b>${escapeHtml(correction.explanation_vi || "")}`;
    state.corrections.push(correction);
  }
  container.appendChild(n);
  scrollDown();
}

function showTyping() {
  const t = document.createElement("div");
  t.className = "msg ai";
  t.innerHTML = `<div class="bubble typing"><span></span><span></span><span></span></div>`;
  $("messages").appendChild(t);
  scrollDown();
  return t;
}
const scrollDown = () => { const m = $("messages"); m.scrollTop = m.scrollHeight; };

function renderSuggestions(list) {
  state.lastSuggestions = list || [];
  $("suggestions").innerHTML = "";
}
$("hintBtn").onclick = () => {
  const box = $("suggestions");
  if (box.children.length) { box.innerHTML = ""; return; }
  state.lastSuggestions.forEach((s) => {
    const b = document.createElement("button");
    b.textContent = s;
    b.onclick = () => { $("input").value = s; $("input").focus(); };
    box.appendChild(b);
  });
};

$("showVi").onchange = () =>
  document.querySelectorAll(".bubble .vi").forEach((v) => v.classList.toggle("hidden", !$("showVi").checked));

$("composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("input").value.trim();
  if (!text || state.busy) return;
  $("input").value = "";
  const userEl = addMessage("user", text);
  aiTurn(text, userEl);
});

function setBusy(b) {
  state.busy = b;
  $("sendBtn").disabled = b;
}

async function aiTurn(userText, userEl) {
  setBusy(true);
  $("suggestions").innerHTML = "";
  const typing = showTyping();
  try {
    const res = isLive() ? await liveTurn(userText) : await demoTurn(userText);
    typing.remove();
    if (userEl && res.correction) addNote(userEl, res.correction);
    addMessage("ai", res.reply, res.reply_vi);
    (res.goals_done || []).forEach((i) => state.goalsDone.add(i));
    renderGoals();
    renderSuggestions(res.suggestions);
    if ($("autoSpeak").checked) speak(res.reply);
  } catch (err) {
    typing.remove();
    const n = document.createElement("div");
    n.className = "note";
    n.innerHTML = `<b>⚠️ Lỗi</b>${escapeHtml(err.message)}`;
    $("messages").appendChild(n);
    if (userText) state.history.pop(); // bỏ lượt lỗi để có thể gửi lại
  } finally {
    setBusy(false);
    $("input").focus();
  }
}

// ---------- DEMO MODE ----------
function demoTurn(userText) {
  return new Promise((resolve) => setTimeout(() => {
    const d = state.scenario.demo;
    const line = d[Math.min(state.demoStep, d.length - 1)];
    const done = state.demoStep >= d.length;
    state.demoStep++;
    let correction = null;
    if (userText) {
      const fixes = basicCheck(userText);
      correction = fixes || { ok: true, explanation_vi: "(Chế độ demo chỉ kiểm tra lỗi cơ bản. Nhập API key để được AI sửa chi tiết.)" };
    }
    const goals = state.scenario.goals.map((_, i) => i).filter((i) => i < state.demoStep - 1);
    resolve(done
      ? { reply: "That's the end of this demo conversation. Great job! Add an API key in Settings to keep chatting freely with AI.", reply_vi: "Đây là kết thúc hội thoại demo. Làm tốt lắm! Thêm API key trong Cài đặt để trò chuyện tự do với AI.", suggestions: [], correction, goals_done: goals }
      : { reply: line.en, reply_vi: line.vi, suggestions: line.s, correction, goals_done: goals });
  }, 600));
}

function basicCheck(t) {
  let fixed = t.trim();
  const notes = [];
  if (/^[a-z]/.test(fixed)) { fixed = fixed[0].toUpperCase() + fixed.slice(1); notes.push("Viết hoa chữ cái đầu câu."); }
  if (/\bi\b/.test(fixed)) { fixed = fixed.replace(/\bi\b/g, "I"); notes.push("Đại từ “I” luôn viết hoa."); }
  if (/\b(he|she|it) (have|do|go|want|like)\b/i.test(fixed)) {
    fixed = fixed.replace(/\b(he|she|it) (have|do|go|want|like)\b/gi, (m, p, v) => `${p} ${{ have: "has", do: "does", go: "goes", want: "wants", like: "likes" }[v.toLowerCase()]}`);
    notes.push("Ngôi thứ ba số ít (he/she/it) động từ thêm -s/-es.");
  }
  if (!/[.!?]$/.test(fixed)) { fixed += /^(what|where|when|why|how|who|can|could|do|does|is|are|would|may)\b/i.test(fixed) ? "?" : "."; notes.push("Thêm dấu câu ở cuối."); }
  return notes.length ? { ok: false, corrected: fixed, explanation_vi: notes.join(" ") } : null;
}

// ---------- LIVE MODE (Claude API) ----------
function systemPrompt() {
  const sc = state.scenario;
  return `You are an English conversation partner in a role-play app for Vietnamese learners.

SCENARIO: ${sc.setting}
YOU PLAY: ${sc.aiRole}. THE LEARNER PLAYS: ${sc.userRole}.
LEARNER LEVEL: ${LEVELS[state.level]}
LEARNER GOALS (indexed from 0): ${sc.goals.map((g, i) => `${i}: ${g}`).join("; ")}

RULES:
- Stay fully in character. Reply in English, 1-3 sentences, then usually ask a question to keep the conversation going.
- Gently steer the conversation so the learner can complete the goals.
- Never break character inside "reply". Put teaching only in "correction".
- Evaluate the learner's LAST message (if any) for grammar, vocabulary and naturalness.

Respond with ONLY a JSON object, no markdown, in this exact shape:
{
  "reply": "your in-character English reply",
  "reply_vi": "Vietnamese translation of your reply",
  "correction": null OR {"ok": true, "explanation_vi": "short praise in Vietnamese"} OR {"ok": false, "corrected": "a corrected / more natural version of the learner's sentence", "explanation_vi": "short explanation in Vietnamese of the mistake"},
  "suggestions": ["2-3 possible English replies the learner could say next, suited to their level"],
  "goals_done": [indexes of goals the learner has completed so far]
}
"correction" must be null on the first turn (when there is no learner message).`;
}

async function callClaude(system, messages, maxTokens = 1024) {
  const s = settings();
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": s.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({ model: s.model, max_tokens: maxTokens, system, messages }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error?.message || `API lỗi ${r.status}`);
  return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

function parseJson(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("AI trả về dữ liệu không hợp lệ, hãy thử lại.");
  return JSON.parse(m[0]);
}

async function liveTurn(userText) {
  state.history.push({
    role: "user",
    content: userText ?? "[Start the role-play now. Greet the learner in character and open the conversation.]",
  });
  const raw = await callClaude(systemPrompt(), state.history);
  const res = parseJson(raw);
  state.history.push({ role: "assistant", content: raw });
  return res;
}

// ---------- FEEDBACK ----------
$("endBtn").onclick = async () => {
  const userLines = state.transcript.filter((t) => t.who === "user");
  if (!userLines.length) return alert("Bạn chưa nói câu nào cả! Hãy thử trò chuyện trước nhé.");
  $("feedbackModal").classList.remove("hidden");
  $("feedbackBody").innerHTML = "Đang chấm điểm…";
  try {
    const fb = isLive() ? await liveFeedback() : demoFeedback(userLines);
    renderFeedback(fb);
  } catch (err) {
    $("feedbackBody").innerHTML = `<p class="note">⚠️ ${escapeHtml(err.message)}</p>`;
  }
};

async function liveFeedback() {
  const convo = state.transcript.map((t) => `${t.who === "ai" ? "AI" : "LEARNER"}: ${t.text}`).join("\n");
  const raw = await callClaude(
    `You are an encouraging English teacher for Vietnamese learners. Evaluate ONLY the LEARNER's lines. Level: ${LEVELS[state.level]}
Respond with ONLY JSON:
{"scores":{"grammar":0-10,"vocabulary":0-10,"fluency":0-10,"task":0-10},
 "summary_vi":"2-3 sentence overall comment in Vietnamese",
 "strengths_vi":["..."],
 "improvements":[{"original":"learner sentence","better":"improved version","why_vi":"Vietnamese explanation"}],
 "new_phrases":[{"en":"useful phrase for this situation","vi":"meaning"}]}`,
    [{ role: "user", content: `Scenario: ${state.scenario.setting}\nGoals: ${state.scenario.goals.join("; ")}\n\n${convo}` }],
    1500
  );
  return parseJson(raw);
}

function demoFeedback(userLines) {
  const n = userLines.length, c = state.corrections.length;
  const g = Math.max(4, 10 - c * 2);
  return {
    scores: { grammar: g, vocabulary: Math.min(10, 5 + n), fluency: Math.min(10, 4 + n), task: Math.round((state.goalsDone.size / state.scenario.goals.length) * 10) },
    summary_vi: `Bạn đã nói ${n} câu và có ${c} câu cần chỉnh sửa. (Đây là nhận xét đơn giản ở chế độ demo — thêm API key để nhận đánh giá chi tiết từ AI.)`,
    strengths_vi: ["Bạn đã chủ động tham gia hội thoại."],
    improvements: state.corrections.map((x) => ({ original: "", better: x.corrected, why_vi: x.explanation_vi })),
    new_phrases: state.scenario.vocab.map((v) => ({ en: v, vi: "" })),
  };
}

function renderFeedback(fb) {
  const s = fb.scores || {};
  const label = { grammar: "Ngữ pháp", vocabulary: "Từ vựng", fluency: "Trôi chảy", task: "Nhiệm vụ" };
  $("feedbackBody").innerHTML = `
    <div class="scores">${Object.keys(label).map((k) => `<div class="score"><b>${s[k] ?? "-"}</b><small>${label[k]}</small></div>`).join("")}</div>
    <p>${escapeHtml(fb.summary_vi || "")}</p>
    ${fb.strengths_vi?.length ? `<h4>👍 Điểm mạnh</h4><ul class="fb-list">${fb.strengths_vi.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : ""}
    ${fb.improvements?.length ? `<h4>✏️ Cần cải thiện</h4><ul class="fb-list">${fb.improvements.map((x) => `<li>${x.original ? `<s>${escapeHtml(x.original)}</s> → ` : ""}<b>${escapeHtml(x.better)}</b><br><small class="muted">${escapeHtml(x.why_vi || "")}</small></li>`).join("")}</ul>` : ""}
    ${fb.new_phrases?.length ? `<h4>📚 Cụm từ nên học</h4><ul class="fb-list">${fb.new_phrases.map((x) => `<li><b>${escapeHtml(x.en)}</b>${x.vi ? ` — ${escapeHtml(x.vi)}` : ""}</li>`).join("")}</ul>` : ""}`;
}
$("closeFeedback").onclick = () => $("feedbackModal").classList.add("hidden");
$("newSession").onclick = () => { $("feedbackModal").classList.add("hidden"); showView("home"); };

// ---------- SPEECH: TTS ----------
let voices = [];
function loadVoices() {
  voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  const sel = $("voice");
  sel.innerHTML = voices.map((v) => `<option value="${v.name}">${v.name} (${v.lang})</option>`).join("");
  const saved = settings().voice;
  if (saved) sel.value = saved;
}
if ("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const s = settings();
  u.lang = "en-US";
  u.rate = Number(s.rate) || 1;
  const v = voices.find((x) => x.name === s.voice) || voices.find((x) => x.lang === "en-US");
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

// ---------- SPEECH: RECOGNITION ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, recording = false;
$("micBtn").onclick = () => {
  if (!SR) return alert("Trình duyệt không hỗ trợ nhận diện giọng nói. Hãy dùng Google Chrome hoặc Microsoft Edge.");
  if (recording) { rec.stop(); return; }
  rec = new SR();
  rec.lang = "en-US";
  rec.interimResults = true;
  rec.onstart = () => { recording = true; $("micBtn").classList.add("recording"); speechSynthesis.cancel(); };
  rec.onresult = (e) => { $("input").value = Array.from(e.results).map((r) => r[0].transcript).join(""); };
  rec.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") alert("Lỗi micro: " + e.error); };
  rec.onend = () => { recording = false; $("micBtn").classList.remove("recording"); $("input").focus(); };
  rec.start();
};

// ---------- SETTINGS ----------
function updateBadge() {
  const live = isLive();
  $("modeBadge").textContent = live ? "AI đang bật" : "Chế độ demo";
  $("modeBadge").classList.toggle("live", live);
}
$("settingsBtn").onclick = () => {
  const s = settings();
  $("apiKey").value = s.apiKey;
  $("model").value = s.model;
  $("rate").value = s.rate;
  $("rateVal").textContent = Number(s.rate).toFixed(1);
  if (s.voice) $("voice").value = s.voice;
  $("settingsModal").classList.remove("hidden");
};
$("rate").oninput = () => ($("rateVal").textContent = Number($("rate").value).toFixed(1));
$("saveSettings").onclick = () => {
  store.set("apiKey", $("apiKey").value.trim());
  store.set("model", $("model").value);
  store.set("voice", $("voice").value);
  store.set("rate", Number($("rate").value));
  $("settingsModal").classList.add("hidden");
  updateBadge();
};
$("clearKey").onclick = () => { $("apiKey").value = ""; store.set("apiKey", ""); updateBadge(); };
document.querySelectorAll(".modal").forEach((m) =>
  m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); }));

renderHome();
