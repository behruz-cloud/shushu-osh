import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, animate, AnimatePresence } from "framer-motion";
import { CalendarDays, Clock, Download, Printer, Star, TrendingUp, Receipt, Timer, BellRing, Users, Wallet, Percent, ChevronRight, LogIn, LogOut as LogOutIc, UtensilsCrossed, Award, Loader2 } from "lucide-react";
import { api, num, fmt, cx, sum, avg, sod, hhmm, PAY_FULL, PAYS, WD, MON } from "./lib.js";
import { Segmented, Badge, inputCls, toast, EASE, SOFT } from "./ui.jsx";

/* ====================== Umumiy yordamchilar ====================== */
export function CountUp({ value, format = num, duration = 1.1, className = "" }) {
  const [v, setV] = useState(0); const prev = useRef(0);
  useEffect(() => { const c = animate(prev.current, value || 0, { duration, ease: EASE, onUpdate: setV }); prev.current = value || 0; return () => c.stop(); }, [value]);
  return <span className={cx("tnum", className)}>{format(v)}</span>;
}
const dec1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
const dur = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} soat ${m % 60} daq` : `${m} daq`; };
const dstr = (t) => new Date(t).toLocaleDateString("ru-RU");
const dayLabel = (t) => { const d = new Date(t); return `${d.getDate()}-${MON[d.getMonth()].slice(0, 3)}`; };
const isoDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const endDay = (rep) => dstr(sod(Math.min(rep.to, Date.now())));
const fromIso = (s) => { const [y, m, d] = s.split("-").map(Number); const x = new Date(y, m - 1, d, 5, 0, 0, 0); return x.getTime(); };

export const Panel = ({ title, sub, right, children, className = "", delay = 0 }) => (
  <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay }} className={cx("rounded-[24px] bg-white shadow-soft p-5", className)}>
    {(title || right) && <div className="flex items-start gap-3 mb-4"><div className="flex-1 min-w-0"><h3 className="font-bold text-[16px] tracking-tight">{title}</h3>{sub && <p className="text-[13px] text-stone-500 mt-0.5">{sub}</p>}</div>{right}</div>}
    {children}
  </motion.section>
);

export function KpiCard({ icon: Ic, label, n, format = num, text, sub, tone = "stone", delay = 0 }) {
  const t = { stone: "bg-stone-100 text-stone-700", red: "bg-brand-50 text-brand", green: "bg-green-50 text-green-700", amber: "bg-amber-50 text-amber-700", blue: "bg-blue-50 text-blue-700", violet: "bg-violet-50 text-violet-700" }[tone];
  return (
    <motion.div initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...SOFT, delay }} whileHover={{ y: -3 }} className="rounded-[24px] bg-white shadow-soft p-5 relative overflow-hidden">
      <div className="flex items-center gap-2.5"><span className={cx("w-9 h-9 rounded-full grid place-items-center", t)}><Ic size={17} /></span><span className="text-[13px] text-stone-500 leading-tight">{label}</span></div>
      <div className="text-[26px] font-bold tracking-tight mt-3 leading-none flex flex-wrap items-baseline gap-x-1.5 gap-y-1"><span className="whitespace-nowrap">{text != null ? text : <CountUp value={n} format={format === fmt ? num : format} />}</span>{format === fmt && text == null && <span className="text-[14px] font-semibold text-stone-500">soʻm</span>}</div>
      {sub && <div className="text-[12.5px] text-stone-500 mt-1.5">{sub}</div>}
    </motion.div>
  );
}

/* O'sib chiqadigan ustunli grafik */
export function Bars({ data, height = 200, color = "bg-stone-900", hi, format = num, labelEvery = 1 }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  return (
    <div>
      <div className="flex items-end gap-[3px] sm:gap-1.5" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.k} className="flex-1 h-full flex items-end group relative">
            <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(d.v ? 2 : 0, (d.v / max) * 100)}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.15 + i * 0.025 }}
              className={cx("w-full max-w-[72px] mx-auto rounded-t-[8px]", d.k === hi ? "bg-brand" : color, "group-hover:opacity-80")} />
            <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 text-[11.5px] bg-stone-950 text-white rounded-lg px-2 py-1 tnum opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-10 transition-opacity">{d.label}: {format(d.v)}{d.sub ? ` · ${d.sub}` : ""}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-[3px] sm:gap-1.5 mt-2 border-t border-stone-100 pt-1.5">{data.map((d, i) => <span key={d.k} className="flex-1 text-center text-[10.5px] text-stone-500 tnum truncate">{i % labelEvery === 0 ? d.short ?? d.label : ""}</span>)}</div>
    </div>
  );
}
export function HBar({ label, value, max, right, color = "bg-stone-900", delay = 0 }) {
  return (
    <div className="py-1.5">
      <div className="flex justify-between gap-3 text-[14px]"><span className="font-medium truncate">{label}</span><span className="tnum text-stone-600 whitespace-nowrap">{right}</span></div>
      <div className="h-2 rounded-full bg-stone-100 mt-1.5 overflow-hidden"><motion.div className={cx("h-full rounded-full", color)} initial={{ width: 0 }} animate={{ width: `${(value / Math.max(1, max)) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay }} /></div>
    </div>
  );
}
export const Stars = ({ n, size = 14 }) => <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= n ? "fill-amber-400 text-amber-400" : "text-stone-300"} />)}</span>;

/* ====================== Davr tanlash ====================== */
const PRESETS = [["today", "Bugun"], ["yesterday", "Kecha"], ["7d", "7 kun"], ["30d", "30 kun"], ["month", "Shu oy"], ["custom", "Tanlash"]];
export function rangeOf(p, custom) {
  const d0 = sod(Date.now());
  if (p === "today") return [d0, Date.now()];
  if (p === "yesterday") return [d0 - 864e5, d0 - 1];
  if (p === "7d") return [d0 - 6 * 864e5, Date.now()];
  if (p === "30d") return [d0 - 29 * 864e5, Date.now()];
  if (p === "month") { const d = new Date(); return [new Date(d.getFullYear(), d.getMonth(), 1, 5).getTime(), Date.now()]; }
  return [fromIso(custom.from), fromIso(custom.to) + 864e5 - 1];
}
export function PeriodBar({ p, setP, custom, setCustom, hours, setHours, children }) {
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] bg-white shadow-soft p-3 flex flex-wrap items-center gap-2 print:hidden">
      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        {PRESETS.map(([k, l]) => (
          <button key={k} onClick={() => setP(k)} className={cx("relative h-10 px-4 rounded-full text-[14px] font-semibold whitespace-nowrap transition-colors", p === k ? "text-white" : "text-stone-600 hover:bg-stone-100")}>
            {p === k && <motion.span layoutId="period" className="absolute inset-0 rounded-full bg-stone-950" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            <span className="relative flex items-center gap-1.5">{k === "custom" && <CalendarDays size={15} />}{l}</span>
          </button>
        ))}
      </div>
      <AnimatePresence>{p === "custom" && (
        <motion.div initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }} className="flex items-center gap-1.5 overflow-hidden">
          <input type="date" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="h-10 rounded-full bg-stone-100 px-3 text-[14px] outline-none" />
          <span className="text-stone-400">—</span>
          <input type="date" value={custom.to} min={custom.from} max={isoDay(Date.now())} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="h-10 rounded-full bg-stone-100 px-3 text-[14px] outline-none" />
        </motion.div>
      )}</AnimatePresence>
      <div className="flex items-center gap-1.5 h-10 rounded-full bg-stone-100 pl-3 pr-1.5">
        <Clock size={15} className="text-stone-500" />
        <select value={hours[0]} onChange={(e) => setHours([+e.target.value, Math.max(+e.target.value + 1, hours[1])])} className="bg-transparent text-[14px] font-medium outline-none tnum">{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select>
        <span className="text-stone-400">—</span>
        <select value={hours[1]} onChange={(e) => setHours([Math.min(hours[0], +e.target.value - 1), +e.target.value])} className="bg-transparent text-[14px] font-medium outline-none tnum">{Array.from({ length: 24 }, (_, h) => h + 1).map((h) => <option key={h} value={h}>{h === 24 ? "24:00" : String(h).padStart(2, "0") + ":00"}</option>)}</select>
        {(hours[0] !== 0 || hours[1] !== 24) && <button onClick={() => setHours([0, 24])} className="h-7 px-2.5 rounded-full bg-white text-[12px] font-semibold">Butun kun</button>}
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
    </motion.div>
  );
}

function useReport(token, from, to) {
  const [rep, setRep] = useState(null); const [loading, setLoading] = useState(true);
  useEffect(() => {
    let dead = false; setLoading(true);
    const load = () => api(`/api/admin/report?from=${from}&to=${to}`, { token }).then((r) => { if (!dead) { setRep(r); setLoading(false); } }).catch((e) => { if (!dead) { toast(e.message, "error"); setLoading(false); } });
    load();
    const live = to >= Date.now() - 60000; const i = live ? setInterval(load, 30000) : null;
    return () => { dead = true; if (i) clearInterval(i); };
  }, [token, from, Math.floor(to / 60000)]);
  return [rep, loading];
}
const inHours = (t, [a, b]) => { const h = new Date(t).getHours(); return h >= a && h < b; };

/* Hisobot ma'lumotlarini hisoblash (filtrlar bilan) */
function crunch(rep, hours, waiterId) {
  if (!rep) return null;
  const sales = rep.sales.filter((x) => inHours(x.closed, hours) && (!waiterId || x.waiterId === waiterId));
  const reviews = rep.reviews.filter((r) => inHours(r.at, hours) && (!waiterId || r.waiterId === waiterId));
  const calls = rep.callLog.filter((c) => inHours(c.at, hours) && (!waiterId || c.staffId === waiterId));
  const rev = sum(sales.map((x) => x.total));
  const dishes = {}; sales.forEach((x) => x.items.forEach((i) => { dishes[i.mid] = dishes[i.mid] || { name: i.name, qty: 0, amt: 0 }; dishes[i.mid].qty += i.qty; dishes[i.mid].amt += i.amt; }));
  const pays = {}; sales.forEach((x) => (pays[x.pay] = (pays[x.pay] || 0) + x.total));
  const name = (id) => rep.staff.find((w) => w.id === id)?.name || "—";
  const waiters = rep.staff.map((w) => {
    const ws = sales.filter((x) => x.waiterId === w.id); const wr = reviews.filter((r) => r.waiterId === w.id); const wc = calls.filter((c) => c.staffId === w.id);
    return { ...w, checks: ws.length, rev: sum(ws.map((x) => x.total)), avg: ws.length ? sum(ws.map((x) => x.total)) / ws.length : 0, rating: wr.length ? avg(wr.map((r) => r.stars)) : null, nr: wr.length, calls: wc.length, callSec: wc.length ? avg(wc.map((c) => c.ms)) / 1000 : null };
  }).filter((w) => w.active || w.checks);
  return { sales, reviews, calls, rev, checks: sales.length, avg: sales.length ? rev / sales.length : 0, disc: sum(sales.map((x) => x.discount || 0)), rating: reviews.length ? avg(reviews.map((r) => r.stars)) : null, callSec: calls.length ? avg(calls.map((c) => c.ms)) / 1000 : null, dishes: Object.values(dishes).sort((a, b) => b.amt - a.amt), pays, waiters, name };
}
function series(rep, c, hours) {
  const days = Math.round((rep.to - rep.from) / 864e5);
  if (days <= 1) {
    const hs = []; for (let h = hours[0]; h < hours[1]; h++) hs.push(h);
    const used = hs.filter((h) => h >= 7 && h <= 23 || c.sales.some((x) => new Date(x.closed).getHours() === h));
    return { kind: "Soatlar boʻyicha", data: used.map((h) => { const xs = c.sales.filter((x) => new Date(x.closed).getHours() === h); return { k: h, label: `${String(h).padStart(2, "0")}:00`, short: h, v: sum(xs.map((x) => x.total)), sub: `${xs.length} chek` }; }) };
  }
  const out = []; for (let d = sod(rep.from); d <= rep.to; d += 864e5) { const xs = c.sales.filter((x) => sod(x.closed) === d); out.push({ k: d, label: `${dayLabel(d)}, ${WD[new Date(d).getDay()]}`, short: days > 14 ? new Date(d).getDate() : WD[new Date(d).getDay()], v: sum(xs.map((x) => x.total)), sub: `${xs.length} chek` }); }
  return { kind: "Kunlar boʻyicha", data: out };
}

/* ====================== Excel ====================== */
async function exportExcel({ rep, c, title, hours, waiterName }) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const period = `${dstr(rep.from)} — ${endDay(rep)}${hours[0] !== 0 || hours[1] !== 24 ? `, soat ${hours[0]}:00–${hours[1]}:00` : ""}`;
  const summary = [
    ["Shu Shu Osh — " + title], ["Davr", period], ...(waiterName ? [["Ofitsiant", waiterName]] : []), [],
    ["Tushum (soʻm)", c.rev], ["Cheklar soni", c.checks], ["Oʻrtacha chek (soʻm)", Math.round(c.avg)], ["Chegirmalar (soʻm)", c.disc],
    ["Mijozlar bahosi", c.rating ? +c.rating.toFixed(2) : "—"], ["Baholar soni", c.reviews.length], ["Chaqiruvga oʻrtacha javob (soniya)", c.callSec ? Math.round(c.callSec) : "—"], [],
    ["Toʻlov usuli", "Summa (soʻm)"], ...Object.keys(PAY_FULL).map((k) => [PAY_FULL[k], c.pays[k] || 0]),
  ];
  const ws0 = XLSX.utils.aoa_to_sheet(summary); ws0["!cols"] = [{ wch: 34 }, { wch: 26 }]; XLSX.utils.book_append_sheet(wb, ws0, "Umumiy");
  const checks = c.sales.map((x) => ({ "Sana": dstr(x.closed), "Vaqt": hhmm(x.closed), "Chek №": x.no, "Stol": x.table, "Zona": x.zone, "Ofitsiant": c.name(x.waiterId), "Kassir": x.cashier, "Toʻlov": PAYS[x.pay], "Taomlar": x.items.map((i) => `${i.qty}× ${i.name}`).join(", "), "Taomlar summasi": x.sub, "Xizmat haqi": x.svc, "Chegirma": x.discount || 0, "Jami": x.total }));
  const ws1 = XLSX.utils.json_to_sheet(checks); ws1["!cols"] = [10, 7, 8, 6, 14, 12, 10, 10, 60, 14, 11, 10, 12].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws1, "Cheklar");
  const ws2 = XLSX.utils.json_to_sheet(c.dishes.map((d, i) => ({ "№": i + 1, "Taom": d.name, "Soni": d.qty, "Summa (soʻm)": d.amt, "Ulushi, %": c.rev ? +((d.amt / c.rev) * 100).toFixed(1) : 0 }))); ws2["!cols"] = [{ wch: 5 }, { wch: 26 }, { wch: 8 }, { wch: 14 }, { wch: 10 }]; XLSX.utils.book_append_sheet(wb, ws2, "Taomlar");
  const ws3 = XLSX.utils.json_to_sheet(c.waiters.map((w) => ({ "Ofitsiant": w.name, "Cheklar": w.checks, "Tushum (soʻm)": w.rev, "Oʻrtacha chek": Math.round(w.avg), "Baho": w.rating ? +w.rating.toFixed(2) : "", "Baholar soni": w.nr, "Chaqiruvlar": w.calls, "Oʻrtacha javob (s)": w.callSec ? Math.round(w.callSec) : "" }))); ws3["!cols"] = [16, 9, 14, 13, 7, 12, 11, 16].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws3, "Ofitsiantlar");
  const ws4 = XLSX.utils.json_to_sheet(c.reviews.slice().reverse().map((r) => ({ "Sana": dstr(r.at), "Vaqt": hhmm(r.at), "Stol": r.table, "Ofitsiant": c.name(r.waiterId), "Baho": r.stars, "Fikr": r.text || "" })), { header: ["Sana", "Vaqt", "Stol", "Ofitsiant", "Baho", "Fikr"] }); ws4["!cols"] = [10, 7, 6, 14, 6, 60].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws4, "Baholar");
  XLSX.writeFile(wb, `shushu-osh-${title.toLowerCase().replace(/\s+/g, "-")}-${isoDay(rep.from)}_${isoDay(sod(Math.min(rep.to, Date.now())))}.xlsx`);
}
function ExportButtons({ onExcel, onPrint, busy }) {
  return (
    <>
      <button onClick={onExcel} disabled={busy} className="press h-10 px-4 rounded-full bg-green-600 text-white text-[14px] font-semibold flex items-center gap-2 whitespace-nowrap disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Excel</button>
      <button onClick={onPrint} className="press h-10 px-4 rounded-full bg-stone-100 hover:bg-stone-200 text-[14px] font-semibold flex items-center gap-2 whitespace-nowrap"><Printer size={16} /> Chop etish</button>
    </>
  );
}

/* Chop etish uchun ixcham varaq */
function PrintSheet({ rep, c, title, hours, waiterName }) {
  return (
    <div className="print-area print-only text-black text-[11px] leading-snug font-sans">
      <div className="text-[18px] font-bold">Shu Shu Osh — {title}</div>
      <div>{dstr(rep.from)} — {endDay(rep)}{hours[0] !== 0 || hours[1] !== 24 ? `, soat ${hours[0]}:00–${hours[1]}:00` : ""}{waiterName ? ` · ofitsiant: ${waiterName}` : ""} · chop etildi: {new Date().toLocaleString("ru-RU")}</div>
      <table className="w-full mt-3 border-collapse"><tbody>
        {[["Tushum", fmt(c.rev)], ["Cheklar", c.checks], ["Oʻrtacha chek", fmt(c.avg)], ["Chegirmalar", fmt(c.disc)], ["Baho", c.rating ? `${dec1(c.rating)} (${c.reviews.length} ta)` : "—"], ...Object.keys(PAY_FULL).map((k) => [PAY_FULL[k], fmt(c.pays[k] || 0)])].map(([a, b]) => <tr key={a}><td className="border border-black px-2 py-1 w-1/2">{a}</td><td className="border border-black px-2 py-1 font-bold">{b}</td></tr>)}
      </tbody></table>
      <div className="font-bold mt-3 mb-1">Ofitsiantlar</div>
      <table className="w-full border-collapse"><thead><tr>{["Ism", "Cheklar", "Tushum", "Oʻrt. chek", "Baho", "Javob (s)"].map((h) => <th key={h} className="border border-black px-1.5 py-0.5 text-left">{h}</th>)}</tr></thead>
        <tbody>{c.waiters.map((w) => <tr key={w.id}><td className="border border-black px-1.5">{w.name}</td><td className="border border-black px-1.5">{w.checks}</td><td className="border border-black px-1.5">{num(w.rev)}</td><td className="border border-black px-1.5">{num(w.avg)}</td><td className="border border-black px-1.5">{w.rating ? dec1(w.rating) : "—"}</td><td className="border border-black px-1.5">{w.callSec ? Math.round(w.callSec) : "—"}</td></tr>)}</tbody></table>
      <div className="font-bold mt-3 mb-1">Eng koʻp sotilgan taomlar</div>
      <table className="w-full border-collapse"><tbody>{c.dishes.slice(0, 15).map((d) => <tr key={d.name}><td className="border border-black px-1.5">{d.name}</td><td className="border border-black px-1.5">{d.qty} ta</td><td className="border border-black px-1.5">{num(d.amt)}</td></tr>)}</tbody></table>
      {c.reviews.length > 0 && <><div className="font-bold mt-3 mb-1">Mijozlar fikri</div>{c.reviews.slice().reverse().slice(0, 25).map((r) => <div key={r.id}>{dstr(r.at)} {hhmm(r.at)} · {r.table}-stol · {c.name(r.waiterId)} · {"★".repeat(r.stars)}{r.text ? ` — ${r.text}` : ""}</div>)}</>}
    </div>
  );
}

/* ====================== Hisobotlar sahifasi ====================== */
export function ReportsPage({ data, token, openStaff }) {
  const [p, setP] = useState("today");
  const [custom, setCustom] = useState(() => ({ from: isoDay(Date.now() - 6 * 864e5), to: isoDay(Date.now()) }));
  const [hours, setHours] = useState([0, 24]);
  const [waiter, setWaiter] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [xl, setXl] = useState(false);
  const [from, to] = rangeOf(p, custom);
  const [rep, loading] = useReport(token, from, to);
  const c = useMemo(() => crunch(rep, hours, waiter), [rep, hours, waiter]);
  if (!rep || !c) return <div className="py-24 grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;
  const s = series(rep, c, hours);
  const pTot = Math.max(1, sum(Object.values(c.pays)));
  const wName = waiter ? c.name(waiter) : "";
  const key = `${p}-${from}-${hours.join("-")}-${waiter}`;
  return (
    <div className="space-y-4">
      <PeriodBar p={p} setP={setP} custom={custom} setCustom={setCustom} hours={hours} setHours={setHours}>
        <select value={waiter} onChange={(e) => setWaiter(e.target.value)} className="h-10 rounded-full bg-stone-100 px-4 text-[14px] font-medium outline-none"><option value="">Barcha ofitsiantlar</option>{rep.staff.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
        <ExportButtons busy={xl} onExcel={async () => { setXl(true); try { await exportExcel({ rep, c, title: "Hisobot", hours, waiterName: wName }); toast("Excel fayl yuklab olindi", "ok"); } catch (e) { toast("Excel yaratilmadi: " + e.message, "error"); } finally { setXl(false); } }} onPrint={() => window.print()} />
      </PeriodBar>
      <div className="print:hidden space-y-4" key={key}>
        {loading && <div className="text-[13px] text-stone-500 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Yangilanmoqda…</div>}
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
          <KpiCard icon={TrendingUp} tone="red" label="Tushum" n={c.rev} format={fmt} delay={0} />
          <KpiCard icon={Receipt} tone="stone" label="Cheklar (mijozlar)" n={c.checks} delay={0.05} />
          <KpiCard icon={Wallet} tone="blue" label="Oʻrtacha chek" n={c.avg} format={fmt} delay={0.1} />
          <KpiCard icon={Percent} tone="amber" label="Chegirmalar" n={c.disc} format={fmt} delay={0.15} />
          <KpiCard icon={Star} tone="amber" label="Mijozlar bahosi" text={c.rating ? dec1(c.rating) : "—"} sub={`${c.reviews.length} ta baho`} delay={0.2} />
          <KpiCard icon={BellRing} tone="green" label="Chaqiruvga javob" text={c.callSec ? `${Math.round(c.callSec)} s` : "—"} sub={`${c.calls.length} ta chaqiruv`} delay={0.25} />
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Panel title={`Tushum — ${s.kind.toLowerCase()}`} sub={dstr(rep.from) === endDay(rep) ? dstr(rep.from) : `${dstr(rep.from)} — ${endDay(rep)}`} delay={0.1}>
            {c.checks ? <Bars data={s.data} format={fmt} labelEvery={s.data.length > 20 ? 2 : 1} hi={s.data.length && s.kind.startsWith("Soat") ? new Date().getHours() : sod(Date.now())} /> : <div className="py-16 text-center text-stone-400">Bu davrda savdo yoʻq</div>}
          </Panel>
          <Panel title="Toʻlov usullari" delay={0.15}>
            {Object.keys(PAY_FULL).map((k, i) => <HBar key={k} label={PAY_FULL[k]} value={c.pays[k] || 0} max={pTot} right={`${fmt(c.pays[k] || 0)} · ${Math.round(((c.pays[k] || 0) / pTot) * 100)}%`} color="bg-brand" delay={0.2 + i * 0.06} />)}
          </Panel>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Ofitsiantlar" sub="Bosing — batafsil faoliyati" delay={0.15}>
            <div className="space-y-1.5">
              {c.waiters.sort((a, b) => b.rev - a.rev).map((w, i) => (
                <motion.button key={w.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }} onClick={() => openStaff(w.id)} className="press w-full flex items-center gap-3 p-3 rounded-[18px] hover:bg-stone-50 text-left">
                  <span className="w-10 h-10 rounded-full bg-stone-950 text-white grid place-items-center font-bold shrink-0">{w.name[0]}</span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold">{w.name}</span><span className="block text-[12.5px] text-stone-500">{w.checks} chek · oʻrtacha {num(w.avg)} · {w.rating ? <>⭐ {dec1(w.rating)}</> : "baho yoʻq"}{w.callSec ? ` · javob ${Math.round(w.callSec)} s` : ""}</span></span>
                  <span className="text-right"><span className="block font-bold tnum">{num(w.rev)}</span><span className="block text-[12px] text-stone-500">soʻm</span></span>
                  <ChevronRight size={18} className="text-stone-300" />
                </motion.button>
              ))}
            </div>
          </Panel>
          <Panel title="Eng koʻp sotilgan taomlar" delay={0.2}>
            {c.dishes.length ? c.dishes.slice(0, 8).map((d, i) => <HBar key={d.name} label={d.name} value={d.amt} max={c.dishes[0].amt} right={`${d.qty} ta · ${num(d.amt)}`} delay={0.25 + i * 0.05} />) : <div className="text-stone-400 py-6">—</div>}
          </Panel>
        </div>
        <Panel title="Cheklar" sub={`${c.checks} ta${c.checks > 40 && !showAll ? " · oxirgi 40 tasi koʻrsatilmoqda" : ""}`} delay={0.2}>
          <div className="overflow-x-auto -mx-1"><table className="w-full text-[14px]">
            <thead><tr className="text-left text-[12.5px] text-stone-500 border-b border-stone-200"><th className="py-2 px-1 font-medium">Vaqt</th><th className="font-medium">Chek</th><th className="font-medium">Stol</th><th className="font-medium">Ofitsiant</th><th className="font-medium hidden md:table-cell">Taomlar</th><th className="font-medium">Toʻlov</th><th className="font-medium text-right px-1">Summa</th></tr></thead>
            <tbody>{c.sales.slice().reverse().slice(0, showAll ? 2000 : 40).map((x) => (
              <tr key={x.id} className="border-b border-stone-100 last:border-0 hover:bg-stone-50/70"><td className="py-2 px-1 tnum whitespace-nowrap">{Math.round((rep.to - rep.from) / 864e5) > 1 ? `${dayLabel(x.closed)} ` : ""}{hhmm(x.closed)}</td><td className="tnum">№{x.no}</td><td className="tnum">{x.table}</td><td>{c.name(x.waiterId)}</td><td className="hidden md:table-cell text-stone-600 max-w-[360px] truncate">{x.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td><td>{PAYS[x.pay]}</td><td className="text-right px-1 tnum font-semibold">{num(x.total)}</td></tr>
            ))}</tbody>
          </table></div>
          {c.checks > 40 && <button onClick={() => setShowAll(!showAll)} className="mt-3 h-10 px-4 rounded-full bg-stone-100 text-[14px] font-semibold">{showAll ? "Qisqartirish" : `Hammasini koʻrsatish (${c.checks})`}</button>}
        </Panel>
        <ReviewsPanel reviews={c.reviews} name={c.name} />
      </div>
      <PrintSheet rep={rep} c={c} title="Hisobot" hours={hours} waiterName={wName} />
    </div>
  );
}

function ReviewsPanel({ reviews, name, title = "Mijozlar fikri" }) {
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.stars === n).length }));
  return (
    <Panel title={title} sub={`${reviews.length} ta baho`} delay={0.25}>
      {reviews.length ? (
        <div className="grid gap-5 md:grid-cols-[220px_1fr]">
          <div>
            <div className="text-[44px] font-bold leading-none tracking-tight tnum">{dec1(avg(reviews.map((r) => r.stars)))}</div>
            <Stars n={Math.round(avg(reviews.map((r) => r.stars)))} size={18} />
            <div className="mt-3 space-y-1">{dist.map((d, i) => <div key={d.n} className="flex items-center gap-2 text-[12.5px]"><span className="w-3 tnum">{d.n}</span><div className="flex-1 h-2 rounded-full bg-stone-100 overflow-hidden"><motion.div className="h-full bg-amber-400 rounded-full" initial={{ width: 0 }} animate={{ width: `${(d.c / reviews.length) * 100}%` }} transition={{ duration: 0.8, delay: 0.3 + i * 0.05, ease: EASE }} /></div><span className="w-6 text-right tnum text-stone-500">{d.c}</span></div>)}</div>
          </div>
          <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
            {reviews.slice().reverse().map((r) => (
              <div key={r.id} className="rounded-[18px] bg-stone-50 px-4 py-3">
                <div className="flex items-center gap-2 flex-wrap"><Stars n={r.stars} /><span className="text-[12.5px] text-stone-500">{r.table}-stol · {name(r.waiterId)} · {dstr(r.at)} {hhmm(r.at)}</span></div>
                {r.text ? <div className="text-[14px] mt-1">{r.text}</div> : <div className="text-[13px] text-stone-400 mt-0.5">izohsiz</div>}
              </div>
            ))}
          </div>
        </div>
      ) : <div className="text-stone-400 py-6">Bu davrda baho yoʻq</div>}
    </Panel>
  );
}

/* ====================== Ofitsiantlar faoliyati ====================== */
function shiftsOf(log, staffId, from, to, onShiftNow) {
  const ev = log.filter((x) => x.staffId === staffId).sort((a, b) => a.at - b.at);
  const out = []; let cur = null;
  for (const e of ev) {
    if (e.on && !cur) cur = { start: e.at, end: null };
    else if (!e.on && cur) { cur.end = e.at; out.push(cur); cur = null; }
  }
  if (cur) out.push({ start: cur.start, end: onShiftNow ? null : null, open: true });
  return out.filter((x) => (x.end || Date.now()) >= from && x.start <= to);
}

export function TeamPage({ data, token, initial }) {
  const [p, setP] = useState("7d");
  const [custom, setCustom] = useState(() => ({ from: isoDay(Date.now() - 6 * 864e5), to: isoDay(Date.now()) }));
  const [hours, setHours] = useState([0, 24]);
  const [sel, setSel] = useState(initial || data.staff[0]?.id);
  const [xl, setXl] = useState(false);
  useEffect(() => { if (initial) setSel(initial); }, [initial]);
  const [from, to] = rangeOf(p, custom);
  const [rep] = useReport(token, from, to);
  const all = useMemo(() => crunch(rep, hours, ""), [rep, hours]);
  const c = useMemo(() => crunch(rep, hours, sel), [rep, hours, sel]);
  if (!rep || !c) return <div className="py-24 grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;
  const w = rep.staff.find((x) => x.id === sel) || rep.staff[0];
  const me = all.waiters.find((x) => x.id === w?.id) || {};
  const team = all.waiters.filter((x) => x.checks);
  const teamAvg = { checks: team.length ? avg(team.map((x) => x.checks)) : 0, avg: team.length ? avg(team.map((x) => x.avg)) : 0, callSec: avg(team.filter((x) => x.callSec).map((x) => x.callSec)) };
  const shifts = shiftsOf(rep.shiftLog, w.id, from, to, w.onShift);
  const worked = sum(shifts.map((x) => (x.end || Date.now()) - x.start));
  const s = series(rep, c, hours);
  const cmp = (a, b, better = "up") => { if (!a || !b) return null; const d = ((a - b) / b) * 100; const good = better === "up" ? d >= 0 : d <= 0; return <span className={cx("text-[12px] font-semibold", good ? "text-green-700" : "text-brand")}>{d >= 0 ? "▲" : "▼"} {Math.abs(Math.round(d))}% jamoaga nisbatan</span>; };
  return (
    <div className="space-y-4">
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 print:hidden">
        {all.waiters.map((x, i) => (
          <motion.button key={x.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} onClick={() => setSel(x.id)}
            className={cx("press relative shrink-0 w-[210px] rounded-[24px] p-4 text-left transition-colors", sel === x.id ? "bg-stone-950 text-white shadow-float" : "bg-white shadow-soft")}>
            <div className="flex items-center gap-3">
              <span className={cx("relative w-11 h-11 rounded-full grid place-items-center font-bold text-[17px]", sel === x.id ? "bg-white text-stone-950" : "bg-stone-100")}>{x.name[0]}{x.onShift && <span className="absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full bg-green-500 ring-2 ring-current" />}</span>
              <div className="min-w-0"><div className="font-bold truncate">{x.name}</div><div className={cx("text-[12.5px]", sel === x.id ? "text-white/60" : "text-stone-500")}>{x.onShift ? "hozir ishda" : "ishda emas"}</div></div>
            </div>
            <div className="mt-3 flex items-end justify-between"><span className="text-[20px] font-bold tnum">{num(x.rev)}</span><span className={cx("text-[12.5px]", sel === x.id ? "text-white/70" : "text-stone-500")}>{x.rating ? `⭐ ${dec1(x.rating)}` : ""}</span></div>
          </motion.button>
        ))}
      </div>
      <PeriodBar p={p} setP={setP} custom={custom} setCustom={setCustom} hours={hours} setHours={setHours}>
        <ExportButtons busy={xl} onExcel={async () => { setXl(true); try { await exportExcel({ rep, c, title: "Ofitsiant " + w.name, hours, waiterName: w.name }); toast("Excel fayl yuklab olindi", "ok"); } catch (e) { toast(e.message, "error"); } finally { setXl(false); } }} onPrint={() => window.print()} />
      </PeriodBar>
      <div key={sel + p + from + hours.join()} className="space-y-4 print:hidden">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-brand text-white grid place-items-center font-bold text-[22px]">{w.name[0]}</span>
          <div><h2 className="text-[26px] font-bold tracking-tight leading-tight">{w.name}</h2><div className="text-[14px] text-stone-500">{data.tables.filter((t) => t.waiterId === w.id).map((t) => t.n).join(", ") ? `Stollar: ${data.tables.filter((t) => t.waiterId === w.id).map((t) => t.n).join(", ")}` : "Stol biriktirilmagan"}</div></div>
        </motion.div>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
          <KpiCard icon={Users} tone="stone" label="Xizmat koʻrsatgan mijozlar" n={c.checks} sub={cmp(c.checks, teamAvg.checks)} />
          <KpiCard icon={TrendingUp} tone="red" label="Yopilgan cheklar summasi" n={c.rev} format={fmt} delay={0.05} />
          <KpiCard icon={Wallet} tone="blue" label="Oʻrtacha chek" n={c.avg} format={fmt} sub={cmp(c.avg, teamAvg.avg)} delay={0.1} />
          <KpiCard icon={Star} tone="amber" label="Baho" text={c.rating ? dec1(c.rating) : "—"} sub={`${c.reviews.length} ta baho`} delay={0.15} />
          <KpiCard icon={BellRing} tone="green" label="Chaqiruvga javob" text={c.callSec ? `${Math.round(c.callSec)} s` : "—"} sub={cmp(c.callSec, teamAvg.callSec, "down") || `${c.calls.length} ta`} delay={0.2} />
          <KpiCard icon={Timer} tone="violet" label="Ish vaqti" text={worked ? dur(worked) : "—"} sub={`${shifts.length} ta smena`} delay={0.25} />
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Panel title={`Tushum — ${s.kind.toLowerCase()}`} delay={0.1}>{c.checks ? <Bars data={s.data} format={fmt} color="bg-stone-800" labelEvery={s.data.length > 20 ? 2 : 1} /> : <div className="py-16 text-center text-stone-400">Bu davrda chek yoʻq</div>}</Panel>
          <Panel title="Ishga kelish va ketish" sub="«Ishni boshlash / tugatish» boʻyicha" delay={0.15}>
            <div className="space-y-1.5 max-h-[260px] overflow-y-auto">
              {shifts.length ? shifts.slice().reverse().map((x, i) => (
                <div key={i} className="flex items-center gap-3 rounded-[16px] bg-stone-50 px-3.5 py-2.5 text-[14px]">
                  <span className="w-[74px] font-semibold">{dayLabel(x.start)}</span>
                  <span className="flex items-center gap-1 text-green-700 tnum"><LogIn size={14} />{hhmm(x.start)}</span>
                  <span className="flex items-center gap-1 text-stone-600 tnum"><LogOutIc size={14} />{x.end ? hhmm(x.end) : <Badge tone="green">ishda</Badge>}</span>
                  <span className="ml-auto text-stone-500 tnum">{dur((x.end || Date.now()) - x.start)}</span>
                </div>
              )) : <div className="text-stone-400 py-6">Qayd yoʻq</div>}
            </div>
          </Panel>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Koʻp sotgan taomlari" delay={0.2}>{c.dishes.length ? c.dishes.slice(0, 7).map((d, i) => <HBar key={d.name} label={d.name} value={d.amt} max={c.dishes[0].amt} right={`${d.qty} ta · ${num(d.amt)}`} delay={0.25 + i * 0.05} />) : <div className="text-stone-400 py-6">—</div>}</Panel>
          <Panel title="Oxirgi cheklari" delay={0.2}>
            <div className="divide-y divide-stone-100 max-h-[300px] overflow-y-auto">{c.sales.slice().reverse().slice(0, 60).map((x) => <div key={x.id} className="flex gap-3 py-2 text-[14px]"><span className="tnum text-stone-500 w-[92px] shrink-0">{dayLabel(x.closed)} {hhmm(x.closed)}</span><span className="flex-1 truncate">{x.table}-stol · {x.items.map((i) => i.name).join(", ")}</span><span className="tnum font-semibold">{num(x.total)}</span></div>)}{!c.sales.length && <div className="text-stone-400 py-6">—</div>}</div>
          </Panel>
        </div>
        <ReviewsPanel reviews={c.reviews} name={c.name} title={`${w.name}ga berilgan baholar`} />
      </div>
      <PrintSheet rep={rep} c={c} title={"Ofitsiant hisoboti"} hours={hours} waiterName={w.name} />
    </div>
  );
}
