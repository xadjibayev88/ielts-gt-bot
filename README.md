# IELTS General: 30 kunlik mashq — Telegram bot

created by Xojibayev Islomjon

Sahifadagi ilovaning Telegram ko'rinishi: kunlik reja (✅ belgilash, har kuni 9:00 da eslatma),
Listening (audio + savollar), Reading (matn + savollar), Writing va Speaking (Gemini baholaydi,
Speaking'da ovozli xabar talaffuz bilan baholanadi), natijalar va taxminiy IELTS/CLB balli.

## Mini App (v5)
- **Bosh** — salomlashish, bugungi vazifa, 🔥 ketma-ket kunlar, ⚡ kunlik XP maqsadi, hafta, tezkor mashqlar, imtihongacha kunlar, kun maslahati.
- **Reja** — 30 kunlik reja, haftalar bo'yicha progress.
- **Mashq** — Listening, Reading, Writing, Speaking (vaqt bilan). Xato javoblar o'zi **Xatolar daftari**ga tushadi.
- **Lug'at** — rejadagi 9 mavzu, 135 so'z: kartochka, test, imlo (eshitib yozish). Takror jadvali 1–2–4–8–16 kun.
- **Natija** — taxminiy ball/CLB, sinov testlari grafigi, 60 kunlik faollik, bo'limlar bo'yicha natija.
- **Profil** — daraja, 15 ta yutuq, sozlamalar (kunlik maqsad, imtihon sanasi, eslatma), imtihon formati va CLB jadvali.
- Har mashqdan keyin tabrik ekrani (+XP). XP va streak bot bilan umumiy (`game.js`).

## Ishga tushirish (Railway)
1. Telegram'da @BotFather → /newbot → tokenni oling.
2. Railway'da shu repodan yangi servis oching (Start command: `npm start`).
3. Variables:
   - `BOT_TOKEN` — BotFather tokeni (majburiy)
   - `GEMINI_API_KEY` — Writing/Speaking baholash uchun
   - `DATA_DIR=/data` va servisga `/data` ga volume ulang (natijalar o'chib ketmasligi uchun)
4. Deploy. Botga /start yozing.
