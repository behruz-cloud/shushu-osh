import { now, uid, sum, rnd, sod, code, digits, hashPassword, stableCode } from "./util.js";

export const ZONES = [
  { id: "deraza", name: "Deraza oldi", tables: [1, 2, 3, 4] },
  { id: "bog", name: "Bogʻ ayvoni", tables: [5, 6, 7, 8] },
  { id: "zal", name: "Asosiy zal", tables: [9, 10, 11, 12] },
  { id: "oila", name: "Oilaviy xona", tables: [13, 14, 15] },
];
export const CATS = [
  ["osh", "Osh va setlar"], ["suyuq", "Suyuq taomlar"], ["quyuq", "Quyuq taomlar"], ["kabob", "Shashliklar"],
  ["non", "Non va somsa"], ["salat", "Salatlar"], ["ichimlik", "Ichimliklar"],
];
const O = {
  oshq: { n: "Qoʻshimcha", type: "many", c: [["Qazi", 15000], ["Bedana tuxum", 4000], ["Goʻsht koʻproq", 12000]] },
  ach: { n: "Achchiqligi", type: "one", def: 1, c: [["Achchiqsiz", 0], ["Oʻrtacha", 0], ["Achchiq", 0]] },
  piy: { n: "Piyoz", type: "one", def: 0, c: [["Piyoz bilan", 0], ["Piyozsiz", 0]] },
  qay: { n: "Qoʻshimcha", type: "many", c: [["Qaymoq", 4000], ["Suzma", 5000]] },
  shir: { n: "Shirinligi", type: "one", def: 0, c: [["Asal bilan", 0], ["Shakar bilan", 0], ["Shirinsiz", 0]] },
  sov: { n: "Harorati", type: "one", def: 0, c: [["Sovuq", 0], ["Xona haroratida", 0]] },
  setch: { n: "Ichimlik", type: "one", def: 0, show: true, c: [["Koʻk choy", 0], ["Qora choy", 0], ["Coca-Cola", 5000]] },
};
// id, kategoriya, nomi, tavsif, narx, tayyorlash (daq), sex, hajm, belgi, variantlar, mashhurlik, rasm
const RAW = [
  ["osh", "osh", "Osh", "Fargʻona usulida, oʻtinli qozonda damlangan", 7000, 4, "oshxona", "1 porsiya", "Ommabop", ["oshq"], 14, true],
  ["set", "osh", "Shu Shu set", "Osh, achchiq-chuchuk, non va choy", 25000, 5, "oshxona", "1 kishilik", "Tejamli", ["setch"], 5, true],
  ["mastava", "suyuq", "Mastava", "Guruchli shoʻrva, qatiq bilan", 10000, 8, "oshxona", "400 ml", "", ["qay"], 5, true],
  ["chuchvara", "suyuq", "Chuchvara", "Mayda chuchvara tiniq shoʻrvada, koʻkat bilan", 30000, 12, "oshxona", "400 ml", "", ["qay"], 4, true],
  ["lagmon", "suyuq", "Lagʻmon", "Qoʻlda choʻzilgan lagʻmon, goʻshtli shoʻrva bilan", 35000, 15, "oshxona", "450 g", "", ["ach"], 5, true],
  ["manti", "quyuq", "Manti", "Qoʻlda tugilgan, bugʻda pishirilgan. Narx 1 dona uchun", 12000, 25, "oshxona", "1 dona", "", ["qay"], 6, true],
  ["uygur", "quyuq", "Uygʻurcha lagʻmon", "Goʻsht va sabzavotli soʻyma bilan", 35000, 15, "oshxona", "450 g", "Ommabop", ["ach"], 5, true],
  ["qlagmon", "quyuq", "Qovurma lagʻmon", "Goʻsht va sabzavotlar bilan qovurilgan", 35000, 18, "oshxona", "400 g", "", ["ach"], 4, true],
  ["qiyma", "kabob", "Qiyma shashlik", "Koʻmirda pishirilgan. Narx 1 six uchun", 13000, 15, "mangal", "1 six", "", ["piy"], 5, true],
  ["moljaz", "kabob", "Mol goʻshtidan jaz", "Mol goʻshti va dumba. Narx 1 six uchun", 17000, 15, "mangal", "1 six", "", ["piy"], 4, true],
  ["qoyjaz", "kabob", "Qoʻy goʻshtidan jaz", "Saksovul koʻmirida. Narx 1 six uchun", 25000, 15, "mangal", "1 six", "Ommabop", ["piy"], 5, true],
  ["tovuq", "kabob", "Tovuqli shashlik", "Marinadlangan tovuq. Narx 1 six uchun", 15000, 15, "mangal", "1 six", "", ["piy"], 3, true],
  ["somsa", "non", "Goʻshtli somsa", "Tandirda yopilgan, qatlamli xamir", 12000, 12, "oshxona", "1 dona", "", [], 6, true],
  ["non", "non", "Non", "Tandirdan uzilgan issiq non", 5000, 2, "oshxona", "1 dona", "", [], 7, true],
  ["achchuk", "salat", "Achchiq-chuchuk", "Pomidor, piyoz, achchiq qalampir, rayhon", 12000, 4, "oshxona", "250 g", "", [], 7, false],
  ["suzma", "salat", "Suzma koʻkatlar bilan", "Uy suzmasi, ukrop, sarimsoq", 10000, 3, "oshxona", "150 g", "", [], 3, false],
  ["kokchoy", "ichimlik", "Koʻk choy", "Choynakda", 5000, 3, "bar", "0,8 L", "", [], 9, false],
  ["qorachoy", "ichimlik", "Qora choy", "Choynakda", 5000, 3, "bar", "0,8 L", "", [], 4, false],
  ["limonchoy", "ichimlik", "Limonli choy", "Limon, zanjabil, asal", 12000, 4, "bar", "0,8 L", "", ["shir"], 2, false],
  ["kompot", "ichimlik", "Uy kompoti", "Mavsumiy mevalardan", 15000, 2, "bar", "1 L", "", ["sov"], 4, false],
  ["cola", "ichimlik", "Coca-Cola", "Shisha idishda", 10000, 1, "bar", "0,5 L", "", ["sov"], 4, false],
  ["suv", "ichimlik", "Mineral suv", "Gazli yoki gazsiz", 5000, 1, "bar", "0,5 L", "", [], 3, false],
];

export function defSel(m) { return m.opts.map((g) => (g.type === "one" ? g.def ?? 0 : [])); }
export function cleanSel(m, sel) {
  if (!Array.isArray(sel) || sel.length !== m.opts.length) return defSel(m);
  return m.opts.map((g, i) => {
    if (g.type === "one") { const v = Number(sel[i]); return Number.isInteger(v) && v >= 0 && v < g.c.length ? v : g.def ?? 0; }
    const a = Array.isArray(sel[i]) ? sel[i] : [];
    return [...new Set(a.map(Number).filter((v) => Number.isInteger(v) && v >= 0 && v < g.c.length))].sort();
  });
}
export function unitPrice(m, sel) {
  let p = m.price;
  m.opts.forEach((g, i) => { if (g.type === "one") p += g.c[sel[i]][1]; else sel[i].forEach((j) => (p += g.c[j][1])); });
  return Math.max(0, p);
}
export function selLabels(m, sel) {
  const out = [];
  m.opts.forEach((g, i) => {
    if (g.type === "one") { if (sel[i] !== (g.def ?? 0) || g.show) out.push(g.c[sel[i]][0]); }
    else sel[i].forEach((j) => out.push("+ " + g.c[j][0]));
  });
  return out;
}

export function baseState() {
  const menu = RAW.map((r) => ({
    id: r[0], cat: r[1], name: r[2], desc: r[3], price: r[4], t: r[5], station: r[6], w: r[7], tag: r[8],
    opts: r[9].map((k) => JSON.parse(JSON.stringify(O[k]))), pop: r[10], photo: r[11] ? 1 : 0, on: true,
  }));
  const staff = [
    { id: "w1", name: "Sardor", pin: "2222", phone: "", tgChatId: null, tgUserId: null, consentAt: null, onShift: false, active: true },
    { id: "w2", name: "Dilshod", pin: "3333", phone: "", tgChatId: null, tgUserId: null, consentAt: null, onShift: false, active: true },
  ];
  const tables = [];
  ZONES.forEach((z, zi) => z.tables.forEach((n) => tables.push({ n, zone: z.name, waiterId: zi < 2 ? "w1" : "w2", code: stableCode("table-" + n, 6), state: "free", sid: null, cleanSince: null, lastSid: null })));
  return {
    v: 1,
    settings: { name: "Shu Shu Osh", svc: 10, publicUrl: "", botUsername: "", ownerChats: [], ownerPhones: [], escalateSec: 60 },
    auth: { admin: hashPassword("shushu2026"), adminDefault: true, kitchenPin: "1111", cashierPin: "4444" },
    tokens: {},
    staff, tables, zones: ZONES.map((z) => z.name), cats: CATS, menu,
    osh: { left: 150, total: 150, at: now(), zeroAt: null },
    sessions: {}, orders: [], calls: [], sales: [], days: [], reviews: [], shifts: [],
    stats: [], outLog: [], cancelLog: [], recentKeys: {}, shiftLog: [], callLog: [], pendingReg: {},
    funnel: { day: sod(now()), scan: 0, cart: 0, sent: 0, paid: 0 },
    seq: 0, shiftStart: now(),
  };
}

/* Namunaviy ma'lumotlar — taqdimot uchun. Admin paneldan bir bosishda tozalanadi. */
export function seedDemo(s) {
  const T0 = now(), d0 = sod(T0);
  const hw = (h) => ({ 8: .25, 9: .55, 10: .7, 11: .9, 12: 1.25, 13: 1.3, 14: .9, 15: .5, 16: .45, 17: .55, 18: .7, 19: .75, 20: .6, 21: .35 }[h] || 0.2);
  const tw = sum(s.menu.map((m) => m.pop));
  const pick = () => { let r = Math.random() * tw; for (const m of s.menu) { r -= m.pop; if (r <= 0) return m; } return s.menu[0]; };
  const qtyFor = (m) => (m.id === "osh" ? 1 + rnd(4) : m.id === "manti" ? 3 + rnd(4) : m.cat === "kabob" ? 2 + rnd(4) : 1 + rnd(2));
  const pays = ["naqd", "naqd", "naqd", "karta", "karta", "karta", "click", "click", "payme"];
  const waiterAt = (table, tm) => s.tables[table - 1].waiterId;
  // 14 kunlik batafsil savdo (har bir chek alohida) — hisobotlar va filtrlar haqiqiy ishlashi uchun
  const start = d0 - 14 * 864e5 + 3 * 3600e3; // 14 kun oldin, 08:00
  let tm = start;
  while (true) {
    const h = new Date(tm).getHours();
    if (h >= 22 || h < 8) { const n = new Date(tm); if (h >= 22) n.setDate(n.getDate() + 1); n.setHours(8, rnd(10), 0, 0); tm = n.getTime(); continue; }
    const wd = new Date(tm).getDay(), b = wd === 0 || wd === 6 ? 1.3 : 1;
    tm += (60 / (Math.max(hw(h), 0.3) * 9 * b)) * 60000 * (0.7 + Math.random() * 0.6);
    if (tm > T0 - 15 * 60000) break;
    if (new Date(tm).getHours() >= 22) continue;
    const agg = {};
    for (let j = 0, k = 2 + rnd(4); j < k; j++) {
      const m = pick(); if (m.id === "suzma") continue; const q = qtyFor(m);
      agg[m.id] = agg[m.id] || { mid: m.id, name: m.name, cat: m.cat, qty: 0, amt: 0, unit: m.price, opts: [] }; agg[m.id].qty += q; agg[m.id].amt += q * m.price;
      if (tm > d0) s.stats.push({ mid: m.id, m: Math.max(1, m.t * (0.75 + Math.random() * 0.45)), at: tm - 20 * 60000 });
    }
    const items = Object.values(agg); if (!items.length) continue;
    const sub = sum(items.map((i) => i.amt)), svc = Math.round(sub * 0.1 / 100) * 100;
    const disc = Math.random() < 0.05 ? Math.round((sub + svc) * 0.1 / 100) * 100 : 0;
    const table = 1 + rnd(15), t = s.tables[table - 1], ords = 1 + rnd(2);
    if (tm > d0) { s.seq += ords; s.funnel.sent += ords; s.funnel.paid++; s.funnel.cart += ords; s.funnel.scan += ords + (Math.random() < 0.4 ? 1 : 0); }
    s.sales.push({ id: uid(), no: s.sales.length + 1, table, zone: t.zone, waiterId: waiterAt(table, tm), opened: tm - (30 + rnd(30)) * 60000, closed: tm, sub, svc, discount: disc, discountPct: disc ? 10 : 0, total: sub + svc - disc, pay: pays[rnd(pays.length)], items, orders: ords, cashier: "Kassir" });
    // chaqiruvlar va ularga javob vaqti
    for (let c = rnd(3); c > 0; c--) s.callLog.push({ staffId: waiterAt(table, tm), table, type: ["waiter", "non", "idish", "toza"][rnd(4)], at: tm - rnd(40) * 60000, ms: (12 + rnd(70)) * 1000 * (waiterAt(table, tm) === "w2" ? 1.3 : 1) });
  }
  s.callLog.sort((a, b) => a.at - b.at);
  // ishga kelish-ketish vaqtlari
  for (let k = 14; k >= 0; k--) {
    const day = d0 - k * 864e5;
    for (const [id, late] of [["w1", 0], ["w2", 8]]) {
      const on = day + 3 * 3600e3 + (40 + late + rnd(25)) * 60000; // ~08:40–09:15
      s.shiftLog.push({ staffId: id, on: true, at: on });
      const off = day + 16 * 3600e3 + (30 + rnd(60)) * 60000; // ~21:30–22:30
      if (off < T0) s.shiftLog.push({ staffId: id, on: false, at: off });
    }
  }
  s.shiftLog.sort((a, b) => a.at - b.at);
  // mijozlar fikrlari (14 kun)
  const TX = { 5: ["Hammasi juda mazali, tez olib kelishdi", "Xizmat aʼlo", "Osh zoʻr!", "Ofitsiant juda xushmuomala", "", "", "Yana kelamiz"], 4: ["Osh zoʻr, lekin choy kech keldi", "Yaxshi, biroz kutdik", ""], 3: ["Kutish biroz uzoq boʻldi", "Non sovuq edi"], 2: ["Buyurtmani adashtirishdi"] };
  for (let i = 0; i < 70; i++) {
    const w = Math.random() < 0.55 ? "w1" : "w2"; const r = Math.random();
    const stars = w === "w1" ? (r < 0.7 ? 5 : r < 0.92 ? 4 : 3) : (r < 0.55 ? 5 : r < 0.82 ? 4 : r < 0.95 ? 3 : 2);
    const at = T0 - rnd(14 * 24) * 3600e3; const hh = new Date(at).getHours(); if (hh < 9 || hh > 21) continue;
    s.reviews.push({ id: uid(), table: 1 + rnd(15), stars, text: TX[stars][rnd(TX[stars].length)], at, waiterId: w });
  }
  s.reviews.sort((a, b) => a.at - b.at);
  s.staff.forEach((w) => (w.onShift = true));
  s.menu.find((m) => m.id === "suzma").on = false;
  s.outLog.push({ mid: "suzma", at: T0 - 40 * 60000 });
  s.osh.left = 64;

  const L = (mid, qty, x = {}) => {
    const m = s.menu.find((z) => z.id === mid); const sel = x.sel ? cleanSel(m, x.sel) : defSel(m);
    return { id: uid(), mid, name: m.name, sel, opts: selLabels(m, sel), note: x.note || "", qty, unit: unitPrice(m, sel), station: m.station, t: m.t, done: !!x.done, out: false };
  };
  const ORD = (n, ago, status, items, x = {}) => {
    const t = s.tables[n - 1];
    if (!t.sid) { const sid = uid(); s.sessions[sid] = { id: sid, table: n, openedAt: T0 - (ago + 4) * 60000, code: digits(4), billAt: null, payHint: null, closedAt: null }; t.sid = sid; t.state = "busy"; }
    const created = T0 - ago * 60000;
    const o = { id: uid(), no: ++s.seq, table: n, sid: t.sid, mode: x.mode || "zal", created, by: x.by || "mijoz", byName: x.byName || "", note: x.note || "", status, acceptedAt: status !== "new" ? created + 60000 : null, readyAt: null, servedAt: null, servedBy: null, items };
    if (status === "ready" || status === "served") { o.readyAt = T0 - (x.rAgo ?? ago * 0.4) * 60000; o.items.forEach((i) => (i.done = true)); }
    if (status === "served") { o.servedAt = o.readyAt + 60000; o.servedBy = t.waiterId === "w1" ? "Sardor" : "Dilshod"; }
    s.orders.push(o); return o;
  };
  ORD(1, 31, "cooking", [L("qoyjaz", 4, { sel: [1] }), L("achchuk", 1, { done: true })]);
  ORD(3, 7, "cooking", [L("osh", 2, { sel: [[0]], note: "biriga goʻshtni koʻproq" }), L("kokchoy", 1, { done: true })]);
  ORD(7, 17, "ready", [L("qiyma", 4), L("moljaz", 2, { sel: [1] }), L("non", 2)], { rAgo: 2 });
  ORD(9, 1, "new", [L("manti", 5, { sel: [[0]] }), L("uygur", 2, { sel: [2], note: "biri achchiqsiz boʻlsin" }), L("kompot", 1)], { note: "Bola uchun kichik likopcha kerak" });
  ORD(5, 4, "new", [L("mastava", 2), L("limonchoy", 1)]);
  ORD(10, 2, "new", [L("osh", 6)], { mode: "olib", note: "Alohida idishlarga soling" });
  ORD(11, 42, "served", [L("osh", 3, { sel: [[1]] }), L("non", 2), L("qorachoy", 2)], { rAgo: 30 });
  ORD(14, 55, "served", [L("lagmon", 2, { sel: [1] }), L("somsa", 3), L("cola", 2)], { rAgo: 38 });
  ORD(13, 25, "served", [L("osh", 2), L("achchuk", 1), L("suv", 2)], { rAgo: 15 });
  s.calls.push({ id: uid(), table: 11, type: "non", at: T0 - 95000, done: null, by: null, escalated: true });
  const s14 = s.sessions[s.tables[13].sid]; s14.billAt = T0 - 40000; s14.payHint = "karta";
  s.calls.push({ id: uid(), table: 14, type: "bill", pay: "karta", at: T0 - 40000, done: null, by: null, escalated: false });
  s.calls.push({ id: uid(), table: 13, type: "waiter", at: T0 - 25000, done: null, by: null, escalated: false });
  s.tables[3].state = "cleaning"; s.tables[3].cleanSince = T0 - 3 * 60000;
  s.shiftStart = d0 + 3 * 3600e3;
  s.saleSeq = s.sales.length;
  s.demo = true;
  return s;
}

/* Eski holatni yangi maydonlarga moslash (bazadan tiklanganda ham ishlaydi) */
export function migrate(s) {
  s.settings.ownerPhones = s.settings.ownerPhones || [];
  s.settings.ownerChats = s.settings.ownerChats || [];
  delete s.settings.ownerLinkCode;
  s.pendingReg = s.pendingReg || {};
  s.shiftLog = s.shiftLog || [];
  s.callLog = s.callLog || [];
  s.staff.forEach((w) => {
    if (w.phone == null) w.phone = "";
    if (w.onShift == null) w.onShift = false;
    if (w.consentAt === undefined) w.consentAt = w.tgChatId ? Date.now() : null;
    if (w.tgUserId === undefined) w.tgUserId = null;
    delete w.linkCode;
  });
  return s;
}
