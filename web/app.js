// IELTS 30 kunlik reja — Telegram Mini App (egasi 2026-12-20)
(() => {
  const tg = window.Telegram && window.Telegram.WebApp;
  const initData = tg && tg.initData || "";
  if (tg) { tg.ready(); tg.expand(); document.documentElement.dataset.scheme = tg.colorScheme === "light" ? "light" : "dark"; try { tg.setHeaderColor("#0E1430"); tg.setBackgroundColor(getComputedStyle(document.body).backgroundColor); } catch (e) {} }
  const $ = s => document.querySelector(s);
  const view = $("#view");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const words = s => (String(s).trim().match(/[A-Za-z0-9'\u2019-]+/g) || []).length;
  const OY = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"];
  const HK = ["yakshanba","dushanba","seshanba","chorshanba","payshanba","juma","shanba"];
  const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];
  const NM = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" };
  const T5 = { L: 5, R: 4, W: 5, S: 5 }, T6 = { L: 5.5, R: 5, W: 5.5, S: 5.5 };
  const haptic = t => { try { tg && tg.HapticFeedback && (t === "ok" || t === "err" ? tg.HapticFeedback.notificationOccurred(t === "ok" ? "success" : "error") : tg.HapticFeedback.impactOccurred("light")); } catch (e) {} };
  const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2600); };

  let C = null, S = null, tab = "plan", sub = null, sec = "L";
  const local = !initData; // brauzerda ochilsa — ma'lumot shu qurilmada saqlanadi
  const LKEY = "ielts.local.v1";

  async function api(path, body) {
    if (local) return localApi(path, body);
    const r = await fetch(path, { method: body ? "POST" : "GET", headers: { "x-init-data": initData, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Xatolik");
    return j;
  }
  function lget() { try { return JSON.parse(localStorage.getItem(LKEY)) || { done: {}, results: [], mocks: [] }; } catch (e) { return { done: {}, results: [], mocks: [] }; } }
  function lset(v) { try { localStorage.setItem(LKEY, JSON.stringify(v)); } catch (e) {} }
  function today() { const d = new Date(Date.now() + 5 * 3600e3); return d.toISOString().slice(0, 10); }
  function localState(u) {
    const st = [2026, 12, 18], t0 = Date.UTC(st[0], st[1] - 1, st[2]);
    const n = Math.floor((new Date(today() + "T00:00:00Z") - t0) / 864e5) + 1;
    return { title: $("#title").textContent, start: st, today: n, days: C.PLAN.reduce((a, w) => a + w.days.length, 0), done: u.done, results: u.results.slice(-60), mocks: u.mocks.slice(-20), est: null, grade: false, words: u.words || {} };
  }
  async function localApi(path, b) {
    const u = lget();
    if (path === "/api/done") u.done["d" + b.n] = !u.done["d" + b.n];
    if (path === "/api/result") u.results.push({ ...b, d: today() });
    if (path === "/api/mock") u.mocks.push({ ...b, d: today() });
    if (path === "/api/word") u.words = { ...(u.words || {}), [b.id]: Date.now() + b.g * 864e5 };
    if (path === "/api/grade") throw new Error("Baholash faqat Telegram bot ichida ishlaydi.");
    lset(u); return localState(u);
  }

  const dayDate = n => new Date(Date.UTC(S.start[0], S.start[1] - 1, S.start[2] + n - 1));
  const dlabel = d => d.getUTCDate() + "-" + OY[d.getUTCMonth()] + ", " + HK[d.getUTCDay()];
  const DAYS = () => C.PLAN.flatMap(w => w.days.map(d => ({ w: w.w, d })));
  const doneCount = () => Object.values(S.done).filter(Boolean).length;
  // Joriy kun — taqvim emas, birinchi bajarilmagan kun (egasi 2026-12-20)
  const curDay = () => { for (let k = 1; k <= S.days; k++) if (!S.done["d" + k]) return k; return S.days; };
  let pick = 0; // ro'yxatdan tanlangan kun (0 = joriy kun)

  function hero() {
    const total = S.days, dn = doneCount();
    $("#ringTxt").textContent = dn + "/" + total;
    $("#ringFill").style.strokeDashoffset = String(119.4 * (1 - dn / total));
    $("#todayLbl").textContent = dn >= total ? "Reja tugadi — tabriklaymiz!" : curDay() + "-kun · " + total + " kundan";
  }
  const SECGO = { listening: "L", reading: "R", writing: "W", speaking: "S" };

  /* ---------- Reja ---------- */
  function renderPlan() {
    const D = DAYS(), cur = curDay(), n = pick || cur, x = D[n - 1], isDone = !!S.done["d" + n];
    const tag = n === cur && !isDone ? " · navbatdagi" : isDone ? " · bajarilgan" : "";
    let h = `<section class="card today fade" id="dayCard"><div class="row" style="margin:0;justify-content:space-between"><span class="chip">${n}-kun${tag}</span>${x.d[3] ? '<span class="chip mock">Sinov testi kuni</span>' : ""}</div>
      <p class="task">${esc(x.d[0])}</p><p class="extra">Qo'shimcha: ${esc(x.d[1])}</p>
      <div class="acts">${SECGO[x.d[2]] ? `<button class="btn" data-go="${SECGO[x.d[2]]}">Mashqqa o'tish</button>` : `<button class="btn" data-tab="results">Ballni yozish</button>`}<button class="btn ${isDone ? "ok" : "pri"}" data-toggle="${n}">${isDone ? "✓ Bajarildi" : "Bajarildi"}</button></div>
      ${pick && pick !== cur ? `<button class="linkbtn" data-pick="0">← Navbatdagi kunga (${cur}-kun) qaytish</button>` : ""}${/so'z/i.test(x.d[1]) ? '<button class="linkbtn" data-words="1">So\'zlar mashqini ochish →</button>' : ""}</section>`;
    let k = 0;
    for (const w of C.PLAN) {
      h += `<div class="week">${esc(w.w)}</div>`;
      for (const d of w.days) {
        k++;
        const cls = (S.done["d" + k] ? " done" : "") + (k === cur ? " now" : "") + (k === n ? " sel" : "");
        h += `<button class="day${cls}" data-pick="${k}"><span class="n">${S.done["d" + k] ? "✓" : k}</span><span class="t">${esc(d[0])}${d[3] ? "<small>To'liq sinov testi</small>" : ""}</span></button>`;
      }
    }
    view.innerHTML = h;
  }

  /* ---------- Mashq ---------- */
  const LISTS = () => ({ L: C.LIS, R: C.RD, W: C.WR, S: C.SP });
  function bestOf(id) { const r = S.results.filter(x => x.id === id); if (!r.length) return ""; const b = r[r.length - 1]; return b.band ? "≈ " + b.s : b.s + "/" + b.n; }
  function renderPractice() {
    if (wv === "run") return renderRun();
    if (wv) return renderWords();
    if (sub) return renderEx();
    let h = `<div class="seg">${["L", "R", "W", "S"].map(k => `<button data-sec="${k}" class="${sec === k ? "on" : ""}">${NM[k]}</button>`).join("")}</div>`;
    const wd = dueIds().length;
    h = `<button class="card item wopen fade" data-words="1"><span><b>So'zlar</b><span class="mut">${wd ? wd + " ta so'zni takrorlash vaqti keldi" : "IELTS so'zlari: karta, talaffuz va aqlli takror"}</span></span><span class="badge">${learned()}/${wl().length}</span></button>` + h;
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
        <audio controls id="aud"></audio><p class="mut" id="audS">${local ? "" : "Audio tayyorlanmoqda..."}</p>${local ? '<p class="mut">Audio faqat Telegram ichida ishlaydi.</p>' : ""}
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
        <button class="btn pri wide" id="grade" style="margin-top:12px">${S.grade ? "Imtihonchidek baholash" : "So'zlarni sanash"}</button><div id="res"></div></section>`;
    } else {
      const two = e.k === 2;
      h += `<section class="card fade"><h2>${esc(e.lv)}</h2><p class="text">${esc(e.p)}</p>
        <p class="mut">${two ? "1 daqiqa tayyorlaning (qisqa reja yozing), so'ng 1–2 daqiqa to'xtamasdan gapiring." : "Har savolga 2–3 gap bilan javob bering: javob + sabab + misol."}</p></section>
        ${two ? `<div class="timer" id="timer"><div><b>1:00</b><div class="mut">Tayyorlanish vaqti</div></div><button class="btn" id="prep">Tayyorlanish</button></div>` : ""}
        <section class="card"><h3>Ovoz bilan javob bering</h3><p class="mut">Talaffuz ham baholanadi — xuddi imtihondagidek.</p>
        <div class="rec"><button class="recbtn" id="rec" aria-label="Yozib olish"><svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12z"/></svg></button>
        <div><b id="recT">0:00</b><div class="mut" id="recS">Bosing va gapiring</div></div></div>
        <audio id="recA" controls style="display:none"></audio>
        <button class="btn pri wide" id="gradeA" style="margin-top:12px;display:none">Ovozimni baholash</button>
        <details style="margin-top:12px"><summary class="mut">Yoki javobni yozib baholatish</summary><textarea id="ans" placeholder="Javobingizni yozing..." style="min-height:140px;margin-top:8px"></textarea><div class="meta"><span id="wc">0 so'z</span><span></span></div>
        <button class="btn wide" id="grade" style="margin-top:8px">Yozma javobni baholash</button></details><div id="res"></div></section>`;
    }
    view.innerHTML = h;
    window.scrollTo(0, 0);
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
    if (aud && !local) {
      // <audio src> so'roviga Telegram kaliti qo'shilmaydi, shuning uchun audio kalit bilan yuklab olinadi
      blobOf("/api/audio/" + e.id).then(u => { if (aud.isConnected) { aud.src = u; $("#audS").remove(); } })
        .catch(() => { if (aud.isConnected) $("#audS").textContent = "Audioni yuklab bo'lmadi. Internetni tekshirib, mashqni qayta oching."; });
    }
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
      const r = await api("/api/grade", { kind: "s", id: e.id, audio: b64, mime: recBlob.type });
      S = r.state; haptic("ok"); showFb(r.fb); b.remove();
    } catch (err) { haptic("err"); toast(err.message); b.disabled = false; b.textContent = "Qayta urinish"; }
  }
  const picks = {};
  async function check() {
    const e = LISTS()[sec].find(x => x.id === sub); let s = 0;
    e.qs.forEach((q, i) => {
      const opts = q.o || (e.tfng ? TFNG : null);
      if (opts) {
        const v = picks[i]; const ok = v != null && q.a.includes(String(v)); if (ok) s++;
        document.querySelectorAll(`.opt[data-q="${i}"]`).forEach(b => { const j = b.dataset.o; b.classList.toggle("right", q.a.includes(j)); b.classList.toggle("wrong", String(v) === j && !ok); b.disabled = true; });
      } else {
        const inp = document.querySelector(`[data-qi="${i}"]`); const ok = q.a.includes(norm(inp.value)); if (ok) s++;
        inp.classList.add(ok ? "right" : "wrong"); inp.disabled = true;
        if (!ok) inp.insertAdjacentHTML("afterend", `<div class="fix">To'g'ri javob: ${esc(q.show || q.a[0])}</div>`);
      }
    });
    const n = e.qs.length; haptic(s / n >= .6 ? "ok" : "err");
    $("#check").remove();
    $("#res").innerHTML = `<div style="margin-top:14px"><span class="score">${s} / ${n}</span><p class="mut">${s / n >= .6 ? "Yaxshi natija. Xato javoblarni matndan topib, sababini yozib qo'ying." : "Xato javoblarni matndan qidirib toping. 2–3 kundan keyin shu mashqni qayta ishlang."}</p><button class="btn wide" data-back="1">Boshqa mashq</button></div>`;
    try { S = await api("/api/result", { id: e.id, sec: NM[sec], t: e.t, s, n }); hero(); } catch (err) { toast(err.message); }
  }
  async function gradeIt() {
    const e = LISTS()[sec].find(x => x.id === sub), txt = $("#ans").value, n = words(txt);
    if (sec === "W" && !S.grade) { toast(n + " so'z" + (n < e.min ? ` — kamida ${e.min} kerak` : "")); return; }
    if (n < 20) { toast("Avval kamida bir necha gap yozing."); return; }
    const b = $("#grade"); b.disabled = true; b.textContent = "Tekshirilmoqda, 20–40 soniya...";
    try {
      const r = await api("/api/grade", { kind: sec === "W" ? "w" : "s", id: e.id, text: txt });
      S = r.state; haptic("ok"); showFb(r.fb); if (sec === "W") { setDraft(e.id, ""); stopClock(); }
      b.remove();
    } catch (err) { haptic("err"); toast(err.message); b.disabled = false; b.textContent = "Qayta urinish"; }
  }

  function showFb(fb) {
    const L = a => (Array.isArray(a) ? a : []).map(x => `<li>${esc(x)}</li>`).join("");
    $("#res").innerHTML = `<div class="fb" style="margin-top:14px"><span class="score">≈ ${esc(fb.overall ?? "—")}</span>
      <p class="mut">${(fb.criteria || []).map(c => esc(c.name) + ": " + (c.band == null ? "—" : esc(c.band))).join(" · ")}</p>
      ${fb.transcript ? `<h3>Siz aytgan gaplar</h3><p class="text mut">${esc(fb.transcript)}</p>` : ""}
      <h3>Yaxshi tomonlar</h3><ul>${L(fb.strengths)}</ul>
      ${(fb.mistakes || []).length ? "<h3>Xatolar va to'g'ri varianti</h3>" + fb.mistakes.map(m => `<div class="mist">✗ ${esc(m.wrong)}<br>✓ <b>${esc(m.right)}</b><br><span class="mut">${esc(m.why)}</span></div>`).join("") : ""}
      <h3>Keyingi mashq</h3><ul>${L(fb.next)}</ul>${fb.better ? `<h3>Yaxshilangan namuna</h3><p class="text">${esc(fb.better)}</p>` : ""}
      <p class="mut">Bu taxminiy baho, rasmiy IELTS balli emas.</p></div>`;
  }

  /* ---------- So'zlar: karta + FSRS takror (jadvalni server hisoblaydi) ---------- */
  let wv = null, run = null, WL = null;
  const wl = () => WL || (WL = C.WS.flatMap(s => s.w.map((x, i) => ({ id: s.id + (i + 1), set: s.id, en: x[0], pos: x[1], uz: x[2], ex: x[3] }))));
  const learned = set => wl().filter(w => (!set || w.set === set) && S.words[w.id]).length;
  const dueIds = () => Object.entries(S.words).filter(x => x[1] <= Date.now()).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const freshIds = set => wl().filter(w => w.set === set && !S.words[w.id]).map(w => w.id);
  const curSet = () => (C.WS.find(s => freshIds(s.id).length) || {}).id;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  async function blobOf(path) {
    const r = await fetch(path, { headers: { "x-init-data": initData } });
    if (!r.ok) throw new Error("audio");
    return URL.createObjectURL(await r.blob());
  }
  const player = new Audio(), sounds = new Map();
  const sound = id => { if (!sounds.has(id)) sounds.set(id, blobOf("/api/say/" + id).catch(() => { sounds.delete(id); return null; })); return sounds.get(id); };
  async function say(id) {
    const u = local ? null : await sound(id);
    if (!run || run.ids[0] !== id) return; // boshqa so'zga o'tib bo'lingan
    if (u) { player.src = u; player.play().catch(() => {}); }
    else if (window.speechSynthesis) { const m = new SpeechSynthesisUtterance(wl().find(w => w.id === id).en); m.lang = "en-GB"; speechSynthesis.cancel(); speechSynthesis.speak(m); }
  }

  function renderWords() {
    const due = dueIds(), cs = curSet(), fr = cs ? freshIds(cs) : [], n = due.length + fr.length;
    const title = due.length ? due.length + " ta so'zni takrorlash vaqti keldi" : cs ? "Yangi to'plam: " + C.WS.find(s => s.id === cs).t : "Hamma to'plam o'tildi";
    view.innerHTML = `<button class="back" data-wback="1">← Mashqlarga qaytish</button>
      <section class="card today fade"><span class="chip">${learned()} / ${wl().length} so'z o'tildi</span><p class="task">${esc(title)}</p>
      <p class="extra">Har so'z siz unutishga yaqinlashganda qaytadi. Avval tarjimasini eslang, keyin kartani bosing.</p>
      ${n ? `<button class="btn pri wide" data-wrun="" style="margin-top:12px">Boshlash · ${n} ta so'z</button>` : ""}</section>` +
      C.WS.map(s => { const k = learned(s.id), t = s.w.length; return `<button class="card item fade" data-wrun="${s.id}"><span class="wset"><b>${esc(s.t)}</b><span class="mut">Rejadagi ${s.day}-kun</span><span class="bar${k === t ? " full" : ""}"><i style="width:${k / t * 100}%"></i></span></span><span class="badge">${k}/${t}</span></button>`; }).join("");
  }
  function startRun(set) {
    let ids = set ? freshIds(set) : [...dueIds(), ...(curSet() ? freshIds(curSet()) : [])];
    const free = !ids.length; // o'tilgan to'plam: jadvalga ta'sir qilmaydigan erkin takror
    if (free) ids = wl().filter(w => w.set === set).map(w => w.id);
    if (!ids.length) return;
    run = { ids, n: ids.length, again: new Set(), free, flip: false, busy: false }; wv = "run";
    player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="; player.play().catch(() => {}); // iOS: keyingi so'zlar o'zi eshitilishi uchun
    render(); window.scrollTo(0, 0);
  }
  function renderRun() {
    if (!run.ids.length) return renderRunEnd();
    view.innerHTML = `<button class="back" data-wback="1">← To'plamlarga qaytish</button>
      <div class="wtop"><div class="bar"><i id="wb"></i></div><span class="mut" id="wn"></span></div>
      <div class="wstage" id="ws"><button class="wcard" id="wcard"><span class="wface" id="wf"></span><span class="wface wback" id="wk"></span></button>
      <button class="wsay" id="wsay" aria-label="Talaffuzini eshitish"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/></svg></button></div>
      <div class="wgr" id="wg"><button class="btn" data-g="1">Bilmadim</button><button class="btn" data-g="2">Qiyin</button><button class="btn pri" data-g="3">Bildim</button></div>`;
    fillCard();
  }
  function fillCard() {
    const w = wl().find(x => x.id === run.ids[0]), left = run.ids.filter(x => !run.again.has(x)).length, c = $("#wcard");
    run.flip = false; c.style.transition = "none"; c.classList.remove("fl"); void c.offsetWidth; c.style.transition = "";
    $("#wg").classList.remove("on");
    $("#wb").style.width = (run.n - left) / run.n * 100 + "%";
    $("#wn").textContent = run.again.has(w.id) ? "yana bir bor" : (run.n - left + 1) + " / " + run.n;
    const at = w.ex.toLowerCase().indexOf(w.en.toLowerCase());
    $("#wf").innerHTML = `<small>${esc(w.pos)}</small><b class="${w.en.length > 13 ? "long" : ""}">${esc(w.en)}</b><span class="mut">Tarjimasini eslang va kartani bosing</span>`;
    $("#wk").innerHTML = `<small>${esc(w.en)}</small><b class="uz">${esc(w.uz)}</b><span class="wex">${at < 0 ? esc(w.ex) : esc(w.ex.slice(0, at)) + "<mark>" + esc(w.ex.slice(at, at + w.en.length)) + "</mark>" + esc(w.ex.slice(at + w.en.length))}</span>`;
    say(w.id); if (!local && run.ids[1]) sound(run.ids[1]);
  }
  function flipCard() { run.flip = !run.flip; $("#wcard").classList.toggle("fl", run.flip); $("#wg").classList.add("on"); haptic(); }
  async function gradeWord(g) {
    if (run.busy) return; run.busy = true;
    const id = run.ids.shift();
    if (!run.free && !run.again.has(id)) sendWord({ id, g });
    if (g === 1) { run.again.add(id); run.ids.push(id); }
    haptic(g === 3 ? "ok" : null);
    const st = $("#ws"), r = run, move = (a, ms, e) => st.animate(a, { duration: calm.matches ? 1 : ms, easing: e, fill: "both" }).finished.catch(() => {});
    await move([{ transform: "none", opacity: 1 }, { transform: "translate3d(-28px,0,0)", opacity: 0 }], 150, "ease-in");
    if (run !== r || !st.isConnected) return;
    if (!run.ids.length) { run.busy = false; return render(); }
    fillCard(); run.busy = false;
    move([{ transform: "translate3d(32px,0,0)", opacity: 0 }, { transform: "none", opacity: 1 }], 260, "cubic-bezier(.2,.75,.25,1)");
  }
  // Javoblar fonda, navbat bilan yuboriladi: karta almashishi internetni kutmaydi
  const outbox = []; let sending = null;
  function sendWord(x) { outbox.push(x); S.words[x.id] = Date.now() + x.g * 864e5; if (!sending) sending = flushWords().finally(() => { sending = null; }); }
  async function flushWords() {
    for (let bad = 0; outbox.length;) {
      try { const s = await api("/api/word", outbox[0]); outbox.shift(); bad = 0; if (!outbox.length) S = s; }
      catch (e) { if (++bad === 1) toast("Internet uzildi, javoblar qayta yuboriladi"); if (bad > 8) { outbox.length = 0; toast("Javoblarni saqlab bo'lmadi"); return; } await new Promise(ok => setTimeout(ok, 1500 * bad)); }
    }
  }
  function renderRunEnd() {
    const r = run, ok = r.n - r.again.size;
    const next = Math.min(...Object.values(S.words).filter(t => t > Date.now())), days = Math.max(1, Math.ceil((next - Date.now()) / 864e5)), more = dueIds().length || curSet();
    view.innerHTML = `<section class="card today fade wend"><span class="score">${ok} / ${r.n}</span><p class="task">${ok === r.n ? "Hammasi birinchi urinishda!" : "so'z birinchi urinishda esingizga tushdi"}</p>
      <p class="extra">${isFinite(next) ? "Keyingi takror: " + (days === 1 ? "ertaga" : days + " kundan keyin") + ". Bot eslatadi." : ""}</p>
      <div class="acts"><button class="btn" data-wback="1">To'plamlar</button>${more ? '<button class="btn pri" data-wrun="">Yana mashq</button>' : '<button class="btn pri" data-t="plan">Rejaga qaytish</button>'}</div></section>`;
    haptic("ok");
  }

  /* ---------- Natija ---------- */
  function renderResults() {
    let h = `<section class="card fade"><h2>Taxminiy ball</h2><p class="mut">Rasmiy IELTS balli emas. Sinov testi ballari ko'proq hisobga olinadi.</p><div class="bands">`;
    for (const k of ["L", "R", "W", "S"]) {
      const e = S.est && S.est[k];
      h += e ? `<div class="band ${e.b >= T5[k] ? "ok" : "no"}"><small>${NM[k]}</small><b>${e.b.toFixed(1)}</b><small>${e.b >= T6[k] ? "CLB 6 bor" : e.b >= T5[k] ? "CLB 5 bor" : "CLB 5 uchun " + T5[k].toFixed(1) + " kerak"}</small></div>` : `<div class="band"><small>${NM[k]}</small><b>—</b><small>ma'lumot yo'q</small></div>`;
    }
    h += `</div></section><section class="card"><h2>Sinov testi ballini qo'shish</h2><p class="mut">British Council, IDP yoki kitobdagi to'liq testdan olingan ball.</p><div class="grid4">` +
      ["L", "R", "W", "S"].map(k => `<label><span class="mut">${k}</span><select id="m${k}"><option value="">—</option>${Array.from({ length: 13 }, (_, i) => 3 + i * .5).map(v => `<option>${v}</option>`).join("")}</select></label>`).join("") +
      `</div><button class="btn pri wide" id="addMock" style="margin-top:12px">Saqlash</button></section>`;
    if (S.mocks.length) h += `<section class="card"><h2>Sinov testlari</h2>${S.mocks.slice().reverse().map(m => `<div class="hist"><span>${esc(m.d)}</span><span>${["L", "R", "W", "S"].map(k => k + " " + (m[k] ?? "—")).join(" · ")}</span></div>`).join("")}</section>`;
    h += `<section class="card"><h2>Mashqlar tarixi</h2>${S.results.length ? S.results.slice().reverse().slice(0, 20).map(r => `<div class="hist"><span>${esc(r.d)} · ${esc(r.sec)}</span><span>${r.band ? "≈ " + r.s : r.s + "/" + r.n}</span></div>`).join("") : '<p class="empty">Hali mashq ishlanmagan. Listening yoki Reading\'dan boshlang.</p>'}</section>`;
    view.innerHTML = h;
  }

  function render() {
    hero();
    document.body.classList.toggle("focus", tab === "practice" && wv === "run"); // karta mashqida sarlavha yig'iladi — baholash tugmalari ekranda ko'rinib turadi
    document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
    if (tg && tg.BackButton) { if (tab === "practice" && (sub || wv)) tg.BackButton.show(); else tg.BackButton.hide(); }
    ({ plan: renderPlan, practice: renderPractice, results: renderResults })[tab]();
  }

  document.addEventListener("click", async ev => {
    const t = ev.target.closest("button"); if (!t) return;
    if (t.dataset.t) { stopClock(); stopRec(); tab = t.dataset.t; sub = wv = run = null; haptic(); render(); window.scrollTo(0, 0); return; }
    if (t.dataset.words) { tab = "practice"; wv = "home"; sub = null; haptic(); render(); window.scrollTo(0, 0); return; }
    if (t.dataset.wrun != null) { haptic(); return startRun(t.dataset.wrun); }
    if (t.dataset.wback) { backWords(); return; }
    if (t.id === "wcard") return flipCard();
    if (t.id === "wsay") return say(run.ids[0]);
    if (t.dataset.g) return gradeWord(+t.dataset.g);
    if (t.dataset.tab) { tab = t.dataset.tab; render(); return; }
    if (t.dataset.pick != null) { pick = +t.dataset.pick; haptic(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (t.dataset.toggle) {
      const n = +t.dataset.toggle, was = !!S.done["d" + n];
      try {
        S = await api("/api/done", { n });
        if (!was) { haptic("ok"); pick = 0; const c = curDay(); toast(doneCount() >= S.days ? "Barcha 30 kun bajarildi!" : n + "-kun bajarildi. Navbatdagi: " + c + "-kun"); }
        else haptic();
        render(); window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) { toast(e.message); }
      return;
    }
    if (t.dataset.go) { pick = 0; tab = "practice"; sec = t.dataset.go; sub = null; render(); window.scrollTo(0, 0); return; }
    if (t.dataset.sec) { sec = t.dataset.sec; haptic(); render(); return; }
    if (t.dataset.ex) { sub = t.dataset.ex; for (const k in picks) delete picks[k]; haptic(); render(); return; }
    if (t.dataset.back) { stopClock(); stopRec(); sub = null; render(); return; }
    if (t.dataset.q != null && t.classList.contains("opt")) { picks[t.dataset.q] = t.dataset.o; document.querySelectorAll(`.opt[data-q="${t.dataset.q}"]`).forEach(b => b.classList.toggle("sel", b === t)); haptic(); return; }
    if (t.id === "check") { stopClock(); return check(); }
    if (t.id === "rStart") { const e = LISTS()[sec].find(x => x.id === sub); t.remove(); haptic(); return startClock(e.m, "Qolgan vaqt"); }
    if (t.id === "prep") { t.remove(); haptic(); return startClock(1, "Tayyorlanish: reja yozing"); }
    if (t.id === "rec") return toggleRec();
    if (t.id === "gradeA") return gradeAudio();
    if (t.id === "grade") return gradeIt();
    if (t.id === "addMock") {
      const b = {}; ["L", "R", "W", "S"].forEach(k => { const v = $("#m" + k).value; if (v) b[k] = +v; });
      if (!Object.keys(b).length) return toast("Kamida bitta ballni tanlang.");
      try { S = await api("/api/mock", b); haptic("ok"); toast("Saqlandi"); render(); } catch (e) { toast(e.message); }
    }
  });
  function backWords() { wv = wv === "run" ? "home" : null; run = null; player.pause(); render(); window.scrollTo(0, 0); }
  if (tg && tg.BackButton) tg.BackButton.onClick(() => { stopClock(); stopRec(); if (wv) return backWords(); sub = null; render(); });

  (async () => {
    view.innerHTML = '<p class="empty">Yuklanmoqda...</p>';
    try {
      C = await (await fetch("/content.json")).json();
      S = await api("/api/state");
      render();
    } catch (e) { view.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  })();
})();
