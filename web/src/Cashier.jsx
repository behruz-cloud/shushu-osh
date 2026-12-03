import React, { useEffect, useMemo, useRef, useState } from "react";
import { Receipt, Printer, Wallet, CreditCard, Smartphone, Banknote, Clock, Sparkles, CircleCheck, TriangleAlert, Lock, Search } from "lucide-react";
import { useNow, mins, hhmm, num, fmt, cx, sum, live, billOf, useWakeLock, chime, PAY_FULL, PAYS } from "./lib.js";
import { motion, AnimatePresence } from "framer-motion";
import { LangSwitch, Button, Sheet, Segmented, Logo, Online, LogoutBtn, Badge, inputCls, toast, Appear } from "./ui.jsx";
import { TableTile } from "./Waiter.jsx";

const PAY_ICON = { naqd: Banknote, karta: CreditCard, click: Smartphone, payme: Smartphone };

export function ReceiptView({ sale, name, waiter }) {
  if (!sale) return null;
  return (
    <div className="w-[72mm] mx-auto font-mono text-[12px] leading-[1.35] text-black">
      <div className="text-center font-bold text-[15px]">{name}</div>
      <div className="text-center">Chek №{sale.no} · {new Date(sale.closed).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</div>
      <div className="text-center">{sale.table}-stol · {sale.zone}{waiter ? ` · ofitsiant ${waiter}` : ""}</div>
      <div className="border-t border-dashed border-black my-1.5" />
      {sale.items.map((i, k) => (
        <div key={k} className="mb-1"><div>{i.name}{i.opts?.length ? ` (${i.opts.join(", ")})` : ""}</div><div className="flex justify-between"><span>{i.qty} x {num(i.unit)}</span><span>{num(i.amt)}</span></div></div>
      ))}
      <div className="border-t border-dashed border-black my-1.5" />
      <div className="flex justify-between"><span>Taomlar</span><span>{num(sale.sub)}</span></div>
      <div className="flex justify-between"><span>Xizmat haqi</span><span>{num(sale.svc)}</span></div>
      {sale.discount > 0 && <div className="flex justify-between"><span>Chegirma {sale.discountPct}%</span><span>-{num(sale.discount)}</span></div>}
      <div className="flex justify-between font-bold text-[14px] mt-1"><span>JAMI</span><span>{num(sale.total)} soʻm</span></div>
      <div className="flex justify-between"><span>Toʻlov</span><span>{PAY_FULL[sale.pay]}</span></div>
      {sale.received > 0 && <><div className="flex justify-between"><span>Berildi</span><span>{num(sale.received)}</span></div><div className="flex justify-between"><span>Qaytim</span><span>{num(sale.change)}</span></div></>}
      <div className="border-t border-dashed border-black my-1.5" />
      <div className="text-center">Kassir: {sale.cashier}</div>
      <div className="text-center mt-1">Rahmat! Yana kutib qolamiz.</div>
    </div>
  );
}

export default function Cashier({ data, act, me, logout, online }) {
  const T0 = useNow(1000);
  const [sel, setSel] = useState(null);
  const [filter, setFilter] = useState("all");
  const [printSale, setPrintSale] = useState(null);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 1024);
  useWakeLock(true);
  useEffect(() => { const f = () => setNarrow(window.innerWidth < 1024); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const queue = data.calls.filter((c) => !c.done && c.type === "bill").sort((a, b) => a.at - b.at);
  const seen = useRef(null);
  useEffect(() => { const ids = new Set(queue.map((c) => c.id)); if (seen.current && [...ids].some((i) => !seen.current.has(i))) chime("ready"); seen.current = ids; });
  const shiftSales = (data.sales || []).filter((x) => x.closed >= (data.shiftStart || 0));
  const shiftTotal = sum(shiftSales.map((x) => x.total));
  const tables = data.tables.filter((t) => filter === "all" || (filter === "busy" ? t.sid : filter === "pay" ? queue.some((c) => c.table === t.n) : t.state === "cleaning"));
  const doPrint = (sale) => { setPrintSale(sale); setTimeout(() => window.print(), 120); };
  const waiterOf = (id) => data.staff.find((w) => w.id === id)?.name || "";

  const panel = sel ? <BillPanel key={sel} n={sel} data={data} act={act} T0={T0} onPrint={doPrint} onClose={() => setSel(null)} /> : null;
  return (
    <div className="min-h-screen bg-stone-100">
      <header className="bg-white/90 backdrop-blur-xl sticky top-0 z-30 shadow-[0_1px_0_rgba(9,9,11,.06)] print:hidden">
        <div className="px-4 h-[72px] flex items-center gap-3">
          <Logo size={40} />
          <div className="leading-tight"><div className="font-bold text-[18px] tracking-tight">Kassa</div><Online online={online} /></div>
          <button onClick={() => { setPrintSale(null); setShiftOpen(true); }} className="press ml-auto h-11 pl-4 pr-2 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center gap-3 transition-colors">
            <span className="text-left leading-tight"><span className="block text-[11.5px] text-stone-500">Smena · {hhmm(data.shiftStart)} dan</span><span className="block text-[15px] font-bold tnum">{fmt(shiftTotal)}</span></span>
            <span className="h-8 px-3 rounded-full bg-white text-[13px] font-semibold grid place-items-center tnum">{shiftSales.length} chek</span>
          </button>
          <LangSwitch size="sm" />
          <LogoutBtn onClick={logout} />
        </div>
      </header>
      <div className="p-4 grid gap-4 lg:grid-cols-[1fr_440px] items-start print:hidden">
        <div className="space-y-3 min-w-0">
          <section className="rounded-[28px] bg-white shadow-soft p-5">
            <div className="flex items-center gap-2 mb-3"><Wallet size={19} className="text-brand" /><h2 className="font-bold text-[17px]">Toʻlovga kelganlar</h2><span className="tnum text-[13px] font-semibold text-stone-400">{queue.length}</span></div>
            {queue.length ? (
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3"><AnimatePresence initial={false}>
                {queue.map((c) => {
                  const t = data.tables.find((x) => x.n === c.table); const ses = t?.sid && data.sessions[t.sid];
                  const b = billOf(data.orders.filter((o) => o.sid === t?.sid), data.settings.svc);
                  return (
                    <Appear key={c.id}><button onClick={() => setSel(c.table)} className={cx("press w-full rounded-[22px] p-4 text-left transition-colors", sel === c.table ? "bg-stone-950 text-white" : "bg-brand-50 hover:bg-brand-100")}>
                      <div className="flex items-baseline gap-2"><span className="text-[22px] font-bold">{c.table}-stol</span>{ses && <span className="text-[13px] opacity-70">kod <b className="tnum">{ses.code}</b></span>}</div>
                      <div className="font-bold tnum text-[17px] mt-0.5">{fmt(b.total)}</div>
                      <div className={cx("text-[12.5px] mt-0.5", sel === c.table ? "text-white/60" : "text-stone-600")}>{c.pay ? PAY_FULL[c.pay] : "usul tanlanmagan"} · {waiterOf(t?.waiterId)} · {mins(T0 - c.at)} kutmoqda</div>
                    </button></Appear>
                  );
                })}
              </AnimatePresence></div>
            ) : <div className="text-[14px] text-stone-500 py-2">Hozircha hech kim toʻlovga kelmadi. Mijoz «Kassaga boraman» bosganda shu yerda chiqadi.</div>}
          </section>
          <section className="rounded-[28px] bg-white shadow-soft p-5">
            <div className="flex items-center gap-3 mb-4 flex-wrap"><h2 className="font-bold text-[17px]">Zal</h2>
              <Segmented size="sm" className="ml-auto" value={filter} onChange={setFilter} items={[{ key: "all", label: "Hammasi" }, { key: "busy", label: "Band" }, { key: "pay", label: "Toʻlov", badge: queue.length || null }, { key: "clean", label: "Tozalash" }]} />
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">{tables.map((t) => <div key={t.n} className={cx("rounded-[22px] transition-shadow", sel === t.n && "ring-2 ring-stone-950 ring-offset-2")}><TableTile t={t} data={data} T0={T0} onClick={() => setSel(t.n)} showWaiter /></div>)}</div>
          </section>
        </div>
        {!narrow && <div className="sticky top-[88px]">{panel ? <motion.div key={sel} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.24 }}>{panel}</motion.div> : <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[28px] bg-white shadow-soft p-10 text-center text-stone-500"><Receipt className="mx-auto mb-2 text-stone-300" size={32} />Hisobni koʻrish uchun stolni tanlang</motion.div>}</div>}
      </div>
      {narrow && sel && <Sheet open onClose={() => setSel(null)} title={null}>{panel}</Sheet>}
      <ShiftSheet open={shiftOpen} onClose={() => setShiftOpen(false)} data={data} act={act} sales={shiftSales} doPrint={doPrint} waiterOf={waiterOf} />
      <div className="print-area print-only"><ReceiptView sale={printSale} name={data.settings.name} waiter={printSale && waiterOf(printSale.waiterId)} /></div>
    </div>
  );
}

function BillPanel({ n, data, act, T0, onPrint, onClose }) {
  const t = data.tables.find((x) => x.n === n);
  const ses = t.sid && data.sessions[t.sid];
  const ords = t.sid ? data.orders.filter((o) => o.sid === t.sid) : [];
  const b = billOf(ords, data.settings.svc);
  const billCall = data.calls.find((c) => c.table === n && !c.done && c.type === "bill");
  const [pay, setPay] = useState(billCall?.pay || ses?.payHint || null);
  const [disc, setDisc] = useState(0);
  const [recv, setRecv] = useState("");
  const [busy, setBusy] = useState(false);
  const [warn, setWarn] = useState(false);
  const [done, setDone] = useState(null);
  useEffect(() => { if (billCall?.pay && !pay) setPay(billCall.pay); }, [billCall?.pay]);
  const discAmt = Math.round((b.total * disc) / 100 / 100) * 100;
  const total = b.total - discAmt;
  const recvN = Number(String(recv).replace(/\D/g, "")) || 0;
  const unserved = ords.filter((o) => o.status !== "served" && live(o).length);
  const agg = {};
  ords.forEach((o) => live(o).forEach((i) => { const k = i.mid + "|" + i.opts.join(",") + "|" + i.unit; agg[k] = agg[k] || { name: i.name, opts: i.opts, unit: i.unit, qty: 0, amt: 0 }; agg[k].qty += i.qty; agg[k].amt += i.qty * i.unit; }));
  const close = async () => {
    setWarn(false); setBusy(true);
    try { const r = await act("bill.close", { n, pay, discount: disc, received: pay === "naqd" ? recvN : 0 }); setDone(r.sale); toast(`${n}-stol hisobi yopildi`, "ok"); }
    catch (e) {} finally { setBusy(false); }
  };
  const head = (
    <div className="flex items-start gap-3">
      <div className="flex-1"><div className="text-[22px] font-bold leading-tight">{n}-stol</div><div className="text-[13px] text-stone-500">{t.zone}{ses ? ` · ${hhmm(ses.openedAt)} dan, ${mins(T0 - ses.openedAt)}` : ""}</div></div>
      {ses && <div className="text-right"><div className="text-[11.5px] text-stone-500">Mijoz kodi</div><div className="text-[20px] font-bold tnum leading-tight">{ses.code}</div></div>}
    </div>
  );
  const waiterSel = (
    <label className="flex items-center gap-2 mt-3 text-[14px]"><span className="text-stone-600">Ofitsiant</span>
      <select value={t.waiterId || ""} onChange={(e) => act("table.assign", { n, waiterId: e.target.value }, "Ofitsiant almashtirildi")} className="ml-auto h-10 rounded-full bg-stone-100 px-4 text-[14px] outline-none">
        {data.staff.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select></label>
  );
  if (done) return (
    <div className="rounded-[28px] bg-white shadow-soft p-5">
      <div className="text-center"><CircleCheck size={40} className="mx-auto text-green-600" /><div className="text-[18px] font-bold mt-2">Toʻlov qabul qilindi</div><div className="text-stone-600 tnum">{fmt(done.total)} · {PAY_FULL[done.pay]}</div>{done.change > 0 && <div className="mt-2 text-[20px] font-bold tnum">Qaytim: {fmt(done.change)}</div>}</div>
      <div className="mt-4 rounded-lg border border-stone-200 p-3 bg-stone-50 max-h-[40vh] overflow-auto"><ReceiptView sale={done} name={data.settings.name} waiter={data.staff.find((w) => w.id === done.waiterId)?.name} /></div>
      <div className="grid grid-cols-2 gap-2 mt-4"><Button variant="secondary" onClick={() => onPrint(done)}><Printer size={16} /> Chek</Button><Button onClick={onClose}>Tayyor</Button></div>
      <p className="text-[13px] text-stone-500 mt-3">Stol «tozalash kerak» holatiga oʻtdi. Ofitsiantga xabar yuborildi.</p>
    </div>
  );
  if (!ses) return (
    <div className="rounded-[28px] bg-white shadow-soft p-5">
      {head}{waiterSel}
      {t.state === "cleaning" ? <div className="mt-4 rounded-xl bg-amber-50 p-4"><div className="font-semibold flex items-center gap-2"><Sparkles size={17} /> Stol tozalanishi kerak</div><div className="text-[13.5px] text-stone-600 mt-1">{t.cleanSince ? `${mins(T0 - t.cleanSince)} oldin boʻshadi` : ""}</div><Button variant="warning" className="w-full mt-3" onClick={() => act("table.cleaned", { n }, "Stol boʻsh")}>Tozalandi deb belgilash</Button></div>
        : <div className="mt-6 text-center text-stone-500 py-6">Stol boʻsh, ochiq hisob yoʻq</div>}
    </div>
  );
  return (
    <div className="rounded-[28px] bg-white shadow-soft p-5">
      {head}{waiterSel}
      <div className="mt-4 border-t border-dashed border-stone-300 pt-3 max-h-[34vh] overflow-y-auto">
        {Object.values(agg).map((i, k) => (
          <div key={k} className="flex gap-2 py-1.5 text-[14px]"><span className="tnum w-7 text-stone-500">{i.qty}×</span><span className="flex-1">{i.name}{i.opts.length > 0 && <span className="block text-[12.5px] text-stone-500">{i.opts.join(", ")}</span>}</span><span className="tnum">{num(i.amt)}</span></div>
        ))}
      </div>
      {unserved.length > 0 && <div className="mt-2 rounded-lg bg-amber-50 text-amber-900 text-[13px] px-3 py-2 flex gap-2"><TriangleAlert size={16} className="shrink-0 mt-px" />{unserved.length} ta buyurtma hali mijozga yetkazilmagan</div>}
      <div className="border-t border-dashed border-stone-300 mt-3 pt-3 space-y-1 text-[14.5px]">
        <div className="flex justify-between"><span className="text-stone-600">Taomlar</span><span className="tnum">{fmt(b.sub)}</span></div>
        <div className="flex justify-between"><span className="text-stone-600">Xizmat haqi {data.settings.svc}%</span><span className="tnum">{fmt(b.svc)}</span></div>
        <div className="flex items-center justify-between"><span className="text-stone-600">Chegirma</span>
          <div className="flex gap-1">{[0, 5, 10, 15].map((d) => <button key={d} onClick={() => setDisc(d)} className={cx("press h-8 px-2.5 rounded-full text-[12.5px] font-semibold tnum transition-colors", disc === d ? "bg-stone-950 text-white" : "bg-stone-100")}>{d}%</button>)}</div></div>
        {discAmt > 0 && <div className="flex justify-between text-brand"><span>−{disc}%</span><span className="tnum">−{fmt(discAmt)}</span></div>}
        <div className="flex justify-between text-[22px] font-bold pt-1"><span>Jami</span><span className="tnum">{fmt(total)}</span></div>
      </div>
      <div className="grid grid-cols-4 gap-1.5 mt-3">
        {Object.keys(PAY_FULL).map((k) => { const Ic = PAY_ICON[k]; return <button key={k} onClick={() => setPay(k)} className={cx("press h-16 rounded-[18px] flex flex-col items-center justify-center gap-1 text-[12.5px] font-semibold transition-colors", pay === k ? "bg-stone-950 text-white" : "bg-stone-100")}><Ic size={18} className={pay === k ? "text-white/80" : "text-stone-500"} />{PAYS[k]}</button>; })}
      </div>
      {pay === "naqd" && (
        <div className="mt-3">
          <input value={recv ? num(recvN) : ""} onChange={(e) => setRecv(e.target.value)} inputMode="numeric" placeholder="Mijoz bergan summa" className={inputCls + " tnum"} />
          <div className="flex gap-1.5 mt-1.5 flex-wrap">{[total, Math.ceil(total / 10000) * 10000, 50000, 100000, 200000].filter((v, i, a) => v >= total && a.indexOf(v) === i).map((v) => <button key={v} onClick={() => setRecv(String(v))} className="press h-9 px-3 rounded-full bg-stone-100 text-[13px] font-medium tnum">{num(v)}</button>)}</div>
          {recvN > 0 && <div className={cx("mt-2 text-[16px] font-bold tnum", recvN < total ? "text-brand" : "text-green-700")}>{recvN < total ? `Yetmaydi: ${fmt(total - recvN)}` : `Qaytim: ${fmt(recvN - total)}`}</div>}
        </div>
      )}
      <Button size="lg" variant="success" className="w-full mt-4" disabled={!pay || (pay === "naqd" && recvN > 0 && recvN < total)} loading={busy} onClick={() => (unserved.length ? setWarn(true) : close())}>Toʻlovni qabul qilish · {fmt(total)}</Button>
      <Sheet open={warn} onClose={() => setWarn(false)} side="center" title="Yetkazilmagan buyurtmalar bor"
        footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setWarn(false)}>Orqaga</Button><Button className="flex-1" onClick={close}>Baribir yopish</Button></div>}>
        <p className="text-[14.5px] text-stone-700">{unserved.length} ta buyurtma hali mijozga yetkazilmagan. Mijoz ularni olib ketgan boʻlsa yoki kutmayotgan boʻlsa, hisobni yopishingiz mumkin.</p>
      </Sheet>
    </div>
  );
}

function ShiftSheet({ open, onClose, data, act, sales, doPrint, waiterOf }) {
  const [rep, setRep] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!open) setRep(null); }, [open]);
  const byPay = {}; sales.forEach((x) => (byPay[x.pay] = (byPay[x.pay] || 0) + x.total));
  const r = rep || { from: data.shiftStart, to: Date.now(), total: sum(sales.map((x) => x.total)), checks: sales.length, byPay, discount: sum(sales.map((x) => x.discount || 0)), open: data.tables.filter((t) => t.sid).length };
  return (
    <Sheet open={open} onClose={onClose} side="center" title={rep ? "Smena yopildi" : "Smenani yopish"}
      footer={rep ? <div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => window.print()}><Printer size={16} /> Chop etish</Button><Button className="flex-1" onClick={onClose}>Tayyor</Button></div>
        : <div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={onClose}>Bekor qilish</Button><Button className="flex-1" loading={busy} onClick={async () => { setBusy(true); try { const x = await act("shift.close", {}); setRep(x.report); } catch (e) {} finally { setBusy(false); } }}>Yopish</Button></div>}>
      <div className="print-area">
        <div className="text-[13.5px] text-stone-500">{new Date(r.from).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })} — {hhmm(r.to)}</div>
        <div className="text-[30px] font-bold tnum mt-1">{fmt(r.total)}</div>
        <div className="text-stone-600 text-[14px]">{r.checks} ta chek · oʻrtacha {fmt(r.checks ? r.total / r.checks : 0)}</div>
        <div className="mt-3 divide-y divide-stone-100 text-[14.5px]">{Object.entries(PAY_FULL).map(([k, l]) => <div key={k} className="flex justify-between py-2"><span>{l}</span><span className="tnum font-semibold">{fmt(r.byPay[k] || 0)}</span></div>)}</div>
        {r.discount > 0 && <div className="text-[14px] text-stone-600 mt-2">Chegirmalar: {fmt(r.discount)}</div>}
        {r.open > 0 && <div className="mt-3 rounded-lg bg-amber-50 text-amber-900 px-3 py-2 text-[13.5px]">Diqqat: {r.open} ta stolda hisob hali ochiq</div>}
        {!rep && <p className="text-[13px] text-stone-500 mt-3">Yopilgandan soʻng hisobot egasining Telegramiga yuboriladi va yangi smena boshlanadi.</p>}
        {!rep && sales.length > 0 && (
          <div className="mt-5 print:hidden">
            <div className="font-bold text-[15px] mb-1">Smenadagi toʻlovlar</div>
            <div className="divide-y divide-stone-100 max-h-[36vh] overflow-y-auto">
              {sales.slice().reverse().slice(0, 80).map((x) => (
                <div key={x.id} className="flex items-center gap-3 py-2 text-[14px]">
                  <span className="tnum text-stone-500 w-11">{hhmm(x.closed)}</span>
                  <span className="flex-1 min-w-0 truncate">{x.table}-stol · {waiterOf(x.waiterId)} · {PAYS[x.pay]}</span>
                  <span className="tnum font-semibold">{num(x.total)}</span>
                  <button onClick={() => doPrint(x)} className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500" title="Chek"><Printer size={15} /></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
