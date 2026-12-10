import { useEffect, useRef, useState, useCallback } from "react";

export const num = (n) => Math.round(n || 0).toLocaleString("ru-RU").replace(/ /g, " ");
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const avg = (a) => (a.length ? sum(a) / a.length : 0);
export const fmt = (n) => num(n) + " soʻm";
export const pad = (n) => String(n).padStart(2, "0");
export const hhmm = (t) => { const d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
export const dur = (ms) => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} soat ${m % 60} daq` : `${m}:${pad(s % 60)}`; };
export const mins = (ms) => { const m = Math.floor(Math.max(0, ms) / 60000); return m < 1 ? "hozir" : m < 60 ? `${m} daq` : `${Math.floor(m / 60)} soat ${m % 60} daq`; };
export const cx = (...a) => a.filter(Boolean).join(" ");
export const sod = (t) => { const d = new Date(t); d.setHours(5, 0, 0, 0); if (t < d.getTime()) d.setDate(d.getDate() - 1); return d.getTime(); };
export const live = (o) => o.items.filter((i) => !i.out);
export const PAYS = { naqd: "Naqd", karta: "Karta", click: "Click", payme: "Payme" };
export const PAY_FULL = { naqd: "Naqd pul", karta: "Uzcard / Humo", click: "Click", payme: "Payme" };
export const WD = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
export const MON = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
export const photoUrl = (m) => (m && m.photo ? `/photos/${m.id}.webp?v=${m.photo}` : null);

export function defSel(m) { return m.opts.map((g) => (g.type === "one" ? g.def ?? 0 : [])); }
export function unitPrice(m, sel) { let p = m.price; m.opts.forEach((g, i) => { if (g.type === "one") p += g.c[sel[i]][1]; else (sel[i] || []).forEach((j) => (p += g.c[j][1])); }); return Math.max(0, p); }
export function selLabels(m, sel) { const out = []; m.opts.forEach((g, i) => { if (g.type === "one") { if (sel[i] !== (g.def ?? 0) || g.show) out.push(g.c[sel[i]][0]); } else (sel[i] || []).forEach((j) => out.push("+ " + g.c[j][0])); }); return out; }
export function billOf(orders, svcPct) {
  const sub = sum(orders.flatMap((o) => live(o).map((i) => i.qty * i.unit)));
  const zal = sum(orders.filter((o) => o.mode !== "olib").flatMap((o) => live(o).map((i) => i.qty * i.unit)));
  const svc = Math.round((zal * (svcPct || 0)) / 100 / 100) * 100;
  return { sub, svc, total: sub + svc };
}

export async function api(path, { body, token } = {}) {
  let r;
  try {
    r = await fetch(path, { method: body !== undefined ? "POST" : "GET", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) { throw new Error("Internet aloqasi yoʻq. Qayta urinib koʻring"); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j.error || "Xatolik yuz berdi"); e.status = r.status; throw e; }
  return j;
}

export const session = (role) => ({
  get() { try { return JSON.parse(localStorage.getItem("ss_auth_" + role)); } catch (e) { return null; } },
  set(v) { try { localStorage.setItem("ss_auth_" + role, JSON.stringify(v)); } catch (e) {} },
  clear() { try { localStorage.removeItem("ss_auth_" + role); } catch (e) {} },
});

/* Server bilan jonli aloqa (SSE). Uzilsa o'zi qayta ulanadi. */
/* Jonli ma'lumot: SSE (darhol yangilanish) + zaxira so'rov.
   Ba'zi tarmoqlarda (provayder/antivirus) SSE oqimi bloklanadi yoki ushlab qolinadi —
   shunda sahifa abadiy aylanib qolmasligi uchun har 3 soniyada oddiy so'rov bilan yangilaymiz. */
export function useLive(url) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("connecting");
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!url) return;
    let es, stop = false, t, lastSse = 0, lastOk = 0, polling = false;
    const snap = url.includes("/api/staff/events") ? url.replace("/api/staff/events", "/api/staff/state") : url.replace(/\/events(\?|$)/, "$1");
    const got = (d) => { if (stop) return; setData(d); setError(null); };
    const poll = async () => {
      if (polling || stop) return; polling = true;
      try {
        const r = await fetch(snap, { cache: "no-store" });
        if (r.status === 401) { stop = true; es && es.close(); setStatus("logout"); return; }
        const j = await r.json();
        if (!r.ok) { setError(j.error || "Xatolik"); } else { got(j); lastOk = Date.now(); setStatus("online"); }
      } catch (e) {} finally { polling = false; }
    };
    const open = () => {
      try { es && es.close(); } catch (e) {}
      es = new EventSource(url);
      es.addEventListener("state", (e) => { lastSse = Date.now(); got(JSON.parse(e.data)); });
      es.addEventListener("ping", () => { lastSse = Date.now(); });
      es.addEventListener("fail", (e) => { lastSse = Date.now(); try { setError(JSON.parse(e.data).error); } catch (_) {} });
      es.addEventListener("logout", () => { stop = true; es.close(); setStatus("logout"); });
      es.onerror = () => { if (stop) return; es.close(); clearTimeout(t); t = setTimeout(open, 3000); };
    };
    poll(); open();
    // SSE 30 soniya jim bo'lsa — har 3 soniyada oddiy so'rov
    const iv = setInterval(() => {
      if (stop) return;
      const now = Date.now(); const sseAlive = now - lastSse < 30000;
      if (!sseAlive) poll();
      if (now - lastSse > 75000 && es && es.readyState !== 2) open(); // osilib qolgan oqimni qayta ochish
      setStatus(sseAlive || now - lastOk < 10000 ? "online" : "offline");
    }, 3000);
    const onVis = () => { if (document.visibilityState === "visible" && !stop) { poll(); if (!es || es.readyState === 2 || Date.now() - lastSse > 30000) open(); } };
    document.addEventListener("visibilitychange", onVis);
    return () => { stop = true; clearTimeout(t); clearInterval(iv); es && es.close(); document.removeEventListener("visibilitychange", onVis); };
  }, [url]);
  return { data, status, error };
}

export function useNow(ms = 1000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), ms); return () => clearInterval(i); }, [ms]);
  return t;
}

/* Ekran o'chib qolmasligi uchun (oshxona/ofitsiant/kassa) */
export function useWakeLock(on = true) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock = null;
    const req = async () => { try { lock = await navigator.wakeLock.request("screen"); } catch (e) {} };
    req();
    const vis = () => document.visibilityState === "visible" && req();
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); lock && lock.release().catch(() => {}); };
  }, [on]);
}

/* Ovoz */
let ACTX = null;
export function audioReady() { return !!ACTX && ACTX.state === "running"; }
export function unlockAudio() {
  try { if (!ACTX) ACTX = new (window.AudioContext || window.webkitAudioContext)(); if (ACTX.state === "suspended") ACTX.resume(); } catch (e) {}
  setTimeout(() => window.dispatchEvent(new Event("audio-state")), 100);
  return true;
}
export function chime(kind = "order") {
  if (!audioReady()) return;
  const seq = kind === "call" ? [988, 1319, 988, 1319] : kind === "ready" ? [784, 988, 1175] : [659, 880, 1047];
  try {
    seq.forEach((f, i) => {
      const o = ACTX.createOscillator(), g = ACTX.createGain();
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(ACTX.destination);
      const st = ACTX.currentTime + i * 0.17;
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.45, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.32);
      o.start(st); o.stop(st + 0.34);
    });
  } catch (e) {}
}
export function useAudioReady() {
  const [ok, setOk] = useState(audioReady());
  useEffect(() => { const f = () => setOk(audioReady()); window.addEventListener("audio-state", f); const i = setInterval(f, 3000); return () => { window.removeEventListener("audio-state", f); clearInterval(i); }; }, []);
  return ok;
}
export function useStable(fn) { const r = useRef(fn); r.current = fn; return useCallback((...a) => r.current(...a), []); }
