// GENERATED from request.html by tools/build-legacy.mjs for old Safari (iOS 12/13). Do not edit.
"use strict";
const params = new URLSearchParams(location.search);
const GIG = (params.get("g") || "").trim();
const BAND_NAMES = { two_of_us: "Two of Us", loose_ends: "Loose Ends", loose_ends_acoustic: "Loose Ends Acoustic" };
const GIG_NAME = BAND_NAMES[GIG] || GIG.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();
function setBandTitle(name) {
  const t = (name || GIG_NAME || "Two of Us \xB7 Loose Ends").trim();
  document.getElementById("title").textContent = t;
  document.title = t;
}
setBandTitle();
const DB_BASE = (() => {
  const raw = (params.get("db") || "").trim().replace(/\/+$/, "");
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(raw)) return "https://" + raw;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(raw)) return raw;
  return null;
})();
const FK_KEY = "rq_fk_" + GIG;
(() => {
  const m = /(?:^#|&)f=([A-Za-z0-9_-]{16,40})(?:&|$)/.exec(location.hash);
  if (!m) return;
  try {
    localStorage.setItem(FK_KEY, m[1]);
  } catch {
  }
  const rest = location.hash.replace(/(^#|&)f=[A-Za-z0-9_-]+/, "$1").replace(/^#&/, "#").replace(/&$/, "");
  try {
    history.replaceState(null, "", location.pathname + location.search + (rest === "#" ? "" : rest));
  } catch {
  }
})();
function friendKey() {
  try {
    return localStorage.getItem(FK_KEY) || "";
  } catch {
    return "";
  }
}
(() => {
  if (!BAND_NAMES[GIG] || !DB_BASE || !/\/request\.html$/.test(location.pathname)) return;
  const host = DB_BASE.replace(/^https:\/\//, "");
  let m = host.match(/^([a-z0-9-]+)-default-rtdb\.europe-west1\.firebasedatabase\.app$/), proj;
  if (m) proj = m[1];
  else if (m = host.match(/^([a-z0-9-]+)-default-rtdb\.firebaseio\.com$/)) proj = m[1] + ".us";
  else return;
  const q = proj === "two-of-us-live" ? "" : "?" + proj;
  try {
    history.replaceState(null, "", location.pathname.replace(/request\.html$/, "r/".concat(GIG, "/").concat(q)) + location.hash);
  } catch {
  }
})();
const POLL_MS = 15e3;
const COOLDOWN_MS = 2e4;
const MINE_KEY = "rq_mine_" + GIG;
const LAST_KEY = "rq_last_" + GIG;
const LIKES_KEY = "rq_likes_" + GIG;
let info = null, songs = [], songsV = null, pollTimer = null, failCount = 0;
const PALETTE = [
  ["rgba(61,158,140,0.82)", "rgba(34,108,96,0.72)"],
  ["rgba(70,130,180,0.82)", "rgba(38,88,140,0.72)"],
  ["rgba(130,80,168,0.82)", "rgba(88,46,128,0.72)"],
  ["rgba(48,158,108,0.82)", "rgba(26,108,70,0.72)"],
  ["rgba(80,148,190,0.82)", "rgba(44,100,148,0.72)"],
  ["rgba(168,80,108,0.82)", "rgba(120,40,70,0.72)"],
  ["rgba(58,140,160,0.82)", "rgba(30,96,116,0.72)"],
  ["rgba(110,80,176,0.82)", "rgba(68,42,136,0.72)"],
  ["rgba(46,168,128,0.82)", "rgba(24,116,84,0.72)"],
  ["rgba(88,126,176,0.82)", "rgba(50,82,138,0.72)"],
  ["rgba(176,80,90,0.82)", "rgba(130,40,52,0.72)"],
  ["rgba(60,150,148,0.82)", "rgba(32,100,98,0.72)"]
];
function esc(s) {
  return String(s != null ? s : "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function jsq(s) {
  return esc(JSON.stringify(String(s != null ? s : "")));
}
function fbKey(id) {
  return String(id).replace(/[.#$\[\]\/]/g, "_");
}
let mineNoId = [];
function readMine() {
  try {
    const v = JSON.parse(localStorage.getItem(MINE_KEY) || "null");
    const obj = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
    return { r: (v == null ? void 0 : v.r) || null, reqs: v && !Array.isArray(v) ? obj(v.reqs) : {}, texts: v && !Array.isArray(v) ? obj(v.texts) : {}, ids: mineNoId };
  } catch {
    return { r: null, reqs: {}, texts: {}, ids: mineNoId };
  }
}
function saveMine(m) {
  mineNoId = m.ids;
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify({ r: m.r, reqs: m.reqs, texts: m.texts || {} }));
  } catch {
  }
}
function mineState() {
  const m = readMine(), round = (info == null ? void 0 : info.reqRound) || null;
  if (round && m.r !== round) {
    const fresh = { r: round, reqs: {}, texts: {}, ids: [] };
    saveMine(fresh);
    return fresh;
  }
  return m;
}
function getMine() {
  const m = mineState();
  return [.../* @__PURE__ */ new Set([...m.ids, ...Object.values(m.reqs)])];
}
function addMine(songId, reqId) {
  const m = mineState();
  if (reqId) m.reqs[reqId] = songId;
  else if (!m.ids.includes(songId)) m.ids.push(songId);
  saveMine(m);
}
const MINE_CHECK_MS = 3e4;
let mineChecked = 0, mineCheckOff = false;
async function checkMine() {
  if (mineCheckOff || Date.now() - mineChecked < MINE_CHECK_MS) return;
  mineChecked = Date.now();
  const ms = mineState(), ids = [...Object.keys(ms.reqs), ...Object.keys(ms.texts)];
  if (!ids.length) return;
  let changed = false;
  for (const id of ids) {
    try {
      const r = await fetch("".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/requests/").concat(encodeURIComponent(id), ".json"), { cache: "no-store" });
      if (r.status === 401 || r.status === 403) {
        mineCheckOff = true;
        return;
      }
      if (!r.ok) continue;
      if (await r.json() === null) {
        const m = readMine();
        if (m.reqs[id] !== void 0 || m.texts[id] !== void 0) {
          delete m.reqs[id];
          delete m.texts[id];
          saveMine(m);
          changed = true;
        }
      }
    } catch {
    }
  }
  if (changed && info) render();
}
function lastSent() {
  try {
    return +localStorage.getItem(LAST_KEY) || 0;
  } catch {
    return 0;
  }
}
function setLastSent() {
  try {
    localStorage.setItem(LAST_KEY, String(Date.now()));
  } catch {
  }
}
function showState(icon, title, text) {
  document.getElementById("main").classList.add("hidden");
  const el = document.getElementById("state-msg");
  el.classList.remove("hidden");
  el.innerHTML = '<div class="big">'.concat(icon, "</div><h2>").concat(esc(title), "</h2>").concat(text ? "<p>".concat(esc(text), "</p>") : "");
}
async function getJSON(path) {
  const r = await fetch("".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/").concat(path, ".json"), { cache: "no-store" });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}
async function poll() {
  var _a;
  clearTimeout(pollTimer);
  try {
    const i = await getJSON("info");
    failCount = 0;
    if (!i) {
      info = null;
      songs = [];
      songsV = null;
      document.getElementById("end").classList.add("hidden");
      loadPoster();
      renderNow();
      renderMineSummary();
      document.getElementById("gig").classList.add("hidden");
      renderPast();
      loadPast();
    } else {
      if (i.songsV !== songsV || !songs.length) {
        const list = await getJSON("songs");
        songs = (Array.isArray(list) ? list.filter(Boolean) : Object.values(list || {})).sort((a, b) => {
          var _a2, _b;
          return ((_a2 = a.o) != null ? _a2 : 0) - ((_b = b.o) != null ? _b : 0);
        });
        songsV = i.songsV;
      }
      info = i;
      const pid = (_a = i.end) == null ? void 0 : _a.pastId;
      if (pid && !pastList().some((x) => x.id === pid) && pastForced !== pid) {
        pastForced = pid;
        loadPast(true);
      } else loadPast();
      loadPoster();
      checkMine();
      countLiveVisit(i.liveRound);
      render();
    }
  } catch {
    failCount++;
    if (!info) showState("\u{1F4E1}", "Impossibile raggiungere il servizio", "Controlla la connessione \u2014 nuovo tentativo in corso\u2026");
  }
  if (!document.hidden) pollTimer = setTimeout(poll, failCount ? Math.min(6e4, POLL_MS * (failCount + 1)) : POLL_MS);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    poll();
    countVisit();
  } else clearTimeout(pollTimer);
});
const VID_KEY = "rq_vid_" + GIG, VISIT_KEY = "rq_visit_" + GIG, VISIT_GAP_MS = 30 * 6e4;
let visitBusy = false, memVid = null;
function phoneId() {
  let vid = memVid;
  try {
    vid = localStorage.getItem(VID_KEY) || vid;
  } catch {
  }
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(vid || "")) {
    const b = crypto.getRandomValues(new Uint8Array(16));
    vid = btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    try {
      localStorage.setItem(VID_KEY, vid);
    } catch {
    }
  }
  return memVid = vid;
}
async function countVisit() {
  if (visitBusy || !DB_BASE || !GIG) return;
  let last = 0;
  try {
    last = +localStorage.getItem(VISIT_KEY) || 0;
  } catch {
  }
  if (Date.now() - last < VISIT_GAP_MS) return;
  const vid = phoneId();
  visitBusy = true;
  const url = "".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/visits/").concat(vid, ".json");
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) return;
    const cur = await r.json();
    const ts = { ".sv": "timestamp" };
    const w = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ first: cur && typeof cur.first === "number" ? cur.first : ts, last: ts, n: (cur && +cur.n || 0) + 1 })
    });
    if (w.ok) try {
      localStorage.setItem(VISIT_KEY, String(Date.now()));
    } catch {
    }
  } catch {
  } finally {
    visitBusy = false;
  }
}
const LVISIT_KEY = "rq_lvisit_" + GIG;
let lvisitBusy = false;
async function countLiveVisit(round) {
  if (lvisitBusy || !round || !DB_BASE || !GIG) return;
  let m = {};
  try {
    m = JSON.parse(localStorage.getItem(LVISIT_KEY) || "{}") || {};
  } catch {
  }
  if (m.r === round && Date.now() - (+m.last || 0) < VISIT_GAP_MS) return;
  lvisitBusy = true;
  const url = "".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/liveVisits/").concat(phoneId(), ".json");
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) return;
    const cur = await r.json();
    const ts = { ".sv": "timestamp" };
    const w = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ first: cur && typeof cur.first === "number" ? cur.first : ts, last: ts, n: (cur && +cur.n || 0) + 1 })
    });
    if (w.ok) try {
      localStorage.setItem(LVISIT_KEY, JSON.stringify({ r: round, last: Date.now() }));
    } catch {
    }
  } catch {
  } finally {
    lvisitBusy = false;
  }
}
function likeState() {
  let v = null;
  try {
    v = JSON.parse(localStorage.getItem(LIKES_KEY) || "null");
  } catch {
  }
  const round = (info == null ? void 0 : info.likeRound) || null;
  const st = { r: (v == null ? void 0 : v.r) || null, ids: Array.isArray(v == null ? void 0 : v.ids) ? v.ids : [] };
  if (round && st.r !== round) {
    st.r = round;
    st.ids = [];
    saveLikes(st);
  }
  return st;
}
function saveLikes(st) {
  try {
    localStorage.setItem(LIKES_KEY, JSON.stringify(st));
  } catch {
  }
}
function isLiked(id) {
  return likeState().ids.includes(id);
}
const likeBusy = /* @__PURE__ */ new Set();
async function toggleLike(id, ev) {
  ev == null ? void 0 : ev.stopPropagation();
  if (!info || likeBusy.has(id)) return;
  const st = likeState(), on = !st.ids.includes(id);
  st.ids = on ? [...st.ids, id] : st.ids.filter((x) => x !== id);
  saveLikes(st);
  render();
  likeBusy.add(id);
  try {
    const url = "".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/likes/").concat(encodeURIComponent(fbKey(id)), "/").concat(phoneId(), ".json");
    const r = await fetch(url, on ? { method: "PUT", headers: { "Content-Type": "application/json" }, body: "true" } : { method: "DELETE" });
    if (!r.ok) throw 0;
  } catch {
    const back = likeState();
    back.ids = on ? back.ids.filter((x) => x !== id) : [...back.ids, id];
    saveLikes(back);
    render();
  } finally {
    likeBusy.delete(id);
  }
}
function heartBtn(id) {
  const on = isLiked(id);
  return '<button class="heart'.concat(on ? " on" : "", '" onclick="toggleLike(').concat(jsq(id), ', event)" aria-pressed="').concat(on, '" aria-label="').concat(on ? "Non mi piace pi\xF9" : "Mi piace", '">').concat(on ? "\u2764" : "\u2661", "</button>");
}
function renderNow() {
  const box = document.getElementById("now");
  const n = info == null ? void 0 : info.now, cur = n == null ? void 0 : n.cur;
  const last = cur || (Array.isArray(n == null ? void 0 : n.prevs) ? n.prevs : Object.values((n == null ? void 0 : n.prevs) || {})).filter(Boolean)[0] || (n == null ? void 0 : n.prev);
  if (!last && !playedSongs().length) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  const text = last ? "<small>".concat(cur ? "Ora suoniamo" : "Abbiamo appena suonato", "</small><b>").concat(cur ? '<span class="now-eq">\u{1F3B6}</span>' : "").concat(esc(last.t), "</b>").concat(artistEl(last)) : "<b>Stasera abbiamo suonato</b>";
  box.innerHTML = '<div class="now-row '.concat(cur ? "cur" : "prev", '"><span class="now-text">').concat(text, "</span>").concat((last == null ? void 0 : last.id) ? heartBtn(last.id) : "", '<button class="heart" id="played-btn" onclick="openList(PLAYED)" aria-label="Stasera abbiamo suonato" title="Stasera abbiamo suonato">\u{1F3B6}</button></div>');
  box.classList.remove("hidden");
}
const ETA_LABEL = { played: ["Gi\xE0 suonata", "played"], soon: ["Suoneremo a breve", "soon"], later: ["Suoneremo pi\xF9 tardi", "later"] };
function renderMineSummary() {
  const box = document.getElementById("mine");
  const m = mineState();
  const ids = getMine(), texts = Object.values(m.texts || {}).filter(Boolean);
  if (!info || !ids.length && !texts.length) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  const eta = info.eta || {};
  const rows = ids.map((id) => songById(id)).filter(Boolean).map((s) => {
    const k = s.k || fbKey(s.id);
    const [label, cls] = ETA_LABEL[eta[k]] || (isPlayed(s) ? ETA_LABEL.played : ["Richiesta", "req"]);
    return '<div class="mine-row"><span class="mine-t">'.concat(esc(s.t)).concat(artistEl(s), '</span><span class="mine-st ').concat(cls, '">').concat(label, "</span></div>");
  }).concat(texts.map((t) => '<div class="mine-row"><span class="mine-t">\u{1F4AC} '.concat(esc(t), '</span><span class="mine-st req">Richiesta</span></div>')));
  if (!rows.length) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  box.innerHTML = '<div class="mine-h">Le tue richieste</div>'.concat(rows.join(""));
  box.classList.remove("hidden");
}
function artistOf(s) {
  var _a;
  return s && (s.a || ((_a = songById(s.id)) == null ? void 0 : _a.a)) || "";
}
function artistEl(s) {
  const a = artistOf(s);
  return a ? '<span class="artist">'.concat(esc(a), "</span>") : "";
}
function songById(id) {
  return songs.find((s) => s.id === id);
}
function isPlayed(s) {
  var _a;
  return !!((_a = info == null ? void 0 : info.played) == null ? void 0 : _a[s.k || fbKey(s.id)]);
}
function reqCount(s) {
  var _a;
  return +(((_a = info == null ? void 0 : info.requested) == null ? void 0 : _a[s.k || fbKey(s.id)]) || 0);
}
function groups() {
  const g = {};
  songs.forEach((s) => {
    const g0 = Array.isArray(s.g) ? s.g : Object.values(s.g || {});
    const tags = g0.length ? g0 : ["Altro"];
    tags.forEach((t) => (g[t] = g[t] || []).push(s));
  });
  return g;
}
function render() {
  document.getElementById("state-msg").classList.add("hidden");
  setBandTitle(info.title);
  if (pastBrowsing()) {
    renderPastBrowsing();
    return;
  }
  if (info.end) {
    renderEnd();
    return;
  }
  document.getElementById("end").classList.add("hidden");
  const open = info.open === true;
  renderPast();
  document.getElementById("main").classList.remove("hidden");
  renderGig();
  renderNow();
  renderMineSummary();
  const closedEl = document.getElementById("closed");
  closedEl.classList.toggle("hidden", open || !info.now && !showOpensNote());
  closedEl.textContent = info.now ? "Le richieste sono chiuse in questo momento" : "Le richieste si aprono quando iniziamo a suonare";
  const other = document.getElementById("other-btn");
  other.disabled = false;
  other.textContent = open ? "\u270E Chiedi un\u2019altra canzone o scrivici qualcosa" : "\u270E Scrivici qualcosa";
  document.querySelector("#main > .or-pick").textContent = open ? "o scegli tra" : "o metti un \u2764 alle canzoni che ti piacciono";
  const titles = currentView() === "titles";
  document.getElementById("vswitch").setAttribute("aria-checked", String(titles));
  const icos = document.querySelectorAll(".vt-ico");
  icos[0].classList.toggle("on", !titles);
  icos[1].classList.toggle("on", titles);
  document.getElementById("subtitle").textContent = !open ? "Metti un \u2764 alle canzoni che ti piacciono" : titles ? "Scegli una canzone, oppure cercala" : "Scegli un artista o un genere, oppure cerca una canzone";
  renderSearch();
  if (titles) renderTitles();
  else renderBubbles();
  if (!document.getElementById("list-sheet").classList.contains("hidden")) renderList(currentTag);
}
let posterV = null;
async function loadPoster() {
  const v = (info == null ? void 0 : info.posterV) || null, el = document.getElementById("poster");
  if (v === posterV) return;
  posterV = v;
  if (!v) {
    el.classList.add("hidden");
    el.removeAttribute("src");
    if (info) renderGig();
    return;
  }
  try {
    const p = await getJSON("poster");
    const img = p && typeof p.img === "string" && p.img.startsWith("data:image/jpeg;base64,") ? p.img : "";
    if (!img) throw 0;
    el.src = img;
    el.classList.remove("hidden");
    renderGig();
  } catch {
    posterV = null;
  }
}
function renderGig() {
  const box = document.getElementById("gig");
  if (pastBrowsing()) {
    box.classList.add("hidden");
    return;
  }
  const place = (info.gigPlace || "").trim(), at = +info.gigAt || 0;
  const poster = !document.getElementById("poster").classList.contains("hidden");
  box.classList.toggle("has-poster", poster);
  box.classList.toggle("hidden", !place && !at && !poster);
  let when = "";
  if (info.end) {
    const day = !at || new Date(at).toDateString() === (/* @__PURE__ */ new Date()).toDateString() ? "stasera" : new Date(at).toLocaleDateString(rqLocale(), { weekday: "long", day: "numeric", month: "long" });
    document.getElementById("gig-when").textContent = place ? "Abbiamo suonato a ".concat(place) : "Abbiamo suonato ".concat(day);
    document.getElementById("gig-place").textContent = "";
    return;
  }
  if (at) {
    const d = new Date(at), now = /* @__PURE__ */ new Date();
    const day = d.toDateString() === now.toDateString() ? "stasera" : d.toLocaleDateString(rqLocale(), { weekday: "long", day: "numeric", month: "long" });
    const time = d.toLocaleTimeString(rqLocale(), { hour: "2-digit", minute: "2-digit" });
    when = at > Date.now() ? "Si comincia ".concat(day, " alle ").concat(time) : "".concat(day[0].toUpperCase() + day.slice(1), " alle ").concat(time);
  }
  document.getElementById("gig-when").textContent = when || (place ? "\u{1F4CD} " + place : "");
  document.getElementById("gig-place").textContent = when && place ? "\u{1F4CD} " + place : "";
}
function twoCircleIntersect(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
  if (d > r1 + r2 || d < Math.abs(r1 - r2) || d < 1e-9) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const mx = x1 + a * dx / d, my = y1 + a * dy / d;
  return [{ x: mx + h * dy / d, y: my - h * dx / d }, { x: mx - h * dy / d, y: my + h * dx / d }];
}
function packBubbles(items, xWeight = 1, halfW = Infinity) {
  if (!items.length) return;
  items.sort((a, b) => b.r - a.r);
  items[0].x = 0;
  items[0].y = 0;
  const GAP = 6;
  for (let i = 1; i < items.length; i++) {
    const c = items[i], placed = items.slice(0, i), cands = [];
    for (const p of placed) {
      const d = p.r + c.r + GAP;
      for (let a = 0; a < 32; a++) {
        const an = a / 32 * Math.PI * 2;
        cands.push({ x: p.x + d * Math.cos(an), y: p.y + d * Math.sin(an) });
      }
    }
    for (let a = 0; a < placed.length; a++) for (let b = a + 1; b < placed.length; b++)
      cands.push(...twoCircleIntersect(placed[a].x, placed[a].y, placed[a].r + c.r + GAP, placed[b].x, placed[b].y, placed[b].r + c.r + GAP));
    let best = null, bestD = Infinity;
    for (const cand of cands) {
      let ok = true;
      if (Math.abs(cand.x) + c.r > halfW) ok = false;
      if (ok) {
        for (const p of placed) if (Math.hypot(cand.x - p.x, cand.y - p.y) < p.r + c.r + GAP - 0.5) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const d = Math.hypot(cand.x * xWeight, cand.y);
        if (d < bestD) {
          bestD = d;
          best = cand;
        }
      }
    }
    c.x = best ? best.x : i * (c.r * 2 + GAP);
    c.y = best ? best.y : 0;
  }
}
let lastBubbleSig = "";
function renderBubbles() {
  const wrap = document.getElementById("bubbles");
  const g = groups(), keys = Object.keys(g).sort();
  const sig = JSON.stringify([keys.map((k) => [k, g[k].length]), wrap.clientWidth]);
  if (sig === lastBubbleSig) return;
  lastBubbleSig = sig;
  if (!keys.length) {
    wrap.innerHTML = "";
    wrap.style.height = "";
    return;
  }
  const max = Math.max(...keys.map((k) => g[k].length));
  if ((wrap.clientWidth || window.innerWidth) < 600) {
    wrap.classList.add("chips-mode");
    wrap.style.height = "";
    wrap.innerHTML = keys.map((key, i) => ({ key, i, n: g[key].length })).sort((a, b) => b.n - a.n || a.key.localeCompare(b.key)).map((c) => {
      const [c1, c2] = PALETTE[c.i % PALETTE.length];
      const fs = (1 + 0.45 * (c.n / max)).toFixed(2);
      return '<button class="tchip" data-key="'.concat(esc(c.key), '" onclick="openList(this.dataset.key)"\n          style="font-size:').concat(fs, "rem;background:linear-gradient(160deg, ").concat(c1, ", ").concat(c2, ')">').concat(esc(c.key), "</button>");
    }).join("");
    return;
  }
  wrap.classList.remove("chips-mode");
  const W0 = wrap.clientWidth || window.innerWidth - 32;
  const minR = Math.max(58, Math.min(80, W0 * 0.17)), addR = Math.min(70, W0 * 0.12);
  const items = keys.map((key, i) => ({ key, i, count: g[key].length, r: Math.round(minR + g[key].length / max * addR) }));
  packBubbles(items, W0 < 600 ? 2.4 : 1, (W0 - 2 * 8) / 2);
  const PAD = 8;
  const minX = Math.min(...items.map((c) => c.x - c.r)), maxX = Math.max(...items.map((c) => c.x + c.r));
  const minY = Math.min(...items.map((c) => c.y - c.r)), maxY = Math.max(...items.map((c) => c.y + c.r));
  const W = wrap.clientWidth || window.innerWidth - 32;
  const scale = Math.min(1, (W - 2 * PAD) / (maxX - minX));
  const offX = PAD + Math.max(0, (W - 2 * PAD - (maxX - minX) * scale) / 2);
  wrap.style.height = Math.ceil((maxY - minY) * scale + 2 * PAD + 8) + "px";
  wrap.innerHTML = items.map((c) => {
    const [c1, c2] = PALETTE[c.i % PALETTE.length];
    const size = Math.round(c.r * 2 * scale);
    const left = Math.round(offX + (c.x - c.r - minX) * scale), top = Math.round(PAD + 8 + (c.y - c.r - minY) * scale);
    const fs = Math.max(0.95, Math.min(1.35, size / 110));
    return '<div class="bubble" data-key="'.concat(esc(c.key), '" onclick="openList(this.dataset.key)"\n      style="width:').concat(size, "px;height:").concat(size, "px;left:").concat(left, "px;top:").concat(top, "px;\n             background:radial-gradient(circle at 38% 38%, ").concat(c1, ", ").concat(c2, ");\n             --bdur:").concat((3.4 + c.i % 7 * 0.38).toFixed(2), "s;animation-delay:").concat(-(c.i * 0.41 % 4), 's">\n      <span class="bubble-name" style="font-size:').concat(fs, 'rem">').concat(esc(c.key), "</span>\n    </div>");
  }).join("");
}
let _rz;
window.addEventListener("resize", () => {
  clearTimeout(_rz);
  _rz = setTimeout(() => info && renderBubbles(), 150);
});
let currentTag = null;
function openList(tag) {
  currentTag = tag;
  renderList(tag);
  document.getElementById("list-sheet").classList.remove("hidden");
}
function renderList(tag) {
  const list = (groups()[tag] || []).slice().sort((a, b) => a.t.localeCompare(b.t));
  if (tag === PLAYED) {
    document.getElementById("list-title").textContent = "Stasera abbiamo suonato";
    document.getElementById("list-songs").innerHTML = playedSongs().map(likeRow).join("") || '<p class="hint">Ancora nessuna canzone</p>';
    return;
  }
  const mine = getMine();
  document.getElementById("list-title").textContent = tag;
  document.getElementById("list-songs").innerHTML = list.map((s) => songRow(s, mine)).join("") || '<p class="hint">Nessuna canzone qui</p>';
}
const PLAYED = "__played";
function playedSongs() {
  const at = (s) => {
    var _a;
    return +((_a = info == null ? void 0 : info.played) == null ? void 0 : _a[s.k || fbKey(s.id)]) || 0;
  };
  return songs.filter(isPlayed).sort((a, b) => at(a) - at(b));
}
function likeRow(s, i) {
  const on = isLiked(s.id);
  return '<button class="song" onclick="toggleLike('.concat(jsq(s.id), ', event)" aria-pressed="').concat(on, '"><span class="num">').concat(i + 1, '</span><span class="song-title">').concat(esc(s.t)).concat(artistEl(s), '</span><span class="heart mini').concat(on ? " on" : "", '" aria-hidden="true">').concat(on ? "\u2764" : "\u2661", "</span></button>");
}
function songRow(s, mine) {
  const tags = [];
  if (isPlayed(s)) tags.push('<span class="tag played">\u2713 Suonata</span>');
  else if (reqCount(s)) tags.push('<span class="tag req">Richiesta'.concat(reqCount(s) > 1 ? " \xD7" + reqCount(s) : "", "</span>"));
  if (mine.includes(s.id)) tags.push('<span class="tag mine">L\'hai chiesta tu</span>');
  const on = isLiked(s.id), open = (info == null ? void 0 : info.open) === true;
  const heart = open ? "" : '<span class="heart mini'.concat(on ? " on" : "", '" role="button" tabindex="0" onclick="toggleLike(').concat(jsq(s.id), ', event)" aria-pressed="').concat(on, '" aria-label="').concat(on ? "Non mi piace pi\xF9" : "Mi piace", '">').concat(on ? "\u2764" : "\u2661", "</span>");
  return '<button class="song'.concat(isPlayed(s) ? " played" : "", '" onclick="').concat(open ? "openForm(".concat(jsq(s.id), ")") : "toggleLike(".concat(jsq(s.id), ", event)"), '">\n    <span class="song-title">').concat(esc(s.t)).concat(artistEl(s), "</span>").concat(tags.join("")).concat(heart, "\n  </button>");
}
let shuffleRank = {}, shuffledAt = Date.now(), lastTouch = 0;
const SHUFFLE_MS = 15 * 6e4, IDLE_MS = 2e4;
["touchstart", "scroll", "wheel", "keydown"].forEach((ev) => addEventListener(ev, () => {
  lastTouch = Date.now();
}, { passive: true }));
function maybeReshuffle() {
  const busy = Date.now() - lastTouch < IDLE_MS || !document.getElementById("list-sheet").classList.contains("hidden") || !document.getElementById("form-sheet").classList.contains("hidden");
  if (!busy && Date.now() - shuffledAt > SHUFFLE_MS) {
    shuffleRank = {};
    shuffledAt = Date.now();
  }
}
let userView = (() => {
  try {
    return sessionStorage.getItem("rq_view_" + GIG);
  } catch {
    return null;
  }
})();
function currentView() {
  return userView || "titles";
}
function setUserView(v) {
  userView = v;
  try {
    sessionStorage.setItem("rq_view_" + GIG, v);
  } catch {
  }
  lastBubbleSig = null;
  render();
}
function renderTitles() {
  maybeReshuffle();
  songs.forEach((s) => {
    if (!(s.id in shuffleRank)) shuffleRank[s.id] = Math.random();
  });
  const mine = getMine();
  document.getElementById("all-titles").innerHTML = [...songs].sort((a, b) => shuffleRank[a.id] - shuffleRank[b.id]).map((s) => songRow(s, mine)).join("");
}
function renderSearch() {
  const q = (document.getElementById("song-search").value || "").trim().toLowerCase();
  const res = document.getElementById("search-results");
  const titles = currentView() === "titles";
  document.getElementById("bubbles").classList.toggle("hidden", !!q || titles);
  document.getElementById("all-titles").classList.toggle("hidden", !!q || !titles);
  res.classList.toggle("hidden", !q);
  if (!q) return;
  const tagsOf = (s) => Array.isArray(s.g) ? s.g : Object.values(s.g || {});
  const list = songs.filter((s) => s.t.toLowerCase().includes(q) || tagsOf(s).some((t) => String(t).toLowerCase().includes(q))).sort((a, b) => a.t.localeCompare(b.t));
  const mine = getMine();
  res.innerHTML = list.map((s) => songRow(s, mine)).join("") || '<p class="hint">Nessuna canzone trovata \u2014 prova con \u201CChiedi un\u2019altra canzone o scrivici qualcosa\u201D in alto</p>';
}
function closeSheet(id) {
  document.getElementById(id).classList.add("hidden");
}
let formSongId = null;
function openForm(songId) {
  if (!info) return;
  formSongId = songId;
  closeSheet("list-sheet");
  const s = songId ? songById(songId) : null;
  const body = document.getElementById("form-body");
  if (info.open !== true && songId) {
    body.innerHTML = '<div class="thanks"><div class="big">\u{1F512}</div><h2>Richieste chiuse</h2><p>La band non accetta richieste in questo momento.</p>\n      <button class="btn btn-secondary btn-wide" onclick="closeSheet(\'form-sheet\')">OK</button></div>';
  } else {
    body.innerHTML = '\n      <div class="sheet-head"><h2>'.concat(s ? esc(s.t) + artistEl(s) : info.open !== true ? "Scrivici qualcosa" : "Un\u2019altra canzone o due parole per noi", '</h2><button class="x" onclick="closeSheet(\'form-sheet\')" aria-label="Chiudi">\xD7</button></div>\n      ').concat(s && isPlayed(s) ? '<p class="hint" style="text-align:left;margin-bottom:10px">Gi\xE0 suonata stasera \u2014 puoi comunque richiederla di nuovo.</p>' : "", "\n      ").concat(s ? "" : '<div class="fg"><label>'.concat(info.open !== true ? "Un commento, un saluto, una dedica\u2026" : "Una canzone che non \xE8 in lista, un commento, un saluto\u2026", '</label><textarea class="fi" id="rq-text" maxlength="200" placeholder="').concat(info.open !== true ? "es. Non vediamo l\u2019ora!" : "es. Harvest Moon \u2013 Neil Young, oppure: bellissima serata!", '"></textarea></div>'), '\n      <div class="fg"><label>Il tuo nome (facoltativo)</label><input class="fi" id="rq-name" maxlength="40" autocomplete="given-name" value="').concat(esc(savedName()), '"></div>\n      ').concat(s ? '<div class="fg"><label>Messaggio per la band (facoltativo)</label><textarea class="fi" id="rq-msg" maxlength="200" placeholder="Una dedica, un compleanno\u2026"></textarea></div>' : "", '\n      <p class="hint loc-hint">\u{1F4CD} Al momento dell\u2019invio il telefono pu\xF2 chiederti la posizione: serve solo a far sapere alla band che sei in sala. Puoi anche rifiutare.</p>\n      <div class="form-err" id="rq-err"></div>\n      <button class="btn btn-primary btn-wide" id="rq-send" onclick="sendRequest()">').concat(s ? "Invia richiesta" : "Invia", "</button>");
  }
  document.getElementById("form-sheet").classList.remove("hidden");
  setTimeout(() => {
    var _a;
    return (_a = document.getElementById(s ? "rq-name" : "rq-text")) == null ? void 0 : _a.focus();
  }, 50);
}
const NAME_KEY = "rq_name";
function savedName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}
function saveName(n) {
  try {
    n ? localStorage.setItem(NAME_KEY, n) : localStorage.removeItem(NAME_KEY);
  } catch {
  }
}
function getLoc() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    const done = (v) => {
      clearTimeout(t);
      resolve(v);
    };
    const t = setTimeout(() => resolve(null), 1e4);
    navigator.geolocation.getCurrentPosition(
      (p) => done({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy || 0) }),
      () => done(null),
      { enableHighAccuracy: false, timeout: 8e3, maximumAge: 3e5 }
    );
  });
}
async function sendRequest() {
  var _a, _b;
  const err = document.getElementById("rq-err");
  const btn = document.getElementById("rq-send");
  const text = formSongId ? "" : (document.getElementById("rq-text").value || "").trim().slice(0, 200);
  const name = (document.getElementById("rq-name").value || "").trim().slice(0, 40);
  const msg = formSongId ? (document.getElementById("rq-msg").value || "").trim().slice(0, 200) : "";
  if (!formSongId && !text) {
    err.textContent = "Scrivi una canzone o un messaggio";
    return;
  }
  const wait = COOLDOWN_MS - (Date.now() - lastSent());
  if (wait > 0) {
    err.textContent = "Un attimo \u2014 puoi inviarne un'altra tra ".concat(Math.ceil(wait / 1e3), " s");
    return;
  }
  const body = { at: { ".sv": "timestamp" } };
  if (formSongId) body.songId = formSongId;
  else body.text = text;
  if (name) body.name = name;
  if (msg) body.msg = msg;
  const fk = friendKey();
  if (fk) body.fk = fk;
  saveName(name);
  btn.disabled = true;
  err.textContent = "";
  const label = btn.textContent;
  btn.textContent = "Invio\u2026";
  const loc = await getLoc();
  if (loc) body.loc = loc;
  const post = (b) => fetch("".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/requests.json"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b)
  });
  let reqId = null;
  try {
    let r = await post(body);
    if (!r.ok && body.fk) {
      delete body.fk;
      r = await post(body);
      if (r.ok) try {
        localStorage.removeItem(FK_KEY);
      } catch {
      }
    }
    if (!r.ok && body.loc) {
      delete body.loc;
      r = await post(body);
    }
    if (!r.ok && body.text && body.text.length > 100) {
      body.msg = body.text;
      body.text = body.text.slice(0, 100);
      r = await post(body);
    }
    if (r.status === 401 || r.status === 403) {
      err.textContent = "Le richieste sono chiuse in questo momento";
      btn.disabled = false;
      btn.textContent = label;
      poll();
      return;
    }
    if (!r.ok) throw new Error();
    reqId = ((_a = await r.json().catch(() => null)) == null ? void 0 : _a.name) || null;
  } catch {
    err.textContent = "Invio non riuscito \u2014 controlla la connessione e riprova";
    btn.disabled = false;
    btn.textContent = label;
    return;
  }
  setLastSent();
  if (!formSongId && reqId && (info == null ? void 0 : info.open) === true) {
    const m = mineState();
    m.texts[reqId] = String(((_b = document.getElementById("rq-text")) == null ? void 0 : _b.value) || "").trim().slice(0, 80);
    saveMine(m);
  }
  if (formSongId) {
    addMine(formSongId, reqId);
    const s = songById(formSongId);
    if (s && info) {
      info.requested = info.requested || {};
      const k = s.k || fbKey(s.id);
      info.requested[k] = (+info.requested[k] || 0) + 1;
      render();
    }
  }
  document.getElementById("form-body").innerHTML = formSongId ? '<div class="thanks"><div class="big">\u{1F64C}</div><h2>Richiesta inviata!</h2>\n    <p>Grazie \u2014 la band la vede gi\xE0. Niente promesse, ma faremo del nostro meglio.</p>\n    <button class="btn btn-primary btn-wide" onclick="closeSheet(\'form-sheet\')">Torna alle canzoni</button></div>' : '<div class="thanks"><div class="big">\u{1F64C}</div><h2>Inviato!</h2>\n    <p>Grazie \u2014 la band lo vede gi\xE0.</p>\n    <button class="btn btn-primary btn-wide" onclick="closeSheet(\'form-sheet\')">Torna alle canzoni</button></div>';
}
const PAST_MS = 5 * 6e4, PLIKES_KEY = "rq_plikes_" + GIG;
let past = null, pastAt = 0, pastBusy = false;
const pastPosters = {};
async function loadPast(force) {
  if (pastBusy || !force && past && Date.now() - pastAt < PAST_MS) return;
  pastBusy = true;
  try {
    past = await getJSON("past") || {};
    pastAt = Date.now();
  } catch {
    if (!past) past = {};
  } finally {
    pastBusy = false;
  }
  if (!info) renderPast();
  else render();
}
function showOpensNote() {
  var _a;
  return !!past && !((_a = past._opts) == null ? void 0 : _a.hideOpensNote);
}
function pastList() {
  return Object.entries(past || {}).filter(([, g]) => g && g.at).map(([id, g]) => ({ id, ...g, songs: (Array.isArray(g.songs) ? g.songs : Object.values(g.songs || {})).filter(Boolean) })).sort((a, b) => b.at - a.at);
}
function pastDate(at) {
  const d = new Date(at);
  const s = d.toLocaleDateString(rqLocale(), { weekday: "long", day: "numeric", month: "long", ...d.getFullYear() !== (/* @__PURE__ */ new Date()).getFullYear() ? { year: "numeric" } : {} });
  return s[0].toUpperCase() + s.slice(1);
}
async function loadPastPoster(g) {
  const p = pastPosters[g.id];
  if (!g.posterV || p && p.v === g.posterV) return;
  pastPosters[g.id] = { v: g.posterV, img: "" };
  try {
    const j = await getJSON("pastPoster/" + encodeURIComponent(g.id));
    const img = j && typeof j.img === "string" && j.img.startsWith("data:image/jpeg;base64,") ? j.img : "";
    if (!img) throw 0;
    pastPosters[g.id].img = img;
    document.querySelectorAll('[data-poster="'.concat(CSS.escape(g.id), '"]')).forEach((el) => {
      el.innerHTML = '<img src="'.concat(img, '" alt="">');
      el.classList.add("img");
    });
  } catch {
    delete pastPosters[g.id];
  }
}
function pastSub(g) {
  return !g.hideSongs && g.songs.length ? "".concat(g.songs.length, " ").concat(g.songs.length === 1 ? "canzone" : "canzoni") : "";
}
function pastThumb(g) {
  var _a;
  const img = (_a = pastPosters[g.id]) == null ? void 0 : _a.img;
  return '<span class="th'.concat(img ? " img" : "", '" data-poster="').concat(esc(g.id), '">').concat(img ? '<img src="'.concat(img, '" alt="">') : "\u{1F3A4}", "</span>");
}
function pastSel() {
  const m = /^#serat[ae]=(.+)$/.exec(location.hash);
  return m ? decodeURIComponent(m[1]) : null;
}
function pastBrowsing() {
  return !!info && !endHandedOver() && /^#serate(=|$)/.test(location.hash) && pastList().length > 0;
}
function renderPastBrowsing() {
  ["end", "gig", "now", "mine"].forEach((id) => document.getElementById(id).classList.add("hidden"));
  closeSheet("list-sheet");
  renderPast();
}
function renderPastLink() {
  document.getElementById("past-link").classList.toggle("hidden", !info || !!endHandedOver() || pastBrowsing() || !pastList().length);
}
function pLikes() {
  try {
    return JSON.parse(localStorage.getItem(PLIKES_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function pLiked(id, sid) {
  return (pLikes()[id] || []).includes(sid);
}
const pLikeBusy = /* @__PURE__ */ new Set();
async function togglePastLike(id, sid) {
  const key = id + "|" + sid;
  if (pLikeBusy.has(key)) return;
  const set = (list) => {
    const all = pLikes();
    all[id] = list;
    if (!list.length) delete all[id];
    try {
      localStorage.setItem(PLIKES_KEY, JSON.stringify(all));
    } catch {
    }
  };
  const cur = pLikes()[id] || [], on = !cur.includes(sid);
  set(on ? [...cur, sid] : cur.filter((x) => x !== sid));
  renderPast();
  pLikeBusy.add(key);
  try {
    const url = "".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/pastLikes/").concat(encodeURIComponent(id), "/").concat(encodeURIComponent(fbKey(sid)), "/").concat(phoneId(), ".json");
    const r = await fetch(url, on ? { method: "PUT", headers: { "Content-Type": "application/json" }, body: "true" } : { method: "DELETE" });
    if (!r.ok) throw 0;
  } catch {
    const back = pLikes()[id] || [];
    set(on ? back.filter((x) => x !== sid) : [...back, sid]);
    renderPast();
  } finally {
    pLikeBusy.delete(key);
  }
}
function renderPast() {
  const box = document.getElementById("past");
  const list = pastList();
  const browsing = pastBrowsing();
  const off = !info || !!endHandedOver() || browsing;
  renderPastLink();
  if (!off) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  document.getElementById("state-msg").classList.add("hidden");
  document.getElementById("main").classList.add("hidden");
  box.classList.remove("hidden");
  if (list.length) {
    const band = list[0].band || "";
    setBandTitle(band);
  }
  const sel = pastSel(), g = sel && list.find((x) => x.id === sel);
  if (!g) {
    document.getElementById("subtitle").textContent = "Le nostre ultime serate";
    const offText = !showOpensNote() ? list.length ? "Guarda cosa abbiamo suonato!" : "" : "Le richieste si aprono quando suoniamo." + (list.length ? " Intanto guarda cosa abbiamo suonato!" : "");
    box.innerHTML = (browsing ? '<button class="back" onclick="location.hash=\'\'">\u2039 Indietro</button>' : '<div class="off"><div class="big">\u{1F319}</div><h2>Nessuna serata in corso</h2>'.concat(offText ? "<p>".concat(offText, "</p>") : "", '</div>\n        <button class="btn btn-secondary btn-wide" id="general-note-btn" onclick="openPastForm(null)">\u270E Scrivici qualcosa</button>')) + (list.length ? '\n      <div class="sec-h">Serate passate</div>\n      '.concat(list.map((x) => '<button class="pg" onclick="location.hash='.concat(jsq((browsing ? "serate=" : "serata=") + encodeURIComponent(x.id)), '">').concat(pastThumb(x), '\n        <span class="tx">').concat(x.name ? "<b>".concat(esc(x.name), "</b><span>").concat(esc(pastDate(x.at)), "</span>") : "<b>".concat(esc(pastDate(x.at)), "</b>"), "<small>").concat(pastSub(x), '</small></span><span class="chev">\u203A</span></button>')).join("")) : "");
    list.forEach(loadPastPoster);
    return;
  }
  const showSongs = !g.hideSongs && g.songs.length;
  document.getElementById("subtitle").textContent = showSongs ? "Metti un \u2764 alle canzoni che ti sono piaciute" : "Com\u2019\xE8 andata? Scrivici qualcosa";
  box.innerHTML = '<button class="back" onclick="location.hash=\''.concat(browsing ? "serate" : "", '\'">\u2039 Serate passate</button>\n    <div class="gig past-gig">').concat(pastThumb(g), '<span class="gig-text">').concat(g.name ? "<b>".concat(esc(g.name), "</b><span>").concat(esc(pastDate(g.at)), "</span>") : "<b>".concat(esc(pastDate(g.at)), "</b>")).concat(showSongs ? '<span class="dim">'.concat(g.songs.length, " ").concat(g.songs.length === 1 ? "canzone suonata" : "canzoni suonate", "</span>") : "", '</span></div>\n    <button class="btn btn-secondary btn-wide" id="past-note-btn" onclick="openPastForm(').concat(jsq(g.id), ')">\u270E Com\u2019\xE8 andata? Scrivici qualcosa</button>\n    ').concat(showSongs ? '<p class="or-pick">o metti un \u2764 alle canzoni che ti sono piaciute</p>' : "", "\n    ").concat((showSongs ? g.songs : []).map((s, i) => {
    const on = pLiked(g.id, s.id);
    return '<button class="song" onclick="togglePastLike('.concat(jsq(g.id), ", ").concat(jsq(s.id), ')" aria-pressed="').concat(on, '"><span class="num">').concat(i + 1, '</span><span class="song-title">').concat(esc(s.t), '</span><span class="heart mini').concat(on ? " on" : "", '" aria-hidden="true">').concat(on ? "\u2764" : "\u2661", "</span></button>");
  }).join(""));
  loadPastPoster(g);
}
const END_FORM = "__end";
let pastForced = null, endHanded = null;
function endHandedOver() {
  var _a;
  const id = (_a = info == null ? void 0 : info.end) == null ? void 0 : _a.pastId;
  return id && pastList().some((x) => x.id === id) ? id : null;
}
function renderEnd() {
  document.getElementById("main").classList.add("hidden");
  document.getElementById("now").classList.add("hidden");
  document.getElementById("mine").classList.add("hidden");
  closeSheet("list-sheet");
  const pid = endHandedOver();
  if (pid) {
    document.getElementById("end").classList.add("hidden");
    if (endHanded !== pid) {
      endHanded = pid;
      const all = pLikes();
      if (!all[pid]) {
        const g = pastList().find((x) => x.id === pid), mine = likeState().ids.filter((sid) => g.songs.some((s) => s.id === sid));
        if (mine.length) {
          all[pid] = mine;
          try {
            localStorage.setItem(PLIKES_KEY, JSON.stringify(all));
          } catch {
          }
        }
      }
      if (!pastSel()) history.replaceState(null, "", location.pathname + location.search + "#serata=" + encodeURIComponent(pid));
    }
    if (pastSel()) document.getElementById("gig").classList.add("hidden");
    else renderGig();
    renderPast();
    return;
  }
  document.getElementById("end").classList.remove("hidden");
  renderPastLink();
  renderGig();
  const songs2 = (Array.isArray(info.end.songs) ? info.end.songs : Object.values(info.end.songs || {})).filter((s) => s && s.id);
  document.getElementById("subtitle").textContent = songs2.length ? "Metti un \u2764 alle canzoni che ti sono piaciute" : "Com\u2019\xE8 andata? Scrivici qualcosa";
  const box = document.getElementById("past");
  box.classList.remove("hidden");
  box.innerHTML = '<button class="btn btn-secondary btn-wide" id="end-note-btn" onclick="openPastForm(END_FORM)">\u270E Com\u2019\xE8 andata? Scrivici qualcosa</button>\n    '.concat(songs2.length ? '<p class="or-pick">o metti un \u2764 alle canzoni che ti sono piaciute</p><div class="sec-h">Stasera abbiamo suonato</div>' : "", "\n    ").concat(songs2.map(likeRow).join(""));
}
addEventListener("hashchange", () => {
  if (!info) renderPast();
  else render();
  scrollTo(0, 0);
});
let pastFormId = null;
function openPastForm(id) {
  const g = id === END_FORM ? { at: 0 } : id ? pastList().find((x) => x.id === id) : { at: 0 };
  if (!g) return;
  pastFormId = id;
  document.getElementById("form-body").innerHTML = '\n    <div class="sheet-head"><h2>Scrivici qualcosa</h2><button class="x" onclick="closeSheet(\'form-sheet\')" aria-label="Chiudi">\xD7</button></div>\n    '.concat(id && id !== END_FORM ? '<p class="hint" style="margin:-4px 0 12px">'.concat(esc(pastDate(g.at)), "</p>") : "", '\n    <div class="fg"><label>Un commento, un saluto, una canzone per la prossima volta\u2026</label><textarea class="fi" id="pn-text" maxlength="200" placeholder="es. Bellissima serata!"></textarea></div>\n    <div class="fg"><label>Il tuo nome (facoltativo)</label><input class="fi" id="pn-name" maxlength="40" autocomplete="given-name" value="').concat(esc(savedName()), '"></div>\n    <div class="form-err" id="pn-err"></div>\n    <button class="btn btn-primary btn-wide" id="pn-send" onclick="sendPastNote()">Invia</button>');
  document.getElementById("form-sheet").classList.remove("hidden");
  setTimeout(() => {
    var _a;
    return (_a = document.getElementById("pn-text")) == null ? void 0 : _a.focus();
  }, 50);
}
async function sendPastNote() {
  const err = document.getElementById("pn-err"), btn = document.getElementById("pn-send");
  const text = (document.getElementById("pn-text").value || "").trim().slice(0, 200);
  const name = (document.getElementById("pn-name").value || "").trim().slice(0, 40);
  if (!text) {
    err.textContent = "Scrivi qualcosa";
    return;
  }
  const wait = COOLDOWN_MS - (Date.now() - lastSent());
  if (wait > 0) {
    err.textContent = "Un attimo \u2014 puoi scrivere di nuovo tra ".concat(Math.ceil(wait / 1e3), " s");
    return;
  }
  const body = { text, at: { ".sv": "timestamp" } };
  if (name) body.name = name;
  saveName(name);
  btn.disabled = true;
  err.textContent = "";
  btn.textContent = "Invio\u2026";
  try {
    const node = pastFormId === END_FORM ? "requests" : pastFormId ? "pastNotes/" + encodeURIComponent(pastFormId) : "notes";
    const post = (b) => fetch("".concat(DB_BASE, "/gigs/").concat(encodeURIComponent(GIG), "/").concat(node, ".json"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b)
    });
    let r = await post(body);
    if (!r.ok && node === "requests" && text.length > 100) r = await post({ ...body, text: text.slice(0, 100), msg: text });
    if (!r.ok) throw 0;
  } catch {
    err.textContent = "Invio non riuscito \u2014 controlla la connessione e riprova";
    btn.disabled = false;
    btn.textContent = "Invia";
    return;
  }
  setLastSent();
  document.getElementById("form-body").innerHTML = '<div class="thanks"><div class="big">\u{1F64C}</div><h2>Grazie!</h2>\n    <p>La band lo legger\xE0 presto.</p>\n    <button class="btn btn-primary btn-wide" onclick="closeSheet(\'form-sheet\')">'.concat(pastFormId && pastFormId !== END_FORM ? "Torna alla serata" : "Chiudi", "</button></div>");
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeSheet("form-sheet");
    closeSheet("list-sheet");
  }
});
const LANG_KEY = "rq_lang";
let rqLang = (() => {
  try {
    return localStorage.getItem(LANG_KEY) === "en" ? "en" : "it";
  } catch {
    return "it";
  }
})();
function rqLocale() {
  return rqLang === "en" ? "en-GB" : "it-IT";
}
const RQ_EN = {
  "Richieste": "Requests",
  "Scegli un artista o un genere, oppure cerca una canzone": "Pick an artist or a genre, or search for a song",
  "Scegli una canzone, oppure cercala": "Pick a song, or search for it",
  "Metti un \u2764 alle canzoni che ti piacciono": "Give a \u2764 to the songs you like",
  "Metti un \u2764 alle canzoni che ti sono piaciute": "Give a \u2764 to the songs you liked",
  "\xC8 tutto per stasera, grazie!": "That's all for tonight, thank you!",
  "Speriamo ti sia piaciuta la serata": "We hope you enjoyed the night",
  "Caricamento\u2026": "Loading\u2026",
  "Le richieste sono chiuse in questo momento \u2014 puoi comunque dare un'occhiata": "Requests are closed right now \u2014 you can still have a look",
  "Le richieste sono chiuse in questo momento": "Requests are closed right now",
  "Le richieste si aprono quando iniziamo a suonare": "Requests open when we start playing",
  "\u270E Chiedi un\u2019altra canzone o scrivici qualcosa": "\u270E Ask for another song or write to us",
  "\u270E Scrivici qualcosa": "\u270E Write to us",
  "Scrivici qualcosa": "Write to us",
  "o scegli tra": "or pick from",
  "o metti un \u2764 alle canzoni che ti piacciono": "or give a \u2764 to the songs you like",
  "o metti un \u2764 alle canzoni che ti sono piaciute": "or give a \u2764 to the songs you liked",
  "Mostra tutte le canzoni": "Show all the songs",
  "Cerca una canzone\u2026": "Search for a song\u2026",
  "Chiudi": "Close",
  "Nessuna serata in corso": "Nothing on right now",
  "Impossibile raggiungere il servizio": "Can't reach the service",
  "Controlla la connessione \u2014 nuovo tentativo in corso\u2026": "Check your connection \u2014 trying again\u2026",
  "Mi piace": "Like",
  "Non mi piace pi\xF9": "Unlike",
  "Ora suoniamo": "Now playing",
  "Abbiamo appena suonato": "We just played",
  "Gi\xE0 suonata": "Already played",
  "Suoneremo a breve": "We'll play it soon",
  "Suoneremo pi\xF9 tardi": "We'll play it later",
  "Richiesta": "Requested",
  "Richiesta \xD7{}": "Requested \xD7{}",
  "Le tue richieste": "Your requests",
  "Altro": "Other",
  "L'hai chiesta tu": "You asked for it",
  "stasera": "tonight",
  "Stasera": "Tonight",
  "Si comincia {} alle {}": "Starts {} at {}",
  "{} alle {}": "{} at {}",
  "Abbiamo suonato a {}": "We played at {}",
  "Abbiamo suonato {}": "We played {}",
  "Nessuna canzone qui": "No songs here",
  "\u2713 Suonata": "\u2713 Played",
  "Nessuna canzone trovata \u2014 prova con \u201CChiedi un\u2019altra canzone o scrivici qualcosa\u201D in alto": "No song found \u2014 try \u201CAsk for another song or write to us\u201D at the top",
  "Richieste chiuse": "Requests closed",
  "La band non accetta richieste in questo momento.": "The band isn't taking requests right now.",
  "Un\u2019altra canzone o due parole per noi": "Another song or a few words for us",
  "Gi\xE0 suonata stasera \u2014 puoi comunque richiederla di nuovo.": "Already played tonight \u2014 you can still ask for it again.",
  "Un commento, un saluto, una dedica\u2026": "A comment, a hello, a dedication\u2026",
  "Una canzone che non \xE8 in lista, un commento, un saluto\u2026": "A song that isn't on the list, a comment, a hello\u2026",
  "Il tuo nome (facoltativo)": "Your name (optional)",
  "Messaggio per la band (facoltativo)": "Message for the band (optional)",
  "Una dedica, un compleanno\u2026": "A dedication, a birthday\u2026",
  "\u{1F4CD} Al momento dell\u2019invio il telefono pu\xF2 chiederti la posizione: serve solo a far sapere alla band che sei in sala. Puoi anche rifiutare.": "\u{1F4CD} When you send, the phone may ask for your location: it only tells the band you're in the room. You can say no.",
  "Invia richiesta": "Send request",
  "Invia": "Send",
  "Invio\u2026": "Sending\u2026",
  "Scrivi una canzone o un messaggio": "Write a song or a message",
  "Un attimo \u2014 puoi inviarne un'altra tra {} s": "Just a moment \u2014 you can send another in {} s",
  "Un attimo \u2014 puoi scrivere di nuovo tra {} s": "Just a moment \u2014 you can write again in {} s",
  "Invio non riuscito \u2014 controlla la connessione e riprova": "Couldn't send \u2014 check your connection and try again",
  "Richiesta inviata!": "Request sent!",
  "Grazie \u2014 la band la vede gi\xE0. Niente promesse, ma faremo del nostro meglio.": "Thanks \u2014 the band can already see it. No promises, but we'll do our best.",
  "Torna alle canzoni": "Back to the songs",
  "Inviato!": "Sent!",
  "Grazie \u2014 la band lo vede gi\xE0.": "Thanks \u2014 the band can already see it.",
  "Le nostre ultime serate": "Our latest nights",
  "Le richieste si aprono quando suoniamo.": "Requests open when we play.",
  "Le richieste si aprono quando suoniamo. Intanto guarda cosa abbiamo suonato!": "Requests open when we play. Meanwhile, see what we played!",
  "Guarda cosa abbiamo suonato!": "See what we played!",
  "Serate passate": "Past nights",
  "Guarda cosa abbiamo suonato": "See what we played",
  "\u2039 Indietro": "\u2039 Back",
  "\u2039 Serate passate": "\u2039 Past nights",
  "1 canzone suonata": "1 song played",
  "1 canzone": "1 song",
  "{} canzoni suonate": "{} songs played",
  "{} canzoni": "{} songs",
  "Com\u2019\xE8 andata? Scrivici qualcosa": "How was it? Write to us",
  "\u270E Com\u2019\xE8 andata? Scrivici qualcosa": "\u270E How was it? Write to us",
  "Stasera abbiamo suonato": "Tonight we played",
  "Ancora nessuna canzone": "No songs yet",
  "Un commento, un saluto, una canzone per la prossima volta\u2026": "A comment, a hello, a song for next time\u2026",
  "es. Bellissima serata!": "e.g. Great night!",
  "Scrivi qualcosa": "Write something",
  "Grazie!": "Thank you!",
  "La band lo legger\xE0 presto.": "The band will read it soon.",
  "Torna alla serata": "Back to the night",
  "Link incompleto": "Incomplete link",
  "Scansiona di nuovo il codice QR, o chiedi il link alla band.": "Scan the QR code again, or ask the band for the link.",
  "Lingua": "Language"
};
const RQ_EXACT = /* @__PURE__ */ new Map(), RQ_PAT = [];
for (const [k, v] of Object.entries(RQ_EN)) {
  if (!k.includes("{}")) {
    RQ_EXACT.set(k, v);
    continue;
  }
  const parts = k.split("{}");
  RQ_PAT.push({ pre: parts[0], v, re: new RegExp("^" + parts.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\s\\S]*?)") + "$") });
}
RQ_PAT.sort((a, b) => b.pre.length - a.pre.length);
function rqTr(text) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text), k = m[2].replace(/\s+/g, " ");
  if (!k) return null;
  let v = RQ_EXACT.get(k);
  if (v == null) for (const p of RQ_PAT) {
    if (p.pre && !k.startsWith(p.pre)) continue;
    const r = p.re.exec(k);
    if (!r) continue;
    let i = 0;
    v = p.v.replace(/\{\}/g, () => {
      var _a;
      const x = r[++i] || "";
      return (_a = rqTr(x)) != null ? _a : x;
    });
    break;
  }
  return v == null ? null : m[1] + v + m[3];
}
const RQ_SKIP = "script,style,textarea,input,#title,.lang-sw";
const RQ_ATTRS = ["title", "placeholder", "aria-label"];
const rqOrig = /* @__PURE__ */ new WeakMap();
let rqObs = null;
function rqText(n) {
  const el = n.parentElement;
  if (!el || el.closest(RQ_SKIP)) return;
  const o = rqOrig.get(n);
  if (o && o.en === n.data) return;
  const t = rqTr(n.data);
  if (t == null || t === n.data) {
    if (o) rqOrig.delete(n);
    return;
  }
  rqOrig.set(n, { it: n.data, en: t });
  n.data = t;
}
function rqAttrs(el) {
  for (const a of RQ_ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const v = el.getAttribute(a), o = rqOrig.get(el) || {};
    if (o[a] && o[a].en === v) continue;
    const t = rqTr(v);
    if (t == null || t === v) continue;
    o[a] = { it: v, en: t };
    rqOrig.set(el, o);
    el.setAttribute(a, t);
  }
}
function rqTree(root) {
  if (root.nodeType === 3) return rqText(root);
  if (root.nodeType !== 1) return;
  rqAttrs(root);
  const w = document.createTreeWalker(root, 5);
  let n;
  while (n = w.nextNode()) n.nodeType === 3 ? rqText(n) : rqAttrs(n);
}
function setLang(lang, init) {
  rqLang = lang === "en" ? "en" : "it";
  try {
    localStorage.setItem(LANG_KEY, rqLang);
  } catch {
  }
  document.documentElement.lang = rqLang;
  document.querySelectorAll(".lang-sw button").forEach((b) => b.classList.toggle("on", b.dataset.l === rqLang));
  if (rqLang === "en") {
    rqTree(document.body);
    if (!rqObs) {
      rqObs = new MutationObserver((ms) => {
        for (const m of ms) {
          if (m.type === "characterData") rqText(m.target);
          else if (m.type === "attributes") rqAttrs(m.target);
          else m.addedNodes.forEach(rqTree);
        }
      });
      rqObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: RQ_ATTRS });
    }
  } else {
    if (rqObs) {
      rqObs.disconnect();
      rqObs = null;
    }
    const w = document.createTreeWalker(document.body, 5);
    let n;
    while (n = w.nextNode()) {
      const o = rqOrig.get(n);
      if (!o) continue;
      if (n.nodeType === 3) {
        if (n.data === o.en) n.data = o.it;
      } else for (const a of RQ_ATTRS) if (o[a] && n.getAttribute(a) === o[a].en) n.setAttribute(a, o[a].it);
      rqOrig.delete(n);
    }
  }
  if (!init) try {
    if (pastBrowsing()) renderPast();
    else if (info) renderGig();
    else if (!document.getElementById("past").classList.contains("hidden")) renderPast();
  } catch {
  }
}
setLang(rqLang, true);
if (!DB_BASE || !GIG) showState("\u{1F914}", "Link incompleto", "Scansiona di nuovo il codice QR, o chiedi il link alla band.");
else {
  poll();
  countVisit();
}
