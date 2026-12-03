import React, { useEffect, useState } from "react";
import { Smartphone, ChefHat, ConciergeBell, Wallet, ChartColumn, ExternalLink } from "lucide-react";
import { api } from "./lib.js";
import { Logo, Wordmark, QR, Button } from "./ui.jsx";

export default function Demo() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { document.title = "Taqdimot · Shu Shu Osh"; api("/api/demo").then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <div className="min-h-screen grid place-items-center text-stone-500 px-6 text-center">{err}</div>;
  if (!d) return null;
  const base = d.publicUrl || window.location.origin;
  const roles = [
    { icon: Smartphone, t: "Mijoz menyusi", dev: "Mijozning telefoni", url: `${base}/t/${d.table.slug}`, cred: `${d.table.n}-stol · kod kerak emas`, text: "Stoldagi QR yoki NFC dan ochiladi. Menyu, buyurtma, ofitsiantni chaqirish, hisob va baho." },
    { icon: ChefHat, t: "Oshxona", dev: "Planshet yoki monoblok", url: `${base}/oshxona`, cred: `PIN: ${d.kitchen}`, text: "Yangi buyurtmalar ovoz bilan chiqadi, taymer, stop-list, qozondagi osh." },
    { icon: ConciergeBell, t: "Ofitsiant", dev: "Ofitsiantning telefoni", url: `${base}/ofitsiant`, cred: d.waiters.map((w) => `${w.name}: ${w.pin}`).join(" · "), text: "Oʻz stollari, chaqiruvlar, tayyor taomlar, tozalash. Telegram bot bilan." },
    { icon: Wallet, t: "Kassa", dev: "Kassadagi kompyuter", url: `${base}/kassa`, cred: `PIN: ${d.cashier}`, text: "Toʻlovga kelganlar navbati, hisob, chegirma, qaytim, chek, smena hisoboti." },
    { icon: ChartColumn, t: "Admin panel", dev: "Egasining telefoni / kompyuteri", url: `${base}/admin`, cred: d.admin ? `Parol: ${d.admin}` : "Parol oʻzgartirilgan", text: "Tushum, ofitsiantlar, baholar, menyu va narxlar, QR/NFC, sozlamalar." },
  ];
  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-[1100px] mx-auto px-4 py-8">
        <div className="flex items-center gap-3"><Logo size={52} /><div><Wordmark className="text-[22px]" /><div className="text-stone-500 text-[14px]">Restoranni boshqarish tizimi — taqdimot</div></div></div>
        <p className="mt-5 text-[15.5px] text-stone-700 max-w-[720px]">Har bir rolni alohida qurilmada oching: telefon kamerasi bilan QR kodni skanerlang. Bir qurilmadagi oʻzgarish qolganlarida darhol koʻrinadi.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mt-6">
          {roles.map((r) => (
            <div key={r.t} className="rounded-2xl bg-white border border-stone-200 p-5 flex flex-col">
              <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-brand-50 text-brand grid place-items-center"><r.icon size={20} /></span><div><div className="font-bold text-[16px]">{r.t}</div><div className="text-[12.5px] text-stone-500">{r.dev}</div></div></div>
              <p className="text-[14px] text-stone-600 mt-3 flex-1">{r.text}</p>
              <div className="flex items-center gap-3 mt-4">
                <QR text={r.url} size={104} className="rounded-lg border border-stone-200 shrink-0" />
                <div className="min-w-0"><div className="text-[13px] font-semibold">{r.cred}</div><a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13.5px] text-brand font-semibold mt-2">Ochish <ExternalLink size={14} /></a></div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-stone-500 mt-6">Bu sahifa faqat namunaviy maʼlumotlar bilan ishlaydi. Admin paneldan namunani tozalaganingizda u avtomatik yopiladi.</p>
      </div>
    </div>
  );
}
