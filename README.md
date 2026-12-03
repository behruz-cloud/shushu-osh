# Shu Shu Osh — restoranni boshqarish tizimi

> **Bepul serverga joylash: `JOYLASH.md` faylini oching.**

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

**Ulash (telefon raqam orqali):**
1. **Admin → Xodimlar**: har bir ofitsiantning ismi, PIN-kodi va **telefon raqamini** kiriting.
2. Ofitsiant botni ochadi (Admin sahifasidagi QR yoki `@bot_username`) → **Start**.
3. Bot **«📱 Telefon raqamni yuborish»** tugmasini chiqaradi. Ofitsiant bosadi — Telegram uning **o‘z** raqamini yuboradi (boshqa odamning raqamini yuborib bo‘lmaydi).
4. Raqam admin kiritgan raqam bilan bir xil bo‘lsa, bot qoidalarni ko‘rsatadi → **«✅ Roziman»**.
5. Smenaga chiqqanda **«🟢 Ishni boshlash»**, ketayotganda **«🔴 Ishni tugatish»** (yoki ilovadagi «Ishdaman» tugmasi). Chaqiruvlar faqat ishdagi ofitsiantlarga boradi; hech kim ishda bo‘lmasa — ro‘yxatdan o‘tgan hammaga (chaqiruv yo‘qolmaydi).
6. Egasi: **Admin → Sozlamalar → Telegram bot → Egasining telefon raqami** → egasi botda Start → raqam yuborish.
7. **📊 Hisobotim** — har bir ofitsiant istalgan payt oʻz hisobotini oladi (bugun / 7 kun / 30 kun): xizmat koʻrsatgan mijozlar, yopilgan cheklar, ishga kelgan vaqti, ish vaqti, chaqiruvga javob tezligi, baholari va fikrlar.
8. **Qayta jiringlash** — chaqiruv qabul qilinmaguncha bot har 30 soniyada (8 martagacha) yangi xabar yuboradi, eskisini oʻchiradi. Telefon choʻntakda boʻlsa ham har safar ovoz chiqadi.

Token: @BotFather → `/newbot` → tokenni `.env` (yoki Render’da `BOT_TOKEN`) ga yozing.

💡 Maslahat: ofitsiant telefonida shu bot chatiga alohida baland ovoz qo‘ying (Telegram → chat → Bildirishnomalar → Ovoz) va bot chatini ovozsiz rejimga qo‘ymasin.

## Uch til

Har bir ekranda **Oʻz · Ўз · Ру** tugmasi bor (tanlov qurilmada eslab qolinadi).
- Kirill yozuvi lotinchadan avtomatik oʻgiriladi — admin yangi taom qoʻshsa ham darhol kirillda chiqadi.
- Ruscha tarjimalar `web/src/i18n-ru.js` da. Yangi taom uchun ruscha nom va tavsifni **Admin → Menyu → taomni tahrirlash** oynasida kiritish mumkin.

## 4. Bepul serverda doimiy ishlatish (Render + Neon)

- **Server uxlamaydi:** dastur Render’da o‘zini har 9 daqiqada o‘zi uyg‘otib turadi — cron-job yoki boshqa xizmat kerak emas.
- **Ma’lumotlar o‘chmaydi:** `DATABASE_URL` berilsa, hamma narsa (xodimlar, Telegram ulanishlari, narxlar, parol, savdo) PostgreSQL bazada saqlanadi. Bepul variant — **Neon** (neon.com, kartasiz):
  1. neon.com → GitHub bilan kirish → **Create project** (region: Frankfurt).
  2. **Connect** → connection string’ni nusxalang (`postgresql://...neon.tech/neondb?sslmode=require`).
  3. Render → servis → **Environment** → `DATABASE_URL` = shu qator → **Save** (server qayta ishga tushadi).
  4. `/api/health` da `"db":"ok"` chiqsa — tayyor.
- Muhim o‘zgarishlar (to‘lov, sozlama, xodim) 2 soniyada, qolganlari 10 daqiqada bir bazaga yoziladi; server to‘xtayotganda hammasi darhol saqlanadi. Shunda bepul baza limitidan oshmaydi.

## 5. O‘z serveringizda (VPS) ishlatish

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

## 6. Ishni boshlash tartibi

1. **Admin → Sozlamalar**: admin parolini o‘zgartiring.
2. **Admin → Xodimlar**: haqiqiy ofitsiantlarni qo‘shing, PIN bering, oshxona va kassa PIN-kodlarini o‘zgartiring. Stollarni ofitsiantlarga biriktiring.
3. **Admin → Menyu**: narxlarni tekshiring, rasmi yo‘q taomlarga rasm qo‘ying (rasm ustiga bosing).
4. **Admin → Sozlamalar → Namunaviy ma’lumotlarni tozalash** — demo buyurtma va savdolar o‘chadi, `/demo` sahifasi yopiladi.
5. **Admin → QR / NFC → Hammasini chop etish** — stollarga qo‘yiladigan tablichkalar.

## 7. Mijoz yo‘li

1. Telefonni NFC’ga tekkizadi yoki QR’ni skanerlaydi → menyu shu stol raqami bilan ochiladi (boshqa stol nomidan buyurtma berib bo‘lmaydi — har stolning maxfiy kodi bor).
2. Taom tanlaydi (qo‘shimchalar, izoh), «Buyurtma berish» → stol raqamini tasdiqlaydi.
3. Buyurtma holatini kuzatadi: yuborildi → tayyorlanmoqda → tayyor → keltirildi.
4. Kerak bo‘lsa: ofitsiantni chaqirish, non, salfetka, tozalash.
5. **Hisob** bo‘limida nima yegan-ichganini va summani ko‘radi → to‘lov usulini tanlaydi → **«Kassaga boraman»**.
6. Kassaga borib stol raqamini aytadi (kassir 4 xonali kod bilan tekshiradi) → kassir to‘lovni qabul qiladi.
7. Mijoz telefonida «To‘lov qabul qilindi» chiqadi va xizmatni baholaydi. Stol «tozalash kerak» holatiga o‘tadi, ofitsiantga xabar boradi.

## 8. Dasturchi uchun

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
