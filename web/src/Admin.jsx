import React, { useEffect, useMemo, useRef, useState } from "react";
import { LayoutDashboard, FileSpreadsheet, Award, ExternalLink as Ext, ChartColumn, BookOpen, Users, QrCode, Settings, Camera, Pencil, Trash2, Plus, Copy, ExternalLink, Printer, RefreshCw, Star, TriangleAlert, CircleCheck, Link2, Unlink, TrendingUp, Receipt, Timer, Armchair } from "lucide-react";
import { api, useNow, mins, hhmm, num, fmt, cx, sum, avg, sod, billOf, PAY_FULL, PAYS, WD, MON, photoUrl } from "./lib.js";
import { motion, AnimatePresence } from "framer-motion";
import { ReportsPage, TeamPage, CountUp, Bars, HBar } from "./Reports.jsx";
import { LangSwitch, Button, Sheet, Segmented, Logo, Online, LogoutBtn, Badge, DishImg, QR, Field, inputCls, toast, Wordmark } from "./ui.jsx";

const TABS = [["stats", "Bugun", LayoutDashboard, "Jonli koʻrsatkichlar"], ["reports", "Hisobotlar", FileSpreadsheet, "Istalgan kun va soat boʻyicha · Excel · chop etish"], ["team", "Ofitsiantlar faoliyati", Award, "Har bir ofitsiantning ishi, baholari va ish vaqti"], ["menu", "Menyu", BookOpen, "Taomlar, narxlar va rasmlar"], ["staff", "Xodimlar", Users, "Ofitsiantlar, telefon raqamlar, stollar"], ["qr", "QR / NFC", QrCode, "Stollar uchun QR kodlar"], ["settings", "Sozlamalar", Settings, "Restoran, parol, Telegram bot"]];
const STATION = { oshxona: "Oshxona", mangal: "Mangal", bar: "Bar" };

export default function Admin(props) {
  const { data, logout, online, mustChange } = props;
  const [tab, setTab] = useState(() => (mustChange ? "settings" : "stats"));
  const [staffSel, setStaffSel] = useState(null);
  const d = new Date(sod(Date.now()));
  const cur = TABS.find((t) => t[0] === tab);
  const go = (k) => { setTab(k); window.scrollTo({ top: 0 }); };
  const openStaff = (id) => { setStaffSel(id); go("team"); };
  const dateStr = `${["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"][d.getDay()]}, ${d.getDate()}-${MON[d.getMonth()]}`;
  return (
    <div className="min-h-[100dvh] bg-stone-50 lg:flex">
      {/* Yon panel (kompyuter) */}
      <aside className="hidden lg:flex flex-col w-[264px] shrink-0 h-[100dvh] sticky top-0 bg-white shadow-[1px_0_0_rgba(9,9,11,.06)] px-4 py-5 print:hidden">
        <div className="flex items-center gap-3 px-2">
          <Logo size={44} />
          <div className="leading-tight min-w-0"><div className="font-bold text-[17px] tracking-tight truncate">{data.settings.name}</div><div className="text-[12.5px] text-stone-500">{dateStr}</div></div>
        </div>
        <nav className="mt-7 space-y-1 flex-1">
          {TABS.map(([k, l, Ic], i) => (
            <motion.button key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }} onClick={() => go(k)}
              className={cx("relative w-full h-12 px-4 rounded-2xl flex items-center gap-3 text-[14.5px] font-semibold transition-colors", tab === k ? "text-white" : "text-stone-600 hover:bg-stone-100 hover:text-stone-950")}>
              {tab === k && <motion.span layoutId="sidenav" className="absolute inset-0 rounded-2xl bg-stone-950" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <Ic size={19} className="relative" /><span className="relative">{l}</span>
            </motion.button>
          ))}
        </nav>
        <div className="space-y-3 px-2">
          <LangSwitch size="sm" />
          <a href="/demo" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[13px] text-stone-500 hover:text-stone-950"><Ext size={14} /> Barcha ekranlar (taqdimot)</a>
          <div className="flex items-center justify-between"><Online online={online} /><LogoutBtn onClick={logout} /></div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        {/* Telefon/planshet: yuqori panel */}
        <header className="lg:hidden bg-white/90 backdrop-blur-xl sticky top-0 z-30 shadow-[0_1px_0_rgba(9,9,11,.06)] print:hidden">
          <div className="px-4 h-[64px] flex items-center gap-3">
            <Logo size={38} />
            <div className="leading-tight min-w-0 flex-1"><div className="font-bold text-[16px] truncate">{data.settings.name}</div><div className="text-[12px] text-stone-500">{dateStr}</div></div>
            <LangSwitch size="sm" /><LogoutBtn onClick={logout} />
          </div>
          <nav className="px-3 pb-2.5 flex gap-1 overflow-x-auto no-scrollbar">
            {TABS.map(([k, l, Ic]) => <button key={k} onClick={() => go(k)} className={cx("relative h-10 px-4 rounded-full flex items-center gap-2 text-[14px] font-semibold whitespace-nowrap transition-colors", tab === k ? "text-white" : "text-stone-500")}>{tab === k && <motion.span layoutId="admintab" className="absolute inset-0 rounded-full bg-stone-950" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}<span className="relative flex items-center gap-2"><Ic size={16} />{l}</span></button>)}
          </nav>
        </header>
        <main className="max-w-[1320px] mx-auto p-4 lg:p-8">
          <motion.div key={"h" + tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="mb-5 hidden lg:block print:hidden">
            <h1 className="text-[30px] font-bold tracking-tight leading-tight">{cur[1]}</h1>
            <p className="text-[14.5px] text-stone-500 mt-0.5">{cur[3]}</p>
          </motion.div>
          {data.auth?.adminDefault && <div className="mb-4 rounded-[20px] bg-amber-50 px-4 py-3 text-[14px] text-amber-950 flex items-center gap-3 print:hidden"><TriangleAlert size={18} className="shrink-0" /><span className="flex-1">Standart admin paroli ishlatilmoqda. Xavfsizlik uchun uni darhol oʻzgartiring.</span>{tab !== "settings" && <Button size="sm" variant="dark" onClick={() => go("settings")}>Oʻzgartirish</Button>}</div>}
          {data.demo && (tab === "stats" || tab === "reports" || tab === "team") && <div className="mb-4 rounded-[20px] bg-blue-50 px-4 py-3 text-[14px] text-blue-950 print:hidden">Hozir namunaviy maʼlumotlar koʻrsatilmoqda (14 kunlik). Haqiqiy ishni boshlashdan oldin «Sozlamalar» boʻlimida ularni tozalang.</div>}
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
            {tab === "stats" && <Stats {...props} openStaff={openStaff} />}
            {tab === "reports" && <ReportsPage {...props} openStaff={openStaff} />}
            {tab === "team" && <TeamPage {...props} initial={staffSel} />}
            {tab === "menu" && <MenuAdmin {...props} />}
            {tab === "staff" && <StaffAdmin {...props} />}
            {tab === "qr" && <QrAdmin {...props} />}
            {tab === "settings" && <SettingsAdmin {...props} />}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

const Card = ({ title, sub, right, children, className = "" }) => (
  <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.1 }} className={cx("rounded-[24px] bg-white shadow-soft p-5", className)}>
    {(title || right) && <div className="flex items-start gap-3 mb-3"><div className="flex-1"><h3 className="font-bold text-[15.5px]">{title}</h3>{sub && <p className="text-[13px] text-stone-500">{sub}</p>}</div>{right}</div>}
    {children}
  </motion.section>
);
const Kpi = ({ label, value, n, format, sub, icon: Ic, i = 0 }) => (
  <motion.div initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 30, delay: i * 0.06 }} whileHover={{ y: -3 }} className="rounded-[24px] bg-white shadow-soft p-5">
    <div className="flex items-center gap-2.5 text-[13px] text-stone-500"><span className="w-9 h-9 rounded-full bg-stone-100 text-stone-700 grid place-items-center"><Ic size={17} /></span>{label}</div>
    <div className="text-[26px] font-bold tnum mt-3 leading-none tracking-tight flex flex-wrap items-baseline gap-x-1.5 gap-y-1"><span className="whitespace-nowrap">{n != null ? <CountUp value={n} format={format === fmt ? num : format} /> : value}</span>{n != null && format === fmt && <span className="text-[14px] font-semibold text-stone-500">soʻm</span>}</div>
    {sub && <div className="text-[12.5px] text-stone-500 mt-1.5">{sub}</div>}
  </motion.div>
);

/* ==================== Koʻrsatkichlar ==================== */
function Stats({ data, openStaff }) {
  const T0 = useNow(30000);
  const d0 = sod(T0);
  const sales = (data.allSales || []).filter((x) => x.closed >= d0);
  const rev = sum(sales.map((x) => x.total));
  const hist = data.history || [];
  const yest = hist.find((x) => x.d === d0 - 864e5);
  const busy = data.tables.filter((t) => t.sid);
  const openSum = sum(busy.map((t) => billOf(data.orders.filter((o) => o.sid === t.sid), data.settings.svc).total));
  const rv30 = (data.reviews || []).filter((r) => r.at >= d0 - 30 * 864e5);
  const hours = Array.from({ length: 16 }, (_, i) => i + 8);
  const byHour = hours.map((h) => sum(sales.filter((x) => new Date(x.closed).getHours() === h).map((x) => x.total)));
  const hMax = Math.max(1, ...byHour);
  const days = hist.filter((x) => x.d < d0).slice(-13).concat([{ d: d0, rev, today: true }]);
  const dMax = Math.max(1, ...days.map((x) => x.rev));
  const top = {}; sales.forEach((x) => x.items.forEach((i) => { top[i.mid] = top[i.mid] || { name: i.name, qty: 0, amt: 0 }; top[i.mid].qty += i.qty; top[i.mid].amt += i.amt; }));
  const tops = Object.values(top).sort((a, b) => b.amt - a.amt).slice(0, 8); const tMax = Math.max(1, ...tops.map((x) => x.amt));
  const pays = {}; sales.forEach((x) => (pays[x.pay] = (pays[x.pay] || 0) + x.total)); const pTot = sum(Object.values(pays)) || 1;
  const prep = avg((data.stats || []).map((x) => x.m));
  const F = data.funnel || {};
  const waiters = data.staff.map((w) => {
    const ws = sales.filter((x) => x.waiterId === w.id); const wr = rv30.filter((r) => r.waiterId === w.id);
    return { ...w, tables: data.tables.filter((t) => t.waiterId === w.id).length, checks: ws.length, rev: sum(ws.map((x) => x.total)), rating: wr.length ? avg(wr.map((r) => r.stars)) : null, nr: wr.length };
  });
  const stop = data.menu.filter((m) => !m.on);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        <Kpi i={0} icon={TrendingUp} label="Bugungi tushum" n={rev} format={fmt} sub={yest ? `kecha jami: ${fmt(yest.rev)}` : "yopilgan cheklar"} />
        <Kpi i={1} icon={Receipt} label="Cheklar" n={sales.length} format={num} sub={`oʻrtacha ${fmt(sales.length ? rev / sales.length : 0)}`} />
        <Kpi i={2} icon={Armchair} label="Hozir zalda" value={`${busy.length} / ${data.tables.length}`} sub={`ochiq hisoblar: ${fmt(openSum)}`} />
        <Kpi i={3} icon={Timer} label="Oʻrtacha tayyorlash" value={prep ? `${prep.toFixed(1).replace(".", ",")} daq` : "—"} sub="buyurtmadan tayyor boʻlguncha" />
        <Kpi i={4} icon={Star} label="Mijozlar bahosi" value={rv30.length ? avg(rv30.map((r) => r.stars)).toFixed(1).replace(".", ",") : "—"} sub={`oxirgi 30 kun, ${rv30.length} ta baho`} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Soatlar boʻyicha tushum" sub="Bugun yopilgan cheklar">
          <Bars height={190} data={byHour.map((v, i) => ({ k: hours[i], label: `${hours[i]}:00`, short: hours[i], v }))} hi={new Date(T0).getHours()} format={fmt} />
        </Card>
        <Card title="Oxirgi 14 kun" sub="Kunlik tushum">
          <Bars height={190} color="bg-stone-300" data={days.map((x) => ({ k: x.d, label: x.today ? "Bugun" : new Date(x.d).toLocaleDateString("ru-RU"), short: x.today ? "Bugun" : WD[new Date(x.d).getDay()], v: x.rev }))} hi={d0} format={fmt} />
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Eng koʻp tushum keltirgan taomlar" sub="Bugun">
          {tops.length ? tops.map((x, i) => <HBar key={x.name} label={x.name} value={x.amt} max={tMax} right={`${x.qty} ta · ${num(x.amt)}`} delay={0.2 + i * 0.05} />) : <Empty />}
        </Card>
        <Card title="Toʻlov usullari" sub="Bugun">
          {Object.keys(PAY_FULL).map((k, i) => <HBar key={k} label={PAY_FULL[k]} value={pays[k] || 0} max={pTot} right={fmt(pays[k] || 0)} color="bg-brand" delay={0.2 + i * 0.06} />)}
          <div className="mt-3 pt-3 border-t border-stone-100 text-[13px] text-stone-600 space-y-1">
            <div className="flex justify-between"><span>QR/NFC orqali kirganlar</span><span className="tnum">{F.scan || 0}</span></div>
            <div className="flex justify-between"><span>Buyurtma berilgan</span><span className="tnum">{F.sent || 0}</span></div>
            <div className="flex justify-between"><span>Toʻlangan hisoblar</span><span className="tnum">{F.paid || 0}</span></div>
          </div>
        </Card>
        <Card title="Oshxona" sub="Bugun">
          <div className="text-[14px] space-y-2">
            <div className="flex justify-between"><span className="text-stone-600">Qozondagi osh</span><span className="tnum font-semibold">{data.osh.left} / {data.osh.total}</span></div>
            <div className="flex justify-between"><span className="text-stone-600">Tugagan taomlar (bugun)</span><span className="tnum font-semibold">{(data.outLog || []).length}</span></div>
            <div className="flex justify-between"><span className="text-stone-600">Bekor qilingan pozitsiyalar</span><span className="tnum font-semibold">{(data.cancelLog || []).length}</span></div>
          </div>
          <div className="mt-3 text-[13px] text-stone-500">Hozir stop-listda:</div>
          <div className="flex flex-wrap gap-1.5 mt-1.5">{stop.length ? stop.map((m) => <Badge key={m.id} tone="red">{m.name}</Badge>) : <span className="text-[13.5px] text-green-700">hammasi bor</span>}</div>
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Ofitsiantlar" sub="Bugungi natijalar · bosing — batafsil">
          <div className="overflow-x-auto"><table className="w-full text-[14px]">
            <thead><tr className="text-left text-[12.5px] text-stone-500 border-b border-stone-200"><th className="py-2 font-medium">Ism</th><th className="font-medium">Stollar</th><th className="font-medium">Cheklar</th><th className="font-medium text-right">Tushum</th><th className="font-medium text-right">Baho</th><th className="font-medium text-right">Telegram</th></tr></thead>
            <tbody>{waiters.map((w) => <tr key={w.id} onClick={() => openStaff?.(w.id)} className="border-b border-stone-100 last:border-0 cursor-pointer hover:bg-stone-50"><td className="py-2 font-medium">{w.name}{!w.active && <span className="text-stone-400"> (oʻchirilgan)</span>}</td><td className="tnum">{w.tables}</td><td className="tnum">{w.checks}</td><td className="text-right tnum">{num(w.rev)}</td><td className="text-right tnum">{w.rating ? `${w.rating.toFixed(1)} (${w.nr})` : "—"}</td><td className="text-right">{w.tg ? <Badge tone="green">ulangan</Badge> : <Badge>yoʻq</Badge>}</td></tr>)}</tbody>
          </table></div>
        </Card>
        <Card title="Mijozlar fikri" sub="Oxirgi baholar">
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
            {(data.reviews || []).slice().reverse().slice(0, 30).map((r) => (
              <div key={r.id} className="text-[14px] border-b border-stone-100 pb-2 last:border-0">
                <div className="flex items-center gap-2"><span className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= r.stars ? "fill-amber-400 text-amber-400" : "text-stone-300"} />)}</span><span className="text-[12.5px] text-stone-500">{r.table}-stol · {data.staff.find((w) => w.id === r.waiterId)?.name || ""} · {new Date(r.at).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</span></div>
                {r.text && <div className="mt-0.5">{r.text}</div>}
              </div>
            ))}
            {!(data.reviews || []).length && <Empty text="Hali baho yoʻq" />}
          </div>
        </Card>
      </div>
    </div>
  );
}
const Empty = ({ text = "Hali maʼlumot yoʻq" }) => <div className="text-[14px] text-stone-500 py-4">{text}</div>;

/* ==================== Menyu ==================== */
function resizeImage(file) {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const W = 800, H = 600, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); const k = Math.max(W / img.width, H / img.height); const w = img.width * k, h = img.height * k; g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); let u = c.toDataURL("image/webp", 0.8); if (!u.startsWith("data:image/webp")) u = c.toDataURL("image/jpeg", 0.82); res(u); }; img.src = r.result; };
    r.readAsDataURL(file);
  });
}
function MenuAdmin({ data, act, token }) {
  const [edit, setEdit] = useState(null);
  const fileRef = useRef(null); const target = useRef(null);
  const upload = async (file) => {
    try { const u = await resizeImage(file); await api("/api/admin/photo", { body: { mid: target.current, data: u }, token }); toast("Rasm yangilandi", "ok"); }
    catch (e) { toast(e.message || "Rasm yuklanmadi", "error"); }
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3"><div className="flex-1 text-[14px] text-stone-600">Narx va mavjudlik oʻzgarishi mijozlar menyusida darhol koʻrinadi.</div><Button onClick={() => setEdit({ new: true, cat: data.cats[0][0], station: "oshxona", t: 10, w: "1 porsiya" })}><Plus size={17} /> Yangi taom</Button></div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
      {data.cats.map(([k, label]) => {
        const items = data.menu.filter((m) => m.cat === k); if (!items.length) return null;
        return (
          <Card key={k} title={label}>
            <div className="divide-y divide-stone-100 -my-1">
              {items.map((m) => (
                <div key={m.id} className={cx("flex items-center gap-3 py-2.5", !m.on && "opacity-60")}>
                  <button onClick={() => { target.current = m.id; fileRef.current?.click(); }} className="relative group shrink-0" title="Rasmni almashtirish">
                    <DishImg m={m} className="w-16 h-12 rounded-lg" iconSize={18} />
                    <span className="absolute inset-0 rounded-lg bg-black/50 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition"><Camera size={16} /></span>
                  </button>
                  <div className="flex-1 min-w-0"><div className="font-semibold text-[14.5px] truncate">{m.name}</div><div className="text-[12.5px] text-stone-500 truncate">{STATION[m.station]} · {m.w} · ~{m.t} daq{!m.photo && " · rasm yoʻq"}</div></div>
                  <PriceInput value={m.price} onSave={(v) => act("menu.update", { mid: m.id, patch: { price: v } }, "Narx saqlandi")} />
                  <Switch on={m.on} onChange={(v) => act("menu.update", { mid: m.id, patch: { on: v } })} />
                  <button onClick={() => setEdit({ ...m })} className="p-2 rounded-lg hover:bg-stone-100 text-stone-500" title="Tahrirlash"><Pencil size={16} /></button>
                </div>
              ))}
            </div>
          </Card>
        );
      })}
      {edit && <DishEdit item={edit} data={data} act={act} token={token} onClose={() => setEdit(null)} />}
    </div>
  );
}
function PriceInput({ value, onSave }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const save = () => { const n = Number(String(v).replace(/\D/g, "")); if (n !== value && n >= 0) onSave(n); else setV(String(value)); };
  return <input value={num(Number(String(v).replace(/\D/g, "")) || 0)} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} inputMode="numeric" className="w-[104px] h-9 rounded-lg border border-stone-300 px-2.5 text-right tnum text-[14px] outline-none focus:border-stone-900" />;
}
export function Switch({ on, onChange }) {
  return <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cx("relative w-11 h-6 rounded-full transition-colors shrink-0", on ? "bg-green-500" : "bg-stone-300")}><span className={cx("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300", on ? "left-[22px]" : "left-0.5")} /></button>;
}
function DishEdit({ item, data, act, onClose }) {
  const [f, setF] = useState({ name: item.name || "", desc: item.desc || "", nameRu: item.nameRu || "", descRu: item.descRu || "", price: item.price ?? "", cat: item.cat, station: item.station, t: item.t, w: item.w || "", tag: item.tag || "" });
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    setBusy(true);
    try {
      const patch = { ...f, price: Number(String(f.price).replace(/\D/g, "")), t: Number(f.t) };
      if (item.new) await act("menu.add", { item: patch }, "Taom qoʻshildi"); else await act("menu.update", { mid: item.id, patch }, "Saqlandi");
      onClose();
    } catch (e) {} finally { setBusy(false); }
  };
  return (
    <Sheet open onClose={onClose} side="right" title={item.new ? "Yangi taom" : "Taomni tahrirlash"}
      footer={<div className="flex gap-2">{!item.new && <Button variant="danger" onClick={() => setDel(true)}><Trash2 size={16} /></Button>}<Button variant="secondary" className="flex-1" onClick={onClose}>Bekor</Button><Button className="flex-1" loading={busy} onClick={save}>Saqlash</Button></div>}>
      <div className="space-y-3.5">
        <Field label="Nomi"><input value={f.name} onChange={set("name")} className={inputCls} /></Field>
        <Field label="Tavsif"><textarea value={f.desc} onChange={set("desc")} rows={2} className={inputCls + " h-auto py-2.5 resize-none"} /></Field>
        <div className="rounded-2xl bg-stone-50 p-3 space-y-2.5">
          <div className="text-[12.5px] text-stone-500">Ixtiyoriy — ruscha menyu uchun. Kirill yozuvi avtomatik.</div>
          <Field label="Ruscha nomi"><input value={f.nameRu} onChange={set("nameRu")} className={inputCls} translate="no" /></Field>
          <Field label="Ruscha tavsif"><textarea value={f.descRu} onChange={set("descRu")} rows={2} className={inputCls + " h-auto py-2.5 resize-none"} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Narx (soʻm)"><input value={f.price} onChange={set("price")} inputMode="numeric" className={inputCls + " tnum"} /></Field>
          <Field label="Hajmi"><input value={f.w} onChange={set("w")} placeholder="1 porsiya" className={inputCls} /></Field>
          <Field label="Boʻlim"><select value={f.cat} onChange={set("cat")} className={inputCls}>{data.cats.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Qayerda tayyorlanadi"><select value={f.station} onChange={set("station")} className={inputCls}>{Object.entries(STATION).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Tayyorlash vaqti (daq)"><input value={f.t} onChange={set("t")} inputMode="numeric" className={inputCls + " tnum"} /></Field>
          <Field label="Belgi" hint="Masalan: Ommabop, Yangi"><input value={f.tag} onChange={set("tag")} className={inputCls} /></Field>
        </div>
        {!item.new && <p className="text-[13px] text-stone-500">Rasmni almashtirish uchun roʻyxatdagi rasm ustiga bosing.</p>}
      </div>
      <Sheet open={del} onClose={() => setDel(false)} side="center" title="Taomni oʻchirasizmi?" footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setDel(false)}>Yoʻq</Button><Button className="flex-1" onClick={async () => { try { await act("menu.delete", { mid: item.id }, "Oʻchirildi"); setDel(false); onClose(); } catch (e) {} }}>Oʻchirish</Button></div>}>
        <p className="text-[14.5px] text-stone-700">«{item.name}» menyudan butunlay oʻchiriladi. Vaqtincha yoʻq boʻlsa, oʻchirish oʻrniga stop-listga qoʻyish yaxshiroq.</p>
      </Sheet>
    </Sheet>
  );
}

/* ==================== Xodimlar va stollar ==================== */
const fmtPhone = (v) => { const d = String(v || "").replace(/\D/g, ""); const x = d.startsWith("998") ? d.slice(3) : d; if (!x) return ""; return "+998 " + [x.slice(0, 2), x.slice(2, 5), x.slice(5, 7), x.slice(7, 9)].filter(Boolean).join(" "); };
const phoneInput = (v) => { let d = String(v || "").replace(/\D/g, ""); if (d.startsWith("998")) d = d.slice(3); return d.slice(0, 9); };
function PhoneField({ value, onChange, className = "" }) {
  return (
    <div className={cx("flex items-center rounded-xl border border-stone-300 bg-white focus-within:border-stone-900 focus-within:ring-2 focus-within:ring-stone-900/10 transition", className)}>
      <span className="pl-3.5 pr-1 text-[15px] text-stone-500 tnum">+998</span>
      <input value={fmtPhone(value).replace(/^\+998 ?/, "")} onChange={(e) => onChange(phoneInput(e.target.value))} inputMode="tel" placeholder="90 123 45 67" className="flex-1 min-w-0 h-11 bg-transparent pr-3 text-[15px] outline-none tnum" />
    </div>
  );
}
function TgStatus({ w }) {
  if (!w.hasPhone) return <span className="text-amber-700">raqam kiritilmagan</span>;
  if (!w.tg) return <span className="text-stone-500">botda roʻyxatdan oʻtmagan</span>;
  return w.onShift ? <span className="text-green-700">🟢 ishda</span> : <span className="text-stone-600">bot ulangan · ishda emas</span>;
}

function StaffAdmin({ data, act }) {
  const [add, setAdd] = useState({ name: "", pin: "", phone: "" });
  const [edit, setEdit] = useState(null);
  const [pins, setPins] = useState({ kitchenPin: data.auth?.kitchenPin || "", cashierPin: data.auth?.cashierPin || "" });
  const active = data.staff.filter((w) => w.active);
  const zones = [...new Set(data.tables.map((t) => t.zone))];
  const botUrl = data.settings.botUrl;
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_1fr] items-start">
      <div className="space-y-3">
        <Card title="Ofitsiantlar" sub="Telefon raqamini kiriting — ofitsiant botda shu raqam bilan roʻyxatdan oʻtadi">
          <div className="divide-y divide-stone-100 -my-1">
            {data.staff.map((w) => (
              <div key={w.id} className="py-3 flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-full bg-stone-100 grid place-items-center font-bold text-stone-600 shrink-0">{w.name[0]}{w.onShift && <span className="absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full bg-green-500 ring-2 ring-white" />}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[14.5px]">{w.name}{!w.active && <span className="text-stone-400 font-normal"> · oʻchirilgan</span>}</div>
                  <div className="text-[12.5px] text-stone-500 tnum">{w.phone ? fmtPhone(w.phone) : "—"} · PIN {w.pin} · {data.tables.filter((t) => t.waiterId === w.id).length} stol</div>
                  <div className="text-[12.5px]"><TgStatus w={w} /></div>
                </div>
                <Switch on={w.active} onChange={(v) => act("staff.update", { id: w.id, patch: { active: v } })} />
                <button onClick={() => setEdit({ ...w, phone: phoneInput(w.phone) })} className="p-2 rounded-full hover:bg-stone-100 text-stone-500" aria-label="Tahrirlash"><Pencil size={16} /></button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[1fr_88px] gap-2 mt-3 pt-3 border-t border-stone-100">
            <input value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="Ism" className={inputCls} />
            <input value={add.pin} onChange={(e) => setAdd({ ...add, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="PIN" inputMode="numeric" className={inputCls + " text-center tnum"} />
            <PhoneField value={add.phone} onChange={(v) => setAdd({ ...add, phone: v })} />
            <Button onClick={async () => { try { await act("staff.add", { ...add, phone: "998" + add.phone }, "Ofitsiant qoʻshildi"); setAdd({ name: "", pin: "", phone: "" }); } catch (e) {} }}><Plus size={17} /> Qoʻshish</Button>
          </div>
          <div className="mt-4 rounded-2xl bg-stone-50 p-4 flex gap-4 items-center">
            {botUrl && <QR text={botUrl} size={96} className="rounded-lg shrink-0" />}
            <ol className="text-[13px] text-stone-600 space-y-1 list-decimal pl-4">
              <li>Ofitsiant QR ni skanerlaydi yoki <b>@{data.settings.botUsername || "bot"}</b> ni ochib <b>Start</b> bosadi.</li>
              <li><b>«Telefon raqamni yuborish»</b> tugmasini bosadi.</li>
              <li>Raqam shu yerdagi bilan bir xil boʻlsa — <b>«Roziman»</b> bosadi va ishga tayyor.</li>
            </ol>
          </div>
        </Card>
        <Card title="Oshxona va kassa PIN-kodlari">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Oshxona"><input value={pins.kitchenPin} onChange={(e) => setPins({ ...pins, kitchenPin: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" className={inputCls + " tnum text-center"} /></Field>
            <Field label="Kassa"><input value={pins.cashierPin} onChange={(e) => setPins({ ...pins, cashierPin: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" className={inputCls + " tnum text-center"} /></Field>
          </div>
          <Button className="mt-3" variant="dark" onClick={() => act("auth.pins", pins, "PIN-kodlar saqlandi")}>Saqlash</Button>
          <p className="text-[12.5px] text-stone-500 mt-2">PIN oʻzgarsa, oʻsha qurilmalarda qaytadan kirish kerak boʻladi.</p>
        </Card>
      </div>
      <Card title="Stollarni ofitsiantlarga biriktirish" sub="Mijoz chaqirsa, avval shu ofitsiantga xabar boradi. Javob boʻlmasa — hammaga">
        {zones.map((z) => {
          const ts = data.tables.filter((t) => t.zone === z);
          return (
            <div key={z} className="mb-4 last:mb-0">
              <div className="flex items-center gap-2 mb-2"><div className="font-semibold text-[14.5px] flex-1">{z}</div>
                <select value="" onChange={(e) => { const id = e.target.value; if (id) ts.forEach((t) => act("table.assign", { n: t.n, waiterId: id })); }} className="h-8 rounded-lg border border-stone-300 px-2 text-[13px] bg-white"><option value="">Butun zonani…</option>{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ts.map((t) => (
                  <label key={t.n} className="rounded-lg border border-stone-200 px-2.5 py-2">
                    <div className="text-[13px] font-semibold">{t.n}-stol</div>
                    <select value={t.waiterId || ""} onChange={(e) => act("table.assign", { n: t.n, waiterId: e.target.value })} className="w-full mt-1 h-8 rounded-md border border-stone-200 text-[13px] bg-white">{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </Card>
      {edit && (
        <Sheet open onClose={() => setEdit(null)} side="center" title="Ofitsiant"
          footer={<div className="flex gap-2"><Button variant="danger" onClick={async () => { try { await act("staff.delete", { id: edit.id }, "Oʻchirildi"); setEdit(null); } catch (e) {} }}><Trash2 size={16} /></Button><Button variant="secondary" className="flex-1" onClick={() => setEdit(null)}>Bekor</Button><Button className="flex-1" onClick={async () => { try { await act("staff.update", { id: edit.id, patch: { name: edit.name, pin: edit.pin, phone: "998" + edit.phone } }, "Saqlandi"); setEdit(null); } catch (e) {} }}>Saqlash</Button></div>}>
          <div className="space-y-3">
            <Field label="Ism"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={inputCls} /></Field>
            <Field label="PIN (4 raqam)"><input value={edit.pin} onChange={(e) => setEdit({ ...edit, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" className={inputCls + " tnum"} /></Field>
            <Field label="Telefon raqam" hint="Raqam oʻzgarsa, ofitsiant botda qayta roʻyxatdan oʻtadi"><PhoneField value={edit.phone} onChange={(v) => setEdit({ ...edit, phone: v })} /></Field>
            {edit.tg && <Button variant="secondary" size="sm" onClick={async () => { await act("staff.update", { id: edit.id, patch: { unlinkTg: true } }, "Botdan uzildi"); setEdit(null); }}><Unlink size={15} /> Botdan uzish</Button>}
          </div>
        </Sheet>
      )}
    </div>
  );
}

/* ==================== QR / NFC ==================== */
function QrAdmin({ data, act }) {
  const [base, setBase] = useState(data.settings.publicUrl || window.location.origin);
  const [regen, setRegen] = useState(null);
  const saved = data.settings.publicUrl || window.location.origin;
  const local = /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\./.test(saved);
  const link = (t) => `${saved}/t/${t.n}-${t.code}`;
  return (
    <div className="space-y-3">
      <Card title="Sayt manzili" sub="QR kodlar va NFC stikerlar shu manzil bilan yasaladi">
        <div className="flex gap-2"><input value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://shushuosh.uz" className={inputCls + " font-mono text-[14px]"} /><Button variant="dark" onClick={() => act("settings.update", { patch: { publicUrl: base.trim() } }, "Manzil saqlandi")}>Saqlash</Button></div>
        {local && <div className="mt-2 rounded-lg bg-amber-50 text-amber-950 text-[13.5px] px-3 py-2 flex gap-2"><TriangleAlert size={16} className="shrink-0 mt-px" />Bu manzil faqat shu kompyuter yoki Wi-Fi ichida ishlaydi. Mijozlar telefoni ochishi uchun internetdagi manzilni (masalan, https://shushuosh.uz) kiriting.</div>}
      </Card>
      <div className="flex items-center gap-3 print:hidden"><div className="flex-1 text-[14px] text-stone-600">Har bir stolning kodi alohida. Kod bilmagan odam boshqa stol nomidan buyurtma bera olmaydi.</div><Button variant="secondary" onClick={() => window.print()}><Printer size={16} /> Hammasini chop etish</Button></div>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-5 print:hidden">
        {data.tables.map((t) => (
          <div key={t.n} className="rounded-xl bg-white border border-stone-200 p-3 text-center">
            <div className="font-bold">{t.n}-stol</div><div className="text-[12px] text-stone-500 mb-1">{t.zone}</div>
            <QR text={link(t)} size={132} className="mx-auto" />
            <div className="font-mono text-[10.5px] text-stone-500 break-all mt-1">{link(t).replace(/^https?:\/\//, "")}</div>
            <div className="flex gap-1 justify-center mt-2">
              <button onClick={async () => { try { await navigator.clipboard.writeText(link(t)); toast("Havola nusxalandi", "ok"); } catch (e) { toast("Nusxalab boʻlmadi", "error"); } }} className="p-2 rounded-lg hover:bg-stone-100" title="Nusxalash"><Copy size={15} /></button>
              <a href={link(t)} target="_blank" rel="noreferrer" className="p-2 rounded-lg hover:bg-stone-100" title="Ochish"><ExternalLink size={15} /></a>
              <button onClick={() => setRegen(t.n)} className="p-2 rounded-lg hover:bg-stone-100" title="Yangi kod"><RefreshCw size={15} /></button>
            </div>
          </div>
        ))}
      </div>
      <Card title="NFC stikerga yozish" className="print:hidden">
        <ol className="list-decimal pl-5 text-[14px] space-y-1 text-stone-700">
          <li>NTAG213 yoki NTAG215 stiker oling (Telegram/Uzum’da arzon sotiladi).</li>
          <li>Telefonga «NFC Tools» ilovasini oʻrnating → <b>Write</b> → <b>Add a record</b> → <b>URL</b>.</li>
          <li>Yuqoridagi stol havolasini nusxalab qoʻying va telefonni stikerga tekkizing.</li>
          <li>Boshqa telefon bilan tekshiring: menyu shu stol raqami bilan ochilishi kerak.</li>
          <li>Oxirida <b>Lock tag</b> bilan qulflang — begona odam havolani oʻzgartira olmaydi.</li>
        </ol>
      </Card>
      <div className="print-area print-only">
        <div className="grid grid-cols-3 gap-4">
          {data.tables.map((t) => (
            <div key={t.n} className="border border-black rounded-xl p-3 text-center break-inside-avoid" style={{ pageBreakInside: "avoid" }}>
              <img src="/logo.webp" alt="" className="w-12 h-12 mx-auto object-contain" />
              <div className="font-display font-extrabold text-[15px]">SHUSHU <span className="text-brand">OSH</span></div>
              <div className="text-[10px] mb-1">Menyu · Buyurtma · Ofitsiantni chaqirish</div>
              <QR text={link(t)} size={150} className="mx-auto" />
              <div className="text-[10px] mt-1">Skanerlang yoki telefonni NFC belgisiga tekkizing</div>
              <div className="text-[26px] font-bold mt-1">{t.n}-STOL</div>
            </div>
          ))}
        </div>
      </div>
      <Sheet open={!!regen} onClose={() => setRegen(null)} side="center" title={`${regen}-stol uchun yangi kod`}
        footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setRegen(null)}>Bekor</Button><Button className="flex-1" onClick={() => { act("table.regen", { n: regen }, "Yangi kod yaratildi"); setRegen(null); }}>Yaratish</Button></div>}>
        <p className="text-[14.5px] text-stone-700">Eski QR kod va NFC stiker ishlamay qoladi. Stolga yangi QR chop etib qoʻyishingiz va NFC stikerni qayta yozishingiz kerak boʻladi.</p>
      </Sheet>
    </div>
  );
}

/* ==================== Sozlamalar ==================== */
function SettingsAdmin({ data, act }) {
  const [f, setF] = useState({ name: data.settings.name, svc: data.settings.svc, escalateSec: data.settings.escalateSec || 60 });
  const [pw, setPw] = useState({ old: "", next: "", rep: "" });
  const [wipe, setWipe] = useState(false); const [word, setWord] = useState("");
  const [owner, setOwner] = useState(() => phoneInput((data.settings.ownerPhones || [])[0] || ""));
  return (
    <div className="grid gap-3 lg:grid-cols-2 items-start">
      <Card title="Restoran">
        <div className="space-y-3">
          <Field label="Nomi"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Xizmat haqi, %" hint="Faqat zalda ovqatlanganlarga"><input value={f.svc} onChange={(e) => setF({ ...f, svc: e.target.value.replace(/\D/g, "") })} inputMode="numeric" className={inputCls + " tnum"} /></Field>
            <Field label="Javob kutish, soniya" hint="Shundan soʻng chaqiruv hammaga ketadi"><input value={f.escalateSec} onChange={(e) => setF({ ...f, escalateSec: e.target.value.replace(/\D/g, "") })} inputMode="numeric" className={inputCls + " tnum"} /></Field>
          </div>
          <Button variant="dark" onClick={() => act("settings.update", { patch: { name: f.name, svc: Number(f.svc), escalateSec: Number(f.escalateSec) } }, "Saqlandi")}>Saqlash</Button>
        </div>
      </Card>
      <Card title="Admin paroli">
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (pw.next !== pw.rep) return toast("Yangi parollar mos emas", "error"); try { await act("auth.password", { old: pw.old, next: pw.next }, "Parol oʻzgartirildi"); setPw({ old: "", next: "", rep: "" }); } catch (e) {} }}>
          <Field label="Joriy parol"><input type="password" autoComplete="current-password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} className={inputCls} /></Field>
          <Field label="Yangi parol" hint="Kamida 8 belgi"><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={inputCls} /></Field>
          <Field label="Yangi parolni takrorlang"><input type="password" autoComplete="new-password" value={pw.rep} onChange={(e) => setPw({ ...pw, rep: e.target.value })} className={inputCls} /></Field>
          <Button variant="dark" disabled={!pw.old || !pw.next}>Oʻzgartirish</Button>
        </form>
      </Card>
      <Card title="Telegram bot" sub="Ofitsiantlarga chaqiruvlar, egasiga smena hisoboti va mijozlar baholari">
        {data.settings.botOn ? (
          <div className="space-y-3 text-[14px]">
            <div className="flex items-center gap-2"><CircleCheck size={17} className="text-green-600" /> Bot ishlayapti: <b>@{data.settings.botUsername || "…"}</b></div>
            <div>Ulangan ofitsiantlar: <b>{data.staff.filter((w) => w.tg).length} / {data.staff.filter((w) => w.active).length}</b></div>
            <div className="pt-1">
              <div className="font-semibold mb-1.5">Egasining telefon raqami</div>
              <div className="flex gap-2"><PhoneField className="flex-1" value={owner} onChange={setOwner} /><Button variant="dark" onClick={() => act("tg.owner", { phones: owner ? ["998" + owner] : [] }, "Saqlandi")}>Saqlash</Button></div>
              <p className="text-[12.5px] text-stone-500 mt-1.5">Egasi botda <b>Start</b> → <b>«Telefon raqamni yuborish»</b> ni bossa, smena hisobotlari, baholar va ogohlantirishlar unga keladi.</p>
            </div>
            <div>Egasi: {data.settings.ownerLinked ? <b className="text-green-700">ulangan ({data.settings.ownerLinked})</b> : <span className="text-stone-500">hali ulanmagan</span>}
              {data.settings.ownerLinked > 0 && <button className="ml-2 text-[13px] font-semibold text-brand" onClick={() => act("tg.owner", { reset: true }, "Egasi uzildi")}>uzish</button>}</div>
          </div>
        ) : (
          <div className="text-[14px] text-stone-700 space-y-2">
            <div className="flex items-center gap-2 text-amber-800"><TriangleAlert size={17} /> Bot hali ulanmagan</div>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Telegramda <b>@BotFather</b> ga yozing → <b>/newbot</b> → nom bering.</li>
              <li>Berilgan tokenni server papkasidagi <b>.env</b> fayliga yozing: <code className="bg-stone-100 px-1 rounded">BOT_TOKEN=...</code></li>
              <li>Serverni qayta ishga tushiring.</li>
            </ol>
          </div>
        )}
      </Card>
      <Card title="Maʼlumotlar">
        {data.settings.db ? <p className="text-[14px] text-green-800 bg-green-50 rounded-2xl px-4 py-3 flex gap-2"><CircleCheck size={18} className="shrink-0 mt-px" />Maʼlumotlar doimiy bazada saqlanadi — server qayta ishga tushsa ham oʻchmaydi.</p>
          : <p className="text-[14px] text-amber-900 bg-amber-50 rounded-2xl px-4 py-3">Doimiy baza ulanmagan. Bepul serverda qayta ishga tushganda maʼlumotlar boshlangʻich holatga qaytadi. Ulash: serverda <b>DATABASE_URL</b> (Neon) sozlamasi.</p>}
        {data.demo ? (
          <div className="mt-3"><p className="text-[14px] text-stone-700 mb-2">Hozir namunaviy buyurtmalar, savdolar va baholar bor. Haqiqiy ishni boshlashdan oldin ularni oʻchiring. Menyu, xodimlar, stollar va QR kodlar saqlanib qoladi.</p><Button variant="danger" onClick={() => setWipe(true)}><Trash2 size={16} /> Namunaviy maʼlumotlarni tozalash</Button></div>
        ) : <div className="mt-3"><Button variant="danger" size="sm" onClick={() => setWipe(true)}>Barcha savdo tarixini tozalash</Button></div>}
      </Card>
      <Sheet open={wipe} onClose={() => { setWipe(false); setWord(""); }} side="center" title="Maʼlumotlarni tozalash"
        footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setWipe(false)}>Bekor</Button><Button className="flex-1" disabled={word !== "TOZALASH"} onClick={async () => { try { await act("data.wipe", {}, "Tozalandi. Ish boshlashga tayyor"); setWipe(false); setWord(""); } catch (e) {} }}>Tozalash</Button></div>}>
        <p className="text-[14.5px] text-stone-700">Barcha buyurtmalar, savdolar, baholar va smenalar oʻchiriladi. Bu amalni qaytarib boʻlmaydi. Tasdiqlash uchun <b>TOZALASH</b> deb yozing.</p>
        <input value={word} onChange={(e) => setWord(e.target.value)} className={inputCls + " mt-3"} />
      </Sheet>
    </div>
  );
}
