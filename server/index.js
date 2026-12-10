import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";

/* .env faylini o'qish (qo'shimcha kutubxonasiz) */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
try {
  for (const line of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] == null) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch (e) { /* .env bo'lmasa ham ishlaydi */ }
process.env.TZ = process.env.TZ || "Asia/Tashkent";
if (!process.env.DATA_DIR) process.env.DATA_DIR = path.join(ROOT, "data");

const store = await import("./store.js");
const domain = await import("./domain.js");
const telegram = await import("./telegram.js");
const { HttpError } = await import("./util.js");

await store.load();
{
  // Admin yuklagan rasmlar holat ichida saqlanadi (bepul serverda disk o'chib ketishi mumkin)
  const st = store.get();
  for (const [mid, data] of Object.entries(st.photoData || {})) {
    const f = path.join(store.PHOTO_DIR, mid + ".webp");
    const m = /^data:image\/[a-z]+;base64,(.+)$/.exec(data || "");
    if (m && !fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(m[1], "base64"));
  }
  const url = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");
  if (url && !st.settings.publicUrl) store.mutate((s) => { s.settings.publicUrl = url; });
}
const PORT = Number(process.env.PORT || 3000);
const DIST = path.join(ROOT, "web", "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".json": "application/json", ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg" };

/* ---------------- Real vaqt (Server-Sent Events) ---------------- */
const clients = new Set(); // {res, kind:"staff"|"table", user?, slug?}
function sse(res) {
  res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", connection: "keep-alive", "x-accel-buffering": "no" });
  res.write("retry: 3000\n\n");
  res.write(":" + " ".repeat(2048) + "\n\n"); // oraliq proksilar oqimni ushlab qolmasligi uchun
}
function push(c) {
  try {
    let data;
    if (c.kind === "staff") {
      if (!domain.userByToken(c.user.token)) { c.res.write(`event: logout\ndata: {}\n\n`); c.res.end(); clients.delete(c); return; }
      data = domain.staffView(c.user, telegram.botEnabled());
    } else data = domain.tableView(c.slug);
    c.res.write(`event: state\ndata: ${JSON.stringify(data)}\n\n`);
  } catch (e) {
    c.res.write(`event: fail\ndata: ${JSON.stringify({ error: e.message })}\n\n`);
  }
}
let pending = null;
store.onChange(() => { if (pending) return; pending = setTimeout(() => { pending = null; for (const c of clients) push(c); }, 80); });
setInterval(() => { for (const c of clients) c.res.write("event: ping\ndata: 1\n\n"); }, 15000);

/* ---------------- Yordamchilar ---------------- */
function send(res, status, obj) { const b = JSON.stringify(obj); res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }); res.end(b); }
function body(req, limit = 3e6) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on("data", (c) => { n += c.length; if (n > limit) { reject(new HttpError(413, "Fayl juda katta")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); } catch (e) { reject(new HttpError(400, "Notoʻgʻri soʻrov")); } });
    req.on("error", reject);
  });
}
const ipOf = (req) => (req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").toString().split(",")[0].trim();
function auth(req, url) {
  const h = req.headers.authorization || ""; const token = h.startsWith("Bearer ") ? h.slice(7) : url.searchParams.get("token");
  const u = domain.userByToken(token); if (!u) throw new HttpError(401, "Qaytadan kiring"); return u;
}
function serveFile(res, file, cache) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end("Topilmadi"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "content-length": st.size, "cache-control": cache });
    fs.createReadStream(file).pipe(res);
  });
}

/* ---------------- Marshrutlar ---------------- */
async function handle(req, res) {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("referrer-policy", "same-origin");

  if (p.startsWith("/api/")) {
    const M = req.method;
    let m;
    if (p === "/api/health") return send(res, 200, { ok: true, bot: telegram.botEnabled(), botOk: telegram.botState.ok, botError: telegram.botState.ok ? undefined : String(telegram.botState.error || "").replace(/bot[0-9]+:[A-Za-z0-9_-]+/g, "bot***").slice(0, 120), db: store.dbInfo.on ? (store.dbInfo.ok ? "ok" : "xato") : "yoq", uptime: Math.round(process.uptime()) });
    if (p === "/api/menu" && M === "GET") return send(res, 200, domain.publicMenu());
    if (p === "/api/demo" && M === "GET") {
      const st = store.get();
      if (!st.demo) throw new HttpError(404, "Taqdimot rejimi oʻchirilgan");
      const t = st.tables.find((x) => x.n === 5) || st.tables[0];
      return send(res, 200, { name: st.settings.name, publicUrl: st.settings.publicUrl, table: { n: t.n, slug: `${t.n}-${t.code}` }, kitchen: st.auth.kitchenPin, cashier: st.auth.cashierPin, waiters: st.staff.filter((w) => w.active).map((w) => ({ name: w.name, pin: w.pin })), admin: st.auth.adminDefault ? "shushu2026" : null });
    }
    if ((m = /^\/api\/t\/([a-z0-9-]+)$/.exec(p)) && M === "GET") return send(res, 200, domain.tableView(m[1]));
    if ((m = /^\/api\/t\/([a-z0-9-]+)\/events$/.exec(p))) {
      domain.tableView(m[1]);
      sse(res); const c = { res, kind: "table", slug: m[1] }; clients.add(c); push(c);
      req.on("close", () => clients.delete(c)); return;
    }
    if ((m = /^\/api\/t\/([a-z0-9-]+)\/(order|call|bill|review|scan|cart)$/.exec(p)) && M === "POST") {
      const b = await body(req, 50000);
      return send(res, 200, domain.customer[m[2]](m[1], b));
    }
    if (p === "/api/login" && M === "POST") return send(res, 200, domain.login(await body(req, 5000), ipOf(req)));
    if (p === "/api/logout" && M === "POST") { const u = auth(req, url); domain.logout(u.token); return send(res, 200, { ok: true }); }
    if (p === "/api/staff/state" && M === "GET") return send(res, 200, domain.staffView(auth(req, url), telegram.botEnabled()));
    if (p === "/api/staff/events") {
      const u = auth(req, url); sse(res); const c = { res, kind: "staff", user: u }; clients.add(c); push(c);
      req.on("close", () => clients.delete(c)); return;
    }
    if (p === "/api/staff/action" && M === "POST") {
      const u = auth(req, url); const b = await body(req, 100000);
      return send(res, 200, domain.action(String(b.type || ""), { ...(b.payload || {}), _token: u.token }, u));
    }
    if (p === "/api/admin/report" && M === "GET") {
      const u = auth(req, url); if (u.role !== "admin") throw new HttpError(403, "Ruxsat yoʻq");
      return send(res, 200, domain.report(url.searchParams.get("from"), url.searchParams.get("to")));
    }
    if (p === "/api/admin/photo" && M === "POST") {
      const u = auth(req, url); if (u.role !== "admin") throw new HttpError(403, "Ruxsat yoʻq");
      const b = await body(req, 3e6);
      const mm = /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(String(b.data || ""));
      const s = (await import("./store.js")).get();
      const item = s.menu.find((x) => x.id === b.mid);
      if (!item) throw new HttpError(404, "Taom topilmadi");
      if (b.remove) { fs.rmSync(path.join(store.PHOTO_DIR, item.id + ".webp"), { force: true }); await store.deletePhoto(item.id); store.mutate((st) => { st.menu.find((x) => x.id === item.id).photo = 0; }, { critical: true }); return send(res, 200, { ok: true }); }
      if (!mm) throw new HttpError(400, "Rasm formati notoʻgʻri");
      fs.writeFileSync(path.join(store.PHOTO_DIR, item.id + ".webp"), Buffer.from(mm[2], "base64"));
      await store.savePhoto(item.id, b.data);
      store.mutate((st) => { const x = st.menu.find((y) => y.id === item.id); x.photo = (x.photo || 0) + 1; }, { critical: true });
      return send(res, 200, { ok: true });
    }
    throw new HttpError(404, "Topilmadi");
  }

  if (p.startsWith("/photos/")) {
    const f = path.basename(p); if (!/^[a-zA-Z0-9_-]+\.webp$/.test(f)) { res.writeHead(404); return res.end(); }
    return serveFile(res, path.join(store.PHOTO_DIR, f), "public, max-age=31536000, immutable");
  }
  // Statik fayllar (yig'ilgan frontend)
  const rel = path.normalize(decodeURIComponent(p)).replace(/^([/\\])+/, "");
  const file = path.join(DIST, rel);
  if (rel && file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    return serveFile(res, file, p.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
  }
  return serveFile(res, path.join(DIST, "index.html"), "no-cache");
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    const status = e.status || 500;
    if (status >= 500) console.error(e);
    if (!res.headersSent) send(res, status, { error: status >= 500 ? "Server xatosi" : e.message });
    else try { res.end(); } catch (_) {}
  });
});
import("node:os").then((os) => { globalThis.__lan = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address); });
server.listen(PORT, () => {
  console.log(`\n🍚 ${store.get().settings.name} tizimi ishga tushdi: http://localhost:${PORT}`);
  console.log(`   Mijoz menyusi:  http://localhost:${PORT}/t/1-${store.get().tables[0].code}`);
  console.log(`   Oshxona:        http://localhost:${PORT}/oshxona`);
  console.log(`   Ofitsiant:      http://localhost:${PORT}/ofitsiant`);
  console.log(`   Kassa:          http://localhost:${PORT}/kassa`);
  console.log(`   Admin:          http://localhost:${PORT}/admin`);
  console.log(`   Taqdimot:       http://localhost:${PORT}/demo`);
  setTimeout(() => { for (const ip of globalThis.__lan || []) console.log(`   Wi-Fi orqali:   http://${ip}:${PORT}/demo  (shu Wi-Fi dagi telefonlar uchun)`); console.log(""); }, 300);
});
telegram.startBot();
setInterval(() => { try { store.archiveOld(); } catch (e) { console.error(e); } }, 6 * 3600e3);

/* Server uxlab qolmasligi uchun o'zini-o'zi uyg'otib turadi (Render bepul tarifi 15 daqiqa
   so'rov bo'lmasa to'xtatadi). Tashqi xizmat (cron-job) kerak emas. */
const SELF = (process.env.KEEPALIVE_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");
if (SELF && process.env.KEEPALIVE !== "0") {
  const ping = () => fetch(SELF + "/api/health", { signal: AbortSignal.timeout(20000), headers: { "user-agent": "shushu-keepalive" } }).catch((e) => console.error("Keepalive:", e.message));
  setInterval(ping, 9 * 60000);
  setTimeout(ping, 60000);
  console.log("⏰ Uyg‘otgich yoqildi:", SELF);
}

let stopping = false;
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, async () => {
  if (stopping) return; stopping = true;
  console.log("Server to‘xtatilmoqda — ma’lumotlar saqlanmoqda…");
  await Promise.race([store.flush(), new Promise((r) => setTimeout(r, 15000))]);
  process.exit(0);
});
