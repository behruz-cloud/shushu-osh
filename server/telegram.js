import { get, mutate } from "./store.js";
import { bus, action, billOf, waiterName, CALL_TYPES, PAYS, live } from "./domain.js";
import { now, hhmm, fmt, num, sum, avg, sod, esc } from "./util.js";

const TOKEN = process.env.BOT_TOKEN || "";
const BASE = (process.env.TELEGRAM_API || "https://api.telegram.org").replace(/\/+$/, "");
export const botEnabled = () => !!TOKEN;
const msgs = new Map(); // "call:<id>" -> [{chat, id, text}]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tg(method, body) {
  const r = await fetch(`${BASE}/bot${TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}
async function send(chat, text, { buttons, silent, key } = {}) {
  try {
    const res = await tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_notification: !!silent, reply_markup: buttons ? { inline_keyboard: buttons } : undefined });
    if (key) { const a = msgs.get(key) || []; a.push({ chat, id: res.message_id, text }); msgs.set(key, a); }
    return res;
  } catch (e) { console.error("Telegram:", e.message); }
}
async function closeMsgs(key, footer) {
  const a = msgs.get(key); if (!a) return; msgs.delete(key);
  for (const m of a) { try { await tg("editMessageText", { chat_id: m.chat, message_id: m.id, text: `${m.text}\n\n${footer}`, parse_mode: "HTML" }); } catch (e) { /* xabar o'chirilgan bo'lishi mumkin */ } }
}

/* Kimga yuboriladi: stolga biriktirilgan ofitsiant. U ulanmagan bo'lsa — barcha ulangan ofitsiantlar */
function waiterChats(n, all = false) {
  const s = get(); const t = s.tables.find((x) => x.n === n);
  const linked = s.staff.filter((w) => w.active && w.tgChatId);
  const own = linked.find((w) => w.id === t?.waiterId);
  if (!all && own) return [own.tgChatId];
  return linked.map((w) => w.tgChatId);
}
const ownerChats = () => get().settings.ownerChats || [];
const zone = (n) => (get().tables.find((t) => t.n === n) || {}).zone || "";
const head = (n) => `<b>${n}-stol</b> · ${esc(zone(n))}`;

function wire() {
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

async function onUpdate(u) {
  const s = get();
  if (u.my_chat_member) {
    const m = u.my_chat_member; const st = m.new_chat_member?.status;
    if (st === "administrator" && m.chat.type !== "private") send(m.chat.id, `✅ Bot shu yerga qoʻshildi.\nBu chat ID: <code>${m.chat.id}</code>\nZaxira uchun serverdagi <b>BACKUP_CHAT</b> sozlamasiga shu raqamni yozing.`);
    return;
  }
  if (u.message?.text && /^\/id\b/.test(u.message.text.trim())) return send(u.message.chat.id, `Sizning chat ID: <code>${u.message.chat.id}</code>`);
  if (u.message?.text) {
    const chat = u.message.chat.id; const text = u.message.text.trim();
    const [cmd, arg] = text.split(/\s+/);
    if (cmd === "/start") {
      const w = arg && s.staff.find((x) => x.linkCode === arg);
      if (w) {
        mutate((st) => { st.staff.forEach((x) => { if (x.tgChatId === chat && x.id !== w.id) x.tgChatId = null; }); const ww = st.staff.find((x) => x.id === w.id); ww.tgChatId = chat; });
        const mine = s.tables.filter((t) => t.waiterId === w.id).map((t) => t.n);
        return send(chat, `Salom, <b>${esc(w.name)}</b>! ✅\nEndi chaqiruvlar, tayyor taomlar va tozalash soʻrovlari shu yerga keladi.\n\nSizning stollaringiz: ${mine.join(", ") || "—"}\n\n/stollar — stollaringiz holati`);
      }
      if (arg && arg === s.settings.ownerLinkCode) {
        mutate((st) => { st.settings.ownerChats = [...new Set([...(st.settings.ownerChats || []), chat])]; });
        return send(chat, `✅ Siz <b>${esc(s.settings.name)}</b> egasi sifatida ulandingiz.\nSmena hisobotlari va mijozlar baholari shu yerga keladi.\n\n/hisobot — bugungi koʻrsatkichlar`);
      }
      return send(chat, `Bu <b>${esc(s.settings.name)}</b> xodimlari uchun bot.\nUlanish uchun ofitsiant ilovasidagi «Telegramni ulash» tugmasini bosing.\n\nSizning chat ID: <code>${chat}</code>`);
    }
    if (cmd === "/stollar") {
      const w = s.staff.find((x) => x.tgChatId === chat);
      if (!w) return send(chat, "Siz ulanmagansiz.");
      const st = { free: "boʻsh", busy: "band", cleaning: "tozalash kerak" };
      const rows = s.tables.filter((t) => t.waiterId === w.id).map((t) => {
        const calls = s.calls.filter((c) => c.table === t.n && !c.done).length;
        const total = t.sid ? billOf(s, t.sid).total : 0;
        return `${t.n}-stol — ${st[t.state]}${total ? ` · ${num(total)}` : ""}${calls ? ` · 🔔${calls}` : ""}`;
      });
      return send(chat, `<b>${esc(w.name)}</b>, stollaringiz:\n${rows.join("\n") || "—"}`);
    }
    if (cmd === "/hisobot") {
      if (!ownerChats().includes(chat)) return send(chat, "Bu buyruq faqat egasi uchun.");
      const from = sod(now()); const sales = s.sales.filter((x) => x.closed >= from);
      const byPay = {}; sales.forEach((x) => (byPay[x.pay] = (byPay[x.pay] || 0) + x.total));
      return send(chat, reportText(s, { from, to: now(), by: "—", total: sum(sales.map((x) => x.total)), checks: sales.length, byPay, discount: sum(sales.map((x) => x.discount || 0)), open: s.tables.filter((t) => t.sid).length }));
    }
    return;
  }
  if (u.callback_query) {
    const q = u.callback_query; const chat = q.message?.chat?.id; const [kind, id] = String(q.data || "").split(":");
    const w = s.staff.find((x) => x.tgChatId === chat && x.active);
    if (!w) return tg("answerCallbackQuery", { callback_query_id: q.id, text: "Siz ulanmagansiz", show_alert: true }).catch(() => {});
    const user = { role: "waiter", name: w.name, staffId: w.id };
    let text = "Bajarildi";
    try {
      if (kind === "call") { const r = action("call.done", { id }, user); if (r?.already) text = "Allaqachon qabul qilingan"; }
      else if (kind === "srv") { const r = action("order.served", { id }, user); if (r?.already) text = "Allaqachon yetkazilgan"; }
      else if (kind === "cln") { const r = action("table.cleaned", { n: Number(id) }, user); if (r?.already) text = "Stol allaqachon tozalangan"; }
    } catch (e) { text = e.message; }
    tg("answerCallbackQuery", { callback_query_id: q.id, text }).catch(() => {});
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
  setInterval(() => { try { escalate(); } catch (e) { console.error(e); } }, 10000);
  let offset = 0;
  for (;;) {
    try {
      if (!get().settings.botUsername || offset === 0) {
        const me = await tg("getMe");
        if (get().settings.botUsername !== me.username) mutate((s) => { s.settings.botUsername = me.username; });
        await tg("deleteWebhook", { drop_pending_updates: false }).catch(() => {});
        if (offset === 0) { console.log(`🤖 Telegram bot ishga tushdi: @${me.username}`); offset = 1; }
      }
      const ups = await tg("getUpdates", { offset: offset > 1 ? offset : undefined, timeout: 25, allowed_updates: ["message", "callback_query", "my_chat_member"] });
      for (const u of ups) { offset = u.update_id + 1; await onUpdate(u).catch((e) => console.error("Telegram update:", e.message)); }
    } catch (e) { console.error("Telegram ulanish xatosi:", e.message); await sleep(5000); }
  }
}
