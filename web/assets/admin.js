// ===== Trang quản trị tài khoản =====
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let users = [], defaultLimit = 60, editing = null, confirmDelete = null;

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

async function load() {
  try {
    const j = await api("users");
    users = j.users; defaultLimit = j.default_daily_limit;
    $("panel").hidden = false; $("denied").hidden = true;
    if (!editing) $("fLimit").value = defaultLimit;
    render();
  } catch (e) {
    if (e.status === 401 || e.status === 403) { $("denied").hidden = false; $("panel").hidden = true; }
    else $("formErr").textContent = e.message;
  }
}

function render() {
  if (!users.length) { $("rows").innerHTML = '<tr><td colspan="6" class="muted">Chưa có tài khoản nào. Tạo tài khoản đầu tiên ở form bên trên.</td></tr>'; return; }
  $("rows").innerHTML = users.map((u) => `<tr>
    <td><b>${esc(u.username)}</b></td>
    <td>${esc(u.name)}</td>
    <td>${u.disabled ? '<span class="pill off">Đã khoá</span>' : '<span class="pill">Hoạt động</span>'}</td>
    <td class="num">${u.used_today}/${u.daily_limit}</td>
    <td class="num">${esc(u.created)}</td>
    <td style="text-align:right">
      <button class="btn small" data-edit="${esc(u.username)}">Sửa</button>
      <button class="btn small danger" data-del="${esc(u.username)}">${confirmDelete === u.username ? "Bấm lần nữa để xoá" : "Xoá"}</button>
    </td></tr>`).join("");
}

$("rows").onclick = async (e) => {
  const ed = e.target.dataset.edit, del = e.target.dataset.del;
  if (ed) {
    const u = users.find((x) => x.username === ed);
    editing = ed; confirmDelete = null;
    $("fUser").value = u.username; $("fUser").readOnly = true;
    $("fName").value = u.name; $("fPass").value = ""; $("fLimit").value = u.daily_limit; $("fDisabled").checked = u.disabled;
    $("formTitle").textContent = `Sửa tài khoản ${u.username}`;
    $("passLabel").textContent = "Mật khẩu mới (để trống nếu giữ nguyên)";
    $("saveBtn").textContent = "Lưu thay đổi"; $("cancelEdit").hidden = false;
    $("fName").focus(); render();
  }
  if (del) {
    if (confirmDelete !== del) { confirmDelete = del; render(); return; }
    try { await api("user_delete", { username: del }); toast(`Đã xoá ${del}`); confirmDelete = null; if (editing === del) resetForm(); load(); }
    catch (err) { $("formErr").textContent = err.message; }
  }
};

function resetForm() {
  editing = null;
  $("userForm").reset(); $("fUser").readOnly = false; $("fLimit").value = defaultLimit;
  $("formTitle").textContent = "Cấp tài khoản mới"; $("passLabel").textContent = "Mật khẩu";
  $("saveBtn").textContent = "Tạo tài khoản"; $("cancelEdit").hidden = true; $("formErr").textContent = "";
}
$("cancelEdit").onclick = resetForm;

$("userForm").onsubmit = async (e) => {
  e.preventDefault();
  $("formErr").textContent = "";
  const data = { username: $("fUser").value.trim(), name: $("fName").value.trim(), password: $("fPass").value,
    daily_limit: Number($("fLimit").value) || defaultLimit, disabled: $("fDisabled").checked };
  try {
    const r = await api("user_save", data);
    toast(r.created ? `Đã tạo tài khoản ${data.username}` : `Đã lưu ${data.username}`);
    resetForm(); load();
  } catch (err) { $("formErr").textContent = err.message; }
};

load();
