# IELTS General: 30 kunlik mashq — Telegram bot

created by Xojibayev Islomjon

Sahifadagi ilovaning Telegram ko'rinishi: kunlik reja (✅ belgilash, har kuni 9:00 da eslatma),
Listening (audio + savollar), Reading (matn + savollar), Writing va Speaking (Gemini baholaydi,
Speaking'da ovozli xabar talaffuz bilan baholanadi), natijalar va taxminiy IELTS/CLB balli.

So'zlar: 7 to'plam, 140 ta IELTS so'zi (`words.js`), talaffuz va aqlli takror — FSRS (`srs.js`, [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)). Bot va mini app bitta jadvaldan foydalanadi.
Sinov: `npm test` (internetsiz).

## Ishga tushirish (Railway)
1. Telegram'da @BotFather → /newbot → tokenni oling.
2. Railway'da shu repodan yangi servis oching (Start command: `npm start`).
3. Variables:
   - `BOT_TOKEN` — BotFather tokeni (majburiy)
   - `GEMINI_API_KEY` — Writing/Speaking baholash uchun
   - `DATA_DIR=/data` va servisga `/data` ga volume ulang (natijalar o'chib ketmasligi uchun)
4. Deploy. Botga /start yozing.
