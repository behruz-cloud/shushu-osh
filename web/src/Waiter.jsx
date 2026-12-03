import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, HandPlatter, Sparkles, Receipt, TriangleAlert, Clock, Plus, Send, Search, Volume2, VolumeX, ChevronRight, UserCheck, Hourglass, Utensils, Coffee } from "lucide-react";
import { useNow, mins, hhmm, num, fmt, cx, sum, live, billOf, defSel, chime, unlockAudio, useAudioReady, useWakeLock, PAY_FULL } from "./lib.js";
import { LangSwitch, Button, Sheet, Segmented, Logo, Online, LogoutBtn, Badge, Stepper, toast, Appear, SPRING, SOFT } from "./ui.jsx";

const CALL = { waiter: "Ofitsiantni chaqiryapti", non: "Qoʻshimcha non soʻradi", idish: "Salfetka yoki idish soʻradi", toza: "Stolni tozalashni soʻradi" };
const TELEGRAM_SVG = <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.6 18.8 19.3c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L6.9 13.3 2.4 11.9c-1-.3-1-1 .2-1.5L20.6 3.4c.8-.3 1.6.2 1.3 1.2z" /></svg>;

export function tasksFor(data, T0, myId) {
  const esc = (data.settings.escalateSec || 60) * 1000;
  const mine = (n) => !myId || data.tables.find((t) => t.n === n)?.waiterId === myId;
  const L = [];
  data.calls.filter((c) => !c.done && c.type !== "bill").forEach((c) => { const m = mine(c.table); if (m || T0 - c.at > esc) L.push({ id: "c" + c.id, pr: 0, n: c.table, at: c.at, kind: "call", c, help: !m }); });
  data.orders.filter((o) => o.status === "ready" && !o.closed).forEach((o) => { const m = mine(o.table); if (m || T0 - o.readyAt > 3 * 60000) L.push({ id: "r" + o.id, pr: 1, n: o.table, at: o.readyAt, kind: "ready", o, help: !m }); });
  data.tables.filter((t) => t.state === "cleaning" && mine(t.n)).forEach((t) => L.push({ id: "t" + t.n, pr: 2, n: t.n, at: t.cleanSince, kind: "clean" }));
  data.calls.filter((c) => !c.done && c.type === "bill" && mine(c.table)).forEach((c) => L.push({ id: "b" + c.id, pr: 3, n: c.table, at: c.at, kind: "bill", c }));
  data.orders.filter((o) => !o.closed && mine(o.table)).forEach((o) => o.items.filter((i) => i.out && !i.ack && !i.cancel).forEach((i) => L.push({ id: "x" + i.id, pr: 4, n: o.table, at: i.outAt || o.created, kind: "out", o, i })));
  data.orders.filter((o) => o.status === "new" && T0 - o.created > 3 * 60000 && mine(o.table)).forEach((o) => L.push({ id: "w" + o.id, pr: 5, n: o.table, at: o.created, kind: "wait", o }));
  return L.sort((a, b) => a.pr - b.pr || a.at - b.at);
}

function ShiftToggle({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)} className={cx("press h-10 pl-1.5 pr-4 rounded-full flex items-center gap-2 text-[13.5px] font-semibold transition-colors", on ? "bg-green-50 text-green-800" : "bg-stone-100 text-stone-600")}>
      <span className={cx("relative w-12 h-7 rounded-full transition-colors", on ? "bg-green-500" : "bg-stone-300")}>
        <motion.span layout transition={SPRING} className={cx("absolute top-1 w-5 h-5 rounded-full bg-white shadow", on ? "right-1" : "left-1")} />
      </span>
      {on ? "Ishdaman" : "Ishda emas"}
    </button>
  );
}

export default function Waiter({ data, act, me, logout, online }) {
  const T0 = useNow(1000);
  const [tab, setTab] = useState("tasks");
  const [scope, setScope] = useState("mine");
  const [sel, setSel] = useState(null);
  const sound = useAudioReady();
  useWakeLock(true);
  const myTables = data.tables.filter((t) => t.waiterId === me.staffId);
  const tasks = tasksFor(data, T0, me.staffId);
  const urgent = tasks.filter((t) => t.kind === "call" || t.kind === "ready" || t.kind === "clean");
  const meStaff = data.staff.find((w) => w.id === me.staffId);

  // Yangi vazifa — ovoz va tebranish; javob berilmaguncha har 7 soniyada eslatadi
  const seen = useRef(null);
  useEffect(() => {
    const ids = new Set(urgent.map((t) => t.id));
    if (seen.current && [...ids].some((i) => !seen.current.has(i))) { chime(urgent.some((t) => t.kind === "call") ? "call" : "ready"); try { navigator.vibrate?.([200, 100, 200]); } catch (e) {} }
    seen.current = ids;
  });
  const urgentRef = useRef(0); urgentRef.current = urgent.filter((t) => t.kind !== "clean").length;
  useEffect(() => { const i = setInterval(() => { if (urgentRef.current > 0) chime("call"); }, 7000); return () => clearInterval(i); }, []);

  const shownTables = scope === "mine" ? myTables : data.tables;
  const setShift = (on) => act("shift.set", { on }, on ? "Ish boshlandi" : "Ish tugadi").catch(() => {});
  return (
    <div className="min-h-[100dvh] bg-stone-50 pb-24">
      <header className="bg-white/90 backdrop-blur-xl sticky top-0 z-30 shadow-[0_1px_0_rgba(9,9,11,.06)]">
        <div className="max-w-[900px] mx-auto px-4 h-[68px] flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-stone-950 text-white grid place-items-center font-bold text-[17px] shrink-0">{me.name[0]}</div>
          <div className="leading-tight flex-1 min-w-0"><div className="font-bold text-[17px] truncate">{me.name}</div><Online online={online} /></div>
          <LangSwitch size="sm" className="hidden sm:inline-flex" />
          {meStaff && <ShiftToggle on={!!meStaff.onShift} onChange={setShift} />}
          <LogoutBtn onClick={logout} />
        </div>
      </header>
      <main className="max-w-[900px] mx-auto px-4 pt-4 space-y-3">
        <AnimatePresence initial={false}>
          {!sound && (
            <Appear key="snd"><button onClick={unlockAudio} className="press w-full rounded-[22px] bg-stone-950 text-white px-4 py-3.5 flex items-center gap-3 text-left">
              <span className="w-10 h-10 rounded-full bg-white/10 grid place-items-center shrink-0"><VolumeX size={19} /></span><span className="flex-1 text-[14px]"><b>Ovozni yoqing.</b> Mijoz chaqirganda telefon jiringlaydi va titraydi.</span><ChevronRight size={18} />
            </button></Appear>
          )}
          {data.settings.botOn && meStaff && !meStaff.tg && (
            <Appear key="tg"><a href={data.settings.botUrl || "#"} className="press flex rounded-[22px] bg-white shadow-soft p-4 items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-[#2AABEE] text-white grid place-items-center shrink-0">{TELEGRAM_SVG}</span>
              <div className="flex-1 text-[14px] leading-snug"><b>Telegram botga ulaning.</b><br /><span className="text-stone-500">Start → «Telefon raqamni yuborish» → «Roziman». Telefon qulfda boʻlsa ham chaqiruv keladi.</span></div>
              <ChevronRight size={18} className="text-stone-400" />
            </a></Appear>
          )}
          {meStaff && !meStaff.onShift && (
            <Appear key="off"><div className="rounded-[22px] bg-amber-50 text-amber-900 px-4 py-3 text-[14px] flex items-center gap-3"><Coffee size={18} className="shrink-0" /><span className="flex-1">Siz hozir <b>ishda emassiz</b>. Smenaga chiqqaningizda yuqoridagi tugmani yoqing.</span></div></Appear>
          )}
        </AnimatePresence>
        <Segmented value={tab} onChange={setTab} items={[{ key: "tasks", label: "Vazifalar", badge: tasks.length || null }, { key: "tables", label: "Stollar" }]} />

        {tab === "tasks" ? (
            <motion.div key="t" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}>
              {tasks.length ? (
                <div className="space-y-2.5"><AnimatePresence initial={false}>{tasks.map((t) => <Appear key={t.id}><TaskCard t={t} T0={T0} act={act} data={data} openTable={setSel} /></Appear>)}</AnimatePresence></div>
              ) : (
                <div className="text-center py-20"><div className="w-20 h-20 rounded-full bg-white shadow-soft grid place-items-center mx-auto"><Utensils size={30} className="text-stone-400" strokeWidth={1.6} /></div><div className="font-bold text-[19px] mt-4">Hozircha vazifa yoʻq</div><div className="text-[14px] text-stone-500 mt-1">Stollaringiz: {myTables.map((t) => t.n).join(", ") || "—"}</div></div>
              )}
            </motion.div>
          ) : (
            <motion.div key="s" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }} className="space-y-3">
              <Segmented size="sm" value={scope} onChange={setScope} items={[{ key: "mine", label: `Mening stollarim (${myTables.length})` }, { key: "all", label: "Barchasi" }]} />
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {shownTables.map((t) => <TableTile key={t.n} t={t} data={data} T0={T0} me={me} onClick={() => setSel(t.n)} />)}
              </div>
            </motion.div>
          )}
      </main>
      <div className="sm:hidden flex justify-center pt-8"><LangSwitch size="sm" /></div>
      {sel && <TableSheet n={sel} data={data} act={act} me={me} T0={T0} onClose={() => setSel(null)} />}
    </div>
  );
}

function TaskCard({ t, T0, act, data, openTable }) {
  const [busy, setBusy] = useState(false);
  const run = async (type, payload) => { setBusy(true); try { await act(type, payload); } catch (e) {} finally { setBusy(false); } };
  const zone = data.tables.find((x) => x.n === t.n)?.zone;
  const cfg = {
    call: { icon: Bell, tone: "bg-brand text-white", title: CALL[t.c?.type], btn: <Button loading={busy} onClick={() => run("call.done", { id: t.c.id })}>Qabul qildim</Button> },
    ready: { icon: HandPlatter, tone: "bg-green-500 text-white", title: `№${t.o?.no} tayyor — olib boring`, sub: t.o && live(t.o).map((i) => `${i.qty}× ${i.name}`).join(", "), btn: <Button variant="success" loading={busy} onClick={() => run("order.served", { id: t.o.id })}>Olib bordim</Button> },
    clean: { icon: Sparkles, tone: "bg-amber-400 text-white", title: "Mijoz ketdi — stolni tozalang", btn: <Button variant="soft" loading={busy} onClick={() => run("table.cleaned", { n: t.n })}>Tozalandi</Button> },
    bill: { icon: Receipt, tone: "bg-stone-200 text-stone-700", title: `Kassaga toʻlovga ketdi${t.c?.pay ? " · " + PAY_FULL[t.c.pay] : ""}` },
    out: { icon: TriangleAlert, tone: "bg-brand-50 text-brand", title: `«${t.i?.name}» tugadi — mijozga ayting`, btn: <Button variant="soft" loading={busy} onClick={() => run("item.ack", { id: t.o.id, itemId: t.i.id })}>Aytdim</Button> },
    wait: { icon: Hourglass, tone: "bg-amber-50 text-amber-700", title: `№${t.o?.no} — oshxona hali qabul qilmadi` },
  }[t.kind];
  const Ic = cfg.icon;
  return (
    <div className={cx("rounded-[24px] bg-white shadow-soft p-4 sm:flex sm:items-center sm:gap-3.5", t.kind === "call" && "ring-alert")}>
      <div className="flex items-center gap-3.5 flex-1 min-w-0">
      <span className={cx("w-12 h-12 rounded-full grid place-items-center shrink-0", cfg.tone)}><Ic size={21} /></span>
      <button onClick={() => openTable(t.n)} className="flex-1 min-w-0 text-left">
        <div className="flex items-baseline gap-2 min-w-0"><span className="font-bold text-[19px] tracking-tight whitespace-nowrap">{t.n}-stol</span><span className="text-[12.5px] text-stone-500 truncate min-w-0">{zone}</span></div>
        <div className="text-[14.5px] font-medium leading-snug">{cfg.title}</div>
        {cfg.sub && <div className="text-[13px] text-stone-500 mt-0.5 line-clamp-2">{cfg.sub}</div>}
        <div className="text-[12.5px] text-stone-400 mt-0.5 tnum">{mins(T0 - t.at)} oldin{t.help && <span className="text-brand font-semibold"> · yordam kerak</span>}</div>
      </button>
      </div>
      {cfg.btn && <div className="mt-3 sm:mt-0 [&>button]:w-full sm:[&>button]:w-auto [&>button]:h-12">{cfg.btn}</div>}
    </div>
  );
}

export function TableTile({ t, data, T0, me, onClick, showWaiter }) {
  const calls = data.calls.filter((c) => c.table === t.n && !c.done);
  const ready = data.orders.filter((o) => o.table === t.n && o.status === "ready" && !o.closed).length;
  const bill = calls.some((c) => c.type === "bill");
  const call = calls.some((c) => c.type !== "bill");
  const ses = t.sid && data.sessions[t.sid];
  const total = t.sid ? billOf(data.orders.filter((o) => o.sid === t.sid), data.settings.svc).total : 0;
  const state = call ? "call" : ready ? "ready" : bill ? "bill" : t.state;
  const S = { free: ["bg-white/60 ring-1 ring-inset ring-stone-200", "Boʻsh", "text-stone-400"], busy: ["bg-white shadow-soft", "Band", "text-stone-600"], cleaning: ["bg-amber-50 ring-1 ring-inset ring-amber-200", "Tozalash", "text-amber-700"], call: ["bg-brand-50 ring-2 ring-inset ring-brand ring-alert", "Chaqiryapti", "text-brand"], ready: ["bg-green-50 ring-2 ring-inset ring-green-500 ring-ok", "Taom tayyor", "text-green-700"], bill: ["bg-stone-950 text-white", "Kassada", "text-white/70"] }[state];
  const w = data.staff.find((x) => x.id === t.waiterId);
  return (
    <button onClick={onClick} className={cx("press w-full rounded-[22px] p-3 text-left min-h-[98px] flex flex-col transition-colors", S[0])}>
      <div className="flex items-start justify-between"><span className="text-[26px] font-bold leading-none tnum tracking-tight">{t.n}</span>{me && t.waiterId === me.staffId && <UserCheck size={15} className="opacity-50" />}</div>
      <span className={cx("text-[12px] font-semibold mt-1", S[2])}>{S[1]}</span>
      <span className={cx("mt-auto text-[12px] tnum", state === "bill" ? "text-white/70" : "text-stone-500")}>{ses ? `${num(total)} · ${mins(T0 - ses.openedAt)}` : showWaiter ? w?.name || "" : ""}</span>
      {showWaiter && ses && <span className={cx("text-[11.5px] truncate", state === "bill" ? "text-white/70" : "text-stone-500")}>{w?.name}</span>}
    </button>
  );
}

function TableSheet({ n, data, act, me, T0, onClose }) {
  const t = data.tables.find((x) => x.n === n);
  const [pos, setPos] = useState(false);
  const ords = t.sid ? data.orders.filter((o) => o.sid === t.sid) : [];
  const bill = billOf(ords, data.settings.svc);
  const calls = data.calls.filter((c) => c.table === n && !c.done);
  const ses = t.sid && data.sessions[t.sid];
  const w = data.staff.find((x) => x.id === t.waiterId);
  if (pos) return <PosSheet n={n} data={data} act={act} onClose={() => setPos(false)} />;
  return (
    <Sheet open onClose={onClose} title={`${n}-stol · ${t.zone}`}
      footer={<div className="flex gap-2">{t.state === "cleaning" && <Button variant="warning" className="flex-1" onClick={() => act("table.cleaned", { n }, "Stol tozalandi")}><Sparkles size={17} /> Tozalandi</Button>}<Button className="flex-1" onClick={() => setPos(true)}><Plus size={17} /> Taom qoʻshish</Button></div>}>
      <div className="flex items-center gap-2 text-[14px] text-stone-600 -mt-1 mb-3 flex-wrap">
        <span>Ofitsiant: <b className="text-stone-900">{w?.name || "—"}</b></span>
        {me?.staffId && t.waiterId !== me.staffId && <Button size="xs" variant="soft" onClick={() => act("table.take", { n }, "Stol sizga biriktirildi")}>Oʻzimga olish</Button>}
        {ses && <span className="ml-auto tnum">{hhmm(ses.openedAt)} dan beri</span>}
      </div>
      {calls.map((c) => (
        <div key={c.id} className="rounded-[20px] bg-brand-50 px-4 py-3 mb-2 flex items-center gap-3">
          <Bell size={18} className="text-brand shrink-0" /><div className="flex-1 text-[14.5px] font-medium">{c.type === "bill" ? `Kassaga toʻlovga ketdi${c.pay ? " · " + PAY_FULL[c.pay] : ""}` : CALL[c.type]}<div className="text-[12.5px] text-stone-500 font-normal">{mins(T0 - c.at)} oldin</div></div>
          {c.type !== "bill" && <Button size="sm" onClick={() => act("call.done", { id: c.id })}>Qabul qildim</Button>}
        </div>
      ))}
      {!ords.length && <div className="py-10 text-center text-stone-500 text-[14.5px]">{t.state === "cleaning" ? "Mijoz ketdi. Stolni tozalang." : "Hozircha buyurtma yoʻq"}</div>}
      <div className="space-y-2.5">
        {ords.slice().reverse().map((o) => (
          <div key={o.id} className="rounded-[20px] bg-stone-50 p-4">
            <div className="flex items-center gap-2"><span className="font-semibold">№{o.no}</span><span className="text-[12.5px] text-stone-500 tnum">{hhmm(o.created)} · {o.by === "ofitsiant" ? o.byName : "mijoz"}</span>
              <span className="ml-auto"><Badge tone={o.status === "ready" ? "green" : o.status === "served" ? "stone" : o.status === "cooking" ? "amber" : "red"}>{{ new: "Yangi", cooking: "Tayyorlanmoqda", ready: "Tayyor", served: "Yetkazildi" }[o.status]}</Badge></span></div>
            <div className="mt-2 space-y-1">
              {o.items.map((i) => (
                <div key={i.id} className={cx("flex gap-2 text-[14px] items-start", i.out && "text-stone-400")}>
                  <span className="tnum w-7 shrink-0">{i.qty}×</span>
                  <span className={cx("flex-1", i.out && "line-through")}>{i.name}{i.opts.length > 0 && <span className="text-stone-500"> · {i.opts.join(", ")}</span>}{i.note && <span className="text-amber-800"> «{i.note}»</span>}</span>
                  <span className="tnum text-stone-500">{num(i.qty * i.unit)}</span>
                  {o.status === "new" && !i.out && <button onClick={() => act("item.cancel", { id: o.id, itemId: i.id }, "Bekor qilindi")} className="text-[12px] font-semibold text-brand px-1">Bekor</button>}
                </div>
              ))}
            </div>
            {o.note && <div className="text-[13px] text-amber-800 mt-1.5">Izoh: {o.note}</div>}
            {o.status === "ready" && <Button variant="success" size="sm" className="w-full mt-2" onClick={() => act("order.served", { id: o.id })}><HandPlatter size={16} /> Olib bordim</Button>}
          </div>
        ))}
      </div>
      {ords.length > 0 && (
        <div className="mt-3 rounded-[20px] bg-stone-950 text-white p-4 text-[14.5px] space-y-1 [&_.text-stone-600]:text-white/60">
          <div className="flex justify-between"><span className="text-stone-600">Taomlar</span><span className="tnum">{fmt(bill.sub)}</span></div>
          <div className="flex justify-between"><span className="text-stone-600">Xizmat haqi</span><span className="tnum">{fmt(bill.svc)}</span></div>
          <div className="flex justify-between font-bold text-[16px]"><span>Jami</span><span className="tnum">{fmt(bill.total)}</span></div>
        </div>
      )}
    </Sheet>
  );
}

export function PosSheet({ n, data, act, onClose }) {
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [key] = useState(() => Math.random().toString(36).slice(2));
  const ql = q.trim().toLowerCase();
  const items = data.menu.filter((m) => (cat === "all" || m.cat === cat) && (!ql || m.name.toLowerCase().includes(ql)));
  const add = (m) => setCart((c) => { const ex = c.find((l) => l.mid === m.id); return ex ? c.map((l) => (l.mid === m.id ? { ...l, qty: l.qty + 1 } : l)) : [...c, { mid: m.id, qty: 1 }]; });
  const total = sum(cart.map((l) => (data.menu.find((m) => m.id === l.mid)?.price || 0) * l.qty));
  const send = async () => {
    setBusy(true);
    try { const r = await act("order.add", { n, clientKey: key, note, lines: cart.map((l) => { const m = data.menu.find((x) => x.id === l.mid); return { mid: l.mid, qty: l.qty, sel: defSel(m) }; }) }); toast(`№${r.no} oshxonaga yuborildi`, "ok"); onClose(); }
    catch (e) {} finally { setBusy(false); }
  };
  return (
    <Sheet open onClose={onClose} title={`${n}-stolga taom qoʻshish`}
      footer={cart.length ? (
        <div>
          <div className="max-h-[22vh] overflow-y-auto mb-2 divide-y divide-stone-100">
            {cart.map((l) => { const m = data.menu.find((x) => x.id === l.mid); return <div key={l.mid} className="flex items-center gap-2 py-1.5"><span className="flex-1 text-[14px] font-medium truncate">{m.name}</span><Stepper size="sm" min={0} value={l.qty} onChange={(v) => setCart((c) => (v <= 0 ? c.filter((x) => x.mid !== l.mid) : c.map((x) => (x.mid === l.mid ? { ...x, qty: v } : x))))} /><span className="tnum w-20 text-right text-[14px]">{num(m.price * l.qty)}</span></div>; })}
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Oshxonaga izoh (ixtiyoriy)" className="w-full h-11 rounded-full bg-stone-100 px-4 text-[14.5px] mb-2 outline-none" />
          <Button size="lg" className="w-full" loading={busy} onClick={send}><Send size={17} /> Oshxonaga yuborish · {fmt(total)}</Button>
        </div>) : null}>
      <div className="relative mb-2"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish" className="w-full h-11 rounded-full bg-stone-100 pl-10 pr-4 text-[15px] outline-none" /></div>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar mb-2">
        {[["all", "Hammasi"], ...data.cats].map(([k, l]) => <button key={k} onClick={() => setCat(k)} className={cx("press shrink-0 h-9 px-3.5 rounded-full text-[13.5px] font-medium", cat === k ? "bg-stone-950 text-white" : "bg-stone-100")}>{l}</button>)}
      </div>
      <div className="divide-y divide-stone-100">
        {items.map((m) => { const inC = cart.find((l) => l.mid === m.id)?.qty || 0; return (
          <button key={m.id} disabled={!m.on} onClick={() => add(m)} className="w-full flex items-center gap-3 py-2.5 text-left disabled:opacity-40">
            <span className="flex-1"><span className="block text-[15px] font-medium">{m.name}</span><span className="text-[12.5px] text-stone-500">{m.on ? m.w : "tugagan"}</span></span>
            <span className="tnum text-[14px]">{num(m.price)}</span>
            <span className={cx("w-9 h-9 rounded-full grid place-items-center text-[14px] font-bold", inC ? "bg-brand text-white" : "bg-stone-100")}>{inC || <Plus size={16} />}</span>
          </button>); })}
      </div>
    </Sheet>
  );
}
