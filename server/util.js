import crypto from "node:crypto";

export const now = () => Date.now();
export const uid = () => crypto.randomBytes(6).toString("base64url");
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const avg = (a) => (a.length ? sum(a) / a.length : 0);
export const pad = (n) => String(n).padStart(2, "0");
export const hhmm = (t) => { const d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
export const num = (n) => Math.round(n).toLocaleString("ru-RU").replace(/ /g, " ");
export const fmt = (n) => num(n) + " so‘m";
export const rnd = (n) => Math.floor(Math.random() * n);

// Ish kuni (smena) soat 05:00 da boshlanadi
export function sod(t) {
  const d = new Date(t);
  d.setHours(5, 0, 0, 0);
  if (t < d.getTime()) d.setDate(d.getDate() - 1);
  return d.getTime();
}

const ALPH = "abcdefghjkmnpqrstuvwxyz23456789";
export function code(len = 6) {
  const b = crypto.randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += ALPH[b[i] % ALPH.length];
  return s;
}
// Doimiy kod: server qayta ishga tushsa ham bir xil (QR va NFC stikerlar buzilmasligi uchun)
export function stableCode(key, len = 6) {
  const secret = process.env.TABLE_SECRET || "shushu-osh-qr-v1";
  const h = crypto.createHmac("sha256", secret).update(String(key)).digest();
  let s = "";
  for (let i = 0; i < len; i++) s += ALPH[h[i] % ALPH.length];
  return s;
}
export const digits = (len = 4) => { let s = ""; const b = crypto.randomBytes(len); for (let i = 0; i < len; i++) s += String(b[i] % 10); return s; };

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(pw), salt, 32).toString("hex");
  return { salt, hash };
}
export function checkPassword(pw, rec) {
  if (!rec || !rec.salt) return false;
  const h = crypto.scryptSync(String(pw), rec.salt, 32);
  const want = Buffer.from(rec.hash, "hex");
  return want.length === h.length && crypto.timingSafeEqual(h, want);
}
export const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

/* Telefon raqamni yagona ko'rinishga keltirish: 998XXXXXXXXX (bo'lmasa — "") */
export function normPhone(v) {
  const d = String(v || "").replace(/\D/g, "");
  if (d.length === 9) return "998" + d;
  if (d.length === 12 && d.startsWith("998")) return d;
  return d.length >= 9 ? d : "";
}
export const samePhone = (a, b) => { const x = normPhone(a), y = normPhone(b); return !!x && !!y && x.slice(-9) === y.slice(-9); };
export const prettyPhone = (v) => { const d = normPhone(v); return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : d ? "+" + d : ""; };
