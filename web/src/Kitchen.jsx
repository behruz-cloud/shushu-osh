import React, { useEffect, useRef, useState } from "react";
import { Flame, HandPlatter, CheckCheck, Undo2, Volume2, VolumeX, Maximize, Ban, Search, StickyNote, Package, Utensils, Minus, Plus, X, BellRing } from "lucide-react";
import { useNow, dur, hhmm, cx, live, chime, unlockAudio, useAudioReady, useWakeLock } from "./lib.js";
import { Button, Sheet, Segmented, Logo, Online, LogoutBtn, Badge, toast } from "./ui.jsx";

const STATION = { oshxona: "Oshxona", mangal: "Mangal", bar: "Bar" };

export default function Kitchen({ data, act, logout, online }) {
  const T0 = useNow(1000);
  const [st, setSt] = useState("all");
  const [outAsk, setOutAsk] = useState(null);
  const [stopQ, setStopQ] = useState("");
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
  const cols = { new: [], cooking: [], ready: [], served: [] };
  data.orders.forEach((o) => {
    const v = vis(o).filter((i) => !i.out); if (!v.length) return;
    if (o.status === "served") { if (T0 - (o.servedAt || 0) < 30 * 60000) cols.served.push(o); return; }
    cols[o.status]?.push(o);
  });
  cols.new.sort((a, b) => a.created - b.created); cols.cooking.sort((a, b) => a.created - b.created); cols.ready.sort((a, b) => a.readyAt - b.readyAt);
  cols.served.sort((a, b) => b.servedAt - a.servedAt); cols.served = cols.served.slice(0, 6);
  const cnt = (k) => data.orders.filter((o) => (o.status === "new" || o.status === "cooking") && o.items.some((i) => !i.out && (k === "all" || i.station === k))).length;
  const agg = {};
  [...cols.new, ...cols.cooking].forEach((o) => vis(o).forEach((i) => { if (i.out || i.done) return; const k = i.name + (i.opts.length ? ` (${i.opts.join(", ")})` : ""); agg[k] = (agg[k] || 0) + i.qty; }));
  const sq = stopQ.trim().toLowerCase();
  const stopItems = data.menu.filter((m) => !sq || m.name.toLowerCase().includes(sq)).sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0));
  const osh = data.osh;

  const COLS = [["new", "Yangi", "bg-brand"], ["cooking", "Tayyorlanmoqda", "bg-amber-500"], ["ready", "Tayyor", "bg-green-600"], ["served", "Topshirildi", "bg-stone-400"]];
  return (
    <div className="min-h-screen bg-stone-100">
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="px-4 h-16 flex items-center gap-3">
          <Logo size={36} />
          <div className="leading-tight"><div className="font-bold text-[17px]">Oshxona</div><Online online={online} /></div>
          <div className="tnum text-[24px] font-bold ml-3 text-stone-700 hidden md:block">{new Date(T0).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</div>
          <Segmented size="sm" className="ml-auto w-auto" value={st} onChange={setSt} items={[{ key: "all", label: "Hammasi", badge: cnt("all") || null }, ...Object.entries(STATION).map(([k, l]) => ({ key: k, label: l, badge: cnt(k) || null }))]} />
          {!sound && <Button size="sm" variant="warning" onClick={unlockAudio}><VolumeX size={16} /> Ovozni yoqish</Button>}
          {sound && <span className="text-green-700 hidden lg:inline-flex items-center gap-1 text-[13px] font-medium"><Volume2 size={16} /> Ovoz yoniq</span>}
          <Button size="sm" variant="ghost" onClick={() => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p?.catch?.(() => {}); } catch (e) {} }} title="Toʻliq ekran"><Maximize size={16} /></Button>
          <LogoutBtn onClick={logout} />
        </div>
        <div className="px-4 pb-2.5 flex items-center gap-2">
          <div className="shrink-0 flex items-center gap-1.5 text-[13px] font-semibold text-stone-600"><Ban size={15} className="text-brand" />Stop-list</div>
          <div className="relative shrink-0"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" /><input value={stopQ} onChange={(e) => setStopQ(e.target.value)} placeholder="Taom" className="w-28 h-8 rounded-lg bg-stone-100 pl-8 pr-2 text-[13px] outline-none" /></div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {stopItems.map((m) => (
              <button key={m.id} onClick={() => act("menu.stop", { mid: m.id, on: !m.on }, m.on ? `«${m.name}» stop-listga qoʻshildi` : `«${m.name}» menyuga qaytdi`)}
                className={cx("shrink-0 h-8 rounded-lg px-2.5 text-[13px] font-medium border flex items-center gap-1 transition", m.on ? "bg-white border-stone-200 hover:border-stone-400" : "bg-brand text-white border-brand")}>
                {m.name}{!m.on && <X size={13} />}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="p-3 grid gap-3 lg:grid-cols-4 md:grid-cols-2 items-start">
        {COLS.map(([k, label, dot]) => (
          <div key={k} className="min-w-0">
            <div className="flex items-center gap-2 px-1 mb-2"><span className={cx("w-2.5 h-2.5 rounded-full", dot)} /><h2 className="font-bold text-[15px]">{label}</h2><span className="ml-auto tnum text-[13px] font-semibold text-stone-500">{cols[k].length}</span></div>
            <div className="space-y-3">
              {cols[k].length ? cols[k].map((o) => <Ticket key={o.id} o={o} items={vis(o)} T0={T0} all={st === "all"} act={act} onOut={(i) => setOutAsk({ o, i })} />)
                : <div className="rounded-xl border-2 border-dashed border-stone-200 py-8 text-center text-[13.5px] text-stone-400">Boʻsh</div>}
              {k === "served" && (
                <>
                  <div className="rounded-xl bg-white border border-stone-200 p-4">
                    <div className="flex items-center justify-between"><div className="font-semibold">Qozondagi osh</div><Button size="xs" variant="soft" onClick={() => setBatch(true)}>Yangi qozon</Button></div>
                    <div className="flex items-end gap-1.5 mt-2"><span className={cx("text-[34px] font-bold leading-none tnum", osh.left <= 20 && "text-brand")}>{osh.left}</span><span className="text-stone-500 pb-1 tnum">/ {osh.total} porsiya</span></div>
                    <div className="h-2 rounded-full bg-stone-100 mt-2 overflow-hidden"><div className={cx("h-full rounded-full transition-all", osh.left <= 20 ? "bg-brand" : "bg-green-600")} style={{ width: `${Math.min(100, (osh.left / Math.max(1, osh.total)) * 100)}%` }} /></div>
                    <div className="text-[12.5px] text-stone-500 mt-2">{osh.left === 0 ? "Osh menyuda yopilgan" : "Mijozlar menyusida koʻrinadi. 0 boʻlsa avtomatik yopiladi."}</div>
                    <div className="grid grid-cols-2 gap-2 mt-3"><Button size="sm" variant="soft" onClick={() => act("osh.adjust", { delta: -10 })}><Minus size={14} /> 10</Button><Button size="sm" variant="soft" onClick={() => act("osh.adjust", { delta: 10 })}><Plus size={14} /> 10</Button></div>
                  </div>
                  {Object.keys(agg).length > 0 && (
                    <div className="rounded-xl bg-white border border-stone-200 p-4">
                      <div className="font-semibold mb-1">Jami tayyorlash kerak</div>
                      {Object.entries(agg).sort((a, b) => b[1] - a[1]).map(([n, q]) => <div key={n} className="flex justify-between py-1.5 border-b border-stone-100 last:border-0 text-[14px]"><span>{n}</span><span className="font-bold tnum">{q}</span></div>)}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <Sheet open={!!outAsk} onClose={() => setOutAsk(null)} side="center" title="Taom tugadimi?"
        footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setOutAsk(null)}>Yoʻq</Button><Button className="flex-1" onClick={() => { const { o, i } = outAsk; setOutAsk(null); act("item.out", { id: o.id, itemId: i.id }, "Stop-listga qoʻshildi. Ofitsiant va mijozga xabar ketdi"); }}>Ha, tugadi</Button></div>}>
        {outAsk && <p className="text-[15px] text-stone-700">«{outAsk.i.name}» {outAsk.o.table}-stol buyurtmasidan olib tashlanadi va hisobga kirmaydi. Taom stop-listga tushadi, mijozga va ofitsiantga xabar boradi.</p>}
      </Sheet>
      <Sheet open={batch} onClose={() => setBatch(false)} side="center" title="Yangi qozon tayyor">
        <p className="text-[14.5px] text-stone-600 mb-3">Qozonda necha porsiya osh bor?</p>
        <div className="grid grid-cols-4 gap-2">{[50, 100, 150, 200].map((n) => <Button key={n} variant="soft" size="lg" onClick={() => { act("osh.batch", { size: n }, `Qozonda ${n} porsiya osh`); setBatch(false); }}>{n}</Button>)}</div>
      </Sheet>
    </div>
  );
}

function Ticket({ o, items, T0, all, act, onOut }) {
  const active = o.status === "new" || o.status === "cooking";
  const el = T0 - o.created;
  const norm = Math.max(1, ...live(o).map((i) => i.t)) * 60000;
  const level = !active ? "" : el > norm * 1.5 ? "late" : el > norm ? "warn" : "ok";
  const allDone = live(o).length > 0 && live(o).every((i) => i.done);
  const fresh = T0 - o.created < 25000 && o.status === "new";
  return (
    <div className={cx("rounded-xl bg-white border overflow-hidden", level === "late" ? "border-brand ring-alert" : "border-stone-200", o.status === "served" && "opacity-60", fresh && "ring-4 ring-brand/25")}>
      <div className={cx("px-3.5 py-2.5 flex items-center gap-3 border-b", level === "late" ? "bg-brand-50 border-brand/20" : level === "warn" ? "bg-amber-50 border-amber-200" : "bg-stone-50 border-stone-200")}>
        <div className="text-[30px] font-bold leading-none tnum">{o.table}</div>
        <div className="leading-tight min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-stone-700">№{o.no} · {hhmm(o.created)}</div>
          <div className="text-[12px] text-stone-500 truncate">{o.by === "ofitsiant" ? `ofitsiant ${o.byName}` : "mijoz (QR)"}</div>
        </div>
        <div className={cx("tnum font-bold text-[18px] px-2 py-0.5 rounded-lg", o.status === "served" ? "text-stone-500" : level === "late" ? "bg-brand text-white" : level === "warn" ? "bg-amber-500 text-white" : "text-stone-800")}>
          {o.status === "served" ? hhmm(o.servedAt) : o.status === "ready" ? dur(T0 - (o.readyAt || T0)) : dur(el)}
        </div>
      </div>
      {(o.mode === "olib" || o.note) && (
        <div className="px-3 pt-2.5 space-y-2">
          {o.mode === "olib" && <Badge tone="amber"><Package size={13} /> OLIB KETISH</Badge>}
          {o.note && <div className="rounded-lg bg-amber-100 text-amber-950 px-3 py-2 text-[14px] font-semibold flex gap-1.5"><StickyNote size={16} className="shrink-0 mt-0.5" />{o.note}</div>}
        </div>
      )}
      <div className="p-2">
        {items.map((i) => {
          const can = o.status === "cooking" && !i.out;
          return (
            <div key={i.id} onClick={() => can && act("item.toggle", { id: o.id, itemId: i.id })} className={cx("flex gap-2.5 items-start rounded-lg px-2 py-2 select-none", can && "cursor-pointer hover:bg-stone-50", i.done && !i.out && "bg-green-50", i.out && "opacity-40")}>
              <span className={cx("mt-0.5 w-6 h-6 rounded-md border-2 grid place-items-center shrink-0", i.done && !i.out ? "bg-green-600 border-green-600 text-white" : "border-stone-300")}>{i.done && !i.out && <CheckCheck size={14} />}</span>
              <span className="tnum font-bold text-[17px] w-8 shrink-0">{i.qty}×</span>
              <div className="flex-1 min-w-0">
                <div className={cx("font-semibold text-[15.5px] leading-tight", i.out && "line-through")}>{i.name}</div>
                {i.opts.length > 0 && <div className="text-[13.5px] font-semibold text-blue-700 mt-0.5">{i.opts.join(", ")}</div>}
                {i.note && <div className="mt-1 text-[13px] font-semibold bg-amber-100 text-amber-950 rounded px-1.5 py-0.5 inline-block">{i.note}</div>}
                {all && <div className="text-[11.5px] text-stone-400 mt-0.5">{STATION[i.station]}{i.out && (i.cancel ? " · bekor qilindi" : " · tugadi")}</div>}
              </div>
              {active && !i.out && <button onClick={(e) => { e.stopPropagation(); onOut(i); }} className="shrink-0 text-[12px] font-semibold text-brand hover:bg-brand-50 rounded-md px-1.5 py-1">Tugadi</button>}
            </div>
          );
        })}
      </div>
      <div className="px-2 pb-2">
        {o.status === "new" && <Button className="w-full" size="lg" onClick={() => act("order.accept", { id: o.id })}><Flame size={18} /> Qabul qilish</Button>}
        {o.status === "cooking" && <Button className={cx("w-full", allDone && "ring-ok")} size="lg" variant={allDone ? "success" : "soft"} onClick={() => act("order.ready", { id: o.id })}><HandPlatter size={18} /> Tayyor</Button>}
        {o.status === "ready" && <div className="flex gap-2"><Button variant="soft" size="lg" onClick={() => act("order.unready", { id: o.id })} title="Qaytarish"><Undo2 size={17} /></Button><Button variant="dark" size="lg" className="flex-1" onClick={() => act("order.handed", { id: o.id })}><CheckCheck size={17} /> {o.mode === "olib" ? "Mijozga berildi" : "Ofitsiant oldi"}</Button></div>}
        {o.status === "served" && <div className="text-center text-[12.5px] text-stone-500 py-1">Topshirildi{o.servedBy ? ` · ${o.servedBy}` : ""}</div>}
      </div>
    </div>
  );
}
