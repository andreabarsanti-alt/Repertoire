// GENERATED from index.html by tools/build-legacy.mjs for old Safari (iOS 12/13). Do not edit.
"use strict";
var _a, _b, _c;
const PROFILE = new URLSearchParams(location.search).get("profile") || "two_of_us";
const IS_DEV_COPY = /\/dev\//.test(location.pathname);
const DATA_BRANCH = IS_DEV_COPY ? "data-next" : "data";
const DATA_NS = DATA_BRANCH === "data" ? "" : "_next";
const STORAGE_KEY = "rep_v2" + (PROFILE ? "_" + PROFILE : "") + DATA_NS;
const SEED_FILE = "repertoire" + (PROFILE ? "_" + PROFILE : "") + ".json";
const GH_CFG_KEY = "rep_github_config" + (PROFILE ? "_" + PROFILE : "") + DATA_NS;
const SONGS_FILE = "songs.json";
const BAND_FILE = "band_" + PROFILE + ".json";
const DATA_OWNER = "repertoire-bands", DATA_REPO = "Repertoire-data";
const PERSONAL_REPO = "Repertoire-personal";
const PROFILES_KEY = "rep_profiles";
const DEFAULT_PROFILES = [
  { id: "two_of_us", name: "Two of Us" },
  { id: "loose_ends", name: "Loose Ends" }
];
function getProfiles() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILES_KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
  }
  return DEFAULT_PROFILES;
}
function saveProfiles(list) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
}
function slugifyProfile(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "profile";
}
function renderProfileSelect() {
  var _a2, _b2;
  const sel = document.getElementById("profile-select");
  const mine = typeof myBandList === "function" ? myBandList() : null;
  let list = mine || getProfiles();
  if (mine && (isAdmin() || ((_a2 = myBands()) == null ? void 0 : _a2.admin))) list = [...list, ...getProfiles().filter((p) => !list.some((b) => b.id === p.id))];
  if (!list.some((p) => p.id === PROFILE)) list = [{ id: PROFILE, name: ((_b2 = getProfiles().find((p) => p.id === PROFILE)) == null ? void 0 : _b2.name) || PROFILE }, ...list];
  sel.innerHTML = list.map((p) => '<option value="'.concat(esc(p.id), '">').concat(esc(p.name), "</option>")).join("") + (!mine || isAdmin() ? '<option value="__manage__">\u270E Edit profiles\u2026</option>' : "");
  sel.value = PROFILE;
}
function deepCopy(x) {
  return JSON.parse(JSON.stringify(x));
}
const LIVE_KINDS = { gig: "Gig", showcase: "Showcase", rehearsal: "Rehearsal", soundcheck: "Soundcheck" };
function liveKindOf(sl) {
  return LIVE_KINDS[sl == null ? void 0 : sl.liveType] ? sl.liveType : "gig";
}
function liveKindLabel(sl) {
  return LIVE_KINDS[liveKindOf(sl)];
}
const LEGACY_LIVE_DATES = [
  {
    test: /^il nove\b.*?(\d{1,2})\/(\d{1,2})\/(\d{4})/i,
    date: (m) => "".concat(m[3], "-").concat(m[2].padStart(2, "0"), "-").concat(m[1].padStart(2, "0"))
  },
  { test: /vaso bastardo/i, date: () => "2026-08-07" }
];
function migrateSetlists() {
  let dirty = false;
  (db.setlists || []).forEach((sl) => {
    if (!sl.items) {
      sl.items = (sl.songIds || []).map((id) => ({ type: "song", songId: id }));
      delete sl.songIds;
      dirty = true;
    }
    const before = sl.items.length;
    sl.items = sl.items.filter((it) => it.type !== "subset");
    if (sl.items.length !== before) dirty = true;
    if (!sl.type) {
      const known = LEGACY_LIVE_DATES.map((l) => ({ l, m: sl.name.match(l.test) })).find((x) => x.m);
      if (known) {
        sl.type = "live";
        sl.date = known.l.date(known.m);
      } else sl.type = "generic";
      dirty = true;
    }
  });
  return dirty;
}
function migrateCrdPlayed(data = db) {
  if (!data || data.chordsAsPlayed) return false;
  (data.songs || []).forEach((s) => {
    if (!s.crd) return;
    const eff = chordsEffFor(s.key, playKeyFor(s, data.tuneUp));
    if (eff) s.crd = transposeCrdText(s.crd, eff);
  });
  data.chordsAsPlayed = true;
  return true;
}
function migrateAll() {
  const a = migrateSetlists();
  const b = migrateCrdPlayed();
  let c = false;
  (db.songs || []).forEach((s) => {
    const was = s.artist + "|" + s.tags;
    songSplit(s);
    if (was !== s.artist + "|" + s.tags) c = true;
  });
  return a || b || c;
}
let db = { songs: [], setlists: [], tagMeta: {}, tuneUp: false, chordsAsPlayed: true };
const KB_MODE_KEY = "rep_keyboard_mode_" + PROFILE + DATA_NS;
let keyboardMode = ((_a = localStorage.getItem(KB_MODE_KEY)) != null ? _a : localStorage.getItem("rep_keyboard_mode")) === "1";
let pedalAutoMode = localStorage.getItem("rep_pedal_auto") === "1";
try {
  localStorage.removeItem("rep_pedal_tap_speed");
} catch {
}
let pedalTapSpeed = localStorage.getItem("rep_pedal_tap_swap") === "1";
let inlineEditId = null;
let slEditSongId = null;
let editSetId = null;
let activeSetId = null;
let sortCol = "title", sortDir = "asc";
let songsCrdFilter = "all";
const SONGS_CHECKS_KEY = "rep_songs_checks";
let songsShowChecks = (() => {
  try {
    return localStorage.getItem(SONGS_CHECKS_KEY) === "1";
  } catch {
    return false;
  }
})();
function toggleSongsChecks() {
  songsShowChecks = !songsShowChecks;
  try {
    localStorage.setItem(SONGS_CHECKS_KEY, songsShowChecks ? "1" : "0");
  } catch {
  }
  renderSongs();
}
const SONGS_TAGS_KEY = "rep_songs_tags";
let songsShowTags = (() => {
  try {
    return localStorage.getItem(SONGS_TAGS_KEY) === "1";
  } catch {
    return false;
  }
})();
let bulkSel = /* @__PURE__ */ new Set(), songsShownIds = [];
function toggleSongsTags() {
  songsShowTags = !songsShowTags;
  try {
    localStorage.setItem(SONGS_TAGS_KEY, songsShowTags ? "1" : "0");
  } catch {
  }
  bulkSel.clear();
  hideTagAc();
  renderSongs();
}
function bulkSongs() {
  return visibleSongs().filter((s) => bulkSel.has(s.id));
}
function renderBulkCount() {
  document.getElementById("bulk-none").textContent = bulkSongs().length + " \u2715";
}
function bulkPaint() {
  document.querySelectorAll("#songs-tbody tr[data-id]").forEach((tr2) => tr2.classList.toggle("song-sel-row", bulkSel.has(tr2.dataset.id)));
  renderBulkCount();
}
function bulkToggle(id) {
  if (!bulkSel.delete(id)) bulkSel.add(id);
  bulkPaint();
}
function bulkSelectShown() {
  songsShownIds.forEach((id) => bulkSel.add(id));
  bulkPaint();
}
function bulkSelectNone() {
  bulkSel.clear();
  bulkPaint();
}
function tagWrite(s, kind, list) {
  const seen = /* @__PURE__ */ new Set(), was = tagList(s[kind]).join(", "), wasTags = tagList(s.tags).join(", ");
  const now = list.filter((t) => {
    const l = t.toLowerCase();
    return !seen.has(l) && seen.add(l);
  }).join(", ");
  if (now === was) return false;
  const old = { artist: s.artist, tags: s.tags };
  s[kind] = now;
  if (s.artist === void 0) s.artist = "";
  songSplit(s);
  if (s[kind] === was && s.tags === wasTags) {
    Object.assign(s, old);
    return false;
  }
  return true;
}
function tagsAdd(songs, kind, names) {
  return songs.filter((s) => {
    const have = tagList(s[kind]), low = have.map((t) => t.toLowerCase());
    const add = names.filter((n) => !low.includes(n.toLowerCase()));
    return add.length && tagWrite(s, kind, [...have, ...add]);
  }).length;
}
function tagsRemove(songs, kind, names) {
  const low = names.map((n) => n.toLowerCase());
  return songs.filter((s) => tagWrite(s, kind, tagList(s[kind]).filter((t) => !low.includes(t.toLowerCase())))).length;
}
function tagRename(songs, kind, from, to) {
  return songs.filter((s) => tagList(s[kind]).includes(from) && tagWrite(s, kind, tagList(s[kind]).map((t) => t === from ? to : t))).length;
}
function bulkBusy() {
  if (!inlineEditId && !slEditSongId) return false;
  toast("Save or cancel the song you're editing first");
  return true;
}
function bulkApply(what) {
  const kind = document.getElementById("bulk-artist").checked ? "artist" : "tags", input = document.getElementById("bulk-name");
  const known = new Map(allTags(kind).map((t) => [t.toLowerCase(), t]));
  const names = tagList(input.value).map((t) => known.get(t.toLowerCase()) || t);
  const songs = bulkSongs();
  if (!songs.length) {
    toast("Tap songs to select them first");
    return;
  }
  if (!names.length) {
    toast("Type a name first");
    input.focus();
    return;
  }
  if (bulkBusy()) return;
  hideTagAc();
  let n;
  if (what === "add") n = tagsAdd(songs, kind, names);
  else {
    const low = names.map((x) => x.toLowerCase()), hit = songs.filter((s) => tagList(s[kind]).some((t) => low.includes(t.toLowerCase())));
    if (!hit.length) {
      toast("None of the selected songs has it");
      return;
    }
    if (!confirm(tr('Remove "'.concat(names.join(", "), '" from ').concat(hit.length, " song").concat(hit.length === 1 ? "" : "s", "?")))) return;
    n = tagsRemove(hit, kind, names);
  }
  if (!n) {
    toast("The selected songs already have it");
    return;
  }
  input.value = "";
  save();
  renderAll();
  toast("".concat(n, " song").concat(n === 1 ? "" : "s", " changed"));
}
function tagListSongs() {
  return db.songs.filter((s) => !s.tmp);
}
function openTagListModal() {
  document.getElementById("tl-artist").checked = document.getElementById("bulk-artist").checked;
  document.getElementById("tl-q").value = "";
  hideTagAc();
  renderTagList();
  openModal("taglist-modal");
}
function renderTagList() {
  const kind = document.getElementById("tl-artist").checked ? "artist" : "tags", q = document.getElementById("tl-q").value.trim().toLowerCase();
  const n = /* @__PURE__ */ new Map();
  tagListSongs().forEach((s) => new Set(tagList(s[kind])).forEach((t) => n.set(t, (n.get(t) || 0) + 1)));
  const rows = [...n].filter(([t]) => t.toLowerCase().includes(q)).sort((a, b) => a[0].localeCompare(b[0]));
  document.getElementById("tl-body").innerHTML = rows.map(([t, c]) => '<div class="tl-row"><span class="tl-name no-tr">'.concat(esc(t), '</span><span class="tl-n">').concat(c, " song").concat(c === 1 ? "" : "s", '</span>\n    <button class="btn btn-secondary btn-sm" onclick="tagListRename(\'').concat(kind, "', ").concat(jsq(t), ')">\u270E Rename</button>\n    <button class="btn btn-danger btn-sm btn-icon" onclick="tagListDelete(\'').concat(kind, "', ").concat(jsq(t), ')" title="Delete from every song">\u2715</button></div>')).join("") || '<div class="empty">Nothing here</div>';
}
function tagListRename(kind, from) {
  if (bulkBusy()) return;
  const to = (prompt(tr('New name for "'.concat(from, '":')), from) || "").trim();
  if (!to || to === from) return;
  if (to.includes(",")) {
    toast("One name only, without commas");
    return;
  }
  const songs = tagListSongs(), has = (t) => songs.filter((s) => tagList(s[kind]).includes(t)).length;
  const into = [...new Set(songs.flatMap((s) => tagList(s[kind])))].find((t) => t !== from && t.toLowerCase() === to.toLowerCase());
  const c = has(from);
  if (into && !confirm(tr('"'.concat(into, '" already exists. Merge "').concat(from, '" into it on ').concat(c, " song").concat(c === 1 ? "" : "s", "?")))) return;
  const name = into || to, n = tagRename(songs, kind, from, name);
  const ex = liveExtra();
  if (ex.tag === from && !songs.some((s) => songTagList(s).includes(from))) {
    try {
      localStorage.setItem(LIVE_EXTRA_KEY, JSON.stringify({ ...ex, tag: name }));
    } catch {
    }
  }
  save();
  renderAll();
  renderTagList();
  toast("".concat(n, " song").concat(n === 1 ? "" : "s", " changed"));
}
function tagListDelete(kind, name) {
  if (bulkBusy()) return;
  const songs = tagListSongs().filter((s) => tagList(s[kind]).includes(name)), c = songs.length;
  if (!confirm(tr('Delete "'.concat(name, '" from ').concat(c, " song").concat(c === 1 ? "" : "s", "? The songs stay.")))) return;
  const n = songs.filter((s) => tagWrite(s, kind, tagList(s[kind]).filter((t) => t !== name))).length;
  save();
  renderAll();
  renderTagList();
  toast("".concat(n, " song").concat(n === 1 ? "" : "s", " changed"));
}
const DUR_DEFAULT = 210, DUR_STEP = 30;
const SONGS_DUR_KEY = "rep_songs_dur";
let songsShowDur = (() => {
  try {
    return localStorage.getItem(SONGS_DUR_KEY) === "1";
  } catch {
    return false;
  }
})();
function toggleSongsDur() {
  songsShowDur = !songsShowDur;
  try {
    localStorage.setItem(SONGS_DUR_KEY, songsShowDur ? "1" : "0");
  } catch {
  }
  if (!songsShowDur && sortCol === "dur") sortCol = "title";
  renderSongs();
}
function durRound(sec) {
  return Math.max(DUR_STEP, Math.round(sec / DUR_STEP) * DUR_STEP);
}
function durOf(s) {
  const d = Number(s == null ? void 0 : s.dur);
  return d > 0 ? d : DUR_DEFAULT;
}
function durFmt(sec) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), ss = String(sec % 60).padStart(2, "0");
  return h ? "".concat(h, ":").concat(String(m).padStart(2, "0"), ":").concat(ss) : "".concat(m, ":").concat(ss);
}
function durParse(txt) {
  const v = String(txt || "").trim();
  if (!v) return "";
  let m = v.match(/^(\d{1,3}):(\d{1,2})$/);
  if (m) return durRound(+m[1] * 60 + +m[2]);
  m = v.match(/^(\d{1,3}(?:[.,]\d+)?)$/);
  if (m) return durRound(parseFloat(m[1].replace(",", ".")) * 60);
  return null;
}
function durCell(s) {
  return s.dur > 0 ? '<span class="dur">'.concat(durFmt(s.dur), "</span>") : '<span class="dur dur-def" title="Not set: counts as '.concat(durFmt(DUR_DEFAULT), '">').concat(durFmt(DUR_DEFAULT), "</span>");
}
function durMedian(a) {
  a = a.filter((x) => x >= 60 && x <= 1200).sort((x, y) => x - y);
  return a.length ? a[Math.floor((a.length - 1) / 2)] : null;
}
async function durLookup(s) {
  const title = String(s.title || "").trim(), artist = songArtist(s);
  if (!title) return null;
  const q = (x) => '"' + x.replace(/["\\]/g, " ").trim() + '"';
  try {
    const query = "recording:".concat(q(title)) + (artist ? " AND artist:".concat(q(artist)) : "");
    const r = await fetch("https://musicbrainz.org/ws/2/recording?fmt=json&limit=15&query=" + encodeURIComponent(query));
    if (r.ok) {
      const recs = ((await r.json()).recordings || []).filter((x) => {
        var _a2;
        return x.length && ((_a2 = x.score) != null ? _a2 : 100) >= 90;
      });
      const med = durMedian(recs.slice(0, 10).map((x) => x.length / 1e3));
      if (med) return durRound(med);
    }
  } catch {
  }
  try {
    const r = await fetch("https://itunes.apple.com/search?entity=song&limit=5&term=" + encodeURIComponent(title + " " + artist));
    if (r.ok) {
      const med = durMedian(((await r.json()).results || []).map((x) => (x.trackTimeMillis || 0) / 1e3));
      if (med) return durRound(med);
    }
  } catch {
  }
  return null;
}
let durGuessing = null;
async function durGuessAll() {
  if (durGuessing) {
    if (confirm("Stop guessing durations?")) durGuessing.stop = true;
    return;
  }
  const todo = visibleSongs().filter((s) => !(s.dur > 0) && !s.tmp && s.title);
  if (!todo.length) {
    toast("Every song has a duration");
    return;
  }
  if (!confirm("Look up ".concat(todo.length, " song duration").concat(todo.length === 1 ? "" : "s", " on the web (about ").concat(todo.length, " seconds)? Songs not found stay at ").concat(durFmt(DUR_DEFAULT), "."))) return;
  durGuessing = { stop: false };
  let found = 0, done = 0;
  const btn = () => document.getElementById("songs-dur-guess");
  for (const s of todo) {
    if (durGuessing.stop) break;
    if (btn()) {
      btn().textContent = "\u23F9 ".concat(done, "/").concat(todo.length);
      btn().dataset.ic = "\u23F9";
    }
    const d = await durLookup(s);
    done++;
    if (d && !(s.dur > 0)) {
      s.dur = d;
      found++;
      save();
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
  const stopped = durGuessing.stop;
  durGuessing = null;
  if (btn()) {
    btn().textContent = "\u{1F50D} Guess";
    btn().dataset.ic = "\u{1F50D}";
  }
  renderAll();
  toast("".concat(stopped ? "Stopped. " : "", "Durations found: ").concat(found, " of ").concat(done).concat(found ? " (\u21BB Sync to save them)" : ""), 4e3);
}
async function durGuessOne(inputId) {
  var _a2, _b2;
  const el = document.getElementById(inputId), s = db.songs.find((x) => x.id === inlineEditId);
  if (!el || !s) return;
  const title = ((_a2 = document.getElementById("ie-title")) == null ? void 0 : _a2.value.trim()) || s.title, artist = ((_b2 = document.getElementById("ie-artist")) == null ? void 0 : _b2.value) || s.artist;
  toast("Looking it up\u2026");
  const d = await durLookup({ title, artist });
  if (d) {
    el.value = durFmt(d);
    toast("Found: " + durFmt(d));
  } else toast("Not found");
}
const KEY_FIT = {
  "": { M: { 0: 3, 5: 2, 7: 2, 10: 0.5, 2: 0.3, 4: 0.3, 9: 0.3 }, m: { 9: 1.5, 2: 1.2, 4: 1.2, 5: 0.3, 7: 0.3 } },
  "m": { M: { 8: 1.7, 10: 1.7, 3: 1.5, 7: 1.5, 5: 0.7 }, m: { 0: 3, 5: 1.5, 7: 1.2, 2: 0.3 } }
};
function crdGuessKey(text) {
  const ch = crdChordNames(text).map((c) => {
    const m = c.match(CHORD_PARSE_RE), q = m[2] || "";
    return { i: noteIndex(m[1]), q: /^(dim|°|ø)$/.test(q) ? "d" : /^(mmaj|mMaj|mM|min|m)$/.test(q) ? "m" : "M" };
  });
  if (!ch.length) return null;
  let best = null;
  for (const qual of ["", "m"]) for (let k = 0; k < 12; k++) {
    const own = (c) => c.i === k && c.q === (qual || "M");
    let n = 0;
    ch.forEach((c) => {
      var _a2;
      if (c.q !== "d") n += (_a2 = KEY_FIT[qual][c.q][(c.i - k + 12) % 12]) != null ? _a2 : -1;
    });
    n /= ch.length;
    if (own(ch[0])) n += 0.4;
    if (own(ch[ch.length - 1])) n += 0.2;
    if (!best || n > best.n + 1e-9) best = { n, key: formatKeyName(k, qual) };
  }
  return best.key;
}
function songGuessKey(s) {
  const k = crdGuessKey(s.crd || "");
  return k ? rootFromPlayKey(k, s.capo) : "";
}
function songsNoKey() {
  return visibleSongs().filter((s) => !String(s.key || "").trim());
}
function keyGuessAll() {
  if (bulkBusy()) return;
  const todo = songsNoKey();
  if (!todo.length) {
    toast("Every song has a key");
    return;
  }
  const got = todo.map((s) => ({ s, key: songGuessKey(s) })).filter((x) => x.key).sort((a, b) => a.s.title.localeCompare(b.s.title));
  if (!got.length) {
    toast("The songs without a key have no chords to guess it from");
    return;
  }
  keyGuesses = got.map((x) => ({ id: x.s.id, key: x.key, on: true }));
  document.getElementById("kg-body").innerHTML = got.map((x, i) => '<div class="tl-row"><span class="tl-name no-tr">'.concat(esc(x.s.title), '</span><span class="tl-n no-tr">').concat(esc(songArtist(x.s)), '</span>\n    <span class="kch no-tr">').concat(esc(x.key), '</span>\n    <label class="cb"><input type="checkbox" checked onchange="keyGuessTick(').concat(i, ', this.checked)"><span class="cb-on">\u2713 Set</span><span class="cb-off">Skip</span></label></div>')).join("");
  keyGuessCount();
  openModal("keyguess-modal");
}
let keyGuesses = [];
function keyGuessCount() {
  const n = keyGuesses.filter((g) => g.on).length, set = document.getElementById("kg-set");
  set.textContent = "Set ".concat(n, " key").concat(n === 1 ? "" : "s");
  set.disabled = !n;
  document.getElementById("kg-all").textContent = n === keyGuesses.length ? "Skip all" : "\u2713 All";
}
function keyGuessTick(i, on) {
  keyGuesses[i].on = on;
  keyGuessCount();
}
function keyGuessTickAll() {
  const on = keyGuesses.some((g) => !g.on);
  keyGuesses.forEach((g) => {
    g.on = on;
  });
  document.querySelectorAll("#kg-body input").forEach((el) => {
    el.checked = on;
  });
  keyGuessCount();
}
function keyGuessWrite(list) {
  let n = 0;
  list.filter((g) => g.on).forEach((g) => {
    const s = songsNoKey().find((x) => x.id === g.id);
    if (s) {
      s.key = g.key;
      n++;
    }
  });
  return n;
}
function keyGuessApply() {
  const n = keyGuessWrite(keyGuesses);
  closeModal("keyguess-modal");
  save();
  renderAll();
  toast("".concat(n, " key").concat(n === 1 ? "" : "s", " set (\u21BB Sync to save them)"), 4e3);
}
let songsOwnerFilter = "all";
let songsScopeFilter = "all";
let slCrdFilter = "all";
let slDrag = null;
let selectedItemIdx = null;
let crdSongId = null;
let crdScrollPct = Math.max(5, Math.min(100, parseInt(localStorage.getItem("rep_crd_scroll_pct") || "35", 10)));
let crdFontSize = parseInt(localStorage.getItem("rep_crd_font") || "24", 10);
let crdEditKey = "";
let crdEditTKey = "";
async function boot() {
  var _a2, _b2;
  if (new URLSearchParams(location.search).has("_hr")) {
    const clean = new URL(location.href);
    clean.searchParams.delete("_hr");
    history.replaceState(null, "", clean.pathname + clean.search + clean.hash);
  }
  setAppLang(appLang);
  if (!DATA_NS && !localStorage.getItem(STORAGE_KEY) && localStorage.getItem("rep_v2")) {
    localStorage.setItem(STORAGE_KEY, localStorage.getItem("rep_v2"));
  }
  IS_GUEST = !ghCan() && !localHasSongs();
  if (IS_GUEST) {
    guestBoot();
    return;
  }
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      db = JSON.parse(saved);
      let dirty = false;
      (db.setlists || []).forEach((sl) => {
        if (!sl.img) return;
        const u = imgUnpack(sl.img);
        if (u === sl.img) dirty = true;
        sl.img = u;
      });
      db.songs.forEach((s) => {
        if ("ugLink" in s) {
          delete s.ugLink;
          dirty = true;
        }
      });
      db.songs.forEach((s) => {
        if ("autoSpeed" in s) {
          delete s.autoSpeed;
          dirty = true;
        }
      });
      if (migrateAll()) dirty = true;
      if (dirty) save();
    } catch (e) {
      try {
        localStorage.setItem(STORAGE_KEY + "_unreadable", saved);
      } catch {
      }
      setTimeout(() => toast("This device's saved data couldn't be read (a copy was kept) \u2014 \u21BB Sync loads the band's data", 6e3), 800);
    }
  } else {
    if (acct()) {
      await ghReady();
      if (acct() && fbRole === false && fbIsAdmin === false) {
        await myBandsRefresh(true);
        const mine = myBandList() || [];
        if (mine.length) {
          openBand(mine[0].id);
          return;
        }
      }
    }
    if (!(acct() && fbRole === false && fbIsAdmin === false)) try {
      const d = await fetchRepoData();
      if (d && Array.isArray(d.songs)) {
        db = d;
        migrateAll();
        save();
        applyUserSettings(d.userSettings);
      }
    } catch (e) {
      setTimeout(() => toast(e.message, 5e3), 500);
    }
  }
  if (!db.tagMeta) db.tagMeta = {};
  renderProfileSelect();
  {
    const g = getGithubConfig(), v = myBands();
    if (ghCan() && (!v || Date.now() - v.at > 36e5 || g.login && v.login !== g.login)) myBandsRefresh(true);
    if (ghCan()) setTimeout(() => proposalsRefresh(true), 1500);
  }
  renderAll();
  loadLiveRec();
  renderLiveRec();
  liveInit();
  renderFollowBtn();
  followStart();
  syncHeaderHeight();
  syncBaseLoad().then(syncLocalRefresh);
  setTimeout(() => syncAuto(false), 1200);
  setTimeout(() => updateCheck(true), 3e3);
  (_b2 = (_a2 = document.fonts) == null ? void 0 : _a2.ready) == null ? void 0 : _b2.then(syncHeaderHeight);
}
function openBand(id) {
  location.search = "?profile=" + encodeURIComponent(id);
}
function switchProfile(name) {
  if (name === "__manage__") {
    document.getElementById("profile-select").value = PROFILE;
    openProfilesModal();
    return;
  }
  if (name === PROFILE) return;
  const params = new URLSearchParams(location.search);
  params.set("profile", name);
  location.search = params.toString();
}
function openProfilesModal() {
  renderProfilesModalList();
  document.getElementById("f-new-profile-name").value = "";
  openModal("profiles-modal");
  document.getElementById("f-new-profile-name").focus();
}
function renderProfilesModalList() {
  const list = getProfiles();
  document.getElementById("profiles-list").innerHTML = list.map((p) => '\n    <div class="set-item" style="cursor:default">\n      <div class="set-name-col">\n        <span class="set-name">'.concat(esc(p.name), '</span>\n        <span class="set-date">').concat(esc(p.id)).concat(p.id === PROFILE ? " \xB7 current" : "", '</span>\n      </div>\n      <div class="set-actions">\n        <button class="btn btn-danger btn-sm btn-icon" onclick="deleteProfile(').concat(jsq(p.id), ')" ').concat(list.length <= 1 ? "disabled" : "", ' title="').concat(list.length <= 1 ? "Can't delete the last profile" : "Delete profile", '">\u2715</button>\n      </div>\n    </div>')).join("");
}
function addProfile() {
  const nameInput = document.getElementById("f-new-profile-name");
  const name = nameInput.value.trim();
  if (!name) {
    toast("Name is required");
    return;
  }
  const list = getProfiles();
  const base = slugifyProfile(name);
  let id = base, n = 2;
  while (list.some((p) => p.id === id)) id = "".concat(base, "_").concat(n++);
  list.push({ id, name });
  saveProfiles(list);
  nameInput.value = "";
  renderProfilesModalList();
  renderProfileSelect();
  toast('Added "'.concat(name, '" \u2014 switch to it from the dropdown to start adding songs'));
}
function deleteProfile(id) {
  const list = getProfiles();
  if (list.length <= 1) {
    toast("Can't delete the last profile");
    return;
  }
  const p = list.find((x) => x.id === id);
  if (!p) return;
  if (!confirm('Delete profile "'.concat(p.name, '"? This removes it from the picker and clears its locally-saved data on this device \u2014 anything already pushed to GitHub (repertoire_').concat(id, ".json) is untouched."))) return;
  saveProfiles(list.filter((x) => x.id !== id));
  localStorage.removeItem("rep_v2_" + id + DATA_NS);
  localStorage.removeItem("rep_github_config_" + id + DATA_NS);
  if (id === PROFILE) {
    switchProfile(getProfiles()[0].id);
    return;
  }
  renderProfilesModalList();
  renderProfileSelect();
  toast('Deleted "'.concat(p.name, '"'));
}
function syncHeaderHeight() {
  var _a2;
  const h = (_a2 = document.querySelector("header")) == null ? void 0 : _a2.offsetHeight;
  if (h) document.documentElement.style.setProperty("--hdr-h", h + "px");
}
function toggleHdrMore() {
  document.getElementById("hdr-more").classList.toggle("open");
  syncHeaderHeight();
}
document.addEventListener("click", (e) => {
  const more = document.getElementById("hdr-more");
  if (!more.classList.contains("open") || e.target.closest("#hdr-more, #hdr-more-toggle, .hdr-toggles")) return;
  more.classList.remove("open");
  syncHeaderHeight();
});
function save() {
  if (IS_GUEST) return;
  db.setlists.forEach((sl) => {
    const it = sl.id === activeSetId && selectedItemIdx !== null ? (sl.items || [])[selectedItemIdx] : null;
    sectionReqsClose(sl.items || []);
    if (it) selectedItemIdx = sl.items.indexOf(it);
  });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...db, songs: db.songs.filter((s) => !s.tmp), setlists: db.setlists.map((sl) => sl.img ? { ...sl, img: imgPack(sl.img) } : sl) }));
    if (saveFailed) {
      saveFailed = false;
      syncBaseSave();
    }
  } catch (e) {
    saveFailed = true;
    setTimeout(() => toast("\u26A0 Not saved on this device: its storage is full. \u21BB Sync now, or the change is lost when the app closes", 8e3), 50);
  }
  syncLocalSoon();
}
let saveFailed = false;
const IMG_PACK_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+\/]+)(={0,2})$/;
const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const imgPacked = /* @__PURE__ */ new Map();
function imgPack(url) {
  if (imgPacked.has(url)) return imgPacked.get(url);
  const m = IMG_PACK_RE.exec(url);
  if (!m) return url;
  let out = "b15:".concat(m[1], ":").concat(m[2].length, ":").concat(m[3].length, ":"), acc = 0, bits = 0;
  for (let i = 0; i < m[2].length; i++) {
    acc = acc << 6 | B64_CHARS.indexOf(m[2][i]);
    bits += 6;
    if (bits >= 15) {
      bits -= 15;
      out += String.fromCharCode(13312 + (acc >> bits));
      acc &= (1 << bits) - 1;
    }
  }
  if (bits) out += String.fromCharCode(13312 + (acc << 15 - bits));
  imgPacked.set(url, out);
  return out;
}
function imgUnpack(s) {
  const m = /^b15:([^:]+):(\d+):(\d):/.exec(s || "");
  if (!m) return s;
  let out = "", acc = 0, bits = 0;
  for (let i = m[0].length; i < s.length; i++) {
    acc = acc << 15 | s.charCodeAt(i) - 13312;
    bits += 15;
    while (bits >= 6) {
      bits -= 6;
      out += B64_CHARS[acc >> bits];
      acc &= (1 << bits) - 1;
    }
  }
  return "data:".concat(m[1], ";base64,").concat(out.slice(0, +m[2])).concat("==".slice(0, +m[3]));
}
function canonVal(v) {
  if (Array.isArray(v)) {
    const a = v.map(canonVal);
    return a.length ? a : void 0;
  }
  if (v && typeof v === "object") {
    const o = {};
    Object.keys(v).sort().forEach((k) => {
      const c = canonVal(v[k]);
      if (c !== void 0) o[k] = c;
    });
    return Object.keys(o).length ? o : void 0;
  }
  if (v === "" || v === null || v === void 0 || v === false) return void 0;
  return v;
}
function hardReloadPage() {
  const url = new URL(location.href);
  url.searchParams.set("_hr", Date.now());
  location.replace(url.toString());
}
const UPDATE_CHECK_KEY = "rep_update_check";
const UPDATE_CHECK_MS = 24 * 3600 * 1e3;
const APP_BUILD_RE = /^const APP_BUILD = '(\d{4}-[\d-]+ [\d:]+)'/m;
async function updateCheck(force) {
  if (!/^https?:$/.test(location.protocol)) return "off";
  let last = 0;
  try {
    last = +localStorage.getItem(UPDATE_CHECK_KEY) || 0;
  } catch {
  }
  if (!force && Date.now() - last < UPDATE_CHECK_MS) return "skip";
  try {
    const r = await fetch(location.pathname + "?_uc=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return "fail";
    const m = (await r.text()).match(APP_BUILD_RE);
    try {
      localStorage.setItem(UPDATE_CHECK_KEY, String(Date.now()));
    } catch {
    }
    if (m && m[1] > APP_BUILD) {
      document.getElementById("update-msg").textContent = "A new version of the app is out (build ".concat(m[1], "). Update reloads only the app: your songs, setlists and unpushed changes stay.");
      document.getElementById("update-banner").classList.remove("hidden");
      syncHeaderHeight();
      return "new";
    }
    return m ? "same" : "fail";
  } catch {
    return "fail";
  }
}
async function updateCheckNow() {
  const res = await updateCheck(true);
  if (res === "new") {
    toast("Updating\u2026");
    hardReloadPage();
    return;
  }
  toast(res === "same" ? "Up to date (build ".concat(APP_BUILD, ")") : res === "off" ? "Update check only works on the published app" : "Couldn't check for updates (offline?)", 3500);
}
function updateLater() {
  document.getElementById("update-banner").classList.add("hidden");
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") updateCheck();
});
setInterval(() => updateCheck(), 3600 * 1e3);
function exportJSON() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = SEED_FILE;
  a.click();
  URL.revokeObjectURL(url);
  toast("Exported!");
}
function importJSON(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => {
    try {
      const d = JSON.parse(ev.target.result);
      if (Array.isArray(d.songs) && Array.isArray(d.setlists)) {
        if (!d.tagMeta) d.tagMeta = db.tagMeta || {};
        db = d;
        migrateAll();
        save();
        renderAll();
        toast("Imported!");
      } else toast("Invalid JSON");
    } catch {
      toast("Error reading file");
    }
  };
  r.readAsText(f);
  e.target.value = "";
}
document.querySelectorAll(".tab-btn").forEach((btn) => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
  if (btn.dataset.tab === "live" || btn.dataset.tab === "requests") renderLive();
  if (btn.dataset.tab === "local") {
    syncLocalRefresh();
    renderLocalTab();
  }
  if (btn.dataset.tab === "pastgigs") renderPgTab();
  if (btn.dataset.tab === "admin") {
    renderAdminTab();
    if (isAdmin()) proposalsRefresh(true);
  }
  if (btn.dataset.tab === "proposals") {
    renderMateProposalsTab();
    proposalsRefresh(true);
  }
}));
function renderAll() {
  renderAdminTabBtn();
  renderSongs();
  renderSets();
  if (activeSetId) renderSetDetail();
  syncTuneToggles();
  renderLiveLists();
}
let _resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(() => {
    syncHeaderHeight();
    crdFitPairs(document.getElementById("crd-body"));
  }, 150);
});
const HARP_NAMES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
function harpKeyFor(s) {
  const k = parseKeyName(s.key);
  if (!k) return s.harp && s.harp !== "1" ? String(s.harp) : "";
  return HARP_NAMES[((k.idx + (k.qual ? 3 : 0)) % 12 + 12) % 12];
}
function harpLabel(s) {
  const k = parseKeyName(s.key);
  if (k) return k.qual ? "Harp ".concat(harpKeyFor(s)) : "Harp";
  const h = harpKeyFor(s);
  return h ? "Harp ".concat(h) : "Harp";
}
function harpValue(on, key, old) {
  return on ? old || harpKeyFor({ key }) || "1" : "";
}
function kchBadges(s, { noLyrics = false, noMine = false } = {}) {
  const parts = [];
  if (s.key) parts.push('<span class="kch">'.concat(esc(s.key), "</span>"));
  if (s.capo) parts.push('<span class="kch">'.concat(esc(capoText(s.capo)), "</span>"));
  if (s.harp) parts.push('<span class="kch harp">'.concat(esc(harpLabel(s)), "</span>"));
  if (s.lyricsOnly && !noLyrics) parts.push('<span class="kch lyrics" title="Lyrics only">\u{1F3A4}</span>');
  if (!noMine) parts.push(mineChips(s));
  return parts.join("");
}
function mineChips(s) {
  const parts = [];
  if (s.mine) parts.push('<span class="kch mine" title="My songs: only you see it">\u{1F464} Mine</span>');
  if (s.propose) parts.push('<span class="kch prop" title="Proposed to the band with your next \u21BB Sync">\u{1F4E4} Proposed</span>');
  {
    const src = mineSource(s);
    if (src && s.fromSig && followSig(src) !== s.fromSig && followSig(src) !== followSig(s)) parts.push('<span class="kch prop" title="The band\'s song changed since you copied it">\u{1F504} Band changed</span>');
  }
  return parts.join("");
}
function songTitleLink(s, { cls = "", plainTag = "", wrap = "", crdStop = false, ugOnclick = "", from = "", at = -1 } = {}) {
  const inner = wrap ? "<".concat(wrap, ' class="no-tr">').concat(esc(s.title), "</").concat(wrap, ">") : '<span class="no-tr">'.concat(esc(s.title), "</span>");
  if (s.crd) {
    const stop = crdStop ? "event.stopPropagation();" : "";
    return '<a class="'.concat(cls ? cls + " " : "", 'crd-open" href="javascript:void(0)" onclick="').concat(stop).concat(from ? "crdOpenFrom('".concat(from, "', ").concat(jsq(s.id), ", ").concat(at, ")") : "openCrdReader(".concat(jsq(s.id), ")"), '">').concat(inner, "</a>");
  }
  return plainTag ? "<".concat(plainTag).concat(cls ? ' class="'.concat(cls, '"') : "", ">").concat(inner, "</").concat(plainTag, ">") : inner;
}
function sortBy(col) {
  sortDir = sortCol === col ? sortDir === "asc" ? "desc" : "asc" : "asc";
  sortCol = col;
  renderSongs();
}
function renderSongsHeader() {
  const cls = (c) => sortCol === c ? sortDir === "asc" ? "sort-asc" : "sort-desc" : "sort-ind";
  document.getElementById("songs-thead").innerHTML = '<tr>\n    <th class="'.concat(cls("title"), '"  data-col="title"  onclick="sortBy(\'title\')">Title</th>\n    <th class="').concat(cls("artist"), '" data-col="artist" onclick="sortBy(\'artist\')" title="Sort by artist">').concat(songsShowTags ? "Artist \xB7 Tags" : "Artist", "</th>\n    ").concat(songsShowDur ? '<th class="'.concat(cls("dur"), '" data-col="dur" onclick="sortBy(\'dur\')" title="Duration (3:30 when not set)">\u23F1</th>') : "", '\n    <th title="\u{1F464} My songs">\u{1F464}</th>\n    <th></th>\n  </tr>');
}
function setSongsCrdFilter(f) {
  songsCrdFilter = f;
  renderSongs();
}
function songArtist(s) {
  return tagList(s.artist)[0] || "";
}
function songTallyRoundAt(kind, saved) {
  const rs = Object.keys(liveTally()[kind] || {}).map(Number).filter((r) => r <= saved);
  return rs.length ? Math.max(...rs) : void 0;
}
function setSongsOwnerFilter(f) {
  songsOwnerFilter = f;
  renderSongs();
}
function setSongsScopeFilter(f) {
  songsScopeFilter = f;
  renderSongs();
}
function setSlCrdFilter(f) {
  slCrdFilter = f;
  renderSetDetail();
}
function renderSongs() {
  var _a2, _b2, _c2, _d;
  const q = (document.getElementById("songs-search").value || "").toLowerCase();
  renderProposalsBtn();
  let rows = db.songs.filter(
    (s) => !s.hidden && !s.tmp && (!q || (s.title || "").toLowerCase().includes(q) || songTagsText(s).toLowerCase().includes(q) || (s.key || "").toLowerCase().includes(q)) && (songsCrdFilter === "all" || songsCrdFilter === "with" === !!s.crd) && (songsScopeFilter === "all" || (songsScopeFilter === "tryout" ? !!s.tryOut : !s.tryOut)) && (songsOwnerFilter === "all" || songsOwnerFilter === "mine" === !!s.mine)
  );
  {
    const os = document.getElementById("songs-owner-select");
    if (os) {
      if (!db.songs.some((s) => s.mine && !s.hidden) && songsOwnerFilter === "all") os.style.display = "none";
      else {
        os.style.display = "";
        os.value = songsOwnerFilter;
      }
    }
  }
  (_a2 = document.getElementById("songs-checks-btn")) == null ? void 0 : _a2.classList.toggle("btn-primary", songsShowChecks);
  (_b2 = document.getElementById("songs-checks-btn")) == null ? void 0 : _b2.classList.toggle("btn-secondary", !songsShowChecks);
  document.getElementById("songs-toolbar").classList.toggle("bulk", songsShowTags);
  document.getElementById("songs-tags-btn").classList.toggle("btn-primary", songsShowTags);
  document.getElementById("songs-tags-btn").classList.toggle("btn-secondary", !songsShowTags);
  songsShownIds = rows.map((s) => s.id);
  renderBulkCount();
  (_c2 = document.getElementById("songs-dur-btn")) == null ? void 0 : _c2.classList.toggle("btn-primary", songsShowDur);
  (_d = document.getElementById("songs-dur-btn")) == null ? void 0 : _d.classList.toggle("btn-secondary", !songsShowDur);
  {
    const g = document.getElementById("songs-dur-guess");
    if (g) g.style.display = songsShowDur || durGuessing ? "" : "none";
  }
  if (sortCol === "likes" || sortCol === "reqs" || sortCol === "dur" && !songsShowDur) sortCol = "title";
  const val = (s, col) => String(col === "artist" ? songArtist(s) : s[col] || "").toLowerCase();
  const cmpCol = (a, b, col, dir) => {
    if (col === "dur") return dir === "asc" ? durOf(a) - durOf(b) : durOf(b) - durOf(a);
    const av = val(a, col), bv = val(b, col);
    if (col === "artist" && !av !== !bv) return av ? -1 : 1;
    return dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  };
  rows.sort((a, b) => cmpCol(a, b, sortCol, sortDir) || (sortCol !== "title" ? val(a, "title").localeCompare(val(b, "title")) : 0));
  renderSongsHeader();
  const colCount = songsShowDur ? 5 : 4;
  const tbody = document.getElementById("songs-tbody");
  if (!rows.length) {
    const emptyMsg = q ? "No songs match your search" : songsOwnerFilter === "mine" ? "No \u{1F464} songs of yours here" : songsScopeFilter === "tryout" ? "Every song is \u2713 Ready" : songsScopeFilter === "repertoire" && songsCrdFilter === "with" ? "No \u2713 Ready songs with chords yet" : songsScopeFilter === "repertoire" && songsCrdFilter === "without" ? "No \u2713 Ready songs without chords" : songsScopeFilter === "repertoire" ? "No \u2713 Ready songs yet" : songsCrdFilter === "with" ? "No songs with chords yet" : songsCrdFilter === "without" ? "No songs without chords" : "No songs yet";
    tbody.innerHTML = '<tr><td colspan="'.concat(colCount, '"><div class="empty">').concat(emptyMsg, "</div></td></tr>");
    return;
  }
  tbody.innerHTML = rows.map(
    (s) => inlineEditId === s.id ? songEditRow(s) : songDisplayRow(s)
  ).join("");
}
function songDisplayRow(s) {
  const tagChips = (songsShowTags ? songTagList(s) : tagList(s.artist)).map((t) => '<span class="tag-chip">'.concat(esc(t), "</span>")).join("");
  const badges = kchBadges(s, { noMine: true });
  const mineCol = mineChips(s);
  const titleEl = songsShowTags ? '<strong class="tbl-title">'.concat(esc(s.title), "</strong>") : songTitleLink(s, { cls: "tbl-title", wrap: "strong" });
  const checks = songsShowChecks ? '<label class="row-tryout cb" title="Harp (key from the band key)" onclick="event.stopPropagation()">\n        <input type="checkbox" '.concat(s.harp ? "checked" : "", ' onchange="toggleSongHarp(').concat(jsq(s.id), ')"><span class="cb-on">Harp</span><span class="cb-off">No harp</span></label>\n      <label class="row-tryout cb" title="\u{1F3A4} Lyrics only: the chord reader shows the words without chords" onclick="event.stopPropagation()">\n        <input type="checkbox" ').concat(s.lyricsOnly ? "checked" : "", ' onchange="toggleSongLyricsOnly(').concat(jsq(s.id), ')"><span class="cb-on">\u{1F3A4} Lyrics</span><span class="cb-off">\u{1F3B8} Chords</span></label>') : "";
  const rowCls = (readySwap && s.tryOut ? "song-notready-row" : "") + (songsShowTags && bulkSel.has(s.id) ? " song-sel-row" : "");
  return '<tr class="'.concat(rowCls, '" data-id="').concat(esc(s.id), '" style="cursor:pointer" onclick="handleRowClick(event,').concat(jsq(s.id), ')">\n    <td>\n      ').concat(titleEl, "\n      ").concat(badges ? '<div class="kch-wrap">'.concat(badges, "</div>") : "", "\n    </td>\n    <td>").concat(tagChips, "</td>\n    ").concat(songsShowDur ? '<td class="dur-col">'.concat(durCell(s), "</td>") : "", '\n    <td class="mine-col">').concat(mineCol ? '<div class="kch-wrap">'.concat(mineCol, "</div>") : "", '</td>\n    <td><div class="row-actions">\n      <label class="row-tryout cb" title="\u2713 Ready (the audience can request it in Live)" onclick="event.stopPropagation()">\n        <input type="checkbox" ').concat(s.tryOut ? "" : "checked", ' onchange="toggleSongTryOut(').concat(jsq(s.id), ')"><span class="cb-on">\u2713 Ready</span><span class="cb-off">Not ready</span>\n      </label>\n      ').concat(checks, "\n      ").concat(s.mine ? iAmLead() ? '<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();mineToBand('.concat(jsq(s.id), ')" title="').concat(mineSource(s) ? "Put your version into the band's song (with your next \u21BB Sync)" : "Add this song of yours to the band (with your next \u21BB Sync)", '">\u279C Band</button>') : '<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();mineProposeToggle('.concat(jsq(s.id), ')" title="').concat(s.propose ? "Withdraw the proposal" : mineSource(s) ? "Propose your changes to the band's song (sent with your next \u21BB Sync)" : "Propose this song to the band (sent with your next \u21BB Sync)", '">').concat(s.propose ? "\u21A9 Withdraw" : "\u{1F4E4} Propose", "</button>") : '<button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();songCopyToMine('.concat(jsq(s.id), ')" title="Move to \u{1F464} My songs (the same song), or copy it">\u22EF</button>'), '\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="startInlineEdit(').concat(jsq(s.id), ')" title="Edit">\u270E</button>\n      <button class="btn btn-danger btn-sm btn-icon"    onclick="deleteSong(').concat(jsq(s.id), ')"      title="').concat(s.mine ? "Delete this song of yours" : "Hide from this band (\u{1F4DA} Other songs brings it back)", '">\u2715</button>\n    </div></td>\n  </tr>');
}
function songEditRow(s) {
  const k = 'onkeydown="handleInlineKey(event,'.concat(jsq(s.id), ')"');
  return '<tr class="editing-row">\n    <td>\n      <input class="inline-fi" id="ie-title" value="'.concat(esc(s.title), '" placeholder="Title" ').concat(k, '>\n      <div class="inline-kch-row">\n        <label class="ie-lbl">Original<input class="inline-fi inline-sm" id="ie-orig" value="').concat(esc(s.origKey || ""), '" onchange="formOrigChanged(\'ie-\')" placeholder="A" title="The key the song was originally recorded in. The chord sheet is saved in this key" ').concat(k, '></label>\n        <label class="ie-lbl">Band key<input class="inline-fi inline-sm" id="ie-key" value="').concat(esc(s.key || ""), '" placeholder="G" title="The band key: the key this band plays the song in (the sounding key). The capo and the half-step tuning give the shapes you play" oninput="formPlayHint(\'ie-\')" ').concat(k, '></label>\n        <label class="ie-lbl">').concat(capoWord(), '<input class="inline-fi inline-sm" id="ie-capo" value="').concat(esc(s.capo || ""), '" placeholder="0" oninput="formPlayHint(\'ie-\')" ').concat(k, '></label>\n        <span class="form-play-hint" id="ie-play">').concat(esc(playHintText(s.key, s.capo)), '</span>\n        <label class="ie-lyr ie-harp cb" title="Harp: its key is the band key, or the relative major for a minor key"><input type="checkbox" id="ie-harp" ').concat(s.harp ? "checked" : "", '><span class="cb-on">Harp</span><span class="cb-off">No harp</span></label>\n        <label class="ie-lyr cb" title="Lyrics only: the chord reader shows the words without chords"><input type="checkbox" id="ie-lyrics" ').concat(s.lyricsOnly ? "checked" : "", '><span class="cb-on">\u{1F3A4} Lyrics only</span><span class="cb-off">\u{1F3B8} Chords</span></label>\n      </div>\n      <div class="ie-checks">\n        <label class="cb"><input type="checkbox" id="ie-tryout" ').concat(s.tryOut ? "" : "checked", '><span class="cb-on">\u2713 Ready</span><span class="cb-off">Not ready</span></label>\n      </div>\n    </td>\n    <td><label class="ie-lbl ie-at">Artist<input class="inline-fi" id="ie-artist" value="').concat(esc(s.artist || ""), '" placeholder="Artist" autocomplete="off" ').concat(k, '></label>\n      <label class="ie-lbl ie-at">Tags<input class="inline-fi" id="ie-tags" value="').concat(esc(s.tags || ""), '" placeholder="Tags" autocomplete="off" ').concat(k, "></label></td>\n    ").concat(songsShowDur ? '<td class="dur-col"><input class="inline-fi inline-sm" id="ie-dur" value="'.concat(s.dur > 0 ? durFmt(s.dur) : "", '" placeholder="').concat(durFmt(DUR_DEFAULT), '" title="Duration, m:ss (rounded to a half minute; empty = ').concat(durFmt(DUR_DEFAULT), ')" ').concat(k, '><button type="button" class="btn btn-secondary btn-sm btn-icon" onclick="durGuessOne(\'ie-dur\')" title="Guess it from the web">\u{1F50D}</button></td>') : "", '\n    <td></td>\n    <td><div class="row-actions">\n      <button class="btn btn-primary   btn-sm btn-icon" onclick="saveInlineEdit(').concat(jsq(s.id), ')" title="Save">\u2713</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="cancelInlineEdit()"        title="Cancel">\u2715</button>\n    </div></td>\n  </tr>\n  <tr class="editing-row editing-row-crd">\n    <td colspan="').concat(songsShowDur ? 5 : 4, '">\n      <label class="crd-edit-label">Chord Sheet (CRD) \u2014 if filled in, this song opens in-app <span class="crd-btns"><button type="button" class="crd-expand-btn" onclick="guessLyricsInto(\'ie-crd\')" title="Look the lyrics up on the web (LRCLIB)">\u{1F50D} Lyrics</button><button type="button" class="crd-expand-btn" onclick="findOnUG(\'ie-crd\')" title="Open the chords search for this song: copy the chords there, then tap \u{1F4CB} Paste">\u{1F3B8} Find chords</button><button type="button" class="crd-expand-btn" onclick="pasteCrdInto(\'ie-crd\')" title="Paste chords copied from the chords app (or anywhere)">\u{1F4CB} Paste</button><button type="button" class="crd-expand-btn" onclick="openCrdEditor(\'ie-crd\')" title="Open full-page editor">\u2922 Full editor</button>').concat(trFormBtn("ie-", s), '</span></label>\n      <textarea class="inline-fi fi" id="ie-crd" rows="8" data-key="').concat(esc(sheetKeyFor(s)), '" placeholder="Paste or type a chord/lyric sheet\u2026">').concat(esc(sheetTextFor(s)), "</textarea>\n    </td>\n  </tr>");
}
function handleRowClick(e, id) {
  if (e.target.closest("button, a")) return;
  if (songsShowTags) return bulkToggle(id);
  startInlineEdit(id);
}
function handleInlineKey(e, id) {
  if (e.key === "Enter") saveInlineEdit(id);
  if (e.key === "Escape") cancelInlineEdit();
}
function startInlineEdit(id) {
  inlineEditId = id;
  renderSongs();
  setTimeout(() => {
    var _a2;
    return (_a2 = document.getElementById("ie-title")) == null ? void 0 : _a2.focus();
  }, 0);
}
let trPre = "", trLang = "", trNow = {};
function trBtnLangs(t) {
  return Object.keys(trClean(t) || {}).map((k) => k.toUpperCase()).join(" ");
}
function trFormBtn(pre, s) {
  return '<button type="button" class="crd-expand-btn" id="'.concat(pre, 'tr-btn" onclick="openTrans(\'').concat(pre, '\')" title="The words translated, for the translation screen">\u{1F310} <span>Translation</span> <span class="no-tr">').concat(esc(trBtnLangs(s.tr)), '</span></button><input type="hidden" id="').concat(pre, 'tr" value="').concat(esc(JSON.stringify(trClean(s.tr) || {})), '">');
}
function trFormGet(pre) {
  try {
    return trClean(JSON.parse(document.getElementById(pre + "tr").value || "{}"));
  } catch {
    return void 0;
  }
}
function trFormSet(pre, t) {
  document.getElementById(pre + "tr").value = JSON.stringify(trClean(t) || {});
  document.querySelector("#".concat(pre, "tr-btn .no-tr")).textContent = trBtnLangs(t);
}
function openTrans(pre) {
  var _a2;
  trPre = pre;
  trNow = trFormGet(pre) || {};
  let last = "";
  try {
    last = localStorage.getItem("rep_tr_lang") || "";
  } catch {
  }
  trLang = TR_LANGS.some((l) => l[0] === last) ? last : "it";
  if (!trNow[trLang]) trLang = Object.keys(trNow)[0] || trLang;
  document.getElementById("tr-title").textContent = ((_a2 = document.getElementById(pre + "title")) == null ? void 0 : _a2.value) || "";
  openModal("tr-modal");
  trPick(trLang);
}
function trPick(l) {
  trLang = l;
  try {
    localStorage.setItem("rep_tr_lang", l);
  } catch {
  }
  document.getElementById("tr-text").value = trNow[l] || "";
  trRenderLangs();
}
function trRenderLangs() {
  document.getElementById("tr-langs").innerHTML = TR_LANGS.map(([k, n]) => '<button type="button" class="btn btn-sm no-tr '.concat(k === trLang ? "btn-primary" : "btn-secondary", '" onclick="trPick(').concat(jsq(k), ')">').concat(esc(n)).concat(String(trNow[k] || "").trim() ? " \u2713" : "", "</button>")).join("");
}
function trTyped() {
  trNow[trLang] = document.getElementById("tr-text").value;
  trRenderLangs();
}
function closeTrans() {
  trFormSet(trPre, trNow);
  closeModal("tr-modal");
}
function saveInlineEdit(id) {
  var _a2, _b2, _c2, _d, _e, _f, _g, _h, _i, _j;
  const s = db.songs.find((x) => x.id === id);
  if (!s) return;
  const title = (_a2 = document.getElementById("ie-title")) == null ? void 0 : _a2.value.trim();
  if (!title) {
    toast("Title is required");
    return;
  }
  const durEl = document.getElementById("ie-dur"), dur = durEl ? durParse(durEl.value) : void 0;
  if (dur === null) {
    toast("Duration: type it as m:ss, e.g. 3:30");
    return;
  }
  s.title = title;
  if (dur !== void 0) {
    if (dur) s.dur = dur;
    else delete s.dur;
  }
  s.artist = tagList((_b2 = document.getElementById("ie-artist")) == null ? void 0 : _b2.value).join(", ");
  s.tags = tagList((_c2 = document.getElementById("ie-tags")) == null ? void 0 : _c2.value).join(", ");
  songSplit(s);
  s.harp = harpValue(!!((_d = document.getElementById("ie-harp")) == null ? void 0 : _d.checked), s.key, s.harp);
  s.origKey = ((_e = document.getElementById("ie-orig")) == null ? void 0 : _e.value.trim()) || "";
  saveBandKeyCapo(
    s,
    (_f = document.getElementById("ie-key")) == null ? void 0 : _f.value,
    (_g = document.getElementById("ie-capo")) == null ? void 0 : _g.value,
    ((_h = document.getElementById("ie-crd")) == null ? void 0 : _h.value) || "",
    formSheetKey("ie-")
  );
  s.tryOut = !((_i = document.getElementById("ie-tryout")) == null ? void 0 : _i.checked);
  s.lyricsOnly = !!((_j = document.getElementById("ie-lyrics")) == null ? void 0 : _j.checked);
  trCopy(s, { tr: trFormGet("ie-") });
  inlineEditId = null;
  save();
  renderAll();
  toast("Song updated");
}
function cancelInlineEdit() {
  inlineEditId = null;
  renderSongs();
}
function resetSongForm() {
  document.getElementById("song-modal-title").textContent = "Add Song";
  document.getElementById("f-title").value = "";
  document.getElementById("f-artist").value = "";
  document.getElementById("f-tags").value = "";
  document.getElementById("f-key").value = "";
  document.getElementById("f-orig").value = "";
  document.getElementById("f-play").textContent = "";
  document.getElementById("f-capo").value = "";
  document.getElementById("f-harp").checked = false;
  document.getElementById("f-crd").value = "";
  trFormSet("f-", null);
  delete document.getElementById("f-crd").dataset.key;
  document.getElementById("f-tryout").checked = false;
  document.getElementById("f-lyrics").checked = false;
  document.getElementById("f-mine").checked = !iAmLead();
}
function openSongModal() {
  resetSongForm();
  openModal("song-modal");
  document.getElementById("f-title").focus();
  dupOpen("f-");
}
let catCache = null;
async function catLoad() {
  const cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token) || catCache && Date.now() - catCache.at < 3e5) return;
  try {
    const c = await repoGetFile(cfg, SONGS_FILE);
    catCache = { at: Date.now(), songs: (c == null ? void 0 : c.songs) || {} };
  } catch {
  }
}
async function catPeopleLoad(cfg) {
  if (!catPeople || Date.now() - catPeople.at > 3e5) catPeople = await catPeopleRead(cfg).catch(() => ({ at: Date.now(), songs: {} }));
}
function dupKey(t) {
  const k = lrcNorm(t);
  return k.replace(/^(the|an?) (?=.)/, "");
}
function dupNear(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > max) return false;
    row = next;
  }
  return row[b.length] <= max;
}
function dupRank(q, t) {
  if (!q || !t) return 0;
  if (q === t) return 3;
  const n = Math.min(q.length, t.length), digits = (x) => x.replace(/\D+/g, " ").trim();
  if (n >= 8 && digits(q) === digits(t) && dupNear(q, t, n >= 14 ? 2 : 1)) return 2;
  if (q.length >= 2 && t.includes(q)) return 1;
  return t.length >= 4 && t.length * 2 >= q.length && (" " + q + " ").includes(" " + t + " ") ? 1 : 0;
}
function dupFind(title, artist) {
  const q = dupKey(title);
  if (!q) return [];
  const names = (a) => tagList(a).map((x) => lrcNorm(x)).filter(Boolean), qa = names(artist), out = [], seen = /* @__PURE__ */ new Set();
  const add = (id, c, where, by) => {
    if (seen.has(id)) return;
    seen.add(id);
    const rank = dupRank(q, dupKey(c.title));
    if (!rank) return;
    const ca = names(c.artist), artistOk = !qa.length || !ca.length || qa.some((a) => ca.some((b) => a.includes(b) || b.includes(a)));
    out.push({ id, c, rank, where, ...by ? { by } : {}, same: rank >= 2 && artistOk });
  };
  db.songs.forEach((s) => {
    if (!s.tmp) add(s.id, s, s.hidden ? "hidden" : s.mine ? "mine" : "band");
  });
  Object.entries((catCache == null ? void 0 : catCache.songs) || {}).forEach(([id, c]) => add(id, c, "cat"));
  Object.entries((catPeople == null ? void 0 : catPeople.songs) || {}).forEach(([id, p]) => add(id, p.e, "person", p.by));
  return out.sort((a, b) => b.same - a.same || b.rank - a.rank || (a.c.title || "").localeCompare(b.c.title || ""));
}
function dupForm(pre) {
  return dupFind(document.getElementById(pre + "title").value, document.getElementById(pre + "artist").value);
}
async function dupOpen(pre) {
  dupRender(pre);
  await catLoad();
  dupRender(pre);
  const cfg = getGithubConfig();
  if (cfg == null ? void 0 : cfg.token) {
    await catPeopleLoad(cfg);
    dupRender(pre);
  }
}
function dupRender(pre) {
  const box = document.getElementById(pre + "dups");
  if (!box) return;
  const note = { band: "\u2713 already in this band", mine: "\u{1F464} already in My songs", hidden: "\u{1F648} hidden here: tap to bring back", cat: "\u{1F4DA} tap to use it" };
  const hits = dupForm(pre).slice(0, 6);
  box.innerHTML = hits.length ? '<div class="cat-hits-h">'.concat(hits[0].same ? "This song already exists:" : "Similar songs:", "</div>") + hits.map((h) => {
    const pick = h.where !== "band" && h.where !== "mine", sub = songTagsText(h.c);
    return "<".concat(pick ? 'button type="button" onclick="dupPick('.concat(jsq(h.id), ",").concat(jsq(pre), ')"') : "div", ' class="cat-hit"><b class="no-tr">').concat(esc(h.c.title || ""), "</b>").concat(sub ? ' <span class="adm-dim no-tr">'.concat(esc(sub), "</span>") : "").concat(h.c.crd ? " \u{1F3B8}" : "", ' <span class="adm-dim">').concat(h.by ? "\u{1F464} ".concat(esc(h.by), "'s: tap to use it") : note[h.where], "</span></").concat(pick ? "button" : "div", ">");
  }).join("") : "";
}
function dupPick(id, pre) {
  if (document.getElementById(pre + "crd").value.trim() && !confirm("Use the song that already exists? The chords in this form are not kept.")) return;
  catPick(id, document.getElementById(pre + "mine").checked ? "mine" : "band");
}
function dupConfirm(pre) {
  const h = dupForm(pre).find((x) => x.same);
  if (!h) return true;
  const t = h.c.title;
  return confirm({
    band: '"'.concat(t, '" is already in this band. Add it again as a separate song?'),
    mine: '"'.concat(t, '" is already in your \u{1F464} My songs. Add it again as a separate song?'),
    hidden: '"'.concat(t, '" already exists, hidden in this band. Add it again as a separate song?')
  }[h.where] || '"'.concat(t, '" already exists in \u{1F4DA} Other songs. Add it again as a separate song?'));
}
function catPick(id, as) {
  var _a2, _b2, _c2;
  const done = () => {
    save();
    renderAll();
    closeModal("song-modal");
    closeModal("ug-import-modal");
    renderCatModal();
  };
  const hid = db.songs.find((x) => x.id === id && x.hidden);
  if (hid) {
    delete hid.hidden;
    done();
    toast('"'.concat(hid.title, '" is back').concat(iAmLead() ? "" : " \u2014 \u21BB Sync proposes it"));
    return;
  }
  const pp = !((_a2 = catCache == null ? void 0 : catCache.songs) == null ? void 0 : _a2[id]) ? (_b2 = catPeople == null ? void 0 : catPeople.songs) == null ? void 0 : _b2[id] : null;
  const c = ((_c2 = catCache == null ? void 0 : catCache.songs) == null ? void 0 : _c2[id]) || (pp == null ? void 0 : pp.e);
  if (!c) return;
  if (db.songs.some((x) => x.id === id)) return;
  const mine = as === "mine";
  const s = catSong(id, c, db.tuneUp, mine);
  if (pp) {
    s.land = mineSig(c);
    if (mine && !iAmLead()) {
      delete s.ref;
      s.share = true;
    }
  }
  db.songs.push(s);
  done();
  toast(mine ? '"'.concat(s.title, '" is in \u{1F464} My songs') : iAmLead() ? '"'.concat(s.title, '" added to the band \u2014 \u21BB Sync to share it') : '"'.concat(s.title, '" added \u2014 \u21BB Sync proposes it to the band'), 3500);
}
let catNote = "";
let catBands = null;
async function bandSongsRead(cfg) {
  const h = { "Authorization": "token ".concat(cfg.token), "Accept": "application/vnd.github.v3+json" };
  const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(DATA_REPO, "/contents/?ref=").concat(encodeURIComponent(DATA_BRANCH), "&_=").concat(Date.now()), { headers: h, cache: "no-store" });
  if (!r.ok) throw new Error("list ".concat(r.status));
  const ids = (await r.json()).map((f) => {
    var _a2;
    return (_a2 = /^band_(.+)\.json$/.exec(f.name)) == null ? void 0 : _a2[1];
  }).filter(Boolean);
  const files = await Promise.all(ids.map((id) => repoGetFile(cfg, "band_".concat(id, ".json"))));
  return ids.map((id, i) => {
    var _a2, _b2;
    return { id, name: ((_a2 = files[i]) == null ? void 0 : _a2.name) || id, songs: new Set(Object.entries(((_b2 = files[i]) == null ? void 0 : _b2.songs) || {}).filter(([, b]) => !b.hidden).map(([k]) => k)) };
  });
}
const adminSongs = (cat) => new Set(Object.keys((cat == null ? void 0 : cat.songs) || {}));
async function openCatModal() {
  openModal("cat-modal");
  document.getElementById("cat-q").value = "";
  document.getElementById("cat-body").innerHTML = '<div class="adm-dim">Loading\u2026</div>';
  const sel = document.getElementById("cat-where");
  const fill = () => {
    const was = sel.value;
    sel.innerHTML = '<option value="">Every other song</option><option value="!">\u{1F648} Hidden in this band</option><option value="-">No band plays it</option>' + ((catBands == null ? void 0 : catBands.list) || []).filter((b) => b.id !== PROFILE).map((b) => '<option value="'.concat(esc(b.id), '">In ').concat(esc(b.name), "</option>")).join("");
    sel.value = was;
    if (sel.selectedIndex < 0) sel.value = "";
  };
  fill();
  sel.value = "";
  catNote = "";
  const cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) {
    catNote = noToken();
    renderCatModal();
    return;
  }
  await catLoad();
  if (!catCache) {
    catNote = "Can't read the song list \u2014 check the connection";
    renderCatModal();
    return;
  }
  if (!catBands || Date.now() - catBands.at > 3e5) {
    try {
      catBands = { at: Date.now(), list: await bandSongsRead(cfg) };
    } catch {
      catBands = null;
    }
  }
  await catPeopleLoad(cfg);
  fill();
  renderCatModal();
}
function renderCatModal() {
  const box = document.getElementById("cat-body");
  if (!box || document.getElementById("cat-modal").classList.contains("hidden") || !catCache && !catNote) return;
  const q = (document.getElementById("cat-q").value || "").trim().toLowerCase(), where = document.getElementById("cat-where").value;
  const have = new Map(db.songs.map((x) => [x.id, x])), others = ((catBands == null ? void 0 : catBands.list) || []).filter((b) => b.id !== PROFILE);
  const cat = (catCache == null ? void 0 : catCache.songs) || {}, hidden = db.songs.filter((s) => s.hidden && !s.tmp).map((s) => [s.id, s]);
  const rows = [...hidden, ...Object.entries(cat).filter(([id]) => !have.has(id))].filter(([id, c]) => {
    if (where === "!") {
      if (!have.has(id)) return false;
    }
    if (q && !((c.title || "") + " " + songTagsText(c)).toLowerCase().includes(q)) return false;
    const inB = others.filter((b) => b.songs.has(id));
    return !where || where === "!" || (where === "-" ? !inB.length : inB.some((b) => b.id === where));
  });
  if (where === "" || where === "-") for (const [id, p] of Object.entries((catPeople == null ? void 0 : catPeople.songs) || {})) {
    if (cat[id] || have.has(id)) continue;
    if (q && !((p.e.title || "") + " " + songTagsText(p.e)).toLowerCase().includes(q)) continue;
    rows.push([id, p.e, p.by]);
  }
  rows.sort((a, b) => (a[1].title || "").localeCompare(b[1].title || ""));
  const lead = iAmLead();
  box.innerHTML = rows.length ? rows.slice(0, 200).map(([id, c, by]) => {
    var _a2;
    const inB = others.filter((b) => b.songs.has(id)).map((b) => b.name), hid = (_a2 = have.get(id)) == null ? void 0 : _a2.hidden;
    return '<div class="cat-row"><div class="cat-row-t"><b>'.concat(esc(c.title || ""), "</b>").concat(c.crd ? " \u{1F3B8}" : "", '<div class="adm-dim">').concat(esc(songTagsText(c))).concat(songTagsText(c) ? " \xB7 " : "").concat(by ? "\u{1F464} " + esc(by) + "'s" : hid ? "\u{1F648} hidden in this band" : inB.length ? "in " + esc(inB.join(", ")) : "no band", '</div></div>\n      <div class="cat-row-b">').concat(hid ? '<button class="btn btn-secondary btn-sm" onclick="catPick('.concat(jsq(id), ",'band')\">").concat(lead ? "Bring back" : "\u{1F4E4} Propose bringing back", "</button>") : '<button class="btn btn-secondary btn-sm" onclick="catPick('.concat(jsq(id), ",'band')\" title=\"").concat(lead ? "Add it to this band (\u21BB Sync to share)" : "Propose it to this band (sent with your next \u21BB Sync)", '">').concat(lead ? "+ Band" : "\u{1F4E4} Propose", '</button>\n           <button class="btn btn-secondary btn-sm" onclick="catPick(').concat(jsq(id), ',\'mine\')" title="Add it to \u{1F464} My songs: only you see it">\u{1F464} Mine</button>'), "</div></div>");
  }).join("") + (rows.length > 200 ? '<div class="adm-dim">\u2026and '.concat(rows.length - 200, " more: search to narrow</div>") : "") : catNote ? "" : '<div class="adm-dim">No songs here</div>';
  if (catNote) box.innerHTML += '<div class="adm-dim">'.concat(esc(catNote), "</div>");
}
let catPeople = null;
async function catPeopleRead(cfg, withMe) {
  const headers = { "Authorization": "token ".concat(cfg.token), "Accept": "application/vnd.github.v3+json" };
  await ghLoginEnsure(cfg);
  const pre = DATA_NS ? "user-next/" : "user/", me = dataLogin(cfg);
  const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/git/matching-refs/heads/").concat(pre), { headers, cache: "no-store" });
  const logins = r.ok ? (await r.json()).map((x) => x.ref.replace(/^refs\/heads\//, "").slice(pre.length)).filter((l) => l && (withMe || l !== me)) : [];
  const files = await Promise.all(logins.map((l) => repoGetFile(cfg, "mine_".concat(l, ".json"), pre + l, PERSONAL_REPO).catch(() => null)));
  const songs = {};
  logins.forEach((by, i) => {
    var _a2;
    return Object.entries(((_a2 = files[i]) == null ? void 0 : _a2.songs) || {}).forEach(([id, e]) => {
      if (!e || e.ref) return;
      const was = songs[id];
      if (!was || was.e.share && !e.share) songs[id] = { e, by: e.share ? (was == null ? void 0 : was.by) || by : by, shared: !!((was == null ? void 0 : was.shared) || e.share) };
      else if (e.share) was.shared = true;
    });
  });
  return { at: Date.now(), songs };
}
async function sharePickUp(cfg, catJson) {
  let people;
  try {
    people = await catPeopleRead(cfg, true);
  } catch {
    return 0;
  }
  catJson.songs = catJson.songs || {};
  let n = 0;
  for (const [id, p] of Object.entries(people.songs)) {
    if (!p.shared || catJson.songs[id]) continue;
    const e = p.e, c = { origKey: e.origKey || "", crd: e.crd || "", crdKey: e.crd ? e.crdKey || null : null, land: mineSig(e) };
    V2_CAT_FIELDS.forEach((f) => {
      c[f] = e[f] || "";
    });
    trCopy(c, e);
    catJson.songs[id] = c;
    n++;
  }
  return n;
}
function helpTab(t) {
  document.querySelectorAll("#help-modal .help-tabs .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.h === t));
  document.getElementById("help-mate").classList.toggle("hidden", t !== "mate");
  document.getElementById("help-lead").classList.toggle("hidden", t !== "lead");
}
function catSong(id, c, tuneUp, mine) {
  const s = { id, title: c.title || "", artist: c.artist || "", tags: c.tags || "", origKey: c.origKey || "", key: c.origKey || "", capo: "", harp: "", tryOut: true };
  const play = playKeyFor(s, tuneUp);
  s.crd = c.crdKey && play ? crdInKey(c.crd || "", c.crdKey, play) : c.crd || "";
  trCopy(s, c);
  if (mine) {
    s.mine = true;
    s.ref = true;
  }
  return s;
}
function saveSong() {
  const title = document.getElementById("f-title").value.trim();
  if (!title) {
    toast("Title is required");
    return;
  }
  if (!dupConfirm("f-")) return;
  db.songs.push({
    id: uid(),
    title,
    artist: tagList(document.getElementById("f-artist").value).join(", "),
    tags: tagList(document.getElementById("f-tags").value).join(", "),
    key: document.getElementById("f-key").value.trim(),
    capo: document.getElementById("f-capo").value.trim(),
    harp: harpValue(document.getElementById("f-harp").checked, document.getElementById("f-key").value.trim()),
    origKey: document.getElementById("f-orig").value.trim(),
    crd: formSheetToPlay("f-"),
    tryOut: !document.getElementById("f-tryout").checked,
    lyricsOnly: document.getElementById("f-lyrics").checked,
    ...trFormGet("f-") ? { tr: trFormGet("f-") } : {},
    ...document.getElementById("f-mine").checked ? { mine: true } : {}
  });
  save();
  renderAll();
  closeModal("song-modal");
  toast("Song added");
}
function toggleSongTryOut(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!s) return;
  s.tryOut = !s.tryOut;
  save();
  renderAll();
}
function toggleSongHarp(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!s) return;
  s.harp = harpValue(!s.harp, s.key);
  save();
  renderAll();
}
function toggleSongLyricsOnly(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!s) return;
  s.lyricsOnly = !s.lyricsOnly;
  save();
  renderAll();
}
function deleteSong(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!s) return;
  if (s.ref) {
    if (!confirm('Remove "'.concat(s.title, '" from My songs? The song itself stays in the catalogue (\u{1F4DA} Other songs).'))) return;
    db.songs = db.songs.filter((x) => x.id !== id);
    save();
    renderAll();
    toast("Removed from My songs");
    return;
  }
  if (s.mine) {
    if (!confirm('Delete "'.concat(s.title, "\" from My songs? Only you have it, so it's gone for good after your next \u21BB Sync."))) return;
    db.songs = db.songs.filter((x) => x.id !== id);
    save();
    renderAll();
    toast("Song deleted");
    return;
  }
  if (!confirm('Hide "'.concat(s.title, '" from this band? It stays in the catalogue (and in other bands), setlists that use it show it greyed, and you can bring it back from \u{1F4DA} Other songs.'))) return;
  s.hidden = true;
  save();
  renderAll();
  toast("Song hidden \u2014 \u{1F4DA} Other songs brings it back");
  liveSongDeleted(id);
}
function visibleSongs() {
  return db.songs.filter((s) => !s.hidden && !s.tmp);
}
function iAmLead() {
  if (liveSignedIn() && fbIsAdmin === false && fbRole !== null && fbRole !== "lead") return false;
  if (isAdmin()) return true;
  const list = myBandList();
  return list ? myBandRole() === "lead" : true;
}
function mineToBand(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!(s == null ? void 0 : s.mine)) return;
  if (s.ref) {
    if (!confirm('Put "'.concat(s.title, '" ').concat(s.bandHidden ? "back " : "", "in the band? Everyone in the band sees it after your next \u21BB Sync."))) return;
    if (s.bandEntry) V2_BAND_SONG_FIELDS.forEach((f) => {
      if (f === "hidden") return;
      if (s.bandEntry[f] === void 0) delete s[f];
      else s[f] = s.bandEntry[f];
    });
    ["mine", "ref", "bandHidden", "bandEntry", "propose"].forEach((f) => delete s[f]);
    save();
    renderAll();
    toast("In the band now \u2014 \u21BB Sync to share it");
    return;
  }
  const src = mineSource(s);
  if (src) {
    if (!confirm("Replace the band's \"".concat(src.title, '" with your version? Everyone gets it after your next \u21BB Sync; your \u{1F464} copy goes.'))) return;
    mineCopyToBand(s, src);
    save();
    renderAll();
    toast("The band's song has your version now \u2014 \u21BB Sync to share it", 3500);
    return;
  }
  if (!confirm('Add "'.concat(s.title, '" to the band? Everyone in the band sees it after your next \u21BB Sync.'))) return;
  delete s.mine;
  delete s.propose;
  save();
  renderAll();
  toast("In the band now \u2014 \u21BB Sync to share it");
}
let toMeId = null;
function songCopyToMine(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!s || s.mine) return;
  toMeId = id;
  const twin = db.songs.find((x) => x.mine && !x.hidden && (x.title || "").trim().toLowerCase() === (s.title || "").trim().toLowerCase());
  document.getElementById("tome-title").textContent = s.title || "";
  document.getElementById("tome-note").textContent = (twin ? "You already have a \u{1F464} song with this title. " : "") + (iAmLead() ? "" : "As a mate, hiding it from the band goes to the leads as a proposal.");
  openModal("tome-modal");
}
function songToMineGo(move) {
  const s = db.songs.find((x) => x.id === toMeId);
  closeModal("tome-modal");
  if (!s || s.mine) return;
  if (move) songMoveToMine(s);
  else songMineCopy(s);
  if (move) liveSongDeleted(s.id);
  save();
  renderAll();
  toast(move ? "Moved to \u{1F464} My songs, out of the band".concat(iAmLead() ? "" : " (proposed)", " \u2014 \u21BB Sync to keep it") : "Copied into \u{1F464} My songs \u2014 \u21BB Sync to keep it", 4e3);
}
function songMoveToMine(s) {
  s.bandEntry = {};
  V2_BAND_SONG_FIELDS.forEach((f) => {
    if (s[f] !== void 0) s.bandEntry[f] = s[f];
  });
  delete s.hidden;
  delete s.bandEntry.hidden;
  s.mine = true;
  s.ref = true;
  s.bandHidden = true;
  return s;
}
function songMineCopy(s) {
  const { hidden, propose, ...rest } = JSON.parse(JSON.stringify(s));
  const c = { ...rest, id: uid(), mine: true, from: s.id, fromSha: db.baseSha || null, fromSig: followSig(s) };
  db.songs.push(c);
  return c;
}
function mineSource(s) {
  return (s == null ? void 0 : s.mine) && s.from ? db.songs.find((x) => x.id === s.from && !x.mine && !x.hidden) || null : null;
}
function mineCopyToBand(c, b) {
  const skip = ["id", "mine", "propose", "hidden", ...MINE_LINK];
  for (const [f, v] of Object.entries(JSON.parse(JSON.stringify(c)))) if (!skip.includes(f)) b[f] = v;
  db.songs = db.songs.filter((x) => x !== c);
}
function mineProposeToggle(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!(s == null ? void 0 : s.mine)) return;
  if (s.propose) delete s.propose;
  else s.propose = true;
  save();
  renderAll();
  toast(s.propose ? "Proposed: it goes to the band's leads with your next \u21BB Sync" : "Proposal withdrawn (with your next \u21BB Sync)", 3500);
}
const propNorm = (v) => v === void 0 || v === null || v === false ? "" : v;
const propEq = (a, b) => JSON.stringify(propNorm(a)) === JSON.stringify(propNorm(b));
function proposalOps(base, cur, refused, fromBase, d = db) {
  var _a2, _b2, _c2, _d, _e, _f, _g, _h, _i;
  const ops = [], bc = ((_a2 = base.cat) == null ? void 0 : _a2.songs) || {}, bb = ((_b2 = base.band) == null ? void 0 : _b2.songs) || {}, cc = ((_c2 = cur.cat) == null ? void 0 : _c2.songs) || {}, cb = ((_d = cur.band) == null ? void 0 : _d.songs) || {};
  for (const s of d.songs) {
    if (s.ref) {
      const c02 = bc[s.id] || cc[s.id];
      if (c02 && cc[s.id]) {
        const op2 = songEditOp(s, s.id, c02, {}, cc, {}, refused, V2_BAND_SONG_FIELDS, d.tuneUp);
        if (op2) ops.push({ ...op2, cat: true });
      }
      if (cb[s.id]) {
        const want = s.propose ? "" : s.bandHidden ? true : null, now = propNorm(cb[s.id].hidden), was = propNorm((_e = bb[s.id]) == null ? void 0 : _e.hidden);
        if (want !== null && !propEq(now, want) && !refused.has("".concat(s.id, "|hidden|").concat(JSON.stringify(want)))) ops.push({ type: "editSong", id: s.id, title: s.title, changes: { hidden: { from: was, to: want } }, ...want === true ? { move: true } : {} });
      } else if (s.propose) ops.push({ type: "addSong", id: s.id, song: mineEntry(s, d.tuneUp) });
      continue;
    }
    if (s.mine) {
      if (!s.propose) continue;
      if (s.from && cb[s.from] && cc[s.from]) {
        const fb = s.fromSha && (fromBase == null ? void 0 : fromBase[s.fromSha]) || base;
        const c02 = ((_g = (_f = fb.cat) == null ? void 0 : _f.songs) == null ? void 0 : _g[s.from]) || bc[s.from] || cc[s.from], b02 = ((_i = (_h = fb.band) == null ? void 0 : _h.songs) == null ? void 0 : _i[s.from]) || bb[s.from] || cb[s.from];
        const op2 = songEditOp(s, s.from, c02, b02, cc, cb, refused, ["hidden"], d.tuneUp);
        if (op2) ops.push({ ...op2, copy: s.id });
        continue;
      }
      if (!cb[s.id]) ops.push({ type: "addSong", id: s.id, song: mineEntry(s, d.tuneUp) });
      continue;
    }
    const c0 = bc[s.id], b0 = bb[s.id];
    if (!c0 || !b0) {
      if (!cb[s.id]) ops.push({ type: "addSong", id: s.id, song: mineEntry(s, d.tuneUp) });
      continue;
    }
    const op = songEditOp(s, s.id, c0, b0, cc, cb, refused, [], d.tuneUp);
    if (op) ops.push(op);
  }
  return [...ops, ...setlistOps(base, cur, refused, d)];
}
function songEditOp(s, id, c0, b0, cc, cb, refused, skip, tune = db.tuneUp) {
  var _a2, _b2;
  const changes = {};
  const add = (f, from, to, now, extra) => {
    if (propEq(from, to) || propEq(now, to) || refused.has("".concat(id, "|").concat(f, "|").concat(JSON.stringify(propNorm(to))))) return;
    changes[f] = { from: propNorm(from), to: propNorm(to), ...extra };
  };
  [...V2_CAT_FIELDS, "origKey"].filter((f) => f !== "artist" || s.artist !== void 0).forEach((f) => {
    var _a3;
    return add(f, c0[f] || "", s[f] || "", ((_a3 = cc[id]) == null ? void 0 : _a3[f]) || "");
  });
  add("tr", trClean(c0.tr), trClean(s.tr), trClean((_a2 = cc[id]) == null ? void 0 : _a2.tr));
  const play = playKeyFor(s, tune);
  if (c0.crdKey && play) {
    if (crdInKey(c0.crd || "", c0.crdKey, play) !== (s.crd || "")) {
      const to = crdInKey(s.crd || "", play, c0.crdKey), now = cc[id] ? crdInKey(cc[id].crd || "", cc[id].crdKey || c0.crdKey, c0.crdKey) : "";
      add("crd", c0.crd || "", to, now, { key: c0.crdKey });
    }
  } else add("crd", c0.crd || "", s.crd || "", ((_b2 = cc[id]) == null ? void 0 : _b2.crd) || "", { key: play || null });
  V2_BAND_SONG_FIELDS.filter((f) => !skip.includes(f)).forEach((f) => {
    var _a3;
    return add(f, b0[f], s[f], (_a3 = cb[id]) == null ? void 0 : _a3[f]);
  });
  return Object.keys(changes).length ? { type: "editSong", id, title: s.title, changes } : null;
}
const propSharedFields = (op) => op.type === "editSong" ? Object.keys(op.changes || {}).filter((f) => !V2_BAND_SONG_FIELDS.includes(f)) : [];
function sharedOp(s, id, cc, refused, tune) {
  const op = songEditOp(s, id, cc[id], {}, cc, {}, refused, V2_BAND_SONG_FIELDS, tune);
  return op && { ...op, cat: true };
}
function propSplit(ops, others, cc, d, refused) {
  const own = [], adm = [];
  for (const op of ops) {
    if (!/Song$/.test(op.type) || !others.has(op.id) || !cc[op.id]) {
      own.push(op);
      continue;
    }
    if (op.type === "editSong") {
      const pick = (fs) => {
        const c2 = {};
        fs.forEach((f) => {
          c2[f] = op.changes[f];
        });
        return c2;
      }, sh = propSharedFields(op), rest = Object.keys(op.changes || {}).filter((f) => !sh.includes(f));
      if (sh.length) {
        const { move, ...o } = op;
        adm.push({ ...o, changes: pick(sh), cat: true });
      }
      if (rest.length) own.push({ ...op, changes: pick(rest) });
      continue;
    }
    const c = cc[op.id], song = { ...op.song, origKey: c.origKey || "", crd: c.crd || "", crdKey: c.crdKey || null };
    V2_CAT_FIELDS.forEach((f) => {
      song[f] = c[f] || "";
    });
    trCopy(song, c);
    own.push({ ...op, song });
    const s = d.songs.find((x) => x.id === op.id), e = s && !ops.some((o) => o.cat && o.id === op.id) && sharedOp(s, op.id, cc, refused, d.tuneUp);
    if (e) adm.push(e);
  }
  return { own, adm };
}
function bandCat(cat, band) {
  const songs = { ...(cat == null ? void 0 : cat.songs) || {} };
  for (const [id, be] of Object.entries((band == null ? void 0 : band.songs) || {})) if ((be == null ? void 0 : be.ver) && songs[id]) songs[id] = { ...songs[id], ...be.ver };
  return { ...cat || {}, songs };
}
function opVer(op) {
  const v = {};
  for (const [f, ch] of Object.entries((op == null ? void 0 : op.changes) || {})) if (f === "crd") {
    v.crd = ch.to;
    v.crdKey = ch.to ? ch.key || null : null;
  } else v[f] = ch.to;
  return v;
}
function verClear(be, op) {
  if (!(be == null ? void 0 : be.ver)) return false;
  const v = opVer(op);
  let hit = false;
  for (const f of Object.keys(v)) if (f !== "crdKey" && f in be.ver && propEq(be.ver[f], v[f])) {
    delete be.ver[f];
    if (f === "crd") delete be.ver.crdKey;
    hit = true;
  }
  if (!Object.keys(be.ver).length) delete be.ver;
  return hit;
}
function verSettle(out, cat, eff, band, d, edits, adm) {
  const raw = (cat == null ? void 0 : cat.songs) || {}, held = [], vers = {}, done = /* @__PURE__ */ new Set();
  Object.entries((band == null ? void 0 : band.songs) || {}).forEach(([id, be]) => {
    if ((be == null ? void 0 : be.ver) && raw[id]) vers[id] = { ...be.ver };
  });
  for (const id of edits.filter((x) => adm.has(x))) {
    const s = d.songs.find((x) => x.id === id), n = /* @__PURE__ */ new Set();
    out.cat.songs[id] = raw[id];
    done.add(id);
    if (!sharedOp(s, id, eff.songs, n, d.tuneUp)) continue;
    held.push(id);
    if (!s.ref) vers[id] = opVer(sharedOp(s, id, raw, n, d.tuneUp));
  }
  for (const id of Object.keys(vers)) {
    const e = eff.songs[id], n = out.cat.songs[id];
    if (!done.has(id) && n) {
      const c = { ...raw[id] };
      for (const fs of [["title"], ["artist"], ["tags"], ["origKey"], ["tr"], ["crd", "crdKey"]]) if (fs.some((f) => !propEq(n[f], e[f]))) fs.forEach((f) => {
        c[f] = n[f];
        delete vers[id][f];
      });
      out.cat.songs[id] = c;
    }
    if (out.band.songs[id] && Object.keys(vers[id]).length) out.band.songs[id].ver = vers[id];
  }
  return held;
}
function sharedEdits(d, cat, out) {
  const was = (cat == null ? void 0 : cat.songs) || {};
  return d.songs.filter((s) => (!s.mine || s.ref) && was[s.id] && JSON.stringify(was[s.id]) !== JSON.stringify(out.songs[s.id])).map((s) => s.id);
}
const SL_FIELDS = ["name", "type", "date", "liveType", "img"];
const SL_ITEM_FIELDS = ["type", "songId", "altSongId", "useAlt", "name", "reqs", "encore", "text"];
const slItem = (it) => {
  const o = {};
  SL_ITEM_FIELDS.forEach((f) => {
    const v = propNorm(it[f]);
    if (v !== "") o[f] = v;
  });
  return o;
};
const slSig = (sl) => JSON.stringify([SL_FIELDS.map((f) => propNorm(sl == null ? void 0 : sl[f])), ((sl == null ? void 0 : sl.items) || []).map((it) => [it.iid, slItem(it)])]);
function setlistOps(base, cur, refused, d = db) {
  var _a2, _b2;
  const ops = [], bs = new Map((((_a2 = base.band) == null ? void 0 : _a2.setlists) || []).map((sl) => [sl.id, slIids(JSON.parse(JSON.stringify(sl)))]));
  const cs = new Map((((_b2 = cur.band) == null ? void 0 : _b2.setlists) || []).map((sl) => [sl.id, slIids(JSON.parse(JSON.stringify(sl)))]));
  const keep = (op) => {
    const k = "set|" + JSON.stringify(op);
    if (!refused.has(k)) ops.push(op);
  };
  const band = d.setlists.filter((sl) => !sl.mine);
  band.forEach((sl) => (sl.items || []).forEach((it) => {
    if (!it.iid) it.iid = uid();
  }));
  for (const sl of band) {
    const b = bs.get(sl.id), c = cs.get(sl.id);
    if (c && slSig(c) === slSig(sl)) continue;
    if (!b) {
      if (!c) keep({ type: "addSetlist", id: sl.id, name: sl.name, setlist: { ...JSON.parse(JSON.stringify(sl)), items: sl.items.map((it) => ({ iid: it.iid, ...slItem(it) })) } });
      continue;
    }
    if (slSig(b) === slSig(sl)) continue;
    const fields = {};
    SL_FIELDS.forEach((f) => {
      if (!propEq(b[f], sl[f]) && !propEq(c == null ? void 0 : c[f], sl[f])) fields[f] = { from: propNorm(b[f]), to: propNorm(sl[f]) };
    });
    const bi = new Map(b.items.map((it) => [it.iid, it])), li = new Set(sl.items.map((it) => it.iid));
    const items = [];
    b.items.forEach((it) => {
      if (!li.has(it.iid)) items.push({ op: "remove", iid: it.iid, item: slItem(it) });
    });
    const A = b.items.map((it) => it.iid).filter((x) => li.has(x)), B = sl.items.map((it) => it.iid).filter((x) => bi.has(x));
    const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const stay = /* @__PURE__ */ new Set();
    for (let i = 0, j = 0; i < A.length && j < B.length; ) {
      if (A[i] === B[j]) {
        stay.add(A[i]);
        i++;
        j++;
      } else if (L[i + 1][j] >= L[i][j + 1]) i++;
      else j++;
    }
    sl.items.forEach((it, k) => {
      const after = k ? sl.items[k - 1].iid : null;
      if (!bi.has(it.iid)) {
        items.push({ op: "insert", iid: it.iid, after, item: slItem(it) });
        return;
      }
      if (!stay.has(it.iid)) items.push({ op: "move", iid: it.iid, after, item: slItem(it) });
      const was = slItem(bi.get(it.iid)), now = slItem(it), ch = {};
      SL_ITEM_FIELDS.forEach((f) => {
        if (!propEq(was[f], now[f])) ch[f] = { from: propNorm(was[f]), to: propNorm(now[f]) };
      });
      if (Object.keys(ch).length) items.push({ op: "set", iid: it.iid, item: now, changes: ch });
    });
    if (Object.keys(fields).length || items.length) keep({ type: "editSetlist", id: sl.id, name: sl.name, fields, items });
  }
  for (const [id, b] of bs) if (!band.some((sl) => sl.id === id) && cs.has(id)) keep({ type: "deleteSetlist", id, name: b.name });
  return ops;
}
function setlistApply(sl, op, picks = {}) {
  slIids(sl);
  const find = (iid) => sl.items.findIndex((it) => it.iid === iid);
  const place = (it, after) => {
    const k = after == null ? -1 : find(after);
    sl.items.splice(k < 0 && after != null ? sl.items.length : k + 1, 0, it);
  };
  for (const [f, ch] of Object.entries(op.fields || {})) {
    if (picks[f] === "now") continue;
    if (ch.to === "") delete sl[f];
    else sl[f] = ch.to;
  }
  for (const x of op.items || []) {
    const k = find(x.iid);
    if (x.op === "remove") {
      if (k >= 0) sl.items.splice(k, 1);
      continue;
    }
    if (x.op === "insert") {
      if (k < 0) place({ iid: x.iid, ...x.item }, x.after);
      continue;
    }
    if (x.op === "move") {
      if (k >= 0) {
        const [it] = sl.items.splice(k, 1);
        place(it, x.after);
      }
      continue;
    }
    if (x.op === "set" && k >= 0) {
      const it = sl.items[k];
      for (const [f, ch] of Object.entries(x.changes || {})) {
        if (picks[x.iid + "." + f] === "now") continue;
        if (ch.to === "") delete it[f];
        else it[f] = ch.to;
      }
    }
  }
}
function propDir() {
  return "proposals/".concat(PROFILE);
}
const PROP_SHARED = "proposals/_shared";
async function propList(cfg, branch, headers, sub = "", dir = propDir()) {
  const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/contents/").concat(dir).concat(sub, "?ref=").concat(encodeURIComponent(branch), "&_=").concat(Date.now()), { headers, cache: "no-store" });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error("proposals ".concat(r.status));
  const files = (await r.json()).filter((f) => /\.json$/.test(f.name));
  return Promise.all(files.map(async (f) => ({ branch, path: f.path, sha: f.sha, data: await repoGetFile(cfg, f.path, branch, PERSONAL_REPO).catch(() => null) })));
}
async function proposalWrite(cfg, ucfg, headers, curCat, curBand, d, { lead = false, held = [], was = {}, hold = {} } = {}) {
  const raw = (curCat == null ? void 0 : curCat.songs) || {}, song = (id) => d.songs.find((s) => s.id === id);
  curCat = bandCat(curCat, curBand);
  const base = { cat: curCat, band: curBand }, fromBase = { [d.baseSha]: base }, cc = (curCat == null ? void 0 : curCat.songs) || {};
  if (!lead) for (const sha of new Set(d.songs.filter((s) => s.mine && s.propose && s.fromSha && !fromBase[s.fromSha]).map((s) => s.fromSha))) {
    const [c, b] = await Promise.all([repoGetFile(cfg, SONGS_FILE, sha).catch(() => null), repoGetFile(cfg, BAND_FILE, sha).catch(() => null)]);
    if (c && b) fromBase[sha] = { cat: bandCat(c, b), band: b };
  }
  const read = async (dir) => (await Promise.all([propList(cfg, ucfg.branch, headers, "", dir), propList(cfg, ucfg.branch, headers, "/done", dir)])).flat().filter((p) => p.data && p.data.band === PROFILE);
  const [ownList, admList] = await Promise.all([lead ? [] : read(propDir()), read(PROP_SHARED)]);
  const openOwn = ownList.find((p) => p.data.status === "open"), openAdm = admList.find((p) => p.data.status === "open");
  const refused = /* @__PURE__ */ new Set();
  [...ownList, ...admList].filter((p) => p.data.status !== "open").forEach((p) => (p.data.ops || []).forEach((op, i) => {
    var _a2;
    if ((((_a2 = p.data.decided) == null ? void 0 : _a2.ops) || []).includes(i)) return;
    if (op.type === "editSong") Object.entries(op.changes || {}).forEach(([f, ch]) => refused.add("".concat(op.id, "|").concat(f, "|").concat(JSON.stringify(ch.to))));
    else if (/Setlist$/.test(op.type)) refused.add("set|" + JSON.stringify(op));
  }));
  const drop = syncDropped(), pid = (o) => o.copy || o.id;
  const ops = lead ? [] : proposalOps(base, base, refused, fromBase, d);
  const keep = (o) => !drop.includes(o.id) && !drop.includes(o.copy);
  const old = [...((openOwn == null ? void 0 : openOwn.data.ops) || []).filter(keep), ...((openAdm == null ? void 0 : openAdm.data.ops) || []).filter((o) => {
    var _a2, _b2;
    return keep(o) || !o.copy && ((_b2 = (_a2 = curBand == null ? void 0 : curBand.songs) == null ? void 0 : _a2[o.id]) == null ? void 0 : _b2.ver);
  })];
  const others = adminSongs(curCat);
  const now = propSplit(ops, others, cc, d, refused), before = propSplit(old, others, cc, d, refused);
  const mine = (o) => !o.copy && held.includes(o.id);
  before.adm = before.adm.filter((o) => !mine(o));
  now.adm = [...held.map((id) => sharedOp(song(id), id, raw, song(id).ref ? refused : /* @__PURE__ */ new Set(), d.tuneUp)).filter(Boolean), ...now.adm.filter((o) => !mine(o))];
  before.adm = before.adm.filter((o) => !was[pid(o)] || hold["s:" + pid(o)] || now.adm.some((n) => pid(n) === pid(o)));
  const own = lead ? [] : proposalMerge(now.own, before.own, curBand), adm = proposalMerge(now.adm, before.adm, curBand);
  if (!lead) await proposalPut(cfg, ucfg, headers, d, propDir(), openOwn, own);
  await proposalPut(cfg, ucfg, headers, d, PROP_SHARED, openAdm, adm, { to: "admin" });
  if (drop.length) try {
    localStorage.setItem(SYNC_DROP_KEY, JSON.stringify(syncDropped().filter((x) => !drop.includes(x))));
  } catch {
  }
  const wait = {};
  held.filter((id) => song(id).ref).forEach((id) => {
    wait[id] = "no";
  });
  adm.forEach((o) => {
    var _a2, _b2;
    if (o.copy || !((_a2 = curBand == null ? void 0 : curBand.songs) == null ? void 0 : _a2[o.id]) || ((_b2 = song(o.id)) == null ? void 0 : _b2.ref)) wait[pid(o)] = "open";
  });
  return { own: own.length, adm: adm.length, wait };
}
async function proposalPut(cfg, ucfg, headers, d, dir, open, ops, extra = {}) {
  if (!ops.length) {
    if (!open) return;
    await repoPutFile(ucfg, open.path.replace(/\/([^/]+)$/, "/done/$1"), JSON.stringify({ ...open.data, status: "withdrawn", at: (/* @__PURE__ */ new Date()).toISOString() }, null, 1), null, headers);
    await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/contents/").concat(open.path), { method: "DELETE", headers, body: JSON.stringify({ message: "Proposal withdrawn", sha: open.sha, branch: ucfg.branch, ...ghWho() }) }).catch(() => {
    });
    return;
  }
  if (open && JSON.stringify(open.data.ops) === JSON.stringify(ops)) return;
  const id = open ? open.path.split("/").pop().replace(/\.json$/, "") : (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
  const data = { v: 1, by: dataLogin(cfg), at: (/* @__PURE__ */ new Date()).toISOString(), band: PROFILE, ...extra, baseSha: d.baseSha || null, status: "open", ops };
  await repoPutFile(ucfg, "".concat(dir, "/").concat(id, ".json"), JSON.stringify(data, null, 1), open == null ? void 0 : open.sha, headers);
  setTimeout(() => proposalsRefresh(true), 0);
}
async function proposalAuthor(cfg, p, headers) {
  const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/commits?sha=").concat(encodeURIComponent(p.branch), "&path=").concat(encodeURIComponent(p.path), "&per_page=1&_=").concat(Date.now()), { headers, cache: "no-store" });
  if (!r.ok) return null;
  return commitLogin((await r.json())[0]);
}
function commitLogin(c) {
  var _a2, _b2, _c2;
  const m = /^([A-Za-z0-9-]+)@repertoire\.invalid$/.exec(((_b2 = (_a2 = c == null ? void 0 : c.commit) == null ? void 0 : _a2.author) == null ? void 0 : _b2.email) || "");
  return m ? m[1] : ((_c2 = c == null ? void 0 : c.author) == null ? void 0 : _c2.login) || null;
}
function proposalMerge(ops, old, curBand) {
  var _a2;
  const out = ops.map((o) => JSON.parse(JSON.stringify(o)));
  for (const o of old) {
    if (o.type === "addSong") {
      const s = db.songs.find((x) => x.id === o.id);
      if ((s == null ? void 0 : s.mine) && !s.propose || ((_a2 = curBand == null ? void 0 : curBand.songs) == null ? void 0 : _a2[o.id])) continue;
    }
    if (o.copy) {
      const c = db.songs.find((x) => x.id === o.copy);
      if (!(c == null ? void 0 : c.mine) || !c.propose) continue;
    }
    const n = out.find((x) => x.type === o.type && x.id === o.id && !x.cat === !o.cat && !x.copy === !o.copy);
    if (!n) {
      out.push(o);
      continue;
    }
    if (o.type === "editSong") {
      for (const [f, ch] of Object.entries(o.changes || {})) if (!(f in n.changes)) n.changes[f] = ch;
    }
  }
  return out;
}
let propItems = [], propMyBranch = "", propCur = null, propBusy = false, propErr = "";
async function proposalsRefresh(quiet) {
  var _a2;
  const cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) return;
  const headers = { "Authorization": "token ".concat(cfg.token), "Accept": "application/vnd.github.v3+json" };
  try {
    await ghLoginEnsure(cfg);
    const me = propMyBranch = userBranch(cfg), adm = isAdmin();
    let branches = [me];
    if (iAmLead()) {
      const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/git/matching-refs/heads/").concat(DATA_NS ? "user-next/" : "user/"), { headers, cache: "no-store" });
      if (r.ok) branches = (await r.json()).map((x) => x.ref.replace(/^refs\/heads\//, ""));
    }
    const lists = branches.map((b) => propList(cfg, b, headers).catch(() => []));
    if (!iAmLead()) lists.push(propList(cfg, me, headers, "/done").catch(() => []));
    (adm ? branches : [me]).forEach((b) => lists.push(propList(cfg, b, headers, "", PROP_SHARED).catch(() => [])));
    if (!adm) lists.push(propList(cfg, me, headers, "/done", PROP_SHARED).catch(() => []));
    const all = (await Promise.all(lists)).flat().filter((p) => p.data && (p.data.band === PROFILE || adm && p.data.to === "admin"));
    propItems = all.sort((a, b) => String(b.data.at).localeCompare(String(a.data.at)));
    propErr = "";
  } catch (e) {
    propErr = e.message;
    if (!quiet) toast("Couldn't read proposals: " + e.message, 4e3);
  }
  renderProposalsBtn();
  if (!((_a2 = document.getElementById("prop-modal")) == null ? void 0 : _a2.classList.contains("hidden"))) renderProposals();
}
function propOpenForMe() {
  return propItems.filter((p) => p.data.status === "open" && (p.data.to !== "admin" || isAdmin()));
}
function renderProposalsBtn() {
  var _a2, _b2;
  renderAdminBadge();
  renderMateProposalsBtn();
  if ((_a2 = document.getElementById("tab-proposals")) == null ? void 0 : _a2.classList.contains("active")) renderMateProposalsTab();
  if (isAdmin() && ((_b2 = document.getElementById("tab-admin")) == null ? void 0 : _b2.classList.contains("active"))) renderAdminTab();
  const b = document.getElementById("songs-prop-btn");
  if (!b) return;
  if (isAdmin()) {
    b.style.display = "none";
    return;
  }
  if (iAmLead()) {
    const n = propOpenForMe().length;
    b.textContent = "\u{1F4E5} Proposals (".concat(n, ")");
    b.dataset.ic = "\u{1F4E5} ".concat(n);
    b.style.display = n ? "" : "none";
  } else b.style.display = "none";
}
async function openProposalsModal() {
  document.getElementById("prop-title").textContent = iAmLead() ? "\u{1F4E5} Proposals" : "\u{1F4E4} My proposals";
  openModal("prop-modal");
  propCur = null;
  renderProposals();
  await proposalsRefresh();
  if (iAmLead()) {
    const cfg = await ghReady();
    const [cat, band, bands] = await Promise.all([repoGetFile(cfg, SONGS_FILE).catch(() => null), repoGetFile(cfg, BAND_FILE).catch(() => null), bandSongsRead(cfg).catch(() => [])]);
    propCur = { cat: cat || { songs: {} }, band: band || { songs: {} }, bands };
  }
  renderProposals();
}
function propLineDiff(a, b) {
  const A = String(a || "").split("\n"), B = String(b || "").split("\n");
  if (A.length * B.length > 25e4) return '<span class="del">'.concat(esc(a), '</span><span class="add">').concat(esc(b), "</span>");
  const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i2 = A.length - 1; i2 >= 0; i2--) for (let j2 = B.length - 1; j2 >= 0; j2--) L[i2][j2] = A[i2] === B[j2] ? L[i2 + 1][j2 + 1] + 1 : Math.max(L[i2 + 1][j2], L[i2][j2 + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) {
      out.push('<span class="ctx"> '.concat(esc(A[i]) || " ", "</span>"));
      i++;
      j++;
    } else if (i < A.length && (j >= B.length || L[i + 1][j] >= L[i][j + 1])) {
      out.push('<span class="del">-'.concat(esc(A[i]), "</span>"));
      i++;
    } else {
      out.push('<span class="add">+'.concat(esc(B[j]), "</span>"));
      j++;
    }
  }
  return out.join("");
}
function lcsMap(o, x) {
  const L = Array.from({ length: o.length + 1 }, () => new Uint32Array(x.length + 1));
  for (let i = o.length - 1; i >= 0; i--) for (let j = x.length - 1; j >= 0; j--) L[i][j] = o[i] === x[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const m = new Array(o.length).fill(-1);
  for (let i = 0, j = 0; i < o.length && j < x.length; ) {
    if (o[i] === x[j]) {
      m[i] = j;
      i++;
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return m;
}
function diff3(base, cur, prop) {
  const o = String(base || "").split("\n"), a = String(cur || "").split("\n"), b = String(prop || "").split("\n");
  if (o.length * Math.max(a.length, b.length) > 4e5) return { ok: false, text: cur };
  const ma = lcsMap(o, a), mb = lcsMap(o, b), out = [], same = (x, y) => x.length === y.length && x.every((v, k) => v === y[k]);
  let i = 0, ia = 0, ib = 0, ok = true;
  for (let guard = 0; guard < 1e5; guard++) {
    while (i < o.length && ma[i] === ia && mb[i] === ib) {
      out.push(o[i]);
      i++;
      ia++;
      ib++;
    }
    if (i >= o.length && ia >= a.length && ib >= b.length) break;
    let j = i;
    while (j < o.length && (ma[j] < 0 || mb[j] < 0)) j++;
    const ea = j < o.length ? ma[j] : a.length, eb = j < o.length ? mb[j] : b.length;
    const O = o.slice(i, j), A = a.slice(ia, ea), B = b.slice(ib, eb);
    if (same(A, O)) out.push(...B);
    else if (same(B, O) || same(A, B)) out.push(...A);
    else {
      ok = false;
      out.push(...A);
    }
    i = j;
    ia = ea;
    ib = eb;
  }
  return { ok, text: out.join("\n") };
}
const PROP_FIELD = { title: "Title", artist: "Artist", tags: "Tags", ugLink: "Song link", origKey: "Original key", crd: "Chords", tr: "Translation", key: "Band key", harp: "Harp", tryOut: "Not ready", dur: "Duration", attrs: "Attributes", hidden: "Hidden" };
const propShow = (v) => v === "" ? '<span style="color:var(--text-dim)">\u2014</span>' : v === true ? "yes" : esc(typeof v === "string" ? v : JSON.stringify(v));
const trLangs = (v) => Object.keys(trClean(v) || {}).map((k) => k.toUpperCase()).join(", ") || "\u2014";
const trShow = (v) => {
  const t = trClean(v);
  return t ? Object.keys(t).map((k) => '<details class="no-tr"><summary>'.concat(esc(k.toUpperCase()), '</summary><div class="prop-diff">').concat(esc(t[k]), "</div></details>")).join("") : propShow("");
};
function propNow(op, f) {
  var _a2, _b2, _c2, _d;
  const c = (_b2 = (_a2 = propCur == null ? void 0 : propCur.cat) == null ? void 0 : _a2.songs) == null ? void 0 : _b2[op.id], b = (_d = (_c2 = propCur == null ? void 0 : propCur.band) == null ? void 0 : _c2.songs) == null ? void 0 : _d[op.id];
  if (f === "crd") return c ? op.changes.crd.key && c.crdKey ? crdInKey(c.crd || "", c.crdKey, op.changes.crd.key) : c.crd || "" : "";
  return propNorm(V2_BAND_SONG_FIELDS.includes(f) ? b == null ? void 0 : b[f] : c == null ? void 0 : c[f]);
}
function renderMateProposalsBtn() {
  const b = document.getElementById("proposals-tab-btn"), g = document.getElementById("proposals-badge");
  if (!b || !g) return;
  const on = ghCan() && !isAdmin();
  b.style.display = on ? "" : "none";
  const n = on ? propItems.filter((p) => propShownToMate(p) && p.data.status !== "open").length : 0;
  g.textContent = n;
  g.classList.toggle("hidden", !n);
}
function renderMateProposalsTab() {
  var _a2;
  const root = document.getElementById("proposals-root");
  if (!root) return;
  root.innerHTML = '<div class="live-bar"><h3 class="live-req-h">\u{1F4E4} My proposals</h3>\n      <span class="live-status">'.concat(esc(((_a2 = getProfiles().find((p) => p.id === PROFILE)) == null ? void 0 : _a2.name) || PROFILE), '</span>\n      <span class="live-bar-right"><button class="btn btn-secondary btn-sm btn-icon" onclick="proposalsRefresh()" title="Check for answers">\u21BB</button></span></div>\n    ').concat(propMateHtml());
}
function propShownToMate(p) {
  return p.branch === propMyBranch && p.data.status !== "withdrawn" && !p.data.cleared;
}
async function proposalClear(k) {
  const p = propItems[k];
  if (!p || p.data.status === "open") return;
  if (!confirm("Clear this proposal from your list? It can't be brought back here.")) return;
  const cfg = await ghReady();
  try {
    await repoPutFile({ ...cfg, owner: DATA_OWNER, repo: PERSONAL_REPO, branch: p.branch }, p.path, JSON.stringify({ ...p.data, cleared: (/* @__PURE__ */ new Date()).toISOString() }, null, 1), p.sha, adminHeaders(cfg));
    p.data.cleared = true;
    toast("Proposal cleared");
  } catch (e) {
    toast("Couldn't clear it: " + e.message, 5e3);
  }
  await proposalsRefresh(true);
}
function propOpLine(op) {
  var _a2;
  return op.type === "addSong" ? "\u2795 " + esc(((_a2 = op.song) == null ? void 0 : _a2.title) || "") : op.type === "addSetlist" ? "\u2795 Setlist " + esc(op.name || "") : op.type === "deleteSetlist" ? "\u{1F5D1} Setlist " + esc(op.name || "") : op.type === "editSetlist" ? "\u270E Setlist " + esc(op.name || "") : op.move ? "\u279C " + esc(op.title || "") + ": out of the band (to their \u{1F464} songs)" : "\u270E " + esc(op.title || "") + ": " + Object.keys(op.changes || {}).map((f) => PROP_FIELD[f] || f).join(", ");
}
function renderProposals() {
  const el = document.getElementById("prop-body");
  if (!el) return;
  const lead = iAmLead();
  if (propErr) {
    el.innerHTML = '<div class="live-err">'.concat(esc(propErr), "</div>");
    return;
  }
  if (!lead) {
    el.innerHTML = propMateHtml();
    return;
  }
  propLeadRender(el);
}
function propMateHtml() {
  if (propErr) return '<div class="live-err">'.concat(esc(propErr), "</div>");
  {
    return propItems.filter(propShownToMate).map((p) => {
      var _a2;
      const d = p.data, st = { open: d.to === "admin" ? "\u23F3 Waiting for the admin" : "\u23F3 Waiting for a lead", accepted: "\u2713 Accepted", partly: "\u25D0 Partly accepted", rejected: "\u2715 Not accepted" }[d.status] || d.status;
      return '<div class="prop-card"><div class="prop-h">'.concat(esc(new Date(d.at).toLocaleString()), " \xB7 ").concat(st, "</div>\n        ").concat((d.ops || []).map((op, i) => '<div class="prop-op">'.concat(propOpLine(op)).concat(d.decided ? (d.decided.ops || []).includes(i) ? ' <span class="prop-st ok">\u2713</span>' : (d.decided.copies || []).includes(i) ? ' <span class="prop-st ok">\u29C9 Your band has its own copy now</span>' : ' <span class="prop-st cf">\u2715</span>' : "", "</div>")).join(""), "\n        ").concat(d.reply ? '<div style="margin-top:6px">\u{1F4AC} '.concat(esc(d.reply)).concat(((_a2 = d.decided) == null ? void 0 : _a2.by) ? " \u2014 " + esc(d.decided.by) : "", "</div>") : "", "\n        ").concat(d.status === "open" && d.to === "admin" && !d.ops.some((op) => {
        var _a3;
        return (_a3 = syncBase == null ? void 0 : syncBase.wait) == null ? void 0 : _a3[op.copy || op.id];
      }) ? '<div class="adm-dim" style="margin-top:4px">Your band has this version meanwhile. <button class="btn btn-secondary btn-sm" onclick="proposalTakeBack('.concat(propItems.indexOf(p), ')">\u2715 Take back</button></div>') : "", "\n        ").concat(d.status !== "open" ? '<div class="adm-dim" style="margin-top:4px">\u21BB Sync brings in what was accepted. <button class="btn btn-secondary btn-sm" onclick="proposalClear('.concat(propItems.indexOf(p), ')" title="Take it off this list">\u{1F5D1} Clear</button></div>') : "", "</div>");
    }).join("") || '<div class="empty" style="padding:20px">' + (iAmLead() ? "No proposals yet \u2014 your changes to a song's title, artist, tags, original key or chords go to the admin and show here" : "No proposals yet \u2014 a \u21BB Sync sends your song and setlist changes here") + "</div>";
  }
}
function propLeadRender(el) {
  const list = propOpenForMe();
  if (!propCur) {
    el.innerHTML = '<div class="empty" style="padding:20px">Reading\u2026</div>';
    return;
  }
  el.innerHTML = list.map((p) => {
    const k = propItems.indexOf(p), d = p.data;
    return '<div class="prop-card"><div class="prop-h">'.concat(d.to === "admin" ? '<b class="no-tr">'.concat(esc(adminBandName(d.band)), "</b> \xB7 ") : "").concat(esc(d.by), " \xB7 ").concat(esc(new Date(d.at).toLocaleString()), " \xB7 ").concat(d.ops.length, " change").concat(d.ops.length > 1 ? "s" : "", "</div>\n      ").concat(d.ops.map((op, j) => {
      var _a2, _b2, _c2;
      const id = "pp-".concat(k, "-").concat(j);
      if (/Setlist$/.test(op.type) && !propCur) return "";
      if (op.type === "addSong") {
        const have = !!((_a2 = propCur.band.songs) == null ? void 0 : _a2[op.id]), m = op.song || {};
        return '<div class="prop-op'.concat(have ? " dis" : "", '"><label class="cb"><input type="checkbox" id="').concat(id, '" ').concat(have ? "disabled" : "checked", '><span class="cb-on">\u2713 Accept</span><span class="cb-off">Skip</span></label> <label>\u2795 <b>').concat(esc(m.title || ""), '</b> <span class="adm-dim">').concat(esc(songTagsText(m))).concat(m.key ? " \xB7 key " + esc(m.key) : "").concat(m.origKey ? " \xB7 original " + esc(m.origKey) : "", "</span></label>").concat(have ? ' <span class="prop-st same">already in the band</span>' : "", "\n            ").concat(m.crd ? '<details><summary class="adm-dim">Chords</summary><div class="prop-diff">'.concat(esc(m.crd), "</div></details>") : "", "</div>");
      }
      if (/Setlist$/.test(op.type)) return propSetlistHtml(op, id);
      const gone = !((_b2 = propCur.cat.songs) == null ? void 0 : _b2[op.id]) || !op.cat && !((_c2 = propCur.band.songs) == null ? void 0 : _c2[op.id]);
      const rows = Object.entries(op.changes || {}).map(([f, ch]) => {
        const now = gone ? "" : propNow(op, f), same = propEq(now, ch.to), clean = propEq(now, ch.from);
        const mg = f === "crd" && !same && !clean ? diff3(ch.from, now, ch.to) : null;
        const st = same ? '<span class="prop-st same">already</span>' : clean ? '<span class="prop-st ok">\u2713 applies</span>' : '<span class="prop-st cf">\u26A0 changed meanwhile'.concat((mg == null ? void 0 : mg.ok) ? " \u2014 the edits combine" : "", '</span><br><select class="fi" id="').concat(id, "-").concat(f, '" style="font-size:.75rem;padding:2px">').concat((mg == null ? void 0 : mg.ok) ? '<option value="merge">combine both</option>' : "", '<option value="to">use proposed</option><option value="now">keep current</option></select>');
        if (f === "crd") return "<tr><td>".concat(PROP_FIELD.crd, '</td><td colspan="2"><div class="prop-diff">').concat(propLineDiff(now, (mg == null ? void 0 : mg.ok) ? mg.text : ch.to), "</div>").concat((mg == null ? void 0 : mg.ok) ? '<div class="adm-dim" style="font-size:.72rem">Shown: current \u2192 both combined</div>' : "", "</td><td>").concat(st, "</td></tr>");
        return "<tr><td>".concat(PROP_FIELD[f] || esc(f), "</td><td>").concat(f === "tr" ? trShow(ch.to) : propShow(ch.to), "</td><td>").concat(f === "tr" ? trShow(now) : propShow(now), "</td><td>").concat(st, "</td></tr>");
      }).join("");
      const pick = d.to === "admin" ? '<select class="fi" id="'.concat(id, '-do" ').concat(gone ? "disabled" : "", ' style="width:auto;display:inline-block;font-size:.8rem;padding:3px 6px"><option value="to">\u2713 Accept for every band</option><option value="no">\u2715 Reject</option><option value="copy">\u29C9 Make it that band\'s own copy</option></select>') : '<label class="cb"><input type="checkbox" id="'.concat(id, '" ').concat(gone ? "disabled" : "checked", '><span class="cb-on">\u2713 Accept</span><span class="cb-off">Skip</span></label>');
      return '<div class="prop-op'.concat(gone ? " dis" : "", '">').concat(pick, " <label>\u270E <b>").concat(esc(op.title || op.id), "</b></label>").concat(op.cat ? ' <span class="adm-dim">\xB7 the song itself: every band that plays it sees this</span>' + (playedBy(op.id) ? ' <span class="adm-dim no-tr">('.concat(esc(playedBy(op.id)), ")</span>") : "") : "").concat(gone ? ' <span class="prop-st same">no longer in the band</span>' : "", '\n          <table class="prop-tbl"><tr><th></th><th>Proposed</th><th>Now</th><th></th></tr>').concat(rows, "</table></div>");
    }).join(""), '\n      <textarea class="fi" id="pp-').concat(k, '-reply" rows="2" placeholder="Reply (optional)" style="margin-top:8px"></textarea>\n      <div class="acc-row" style="margin-top:6px"><button class="btn btn-primary btn-sm" onclick="proposalDecide(').concat(k, ', true)">').concat(d.to === "admin" ? "Confirm" : "\u2713 Accept ticked", '</button>\n        <button class="btn btn-secondary btn-sm" onclick="proposalDecide(').concat(k, ', false)">\u2715 Reject all</button></div></div>');
  }).join("") || '<div class="empty" style="padding:20px">No open proposals</div>';
}
async function verRelease(cfg, headers, d) {
  const path = "band_".concat(d.band, ".json"), f = await repoGetWithSha(cfg, path, headers);
  if (!f.json) return;
  if (d.ops.filter((op) => {
    var _a2;
    return verClear((_a2 = f.json.songs) == null ? void 0 : _a2[op.id], op);
  }).length) await repoPutFile(cfg, path, JSON.stringify({ ...f.json, rev: (f.json.rev || 0) + 1 }, null, 1), f.sha, headers);
}
async function proposalTakeBack(k) {
  const p = propItems[k];
  if (!p || p.data.status !== "open" || propBusy) return;
  if (!confirm("Take this back? The band goes back to the shared version of the song.")) return;
  propBusy = true;
  try {
    const cfg = await ghReady(), headers = adminHeaders(cfg);
    await verRelease(cfg, headers, p.data);
    await proposalPut(cfg, { ...cfg, owner: DATA_OWNER, repo: PERSONAL_REPO, branch: p.branch }, headers, null, PROP_SHARED, p, []);
    toast("Taken back");
    syncReceive();
  } catch (e) {
    toast("Couldn't take it back: " + e.message, 5e3);
  }
  propBusy = false;
  await proposalsRefresh(true);
}
function bandCopies(C, B, ops) {
  var _a2;
  let n = 0;
  for (const op of ops) {
    const c = C.songs[op.id], be = (_a2 = B.songs) == null ? void 0 : _a2[op.id];
    if (!c || !be || !propSharedFields(op).length) continue;
    const id = uid(), { land, ...rest } = c, { ver, ...entry } = be;
    C.songs[id] = { ...rest, ...opVer(op), copyOf: op.id };
    delete B.songs[op.id];
    B.songs[id] = entry;
    (B.setlists || []).forEach((sl) => (sl.items || []).forEach((it) => ["songId", "altSongId"].forEach((f) => {
      if (it[f] === op.id) it[f] = id;
    })));
    n++;
  }
  return n;
}
async function proposalDone(cfg, headers, p, out) {
  await repoPutFile({ ...cfg, repo: PERSONAL_REPO, branch: p.branch }, p.path.replace(/\/([^/]+)$/, "/done/$1"), JSON.stringify(out, null, 1), null, headers);
  await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/contents/").concat(p.path), {
    method: "DELETE",
    headers,
    body: JSON.stringify({ message: "Proposal decided: ".concat(out.status), sha: p.sha, branch: p.branch, ...ghWho() })
  }).catch(() => {
  });
}
const playedBy = (id) => ((propCur == null ? void 0 : propCur.bands) || []).filter((b) => b.songs.has(id)).map((b) => b.name).join(", ");
async function proposalDecide(k, accept) {
  var _a2, _b2;
  const p = propItems[k];
  if (!p || propBusy) return;
  const cfg = await ghReady(), d = p.data;
  const headers = { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
  const reply = (((_a2 = document.getElementById("pp-".concat(k, "-reply"))) == null ? void 0 : _a2.value) || "").trim().slice(0, 500);
  const on = (j) => {
    var _a3;
    const s = document.getElementById("pp-".concat(k, "-").concat(j, "-do"));
    return s ? s.disabled ? "no" : s.value : ((_a3 = document.getElementById("pp-".concat(k, "-").concat(j))) == null ? void 0 : _a3.checked) ? "to" : "no";
  };
  const all = d.ops.map((op, j) => j), picked = accept ? all.filter((j) => on(j) === "to") : [];
  let copies = accept && d.to === "admin" ? all.filter((j) => on(j) === "copy") : [];
  if (accept && !picked.length && d.to !== "admin") {
    toast("Tick at least one song, or Reject all");
    return;
  }
  if (!accept && !confirm("Reject ".concat(d.by, "'s proposal?"))) return;
  propBusy = true;
  try {
    if (accept) {
      const who = await proposalAuthor(cfg, p, headers);
      if (who !== d.by || p.branch !== (DATA_NS ? "user-next/" : "user/") + d.by) throw new Error("it says it's from ".concat(d.by, " but ").concat(who ? "was written by " + who : "its author can't be checked", " \u2014 not applied"));
    }
    const done = [], shared = d.to === "admin", bandPath = shared ? "band_".concat(d.band, ".json") : BAND_FILE;
    if (shared && !isAdmin()) throw new Error("only the admin decides this one");
    if (picked.length || copies.length) {
      const [cat, band] = await Promise.all([repoGetWithSha(cfg, SONGS_FILE, headers), repoGetWithSha(cfg, bandPath, headers)]);
      const others = shared ? /* @__PURE__ */ new Set() : adminSongs(cat.json);
      const adms = isAdmin() ? null : d.ops.find((op) => others.has(op.id) && propSharedFields(op).length);
      if (adms) throw new Error('only the admin changes "'.concat(adms.title, '": it goes there with ').concat(d.by, "'s next \u21BB Sync"));
      const C = cat.json, B = band.json || {};
      C.songs = C.songs || {};
      B.songs = B.songs || {};
      for (const j of picked) {
        let op = d.ops[j];
        if (shared && !(op.type === "editSong" && op.cat)) continue;
        if (op.type === "addSong") {
          if (B.songs[op.id]) continue;
          if (C.songs[op.id] && others.has(op.id)) op = propSplit([op], others, C.songs, { songs: [] }, /* @__PURE__ */ new Set()).own[0];
          const m = songSplit(op.song || {}), c = { origKey: m.origKey || "", crd: m.crd || "", crdKey: m.crd ? m.crdKey || null : null }, be = {};
          if (m.land && !C.songs[op.id]) c.land = m.land;
          V2_CAT_FIELDS.forEach((f) => {
            c[f] = m[f] || "";
          });
          trCopy(c, m);
          V2_BAND_SONG_FIELDS.forEach((f) => {
            if (m[f] !== void 0) be[f] = m[f];
          });
          if (be.key === void 0) be.key = "";
          C.songs[op.id] = { ...C.songs[op.id] || {}, ...c };
          B.songs[op.id] = be;
          done.push(j);
          propApplyLocal(op, null);
          continue;
        }
        if (/Setlist$/.test(op.type)) {
          B.setlists = B.setlists || [];
          if (op.type === "addSetlist") {
            if (B.setlists.some((sl) => sl.id === op.id)) continue;
            B.setlists.push(JSON.parse(JSON.stringify(op.setlist)));
            if (!db.setlists.some((sl) => sl.id === op.id)) db.setlists.push(JSON.parse(JSON.stringify(op.setlist)));
          } else if (op.type === "deleteSetlist") {
            if (!B.setlists.some((sl) => sl.id === op.id)) continue;
            B.setlists = B.setlists.filter((sl) => sl.id !== op.id);
            db.setlists = db.setlists.filter((sl) => sl.id !== op.id || sl.mine);
            if (activeSetId === op.id) activeSetId = null;
          } else {
            const sl = B.setlists.find((x) => x.id === op.id);
            if (!sl) continue;
            const picks = propSetlistPicks("pp-".concat(k, "-").concat(j), op);
            setlistApply(sl, op, picks);
            const mineSl = db.setlists.find((x) => x.id === op.id && !x.mine);
            if (mineSl) {
              setlistApply(mineSl, op, picks);
              for (const key of Object.keys(picks)) {
                const [iid, f] = key.includes(".") ? key.split(".") : [null, key];
                const src = iid ? sl.items.find((it) => it.iid === iid) : sl, dst = iid ? mineSl.items.find((it) => it.iid === iid) : mineSl;
                if (src && dst) {
                  if (src[f] === void 0) delete dst[f];
                  else dst[f] = src[f];
                }
              }
            }
          }
          done.push(j);
          continue;
        }
        if (!C.songs[op.id] || !B.songs[op.id] && !op.cat) continue;
        const set = {};
        for (const [f, ch] of Object.entries(op.changes || {})) {
          if (shared && V2_BAND_SONG_FIELDS.includes(f)) continue;
          const sel = document.getElementById("pp-".concat(k, "-").concat(j, "-").concat(f));
          if (sel && sel.value === "merge" && f === "crd") {
            const c = C.songs[op.id], now = ch.key && c.crdKey ? crdInKey(c.crd || "", c.crdKey, ch.key) : c.crd || "";
            const mg = diff3(ch.from, now, ch.to);
            const m = { ...ch, to: mg.ok ? mg.text : now };
            C.songs[op.id].crd = m.to;
            C.songs[op.id].crdKey = m.to ? ch.key : null;
            set[f] = m;
            continue;
          }
          if (sel && sel.value === "now") {
            const c = C.songs[op.id], b = B.songs[op.id] || {};
            set[f] = f === "crd" ? { to: c.crd || "", key: c.crdKey || null } : { to: propNorm(V2_BAND_SONG_FIELDS.includes(f) ? b[f] : c[f]) };
            continue;
          }
          set[f] = ch;
          if (f === "crd") {
            C.songs[op.id].crd = ch.to;
            C.songs[op.id].crdKey = ch.to ? ch.key : null;
          } else if (V2_BAND_SONG_FIELDS.includes(f)) {
            if (!B.songs[op.id]) continue;
            if (ch.to === "") delete B.songs[op.id][f];
            else B.songs[op.id][f] = ch.to;
          } else if (f === "tr" && !ch.to) delete C.songs[op.id].tr;
          else C.songs[op.id][f] = ch.to;
        }
        if (op.move && ((_b2 = set.hidden) == null ? void 0 : _b2.to) === true) delete B.songs[op.id];
        done.push(j);
        propApplyLocal(op, set);
      }
      copies = copies.filter((j) => bandCopies(C, B, [d.ops[j]]));
      if (done.length || copies.length) {
        const songsToo = copies.length || done.some((j) => !/Setlist$/.test(d.ops[j].type)), bandToo = !shared || copies.length;
        if (songsToo) {
          C.rev = (C.rev || 0) + 1;
          await repoPutFile(cfg, SONGS_FILE, JSON.stringify(C, null, 1), cat.sha, headers);
        }
        if (bandToo) {
          B.rev = (B.rev || 0) + 1;
          await repoPutFile(cfg, bandPath, JSON.stringify(B, null, 1), band.sha, headers);
        }
      }
    }
    if (shared) await verRelease(cfg, headers, d);
    const status = !accept ? "rejected" : done.length === d.ops.length ? "accepted" : done.length || copies.length ? "partly" : "rejected";
    const out = { ...d, status, reply, decided: { by: dataLogin(cfg), at: (/* @__PURE__ */ new Date()).toISOString(), ops: done, ...copies.length ? { copies } : {} } };
    await proposalDone(cfg, headers, p, out);
    save();
    renderAll();
    syncReceive();
    toast(status === "rejected" ? "Proposal rejected" : copies.length ? "".concat(adminBandName(d.band), " has its own copy now") : "Accepted ".concat(done.length, " song").concat(done.length > 1 ? "s" : "", " \u2014 in the band now"), 3500);
  } catch (e) {
    toast("Couldn't decide: " + e.message + " \u2014 try again", 5e3);
  }
  propBusy = false;
  propCur = null;
  renderProposals();
  openProposalsModal();
}
const propItemTitle = (it) => {
  var _a2;
  return it.type === "section" ? "\xA7 ".concat(it.name || "Section") : it.type === "section-end" ? "(end of section)" : ((_a2 = db.songs.find((s) => s.id === (it.useAlt && it.altSongId ? it.altSongId : it.songId))) == null ? void 0 : _a2.title) || "missing song";
};
function propSetlistHtml(op, id) {
  var _a2;
  const cur = (propCur.band.setlists || []).find((sl) => sl.id === op.id);
  if (op.type === "addSetlist") {
    const have = !!cur;
    return '<div class="prop-op'.concat(have ? " dis" : "", '"><label class="cb"><input type="checkbox" id="').concat(id, '" ').concat(have ? "disabled" : "checked", '><span class="cb-on">\u2713 Accept</span><span class="cb-off">Skip</span></label> <label>\u2795 New setlist <b>').concat(esc(op.name || ""), "</b></label>").concat(have ? ' <span class="prop-st same">already in the band</span>' : "", '\n      <div class="adm-dim" style="font-size:.78rem">').concat((((_a2 = op.setlist) == null ? void 0 : _a2.items) || []).map(propItemTitle).map(esc).join(" \xB7 "), "</div></div>");
  }
  if (op.type === "deleteSetlist") return '<div class="prop-op'.concat(cur ? "" : " dis", '"><label class="cb"><input type="checkbox" id="').concat(id, '" ').concat(cur ? "" : "disabled", '><span class="cb-on">\u2713 Accept</span><span class="cb-off">Skip</span></label> <label>\u{1F5D1} Delete setlist <b>').concat(esc(op.name || ""), "</b></label>").concat(cur ? ' <span class="prop-st cf">not ticked by default</span>' : ' <span class="prop-st same">already gone</span>', "</div>");
  if (!cur) return '<div class="prop-op dis"><label class="cb"><input type="checkbox" id="'.concat(id, '" disabled><span class="cb-on">\u2713 Accept</span><span class="cb-off">Skip</span></label> <label>\u270E Setlist <b>').concat(esc(op.name || ""), '</b></label> <span class="prop-st same">no longer in the band</span></div>');
  slIids(cur);
  const has = (iid) => cur.items.some((it) => it.iid === iid), curItem = (iid) => slItem(cur.items.find((it) => it.iid === iid) || {});
  const rows = Object.entries(op.fields || {}).map(([f, ch]) => {
    const now = propNorm(cur[f]), same = propEq(now, ch.to), clean = propEq(now, ch.from);
    const st = same ? '<span class="prop-st same">already</span>' : clean ? '<span class="prop-st ok">\u2713 applies</span>' : '<span class="prop-st cf">\u26A0 changed meanwhile</span><br><select class="fi" id="'.concat(id, "-f-").concat(f, '" style="font-size:.75rem;padding:2px"><option value="to">use proposed</option><option value="now">keep current</option></select>');
    return "<tr><td>".concat({ name: "Name", type: "Type", date: "Date", liveType: "Kind", img: "Image" }[f] || esc(f), "</td><td>").concat(f === "img" ? ch.to ? "new image" : "removed" : propShow(ch.to), "</td><td>").concat(f === "img" ? now ? "an image" : "\u2014" : propShow(now), "</td><td>").concat(st, "</td></tr>");
  }).join("");
  const lines = (op.items || []).map((x) => {
    var _a3;
    const t = esc(propItemTitle(x.item)), after = x.after == null ? "at the top" : "after " + esc(propItemTitle(curItem(x.after).type ? curItem(x.after) : ((_a3 = op.items.find((y) => y.iid === x.after)) == null ? void 0 : _a3.item) || {}));
    if (x.op === "remove") return "<div>\u2212 ".concat(t, " ").concat(has(x.iid) ? '<span class="prop-st ok">\u2713</span>' : '<span class="prop-st same">already gone</span>', "</div>");
    if (x.op === "insert") return "<div>+ ".concat(t, ", ").concat(after, " ").concat(has(x.iid) ? '<span class="prop-st same">already there</span>' : '<span class="prop-st ok">\u2713</span>', "</div>");
    if (x.op === "move") return "<div>\u2195 ".concat(t, " moved ").concat(after, " ").concat(has(x.iid) ? '<span class="prop-st ok">\u2713</span>' : '<span class="prop-st same">no longer there</span>', "</div>");
    return Object.entries(x.changes || {}).map(([f, ch]) => {
      var _a4, _b2;
      const now = has(x.iid) ? propNorm(curItem(x.iid)[f]) : "", clean = propEq(now, ch.from), same = propEq(now, ch.to);
      const what = f === "reqs" ? ch.to ? "requests section" : "not a requests section" : f === "encore" ? ch.to ? "encore section" : "not an encore section" : f === "useAlt" ? ch.to ? "plays the alternate" : "plays the main song" : f === "altSongId" ? ch.to ? "alternate: ".concat(esc(((_a4 = db.songs.find((s) => s.id === ch.to)) == null ? void 0 : _a4.title) || "a song")) : "no alternate" : f === "songId" ? "song: ".concat(esc(((_b2 = db.songs.find((s) => s.id === ch.to)) == null ? void 0 : _b2.title) || "a song")) : "".concat(esc(f), ": ").concat(propShow(ch.to));
      return "<div>\u270E ".concat(t, " \u2014 ").concat(what, " ").concat(!has(x.iid) ? '<span class="prop-st same">no longer there</span>' : same ? '<span class="prop-st same">already</span>' : clean ? '<span class="prop-st ok">\u2713</span>' : '<span class="prop-st cf">\u26A0 changed meanwhile</span> <select class="fi" id="'.concat(id, "-i-").concat(x.iid.replace(/[^\w-]/g, "_"), "-").concat(f, '" style="font-size:.75rem;padding:2px"><option value="to">use proposed</option><option value="now">keep current</option></select>'), "</div>");
    }).join("");
  }).join("");
  return '<div class="prop-op"><label class="cb"><input type="checkbox" id="'.concat(id, '" checked><span class="cb-on">\u2713 Accept</span><span class="cb-off">Skip</span></label> <label>\u270E Setlist <b>').concat(esc(op.name || ""), "</b></label>\n    ").concat(rows ? '<table class="prop-tbl"><tr><th></th><th>Proposed</th><th>Now</th><th></th></tr>'.concat(rows, "</table>") : "", '\n    <div style="font-size:.8rem;margin-top:6px">').concat(lines, "</div></div>");
}
function propSetlistPicks(id, op) {
  const picks = {};
  Object.keys(op.fields || {}).forEach((f) => {
    var _a2;
    if (((_a2 = document.getElementById("".concat(id, "-f-").concat(f))) == null ? void 0 : _a2.value) === "now") picks[f] = "now";
  });
  (op.items || []).forEach((x) => Object.keys(x.changes || {}).forEach((f) => {
    var _a2;
    if (((_a2 = document.getElementById("".concat(id, "-i-").concat(x.iid.replace(/[^\w-]/g, "_"), "-").concat(f))) == null ? void 0 : _a2.value) === "now") picks[x.iid + "." + f] = "now";
  }));
  return picks;
}
let slMoveId = null;
function openSlMove(id) {
  const sl = db.setlists.find((x) => x.id === id);
  if (!sl) return;
  slMoveId = id;
  const others = (myBandList() || []).filter((b) => b.id !== PROFILE && (isAdmin() || b.role === "lead"));
  const opts = [["band", sl.mine ? "This band's setlists" : "This band (a duplicate)"], ["mine", "\u{1F464} My setlists"], ...others.map((b) => ["band:" + b.id, b.name])];
  document.getElementById("slmove-body").innerHTML = '<div class="fg"><label>\u201C'.concat(esc(sl.name), '\u201D to</label>\n    <select class="fi" id="slmove-to">').concat(opts.map(([v, t]) => '<option value="'.concat(esc(v), '">').concat(esc(t), "</option>")).join(""), '</select></div>\n    <div class="adm-dim" style="font-size:.78rem">Other bands are listed where you\'re a lead. Move removes it from here').concat(sl.mine ? "" : iAmLead() ? "" : " (as a proposal to the leads)", ".</div>");
  openModal("slmove-modal");
}
function slCopyFor(sl, toMine) {
  const c = JSON.parse(JSON.stringify(sl));
  c.id = uid();
  (c.items || []).forEach((it) => {
    it.iid = uid();
  });
  if (toMine) c.mine = true;
  else delete c.mine;
  let dropped = 0;
  if (!toMine) c.items = (c.items || []).filter((it) => {
    var _a2, _b2;
    const bad = it.type === "song" && ((_a2 = db.songs.find((s) => s.id === it.songId)) == null ? void 0 : _a2.mine);
    if (bad) {
      dropped++;
      return false;
    }
    if (it.altSongId && ((_b2 = db.songs.find((s) => s.id === it.altSongId)) == null ? void 0 : _b2.mine)) {
      delete it.altSongId;
      delete it.useAlt;
    }
    return true;
  });
  return { c, dropped };
}
async function slMoveGo(move) {
  var _a2;
  const sl = db.setlists.find((x) => x.id === slMoveId);
  if (!sl) return;
  const to = document.getElementById("slmove-to").value;
  const sameKind = to === "mine" && !!sl.mine || to === "band" && !sl.mine;
  if (move && sameKind) {
    toast("It's already there");
    return;
  }
  if (move && !confirm("Move \u201C".concat(sl.name, "\u201D? It's removed from ").concat(sl.mine ? "My setlists" : "this band").concat(!sl.mine && !iAmLead() ? " (your next \u21BB Sync proposes that)" : "", "."))) return;
  const note = (d) => d ? " (".concat(d, " \u{1F464} song").concat(d > 1 ? "s" : "", " left out: propose them to the band first)") : "";
  if (to === "band" || to === "mine") {
    const { c, dropped } = slCopyFor(sl, to === "mine");
    if (sameKind) c.name = sl.name + " (copy)";
    db.setlists.push(c);
    if (move) db.setlists = db.setlists.filter((x) => x.id !== sl.id);
    activeSetId = c.id;
    save();
    renderSets();
    renderSetDetail();
    closeModal("slmove-modal");
    toast("".concat(move ? "Moved" : "Copied", " to ").concat(to === "mine" ? "My setlists" : "this band").concat(note(dropped)).concat(to === "band" ? " \u2014 \u21BB Sync to share it" : ""), 4500);
    return;
  }
  const target = to.slice(5), cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) {
    toast(noToken(), 4e3);
    return;
  }
  const headers = { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
  try {
    const f = await repoGetWithSha(cfg, "band_".concat(target, ".json"), headers);
    if (!f.json) throw new Error("that band has no file yet");
    const T = f.json;
    T.songs = T.songs || {};
    T.setlists = T.setlists || [];
    const { c, dropped } = slCopyFor(sl, false);
    let added = 0;
    (c.items || []).forEach((it) => [it.songId, it.altSongId].filter(Boolean).forEach((id) => {
      if (T.songs[id]) return;
      const s = db.songs.find((x) => x.id === id);
      if (!s) return;
      const be = { key: s.key || "", tryOut: true };
      if (s.harp) be.harp = s.harp;
      T.songs[id] = be;
      added++;
    }));
    T.setlists.push(c);
    T.rev = (T.rev || 0) + 1;
    await repoPutFile(cfg, "band_".concat(target, ".json"), JSON.stringify(T, null, 1), f.sha, headers);
    if (move) {
      db.setlists = db.setlists.filter((x) => x.id !== sl.id);
      if (activeSetId === sl.id) activeSetId = null;
      save();
      renderSets();
      renderSetDetail();
    }
    closeModal("slmove-modal");
    const name = ((_a2 = (myBandList() || []).find((b) => b.id === target)) == null ? void 0 : _a2.name) || target;
    toast("".concat(move ? "Moved" : "Copied", " to ").concat(name).concat(added ? ", ".concat(added, " song").concat(added > 1 ? "s" : "", " added to its list") : "").concat(note(dropped), ". Its devices get it on \u21BB Sync."), 5e3);
  } catch (e) {
    toast("Couldn't copy: " + e.message, 5e3);
  }
}
function propApplyLocal(op, set) {
  var _a2;
  if (op.type === "addSong") {
    const m = songSplit(op.song || {});
    let s2 = db.songs.find((x) => x.id === op.id);
    if (s2 && !s2.mine) return;
    if (!s2) {
      s2 = { id: op.id };
      db.songs.push(s2);
    }
    delete s2.mine;
    delete s2.propose;
    V2_CAT_FIELDS.forEach((f) => {
      s2[f] = m[f] || "";
    });
    trCopy(s2, m);
    s2.origKey = m.origKey || "";
    V2_BAND_SONG_FIELDS.forEach((f) => {
      if (m[f] !== void 0) s2[f] = m[f];
    });
    if (s2.key === void 0) s2.key = "";
    if (s2.capo === void 0) s2.capo = "";
    const play = playKeyFor(s2, db.tuneUp);
    s2.crd = m.crdKey && play ? crdInKey(m.crd || "", m.crdKey, play) : m.crd || "";
    return;
  }
  const s = db.songs.find((x) => x.id === op.id && (!x.mine || x.ref));
  if (!s) return;
  if (op.move && ((_a2 = set == null ? void 0 : set.hidden) == null ? void 0 : _a2.to) === true && !s.ref) {
    db.songs = db.songs.filter((x) => x !== s);
    return;
  }
  for (const [f, ch] of Object.entries(set || {})) {
    if (s.ref && V2_BAND_SONG_FIELDS.includes(f)) continue;
    if (f === "crd") {
      const play = playKeyFor(s, db.tuneUp);
      s.crd = ch.key && play ? crdInKey(ch.to, ch.key, play) : ch.to;
    } else if (ch.to === "" && !V2_CAT_FIELDS.includes(f)) delete s[f];
    else s[f] = ch.to;
  }
}
const MY_BANDS_KEY = "rep_my_bands" + DATA_NS;
function myBands() {
  try {
    return JSON.parse(localStorage.getItem(MY_BANDS_KEY) || "null");
  } catch {
    return null;
  }
}
async function myBandsRefresh(quiet) {
  const cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) return null;
  try {
    await ghLoginEnsure(cfg);
    const h = { "Authorization": "token ".concat(cfg.token), "Accept": "application/vnd.github.v3+json" };
    const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(DATA_REPO, "/contents/?ref=").concat(encodeURIComponent(DATA_BRANCH), "&_=").concat(Date.now()), { headers: h, cache: "no-store" });
    if (!r.ok) throw new Error("list ".concat(r.status));
    const ids = (await r.json()).map((f) => {
      var _a2;
      return (_a2 = /^band_(.+)\.json$/.exec(f.name)) == null ? void 0 : _a2[1];
    }).filter(Boolean);
    const fbM = acct() ? await fbRoot("GET", "members") || {} : null;
    const bands = await Promise.all(ids.map(async (id) => {
      var _a2, _b2, _c2;
      const b = await repoGetFile(cfg, "band_".concat(id, ".json")).catch(() => null);
      return { id, name: (b == null ? void 0 : b.name) || ((_a2 = getProfiles().find((p) => p.id === id)) == null ? void 0 : _a2.name) || id, role: (fbM ? (_b2 = fbM[adminGig(id)]) == null ? void 0 : _b2[fbMyUid()] : (_c2 = b == null ? void 0 : b.members) == null ? void 0 : _c2[cfg.login]) || "" };
    }));
    const v = { login: cfg.login, at: Date.now(), admin: isAdmin(), bands };
    localStorage.setItem(MY_BANDS_KEY, JSON.stringify(v));
    renderProfileSelect();
    renderAccount();
    renderLiveTabs();
    identityCheck();
    renderAll();
    return v;
  } catch (e) {
    if (!quiet) toast("Couldn't read your bands: " + e.message, 4e3);
    return null;
  }
}
function myBandList() {
  var _a2;
  const v = myBands(), login = (_a2 = getGithubConfig()) == null ? void 0 : _a2.login;
  if (!v || !login || v.login !== login) return null;
  return v.bands.filter((b) => isAdmin() || v.admin || b.role).map((b) => ({ id: b.id, name: b.name, role: b.role }));
}
function myBandRole(id = PROFILE) {
  var _a2, _b2;
  return ((_b2 = (_a2 = myBandList()) == null ? void 0 : _a2.find((b) => b.id === id)) == null ? void 0 : _b2.role) || "";
}
function typingIn(el, again) {
  const f = document.activeElement;
  if (!f || f.tagName !== "INPUT" || !el.contains(f) || !/^(acc|gst|adp|adk)-/.test(f.id)) return false;
  if (!f.dataset.wait) {
    f.dataset.wait = "1";
    f.addEventListener("blur", () => setTimeout(again, 200), { once: true });
  }
  return true;
}
function keepTyped(el) {
  const v = [...el.querySelectorAll("input,select,.live-err")].filter((x) => /^(acc|gst|adp|adk)-/.test(x.id) && x.type !== "file").map((x) => [x.id, x.className === "live-err" ? "textContent" : "value", x.className === "live-err" ? x.textContent : x.value]);
  return () => v.forEach(([id, k, t]) => {
    const x = document.getElementById(id);
    if (x && t) x[k] = t;
  });
}
function openAccountModal() {
  renderAccount();
  openModal("account-modal");
  myBandsRefresh(true);
}
function renderAccount() {
  var _a2, _b2;
  const el = document.getElementById("account-body");
  if (!el || typingIn(el, renderAccount)) return;
  const gh = getGithubConfig(), fb = getFbConfig();
  const bands = myBandList();
  const roleWord = (r) => r === "lead" ? "Lead" : r === "mate" ? "Mate" : "\u2014";
  const clash = identityClash();
  const pwForm = '<div id="acc-pw" class="hidden" style="margin-top:8px"><div class="acc-row">\n      <input class="fi" id="acc-pw-old" type="password" autocomplete="current-password" placeholder="Current password">\n      <input class="fi" id="acc-pw-new" type="password" autocomplete="new-password" placeholder="New password">\n      <input class="fi" id="acc-pw-again" type="password" autocomplete="new-password" placeholder="New password again" onkeydown="if(event.key===\'Enter\')pwChange()">\n      <button class="btn btn-primary btn-sm" onclick="pwChange()">Change</button></div><div class="live-err" id="acc-pw-err"></div></div>';
  const a = acct();
  const top = a ? '\n    <div class="acc-sec"><div>Signed in as <b class="no-tr">'.concat(esc(a.name), '</b> <span class="adm-dim no-tr">').concat(esc(fb.email || ""), "</span>").concat(fbIsAdmin ? " \xB7 <b>admin</b>" : "", "</div>\n      ").concat(ssErr ? '<div class="adm-warn">'.concat(esc(ssErr), "</div>") : "", '\n      <div class="acc-row" style="margin-top:8px"><button class="btn btn-secondary btn-sm" onclick="pwChangeOpen()">\u{1F511} Change password</button>\n        <button class="btn btn-secondary btn-sm" onclick="closeModal(\'account-modal\');liveSignOut()">Sign out</button></div>').concat(pwForm, "</div>") : !(gh == null ? void 0 : gh.token) && !liveSignedIn() && (fb == null ? void 0 : fb.apiKey) ? '\n    <div class="acc-sec"><div class="acc-h">Sign in</div>'.concat(signInForm("acc", "accountSignIn"), '\n      <div class="adm-dim" style="margin-top:8px">Still using your own GitHub token? <a class="acc-link" href="#" onclick="event.preventDefault();closeModal(\'account-modal\');openGithubConfigModal(\'sync\')">Paste it here</a></div></div>') : (clash ? '<div class="acc-warn">\u26A0 <b>These sign-ins look like two different people.</b> '.concat(esc(clash), '<br>Until they match, the app uses the lower role.\n      <div class="acc-row" style="margin-top:6px"><button class="btn btn-secondary btn-sm" onclick="closeModal(\'account-modal\');liveSignOut()">Sign out of Firebase</button>\n      <button class="btn btn-secondary btn-sm" onclick="closeModal(\'account-modal\');openGithubConfigModal(\'none\')">Change token</button>\n      ').concat(fbLogin && fbLogin !== (gh == null ? void 0 : gh.login) ? '<button class="btn btn-secondary btn-sm" onclick="identityLink()">Link to '.concat(esc((gh == null ? void 0 : gh.login) || ""), "</button>") : "", "</div></div>") : "") + '\n    <div class="acc-sec"><div class="acc-h">GitHub <span class="adm-dim">(songs and setlists, private repo '.concat(esc(DATA_OWNER), "/").concat(esc(DATA_REPO), ")</span></div>\n      ").concat((gh == null ? void 0 : gh.token) ? "<div>Signed in as <b>".concat(esc(gh.login || "\u2026"), "</b> <button class=\"btn btn-secondary btn-sm\" onclick=\"closeModal('account-modal');openGithubConfigModal('none')\">Change token</button></div>") : "<div>No token yet. <button class=\"btn btn-primary btn-sm\" onclick=\"closeModal('account-modal');openGithubConfigModal('none')\">Add your token</button></div>", '</div>\n    <div class="acc-sec"><div class="acc-h">Firebase <span class="adm-dim">(Live: audience page, requests)</span></div>\n      ').concat(liveSignedIn() ? "<div>Signed in as <b>".concat(esc(fb.email || ""), "</b>").concat(fbIsAdmin ? " \xB7 <b>admin</b>" : "", ' <button class="btn btn-secondary btn-sm" onclick="pwChangeOpen()">\u{1F511} Change password</button> <button class="btn btn-secondary btn-sm" onclick="closeModal(\'account-modal\');liveSignOut()">Sign out</button></div>').concat(pwForm) : (fb == null ? void 0 : fb.apiKey) ? signInForm("acc", "accountSignIn") : "<div>Not set up on this device \u2014 the <a href=\"#\" onclick=\"event.preventDefault();closeModal('account-modal');document.querySelector('.tab-btn[data-tab=live]').click()\">Live</a> tab sets it up.</div>", "</div>");
  const back = keepTyped(el);
  const pwOpen = ((_a2 = document.getElementById("acc-pw")) == null ? void 0 : _a2.classList.contains("hidden")) === false;
  el.innerHTML = top + '\n    <div class="acc-sec"><div class="acc-h">Your bands</div>\n      '.concat(bands ? bands.length ? bands.map((b) => '<div class="acc-band">'.concat(b.id === PROFILE ? "\u25B8 " : "", '<a href="?profile=').concat(encodeURIComponent(b.id), '" onclick="event.preventDefault();openBand(').concat(jsq(b.id), ')">').concat(esc(b.name), '</a> <span class="adm-dim">').concat(roleWord(b.role)).concat(b.id === PROFILE && fbRole ? " \xB7 Live: " + roleWord(fbRole) : "", "</span></div>")).join("") : '<div class="adm-dim">You aren\'t in any band yet \u2014 ask the admin.</div>' : '<div class="adm-dim">'.concat(ghCan() ? "Reading your bands\u2026" : "Sign in to see your bands.", "</div>"), "</div>");
  back();
  if (pwOpen) (_b2 = document.getElementById("acc-pw")) == null ? void 0 : _b2.classList.remove("hidden");
}
async function accountSignIn() {
  return signInGo("acc-email", "acc-password", "acc-err");
}
const ADMIN_LOGINS = ["andreabarsanti-alt"];
function isAdmin() {
  var _a2;
  if (liveSignedIn()) return fbIsAdmin === true;
  const l = (_a2 = getGithubConfig()) == null ? void 0 : _a2.login;
  return !!l && ADMIN_LOGINS.includes(l);
}
function renderAdminTabBtn() {
  const b = document.getElementById("admin-tab-btn");
  if (b) b.style.display = isAdmin() ? "" : "none";
  renderAdminBadge();
  renderMateProposalsBtn();
  renderLeadScrollToggle();
}
function renderAdminBadge() {
  const b = document.getElementById("admin-badge");
  if (!b) return;
  const n = isAdmin() ? propOpenForMe().length : 0;
  b.textContent = n;
  b.classList.toggle("hidden", !n);
}
function adminPropsHtml() {
  const list = propOpenForMe();
  const rows = list.map((p) => {
    const d = p.data;
    return '<div class="prop-card"><div class="prop-h">'.concat(d.to === "admin" ? '<b class="no-tr">'.concat(esc(adminBandName(d.band)), "</b> \xB7 ") : "").concat(esc(d.by), " \xB7 ").concat(esc(new Date(d.at).toLocaleString()), " \xB7 ").concat((d.ops || []).length, " change").concat((d.ops || []).length === 1 ? "" : "s", "</div>\n      ").concat((d.ops || []).map((op) => '<div class="prop-op">'.concat(propOpLine(op), "</div>")).join(""), "</div>");
  }).join("");
  return '<div class="adm-sec"><div class="adm-sec-h">\u{1F4E5} Proposals <span class="adm-dim">'.concat(esc(adminBandName(PROFILE)), " \xB7 ").concat(list.length, " open</span>\n      ").concat(list.length ? '<button class="btn btn-primary btn-sm" onclick="openProposalsModal()">Review</button>' : "", '\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="proposalsRefresh()" title="Check for new proposals">\u21BB</button></div>\n    ').concat(propErr ? '<div class="adm-warn">'.concat(esc(propErr), "</div>") : "").concat(rows || '<div class="adm-dim">No open proposals for this band</div>', "</div>");
}
let adminData = null, adminErr = "", adminBusy = false, adminQ = "", adminOrphans = false;
const adminOpen = /* @__PURE__ */ new Set();
function adminHeaders(cfg) {
  return { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
}
async function adminLoad() {
  const cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) {
    adminErr = noToken();
    renderAdminTab();
    return;
  }
  adminBusy = true;
  renderAdminTab();
  try {
    const h = adminHeaders(cfg);
    const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(DATA_REPO, "/contents/?ref=").concat(encodeURIComponent(DATA_BRANCH), "&_=").concat(Date.now()), { headers: h, cache: "no-store" });
    if (!r.ok) throw new Error("list ".concat(r.status));
    const names = (await r.json()).map((f) => f.name);
    const bandIds = names.map((n) => {
      var _a2;
      return (_a2 = /^band_(.+)\.json$/.exec(n)) == null ? void 0 : _a2[1];
    }).filter(Boolean);
    const users = names.filter((n) => /^user_.+\.json$/.test(n));
    const [cat, ...bands] = await Promise.all([repoGetWithSha(cfg, SONGS_FILE, h), ...bandIds.map((id) => repoGetWithSha(cfg, "band_".concat(id, ".json"), h))]);
    adminData = { cat, bands: Object.fromEntries(bandIds.map((id, i) => [id, bands[i]])), users, people: {}, fbMembers: {}, fbErr: "" };
    adminErr = "";
    if (liveSignedIn()) {
      try {
        const [people, members, admins] = await Promise.all([fbRoot("GET", "people"), fbRoot("GET", "members"), fbRoot("GET", "admins")]);
        adminData.people = people || {};
        adminData.fbMembers = members || {};
        adminData.admins = admins || {};
        await adminLoadPeople();
      } catch (e) {
        adminData.fbErr = /permission/i.test(e.message) ? "Firebase: paste the new rules (accounts by uid)" : "Firebase: " + e.message;
      }
    } else adminData.fbErr = "Sign in (\u22EF \u2192 \u{1F464} Account) to manage people";
    const reg = getProfiles().slice();
    let changed = false;
    bandIds.forEach((id) => {
      var _a2;
      const name = (_a2 = adminData.bands[id].json) == null ? void 0 : _a2.name, p = reg.find((x) => x.id === id);
      if (!p) {
        reg.push({ id, name: name || id });
        changed = true;
      } else if (name && p.name !== name) {
        p.name = name;
        changed = true;
      }
    });
    if (changed) {
      saveProfiles(reg);
      renderProfileSelect();
    }
  } catch (e) {
    adminErr = e.message;
  }
  adminBusy = false;
  renderAdminTab();
}
async function adminPut(path, obj, sha, what) {
  const cfg = await ghReady();
  try {
    await repoPutFile(cfg, path, JSON.stringify(obj, null, 1), sha, adminHeaders(cfg));
  } catch (e) {
    toast(/does not match|expected|409|conflict/i.test(e.message) ? "Changed meanwhile \u2014 reloaded, try again" : "".concat(what, " failed: ").concat(e.message), 5e3);
    await adminLoad();
    return false;
  }
  return true;
}
function adminBandName(id) {
  var _a2, _b2, _c2;
  return ((_b2 = (_a2 = adminData == null ? void 0 : adminData.bands[id]) == null ? void 0 : _a2.json) == null ? void 0 : _b2.name) || ((_c2 = getProfiles().find((p) => p.id === id)) == null ? void 0 : _c2.name) || id;
}
function renderAdminTab() {
  var _a2;
  const root = document.getElementById("admin-root");
  if (!root || typingIn(root, renderAdminTab)) return;
  if (!isAdmin()) {
    root.innerHTML = '<div class="empty" style="padding:40px 10px">Admins only</div>';
    return;
  }
  if (!adminData) {
    root.innerHTML = '<div class="empty" style="padding:40px 10px">'.concat(adminErr ? esc(adminErr) : adminBusy ? "Loading the data repo\u2026" : "", "</div>");
    if (!adminBusy && !adminErr) adminLoad();
    return;
  }
  const bands = Object.entries(adminData.bands);
  const bandRows = bands.map(([id, b]) => {
    const j = b.json || {}, members = adminMemberRows(id);
    const open = adminOpen.has(id);
    return '<div class="adm-band">\n      <div class="adm-band-h">\n        <button class="btn btn-secondary btn-sm btn-icon" onclick="adminToggle('.concat(jsq(id), ')">').concat(open ? "\u25BE" : "\u25B8", "</button>\n        <b>").concat(esc(adminBandName(id)), "</b> <code>").concat(esc(id), '</code>\n        <span class="adm-dim">').concat(Object.keys(j.songs || {}).length, " songs \xB7 ").concat(members.length, " member").concat(members.length === 1 ? "" : "s", '</span>\n        <span class="adm-btns"><button class="btn btn-secondary btn-sm" onclick="adminRenameBand(').concat(jsq(id), ')">\u270E Rename</button>\n        <a class="btn btn-secondary btn-sm" href="?profile=').concat(encodeURIComponent(id), '" onclick="event.preventDefault();openBand(').concat(jsq(id), ')">Open</a></span>\n      </div>\n      ').concat(open ? '<div class="adm-members">\n        '.concat(members.map((m) => '<div class="adm-member"><span>\u{1F464} '.concat(esc(m.email || m.login)).concat(m.email && m.login ? ' <span class="adm-dim">@'.concat(esc(m.login), "</span>") : "", "\n            ").concat(m.admin ? '<span class="adm-dim">\xB7 admin</span>' : "", "\n            ").concat(!m.uid ? '<span class="adm-warn" title="No account linked yet: add them in \u{1F465} People">hasn\'t signed in</span>' : !m.inFb && !m.admin ? '<span class="adm-warn" title="Signed in, but not on this band\'s Firebase list yet: change the role (or remove and add) to put them there">not on Firebase yet</span>' : "", "\n            ").concat(!m.login ? '<span class="adm-warn" title="Not switched to the single sign-in yet: Switch in \u{1F465} People">no short name</span>' : "", "\n            ").concat(m.dupLogin ? '<span class="adm-warn" title="Another Firebase account recorded the same GitHub login: someone signed in to Firebase as one person with another person\'s GitHub token on the same device">same GitHub login as another account</span>' : "", '</span>\n          <select class="profile-select" onchange="adminSetRole(').concat(jsq(id), ", ").concat(jsq(m.key), ', this.value)">\n            <option value="lead" ').concat(m.role === "lead" ? "selected" : "", '>Lead</option><option value="mate" ').concat(m.role !== "lead" ? "selected" : "", '>Mate</option></select>\n          <button class="btn btn-secondary btn-sm btn-icon" onclick="adminRemoveMember(').concat(jsq(id), ", ").concat(jsq(m.key), ')" title="Remove from this band">\u2715</button></div>')).join("") || '<div class="adm-dim">No members yet</div>', '\n        <div class="adm-member">\n          <select class="profile-select" id="adm-person-').concat(esc(id), '"><option value="">Add a person\u2026</option>').concat(Object.entries(adminPeopleById()).filter(([uid2]) => !members.some((m) => m.uid === uid2)).map(([uid2, p]) => '<option value="'.concat(esc(uid2), '">').concat(esc(p.email || uid2)).concat(p.login ? " \xB7 @" + esc(p.login) : "", "</option>")).join(""), '</select>\n          <span class="adm-dim">or</span><input class="fi" id="adm-add-').concat(esc(id), '" placeholder="Short name" style="max-width:160px">\n          <select class="profile-select" id="adm-role-').concat(esc(id), '"><option value="mate">Mate</option><option value="lead">Lead</option></select>\n          <button class="btn btn-primary btn-sm" onclick="adminAddMember(').concat(jsq(id), ')">+ Add</button></div>\n        ').concat(adminData.fbErr ? '<div class="adm-warn">'.concat(esc(adminData.fbErr), "</div>") : "", '\n        <div class="adm-dim">Someone new? Add them in \u{1F465} People first.</div>\n      </div>') : "", "\n    </div>");
  }).join("");
  const cat = ((_a2 = adminData.cat.json) == null ? void 0 : _a2.songs) || {};
  const use = (id) => bands.filter(([, b]) => {
    var _a3, _b2;
    return (_b2 = (_a3 = b.json) == null ? void 0 : _a3.songs) == null ? void 0 : _b2[id];
  }).map(([bid, b]) => ({
    bid,
    hidden: !!b.json.songs[id].hidden,
    sets: (b.json.setlists || []).filter((sl) => (sl.items || []).some((it) => it.songId === id || it.altSongId === id)).map((sl) => sl.name)
  }));
  const q = adminQ.trim().toLowerCase();
  const songs = Object.entries(cat).map(([id, c]) => ({ id, c, u: use(id) })).filter((x) => !adminOrphans || !x.u.length || x.u.every((u) => u.hidden)).filter((x) => !q || (x.c.title || "").toLowerCase().includes(q) || songTagsText(x.c).toLowerCase().includes(q)).sort((a, b) => (a.c.title || "").localeCompare(b.c.title || ""));
  const songRows = songs.slice(0, 200).map(({ id, c, u }) => '<div class="adm-song">\n      <span class="adm-song-t">'.concat(esc(c.title || id), "<small>").concat(esc(songArtist(c)), '</small></span>\n      <span class="adm-dim">').concat(u.length ? u.map((x) => "".concat(esc(adminBandName(x.bid))).concat(x.hidden ? " \u{1F648}" : "")).join(" \xB7 ") : "no band", '</span>\n      <button class="btn btn-danger btn-sm" onclick="adminDeleteSong(').concat(jsq(id), ')" title="Remove from the catalogue and every band, for good">\u{1F5D1} Delete for good</button></div>')).join("");
  const back = keepTyped(root);
  root.innerHTML = '<div class="live-bar">\n      <h3 class="live-req-h">Admin</h3>\n      <span class="live-status">'.concat(esc(DATA_OWNER), "/").concat(esc(DATA_REPO), " \xB7 ").concat(esc(DATA_BRANCH), '</span>\n      <span class="live-bar-right"><button class="btn btn-secondary btn-sm btn-icon" onclick="adminData=null;adminLoad()" title="Reload">\u21BB</button></span>\n    </div>\n    ').concat(adminFollowHtml(), "\n    ").concat(adminPropsHtml(), "\n    ").concat(adminPeopleHtml(), "\n    ").concat(adminKeysHtml(), "\n    ").concat(adminReviewHtml(), '\n    <div class="adm-sec"><div class="adm-sec-h">Bands <button class="btn btn-primary btn-sm" onclick="adminCreateBand()">+ New band</button></div>').concat(bandRows, '</div>\n    <div class="adm-sec"><div class="adm-sec-h">').concat(adminSecHead("cat", "Catalogue"), ' <span class="adm-dim">').concat(Object.keys(cat).length, " songs</span></div>\n      ").concat(adminSecOpen("cat") ? '<div class="adm-member"><input class="fi" id="adm-cat-q" placeholder="Search title or artist" value="'.concat(esc(adminQ), '" oninput="adminSearch(this.value)" style="max-width:280px">\n        <label class="tune-toggle cb"><input type="checkbox" ').concat(adminOrphans ? "checked" : "", ' onchange="adminOrphans=this.checked;renderAdminTab()"><span class="cb-on">Only songs no band plays or hidden everywhere</span><span class="cb-off">All songs</span></label></div>\n      ').concat(songRows || '<div class="adm-dim">No songs match</div>').concat(songs.length > 200 ? '<div class="adm-dim">\u2026 '.concat(songs.length - 200, " more \u2014 search to narrow</div>") : "") : "", "</div>\n    ").concat(adminTotHtml());
  back();
}
let adminReview = null;
const CRD_FLAG_SHORT = { tab: "tab block", words: "chords with words", rows: "broken chord rows", wide: "wide line", nochords: "no chords", empty: "empty" };
function adminReviewScan() {
  var _a2;
  const cat = ((_a2 = adminData.cat.json) == null ? void 0 : _a2.songs) || {}, rows = [];
  for (const [id, c] of Object.entries(cat)) {
    if (!c.crd) continue;
    const a = crdAutoFix(c.crd), changed = a.text !== c.crd;
    const flags = crdReviewFlags(a.text, c.crdKey || c.origKey);
    if (changed || flags.length) rows.push({ id, title: c.title || id, fixed: changed ? a.text : null, sum: changed ? crdFixSummary(a.notes) || "tidied spacing" : "", flags });
  }
  rows.sort((a, b) => a.title.localeCompare(b.title));
  adminReview = { rows };
  renderAdminTab();
}
function adminReviewHtml() {
  const r = adminReview;
  const head = '<div class="adm-sec-h">\u{1F50D} Review chord sheets <button class="btn btn-secondary btn-sm" onclick="adminReviewScan()">'.concat(r ? "\u21BB Scan again" : "Scan", "</button></div>");
  if (!r) return '<div class="adm-sec">'.concat(head, '<div class="adm-dim">Checks every sheet in songs.json (labels, header lines, spelling, spacing, tab blocks, broken chord rows, wide lines, key). Nothing changes until you fix.</div></div>');
  const nFix = r.rows.filter((x) => x.fixed).length;
  const rows = r.rows.slice(0, 200).map((x) => '<div class="adm-song"><span class="adm-song-t">'.concat(esc(x.title), "<small>").concat(esc(x.sum), '</small></span>\n      <span class="adm-dim">').concat(x.flags.map((f) => esc(f.type === "key" ? f.msg : CRD_FLAG_SHORT[f.type])).join(" \xB7 "), "</span></div>")).join("");
  return '<div class="adm-sec">'.concat(head, '\n    <div class="adm-member"><b>').concat(r.rows.length, '</b>&nbsp;<span class="adm-dim">songs with something to fix or check \xB7 ').concat(nFix, " can be tidied</span>\n      ").concat(nFix ? '<button class="btn btn-primary btn-sm" onclick="adminReviewFixAll()">Fix all ('.concat(nFix, ")</button>") : "", "</div>\n    ").concat(rows || '<div class="adm-dim">Every sheet looks fine</div>').concat(r.rows.length > 200 ? '<div class="adm-dim">\u2026 '.concat(r.rows.length - 200, " more</div>") : "", '\n    <div class="adm-dim">Fix all only makes the safe fixes. Flagged lines are fixed per song: \u270E \u2192 \u2922 Full editor \u2192 \u{1F50D} Review.</div></div>');
}
async function adminReviewFixAll() {
  const fix = adminReview.rows.filter((x) => x.fixed);
  if (!fix.length || !confirm("Tidy ".concat(fix.length, " chord sheet").concat(fix.length === 1 ? "" : "s", " in songs.json? Every band that plays them sees the change (labels, header lines, spelling, spacing). Flagged lines aren't touched.\n\nOther devices get it with their next \u21BB Sync."))) return;
  const old = adminData.cat.json, cat = JSON.parse(JSON.stringify(old));
  fix.forEach((x) => {
    cat.songs[x.id].crd = x.fixed;
  });
  cat.rev = (cat.rev || 0) + 1;
  if (!await adminPut(SONGS_FILE, cat, adminData.cat.sha, "Fix")) return;
  let local = 0;
  fix.forEach((x) => {
    const s = db.songs.find((y) => y.id === x.id && (!y.mine || y.ref)), o = old.songs[x.id];
    if (!s) return;
    const play = playKeyFor(s, db.tuneUp), inKey = (t) => o.crdKey && play ? crdInKey(t, o.crdKey, play) : t;
    if (inKey(o.crd || "") !== (s.crd || "")) return;
    s.crd = inKey(x.fixed);
    local++;
  });
  if (local) {
    save();
    renderAll();
  }
  toast("".concat(fix.length, " sheet").concat(fix.length === 1 ? "" : "s", " tidied in songs.json"));
  adminReview = null;
  await adminLoad();
  adminReviewScan();
}
function adminSearch(v) {
  adminQ = v;
  renderAdminTab();
  const el = document.getElementById("adm-cat-q");
  if (el) {
    el.focus();
    el.setSelectionRange(v.length, v.length);
  }
}
function adminToggle(id) {
  adminOpen.has(id) ? adminOpen.delete(id) : adminOpen.add(id);
  renderAdminTab();
}
const ADMIN_SECS_KEY = "rep_admin_secs";
function adminSecOpen(id) {
  try {
    return !!(JSON.parse(localStorage.getItem(ADMIN_SECS_KEY) || "{}") || {})[id];
  } catch {
    return false;
  }
}
function adminSecToggle(id) {
  let st = {};
  try {
    st = JSON.parse(localStorage.getItem(ADMIN_SECS_KEY) || "{}") || {};
  } catch {
  }
  st[id] = !st[id];
  try {
    localStorage.setItem(ADMIN_SECS_KEY, JSON.stringify(st));
  } catch {
  }
  if (id === "tot" && st[id] && !adminTot && !adminTotBusy) adminTotLoad();
  renderAdminTab();
}
function adminSecHead(id, title) {
  const open = adminSecOpen(id);
  return '<button class="btn btn-secondary btn-sm btn-icon" onclick="adminSecToggle('.concat(jsq(id), ')" title="').concat(open ? "Collapse" : "Expand", '">').concat(open ? "\u25BE" : "\u25B8", "</button>").concat(title);
}
let adminTot = null, adminTotErr = "", adminTotBusy = false, adminTotQ = "", adminTotKind = "all";
const adminTotOpenSongs = /* @__PURE__ */ new Set();
async function adminTotLoad() {
  if (!liveSignedIn()) {
    adminTotErr = "Sign in (\u22EF \u2192 \u{1F464} Account) to see the likes and requests";
    renderAdminTab();
    return;
  }
  adminTotBusy = true;
  renderAdminTab();
  try {
    const [reqs, likes] = await Promise.all(["requests", "likes"].map((n) => fbReq("GET", n)));
    adminTot = { reqs: fbObj(reqs), likes: fbObj(likes) };
    liveLikes = adminTot.likes;
    adminTotErr = "";
  } catch (e) {
    adminTotErr = /permission/i.test(e.message) ? "Firebase: permission denied (admin or lead sign-in needed)" : "Firebase: " + e.message;
  }
  adminTotBusy = false;
  renderAdminTab();
}
function adminTotWhen(t) {
  const d = /* @__PURE__ */ new Date(+t);
  if (!+t || isNaN(d)) return "?";
  return d.toLocaleString(appLang === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function adminTotEntries(d) {
  const out = [];
  Object.entries(d.reqs || {}).forEach(([id, r]) => {
    if (!r || typeof r !== "object" || !(r.songId || r.text)) return;
    const who = (r.name || "no name") + (r.msg ? ' \u2014 "' + r.msg + '"' : "") + (r.status ? " \xB7 " + r.status : "");
    const del = { ["requests/".concat(id)]: null };
    if (!r.songId) out.push({ kind: "text", key: "_text", id, label: '\u{1F4AC} "'.concat(r.text, '" \xB7 ').concat(who), when: +r.at || 0, edit: "req", del });
    else out.push({ kind: "reqs", key: fbKey(r.songId), id, label: "".concat(adminTotWhen(r.at), " \xB7 ").concat(who), when: +r.at || 0, edit: "req", move: true, del });
  });
  Object.entries(d.likes || {}).forEach(([k, phones]) => Object.keys(fbObj(phones)).forEach((ph) => {
    var _a2, _b2;
    const seen = (_b2 = (_a2 = d.visits) == null ? void 0 : _a2[ph]) == null ? void 0 : _b2.last;
    out.push({ kind: "likes", key: k, id: ph, label: liveLikeLoaded(ph) ? "loaded from a snapshot" : seen ? "a phone last on the page " + adminTotWhen(seen) : "a phone", when: +seen || 0, del: { ["likes/".concat(k, "/").concat(ph)]: null } });
  }));
  return out;
}
function adminTotRows() {
  if (!adminTot) return [];
  return adminTotEntries({ ...adminTot, visits: { ...liveVisits || {}, ...liveLiveVisits || {} } });
}
function adminTotHtml() {
  const head = '<div class="adm-sec-h">'.concat(adminSecHead("tot", "\u2764 Likes &amp; \u{1F64B} Requests"), ' <span class="adm-dim">').concat(esc(adminBandName(PROFILE)), "</span>\n    ").concat(adminSecOpen("tot") ? '<button class="btn btn-secondary btn-sm btn-icon" onclick="adminTotLoad()" title="Reload">\u21BB</button>' : "", "</div>");
  if (!adminSecOpen("tot")) return '<div class="adm-sec">'.concat(head, "</div>");
  if (!adminTot && !adminTotBusy && !adminTotErr) setTimeout(adminTotLoad, 0);
  if (!adminTot) return '<div class="adm-sec">'.concat(head, '<div class="adm-dim">').concat(adminTotBusy || !adminTotErr ? "Loading\u2026" : esc(adminTotErr), "</div></div>");
  const rows = adminTotRows();
  const idOf = {};
  db.songs.forEach((s) => {
    idOf[fbKey(s.id)] = s;
  });
  const q = adminTotQ.trim().toLowerCase();
  const groups = {};
  rows.forEach((e, i) => {
    if (adminTotKind === "likes" && e.kind !== "likes") return;
    if (adminTotKind === "reqs" && e.kind === "likes") return;
    e.i = i;
    (groups[e.key] = groups[e.key] || []).push(e);
  });
  const titleOf = (k) => {
    var _a2;
    return k === "_text" ? "\u{1F4AC} Messages and other requests" : ((_a2 = idOf[k]) == null ? void 0 : _a2.title) || "(not a song of this band: ".concat(k, ")");
  };
  const list = Object.entries(groups).filter(([k]) => !q || titleOf(k).toLowerCase().includes(q) || songTagsText(idOf[k] || {}).toLowerCase().includes(q)).sort((a, b) => (a[0] === "_text") - (b[0] === "_text") || titleOf(a[0]).localeCompare(titleOf(b[0])));
  const songOpts = (sel) => db.songs.filter((s) => !s.tmp).slice().sort((a, b) => (a.title || "").localeCompare(b.title || "")).map((s) => '<option value="'.concat(esc(s.id), '" ').concat(s.id === sel ? "selected" : "", ">").concat(esc(s.title), "</option>")).join("");
  const entry = (e) => {
    var _a2;
    const sid = (_a2 = idOf[e.key]) == null ? void 0 : _a2.id;
    return '<div class="adm-tot-e"><span class="adm-tot-l">'.concat(e.kind === "likes" ? "<span>\u2764</span> " : e.kind === "reqs" ? "<span>\u{1F64B}</span> " : "", "<span>").concat(esc(e.label), "</span></span>\n      ").concat(e.edit === "req" ? '<button class="btn btn-secondary btn-sm" onclick="adminTotEditReq('.concat(e.i, ')">\u270E Edit</button>') : "", "\n      ").concat(e.move ? '<select class="profile-select adm-tot-move" onchange="adminTotMove('.concat(e.i, ', this.value)" title="Move to another song">').concat(sid ? "" : '<option value="">?</option>').concat(songOpts(sid), "</select>") : "", '\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="adminTotDel(').concat(e.i, ')" title="Remove">\u{1F5D1}</button></div>');
  };
  const html = list.map(([k, es]) => {
    const open = adminTotOpenSongs.has(k), s = idOf[k];
    const nl = es.filter((e) => e.kind === "likes").length, nr = es.length - nl;
    es.sort((a, b) => b.when - a.when);
    return '<div class="adm-song">\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="adminTotToggleSong('.concat(jsq(k), ')">').concat(open ? "\u25BE" : "\u25B8", '</button>\n      <span class="adm-song-t">').concat(esc(k === "_text" ? tr(titleOf(k)) : titleOf(k)), '</span>\n      <span class="adm-dim">').concat(k === "_text" ? "<span>".concat(nr === 1 ? "1 entry" : "".concat(nr, " entries"), "</span>") : "\u2764 ".concat(nl, " \xB7 \u{1F64B} ").concat(nr), "</span>\n      ").concat(open ? '<div class="adm-tot-list">'.concat(es.map(entry).join(""), "</div>") : "", "</div>");
  }).join("");
  return '<div class="adm-sec">'.concat(head, '\n    <div class="adm-member"><input class="fi" id="adm-tot-q" placeholder="Search title or artist" value="').concat(esc(adminTotQ), '" oninput="adminTotSearch(this.value)" style="max-width:280px">\n      <select class="profile-select" onchange="adminTotKind=this.value;renderAdminTab()">\n        <option value="all" ').concat(adminTotKind === "all" ? "selected" : "", '>\u2764 and \u{1F64B}</option>\n        <option value="likes" ').concat(adminTotKind === "likes" ? "selected" : "", '>\u2764 Likes only</option>\n        <option value="reqs" ').concat(adminTotKind === "reqs" ? "selected" : "", '>\u{1F64B} Requests only</option></select></div>\n    <div class="adm-dim">The audience\'s requests and likes in Firebase now. Tap \u25B8 on a song to see, edit or remove them.</div>\n    ').concat(html || '<div class="adm-dim">No entries</div>', "</div>");
}
function adminTotToggleSong(k) {
  adminTotOpenSongs.has(k) ? adminTotOpenSongs.delete(k) : adminTotOpenSongs.add(k);
  renderAdminTab();
}
function adminTotSearch(v) {
  adminTotQ = v;
  renderAdminTab();
  const el = document.getElementById("adm-tot-q");
  if (el) {
    el.focus();
    el.setSelectionRange(v.length, v.length);
  }
}
async function adminTotWrite(upd, done) {
  try {
    await fbReq("PATCH", "", upd);
  } catch (e) {
    toast("Failed: " + (/permission/i.test(e.message) ? "permission denied" : e.message), 4500);
    await adminTotLoad();
    return false;
  }
  let reqsChanged = false;
  Object.entries(upd).forEach(([p, v]) => {
    const m = /^requests\/([^/]+)(?:\/(\w+))?$/.exec(p);
    if (!m || !liveReqs[m[1]]) return;
    if (!m[2]) {
      if (v === null) {
        delete liveReqs[m[1]];
        reqsChanged = true;
      }
    } else {
      if (v === null) delete liveReqs[m[1]][m[2]];
      else liveReqs[m[1]][m[2]] = v;
      reqsChanged = true;
    }
  });
  if (reqsChanged) liveOnReqsChanged();
  if (done) toast(done);
  await adminTotLoad();
  renderLiveLikes();
  renderLiveLists();
  return true;
}
function adminTotSongTitle(e) {
  var _a2;
  return e.key === "_text" ? "" : ((_a2 = db.songs.find((s) => fbKey(s.id) === e.key)) == null ? void 0 : _a2.title) || e.key;
}
async function adminTotEditReq(i) {
  const e = adminTotRows()[i];
  if (!e || e.edit !== "req") return;
  const r = adminTot.reqs[e.id];
  if (!r) return;
  const upd = {}, p = "requests/".concat(e.id);
  if (!r.songId) {
    const t = prompt(tr("Text (up to 200 characters):"), r.text || "");
    if (t === null) return;
    if (!t.trim()) {
      toast("The text can't be empty: use \u{1F5D1} to remove it");
      return;
    }
    if (t.trim().slice(0, 200) !== r.text) upd[p + "/text"] = t.trim().slice(0, 200);
  }
  const name = prompt(tr("Name (empty = no name):"), r.name || "");
  if (name === null) return;
  const nn = name.trim().slice(0, 40);
  if (nn !== (r.name || "")) upd[p + "/name"] = nn || null;
  const msg = prompt(tr("Message (empty = none):"), r.msg || "");
  if (msg === null) return;
  const nm = msg.trim().slice(0, 200);
  if (nm !== (r.msg || "")) upd[p + "/msg"] = nm || null;
  if (!Object.keys(upd).length) return;
  await adminTotWrite(upd, "Request changed");
}
async function adminTotMove(i, songId) {
  var _a2;
  const e = adminTotRows()[i];
  if (!e || !e.move || !songId) return;
  const k = fbKey(songId);
  if (k === e.key) return;
  const upd = { ["requests/".concat(e.id, "/songId")]: songId };
  await adminTotWrite(upd, 'Moved to "' + (((_a2 = db.songs.find((s) => s.id === songId)) == null ? void 0 : _a2.title) || songId) + '"');
}
async function adminTotDel(i) {
  const e = adminTotRows()[i];
  if (!e) return;
  const t = adminTotSongTitle(e);
  const extra = e.kind === "likes" ? "" : "\n\n" + tr("The request goes from the Gigs tab's list too.");
  const q = e.kind === "likes" ? "Remove this \u2764 like?" : e.kind === "reqs" ? "Remove this \u{1F64B} request?" : "Remove this message?";
  if (!confirm("".concat(tr(q), "\n\n").concat(t ? '"'.concat(t, '"\n') : "").concat(tr(e.label)).concat(extra, "\n\n").concat(tr("This can't be undone.")))) return;
  await adminTotWrite(e.del, "Removed");
}
async function adminCreateBand() {
  var _a2;
  const name = (prompt("New band name:") || "").trim();
  if (!name) return;
  let id = slugifyProfile(name);
  const taken = /* @__PURE__ */ new Set([...Object.keys(adminData.bands), ...getProfiles().map((p) => p.id)]);
  for (let n = 2; taken.has(id); n++) id = slugifyProfile(name) + "_" + n;
  const login = (_a2 = getGithubConfig()) == null ? void 0 : _a2.login;
  const band = { name, tuneUp: false, songs: {}, members: login ? { [login]: "lead" } : {}, rev: 1, setlists: [], tagMeta: {} };
  if (!await adminPut("band_".concat(id, ".json"), band, void 0, "Create")) return;
  if (acct()) await fbRoot("PUT", "members/".concat(adminGig(id), "/").concat(fbMyUid()), "lead").catch(() => {
  });
  const reg = getProfiles().slice();
  if (!reg.some((p) => p.id === id)) {
    reg.push({ id, name });
    saveProfiles(reg);
    renderProfileSelect();
  }
  toast('Band "'.concat(name, '" created (').concat(id, ")"));
  adminOpen.add(id);
  await adminLoad();
  myBandsRefresh(true);
}
async function adminRenameBand(id) {
  const b = adminData.bands[id];
  const cur = adminBandName(id);
  const name = (prompt('New name for "'.concat(cur, '":'), cur) || "").trim();
  if (!name || name === cur) return;
  if (!await adminPut("band_".concat(id, ".json"), { ...b.json, name }, b.sha, "Rename")) return;
  const reg = getProfiles().slice();
  const p = reg.find((x) => x.id === id);
  if (p) p.name = name;
  else reg.push({ id, name });
  saveProfiles(reg);
  renderProfileSelect();
  toast("Band renamed");
  await adminLoad();
}
function adminGig(id) {
  return id + DATA_NS;
}
function adminPeopleById() {
  const out = {};
  Object.entries(adminData.people || {}).forEach(([u, p]) => {
    out[u] = p;
  });
  Object.entries(adminData.appUsers || {}).forEach(([u, x]) => {
    out[u] = { ...out[u] || {}, login: x.login, name: x.name };
  });
  Object.entries(adminData.accounts || {}).forEach(([u, a]) => {
    if (out[u]) out[u] = { ...out[u], email: a.email };
  });
  return out;
}
function adminMemberRows(id) {
  var _a2, _b2, _c2;
  const file = ((_b2 = (_a2 = adminData.bands[id]) == null ? void 0 : _a2.json) == null ? void 0 : _b2.members) || {}, fb = ((_c2 = adminData.fbMembers) == null ? void 0 : _c2[adminGig(id)]) || {}, people = adminPeopleById();
  const rows = Object.entries(fb).map(([uid2, role]) => {
    var _a3, _b3;
    return { uid: uid2, role, inFb: true, email: ((_a3 = people[uid2]) == null ? void 0 : _a3.email) || "", login: ((_b3 = people[uid2]) == null ? void 0 : _b3.login) || "" };
  });
  const pick = (list) => list.length === 1 ? list[0] : list.find((u) => {
    var _a3;
    return ((_a3 = adminData.admins) == null ? void 0 : _a3[u]) === true;
  }) || "";
  Object.entries(file).forEach(([login, role]) => {
    const ru = pick(rows.filter((x) => x.login === login).map((x) => x.uid));
    const r = ru && rows.find((x) => x.uid === ru);
    if (r) {
      if (role === "lead") r.role = "lead";
      return;
    }
    const uid2 = pick(Object.entries(people).filter(([, p]) => p.login === login).map(([u]) => u));
    rows.push({ uid: uid2, role, inFb: false, login, email: uid2 ? people[uid2].email || "" : "" });
  });
  rows.forEach((r) => {
    var _a3;
    r.admin = !!(r.uid && ((_a3 = adminData.admins) == null ? void 0 : _a3[r.uid]) === true);
    r.dupLogin = !!(r.login && Object.entries(people).some(([u, p]) => p.login === r.login && u !== r.uid && r.uid));
  });
  rows.forEach((r) => {
    r.key = r.uid ? "uid:" + r.uid : "login:" + r.login;
  });
  return rows.sort((a, b) => (a.role !== "lead") - (b.role !== "lead") || (a.email || a.login).localeCompare(b.email || b.login));
}
async function adminWriteMember(id, m, role, what) {
  if (m.login) {
    const b = adminData.bands[id];
    const members = { ...b.json.members || {} };
    if (role) members[m.login] = role;
    else delete members[m.login];
    if (JSON.stringify(members) !== JSON.stringify(b.json.members || {}) && !await adminPut("band_".concat(id, ".json"), { ...b.json, members }, b.sha, what)) return;
  }
  if (m.uid && liveSignedIn()) {
    try {
      await fbRoot(role ? "PUT" : "DELETE", "members/".concat(adminGig(id), "/").concat(m.uid), role || void 0);
    } catch (e) {
      toast("".concat(what, ": the band file is done, Firebase failed (").concat(/permission/i.test(e.message) ? "paste the new rules" : e.message, ")"), 5e3);
      await adminLoad();
      return;
    }
  }
  toast(what);
  await adminLoad();
  myBandsRefresh(true);
}
const SA_API = "https://identitytoolkit.googleapis.com/v1/projects/";
let saTok = "", saExp = 0, saFor = "";
const saB64 = (x) => btoa(typeof x === "string" ? x : String.fromCharCode(...new Uint8Array(x))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
async function saToken(k) {
  if (saTok && saFor === k.key && Date.now() < saExp) return saTok;
  const der = Uint8Array.from(atob(k.key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const at = Math.floor(Date.now() / 1e3), aud = "https://oauth2.googleapis.com/token";
  const head = saB64(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + saB64(JSON.stringify({ iss: k.email, scope: "https://www.googleapis.com/auth/identitytoolkit", aud, iat: at, exp: at + 3600 }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head));
  const r = await fetch(aud, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + head + "." + saB64(sig)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Google refused the account key (" + (j.error_description || j.error || r.status) + ")");
  saTok = j.access_token;
  saFor = k.key;
  saExp = Date.now() + ((+j.expires_in || 3600) - 120) * 1e3;
  return saTok;
}
async function saCall(what, body, k = adminData == null ? void 0 : adminData.sa) {
  if (!k) throw new Error("the account key isn't set (\u{1F510} Keys, below)");
  const r = await fetch(SA_API + encodeURIComponent(k.project) + "/accounts" + what, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { "Authorization": "Bearer " + await saToken(k), ...body ? { "Content-Type": "application/json" } : {} },
    body: body && JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(fbAuthError(j));
  return j;
}
async function adminLoadPeople() {
  const d = adminData;
  try {
    [d.appUsers, d.gh, d.sa] = await Promise.all(["users", "secrets/github", "secrets/accounts"].map((p) => fbRoot("GET", p)));
    d.appUsers = d.appUsers || {};
  } catch (e) {
    d.appUsers = {};
    d.peopleErr = /permission/i.test(e.message) ? "Paste the new database rules in Firebase first (FIREBASE_SETUP.md, step 3)" : "Firebase: " + e.message;
    return;
  }
  if (!d.sa) return;
  try {
    d.accounts = Object.fromEntries(((await saCall(":batchGet?maxResults=500")).users || []).map((u) => [u.localId, { email: u.email || "", off: !!u.disabled }]));
  } catch (e) {
    d.saErr = e.message;
  }
}
function adminPeople(d = adminData) {
  const ids = /* @__PURE__ */ new Set([...Object.keys(d.accounts || {}), ...Object.keys(d.appUsers || {}), ...Object.keys(d.accounts ? {} : d.people || {})]);
  return [...ids].map((uid2) => {
    var _a2, _b2, _c2, _d;
    const u = (_a2 = d.appUsers) == null ? void 0 : _a2[uid2], a = (_b2 = d.accounts) == null ? void 0 : _b2[uid2], p = ((_c2 = d.people) == null ? void 0 : _c2[uid2]) || {};
    return {
      uid: uid2,
      email: (a == null ? void 0 : a.email) || p.email || "",
      login: (u == null ? void 0 : u.login) || "",
      name: (u == null ? void 0 : u.name) || "",
      oldLogin: p.login || "",
      at: +p.at || 0,
      ready: !!u,
      blocked: !!((u == null ? void 0 : u.blocked) || (a == null ? void 0 : a.off)),
      admin: ((_d = d.admins) == null ? void 0 : _d[uid2]) === true,
      gone: !!d.accounts && !a,
      bands: Object.keys(d.bands).map((id) => {
        var _a3, _b3;
        return { id, role: (_b3 = (_a3 = d.fbMembers) == null ? void 0 : _a3[adminGig(id)]) == null ? void 0 : _b3[uid2] };
      }).filter((b) => b.role)
    };
  }).sort((a, b) => a.ready === b.ready ? (a.name || a.email).localeCompare(b.name || b.email) : a.ready ? -1 : 1);
}
const LOGIN_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/;
function loginSlug(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 39);
}
function loginTaken(login, uid2, d = adminData) {
  return Object.entries(d.appUsers || {}).some(([u, x]) => u !== uid2 && String(x.login).toLowerCase() === login.toLowerCase());
}
function pwSuggest() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(12));
  return [...r].map((n, i) => (i && i % 4 === 0 ? "-" : "") + a[n % a.length]).join("");
}
function adminPeopleHtml() {
  const d = adminData, open = adminSecOpen("people"), list = adminPeople();
  const head = '<div class="adm-sec-h">'.concat(adminSecHead("people", "\u{1F465} People"), ' <span class="adm-dim">').concat(list.filter((p) => p.ready).length, "</span></div>");
  if (!open) return '<div class="adm-sec">'.concat(head, "</div>");
  if (d.peopleErr || !liveSignedIn()) return '<div class="adm-sec">'.concat(head, '<div class="adm-warn">').concat(esc(d.peopleErr || d.fbErr), "</div></div>");
  const me = fbMyUid(), btn = (f, p, label, title = "") => '<button class="btn btn-secondary btn-sm" onclick="'.concat(f, "(").concat(jsq(p.uid), ')" title="').concat(title, '">').concat(label, "</button>");
  const rows = list.map((p) => '<div class="adm-member adm-person"><span>\u{1F464} <b class="no-tr">'.concat(esc(p.name || p.email), "</b>").concat(p.name ? ' <span class="adm-dim no-tr">'.concat(esc(p.email), " \xB7 ").concat(esc(p.login), "</span>") : "", "\n      ").concat(p.uid === me ? '<span class="adm-dim">you</span>' : "", " ").concat(p.admin ? '<span class="adm-dim">admin</span>' : "", "\n      ").concat(p.blocked ? '<span class="adm-warn">blocked</span>' : "").concat(p.gone ? '<span class="adm-warn">no account any more</span>' : "", "\n      ").concat(!p.ready ? '<span class="adm-warn">not switched to the single sign-in</span>'.concat(p.oldLogin ? ' <span class="adm-dim no-tr">'.concat(esc(p.oldLogin), "</span>") : "") : "", '\n      <span class="adm-dim no-tr">').concat(p.bands.map((b) => esc(adminBandName(b.id)) + " (" + tr(b.role === "lead" ? "Lead" : "Mate") + ")").join(" \xB7 "), '</span>\n      <span class="adm-dim">').concat(p.at ? "last seen: " + esc(adminTotWhen(p.at)) : "not seen yet", '</span></span>\n    <span class="adm-btns">').concat(p.ready ? btn("adminPersonName", p, "\u270E Name") : btn("adminPersonSetup", p, "Switch", "Give them the shared token and a short name"), "\n      ").concat(d.accounts ? btn("adminPersonPassword", p, "\u{1F511} Password") + btn("adminPersonEmail", p, "\u2709 Email") : "", "\n      ").concat(p.uid === me ? "" : "".concat(btn("adminPersonAdmin", p, p.admin ? "Remove admin" : "Make admin"), "\n      ").concat(p.ready && d.accounts ? btn("adminPersonBlock", p, p.blocked ? "Unblock" : "\u26D4 Block") : "", "\n      ").concat(d.accounts ? '<button class="btn btn-danger btn-sm" onclick="adminPersonDelete('.concat(jsq(p.uid), ')">\u{1F5D1} Delete</button>') : ""), "</span></div>")).join("");
  const add = d.accounts ? '<div class="adm-person-add"><b>+ Add a person</b>\n      <div class="acc-row"><input class="fi" id="adp-name" placeholder="Name" autocomplete="off" oninput="adminPersonSlug()">\n        <input class="fi" id="adp-email" type="email" placeholder="Email" autocomplete="off" autocapitalize="off">\n        <input class="fi" id="adp-login" placeholder="Short name" autocomplete="off" autocapitalize="off" title="Names their files; can\'t be changed later">\n        <input class="fi" id="adp-pw" placeholder="First password" autocomplete="off" autocapitalize="off" value="'.concat(pwSuggest(), '">\n        <select class="profile-select" id="adp-band">').concat(Object.keys(d.bands).map((id) => '<option value="'.concat(esc(id), '" ').concat(id === PROFILE ? "selected" : "", ">").concat(esc(adminBandName(id)), "</option>")).join(""), '</select>\n        <select class="profile-select" id="adp-role"><option value="mate">Mate</option><option value="lead">Lead</option></select>\n        <button class="btn btn-primary btn-sm" onclick="adminPersonAdd()">+ Add</button></div>\n      <div class="adm-dim">Then send them the app\'s address, their email and this password. The short name names their files and stays the same for good.</div></div>') : '<div class="adm-warn">'.concat(esc(d.saErr || "To add people, change passwords, block or delete from here, set the account key in \u{1F510} Keys."), "</div>");
  return '<div class="adm-sec">'.concat(head).concat(rows || '<div class="adm-dim">Nobody yet</div>').concat(add, "</div>");
}
function adminKeysHtml() {
  const d = adminData, open = adminSecOpen("keys"), left = d.gh ? ssDaysLeft(d.gh.expires) : null, warn = !d.peopleErr && liveSignedIn() && (!d.gh || left !== null && left <= 30);
  const head = '<div class="adm-sec-h">'.concat(adminSecHead("keys", "\u{1F510} Keys"), " ").concat(warn ? '<span class="adm-warn">'.concat(esc(d.gh ? ssExpiryText(d.gh.expires) : "The shared GitHub token isn't set"), "</span>") : "", "</div>");
  if (!open) return '<div class="adm-sec">'.concat(head, "</div>");
  if (d.peopleErr || !liveSignedIn()) return '<div class="adm-sec">'.concat(head, '<div class="adm-warn">').concat(esc(d.peopleErr || d.fbErr), "</div></div>");
  return '<div class="adm-sec">'.concat(head, '\n    <div class="adm-person-add"><b>Shared GitHub token</b> <span class="adm-dim">').concat(d.gh ? d.gh.expires ? "Set \xB7 expires " + esc(d.gh.expires) : "Set \xB7 no expiry date" : "Not set", '</span>\n      <div class="acc-row"><input class="fi" id="adk-token" type="password" placeholder="github_pat_\u2026" autocomplete="off">\n        <label class="adm-dim">Expires <input class="fi" id="adk-exp" type="date" placeholder="YYYY-MM-DD" style="width:auto"></label>\n        <button class="btn btn-primary btn-sm" onclick="adminKeyToken()">Test and save</button></div>\n      <div class="adm-dim">A fine-grained token of your GitHub account: resource owner <code>').concat(esc(DATA_OWNER), "</code>, repositories <code>").concat(esc(DATA_REPO), "</code> and <code>").concat(esc(PERSONAL_REPO), '</code>, Contents: Read and write. Everyone gets the new one by themselves.</div></div>\n    <div class="adm-person-add"><b>Account key</b> <span class="adm-dim">').concat(d.sa ? d.saErr ? "" : "Set" : "Not set", "</span> ").concat(d.saErr ? '<span class="adm-warn">'.concat(esc(d.saErr), "</span>") : "", '\n      <div class="acc-row"><input class="fi" id="adk-sa" type="password" placeholder="Paste the key file\'s text" autocomplete="off">\n        <span class="adm-dim">or</span> <input id="adk-file" type="file" accept=".json,application/json" onchange="adminKeyFile(this)">\n        <button class="btn btn-primary btn-sm" onclick="adminKeyAccounts()">Test and save</button></div>\n      <div class="adm-dim">The JSON key of a Google service account whose only role is Firebase Authentication Admin. Only admins can read it.</div></div></div>');
}
function adminPersonSlug() {
  const n = document.getElementById("adp-name").value;
  document.getElementById("adp-login").value = loginSlug(n);
}
let adminDoing = false;
async function adminDo(what, fn) {
  var _a2, _b2;
  if (adminDoing) {
    toast("One moment\u2026");
    return;
  }
  adminDoing = true;
  (_b2 = (_a2 = document.activeElement) == null ? void 0 : _a2.blur) == null ? void 0 : _b2.call(_a2);
  try {
    await fn();
    document.querySelectorAll("#admin-root [id^=adp-],#admin-root [id^=adk-]").forEach((x) => x.remove());
    toast(what, 4e3);
  } catch (e) {
    toast("Failed: " + (/permission/i.test(e.message) ? "permission denied \u2014 are the new rules in Firebase?" : e.message), 6e3);
  }
  adminDoing = false;
  await adminLoad();
}
const adminPerson = (uid2) => adminPeople().find((p) => p.uid === uid2);
async function adminBandFile(id, login, role) {
  const cfg = await ghReady(), h = adminHeaders(cfg), f = await repoGetWithSha(cfg, "band_".concat(id, ".json"), h);
  if (!f.json) throw new Error("band_".concat(id, ".json not found"));
  const members = { ...f.json.members || {} };
  if ((members[login] || null) === (role || null)) return;
  if (role) members[login] = role;
  else delete members[login];
  await repoPutFile(cfg, "band_".concat(id, ".json"), JSON.stringify({ ...f.json, members }, null, 1), f.sha, h);
}
async function adminFilesExist(login) {
  const cfg = await ghReady();
  const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, "/git/ref/heads/").concat(DATA_NS ? "user-next/" : "user/").concat(login), { headers: adminHeaders(cfg), cache: "no-store" });
  if (!r.ok && r.status !== 404) throw new Error("GitHub " + r.status);
  return r.ok;
}
async function adminPersonAdd() {
  const v = (id) => document.getElementById(id).value.trim();
  const name = v("adp-name").slice(0, 60), email = v("adp-email").toLowerCase(), login = v("adp-login"), pw = document.getElementById("adp-pw").value, band = v("adp-band"), role = v("adp-role") === "lead" ? "lead" : "mate";
  if (!name || !email) {
    toast("Type the name and the email");
    return;
  }
  if (!LOGIN_RE.test(login)) {
    toast("The short name can have letters, numbers and dashes only", 4e3);
    return;
  }
  if (loginTaken(login)) {
    toast("Someone already has this short name", 4e3);
    return;
  }
  if (pw.length < 6) {
    toast("The password is too short: at least 6 characters", 4e3);
    return;
  }
  let used;
  try {
    used = await adminFilesExist(login);
  } catch (e) {
    toast("Failed: " + e.message, 5e3);
    return;
  }
  if (used && !confirm('There are already files for "'.concat(login, '" (someone from before). ').concat(name, " would get their capo, settings and My songs. Go on only if it's the same person."))) return;
  await adminDo("".concat(name, " added: send them the email and the password ").concat(pw), async () => {
    const uid2 = (await saCall("", { email, password: pw, displayName: name })).localId;
    if (!uid2) throw new Error("Firebase gave no account");
    await fbRoot("PATCH", "", { ["users/".concat(uid2)]: { login, name }, ["members/".concat(adminGig(band), "/").concat(uid2)]: role });
    await adminBandFile(band, login, role);
  });
}
async function adminPersonSetup(uid2) {
  const p = adminPerson(uid2);
  if (!p) return;
  const name = (prompt(tr("Their name, as shown in the history:"), p.email.split("@")[0]) || "").trim().slice(0, 60);
  if (!name) return;
  const login = (prompt(tr("Short name, which names their files. Someone who used the app before keeps their GitHub login, or they lose sight of their settings and My songs:"), p.oldLogin || loginSlug(name)) || "").trim();
  if (!login) return;
  if (!LOGIN_RE.test(login)) {
    toast("The short name can have letters, numbers and dashes only", 4e3);
    return;
  }
  if (loginTaken(login, uid2)) {
    toast("Someone already has this short name", 4e3);
    return;
  }
  if (p.oldLogin && p.oldLogin !== login && !confirm("".concat(name, " used the app as ").concat(p.oldLogin, '. With "').concat(login, '" they start with empty settings and My songs. Go on?'))) return;
  if (!adminData.gh && !confirm("The shared GitHub token isn't set yet: ".concat(name, " can't sync without it, unless their own token is still on the device. Go on?"))) return;
  await adminDo("".concat(name, " is switched to the single sign-in"), async () => {
    const upd = { ["users/".concat(uid2)]: { login, name } };
    Object.entries(adminData.bands).forEach(([id, b]) => {
      var _a2, _b2, _c2, _d;
      const r = (_b2 = (_a2 = b.json) == null ? void 0 : _a2.members) == null ? void 0 : _b2[login];
      if (r && !((_d = (_c2 = adminData.fbMembers) == null ? void 0 : _c2[adminGig(id)]) == null ? void 0 : _d[uid2])) upd["members/".concat(adminGig(id), "/").concat(uid2)] = r === "lead" ? "lead" : "mate";
    });
    await fbRoot("PATCH", "", upd);
    if (uid2 === fbMyUid()) await ssLoad(true);
  });
}
async function adminPersonName(uid2) {
  const p = adminPerson(uid2);
  if (!p) return;
  const name = (prompt(tr("Their name, as shown in the history:"), p.name) || "").trim().slice(0, 60);
  if (!name || name === p.name) return;
  await adminDo("Name changed", async () => {
    await fbRoot("PUT", "users/".concat(uid2, "/name"), name);
    if (uid2 === fbMyUid()) await ssLoad(true);
  });
}
async function adminPersonPassword(uid2) {
  const p = adminPerson(uid2);
  if (!p) return;
  if (uid2 === fbMyUid()) {
    openAccountModal();
    pwChangeOpen();
    return;
  }
  const pw = prompt(tr("New password (at least 6 characters). Their devices will ask for it:"), pwSuggest());
  if (!pw) return;
  if (pw.length < 6) {
    toast("The password is too short: at least 6 characters", 4e3);
    return;
  }
  await adminDo("New password for ".concat(p.name || p.email, ": ").concat(pw), () => saCall(":update", { localId: uid2, password: pw }));
}
async function adminPersonEmail(uid2) {
  const p = adminPerson(uid2);
  if (!p) return;
  const email = (prompt(tr("New email to sign in with:"), p.email) || "").trim().toLowerCase();
  if (!email || email === p.email) return;
  if (!confirm("".concat(p.name || p.email, " will sign in as ").concat(email, " from now on, with the same password. Go on?"))) return;
  await adminDo("Email changed", async () => {
    await saCall(":update", { localId: uid2, email });
    if (uid2 === fbMyUid()) saveFbConfig({ ...getFbConfig(), email });
  });
}
async function adminPersonAdmin(uid2) {
  const p = adminPerson(uid2);
  if (!p || uid2 === fbMyUid()) return;
  if (!confirm(p.admin ? "".concat(p.name || p.email, " won't be an admin any more. Go on?") : "Make ".concat(p.name || p.email, " an admin? They can do everything you can: delete songs and people, change passwords, yours included."))) return;
  await adminDo(p.admin ? "Not an admin any more" : "Admin now", () => fbRoot(p.admin ? "DELETE" : "PUT", "admins/" + uid2, p.admin ? void 0 : true));
}
async function adminPersonBlock(uid2) {
  const p = adminPerson(uid2);
  if (!p || uid2 === fbMyUid()) return;
  if (!p.blocked && !confirm("Block ".concat(p.name || p.email, "? They can't sign in or sync until you unblock them. Nothing is deleted."))) return;
  await adminDo(p.blocked ? "Unblocked" : "Blocked", async () => {
    if (!p.blocked) await fbRoot("PUT", "users/".concat(uid2, "/blocked"), true);
    await saCall(":update", { localId: uid2, disableUser: !p.blocked });
    if (p.blocked) await fbRoot("DELETE", "users/".concat(uid2, "/blocked"));
  });
}
function adminOnlyLead(p) {
  return p.bands.filter((b) => {
    var _a2;
    return b.role === "lead" && Object.values(((_a2 = adminData.fbMembers) == null ? void 0 : _a2[adminGig(b.id)]) || {}).filter((r) => r === "lead").length === 1;
  }).map((b) => adminBandName(b.id));
}
async function adminPersonDelete(uid2) {
  const p = adminPerson(uid2);
  if (!p || uid2 === fbMyUid()) return;
  const only = adminOnlyLead(p), who = p.name || p.email;
  if (!confirm("Delete ".concat(who, "'s account for good? They leave every band and can't sign in any more.").concat(only.length ? "\n\n\u26A0 They're the only lead of ".concat(only.join(", "), ".") : "", "\n\nTheir settings and My songs stay in the private repo.\n\nIf they could have copied the shared GitHub token, replace it too (\u{1F510} Keys)."))) return;
  await adminDo("".concat(who, " deleted"), async () => {
    var _a2, _b2;
    const upd = { ["users/".concat(uid2)]: null, ["people/".concat(uid2)]: null, ["admins/".concat(uid2)]: null };
    Object.keys(adminData.fbMembers || {}).forEach((b) => {
      var _a3;
      if ((_a3 = adminData.fbMembers[b]) == null ? void 0 : _a3[uid2]) upd["members/".concat(b, "/").concat(uid2)] = null;
    });
    await fbRoot("PATCH", "", upd);
    if (!p.gone) await saCall(":delete", { localId: uid2 });
    const login = p.login || p.oldLogin;
    if (login && !adminPeople().some((x) => x.uid !== uid2 && (x.login || x.oldLogin) === login)) {
      for (const [id, b] of Object.entries(adminData.bands)) if ((_b2 = (_a2 = b.json) == null ? void 0 : _a2.members) == null ? void 0 : _b2[login]) await adminBandFile(id, login, null);
    }
  });
}
async function adminKeyToken() {
  const token = document.getElementById("adk-token").value.trim(), expires = document.getElementById("adk-exp").value.trim();
  if (!token) {
    toast("Paste the token");
    return;
  }
  if (expires && (!/^\d{4}-\d{2}-\d{2}$/.test(expires) || ssDaysLeft(expires) <= 0)) {
    toast("The expiry date should be a day to come (YYYY-MM-DD)", 4500);
    return;
  }
  if (!expires && !confirm("No expiry date? Only if the token never expires: the app can't remind you otherwise.")) return;
  await adminDo("Shared token saved", async () => {
    const h = { "Authorization": "token ".concat(token), "Accept": "application/vnd.github+json", "Content-Type": "application/json" };
    for (const repo of [DATA_REPO, PERSONAL_REPO]) {
      const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(repo), { headers: h, cache: "no-store" });
      if (!r.ok) throw new Error(r.status === 401 ? "GitHub refused the token" : "the token can't see ".concat(DATA_OWNER, "/").concat(repo));
      const w = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(repo, "/git/blobs"), { method: "POST", headers: h, body: JSON.stringify({ content: "", encoding: "utf-8" }) });
      if (!w.ok) throw new Error("the token can't write to ".concat(repo, " (Contents: Read and write)"));
    }
    await fbRoot("PUT", "secrets/github", { token, ...expires ? { expires } : {}, at: { ".sv": "timestamp" } });
    await ssLoad(true);
  });
}
function adminKeyFile(inp) {
  var _a2;
  const f = new FileReader();
  f.onload = () => {
    const x = document.getElementById("adk-sa");
    if (x) x.value = String(f.result).replace(/\r?\n/g, " ");
  };
  if ((_a2 = inp.files) == null ? void 0 : _a2[0]) f.readAsText(inp.files[0]);
}
async function adminKeyAccounts() {
  const text = document.getElementById("adk-sa").value.trim();
  let j = null;
  try {
    j = JSON.parse(text);
  } catch {
  }
  if (!(j == null ? void 0 : j.private_key) || !j.client_email || !j.project_id) {
    toast("That isn't a service account key (a JSON file from Google Cloud)", 5e3);
    return;
  }
  if (!getFbConfig().dbUrl.includes("//" + j.project_id + "-")) {
    toast("This key is for another project (".concat(j.project_id, ")"), 5e3);
    return;
  }
  await adminDo("Account key saved", async () => {
    const k = { email: j.client_email, key: j.private_key, project: j.project_id };
    await saCall(":batchGet?maxResults=1", null, k);
    await fbRoot("PUT", "secrets/accounts", { ...k, at: { ".sv": "timestamp" } });
  });
}
function adminAddMember(id) {
  var _a2, _b2, _c2, _d;
  const role = ((_a2 = document.getElementById("adm-role-" + id)) == null ? void 0 : _a2.value) === "lead" ? "lead" : "mate";
  const uid2 = ((_b2 = document.getElementById("adm-person-" + id)) == null ? void 0 : _b2.value) || "";
  const typed = (((_c2 = document.getElementById("adm-add-" + id)) == null ? void 0 : _c2.value) || "").trim().replace(/^@/, "");
  const rows = adminMemberRows(id);
  if (uid2) {
    const p = adminPeopleById()[uid2] || {};
    if (rows.some((r) => r.uid === uid2 || p.login && r.login === p.login)) {
      toast("Already in this band");
      return;
    }
    return adminWriteMember(id, { uid: uid2, login: p.login || "" }, role, "".concat(p.email || p.login || "Person", " added as ").concat(role));
  }
  if (!/^[A-Za-z0-9-]{1,39}$/.test(typed)) {
    toast("Pick a person or type a short name");
    return;
  }
  if (rows.some((r) => r.login === typed)) {
    toast("".concat(typed, " is already in this band"));
    return;
  }
  const puid = ((_d = Object.entries(adminPeopleById()).find(([, p]) => p.login === typed)) == null ? void 0 : _d[0]) || "";
  return adminWriteMember(id, { uid: puid, login: typed }, role, "".concat(typed, " added as ").concat(role));
}
function adminFindRow(id, key) {
  return adminMemberRows(id).find((r) => r.key === key);
}
function adminSetRole(id, key, role) {
  const m = adminFindRow(id, key);
  if (!m) return;
  role = role === "lead" ? "lead" : "mate";
  if (m.role === "lead" && role !== "lead" && adminMemberRows(id).filter((r) => r.role === "lead").length === 1) {
    toast("A band needs at least one lead");
    renderAdminTab();
    return;
  }
  return adminWriteMember(id, m, role, "".concat(m.email || m.login, " is now ").concat(role));
}
function adminRemoveMember(id, key) {
  const m = adminFindRow(id, key);
  if (!m) return;
  if (m.role === "lead" && adminMemberRows(id).filter((r) => r.role === "lead").length === 1) {
    toast("A band needs at least one lead");
    return;
  }
  if (!confirm("Remove ".concat(m.email || m.login, " from ").concat(adminBandName(id), "? Their own file in the repo stays (their capo and settings)."))) return;
  return adminWriteMember(id, m, null, "".concat(m.email || m.login, " removed"));
}
async function adminDeleteSong(id) {
  var _a2, _b2, _c2, _d, _e;
  const c = (_b2 = (_a2 = adminData.cat.json) == null ? void 0 : _a2.songs) == null ? void 0 : _b2[id];
  if (!c) return;
  const bands = Object.entries(adminData.bands).filter(([, b]) => {
    var _a3, _b3, _c3;
    return ((_b3 = (_a3 = b.json) == null ? void 0 : _a3.songs) == null ? void 0 : _b3[id]) || (((_c3 = b.json) == null ? void 0 : _c3.setlists) || []).some((sl) => (sl.items || []).some((it) => it.songId === id || it.altSongId === id));
  });
  const detail = bands.map(([bid, b]) => {
    var _a3, _b3;
    const sets = (b.json.setlists || []).filter((sl) => (sl.items || []).some((it) => it.songId === id || it.altSongId === id)).map((sl) => sl.name);
    return "\u2022 ".concat(adminBandName(bid)).concat(((_b3 = (_a3 = b.json.songs) == null ? void 0 : _a3[id]) == null ? void 0 : _b3.hidden) ? " " + tr("(hidden there)") : "").concat(sets.length ? " \u2014 " + tr("setlists:") + " " + sets.join(", ") : "");
  }).join("\n");
  if (!confirm('Delete "'.concat(c.title, "\" for good? It goes from the catalogue, every band and every setlist, and can't be brought back from the app.").concat(detail ? "\n\nStill used by:\n" + detail : "\n\nNo band uses it."))) return;
  const cfg = await ghReady(), h = adminHeaders(cfg);
  for (const [bid, b] of bands) {
    const j = JSON.parse(JSON.stringify(b.json));
    (_c2 = j.songs) == null ? true : delete _c2[id];
    (j.setlists || []).forEach((sl) => {
      sl.items = (sl.items || []).filter((it) => it.type !== "song" || it.songId !== id);
      sl.items.forEach((it) => {
        if (it.altSongId === id) {
          delete it.altSongId;
          delete it.useAlt;
        }
      });
    });
    if (!await adminPut("band_".concat(bid, ".json"), j, b.sha, "Delete")) return;
  }
  for (const name of adminData.users) {
    let u;
    try {
      u = await repoGetWithSha(cfg, name, h);
    } catch {
      continue;
    }
    if (!((_e = (_d = u.json) == null ? void 0 : _d.songs) == null ? void 0 : _e[id])) continue;
    const j = JSON.parse(JSON.stringify(u.json));
    delete j.songs[id];
    if (!await adminPut(name, j, u.sha, "Delete")) return;
  }
  const cat = JSON.parse(JSON.stringify(adminData.cat.json));
  delete cat.songs[id];
  cat.rev = (cat.rev || 0) + 1;
  if (!await adminPut(SONGS_FILE, cat, adminData.cat.sha, "Delete")) return;
  if (db.songs.some((s) => s.id === id)) {
    db.songs = db.songs.filter((s) => s.id !== id);
    db.setlists.forEach((sl) => {
      sl.items = (sl.items || []).filter((it) => it.type !== "song" || it.songId !== id);
      sl.items.forEach((it) => {
        if (it.altSongId === id) {
          delete it.altSongId;
          delete it.useAlt;
        }
      });
    });
    save();
    renderAll();
    liveSongDeleted(id);
    syncReceive();
  }
  toast('"'.concat(c.title, '" deleted for good'));
  await adminLoad();
}
const NOTE_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTE_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const NOTE_CANON = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
const CHORD_MOD_ALTS = "sus[24]?|add(?:2|4|9|11|13)|[#b+\\-](?:5|9|11|13)|no3|alt";
const CHORD_MOD = "(?:" + CHORD_MOD_ALTS + ")";
const CHORD_PAREN_ATOM = "(?:" + CHORD_MOD_ALTS + "|maj7|M7|[#b+\\-]?(?:2|4|5|6|7|9|11|13))";
const CHORD_BODY = "(?:mmaj|mMaj|mM|maj|Maj|min|m|M|dim|\xB0|\xF8|aug|\\+)?(?:(?:6\\/9|69|13|11|9|7|6|5|4|2)M?)?(?:" + CHORD_MOD + "|\\+|\\(" + CHORD_PAREN_ATOM + "(?:[,\\s]?" + CHORD_PAREN_ATOM + ")*\\))*";
const CHORD_RE = new RegExp("^[A-G][#b]?" + CHORD_BODY + "(?:\\/[A-G][#b]?)?$");
const CHORD_DECOR_RE = /^(\|+:?|:?\|+|%{1,2}|N\.?C\.?|\/+|[x×]\d+|\d+[x×])$/i;
const SECTION_RE = /^(chorus|verse|pre-chorus|prechorus|bridge|intro|outro|hook|solo|interlude|tag|refrain|coda|instrumental|break|finale|ending|fade[\s-]?(?:in|out))\s*\d*\.?$/i;
function normalizeChordSpacing(text) {
  return text.replace(/([A-G][#b]?[A-Za-z0-9+]*)[^\S\n]*\/[^\S\n]*([A-G][#b]?)(?=[\s)\]|,.;:]|$)/g, "$1/$2");
}
function tokenParts(tok) {
  const m = tok.match(/^([(\[]*)(.*?)([)\],.;:]*)$/);
  let core = m[2] || "", post = m[3] || "";
  if (post[0] === ")" && core.includes("(") && !core.includes(")")) {
    core += ")";
    post = post.slice(1);
  }
  return { pre: m[1] || "", core, post };
}
const NOTE_ENHARM = { "Cb": 11, "Fb": 4, "E#": 5, "B#": 0 };
function noteIndex(note) {
  let i = NOTE_SHARP.indexOf(note);
  if (i !== -1) return i;
  i = NOTE_FLAT.indexOf(note);
  return i !== -1 ? i : note in NOTE_ENHARM ? NOTE_ENHARM[note] : -1;
}
let spellKey = null;
function spelledNote(ni, key) {
  const k = parseKeyName(key);
  if (!k) return NOTE_CANON[ni];
  const maj = k.qual ? (k.idx + 3) % 12 : k.idx;
  if ([5, 10, 3, 8, 1].includes(maj)) return NOTE_FLAT[ni];
  const many = [4, 11, 6].includes(maj);
  if (ni === 10) return many ? "A#" : "Bb";
  if (ni === 3) return many || maj === 9 ? "D#" : "Eb";
  if ([7, 2, 9, 4, 11, 6].includes(maj)) return NOTE_SHARP[ni];
  return NOTE_CANON[ni];
}
function withSpelling(key, fn) {
  const prev = spellKey;
  spellKey = key || null;
  try {
    return fn();
  } finally {
    spellKey = prev;
  }
}
function transposeNote(note, semis) {
  const i = noteIndex(note);
  if (i === -1) return note;
  if (!semis) return note;
  const ni = ((i + semis) % 12 + 12) % 12;
  return spellKey ? spelledNote(ni, spellKey) : NOTE_CANON[ni];
}
function transposeToken(tok, semis) {
  if (!semis) return tok;
  const m = tok.match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/);
  if (!m) return tok;
  const [, root, rest, bass] = m;
  return transposeNote(root, semis) + rest + (bass ? "/" + transposeNote(bass, semis) : "");
}
const CHORD_PRAGMA_RE = /^(\s*)!/;
const CRD_LINK_RE = /^\s*https?:\/\/\S+\s*$/i;
const crdIsLink = (line) => CRD_LINK_RE.test(line);
function isForcedChordLine(line) {
  return CHORD_PRAGMA_RE.test(line);
}
function isChordLine(line) {
  if (isForcedChordLine(line)) return true;
  const trimmed = line.trim();
  if (!trimmed) return false;
  const tokens = trimmed.split(/\s+/);
  let hasChord = false;
  const ok = tokens.every((t) => {
    const { core } = tokenParts(t);
    if (!core) return true;
    if (CHORD_RE.test(core)) {
      hasChord = true;
      return true;
    }
    return CHORD_DECOR_RE.test(core);
  });
  return ok && hasChord;
}
function renderChordLineHTML(line, semis) {
  let out = "";
  const forced = line.match(CHORD_PRAGMA_RE);
  if (forced) {
    out = esc(forced[1]) + " ";
    line = line.slice(forced[0].length);
  }
  const parts = line.split(/(\s+)/);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p === "") continue;
    if (/^\s+$/.test(p)) {
      out += esc(p);
      continue;
    }
    const { pre, core, post } = tokenParts(p);
    if (!CHORD_RE.test(core)) {
      out += forced ? '<span class="crd-chordtext">'.concat(esc(p), "</span>") : esc(p);
      continue;
    }
    const t = transposeToken(core, semis);
    const newTok = pre + t + post;
    const delta = p.length - newTok.length;
    if (delta !== 0 && i + 1 < parts.length && /^\s+$/.test(parts[i + 1])) {
      parts[i + 1] = " ".repeat(Math.max(1, parts[i + 1].length + delta));
    }
    out += esc(pre) + '<span class="crd-chord">'.concat(esc(t), "</span>") + esc(post);
  }
  return out;
}
function renderInlineLineHTML(line, semis) {
  let out = "", last = 0, m;
  const re = /\[([^\]]*)\]/g;
  while (m = re.exec(line)) {
    out += esc(line.slice(last, m.index));
    const raw = m[1].trim();
    if (SECTION_RE.test(raw) || !CHORD_RE.test(raw) && line.trim() === m[0]) {
      out += '<span class="crd-section">'.concat(esc(raw), "</span>");
    } else if (CHORD_RE.test(raw)) {
      const t = transposeToken(raw, semis);
      out += '<span class="crd-chord">'.concat(esc(t), "</span>");
    } else {
      out += esc(m[0]);
    }
    last = re.lastIndex;
  }
  out += esc(line.slice(last));
  return out;
}
function lyricsOnlyText(text) {
  const out = [];
  for (const line of normalizeChordSpacing(text).split("\n")) {
    if (isChordLine(line)) continue;
    if (crdIsLink(line)) {
      out.push(line);
      continue;
    }
    let had = false;
    const stripped = line.replace(/\[([^\]]*)\]/g, (whole, raw) => {
      const t = raw.trim();
      if (!SECTION_RE.test(t) && CHORD_RE.test(t)) {
        had = true;
        return "";
      }
      return whole;
    });
    if (had && !stripped.trim()) continue;
    out.push(had ? stripped.replace(/ {2,}/g, " ") : line);
  }
  return out.join("\n");
}
const CRD_WIDE = 48;
const CRD_ENHARM_FIX = { "E#": "F", "B#": "C", "Fb": "E", "Cb": "B" };
const CRD_JUNK_RES = [
  /^capo\b.{0,40}$/i,
  /^no capo$/i,
  /^standard tuning$/i,
  /^(?:tuning|key|difficulty|author|tabbed by|tab by|transcribed by|submitted by|strumming|tempo|bpm|rating|level|last update[ds]?|chords used)\s*:.{0,80}$/i,
  /^page\s*\d+\s*\/\s*\d+$/i,
  /^x$/i
];
const CRD_TAB_RE = /^\s*(?:[A-Ga-g][#b]?\s*)?\|.*-.*-.*-.*-/;
const crdIsChord = (line) => isChordLine(normalizeChordSpacing(line));
const crdLead = (s) => (s.match(/^ */) || [""])[0].length;
function crdLabelLine(line) {
  const t = line.trim();
  let m = t.match(/^\[([^\]]+)\]$/);
  if (m) return !CHORD_RE.test(m[1].trim());
  m = t.match(/^\(([^)]+)\)$/) || t.match(/^([^:]+):$/) || [t, t];
  return SECTION_RE.test(m[1].trim());
}
function crdLabelPrefix(line) {
  const m = line.match(/^(\s*\[([^\]]+)\]\s*)(\S.*)$/) || line.match(/^(\s*([A-Za-z][A-Za-z -]*?\d*)\s*:\s*)(\S.*)$/);
  if (!m || !crdIsChord(m[3]) || isForcedChordLine(m[3])) return null;
  const lbl = m[2].trim();
  if (m[1].trim().startsWith("[") ? CHORD_RE.test(lbl) : !SECTION_RE.test(lbl)) return null;
  return m[1].length;
}
function crdRespell(core) {
  return core.replace(/^(E#|B#|Fb|Cb)/, (x) => CRD_ENHARM_FIX[x]).replace(/\/(E#|B#|Fb|Cb)$/, (x, n) => "/" + CRD_ENHARM_FIX[n]);
}
function crdRespellLine(line) {
  if (crdIsLink(line)) return [line, 0];
  let n = 0;
  if (crdIsChord(line)) {
    line = line.replace(/\S+/g, (tok) => {
      const { pre, core, post } = tokenParts(tok);
      if (!CHORD_RE.test(core)) return tok;
      const c = crdRespell(core);
      if (c === core) return tok;
      n++;
      return pre + c + post + " ".repeat(core.length - c.length);
    });
  } else {
    line = line.replace(/\[([^\]]+)\]/g, (w, raw) => {
      const t = raw.trim();
      if (!CHORD_RE.test(t)) return w;
      const c = crdRespell(t);
      if (c === t) return w;
      n++;
      return "[" + c + "]";
    });
  }
  return [line, n];
}
function crdExpandTabs(line) {
  let out = "";
  for (const ch of line) out += ch === "	" ? " ".repeat(8 - out.length % 8) : ch;
  return out;
}
function crdPairs(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!crdIsChord(lines[i])) continue;
    const n = lines[i + 1];
    const lyr = n !== void 0 && n.trim() && !crdIsChord(n) && !crdIsLink(n) && !/^\s*\[[^\]]*\]\s*$/.test(n);
    out.push([i, lyr ? i + 1 : -1]);
    if (lyr) i++;
  }
  return out;
}
function crdSqueeze(a, b) {
  const W = Math.max(a.length, b == null ? 0 : b.length);
  const blank = (c) => (a[c] === void 0 || a[c] === " ") && (b == null || b[c] === void 0 || b[c] === " ");
  let first = 0, last = W - 1;
  while (first < W && blank(first)) first++;
  while (last > first && blank(last)) last--;
  const drop = /* @__PURE__ */ new Set();
  for (let c = first; c <= last; c++) {
    if (!blank(c)) continue;
    let e = c;
    while (e + 1 <= last && blank(e + 1)) e++;
    for (let k = c + 2; k <= e; k++) drop.add(k);
    c = e;
  }
  if (!drop.size) return null;
  const cut = (s) => [...s].filter((ch, i) => !drop.has(i)).join("").replace(/\s+$/, "");
  return [cut(a), b == null ? null : cut(b)];
}
function crdAutoFix(text) {
  const notes = { labels: 0, junk: 0, spell: 0, spacing: false };
  let capo = "";
  const src = String(text || "").replace(/\r\n?/g, "\n").replace(/\[\/?(ch|tab)\]/g, "").replace(/ /g, " ");
  let lines = src.split("\n").map((l) => crdExpandTabs(l).replace(/\s+$/, ""));
  if (lines.join("\n") !== src) notes.spacing = true;
  lines = lines.map((l) => {
    const t = l.trim();
    if (!t || !CRD_JUNK_RES.some((re) => re.test(t))) return l;
    const c = /^capo\D*(\d{1,2})/i.exec(t);
    if (c && !capo) capo = String(+c[1]);
    notes.junk++;
    return null;
  }).filter((l) => l !== null);
  lines = lines.map((l, i) => {
    if (crdLabelLine(l) && !isForcedChordLine(l)) {
      notes.labels++;
      return "";
    }
    const p = crdLabelPrefix(l);
    if (p == null) return l;
    notes.labels++;
    const n = lines[i + 1], lyric = n !== void 0 && n.trim() && !crdIsChord(n) && !crdIsLink(n);
    return lyric ? " ".repeat(p) + l.slice(p) : l.slice(p);
  });
  const nb = lines.map((l, i) => i).filter((i) => lines[i].trim() && i < lines.length - 1);
  if (nb.length >= 4 && nb.filter((i) => !lines[i + 1].trim()).length / nb.length >= 0.75) {
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim()) {
        out.push(lines[i]);
        continue;
      }
      let e = i;
      while (e + 1 < lines.length && !lines[e + 1].trim()) e++;
      if (e > i) out.push("");
      i = e;
    }
    lines = out;
    notes.spacing = true;
  }
  lines = lines.filter((l, i) => l.trim() || i > 0 && lines[i - 1].trim());
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const nB = lines.length;
  lines = lines.filter((l, i) => !(!l.trim() && i > 0 && crdIsChord(lines[i - 1]) && lines[i + 1] !== void 0 && lines[i + 1].trim() && !crdIsChord(lines[i + 1]) && !crdIsLink(lines[i + 1]) && !crdLabelLine(lines[i + 1])));
  if (lines.length !== nB) notes.spacing = true;
  const ind = Math.min(...lines.filter((l) => l.trim()).map(crdLead));
  if (ind > 0 && ind !== Infinity) {
    lines = lines.map((l) => l.slice(ind));
    notes.spacing = true;
  }
  lines = lines.map((l) => {
    const [x, n] = crdRespellLine(l);
    notes.spell += n;
    return n ? x.replace(/\s+$/, "") : x;
  });
  for (const [i, j] of crdPairs(lines)) {
    const r = crdSqueeze(lines[i], j < 0 ? null : lines[j]);
    if (r) {
      lines[i] = r[0];
      if (j >= 0) lines[j] = r[1];
      notes.spacing = true;
    }
  }
  return { text: lines.join("\n"), notes, capo };
}
function crdFixSummary(notes) {
  const p = (n, w) => "".concat(n, " ").concat(w).concat(n === 1 ? "" : "s");
  return [
    notes.labels ? "removed " + p(notes.labels, "label") : "",
    notes.junk ? "removed " + p(notes.junk, "header line") : "",
    notes.spell ? "respelled " + p(notes.spell, "chord") : "",
    notes.spacing ? "tidied spacing" : ""
  ].filter(Boolean).join(", ");
}
function crdChordNames(text) {
  const out = [];
  for (const l of normalizeChordSpacing(text).split("\n")) {
    if (crdIsLink(l)) continue;
    if (isChordLine(l)) {
      l.replace(CHORD_PRAGMA_RE, " ").split(/\s+/).forEach((t) => {
        const { core } = tokenParts(t);
        if (CHORD_RE.test(core)) out.push(core);
      });
    } else l.replace(/\[([^\]]+)\]/g, (w, raw) => {
      const t = raw.trim();
      if (CHORD_RE.test(t) && !SECTION_RE.test(t)) out.push(t);
      return w;
    });
  }
  return out;
}
function crdChordRoots(text) {
  return crdChordNames(text).map((c) => noteIndex(c.match(/^[A-G][#b]?/)[0]));
}
function crdBrokenRows(lines) {
  const out = [], lone = {};
  for (const [i, j] of crdPairs(lines)) {
    const t = lines[i].trim().split(/\s+/);
    if (j < 0 && !isForcedChordLine(lines[i]) && t.every((x) => CHORD_RE.test(x))) lone[i] = t;
  }
  for (let i = 0; i < lines.length; i++) {
    if (!lone[i]) continue;
    let e = i;
    while (lone[e + 1]) e++;
    const rows = [];
    for (let k = i; k <= e; k++) rows.push(lone[k]);
    const seq = [].concat(...rows), start = i;
    i = e;
    if (rows.length < 2) continue;
    let p = 2;
    while (p * 2 <= seq.length && !seq.every((c, k) => c === seq[k % p])) p++;
    if (p * 2 > seq.length || seq.every((c) => c === seq[0])) continue;
    let at = 0;
    const starts = rows.map((r) => {
      const a = at;
      at += r.length;
      return a;
    });
    const split = (t) => starts.filter((a) => a >= t * p && a < (t + 1) * p).map((a) => a % p).join();
    const turns = Math.floor(seq.length / p), multi = starts.every((a) => a % p === 0);
    let cut = false;
    if (!multi) {
      for (let t = 1; t < turns; t++) if (split(t) !== split(0)) cut = true;
    }
    if (!cut || seq.length % p && crdIsChord(lines[e + 1] || "")) continue;
    const n = p * Math.max(1, Math.floor(Math.max(...rows.map((r) => r.length)) / p)), fixed = [];
    for (let k = 0; k < seq.length; k += n) fixed.push(seq.slice(k, k + n).join("  "));
    out.push({ line: start, end: e, rows: fixed, pat: seq.slice(0, p).join(" ") });
  }
  return out;
}
function crdAiPrompt(text, title, artist) {
  const name = [title, artist].map((x) => String(x || "").trim()).filter(Boolean).join(" \u2013 ");
  return "Clean up the layout of a song's chord sheet. It is plain text in a fixed-width font: chord lines sit above the lyric lines, and blank lines separate the parts of the song (intro, verse, chorus, solo, ending). Copying broke the layout. Fix only the layout.\n\nWhat to fix\n1. Gaps between parts. Put one blank line between two parts and none inside a part. Common faults: the blank line comes one line too late, so the first line of a verse or chorus is stuck to the part before it; the blank line before a chorus is missing; a part is cut in two. Use the meaning, the rhymes and the lines that come back to decide where each part starts. You may look up the song's structure, but never copy words or chords from elsewhere.\n2. Chord-only rows (intro, breaks, solo, ending). Each row should hold a whole phrase, usually 4 or 8 bars, or whole turns of the pattern that repeats. Join or split rows that break in the middle of a phrase, and keep every chord in the same order.\n3. Chords on the wrong side of a gap. Sometimes the last chords of a chord-only part sit at the start of the chord line over the next sung line. Move them back to the end of the chord-only part and put spaces in their place, so that the other chords stay over the same words.\n\nWhat to leave alone\n- Do not add, remove, rename or transpose any chord. Do not add, remove, correct or translate any word.\n- Every chord stays over the same syllable: keep the spaces in the chord lines and never use tabs.\n- A chord line stays directly above its lyric line, with no blank line between them.\n- Keep bar lines (|), repeats (x2), notes in brackets and lines starting with ! as they are.\n- Some sheets write the chords once at the top of a part. That is on purpose, so do not fill them in.\n- Do not add section labels such as Verse or Chorus.\n- If you are not sure about a change, do not make it: list it as a doubt.\n\nHow to answer\nFirst the whole sheet in one code block. Then a short list of what you changed, your doubts, and any chord-only part that looks like a wrong copy of another one, for example a semitone higher. Do not correct that one yourself.\n".concat(name ? "\nSong: " + name + "\n" : "").concat(String(text || "").trim() ? "\nSheet:\n```\n" + String(text).replace(/\s+$/, "") + "\n```\n" : "");
}
function crdWordsLine(line) {
  if (!line.trim() || crdIsChord(line) || /\[/.test(line)) return false;
  const toks = line.trim().split(/\s+/);
  const n = toks.filter((t) => CHORD_RE.test(tokenParts(t).core)).length;
  return toks.length >= 2 && n >= 2 && n / toks.length >= 0.5;
}
function crdReviewFlags(text, key) {
  const t = String(text || "");
  if (!t.trim()) return [{ type: "empty", line: 0, msg: "Empty sheet", fix: false }];
  const lines = t.split("\n"), flags = [];
  const roots = crdChordRoots(t);
  if (!roots.length && !lines.some(crdIsLink)) flags.push({ type: "nochords", line: 0, msg: "No chords found", fix: false });
  for (let i = 0; i < lines.length; i++) {
    if (!CRD_TAB_RE.test(lines[i])) continue;
    let e = i;
    while (e + 1 < lines.length && CRD_TAB_RE.test(lines[e + 1])) e++;
    flags.push({ type: "tab", line: i, end: e, msg: "Tab block (".concat(e - i + 1, " line").concat(e > i ? "s" : "", ")"), fix: true });
    i = e;
  }
  lines.forEach((l, i) => {
    if (crdWordsLine(l) && !CRD_TAB_RE.test(l)) flags.push({ type: "words", line: i, msg: "Chords with words, shown as lyrics: \u201C".concat(l.trim().slice(0, 40), "\u201D"), fix: true });
  });
  for (const b of crdBrokenRows(lines)) flags.push({ type: "rows", line: b.line, end: b.end, msg: "Chord rows cut the repeating pattern: ".concat(b.pat), fix: true });
  for (const [i, j] of crdPairs(lines)) {
    const w = Math.max(lines[i].length, j < 0 ? 0 : lines[j].length);
    if (w > CRD_WIDE) flags.push({ type: "wide", line: i, msg: "".concat(w, " characters wide, shrinks on screen: \u201C").concat((j < 0 ? lines[i] : lines[j]).trim().slice(0, 30), "\u2026\u201D"), fix: true });
  }
  const k = parseKeyName(key);
  if (k && roots.length) {
    const rel = k.qual ? (k.idx + 3) % 12 : (k.idx + 9) % 12, ok = (r) => r === k.idx || r === rel;
    const cnt = {};
    roots.forEach((r) => {
      cnt[r] = (cnt[r] || 0) + 1;
    });
    const most = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    if (!ok(roots[0]) && !ok(roots[roots.length - 1]) && !ok(most))
      flags.push({ type: "key", line: 0, msg: "May not be in ".concat(String(key).trim(), ": starts on ").concat(NOTE_CANON[roots[0]], ", ends on ").concat(NOTE_CANON[roots[roots.length - 1]], ", mostly ").concat(NOTE_CANON[most]), fix: false });
  }
  return flags.sort((a, b) => a.line - b.line);
}
function crdSplitPair(c, l) {
  const W = Math.max(c.length, l == null ? 0 : l.length), body = l == null ? c : l;
  const forced = isForcedChordLine(c);
  let best = -1;
  for (let k = 1; k < W - 1; k++) {
    if (body[k] !== " " || c[k] !== void 0 && c[k] !== " ") continue;
    if (l == null && c[k - 1] === " ") continue;
    const left = body.slice(0, k).replace(/^\s*!/, "").trim(), right = body.slice(k + 1).trim();
    if (!left || !right) continue;
    if (best < 0 || Math.abs(k - W / 2) < Math.abs(best - W / 2)) best = k;
  }
  if (best < 0) return null;
  let c1 = c.slice(0, best).replace(/\s+$/, ""), c2 = c.slice(best + 1);
  if (l == null) {
    c2 = c2.replace(/^\s+/, "");
    if (forced) c2 = "!" + c2;
    return [c1, c2];
  }
  let l1 = l.slice(0, best).replace(/\s+$/, ""), l2 = l.slice(best + 1);
  const lead = Math.min(c2.trim() ? crdLead(c2) : Infinity, crdLead(l2));
  c2 = c2.slice(lead).replace(/\s+$/, "");
  l2 = l2.slice(lead).replace(/\s+$/, "");
  if (forced && c2.trim()) {
    if (c2[0] === " ") c2 = "!" + c2.slice(1);
    else {
      c2 = "!" + c2;
      l2 = " " + l2;
    }
  }
  const out = [];
  if (c1.replace(/^\s*!/, "").trim()) out.push(c1);
  out.push(l1);
  if (c2.trim()) out.push(c2);
  out.push(l2);
  return out;
}
function crdFixFlag(text, f) {
  const lines = String(text).split("\n");
  if (f.type === "tab") {
    lines.splice(f.line, f.end - f.line + 1);
    return lines.filter((l, i) => l.trim() || i > 0 && lines[i - 1].trim()).join("\n").replace(/^\n+|\n+$/g, "");
  }
  if (f.type === "words") {
    const l = lines[f.line], n = lines[f.line + 1];
    if (l[0] === " ") lines[f.line] = "!" + l.slice(1);
    else {
      lines[f.line] = "!" + l;
      if (n !== void 0 && n.trim() && !crdIsChord(n) && !crdIsLink(n)) lines[f.line + 1] = " " + n;
    }
    return lines.join("\n");
  }
  if (f.type === "rows") {
    const b = crdBrokenRows(lines).find((x) => x.line === f.line);
    if (!b) return text;
    lines.splice(b.line, b.end - b.line + 1, ...b.rows);
    return lines.join("\n");
  }
  if (f.type === "wide") {
    const p = crdPairs(lines).find(([i]) => i === f.line);
    if (!p) return text;
    const r = crdSplitPair(lines[p[0]], p[1] < 0 ? null : lines[p[1]]);
    if (!r) return text;
    lines.splice(p[0], p[1] < 0 ? 1 : 2, ...r);
    return lines.join("\n");
  }
  return text;
}
function crdFixAllFlags(text, key) {
  for (let n = 0; n < 300; n++) {
    const next = crdReviewFlags(text, key).filter((f) => f.fix).map((f) => crdFixFlag(text, f)).find((t) => t !== text);
    if (next === void 0) break;
    text = next;
  }
  return text;
}
const CRD_REPEAT_ONLY_RE = /^[\s\[(]*(?:[x×]\s*\d+|\d+\s*[x×])[\s\]):]*$/i;
const CRD_LABELS_KEY = "rep_crd_labels";
let crdLabelsOn = false;
try {
  crdLabelsOn = localStorage.getItem(CRD_LABELS_KEY) === "1";
} catch {
}
function setCrdLabels(on) {
  crdLabelsOn = on;
  try {
    localStorage.setItem(CRD_LABELS_KEY, on ? "1" : "0");
  } catch {
  }
  if (crdSongId) renderCrdBody();
}
function openOptions() {
  document.getElementById("labels-toggle").checked = crdLabelsOn;
  document.getElementById("hdr-more").classList.remove("open");
  openModal("options-modal");
}
function crdShownLines(text) {
  const src = normalizeChordSpacing(String(text || "")).split("\n"), out = [];
  if (crdLabelsOn) return src.map((line, i) => ({ line, i, cut: false }));
  const gap = (i) => {
    const last = out[out.length - 1];
    if (last && last.line) out.push({ line: "", i, cut: false, sep: true });
    else if (last) last.sep = true;
  };
  src.forEach((line, i) => {
    let cut = false;
    if (!isForcedChordLine(line) && !crdIsLink(line)) {
      if (crdLabelLine(line)) {
        if (!CRD_REPEAT_ONLY_RE.test(line)) gap(i);
        const m = line.match(/(?:[x×]\s*\d+|\d+\s*[x×])(?![a-z\d])/i);
        line = m ? "[".concat(m[0], "]") : "";
      } else {
        const p = crdLabelPrefix(line), was = line;
        if (p) line = " ".repeat(p) + line.slice(p);
        else line = line.replace(/\[([^\]]*)\]/g, (w, l) => SECTION_RE.test(l.trim()) ? " ".repeat(w.length) : w);
        cut = line !== was && /^\s/.test(line);
        const lbl = p ? was.slice(0, p) : (was.match(/^\s*\[([^\]]*)\]/) || ["", ""])[1];
        if (p ? !CRD_REPEAT_ONLY_RE.test(lbl) : SECTION_RE.test(lbl.trim())) gap(i);
      }
    }
    if (!line.trim()) {
      if (out.length && out[out.length - 1].line) out.push({ line: "", i, cut: false });
      return;
    }
    out.push({ line, i, cut });
  });
  out.forEach((o, k) => {
    const n = out[k + 1], p = out[k - 1];
    if (o.cut) o.cut = isChordLine(o.line) ? !(n && n.line && !isChordLine(n.line)) : !(p && isChordLine(p.line));
  });
  return out;
}
function crdGapLines(show) {
  const full = show.filter((o) => o.line.trim()).length;
  const gaps = show.filter((o, k) => k && !o.line.trim() && show[k - 1].line.trim()).length;
  const all = full >= 3 * gaps;
  return show.map((o) => ({ ...o, sep: !o.line.trim() && (all || !!o.sep) }));
}
function crdPlayRows(text, lyricsOnly) {
  const lines = crdShownLines(text).map((o) => o.line), rows = [];
  const rep = (l) => {
    const m = l.match(/(?:^|[\s(])(?:[x×](\d)|(\d)[x×])(?=$|[\s)])/i);
    return m ? +(m[1] || m[2]) || 1 : 1;
  };
  const shown = (l) => !lyricsOnly || !l.trim() || !!lyricsOnlyText(l) ? 1 : 0;
  let at = 0;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], n0 = shown(l);
    if (!l.trim() || crdIsLink(l) || crdLabelLine(l) || CRD_TAB_RE.test(l)) {
      at += n0;
      continue;
    }
    if (crdIsChord(l)) {
      const n = lines[i + 1];
      if (n !== void 0 && n.trim() && !crdIsChord(n) && !crdIsLink(n) && !crdLabelLine(n)) {
        const k = n0 + shown(n);
        rows.push({ i: at, n: k, u: Math.max(rep(l), rep(n)) });
        at += k;
        i++;
        continue;
      }
      const chords = l.replace(CHORD_PRAGMA_RE, " ").trim().split(/\s+/).filter((t) => CHORD_RE.test(tokenParts(t).core)).length;
      rows.push({ i: at, n: n0, u: Math.max(0.5, chords / 2) * rep(l) });
    } else rows.push({ i: at, n: n0, u: rep(l) });
    at += n0;
  }
  return rows;
}
const CRD_AUTO_SMOOTH = 8;
function crdTimetable(rows, secs, limit) {
  const N = Math.max(2, Math.round(secs * 2)), U = rows.reduce((a, r) => a + r.u, 0);
  const y = [], cur = [], sum = [0], out = [];
  for (let i = 0, k = 0, before = 0; i <= N; i++) {
    const u = U * i / N;
    while (k < rows.length - 1 && u >= before + rows[k].u) before += rows[k++].u;
    const r = rows[k], next = rows[k + 1] ? Math.max(r.top, rows[k + 1].top) : r.bottom;
    y.push(r.top + (next - r.top) * Math.max(0, Math.min(1, (u - before) / r.u)));
    cur.push(r);
    sum.push(sum[i] + y[i]);
  }
  for (let i = 0; i <= N; i++) {
    const w = Math.min(CRD_AUTO_SMOOTH * 2, i, N - i);
    const avg = (sum[i + w + 1] - sum[i - w]) / (2 * w + 1), r = cur[i];
    const s = Math.min(r.top, Math.max(r.bottom - limit, avg - limit * 0.6));
    out.push(Math.max(0, s, i ? out[i - 1] : 0));
  }
  return out;
}
function renderCrdHTML(text, semis, lyricsOnly, hl) {
  let show = crdLabelsOn ? crdShownLines(text) : crdGapLines(crdShownLines(text)), src = normalizeChordSpacing(String(text || "")).split("\n");
  if (lyricsOnly) {
    show = show.map((o) => ({ ...o, line: o.line.trim() ? lyricsOnlyText(o.line) : "", blank: !o.line.trim() })).filter((o) => o.line || o.blank).map((o, i) => ({ line: o.line, i, cut: !crdLabelsOn, sep: o.sep }));
    src = show.map((o) => o.line);
  }
  const lines = show.map((o) => o.line), out = [];
  const marks = hl && hl.length ? hlLineMarks(src, hl) : null;
  const plainHTML = (line) => /\[[^\]]*\]/.test(line) ? renderInlineLineHTML(line, semis) : esc(line);
  const lineHTML = (line, k) => {
    const h = lineIn(line, show[k].i);
    return show[k].cut ? h.replace(/^ +/, "") : h;
  };
  const lineIn = (line, i) => {
    if (crdIsLink(line)) return '<a class="crd-link" href="'.concat(safeHref(line), '" target="_blank" rel="noopener noreferrer">').concat(esc(line.trim()), "</a>");
    const mk = marks && marks.get(i);
    if (!mk) return plainHTML(line);
    let h = "", pos = 0;
    for (const [a, b] of mk) {
      h += plainHTML(line.slice(pos, a)) + '<mark class="crd-hl">' + plainHTML(line.slice(a, b)) + "</mark>";
      pos = b;
    }
    return h + plainHTML(line.slice(pos));
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) {
      let sep = false;
      if (out.some(Boolean) && (lines[i + 1] || "").trim()) for (let k = i; k >= 0 && !lines[k].trim(); k--) sep = sep || !!show[k].sep;
      out.push(sep ? '<span class="crd-sep"></span>' : "");
    } else if (isChordLine(line)) {
      let html = renderChordLineHTML(show[i].cut ? line.replace(/^ +/, "") : line, semis);
      const next = lines[i + 1];
      if (next !== void 0 && next.trim() && !isChordLine(next) && !crdIsLink(next) && !/^\s*\[[^\]]*\]\s*$/.test(next)) {
        html += "\n" + lineHTML(next, i + 1);
        i++;
      }
      out.push('<span class="crd-pair">'.concat(html, "</span>"));
    } else out.push(lineHTML(line, i));
  }
  return out.join("\n");
}
const HL_LABEL_RE = /^\s*\[[^\]]*\]\s*$/;
function hlLyricLine(line) {
  if (!line.trim() || isChordLine(line) || crdIsLink(line) || HL_LABEL_RE.test(line)) return null;
  let text = "", last = 0, m;
  const map = [], re = /\[([^\]]*)\]/g;
  const take = (a2, b2) => {
    for (let k = a2; k < b2; k++) {
      text += line[k];
      map.push(k);
    }
  };
  while (m = re.exec(line)) {
    const raw = m[1].trim();
    if (!SECTION_RE.test(raw) && CHORD_RE.test(raw)) {
      take(last, m.index);
      last = re.lastIndex;
    }
  }
  take(last, line.length);
  let a = 0, b = text.length;
  while (a < b && /\s/.test(text[a])) a++;
  while (b > a && /\s/.test(text[b - 1])) b--;
  return a < b ? { text: text.slice(a, b), map: map.slice(a, b) } : null;
}
function hlModel(lines) {
  const out = [];
  let off = 0;
  lines.forEach((line, i) => {
    const l = hlLyricLine(line);
    if (!l) return;
    if (out.length) off++;
    out.push({ i, off, text: l.text, map: l.map });
    off += l.text.length;
  });
  return { plain: out.map((l) => l.text).join("\n"), lines: out };
}
function hlMerge(r) {
  const s = r.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]), out = [];
  for (const [a, b] of s) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}
function hlResolve(plain, hl) {
  const r = [];
  for (const h of Array.isArray(hl) ? hl : []) {
    const t = h && typeof h.t === "string" ? h.t : "";
    if (!t) continue;
    let at = Math.max(0, +h.at || 0);
    if (plain.substr(at, t.length) !== t) {
      let best = -1;
      for (let k = plain.indexOf(t); k >= 0; k = plain.indexOf(t, k + 1)) if (best < 0 || Math.abs(k - at) < Math.abs(best - at)) best = k;
      if (best < 0) continue;
      at = best;
    }
    r.push([at, at + t.length]);
  }
  return hlMerge(r);
}
function hlTrim(plain, a, b) {
  while (a < b && /\s/.test(plain[a])) a++;
  while (b > a && /\s/.test(plain[b - 1])) b--;
  return [a, b];
}
function hlAdd(r, plain, a, b) {
  [a, b] = hlTrim(plain, a, b);
  return hlMerge([...r, [a, b]]);
}
function hlRemove(r, a, b) {
  const out = [];
  for (const [x, y] of r) {
    if (y <= a || x >= b) {
      out.push([x, y]);
      continue;
    }
    if (x < a) out.push([x, a]);
    if (y > b) out.push([b, y]);
  }
  return out;
}
function hlStore(plain, r) {
  return r.map(([a, b]) => ({ at: a, t: plain.slice(a, b) }));
}
function hlLineMarks(lines, hl) {
  const { plain, lines: ls } = hlModel(lines), r = hlResolve(plain, hl), out = /* @__PURE__ */ new Map();
  for (const l of ls) {
    const end = l.off + l.text.length;
    for (const [a, b] of r) {
      const x = Math.max(a, l.off) - l.off, y = Math.min(b, end) - l.off;
      if (x < y) {
        if (!out.has(l.i)) out.set(l.i, []);
        out.get(l.i).push([l.map[x], l.map[y - 1] + 1]);
      }
    }
  }
  return out;
}
function crdFitPairs(container) {
  if (!container || !container.offsetParent) return;
  const cs = getComputedStyle(container);
  const avail = container.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const pairs = container.querySelectorAll(".crd-pair");
  pairs.forEach((el) => {
    el.style.fontSize = "";
  });
  if (avail <= 0) return;
  const base = parseFloat(cs.fontSize);
  pairs.forEach((el) => {
    const w = el.scrollWidth;
    if (w > avail) el.style.fontSize = Math.max(6, Math.floor(base * avail / w * 10) / 10) + "px";
  });
}
const CHORD_PARSE_RE = new RegExp("^([A-G][#b]?)(mmaj|mMaj|mM|maj|Maj|min|m|M|dim|\xB0|\xF8|aug|\\+)?((?:6\\/9|69|13|11|9|7|6|5|4|2)M?)?(.*?)(?:\\/([A-G][#b]?))?$");
function chordNotes(name) {
  if (!CHORD_RE.test(name)) return null;
  const m = name.match(CHORD_PARSE_RE);
  if (!m) return null;
  const [, root, qual = "", extRaw = "", mods = "", bass] = m;
  const iv = /* @__PURE__ */ new Map([["1", 0], ["3", 4], ["5", 7]]);
  let maj7 = false, dim = false;
  if (/^(m|min)$/.test(qual)) iv.set("3", 3);
  else if (/^(mmaj|mMaj|mM)$/.test(qual)) {
    iv.set("3", 3);
    maj7 = true;
  } else if (/^(maj|Maj|M)$/.test(qual)) maj7 = true;
  else if (qual === "dim" || qual === "\xB0") {
    iv.set("3", 3);
    iv.set("5", 6);
    dim = true;
  } else if (qual === "\xF8") {
    iv.set("3", 3);
    iv.set("5", 6);
    iv.set("7", 10);
  } else if (qual === "aug" || qual === "+") iv.set("5", 8);
  const ext = extRaw.replace(/M$/, "");
  if (/M$/.test(extRaw)) maj7 = true;
  const seventh = () => dim ? 9 : maj7 ? 11 : 10;
  const addDeg = (d) => {
    if (d === 2) iv.set("2", 2);
    else if (d === 4) iv.set("4", 5);
    else if (d === 6) iv.set("6", 9);
    else if (d === 7) iv.set("7", seventh());
    else if (d === 9) iv.set("9", 14);
    else if (d === 11) iv.set("11", 17);
    else if (d === 13) iv.set("13", 21);
  };
  if (ext === "5") iv.delete("3");
  else if (ext === "2") iv.set("2", 2);
  else if (ext === "4") {
    iv.delete("3");
    iv.set("4", 5);
  } else if (ext === "6") iv.set("6", 9);
  else if (ext === "6/9" || ext === "69") {
    iv.set("6", 9);
    iv.set("9", 14);
  } else if (ext) {
    const n = +ext;
    if (!iv.has("7")) iv.set("7", seventh());
    if (n >= 9) iv.set("9", 14);
    if (n >= 11 && (n === 11 || iv.get("3") === 3)) iv.set("11", 17);
    if (n >= 13) iv.set("13", 21);
  } else if (maj7 && /^(mmaj|mMaj|mM)$/.test(qual)) iv.set("7", 11);
  const toks = mods.replace(/[(),\s]/g, " ").match(/sus[24]?|add(?:2|4|9|11|13)|[#b+\-](?:5|9|11|13)|no3|alt|maj7|M7|\+|\d+/g) || [];
  for (const t of toks) {
    let a;
    if (t === "sus" || t === "sus4") {
      iv.delete("3");
      iv.set("4", 5);
    } else if (t === "sus2") {
      iv.delete("3");
      iv.set("2", 2);
    } else if (a = t.match(/^add(\d+)$/)) addDeg(+a[1]);
    else if (t === "maj7" || t === "M7") iv.set("7", 11);
    else if (t === "+") iv.set("5", 8);
    else if (t === "no3") iv.delete("3");
    else if (t === "alt") {
      iv.set("5", 8);
      iv.delete("9");
      iv.set("b9", 13);
      iv.set("#9", 15);
    } else if (a = t.match(/^([#b+\-])(\d+)$/)) {
      const d = a[2], sh = a[1] === "#" || a[1] === "+" ? 1 : -1;
      const base = { 5: 7, 9: 14, 11: 17, 13: 21 }[d];
      if (d === "5") iv.set("5", base + sh);
      else {
        iv.delete(d);
        iv.set(a[1] + d, base + sh);
      }
      if (d !== "5" && !iv.has("7")) iv.set("7", seventh());
    } else if (/^\d+$/.test(t)) addDeg(+t);
  }
  const rootIdx = noteIndex(root);
  const intervals = [...new Set(iv.values())].sort((x, y) => x - y);
  return {
    root,
    rootIdx,
    bass: bass || null,
    bassIdx: bass ? noteIndex(bass) : null,
    intervals,
    pcs: [...new Set(intervals.map((i) => (rootIdx + i) % 12))]
  };
}
const GUITAR_SHAPES = {
  "C": "x32010",
  "C7": "x32310",
  "Cmaj7": "x32000",
  "Cadd9": "x32030",
  "Csus2": "x30013",
  "Csus4": "x33011",
  "C/G": "332010",
  "C/B": "x22010",
  "D": "xx0232",
  "Dm": "xx0231",
  "D7": "xx0212",
  "Dm7": "xx0211",
  "Dmaj7": "xx0222",
  "Dsus2": "xx0230",
  "Dsus4": "xx0233",
  "D/F#": "200232",
  "D6": "xx0202",
  "E": "022100",
  "Em": "022000",
  "E7": "020100",
  "Em7": "022030",
  "Emaj7": "021100",
  "Esus4": "022200",
  "E7sus4": "020200",
  "F": "133211",
  "Fm": "133111",
  "Fmaj7": "xx3210",
  "F7": "131211",
  "G": "320003",
  "G7": "320001",
  "Gmaj7": "320002",
  "G6": "320000",
  "Gsus4": "330013",
  "G/B": "x20003",
  "G/F#": "200003",
  "A": "x02220",
  "Am": "x02210",
  "A7": "x02020",
  "Am7": "x02010",
  "Amaj7": "x02120",
  "Asus2": "x02200",
  "Asus4": "x02230",
  "A7sus4": "x02030",
  "Am/G": "3x2210",
  "Am/F#": "2x2210",
  "B7": "x21202",
  "Bm": "x24432",
  "Bm7": "x20202",
  "B": "x24442"
};
const GUITAR_OPEN = [40, 45, 50, 55, 59, 64];
function guitarVoicing(name, info) {
  var _a2;
  const fixed = GUITAR_SHAPES[name] || GUITAR_SHAPES[name.replace(/^([A-G][#b]?)(?:maj|M)$/, "$1")];
  if (fixed) return [...fixed].map((c) => c === "x" ? -1 : +c);
  const bassPc = (_a2 = info.bassIdx) != null ? _a2 : info.rootIdx, P = /* @__PURE__ */ new Set([...info.pcs, bassPc]);
  const fifth = (info.rootIdx + 7) % 12;
  const required = [...P].filter((pc) => !(P.size >= 4 && pc === fifth && pc !== bassPc));
  let best = null, bestScore = Infinity;
  for (let b = 0; b <= 11; b++) {
    const opts = GUITAR_OPEN.map((o) => {
      const fr = [-1];
      if (P.has(o % 12)) fr.push(0);
      for (let f = Math.max(1, b); f <= b + 3; f++) if (P.has((o + f) % 12)) fr.push(f);
      return fr;
    });
    const cur = new Array(6);
    (function rec(si) {
      if (si < 6) {
        for (const f of opts[si]) {
          cur[si] = f;
          rec(si + 1);
        }
        return;
      }
      const sounded = cur.map((f, i) => f < 0 ? null : GUITAR_OPEN[i] + f);
      const first = sounded.findIndex((x) => x !== null);
      if (first < 0 || sounded[first] % 12 !== bassPc) return;
      const nSound = sounded.filter((x) => x !== null).length;
      if (nSound < Math.min(4, P.size + 1)) return;
      const have = new Set(sounded.filter((x) => x !== null).map((x) => x % 12));
      if (!required.every((pc) => have.has(pc))) return;
      const fretted = cur.filter((f) => f > 0);
      const lo = fretted.length ? Math.min(...fretted) : 0, hi = fretted.length ? Math.max(...fretted) : 0;
      if (hi - lo > 3) return;
      const bar = guitarBarre(cur);
      const fingers = fretted.filter((f) => !(bar && f === bar.fret)).length + (bar ? 1 : 0);
      if (fingers > 4) return;
      let last = 5;
      while (cur[last] < 0) last--;
      let inner = 0;
      for (let i = first; i < last; i++) if (cur[i] < 0) inner++;
      const score = (hi - lo) * 1.5 + lo * 0.8 + first * 1.2 + inner * 4 + (5 - last) * 1.2 + fingers * 0.6 - (bar ? 0.8 : 0) + cur.filter((f) => f === 0).length * (hi > 4 ? 1.5 : -0.4) - nSound * 0.3;
      if (score < bestScore) {
        bestScore = score;
        best = cur.slice();
      }
    })(0);
  }
  return best;
}
function guitarBarre(fr) {
  const fretted = fr.filter((f) => f > 0);
  if (!fretted.length) return null;
  const lo = Math.min(...fretted);
  const at = fr.map((f, i) => f === lo ? i : -1).filter((i) => i >= 0);
  if (at.length < 2) return null;
  const from = at[0];
  for (let i = from; i < 6; i++) if (fr[i] === 0) return null;
  return { fret: lo, from, to: 5 };
}
function guitarDiagramSVG(fr) {
  const W = 150, H = 170, x0 = 22, y0 = 34, sw = 21, fh = 26, nF = 5;
  const fretted = fr.filter((f) => f > 0);
  const hi = fretted.length ? Math.max(...fretted) : 0;
  const base = hi <= nF ? 1 : Math.min(...fretted);
  const bar = guitarBarre(fr);
  let s = '<svg viewBox="0 0 '.concat(W, " ").concat(H, '" width="').concat(W, '" height="').concat(H, '" class="chd-svg">');
  for (let i = 0; i <= nF; i++) {
    const y = y0 + i * fh, w = i === 0 && base === 1 ? 4 : 1;
    s += '<line x1="'.concat(x0, '" y1="').concat(y, '" x2="').concat(x0 + 5 * sw, '" y2="').concat(y, '" stroke="currentColor" stroke-width="').concat(w, '" opacity=".7"/>');
  }
  for (let i = 0; i < 6; i++) s += '<line x1="'.concat(x0 + i * sw, '" y1="').concat(y0, '" x2="').concat(x0 + i * sw, '" y2="').concat(y0 + nF * fh, '" stroke="currentColor" opacity=".7"/>');
  if (base > 1) s += '<text x="'.concat(x0 + 5 * sw + 8, '" y="').concat(y0 + fh * 0.65, '" font-size="12" fill="currentColor">').concat(base, "fr</text>");
  if (bar) {
    const y = y0 + (bar.fret - base + 0.5) * fh;
    s += '<rect x="'.concat(x0 + bar.from * sw - 7, '" y="').concat(y - 7, '" width="').concat((5 - bar.from) * sw + 14, '" height="14" rx="7" fill="var(--accent)"/>');
  }
  fr.forEach((f, i) => {
    const x = x0 + i * sw;
    if (f < 0) s += '<text x="'.concat(x, '" y="').concat(y0 - 10, '" text-anchor="middle" font-size="13" fill="currentColor" opacity=".7">\xD7</text>');
    else if (f === 0) s += '<circle cx="'.concat(x, '" cy="').concat(y0 - 14, '" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>');
    else if (!(bar && f === bar.fret)) s += '<circle cx="'.concat(x, '" cy="').concat(y0 + (f - base + 0.5) * fh, '" r="8" fill="var(--accent)"/>');
  });
  return s + "</svg>";
}
function keyboardDiagramSVG(info) {
  const notes = info.intervals.map((i) => 12 + info.rootIdx + i);
  let bassN = null;
  if (info.bassIdx !== null && info.bassIdx !== info.rootIdx) bassN = info.bassIdx + (info.bassIdx < info.rootIdx ? 12 : 0);
  const lo = Math.min(...notes, bassN != null ? bassN : 99), hiN = Math.max(...notes);
  const start = Math.floor(lo / 12) * 12, octs = Math.max(2, Math.ceil((hiN + 1 - start) / 12));
  const isBlack = (n) => [1, 3, 6, 8, 10].includes(n % 12);
  const ww = 14, wh = 64, bw = 9, bh = 40, nWhite = octs * 7;
  const on = new Set(notes), W = nWhite * ww + 2;
  let s = '<svg viewBox="0 0 '.concat(W, " ").concat(wh + 2, '" width="').concat(Math.min(W, 300), '" class="chd-svg chd-keys">');
  const fill = (n) => n === bassN ? "var(--accent3)" : on.has(n) ? "var(--accent)" : null;
  let wi = 0;
  const whiteX = {};
  for (let n = start; n < start + octs * 12; n++) {
    if (isBlack(n)) continue;
    whiteX[n] = 1 + wi * ww;
    s += '<rect x="'.concat(whiteX[n], '" y="1" width="').concat(ww, '" height="').concat(wh, '" fill="').concat(fill(n) || "#e8eef4", '" stroke="#0b0f16"/>');
    wi++;
  }
  for (let n = start; n < start + octs * 12; n++) {
    if (!isBlack(n)) continue;
    const x = whiteX[n - 1] + ww - bw / 2;
    s += '<rect x="'.concat(x, '" y="1" width="').concat(bw, '" height="').concat(bh, '" fill="').concat(fill(n) || "#121821", '" stroke="#0b0f16"/>');
  }
  return s + "</svg>";
}
function chordDiagramHTML(name) {
  const info = chordNotes(name);
  if (!info) return null;
  const sharp = NOTE_CANON;
  let names = info.intervals.map((i) => sharp[(info.rootIdx + i) % 12]);
  if (info.bassIdx !== null && info.bassIdx !== info.rootIdx) names = [sharp[info.bassIdx], ...names];
  names = [...new Set(names)];
  let pic;
  if (keyboardMode) pic = keyboardDiagramSVG(info);
  else {
    const v = guitarVoicing(name, info);
    pic = v ? guitarDiagramSVG(v) : '<div class="chd-none">No guitar shape found</div>';
  }
  return '<div class="chd-title">'.concat(esc(name), "</div>").concat(pic, '<div class="chd-notes">').concat(esc(names.join(" \xB7 ")), "</div>");
}
function showChordDiagram(el) {
  const html = chordDiagramHTML(el.textContent.trim());
  if (!html) return false;
  const pop = document.getElementById("crd-chord-pop");
  pop.innerHTML = html;
  pop.style.display = "block";
  const r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
  let top = r.bottom + 8;
  if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
  pop.style.left = left + "px";
  pop.style.top = top + "px";
  return true;
}
function hideChordDiagram() {
  const pop = document.getElementById("crd-chord-pop");
  if (!pop || pop.style.display === "none") return false;
  pop.style.display = "none";
  return true;
}
const KEY_QUALS = ["mmaj7", "m", ""];
function parseKeyName(str) {
  const s = String(str || "").trim();
  for (const qual of KEY_QUALS) {
    if (!qual || s.endsWith(qual)) {
      const m = s.slice(0, s.length - qual.length).match(/^([A-G])([#b]?)$/);
      if (m) return { idx: noteIndex(m[1] + m[2]), qual };
    }
  }
  return null;
}
function formatKeyName(idx, qual) {
  return NOTE_CANON[(idx % 12 + 12) % 12] + (qual || "");
}
function chordsEffFor(keyStr, tkeyStr) {
  const sk = parseKeyName(keyStr), tk = parseKeyName(tkeyStr);
  if (!sk || !tk) return 0;
  return ((tk.idx - sk.idx) % 12 + 12) % 12;
}
function crdChordsEff(s) {
  return chordsEffFor(deriveDefaultTKey(s), crdEditTKey);
}
function computeCapo(rootStr, tkeyStr) {
  const rk = parseKeyName(rootStr), tk = parseKeyName(tkeyStr);
  if (!rk || !tk) return null;
  return ((rk.idx - tk.idx + (db.tuneUp ? 1 : 0)) % 12 + 12) % 12;
}
function playKeyFor(s, tuneUp) {
  const sk = parseKeyName(s.key);
  if (!sk) return "";
  return formatKeyName(sk.idx - (parseInt(s.capo, 10) || 0) + (tuneUp ? 1 : 0), sk.qual);
}
function deriveDefaultTKey(s) {
  return playKeyFor(s, db.tuneUp);
}
function formPlayKey(s) {
  if (!parseKeyName(s.key)) return s.key || "";
  const shift = (parseInt(s.capo, 10) || 0) - (db.tuneUp ? 1 : 0);
  return (shift % 12 + 12) % 12 === 0 ? String(s.key).trim() : playKeyFor(s, db.tuneUp);
}
function playHintText(key, capo) {
  const p = playKeyFor({ key, capo }, db.tuneUp), k = parseKeyName(p);
  return k ? "plays as ".concat(spelledNote(k.idx, p)).concat(k.qual) : "";
}
function formPlayHint(pre) {
  var _a2, _b2;
  const el = document.getElementById(pre + "play");
  if (el) el.textContent = playHintText((_a2 = document.getElementById(pre + "key")) == null ? void 0 : _a2.value, (_b2 = document.getElementById(pre + "capo")) == null ? void 0 : _b2.value);
}
function sheetKeyFor(s) {
  const play = playKeyFor(s, db.tuneUp);
  return parseKeyName(s.origKey) && play ? s.origKey.trim() : play;
}
function sheetTextFor(s) {
  return crdInKey(s.crd || "", playKeyFor(s, db.tuneUp), sheetKeyFor(s));
}
function formSheetKey(pre) {
  var _a2, _b2, _c2;
  const ta = document.getElementById(pre + "crd");
  if (ta && parseKeyName(ta.dataset.key)) return ta.dataset.key;
  const o = (((_a2 = document.getElementById(pre + "orig")) == null ? void 0 : _a2.value) || "").trim();
  if (parseKeyName(o)) return o;
  return playKeyFor({ key: (_b2 = document.getElementById(pre + "key")) == null ? void 0 : _b2.value, capo: (_c2 = document.getElementById(pre + "capo")) == null ? void 0 : _c2.value }, db.tuneUp);
}
function formSheetToPlay(pre) {
  var _a2, _b2, _c2;
  const text = ((_a2 = document.getElementById(pre + "crd")) == null ? void 0 : _a2.value) || "";
  const play = playKeyFor({ key: (_b2 = document.getElementById(pre + "key")) == null ? void 0 : _b2.value, capo: (_c2 = document.getElementById(pre + "capo")) == null ? void 0 : _c2.value }, db.tuneUp);
  const k = formSheetKey(pre);
  return play && parseKeyName(k) ? crdInKey(text, k, play) : text;
}
function formOrigChanged(pre) {
  var _a2;
  const ta = document.getElementById(pre + "crd");
  const o = (((_a2 = document.getElementById(pre + "orig")) == null ? void 0 : _a2.value) || "").trim();
  if (ta && parseKeyName(o)) ta.dataset.key = o;
}
function saveBandKeyCapo(s, keyVal, capoVal, crdText, textKey) {
  s.key = (keyVal || "").trim();
  s.capo = (capoVal || "").trim();
  const play = playKeyFor(s, db.tuneUp);
  s.crd = play && parseKeyName(textKey) ? crdInKey(crdText, textKey, play) : crdText;
}
function rootFromPlayKey(tkeyStr, capo, oldRoot) {
  const t = String(tkeyStr || "").trim(), tk = parseKeyName(t);
  if (!tk) return t;
  const idx = tk.idx + (parseInt(capo, 10) || 0) - (db.tuneUp ? 1 : 0);
  const old = parseKeyName(oldRoot);
  if (old && old.qual === tk.qual && ((old.idx - idx) % 12 + 12) % 12 === 0) return String(oldRoot).trim();
  return formatKeyName(idx, tk.qual);
}
function sameCapo(a, b) {
  return (((parseInt(a, 10) || 0) - (parseInt(b, 10) || 0)) % 12 + 12) % 12 === 0;
}
let crdList = null, crdLiveAt = null;
function crdListFrom(from, id, at = -1) {
  const set = from === "live" ? liveSetId() : activeSetId, sl = db.setlists.find((x) => x.id === set);
  const ids = (from === "live" ? liveSetSongs(sl) : resolvePlayableSongs(sl)).map((s) => s.id);
  if (!ids.length) return from === "live" && liveRec && liveNoSet() ? { from, set, ids, i: -0.5, stops: [] } : null;
  let i = at === -2 ? -1 : ids[at] === id ? at : ids.indexOf(id);
  if (i < 0) {
    const planned = livePlannedIds(sl), seen = liveRec ? getLiveNow().hist.find((x) => planned.has(x)) : null;
    i = (crdLiveAt && crdLiveAt.set === set ? Math.min(crdLiveAt.i, ids.length - 1) : ids.indexOf(seen)) + 0.5;
  }
  return { from, set, ids, i, stops: liveStops(sl, from === "live"), texts: secTexts(sl, from === "live") };
}
function crdOpenFrom(from, id, at) {
  const L = crdListFrom(from, id, at), open = () => openCrdReader(id, L);
  if (L && Number.isInteger(L.i) && secTextMine()) {
    const p = crdListStep(L.ids, L.i, -1, (x) => {
      var _a2;
      return !!((_a2 = db.songs.find((s) => s.id === x)) == null ? void 0 : _a2.crd);
    });
    const list = crdSecTexts(L.texts, p, L.i, { told: secToldIn(L) });
    if (list.length) {
      secTextShow(list, open);
      return;
    }
  }
  open();
}
function sectionText(it) {
  return it.reqs || it.encore ? "" : String(it.text || "").trim();
}
function secTexts(sl, once) {
  const seen = /* @__PURE__ */ new Set(), out = [];
  let at = 0;
  ((sl == null ? void 0 : sl.items) || []).forEach((it, n) => {
    if (it.type === "section") {
      const text = sectionText(it);
      if (text) out.push({ name: it.name || "Section", text, at, n });
      return;
    }
    if (it.type === "section-end") return;
    const s = resolveItemSong(it);
    if (!s || once && seen.has(s.id)) return;
    seen.add(s.id);
    at++;
  });
  return out;
}
function crdSecTexts(texts, i, j, { stop = null, told = null } = {}) {
  return (texts || []).filter((t) => t.at > i && (stop ? t.n <= stop.n : j < 0 || t.at <= j) && !(told && t.at === told.at && t.n <= told.n));
}
function secTextMine() {
  return followModeOk() ? followMode() === "lead" : gleadHere() || iAmLead();
}
let secTold = null;
function secToldIn(L) {
  return secTold && secTold.set === L.set ? secTold : null;
}
let secTextNext = null, secKeyAt = 0;
function secTextOpen() {
  return !document.getElementById("sec-text").classList.contains("hidden");
}
function secTextShow(list, next) {
  var _a2, _b2;
  (_b2 = (_a2 = document.activeElement) == null ? void 0 : _a2.blur) == null ? void 0 : _b2.call(_a2);
  hideChordDiagram();
  crdAutoStop();
  secTextNext = next || null;
  secKeyAt = performance.now();
  document.getElementById("sec-text-body").innerHTML = list.map((t) => "<h2>".concat(esc(t.name), '</h2><p class="no-tr">').concat(esc(String(t.text).trim()), "</p>")).join("");
  document.getElementById("sec-text-go").style.display = next ? "" : "none";
  openModal("sec-text");
  document.getElementById("sec-text-body").scrollTop = 0;
}
function secTextBack() {
  secTextNext = null;
  closeModal("sec-text");
}
function secTextGo() {
  const f = secTextNext;
  secTextBack();
  if (f) f();
}
function secTextPeek(n) {
  const t = secTexts(db.setlists.find((x) => x.id === liveSetId()), true).find((x) => x.n === n);
  if (t) secTextShow([t]);
}
document.addEventListener("keydown", (e) => {
  const dir = CRD_PEDAL_KEYS[e.key], open = secTextOpen();
  if (!open && !(dir && secKeyAt)) return;
  if (!dir) {
    if (e.key !== "Escape" && e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === "Escape") secTextBack();
    else if (!e.repeat) secTextGo();
    return;
  }
  const now = performance.now(), same = e.repeat || now - secKeyAt < CRD_CHAIN_MS;
  if (!open && !same) {
    secKeyAt = 0;
    return;
  }
  secKeyAt = now;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (same) return;
  const el = document.getElementById("sec-text-body"), max = el.scrollHeight - el.clientHeight;
  if (dir > 0 ? el.scrollTop < max - 4 : el.scrollTop > 4) el.scrollTop += dir * el.clientHeight * 0.8;
  else if (dir > 0) secTextGo();
  else secTextBack();
}, true);
function crdListStops(stops, i, j) {
  return (stops || []).filter((s) => s.at > i && (j < 0 || s.at <= j) || s.kind === "encore" && i >= s.at && i < s.end);
}
function crdGoStop(L, stop) {
  var _a2, _b2;
  closeCrdReader();
  const k = L.stops.indexOf(stop), at = liveStops(db.setlists.find((x) => x.id === L.set), true)[k];
  crdLiveAt = { set: L.set, i: (at || stop).at - 1 };
  (_a2 = document.querySelector('.tab-btn[data-tab="live"]')) == null ? void 0 : _a2.click();
  (_b2 = document.querySelectorAll("#live-songs .live-stop")[k]) == null ? void 0 : _b2.scrollIntoView();
}
function crdListStep(ids, i, dir, ok) {
  for (let j = dir > 0 ? Math.floor(i) + 1 : Math.ceil(i) - 1; j >= 0 && j < ids.length; j += dir) if (ok(ids[j], j)) return j;
  return -1;
}
let crdPlayedAt = 0;
function crdPlayedDur(ms) {
  const s = ms / 1e3;
  return s >= 60 && s <= 1200 ? durRound(s) : null;
}
function crdStoreDur() {
  const s = crdAutoSong(), d = crdPlayedAt ? crdPlayedDur(Date.now() - crdPlayedAt) : null;
  crdPlayedAt = 0;
  if (!s || s.tmp || !d || d === s.dur) return "";
  s.dur = d;
  save();
  if (!inlineEditId) renderSongs();
  if (activeSetId && !slEditSongId) renderSetDetail();
  renderLiveLists();
  return "\u23F1 ".concat(s.title, ": ").concat(durFmt(d));
}
function crdGoSong(dir, told) {
  var _a2, _b2;
  const L = crdList, old = crdSongId, song = (id) => db.songs.find((x) => x.id === id);
  const live = dir > 0 && !!liveRec && L.set === liveSetId(), stops = L.stops || [];
  const inEncore = (k) => live && stops.some((s) => s.kind === "encore" && k >= s.at && k < s.end);
  const j = crdListStep(L.ids, L.i, dir, (id, k) => {
    var _a3;
    return !!((_a3 = song(id)) == null ? void 0 : _a3.crd) && !inEncore(k);
  });
  if (j < 0 && dir < 0) return false;
  const note = dir > 0 ? crdStoreDur() : "";
  const titles = (ids) => ids.map(song).filter((s) => s && !s.crd).map((s) => s.title);
  const say = (sk, extra) => {
    const m = [note, sk.length ? tr("No chord sheet, skipped:") + " " + sk.join(", ") : "", extra].filter(Boolean).join(" \xB7 ");
    if (m) toast(m, 3500);
  };
  const tries = live ? crdListStops(stops, L.i, j) : [];
  let stop = null;
  if (tries.length) {
    const played = livePlayedTest(), isPlayed = (id) => id === old || played(id);
    const planned = livePlannedIds(db.setlists.find((x) => x.id === L.set));
    stop = tries.find((s) => s.kind === "encore" ? L.ids.slice(s.at, s.end).some((id) => !isPlayed(id)) : liveReqWaiting(liveReqList(), planned, isPlayed).length);
  }
  if (dir > 0 && !told && secTextMine()) {
    const list = crdSecTexts(L.texts, L.i, j, { stop, told: secToldIn(L) });
    if (list.length) {
      if (note) toast(note, 3500);
      const t = list[list.length - 1];
      secTextShow(list, () => {
        secTold = { set: L.set, at: t.at, n: t.n };
        crdGoSong(1, true);
      });
      return true;
    }
  }
  if (stop) {
    crdGoStop(L, stop);
    say(titles(L.ids.slice(Math.floor(L.i) + 1, stop.at)));
    return true;
  }
  if (j < 0 && live) {
    const played = livePlayedTest(), sl = db.setlists.find((x) => x.id === L.set);
    if (liveMoreSongs(sl, (id) => id === old || played(id)).length) {
      closeCrdReader();
      crdLiveAt = { set: L.set, i: liveSetSongs(sl).length - 1 };
      (_a2 = document.querySelector('.tab-btn[data-tab="live"]')) == null ? void 0 : _a2.click();
      if (!liveMoreOpen()) liveMoreToggle(true);
      (_b2 = document.getElementById("live-more")) == null ? void 0 : _b2.scrollIntoView();
      say(titles(L.ids.slice(Math.floor(L.i) + 1)));
      return true;
    }
  }
  if (j < 0) {
    toast((note ? note + " \xB7 " : "") + tr("Last song of the setlist"), 3e3);
    return true;
  }
  const skipped = titles(dir > 0 ? L.ids.slice(Math.floor(L.i) + 1, j) : L.ids.slice(j + 1, Math.ceil(L.i)));
  if (dir > 0 && liveRec) liveAutoPlayed(old);
  crdSongId = null;
  openCrdReader(L.ids[j], { ...L, i: j });
  say(skipped, tries.some((s) => s.kind === "reqs") ? tr("No requests waiting") : "");
  return true;
}
function crdAtBottom() {
  const el = document.getElementById("crd-scroll");
  if (!el || !crdSongId) return false;
  if (crdAutoQ >= 1 && Math.abs(el.scrollTop - crdAutoPos) < 2) return true;
  const at = crdJumpTarget !== null && performance.now() - crdJumpAt < 600 ? crdJumpTarget : el.scrollTop;
  const pos = crdAutoTable(el).pos;
  return at >= Math.min(pos[pos.length - 1], el.scrollHeight - el.clientHeight) - 24;
}
let crdLeadSong = null;
function crdSong() {
  if (!crdSongId) return null;
  return crdLeadSong && crdLeadSong.id === crdSongId ? crdLeadSong : db.songs.find((x) => x.id === crdSongId) || null;
}
function openCrdReader(id, list, lead) {
  var _a2, _b2;
  const s = lead || db.songs.find((x) => x.id === id);
  if (!s || !s.crd) return;
  if (crdSongId === id && !document.getElementById("crd-reader").classList.contains("hidden")) return;
  (_b2 = (_a2 = document.activeElement) == null ? void 0 : _a2.blur) == null ? void 0 : _b2.call(_a2);
  crdSongId = id;
  crdLeadSong = lead || null;
  crdList = list || null;
  crdPlayedAt = 0;
  crdJumpTarget = null;
  if (crdList && Number.isInteger(crdList.i)) secTold = null;
  if (crdList && crdList.from === "live") crdLiveAt = { set: crdList.set, i: Math.floor(crdList.i) };
  document.getElementById("crd-reader").classList.toggle("crd-tmp", !!s.tmp);
  followLeadSend(s);
  gleadSend(s);
  if (liveRec) {
    liveRecNote(id);
    liveNowOpen(id);
  }
  crdEditKey = s.key || "";
  crdEditTKey = deriveDefaultTKey(s);
  crdSetChrome(false);
  renderCrdBody();
  crdUpdateScrollPctLabel();
  crdAutoStop();
  crdAutoPaused = null;
  crdAutoQ = 0;
  crdAutoPos = 0;
  crdAutoMap = null;
  crdPedalCancel();
  crdApplyAutoMode();
  openModal("crd-reader");
  crdFitPairs(document.getElementById("crd-body"));
  document.getElementById("crd-scroll").scrollTop = 0;
}
function renderCrdBody() {
  const s = crdSong();
  if (!s) return;
  hideChordDiagram();
  document.getElementById("crd-title").textContent = s.title;
  document.getElementById("crd-meta").innerHTML = '<div class="kch-wrap"><span class="crd-meta-grp">\n    <input class="kch kch-edit kch-key" id="crd-key-input" type="text" placeholder="Key" autocomplete="off"\n      value="'.concat(esc(crdEditKey), '" oninput="crdMetaEdited(\'key\', this.value)">\n    <span class="kch-arrow">played as \u2192</span>\n    <input class="kch kch-edit kch-key" id="crd-tkey-input" type="text" placeholder="Playing key" autocomplete="off"\n      value="').concat(esc(crdEditTKey), '" oninput="crdMetaEdited(\'tkey\', this.value)">\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="crdTKeyStep(-1)" title="Down a semitone">\u2212</button>\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="crdTKeyStep(1)" title="Up a semitone">+</button>\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="crdTKeyReset()" title="Reset to this song\'s saved capo">\u21BA</button>\n    <button class="btn btn-secondary btn-sm crd-no-tmp" id="crd-store-btn" onclick="crdCommit()" title="Save the root key, playing key and capo" disabled>\u{1F4BE} Save</button></span><span class="crd-meta-grp">\n    <span class="kch" id="crd-capo-badge">').concat(esc(capoBadgeText(computeCapo(crdEditKey, crdEditTKey))), "</span>\n    ").concat(s.harp ? '<span class="kch harp">'.concat(esc(harpLabel(s)), "</span>") : "", "</span>\n  </div>");
  crdUpdateStoreBtn();
  crdUpdateMiniCapo();
  crdRenderReq();
  document.getElementById("crd-body").innerHTML = withSpelling(crdEditTKey, () => renderCrdHTML(s.crd, crdChordsEff(s), !!s.lyricsOnly, s.hl));
  crdApplyFontSize();
  crdAutoMap = null;
}
function crdMetaEdited(field, value) {
  if (field === "key") crdEditKey = value;
  else crdEditTKey = value;
  const s = crdSong();
  if (!s) return;
  if (field === "tkey") {
    document.getElementById("crd-body").innerHTML = withSpelling(crdEditTKey, () => renderCrdHTML(s.crd, crdChordsEff(s), !!s.lyricsOnly, s.hl));
    crdApplyFontSize();
  }
  const badge = document.getElementById("crd-capo-badge");
  if (badge) {
    const capo = computeCapo(crdEditKey, crdEditTKey);
    badge.textContent = capoBadgeText(capo);
  }
  crdUpdateMiniCapo();
  crdUpdateStoreBtn();
}
function crdUpdateStoreBtn() {
  const s = crdSong();
  const btn = document.getElementById("crd-store-btn");
  if (!btn || !s) return;
  const rootChanged = crdEditKey !== (s.key || "");
  const capo = computeCapo(crdEditKey, crdEditTKey);
  const capoChanged = capo !== null && !sameCapo(capo, s.capo);
  btn.disabled = !(rootChanged || capoChanged);
  btn.textContent = "\u{1F4BE} Save";
  btn.title = "Save this root key, playing key and ".concat(capoWord().toLowerCase(), " as the song's default");
}
function closeCrdReader() {
  hideChordDiagram();
  crdAutoStop();
  crdPedalCancel();
  closeModal("crd-reader");
  if (crdSongId && liveRec) {
    liveAutoPlayed(crdSongId);
    liveNowClose(crdSongId);
  }
  crdSongId = null;
  crdLeadSong = null;
  crdList = null;
  crdPlayedAt = 0;
  if (db.songs.some((s) => s.tmp)) db.songs = db.songs.filter((s) => !s.tmp);
}
function crdUpdateMiniCapo() {
  const el = document.getElementById("crd-mini-capo");
  if (el) el.textContent = capoBadgeText(computeCapo(crdEditKey, crdEditTKey));
}
function crdSetChrome(open) {
  document.getElementById("crd-chrome").classList.toggle("crd-hidden", !open);
  const b = document.getElementById("crd-expand-btn");
  if (b) b.textContent = open ? "\u2303 Less" : "\u2304 More";
}
function crdToggleChromeOnly() {
  crdSetChrome(document.getElementById("crd-chrome").classList.contains("crd-hidden"));
}
function toggleCrdChrome(e) {
  if (e && e.target.closest && e.target.closest(".crd-link")) {
    hideChordDiagram();
    return;
  }
  if (hideChordDiagram()) return;
  const chord = e && e.target.closest && e.target.closest(".crd-chord");
  if (chord && showChordDiagram(chord)) return;
  if (pedalAutoMode) crdAutoToggle();
}
function crdTKeyStep(dir) {
  const s = crdSong();
  if (!s) return;
  let tk = parseKeyName(crdEditTKey) || parseKeyName(deriveDefaultTKey(s));
  if (!tk) return;
  crdEditTKey = formatKeyName(tk.idx + dir, tk.qual);
  renderCrdBody();
}
function crdTKeyReset() {
  const s = crdSong();
  if (!s) return;
  crdEditTKey = deriveDefaultTKey(s);
  renderCrdBody();
}
function syncTuneToggles() {
  const a = document.getElementById("global-tune-toggle");
  if (a) a.checked = !!db.tuneUp;
  const k = document.getElementById("keyboard-mode-toggle");
  if (k) k.checked = keyboardMode;
  const pa = document.getElementById("pedal-auto-toggle");
  if (pa) pa.checked = pedalAutoMode;
  const pt = document.getElementById("pedal-tap-toggle");
  if (pt) pt.checked = pedalTapSpeed;
  const rs = document.getElementById("ready-swap-toggle");
  if (rs) rs.checked = readySwap;
  const lblF = document.getElementById("lbl-f-capo");
  if (lblF) lblF.textContent = capoWord();
  const lblU = document.getElementById("lbl-ug-capo");
  if (lblU) lblU.textContent = capoWord();
  document.querySelectorAll(".lbl-print-capo").forEach((el) => {
    el.textContent = capoWord();
  });
}
function capoWord() {
  return keyboardMode ? "Transpose" : "Capo";
}
function capoWrap(n) {
  return n > 6 ? n - 12 : n;
}
function capoText(capoVal) {
  const n = parseInt(capoVal, 10);
  if (isNaN(n)) return "";
  return keyboardMode ? "Transpose ".concat(capoWrap(n)) : "Capo ".concat(n);
}
function capoBadgeText(c) {
  return c === null ? "".concat(capoWord(), " \u2014") : capoText(c);
}
function toggleKeyboardMode() {
  const cb = document.getElementById("keyboard-mode-toggle");
  keyboardMode = cb.checked;
  localStorage.setItem(KB_MODE_KEY, keyboardMode ? "1" : "0");
  renderAll();
  if (crdSongId) renderCrdBody();
}
function shiftKeyName(str, d) {
  const k = parseKeyName(str);
  return k ? formatKeyName(k.idx + d, k.qual) : str;
}
function toggleGlobalTune() {
  const cb = document.getElementById("global-tune-toggle");
  const turningOn = cb.checked;
  const w = capoWord().toLowerCase();
  if (!confirm("Half-step down tuning ".concat(turningOn ? "on" : "off", ": every song keeps its band key and its ").concat(w, " goes ").concat(turningOn ? "up" : "down", " by one (a song with no ").concat(w, " moves to shapes two semitones lower, ").concat(w, " 1). Continue?"))) {
    cb.checked = !turningOn;
    return;
  }
  flipTune(db, turningOn);
  save();
  renderAll();
  if (crdSongId) {
    if (crdLeadSong) crdLeadSong = followTmp(crdLeadSong.from, db.songs.find((x) => x.id === crdSongId));
    const s = crdSong();
    if (s) {
      crdEditKey = s.key || "";
      crdEditTKey = deriveDefaultTKey(s);
    }
    renderCrdBody();
  }
}
function flipTune(data, turningOn) {
  const d = turningOn ? 1 : -1;
  const memo = data.tuneMemo || {}, next = {};
  data.songs.forEach((s) => {
    const capo = parseInt(s.capo, 10) || 0;
    const prev = memo[s.id];
    let nc, shift = 0;
    if (prev && String(prev.after) === String(s.capo || "")) {
      nc = parseInt(prev.capo, 10) || 0;
      shift = -(prev.shift || 0);
    } else {
      nc = capo + d;
      if (nc < 0 && !keyboardMode) {
        shift = -2;
        nc += 2;
      }
    }
    const before = s.capo || "";
    s.capo = nc ? String(nc) : "";
    if (shift && s.crd) {
      const play = playKeyFor(s, turningOn);
      s.crd = withSpelling(play, () => transposeCrdText(s.crd, shift));
    }
    next[s.id] = { capo: before, shift, after: s.capo };
  });
  data.tuneMemo = next;
  delete data.tuneKeyMemo;
  data.tuneUp = turningOn;
}
function transposeChordLineText(line, semis) {
  const forced = line.match(CHORD_PRAGMA_RE);
  if (forced) return forced[0] + transposeChordLineText(line.slice(forced[0].length), semis);
  const parts = line.split(/(\s+)/);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p === "" || /^\s+$/.test(p)) continue;
    const { pre, core, post } = tokenParts(p);
    if (!CHORD_RE.test(core)) continue;
    const t = transposeToken(core, semis);
    const newTok = pre + t + post;
    const delta = p.length - newTok.length;
    parts[i] = newTok;
    if (delta !== 0 && i + 1 < parts.length && /^\s+$/.test(parts[i + 1])) {
      parts[i + 1] = " ".repeat(Math.max(1, parts[i + 1].length + delta));
    }
  }
  return parts.join("");
}
function transposeInlineLineText(line, semis) {
  return line.replace(/\[([^\]]*)\]/g, (whole, raw) => {
    const trimmed = raw.trim();
    if (SECTION_RE.test(trimmed)) return whole;
    if (CHORD_RE.test(trimmed)) return "[" + transposeToken(trimmed, semis) + "]";
    return whole;
  });
}
function transposeCrdText(text, semis) {
  if (!semis) return text;
  return normalizeChordSpacing(text).split("\n").map((line) => {
    if (crdIsLink(line)) return line;
    if (/\[[^\]]*\]/.test(line)) return transposeInlineLineText(line, semis);
    if (isChordLine(line)) return transposeChordLineText(line, semis);
    return line;
  }).join("\n");
}
function crdCommit() {
  if (!crdSongId) return;
  const s = crdSong();
  if (!s) return;
  const rootChanged = crdEditKey !== (s.key || "");
  if (rootChanged && !parseKeyName(crdEditKey)) {
    toast("Enter a valid root key");
    return;
  }
  const pendingCapo = computeCapo(crdEditKey, crdEditTKey);
  if (pendingCapo === null) {
    toast("Enter a valid playing key");
    return;
  }
  const capoChanged = !sameCapo(pendingCapo, s.capo);
  if (!rootChanged && !capoChanged) return;
  const shift = crdChordsEff(s);
  const capoShown = keyboardMode ? capoWrap(pendingCapo) : pendingCapo;
  const msg = shift ? "Rewrite the chord sheet into ".concat(crdEditTKey, ", with root ").concat(crdEditKey, " and ").concat(capoWord().toLowerCase(), " ").concat(capoShown, "?") : rootChanged ? "Set the root to ".concat(crdEditKey, " and ").concat(capoWord().toLowerCase(), " to ").concat(capoShown, "? The chord sheet stays as it is.") : "Save ".concat(capoText(pendingCapo).toLowerCase(), " as this song's default?");
  if (!confirm(msg)) return;
  if (shift) s.crd = withSpelling(crdEditTKey, () => transposeCrdText(s.crd, shift));
  s.key = crdEditKey;
  if (capoChanged) s.capo = pendingCapo ? String(pendingCapo) : "";
  save();
  renderAll();
  crdEditTKey = deriveDefaultTKey(s);
  renderCrdBody();
  toast("Saved");
}
function crdFontStep(dir) {
  crdFontSize = Math.max(11, Math.min(32, crdFontSize + dir));
  crdApplyFontSize();
  localStorage.setItem("rep_crd_font", crdFontSize);
}
function crdApplyFontSize() {
  const body = document.getElementById("crd-body");
  if (body) {
    body.style.fontSize = crdFontSize + "px";
    crdFitPairs(body);
  }
  const title = document.getElementById("crd-title");
  if (title) title.style.fontSize = crdFontSize * 1.3 + "px";
  document.querySelectorAll("#crd-meta .kch, #crd-mini-capo").forEach((el) => {
    el.style.fontSize = crdFontSize + "px";
  });
}
function crdEditSong() {
  var _a2;
  if (!crdSongId) return;
  const id = crdSongId;
  closeCrdReader();
  (_a2 = document.querySelector('.tab-btn[data-tab="songs"]')) == null ? void 0 : _a2.click();
  startInlineEdit(id);
  setTimeout(() => {
    var _a3;
    return (_a3 = document.getElementById("ie-title")) == null ? void 0 : _a3.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 60);
}
let hlSongId = null, hlPlain = "", hlRanges = [], hlStart = "[]", hlSelR = null, hlExt = false;
function hlIsOpen() {
  const el = document.getElementById("hl-editor");
  return !!el && !el.classList.contains("hidden");
}
function hlOpen() {
  const s = db.songs.find((x) => x.id === crdSongId);
  if (!s) return;
  const { plain } = hlModel(normalizeChordSpacing(s.crd || "").split("\n"));
  if (!plain) {
    toast("No lyrics to highlight in this song");
    return;
  }
  hlSongId = s.id;
  hlPlain = plain;
  hlRanges = hlResolve(plain, s.hl);
  hlStart = JSON.stringify(hlRanges);
  hlSelR = null;
  hlExt = false;
  document.getElementById("hl-editor-title").textContent = "\u{1F58D} " + (s.title || "Highlights");
  hlRender();
  openModal("hl-editor");
  document.getElementById("hl-editor-body").scrollTop = 0;
}
function hlRender() {
  const s = db.songs.find((x) => x.id === hlSongId);
  const lines = normalizeChordSpacing((s == null ? void 0 : s.crd) || "").split("\n");
  const { lines: ls } = hlModel(lines);
  const byIdx = new Map(ls.map((l) => [l.i, l]));
  const inR = (a, b, r) => r && a >= r[0] && b <= r[1];
  const out = [];
  let gap = true;
  lines.forEach((line, i) => {
    const l = byIdx.get(i);
    if (l) {
      let h = "", pos = l.off;
      for (const tok of l.text.match(/\s+|\S+/g) || []) {
        const a = pos, b = pos + tok.length;
        pos = b;
        const on = hlRanges.some((r) => inR(a, b, r)), sel = inR(a, b, hlSelR);
        const cls = (on ? " on" : "") + (sel ? " sel" : "");
        h += /\S/.test(tok) ? '<span class="hw'.concat(cls, '" data-a="').concat(a, '" data-b="').concat(b, '">').concat(esc(tok), "</span>") : '<span class="hs'.concat(cls, '">').concat(esc(tok), "</span>");
      }
      out.push('<div class="hl-ln">'.concat(h, "</div>"));
      gap = false;
    } else if (!line.trim()) {
      if (!gap) out.push('<div class="hl-gap"></div>');
      gap = true;
    } else if (HL_LABEL_RE.test(line)) {
      out.push('<div class="hl-lbl">'.concat(esc(line.trim().slice(1, -1).trim()), "</div>"));
      gap = false;
    }
  });
  const body = document.getElementById("hl-editor-body"), top = body.scrollTop;
  body.innerHTML = out.join("");
  body.scrollTop = top;
  hlRenderBar();
}
function hlRenderBar() {
  const sel = hlSelR, over = sel && hlRanges.some(([a, b]) => a < sel[1] && b > sel[0]);
  const all = sel && hlRanges.some(([a, b]) => a <= sel[0] && b >= sel[1]);
  document.getElementById("hl-add-btn").disabled = !sel || all;
  document.getElementById("hl-rem-btn").disabled = !over;
  const n = hlRanges.length;
  document.getElementById("hl-bar-note").textContent = sel ? hlExt ? "Tap another word to select up to it" : "Selected" : (n ? (n === 1 ? "1 highlight" : n + " highlights") + " \xB7 " : "") + "Tap a word to start";
}
function hlBodyClick(e) {
  const w = e.target.closest && e.target.closest(".hw");
  if (!w) {
    hlSelR = null;
    hlExt = false;
    hlRender();
    return;
  }
  const a = +w.dataset.a, b = +w.dataset.b;
  if (hlSelR && hlExt) {
    if (a === hlSelR[0] && b === hlSelR[1]) hlSelR = null;
    else hlSelR = [Math.min(a, hlSelR[0]), Math.max(b, hlSelR[1])];
    hlExt = false;
  } else {
    const hit = hlRanges.find(([x, y]) => a >= x && b <= y);
    hlSelR = hit ? [hit[0], hit[1]] : [a, b];
    hlExt = true;
  }
  hlRender();
}
function hlDone() {
  hlSelR = null;
  hlExt = false;
  hlRender();
}
function hlAddSel() {
  if (!hlSelR) return;
  hlRanges = hlAdd(hlRanges, hlPlain, hlSelR[0], hlSelR[1]);
  hlDone();
}
function hlRemoveSel() {
  if (!hlSelR) return;
  hlRanges = hlRemove(hlRanges, hlSelR[0], hlSelR[1]);
  hlDone();
}
function hlClearAll() {
  if (!hlRanges.length) return;
  if (!confirm("Remove all highlights from this song? (Nothing is saved until \u2713 Apply.)")) return;
  hlRanges = [];
  hlDone();
}
function hlClose() {
  closeModal("hl-editor");
  hlSongId = null;
  hlSelR = null;
  hlExt = false;
}
function hlCancel() {
  if (JSON.stringify(hlRanges) !== hlStart && !confirm("Discard your highlight changes?")) return;
  hlClose();
}
function hlApply() {
  const s = db.songs.find((x) => x.id === hlSongId);
  if (s) {
    const st = hlStore(hlPlain, hlRanges);
    if (st.length) s.hl = st;
    else delete s.hl;
    save();
    if (crdSongId === s.id) renderCrdBody();
    toast(st.length ? "\u{1F58D} Highlights saved (yours only; \u21BB Sync to keep them)" : "\u{1F58D} Highlights removed");
  }
  hlClose();
}
let crdEditorTargetId = null;
let crdEditorKeyId = null;
let crdEditorKey = "";
let crdEditorOrigId = null;
let crdEditorOrig = "";
let crdEditorCapo = "";
let crdEditorPreviewing = false;
function openCrdEditor(targetId) {
  const src = document.getElementById(targetId);
  if (!src) return;
  crdEditorTargetId = targetId;
  crdEditorKeyId = targetId.replace(/crd$/, "key");
  document.getElementById("crd-editor-textarea").value = src.value;
  const keyEl = document.getElementById(crdEditorKeyId);
  crdEditorKey = keyEl ? keyEl.value.trim() : "";
  crdEditorOrigId = targetId.replace(/crd$/, "orig");
  const origEl = document.getElementById(crdEditorOrigId);
  crdEditorOrig = origEl ? origEl.value.trim() : "";
  const capoEl = document.getElementById(targetId.replace(/crd$/, "capo"));
  crdEditorCapo = capoEl ? capoEl.value.trim() : "";
  renderCrdEditorMeta();
  setCrdEditorPreviewing(false);
  openModal("crd-editor");
  setTimeout(() => document.getElementById("crd-editor-textarea").focus(), 60);
}
function closeCrdEditor() {
  const src = crdEditorTargetId && document.getElementById(crdEditorTargetId);
  if (src) {
    src.value = document.getElementById("crd-editor-textarea").value;
    src.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const keyEl = crdEditorKeyId && document.getElementById(crdEditorKeyId);
  if (keyEl) {
    keyEl.value = crdEditorKey;
    keyEl.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const capoEl = crdEditorTargetId && document.getElementById(crdEditorTargetId.replace(/crd$/, "capo"));
  if (capoEl) {
    capoEl.value = crdEditorCapo;
    capoEl.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const origEl = crdEditorOrigId && document.getElementById(crdEditorOrigId);
  if (origEl && origEl.value.trim() !== crdEditorOrig.trim()) {
    origEl.value = crdEditorOrig;
    formOrigChanged(crdEditorTargetId.replace(/crd$/, ""));
  }
  closeModal("crd-editor");
  if (crdEditorTargetId === "ugl-crd") ugEditDone();
  crdEditorTargetId = crdEditorKeyId = crdEditorOrigId = null;
}
function renderCrdEditorMeta() {
  document.getElementById("crd-editor-meta").innerHTML = '<div class="kch-wrap crd-editor-keys">\n    <label class="ie-lbl">Original key<input class="kch kch-edit kch-key" id="crd-editor-orig-input" type="text" placeholder="A" title="The key the song was originally recorded in. The text here is in this key" autocomplete="off"\n      value="'.concat(esc(crdEditorOrig), '" oninput="crdEditorOrig = this.value; crdEditorKeyEdited(crdEditorKey)"></label>\n    <label class="ie-lbl">Band key<input class="kch kch-edit kch-key" id="crd-editor-key-input" type="text" placeholder="G" title="The band key: the key this band plays the song in (the sounding key). The capo and the half-step tuning give the shapes you play" autocomplete="off"\n      value="').concat(esc(crdEditorKey), '" oninput="crdEditorKeyEdited(this.value)"></label>\n    <label class="ie-lbl">').concat(capoWord(), '<input class="kch kch-edit kch-key" id="crd-editor-capo-input" type="text" placeholder="0" autocomplete="off"\n      value="').concat(esc(crdEditorCapo), '" oninput="crdEditorCapo = this.value; crdEditorKeyEdited(crdEditorKey)"></label>\n    <span class="kch-arrow" id="crd-editor-play">').concat(esc(crdEditorPlayText()), "</span>\n  </div>");
}
function setCrdEditorPreviewing(on) {
  crdEditorPreviewing = on;
  const ta = document.getElementById("crd-editor-textarea");
  const pv = document.getElementById("crd-editor-preview");
  const btn = document.getElementById("crd-editor-preview-btn");
  if (on) {
    const play = playKeyFor({ key: crdEditorKey, capo: crdEditorCapo }, db.tuneUp);
    const from = crdEditorSheetKey();
    const d = keyShift(from, play) || 0;
    pv.innerHTML = withSpelling(play, () => {
      var _a2;
      return renderCrdHTML(ta.value, d, false, (_a2 = crdEditorSong()) == null ? void 0 : _a2.hl);
    });
  }
  ta.style.display = on ? "none" : "";
  pv.style.display = on ? "" : "none";
  if (on) crdFitPairs(pv);
  btn.textContent = on ? "\u270E Edit" : "\u{1F441} Preview";
  if (!on) ta.focus();
}
function toggleCrdEditorPreview() {
  setCrdEditorPreviewing(!crdEditorPreviewing);
}
function crdEditorSheetKey() {
  if (parseKeyName(crdEditorOrig)) return crdEditorOrig.trim();
  return crdEditorTargetId ? formSheetKey(crdEditorTargetId.replace(/crd$/, "")) : "";
}
function crdEditorPlayText() {
  const k = crdEditorSheetKey(), p = playHintText(crdEditorKey, crdEditorCapo);
  return [k ? "text in ".concat(k) : "", p].filter(Boolean).join(" \xB7 ");
}
function crdEditorKeyEdited(value) {
  crdEditorKey = value;
  const el = document.getElementById("crd-editor-play");
  if (el) el.textContent = crdEditorPlayText();
}
let crdReviewFlagsNow = [];
const CRD_FIX_LABEL = { tab: "Remove", words: "Add !", rows: "Fix rows", wide: "Split" };
const CRD_FLAG_ICON = { empty: "\u26A0", nochords: "\u26A0", key: "\u{1F511}", tab: "\u{1F3BC}", words: "\u2757", rows: "\u{1F501}", wide: "\u2194" };
function crdEditorSong() {
  const t = crdEditorTargetId, id = t === "ie-crd" ? inlineEditId : t === "sl-ie-crd" ? slEditSongId : t === "ugl-crd" ? ugEditId : null;
  return id ? db.songs.find((s) => s.id === id) : null;
}
function crdReviewOpen() {
  crdAiToggle(false);
  openModal("crd-review-modal");
  renderCrdReview();
}
function crdAiFill() {
  const s = crdEditorSong() || {}, el = document.getElementById("crd-ai-text");
  const val = (f) => (document.getElementById(String(crdEditorTargetId).replace(/crd$/, f)) || {}).value;
  el.value = crdAiPrompt(document.getElementById("crd-editor-textarea").value, val("title") || s.title, val("artist") || songArtist(s));
  return el;
}
function crdAiToggle(on) {
  const el = document.getElementById("crd-ai-text");
  if (on === void 0) on = el.style.display === "none";
  if (on) crdAiFill();
  el.style.display = on ? "" : "none";
  document.getElementById("crd-ai-show").textContent = on ? "Hide" : "Show";
}
function crdAiCopy() {
  const t = crdAiFill().value, ok = () => toast("Prompt copied");
  const old = () => {
    crdAiToggle(true);
    const el = document.getElementById("crd-ai-text");
    el.focus();
    el.setSelectionRange(0, t.length);
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {
    }
    if (done) ok();
    else toast("Can\u2019t copy \u2014 long-press the text and Copy");
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old);
  else old();
}
function crdReviewSet(t) {
  document.getElementById("crd-editor-textarea").value = t;
  if (crdEditorPreviewing) setCrdEditorPreviewing(true);
  renderCrdReview();
  if (document.getElementById("crd-ai-text").style.display !== "none") crdAiFill();
}
function renderCrdReview() {
  const text = document.getElementById("crd-editor-textarea").value, key = crdEditorSheetKey();
  const auto = crdAutoFix(text), sum = auto.text !== text ? crdFixSummary(auto.notes) || "tidied spacing" : "";
  const flags = crdReviewFlagsNow = crdReviewFlags(text, key);
  const whole = (f) => f.type === "empty" || f.type === "nochords" || f.type === "key";
  document.getElementById("crd-review-body").innerHTML = '<div class="rv-row"><span>\u{1F9F9} '.concat(sum ? esc(sum[0].toUpperCase() + sum.slice(1)) : "Nothing to tidy", "</span>").concat(sum ? '<button class="btn btn-secondary btn-sm" onclick="crdReviewAuto()">Fix</button>' : "", "</div>") + flags.map((f, i) => '<div class="rv-row"><span>'.concat(CRD_FLAG_ICON[f.type] || "\u2022", " ").concat(whole(f) ? "" : "Line ".concat(f.line + 1, ": ")).concat(esc(f.msg), "</span>").concat(f.fix ? '<button class="btn btn-secondary btn-sm" onclick="crdReviewFix('.concat(i, ')">').concat(CRD_FIX_LABEL[f.type], "</button>") : "", "</div>")).join("");
  document.getElementById("crd-review-all").disabled = !sum && !flags.some((f) => f.fix);
}
function crdReviewAuto() {
  const r = crdAutoFix(document.getElementById("crd-editor-textarea").value);
  if (r.capo && r.capo !== "0" && !String(crdEditorCapo).trim()) {
    crdEditorCapo = r.capo;
    renderCrdEditorMeta();
  }
  crdReviewSet(r.text);
}
function crdReviewFix(i) {
  const f = crdReviewFlagsNow[i];
  if (f) crdReviewSet(crdFixFlag(document.getElementById("crd-editor-textarea").value, f));
}
function crdReviewFixAll() {
  crdReviewAuto();
  crdReviewSet(crdFixAllFlags(document.getElementById("crd-editor-textarea").value, crdEditorSheetKey()));
}
function crdScrollStep() {
  const el = document.getElementById("crd-scroll");
  const h = el ? el.clientHeight : 700;
  return h * (crdScrollPct / 100);
}
let crdJumpTarget = null, crdJumpAt = 0;
function crdJump(dir) {
  const el = document.getElementById("crd-scroll");
  if (!el) return false;
  const max = Math.max(0, el.scrollHeight - el.clientHeight);
  const from = crdJumpTarget !== null && performance.now() - crdJumpAt < 600 ? crdJumpTarget : el.scrollTop;
  const to = Math.max(0, Math.min(max, Math.round(from + dir * crdScrollStep())));
  if (Math.abs(to - Math.max(0, Math.min(max, el.scrollTop))) < 1 && Math.abs(to - from) < 1) return false;
  crdJumpTarget = to;
  crdJumpAt = performance.now();
  el.scrollTo({ top: to, behavior: "smooth" });
  return true;
}
function crdScrollPctStep(delta) {
  crdScrollPct = Math.max(5, Math.min(100, crdScrollPct + delta));
  localStorage.setItem("rep_crd_scroll_pct", crdScrollPct);
  crdUpdateScrollPctLabel();
}
function crdUpdateScrollPctLabel() {
  const el = document.getElementById("crd-scroll-pct-label");
  if (el) el.textContent = crdScrollPct + "%";
}
const CRD_AUTO_STEP = 10, CRD_AUTO_MIN = 30, CRD_AUTO_MAX = 1800;
function crdAutoSecs(s) {
  return s && s.autoSecs > 0 ? Math.max(CRD_AUTO_MIN, Math.min(CRD_AUTO_MAX, +s.autoSecs)) : durOf(s);
}
function crdAutoSong() {
  return crdSong();
}
function crdAutoSecsSave(s) {
  const own = db.songs.find((x) => x.id === s.id);
  if (own && own !== s) {
    if (s.autoSecs > 0) own.autoSecs = s.autoSecs;
    else delete own.autoSecs;
  }
  save();
  crdAutoUpdateUI();
}
let crdAutoQ = 0, crdAutoMap = null, crdAutoShown = "";
function crdMeasureRows(s, el) {
  const body = document.getElementById("crd-body"), zero = el.getBoundingClientRect().top - el.scrollTop;
  const w = document.createTreeWalker(
    body,
    4
    /* text */
  ), at = [[null, 0]];
  let n, first = null, last = null;
  while (n = w.nextNode()) {
    if (!first) {
      first = n;
      at[0] = [n, 0];
    }
    last = n;
    for (let k = n.data.indexOf("\n"); k >= 0; k = n.data.indexOf("\n", k + 1)) at.push([n, k + 1]);
  }
  const rows = [];
  if (first) {
    let y = null;
    for (const r of crdPlayRows(s.crd, !!s.lyricsOnly)) {
      if (!r.n) {
        rows.push({ top: y, bottom: y, u: r.u });
        continue;
      }
      if (r.i + r.n > at.length) {
        rows.length = 0;
        break;
      }
      const rg = document.createRange(), e = at[r.i + r.n];
      rg.setStart(at[r.i][0], at[r.i][1]);
      if (e) {
        if (e[1] > 0) rg.setEnd(e[0], e[1] - 1);
        else rg.setEndBefore(e[0]);
      } else rg.setEnd(last, last.data.length);
      const b = rg.getBoundingClientRect();
      rows.push({ top: b.top - zero, bottom: b.bottom - zero, u: r.u });
      y = b.bottom - zero;
    }
  }
  const seen = rows.find((r) => r.top !== null);
  if (seen) {
    rows.forEach((r) => {
      if (r.top === null) r.top = r.bottom = seen.top;
    });
    return rows;
  }
  const h = body.offsetHeight - (parseFloat(getComputedStyle(body).paddingBottom) || 0);
  return Array.from({ length: 40 }, (_, i) => ({ top: h * i / 40, bottom: h * (i + 1) / 40, u: 1 }));
}
function crdAutoTable(el) {
  const s = crdAutoSong(), secs = crdAutoSecs(s), top = el.getBoundingClientRect().top;
  const key = [crdSongId, secs, el.scrollHeight, el.clientHeight, el.clientWidth, window.innerHeight, Math.round(top)].join();
  if (!crdAutoMap || crdAutoMap.key !== key) {
    const limit = Math.max(el.clientHeight * 0.2, window.innerHeight / 2 - top);
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    crdAutoMap = { key, secs, pos: crdTimetable(crdMeasureRows(s, el), secs, limit).map((p) => Math.min(p, max)) };
  }
  return crdAutoMap;
}
function crdAutoAt(map, q) {
  const p = map.pos, x = Math.max(0, Math.min(1, q)) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x));
  return p[i] + (p[i + 1] - p[i]) * (x - i);
}
function crdAutoFind(map, top) {
  const p = map.pos;
  if (top <= 1) return 0;
  let i = p.findIndex((v) => v >= top);
  if (i < 0) return 1;
  return (i ? i - 1 + (top - p[i - 1]) / (p[i] - p[i - 1]) : 0) / (p.length - 1);
}
function crdAutoResync(el) {
  if (Math.abs(el.scrollTop - crdAutoPos) >= 2) {
    crdAutoPos = el.scrollTop;
    crdAutoQ = crdAutoFind(crdAutoTable(el), crdAutoPos);
  }
}
let crdAutoOn = false, crdAutoRaf = 0, crdAutoLast = 0, crdAutoPos = 0, crdAutoHoldUntil = 0, crdAutoTouching = false;
let crdAutoPaused = null;
function crdAutoForgetPause() {
  crdAutoPaused = null;
}
function crdAutoBadge(secs) {
  return "".concat(crdAutoOn ? "\u25B6" : "\u23F8", " ").concat(durFmt(Math.floor(crdAutoQ * secs + 0.01)), " / ").concat(durFmt(secs));
}
function crdAutoUpdateUI() {
  const btn = document.getElementById("crd-auto-btn");
  const lab = document.getElementById("crd-auto-speed-label");
  const s = crdAutoSong(), secs = crdAutoSecs(s);
  if (lab) lab.textContent = durFmt(secs);
  const rs = document.getElementById("crd-auto-reset");
  if (rs) rs.style.display = s && s.autoSecs > 0 ? "" : "none";
  const badge = document.getElementById("crd-auto-badge");
  if (badge) {
    badge.style.display = pedalAutoMode ? "" : "none";
    badge.classList.toggle("on", crdAutoOn);
    badge.textContent = crdAutoShown = crdAutoBadge(secs);
  }
}
function crdApplyAutoMode() {
  const g = document.getElementById("crd-auto-group");
  if (g) g.style.display = pedalAutoMode ? "" : "none";
  crdAutoUpdateUI();
}
function togglePedalAutoMode() {
  const cb = document.getElementById("pedal-auto-toggle");
  pedalAutoMode = cb.checked;
  localStorage.setItem("rep_pedal_auto", pedalAutoMode ? "1" : "0");
  crdAutoStop();
  crdPedalCancel();
  crdApplyAutoMode();
}
function crdAutoStart() {
  const el = document.getElementById("crd-scroll");
  if (!el) return;
  const pz = crdAutoPaused;
  if (pz && pz.id === crdSongId && el.scrollTop < 2 && pz.pos > 2) el.scrollTop = pz.pos;
  crdAutoPaused = null;
  crdAutoResync(el);
  if (crdAutoQ >= 1) crdAutoQ = crdAutoFind(crdAutoTable(el), el.scrollTop);
  crdAutoOn = true;
  crdAutoLast = 0;
  crdAutoHoldUntil = 0;
  if (!crdPlayedAt) crdPlayedAt = Date.now();
  crdAutoUpdateUI();
  cancelAnimationFrame(crdAutoRaf);
  crdAutoRaf = requestAnimationFrame(crdAutoTick);
}
function crdAutoStop() {
  const el = document.getElementById("crd-scroll");
  if (crdAutoOn && el && crdSongId) crdAutoPaused = { id: crdSongId, pos: el.scrollTop };
  crdAutoOn = false;
  cancelAnimationFrame(crdAutoRaf);
  crdAutoUpdateUI();
}
function crdAutoToggle() {
  crdAutoOn ? crdAutoStop() : crdAutoStart();
}
function crdAutoNudge() {
  crdAutoHoldUntil = performance.now() + 1500;
}
function crdAutoSpeedStep(dir) {
  const s = crdAutoSong();
  if (!s) return;
  const st = CRD_AUTO_STEP, now = crdAutoSecs(s);
  const next = Math.max(CRD_AUTO_MIN, Math.min(CRD_AUTO_MAX, dir > 0 ? Math.ceil(now / st) * st - st : Math.floor(now / st) * st + st));
  if (next === now) return;
  if (next === durOf(s)) delete s.autoSecs;
  else s.autoSecs = next;
  crdAutoSecsSave(s);
}
function crdAutoSpeedReset() {
  const s = crdAutoSong();
  if (!s || !(s.autoSecs > 0)) return;
  if (!confirm("Drop your own scroll time ".concat(durFmt(crdAutoSecs(s)), " and use the song's duration (").concat(durFmt(durOf(s)), ")?"))) return;
  delete s.autoSecs;
  crdAutoSecsSave(s);
}
function crdAutoTick(ts) {
  if (!crdAutoOn) return;
  const el = document.getElementById("crd-scroll");
  if (!el) {
    crdAutoStop();
    return;
  }
  const dt = crdAutoLast ? Math.min(ts - crdAutoLast, 100) : 0;
  crdAutoLast = ts;
  if (crdAutoTouching || ts < crdAutoHoldUntil) crdAutoResync(el);
  else {
    const map = crdAutoTable(el);
    crdAutoQ = Math.min(1, crdAutoQ + dt / 1e3 / map.secs);
    crdAutoPos += (crdAutoAt(map, crdAutoQ) - crdAutoPos) * (1 - Math.exp(-dt / 300));
    el.scrollTop = crdAutoPos;
    if (crdAutoQ >= 1) {
      crdAutoStop();
      return;
    }
    if (crdAutoBadge(map.secs) !== crdAutoShown) crdAutoUpdateUI();
  }
  crdAutoRaf = requestAnimationFrame(crdAutoTick);
}
(function() {
  const el = document.getElementById("crd-scroll");
  if (!el) return;
  el.addEventListener("wheel", () => {
    crdAutoForgetPause();
    crdAutoNudge();
  }, { passive: true });
  el.addEventListener("touchstart", () => {
    crdAutoTouching = true;
    crdAutoForgetPause();
  }, { passive: true });
  const release = () => {
    crdAutoTouching = false;
    crdAutoNudge();
  };
  el.addEventListener("touchend", release, { passive: true });
  el.addEventListener("touchcancel", release, { passive: true });
})();
const CRD_PEDAL_KEYS = { ArrowUp: -1, PageUp: -1, ArrowDown: 1, PageDown: 1 };
const CRD_HOLD_MS = 350;
const CRD_HOLD_JUMP_MS = 450;
const CRD_REPEAT_GAP_MS = 150;
const CRD_DOUBLE_MS = 500;
const CRD_CHAIN_MS = 800;
const CRD_HOLD_IDLE_MS = 250;
let crdPedal = null;
function crdPedalDown(key, dir) {
  const now = performance.now();
  let p = crdPedal;
  if (p && p.dblTimer && !p.down && (p.key !== key || now - p.last >= CRD_REPEAT_GAP_MS)) {
    crdPedalDoubleFire();
    p = null;
  }
  if (p && p.tapTimer && p.key !== key) {
    crdPedalTapFire();
    p = null;
  }
  if (p) {
    clearTimeout(p.tapTimer);
    p.tapTimer = 0;
  }
  if (p && (p.key !== key || !p.holding && !p.down && now - p.last > CRD_CHAIN_MS)) {
    crdPedalCancel();
    p = null;
  }
  if (!p) p = crdPedal = {
    key,
    dir,
    down: false,
    last: 0,
    presses: 0,
    holding: false,
    holdTimer: 0,
    jumpTimer: 0,
    endTimer: 0,
    dblTimer: 0,
    tapTimer: 0
  };
  const gap = p.last ? now - p.last : Infinity;
  const wasDown = p.down;
  p.last = now;
  p.down = true;
  if (p.holding) {
    crdPedalKeepHold();
    return;
  }
  if (gap < CRD_REPEAT_GAP_MS) {
    crdPedalHoldStart();
    return;
  }
  if (!wasDown) {
    p.presses++;
    clearTimeout(p.holdTimer);
    p.holdTimer = setTimeout(() => {
      if (crdPedal === p && p.down) crdPedalHoldStart();
    }, CRD_HOLD_MS);
  }
}
function crdPedalUp(key) {
  const p = crdPedal;
  if (!p || p.key !== key) return;
  p.down = false;
  clearTimeout(p.holdTimer);
  if (p.holding) {
    crdPedalKeepHold();
    return;
  }
  if (p.presses >= 2) {
    clearTimeout(p.dblTimer);
    p.dblTimer = setTimeout(() => {
      if (crdPedal === p && !p.down && performance.now() - p.last >= CRD_HOLD_IDLE_MS) crdPedalDoubleFire();
    }, CRD_HOLD_IDLE_MS);
    return;
  }
  clearTimeout(p.tapTimer);
  p.tapTimer = setTimeout(() => {
    if (crdPedal === p && !p.down) crdPedalTapFire();
  }, CRD_DOUBLE_MS);
}
const READY_SWAP_KEY = "rep_notready_grey";
let readySwap = (() => {
  try {
    return localStorage.getItem(READY_SWAP_KEY) !== "0";
  } catch {
    return true;
  }
})();
function setReadySwap(on) {
  readySwap = !!on;
  try {
    localStorage.setItem(READY_SWAP_KEY, readySwap ? "1" : "0");
  } catch {
  }
  renderSongs();
}
function setPedalTapSpeed(on) {
  pedalTapSpeed = !!on;
  localStorage.setItem("rep_pedal_tap_swap", pedalTapSpeed ? "1" : "0");
  crdPedalCancel();
}
function crdPedalAction(p, isDouble) {
  if (isDouble === pedalTapSpeed) crdAutoToggle();
  else crdAutoSpeedStep(p.dir);
}
function crdPedalTapFire() {
  const p = crdPedal;
  if (!p) return;
  crdPedalCancel();
  crdPedalAction(p, false);
}
function crdPedalDoubleFire() {
  const p = crdPedal;
  if (!p) return;
  crdPedalCancel();
  crdPedalAction(p, true);
}
function crdPedalHoldStart() {
  const p = crdPedal;
  if (!p || p.holding) return;
  clearTimeout(p.holdTimer);
  clearTimeout(p.dblTimer);
  p.dblTimer = 0;
  p.holding = true;
  if (crdList && crdAtBottom() && crdGoSong(p.dir)) {
    crdPedal = p;
    crdPedalKeepHold();
    return;
  }
  crdAutoForgetPause();
  crdPedalScrollStep();
  p.jumpTimer = setInterval(crdPedalScrollStep, CRD_HOLD_JUMP_MS);
  crdPedalKeepHold();
}
function crdPedalScrollStep() {
  const p = crdPedal;
  if (!p) return;
  if (!p.down && performance.now() - p.last > CRD_REPEAT_GAP_MS) return;
  crdAutoNudge();
  crdJump(p.dir);
}
function crdPedalKeepHold() {
  const p = crdPedal;
  if (!p) return;
  clearTimeout(p.endTimer);
  p.endTimer = setTimeout(() => {
    if (crdPedal !== p) return;
    if (p.down || performance.now() - p.last < CRD_HOLD_IDLE_MS) crdPedalKeepHold();
    else crdPedalCancel();
  }, CRD_HOLD_IDLE_MS);
}
function crdPedalCancel() {
  const p = crdPedal;
  if (!p) return;
  clearTimeout(p.holdTimer);
  clearInterval(p.jumpTimer);
  clearTimeout(p.endTimer);
  clearTimeout(p.dblTimer);
  clearTimeout(p.tapTimer);
  crdPedal = null;
}
window.addEventListener("blur", crdPedalCancel);
document.addEventListener("keydown", (e) => {
  var _a2;
  const reader = document.getElementById("crd-reader");
  if (reader && reader.classList.contains("hidden") && crdPedal && crdPedal.holding && CRD_PEDAL_KEYS[e.key]) {
    e.preventDefault();
    crdPedalDown(e.key, CRD_PEDAL_KEYS[e.key]);
    return;
  }
  if (!reader || reader.classList.contains("hidden") || hlIsOpen()) return;
  const tag = (_a2 = document.activeElement) == null ? void 0 : _a2.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (pedalAutoMode && CRD_PEDAL_KEYS[e.key]) {
    e.preventDefault();
    crdPedalDown(e.key, CRD_PEDAL_KEYS[e.key]);
    return;
  }
  if (e.key === "ArrowDown" || e.key === "PageDown") {
    e.preventDefault();
    crdAutoNudge();
    crdAutoForgetPause();
    crdJump(1);
  } else if (e.key === "ArrowUp" || e.key === "PageUp") {
    e.preventDefault();
    crdAutoNudge();
    crdAutoForgetPause();
    crdJump(-1);
  } else if (e.key === " " && pedalAutoMode && tag !== "BUTTON") {
    e.preventDefault();
    crdAutoToggle();
  } else if (e.key === "Escape") {
    if (hideChordDiagram()) {
      e.stopImmediatePropagation();
      return;
    }
    closeCrdReader();
  }
});
document.addEventListener("keyup", (e) => {
  if (!pedalAutoMode || !CRD_PEDAL_KEYS[e.key]) return;
  const reader = document.getElementById("crd-reader");
  if (!reader || reader.classList.contains("hidden") && !(crdPedal && crdPedal.holding)) return;
  e.preventDefault();
  crdPedalUp(e.key);
});
function formatSetDate(dateStr) {
  if (!dateStr) return "";
  const d = /* @__PURE__ */ new Date(dateStr + "T00:00:00");
  if (isNaN(d)) return "";
  return d.toLocaleDateString(void 0, { day: "numeric", month: "short", year: "numeric" });
}
const SETS_GROUPS_KEY = "rep_sets_groups";
function setsGroupState() {
  try {
    return JSON.parse(localStorage.getItem(SETS_GROUPS_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function setsGroupOpen(key) {
  return setsGroupState()[key] !== false;
}
function toggleSetsGroup(key) {
  const st = setsGroupState();
  st[key] = !setsGroupOpen(key);
  try {
    localStorage.setItem(SETS_GROUPS_KEY, JSON.stringify(st));
  } catch {
  }
  renderSets();
}
function setItemRow(sl, opts = {}) {
  const dateHtml = sl.type === "live" ? '<span class="set-date"><span class="set-kind">'.concat(liveKindLabel(sl), "</span> \xB7 ").concat(formatSetDate(sl.date), "</span>") : "";
  const subToggle = opts.subCount ? '<button class="set-sub-toggle" onclick="event.stopPropagation();toggleSetsGroup('.concat(jsq("gig:" + sl.id), ')" title="').concat(opts.subOpen ? "Hide" : "Show", " soundcheck").concat(opts.subCount > 1 ? "s" : "", '">').concat(opts.subOpen ? "\u25BE" : "\u25B8", " ").concat(opts.subCount, " SC</button>") : "";
  return '<div class="set-item'.concat(sl.type === "live" ? " live-set" : "").concat(opts.sub ? " set-sub" : "").concat(activeSetId === sl.id ? " active" : "", '" onclick="selectSet(').concat(jsq(sl.id), ')">\n    ').concat(safeImg(sl.img) ? '<img class="set-thumb" src="'.concat(safeImg(sl.img), '" alt="">') : "", '\n    <div class="set-name-col">\n      <span class="set-name">').concat(esc(sl.name), "</span>\n      ").concat(dateHtml, "\n    </div>\n    ").concat(subToggle, '\n    <div class="set-actions">\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();openSetlistModal(').concat(jsq(sl.id), ')" title="Edit">\u270E</button>\n      <button class="btn btn-danger btn-sm btn-icon"    onclick="event.stopPropagation();deleteSetlist(').concat(jsq(sl.id), ')"   title="Delete">\u2715</button>\n    </div>\n  </div>');
}
function renderSets() {
  const el = document.getElementById("sets-list");
  const byDateDesc = (a, b) => (b.date || "").localeCompare(a.date || "") || a.name.localeCompare(b.name, void 0, { sensitivity: "base" });
  const mineSets = db.setlists.filter((sl) => sl.mine).sort((a, b) => a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
  const live = db.setlists.filter((sl) => sl.type === "live" && !sl.mine);
  const generic = db.setlists.filter((sl) => sl.type !== "live" && !sl.mine).sort((a, b) => a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
  const gigs = live.filter((sl) => liveKindOf(sl) === "gig").sort(byDateDesc);
  const showcases = live.filter((sl) => liveKindOf(sl) === "showcase").sort(byDateDesc);
  const rehearsals = live.filter((sl) => liveKindOf(sl) === "rehearsal").sort(byDateDesc);
  const subs = {};
  const loose = [];
  live.filter((sl) => liveKindOf(sl) === "soundcheck").sort(byDateDesc).forEach((sc) => {
    const gig = sc.date && gigs.find((g) => g.date === sc.date);
    if (gig) (subs[gig.id] = subs[gig.id] || []).push(sc);
    else loose.push(sc);
  });
  const liveRows = [...gigs, ...loose].sort(byDateDesc).map((sl) => {
    const kids = subs[sl.id];
    if (!kids) return setItemRow(sl);
    const open = setsGroupOpen("gig:" + sl.id) || kids.some((k) => k.id === activeSetId);
    return setItemRow(sl, { subCount: kids.length, subOpen: open }) + (open ? kids.map((k) => setItemRow(k, { sub: true })).join("") : "");
  });
  const group = (key, title, list, rows, emptyHtml) => {
    const open = setsGroupOpen(key);
    return '<div class="sets-divider sets-group-h" onclick="toggleSetsGroup('.concat(jsq(key), ')">\n      <span class="sets-caret">').concat(open ? "\u25BE" : "\u25B8", "</span> ").concat(title, ' <span class="sets-count">').concat(list.length, "</span></div>") + (open ? rows.length ? rows.join("") : emptyHtml : "");
  };
  const none = '<div style="padding:6px 8px;font-size:0.78rem;color:var(--text-dim)">None yet</div>';
  el.innerHTML = (mineSets.length ? group("mine", "\u{1F464} My setlists", mineSets, mineSets.map((sl) => setItemRow(sl)), none) : "") + group("generic", "Generic", generic, generic.map((sl) => setItemRow(sl)), none) + group("live", "Live", [...gigs, ...Object.values(subs).flat(), ...loose], liveRows, none) + group("showcase", "Showcase", showcases, showcases.map((sl) => setItemRow(sl)), none) + group("rehearsal", "Rehearsal", rehearsals, rehearsals.map((sl) => setItemRow(sl)), none);
}
function selectSet(id) {
  activeSetId = id;
  selectedItemIdx = null;
  renderSets();
  renderSetDetail();
}
function selectItem(idx) {
  selectedItemIdx = selectedItemIdx === idx ? null : idx;
  renderSetDetail();
}
function resolveItemSong(item) {
  const id = item.useAlt && item.altSongId ? item.altSongId : item.songId;
  return db.songs.find((s) => s.id === id) || null;
}
function resolvePlayableSongs(sl) {
  if (!sl) return [];
  return (sl.items || []).map(resolveItemSong).filter(Boolean);
}
function renderSetDetail() {
  const el = document.getElementById("set-detail");
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) {
    el.innerHTML = '<div class="empty"><div class="empty-icon">\u266A</div>Select or create a setlist</div>';
    return;
  }
  const items = sl.items || [];
  const playCount = resolvePlayableSongs(sl).length;
  const hasSections = items.some((it) => it.type === "section");
  if (selectedItemIdx !== null && (selectedItemIdx < 0 || selectedItemIdx >= items.length)) selectedItemIdx = null;
  let collapsed = false, nested = false, shownCount = 0, songNum = 0;
  const rowsHtml = !items.length ? '<div class="empty" style="padding:20px">No songs yet</div>' : items.map((it, i) => {
    if (it.type === "section") {
      collapsed = !!it.collapsed;
      nested = true;
      return sectionBlock(it, i, items.length, items);
    }
    if (it.type === "section-end") {
      collapsed = false;
      nested = false;
      return "";
    }
    const s = resolveItemSong(it);
    const num = s ? ++songNum : null;
    if (collapsed) return "";
    if (s && slCrdFilter !== "all" && slCrdFilter === "with" !== !!s.crd) return "";
    if (s) shownCount++;
    return slRow(it, i, items.length, nested, num, items);
  }).join("");
  const filteredEmpty = items.length > 0 && slCrdFilter !== "all" && shownCount === 0;
  const dateSuffix = sl.type === "live" ? ' <span style="color:var(--text-dim);font-size:0.75rem;font-weight:400">\xB7 <span class="set-kind">'.concat(liveKindLabel(sl), "</span>").concat(sl.date ? " \xB7 " + formatSetDate(sl.date) : "", "</span>") : "";
  el.innerHTML = '\n    <div class="set-detail-header">\n      <h2>'.concat(safeImg(sl.img) ? '<img class="set-thumb hdr" src="'.concat(safeImg(sl.img), '" alt="">') : "").concat(esc(sl.name)).concat(dateSuffix, ' <span style="color:var(--text-dim);font-size:0.75rem;font-weight:400"><span>').concat(playCount, " songs</span>").concat(playCount ? ' <span class="set-dur" title="Estimated total duration (a song with no time counts as '.concat(durFmt(DUR_DEFAULT), ')">\xB7 \u23F1 ').concat(durFmt(resolvePlayableSongs(sl).reduce((a, s) => a + durOf(s), 0)), "</span>") : "", '</span></h2>\n      <div style="display:flex;gap:6px;flex-wrap:wrap">\n        <select class="profile-select" id="sl-crd-select" onchange="setSlCrdFilter(this.value)" title="Filter this view by chord sheet \u2014 doesn\'t change the setlist">\n          <option value="all"     ').concat(slCrdFilter === "all" ? "selected" : "", '>Any chords</option>\n          <option value="with"    ').concat(slCrdFilter === "with" ? "selected" : "", '>\u{1F3B8} Has chords</option>\n          <option value="without" ').concat(slCrdFilter === "without" ? "selected" : "", '>No chords</option>\n        </select>\n        <button class="btn btn-secondary btn-sm" onclick="openPrintModal(\'setlist\')" title="Print setlist">\u2399 Print</button>\n        ').concat(hasSections ? '\n        <button class="btn btn-secondary btn-sm" onclick="expandAllSections(true)">\u2922 Expand all</button>\n        <button class="btn btn-secondary btn-sm" onclick="expandAllSections(false)">\u2921 Collapse all</button>' : "", '\n        <button class="btn btn-secondary btn-sm" onclick="openAddSectionModal()">+ Add Section</button>\n        <button class="btn btn-primary   btn-sm" onclick="openAddSongsModal()">+ Add Songs</button>\n      </div>\n    </div>\n    <div id="sl-list">').concat(rowsHtml, "</div>\n    ").concat(filteredEmpty ? '<div class="empty" style="padding:20px">No songs match this filter</div>' : "");
  initDrag();
}
function sectionSongCount(items, idx) {
  let n = 0;
  for (let j = idx + 1; j < items.length; j++) {
    if (items[j].type === "section" || items[j].type === "section-end") break;
    if (resolveItemSong(items[j])) n++;
  }
  return n;
}
function sectionBlockEnd(items, idx) {
  let end = idx + 1;
  while (end < items.length && items[end].type !== "section" && items[end].type !== "section-end") end++;
  if (end < items.length && items[end].type === "section-end") end++;
  return end;
}
function slBlockLen(items, idx) {
  return items[idx].type === "section" ? sectionBlockEnd(items, idx) - idx : 1;
}
function collapsedBefore(items, pos) {
  let collapsed = false;
  for (let j = 0; j < pos; j++) {
    if (items[j].type === "section") collapsed = !!(items[j].collapsed || items[j].reqs);
    else if (items[j].type === "section-end") collapsed = false;
  }
  return collapsed;
}
function sectionStartFor(items, endIdx) {
  for (let j = endIdx - 1; j >= 0; j--) {
    if (items[j].type === "section") return j;
    if (items[j].type === "section-end") return null;
  }
  return null;
}
function nestedBefore(items, pos) {
  let nested = false;
  for (let j = 0; j < pos; j++) {
    if (items[j].type === "section") nested = true;
    else if (items[j].type === "section-end") nested = false;
  }
  return nested;
}
function moveBlockTo(items, fromIdx, blockLen, toIdx) {
  const block = items.splice(fromIdx, blockLen);
  const insertAt = toIdx > fromIdx ? toIdx - blockLen : toIdx;
  items.splice(insertAt, 0, ...block);
}
function expandAllSections(state) {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  (sl.items || []).forEach((it) => {
    if (it.type === "section") it.collapsed = !state;
  });
  save();
  renderSetDetail();
}
function altRow(item, i) {
  const inactiveId = item.useAlt ? item.songId : item.altSongId;
  const inactive = db.songs.find((s) => s.id === inactiveId);
  if (!inactive) return "";
  return '<div class="sl-alt">\n    <button class="sl-alt-swap" onclick="event.stopPropagation();toggleAltUse('.concat(i, ')" title="Swap to ').concat(esc(inactive.title), '">\u21C4</button>\n    <span>alt: ').concat(esc(inactive.title), '</span>\n    <button class="sl-alt-clear" onclick="event.stopPropagation();clearAlt(').concat(i, ')" title="Remove alternate">\u2715</button>\n  </div>');
}
function slRow(item, i, total, nested, num, items) {
  const s = resolveItemSong(item);
  if (!s) return "";
  if (slEditSongId === s.id) return slEditRow(s, i, nested);
  const titleEl = songTitleLink(s, { cls: "sl-title", plainTag: "span", crdStop: true, ugOnclick: "event.stopPropagation()", from: "set", at: num - 1 });
  const badges = kchBadges(s);
  const altHtml = item.altSongId ? altRow(item, i) : '<button class="sl-alt-add" onclick="event.stopPropagation();openAltModal('.concat(i, ')">+ alternate</button>');
  const selected = i === selectedItemIdx;
  const secBtn = nested ? '<button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSection('.concat(i, ',-1)" title="Take this song and the ones after it out of the section">\u2190</button>') : sectionJustAbove(items, i) !== null ? '<button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSection('.concat(i, ',1)" title="Put this song and the ones after it into the section above">\u2192</button>') : "";
  return '<div class="sl-row drag-item'.concat(nested ? " sl-nested" : "").concat(selected ? " selected" : "").concat(s.tryOut ? " sl-tryout" : "").concat(s.hidden ? " sl-hidden" : "", '" data-idx="').concat(i, '" onclick="selectItem(').concat(i, ')" title="Click to select \u2014 new songs and sections are inserted right after the selected item">\n    <span class="drag-handle">\u283F</span>\n    <span class="sl-num">').concat(num, '.</span>\n    <div class="sl-info">\n      <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">\n        ').concat(titleEl, "\n        ").concat(badges ? '<div class="kch-wrap" style="margin-top:0">'.concat(badges, "</div>") : "", "\n        ").concat(altHtml, '\n      </div>\n      <div class="sl-meta">').concat(esc(songTagsText(s)), '</div>\n    </div>\n    <div class="sl-btns">\n      ').concat(secBtn, '\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();startSlEdit(').concat(jsq(s.id), ')" title="Edit song">\u270E</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSong(').concat(i, ',-1)" ').concat(i === 0 ? "disabled" : "", ' title="Up">\u2191</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSong(').concat(i, ',1)" ').concat(i === total - 1 && !nested ? "disabled" : "", ' title="').concat(i === total - 1 && nested ? "Leave section (already last)" : "Down", '">\u2193</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSongTo(').concat(i, ')" title="Go to position #">#</button>\n      <button class="btn btn-danger btn-sm btn-icon" onclick="event.stopPropagation();removeSlItem(').concat(i, ')" title="Remove from setlist">\u2715</button>\n    </div>\n  </div>');
}
function slEditRow(s, i, nested) {
  const k = 'onkeydown="handleSlEditKey(event,'.concat(jsq(s.id), ')"');
  return '<div class="sl-edit-row'.concat(nested ? " sl-nested" : "", '" data-idx="').concat(i, '">\n    <div class="sl-edit-top">\n      <input class="inline-fi" id="sl-ie-title" value="').concat(esc(s.title), '" placeholder="Title" ').concat(k, '>\n      <div class="row-actions">\n        <button class="btn btn-primary   btn-sm btn-icon" onclick="saveSlEdit(').concat(jsq(s.id), ')" title="Save">\u2713</button>\n        <button class="btn btn-secondary btn-sm btn-icon" onclick="cancelSlEdit()"        title="Cancel">\u2715</button>\n      </div>\n    </div>\n    <div class="inline-kch-row">\n      <label class="ie-lbl">Original<input class="inline-fi inline-sm" id="sl-ie-orig" value="').concat(esc(s.origKey || ""), '" onchange="formOrigChanged(\'sl-ie-\')" placeholder="A" title="The key the song was originally recorded in. The chord sheet is saved in this key" ').concat(k, '></label>\n      <label class="ie-lbl">Band key<input class="inline-fi inline-sm" id="sl-ie-key" value="').concat(esc(s.key || ""), '" placeholder="G" title="The band key: the key this band plays the song in (the sounding key). The capo and the half-step tuning give the shapes you play" oninput="formPlayHint(\'sl-ie-\')" ').concat(k, '></label>\n      <label class="ie-lbl">').concat(capoWord(), '<input class="inline-fi inline-sm" id="sl-ie-capo" value="').concat(esc(s.capo || ""), '" placeholder="0" oninput="formPlayHint(\'sl-ie-\')" ').concat(k, '></label>\n      <span class="form-play-hint" id="sl-ie-play">').concat(esc(playHintText(s.key, s.capo)), '</span>\n      <label class="ie-lyr ie-harp cb" title="Harp: its key is the band key, or the relative major for a minor key"><input type="checkbox" id="sl-ie-harp" ').concat(s.harp ? "checked" : "", '><span class="cb-on">Harp</span><span class="cb-off">No harp</span></label>\n        <label class="ie-lyr cb" title="Lyrics only: the chord reader shows the words without chords"><input type="checkbox" id="sl-ie-lyrics" ').concat(s.lyricsOnly ? "checked" : "", '><span class="cb-on">\u{1F3A4} Lyrics only</span><span class="cb-off">\u{1F3B8} Chords</span></label>\n    </div>\n    <div class="ie-checks">\n      <label class="cb"><input type="checkbox" id="sl-ie-tryout" ').concat(s.tryOut ? "" : "checked", '><span class="cb-on">\u2713 Ready</span><span class="cb-off">Not ready</span></label>\n    </div>\n    <label class="ie-lbl ie-at">Artist<input class="inline-fi" id="sl-ie-artist" value="').concat(esc(s.artist || ""), '" placeholder="Artist" autocomplete="off" ').concat(k, '></label>\n    <label class="ie-lbl ie-at">Tags<input class="inline-fi" id="sl-ie-tags" value="').concat(esc(s.tags || ""), '" placeholder="Tags" autocomplete="off" ').concat(k, '></label>\n    <div>\n      <label class="crd-edit-label">Chord Sheet (CRD) \u2014 if filled in, this song opens in-app <span class="crd-btns"><button type="button" class="crd-expand-btn" onclick="guessLyricsInto(\'sl-ie-crd\')" title="Look the lyrics up on the web (LRCLIB)">\u{1F50D} Lyrics</button><button type="button" class="crd-expand-btn" onclick="findOnUG(\'sl-ie-crd\')" title="Open the chords search for this song: copy the chords there, then tap \u{1F4CB} Paste">\u{1F3B8} Find chords</button><button type="button" class="crd-expand-btn" onclick="pasteCrdInto(\'sl-ie-crd\')" title="Paste chords copied from the chords app (or anywhere)">\u{1F4CB} Paste</button><button type="button" class="crd-expand-btn" onclick="openCrdEditor(\'sl-ie-crd\')" title="Open full-page editor">\u2922 Full editor</button>').concat(trFormBtn("sl-ie-", s), '</span></label>\n      <textarea class="inline-fi" id="sl-ie-crd" rows="8" data-key="').concat(esc(sheetKeyFor(s)), '" placeholder="Paste or type a chord/lyric sheet\u2026">').concat(esc(sheetTextFor(s)), "</textarea>\n    </div>\n  </div>");
}
function handleSlEditKey(e, id) {
  if (e.key === "Enter") saveSlEdit(id);
  if (e.key === "Escape") cancelSlEdit();
}
function startSlEdit(id) {
  slEditSongId = id;
  renderSetDetail();
  setTimeout(() => {
    var _a2;
    return (_a2 = document.getElementById("sl-ie-title")) == null ? void 0 : _a2.focus();
  }, 0);
}
function saveSlEdit(id) {
  var _a2, _b2, _c2, _d, _e, _f, _g, _h, _i, _j;
  const s = db.songs.find((x) => x.id === id);
  if (!s) return;
  const title = (_a2 = document.getElementById("sl-ie-title")) == null ? void 0 : _a2.value.trim();
  if (!title) {
    toast("Title is required");
    return;
  }
  s.title = title;
  s.artist = tagList((_b2 = document.getElementById("sl-ie-artist")) == null ? void 0 : _b2.value).join(", ");
  s.tags = tagList((_c2 = document.getElementById("sl-ie-tags")) == null ? void 0 : _c2.value).join(", ");
  songSplit(s);
  s.harp = harpValue(!!((_d = document.getElementById("sl-ie-harp")) == null ? void 0 : _d.checked), s.key, s.harp);
  s.origKey = ((_e = document.getElementById("sl-ie-orig")) == null ? void 0 : _e.value.trim()) || "";
  saveBandKeyCapo(
    s,
    (_f = document.getElementById("sl-ie-key")) == null ? void 0 : _f.value,
    (_g = document.getElementById("sl-ie-capo")) == null ? void 0 : _g.value,
    ((_h = document.getElementById("sl-ie-crd")) == null ? void 0 : _h.value) || "",
    formSheetKey("sl-ie-")
  );
  s.tryOut = !((_i = document.getElementById("sl-ie-tryout")) == null ? void 0 : _i.checked);
  s.lyricsOnly = !!((_j = document.getElementById("sl-ie-lyrics")) == null ? void 0 : _j.checked);
  trCopy(s, { tr: trFormGet("sl-ie-") });
  slEditSongId = null;
  save();
  renderAll();
  toast("Song updated");
}
function cancelSlEdit() {
  slEditSongId = null;
  renderSetDetail();
}
function sectionBlock(item, i, total, items) {
  const count = sectionSongCount(items, i);
  const selected = i === selectedItemIdx;
  const blockEnd = sectionBlockEnd(items, i);
  return '<div class="section-block drag-item'.concat(selected ? " selected" : "", '" data-idx="').concat(i, '" onclick="selectItem(').concat(i, ')" title="Click to select \u2014 new songs and sections are inserted right after the selected item">\n    <span class="drag-handle">\u283F</span>\n    <button class="section-collapse"').concat(item.reqs ? ' style="visibility:hidden"' : "", ' onclick="event.stopPropagation();toggleSectionCollapsed(').concat(i, ')" title="').concat(item.collapsed ? "Expand" : "Collapse", '">').concat(item.collapsed ? "\u25B8" : "\u25BE", '</button>\n    <span class="section-name">').concat(esc(item.name || "Section")).concat(sectionText(item) ? '<div class="section-text no-tr" onclick="event.stopPropagation();renameSection('.concat(i, ')">\u{1F4DD} ').concat(esc(sectionText(item)), "</div>") : "", "</span>\n    ").concat(item.reqs ? '<span class="section-badge" title="While a live runs, lists the requests waiting that aren\'t in the setlist">\u{1F64B} Requests</span>' : "", "\n    ").concat(item.encore ? '<span class="section-badge" title="Songs to pick from at the end; if requested they count as not planned">\u2728 Encore</span>' : "", "\n    ").concat(item.reqs && !count ? "" : '<span class="section-badge">'.concat(count, " song").concat(count !== 1 ? "s" : "", "</span>"), '\n    <div class="sl-btns">\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();renameSection(').concat(i, ')" title="Edit section">\u270E</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSong(').concat(i, ',-1)" ').concat(i === 0 ? "disabled" : "", ' title="Up">\u2191</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation();moveSlSong(').concat(i, ',1)" ').concat(blockEnd >= total ? "disabled" : "", ' title="Down">\u2193</button>\n      <button class="btn btn-danger btn-sm btn-icon" onclick="event.stopPropagation();removeSlItem(').concat(i, ')" title="Remove section heading (songs stay, and join the section above)">\u2715</button>\n    </div>\n  </div>');
}
function reindexSelection(items, selectedItem) {
  selectedItemIdx = selectedItem ? items.indexOf(selectedItem) : null;
}
function doMove(items, idx, len, toIdx) {
  const selectedItem = selectedItemIdx !== null ? items[selectedItemIdx] : null;
  moveBlockTo(items, idx, len, toIdx);
  reindexSelection(items, selectedItem);
  save();
  renderSetDetail();
}
function sectionOut(items, idx) {
  let n = 0, end = null, open = true;
  for (let j = idx; j < items.length && items[j].type !== "section"; j++) {
    if (items[j].type === "section-end") {
      end = end || items[j];
      open = false;
      items.splice(j--, 1);
    } else if (open && resolveItemSong(items[j])) n++;
  }
  items.splice(idx, 0, end || { type: "section-end" });
  return n;
}
function sectionJustAbove(items, idx) {
  let closed = false, songs = false;
  for (let j = idx - 1; j >= 0; j--) {
    if (items[j].type === "section") return closed && !items[j].reqs ? j : null;
    if (items[j].type === "section-end") {
      if (songs) return null;
      closed = true;
    } else if (resolveItemSong(items[j])) {
      if (!closed) return null;
      songs = true;
    }
  }
  return null;
}
function sectionIn(items, idx) {
  const at = sectionJustAbove(items, idx);
  if (at === null) return 0;
  items[at].collapsed = false;
  let n = 0, out = false;
  for (let j = at + 1; j < items.length && items[j].type !== "section"; j++) {
    if (items[j].type === "section-end") {
      out = true;
      items.splice(j--, 1);
    } else if (out && resolveItemSong(items[j])) n++;
  }
  return n;
}
function moveSlSection(idx, dir) {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const items = sl.items, selectedItem = selectedItemIdx !== null ? items[selectedItemIdx] : null;
  const n = dir < 0 ? sectionOut(items, idx) : sectionIn(items, idx);
  if (!n) return;
  reindexSelection(items, selectedItem);
  save();
  renderSetDetail();
  const songs = "".concat(n, " song").concat(n !== 1 ? "s" : "");
  toast(dir < 0 ? "".concat(songs, " out of the section") : "".concat(songs, " into the section"));
}
function moveSlSongTo(idx) {
  var _a2, _b2;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const items = sl.items;
  if (((_a2 = items[idx]) == null ? void 0 : _a2.type) !== "song") return;
  const songIdx = items.map((it, j) => it.type === "song" ? j : -1).filter((j) => j >= 0);
  const count = songIdx.length, cur = songIdx.indexOf(idx) + 1;
  const ans = prompt("Move to position (1\u2013".concat(count, ", now #").concat(cur, "):"), "");
  if (ans === null || !ans.trim()) return;
  const n = parseInt(ans, 10);
  if (!(n >= 1 && n <= count)) {
    toast("Enter a number from 1 to ".concat(count));
    return;
  }
  if (n === cur) return;
  const selectedItem = selectedItemIdx !== null ? items[selectedItemIdx] : null;
  const [moved] = items.splice(idx, 1);
  const rest = items.map((it, j) => it.type === "song" ? j : -1).filter((j) => j >= 0);
  let at;
  if (n - 1 < rest.length) at = rest[n - 1];
  else {
    at = rest[rest.length - 1] + 1;
    while (((_b2 = items[at]) == null ? void 0 : _b2.type) === "section-end") at++;
  }
  items.splice(at, 0, moved);
  for (let j = at - 1; j >= 0; j--) {
    if (items[j].type === "section-end") break;
    if (items[j].type === "section") {
      items[j].collapsed = false;
      break;
    }
  }
  reindexSelection(items, selectedItem);
  save();
  renderSetDetail();
  toast("Moved to #".concat(n));
}
function moveSlSong(idx, dir) {
  var _a2;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const items = sl.items;
  const len = slBlockLen(items, idx);
  if (dir < 0) {
    if (idx === 0) return;
    if (len > 1) {
      return doMove(items, idx, len, idx - 1);
    }
    const toIdx = items[idx - 1].type === "section-end" && collapsedBefore(items, idx - 1) ? (_a2 = sectionStartFor(items, idx - 1)) != null ? _a2 : idx - 1 : idx - 1;
    return doMove(items, idx, 1, toIdx);
  }
  if (len > 1) {
    if (idx + len >= items.length) return;
    const neighborLen = slBlockLen(items, idx + len);
    return doMove(items, idx, len, idx + len + neighborLen);
  }
  const next = items[idx + 1];
  const nested = nestedBefore(items, idx);
  if (nested && (!next || next.type === "section")) return moveSlSection(idx, -1);
  if (!next) return;
  if (next.type === "section") {
    return doMove(items, idx, 1, next.collapsed || next.reqs ? sectionBlockEnd(items, idx + 1) : idx + 2);
  }
  return doMove(items, idx, 1, idx + 2);
}
function removeSlItem(idx) {
  var _a2;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const it = sl.items[idx];
  if (!it) return;
  const label = it.type === "section" ? 'the section "'.concat(it.name || "", '" (its songs stay)') : '"'.concat(((_a2 = resolveItemSong(it)) == null ? void 0 : _a2.title) || "this song", '" from this setlist');
  if (!confirm("Remove ".concat(label, "?"))) return;
  sl.items.splice(idx, 1);
  if (selectedItemIdx !== null) {
    if (selectedItemIdx === idx) selectedItemIdx = null;
    else if (selectedItemIdx > idx) selectedItemIdx--;
  }
  save();
  renderSetDetail();
}
function toggleAltUse(idx) {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const item = sl.items[idx];
  if (!item || !item.altSongId) return;
  item.useAlt = !item.useAlt;
  save();
  renderSetDetail();
}
function clearAlt(idx) {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const item = sl.items[idx];
  if (!item) return;
  if (!confirm("Remove the alternate song from this slot?")) return;
  delete item.altSongId;
  delete item.useAlt;
  save();
  renderSetDetail();
}
let altItemIdx = null;
function openAltModal(idx) {
  altItemIdx = idx;
  document.getElementById("alt-hide-existing").checked = true;
  document.getElementById("alt-hide-tryout").checked = false;
  renderAltPickList("");
  openModal("alt-modal");
}
function renderAltPickList(q) {
  var _a2, _b2;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const item = sl.items[altItemIdx];
  if (!item) return;
  const have = setlistSongIds(sl);
  const hideExisting = ((_a2 = document.getElementById("alt-hide-existing")) == null ? void 0 : _a2.checked) !== false;
  const hideTryout = !!((_b2 = document.getElementById("alt-hide-tryout")) == null ? void 0 : _b2.checked);
  const ql = q.toLowerCase();
  const list = db.songs.filter((s) => !s.hidden && !(s.mine && !sl.mine) && s.id !== item.songId && (!hideExisting || !have.has(s.id) || s.id === item.altSongId) && !(hideTryout && s.tryOut) && (!ql || s.title.toLowerCase().includes(ql) || songTagsText(s).toLowerCase().includes(ql)));
  const el = document.getElementById("alt-pick-list");
  if (!list.length) {
    el.innerHTML = '<div class="empty" style="padding:16px">No songs</div>';
    return;
  }
  el.innerHTML = list.map((s) => {
    const already = have.has(s.id) && s.id !== item.altSongId;
    return '\n    <label class="song-pick-item">\n      <input type="radio" name="alt-pick" value="'.concat(s.id, '" ').concat(item.altSongId === s.id ? "checked" : "", '>\n      <div>\n        <div class="pick-title').concat(s.tryOut ? "" : " song-ready", '">').concat(esc(s.title)).concat(already ? ' <span class="kch">\u2713 In setlist</span>' : "", '</div>\n        <div class="pick-sub">').concat(esc(songTagsText(s))).concat(s.key ? " \xB7 " + esc(s.key) : "", "</div>\n      </div>\n    </label>");
  }).join("");
}
function confirmAltPick() {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const item = sl.items[altItemIdx];
  if (!item) return;
  const checked = document.querySelector("#alt-pick-list input:checked");
  if (!checked) {
    toast("Pick a song");
    return;
  }
  item.altSongId = checked.value;
  item.useAlt = false;
  save();
  renderSetDetail();
  closeModal("alt-modal");
  toast("Alternate set");
}
let editSectionIdx = null;
function openAddSectionModal() {
  openSectionModal(null);
}
function renameSection(idx) {
  openSectionModal(idx);
}
function openSectionModal(idx) {
  editSectionIdx = typeof idx === "number" ? idx : null;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const existing = editSectionIdx !== null ? sl.items[editSectionIdx] : null;
  document.getElementById("section-modal-title").textContent = existing ? "Edit Section" : "Add Section";
  document.getElementById("f-section-name").value = (existing == null ? void 0 : existing.name) || "";
  document.getElementById("f-section-text").value = (existing == null ? void 0 : existing.text) || "";
  const kind = (existing == null ? void 0 : existing.reqs) ? "reqs" : (existing == null ? void 0 : existing.encore) ? "encore" : "";
  document.getElementById("f-section-kind").value = kind;
  sectionKindSet(kind);
  openModal("section-modal");
  document.getElementById("f-section-name").focus();
}
const SECTION_KINDS = {
  reqs: { name: "Requests", hint: "While a live runs, the Live tab lists here the requests and messages still waiting that aren't in the setlist. Going to the next song opens it, if any are waiting. It can't hold songs." },
  encore: { name: "Encore", hint: "Songs to pick from at the end. If someone requests one, it shows with the requests like a song outside the setlist, so you can play it earlier. Going to the next song opens the Live tab here, to choose." }
};
function sectionKindSet(kind) {
  const k = SECTION_KINDS[kind], n = document.getElementById("f-section-name"), v = n.value.trim();
  const hint = document.getElementById("f-section-kind-hint");
  document.getElementById("f-section-text-row").style.display = k ? "none" : "";
  hint.textContent = k ? k.hint : "";
  hint.style.display = k ? "" : "none";
  if (k && (!v || Object.values(SECTION_KINDS).some((x) => v === x.name || v === tr(x.name)))) n.value = tr(k.name);
}
function sectionReqsClose(items) {
  for (let k = 0; k < items.length - 1; k++)
    if (items[k].type === "section" && items[k].reqs && items[k + 1].type !== "section" && items[k + 1].type !== "section-end") sectionOut(items, k + 1);
}
function saveSection() {
  const kind = document.getElementById("f-section-kind").value;
  const name = document.getElementById("f-section-name").value.trim();
  const text = document.getElementById("f-section-text").value.trim();
  if (!name) {
    toast("Name is required");
    return;
  }
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  sl.items = sl.items || [];
  if (editSectionIdx !== null) {
    const item = sl.items[editSectionIdx];
    if (item) {
      item.name = name;
      delete item.reqs;
      delete item.encore;
      if (kind) item[kind] = true;
      else if (text) item.text = text;
      else delete item.text;
    }
  } else {
    const newItem = { type: "section", name, collapsed: false, ...kind ? { [kind]: true } : text ? { text } : {} };
    if (selectedItemIdx !== null && selectedItemIdx < sl.items.length) {
      const insertAt = selectedItemIdx + 1;
      const next = sl.items[insertAt];
      const needsEnd = next && next.type !== "section" && next.type !== "section-end";
      sl.items.splice(insertAt, 0, newItem);
      if (needsEnd) sl.items.splice(insertAt + 1, 0, { type: "section-end" });
    } else {
      sl.items.push(newItem);
    }
  }
  save();
  renderSetDetail();
  closeModal("section-modal");
  toast(editSectionIdx !== null ? "Section saved" : "Section added");
}
function toggleSectionCollapsed(idx) {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const item = sl.items[idx];
  if (!item || item.type !== "section") return;
  item.collapsed = !item.collapsed;
  save();
  renderSetDetail();
}
function initDrag() {
  const list = document.getElementById("sl-list");
  if (!list) return;
  list.querySelectorAll(".drag-handle").forEach((handle) => {
    handle.addEventListener("pointerdown", startSlDrag);
  });
}
function startSlDrag(e) {
  if (slDrag) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const row = e.currentTarget.closest(".drag-item");
  if (!row) return;
  const list = document.getElementById("sl-list");
  if (!list) return;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const items = sl.items;
  const fromIdx = +row.dataset.idx;
  const blockLen = slBlockLen(items, fromIdx);
  e.preventDefault();
  const rows = Array.from(list.querySelectorAll(".drag-item"));
  slDrag = { fromIdx, blockLen, rows, items, dropIdx: null, pointerId: e.pointerId };
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
  }
  rows.forEach((r) => {
    const di = +r.dataset.idx;
    if (di >= fromIdx && di < fromIdx + blockLen) r.classList.add("dragging");
  });
  document.addEventListener("pointermove", onSlDragMove);
  document.addEventListener("pointerup", endSlDrag);
  document.addEventListener("pointercancel", cancelSlDrag);
}
function onSlDragMove(e) {
  if (!slDrag || e.pointerId !== slDrag.pointerId) return;
  e.preventDefault();
  const { fromIdx, blockLen, rows, items } = slDrag;
  rows.forEach((r) => r.classList.remove("drag-over"));
  let dropIdx = null;
  for (const r of rows) {
    const di = +r.dataset.idx;
    if (di >= fromIdx && di < fromIdx + blockLen) continue;
    const rect = r.getBoundingClientRect();
    if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
      const before = e.clientY < rect.top + rect.height / 2;
      const targetItem = items[di];
      if (!before && targetItem.type === "section" && (blockLen > 1 || targetItem.collapsed || targetItem.reqs)) {
        dropIdx = sectionBlockEnd(items, di);
      } else {
        dropIdx = di + (before ? 0 : 1);
      }
      r.classList.add("drag-over");
      break;
    }
  }
  if (dropIdx === null && rows.length) {
    const firstTop = rows[0].getBoundingClientRect().top;
    dropIdx = e.clientY < firstTop ? 0 : +rows[rows.length - 1].dataset.idx + 1;
  }
  if (dropIdx !== null && dropIdx > fromIdx && dropIdx < fromIdx + blockLen) dropIdx = fromIdx;
  slDrag.dropIdx = dropIdx;
}
function endSlDrag(e) {
  if (!slDrag || e.pointerId !== slDrag.pointerId) return;
  const { fromIdx, blockLen, dropIdx } = slDrag;
  cleanupSlDrag();
  if (dropIdx === null || dropIdx === fromIdx || dropIdx === fromIdx + blockLen) return;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  const items = sl.items;
  const selectedItem = selectedItemIdx !== null ? items[selectedItemIdx] : null;
  moveBlockTo(items, fromIdx, blockLen, dropIdx);
  reindexSelection(items, selectedItem);
  save();
  renderSetDetail();
}
function cancelSlDrag() {
  cleanupSlDrag();
}
function cleanupSlDrag() {
  if (!slDrag) return;
  slDrag.rows.forEach((r) => r.classList.remove("dragging", "drag-over"));
  document.removeEventListener("pointermove", onSlDragMove);
  document.removeEventListener("pointerup", endSlDrag);
  document.removeEventListener("pointercancel", cancelSlDrag);
  slDrag = null;
}
function toggleSetLiveField() {
  const live = document.getElementById("f-set-live").checked;
  document.getElementById("f-set-date-row").style.display = live ? "" : "none";
  document.getElementById("f-set-kind-row").style.display = live ? "" : "none";
}
const SET_IMG_MAX = 160, SET_IMG_BYTES = 9e3;
let editSetImg = "";
function renderSetImgField() {
  document.getElementById("f-set-img-field").innerHTML = "\n    ".concat(safeImg(editSetImg) ? '<img class="set-thumb big" src="'.concat(safeImg(editSetImg), '" alt="">') : "", '\n    <label class="btn btn-secondary btn-sm">\u{1F5BC} ').concat(editSetImg ? "Change image" : "Add image", '<input type="file" accept="image/*" hidden onchange="pickSetImg(this)"></label>\n    ').concat(editSetImg ? '<button class="btn btn-secondary btn-sm" onclick="removeSetImg()">\u2715 Remove</button>' : "");
}
async function pickSetImg(input) {
  var _a2;
  const f = (_a2 = input.files) == null ? void 0 : _a2[0];
  input.value = "";
  if (!f) return;
  try {
    editSetImg = await liveShrinkImage(f, SET_IMG_MAX, SET_IMG_BYTES);
  } catch (e) {
    toast("Image failed: " + e.message, 4500);
    return;
  }
  renderSetImgField();
}
function removeSetImg() {
  if (!confirm("Remove this setlist's image? (It goes once you tap Save.)")) return;
  editSetImg = "";
  renderSetImgField();
}
function openSetlistModal(id) {
  editSetId = id || null;
  const sl = id ? db.setlists.find((s) => s.id === id) : null;
  document.getElementById("setlist-modal-title").textContent = id ? "Edit Setlist" : "New Setlist";
  document.getElementById("f-set-dup").style.display = id ? "" : "none";
  document.getElementById("f-set-name").value = (sl == null ? void 0 : sl.name) || "";
  document.getElementById("f-set-live").checked = (sl == null ? void 0 : sl.type) === "live";
  document.getElementById("f-set-date").value = (sl == null ? void 0 : sl.date) || "";
  document.getElementById("f-set-kind").value = liveKindOf(sl);
  const mineCb = document.getElementById("f-set-mine");
  mineCb.checked = sl ? !!sl.mine : !iAmLead();
  mineCb.disabled = !!sl;
  editSetImg = (sl == null ? void 0 : sl.img) || "";
  renderSetImgField();
  toggleSetLiveField();
  openModal("setlist-modal");
  document.getElementById("f-set-name").focus();
}
function saveSetlist() {
  const live = document.getElementById("f-set-live").checked;
  const date = document.getElementById("f-set-date").value;
  const kind = document.getElementById("f-set-kind").value;
  const name = document.getElementById("f-set-name").value.trim();
  if (!name) {
    toast("Name is required");
    return;
  }
  if (live && !date) {
    toast("Enter a date");
    return;
  }
  const setExtras = (sl) => {
    delete sl.place;
    if (editSetImg) sl.img = editSetImg;
    else delete sl.img;
  };
  const type = live ? "live" : "generic";
  if (editSetId) {
    const sl = db.setlists.find((s) => s.id === editSetId);
    if (sl) {
      sl.name = name;
      sl.type = type;
      if (live) {
        sl.date = date;
        sl.liveType = kind;
      } else {
        delete sl.date;
        delete sl.liveType;
      }
      setExtras(sl);
    }
  } else {
    const sl = { id: uid(), name, type, items: [] };
    if (live) {
      sl.date = date;
      sl.liveType = kind;
    }
    if (document.getElementById("f-set-mine").checked) sl.mine = true;
    setExtras(sl);
    db.setlists.push(sl);
    activeSetId = sl.id;
  }
  save();
  renderSets();
  renderSetDetail();
  closeModal("setlist-modal");
  toast(editSetId ? "Setlist updated" : "Setlist created");
}
const LIVE_REC_KEY = "rep_live_rec" + (PROFILE ? "_" + PROFILE : "") + DATA_NS;
let liveRec = null;
function loadLiveRec() {
  try {
    liveRec = JSON.parse(localStorage.getItem(LIVE_REC_KEY) || "null");
  } catch {
    liveRec = null;
  }
  if (liveRec && !Array.isArray(liveRec.songIds)) liveRec = null;
}
function saveLiveRec() {
  if (liveRec) localStorage.setItem(LIVE_REC_KEY, JSON.stringify(liveRec));
  else localStorage.removeItem(LIVE_REC_KEY);
}
function localDateStr(d = /* @__PURE__ */ new Date()) {
  return "".concat(d.getFullYear(), "-").concat(String(d.getMonth() + 1).padStart(2, "0"), "-").concat(String(d.getDate()).padStart(2, "0"));
}
let liveRecShownOn = null;
function renderLiveRec() {
  const pill = document.getElementById("live-rec-pill");
  renderLiveNow();
  if (liveRecShownOn !== !!liveRec) {
    liveRecShownOn = !!liveRec;
    renderRequestsTab();
  }
  if (!liveRec) {
    pill.classList.add("hidden");
    return;
  }
  const n = liveRec.songIds.length;
  document.getElementById("live-rec-text").textContent = "LIVE \xB7 ".concat(LIVE_KINDS[liveRec.kind] || "Gig", " \xB7 ").concat(n, " song").concat(n === 1 ? "" : "s");
  pill.classList.remove("hidden");
}
function liveRecButton() {
  if (liveRec) stopLiveRec();
  else if (!liveCanRun()) toast("Starting a live is for the band's leads", 3500);
  else openModal("live-start-modal");
}
function startLiveRec(kind) {
  closeModal("live-start-modal");
  liveRec = { kind: LIVE_KINDS[kind] ? kind : "gig", date: localDateStr(), startedAt: Date.now(), songIds: [] };
  saveLiveRec();
  const v = getLiveNow();
  v.hist = [];
  v.log = [];
  v.open = false;
  saveLiveNow(v);
  liveNowLast = void 0;
  liveNowPush();
  (async () => {
    if (liveInfo == null ? void 0 : liveInfo.end) await liveSetEnd(false, true);
    await liveRoundPatch(true);
  })();
  renderLiveRec();
  liveCaptureVenue(false);
  toast("Live started (".concat(LIVE_KINDS[liveRec.kind], ") \u2014 open songs in the chord reader to note them down"), 3500);
}
function liveRecNote(id) {
  if (!liveRec) return;
  if (liveRec.songIds[liveRec.songIds.length - 1] === id) return;
  liveRec.songIds.push(id);
  saveLiveRec();
  renderLiveRec();
}
async function stopLiveRec() {
  if (!liveRec) return;
  const ids = liveRec.songIds.filter((id) => db.songs.some((s) => s.id === id));
  const kindLabel = LIVE_KINDS[liveRec.kind] || "Gig";
  if (!ids.length) {
    if (!confirm("Stop the live? No songs were opened, so nothing will be saved.")) return;
    liveRec = null;
    saveLiveRec();
    liveNowStopped();
    liveRoundPatch(false);
    toast("Live stopped \u2014 nothing recorded");
    return;
  }
  if (!confirm("Stop the live and save its ".concat(ids.length, " song").concat(ids.length === 1 ? "" : "s", " as a ").concat(kindLabel.toLowerCase(), " setlist?"))) return;
  let name = "".concat(kindLabel, " ").concat(formatSetDate(liveRec.date));
  if (db.setlists.some((sl2) => sl2.name === name)) {
    let n = 2;
    while (db.setlists.some((sl2) => sl2.name === "".concat(name, " (").concat(n, ")"))) n++;
    name = "".concat(name, " (").concat(n, ")");
  }
  const sl = {
    id: uid(),
    name,
    type: "live",
    liveType: liveRec.kind,
    date: liveRec.date,
    items: ids.map((songId) => ({ type: "song", songId }))
  };
  const gimg = getLiveImg();
  if (gimg) {
    try {
      sl.img = await liveShrinkImage(gimg, SET_IMG_MAX, SET_IMG_BYTES);
    } catch {
    }
  }
  db.setlists.push(sl);
  activeSetId = sl.id;
  save();
  liveRec = null;
  saveLiveRec();
  liveNowStopped();
  await liveRoundPatch(false);
  renderSets();
  renderSetDetail();
  toast('Saved "'.concat(name, '"'));
  if (liveSignedIn() && livePublished() && !(liveInfo == null ? void 0 : liveInfo.end) && confirm('Switch the audience page to \u{1F319} Fine serata? It says "\xC8 tutto per stasera, grazie!" and lists tonight\'s songs for people to heart and comment on. Requests and Now playing are hidden.'))
    await liveSetEnd(true);
  let snap = null;
  if (liveSignedIn()) {
    try {
      liveVisitsBusy = false;
      await liveLoadVisits();
      await liveLoadLikes();
    } catch {
    }
    snap = liveSnapshotData();
    const q = liveArchiveQueue();
    q.push(snap);
    liveArchiveSave(q);
  }
  if (!confirm('\u21BB Sync "'.concat(name, '" now?\n\nCancel keeps it on this iPad; it goes up with the next \u21BB Sync.'))) {
    if (liveSignedIn()) toast("Not pushed \u2014 make it a past gig any time from the Gigs tab", 4e3);
    return;
  }
  const cfg = await ghReady();
  if (!(cfg && cfg.token && cfg.owner && cfg.repo)) {
    openAccountModal();
    if (liveSignedIn()) toast("Make it a past gig any time from the Past gigs tab", 4e3);
    return;
  }
  await syncNow(false);
  if (liveSignedIn() && confirm('Upload "'.concat(name, '" to the audience page as a past gig now?')))
    livePgEditOpen(null, { set: sl.id, snap: snap == null ? void 0 : snap.file });
}
function duplicateSetlist(id) {
  const src = db.setlists.find((s) => s.id === id);
  if (!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = uid();
  if (!src.mine) delete copy.mine;
  (copy.items || []).forEach((it) => {
    it.iid = uid();
  });
  copy.name = src.name + " (copy)";
  db.setlists.push(copy);
  activeSetId = copy.id;
  save();
  renderSets();
  renderSetDetail();
  toast("Setlist duplicated");
}
function deleteSetlist(id) {
  if (!confirm("Delete this setlist?")) return;
  db.setlists = db.setlists.filter((s) => s.id !== id);
  if (activeSetId === id) activeSetId = null;
  save();
  renderSets();
  renderSetDetail();
  toast("Setlist deleted");
}
function setlistSongIds(sl) {
  const have = /* @__PURE__ */ new Set();
  ((sl == null ? void 0 : sl.items) || []).forEach((it) => {
    if (it.type !== "song") return;
    have.add(it.songId);
    if (it.altSongId) have.add(it.altSongId);
  });
  return have;
}
function openAddSongsModal() {
  document.getElementById("pick-hide-existing").checked = true;
  document.getElementById("pick-hide-tryout").checked = false;
  renderPickArtists();
  renderPickList("");
  openModal("add-songs-modal");
}
function renderPickArtists() {
  const count = /* @__PURE__ */ new Map(), first = /* @__PURE__ */ new Set();
  visibleSongs().forEach((s) => songTagList(s).forEach((t) => {
    count.set(t, (count.get(t) || 0) + 1);
  }));
  visibleSongs().forEach((s) => tagList(s.artist).forEach((t) => first.add(t)));
  const byName = (a, b) => a.localeCompare(b, void 0, { sensitivity: "base" });
  const opts = (arr) => arr.sort(byName).map((t) => '<option value="'.concat(esc(t), '">').concat(esc(t), " (").concat(count.get(t), ")</option>")).join("");
  const artists = [...count.keys()].filter((t) => first.has(t));
  const others = [...count.keys()].filter((t) => !first.has(t));
  const el = document.getElementById("pick-artist");
  el.innerHTML = '<option value="">Artist\u2026</option>' + (artists.length ? '<optgroup label="Artists">'.concat(opts(artists), "</optgroup>") : "") + (others.length ? '<optgroup label="Other tags">'.concat(opts(others), "</optgroup>") : "");
}
function bulkAddSongs(match, what) {
  var _a2;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  sl.items = sl.items || [];
  const have = setlistSongIds(sl);
  const hideTryout = !!((_a2 = document.getElementById("pick-hide-tryout")) == null ? void 0 : _a2.checked);
  const pool = db.songs.filter((s) => !s.hidden && match(s) && !(hideTryout && s.tryOut));
  const add = pool.filter((s) => !have.has(s.id)).sort((a, b) => a.title.localeCompare(b.title, void 0, { sensitivity: "base" }));
  const skipped = pool.length - add.length;
  if (!add.length) {
    toast(pool.length ? "Already in this setlist (".concat(what, ")") : "No songs to add (".concat(what, ")"));
    return;
  }
  if (!confirm("Add ".concat(add.length, " song").concat(add.length !== 1 ? "s" : "", " (").concat(what, ') to "').concat(sl.name, '"?') + (skipped ? "\n".concat(skipped, " already in the setlist will be skipped.") : ""))) return;
  const toAdd = add.map((s) => ({ type: "song", songId: s.id }));
  if (selectedItemIdx !== null && selectedItemIdx < sl.items.length) sl.items.splice(selectedItemIdx + 1, 0, ...toAdd);
  else sl.items.push(...toAdd);
  save();
  renderSetDetail();
  closeModal("add-songs-modal");
  toast("".concat(toAdd.length, " song").concat(toAdd.length !== 1 ? "s" : "", " added") + (skipped ? " \xB7 ".concat(skipped, " already in setlist") : ""));
}
function addAllSongs() {
  bulkAddSongs(() => true, "all songs");
}
function addArtistSongs() {
  const tag = document.getElementById("pick-artist").value;
  if (!tag) {
    toast("Pick an artist first");
    return;
  }
  const tl = tag.toLowerCase();
  bulkAddSongs((s) => songTagList(s).some((t) => t.toLowerCase() === tl), tag);
}
function renderPickList(q) {
  var _a2, _b2;
  const sl = db.setlists.find((s) => s.id === activeSetId);
  const have = setlistSongIds(sl);
  const hideExisting = ((_a2 = document.getElementById("pick-hide-existing")) == null ? void 0 : _a2.checked) !== false;
  const hideTryout = !!((_b2 = document.getElementById("pick-hide-tryout")) == null ? void 0 : _b2.checked);
  const ql = q.toLowerCase();
  const list = db.songs.filter((s) => !s.hidden && !(s.mine && !(sl == null ? void 0 : sl.mine)) && (!hideExisting || !have.has(s.id)) && !(hideTryout && s.tryOut) && (!ql || s.title.toLowerCase().includes(ql) || songTagsText(s).toLowerCase().includes(ql)));
  const el = document.getElementById("pick-list");
  if (!list.length) {
    el.innerHTML = '<div class="empty" style="padding:16px">No songs to add</div>';
    return;
  }
  el.innerHTML = list.map((s) => {
    const already = have.has(s.id);
    return '\n    <label class="song-pick-item">\n      <span class="cb"><input type="checkbox" value="'.concat(s.id, '"><span class="cb-on">\u2713 Add</span><span class="cb-off">Skip</span></span>\n      <div>\n        <div class="pick-title').concat(s.tryOut ? "" : " song-ready", '">').concat(esc(s.title)).concat(already ? ' <span class="kch">\u2713 In setlist</span>' : "", '</div>\n        <div class="pick-sub">').concat(esc(songTagsText(s))).concat(s.key ? " \xB7 " + esc(s.key) : "", "</div>\n      </div>\n    </label>");
  }).join("");
}
function confirmAddSongs() {
  const sl = db.setlists.find((s) => s.id === activeSetId);
  if (!sl) return;
  sl.items = sl.items || [];
  const checked = [...document.querySelectorAll("#pick-list input:checked")];
  const toAdd = checked.map((cb) => ({ type: "song", songId: cb.value }));
  if (selectedItemIdx !== null && selectedItemIdx < sl.items.length) {
    sl.items.splice(selectedItemIdx + 1, 0, ...toAdd);
  } else {
    sl.items.push(...toAdd);
  }
  save();
  renderSetDetail();
  closeModal("add-songs-modal");
  toast("".concat(toAdd.length, " song").concat(toAdd.length !== 1 ? "s" : "", " added"));
}
function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}
function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}
let _printTarget = null;
const PRINT_STANDALONE = navigator.standalone === true || window.matchMedia && matchMedia("(display-mode: standalone)").matches;
const PDF_LIB_URLS = [
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"
];
let _pdfLib = null;
function loadPdfLib() {
  if (window.jspdf) return Promise.resolve();
  if (_pdfLib) return _pdfLib;
  _pdfLib = new Promise((resolve, reject) => {
    const tryUrl = (i) => {
      if (i >= PDF_LIB_URLS.length) {
        _pdfLib = null;
        reject(new Error("PDF library unavailable"));
        return;
      }
      const sc = document.createElement("script");
      sc.src = PDF_LIB_URLS[i];
      sc.onload = () => window.jspdf ? resolve() : tryUrl(i + 1);
      sc.onerror = () => {
        sc.remove();
        tryUrl(i + 1);
      };
      document.head.appendChild(sc);
    };
    tryUrl(0);
  });
  return _pdfLib;
}
function openPrintModal(target) {
  _printTarget = target;
  if (PRINT_STANDALONE) loadPdfLib().catch(() => {
  });
  document.getElementById("print-modal").classList.remove("hidden");
}
function buildPrintSheet(inclCapo, inclHarp) {
  const extrasOf = (s) => {
    const ex = [];
    if (inclCapo && s.capo) ex.push({ text: capoText(s.capo), harp: false });
    if (inclHarp && s.harp) ex.push({ text: harpLabel(s), harp: true });
    return ex;
  };
  const song = (s, num, nested, altSong) => ({ kind: "song", num, title: s.title, key: s.key || "", extras: extrasOf(s), nested, alt: altSong ? altSong.title : "" });
  if (_printTarget === "setlist") {
    const sl = db.setlists.find((x) => x.id === activeSetId);
    if (!sl) return null;
    let num = 0, nested = false;
    const rows = [];
    for (const it of sl.items || []) {
      if (it.type === "section") {
        nested = true;
        rows.push({ kind: "section", name: it.name || "Section" });
        continue;
      }
      if (it.type === "section-end") {
        nested = false;
        continue;
      }
      const s = resolveItemSong(it);
      if (!s) continue;
      const altId = it.altSongId ? it.useAlt ? it.songId : it.altSongId : null;
      const altSong = altId ? db.songs.find((x) => x.id === altId) : null;
      rows.push(song(s, ++num, nested, altSong));
    }
    return { title: sl.name, rows };
  }
  const songs = visibleSongs().sort((a, b) => a.title.localeCompare(b.title));
  return { title: "Songs", rows: songs.map((s, i) => song(s, i + 1, false, null)) };
}
function doPrint() {
  const inclCapo = document.getElementById("print-capo").checked;
  const inclHarp = document.getElementById("print-harp").checked;
  closeModal("print-modal");
  const sheet = buildPrintSheet(inclCapo, inclHarp);
  if (!sheet) return;
  const extraCol = inclCapo || inclHarp;
  if (PRINT_STANDALONE) {
    printViaPdf(sheet, extraCol);
    return;
  }
  const rows = sheet.rows.map((r) => {
    if (r.kind === "section")
      return '<tr class="section-row"><td></td><td colspan="'.concat(extraCol ? 3 : 2, '">').concat(esc(r.name), "</td></tr>");
    const extras = r.extras.map((e) => '<span class="badge'.concat(e.harp ? " harp" : "", '">').concat(esc(e.text), "</span>")).join("");
    const altLine = r.alt ? '<div class="alt-line">alt: '.concat(esc(r.alt), "</div>") : "";
    return '<tr>\n      <td class="num">'.concat(r.num, '</td>\n      <td class="ttl').concat(r.nested ? " indent" : "", '">').concat(esc(r.title)).concat(altLine, '</td>\n      <td class="key">').concat(esc(r.key), "</td>\n      ").concat(extraCol ? '<td class="ext">'.concat(extras, "</td>") : "", "\n    </tr>");
  }).join("");
  const title = sheet.title;
  const area = document.getElementById("print-area");
  area.innerHTML = "<h1>".concat(esc(title), '</h1>\n<table>\n  <thead><tr>\n    <th class="num">#</th><th>Title</th><th>Key</th>\n    ').concat(extraCol ? "<th></th>" : "", "\n  </tr></thead>\n  <tbody>").concat(rows, "</tbody>\n</table>");
  const prevTitle = document.title;
  document.title = title;
  window.addEventListener("afterprint", () => {
    document.title = prevTitle;
  }, { once: true });
  window.print();
}
function buildSheetPdf(sheet, extraCol) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 42, bottom = H - 42;
  const xNum = M + 22, xTitle = M + 34, xExt = W - M - 120;
  const xKey = extraCol ? xExt - 44 : W - M - 40;
  const titleW = xKey - xTitle - 10;
  const clean = (t) => String(t != null ? t : "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").replace(/\s+/g, " ").trim();
  let y = M;
  const header = (first) => {
    if (first) {
      doc.setFont("times", "bold");
      doc.setFontSize(18);
      doc.setTextColor(0);
      doc.text(clean(sheet.title) || "Setlist", M, y + 14);
      y += 24;
      doc.setLineWidth(1.5);
      doc.line(M, y, W - M, y);
      y += 18;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(0);
    doc.text("#", xNum, y, { align: "right" });
    doc.text("TITLE", xTitle, y);
    doc.text("KEY", xKey, y);
    y += 5;
    doc.setLineWidth(0.6);
    doc.line(M, y, W - M, y);
    y += 4;
  };
  const ensure = (h) => {
    if (y + h > bottom) {
      doc.addPage();
      y = M;
      header(false);
    }
  };
  header(true);
  sheet.rows.forEach((r, i) => {
    if (r.kind === "section") {
      ensure(30);
      y += i ? 14 : 4;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(0);
      doc.text(clean(r.name).toUpperCase(), xTitle, y + 10);
      y += 15;
      doc.setLineWidth(0.6);
      doc.line(M, y, W - M, y);
      return;
    }
    const indent = r.nested ? 14 : 0;
    doc.setFont("times", "normal");
    doc.setFontSize(12);
    const lines = doc.splitTextToSize(clean(r.title), titleW - indent);
    const h = 8 + lines.length * 14 + (r.alt ? 11 : 0) + 6;
    ensure(h);
    let ty = y + 18;
    doc.setFont("times", "normal");
    doc.setTextColor(130);
    doc.setFontSize(11);
    doc.text(String(r.num), xNum, ty, { align: "right" });
    doc.setTextColor(0);
    doc.setFontSize(12);
    doc.text(lines, xTitle + indent, ty, { lineHeightFactor: 1.15 });
    doc.setFont("times", "bold");
    doc.text(clean(r.key), xKey, ty);
    if (r.extras.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      let ex = xExt;
      r.extras.forEach((e) => {
        const t = clean(e.text), w = doc.getTextWidth(t) + 10;
        doc.setDrawColor(e.harp ? 102 : 170, e.harp ? 170 : 170, e.harp ? 0 : 170);
        doc.setLineWidth(0.6);
        doc.roundedRect(ex, ty - 9, w, 13, 2, 2);
        doc.setTextColor(e.harp ? 51 : 0, e.harp ? 136 : 0, 0);
        doc.text(t, ex + 5, ty);
        ex += w + 4;
      });
      doc.setDrawColor(0);
      doc.setTextColor(0);
    }
    if (r.alt) {
      doc.setFont("times", "italic");
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text("alt: " + clean(r.alt), xTitle + indent, ty + (lines.length - 1) * 14 + 12);
      doc.setTextColor(0);
    }
    y += h;
    doc.setDrawColor(221);
    doc.setLineWidth(0.5);
    doc.line(M, y, W - M, y);
    doc.setDrawColor(0);
  });
  return doc;
}
function pdfFileName(title) {
  return (String(title).replace(/[\\/:*?"<>|]+/g, "").trim() || "setlist") + ".pdf";
}
function printViaPdf(sheet, extraCol) {
  pdfShareFlow(() => buildSheetPdf(sheet, extraCol), pdfFileName(sheet.title));
}
function pdfShareFlow(makeDoc, fileName) {
  const go = (immediate) => {
    let file;
    try {
      const blob = makeDoc().output("blob");
      file = new File([blob], fileName, { type: "application/pdf" });
    } catch (e) {
      console.error(e);
      toast("Could not make the PDF");
      return;
    }
    if (immediate) sharePdf(file);
    else showPdfReady(file);
  };
  if (window.jspdf) {
    go(true);
    return;
  }
  toast("Preparing PDF\u2026");
  loadPdfLib().then(() => go(false)).catch(() => toast("Could not load the PDF tool \u2014 check the connection"));
}
function sharePdf(file) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: file.name.replace(/\.pdf$/, "") }).catch((e) => {
      if (e && e.name === "AbortError") return;
      showPdfReady(file);
    });
    return;
  }
  const url = URL.createObjectURL(file);
  const w = window.open(url, "_blank");
  if (!w) location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 6e4);
}
let _pdfReadyFile = null;
function showPdfReady(file) {
  _pdfReadyFile = file;
  document.getElementById("pdf-ready-name").textContent = file.name;
  openModal("pdf-ready-modal");
}
function sharePdfReady() {
  closeModal("pdf-ready-modal");
  if (_pdfReadyFile) sharePdf(_pdfReadyFile);
}
document.querySelectorAll(".overlay:not(#crd-editor):not(#hl-editor):not(#tr-modal)").forEach(
  (o) => o.addEventListener("click", (e) => {
    if (e.target === o) o.classList.add("hidden");
  })
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (hlIsOpen()) {
      hlCancel();
      return;
    }
    if (!document.getElementById("crd-editor").classList.contains("hidden")) {
      closeCrdEditor();
      return;
    }
    if (!document.getElementById("tr-modal").classList.contains("hidden")) {
      closeTrans();
      return;
    }
    document.querySelectorAll(".overlay:not(.hidden)").forEach((o) => o.classList.add("hidden"));
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    const m = document.querySelector("meta[name=viewport]");
    m.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no";
  }
});
function normalizeUG(url) {
  if (!url) return "";
  return url.trim().replace(
    /^https?:\/\/(?:[a-z]{2}|www)\.ultimate-guitar\.com/,
    "https://tabs.ultimate-guitar.com"
  );
}
function esc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function jsq(s) {
  return esc(JSON.stringify(String(s != null ? s : "")));
}
function safeHref(u) {
  u = String(u || "").trim();
  return /^https?:\/\//i.test(u) ? esc(u) : "#";
}
function safeImg(u) {
  u = String(u || "");
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u) ? u : "";
}
function uid() {
  var _a2;
  return ((_a2 = crypto == null ? void 0 : crypto.randomUUID) == null ? void 0 : _a2.call(crypto)) || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => (c === "x" ? Math.random() * 16 | 0 : (Math.random() * 16 | 0) & 3 | 8).toString(16));
}
let _tt;
const LANG_KEY = "rep_lang";
let appLang = (() => {
  try {
    return localStorage.getItem(LANG_KEY) === "it" ? "it" : "en";
  } catch {
    return "en";
  }
})();
const I18N_IT = (
  /*I18N-DICT-START*/
  {
    "\u23F1 Time": "\u23F1 Durata",
    "\u{1F3F7} Tags": "\u{1F3F7} Tag",
    "Change tags and artists on many songs: tap songs to select them": "Cambia tag e artisti su tante canzoni: tocca le canzoni per selezionarle",
    "All shown": "Tutte",
    "Select every song in the list below": "Seleziona tutte le canzoni dell'elenco qui sotto",
    "Songs selected: tap to deselect them all": "Canzoni selezionate: tocca per deselezionarle tutte",
    "What to add or remove": "Cosa aggiungere o togliere",
    "Name\u2026": "Nome\u2026",
    "Add it to the selected songs": "Aggiungilo alle canzoni selezionate",
    "\u2212 Remove": "\u2212 Togli",
    "Remove it from the selected songs": "Toglilo dalle canzoni selezionate",
    "\u2630 List": "\u2630 Elenco",
    "Every tag and artist: rename, merge or delete": "Tutti i tag e gli artisti: rinomina, unisci o elimina",
    "\u{1F3F7} Tags and artists": "\u{1F3F7} Tag e artisti",
    "Changes reach every song of this band that has the name, hidden ones too. Renaming to a name already in use merges the two.": "Le modifiche valgono per tutte le canzoni di questa band con quel nome, anche quelle nascoste. Se rinomini con un nome gi\xE0 usato, i due si uniscono.",
    "\u270E Rename": "\u270E Rinomina",
    "Delete from every song": "Elimina da tutte le canzoni",
    "Nothing here": "Niente qui",
    "Save or cancel the song you're editing first": "Prima salva o annulla la canzone che stai modificando",
    "Tap songs to select them first": "Prima tocca le canzoni per selezionarle",
    "Type a name first": "Prima scrivi un nome",
    "None of the selected songs has it": "Nessuna delle canzoni selezionate ce l'ha",
    "The selected songs already have it": "Le canzoni selezionate ce l'hanno gi\xE0",
    "One name only, without commas": "Un solo nome, senza virgole",
    "{#} song{s} changed": "{1} {2:canzone modificata|canzoni modificate}",
    'Remove "{}" from {#} song{s}?': 'Togliere "{1}" da {2} {3:canzone|canzoni}?',
    '"{}" already exists. Merge "{}" into it on {#} song{s}?': '"{1}" esiste gi\xE0. Unirgli "{2}" su {3} {4:canzone|canzoni}?',
    'Delete "{}" from {#} song{s}? The songs stay.': 'Eliminare "{1}" da {2} {3:canzone|canzoni}? Le canzoni restano.',
    "Show or hide each song's duration": "Mostra o nascondi la durata di ogni canzone",
    "\u{1F50D} Guess": "\u{1F50D} Stima",
    "\u{1F50D} Keys": "\u{1F50D} Tonalit\xE0",
    "Guess the band key of the songs that have none, from their chords": "Stima dagli accordi la tonalit\xE0 della band delle canzoni che non ce l'hanno",
    "Every song has a key": "Tutte le canzoni hanno una tonalit\xE0",
    "The songs without a key have no chords to guess it from": "Le canzoni senza tonalit\xE0 non hanno accordi da cui stimarla",
    "\u{1F50D} Guessed keys": "\u{1F50D} Tonalit\xE0 stimate",
    "Band keys guessed from the chords. Tap the box of a song whose key is wrong to skip it.": "Tonalit\xE0 della band stimate dagli accordi. Tocca la casella di una canzone con la tonalit\xE0 sbagliata per saltarla.",
    "\u2713 Set": "\u2713 Imposta",
    "\u2713 All": "\u2713 Tutte",
    "Skip all": "Salta tutte",
    "Set {#} key{s}": "Imposta {1} tonalit\xE0",
    "{#} key{s} set (\u21BB Sync to save them)": "{1} tonalit\xE0 {2:impostata|impostate} (\u21BB Sync per salvarle)",
    "\u{1F4CB} Import": "\u{1F4CB} Importa",
    "\u{1F3B8} Chord links": "\u{1F3B8} Link accordi",
    "Every song without chords, with a link to a page with its chords": "Tutte le canzoni senza accordi, con il link a una pagina con gli accordi",
    "\u{1F3B8} Songs without chords": "\u{1F3B8} Canzoni senza accordi",
    "A title opens the first chords page a web search finds for it, so check it's the right song. \u{1F50D} shows all the versions. Copy the chords there, then tap \u{1F4CB} Paste: they're saved on the song.": "Il titolo apre la prima pagina di accordi trovata da una ricerca sul web: controlla che sia la canzone giusta. \u{1F50D} mostra tutte le versioni. Copia l\xEC gli accordi, poi tocca \u{1F4CB} Incolla: vengono salvati sulla canzone.",
    "All versions": "Tutte le versioni",
    "\u2713 Pasted": "\u2713 Incollati",
    "\u2922 Edit": "\u2922 Modifica",
    "Open the chords in the full editor": "Apri gli accordi nell'editor completo",
    "Save the copied chords on this song": "Salva gli accordi copiati su questa canzone",
    "The clipboard still holds the previous song\u2019s chords": "Gli appunti contengono ancora gli accordi della canzone precedente",
    "No chords found in what you copied. Paste it anyway?": "Nessun accordo in quello che hai copiato. Incollare lo stesso?",
    "Every song has chords": "Tutte le canzoni hanno gli accordi",
    "Look up the durations still at the 3:30 default on the web (MusicBrainz)": "Cerca sul web le durate ancora a 3:30 (MusicBrainz)",
    "Duration (3:30 when not set)": "Durata (3:30 se non impostata)",
    "Not set: counts as {}": "Non impostata: conta {}",
    "Duration, m:ss (rounded to a half minute; empty = {})": "Durata, m:ss (arrotondata al mezzo minuto; vuota = {})",
    "Guess it from the web": "Stimala dal web",
    "Stop guessing durations?": "Fermare la stima delle durate?",
    "Every song has a duration": "Tutte le canzoni hanno una durata",
    "Look up {#} song duration{s} on the web (about {} seconds)? Songs not found stay at {}.": "Cercare sul web {1} {2:durata|durate} (circa {3} secondi)? Le canzoni non trovate restano a {4}.",
    "Durations found: {} of {}": "Durate trovate: {} su {}",
    "Durations found: {} of {} (\u21BB Sync to save them)": "Durate trovate: {} su {} (\u21BB Sync per salvarle)",
    "Stopped. Durations found: {} of {}": "Fermato. Durate trovate: {} su {}",
    "Stopped. Durations found: {} of {} (\u21BB Sync to save them)": "Fermato. Durate trovate: {} su {} (\u21BB Sync per salvarle)",
    "Looking it up\u2026": "Cerco\u2026",
    "Found: {}": "Trovata: {}",
    "Not found": "Non trovata",
    "Duration: type it as m:ss, e.g. 3:30": "Durata: scrivila come m:ss, es. 3:30",
    "Duration": "Durata",
    "Last song of the setlist": "Ultima canzone della scaletta",
    "No chord sheet, skipped:": "Senza spartito, saltate:",
    "Requests: publish first": "Richieste: prima pubblica",
    '"Requests open when we play": shown': '"Le richieste si aprono quando suoniamo": visibile',
    '"Requests open when we play": hidden': '"Le richieste si aprono quando suoniamo": nascosta',
    "Whether the audience page says that requests open when you play, while no live is running": "Se la pagina del pubblico dice che le richieste si aprono quando suonate, mentre non c'\xE8 un live in corso",
    "Publish the audience page first (Gigs tab)": "Prima pubblica la pagina del pubblico (scheda Serate)",
    "\u{1F9F9} Remove copies ({})": "\u{1F9F9} Togli i doppioni ({})",
    "Delete exact copies made by loading the same snapshot more than once": "Elimina le copie identiche create caricando pi\xF9 volte la stessa istantanea",
    "No copies found": "Nessun doppione trovato",
    "Stamped into the totals: {}": "Aggiunti ai totali: {}",
    "Totals already stamped": "Totali gi\xE0 aggiornati",
    "Who and when": "Chi e quando",
    "Earlier (no names or times saved):": "Prima (nomi e orari non salvati):",
    "Nothing found": "Niente",
    "Restored from backup": "Ripristinati da backup",
    "loaded from a snapshot": "caricato da un'istantanea",
    "a phone (time not known)": "un telefono (ora non nota)",
    "a phone last on the page {}": "un telefono, ultima visita {}",
    "Correction: \u2212{}": "Correzione: \u2212{}",
    "\u21BA Totals from backup": "\u21BA Totali da backup",
    "Only a lead can do this": "Solo un leader pu\xF2 farlo",
    "That backup has no totals in it": "Quel backup non contiene i totali",
    "The totals are already as in that backup": "I totali sono gi\xE0 come in quel backup",
    "Totals not stamped:": "Totali non aggiornati:",
    "\u{1F58D} Highlight": "\u{1F58D} Evidenzia",
    "Highlight lyrics (yours only, saved in your own file)": "Evidenzia il testo (solo per te, salvato nel tuo file)",
    "\u{1F58D} Highlights": "\u{1F58D} Evidenziazioni",
    "\u2190 Cancel": "\u2190 Annulla",
    "Tap a word, then another to select the words between, then Highlight. Tap a highlight to select it, then Remove. Only you see them.": "Tocca una parola e poi un'altra, poi Evidenzia. Tocca un'evidenziazione, poi Togli. Le vedi solo tu.",
    "\u26A0 Not saved on this device: its storage is full. \u21BB Sync now, or the change is lost when the app closes": "\u26A0 Non salvato su questo dispositivo: la memoria \xE8 piena. Fai \u21BB Sync adesso, o la modifica si perde quando chiudi l'app",
    "Clear all": "Togli tutte",
    "Remove every highlight from this song": "Togli tutte le evidenziazioni da questa canzone",
    "\u2713 Apply": "\u2713 Applica",
    "No lyrics to highlight in this song": "Nessun testo da evidenziare in questa canzone",
    "Remove all highlights from this song? (Nothing is saved until \u2713 Apply.)": "Togliere tutte le evidenziazioni da questa canzone? (Non si salva niente fino a \u2713 Applica.)",
    "Discard your highlight changes?": "Annullare le modifiche alle evidenziazioni?",
    "\u{1F58D} Highlights saved (yours only; \u21BB Sync to keep them)": "\u{1F58D} Evidenziazioni salvate (solo tue; \u21BB Sync per tenerle)",
    "\u{1F58D} Highlights removed": "\u{1F58D} Evidenziazioni tolte",
    "\u270E Edit profiles\u2026": "\u270E Modifica profili\u2026",
    "Songs": "Canzoni",
    "Setlists": "Scalette",
    "Requests": "Richieste",
    "Gigs": "Serate",
    "Proposals": "Proposte",
    "Half-step down tuning": "Accordatura mezzo tono sotto",
    "\xBD step \u2193": "\xBD tono \u2193",
    "Standard tuning": "Accordatura standard",
    "Std tuning": "Std",
    "Keyboard Mode": "Modalit\xE0 tastiera",
    "Keys": "Tastiera",
    "Guitar Mode": "Modalit\xE0 chitarra",
    "Guitar": "Chitarra",
    "Pedal Auto-scroll": "Auto-scroll pedale",
    "Pedal auto": "Pedale auto",
    "Pedal scrolls": "Il pedale fa scorrere",
    "Pedal scroll": "Pedale manuale",
    "\u{1F464} Account": "\u{1F464} Account",
    "\u2753 Help": "\u2753 Aiuto",
    "Export": "Esporta",
    "Import": "Importa",
    "Pedal tap = speed": "Tocco pedale = velocit\xE0",
    "Pedal tap = play/pause": "Tocco pedale = play/pausa",
    "Grey = not ready": "Grigio = non pronta",
    "Rows all the same": "Righe tutte uguali",
    "\u21BB Update": "\u21BB Aggiorna",
    "Update": "Aggiorna",
    "Later": "Pi\xF9 tardi",
    "+ Add Song": "+ Aggiungi canzone",
    "\u{1F4DA} Other songs": "\u{1F4DA} Altre canzoni",
    "\u2399 Print": "\u2399 Stampa",
    "Any chords": "Accordi: tutte",
    "\u{1F3B8} Has chords": "\u{1F3B8} Con accordi",
    "No chords": "Senza accordi",
    "Any song": "Tutte le canzoni",
    "\u2713 Ready": "\u2713 Pronta",
    "Not ready": "Non pronta",
    "Band + mine": "Band + mie",
    "Band only": "Solo band",
    "\u{1F464} Mine only": "\u{1F464} Solo mie",
    "Harp \u{1F3A4}": "Armonica \u{1F3A4}",
    "Clear totals": "Azzera totali",
    "Title": "Titolo",
    "Artist \xB7 Tags": "Artista \xB7 Tag",
    "No songs yet": "Ancora nessuna canzone",
    "+ New Setlist": "+ Nuova scaletta",
    "Generic": "Generiche",
    "None yet": "Ancora nessuna",
    "Showcase": "Showcase",
    "Rehearsal": "Prove",
    "Select or create a setlist": "Scegli o crea una scaletta",
    "Choose a setlist\u2026": "Scegli una scaletta\u2026",
    "No setlist": "Nessuna scaletta",
    "Audience requests": "Richieste del pubblico",
    "Show one setlist to your audience on their phones, as tag bubbles (they scan a QR code \u2014 no app or account needed), and get their song requests here, live. It needs a free Firebase project: a one-time setup of about 15 minutes, explained step by step in the": "Mostra una scaletta al pubblico sul telefono, come bolle di tag (basta inquadrare un QR code \u2014 niente app n\xE9 account), e ricevi qui le richieste, in diretta. Serve un progetto Firebase gratuito: una configurazione di circa 15 minuti, da fare una volta sola, spiegata passo passo nella",
    "setup guide": "guida di configurazione",
    ". Then paste the two values it gives you here.": ". Poi incolla qui i due valori che ti d\xE0.",
    "Web API key": "Chiave Web API",
    "Database URL": "URL del database",
    "Save": "Salva",
    "Set up and sign in on the": "Configura e accedi nella scheda",
    "tab to take audience requests": "per ricevere le richieste del pubblico",
    "Move to me": "Sposta a me",
    "Copy to me": "Copia a me",
    "Cancel": "Annulla",
    "\u29C9 Copy to me": "\u29C9 Copia a me",
    "\u279C Move to me": "\u279C Sposta a me",
    "Songs in the catalogue that this band doesn't have: other bands' songs and songs no band plays. Adding one reuses it, with its chords \u2014 no typing it again. Songs this band hid with \u2715 are here too, to bring back.": "Canzoni del catalogo che questa band non ha: canzoni di altre band e canzoni che nessuna band suona. Aggiungerne una la riusa, con i suoi accordi \u2014 senza riscriverla. Ci sono anche le canzoni che questa band ha nascosto con \u2715, da ripristinare.",
    "Close": "Chiudi",
    "Using the app": "Usare l'app",
    "Setup (leads)": "Configurazione (leader)",
    "Getting started (once per device)": "Per iniziare (una volta per dispositivo)",
    "GitHub token": "Token GitHub",
    ": on github.com \u2192 Settings \u2192 Developer settings \u2192 Fine-grained tokens \u2192 Generate. Resource owner": ": su github.com \u2192 Settings \u2192 Developer settings \u2192 Fine-grained tokens \u2192 Generate. Resource owner",
    ", repositories": ", repository",
    ", permission": ", permesso",
    ". Paste it under": ". Incollalo in",
    "Live sign-in": "Accesso Live",
    ": Live tab \u2192 sign in with the email and password your lead gave you.": ": scheda Live \u2192 accedi con l'email e la password che ti ha dato il leader.",
    "Pick your band in the dropdown next to the title.": "Scegli la tua band nel menu accanto al titolo.",
    "\u22EF \u2192 \u{1F464} Account": "\u22EF \u2192 \u{1F464} Account",
    "shows who you are and your role.": "mostra chi sei e il tuo ruolo.",
    "Every day": "Ogni giorno",
    "gets the band's latest songs and setlists.": "scarica le ultime canzoni e scalette della band.",
    "saves your own things: capos, speeds, settings, \u{1F464} songs and setlists.": "salva le tue cose: capo, velocit\xE0, impostazioni, canzoni \u{1F464} e scalette.",
    "Your capo, tuning and speed are yours": "Capo, accordatura e velocit\xE0 sono tuoi",
    ": changing them never changes the band.": ": cambiarli non cambia mai la band.",
    "\u{1F464} My songs": "\u{1F464} Le mie canzoni",
    ": tick": ": seleziona",
    "Only for me": "Solo per me",
    "when adding a song, tap": "quando aggiungi una canzone, tocca",
    "on a band song's row to": "sulla riga di una canzone della band per",
    "it to you (the same song, out of the band) or": "a te (la stessa canzone, fuori dalla band) o",
    "it (a separate song), or add one from": "(una canzone separata), oppure aggiungine una da",
    "Changing the band's songs or setlists": "Cambiare canzoni o scalette della band",
    ": just edit them and \u21BB Sync \u2014 as a mate your changes go to the leads as a": ": modificale e fai \u21BB Sync \u2014 da membro le tue modifiche vanno ai leader come",
    "\u{1F4E4} Propose": "\u{1F4E4} Proponi",
    "on a \u{1F464} song sends it too. The": "su una canzone \u{1F464} propone anche quella. La scheda",
    "\u{1F4E1} Follow": "\u{1F4E1} Segui",
    ": tap \u{1F4E1} at the top. In your band, anyone can": ": tocca \u{1F4E1} in alto. Nella tua band chiunque pu\xF2 essere",
    "(one person at a time; if someone already leads, the app asks before you take over) and the others": "(uno alla volta; se c'\xE8 gi\xE0 un leader, l'app chiede prima di prendere il suo posto) e gli altri scelgono",
    ": the songs the leader opens open on their devices.": ": le canzoni che apre il leader si aprono sui loro dispositivi.",
    "Global lead": "Leader globale",
    "lets anyone follow you, other bands and guests too: they tap your name in the same menu. An app where nobody is signed in is a guest: it can only follow.": "permette a chiunque di seguirti, anche altre band e ospiti: toccano il tuo nome nello stesso menu. Un'app dove nessuno ha fatto l'accesso \xE8 un ospite: pu\xF2 solo seguire.",
    "Filters:": "Filtri:",
    "Band + mine / Band only / \u{1F464} Mine only": "Band + mie / Solo band / \u{1F464} Solo mie",
    "in the Songs toolbar.": "nella barra delle Canzoni.",
    "GitHub (the songs and setlists)": "GitHub (canzoni e scalette)",
    "Organization": "Organizzazione",
    "(free plan). Repos:": "(piano gratuito). Repository:",
    "(catalogue and band files) and": "(catalogo e file delle band) e",
    "(everyone's own data and proposals, a branch per person).": "(i dati e le proposte di ognuno, un branch a persona).",
    "Teams:": "Team:",
    "write both repos,": "scrivono in entrambi i repository,",
    "write only": "scrivono solo in",
    ". So GitHub itself stops mates from changing the band files.": ". Cos\xEC GitHub stesso impedisce ai membri di cambiare i file della band.",
    "Adding someone": "Aggiungere qualcuno",
    "Everyone uses": "Ognuno usa",
    "their own": "il proprio",
    "GitHub account: their data goes on their own branch and their proposals carry their name.": "account GitHub: i suoi dati vanno sul suo branch e le sue proposte portano il suo nome.",
    "Firebase (Live, Requests, Follow lead)": "Firebase (Live, Richieste, Segui il leader)",
    "Firebase console \u2192 Authentication \u2192": "Console Firebase \u2192 Authentication \u2192",
    "Add user": "Add user",
    "(email + password) for each person, then they sign in once in the Live tab.": "(email + password) per ogni persona, poi accedono una volta nella scheda Live.",
    "The database rules (in": "Le regole del database (in",
    "The band (Admin tab, admins only)": "La band (scheda Admin, solo admin)",
    "+ New band": "+ Nuova band",
    ", rename, and per band": ", rinomina, e per ogni band",
    "+ Add": "+ Aggiungi",
    "a person as": "una persona come",
    "Lead": "Leader",
    "Mate": "Membro",
    ": it updates GitHub and Firebase at once, no push.": ": aggiorna subito GitHub e Firebase, senza \u21BB Sync.",
    "The lower role wins: a lead signed in to Live as a mate acts as a mate.": "Vince il ruolo pi\xF9 basso: un leader che accede a Live come membro agisce da membro.",
    "Reviewing proposals": "Rivedere le proposte",
    "\u{1F4E5} Proposals (N)": "\u{1F4E5} Proposte (N)",
    "combine both": "combina entrambe",
    "). Accept the ticked ones or reject, with a reply.": "). Accetta quelle selezionate o rifiuta, con una risposta.",
    "\u29C9 Copy / move setlist": "\u29C9 Copia / sposta scaletta",
    "Move": "Sposta",
    "Copy": "Copia",
    "\u{1F4E5} Proposals": "\u{1F4E5} Proposte",
    "\u{1F46B} Friends link": "\u{1F46B} Link amici",
    "Loading QR code\u2026": "Caricamento QR code\u2026",
    "Audience QR": "QR pubblico",
    "Link (QR, print and Copy link)": "Link (QR, stampa e Copia link)",
    "\u21BA Default": "\u21BA Predefinito",
    "Cards per A4 sheet": "Biglietti per foglio A4",
    "Copy link": "Copia link",
    "\u{1F5A8} Print": "\u{1F5A8} Stampa",
    "Add Song": "Aggiungi canzone",
    "Title *": "Titolo *",
    "Tags (comma separated)": "Tag (separati da virgole)",
    "Original key": "Tonalit\xE0 originale",
    "Band key": "Tonalit\xE0 band",
    "Harp": "Armonica",
    "No harp": "Senza armonica",
    "\u{1F3A4} Lyrics only": "\u{1F3A4} Solo testo",
    "\u{1F3B8} Chords": "\u{1F3B8} Accordi",
    "\u{1F464} Mine": "\u{1F464} Mia",
    "Chord Sheet (CRD)": "Spartito (CRD)",
    "\u{1F4CB} Paste": "\u{1F4CB} Incolla",
    "\u2922 Full editor": "\u2922 Editor completo",
    "New Setlist": "Nuova scaletta",
    "Name *": "Nome *",
    "Live (gig, rehearsal or soundcheck \u2014 has a date)": "Live (serata, prove o soundcheck \u2014 ha una data)",
    "Generic (no date)": "Generica (senza data)",
    "\u{1F464} My setlist": "\u{1F464} Mia scaletta",
    "Band setlist": "Scaletta della band",
    "Type": "Tipo",
    "Gig": "Serata",
    "Date": "Data",
    "Image": "Immagine",
    "\u29C9 Copy / move\u2026": "\u29C9 Copia / sposta\u2026",
    "Start a live": "Inizia un live",
    "Every song you open in the chord reader is noted down, in order, shown in Now playing and marked played when you close it, until you tap Stop \u2014 then it's saved as a live setlist and pushed. It keeps recording even if you close the app. While no live is running, opening a song changes nothing.": "Ogni canzone che apri nel lettore accordi viene annotata, in ordine, mostrata in Ora suoniamo e segnata come suonata quando la chiudi, finch\xE9 non tocchi Stop \u2014 poi viene salvata come scaletta live e inviata. Continua a registrare anche se chiudi l'app. Senza un live in corso, aprire una canzone non cambia nulla.",
    "Past live snapshots": "Istantanee dei live passati",
    "Edit Profiles": "Modifica profili",
    "Add a profile": "Aggiungi un profilo",
    "Starts empty on this device \u2014 switch to it, add songs, then \u21BB Sync to publish its own repertoire file to the repo.": "Parte vuoto su questo dispositivo \u2014 passa a quello, aggiungi canzoni, poi \u21BB Sync per pubblicare il suo file nel repository.",
    "Add Songs": "Aggiungi canzoni",
    "Hiding songs already in this setlist": "Nascondo le canzoni gi\xE0 in scaletta",
    "Showing songs already in this setlist": "Mostro le canzoni gi\xE0 in scaletta",
    "Only \u2713 Ready songs": "Solo canzoni \u2713 Pronte",
    "Ready and not ready": "Pronte e non pronte",
    "+ Add all songs": "+ Aggiungi tutte",
    "+ Add artist": "+ Aggiungi artista",
    "Add Selected": "Aggiungi selezionate",
    "Set Alternate": "Imposta alternativa",
    "Set": "Imposta",
    "Add Section": "Aggiungi sezione",
    "Data:": "Dati:",
    "(private).": "(privato).",
    "A fine-grained token for that repo with": "Un token fine-grained per quel repository con",
    "(or a classic token with": "(o un token classico con",
    "Stored only in this browser.": "Salvato solo in questo browser.",
    "Clear settings": "Cancella impostazioni",
    "Save & Sync": "Salva e sincronizza",
    "\u2190 Back": "\u2190 Indietro",
    "\u2304 More": "\u2304 Altro",
    "Playing key": "Tonalit\xE0 suonata",
    "\u{1F4BE} Save": "\u{1F4BE} Salva",
    "Scroll": "Scorri",
    "\u2190 Done": "\u2190 Fatto",
    "Chord Sheet Editor": "Editor spartito",
    "Chords inline like [G], or on their own line above the lyrics \xB7 [Verse]/[Chorus] for section labels": "Accordi in linea come [G], o su una riga sopra il testo \xB7 [Verse]/[Chorus] per le sezioni",
    "\u{1F50D} Review": "\u{1F50D} Controlla",
    "\u{1F441} Preview": "\u{1F441} Anteprima",
    "\u{1F50D} Review chord sheet": "\u{1F50D} Controlla spartito",
    "Fix all": "Correggi tutto",
    "Import a song": "Importa una canzone",
    "Paste link": "Incolla link",
    "\u{1F464} Only for me": "\u{1F464} Solo per me",
    "For the band": "Per la band",
    "Chord Sheet (optional)": "Spartito (facoltativo)",
    "\u{1F4CB} Paste chords": "\u{1F4CB} Incolla accordi",
    "New past gig": "Nuova serata passata",
    "Setlist": "Scaletta",
    "(its songs, name and image)": "(canzoni, nome e immagine)",
    "Name": "Nome",
    "(shown on the audience page)": "(mostrato nella pagina del pubblico)",
    "Songs hidden": "Canzoni nascoste",
    "Songs shown": "Canzoni visibili",
    "Use the setlist's image": "Usa l'immagine della scaletta",
    "Keep the current image": "Tieni l'immagine attuale",
    "Add likes, requests and comments": "Aggiungi like, richieste e commenti",
    "Add from \u{1F4F8}": "Aggiungi da \u{1F4F8}",
    "Not from \u{1F4F8}": "Non da \u{1F4F8}",
    "Add:": "Aggiungi:",
    "Don't add:": "Non aggiungere:",
    "Added on top of what the gig already has. Likes and comments people left on it are always kept.": "Aggiunti a quello che la serata ha gi\xE0. I like e i commenti lasciati dalle persone restano sempre.",
    "\u2B06 Upload": "\u2B06 Carica",
    "PDF ready": "PDF pronto",
    "\u2014 Print is in the share sheet.": "\u2014 Stampa \xE8 nel menu Condividi.",
    "Share / Print PDF": "Condividi / Stampa PDF",
    "Print options": "Opzioni di stampa",
    "Include": "Includi",
    "No": "Senza",
    "Include Harp": "Includi armonica",
    "No Harp": "Senza armonica",
    "Print": "Stampa",
    "Set your GitHub token first (\u21BB Sync settings): the data is in a private repo": "Imposta prima il tuo token GitHub (impostazioni \u21BB Sync): i dati sono in un repository privato",
    "Switch profile": "Cambia profilo",
    "Gig, audience page, now playing, likes": "Serata, pagina del pubblico, ora suoniamo, like",
    "Audience song requests": "Richieste di canzoni del pubblico",
    "Past gigs on the audience page: upload, likes, comments": "Serate passate nella pagina del pubblico: caricamento, like, commenti",
    "Proposals, bands, leads and members, deleting songs for good (admins only)": "Proposte, band, leader e membri, eliminare canzoni per sempre (solo admin)",
    "Open proposals": "Proposte aperte",
    "Your proposals and their answers": "Le tue proposte e le risposte",
    "Answered proposals": "Proposte con risposta",
    "Increases (or restores) every song's Capo by 1 fret \u2014 e.g. for an instrument tuned down a half step": "Aumenta (o ripristina) il capo di ogni canzone di 1 tasto \u2014 es. per uno strumento accordato mezzo tono sotto",
    "Shows Capo as Transpose instead, for keyboard players \u2014 wraps fret counts over 6 down an octave (capo 7 \u2192 Transpose -5). Display only, doesn't change any saved data": "Mostra il Capo come Trasporto, per i tastieristi \u2014 oltre il 6\xB0 tasto scende di un'ottava (capo 7 \u2192 Trasporto -5). Solo visualizzazione, non cambia i dati salvati",
    "New song from a link: copy the song's link in the chords app (Share \u2192 Copy link), then tap this": "Nuova canzone da un link: copia il link della canzone nell'app degli accordi (Condividi \u2192 Copia link), poi tocca qui",
    "Your GitHub and Firebase sign-ins, your bands and roles": "I tuoi accessi GitHub e Firebase, le tue band e i ruoli",
    "Setting up GitHub and Firebase (leads) and using the app (everyone)": "Configurare GitHub e Firebase (leader) e usare l'app (tutti)",
    "Pedal Auto-scroll: swaps the pedal's tap and double press. Off (default): tap = play/pause, double press = speed (Down faster, Up slower). On: tap = speed, double press = play/pause. A hold always scrolls": "Auto-scroll pedale: scambia tocco e doppio tocco. Spento (predefinito): tocco = play/pausa, doppio tocco = velocit\xE0 (Gi\xF9 pi\xF9 veloce, Su pi\xF9 lento). Acceso: tocco = velocit\xE0, doppio tocco = play/pausa. Tenendo premuto si scorre sempre",
    "Songs table colours. On (default): not ready rows dark grey. Off: every row the same background": "Colori della tabella Canzoni. Acceso (predefinito): righe non pronte grigio scuro. Spento: tutte le righe con lo stesso sfondo",
    "More options": "Altre opzioni",
    "Songs other bands play, no band plays, or someone keeps as \u{1F464}: add one here or to \u{1F464} My songs. Songs hidden with \u2715 are here too": "Canzoni che suonano altre band, che nessuna band suona, o che qualcuno tiene come \u{1F464}: aggiungine una qui o a \u{1F464} Le mie canzoni. Ci sono anche quelle nascoste con \u2715",
    "Print song list": "Stampa elenco canzoni",
    "Filter by chord sheet": "Filtra per spartito",
    "Filter by repertoire status": "Filtra per stato di repertorio",
    "Band songs or \u{1F464} My songs (only you see those)": "Canzoni della band o \u{1F464} Le mie canzoni (solo tu le vedi)",
    "Show or hide the Harp and Lyrics only checkboxes on each song": "Mostra o nascondi i box Armonica e Solo testo su ogni canzone",
    "Show or hide every song's audience likes and requests, added up over all past gigs and tonight": "Mostra o nascondi i like e le richieste del pubblico di ogni canzone, sommati su tutte le serate passate e stasera",
    "Song proposals from bandmates (leads review them here)": "Proposte di canzoni dei compagni (i leader le rivedono qui)",
    "Set every song's \u2764 and \u{1F64B} totals, and the all-time visits, back to zero": "Riporta a zero i totali \u2764 e \u{1F64B} di ogni canzone e le visite di sempre",
    "Search\u2026": "Cerca\u2026",
    "Sort by artist": "Ordina per artista",
    "Setlist for the live and the audience page": "Scaletta per il live e la pagina del pubblico",
    "Search title or artist": "Cerca titolo o artista",
    "Song title": "Titolo della canzone",
    "The key the song was originally recorded in. The chord sheet is saved in this key": "La tonalit\xE0 in cui la canzone \xE8 stata registrata in origine. Lo spartito \xE8 salvato in questa tonalit\xE0",
    "The band key: the key this band plays the song in (the sounding key). The capo and the half-step tuning give the shapes you play": "La tonalit\xE0 della band: quella in cui questa band suona la canzone (la tonalit\xE0 reale). Il capo e l'accordatura a mezzo tono danno le forme che suoni",
    "Harp: its key is the band key, or the relative major for a minor key": "Armonica: la sua tonalit\xE0 \xE8 quella della band, o la relativa maggiore per una tonalit\xE0 minore",
    "The chord reader hides the chords (the sheet itself is kept)": "Il lettore accordi nasconde gli accordi (lo spartito resta)",
    "Paste chords copied from the chords app (or anywhere)": "Incolla accordi copiati dall'app degli accordi (o da dove vuoi)",
    "Open full-page editor": "Apri l'editor a pagina intera",
    "Paste or type a chord/lyric sheet \u2014 if filled in, the song opens this in-app": "Incolla o scrivi uno spartito accordi/testo \u2014 se compilato, la canzone lo apre nell'app",
    "Setlist name (live: leave empty to use the place)": "Nome della scaletta (live: lascia vuoto per usare il luogo)",
    "Copy or move this setlist: this band, My setlists or another band of yours (unsaved changes here aren't copied)": "Copia o sposta questa scaletta: questa band, Le mie scalette o un'altra tua band (le modifiche non salvate qui non vengono copiate)",
    "Stop the live, save it as a setlist and push": "Ferma il live, salvalo come scaletta e invialo",
    "e.g. Duo Name": "es. Nome del duo",
    "Artist": "Artista",
    "e.g. Set 1, Encore\u2026": "es. Set 1, Bis\u2026",
    "Back to setlist / songs": "Torna a scaletta / canzoni",
    "Show / hide the keys and the toolbar": "Mostra / nascondi tonalit\xE0 e barra strumenti",
    "Edit song": "Modifica canzone",
    "Down a semitone": "Gi\xF9 di un semitono",
    "Up a semitone": "Su di un semitono",
    "Reset to this song's saved capo": "Ripristina il capo salvato della canzone",
    "Save the root key, playing key and capo": "Salva tonalit\xE0, tonalit\xE0 suonata e capo",
    "Start / stop auto-scroll (Space)": "Avvia / ferma auto-scroll (Spazio)",
    "Slower": "Pi\xF9 lento",
    "How long the whole sheet takes to scroll: the song's duration, or your own time after \u2212/+ (10 seconds a step)": "Quanto dura lo scorrimento di tutto lo spartito: la durata della canzone, o un tempo tuo dopo \u2212/+ (10 secondi a passo)",
    "Back to the speed from the song's duration": "Torna alla velocit\xE0 data dalla durata della canzone",
    "Drop your own scroll time {} and use the song's duration ({})?": "Togliere il tuo tempo di scorrimento {1} e usare la durata della canzone ({2})?",
    "Faster": "Pi\xF9 veloce",
    "Less scroll per key press": "Meno scorrimento per tasto",
    "More scroll per key press": "Pi\xF9 scorrimento per tasto",
    "Smaller text": "Testo pi\xF9 piccolo",
    "Larger text": "Testo pi\xF9 grande",
    "Show / hide the toolbar": "Mostra / nascondi la barra strumenti",
    "Check the sheet: labels, header lines, spelling, spacing, tab blocks, broken chord rows, wide lines, key": "Controlla lo spartito: etichette, intestazioni, grafia, spazi, blocchi tab, righe di accordi spezzate, righe larghe, tonalit\xE0",
    "Preview how this will look in the reader": "Anteprima di come apparir\xE0 nel lettore",
    "Paste or type a chord/lyric sheet\u2026": "Incolla o scrivi uno spartito accordi/testo\u2026",
    "Copy the chords in the chords app, then tap this": "Copia gli accordi nell'app degli accordi, poi tocca qui",
    "Paste the chords/lyrics copied from the chords app \u2014 saved as this song's chord sheet": "Incolla accordi/testo copiati dall'app degli accordi \u2014 salvati come spartito della canzone",
    "Defaults to the setlist's name": "Predefinito: il nome della scaletta",
    "Only name, date and image \u2014 people can still comment": "Solo nome, data e immagine \u2014 le persone possono comunque commentare",
    "This device's saved data couldn't be read (a copy was kept) \u2014 \u21BB Sync loads the band's data": "I dati salvati su questo dispositivo non si leggono (ne \xE8 stata tenuta una copia) \u2014 \u21BB Sync carica i dati della band",
    "Name is required": "Il nome \xE8 obbligatorio",
    'Added "{}" \u2014 switch to it from the dropdown to start adding songs': 'Aggiunto "{}" \u2014 sceglilo dal menu per iniziare ad aggiungere canzoni',
    "Can't delete the last profile": "Non puoi eliminare l'ultimo profilo",
    'Delete profile "{}"? This removes it from the picker and clears its locally-saved data on this device \u2014 anything already pushed to GitHub (repertoire_{}.json) is untouched.': 'Eliminare il profilo "{}"? Lo toglie dal menu e cancella i suoi dati salvati su questo dispositivo \u2014 quello gi\xE0 inviato su GitHub (repertoire_{}.json) resta.',
    'Deleted "{}"': 'Eliminato "{}"',
    "Invalid JSON": "JSON non valido",
    "Error reading file": "Errore nella lettura del file",
    "Sign in to Firebase in the Live tab to see the likes": "Accedi a Firebase nella scheda Live per vedere i like",
    "Sign in to Firebase in the Live tab first, so the totals are complete": "Accedi prima a Firebase nella scheda Live, cos\xEC i totali sono completi",
    "Clear every song's \u2764 Likes and \u{1F64B} Requests totals in the Songs tab, and the all-time audience page visits, back to zero? Past gigs, tonight's likes, requests and visits are not touched \u2014 only these totals start again from now.": "Riportare a zero i totali \u2764 Like e \u{1F64B} Richieste di ogni canzone nella scheda Canzoni, e le visite di sempre alla pagina del pubblico? Serate passate, like, richieste e visite di stasera non cambiano \u2014 solo questi totali ripartono da adesso.",
    "Couldn't read the totals:": "Impossibile leggere i totali:",
    "Clear failed:": "Azzeramento fallito:",
    "Totals cleared": "Totali azzerati",
    "Title is required": "Il titolo \xE8 obbligatorio",
    "Song updated": "Canzone aggiornata",
    '"{}" is back{}': '"{}" \xE8 tornata{}',
    "Song added": "Canzone aggiunta",
    'Remove "{}" from My songs? The song itself stays in the catalogue (\u{1F4DA} Other songs).': 'Togliere "{}" da Le mie canzoni? La canzone resta nel catalogo (\u{1F4DA} Altre canzoni).',
    "Removed from My songs": "Tolta da Le mie canzoni",
    'Delete "{}" from My songs? Only you have it, so it\'s gone for good after your next \u21BB Sync.': 'Eliminare "{}" da Le mie canzoni? Ce l\'hai solo tu, quindi sparisce per sempre dopo il tuo prossimo \u21BB Sync.',
    "Song deleted": "Canzone eliminata",
    'Hide "{}" from this band? It stays in the catalogue (and in other bands), setlists that use it show it greyed, and you can bring it back from \u{1F4DA} Other songs.': 'Nascondere "{}" in questa band? Resta nel catalogo (e nelle altre band), le scalette che la usano la mostrano in grigio, e puoi ripristinarla da \u{1F4DA} Altre canzoni.',
    "Song hidden \u2014 \u{1F4DA} Other songs brings it back": "Canzone nascosta \u2014 la ripristini da \u{1F4DA} Altre canzoni",
    '"{}" is back': '"{}" \xE8 tornata',
    'Put "{}" {}in the band? Everyone in the band sees it after your next \u21BB Sync.': 'Mettere "{}" {}nella band? Tutti nella band la vedono dopo il tuo prossimo \u21BB Sync.',
    "In the band now \u2014 \u21BB Sync to share it": "Ora \xE8 nella band \u2014 \u21BB Sync per condividerla",
    "The band's song has your version now \u2014 \u21BB Sync to share it": "La canzone della band ora ha la tua versione \u2014 \u21BB Sync per condividerla",
    'Add "{}" to the band? Everyone in the band sees it after your next \u21BB Sync.': 'Aggiungere "{}" alla band? Tutti nella band la vedono dopo il tuo prossimo \u21BB Sync.',
    "Couldn't read proposals:": "Impossibile leggere le proposte:",
    "Clear this proposal from your list? It can't be brought back here.": "Togliere questa proposta dalla tua lista? Non potrai pi\xF9 recuperarla qui.",
    "Proposal cleared": "Proposta tolta",
    "Couldn't clear it:": "Impossibile toglierla:",
    "Tick at least one song, or Reject all": "Seleziona almeno una canzone, o Rifiuta tutto",
    "Reject {}'s proposal?": "Rifiutare la proposta di {}?",
    "Couldn't decide:": "Impossibile decidere:",
    "It's already there": "\xC8 gi\xE0 l\xEC",
    "Couldn't copy:": "Impossibile copiare:",
    "Couldn't read your bands:": "Impossibile leggere le tue band:",
    "Signed in to Firebase": "Accesso a Firebase effettuato",
    "Tidy {#} chord sheet{s} in songs.json? Every band that plays them sees the change (labels, header lines, spelling, spacing). Flagged lines aren't touched.\n\nOther devices get it with their next \u21BB Sync.": "Sistemare {1} {2:spartito|spartiti} in songs.json? Ogni band che {2:lo|li} suona vede la modifica (etichette, intestazioni, grafia, spazi). Le righe segnalate non vengono toccate.\n\nGli altri dispositivi la ricevono con il prossimo \u21BB Sync.",
    "{#} sheet{s} tidied in songs.json": "{1} {2:spartito sistemato|spartiti sistemati} in songs.json",
    "New band name:": "Nome della nuova band:",
    'Band "{}" created ({})': 'Band "{}" creata ({})',
    'New name for "{}":': 'Nuovo nome per "{}":',
    "Band renamed": "Band rinominata",
    "{}: the band file is done, Firebase failed ({})": "{}: il file della band \xE8 aggiornato, Firebase no ({})",
    "Already in this band": "Gi\xE0 in questa band",
    "Pick a person or type a GitHub login": "Scegli una persona o scrivi un login GitHub",
    "{} is already in this band": "{} \xE8 gi\xE0 in questa band",
    "A band needs at least one lead": "Una band ha bisogno di almeno un leader",
    "Remove {} from {}? Their own file in the repo stays (their capo and settings).": "Togliere {} da {}? Il suo file nel repository resta (capo e impostazioni).",
    'Delete "{}" for good? It goes from the catalogue, every band and every setlist, and can\'t be brought back from the app.{}': 'Eliminare "{}" per sempre? Sparisce dal catalogo, da ogni band e da ogni scaletta, e non si pu\xF2 recuperare dall\'app.{}',
    '"{}" deleted for good': '"{}" eliminata per sempre',
    "Enter a valid root key": "Inserisci una tonalit\xE0 valida",
    "Enter a valid playing key": "Inserisci una tonalit\xE0 suonata valida",
    "{#} song{s} out of the section": "{} {2:canzone tolta|canzoni tolte} dalla sezione",
    "{#} song{s} into the section": "{} {2:canzone messa|canzoni messe} nella sezione",
    "Take this song and the ones after it out of the section": "Togli dalla sezione questa canzone e quelle dopo",
    "Put this song and the ones after it into the section above": "Metti nella sezione sopra questa canzone e quelle dopo",
    "Move to position (1\u2013{}, now #{}):": "Sposta alla posizione (1\u2013{}, ora {}):",
    "Enter a number from 1 to {}": "Inserisci un numero da 1 a {}",
    "Moved to #{}": "Spostata alla posizione {}",
    "Remove {}?": "Togliere {}?",
    "Remove the alternate song from this slot?": "Togliere la canzone alternativa da questo posto?",
    "Pick a song": "Scegli una canzone",
    "Alternate set": "Alternativa impostata",
    "Image failed:": "Immagine non riuscita:",
    "Remove this setlist's image? (It goes once you tap Save.)": "Togliere l'immagine di questa scaletta? (Sparisce quando tocchi Salva.)",
    "Enter a date": "Inserisci una data",
    "Starting a live is for the band's leads": "Solo i leader della band possono iniziare un live",
    "Live started ({}) \u2014 open songs in the chord reader to note them down": "Live iniziato ({}) \u2014 apri le canzoni nel lettore accordi per annotarle",
    "Stop the live? No songs were opened, so nothing will be saved.": "Fermare il live? Non \xE8 stata aperta nessuna canzone, quindi non si salva nulla.",
    "Live stopped \u2014 nothing recorded": "Live fermato \u2014 niente registrato",
    'Saved "{}"': 'Salvata "{}"',
    'Switch the audience page to \u{1F319} Fine serata? It says "\xC8 tutto per stasera, grazie!" and lists tonight\'s songs for people to heart and comment on. Requests and Now playing are hidden.': 'Passare la pagina del pubblico a \u{1F319} Fine serata? Dice "\xC8 tutto per stasera, grazie!" ed elenca le canzoni di stasera, a cui mettere un \u2764 o lasciare un commento. Richieste e Ora suoniamo vengono nascoste.',
    "Make it a past gig any time from the Past gigs tab": "Puoi farne una serata passata quando vuoi dalla scheda Serate",
    'Upload "{}" to the audience page as a past gig now?': 'Caricare "{}" nella pagina del pubblico come serata passata ora?',
    "Setlist duplicated": "Scaletta duplicata",
    "Delete this setlist?": "Eliminare questa scaletta?",
    "Setlist deleted": "Scaletta eliminata",
    'Add {#} song{s} ({}) to "{}"?': 'Aggiungere {1} {2:canzone|canzoni} ({3}) a "{4}"?',
    "{#} song{s} added": "{1} {2:canzone aggiunta|canzoni aggiunte}",
    "Pick an artist first": "Scegli prima un artista",
    "Could not make the PDF": "Impossibile creare il PDF",
    "Preparing PDF\u2026": "Preparo il PDF\u2026",
    "Could not load the PDF tool \u2014 check the connection": "Impossibile caricare lo strumento PDF \u2014 controlla la connessione",
    "Clear the saved GitHub settings (token included) on this device?": "Cancellare le impostazioni GitHub salvate (token compreso) su questo dispositivo?",
    "GitHub settings cleared": "Impostazioni GitHub cancellate",
    "Paste your GitHub token": "Incolla il tuo token GitHub",
    "Not saved:": "Non salvato:",
    "Token saved": "Token salvato",
    "Live and past gigs backed up to GitHub": "Live e serate passate salvati su GitHub",
    "Firebase backup failed:": "Backup Firebase non riuscito:",
    "Can\u2019t read the clipboard": "Impossibile leggere gli appunti",
    "No song link in the clipboard \u2014 in the chords app: Share \u2192 Copy link": "Nessun link di una canzone negli appunti \u2014 nell'app degli accordi: Condividi \u2192 Copia link",
    "This link has no song name \u2014 type the title, then copy the chords and tap \u{1F4CB} Paste chords": "Questo link non ha il nome della canzone \u2014 scrivi il titolo, poi copia gli accordi e tocca \u{1F4CB} Incolla accordi",
    "Now copy the chords in the chords app and tap \u{1F4CB} Paste chords": "Ora copia gli accordi nell'app degli accordi e tocca \u{1F4CB} Incolla accordi",
    "Type the song title": "Scrivi il titolo della canzone",
    "Can\u2019t read the clipboard \u2014 long-press the box and Paste": "Impossibile leggere gli appunti \u2014 tieni premuto nel box e Incolla",
    "Clipboard is empty": "Gli appunti sono vuoti",
    "The clipboard still holds the link \u2014 copy the chords in the chords app first": "Negli appunti c'\xE8 ancora il link \u2014 prima copia gli accordi nell'app degli accordi",
    "Link pasted \u2014 now copy the chords and Paste again": "Link incollato \u2014 ora copia gli accordi e Incolla di nuovo",
    "That\u2019s a song link \u2014 copy the chords in the chords app, then Paste": "Questo \xE8 un link \u2014 copia gli accordi nell'app degli accordi, poi Incolla",
    "Replace the current chord sheet with the pasted one?": "Sostituire lo spartito attuale con quello incollato?",
    "Chords pasted": "Accordi incollati",
    "\u{1F50D} Lyrics": "\u{1F50D} Testo",
    "\u{1F3B8} Find chords": "\u{1F3B8} Cerca accordi",
    "Look the lyrics up on the web (LRCLIB)": "Cerca il testo sul web (LRCLIB)",
    "Open the chords search for this song: copy the chords there, then tap \u{1F4CB} Paste": "Apri la ricerca degli accordi di questa canzone: copia l\xEC gli accordi, poi tocca \u{1F4CB} Incolla",
    "Replace the current chord sheet with the lyrics found on the web?": "Sostituire lo spartito attuale con il testo trovato sul web?",
    "Can\u2019t reach the lyrics site \u2014 check the connection": "Impossibile raggiungere il sito dei testi \u2014 controlla la connessione",
    "Lyrics not found": "Testo non trovato",
    "Lyrics found: {}": "Testo trovato: {}",
    "Gig place/time updated on the audience page": "Luogo/ora aggiornati nella pagina del pubblico",
    "Update failed:": "Aggiornamento non riuscito:",
    "Image too big to keep on this device": "Immagine troppo grande da tenere su questo dispositivo",
    "Image saved \u2014 it goes on the audience page when you publish": "Immagine salvata \u2014 va nella pagina del pubblico quando pubblichi",
    "Image updated on the audience page": "Immagine aggiornata nella pagina del pubblico",
    "Image upload failed:": "Caricamento immagine non riuscito:",
    "Remove the gig image?": "Togliere l'immagine della serata?",
    "Image removed from the audience page": "Immagine tolta dalla pagina del pubblico",
    "Location isn't available on this device": "La posizione non \xE8 disponibile su questo dispositivo",
    "Venue location set": "Posizione del locale impostata",
    "Live: signed out of Firebase \u2014 sign in again": "Live: disconnesso da Firebase \u2014 accedi di nuovo",
    "\u26A0 Your GitHub and Firebase sign-ins don't match \u2014 see \u22EF \u2192 \u{1F464} Account": "\u26A0 I tuoi accessi GitHub e Firebase non corrispondono \u2014 vedi \u22EF \u2192 \u{1F464} Account",
    "Link this Firebase account ({}) to GitHub user {}?": "Collegare questo account Firebase ({}) all'utente GitHub {}?",
    "Couldn't link:": "Impossibile collegare:",
    "Live requests: permission denied \u2014 check the Firebase rules": "Richieste live: permesso negato \u2014 controlla le regole Firebase",
    "\u{1F4E1} Follow lead: permission denied \u2014 paste the new Firebase rules": "\u{1F4E1} Segui il leader: permesso negato \u2014 incolla le nuove regole Firebase",
    "\u{1F4E1} Getting \u201C{}\u201D from {}\u2026": "\u{1F4E1} Ricevo \u201C{}\u201D da {}\u2026",
    "\u{1F4E1} Couldn't ask for the song:": "\u{1F4E1} Impossibile chiedere la canzone:",
    "\u{1F4E1} That song has no chord sheet here": "\u{1F4E1} Quella canzone qui non ha lo spartito",
    "\u{1F4E1} \u201C{}\u201D: this is the lead's version, yours is different and stays as it is": "\u{1F4E1} \u201C{}\u201D: questa \xE8 la versione del leader, la tua \xE8 diversa e resta com'\xE8",
    "\u{1F4E1} \u201C{}\u201D: this is {}'s version, yours is different and stays as it is": "\u{1F4E1} \u201C{}\u201D: questa \xE8 la versione di {}, la tua \xE8 diversa e resta com'\xE8",
    "\u{1F4E1} \u201C{}\u201D came from {} (not pushed yet: \u21BB Sync later replaces it)": "\u{1F4E1} \u201C{}\u201D arriva da {} (non ancora inviata: un \u21BB Sync pi\xF9 avanti la sostituisce)",
    "\u{1F4E1} Couldn't send the song to the band:": "\u{1F4E1} Impossibile inviare la canzone alla band:",
    "\u{1F4E1} Couldn't send the song:": "\u{1F4E1} Impossibile inviare la canzone:",
    "Pick a setlist (or No setlist) first": "Scegli prima una scaletta (o Nessuna scaletta)",
    "No songs to publish": "Nessuna canzone da pubblicare",
    "Publish failed:": "Pubblicazione non riuscita:",
    "Published, but the image failed:": "Pubblicato, ma il caricamento dell'immagine non \xE8 riuscito:",
    "Take the setlist off the audience page? It will say nothing is on right now. Requests already sent stay here until you clear them.": "Togliere la scaletta dalla pagina del pubblico? Dir\xE0 che non c'\xE8 niente in corso. Le richieste gi\xE0 inviate restano qui finch\xE9 non le cancelli.",
    "Unpublish failed:": "Ritiro non riuscito:",
    "Audience page cleared": "Pagina del pubblico svuotata",
    "Couldn't update the audience page:": "Impossibile aggiornare la pagina del pubblico:",
    "Set up \u21BB Sync (GitHub token) to delete a pushed snapshot": "Imposta \u21BB Sync (token GitHub) per eliminare un'istantanea inviata",
    "Delete the snapshot {}? Its likes, requests and comments record is removed for good (past gigs already uploaded keep theirs).": "Eliminare l'istantanea {}? Il suo registro di like, richieste e commenti viene tolto per sempre (le serate passate gi\xE0 caricate tengono i loro).",
    "Snapshot not deleted:": "Istantanea non eliminata:",
    "Snapshot deleted": "Istantanea eliminata",
    "No played songs in this snapshot": "Nessuna canzone suonata in questa istantanea",
    'Setlist "{}" made ({} songs) \u2014 it\'s in the Setlists tab': 'Scaletta "{}" creata ({} canzoni) \u2014 \xE8 nella scheda Scalette',
    "Sign in on the Live tab first": "Accedi prima nella scheda Live",
    "Nothing to load{}": "Niente da caricare{}",
    "Load {#} request{s} from the {} snapshot into the requests (Gigs tab)?\n\nThey're added to the requests already there \u2014 nothing is replaced or deleted.{}": "Caricare {1} {2:richiesta|richieste} dall'istantanea {3} nelle richieste (scheda Serate)?\n\n{2:Viene aggiunta|Vengono aggiunte} a quelle gi\xE0 presenti \u2014 nulla viene sostituito o eliminato.{4}",
    "Stopped after {}: {}": "Fermato dopo {}: {}",
    "{#} request{s} loaded into the requests (Gigs tab){}": "{1} {2:richiesta caricata|richieste caricate} nelle richieste (scheda Serate){3}",
    "Couldn't read the likes:": "Impossibile leggere i like:",
    "Nothing to load \u2014 the live likes are already at the snapshot's counts{}": "Niente da caricare \u2014 i like live sono gi\xE0 ai conteggi dell'istantanea{}",
    "Likes not loaded:": "Like non caricati:",
    "{#} like{s} loaded": "{1} like {2:caricato|caricati}",
    "Snapshot saved on this iPad \u2014 it goes to GitHub with the next \u21BB Sync once that is set up": "Istantanea salvata su questo iPad \u2014 va su GitHub con il primo \u21BB Sync dopo la configurazione",
    "Snapshot not pushed (kept on this iPad, retried later):": "Istantanea non inviata (tenuta su questo iPad, riprovo pi\xF9 tardi):",
    "Snapshot saved to GitHub{}": "Istantanea salvata su GitHub{}",
    "Clear all requests and the played list? Do this before each gig \u2014 the audience page's Played and Requested marks are emptied too. Likes stay (\u2764 Likes \u2192 Reset clears them).": "Cancellare tutte le richieste e la lista delle suonate? Fallo prima di ogni serata \u2014 anche i segni Suonata e Richiesta della pagina del pubblico si svuotano. I like restano (\u2764 Like \u2192 Azzera li cancella).",
    "Clear cancelled \u2014 couldn't read the requests:": "Cancellazione annullata \u2014 impossibile leggere le richieste:",
    "Requests cleared": "Richieste cancellate",
    "Delete failed:": "Eliminazione non riuscita:",
    "Request deleted": "Richiesta eliminata",
    "Delete all {} requests for {}? This can't be undone.": "Eliminare tutte le {} richieste per {}? Non si pu\xF2 annullare.",
    "{#} request{s} deleted": "{1} {2:richiesta eliminata|richieste eliminate}",
    "Couldn't mark it played:": "Impossibile segnarla come suonata:",
    "Audience page not updated:": "Pagina del pubblico non aggiornata:",
    "Publish the audience page first": "Prima pubblica la pagina del pubblico",
    "Now playing not sent: signed out of Firebase (Live tab)": "Ora suoniamo non inviato: disconnesso da Firebase (scheda Live)",
    "Now playing not sent:": "Ora suoniamo non inviato:",
    "Clear the Now playing list and its full history? The audience page stops showing these songs.": "Cancellare la lista Ora suoniamo e tutta la sua cronologia? La pagina del pubblico smette di mostrare queste canzoni.",
    "Now playing cleared": "Ora suoniamo cancellato",
    "Reset all likes to zero? The hearts on the audience phones are emptied too.": "Azzerare tutti i like? Anche i cuori sui telefoni del pubblico si svuotano.",
    "Reset cancelled \u2014 couldn't read the likes:": "Azzeramento annullato \u2014 impossibile leggere i like:",
    "Reset failed:": "Azzeramento non riuscito:",
    "Likes reset": "Like azzerati",
    "Sign in to Firebase in the Live tab first": "Accedi prima a Firebase nella scheda Live",
    "Couldn't load past gigs:": "Impossibile caricare le serate passate:",
    "Pick a date": "Scegli una data",
    "Pick its setlist": "Scegli la sua scaletta",
    "That setlist has no songs. Save the past gig anyway (only name, date and image show)?": "Quella scaletta non ha canzoni. Salvare comunque la serata passata (si vedono solo nome, data e immagine)?",
    "That snapshot was already added to this gig. Add its likes, requests and comments again?": "Quell'istantanea \xE8 gi\xE0 stata aggiunta a questa serata. Aggiungere di nuovo like, richieste e commenti?",
    "Save failed:": "Salvataggio non riuscito:",
    "Remove the past gig of {}{} from the audience page? Its likes and comments are deleted too.": "Togliere la serata passata del {}{} dalla pagina del pubblico? Vengono eliminati anche i suoi like e commenti.",
    "Remove failed:": "Rimozione non riuscita:",
    "Past gig removed": "Serata passata tolta",
    "Delete this comment for good?": "Eliminare questo commento per sempre?",
    "That isn\u2019t a valid link": "Questo non \xE8 un link valido",
    "QR code still loading\u2026": "QR code ancora in caricamento\u2026",
    "QR code needs an internet connection": "Il QR code ha bisogno di internet",
    "A name for this link (e.g. WhatsApp group, December) \u2014 optional:": "Un nome per questo link (es. gruppo WhatsApp, dicembre) \u2014 facoltativo:",
    "Couldn't add the link:": "Impossibile aggiungere il link:",
    "Friends link added": "Link amici aggiunto",
    'Remove the friends link "{}"? People who use it will no longer be marked as friends.': 'Togliere il link amici "{}"? Chi lo usa non sar\xE0 pi\xF9 segnato come amico.',
    "Friends link removed": "Link amici tolto",
    "Link copied": "Link copiato",
    "Friends link:": "Link amici:",
    "Audience link:": "Link del pubblico:",
    "Sign in to Firebase first": "Accedi prima a Firebase",
    "Bring back the likes and audience page visits saved in the Firebase backups (made by \u21BB Sync) into the all-time totals? Nothing in Firebase is changed, and nothing already counted is counted twice.": "Riportare nei totali di sempre i like e le visite alla pagina del pubblico salvati nei backup Firebase (fatti da \u21BB Sync)? Niente cambia in Firebase, e niente di gi\xE0 contato viene contato due volte.",
    "Couldn't read the backups:": "Impossibile leggere i backup:",
    "No backups found": "Nessun backup trovato",
    "Restore failed:": "Ripristino non riuscito:",
    "From the backups: {#} like{s}, +{#} visits": "Dai backup: {1} like, +{3} {3:visita|visite}",
    "Lyrics only": "Solo testo",
    "My songs: only you see it": "Le mie canzoni: solo tu la vedi",
    "Proposed to the band with your next \u21BB Sync": "Proposta alla band con il tuo prossimo \u21BB Sync",
    "\u{1F4E4} Proposed": "\u{1F4E4} Proposta",
    "The band's song changed since you copied it": "La canzone della band \xE8 cambiata da quando l'hai copiata",
    "\u{1F504} Band changed": "\u{1F504} Band cambiata",
    "Harp (key from the band key)": "Armonica (tonalit\xE0 ricavata da quella della band)",
    "\u{1F3A4} Lyrics only: the chord reader shows the words without chords": "\u{1F3A4} Solo testo: il lettore accordi mostra le parole senza accordi",
    "\u{1F3A4} Lyrics": "\u{1F3A4} Testo",
    "\u2713 Ready (the audience can request it in Live)": "\u2713 Pronta (il pubblico pu\xF2 richiederla in Live)",
    "Lyrics only: the chord reader shows the words without chords": "Solo testo: il lettore accordi mostra le parole senza accordi",
    "Original": "Originale",
    "Chord Sheet (CRD) \u2014 if filled in, this song opens in-app": "Spartito (CRD) \u2014 se compilato, questa canzone si apre nell'app",
    "This song already exists:": "Questa canzone c'\xE8 gi\xE0:",
    "Similar songs:": "Canzoni simili:",
    "\u2713 already in this band": "\u2713 gi\xE0 in questa band",
    "\u{1F464} already in My songs": "\u{1F464} gi\xE0 nelle Mie canzoni",
    "\u{1F648} hidden here: tap to bring back": "\u{1F648} nascosta qui: tocca per ripristinarla",
    "\u{1F4DA} tap to use it": "\u{1F4DA} tocca per usarla",
    "\u{1F464} {}'s: tap to use it": "\u{1F464} di {}: tocca per usarla",
    "Use the song that already exists? The chords in this form are not kept.": "Usare la canzone che c'\xE8 gi\xE0? Gli accordi in questo modulo non vengono tenuti.",
    '"{}" is already in this band. Add it again as a separate song?': '"{}" \xE8 gi\xE0 in questa band. Aggiungerla di nuovo come canzone separata?',
    '"{}" is already in your \u{1F464} My songs. Add it again as a separate song?': '"{}" \xE8 gi\xE0 nelle tue \u{1F464} Mie canzoni. Aggiungerla di nuovo come canzone separata?',
    '"{}" already exists, hidden in this band. Add it again as a separate song?': '"{}" c\'\xE8 gi\xE0, nascosta in questa band. Aggiungerla di nuovo come canzone separata?',
    '"{}" already exists in \u{1F4DA} Other songs. Add it again as a separate song?': '"{}" c\'\xE8 gi\xE0 in \u{1F4DA} Altre canzoni. Aggiungerla di nuovo come canzone separata?',
    "\u{1F648} Hidden in this band": "\u{1F648} Nascoste in questa band",
    "Can't read the song list \u2014 check the connection": "Impossibile leggere l'elenco delle canzoni \u2014 controlla la connessione",
    "Every other song": "Tutte le altre canzoni",
    "No band plays it": "Nessuna band la suona",
    "In {}": "In {}",
    "\u2026and {} more: search to narrow": "\u2026e altre {}: cerca per restringere",
    "Bring back": "Ripristina",
    "Check for answers": "Controlla le risposte",
    "\u{1F4E4} My proposals": "\u{1F4E4} Le mie proposte",
    "{} \xB7 {} \xB7 {#} change{s}": "{1} \xB7 {2} \xB7 {3} {4:modifica|modifiche}",
    "Chords": "Accordi",
    "\u2713 applies": "\u2713 si applica",
    "Reply (optional)": "Risposta (facoltativa)",
    "\u2713 Accept ticked": "\u2713 Accetta selezionate",
    "\u2715 Reject all": "\u2715 Rifiuta tutto",
    "\u2713 Accept": "\u2713 Accetta",
    "Skip": "Salta",
    "\u2795 New setlist": "\u2795 Nuova scaletta",
    "\u{1F5D1} Delete setlist": "\u{1F5D1} Elimina scaletta",
    "\u270E Setlist": "\u270E Scaletta",
    "no longer in the band": "non \xE8 pi\xF9 nella band",
    "\u26A0 changed meanwhile": "\u26A0 cambiata nel frattempo",
    "use proposed": "usa la proposta",
    "keep current": "tieni l'attuale",
    "\u201C{}\u201D to": "\u201C{}\u201D in",
    "Other bands are listed where you're a lead. Move removes it from here{}.": "Le altre band sono elencate dove sei leader. Sposta la toglie da qui{}.",
    "These sign-ins look like two different people.": "Questi accessi sembrano due persone diverse.",
    "Until they match, the app uses the lower role.": "Finch\xE9 non corrispondono, l'app usa il ruolo pi\xF9 basso.",
    "Sign out of Firebase": "Esci da Firebase",
    "Change token": "Cambia token",
    "(songs and setlists, private repo {}/{})": "(canzoni e scalette, repository privato {}/{})",
    "(Live: audience page, requests)": "(Live: pagina del pubblico, richieste)",
    "Your bands": "Le tue band",
    "You aren't in any band yet \u2014 ask the admin.": "Non sei ancora in nessuna band \u2014 chiedi all'admin.",
    "Check for new proposals": "Controlla nuove proposte",
    "{} \xB7 {} open": "{} \xB7 {} aperte",
    "{#} songs \xB7 {#} member{s}": "{1} {1:canzone|canzoni} \xB7 {2} {3:membro|membri}",
    "\u270E Rename": "\u270E Rinomina",
    "Open": "Apri",
    "Remove from this band": "Togli da questa band",
    "Remove from the catalogue and every band, for good": "Togli dal catalogo e da ogni band, per sempre",
    "\u{1F5D1} Delete for good": "\u{1F5D1} Elimina per sempre",
    "Bands": "Band",
    "Catalogue": "Catalogo",
    "Estimated total duration (a song with no time counts as {})": "Durata totale stimata (una canzone senza durata conta {})",
    "Only songs no band plays or hidden everywhere": "Solo canzoni che nessuna band suona o nascoste ovunque",
    "All songs": "Tutte le canzoni",
    "\u{1F50D} Review chord sheets": "\u{1F50D} Controlla spartiti",
    "Checks every sheet in songs.json (labels, header lines, spelling, spacing, tab blocks, broken chord rows, wide lines, key). Nothing changes until you fix.": "Controlla ogni spartito in songs.json (etichette, intestazioni, grafia, spazi, blocchi tab, righe di accordi spezzate, righe larghe, tonalit\xE0). Nulla cambia finch\xE9 non correggi.",
    "songs with something to fix or check \xB7 {} can be tidied": "canzoni con qualcosa da correggere o controllare \xB7 {} sistemabili",
    "Fix all only makes the safe fixes. Flagged lines are fixed per song: \u270E \u2192 \u2922 Full editor \u2192 \u{1F50D} Review.": "Correggi tutto fa solo le correzioni sicure. Le righe segnalate si correggono canzone per canzone: \u270E \u2192 \u2922 Editor completo \u2192 \u{1F50D} Controlla.",
    "played as \u2192": "suonata come \u2192",
    "The key the song was originally recorded in. The text here is in this key": "La tonalit\xE0 in cui la canzone \xE8 stata registrata in origine. Il testo qui \xE8 in questa tonalit\xE0",
    "Filter this view by chord sheet \u2014 doesn't change the setlist": "Filtra questa vista per spartito \u2014 non cambia la scaletta",
    "Print setlist": "Stampa scaletta",
    "+ Add Section": "+ Aggiungi sezione",
    "+ Add Songs": "+ Aggiungi canzoni",
    "Swap to {}": "Passa a {}",
    "Remove alternate": "Togli alternativa",
    "alt: {}": "alt: {}",
    "+ alternate": "+ alternativa",
    "Click to select \u2014 new songs and sections are inserted right after the selected item": "Tocca per selezionare \u2014 nuove canzoni e sezioni vengono inserite subito dopo l'elemento selezionato",
    "Go to position #": "Vai alla posizione #",
    "Remove from setlist": "Togli dalla scaletta",
    "Remove section heading (songs stay, and join the section above)": "Togli il titolo della sezione (le canzoni restano e passano alla sezione sopra)",
    "{#} song{s}": "{1} {2:canzone|canzoni}",
    "\u2713 Add": "\u2713 Aggiungi",
    "Key": "Tonalit\xE0",
    "As checked when the snapshot was taken": "Come verificato quando \xE8 stata fatta l'istantanea",
    "{} from where you set the venue": "{} da dove hai impostato il locale",
    "\u{1F4CD} In the audience": "\u{1F4CD} Tra il pubblico",
    "\u26A0 Not in the audience \xB7 {}": "\u26A0 Non tra il pubblico \xB7 {}",
    "Checking your role in this band\u2026": "Controllo il tuo ruolo in questa band\u2026",
    "{} is for {}'s leads.": "{}: solo per i leader di {}.",
    "You're signed in as": "Hai effettuato l'accesso come",
    "Sign out": "Esci",
    "Couldn't load: {}": "Impossibile caricare: {}",
    "\u2764 Likes": "\u2764 Like",
    "Make a setlist of the songs played, in order": "Crea una scaletta delle canzoni suonate, in ordine",
    "\u29C9 Save as setlist": "\u29C9 Salva come scaletta",
    "A PDF of this snapshot to share with the band": "Un PDF di questa istantanea da condividere con la band",
    "Delete this snapshot": "Elimina questa istantanea",
    "\u{1F5D1} Delete": "\u{1F5D1} Elimina",
    "No requests": "Nessuna richiesta",
    "Couldn't list the archive: {}": "Impossibile elencare l'archivio: {}",
    "Forget the current and earlier songs": "Dimentica la canzone attuale e le precedenti",
    "Clear": "Cancella",
    "Bring back likes and visits from the Firebase backups into the all-time totals": "Riporta like e visite dai backup Firebase nei totali di sempre",
    "Set every song's likes back to zero": "Riporta a zero i like di ogni canzone",
    "Reset": "Azzera",
    "tab to manage past gigs": "per gestire le serate passate",
    "Make a past gig from a setlist (its songs, name and image), and add likes, requests and comments from a \u{1F4F8} snapshot or the live": "Crea una serata passata da una scaletta (canzoni, nome e immagine), e aggiungi like, richieste e commenti da un'istantanea \u{1F4F8} o dal live",
    "+ New past gig": "+ Nuova serata passata",
    "\u270E on a gig edits it \u2014 setlist, name, date, or add likes, requests and comments from a snapshot or tonight": "\u270E su una serata la modifica \u2014 scaletta, nome, data, o aggiunge like, richieste e commenti da un'istantanea o da stasera",
    "\u{1F5C2} On the audience page": "\u{1F5C2} Nella pagina del pubblico",
    "\u{1F5C2} Past gigs on the audience page": "\u{1F5C2} Serate passate nella pagina del pubblico",
    "Chosen in the Live tab": "Scelta nella scheda Live",
    "\u{1F3B5} No setlist": "\u{1F3B5} Nessuna scaletta",
    "\u{1F3B5} Choose a setlist in the Live tab": "\u{1F3B5} Scegli una scaletta nella scheda Live",
    "Requested by": "Richiesta da",
    "Stop the live and save its {#} song{s} as a {} setlist?": "Fermare il live e salvare {1} {2:canzone|canzoni} come scaletta ({3})?",
    '\u21BB Sync "{}" now?\n\nCancel keeps it on this iPad; it goes up with the next \u21BB Sync.': '\u21BB Sync di "{}" adesso?\n\nCon Annulla resta su questo iPad e parte con il prossimo \u21BB Sync.',
    "Not pushed \u2014 make it a past gig any time from the Gigs tab": "Non inviata \u2014 puoi farne una serata passata quando vuoi dalla scheda Serate",
    "In the audience": "Tra il pubblico",
    "Opened a friends link": "Ha aperto un link amici",
    "Also offer": "Offri anche",
    "Ready": "Pronte",
    "Not by Ready": "Pronte: no",
    "Tagged": "Per tag",
    "Not by tag": "Per tag: no",
    "Tag\u2026": "Tag\u2026",
    "What the audience page offers on top of the setlist (the setlist is always on it). Both on = Ready songs with that tag": "Cosa offre la pagina del pubblico oltre alla scaletta (che c'\xE8 sempre). Entrambi attivi = canzoni pronte con quel tag",
    "Anonymous": "Anonimo",
    "\u26A0 setlist changed \u2014 \u21BB Re-upload": "\u26A0 scaletta cambiata \u2014 \u21BB Ricarica",
    "Edit this past gig": "Modifica questa serata passata",
    "Remove from the audience page": "Togli dalla pagina del pubblico",
    "\u{1F4AC} General comments": "\u{1F4AC} Commenti generali",
    "{} \xB7 sent while nothing was published": "{} \xB7 inviato mentre non c'era niente pubblicato",
    "Make a new link to share with friends": "Crea un nuovo link da condividere con gli amici",
    "+ New link": "+ Nuovo link",
    "Remove this link: it stops marking people as friends": "Togli questo link: smette di segnare le persone come amici",
    "Sign in to Firebase": "Accedi a Firebase",
    "Use the email and password of the user you added in Firebase (Authentication \u2192 Users). You stay signed in on this device.": "Usa l'email e la password dell'utente che hai aggiunto in Firebase (Authentication \u2192 Users). Resti connesso su questo dispositivo.",
    "Password": "Password",
    "Firebase settings": "Impostazioni Firebase",
    "Sign in": "Accedi",
    "Show or hide these controls": "Mostra o nascondi questi controlli",
    "Play": "Suona",
    "Audience page": "Pagina del pubblico",
    "Save the audience page, requests and likes to the GitHub archive": "Salva pagina del pubblico, richieste e like nell'archivio GitHub",
    "Saved live snapshots": "Istantanee live salvate",
    "Sign out of Firebase on this iPad": "Esci da Firebase su questo iPad",
    "Archive": "Archivio",
    "\u{1F4F8} Snapshot live": "\u{1F4F8} Istantanea live",
    "\u{1F5C2} Show past": "\u{1F5C2} Mostra passate",
    "Remove the image": "Togli l'immagine",
    "QR popup: edit the link, print 1\u20138 cards per A4 (in Italian)": "Popup QR: modifica il link, stampa da 1 a 8 biglietti per A4 (in italiano)",
    "Audience page \u2014 scan to request": "Pagina del pubblico \u2014 inquadra per richiedere",
    "\u2922 Show big": "\u2922 Ingrandisci",
    "Group requests by song (most requested first), or list each one by the time it was sent": "Raggruppa le richieste per canzone (le pi\xF9 richieste prima), o elencale una per una per ora di invio",
    "Delete all requests and the played list \u2014 do this before each gig": "Elimina tutte le richieste e la lista delle suonate \u2014 fallo prima di ogni serata",
    "Clear requests": "Cancella richieste",
    "Back to pending": "Torna in attesa",
    "Delete this request": "Elimina questa richiesta",
    "All back to pending": "Tutte di nuovo in attesa",
    "Dismiss all": "Scarta tutte",
    "\u{1F464} Anonymous": "\u{1F464} Anonimo",
    "Delete all {} requests": "Elimina tutte le {} richieste",
    "Hide done ({#})": "Nascondi fatte ({})",
    "Requested, liked or played, not in this setlist": "Richieste, piaciute o suonate, non in questa scaletta",
    "Loading\u2026": "Caricamento\u2026",
    "No songs here": "Nessuna canzone qui",
    "No proposals yet \u2014 a \u21BB Sync sends your song and setlist changes here": "Ancora nessuna proposta \u2014 un \u21BB Sync manda qui le tue modifiche a canzoni e scalette",
    "Reading\u2026": "Lettura\u2026",
    "already in the band": "gi\xE0 nella band",
    "Shown: current \u2192 both combined": "Mostrato: attuale \u2192 entrambe combinate",
    "\xB7 the song itself: every band that plays it sees this": "\xB7 la canzone stessa: ogni band che la suona vede questo",
    "No open proposals": "Nessuna proposta aperta",
    "not ticked by default": "non selezionata di default",
    "already gone": "gi\xE0 eliminata",
    "already there": "gi\xE0 presente",
    "no longer there": "non c'\xE8 pi\xF9",
    "Signed in, but not on this band's Firebase list yet: change the role (or remove and add) to put them there": "Ha fatto l'accesso, ma non \xE8 ancora nella lista Firebase di questa band: cambia il ruolo (o togli e aggiungi) per metterlo l\xEC",
    "not on Firebase yet": "non ancora su Firebase",
    "No GitHub login yet: they enter their token once": "Nessun login GitHub ancora: inserisce il suo token una volta",
    "no GitHub": "niente GitHub",
    "Another Firebase account recorded the same GitHub login: someone signed in to Firebase as one person with another person's GitHub token on the same device": "Un altro account Firebase ha registrato lo stesso login GitHub: qualcuno ha fatto l'accesso a Firebase come una persona con il token GitHub di un'altra sullo stesso dispositivo",
    "same GitHub login as another account": "stesso login GitHub di un altro account",
    "No members yet": "Ancora nessun membro",
    "No songs match": "Nessuna canzone corrisponde",
    "Fix": "Correggi",
    "\u2922 Expand all": "\u2922 Espandi tutto",
    "\u2921 Collapse all": "\u2921 Comprimi tutto",
    "No songs": "Nessuna canzone",
    "\u2713 In setlist": "\u2713 In scaletta",
    "\u2715 Remove": "\u2715 Togli",
    "Artist\u2026": "Artista\u2026",
    "No songs to add": "Nessuna canzone da aggiungere",
    "\u{1F4CD} No location": "\u{1F4CD} Nessuna posizione",
    "Set the venue location to check": "Imposta la posizione del locale per controllare",
    "\u{1F4CD} Venue not set": "\u{1F4CD} Locale non impostato",
    "\u{1F64B} Load requests": "\u{1F64B} Carica richieste",
    "\u{1F3B6} Played (Now playing history)": "\u{1F3B6} Suonate (cronologia Ora suoniamo)",
    "No archived requests yet \u2014 tap \u{1F4F8} Snapshot live in the Live tab to save one": "Ancora nessuna richiesta archiviata \u2014 tocca \u{1F4F8} Istantanea live nella scheda Live per salvarne una",
    "(not started \u2014 opening a song changes nothing)": "(non iniziato \u2014 aprire una canzone non cambia nulla)",
    "(shown once published)": "(visibile una volta pubblicato)",
    "No likes or comments yet": "Ancora nessun like o commento",
    "\u{1F4AC} General comments need the new Firebase rules \u2014 paste them again (setup guide, step 3)": "\u{1F4AC} I commenti generali richiedono le nuove regole Firebase \u2014 incollale di nuovo (guida, passo 3)",
    "Set here": "Imposta qui",
    "Mark the song played (settles all its requests)": "Segna la canzone come suonata (chiude tutte le sue richieste)",
    "\u2713 Played": "\u2713 Suonata",
    "Mark played (a song you played) or done": "Segna come suonata (una canzone che hai suonato) o fatta",
    "Mark all played or done": "Segna tutte come suonate o fatte",
    "\xB7 current": "\xB7 attuale",
    "(untitled)": "(senza titolo)",
    "(unnamed)": "(senza nome)",
    "Settings differ (tag colours, tuning or totals)": "Impostazioni diverse (colori dei tag, accordatura o totali)",
    "Update check only works on the published app": "Il controllo aggiornamenti funziona solo sull'app pubblicata",
    "Couldn't check for updates (offline?)": "Impossibile cercare aggiornamenti (offline?)",
    "No songs match your search": "Nessuna canzone corrisponde alla ricerca",
    "No \u{1F464} songs of yours here": "Nessuna tua canzone \u{1F464} qui",
    "Every song is \u2713 Ready": "Tutte le canzoni sono \u2713 Pronte",
    "No \u2713 Ready songs with chords yet": "Ancora nessuna canzone \u2713 Pronta con accordi",
    "No \u2713 Ready songs without chords": "Nessuna canzone \u2713 Pronta senza accordi",
    "No \u2713 Ready songs yet": "Ancora nessuna canzone \u2713 Pronta",
    "No songs with chords yet": "Ancora nessuna canzone con accordi",
    "No songs without chords": "Nessuna canzone senza accordi",
    "Put your version into the band's song (with your next \u21BB Sync)": "Metti la tua versione nella canzone della band (con il prossimo \u21BB Sync)",
    "Add this song of yours to the band (with your next \u21BB Sync)": "Aggiungi questa tua canzone alla band (con il prossimo \u21BB Sync)",
    "Withdraw the proposal": "Ritira la proposta",
    "Propose your changes to the band's song (sent with your next \u21BB Sync)": "Proponi le tue modifiche alla canzone della band (inviate con il prossimo \u21BB Sync)",
    "Propose this song to the band (sent with your next \u21BB Sync)": "Proponi questa canzone alla band (inviata con il prossimo \u21BB Sync)",
    "\u21A9 Withdraw": "\u21A9 Ritira",
    "Delete this song of yours": "Elimina questa tua canzone",
    "Hide from this band (\u{1F4DA} Other songs brings it back)": "Nascondi in questa band (la ripristini da \u{1F4DA} Altre canzoni)",
    "Move to \u{1F464} My songs (the same song), or copy it": "Sposta in \u{1F464} Le mie canzoni (la stessa canzone), o copiala",
    "Edit": "Modifica",
    "Delete": "Elimina",
    "\u{1F648} hidden in this band": "\u{1F648} nascosta in questa band",
    "no band": "nessuna band",
    "\u{1F4E4} Propose bringing back": "\u{1F4E4} Proponi di ripristinarla",
    "Add it to this band (\u21BB Sync to share)": "Aggiungila a questa band (\u21BB Sync per condividerla)",
    "Propose it to this band (sent with your next \u21BB Sync)": "Proponila a questa band (inviata con il prossimo \u21BB Sync)",
    "+ Band": "+ Band",
    "You already have a \u{1F464} song with this title.": "Hai gi\xE0 una canzone \u{1F464} con questo titolo.",
    "Proposed: it goes to the band's leads with your next \u21BB Sync": "Proposta: va ai leader della band con il tuo prossimo \u21BB Sync",
    "Proposal withdrawn (with your next \u21BB Sync)": "Proposta ritirata (con il tuo prossimo \u21BB Sync)",
    "Proposal withdrawn": "Proposta ritirata",
    "\u2795 Setlist": "\u2795 Scaletta",
    "\u{1F5D1} Setlist": "\u{1F5D1} Scaletta",
    "\u23F3 Waiting for a lead": "\u23F3 In attesa di un leader",
    "Your band has this version meanwhile.": "Intanto la tua band ha questa versione.",
    "\u2715 Take back": "\u2715 Ritira",
    "Taken back": "Ritirata",
    "Take this back? The band goes back to the shared version of the song.": "Ritirarla? La band torna alla versione comune della canzone.",
    "Couldn't take it back: {}": "Impossibile ritirarla: {}",
    "\u29C9 Make it that band's own copy": "\u29C9 Fanne una copia solo di quella band",
    "Confirm": "Conferma",
    "For a change to a song itself, the admin chooses per song: accept it for every band, reject it, or make it that band's own copy.": "Per una modifica alla canzone in s\xE9, l'admin sceglie canzone per canzone: accettarla per tutte le band, rifiutarla o farne una copia solo di quella band.",
    "\u2713 Accept for every band": "\u2713 Accetta per tutte le band",
    "\u2715 Reject": "\u2715 Rifiuta",
    "\u29C9 Your band has its own copy now": "\u29C9 La tua band ora ha la sua copia",
    "{} has its own copy now": "{} ora ha la sua copia",
    "\u23F3 Waiting for the admin": "\u23F3 In attesa dell'admin",
    "No proposals yet \u2014 your changes to a song's title, artist, tags, original key or chords go to the admin and show here": "Ancora nessuna proposta \u2014 le tue modifiche a titolo, artista, tag, tonalit\xE0 originale o accordi di una canzone vanno all'admin e compaiono qui",
    "{#} song change{s} waiting for the admin's OK.": "{1} {2:modifica a una canzone in attesa|modifiche a canzoni in attesa} dell'ok dell'admin.",
    "Waiting for the admin's OK": "In attesa dell'ok dell'admin",
    "The admin didn't accept this: \u2715 Discard goes back to the shared version": "L'admin non ha accettato la modifica: \u2715 Scarta torna alla versione comune",
    "The songs themselves": "Le canzoni in s\xE9",
    ": once a song is in the list, a change to its title, artist, tags, original key or chords waits for the": ": quando una canzone \xE8 gi\xE0 in elenco, una modifica a titolo, artista, tag, tonalit\xE0 originale o accordi aspetta l'",
    ", for leads too: your band plays the new version meanwhile, the others the old one. Not accepted, the change disappears, or the admin makes it your band's own copy. The band's own key, harp, Ready and duration never go to the admin.": ", anche se la fa un leader: intanto la tua band suona la versione nuova, le altre la vecchia. Se non \xE8 accettata la modifica sparisce, o l'admin ne fa una copia solo della tua band. Tonalit\xE0 della band, armonica, Pronta e durata non passano mai dall'admin.",
    "\u2713 Accepted": "\u2713 Accettata",
    "\u25D0 Partly accepted": "\u25D0 Accettata in parte",
    "\u2715 Not accepted": "\u2715 Non accettata",
    "\u2014 the edits combine": "\u2014 le modifiche si combinano",
    "Proposal rejected": "Proposta rifiutata",
    "(end of section)": "(fine sezione)",
    "missing song": "canzone mancante",
    "at the top": "in cima",
    "plays the alternate": "suona l'alternativa",
    "plays the main song": "suona la canzone principale",
    "no alternate": "nessuna alternativa",
    "This band's setlists": "Scalette di questa band",
    "This band (a duplicate)": "Questa band (un duplicato)",
    "\u{1F464} My setlists": "\u{1F464} Le mie scalette",
    "My setlists": "Le mie scalette",
    "Reading your bands\u2026": "Leggo le tue band\u2026",
    "Add your GitHub token to see your bands.": "Aggiungi il tuo token GitHub per vedere le tue band.",
    "Enter your email and password": "Inserisci email e password",
    "Signing in\u2026": "Accesso in corso\u2026",
    "Changed meanwhile \u2014 reloaded, try again": "Cambiato nel frattempo \u2014 ricaricato, riprova",
    "Loading the data repo\u2026": "Carico il repository dati\u2026",
    "\u21BB Scan again": "\u21BB Controlla di nuovo",
    "Empty sheet": "Spartito vuoto",
    "No chords found": "Nessun accordo trovato",
    "\u2303 Less": "\u2303 Meno",
    "\u270E Edit": "\u270E Modifica",
    "Add !": "Aggiungi !",
    "Nothing to tidy": "Niente da sistemare",
    "(save the song first to use it)": "(salva prima la canzone per usarlo)",
    "Edit Section": "Modifica sezione",
    "Edit section": "Modifica sezione",
    "Section saved": "Sezione salvata",
    "\u{1F64B} Requests section": "\u{1F64B} Sezione richieste",
    "\u2728 Encore section": "\u2728 Sezione bis",
    "\u2728 Encore": "\u2728 Bis",
    "\u2728 More": "\u2728 Altre",
    "Ready songs not in the setlist and not played yet": "Canzoni pronte fuori scaletta e non ancora suonate",
    "Encore": "Bis",
    "requests section": "sezione richieste",
    "not a requests section": "non pi\xF9 sezione richieste",
    "encore section": "sezione bis",
    "not an encore section": "non pi\xF9 sezione bis",
    "Songs to pick from at the end; if requested they count as not planned": "Canzoni tra cui scegliere alla fine; se richieste contano come fuori scaletta",
    "Songs to pick from at the end. If someone requests one, it shows with the requests like a song outside the setlist, so you can play it earlier. Going to the next song opens the Live tab here, to choose.": "Canzoni tra cui scegliere alla fine. Se qualcuno ne chiede una, compare tra le richieste come una canzone fuori scaletta, cos\xEC puoi suonarla prima. Passando alla canzone successiva la scheda Live si apre qui, per scegliere.",
    "Normal section": "Sezione normale",
    "Text to read": "Testo da leggere",
    "Shown when the section starts, before its first song": "Compare quando inizia la sezione, prima della prima canzone",
    "During a live only the lead sees it: it never goes to the followers or the audience page.": "Durante un live lo vede solo il leader: non arriva mai a chi segue n\xE9 alla pagina del pubblico.",
    "Go on \u2192": "Avanti \u2192",
    "Read this section's text": "Leggi il testo di questa sezione",
    "While a live runs, the Live tab lists here the requests and messages still waiting that aren't in the setlist. Going to the next song opens it, if any are waiting. It can't hold songs.": "Mentre un live \xE8 in corso, la scheda Live elenca qui le richieste e i messaggi ancora in attesa che non sono in scaletta. Passando alla canzone successiva si apre, se ce ne sono. Non pu\xF2 contenere canzoni.",
    "While a live runs, lists the requests waiting that aren't in the setlist": "Mentre un live \xE8 in corso, elenca le richieste in attesa che non sono in scaletta",
    "Requested, already in the setlist ({#})": "Richieste gi\xE0 in scaletta ({})",
    "Requests not in the setlist show here while a live runs": "Le richieste fuori scaletta compaiono qui mentre un live \xE8 in corso",
    "Section added": "Sezione aggiunta",
    "Change image": "Cambia immagine",
    "Add image": "Aggiungi immagine",
    "Edit Setlist": "Modifica scaletta",
    "Setlist updated": "Scaletta aggiornata",
    "Setlist created": "Scaletta creata",
    "all songs": "tutte le canzoni",
    "GitHub unreachable": "GitHub non raggiungibile",
    "Location permission denied \u2014 allow it for this site in Settings": "Permesso posizione negato \u2014 consentilo per questo sito nelle Impostazioni",
    "Couldn't get your location": "Impossibile ottenere la posizione",
    "Wrong email or password": "Email o password sbagliate",
    "Too many attempts \u2014 try again in a few minutes": "Troppi tentativi \u2014 riprova tra qualche minuto",
    "Sign-in failed": "Accesso non riuscito",
    "Not signed in": "Non connesso",
    "a lead": "un leader",
    "a mate": "un membro",
    "not a member": "non membro",
    "Unknown song": "Canzone sconosciuta",
    "\u{1F64B} Request": "\u{1F64B} Richiesta",
    "\u{1F4AC} Message": "\u{1F4AC} Messaggio",
    "Both fields are needed": "Servono entrambi i campi",
    "Sign out of Firebase on this device? The audience page stays as it is; you will not get requests here until you sign in again.": "Uscire da Firebase su questo dispositivo? La pagina del pubblico resta com'\xE8; non riceverai richieste qui finch\xE9 non accedi di nuovo.",
    "\u{1F4E1} Lead": "\u{1F4E1} Leader",
    "\u{1F4E1} Following": "\u{1F4E1} Seguo",
    "\u{1F4E1} Lead \u{1F30D}": "\u{1F4E1} Leader \u{1F30D}",
    "\u{1F4E1} Following \u{1F30D}": "\u{1F4E1} Seguo \u{1F30D}",
    "\u{1F4E1} Lead or follow": "\u{1F4E1} Guida o segui",
    "Lead or follow": "Guida o segui",
    "Leading now:": "Leader adesso:",
    "You are leading": "Il leader sei tu",
    "\u{1F4E1} Leading, tap to stop": "\u{1F4E1} Leader, tocca per smettere",
    "\u{1F442} Following, tap to stop": "\u{1F442} Segui, tocca per smettere",
    "following, tap to stop": "lo segui, tocca per smettere",
    "not leading right now": "non \xE8 leader adesso",
    "\u{1F30D} Everyone": "\u{1F30D} Tutti",
    "With Global lead on, anyone can follow you: other bands and guests too. They see your name and the song you have open.": "Con Leader globale attivo chiunque pu\xF2 seguirti, anche altre band e ospiti. Vedono il tuo nome e la canzone che hai aperta.",
    "Translation": "Traduzione",
    "The words translated, for the translation screen": "Il testo tradotto, per lo schermo traduzione",
    "Paste the translated words here": "Incolla qui il testo tradotto",
    "The translation screen (\u{1F4E1} menu) shows this. A song without a translation shows the original words.": "Lo mostra lo schermo traduzione (menu \u{1F4E1}). Una canzone senza traduzione mostra il testo originale.",
    "\u{1F310} Translation screen": "\u{1F310} Schermo traduzione",
    "Translation screen:": "Schermo traduzione:",
    "Translation screen": "Schermo traduzione",
    "\u{1F310} Translation": "\u{1F310} Traduzione",
    'Open this on the other device: it needs no account. It shows only the words of the song you have open, translated. Keep Global lead on, and "\u{1F4E1} Lead: songs + scroll" in \u22EF \u2192 Options to make it scroll with you.': 'Aprilo sull\'altro dispositivo: non serve un account. Mostra solo il testo della canzone che hai aperta, tradotto. Tieni attivo il Leader globale, e "\u{1F4E1} Leader: canzoni + scorrimento" in \u22EF \u2192 Opzioni per farlo scorrere con te.',
    ": another device that shows only the words of the song you have open, translated. In the \u{1F4E1} menu switch on Global lead, tap": ": un altro dispositivo che mostra solo il testo della canzone che hai aperta, tradotto. Nel menu \u{1F4E1} attiva il Leader globale, tocca",
    "and scan the code with that device; there you pick who to follow and the language. The translations are yours to paste: \u270E a song,": "e inquadra il codice con quel dispositivo; l\xEC scegli chi seguire e la lingua. Le traduzioni le incolli tu: \u270E una canzone,",
    ". A song without one shows the original words.": ". Una canzone senza traduzione mostra il testo originale.",
    "\u2699 Options": "\u2699 Opzioni",
    "Tap one to change it.": "Tocca una scelta per cambiarla.",
    "Player": "Lettore",
    "Songs table": "Tabella canzoni",
    "Leading": "Leader",
    "Player, songs table, leading, language": "Lettore, tabella canzoni, leader, lingua",
    "Verse, Chorus, Bridge\u2026 in the chord reader. The sheet itself keeps them": "Strofa, ritornello, bridge\u2026 nel lettore accordi. Lo spartito li conserva",
    "Section labels shown (Verse, Chorus\u2026)": "Nomi delle sezioni visibili (Verse, Chorus\u2026)",
    "Section labels hidden (Verse, Chorus\u2026)": "Nomi delle sezioni nascosti (Verse, Chorus\u2026)",
    "\u{1F30D} Global lead: on": "\u{1F30D} Leader globale: attivo",
    "\u{1F30D} Global lead: off": "\u{1F30D} Leader globale: spento",
    "Tap a name to follow": "Tocca un nome per seguirlo",
    "{} is already leading. Lead instead?": "{} \xE8 gi\xE0 leader. Vuoi prendere il suo posto?",
    "Lead off": "Non sei pi\xF9 leader",
    "Follow off": "Non segui pi\xF9 nessuno",
    "\u{1F4E1} Lead on: songs you open open on the followers' devices": "\u{1F4E1} Leader attivo: le canzoni che apri si aprono sui dispositivi di chi ti segue",
    "\u{1F4E1} Following the band's leader": "\u{1F4E1} Segui il leader della band",
    "\u{1F4E1} Following {}": "\u{1F4E1} Segui {}",
    "\u{1F4E1} {} is leading now: your Lead is off": "\u{1F4E1} Adesso il leader \xE8 {}: tu non lo sei pi\xF9",
    "\u{1F4E1} You can't lead yet: the admin has to paste the new Firebase rules": "\u{1F4E1} Non puoi ancora essere leader: l'admin deve incollare le nuove regole Firebase",
    "\u{1F30D} You can't lead everyone yet: the admin has to paste the new Firebase rules": "\u{1F30D} Non puoi ancora essere leader globale: l'admin deve incollare le nuove regole Firebase",
    "\u{1F30D} Global lead on: whoever taps your name opens the songs you open": "\u{1F30D} Leader globale attivo: chi tocca il tuo nome apre le canzoni che apri tu",
    "\u{1F30D} Global lead: couldn't send the song:": "\u{1F30D} Leader globale: impossibile inviare la canzone:",
    "Guest mode: nobody is signed in here, so this device has no songs of its own. Tap a name to follow: the songs they open open here.": "Modalit\xE0 ospite: qui nessuno ha fatto l'accesso, quindi questo dispositivo non ha canzoni sue. Tocca un nome per seguirlo: le canzoni che apre si aprono qui.",
    "While you lead: your scrolling in the chord reader moves the sheet on the followers' devices too (\u{1F4E1} Lead and Global lead)": "Quando sei leader: il tuo scorrimento nel lettore accordi sposta il testo anche sui dispositivi di chi ti segue (\u{1F4E1} Leader e Leader globale)",
    "\u{1F442} Follow": "\u{1F442} Segui",
    "\u{1F4E1} Follow the lead": "\u{1F4E1} Segui il leader",
    "Connected": "Connesso",
    "Not connected, retrying\u2026": "Non connesso, riprovo\u2026",
    "Connecting\u2026": "Connessione\u2026",
    "Now:": "Ora:",
    "Nobody is leading right now": "Nessun leader attivo in questo momento",
    "In a band? Add your GitHub token in \u22EF \u2192 \u{1F464} Account.": "Sei in una band? Aggiungi il tuo token GitHub in \u22EF \u2192 \u{1F464} Account.",
    "\u{1F4E1} Lead: songs + scroll": "\u{1F4E1} Leader: canzoni + scorrimento",
    "\u{1F4E1} Lead: songs only": "\u{1F4E1} Leader: solo canzoni",
    "\u{1F4E1} Lead with scroll: followers' sheets move with yours": "\u{1F4E1} Leader con scorrimento: il testo di chi ti segue si muove con il tuo",
    "\u{1F4E1} Lead: songs only, followers scroll themselves": "\u{1F4E1} Leader: solo canzoni, chi ti segue scorre da s\xE9",
    "Global lead off": "Leader globale spento",
    "\u{1F4E1} Global lead: permission denied \u2014 paste the new Firebase rules": "\u{1F4E1} Leader globale: permesso negato \u2014 incolla le nuove regole Firebase",
    "\u{1F4E1} \u201C{}\u201D from {}": "\u{1F4E1} \u201C{}\u201D da {}",
    "\u{1F4E1} \u201C{}\u201D has no chord sheet": "\u{1F4E1} \u201C{}\u201D non ha lo spartito",
    "Token saved: loading your band\u2026": "Token salvato: carico la tua band\u2026",
    "\u{1F4E1} Following apps": "\u{1F4E1} App che seguono",
    "{} now \xB7 Global lead on": "{} ora \xB7 Leader globale attivo",
    "{} now \xB7 Global lead off": "{} ora \xB7 Leader globale spento",
    "\u25CF following now": "\u25CF sta seguendo",
    "last seen just now": "vista adesso",
    "last seen {} min ago": "vista {} min fa",
    "last seen {} h ago": "vista {} h fa",
    "No app has followed in the last 24 hours": "Nessuna app ha seguito nelle ultime 24 ore",
    "Sign in to Firebase (\u{1F464} Account) to see them": "Accedi a Firebase (\u{1F464} Account) per vederle",
    "Guest": "Ospite",
    "Audience page updated": "Pagina del pubblico aggiornata",
    "Requests open": "Richieste aperte",
    "Requests closed": "Richieste chiuse",
    "Nothing recorded in this snapshot.": "Niente registrato in questa istantanea.",
    "Fine serata off \u2014 the normal audience page is back": "Fine serata disattivata \u2014 torna la pagina del pubblico normale",
    "End the live: save the songs as a live setlist and push; Now playing disappears from the audience page": "Termina il live: salva le canzoni come scaletta live e la invia; Ora suoniamo sparisce dalla pagina del pubblico",
    "Start a live: songs you open in the chord reader are shown in Now playing, marked played on close, and saved as a setlist on Stop": "Inizia un live: le canzoni che apri nel lettore accordi appaiono in Ora suoniamo, sono segnate come suonate quando le chiudi e salvate come scaletta con Stop",
    "\u25CF Start": "\u25CF Inizia",
    "Couldn't load": "Impossibile caricare",
    "No likes yet": "Ancora nessun like",
    "\u21BB Re-upload": "\u21BB Ricarica",
    "Past gig updated": "Serata passata aggiornata",
    "Past gig created": "Serata passata creata",
    "Past gigs": "Serate passate",
    "None yet \u2014 upload a setlist or a snapshot above": "Ancora nessuna \u2014 carica una scaletta o un'istantanea qui sopra",
    "Empty: using the real link.": "Vuoto: uso il link originale.",
    "Link saved": "Link salvato",
    "Using the real link": "Uso il link originale",
    "Couldn't load the friends links": "Impossibile caricare i link amici",
    "Requests from people who opened one of these links show \u{1F46B}": "Le richieste di chi ha aperto uno di questi link mostrano \u{1F46B}",
    "No friends links yet": "Ancora nessun link amici",
    "Friends link": "Link amici",
    "QR code unavailable \u2014 use Copy": "QR code non disponibile \u2014 usa Copia",
    "\u25CF Connecting\u2026": "\u25CF Connessione\u2026",
    "\u25CF Offline \u2014 retrying": "\u25CF Offline \u2014 riprovo",
    "\u25CF Not connected": "\u25CF Non connesso",
    "\u25CB Not published": "\u25CB Non pubblicato",
    "\u25B8 Controls": "\u25B8 Controlli",
    "\u{1F4E3} Publish": "\u{1F4E3} Pubblica",
    "\u{1F3A4} Gig & venue": "\u{1F3A4} Serata e locale",
    "\u{1F4CD} Venue location not set \u2014 requests can't be checked": "\u{1F4CD} Posizione del locale non impostata \u2014 le richieste non si possono controllare",
    "\u{1F4F1} Audience page": "\u{1F4F1} Pagina del pubblico",
    "\u{1F440} Visits: couldn't load": "\u{1F440} Visite: impossibile caricare",
    "\u{1F440} Visits: loading\u2026": "\u{1F440} Visite: caricamento\u2026",
    "This live": "Questo live",
    "Last live": "Ultimo live",
    "This live: no visits yet": "Questo live: ancora nessuna visita",
    "Visits are counted per live from \u25CF Start": "Le visite si contano per live da \u25CF Inizia",
    "End the live: save the songs as a live setlist and push; requests and Now playing close on the audience page": "Termina il live: salva le canzoni come scaletta live e fai push; richieste e Ora suoniamo si chiudono nella pagina del pubblico",
    "Start the live: requests open and Now playing shows the songs you open": "Inizia il live: le richieste si aprono e Ora suoniamo mostra le canzoni che apri",
    "Most requested": "Pi\xF9 richieste",
    "By person": "Per persona",
    "Most relevant": "Pi\xF9 rilevanti",
    "Oldest first": "Prima le pi\xF9 vecchie",
    "Newest first": "Prima le pi\xF9 nuove",
    "No requests waiting": "Nessuna richiesta in attesa",
    "Publish a setlist to start taking requests": "Pubblica una scaletta per iniziare a ricevere richieste",
    "Mark played": "Segna suonata",
    "This setlist has no songs": "Questa scaletta non ha canzoni",
    "No setlist \u2014 the audience sees every ready song": "Nessuna scaletta \u2014 il pubblico vede tutte le canzoni pronte",
    "Unpublish": "Ritira",
    "Fine serata is on: the audience page thanks people and lists tonight's songs. Tap to show the normal page again": "Fine serata \xE8 attiva: la pagina del pubblico ringrazia ed elenca le canzoni di stasera. Tocca per tornare alla pagina normale",
    "Requests open by themselves on \u25CF Start and close on \u25A0 Stop and \u{1F319} Fine serata; this switch overrides that, e.g. for a break": "Le richieste si aprono da sole con \u25CF Inizia e si chiudono con \u25A0 Stop e \u{1F319} Fine serata; da qui le apri o chiudi a mano, es. per una pausa",
    "App language (this device only)": "Lingua dell'app (solo questo dispositivo)",
    "For a foot pedal that sends Up/Down keys. Off: the pedal scrolls the chord sheet. On: the chord reader auto-scrolls; a tap plays/pauses, a double press on Down/Up speeds up/slows down, holding a side scrolls, or at the bottom of a setlist song opens the next (Down) or previous (Up) one": "Per un pedale che invia i tasti Su/Gi\xF9. Spento: il pedale fa scorrere lo spartito. Acceso: il lettore scorre da solo; un tocco fa play/pausa, un doppio tocco su Gi\xF9/Su accelera/rallenta, tenendo premuto un lato si scorre o, in fondo a una canzone della scaletta, si apre la successiva (Gi\xF9) o la precedente (Su)",
    "Ready to play: the audience can request it in Live on top of the setlist; filter by it in the Songs tab": "Pronta da suonare: il pubblico pu\xF2 richiederla in Live oltre alla scaletta; filtrabile nella scheda Canzoni",
    "In My songs: only you see it; propose it to the band later": "In Le mie canzoni: solo tu la vedi; proponila alla band pi\xF9 avanti",
    "Only you see it; can use My songs": "Solo tu la vedi; pu\xF2 usare Le mie canzoni",
    "Collapse": "Comprimi",
    "Expand": "Espandi",
    "Rename": "Rinomina",
    "Up": "Su",
    "Down": "Gi\xF9",
    "Leave section (already last)": "Esci dalla sezione (gi\xE0 ultima)",
    "plays as {}": "suonata in {}",
    "Tags": "Tag",
    "No token yet.": "Ancora nessun token.",
    "Add your token": "Aggiungi il tuo token",
    "Not set up on this device \u2014 the": "Non configurato su questo dispositivo \u2014 la scheda",
    "tab sets it up.": "lo configura.",
    "\u23F8 Paused {}": "\u23F8 In pausa {}",
    "\u25B6 Auto {}": "\u25B6 Auto {}",
    "\xB7 {}, {}": "\xB7 {}, {}",
    "\u{1F4E5} Proposals ({})": "\u{1F4E5} Proposte ({})",
    "move": "spostarla",
    "copy": "copiarla",
    "proposal": "proposta",
    "tab shows what the leads decided (its badge counts new answers; \u{1F5D1} Clear takes an answered one off the list).": "mostra cosa hanno deciso i leader (il badge conta le nuove risposte; \u{1F5D1} Togli toglie una proposta con risposta dalla lista).",
    "; everyone reads": "; tutti leggono",
    ": they make a free GitHub account; invite them on the org's People page into": ": si fa un account GitHub gratuito; invitalo nella pagina People dell'organizzazione in",
    "or": "o",
    "and": "e",
    "; they make the token (see Using the app). If the org asks to approve tokens: org Settings \u2192 Personal access tokens.": "; si crea il token (vedi Usare l'app). Se l'organizzazione chiede di approvare i token: Settings dell'organizzazione \u2192 Personal access tokens.",
    ") let leads run the gig and mates read it; you paste them in the console when they change.": ") fanno gestire la serata ai leader e la fanno leggere ai membri; le incolli nella console quando cambiano.",
    "in the Songs toolbar (for the admin: the first section of the Admin tab, with the count on the tab button). Each change shows proposed vs now; where the band changed it meanwhile you pick (chords can": "nella barra delle Canzoni (per l'admin: la prima sezione della scheda Admin, con il conteggio sul pulsante). Ogni modifica mostra proposta e attuale; dove la band l'ha cambiata nel frattempo scegli tu (gli accordi possono fare",
    "leads": "leader",
    "mates": "membri",
    "\u2764 Likes & \u{1F64B} Requests": "\u2764 Like e \u{1F64B} Richieste",
    "\u2764 and \u{1F64B}": "\u2764 e \u{1F64B}",
    "\u2764 Likes only": "Solo \u2764 like",
    "\u{1F64B} Requests only": "Solo \u{1F64B} richieste",
    "No entries": "Nessuna voce",
    "The audience's requests and likes in Firebase now. Tap \u25B8 on a song to see, edit or remove them.": "Le richieste e i like del pubblico ora in Firebase. Tocca \u25B8 su una canzone per vederli, modificarli o toglierli.",
    "1 entry": "1 voce",
    "{} entries": "{} voci",
    "\u{1F4AC} Messages and other requests": "\u{1F4AC} Messaggi e altre richieste",
    "(not a song of this band: {})": "(non \xE8 una canzone di questa band: {})",
    "Sign in to Firebase (Live tab) to see the likes and requests": "Accedi a Firebase (scheda Live) per vedere like e richieste",
    "Firebase: permission denied (admin or lead sign-in needed)": "Firebase: permesso negato (serve l'accesso di un admin o di un leader)",
    "a phone": "un telefono",
    "Move to another song": "Sposta su un'altra canzone",
    "Remove": "Togli",
    "Remove this \u2764 like?": "Togliere questo \u2764 like?",
    "Remove this \u{1F64B} request?": "Togliere questa \u{1F64B} richiesta?",
    "Remove this message?": "Togliere questo messaggio?",
    "The request goes from the Gigs tab's list too.": "La richiesta viene tolta anche dall'elenco della scheda Serate.",
    "This can't be undone.": "Non si pu\xF2 annullare.",
    "Text (up to 200 characters):": "Testo (fino a 200 caratteri):",
    "Name (empty = no name):": "Nome (vuoto = nessun nome):",
    "Message (empty = none):": "Messaggio (vuoto = nessuno):",
    "The text can't be empty: use \u{1F5D1} to remove it": "Il testo non pu\xF2 essere vuoto: usa \u{1F5D1} per toglierlo",
    "Request changed": "Richiesta cambiata",
    'Moved to "{}"': 'Spostata su "{}"',
    "Removed": "Tolto",
    "Failed: {}": "Non riuscito: {}",
    "Local": "In locale",
    "Everything is up to date": "\xC8 tutto aggiornato",
    "Received:": "Ricevuto:",
    "Sent to GitHub.": "Inviato su GitHub.",
    "\u26A0 {} to decide in the Local tab.": "\u26A0 {} da decidere nella scheda In locale.",
    "Sync failed:": "Sincronizzazione non riuscita:",
    "Already syncing\u2026": "Sincronizzazione gi\xE0 in corso\u2026",
    "Finish or close what you're editing first, then \u21BB Sync": "Prima finisci o chiudi quello che stai modificando, poi \u21BB Sync",
    "\u{1F4DD} Changes on this device": "\u{1F4DD} Modifiche su questo dispositivo",
    "Last sync": "Ultima sincronizzazione",
    "Last sync failed:": "Ultima sincronizzazione non riuscita:",
    "Auto-sync: sends too": "Sync automatico: invia anche",
    "Auto-sync: only receives": "Sync automatico: riceve soltanto",
    "When the app opens, closes or is left, it syncs by itself. Choose whether that also sends these changes, or only brings in other people's (then \u21BB Sync sends them)": "Quando l'app si apre, si chiude o viene lasciata, si sincronizza da sola. Scegli se invia anche queste modifiche o se riceve soltanto quelle degli altri (poi le invia \u21BB Sync)",
    "\u2715 Discard": "\u2715 Scarta",
    "\u2715 Discard all": "\u2715 Scarta tutto",
    "Keep mine": "Tieni la mia",
    "Keep all mine": "Tieni tutte le mie",
    "Use the repo's": "Usa quella del repository",
    "\u26A0 To decide": "\u26A0 Da decidere",
    "Different in the repo too: not sent until you choose": "Diversa anche nel repository: non parte finch\xE9 non scegli",
    "Only on this device": "Solo su questo dispositivo",
    "Deleted here": "Eliminata qui",
    "Goes out with the next sync": "Parte con la prossima sincronizzazione",
    "Goes out with the next sync (band songs and setlists as a proposal)": "Parte con la prossima sincronizzazione (canzoni e scalette della band come proposta)",
    "Nothing changed here since the last sync": "Niente di modificato qui dall'ultima sincronizzazione",
    "Tap \u21BB Sync once: this list starts from there": "Tocca \u21BB Sync una volta: questo elenco parte da l\xEC",
    "Add your GitHub token in \u22EF \u2192 \u{1F464} Account to sync": "Aggiungi il tuo token GitHub in \u22EF \u2192 \u{1F464} Account per sincronizzare",
    "Band settings": "Impostazioni della band",
    "Tag colours": "Colori dei tag",
    "Other settings": "Altre impostazioni",
    "Scroll time": "Tempo di scorrimento",
    "Highlights": "Evidenziazioni",
    "Change discarded": "Modifica scartata",
    "Changes discarded": "Modifiche scartate",
    "Discard \"{}\"? It's only on this device, so it's gone for good.": 'Scartare "{}"? \xC8 solo su questo dispositivo, quindi sparisce per sempre.',
    'Bring "{}" back?': 'Ripristinare "{}"?',
    'Discard your changes to "{}"? It goes back to the version in the repo.': 'Scartare le tue modifiche a "{}"? Torna alla versione del repository.',
    "Discard all {} changes on this device? Everything goes back to the version in the repo.": "Scartare tutte le {} modifiche su questo dispositivo? Tutto torna alla versione del repository.",
    "Discard all {} changes on this device? Everything goes back to the version in the repo.\n\nOnly on this device, gone for good: {}": "Scartare tutte le {} modifiche su questo dispositivo? Tutto torna alla versione del repository.\n\nSolo su questo dispositivo, spariscono per sempre: {}",
    "Keep this device's version of everything listed here? The next sync sends it over the repo's.": "Tenere la versione di questo dispositivo per tutto quello elencato qui? La prossima sincronizzazione la scrive sopra quella del repository.",
    "Your changes on this device that haven't been sent yet: look, discard": "Le tue modifiche su questo dispositivo non ancora inviate: guardale, scartale",
    "Go back to the version in the repo": "Torna alla versione del repository",
    "Send this device's version with the next sync": "Invia la versione di questo dispositivo con la prossima sincronizzazione",
    "Brings in the band's latest songs and setlists, sends your changes, and updates the app if there is a newer build. It also runs by itself when the app opens and closes": "Riceve le ultime canzoni e scalette della band, invia le tue modifiche e aggiorna l'app se c'\xE8 una versione pi\xF9 nuova. Parte anche da solo quando l'app si apre e si chiude",
    "Requested, liked or played": "Richieste, piaciute o suonate",
    "Show done ({#})": "Mostra fatte ({})",
    "\u23F1 {#} song{s} \xB7 {}": "\u23F1 {1} {2:canzone|canzoni} \xB7 {3}",
    "\u23F1 {#} song{s} \xB7 {} \xB7 {} left": "\u23F1 {1} {2:canzone|canzoni} \xB7 {3} \xB7 mancano {4}",
    "{#} copy deleted": "{} doppione eliminato",
    "{#} copies deleted": "{} doppioni eliminati",
    "Delete {#} exact copy of requests (same time, song, name and message as one that stays)? {}": "Eliminare {1} doppione di richieste (stessa ora, canzone, nome e messaggio di una che resta)?\n\n{2}",
    "Delete {#} exact copies of requests (same time, song, name and message as one that stays)? {}": "Eliminare {1} doppioni di richieste (stessa ora, canzone, nome e messaggio di una che resta)?\n\n{2}",
    "Requests, audience page, gig, likes and past gigs": "Richieste, pagina del pubblico, serata, like e serate passate",
    "Audience song requests (read-only for mates; leads have them in the Gigs tab)": "Richieste di canzoni del pubblico (sola lettura per i membri; i leader le hanno nella scheda Serate)",
    "Highlight lyrics": "Evidenzia il testo",
    "Hidden": "Nascosta",
    "Clear the saved GitHub settings (token included) on this device? This removes it from every band, since each band would otherwise take it back from another.": "Cancellare le impostazioni GitHub salvate (token compreso) su questo dispositivo? Vengono tolte da tutte le band, altrimenti ogni band le riprenderebbe da un'altra.",
    "Updating\u2026": "Aggiornamento\u2026",
    "Up to date (build {})": "Gi\xE0 aggiornata (build {})",
    "Exported!": "Esportato!",
    "Imported!": "Importato!",
    "Saved": "Salvato",
    "Linked": "Collegato",
    "Reload": "Ricarica",
    "Refresh": "Aggiorna",
    "Dismiss": "Scarta",
    "Dismissed": "Scartata",
    "Pending": "In attesa",
    "Done": "Fatta",
    "Delete profile": "Elimina profilo",
    "yes": "s\xEC",
    "off": "spento",
    "on": "acceso",
    ": the same song becomes yours (your key and capo); it leaves the band (mates find it in \u{1F4DA} Other songs), and changes to it still reach every band once a lead accepts them.": ": la stessa canzone diventa tua (tonalit\xE0 e capo tuoi) ed esce dalla band (i membri la trovano in \u{1F4DA} Altre canzoni); le modifiche arrivano comunque a ogni band quando un leader le accetta.",
    ": a separate new song in \u{1F464} My songs, yours to change freely; the band keeps its own.": ": una nuova canzone separata in \u{1F464} Le mie canzoni, da cambiare come vuoi; la band tiene la sua.",
    "brings in the band's latest songs and setlists and sends your changes. It also runs by itself when the app opens and closes.": "riceve le ultime canzoni e scalette della band e invia le tue modifiche. Parte anche da solo quando l'app si apre e si chiude.",
    "lists what you changed on this device and hasn't been sent:": "elenca quello che hai modificato su questo dispositivo e non \xE8 ancora stato inviato:",
    "takes a change back. If someone else changed the same thing, you choose there which version stays.": "annulla una modifica. Se qualcun altro ha cambiato la stessa cosa, scegli l\xEC quale versione resta.",
    ", which also lists everyone's \u{1F464} songs. A \u{1F464} song is yours until someone else uses one; then it moves to the shared song list and everyone who has it keeps a pointer to the same song. A change to a band or catalogue song reaches every band that plays it once it's accepted.": ", che elenca anche le canzoni \u{1F464} di tutti. Una canzone \u{1F464} \xE8 tua finch\xE9 non la usa qualcun altro; poi passa nell'elenco comune e chi ce l'ha resta collegato alla stessa canzone. Una modifica a una canzone della band o del catalogo arriva a ogni band che la suona quando viene accettata.",
    '"{}" is back \u2014 \u21BB Sync proposes it': '"{}" \xE8 tornata \u2014 \u21BB Sync la propone',
    '"{}" is in \u{1F464} My songs': '"{}" \xE8 in \u{1F464} Le mie canzoni',
    '"{}" added to the band \u2014 \u21BB Sync to share it': '"{}" aggiunta alla band \u2014 \u21BB Sync per condividerla',
    '"{}" added \u2014 \u21BB Sync proposes it to the band': '"{}" aggiunta \u2014 \u21BB Sync la propone alla band',
    "Add it to \u{1F464} My songs: only you see it": "Aggiungila a \u{1F464} Le mie canzoni: la vedi solo tu",
    "No songs match this filter": "Nessuna canzone corrisponde al filtro",
    'Put "{}" back in the band? Everyone in the band sees it after your next \u21BB Sync.': 'Rimettere "{}" nella band? Tutti nella band la vedono dopo il tuo prossimo \u21BB Sync.',
    'Replace the band\'s "{}" with your version? Everyone gets it after your next \u21BB Sync; your \u{1F464} copy goes.': 'Sostituire "{}" della band con la tua versione? Tutti la ricevono dopo il tuo prossimo \u21BB Sync; la tua copia \u{1F464} sparisce.',
    "As a mate, hiding it from the band goes to the leads as a proposal.": "Sei un membro: toglierla dalla band va ai leader come proposta.",
    "You already have a \u{1F464} song with this title. As a mate, hiding it from the band goes to the leads as a proposal.": "Hai gi\xE0 una canzone \u{1F464} con questo titolo. Sei un membro: toglierla dalla band va ai leader come proposta.",
    "Moved to \u{1F464} My songs, out of the band \u2014 \u21BB Sync to keep it": "Spostata in \u{1F464} Le mie canzoni, fuori dalla band \u2014 \u21BB Sync per tenerla",
    "Moved to \u{1F464} My songs, out of the band (proposed) \u2014 \u21BB Sync to keep it": "Spostata in \u{1F464} Le mie canzoni, fuori dalla band (proposta) \u2014 \u21BB Sync per tenerla",
    "Copied into \u{1F464} My songs \u2014 \u21BB Sync to keep it": "Copiata in \u{1F464} Le mie canzoni \u2014 \u21BB Sync per tenerla",
    "\u{1F464} {}'s": "\u{1F464} di {}",
    "key {}": "tonalit\xE0 {}",
    "original {}": "originale {}",
    "this song": "questa canzone",
    "the song": "la canzone",
    "The song": "La canzone",
    "a song": "una canzone",
    "song": "canzone",
    "songs": "canzoni",
    "Song link": "Link canzone",
    "Attributes": "Attributi",
    "Kind": "Tipo di live",
    "new image": "nuova immagine",
    "an image": "un'immagine",
    "removed": "tolta",
    "\u2795 Setlist {}": "\u2795 Scaletta {}",
    "\u{1F5D1} Setlist {}": "\u{1F5D1} Scaletta {}",
    "\u270E Setlist {}": "\u270E Scaletta {}",
    "\u279C {}: out of the band (to their \u{1F464} songs)": "\u279C {}: fuori dalla band (tra le sue canzoni \u{1F464})",
    "\u270E {}: {}": "\u270E {}: {}",
    "Take it off this list": "Toglila da questa lista",
    "\u{1F5D1} Clear": "\u{1F5D1} Togli",
    "\u21BB Sync brings in what was accepted.": "\u21BB Sync riceve quello che \xE8 stato accettato.",
    "\u26A0 changed meanwhile \u2014 the edits combine": "\u26A0 cambiata nel frattempo \u2014 le modifiche si combinano",
    "Proposed": "Proposta",
    "Now": "Attuale",
    "already": "gi\xE0 cos\xEC",
    "\xA7 Section": "\xA7 Sezione",
    "Section": "Sezione",
    "\u2195 {} moved at the top": "\u2195 {} spostata in cima",
    "\u2195 {} moved after {}": "\u2195 {} spostata dopo {}",
    "alternate: {}": "alternativa: {}",
    "song: {}": "canzone: {}",
    "Accepted {#} song{s} \u2014 in the band now": "{2:Accettata|Accettate} {1} {2:canzone|canzoni} \u2014 ora {2:\xE8|sono} nella band",
    "Couldn't decide: {} \u2014 try again": "Impossibile decidere: {} \u2014 riprova",
    "it says it's from {} but was written by {} \u2014 not applied": "dice di venire da {} ma l'ha scritta {} \u2014 non applicata",
    "it says it's from {} but its author can't be checked \u2014 not applied": "dice di venire da {} ma non si pu\xF2 verificare l'autore \u2014 non applicata",
    "Review": "Controlla",
    "No open proposals for this band": "Nessuna proposta aperta per questa band",
    "(as a proposal to the leads)": "(come proposta ai leader)",
    "Move \u201C{}\u201D? It's removed from this band.": "Spostare \u201C{}\u201D? Viene tolta da questa band.",
    "Move \u201C{}\u201D? It's removed from this band (your next \u21BB Sync proposes that).": "Spostare \u201C{}\u201D? Viene tolta da questa band (lo propone il tuo prossimo \u21BB Sync).",
    "Move \u201C{}\u201D? It's removed from My setlists.": "Spostare \u201C{}\u201D? Viene tolta da Le mie scalette.",
    "Moved to {}": "Spostata in {}",
    "Copied to {}": "Copiata in {}",
    "this band": "questa band",
    "{} \u2014 \u21BB Sync to share it": "{} \u2014 \u21BB Sync per condividerla",
    "{}. Its devices get it on \u21BB Sync.": "{}. I suoi dispositivi la ricevono con \u21BB Sync.",
    "{}, {#} song{s} added to its list": "{1}, {2} {3:canzone aggiunta|canzoni aggiunte} al suo elenco",
    "{} ({#} \u{1F464} song{s} left out: propose them to the band first)": "{1} ({2} {3:canzone \u{1F464} esclusa: proponila|canzoni \u{1F464} escluse: proponile} prima alla band)",
    "that band has no file yet": "quella band non ha ancora un file",
    "Link to {}": "Collega a {}",
    "Signed in as": "Accesso effettuato come",
    "This Firebase account belongs to GitHub user {}, but the token here is {}'s.": "Questo account Firebase \xE8 dell'utente GitHub {}, ma il token qui \xE8 di {}.",
    "GitHub ({}) says you're {} in this band, Firebase says {}.": "Per GitHub ({}) in questa band sei {}, per Firebase {}.",
    "Live: {}": "Live: {}",
    ", a mate in this band.": ", membro di questa band.",
    ", not a member of this band.": ", che non fa parte di questa band.",
    "this account": "questo account",
    "Admins only": "Solo per gli admin",
    "GitHub login": "Login GitHub",
    "Add a person\u2026": "Aggiungi una persona\u2026",
    "Invite them to the organization on": "Prima invita la persona nell'organizzazione su",
    "and make their sign-in in the": "e crea il suo accesso nella",
    "Firebase console": "console Firebase",
    "first.": ".",
    "No Firebase account linked yet: they sign in once in the Live tab": "Nessun account Firebase collegato: basta un accesso nella scheda Live",
    "hasn't signed in": "mai entrato",
    "lead": "leader",
    "mate": "membro",
    "{} added as lead": "{}: aggiunto come leader",
    "{} added as mate": "{}: aggiunto come membro",
    "{} is now lead": "{}: ora \xE8 leader",
    "{} is now mate": "{}: ora \xE8 membro",
    "paste the new rules": "incolla le nuove regole",
    "Still used by: {}": "\n\nAncora usata da:\n{}",
    "No band uses it.": "Nessuna band la usa.",
    "(hidden there)": "(nascosta l\xEC)",
    "setlists:": "scalette:",
    "\u2026 {#} more \u2014 search to narrow": "\u2026 altre {} \u2014 cerca per restringere",
    "\u2026 {#} more": "\u2026 altre {}",
    "no name": "senza nome",
    "no name \u2014 {}": "senza nome \u2014 {}",
    "played": "suonata",
    "dismissed": "scartata",
    "pending": "in attesa",
    "just now": "adesso",
    "Scan": "Avvia controllo",
    "Fix all ({#})": "Correggi tutto ({})",
    "Every sheet looks fine": "Tutti gli spartiti sono a posto",
    "tab block": "blocco tab",
    "chords with words": "accordi con parole",
    "wide line": "riga larga",
    "no chords": "nessun accordo",
    "empty": "vuoto",
    "tidied spacing": "spazi sistemati",
    "Tidied spacing": "Spazi sistemati",
    "removed {#} label{s}": "{2:tolta|tolte} {1} {2:etichetta|etichette}",
    "Removed {#} label{s}": "{2:Tolta|Tolte} {1} {2:etichetta|etichette}",
    "removed {#} header line{s}": "{2:tolta|tolte} {1} {2:riga|righe} di intestazione",
    "Removed {#} header line{s}": "{2:Tolta|Tolte} {1} {2:riga|righe} di intestazione",
    "respelled {#} chord{s}": "{2:riscritto|riscritti} {1} {2:accordo|accordi}",
    "Respelled {#} chord{s}": "{2:Riscritto|Riscritti} {1} {2:accordo|accordi}",
    "Line {#}: {}": "Riga {}: {}",
    "Tab block ({#} line{s})": "Blocco tab ({1} {2:riga|righe})",
    "Chords with words, shown as lyrics: \u201C{}\u201D": "Accordi con parole, mostrati come testo: \u201C{}\u201D",
    "{#} characters wide, shrinks on screen: \u201C{}\u201D": "Larga {} caratteri, si rimpicciolisce sullo schermo: \u201C{}\u201D",
    "May not be in {}: starts on {}, ends on {}, mostly {}": "Forse non \xE8 in {}: inizia con {}, finisce con {}, soprattutto {}",
    "Split": "Dividi",
    "Chord rows cut the repeating pattern: {}": "Le righe di accordi spezzano il giro: {}",
    "Fix rows": "Sistema righe",
    "Show": "Mostra",
    "Hide": "Nascondi",
    "broken chord rows": "righe di accordi spezzate",
    "\u2728 For what this can't judge, such as gaps in the wrong place: a prompt with this sheet, for any AI assistant. Put the sheet it gives back in the editor.": "\u2728 Per quello che qui non si pu\xF2 giudicare, come gli spazi nel posto sbagliato: un prompt con questo spartito, per qualsiasi assistente AI. Metti nell'editor lo spartito che ti restituisce.",
    "Prompt copied": "Prompt copiato",
    "Can\u2019t copy \u2014 long-press the text and Copy": "Non riesco a copiare \u2014 tieni premuto sul testo e Copia",
    "Chords pasted \u2014 {}": "Accordi incollati \u2014 {}",
    "capo {#} from the sheet": "capo {} dallo spartito",
    "No guitar shape found": "Nessuna posizione trovata per chitarra",
    "Transpose": "Trasporto",
    "Transpose {}": "Trasporto {}",
    "transpose": "trasporto",
    "transpose {}": "trasporto {}",
    "Save this root key, playing key and {} as the song's default": "Salva questa tonalit\xE0, la tonalit\xE0 suonata e il {} come predefiniti della canzone",
    "Rewrite the chord sheet into {}, with root {} and {} {}?": "Riscrivere lo spartito in {}, con tonalit\xE0 {} e {} {}?",
    "Set the root to {} and {} to {}? The chord sheet stays as it is.": "Impostare la tonalit\xE0 su {} e il {} su {}? Lo spartito resta com'\xE8.",
    "Save {} as this song's default?": "Salvare {} come predefinito di questa canzone?",
    "Half-step down tuning on: every song keeps its band key and its {} goes up by one (a song with no {} moves to shapes two semitones lower, {} 1). Continue?": "Accordatura mezzo tono sotto attivata: ogni canzone mantiene la tonalit\xE0 della band e il {1} sale di uno (una canzone senza {2} passa a posizioni due semitoni pi\xF9 basse, {3} 1). Continuare?",
    "Half-step down tuning off: every song keeps its band key and its {} goes down by one (a song with no {} moves to shapes two semitones lower, {} 1). Continue?": "Accordatura mezzo tono sotto disattivata: ogni canzone mantiene la tonalit\xE0 della band e il {1} scende di uno (una canzone senza {2} passa a posizioni due semitoni pi\xF9 basse, {3} 1). Continuare?",
    "Tap another word to select up to it": "Tocca un'altra parola per selezionare fin l\xEC",
    "Selected": "Selezionato",
    "Tap a word to start": "Tocca una parola per iniziare",
    "1 highlight": "1 evidenziazione",
    "{#} highlights": "{} evidenziazioni",
    "Hide soundcheck{s}": "Nascondi soundcheck",
    "Show soundcheck{s}": "Mostra soundcheck",
    'Remove the section "{}" (its songs stay)?': 'Togliere la sezione "{}" (le canzoni restano)?',
    'Remove "{}" from this setlist?': 'Togliere "{}" da questa scaletta?',
    "gig": "serata",
    "rehearsal": "prove",
    "Already in this setlist ({})": "Gi\xE0 in questa scaletta ({})",
    "No songs to add ({})": "Nessuna canzone da aggiungere ({})",
    'Add {#} song{s} ({}) to "{}"? {#} already in the setlist will be skipped.': 'Aggiungere {1} {2:canzone|canzoni} ({3}) a "{4}"?\n{5} gi\xE0 in scaletta {5:verr\xE0 saltata|verranno saltate}.',
    "{#} already in setlist": "{1} gi\xE0 in scaletta",
    "PDF library unavailable": "libreria PDF non disponibile",
    "QR library unavailable": "libreria QR non disponibile",
    "the GitHub token was refused": "il token GitHub \xE8 stato rifiutato",
    "the token was refused": "il token \xE8 stato rifiutato",
    "the token can't see {}": "il token non vede {}",
    "your GitHub token can't reach {} \u2014 add that repo to the token (Contents: read and write)": "il tuo token GitHub non raggiunge {} \u2014 aggiungi quel repository al token (Contents: read and write)",
    "this device's storage doesn't answer": "la memoria di questo dispositivo non risponde",
    "a newer sync took over": "\xE8 partita una sincronizzazione pi\xF9 recente",
    "your own files can't be reached": "i tuoi file personali non sono raggiungibili",
    "the repo came back empty": "il repository \xE8 risultato vuoto",
    "not an image this device can read": "non \xE8 un'immagine leggibile da questo dispositivo",
    "the Firebase rules need the new `state` part \u2014 paste the rules from FIREBASE_SETUP.md again": "alle regole Firebase manca la nuova parte `state` \u2014 incolla di nuovo le regole da FIREBASE_SETUP.md",
    "The Web API key is not valid \u2014 check it under Firebase settings": "La chiave Web API non \xE8 valida \u2014 controllala in Impostazioni Firebase",
    "Email/Password sign-in is not enabled in Firebase (Authentication \u2192 Sign-in method)": "L'accesso con email e password non \xE8 attivo in Firebase (Authentication \u2192 Sign-in method)",
    "The Database URL should look like https://\u2026firebasedatabase.app or https://\u2026firebaseio.com": "L'URL del database deve essere del tipo https://\u2026firebasedatabase.app o https://\u2026firebaseio.com",
    "permission denied": "permesso negato",
    "{} \u2014 paste the new Firebase rules (setup guide, step 3)": "{} \u2014 incolla le nuove regole Firebase (guida, passo 3)",
    "{} \u2014 check the Firebase rules (poster)": "{} \u2014 controlla le regole Firebase (poster)",
    "The phone didn't share its location": "Il telefono non ha condiviso la posizione",
    "\u{1F64B} {#} new requests": "\u{1F64B} {} nuove richieste",
    "\u{1F64B} Request:": "\u{1F64B} Richiesta:",
    "\u{1F4AC} Message:": "\u{1F4AC} Messaggio:",
    "connected": "connesso",
    "not connected, retrying": "non connesso, riprovo",
    "connecting": "connessione in corso",
    "last: {}": "ultima: {}",
    "\u{1F4E1} Getting \u201C{}\u201D from the lead\u2026": "\u{1F4E1} Ricevo \u201C{}\u201D dal leader\u2026",
    "\u{1F4E1} \u201C{}\u201D from the lead": "\u{1F4E1} \u201C{}\u201D dal leader",
    "\u{1F4E1} \u201C{}\u201D came from the lead (not pushed yet: \u21BB Sync later replaces it)": "\u{1F4E1} \u201C{}\u201D arriva dal leader (non ancora inviata: un \u21BB Sync pi\xF9 avanti la sostituisce)",
    'Published "{}" \u2014 requests are open': 'Pubblicata "{}" \u2014 le richieste sono aperte',
    'Published "{}" \u2014 requests open when you \u25CF Start the live': 'Pubblicata "{}" \u2014 le richieste si aprono con \u25CF Inizia',
    'Published "No setlist" \u2014 requests are open': "Pubblicato senza scaletta \u2014 le richieste sono aperte",
    'Published "No setlist" \u2014 requests open when you \u25CF Start the live': "Pubblicato senza scaletta \u2014 le richieste si aprono con \u25CF Inizia",
    "not published": "non pubblicata",
    "requests closed": "richieste chiuse",
    "Setlist:": "Scaletta:",
    "\u{1F3B6} Now:": "\u{1F3B6} Ora:",
    "Earlier:": "Prima:",
    "Bring the live likes up to this snapshot's counts": "Porta i like live ai conteggi di questa istantanea",
    "Add this snapshot's requests to the requests in the Gigs tab": "Aggiungi le richieste di questa istantanea a quelle della scheda Serate",
    "\u2764 Load likes": "\u2764 Carica like",
    "not pushed yet": "non ancora inviata",
    "\xB7 not pushed yet": "\xB7 non ancora inviata",
    "{#} phone{s}": "{1} {2:telefono|telefoni}",
    "{#} visit{s}": "{1} {2:visita|visite}",
    "last {}": "ultima {}",
    "phone{s} \xB7": "{1:telefono|telefoni} \xB7",
    "visit{s}": "{1:visita|visite}",
    "visit{s} \xB7 last {}": "{1:visita|visite} \xB7 ultima {2}",
    "visit{s} \xB7 last hour {#} \xB7 last {}": "{1:visita|visite} \xB7 ultima ora {2} \xB7 ultima {3}",
    "\u{1F440} This live:": "\u{1F440} Questo live:",
    "\u{1F440} This live: no visits yet": "\u{1F440} Questo live: ancora nessuna visita",
    "\u{1F440} Last live:": "\u{1F440} Ultimo live:",
    "\u{1F440} Audience page, all-time:": "\u{1F440} Pagina del pubblico, da sempre:",
    "\u{1F440} Visits aren't counted yet \u2014 paste the new Firebase rules": "\u{1F440} Le visite non si contano ancora \u2014 incolla le nuove regole Firebase",
    "\u{1F440} Visits aren't counted yet \u2014 paste the new Firebase rules (setup guide, step 3)": "\u{1F440} Le visite non si contano ancora \u2014 incolla le nuove regole Firebase (guida, passo 3)",
    "Likes aren't counted yet \u2014 paste the new Firebase rules (setup guide, step 3)": "I like non si contano ancora \u2014 incolla le nuove regole Firebase (guida, passo 3)",
    "Past gigs need the new Firebase rules \u2014 paste them again (setup guide, step 3)": "Le serate passate richiedono le nuove regole Firebase \u2014 incollale di nuovo (guida, passo 3)",
    "Friends links need the new Firebase rules (paste them again)": "I link amici richiedono le nuove regole Firebase (incollale di nuovo)",
    "paste the new Firebase rules": "incolla le nuove regole Firebase",
    "like{s} on": "like su",
    "{#} already there": "{1} gi\xE0 {1:presente|presenti}",
    "{#} for songs no longer in your list": "{} per canzoni non pi\xF9 nel tuo elenco",
    "Skipped: {}.": "\nSaltate: {}.",
    "Nothing to load \u2014 {}": "Niente da caricare \u2014 {}",
    "({#} song{s} no longer in your list)": "({1} {2:canzone|canzoni} non pi\xF9 nel tuo elenco)",
    "{#} song{s} no longer in your list": "{1} {2:canzone|canzoni} non pi\xF9 nel tuo elenco",
    "\u2014 with today's time and no location: paste the new Firebase rules to keep them": "\u2014 con l'ora di oggi e senza posizione: incolla le nuove regole Firebase per conservarle",
    "Load {#} like{s} on {#} song{s} from the {} snapshot into the live likes? Each song is brought up to its count in the snapshot; songs already at or above it are left alone, and nothing is removed.{}": "Caricare {1} like su {3} {4:canzone|canzoni} dall'istantanea {5} nei like live?\n\nOgni canzone viene portata al conteggio dell'istantanea; quelle gi\xE0 pari o sopra restano come sono, e non si toglie nulla.{6}",
    "Played {}": "Suonate {}",
    'Delete the request for "{}" from {}? This can\'t be undone.': 'Eliminare la richiesta per "{}" di {}? Non si pu\xF2 annullare.',
    'Delete the request for "{}"? This can\'t be undone.': 'Eliminare la richiesta per "{}"? Non si pu\xF2 annullare.',
    'Delete "{}" from {}? This can\'t be undone.': 'Eliminare "{}" di {}? Non si pu\xF2 annullare.',
    'Delete "{}"? This can\'t be undone.': 'Eliminare "{}"? Non si pu\xF2 annullare.',
    "\u{1F319} Fine serata on \u2014 {#} song{s} listed for hearts": "\u{1F319} Fine serata attiva \u2014 {1} {2:canzone|canzoni} in elenco per i \u2764",
    "\u{1F319} Fine serata: on": "\u{1F319} Fine serata: attiva",
    "End of the night: the audience page says \xC8 tutto per stasera, grazie! and lists tonight's played songs to heart and comment on (requests and Now playing hidden). Nothing is cleared": "Fine della serata: la pagina del pubblico dice \xC8 tutto per stasera, grazie! ed elenca le canzoni suonate, a cui mettere un \u2764 o lasciare un commento (richieste e Ora suoniamo nascoste). Non si cancella nulla",
    "open a song in the chord reader": "apri una canzone nel lettore accordi",
    "before: {}": "prima: {}",
    "\xB7 not started": "\xB7 non iniziato",
    "\u25CF Start live": "\u25CF Inizia live",
    "Setlist \u2014 tap \u2713 when played": "Scaletta \u2014 tocca \u2713 quando suonata",
    "Choose the setlist to show your audience": "Scegli la scaletta da mostrare al pubblico",
    "Shown at the top of the audience page": "Mostrato in cima alla pagina del pubblico",
    "Place (e.g. Bar Centrale, Lucca)": "Luogo (es. Bar Centrale, Lucca)",
    "Use this iPad's current position as the venue": "Usa la posizione attuale di questo iPad come locale",
    "\u{1F4CD} Venue set {}": "\u{1F4CD} Locale impostato {}",
    "\u{1F46B} Friends links": "\u{1F46B} Link amici",
    "Likes from the audience": "Like del pubblico",
    "Pending requests": "Richieste in attesa",
    "Played \u2014 tap to undo": "Suonata \u2014 tocca per annullare",
    "Edit past gig \u2014 {}": "Modifica serata passata \u2014 {}",
    "No snapshots": "Nessuna istantanea",
    "{} (already added)": "{} (gi\xE0 aggiunta)",
    "Live likes, requests and comments now (already added)": "Like, richieste e commenti del live ora (gi\xE0 aggiunti)",
    "Live likes, requests and comments now ({})": "Like, richieste e commenti del live ora ({})",
    "Past gig updated \u2014 added {}": "Serata passata aggiornata \u2014 aggiunti: {}",
    "Past gig created \u2014 added {}": "Serata passata creata \u2014 aggiunti: {}",
    "likes": "like",
    "requests": "richieste",
    "{#} comment{s}": "{1} {2:commento|commenti}",
    "on the audience page (shown while nothing is published)": "nella pagina del pubblico (visibili quando non c'\xE8 niente di pubblicato)",
    "\u26A0 no setlist (\u270E to attach one)": "\u26A0 nessuna scaletta (\u270E per collegarne una)",
    "songs hidden": "canzoni nascoste",
    "Take the songs again from its setlist": "Riprendi le canzoni dalla sua scaletta",
    "Delete this comment": "Elimina questo commento",
    "QR code needs an internet connection \u2014 share the link instead": "Il QR code ha bisogno di internet \u2014 condividi il link",
    "Default: {}": "Predefinito: {}",
    "Leave empty for the real link.": "Lascia vuoto per il link originale.",
    "1 poster per sheet.": "1 locandina per foglio.",
    "{#} cards per sheet, cut along the dashed lines.": "{} biglietti per foglio, da tagliare lungo le linee tratteggiate.",
    "{#} cards per sheet (landscape), cut along the dashed lines.": "{} biglietti per foglio (orizzontale), da tagliare lungo le linee tratteggiate.",
    "Forgotten password?": "Password dimenticata?",
    "Still using your own GitHub token?": "Usi ancora il tuo token GitHub?",
    "Paste it here": "Incollalo qui",
    "Change password": "Cambia password",
    "Current password": "Password attuale",
    "New password": "Nuova password",
    "New password again": "Ripeti la nuova password",
    "Change": "Cambia",
    "In a band?": "Suoni in un gruppo?",
    "Sign in with the email and password you were given.": "Accedi con l'email e la password che hai ricevuto.",
    "Changing\u2026": "Cambio in corso\u2026",
    "Password changed. Your other devices will ask for the new one.": "Password cambiata. Gli altri tuoi dispositivi chiederanno quella nuova.",
    "The current password is wrong": "La password attuale \xE8 sbagliata",
    "The two new passwords are different": "Le due nuove password sono diverse",
    "The password is too short: at least 6 characters": "La password \xE8 troppo corta: almeno 6 caratteri",
    "Type your current password and the new one": "Scrivi la password attuale e quella nuova",
    "This isn't the account signed in here": "Non \xE8 l'account con cui \xE8 fatto l'accesso qui",
    "Type your email first": "Scrivi prima la tua email",
    "Send a link to {} to choose a new password?": "Mando a {} un link per scegliere una nuova password?",
    "Not sent: {}": "Non inviato: {}",
    "If that email has an account, the link is on its way. Check the spam folder too.": "Se quell'email ha un account, il link \xE8 in arrivo. Controlla anche lo spam.",
    "This account is blocked \u2014 ask the admin": "Questo account \xE8 bloccato \u2014 chiedi all'amministratore",
    "this account is blocked: ask the admin": "questo account \xE8 bloccato: chiedi all'amministratore",
    "this account isn't active any more: ask the admin": "questo account non \xE8 pi\xF9 attivo: chiedi all'amministratore",
    "There is already an account with this email": "C'\xE8 gi\xE0 un account con questa email",
    "You were signed out \u2014 sign in again (\u22EF \u2192 \u{1F464} Account)": "Accesso scaduto \u2014 accedi di nuovo (\u22EF \u2192 \u{1F464} Account)",
    "Signed out of the songs: {}": "Accesso alle canzoni chiuso: {}",
    "Sign in first (\u22EF \u2192 \u{1F464} Account): the songs are in a private repo": "Accedi prima (\u22EF \u2192 \u{1F464} Account): le canzoni sono in un archivio privato",
    "Sign in (\u22EF \u2192 \u{1F464} Account) to delete a pushed snapshot": "Accedi (\u22EF \u2192 \u{1F464} Account) per eliminare un'istantanea gi\xE0 inviata",
    "Sign in (\u22EF \u2192 \u{1F464} Account) to manage people": "Accedi (\u22EF \u2192 \u{1F464} Account) per gestire le persone",
    "Sign in to see your bands.": "Accedi per vedere i tuoi gruppi.",
    "the shared GitHub token isn't set yet: the admin pastes it in the Admin tab": "il token GitHub condiviso non c'\xE8 ancora: l'amministratore lo incolla nella scheda Admin",
    "the shared GitHub token has expired or was removed: the admin pastes a new one in the Admin tab": "il token GitHub condiviso \xE8 scaduto o \xE8 stato tolto: l'amministratore ne incolla uno nuovo nella scheda Admin",
    "no connection to the sign-in": "nessuna connessione per l'accesso",
    "your role in this band couldn't be read": "non riesco a leggere il tuo ruolo in questo gruppo",
    "you aren't in this band: ask the admin": "non sei in questo gruppo: chiedi all'amministratore",
    "You're signed in, but not in a band yet: ask the admin": "Hai fatto l'accesso, ma non sei ancora in un gruppo: chiedi all'amministratore",
    "You're signed in, but this account isn't set up for the songs yet: ask the admin": "Hai fatto l'accesso, ma questo account non \xE8 ancora abilitato alle canzoni: chiedi all'amministratore",
    "Signed in": "Accesso fatto",
    "Signed in as {}": "Accesso fatto come {}",
    "This device has {}'s copy of the songs. Replace it with {}'s? {}": "Questo dispositivo ha la copia delle canzoni di {}. La sostituisco con quella di {}? {}",
    "{#} change{s} made here and not sent will be lost. To keep them, cancel, sign in as {} and \u21BB Sync first.": "{1} {1:modifica fatta qui e non inviata andr\xE0 persa|modifiche fatte qui e non inviate andranno perse}. Per tenerle, annulla, accedi come {3} e fai prima \u21BB Sync.",
    "Everything already synced stays safe on GitHub.": "Quello che \xE8 gi\xE0 sincronizzato resta al sicuro su GitHub.",
    "Sign out {} on this device? The songs stay on the device; they stop updating until you sign in again.": "Esco dall'account di {} su questo dispositivo? Le canzoni restano sul dispositivo; non si aggiornano finch\xE9 non accedi di nuovo.",
    "Sign out {} on this device? {#} change{s} not sent yet: \u21BB Sync first, or they wait here until you sign in again. The songs stay on the device; they stop updating until you sign in again.": "Esco dall'account di {1} su questo dispositivo? {2} {2:modifica non ancora inviata|modifiche non ancora inviate}: fai prima \u21BB Sync, o restano qui finch\xE9 non accedi di nuovo. Le canzoni restano sul dispositivo; non si aggiornano finch\xE9 non accedi di nuovo.",
    "The shared GitHub token has expired: paste a new one in the Admin tab": "Il token GitHub condiviso \xE8 scaduto: incollane uno nuovo nella scheda Admin",
    "The shared GitHub token expires in {#} day{s}: paste a new one in the Admin tab": "Il token GitHub condiviso scade tra {1} {1:giorno|giorni}: incollane uno nuovo nella scheda Admin",
    "The shared GitHub token isn't set": "Il token GitHub condiviso non c'\xE8",
    "People": "Persone",
    "\u{1F510} Keys": "\u{1F510} Chiavi",
    "+ Add a person": "+ Aggiungi una persona",
    "Short name": "Nome breve",
    "First password": "Prima password",
    "Make admin": "Rendi amministratore",
    "Remove admin": "Togli amministratore",
    "\u26D4 Block": "\u26D4 Blocca",
    "Unblock": "Sblocca",
    "Switch": "Passa al nuovo accesso",
    "you": "tu",
    "admin": "amministratore",
    "blocked": "bloccato",
    "no account any more": "account non pi\xF9 esistente",
    "not switched to the single sign-in": "non ancora passato all'accesso unico",
    "no short name": "senza nome breve",
    "Nobody yet": "Ancora nessuno",
    "Shared GitHub token": "Token GitHub condiviso",
    "Account key": "Chiave degli account",
    "Expires": "Scade il",
    "Test and save": "Prova e salva",
    "Not set": "Non impostato",
    "Set \xB7 expires {}": "Impostato \xB7 scade il {}",
    "Set \xB7 no expiry date": "Impostato \xB7 senza scadenza",
    "Paste the key file's text": "Incolla il testo del file della chiave",
    "Names their files; can't be changed later": "D\xE0 il nome ai loro file; non si pu\xF2 cambiare dopo",
    "Give them the shared token and a short name": "D\xE0 loro il token condiviso e un nome breve",
    "No account linked yet: add them in \u{1F465} People": "Ancora nessun account: aggiungili in \u{1F465} Persone",
    "Not switched to the single sign-in yet: Switch in \u{1F465} People": "Non ancora passato all'accesso unico: fallo in \u{1F465} Persone",
    "Then send them the app's address, their email and this password. The short name names their files and stays the same for good.": "Poi manda loro l'indirizzo dell'app, la loro email e questa password. Il nome breve d\xE0 il nome ai loro file e resta sempre lo stesso.",
    "To add people, change passwords, block or delete from here, set the account key in \u{1F510} Keys.": "Per aggiungere persone, cambiare password, bloccare o eliminare da qui, imposta la chiave degli account in \u{1F510} Chiavi.",
    "The JSON key of a Google service account whose only role is Firebase Authentication Admin. Only admins can read it.": "La chiave JSON di un account di servizio Google che ha solo il ruolo Firebase Authentication Admin. Possono leggerla solo gli amministratori.",
    "A fine-grained token of your GitHub account: resource owner": "Un token fine-grained del tuo account GitHub: proprietario",
    "Contents: Read and write. Everyone gets the new one by themselves.": "Contents: Read and write. Tutti ricevono da soli quello nuovo.",
    ", Contents: Read and write. Everyone gets the new one by themselves.": ", Contents: Read and write. Tutti ricevono da soli quello nuovo.",
    "Someone new? Add them in \u{1F465} People first.": "Una persona nuova? Aggiungila prima in \u{1F465} Persone.",
    "Pick a person or type a short name": "Scegli una persona o scrivi un nome breve",
    "Use your email and password. You stay signed in on this device.": "Usa la tua email e la tua password. L'accesso resta attivo su questo dispositivo.",
    "Type the name and the email": "Scrivi il nome e l'email",
    "The short name can have letters, numbers and dashes only": "Il nome breve pu\xF2 avere solo lettere, numeri e trattini",
    "Someone already has this short name": "Qualcuno ha gi\xE0 questo nome breve",
    "One moment\u2026": "Un momento\u2026",
    'There are already files for "{}" (someone from before). {} would get their capo, settings and My songs. Go on only if it\'s the same person.': 'Ci sono gi\xE0 dei file per "{}" (qualcuno di prima). {} avrebbe il suo capotasto, le impostazioni e Le mie canzoni. Continua solo se \xE8 la stessa persona.',
    "{} added: send them the email and the password {}": "{} aggiunto: manda l'email e la password {}",
    "Their name, as shown in the history:": "Il nome, come appare nella cronologia:",
    "Short name, which names their files. Someone who used the app before keeps their GitHub login, or they lose sight of their settings and My songs:": "Nome breve, che d\xE0 il nome ai loro file. Chi usava gi\xE0 l'app tiene il suo login GitHub, altrimenti non ritrova le impostazioni e Le mie canzoni:",
    '{} used the app as {}. With "{}" they start with empty settings and My songs. Go on?': '{} usava l\'app come {}. Con "{}" riparte con impostazioni e Le mie canzoni vuote. Continuo?',
    "The shared GitHub token isn't set yet: {} can't sync without it, unless their own token is still on the device. Go on?": "Il token GitHub condiviso non c'\xE8 ancora: senza, {} non pu\xF2 sincronizzare, a meno che sul dispositivo ci sia ancora il suo token. Continuo?",
    "{} is switched to the single sign-in": "{} ora usa l'accesso unico",
    "Name changed": "Nome cambiato",
    "New password (at least 6 characters). Their devices will ask for it:": "Nuova password (almeno 6 caratteri). I loro dispositivi la chiederanno:",
    "New password for {}: {}": "Nuova password per {}: {}",
    "New email to sign in with:": "Nuova email per accedere:",
    "{} will sign in as {} from now on, with the same password. Go on?": "D'ora in poi {} accede come {}, con la stessa password. Continuo?",
    "Email changed": "Email cambiata",
    "{} won't be an admin any more. Go on?": "{} non sar\xE0 pi\xF9 amministratore. Continuo?",
    "Make {} an admin? They can do everything you can: delete songs and people, change passwords, yours included.": "Rendo {} amministratore? Potr\xE0 fare tutto quello che puoi fare tu: eliminare canzoni e persone, cambiare password, compresa la tua.",
    "Not an admin any more": "Non \xE8 pi\xF9 amministratore",
    "Admin now": "Ora \xE8 amministratore",
    "Block {}? They can't sign in or sync until you unblock them. Nothing is deleted.": "Blocco {}? Non pu\xF2 accedere n\xE9 sincronizzare finch\xE9 non lo sblocchi. Non si elimina nulla.",
    "Unblocked": "Sbloccato",
    "Blocked": "Bloccato",
    "{} deleted": "{} eliminato",
    "Delete {}'s account for good? They leave every band and can't sign in any more. Their settings and My songs stay in the private repo. If they could have copied the shared GitHub token, replace it too (\u{1F510} Keys).": "Elimino per sempre l'account di {}? Esce da tutti i gruppi e non pu\xF2 pi\xF9 accedere. Le sue impostazioni e Le mie canzoni restano nell'archivio privato. Se potrebbe aver copiato il token GitHub condiviso, cambia anche quello (\u{1F510} Chiavi).",
    "Delete {}'s account for good? They leave every band and can't sign in any more. \u26A0 They're the only lead of {}. Their settings and My songs stay in the private repo. If they could have copied the shared GitHub token, replace it too (\u{1F510} Keys).": "Elimino per sempre l'account di {}? Esce da tutti i gruppi e non pu\xF2 pi\xF9 accedere. \u26A0 \xC8 l'unico leader di {}. Le sue impostazioni e Le mie canzoni restano nell'archivio privato. Se potrebbe aver copiato il token GitHub condiviso, cambia anche quello (\u{1F510} Chiavi).",
    "Paste the token": "Incolla il token",
    "The expiry date should be a day to come (YYYY-MM-DD)": "La scadenza dev'essere un giorno futuro (AAAA-MM-GG)",
    "No expiry date? Only if the token never expires: the app can't remind you otherwise.": "Nessuna scadenza? Solo se il token non scade mai: altrimenti l'app non pu\xF2 avvisarti.",
    "Shared token saved": "Token condiviso salvato",
    "Account key saved": "Chiave degli account salvata",
    "GitHub refused the token": "GitHub ha rifiutato il token",
    "the token can't write to {} (Contents: Read and write)": "il token non pu\xF2 scrivere in {} (Contents: Read and write)",
    "That isn't a service account key (a JSON file from Google Cloud)": "Non \xE8 la chiave di un account di servizio (un file JSON di Google Cloud)",
    "This key is for another project ({})": "Questa chiave \xE8 di un altro progetto ({})",
    "Google refused the account key ({})": "Google ha rifiutato la chiave degli account ({})",
    "the account key isn't set (\u{1F510} Keys, below)": "la chiave degli account non c'\xE8 (\u{1F510} Chiavi, qui sotto)",
    "permission denied \u2014 are the new rules in Firebase?": "permesso negato \u2014 le nuove regole sono in Firebase?",
    "Paste the new database rules in Firebase first (FIREBASE_SETUP.md, step 3)": "Incolla prima le nuove regole del database in Firebase (FIREBASE_SETUP.md, passo 3)",
    "Your sign-in, your bands and roles": "Il tuo accesso, i tuoi gruppi e i ruoli",
    "Using the app (everyone) and managing people (admin)": "Usare l'app (tutti) e gestire le persone (amministratore)",
    "Open the app and sign in with the": "Apri l'app e accedi con",
    "email and password": "l'email e la password",
    "you were given. Your band opens by itself.": "che hai ricevuto. Il tuo gruppo si apre da solo.",
    "Choose your own password:": "Scegli una tua password:",
    "\u22EF \u2192 \u{1F464} Account \u2192 \u{1F511} Change password": "\u22EF \u2192 \u{1F464} Account \u2192 \u{1F511} Cambia password",
    ". Forgot it?": ". L'hai dimenticata?",
    "sends a link to your email, or ask the admin for a new one.": "manda un link alla tua email, oppure chiedine una nuova all'amministratore.",
    "In more than one band? Pick it in the dropdown next to the title.": "Suoni in pi\xF9 gruppi? Scegli quale nel menu accanto al titolo.",
    "People (Admin tab, admins only)": "Persone (scheda Admin, solo amministratori)",
    "Keys (Admin tab, admins only)": "Chiavi (scheda Admin, solo amministratori)",
    "\u{1F465} People \u2192 + Add a person": "\u{1F465} Persone \u2192 + Aggiungi una persona",
    ": name, email, a first password, the band and the role. Send them the app's address, their email and that password.": ": nome, email, una prima password, il gruppo e il ruolo. Manda loro l'indirizzo dell'app, la loro email e quella password.",
    "For each person: change the name, email or password, make them an admin,": "Per ogni persona: cambia nome, email o password, rendila amministratore,",
    "them (nothing is deleted) or": "(non si elimina nulla) o",
    "their account. Their settings and My songs stay in the private repo.": "il suo account. Le sue impostazioni e Le mie canzoni restano nell'archivio privato.",
    "moves someone from before (with their own GitHub token) to the single sign-in. Keep the suggested short name: it's how the app finds their settings and My songs.": "porta chi c'era gi\xE0 (con il suo token GitHub) all'accesso unico. Tieni il nome breve proposto: \xE8 cos\xEC che l'app ritrova le sue impostazioni e Le mie canzoni.",
    ": one token opens the songs for everyone. It has an expiry date: the app reminds you in the last 30 days. Paste the new one in": ": un solo token apre le canzoni a tutti. Ha una scadenza: l'app te lo ricorda negli ultimi 30 giorni. Incolla quello nuovo in",
    "and everyone gets it by themselves. Replace it too when someone leaves on bad terms.": "e tutti lo ricevono da soli. Cambialo anche quando qualcuno se ne va in malo modo.",
    ": lets the Admin tab add people and change their passwords. How to make both is in": ": permette alla scheda Admin di aggiungere persone e cambiare le loro password. Come crearli \xE8 scritto in",
    "The songs are in two private GitHub repos:": "Le canzoni sono in due archivi GitHub privati:",
    "(everyone's own data and proposals). Each save carries the person's name. Lead or mate is applied by the app.": "(i dati di ognuno e le proposte). Ogni salvataggio porta il nome della persona. Leader o membro lo applica l'app.",
    ": it works at once, no \u21BB Sync.": ": vale subito, senza \u21BB Sync.",
    "Sign in first (\u22EF \u2192 \u{1F464} Account)": "Accedi prima (\u22EF \u2192 \u{1F464} Account)",
    "Sign in (\u22EF \u2192 \u{1F464} Account) to see the likes and requests": "Accedi (\u22EF \u2192 \u{1F464} Account) per vedere i mi piace e le richieste",
    "Sign in (\u22EF \u2192 \u{1F464} Account) to see them": "Accedi (\u22EF \u2192 \u{1F464} Account) per vederle",
    "last seen: {}": "ultimo accesso: {}",
    "not seen yet": "nessun accesso ancora"
  }
);
const I18N_EXACT = /* @__PURE__ */ new Map(), I18N_PAT = [];
(function i18nInit() {
  const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const CAP = { "{}": "([\\s\\S]*?)", "{#}": "(\\d+)", "{s}": "(s?)" };
  const addPat = (k, v) => {
    const parts = k.split(/(\{[#s]?\})/);
    I18N_PAT.push({
      pre: parts[0],
      len: parts.filter((x, i) => !(i % 2)).join("").length,
      re: new RegExp("^" + parts.map((x, i) => i % 2 ? CAP[x] : reEsc(x)).join("") + "$"),
      v
    });
  };
  for (const [k0, v] of Object.entries(I18N_IT)) {
    const k = k0.replace(/\s+/g, " ").trim();
    if (/\{[#s]?\}/.test(k)) {
      addPat(k, v);
      continue;
    }
    I18N_EXACT.set(k, v);
    if (/:$/.test(k)) addPat(k + " {}", v + " {}");
  }
  I18N_PAT.sort((a, b) => b.pre.length - a.pre.length || b.len - a.len);
})();
function trIt(text) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text), k = m[2].replace(/\s+/g, " ");
  if (!k || !/[A-Za-z]/.test(k)) return null;
  let v = I18N_EXACT.get(k);
  if (v == null) for (const p of I18N_PAT) {
    if (p.pre && !k.startsWith(p.pre)) continue;
    const r = p.re.exec(k);
    if (!r) continue;
    let i = 0;
    v = p.v.replace(/\{(\d*)(?::([^|}]*)\|([^}]*))?\}/g, (_, n, one, many) => {
      var _a2;
      const val = r[n ? +n : ++i];
      if (one !== void 0) return val === "" || val === "1" ? one : many;
      return val == null ? "" : (_a2 = trIt(val)) != null ? _a2 : val;
    });
    break;
  }
  if (v == null) v = trParts(k);
  return v == null ? null : m[1] + v + m[3];
}
function trParts(k) {
  for (const sep of [" \xB7 ", ", "]) {
    if (!k.includes(sep)) continue;
    const parts = k.split(sep), out = parts.map(trIt);
    if (sep === " \xB7 " ? out.some((x) => x != null) : out.every((x) => x != null)) return parts.map((x, i) => {
      var _a2;
      return (_a2 = out[i]) != null ? _a2 : x;
    }).join(sep);
  }
  const ic = /^([^A-Za-z0-9"“(]+ )(.+)$/.exec(k), t = ic && trIt(ic[2]);
  return t == null ? null : ic[1] + t;
}
function tr(text) {
  var _a2;
  return appLang === "it" && typeof text === "string" ? (_a2 = trIt(text)) != null ? _a2 : text : text;
}
const I18N_SKIP = "script,style,textarea,input,.no-tr,.tag-chip,.pick-title,.pick-sub,.crd-body,#crd-scroll,#crd-editor-preview,#hl-editor-body,.prop-diff,#print-area,.adm-song-t";
const I18N_ATTRS = ["title", "placeholder", "aria-label"];
const i18nOrig = /* @__PURE__ */ new WeakMap();
let i18nObs = null;
function i18nText(n) {
  const el = n.parentElement;
  if (!el || el.closest(I18N_SKIP)) return;
  const cur = n.data, o = i18nOrig.get(n);
  if (o && o.it === cur) return;
  const t = trIt(cur);
  if (t == null || t === cur) {
    if (o) i18nOrig.delete(n);
    return;
  }
  i18nOrig.set(n, { en: cur, it: t });
  n.data = t;
}
function i18nAttrs(el) {
  if (el.closest(I18N_SKIP) && !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
  for (const a of I18N_ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const v = el.getAttribute(a), o = i18nOrig.get(el) || {};
    if (o[a] && o[a].it === v) continue;
    const t = trIt(v);
    if (t == null || t === v) continue;
    o[a] = { en: v, it: t };
    i18nOrig.set(el, o);
    el.setAttribute(a, t);
  }
}
function i18nTree(root) {
  if (root.nodeType === 3) return i18nText(root);
  if (root.nodeType !== 1) return;
  i18nAttrs(root);
  const w = document.createTreeWalker(
    root,
    5
    /* elements + text */
  );
  let n;
  while (n = w.nextNode()) n.nodeType === 3 ? i18nText(n) : i18nAttrs(n);
}
function i18nStart() {
  if (typeof MutationObserver === "undefined" || !document.body) return;
  i18nTree(document.body);
  if (i18nObs) return;
  i18nObs = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") i18nText(m.target);
      else if (m.type === "attributes") i18nAttrs(m.target);
      else m.addedNodes.forEach(i18nTree);
    }
  });
  i18nObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });
}
function i18nStop() {
  if (i18nObs) {
    i18nObs.disconnect();
    i18nObs = null;
  }
  if (!document.body) return;
  const w = document.createTreeWalker(document.body, 5);
  let n;
  while (n = w.nextNode()) {
    const o = i18nOrig.get(n);
    if (!o) continue;
    if (n.nodeType === 3) {
      if (n.data === o.it) n.data = o.en;
    } else for (const a of I18N_ATTRS) if (o[a] && n.getAttribute(a) === o[a].it) n.setAttribute(a, o[a].en);
    i18nOrig.delete(n);
  }
}
function setAppLang(lang) {
  appLang = lang === "it" ? "it" : "en";
  try {
    localStorage.setItem(LANG_KEY, appLang);
  } catch {
  }
  document.documentElement.lang = appLang;
  const cb = document.getElementById("lang-toggle");
  if (cb) cb.checked = appLang === "it";
  if (appLang === "it") i18nStart();
  else i18nStop();
}
if (typeof window !== "undefined" && typeof window.confirm === "function") {
  const c = window.confirm.bind(window), p = (_b = window.prompt) == null ? void 0 : _b.bind(window), a = (_c = window.alert) == null ? void 0 : _c.bind(window);
  window.confirm = (msg) => c(tr(msg));
  if (p) window.prompt = (msg, def) => p(tr(msg), def);
  if (a) window.alert = (msg) => a(tr(msg));
}
function toast(msg, ms = 2600) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(_tt);
  _tt = setTimeout(() => el.classList.remove("show"), ms);
}
document.getElementById("f-title").addEventListener("keydown", (e) => e.key === "Enter" && saveSong());
document.getElementById("f-set-name").addEventListener("keydown", (e) => e.key === "Enter" && saveSetlist());
function ghBandConfigKeys() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith("rep_github_config")) continue;
    if (DATA_NS ? k.endsWith(DATA_NS) : !k.endsWith("_next")) out.push(k);
  }
  return out;
}
function ghOtherBandConfig() {
  for (const k of ghBandConfigKeys()) {
    if (k === GH_CFG_KEY) continue;
    try {
      const c = JSON.parse(localStorage.getItem(k) || "null");
      if (c == null ? void 0 : c.token) return { token: c.token, login: c.login };
    } catch {
    }
  }
  return null;
}
function getGithubConfig() {
  const a = acct();
  if (!a) return ghDeviceConfig();
  const own = ssTok ? null : ghDeviceConfig();
  return { token: ssTok || ((own == null ? void 0 : own.login) === a.login ? own.token : ""), login: a.login, owner: DATA_OWNER, repo: DATA_REPO, branch: DATA_BRANCH };
}
function ghDeviceConfig() {
  let cfg;
  try {
    cfg = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "null");
  } catch {
    return null;
  }
  if (!(cfg == null ? void 0 : cfg.token)) {
    const other = ghOtherBandConfig();
    if (other) {
      cfg = { ...cfg || {}, token: other.token, login: other.login };
      localStorage.setItem(GH_CFG_KEY, JSON.stringify(cfg));
    }
  }
  if (cfg && (!cfg.branch || cfg.branch === "main")) {
    cfg.branch = DATA_BRANCH;
    localStorage.setItem(GH_CFG_KEY, JSON.stringify(cfg));
  }
  if (cfg) {
    cfg.owner = DATA_OWNER;
    cfg.repo = DATA_REPO;
    cfg.branch = DATA_BRANCH;
  }
  return cfg;
}
const V2_BAND_SONG_FIELDS = ["key", "harp", "tryOut", "attrs", "hidden", "dur"];
const V2_USER_SONG_FIELDS = ["capo", "autoSecs", "lyricsOnly", "hl"];
const V2_CAT_FIELDS = ["title", "artist", "tags"];
const TR_LANGS = [["it", "Italiano"], ["en", "English"], ["fr", "Fran\xE7ais"], ["de", "Deutsch"], ["es", "Espa\xF1ol"], ["pt", "Portugu\xEAs"]];
function trClean(t) {
  const o = {};
  if (t && typeof t === "object") Object.keys(t).sort().forEach((k) => {
    const v = typeof t[k] === "string" ? t[k].replace(/\r\n?/g, "\n").replace(/[ \t\u00a0]+$/gm, "").replace(/^\n+|\n+$/g, "") : "";
    if (v) o[k] = v;
  });
  return Object.keys(o).length ? o : void 0;
}
function trCopy(to, from) {
  const t = trClean(from.tr);
  if (t) to.tr = t;
  else if (to.tr) delete to.tr;
}
const MINE_LINK = ["from", "fromSha", "fromSig"];
const V2_DB_SKIP = ["songs", "setlists", "tuneUp", "chordsAsPlayed", "userSettings", "baseSha", "syncId"];
const V2_BAND_SKIP = ["songs", "members", "rev", "setlists", "tuneUp", "name"];
function dataRepoOf(cfg) {
  return { owner: DATA_OWNER, repo: DATA_REPO, branch: DATA_BRANCH };
}
function dataLogin(cfg) {
  return (cfg == null ? void 0 : cfg.login) || "andreabarsanti-alt";
}
async function ghLoginEnsure(cfg) {
  if (!(cfg == null ? void 0 : cfg.token) || cfg.login) return cfg;
  const r = await fetch("https://api.github.com/user", { headers: { "Authorization": "token ".concat(cfg.token), "Accept": "application/vnd.github+json" }, cache: "no-store" });
  if (!r.ok) throw new Error(r.status === 401 ? "the GitHub token was refused" : "GitHub user ".concat(r.status));
  cfg.login = (await r.json()).login;
  if (typeof renderAdminTabBtn === "function") setTimeout(renderAdminTabBtn, 0);
  try {
    const saved = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "null");
    if (saved && saved.token === cfg.token) {
      saved.login = cfg.login;
      localStorage.setItem(GH_CFG_KEY, JSON.stringify(saved));
    }
  } catch {
  }
  return cfg;
}
function userFileName(cfg) {
  return "user_" + PROFILE + "_" + dataLogin(cfg) + ".json";
}
function userBranch(cfg) {
  return (DATA_NS ? "user-next/" : "user/") + dataLogin(cfg);
}
function personalCfg(cfg) {
  return { ...cfg, owner: DATA_OWNER, repo: PERSONAL_REPO, branch: userBranch(cfg) };
}
async function personalGet(cfg, path) {
  const now = await repoGetFile(cfg, path, userBranch(cfg), PERSONAL_REPO).catch(() => null);
  if (now) return now;
  return await repoGetFile(cfg, path, userBranch(cfg)).catch(() => null) || (/^user_/.test(path) ? repoGetFile(cfg, path).catch(() => null) : null);
}
async function userFileGet(cfg) {
  return personalGet(cfg, userFileName(cfg));
}
async function ensureBranch(cfg, name, headers, inRepo) {
  const repo = inRepo || DATA_REPO, from = repo === PERSONAL_REPO ? "main" : DATA_BRANCH;
  const base = "https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(repo, "/git");
  const r = await fetch("".concat(base, "/ref/heads/").concat(name), { headers, cache: "no-store" });
  if (r.ok) return;
  if (r.status !== 404) throw new Error("branch ".concat(name, ": ").concat(r.status));
  const d = await fetch("".concat(base, "/ref/heads/").concat(from), { headers, cache: "no-store" });
  if (d.status === 404 && repo === PERSONAL_REPO) throw new Error("your GitHub token can't reach ".concat(DATA_OWNER, "/").concat(PERSONAL_REPO, " \u2014 add that repo to the token (Contents: read and write)"));
  if (!d.ok) throw new Error("branch ".concat(from, ": ").concat(d.status));
  const sha = (await d.json()).object.sha;
  const c = await fetch("".concat(base, "/refs"), { method: "POST", headers, body: JSON.stringify({ ref: "refs/heads/".concat(name), sha }) });
  if (!c.ok && c.status !== 422) throw new Error("make branch ".concat(name, ": ").concat(c.status));
}
function keyShift(fromKey, toKey) {
  const a = parseKeyName(fromKey), b = parseKeyName(toKey);
  if (!a || !b) return null;
  let d = ((b.idx - a.idx) % 12 + 12) % 12;
  return d > 6 ? d - 12 : d;
}
function crdInKey(crd, crdKey, playKey) {
  const d = keyShift(crdKey, playKey);
  if (!crd || !d) return crd || "";
  return withSpelling(playKey, () => transposeCrdText(crd, d));
}
const NOT_ARTIST = ["italiana"];
function tagList(t) {
  return String(t || "").split(",").map((x) => x.trim()).filter(Boolean);
}
function songSplit(e) {
  if (!e || e.ref && e.title === void 0) return e;
  let tags = tagList(e.tags);
  if (e.artist === void 0) {
    const a = tags.filter((t) => !NOT_ARTIST.includes(t.toLowerCase()));
    if (a.length) {
      e.artist = a.join(", ");
      tags = tags.filter((t) => !a.includes(t));
    }
  } else {
    const a = tagList(e.artist).map((t) => t.toLowerCase());
    tags = tags.filter((t) => !a.includes(t.toLowerCase()));
  }
  e.tags = tags.join(", ");
  return e;
}
function splitFile(path, json) {
  if (json && json.songs && (path === SONGS_FILE || /^mine_/.test(path))) Object.values(json.songs).forEach(songSplit);
  return json;
}
function songTagList(s) {
  return [...tagList(s.artist), ...tagList(s.tags)];
}
function songTagsText(s) {
  return songTagList(s).join(", ");
}
const MINE_LEGACY_BAND = "two_of_us";
function mineBandOf(m) {
  return m && m.band || MINE_LEGACY_BAND;
}
function composeDb(cat, band, user, mine, bandId = PROFILE) {
  const catSongs = bandCat(cat, band).songs, us = (user == null ? void 0 : user.songs) || {};
  const d = {};
  for (const [k, v] of Object.entries(band || {})) if (!V2_BAND_SKIP.includes(k)) d[k] = v;
  d.tuneUp = (user == null ? void 0 : user.tuneUp) !== void 0 ? !!user.tuneUp : !!band.tuneUp;
  d.songs = [];
  for (const [id, be] of Object.entries(band.songs || {})) {
    const c = catSongs[id];
    if (!c) continue;
    const s = { id };
    V2_CAT_FIELDS.forEach((f) => {
      s[f] = c[f] || "";
    });
    trCopy(s, c);
    s.origKey = c.origKey || "";
    V2_BAND_SONG_FIELDS.forEach((f) => {
      if (be[f] !== void 0) s[f] = be[f];
    });
    if (s.key === void 0) s.key = "";
    const ue = us[id] || us[c.copyOf] || {};
    V2_USER_SONG_FIELDS.forEach((f) => {
      if (ue[f] !== void 0) s[f] = ue[f];
    });
    if (s.capo === void 0) s.capo = "";
    const play = playKeyFor(s, d.tuneUp);
    s.crd = c.crdKey && play ? crdInKey(c.crd, c.crdKey, play) : c.crd || "";
    d.songs.push(s);
  }
  for (const [id, m] of Object.entries((mine == null ? void 0 : mine.songs) || {})) {
    if (!m || mineBandOf(m) !== bandId) continue;
    const inBand = d.songs.find((x) => x.id === id);
    if (m.ref) {
      const c = catSongs[id];
      if (!c) continue;
      if (inBand && !inBand.hidden) {
        V2_USER_SONG_FIELDS.forEach((f) => {
          var _a2;
          if (((_a2 = us[id]) == null ? void 0 : _a2[f]) === void 0 && m[f] !== void 0) inBand[f] = m[f];
        });
        continue;
      }
      const s2 = inBand || { id };
      if (inBand) {
        s2.bandEntry = {};
        V2_BAND_SONG_FIELDS.forEach((f) => {
          if (inBand[f] !== void 0) s2.bandEntry[f] = inBand[f];
        });
        s2.bandHidden = true;
      } else {
        V2_CAT_FIELDS.forEach((f) => {
          s2[f] = c[f] || "";
        });
        trCopy(s2, c);
        s2.origKey = c.origKey || "";
      }
      V2_BAND_SONG_FIELDS.forEach((f) => delete s2[f]);
      [...V2_BAND_SONG_FIELDS, ...V2_USER_SONG_FIELDS].forEach((f) => {
        if (m[f] !== void 0) s2[f] = m[f];
      });
      delete s2.hidden;
      if (s2.key === void 0) s2.key = "";
      if (s2.capo === void 0) s2.capo = "";
      s2.mine = true;
      s2.ref = true;
      if (m.propose) s2.propose = true;
      const play2 = playKeyFor(s2, d.tuneUp);
      s2.crd = c.crdKey && play2 ? crdInKey(c.crd, c.crdKey, play2) : c.crd || "";
      if (!inBand) d.songs.push(s2);
      continue;
    }
    if (inBand) {
      V2_USER_SONG_FIELDS.forEach((f) => {
        var _a2;
        if (((_a2 = us[id]) == null ? void 0 : _a2[f]) === void 0 && m[f] !== void 0) inBand[f] = m[f];
      });
      continue;
    }
    const s = { id, mine: true };
    V2_CAT_FIELDS.forEach((f) => {
      s[f] = m[f] || "";
    });
    trCopy(s, m);
    s.origKey = m.origKey || "";
    [...V2_BAND_SONG_FIELDS, ...V2_USER_SONG_FIELDS].forEach((f) => {
      if (m[f] !== void 0) s[f] = m[f];
    });
    if (s.key === void 0) s.key = "";
    if (s.capo === void 0) s.capo = "";
    if (m.propose) s.propose = true;
    MINE_LINK.forEach((f) => {
      if (m[f]) s[f] = m[f];
    });
    if (m.share) s.share = true;
    if (m.land) s.land = m.land;
    let play = playKeyFor(s, d.tuneUp);
    s.crd = m.crdKey && play ? crdInKey(m.crd, m.crdKey, play) : m.crd || "";
    const cs = catSongs[id];
    if (cs) {
      s.ref = true;
      delete s.share;
      delete s.land;
      if (cs.land && cs.land === mineSig(m)) {
        V2_CAT_FIELDS.forEach((f) => {
          s[f] = cs[f] || "";
        });
        trCopy(s, cs);
        s.origKey = cs.origKey || "";
        play = playKeyFor(s, d.tuneUp);
        s.crd = cs.crdKey && play ? crdInKey(cs.crd || "", cs.crdKey, play) : cs.crd || "";
      }
    }
    d.songs.push(s);
  }
  d.setlists = [...band.setlists || [], ...((user == null ? void 0 : user.setlists) || []).map((sl) => ({ ...sl, mine: true }))];
  d.setlists.forEach(slIids);
  d.userSettings = (user == null ? void 0 : user.settings) || {};
  d.chordsAsPlayed = true;
  return d;
}
function collectUserSettings() {
  return { keyboardMode, scrollPct: crdScrollPct, pedalAuto: pedalAutoMode, pedalTapSpeed };
}
function applyUserSettings(st) {
  if (!st || typeof st !== "object") return;
  if (typeof st.keyboardMode === "boolean") {
    keyboardMode = st.keyboardMode;
    localStorage.setItem(KB_MODE_KEY, keyboardMode ? "1" : "0");
  }
  if (Number.isFinite(st.scrollPct)) {
    crdScrollPct = Math.max(5, Math.min(100, st.scrollPct));
    localStorage.setItem("rep_crd_scroll_pct", crdScrollPct);
  }
  if (typeof st.pedalAuto === "boolean") {
    pedalAutoMode = st.pedalAuto;
    localStorage.setItem("rep_pedal_auto", pedalAutoMode ? "1" : "0");
  }
  if (typeof st.pedalTapSpeed === "boolean") {
    pedalTapSpeed = st.pedalTapSpeed;
    localStorage.setItem("rep_pedal_tap_swap", pedalTapSpeed ? "1" : "0");
  }
}
function decomposeDb(d, cat, band, user, login, minePrev, bandId = PROFILE) {
  var _a2;
  if (d.songs.some((s) => s.tmp)) d = { ...d, songs: d.songs.filter((s) => !s.tmp) };
  const catOut = { rev: ((cat == null ? void 0 : cat.rev) || 0) + 1, songs: { ...(cat == null ? void 0 : cat.songs) || {} } };
  for (const [id, c] of Object.entries(catOut.songs)) if (c && "ugLink" in c) {
    const { ugLink, ...rest } = c;
    catOut.songs[id] = rest;
  }
  const bandOut = { tuneUp: !!d.tuneUp, songs: {}, members: (band == null ? void 0 : band.members) || { [login]: "lead" }, rev: ((band == null ? void 0 : band.rev) || 0) + 1 };
  if (band == null ? void 0 : band.name) bandOut.name = band.name;
  const userOut = { songs: {}, settings: collectUserSettings(), setlists: [], tuneUp: !!d.tuneUp };
  const mineOut = { songs: {} }, otherMine = /* @__PURE__ */ new Set();
  for (const [id, m] of Object.entries((minePrev == null ? void 0 : minePrev.songs) || {})) if (m && mineBandOf(m) !== bandId) {
    mineOut.songs[id] = m;
    otherMine.add(id);
  }
  for (const s of d.songs || []) {
    if (s.mine && otherMine.has(s.id)) continue;
    if (s.mine && !s.ref) {
      mineOut.songs[s.id] = { ...mineEntry(s, d.tuneUp), band: bandId };
      continue;
    }
    if (s.ref) mineOut.songs[s.id] = { ...mineRefEntry(s), band: bandId };
    const prev = (_a2 = cat == null ? void 0 : cat.songs) == null ? void 0 : _a2[s.id];
    const play = playKeyFor(s, d.tuneUp);
    const orig = (s.origKey || "").trim();
    let crd = s.crd || "", crdKey = null;
    if (crd && play) {
      const sameOrig = prev && (prev.origKey || "") === orig;
      if (sameOrig && prev.crdKey && crdInKey(prev.crd, prev.crdKey, play) === crd) {
        crd = prev.crd;
        crdKey = prev.crdKey;
      } else if (parseKeyName(orig)) {
        crdKey = orig;
        crd = crdInKey(crd, play, orig);
      } else crdKey = play;
    }
    const c = { ...prev || {} };
    V2_CAT_FIELDS.forEach((f) => {
      if (f !== "artist" || s.artist !== void 0 || !c.artist) c[f] = s[f] || "";
    });
    trCopy(c, s);
    delete c.ugLink;
    c.origKey = orig;
    c.crd = crd;
    c.crdKey = crd ? crdKey : null;
    if (!prev && s.land) c.land = s.land;
    catOut.songs[s.id] = c;
    if (s.ref) continue;
    const be = {}, ue = {};
    V2_BAND_SONG_FIELDS.forEach((f) => {
      const v = s[f];
      if (v !== void 0 && v !== "" && v !== false && v !== null) be[f] = v;
    });
    if (be.key === void 0) be.key = "";
    V2_USER_SONG_FIELDS.forEach((f) => {
      const v = s[f];
      if (v !== void 0 && v !== "" && v !== false && v !== null) ue[f] = v;
    });
    bandOut.songs[s.id] = be;
    userOut.songs[s.id] = ue;
  }
  (d.setlists || []).forEach((sl) => (sl.items || []).forEach((it) => {
    if (!it.iid) it.iid = uid();
  }));
  bandOut.setlists = (d.setlists || []).filter((sl) => !sl.mine);
  userOut.setlists = (d.setlists || []).filter((sl) => sl.mine).map(({ mine, ...sl }) => sl);
  for (const [k, v] of Object.entries(d)) if (!V2_DB_SKIP.includes(k)) bandOut[k] = v;
  return { cat: catOut, band: bandOut, user: userOut, mine: mineOut };
}
function mineRefEntry(s) {
  const m = { ref: true };
  [...V2_BAND_SONG_FIELDS, ...V2_USER_SONG_FIELDS].forEach((f) => {
    const v = s[f];
    if (f !== "hidden" && v !== void 0 && v !== "" && v !== false && v !== null) m[f] = v;
  });
  if (s.propose) m.propose = true;
  return m;
}
function mineEntry(s, tuneUp) {
  const play = playKeyFor(s, tuneUp), orig = (s.origKey || "").trim();
  let crd = s.crd || "", crdKey = null;
  if (crd && play) {
    if (parseKeyName(orig)) {
      crdKey = orig;
      crd = crdInKey(crd, play, orig);
    } else crdKey = play;
  }
  const m = { origKey: orig, crd, crdKey: crd ? crdKey : null };
  V2_CAT_FIELDS.forEach((f) => {
    m[f] = s[f] || "";
  });
  trCopy(m, s);
  [...V2_BAND_SONG_FIELDS, ...V2_USER_SONG_FIELDS].forEach((f) => {
    const v = s[f];
    if (v !== void 0 && v !== "" && v !== false && v !== null) m[f] = v;
  });
  if (s.propose) m.propose = true;
  MINE_LINK.forEach((f) => {
    if (s[f]) m[f] = s[f];
  });
  if (s.share) m.share = true;
  if (s.land) m.land = s.land;
  return m;
}
function mineSig(e) {
  if (!e) return "";
  const k = parseKeyName(e.origKey) ? String(e.origKey).trim() : e.crdKey;
  const crd = e.crdKey && k ? crdInKey(e.crd || "", e.crdKey, k) : e.crd || "";
  const w = trClean(e.tr), t = [e.title || "", songTagsText(e), String(e.origKey || "").trim(), crd.replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").trim(), ...w ? [JSON.stringify(w)] : []].join("\n");
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}
function slIids(sl) {
  ((sl == null ? void 0 : sl.items) || []).forEach((it, i) => {
    if (!it.iid) it.iid = sl.id + ":" + i;
  });
  return sl;
}
function mineFileName(cfg) {
  return "mine_" + dataLogin(cfg) + ".json";
}
async function repoGetFile(cfg, path, onBranch, inRepo) {
  const { owner } = dataRepoOf(cfg), repo = inRepo || DATA_REPO, branch = onBranch || DATA_BRANCH;
  const headers = { "Accept": "application/vnd.github.raw+json" };
  if (cfg == null ? void 0 : cfg.token) headers["Authorization"] = "token ".concat(cfg.token);
  const apiUrl = "https://api.github.com/repos/".concat(owner, "/").concat(repo, "/contents/").concat(path, "?ref=").concat(encodeURIComponent(branch), "&_=").concat(Date.now());
  let res;
  try {
    res = await fetch(apiUrl, { headers, cache: "no-store" });
  } catch (e) {
    res = null;
  }
  if (res && res.ok) return splitFile(path, JSON.parse(await res.text()));
  if (res && res.status === 404) return null;
  if (!res) throw new Error("GitHub unreachable");
  const err = await res.json().catch(() => ({}));
  throw new Error(err.message || "GET ".concat(res.status));
}
const NO_TOKEN = "Sign in first (\u22EF \u2192 \u{1F464} Account): the songs are in a private repo";
function noToken() {
  return acct() ? ssErr || "the shared GitHub token isn't set yet: the admin pastes it in the Admin tab" : NO_TOKEN;
}
async function fetchRepoData(cfg) {
  cfg = cfg || await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) throw new Error(noToken());
  await ghLoginEnsure(cfg);
  const head = await dataHead(cfg).catch(() => null);
  const [band, cat, user, mine] = await Promise.all([
    repoGetFile(cfg, BAND_FILE, head || void 0),
    repoGetFile(cfg, SONGS_FILE, head || void 0),
    userFileGet(cfg),
    personalGet(cfg, mineFileName(cfg))
  ]);
  if (!band) return null;
  const d = composeDb(cat, band, user, mine);
  if (head) d.baseSha = head;
  return d;
}
async function dataHead(cfg) {
  const r = await fetch(
    "https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(DATA_REPO, "/git/ref/heads/").concat(DATA_BRANCH),
    { headers: { "Authorization": "token ".concat(cfg.token), "Accept": "application/vnd.github.v3+json" }, cache: "no-store" }
  );
  if (!r.ok) throw new Error("head ".concat(r.status));
  return (await r.json()).object.sha;
}
function clearGithubConfig() {
  if (!confirm("Clear the saved GitHub settings (token included) on this device? This removes it from every band, since each band would otherwise take it back from another.")) return;
  ghBandConfigKeys().forEach((k) => localStorage.removeItem(k));
  document.getElementById("gh-token").value = "";
  toast("GitHub settings cleared");
}
let ghConfigIntent = "sync";
function openGithubConfigModal(intent) {
  ghConfigIntent = intent || "sync";
  const cfg = ghDeviceConfig() || {};
  document.getElementById("gh-token").value = cfg.token || "";
  document.getElementById("gh-repo-label").textContent = "".concat(DATA_OWNER, "/").concat(DATA_REPO, " \xB7 ").concat(DATA_BRANCH);
  document.getElementById("github-modal-title").textContent = "GitHub token";
  document.getElementById("gh-save-btn").textContent = ghConfigIntent === "none" ? "Save" : "Save & Sync";
  openModal("github-modal");
  document.getElementById("gh-token").focus();
}
async function saveGithubConfig() {
  const token = document.getElementById("gh-token").value.trim();
  if (!token) {
    toast("Paste your GitHub token");
    return;
  }
  const old = ghDeviceConfig();
  const cfg = { token, owner: DATA_OWNER, repo: DATA_REPO, branch: DATA_BRANCH };
  if ((old == null ? void 0 : old.token) === token && old.login) cfg.login = old.login;
  try {
    const r = await fetch("https://api.github.com/repos/".concat(DATA_OWNER, "/").concat(DATA_REPO), { headers: { "Authorization": "token ".concat(token), "Accept": "application/vnd.github+json" }, cache: "no-store" });
    if (!r.ok) throw new Error(r.status === 401 ? "the token was refused" : r.status === 404 ? "the token can't see ".concat(DATA_OWNER, "/").concat(DATA_REPO) : "GitHub ".concat(r.status));
    await ghLoginEnsure(cfg);
  } catch (e) {
    toast("Not saved: " + e.message, 5e3);
    return;
  }
  localStorage.setItem(GH_CFG_KEY, JSON.stringify(cfg));
  closeModal("github-modal");
  myBandsRefresh(true);
  renderAdminTabBtn();
  if (IS_GUEST) {
    toast("Token saved: loading your band\u2026");
    setTimeout(hardReloadPage, 600);
    return;
  }
  if (ghConfigIntent === "none") toast("Token saved");
  else syncNow();
}
async function repoGetWithSha(cfg, path, headers) {
  const url = "https://api.github.com/repos/".concat(cfg.owner, "/").concat(cfg.repo, "/contents/").concat(path, "?ref=").concat(encodeURIComponent(cfg.branch), "&_=").concat(Date.now());
  const r = await fetch(url, { headers, cache: "no-store" });
  if (r.status === 404) return { json: null };
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e.message || "GET ".concat(r.status));
  }
  const meta = await r.json();
  let text;
  if (meta.content && meta.encoding === "base64") {
    const bin = atob(meta.content.replace(/\n/g, ""));
    text = new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  } else {
    const raw = await fetch(
      "https://api.github.com/repos/".concat(cfg.owner, "/").concat(cfg.repo, "/git/blobs/").concat(meta.sha),
      { headers: { ...headers, "Accept": "application/vnd.github.raw+json" }, cache: "no-store" }
    );
    if (!raw.ok) throw new Error("GET ".concat(path, " ").concat(raw.status));
    text = await raw.text();
  }
  return { json: splitFile(path, JSON.parse(text)), sha: meta.sha, text };
}
async function repoPutFile(cfg, path, text, sha, headers) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  const body = { message: "Update ".concat(path, " via Repertoire app"), content: btoa(bin), branch: cfg.branch, ...ghWho() };
  if (sha) body.sha = sha;
  const r = await fetch("https://api.github.com/repos/".concat(cfg.owner, "/").concat(cfg.repo, "/contents/").concat(path), { method: "PUT", headers, body: JSON.stringify(body) });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error("".concat(path, ": ").concat(e.message || "PUT " + r.status));
  }
}
let syncBase = null, syncBaseLoaded = null, syncBusy = 0, syncRunNo = 0, syncErr = "", syncPend = [];
const SYNC_DROP_KEY = "rep_sync_drop_" + PROFILE + DATA_NS;
const SYNC_SEND_KEY = "rep_sync_autosend";
function syncIdb(mode, fn) {
  return new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error("this device's storage doesn't answer")), 4e3);
    const end = (f, v) => {
      clearTimeout(t);
      f(v);
    };
    const o = indexedDB.open("rep_sync", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("kv");
    o.onerror = () => end(no, o.error);
    o.onsuccess = () => {
      const tx = o.result.transaction("kv", mode), q = fn(tx.objectStore("kv"));
      tx.oncomplete = () => {
        o.result.close();
        end(ok, q.result);
      };
      tx.onerror = tx.onabort = () => {
        o.result.close();
        end(no, tx.error);
      };
    };
  });
}
function syncBaseLoad() {
  return syncBaseLoaded || (syncBaseLoaded = syncIdb("readonly", (st) => st.get(STORAGE_KEY)).then((v) => {
    syncBase = v || null;
  }, () => {
  }));
}
function syncBaseSave() {
  return saveFailed ? Promise.resolve() : syncIdb("readwrite", (st) => st.put(syncBase, STORAGE_KEY)).catch(() => {
  });
}
function syncBaseOk() {
  return !!syncBase && syncBase.id === db.syncId && syncBase.login === dataLogin(getGithubConfig());
}
function syncAutoSend() {
  return localStorage.getItem(SYNC_SEND_KEY) !== "0";
}
const SYNC_META = ["bandHidden", "bandEntry", "fromSha", "fromSig", "share", "land", "tmp"];
const SYNC_KIND = ["mine", "ref", "propose", "from"];
const SYNC_KEYS_SKIP = [...V2_DB_SKIP, "tuneMemo", "tuneKeyMemo", "songTally"];
const syncSame = (a, b) => JSON.stringify(canonVal(a)) === JSON.stringify(canonVal(b));
function syncSongRest(s) {
  const o = {};
  Object.keys(s).forEach((k) => {
    if (k !== "crd" && !SYNC_META.includes(k)) o[k] = s[k];
  });
  if (String(o.capo) === "0") o.capo = "";
  return o;
}
function syncSheetTrip(s, tune) {
  const play = playKeyFor(s, tune), orig = (s.origKey || "").trim();
  return s.crd && play && parseKeyName(orig) ? crdInKey(crdInKey(s.crd, play, orig), orig, play) : s.crd || "";
}
function syncSongEq(a, b, tune) {
  if (!syncSame(syncSongRest(a), syncSongRest(b))) return false;
  return (a.crd || "") === (b.crd || "") || syncSheetTrip(a, tune) === (b.crd || "") || syncSheetTrip(b, tune) === (a.crd || "");
}
function syncSetEq(a, b) {
  const c = (sl) => ({ ...sl, items: (sl.items || []).map(({ iid, collapsed, ...it }) => it) });
  return syncSame(c(a), c(b));
}
function syncFlip(d, tune) {
  if (!d || !!d.tuneUp === !!tune) return d;
  const c = deepCopy(d);
  flipTune(c, !!tune);
  return c;
}
const syncById = (arr) => new Map((arr || []).filter((x) => !x.tmp).map((x) => [x.id, x]));
function syncDiff(base, cur) {
  const B = syncFlip(base, cur.tuneUp), out = [];
  const list = (b, c, pre, eq, name) => {
    const bm = syncById(b), cm = syncById(c);
    cm.forEach((x, id) => {
      const was = bm.get(id);
      if (!was) out.push({ key: pre + id, type: "add", title: name(x), now: x });
      else if (!eq(was, x)) out.push({ key: pre + id, type: "edit", title: name(x), was, now: x });
    });
    bm.forEach((x, id) => {
      if (!cm.has(id)) out.push({ key: pre + id, type: "del", title: name(x), was: x });
    });
  };
  list(B.songs, cur.songs, "s:", (a, b) => syncSongEq(a, b, cur.tuneUp), (s) => s.title || "(untitled)");
  list(B.setlists, cur.setlists, "l:", syncSetEq, (sl) => sl.name || "(unnamed)");
  const tune = !!base.tuneUp !== !!cur.tuneUp;
  const keys = [.../* @__PURE__ */ new Set([...Object.keys(B), ...Object.keys(cur)])].filter((k) => !SYNC_KEYS_SKIP.includes(k) && !syncSame(B[k], cur[k]));
  if (tune || keys.length) out.push({ key: "set", type: "set", title: "Band settings", tune, keys });
  return out;
}
function syncMergeSong(b, l, r, tune) {
  if (syncSongEq(l, b, tune) || syncSongEq(l, r, tune)) return { x: r };
  if (syncSongEq(r, b, tune)) return { x: l };
  const kind = (s) => SYNC_KIND.map((k) => s[k]);
  if (!syncSame(kind(l), kind(b)) || !syncSame(kind(r), kind(b))) return { x: l, clash: true };
  const m = deepCopy(r);
  let clash = false;
  const L = syncSongRest(l), R = syncSongRest(r), B = syncSongRest(b);
  for (const k of /* @__PURE__ */ new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(B)])) {
    if (syncSame(L[k], B[k]) || syncSame(L[k], R[k])) continue;
    if (!syncSame(R[k], B[k])) clash = true;
    if (l[k] === void 0) delete m[k];
    else m[k] = l[k];
  }
  const pm = playKeyFor(m, tune), at = (s) => {
    const p = playKeyFor(s, tune);
    return p && pm ? crdInKey(s.crd, p, pm) : s.crd || "";
  };
  const cb = at(b), cl = at(l), cr = at(r);
  if (cl === cb || cl === cr) m.crd = cr;
  else if (cr === cb) m.crd = cl;
  else {
    const d = diff3(cb, cl, cr);
    m.crd = d.ok ? d.text : cl;
    if (!d.ok) clash = true;
  }
  return { x: m, clash };
}
function syncMergeSet(b, l, r) {
  if (syncSetEq(l, b) || syncSetEq(l, r)) {
    const f = new Map((l.items || []).map((it) => [it.iid, it.collapsed]));
    return { x: { ...r, items: (r.items || []).map((it) => it.type === "section" && f.has(it.iid) ? { ...it, collapsed: !!f.get(it.iid) } : it) } };
  }
  if (syncSetEq(r, b)) return { x: l };
  const m = deepCopy(r);
  let clash = false;
  for (const k of /* @__PURE__ */ new Set([...Object.keys(l), ...Object.keys(r), ...Object.keys(b)])) {
    if (k === "items" || syncSame(l[k], b[k]) || syncSame(l[k], r[k])) continue;
    if (!syncSame(r[k], b[k])) clash = true;
    if (l[k] === void 0) delete m[k];
    else m[k] = l[k];
  }
  const ops = (x) => {
    var _a2;
    const plain = ({ mine, ...sl }) => deepCopy(sl), base = { band: { setlists: [plain(b)] } };
    return ((_a2 = setlistOps(base, base, /* @__PURE__ */ new Set(), { setlists: [{ ...plain(x), items: deepCopy(x.items || []) }] })[0]) == null ? void 0 : _a2.items) || [];
  };
  const lo = ops(l), ro = ops(r), hit = (o) => o.op === "set" || o.op === "remove";
  if (lo.some((o) => hit(o) && ro.some((q) => hit(q) && q.iid === o.iid && JSON.stringify([q.op, q.changes]) !== JSON.stringify([o.op, o.changes])))) clash = true;
  setlistApply(m, { items: lo });
  return { x: m, clash };
}
function syncCopied(cat, band, base, loc) {
  var _a2, _b2;
  const ids = /* @__PURE__ */ new Map(), bs = (band == null ? void 0 : band.songs) || {};
  for (const id of Object.keys(bs)) {
    const o = (_b2 = (_a2 = cat == null ? void 0 : cat.songs) == null ? void 0 : _a2[id]) == null ? void 0 : _b2.copyOf;
    if (o && !bs[o] && loc.songs.some((s) => s.id === o && !s.mine) && !loc.songs.some((s) => s.id === id)) ids.set(o, id);
  }
  if (!ids.size) return { base, loc, ids };
  const go = (d, own) => d && {
    ...d,
    songs: d.songs.map((s) => ids.has(s.id) && !s.mine ? { ...s, id: ids.get(s.id) } : s),
    setlists: (d.setlists || []).map((sl) => sl.mine && !own ? sl : { ...sl, items: (sl.items || []).map((it) => ({ ...it, ...ids.has(it.songId) ? { songId: ids.get(it.songId) } : {}, ...ids.has(it.altSongId) ? { altSongId: ids.get(it.altSongId) } : {} })) })
  };
  return { base: go(base, false), loc: go(loc, true), ids };
}
function syncMerge(base, loc, rem, hold = {}, fresh = false) {
  const H = {}, tune = !base || !!loc.tuneUp !== !!base.tuneUp ? !!loc.tuneUp : !!rem.tuneUp;
  const B = syncFlip(base, tune), L = syncFlip(loc, tune), R = syncFlip(rem, tune);
  const list = (what, pre, eq, merge) => {
    const bm = syncById(B == null ? void 0 : B[what]), lm = syncById(L[what]), rm = syncById(R[what]), out = [];
    const mark = (id) => {
      if (!fresh) H[pre + id] = true;
    };
    rm.forEach((r, id) => {
      const l = lm.get(id), b = bm.get(id);
      if (!l) {
        if (!b || !eq(b, r)) out.push(r);
        return;
      }
      if (!b) {
        if (eq(l, r)) out.push(r);
        else {
          out.push(l);
          mark(id);
        }
        return;
      }
      const m = merge(b, l, r);
      out.push(m.x);
      if (m.clash || hold[pre + id] && !eq(m.x, r)) mark(id);
    });
    lm.forEach((l, id) => {
      if (rm.has(id)) return;
      const b = bm.get(id);
      if (b && eq(b, l)) return;
      out.push(l);
      if (b || !base || hold[pre + id]) mark(id);
    });
    return out;
  };
  const d = { ...R, tuneUp: tune, chordsAsPlayed: true };
  d.songs = list("songs", "s:", (a, b) => syncSongEq(a, b, tune), (b, l, r) => syncMergeSong(b, l, r, tune));
  d.setlists = list("setlists", "l:", syncSetEq, syncMergeSet);
  let set = !base && !!loc.tuneUp !== !!rem.tuneUp;
  const three = (l, b, r, put) => {
    if (syncSame(l, r) || base && syncSame(l, b)) return;
    if (!base || !syncSame(r, b)) set = true;
    put(l);
  };
  for (const k of /* @__PURE__ */ new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(B || {})])) {
    if (SYNC_KEYS_SKIP.includes(k)) continue;
    if (k === "tagMeta") {
      const l = L.tagMeta || {}, r = R.tagMeta || {}, b = (B == null ? void 0 : B.tagMeta) || {};
      d.tagMeta = { ...r };
      for (const t of /* @__PURE__ */ new Set([...Object.keys(l), ...Object.keys(r), ...Object.keys(b)])) three(l[t], b[t], r[t], (v) => {
        if (v === void 0) delete d.tagMeta[t];
        else d.tagMeta[t] = v;
      });
    } else three(L[k], B == null ? void 0 : B[k], R[k], (v) => {
      if (v === void 0) delete d[k];
      else d[k] = v;
    });
  }
  if (set && !fresh || hold.set && syncDiff(rem, d).some((x) => x.key === "set")) H.set = true;
  return { db: d, hold: H };
}
function syncOut(m, rem, hold) {
  const tune = hold.set ? !!rem.tuneUp : !!m.tuneUp, X = syncFlip(m, tune), R = syncFlip(rem, tune);
  const pick = (what, pre, eq) => {
    const xm = syncById(X[what]), rm = syncById(R[what]), out = [];
    rm.forEach((r, id) => {
      const x = xm.get(id);
      if (hold[pre + id]) out.push(r);
      else if (x) out.push(eq(x, r) ? r : x);
    });
    xm.forEach((x, id) => {
      if (!rm.has(id) && !hold[pre + id]) out.push(x);
    });
    return out;
  };
  return { ...hold.set ? R : X, songs: pick("songs", "s:", (a, b) => syncSongEq(a, b, tune)), setlists: pick("setlists", "l:", syncSetEq) };
}
function syncCompose(cat, band, user, mine, head) {
  const d = composeDb(...[cat || { songs: {} }, band, user, mine].map((x) => x ? deepCopy(x) : null));
  if (!d.tagMeta) d.tagMeta = {};
  const keep = db;
  db = d;
  try {
    migrateAll();
  } finally {
    db = keep;
  }
  if (head) d.baseSha = head;
  return d;
}
function syncUiBusy() {
  return !!inlineEditId || !!slEditSongId || [...document.querySelectorAll(".overlay:not(.hidden)")].some((o) => o.id !== "crd-reader");
}
function syncSettings(b, r) {
  const l = collectUserSettings(), o = {};
  Object.keys(l).forEach((k) => {
    o[k] = b && k in b && b[k] !== l[k] ? l[k] : r && k in r ? r[k] : l[k];
  });
  return o;
}
const SYNC_RACE = /does not match|409|but expected/i;
async function syncRun(o = {}) {
  if (syncBusy && Date.now() - syncBusy < 45e3) return { busy: true };
  syncBusy = Date.now();
  const run = ++syncRunNo, btn = document.getElementById("btn-sync");
  btn.disabled = true;
  btn.classList.add("spin");
  try {
    await syncBaseLoad();
    for (let i = 0; ; i++) {
      try {
        const r = await syncOnce(run, o);
        syncErr = "";
        return r;
      } catch (e) {
        if (acct() && ssTok && /\b401\b|bad credentials/i.test(e.message)) {
          const was = ssTok;
          await ssLoad(true);
          if (i || ssTok === was) {
            ssTokAt = 0;
            throw new Error("the shared GitHub token has expired or was removed: the admin pastes a new one in the Admin tab");
          }
        } else if (i >= 2 || !SYNC_RACE.test(e.message)) throw e;
      }
    }
  } catch (e) {
    if (run === syncRunNo) syncErr = e.message;
    throw e;
  } finally {
    if (run === syncRunNo) {
      syncBusy = 0;
      btn.disabled = false;
      btn.classList.remove("spin");
    }
    syncLocalRefresh();
  }
}
async function syncOnce(run, { send = true, manual = false, close = false }) {
  var _a2, _b2;
  const alive = () => {
    if (run !== syncRunNo) throw new Error("a newer sync took over");
  };
  const cfg = close && ssTok ? getGithubConfig() : await ghReady();
  if (!(cfg == null ? void 0 : cfg.token)) throw new Error(noToken());
  const headers = { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
  if (acct() && (fbRole === null || fbIsAdmin === null)) throw new Error("your role in this band couldn't be read");
  if (acct() && !fbRole && !fbIsAdmin) throw new Error("you aren't in this band: ask the admin");
  await ghLoginEnsure(cfg);
  const login = dataLogin(cfg), ucfg = personalCfg(cfg), userPath = userFileName(cfg), minePath = mineFileName(cfg);
  const base = syncBaseOk() ? syncBase : null;
  const head = await dataHead(cfg);
  const [cat, band, user, mine] = await Promise.all([
    repoGetWithSha(cfg, SONGS_FILE, headers),
    repoGetWithSha(cfg, BAND_FILE, headers),
    repoGetWithSha(ucfg, userPath, headers),
    repoGetWithSha(ucfg, minePath, headers),
    send ? ensureBranch(cfg, ucfg.branch, headers, PERSONAL_REPO) : null
  ]);
  const fresh = !band.json;
  if (fresh && (base || !manual || !send)) throw new Error("".concat(BAND_FILE, " not found"));
  if (!cat.json && !fresh) throw new Error("".concat(SONGS_FILE, " not found"));
  if ((base == null ? void 0 : base.hasUser) && !user.json || (base == null ? void 0 : base.hasMine) && !mine.json) throw new Error("your own files can't be reached");
  if (!user.json) user.from = await personalGet(cfg, userPath);
  if (!mine.json) mine.from = await personalGet(cfg, minePath);
  alive();
  const rem = syncCompose(cat.json, band.json || { songs: {}, setlists: [] }, user.json || user.from, mine.json || mine.from, head);
  if ((base == null ? void 0 : base.data.songs.length) && !rem.songs.length) throw new Error("the repo came back empty");
  db.setlists.forEach((sl) => (sl.items || []).forEach((it) => {
    if (!it.iid) it.iid = uid();
  }));
  const before = { ...db, songs: db.songs.filter((s) => !s.tmp) }, tmp = db.songs.filter((s) => s.tmp);
  const moved = syncCopied(cat.json, band.json, base == null ? void 0 : base.data, before);
  const m = syncMerge(moved.base, moved.loc, rem, base == null ? void 0 : base.hold, fresh);
  const incoming = syncDiff(before, m.db);
  if (incoming.length && (syncUiBusy() || liveRec && !manual)) return { later: true };
  const settings = syncSettings(base == null ? void 0 : base.data.userSettings, rem.userSettings);
  const wasOpen = crdSongId && JSON.stringify(db.songs.find((s) => s.id === crdSongId));
  const was = (base == null ? void 0 : base.wait) || {};
  const setBase = (data, hold2, wait2 = was) => {
    syncBase = { id: uid(), login, at: Date.now(), data, hold: hold2, wait: wait2, hasUser: !!user.json, hasMine: !!mine.json };
    db.syncId = syncBase.id;
    save();
    return syncBaseSave();
  };
  db = deepCopy(m.db);
  db.songs.push(...tmp);
  if (moved.ids.has(crdSongId)) crdSongId = moved.ids.get(crdSongId);
  applyUserSettings(settings);
  await setBase(rem, m.hold);
  try {
    localStorage.setItem(DATA_LOGIN_KEY, login);
  } catch {
  }
  if (incoming.length || !syncSame(settings, base == null ? void 0 : base.data.userSettings)) {
    renderAll();
    const s = crdSongId && db.songs.find((x) => x.id === crdSongId);
    if (s && !crdLeadSong && JSON.stringify(s) !== wasOpen) {
      crdEditKey = s.key || "";
      crdEditTKey = deriveDefaultTKey(s);
      renderCrdBody();
    }
  }
  const res = { incoming, sent: 0, proposed: 0, toAdmin: 0, held: Object.keys(m.hold).length };
  if (!send) return res;
  const fbCaps = liveSignedIn() && fbIsAdmin === false && fbRole !== null && fbRole !== "lead";
  const lead = (fresh || (acct() ? fbRole : (_b2 = (_a2 = band.json) == null ? void 0 : _a2.members) == null ? void 0 : _b2[login]) === "lead" || isAdmin()) && !fbCaps;
  const d = syncOut(m.db, rem, m.hold), as = new Map(m.db.songs.map((s) => [s.id, JSON.stringify(s)]));
  const eff = bandCat(cat.json, band.json);
  let catIn = eff;
  if (lead) {
    catIn = deepCopy(eff);
    await sharePickUp(cfg, catIn);
    alive();
  }
  const out = decomposeDb(d, catIn, band.json, user.json || user.from, login, mine.json || mine.from);
  const admin = isAdmin() || !acct() && liveSignedIn() && fbIsAdmin === null && ADMIN_LOGINS.includes(login);
  let wait = {}, bandNow = out.band;
  const edits = sharedEdits(d, eff, out.cat), held = verSettle(out, cat.json, eff, band.json, d, edits, lead && admin ? /* @__PURE__ */ new Set() : adminSongs(cat.json));
  if (lead) {
    if (!admin && (held.length || Object.keys(was).length)) {
      const p = await proposalWrite(cfg, ucfg, headers, cat.json, band.json, d, { lead, held, was, hold: m.hold });
      res.toAdmin = p.adm;
      wait = p.wait;
    }
  }
  const files = [[userPath, out.user, user, ucfg, false]];
  if (mine.json || mine.from || Object.keys(out.mine.songs).length) files.push([minePath, out.mine, mine, ucfg, false]);
  files.push([SONGS_FILE, out.cat, cat, cfg, true], [BAND_FILE, out.band, band, cfg, true]);
  for (const [path, obj, prev, c, shared] of files) {
    if (shared && !lead) continue;
    if (prev.json) {
      const same = { ...obj };
      if ("rev" in same) same.rev = prev.json.rev;
      if (JSON.stringify(same) === JSON.stringify(prev.json)) continue;
    }
    alive();
    await repoPutFile(c, path, JSON.stringify(obj, null, 1), prev.sha, headers);
    prev.json = obj;
    res.sent++;
  }
  if (!lead) {
    const p = await proposalWrite(cfg, ucfg, headers, cat.json, band.json, d, { held, was, hold: m.hold });
    res.proposed = p.own;
    res.toAdmin = p.adm;
    wait = p.wait;
    bandNow = band.json;
    const vers = held.filter((id) => band.json.songs[id] && !d.songs.find((s) => s.id === id).ref);
    if (vers.length) {
      const b = deepCopy(band.json);
      b.rev = (b.rev || 0) + 1;
      vers.forEach((id) => {
        var _a3;
        const v = (_a3 = out.band.songs[id]) == null ? void 0 : _a3.ver;
        if (v) b.songs[id].ver = v;
        else delete b.songs[id].ver;
      });
      alive();
      try {
        await repoPutFile(cfg, BAND_FILE, JSON.stringify(b, null, 1), band.sha, headers);
        bandNow = band.json = b;
      } catch (e) {
        if (acct() || SYNC_RACE.test(e.message)) throw e;
        vers.forEach((id) => {
          wait[id] = "open";
        });
      }
    }
  }
  alive();
  const now = syncCompose(lead ? out.cat : cat.json, bandNow, out.user, out.mine, res.sent && lead ? await dataHead(cfg).catch(() => head) : head);
  alive();
  if (!!now.tuneUp === !!db.tuneUp) {
    const nm = syncById(now.songs);
    db.songs = db.songs.map((s) => {
      const n = nm.get(s.id);
      return n && !s.tmp && !m.hold["s:" + s.id] && as.get(s.id) === JSON.stringify(s) && (lead && !wait[s.id] || syncSongEq(s, n, db.tuneUp)) ? deepCopy(n) : s;
    });
  }
  db.baseSha = now.baseSha;
  const hold = {};
  Object.keys(m.hold).forEach((k) => {
    if (syncBase.hold[k]) hold[k] = true;
  });
  await setBase(now, hold, wait);
  if (lead && !close && liveCanRun() === true) {
    await liveArchiveFlush();
    fbBackupPush(cfg, !manual);
  }
  return res;
}
function syncNames(list) {
  const n = list.map((x) => x.title);
  return n.length > 4 ? n.slice(0, 4).join(", ") + " +" + (n.length - 4) : n.join(", ");
}
async function syncNow(appToo = true) {
  if (IS_GUEST) return updateCheckNow();
  if (!ghCan()) {
    openAccountModal();
    return;
  }
  let msg = [], ok = false;
  try {
    const r = await syncRun({ manual: true });
    if (r.busy) {
      toast("Already syncing\u2026");
      return;
    }
    if (r.later) {
      toast("Finish or close what you're editing first, then \u21BB Sync", 4500);
      return;
    }
    ok = true;
    if (r.incoming.length) msg.push(tr("Received:") + " " + syncNames(r.incoming.map((x) => ({ title: tr(x.title) }))) + ".");
    if (r.sent) msg.push(tr("Sent to GitHub."));
    if (r.proposed) msg.push(tr("".concat(r.proposed, " change").concat(r.proposed > 1 ? "s" : "", " (songs or setlists) sent to the band's leads as a proposal.")));
    if (r.toAdmin) msg.push(tr("".concat(r.toAdmin, " song change").concat(r.toAdmin > 1 ? "s" : "", " waiting for the admin's OK.")));
    if (r.held) msg.push(tr("\u26A0 ".concat(r.held, " to decide in the Local tab.")));
    proposalsRefresh(true);
  } catch (e) {
    msg = [tr("Sync failed: " + e.message)];
  }
  const u = appToo && await updateCheck(true);
  if (u === "new" && ok) {
    toast("Updating\u2026");
    hardReloadPage();
    return;
  }
  toast(msg.join(" ") || "Everything is up to date", msg.length > 1 || !ok ? 5500 : 3e3);
}
async function syncAuto(close) {
  var _a2;
  if (IS_GUEST || liveRec || !ghCan()) return;
  await syncBaseLoad();
  if (close && !(syncBaseOk() && syncAutoSend() && syncDiff(syncBase.data, db).some((x) => !syncBase.hold[x.key]))) return;
  if (!close && syncBaseOk() && !syncErr && Date.now() - syncBase.at < 6e4) return;
  try {
    const r = await syncRun({ send: syncAutoSend(), close });
    if ((_a2 = r.incoming) == null ? void 0 : _a2.length) toast(tr("Received:") + " " + syncNames(r.incoming.map((x) => ({ title: tr(x.title) }))), 4e3);
  } catch (e) {
    if (close && document.visibilityState === "visible") setTimeout(() => syncAuto(false), 1500);
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") syncAuto(true);
  else setTimeout(() => syncAuto(false), 800);
});
function syncReceive() {
  syncRun({ send: false }).catch(() => {
  });
}
function syncBaseTake(s) {
  if (!syncBaseOk() || !!syncBase.data.tuneUp !== !!db.tuneUp) return;
  const l = syncBase.data.songs, k = l.findIndex((x) => x.id === s.id);
  if (k < 0) l.push(deepCopy(s));
  else l[k] = deepCopy(s);
  delete syncBase.hold["s:" + s.id];
  syncBaseSave();
}
let _syncLT;
function syncLocalSoon() {
  clearTimeout(_syncLT);
  _syncLT = setTimeout(syncLocalRefresh, 300);
}
function syncLocalRefresh() {
  var _a2;
  syncPend = !IS_GUEST && syncBaseOk() ? syncDiff(syncBase.data, db) : [];
  if (syncBaseOk()) Object.keys(syncBase.hold).forEach((k) => {
    if (!syncPend.some((x) => x.key === k)) delete syncBase.hold[k];
  });
  const g = document.getElementById("local-badge");
  if (g) {
    g.textContent = syncPend.length;
    g.classList.toggle("hidden", !syncPend.length);
  }
  if ((_a2 = document.getElementById("tab-local")) == null ? void 0 : _a2.classList.contains("active")) renderLocalTab();
}
function setSyncAutoSend(on) {
  localStorage.setItem(SYNC_SEND_KEY, on ? "1" : "0");
}
const SYNC_FIELD = { ...PROP_FIELD, capo: "Capo", autoSecs: "Scroll time", lyricsOnly: "Lyrics only", hl: "Highlights", mine: "Only for me", ref: "Only for me", propose: "Proposed", name: "Name", type: "Type", date: "Date", liveType: "Kind", img: "Image" };
function syncVal(k, v) {
  if (k === "img" || k === "hl") return v && v.length ? "\u2713" : "\u2014";
  if (k === "dur" || k === "autoSecs") return v ? durFmt(v) : "\u2014";
  if (k === "tr") return esc(trLangs(v));
  return propShow(propNorm(v));
}
function syncRowDetail(x) {
  var _a2;
  if (x.type === "set") return [x.tune && "Half-step down tuning", x.keys.includes("tagMeta") && "Tag colours", x.keys.some((k) => k !== "tagMeta") && "Other settings"].filter(Boolean).map((t) => "<div>".concat(t, "</div>")).join("");
  if (x.type !== "edit") return "";
  const fields = [.../* @__PURE__ */ new Set([...Object.keys(x.was), ...Object.keys(x.now)])].filter((k) => k !== "crd" && k !== "items" && k !== "from" && !SYNC_META.includes(k) && !syncSame(x.was[k], x.now[k]));
  let h = fields.map((k) => "<div><span>".concat(esc(SYNC_FIELD[k] || k), '</span>: <span class="no-tr">').concat(syncVal(k, x.was[k]), " \u2192 ").concat(syncVal(k, x.now[k]), "</span></div>")).join("");
  if (x.key[0] === "s") {
    const p0 = playKeyFor(x.was, db.tuneUp), p1 = playKeyFor(x.now, db.tuneUp), was = p0 && p1 ? crdInKey(x.was.crd, p0, p1) : x.was.crd || "";
    if (was !== (x.now.crd || "")) h += '<details><summary>Chords</summary><div class="prop-diff">'.concat(propLineDiff(was, x.now.crd || ""), "</div></details>");
  } else {
    const plain = ({ mine, ...sl }) => deepCopy(sl), b = { band: { setlists: [plain(x.was)] } };
    const nm = (it) => {
      var _a3;
      return it.type === "song" ? ((_a3 = db.songs.find((s) => s.id === it.songId)) == null ? void 0 : _a3.title) || "?" : it.name || "\u2014";
    };
    const ops = ((_a2 = setlistOps(b, b, /* @__PURE__ */ new Set(), { setlists: [plain(x.now)] })[0]) == null ? void 0 : _a2.items) || [];
    h += ops.map((op) => '<div class="no-tr">'.concat({ remove: "\u2212", insert: "+", move: "\u2195", set: "\u270E" }[op.op], " ").concat(esc(nm(op.item || {})), "</div>")).join("");
  }
  return h;
}
function renderLocalTab() {
  const root = document.getElementById("local-root");
  if (!root) return;
  const token = ghCan(), ready = syncBaseOk(), hold = ready ? syncBase.hold : {}, wait = ready ? syncBase.wait || {} : {};
  const icon = { add: "+", edit: "\u270E", del: "\u2212", set: "\u2699" };
  const row = (x) => '<div class="adm-song local-row"><div class="adm-song-t"><b>'.concat(icon[x.type], " ").concat(x.key[0] === "l" ? "\u2261 " : "").concat(esc(x.type === "set" ? tr(x.title) : x.title), '</b></div>\n      <div class="adm-btns">').concat(hold[x.key] ? '<button class="btn btn-secondary btn-sm" onclick="localKeep('.concat(jsq(x.key), ')" title="Send this device\'s version with the next sync">Keep mine</button>') : "", '\n      <button class="btn btn-secondary btn-sm" onclick="localDiscard(').concat(jsq(x.key), ')" title="Go back to the version in the repo">').concat(hold[x.key] ? "Use the repo's" : "\u2715 Discard", '</button></div>\n      <div class="local-what">').concat(hold[x.key] ? '<div class="adm-warn">Different in the repo too: not sent until you choose</div>' : "").concat(x.key[0] === "s" && !hold[x.key] && wait[x.key.slice(2)] ? '<div class="adm-warn">'.concat(wait[x.key.slice(2)] === "open" ? "Waiting for the admin's OK" : "The admin didn't accept this: \u2715 Discard goes back to the shared version", "</div>") : "").concat(x.type === "add" ? "<div>Only on this device</div>" : x.type === "del" ? "<div>Deleted here</div>" : syncRowDetail(x), "</div></div>");
  const held = syncPend.filter((x) => hold[x.key]), free = syncPend.filter((x) => !hold[x.key]);
  root.innerHTML = '<div class="live-bar"><h3 class="live-req-h">\u{1F4DD} Changes on this device</h3>\n      <span class="live-status">'.concat(ready ? "<span>Last sync</span> ".concat(esc(new Date(syncBase.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))) : "", '</span>\n      <span class="live-bar-right">\n        <label class="tune-toggle cb" title="When the app opens, closes or is left, it syncs by itself. Choose whether that also sends these changes, or only brings in other people\'s (then \u21BB Sync sends them)"><input type="checkbox" ').concat(syncAutoSend() ? "checked" : "", ' onchange="setSyncAutoSend(this.checked); this.blur()"><span class="cb-on">Auto-sync: sends too</span><span class="cb-off">Auto-sync: only receives</span></label>\n        ').concat(syncPend.length > 1 ? '<button class="btn btn-secondary btn-sm" onclick="localDiscardAll()">\u2715 Discard all</button>' : "", "</span></div>\n    ").concat(syncErr ? '<div class="live-err"><span>Last sync failed:</span> <span>'.concat(esc(syncErr), "</span></div>") : "", "\n    ").concat(!token ? '<div class="empty" style="padding:30px 10px">Add your GitHub token in \u22EF \u2192 \u{1F464} Account to sync</div>' : !ready ? '<div class="empty" style="padding:30px 10px">Tap \u21BB Sync once: this list starts from there</div>' : !syncPend.length ? '<div class="empty" style="padding:30px 10px">Nothing changed here since the last sync</div>' : "", "\n    ").concat(held.length ? '<div class="adm-sec"><div class="adm-sec-h"><span>\u26A0 To decide</span> '.concat(held.length > 1 ? '<button class="btn btn-secondary btn-sm" onclick="localKeepAll()">Keep all mine</button>' : "", "</div>").concat(held.map(row).join(""), "</div>") : "", "\n    ").concat(free.length ? '<div class="adm-sec"><div class="adm-sec-h"><span>'.concat(iAmLead() ? "Goes out with the next sync" : "Goes out with the next sync (band songs and setlists as a proposal)", "</span></div>").concat(free.map(row).join(""), "</div>") : "");
}
function localKeep(key) {
  if (!syncBaseOk()) return;
  delete syncBase.hold[key];
  syncBaseSave();
  syncLocalRefresh();
}
function localKeepAll() {
  if (!syncBaseOk() || !confirm("Keep this device's version of everything listed here? The next sync sends it over the repo's.")) return;
  syncBase.hold = {};
  syncBaseSave();
  syncLocalRefresh();
}
function localUndo(x) {
  if (x.key === "set") {
    if (x.tune) flipTune(db, !!syncBase.data.tuneUp);
    x.keys.forEach((k) => {
      if (syncBase.data[k] === void 0) delete db[k];
      else db[k] = deepCopy(syncBase.data[k]);
    });
  } else {
    const what = x.key[0] === "s" ? "songs" : "setlists", id = x.key.slice(2);
    const was = syncFlip(syncBase.data, db.tuneUp)[what].find((y) => y.id === id), k = db[what].findIndex((y) => y.id === id);
    if (!was) {
      if (k >= 0) db[what].splice(k, 1);
    } else if (k >= 0) db[what][k] = deepCopy(was);
    else db[what].push(deepCopy(was));
    if (activeSetId === id && !was) activeSetId = null;
    try {
      localStorage.setItem(SYNC_DROP_KEY, JSON.stringify([.../* @__PURE__ */ new Set([...syncDropped(), id])]));
    } catch {
    }
  }
  delete syncBase.hold[x.key];
}
function syncDropped() {
  try {
    return JSON.parse(localStorage.getItem(SYNC_DROP_KEY) || "[]");
  } catch {
    return [];
  }
}
function localUndoDone(n) {
  save();
  syncBaseSave();
  renderAll();
  renderSetDetail();
  syncLocalRefresh();
  toast(n > 1 ? "Changes discarded" : "Change discarded");
}
function localDiscard(key) {
  if (syncBusy) {
    toast("Already syncing\u2026");
    return;
  }
  syncLocalRefresh();
  const x = syncPend.find((y) => y.key === key);
  if (!x) return;
  if (!confirm(x.type === "add" ? 'Discard "'.concat(x.title, "\"? It's only on this device, so it's gone for good.") : x.type === "del" ? 'Bring "'.concat(x.title, '" back?') : 'Discard your changes to "'.concat(x.title, '"? It goes back to the version in the repo.'))) return;
  localUndo(x);
  localUndoDone(1);
}
function localDiscardAll() {
  if (syncBusy) {
    toast("Already syncing\u2026");
    return;
  }
  syncLocalRefresh();
  const n = syncPend.length, only = syncPend.filter((x) => x.type === "add");
  if (!n || !confirm("Discard all ".concat(n, " changes on this device? Everything goes back to the version in the repo.").concat(only.length ? "\n\nOnly on this device, gone for good: ".concat(syncNames(only)) : ""))) return;
  const set = syncPend.find((x) => x.key === "set");
  if (set) localUndo(set);
  syncDiff(syncBase.data, db).forEach(localUndo);
  localUndoDone(n);
}
const FB_BACKUP_NODES = ["info", "songs", "poster", "requests", "likes", "visits", "liveVisits", "state", "past", "pastPoster", "pastLikes", "pastNotes", "notes"];
async function fbBackupData() {
  const data = { profile: PROFILE, nodes: {} }, missing = [];
  for (const n of FB_BACKUP_NODES) {
    try {
      const v = await fbReq("GET", n);
      if (v != null) data.nodes[n] = v;
    } catch (e) {
      missing.push(n);
    }
  }
  const reqs = data.nodes.requests;
  if (reqs && typeof reqs === "object") {
    for (const r of Object.values(reqs)) if (r && typeof r === "object") delete r.loc;
  }
  if (missing.length) data.unreadable = missing;
  return data;
}
async function gitBlobSha(bytes) {
  const head = new TextEncoder().encode("blob ".concat(bytes.length, "\0"));
  const all = new Uint8Array(head.length + bytes.length);
  all.set(head);
  all.set(bytes, head.length);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-1", all));
  return [...h].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function fbBackupPush(cfg, quiet) {
  var _a2;
  if (!liveSignedIn() || !(cfg == null ? void 0 : cfg.token)) return;
  try {
    const data = await fbBackupData();
    if (((_a2 = data.unreadable) == null ? void 0 : _a2.length) === FB_BACKUP_NODES.length) return;
    const bytes = new TextEncoder().encode(JSON.stringify(data, null, 2));
    const file = "firebase_backup/".concat(PROFILE, ".json");
    const url = "https://api.github.com/repos/".concat(cfg.owner, "/").concat(cfg.repo, "/contents/").concat(file);
    const headers = { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
    let sha;
    const g = await fetch("".concat(url, "?ref=").concat(encodeURIComponent(cfg.branch)), { headers, cache: "no-store" });
    if (g.ok) {
      sha = (await g.json()).sha;
      if (sha && sha === await gitBlobSha(bytes)) return;
    } else if (g.status !== 404) throw new Error("GET ".concat(g.status));
    let bin = "";
    for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    const body = { message: "Firebase backup ".concat(file, " via Repertoire app"), content: btoa(bin), branch: cfg.branch, ...ghWho() };
    if (sha) body.sha = sha;
    const r = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      throw new Error(e.message || "PUT ".concat(r.status));
    }
    if (!quiet) toast("Live and past gigs backed up to GitHub");
  } catch (e) {
    if (!quiet) toast("Firebase backup failed: " + e.message, 4500);
  }
}
(function() {
  const handle = document.getElementById("sets-resize");
  const sidebar = document.getElementById("sets-sidebar");
  let dragging = false, startX = 0, startW = 0;
  function onStart(e) {
    dragging = true;
    handle.classList.add("dragging");
    startX = e.touches ? e.touches[0].clientX : e.clientX;
    startW = sidebar.offsetWidth;
    e.preventDefault();
  }
  function onMove(e) {
    if (!dragging) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    sidebar.style.width = Math.max(120, Math.min(480, startW + x - startX)) + "px";
  }
  function onEnd() {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove("dragging");
  }
  handle.addEventListener("mousedown", onStart);
  handle.addEventListener("touchstart", onStart, { passive: false });
  document.addEventListener("mousemove", onMove);
  document.addEventListener("touchmove", onMove, { passive: false });
  document.addEventListener("mouseup", onEnd);
  document.addEventListener("touchend", onEnd);
})();
const APP_BUILD = "2027-01-02 14:45";
document.getElementById("app-build").textContent = "Build " + APP_BUILD;
const UG_TYPES = ["ukulele-chords", "bass-tabs", "drum-tabs", "power-tab", "chords", "tabs", "tab", "official", "pro"];
function parseUGUrl(url) {
  if (!url) return null;
  const m = url.match(/\/tab\/([^/?#]+)\/([^/?#]+)/);
  if (!m) return /ultimate-guitar\.com\/tab\/\d+/i.test(url) ? { title: "", artist: "", ugLink: normalizeUG(url) } : null;
  const artistSlug = m[1];
  let titleSlug = m[2].replace(/-\d+$/, "");
  for (const t of UG_TYPES) {
    if (titleSlug.endsWith("-" + t)) {
      titleSlug = titleSlug.slice(0, -(t.length + 1));
      break;
    }
  }
  const toTitle = (s) => s.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return { title: toTitle(titleSlug), artist: toTitle(artistSlug), ugLink: normalizeUG(url) };
}
function openUGImport(noFocus) {
  document.getElementById("ug-import-url").value = "";
  for (const f of ["ug-import-title", "ug-import-artist", "ug-import-tags"]) {
    const el = document.getElementById(f);
    el.value = "";
    el.dataset.auto = "";
  }
  document.getElementById("ug-import-crd").value = "";
  delete document.getElementById("ug-import-crd").dataset.key;
  document.getElementById("ug-import-key").value = "";
  document.getElementById("ug-import-orig").value = "";
  document.getElementById("ug-import-play").textContent = "";
  document.getElementById("ug-import-capo").value = "";
  document.getElementById("ug-import-tryout").checked = false;
  document.getElementById("ug-import-mine").checked = !iAmLead();
  document.getElementById("ug-import-btn").disabled = true;
  openModal("ug-import-modal");
  dupOpen("ug-import-");
  if (!noFocus) setTimeout(() => document.getElementById("ug-import-url").focus(), 0);
}
function ugShareMeta(text) {
  let t = String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).join(" ").replace(/\s*(on|at|via|from)\s+ultimate[- ]?guitar(\.com)?\b.*$/i, "").replace(/^(check out|look at|i found|listen to)\s*:?\s*/i, "").replace(/[\s:\-–—|]+$/, "").trim();
  const m = t.match(/^(.+?)\s+by\s+(.+)$/i);
  if (!m) return { title: "", artist: "" };
  const title = m[1].replace(/\s*\(?\b(official|chords|tabs?|ukulele chords|bass tabs|guitar pro|power tab|pro|ver(sion)?\s*\d+)\b\)?\s*$/ig, "").replace(/^["“'‘]+|["”'’]+$/g, "").trim();
  return { title, artist: m[2].replace(/^["“'‘]+|["”'’]+$/g, "").trim() };
}
function pasteUGLink() {
  var _a2;
  const more = document.getElementById("hdr-more");
  if (more.classList.contains("open")) toggleHdrMore();
  const fail = () => toast("Can\u2019t read the clipboard");
  if (!((_a2 = navigator.clipboard) == null ? void 0 : _a2.readText)) {
    fail();
    return;
  }
  navigator.clipboard.readText().then((t) => {
    const link = String(t || "").match(UG_LINK_RE);
    if (!link) {
      toast("No song link in the clipboard \u2014 in the chords app: Share \u2192 Copy link");
      return;
    }
    openUGImport(true);
    document.getElementById("ug-import-url").value = link[0];
    const meta = ugShareMeta(t.replace(link[0], ""));
    if (meta.title) {
      const el = document.getElementById("ug-import-title");
      el.value = meta.title;
      el.dataset.auto = "1";
    }
    if (meta.artist) {
      const el = document.getElementById("ug-import-artist");
      el.value = meta.artist;
      el.dataset.auto = "1";
    }
    onUGImportInput();
    if (!document.getElementById("ug-import-title").value.trim()) {
      toast("This link has no song name \u2014 type the title, then copy the chords and tap \u{1F4CB} Paste chords", 4500);
      return;
    }
    toast("Now copy the chords in the chords app and tap \u{1F4CB} Paste chords");
  }, fail);
}
function onUGImportInput() {
  const url = document.getElementById("ug-import-url").value.trim();
  const parsed = parseUGUrl(url);
  const fill = (id, v) => {
    const el = document.getElementById(id);
    if (v && (!el.value.trim() || el.dataset.auto === "1")) {
      el.value = v;
      el.dataset.auto = "1";
    }
  };
  if (parsed) {
    fill("ug-import-title", parsed.title);
    fill("ug-import-artist", parsed.artist);
  }
  document.getElementById("ug-import-btn").disabled = !parsed;
  dupRender("ug-import-");
}
function quickAddUGImport() {
  const url = document.getElementById("ug-import-url").value.trim();
  const parsed = parseUGUrl(url);
  if (!parsed) return;
  const titleEl = document.getElementById("ug-import-title");
  const title = titleEl.value.trim();
  if (!title) {
    toast("Type the song title");
    titleEl.focus();
    return;
  }
  if (!dupConfirm("ug-import-")) return;
  const artist = tagList(document.getElementById("ug-import-artist").value || parsed.artist).join(", ");
  const tags = tagList(document.getElementById("ug-import-tags").value).join(", ");
  db.songs.push({
    id: uid(),
    title,
    artist,
    tags,
    key: document.getElementById("ug-import-key").value.trim(),
    capo: document.getElementById("ug-import-capo").value.trim(),
    harp: "",
    origKey: document.getElementById("ug-import-orig").value.trim(),
    crd: formSheetToPlay("ug-import-"),
    tryOut: !document.getElementById("ug-import-tryout").checked,
    lyricsOnly: false,
    ...document.getElementById("ug-import-mine").checked ? { mine: true } : {}
  });
  save();
  renderAll();
  closeModal("ug-import-modal");
  toast("Song added");
}
const UG_LINK_RE = /https?:\/\/\S*ultimate-guitar\.com\/\S+/i;
function tidyPastedChords(t) {
  return String(t || "").replace(/\r\n?/g, "\n").replace(/\[\/?(ch|tab)\]/g, "").replace(/ /g, " ").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "").replace(/\s+$/, "");
}
function pasteCrdInto(id) {
  var _a2;
  const el = document.getElementById(id);
  if (!el) return;
  const fail = () => toast("Can\u2019t read the clipboard \u2014 long-press the box and Paste");
  if (!((_a2 = navigator.clipboard) == null ? void 0 : _a2.readText)) {
    fail();
    return;
  }
  navigator.clipboard.readText().then((t) => {
    if (!t || !t.trim()) {
      toast("Clipboard is empty");
      return;
    }
    const link = t.length < 400 && t.match(UG_LINK_RE);
    if (link && id === "ug-import-crd" && document.getElementById("ug-import-url").value.trim()) {
      toast("The clipboard still holds the link \u2014 copy the chords in the chords app first");
      return;
    }
    if (link && id === "ug-import-crd") {
      const lf = document.getElementById("ug-import-url");
      lf.value = link[0];
      lf.dispatchEvent(new Event("input", { bubbles: true }));
      toast("Link pasted \u2014 now copy the chords and Paste again");
      return;
    }
    if (link) {
      toast("That\u2019s a song link \u2014 copy the chords in the chords app, then Paste");
      return;
    }
    if (el.value.trim() && !confirm("Replace the current chord sheet with the pasted one?")) return;
    const r = crdAutoFix(tidyPastedChords(t)), sum = crdFixSummary(r.notes);
    el.value = r.text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    const capoEl = document.getElementById(id.replace(/crd$/, "capo"));
    const capo = r.capo && capoEl && !capoEl.value.trim() && r.capo !== "0";
    if (capo) {
      capoEl.value = r.capo;
      capoEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    toast("Chords pasted" + (sum || capo ? " \u2014 " + [sum, capo ? "capo " + r.capo + " from the sheet" : ""].filter(Boolean).join(", ") : ""), sum ? 4e3 : void 0);
  }, fail);
}
function lrcNorm(t, keepBrackets) {
  let v = String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (!keepBrackets) v = v.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s[-\u2013\u2014]\s.*$/, "");
  v = v.replace(/['\u2018\u2019`\u00b4]/g, "").replace(/&/g, " and ").replace(/[\s!-\/:-@\[-`{-~\u00a1-\u00bf\u2010-\u2027]+/g, " ").trim();
  return v || (keepBrackets ? "" : lrcNorm(t, true));
}
function lrcPick(results, title, artist) {
  const t = lrcNorm(title), a = lrcNorm(artist);
  if (!t) return null;
  const has = (x, y) => (" " + x + " ").includes(" " + y + " ");
  const ok = (Array.isArray(results) ? results : []).filter((r) => {
    if (!r || r.instrumental || !String(r.plainLyrics || "").trim() || lrcNorm(r.trackName) !== t) return false;
    const ra = lrcNorm(r.artistName);
    return !a || !!ra && (has(ra, a) || has(a, ra));
  });
  const key = (r) => lrcNorm(r.plainLyrics, true), n = /* @__PURE__ */ new Map();
  ok.forEach((r) => n.set(key(r), (n.get(key(r)) || 0) + 1));
  return ok.reduce((best, r) => !best || n.get(key(r)) > n.get(key(best)) ? r : best, null);
}
async function lyricsLookup(title, artist) {
  const r = await fetch("https://lrclib.net/api/search?track_name=" + encodeURIComponent(title) + (artist ? "&artist_name=" + encodeURIComponent(artist) : ""));
  if (!r.ok) throw new Error("HTTP " + r.status);
  return lrcPick(await r.json(), title, artist);
}
function crdFormSong(id) {
  const val = (f) => {
    var _a2;
    return (((_a2 = document.getElementById(id.replace(/crd$/, f))) == null ? void 0 : _a2.value) || "").trim();
  };
  const title = val("title");
  if (!title) {
    toast("Type the song title");
    return null;
  }
  return { title, artist: songArtist({ artist: val("artist") }) };
}
let lyricsBusy = false;
async function guessLyricsInto(id) {
  var _a2;
  const el = document.getElementById(id), q = el && !lyricsBusy && crdFormSong(id);
  if (!q) return;
  const ask = () => confirm("Replace the current chord sheet with the lyrics found on the web?");
  const before = el.value;
  if (before.trim() && !ask()) return;
  lyricsBusy = true;
  toast("Looking it up\u2026");
  let hit;
  try {
    hit = await lyricsLookup(q.title, q.artist);
  } catch {
    toast("Can\u2019t reach the lyrics site \u2014 check the connection");
    return;
  } finally {
    lyricsBusy = false;
  }
  if (!el.isConnected || ((_a2 = document.getElementById(id.replace(/crd$/, "title"))) == null ? void 0 : _a2.value.trim()) !== q.title) return;
  if (!hit) {
    toast("Lyrics not found");
    return;
  }
  if (el.value !== before && el.value.trim() && !ask()) return;
  el.value = crdAutoFix(tidyPastedChords(hit.plainLyrics)).text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  toast("Lyrics found: " + hit.trackName + (hit.artistName ? " \xB7 " + hit.artistName : ""), 4e3);
}
function findOnUG(id) {
  const q = crdFormSong(id);
  if (q) window.open(ugSearchUrl(q.title, q.artist), "_blank", "noopener");
}
function ugSearchUrl(title, artist) {
  return "https://www.ultimate-guitar.com/search.php?search_type=title&value=" + encodeURIComponent((artist + " " + title).trim());
}
function ugPageUrl(title, artist) {
  return "https://duckduckgo.com/?q=" + encodeURIComponent("\\site:tabs.ultimate-guitar.com " + (artist + " " + title).trim() + " chords");
}
let ugLinkIds = [], ugLastPaste = null;
function openUGLinks() {
  ugLinkIds = visibleSongs().filter((s) => !(s.crd || "").trim() && s.title).sort((a, b) => a.title.localeCompare(b.title)).map((s) => s.id);
  if (!ugLinkIds.length) {
    toast("Every song has chords");
    return;
  }
  renderUGLinks();
  openModal("uglinks-modal");
}
function renderUGLinks() {
  const link = (url, cls, text, title) => '<a class="'.concat(cls, '" href="').concat(esc(url), '" target="_blank" rel="noopener noreferrer"').concat(title ? ' title="'.concat(title, '"') : "", ">").concat(text, "</a>");
  document.getElementById("uglinks-body").innerHTML = ugLinkIds.map((id) => db.songs.find((x) => x.id === id)).filter(Boolean).map((s) => {
    const artist = songArtist(s), done = !!(s.crd || "").trim();
    return '<div class="tl-row">'.concat(link(ugPageUrl(s.title, artist), "tl-name no-tr", esc(s.title)), '<span class="tl-n no-tr">').concat(esc(artist), "</span>\n    ").concat(link(ugSearchUrl(s.title, artist), "btn btn-secondary btn-sm btn-icon ug-all", "\u{1F50D}", "All versions"), '\n    <button class="btn ').concat(done ? "btn-secondary" : "btn-primary", ' btn-sm" onclick="ugLinksPaste(').concat(jsq(s.id), ')" title="Save the copied chords on this song">').concat(done ? "\u2713 Pasted" : "\u{1F4CB} Paste", "</button>").concat(done ? '\n    <button class="btn btn-primary btn-sm" onclick="ugEditOpen('.concat(jsq(s.id), ')" title="Open the chords in the full editor">\u2922 Edit</button>') : "", "</div>");
  }).join("");
}
let ugEditId = null, ugEditWas = "";
const ugEditVals = () => JSON.stringify(["crd", "orig", "key", "capo"].map((f) => document.getElementById("ugl-" + f).value));
function ugEditOpen(id) {
  const s = db.songs.find((x) => x.id === id);
  if (!s || bulkBusy()) return;
  const set = (f, v) => {
    document.getElementById("ugl-" + f).value = v || "";
  };
  set("crd", sheetTextFor(s));
  set("orig", s.origKey);
  set("key", s.key);
  set("capo", s.capo);
  document.getElementById("ugl-crd").dataset.key = sheetKeyFor(s) || "";
  ugEditId = id;
  ugEditWas = ugEditVals();
  openCrdEditor("ugl-crd");
}
function ugEditDone() {
  const s = db.songs.find((x) => x.id === ugEditId), val = (f) => document.getElementById("ugl-" + f).value;
  ugEditId = null;
  if (!s || ugEditVals() === ugEditWas) return;
  s.origKey = val("orig").trim();
  saveBandKeyCapo(s, val("key"), val("capo"), val("crd"), formSheetKey("ugl-"));
  save();
  renderAll();
  renderUGLinks();
  toast("Song updated");
}
function ugPasteOn(s, text) {
  const r = crdAutoFix(tidyPastedChords(text)), n = parseInt(r.capo, 10) || 0;
  const from = n ? playKeyFor({ key: parseKeyName(s.origKey) ? s.origKey : s.key, capo: n }, false) : sheetKeyFor(s);
  const capo = !!n && !String(s.capo || "").trim();
  saveBandKeyCapo(s, s.key, capo ? String(n) : String(s.capo || ""), r.text, from);
  return { sum: crdFixSummary(r.notes), capo: capo ? n : 0 };
}
function ugLinksPaste(id) {
  var _a2;
  if (bulkBusy()) return;
  const fail = () => toast("Can\u2019t read the clipboard");
  if (!((_a2 = navigator.clipboard) == null ? void 0 : _a2.readText)) {
    fail();
    return;
  }
  navigator.clipboard.readText().then((t) => {
    const s = db.songs.find((x) => x.id === id);
    if (!s) return;
    if (!t || !t.trim()) {
      toast("Clipboard is empty");
      return;
    }
    if (t.length < 400 && UG_LINK_RE.test(t)) {
      toast("That\u2019s a song link \u2014 copy the chords in the chords app, then Paste");
      return;
    }
    if (ugLastPaste && ugLastPaste.id !== id && ugLastPaste.text === t) {
      toast("The clipboard still holds the previous song\u2019s chords");
      return;
    }
    if (!crdChordRoots(tidyPastedChords(t)).length && !confirm(tr("No chords found in what you copied. Paste it anyway?"))) return;
    if ((s.crd || "").trim() && !confirm(tr("Replace the current chord sheet with the pasted one?"))) return;
    const r = ugPasteOn(s, t);
    ugLastPaste = { id, text: t };
    save();
    renderAll();
    renderUGLinks();
    toast("Chords pasted" + (r.sum || r.capo ? " \u2014 " + [r.sum, r.capo ? "capo " + r.capo + " from the sheet" : ""].filter(Boolean).join(", ") : ""), r.sum ? 4e3 : void 0);
  }, fail);
}
document.getElementById("ug-import-url").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !document.getElementById("ug-import-btn").disabled) quickAddUGImport();
});
["ug-import-artist", "ug-import-tags"].forEach((id) => document.getElementById(id).addEventListener("keydown", (e) => {
  if (e.key === "Enter" && tagAcEl.style.display === "none" && !document.getElementById("ug-import-btn").disabled) quickAddUGImport();
}));
const tagAcEl = document.getElementById("tag-ac");
let tagAcTarget = null;
function allTags(kind) {
  const s = /* @__PURE__ */ new Set();
  db.songs.forEach((song) => (kind ? tagList(song[kind]) : songTagList(song)).forEach((t) => s.add(t)));
  return [...s].sort((a, b) => a.localeCompare(b));
}
function showTagAc(input) {
  tagAcTarget = input;
  const val = input.value;
  const lastComma = val.lastIndexOf(",");
  const partial = val.slice(lastComma + 1).trimStart().toLowerCase();
  const bulk = input.id === "bulk-name";
  if (!partial && !bulk) {
    hideTagAc();
    return;
  }
  const already = val.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
  const matches = allTags((bulk ? document.getElementById("bulk-artist").checked : /artist$/.test(input.id)) ? "artist" : "tags").filter((t) => t.toLowerCase().startsWith(partial) && !already.includes(t.toLowerCase()));
  if (!matches.length) {
    hideTagAc();
    return;
  }
  const rect = input.getBoundingClientRect();
  tagAcEl.style.left = rect.left + "px";
  tagAcEl.style.top = rect.bottom + 4 + "px";
  tagAcEl.style.width = rect.width + "px";
  tagAcEl.innerHTML = (bulk ? matches : matches.slice(0, 8)).map(
    (t) => '<div class="tag-ac-item" onmousedown="selectTagAc(event,'.concat(jsq(t), ')">').concat(esc(t), "</div>")
  ).join("");
  tagAcEl.style.display = "block";
}
function hideTagAc() {
  tagAcEl.style.display = "none";
  tagAcTarget = null;
}
function selectTagAc(e, tag) {
  e.preventDefault();
  if (!tagAcTarget) return;
  const val = tagAcTarget.value;
  const lastComma = val.lastIndexOf(",");
  const prefix = lastComma >= 0 ? val.slice(0, lastComma + 1) + " " : "";
  tagAcTarget.value = prefix + tag + (/artist$|^bulk-name$/.test(tagAcTarget.id) ? "" : ", ");
  if (document.activeElement !== tagAcTarget) tagAcTarget.focus();
  hideTagAc();
}
const TAG_AC_IDS = ["f-", "ie-", "sl-ie-", "ug-import-"].flatMap((p) => [p + "artist", p + "tags"]).concat("bulk-name");
document.addEventListener("input", (e) => {
  if (TAG_AC_IDS.includes(e.target.id)) showTagAc(e.target);
});
document.addEventListener("focusin", (e) => {
  if (e.target.id === "bulk-name") showTagAc(e.target);
});
document.addEventListener("focusout", (e) => {
  if (TAG_AC_IDS.includes(e.target.id)) setTimeout(hideTagAc, 150);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && tagAcEl.style.display !== "none") {
    hideTagAc();
    e.stopPropagation();
  }
});
const FB_CFG_KEY = "rep_firebase";
const FB_API_KEY = "AIzaSyAV9Nsn9VonS0oo9wpqDU4qIsiyAF8e3ig";
const FB_DB_URL = "https://two-of-us-live-default-rtdb.europe-west1.firebasedatabase.app";
const LIVE_SET_KEY = "rep_live_set_" + PROFILE + DATA_NS;
const LIVE_VIEW_KEY = "rep_live_view_" + PROFILE + DATA_NS;
const LIVE_GIG_KEY = "rep_live_gig_" + PROFILE + DATA_NS;
const LIVE_IMG_KEY = "rep_live_img_" + PROFILE + DATA_NS;
const LIVE_ROUND_KEY = "rep_live_round_" + PROFILE + DATA_NS;
const LIVE_PUB_KEY = "rep_live_pub_" + PROFILE + DATA_NS;
const LIVE_NOW_KEY = "rep_live_now_" + PROFILE + DATA_NS;
function liveReqRound() {
  if (liveState) return +liveState.reqRound || 0;
  try {
    return +localStorage.getItem(LIVE_ROUND_KEY) || 0;
  } catch {
    return 0;
  }
}
function liveReqCounts() {
  const out = {};
  liveReqList().forEach((r) => {
    if (r.songId && db.songs.some((s) => s.id === r.songId)) out[r.songId] = (out[r.songId] || 0) + 1;
  });
  return out;
}
function liveReqLoaded(r) {
  const rr = liveReqRound();
  return !!(r == null ? void 0 : r.locNote) || rr > 0 && +(r == null ? void 0 : r.at) > 0 && +r.at < rr - 6e5;
}
function liveLikeLoaded(phone) {
  return String(phone).startsWith("snp");
}
function liveReqCountsOwn() {
  const out = {};
  liveReqList().forEach((r) => {
    if (r.songId && !liveReqLoaded(r) && db.songs.some((s) => s.id === r.songId)) out[r.songId] = (out[r.songId] || 0) + 1;
  });
  return out;
}
function liveLikeCountsOwn() {
  const out = {};
  db.songs.forEach((s) => {
    const v = liveLikes == null ? void 0 : liveLikes[fbKey(s.id)];
    const n = v && typeof v === "object" ? Object.keys(v).filter((ph) => !liveLikeLoaded(ph)).length : 0;
    if (n) out[s.id] = n;
  });
  return out;
}
function liveLikeRound() {
  if (liveState) return +liveState.likeRound || 0;
  try {
    return +localStorage.getItem(LIVE_LIKE_ROUND_KEY) || 0;
  } catch {
    return 0;
  }
}
const LIVE_LIKE_ROUND_KEY = "rep_live_like_round_" + PROFILE + DATA_NS;
let liveState = null, liveStateP = null;
function fbObj(x) {
  if (Array.isArray(x)) {
    const o = {};
    x.forEach((v, i) => {
      if (v != null) o[i] = v;
    });
    return o;
  }
  return x && typeof x === "object" ? x : {};
}
function tallyKeys(byId) {
  return Object.fromEntries(Object.entries(byId || {}).filter(([, n]) => +n > 0).map(([id, n]) => [fbKey(id), +n]));
}
function liveStateErrMsg(e) {
  return /permission/i.test((e == null ? void 0 : e.message) || "") ? "the Firebase rules need the new `state` part \u2014 paste the rules from FIREBASE_SETUP.md again" : (e == null ? void 0 : e.message) || "error";
}
function tallyRoundKey(round) {
  return round === "backup" ? "backup" : "r" + (+round || 0);
}
function liveStateEnsure(fresh) {
  if (liveState && !fresh) return Promise.resolve(liveState);
  if (liveStateP) return liveStateP;
  liveStateP = (async () => {
    let st = await fbReq("GET", "state");
    if (!st || typeof st !== "object") st = liveCanRun() === false ? {} : await liveStateMigrate();
    liveState = st;
    try {
      if (st.reqRound) localStorage.setItem(LIVE_ROUND_KEY, String(st.reqRound));
      if (st.likeRound) localStorage.setItem(LIVE_LIKE_ROUND_KEY, String(st.likeRound));
    } catch {
    }
    return st;
  })().finally(() => {
    liveStateP = null;
  });
  return liveStateP;
}
async function liveStateRefresh() {
  try {
    await liveStateEnsure(true);
  } catch (e) {
    toast("Couldn't read the totals: " + liveStateErrMsg(e), 4500);
    return;
  }
  if (document.getElementById("live-visits")) renderLiveVisits();
}
async function liveStateMigrate() {
  const old = db.songTally || {};
  const rounds = (m) => Object.fromEntries(Object.entries(m || {}).map(([r, c]) => [tallyRoundKey(r), tallyKeys(c)]).filter(([, c]) => Object.keys(c).length));
  let rq = 0, lk = 0;
  try {
    rq = +localStorage.getItem(LIVE_ROUND_KEY) || 0;
    lk = +localStorage.getItem(LIVE_LIKE_ROUND_KEY) || 0;
  } catch {
  }
  const tally = { likes: rounds(old.likes), reqs: rounds(old.reqs) };
  if (old.phones) tally.phones = { ...old.phones };
  else if (+old.visits) tally.phones = { _older: +old.visits };
  if (old.base) tally.base = { likes: tallyKeys(old.base.likes), reqs: tallyKeys(old.base.reqs), visits: +old.base.visits || 0, phones: +old.base.phones || 0 };
  const st = { reqRound: rq || Date.now(), likeRound: lk || Date.now(), tally, migratedAt: Date.now() };
  await fbReq("PUT", "state", st);
  if (db.songTally) {
    delete db.songTally;
    save();
  }
  return st;
}
function liveTally() {
  const t = (liveState == null ? void 0 : liveState.tally) || {};
  if (!(liveState == null ? void 0 : liveState.tally) && !(liveState == null ? void 0 : liveState.stamp)) return {};
  const idOf = {};
  db.songs.forEach((x) => {
    idOf[fbKey(x.id)] = x.id;
  });
  const songs = (m) => {
    const o = {};
    Object.entries(fbObj(m)).forEach(([k, n]) => {
      if (idOf[k] && +n > 0) o[idOf[k]] = +n;
    });
    return o;
  };
  const rounds = (m) => {
    const o = {};
    Object.entries(fbObj(m)).forEach(([r, c]) => {
      o[r[0] === "r" ? r.slice(1) : r] = songs(c);
    });
    return o;
  };
  const out = { likes: rounds(t.likes), reqs: rounds(t.reqs) };
  const st = (liveState == null ? void 0 : liveState.stamp) || {};
  const merge = (kind, counts) => Object.entries(counts).forEach(([rk, c]) => {
    const r = rk[0] === "r" ? rk.slice(1) : rk, o = out[kind][r] = out[kind][r] || {};
    Object.entries(c).forEach(([k, n]) => {
      const id = idOf[k];
      if (id && n > (o[id] || 0)) o[id] = n;
    });
  });
  const lc = {}, rc = {};
  Object.entries(fbObj(st.likes)).forEach(([rk, songsM]) => {
    lc[rk] = {};
    Object.entries(fbObj(songsM)).forEach(([k, ph]) => {
      const n = Object.keys(fbObj(ph)).length;
      if (n) lc[rk][k] = n;
    });
  });
  Object.entries(fbObj(st.reqs)).forEach(([rk, ids]) => {
    rc[rk] = {};
    Object.values(fbObj(ids)).forEach((k) => {
      if (typeof k === "string") rc[rk][k] = (rc[rk][k] || 0) + 1;
    });
  });
  merge("likes", lc);
  merge("reqs", rc);
  if (t.phones) out.phones = { ...fbObj(t.phones) };
  if (t.base) out.base = { likes: songs(t.base.likes), reqs: songs(t.base.reqs), visits: +t.base.visits || 0, phones: +t.base.phones || 0 };
  return out;
}
const LIVE_GIG = PROFILE + DATA_NS;
const FB_SETUP_URL = "https://github.com/andreabarsanti-alt/Repertoire/blob/main/FIREBASE_SETUP.md";
const QR_LIB_URLS = [
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js",
  "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"
];
let fbIdToken = null, fbIdExp = 0;
let liveReqs = {};
let liveInfo = null;
let liveES = null, liveESState = "off", liveTokenTimer = null, liveRetryTimer = null;
let liveSeen = null;
let liveFresh = /* @__PURE__ */ new Set();
let liveShowDone = true, liveEditingSetup = false;
const LIVE_LOC_KEY = "rep_live_loc_" + PROFILE + DATA_NS;
const LIVE_NEAR_M = 300;
function getLiveGig() {
  try {
    return JSON.parse(localStorage.getItem(LIVE_GIG_KEY) || "null") || {};
  } catch {
    return {};
  }
}
function liveGigPatch() {
  const g = getLiveGig(), at = g.when ? new Date(g.when).getTime() : NaN;
  return { gigPlace: (g.place || "").trim().slice(0, 120) || null, gigAt: Number.isFinite(at) ? at : null };
}
let liveGigTimer = null;
function liveSetGig() {
  var _a2, _b2;
  const place = ((_a2 = document.getElementById("live-gig-place")) == null ? void 0 : _a2.value) || "";
  const when = ((_b2 = document.getElementById("live-gig-when")) == null ? void 0 : _b2.value) || "";
  localStorage.setItem(LIVE_GIG_KEY, JSON.stringify({ place, when }));
  if (!livePublished()) return;
  clearTimeout(liveGigTimer);
  liveGigTimer = setTimeout(async () => {
    try {
      await fbReq("PATCH", "info", liveGigPatch());
      toast("Gig place/time updated on the audience page");
    } catch (e) {
      toast("Update failed: " + e.message, 4500);
    }
  }, 800);
}
const LIVE_IMG_MAX = 1200, LIVE_IMG_BYTES = 45e4;
function getLiveImg() {
  return localStorage.getItem(LIVE_IMG_KEY) || "";
}
function liveShrinkImage(file, max = LIVE_IMG_MAX, bytes = LIVE_IMG_BYTES) {
  return new Promise((resolve, reject) => {
    const isUrl = typeof file === "string", url = isUrl ? file : URL.createObjectURL(file), im = new Image();
    const done = () => {
      if (!isUrl) URL.revokeObjectURL(url);
    };
    im.onload = () => {
      done();
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      let w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), out = "";
      for (let i = 0; i < 6; i++) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, w, h);
        g.drawImage(im, 0, 0, w, h);
        out = c.toDataURL("image/jpeg", i < 3 ? 0.82 - i * 0.12 : 0.6);
        if (out.length <= bytes) break;
        if (i >= 2) {
          w = Math.round(w * 0.8);
          h = Math.round(h * 0.8);
        }
      }
      resolve(out);
    };
    im.onerror = () => {
      done();
      reject(new Error("not an image this device can read"));
    };
    im.src = url;
  });
}
async function livePushImg() {
  const img = getLiveImg();
  if (img) {
    const at = Date.now();
    await fbReq("PUT", "poster", { img, at });
    await fbReq("PATCH", "info", { posterV: at });
  } else {
    await fbReq("PATCH", "info", { posterV: null });
    await fbReq("DELETE", "poster");
  }
}
async function livePickImg(input) {
  var _a2;
  const f = (_a2 = input.files) == null ? void 0 : _a2[0];
  input.value = "";
  if (!f) return;
  let img;
  try {
    img = await liveShrinkImage(f);
  } catch (e) {
    toast("Image failed: " + e.message, 4500);
    return;
  }
  try {
    localStorage.setItem(LIVE_IMG_KEY, img);
  } catch {
    toast("Image too big to keep on this device");
    return;
  }
  renderLive();
  if (!livePublished()) {
    toast("Image saved \u2014 it goes on the audience page when you publish");
    return;
  }
  try {
    await livePushImg();
    toast("Image updated on the audience page");
  } catch (e) {
    toast("Image upload failed: " + e.message, 4500);
  }
}
async function liveRemoveImg() {
  if (!confirm("Remove the gig image?")) return;
  localStorage.removeItem(LIVE_IMG_KEY);
  renderLive();
  if (!livePublished()) return;
  try {
    await livePushImg();
    toast("Image removed from the audience page");
  } catch (e) {
    toast("Update failed: " + e.message, 4500);
  }
}
function getVenueLoc() {
  try {
    return JSON.parse(localStorage.getItem(LIVE_LOC_KEY) || "null");
  } catch {
    return null;
  }
}
function liveCaptureVenue(manual) {
  if (!navigator.geolocation) {
    if (manual) toast("Location isn't available on this device");
    return;
  }
  navigator.geolocation.getCurrentPosition((p) => {
    localStorage.setItem(LIVE_LOC_KEY, JSON.stringify({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0), at: Date.now() }));
    if (manual) toast("Venue location set");
    renderLive();
  }, (e) => {
    if (manual) toast(e.code === 1 ? "Location permission denied \u2014 allow it for this site in Settings" : "Couldn't get your location", 4e3);
  }, { enableHighAccuracy: true, timeout: 15e3, maximumAge: 6e4 });
}
function distM(a, b) {
  const R = 6371e3, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function fmtDist(m) {
  return m < 1e3 ? Math.round(m / 10) * 10 + " m" : (m < 1e4 ? (m / 1e3).toFixed(1) : Math.round(m / 1e3)) + " km";
}
function liveLocState(r) {
  const v = getVenueLoc(), l = r.loc;
  if (!l || typeof l.lat !== "number" || typeof l.lng !== "number") return r.locNote ? liveLocNoteState(r.locNote) : "none";
  if (!v) return "novenue";
  return distM(v, l) <= LIVE_NEAR_M + Math.min(+l.acc || 0, 1500) + Math.min(+v.acc || 0, 1500) ? "near" : "far";
}
function liveLocNoteState(t) {
  return /Not in the audience/i.test(t) ? "far" : /In the audience/i.test(t) ? "near" : /Venue not set/i.test(t) ? "novenue" : "none";
}
function liveLocBadge(r) {
  const v = getVenueLoc();
  const l = r.loc;
  if ((!l || typeof l.lat !== "number") && r.locNote) {
    const st = liveLocNoteState(r.locNote);
    return '<span class="live-loc '.concat(st === "near" ? "near" : st === "far" ? "far" : "unknown", '" title="As checked when the snapshot was taken">').concat(esc(r.locNote), "</span>");
  }
  if (!l || typeof l.lat !== "number" || typeof l.lng !== "number") return '<span class="live-loc unknown" title="The phone didn\'t share its location">\u{1F4CD} No location</span>';
  if (!v) return '<span class="live-loc unknown" title="Set the venue location to check">\u{1F4CD} Venue not set</span>';
  const d = distM(v, l);
  const limit = LIVE_NEAR_M + Math.min(+l.acc || 0, 1500) + Math.min(+v.acc || 0, 1500);
  return d <= limit ? '<span class="live-loc near" title="'.concat(fmtDist(d), ' from where you set the venue">\u{1F4CD} In the audience</span>') : '<span class="live-loc far" title="'.concat(fmtDist(d), ' from where you set the venue">\u26A0 Not in the audience \xB7 ').concat(fmtDist(d), "</span>");
}
let liveBoardTimer = null, liveBoardLast = null;
let liveAudio = null;
function getFbConfig() {
  let c = null;
  try {
    c = JSON.parse(localStorage.getItem(FB_CFG_KEY) || "null");
  } catch {
  }
  if (!FB_API_KEY) return c;
  const other = (c == null ? void 0 : c.apiKey) && c.dbUrl && c.dbUrl !== FB_DB_URL;
  return { ...c || {}, apiKey: other ? c.apiKey : FB_API_KEY, dbUrl: other ? c.dbUrl : FB_DB_URL };
}
function saveFbConfig(c) {
  if (c) localStorage.setItem(FB_CFG_KEY, JSON.stringify(c));
  else localStorage.removeItem(FB_CFG_KEY);
}
function normDbUrl(u) {
  u = (u || "").trim().replace(/\/+$/, "");
  if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
  return u;
}
function livePubIds() {
  try {
    return JSON.parse(localStorage.getItem(LIVE_PUB_KEY) || "null");
  } catch {
    return null;
  }
}
function livePublished() {
  return Array.isArray(livePubIds());
}
function setLivePub(ids) {
  ids ? localStorage.setItem(LIVE_PUB_KEY, JSON.stringify(ids)) : localStorage.removeItem(LIVE_PUB_KEY);
}
function liveSignedIn() {
  const c = getFbConfig();
  return !!((c == null ? void 0 : c.apiKey) && (c == null ? void 0 : c.dbUrl) && (c == null ? void 0 : c.refreshToken));
}
function fbKey(id) {
  return String(id).replace(/[.#$\[\]\/]/g, "_");
}
function fbAuthError(j) {
  var _a2;
  const m = ((_a2 = j == null ? void 0 : j.error) == null ? void 0 : _a2.message) || "";
  if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL/.test(m)) return "Wrong email or password";
  if (/API key not valid|API_KEY_INVALID/i.test(m)) return "The Web API key is not valid \u2014 check it under Firebase settings";
  if (/OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED/.test(m)) return "Email/Password sign-in is not enabled in Firebase (Authentication \u2192 Sign-in method)";
  if (/USER_DISABLED/.test(m)) return "This account is blocked \u2014 ask the admin";
  if (/EMAIL_EXISTS/.test(m)) return "There is already an account with this email";
  if (/WEAK_PASSWORD|PASSWORD_DOES_NOT_MEET/.test(m)) return "The password is too short: at least 6 characters";
  if (/TOO_MANY_ATTEMPTS/.test(m)) return "Too many attempts \u2014 try again in a few minutes";
  return m || "Sign-in failed";
}
async function fbAuthCall(what, body, headers) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:".concat(what, "?key=").concat(encodeURIComponent(getFbConfig().apiKey)), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(fbAuthError(j));
  return j;
}
async function fbSignIn(email, password) {
  const cfg = getFbConfig(), j = await fbAuthCall("signInWithPassword", { email, password, returnSecureToken: true });
  fbIdToken = j.idToken;
  fbIdExp = Date.now() + (+j.expiresIn || 3600) * 1e3;
  fbUid = j.localId || null;
  fbIsAdmin = null;
  saveFbConfig({ ...cfg, email, refreshToken: j.refreshToken, uid: fbUid });
}
async function fbToken() {
  var _a2;
  if (fbIdToken && Date.now() < fbIdExp - 6e4) return fbIdToken;
  const cfg = getFbConfig();
  if (!(cfg == null ? void 0 : cfg.refreshToken)) throw new Error("Not signed in");
  const r = await fetch("https://securetoken.googleapis.com/v1/token?key=".concat(encodeURIComponent(cfg.apiKey)), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(cfg.refreshToken)
  });
  const j = await r.json().catch(() => ({}));
  if (((_a2 = getFbConfig()) == null ? void 0 : _a2.refreshToken) !== cfg.refreshToken) return fbToken();
  if (!r.ok) {
    if (r.status === 400) {
      saveFbConfig({ ...cfg, refreshToken: null });
      liveDisconnect();
      renderLive();
      ssTok = "";
      renderAccount();
      toast("You were signed out \u2014 sign in again (\u22EF \u2192 \u{1F464} Account)", 5e3);
    }
    throw new Error(fbAuthError(j));
  }
  fbIdToken = j.id_token;
  fbIdExp = Date.now() + (+j.expires_in || 3600) * 1e3;
  fbUid = j.user_id || fbUid;
  if (j.refresh_token && j.refresh_token !== cfg.refreshToken || fbUid && cfg.uid !== fbUid)
    saveFbConfig({ ...cfg, refreshToken: j.refresh_token || cfg.refreshToken, uid: fbUid });
  return fbIdToken;
}
const ACCT_KEY = "rep_account" + DATA_NS;
const DATA_LOGIN_KEY = "rep_data_login" + DATA_NS;
const SS_FRESH = 10 * 6e4;
let ssTok = "", ssTokAt = 0, ssExpires = "", ssErr = "", ssBusy = null, ssLeaving = false;
function acct() {
  let a = null;
  try {
    a = JSON.parse(localStorage.getItem(ACCT_KEY) || "null");
  } catch {
  }
  if (!(a == null ? void 0 : a.login)) return null;
  const c = getFbConfig();
  return (c == null ? void 0 : c.refreshToken) && c.uid === a.uid ? a : null;
}
function ghCan() {
  var _a2;
  return !!(acct() || ((_a2 = ghDeviceConfig()) == null ? void 0 : _a2.token));
}
function ghWho() {
  const a = acct();
  if (!a) return {};
  const p = { name: a.name || a.login, email: a.login + "@repertoire.invalid" };
  return { author: p, committer: p };
}
async function ghReady() {
  var _a2;
  if (liveSignedIn() && (acct() || !((_a2 = ghDeviceConfig()) == null ? void 0 : _a2.token))) await ssLoad();
  return getGithubConfig();
}
function ssLoad(force) {
  if (!liveSignedIn()) return Promise.resolve(null);
  if (ssBusy) return force ? ssBusy.then(() => ssLoad(true)) : ssBusy;
  if (!force && ssTokAt && Date.now() - ssTokAt < SS_FRESH && fbRole !== null) return Promise.resolve(acct());
  const p = ssRead().then((a) => {
    ssBusy = null;
    return a;
  }, (e) => {
    ssBusy = null;
    ssErr = e instanceof TypeError ? "no connection to the sign-in" : e.message;
    return acct();
  });
  return ssBusy = p;
}
async function ssRead() {
  await fbToken();
  const uid2 = fbMyUid(), denied = (e) => {
    if (/permission/i.test(e.message)) return null;
    throw e;
  };
  const u = await fbRoot("GET", "users/" + uid2).catch(denied);
  if (uid2 !== fbMyUid()) return acct();
  if (!(u == null ? void 0 : u.login) || u.blocked) {
    const was = acct();
    localStorage.removeItem(ACCT_KEY);
    ssTok = "";
    ssTokAt = Date.now();
    ssErr = (u == null ? void 0 : u.blocked) ? "this account is blocked: ask the admin" : was ? "this account isn't active any more: ask the admin" : "";
    if (was) toast("Signed out of the songs: " + ssErr, 6e3);
    return null;
  }
  const [sec, adm, role] = await Promise.all([fbRoot("GET", "secrets/github").catch(denied), fbRoot("GET", "admins/" + uid2), fbRoot("GET", "members/".concat(LIVE_GIG, "/").concat(uid2))]);
  if (uid2 !== fbMyUid() || !ssOwner(uid2, u)) return null;
  localStorage.setItem(ACCT_KEY, JSON.stringify({ uid: uid2, login: u.login, name: u.name || u.login }));
  fbIsAdmin = adm === true;
  fbRole = role || false;
  fbLogin = u.login;
  ssTok = (sec == null ? void 0 : sec.token) || "";
  ssExpires = (sec == null ? void 0 : sec.expires) || "";
  ssTokAt = Date.now();
  ssErr = ssTok ? "" : "the shared GitHub token isn't set yet: the admin pastes it in the Admin tab";
  if (fbIsAdmin) ssExpiryNote();
  return acct();
}
function ssOwner(uid2, u) {
  var _a2;
  const has = ssDataKeys().some((k) => {
    try {
      return (JSON.parse(localStorage.getItem(k)).songs || []).length > 0;
    } catch {
      return false;
    }
  });
  const owner = localStorage.getItem(DATA_LOGIN_KEY) || (syncBase == null ? void 0 : syncBase.login) || ((_a2 = ghDeviceConfig()) == null ? void 0 : _a2.login);
  if (!has || !owner || owner === u.login) return true;
  const n = syncPend.length;
  if (!confirm("This device has ".concat(owner, "'s copy of the songs. Replace it with ").concat(u.name, "'s?\n\n").concat(n ? "".concat(n, " change").concat(n === 1 ? "" : "s", " made here and not sent will be lost. To keep them, cancel, sign in as ").concat(owner, " and \u21BB Sync first.") : "Everything already synced stays safe on GitHub."))) {
    ssSignOut();
    return false;
  }
  localStorage.setItem(ACCT_KEY, JSON.stringify({ uid: uid2, login: u.login, name: u.name || u.login }));
  ssReplaceCopy(u.login);
  return false;
}
function ssDataKeys() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("rep_v2_") && !/_unreadable$/.test(k) && (DATA_NS ? k.endsWith(DATA_NS) : !k.endsWith("_next"))) out.push(k);
  }
  return out;
}
async function ssReplaceCopy(login) {
  ssLeaving = IS_GUEST = true;
  const keys = ssDataKeys();
  for (const k of keys) {
    try {
      await syncIdb("readwrite", (st) => st.delete(k));
    } catch {
    }
  }
  keys.concat(ghBandConfigKeys(), [MY_BANDS_KEY, SYNC_DROP_KEY]).forEach((k) => localStorage.removeItem(k));
  localStorage.setItem(DATA_LOGIN_KEY, login);
  hardReloadPage();
}
function ssSignOut() {
  followRelease();
  gleadOff();
  saveFbConfig({ ...getFbConfig(), refreshToken: null, uid: null });
  localStorage.removeItem(ACCT_KEY);
  ssErr = "";
  fbIdToken = null;
  fbUid = null;
  liveForgetAccount();
  renderLive();
  renderAdminTabBtn();
  renderLiveTabs();
  renderAccount();
  renderGuest();
}
async function signInGo(emailId, pwId, errId) {
  var _a2, _b2;
  const email = document.getElementById(emailId).value.trim(), pw = document.getElementById(pwId).value;
  const say = (t) => {
    const el = document.getElementById(errId);
    if (el) el.textContent = t;
  };
  if (!email || !pw) return say("Enter your email and password");
  (_b2 = (_a2 = document.activeElement) == null ? void 0 : _a2.blur) == null ? void 0 : _b2.call(_a2);
  say("Signing in\u2026");
  try {
    await fbSignIn(email, pw);
  } catch (e) {
    return say(e.message);
  }
  localStorage.removeItem(ACCT_KEY);
  liveForgetAccount();
  const a = await ssLoad(true);
  if (!liveSignedIn() || ssLeaving) return say("");
  if (a && !localHasSongs()) {
    await myBandsRefresh(true);
    const list = myBandList() || [];
    if (list.length && ssTok) {
      list.some((b) => b.id === PROFILE) ? hardReloadPage() : openBand(list[0].id);
      return;
    }
    say(!ssTok ? ssErr : "You're signed in, but not in a band yet: ask the admin");
  } else if (!a && IS_GUEST) {
    say(ssErr || "You're signed in, but this account isn't set up for the songs yet: ask the admin");
    return;
  }
  toast("Signed in" + (a ? " as " + a.name : ""));
  renderLive();
  await liveWhoAmI();
  if (liveCanRun()) liveStateRefresh();
  renderAccount();
  renderGuest();
  myBandsRefresh(true);
  if (a) syncAuto(false);
}
function signInForm(pre, submit) {
  var _a2;
  const mail = esc(((_a2 = getFbConfig()) == null ? void 0 : _a2.email) || "");
  return '<div class="acc-row"><input class="fi" id="'.concat(pre, '-email" type="email" autocomplete="username" autocapitalize="off" placeholder="Email" value="').concat(mail, '">\n      <input class="fi" id="').concat(pre, '-password" type="password" autocomplete="current-password" placeholder="Password" onkeydown="if(event.key===\'Enter\')').concat(submit, '()">\n      <button class="btn btn-primary btn-sm" onclick="').concat(submit, '()">Sign in</button></div>\n    <div class="live-err" id="').concat(pre, '-err"></div>\n    <a class="acc-link" href="#" onclick="event.preventDefault();pwForgot(\'').concat(pre, "-email')\">Forgotten password?</a>");
}
async function pwForgot(id) {
  var _a2, _b2;
  const email = (((_a2 = document.getElementById(id)) == null ? void 0 : _a2.value) || ((_b2 = getFbConfig()) == null ? void 0 : _b2.email) || "").trim();
  if (!email) {
    toast("Type your email first");
    return;
  }
  if (!confirm("Send a link to ".concat(email, " to choose a new password?"))) return;
  try {
    await fbAuthCall("sendOobCode", { requestType: "PASSWORD_RESET", email }, { "X-Firebase-Locale": appLang });
  } catch (e) {
    if (!/Wrong email/.test(e.message)) {
      toast("Not sent: " + e.message, 5e3);
      return;
    }
  }
  toast("If that email has an account, the link is on its way. Check the spam folder too.", 6e3);
}
function pwChangeOpen() {
  document.getElementById("acc-pw").classList.toggle("hidden");
}
async function pwChange() {
  var _a2, _b2;
  const v = (id) => document.getElementById(id).value, say = (t) => {
    const x = document.getElementById("acc-pw-err");
    if (x) x.textContent = t;
  };
  const old = v("acc-pw-old"), pw = v("acc-pw-new");
  if (!old || !pw) {
    say("Type your current password and the new one");
    return;
  }
  if (pw.length < 6) {
    say("The password is too short: at least 6 characters");
    return;
  }
  if (pw !== v("acc-pw-again")) {
    say("The two new passwords are different");
    return;
  }
  (_b2 = (_a2 = document.activeElement) == null ? void 0 : _a2.blur) == null ? void 0 : _b2.call(_a2);
  say("Changing\u2026");
  const cfg = getFbConfig();
  try {
    let j;
    try {
      j = await fbAuthCall("signInWithPassword", { email: cfg.email, password: old, returnSecureToken: true });
    } catch (e) {
      throw /Wrong email/.test(e.message) ? new Error("The current password is wrong") : e;
    }
    if (j.localId !== fbMyUid()) throw new Error("This isn't the account signed in here");
    const n = await fbAuthCall("update", { idToken: j.idToken, password: pw, returnSecureToken: true });
    const again = n.refreshToken ? n : await fbAuthCall("signInWithPassword", { email: cfg.email, password: pw, returnSecureToken: true });
    fbIdToken = again.idToken;
    fbIdExp = Date.now() + (+again.expiresIn || 3600) * 1e3;
    saveFbConfig({ ...getFbConfig(), refreshToken: again.refreshToken, uid: j.localId });
  } catch (e) {
    say(e.message);
    return;
  }
  document.getElementById("account-body").innerHTML = "";
  renderAccount();
  toast("Password changed. Your other devices will ask for the new one.", 5e3);
}
function ssDaysLeft(d = ssExpires) {
  const t = Date.parse(d + "T12:00:00Z");
  return isNaN(t) ? null : Math.ceil((t - Date.now()) / 864e5);
}
function ssExpiryText(d) {
  const n = ssDaysLeft(d);
  if (n === null) return "";
  return n <= 0 ? "The shared GitHub token has expired: paste a new one in the Admin tab" : "The shared GitHub token expires in ".concat(n, " day").concat(n === 1 ? "" : "s", ": paste a new one in the Admin tab");
}
function ssExpiryNote() {
  const n = ssDaysLeft(), today = (/* @__PURE__ */ new Date()).toDateString();
  if (n === null || n > 30 || localStorage.getItem("rep_exp_note") === today) return;
  localStorage.setItem("rep_exp_note", today);
  toast(ssExpiryText(ssExpires), 7e3);
}
let fbUid = null, fbIsAdmin = null, fbRole = null, fbLogin = null;
function liveCanRun() {
  if (!liveSignedIn()) return true;
  if (fbIsAdmin === true) return true;
  if (fbRole === "lead" && ghCapsLead() !== true) return true;
  return fbIsAdmin === null ? null : false;
}
function ghRole() {
  var _a2, _b2;
  if (acct()) return fbRole === null ? null : fbRole || "";
  const l = (_a2 = getGithubConfig()) == null ? void 0 : _a2.login, v = myBands();
  if (!l || !v || v.login !== l) return null;
  return ((_b2 = v.bands.find((b) => b.id === PROFILE)) == null ? void 0 : _b2.role) || "";
}
function ghCapsLead() {
  var _a2;
  if (acct()) return false;
  const r = ghRole();
  return r !== null && r !== "lead" && !(((_a2 = getGithubConfig()) == null ? void 0 : _a2.login) && ADMIN_LOGINS.includes(getGithubConfig().login));
}
function identityClash() {
  var _a2;
  if (!liveSignedIn() || acct()) return "";
  const l = (_a2 = getGithubConfig()) == null ? void 0 : _a2.login;
  if (!l) return "";
  if (fbLogin && fbLogin !== l) return "This Firebase account belongs to GitHub user ".concat(fbLogin, ", but the token here is ").concat(l, "'s.");
  if (fbIsAdmin !== false || fbRole === null) return "";
  const g = ghRole();
  if (g === null) return "";
  const word = (r) => r === "lead" ? "a lead" : r === "mate" ? "a mate" : "not a member";
  if ((g || "") !== (fbRole || "")) return "GitHub (".concat(l, ") says you're ").concat(word(g), " in this band, Firebase says ").concat(word(fbRole), ".");
  return "";
}
let identityWarned = "";
function identityCheck() {
  const c = identityClash();
  if (c && c !== identityWarned) toast("\u26A0 Your GitHub and Firebase sign-ins don't match \u2014 see \u22EF \u2192 \u{1F464} Account", 5e3);
  identityWarned = c;
}
async function identityLink() {
  var _a2, _b2, _c2;
  const l = (_a2 = getGithubConfig()) == null ? void 0 : _a2.login, uid2 = fbMyUid();
  if (!l || !uid2) return;
  if (!confirm("Link this Firebase account (".concat(((_b2 = getFbConfig()) == null ? void 0 : _b2.email) || "", ") to GitHub user ").concat(l, "?"))) return;
  try {
    await fbRoot("PUT", "people/" + uid2, { email: String(((_c2 = getFbConfig()) == null ? void 0 : _c2.email) || "").toLowerCase().slice(0, 120), login: l, at: { ".sv": "timestamp" } });
    fbLogin = l;
    toast("Linked");
    identityWarned = "";
  } catch (e) {
    toast("Couldn't link: " + e.message, 4e3);
  }
  renderAccount();
  renderLiveTabs();
}
function liveIsMate() {
  return liveSignedIn() && fbIsAdmin === false && (fbRole === "mate" || fbRole === "lead" && ghCapsLead() && ghRole() === "mate");
}
function renderLiveTabs() {
  var _a2, _b2;
  renderFollowBtn();
  const lead = liveCanRun() !== false, member = lead || liveIsMate();
  const show = (tab, on) => {
    const b = document.querySelector('.tab-btn[data-tab="'.concat(tab, '"]'));
    if (b) b.style.display = on ? "" : "none";
    return on;
  };
  const okLive = show("live", lead), okPg = show("pastgigs", lead), okReq = show("requests", member && !lead);
  const active = (_a2 = document.querySelector(".tab-btn.active")) == null ? void 0 : _a2.dataset.tab;
  if (active === "live" && !okLive || active === "pastgigs" && !okPg || active === "requests" && !okReq)
    (_b2 = document.querySelector('.tab-btn[data-tab="songs"]')) == null ? void 0 : _b2.click();
}
function liveRoleNote(what) {
  var _a2, _b2;
  const ok = liveCanRun();
  if (ok === null) return '<div class="empty" style="padding:40px 10px">Checking your role in this band\u2026</div>';
  const who = esc(((_a2 = getFbConfig()) == null ? void 0 : _a2.email) || "this account");
  const band = esc(((_b2 = getProfiles().find((p) => p.id === PROFILE)) == null ? void 0 : _b2.name) || PROFILE);
  return '<div class="empty" style="padding:40px 10px">'.concat(what, " is for ").concat(band, "'s leads.<br>You're signed in as <b>").concat(who, "</b>").concat(fbRole === "mate" ? ", a mate in this band" : ", not a member of this band", '.<br><br>\n    <button class="btn btn-secondary btn-sm" onclick="liveSignOut()">Sign out</button></div>');
}
function liveForgetAccount() {
  liveDisconnect();
  liveReqs = {};
  liveSeen = null;
  liveFresh.clear();
  liveInfo = null;
  liveBoardLast = null;
  liveNowLast = null;
  liveEtaLast = null;
  liveLikes = null;
  liveVisits = null;
  liveLiveVisits = null;
  liveFriends = null;
  liveState = null;
  livePg = null;
  livePgLikes = null;
  livePgNotes = null;
  livePgGeneral = null;
  livePgAt = 0;
  liveVisitsAt = 0;
  adminData = null;
  fbIsAdmin = null;
  fbRole = null;
  fbLogin = null;
  ssTok = "";
  ssTokAt = 0;
  followDisconnect();
  renderLiveBadge();
  setTimeout(() => proposalsRefresh(true), 0);
}
function fbMyUid() {
  var _a2;
  return fbUid || ((_a2 = getFbConfig()) == null ? void 0 : _a2.uid) || null;
}
async function fbRoot(method, path, body) {
  const cfg = getFbConfig();
  const token = await fbToken();
  const opts = { method, cache: "no-store" };
  if (body !== void 0) {
    opts.headers = { "Content-Type": "application/json" };
    opts.body = JSON.stringify(body);
  }
  const r = await fetch("".concat(cfg.dbUrl, "/").concat(path, ".json?auth=").concat(encodeURIComponent(token)), opts);
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j && j.error || "".concat(method, " ").concat(r.status));
  return j;
}
let seenAt = 0;
function seenNote() {
  if (document.visibilityState !== "visible" || !liveSignedIn() || !seenAt || Date.now() - seenAt < 6e5) return;
  seenAt = Date.now();
  fbRoot("PUT", "people/".concat(fbMyUid(), "/at"), { ".sv": "timestamp" }).catch(() => {
  });
}
document.addEventListener("visibilitychange", seenNote);
async function liveWhoAmI() {
  var _a2, _b2, _c2, _d;
  if (!liveSignedIn()) return;
  try {
    await fbToken();
    await ssLoad();
    const uid2 = fbMyUid();
    if (!uid2 || !liveSignedIn()) return;
    const admins = await fbRoot("GET", "admins").catch(() => void 0);
    if (admins === null) {
      try {
        await fbRoot("PUT", "admins/" + uid2, true);
        fbIsAdmin = true;
      } catch {
        fbIsAdmin = false;
      }
    } else fbIsAdmin = !!(admins && admins[uid2] === true);
    fbRole = await fbRoot("GET", "members/".concat(LIVE_GIG, "/").concat(uid2)).catch(() => null) || false;
    const prev = await fbRoot("GET", "people/" + uid2).catch(() => null);
    const me = { email: String(((_a2 = getFbConfig()) == null ? void 0 : _a2.email) || "").toLowerCase().slice(0, 120), at: { ".sv": "timestamp" } };
    const gl = (_b2 = getGithubConfig()) == null ? void 0 : _b2.login, adminToken = gl && ADMIN_LOGINS.includes(gl) && !fbIsAdmin;
    const login = ((_c2 = acct()) == null ? void 0 : _c2.login) || (prev == null ? void 0 : prev.login) || (adminToken ? "" : gl);
    if (login) me.login = login;
    fbLogin = login || null;
    await fbRoot("PUT", "people/" + uid2, me).then(() => {
      seenAt = Date.now();
    }, () => {
    });
  } catch {
  }
  if (fbIsAdmin === null) fbIsAdmin = false;
  renderAdminTabBtn();
  renderLiveTabs();
  renderProfileSelect();
  if (liveIsMate()) {
    liveFetchInfo();
    liveConnect();
  } else if (liveCanRun()) {
    if (livePublished()) liveConnect();
    else liveFetchInfo();
  }
  renderLive();
  renderRequestsTab();
  renderAccount();
  identityCheck();
  followStart();
  gleadBoot();
  proposalsRefresh(true);
  if ((_d = document.getElementById("tab-pastgigs")) == null ? void 0 : _d.classList.contains("active")) renderPgTab();
}
async function fbReq(method, path, body) {
  const cfg = getFbConfig();
  const token = await fbToken();
  const opts = { method, cache: "no-store" };
  if (body !== void 0) {
    opts.headers = { "Content-Type": "application/json" };
    opts.body = JSON.stringify(body);
  }
  const r = await fetch("".concat(cfg.dbUrl, "/gigs/").concat(encodeURIComponent(LIVE_GIG)).concat(path ? "/" + path : "", ".json?auth=").concat(encodeURIComponent(token)), opts);
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j && j.error || "".concat(method, " ").concat(r.status));
  return j;
}
async function liveConnect() {
  liveDisconnect();
  const cfg = getFbConfig();
  if (!liveSignedIn() || !livePublished()) {
    renderLiveStatus();
    return;
  }
  liveESState = "connecting";
  renderLiveStatus();
  let token;
  try {
    token = await fbToken();
  } catch {
    liveESState = "error";
    renderLiveStatus();
    liveRetrySoon();
    return;
  }
  if (!livePublished()) return;
  const es = new EventSource("".concat(cfg.dbUrl, "/gigs/").concat(encodeURIComponent(LIVE_GIG), "/requests.json?auth=").concat(encodeURIComponent(token)));
  liveES = es;
  const onData = (kind) => (e) => {
    if (liveES !== es) return;
    let m;
    try {
      m = JSON.parse(e.data);
    } catch {
      return;
    }
    if (m && typeof m.path === "string") liveApply(kind, m.path, m.data);
    if (liveESState !== "live") {
      liveESState = "live";
      renderLiveStatus();
    }
  };
  es.addEventListener("put", onData("put"));
  es.addEventListener("patch", onData("patch"));
  es.addEventListener("open", () => {
    if (liveES === es) {
      liveESState = "live";
      renderLiveStatus();
    }
  });
  es.addEventListener("auth_revoked", () => {
    fbIdExp = 0;
    liveConnect();
  });
  es.addEventListener("cancel", () => {
    liveDisconnect();
    liveESState = "error";
    renderLiveStatus();
    toast("Live requests: permission denied \u2014 check the Firebase rules", 4500);
  });
  es.onerror = () => {
    if (liveES !== es) return;
    if (es.readyState === 2) {
      liveDisconnect();
      liveESState = "error";
      liveRetrySoon();
    } else liveESState = "connecting";
    renderLiveStatus();
  };
  liveTokenTimer = setTimeout(() => {
    fbIdExp = 0;
    liveConnect();
  }, 45 * 60 * 1e3);
  liveFetchInfo();
}
function liveDisconnect() {
  clearTimeout(liveTokenTimer);
  clearTimeout(liveRetryTimer);
  if (liveES) {
    const es = liveES;
    liveES = null;
    es.close();
  }
  liveESState = "off";
}
function liveRetrySoon() {
  clearTimeout(liveRetryTimer);
  liveRetryTimer = setTimeout(liveConnect, 1e4);
}
window.addEventListener("online", () => {
  if (liveSignedIn() && livePublished() && liveESState !== "live") liveConnect();
});
async function liveFetchInfo() {
  try {
    liveInfo = await fbReq("GET", "info");
  } catch {
    return;
  }
  if (!liveInfo && livePublished()) {
    setLivePub(null);
    liveDisconnect();
  }
  renderLive();
}
function fbSetPath(obj, parts, val) {
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!o[parts[i]] || typeof o[parts[i]] !== "object") {
      if (val === null) return;
      o[parts[i]] = {};
    }
    o = o[parts[i]];
  }
  const last = parts[parts.length - 1];
  if (val === null) delete o[last];
  else o[last] = val;
}
function liveApply(kind, path, data) {
  const parts = path.split("/").filter(Boolean);
  if (kind === "put") {
    if (!parts.length) liveReqs = data && typeof data === "object" ? data : {};
    else fbSetPath(liveReqs, parts, data);
  } else {
    Object.entries(data || {}).forEach(([k, v]) => fbSetPath(liveReqs, [...parts, ...k.split("/").filter(Boolean)], v));
  }
  liveOnReqsChanged();
}
function liveReqList() {
  return Object.entries(liveReqs).filter(([, r]) => r && typeof r === "object" && (r.songId || r.text)).map(([id, r]) => ({ id, ...r })).map((r) => !r.songId && r.msg && r.text && r.msg.startsWith(r.text) ? { ...r, text: r.msg, msg: void 0 } : r);
}
function liveOnReqsChanged() {
  const list = liveReqList();
  if (liveSeen === null) liveSeen = new Set(list.map((r) => r.id));
  else {
    const fresh = list.filter((r) => !liveSeen.has(r.id));
    fresh.forEach((r) => liveSeen.add(r.id));
    const pending = fresh.filter((r) => !r.status);
    if (pending.length && Date.now() > liveMuteUntil) liveAlert(pending);
  }
  list.forEach((r) => {
    if (r.status) liveFresh.delete(r.id);
  });
  renderLiveBadge();
  renderLiveLists();
  clearTimeout(liveBoardTimer);
  liveBoardTimer = setTimeout(liveSyncBoard, 800);
}
function liveReqLabel(r) {
  var _a2;
  if (r.text) return r.text;
  return ((_a2 = db.songs.find((s) => s.id === r.songId)) == null ? void 0 : _a2.title) || "Unknown song";
}
let liveMuteUntil = 0;
function liveAlert(reqs) {
  reqs.forEach((r2) => liveFresh.add(r2.id));
  liveBeep();
  const r = reqs[reqs.length - 1];
  toast(reqs.length > 1 ? "\u{1F64B} ".concat(reqs.length, " new requests") : "".concat(r.songId ? "\u{1F64B} Request" : "\u{1F4AC} Message", ": ").concat(liveReqLabel(r)).concat(r.name ? " \u2014 " + r.name : ""), 5e3);
}
function liveUnlockAudio() {
  try {
    liveAudio = liveAudio || new (window.AudioContext || window.webkitAudioContext)();
    if (liveAudio.state === "suspended") liveAudio.resume();
  } catch {
  }
}
document.addEventListener("pointerdown", liveUnlockAudio, { capture: true });
function liveBeep() {
  try {
    if (!liveAudio) return;
    const ctx = liveAudio, t0 = ctx.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * 0.16;
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(1e-4, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.35);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
  } catch {
  }
}
let liveEtaLast = null;
function liveEtaMap() {
  const played = (liveInfo == null ? void 0 : liveInfo.played) || {};
  const ids = new Set(liveReqList().filter((r) => r.songId && r.status !== "dismissed").map((r) => r.songId));
  if (!ids.size) return {};
  const set = liveNoSet() ? [] : [...livePlannedIds(db.setlists.find((x) => x.id === liveSetId()))];
  const hist = getLiveNow().hist || [];
  const curId = liveRec ? hist.find((id) => set.includes(id)) : null;
  const from = curId ? set.indexOf(curId) : 0;
  const soon = new Set(set.slice(from).filter((id) => !played[fbKey(id)]).slice(0, 5));
  const out = {};
  ids.forEach((id) => {
    const k = fbKey(id);
    if (played[k]) out[k] = "played";
    else if (soon.has(id)) out[k] = "soon";
    else if (set.indexOf(id) >= from) out[k] = "later";
  });
  return out;
}
async function liveSyncEta() {
  if (!livePublished() || !liveSignedIn() || liveCanRun() !== true) return;
  const eta = liveEtaMap(), sig = JSON.stringify(eta);
  if (sig === liveEtaLast) return;
  try {
    await fbReq("PUT", "info/eta", Object.keys(eta).length ? eta : null);
    liveEtaLast = sig;
  } catch {
  }
}
async function liveSyncBoard() {
  if (!livePublished() || !liveSignedIn() || liveCanRun() !== true) return;
  liveSyncEta();
  const counts = {};
  liveReqList().forEach((r) => {
    if (r.songId && !r.status) counts[fbKey(r.songId)] = (counts[fbKey(r.songId)] || 0) + 1;
  });
  const s = JSON.stringify(counts);
  if (s === liveBoardLast) return;
  try {
    await fbReq("PUT", "info/requested", Object.keys(counts).length ? counts : null);
    liveBoardLast = s;
    if (liveInfo) liveInfo.requested = counts;
  } catch {
  }
}
function liveSetId() {
  const id = localStorage.getItem(LIVE_SET_KEY);
  return db.setlists.some((s) => s.id === id) ? id : null;
}
const LIVE_NO_SET = "__none__";
function liveNoSet() {
  return localStorage.getItem(LIVE_SET_KEY) === LIVE_NO_SET;
}
function liveChooseSet(id) {
  localStorage.setItem(LIVE_SET_KEY, id);
  renderLive();
}
const LIVE_EXTRA_KEY = "rep_live_extra_" + PROFILE + DATA_NS;
function liveExtra() {
  let v = null;
  try {
    v = JSON.parse(localStorage.getItem(LIVE_EXTRA_KEY) || "null");
  } catch {
  }
  return { ready: v ? !!v.ready : true, useTag: !!(v == null ? void 0 : v.useTag), tag: (v == null ? void 0 : v.tag) || "" };
}
let liveExtraTimer = null;
function liveSetExtra(ch) {
  const v = { ...liveExtra(), ...ch };
  try {
    localStorage.setItem(LIVE_EXTRA_KEY, JSON.stringify(v));
  } catch {
  }
  renderLive();
  if (livePublished() && liveSignedIn()) {
    clearTimeout(liveExtraTimer);
    liveExtraTimer = setTimeout(() => livePublish(), 800);
  }
}
function liveExtraMatch(s, ex = liveExtra()) {
  const tagOn = ex.useTag && ex.tag;
  if (!ex.ready && !tagOn) return false;
  if (ex.ready && s.tryOut) return false;
  if (tagOn && !songTagList(s).some((t) => t.toLowerCase() === ex.tag.toLowerCase())) return false;
  return true;
}
function liveExtraBar() {
  const ex = liveExtra(), tags = allTags();
  return '<span class="live-grp" title="What the audience page offers on top of the setlist (the setlist is always on it). Both on = Ready songs with that tag"><span class="live-grp-l">Also offer</span>\n      <label class="tune-toggle cb"><input type="checkbox" '.concat(ex.ready ? "checked" : "", ' onchange="liveSetExtra({ ready: this.checked })"><span class="cb-on">Ready</span><span class="cb-off">Not by Ready</span></label>\n      <label class="tune-toggle cb"><input type="checkbox" ').concat(ex.useTag ? "checked" : "", ' onchange="liveSetExtra({ useTag: this.checked })"><span class="cb-on">Tagged</span><span class="cb-off">Not by tag</span></label>\n      <select class="profile-select live-extra-tag" onchange="liveSetExtra({ tag: this.value, useTag: !!this.value })" title="Tag">\n        <option value="">Tag\u2026</option>\n        ').concat(tags.map((t) => '<option value="'.concat(esc(t), '" ').concat(t === ex.tag ? "selected" : "", ">").concat(esc(t), "</option>")).join(""), "\n      </select></span>");
}
function liveAudienceSongs(sl) {
  const out = liveSetSongs(sl).filter((s) => !s.hidden), seen = new Set(out.map((s) => s.id));
  const ex = liveExtra();
  db.songs.forEach((s) => {
    if (!s.hidden && !s.mine && !seen.has(s.id) && liveExtraMatch(s, ex)) {
      seen.add(s.id);
      out.push(s);
    }
  });
  return out;
}
function liveSetRows(sl) {
  const seen = /* @__PURE__ */ new Set(), out = [];
  let encore = false;
  ((sl == null ? void 0 : sl.items) || []).forEach((it, n) => {
    if (it.type === "section") {
      encore = !!it.encore;
      out.push({ section: it.name || "Section", reqs: !!it.reqs, encore, note: sectionText(it) ? n : -1 });
      return;
    }
    if (it.type === "section-end") encore = false;
    if (it.type !== "song") return;
    const s = resolveItemSong(it);
    if (s && !seen.has(s.id)) {
      seen.add(s.id);
      out.push({ song: s, encore });
    }
  });
  return out;
}
function livePlannedIds(sl) {
  const out = /* @__PURE__ */ new Set();
  let encore = false;
  ((sl == null ? void 0 : sl.items) || []).forEach((it) => {
    if (it.type === "section") encore = !!it.encore;
    else if (it.type === "section-end") encore = false;
    else if (!encore) {
      const s = resolveItemSong(it);
      if (s) out.add(s.id);
    }
  });
  return out;
}
function liveStops(sl, once) {
  const seen = /* @__PURE__ */ new Set(), out = [];
  let n = 0, enc = null;
  ((sl == null ? void 0 : sl.items) || []).forEach((it, k) => {
    if (it.type === "section") {
      enc = null;
      if (it.reqs || it.encore) out.push({ kind: it.reqs ? "reqs" : "encore", at: n, end: n, n: k });
      if (it.encore && !it.reqs) enc = out[out.length - 1];
      return;
    }
    if (it.type === "section-end") {
      enc = null;
      return;
    }
    const s = resolveItemSong(it);
    if (!s || once && seen.has(s.id)) return;
    seen.add(s.id);
    n++;
    if (enc) enc.end = n;
  });
  return out;
}
function livePlayedTest() {
  if (livePublished()) {
    const played = (liveInfo == null ? void 0 : liveInfo.played) || {};
    return (id) => !!played[fbKey(id)];
  }
  const v = getLiveNow(), log = new Set(v.log.map((e) => e.id));
  if (v.open && v.hist[0]) log.delete(v.hist[0]);
  return (id) => log.has(id);
}
function liveReqWaiting(list, inSet, isPlayed) {
  return liveReqGroup(list.filter((r) => !r.status && (r.songId ? !inSet.has(r.songId) && !isPlayed(r.songId) && db.songs.some((s) => s.id === r.songId) : !!r.text)), false);
}
function liveReqDone(list, inSet, waiting) {
  const w = new Set(waiting.map((g) => g.reqs[0].songId).filter(Boolean));
  return liveReqGroup(list.filter((r) => r.songId ? r.status !== "dismissed" && !inSet.has(r.songId) && !w.has(r.songId) && db.songs.some((s) => s.id === r.songId) : !!r.text && r.status === "played"), true);
}
function liveReqPlanned(list, inSet, isPlayed) {
  const g = liveReqGroup(list.filter((r) => r.status !== "dismissed" && r.songId && inSet.has(r.songId)), false), done = (x) => isPlayed(x.reqs[0].songId);
  return [...g.filter((x) => !done(x)), ...g.filter(done)];
}
function liveMoreSongs(sl, isPlayed, reqs = [], likes = {}) {
  const nReq = {}, nGig = {}, nSet = {}, add = (o, id) => {
    o[id] = (o[id] || 0) + 1;
  };
  reqs.forEach((r) => {
    if (r.songId && r.status !== "dismissed") add(nReq, r.songId);
  });
  db.setlists.forEach((x) => {
    const gig = x.type === "live" && ["gig", "showcase"].includes(liveKindOf(x));
    setlistSongIds(x).forEach((id) => {
      add(nSet, id);
      if (gig) add(nGig, id);
    });
  });
  const by = (o) => (a, b) => (o[b.id] || 0) - (o[a.id] || 0), order = [nReq, likes, nGig, nSet].map(by);
  const inSet = new Set(liveSetSongs(sl).map((s) => s.id));
  return db.songs.filter((s) => !s.tryOut && !s.hidden && !s.mine && !s.tmp && !inSet.has(s.id) && !isPlayed(s.id)).sort((a, b) => order.reduce((d, f) => d || f(a, b), 0) || (a.title || "").localeCompare(b.title || ""));
}
const LIVE_MORE_KEY = "rep_live_more_closed";
function liveMoreOpen() {
  try {
    return localStorage.getItem(LIVE_MORE_KEY) !== "1";
  } catch {
    return true;
  }
}
function liveMoreToggle(open) {
  try {
    localStorage.setItem(LIVE_MORE_KEY, open ? "0" : "1");
  } catch {
  }
  renderLiveLists();
}
let livePlannedOpen = false;
function livePlannedToggle(el) {
  if (el.open === livePlannedOpen) return;
  livePlannedOpen = el.open;
  document.querySelectorAll(".live-planned").forEach((d) => {
    d.open = livePlannedOpen;
  });
}
function liveSetSongs(sl) {
  const seen = /* @__PURE__ */ new Set(), out = [];
  if (!sl) return out;
  resolvePlayableSongs(sl).forEach((s) => {
    if (!seen.has(s.id)) {
      seen.add(s.id);
      out.push(s);
    }
  });
  return out;
}
function liveSaveSetup() {
  const apiKey = document.getElementById("live-api-key").value.trim();
  const dbUrl = normDbUrl(document.getElementById("live-db-url").value);
  const err = document.getElementById("live-err");
  if (!apiKey || !dbUrl) {
    err.textContent = "Both fields are needed";
    return;
  }
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(dbUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(dbUrl)) {
    err.textContent = "The Database URL should look like https://\u2026firebasedatabase.app or https://\u2026firebaseio.com";
    return;
  }
  const old = getFbConfig() || {};
  const same = old.apiKey === apiKey && old.dbUrl === dbUrl;
  saveFbConfig({ apiKey, dbUrl, email: old.email || "", refreshToken: same ? old.refreshToken : null });
  if (!same) {
    fbIdToken = null;
    liveDisconnect();
  }
  liveEditingSetup = false;
  renderLive();
}
async function liveDoSignIn() {
  return signInGo("live-email", "live-password", "live-err");
}
function liveSignOut() {
  const a = acct(), n = a ? syncPend.length : 0;
  if (!confirm(a ? "Sign out ".concat(a.name, " on this device?").concat(n ? "\n\n".concat(n, " change").concat(n === 1 ? "" : "s", " not sent yet: \u21BB Sync first, or they wait here until you sign in again.") : "", "\n\nThe songs stay on the device; they stop updating until you sign in again.") : "Sign out of Firebase on this device? The audience page stays as it is; you will not get requests here until you sign in again.")) return;
  ssSignOut();
}
const FOLLOW_KEY = "rep_follow_" + PROFILE + DATA_NS;
let followES = null, followState = "off", followData = {}, followTimer = null, followRetry = null;
let followSkipOwn = false;
let followSeenAt = 0, followWant = null, followServed = /* @__PURE__ */ new Set(), followLast = "";
const LEAD_FRESH_MS = 10 * 60 * 1e3;
let followOurs = false;
let followTake = false;
let followClaiming = false, followNoLead = false;
function followRaw() {
  try {
    return localStorage.getItem(FOLLOW_KEY) || "";
  } catch {
    return "";
  }
}
function followParse(raw) {
  const m = /^follow:([A-Za-z0-9_-]+)\|?([\s\S]*)$/.exec(raw || "");
  return m ? { mode: "follow", uid: m[1], name: m[2] } : { mode: raw === "lead" || raw === "follow" ? raw : "", uid: "", name: "" };
}
function followMode() {
  return followParse(followRaw()).mode;
}
function followPerson() {
  return followParse(followRaw()).uid;
}
function followCanLead() {
  return followCanFollowBand();
}
function followCanFollowBand() {
  return !IS_GUEST && liveSignedIn() && (liveCanRun() === true || liveIsMate());
}
function followModeOk(m = followMode()) {
  return m === "lead" ? followCanLead() : m === "follow" && (!!followPerson() || followCanFollowBand());
}
function followBandOk() {
  return !!followMode() && !followPerson() && followCanFollowBand();
}
function followStateNow() {
  return followPerson() ? gfState : followState;
}
function followPath(sub) {
  return "follow/".concat(encodeURIComponent(LIVE_GIG)).concat(sub ? "/" + sub : "");
}
function followSig(s) {
  const t = sheetTextFor(s).replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").trim() + "\n" + (s.key || "") + "\n" + (s.title || "");
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}
function followWho() {
  var _a2, _b2;
  return String(((_a2 = acct()) == null ? void 0 : _a2.name) || ((_b2 = getGithubConfig()) == null ? void 0 : _b2.login) || fbLogin || "Someone").slice(0, 60);
}
function leadFresh(l, now = Date.now()) {
  return !!l && typeof l.at === "number" && now - l.at < LEAD_FRESH_MS;
}
function renderFollowBtn() {
  const b = document.getElementById("follow-btn");
  if (!b) return;
  b.style.display = "";
  const m = followModeOk() ? followMode() : "", g = gleadHere();
  b.textContent = (m === "lead" ? "\u{1F4E1} Lead" : m === "follow" ? "\u{1F4E1} Following" : "\u{1F4E1}") + (g ? " \u{1F30D}" : "");
  const fs = followStateNow();
  b.classList.toggle("on", m ? fs === "live" : g);
  b.classList.toggle("err", !!m && fs === "error");
  const st = fs === "live" ? "connected" : fs === "error" ? "not connected, retrying" : "connecting";
  const cur = followPerson() ? gfCur : followData.cur;
  b.title = "Lead or follow" + (m ? " \xB7 " + st + ((cur == null ? void 0 : cur.title) ? " \xB7 last: " + cur.title + (cur.by ? " (" + cur.by + ")" : "") : "") : "");
  renderLeadScrollToggle();
  renderFollowMenu();
  if (IS_GUEST) renderGuest();
}
let followMenu = { lead: null, people: {}, loaded: false }, followMenuBusy = false;
function gfLeaders(map, me, now = Date.now()) {
  return Object.entries(map || {}).filter(([uid2, l]) => uid2 !== me && /^[A-Za-z0-9_-]+$/.test(uid2) && leadFresh(l, now)).map(([uid2, l]) => ({ uid: uid2, name: String(l.name || "Someone"), title: String(l.title || "") })).sort((a, b) => a.name.localeCompare(b.name));
}
function followMenuOpen() {
  return !document.getElementById("follow-modal").classList.contains("hidden");
}
function openFollowMenu() {
  openModal("follow-modal");
  renderFollowMenu();
  followMenuLoad();
}
async function followMenuLoad() {
  if (followMenuBusy) return;
  followMenuBusy = true;
  try {
    const next = { lead: null, people: {}, loaded: true };
    try {
      next.people = await gfReq("GET", "leads") || {};
    } catch (e) {
      if (!/ 40[13]$/.test(e.message)) throw e;
      const c = gleadHere() ? null : await gfReq("GET", "cur");
      if (c == null ? void 0 : c.id) next.people = { cur: { name: c.by, title: c.title, at: Date.now() } };
    }
    if (followCanFollowBand()) next.lead = await fbRoot("GET", followPath("lead")).catch(() => null);
    followMenu = next;
  } catch {
    followMenu = { ...followMenu, loaded: true };
  }
  followMenuBusy = false;
  renderFollowMenu();
}
setInterval(() => {
  if (document.visibilityState === "visible" && (IS_GUEST || followMenuOpen())) followMenuLoad();
}, 1e4);
function followPeopleHtml() {
  const at = followPerson(), list = gfLeaders(followMenu.people, liveSignedIn() ? fbMyUid() : "");
  if (at && !list.some((l) => l.uid === at)) list.unshift({ uid: at, name: followParse(followRaw()).name || "Someone", title: "", gone: true });
  if (!list.length) return '<div class="fm-dim">'.concat(followMenu.loaded ? "Nobody is leading right now" : "Loading\u2026", "</div>");
  return list.map((l) => '<button class="btn '.concat(l.uid === at ? "btn-primary" : "btn-secondary", " fm-who\" onclick=\"followPick('follow', ").concat(jsq(l.uid), ", ").concat(jsq(l.name), ')">\u{1F442} <b class="no-tr">').concat(esc(l.name), "</b>") + (l.uid === at ? '<span class="fm-song">following, tap to stop</span>' : "") + (l.gone ? '<span class="fm-song">not leading right now</span>' : l.title ? '<span class="fm-song no-tr">'.concat(esc(l.title), "</span>") : "") + "</button>").join("");
}
function renderFollowMenu() {
  var _a2;
  const put = (id, html) => {
    const el = document.getElementById(id);
    if (el && el._html !== html) {
      el._html = html;
      el.innerHTML = html;
    }
  };
  put("guest-lead", IS_GUEST ? followPeopleHtml() : "");
  if (!followMenuOpen()) return;
  const m = followModeOk() && !followPerson() ? followMode() : "", l = followOurs ? null : followES && followData.lead || followMenu.lead;
  const band = !followCanFollowBand() ? "" : '<div class="fm-sec">\n      <div class="fm-h no-tr">'.concat(esc(((_a2 = getProfiles().find((p) => p.id === PROFILE)) == null ? void 0 : _a2.name) || PROFILE), '</div>\n      <div class="fm-dim">').concat(m === "lead" ? "You are leading" : leadFresh(l) ? 'Leading now: <b class="no-tr">'.concat(esc(l.name || "Someone"), "</b>") : "Nobody is leading right now", '</div>\n      <div class="fm-row"><button class="btn ').concat(m === "lead" ? "btn-primary" : "btn-secondary", '" onclick="followPick(\'lead\')">').concat(m === "lead" ? "\u{1F4E1} Leading, tap to stop" : "\u{1F4E1} Lead", '</button>\n      <button class="btn ').concat(m === "follow" ? "btn-primary" : "btn-secondary", '" onclick="followPick(\'follow\')">').concat(m === "follow" ? "\u{1F442} Following, tap to stop" : "\u{1F442} Follow", "</button></div></div>");
  put("follow-body", band + '<div class="fm-sec"><div class="fm-h">\u{1F30D} Everyone</div>' + (gleadCan() ? '<div class="fm-dim">With Global lead on, anyone can follow you: other bands and guests too. They see your name and the song you have open.</div>\n      <label class="tune-toggle cb"><input type="checkbox" '.concat(gleadOn() ? "checked" : "", ' onchange="setGlobalLead(this.checked)"><span class="cb-on">\u{1F30D} Global lead: on</span><span class="cb-off">\u{1F30D} Global lead: off</span></label>\n      <button class="btn btn-secondary fm-who" onclick="openScreenLink()">\u{1F310} Translation screen</button>') : "") + '<div class="fm-dim" style="margin:10px 0 0">Tap a name to follow</div>'.concat(followPeopleHtml(), "</div>"));
}
async function followPick(mode, uid2 = "", name = "") {
  const now = followModeOk() ? followMode() : "";
  if (now === mode && followPerson() === uid2) {
    setFollowMode("");
    closeModal("follow-modal");
    toast(mode === "lead" ? "Lead off" : "Follow off");
    return;
  }
  if (mode === "lead") {
    const l = await fbRoot("GET", followPath("lead")).catch(() => null);
    if (leadFresh(l) && l.uid !== fbMyUid() && !confirm("".concat(l.name || "Someone", " is already leading. Lead instead?"))) return;
  }
  setFollowMode(mode === "follow" && uid2 ? "follow:".concat(uid2, "|").concat(name) : mode);
  followTake = mode === "lead";
  closeModal("follow-modal");
  toast(mode === "lead" ? "\u{1F4E1} Lead on: songs you open open on the followers' devices" : uid2 ? "\u{1F4E1} Following ".concat(name) : "\u{1F4E1} Following the band's leader");
}
function setFollowMode(m) {
  followSkipOwn = m === "follow" && followMode() === "lead";
  followRelease();
  try {
    m ? localStorage.setItem(FOLLOW_KEY, m) : localStorage.removeItem(FOLLOW_KEY);
  } catch {
  }
  followTake = false;
  followLast = "";
  followSeenAt = 0;
  gfSeenAt = 0;
  followDisconnect();
  followStart();
  if (followMode() !== "follow") gfAppGone();
  renderFollowBtn();
}
function followRelease() {
  if (followOurs) fbRoot("PATCH", followPath(), { lead: null, cur: null, songs: null, want: null }).catch(() => {
  });
  followOurs = false;
}
function followDisconnect() {
  clearTimeout(followTimer);
  clearTimeout(followRetry);
  if (followES) {
    const es = followES;
    followES = null;
    es.close();
  }
  followState = "off";
  followData = {};
  followWant = null;
  followNoLead = false;
  gfStop();
  renderFollowBtn();
}
async function followStart() {
  if (followPerson()) gfStart();
  if (followES || !followBandOk()) {
    renderFollowBtn();
    return;
  }
  const cfg = getFbConfig();
  let token;
  followState = "connecting";
  renderFollowBtn();
  try {
    token = await fbToken();
  } catch {
    followState = "error";
    renderFollowBtn();
    followRetry = setTimeout(followStart, 1e4);
    return;
  }
  if (followES || !followBandOk()) return;
  const es = new EventSource("".concat(cfg.dbUrl, "/").concat(followPath(), ".json?auth=").concat(encodeURIComponent(token)));
  followES = es;
  let first = true;
  const onData = (kind) => (e) => {
    if (followES !== es) return;
    let msg;
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    if (!msg || typeof msg.path !== "string") return;
    const parts = msg.path.split("/").filter(Boolean);
    if (kind === "put") {
      if (!parts.length) followData = msg.data || {};
      else fbSetPath(followData, parts, msg.data);
    } else for (const [k, v] of Object.entries(msg.data || {})) fbSetPath(followData, [...parts, ...k.split("/").filter(Boolean)], v);
    if (followState !== "live") {
      followState = "live";
      gfBeat();
    }
    followOnChange(first);
    first = false;
    followScrollApply(followData.cur);
    renderFollowBtn();
  };
  es.addEventListener("put", onData("put"));
  es.addEventListener("patch", onData("patch"));
  es.addEventListener("auth_revoked", () => {
    fbIdExp = 0;
    followDisconnect();
    followStart();
  });
  es.addEventListener("cancel", () => {
    followDisconnect();
    followState = "error";
    renderFollowBtn();
    toast("\u{1F4E1} Follow lead: permission denied \u2014 paste the new Firebase rules", 5e3);
  });
  es.onerror = () => {
    if (followES !== es) return;
    if (es.readyState === 2) {
      followDisconnect();
      followState = "error";
      renderFollowBtn();
      followRetry = setTimeout(followStart, 1e4);
    } else {
      followState = "connecting";
      renderFollowBtn();
    }
  };
  followTimer = setTimeout(() => {
    fbIdExp = 0;
    followDisconnect();
    followStart();
  }, 45 * 60 * 1e3);
}
window.addEventListener("online", () => {
  if (followModeOk() && followStateNow() !== "live") {
    followDisconnect();
    followStart();
  }
});
function followOnChange(first) {
  var _a2, _b2;
  const m = followMode();
  if (m === "lead") {
    followLeadSync(first);
    followServe();
    return;
  }
  if (m !== "follow") return;
  const cur = followData.cur, own = first && followSkipOwn && (cur == null ? void 0 : cur.by) === followWho();
  followSkipOwn = false;
  if (followWant) {
    const got2 = (_a2 = followData.songs) == null ? void 0 : _a2[fbKey(followWant.id)];
    if (got2 && got2.id === followWant.id) {
      followWant = null;
      followGot(got2);
      return;
    }
  }
  if (!(cur == null ? void 0 : cur.id) || !cur.at || cur.at === followSeenAt) return;
  const stale = first && Date.now() - cur.at > 10 * 60 * 1e3;
  followSeenAt = cur.at;
  followWant = null;
  if (stale || own) return;
  const mine = db.songs.find((x) => x.id === cur.id && !x.tmp);
  if ((mine == null ? void 0 : mine.crd) && (!cur.sig || followSig(mine) === cur.sig)) {
    followOpen(cur.id);
    return;
  }
  const got = (_b2 = followData.songs) == null ? void 0 : _b2[fbKey(cur.id)];
  if (got && got.id === cur.id && got.sig === cur.sig) {
    followGot(got);
    return;
  }
  followWant = { id: cur.id, at: cur.at };
  toast("\u{1F4E1} Getting \u201C".concat(cur.title || "the song", "\u201D from ").concat(cur.by || "the lead", "\u2026"), 3e3);
  fbRoot("PUT", followPath("want/" + fbMyUid()), { id: cur.id, at: { ".sv": "timestamp" } }).catch((e) => {
    followWant = null;
    toast("\u{1F4E1} Couldn't ask for the song: " + e.message, 4e3);
  });
}
function followGot(p) {
  var _a2;
  const own = db.songs.find((x) => x.id === p.id && !x.tmp);
  if (own) {
    followOpen(p.id, "lead", (_a2 = followData.cur) == null ? void 0 : _a2.by, followTmp(p, own));
    return;
  }
  followStore(p);
  followOpen(p.id, true);
}
function followOpen(id, fresh, by, lead) {
  var _a2;
  if (db.songs.some((x) => x.tmp && x.id !== id)) db.songs = db.songs.filter((x) => !x.tmp || x.id === id);
  const s = lead || db.songs.find((x) => x.id === id);
  if (!(s == null ? void 0 : s.crd)) {
    toast("\u{1F4E1} That song has no chord sheet here", 3e3);
    return;
  }
  const rd = document.getElementById("crd-reader");
  if (crdSongId === id && !rd.classList.contains("hidden")) {
    if (((crdLeadSong == null ? void 0 : crdLeadSong.leadSig) || "") === ((lead == null ? void 0 : lead.leadSig) || "")) return;
    crdSongId = null;
  }
  openCrdReader(id, null, lead);
  setTimeout(() => {
    followScrollApply(followData.cur, true);
    followScrollApply(gfCur, true);
  }, 400);
  if (fresh === "lead") toast("\u{1F4E1} \u201C".concat(s.title, "\u201D: this is ").concat(by || "the lead", "'s version, yours is different and stays as it is"), 4e3);
  else if (fresh === "tmp") toast("\u{1F4E1} \u201C".concat(s.title, "\u201D from ").concat(by || "the lead"), 3e3);
  else if (fresh) toast("\u{1F4E1} \u201C".concat(s.title, "\u201D came from ").concat(((_a2 = followData.cur) == null ? void 0 : _a2.by) || "the lead", " (not pushed yet: \u21BB Sync later replaces it)"), 3500);
}
function followStore(p) {
  var _a2;
  songSplit(p);
  let s = db.songs.find((x) => x.id === p.id), isNew = !s;
  if (s == null ? void 0 : s.tmp) {
    delete s.tmp;
    delete s.leadSig;
    delete s.from;
    isNew = true;
  }
  if (!s) {
    s = { id: p.id };
    if (p.mine) s.mine = true;
    db.songs.push(s);
  }
  V2_CAT_FIELDS.forEach((f) => {
    s[f] = p[f] || "";
  });
  trCopy(s, p);
  s.origKey = p.origKey || "";
  V2_BAND_SONG_FIELDS.forEach((f) => {
    if (p[f] !== void 0 && p[f] !== null) s[f] = p[f];
    else delete s[f];
  });
  if (s.key === void 0) s.key = "";
  if (isNew) s.capo = (_a2 = p.capo) != null ? _a2 : "";
  const play = playKeyFor(s, db.tuneUp);
  s.crd = p.crdKey && play ? crdInKey(p.crd || "", p.crdKey, play) : p.crd || "";
  syncBaseTake(s);
  save();
  renderAll();
}
function followLeadSync(first) {
  var _a2;
  const l = followData.lead;
  if (l && l.uid === fbMyUid() && l.app === gfAppId()) {
    followOurs = true;
    followTake = false;
    if (first) {
      leadBeat();
      const s = crdShown();
      if (s && s.id !== ((_a2 = followData.cur) == null ? void 0 : _a2.id)) followLeadSend(s);
    }
    return;
  }
  if (followNoLead || followClaiming) return;
  if (l && (followOurs || leadFresh(l) && !followTake)) {
    followOurs = false;
    setFollowMode("");
    toast("\u{1F4E1} ".concat(l.name || "Someone", " is leading now: your Lead is off"), 5e3);
    return;
  }
  followClaim();
}
function crdShown() {
  return crdSongId && !document.getElementById("crd-reader").classList.contains("hidden") ? crdSong() : null;
}
function followCur(s) {
  return { id: s.id, title: String(s.title || "").slice(0, 120), at: { ".sv": "timestamp" }, by: followWho(), sig: followSig(s) };
}
async function followClaim() {
  const es = followES, s = crdShown();
  followClaiming = true;
  let err = null;
  try {
    await fbRoot("PATCH", followPath(), { lead: { uid: fbMyUid(), app: gfAppId(), name: followWho(), at: { ".sv": "timestamp" } }, cur: s ? followCur(s) : null, songs: null, want: null });
  } catch (e) {
    err = e;
  }
  followClaiming = false;
  if (es !== followES || followMode() !== "lead") {
    if (!err && followMode() !== "lead") {
      followOurs = true;
      followRelease();
    }
    return;
  }
  if (!err) {
    followLast = s ? s.id : "";
    followServed.clear();
    followLeadSync();
    const now = crdShown();
    if (now && now.id !== followLast) followLeadSend(now);
    return;
  }
  if (!/permission/i.test(err.message)) {
    followRetry = setTimeout(() => {
      if (followES === es && followMode() === "lead") followLeadSync();
    }, 1e4);
    return;
  }
  if (liveCanRun() === true) {
    followNoLead = true;
    if (s) followLeadSend(s);
    return;
  }
  setFollowMode("");
  toast("\u{1F4E1} You can't lead yet: the admin has to paste the new Firebase rules", 5e3);
}
function leadBeat() {
  if (followMode() === "lead" && followOurs && followES) fbRoot("PUT", followPath("lead/at"), { ".sv": "timestamp" }).catch(() => {
  });
  if (gleadHere() && gleadUp && !gfOldRules) fbRoot("PUT", "".concat(GF_PATH, "/leads/").concat(fbMyUid(), "/at"), { ".sv": "timestamp" }).catch(() => {
  });
}
setInterval(() => {
  leadBeat();
  gfBeat();
}, 2 * 60 * 1e3);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") leadBeat();
});
function followPayload(s) {
  var _a2;
  const p = { id: s.id, crd: sheetTextFor(s), crdKey: sheetKeyFor(s) || null, origKey: s.origKey || "", capo: (_a2 = s.capo) != null ? _a2 : "", sig: followSig(s), at: { ".sv": "timestamp" } };
  V2_CAT_FIELDS.forEach((f) => {
    p[f] = s[f] || "";
  });
  trCopy(p, s);
  V2_BAND_SONG_FIELDS.forEach((f) => {
    if (s[f] !== void 0 && s[f] !== "" && s[f] !== false) p[f] = s[f];
  });
  if (s.mine) p.mine = true;
  return p;
}
function followLeadSend(s) {
  if (followMode() !== "lead" || !followModeOk() || !s || !(followOurs || followNoLead)) return;
  followLast = s.id;
  followServed.clear();
  fbRoot("PATCH", followPath(), { cur: followCur(s), songs: null, want: null }).catch((e) => toast("\u{1F4E1} Couldn't send the song to the band: " + e.message, 4e3));
}
function followServe() {
  var _a2;
  if (!followModeOk("lead") || !(followOurs || followNoLead)) return;
  for (const [uid2, w] of Object.entries(followData.want || {})) {
    if (!(w == null ? void 0 : w.id) || followServed.has(uid2 + ":" + w.at)) continue;
    followServed.add(uid2 + ":" + w.at);
    const s = db.songs.find((x) => x.id === w.id);
    if (!s || ((_a2 = followData.songs) == null ? void 0 : _a2[fbKey(s.id)])) continue;
    fbRoot("PUT", followPath("songs/" + fbKey(s.id)), followPayload(s)).catch((e) => toast("\u{1F4E1} Couldn't send the song: " + e.message, 4e3));
  }
}
let IS_GUEST = false;
function localHasSongs() {
  var _a2;
  try {
    return (((_a2 = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null")) == null ? void 0 : _a2.songs) || []).length > 0;
  } catch {
    return true;
  }
}
const GF_DB_DEFAULT = FB_DB_URL;
const GF_PATH = "gfollow/" + (DATA_NS ? "next" : "live");
const GLEAD_KEY = "rep_glead" + DATA_NS;
const GF_APP_KEY = "rep_app_id";
const GF_BEAT_MS = 2 * 60 * 1e3;
let gfES = null, gfState = "off", gfCur = null, gfSeenAt = 0, gfRetry = null, gfTimer = null;
function gfDb() {
  var _a2;
  return ((_a2 = getFbConfig()) == null ? void 0 : _a2.dbUrl) || GF_DB_DEFAULT;
}
let gfAppMem = "";
function gfAppId() {
  if (gfAppMem) return gfAppMem;
  let id = "";
  try {
    id = localStorage.getItem(GF_APP_KEY) || "";
  } catch {
  }
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) {
    const a = crypto.getRandomValues(new Uint8Array(16));
    id = Array.from(a, (b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[b & 63]).join("");
    try {
      localStorage.setItem(GF_APP_KEY, id);
    } catch {
    }
  }
  return gfAppMem = id;
}
async function gfReq(method, sub, body) {
  const opts = { method, cache: "no-store" };
  if (body !== void 0) {
    opts.headers = { "Content-Type": "application/json" };
    opts.body = JSON.stringify(body);
  }
  const r = await fetch("".concat(gfDb(), "/").concat(GF_PATH, "/").concat(sub, ".json"), opts);
  if (!r.ok) throw new Error("".concat(method, " ").concat(r.status));
  return r.json().catch(() => null);
}
function gfDevice() {
  const ua = navigator.userAgent || "";
  const os = /iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Device";
  const app = PRINT_STANDALONE ? "home-screen app" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "browser";
  return os + " \xB7 " + app;
}
function gfWho() {
  var _a2, _b2;
  if (IS_GUEST) return "Guest";
  return (((_a2 = getGithubConfig()) == null ? void 0 : _a2.login) || String(((_b2 = getFbConfig()) == null ? void 0 : _b2.email) || "").split("@")[0] || "No sign-in").slice(0, 60);
}
function gfBeat() {
  if (followMode() !== "follow" || followStateNow() !== "live") return;
  const e = { at: { ".sv": "timestamp" }, who: gfWho(), dev: gfDevice().slice(0, 60) };
  if (!IS_GUEST) e.band = PROFILE.slice(0, 64);
  gfReq("PUT", "apps/" + gfAppId(), e).catch(() => {
  });
}
function gfAppGone() {
  gfReq("DELETE", "apps/" + gfAppId()).catch(() => {
  });
}
function gfStart() {
  const who = followPerson();
  if (gfES || !who) return;
  clearTimeout(gfRetry);
  gfState = "connecting";
  const es = new EventSource("".concat(gfDb(), "/").concat(GF_PATH, "/").concat(who === "cur" ? "cur" : "songs/" + who, ".json"));
  gfES = es;
  let first = true;
  const onData = (kind) => (e) => {
    if (gfES !== es) return;
    let msg;
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    if (!msg || typeof msg.path !== "string") return;
    const parts = msg.path.split("/").filter(Boolean);
    if (!parts.length && kind === "put") gfCur = msg.data || null;
    else {
      const box = { cur: gfCur || {} };
      if (kind === "put") fbSetPath(box, ["cur", ...parts], msg.data);
      else for (const [k, v] of Object.entries(msg.data || {})) fbSetPath(box, ["cur", ...parts, ...k.split("/").filter(Boolean)], v);
      gfCur = box.cur;
    }
    if (gfState !== "live") {
      gfState = "live";
      gfBeat();
    }
    gfOnChange(first);
    first = false;
    followScrollApply(gfCur);
    renderFollowBtn();
  };
  es.addEventListener("put", onData("put"));
  es.addEventListener("patch", onData("patch"));
  es.addEventListener("cancel", () => {
    gfStop();
    gfState = "error";
    renderFollowBtn();
    toast("\u{1F4E1} Global lead: permission denied \u2014 paste the new Firebase rules", 5e3);
  });
  es.onerror = () => {
    if (gfES !== es) return;
    if (es.readyState === 2) {
      gfStop();
      gfState = "error";
      renderFollowBtn();
      gfRetry = setTimeout(() => {
        if (followPerson()) {
          gfStart();
          renderFollowBtn();
        }
      }, 1e4);
    } else {
      gfState = "connecting";
      renderFollowBtn();
    }
  };
  gfTimer = setTimeout(() => {
    gfStop();
    gfStart();
    renderFollowBtn();
  }, 45 * 60 * 1e3);
}
function gfStop() {
  clearTimeout(gfRetry);
  clearTimeout(gfTimer);
  if (gfES) {
    const es = gfES;
    gfES = null;
    es.close();
  }
  gfState = "off";
  gfCur = null;
}
function followTmp(p, own) {
  var _a2;
  songSplit(p);
  const s = { id: p.id, tmp: true, leadSig: p.sig || "", from: p };
  V2_CAT_FIELDS.forEach((f) => {
    s[f] = p[f] || "";
  });
  trCopy(s, p);
  s.origKey = p.origKey || "";
  V2_BAND_SONG_FIELDS.forEach((f) => {
    if (p[f] !== void 0 && p[f] !== null) s[f] = p[f];
  });
  if (s.key === void 0) s.key = "";
  s.capo = (_a2 = own ? own.capo : p.capo) != null ? _a2 : "";
  if (own) ["autoSecs", "lyricsOnly", "hl"].forEach((f) => {
    if (own[f] !== void 0) s[f] = own[f];
  });
  const play = playKeyFor(s, db.tuneUp);
  s.crd = p.crdKey && play ? crdInKey(p.crd || "", p.crdKey, play) : p.crd || "";
  return s;
}
function gfTmpSong(p) {
  db.songs = db.songs.filter((x) => !x.tmp);
  db.songs.push(followTmp(p));
}
function gfOnChange(first) {
  if (!followPerson()) return;
  const cur = gfCur;
  if (!(cur == null ? void 0 : cur.id) || !cur.at || cur.at === gfSeenAt) return;
  const stale = first && Date.now() - cur.at > 10 * 60 * 1e3;
  gfSeenAt = cur.at;
  if (stale) return;
  gfOpenCur();
}
function gfOpenCur() {
  var _a2, _b2;
  const cur = gfCur;
  if (!(cur == null ? void 0 : cur.id)) return;
  const mine = db.songs.find((x) => x.id === cur.id && !x.tmp);
  const sent = !!((_a2 = cur.song) == null ? void 0 : _a2.crd) && cur.song.id === cur.id;
  if (mine && sent && cur.song.sig && !(mine.crd && followSig(mine) === cur.song.sig)) {
    followOpen(cur.id, "lead", cur.by, followTmp(cur.song, mine));
    return;
  }
  if (mine == null ? void 0 : mine.crd) {
    followOpen(cur.id);
    return;
  }
  if (!sent) {
    toast("\u{1F4E1} \u201C".concat(cur.title || "The song", "\u201D has no chord sheet"), 3e3);
    return;
  }
  if (crdSongId === cur.id && !document.getElementById("crd-reader").classList.contains("hidden")) {
    if ((((_b2 = crdSong()) == null ? void 0 : _b2.leadSig) || "") === (cur.song.sig || "")) return;
    crdSongId = null;
  }
  gfTmpSong(cur.song);
  followOpen(cur.id, "tmp", cur.by);
}
let gleadUp = false, gfOldRules = false, gfCurCleared = false;
function gleadOn() {
  try {
    return localStorage.getItem(GLEAD_KEY) === "1";
  } catch {
    return false;
  }
}
function gleadCan() {
  return !IS_GUEST && liveSignedIn() && (fbIsAdmin === true || !!acct() || followCanFollowBand());
}
function gleadHere() {
  return gleadOn() && gleadCan();
}
function screenLyrics(s) {
  return lyricsOnlyText(sheetTextFor(s)).split("\n").filter((l) => !crdIsLink(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function screenUrl() {
  return location.href.split(/[?#]/)[0].replace(/[^\/]*$/, "") + "screen.html";
}
function openScreenLink() {
  const url = screenUrl(), q = document.getElementById("screen-qr");
  document.getElementById("screen-url").textContent = url;
  q.textContent = "Loading QR code\u2026";
  closeModal("follow-modal");
  openModal("screen-modal");
  loadQrLib().then(() => {
    q.innerHTML = qrSvg(url);
  }).catch(() => {
    q.textContent = "QR code unavailable \u2014 use Copy";
  });
}
function copyScreenLink() {
  var _a2;
  const url = screenUrl();
  (((_a2 = navigator.clipboard) == null ? void 0 : _a2.writeText(url)) || Promise.reject()).then(() => toast("Link copied"), () => prompt("Translation screen:", url));
}
async function gleadPut(s) {
  const uid2 = fbMyUid(), title = s ? String(s.title || "").slice(0, 120) : "", at = { ".sv": "timestamp" };
  const cur = s && { id: s.id, title, at, by: followWho(), song: { ...followPayload(s), lyrics: screenLyrics(s) } };
  try {
    await fbRoot("PATCH", GF_PATH, { ["leads/" + uid2]: { name: followWho(), band: LIVE_GIG, title, at }, ["songs/" + uid2]: cur });
    gfOldRules = false;
    gleadUp = true;
    if (fbIsAdmin === true && !gfCurCleared) {
      gfCurCleared = true;
      fbRoot("PUT", GF_PATH + "/cur", null).catch(() => {
      });
    }
  } catch (e) {
    if (fbIsAdmin !== true || !/permission/i.test(e.message)) throw e;
    gfOldRules = true;
    if (cur) await fbRoot("PUT", GF_PATH + "/cur", cur);
  }
  if (!gleadOn()) gleadClear(uid2);
}
function gleadClear(uid2) {
  if (gfOldRules) fbRoot("PUT", GF_PATH + "/cur", null).catch(() => {
  });
  else fbRoot("PATCH", GF_PATH, { ["leads/" + uid2]: null, ["songs/" + uid2]: null }).catch(() => {
  });
}
function gleadSend(s) {
  if (!gleadHere() || !s || s.tmp) return;
  gleadLast = s.id;
  gleadPut(s).catch((e) => toast("\u{1F30D} Global lead: couldn't send the song: " + e.message, 4e3));
}
function gleadBoot() {
  if (!gleadHere() || gleadUp) return;
  const s = crdShown(), t = s && !s.tmp ? s : null;
  if (t) gleadLast = t.id;
  gleadPut(t).catch(() => {
  });
}
function gleadOff() {
  if (gleadOn() && liveSignedIn()) gleadClear(fbMyUid());
  try {
    localStorage.removeItem(GLEAD_KEY);
  } catch {
  }
  gleadUp = false;
  gleadLast = "";
}
async function setGlobalLead(on) {
  if (!on) {
    gleadOff();
    toast("Global lead off");
  } else if (gleadCan()) {
    try {
      localStorage.setItem(GLEAD_KEY, "1");
    } catch {
    }
    const s = crdShown(), t = s && !s.tmp ? s : null;
    if (t) gleadLast = t.id;
    try {
      await gleadPut(t);
      toast("\u{1F30D} Global lead on: whoever taps your name opens the songs you open", 3500);
    } catch (e) {
      gleadOff();
      toast(/permission/i.test(e.message) ? "\u{1F30D} You can't lead everyone yet: the admin has to paste the new Firebase rules" : "\u{1F30D} Global lead: " + e.message, 5e3);
    }
  }
  renderFollowBtn();
  if (adminFollow) renderAdminTab();
}
const LSCROLL_KEY = "rep_lead_scroll";
const FSCROLL_SEND_MS = 400;
let gleadLast = "", fscrollT = null, fscrollSent = "", fscrollSeen = "", fscrollRaf = 0;
function leadScrollOn() {
  try {
    return localStorage.getItem(LSCROLL_KEY) === "1";
  } catch {
    return false;
  }
}
function setLeadScroll(on) {
  try {
    on ? localStorage.setItem(LSCROLL_KEY, "1") : localStorage.removeItem(LSCROLL_KEY);
  } catch {
  }
  renderLeadScrollToggle();
  fscrollSent = "";
  if (on) followScrollSend();
  toast(on ? "\u{1F4E1} Lead with scroll: followers' sheets move with yours" : "\u{1F4E1} Lead: songs only, followers scroll themselves");
}
function renderLeadScrollToggle() {
  const w = document.getElementById("lscroll-wrap"), c = document.getElementById("lscroll-toggle");
  if (w) w.style.display = document.getElementById("opt-lead").style.display = followCanLead() || gleadCan() ? "" : "none";
  if (c) c.checked = leadScrollOn();
}
function followScrollTargets() {
  const out = [];
  if (!crdSongId || !leadScrollOn()) return out;
  if (followMode() === "lead" && followLast === crdSongId && followModeOk()) out.push(followPath("cur/pos"));
  if (gleadHere() && gleadLast === crdSongId) out.push(GF_PATH + (gfOldRules ? "/cur/pos" : "/songs/".concat(fbMyUid(), "/pos")));
  return out;
}
function followScrollSend() {
  fscrollT = null;
  const el = document.getElementById("crd-scroll"), to = followScrollTargets();
  if (!el || !to.length || document.getElementById("crd-reader").classList.contains("hidden")) return;
  const max = crdScrollRange(el);
  const f = max > 0 ? Math.round(Math.max(0, Math.min(1, el.scrollTop / max)) * 1e4) / 1e4 : 0;
  const m = crdLineMap(el), top = Math.max(0, Math.min(el.scrollTop, el.scrollHeight - el.clientHeight));
  const a = crdLineAnchor(top, max, el.clientHeight, pedalAutoMode), l = crdLineAt(m, top + a);
  const at = { l: Math.round(l * 1e3) / 1e3, a: Math.round(a / (el.clientHeight || 1) * 1e4) / 1e4, n: m.n };
  const key = [crdSongId, f, at.l, at.a].join(":");
  if (key === fscrollSent) return;
  fscrollSent = key;
  const pos = { id: crdSongId, f, ...at, t: Date.now() };
  to.forEach((path) => fbRoot("PUT", path, pos).catch(() => {
  }));
}
(function() {
  const el = document.getElementById("crd-scroll");
  if (el) el.addEventListener("scroll", () => {
    if (!fscrollT && followScrollTargets().length) fscrollT = setTimeout(followScrollSend, FSCROLL_SEND_MS);
  }, { passive: true });
})();
function crdScrollRange(el) {
  return Math.max(0, el.scrollHeight - el.clientHeight);
}
let crdLines = null;
function crdLineMap(el) {
  const s = crdSong(), end = crdScrollRange(el) + el.clientHeight;
  const key = [crdSongId, end, el.clientWidth, crdFontSize, !!s.lyricsOnly, s.crd].join();
  if (!crdLines || crdLines.key !== key) crdLines = { key, ...crdLineSteps(crdMeasureRows(s, el), end) };
  return crdLines;
}
function crdLineSteps(rows, end) {
  const y = [0];
  let last = 0;
  const add = (v) => y.push(last = Math.max(last, v));
  rows.forEach((r) => add(r.top));
  if (rows.length) add(rows[rows.length - 1].bottom);
  add(end);
  return { n: rows.length, y };
}
function crdLineAt(m, px) {
  const y = m.y;
  let i = y.length - 2;
  while (i > 0 && y[i] > px) i--;
  const h = y[i + 1] - y[i];
  return i - 1 + (h > 0 ? Math.max(0, Math.min(1, (px - y[i]) / h)) : 0);
}
function crdLineY(m, l) {
  const y = m.y, x = Math.max(0, Math.min(y.length - 1, l + 1)), i = Math.min(y.length - 2, Math.floor(x));
  return y[i] + (y[i + 1] - y[i]) * (x - i);
}
function crdLineAnchor(top, max, h, roomy) {
  if (max <= 0) return 0;
  const a = Math.min(0.3 * h, roomy ? max : 0.3 * max), b = Math.min(0.7 * h, 0.7 * max);
  if (top < a) return 0.3 * h * top / a;
  if (!roomy && top > max - b) return h - 0.7 * h * Math.max(0, max - top) / b;
  return 0.3 * h;
}
function followScrollApply(cur, force) {
  const p = cur == null ? void 0 : cur.pos;
  if (followMode() !== "follow" || !p || typeof p.f !== "number" || p.id !== crdSongId) return;
  if (document.getElementById("crd-reader").classList.contains("hidden")) return;
  const key = p.id + ":" + p.t;
  if (key === fscrollSeen && !force) return;
  fscrollSeen = key;
  const el = document.getElementById("crd-scroll");
  if (!el) return;
  const m = typeof p.l === "number" && typeof p.a === "number" ? crdLineMap(el) : null;
  const to = m && m.n === p.n ? Math.round(Math.max(0, Math.min(el.scrollHeight - el.clientHeight, crdLineY(m, p.l) - p.a * el.clientHeight))) : Math.round(Math.max(0, Math.min(1, p.f)) * crdScrollRange(el));
  const from = el.scrollTop, t0 = performance.now(), dur = 450;
  cancelAnimationFrame(fscrollRaf);
  if (Math.abs(to - from) < 1) return;
  crdAutoForgetPause();
  const step = (now) => {
    crdAutoNudge();
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.scrollTop = from + (to - from) * e;
    if (k < 1) fscrollRaf = requestAnimationFrame(step);
  };
  fscrollRaf = requestAnimationFrame(step);
}
function guestSignIn() {
  return signInGo("gst-email", "gst-password", "gst-err");
}
function renderGuest() {
  var _a2;
  const el = document.getElementById("guest-panel");
  if (!el) return;
  if (typingIn(el, renderGuest)) return;
  el.classList.toggle("hidden", !IS_GUEST);
  if (!IS_GUEST) return;
  const back = keepTyped(el), on = !!followPerson(), st = gfState, cur = gfCur;
  const stTxt = st === "live" ? "Connected" : st === "error" ? "Not connected, retrying\u2026" : "Connecting\u2026";
  el.innerHTML = '<div class="guest-box">\n      <h2>\u{1F4E1} Follow the lead</h2>\n      <p class="guest-dim">Guest mode: nobody is signed in here, so this device has no songs of its own. Tap a name to follow: the songs they open open here.</p>\n      <div id="guest-lead"></div>\n      '.concat(on ? '<div class="guest-st">'.concat(esc(stTxt), "</div>") : "", "\n      ").concat(on && st === "live" && (cur == null ? void 0 : cur.id) ? '<div class="guest-cur"><span>Now: <b class="no-tr">'.concat(esc(cur.title || ""), '</b></span> <button class="btn btn-primary btn-sm" onclick="gfOpenCur()">Open</button></div>') : "", '\n      <div class="guest-in"><h2>In a band?</h2>').concat(((_a2 = getFbConfig()) == null ? void 0 : _a2.apiKey) ? '<p class="guest-dim">Sign in with the email and password you were given.</p>' + signInForm("gst", "guestSignIn") : "", "</div>\n    </div>");
  back();
  renderFollowMenu();
}
function guestBoot() {
  var _a2, _b2;
  document.body.classList.add("guest");
  const hasData = (id) => {
    var _a3;
    try {
      return (((_a3 = JSON.parse(localStorage.getItem("rep_v2_" + id + DATA_NS) || "null")) == null ? void 0 : _a3.songs) || []).length > 0;
    } catch {
      return false;
    }
  };
  if (getProfiles().some((p) => p.id !== PROFILE && hasData(p.id))) {
    document.body.classList.add("guest-bands");
    renderProfileSelect();
  }
  db = { songs: [], setlists: [], tagMeta: {}, tuneUp: false, chordsAsPlayed: true };
  syncTuneToggles();
  renderFollowBtn();
  followStart();
  renderGuest();
  followMenuLoad();
  syncHeaderHeight();
  setTimeout(() => updateCheck(true), 3e3);
  (_b2 = (_a2 = document.fonts) == null ? void 0 : _a2.ready) == null ? void 0 : _b2.then(syncHeaderHeight);
}
let adminFollow = null, adminFollowBusy = false;
async function adminFollowLoad() {
  if (adminFollowBusy) return;
  adminFollowBusy = true;
  try {
    adminFollow = { apps: await fbRoot("GET", GF_PATH + "/apps") || {} };
  } catch (e) {
    adminFollow = { err: liveSignedIn() ? e.message : "Sign in (\u22EF \u2192 \u{1F464} Account) to see them" };
  }
  adminFollowBusy = false;
  renderAdminTab();
}
function gfAgo(at) {
  const m = Math.round((Date.now() - at) / 6e4);
  return m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " h ago";
}
function adminFollowHtml() {
  if (!adminFollow) {
    if (!adminFollowBusy) setTimeout(adminFollowLoad, 0);
    return '<div class="adm-sec"><div class="adm-sec-h">\u{1F4E1} Following apps</div><div class="adm-dim">Loading\u2026</div></div>';
  }
  const now = Date.now();
  const apps = Object.entries(adminFollow.apps || {}).filter(([, a]) => a && typeof a.at === "number" && now - a.at < 24 * 36e5).sort((a, b) => b[1].at - a[1].at);
  const live = apps.filter(([, a]) => now - a.at < GF_BEAT_MS * 2 + 3e4).length;
  const rows = apps.map(([id, a]) => '<div class="adm-member"><span>'.concat(id === gfAppId() ? "\u{1F4F1} " : "", "<b>").concat(esc(a.who || "Guest"), '</b> <span class="adm-dim">').concat(esc(a.dev || "")).concat(a.band ? " \xB7 " + esc(adminBandName(a.band)) : "", '</span></span>\n      <span class="adm-dim">').concat(now - a.at < GF_BEAT_MS * 2 + 3e4 ? "\u25CF following now" : "last seen " + esc(gfAgo(a.at)), "</span></div>")).join("");
  return '<div class="adm-sec"><div class="adm-sec-h">\u{1F4E1} Following apps <span class="adm-dim">'.concat(live, " now \xB7 Global lead ").concat(gleadOn() ? "on" : "off", '</span>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="adminFollow=null;renderAdminTab()" title="Reload">\u21BB</button></div>\n    ').concat(adminFollow.err ? '<div class="adm-warn">'.concat(esc(adminFollow.err), "</div>") : rows || '<div class="adm-dim">No app has followed in the last 24 hours</div>', "</div>");
}
async function livePublish() {
  var _a2;
  const sl = db.setlists.find((s) => s.id === liveSetId());
  if (!sl && !liveNoSet()) {
    toast("Pick a setlist (or No setlist) first");
    return;
  }
  const songs = liveAudienceSongs(sl);
  if (!songs.length) {
    toast("No songs to publish");
    return;
  }
  const wasPub = livePublished();
  const played = wasPub && (liveInfo == null ? void 0 : liveInfo.played) || {};
  db.songs.forEach((s) => {
    if (played[fbKey(s.id)] && !songs.includes(s)) songs.push(s);
  });
  const payload = Object.fromEntries(songs.map((s, i) => [fbKey(s.id), livePubSong(s, i)]));
  const prof = getProfiles().find((p) => p.id === PROFILE);
  let patch;
  try {
    await fbReq("PUT", "songs", payload);
    patch = { title: (prof == null ? void 0 : prof.name) || PROFILE, view: liveView(), songsV: Date.now(), updatedAt: Date.now(), ...liveGigPatch() };
    await liveStateEnsure().catch(() => {
    });
    const round = liveReqRound();
    if (round) patch.reqRound = round;
    const likeRound = liveLikeRound();
    if (likeRound) patch.likeRound = likeRound;
    patch.now = liveNowPayload();
    if (!wasPub || !liveInfo) patch.open = !!liveRec && !(liveInfo == null ? void 0 : liveInfo.end);
    patch.liveRound = liveRec ? liveRec.startedAt : null;
    await fbReq("PATCH", "info", patch);
  } catch (e) {
    toast("Publish failed: " + e.message, 4500);
    return;
  }
  try {
    await livePushImg();
  } catch (e) {
    toast("Published, but the image failed: " + e.message + " \u2014 check the Firebase rules (poster)", 6e3);
  }
  setLivePub(songs.map((s) => s.id));
  liveEtaLast = null;
  liveSyncEta();
  liveNowLast = JSON.stringify((_a2 = patch.now) != null ? _a2 : null);
  if (!getVenueLoc()) liveCaptureVenue(false);
  toast(wasPub ? "Audience page updated" : 'Published "'.concat((sl == null ? void 0 : sl.name) || "No setlist", '" \u2014 ').concat(liveRec ? "requests are open" : "requests open when you \u25CF Start the live"));
  if (!wasPub || liveESState !== "live") liveConnect();
  else liveFetchInfo();
}
function liveView() {
  return "titles";
}
async function liveUnpublish() {
  if (!confirm("Take the setlist off the audience page? It will say nothing is on right now. Requests already sent stay here until you clear them.")) return;
  try {
    await fbReq("DELETE", "info");
    await fbReq("DELETE", "songs");
    await fbReq("DELETE", "poster").catch(() => {
    });
  } catch (e) {
    toast("Unpublish failed: " + e.message, 4500);
    return;
  }
  setLivePub(null);
  liveInfo = null;
  liveBoardLast = null;
  liveNowLast = null;
  liveEtaLast = null;
  liveDisconnect();
  renderLive();
  toast("Audience page cleared");
}
async function liveRoundPatch(on) {
  if (!liveSignedIn()) return;
  const upd = {};
  if (on) upd.liveVisits = null;
  if (livePublished() && liveInfo) Object.assign(upd, { "info/open": on, "info/liveRound": on ? liveRec.startedAt : null, "info/updatedAt": Date.now() });
  if (!Object.keys(upd).length) return;
  try {
    await fbReq("PATCH", "", upd);
    if (upd["info/open"] !== void 0) {
      liveInfo.open = on;
      if (on) liveInfo.liveRound = liveRec.startedAt;
      else delete liveInfo.liveRound;
    }
    if (on) liveLiveVisits = {};
  } catch (e) {
    toast("Couldn't update the audience page: " + e.message, 4e3);
  }
  renderLive();
}
async function liveSetOpen(open) {
  try {
    await fbReq("PATCH", "info", { open, updatedAt: Date.now() });
  } catch (e) {
    toast("Failed: " + e.message);
    renderLive();
    return;
  }
  if (liveInfo) liveInfo.open = open;
  renderLive();
  toast(open ? "Requests open" : "Requests closed");
}
async function liveRepoTarget() {
  const cfg = await ghReady();
  const headers = { "Accept": "application/vnd.github.v3+json" };
  if (cfg == null ? void 0 : cfg.token) headers["Authorization"] = "token ".concat(cfg.token);
  return { owner: DATA_OWNER, repo: DATA_REPO, branch: DATA_BRANCH, headers };
}
let livePastFiles = null, livePastErr = "", livePastData = {}, livePastOpenFile = null;
async function livePastOpen() {
  openModal("req-archive-modal");
  loadPdfLib().catch(() => {
  });
  livePastOpenFile = null;
  await livePastFetchList();
}
async function livePastFetchList() {
  livePastFiles = null;
  livePastErr = "";
  renderLivePast();
  const t = await liveRepoTarget();
  try {
    const r = await fetch("https://api.github.com/repos/".concat(t.owner, "/").concat(t.repo, "/contents/live_snapshots/").concat(PROFILE, "?ref=").concat(encodeURIComponent(t.branch), "&_=").concat(Date.now()), { headers: t.headers, cache: "no-store" });
    if (r.status === 404) livePastFiles = [];
    else if (!r.ok) throw new Error("GET ".concat(r.status));
    else livePastFiles = (await r.json()).filter((f) => f.type === "file" && /\.json$/.test(f.name)).map((f) => f.path);
  } catch (e) {
    livePastErr = e.message;
    livePastFiles = [];
  }
  renderLivePast();
  await Promise.all(livePastFiles.slice().sort().reverse().slice(0, 30).map(livePastLoad));
  renderLivePast();
  if (document.getElementById("pg-snap-select")) renderPgTab();
}
async function livePastLoad(path) {
  if (livePastData[path] && !livePastData[path].error) return;
  const t = await liveRepoTarget();
  try {
    const r = await fetch("https://api.github.com/repos/".concat(t.owner, "/").concat(t.repo, "/contents/").concat(path, "?ref=").concat(encodeURIComponent(t.branch)), { headers: { ...t.headers, "Accept": "application/vnd.github.raw+json" }, cache: "no-store" });
    if (!r.ok) throw new Error("GET ".concat(r.status));
    livePastData[path] = JSON.parse(await r.text());
  } catch (e) {
    livePastData[path] = { error: e.message };
  }
}
async function livePastToggle(path) {
  livePastOpenFile = livePastOpenFile === path ? null : path;
  renderLivePast();
  if (!livePastOpenFile || livePastData[path] && !livePastData[path].error) return;
  await livePastLoad(path);
  renderLivePast();
}
function renderLivePast() {
  const el = document.getElementById("req-archive-list");
  if (!el) return;
  const fmt = (iso) => iso ? new Date(iso).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  const nameDate = (path) => {
    const m = path.match(/(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)\.json$/);
    return m ? fmt(new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).toISOString()) : path.split("/").pop();
  };
  const body = (d, path) => {
    if (!d) return '<div class="live-past-body">Loading\u2026</div>';
    if (d.error) return '<div class="live-past-body">Couldn\'t load: '.concat(esc(d.error), "</div>");
    const au = d.audience || {}, gig = au.gig || d.gig || {}, v = au.visits;
    const head = [
      gig.place,
      gig.when && fmt(gig.when),
      (au.setlist || d.setlist) && "Setlist: ".concat(au.setlist || d.setlist),
      au.published === false && "not published",
      au.requestsOpen === false && "requests closed"
    ].filter(Boolean).map(esc).join(" \xB7 ");
    const now = au.nowPlaying || (au.earlier || []).length ? "\u{1F3B6} ".concat([au.nowPlaying && "Now: ".concat(au.nowPlaying), (au.earlier || []).length && "Earlier: ".concat(au.earlier.join(", "))].filter(Boolean).map(esc).join(" \xB7 ")) : "";
    const vis = v ? "\u{1F440} ".concat(v.phones, " phone").concat(v.phones === 1 ? "" : "s", " \xB7 ").concat(v.visits, " visit").concat(v.visits === 1 ? "" : "s").concat(v.last ? " \xB7 last ".concat(esc(fmt(v.last))) : "") : "";
    const likes = (d.likes || []).length ? '<div class="live-past-sub">\u2764 Likes</div>' + d.likes.map((l) => '<div class="live-past-like"><span>'.concat(esc(l.title || "Unknown song"), "</span><span>\u2764 ").concat(+l.count || 0, "</span></div>")).join("") : "";
    const acts = '<div class="live-past-acts">\n      <button class="btn btn-secondary btn-sm" onclick="livePastToSetlist('.concat(jsq(path), ')" title="Make a setlist of the songs played, in order">\u29C9 Save as setlist</button>\n      ').concat((d.likes || []).some((l) => +l.count > 0) ? '<button class="btn btn-secondary btn-sm" onclick="livePastLoadLikes('.concat(jsq(path), ')" title="Bring the live likes up to this snapshot\'s counts">\u2764 Load likes</button>') : "", "\n      ").concat((d.requests || []).length ? '<button class="btn btn-secondary btn-sm" onclick="livePastLoadReqs('.concat(jsq(path), ')" title="Add this snapshot\'s requests to the requests in the Gigs tab">\u{1F64B} Load requests</button>') : "", '\n      <button class="btn btn-secondary btn-sm" onclick="livePastPdf(').concat(jsq(path), ')" title="A PDF of this snapshot to share with the band">\u2399 PDF</button>\n      <button class="btn btn-danger btn-sm" onclick="livePastDelete(').concat(jsq(path), ')" title="Delete this snapshot">\u{1F5D1} Delete</button></div>');
    return '<div class="live-past-body">'.concat(acts).concat([head, now, vis].filter(Boolean).map((x) => '<div class="live-past-head">'.concat(x, "</div>")).join(""), "\n      ").concat(likes).concat((au.played || []).length ? '<div class="live-past-sub">\u{1F3B6} Played (Now playing history)</div><div class="live-past-set">'.concat(au.played.map((e, i) => "<div>".concat(i + 1, ". ").concat(esc(e.title || "Unknown song"), ' <span class="live-past-meta">').concat(esc(e.at ? new Date(e.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""), "</span></div>")).join(""), "</div>") : "").concat(d.likes ? '<div class="live-past-sub">Requests</div>' : "", "\n      ").concat((d.requests || []).map((r) => '<div class="live-past-req'.concat(r.status && r.status !== "pending" ? " done" : "", '">\n        <div class="live-req-title">').concat(r.text != null && !r.songId ? '<span class="live-free">\u{1F4AC} '.concat(esc(r.text), "</span>") : esc(r.title || "Unknown song"), '</div>\n        <div class="live-req-who"><span class="live-req-name').concat(r.name ? "" : " anon", '">\u{1F464} ').concat(esc(r.name || "Anonymous"), '</span><span class="live-loc unknown">').concat(esc(r.location || ""), "</span></div>\n        ").concat(r.msg ? '<div class="live-req-from">\u201C'.concat(esc(r.msg), "\u201D</div>") : "", '\n        <div class="live-req-time">').concat(esc(fmt(r.at)), " \xB7 ").concat(esc(r.status === "played" ? "\u2713 Played" : r.status === "dismissed" ? "Dismissed" : "Pending"), "</div>\n      </div>")).join("") || "<div>No requests</div>", "</div>");
  };
  const local = liveArchiveQueue().map((it) => ({ path: it.file, data: it.data, local: true }));
  const remote = (livePastFiles || []).filter((p) => !local.some((l) => l.path === p)).map((p) => ({ path: p, data: livePastData[p] }));
  const all = [...local, ...remote].sort((a, b) => b.path.localeCompare(a.path));
  el.innerHTML = (livePastErr ? '<div class="live-err">Couldn\'t list the archive: '.concat(esc(livePastErr), "</div>") : "") + (livePastFiles === null ? '<div class="empty" style="padding:20px">Loading\u2026</div>' : "") + (all.map((a) => '<div class="live-past">\n      <button class="live-past-row" onclick="livePastToggle('.concat(jsq(a.path), ')">\n        <span>').concat(livePastOpenFile === a.path ? "\u25BE" : "\u25B8", " ").concat(esc(nameDate(a.path))).concat((() => {
    var _a2, _b2, _c2, _d, _e;
    const pl = ((_c2 = (_b2 = (_a2 = a.data) == null ? void 0 : _a2.audience) == null ? void 0 : _b2.gig) == null ? void 0 : _c2.place) || ((_e = (_d = a.data) == null ? void 0 : _d.gig) == null ? void 0 : _e.place);
    return pl ? ' <span class="live-past-place">\xB7 '.concat(esc(pl), "</span>") : "";
  })(), '</span>\n        <span class="live-past-meta">').concat(a.data && !a.data.error ? (() => {
    var _a2;
    const n = (a.data.requests || []).length, l = (a.data.likes || []).reduce((x, y) => x + (+y.count || 0), 0), v = (_a2 = a.data.audience) == null ? void 0 : _a2.visits;
    return ["".concat(n, " request").concat(n === 1 ? "" : "s"), a.data.likes && "\u2764 ".concat(l), v && "\u{1F440} ".concat(v.phones)].filter(Boolean).join(" \xB7 ");
  })() : "").concat(a.local ? " \xB7 not pushed yet" : "", "</span>\n      </button>\n      ").concat(livePastOpenFile === a.path ? body(a.data, a.path) : "", "\n    </div>")).join("") || (livePastFiles === null ? "" : '<div class="empty" style="padding:20px">No archived requests yet \u2014 tap \u{1F4F8} Snapshot live in the Live tab to save one</div>'));
}
async function livePastDelete(path) {
  const local = liveArchiveQueue().some((x) => x.file === path);
  const remote = (livePastFiles || []).includes(path);
  const cfg = await ghReady();
  if (remote && (!(cfg == null ? void 0 : cfg.token) || !(cfg == null ? void 0 : cfg.owner) || !(cfg == null ? void 0 : cfg.repo))) {
    toast("Sign in (\u22EF \u2192 \u{1F464} Account) to delete a pushed snapshot", 4e3);
    return;
  }
  if (!confirm("Delete the snapshot ".concat(path.split("/").pop().replace(/\.json$/, ""), "? Its likes, requests and comments record is removed for good (past gigs already uploaded keep theirs)."))) return;
  if (remote) {
    const headers = { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
    const url = "https://api.github.com/repos/".concat(cfg.owner, "/").concat(cfg.repo, "/contents/").concat(path);
    try {
      const g = await fetch("".concat(url, "?ref=").concat(encodeURIComponent(cfg.branch), "&_=").concat(Date.now()), { headers, cache: "no-store" });
      if (g.ok) {
        const sha = (await g.json()).sha;
        const r = await fetch(url, { method: "DELETE", headers, body: JSON.stringify({ message: "Delete live snapshot ".concat(path.split("/").pop(), " via Repertoire app"), sha, branch: cfg.branch, ...ghWho() }) });
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          throw new Error(e.message || "DELETE ".concat(r.status));
        }
      } else if (g.status !== 404) throw new Error("GET ".concat(g.status));
    } catch (e) {
      toast("Snapshot not deleted: " + e.message, 4500);
      return;
    }
    livePastFiles = livePastFiles.filter((p) => p !== path);
  }
  if (local) liveArchiveSave(liveArchiveQueue().filter((x) => x.file !== path));
  delete livePastData[path];
  if (livePastOpenFile === path) livePastOpenFile = null;
  renderLivePast();
  if (document.getElementById("pg-snap-select")) renderPgTab();
  toast("Snapshot deleted");
}
function livePastGet(path) {
  const it = liveArchiveQueue().find((x) => x.file === path);
  const d = it ? it.data : livePastData[path];
  return d && !d.error ? d : null;
}
function livePastLabel(path, d) {
  var _a2, _b2, _c2;
  const m = path.match(/(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)\.json$/);
  const dt = m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : new Date((d == null ? void 0 : d.savedAt) || Date.now());
  const place = ((_b2 = (_a2 = d == null ? void 0 : d.audience) == null ? void 0 : _a2.gig) == null ? void 0 : _b2.place) || ((_c2 = d == null ? void 0 : d.gig) == null ? void 0 : _c2.place) || "";
  return { dt, place, date: dt.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) };
}
function livePastSongIds(d) {
  var _a2;
  const seen = /* @__PURE__ */ new Set(), out = [];
  const add = (id) => {
    if (id && !seen.has(id) && db.songs.some((s) => s.id === id)) {
      seen.add(id);
      out.push(id);
    }
  };
  (((_a2 = d.audience) == null ? void 0 : _a2.played) || []).forEach((e) => add(e.songId));
  return out;
}
function livePastToSetlist(path) {
  const d = livePastGet(path);
  if (!d) return;
  const ids = livePastSongIds(d);
  if (!ids.length) {
    toast("No played songs in this snapshot");
    return;
  }
  const { date, place } = livePastLabel(path, d);
  let name = "Played ".concat(date).concat(place ? " \xB7 " + place : ""), base = name, n = 2;
  while (db.setlists.some((x) => x.name === name)) name = "".concat(base, " (").concat(n++, ")");
  db.setlists.push({ id: uid(), name, type: "generic", items: ids.map((id) => ({ type: "song", songId: id })) });
  activeSetId = db.setlists[db.setlists.length - 1].id;
  selectedItemIdx = null;
  save();
  renderSets();
  renderSetDetail();
  toast('Setlist "'.concat(name, '" made (').concat(ids.length, " songs) \u2014 it's in the Setlists tab"), 4e3);
}
function liveReqDupIds(reqs) {
  const seen = /* @__PURE__ */ new Set(), dup = [];
  Object.keys(reqs).sort().forEach((id) => {
    const r = reqs[id];
    if (!r || typeof r !== "object") return;
    const k = [r.at, r.songId || "", (r.text || "").trim(), (r.name || "").trim(), (r.msg || "").trim()].join("|");
    if (seen.has(k)) dup.push(id);
    else seen.add(k);
  });
  return dup;
}
async function liveDedupeReqs() {
  let read;
  try {
    read = fbObj(await fbReq("GET", "requests"));
  } catch (e) {
    toast("Couldn't read the requests: " + e.message, 4e3);
    return;
  }
  const dup = liveReqDupIds(read);
  if (!dup.length) {
    toast("No copies found");
    renderRequestsTab();
    return;
  }
  const by = {};
  dup.forEach((id) => {
    var _a2;
    const r = read[id];
    const t = r.songId ? ((_a2 = db.songs.find((s) => s.id === r.songId)) == null ? void 0 : _a2.title) || "Song" : "\u{1F4AC} " + (r.text || "").slice(0, 30);
    by[t] = (by[t] || 0) + 1;
  });
  const lines = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t, n]) => "".concat(t, ": ").concat(n)).join("\n");
  if (!confirm("Delete ".concat(dup.length, " exact cop").concat(dup.length === 1 ? "y" : "ies", " of requests (same time, song, name and message as one that stays)?\n\n").concat(lines))) return;
  try {
    await fbReq("PATCH", "requests", Object.fromEntries(dup.map((id) => [id, null])));
  } catch (e) {
    toast("Not deleted: " + e.message, 4500);
    return;
  }
  dup.forEach((id) => {
    delete liveReqs[id];
    liveSeen == null ? void 0 : liveSeen.delete(id);
    liveFresh.delete(id);
  });
  liveOnReqsChanged();
  renderRequestsTab();
  renderLive();
  toast("".concat(dup.length, " cop").concat(dup.length === 1 ? "y" : "ies", " deleted"));
}
async function livePastLoadReqs(path) {
  const d = livePastGet(path);
  if (!d) return;
  if (!liveSignedIn()) {
    toast("Sign in on the Live tab first");
    return;
  }
  const key = (at, r) => "".concat(at, "|").concat(r.songId || "", "|").concat(r.songId ? "" : (r.text || "").trim().toLowerCase(), "|").concat((r.name || "").trim().toLowerCase());
  try {
    Object.assign(liveReqs, fbObj(await fbReq("GET", "requests")));
  } catch (e) {
    toast("Couldn't read the requests: " + e.message, 4e3);
    return;
  }
  const have = new Set(liveReqList().map((r) => key(r.at || 0, r)));
  const items = [], skipped = { dup: 0, gone: 0 };
  (d.requests || []).forEach((r) => {
    const at = Date.parse(r.at) || 0;
    if (!r.songId && !(r.text || "").trim()) return;
    if (r.songId && !db.songs.some((s) => s.id === r.songId)) {
      skipped.gone++;
      return;
    }
    if (have.has(key(at, r))) {
      skipped.dup++;
      return;
    }
    have.add(key(at, r));
    const b = r.songId ? { songId: r.songId } : { text: String(r.text).trim().slice(0, 200) };
    if (r.name) b.name = String(r.name).slice(0, 40);
    if (r.msg) b.msg = String(r.msg).slice(0, 200);
    if (r.status === "played" || r.status === "dismissed") b.status = r.status;
    if (r.location) b.locNote = String(r.location).slice(0, 80);
    items.push({ at, b });
  });
  const extra = [skipped.dup && "".concat(skipped.dup, " already there"), skipped.gone && "".concat(skipped.gone, " for songs no longer in your list")].filter(Boolean).join(", ");
  if (!items.length) {
    toast("Nothing to load".concat(extra ? " \u2014 " + extra : ""), 4e3);
    return;
  }
  const { date } = livePastLabel(path, d);
  if (!confirm("Load ".concat(items.length, " request").concat(items.length === 1 ? "" : "s", " from the ").concat(date, " snapshot into the requests (Gigs tab)?\n\nThey're added to the requests already there \u2014 nothing is replaced or deleted.").concat(extra ? "\nSkipped: ".concat(extra, ".") : ""))) return;
  let n = 0, oldRules = false;
  liveMuteUntil = Date.now() + 15e3;
  try {
    for (const it of items) {
      let body = { ...it.b, at: it.at || Date.now() }, res;
      if (!oldRules) {
        try {
          res = await fbReq("POST", "requests", body);
        } catch (e) {
          oldRules = true;
        }
      }
      if (oldRules) {
        const { locNote, ...rest } = it.b;
        body = { ...rest, at: { ".sv": "timestamp" } };
        res = await fbReq("POST", "requests", body);
        body.at = Date.now();
      }
      if (res == null ? void 0 : res.name) liveReqs[res.name] = body;
      n++;
    }
  } catch (e) {
    toast("Stopped after ".concat(n, ": ").concat(e.message), 5e3);
  }
  liveMuteUntil = Date.now() + 5e3;
  if (liveSeen) Object.keys(liveReqs).forEach((id) => liveSeen.add(id));
  liveOnReqsChanged();
  if (n) toast("".concat(n, " request").concat(n === 1 ? "" : "s", " loaded into the requests (Gigs tab)").concat(oldRules ? " \u2014 with today's time and no location: paste the new Firebase rules to keep them" : ""), oldRules ? 6e3 : 3500);
}
async function livePastLoadLikes(path) {
  const d = livePastGet(path);
  if (!d) return;
  if (!liveSignedIn()) {
    toast("Sign in on the Live tab first");
    return;
  }
  let cur;
  try {
    cur = await fbReq("GET", "likes") || {};
  } catch (e) {
    toast("Couldn't read the likes: " + e.message, 4e3);
    return;
  }
  const stamp = (path.match(/(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)/) || []).slice(1).join("") || String(Date.parse(d.savedAt) || Date.now());
  const patch = {};
  let add = 0, songs = 0, gone = 0;
  (d.likes || []).forEach((l) => {
    const want = Math.min(+l.count || 0, 500);
    if (!want) return;
    if (!db.songs.some((s) => s.id === l.songId)) {
      gone++;
      return;
    }
    const k = fbKey(l.songId), have = cur[k] && typeof cur[k] === "object" ? cur[k] : {};
    let need = want - Object.keys(have).length;
    if (need <= 0) return;
    songs++;
    for (let i = 0; need > 0 && i < want + 500; i++) {
      const id = "snp".concat(stamp, "_").concat(String(i).padStart(3, "0"));
      if (have[id]) continue;
      patch["".concat(k, "/").concat(id)] = true;
      need--;
      add++;
    }
  });
  if (!add) {
    toast("Nothing to load \u2014 the live likes are already at the snapshot's counts".concat(gone ? " (".concat(gone, " song").concat(gone === 1 ? "" : "s", " no longer in your list)") : ""), 4500);
    return;
  }
  const { date } = livePastLabel(path, d);
  if (!confirm("Load ".concat(add, " like").concat(add === 1 ? "" : "s", " on ").concat(songs, " song").concat(songs === 1 ? "" : "s", " from the ").concat(date, " snapshot into the live likes?\n\nEach song is brought up to its count in the snapshot; songs already at or above it are left alone, and nothing is removed.").concat(gone ? "\nSkipped: ".concat(gone, " song").concat(gone === 1 ? "" : "s", " no longer in your list.") : ""))) return;
  try {
    await fbReq("PATCH", "likes", patch);
  } catch (e) {
    toast("Likes not loaded: " + e.message, 4500);
    return;
  }
  await liveLoadLikes();
  toast("".concat(add, " like").concat(add === 1 ? "" : "s", " loaded"));
}
function livePastPdf(path) {
  const d = livePastGet(path);
  if (!d) return;
  const { dt, place } = livePastLabel(path, d);
  const prof = getProfiles().find((p) => p.id === (d.profile || PROFILE));
  const title = "".concat((prof == null ? void 0 : prof.name) || d.profile || PROFILE, " \xB7 ").concat(dt.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
  pdfShareFlow(() => buildSnapshotPdf(d, title, place), pdfFileName("".concat(title).concat(place ? " " + place : "")));
}
function buildSnapshotPdf(d, title, place) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 46, bottom = H - 46;
  const clean = (t) => String(t != null ? t : "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").replace(/\s+/g, " ").trim();
  const tm = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  let y = M;
  const ensure = (h) => {
    if (y + h > bottom) {
      doc.addPage();
      y = M;
    }
  };
  const line = (txt, { size = 11, font = "times", style = "normal", color = 0, indent = 0, right = "" } = {}) => {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(color);
    const lines = doc.splitTextToSize(clean(txt), W - 2 * M - indent - (right ? 60 : 0));
    ensure(lines.length * size * 1.25 + 2);
    doc.text(lines, M + indent, y + size, { lineHeightFactor: 1.2 });
    if (right) doc.text(clean(right), W - M, y + size, { align: "right" });
    y += lines.length * size * 1.25 + 2;
  };
  const head = (t) => {
    y += 12;
    ensure(30);
    line(t.toUpperCase(), { size: 9, font: "helvetica", style: "bold" });
    doc.setLineWidth(0.6);
    doc.line(M, y, W - M, y);
    y += 6;
  };
  line(title, { size: 18, style: "bold" });
  const au = d.audience || {}, gig = au.gig || {};
  const sub = [place, gig.when && new Date(gig.when).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), au.setlist && "Setlist: " + au.setlist].filter(Boolean).join(" \xB7 ");
  if (sub) line(sub, { size: 11, color: 90 });
  y += 4;
  doc.setLineWidth(1.5);
  doc.line(M, y, W - M, y);
  y += 6;
  const played = au.played || [];
  if (played.length) {
    head("Played (".concat(played.length, ")"));
    played.forEach((e, i) => line("".concat(i + 1, ".  ").concat(e.title || "Unknown song"), { right: tm(e.at) }));
  }
  const likes = d.likes || [];
  if (likes.length) {
    head("Audience likes (".concat(likes.reduce((a, l) => a + (+l.count || 0), 0), ")"));
    likes.forEach((l) => line(l.title || "Unknown song", { right: "likes " + (+l.count || 0) }));
  }
  const reqs = d.requests || [];
  if (reqs.length) {
    head("Requests and comments (".concat(reqs.length, ")"));
    reqs.forEach((r) => {
      const what = r.songId ? r.title || "Unknown song" : '"' + (r.text || "") + '"';
      const st = r.status === "played" ? "played" : r.status === "dismissed" ? "dismissed" : "pending";
      line(what, { style: r.songId ? "bold" : "italic", right: tm(r.at) });
      line("".concat(r.name || "Anonymous", " \xB7 ").concat(st).concat(r.msg ? ' \xB7 "' + r.msg + '"' : ""), { size: 9, color: 110, indent: 12 });
    });
  }
  const v = au.visits;
  if (v) {
    head("Audience page");
    line("".concat(v.phones, " phones \xB7 ").concat(v.visits, " visits"));
  }
  if (!played.length && !likes.length && !reqs.length) {
    y += 10;
    line("Nothing recorded in this snapshot.", { color: 110 });
  }
  return doc;
}
const LIVE_ARCHIVE_KEY = "rep_req_archive_" + PROFILE + DATA_NS;
function liveArchiveQueue() {
  try {
    return JSON.parse(localStorage.getItem(LIVE_ARCHIVE_KEY) || "[]") || [];
  } catch {
    return [];
  }
}
function liveArchiveSave(q) {
  try {
    if (q.length) localStorage.setItem(LIVE_ARCHIVE_KEY, JSON.stringify(q));
    else localStorage.removeItem(LIVE_ARCHIVE_KEY);
  } catch {
  }
}
function liveSnapshotData() {
  const now = /* @__PURE__ */ new Date(), pad = (n) => String(n).padStart(2, "0");
  const stamp = "".concat(now.getFullYear(), "-").concat(pad(now.getMonth() + 1), "-").concat(pad(now.getDate()), "_").concat(pad(now.getHours()), "-").concat(pad(now.getMinutes()));
  const sl = db.setlists.find((x) => x.id === liveSetId());
  const gig = getLiveGig();
  const plain = (h) => h.replace(/<[^>]*>/g, "").trim();
  const title = (id) => {
    var _a2;
    return ((_a2 = db.songs.find((x) => x.id === id)) == null ? void 0 : _a2.title) || "";
  };
  const { cur, prevs } = liveNowSongs();
  const st = liveVisits ? liveVisitStats(liveLiveVisits) : null;
  const likes = liveLikeCounts();
  return {
    file: "live_snapshots/".concat(PROFILE, "/").concat(stamp, ".json"),
    data: {
      profile: PROFILE,
      savedAt: now.toISOString(),
      audience: {
        published: livePublished(),
        requestsOpen: liveInfo ? liveInfo.open === true : null,
        setlist: sl ? sl.name : "",
        songs: (livePubIds() || []).length,
        view: liveView(),
        gig: { place: gig.place || "", when: gig.when || "" },
        nowPlaying: cur ? cur.title || "" : "",
        earlier: prevs.map((x) => x.title || ""),
        played: getLiveNow().log.map((e) => ({ songId: e.id, title: title(e.id), at: new Date(e.at).toISOString() })),
        visits: st ? { phones: st.phones, visits: st.visits, today: st.today, lastHour: st.hour, last: st.last ? new Date(st.last).toISOString() : "" } : null
      },
      requests: liveReqList().slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map((r) => ({
        at: r.at ? new Date(r.at).toISOString() : "",
        ...r.songId ? { songId: r.songId, title: title(r.songId) } : { text: r.text || "" },
        name: r.name || "",
        ...r.msg ? { msg: r.msg } : {},
        status: r.status || "pending",
        location: plain(liveLocBadge(r))
      })),
      likes: Object.entries(likes).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ songId: id, title: title(id), count: n }))
    }
  };
}
let liveSnapBusy = false;
async function liveSnapshot() {
  if (liveSnapBusy) return;
  liveSnapBusy = true;
  try {
    liveVisitsBusy = false;
    await liveLoadVisits();
    await liveLoadLikes();
    const q = liveArchiveQueue();
    q.push(liveSnapshotData());
    liveArchiveSave(q);
    await liveArchiveFlush(true);
  } finally {
    liveSnapBusy = false;
  }
}
async function liveArchiveFlush(verbose) {
  const q = liveArchiveQueue();
  if (!q.length) return;
  const cfg = await ghReady();
  if (!(cfg == null ? void 0 : cfg.token) || !(cfg == null ? void 0 : cfg.owner) || !(cfg == null ? void 0 : cfg.repo)) {
    if (verbose) toast("Snapshot saved on this iPad \u2014 it goes to GitHub with the next \u21BB Sync once that is set up", 4500);
    return;
  }
  const headers = { "Authorization": "token ".concat(cfg.token), "Content-Type": "application/json", "Accept": "application/vnd.github.v3+json" };
  let sent = 0;
  while (q.length) {
    const it = q[0];
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(it.data, null, 2));
      let bin = "";
      bytes.forEach((b) => bin += String.fromCharCode(b));
      const url = "https://api.github.com/repos/".concat(cfg.owner, "/").concat(cfg.repo, "/contents/").concat(it.file);
      let sha;
      const g = await fetch("".concat(url, "?ref=").concat(encodeURIComponent(cfg.branch)), { headers });
      if (g.ok) sha = (await g.json()).sha;
      const body = { message: "Live snapshot ".concat(it.file.split("/").pop(), " via Repertoire app"), content: btoa(bin), branch: cfg.branch, ...ghWho() };
      if (sha) body.sha = sha;
      const r = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error(e.message || "PUT ".concat(r.status));
      }
    } catch (e) {
      liveArchiveSave(q);
      toast("Snapshot not pushed (kept on this iPad, retried later): " + e.message, 4500);
      return;
    }
    q.shift();
    sent++;
    liveArchiveSave(q);
  }
  if (sent) toast("Snapshot saved to GitHub".concat(sent > 1 ? " (".concat(sent, " snapshots)") : ""));
}
async function liveClearRequests() {
  if (!confirm("Clear all requests and the played list? Do this before each gig \u2014 the audience page's Played and Requested marks are emptied too. Likes stay (\u2764 Likes \u2192 Reset clears them).")) return;
  let read;
  try {
    await liveStateEnsure(true);
    read = fbObj(await fbReq("GET", "requests"));
  } catch (e) {
    toast("Clear cancelled \u2014 couldn't read the requests: " + liveStateErrMsg(e), 4500);
    return;
  }
  const round = Date.now();
  const upd = {};
  Object.keys(read).forEach((id) => {
    upd["requests/" + id] = null;
  });
  upd["state/reqRound"] = round;
  if (livePublished()) Object.assign(upd, { "info/played": null, "info/requested": null, "info/reqRound": round });
  try {
    await fbReq("PATCH", "", upd);
  } catch (e) {
    toast("Clear failed: " + e.message, 4500);
    return;
  }
  Object.keys(read).forEach((id) => {
    delete liveReqs[id];
    liveSeen == null ? void 0 : liveSeen.delete(id);
    liveFresh.delete(id);
  });
  liveBoardLast = null;
  liveSyncBoard();
  if (liveInfo) {
    delete liveInfo.played;
    delete liveInfo.requested;
    if (livePublished()) liveInfo.reqRound = round;
  }
  await liveStateRefresh();
  renderLiveBadge();
  renderLive();
  toast("Requests cleared");
}
function livePubSong(s, o) {
  return { id: s.id, k: fbKey(s.id), t: s.title || "", a: tagList(s.artist).join(", "), g: songTagList(s), o };
}
async function liveEnsurePublished(songId) {
  const ids = livePubIds(), s = db.songs.find((x) => x.id === songId);
  if (!ids || ids.includes(songId) || !s) return;
  await fbReq("PUT", "songs/" + fbKey(s.id), livePubSong(s, ids.length));
  await fbReq("PATCH", "info", { songsV: Date.now() });
  setLivePub([...ids, songId]);
}
async function liveSetPlayed(songId, on) {
  const k = fbKey(songId);
  if (on) await liveEnsurePublished(songId).catch(() => {
  });
  await fbReq("PATCH", "info/played", { [k]: on ? Date.now() : null });
  if (liveInfo) {
    liveInfo.played = liveInfo.played || {};
    if (on) liveInfo.played[k] = Date.now();
    else delete liveInfo.played[k];
  }
  if (on) {
    const pend = liveReqList().filter((r) => r.songId === songId && !r.status);
    if (pend.length) await fbReq("PATCH", "requests", Object.fromEntries(pend.map((r) => ["".concat(r.id, "/status"), "played"])));
  }
  liveEndRefresh();
  liveSyncEta();
  renderLiveLists();
}
async function liveToggleSongPlayed(songId) {
  var _a2;
  const on = !((_a2 = liveInfo == null ? void 0 : liveInfo.played) == null ? void 0 : _a2[fbKey(songId)]);
  try {
    await liveSetPlayed(songId, on);
  } catch (e) {
    toast("Failed: " + e.message);
  }
}
async function liveMarkReq(id, status) {
  var _a2;
  const r = liveReqs[id];
  if (!r) return;
  liveFresh.delete(id);
  try {
    if (status === "played" && r.songId) await liveSetPlayed(r.songId, true);
    else {
      await fbReq("PATCH", "requests/".concat(encodeURIComponent(id)), { status: status || null });
      if (!status && r.status === "played" && r.songId && ((_a2 = liveInfo == null ? void 0 : liveInfo.played) == null ? void 0 : _a2[fbKey(r.songId)])) await liveSetPlayed(r.songId, false);
    }
  } catch (e) {
    toast("Failed: " + e.message);
  }
}
async function liveDeleteReq(id) {
  var _a2;
  const r = liveReqs[id];
  if (!r) return;
  const what = r.text ? '"'.concat(r.text, '"') : '"'.concat(((_a2 = db.songs.find((x) => x.id === r.songId)) == null ? void 0 : _a2.title) || "this song", '"');
  if (!confirm("Delete ".concat(r.songId ? "the request for " : "").concat(what).concat(r.name ? " from " + r.name : "", "? This can't be undone."))) return;
  try {
    await fbReq("DELETE", "requests/".concat(encodeURIComponent(id)));
  } catch (e) {
    toast("Delete failed: " + e.message);
    return;
  }
  liveFresh.delete(id);
  if (liveReqs[id]) {
    delete liveReqs[id];
    liveOnReqsChanged();
  }
  toast("Request deleted");
}
async function liveMarkReqGroup(gi, status) {
  var _a2;
  const g = liveReqGroupsShown[gi];
  if (!g) return;
  const unplay = !status && g.reqs.some((r) => r.status === "played") && g.reqs[0].songId;
  try {
    for (const r of g.reqs) {
      liveFresh.delete(r.id);
      if (liveReqs[r.id]) await fbReq("PATCH", "requests/".concat(encodeURIComponent(r.id)), { status: status || null });
    }
    if (unplay && ((_a2 = liveInfo == null ? void 0 : liveInfo.played) == null ? void 0 : _a2[fbKey(g.reqs[0].songId)])) await liveSetPlayed(g.reqs[0].songId, false);
  } catch (e) {
    toast("Failed: " + e.message);
  }
}
async function liveDeleteReqGroup(gi) {
  var _a2;
  const g = liveReqGroupsShown[gi];
  if (!g) return;
  const r0 = g.reqs[0];
  const what = r0.text ? '"'.concat(r0.text, '"') : ((_a2 = db.songs.find((x) => x.id === r0.songId)) == null ? void 0 : _a2.title) || "this song";
  if (!confirm("Delete all ".concat(g.reqs.length, " requests for ").concat(what, "? This can't be undone."))) return;
  let n = 0;
  for (const r of g.reqs) {
    try {
      await fbReq("DELETE", "requests/".concat(encodeURIComponent(r.id)));
      n++;
    } catch (e) {
      toast("Delete failed: " + e.message);
      break;
    }
    liveFresh.delete(r.id);
    delete liveReqs[r.id];
  }
  liveOnReqsChanged();
  if (n) toast("".concat(n, " request").concat(n > 1 ? "s" : "", " deleted"));
}
function liveAutoPlayed(id) {
  var _a2;
  if (!liveSignedIn()) return;
  const ids = livePubIds();
  if (!ids || ((_a2 = liveInfo == null ? void 0 : liveInfo.played) == null ? void 0 : _a2[fbKey(id)]) || !db.songs.some((s) => s.id === id)) return;
  liveSetPlayed(id, true).catch((e) => toast("Couldn't mark it played: " + e.message, 4500));
}
function liveEndSongs() {
  const seen = /* @__PURE__ */ new Set(), out = [];
  const played = (liveInfo == null ? void 0 : liveInfo.played) || {}, anyPlayed = Object.keys(played).length > 0;
  const add = (id) => {
    const s = db.songs.find((x) => x.id === id);
    if (s && !seen.has(id) && (!anyPlayed || played[fbKey(id)])) {
      seen.add(id);
      out.push(s);
    }
  };
  getLiveNow().log.forEach((e) => add(e.id));
  Object.entries(played).sort((a, b) => a[1] - b[1]).forEach(([k]) => {
    const s = db.songs.find((x) => fbKey(x.id) === k);
    if (s) add(s.id);
  });
  return out;
}
async function liveSongDeleted(id) {
  var _a2;
  if (!liveSignedIn() || !livePublished()) return;
  const k = fbKey(id);
  try {
    if ((_a2 = liveInfo == null ? void 0 : liveInfo.played) == null ? void 0 : _a2[k]) {
      await fbReq("PATCH", "info/played", { [k]: null });
      delete liveInfo.played[k];
    }
    const ids = livePubIds();
    if (ids.includes(id)) {
      const keep = ids.filter((x) => x !== id).map((x) => db.songs.find((s) => s.id === x)).filter(Boolean);
      await fbReq("DELETE", "songs/" + k);
      await fbReq("PATCH", "info", { songsV: Date.now() });
      setLivePub(keep.map((s) => s.id));
    }
    await liveEndRefresh();
  } catch (e) {
    toast("Audience page not updated: " + e.message, 4500);
  }
  renderLiveLists();
}
async function liveEndRefresh() {
  if (!(liveInfo == null ? void 0 : liveInfo.end) || !livePublished()) return;
  const songs = liveEndSongs().map((s) => ({ id: s.id, k: fbKey(s.id), t: s.title || "" }));
  if (JSON.stringify(songs) === JSON.stringify(liveInfo.end.songs || [])) return;
  try {
    await fbReq("PUT", "info/end/songs", songs);
    liveInfo.end.songs = songs;
  } catch {
  }
}
async function liveSetEnd(on, quiet) {
  if (!liveSignedIn() || !livePublished()) {
    if (!quiet) toast("Publish the audience page first");
    return;
  }
  let end = null;
  if (on) {
    const songs = liveEndSongs();
    end = { at: Date.now(), songs: songs.map((s) => ({ id: s.id, k: fbKey(s.id), t: s.title || "" })) };
  }
  const open = on ? false : !!liveRec;
  try {
    await fbReq("PATCH", "info", { end, open, updatedAt: Date.now() });
  } catch (e) {
    if (!quiet) toast("Failed: " + e.message, 4500);
    return;
  }
  if (liveInfo) {
    if (end) liveInfo.end = end;
    else delete liveInfo.end;
    liveInfo.open = open;
  }
  renderLive();
  if (!quiet) toast(on ? "\u{1F319} Fine serata on \u2014 ".concat(end.songs.length, " song").concat(end.songs.length === 1 ? "" : "s", " listed for hearts") : "Fine serata off \u2014 the normal audience page is back");
}
function getLiveNow() {
  try {
    const v = JSON.parse(localStorage.getItem(LIVE_NOW_KEY) || "null");
    if (v && Array.isArray(v.hist)) return { on: !!liveRec, open: !!v.open, hist: v.hist, log: Array.isArray(v.log) ? v.log : [] };
  } catch {
  }
  return { on: !!liveRec, open: false, hist: [], log: [] };
}
function saveLiveNow(v) {
  localStorage.setItem(LIVE_NOW_KEY, JSON.stringify({ open: v.open, hist: v.hist, log: v.log || [] }));
}
function liveNowSongs() {
  const v = getLiveNow(), song = (id) => db.songs.find((s) => s.id === id) || null;
  const list = v.hist.map(song).filter(Boolean).slice(0, 4);
  return v.open && list.length && list[0].id === v.hist[0] ? { cur: list[0], prevs: list.slice(1) } : { cur: null, prevs: list.slice(0, 3) };
}
function liveNowPayload() {
  if (!getLiveNow().on) return null;
  const { cur, prevs } = liveNowSongs();
  const one = (s) => s ? { id: s.id, k: fbKey(s.id), t: s.title || "" } : null;
  return cur || prevs.length ? { cur: one(cur), prevs: prevs.map(one), prev: one(prevs[0]), at: Date.now() } : null;
}
let liveNowLast = null;
async function liveNowPush() {
  renderLiveNow();
  if (!livePublished()) renderLiveLists();
  if (!liveSignedIn()) {
    if (liveRec) toast("Now playing not sent: signed out of Firebase (Live tab)", 4e3);
    return;
  }
  if (!livePublished()) return;
  const now = liveNowPayload();
  const sig = JSON.stringify(now && { cur: now.cur, prevs: now.prevs });
  if (sig === liveNowLast) return;
  try {
    await fbReq("PUT", "info/now", now);
    liveNowLast = sig;
    if (liveInfo) liveInfo.now = now;
  } catch (e) {
    toast("Now playing not sent: " + e.message, 4500);
  }
}
function liveNowOpen(id) {
  var _a2;
  const v = getLiveNow();
  v.hist = [id, ...v.hist.filter((x) => x !== id)].slice(0, 4);
  v.open = true;
  if (((_a2 = v.log[v.log.length - 1]) == null ? void 0 : _a2.id) !== id) v.log.push({ id, at: Date.now() });
  saveLiveNow(v);
  liveNowPush();
  liveSyncEta();
  if (liveSignedIn() && livePublished()) liveEnsurePublished(id).catch(() => {
  });
}
function liveNowClose(id) {
  const v = getLiveNow();
  if (v.hist[0] !== id || !v.open) return;
  v.open = false;
  saveLiveNow(v);
  liveNowPush();
}
function liveNowStopped() {
  const v = getLiveNow();
  v.open = false;
  saveLiveNow(v);
  liveNowLast = void 0;
  liveNowPush();
  renderLiveRec();
}
function liveNowClear() {
  if (!confirm("Clear the Now playing list and its full history? The audience page stops showing these songs.")) return;
  const v = getLiveNow();
  v.hist = [];
  v.log = [];
  v.open = false;
  saveLiveNow(v);
  liveNowPush();
  toast("Now playing cleared");
}
function renderLiveNow() {
  const el = document.getElementById("live-now");
  if (!el) return;
  const v = getLiveNow(), { cur, prevs } = liveNowSongs();
  const t = (s) => s ? "<b>".concat(esc(s.title), "</b>") : "\u2014";
  const what = cur || prevs.length ? "".concat(t(cur), " \xB7 before: ").concat(prevs.length ? prevs.map(t).join(", ") : "\u2014") : v.on ? "open a song in the chord reader" : "";
  const kind = liveRec ? LIVE_KINDS[liveRec.kind] || "Gig" : "";
  const where = !v.on ? " <i>(not started \u2014 opening a song changes nothing)</i>" : '<b class="live-now-rec">\u25CF LIVE \xB7 '.concat(esc(kind), "</b>") + (!livePublished() ? " <i>(shown once published)</i>" : "");
  const sum = document.getElementById("live-now-sum");
  if (sum) sum.textContent = !v.on ? "\xB7 not started" : "\xB7 LIVE" + (cur ? " \xB7 " + cur.title : "");
  el.innerHTML = "<span>".concat(where ? where.trim() + " " : "").concat(what, '</span><span class="live-visits-btns">\n    <button class="btn btn-').concat(v.on ? "secondary" : "primary", ' btn-sm" onclick="liveRecButton()" title="').concat(v.on ? "End the live: save the songs as a live setlist and push; Now playing disappears from the audience page" : "Start a live: songs you open in the chord reader are shown in Now playing, marked played on close, and saved as a setlist on Stop", '">').concat(v.on ? "\u25A0 Stop" : "\u25CF Start", '</button>\n    <button class="btn btn-secondary btn-sm" onclick="liveNowClear()" title="Forget the current and earlier songs">Clear</button></span>');
}
let liveLikes = null, liveLikesErr = "";
async function liveLoadLikes() {
  if (!liveSignedIn()) return;
  try {
    liveLikes = await fbReq("GET", "likes") || {};
    liveLikesErr = "";
  } catch (e) {
    liveLikesErr = /permission/i.test(e.message) ? "rules" : "error";
  }
  renderLiveLikes();
  renderLiveLists();
}
function liveLikeCounts() {
  const byKey = {};
  Object.entries(liveLikes || {}).forEach(([k, v]) => {
    const n = v && typeof v === "object" ? Object.keys(v).length : 0;
    if (n) byKey[k] = n;
  });
  const out = {};
  db.songs.forEach((s) => {
    const n = byKey[fbKey(s.id)];
    if (n) out[s.id] = n;
  });
  return out;
}
function renderLiveLikes() {
  const el = document.getElementById("live-likes");
  if (!el) return;
  let txt, rows = "", sum = "";
  if (liveLikesErr === "rules") txt = "Likes aren't counted yet \u2014 paste the new Firebase rules (setup guide, step 3)";
  else if (liveLikes === null) txt = liveLikesErr ? "Couldn't load" : "Loading\u2026";
  else {
    const counts = liveLikeCounts();
    const list = Object.keys(counts).map((id) => db.songs.find((s) => s.id === id)).filter(Boolean).sort((a, b) => counts[b.id] - counts[a.id] || (a.title || "").localeCompare(b.title || ""));
    const total = list.reduce((a, s) => a + counts[s.id], 0);
    txt = total ? "<b>".concat(total, "</b> like").concat(total === 1 ? "" : "s", " on <b>").concat(list.length, "</b> song").concat(list.length === 1 ? "" : "s") : "No likes yet";
    sum = total ? "\xB7 ".concat(total) : "";
    rows = list.map((s) => '<div class="live-like-row"><span>'.concat(esc(s.title), '</span><span class="live-likes">\u2764 ').concat(counts[s.id], "</span></div>")).join("");
  }
  const sumEl = document.getElementById("live-likes-sum");
  if (sumEl) sumEl.textContent = sum;
  el.innerHTML = '<div class="live-venue live-visits"><span>'.concat(txt, '</span><span class="live-visits-btns">\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="liveLoadLikes()" title="Refresh">\u21BB</button>\n    <button class="btn btn-secondary btn-sm" onclick="liveResetLikes()" title="Set every song\'s likes back to zero">Reset</button></span></div>').concat(rows);
}
async function liveResetLikes() {
  if (!confirm("Reset all likes to zero? The hearts on the audience phones are emptied too.")) return;
  let read;
  try {
    await liveStateEnsure(true);
    read = fbObj(await fbReq("GET", "likes"));
  } catch (e) {
    toast("Reset cancelled \u2014 couldn't read the likes: " + liveStateErrMsg(e), 4500);
    return;
  }
  const round = Date.now();
  const upd = {};
  Object.entries(read).forEach(([k, v]) => {
    const phones = Object.keys(fbObj(v));
    if (phones.length) phones.forEach((ph) => {
      upd["likes/".concat(k, "/").concat(ph)] = null;
    });
    else upd["likes/" + k] = null;
  });
  upd["state/likeRound"] = round;
  if (livePublished()) upd["info/likeRound"] = round;
  try {
    await fbReq("PATCH", "", upd);
  } catch (e) {
    toast("Reset failed: " + e.message, 4500);
    return;
  }
  if (liveInfo && livePublished()) liveInfo.likeRound = round;
  await liveStateRefresh();
  await liveLoadLikes();
  toast("Likes reset");
}
const LIVE_PAST_IMG_MAX = 600, LIVE_PAST_IMG_BYTES = 12e4, LIVE_PAST_MS = 12e4;
let livePgGeneral = null, livePgGeneralErr = "";
let livePg = null, livePgLikes = null, livePgNotes = null, livePgErr = "", livePgAt = 0, livePgBusy = false;
const livePgOpen = /* @__PURE__ */ new Set();
function livePgYmd(d) {
  const p = (n) => String(n).padStart(2, "0");
  return "".concat(d.getFullYear(), "-").concat(p(d.getMonth() + 1), "-").concat(p(d.getDate()));
}
function livePgDateLabel(at) {
  const d = new Date(at);
  return d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", ...d.getFullYear() !== (/* @__PURE__ */ new Date()).getFullYear() ? { year: "numeric" } : {} });
}
async function livePgLoad() {
  if (!liveSignedIn() || livePgBusy) return;
  livePgBusy = true;
  livePgAt = Date.now();
  try {
    livePg = await fbReq("GET", "past") || {};
    livePgErr = "";
    try {
      livePgLikes = await fbReq("GET", "pastLikes") || {};
    } catch (e) {
      livePgErr = /permission/i.test(e.message) ? "rules" : "error";
    }
    if (liveCanRun() !== false) try {
      livePgNotes = await fbReq("GET", "pastNotes") || {};
    } catch (e) {
      livePgErr = /permission/i.test(e.message) ? "rules" : "error";
    }
  } catch (e) {
    livePgErr = /permission/i.test(e.message) ? "rules" : "error";
  }
  if (liveCanRun() !== false) try {
    livePgGeneral = await fbReq("GET", "notes") || {};
    livePgGeneralErr = "";
  } catch (e) {
    livePgGeneralErr = /permission/i.test(e.message) ? "rules" : "error";
  }
  livePgBusy = false;
  renderLivePg();
  renderLiveOpensNote();
}
function livePgLikeCount(likes, k) {
  var _a2;
  const n = (_a2 = likes == null ? void 0 : likes._night) == null ? void 0 : _a2[k];
  return Object.keys((likes == null ? void 0 : likes[k]) || {}).length + (typeof n === "number" ? n : 0);
}
let pgeId = null, pgeOld = null;
function pgeSnapOptions() {
  const local = liveArchiveQueue().map((it) => it.file);
  return [.../* @__PURE__ */ new Set([...local, ...livePastFiles || []])].sort().reverse().map((p) => {
    const l = livePastLabel(p, livePastGet(p));
    return { p, label: "".concat(l.dt.toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })).concat(l.place ? " \xB7 " + l.place : "").concat(local.includes(p) ? " \xB7 not pushed yet" : "") };
  });
}
function pgeSetOptions() {
  const live = db.setlists.filter((sl) => sl.type === "live").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const gen = db.setlists.filter((sl) => sl.type !== "live").sort((a, b) => a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
  return [...live, ...gen];
}
async function livePgEditOpen(id, prefill = {}) {
  if (!liveSignedIn()) {
    toast("Sign in first (\u22EF \u2192 \u{1F464} Account)", 3500);
    return;
  }
  try {
    if (!livePg) livePg = await fbReq("GET", "past") || {};
  } catch (e) {
    toast("Couldn't load past gigs: " + e.message + (/permission/i.test(e.message) ? " \u2014 paste the new Firebase rules (setup guide, step 3)" : ""), 6e3);
    return;
  }
  if (liveLikes === null) await liveLoadLikes();
  pgeId = id && livePg[id] ? id : null;
  pgeOld = pgeId ? livePg[pgeId] : null;
  const g = pgeOld, $ = (x) => document.getElementById(x);
  $("pge-title").textContent = g ? "Edit past gig \u2014 ".concat(livePgDateLabel(g.at)) : "New past gig";
  $("pge-save").textContent = g ? "\u21BB Re-upload" : "\u2B06 Upload";
  const sets = pgeSetOptions(), snaps = pgeSnapOptions();
  const att = (g == null ? void 0 : g.setlist) && db.setlists.find((x) => x.id === g.setlist);
  $("pge-set").innerHTML = (att ? "" : '<option value="">Choose a setlist\u2026</option>') + sets.map((sl) => '<option value="'.concat(sl.id, '">').concat(esc(sl.date ? formatSetDate(sl.date) + " \xB7 " : "")).concat(esc(sl.type === "live" ? liveKindLabel(sl) + " \xB7 " : "")).concat(esc(sl.name), "</option>")).join("");
  $("pge-set").value = att ? att.id : "";
  $("pge-name").value = (g == null ? void 0 : g.name) || "";
  $("pge-name").dataset.auto = !(g == null ? void 0 : g.name) || g.nameAuto || att && g.name === att.name ? "1" : "";
  $("pge-date").value = g ? livePgYmd(new Date(g.at)) : "";
  $("pge-hide").checked = !!(g == null ? void 0 : g.hideSongs);
  const used = new Set((g == null ? void 0 : g.sources) || []);
  $("pge-snap").innerHTML = snaps.length ? snaps.map((s) => '<option value="'.concat(esc(s.p), '">').concat(esc(s.label)).concat(used.has("snap:" + s.p) ? " (already added)" : "", "</option>")).join("") : '<option value="">No snapshots</option>';
  $("pge-add-snap").checked = false;
  $("pge-add-snap").disabled = !snaps.length;
  const lk = Object.values(liveLikeCountsOwn()).reduce((a, n) => a + n, 0), rq = Object.values(liveReqCountsOwn()).reduce((a, n) => a + n, 0);
  const liveKey = "live:".concat(liveLikeRound(), ":").concat(liveReqRound());
  const cm = liveReqList().filter((r) => r.songId ? r.msg : r.text).length;
  $("pge-live-label").textContent = $("pge-live-label-off").textContent = used.has(liveKey) ? "Live likes, requests and comments now (already added)" : "Live likes, requests and comments now (\u2764 ".concat(lk, " \xB7 \u{1F64B} ").concat(rq).concat(cm ? " \xB7 \u{1F4AC} " + cm : "", ")");
  $("pge-add-live").checked = false;
  $("pge-add-live").disabled = !lk && !rq && !cm || used.has(liveKey);
  $("pge-use-img").checked = true;
  pgeSetChanged(true);
  if (!g && prefill.set && db.setlists.some((x) => x.id === prefill.set)) {
    $("pge-set").value = prefill.set;
    pgeSetChanged();
  }
  if (prefill.snap && snaps.some((x) => x.p === prefill.snap)) {
    $("pge-snap").value = prefill.snap;
    $("pge-add-snap").checked = true;
  }
  openModal("pg-edit-modal");
  if (livePastFiles === null && !livePastFetching) {
    livePastFetching = true;
    livePastFetchList().finally(() => {
      livePastFetching = false;
    });
  }
}
function livePgSetSig(sl, withName, withImg) {
  return JSON.stringify([liveSetSongs(sl).map((s) => s.id), withName ? sl.name : "", withImg && sl.img ? "img" : ""]);
}
function livePgSetChanged(g, sl) {
  if (!g.setSig) return false;
  let old = g.setSig;
  try {
    const o = JSON.parse(old);
    o[2] = o[2] ? "img" : "";
    old = JSON.stringify(o);
  } catch {
  }
  return livePgSetSig(sl, g.nameAuto, g.setImg) !== old;
}
function pgeSetChanged(init) {
  const $ = (x) => document.getElementById(x), sl = db.setlists.find((x) => x.id === $("pge-set").value);
  $("pge-img-row").style.display = (sl == null ? void 0 : sl.img) ? "" : "none";
  if (sl && $("pge-name").dataset.auto) $("pge-name").value = sl.name;
  if (init || !sl) return;
  if (sl.date) $("pge-date").value = sl.date;
}
async function livePgEditSave() {
  const $ = (x) => document.getElementById(x);
  const date = $("pge-date").value, name = $("pge-name").value.trim().slice(0, 80);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    toast("Pick a date");
    return;
  }
  const hide = $("pge-hide").checked, old = pgeOld;
  const sl = db.setlists.find((x) => x.id === $("pge-set").value);
  if (!sl) {
    toast("Pick its setlist");
    return;
  }
  const songs = liveSetSongs(sl).map((s) => ({ id: s.id, k: fbKey(s.id), t: s.title || "" }));
  if (!hide && !songs.length && !confirm("That setlist has no songs. Save the past gig anyway (only name, date and image show)?")) return;
  const addSnap = $("pge-add-snap").checked && $("pge-snap").value, addLive = $("pge-add-live").checked;
  const sources = [...(old == null ? void 0 : old.sources) || []];
  if (addSnap && sources.includes("snap:" + addSnap) && !confirm("That snapshot was already added to this gig. Add its likes, requests and comments again?")) return;
  closeModal("pg-edit-modal");
  let id = pgeId;
  if (!id) {
    id = date;
    for (let n = 2; livePg[id]; n++) id = "".concat(date, "-").concat(n);
  }
  const oldDate = old ? livePgYmd(new Date(old.at)) : "";
  const at = old && oldDate === date ? old.at : (/* @__PURE__ */ new Date(date + "T21:00")).getTime();
  try {
    let posterV = (old == null ? void 0 : old.posterV) || null;
    const useImg = !!(sl.img && $("pge-use-img").checked);
    if (useImg) {
      const small = await liveShrinkImage(sl.img, LIVE_PAST_IMG_MAX, LIVE_PAST_IMG_BYTES);
      posterV = Date.now();
      await fbReq("PUT", "pastPoster/" + id, { img: small, at: posterV });
    }
    const addL = {}, addR = {}, notes = [];
    let likesRound = old == null ? void 0 : old.likesRound, reqRound = old == null ? void 0 : old.reqRound;
    const sum = (into, from) => Object.entries(from).forEach(([k, n]) => {
      if (n > 0) into[k] = (into[k] || 0) + n;
    });
    if (addSnap) {
      await livePastLoad(addSnap);
      const d = livePastGet(addSnap);
      if (d) {
        const g = livePgSnapGig(addSnap, d), saved = d.savedAt ? new Date(d.savedAt).getTime() : 0;
        sum(addL, g.likes);
        sum(addR, g.reqs);
        notes.push(...g.notes);
        if (saved >= liveLikeRound()) likesRound = liveLikeRound();
        else if (likesRound === void 0) likesRound = songTallyRoundAt("likes", saved);
        if (saved >= liveReqRound()) reqRound = liveReqRound();
        else if (reqRound === void 0) reqRound = songTallyRoundAt("reqs", saved);
        if (!sources.includes("snap:" + addSnap)) sources.push("snap:" + addSnap);
      }
    }
    if (addLive) {
      sum(addL, liveLikeCountsOwn());
      sum(addR, liveReqCountsOwn());
      const have = new Set(notes.map((n) => n.at + "|" + n.text));
      liveReqList().forEach((r) => {
        var _a2;
        const title = r.songId ? ((_a2 = db.songs.find((x) => x.id === r.songId)) == null ? void 0 : _a2.title) || "Song" : "";
        const txt = (r.songId ? r.msg ? "".concat(title, ": ").concat(r.msg) : "" : r.text || "").trim().slice(0, 200);
        const at2 = +r.at || Date.now();
        if (txt && !have.has(at2 + "|" + txt)) {
          have.add(at2 + "|" + txt);
          notes.push({ text: txt, ...r.name ? { name: String(r.name).slice(0, 40) } : {}, at: at2 });
        }
      });
      likesRound = liveLikeRound();
      reqRound = liveReqRound();
      sources.push("live:".concat(likesRound, ":").concat(reqRound));
    }
    const prof = getProfiles().find((p) => p.id === PROFILE);
    const entry = {
      at,
      band: (prof == null ? void 0 : prof.name) || PROFILE,
      songs,
      posterV,
      ...name ? { name } : {},
      ...name && $("pge-name").dataset.auto && name === sl.name ? { nameAuto: true } : {},
      setlist: sl.id,
      setSig: livePgSetSig(sl, !!(name && $("pge-name").dataset.auto && name === sl.name), useImg),
      ...useImg ? { setImg: true } : {},
      ...hide ? { hideSongs: true } : {},
      ...sl.type === "live" && liveKindOf(sl) === "showcase" ? { kind: "showcase" } : {},
      ...sources.length ? { sources } : {},
      ...likesRound !== void 0 ? { likesRound } : {},
      ...reqRound !== void 0 ? { reqRound } : {}
    };
    await fbReq("PUT", "past/" + id, entry);
    livePg = { ...livePg || {}, [id]: entry };
    const end = liveInfo == null ? void 0 : liveInfo.end;
    if (end && livePublished() && (addLive || Math.abs(at - (+end.at || 0)) < 36 * 36e5)) {
      try {
        await fbReq("PATCH", "info/end", { pastId: id });
        end.pastId = id;
      } catch {
      }
    }
    const mergeInto = async (node, add) => {
      if (!Object.keys(add).length) return;
      const cur = await fbReq("GET", "pastLikes/".concat(id, "/").concat(node)) || {};
      Object.entries(add).forEach(([sid, n]) => {
        const k = fbKey(sid);
        cur[k] = (+cur[k] || 0) + n;
      });
      await fbReq("PUT", "pastLikes/".concat(id, "/").concat(node), cur);
      livePgLikes = { ...livePgLikes || {}, [id]: { ...(livePgLikes == null ? void 0 : livePgLikes[id]) || {}, [node]: cur } };
    };
    await mergeInto("_night", addL);
    await mergeInto("_req", addR);
    for (const n of notes) await fbReq("POST", "pastNotes/".concat(id), n);
    if (notes.length) await livePgLoad();
    const extra = [Object.keys(addL).length && "likes", Object.keys(addR).length && "requests", notes.length && "".concat(notes.length, " comment").concat(notes.length === 1 ? "" : "s")].filter(Boolean);
    toast("".concat(old ? "Past gig updated" : "Past gig created").concat(extra.length ? " \u2014 added " + extra.join(", ") : ""), 3500);
  } catch (e) {
    toast("Save failed: " + e.message + (/permission/i.test(e.message) ? " \u2014 paste the new Firebase rules (setup guide, step 3)" : ""), 6e3);
    return;
  }
  renderLivePg();
  renderPgTab();
  if (activeSetId) renderSetDetail();
}
function livePgReupload(id) {
  const g = livePg == null ? void 0 : livePg[id];
  if (g) livePgEditOpen(id);
}
async function livePgDelete(id) {
  const g = livePg == null ? void 0 : livePg[id];
  if (!g || !confirm("Remove the past gig of ".concat(livePgDateLabel(g.at)).concat(g.name ? " (" + g.name + ")" : "", " from the audience page? Its likes and comments are deleted too."))) return;
  try {
    await fbReq("DELETE", "past/" + id);
    await fbReq("DELETE", "pastPoster/" + id).catch(() => {
    });
    await fbReq("DELETE", "pastLikes/" + id).catch(() => {
    });
    await fbReq("DELETE", "pastNotes/" + id).catch(() => {
    });
  } catch (e) {
    toast("Remove failed: " + e.message, 4500);
    return;
  }
  delete livePg[id];
  if (livePgLikes) delete livePgLikes[id];
  if (livePgNotes) delete livePgNotes[id];
  toast("Past gig removed");
  renderLivePg();
  renderSetDetail();
}
function renderPgTab() {
  const root = document.getElementById("pastgigs-root");
  if (!root) return;
  if (!liveSignedIn()) {
    root.innerHTML = '<div class="empty" style="padding:40px 10px">Set up and sign in on the <a href="#" onclick="event.preventDefault();document.querySelector(\'.tab-btn[data-tab=live]\').click()">Live</a> tab to manage past gigs</div>';
    return;
  }
  if (!liveCanRun()) {
    root.innerHTML = liveRoleNote("Past gigs");
    return;
  }
  root.innerHTML = liveGigControlsHtml().replace('<div class="live-gig-boxes">', '<div class="gig-cols"><div class="gig-left"><section class="live-col" id="gig-requests"></section>' + liveBox("likes", '\u2764 Likes <span class="live-box-sum" id="live-likes-sum"></span>', '<div id="live-likes"></div>', false) + '</div><section class="live-col"><div class="live-gig-boxes">') + liveBox("pg", '\u{1F5C2} Past gigs on the audience page <span class="live-box-sum" id="live-pg-sum"></span>', '<div class="live-bar pg-bar">\n      <button class="btn btn-primary btn-sm" onclick="livePgEditOpen(null)" title="Make a past gig from a setlist (its songs, name and image), and add likes, requests and comments from a \u{1F4F8} snapshot or the live">+ New past gig</button>\n      <span class="live-status">\u270E on a gig edits it \u2014 setlist, name, date, or add likes, requests and comments from a snapshot or tonight</span>\n    </div>\n    <div class="live-venue live-visits" id="pg-visits"></div>\n    <div class="pg-list"><div id="live-pg"></div></div>', false) + "</section></div>";
  liveGigControlsRender();
  renderRequestsTab();
  renderLivePg();
  renderPgVisits();
  if (Date.now() - liveVisitsAt > LIVE_VISITS_MS) liveLoadVisits();
  if (Date.now() - livePgAt > LIVE_PAST_MS) livePgLoad();
  if (livePastFiles === null && !livePastFetching) {
    livePastFetching = true;
    livePastFetchList().finally(() => {
      livePastFetching = false;
    });
  }
}
let livePastFetching = false;
function livePgSnapGig(path, d) {
  var _a2, _b2, _c2, _d;
  const gw = ((_b2 = (_a2 = d.audience) == null ? void 0 : _a2.gig) == null ? void 0 : _b2.when) ? new Date(d.audience.gig.when) : null;
  let dt = gw && !isNaN(gw) ? gw : livePastLabel(path, d).dt;
  if (!gw || isNaN(gw)) {
    if (dt.getHours() < 6) dt = new Date(dt.getTime() - 864e5);
    dt = /* @__PURE__ */ new Date(livePgYmd(dt) + "T21:00");
  }
  const songs = livePastSongIds(d).map((id) => db.songs.find((s) => s.id === id)).filter(Boolean);
  const likes = {};
  (d.likes || []).forEach((l) => {
    if (l.songId && +l.count > 0 && db.songs.some((s) => s.id === l.songId)) likes[l.songId] = +l.count;
  });
  const notes = (d.requests || []).map((r) => {
    const txt = r.songId ? r.msg ? "".concat(r.title || "Song", ": ").concat(r.msg) : "" : r.text || "";
    return txt.trim() ? { text: txt.trim().slice(0, 200), ...r.name ? { name: String(r.name).slice(0, 40) } : {}, at: r.at ? new Date(r.at).getTime() : Date.now() } : null;
  }).filter(Boolean);
  const reqs = {};
  (d.requests || []).forEach((r) => {
    if (r.songId && db.songs.some((s) => s.id === r.songId)) reqs[r.songId] = (reqs[r.songId] || 0) + 1;
  });
  return { at: dt.getTime(), place: ((_d = (_c2 = d.audience) == null ? void 0 : _c2.gig) == null ? void 0 : _d.place) || "", songs, likes, notes, reqs };
}
async function livePgDeleteGeneral(nid) {
  if (!confirm("Delete this comment for good?")) return;
  try {
    await fbReq("DELETE", "notes/".concat(nid));
  } catch (e) {
    toast("Delete failed: " + e.message, 4500);
    return;
  }
  if (livePgGeneral) delete livePgGeneral[nid];
  renderLivePg();
}
async function livePgDeleteNote(id, nid) {
  if (!confirm("Delete this comment for good?")) return;
  try {
    await fbReq("DELETE", "pastNotes/".concat(id, "/").concat(nid));
  } catch (e) {
    toast("Delete failed: " + e.message, 4500);
    return;
  }
  if (livePgNotes == null ? void 0 : livePgNotes[id]) delete livePgNotes[id][nid];
  renderLivePg();
}
function livePgToggle(el) {
  if (el.open) livePgOpen.add(el.dataset.id);
  else livePgOpen.delete(el.dataset.id);
}
function renderLivePg() {
  const el = document.getElementById("live-pg");
  if (!el) return;
  let head, rows = "", sum = "";
  if (livePgErr === "rules") head = "Past gigs need the new Firebase rules \u2014 paste them again (setup guide, step 3)";
  else if (livePg === null) head = livePgErr ? "Couldn't load" : "Loading\u2026";
  else {
    const list = Object.entries(livePg).filter(([, g]) => g && g.at).sort((a, b) => b[1].at - a[1].at);
    sum = list.length ? "\xB7 ".concat(list.length) : "";
    head = list.length ? "<b>".concat(list.length, "</b> on the audience page (shown while nothing is published)") : "None yet \u2014 upload a setlist or a snapshot above";
    rows = list.map(([id, g]) => {
      const songs = Array.isArray(g.songs) ? g.songs : Object.values(g.songs || {});
      const likes = (livePgLikes == null ? void 0 : livePgLikes[id]) || {}, notes = (livePgNotes == null ? void 0 : livePgNotes[id]) || {};
      const tOf = (k) => {
        var _a2, _b2;
        return ((_a2 = songs.find((x) => x.k === k)) == null ? void 0 : _a2.t) || ((_b2 = db.songs.find((x) => fbKey(x.id) === k)) == null ? void 0 : _b2.title) || "Unknown song";
      };
      const keys = /* @__PURE__ */ new Set([...songs.map((x) => x.k), ...Object.keys(likes).filter((k) => k[0] !== "_"), ...Object.keys(likes._night || {}), ...Object.keys(likes._req || {})]);
      const lc = [...keys].map((k) => ({ t: tOf(k), n: livePgLikeCount(likes, k), q: +(likes._req || {})[k] || 0 })).filter((x) => x.n || x.q).sort((a, b) => b.n - a.n || b.q - a.q);
      const total = lc.reduce((a, x) => a + x.n, 0), rq = lc.reduce((a, x) => a + x.q, 0);
      const nl = Object.entries(notes).filter(([, n]) => n && n.text).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
      return '<details class="live-pg-row" data-id="'.concat(esc(id), '" ').concat(livePgOpen.has(id) ? "open" : "", ' ontoggle="livePgToggle(this)">\n        <summary><span class="live-pg-t">').concat(g.name ? "<b>".concat(esc(g.name), "</b> \xB7 ") : "", "<b>").concat(esc(livePgDateLabel(g.at)), "</b>\n          <small>").concat((() => {
        const a = g.setlist && db.setlists.find((x) => x.id === g.setlist);
        return !a ? "\u26A0 no setlist (\u270E to attach one) \xB7 " : "\u{1F517} ".concat(esc(a.name), " \xB7 ") + (livePgSetChanged(g, a) ? '<span style="color:var(--warn,#e0a040)">\u26A0 setlist changed \u2014 \u21BB Re-upload</span> \xB7 ' : "");
      })()).concat(g.kind === "showcase" ? "Showcase \xB7 " : "").concat(g.hideSongs ? "songs hidden" : songs.length + " songs").concat(total ? " \xB7 \u2764 ".concat(total) : "").concat(rq ? " \xB7 \u{1F64B} ".concat(rq) : "").concat(nl.length ? " \xB7 \u{1F4AC} ".concat(nl.length) : "", '</small></span>\n          <span style="display:flex;gap:4px">').concat(g.setlist && db.setlists.some((x) => x.id === g.setlist) ? '<button class="btn btn-secondary btn-sm" onclick="event.preventDefault();livePgReupload('.concat(jsq(id), ')" title="Take the songs again from its setlist">\u21BB Re-upload</button>') : "", '<button class="btn btn-secondary btn-sm btn-icon" onclick="event.preventDefault();livePgEditOpen(').concat(jsq(id), ')" title="Edit this past gig">\u270E</button>\n          <button class="btn btn-secondary btn-sm btn-icon" onclick="event.preventDefault();livePgDelete(').concat(jsq(id), ')" title="Remove from the audience page">\u2715</button></span></summary>\n        ').concat(nl.map(([nid, n]) => '<div class="live-like-row"><span>\u{1F4AC} '.concat(esc(n.text), '<span class="live-req-time">').concat(esc(n.name || "Anonymous")).concat(n.at ? " \xB7 " + new Date(n.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "", '</span></span>\n          <button class="btn btn-secondary btn-sm btn-icon" onclick="livePgDeleteNote(').concat(jsq(id), ", ").concat(jsq(nid), ')" title="Delete this comment">\u{1F5D1}</button></div>')).join(""), "\n        ").concat(lc.map((x) => '<div class="live-like-row"><span>'.concat(esc(x.t), '</span><span class="live-likes">').concat([x.n && "\u2764 " + x.n, x.q && "\u{1F64B} " + x.q].filter(Boolean).join(" \xB7 "), "</span></div>")).join(""), "\n        ").concat(!nl.length && !lc.length ? '<div class="live-like-row"><span>No likes or comments yet</span></div>' : "", "\n      </details>");
    }).join("");
  }
  const sumEl = document.getElementById("live-pg-sum");
  if (sumEl) sumEl.textContent = sum;
  const gen = Object.entries(livePgGeneral || {}).filter(([, n]) => n && n.text).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const genHtml = livePgGeneralErr === "rules" ? '<div class="live-like-row"><span>\u{1F4AC} General comments need the new Firebase rules \u2014 paste them again (setup guide, step 3)</span></div>' : gen.length ? '<details class="live-pg-row" data-id="_general" '.concat(livePgOpen.has("_general") ? "open" : "", ' ontoggle="livePgToggle(this)">\n      <summary><span class="live-pg-t"><b>\u{1F4AC} General comments</b> <small>').concat(gen.length, " \xB7 sent while nothing was published</small></span></summary>\n      ").concat(gen.map(([nid, n]) => '<div class="live-like-row"><span>\u{1F4AC} '.concat(esc(n.text), '<span class="live-req-time">').concat(esc(n.name || "Anonymous")).concat(n.at ? " \xB7 " + new Date(n.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "", '</span></span>\n        <button class="btn btn-secondary btn-sm btn-icon" onclick="livePgDeleteGeneral(').concat(jsq(nid), ')" title="Delete this comment">\u{1F5D1}</button></div>')).join(""), "\n    </details>") : "";
  if (sumEl && gen.length) sumEl.textContent = (sum ? sum + " " : "") + "\xB7 \u{1F4AC} ".concat(gen.length);
  el.innerHTML = '<div class="live-venue live-visits"><span>'.concat(head, '</span><span class="live-visits-btns">\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="livePgLoad()" title="Refresh">\u21BB</button></span></div>').concat(genHtml).concat(rows);
}
function liveAudienceUrl() {
  const cfg = getFbConfig();
  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  const dbParam = cfg.dbUrl.replace(/^https:\/\//i, "");
  return "".concat(base, "request.html?db=").concat(encodeURIComponent(dbParam), "&g=").concat(encodeURIComponent(LIVE_GIG));
}
function liveShortUrl() {
  const cfg = getFbConfig();
  const host = ((cfg == null ? void 0 : cfg.dbUrl) || "").replace(/^https:\/\//i, "").replace(/\/.*$/, "").toLowerCase();
  let m = host.match(/^([a-z0-9-]+)-default-rtdb\.europe-west1\.firebasedatabase\.app$/), proj;
  if (m) proj = m[1];
  else if (m = host.match(/^([a-z0-9-]+)-default-rtdb\.firebaseio\.com$/)) proj = m[1] + ".us";
  else return null;
  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  if (LIVE_GIG !== "two_of_us" && LIVE_SHORT_DIRS.includes(LIVE_GIG)) return "".concat(base, "r/").concat(LIVE_GIG, "/").concat(proj === LIVE_SHORT_DEFAULT_DB ? "" : "?" + proj);
  return "".concat(base, "r/?").concat(proj).concat(LIVE_GIG === "two_of_us" ? "" : "/" + LIVE_GIG);
}
const LIVE_SHORT_DIRS = ["two_of_us", "loose_ends", "loose_ends_acoustic"];
const LIVE_SHORT_DEFAULT_DB = "two-of-us-live";
const LIVE_TINY_LINKS = { two_of_us: "https://tinyurl.com/4cys25ft", loose_ends: "https://tinyurl.com/2sxrpnx9" };
const LIVE_LINK_KEY = "rep_live_link_" + PROFILE + DATA_NS;
function liveLinkSaved() {
  try {
    return localStorage.getItem(LIVE_LINK_KEY);
  } catch {
    return null;
  }
}
function liveRealUrl() {
  return liveShortUrl() || liveAudienceUrl();
}
function liveShareUrl() {
  if (DATA_NS) return liveAudienceUrl();
  const saved = liveLinkSaved();
  if (saved !== null) return saved.trim() || liveRealUrl();
  return LIVE_TINY_LINKS[LIVE_GIG] || liveRealUrl();
}
let _qrLib = null;
function loadQrLib() {
  if (window.qrcode) return Promise.resolve();
  if (_qrLib) return _qrLib;
  _qrLib = new Promise((resolve, reject) => {
    const tryUrl = (i) => {
      if (i >= QR_LIB_URLS.length) {
        _qrLib = null;
        reject(new Error("QR library unavailable"));
        return;
      }
      const sc = document.createElement("script");
      sc.src = QR_LIB_URLS[i];
      sc.onload = () => window.qrcode ? resolve() : tryUrl(i + 1);
      sc.onerror = () => {
        sc.remove();
        tryUrl(i + 1);
      };
      document.head.appendChild(sc);
    };
    tryUrl(0);
  });
  return _qrLib;
}
function qrSvg(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount(), m = 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M".concat(c + m, " ").concat(r + m, "h1v1h-1z");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '.concat(n + 2 * m, " ").concat(n + 2 * m, '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="').concat(d, '" fill="#000"/></svg>');
}
function liveFillQr(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  const url = liveShareUrl();
  if (PRINT_STANDALONE) loadPdfLib().catch(() => {
  });
  loadQrLib().then(() => {
    el.innerHTML = qrSvg(url);
  }).catch(() => {
    el.textContent = "QR code needs an internet connection \u2014 share the link instead";
  });
}
const LIVE_QR_PER = [1, 2, 4, 6, 8];
const LIVE_QR_PER_KEY = "rep_live_qr_per";
function liveQrPer() {
  let n = 6;
  try {
    n = +localStorage.getItem(LIVE_QR_PER_KEY) || 6;
  } catch {
  }
  return LIVE_QR_PER.includes(n) ? n : 6;
}
function liveQrOpen() {
  openModal("live-qr-modal");
  document.getElementById("qrm-link").value = liveShareUrl();
  if (PRINT_STANDALONE) loadPdfLib().catch(() => {
  });
  liveQrRender();
}
function liveQrRender() {
  const url = liveShareUrl();
  const def = LIVE_TINY_LINKS[LIVE_GIG] || "";
  const saved = liveLinkSaved();
  document.getElementById("qrm-url").textContent = url.replace(/^https?:\/\//, "");
  document.getElementById("qrm-hint").textContent = (saved !== null && !saved.trim() ? "Empty: using the real link. " : "") + (def ? "Default: ".concat(def.replace(/^https?:\/\//, "")) : "Leave empty for the real link.");
  document.getElementById("qrm-default").classList.toggle("hidden", saved === null);
  liveFillQr("qrm-qr");
  const n = liveQrPer(), [c, r] = liveQrGrid(n);
  document.getElementById("qrm-seg").innerHTML = LIVE_QR_PER.map((k) => '<button class="'.concat(k === n ? "on" : "", '" onclick="liveQrSetPer(').concat(k, ')">').concat(k, "</button>")).join("");
  const th = document.getElementById("qrm-thumb");
  th.style.gridTemplateColumns = "repeat(".concat(c, ",1fr)");
  th.style.gridTemplateRows = "repeat(".concat(r, ",1fr)");
  th.classList.toggle("land", liveQrLandscape(n));
  th.innerHTML = "<i></i>".repeat(n);
  document.getElementById("qrm-per-hint").textContent = n === 1 ? "1 poster per sheet." : "".concat(n, " cards per sheet").concat(liveQrLandscape(n) ? " (landscape)" : "", ", cut along the dashed lines.");
}
function liveQrSetPer(n) {
  try {
    localStorage.setItem(LIVE_QR_PER_KEY, String(n));
  } catch {
  }
  liveQrRender();
}
function liveQrLinkSave() {
  const el = document.getElementById("qrm-link");
  let v = el.value.trim();
  if (v && !/^https?:\/\//i.test(v)) v = "https://" + v;
  if (v) {
    try {
      new URL(v);
    } catch {
      toast("That isn\u2019t a valid link");
      el.value = liveShareUrl();
      return;
    }
  }
  try {
    localStorage.setItem(LIVE_LINK_KEY, v);
  } catch {
  }
  el.value = liveShareUrl();
  liveQrRender();
  renderLive();
  toast(v ? "Link saved" : "Using the real link");
}
function liveQrLinkDefault() {
  try {
    localStorage.removeItem(LIVE_LINK_KEY);
  } catch {
  }
  document.getElementById("qrm-link").value = liveShareUrl();
  liveQrRender();
  renderLive();
}
function liveQrGrid(n) {
  return { 1: [1, 1], 2: [2, 1], 4: [2, 2], 6: [2, 3], 8: [2, 4] }[n] || [1, 1];
}
function liveQrLandscape(n) {
  return n === 2;
}
function liveQrCardItems(n, url, name) {
  const s = { 1: 1.2, 2: 0.85, 4: 0.62, 6: 0.42, 8: 0.36 }[n] || 1;
  const it = [];
  if (name) it.push({ text: name, pt: 20 * s, gray: true, gap: 0 }, { gapAfter: 4 * s });
  ["Richiedi una canzone", "Guarda cosa suoniamo", "Dicci se ti \xE8 piaciuta"].forEach((t) => it.push({ text: t, pt: 34 * s, bold: true, lh: 1.25 }));
  it.push({ gapAfter: 3 * s }, { text: "Inquadra il QR code con la fotocamera del telefono", pt: 13 * s }, { gapAfter: 4 * s });
  it.push({ qr: 100 * s }, { gapAfter: 2 * s }, { text: url.replace(/^https?:\/\//, ""), pt: 10 * s, gray: true });
  return it;
}
const PT_MM = 25.4 / 72;
function liveQrItemH(i) {
  return i.gapAfter != null ? i.gapAfter : i.qr ? i.qr : i.pt * PT_MM * (i.lh || 1.2);
}
function liveQrPrint() {
  if (!window.qrcode) {
    toast("QR code still loading\u2026");
    loadQrLib().catch(() => toast("QR code needs an internet connection"));
    return;
  }
  const url = liveShareUrl();
  const name = (getProfiles().find((p) => p.id === PROFILE) || {}).name || "";
  const n = liveQrPer();
  const file = "QR ".concat(name || "richieste", " - ").concat(n, " per A4");
  if (PRINT_STANDALONE) {
    pdfShareFlow(() => buildQrCardsPdf(n, url, name), pdfFileName(file));
    return;
  }
  const [c, r] = liveQrGrid(n);
  const card = liveQrCardItems(n, url, name).map((i) => {
    if (i.gapAfter != null) return '<div style="height:'.concat(i.gapAfter.toFixed(2), 'mm"></div>');
    if (i.qr) return '<div class="qp-qr" style="width:'.concat(i.qr, "mm;height:").concat(i.qr, 'mm">').concat(qrSvg(url).replace("<svg", '<svg style="width:'.concat(i.qr, "mm;height:").concat(i.qr, 'mm"')), "</div>");
    const style = "font-size:".concat(i.pt.toFixed(2), "pt;line-height:").concat(i.lh || 1.2, ";").concat(i.bold ? "font-weight:700;" : "").concat(i.gray ? "color:#555;" : "", "white-space:nowrap");
    return '<div style="'.concat(style, '">').concat(esc(i.text), "</div>");
  }).join("");
  document.getElementById("print-area").innerHTML = '<div class="qr-sheet n'.concat(n, '" style="grid-template-columns:repeat(').concat(c, ",1fr);grid-template-rows:repeat(").concat(r, ',1fr)">').concat('<div class="qr-card">'.concat(card, "</div>").repeat(n), "</div>");
  const prevTitle = document.title;
  document.title = file;
  let pageStyle = null;
  if (liveQrLandscape(n)) {
    pageStyle = document.createElement("style");
    pageStyle.textContent = "@media print { @page { size: A4 landscape; } }";
    document.head.appendChild(pageStyle);
  }
  window.addEventListener("afterprint", () => {
    document.title = prevTitle;
    pageStyle == null ? void 0 : pageStyle.remove();
  }, { once: true });
  window.print();
}
function buildQrCardsPdf(n, url, name) {
  const { jsPDF } = window.jspdf;
  const land = liveQrLandscape(n);
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: land ? "landscape" : "portrait" });
  const W = land ? 297 : 210, H = land ? 210 : 297, [cols, rows] = liveQrGrid(n), cw = W / cols, ch = H / rows;
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  const m = q.getModuleCount();
  const items = liveQrCardItems(n, url, name);
  const total = items.reduce((t, i) => t + liveQrItemH(i), 0);
  if (n > 1) {
    doc.setDrawColor(170);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([2, 1.5], 0);
    for (let k = 1; k < cols; k++) doc.line(k * cw, 0, k * cw, H);
    for (let k = 1; k < rows; k++) doc.line(0, k * ch, W, k * ch);
    doc.setLineDashPattern([], 0);
  }
  for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
    const cx = cc * cw + cw / 2;
    let y = rr * ch + (ch - total) / 2;
    for (const i of items) {
      const h = liveQrItemH(i);
      if (i.qr) {
        const cell = i.qr / (m + 4), x0 = cx - i.qr / 2;
        doc.setFillColor(0);
        for (let a = 0; a < m; a++) for (let b = 0; b < m; b++)
          if (q.isDark(a, b)) doc.rect(x0 + (b + 2) * cell, y + (a + 2) * cell, cell + 0.05, cell + 0.05, "F");
      } else if (i.text) {
        doc.setFont("helvetica", i.bold ? "bold" : "normal");
        let pt = i.pt;
        doc.setFontSize(pt);
        const maxW = cw - 8;
        const tw = doc.getTextWidth(i.text);
        if (tw > maxW) {
          pt = pt * maxW / tw;
          doc.setFontSize(pt);
        }
        doc.setTextColor(i.gray ? 90 : 0);
        const base = y + h / 2 + pt * PT_MM * 0.35;
        doc.text(i.text, cx, base, { align: "center" });
      }
      y += h;
    }
  }
  doc.setTextColor(0);
  return doc;
}
let liveFriends = null, liveFriendsErr = "";
async function liveLoadFriends() {
  if (!liveSignedIn()) return;
  try {
    liveFriends = fbObj(await fbReq("GET", "friends"));
    liveFriendsErr = "";
  } catch (e) {
    liveFriendsErr = /permission/i.test(e.message) ? "rules" : "error";
  }
  renderLiveFriends();
  renderLiveLists();
}
function liveFriendUrl(key) {
  return liveRealUrl() + "#f=" + key;
}
function liveIsFriend(r) {
  return !!(r.fk && liveFriends && liveFriends[r.fk]);
}
function renderLiveFriends() {
  const el = document.getElementById("live-friends");
  if (!el) return;
  const sum = document.getElementById("live-friends-sum");
  const list = Object.entries(liveFriends || {}).filter(([, v]) => v && typeof v === "object").sort(([, a], [, b]) => (a.at || 0) - (b.at || 0));
  if (sum) sum.textContent = list.length ? "\xB7 ".concat(list.length) : "";
  const head = liveFriendsErr === "rules" ? "Friends links need the new Firebase rules (paste them again)" : liveFriendsErr ? "Couldn't load the friends links" : liveFriends === null ? "Loading\u2026" : list.length ? "Requests from people who opened one of these links show \u{1F46B}" : "No friends links yet";
  el.innerHTML = '<div class="live-venue"><span>'.concat(head, '</span><span class="live-visits-btns">\n      <button class="btn btn-secondary btn-sm" onclick="liveFriendAdd()" title="Make a new link to share with friends">+ New link</button></span></div>') + list.map(([k, v]) => '<div class="live-friend">\n      <span class="live-friend-l">\u{1F46B} '.concat(esc(v.label || "Friends link"), "<small>").concat(esc(liveFriendUrl(k)), '</small></span>\n      <button class="btn btn-secondary btn-sm" onclick="liveFriendCopy(').concat(jsq(k), ')">Copy</button>\n      <button class="btn btn-secondary btn-sm" onclick="liveFriendQr(').concat(jsq(k), ')">QR</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="liveFriendRemove(').concat(jsq(k), ')" title="Remove this link: it stops marking people as friends">\u2715</button></div>')).join("");
}
async function liveFriendAdd() {
  var _a2;
  const label = (_a2 = prompt("A name for this link (e.g. WhatsApp group, December) \u2014 optional:")) != null ? _a2 : null;
  if (label === null) return;
  const b = crypto.getRandomValues(new Uint8Array(16));
  const key = btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  try {
    await fbReq("PUT", "friends/" + key, { label: label.trim().slice(0, 60), at: Date.now() });
  } catch (e) {
    toast("Couldn't add the link: " + (/permission/i.test(e.message) ? "paste the new Firebase rules" : e.message), 4500);
    return;
  }
  await liveLoadFriends();
  toast("Friends link added");
}
async function liveFriendRemove(key) {
  const v = liveFriends == null ? void 0 : liveFriends[key];
  if (!confirm('Remove the friends link "'.concat((v == null ? void 0 : v.label) || "Friends link", '"? People who use it will no longer be marked as friends.'))) return;
  try {
    await fbReq("DELETE", "friends/" + key);
  } catch (e) {
    toast("Remove failed: " + e.message, 4500);
    return;
  }
  await liveLoadFriends();
  toast("Friends link removed");
}
function liveFriendCopy(key) {
  var _a2;
  const url = liveFriendUrl(key);
  (((_a2 = navigator.clipboard) == null ? void 0 : _a2.writeText(url)) || Promise.reject()).then(() => toast("Link copied"), () => prompt("Friends link:", url));
}
function liveFriendQr(key) {
  var _a2;
  const url = liveFriendUrl(key);
  document.getElementById("fqm-title").textContent = "\u{1F46B} " + (((_a2 = liveFriends == null ? void 0 : liveFriends[key]) == null ? void 0 : _a2.label) || "Friends link");
  document.getElementById("fqm-url").textContent = url;
  const q = document.getElementById("fqm-qr");
  q.textContent = "Loading QR code\u2026";
  openModal("friend-qr-modal");
  loadQrLib().then(() => {
    q.innerHTML = qrSvg(url);
  }).catch(() => {
    q.textContent = "QR code unavailable \u2014 use Copy";
  });
}
function liveCopyLink() {
  var _a2;
  const url = liveShareUrl();
  (((_a2 = navigator.clipboard) == null ? void 0 : _a2.writeText(url)) || Promise.reject()).then(() => toast("Link copied"), () => prompt("Audience link:", url));
}
function renderLiveBadge() {
  const n = liveReqList().filter((r) => !r.status).length;
  ["live-badge", "live-badge-gig"].forEach((id) => {
    const b = document.getElementById(id);
    if (b) {
      b.textContent = n;
      b.classList.toggle("hidden", !n);
    }
  });
}
function renderLiveStatus() {
  const map = { live: "\u25CF Live", connecting: "\u25CF Connecting\u2026", error: "\u25CF Offline \u2014 retrying", off: livePublished() ? "\u25CF Not connected" : "\u25CB Not published" };
  ["live-status", "live-status-gig"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const t = map[liveESState] || "";
    if (id === "live-status") {
      el.className = "live-status dot " + liveESState;
      el.textContent = t.slice(0, 1);
      el.title = t.slice(2);
      return;
    }
    el.className = "live-status " + liveESState;
    el.textContent = t;
  });
}
function livePlayBar(withPublish) {
  const setId = liveSetId();
  const sets = [...db.setlists].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  return '<select class="profile-select" id="live-set-select" onchange="liveChooseSet(this.value)" title="Setlist for the live and the audience page">\n        '.concat(setId || liveNoSet() ? "" : '<option value="">Choose a setlist\u2026</option>', '\n        <option value="').concat(LIVE_NO_SET, '" ').concat(!setId && liveNoSet() ? "selected" : "", ">No setlist</option>\n        ").concat(sets.map((s) => '<option value="'.concat(esc(s.id), '" ').concat(s.id === setId ? "selected" : "", ">").concat(esc(s.name), "</option>")).join(""), "\n      </select>");
}
const LIVE_BOXES_KEY = "rep_live_boxes";
function liveBoxState() {
  try {
    return JSON.parse(localStorage.getItem(LIVE_BOXES_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function liveBoxToggle(el) {
  const st = liveBoxState();
  st[el.dataset.box] = el.open;
  try {
    localStorage.setItem(LIVE_BOXES_KEY, JSON.stringify(st));
  } catch {
  }
  if (el.open && el.dataset.box === "qr" && livePublished()) liveFillQr("live-qr-svg");
}
function liveBox(id, title, body, defOpen = true) {
  const st = liveBoxState(), open = id in st ? !!st[id] : defOpen;
  return '<details class="live-box" data-box="'.concat(id, '" ').concat(open ? "open" : "", ' ontoggle="liveBoxToggle(this)">\n    <summary>').concat(title, '</summary><div class="live-box-body">').concat(body, "</div></details>");
}
const LIVE_BAR_KEY = "rep_live_bar_collapsed";
function liveBarCollapsed() {
  try {
    return localStorage.getItem(LIVE_BAR_KEY) === "1";
  } catch {
    return false;
  }
}
function liveToggleBar() {
  try {
    localStorage.setItem(LIVE_BAR_KEY, liveBarCollapsed() ? "0" : "1");
  } catch {
  }
  renderLive();
}
function renderLive() {
  var _a2;
  renderRequestsTab();
  const el = document.getElementById("live-root");
  if (!el) return;
  const cfg = getFbConfig();
  const bar = '<div class="live-bar">'.concat(livePlayBar(), "</div>");
  if (!(cfg == null ? void 0 : cfg.apiKey) || !(cfg == null ? void 0 : cfg.dbUrl) || liveEditingSetup) {
    el.innerHTML = bar + '<div class="live-card">\n      <h2>Audience requests</h2>\n      <p>Show one setlist to your audience on their phones, as tag bubbles (they scan a QR code \u2014 no app or account needed), and get their song requests here, live. It needs a free Firebase project: a one-time setup of about 15 minutes, explained step by step in the <a href="'.concat(FB_SETUP_URL, '" target="_blank" rel="noopener">setup guide</a>. Then paste the two values it gives you here.</p>\n      <div class="fg"><label>Web API key</label><input class="fi" id="live-api-key" autocomplete="off" autocapitalize="off" spellcheck="false" value="').concat(esc((cfg == null ? void 0 : cfg.apiKey) || ""), '" placeholder="AIza\u2026"></div>\n      <div class="fg"><label>Database URL</label><input class="fi" id="live-db-url" autocomplete="off" autocapitalize="off" spellcheck="false" value="').concat(esc((cfg == null ? void 0 : cfg.dbUrl) || ""), '" placeholder="https://your-project-default-rtdb.europe-west1.firebasedatabase.app"></div>\n      <div class="live-err" id="live-err"></div>\n      <div class="modal-footer">\n        <span>').concat(liveEditingSetup ? '<button class="btn btn-secondary" onclick="liveEditingSetup=false;renderLive()">Cancel</button>' : "", '</span>\n        <button class="btn btn-primary" onclick="liveSaveSetup()">Save</button>\n      </div>\n    </div>');
    return;
  }
  if (!cfg.refreshToken) {
    el.innerHTML = bar + '<div class="live-card">\n      <h2>Sign in</h2>\n      <p>Use your email and password. You stay signed in on this device.</p>\n      <div class="fg"><label>Email</label><input class="fi" id="live-email" type="email" autocomplete="username" autocapitalize="off" value="'.concat(esc(cfg.email || ""), '"></div>\n      <div class="fg"><label>Password</label><input class="fi" id="live-password" type="password" autocomplete="current-password" onkeydown="if(event.key===\'Enter\')liveDoSignIn()"></div>\n      <div class="live-err" id="live-err"></div>\n      <div class="modal-footer">\n        <a class="acc-link" href="#" onclick="event.preventDefault();pwForgot(\'live-email\')">Forgotten password?</a>\n        <button class="btn btn-primary" onclick="liveDoSignIn()">Sign in</button>\n      </div>\n    </div>');
    return;
  }
  if (!liveCanRun()) {
    el.innerHTML = liveRoleNote("Live");
    return;
  }
  const pub = livePublished();
  const open = liveInfo ? liveInfo.open === true : true;
  el.innerHTML = '\n    <div class="live-bar live-bar-slim">\n      <span class="live-grp"><span class="live-grp-l">Setlist</span>'.concat(livePlayBar(), "</span>\n      ").concat(liveExtraBar(), '\n      <span class="live-grp"><label class="tune-toggle cb').concat(pub ? "" : " cb-disabled", '" title="').concat(pub ? "Requests open by themselves on \u25CF Start and close on \u25A0 Stop and \u{1F319} Fine serata; this switch overrides that, e.g. for a break" : "Publish the audience page first (Gigs tab)", '"><input type="checkbox" ').concat(pub && open ? "checked" : "", " ").concat(pub ? "" : "disabled", ' onchange="liveSetOpen(this.checked)"><span class="cb-on">Requests open</span><span class="cb-off">').concat(pub ? "Requests closed" : "Requests: publish first", '</span></label><span class="live-status dot" id="live-status"></span></span>\n    </div>\n    <div class="live-slim">\n      ').concat(liveBox("now", '\u25CF Start live <span class="live-box-sum" id="live-now-sum"></span>', '<div class="live-venue live-visits" id="live-now"></div>'), '\n      <section class="live-col">\n        <h3>Setlist').concat(pub ? " \u2014 tap \u2713 when played" : "", '</h3>\n        <div id="live-songs"></div>\n      </section>\n    </div>');
  renderLiveStatus();
  renderLiveLists();
  renderLiveNow();
  if (Date.now() - liveVisitsAt > LIVE_VISITS_MS) liveLoadVisits();
  if ((_a2 = document.getElementById("tab-pastgigs")) == null ? void 0 : _a2.classList.contains("active")) renderPgTab();
}
function liveGigControlsHtml() {
  var _a2;
  const pub = livePublished();
  const setId = liveSetId();
  return '\n    <div class="live-bar'.concat(liveBarCollapsed() ? " collapsed" : "", '">\n      <button class="btn btn-secondary btn-sm live-bar-toggle" onclick="liveToggleBar()" title="Show or hide these controls">').concat(liveBarCollapsed() ? "\u25B8 Controls" : "\u25BE", '</button>\n      <span class="live-grp"><span class="live-grp-l">Audience page</span>\n        <span class="live-status" title="Chosen in the Live tab">').concat(setId ? "\u{1F3B5} " + esc(((_a2 = db.setlists.find((x) => x.id === setId)) == null ? void 0 : _a2.name) || "") : liveNoSet() ? "\u{1F3B5} No setlist" : "\u{1F3B5} Choose a setlist in the Live tab", '</span>\n        <button class="btn btn-primary btn-sm" onclick="livePublish()" ').concat(setId || liveNoSet() ? "" : "disabled", ">").concat(pub ? "\u21BB Update" : "\u{1F4E3} Publish", "</button>\n        ").concat(pub ? '<button class="btn btn-'.concat((liveInfo == null ? void 0 : liveInfo.end) ? "primary" : "secondary", ' btn-sm" onclick="liveSetEnd(').concat(!(liveInfo == null ? void 0 : liveInfo.end), ')" title="').concat((liveInfo == null ? void 0 : liveInfo.end) ? "Fine serata is on: the audience page thanks people and lists tonight's songs. Tap to show the normal page again" : "End of the night: the audience page says \xC8 tutto per stasera, grazie! and lists tonight's played songs to heart and comment on (requests and Now playing hidden). Nothing is cleared", '">\u{1F319} Fine serata').concat((liveInfo == null ? void 0 : liveInfo.end) ? ": on" : "", "</button>") : "", "\n        ").concat(pub ? '<button class="btn btn-secondary btn-sm" onclick="liveUnpublish()">Unpublish</button>' : "", '\n        <span class="live-status" id="live-status-gig"></span></span>\n      <span class="live-grp"><span class="live-grp-l">Archive</span>\n        <button class="btn btn-secondary btn-sm" onclick="liveSnapshot()" title="Save the audience page, requests and likes to the GitHub archive">\u{1F4F8} Snapshot live</button>\n        <button class="btn btn-secondary btn-sm" onclick="livePastOpen()" title="Saved live snapshots">\u{1F5C2} Show past</button></span>\n      <span class="live-bar-right">\n        <button class="btn btn-secondary btn-sm" onclick="liveSignOut()" title="Sign out of Firebase on this iPad">Sign out</button>\n      </span>\n    </div>\n    <div class="live-gig-boxes">\n        ').concat(liveBox("gig", "\u{1F3A4} Gig &amp; venue", '\n        <div class="live-gig" title="Shown at the top of the audience page">\n          <input class="fi" id="live-gig-place" placeholder="Place (e.g. Bar Centrale, Lucca)" maxlength="120" value="'.concat(esc(getLiveGig().place || ""), '" oninput="liveSetGig()">\n          <input class="fi" id="live-gig-when" type="datetime-local" value="').concat(esc(getLiveGig().when || ""), '" onchange="liveSetGig()">\n          <span class="live-gig-img">\n            ').concat(safeImg(getLiveImg()) ? '<img src="'.concat(safeImg(getLiveImg()), '" alt="Gig image">') : "", '\n            <label class="btn btn-secondary btn-sm">\u{1F5BC} ').concat(getLiveImg() ? "Change image" : "Add image", '<input type="file" accept="image/*" hidden onchange="livePickImg(this)"></label>\n            ').concat(getLiveImg() ? '<button class="btn btn-secondary btn-sm btn-icon" onclick="liveRemoveImg()" title="Remove the image">\u2715</button>' : "", '\n          </span>\n        </div>\n        <div class="live-venue">').concat((() => {
    const v = getVenueLoc();
    return v ? "\u{1F4CD} Venue set ".concat(new Date(v.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) : "\u{1F4CD} Venue location not set \u2014 requests can't be checked";
  })(), '\n          <button class="btn btn-secondary btn-sm" onclick="liveCaptureVenue(true)" title="Use this iPad\'s current position as the venue">Set here</button></div>')), "\n        ").concat(liveBox("qr", "\u{1F4F1} Audience page", "\n        ".concat(pub ? '<div class="live-qr-card">\n          <div class="live-qr-svg" id="live-qr-svg">Loading QR code\u2026</div>\n          <div class="live-qr-side">\n            <div class="live-qr-title">Audience page \u2014 scan to request</div>\n            <a class="live-qr-url" href="'.concat(esc(liveShareUrl()), '" target="_blank" rel="noopener">').concat(esc(liveShareUrl()), '</a>\n            <button class="btn btn-secondary btn-sm" onclick="liveQrOpen()" title="QR popup: edit the link, print 1\u20138 cards per A4 (in Italian)">\u2922 Show big</button>\n            <button class="btn btn-secondary btn-sm" onclick="liveCopyLink()">Copy link</button>\n          </div>\n        </div>') : "", '\n        <div class="live-venue live-visits" id="live-visits"></div>\n        <div class="live-venue" id="live-opens-note"></div>')), "\n        ").concat(liveBox("friends", '\u{1F46B} Friends links <span class="live-box-sum" id="live-friends-sum"></span>', '<div id="live-friends"></div>', false), "\n    </div>");
}
function renderLiveOpensNote() {
  var _a2;
  const el = document.getElementById("live-opens-note");
  if (!el) return;
  const on = !((_a2 = livePg == null ? void 0 : livePg._opts) == null ? void 0 : _a2.hideOpensNote);
  el.innerHTML = '<label class="tune-toggle cb'.concat(livePg ? "" : " cb-disabled", '" title="Whether the audience page says that requests open when you play, while no live is running"><input type="checkbox" ').concat(on ? "checked" : "", " ").concat(livePg ? "" : "disabled", ' onchange="liveSetOpensNote(this.checked)"><span class="cb-on">"Requests open when we play": shown</span><span class="cb-off">"Requests open when we play": hidden</span></label>');
}
async function liveSetOpensNote(on) {
  try {
    await fbReq("PUT", "past/_opts/hideOpensNote", on ? false : true);
  } catch (e) {
    toast("Failed: " + e.message);
    renderLiveOpensNote();
    return;
  }
  livePg = { ...livePg || {}, _opts: { hideOpensNote: !on } };
  renderLiveOpensNote();
  toast("Audience page updated");
}
function liveGigControlsRender() {
  renderLiveOpensNote();
  renderLiveStatus();
  renderLiveVisits();
  renderLiveLikes();
  renderLiveFriends();
  if (livePublished()) liveFillQr("live-qr-svg");
}
const LIVE_VISITS_MS = 6e4;
let liveVisits = null, liveVisitsAt = 0, liveVisitsErr = "", liveVisitsBusy = false;
let liveLiveVisits = null;
async function liveLoadVisits() {
  if (liveVisitsBusy || !liveSignedIn()) return;
  liveVisitsBusy = true;
  liveVisitsAt = Date.now();
  try {
    const [all, cur] = await Promise.all([fbReq("GET", "visits"), fbReq("GET", "liveVisits").catch(() => null)]);
    liveVisits = all || {};
    liveLiveVisits = cur || {};
    liveVisitsErr = "";
  } catch (e) {
    liveVisitsErr = /permission/i.test(e.message) ? "rules" : "error";
  }
  liveVisitsBusy = false;
  renderLiveVisits();
  renderPgVisits();
  liveLoadLikes();
  liveLoadFriends();
}
function liveVisitStats(node = liveVisits) {
  const list = Object.values(fbObj(node)).filter((v) => v && typeof v === "object");
  const day = /* @__PURE__ */ new Date();
  day.setHours(0, 0, 0, 0);
  const hour = Date.now() - 36e5;
  return {
    phones: list.length,
    visits: list.reduce((a, v) => a + (+v.n || 0), 0),
    today: list.filter((v) => (v.last || 0) >= day.getTime()).length,
    hour: list.filter((v) => (v.last || 0) >= hour).length,
    last: Math.max(0, ...list.map((v) => v.last || 0))
  };
}
function renderLiveVisits() {
  const el = document.getElementById("live-visits");
  if (!el) return;
  let txt;
  if (liveVisitsErr === "rules") txt = "\u{1F440} Visits aren't counted yet \u2014 paste the new Firebase rules (setup guide, step 3)";
  else if (liveVisits === null) txt = liveVisitsErr ? "\u{1F440} Visits: couldn't load" : "\u{1F440} Visits: loading\u2026";
  else {
    const st = liveVisitStats(liveLiveVisits);
    const t = st.last ? new Date(st.last).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
    txt = st.phones ? "\u{1F440} ".concat(liveRec ? "This live" : "Last live", ": <b>").concat(st.phones, "</b> phone").concat(st.phones === 1 ? "" : "s", " \xB7 <b>").concat(st.visits, "</b> visit").concat(st.visits === 1 ? "" : "s", " \xB7 last hour ").concat(st.hour, " \xB7 last ").concat(esc(t)) : "\u{1F440} ".concat(liveRec ? "This live: no visits yet" : "Visits are counted per live from \u25CF Start");
  }
  el.innerHTML = "<span>".concat(txt, '</span><span class="live-visits-btns">\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="liveLoadVisits()" title="Refresh">\u21BB</button></span>');
}
function renderPgVisits() {
  const el = document.getElementById("pg-visits");
  if (!el) return;
  let txt;
  if (liveVisitsErr === "rules") txt = "\u{1F440} Visits aren't counted yet \u2014 paste the new Firebase rules";
  else if (liveVisits === null) txt = liveVisitsErr ? "\u{1F440} Visits: couldn't load" : "\u{1F440} Visits: loading\u2026";
  else {
    const all = liveVisitsAllTime(), allP = livePhonesAllTime(), st = liveVisitStats();
    const t = st.last ? new Date(st.last).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
    txt = "\u{1F440} Audience page, all-time: <b>".concat(allP, "</b> phone").concat(allP === 1 ? "" : "s", " \xB7 <b>").concat(all, "</b> visit").concat(all === 1 ? "" : "s").concat(t ? " \xB7 last ".concat(esc(t)) : "");
  }
  el.innerHTML = "<span>".concat(txt, '</span><span class="live-visits-btns">\n    <button class="btn btn-secondary btn-sm btn-icon" onclick="liveLoadVisits()" title="Refresh">\u21BB</button>\n    <button class="btn btn-secondary btn-sm" onclick="liveVisitsFromBackup()" title="Bring back likes and visits from the Firebase backups into the all-time totals">\u21BA Backup</button></span>');
}
function liveVisitsAllTime() {
  var _a2;
  const t = liveTally();
  const kept = t.phones ? Object.values(t.phones).reduce((a, n) => a + (+n || 0), 0) : +t.visits || 0;
  return Math.max(0, kept + liveVisitStats().visits - (+((_a2 = t.base) == null ? void 0 : _a2.visits) || 0));
}
function livePhonesAllTime() {
  var _a2;
  const t = liveTally();
  const ids = /* @__PURE__ */ new Set([...Object.keys(t.phones || {}).filter((k) => k[0] !== "_"), ...Object.keys(liveVisits || {})]);
  return Math.max(0, ids.size - (+((_a2 = t.base) == null ? void 0 : _a2.phones) || 0));
}
function liveVisitsKeep(visits, mode) {
  const upd = {};
  let added = 0;
  const ent = Object.entries(fbObj(visits)).filter(([, v]) => v && typeof v === "object");
  if (!ent.length || !liveState) return { upd, added };
  const t = liveState.tally = liveState.tally || {};
  const ph = t.phones = fbObj(t.phones);
  ent.forEach(([id, v]) => {
    const n = +v.n || 0, old = +ph[id] || 0, nu = mode === "max" ? Math.max(old, n) : old + n;
    if (nu !== old || !(id in ph)) {
      added += nu - old;
      ph[id] = nu;
      upd["state/tally/phones/" + id] = nu;
    }
  });
  return { upd, added };
}
async function liveBackupVersions(path, max) {
  const t = await liveRepoTarget();
  const r = await fetch("https://api.github.com/repos/".concat(t.owner, "/").concat(t.repo, "/commits?path=").concat(encodeURIComponent(path), "&sha=").concat(encodeURIComponent(t.branch), "&per_page=").concat(max), { headers: t.headers, cache: "no-store" });
  if (!r.ok) throw new Error("commits ".concat(r.status));
  return (await r.json()).map((c) => c.sha);
}
async function liveBackupAt(path, sha) {
  const t = await liveRepoTarget();
  const r = await fetch("https://api.github.com/repos/".concat(t.owner, "/").concat(t.repo, "/contents/").concat(path, "?ref=").concat(sha), { headers: { ...t.headers, "Accept": "application/vnd.github.raw+json" }, cache: "no-store" });
  if (!r.ok) throw new Error("GET ".concat(r.status));
  return JSON.parse(await r.text());
}
async function liveVisitsFromBackup() {
  var _a2, _b2;
  if (!liveSignedIn()) {
    toast("Sign in first (\u22EF \u2192 \u{1F464} Account)", 3e3);
    return;
  }
  if (!confirm("Bring back the likes and audience page visits saved in the Firebase backups (made by \u21BB Sync) into the all-time totals? Nothing in Firebase is changed, and nothing already counted is counted twice.")) return;
  const path = "firebase_backup/".concat(PROFILE, ".json");
  let shas;
  try {
    shas = await liveBackupVersions(path, 15);
  } catch (e) {
    toast("Couldn't read the backups: " + e.message, 4500);
    return;
  }
  if (!shas.length) {
    toast("No backups found", 3e3);
    return;
  }
  try {
    await liveStateEnsure(true);
  } catch (e) {
    toast("Couldn't read the totals: " + liveStateErrMsg(e), 4500);
    return;
  }
  await liveLoadLikes();
  await liveLoadVisits();
  let likes = null, addedV = 0;
  const upd = {};
  for (const sha of shas) {
    let d;
    try {
      d = await liveBackupAt(path, sha);
    } catch {
      continue;
    }
    const k = liveVisitsKeep((_a2 = d.nodes) == null ? void 0 : _a2.visits, "max");
    Object.assign(upd, k.upd);
    addedV += k.added;
    const l = (_b2 = d.nodes) == null ? void 0 : _b2.likes;
    if (!likes && l && Object.values(l).some((v) => v && typeof v === "object" && Object.keys(v).length)) likes = l;
  }
  let hearts = 0;
  if (likes) {
    const counts = {};
    db.songs.forEach((s) => {
      const k = fbKey(s.id), now = (liveLikes || {})[k] || {};
      const n = Object.keys(likes[k] || {}).filter((ph) => !now[ph]).length;
      if (n) {
        counts[s.id] = n;
        hearts += n;
      }
    });
    upd["state/tally/likes/backup"] = hearts ? tallyKeys(counts) : null;
  }
  if (Object.keys(upd).length) {
    try {
      await fbReq("PATCH", "", upd);
    } catch (e) {
      toast("Restore failed: " + e.message, 4500);
      await liveStateRefresh();
      return;
    }
  }
  await liveStateRefresh();
  renderLiveVisits();
  renderLiveLikes();
  toast("From the backups: ".concat(hearts, " like").concat(hearts === 1 ? "" : "s", ", +").concat(addedV, " visits"), 4500);
}
setInterval(() => {
  var _a2, _b2;
  if (!document.hidden && liveSignedIn() && (((_a2 = document.getElementById("tab-live")) == null ? void 0 : _a2.classList.contains("active")) || ((_b2 = document.getElementById("tab-pastgigs")) == null ? void 0 : _b2.classList.contains("active")))) liveLoadVisits();
}, LIVE_VISITS_MS);
const LIVE_REQ_SORT_KEY = "rep_live_req_sort";
function liveReqSortMode() {
  try {
    const v = localStorage.getItem(LIVE_REQ_SORT_KEY);
    return v === "oldest" || v === "newest" || v === "person" || v === "relevant" ? v : "top";
  } catch {
    return "top";
  }
}
function liveSetReqSort(v) {
  try {
    localStorage.setItem(LIVE_REQ_SORT_KEY, v);
  } catch {
  }
  renderLiveLists();
}
function renderRequestsTab() {
  const ro = liveIsMate();
  const el = document.getElementById(ro ? "requests-root" : "gig-requests");
  const other = document.getElementById(ro ? "gig-requests" : "requests-root");
  if (other) other.innerHTML = "";
  if (!el) return;
  if (!liveSignedIn()) {
    el.innerHTML = '<div class="empty" style="padding:40px 10px">Set up and sign in on the <a href="#" onclick="event.preventDefault();document.querySelector(\'.tab-btn[data-tab=live]\').click()">Live</a> tab to take audience requests</div>';
    return;
  }
  el.classList.toggle("ro", ro);
  if (!liveCanRun() && !ro) {
    el.innerHTML = liveRoleNote("Requests");
    return;
  }
  const pub = livePublished() || ro && !!liveInfo;
  const open = liveInfo ? liveInfo.open === true : true;
  el.innerHTML = '\n    <div class="live-bar">\n      <h3 class="live-req-h">Requests <span class="live-box-sum" id="live-req-count"></span></h3>\n      '.concat(pub ? '<span class="live-box-sum">'.concat(open ? "Requests open" : "Requests closed", "</span>") : "", '\n      <select class="profile-select" onchange="liveSetReqSort(this.value)" title="Group requests by song (most requested first), or list each one by the time it was sent">\n        ').concat([["top", "Most requested"], ["person", "By person"], ["relevant", "Most relevant"], ["oldest", "Oldest first"], ["newest", "Newest first"]].map(([v, l]) => '<option value="'.concat(v, '" ').concat(liveReqSortMode() === v ? "selected" : "", ">").concat(l, "</option>")).join(""), '\n      </select>\n      <span class="live-bar-right">\n        ').concat(!ro && liveReqDupIds(liveReqs).length ? '<button class="btn btn-secondary btn-sm" onclick="liveDedupeReqs()" title="Delete exact copies made by loading the same snapshot more than once">\u{1F9F9} Remove copies ('.concat(liveReqDupIds(liveReqs).length, ")</button>") : "", '\n        <button class="btn btn-secondary btn-sm" onclick="liveClearRequests()" title="Delete all requests and the played list \u2014 do this before each gig">Clear requests</button>\n      </span>\n    </div>\n    <div id="live-reqs"></div>');
  renderLiveLists();
}
let liveReqGroupsShown = [];
function liveReqGroup(reqs, done) {
  const m = /* @__PURE__ */ new Map();
  reqs.forEach((r) => {
    const k = r.songId ? "s:" + r.songId : "t:" + String(r.text || "").trim().replace(/\s+/g, " ").toLowerCase();
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  });
  const first = (g) => Math.min(...g.map((r) => r.at || 0));
  return [...m.values()].map((g) => g.sort((a, b) => (a.at || 0) - (b.at || 0))).sort((a, b) => b.length - a.length || first(a) - first(b)).map((g) => ({ reqs: g, done }));
}
function liveReqRelevant(reqs) {
  const sl = db.setlists.find((x) => x.id === liveSetId());
  const inSet = livePlannedIds(sl);
  const tier = (r) => {
    const named = !!String(r.name || "").trim(), loc = liveLocState(r), near = loc === "near", friend = liveIsFriend(r);
    const noLoc = loc === "none" || loc === "novenue";
    if (friend && named && near) return 0;
    if (named && near) return 1;
    if (friend && named) return 2;
    if (friend && near) return 3;
    if (named && noLoc) return 4;
    if (!named && near) return 5;
    if (friend) return 6;
    return 7;
  };
  const kind = (r) => r.songId ? inSet.has(r.songId) ? 0 : 1 : 2;
  return reqs.map((r) => ({ r, t: tier(r), k: kind(r) })).sort((a, b) => a.t - b.t || a.k - b.k || (a.r.at || 0) - (b.r.at || 0)).map((x) => x.r);
}
function liveReqByPerson(reqs) {
  const m = /* @__PURE__ */ new Map();
  reqs.forEach((r) => {
    const k = String(r.name || "").trim().replace(/\s+/g, " ").toLowerCase();
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  });
  const first = (g) => Math.min(...g.map((r) => r.at || 0));
  return [...m.entries()].map(([k, g]) => [k, g.sort((a, b) => (a.at || 0) - (b.at || 0))]).sort(([ka, a], [kb, b]) => !ka - !kb || b.length - a.length || first(a) - first(b)).map(([, g]) => g);
}
function liveWhoBy(list) {
  const by = {};
  list.filter((r) => r.songId && r.status !== "dismissed").sort((a, b) => (a.at || 0) - (b.at || 0)).forEach((r) => {
    const m = by[r.songId] || (by[r.songId] = /* @__PURE__ */ new Map());
    const name = r.name ? String(r.name).trim() : "", k = name.toLowerCase().replace(/\s+/g, " ");
    const e = m.get(k) || { name, n: 0, friend: false, local: false };
    e.n++;
    if (liveIsFriend(r)) e.friend = true;
    if (liveLocState(r) === "near") e.local = true;
    m.set(k, e);
  });
  return by;
}
function liveWhoChips(m) {
  return [...(m || /* @__PURE__ */ new Map()).entries()].filter(([k]) => k).map(([, e]) => '<span class="live-song-who'.concat(e.friend ? " friend" : "", '">').concat(e.local ? '<span title="In the audience">\u{1F4CD}</span>' : "").concat(esc(e.name)).concat(e.friend ? ' <span class="live-friend-tag" title="Opened a friends link">\u{1F46B}</span>' : "", "</span>")).join("");
}
function crdReqHtml(id, list) {
  const m = liveWhoBy(list)[id];
  if (!m) return "";
  const n = [...m.values()].reduce((a, e) => a + e.n, 0);
  const msgs = list.filter((r) => r.songId === id && r.status !== "dismissed" && r.msg).sort((a, b) => (a.at || 0) - (b.at || 0)).map((r) => '<span class="crd-req-msg no-tr">\u201C'.concat(esc(r.msg), "\u201D").concat(n > 1 && r.name ? " \u2014 ".concat(esc(r.name)) : "", "</span>")).join("");
  return "\u{1F64B} \xD7".concat(n, " ").concat(liveWhoChips(m)).concat(msgs);
}
function crdRenderReq() {
  const el = document.getElementById("crd-req");
  if (!el) return;
  const html = liveRec && crdSongId ? crdReqHtml(crdSongId, liveReqList()) : "";
  el.innerHTML = html;
  el.style.display = html ? "" : "none";
}
function renderLiveLists() {
  crdRenderReq();
  const reqEl = document.getElementById("live-reqs");
  const songEl = document.getElementById("live-songs");
  if (!reqEl && !songEl) return;
  const pub = livePublished();
  const list = liveReqList();
  const mode = liveReqSortMode();
  const dir = mode === "newest" ? -1 : 1;
  const byDate = (a, b) => dir * ((a.at || 0) - (b.at || 0));
  const pending = list.filter((r) => !r.status).sort(byDate);
  const done = list.filter((r) => r.status).sort(byDate);
  const time = (ms) => ms ? new Date(ms).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const reqRow = (r, noWho) => {
    const s = r.songId ? db.songs.find((x) => x.id === r.songId) : null;
    const title = r.text ? '<span class="live-free">\u{1F4AC} '.concat(esc(r.text), "</span>") : s ? songTitleLink(s) : "Unknown song";
    const who = (r.name ? '<span class="live-req-name">\u{1F464} '.concat(esc(r.name), "</span>") : '<span class="live-req-name anon">\u{1F464} Anonymous</span>') + "".concat(liveIsFriend(r) ? '<span class="live-friend-tag" title="Opened a friends link">\u{1F46B}</span>' : "");
    const actions = r.status ? '<span class="live-req-state">'.concat(r.status === "played" ? "\u2713 Played" : "Dismissed", '</span>\n         <button class="btn btn-secondary btn-sm btn-icon" onclick="liveMarkReq(').concat(jsq(r.id), ', null)" title="Back to pending">\u21BA</button>') : "".concat(r.songId ? '<button class="btn btn-primary btn-sm" onclick="liveSetPlayed('.concat(jsq(r.songId), ', true).catch(e => toast(\'Failed: \' + e.message))" title="Mark the song played (settles all its requests)">\u2713 Played</button>') : '<button class="btn btn-primary btn-sm" onclick="liveMarkReq('.concat(jsq(r.id), ', \'played\')" title="Mark played (a song you played) or done">\u2713 Played</button>'), '\n         <button class="btn btn-secondary btn-sm btn-icon" onclick="liveMarkReq(').concat(jsq(r.id), ', \'dismissed\')" title="Dismiss">\u2715</button>');
    const del = '<button class="btn btn-danger btn-sm btn-icon" onclick="liveDeleteReq('.concat(jsq(r.id), ')" title="Delete this request">\u{1F5D1}</button>');
    return '<div class="live-req'.concat(r.status ? " done" : "").concat(liveFresh.has(r.id) ? " fresh" : "", '">\n      <div class="live-req-main">\n        <div class="live-req-title">').concat(title, "</div>\n        ").concat(noWho === true ? "" : '<div class="live-req-who">'.concat(who).concat(liveLocBadge(r), "</div>"), "\n        ").concat(r.msg ? '<div class="live-req-from">\u201C'.concat(esc(r.msg), "\u201D</div>") : "", '\n        <div class="live-req-time">').concat(time(r.at), '</div>\n      </div>\n      <div class="live-req-actions">').concat(actions).concat(del, "</div>\n    </div>");
  };
  liveReqGroupsShown = [];
  const groupRow = (g) => {
    if (g.reqs.length === 1) return reqRow(g.reqs[0]);
    const gi = liveReqGroupsShown.push(g) - 1;
    const r0 = g.reqs[0], s = r0.songId ? db.songs.find((x) => x.id === r0.songId) : null;
    const title = r0.text ? '<span class="live-free">\u{1F4AC} '.concat(esc(r0.text), "</span>") : s ? songTitleLink(s) : "Unknown song";
    const st = g.done ? g.reqs.every((r) => r.status === "played") ? "\u2713 Played" : g.reqs.every((r) => r.status === "dismissed") ? "Dismissed" : "Done" : "";
    const actions = g.done ? '<span class="live-req-state">'.concat(st, '</span>\n         <button class="btn btn-secondary btn-sm btn-icon" onclick="liveMarkReqGroup(').concat(gi, ', null)" title="All back to pending">\u21BA</button>') : "".concat(r0.songId ? '<button class="btn btn-primary btn-sm" onclick="liveSetPlayed('.concat(jsq(r0.songId), ', true).catch(e => toast(\'Failed: \' + e.message))" title="Mark the song played (settles all its requests)">\u2713 Played</button>') : '<button class="btn btn-primary btn-sm" onclick="liveMarkReqGroup('.concat(gi, ', \'played\')" title="Mark all played or done">\u2713 Played</button>'), '\n         <button class="btn btn-secondary btn-sm btn-icon" onclick="liveMarkReqGroup(').concat(gi, ', \'dismissed\')" title="Dismiss all">\u2715</button>');
    const sub = g.reqs.map((r) => '<div class="live-req-sub">\n        <div class="live-req-main">\n          <div class="live-req-who">'.concat(r.name ? '<span class="live-req-name">\u{1F464} '.concat(esc(r.name), "</span>") : '<span class="live-req-name anon">\u{1F464} Anonymous</span>').concat(liveIsFriend(r) ? '<span class="live-friend-tag" title="Opened a friends link">\u{1F46B}</span>' : "").concat(liveLocBadge(r), "</div>\n          ").concat(r.msg ? '<div class="live-req-from">\u201C'.concat(esc(r.msg), "\u201D</div>") : "", '\n          <div class="live-req-time">').concat(time(r.at), '</div>\n        </div>\n        <button class="btn btn-danger btn-sm btn-icon" onclick="liveDeleteReq(').concat(jsq(r.id), ')" title="Delete this request">\u{1F5D1}</button>\n      </div>')).join("");
    return '<div class="live-req live-req-group'.concat(g.done ? " done" : "").concat(g.reqs.some((r) => liveFresh.has(r.id)) ? " fresh" : "", '">\n      <div class="live-req-top">\n        <div class="live-req-main"><div class="live-req-title">').concat(title, ' <span class="live-count" title="Requests">\xD7').concat(g.reqs.length, '</span></div></div>\n        <div class="live-req-actions">').concat(actions, '\n          <button class="btn btn-danger btn-sm btn-icon" onclick="liveDeleteReqGroup(').concat(gi, ')" title="Delete all ').concat(g.reqs.length, ' requests">\u{1F5D1}</button></div>\n      </div>\n      ').concat(sub, "\n    </div>");
  };
  const personRow = (g) => {
    const name = g[0].name && String(g[0].name).trim();
    const last = g[g.length - 1];
    return '<div class="live-req live-req-group live-req-person'.concat(g.every((r) => r.status) ? " done" : "", '">\n      <div class="live-req-top">\n        <div class="live-req-main"><div class="live-req-who">').concat(name ? '<span class="live-req-name">\u{1F464} '.concat(esc(name), "</span>") : '<span class="live-req-name anon">\u{1F464} Anonymous</span>').concat(g.some(liveIsFriend) ? '<span class="live-friend-tag" title="Opened a friends link">\u{1F46B}</span>' : "", '\n          <span class="live-count" title="Requests">\xD7').concat(g.length, "</span>").concat(name ? liveLocBadge(last) : "", "</div></div>\n      </div>\n      ").concat(g.map((r) => reqRow(r, true)).join(""), "\n    </div>");
  };
  const rows = (reqs, done2) => mode === "top" ? liveReqGroup(reqs, done2).map(groupRow).join("") : mode === "person" ? liveReqByPerson(reqs).map(personRow).join("") : mode === "relevant" ? liveReqRelevant(reqs).map((r) => reqRow(r)).join("") : reqs.map((r) => reqRow(r)).join("");
  if (reqEl) reqEl.innerHTML = (pending.length ? rows(pending, false) : '<div class="empty" style="padding:24px 10px">'.concat(pub ? "No requests waiting" : "Publish a setlist to start taking requests", "</div>")) + (done.length ? '<button class="btn btn-secondary btn-sm" style="margin:6px 0 10px" onclick="liveShowDone=!liveShowDone;renderLiveLists()">'.concat(liveShowDone ? "Hide" : "Show", " done (").concat(done.length, ")</button>") + (liveShowDone ? rows(done, true) : "") : "");
  const cnt = document.getElementById("live-req-count");
  if (cnt) cnt.textContent = pending.length ? "\xB7 ".concat(pending.length, " waiting") : "";
  if (!songEl) return;
  const sl = db.setlists.find((s) => s.id === liveSetId());
  if (!sl && !liveNoSet()) {
    songEl.innerHTML = '<div class="empty" style="padding:24px 10px">Choose the setlist to show your audience</div>';
    return;
  }
  const counts = {};
  pending.forEach((r) => {
    if (r.songId) counts[r.songId] = (counts[r.songId] || 0) + 1;
  });
  const played = (liveInfo == null ? void 0 : liveInfo.played) || {};
  const likes = liveLikeCounts();
  const setSongs = liveSetSongs(sl), inSet = new Set(setSongs.map((x) => x.id));
  const playedIds = db.songs.filter((x) => played[fbKey(x.id)]).map((x) => x.id);
  const reqIds = list.filter((r) => r.songId && r.status !== "dismissed").map((r) => r.songId);
  const extra = [.../* @__PURE__ */ new Set([...Object.keys(counts), ...reqIds, ...Object.keys(likes), ...playedIds])].filter((id) => !inSet.has(id)).map((id) => db.songs.find((x) => x.id === id)).filter(Boolean).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || (likes[b.id] || 0) - (likes[a.id] || 0) || (played[fbKey(a.id)] || 0) - (played[fbKey(b.id)] || 0) || (a.title || "").localeCompare(b.title || ""));
  const whoBy = liveWhoBy(list);
  const whoHtml = (id) => {
    const chips = liveWhoChips(whoBy[id]);
    return chips ? '<span class="live-song-whos" title="Requested by">\u{1F64B} '.concat(chips, "</span>") : "";
  };
  const playedTest = livePlayedTest();
  const msgsHtml = (id) => list.filter((r) => r.songId === id && r.msg && r.status !== "dismissed").map((r) => '<span class="live-song-msg">\u201C'.concat(esc(r.msg), "\u201D</span>")).join("");
  const row = (s, num2, msgs = num2 === "+") => {
    const isPlayed = playedTest(s.id);
    return '<div class="live-song'.concat(isPlayed ? " played" : "", '">\n      <span class="live-song-num">').concat(num2, '</span>\n      <span class="live-song-title">').concat(songTitleLink(s, { from: "live", at: num2 === "+" ? -2 : -1 })).concat(num2 === "+" && inSet.has(s.id) ? ' <span class="section-badge">\u2728 Encore</span>' : "", '<span class="live-song-kch">').concat(kchBadges(s), "</span>").concat(msgs ? msgsHtml(s.id) : "", '</span>\n      <span class="live-song-dur">').concat(durCell(s), "</span>\n      ").concat(likes[s.id] ? '<span class="live-likes" title="Likes from the audience">\u2764 '.concat(likes[s.id], "</span>") : "", "\n      ").concat(counts[s.id] ? '<span class="live-count" title="Pending requests">\xD7'.concat(counts[s.id], "</span>") : "", "\n      ").concat(whoHtml(s.id), "\n      ").concat(pub ? '<button class="btn btn-secondary btn-sm btn-icon live-played-btn'.concat(isPlayed ? " on" : "", '" onclick="liveToggleSongPlayed(').concat(jsq(s.id), ')" title="').concat(isPlayed ? "Played \u2014 tap to undo" : "Mark played", '">\u2713</button>') : "", "\n    </div>");
  };
  const textRow = (g) => {
    const gi = liveReqGroupsShown.push(g) - 1, chips = liveWhoChips(liveWhoBy(g.reqs.map((r) => ({ ...r, songId: "x" }))).x);
    return '<div class="live-song'.concat(g.done ? " played" : "", '">\n      <span class="live-song-num">+</span>\n      <span class="live-song-title"><span class="live-free">\u{1F4AC} ').concat(esc(g.reqs[0].text), "</span></span>\n      ").concat(g.reqs.length > 1 ? '<span class="live-count" title="Pending requests">\xD7'.concat(g.reqs.length, "</span>") : "", "\n      ").concat(chips ? '<span class="live-song-whos" title="Requested by">\u{1F64B} '.concat(chips, "</span>") : "", "\n      ").concat(g.done ? '<button class="btn btn-secondary btn-sm btn-icon live-played-btn on" onclick="liveMarkReqGroup('.concat(gi, ', null)" title="Played \u2014 tap to undo">\u2713</button>') : '<button class="btn btn-secondary btn-sm btn-icon live-played-btn" onclick="liveMarkReqGroup('.concat(gi, ', \'played\')" title="Mark played (a song you played) or done">\u2713</button>\n      <button class="btn btn-secondary btn-sm btn-icon" onclick="liveMarkReqGroup(').concat(gi, ', \'dismissed\')" title="Dismiss">\u2715</button>'), "\n    </div>");
  };
  const plannedIds = livePlannedIds(sl);
  const waiting = liveReqWaiting(list, plannedIds, playedTest), served = liveReqDone(list, plannedIds, waiting);
  const groupHtml = (g) => g.reqs[0].songId ? row(db.songs.find((x) => x.id === g.reqs[0].songId), "+") : textRow(g);
  const planned = liveReqPlanned(list, plannedIds, playedTest);
  const plannedHtml = () => planned.length ? '<details class="live-planned" '.concat(livePlannedOpen ? "open" : "", ' ontoggle="livePlannedToggle(this)"><summary>Requested, already in the setlist (').concat(planned.length, ")</summary>").concat(planned.map((g) => {
    const i = setSongs.findIndex((s) => s.id === g.reqs[0].songId);
    return row(setSongs[i], i + 1, true);
  }).join(""), "</details>") : "";
  const noteBtn = (r) => r.note >= 0 && secTextMine() ? ' <button class="btn btn-secondary btn-sm btn-icon" onclick="secTextPeek('.concat(r.note, ')" title="Read this section\'s text">\u{1F4DD}</button>') : "";
  const reqSec = (r) => '<div class="live-reqsec live-stop"><div class="live-sec-h">\u{1F64B} '.concat(esc(r.section)).concat(liveRec && waiting.length ? '<span class="live-sec-dur">'.concat(waiting.length, "</span>") : "", "</div>").concat(!liveRec ? '<div class="live-reqsec-note">Requests not in the setlist show here while a live runs</div>' : waiting.length ? waiting.map(groupHtml).join("") : '<div class="live-reqsec-note">No requests waiting</div>').concat(liveRec ? served.map(groupHtml).join("") + plannedHtml() : "", "</div>");
  let num = 0;
  const lRows = liveSetRows(sl), secTot = [];
  let lastSec = null;
  lRows.forEach((r) => {
    if (r.section) secTot.push(0);
    else if (secTot.length && (r.encore || !lastSec.encore)) secTot[secTot.length - 1] += durOf(r.song);
    if (r.section) lastSec = r;
  });
  const lSongs = lRows.filter((r) => r.song).map((r) => r.song);
  const totAll = lSongs.reduce((a, s) => a + durOf(s), 0);
  const totLeft = lSongs.reduce((a, s) => a + (playedTest(s.id) ? 0 : durOf(s)), 0);
  const totLine = lSongs.length ? '<div class="live-dur-tot">\u23F1 '.concat(lSongs.length, " song").concat(lSongs.length === 1 ? "" : "s", " \xB7 ").concat(durFmt(totAll)).concat(totLeft < totAll ? " \xB7 ".concat(durFmt(totLeft), " left") : "", "</div>") : "";
  let si = 0;
  let inEnc = false;
  const setRows = lRows.map((r, k) => {
    var _a2;
    const close = inEnc && !(r.song && r.encore) ? "</div>" : "";
    if (close) inEnc = false;
    if (r.song) return close + row(r.song, ++num);
    const dur = secTot[si++];
    if (r.reqs) return close + reqSec(r);
    const head = '<div class="live-sec-h">'.concat(r.encore ? "\u2728 " : "").concat(esc(r.section)).concat(noteBtn(r)).concat(dur ? '<span class="live-sec-dur">'.concat(durFmt(dur), "</span>") : "", "</div>");
    if (!r.encore) return close + head;
    inEnc = true;
    return close + '<div class="live-reqsec live-stop">' + head + (((_a2 = lRows[k + 1]) == null ? void 0 : _a2.song) && lRows[k + 1].encore ? "" : '<div class="live-reqsec-note">No songs yet</div>');
  }).join("") + (inEnc ? "</div>" : "");
  const moved = !!liveRec && lRows.some((r) => r.reqs);
  const inSec = new Set(moved ? [...waiting, ...served].map((g) => g.reqs[0].songId).filter(Boolean) : []);
  const under = extra.filter((s) => !inSec.has(s.id)).map((s) => row(s, "+")).join("") + (moved ? "" : [...waiting, ...served].filter((g) => !g.reqs[0].songId).map(textRow).join(""));
  const more = liveMoreSongs(sl, playedTest, list, likes), mOpen = liveMoreOpen();
  const moreHtml = more.length ? '<div class="live-reqsec" id="live-more"><div class="live-sec-h live-more-h" onclick="liveMoreToggle('.concat(!mOpen, ')" title="Ready songs not in the setlist and not played yet">').concat(mOpen ? "\u25BE" : "\u25B8", ' <span>\u2728 More</span><span class="live-sec-dur">').concat(more.length, "</span></div>").concat(mOpen ? more.map((s) => row(s, "+")).join("") : "", "</div>") : "";
  songEl.innerHTML = totLine + (setSongs.length || setRows ? setRows : '<div class="empty" style="padding:24px 10px">'.concat(sl ? "This setlist has no songs" : "No setlist \u2014 the audience sees every ready song", "</div>")) + (moved ? "" : plannedHtml()) + (under ? '<div class="live-extra-h">Requested, liked or played'.concat(sl ? ", not in this setlist" : "", "</div>") + under : "") + moreHtml;
}
function liveInit() {
  renderLive();
  renderLiveBadge();
  if (liveSignedIn()) liveWhoAmI().then(() => {
    if (liveCanRun()) liveStateRefresh();
  });
}
boot();
