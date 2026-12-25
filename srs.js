// So'zlarni takrorlash jadvali: FSRS (ts-fsrs, MIT) — Anki ham ishlatadigan xotira modeli.
// Javob holati foydalanuvchining o'zida: u.words[id]; bot va mini app shu bitta moduldan foydalanadi.
const { fsrs, createEmptyCard } = require("ts-fsrs");
const SETS = require("./words");

// Imtihon yaqin: eng uzun oraliq ~10 kun — har so'z imtihongacha bir necha marta qaytadi.
// Bir mashq ichidagi qayta so'rashni ekranning o'zi qiladi, shuning uchun qisqa (daqiqalik) qadamlar o'chiq.
const F = fsrs({ request_retention: 0.9, maximum_interval: 10, enable_fuzz: false, enable_short_term: false });
const WORDS = SETS.flatMap(s => s.w.map((x, i) => ({ id: s.id + (i + 1), set: s.id, en: x[0], pos: x[1], uz: x[2], ex: x[3] })));
const BY = new Map(WORDS.map(w => [w.id, w]));
const YANGI = 20; // bir kunda ko'pi bilan shuncha yangi so'z

/** Javob: g = 1 (bilmadim), 2 (qiyin), 3 (bildim). Noto'g'ri id yoki baho — null. */
function answer(u, id, g, now = new Date()) {
  if (!BY.has(id) || ![1, 2, 3].includes(g)) return null;
  const old = (u.words || {})[id];
  const card = old ? { ...old, due: new Date(old.due), last_review: old.last_review ? new Date(old.last_review) : undefined } : createEmptyCard(now);
  const next = F.next(card, now, g).card;
  u.words = { ...(u.words || {}), [id]: JSON.parse(JSON.stringify(next)) };
  return next;
}

const due = (u, now = new Date()) => WORDS.filter(w => (u.words || {})[w.id] && new Date(u.words[w.id].due) <= now)
  .sort((a, b) => new Date(u.words[a.id].due) - new Date(u.words[b.id].due)).map(w => w.id);

/** Yangi so'zlar: tanlangan to'plamdan, tanlanmasa — birinchi tugallanmagan to'plamdan. */
function fresh(u, set) {
  const yangi = WORDS.filter(w => !(u.words || {})[w.id]);
  const s = set || (yangi[0] && yangi[0].set);
  return yangi.filter(w => w.set === s).slice(0, YANGI).map(w => w.id);
}

/** Ilovaga yuboriladigan qisqa holat: har o'rganilgan so'zning keyingi vaqti (ms). */
const summary = u => Object.fromEntries(Object.entries(u.words || {}).filter(([id]) => BY.has(id)).map(([id, c]) => [id, new Date(c.due).getTime()]));

module.exports = { SETS, WORDS, BY, YANGI, answer, due, fresh, summary };
