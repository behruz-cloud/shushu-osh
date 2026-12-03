# Shu Shu Osh — restoranni boshqarish tizimi



Stoldagi QR kod yoki NFC orqali buyurtma qabul qiladi. Oshxona, ofitsiantlar, kassa va admin bitta tizimda ishlaydi, hamma qurilma jonli bog‘langan.

| Sahifa | Manzil | Kim uchun | Kirish |
|---|---|---|---|
| Mijoz menyusi | `/t/<stol-kodi>` (QR/NFC ichida) | Mijoz telefoni | kodsiz |
| Oshxona | `/oshxona` | Planshet yoki monoblok | PIN `1111` |
| Ofitsiant | `/ofitsiant` | Ofitsiant telefoni | PIN `2222` (Sardor), `3333` (Dilshod) |
| Kassa | `/kassa` | Kassadagi kompyuter | PIN `4444` |
| Admin | `/admin` | Egasi | parol `shushu2026` |
| Taqdimot | `/demo` | Egasiga ko‘rsatish uchun | — |

> Bu kodlar standart. Ishni boshlashdan oldin **Admin → Xodimlar** va **Admin → Sozlamalar** bo‘limida o‘zgartiring.

---

## 1. Kompyuterda ishga tushirish (5 daqiqa)

1. **Node.js** o‘rnating (LTS versiya, 18 yoki undan yuqori): https://nodejs.org
2. Shu papkani oching va `start.bat` faylini ikki marta bosing.
   Yoki terminalda: `npm start`
3. Brauzerda oching: **http://localhost:3000/demo**

Hech qanday qo‘shimcha kutubxona o‘rnatish shart emas — server faqat Node.js bilan ishlaydi, sayt oldindan yig‘ilgan (`web/dist`).

Barcha ma’lumotlar `data` papkasida saqlanadi. Har kuni avtomatik zaxira olinadi: `data/backup`.

## 2. Telefonlardan ochish — Claude kerak emas

Sayt endi o‘z serverida ishlaydi, shuning uchun QR yoki NFC to‘g‘ridan-to‘g‘ri saytni ochadi. Mijoz telefoni kompyuteringizdagi serverga yetib borishi uchun unga internet manzili kerak.

### Taqdimot uchun: Cloudflare Tunnel (bepul, ro‘yxatdan o‘tmasdan)

1. `cloudflared` ni yuklab oling: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
   (Windows uchun `cloudflared-windows-amd64.exe`, nomini `cloudflared.exe` qiling va shu papkaga qo‘ying).
2. Server ishlab turganda, ikkinchi terminalda:
   ```
   cloudflared tunnel --url http://localhost:3000
   ```
3. Ekranda `https://....trycloudflare.com` manzili chiqadi. Uni oching — **/demo** sahifasidagi QR kodlarni istalgan telefon bilan skanerlash mumkin.
4. **Admin → QR / NFC → Sayt manzili** ga shu manzilni yozing va saqlang. Stollar QR kodlari shu manzil bilan qayta yasaladi.

⚠️ Bepul tunnel manzili har safar ishga tushirganda o‘zgaradi. Doimiy ish uchun 4-bo‘limga qarang.

### Faqat restoran Wi-Fi’si ichida
Kompyuterning ichki IP manzilini toping (`ipconfig` → masalan `192.168.1.10`) va telefonda `http://192.168.1.10:3000` ni oching. Bu faqat shu Wi-Fi’ga ulangan telefonlarda ishlaydi.

## 3. Telegram bot

Ofitsiant telefoni cho‘ntakda, ekrani o‘chiq bo‘lsa ham mijoz chaqirganini eshitishi uchun.

**Bot nima qiladi:**
- 🔔 Mijoz chaqirsa → shu stol biriktirilgan ofitsiantga xabar, **«✅ Qabul qildim»** tugmasi bilan.
- ⚠️ 60 soniyada (sozlanadi) hech kim javob bermasa → **barcha** ofitsiantlarga.
- 🍽 Taom tayyor → **«✅ Olib bordim»**.
- 🧹 Kassada hisob yopildi → **«✅ Tozalandi»**.
- 📝 Mijoz buyurtma bersa, taom tugasa, mijoz kassaga ketsa — xabar beradi.
- 📊 Egasiga: smena yopilganda hisobot, mijozlarning baholari, osh tugaganda ogohlantirish. `/hisobot` buyrug‘i — bugungi ko‘rsatkichlar.

Tugmani bossangiz, tizimda ham bajariladi: ofitsiant ilovasi, oshxona va kassada darhol ko‘rinadi.

**Ulash:**
1. Telegramda **@BotFather** ga yozing → `/newbot` → nom bering (masalan *Shu Shu Osh xodimlar*) → bot username (`shushuosh_staff_bot`).
2. BotFather bergan tokenni shu papkadagi `.env` fayliga yozing (`.env.example` dan nusxa oling):
   ```
   BOT_TOKEN=1234567890:AA....
   ```
3. Serverni qayta ishga tushiring. Terminalda `🤖 Telegram bot ishga tushdi` chiqadi.
4. Har bir ofitsiant o‘z ilovasida (`/ofitsiant`) **«Telegramni ulash»** tugmasini bosadi → Telegram ochiladi → **Start**.
5. Egasi: **Admin → Sozlamalar → Egasi sifatida ulash**.

💡 Maslahat: ofitsiant telefonida shu bot chatiga alohida baland ovoz qo‘ying (Telegram → chat → Bildirishnomalar → Ovoz) va bot chatini ovozsiz rejimga qo‘ymasin.

## 4. Doimiy ishlatish (haqiqiy restoran uchun)

Tavsiya etiladi: **internetdagi server + o‘z domeni**. Shunda mijoz mobil interneti bilan ham, restoran interneti uzilganda ham ishlaydi.

1. **VPS** oling: Ubuntu 22.04/24.04, 1 GB RAM yetadi (oyiga taxminan 4–6 $; masalan Hetzner, DigitalOcean yoki mahalliy provayder).
2. **Domen** oling (masalan `shushuosh.uz`) va DNS’da `A` yozuvini VPS IP manziliga yo‘naltiring.
3. Serverda:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs caddy
   # loyihani /opt/shushu-osh ga ko'chiring, keyin:
   cd /opt/shushu-osh && cp .env.example .env && nano .env   # BOT_TOKEN ni yozing
   ```
4. Doimiy ishlashi uchun `systemd` xizmati (`/etc/systemd/system/shushu.service`):
   ```ini
   [Unit]
   Description=Shu Shu Osh
   After=network.target
   [Service]
   WorkingDirectory=/opt/shushu-osh
   ExecStart=/usr/bin/node server/index.js
   Restart=always
   Environment=PORT=3000
   [Install]
   WantedBy=multi-user.target
   ```
   `sudo systemctl enable --now shushu`
5. HTTPS uchun Caddy (`/etc/caddy/Caddyfile`):
   ```
   shushuosh.uz {
       reverse_proxy localhost:3000
   }
   ```
   `sudo systemctl reload caddy` — sertifikat avtomatik olinadi.
6. **Admin → QR / NFC → Sayt manzili**: `https://shushuosh.uz` → QR kodlarni chop eting, NFC stikerlarni yozing.

## 5. Ishni boshlash tartibi

1. **Admin → Sozlamalar**: admin parolini o‘zgartiring.
2. **Admin → Xodimlar**: haqiqiy ofitsiantlarni qo‘shing, PIN bering, oshxona va kassa PIN-kodlarini o‘zgartiring. Stollarni ofitsiantlarga biriktiring.
3. **Admin → Menyu**: narxlarni tekshiring, rasmi yo‘q taomlarga rasm qo‘ying (rasm ustiga bosing).
4. **Admin → Sozlamalar → Namunaviy ma’lumotlarni tozalash** — demo buyurtma va savdolar o‘chadi, `/demo` sahifasi yopiladi.
5. **Admin → QR / NFC → Hammasini chop etish** — stollarga qo‘yiladigan tablichkalar.

## 6. Mijoz yo‘li

1. Telefonni NFC’ga tekkizadi yoki QR’ni skanerlaydi → menyu shu stol raqami bilan ochiladi (boshqa stol nomidan buyurtma berib bo‘lmaydi — har stolning maxfiy kodi bor).
2. Taom tanlaydi (qo‘shimchalar, izoh), «Buyurtma berish» → stol raqamini tasdiqlaydi.
3. Buyurtma holatini kuzatadi: yuborildi → tayyorlanmoqda → tayyor → keltirildi.
4. Kerak bo‘lsa: ofitsiantni chaqirish, non, salfetka, tozalash.
5. **Hisob** bo‘limida nima yegan-ichganini va summani ko‘radi → to‘lov usulini tanlaydi → **«Kassaga boraman»**.
6. Kassaga borib stol raqamini aytadi (kassir 4 xonali kod bilan tekshiradi) → kassir to‘lovni qabul qiladi.
7. Mijoz telefonida «To‘lov qabul qilindi» chiqadi va xizmatni baholaydi. Stol «tozalash kerak» holatiga o‘tadi, ofitsiantga xabar boradi.

## 7. Dasturchi uchun

```
server/            Node.js server (tashqi kutubxonasiz)
  index.js         HTTP, API, SSE (real vaqt), statik fayllar
  domain.js        biznes mantiq: buyurtma, kassa, ruxsatlar, kirish
  telegram.js      Telegram bot (long polling)
  store.js         saqlash (data/state.json), zaxira, arxiv
  seed.js          menyu, stollar, namunaviy ma'lumotlar
web/               React + Tailwind (Vite)
  src/Customer.jsx Kitchen.jsx Waiter.jsx Cashier.jsx Admin.jsx Demo.jsx
data/              ma'lumotlar (avtomatik yaratiladi)
```
- Frontendni o‘zgartirsangiz: `npm run build` (web/dist qayta yig‘iladi). Ishlab chiqishda: `npm start` va boshqa oynada `npm run dev:web`.
- Real vaqt: Server-Sent Events. Har bir rol faqat o‘ziga ruxsat etilgan ma’lumotni oladi; amallar serverda rol bo‘yicha tekshiriladi.
- Xavfsizlik: admin paroli scrypt bilan shifrlangan, 5 marta xato kirishda 1 daqiqa bloklanadi, mijozning bir xil buyurtmasi ikki marta tushmaydi (idempotentlik kaliti).
- `.env` sozlamalari: `PORT`, `BOT_TOKEN`, `DATA_DIR`, `DEMO=0` (birinchi ishga tushirishda namunasiz boshlash).
