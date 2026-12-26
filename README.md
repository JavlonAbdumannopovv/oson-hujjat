# OsonHujjat

O'zbekiston foydalanuvchilari uchun **Obyektivka (Ma'lumotnoma)**, **Resume (CV)**, **Tarjimai hol** va **Arizalarni** kadrlar bo'limi standartiga mos, tez, bepul va 100% maxfiy tayyorlab beruvchi web-platforma.

## Asosiy imkoniyatlar

- **100% Bepul va Loginsiz:** Ro'yxatdan o'tish, obuna va suv belgilari (watermark) yo'q.
- **100% Maxfiy (Client-side):** Barcha ma'lumotlar faqat foydalanuvchining o'z qurilmasida saqlanadi — hech qanday serverga yuborilmaydi.
  - **Shaxsiy qurilma rejimi:** `localStorage` orqali doimiy saqlash.
  - **Begona kompyuter rejimi (Kompyuterxona / Ishxona):** `sessionStorage` orqali ishlaydi — brauzer oynasi yopilishi bilan ma'lumotlar izsiz o'chadi.
- **"Bir marta kirit — 4 xil hujjat ol":**
  1. **Arizalar (7 ta shablon):** Ishga kirish, yillik mehnat ta'tili, o'z hisobidan ta'til, ishdan bo'shash, boshqa lavozimga o'tkazish, moddiy yordam va erkin ariza (`3 sm` chap hoshiya — deloga tikish standarti bilan).
  2. **Obyektivka (Davlat standarti — Ma'lumotnoma):** `3x4` rasm (avtomatik kesish va `~50 KB` gacha siqish), qizlik familiyasi, bir nechta OTM, mehnat faoliyati va 2-sahifadagi yaqin qarindoshlar jadvali (*"Vafot etgan"* rejimi va *"Manzilni nusxalash"* tugmasi bilan).
  3. **Tarjimai hol (2 ta shablon):** Rasmiy-standart va Kengaytirilgan (avtomatik matn yig'uvchi + qo'lda tahrirlash rejimi).
  4. **Monochrome Resume / CV (3 ta shablon):** Klassik (Korporativ), Zamonaviy (2 ustunli) va Minimalist (ATS-friendly).
- **3 til va Aqlli Lotin ↔ Kirill Transliterator:** O'zbek (Lotin), O'zbek (Kirill) va Rus tili; 6 xil tutuq belgisi va istisno so'zlar (`Ishoqov` → `Исҳоқов`, `sentabr` → `сентябрь`) lug'ati bilan.
- **Haqiqiy Word (`.docx`) va Vektorli PDF (`.pdf`) eksporti:** Lazy-load arxitekturasi va to'liq O'zbek Kirill (`Ў, Қ, Ғ, Ҳ`) hamda Lotin shriftlari (`Tinos` / `Times New Roman`) qo'llovi.
- **Monochrome Dark & Monochrome Light + PWA (Offline):** Qora-oq-kulrang minimalistik dizayn va internetsiz to'liq ishlash imkoniyati.

## Texnik Stack

- **Asos:** `HTML5` + `Sof CSS3 (CSS Variables)` + `Vanilla JavaScript (ES6 Modules)`
- **Yig'uvchi va PWA:** `Vite` + `vite-plugin-pwa`
- **Hujjat dvigatellari:** `docx` (`.docx`) va `pdfmake` + `Tinos` TTF (`.pdf`)
- **Jarayon kuzatuvchisi:** [`progress.html`](./progress.html) (Akkordion ko'rinishidagi 100% bajarilish xaritasi)

## Ishga tushirish

```bash
npm install
npm run dev
```

Production uchun yig'ish:

```bash
npm run build
npm run preview
```
