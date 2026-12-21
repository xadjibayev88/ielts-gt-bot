// Telegram Mini App: veb-ilova va uning API'si (egasi 2026-12-20).
// Bot bilan bir jarayonda ishlaydi va bir xil users.json'dan foydalanadi: ilovada belgilangan kun botda ham ko'rinadi.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const G = require("./game");
const { VOC } = require("./vocab");

module.exports = function startWebApp(o) {
  const { TOKEN, DB, persist, PLAN, LIS, RD, WR, SP, todayN, todayIso, dayDate, estimate, audioFor, GKEY, gemini, gradePrompt, TITLE, START } = o;
  const WEB = path.join(__dirname, "web");
  const secret = crypto.createHmac("sha256", "WebAppData").update(TOKEN).digest();
  const content = JSON.stringify({ PLAN, LIS, RD, WR, SP, VOC });
  const VIDS = new Set(VOC.flatMap(t => t.w.map(w => w.id)));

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
    if (tu.first_name) DB[id].name = String(tu.first_name).slice(0, 40);
    return G.ensure(DB[id]);
  }
  const send = (res, code, body, type = "application/json; charset=utf-8", extra = {}) => {
    res.writeHead(code, { "content-type": type, "cache-control": "no-store", ...extra });
    res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };
  const readBody = req => new Promise((ok, no) => {
    let b = ""; req.on("data", c => { b += c; if (b.length > 12e6) { no(new Error("big")); req.destroy(); } });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { no(e); } });
  });
  const state = (u, gain) => ({
    title: TITLE, start: START, today: todayN(), days: PLAN.reduce((a, w) => a + w.days.length, 0),
    done: u.done, results: u.results.slice(-60), mocks: u.mocks.slice(-20), est: estimate(u), grade: !!GKEY,
    ...G.gameState(u), gain: gain || 0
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
        if (req.method !== "POST") return send(res, 405, { error: "method" });
        const b = await readBody(req);
        if (p === "/api/done") {
          const n = Number(b.n); if (!(n >= 1 && n <= 60)) return send(res, 400, { error: "n" });
          u.done["d" + n] = !u.done["d" + n];
          const gain = u.done["d" + n] ? G.award(u, 20, "d" + n) : 0;
          persist(); return send(res, 200, state(u, gain));
        }
        if (p === "/api/result") {
          const sec = ["Listening", "Reading"].includes(b.sec) ? b.sec : null;
          const s = Number(b.s), n = Number(b.n);
          if (!sec || !(n > 0 && n <= 60) || !(s >= 0 && s <= n)) return send(res, 400, { error: "result" });
          u.results.push({ id: String(b.id).slice(0, 12), sec, t: String(b.t).slice(0, 80), s, n, d: todayIso() });
          u.results = u.results.slice(-300);
          // Xato javoblar xatolar daftariga tushadi
          if (Array.isArray(b.errs)) for (const e of b.errs.slice(0, 40)) G.addErr(u, { sec, src: b.t, q: e.q, wrong: e.y || "(javob yo'q)", right: e.r });
          const gain = G.award(u, 10 + Math.round(s / n * 20));
          persist(); return send(res, 200, state(u, gain));
        }
        if (p === "/api/mock") {
          const m = { d: todayIso() }; let any = false;
          for (const k of ["L", "R", "W", "S"]) { const v = Number(b[k]); if (v >= 1 && v <= 9 && v * 2 === Math.round(v * 2)) { m[k] = v; any = true; } }
          if (!any) return send(res, 400, { error: "mock" });
          u.mocks.push(m); const gain = G.award(u, 50); persist(); return send(res, 200, state(u, gain));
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
          let gain = 0;
          if (isFinite(ov) && ov > 0) {
            u.results.push({ id: pr.id, sec: kind === "w" ? "Writing" : "Speaking", t: pr.lv, s: ov, n: 9, d: todayIso(), band: 1 });
            for (const m of (Array.isArray(fb.mistakes) ? fb.mistakes : []).slice(0, 8)) G.addErr(u, { sec: kind === "w" ? "Writing" : "Speaking", src: pr.lv, wrong: m.wrong, right: m.right, why: m.why });
            gain = G.award(u, 30); persist();
          }
          return send(res, 200, { fb, state: state(u, gain) });
        }
        if (p === "/api/vocab") {
          // { marks: [[so'z_id, true/false], ...] } — kartochka yoki test natijasi
          const marks = Array.isArray(b.marks) ? b.marks.slice(0, 60) : [];
          let ok = 0;
          for (const [id, r] of marks) if (VIDS.has(String(id))) { G.vocabMark(u, String(id), !!r); if (r) ok++; }
          // Lug'atdan kuniga ko'pi bilan 60 XP
          const k = "v" + todayIso(); u.given[k] = u.given[k] || 0;
          const can = Math.max(0, Math.min(ok * 2, 60 - u.given[k])); u.given[k] += can;
          const gain = G.award(u, can); persist(); return send(res, 200, state(u, gain));
        }
        if (p === "/api/err") {
          if (b.del) u.errs = u.errs.filter(x => x.id !== String(b.del));
          else if (b.add) { const a = b.add; if (!String(a.right || "").trim()) return send(res, 400, { error: "To'g'ri variantni yozing." }); G.addErr(u, { sec: "Eslatma", src: "O'zim qo'shdim", q: a.q, wrong: a.wrong, right: a.right, why: a.why }); }
          persist(); return send(res, 200, state(u));
        }
        if (p === "/api/settings") {
          if (b.goal != null) { const g = Number(b.goal); if ([20, 50, 100, 150].includes(g)) u.set.goal = g; }
          if (b.exam != null) { const e = String(b.exam); u.set.exam = /^\d{4}-\d{2}-\d{2}$/.test(e) ? e : ""; }
          if (b.remind != null) u.remind = !!b.remind;
          persist(); return send(res, 200, state(u));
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
