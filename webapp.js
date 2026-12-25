// Telegram Mini App: veb-ilova va uning API'si (egasi 2026-12-20).
// Bot bilan bir jarayonda ishlaydi va bir xil users.json'dan foydalanadi: ilovada belgilangan kun botda ham ko'rinadi.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const srs = require("./srs");

module.exports = function startWebApp(o) {
  const { TOKEN, DB, persist, PLAN, LIS, RD, WR, SP, todayN, todayIso, dayDate, estimate, audioFor, wordAudio, GKEY, gemini, gradePrompt, TITLE, START } = o;
  const WEB = path.join(__dirname, "web");
  const secret = crypto.createHmac("sha256", "WebAppData").update(TOKEN).digest();
  const content = JSON.stringify({ PLAN, LIS, RD, WR, SP, WS: srs.SETS });

  function auth(req) {
    const raw = req.headers["x-init-data"];
    if (!raw) return null;
    const p = new URLSearchParams(String(raw));
    const hash = p.get("hash"); if (!hash) return null;
    p.delete("hash");
    const check = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + "=" + v).join("\n");
    const h = crypto.createHmac("sha256", secret).update(check).digest("hex");
    if (h.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(hash))) return null;
    if (Date.now() / 1000 - Number(p.get("auth_date") || 0) > 7 * 86400) return null;
    try { return JSON.parse(p.get("user")); } catch (e) { return null; }
  }
  function userOf(tu) {
    const id = String(tu.id);
    if (!DB[id]) DB[id] = { done: {}, results: [], mocks: [], remind: true, chat: tu.id, last: "" };
    return DB[id];
  }
  const send = (res, code, body, type = "application/json; charset=utf-8", extra = {}) => {
    res.writeHead(code, { "content-type": type, "cache-control": "no-store", ...extra });
    res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };
  const readBody = req => new Promise((ok, no) => {
    let b = ""; req.on("data", c => { b += c; if (b.length > 12e6) { no(new Error("big")); req.destroy(); } });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { no(e); } });
  });
  const state = u => ({
    title: TITLE, start: START, today: todayN(), days: PLAN.reduce((a, w) => a + w.days.length, 0),
    done: u.done, results: u.results.slice(-60), mocks: u.mocks.slice(-20), est: estimate(u), grade: !!GKEY, words: srs.summary(u)
  });
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png" };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://x");
      const p = url.pathname;
      if (p === "/health") return send(res, 200, { ok: true });
      if (p === "/content.json") return send(res, 200, content, "application/json; charset=utf-8", { "cache-control": "public, max-age=300" });
      if (p.startsWith("/api/")) {
        const tu = auth(req);
        if (!tu) return send(res, 401, { error: "Ilovani Telegram bot ichidan oching." });
        const u = userOf(tu);
        if (p === "/api/state" && req.method === "GET") return send(res, 200, state(u));
        if (p.startsWith("/api/audio/")) {
          const ex = LIS.find(x => x.id === p.slice(11));
          if (!ex) return send(res, 404, { error: "topilmadi" });
          const f = await audioFor(ex);
          return send(res, 200, fs.readFileSync(f), "audio/mpeg", { "cache-control": "private, max-age=86400" });
        }
        if (p.startsWith("/api/say/")) {
          const w = srs.BY.get(p.slice(9));
          if (!w) return send(res, 404, { error: "topilmadi" });
          return send(res, 200, fs.readFileSync(await wordAudio(w)), "audio/mpeg", { "cache-control": "private, max-age=604800" });
        }
        if (req.method !== "POST") return send(res, 405, { error: "method" });
        const b = await readBody(req);
        if (p === "/api/done") {
          const n = Number(b.n); if (!(n >= 1 && n <= 60)) return send(res, 400, { error: "n" });
          u.done["d" + n] = !u.done["d" + n]; persist(); return send(res, 200, state(u));
        }
        if (p === "/api/word") {
          if (!srs.answer(u, String(b.id), Number(b.g))) return send(res, 400, { error: "word" });
          persist(); return send(res, 200, state(u));
        }
        if (p === "/api/result") {
          const sec = ["Listening", "Reading"].includes(b.sec) ? b.sec : null;
          const s = Number(b.s), n = Number(b.n);
          if (!sec || !(n > 0 && n <= 60) || !(s >= 0 && s <= n)) return send(res, 400, { error: "result" });
          u.results.push({ id: String(b.id).slice(0, 12), sec, t: String(b.t).slice(0, 80), s, n, d: todayIso() });
          u.results = u.results.slice(-300); persist(); return send(res, 200, state(u));
        }
        if (p === "/api/mock") {
          const m = { d: todayIso() }; let any = false;
          for (const k of ["L", "R", "W", "S"]) { const v = Number(b[k]); if (v >= 1 && v <= 9 && v * 2 === Math.round(v * 2)) { m[k] = v; any = true; } }
          if (!any) return send(res, 400, { error: "mock" });
          u.mocks.push(m); persist(); return send(res, 200, state(u));
        }
        if (p === "/api/grade") {
          if (!GKEY) return send(res, 503, { error: "Baholash hali yoqilmagan: bot egasi Railway'da GEMINI_API_KEY qo'shishi kerak." });
          const kind = b.kind === "s" ? "s" : "w";
          const pr = (kind === "w" ? WR : SP).find(x => x.id === b.id);
          const text = String(b.text || "").slice(0, 12000);
          const audio = kind === "s" && typeof b.audio === "string" && b.audio.length > 1000 ? b.audio : null;
          const mime = /^audio\/(webm|ogg|mp4|mpeg|aac|wav)/.test(String(b.mime)) ? String(b.mime).split(";")[0] : "audio/webm";
          if (!pr) return send(res, 400, { error: "Topshiriq topilmadi." });
          if (!audio && text.trim().split(/\s+/).length < 20) return send(res, 400, { error: "Javob juda qisqa: kamida bir necha gap yozing." });
          const fb = await gemini(gradePrompt(kind, pr, text, !!audio), audio, mime);
          const ov = Number(fb.overall);
          if (isFinite(ov) && ov > 0) { u.results.push({ id: pr.id, sec: kind === "w" ? "Writing" : "Speaking", t: pr.lv, s: ov, n: 9, d: todayIso(), band: 1 }); persist(); }
          return send(res, 200, { fb, state: state(u) });
        }
        return send(res, 404, { error: "topilmadi" });
      }
      // Statik fayllar: / -> web/index.html
      let f = p === "/" || p === "/app" ? "index.html" : p.slice(1);
      if (f.includes("..")) return send(res, 400, "bad", "text/plain");
      const full = path.join(WEB, f);
      if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return send(res, 404, "topilmadi", "text/plain");
      return send(res, 200, fs.readFileSync(full), TYPES[path.extname(full)] || "application/octet-stream", { "cache-control": f === "index.html" ? "no-cache" : "public, max-age=3600" });
    } catch (e) {
      console.error("webapp:", e.message);
      if (!res.headersSent) send(res, 500, { error: String(e.message).includes("429") ? "Hozir juda ko'p so'rov. Bir ozdan keyin qayta urinib ko'ring." : "Xatolik yuz berdi." });
    }
  });
  const port = Number(process.env.PORT || 8080);
  server.listen(port, () => console.log("Mini App: port " + port));
  return server;
};
