import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useCallback } from "react";
import { X, Minus, Plus, Trash2, CircleCheck, TriangleAlert, Info, Soup, CupSoda, Salad, Beef, Croissant, UtensilsCrossed, Delete, LogOut, Wifi, WifiOff, Loader2 } from "lucide-react";
import qrcode from "qrcode-generator";
import { cx, photoUrl, api, session, useLive } from "./lib.js";

/* ---------- Bildirishnomalar ---------- */
let TOASTS = []; const subs = new Set();
export function toast(msg, kind = "info") {
  const t = { id: Math.random().toString(36).slice(2), msg, kind };
  TOASTS = [...TOASTS, t].slice(-3); subs.forEach((f) => f());
  setTimeout(() => { TOASTS = TOASTS.filter((x) => x.id !== t.id); subs.forEach((f) => f()); }, kind === "error" ? 5000 : 3500);
}
export function Toaster() {
  const list = useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => TOASTS);
  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[400] flex flex-col gap-2 w-[min(420px,calc(100vw-24px))] pointer-events-none print:hidden">
      {list.map((t) => (
        <div key={t.id} className={cx("toast-in rounded-xl px-4 py-3 shadow-lg text-[14px] font-medium flex gap-2.5 items-start border",
          t.kind === "ok" ? "bg-white border-green-200 text-stone-900" : t.kind === "error" ? "bg-white border-red-200 text-stone-900" : "bg-stone-900 border-stone-900 text-white")}>
          {t.kind === "ok" ? <CircleCheck size={18} className="text-green-600 shrink-0 mt-px" /> : t.kind === "error" ? <TriangleAlert size={18} className="text-brand shrink-0 mt-px" /> : <Info size={18} className="shrink-0 mt-px opacity-70" />}
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Tugmalar ---------- */
export function Button({ children, variant = "primary", size = "md", className = "", loading, ...p }) {
  const v = {
    primary: "bg-brand text-white hover:bg-brand-600 active:bg-brand-700",
    dark: "bg-stone-900 text-white hover:bg-stone-800",
    secondary: "bg-white text-stone-900 border border-stone-300 hover:bg-stone-50",
    soft: "bg-stone-100 text-stone-900 hover:bg-stone-200",
    success: "bg-green-600 text-white hover:bg-green-700",
    warning: "bg-amber-500 text-white hover:bg-amber-600",
    ghost: "text-stone-700 hover:bg-stone-100",
    danger: "bg-white text-brand border border-brand/30 hover:bg-brand-50",
  }[variant];
  const s = { xs: "h-8 px-2.5 text-[12.5px] rounded-lg gap-1.5", sm: "h-9 px-3 text-[13.5px] rounded-lg gap-1.5", md: "h-11 px-4 text-[14.5px] rounded-xl gap-2", lg: "h-[52px] px-5 text-[15.5px] rounded-xl gap-2" }[size];
  return (
    <button {...p} disabled={p.disabled || loading} className={cx("inline-flex items-center justify-center font-semibold transition-colors select-none disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap", v, s, className)}>
      {loading ? <Loader2 size={17} className="animate-spin" /> : children}
    </button>
  );
}

/* ---------- Oyna (pastdan chiqadigan / markaz / o'ng) ---------- */
export function Sheet({ open, onClose, children, title, footer, side = "bottom", wide = false, closable = true }) {
  useEffect(() => {
    if (!open) return;
    const f = (e) => e.key === "Escape" && closable && onClose?.();
    window.addEventListener("keydown", f);
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", f); document.body.style.overflow = o; };
  }, [open, onClose, closable]);
  if (!open) return null;
  const pos = side === "right"
    ? "right-0 top-0 h-full w-full sm:w-[480px] sheet-right"
    : side === "center"
      ? cx("left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-24px)] rounded-2xl max-h-[90vh] fade-in", wide ? "max-w-[640px]" : "max-w-[440px]")
      : cx("bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[600px] rounded-t-2xl max-h-[92vh] sheet-up", "sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:max-w-[520px] sm:w-[calc(100vw-24px)]");
  return (
    <div className="fixed inset-0 z-[200]">
      <div className="absolute inset-0 bg-black/40 fade-in" onClick={() => closable && onClose?.()} />
      <div className={cx("absolute bg-white flex flex-col shadow-2xl", pos)} role="dialog" aria-modal="true">
        {(title || closable) && (
          <div className="flex items-center gap-3 px-5 pt-4 pb-3 shrink-0">
            <div className="font-semibold text-[17px] flex-1 min-w-0 truncate">{title}</div>
            {closable && <button onClick={onClose} aria-label="Yopish" className="w-9 h-9 -mr-2 rounded-full grid place-items-center hover:bg-stone-100 text-stone-500"><X size={20} /></button>}
          </div>
        )}
        <div className="overflow-y-auto px-5 pb-5 flex-1 min-h-0 overscroll-contain">{children}</div>
        {footer && <div className="shrink-0 border-t border-stone-200 px-5 py-3 bg-white pb-[max(12px,env(safe-area-inset-bottom))] rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, min = 1, max = 50, size = "md" }) {
  const h = size === "sm" ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="inline-flex items-center rounded-full bg-stone-100">
      <button aria-label="Kamaytirish" onClick={() => onChange(Math.max(min, value - 1))} className={cx(h, "grid place-items-center rounded-full hover:bg-stone-200")}>{value <= 1 && min === 0 ? <Trash2 size={size === "sm" ? 14 : 16} /> : <Minus size={size === "sm" ? 14 : 16} />}</button>
      <span className={cx("tnum font-semibold text-center", size === "sm" ? "min-w-[20px] text-[14px]" : "min-w-[28px] text-[16px]")}>{value}</span>
      <button aria-label="Koʻpaytirish" onClick={() => onChange(Math.min(max, value + 1))} className={cx(h, "grid place-items-center rounded-full hover:bg-stone-200")}><Plus size={size === "sm" ? 14 : 16} /></button>
    </div>
  );
}

/* ---------- Pastki chiziqli kategoriya tablari (siljuvchi indikator) ---------- */
export function UnderlineTabs({ items, value, onChange, className = "" }) {
  const outer = useRef(null), refs = useRef({});
  const [bar, setBar] = useState({ left: 0, width: 0 });
  const measure = useCallback(() => { const el = refs.current[value]; if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth }); }, [value]);
  useLayoutEffect(measure, [measure, items.length]);
  useEffect(() => { document.fonts?.ready?.then(measure); window.addEventListener("resize", measure); return () => window.removeEventListener("resize", measure); }, [measure]);
  useEffect(() => { const el = refs.current[value], o = outer.current; if (el && o) o.scrollTo({ left: Math.max(0, el.offsetLeft - 16), behavior: "smooth" }); }, [value]);
  return (
    <div ref={outer} className={cx("overflow-x-auto no-scrollbar", className)}>
      <div className="relative inline-flex gap-5 px-4 min-w-full border-b border-stone-200">
        {items.map((it) => (
          <button key={it.key} ref={(el) => (refs.current[it.key] = el)} onClick={() => onChange(it.key)}
            className={cx("py-3 text-[14.5px] whitespace-nowrap font-semibold transition-colors", value === it.key ? "text-stone-900" : "text-stone-500 hover:text-stone-800")}>{it.label}</button>
        ))}
        <span className="absolute bottom-0 h-[2.5px] rounded-full bg-brand" style={{ left: bar.left, width: bar.width, transition: "left .35s cubic-bezier(.22,1,.36,1), width .35s cubic-bezier(.22,1,.36,1)" }} />
      </div>
    </div>
  );
}

/* ---------- Segment tanlov ---------- */
export function Segmented({ items, value, onChange, className = "", size = "md" }) {
  const refs = useRef({}); const [bar, setBar] = useState(null);
  const measure = useCallback(() => { const el = refs.current[value]; if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth }); }, [value]);
  useLayoutEffect(measure, [measure, items.length]);
  useEffect(() => { window.addEventListener("resize", measure); return () => window.removeEventListener("resize", measure); }, [measure]);
  return (
    <div className={cx("relative flex p-1 rounded-xl bg-stone-100", className)}>
      {bar && <span className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm" style={{ left: bar.left, width: bar.width, transition: "left .3s cubic-bezier(.22,1,.36,1), width .3s cubic-bezier(.22,1,.36,1)" }} />}
      {items.map((it) => (
        <button key={it.key} ref={(el) => (refs.current[it.key] = el)} onClick={() => onChange(it.key)}
          className={cx("relative z-10 flex-1 flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors", size === "sm" ? "h-8 px-2.5 text-[13px]" : "h-10 px-3 text-[14px]", value === it.key ? "text-stone-900" : "text-stone-500")}>
          {it.icon && <it.icon size={16} />}{it.label}
          {it.badge ? <span className="tnum min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-white text-[11px] leading-5 text-center">{it.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* ---------- Brend ---------- */
export function Logo({ size = 40, className = "" }) { return <img src="/logo.webp" alt="Shu Shu Osh" width={size} height={size} className={cx("object-contain shrink-0", className)} style={{ width: size, height: size }} />; }
export function Wordmark({ className = "" }) { return <span className={cx("font-display font-extrabold tracking-tight", className)}>SHUSHU <span className="text-brand">OSH</span></span>; }

const CAT_ICON = { osh: UtensilsCrossed, suyuq: Soup, quyuq: Soup, kabob: Beef, non: Croissant, salat: Salad, ichimlik: CupSoda };
export function DishImg({ m, className = "", iconSize = 30 }) {
  const url = photoUrl(m);
  const [err, setErr] = useState(false);
  if (url && !err) return <div className={cx("relative overflow-hidden bg-stone-50", className)}><img src={url} alt={m.name} loading="lazy" onError={() => setErr(true)} className="absolute inset-0 w-full h-full object-contain" /></div>;
  const Ic = CAT_ICON[m.cat] || UtensilsCrossed;
  return <div className={cx("relative overflow-hidden bg-stone-100 grid place-items-center text-stone-400", className)}><Ic size={iconSize} strokeWidth={1.5} /></div>;
}

export function QR({ text, size = 140, className = "" }) {
  const q = React.useMemo(() => { const x = qrcode(0, "M"); x.addData(text); x.make(); const n = x.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (x.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return { n, d }; }, [text]);
  return <svg width={size} height={size} viewBox={`-2 -2 ${q.n + 4} ${q.n + 4}`} shapeRendering="crispEdges" className={className} role="img" aria-label={text}><rect x="-2" y="-2" width={q.n + 4} height={q.n + 4} fill="#fff" /><path d={q.d} fill="#111" /></svg>;
}

export const Badge = ({ children, tone = "stone", className = "" }) => {
  const t = { stone: "bg-stone-100 text-stone-700", red: "bg-brand-50 text-brand-700", green: "bg-green-50 text-green-700", amber: "bg-amber-50 text-amber-800", blue: "bg-blue-50 text-blue-700", dark: "bg-stone-900 text-white" }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-semibold leading-tight", t, className)}>{children}</span>;
};

export function Field({ label, hint, children, className = "" }) {
  return <label className={cx("block", className)}><span className="block text-[13px] font-medium text-stone-600 mb-1.5">{label}</span>{children}{hint && <span className="block text-[12px] text-stone-500 mt-1">{hint}</span>}</label>;
}
export const inputCls = "w-full h-11 rounded-xl border border-stone-300 bg-white px-3.5 text-[15px] outline-none focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10 transition";

/* ---------- PIN klaviaturasi ---------- */
export function PinPad({ onSubmit, disabled, error }) {
  const [v, setV] = useState("");
  useEffect(() => { if (error) setV(""); }, [error]);
  const press = (d) => { if (disabled) return; const n = (v + d).slice(0, 4); setV(n); if (n.length === 4) setTimeout(() => { onSubmit(n); setV(""); }, 90); };
  useEffect(() => {
    const f = (e) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace") setV((x) => x.slice(0, -1)); };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  });
  return (
    <div>
      <div className={cx("flex justify-center gap-3.5 mb-6", error && "shake")}>{[0, 1, 2, 3].map((i) => <span key={i} className={cx("w-3.5 h-3.5 rounded-full transition", i < v.length ? "bg-stone-900" : "bg-stone-200")} />)}</div>
      <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((d, i) => d === "" ? <span key={i} /> : (
          <button key={i} disabled={disabled} onClick={() => (d === "del" ? setV(v.slice(0, -1)) : press(d))}
            className="h-[60px] rounded-2xl bg-stone-100 hover:bg-stone-200 active:bg-stone-300 text-[24px] font-semibold tnum grid place-items-center disabled:opacity-40 transition">
            {d === "del" ? <Delete size={22} /> : d}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Xodimlar ilovasi qobig'i: kirish + jonli ma'lumot ---------- */
const ROLE_TITLE = { kitchen: "Oshxona", waiter: "Ofitsiant", cashier: "Kassa", admin: "Boshqaruv paneli" };
export function StaffApp({ role, children }) {
  const store = session(role);
  const [auth, setAuth] = useState(() => store.get());
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState("");
  const url = auth ? `/api/staff/events?token=${encodeURIComponent(auth.token)}` : null;
  const { data, status } = useLive(url);
  useEffect(() => { if (status === "logout") { store.clear(); setAuth(null); toast("Sessiya tugadi. Qaytadan kiring"); } }, [status]);
  useEffect(() => { document.title = `${ROLE_TITLE[role]} · Shu Shu Osh`; }, [role]);
  const login = async (secret) => {
    setBusy(true); setErr("");
    try { const r = await api("/api/login", { body: { role, secret } }); store.set(r); setAuth(r); setPw(""); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  const logout = async () => { try { await api("/api/logout", { body: {}, token: auth.token }); } catch (e) {} store.clear(); setAuth(null); };
  const act = useCallback(async (type, payload, okMsg) => {
    try { const r = await api("/api/staff/action", { body: { type, payload }, token: auth?.token }); if (okMsg) toast(okMsg, "ok"); return r; }
    catch (e) { if (e.status === 401) { store.clear(); setAuth(null); } toast(e.message, "error"); throw e; }
  }, [auth]);

  if (!auth) {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center px-4 py-10">
        <div className="w-full max-w-[360px] bg-white rounded-2xl border border-stone-200 shadow-sm p-7 text-center">
          <Logo size={64} className="mx-auto" />
          <div className="mt-3 text-[13px] font-medium text-stone-500">Shu Shu Osh</div>
          <h1 className="text-[22px] font-bold mt-0.5">{ROLE_TITLE[role]}</h1>
          <p className="text-[14px] text-stone-500 mt-1 mb-6">{role === "admin" ? "Parolni kiriting" : role === "waiter" ? "Shaxsiy PIN-kodingizni kiriting" : "PIN-kodni kiriting"}</p>
          {role === "admin" ? (
            <form onSubmit={(e) => { e.preventDefault(); pw && login(pw); }}>
              <input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} placeholder="Parol" className={inputCls} />
              <Button className="w-full mt-3" size="lg" loading={busy} disabled={!pw}>Kirish</Button>
            </form>
          ) : <PinPad onSubmit={login} disabled={busy} error={err} />}
          <div className="min-h-[22px] mt-4 text-[13.5px] font-medium text-brand">{err}</div>
        </div>
      </div>
    );
  }
  if (!data) return <div className="min-h-screen grid place-items-center text-stone-500"><Loader2 className="animate-spin" /></div>;
  return children({ data, act, me: data.me, token: auth.token, logout, online: status === "online", mustChange: auth.mustChange });
}

export function Online({ online }) {
  return online ? <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-green-700"><Wifi size={14} /> Onlayn</span>
    : <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand"><WifiOff size={14} /> Aloqa yoʻq — qayta ulanmoqda</span>;
}
export function LogoutBtn({ onClick }) { return <Button variant="ghost" size="sm" onClick={onClick} title="Chiqish"><LogOut size={16} /><span className="hidden sm:inline">Chiqish</span></Button>; }
