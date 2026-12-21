// IELTS 30 kunlik reja — Telegram Mini App (egasi 2026-12-20, v5: 2026-12-21)
// Sahifalar: Bosh · Reja · Mashq · Lug'at · Natija, shuningdek Profil va Xatolar daftari.
(() => {
  const tg = window.Telegram && window.Telegram.WebApp;
  const initData = tg && tg.initData || "";
  const forced = new URLSearchParams(location.search).get("theme");
  document.documentElement.dataset.scheme = forced || (tg && tg.colorScheme === "light" ? "light" : "dark");
  if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor(document.documentElement.dataset.scheme === "light" ? "#F3F5FC" : "#0B1020"); tg.setBackgroundColor(getComputedStyle(document.body).backgroundColor); } catch (e) {} }
  const TU = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || null;
  const $ = s => document.querySelector(s);
  const view = $("#view");
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const words = s => (String(s).trim().match(/[A-Za-z0-9'\u2019-]+/g) || []).length;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const OY = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"];
  const HK = ["yakshanba","dushanba","seshanba","chorshanba","payshanba","juma","shanba"];
  const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];
  const NM = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" };
  const T5 = { L: 5, R: 4, W: 5, S: 5 }, T6 = { L: 5.5, R: 5, W: 5.5, S: 5.5 };
  const haptic = t => { try { tg && tg.HapticFeedback && (t === "ok" || t === "err" ? tg.HapticFeedback.notificationOccurred(t === "ok" ? "success" : "error") : tg.HapticFeedback.impactOccurred("light")); } catch (e) {} };
  const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2600); };
  const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

  let C = null, S = null, tab = "home", sub = null, sec = "L", pick = 0;
  let vTopic = null, vs = null, errF = "all", exT0 = 0;
  const local = !initData; // brauzerda ochilsa — ma'lumot shu qurilmada saqlanadi

  /* ---------- API ---------- */
  async function api(path, body) {
    if (local) return localApi(path, body);
    const r = await fetch(path, { method: body ? "POST" : "GET", headers: { "x-init-data": initData, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Xatolik");
    return j;
  }

  /* Brauzer rejimi: server o'rniga localStorage (game.js mantig'ining qisqa nusxasi) */
  const LKEY = "ielts.local.v1";
  function lget() { let u; try { u = JSON.parse(localStorage.getItem(LKEY)); } catch (e) {} u = u || {}; return Object.assign({ done: {}, results: [], mocks: [], xpd: {}, given: {}, vocab: {}, errs: [], set: {}, best: 0, remind: true }, u); }
  function lset(v) { try { localStorage.setItem(LKEY, JSON.stringify(v)); } catch (e) {} }
  const LV = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200, 11000];
  const LN = ["Boshlovchi", "Izlanuvchi", "Harakatchan", "Qat'iyatli", "Tajribali", "Kuchli", "Ustoz shogirdi", "Ilg'or", "Mohir", "Usta", "Ekspert", "Chempion", "Afsona", "Afsona II", "Afsona III", "Kanada sari!"];
  function lStreak(u) { const t = today(); let d = u.xpd[t] ? t : addDays(t, -1), c = 0; while (u.xpd[d]) { c++; d = addDays(d, -1); } return { cur: c, today: !!u.xpd[t], best: Math.max(u.best, c) }; }
  function lAward(u, xp, key) { if (key) { if (u.given[key]) return 0; u.given[key] = 1; } if (!xp) return 0; const d = today(); u.xpd[d] = (u.xpd[d] || 0) + xp; u.best = Math.max(u.best, lStreak(u).cur); return xp; }
  function lErr(u, e) { const key = (e.src || "") + "|" + (e.q || e.wrong || ""); if (u.errs.some(x => x.key === key)) return; u.errs.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), key, ...e, d: today() }); u.errs = u.errs.slice(-200); }
  function localState(u, gain) {
    const st = [2026, 12, 18], t0 = Date.UTC(st[0], st[1] - 1, st[2]);
    const n = Math.floor((new Date(today() + "T00:00:00Z") - t0) / 864e5) + 1;
    const xp = Object.values(u.xpd).reduce((a, b) => a + b, 0); let i = 0; while (i + 1 < LV.length && xp >= LV[i + 1]) i++;
    const from = LV[i], to = LV[i + 1] || from + 2000, days = [];
    for (let k = 59; k >= 0; k--) { const d = addDays(today(), -k); days.push([d, u.xpd[d] || 0]); }
    return { title: "IELTS uchun tayyorgarlik", start: st, today: n, days: C.PLAN.reduce((a, w) => a + w.days.length, 0), done: u.done, results: u.results.slice(-60), mocks: u.mocks.slice(-20), est: null, grade: false,
      xp, lvl: { n: i + 1, name: LN[i], from, to, pct: Math.min(1, (xp - from) / (to - from)) }, streak: lStreak(u), todayXp: u.xpd[today()] || 0, goal: u.set.goal || 50, exam: u.set.exam || "", remind: u.remind, act: days, vocab: u.vocab, errs: u.errs, gain: gain || 0 };
  }
  async function localApi(path, b) {
    const u = lget(); let gain = 0;
    if (path === "/api/done") { u.done["d" + b.n] = !u.done["d" + b.n]; if (u.done["d" + b.n]) gain = lAward(u, 20, "d" + b.n); }
    if (path === "/api/result") { u.results.push({ id: b.id, sec: b.sec, t: b.t, s: b.s, n: b.n, d: today() }); (b.errs || []).forEach(e => lErr(u, { sec: b.sec, src: b.t, q: e.q, wrong: e.y || "(javob yo'q)", right: e.r })); gain = lAward(u, 10 + Math.round(b.s / b.n * 20)); }
    if (path === "/api/mock") { u.mocks.push({ ...b, d: today() }); gain = lAward(u, 50); }
    if (path === "/api/grade") throw new Error("Baholash faqat Telegram bot ichida ishlaydi.");
    if (path === "/api/vocab") {
      const GAP = [0, 1, 2, 4, 8, 16]; let ok = 0;
      for (const [id, r] of b.marks) { const c = u.vocab[id] || [0, today()]; const bx = r ? Math.min(5, c[0] + 1) : Math.max(0, c[0] - 2); u.vocab[id] = [bx, addDays(today(), r ? GAP[bx] : 0)]; if (r) ok++; }
      const k = "v" + today(); u.given[k] = u.given[k] || 0; const can = Math.max(0, Math.min(ok * 2, 60 - u.given[k])); u.given[k] += can; gain = lAward(u, can);
    }
    if (path === "/api/err") { if (b.del) u.errs = u.errs.filter(x => x.id !== b.del); else if (b.add) lErr(u, { sec: "Eslatma", src: "O'zim qo'shdim", ...b.add }); }
    if (path === "/api/settings") { if (b.goal != null) u.set.goal = +b.goal; if (b.exam != null) u.set.exam = b.exam; if (b.remind != null) u.remind = !!b.remind; }
    lset(u); return localState(u, gain);
  }

  /* ---------- Umumiy ---------- */
  const dayDate = n => new Date(Date.UTC(S.start[0], S.start[1] - 1, S.start[2] + n - 1));
  const DAYS = () => C.PLAN.flatMap(w => w.days.map(d => ({ w: w.w, d })));
  const doneCount = () => Object.values(S.done).filter(Boolean).length;
  // Joriy kun — taqvim emas, birinchi bajarilmagan kun (egasi 2026-12-20)
  const curDay = () => { for (let k = 1; k <= S.days; k++) if (!S.done["d" + k]) return k; return S.days; };
  const SECGO = { listening: "L", reading: "R", writing: "W", speaking: "S" };
  const LISTS = () => ({ L: C.LIS, R: C.RD, W: C.WR, S: C.SP });
  const name = () => (TU && TU.first_name) || "do'stim";
  const ALLW = () => C.VOC.flatMap(t => t.w.map(w => ({ ...w, tp: t.id })));
  const learnedN = () => Object.values(S.vocab).filter(v => v[0] >= 3).length;
  const dueList = tp => ALLW().filter(w => (!tp || w.tp === tp) && S.vocab[w.id] && S.vocab[w.id][1] <= today() && S.vocab[w.id][0] < 5);
  const greet = () => { const h = new Date(Date.now() + 5 * 3600e3).getUTCHours(); return h < 5 ? "Xayrli tun" : h < 11 ? "Xayrli tong" : h < 17 ? "Xayrli kun" : "Xayrli kech"; };

  // Mapi — ilovaning chinor bargi qahramoni (o'zimizniki)
  const mascot = (cls = "mascot", mood = "") => `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="mg${mood}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6B5A"/><stop offset="1" stop-color="#E0263C"/></linearGradient></defs>
    <rect x="57" y="86" width="6" height="26" rx="3" fill="#B71C2C"/>
    <polygon fill="url(#mg${mood})" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linejoin="round" points="60,6 68,26 80,20 76,44 95,32 91,46 110,48 95,62 101,67 76,74 78,88 61,80 59,80 42,88 44,74 19,67 25,62 10,48 29,46 25,32 44,44 40,20 52,26"/>
    <ellipse cx="49" cy="52" rx="8" ry="9" fill="#fff"/><ellipse cx="71" cy="52" rx="8" ry="9" fill="#fff"/>
    <circle cx="${mood ? 50 : 51}" cy="${mood ? 51 : 54}" r="4.5" fill="#1B1240"/><circle cx="${mood ? 72 : 73}" cy="${mood ? 51 : 54}" r="4.5" fill="#1B1240"/><circle cx="52.5" cy="52" r="1.5" fill="#fff"/><circle cx="74.5" cy="52" r="1.5" fill="#fff"/>
    <ellipse cx="40" cy="63" rx="5" ry="3" fill="#FFB3B3" opacity=".7"/><ellipse cx="80" cy="63" rx="5" ry="3" fill="#FFB3B3" opacity=".7"/>
    ${mood ? '<path d="M50 64 Q60 76 70 64 Z" fill="#7A0F1E"/>' : '<path d="M52 65 Q60 71 68 65" stroke="#7A0F1E" stroke-width="3" fill="none" stroke-linecap="round"/>'}
    <g transform="translate(38 0) rotate(-12)"><path d="M10 14 32 8 54 14 32 21Z" fill="#1B1240"/><path d="M20 17v7c6 4 18 4 24 0v-7" fill="#2A1F5C"/><path d="M50 14v10" stroke="#FFD54A" stroke-width="2"/><circle cx="50" cy="25" r="2.5" fill="#FFD54A"/></g></svg>`;

  const TIPS = [
    ["🎧", "Listening", "Savollarni audio boshlanishidan oldin o'qing va kalit so'zlarni belgilang."],
    ["✍️", "Writing Task 1", "Xatda uchala punktga ham alohida band ajrating — bittasini tashlab ketish ballni tushiradi."],
    ["📖", "Reading", "NOT GIVEN — matnda bu haqda umuman ma'lumot yo'q degani. O'zingiz bilganingizni qo'shmang."],
    ["🗣", "Speaking", "Javob + sabab + misol: har savolga 2–3 gap bilan javob bering."],
    ["🔤", "Imlo", "Listening'da imlo xatosi javobni noto'g'ri qiladi. Lug'atdagi «Imlo» mashqini qiling."],
    ["⏱", "Vaqt", "Reading'da bitta savolga 1,5 daqiqadan ortiq vaqt sarflamang — keyinroq qayting."],
    ["🧩", "Writing Task 2", "Har bandda bitta asosiy fikr bo'lsin: fikr → izoh → misol."],
    ["📝", "Xatolar daftari", "Har bir xatoni sababi bilan yozing — 3 kundan keyin qayta ko'rib chiqing."],
    ["🔁", "Takror", "So'zlarni bir kunda ko'p emas, har kuni oz-ozdan takrorlash yaxshiroq eslab qoladi."],
    ["🍁", "CLB 5", "Kanada uchun eng past bo'lim hisobga olinadi — zaif bo'limingizni kuchaytiring."]
  ];

  /* ---------- Yuqori panel ---------- */
  function topbar() {
    const a = $("#ava");
    if (TU && TU.photo_url) a.innerHTML = `<img src="${esc(TU.photo_url)}" alt="">`; else a.textContent = name()[0].toUpperCase();
    const st = $("#pStreak"); st.querySelector("b").textContent = S.streak.cur; st.classList.toggle("off", !S.streak.today);
    $("#pXp b").textContent = S.xp;
    const T = { home: [greet() + ", " + name(), "IELTS General · Kanada sari"], plan: ["30 kunlik reja", doneCount() + " / " + S.days + " kun bajarildi"], practice: ["Mashqlar", "Imtihon sharoitida, vaqt bilan"],
      vocab: ["Lug'at", learnedN() + " ta so'z o'rganildi"], results: ["Natijalar", "Taxminiy IELTS / CLB"], profile: ["Profil", S.lvl.n + "-daraja · " + S.lvl.name], errs: ["Xatolar daftari", S.errs.length + " ta yozuv"] }[tab];
    $("#topTitle").textContent = T[0]; $("#topSub").textContent = T[1];
  }

  /* ---------- Bosh sahifa ---------- */
  function renderHome() {
    const D = DAYS(), cur = curDay(), x = D[cur - 1], dn = doneCount(), all = dn >= S.days;
    const gp = Math.min(1, S.todayXp / S.goal);
    let h = `<section class="hh fade">${mascot()}<h1>${esc(greet())}, ${esc(name())}!</h1><p>${S.streak.today ? "Bugungi qadam qo'yildi. Zo'r!" : S.streak.cur ? S.streak.cur + " kunlik zanjirni bugun ham davom ettiring." : "Bugun birinchi qadamni qo'ying."}</p>
      <div class="glass">${all ? `<b>Reja tugadi — tabriklaymiz! 🎉</b><p class="extra">Endi sinov testlari bilan shaklni saqlang.</p>` : `<div class="row" style="margin:0;justify-content:space-between"><span class="chip">Bugungi vazifa · ${cur}-kun</span>${x.d[3] ? '<span class="chip mock">Sinov testi</span>' : ""}</div>
        <p class="task">${esc(x.d[0])}</p><p class="extra">Qo'shimcha: ${esc(x.d[1])}</p>
        <div class="acts">${SECGO[x.d[2]] ? `<button class="btn pri" data-go="${SECGO[x.d[2]]}">▶ Boshlash</button>` : `<button class="btn pri" data-tab="results">Ballni yozish</button>`}<button class="btn" data-toggle="${cur}">✓ Bajarildi</button></div>`}</div></section>`;
    h += `<div class="stats"><button class="stat" data-tab="profile"><span class="ic">🔥</span><b>${S.streak.cur}</b><small>kun ketma-ket</small></button>
      <button class="stat" data-tab="profile"><span class="ic">⚡</span><b>${S.todayXp}<span class="mut" style="font-size:13px">/${S.goal}</span></b><small>bugungi XP</small><div class="bar${gp >= 1 ? " full" : ""}"><i style="width:${gp * 100}%"></i></div></button>
      <button class="stat" data-tab="profile"><span class="ic">🏆</span><b>${S.lvl.n}</b><small>${esc(S.lvl.name)}</small></button></div>`;
    // Hafta
    const t = today(), wd = (new Date(t + "T00:00:00Z").getUTCDay() + 6) % 7, act = new Set(S.act.filter(d => d[1] > 0).map(d => d[0]));
    h += `<section class="card"><div class="row" style="margin:0;justify-content:space-between"><h2 style="margin:0">Shu hafta</h2><span class="mut">Eng uzun: ${S.streak.best} kun</span></div><div class="wk">` +
      ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((l, i) => { const d = addDays(t, i - wd); return `<span class="${act.has(d) ? "on" : ""} ${d === t ? "now" : ""}"><i>${act.has(d) ? "🔥" : d > t ? "" : "·"}</i>${l}</span>`; }).join("") + `</div></section>`;
    // Tezkor boshlash
    const due = dueList().length, errs = S.errs.length;
    h += `<div class="sec-h"><h2>Tezkor mashq</h2><button data-t="practice">Hammasi ›</button></div><div class="qs-grid">` +
      [["L", "🎧", "Listening", C.LIS.length + " ta audio", "rgba(51,140,237,.18)"], ["R", "📖", "Reading", C.RD.length + " ta matn", "rgba(0,168,136,.18)"], ["W", "✍️", "Writing", "Xat va insho", "rgba(231,102,36,.18)"], ["S", "🎤", "Speaking", "Ovoz bilan", "rgba(210,142,5,.2)"]]
        .map(q => `<button class="qtile" data-go="${q[0]}"><span class="qi" style="background:${q[4]}">${q[1]}</span><b>${q[2]}</b><small>${q[3]}</small></button>`).join("") +
      `<button class="qtile" data-t="vocab">${due ? `<span class="cnt">${due}</span>` : ""}<span class="qi" style="background:rgba(139,92,246,.2)">🃏</span><b>Lug'at</b><small>${due ? due + " ta so'z takrorga" : learnedN() + " / " + ALLW().length + " so'z"}</small></button>
      <button class="qtile" data-tab="errs">${errs ? `<span class="cnt">${errs}</span>` : ""}<span class="qi" style="background:rgba(255,107,122,.18)">📒</span><b>Xatolar daftari</b><small>${errs ? errs + " ta yozuv" : "Hozircha bo'sh"}</small></button></div>`;
    // Imtihon sanasi
    if (S.exam) {
      const left = Math.round((Date.parse(S.exam) - Date.parse(t)) / 864e5);
      h += `<section class="card count"><span class="big">${left >= 0 ? left : 0}</span><div><b>${left > 0 ? "kun imtihongacha" : left === 0 ? "Imtihon bugun — omad! 🍀" : "Imtihon o'tdi"}</b><div class="mut">${esc(S.exam)} · reja: ${dn}/${S.days} kun</div></div></section>`;
    } else h += `<button class="card count" data-tab="profile" style="width:100%;text-align:left"><span style="font-size:30px">📅</span><div><b>Imtihon sanasini belgilang</b><div class="mut">Necha kun qolganini shu yerda ko'rasiz</div></div></button>`;
    // Maqsad CLB 5
    h += `<button class="card" data-t="results" style="width:100%;text-align:left"><div class="row" style="margin:0;justify-content:space-between"><h2 style="margin:0">Maqsad: CLB 5</h2><span class="mut">Natija ›</span></div><div class="mini4">` +
      ["L", "R", "W", "S"].map(k => { const e = S.est && S.est[k]; return `<div class="${e ? (e.b >= T5[k] ? "ok" : "no") : ""}"><small>${NM[k]}</small><b>${e ? e.b.toFixed(1) : "—"}</b></div>`; }).join("") + `</div></button>`;
    const tip = TIPS[Math.floor(Date.parse(t) / 864e5) % TIPS.length];
    h += `<div class="promo"><span class="pi">${tip[0]}</span><div><b>Kun maslahati · ${esc(tip[1])}</b><p>${esc(tip[2])}</p></div></div>`;
    view.innerHTML = h;
  }

  /* ---------- Reja ---------- */
  function renderPlan() {
    const D = DAYS(), cur = curDay(), n = pick || cur, x = D[n - 1], isDone = !!S.done["d" + n], total = S.days, dn = doneCount();
    const tag = n === cur && !isDone ? " · navbatdagi" : isDone ? " · bajarilgan" : "";
    let h = `<header class="hero in fade"><div class="hero-bg" aria-hidden="true"></div>
      <div class="brand"><img src="logo.svg" alt="" width="48" height="48"><div><p class="eyebrow">IELTS General Training · 30 kunlik dastur</p><h1>IELTS uchun tayyorgarlik</h1></div></div>
      <p class="lede">Har kuni bitta qadam: Listening, Reading, Writing va Speaking — imtihon sharoitida, vaqt bilan.</p>
      <div class="hero-row"><div class="ring"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="rt"/><circle cx="22" cy="22" r="19" class="rf" style="stroke-dashoffset:${119.4 * (1 - dn / total)}"/></svg><b>${dn}/${total}</b></div>
      <div><div class="hero-k">Navbatdagi kun</div><div class="hero-v">${dn >= total ? "Reja tugadi — tabriklaymiz!" : cur + "-kun · " + total + " kundan"}</div><div class="hero-s">Maqsad: har bo'limda kamida 5.0 ball</div></div></div></header>`;
    h += `<section class="card today fade"><div class="row" style="margin:0;justify-content:space-between"><span class="chip">${n}-kun${tag}</span>${x.d[3] ? '<span class="chip mock">Sinov testi kuni</span>' : ""}</div>
      <p class="mut" style="margin:8px 0 0;font-size:12px">${esc(dlabel(dayDate(n)))}</p>
      <p class="task">${esc(x.d[0])}</p><p class="extra">Qo'shimcha: ${esc(x.d[1])}</p>
      <div class="acts">${SECGO[x.d[2]] ? `<button class="btn" data-go="${SECGO[x.d[2]]}">Mashqqa o'tish</button>` : `<button class="btn" data-tab="results">Ballni yozish</button>`}<button class="btn ${isDone ? "ok" : "pri"}" data-toggle="${n}">${isDone ? "✓ Bajarildi" : "Bajarildi · +20 XP"}</button></div>
      ${pick && pick !== cur ? `<button class="linkbtn" data-pick="0">← Navbatdagi kunga (${cur}-kun) qaytish</button>` : ""}</section>`;
    let k = 0;
    for (const w of C.PLAN) {
      const k0 = k, wd = w.days.filter((_, i) => S.done["d" + (k0 + i + 1)]).length;
      h += `<div class="wkh"><div class="week">${esc(w.w)}</div><small>${wd}/${w.days.length}</small></div><div class="wbar"><i style="width:${wd / w.days.length * 100}%"></i></div>`;
      for (const d of w.days) {
        k++;
        const cls = (S.done["d" + k] ? " done" : "") + (k === cur ? " now" : "") + (k === n ? " sel" : "");
        h += `<button class="day${cls}" data-pick="${k}"><span class="n">${S.done["d" + k] ? "✓" : k}</span><span class="t">${esc(d[0])}${d[3] ? "<small>To'liq sinov testi</small>" : ""}</span></button>`;
      }
    }
    view.innerHTML = h;
  }
  const dlabel = d => d.getUTCDate() + "-" + OY[d.getUTCMonth()] + ", " + HK[d.getUTCDay()];

  /* ---------- Mashq ---------- */
  function bestOf(id) { const r = S.results.filter(x => x.id === id); if (!r.length) return ""; const b = r[r.length - 1]; return b.band ? "≈ " + b.s : b.s + "/" + b.n; }
  function renderPractice() {
    if (sub) return renderEx();
    let h = `<div class="seg">${["L", "R", "W", "S"].map(k => `<button data-sec="${k}" class="${sec === k ? "on" : ""}">${NM[k]}</button>`).join("")}</div>`;
    const info = { L: "4 qism · 40 savol · 30 daqiqa. Audio bir marta eshittiriladi.", R: "3 bo'lim · 40 savol · 60 daqiqa. Kundalik va ish matnlari.", W: "Task 1 — xat (150+ so'z, 20 daq) · Task 2 — insho (250+ so'z, 40 daq).", S: "3 qism · 11–14 daqiqa. Ovozingiz talaffuz bilan baholanadi." }[sec];
    h += `<div class="promo" style="padding:12px"><span class="pi" style="font-size:24px">${{ L: "🎧", R: "📖", W: "✍️", S: "🎤" }[sec]}</span><div><b>Imtihonda: ${NM[sec]}</b><p>${info}</p></div></div>`;
    const list = LISTS()[sec];
    h += list.map(e => `<button class="card item fade" data-ex="${e.id}"><span><b>${esc(e.t || e.lv)}</b><span class="mut">${esc(e.d || (e.k ? (sec === "W" ? "Task " + e.k + " · " + e.m + " daqiqa · kamida " + e.min + " so'z" : "Speaking " + e.k + "-qism") : ""))}</span></span><span class="badge">${esc(bestOf(e.id))}</span></button>`).join("");
    view.innerHTML = h;
  }
  /* Vaqt hisoblagich: imtihondagidek. Writing'da yozish boshlanganda, Reading'da «Boshlash» bosilganda yoqiladi. */
  let clock = null;
  const fmt = sec => (sec < 0 ? "-" : "") + Math.floor(Math.abs(sec) / 60) + ":" + String(Math.abs(sec) % 60).padStart(2, "0");
  function stopClock() { if (clock) clearInterval(clock.iv); clock = null; }
  function startClock(min, label) {
    stopClock();
    const el = $("#timer"); if (!el) return;
    const t0 = Date.now(), total = min * 60;
    clock = { t0, total };
    const tick = () => {
      const box = $("#timer"); if (!box) return stopClock();
      const left = total - Math.floor((Date.now() - t0) / 1000);
      box.querySelector("b").textContent = left >= 0 ? fmt(left) : "+" + fmt(-left);
      box.querySelector(".mut").textContent = left >= 0 ? label : "Vaqt tugadi — imtihonda varaq olib qo'yiladi";
      box.classList.toggle("warn", left < 120 && left >= 0); box.classList.toggle("over", left < 0);
      if (left === 0) haptic("err");
    };
    tick(); clock.iv = setInterval(tick, 1000);
  }
  const draftKey = id => "ielts.draft." + id;
  const getDraft = id => { try { return localStorage.getItem(draftKey(id)) || ""; } catch (e) { return ""; } };
  const setDraft = (id, v) => { try { v ? localStorage.setItem(draftKey(id), v) : localStorage.removeItem(draftKey(id)); } catch (e) {} };

  function renderEx() {
    stopClock(); stopRec();
    const e = LISTS()[sec].find(x => x.id === sub);
    let h = `<button class="back" data-back="1">← Ro'yxatga qaytish</button>`;
    if (sec === "L") {
      h += `<section class="card fade"><h2>${esc(e.t)}</h2><p class="mut">${esc(e.d)}</p>
        <div class="tip">Imtihondagidek: audioni <b>faqat bir marta</b> tinglang. Avval savollarni o'qib chiqing, keyin ijroni boshlang va tinglash davomida javob yozing.</div>
        <audio controls preload="none" src="${local ? "" : "/api/audio/" + e.id}" id="aud"></audio>${local ? '<p class="mut">Audio faqat Telegram ichida ishlaydi.</p>' : ""}
        <p class="mut" id="plays"></p></section>`;
      h += qsBlock(e) + `<section class="card"><details><summary class="mut">Tekshirgandan keyin: audio matni</summary><p class="text">${esc(e.lines.map(l => l[1]).join("\n\n"))}</p></details></section>`;
    } else if (sec === "R") {
      h += `<div class="timer" id="timer"><div><b>${e.m}:00</b><div class="mut">Tavsiya etilgan vaqt</div></div><button class="btn pri" id="rStart">Boshlash</button></div>
        <section class="card fade"><h2>${esc(e.t)}</h2><p class="mut">${esc(e.d)}</p><p class="text">${esc(e.text)}</p></section>` + qsBlock(e);
    } else if (sec === "W") {
      const dr = getDraft(e.id);
      h += `<div class="timer" id="timer"><div><b>${e.m}:00</b><div class="mut">Yozishni boshlang — vaqt shunda yoqiladi</div></div><span class="chip">Task ${e.k}</span></div>
        <section class="card fade"><h2>${esc(e.lv)}</h2><p class="mut">${e.m} daqiqa · kamida ${e.min} so'z</p><p class="text">${esc(e.p)}</p></section>
        <section class="card"><textarea id="ans" placeholder="Javobingizni ingliz tilida yozing...">${esc(dr)}</textarea>
        <div class="meta"><span id="wc">0 so'z</span><span>kamida ${e.min}</span></div><div class="bar" id="wbar"><i></i></div>
        <div class="tip">${e.k === 1 ? "Xat: salomlashish → maqsad → 3 ta band (har bir punktga bittadan) → yakun. Rasmiy xatda qisqartma (I'm, can't) ishlatmang." : "Insho: kirish (fikringiz) → 2 ta asosiy band (sabab + misol) → xulosa. Har bandda bitta asosiy fikr."} Qoralama shu qurilmada o'zi saqlanadi.</div>
        <button class="btn pri wide" id="grade" style="margin-top:12px">${S.grade ? "Imtihonchidek baholash · +30 XP" : "So'zlarni sanash"}</button><div id="res"></div></section>`;
    } else {
      const two = e.k === 2;
      h += `<section class="card fade"><h2>${esc(e.lv)}</h2><p class="text">${esc(e.p)}</p>
        <p class="mut">${two ? "1 daqiqa tayyorlaning (qisqa reja yozing), so'ng 1–2 daqiqa to'xtamasdan gapiring." : "Har savolga 2–3 gap bilan javob bering: javob + sabab + misol."}</p></section>
        ${two ? `<div class="timer" id="timer"><div><b>1:00</b><div class="mut">Tayyorlanish vaqti</div></div><button class="btn" id="prep">Tayyorlanish</button></div>` : ""}
        <section class="card"><h3>Ovoz bilan javob bering</h3><p class="mut">Talaffuz ham baholanadi — xuddi imtihondagidek.</p>
        <div class="rec"><button class="recbtn" id="rec" aria-label="Yozib olish"><svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12z"/></svg></button>
        <div><b id="recT">0:00</b><div class="mut" id="recS">Bosing va gapiring</div></div></div>
        <audio id="recA" controls style="display:none"></audio>
        <button class="btn pri wide" id="gradeA" style="margin-top:12px;display:none">Ovozimni baholash · +30 XP</button>
        <details style="margin-top:12px"><summary class="mut">Yoki javobni yozib baholatish</summary><textarea id="ans" placeholder="Javobingizni yozing..." style="min-height:140px;margin-top:8px"></textarea><div class="meta"><span id="wc">0 so'z</span><span></span></div>
        <button class="btn wide" id="grade" style="margin-top:8px">Yozma javobni baholash</button></details><div id="res"></div></section>`;
    }
    view.innerHTML = h;
    window.scrollTo(0, 0);
    exT0 = Date.now();
    const ans = $("#ans");
    const upd = () => {
      if (!ans) return; const n = words(ans.value); $("#wc").textContent = n + " so'z";
      const bar = $("#wbar"); if (bar) { bar.querySelector("i").style.width = Math.min(100, n / e.min * 100) + "%"; bar.classList.toggle("full", n >= e.min); }
    };
    if (ans) {
      upd();
      ans.addEventListener("input", () => {
        upd();
        if (sec === "W") { setDraft(e.id, ans.value); if (!clock && ans.value.trim()) startClock(e.m, "Qolgan vaqt"); }
      });
    }
    const aud = $("#aud");
    if (aud) { let plays = 0; aud.addEventListener("play", () => { plays++; $("#plays").textContent = plays > 1 ? "Diqqat: imtihonda audio faqat bir marta eshittiriladi." : ""; }); }
  }
  function qsBlock(e) {
    return `<section class="card" id="qs">` + e.qs.map((q, i) => {
      const opts = q.o || (e.tfng ? TFNG : null);
      return `<div class="q" data-i="${i}"><p>${i + 1}. ${esc(q.q)}</p>` + (opts ? `<div class="opts">${opts.map((o, j) => `<button class="opt" data-q="${i}" data-o="${j}">${q.o ? "ABC"[j] + ") " : ""}${esc(o)}</button>`).join("")}</div>` : `<input data-qi="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Javob">`) + `</div>`;
    }).join("") + `<button class="btn pri wide" id="check" style="margin-top:12px">Tekshirish</button><div id="res"></div></section>`;
  }

  /* Speaking: ovoz yozish */
  let rec = null, recBlob = null;
  function stopRec() { if (rec && rec.mr && rec.mr.state !== "inactive") rec.mr.stop(); if (rec) { clearInterval(rec.iv); rec.stream && rec.stream.getTracks().forEach(t => t.stop()); } rec = null; }
  async function toggleRec() {
    if (rec) { stopRec(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast("Bu qurilmada ovoz yozib bo'lmaydi. Javobni yozib yuboring."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
      const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined); const chunks = [];
      mr.ondataavailable = ev => ev.data.size && chunks.push(ev.data);
      mr.onstop = () => {
        recBlob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        const a = $("#recA"); if (a) { a.src = URL.createObjectURL(recBlob); a.style.display = "block"; }
        const g = $("#gradeA"); if (g) g.style.display = recBlob.size > 2000 ? "flex" : "none";
        const b = $("#rec"); b && b.classList.remove("on"); const st = $("#recS"); st && (st.textContent = "Yozildi. Tinglab ko'ring yoki baholating");
      };
      const t0 = Date.now();
      rec = { mr, stream, iv: setInterval(() => { const el = $("#recT"); if (!el) return stopRec(); const s2 = Math.floor((Date.now() - t0) / 1000); el.textContent = fmt(s2); if (s2 >= 300) stopRec(); }, 500) };
      mr.start(); haptic(); $("#rec").classList.add("on"); $("#recS").textContent = "Yozilmoqda... to'xtatish uchun bosing";
    } catch (err) { toast("Mikrofonga ruxsat berilmadi."); }
  }
  async function gradeAudio() {
    const e = LISTS()[sec].find(x => x.id === sub); if (!recBlob) return;
    const b = $("#gradeA"); b.disabled = true; b.textContent = "Tekshirilmoqda, 20–40 soniya...";
    try {
      const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(recBlob); });
      const lv0 = S.lvl.n;
      const r = await api("/api/grade", { kind: "s", id: e.id, audio: b64, mime: recBlob.type });
      S = r.state; haptic("ok"); showFb(r.fb); b.remove(); topbar();
      if (S.gain) celebrate({ title: "Speaking baholandi!", sub: "Ovozli javobingiz tekshirildi", stats: [["🎯", "≈ " + (r.fb.overall ?? "—"), "Taxminiy ball"], ["⏱", fmt(Math.round((Date.now() - exT0) / 1000)), "Vaqt"], ["🔥", S.streak.cur, "Ketma-ket"]], lv0, btn: "Tahlilni ko'rish" });
    } catch (err) { haptic("err"); toast(err.message); b.disabled = false; b.textContent = "Qayta urinish"; }
  }
  const picks = {};
  async function check() {
    const e = LISTS()[sec].find(x => x.id === sub); let s = 0; const errs = [];
    e.qs.forEach((q, i) => {
      const opts = q.o || (e.tfng ? TFNG : null);
      if (opts) {
        const v = picks[i]; const ok = v != null && q.a.includes(String(v)); if (ok) s++;
        else errs.push({ q: q.q, y: v != null ? opts[+v] : "", r: opts[+q.a[0]] });
        document.querySelectorAll(`.opt[data-q="${i}"]`).forEach(b => { const j = b.dataset.o; b.classList.toggle("right", q.a.includes(j)); b.classList.toggle("wrong", String(v) === j && !ok); b.disabled = true; });
      } else {
        const inp = document.querySelector(`[data-qi="${i}"]`); const ok = q.a.includes(norm(inp.value)); if (ok) s++;
        else errs.push({ q: q.q, y: inp.value.trim(), r: q.show || q.a[0] });
        inp.classList.add(ok ? "right" : "wrong"); inp.disabled = true;
        if (!ok) inp.insertAdjacentHTML("afterend", `<div class="fix">To'g'ri javob: ${esc(q.show || q.a[0])}</div>`);
      }
    });
    const n = e.qs.length; haptic(s / n >= .6 ? "ok" : "err");
    $("#check").remove();
    $("#res").innerHTML = `<div style="margin-top:14px"><span class="score">${s} / ${n}</span><p class="mut">${s / n >= .6 ? "Yaxshi natija. Xato javoblar xatolar daftariga yozildi." : "Xato javoblar xatolar daftariga yozildi. 2–3 kundan keyin shu mashqni qayta ishlang."}</p><div class="acts"><button class="btn" data-tab="errs">📒 Xatolar daftari</button><button class="btn" data-back="1">Boshqa mashq</button></div></div>`;
    const lv0 = S.lvl.n, secs = Math.round((Date.now() - exT0) / 1000);
    try {
      S = await api("/api/result", { id: e.id, sec: NM[sec], t: e.t, s, n, errs }); topbar();
      celebrate({ title: s / n >= .8 ? "Ajoyib natija!" : s / n >= .6 ? "Mashq tugadi!" : "Yaxshi urinish!", sub: s / n >= .6 ? "Siz olovdasiz! 🔥" : "Xatolar — o'sish uchun imkon", stats: [["⏱", fmt(secs), "Vaqt"], ["🎯", Math.round(s / n * 100) + "%", "Aniqlik"], ["✅", s + "/" + n, "To'g'ri"]], lv0, btn: "Natijani ko'rish" });
    } catch (err) { toast(err.message); }
  }
  async function gradeIt() {
    const e = LISTS()[sec].find(x => x.id === sub), txt = $("#ans").value, n = words(txt);
    if (sec === "W" && !S.grade) { toast(n + " so'z" + (n < e.min ? ` — kamida ${e.min} kerak` : "")); return; }
    if (n < 20) { toast("Avval kamida bir necha gap yozing."); return; }
    const b = $("#grade"); b.disabled = true; b.textContent = "Tekshirilmoqda, 20–40 soniya...";
    try {
      const lv0 = S.lvl.n;
      const r = await api("/api/grade", { kind: sec === "W" ? "w" : "s", id: e.id, text: txt });
      S = r.state; haptic("ok"); showFb(r.fb); if (sec === "W") { setDraft(e.id, ""); stopClock(); }
      b.remove(); topbar();
      if (S.gain) celebrate({ title: (sec === "W" ? "Writing" : "Speaking") + " baholandi!", sub: n + " so'z yozdingiz", stats: [["🎯", "≈ " + (r.fb.overall ?? "—"), "Taxminiy ball"], ["⏱", fmt(Math.round((Date.now() - exT0) / 1000)), "Vaqt"], ["📝", (r.fb.mistakes || []).length, "Xato topildi"]], lv0, btn: "Tahlilni ko'rish" });
    } catch (err) { haptic("err"); toast(err.message); b.disabled = false; b.textContent = "Qayta urinish"; }
  }
  function showFb(fb) {
    const L = a => (Array.isArray(a) ? a : []).map(x => `<li>${esc(x)}</li>`).join("");
    $("#res").innerHTML = `<div class="fb" style="margin-top:14px"><span class="score">≈ ${esc(fb.overall ?? "—")}</span>
      <p class="mut">${(fb.criteria || []).map(c => esc(c.name) + ": " + (c.band == null ? "—" : esc(c.band))).join(" · ")}</p>
      ${fb.transcript ? `<h3>Siz aytgan gaplar</h3><p class="text mut">${esc(fb.transcript)}</p>` : ""}
      <h3>Yaxshi tomonlar</h3><ul>${L(fb.strengths)}</ul>
      ${(fb.mistakes || []).length ? "<h3>Xatolar va to'g'ri varianti</h3>" + fb.mistakes.map(m => `<div class="mist">✗ ${esc(m.wrong)}<br>✓ <b>${esc(m.right)}</b><br><span class="mut">${esc(m.why)}</span></div>`).join("") + '<p class="mut">Bu xatolar xatolar daftariga ham yozildi.</p>' : ""}
      <h3>Keyingi mashq</h3><ul>${L(fb.next)}</ul>${fb.better ? `<h3>Yaxshilangan namuna</h3><p class="text">${esc(fb.better)}</p>` : ""}
      <p class="mut">Bu taxminiy baho, rasmiy IELTS balli emas.</p></div>`;
  }

  /* ---------- Lug'at ---------- */
  function say(t) {
    try {
      if (!window.speechSynthesis) return toast("Bu qurilmada ovoz o'qish yo'q.");
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; u.rate = .9;
      const v = speechSynthesis.getVoices().find(v => /en[-_]GB/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  const lvl5 = id => { const b = (S.vocab[id] || [0])[0]; return `<span class="lvl5" title="${b}/5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? "f" : ""}"></i>`).join("")}</span>`; };
  function renderVocab() {
    if (vs) return renderSession();
    if (vTopic) return renderTopic();
    const total = ALLW().length, ln = learnedN(), due = dueList().length, started = Object.keys(S.vocab).length;
    let h = `<section class="card today fade"><div class="row" style="margin:0;justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">So'z boyligi</h2><p class="mut" style="margin:4px 0 0">${ln} ta o'rganildi · ${started} ta boshlangan · jami ${total}</p></div><span style="font-size:34px">🃏</span></div>
      <div class="bar${ln >= total ? " full" : ""}" style="height:8px;margin-top:12px"><i style="width:${ln / total * 100}%"></i></div>
      <div class="acts"><button class="btn ${due ? "pri" : ""}" data-vstart="review" ${due ? "" : "disabled style=\"opacity:.5\""}>🔁 Takrorlash (${due})</button><button class="btn ${due ? "" : "pri"}" data-vstart="mix">✨ Yangi so'zlar</button></div>
      <p class="mut" style="margin:10px 0 0;font-size:12px">Har bir so'z 5 bosqichdan o'tadi: to'g'ri javob bersangiz keyingi takror 1, 2, 4, 8, 16 kundan keyin keladi.</p></section>
      <div class="sec-h"><h2>Mavzular</h2><span class="mut">Rejadagi mavzular</span></div>`;
    h += C.VOC.map(t => { const l = t.w.filter(w => (S.vocab[w.id] || [0])[0] >= 3).length, d = dueList(t.id).length;
      return `<button class="topic fade" data-vt="${t.id}"><span class="ti">${t.ic}</span><span class="tt"><b>${esc(t.t)}</b><small>${l} / ${t.w.length} o'rganildi${d ? " · " + d + " ta takrorga" : ""}</small><div class="bar${l >= t.w.length ? " full" : ""}"><i style="width:${l / t.w.length * 100}%"></i></div></span><span class="mut">›</span></button>`; }).join("");
    view.innerHTML = h;
  }
  function renderTopic() {
    const t = C.VOC.find(x => x.id === vTopic);
    let h = `<button class="back" data-vback="1">← Mavzular</button><section class="card fade"><div class="row" style="margin:0;gap:12px;align-items:center"><span style="font-size:34px">${t.ic}</span><div><h2 style="margin:0">${esc(t.t)}</h2><p class="mut" style="margin:2px 0 0">${t.w.length} ta so'z · IELTS General</p></div></div>
      <div class="modes"><button class="mode" data-vstart="card"><span>🃏</span>Kartochka</button><button class="mode" data-vstart="quiz"><span>✅</span>Test</button><button class="mode" data-vstart="spell"><span>🔤</span>Imlo</button></div></section><section class="card">`;
    h += t.w.map(w => `<div class="wrow"><button class="say" data-say="${esc(w.en)}" aria-label="Eshitish">🔊</button><div class="wt"><b>${esc(w.en)}</b><small>${esc(w.uz)}</small></div>${lvl5(w.id)}</div>`).join("") + `</section>`;
    view.innerHTML = h;
  }
  function startSession(mode) {
    const all = ALLW(), tp = vTopic;
    let pool;
    if (mode === "review") pool = shuffle(dueList()).slice(0, 12);
    else if (mode === "mix") pool = all.filter(w => !S.vocab[w.id]).slice(0, 10);
    else { const ws = all.filter(w => w.tp === tp); const due = shuffle(ws.filter(w => S.vocab[w.id] && S.vocab[w.id][1] <= today() && S.vocab[w.id][0] < 5)); const fresh = ws.filter(w => !S.vocab[w.id]); const rest = shuffle(ws.filter(w => !due.includes(w) && !fresh.includes(w))); pool = [...due, ...fresh, ...rest].slice(0, 10); }
    if (!pool.length) { toast(mode === "mix" ? "Barcha so'zlar boshlangan — takrorlashdan foydalaning." : "Takrorlash uchun so'z yo'q."); return; }
    const m = mode === "review" || mode === "mix" ? (mode === "mix" ? "card" : "quiz") : mode;
    vs = { mode: m, pool, i: 0, marks: [], ok: 0, t0: Date.now(), flipped: false, answered: false };
    render();
  }
  function renderSession() {
    const w = vs.pool[vs.i], n = vs.pool.length;
    let h = `<div class="prog"><button data-vquit="1" aria-label="Yopish">✕</button><div class="bar"><i style="width:${vs.i / n * 100}%"></i></div><b class="mut">${vs.i + 1}/${n}</b></div>`;
    if (vs.mode === "card") {
      h += `<div class="flip ${vs.flipped ? "on" : ""}" id="flip"><div class="flip-in"><div class="face front"><button class="say" data-say="${esc(w.en)}" style="width:48px;height:48px;font-size:20px">🔊</button><div class="w">${esc(w.en)}</div><span class="hint">Ma'nosini eslang va kartani bosing</span></div>
        <div class="face back"><div class="w" style="font-size:22px">${esc(w.en)}</div><div class="uz">${esc(w.uz)}</div><div class="ex">“${esc(w.ex)}”</div></div></div></div>
        ${vs.flipped ? `<div class="acts"><button class="btn" data-vans="0" style="background:rgba(255,107,122,.14);color:var(--bad)">✗ Bilmadim</button><button class="btn ok" data-vans="1">✓ Bilardim</button></div>` : `<button class="btn pri wide" data-vflip="1">Javobni ko'rish</button>`}`;
    } else if (vs.mode === "quiz") {
      if (!vs.opts || vs.opts.w !== w.id) { const others = shuffle(ALLW().filter(x => x.id !== w.id && x.uz !== w.uz)); const same = others.filter(x => x.tp === w.tp); vs.opts = { w: w.id, o: shuffle([w, ...(same.length >= 3 ? same : others).slice(0, 3)]) }; }
      h += `<section class="card qword"><button class="say" data-say="${esc(w.en)}" style="margin:0 auto 8px">🔊</button><div class="w">${esc(w.en)}</div><p class="mut">Ma'nosini tanlang</p></section>
        <div class="big-opts">${vs.opts.o.map(o => `<button class="opt" data-vq="${o.id}">${esc(o.uz)}</button>`).join("")}</div><div class="fbk" id="fbk"></div><div id="vnext"></div>`;
    } else {
      h += `<section class="card qword spell"><button class="say" data-say="${esc(w.en)}" style="width:64px;height:64px;font-size:26px;margin:0 auto 10px">🔊</button><p class="mut">Eshiting va inglizcha yozing</p><p style="font-weight:700">${esc(w.uz)}</p>
        <input id="spIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="so'zni yozing"></section>
        <button class="btn pri wide" id="spChk">Tekshirish</button><div class="fbk" id="fbk"></div><div id="vnext"></div>`;
    }
    view.innerHTML = h;
    if (vs.mode === "spell") { setTimeout(() => say(w.en), 250); const i = $("#spIn"); i && i.focus(); i && i.addEventListener("keydown", e => { if (e.key === "Enter") $("#spChk") && $("#spChk").click(); }); }
  }
  function vAnswer(ok, right) {
    const w = vs.pool[vs.i]; vs.marks.push([w.id, ok]); if (ok) vs.ok++;
    haptic(ok ? "ok" : "err");
    if (vs.mode === "card") return vNext();
    vs.answered = true;
    const f = $("#fbk"); f.className = "fbk " + (ok ? "ok" : "no");
    f.innerHTML = ok ? `✓ To'g'ri! <small>${esc(w.en)} — ${esc(w.uz)}<br><i class="mut">“${esc(w.ex)}”</i></small>` : `✗ To'g'ri javob: ${esc(right)} <small><i class="mut">“${esc(w.ex)}”</i></small>`;
    $("#vnext").innerHTML = `<button class="btn pri wide" data-vnext="1" style="margin-top:10px">Davom etish</button>`;
    if (vs.mode === "spell") { const s = $("#spChk"); s && s.remove(); }
  }
  async function vNext() {
    vs.i++; vs.flipped = false; vs.answered = false;
    if (vs.i < vs.pool.length) return render();
    const lv0 = S.lvl.n, done = vs, secs = Math.round((Date.now() - vs.t0) / 1000);
    vs = null;
    try { S = await api("/api/vocab", { marks: done.marks }); } catch (e) { toast(e.message); }
    render();
    celebrate({ title: "Lug'at mashqi tugadi!", sub: done.ok === done.pool.length ? "Hammasi to'g'ri — zo'r!" : "So'zlar takror jadvaliga qo'shildi", stats: [["⏱", fmt(secs), "Vaqt"], ["🎯", Math.round(done.ok / done.pool.length * 100) + "%", "Aniqlik"], ["🃏", done.ok + "/" + done.pool.length, "To'g'ri"]], lv0, btn: "Davom etish" });
  }

  /* ---------- Xatolar daftari ---------- */
  function renderErrs() {
    const F = [["all", "Hammasi"], ["Listening", "Listening"], ["Reading", "Reading"], ["Writing", "Writing"], ["Speaking", "Speaking"], ["Eslatma", "Eslatma"]];
    const list = S.errs.filter(e => errF === "all" || e.sec === errF).slice().reverse();
    let h = `<button class="back" data-t="home">← Bosh sahifa</button><div class="seg scroll">${F.map(f => `<button data-ef="${f[0]}" class="${errF === f[0] ? "on" : ""}">${f[1]} ${f[0] === "all" ? S.errs.length : S.errs.filter(e => e.sec === f[0]).length}</button>`).join("")}</div>`;
    h += `<section class="card"><details><summary style="font-weight:800;cursor:pointer">＋ O'zim yozib qo'yaman</summary>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px"><input id="eW" placeholder="Xato (masalan: I am agree)"><input id="eR" placeholder="To'g'risi (masalan: I agree)"><input id="eY" placeholder="Nega? (ixtiyoriy)"><button class="btn pri" id="eAdd">Saqlash</button></div></details></section>`;
    h += list.length ? list.map(e => `<div class="err fade"><div class="src"><span>${esc(e.sec)} · ${esc(e.src)}</span><span>${esc(e.d)}</span></div>${e.q ? `<p class="eq">${esc(e.q)}</p>` : ""}
      ${e.wrong ? `<div class="x">✗ ${esc(e.wrong)}</div>` : ""}<div class="v">✓ ${esc(e.right)}</div>${e.why ? `<div class="why">${esc(e.why)}</div>` : ""}
      <div class="row"><button class="btn ok" data-edel="${esc(e.id)}">✓ O'rgandim</button></div></div>`).join("")
      : `<div class="empty">${mascot("", "")}<p>Bu yerda hali xato yo'q. Mashq ishlaganingizda noto'g'ri javoblar o'zi shu yerga tushadi.</p></div>`;
    view.innerHTML = h;
    const em = view.querySelector(".empty svg"); if (em) em.setAttribute("style", "width:96px;height:96px");
  }

  /* ---------- Natija ---------- */
  const SC = { L: "var(--s1)", R: "var(--s2)", W: "var(--s3)", S: "var(--s4)" };
  function lineChart() {
    const M = S.mocks.slice(-10); if (!M.length) return `<p class="empty">Sinov testi ballarini qo'shsangiz, shu yerda o'sish grafigi chiqadi.</p>`;
    const W = 340, H = 190, pl = 26, pr = 40, pt = 10, pb = 24, x = i => pl + (M.length === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (M.length - 1)), y = v => pt + (9 - v) / 6 * (H - pt - pb);
    let g = `<g class="grid">` + [3, 4, 5, 6, 7, 8, 9].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/>`).join("") + `</g><g class="ax">` + [3, 5, 7, 9].map(v => `<text x="${pl - 6}" y="${y(v) + 3}" text-anchor="end">${v}</text>`).join("") +
      M.map((m, i) => (M.length <= 6 || i % 2 === 0 || i === M.length - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(m.d.slice(5).replace("-", "."))}</text>` : "").join("") + `</g>`;
    g += `<line class="ref" x1="${pl}" x2="${W - pr}" y1="${y(5)}" y2="${y(5)}"/>`;
    const ends = [];
    for (const k of ["L", "R", "W", "S"]) {
      const pts = M.map((m, i) => m[k] != null ? [x(i), y(m[k]), m[k]] : null).filter(Boolean); if (!pts.length) continue;
      if (pts.length > 1) g += `<path class="ln" stroke="${SC[k]}" d="${pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("")}"/>`;
      g += pts.map(p => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="4" fill="${SC[k]}"/>`).join("");
      const last = pts[pts.length - 1]; ends.push({ k, x: last[0], y: last[1] });
    }
    ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 12) ends[i].y = ends[i - 1].y + 12;
    g += ends.map(e => `<text class="lab" x="${W - pr + 8}" y="${e.y + 4}">${e.k}</text>`).join("");
    g += `<line class="xh" id="xh" x1="0" x2="0" y1="${pt}" y2="${H - pb}"/><rect id="hit" x="${pl - 10}" y="0" width="${W - pl - pr + 20}" height="${H}" fill="transparent"/>`;
    return `<div class="legend">${["L", "R", "W", "S"].map(k => `<span><i style="background:${SC[k]}"></i>${NM[k]}</span>`).join("")}<span><i style="background:none;border-top:1px dashed var(--mut);height:0"></i>5.0</span></div>
      <div class="viz" id="lc"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sinov testlari ballari grafigi">${g}</svg></div>`;
  }
  function bindLine() {
    const box = $("#lc"); if (!box) return; const M = S.mocks.slice(-10), svg = box.querySelector("svg"), xh = $("#xh"), tip = $("#tipPop");
    const W = 340, pl = 26, pr = 40;
    const move = ev => {
      const r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * W;
      const i = M.length === 1 ? 0 : Math.max(0, Math.min(M.length - 1, Math.round((sx - pl) / ((W - pl - pr) / (M.length - 1)))));
      const xx = M.length === 1 ? pl + (W - pl - pr) / 2 : pl + i * (W - pl - pr) / (M.length - 1);
      xh.setAttribute("x1", xx); xh.setAttribute("x2", xx); xh.style.opacity = .6;
      const m = M[i]; tip.innerHTML = `<b>${esc(m.d)}</b>` + ["L", "R", "W", "S"].map(k => `<div><i style="background:${SC[k]}"></i>${NM[k]}: ${m[k] ?? "—"}</div>`).join("");
      tip.classList.add("on"); const px = r.left + xx / W * r.width; tip.style.left = Math.min(innerWidth - 170, Math.max(8, px + 12)) + "px"; tip.style.top = (r.top + 8) + "px";
    };
    const out = () => { xh.style.opacity = 0; tip.classList.remove("on"); };
    $("#hit").addEventListener("pointermove", move); $("#hit").addEventListener("pointerdown", move); $("#hit").addEventListener("pointerleave", out);
  }
  function heat() {
    const ds = S.act, t = today(); const pad = (new Date(ds[0][0] + "T00:00:00Z").getUTCDay() + 6) % 7;
    const cls = v => !v ? "" : v < 20 ? "l1" : v < 50 ? "l2" : v < 100 ? "l3" : "l4";
    const act = ds.filter(d => d[1] > 0), sum = act.reduce((a, d) => a + d[1], 0);
    return `<p class="mut" style="margin:0 0 10px">Oxirgi 60 kun: <b style="color:var(--tx)">${act.length} kun faol</b>, jami ${sum} XP</p><div class="heat" id="heat">` + Array.from({ length: pad }, () => `<i style="visibility:hidden"></i>`).join("") +
      ds.map(d => `<i class="${cls(d[1])}${d[0] === t ? " td" : ""}" data-hd="${d[0]}" data-hx="${d[1]}"></i>`).join("") + `</div>
      <div class="hkey">kam <i style="background:var(--card2)"></i><i class="l1" style="background:color-mix(in srgb,var(--s1) 30%,var(--card2))"></i><i style="background:color-mix(in srgb,var(--s1) 55%,var(--card2))"></i><i style="background:color-mix(in srgb,var(--s1) 80%,var(--card2))"></i><i style="background:var(--s1)"></i> ko'p</div>`;
  }
  function accBars() {
    const rows = ["Listening", "Reading"].map(s => { const r = S.results.filter(x => x.sec === s && !x.band); return [s, r.length ? r.reduce((a, x) => a + x.s, 0) / r.reduce((a, x) => a + x.n, 0) : null, r.length]; });
    const band = ["Writing", "Speaking"].map(s => { const r = S.results.filter(x => x.sec === s && x.band); return [s, r.length ? r.reduce((a, x) => a + x.s, 0) / r.length : null, r.length]; });
    return `<div class="hbars">` + rows.map(r => `<div class="hb"><span>${r[0]}</span><span class="tr"><i style="width:${(r[1] || 0) * 100}%"></i></span><span class="v">${r[1] == null ? "—" : Math.round(r[1] * 100) + "%"}</span></div>`).join("") +
      band.map(r => `<div class="hb"><span>${r[0]}</span><span class="tr"><i style="width:${(r[1] || 0) / 9 * 100}%"></i></span><span class="v">${r[1] == null ? "—" : "≈ " + (Math.round(r[1] * 2) / 2).toFixed(1)}</span></div>`).join("") +
      `</div><p class="mut" style="margin:10px 0 0;font-size:12px">Listening/Reading — mashqlardagi to'g'ri javoblar ulushi. Writing/Speaking — o'rtacha taxminiy ball (9 dan).</p>`;
  }
  function renderResults() {
    let h = `<section class="card fade"><h2>Taxminiy ball</h2><p class="mut">Rasmiy IELTS balli emas. Sinov testi ballari ko'proq hisobga olinadi.</p><div class="bands">`;
    const got = [];
    for (const k of ["L", "R", "W", "S"]) {
      const e = S.est && S.est[k]; if (e) got.push(e.b);
      h += e ? `<div class="band ${e.b >= T5[k] ? "ok" : "no"}"><small>${NM[k]}</small><b>${e.b.toFixed(1)}</b><small>${e.b >= T6[k] ? "✓ CLB 6 bor" : e.b >= T5[k] ? "✓ CLB 5 bor" : "✗ CLB 5 uchun " + T5[k].toFixed(1) + " kerak"}</small></div>` : `<div class="band"><small>${NM[k]}</small><b>—</b><small>ma'lumot yo'q</small></div>`;
    }
    h += `</div>${got.length === 4 ? `<p style="margin:12px 0 0;font-weight:700">Umumiy taxminiy ball: <span class="score" style="font-size:22px">${(Math.round(got.reduce((a, b) => a + b, 0) / 4 * 2) / 2).toFixed(1)}</span></p>` : ""}</section>`;
    h += `<section class="card"><h2>Sinov testlari dinamikasi</h2>${lineChart()}</section>`;
    h += `<section class="card"><h2>Faollik</h2>${heat()}</section>`;
    h += `<section class="card"><h2>Bo'limlar bo'yicha mashqlar</h2>${accBars()}</section>`;
    h += `<section class="card"><h2>Sinov testi ballini qo'shish · +50 XP</h2><p class="mut">British Council, IDP yoki kitobdagi to'liq testdan olingan ball.</p><div class="grid4">` +
      ["L", "R", "W", "S"].map(k => `<label><span class="mut">${k}</span><select id="m${k}"><option value="">—</option>${Array.from({ length: 13 }, (_, i) => 3 + i * .5).map(v => `<option>${v}</option>`).join("")}</select></label>`).join("") +
      `</div><button class="btn pri wide" id="addMock" style="margin-top:12px">Saqlash</button></section>`;
    if (S.mocks.length) h += `<section class="card"><h2>Sinov testlari jadvali</h2><table class="tb"><thead><tr><th>Sana</th>${["L", "R", "W", "S"].map(k => `<th class="num">${k}</th>`).join("")}</tr></thead><tbody>${S.mocks.slice().reverse().map(m => `<tr><td>${esc(m.d)}</td>${["L", "R", "W", "S"].map(k => `<td class="num">${m[k] ?? "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></section>`;
    h += `<section class="card"><h2>Mashqlar tarixi</h2>${S.results.length ? S.results.slice().reverse().slice(0, 20).map(r => `<div class="hist"><span>${esc(r.d)} · ${esc(r.sec)}</span><span>${r.band ? "≈ " + r.s : r.s + "/" + r.n}</span></div>`).join("") : '<p class="empty">Hali mashq ishlanmagan. Listening yoki Reading\'dan boshlang.</p>'}</section>`;
    view.innerHTML = h;
    bindLine();
  }

  /* ---------- Profil ---------- */
  const BADGES = [
    ["🌱", "Birinchi qadam", "1 kun bajarildi", () => doneCount() >= 1],
    ["📅", "Bir hafta", "7 kun bajarildi", () => doneCount() >= 7],
    ["⛰️", "Yarim yo'l", "15 kun bajarildi", () => doneCount() >= 15],
    ["🏁", "Marafonchi", "30 kun bajarildi", () => doneCount() >= S.days],
    ["🔥", "Olov", "3 kun ketma-ket", () => S.streak.best >= 3],
    ["☄️", "Temir iroda", "7 kun ketma-ket", () => S.streak.best >= 7],
    ["🎧", "Quloq ustasi", "Listening'da 80%+", () => S.results.some(r => r.sec === "Listening" && !r.band && r.s / r.n >= .8)],
    ["📖", "Kitobxon", "Reading'da 80%+", () => S.results.some(r => r.sec === "Reading" && !r.band && r.s / r.n >= .8)],
    ["✍️", "Yozuvchi", "Writing baholandi", () => S.results.some(r => r.sec === "Writing")],
    ["🎤", "Notiq", "Speaking baholandi", () => S.results.some(r => r.sec === "Speaking")],
    ["🧠", "50 so'z", "50 ta so'z o'rganildi", () => learnedN() >= 50],
    ["🧪", "Sinovchi", "Birinchi sinov testi", () => S.mocks.length >= 1],
    ["⚡", "1000 XP", "1000 XP to'plandi", () => S.xp >= 1000],
    ["📒", "Tahlilchi", "Daftarda 10 ta xato", () => S.errs.length >= 10],
    ["🍁", "CLB 5", "To'rt bo'limda CLB 5", () => S.est && ["L", "R", "W", "S"].every(k => S.est[k] && S.est[k].b >= T5[k])]
  ];
  function renderProfile() {
    const got = BADGES.filter(b => b[3]()).length, L = S.lvl;
    let h = `<button class="back" data-t="home">← Bosh sahifa</button><section class="card prof fade"><div class="ava">${TU && TU.photo_url ? `<img src="${esc(TU.photo_url)}" alt="">` : esc(name()[0].toUpperCase())}</div>
      <h2>${esc(TU ? [TU.first_name, TU.last_name].filter(Boolean).join(" ") : "Mehmon")}</h2><div class="lvn">${L.n}-daraja · ${esc(L.name)}</div>
      <div class="lvbar"><div class="bar" style="height:10px"><i style="width:${L.pct * 100}%"></i></div><div class="meta"><span>${S.xp} XP</span><span>${L.n + 1}-darajagacha ${Math.max(0, L.to - S.xp)} XP</span></div></div></section>`;
    h += `<div class="stats"><div class="stat"><span class="ic">🔥</span><b>${S.streak.best}</b><small>eng uzun zanjir</small></div><div class="stat"><span class="ic">📅</span><b>${doneCount()}</b><small>kun bajarildi</small></div><div class="stat"><span class="ic">🧠</span><b>${learnedN()}</b><small>so'z o'rganildi</small></div></div>`;
    h += `<section class="card"><div class="row" style="margin:0 0 10px;justify-content:space-between"><h2 style="margin:0">Yutuqlar</h2><span class="mut">${got} / ${BADGES.length}</span></div><div class="badges">` +
      BADGES.map(b => `<div class="bdg ${b[3]() ? "on" : "off"}"><span class="bi">${b[0]}</span><b>${esc(b[1])}</b>${esc(b[2])}</div>`).join("") + `</div></section>`;
    h += `<section class="card"><h2>Sozlamalar</h2>
      <div class="setrow"><div><b>Kunlik maqsad</b><small>Har kuni qancha XP yig'moqchisiz</small></div><select id="sGoal">${[[20, "Yengil · 20"], [50, "O'rtacha · 50"], [100, "Jiddiy · 100"], [150, "Qattiq · 150"]].map(g => `<option value="${g[0]}" ${S.goal === g[0] ? "selected" : ""}>${g[1]}</option>`).join("")}</select></div>
      <div class="setrow"><div><b>Imtihon sanasi</b><small>Bosh sahifada kunlar sanog'i</small></div><input type="date" id="sExam" value="${esc(S.exam)}"></div>
      <div class="setrow"><div><b>Kunlik eslatma</b><small>Bot har kuni soat 9:00 da rejani yuboradi</small></div><button class="sw ${S.remind ? "on" : ""}" id="sRem" aria-label="Eslatma"></button></div></section>`;
    h += `<section class="card"><h2>Imtihon haqida</h2>
      <details class="acc"><summary>🎧 Listening · 30 daqiqa</summary><ul><li>4 qism, 40 savol. Audio faqat bir marta eshittiriladi.</li><li>1–2-qism: kundalik hayot (telefon, e'lon). 3–4-qism: suhbat va ma'ruza.</li><li>Imlo xatosi — noto'g'ri javob. So'z chegarasiga qarang.</li></ul></details>
      <details class="acc"><summary>📖 Reading · 60 daqiqa</summary><ul><li>3 bo'lim, 40 savol: e'lonlar, ish hujjatlari, bitta uzun matn.</li><li>TRUE / FALSE / NOT GIVEN, gap to'ldirish, variant tanlash.</li><li>Javob varag'iga o'tkazish uchun qo'shimcha vaqt berilmaydi.</li></ul></details>
      <details class="acc"><summary>✍️ Writing · 60 daqiqa</summary><ul><li>Task 1 — xat (rasmiy, yarim rasmiy yoki norasmiy), kamida 150 so'z, ~20 daqiqa.</li><li>Task 2 — insho, kamida 250 so'z, ~40 daqiqa. Task 2 ikki baravar og'irroq hisoblanadi.</li></ul></details>
      <details class="acc"><summary>🎤 Speaking · 11–14 daqiqa</summary><ul><li>1-qism: o'zingiz haqingizda savollar (4–5 daqiqa).</li><li>2-qism: kartochka, 1 daqiqa tayyorlanish, 1–2 daqiqa gapirish.</li><li>3-qism: 2-qism mavzusida chuqurroq muhokama.</li></ul></details>
      <details class="acc"><summary>🍁 CLB jadvali (IELTS General)</summary><table class="tb" style="margin-top:8px"><thead><tr><th>CLB</th><th class="num">L</th><th class="num">R</th><th class="num">W</th><th class="num">S</th></tr></thead><tbody>
        ${[[10, 8.5, 8, 7.5, 7.5], [9, 8, 7, 7, 7], [8, 7.5, 6.5, 6.5, 6.5], [7, 6, 6, 6, 6], [6, 5.5, 5, 5.5, 5.5], [5, 5, 4, 5, 5], [4, 4.5, 3.5, 4, 4]].map(r => `<tr${r[0] === 5 ? ' style="font-weight:800"' : ""}><td>CLB ${r[0]}</td>${r.slice(1).map(v => `<td class="num">${v.toFixed(1)}</td>`).join("")}</tr>`).join("")}</tbody></table></details></section>`;
    h += `<p class="empty" style="font-size:12px">${local ? "Brauzer rejimi: ma'lumot shu qurilmada saqlanadi." : "Natijalar bot bilan umumiy: ilovada belgilangan narsa botda ham ko'rinadi."}</p>`;
    view.innerHTML = h;
    $("#sGoal").addEventListener("change", e => setting({ goal: +e.target.value }));
    $("#sExam").addEventListener("change", e => setting({ exam: e.target.value }));
  }
  async function setting(b) { try { S = await api("/api/settings", b); haptic("ok"); toast("Saqlandi"); render(); } catch (e) { toast(e.message); } }

  /* ---------- Tabrik ekrani ---------- */
  function celebrate(o) {
    const el = $("#cele"), up = S.lvl.n > (o.lv0 || S.lvl.n);
    const cols = ["#FFD54A", "#8B5CF6", "#2BD9A0", "#4F7CF7", "#FF6B7A", "#14B8C6"];
    el.innerHTML = `<div class="glow"></div>${Array.from({ length: 36 }, (_, i) => `<i class="cf" style="left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * .8}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join("")}
      ${mascot("mascot", "joy")}<h1>${esc(o.title)}</h1><p class="cs">${esc(o.sub || "")}</p>${S.gain ? `<div class="gain">⚡ +${S.gain} XP</div>` : ""}${up ? `<div class="lvup">🏆 Yangi daraja: ${S.lvl.n} · ${esc(S.lvl.name)}</div>` : ""}
      <div class="cstats">${o.stats.map(s => `<div><span>${s[0]}</span><b>${esc(s[1])}</b><small>${esc(s[2])}</small></div>`).join("")}</div>
      <button class="btn go" data-cclose="1">${esc(o.btn || "Davom etish")} →</button>
      ${S.streak.today ? `<p class="cs" style="font-size:13px;margin-top:12px">🔥 ${S.streak.cur} kunlik zanjir · bugun ${S.todayXp}/${S.goal} XP</p>` : ""}`;
    el.classList.add("on"); haptic("ok");
  }

  /* ---------- Asosiy chizish ---------- */
  function render() {
    topbar();
    const t = tab === "profile" || tab === "errs" ? "" : tab;
    document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
    const deep = (tab === "practice" && sub) || (tab === "vocab" && (vTopic || vs)) || tab === "profile" || tab === "errs";
    if (tg && tg.BackButton) { if (deep) tg.BackButton.show(); else tg.BackButton.hide(); }
    ({ home: renderHome, plan: renderPlan, practice: renderPractice, vocab: renderVocab, results: renderResults, profile: renderProfile, errs: renderErrs })[tab]();
  }
  function goBack() {
    stopClock(); stopRec();
    if (tab === "practice" && sub) sub = null;
    else if (tab === "vocab" && vs) vs = null;
    else if (tab === "vocab" && vTopic) vTopic = null;
    else tab = "home";
    render();
  }

  document.addEventListener("click", async ev => {
    const hc = ev.target.closest("[data-hd]");
    if (hc) { const tip = $("#tipPop"), r = hc.getBoundingClientRect(); tip.innerHTML = `<b>${esc(hc.dataset.hd)}</b>${+hc.dataset.hx ? hc.dataset.hx + " XP" : "Faollik yo'q"}`; tip.classList.add("on"); tip.style.left = Math.min(innerWidth - 150, Math.max(8, r.left - 40)) + "px"; tip.style.top = (r.top - 52) + "px"; clearTimeout(tip.t); tip.t = setTimeout(() => tip.classList.remove("on"), 1800); return; }
    if (ev.target.closest("#flip") && vs && !vs.flipped && !ev.target.closest("[data-say]")) { vs.flipped = true; haptic(); render(); return; }
    const t = ev.target.closest("button"); if (!t) return;
    if (t.dataset.cclose) { $("#cele").classList.remove("on"); return; }
    if (t.dataset.say) { say(t.dataset.say); return; }
    if (t.dataset.t) { stopClock(); stopRec(); tab = t.dataset.t; sub = null; vs = null; vTopic = null; haptic(); render(); window.scrollTo(0, 0); return; }
    if (t.dataset.tab) { stopClock(); stopRec(); tab = t.dataset.tab; sub = null; haptic(); render(); window.scrollTo(0, 0); return; }
    if (t.dataset.pick != null) { pick = +t.dataset.pick; haptic(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (t.dataset.toggle) {
      const n = +t.dataset.toggle, was = !!S.done["d" + n], lv0 = S.lvl.n;
      try {
        S = await api("/api/done", { n });
        if (!was) {
          pick = 0; const c = curDay(); render(); window.scrollTo({ top: 0, behavior: "smooth" });
          celebrate({ title: n + "-kun bajarildi!", sub: doneCount() >= S.days ? "Barcha 30 kun bajarildi! 🏁" : "Navbatdagi: " + c + "-kun", stats: [["📅", doneCount() + "/" + S.days, "Reja"], ["🔥", S.streak.cur, "Ketma-ket"], ["⚡", S.todayXp + "/" + S.goal, "Bugun XP"]], lv0, btn: "Davom etish" });
        } else { haptic(); render(); }
      } catch (e) { toast(e.message); }
      return;
    }
    if (t.dataset.go) { pick = 0; tab = "practice"; sec = t.dataset.go; sub = null; render(); window.scrollTo(0, 0); return; }
    if (t.dataset.sec) { sec = t.dataset.sec; haptic(); render(); return; }
    if (t.dataset.ex) { sub = t.dataset.ex; for (const k in picks) delete picks[k]; haptic(); render(); return; }
    if (t.dataset.back) { stopClock(); stopRec(); sub = null; render(); return; }
    if (t.dataset.q != null && t.classList.contains("opt")) { picks[t.dataset.q] = t.dataset.o; document.querySelectorAll(`.opt[data-q="${t.dataset.q}"]`).forEach(b => b.classList.toggle("sel", b === t)); haptic(); return; }
    // Lug'at
    if (t.dataset.vt) { vTopic = t.dataset.vt; haptic(); render(); window.scrollTo(0, 0); return; }
    if (t.dataset.vback) { vTopic = null; render(); return; }
    if (t.dataset.vstart) { haptic(); startSession(t.dataset.vstart); window.scrollTo(0, 0); return; }
    if (t.dataset.vquit) { vs = null; render(); return; }
    if (t.dataset.vflip) { vs.flipped = true; haptic(); render(); return; }
    if (t.dataset.vans) { vAnswer(t.dataset.vans === "1"); return; }
    if (t.dataset.vnext) { vNext(); return; }
    if (t.dataset.vq && vs && !vs.answered) {
      const w = vs.pool[vs.i], ok = t.dataset.vq === w.id;
      document.querySelectorAll("[data-vq]").forEach(b => { b.disabled = true; b.classList.toggle("right", b.dataset.vq === w.id); }); if (!ok) t.classList.add("wrong");
      vAnswer(ok, w.uz); return;
    }
    if (t.id === "spChk" && vs) { const w = vs.pool[vs.i], v = $("#spIn").value; if (!v.trim()) return toast("So'zni yozing."); const ok = norm(v) === norm(w.en); $("#spIn").classList.add(ok ? "right" : "wrong"); $("#spIn").disabled = true; vAnswer(ok, w.en); return; }
    // Xatolar daftari
    if (t.dataset.ef) { errF = t.dataset.ef; render(); return; }
    if (t.dataset.edel) { try { S = await api("/api/err", { del: t.dataset.edel }); haptic("ok"); render(); } catch (e) { toast(e.message); } return; }
    if (t.id === "eAdd") { try { S = await api("/api/err", { add: { wrong: $("#eW").value, right: $("#eR").value, why: $("#eY").value } }); haptic("ok"); toast("Daftarga yozildi"); render(); } catch (e) { toast(e.message); } return; }
    if (t.id === "sRem") return setting({ remind: !S.remind });
    if (t.id === "check") { stopClock(); return check(); }
    if (t.id === "rStart") { const e = LISTS()[sec].find(x => x.id === sub); t.remove(); haptic(); return startClock(e.m, "Qolgan vaqt"); }
    if (t.id === "prep") { t.remove(); haptic(); return startClock(1, "Tayyorlanish: reja yozing"); }
    if (t.id === "rec") return toggleRec();
    if (t.id === "gradeA") return gradeAudio();
    if (t.id === "grade") return gradeIt();
    if (t.id === "addMock") {
      const b = {}; ["L", "R", "W", "S"].forEach(k => { const v = $("#m" + k).value; if (v) b[k] = +v; });
      if (!Object.keys(b).length) return toast("Kamida bitta ballni tanlang.");
      const lv0 = S.lvl.n;
      try { S = await api("/api/mock", b); render(); celebrate({ title: "Sinov testi saqlandi!", sub: "Grafikda o'sishingizni kuzating", stats: ["L", "R", "W", "S"].filter(k => b[k]).slice(0, 3).map(k => [{ L: "🎧", R: "📖", W: "✍️", S: "🎤" }[k], b[k].toFixed(1), NM[k]]), lv0, btn: "Grafikni ko'rish" }); } catch (e) { toast(e.message); }
    }
  });
  if (tg && tg.BackButton) tg.BackButton.onClick(goBack);

  (async () => {
    view.innerHTML = '<p class="empty">Yuklanmoqda...</p>';
    try {
      C = await (await fetch("/content.json")).json();
      S = await api("/api/state");
      const q = new URLSearchParams(location.search).get("tab"); if (q) tab = q;
      render();
    } catch (e) { view.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  })();
})();
