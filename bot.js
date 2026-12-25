// IELTS General Training: 30 kunlik mashq — Telegram bot
// created by Xojibayev Islomjon
//
// Muhit o'zgaruvchilari (Railway > Variables):
//   BOT_TOKEN       — @BotFather bergan token (majburiy)
//   GEMINI_API_KEY  — Writing va Speaking'ni baholash uchun (ixtiyoriy)
//   GEMINI_MODEL    — ixtiyoriy, odatiy: gemini-3.5-flash-lite
//   DATA_DIR        — natijalar saqlanadigan papka (Railway volume), odatiy: ./data
//   START_DATE      — reja boshlanadigan kun, odatiy: 2026-12-18
//   REMIND_HOUR     — kunlik eslatma soati (Toshkent vaqti), odatiy: 9

const fs = require("fs");
const path = require("path");
const { Bot, InlineKeyboard, InputFile } = require("grammy");
const googleTTS = require("google-tts-api");
const { PLAN, LIS, RD, WR, SP } = require("./data");
const srs = require("./srs");

const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) { console.error("BOT_TOKEN topilmadi. Railway Variables'ga qo'shing."); process.exit(1); }
const GKEY = process.env.GEMINI_API_KEY || "";
const GMODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const START = (process.env.START_DATE || "2026-12-18").split("-").map(Number);
const REMIND_HOUR = Number(process.env.REMIND_HOUR || 9);
const TZ_OFFSET = 5; // Toshkent, UTC+5

/* ---------- Saqlash ---------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, "users.json");
let DB = {};
try { DB = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch (e) { DB = {}; }
let saveT = null;
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const tmp = DB_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(DB));
    fs.renameSync(tmp, DB_FILE);
  }, 300);
}
function user(ctx) {
  const id = String(ctx.from.id);
  if (!DB[id]) DB[id] = { done: {}, results: [], mocks: [], remind: true, chat: ctx.chat && ctx.chat.id, last: "" };
  if (ctx.chat) DB[id].chat = ctx.chat.id;
  return DB[id];
}
const SES = new Map(); // vaqtinchalik holat: test, yozish kutilmoqda va h.k.
const ses = ctx => { const k = String(ctx.from.id); if (!SES.has(k)) SES.set(k, {}); return SES.get(k); };

/* ---------- Yordamchilar ---------- */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const words = s => (String(s).trim().match(/[A-Za-z0-9'\u2019-]+/g) || []).length;
const OY = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"];
const HK = ["yakshanba","dushanba","seshanba","chorshanba","payshanba","juma","shanba"];
const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];
const DAYS = PLAN.flatMap(w => w.days.map(d => ({ w: w.w, d })));
function tashNow() { return new Date(Date.now() + TZ_OFFSET * 3600e3); } // UTC maydonlari = Toshkent vaqti
function todayIso() { const d = tashNow(); return d.toISOString().slice(0, 10); }
function dayDate(n) { return new Date(Date.UTC(START[0], START[1] - 1, START[2] + n - 1)); }
function dlabel(d) { return d.getUTCDate() + "-" + OY[d.getUTCMonth()] + ", " + HK[d.getUTCDay()]; }
function todayN() {
  const t = new Date(todayIso() + "T00:00:00Z"), s = dayDate(1);
  return Math.floor((t - s) / 864e5) + 1;
}
async function longText(ctx, text, extra) {
  // Telegram xabari 4096 belgidan oshmasligi kerak
  const parts = []; let cur = "";
  for (const para of text.split("\n\n")) {
    if ((cur + "\n\n" + para).length > 3800 && cur) { parts.push(cur); cur = para; } else cur = cur ? cur + "\n\n" + para : para;
  }
  if (cur) parts.push(cur);
  for (let i = 0; i < parts.length; i++) await ctx.reply(parts[i], i === parts.length - 1 ? extra : undefined);
}

/* ---------- Menyu ---------- */
// Mini App manzili (Railway domeni). Bo'lsa, menyuning tepasida «Ilovani ochish» tugmasi chiqadi.
const APP_URL = (process.env.APP_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? "https://" + process.env.RAILWAY_PUBLIC_DOMAIN : "")).replace(/\/$/, "");
const MENU = (APP_URL ? new InlineKeyboard().webApp("\uD83D\uDCF1 Ilovani ochish", APP_URL + "/").row() : new InlineKeyboard())
  .text("\uD83D\uDCC5 Reja", "m:reja").text("\uD83C\uDFA7 Listening", "m:lis").row()
  .text("\uD83D\uDCD6 Reading", "m:rd").text("\u270D\uFE0F Writing", "m:wr").row()
  .text("\uD83D\uDDE3 Speaking", "m:sp").text("\uD83D\uDCCA Natijalar", "m:res").row()
  .text("\uD83C\uDFAF Taxminiy ball", "m:ball").text("\uD83E\uDDE0 So'zlar", "m:soz");
const back = () => new InlineKeyboard().text("\u2B05\uFE0F Menyu", "m:home");

const bot = new Bot(TOKEN);

// Bot va bosh menyu sarlavhasi (egasi 2026-12-20)
const TITLE = "Hojiboyev Islomjonning Kanadaga ketish uchun 30 kunlik o'quv rejasi \u2014 IELTS olish uchun";

async function home(ctx, edit) {
  const u = user(ctx);
  const n = todayN();
  const done = Object.values(u.done).filter(Boolean).length;
  let t = "<i>Tayyorgarlik uchun</i>\n<b>" + TITLE + "</b>\n\nMaqsad: Kanada RCIP uchun har bo'limda kamida CLB 5.\n\n" +
    "CLB 5 uchun kerakli ball (qavsda CLB 6):\nListening 5.0 (5.5) \u00b7 Reading 4.0 (5.0)\nWriting 5.0 (5.5) \u00b7 Speaking 5.0 (5.5)\n\n" +
    "Bajarildi: <b>" + done + " / " + DAYS.length + "</b> kun \u00b7 So'zlar: <b>" + Object.keys(srs.summary(u)).length + " / " + srs.WORDS.length + "</b>";
  if (n >= 1 && n <= DAYS.length) t += "\nBugun: <b>" + n + "-kun</b> \u2014 " + esc(DAYS[n - 1].d[0]);
  else if (n < 1) t += "\nReja " + dlabel(dayDate(1)) + " kuni boshlanadi.";
  const opt = { parse_mode: "HTML", reply_markup: MENU };
  if (edit) { try { return await ctx.editMessageText(t, opt); } catch (e) {} }
  return ctx.reply(t, opt);
}

bot.command(["start", "menu"], async ctx => { SES.delete(String(ctx.from.id)); user(ctx); persist(); await home(ctx); });
bot.command("bekor", async ctx => { SES.delete(String(ctx.from.id)); await ctx.reply("Bekor qilindi.", { reply_markup: back() }); });
bot.command("eslatma", async ctx => {
  const u = user(ctx); u.remind = !u.remind; persist();
  await ctx.reply(u.remind ? "Har kuni soat " + REMIND_HOUR + ":00 da bugungi reja yuboriladi." : "Kunlik eslatma o'chirildi. Qayta yoqish: /eslatma");
});
bot.callbackQuery("m:home", async ctx => { await ctx.answerCallbackQuery(); SES.delete(String(ctx.from.id)); await home(ctx, true); });

/* ---------- Reja ---------- */
function planText(u, n) {
  const x = DAYS[n - 1], d = x.d, k = "d" + n;
  const isT = n === todayN();
  return "<b>" + esc(x.w) + "</b>\n\n" + (u.done[k] ? "\u2705 " : "\u2B1C ") + "<b>" + n + "-kun \u00b7 " + dlabel(dayDate(n)) + (isT ? " (bugun)" : "") + "</b>" +
    (d[3] ? "\n\uD83C\uDF38 To'liq sinov testi kuni. Ish kuniga to'g'ri kelsa, dam olish kuniga surishingiz mumkin." : "") +
    "\n\n" + esc(d[0]) + "\n<i>Qo'shimcha: " + esc(d[1]) + "</i>" +
    "\n\nBajarildi: " + Object.values(u.done).filter(Boolean).length + " / " + DAYS.length;
}
function planKb(u, n) {
  const d = DAYS[n - 1].d, k = "d" + n;
  const go = { listening: ["\uD83C\uDFA7 Listening", "m:lis"], reading: ["\uD83D\uDCD6 Reading", "m:rd"], writing: ["\u270D\uFE0F Writing", "m:wr"], speaking: ["\uD83D\uDDE3 Speaking", "m:sp"], natijalar: ["\uD83D\uDCCA Ballni yozish", "m:res"] }[d[2]];
  const kb = new InlineKeyboard().text(u.done[k] ? "\u21A9\uFE0F Belgini olish" : "\u2705 Bajarildi", "p:t:" + n);
  if (go) kb.text(go[0], go[1]);
  kb.row();
  if (n > 1) kb.text("\u25C0\uFE0F " + (n - 1) + "-kun", "p:g:" + (n - 1));
  if (n < DAYS.length) kb.text((n + 1) + "-kun \u25B6\uFE0F", "p:g:" + (n + 1));
  kb.row().text("\uD83D\uDDD3 Bugun", "p:g:0").text("\u2B05\uFE0F Menyu", "m:home");
  return kb;
}
async function showPlan(ctx, n, edit) {
  const u = user(ctx);
  if (!n) n = Math.min(Math.max(todayN(), 1), DAYS.length);
  const opt = { parse_mode: "HTML", reply_markup: planKb(u, n) };
  if (edit) { try { return await ctx.editMessageText(planText(u, n), opt); } catch (e) { if (String(e).includes("not modified")) return; } }
  return ctx.reply(planText(u, n), opt);
}
bot.callbackQuery("m:reja", async ctx => { await ctx.answerCallbackQuery(); await showPlan(ctx, 0, true); });
bot.command("reja", ctx => showPlan(ctx, 0));
bot.callbackQuery(/^p:g:(\d+)$/, async ctx => { await ctx.answerCallbackQuery(); await showPlan(ctx, +ctx.match[1], true); });
bot.callbackQuery(/^p:t:(\d+)$/, async ctx => {
  const u = user(ctx), n = +ctx.match[1], k = "d" + n;
  u.done[k] = !u.done[k]; persist();
  await ctx.answerCallbackQuery(u.done[k] ? "Barakalla!" : "Belgi olindi");
  await showPlan(ctx, n, true);
});

/* ---------- Mashq tanlash ---------- */
function lastRes(u, id) { return u.results.filter(r => r.id === id).pop(); }
function pickKb(u, list, prefix, label) {
  const kb = new InlineKeyboard();
  for (const x of list) {
    const r = lastRes(u, x.id);
    const tag = r ? (r.band ? " \u00b7 " + r.s : " \u00b7 " + r.s + "/" + r.n) : "";
    kb.text((label ? label(x) : x.t) + tag, prefix + x.id).row();
  }
  return kb.text("\u2B05\uFE0F Menyu", "m:home");
}
bot.callbackQuery("m:lis", async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("<b>\uD83C\uDFA7 Listening</b>\nMashqni tanlang. Bot audio yuboradi, keyin savollarni birma-bir beradi.\nImtihondagidek audioni bir marta tinglashga harakat qiling.", { parse_mode: "HTML", reply_markup: pickKb(user(ctx), LIS, "l:") }).catch(() => {});
});
bot.callbackQuery("m:rd", async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("<b>\uD83D\uDCD6 Reading</b>\nMashqni tanlang. Bot matnni yuboradi, keyin savollarni birma-bir beradi.\nMaqsad: CLB 5 uchun 4.0, CLB 6 uchun 5.0.", { parse_mode: "HTML", reply_markup: pickKb(user(ctx), RD, "r:") }).catch(() => {});
});
bot.callbackQuery("m:wr", async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("<b>\u270D\uFE0F Writing</b>\nTask 1: xat, kamida 150 so'z, 20 daqiqa.\nTask 2: insho, kamida 250 so'z, 40 daqiqa. Task 2 ballga ikki baravar ko'p ta'sir qiladi.", { parse_mode: "HTML", reply_markup: pickKb(user(ctx), WR, "w:", x => "Task " + x.k + ": " + x.lv) }).catch(() => {});
});
bot.callbackQuery("m:sp", async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("<b>\uD83D\uDDE3 Speaking</b>\nSavolni tanlang. Javobni <b>ovozli xabar</b> qilib yuboring (yoki yozing).", { parse_mode: "HTML", reply_markup: pickKb(user(ctx), SP, "s:", x => x.lv) }).catch(() => {});
});
for (const [c, h] of [["listening", "m:lis"], ["reading", "m:rd"], ["writing", "m:wr"], ["speaking", "m:sp"]]) {
  bot.command(c, ctx => ctx.reply("Tanlang:", { reply_markup: new InlineKeyboard().text("Ochish", h) }));
}

/* ---------- Audio (Listening) ---------- */
const VOICE = { airy: "en-GB", rounded: "en-US", glassy: "en-AU" };
const AUDIO_DIR = path.join(DATA_DIR, "audio");
fs.mkdirSync(AUDIO_DIR, { recursive: true });
async function audioFor(ex) {
  const f = path.join(AUDIO_DIR, ex.id + ".mp3");
  if (fs.existsSync(f)) return f;
  const bufs = [];
  for (const [v, text] of ex.lines) {
    const parts = await googleTTS.getAllAudioBase64(text, { lang: VOICE[v] || "en-GB", slow: false, host: "https://translate.google.com", splitPunct: ",.?;" });
    for (const p of parts) bufs.push(Buffer.from(p.base64, "base64"));
  }
  fs.writeFileSync(f, Buffer.concat(bufs));
  return f;
}

async function wordAudio(w) {
  const f = path.join(AUDIO_DIR, "w_" + w.id + ".mp3");
  if (!fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(await googleTTS.getAudioBase64(w.en, { lang: "en-GB", slow: false, host: "https://translate.google.com" }), "base64"));
  return f;
}

/* ---------- So'zlar (FSRS takrorlash) ---------- */
// Avval muddati kelgan so'zlar, keyin joriy to'plamdan yangilari. «Bilmadim» deyilgani shu mashq oxirida yana so'raladi;
// jadvalga esa faqat birinchi javob yoziladi.
function newWords(u) { const ids = [...srs.due(u), ...srs.fresh(u)]; return { ids, n: ids.length, again: new Set() }; }
function wordMsg(q) {
  const w = srs.BY.get(q.ids[0]);
  return ["<b>\uD83E\uDDE0 So'zlar</b> \u00b7 " + (q.again.has(w.id) ? "yana bir bor" : (q.n - q.ids.filter(x => !q.again.has(x)).length + 1) + " / " + q.n) +
    "\n\n<b>" + esc(w.en) + "</b>  <i>" + esc(w.pos) + "</i>\n\n<tg-spoiler>" + esc(w.uz) + "\n" + esc(w.ex) + "</tg-spoiler>\n\nTarjimasini eslang, keyin yopiq joyni bosib tekshiring.",
  new InlineKeyboard().text("Bilmadim", "v:1:" + w.id).text("Qiyin", "v:2:" + w.id).text("Bildim", "v:3:" + w.id).row().text("\uD83D\uDD0A Talaffuzi", "v:p:" + w.id).text("\u2B05\uFE0F Menyu", "m:home")];
}
async function showWord(ctx, edit) {
  const q = ses(ctx).wq;
  const [t, kb] = q && q.ids.length ? wordMsg(q) : ["<b>\uD83E\uDDE0 So'zlar</b>\n\n" + (q && q.n ? "Bugungi " + q.n + " ta so'z tugadi. Takrorlash vaqti kelganda bot eslatadi." : "Hozir takrorlanadigan so'z yo'q, hamma to'plam o'tilgan. Ertaga qayting."), back()];
  const opt = { parse_mode: "HTML", reply_markup: kb };
  if (edit) { try { return await ctx.editMessageText(t, opt); } catch (e) { if (String(e).includes("not modified")) return; } }
  return ctx.reply(t, opt);
}
bot.callbackQuery("m:soz", async ctx => { await ctx.answerCallbackQuery(); ses(ctx).wq = newWords(user(ctx)); await showWord(ctx, true); });
bot.command("sozlar", async ctx => { ses(ctx).wq = newWords(user(ctx)); await showWord(ctx); });
bot.callbackQuery(/^v:([123]):(\w+)$/, async ctx => {
  await ctx.answerCallbackQuery();
  const g = +ctx.match[1], id = ctx.match[2], u = user(ctx), s = ses(ctx);
  if (!srs.BY.has(id)) return;
  if (!s.wq) s.wq = newWords(u); // bot qayta ishga tushgan
  if (s.wq.ids[0] !== id) return showWord(ctx, true); // eski xabar yoki tugma ikki marta bosilgan
  if (!s.wq.again.has(id)) { srs.answer(u, id, g); persist(); }
  s.wq.ids.shift();
  if (g === 1) { s.wq.again.add(id); s.wq.ids.push(id); }
  await showWord(ctx, true);
});
bot.callbackQuery(/^v:p:(\w+)$/, async ctx => {
  const w = srs.BY.get(ctx.match[1]);
  await ctx.answerCallbackQuery();
  if (!w) return;
  try { await ctx.replyWithAudio(new InputFile(await wordAudio(w), w.en + ".mp3"), { title: w.en, performer: "IELTS so'zlari" }); }
  catch (e) { console.error("TTS", e.message); await ctx.reply("Talaffuzni hozir tayyorlab bo'lmadi, birozdan keyin urinib ko'ring."); }
});

/* ---------- Test oqimi (Listening va Reading) ---------- */
bot.callbackQuery(/^l:(\w+)$/, async ctx => {
  const ex = LIS.find(x => x.id === ctx.match[1]); if (!ex) return ctx.answerCallbackQuery();
  await ctx.answerCallbackQuery("Audio tayyorlanmoqda...");
  const s = ses(ctx); s.write = null; s.speak = null; s.quiz = { ex, sec: "Listening", i: 0, s: 0, wrong: [] };
  await ctx.reply("<b>" + esc(ex.t) + "</b>\n" + esc(ex.d) + "\n\nSavollar:\n" + ex.qs.map((q, i) => (i + 1) + ". " + esc(q.q)).join("\n"), { parse_mode: "HTML" });
  try {
    await ctx.replyWithChatAction("upload_voice");
    const f = await audioFor(ex);
    await ctx.replyWithAudio(new InputFile(f, ex.id + ".mp3"), { title: ex.t, performer: "IELTS mashq", reply_markup: new InlineKeyboard().text("\u25B6\uFE0F Savollarga javob berish", "q:start") });
  } catch (e) {
    console.error("TTS", e.message);
    await ctx.reply("Audioni tayyorlab bo'lmadi. Matnni ovoz chiqarib o'qing, so'ng savollarga javob bering:\n\n" + ex.lines.map(l => l[1]).join("\n"), { reply_markup: new InlineKeyboard().text("\u25B6\uFE0F Savollarga javob berish", "q:start") });
  }
});
bot.callbackQuery(/^r:(\w+)$/, async ctx => {
  const ex = RD.find(x => x.id === ctx.match[1]); if (!ex) return ctx.answerCallbackQuery();
  await ctx.answerCallbackQuery();
  const s = ses(ctx); s.write = null; s.speak = null; s.quiz = { ex, sec: "Reading", i: 0, s: 0, wrong: [], tfng: !!ex.tfng };
  await ctx.reply("<b>" + esc(ex.t) + "</b>\n" + esc(ex.d), { parse_mode: "HTML" });
  await longText(ctx, ex.text, { reply_markup: new InlineKeyboard().text("\u25B6\uFE0F Savollarni boshlash (" + ex.m + " daqiqa)", "q:start") });
});
bot.callbackQuery("q:start", async ctx => {
  await ctx.answerCallbackQuery();
  const s = ses(ctx); if (!s.quiz) return ctx.reply("Mashqni qaytadan tanlang.", { reply_markup: back() });
  s.quiz.i = 0; s.quiz.s = 0; s.quiz.wrong = []; s.quiz.t0 = Date.now();
  await askQ(ctx);
});
async function askQ(ctx) {
  const z = ses(ctx).quiz, q = z.ex.qs[z.i];
  const head = "<b>" + (z.i + 1) + "/" + z.ex.qs.length + ".</b> " + esc(q.q);
  if (q.o || z.tfng) {
    const kb = new InlineKeyboard();
    (q.o || TFNG).forEach((o, j) => { if (j) kb.row(); kb.text((q.o ? "ABC"[j] + ") " : "") + o, "q:a:" + z.i + ":" + j); });
    await ctx.reply(head, { parse_mode: "HTML", reply_markup: kb });
  } else {
    z.wait = true;
    await ctx.reply(head + "\n\n<i>Javobni yozib yuboring.</i>", { parse_mode: "HTML" });
  }
}
function rightOf(z, q) { return q.o ? "ABC"[+q.a[0]] + ") " + q.o[+q.a[0]] : z.tfng ? TFNG[+q.a[0]] : (q.show || q.a[0]); }
async function answer(ctx, v, isOpt) {
  const z = ses(ctx).quiz, q = z.ex.qs[z.i];
  const ok = isOpt ? q.a.includes(v) : q.a.includes(norm(v));
  if (ok) z.s++; else z.wrong.push(z.i + 1);
  await ctx.reply(ok ? "\u2705 To'g'ri" : "\u274C Noto'g'ri. To'g'ri javob: " + rightOf(z, q));
  z.i++; z.wait = false;
  if (z.i < z.ex.qs.length) return askQ(ctx);
  await finishQuiz(ctx);
}
bot.callbackQuery(/^q:a:(\d+):(\d+)$/, async ctx => {
  const z = ses(ctx).quiz;
  if (!z || +ctx.match[1] !== z.i) return ctx.answerCallbackQuery("Bu savolga javob berilgan");
  await ctx.answerCallbackQuery();
  try { await ctx.editMessageReplyMarkup(); } catch (e) {}
  await answer(ctx, ctx.match[2], true);
});
async function finishQuiz(ctx) {
  const s = ses(ctx), z = s.quiz, u = user(ctx), n = z.ex.qs.length;
  u.results.push({ id: z.ex.id, sec: z.sec, t: z.ex.t, s: z.s, n, d: todayIso() });
  u.results = u.results.slice(-300); persist();
  const min = z.t0 ? Math.round((Date.now() - z.t0) / 60000) : null;
  let t = "<b>Natija: " + z.s + " / " + n + "</b>" + (min != null ? " \u00b7 " + min + " daqiqa" : "") + "\n\n" +
    (z.s / n >= .6 ? "Yaxshi natija. Xato javoblarni matndan topib, sababini xatolar daftariga yozing." : "Xato javoblarni matndan qidirib toping va sababini yozing. Keyin shu mashqni 2\u20133 kundan so'ng qayta ishlang.") +
    (z.wrong.length ? "\nXato savollar: " + z.wrong.join(", ") : "") +
    "\n\n<i>Bu qisqa mashq, shuning uchun aniq IELTS balli emas. Haqiqiy ball uchun to'liq sinov testini ishlang.</i>";
  const kb = new InlineKeyboard();
  if (z.sec === "Listening") kb.text("\uD83D\uDCDD Matnni ko'rish", "q:tr:" + z.ex.id).row();
  kb.text("\uD83D\uDD01 Qaytadan", (z.sec === "Listening" ? "l:" : "r:") + z.ex.id).text("\u2B05\uFE0F Menyu", "m:home");
  s.quiz = null;
  await ctx.reply(t, { parse_mode: "HTML", reply_markup: kb });
}
bot.callbackQuery(/^q:tr:(\w+)$/, async ctx => {
  const ex = LIS.find(x => x.id === ctx.match[1]); await ctx.answerCallbackQuery(); if (!ex) return;
  await longText(ctx, ex.lines.map(l => l[1]).join("\n\n"), { reply_markup: back() });
});

/* ---------- Gemini bilan baholash ---------- */
function gradePrompt(kind, p, text, audio) {
  const base = kind === "w"
    ? `You are an experienced IELTS examiner. Assess this IELTS General Training Writing Task ${p.k} answer (${p.k === 1 ? "a letter, minimum 150 words" : "an essay, minimum 250 words"}) using the public IELTS band descriptors: ${p.k === 1 ? "Task Achievement" : "Task Response"}, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy. Be honest and strict, like a real examiner; do not inflate scores. If the answer is under the word limit or off-topic, reflect that.

QUESTION:
${p.p}

CANDIDATE ANSWER (${words(text)} words):
${text}`
    : audio
      ? `You are an experienced IELTS speaking examiner. The attached audio is the candidate's spoken answer. Transcribe it, then assess Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy and Pronunciation from the audio. Be honest and strict.

QUESTION (IELTS Speaking Part ${p.k}):
${p.p}`
      : `You are an experienced IELTS speaking examiner. The candidate's answer was typed below, so you cannot judge pronunciation: say so once and assess Fluency and Coherence, Lexical Resource and Grammatical Range and Accuracy from the text, and give pronunciation as null. Be honest and strict.

QUESTION (IELTS Speaking Part ${p.k}):
${p.p}

CANDIDATE ANSWER (${words(text)} words):
${text}`;
  return base + `

Write all explanations in Uzbek (Latin script). Keep English examples and corrections in English.
Return only JSON with this shape:
{${audio ? '"transcript": string (what the candidate said),\n ' : ""}"overall": number (band, may be .5),
 "criteria":[{"name": string (criterion name in English), "band": number or null}],
 "strengths":[string, ...] (2-3 items, Uzbek),
 "mistakes":[{"wrong": string (exact words from the answer), "right": string (corrected English), "why": string (short Uzbek explanation)}] (up to 6),
 "next":[string, ...] (2-3 concrete things to practise next, Uzbek),
 "better": string (one improved paragraph or answer section in English, based on the candidate's ideas)}`;
}
async function gemini(prompt, audioB64, mime) {
  const parts = [{ text: prompt }];
  if (audioB64) parts.push({ inline_data: { mime_type: mime || "audio/ogg", data: audioB64 } });
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": GKEY },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.3 } })
  });
  if (!r.ok) throw new Error("Gemini " + r.status + ": " + (await r.text()).slice(0, 200));
  const j = await r.json();
  const txt = (j.candidates?.[0]?.content?.parts || []).map(x => x.text || "").join("");
  return JSON.parse(txt.replace(/^```json\s*|```\s*$/g, ""));
}
function fbText(fb) {
  const L = a => (Array.isArray(a) ? a : []).map(x => "\u2022 " + esc(x)).join("\n");
  let t = "";
  if (fb.transcript) t += "<b>Siz aytgan gaplar:</b>\n<i>" + esc(fb.transcript) + "</i>\n\n";
  t += "<b>Taxminiy ball: " + esc(fb.overall ?? "\u2014") + "</b>\n";
  t += (Array.isArray(fb.criteria) ? fb.criteria : []).map(c => esc(c.name) + ": " + (c.band == null ? "\u2014" : esc(c.band))).join("\n");
  t += "\n\n<b>Yaxshi tomonlar</b>\n" + L(fb.strengths);
  const mk = (Array.isArray(fb.mistakes) ? fb.mistakes : []).map(m => "\u274C " + esc(m.wrong) + "\n\u2705 " + esc(m.right) + "\n<i>" + esc(m.why) + "</i>").join("\n\n");
  if (mk) t += "\n\n<b>Xatolar va to'g'ri varianti</b>\n" + mk;
  t += "\n\n<b>Keyingi mashq</b>\n" + L(fb.next);
  t += "\n\n<i>Bu taxminiy baho, rasmiy IELTS balli emas. Maqsad: CLB 5 uchun 5.0, CLB 6 uchun 5.5.</i>";
  return t;
}
async function grade(ctx, kind, p, text, audioB64) {
  if (!GKEY) return ctx.reply("Baholash hali yoqilmagan: bot egasi Railway Variables'ga GEMINI_API_KEY qo'shishi kerak.", { reply_markup: back() });
  await ctx.replyWithChatAction("typing");
  const wait = await ctx.reply("Tekshirilmoqda, 20\u201340 soniya...");
  try {
    const fb = await gemini(gradePrompt(kind, p, text, !!audioB64), audioB64);
    const u = user(ctx), ov = Number(fb.overall);
    if (isFinite(ov) && ov > 0) { u.results.push({ id: p.id, sec: kind === "w" ? "Writing" : "Speaking", t: p.lv, s: ov, n: 9, d: todayIso(), band: 1 }); persist(); }
    await ctx.api.deleteMessage(ctx.chat.id, wait.message_id).catch(() => {});
    await longText(ctx, fbText(fb), { parse_mode: "HTML" });
    if (fb.better) await longText(ctx, "\uD83D\uDCA1 Yaxshilangan namuna:\n\n" + fb.better);
    const list = kind === "w" ? "m:wr" : "m:sp";
    await ctx.reply("Yana mashq qilasizmi?", { reply_markup: new InlineKeyboard().text("\uD83D\uDD01 Boshqa topshiriq", list).text("\u2B05\uFE0F Menyu", "m:home") });
  } catch (e) {
    console.error(e.message);
    await ctx.api.deleteMessage(ctx.chat.id, wait.message_id).catch(() => {});
    await ctx.reply(String(e.message).includes("429") ? "Hozir juda ko'p so'rov bo'ldi. Bir necha daqiqadan keyin qayta yuboring." : "Tekshirib bo'lmadi. Bir ozdan keyin qayta yuboring.");
  }
}

/* ---------- Writing ---------- */
bot.callbackQuery(/^w:(\w+)$/, async ctx => {
  const p = WR.find(x => x.id === ctx.match[1]); await ctx.answerCallbackQuery(); if (!p) return;
  const s = ses(ctx); s.quiz = null; s.speak = null; s.write = { p, t0: Date.now() };
  await ctx.reply("<b>Task " + p.k + ": " + esc(p.lv) + "</b> \u00b7 " + p.m + " daqiqa, kamida " + p.min + " so'z\n\n" + esc(p.p) +
    "\n\n<i>Vaqt hozir boshlandi. Javobingizni bitta xabar qilib ingliz tilida yozing.</i>", { parse_mode: "HTML", reply_markup: back() });
});
/* ---------- Speaking ---------- */
bot.callbackQuery(/^s:(\w+)$/, async ctx => {
  const p = SP.find(x => x.id === ctx.match[1]); await ctx.answerCallbackQuery(); if (!p) return;
  const s = ses(ctx); s.quiz = null; s.write = null; s.speak = { p };
  await ctx.reply("<b>" + esc(p.lv) + "</b>\n\n" + esc(p.p) + "\n\n" +
    (p.prep ? "\u23F1 1 daqiqa tayyorlaning, so'ng " : "\u23F1 ") + p.m + " daqiqa gapiring.\n<i>\uD83C\uDF99 Javobni ovozli xabar qilib yuboring. Ovozli xabarda talaffuz ham baholanadi. Yozib yuborsangiz ham bo'ladi.</i>", { parse_mode: "HTML", reply_markup: back() });
});
bot.on(["message:voice", "message:audio"], async ctx => {
  const s = ses(ctx);
  if (!s.speak) return ctx.reply("Avval Speaking bo'limidan savol tanlang.", { reply_markup: new InlineKeyboard().text("\uD83D\uDDE3 Speaking", "m:sp") });
  const v = ctx.message.voice || ctx.message.audio;
  if (v.duration && v.duration > 600) return ctx.reply("Ovozli xabar 10 daqiqadan qisqa bo'lsin.");
  if (!GKEY) return grade(ctx, "s", s.speak.p, "", null);
  try {
    const file = await ctx.getFile();
    const r = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${file.file_path}`);
    const b64 = Buffer.from(await r.arrayBuffer()).toString("base64");
    await grade(ctx, "s", s.speak.p, "", b64);
  } catch (e) { console.error(e.message); await ctx.reply("Ovozli xabarni o'qib bo'lmadi. Qayta yuboring yoki javobni yozing."); }
});

/* ---------- Natijalar ---------- */
const TG = { L: [5, 5.5], R: [4, 5], W: [5, 5.5], S: [5, 5.5] };
const NM = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" };
function resText(u) {
  let t = "<b>\uD83D\uDCCA Natijalar</b>\nTo'liq sinov testidan (British Council, IDP yoki kitob) olgan ballaringizni qo'shing.\n";
  if (u.mocks.length) {
    t += "\n<b>Sinov testlari</b> (\u2705 CLB 5 o'tdi, \u2B50 CLB 6 ham bor)\n";
    for (const m of u.mocks.slice(-8).reverse()) {
      let all = true;
      const cells = ["L", "R", "W", "S"].map(k => { const v = m[k]; if (v == null) { all = false; return k + " \u2014"; } if (v < TG[k][0]) all = false; return k + " " + v + (v >= TG[k][1] ? "\u2B50" : v >= TG[k][0] ? "\u2705" : "\u274C"); });
      t += m.d + ": " + cells.join(" \u00b7 ") + (all ? " \u2192 CLB 5 bor" : "") + "\n";
    }
  }
  const rs = u.results.slice(-12).reverse();
  t += "\n<b>Mashqlar tarixi</b>\n" + (rs.length ? rs.map(r => r.d + " \u00b7 " + r.sec + " \u00b7 " + esc(r.t) + " \u00b7 " + (r.band ? "taxminan " + r.s : r.s + "/" + r.n)).join("\n") : "Hali mashq ishlanmagan. Listening yoki Reading'dan boshlang.");
  return t;
}
bot.callbackQuery("m:res", async ctx => {
  await ctx.answerCallbackQuery();
  const u = user(ctx);
  const kb = new InlineKeyboard().text("\u2795 Sinov testi ballini qo'shish", "n:new").row();
  if (u.results.length) kb.text("\uD83D\uDDD1 Tarixni tozalash", "n:clr").row();
  kb.text("\u2B05\uFE0F Menyu", "m:home");
  await ctx.editMessageText(resText(u), { parse_mode: "HTML", reply_markup: kb }).catch(() => ctx.reply(resText(u), { parse_mode: "HTML", reply_markup: kb }));
});
bot.command("natijalar", ctx => ctx.reply("Natijalar:", { reply_markup: new InlineKeyboard().text("Ochish", "m:res") }));
const ORDER = ["L", "R", "W", "S"];
function bandKb(k) {
  const kb = new InlineKeyboard(); let c = 0;
  for (let b = 3; b <= 9; b += .5) { kb.text(String(b), "n:b:" + k + ":" + b); if (++c % 5 === 0) kb.row(); }
  return kb.row().text("O'tkazib yuborish", "n:b:" + k + ":x").text("Bekor", "m:res");
}
bot.callbackQuery("n:new", async ctx => {
  await ctx.answerCallbackQuery(); ses(ctx).mock = { d: todayIso() };
  await ctx.editMessageText("<b>Listening</b> ballini tanlang:", { parse_mode: "HTML", reply_markup: bandKb("L") });
});
bot.callbackQuery(/^n:b:([LRWS]):(x|[\d.]+)$/, async ctx => {
  await ctx.answerCallbackQuery();
  const s = ses(ctx); if (!s.mock) s.mock = { d: todayIso() };
  const k = ctx.match[1]; if (ctx.match[2] !== "x") s.mock[k] = +ctx.match[2];
  const nx = ORDER[ORDER.indexOf(k) + 1];
  if (nx) return ctx.editMessageText("<b>" + NM[nx] + "</b> ballini tanlang:", { parse_mode: "HTML", reply_markup: bandKb(nx) });
  const u = user(ctx), m = s.mock; s.mock = null;
  if (ORDER.some(x => m[x] != null)) { u.mocks.push(m); persist(); }
  await ctx.editMessageText(resText(u), { parse_mode: "HTML", reply_markup: new InlineKeyboard().text("\uD83C\uDFAF Taxminiy ball", "m:ball").text("\u2B05\uFE0F Menyu", "m:home") });
});
bot.callbackQuery("n:clr", async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("Mashqlar tarixi o'chirilsinmi? Sinov testi ballari qoladi.", { reply_markup: new InlineKeyboard().text("Ha, o'chirish", "n:clr2").text("Yo'q", "m:res") });
});
bot.callbackQuery("n:clr2", async ctx => {
  await ctx.answerCallbackQuery("O'chirildi"); const u = user(ctx); u.results = []; persist();
  await ctx.editMessageText(resText(u), { parse_mode: "HTML", reply_markup: back() });
});

/* ---------- Taxminiy ball ---------- */
const LA = [[16, 5], [23, 6], [30, 7], [35, 8], [40, 9]], RA = [[15, 4], [23, 5], [30, 6], [35, 7], [40, 9]];
function rawBand(raw, A) { if (raw < A[0][0]) return { b: A[0][1] - .5, low: 1 }; for (let i = 1; i < A.length; i++) { const [a, x] = A[i - 1], [c, y] = A[i]; if (raw <= c) return { b: Math.floor((x + (raw - a) / (c - a) * (y - x)) * 2) / 2 }; } return { b: 9 }; }
const r5 = x => Math.round(x * 2) / 2;
const avg = a => a.reduce((p, c) => p + c, 0) / a.length;
const CLB = [[10, { L: 8.5, R: 8, W: 7.5, S: 7.5 }], [9, { L: 8, R: 7, W: 7, S: 7 }], [8, { L: 7.5, R: 6.5, W: 6.5, S: 6.5 }], [7, { L: 6, R: 6, W: 6, S: 6 }], [6, { L: 5.5, R: 5, W: 5.5, S: 5.5 }], [5, { L: 5, R: 4, W: 5, S: 5 }], [4, { L: 4.5, R: 3.5, W: 4, S: 4 }]];
const clbOf = (k, b) => { for (const [c, t] of CLB) if (b >= t[k]) return c; return 0; };
function comb(m, p, n, low) {
  if (!m.length && p == null) return null;
  const mv = m.length ? avg(m) : null;
  const v = mv != null && p != null ? (2 * mv + p) / 3 : mv != null ? mv : p;
  return { b: r5(v), mock: m.length, prac: n, low: low && !m.length };
}
function estimate(u) {
  const out = {};
  const mocks = k => u.mocks.filter(m => m[k] != null).slice(-2).map(m => m[k]);
  for (const [k, sec, A] of [["L", "Listening", LA], ["R", "Reading", RA]]) {
    const pr = u.results.filter(r => r.sec === sec && !r.band).slice(-3);
    let p = null, low = 0;
    if (pr.length) { const pct = pr.reduce((a, r) => a + r.s, 0) / pr.reduce((a, r) => a + r.n, 0); const x = rawBand(pct * 40, A); p = x.b; low = x.low; }
    out[k] = comb(mocks(k), p, pr.length, low);
  }
  const wr = u.results.filter(r => r.sec === "Writing");
  const t1 = wr.filter(r => /^w1/.test(r.id)).slice(-3).map(r => r.s), t2 = wr.filter(r => /^w2/.test(r.id)).slice(-3).map(r => r.s);
  const wp = t1.length && t2.length ? (avg(t1) + 2 * avg(t2)) / 3 : t2.length ? avg(t2) : t1.length ? avg(t1) : null;
  out.W = comb(mocks("W"), wp, t1.length + t2.length, 0);
  const sp = u.results.filter(r => r.sec === "Speaking").slice(-3).map(r => r.s);
  out.S = comb(mocks("S"), sp.length ? avg(sp) : null, sp.length, 0);
  return out;
}
function ballText(u) {
  const E = estimate(u);
  let t = "<b>\uD83C\uDFAF Taxminiy ball</b>\n<i>Rasmiy IELTS balli emas, faqat taxmin. Sinov testi ballari ko'proq hisobga olinadi.</i>\n\n";
  let all = true; const bands = [], tips = [];
  for (const k of ORDER) {
    const e = E[k];
    if (!e) { all = false; t += NM[k] + ": \u2014 (ma'lumot yo'q)\n"; continue; }
    bands.push(e.b); const c = clbOf(k, e.b);
    t += (c >= 5 ? "\u2705 " : "\u274C ") + NM[k] + ": <b>" + (e.low ? "< " + (e.b + .5).toFixed(1) : e.b.toFixed(1)) + "</b> \u00b7 " + (c ? "CLB " + c : "CLB 4 dan past") +
      " <i>(" + [e.mock ? e.mock + " sinov" : "", e.prac ? e.prac + " mashq" : ""].filter(Boolean).join(", ") + ((e.mock + e.prac) < 2 ? ", ma'lumot kam" : "") + ")</i>\n";
    const t5 = CLB.find(x => x[0] === 5)[1][k], t6 = CLB.find(x => x[0] === 6)[1][k];
    if (e.b < t5) tips.push(NM[k] + ": CLB 5 uchun yana " + (t5 - e.b).toFixed(1) + " ball kerak.");
    else if (e.b < t6) tips.push(NM[k] + ": CLB 5 bor, CLB 6 uchun yana " + (t6 - e.b).toFixed(1) + " ball kerak.");
  }
  if (all) {
    const minC = Math.min(...ORDER.map(k => clbOf(k, E[k].b)));
    t += "\nUmumiy taxminiy ball: <b>" + r5(avg(bands)).toFixed(1) + "</b>\nCLB darajasi (eng past bo'lim bo'yicha): <b>" + (minC ? "CLB " + minC : "< CLB 4") + "</b>\n";
  } else t += "\nUmumiy ball uchun to'rt bo'limning hammasida kamida bitta natija kerak.\n";
  if (tips.length) t += "\n<b>Nimaga ko'proq e'tibor berish kerak</b>\n" + tips.map(x => "\u2022 " + x).join("\n");
  return t;
}
bot.callbackQuery("m:ball", async ctx => {
  await ctx.answerCallbackQuery(); const u = user(ctx);
  await ctx.editMessageText(ballText(u), { parse_mode: "HTML", reply_markup: back() }).catch(() => ctx.reply(ballText(u), { parse_mode: "HTML", reply_markup: back() }));
});
bot.command("ball", ctx => ctx.reply(ballText(user(ctx)), { parse_mode: "HTML", reply_markup: back() }));

/* ---------- Matnli xabarlar ---------- */
bot.on("message:text", async ctx => {
  const s = ses(ctx), text = ctx.message.text;
  if (s.quiz && s.quiz.wait) return answer(ctx, text, false);
  if (s.quiz && s.quiz.t0) return ctx.reply("Yuqoridagi variantlardan birini tanlang. Mashqni to'xtatish: /bekor");
  if (s.write) {
    const p = s.write.p, n = words(text), min = Math.round((Date.now() - s.write.t0) / 60000);
    await ctx.reply(n + " so'z (kamida " + p.min + ") \u00b7 " + min + " daqiqa" + (min > p.m ? " \u2014 vaqtdan oshdi" : "") + (n < p.min ? "\nSo'z soni kam, bu ballni pasaytiradi." : ""));
    if (n < 20) return ctx.reply("Avval kamida bir necha gap yozing.");
    s.write = null;
    return grade(ctx, "w", p, text);
  }
  if (s.speak) {
    if (words(text) < 20) return ctx.reply("Javob juda qisqa. Ovozli xabar yuboring yoki kamida bir necha gap yozing.");
    return grade(ctx, "s", s.speak.p, text);
  }
  return home(ctx);
});

/* ---------- Kunlik eslatma ---------- */
if (require.main === module) setInterval(async () => {
  const now = tashNow(), day = todayIso();
  if (now.getUTCHours() !== REMIND_HOUR) return;
  const n = todayN(); if (n < 1 || n > DAYS.length) return;
  for (const [id, u] of Object.entries(DB)) {
    if (!u.remind || !u.chat || u.last === day) continue;
    u.last = day; persist();
    const d = DAYS[n - 1].d, dueN = srs.due(u).length;
    await bot.api.sendMessage(u.chat, "\u2600\uFE0F <b>" + n + "-kun \u00b7 " + dlabel(dayDate(n)) + "</b>\n\n" + esc(d[0]) + "\n<i>Qo'shimcha: " + esc(d[1]) + "</i>" + (dueN ? "\n\n\uD83E\uDDE0 Takrorlash vaqti kelgan so'zlar: <b>" + dueN + "</b>" : ""), { parse_mode: "HTML", reply_markup: new InlineKeyboard().text("\uD83D\uDCC5 Rejani ochish", "p:g:" + n).row().text("\uD83E\uDDE0 So'zlar", "m:soz") }).catch(e => console.error("remind", id, e.message));
  }
}, 60e3);

bot.catch(e => console.error("Bot xatosi:", e.error && e.error.message || e));
if (require.main === module) bot.api.setMyCommands([
  { command: "start", description: "Bosh menyu" },
  { command: "reja", description: "Bugungi reja" },
  { command: "listening", description: "Listening mashqlari" },
  { command: "reading", description: "Reading mashqlari" },
  { command: "writing", description: "Writing topshiriqlari" },
  { command: "speaking", description: "Speaking savollari" },
  { command: "sozlar", description: "IELTS so'zlari va takrorlash" },
  { command: "natijalar", description: "Natijalar" },
  { command: "ball", description: "Taxminiy ball" },
  { command: "eslatma", description: "Kunlik eslatmani yoqish yoki o'chirish" },
  { command: "bekor", description: "Joriy mashqni bekor qilish" }
]).catch(() => {});
if (require.main === module) {
  require("./webapp")({ TOKEN, DB, persist, PLAN, LIS, RD, WR, SP, todayN, todayIso, dayDate, estimate, audioFor, wordAudio, GKEY, gemini, gradePrompt, TITLE, START });
  if (APP_URL) bot.api.setChatMenuButton({ menu_button: { type: "web_app", text: "Ilova", web_app: { url: APP_URL + "/" } } }).catch(e => console.error("menu button:", e.message));
  // Yangi foydalanuvchi botni ochganda (/start dan oldin) ko'radigan matn va profildagi qisqa tavsif
  bot.api.setMyDescription("Tayyorgarlik uchun\n\n" + TITLE + ".\n\nHar kuni: Listening, Reading, Writing va Speaking mashqlari, kunlik reja va taxminiy IELTS/CLB balli. Boshlash uchun \u00abStart\u00bb tugmasini bosing.").catch(e => console.error("setMyDescription:", e.message));
  bot.api.setMyShortDescription("Tayyorgarlik uchun: " + TITLE).catch(e => console.error("setMyShortDescription:", e.message));
  bot.start({ drop_pending_updates: true, onStart: i => console.log("Bot ishga tushdi: @" + i.username) });
  process.once("SIGTERM", () => bot.stop());
  process.once("SIGINT", () => bot.stop());
}
module.exports = bot;
