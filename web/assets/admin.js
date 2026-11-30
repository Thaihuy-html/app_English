// ===== Trang quản trị tài khoản =====
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let users = [], shop = null, today = "", editing = null, confirmDelete = null;

async function api(action, data) {
  const opt = data === undefined ? { credentials: "same-origin" }
    : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
  const r = await fetch(`api.php?action=${action}`, opt);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || `Lỗi ${r.status}`); e.status = r.status; throw e; }
  return j;
}
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2500);
}
const dmy = (ymd) => (ymd ? ymd.split("-").reverse().join("/") : "");

async function load() {
  try {
    const j = await api("users");
    users = j.users; shop = j.shop; today = j.today;
    $("panel").hidden = false; $("denied").hidden = true;
    $("planInfo").textContent = `Miễn phí: ${shop.free_limit} lượt/ngày. Gói tháng (${Number(shop.price).toLocaleString("vi-VN")}đ / ${shop.days} ngày): ${shop.paid_limit} lượt/ngày. Mỗi câu nói hoặc mỗi lần chấm điểm tính 1 lượt; lượt đặt lại lúc 0 giờ (giờ Việt Nam).`;
    render();
  } catch (e) {
    if (e.status === 401 || e.status === 403) { $("denied").hidden = false; $("panel").hidden = true; }
    else $("formErr").textContent = e.message;
  }
}

function planCell(u) {
  if (u.plan === "paid") return `<span class="pill">Tháng · đến ${dmy(u.plan_until)}</span>`;
  if (u.plan_until) return `<span class="pill off" title="Đã về gói miễn phí">Hết hạn ${dmy(u.plan_until)}</span>`;
  return '<span class="pill free">Miễn phí</span>';
}

function render() {
  const paid = users.filter((u) => u.plan === "paid").length;
  $("stats").innerHTML = `<b>${users.length}</b> tài khoản · <b>${paid}</b> đang dùng gói tháng · <b>${users.filter((u) => u.created === today).length}</b> đăng ký hôm nay`;
  const q = $("search").value.trim().toLowerCase();
  const list = q ? users.filter((u) => u.username.includes(q) || (u.phone || "").includes(q) || (u.name || "").toLowerCase().includes(q)) : users;
  if (!list.length) { $("rows").innerHTML = `<tr><td colspan="6" class="muted">${users.length ? "Không tìm thấy tài khoản phù hợp." : "Chưa có tài khoản nào."}</td></tr>`; return; }
  $("rows").innerHTML = list.map((u) => `<tr>
    <td><b>${esc(u.username)}</b>${u.name ? `<br><small class="muted">${esc(u.name)}</small>` : ""}${u.disabled ? ' <span class="pill off">Đã khoá</span>' : ""}</td>
    <td class="num">${u.phone ? `<a href="https://zalo.me/${esc(u.phone)}" target="_blank" rel="noopener" title="Nhắn Zalo">${esc(u.phone)}</a>` : '<span class="muted">—</span>'}</td>
    <td>${planCell(u)}</td>
    <td class="num">${u.used_today}/${u.daily_limit}</td>
    <td class="num">${esc(dmy(u.created))}</td>
    <td style="text-align:right">
      <button class="btn small primary" data-ext="${esc(u.username)}" title="Bật hoặc gia hạn gói tháng thêm ${shop.days} ngày">+${shop.days} ngày</button>
      <button class="btn small" data-edit="${esc(u.username)}">Sửa</button>
      <button class="btn small danger" data-del="${esc(u.username)}">${confirmDelete === u.username ? "Bấm lần nữa để xoá" : "Xoá"}</button>
    </td></tr>`).join("");
}
$("search").oninput = render;

$("rows").onclick = async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const { edit: ed, del, ext } = b.dataset;
  if (ext) {
    b.disabled = true;
    try { const r = await api("user_extend", { username: ext }); toast(`${ext}: gói tháng đến hết ${dmy(r.plan_until)}`); await load(); }
    catch (err) { $("formErr").textContent = err.message; b.disabled = false; }
  }
  if (ed) {
    const u = users.find((x) => x.username === ed);
    editing = ed; confirmDelete = null;
    $("fUser").value = u.username; $("fUser").readOnly = true;
    $("fName").value = u.name; $("fPhone").value = u.phone || ""; $("fPass").value = ""; $("fUntil").value = u.plan_until || ""; $("fDisabled").checked = u.disabled;
    $("formTitle").textContent = `Sửa tài khoản ${u.username}`;
    $("passLabel").textContent = "Mật khẩu mới (để trống nếu giữ nguyên)";
    $("saveBtn").textContent = "Lưu thay đổi"; $("cancelEdit").hidden = false;
    $("fPhone").focus(); render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (del) {
    if (confirmDelete !== del) { confirmDelete = del; render(); return; }
    try { await api("user_delete", { username: del }); toast(`Đã xoá ${del}`); confirmDelete = null; if (editing === del) resetForm(); load(); }
    catch (err) { $("formErr").textContent = err.message; }
  }
};

function resetForm() {
  editing = null;
  $("userForm").reset(); $("fUser").readOnly = false;
  $("formTitle").textContent = "Cấp tài khoản mới"; $("passLabel").textContent = "Mật khẩu";
  $("saveBtn").textContent = "Tạo tài khoản"; $("cancelEdit").hidden = true; $("formErr").textContent = "";
}
$("cancelEdit").onclick = resetForm;

$("userForm").onsubmit = async (e) => {
  e.preventDefault();
  $("formErr").textContent = "";
  const data = { username: $("fUser").value.trim(), name: $("fName").value.trim(), phone: $("fPhone").value.trim(),
    password: $("fPass").value, plan_until: $("fUntil").value, disabled: $("fDisabled").checked };
  try {
    const r = await api("user_save", data);
    toast(r.created ? `Đã tạo tài khoản ${data.username}` : `Đã lưu ${data.username}`);
    resetForm(); load();
  } catch (err) { $("formErr").textContent = err.message; }
};

load();
