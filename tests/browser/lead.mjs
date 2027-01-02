// 📡 Lead and follow, in a band and globally, with several made-up people at once (see fakes.mjs).
// Start the database emulator first (see tests/rules/run.mjs), then: node tests/browser/lead.mjs [folder for screenshots]
// OLD_RULES=<file> runs the shorter check with the database rules in that file (from before 2026-12-31); LEGACY=1 uses legacy.js.
import { createServer, request } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { FakeGitHub, FakeAuth } from './fakes.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url), shots = process.argv[2], OLD = process.env.OLD_RULES;
const HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000', NS = `lead-test-${process.pid}-default-rtdb`;
let page0, screen0;
// The page and, under /db, the emulator: event streams pass through as they come.
const web = createServer((q, r) => {
  if (!q.url.startsWith('/db/')) { r.setHeader('Content-Type', 'text/html'); return r.end(q.url.startsWith('/screen.html') ? screen0 : page0); }
  const up = request(`http://${HOST}${q.url.slice(3)}${q.url.includes('?') ? '&' : '?'}ns=${NS}`, { method: q.method, headers: { accept: q.headers.accept || '*/*' } }, x => { r.writeHead(x.statusCode, x.headers); r.flushHeaders(); x.pipe(r); });
  up.on('error', () => r.destroy()); r.on('close', () => up.destroy()); q.pipe(up);
}).listen(0);
const BASE = `http://localhost:${web.address().port}/`;
const cfg = t => t.replace(/((?:const|var|let) FB_API_KEY\s*=\s*)["'][^"']*["']/, "$1'AIzaMadeUp'").replace(/((?:const|var|let) FB_DB_URL\s*=\s*)["'][^"']*["']/, `$1'${BASE}db'`);
page0 = cfg(readFileSync(new URL('index.html', root), 'utf8'));
screen0 = cfg(readFileSync(new URL('screen.html', root), 'utf8'));
if (process.env.LEGACY) page0 = page0.replace(/<script(?![^>]*src)[^>]*>[\s\S]*?<\/script>/, () => '<script>' + cfg(readFileSync(new URL('legacy.js', root), 'utf8')) + '</script>');
const owner = (method, path, body) => fetch(`http://${HOST}/${path}.json?ns=${NS}`, { method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.json());
const rules = /```json\n([\s\S]*?)\n```/.exec(readFileSync(OLD || new URL('FIREBASE_SETUP.md', root), 'utf8'))[1];
await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });

let n = 0, bad = 0;
const ok = (v, what) => { n++; if (!v) { bad++; console.log('FAIL', what); } else if (process.env.V) console.log('ok  ', what); return !!v; };
const until = async (f, what, ms = 9000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { try { v = await f(); if (v) break; } catch {} await new Promise(r => setTimeout(r, 80)); } return ok(v, what); };
const gh = new FakeGitHub(), au = new FakeAuth(), TOKEN = 'github_pat_shared_made_up_0001';
gh.tokens[TOKEN] = { login: 'owner' };
const song = (title, k) => ({ title, artist: 'Someone', tags: '', origKey: k, crd: `[Verse]\n${k}   C\nla la`, crdKey: k });
const band = (name, songs) => JSON.stringify({ name, tuneUp: false, rev: 1, members: {}, songs, setlists: [], tagMeta: {} });
gh.repo('Repertoire-data', 'data', {
  'songs.json': JSON.stringify({ rev: 1, songs: { a1: song('Alpha', 'G'), b2: song('Beta', 'D'), c3: song('Gamma', 'A') } }),
  'band_two_of_us.json': band('Two of Us', { a1: { key: 'G' }, b2: { key: 'D' } }), 'band_loose_ends.json': band('Loose Ends', { c3: { key: 'A' } }),
});
gh.repo('Repertoire-personal', 'main', { 'README.md': 'x' });
const PEOPLE = { ada: 'Ada', mat: 'Mat', eve: 'Eve', leo: 'Leo' };
for (const u in PEOPLE) au.add(u, u + '@example.com', u + '-pass');
await owner('PUT', '', { admins: { ada: true }, members: { two_of_us: { ada: 'lead', mat: 'mate', eve: 'mate' }, loose_ends: { leo: 'mate' } },
  users: Object.fromEntries(Object.entries(PEOPLE).map(([u, name]) => [u, { login: u, name }])), secrets: { github: { token: TOKEN, at: 1 } } });

const browser = await chromium.launch(), errors = [];
async function device(name, who, profile = 'two_of_us') {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: shots ? 2 : 1 }), pg = await ctx.newPage(), d = { pg, asked: [], answer: true };
  pg.on('dialog', x => { d.asked.push(x.message()); d.answer ? x.accept() : x.dismiss(); });
  pg.on('pageerror', e => errors.push(name + ': ' + e.message));
  await ctx.route(u => u.hostname !== 'localhost', route => {
    const q = route.request(), host = new URL(q.url()).host, cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    const send = ([status, json]) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(json) });
    if (host === 'api.github.com') return send(gh.handle(q.method(), q.url(), q.headers(), q.postData() ? JSON.parse(q.postData()) : null));
    if (/^(identitytoolkit|securetoken)\.googleapis\.com$/.test(host)) return send(au.handle(q.method(), q.url(), q.headers(), q.postData()));
    return route.abort();
  });
  pg.setDefaultTimeout(6000);
  d.ev = (f, a) => pg.evaluate(f, a);
  d.go = async () => { await pg.goto(BASE + '?profile=' + profile); await pg.waitForFunction(() => typeof boot === 'function'); };
  d.menu = async text => { await d.ev(() => { if (crdSongId) closeCrdReader(); }); await pg.click('#follow-btn'); if (text) await pg.locator('#follow-body').getByText(text).locator('visible=true').first().click(); };
  d.close = () => d.ev(() => closeModal('follow-modal'));
  d.open = id => d.ev(i => { crdSongId = null; document.getElementById('crd-reader').classList.add('hidden'); openCrdReader(i); }, id);
  d.shows = (title, what) => until(() => d.ev(t => !document.getElementById('crd-reader').classList.contains('hidden') && crdSong()?.title === t, title), what);
  d.btn = () => d.ev(() => document.getElementById('follow-btn').textContent);
  d.shot = async f => { if (shots) await pg.screenshot({ path: `${shots}/${f}.png` }); };
  d.live = what => until(() => d.ev(() => followStateNow() === 'live'), what);
  await d.go();
  if (who) {
    await d.ev(() => openAccountModal()); await pg.fill('#acc-email', who + '@example.com'); await pg.fill('#acc-password', who + '-pass'); await pg.click('#acc-password ~ button');
    await until(() => d.ev(() => db.songs.length > 0 && fbRole && !!acct()), `${name} is signed in`); await d.ev(() => closeModal('account-modal'));
  }
  return d;
}
const node = p => owner('GET', p);
const ada = await device('ada', 'ada'), mat = await device('mat', 'mat'), guest = await device('guest');

if (OLD) {
  await ada.menu('📡 Lead'); await until(() => ada.ev(() => followNoLead), 'a lead leads as before');
  await mat.menu('👂 Follow'); await mat.live('a mate follows');
  await ada.open('a1'); await mat.shows('Alpha', 'the song opens');
  await mat.menu('👂 Following'); await mat.menu('📡 Lead');
  await until(() => mat.ev(() => followMode() === '' && document.body.textContent.includes('paste the new Firebase rules')), 'a mate is told why they can\'t lead yet');
  await mat.menu('🌍 Global lead'); await until(() => mat.ev(() => !gleadOn()), 'nor lead everyone'); await mat.close();
  await ada.menu('🌍 Global lead'); await ada.close(); await ada.open('b2');
  await until(async () => (await node('gfollow/live/cur'))?.title === 'Beta', 'the admin\'s global lead goes where it did');
  await guest.ev(() => followMenuLoad()); await guest.pg.click('#guest-lead button'); await guest.shows('Beta', 'a guest follows it');
  // The new rules arrive while everyone is connected.
  await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: /```json\n([\s\S]*?)\n```/.exec(readFileSync(new URL('FIREBASE_SETUP.md', root), 'utf8'))[1] });
  await ada.open('a1'); await until(async () => (await node('gfollow/live/songs/ada'))?.title === 'Alpha' && !(await node('gfollow/live/cur')), 'after pasting the rules the admin moves over by itself');
  await mat.menu('📡 Lead'); await until(async () => (await node('follow/two_of_us/lead'))?.uid === 'mat', 'and a mate can lead');
} else {
  await mat.menu(); await until(() => mat.ev(() => document.getElementById('follow-body').textContent.includes('Nobody is leading')), 'the menu opens'); await mat.close();
  await mat.menu('📡 Lead'); await until(() => mat.ev(() => followOurs), 'a mate leads the band');
  const eve = await device('eve', 'eve');
  await eve.menu('👂 Follow'); await eve.live('another mate follows');
  await mat.open('a1'); await eve.shows('Alpha', 'the mate\'s song opens on the follower');
  await ada.menu(); await until(() => ada.ev(() => /Leading now: Mat/.test(document.getElementById('follow-body').textContent)), 'the lead sees who is leading'); await ada.shot('follow-menu'); await ada.close();
  ada.answer = false; await ada.menu('📡 Lead'); await until(() => ada.asked.some(q => q === 'Mat is already leading. Lead instead?'), 'warned that someone leads');
  await ada.close(); ok(await ada.ev(() => followMode()) === '' && (await node('follow/two_of_us/lead')).uid === 'mat', 'no: Mat goes on leading');
  ada.answer = true; await ada.menu('📡 Lead'); await until(() => ada.ev(() => followOurs), 'yes: Ada leads');
  await until(() => mat.ev(() => followMode() === ''), 'and Mat\'s Lead goes off'); ok(await mat.btn() === '📡', 'the button says so');
  await mat.open('b2'); await new Promise(r => setTimeout(r, 600)); ok((await node('follow/two_of_us/cur'))?.title !== 'Beta', 'Mat\'s songs are no longer sent');
  await ada.open('b2'); await eve.shows('Beta', 'the follower goes on with Ada');
  await ada.go(); await until(() => ada.ev(() => followOurs), 'still leading after a reload');
  await ada.open('a1'); await eve.shows('Alpha', 'and still followed');
  await ada.menu('📡 Leading'); await until(async () => !(await node('follow/two_of_us')), 'stopping leaves nothing behind'); await ada.close();
  // A leader whose app went quiet more than 10 minutes ago doesn't count.
  await owner('PUT', 'follow/two_of_us/lead', { uid: 'eve', app: 'x', name: 'Eve', at: Date.now() - 11 * 60000 });
  const asked = mat.asked.length; await mat.menu('📡 Lead'); await until(() => mat.ev(() => followOurs), 'no warning for a leader gone quiet'); ok(mat.asked.length === asked, 'nothing asked');
  // Everyone: a mate of another band, followed by a guest and by someone who doesn't have the song.
  const leo = await device('leo', 'leo', 'loose_ends');
  await leo.menu('🌍 Global lead'); await until(async () => (await node('gfollow/live/leads/leo'))?.name === 'Leo', 'a mate leads everyone'); await leo.close();
  await until(async () => await leo.btn() === '📡 🌍', 'the button shows it');
  await ada.menu('🌍 Global lead'); await until(async () => (await node('gfollow/live/leads/ada'))?.name === 'Ada', 'two people can, each with their followers'); await ada.close();
  await guest.ev(() => followMenuLoad()); await until(() => guest.ev(() => /Ada.*Leo/.test(document.getElementById('guest-lead').textContent)), 'a guest sees both names');
  ok(!JSON.stringify(await node('gfollow')).includes('@'), 'no email in what everyone can read');
  await guest.pg.click('#guest-lead button:has-text("Leo")'); await guest.live('the guest follows one');
  await eve.menu('Leo'); await eve.live('so does someone in another band');
  await leo.open('c3'); await guest.shows('Gamma', 'the song opens for the guest'); await eve.shows('Gamma', 'and for the other band');
  await ada.open('b2'); await mat.ev(() => 0); await new Promise(r => setTimeout(r, 600)); ok(await guest.ev(() => crdSong().title) === 'Gamma', 'the other leader\'s songs don\'t');
  ok(await eve.ev(() => !JSON.parse(localStorage.getItem(STORAGE_KEY)).songs.some(s => s.id === 'c3')), 'nothing is saved');
  await guest.ev(() => closeCrdReader()); await guest.shot('follow-guest');
  await eve.ev(() => closeCrdReader()); await eve.menu(); await eve.shot('follow-menu-person'); await eve.ev(() => setAppLang('it')); await eve.shot('follow-menu-it'); await eve.close();
  // The translation screen: no account, only the words; Ada pastes a translation in the song's form.
  const sc = await (await browser.newContext({ viewport: { width: 1000, height: 600 }, locale: 'en-GB', deviceScaleFactor: shots ? 2 : 1 })).newPage(); sc.on('pageerror', e => errors.push('screen: ' + e.message));
  const words = () => sc.evaluate(() => document.getElementById('words').innerText.trim()), shot = async f => { if (shots) await sc.screenshot({ path: `${shots}/${f}.png` }); };
  await ada.ev(() => closeCrdReader()); await ada.pg.click('#hdr-more-toggle'); await ada.shot('more-menu'); await ada.pg.click('text=⚙ Options'); await ada.shot('options'); await ada.pg.click('label:has(#labels-toggle)'); await ada.ev(() => closeModal('options-modal'));
  await ada.open('a1'); ok(await ada.ev(() => /verse/i.test(document.getElementById('crd-body').textContent)), 'Options: section labels shown'); await ada.ev(() => setCrdLabels(false)); ok(await ada.ev(() => !/verse/i.test(document.getElementById('crd-body').textContent)), 'and hidden'); await ada.shot('reader'); await ada.ev(() => closeCrdReader());
  await ada.menu(); await ada.pg.click('#follow-body >> text=Translation screen'); await until(() => ada.ev(() => document.getElementById('screen-url').textContent.endsWith('/screen.html')), 'the 📡 menu gives the link'); await ada.shot('screen-link'); await ada.ev(() => closeModal('screen-modal'));
  await ada.ev(() => { db.songs.find(s => s.id === 'a1').crd = '[Verse]\nG   C\n' + 'la [G]la\n'.repeat(60); setLeadScroll(true); startInlineEdit('a1'); }); await ada.pg.click('#ie-tr-btn');
  await ada.pg.click('#tr-langs >> text=Italiano'); await ada.pg.fill('#tr-text', '[Strofa]\n' + 'tra la la\n'.repeat(60) + '\nRitornello 2:\nsolo\n(Bridge)\n[Outro] fine'); await ada.shot('translation-box'); await ada.pg.click('#tr-modal .btn-primary:has-text("Done")');
  ok(await ada.ev(() => !db.songs.find(s => s.id === 'a1').tr && document.getElementById('ie-tr-btn').textContent.includes('IT')), 'kept in the form until it\'s saved'); await ada.shot('translation-button');
  await ada.ev(() => saveInlineEdit('a1')); ok(await ada.ev(() => db.songs.find(s => s.id === 'a1').tr.it.startsWith('[Strofa]')), 'then in the song');
  await sc.goto(BASE + 'screen.html'); await sc.click('#langs >> text=Italiano'); await until(() => sc.evaluate(() => /Ada.*Leo/.test(document.getElementById('leads').textContent)), 'the screen lists who leads'); await shot('screen-pick');
  await ada.open('a1'); await sc.click('#leads button:has-text("Ada")');
  await until(async () => /^tra la la/.test(await words()), 'the words translated'); ok(/tra la la\s+solo\s+fine$/.test(await words()), 'no section labels, only what is sung'); await shot('screen-words');
  await until(async () => (await node('gfollow/live/apps')) && Object.values(await node('gfollow/live/apps')).some(a => a.who === 'Translation screen' && a.dev.endsWith('IT')), 'the Admin tab can list it');
  await ada.ev(() => { const e = document.getElementById('crd-scroll'); e.scrollTop = e.scrollHeight; }); await until(() => sc.evaluate(() => window.pageYOffset > 500), 'it scrolls with the lead');
  await ada.open('b2'); await until(async () => /^la la$/.test(await words()), 'no translation: the original words, no chords'); await new Promise(r => setTimeout(r, 1200)); ok(await sc.evaluate(() => window.pageYOffset) === 0, 'from the top');
  // Safari's own translation: the words are there when the page has loaded, and stay translated song after song.
  const EN = "[Verse]\nG   C\nI walk to the river and you are with me\nThe light is in your eyes", put = (id, crd) => ada.ev(([i, c]) => { db.songs.find(s => s.id === i).crd = c; }, [id, crd]);
  let loads = 0; sc.on('load', () => loads++); const atLoad = () => sc.evaluate(() => [window.__atLoad, document.documentElement.lang, document.getElementById('words').getAttribute('translate')]);
  await sc.addInitScript(() => addEventListener('load', () => { window.__atLoad = document.getElementById('words').textContent; }));
  await put('b2', EN); await ada.open('b2'); await until(async () => { const a = await atLoad(); return /river/.test(a[0]) && a[1] === 'en' && a[2] === null; }, 'a new song opens the page again, with its words and language in it from the start');
  const was = loads; await sc.evaluate(() => { new MutationObserver(() => { document.querySelectorAll('#words:not([translate=no]) div').forEach(d => { if (!d.textContent.startsWith('~')) d.textContent = '~' + d.textContent; }); }).observe(document.getElementById('words'), { childList: true }); document.querySelectorAll('#words div').forEach(d => { d.textContent = '~' + d.textContent; }); });
  await put('b2', EN.replace('river', 'mountain')); await ada.open('b2'); await until(async () => /~.*mountain/.test(await words()), 'while the browser translates, new words come in place'); await new Promise(r => setTimeout(r, 1200)); ok(loads === was, 'without opening the page again');
  await ada.open('a1'); await until(async () => /^tra la la/.test(await words()) && (await atLoad())[2] === 'no', 'a pasted translation is left alone');
  await put('b2', "[Verse]\nG\nNo sé por qué te vas\nque el amor es como yo y tú\nlos días con las flores"); await ada.open('b2'); await until(async () => { const a = await atLoad(); return /flores/.test(a[0]) && a[1] === 'es' && loads > was; }, 'another language opens it again');
  await sc.reload(); await until(async () => /flores/.test(await words()), 'goes on by itself after a restart');
  await ada.menu('🌍 Global lead'); await until(async () => /In attesa di una canzone da Ada/.test(await words()), 'Ada stops: it waits'); await ada.close();
  await ada.menu('🌍 Global lead'); await ada.close(); await ada.open('a1'); await until(async () => /tra la la/.test(await words()), 'and goes on when she leads again');
  await sc.mouse.click(400, 300); await sc.click('#b-pick'); await until(async () => !Object.values((await node('gfollow/live/apps')) || {}).some(a => a.who === 'Translation screen'), 'off the list when it stops'); await sc.close();
  await leo.menu('🌍 Global lead'); await until(async () => !(await node('gfollow/live/leads/leo')) && !(await node('gfollow/live/songs/leo')), 'off: the name and song are gone'); await leo.close();
  await guest.ev(() => followMenuLoad()); await until(() => guest.ev(() => /Leo.*not leading right now/.test(document.getElementById('guest-lead').textContent)), 'the guest sees it');
  await ada.ev(() => ssSignOut()); await until(async () => !(await node('gfollow/live/leads')), 'signing out stops leading everyone');
}
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
console.log(`${n - bad} of ${n} checks passed`);
await browser.close(); web.closeAllConnections(); web.close(); process.exit(bad ? 1 : 0);
