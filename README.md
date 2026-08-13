# IELTS Prep Platform

Next.js (App Router) + TypeScript + Tailwind CSS + Supabase + Gemini AI.

## 1. O'rnatish

```bash
npm install
```

## 2. Muhit o'zgaruvchilari

`.env.local.example` faylini `.env.local` nomiga nusxalang va qiymatlarni to'ldiring:

```bash
cp .env.local.example .env.local
```

- `NEXT_PUBLIC_SUPABASE_URL` va `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase loyihangiz sozlamalaridan (Project Settings > API).
- `SUPABASE_SERVICE_ROLE_KEY` — xuddi shu joydan, faqat serverda ishlatiladi, hech qachon frontendga chiqmaydi.
- `GEMINI_API_KEY` — https://aistudio.google.com/app/apikey

Kalitlar bo'lmasa ham sayt ishlayveradi — Writing va PDF parsing "demo/mock" rejimga o'tadi.

## 3. Supabase jadvallari

Supabase loyihangizda SQL Editor'ni oching va `supabase-schema.sql` faylidagi kodni to'liq nusxalab, ishga tushiring. Bu `test_attempts` va `writing_attempts` jadvallarini yaratadi.

## 4. Lokal ishga tushirish

```bash
npm run dev
```

`http://localhost:3000` manzilida ochiladi.

## 5. Vercelga joylashtirish

1. Loyihani GitHub'ga yuklang.
2. Vercel'da "New Project" > repo'ni tanlang.
3. Environment Variables bo'limiga `.env.local` dagi 4 ta o'zgaruvchini qo'shing.
4. Deploy tugmasini bosing.

## Funksionallik

- **/writing** — Insho yozish, so'zlar sanog'i, Gemini orqali 4 mezon bo'yicha baholash (fallback bilan).
- **/test** — PDF test yuklash (Reading/Listening), Gemini yordamida savollarni avtomatik ajratish, Listening uchun MP3/WAV audio pleer, taymer, va Rasch modeli (θ) asosida band score hisoblash.

## Muhim eslatmalar

- PDF'dan savollarni ajratish AI orqali amalga oshiriladi — murakkab yoki skanerlangan (rasm ko'rinishidagi) PDF'larda aniqlik pasayishi mumkin. Bunday holda demo/fallback parser ishga tushadi.
- `answer_key` AI tomonidan taxmin qilinadi (agar PDF ichida javoblar varag'i bo'lmasa) — production uchun javoblarni qo'lda tekshirib chiqish tavsiya etiladi.
- Rasch (θ) hisob-kitobi `src/lib/rasch.ts` faylida, Newton-Raphson MLE usulida amalga oshirilgan.
