import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { baseState, seedDemo, migrate } from "./seed.js";
import { now, sod } from "./util.js";
import * as db from "./db.js";

export const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
export const PHOTO_DIR = path.join(DATA_DIR, "photos");
const FILE = path.join(DATA_DIR, "state.json");
const BACKUP_DIR = path.join(DATA_DIR, "backup");
const ARCHIVE = path.join(DATA_DIR, "sales-archive.jsonl");
const SEED_PHOTOS = path.join(path.dirname(fileURLToPath(import.meta.url)), "seed", "photos");

/* Bazaga yozish tezligi: muhim o'zgarish (to'lov, sozlama, xodim) — 2 soniyada,
   oddiy o'zgarish (buyurtma holati) — 10 daqiqada bir marta. Server o'chayotganda — darhol.
   Shunda bepul baza (Neon) uxlab dam oladi va limitdan oshmaydi. */
const DB_CRITICAL_MS = 2000;
const DB_PERIOD_MS = Number(process.env.DB_SAVE_MINUTES || 10) * 60000;

let S = null;
let rev = 0;
const listeners = new Set();
let timer = null;
let lastBackupDay = null;
let dbDirty = false, dbTimer = null, dbChain = Promise.resolve();
export const dbInfo = { on: db.enabled(), ok: null, lastSave: null, error: null, restored: false };

function copySeedPhotos() {
  try {
    for (const f of fs.readdirSync(SEED_PHOTOS)) { const to = path.join(PHOTO_DIR, f); if (!fs.existsSync(to)) fs.copyFileSync(path.join(SEED_PHOTOS, f), to); }
  } catch (e) { console.error("Rasmlar ko‘chirilmadi:", e.message); }
}
function fresh() { const s = baseState(); if (process.env.DEMO !== "0") seedDemo(s); return s; }

export async function load() {
  fs.mkdirSync(PHOTO_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  copySeedPhotos();
  if (db.enabled()) {
    // Baza bor: holat faqat bazadan olinadi. Ulanib bo'lmasa — kutamiz va qayta urinamiz,
    // aks holda bo'sh holat bilan ishga tushib, bazadagi ma'lumot ustidan yozib yuborardik.
    for (let i = 1; ; i++) {
      try {
        await db.init();
        const raw = await db.getKey("state");
        if (raw) {
          S = JSON.parse(raw);
          S.photoData = {};
          for (const r of await db.getPrefix("photo:")) S.photoData[r.k.slice(6)] = r.v;
          dbInfo.restored = true;
          console.log("🗄  Holat bazadan tiklandi");
        } else {
          S = fresh();
          console.log("🗄  Baza bo‘sh — yangi holat yaratildi");
          dbDirty = true; scheduleDb(true);
        }
        dbInfo.ok = true;
        break;
      } catch (e) {
        dbInfo.ok = false; dbInfo.error = e.message;
        console.error(`Bazaga ulanib bo‘lmadi (${i}-urinish):`, e.message);
        if (i >= 20) throw new Error("Baza ishlamayapti: " + e.message);
        await new Promise((r) => setTimeout(r, Math.min(30000, 2000 * i)));
      }
    }
  } else {
    try { S = JSON.parse(fs.readFileSync(FILE, "utf8")); }
    catch (e) {
      if (fs.existsSync(FILE)) { fs.copyFileSync(FILE, FILE + ".broken-" + Date.now()); console.error("state.json o‘qilmadi, nusxasi saqlandi:", e.message); }
      S = fresh();
    }
  }
  migrate(S);
  saveFile();
  return S;
}

export function get() { return S; }
export function getRev() { return rev; }

function saveFile() {
  clearTimeout(timer); timer = null;
  try {
    const tmp = FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(S));
    fs.renameSync(tmp, FILE);
    const day = new Date(sod(now())).toISOString().slice(0, 10);
    if (day !== lastBackupDay) {
      lastBackupDay = day;
      const b = path.join(BACKUP_DIR, `state-${day}.json`);
      if (!fs.existsSync(b)) fs.copyFileSync(FILE, b);
      for (const f of fs.readdirSync(BACKUP_DIR)) { const m = /state-(\d{4}-\d{2}-\d{2})\.json/.exec(f); if (m && Date.now() - new Date(m[1]).getTime() > 31 * 864e5) fs.rmSync(path.join(BACKUP_DIR, f), { force: true }); }
    }
  } catch (e) { console.error("Diskka yozilmadi:", e.message); }
}

function stateJson() { const { photoData, ...rest } = S; return JSON.stringify(rest); }
function saveDb() {
  if (!db.enabled() || !S) return dbChain;
  clearTimeout(dbTimer); dbTimer = null;
  if (!dbDirty) return dbChain;
  dbDirty = false;
  const json = stateJson();
  dbChain = dbChain.then(async () => {
    try { await db.setKey("state", json); dbInfo.ok = true; dbInfo.lastSave = now(); dbInfo.error = null; }
    catch (e) { dbInfo.ok = false; dbInfo.error = e.message; dbDirty = true; console.error("Bazaga yozilmadi:", e.message); scheduleDb(true, 30000); }
  });
  return dbChain;
}
function scheduleDb(critical, ms) {
  if (!db.enabled()) return;
  const wait = ms ?? (critical ? DB_CRITICAL_MS : DB_PERIOD_MS);
  if (dbTimer && !critical) return; // davriy saqlash allaqachon rejalashtirilgan
  clearTimeout(dbTimer);
  dbTimer = setTimeout(saveDb, wait);
}
let critNext = false;
/** Joriy o'zgarishni tezda bazaga yozish kerakligini bildiradi (to'lov, sozlama, xodim) */
export function critical() { critNext = true; }

export async function flush() {
  if (!S) return;
  saveFile();
  dbDirty = dbDirty || db.enabled();
  await saveDb();
}

export function mutate(fn, opts) {
  critNext = !!opts?.critical;
  const r = fn(S);
  rev++;
  if (!timer) timer = setTimeout(saveFile, 1000);
  if (db.enabled()) { dbDirty = true; scheduleDb(critNext); }
  critNext = false;
  for (const l of listeners) { try { l(rev); } catch (e) { console.error(e); } }
  return r;
}
export function onChange(f) { listeners.add(f); return () => listeners.delete(f); }

export async function savePhoto(mid, dataUrl) {
  S.photoData = S.photoData || {};
  S.photoData[mid] = dataUrl;
  if (db.enabled()) { try { await db.setKey("photo:" + mid, dataUrl); } catch (e) { console.error("Rasm bazaga yozilmadi:", e.message); } }
}
export async function deletePhoto(mid) {
  if (S.photoData) delete S.photoData[mid];
  if (db.enabled()) { try { await db.delKey("photo:" + mid); } catch (e) {} }
}

// 60 kundan eski savdolarni arxivga ko'chiramiz (holat yengil qoladi)
export function archiveOld() {
  const cutoff = sod(now()) - 60 * 864e5;
  const old = S.sales.filter((x) => x.closed < cutoff);
  if (!old.length) return;
  try { fs.appendFileSync(ARCHIVE, old.map((x) => JSON.stringify(x)).join("\n") + "\n"); } catch (e) {}
  if (db.enabled()) {
    const day = new Date().toISOString().slice(0, 10);
    db.setKey("archive:" + day + ":" + Date.now(), JSON.stringify(old)).catch((e) => console.error("Arxiv bazaga yozilmadi:", e.message));
  }
  mutate((s) => { s.sales = s.sales.filter((x) => x.closed >= cutoff); });
}
