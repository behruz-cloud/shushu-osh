import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Receipt, UtensilsCrossed, ClipboardList, Search, X, ChevronRight, CircleCheck, Clock, Package, Store, Star, Wallet, CreditCard, Smartphone, Banknote, MapPin, Hand, Sparkles, Loader2, ScanLine } from "lucide-react";
import { api, useLive, useNow, fmt, num, hhmm, mins, cx, sum, defSel, unitPrice, selLabels, live, PAY_FULL } from "./lib.js";
import { Button, Sheet, Stepper, UnderlineTabs, Segmented, Logo, Wordmark, DishImg, Badge, toast, inputCls } from "./ui.jsx";

const CALL_LABEL = { waiter: "Ofitsiantni chaqirish", non: "Qoʻshimcha non", idish: "Salfetka yoki idish", toza: "Stolni tozalash" };
const CALL_ICON = { waiter: Hand, non: UtensilsCrossed, idish: Sparkles, toza: Sparkles };
const PAY_ICON = { naqd: Banknote, karta: CreditCard, click: Smartphone, payme: Smartphone };
const STATUS = { new: "Yuborildi", cooking: "Tayyorlanmoqda", ready: "Tayyor — olib kelinmoqda", served: "Stolga keltirildi" };
const uidKey = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/* ======================== Menyu (umumiy) ======================== */
function MenuList({ data, cart, onPick, readOnly }) {
  const [cat, setCat] = useState(data.cats[0][0]);
  const [q, setQ] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const lock = useRef(0);
  const ql = q.trim().toLowerCase();
  const items = data.menu.filter((m) => !ql || m.name.toLowerCase().includes(ql) || m.desc.toLowerCase().includes(ql));
  const cats = data.cats.filter(([k]) => items.some((m) => m.cat === k));
  const inCart = (id) => sum(cart.filter((l) => l.mid === id).map((l) => l.qty));
  useEffect(() => {
    const f = () => {
      if (ql || Date.now() < lock.current) return;
      let cur = null;
      for (const el of document.querySelectorAll("[data-sec]")) if (el.getBoundingClientRect().top < 140) cur = el.dataset.sec;
      if (cur && cur !== cat) setCat(cur);
    };
    window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f);
  }, [cat, ql]);
  const jump = (k) => { setCat(k); const el = document.getElementById("sec-" + k); if (el) { lock.current = Date.now() + 800; window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 104, behavior: "smooth" }); } };
  const osh = data.osh;
  return (
    <div>
      {osh && osh.left <= 30 && (
        <div className={cx("mx-4 mt-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium flex items-center gap-2", osh.left ? "bg-amber-50 text-amber-900" : "bg-stone-100 text-stone-700")}>
          <Clock size={16} className="shrink-0" />{osh.left ? `Bugungi osh tugab bormoqda — taxminan ${osh.left} porsiya qoldi` : "Osh tugadi. Yangi qozon tayyorlanmoqda"}
        </div>
      )}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur">
        {showSearch ? (
          <div className="flex items-center gap-2 px-4 py-2 border-b border-stone-200">
            <Search size={18} className="text-stone-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Taom qidirish" className="flex-1 h-10 outline-none text-[15px]" />
            <button onClick={() => { setQ(""); setShowSearch(false); }} className="w-9 h-9 grid place-items-center rounded-full hover:bg-stone-100" aria-label="Yopish"><X size={18} /></button>
          </div>
        ) : (
          <div className="flex items-center">
            <UnderlineTabs className="flex-1 min-w-0" items={cats.map(([k, l]) => ({ key: k, label: l }))} value={cat} onChange={jump} />
            <button onClick={() => setShowSearch(true)} className="w-12 h-[46px] grid place-items-center border-b border-stone-200 text-stone-600 shrink-0" aria-label="Qidirish"><Search size={19} /></button>
          </div>
        )}
      </div>
      <div className="px-4 pb-6">
        {cats.map(([k, label]) => (
          <section key={k} id={"sec-" + k} data-sec={k} className="pt-5">
            <h2 className="text-[19px] font-bold mb-3">{label}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-5">
              {items.filter((m) => m.cat === k).map((m) => {
                const n = inCart(m.id);
                return (
                  <button key={m.id} onClick={() => onPick(m)} className="text-left group">
                    <div className="relative">
                      <DishImg m={m} className={cx("aspect-[4/3] rounded-xl", !m.on && "opacity-40 grayscale")} />
                      {m.tag && m.on && <span className="absolute left-2 top-2 rounded-md bg-white/95 px-1.5 py-0.5 text-[11.5px] font-semibold shadow-sm">{m.tag}</span>}
                      {!m.on && <span className="absolute inset-x-2 bottom-2 rounded-md bg-stone-900/85 text-white text-center py-1 text-[12px] font-semibold">Hozir yoʻq</span>}
                      {!readOnly && m.on && (
                        <span className={cx("absolute right-2 bottom-2 h-9 min-w-[36px] px-2 rounded-full grid place-items-center text-[15px] font-semibold shadow-md transition", n ? "bg-brand text-white" : "bg-white text-stone-900")}>{n ? n : "+"}</span>
                      )}
                    </div>
                    <div className="mt-2 text-[15px] font-semibold leading-snug line-clamp-2">{m.name}</div>
                    <div className="mt-0.5 flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-bold tnum">{num(m.price)} <span className="text-[13px] font-medium text-stone-500">soʻm</span></span>
                      <span className="text-[12.5px] text-stone-500 truncate">{m.w}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {!cats.length && <div className="py-16 text-center text-stone-500">Hech narsa topilmadi</div>}
      </div>
    </div>
  );
}

function DishSheet({ m, onClose, onAdd, readOnly, oshLeft }) {
  const [sel, setSel] = useState(() => defSel(m));
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const price = unitPrice(m, sel);
  const isOsh = m.id === "osh" || m.id === "set";
  const maxQty = isOsh ? Math.max(1, Math.min(50, oshLeft ?? 50)) : 50;
  const toggle = (gi, ci) => setSel((s) => s.map((v, i) => (i !== gi ? v : m.opts[gi].type === "one" ? ci : v.includes(ci) ? v.filter((x) => x !== ci) : [...v, ci].sort())));
  return (
    <Sheet open onClose={onClose} title={null}
      footer={readOnly ? <div className="text-center text-[14px] text-stone-600 py-1.5">Buyurtma berish uchun stoldagi QR kodni skanerlang</div>
        : m.on ? <div className="flex items-center gap-3"><Stepper value={qty} onChange={setQty} max={maxQty} /><Button size="lg" className="flex-1" onClick={() => { onAdd(m, sel, qty, note); onClose(); }}>Qoʻshish · {fmt(price * qty)}</Button></div>
          : <div className="text-center font-semibold text-stone-600 py-2">Bu taom hozir tugagan</div>}>
      <div className="-mx-5 -mt-1"><DishImg m={m} className="aspect-[4/3] sm:rounded-t-2xl" iconSize={56} /></div>
      <h2 className="text-[22px] font-bold mt-4 leading-tight">{m.name}</h2>
      {m.desc && <p className="text-[15px] text-stone-600 mt-1.5 leading-relaxed">{m.desc}</p>}
      <div className="text-[13.5px] text-stone-500 mt-2 flex gap-3"><span>{m.w}</span><span>· tayyorlanishi ~{m.t} daq</span></div>
      {m.opts.map((g, gi) => (
        <div key={gi} className="mt-5">
          <div className="flex items-baseline justify-between"><div className="font-semibold text-[15.5px]">{g.n}</div><div className="text-[12.5px] text-stone-500">{g.type === "one" ? "bittasini tanlang" : "ixtiyoriy"}</div></div>
          <div className="mt-1 divide-y divide-stone-100">
            {g.c.map(([lab, dp], ci) => {
              const on = g.type === "one" ? sel[gi] === ci : sel[gi].includes(ci);
              return (
                <button key={ci} onClick={() => !readOnly && toggle(gi, ci)} className="w-full flex items-center gap-3 py-3 text-left">
                  <span className={cx("w-[22px] h-[22px] grid place-items-center shrink-0 border-2 transition", g.type === "one" ? "rounded-full" : "rounded-md", on ? "border-brand bg-brand" : "border-stone-300")}>
                    {on && (g.type === "one" ? <span className="w-2 h-2 rounded-full bg-white" /> : <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>)}
                  </span>
                  <span className="flex-1 text-[15px]">{lab}</span>
                  {dp ? <span className="text-[14px] text-stone-500 tnum">{dp > 0 ? "+" : "−"}{num(Math.abs(dp))}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {!readOnly && m.on && (
        <div className="mt-5">
          <div className="font-semibold text-[15.5px] mb-2">Oshpazga izoh</div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} rows={2} placeholder="Masalan: piyozsiz, achchiq boʻlmasin" className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-[15px] outline-none focus:border-stone-900 resize-none" />
        </div>
      )}
      {isOsh && !readOnly && oshLeft != null && oshLeft <= 30 && <div className="mt-3 text-[13px] text-amber-800">Qozonda taxminan {oshLeft} porsiya qoldi</div>}
    </Sheet>
  );
}

/* ======================== QR siz kirilganda ======================== */
export function MenuOnly() {
  const [data, setData] = useState(null);
  const [pick, setPick] = useState(null);
  useEffect(() => { api("/api/menu").then(setData).catch(() => {}); document.title = "Shu Shu Osh — Menyu"; }, []);
  if (!data) return <div className="min-h-screen grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;
  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-[600px] mx-auto bg-white min-h-screen">
        <header className="px-4 pt-4 pb-3 flex items-center gap-3"><Logo size={44} /><div><Wordmark className="text-[19px]" /><div className="text-[13px] text-stone-500">Menyu</div></div></header>
        <div className="mx-4 rounded-xl bg-stone-100 px-4 py-3 flex gap-3 items-center text-[14px] text-stone-700"><ScanLine size={20} className="shrink-0" />Buyurtma berish uchun stoldagi QR kodni skanerlang yoki telefoningizni NFC belgisiga tekkizing.</div>
        <MenuList data={data} cart={[]} onPick={setPick} readOnly />
      </div>
      {pick && <DishSheet m={pick} readOnly onClose={() => setPick(null)} />}
    </div>
  );
}

/* ======================== Stol sahifasi ======================== */
export default function Customer({ slug }) {
  const [checked, setChecked] = useState(null); // null | "ok" | error string
  useEffect(() => {
    api(`/api/t/${slug}`).then(() => setChecked("ok")).catch((e) => setChecked(e.message));
    try { const k = "ss_scan_" + slug; if (Date.now() - Number(sessionStorage.getItem(k) || 0) > 30 * 60000) { sessionStorage.setItem(k, String(Date.now())); api(`/api/t/${slug}/scan`, { body: {} }).catch(() => {}); } } catch (e) {}
  }, [slug]);
  if (checked === null) return <div className="min-h-screen grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;
  if (checked !== "ok") return (
    <div className="min-h-screen grid place-items-center px-6 text-center">
      <div><Logo size={64} className="mx-auto" /><h1 className="text-[20px] font-bold mt-4">QR kod yaroqsiz</h1><p className="text-stone-600 mt-2 max-w-[320px]">{checked}</p><a href="/" className="inline-block mt-5 text-brand font-semibold">Menyuni koʻrish</a></div>
    </div>
  );
  return <Table slug={slug} />;
}

function Table({ slug }) {
  const { data, status } = useLive(`/api/t/${slug}/events`);
  const T0 = useNow(1000);
  const [tab, setTab] = useState("menu");
  const [cart, setCart] = useState(() => { try { return JSON.parse(sessionStorage.getItem("ss_cart_" + slug)) || []; } catch (e) { return []; } });
  const [pick, setPick] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);
  const [callOpen, setCallOpen] = useState(false);
  const [mode, setMode] = useState("zal");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sendKey, setSendKey] = useState(uidKey);
  const prev = useRef(null);
  const cartMarked = useRef(false);

  useEffect(() => { try { sessionStorage.setItem("ss_cart_" + slug, JSON.stringify(cart)); } catch (e) {} }, [cart, slug]);
  useEffect(() => { if (data) document.title = `${data.table.n}-stol · ${data.settings.name}`; }, [data?.table?.n]);
  // holat o'zgarishlari haqida xabar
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

  if (!data) return <div className="min-h-screen grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;
  const ses = data.session;
  const menuById = Object.fromEntries(data.menu.map((m) => [m.id, m]));
  const lines = cart.map((l) => ({ ...l, m: menuById[l.mid] })).filter((l) => l.m);
  const cq = sum(lines.map((l) => l.qty));
  const sub = sum(lines.map((l) => l.qty * unitPrice(l.m, l.sel)));
  const svc = mode === "zal" ? Math.round((sub * data.settings.svc) / 100 / 100) * 100 : 0;
  const activeOrders = (ses?.orders || []).filter((o) => o.status !== "served" && live(o).length);
  const openCalls = ses?.calls || [];

  const addLine = (m, sel, qty, lnote) => {
    const key = m.id + "|" + JSON.stringify(sel) + "|" + (lnote || "").trim();
    setCart((c) => { const ex = c.find((l) => l.key === key); return ex ? c.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l)) : [...c, { key, mid: m.id, sel, qty, note: (lnote || "").trim() }]; });
    if (!cartMarked.current) { cartMarked.current = true; api(`/api/t/${slug}/cart`, { body: {} }).catch(() => {}); }
  };
  const preSend = () => {
    const bad = lines.filter((l) => !l.m.on);
    if (bad.length) { setCart((c) => c.filter((l) => !bad.some((b) => b.key === l.key))); toast(`Tugagan taom savatdan olib tashlandi: ${bad.map((b) => b.m.name).join(", ")}`, "error"); return; }
    setConfirm(true);
  };
  const send = async () => {
    if (sending) return; setSending(true);
    try {
      const r = await api(`/api/t/${slug}/order`, { body: { lines: cart.map((l) => ({ mid: l.mid, sel: l.sel, qty: l.qty, note: l.note })), mode, note, clientKey: sendKey } });
      setCart([]); setNote(""); setConfirm(false); setCartOpen(false); setSendKey(uidKey()); setDone(r);
    } catch (e) { toast(e.message, "error"); }
    finally { setSending(false); }
  };
  const call = async (type) => { try { await api(`/api/t/${slug}/call`, { body: { type } }); toast("Soʻrov yuborildi. Ofitsiant tez orada keladi", "ok"); } catch (e) { toast(e.message, "error"); } };

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-[600px] mx-auto bg-white min-h-screen pb-36 relative">
        {status === "offline" && <div className="sticky top-0 z-30 bg-stone-900 text-white text-center text-[13px] py-1.5">Aloqa uzildi — qayta ulanmoqda…</div>}
        <header className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <Logo size={46} />
            <div className="flex-1 min-w-0">
              <Wordmark className="text-[19px] leading-none" />
              <div className="text-[13px] text-stone-500 mt-1 flex items-center gap-1 truncate"><MapPin size={13} className="shrink-0" />{data.table.zone}{data.table.waiter && <> · ofitsiant {data.table.waiter}</>}</div>
            </div>
            <div className="text-right shrink-0"><div className="text-[11.5px] text-stone-500 leading-none">Stol</div><div className="text-[28px] font-bold leading-none tnum mt-0.5">{data.table.n}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Button variant="secondary" onClick={() => setCallOpen(true)} className="relative"><Bell size={17} /> Ofitsiant{openCalls.some((c) => c.type !== "bill") && <span className="absolute top-2 right-3 w-2 h-2 rounded-full bg-brand" />}</Button>
            <Button variant="secondary" onClick={() => setTab("bill")}><Receipt size={17} /> Hisob{ses?.bill.total ? <span className="tnum text-stone-500 font-medium">· {num(ses.bill.total)}</span> : null}</Button>
          </div>
          {activeOrders.length > 0 && tab === "menu" && (
            <button onClick={() => setTab("orders")} className="mt-3 w-full rounded-xl bg-green-50 text-green-900 px-3.5 py-2.5 flex items-center gap-2.5 text-[14px] text-left">
              <span className="relative flex w-2.5 h-2.5"><span className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-60" /><span className="relative w-2.5 h-2.5 rounded-full bg-green-600" /></span>
              <span className="flex-1 font-medium">{activeOrders.some((o) => o.status === "ready") ? "Taomingiz tayyor — olib kelinmoqda" : `Buyurtmangiz tayyorlanmoqda (${activeOrders.length})`}</span><ChevronRight size={17} />
            </button>
          )}
        </header>

        {tab === "menu" && <MenuList data={data} cart={cart} onPick={setPick} />}
        {tab === "orders" && <Orders ses={ses} T0={T0} goMenu={() => setTab("menu")} />}
        {tab === "bill" && <Bill data={data} slug={slug} T0={T0} goMenu={() => setTab("menu")} />}

        {cq > 0 && tab === "menu" && (
          <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 w-full max-w-[600px] px-3 z-30">
            <button onClick={() => setCartOpen(true)} className="w-full h-14 rounded-2xl bg-brand text-white flex items-center px-4 gap-3 shadow-lg shadow-brand/30 active:scale-[.99] transition">
              <span className="h-7 min-w-[28px] px-1.5 rounded-lg bg-white/20 grid place-items-center text-[14px] font-bold tnum">{cq}</span>
              <span className="font-semibold text-[15.5px]">Savat</span>
              <span className="ml-auto font-bold tnum text-[16px]">{fmt(sub + svc)}</span>
            </button>
          </div>
        )}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[600px] bg-white border-t border-stone-200 grid grid-cols-3 z-30 pb-[env(safe-area-inset-bottom)]">
          {[["menu", "Menyu", UtensilsCrossed], ["orders", "Buyurtmalar", ClipboardList], ["bill", "Hisob", Receipt]].map(([k, l, Ic]) => (
            <button key={k} onClick={() => { setTab(k); window.scrollTo(0, 0); }} className={cx("h-[62px] flex flex-col items-center justify-center gap-1 text-[12px] font-medium relative", tab === k ? "text-brand" : "text-stone-500")}>
              <Ic size={22} strokeWidth={tab === k ? 2.2 : 1.8} />{l}
              {k === "orders" && activeOrders.length > 0 && <span className="absolute top-2 left-[calc(50%+6px)] min-w-[18px] h-[18px] rounded-full bg-brand text-white text-[11px] font-bold grid place-items-center px-1">{activeOrders.length}</span>}
            </button>
          ))}
        </nav>
      </div>

      {pick && <DishSheet m={pick} onClose={() => setPick(null)} onAdd={addLine} oshLeft={data.osh?.left} />}

      <Sheet open={cartOpen} onClose={() => setCartOpen(false)} title="Savat"
        footer={lines.length ? <Button size="lg" className="w-full" onClick={preSend}>Buyurtma berish · {fmt(sub + svc)}</Button> : null}>
        {!lines.length ? <div className="py-12 text-center text-stone-500">Savat boʻsh</div> : (
          <>
            <div className="divide-y divide-stone-100">
              {lines.map((l) => (
                <div key={l.key} className="py-3 flex gap-3">
                  <DishImg m={l.m} className="w-16 h-16 rounded-lg shrink-0" iconSize={22} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[15px] leading-snug">{l.m.name}</div>
                    {selLabels(l.m, l.sel).length > 0 && <div className="text-[13px] text-stone-500">{selLabels(l.m, l.sel).join(", ")}</div>}
                    {l.note && <div className="text-[13px] text-amber-800">«{l.note}»</div>}
                    {!l.m.on && <div className="text-[13px] font-semibold text-brand">Hozir tugagan</div>}
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="font-semibold tnum">{fmt(unitPrice(l.m, l.sel) * l.qty)}</span>
                      <Stepper size="sm" min={0} value={l.qty} onChange={(v) => setCart((c) => (v <= 0 ? c.filter((x) => x.key !== l.key) : c.map((x) => (x.key === l.key ? { ...x, qty: v } : x))))} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Segmented className="mt-3" value={mode} onChange={setMode} items={[{ key: "zal", label: "Shu yerda", icon: Store }, { key: "olib", label: "Olib ketaman", icon: Package }]} />
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} rows={2} placeholder="Buyurtmaga izoh (ixtiyoriy)" className="mt-3 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-[15px] outline-none focus:border-stone-900 resize-none" />
            <div className="mt-3 space-y-1.5 text-[15px]">
              <div className="flex justify-between"><span className="text-stone-600">Taomlar</span><span className="tnum">{fmt(sub)}</span></div>
              <div className="flex justify-between"><span className="text-stone-600">Xizmat haqi {mode === "zal" ? `${data.settings.svc}%` : ""}</span><span className="tnum">{mode === "zal" ? fmt(svc) : "olinmaydi"}</span></div>
              <div className="flex justify-between text-[17px] font-bold pt-1.5 border-t border-stone-100"><span>Jami</span><span className="tnum">{fmt(sub + svc)}</span></div>
            </div>
            <p className="text-[13px] text-stone-500 mt-3">Toʻlov ovqatdan keyin kassada qilinadi.</p>
          </>
        )}
      </Sheet>

      <Sheet open={confirm} onClose={() => setConfirm(false)} side="center" title="Buyurtmani tasdiqlang"
        footer={<div className="flex gap-2"><Button variant="secondary" onClick={() => setConfirm(false)}>Orqaga</Button><Button className="flex-1" loading={sending} onClick={send}>Tasdiqlash</Button></div>}>
        <div className="rounded-xl bg-stone-100 p-4 text-center"><div className="text-[13px] text-stone-500">Buyurtma shu stolga beriladi</div><div className="text-[34px] font-bold leading-tight">{data.table.n}-stol</div><div className="text-[13.5px] text-stone-600">{data.table.zone} · {mode === "zal" ? "shu yerda" : "olib ketish"}</div></div>
        <div className="mt-3 space-y-1 text-[14.5px]">{lines.map((l) => <div key={l.key} className="flex justify-between gap-3"><span>{l.qty} × {l.m.name}</span><span className="tnum text-stone-600">{num(l.qty * unitPrice(l.m, l.sel))}</span></div>)}</div>
        <div className="flex justify-between font-bold text-[16px] mt-2 pt-2 border-t border-stone-100"><span>Jami</span><span className="tnum">{fmt(sub + svc)}</span></div>
      </Sheet>

      <Sheet open={!!done} onClose={() => setDone(null)} side="center" title={null}
        footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setDone(null)}>Menyuga</Button><Button className="flex-1" onClick={() => { setDone(null); setTab("orders"); }}>Kuzatish</Button></div>}>
        {done && <div className="text-center pt-2"><div className="w-16 h-16 rounded-full bg-green-50 text-green-600 grid place-items-center mx-auto"><CircleCheck size={36} /></div><h2 className="text-[20px] font-bold mt-3">Buyurtma qabul qilindi</h2><p className="text-stone-600 mt-1">Buyurtma №{done.no} oshxonaga yuborildi. Holatini «Buyurtmalar» boʻlimida kuzatishingiz mumkin.</p></div>}
      </Sheet>

      <Sheet open={callOpen} onClose={() => setCallOpen(false)} title="Ofitsiantga xabar">
        <div className="divide-y divide-stone-100 -mt-1">
          {Object.keys(CALL_LABEL).map((k) => {
            const open = openCalls.find((c) => c.type === k); const Ic = CALL_ICON[k];
            return (
              <button key={k} disabled={!!open} onClick={() => call(k)} className="w-full flex items-center gap-3.5 py-3.5 text-left disabled:opacity-100">
                <span className={cx("w-11 h-11 rounded-full grid place-items-center", open ? "bg-green-50 text-green-600" : "bg-stone-100 text-stone-700")}>{open ? <CircleCheck size={20} /> : <Ic size={20} />}</span>
                <span className="flex-1"><span className="block font-semibold text-[15.5px]">{CALL_LABEL[k]}</span>{open && <span className="block text-[13px] text-green-700">Yuborildi · {mins(T0 - open.at)} oldin</span>}</span>
                {!open && <ChevronRight size={18} className="text-stone-400" />}
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

function Orders({ ses, T0, goMenu }) {
  const orders = (ses?.orders || []).slice().reverse();
  if (!orders.length) return <Empty icon={ClipboardList} title="Hali buyurtma bermadingiz" text="Menyudan tanlang — buyurtma toʻgʻridan-toʻgʻri oshxonaga boradi." action={<Button onClick={goMenu}>Menyuni ochish</Button>} />;
  const steps = ["new", "cooking", "ready", "served"];
  return (
    <div className="px-4 pt-2 space-y-3">
      {orders.map((o) => {
        const idx = steps.indexOf(o.status); const pend = live(o).filter(() => o.status === "new" || o.status === "cooking");
        const eta = o.created + Math.max(1, ...live(o).map((i) => i.t)) * 60000 - T0;
        const voided = !live(o).length;
        return (
          <div key={o.id} className="rounded-2xl border border-stone-200 p-4">
            <div className="flex items-center gap-2"><span className="font-bold text-[16px]">Buyurtma №{o.no}</span><span className="text-[13px] text-stone-500 tnum">{hhmm(o.created)}</span>{o.mode === "olib" && <Badge tone="amber">olib ketish</Badge>}{o.by === "ofitsiant" && <Badge>ofitsiant orqali</Badge>}</div>
            {!voided && <>
              <div className="flex gap-1.5 mt-3">{[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < idx ? "bg-green-600" : i === idx ? (o.status === "served" ? "bg-green-600" : "progress-run") : "bg-stone-200")} />)}</div>
              <div className={cx("mt-2 text-[14.5px] font-semibold", o.status === "served" || o.status === "ready" ? "text-green-700" : "text-stone-900")}>{STATUS[o.status]}</div>
              {pend.length > 0 && <div className="text-[13px] text-stone-500">{eta > 90000 ? `Taxminan ${Math.ceil(eta / 60000)} daqiqada tayyor` : "Bir necha daqiqada tayyor"}</div>}
            </>}
            <div className="mt-3 space-y-1">
              {o.items.map((i) => (
                <div key={i.id} className={cx("flex gap-2 text-[14.5px]", i.out && "text-stone-400")}>
                  <span className="tnum w-7 shrink-0 text-stone-500">{i.qty}×</span>
                  <span className={cx("flex-1", i.out && "line-through")}>{i.name}{i.opts.length > 0 && <span className="text-stone-500"> · {i.opts.join(", ")}</span>}</span>
                  {i.out && <span className="text-[12.5px] font-semibold text-brand no-underline">{i.cancel ? "bekor qilindi" : "tugagan"}</span>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Bill({ data, slug, T0, goMenu }) {
  const ses = data.session; const last = data.last;
  const [pay, setPay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);

  if (!ses && last) {
    return (
      <div className="px-4 pt-3">
        <div className="rounded-2xl border border-stone-200 p-5 text-center">
          <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 grid place-items-center mx-auto"><CircleCheck size={30} /></div>
          <h2 className="text-[20px] font-bold mt-3">Toʻlov qabul qilindi</h2>
          <div className="text-stone-600 mt-1 tnum">{fmt(last.total)} · {PAY_FULL[last.pay]}</div>
          <p className="text-stone-600 mt-1">Tashrifingiz uchun rahmat! Yana kutib qolamiz.</p>
        </div>
        {!last.reviewed && !sent ? (
          <div className="rounded-2xl border border-stone-200 p-5 mt-3">
            <div className="font-semibold text-[16px]">Xizmatimizni baholang</div>
            <div className="flex gap-1.5 mt-3">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setStars(n)} aria-label={`${n} yulduz`} className="p-1"><Star size={34} className={n <= stars ? "fill-amber-400 text-amber-400" : "text-stone-300"} /></button>)}</div>
            {stars > 0 && <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} placeholder={stars >= 4 ? "Nima yoqdi? (ixtiyoriy)" : "Nimani yaxshilashimiz kerak?"} className="mt-3 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-[15px] outline-none focus:border-stone-900 resize-none" />}
            <Button className="w-full mt-3" disabled={!stars} loading={busy} onClick={async () => { setBusy(true); try { await api(`/api/t/${slug}/review`, { body: { stars, text } }); setSent(true); } catch (e) { toast(e.message, "error"); } finally { setBusy(false); } }}>Yuborish</Button>
          </div>
        ) : <div className="text-center text-stone-600 mt-4">Fikringiz uchun rahmat!</div>}
      </div>
    );
  }
  if (!ses) return <Empty icon={Receipt} title="Hisob hozircha boʻsh" text="Buyurtma berganingizdan soʻng bu yerda yegan-ichganlaringiz va umumiy summa koʻrinadi." action={<Button onClick={goMenu}>Menyuni ochish</Button>} />;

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
      <div className="rounded-2xl border border-stone-200">
        <div className="px-4 pt-4 pb-3 border-b border-dashed border-stone-200 flex items-start">
          <div><div className="font-bold text-[17px]">{data.table.n}-stol hisobi</div><div className="text-[13px] text-stone-500 mt-0.5">{data.table.zone} · {hhmm(ses.openedAt)} dan beri</div></div>
        </div>
        <div className="px-4 py-2">
          {rows.map((r, i) => (
            <div key={i} className={cx("flex gap-3 py-2 text-[15px]", r.out && "text-stone-400")}>
              <span className="tnum w-7 shrink-0 text-stone-500">{r.qty}×</span>
              <span className={cx("flex-1", r.out && "line-through")}>{r.name}{r.opts.length > 0 && <span className="block text-[13px] text-stone-500 no-underline">{r.opts.join(", ")}</span>}{r.mode === "olib" && !r.out && <span className="block text-[13px] text-amber-700">olib ketish</span>}</span>
              <span className="tnum">{r.out ? "—" : num(r.amt)}</span>
            </div>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-dashed border-stone-200 space-y-1.5 text-[15px]">
          <div className="flex justify-between"><span className="text-stone-600">Taomlar</span><span className="tnum">{fmt(ses.bill.sub)}</span></div>
          <div className="flex justify-between"><span className="text-stone-600">Xizmat haqi {data.settings.svc}%</span><span className="tnum">{fmt(ses.bill.svc)}</span></div>
          <div className="flex justify-between text-[19px] font-bold pt-1"><span>Jami</span><span className="tnum">{fmt(ses.bill.total)}</span></div>
        </div>
      </div>

      {ses.billAt ? (
        <div className="rounded-2xl bg-stone-900 text-white p-5 mt-3">
          <div className="flex items-center gap-2 text-[14px] text-white/70"><Wallet size={17} /> Kassaga boring</div>
          <div className="mt-2 text-[15px]">Kassirga stol raqamini ayting:</div>
          <div className="flex items-end gap-4 mt-1"><div className="text-[44px] font-bold leading-none">{data.table.n}-stol</div><div className="pb-1 text-white/70 text-[14px]">kod <span className="tnum font-bold text-white text-[18px]">{ses.code}</span></div></div>
          <div className="mt-3 text-[15px]">Toʻlanadigan summa: <b className="tnum">{fmt(ses.bill.total)}</b>{ses.payHint && <> · {PAY_FULL[ses.payHint]}</>}</div>
          <div className="mt-4 flex items-center gap-2 text-[13.5px] text-white/70"><Loader2 size={15} className="animate-spin" /> Kassir toʻlovni qabul qilgach, bu yerda tasdiq chiqadi</div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="font-semibold text-[16px]">Toʻlov kassada</div>
          <p className="text-[14px] text-stone-600 mt-1">Ovqatlanib boʻlgach, toʻlov usulini tanlang va kassaga boring. Kassir hisobingizni tayyor holda koʻradi.</p>
          {pending && <div className="mt-3 rounded-xl bg-amber-50 text-amber-900 text-[13.5px] px-3.5 py-2.5">Ba'zi taomlar hali tayyorlanmoqda. Ular ham hisobga kiritilgan.</div>}
          <div className="grid grid-cols-2 gap-2 mt-3">
            {Object.keys(PAY_FULL).map((k) => { const Ic = PAY_ICON[k]; return (
              <button key={k} onClick={() => setPay(k)} className={cx("h-[52px] rounded-xl border-2 flex items-center gap-2.5 px-3.5 text-[15px] font-semibold transition", pay === k ? "border-stone-900 bg-stone-50" : "border-stone-200")}><Ic size={19} className="text-stone-600" />{PAY_FULL[k]}</button>); })}
          </div>
          <Button size="lg" className="w-full mt-3" disabled={!pay} loading={busy} onClick={requestBill}>Kassaga boraman</Button>
        </div>
      )}
    </div>
  );
}

function Empty({ icon: Ic, title, text, action }) {
  return <div className="px-8 pt-16 text-center"><div className="w-14 h-14 rounded-full bg-stone-100 text-stone-500 grid place-items-center mx-auto"><Ic size={26} /></div><div className="font-semibold text-[17px] mt-3">{title}</div><p className="text-stone-600 text-[14.5px] mt-1">{text}</p>{action && <div className="mt-4">{action}</div>}</div>;
}
