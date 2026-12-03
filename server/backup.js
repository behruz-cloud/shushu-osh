/*
  Telegram orqali zaxira.
  Bepul serverlarda (Render va h.k.) disk vaqtinchalik: qayta ishga tushganda fayllar o'chadi.
  Shuning uchun butun holat (state.json) BACKUP_CHAT ga hujjat sifatida yuboriladi va qadab qo'yiladi (pin).
  Server ishga tushganda qadalgan hujjatdan tiklanadi. Har 30 soniyada, o'zgarish bo'lsa, o'sha xabar yangilanadi.
*/
import fs from "node:fs";
import path from "node:path";

const TOKEN = process.env.BOT_TOKEN || "";
const CHAT = (process.env.BACKUP_CHAT || "").trim();
const BASE = (process.env.TELEGRAM_API || "https://api.telegram.org").replace(/\/+$/, "");
const FILE_PREFIX = "shushu-osh-zaxira";
export const backupEnabled = () => !!(TOKEN && CHAT);
let msgId = null;

async function tg(method, body) {
  const r = await fetch(`${BASE}/bot${TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}
async function tgForm(method, form) {
  const r = await fetch(`${BASE}/bot${TOKEN}/${method}`, { method: "POST", body: form });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}

/* Ishga tushganda: mahalliy fayl bo'lmasa, Telegramdagi zaxiradan tiklash */
export async function restoreIfNeeded(dataDir) {
  if (!backupEnabled()) return false;
  const file = path.join(dataDir, "state.json");
  try {
    const chat = await tg("getChat", { chat_id: CHAT });
    const pm = chat.pinned_message;
    if (pm && pm.document && String(pm.document.file_name || "").startsWith(FILE_PREFIX)) {
      msgId = pm.message_id;
      if (fs.existsSync(file)) return false;
      const f = await tg("getFile", { file_id: pm.document.file_id });
      const r = await fetch(`${BASE}/file/bot${TOKEN}/${f.file_path}`);
      const text = await r.text();
      const st = JSON.parse(text);
      if (!st || st.v !== 1) throw new Error("zaxira formati notoʻgʻri");
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(file, text);
      console.log(`💾 Maʼlumotlar Telegram zaxirasidan tiklandi (${new Date(pm.date * 1000).toLocaleString("ru-RU")})`);
      return true;
    }
    console.log("💾 Telegram zaxira chati topildi, hali zaxira yoʻq — yangi boshlanadi");
  } catch (e) {
    console.error("⚠️  Zaxiradan tiklab boʻlmadi:", e.message);
  }
  return false;
}

let lastRev = -1, busy = false;
async function upload(getState, getRev) {
  if (busy) return; const rev = getRev(); if (rev === lastRev) return;
  busy = true;
  try {
    const json = JSON.stringify(getState());
    const name = `${FILE_PREFIX}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
    const caption = `💾 Avtomatik zaxira · ${new Date().toLocaleString("ru-RU")}\nBu xabarni oʻchirmang va qadalganini olib tashlamang.`;
    const blob = new Blob([json], { type: "application/json" });
    if (msgId) {
      const form = new FormData();
      form.append("chat_id", CHAT); form.append("message_id", String(msgId));
      form.append("media", JSON.stringify({ type: "document", media: "attach://f", caption }));
      form.append("f", blob, name);
      try { await tgForm("editMessageMedia", form); lastRev = rev; return; }
      catch (e) { if (!/not modified/i.test(e.message)) { console.error("Zaxira yangilanmadi, yangisi yuboriladi:", e.message); msgId = null; } else { lastRev = rev; return; } }
    }
    const form = new FormData();
    form.append("chat_id", CHAT); form.append("caption", caption); form.append("disable_notification", "true");
    form.append("document", blob, name);
    const m = await tgForm("sendDocument", form);
    msgId = m.message_id;
    await tg("pinChatMessage", { chat_id: CHAT, message_id: msgId, disable_notification: true }).catch((e) => console.error("Pin:", e.message));
    lastRev = rev;
  } catch (e) {
    console.error("⚠️  Zaxira yuborilmadi:", e.message);
  } finally { busy = false; }
}

export function startBackup(getState, getRev) {
  if (!backupEnabled()) { console.log("ℹ️  BACKUP_CHAT berilmagan — Telegram zaxira oʻchiq"); return { flush: async () => {} }; }
  console.log("💾 Telegram zaxira yoqilgan (har 30 soniyada)");
  setTimeout(() => upload(getState, getRev), 5000);
  setInterval(() => upload(getState, getRev), 30000);
  return { flush: () => { lastRev = -1; busy = false; return upload(getState, getRev); } };
}
