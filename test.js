// Sinov: npm test (internetsiz, bot tokenisiz)
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const srs = require("./srs");
const data = require("./data");

const NOW = new Date("2026-12-25T10:00:00Z"), KUN = 864e5;

test("so'zlar: id takrorlanmaydi, hamma maydon to'liq, misolda so'zning o'zi bor", () => {
  assert.equal(new Set(srs.WORDS.map(w => w.id)).size, srs.WORDS.length);
  assert.equal(new Set(srs.WORDS.map(w => w.en)).size, srs.WORDS.length);
  for (const w of srs.WORDS) {
    assert.ok(w.en && w.pos && w.uz && /[.?!]$/.test(w.ex), w.id);
    assert.ok(w.en.toLowerCase().split(/[ -]/).every(p => w.ex.toLowerCase().includes(p.slice(0, Math.max(3, p.length - 2)))), w.en + ": " + w.ex);
  }
});

test("takror: bilgan so'z uzoqroq, bilmagani ertaga qaytadi; oraliq imtihondan oshib ketmaydi", () => {
  const u = {};
  const kun = (id, g, t = NOW) => (srs.answer(u, id, g, t).due - t) / KUN;
  assert.equal(kun("a1", 1), 1);
  assert.ok(kun("a2", 3) > 1);
  let t = NOW, d = 0;
  for (let i = 0; i < 6; i++) { d = kun("a3", 3, t); t = new Date(t.getTime() + d * KUN); }
  assert.ok(d >= 5 && d <= 11, "oraliq " + d);
  assert.deepEqual(srs.due(u, new Date(NOW.getTime() + KUN)), ["a1"]);
  assert.equal(srs.fresh(u).length, 17);
  assert.ok(srs.fresh(u).every(id => id[0] === "a"));
  assert.equal(srs.answer(u, "zz", 3), null);
  assert.equal(srs.answer(u, "a4", 9), null);
  assert.equal(Object.keys(srs.summary(u)).length, 3);
});

test("mini app API: audio va so'zlar faqat Telegram kaliti bilan", async () => {
  process.env.PORT = "8932";
  const TOKEN = "123:TEST", DB = {};
  const server = require("./webapp")({ TOKEN, DB, persist() {}, ...data, todayN: () => 3, todayIso: () => "2026-12-20", dayDate: () => new Date(), estimate: () => ({}),
    audioFor: async () => __filename, wordAudio: async () => __filename, GKEY: "", gemini: null, gradePrompt: null, TITLE: "t", START: [2026, 12, 18] });
  after(() => server.close());
  await new Promise(ok => server.once("listening", ok));
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 7 }) });
  const check = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + "=" + v).join("\n");
  p.set("hash", crypto.createHmac("sha256", crypto.createHmac("sha256", "WebAppData").update(TOKEN).digest()).update(check).digest("hex"));
  const get = (path, key = true, body) => fetch("http://localhost:8932" + path, { method: body ? "POST" : "GET", headers: { ...(key ? { "x-init-data": p.toString() } : {}), "content-type": "application/json", connection: "close" }, body: body && JSON.stringify(body) });
  assert.equal((await get("/api/audio/l1", false)).status, 401);
  assert.equal((await get("/api/audio/l1")).status, 200);
  assert.equal((await get("/api/say/a1")).status, 200);
  assert.equal((await get("/api/say/yoq")).status, 404);
  assert.equal((await (await get("/content.json", false)).json()).WS.length, 7);
  const s = await (await get("/api/word", true, { id: "a1", g: 3 })).json();
  assert.ok(s.words.a1 > Date.now());
  assert.equal((await get("/api/word", true, { id: "a1", g: 7 })).status, 400);
  assert.ok(DB["7"].words.a1.due);
});

test("bot: so'zlar mashqi — «bilmadim» oxirida qayta so'raladi, jadvalga birinchi javob yoziladi", async () => {
  process.env.BOT_TOKEN = "123:TEST"; process.env.DATA_DIR = require("fs").mkdtempSync(require("os").tmpdir() + "/ielts-");
  const bot = require("./bot"), calls = [];
  bot.botInfo = { id: 1, is_bot: true, first_name: "b", username: "b", can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false };
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, ...payload }); return { ok: true, result: { message_id: 5, date: 1, chat: { id: 9, type: "private" } } }; });
  const from = { id: 9, is_bot: false, first_name: "S" }, chat = { id: 9, type: "private", first_name: "S" };
  let n = 0;
  const cmd = text => bot.handleUpdate({ update_id: ++n, message: { message_id: n, date: 1, chat, from, text, entities: [{ type: "bot_command", offset: 0, length: text.length }] } });
  const tap = d => bot.handleUpdate({ update_id: ++n, callback_query: { id: String(n), from, chat_instance: "1", data: d, message: { message_id: 5, date: 1, chat, text: "x" } } });
  const last = () => calls.filter(c => c.text).pop().text;
  await cmd("/sozlar");
  assert.match(last(), /1 \/ 20[\s\S]*<b>vacancy<\/b>[\s\S]*<tg-spoiler>bo'sh ish o'rni/);
  await tap("v:1:a1");
  assert.match(last(), /2 \/ 20[\s\S]*<b>wage<\/b>/);
  await tap("v:1:a1"); // eski tugma ikki marta bosilsa — hozirgi so'z joyida qoladi
  assert.match(last(), /<b>wage<\/b>/);
  for (let i = 2; i <= 20; i++) await tap("v:3:a" + i);
  assert.match(last(), /yana bir bor[\s\S]*<b>vacancy<\/b>/);
  await tap("v:3:a1");
  assert.match(last(), /Bugungi 20 ta so'z tugadi/);
  await cmd("/start");
  assert.match(last(), /So'zlar: <b>20 \/ 140<\/b>/);
});
