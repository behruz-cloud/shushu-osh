/* Uch til: uz (lotin, asl matn), kr (oʻzbekcha kirill — avtomatik oʻgiriladi), ru (ruscha lugʻat).
   Butun sahifadagi matnlar kuzatib boriladi: React yangi matn chiqarsa, u darhol tarjima qilinadi.
   Tarjima qilinmasligi kerak boʻlgan joylarga translate="no" qoʻyiladi. */
import { RU, RU_RULES } from "./i18n-ru.js";

export const LANGS = [["uz", "Oʻz"], ["kr", "Ўз"], ["ru", "Ру"]];
const KEY = "ss_lang";
let lang = (() => { try { const v = localStorage.getItem(KEY); return LANGS.some(([k]) => k === v) ? v : "uz"; } catch (e) { return "uz"; } })();
const subs = new Set();
export const getLang = () => lang;
export function setLang(v) {
  if (v === lang) return; lang = v;
  try { localStorage.setItem(KEY, v); } catch (e) {}
  document.documentElement.lang = v === "ru" ? "ru" : v === "kr" ? "uz-Cyrl" : "uz";
  retranslateAll();
  subs.forEach((f) => f(v));
}
export const onLang = (f) => { subs.add(f); return () => subs.delete(f); };

/* ---------------- Lotin → Kirill ---------------- */
const KEEP = /^(Click|Payme|Uzcard|Humo|Excel|QR|NFC|PIN|Telegram|Neon|Render|SHUSHU|OSH|Shu Shu Osh|ID|SMS|Wi-Fi|OK|Enter)$/;
const WORDS = [ // eng koʻp uchraydigan oʻzlashma soʻzlar
  [/ofitsiant/gi, "официант"], [/aksiya/gi, "акция"], [/porsiya/gi, "порция"], [/stansiya/gi, "станция"], [/restoran/gi, "ресторан"],
  [/kompot/gi, "компот"], [/menyu/gi, "меню"], [/sessiya/gi, "сессия"], [/admin/gi, "админ"], [/parol/gi, "парол"],
];
const APO = "[ʻ‘’'`ʼ]";
const L = { a: "а", b: "б", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", z: "з", c: "к", w: "в" };
const VOW = /[aeiouаеиоуўэяёю]/i;
function cyrWord(w) {
  if (KEEP.test(w) || /^https?:|@|\.(uz|com|ru)\b/i.test(w)) return w;
  const allUp = w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
  const s = w.toLowerCase(); let out = "";
  const put = (piece, i) => { const up = w[i] !== s[i]; out += up ? (allUp ? piece.toUpperCase() : piece[0].toUpperCase() + piece.slice(1)) : piece; };
  const isApo = (ch) => /[ʻ‘’'`ʼ]/.test(ch || "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i], nx = s[i + 1] || "";
    if ((c === "o" || c === "g") && isApo(nx)) { put(c === "o" ? "ў" : "ғ", i); i++; continue; }
    if (c === "s" && nx === "h") { put("ш", i); i++; continue; }
    if (c === "c" && nx === "h") { put("ч", i); i++; continue; }
    if (c === "t" && nx === "s" && i > 0) { put("ц", i); i++; continue; }
    if (c === "y") {
      if (nx === "o" && isApo(s[i + 2])) { put("й", i); continue; }
      const map = { a: "я", o: "ё", u: "ю", e: "е" };
      if (map[nx]) { put(map[nx], i); i++; continue; }
      put("й", i); continue;
    }
    if (c === "e") { const prev = out.slice(-1); put(!prev || !/[а-яўғқҳё]/i.test(prev) || VOW.test(prev) ? "э" : "е", i); continue; }
    if (isApo(c)) { out += i > 0 && /[a-z]/.test(s[i - 1]) && /[a-z]/.test(nx) ? "ъ" : c; continue; }
    if (L[c]) { put(L[c], i); continue; }
    out += w[i];
  }
  return out;
}
export function toCyr(text) {
  if (!/[a-z]/i.test(text)) return text;
  let t = text;
  for (const [re, to] of WORDS) t = t.replace(re, (m) => (m[0] === m[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to));
  return t.replace(/https?:\/\/\S+|[A-Za-zʻ‘’'`ʼ]+/g, (w) => (/^https?:/.test(w) ? w : cyrWord(w)));
}

/* ---------------- Ruscha ---------------- */
let DYN = {}; // menyudan keladigan ruscha nomlar (admin kiritgan)
export function addRu(map) { let ch = false; for (const k in map) if (map[k] && DYN[k] !== map[k]) { DYN[k] = map[k]; ch = true; } if (ch && lang === "ru") retranslateAll(); }
const norm = (s) => s.replace(/[ʻ‘’`ʼ]/g, "ʻ").replace(/'/g, "ʻ");
const RUN = {}; for (const k in RU) RUN[norm(k)] = RU[k];
function ruCore(core, depth = 0) {
  const n = norm(core);
  let r = DYN[core] ?? DYN[n] ?? RUN[n];
  if (r != null) return r;
  for (const [re, f] of RU_RULES) { const mm = re.exec(n); if (mm) { r = typeof f === "function" ? f(...mm.slice(1)) : n.replace(re, f); if (r != null && r !== n) return r; } }
  if (depth > 2) return null;
  // Tarkibiy matn: "Deraza oldi · Sardor", "2× Non, 1× Osh", "— izoh", "+ Qaymoq"
  const pre = /^([·—•+\-]\s+)(.+)$/.exec(n);
  if (pre) { const x = ruCore(pre[2], depth + 1); return x == null ? null : pre[1] + x; }
  for (const sep of [" · ", ", ", " — ", ": "]) {
    if (!n.includes(sep)) continue;
    const parts = n.split(sep); let changed = false;
    const out = parts.map((p) => { if (!/[a-zʻ]/i.test(p)) return p; const x = ruCore(p, depth + 1); if (x != null && x !== p) { changed = true; return x; } return p; });
    if (changed) return out.join(sep);
  }
  return null;
}
export function toRu(text) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text); const core = m[2];
  if (!core || !/[a-zʻ‘’']/i.test(core)) return text;
  if (/^(https?:\/\/|localhost|[\w.-]+\.(uz|com|ru|dev|app)\b|@)/i.test(core) || /^[\w-]+_bot$/.test(core)) return text;
  const r = ruCore(core);
  return r == null ? text : m[1] + r + m[3];
}
export function tr(text) { if (lang === "uz" || text == null) return text; return lang === "kr" ? toCyr(String(text)) : toRu(String(text)); }
/* Kod ichida qoʻlda tarjima kerak boʻlganda (masalan Excel, document.title) */
export const t = tr;

/* ---------------- DOM kuzatuvchi ---------------- */
const ORIG = new WeakMap(); const OUT = new WeakMap();
const ATTRS = ["placeholder", "aria-label", "title"];
const skip = (el) => !el || el.closest?.('[translate="no"],script,style,textarea,code,pre,[contenteditable="true"]');
const skipA = (el) => !el || el.closest?.('[translate="no"],script,style');
function doText(node) {
  const cur = node.nodeValue;
  if (OUT.get(node) === cur) return; // oʻzimiz yozgan
  ORIG.set(node, cur);
  const out = lang === "uz" ? cur : tr(cur);
  OUT.set(node, out);
  if (out !== cur) node.nodeValue = out;
}
function doAttrs(el) {
  if (skipA(el)) return;
  for (const a of ATTRS) {
    if (!el.hasAttribute?.(a)) continue;
    const cur = el.getAttribute(a); const key = "__o_" + a, keyOut = "__t_" + a;
    if (el[keyOut] === cur) continue;
    el[key] = cur; const out = lang === "uz" ? cur : tr(cur); el[keyOut] = out;
    if (out !== cur) el.setAttribute(a, out);
  }
}
function walk(root) {
  if (root.nodeType === 3) { if (!skip(root.parentElement)) doText(root); return; }
  if (root.nodeType !== 1) return;
  doAttrs(root);
  if (skip(root)) { root.querySelectorAll?.("textarea,input").forEach(doAttrs); return; }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && skip(n) ? (n.nodeName === "TEXTAREA" && doAttrs(n), NodeFilter.FILTER_REJECT) : NodeFilter.FILTER_ACCEPT) });
  let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
}
function retranslateAll() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) {
      if (skip(n.parentElement)) continue;
      const o = ORIG.get(n) ?? n.nodeValue; ORIG.set(n, o); const out = lang === "uz" ? o : tr(o); OUT.set(n, out); if (n.nodeValue !== out) n.nodeValue = out;
    } else if (!skipA(n)) {
      for (const a of ATTRS) { if (!n.hasAttribute(a)) continue; const o = n["__o_" + a] ?? n.getAttribute(a); n["__o_" + a] = o; const out = lang === "uz" ? o : tr(o); n["__t_" + a] = out; if (n.getAttribute(a) !== out) n.setAttribute(a, out); }
    }
  }
  titleFix();
}
let titleOrig = null, titleOut = null;
function titleFix() { const cur = document.title; if (cur !== titleOut) titleOrig = cur; titleOut = lang === "uz" ? titleOrig : tr(titleOrig); if (document.title !== titleOut) document.title = titleOut; }

export function startI18n() {
  document.documentElement.lang = lang === "ru" ? "ru" : lang === "kr" ? "uz-Cyrl" : "uz";
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") { if (!skip(m.target.parentElement)) doText(m.target); }
      else if (m.type === "childList") { if (m.target.nodeName === "TITLE") { titleFix(); continue; } m.addedNodes.forEach((n) => walk(n)); }
      else if (m.type === "attributes") doAttrs(m.target);
    }
  });
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  const title = document.querySelector("title"); if (title) mo.observe(title, { childList: true, characterData: true, subtree: true });
  walk(document.body); titleFix();
}
