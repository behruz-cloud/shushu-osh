import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Receipt, UtensilsCrossed, ClipboardList, Search, X, ChevronRight, CircleCheck, Clock, Package, Store, Star, Wallet, CreditCard, Smartphone, Banknote, MapPin, Hand, Sparkles, Loader2, ScanLine, ShoppingBag, Plus, Check, ArrowLeft } from "lucide-react";
import { api, useLive, useNow, fmt, num, hhmm, mins, cx, sum, defSel, unitPrice, selLabels, live, PAY_FULL, photoUrl } from "./lib.js";
import { Button, Sheet, Stepper, PillTabs, Segmented, Logo, DishImg, Badge, toast, IconBtn, SPRING, SOFT, EASE, LangSwitch, useMenuRu } from "./ui.jsx";

const CALL_LABEL = { waiter: "Ofitsiantni chaqirish", non: "Qoʻshimcha non", idish: "Salfetka yoki idish", toza: "Stolni tozalash" };
const CALL_ICON = { waiter: Hand, non: UtensilsCrossed, idish: Sparkles, toza: Sparkles };
const PAY_ICON = { naqd: Banknote, karta: CreditCard, click: Smartphone, payme: Smartphone };
const STATUS = { new: "Yuborildi", cooking: "Tayyorlanmoqda", ready: "Tayyor — olib kelinmoqda", served: "Stolga keltirildi" };
const uidKey = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const Price = ({ v, className = "" }) => <span className={cx("tnum whitespace-nowrap", className)}>{num(v)} <span className="font-semibold">soʻm</span></span>;
const Loading = () => <div className="min-h-[100dvh] grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;

/* ======================== Menyu ======================== */
function DishCard({ m, n, onOpen, onQuick, readOnly, i }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.45, ease: EASE, delay: (i % 2) * 0.05 }}>
      <button onClick={() => onOpen(m)} className="press text-left w-full block">
        <div className="relative">
          <DishImg m={m} className={cx("aspect-square rounded-[28px]", !m.on && "opacity-40 grayscale")} pad="p-3" />
          {m.tag && m.on && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold shadow-sm">{m.tag}</span>}
          {!m.on && <span className="absolute inset-x-3 bottom-3 rounded-full bg-stone-950/85 text-white text-center py-1.5 text-[12.5px] font-semibold">Hozir yoʻq</span>}
          {!readOnly && m.on && (
            <span role="button" aria-label="Qoʻshish" onClick={(e) => { e.stopPropagation(); onQuick(m); }}
              className={cx("press absolute right-3 bottom-3 h-11 min-w-[44px] px-1 rounded-full grid place-items-center text-[16px] font-bold shadow-float transition-colors", n ? "bg-stone-950 text-white" : "bg-white text-stone-950")}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={n || "plus"} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={SPRING} className="tnum">{n ? n : <Plus size={20} strokeWidth={2.4} />}</motion.span>
              </AnimatePresence>
            </span>
          )}
        </div>
        <div className="mt-3 px-0.5">
          <Price v={m.price} className="text-[18px] font-bold tracking-tight" />
          <div className="text-[15.5px] leading-snug mt-0.5 line-clamp-2">{m.name}</div>
          <div className="text-[14px] text-stone-500 mt-0.5">{m.w}</div>
        </div>
      </button>
    </motion.div>
  );
}

function Hero({ data, onOpen }) {
  const osh = data.menu.find((m) => m.id === "osh");
  if (!osh) return null;
  const left = data.osh?.left;
  return (
    <motion.button onClick={() => onOpen(osh)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}
      className="press relative mx-4 mt-1 w-[calc(100%-32px)] h-[168px] rounded-[28px] overflow-hidden text-left bg-[#F5EEE6]">
      <div className="absolute -right-6 -bottom-8 w-[230px] h-[230px]">
        {photoUrl(osh) && <motion.img src={photoUrl(osh)} alt="" className="w-full h-full object-contain mix-blend-multiply" initial={{ rotate: -8, scale: 0.9 }} animate={{ rotate: 0, scale: 1 }} transition={{ duration: 0.9, ease: EASE }} />}
      </div>
      <div className="relative p-5 max-w-[60%]">
        <div className="text-[13px] font-semibold text-[#9A5B2E]">Bugun qozonda</div>
        <div className="text-[30px] font-bold leading-none tracking-tight mt-1.5">Osh</div>
        <div className="mt-2 text-[15px] text-stone-700">porsiyasi <b className="text-stone-950 tnum">{num(osh.price)} soʻm</b></div>
        {osh.on && left != null && left <= 40 ? <div className="mt-3 inline-flex rounded-full bg-white/80 px-2.5 py-1 text-[12.5px] font-semibold text-[#9A5B2E]">≈ {left} porsiya qoldi</div>
          : !osh.on ? <div className="mt-3 inline-flex rounded-full bg-white/80 px-2.5 py-1 text-[12.5px] font-semibold">Yangi qozon tayyorlanmoqda</div>
            : <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-stone-950 text-white px-3 py-1.5 text-[12.5px] font-semibold">Buyurtma berish <ChevronRight size={14} /></div>}
      </div>
    </motion.button>
  );
}

function MenuList({ data, cart, onOpen, onQuick, readOnly, q }) {
  const [cat, setCat] = useState(data.cats[0][0]);
  const [stuck, setStuck] = useState(false);
  const lock = useRef(0); const bar = useRef(null);
  const ql = (q || "").trim().toLowerCase();
  const items = data.menu.filter((m) => !ql || m.name.toLowerCase().includes(ql) || (m.desc || "").toLowerCase().includes(ql));
  const cats = data.cats.filter(([k]) => items.some((m) => m.cat === k));
  const inCart = (id) => sum(cart.filter((l) => l.mid === id).map((l) => l.qty));
  useEffect(() => {
    const f = () => {
      if (bar.current) setStuck(bar.current.getBoundingClientRect().top <= 0.5);
      if (ql || Date.now() < lock.current) return;
      let cur = null;
      for (const el of document.querySelectorAll("[data-sec]")) if (el.getBoundingClientRect().top < 150) cur = el.dataset.sec;
      if (cur && cur !== cat) setCat(cur);
    };
    f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f);
  }, [cat, ql]);
  const jump = (k) => { setCat(k); const el = document.getElementById("sec-" + k); if (el) { lock.current = Date.now() + 900; window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: "smooth" }); } };
  const thumb = (k) => data.menu.find((m) => m.cat === k && m.photo);
  return (
    <div>
      {!ql && (
        <>
          <Hero data={data} onOpen={onOpen} />
          <div className="overflow-x-auto no-scrollbar mt-5">
            <div className="inline-flex gap-3 px-4">
              {data.cats.map(([k, l], i) => { const t = thumb(k); return (
                <motion.button key={k} onClick={() => jump(k)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.4, ease: EASE }} className="press w-[76px] shrink-0 text-center">
                  {t ? <DishImg m={t} className="w-[76px] h-[76px] rounded-[22px]" pad="p-1.5" /> : <div className="w-[76px] h-[76px] rounded-[22px] bg-stone-100" />}
                  <div className="text-[13px] mt-1.5 leading-tight line-clamp-2">{l}</div>
                </motion.button>); })}
            </div>
          </div>
        </>
      )}
      <div ref={bar} className={cx("sticky top-0 z-20 bg-white/90 backdrop-blur-xl transition-shadow mt-3", stuck && "shadow-[0_8px_24px_-16px_rgba(9,9,11,.35)]")}>
        <PillTabs items={cats.map(([k, l]) => ({ key: k, label: l }))} value={cat} onChange={jump} />
      </div>
      <div className="px-4 pb-8">
        {cats.map(([k, label]) => (
          <section key={k} id={"sec-" + k} data-sec={k} className="pt-6">
            <h2 className="text-[24px] font-bold tracking-tight mb-4">{label}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3.5 gap-y-7">
              {items.filter((m) => m.cat === k).map((m, i) => <DishCard key={m.id} m={m} i={i} n={inCart(m.id)} onOpen={onOpen} onQuick={onQuick} readOnly={readOnly} />)}
            </div>
          </section>
        ))}
        {!cats.length && <div className="py-20 text-center text-stone-500">Hech narsa topilmadi</div>}
      </div>
    </div>
  );
}

function Chip({ on, children, onClick, radio }) {
  return (
    <button onClick={onClick} className={cx("press h-11 px-4 rounded-full text-[14.5px] font-medium flex items-center gap-2 transition-colors ring-1 ring-inset", on ? "bg-stone-950 text-white ring-stone-950" : "bg-white text-stone-950 ring-stone-200 hover:ring-stone-400")}>
      {!radio && <span className={cx("w-[18px] h-[18px] rounded-full grid place-items-center transition", on ? "bg-white text-stone-950" : "ring-1 ring-stone-300")}>{on && <Check size={12} strokeWidth={3} />}</span>}
      {children}
    </button>
  );
}

function DishSheet({ m: cur, onClose, onAdd, readOnly, oshLeft }) {
  const open = !!cur;
  const lastM = useRef(null); if (cur) lastM.current = cur; const m = cur || lastM.current; // yopilish animatsiyasi uchun
  const [sel, setSel] = useState(() => (cur ? defSel(cur) : [])); const [qty, setQty] = useState(1); const [note, setNote] = useState("");
  useEffect(() => { if (cur) { setSel(defSel(cur)); setQty(1); setNote(""); } }, [cur]);
  if (!m) return null;
  const ready = sel.length === m.opts.length;
  const price = ready ? unitPrice(m, sel) : m.price;
  const isOsh = m.id === "osh" || m.id === "set";
  const maxQty = isOsh ? Math.max(1, Math.min(50, oshLeft ?? 50)) : 50;
  const toggle = (gi, ci) => setSel((s) => s.map((v, i) => (i !== gi ? v : m.opts[gi].type === "one" ? ci : v.includes(ci) ? v.filter((x) => x !== ci) : [...v, ci].sort())));
  return (
    <Sheet open={open} onClose={onClose} bare
      footer={readOnly ? <div className="text-center text-[14px] text-stone-600 py-2">Buyurtma uchun stoldagi QR kodni skanerlang</div>
        : m.on ? <div className="flex items-center gap-3"><Stepper value={qty} onChange={setQty} max={maxQty} /><Button size="lg" className="flex-1" onClick={() => { onAdd(m, sel, qty, note); onClose(); }}>Qoʻshish · {num(price * qty)}</Button></div>
          : <div className="text-center font-semibold text-stone-600 py-2.5">Bu taom hozir tugagan</div>}>
      <div className="relative">
        <DishImg m={m} className="aspect-[5/4] max-h-[46dvh] w-full" iconSize={56} pad="p-6" />
        <button onClick={onClose} aria-label="Yopish" className="press absolute right-4 top-4 w-10 h-10 rounded-full bg-white/90 backdrop-blur grid place-items-center shadow-sm"><X size={19} /></button>
      </div>
      <div className="px-5 pt-5 pb-4">
        <h2 className="text-[26px] font-bold leading-tight tracking-tight">{m.name}</h2>
        <div className="mt-1.5"><Price v={price} className="text-[20px] font-bold" /></div>
        {m.desc && <p className="text-[15.5px] text-stone-600 mt-2.5 leading-relaxed">{m.desc}</p>}
        <div className="flex gap-2 mt-3 text-[13px] text-stone-600"><span className="rounded-full bg-stone-100 px-3 py-1">{m.w}</span><span className="rounded-full bg-stone-100 px-3 py-1">~{m.t} daqiqa</span></div>
        {ready && m.opts.map((g, gi) => (
          <div key={gi} className="mt-6">
            <div className="flex items-baseline justify-between mb-2.5"><div className="font-bold text-[17px]">{g.n}</div><div className="text-[13px] text-stone-500">{g.type === "one" ? "bittasini tanlang" : "ixtiyoriy"}</div></div>
            <div className="flex flex-wrap gap-2">
              {g.c.map(([lab, dp], ci) => {
                const on = g.type === "one" ? sel[gi] === ci : sel[gi].includes(ci);
                return <Chip key={ci} on={on} radio={g.type === "one"} onClick={() => !readOnly && toggle(gi, ci)}>{lab}{dp ? <span className={cx("tnum text-[13px]", on ? "text-white/70" : "text-stone-500")}>{dp > 0 ? "+" : "−"}{num(Math.abs(dp))}</span> : null}</Chip>;
              })}
            </div>
          </div>
        ))}
        {!readOnly && m.on && (
          <div className="mt-6">
            <div className="font-bold text-[17px] mb-2.5">Oshpazga izoh</div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} rows={2} placeholder="Masalan: piyozsiz, achchiq boʻlmasin" className="w-full rounded-2xl bg-stone-100 px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-stone-950/10 resize-none" />
          </div>
        )}
        {isOsh && !readOnly && oshLeft != null && oshLeft <= 30 && <div className="mt-3 text-[13px] text-amber-800">Qozonda taxminan {oshLeft} porsiya qoldi</div>}
      </div>
    </Sheet>
  );
}

/* ======================== QR siz kirilganda ======================== */
export function MenuOnly() {
  const [data, setData] = useState(null);
  const [pick, setPick] = useState(null);
  const [q, setQ] = useState(""); const [search, setSearch] = useState(false);
  useEffect(() => { api("/api/menu").then(setData).catch(() => {}); document.title = "Shu Shu Osh — Menyu"; }, []);
  useMenuRu(data?.menu);
  if (!data) return <Loading />;
  return (
    <div className="min-h-[100dvh] bg-white">
      <div className="max-w-[600px] mx-auto">
        <TopBar title="Shu Shu Osh" sub="Milliy taomlar" search={search} setSearch={setSearch} q={q} setQ={setQ} />
        {!search && <div className="mx-4 mb-3 rounded-[22px] bg-stone-100 px-4 py-3.5 flex gap-3 items-center text-[14px] text-stone-700"><ScanLine size={22} className="shrink-0" />Buyurtma berish uchun stoldagi QR kodni skanerlang yoki telefonni NFC belgisiga tekkizing.</div>}
        <MenuList data={data} cart={[]} onOpen={setPick} onQuick={setPick} readOnly q={q} />
      </div>
      <DishSheet m={pick} readOnly onClose={() => setPick(null)} />
    </div>
  );
}

function TopBar({ title, sub, search, setSearch, q, setQ, right }) {
  return (
    <header className="px-4 pt-4 pb-3 min-h-[76px] flex items-center gap-3">
      {search ? (
          <motion.div key="s" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="flex-1 flex items-center gap-2">
            <IconBtn onClick={() => { setQ(""); setSearch(false); }} aria-label="Orqaga"><ArrowLeft size={22} /></IconBtn>
            <div className="flex-1 flex items-center gap-2 h-12 rounded-full bg-stone-100 px-4"><Search size={18} className="text-stone-400" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Taom qidirish" className="flex-1 bg-transparent outline-none text-[16px]" />{q && <button onClick={() => setQ("")} aria-label="Tozalash"><X size={17} className="text-stone-400" /></button>}</div>
          </motion.div>
        ) : (
          <motion.div key="h" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="flex-1 flex items-center gap-3 min-w-0">
            <div className="w-[52px] h-[52px] rounded-[18px] bg-white ring-1 ring-stone-200 grid place-items-center shrink-0 overflow-hidden"><Logo size={46} /></div>
            <div className="flex-1 min-w-0">
              <div className="text-[19px] font-bold tracking-tight leading-tight truncate">{title}</div>
              <div className="text-[14.5px] text-stone-500 leading-tight mt-0.5 truncate">{sub}</div>
            </div>
            {right}
            <LangSwitch size="sm" />
            <IconBtn onClick={() => setSearch(true)} aria-label="Qidirish" className="-mr-2"><Search size={22} /></IconBtn>
          </motion.div>
        )}
    </header>
  );
}

/* ======================== Stol sahifasi ======================== */
export default function Customer({ slug }) {
  const [checked, setChecked] = useState(null);
  useEffect(() => {
    api(`/api/t/${slug}`).then(() => setChecked("ok")).catch((e) => setChecked(e.message));
    try { const k = "ss_scan_" + slug; if (Date.now() - Number(sessionStorage.getItem(k) || 0) > 30 * 60000) { sessionStorage.setItem(k, String(Date.now())); api(`/api/t/${slug}/scan`, { body: {} }).catch(() => {}); } } catch (e) {}
  }, [slug]);
  if (checked === null) return <Loading />;
  if (checked !== "ok") return (
    <div className="min-h-[100dvh] grid place-items-center px-6 text-center">
      <div><Logo size={72} className="mx-auto" /><h1 className="text-[22px] font-bold mt-4">QR kod yaroqsiz</h1><p className="text-stone-600 mt-2 max-w-[320px]">{checked}</p><a href="/" className="inline-flex mt-6 h-12 px-6 items-center rounded-full bg-stone-950 text-white font-semibold">Menyuni koʻrish</a></div>
    </div>
  );
  return <Table slug={slug} />;
}

const page = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } }, exit: { opacity: 0, y: -6, transition: { duration: 0.14 } } };

function Table({ slug }) {
  const { data, status } = useLive(`/api/t/${slug}/events`);
  useMenuRu(data?.menu);
  const T0 = useNow(1000);
  const [tab, setTab] = useState("menu");
  const [cart, setCart] = useState(() => { try { return JSON.parse(sessionStorage.getItem("ss_cart_" + slug)) || []; } catch (e) { return []; } });
  const [pick, setPick] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);
  const [callOpen, setCallOpen] = useState(false);
  const [mode, setMode] = useState("zal");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sendKey, setSendKey] = useState(uidKey);
  const [q, setQ] = useState(""); const [search, setSearch] = useState(false);
  const prev = useRef(null);
  const cartMarked = useRef(false);

  useEffect(() => { try { sessionStorage.setItem("ss_cart_" + slug, JSON.stringify(cart)); } catch (e) {} }, [cart, slug]);
  useEffect(() => { if (data) document.title = `${data.table.n}-stol · ${data.settings.name}`; }, [data?.table?.n]);
  useEffect(() => {
    if (!data) return;
    const ses = data.session;
    const snap = { sid: ses?.id, ords: {}, calls: (ses?.calls || []).map((c) => c.id), last: data.last?.sid };
    (ses?.orders || []).forEach((o) => (snap.ords[o.id] = { st: o.status, out: o.items.filter((i) => i.out && !i.cancel).map((i) => i.id) }));
    const p = prev.current;
    if (p) {
      (ses?.orders || []).forEach((o) => {
        const a = p.ords[o.id]; if (!a) return;
        if (a.st === "new" && o.status === "cooking") toast(`Buyurtma №${o.no} tayyorlanmoqda`);
        if (a.st !== "ready" && o.status === "ready") toast(`Buyurtma №${o.no} tayyor — hozir olib kelishadi`, "ok");
        o.items.filter((i) => i.out && !i.cancel && !a.out.includes(i.id)).forEach((i) => toast(`Kechirasiz, «${i.name}» tugab qoldi. Hisobdan olib tashlandi`, "error"));
      });
      if (p.sid && p.sid === ses?.id) p.calls.filter((id) => !snap.calls.includes(id)).forEach(() => toast("Ofitsiant sizning stolingizga kelmoqda", "ok"));
      if (data.last?.sid && data.last.sid !== p.last && p.sid === data.last.sid) { toast("Toʻlov qabul qilindi. Rahmat!", "ok"); setTab("bill"); }
    }
    prev.current = snap;
  }, [data]);

  if (!data) return <Loading />;
  const ses = data.session;
  const menuById = Object.fromEntries(data.menu.map((m) => [m.id, m]));
  const lines = cart.map((l) => ({ ...l, m: menuById[l.mid] })).filter((l) => l.m);
  const cq = sum(lines.map((l) => l.qty));
  const sub = sum(lines.map((l) => l.qty * unitPrice(l.m, l.sel)));
  const svc = mode === "zal" ? Math.round((sub * data.settings.svc) / 100 / 100) * 100 : 0;
  const activeOrders = (ses?.orders || []).filter((o) => o.status !== "served" && live(o).length);
  const openCalls = ses?.calls || [];
  const go = (k) => { setTab(k); window.scrollTo({ top: 0 }); };

  const addLine = (m, sel, qty, lnote) => {
    const key = m.id + "|" + JSON.stringify(sel) + "|" + (lnote || "").trim();
    setCart((c) => { const ex = c.find((l) => l.key === key); return ex ? c.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l)) : [...c, { key, mid: m.id, sel, qty, note: (lnote || "").trim() }]; });
    if (!cartMarked.current) { cartMarked.current = true; api(`/api/t/${slug}/cart`, { body: {} }).catch(() => {}); }
  };
  const quick = (m) => { if (m.opts.length) setPick(m); else { addLine(m, defSel(m), 1, ""); try { navigator.vibrate?.(12); } catch (e) {} } };
  const preSend = () => {
    const bad = lines.filter((l) => !l.m.on);
    if (bad.length) { setCart((c) => c.filter((l) => !bad.some((b) => b.key === l.key))); toast(`Tugagan taom savatdan olib tashlandi: ${bad.map((b) => b.m.name).join(", ")}`, "error"); return; }
    setConfirm(true);
  };
  const send = async () => {
    if (sending) return; setSending(true);
    try {
      const r = await api(`/api/t/${slug}/order`, { body: { lines: cart.map((l) => ({ mid: l.mid, sel: l.sel, qty: l.qty, note: l.note })), mode, note, clientKey: sendKey } });
      setCart([]); setNote(""); setConfirm(false); setSendKey(uidKey()); setDone(r);
    } catch (e) { toast(e.message, "error"); }
    finally { setSending(false); }
  };
  const call = async (type) => { try { await api(`/api/t/${slug}/call`, { body: { type } }); toast("Soʻrov yuborildi. Ofitsiant tez orada keladi", "ok"); } catch (e) { toast(e.message, "error"); } };
  const hasCall = openCalls.some((c) => c.type !== "bill");

  return (
    <div className="min-h-[100dvh] bg-white">
      <div className="max-w-[600px] mx-auto min-h-[100dvh] pb-36 relative">
        <AnimatePresence>{status === "offline" && <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="sticky top-0 z-40 bg-stone-950 text-white text-center text-[13px] overflow-hidden"><div className="py-1.5">Aloqa uzildi — qayta ulanmoqda…</div></motion.div>}</AnimatePresence>

        {tab === "menu" ? (
          <TopBar title={`${data.table.n}-stol`} sub={`${data.table.zone}${data.table.waiter ? ` · ${data.table.waiter}` : ""}`} search={search} setSearch={setSearch} q={q} setQ={setQ}
 />
        ) : (
          <header className="px-5 pt-5 pb-2 flex items-center gap-3">
            <h1 className="flex-1 text-[30px] font-bold tracking-tight">{{ cart: "Savat", orders: "Buyurtmalar", bill: "Hisob" }[tab]}</h1>
            <LangSwitch size="sm" />
            <button onClick={() => setCallOpen(true)} className={cx("press h-11 pl-3.5 pr-4 rounded-full flex items-center gap-2 text-[14px] font-semibold transition-colors", hasCall ? "bg-green-50 text-green-800" : "bg-brand text-white")}>{hasCall ? <Check size={18} strokeWidth={2.6} /> : <Hand size={18} />}{hasCall ? "Chaqirildi" : "Ofitsiant"}</button>
          </header>
        )}

        {tab === "menu" && !search && (
          <div className="px-4 pb-3 grid grid-cols-[1fr_auto] gap-2">
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setCallOpen(true)} className={cx("h-[56px] rounded-full flex items-center justify-center gap-2.5 text-[16px] font-semibold transition-colors", hasCall ? "bg-green-50 text-green-800" : "bg-brand text-white shadow-[0_10px_24px_-12px_rgba(229,57,53,.8)]")}>
              {hasCall ? <><span className="relative flex w-2.5 h-2.5"><span className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-60" /><span className="relative w-2.5 h-2.5 rounded-full bg-green-600" /></span>Ofitsiant kelmoqda…</> : <><Hand size={21} /> Ofitsiantni chaqirish</>}
            </motion.button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => go("bill")} className="h-[56px] px-5 rounded-full bg-stone-100 flex items-center gap-2 text-[15px] font-semibold"><Receipt size={19} />{ses?.bill.total ? <span className="tnum">{num(ses.bill.total)}</span> : "Hisob"}</motion.button>
          </div>
        )}

        <AnimatePresence>
          {activeOrders.length > 0 && tab === "menu" && !search && (
            <motion.button initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} onClick={() => go("orders")} className="block w-[calc(100%-32px)] mx-4 mb-3 overflow-hidden">
              <div className="rounded-[22px] bg-green-50 text-green-900 px-4 py-3 flex items-center gap-3 text-[14.5px] text-left">
                <span className="relative flex w-2.5 h-2.5"><span className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-60" /><span className="relative w-2.5 h-2.5 rounded-full bg-green-600" /></span>
                <span className="flex-1 font-medium">{activeOrders.some((o) => o.status === "ready") ? "Taomingiz tayyor — olib kelinmoqda" : `Buyurtmangiz tayyorlanmoqda (${activeOrders.length})`}</span><ChevronRight size={18} />
              </div>
            </motion.button>
          )}
        </AnimatePresence>

        {/* sahifa almashuvi: faqat kirish animatsiyasi (chiqish kutilmaydi — tez va ishonchli) */}
        <motion.div key={tab} initial={page.initial} animate={page.animate}>
            {tab === "menu" && <MenuList data={data} cart={cart} onOpen={setPick} onQuick={quick} q={q} />}
            {tab === "cart" && <Cart data={data} lines={lines} setCart={setCart} mode={mode} setMode={setMode} note={note} setNote={setNote} sub={sub} svc={svc} goMenu={() => go("menu")} />}
            {tab === "orders" && <Orders ses={ses} T0={T0} goMenu={() => go("menu")} />}
            {tab === "bill" && <Bill data={data} slug={slug} goMenu={() => go("menu")} />}
        </motion.div>

        <AnimatePresence>
          {cq > 0 && (tab === "menu" || tab === "cart") && (
            <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={SPRING} className="fixed bottom-[80px] left-0 right-0 z-30 px-4 pointer-events-none">
              <div className="max-w-[568px] mx-auto pointer-events-auto">
                {tab === "menu"
                  ? <button onClick={() => go("cart")} className="press w-full h-[58px] rounded-full bg-stone-950 text-white flex items-center pl-2.5 pr-5 gap-3 shadow-float">
                    <span className="h-10 min-w-[40px] px-2 rounded-full bg-white/15 grid place-items-center text-[15px] font-bold tnum">{cq}</span>
                    <span className="font-semibold text-[16px]">Savatga oʻtish</span>
                    <span className="ml-auto font-bold tnum text-[16px]">{num(sub + svc)} soʻm</span>
                  </button>
                  : <Button size="lg" className="w-full h-[58px] text-[16px] shadow-float" onClick={preSend}>Buyurtma berish · {num(sub + svc)} soʻm</Button>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-xl rounded-t-[26px] shadow-[0_-6px_30px_-12px_rgba(9,9,11,.18)] pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-[600px] mx-auto grid grid-cols-4">
            {[["menu", "Menyu", UtensilsCrossed, 0], ["cart", "Savat", ShoppingBag, cq], ["orders", "Buyurtmalar", ClipboardList, activeOrders.length], ["bill", "Hisob", Receipt, 0]].map(([k, l, Ic, badge]) => (
              <button key={k} onClick={() => go(k)} className={cx("press h-[70px] flex flex-col items-center justify-center gap-1 text-[12.5px] font-medium relative transition-colors", tab === k ? "text-stone-950" : "text-stone-400")}>
                <span className="relative"><Ic size={24} strokeWidth={tab === k ? 2.3 : 1.8} />
                  <AnimatePresence>{badge > 0 && <motion.span key={badge} initial={{ scale: 0.3 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={SPRING} className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] rounded-full bg-brand text-white text-[11px] font-bold grid place-items-center px-1 tnum">{badge}</motion.span>}</AnimatePresence>
                </span>{l}
              </button>
            ))}
          </div>
        </nav>
      </div>

      <DishSheet m={pick} onClose={() => setPick(null)} onAdd={addLine} oshLeft={data.osh?.left} />

      <Sheet open={confirm} onClose={() => setConfirm(false)} side="center" title="Buyurtmani tasdiqlang"
        footer={<div className="flex gap-2"><Button variant="soft" size="lg" onClick={() => setConfirm(false)}>Orqaga</Button><Button size="lg" className="flex-1" loading={sending} onClick={send}>Tasdiqlash</Button></div>}>
        <div className="rounded-[22px] bg-stone-100 p-5 text-center"><div className="text-[13px] text-stone-500">Buyurtma shu stolga beriladi</div><div className="text-[40px] font-bold leading-tight tracking-tight">{data.table.n}-stol</div><div className="text-[14px] text-stone-600">{data.table.zone} · {mode === "zal" ? "shu yerda" : "olib ketish"}</div></div>
        <div className="mt-4 space-y-1.5 text-[15px]">{lines.map((l) => <div key={l.key} className="flex justify-between gap-3"><span>{l.qty} × {l.m.name}</span><span className="tnum text-stone-600">{num(l.qty * unitPrice(l.m, l.sel))}</span></div>)}</div>
        <div className="flex justify-between font-bold text-[17px] mt-3 pt-3 border-t border-stone-100"><span>Jami</span><span className="tnum">{fmt(sub + svc)}</span></div>
      </Sheet>

      <Sheet open={!!done} onClose={() => setDone(null)} side="center" title={null}
        footer={<div className="flex gap-2"><Button variant="soft" size="lg" className="flex-1" onClick={() => { setDone(null); go("menu"); }}>Menyuga</Button><Button size="lg" className="flex-1" onClick={() => { setDone(null); go("orders"); }}>Kuzatish</Button></div>}>
        {done && <div className="text-center pt-1">
          <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...SPRING, delay: 0.05 }} className="w-20 h-20 rounded-full bg-green-500 text-white grid place-items-center mx-auto"><Check size={40} strokeWidth={3} /></motion.div>
          <h2 className="text-[22px] font-bold mt-4 tracking-tight">Buyurtma qabul qilindi</h2><p className="text-stone-600 mt-1.5">№{done.no} oshxonaga yuborildi. Holatini «Buyurtmalar» boʻlimida kuzatasiz.</p></div>}
      </Sheet>

      <Sheet open={callOpen} onClose={() => setCallOpen(false)} title="Ofitsiantga xabar">
        <div className="space-y-2">
          {Object.keys(CALL_LABEL).map((k, i) => {
            const open = openCalls.find((c) => c.type === k); const Ic = CALL_ICON[k];
            return (
              <motion.button key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }} disabled={!!open} onClick={() => call(k)} className="press w-full flex items-center gap-4 p-3 rounded-[22px] bg-stone-50 text-left disabled:opacity-100">
                <span className={cx("w-12 h-12 rounded-full grid place-items-center transition-colors", open ? "bg-green-500 text-white" : "bg-white text-stone-950 shadow-sm")}>{open ? <Check size={22} strokeWidth={2.6} /> : <Ic size={21} />}</span>
                <span className="flex-1"><span className="block font-semibold text-[16px]">{CALL_LABEL[k]}</span>{open && <span className="block text-[13px] text-green-700">Yuborildi · {mins(T0 - open.at)} oldin</span>}</span>
                {!open && <ChevronRight size={19} className="text-stone-400" />}
              </motion.button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

function Cart({ data, lines, setCart, mode, setMode, note, setNote, sub, svc, goMenu }) {
  if (!lines.length) return <Empty icon={ShoppingBag} title="Savat boʻsh" text="Menyudan taom tanlang — shu yerda yigʻiladi." action={<Button size="lg" onClick={goMenu}>Menyuni ochish</Button>} />;
  return (
    <div className="px-4 pt-2">
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {lines.map((l) => (
            <motion.div key={l.key} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }} transition={SOFT} className="flex gap-3.5 items-center">
              <DishImg m={l.m} className="w-[84px] h-[84px] rounded-[22px] shrink-0" iconSize={24} pad="p-1.5" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[15.5px] leading-snug">{l.m.name}</div>
                {selLabels(l.m, l.sel).length > 0 && <div className="text-[13px] text-stone-500 leading-snug">{selLabels(l.m, l.sel).join(", ")}</div>}
                {l.note && <div className="text-[13px] text-amber-800">«{l.note}»</div>}
                {!l.m.on && <div className="text-[13px] font-semibold text-brand">Hozir tugagan</div>}
                <div className="flex items-center justify-between mt-1.5 gap-2">
                  <Price v={unitPrice(l.m, l.sel) * l.qty} className="font-bold text-[16px]" />
                  <Stepper size="sm" min={0} value={l.qty} onChange={(v) => setCart((c) => (v <= 0 ? c.filter((x) => x.key !== l.key) : c.map((x) => (x.key === l.key ? { ...x, qty: v } : x))))} />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <Segmented className="mt-6" value={mode} onChange={setMode} items={[{ key: "zal", label: "Shu yerda", icon: Store }, { key: "olib", label: "Olib ketaman", icon: Package }]} />
      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} rows={2} placeholder="Buyurtmaga izoh (ixtiyoriy)" className="mt-3 w-full rounded-[20px] bg-stone-100 px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-stone-950/10 resize-none" />
      <div className="mt-4 rounded-[24px] bg-stone-50 p-4 space-y-2 text-[15px]">
        <div className="flex justify-between"><span className="text-stone-600">Taomlar</span><span className="tnum">{fmt(sub)}</span></div>
        <div className="flex justify-between"><span className="text-stone-600">Xizmat haqi {mode === "zal" ? `${data.settings.svc}%` : ""}</span><span className="tnum">{mode === "zal" ? fmt(svc) : "olinmaydi"}</span></div>
        <div className="flex justify-between text-[19px] font-bold pt-2 border-t border-stone-200"><span>Jami</span><span className="tnum">{fmt(sub + svc)}</span></div>
      </div>
      <p className="text-[13.5px] text-stone-500 mt-3 px-1">Toʻlov ovqatdan keyin kassada qilinadi.</p>
    </div>
  );
}

function Orders({ ses, T0, goMenu }) {
  const orders = (ses?.orders || []).slice().reverse();
  if (!orders.length) return <Empty icon={ClipboardList} title="Hali buyurtma yoʻq" text="Menyudan tanlang — buyurtma toʻgʻridan-toʻgʻri oshxonaga boradi." action={<Button size="lg" onClick={goMenu}>Menyuni ochish</Button>} />;
  const steps = ["new", "cooking", "ready", "served"];
  return (
    <div className="px-4 pt-2 space-y-3">
      {orders.map((o, k) => {
        const idx = steps.indexOf(o.status); const pend = o.status === "new" || o.status === "cooking";
        const eta = o.created + Math.max(1, ...live(o).map((i) => i.t)) * 60000 - T0;
        const voided = !live(o).length;
        return (
          <motion.div key={o.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SOFT, delay: k * 0.04 }} className="rounded-[26px] bg-stone-50 p-5">
            <div className="flex items-center gap-2 flex-wrap"><span className="font-bold text-[17px]">№{o.no}</span><span className="text-[13px] text-stone-500 tnum">{hhmm(o.created)}</span>{o.mode === "olib" && <Badge tone="amber">olib ketish</Badge>}{o.by === "ofitsiant" && <Badge>ofitsiant orqali</Badge>}</div>
            {!voided && <>
              <div className="flex gap-1.5 mt-3.5">{[0, 1, 2, 3].map((i) => <span key={i} className="h-1.5 flex-1 rounded-full bg-stone-200 overflow-hidden">{i <= idx && <motion.span className={cx("block h-full rounded-full", i === idx && o.status !== "served" ? "progress-run" : "bg-green-600")} initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 0.6, ease: EASE, delay: i * 0.08 }} />}</span>)}</div>
              <div className={cx("mt-2.5 text-[15.5px] font-semibold", o.status === "served" || o.status === "ready" ? "text-green-700" : "text-stone-950")}>{STATUS[o.status]}</div>
              {pend && <div className="text-[13.5px] text-stone-500">{eta > 90000 ? `Taxminan ${Math.ceil(eta / 60000)} daqiqada tayyor` : "Bir necha daqiqada tayyor"}</div>}
            </>}
            <div className="mt-3 space-y-1.5">
              {o.items.map((i) => (
                <div key={i.id} className={cx("flex gap-2 text-[15px]", i.out && "text-stone-400")}>
                  <span className="tnum w-7 shrink-0 text-stone-500">{i.qty}×</span>
                  <span className={cx("flex-1", i.out && "line-through")}>{i.name}{i.opts.length > 0 && <span className="text-stone-500"> · {i.opts.join(", ")}</span>}</span>
                  {i.out && <span className="text-[12.5px] font-semibold text-brand">{i.cancel ? "bekor qilindi" : "tugagan"}</span>}
                </div>
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function Bill({ data, slug, goMenu }) {
  const ses = data.session; const last = data.last;
  const [pay, setPay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);

  if (!ses && last) {
    return (
      <div className="px-4 pt-2">
        <div className="rounded-[28px] bg-stone-50 p-6 text-center">
          <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING} className="w-16 h-16 rounded-full bg-green-500 text-white grid place-items-center mx-auto"><Check size={32} strokeWidth={3} /></motion.div>
          <h2 className="text-[22px] font-bold mt-4 tracking-tight">Toʻlov qabul qilindi</h2>
          <div className="text-stone-600 mt-1 tnum">{fmt(last.total)} · {PAY_FULL[last.pay]}</div>
          <p className="text-stone-600 mt-1">Tashrifingiz uchun rahmat! Yana kutib qolamiz.</p>
        </div>
        {!last.reviewed && !sent ? (
          <div className="rounded-[28px] bg-stone-50 p-6 mt-3">
            <div className="font-bold text-[18px]">Xizmatimizni baholang</div>
            <div className="flex gap-1 mt-3">{[1, 2, 3, 4, 5].map((n) => <motion.button whileTap={{ scale: 0.85 }} key={n} onClick={() => setStars(n)} aria-label={`${n} yulduz`} className="p-1"><Star size={38} className={cx("transition-colors", n <= stars ? "fill-amber-400 text-amber-400" : "text-stone-300")} /></motion.button>)}</div>
            <AnimatePresence>{stars > 0 && <motion.textarea initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} placeholder={stars >= 4 ? "Nima yoqdi? (ixtiyoriy)" : "Nimani yaxshilashimiz kerak?"} className="mt-3 w-full rounded-[20px] bg-white px-4 py-3 text-[15px] outline-none ring-1 ring-stone-200 focus:ring-stone-950 resize-none" />}</AnimatePresence>
            <Button size="lg" className="w-full mt-3" disabled={!stars} loading={busy} onClick={async () => { setBusy(true); try { await api(`/api/t/${slug}/review`, { body: { stars, text } }); setSent(true); } catch (e) { toast(e.message, "error"); } finally { setBusy(false); } }}>Yuborish</Button>
          </div>
        ) : <div className="text-center text-stone-600 mt-5">Fikringiz uchun rahmat!</div>}
      </div>
    );
  }
  if (!ses) return <Empty icon={Receipt} title="Hisob hozircha boʻsh" text="Buyurtma berganingizdan soʻng bu yerda yegan-ichganlaringiz va umumiy summa koʻrinadi." action={<Button size="lg" onClick={goMenu}>Menyuni ochish</Button>} />;

  const agg = {};
  ses.orders.forEach((o) => o.items.forEach((i) => { const k = i.mid + "|" + i.opts.join(",") + "|" + (i.out ? 1 : 0) + "|" + i.unit; agg[k] = agg[k] || { ...i, qty: 0, amt: 0, mode: o.mode }; agg[k].qty += i.qty; agg[k].amt += i.qty * i.unit; }));
  const rows = Object.values(agg);
  const pending = ses.orders.some((o) => (o.status === "new" || o.status === "cooking") && live(o).length);
  const requestBill = async () => {
    setBusy(true);
    try { await api(`/api/t/${slug}/bill`, { body: { pay } }); } catch (e) { toast(e.message, "error"); } finally { setBusy(false); }
  };
  return (
    <div className="px-4 pt-2">
      <div className="rounded-[28px] bg-stone-50">
        <div className="px-5 pt-5 pb-3"><div className="font-bold text-[18px]">{data.table.n}-stol</div><div className="text-[13.5px] text-stone-500 mt-0.5">{data.table.zone} · {hhmm(ses.openedAt)} dan beri</div></div>
        <div className="px-5 py-1 border-t border-dashed border-stone-300">
          {rows.map((r, i) => (
            <div key={i} className={cx("flex gap-3 py-2.5 text-[15px]", r.out && "text-stone-400")}>
              <span className="tnum w-7 shrink-0 text-stone-500">{r.qty}×</span>
              <span className={cx("flex-1", r.out && "line-through")}>{r.name}{r.opts.length > 0 && <span className="block text-[13px] text-stone-500 no-underline">{r.opts.join(", ")}</span>}{r.mode === "olib" && !r.out && <span className="block text-[13px] text-amber-700">olib ketish</span>}</span>
              <span className="tnum">{r.out ? "—" : num(r.amt)}</span>
            </div>
          ))}
        </div>
        <div className="px-5 py-4 border-t border-dashed border-stone-300 space-y-1.5 text-[15px]">
          <div className="flex justify-between"><span className="text-stone-600">Taomlar</span><span className="tnum">{fmt(ses.bill.sub)}</span></div>
          <div className="flex justify-between"><span className="text-stone-600">Xizmat haqi {data.settings.svc}%</span><span className="tnum">{fmt(ses.bill.svc)}</span></div>
          <div className="flex justify-between text-[22px] font-bold pt-1 tracking-tight"><span>Jami</span><span className="tnum">{fmt(ses.bill.total)}</span></div>
        </div>
      </div>

      {ses.billAt ? (
          <motion.div key="go" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SOFT} className="rounded-[28px] bg-stone-950 text-white p-6 mt-3">
            <div className="flex items-center gap-2 text-[14px] text-white/60"><Wallet size={17} /> Kassaga boring</div>
            <div className="mt-2 text-[15px]">Kassirga stol raqamini ayting:</div>
            <div className="flex items-end gap-4 mt-1"><div className="text-[48px] font-bold leading-none tracking-tight">{data.table.n}-stol</div><div className="pb-1.5 text-white/60 text-[14px]">kod <span className="tnum font-bold text-white text-[19px]">{ses.code}</span></div></div>
            <div className="mt-4 text-[15px]">Toʻlanadigan summa: <b className="tnum">{fmt(ses.bill.total)}</b>{ses.payHint && <> · {PAY_FULL[ses.payHint]}</>}</div>
            <div className="mt-4 flex items-center gap-2 text-[13.5px] text-white/60"><Loader2 size={15} className="animate-spin" /> Kassir toʻlovni qabul qilgach, bu yerda tasdiq chiqadi</div>
          </motion.div>
        ) : (
          <motion.div key="pay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6">
            <div className="font-bold text-[19px] tracking-tight">Toʻlov kassada</div>
            <p className="text-[14.5px] text-stone-600 mt-1">Ovqatlanib boʻlgach, usulni tanlang va kassaga boring. Kassir hisobingizni tayyor holda koʻradi.</p>
            {pending && <div className="mt-3 rounded-[18px] bg-amber-50 text-amber-900 text-[13.5px] px-4 py-3">Baʼzi taomlar hali tayyorlanmoqda. Ular ham hisobga kiritilgan.</div>}
            <div className="grid grid-cols-2 gap-2 mt-4">
              {Object.keys(PAY_FULL).map((k) => { const Ic = PAY_ICON[k]; return (
                <button key={k} onClick={() => setPay(k)} className={cx("press h-14 rounded-full flex items-center gap-2.5 px-4 text-[15px] font-semibold transition-colors ring-1 ring-inset", pay === k ? "bg-stone-950 text-white ring-stone-950" : "bg-white ring-stone-200")}><Ic size={19} className={pay === k ? "text-white/80" : "text-stone-500"} />{PAY_FULL[k]}</button>); })}
            </div>
            <Button size="lg" className="w-full mt-3" disabled={!pay} loading={busy} onClick={requestBill}>Kassaga boraman</Button>
          </motion.div>
        )}
    </div>
  );
}

function Empty({ icon: Ic, title, text, action }) {
  return <div className="px-8 pt-20 text-center"><div className="w-20 h-20 rounded-full bg-stone-100 text-stone-400 grid place-items-center mx-auto"><Ic size={32} strokeWidth={1.6} /></div><div className="font-bold text-[20px] mt-4 tracking-tight">{title}</div><p className="text-stone-500 text-[15px] mt-1.5 max-w-[300px] mx-auto">{text}</p>{action && <div className="mt-6">{action}</div>}</div>;
}
