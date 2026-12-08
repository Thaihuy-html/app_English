// ===== Tài khoản EnglishPath: dùng chung với IELTS Path (api.englishpath.vn) =====
const EP_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const EP = {
  API: EP_LOCAL ? "http://localhost:8000/api" : "https://api.englishpath.vn/api",
  // OAuth client "IELTS Path web" (Google Cloud): công khai; roleplay.englishpath.vn phải có trong Authorized JavaScript origins.
  GOOGLE_CLIENT_ID: "155875956301-98603s3vsej0l16dpc8pdiu1rabruina.apps.googleusercontent.com",
  IELTS: "https://ielts.englishpath.vn",
  TOKEN_KEY: "englishpath:token",
};

const epToken = {
  get: () => { try { return localStorage.getItem(EP.TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { localStorage.setItem(EP.TOKEN_KEY, t); } catch {} },
  clear: () => { try { localStorage.removeItem(EP.TOKEN_KEY); } catch {} },
};

// Gọi API Laravel. Lỗi trả về Error có .status, .code (vd "free_limit") và câu báo lỗi tiếng Việt.
async function epApi(path, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const t = epToken.get();
  if (t) headers.Authorization = `Bearer ${t}`;
  let r;
  try { r = await fetch(EP.API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw Object.assign(new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."), { status: 0 }); }
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) epToken.clear();
    const first = j.errors ? Object.values(j.errors)[0]?.[0] : null;
    const fallback = r.status === 401 ? "Phiên đăng nhập đã hết, hãy đăng nhập lại."
      : r.status === 429 ? "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." : `Máy chủ báo lỗi ${r.status}.`;
    throw Object.assign(new Error(first || j.message || fallback), { status: r.status, code: j.code || null });
  }
  return j;
}

// Nút "Đăng nhập bằng Google" vẽ vào slot; onToken(kết quả /auth/google) khi xong, onError(câu báo lỗi).
let epGsi = null;
function epGoogleButton(slot, { text = "signin_with", onDone, onError } = {}) {
  if (!EP.GOOGLE_CLIENT_ID || !slot) return;
  epGsi ??= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = no;
    document.head.append(s);
  });
  epGsi.then(() => {
    google.accounts.id.initialize({
      client_id: EP.GOOGLE_CLIENT_ID, ux_mode: "popup",
      callback: async ({ credential }) => {
        try { const res = await epApi("/auth/google", { method: "POST", body: { credential } }); epToken.set(res.token); onDone && onDone(res); }
        catch (err) { onError && onError(err.message); }
      },
    });
    slot.closest(".google-wrap")?.removeAttribute("hidden"); // hiện khung trước để đo đúng bề rộng nút
    slot.innerHTML = "";
    google.accounts.id.renderButton(slot, { type: "standard", theme: "outline", size: "large", shape: "pill", text, locale: "vi",
      width: Math.max(200, Math.min(slot.clientWidth || 300, 400)) });
  }).catch(() => slot.closest(".google-wrap")?.setAttribute("hidden", ""));
}

const vnd = (n) => Number(n).toLocaleString("vi-VN") + "đ";
// Ngày dạng 28/06/2027 (giờ Việt Nam) từ chuỗi ISO
const vnDate = (iso) => (iso ? new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }) : "");
