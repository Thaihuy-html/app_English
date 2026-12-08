// ===== Trang quản trị RolePlay: gói RolePlay của tài khoản EnglishPath (API api.englishpath.vn/admin) =====
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let page = 1, users = [], confirmEnd = null, searchTimer = null;

function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2500);
}
const post = (path, body) => epApi(path, { method: "POST", body });
// Ngày YYYY-MM-DD (giờ Việt Nam) cho ô chọn ngày
const ymd = (iso) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }) : "");

async function init() {
  if (!epToken.get()) return deny();
  try {
    const { user } = await epApi("/me");
    if (!user.is_admin) return deny();
  } catch { return deny(); }
  $("panel").hidden = false;
  loadStats(); loadUsers(); loadOrders();
}
function deny() { $("denied").hidden = false; $("panel").hidden = true; }

async function loadStats() {
  try {
    const { data: s } = await epApi("/admin/stats");
    const card = (n, label) => `<div class="stat-card"><b>${esc(n)}</b><small>${label}</small></div>`;
    $("stats").innerHTML = card(s.users, "tài khoản EnglishPath")
      + card(s.roleplay_users, "đang có gói RolePlay")
      + card(s.roleplay_turns_today, "lượt nói hôm nay")
      + card(vnd(s.roleplay_revenue), "doanh thu RolePlay")
      + card(s.pending_orders, "đơn đang chờ (cả 2 site)");
  } catch (e) { $("err").textContent = e.message; }
}

function planCell(rp) {
  if (rp.plan === "paid") return `<span class="pill">Đến ${vnDate(rp.plan_until)}</span>`;
  if (rp.plan_until) return `<span class="pill off" title="Đã về gói miễn phí">Hết hạn ${vnDate(rp.plan_until)}</span>`;
  return '<span class="pill free">Miễn phí</span>';
}

async function loadUsers() {
  const q = $("search").value.trim();
  try {
    const r = await epApi(`/admin/users?page=${page}&q=${encodeURIComponent(q)}`);
    users = r.data;
    renderUsers();
    const m = r.meta;
    $("pager").innerHTML = m.last_page > 1
      ? `<span class="muted small">Trang ${m.page}/${m.last_page} · ${m.total} tài khoản</span>
         <button class="btn small ghost" data-page="${m.page - 1}" ${m.page <= 1 ? "disabled" : ""}>←</button>
         <button class="btn small ghost" data-page="${m.page + 1}" ${m.page >= m.last_page ? "disabled" : ""}>→</button>`
      : `<span class="muted small">${m.total} tài khoản</span>`;
  } catch (e) { $("err").textContent = e.message; }
}
function renderUsers() {
  if (!users.length) { $("rows").innerHTML = '<tr><td colspan="5" class="muted">Không tìm thấy tài khoản phù hợp.</td></tr>'; return; }
  $("rows").innerHTML = users.map((u) => {
    const rp = u.roleplay;
    return `<tr>
      <td><b>${esc(u.name)}</b>${u.is_admin ? ' <span class="pill">Quản trị</span>' : ""}<br><small class="muted">${esc(u.email)}</small>${u.is_premium ? '<br><small class="muted">IELTS Premium</small>' : ""}</td>
      <td>${planCell(rp)}</td>
      <td class="num">${rp.used_today}/${rp.daily_limit}</td>
      <td class="num">${esc(vnDate(u.created_at))}</td>
      <td><div class="row-actions">
        <button class="btn small primary" data-ext="${u.id}" title="Bật hoặc gia hạn gói RolePlay thêm 30 ngày (nối tiếp nếu còn hạn)">+30 ngày</button>
        <input type="date" aria-label="Gói đến hết ngày" value="${ymd(rp.plan_until)}" data-date="${u.id}" />
        <button class="btn small" data-set="${u.id}" title="Đặt gói đến hết ngày đã chọn">Đặt ngày</button>
        ${rp.plan === "paid" ? `<button class="btn small danger" data-end="${u.id}">${confirmEnd === u.id ? "Bấm lần nữa" : "Kết thúc"}</button>` : ""}
      </div></td></tr>`;
  }).join("");
}
$("search").oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { page = 1; loadUsers(); }, 300); };
$("pager").onclick = (e) => { const b = e.target.closest("[data-page]"); if (b && !b.disabled) { page = Number(b.dataset.page); loadUsers(); } };

async function setPlan(id, body, btn) {
  $("err").textContent = ""; btn.disabled = true;
  try {
    const { data } = await post(`/admin/users/${id}/roleplay`, body);
    const i = users.findIndex((u) => u.id === data.id);
    if (i >= 0) users[i] = data;
    confirmEnd = null; renderUsers(); loadStats();
    toast(data.roleplay.plan === "paid" ? `${data.email}: gói RolePlay đến hết ${vnDate(data.roleplay.plan_until)}` : `${data.email}: đã về gói miễn phí`);
  } catch (e) { $("err").textContent = e.message; btn.disabled = false; }
}
$("rows").onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const { ext, set, end } = b.dataset;
  if (ext) setPlan(ext, { days: 30 }, b);
  if (set) {
    const v = document.querySelector(`[data-date="${set}"]`).value;
    if (!v) { $("err").textContent = "Chọn ngày hết hạn trước khi bấm Đặt ngày."; return; }
    setPlan(set, { until: v }, b);
  }
  if (end) {
    if (confirmEnd !== Number(end)) { confirmEnd = Number(end); renderUsers(); return; }
    setPlan(end, { days: 0 }, b);
  }
};

async function loadOrders() {
  try {
    const { data } = await epApi("/admin/orders?q=RP");
    const list = data.filter((o) => o.product === "roleplay");
    $("orders").innerHTML = list.length ? list.map((o) => `<tr>
      <td><b>${esc(o.code)}</b></td>
      <td>${o.user ? `${esc(o.user.name)}<br><small class="muted">${esc(o.user.email)}</small>` : "—"}</td>
      <td>${esc(o.plan_name)}</td>
      <td class="num">${vnd(o.amount)}</td>
      <td>${o.status === "paid" ? `<span class="pill">Đã nhận ${vnDate(o.paid_at)}</span>` : '<span class="pill free">Đang chờ</span>'}</td>
      <td class="num">${esc(vnDate(o.created_at))}</td>
      <td>${o.status === "paid" ? "" : `<button class="btn small" data-paid="${esc(o.code)}">Xác nhận đã nhận tiền</button>`}</td>
    </tr>`).join("") : '<tr><td colspan="7" class="muted">Chưa có đơn nào.</td></tr>';
  } catch (e) { $("err").textContent = e.message; }
}
$("orders").onclick = async (e) => {
  const b = e.target.closest("[data-paid]"); if (!b) return;
  if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Chắc chắn? Bấm lần nữa"; return; }
  b.disabled = true;
  try { await post(`/admin/orders/${encodeURIComponent(b.dataset.paid)}/mark-paid`, {}); toast(`Đã xác nhận ${b.dataset.paid}`); loadOrders(); loadUsers(); loadStats(); }
  catch (err) { $("err").textContent = err.message; b.disabled = false; }
};

init();
