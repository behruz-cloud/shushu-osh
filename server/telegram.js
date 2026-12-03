import { get, mutate } from "./store.js";
import { bus, action, billOf, waiterName, CALL_TYPES, PAYS, live, staffReport, logShift } from "./domain.js";
import { now, hhmm, fmt, num, sum, avg, sod, esc, normPhone, samePhone, prettyPhone } from "./util.js";

const TOKEN = process.env.BOT_TOKEN || "";
const BASE = (process.env.TELEGRAM_API || "https://api.telegram.org").replace(/\/+$/, "");
export const botEnabled = () => !!TOKEN;
export const botState = { ok: null, lastPoll: null, error: null };
const msgs = new Map(); // "call:<id>" -> [{chat, id, text}]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tg(method, body, timeoutMs = 20000) {
  const r = await fetch(`${BASE}/bot${TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(timeoutMs) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}
async function send(chat, text, { buttons, silent, key, kb } = {}) {
  try {
    const reply_markup = buttons ? { inline_keyboard: buttons } : kb === "remove" ? { remove_keyboard: true } : kb ? { keyboard: kb, resize_keyboard: true, is_persistent: true } : undefined;
    const res = await tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_notification: !!silent, reply_markup });
    if (key) { const a = msgs.get(key) || []; a.push({ chat, id: res.message_id, text }); msgs.set(key, a); }
    return res;
  } catch (e) { console.error("Telegram:", e.message); }
}
async function closeMsgs(key, footer) {
  const a = msgs.get(key); if (!a) return; msgs.delete(key);
  for (const m of a) { try { await tg("editMessageText", { chat_id: m.chat, message_id: m.id, text: `${m.text}\n\n${footer}`, parse_mode: "HTML" }); } catch (e) { /* xabar o'chirilgan bo'lishi mumkin */ } }
}

/* Kimga yuboriladi:
   1) stolga biriktirilgan ofitsiant ishda bo'lsa — faqat unga;
   2) bo'lmasa — ishdagi barcha ofitsiantlarga;
   3) hech kim «ishni boshlash»ni bosmagan bo'lsa — ro'yxatdan o'tgan hammaga (chaqiruv yo'qolmasin). */
const linkedStaff = (s) => s.staff.filter((w) => w.active && w.tgChatId && w.consentAt);
function waiterChats(n, all = false) {
  const s = get(); const t = s.tables.find((x) => x.n === n);
  const linked = linkedStaff(s); const on = linked.filter((w) => w.onShift);
  const own = on.find((w) => w.id === t?.waiterId);
  if (!all && own) return [own.tgChatId];
  return (on.length ? on : linked).map((w) => w.tgChatId);
}
const staffByChat = (s, chat) => s.staff.find((w) => w.active && w.tgChatId === chat && w.consentAt);
const KB_OFF = [["🟢 Ishni boshlash"], ["📊 Hisobotim", "📋 Stollarim"], ["ℹ️ Yordam"]];
const KB_ON = [["🔴 Ishni tugatish"], ["📊 Hisobotim", "📋 Stollarim"], ["ℹ️ Yordam"]];
const KB_OWNER = [["📊 Bugungi hisobot"]];
const kbFor = (w) => (w.onShift ? KB_ON : KB_OFF);
const contactKb = [[{ text: "📱 Telefon raqamni yuborish", request_contact: true }]];
const ownerChats = () => get().settings.ownerChats || [];
const zone = (n) => (get().tables.find((t) => t.n === n) || {}).zone || "";
const head = (n) => `<b>${n}-stol</b> · ${esc(zone(n))}`;

function wire() {
  bus.on("staff:shift", ({ id, from }) => {
    if (from !== "web") return;
    const w = get().staff.find((x) => x.id === id); if (!w?.tgChatId || !w.consentAt) return;
    send(w.tgChatId, w.onShift ? "🟢 Ish boshlandi (ilovadan). Chaqiruvlar shu yerga keladi." : "🔴 Ish tugadi (ilovadan). Endi chaqiruvlar kelmaydi.", { kb: kbFor(w), silent: true });
  });
  bus.on("staff:unlinked", ({ chat }) => send(chat, "Administrator sizni botdan uzdi. Qayta ulanish uchun /start bosing.", { kb: "remove" }));
  bus.on("call:new", ({ id }) => {
    const c = get().calls.find((x) => x.id === id); if (!c) return;
    const icon = { waiter: "🔔", non: "🫓", idish: "🧻", toza: "🧹" }[c.type] || "🔔";
    waiterChats(c.table).forEach((chat) => send(chat, `${icon} ${head(c.table)}\n${CALL_TYPES[c.type]}`, { key: "call:" + id, buttons: [[{ text: "✅ Qabul qildim", callback_data: "call:" + id }]] }));
  });
  bus.on("call:done", ({ id }) => { const c = get().calls.find((x) => x.id === id); closeMsgs("call:" + id, `✅ <b>${esc(c?.by || "")}</b> · ${hhmm(c?.done || now())}`); });
  bus.on("order:new", ({ id }) => {
    const o = get().orders.find((x) => x.id === id); if (!o || o.by !== "mijoz") return;
    waiterChats(o.table).forEach((chat) => send(chat, `📝 ${head(o.table)}\nYangi buyurtma №${o.no}: ${live(o).map((i) => `${i.qty}× ${esc(i.name)}`).join(", ")}${o.mode === "olib" ? "\n📦 Olib ketish" : ""}`, { silent: true }));
  });
  bus.on("order:ready", ({ id }) => {
    const o = get().orders.find((x) => x.id === id); if (!o) return;
    const lines = live(o).map((i) => `• ${i.qty}× ${esc(i.name)}${i.opts.length ? ` (${esc(i.opts.join(", "))})` : ""}`).join("\n");
    waiterChats(o.table).forEach((chat) => send(chat, `🍽 ${head(o.table)}\nBuyurtma №${o.no} tayyor — olib boring\n${lines}`, { key: "ready:" + id, buttons: [[{ text: "✅ Olib bordim", callback_data: "srv:" + id }]] }));
  });
  bus.on("order:served", ({ id }) => { const o = get().orders.find((x) => x.id === id); closeMsgs("ready:" + id, `✅ Yetkazildi — <b>${esc(o?.servedBy || "")}</b> · ${hhmm(o?.servedAt || now())}`); });
  bus.on("bill:request", ({ n }) => {
    const s = get(); const t = s.tables.find((x) => x.n === n); if (!t?.sid) return;
    const ses = s.sessions[t.sid]; const b = billOf(s, t.sid);
    waiterChats(n).forEach((chat) => send(chat, `🧾 ${head(n)}\nMijoz kassaga toʻlovga boryapti\nSumma: <b>${fmt(b.total)}</b>${ses.payHint ? ` · ${PAYS[ses.payHint]}` : ""}`, { silent: true }));
  });
  bus.on("bill:closed", ({ n }) => {
    waiterChats(n).forEach((chat) => send(chat, `🧹 ${head(n)}\nHisob yopildi. Stolni tozalang`, { key: "clean:" + n, buttons: [[{ text: "✅ Tozalandi", callback_data: "cln:" + n }]] }));
  });
  bus.on("table:cleaned", ({ n, by }) => closeMsgs("clean:" + n, `✅ Tozalandi — <b>${esc(by || "")}</b> · ${hhmm(now())}`));
  bus.on("item:out", ({ orderId, itemId }) => {
    const o = get().orders.find((x) => x.id === orderId); const i = o?.items.find((x) => x.id === itemId); if (!i) return;
    waiterChats(o.table).forEach((chat) => send(chat, `⚠️ ${head(o.table)}\n«${esc(i.name)}» tugadi. Mijozga ayting — hisobdan olib tashlandi`));
  });
  bus.on("osh:empty", () => ownerChats().forEach((chat) => send(chat, "⚠️ Qozondagi osh tugadi. Menyuda avtomatik yopildi")));
  bus.on("review", ({ id }) => {
    const s = get(); const r = s.reviews.find((x) => x.id === id); if (!r) return;
    ownerChats().forEach((chat) => send(chat, `${"⭐".repeat(r.stars)} ${r.table}-stol · ofitsiant: ${esc(waiterName(s, r.waiterId))}${r.text ? `\n«${esc(r.text)}»` : ""}`, { silent: r.stars >= 4 }));
  });
  bus.on("shift:closed", ({ id }) => {
    const s = get(); const r = s.shifts.find((x) => x.id === id); if (!r) return;
    ownerChats().forEach((chat) => send(chat, reportText(s, r)));
  });
}

function reportText(s, r) {
  const sales = s.sales.filter((x) => x.closed >= r.from && x.closed <= r.to);
  const top = {}; sales.forEach((x) => x.items.forEach((i) => (top[i.name] = (top[i.name] || 0) + i.qty)));
  const best = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const revs = s.reviews.filter((x) => x.at >= r.from && x.at <= r.to);
  const prep = avg(s.stats.filter((x) => x.at >= r.from && x.at <= r.to).map((x) => x.m));
  return [
    `📊 <b>${esc(s.settings.name)} — smena hisoboti</b>`,
    `${new Date(r.from).toLocaleDateString("ru-RU")} ${hhmm(r.from)} – ${hhmm(r.to)} · kassir: ${esc(r.by)}`,
    "",
    `💰 Tushum: <b>${fmt(r.total)}</b>`,
    `🧾 Cheklar: ${r.checks} · oʻrtacha ${fmt(r.checks ? r.total / r.checks : 0)}`,
    ...Object.entries(PAYS).map(([k, l]) => `   ${l}: ${fmt(r.byPay[k] || 0)}`),
    r.discount ? `🏷 Chegirmalar: ${fmt(r.discount)}` : "",
    best.length ? `🏆 Koʻp sotilgan: ${best.map(([n, q]) => `${esc(n)} (${q})`).join(", ")}` : "",
    prep ? `⏱ Oʻrtacha tayyorlash: ${prep.toFixed(1)} daq` : "",
    revs.length ? `⭐ Baholar: ${avg(revs.map((x) => x.stars)).toFixed(1)} (${revs.length} ta)` : "",
    r.open ? `⚠️ Ochiq stollar: ${r.open}` : "",
  ].filter((x) => x !== "").join("\n");
}

const HELP = [
  "<b>Qanday ishlaydi</b>",
  "🟢 <b>Ishni boshlash</b> — smenaga chiqqaningizda bosing. Shundan keyin chaqiruvlar, tayyor taomlar va tozalash soʻrovlari keladi.",
  "🔔 Xabar kelganda <b>«Qabul qildim»</b> tugmasini bosing — mijoz ekranida «ofitsiant kelmoqda» chiqadi.",
  "⏱ Bir daqiqada javob boʻlmasa, xabar boshqa ofitsiantlarga ham ketadi.",
  "🔴 <b>Ishni tugatish</b> — smena tugaganda bosing.",
  "📋 <b>Stollarim</b> — stollaringiz holati.",
  "📊 <b>Hisobotim</b> — nechta mijozga xizmat qildingiz, cheklar, ishga kelgan vaqtingiz va baholaringiz.",
  "🔁 Chaqiruvni qabul qilmaguningizcha bot har 30 soniyada qayta jiringlaydi.",
].join("\n");

function todayReport(s) {
  const from = sod(now()); const sales = s.sales.filter((x) => x.closed >= from);
  const byPay = {}; sales.forEach((x) => (byPay[x.pay] = (byPay[x.pay] || 0) + x.total));
  return reportText(s, { from, to: now(), by: "—", total: sum(sales.map((x) => x.total)), checks: sales.length, byPay, discount: sum(sales.map((x) => x.discount || 0)), open: s.tables.filter((t) => t.sid).length });
}
function tablesText(s, w) {
  const st = { free: "boʻsh", busy: "band", cleaning: "tozalash kerak" };
  const rows = s.tables.filter((t) => t.waiterId === w.id).map((t) => {
    const calls = s.calls.filter((c) => c.table === t.n && !c.done).length;
    const total = t.sid ? billOf(s, t.sid).total : 0;
    return `${t.n}-stol — ${st[t.state]}${total ? ` · ${num(total)}` : ""}${calls ? ` · 🔔${calls}` : ""}`;
  });
  return `<b>${esc(w.name)}</b>, stollaringiz:\n${rows.join("\n") || "—"}\n\nHolat: ${w.onShift ? "🟢 ishdasiz" : "⚪️ ishda emassiz"}`;
}
const dur = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} soat ${m % 60} daq` : `${m} daq`; };
const PERIODS = { today: "Bugun", week: "Oxirgi 7 kun", month: "Oxirgi 30 kun" };
function myReportText(s, w, period = "today") {
  const from = period === "week" ? sod(now()) - 6 * 864e5 : period === "month" ? sod(now()) - 29 * 864e5 : sod(now());
  const r = staffReport(w.id, from);
  const stars = r.rating ? "⭐".repeat(Math.round(r.rating)) : "";
  return [
    `📊 <b>${esc(w.name)}</b> — ${PERIODS[period].toLowerCase()}`,
    "",
    period === "today"
      ? (r.firstStart ? `🕘 Ishga keldingiz: <b>${hhmm(r.firstStart)}</b>${r.workedMs ? ` · ishladingiz ${dur(r.workedMs)}` : ""}` : "🕘 Bugun «Ishni boshlash» bosilmagan")
      : (r.workedMs ? `🕘 Jami ish vaqti: <b>${dur(r.workedMs)}</b>` : "🕘 Ish vaqti qayd etilmagan"),
    `🙋 Xizmat koʻrsatilgan mijozlar (stollar): <b>${r.guests}</b> · buyurtmalar ${r.orders}`,
    `🧾 Yopilgan cheklar: <b>${r.checks}</b> · ${fmt(r.revenue)}`,
    r.checks ? `💳 Oʻrtacha chek: ${fmt(r.avgCheck)}` : "",
    `🔔 Chaqiruvlarga javob: <b>${r.calls}</b>${r.calls ? ` · oʻrtacha ${Math.round(r.avgCallSec)} soniyada` : ""}`,
    `⭐ Baho: ${r.rating ? `<b>${r.rating.toFixed(1)}</b> ${stars} (${r.nReviews} ta)` : "hali yoʻq"}`,
    ...(r.reviews.filter((x) => x.text).length ? ["", "<b>Mijozlar fikri:</b>", ...r.reviews.filter((x) => x.text).slice(0, 4).map((x) => `${"⭐".repeat(x.stars)} «${esc(x.text)}» — ${new Date(x.at).toLocaleDateString("ru-RU")}`)] : []),
  ].filter((x) => x !== "").join("\n");
}
const repButtons = (cur) => [Object.entries(PERIODS).map(([k, l]) => ({ text: (k === cur ? "• " : "") + l, callback_data: "rep:" + k }))];

function askPhone(chat, name) {
  return send(chat, [
    `Assalomu alaykum! Bu <b>${esc(name)}</b> xodimlari uchun bot.`,
    "",
    "Roʻyxatdan oʻtish uchun pastdagi <b>«📱 Telefon raqamni yuborish»</b> tugmasini bosing.",
    "Raqamingiz administrator kiritgan raqam bilan bir xil boʻlsa, sizni tanib olamiz.",
  ].join("\n"), { kb: contactKb });
}

async function onUpdate(u) {
  const s = get();
  if (u.my_chat_member) return;
  if (u.message) {
    const m = u.message; const chat = m.chat.id;
    if (m.chat.type !== "private") return; // guruhlarda ishlamaymiz
    const w = staffByChat(s, chat);
    const owner = (s.settings.ownerChats || []).includes(chat);

    /* Telefon raqam yuborildi */
    if (m.contact) {
      if (m.contact.user_id !== m.from?.id) return send(chat, "Faqat <b>oʻzingizning</b> raqamingizni yuboring — pastdagi tugmani bosing.", { kb: contactKb });
      const phone = normPhone(m.contact.phone_number);
      const staff = s.staff.find((x) => x.active && samePhone(x.phone, phone));
      const isOwner = (s.settings.ownerPhones || []).some((p) => samePhone(p, phone));
      if (!staff && !isOwner) {
        return send(chat, `❌ <b>${prettyPhone(phone)}</b> raqami roʻyxatda yoʻq.\n\nAdministratorga ayting: admin panel → <b>Xodimlar</b> boʻlimida raqamingizni kiritsin. Keyin qayta yuboring.`, { kb: contactKb });
      }
      if (isOwner) {
        mutate((st) => { st.settings.ownerChats = [...new Set([...(st.settings.ownerChats || []), chat])]; }, { critical: true });
        await send(chat, `✅ Siz <b>${esc(s.settings.name)}</b> egasi sifatida ulandingiz.\nSmena hisobotlari, mijozlar baholari va muhim ogohlantirishlar shu yerga keladi.`, { kb: staff ? "remove" : KB_OWNER });
        if (!staff) return;
      }
      mutate((st) => { st.pendingReg[chat] = { staffId: staff.id, userId: m.from.id, at: now() }; });
      await send(chat, "✅ Raqam tasdiqlandi.", { kb: "remove", silent: true });
      return send(chat, [
        `<b>${esc(staff.name)}</b>, siz <b>${esc(s.settings.name)}</b>da ofitsiant sifatida roʻyxatdan oʻtyapsiz.`,
        "",
        "Rozilik bildirsangiz:",
        "• mijoz chaqiruvlari, tayyor taomlar va stol tozalash soʻrovlari shu botga keladi;",
        "• xabarga imkon qadar 1 daqiqa ichida javob berasiz;",
        "• smenaga chiqqanda «Ishni boshlash», ketayotganda «Ishni tugatish»ni bosasiz.",
        "",
        "Rozimisiz?",
      ].join("\n"), { buttons: [[{ text: "✅ Roziman", callback_data: "reg:yes" }, { text: "Rad etaman", callback_data: "reg:no" }]] });
    }

    const text = String(m.text || "").trim(); if (!text) return;
    const cmd = text.split(/\s+/)[0].replace(/@.*/, "");
    if (cmd === "/start") {
      if (w) return send(chat, `Salom, <b>${esc(w.name)}</b>! Siz roʻyxatdan oʻtgansiz.\nHolat: ${w.onShift ? "🟢 ishdasiz" : "⚪️ ishda emassiz — smenaga chiqqanda «Ishni boshlash»ni bosing"}`, { kb: kbFor(w) });
      if (owner) return send(chat, `Siz <b>${esc(s.settings.name)}</b> egasi sifatida ulangansiz.`, { kb: KB_OWNER });
      return askPhone(chat, s.settings.name);
    }
    if (text === "🟢 Ishni boshlash" || text === "🔴 Ishni tugatish" || cmd === "/ish") {
      if (!w) return askPhone(chat, s.settings.name);
      const on = cmd === "/ish" ? !w.onShift : text.startsWith("🟢");
      mutate((st) => { const x = st.staff.find((y) => y.id === w.id); if (x.onShift !== on) logShift(st, x.id, on); x.onShift = on; x.shiftAt = now(); }, { critical: true });
      const mine = s.tables.filter((t) => t.waiterId === w.id).map((t) => t.n);
      return send(chat, on ? `🟢 <b>Ish boshlandi.</b> Omad!\nStollaringiz: ${mine.join(", ") || "—"}\nChaqiruvlar shu yerga keladi.` : "🔴 <b>Ish tugadi.</b> Rahmat! Endi chaqiruvlar sizga kelmaydi.", { kb: on ? KB_ON : KB_OFF });
    }
    if (text === "📊 Hisobotim" || cmd === "/hisobotim") {
      if (!w) return askPhone(chat, s.settings.name);
      return send(chat, myReportText(s, w, "today"), { buttons: repButtons("today") });
    }
    if (text === "📋 Stollarim" || cmd === "/stollar") {
      if (!w) return askPhone(chat, s.settings.name);
      return send(chat, tablesText(s, w), { kb: kbFor(w) });
    }
    if (text === "📊 Bugungi hisobot" || cmd === "/hisobot") {
      if (!owner) return send(chat, "Bu boʻlim faqat egasi uchun.");
      return send(chat, todayReport(s), { kb: KB_OWNER });
    }
    if (text === "ℹ️ Yordam" || cmd === "/help" || cmd === "/yordam") {
      if (!w) return askPhone(chat, s.settings.name);
      return send(chat, HELP, { kb: kbFor(w) });
    }
    if (w) return send(chat, "Pastdagi tugmalardan foydalaning.", { kb: kbFor(w) });
    if (owner) return send(chat, "Pastdagi tugmadan foydalaning.", { kb: KB_OWNER });
    return askPhone(chat, s.settings.name);
  }
  if (u.callback_query) {
    const q = u.callback_query; const chat = q.message?.chat?.id; const [kind, id] = String(q.data || "").split(":");
    const answer = (text, alert) => tg("answerCallbackQuery", { callback_query_id: q.id, text, show_alert: !!alert }).catch(() => {});
    if (kind === "reg") {
      const p = s.pendingReg?.[chat];
      const edit = (t) => tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: t, parse_mode: "HTML" }).catch(() => {});
      if (!p || now() - p.at > 30 * 60000 || p.userId !== q.from?.id) { answer("Muddati oʻtdi. /start bosing", true); return; }
      const staff = s.staff.find((x) => x.id === p.staffId && x.active);
      if (!staff) { answer("Xodim topilmadi", true); return; }
      if (id === "no") {
        mutate((st) => { delete st.pendingReg[chat]; });
        answer("Bekor qilindi"); await edit("Roʻyxatdan oʻtish bekor qilindi. Fikringizni oʻzgartirsangiz, /start bosing.");
        return;
      }
      mutate((st) => {
        st.staff.forEach((x) => { if (x.tgChatId === chat && x.id !== staff.id) { x.tgChatId = null; x.consentAt = null; x.onShift = false; } });
        const x = st.staff.find((y) => y.id === staff.id);
        x.tgChatId = chat; x.tgUserId = q.from.id; x.consentAt = now(); x.onShift = false;
        delete st.pendingReg[chat];
      }, { critical: true });
      answer("Roʻyxatdan oʻtdingiz");
      await edit(`✅ <b>${esc(staff.name)}</b>, siz roziligingizni bildirdingiz va roʻyxatdan oʻtdingiz.`);
      const mine = s.tables.filter((t) => t.waiterId === staff.id).map((t) => t.n);
      return send(chat, `Stollaringiz: ${mine.join(", ") || "—"}\n\nSmenaga chiqqaningizda <b>«🟢 Ishni boshlash»</b>ni bosing — shundan keyin chaqiruvlar keladi.`, { kb: KB_OFF });
    }
    const w = staffByChat(s, chat);
    if (!w) return answer("Siz roʻyxatdan oʻtmagansiz. /start bosing", true);
    if (kind === "rep") {
      const period = PERIODS[id] ? id : "today";
      await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: myReportText(s, w, period), parse_mode: "HTML", reply_markup: { inline_keyboard: repButtons(period) } }).catch(() => {});
      return answer(PERIODS[period]);
    }
    const user = { role: "waiter", name: w.name, staffId: w.id };
    let text = "Bajarildi";
    try {
      if (kind === "call") { const r = action("call.done", { id }, user); if (r?.already) text = "Allaqachon qabul qilingan"; }
      else if (kind === "srv") { const r = action("order.served", { id }, user); if (r?.already) text = "Allaqachon yetkazilgan"; }
      else if (kind === "cln") { const r = action("table.cleaned", { n: Number(id) }, user); if (r?.already) text = "Stol allaqachon tozalangan"; }
    } catch (e) { text = e.message; }
    answer(text);
  }
}

/* Qabul qilinmaguncha har 30 soniyada qayta jiringlatish (telefon cho'ntakda bo'lsa ham eshitiladi).
   Eski eslatma o'chiriladi — chat toza qoladi. */
const reminders = new Map(); // callId -> { n, at, msgs: [{chat,id}] }
const REMIND_MS = 30000, REMIND_MAX = 8;
async function remind() {
  const s = get();
  for (const [id, r] of reminders) if (!s.calls.some((c) => c.id === id && !c.done)) { reminders.delete(id); for (const m of r.msgs) tg("deleteMessage", { chat_id: m.chat, message_id: m.id }).catch(() => {}); }
  for (const c of s.calls.filter((x) => !x.done && x.type !== "bill")) {
    const r = reminders.get(c.id) || { n: 0, at: c.at, msgs: [] };
    if (now() - r.at < REMIND_MS || r.n >= REMIND_MAX) { reminders.set(c.id, r); continue; }
    for (const m of r.msgs) tg("deleteMessage", { chat_id: m.chat, message_id: m.id }).catch(() => {});
    r.msgs = []; r.n++; r.at = now();
    const mins = Math.max(1, Math.round((now() - c.at) / 60000));
    const chats = waiterChats(c.table, !!c.escalated);
    for (const chat of chats) {
      const res = await send(chat, `🔁 <b>Eslatma</b> · ${head(c.table)}\n${CALL_TYPES[c.type]} — ${now() - c.at < 60000 ? "hali javob yoʻq" : mins + " daqiqadan beri kutmoqda"}`, { buttons: [[{ text: "✅ Qabul qildim", callback_data: "call:" + c.id }]] });
      if (res) r.msgs.push({ chat, id: res.message_id });
    }
    reminders.set(c.id, r);
  }
}

/* Javob bo'lmasa — barcha ofitsiantlarga */
function escalate() {
  const s = get(); const lim = (s.settings.escalateSec || 60) * 1000;
  const due = s.calls.filter((c) => !c.done && !c.escalated && c.type !== "bill" && now() - c.at > lim);
  if (!due.length) return;
  mutate((st) => due.forEach((c) => { const x = st.calls.find((y) => y.id === c.id); if (x) x.escalated = true; }));
  for (const c of due) {
    const own = waiterChats(c.table); const all = waiterChats(c.table, true);
    const mins = Math.max(1, Math.round((now() - c.at) / 60000));
    all.forEach((chat) => send(chat, `⚠️ ${head(c.table)}\n${CALL_TYPES[c.type]} — ${mins} daqiqadan beri javob yoʻq${own.includes(chat) ? "" : "\nYaqinroq boʻlsangiz, yordam bering"}`, { key: "call:" + c.id, buttons: [[{ text: "✅ Qabul qildim", callback_data: "call:" + c.id }]] }));
  }
}

export async function startBot() {
  if (!TOKEN) { console.log("ℹ️  BOT_TOKEN berilmagan — Telegram bot oʻchirilgan (.env faylga qoʻshing)"); return; }
  wire();
  setInterval(() => { try { escalate(); remind().catch((e) => console.error("Eslatma:", e.message)); } catch (e) { console.error(e); } }, 10000);
  let offset = 0;
  for (;;) {
    try {
      if (!get().settings.botUsername || offset === 0) {
        const me = await tg("getMe");
        if (get().settings.botUsername !== me.username) mutate((s) => { s.settings.botUsername = me.username; });
        await tg("deleteWebhook", { drop_pending_updates: false }).catch(() => {});
        await tg("setMyCommands", { commands: [{ command: "start", description: "Boshlash / roʻyxatdan oʻtish" }, { command: "ish", description: "Ishni boshlash yoki tugatish" }, { command: "stollar", description: "Stollarim" }, { command: "yordam", description: "Yordam" }] }).catch(() => {});
        if (offset === 0) { console.log(`🤖 Telegram bot ishga tushdi: @${me.username}`); offset = 1; }
      }
      const ups = await tg("getUpdates", { offset: offset > 1 ? offset : undefined, timeout: 25, allowed_updates: ["message", "callback_query"] }, 40000);
      botState.lastPoll = now(); botState.ok = true; botState.error = null;
      for (const u of ups) { offset = u.update_id + 1; await onUpdate(u).catch((e) => console.error("Telegram update:", e.message)); }
    } catch (e) {
      botState.ok = false; botState.error = e.message;
      // 409 — yangi versiya ishga tushayotganda eski nusxa bilan to'qnashuv; biroz kutamiz
      console.error("Telegram ulanish xatosi:", e.message); await sleep(/409|Conflict/.test(e.message) ? 10000 : 4000);
    }
  }
}
