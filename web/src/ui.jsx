import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useCallback, useId } from "react";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import { X, Minus, Plus, Trash2, CircleCheck, TriangleAlert, Info, Soup, CupSoda, Salad, Beef, Croissant, UtensilsCrossed, Delete, LogOut, Loader2 } from "lucide-react";
import qrcode from "qrcode-generator";
import { cx, photoUrl, api, session, useLive } from "./lib.js";
import { LANGS, getLang, setLang, onLang, addRu } from "./i18n.js";

export const EASE = [0.22, 1, 0.36, 1];
export const SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.9 };
export const SOFT = { type: "spring", stiffness: 260, damping: 30 };

export function useWide(min = 640) {
  const q = `(min-width: ${min}px)`;
  const [w, setW] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const f = () => setW(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]);
  return w;
}

/* ---------- Bildirishnomalar ---------- */
let TOASTS = []; const subs = new Set();
export function toast(msg, kind = "info") {
  const t = { id: Math.random().toString(36).slice(2), msg, kind };
  TOASTS = [...TOASTS, t].slice(-3); subs.forEach((f) => f());
  setTimeout(() => { TOASTS = TOASTS.filter((x) => x.id !== t.id); subs.forEach((f) => f()); }, kind === "error" ? 5000 : 3200);
}
export function Toaster() {
  const list = useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => TOASTS);
  return (
    <div className="fixed top-3 left-0 right-0 z-[400] flex flex-col items-center gap-2 px-3 pointer-events-none print:hidden">
      <AnimatePresence initial={false}>
        {list.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.96, transition: { duration: 0.18 } }} transition={SPRING}
            className={cx("w-full max-w-[420px] rounded-2xl px-4 py-3 shadow-float text-[14px] font-medium flex gap-2.5 items-start", t.kind === "error" ? "bg-white text-stone-950 ring-1 ring-brand/20" : t.kind === "ok" ? "bg-white text-stone-950 ring-1 ring-stone-200" : "bg-stone-950 text-white")}>
            {t.kind === "ok" ? <CircleCheck size={18} className="text-green-600 shrink-0 mt-px" /> : t.kind === "error" ? <TriangleAlert size={18} className="text-brand shrink-0 mt-px" /> : <Info size={18} className="shrink-0 mt-px opacity-70" />}
            <span>{t.msg}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Tugmalar ---------- */
export function Button({ children, variant = "primary", size = "md", className = "", loading, ...p }) {
  const v = {
    primary: "bg-stone-950 text-white hover:bg-stone-800",
    dark: "bg-stone-950 text-white hover:bg-stone-800",
    brand: "bg-brand text-white hover:bg-brand-600",
    secondary: "bg-white text-stone-950 ring-1 ring-inset ring-stone-200 hover:bg-stone-50",
    soft: "bg-stone-100 text-stone-950 hover:bg-stone-200",
    success: "bg-green-600 text-white hover:bg-green-700",
    warning: "bg-amber-500 text-white hover:bg-amber-600",
    ghost: "text-stone-700 hover:bg-stone-100",
    danger: "bg-white text-brand ring-1 ring-inset ring-brand/25 hover:bg-brand-50",
  }[variant];
  const s = { xs: "h-8 px-3 text-[12.5px] gap-1.5", sm: "h-9 px-3.5 text-[13.5px] gap-1.5", md: "h-11 px-5 text-[14.5px] gap-2", lg: "h-[54px] px-6 text-[15.5px] gap-2" }[size];
  return (
    <button {...p} disabled={p.disabled || loading} className={cx("press inline-flex items-center justify-center rounded-full font-semibold transition-colors select-none disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap", v, s, className)}>
      {loading ? <Loader2 size={17} className="animate-spin" /> : children}
    </button>
  );
}
export function IconBtn({ children, className = "", ...p }) {
  return <button {...p} className={cx("press relative w-11 h-11 rounded-full grid place-items-center text-stone-950 hover:bg-stone-100 transition-colors", className)}>{children}</button>;
}

/* ---------- Oyna: telefonda pastdan suriladi (pastga tortib yopiladi), kompyuterda markazda ---------- */
export function Sheet({ open, onClose, children, title, footer, side = "bottom", wide = false, closable = true, bare = false }) {
  const isWide = useWide();
  const drag = useDragControls();
  useEffect(() => {
    if (!open) return;
    const f = (e) => e.key === "Escape" && closable && onClose?.();
    window.addEventListener("keydown", f);
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", f); document.body.style.overflow = o; };
  }, [open, onClose, closable]);
  const mode = side === "right" ? "right" : side === "center" || isWide ? "center" : "bottom";
  const anim = {
    bottom: { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } },
    center: { initial: { opacity: 0, scale: 0.96, y: 12 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.97, y: 8 } },
    right: { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } },
  }[mode];
  const wrap = { bottom: "items-end justify-center", center: "items-center justify-center p-3", right: "items-stretch justify-end" }[mode];
  const panel = {
    bottom: "w-full max-w-[600px] rounded-t-[28px] max-h-[92dvh]",
    center: cx("w-full rounded-[28px] max-h-[90dvh]", wide ? "max-w-[640px]" : "max-w-[460px]"),
    right: "h-full w-full sm:w-[480px]",
  }[mode];
  const startDrag = (e) => mode === "bottom" && closable && drag.start(e);
  return (
    <AnimatePresence>
      {open && (
        <div className={cx("fixed inset-0 z-[200] flex", wrap)}>
          <motion.div className="absolute inset-0 bg-stone-950/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} onClick={() => closable && onClose?.()} />
          <motion.div role="dialog" aria-modal="true" className={cx("relative bg-white flex flex-col shadow-2xl overflow-hidden", panel)}
            {...anim} transition={mode === "center" ? { duration: 0.26, ease: EASE } : SPRING}
            drag={mode === "bottom" && closable ? "y" : false} dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(e, i) => { if (i.offset.y > 110 || i.velocity.y > 650) onClose?.(); }}>
            {mode === "bottom" && <div onPointerDown={startDrag} className="absolute top-0 inset-x-0 h-6 z-20 touch-none cursor-grab"><div className="mx-auto mt-2 w-10 h-1.5 rounded-full bg-stone-300" /></div>}
            {!bare && (title || closable) && (
              <div onPointerDown={startDrag} className={cx("flex items-center gap-3 px-5 pb-3 shrink-0 touch-none", mode === "bottom" ? "pt-6" : "pt-5")}>
                <div className="font-bold text-[19px] tracking-tight flex-1 min-w-0 truncate">{title}</div>
                {closable && <button onPointerDown={(e) => e.stopPropagation()} onClick={onClose} aria-label="Yopish" className="press w-9 h-9 -mr-1.5 rounded-full grid place-items-center bg-stone-100 hover:bg-stone-200 text-stone-600"><X size={18} /></button>}
              </div>
            )}
            <div className={cx("overflow-y-auto flex-1 min-h-0 overscroll-contain", bare ? "" : "px-5 pb-5")}>{children}</div>
            {footer && <div className="shrink-0 px-5 pt-3 bg-white pb-[max(14px,env(safe-area-inset-bottom))] shadow-[0_-1px_0_rgba(9,9,11,.06)]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Stepper({ value, onChange, min = 1, max = 50, size = "md", dark = false }) {
  const h = size === "sm" ? "h-8 w-8" : "h-[54px] w-12";
  return (
    <div className={cx("inline-flex items-center rounded-full", dark ? "bg-stone-950 text-white" : "bg-stone-100")}>
      <button aria-label="Kamaytirish" onClick={() => onChange(Math.max(min, value - 1))} className={cx(h, "press grid place-items-center rounded-full")}>{value <= 1 && min === 0 ? <Trash2 size={size === "sm" ? 14 : 17} /> : <Minus size={size === "sm" ? 14 : 18} />}</button>
      <span className={cx("tnum font-semibold text-center overflow-hidden", size === "sm" ? "min-w-[20px] text-[14px]" : "min-w-[26px] text-[17px]")}>
        <AnimatePresence mode="popLayout" initial={false}><motion.span key={value} className="inline-block" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.16 }}>{value}</motion.span></AnimatePresence>
      </span>
      <button aria-label="Koʻpaytirish" onClick={() => onChange(Math.min(max, value + 1))} className={cx(h, "press grid place-items-center rounded-full")}><Plus size={size === "sm" ? 14 : 18} /></button>
    </div>
  );
}

/* ---------- Kategoriya tablari (kulrang "tabletka" silliq suriladi) ---------- */
export function PillTabs({ items, value, onChange, className = "" }) {
  const outer = useRef(null), refs = useRef({}); const id = useId();
  useEffect(() => { const el = refs.current[value], o = outer.current; if (el && o) o.scrollTo({ left: Math.max(0, el.offsetLeft - o.clientWidth / 2 + el.offsetWidth / 2), behavior: "smooth" }); }, [value]);
  return (
    <div ref={outer} className={cx("overflow-x-auto no-scrollbar", className)}>
      <div className="inline-flex gap-1 px-4 py-2.5 min-w-full">
        {items.map((it) => (
          <button key={it.key} ref={(el) => (refs.current[it.key] = el)} onClick={() => onChange(it.key)} className={cx("relative h-10 px-4 rounded-full text-[15px] whitespace-nowrap font-medium transition-colors", value === it.key ? "text-stone-950" : "text-stone-500 hover:text-stone-950")}>
            {value === it.key && <motion.span layoutId={"pill" + id} className="absolute inset-0 rounded-full bg-stone-100" transition={SPRING} />}
            <span className="relative">{it.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
export const UnderlineTabs = PillTabs;

/* ---------- Segment tanlov ---------- */
export function Segmented({ items, value, onChange, className = "", size = "md" }) {
  const id = useId();
  return (
    <div className={cx("relative flex p-1 rounded-full bg-stone-100", className)}>
      {items.map((it) => (
        <button key={it.key} onClick={() => onChange(it.key)}
          className={cx("relative flex-1 flex items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-colors", size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-[14px]", value === it.key ? "text-stone-950" : "text-stone-500 hover:text-stone-800")}>
          {value === it.key && <motion.span layoutId={"seg" + id} className="absolute inset-0 rounded-full bg-white shadow-sm" transition={SPRING} />}
          <span className="relative flex items-center gap-1.5">{it.icon && <it.icon size={16} />}{it.label}
            {it.badge ? <span className="tnum min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-white text-[11px] leading-5 text-center">{it.badge}</span> : null}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Brend ---------- */
export function Logo({ size = 40, className = "" }) { return <img src="/logo.webp" alt="Shu Shu Osh" width={size} height={size} className={cx("object-contain shrink-0", className)} style={{ width: size, height: size }} />; }
export function Wordmark({ className = "" }) { return <span className={cx("font-display font-extrabold tracking-tight", className)}>SHUSHU <span className="text-brand">OSH</span></span>; }

const CAT_ICON = { osh: UtensilsCrossed, suyuq: Soup, quyuq: Soup, kabob: Beef, non: Croissant, salat: Salad, ichimlik: CupSoda };
export function DishImg({ m, className = "", iconSize = 30, pad = "p-2" }) {
  const url = photoUrl(m);
  const [err, setErr] = useState(false);
  const [ok, setOk] = useState(false);
  if (url && !err) return (
    <div className={cx("relative overflow-hidden img-soft", className)}>
      {!ok && <div className="absolute inset-0 skeleton" />}
      <img src={url} alt={m.name} loading="lazy" decoding="async" onLoad={() => setOk(true)} onError={() => setErr(true)} className={cx("absolute inset-0 w-full h-full object-contain mix-blend-multiply transition duration-500", pad, ok ? "opacity-100 scale-100" : "opacity-0 scale-[1.03]")} />
    </div>
  );
  const Ic = CAT_ICON[m.cat] || UtensilsCrossed;
  return <div className={cx("relative overflow-hidden bg-stone-100 grid place-items-center text-stone-400", className)}><Ic size={iconSize} strokeWidth={1.5} /></div>;
}

export function QR({ text, size = 140, className = "" }) {
  const q = React.useMemo(() => { const x = qrcode(0, "M"); x.addData(text); x.make(); const n = x.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (x.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return { n, d }; }, [text]);
  return <svg width={size} height={size} viewBox={`-2 -2 ${q.n + 4} ${q.n + 4}`} shapeRendering="crispEdges" className={className} role="img" aria-label={text}><rect x="-2" y="-2" width={q.n + 4} height={q.n + 4} fill="#fff" /><path d={q.d} fill="#111" /></svg>;
}

export const Badge = ({ children, tone = "stone", className = "" }) => {
  const t = { stone: "bg-stone-100 text-stone-700", red: "bg-brand-50 text-brand-700", green: "bg-green-50 text-green-700", amber: "bg-amber-50 text-amber-800", blue: "bg-blue-50 text-blue-700", dark: "bg-stone-950 text-white" }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold leading-tight", t, className)}>{children}</span>;
};

export function Field({ label, hint, children, className = "" }) {
  return <label className={cx("block", className)}><span className="block text-[13px] font-medium text-stone-600 mb-1.5">{label}</span>{children}{hint && <span className="block text-[12px] text-stone-500 mt-1">{hint}</span>}</label>;
}
export const inputCls = "w-full h-11 rounded-xl border border-stone-300 bg-white px-3.5 text-[15px] outline-none focus:border-stone-950 focus:ring-2 focus:ring-stone-950/10 transition";

/* Paydo bo'luvchi blok (ro'yxatlarda silliq kirish/chiqish) */
export const Appear = ({ children, className = "", delay = 0, ...p }) => (
  <motion.div layout initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }} transition={{ ...SOFT, delay }} className={className} {...p}>{children}</motion.div>
);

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
      <div className={cx("flex justify-center gap-4 mb-7", error && "shake")}>{[0, 1, 2, 3].map((i) => <motion.span key={i} animate={{ scale: i < v.length ? 1.15 : 1 }} transition={SPRING} className={cx("w-3.5 h-3.5 rounded-full transition-colors", i < v.length ? "bg-stone-950" : "bg-stone-200")} />)}</div>
      <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((d, i) => d === "" ? <span key={i} /> : (
          <button key={i} disabled={disabled} onClick={() => (d === "del" ? setV(v.slice(0, -1)) : press(d))}
            className="press h-[64px] rounded-full bg-stone-100 hover:bg-stone-200 active:bg-stone-300 text-[24px] font-semibold tnum grid place-items-center disabled:opacity-40 transition-colors">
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
  useMenuRu(data?.menu);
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
      <div className="min-h-[100dvh] bg-white grid place-items-center px-5 py-10">
        <div className="fixed top-4 right-4"><LangSwitch size="sm" /></div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="w-full max-w-[340px] text-center">
          <Logo size={72} className="mx-auto" />
          <h1 className="text-[28px] font-bold tracking-tight mt-4">{ROLE_TITLE[role]}</h1>
          <p className="text-[15px] text-stone-500 mt-1 mb-8">{role === "admin" ? "Parolni kiriting" : role === "waiter" ? "Shaxsiy PIN-kodingizni kiriting" : "PIN-kodni kiriting"}</p>
          {role === "admin" ? (
            <form onSubmit={(e) => { e.preventDefault(); pw && login(pw); }}>
              <input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} placeholder="Parol" className={inputCls + " h-[54px] rounded-full px-5 text-center"} />
              <Button className="w-full mt-3" size="lg" loading={busy} disabled={!pw}>Kirish</Button>
            </form>
          ) : <PinPad onSubmit={login} disabled={busy} error={err} />}
          <div className="min-h-[22px] mt-5 text-[14px] font-medium text-brand">{err}</div>
        </motion.div>
      </div>
    );
  }
  if (!data) return <div className="min-h-[100dvh] grid place-items-center text-stone-400"><Loader2 className="animate-spin" /></div>;
  return children({ data, act, me: data.me, token: auth.token, logout, online: status === "online", mustChange: auth.mustChange });
}

export function Online({ online }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[12.5px] font-medium", online ? "text-stone-500" : "text-brand")}>
      <span className="relative flex w-2 h-2">{online && <span className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-50" />}<span className={cx("relative w-2 h-2 rounded-full", online ? "bg-green-500" : "bg-brand")} /></span>
      {online ? "Onlayn" : "Qayta ulanmoqda…"}
    </span>
  );
}
export function LogoutBtn({ onClick }) { return <IconBtn onClick={onClick} title="Chiqish" aria-label="Chiqish" className="text-stone-500"><LogOut size={18} /></IconBtn>; }

/* ---------- Til tanlash: Oʻz · Ўз · Ру ---------- */
export function LangSwitch({ className = "", size = "md" }) {
  const [l, setL] = useState(getLang()); const id = useId();
  useEffect(() => onLang(setL), []);
  return (
    <div translate="no" className={cx("relative inline-flex p-1 rounded-full bg-stone-100 shrink-0", className)}>
      {LANGS.map(([k, lab]) => (
        <button key={k} onClick={() => setLang(k)} aria-label={k === "uz" ? "Oʻzbekcha (lotin)" : k === "kr" ? "Ўзбекча (кирилл)" : "Русский"}
          className={cx("relative rounded-full font-semibold transition-colors", size === "sm" ? "h-7 px-2.5 text-[12.5px]" : "h-9 px-3 text-[13.5px]", l === k ? "text-stone-950" : "text-stone-500")}>
          {l === k && <motion.span layoutId={"lang" + id} className="absolute inset-0 rounded-full bg-white shadow-sm" transition={SPRING} />}
          <span className="relative">{lab}</span>
        </button>
      ))}
    </div>
  );
}
/* Menyudagi admin kiritgan ruscha nomlarni tarjimaga qoʻshish */
export function useMenuRu(menu) {
  useEffect(() => { if (!menu) return; const m = {}; menu.forEach((x) => { if (x.nameRu) m[x.name] = x.nameRu; if (x.descRu && x.desc) m[x.desc] = x.descRu; }); addRu(m); }, [menu]);
}
