// O'yin elementlari: XP, ketma-ket kunlar (streak), daraja, lug'at takrori (SRS), xatolar daftari.
// Bot va Mini App bir xil users.json bilan ishlaydi, shuning uchun hisob-kitob shu yerda bir marta yozilgan.
const TZ_OFFSET = 5; // Toshkent, UTC+5
const todayIso = () => new Date(Date.now() + TZ_OFFSET * 3600e3).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// Eski yozuvlarga yangi maydonlarni qo'shadi (eski ma'lumot o'chmaydi)
function ensure(u) {
  if (!u.xpd || typeof u.xpd !== "object") u.xpd = {};      // { "2026-12-21": 45 }
  if (!u.given || typeof u.given !== "object") u.given = {}; // bir martalik mukofotlar: { d3: 1, mock: ... }
  if (!u.vocab || typeof u.vocab !== "object") u.vocab = {}; // { so'z_id: [quti 0..5, keyingi takror sanasi] }
  if (!Array.isArray(u.errs)) u.errs = [];                    // xatolar daftari
  if (!u.set || typeof u.set !== "object") u.set = {};        // { goal: 50, exam: "2027-02-15" }
  if (typeof u.best !== "number") u.best = 0;
  return u;
}

// XP qo'shish. key berilsa, mukofot faqat bir marta beriladi (masalan, kun belgisi qayta bosilsa).
function award(u, xp, key) {
  ensure(u);
  if (key) { if (u.given[key]) return 0; u.given[key] = 1; }
  xp = Math.max(0, Math.round(xp));
  if (!xp) return 0;
  const d = todayIso();
  u.xpd[d] = (u.xpd[d] || 0) + xp;
  // 120 kundan eski kunlik yozuvlarni umumiy hisobga o'tkazamiz
  const keys = Object.keys(u.xpd).sort();
  if (keys.length > 120) for (const k of keys.slice(0, keys.length - 120)) { u.xpOld = (u.xpOld || 0) + u.xpd[k]; delete u.xpd[k]; }
  const s = streak(u); if (s.cur > u.best) u.best = s.cur;
  return xp;
}
const totalXp = u => (u.xpOld || 0) + Object.values(u.xpd || {}).reduce((a, b) => a + b, 0);

// Ketma-ket kunlar: bugun yoki kecha faol bo'lsa, zanjir uzilmagan
function streak(u) {
  const xpd = u.xpd || {}, t = todayIso();
  let d = xpd[t] ? t : addDays(t, -1), cur = 0;
  while (xpd[d]) { cur++; d = addDays(d, -1); }
  return { cur, today: !!xpd[t], best: Math.max(u.best || 0, cur) };
}

// Daraja: har keyingi darajaga biroz ko'proq XP kerak
const LEVELS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200, 11000];
const LNAME = ["Boshlovchi", "Izlanuvchi", "Harakatchan", "Qat'iyatli", "Tajribali", "Kuchli", "Ustoz shogirdi", "Ilg'or", "Mohir", "Usta", "Ekspert", "Chempion", "Afsona", "Afsona II", "Afsona III", "Kanada sari!"];
function level(xp) {
  let i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1]) i++;
  const from = LEVELS[i], to = LEVELS[i + 1] || from + 2000;
  return { n: i + 1, name: LNAME[i], from, to, pct: Math.min(1, (xp - from) / (to - from)) };
}

// Lug'at: Leitner qutilari. Qutiga qarab keyingi takror necha kundan keyin.
const GAP = [0, 1, 2, 4, 8, 16];
function vocabMark(u, id, ok) {
  ensure(u);
  const cur = u.vocab[id] || [0, todayIso()];
  const b = ok ? Math.min(5, cur[0] + 1) : Math.max(0, cur[0] - 2);
  u.vocab[id] = [b, addDays(todayIso(), ok ? GAP[b] : 0)];
  return u.vocab[id];
}

// Xatolar daftari
function addErr(u, e) {
  ensure(u);
  const key = (e.src || "") + "|" + (e.q || e.wrong || "");
  if (u.errs.some(x => x.key === key && !x.ok)) return;
  u.errs.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), key, sec: String(e.sec || "").slice(0, 12), src: String(e.src || "").slice(0, 80),
    q: String(e.q || "").slice(0, 300), wrong: String(e.wrong || "").slice(0, 300), right: String(e.right || "").slice(0, 300), why: String(e.why || "").slice(0, 400), d: todayIso() });
  u.errs = u.errs.slice(-200);
}

function gameState(u) {
  ensure(u);
  const xp = totalXp(u), t = todayIso(), days = [];
  for (let i = 59; i >= 0; i--) { const d = addDays(t, -i); days.push([d, u.xpd[d] || 0]); }
  return { xp, lvl: level(xp), streak: streak(u), todayXp: u.xpd[t] || 0, goal: u.set.goal || 50, exam: u.set.exam || "", remind: u.remind !== false, act: days, vocab: u.vocab, errs: u.errs.slice(-200) };
}

module.exports = { ensure, award, streak, totalXp, level, vocabMark, addErr, gameState, todayIso, addDays };
