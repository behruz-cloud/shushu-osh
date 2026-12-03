import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { Flame, HandPlatter, Check, Undo2, VolumeX, Maximize, Search, StickyNote, Package, Minus, Plus, X, SlidersHorizontal, ChefHat } from "lucide-react";
import { useNow, dur, hhmm, cx, live, chime, unlockAudio, useAudioReady, useWakeLock } from "./lib.js";
import { LangSwitch, Button, Sheet, Segmented, Logo, Online, LogoutBtn, Badge, IconBtn, SOFT } from "./ui.jsx";

const STATION = { oshxona: "Oshxona", mangal: "Mangal", bar: "Bar" };
const COLS = [["new", "Yangi", "bg-brand"], ["cooking", "Tayyorlanmoqda", "bg-amber-400"], ["ready", "Tayyor", "bg-green-500"]];

export default function Kitchen({ data, act, logout, online }) {
  const T0 = useNow(1000);
  const [st, setSt] = useState("all");
  const [outAsk, setOutAsk] = useState(null);
  const [panel, setPanel] = useState(false);
  const [batch, setBatch] = useState(false);
  const sound = useAudioReady();
  useWakeLock(true);
  const seen = useRef(null);
  useEffect(() => {
    const ids = new Set(data.orders.map((o) => o.id));
    if (seen.current && [...ids].some((i) => !seen.current.has(i))) chime("order");
    seen.current = ids;
  }, [data.orders]);

  const vis = (o) => o.items.filter((i) => st === "all" || i.station === st);
  const cols = { new: [], cooking: [], ready: [] };
  data.orders.forEach((o) => { if (!vis(o).some((i) => !i.out)) return; cols[o.status]?.push(o); });
  cols.new.sort((a, b) => a.created - b.created); cols.cooking.sort((a, b) => a.created - b.created); cols.ready.sort((a, b) => a.readyAt - b.readyAt);
  const cnt = (k) => data.orders.filter((o) => (o.status === "new" || o.status === "cooking") && o.items.some((i) => !i.out && (k === "all" || i.station === k))).length;
  const osh = data.osh;
  const stopped = data.menu.filter((m) => !m.on).length;

  return (
    <div className="min-h-[100dvh] bg-stone-50">
      <header className="bg-white/90 backdrop-blur-xl sticky top-0 z-30 shadow-[0_1px_0_rgba(9,9,11,.06)]">
        <div className="px-4 h-[72px] flex items-center gap-3">
          <Logo size={40} />
          <div className="leading-tight"><div className="font-bold text-[18px] tracking-tight">Oshxona</div><Online online={online} /></div>
          <div className="tnum text-[26px] font-bold ml-2 tracking-tight hidden md:block">{new Date(T0).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</div>
          <Segmented size="sm" className="ml-auto w-auto hidden sm:flex" value={st} onChange={setSt} items={[{ key: "all", label: "Hammasi", badge: cnt("all") || null }, ...Object.entries(STATION).map(([k, l]) => ({ key: k, label: l, badge: cnt(k) || null }))]} />
          <button onClick={() => setPanel(true)} className="press ml-auto sm:ml-0 h-11 pl-3 pr-4 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center gap-2.5 transition-colors">
            <span className={cx("w-2.5 h-2.5 rounded-full", osh.left === 0 ? "bg-brand" : osh.left <= 20 ? "bg-amber-400" : "bg-green-500")} />
            <span className="text-[14px] font-semibold tnum">Osh {osh.left}</span>
            {stopped > 0 && <span className="text-[12px] font-semibold text-brand">· stop {stopped}</span>}
            <SlidersHorizontal size={16} className="text-stone-500" />
          </button>
          <LangSwitch size="sm" />
          {!sound && <Button size="sm" variant="warning" onClick={unlockAudio}><VolumeX size={16} /> Ovoz</Button>}
          <IconBtn className="hidden md:grid" onClick={() => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p?.catch?.(() => {}); } catch (e) {} }} title="Toʻliq ekran"><Maximize size={18} /></IconBtn>
          <LogoutBtn onClick={logout} />
        </div>
        <div className="sm:hidden px-4 pb-3"><Segmented size="sm" value={st} onChange={setSt} items={[{ key: "all", label: "Hammasi", badge: cnt("all") || null }, ...Object.entries(STATION).map(([k, l]) => ({ key: k, label: l, badge: cnt(k) || null }))]} /></div>
      </header>

      <LayoutGroup>
        <div className="p-4 grid gap-4 md:grid-cols-3 items-start">
          {COLS.map(([k, label, dot]) => (
            <div key={k} className="min-w-0">
              <div className="flex items-center gap-2 px-1 mb-3"><span className={cx("w-2.5 h-2.5 rounded-full", dot)} /><h2 className="font-bold text-[16px]">{label}</h2><span className="ml-auto tnum text-[13px] font-semibold text-stone-400">{cols[k].length}</span></div>
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {cols[k].map((o) => <Ticket key={o.id} o={o} items={vis(o)} T0={T0} all={st === "all"} act={act} onOut={(i) => setOutAsk({ o, i })} />)}
                </AnimatePresence>
                {!cols[k].length && <div className="rounded-[24px] border-2 border-dashed border-stone-200 py-10 text-center text-[14px] text-stone-400">{k === "new" ? "Yangi buyurtma yoʻq" : "Boʻsh"}</div>}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>

      <Sheet open={panel} onClose={() => setPanel(false)} side="right" title="Menyu holati">
        <MenuPanel data={data} act={act} st={st} cols={cols} vis={vis} onBatch={() => setBatch(true)} />
      </Sheet>
      <Sheet open={!!outAsk} onClose={() => setOutAsk(null)} side="center" title="Taom tugadimi?"
        footer={<div className="flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setOutAsk(null)}>Yoʻq</Button><Button variant="brand" className="flex-1" onClick={() => { const { o, i } = outAsk; setOutAsk(null); act("item.out", { id: o.id, itemId: i.id }, "Stop-listga qoʻshildi. Ofitsiant va mijozga xabar ketdi"); }}>Ha, tugadi</Button></div>}>
        {outAsk && <p className="text-[15px] text-stone-700">«{outAsk.i.name}» {outAsk.o.table}-stol buyurtmasidan olib tashlanadi va hisobga kirmaydi. Taom stop-listga tushadi, mijoz va ofitsiantga xabar boradi.</p>}
      </Sheet>
      <Sheet open={batch} onClose={() => setBatch(false)} side="center" title="Yangi qozon tayyor">
        <p className="text-[15px] text-stone-600 mb-4">Qozonda necha porsiya osh bor?</p>
        <div className="grid grid-cols-4 gap-2">{[50, 100, 150, 200].map((n) => <Button key={n} variant="soft" size="lg" onClick={() => { act("osh.batch", { size: n }, `Qozonda ${n} porsiya osh`); setBatch(false); }}>{n}</Button>)}</div>
      </Sheet>
    </div>
  );
}

function MenuPanel({ data, act, cols, vis, onBatch }) {
  const [q, setQ] = useState("");
  const osh = data.osh;
  const sq = q.trim().toLowerCase();
  const items = data.menu.filter((m) => !sq || m.name.toLowerCase().includes(sq)).sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0));
  const agg = {};
  [...cols.new, ...cols.cooking].forEach((o) => vis(o).forEach((i) => { if (i.out || i.done) return; const k = i.name + (i.opts.length ? ` (${i.opts.join(", ")})` : ""); agg[k] = (agg[k] || 0) + i.qty; }));
  return (
    <div className="space-y-5">
      <div className="rounded-[24px] bg-stone-950 text-white p-5">
        <div className="flex items-center justify-between"><div className="font-semibold text-white/70">Qozondagi osh</div><button onClick={onBatch} className="press h-8 px-3 rounded-full bg-white/15 text-[13px] font-semibold">Yangi qozon</button></div>
        <div className="flex items-end gap-1.5 mt-2"><span className={cx("text-[44px] font-bold leading-none tnum tracking-tight", osh.left <= 20 && "text-[#FF8A80]")}>{osh.left}</span><span className="text-white/50 pb-1.5 tnum">/ {osh.total} porsiya</span></div>
        <div className="h-2 rounded-full bg-white/15 mt-3 overflow-hidden"><motion.div className={cx("h-full rounded-full", osh.left <= 20 ? "bg-[#FF8A80]" : "bg-green-400")} animate={{ width: `${Math.min(100, (osh.left / Math.max(1, osh.total)) * 100)}%` }} transition={SOFT} /></div>
        <div className="grid grid-cols-2 gap-2 mt-4"><button onClick={() => act("osh.adjust", { delta: -10 })} className="press h-11 rounded-full bg-white/10 font-semibold flex items-center justify-center gap-1"><Minus size={15} /> 10</button><button onClick={() => act("osh.adjust", { delta: 10 })} className="press h-11 rounded-full bg-white/10 font-semibold flex items-center justify-center gap-1"><Plus size={15} /> 10</button></div>
        <div className="text-[12.5px] text-white/50 mt-3">{osh.left === 0 ? "Osh menyuda yopilgan" : "0 boʻlsa mijozlar menyusida avtomatik yopiladi."}</div>
      </div>
      {Object.keys(agg).length > 0 && (
        <div>
          <div className="font-bold text-[16px] mb-2">Jami tayyorlash kerak</div>
          <div className="rounded-[20px] bg-stone-50 px-4 py-1">{Object.entries(agg).sort((a, b) => b[1] - a[1]).map(([n, q]) => <div key={n} className="flex justify-between py-2.5 border-b border-stone-200/70 last:border-0 text-[14.5px]"><span>{n}</span><span className="font-bold tnum">{q}</span></div>)}</div>
        </div>
      )}
      <div>
        <div className="font-bold text-[16px] mb-1">Stop-list</div>
        <div className="text-[13px] text-stone-500 mb-2">Bosing — taom mijozlar menyusida yopiladi yoki qaytadi</div>
        <div className="relative mb-2"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Taom qidirish" className="w-full h-11 rounded-full bg-stone-100 pl-10 pr-4 text-[15px] outline-none" /></div>
        <div className="flex flex-wrap gap-2">
          {items.map((m) => (
            <motion.button layout transition={SOFT} key={m.id} onClick={() => act("menu.stop", { mid: m.id, on: !m.on }, m.on ? `«${m.name}» stop-listga qoʻshildi` : `«${m.name}» menyuga qaytdi`)}
              className={cx("press h-10 rounded-full px-4 text-[14px] font-medium flex items-center gap-1.5 transition-colors", m.on ? "bg-white ring-1 ring-inset ring-stone-200" : "bg-brand text-white")}>
              {m.name}{!m.on && <X size={14} />}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Ticket({ o, items, T0, all, act, onOut }) {
  const [busy, setBusy] = useState(false);
  const run = async (type) => { setBusy(true); try { await act(type, { id: o.id }); } catch (e) {} finally { setBusy(false); } };
  const active = o.status === "new" || o.status === "cooking";
  const el = T0 - o.created;
  const norm = Math.max(1, ...live(o).map((i) => i.t)) * 60000;
  const level = !active ? "" : el > norm * 1.5 ? "late" : el > norm ? "warn" : "ok";
  const allDone = live(o).length > 0 && live(o).every((i) => i.done);
  const fresh = T0 - o.created < 25000 && o.status === "new";
  return (
    <motion.div layout layoutId={o.id} initial={{ opacity: 0, scale: 0.94, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }} transition={SOFT}
      className={cx("rounded-[24px] bg-white shadow-soft overflow-hidden", level === "late" && "ring-2 ring-brand ring-alert", fresh && "ring-4 ring-brand/20")}>
      <div className="px-4 pt-4 pb-2 flex items-center gap-3">
        <div className="text-[34px] font-bold leading-none tnum tracking-tight">{o.table}</div>
        <div className="leading-tight min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-stone-700">№{o.no} · {hhmm(o.created)}</div>
          <div className="text-[12.5px] text-stone-500 truncate">{o.by === "ofitsiant" ? o.byName : "mijoz (QR)"}</div>
        </div>
        <div className={cx("tnum font-bold text-[17px] h-9 px-3 rounded-full grid place-items-center", o.status === "ready" ? "bg-green-50 text-green-700" : level === "late" ? "bg-brand text-white" : level === "warn" ? "bg-amber-400 text-white" : "bg-stone-100 text-stone-800")}>
          {o.status === "ready" ? dur(T0 - (o.readyAt || T0)) : dur(el)}
        </div>
      </div>
      {(o.mode === "olib" || o.note) && (
        <div className="px-4 pb-1 space-y-2">
          {o.mode === "olib" && <Badge tone="amber"><Package size={13} /> OLIB KETISH</Badge>}
          {o.note && <div className="rounded-2xl bg-amber-100 text-amber-950 px-3 py-2 text-[14px] font-semibold flex gap-1.5"><StickyNote size={16} className="shrink-0 mt-0.5" />{o.note}</div>}
        </div>
      )}
      <div className="px-2 pb-1">
        {items.map((i) => {
          const can = o.status === "cooking" && !i.out;
          return (
            <div key={i.id} onClick={() => can && act("item.toggle", { id: o.id, itemId: i.id })} className={cx("flex gap-3 items-start rounded-2xl px-2.5 py-2.5 select-none transition-colors", can && "cursor-pointer hover:bg-stone-50", i.done && !i.out && "bg-green-50", i.out && "opacity-40")}>
              {o.status === "cooking" && <span className={cx("mt-0.5 w-6 h-6 rounded-full grid place-items-center shrink-0 transition-colors", i.done && !i.out ? "bg-green-500 text-white" : "ring-2 ring-inset ring-stone-300")}>{i.done && !i.out && <Check size={14} strokeWidth={3} />}</span>}
              <span className="tnum font-bold text-[18px] w-8 shrink-0">{i.qty}×</span>
              <div className="flex-1 min-w-0">
                <div className={cx("font-semibold text-[16px] leading-tight", i.out && "line-through")}>{i.name}</div>
                {i.opts.length > 0 && <div className="text-[13.5px] font-semibold text-blue-700 mt-0.5">{i.opts.join(", ")}</div>}
                {i.note && <div className="mt-1 text-[13px] font-semibold bg-amber-100 text-amber-950 rounded-lg px-2 py-0.5 inline-block">{i.note}</div>}
                {all && <div className="text-[11.5px] text-stone-400 mt-0.5">{STATION[i.station]}{i.out && (i.cancel ? " · bekor qilindi" : " · tugadi")}</div>}
              </div>
              {active && !i.out && <button onClick={(e) => { e.stopPropagation(); onOut(i); }} className="shrink-0 text-[12.5px] font-semibold text-stone-400 hover:text-brand rounded-full px-2 py-1">Tugadi</button>}
            </div>
          );
        })}
      </div>
      <div className="p-3 pt-1">
        {o.status === "new" && <Button className="w-full" size="lg" loading={busy} onClick={() => run("order.accept")}><Flame size={18} /> Qabul qilish</Button>}
        {o.status === "cooking" && <Button className={cx("w-full", allDone && "ring-ok")} size="lg" loading={busy} variant={allDone ? "success" : "soft"} onClick={() => run("order.ready")}><ChefHat size={18} /> Tayyor</Button>}
        {o.status === "ready" && <div className="flex gap-2"><Button variant="soft" size="lg" className="px-4" onClick={() => run("order.unready")} title="Qaytarish"><Undo2 size={18} /></Button><Button size="lg" className="flex-1" loading={busy} onClick={() => run("order.handed")}><HandPlatter size={18} /> {o.mode === "olib" ? "Mijozga berildi" : "Ofitsiant oldi"}</Button></div>}
      </div>
    </motion.div>
  );
}
