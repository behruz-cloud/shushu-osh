import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { baseState, seedDemo } from "./seed.js";
import { now, sod } from "./util.js";

export const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
export const PHOTO_DIR = path.join(DATA_DIR, "photos");
const FILE = path.join(DATA_DIR, "state.json");
const BACKUP_DIR = path.join(DATA_DIR, "backup");
const ARCHIVE = path.join(DATA_DIR, "sales-archive.jsonl");

let S = null;
let rev = 0;
const listeners = new Set();
let timer = null;
let lastBackupDay = null;

export function load() {
  fs.mkdirSync(PHOTO_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  try {
    S = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch (e) {
    if (fs.existsSync(FILE)) {
      // buzilgan faylni saqlab qo'yamiz, ustidan yozmaymiz
      fs.copyFileSync(FILE, FILE + ".broken-" + Date.now());
      console.error("state.json o‘qilmadi, nusxasi saqlandi:", e.message);
    }
    S = baseState();
    if (process.env.DEMO !== "0") seedDemo(S);
    // namunaviy rasmlarni ko'chirish
    const seedDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "seed", "photos");
    try { for (const f of fs.readdirSync(seedDir)) fs.copyFileSync(path.join(seedDir, f), path.join(PHOTO_DIR, f)); } catch (e) { console.error("Rasmlar ko‘chirilmadi:", e.message); }
    saveNow();
  }
  return S;
}

export function get() { return S; }
export function getRev() { return rev; }

function saveNow() {
  clearTimeout(timer); timer = null;
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(S));
  fs.renameSync(tmp, FILE);
  const day = new Date(sod(now())).toISOString().slice(0, 10);
  if (day !== lastBackupDay) {
    lastBackupDay = day;
    const b = path.join(BACKUP_DIR, `state-${day}.json`);
    if (!fs.existsSync(b)) fs.copyFileSync(FILE, b);
    // 30 kundan eski zaxiralarni o'chiramiz
    for (const f of fs.readdirSync(BACKUP_DIR)) { const m = /state-(\d{4}-\d{2}-\d{2})\.json/.exec(f); if (m && Date.now() - new Date(m[1]).getTime() > 31 * 864e5) fs.rmSync(path.join(BACKUP_DIR, f), { force: true }); }
  }
}
export function flush() { if (S) saveNow(); }

export function mutate(fn) {
  const r = fn(S);
  rev++;
  if (!timer) timer = setTimeout(saveNow, 150);
  for (const l of listeners) { try { l(rev); } catch (e) { console.error(e); } }
  return r;
}
export function onChange(f) { listeners.add(f); return () => listeners.delete(f); }

// 60 kundan eski savdolarni arxiv fayliga ko'chiramiz (state.json yengil qoladi)
export function archiveOld() {
  const cutoff = sod(now()) - 60 * 864e5;
  const old = S.sales.filter((x) => x.closed < cutoff);
  if (!old.length) return;
  fs.appendFileSync(ARCHIVE, old.map((x) => JSON.stringify(x)).join("\n") + "\n");
  mutate((s) => { s.sales = s.sales.filter((x) => x.closed >= cutoff); });
}
