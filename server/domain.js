import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import { get, mutate, dbInfo } from "./store.js";
import { now, uid, sum, avg, sod, code, digits, HttpError, hashPassword, checkPassword, normPhone, samePhone } from "./util.js";
import { cleanSel, unitPrice, selLabels, defSel } from "./seed.js";

export const bus = new EventEmitter();
const emit = (ev, data) => queueMicrotask(() => bus.emit(ev, data));
export const OSH_IDS = ["osh", "set"];
export const PAYS = { naqd: "Naqd", karta: "Karta (Uzcard/Humo)", click: "Click", payme: "Payme" };
export const CALL_TYPES = { waiter: "Ofitsiantni chaqirdi", non: "Qoʻshimcha non soʻradi", idish: "Salfetka yoki idish soʻradi", toza: "Stolni tozalashni soʻradi", bill: "Hisob soʻradi" };
const live = (o) => o.items.filter((i) => !i.out);
const int = (v, lo, hi) => { const n = Math.round(Number(v)); if (!Number.isFinite(n) || n < lo || n > hi) return null; return n; };

export const waiterName = (s, id) => (s.staff.find((w) => w.id === id) || {}).name || "";
export function tableBy(s, n) { const t = s.tables.find((x) => x.n === Number(n)); if (!t) throw new HttpError(404, "Stol topilmadi"); return t; }
export function tableBySlug(s, slug) {
  const m = /^(\d+)-([a-z0-9]+)$/.exec(String(slug || ""));
  const t = m && s.tables.find((x) => x.n === +m[1]);
  if (!t || t.code !== m[2]) throw new HttpError(404, "Bu QR kod yaroqsiz. Iltimos, ofitsiantga murojaat qiling.");
  return t;
}
export function billOf(s, sid) {
  const ords = s.orders.filter((o) => o.sid === sid);
  const sub = sum(ords.flatMap((o) => live(o).map((i) => i.qty * i.unit)));
  const zal = sum(ords.filter((o) => o.mode !== "olib").flatMap((o) => live(o).map((i) => i.qty * i.unit)));
  const svc = Math.round((zal * (s.settings.svc || 0)) / 100 / 100) * 100;
  return { sub, svc, total: sub + svc, ords };
}
function ensureDay(s) { const d = sod(now()); if (!s.funnel || s.funnel.day !== d) s.funnel = { day: d, scan: 0, cart: 0, sent: 0, paid: 0 }; }
function openSession(s, t) {
  if (t.sid && s.sessions[t.sid] && !s.sessions[t.sid].closedAt) return s.sessions[t.sid];
  const id = uid();
  s.sessions[id] = { id, table: t.n, openedAt: now(), code: digits(4), billAt: null, payHint: null, closedAt: null };
  t.sid = id; t.state = "busy"; t.cleanSince = null;
  return s.sessions[id];
}
function consumeOsh(s, items) {
  const q = sum(items.filter((i) => OSH_IDS.includes(i.mid) && !i.out).map((i) => i.qty));
  if (!q) return;
  s.osh.left = Math.max(0, s.osh.left - q);
  if (s.osh.left === 0) { s.osh.zeroAt = now(); s.menu.forEach((m) => { if (OSH_IDS.includes(m.id) && m.on) { m.on = false; s.outLog.push({ mid: m.id, at: now() }); } }); emit("osh:empty", {}); }
}
function setOsh(s, v) {
  s.osh.left = Math.max(0, Math.min(s.osh.total, v));
  s.osh.zeroAt = s.osh.left === 0 ? now() : null;
  s.menu.forEach((m) => { if (OSH_IDS.includes(m.id)) m.on = s.osh.left > 0; });
}
function markReady(s, o) {
  o.status = "ready"; o.readyAt = now();
  live(o).forEach((i) => { i.done = true; s.stats.push({ mid: i.mid, m: Math.max(0.5, (o.readyAt - o.created) / 60000), at: o.readyAt }); });
  if (s.stats.length > 5000) s.stats = s.stats.slice(-4000);
  emit("order:ready", { id: o.id });
}

/* ------------------------- Buyurtma ------------------------- */
function placeOrder(s, { t, lines, mode, note, by, byName, clientKey }) {
  if (clientKey) {
    const k = s.recentKeys[clientKey];
    if (k) { const o = s.orders.find((x) => x.id === k.id); if (o) return o; }
  }
  if (!Array.isArray(lines) || !lines.length) throw new HttpError(400, "Savat boʻsh");
  if (lines.length > 40) throw new HttpError(400, "Juda koʻp pozitsiya");
  const items = lines.map((l) => {
    const m = s.menu.find((x) => x.id === l.mid);
    if (!m) throw new HttpError(400, "Taom topilmadi — sahifani yangilang");
    if (!m.on) throw new HttpError(409, `«${m.name}» hozir tugagan`);
    const qty = int(l.qty, 1, 50); if (!qty) throw new HttpError(400, "Miqdor notoʻgʻri");
    const sel = cleanSel(m, l.sel);
    return { id: uid(), mid: m.id, name: m.name, sel, opts: selLabels(m, sel), note: String(l.note || "").slice(0, 120), qty, unit: unitPrice(m, sel), station: m.station, t: m.t, done: false, out: false };
  });
  const oshNeed = sum(items.filter((i) => OSH_IDS.includes(i.mid)).map((i) => i.qty));
  if (oshNeed > s.osh.left) throw new HttpError(409, `Qozonda ${s.osh.left} porsiya osh qoldi — miqdorni kamaytiring`);
  if (by === "mijoz") {
    const recent = s.orders.filter((o) => o.table === t.n && o.by === "mijoz" && now() - o.created < 10 * 60000).length;
    if (recent >= 8) throw new HttpError(429, "Juda koʻp buyurtma. Iltimos, ofitsiantni chaqiring.");
  }
  if (t.state === "cleaning") { t.state = "busy"; t.cleanSince = null; }
  const ses = openSession(s, t);
  const o = { id: uid(), no: ++s.seq, table: t.n, sid: ses.id, mode: mode === "olib" ? "olib" : "zal", created: now(), by, byName: byName || "", note: String(note || "").slice(0, 160), status: "new", acceptedAt: null, readyAt: null, servedAt: null, servedBy: null, items };
  s.orders.push(o);
  s.funnel.sent++;
  consumeOsh(s, items);
  if (clientKey) {
    s.recentKeys[clientKey] = { id: o.id, at: now() };
    for (const k in s.recentKeys) if (now() - s.recentKeys[k].at > 3600e3) delete s.recentKeys[k];
  }
  emit("order:new", { id: o.id });
  return o;
}

/* ------------------------- Mijoz (ochiq) ------------------------- */
export const customer = {
  scan(slug) { return mutate((s) => { ensureDay(s); tableBySlug(s, slug); s.funnel.scan++; return { ok: true }; }); },
  cart(slug) { return mutate((s) => { ensureDay(s); tableBySlug(s, slug); s.funnel.cart++; return { ok: true }; }); },
  order(slug, body) {
    return mutate((s) => { ensureDay(s); const t = tableBySlug(s, slug); const o = placeOrder(s, { t, lines: body.lines, mode: body.mode, note: body.note, by: "mijoz", clientKey: String(body.clientKey || "").slice(0, 64) || null }); return { id: o.id, no: o.no }; });
  },
  call(slug, body) {
    return mutate((s) => {
      const t = tableBySlug(s, slug);
      const type = ["waiter", "non", "idish", "toza"].includes(body.type) ? body.type : "waiter";
      const open = s.calls.find((c) => c.table === t.n && !c.done && c.type === type);
      if (open) return { id: open.id, dup: true };
      const c = { id: uid(), table: t.n, sid: t.sid, type, at: now(), done: null, by: null, escalated: false };
      s.calls.push(c); emit("call:new", { id: c.id });
      return { id: c.id };
    });
  },
  bill(slug, body) {
    return mutate((s) => {
      const t = tableBySlug(s, slug);
      if (!t.sid) throw new HttpError(409, "Hali buyurtma yoʻq");
      const ses = s.sessions[t.sid];
      const b = billOf(s, t.sid); if (!b.total) throw new HttpError(409, "Hisob boʻsh");
      const pay = PAYS[body.pay] ? body.pay : null;
      ses.billAt = ses.billAt || now(); ses.payHint = pay;
      let c = s.calls.find((x) => x.table === t.n && !x.done && x.type === "bill");
      if (!c) { c = { id: uid(), table: t.n, sid: t.sid, type: "bill", pay, at: now(), done: null, by: null, escalated: true }; s.calls.push(c); emit("bill:request", { n: t.n }); }
      else c.pay = pay;
      return { ok: true, code: ses.code, total: b.total };
    });
  },
  review(slug, body) {
    return mutate((s) => {
      const t = tableBySlug(s, slug);
      const ses = t.lastSid && s.sessions[t.lastSid];
      if (!ses || !ses.closedAt || now() - ses.closedAt > 3 * 3600e3) throw new HttpError(409, "Baholash muddati tugagan");
      if (ses.reviewed) return { ok: true };
      const stars = int(body.stars, 1, 5); if (!stars) throw new HttpError(400, "Bahoni tanlang");
      const r = { id: uid(), table: t.n, sid: ses.id, stars, text: String(body.text || "").slice(0, 500), at: now(), waiterId: ses.waiterId || t.waiterId };
      s.reviews.push(r); ses.reviewed = true;
      if (s.reviews.length > 2000) s.reviews = s.reviews.slice(-1500);
      emit("review", { id: r.id });
      return { ok: true };
    });
  },
};

/* ------------------------- Xodimlar ------------------------- */
export function logShift(s, staffId, on) { s.shiftLog.push({ staffId, on, at: now() }); if (s.shiftLog.length > 4000) s.shiftLog = s.shiftLog.slice(-3000); }
const ROLE_OK = { admin: ["admin", "cashier", "waiter", "kitchen"], cashier: ["cashier", "waiter"], waiter: ["waiter"], kitchen: ["kitchen"] };
const pinTaken = (s, pin, exceptId) => s.auth.kitchenPin === pin || s.auth.cashierPin === pin || s.staff.some((w) => w.pin === pin && w.id !== exceptId);
const ord = (s, id) => { const o = s.orders.find((x) => x.id === id); if (!o) throw new HttpError(404, "Buyurtma topilmadi"); return o; };

const A = {
  /* Oshxona */
  "order.accept": ["kitchen", (s, p) => { const o = ord(s, p.id); if (o.status === "new") { o.status = "cooking"; o.acceptedAt = now(); emit("order:accepted", { id: o.id }); } }],
  "item.toggle": ["kitchen", (s, p) => { const o = ord(s, p.id); const i = o.items.find((x) => x.id === p.itemId); if (i && !i.out && o.status === "cooking") i.done = !i.done; }],
  "order.ready": ["kitchen", (s, p) => { const o = ord(s, p.id); if (o.status === "cooking" || o.status === "new") { if (!o.acceptedAt) o.acceptedAt = now(); markReady(s, o); } }],
  "order.unready": ["kitchen", (s, p) => { const o = ord(s, p.id); if (o.status === "ready") { o.status = "cooking"; o.readyAt = null; } }],
  "order.handed": ["kitchen", (s, p, u) => { const o = ord(s, p.id); if (o.status === "ready") { o.status = "served"; o.servedAt = now(); o.servedBy = u.name; emit("order:served", { id: o.id }); } }],
  "item.out": ["kitchen", (s, p) => {
    const o = ord(s, p.id); const i = o.items.find((x) => x.id === p.itemId);
    if (!i || i.out) return; i.out = true; i.outAt = now(); i.ack = false;
    const m = s.menu.find((x) => x.id === i.mid); if (m) m.on = false;
    if (OSH_IDS.includes(i.mid)) s.osh.left = Math.min(s.osh.total, s.osh.left + i.qty);
    s.outLog.push({ mid: i.mid, at: now(), table: o.table });
    if (o.status === "cooking" && live(o).length && live(o).every((x) => x.done)) markReady(s, o);
    emit("item:out", { orderId: o.id, itemId: i.id });
  }],
  "menu.stop": ["kitchen", (s, p) => { const m = s.menu.find((x) => x.id === p.mid); if (!m) return; m.on = !!p.on; if (!m.on) s.outLog.push({ mid: m.id, at: now() }); if (OSH_IDS.includes(m.id) && m.on && s.osh.left === 0) setOsh(s, Math.min(20, s.osh.total)); }],
  "osh.adjust": ["kitchen", (s, p) => setOsh(s, s.osh.left + (int(p.delta, -500, 500) || 0))],
  "osh.batch": ["kitchen", (s, p) => { const size = int(p.size, 10, 1000) || 150; s.osh = { left: size, total: size, at: now(), zeroAt: null }; s.menu.forEach((m) => { if (OSH_IDS.includes(m.id)) m.on = true; }); }],

  /* Ofitsiant */
  "call.done": ["waiter", (s, p, u) => {
    const c = s.calls.find((x) => x.id === p.id); if (!c || c.done) return { already: true }; if (c.type === "bill") throw new HttpError(409, "Hisobni kassa yopadi");
    c.done = now(); c.by = u.name; c.byId = u.staffId || null;
    if (u.staffId) { s.callLog.push({ staffId: u.staffId, table: c.table, type: c.type, at: c.done, ms: c.done - c.at }); if (s.callLog.length > 6000) s.callLog = s.callLog.slice(-5000); }
    emit("call:done", { id: c.id });
  }],
  "order.served": ["waiter", (s, p, u) => { const o = ord(s, p.id); if (o.status !== "ready") return { already: true }; o.status = "served"; o.servedAt = now(); o.servedBy = u.name; emit("order:served", { id: o.id }); }],
  "item.ack": ["waiter", (s, p) => { const o = ord(s, p.id); const i = o.items.find((x) => x.id === p.itemId); if (i) i.ack = true; }],
  "table.cleaned": ["waiter", (s, p, u) => { const t = tableBy(s, p.n); if (t.state !== "cleaning") return { already: true }; t.state = t.sid ? "busy" : "free"; t.cleanSince = null; t.cleanedBy = u.name; emit("table:cleaned", { n: t.n, by: u.name }); }],
  "order.add": ["waiter", (s, p, u) => { ensureDay(s); const t = tableBy(s, p.n); const o = placeOrder(s, { t, lines: p.lines, mode: p.mode, note: p.note, by: "ofitsiant", byName: u.name, clientKey: p.clientKey }); return { id: o.id, no: o.no }; }],
  "item.cancel": ["waiter", (s, p, u) => {
    const o = ord(s, p.id); const i = o.items.find((x) => x.id === p.itemId);
    if (!i || i.out) return;
    if (o.status !== "new") throw new HttpError(409, "Oshxona tayyorlashni boshlagan — bekor qilib boʻlmaydi");
    i.out = true; i.cancel = true; i.ack = true; s.cancelLog.push({ mid: i.mid, at: now(), table: o.table, by: u.name });
    if (OSH_IDS.includes(i.mid)) setOsh(s, s.osh.left + i.qty);
  }],
  "table.take": ["waiter", (s, p, u) => { const t = tableBy(s, p.n); if (u.staffId) t.waiterId = u.staffId; }],
  "tg.link": ["waiter", (s, p, u) => {
    const w = s.staff.find((x) => x.id === u.staffId); if (!w) throw new HttpError(400, "Faqat ofitsiant uchun");
    return { url: s.settings.botUsername ? `https://t.me/${s.settings.botUsername}?start=ulanish` : null, linked: !!(w.tgChatId && w.consentAt), phone: !!w.phone };
  }],
  "shift.set": ["waiter", (s, p, u) => {
    const w = s.staff.find((x) => x.id === u.staffId); if (!w) throw new HttpError(400, "Faqat ofitsiant uchun");
    if (w.onShift !== !!p.on) logShift(s, w.id, !!p.on);
    w.onShift = !!p.on; w.shiftAt = now(); emit("staff:shift", { id: w.id, from: "web" });
    return { onShift: w.onShift };
  }],

  /* Kassa */
  "bill.close": ["cashier", (s, p, u) => {
    ensureDay(s);
    const t = tableBy(s, p.n);
    if (!t.sid) throw new HttpError(409, "Bu stolda ochiq hisob yoʻq");
    if (!PAYS[p.pay]) throw new HttpError(400, "Toʻlov usulini tanlang");
    const ses = s.sessions[t.sid]; const b = billOf(s, t.sid);
    const pct = int(p.discount || 0, 0, 50) ?? 0;
    const disc = Math.round((b.total * pct) / 100 / 100) * 100;
    const total = b.total - disc;
    const received = p.pay === "naqd" ? int(p.received || 0, 0, 1e9) || 0 : 0;
    if (p.pay === "naqd" && received && received < total) throw new HttpError(400, "Berilgan summa yetarli emas");
    const agg = {};
    b.ords.forEach((o) => live(o).forEach((i) => { const k = i.mid + "|" + i.opts.join(","); agg[k] = agg[k] || { mid: i.mid, name: i.name, opts: i.opts, cat: (s.menu.find((m) => m.id === i.mid) || {}).cat, qty: 0, unit: i.unit, amt: 0 }; agg[k].qty += i.qty; agg[k].amt += i.qty * i.unit; }));
    const sale = { id: uid(), no: (s.saleSeq = (s.saleSeq || s.sales.length) + 1), table: t.n, zone: t.zone, waiterId: t.waiterId, opened: ses.openedAt, closed: now(), sub: b.sub, svc: b.svc, discount: disc, discountPct: pct, total, pay: p.pay, received, change: received ? received - total : 0, items: Object.values(agg), orders: b.ords.length, cashier: u.name, sid: ses.id };
    s.sales.push(sale); s.funnel.paid++;
    b.ords.forEach((o) => { o.closed = true; if (o.status !== "served") { o.status = "served"; o.servedAt = o.servedAt || now(); } });
    s.calls.forEach((c) => { if (c.table === t.n && !c.done) { c.done = now(); c.by = u.name; emit("call:done", { id: c.id }); } });
    ses.closedAt = now(); ses.saleId = sale.id; ses.total = total; ses.pay = p.pay; ses.waiterId = t.waiterId;
    t.sid = null; t.lastSid = ses.id; t.state = "cleaning"; t.cleanSince = now();
    const cut = now() - 6 * 3600e3;
    s.orders = s.orders.filter((o) => !o.closed || (o.servedAt || o.created) > cut);
    for (const k in s.sessions) if (s.sessions[k].closedAt && s.sessions[k].closedAt < now() - 864e5) delete s.sessions[k];
    s.calls = s.calls.filter((c) => !c.done || c.done > cut);
    emit("bill:closed", { n: t.n, saleId: sale.id });
    return { sale };
  }],
  "table.assign": ["cashier", (s, p) => { const t = tableBy(s, p.n); const w = s.staff.find((x) => x.id === p.waiterId && x.active); if (!w) throw new HttpError(400, "Ofitsiant topilmadi"); t.waiterId = w.id; }],
  "shift.close": ["cashier", (s, p, u) => {
    const from = s.shiftStart || sod(now()); const sales = s.sales.filter((x) => x.closed >= from);
    const byPay = {}; sales.forEach((x) => (byPay[x.pay] = (byPay[x.pay] || 0) + x.total));
    const rep = { id: uid(), from, to: now(), by: u.name, total: sum(sales.map((x) => x.total)), checks: sales.length, byPay, discount: sum(sales.map((x) => x.discount || 0)), open: s.tables.filter((t) => t.sid).length };
    s.shifts.push(rep); if (s.shifts.length > 400) s.shifts = s.shifts.slice(-300);
    s.shiftStart = now();
    emit("shift:closed", { id: rep.id });
    return { report: rep };
  }],

  /* Admin */
  "menu.update": ["admin", (s, p) => {
    const m = s.menu.find((x) => x.id === p.mid); if (!m) throw new HttpError(404, "Taom topilmadi"); const q = p.patch || {};
    if (q.name != null) { const v = String(q.name).trim().slice(0, 60); if (!v) throw new HttpError(400, "Nom boʻsh"); m.name = v; }
    if (q.desc != null) m.desc = String(q.desc).slice(0, 200);
    if (q.nameRu != null) m.nameRu = String(q.nameRu).trim().slice(0, 60);
    if (q.descRu != null) m.descRu = String(q.descRu).slice(0, 200);
    if (q.price != null) { const v = int(q.price, 0, 10000000); if (v == null) throw new HttpError(400, "Narx notoʻgʻri"); m.price = v; }
    if (q.t != null) { const v = int(q.t, 1, 180); if (v) m.t = v; }
    if (q.w != null) m.w = String(q.w).slice(0, 20);
    if (q.tag != null) m.tag = String(q.tag).slice(0, 20);
    if (q.cat != null && s.cats.some((c) => c[0] === q.cat)) m.cat = q.cat;
    if (q.station != null && ["oshxona", "mangal", "bar"].includes(q.station)) m.station = q.station;
    if (q.on != null) { m.on = !!q.on; if (OSH_IDS.includes(m.id) && m.on && s.osh.left === 0) setOsh(s, Math.min(20, s.osh.total)); }
  }],
  "menu.add": ["admin", (s, p) => {
    const q = p.item || {}; const name = String(q.name || "").trim().slice(0, 60); const price = int(q.price, 0, 10000000);
    if (!name || price == null) throw new HttpError(400, "Nom va narxni kiriting");
    const cat = s.cats.some((c) => c[0] === q.cat) ? q.cat : s.cats[0][0];
    const id = "m" + code(5);
    s.menu.push({ id, cat, name, desc: String(q.desc || "").slice(0, 200), nameRu: String(q.nameRu || "").trim().slice(0, 60), descRu: String(q.descRu || "").slice(0, 200), price, t: int(q.t, 1, 180) || 10, station: ["oshxona", "mangal", "bar"].includes(q.station) ? q.station : "oshxona", w: String(q.w || "1 porsiya").slice(0, 20), tag: "", opts: [], pop: 2, photo: 0, on: true });
    return { id };
  }],
  "menu.delete": ["admin", (s, p) => { if (OSH_IDS.includes(p.mid)) throw new HttpError(400, "Asosiy taomni oʻchirib boʻlmaydi, stop-listga qoʻying"); s.menu = s.menu.filter((m) => m.id !== p.mid); }],
  "menu.move": ["admin", (s, p) => { const i = s.menu.findIndex((m) => m.id === p.mid); const j = i + (p.dir > 0 ? 1 : -1); if (i < 0 || j < 0 || j >= s.menu.length) return; [s.menu[i], s.menu[j]] = [s.menu[j], s.menu[i]]; }],
  "settings.update": ["admin", (s, p) => {
    const q = p.patch || {};
    if (q.name != null) { const v = String(q.name).trim().slice(0, 40); if (v) s.settings.name = v; }
    if (q.svc != null) { const v = int(q.svc, 0, 30); if (v != null) s.settings.svc = v; }
    if (q.escalateSec != null) { const v = int(q.escalateSec, 30, 900); if (v) s.settings.escalateSec = v; }
    if (q.publicUrl != null) { const v = String(q.publicUrl).trim().replace(/\/+$/, ""); if (v && !/^https?:\/\/[^\s/]+(\/[^\s]*)?$/i.test(v)) throw new HttpError(400, "Manzil https:// bilan boshlanishi kerak"); s.settings.publicUrl = v; }
  }],
  "staff.add": ["admin", (s, p) => {
    const name = String(p.name || "").trim().slice(0, 30); const pin = String(p.pin || ""); const phone = normPhone(p.phone);
    if (!name) throw new HttpError(400, "Ismni kiriting"); if (!/^\d{4}$/.test(pin)) throw new HttpError(400, "PIN 4 ta raqam"); if (pinTaken(s, pin)) throw new HttpError(409, "Bu PIN band");
    if (!phone || phone.length !== 12) throw new HttpError(400, "Telefon raqamni toʻliq kiriting: +998 XX XXX XX XX");
    if (s.staff.some((w) => samePhone(w.phone, phone))) throw new HttpError(409, "Bu raqam boshqa xodimga biriktirilgan");
    const id = "w" + code(5); const w = { id, name, pin, phone, tgChatId: null, tgUserId: null, consentAt: null, onShift: false, active: true }; s.staff.push(w); return { id: w.id };
  }],
  "staff.update": ["admin", (s, p) => {
    const w = s.staff.find((x) => x.id === p.id); if (!w) throw new HttpError(404, "Xodim topilmadi"); const q = p.patch || {};
    if (q.name != null) { const v = String(q.name).trim().slice(0, 30); if (v) w.name = v; }
    if (q.pin != null) { const pin = String(q.pin); if (!/^\d{4}$/.test(pin)) throw new HttpError(400, "PIN 4 ta raqam"); if (pinTaken(s, pin, w.id)) throw new HttpError(409, "Bu PIN band"); w.pin = pin; for (const k in s.tokens) if (s.tokens[k].staffId === w.id) delete s.tokens[k]; }
    if (q.phone != null) {
      const phone = normPhone(q.phone);
      if (!phone || phone.length !== 12) throw new HttpError(400, "Telefon raqamni toʻliq kiriting: +998 XX XXX XX XX");
      if (s.staff.some((x) => x.id !== w.id && samePhone(x.phone, phone))) throw new HttpError(409, "Bu raqam boshqa xodimga biriktirilgan");
      if (!samePhone(w.phone, phone)) { w.phone = phone; w.tgChatId = null; w.tgUserId = null; w.consentAt = null; w.onShift = false; }
    }
    if (q.active != null) { w.active = !!q.active; if (!w.active) { w.onShift = false; for (const k in s.tokens) if (s.tokens[k].staffId === w.id) delete s.tokens[k]; } }
    if (q.unlinkTg) { const chat = w.tgChatId; w.tgChatId = null; w.tgUserId = null; w.consentAt = null; w.onShift = false; if (chat) emit("staff:unlinked", { chat }); }
  }],
  "staff.delete": ["admin", (s, p) => {
    const others = s.staff.filter((x) => x.id !== p.id && x.active); if (!others.length) throw new HttpError(400, "Kamida bitta ofitsiant qolishi kerak");
    s.tables.forEach((t) => { if (t.waiterId === p.id) t.waiterId = others[0].id; });
    s.staff = s.staff.filter((x) => x.id !== p.id); for (const k in s.tokens) if (s.tokens[k].staffId === p.id) delete s.tokens[k];
  }],
  "auth.password": ["admin", (s, p) => {
    if (!checkPassword(p.old, s.auth.admin)) throw new HttpError(400, "Joriy parol notoʻgʻri");
    const v = String(p.next || ""); if (v.length < 8) throw new HttpError(400, "Yangi parol kamida 8 belgi boʻlsin");
    s.auth.admin = hashPassword(v); s.auth.adminDefault = false;
    for (const k in s.tokens) if (s.tokens[k].role === "admin" && k !== p._token) delete s.tokens[k];
  }],
  "auth.pins": ["admin", (s, p) => {
    for (const [k, v] of [["kitchenPin", p.kitchenPin], ["cashierPin", p.cashierPin]]) {
      if (v == null) continue; const pin = String(v);
      if (!/^\d{4}$/.test(pin)) throw new HttpError(400, "PIN 4 ta raqam boʻlishi kerak");
      if (s.staff.some((w) => w.pin === pin) || (k === "kitchenPin" ? s.auth.cashierPin : s.auth.kitchenPin) === pin) throw new HttpError(409, "Bu PIN band");
      if (s.auth[k] !== pin) { s.auth[k] = pin; const role = k === "kitchenPin" ? "kitchen" : "cashier"; for (const t in s.tokens) if (s.tokens[t].role === role) delete s.tokens[t]; }
    }
  }],
  "table.regen": ["admin", (s, p) => { const ts = p.n === "all" ? s.tables : [tableBy(s, p.n)]; ts.forEach((t) => (t.code = code(6))); }],
  "table.zone": ["admin", (s, p) => { const t = tableBy(s, p.n); const z = String(p.zone || "").trim().slice(0, 30); if (z) t.zone = z; }],
  "tg.owner": ["admin", (s, p) => {
    if (p.phones != null) {
      const list = [...new Set((Array.isArray(p.phones) ? p.phones : String(p.phones).split(/[,;\n]/)).map(normPhone).filter(Boolean))];
      if (list.some((x) => x.length !== 12)) throw new HttpError(400, "Raqamni toʻliq kiriting: +998 XX XXX XX XX");
      if (list.length > 5) throw new HttpError(400, "Koʻpi bilan 5 ta raqam");
      s.settings.ownerPhones = list;
    }
    if (p.reset) s.settings.ownerChats = [];
    return { url: s.settings.botUsername ? `https://t.me/${s.settings.botUsername}?start=ulanish` : null };
  }],
  "data.wipe": ["admin", (s) => {
    Object.assign(s, { sessions: {}, orders: [], calls: [], sales: [], days: [], reviews: [], shifts: [], stats: [], outLog: [], cancelLog: [], recentKeys: {}, seq: 0, saleSeq: 0, shiftStart: now(), demo: false });
    s.funnel = { day: sod(now()), scan: 0, cart: 0, sent: 0, paid: 0 };
    s.tables.forEach((t) => Object.assign(t, { state: "free", sid: null, cleanSince: null, lastSid: null }));
    s.menu.forEach((m) => (m.on = true));
    s.osh = { left: s.osh.total || 150, total: s.osh.total || 150, at: now(), zeroAt: null };
  }],
};

/* Bu amallar darhol bazaga yoziladi (pul, sozlama, xodimlar) */
const CRITICAL = new Set(["bill.close", "shift.close", "table.assign", "table.take", "shift.set", "osh.batch"]);
export function action(type, payload, user) {
  const a = A[type];
  if (!a) throw new HttpError(400, "Nomaʼlum amal");
  if (!ROLE_OK[user.role]?.includes(a[0])) throw new HttpError(403, "Bu amal uchun ruxsat yoʻq");
  return mutate((s) => a[1](s, payload || {}, user), { critical: a[0] === "admin" || CRITICAL.has(type) }) || { ok: true };
}

/* ------------------------- Kirish ------------------------- */
const fails = new Map();
export function login({ role, secret }, ip) {
  const key = ip + "|" + role;
  const f = fails.get(key) || { n: 0, until: 0 };
  if (f.until > now()) throw new HttpError(429, `Koʻp xato urinish. ${Math.ceil((f.until - now()) / 1000)} soniyadan keyin urinib koʻring`);
  const s = get(); const sec = String(secret || "");
  let user = null;
  if (role === "admin" && checkPassword(sec, s.auth.admin)) user = { role, name: "Administrator" };
  if (role === "kitchen" && sec === s.auth.kitchenPin) user = { role, name: "Oshxona" };
  if (role === "cashier" && sec === s.auth.cashierPin) user = { role, name: "Kassir" };
  if (role === "waiter") { const w = s.staff.find((x) => x.active && x.pin === sec); if (w) user = { role, name: w.name, staffId: w.id }; }
  if (!user) {
    f.n++; if (f.n >= 5) { f.until = now() + 60000; f.n = 0; } fails.set(key, f);
    throw new HttpError(401, role === "admin" ? "Parol notoʻgʻri" : "PIN notoʻgʻri");
  }
  fails.delete(key);
  const token = crypto.randomBytes(24).toString("hex");
  mutate((st) => {
    st.tokens[token] = { ...user, exp: now() + 18 * 3600e3 };
    for (const k in st.tokens) if (st.tokens[k].exp < now()) delete st.tokens[k];
  }, { critical: true });
  return { token, ...user, mustChange: role === "admin" && !!s.auth.adminDefault };
}
export function userByToken(token) {
  const t = token && get().tokens[token];
  if (!t || t.exp < now()) return null;
  return { ...t, token };
}
export function logout(token) { mutate((s) => { delete s.tokens[token]; }, { critical: true }); }

/* ------------------------- Koʻrinishlar ------------------------- */
const pubMenu = (s) => s.menu.map((m) => ({ id: m.id, cat: m.cat, name: m.name, desc: m.desc, nameRu: m.nameRu || undefined, descRu: m.descRu || undefined, price: m.price, t: m.t, w: m.w, tag: m.tag, opts: m.opts, photo: m.photo, on: m.on }));
export function publicMenu() { const s = get(); return { settings: { name: s.settings.name, svc: s.settings.svc }, cats: s.cats, menu: pubMenu(s), osh: { left: s.osh.left, total: s.osh.total } }; }

export function tableView(slug) {
  const s = get(); const t = tableBySlug(s, slug);
  let session = null, last = null;
  if (t.sid) {
    const ses = s.sessions[t.sid]; const b = billOf(s, t.sid);
    session = {
      id: ses.id, code: ses.code, openedAt: ses.openedAt, billAt: ses.billAt, payHint: ses.payHint,
      orders: b.ords.map((o) => ({ id: o.id, no: o.no, mode: o.mode, created: o.created, status: o.status, by: o.by, note: o.note, readyAt: o.readyAt, items: o.items.map((i) => ({ id: i.id, mid: i.mid, name: i.name, opts: i.opts, qty: i.qty, unit: i.unit, out: i.out, cancel: !!i.cancel, done: i.done, t: i.t })) })),
      calls: s.calls.filter((c) => c.table === t.n && !c.done).map((c) => ({ id: c.id, type: c.type, at: c.at })),
      bill: { sub: b.sub, svc: b.svc, total: b.total },
    };
  }
  if (t.lastSid && s.sessions[t.lastSid]) {
    const ses = s.sessions[t.lastSid];
    if (ses.closedAt && now() - ses.closedAt < 2 * 3600e3) last = { sid: ses.id, total: ses.total, pay: ses.pay, at: ses.closedAt, reviewed: !!ses.reviewed };
  }
  return { settings: { name: s.settings.name, svc: s.settings.svc }, table: { n: t.n, zone: t.zone, waiter: waiterName(s, t.waiterId), state: t.state }, cats: s.cats, menu: pubMenu(s), osh: { left: s.osh.left, total: s.osh.total }, session, last };
}

export function staffView(user, botOn) {
  const s = get(); const isAdmin = user.role === "admin"; const money = isAdmin || user.role === "cashier";
  const d0 = sod(now());
  const out = {
    me: { role: user.role, name: user.name, staffId: user.staffId || null },
    settings: { name: s.settings.name, svc: s.settings.svc, publicUrl: s.settings.publicUrl, botUsername: s.settings.botUsername, escalateSec: s.settings.escalateSec, botOn, ownerLinked: (s.settings.ownerChats || []).length, ownerPhones: isAdmin ? s.settings.ownerPhones || [] : undefined, botUrl: s.settings.botUsername ? `https://t.me/${s.settings.botUsername}?start=ulanish` : null, db: isAdmin ? !!(dbInfo.on && dbInfo.ok) : undefined },
    tables: s.tables.map((t) => ({ n: t.n, zone: t.zone, waiterId: t.waiterId, state: t.state, sid: t.sid, cleanSince: t.cleanSince, code: isAdmin ? t.code : undefined })),
    staff: s.staff.map((w) => ({ id: w.id, name: w.name, active: w.active, tg: !!(w.tgChatId && w.consentAt), onShift: !!w.onShift, hasPhone: !!w.phone, phone: isAdmin || w.id === user.staffId ? w.phone : undefined, pin: isAdmin ? w.pin : undefined, consentAt: isAdmin ? w.consentAt : undefined })),
    cats: s.cats, menu: s.menu, osh: s.osh, // photoData ataylab yuborilmaydi
    sessions: Object.fromEntries(Object.entries(s.sessions).filter(([, v]) => !v.closedAt || now() - v.closedAt < 3 * 3600e3)),
    orders: s.orders, calls: s.calls.filter((c) => !c.done || now() - c.done < 3600e3),
    now: now(),
  };
  if (money) {
    out.sales = s.sales.filter((x) => x.closed >= Math.min(d0, s.shiftStart || d0));
    out.shiftStart = s.shiftStart; out.shifts = s.shifts.slice(-10);
  }
  if (isAdmin) {
    const byDay = {};
    s.days.forEach((x) => (byDay[x.d] = { d: x.d, rev: x.rev, checks: x.checks }));
    s.sales.forEach((x) => { const d = sod(x.closed); byDay[d] = byDay[d] || { d, rev: 0, checks: 0 }; if (!s.days.some((y) => y.d === d)) { byDay[d].rev += x.total; byDay[d].checks++; } });
    out.history = Object.values(byDay).filter((x) => x.d >= d0 - 29 * 864e5).sort((a, b) => a.d - b.d);
    out.reviews = s.reviews.slice(-200);
    out.funnel = s.funnel;
    out.stats = s.stats.filter((x) => x.at >= d0);
    out.outLog = s.outLog.filter((x) => x.at >= d0);
    out.cancelLog = s.cancelLog.filter((x) => x.at >= d0);
    out.auth = { adminDefault: !!s.auth.adminDefault, kitchenPin: s.auth.kitchenPin, cashierPin: s.auth.cashierPin };
    out.demo = !!s.demo;
    out.allSales = s.sales.filter((x) => x.closed >= d0).map((x) => ({ closed: x.closed, total: x.total, pay: x.pay, table: x.table, waiterId: x.waiterId, items: x.items.map((i) => ({ mid: i.mid, name: i.name, cat: i.cat, qty: i.qty, amt: i.amt })) }));
  }
  return out;
}
export { live, avg };

/* ------------------------- Hisobot (admin) ------------------------- */
export function report(from, to) {
  const s = get();
  from = Math.max(0, Number(from) || sod(now())); to = Number(to) || now();
  if (to < from) [from, to] = [to, from];
  if (to - from > 93 * 864e5) throw new HttpError(400, "Davr 3 oydan oshmasin");
  const inR = (t) => t >= from && t <= to;
  return {
    from, to,
    sales: s.sales.filter((x) => inR(x.closed)).map((x) => ({ id: x.id, no: x.no, table: x.table, zone: x.zone, waiterId: x.waiterId, opened: x.opened, closed: x.closed, sub: x.sub, svc: x.svc, discount: x.discount || 0, total: x.total, pay: x.pay, cashier: x.cashier, items: x.items.map((i) => ({ mid: i.mid, name: i.name, cat: i.cat, qty: i.qty, amt: i.amt })) })),
    reviews: s.reviews.filter((r) => inR(r.at)),
    shiftLog: s.shiftLog.filter((x) => x.at >= from - 864e5 && x.at <= to),
    callLog: s.callLog.filter((x) => inR(x.at)),
    staff: s.staff.map((w) => ({ id: w.id, name: w.name, active: w.active, onShift: !!w.onShift })),
    cats: s.cats,
  };
}

/* Ofitsiantning shaxsiy hisoboti (bot uchun) */
export function staffReport(staffId, from, to = now()) {
  const s = get(); const inR = (t) => t >= from && t <= to;
  const sales = s.sales.filter((x) => x.waiterId === staffId && inR(x.closed));
  const reviews = s.reviews.filter((r) => r.waiterId === staffId && inR(r.at));
  const calls = s.callLog.filter((c) => c.staffId === staffId && inR(c.at));
  const shifts = s.shiftLog.filter((x) => x.staffId === staffId && inR(x.at)).sort((a, b) => a.at - b.at);
  // ish vaqti: on..off juftliklari
  let worked = 0, start = null; const days = {};
  const w = s.staff.find((x) => x.id === staffId);
  for (const e of shifts) {
    if (e.on && start == null) { start = e.at; const d = sod(e.at); if (!days[d]) days[d] = e.at; }
    if (!e.on && start != null) { worked += e.at - start; start = null; }
  }
  if (start != null && w?.onShift) worked += to - start;
  return {
    checks: sales.length, revenue: sum(sales.map((x) => x.total)), avgCheck: sales.length ? sum(sales.map((x) => x.total)) / sales.length : 0,
    guests: sales.length, orders: sum(sales.map((x) => x.orders || 1)),
    calls: calls.length, avgCallSec: calls.length ? avg(calls.map((c) => c.ms)) / 1000 : 0,
    rating: reviews.length ? avg(reviews.map((r) => r.stars)) : null, reviews: reviews.slice(-5).reverse(), nReviews: reviews.length,
    firstStart: Object.values(days).sort((a, b) => a - b)[0] || null, workedMs: worked,
  };
}
