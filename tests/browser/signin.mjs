// The single sign-in, end to end in a real browser, with made-up people and songs (see fakes.mjs).
// Start the database emulator first (see tests/rules/run.mjs), then: node tests/browser/signin.mjs [folder for screenshots]
// LEGACY=1 runs the same on the old-Safari copy (legacy.js), V=1 lists every check.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { FakeGitHub, FakeAuth } from './fakes.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url), shots = process.argv[2];
const EMU = `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000'}`, NS = `ui-test-${process.pid}-default-rtdb`, DB = 'https://two-of-us-live-default-rtdb.europe-west1.firebasedatabase.app';
const key = t => t.replace(/((?:const|var|let) FB_API_KEY\s*=\s*)["'][^"']*["']/, "$1'AIzaMadeUp'");
let page0 = key(readFileSync(new URL('index.html', root), 'utf8'));
if (process.env.LEGACY) page0 = page0.replace(/<script(?![^>]*src)[^>]*>[\s\S]*?<\/script>/, () => '<script>' + key(readFileSync(new URL('legacy.js', root), 'utf8')) + '</script>');   // the old-Safari copy
const web = createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(page0); }).listen(0);
const BASE = `http://localhost:${web.address().port}/`;
const owner = (method, path, body) => fetch(`${EMU}/${path}.json?ns=${NS}`, { method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.json());
const rules = /```json\n([\s\S]*?)\n```/.exec(readFileSync(new URL('FIREBASE_SETUP.md', root), 'utf8'))[1].replace('YOUR_EMAIL', 'ada@example.com');
await fetch(`${EMU}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });

let n = 0, bad = 0;
const ok = (v, what) => { n++; if (!v) { bad++; console.log('FAIL', what); } else if (process.env.V) console.log('ok  ', what); return !!v; };
const until = async (f, what, ms = 9000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { try { v = await f(); if (v) break; } catch {} await new Promise(r => setTimeout(r, 80)); } return ok(v, what); };

const gh = new FakeGitHub(), au = new FakeAuth();
const SHARED = 'github_pat_shared_made_up_0001', SHARED2 = 'github_pat_shared_made_up_0002', MATTOK = 'github_pat_mats_own_made_up_1';
Object.assign(gh.tokens, { [SHARED]: { login: 'andreabarsanti-alt' }, [MATTOK]: { login: 'mat-gh' }, github_pat_ada_own_made_up: { login: 'andreabarsanti-alt' }, github_pat_readonly_made_up: { login: 'x', readonly: true } });
const song = (title, k) => ({ title, artist: 'Someone', tags: '', origKey: k, crd: `[Verse]\n${k}   C\nla la`, crdKey: k });
gh.repo('Repertoire-data', 'data', {
  'songs.json': JSON.stringify({ rev: 1, songs: { a1: song('Alpha', 'G'), b2: song('Beta', 'D'), c3: song('Gamma', 'A') } }, null, 1),
  'band_two_of_us.json': JSON.stringify({ name: 'Two of Us', tuneUp: false, rev: 1, members: { 'andreabarsanti-alt': 'lead', 'mat-gh': 'mate' }, songs: { a1: { key: 'G' }, b2: { key: 'D' } }, setlists: [], tagMeta: {} }, null, 1),
  'band_loose_ends.json': JSON.stringify({ name: 'Loose Ends', tuneUp: false, rev: 1, members: { 'andreabarsanti-alt': 'lead' }, songs: { c3: { key: 'A' } }, setlists: [], tagMeta: {} }, null, 1),
});
gh.repo('Repertoire-personal', 'main', { 'README.md': 'x' });
const P = gh.repos['Repertoire-personal'];
P['user/mat-gh'] = gh.commit('Repertoire-personal', { 'user_two_of_us_mat-gh.json': JSON.stringify({ songs: { a1: { capo: '3' } }, settings: {}, setlists: [] }) }, P.main, 'start', null);
au.add('ada', 'ada@example.com', 'ada-pass'); au.add('mat', 'mat@example.com', 'mat-pass'); au.add('str', 'stranger@example.com', 'str-pass');
await owner('PUT', '', { admins: { ada: true }, members: { two_of_us: { mat: 'mate' } }, people: { ada: { email: 'ada@example.com', login: 'andreabarsanti-alt', at: 1 }, mat: { email: 'mat@example.com', login: 'mat-gh', at: 1 } } });

const browser = await chromium.launch();
async function device(name, opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, ...opt.ctx }), pg = await ctx.newPage(), d = { ctx, pg, say: [], answers: [], offline: false, errors: [] };
  pg.on('dialog', x => { d.say.push(x.message()); const a = d.answers.length ? d.answers.shift() : true; a === false ? x.dismiss() : x.accept(a === true ? x.defaultValue() : a); });
  pg.on('pageerror', e => d.errors.push(name + ': ' + e.message));
  await ctx.route(u => u.hostname !== 'localhost', async route => {
    const q = route.request(), url = q.url(), host = new URL(url).host;
    if (d.offline) return route.abort();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    const send = ([status, json]) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(json) });
    if (host === 'api.github.com') return send(gh.handle(q.method(), url, q.headers(), q.postData() ? JSON.parse(q.postData()) : null));
    if (/^(identitytoolkit|securetoken|oauth2)\.googleapis\.com$/.test(host)) return send(au.handle(q.method(), url, q.headers(), q.postData()));
    if (url.startsWith(DB)) {
      if (/event-stream/.test(q.headers().accept || '')) return route.abort();
      const r = await fetch(EMU + url.slice(DB.length) + (url.includes('?') ? '&' : '?') + 'ns=' + NS, { method: q.method(), body: q.postData() || undefined });
      return route.fulfill({ status: r.status, contentType: 'application/json', headers: cors, body: await r.text() });
    }
    return route.abort();
  });
  await ctx.addInitScript(() => { window.__toasts = []; addEventListener('DOMContentLoaded', () => { const f = toast; toast = (m, ms) => { window.__toasts.push(m); f(m, ms); }; }); });
  d.go = async (q = '') => { await pg.goto(BASE + q); await pg.waitForFunction(() => typeof boot === 'function' && document.body); };
  d.ev = (f, a) => pg.evaluate(f, a);
  d.toast = t => until(async () => (await d.ev(() => (window.__toasts || []).join('|'))).includes(t), `${name}: says "${t}"`);
  d.shot = async f => { if (shots) await pg.screenshot({ path: `${shots}/${f}.png` }); };
  d.signIn = async (email, pw, pre = 'acc') => { if (pre === 'acc') await d.ev(() => openAccountModal()); await pg.fill(`#${pre}-email`, email); await pg.fill(`#${pre}-password`, pw); await pg.click(`#${pre}-password ~ button`); };
  d.sync = () => d.ev(async () => { for (let i = 0; i < 40; i++) { const r = await syncRun({ manual: true }).catch(e => ({ err: e.message })); if (!r.busy) return r; await new Promise(z => setTimeout(z, 150)); } return { err: 'busy' }; });
  return d;
}
const steps = [];
const step = (name, f) => steps.push([name, f]);
let ada, mat, eve;

step('Someone not switched works as before, with their own token', async () => {
  mat = await device('mat'); await mat.go();
  await mat.ev(t => { localStorage.setItem('rep_github_config_two_of_us', JSON.stringify({ token: t, login: 'mat-gh' })); }, MATTOK);
  await mat.go();
  await until(() => mat.ev(() => db.songs.length === 2), 'songs loaded with the own token');
  ok(await mat.ev(() => db.songs.find(s => s.id === 'a1').capo) === '3', 'own capo');
  await mat.signIn('mat@example.com', 'mat-pass');
  await until(() => mat.ev(() => fbRole === 'mate'), 'Firebase role read');
  ok(await mat.ev(() => acct() === null && getGithubConfig().token.includes('mats_own') && Object.keys(ghWho()).length === 0), 'still on the own token');
  ok(!(await mat.sync()).err, 'syncs');
});
step('The admin sets the keys and switches to the single sign-in', async () => {
  ada = await device('ada'); await ada.go();
  await ada.ev(() => localStorage.setItem('rep_github_config_two_of_us', JSON.stringify({ token: 'github_pat_ada_own_made_up', login: 'andreabarsanti-alt' })));
  await ada.go(); await ada.signIn('ada@example.com', 'ada-pass');
  await until(() => ada.ev(() => isAdmin()), 'is admin');
  await ada.ev(() => { closeModal('account-modal'); localStorage.setItem('rep_admin_secs', '{"people":true,"keys":true}'); document.querySelector('.tab-btn[data-tab=admin]').click(); });
  await until(() => ada.pg.isVisible('#adk-token'), 'the keys section shows');
  await ada.pg.fill('#adk-token', 'github_pat_readonly_made_up'); await ada.ev(() => adminKeyToken()); await ada.toast('can\'t write');
  ok(!(await owner('GET', 'secrets/github')), 'a read-only token isn\'t saved');
  await until(() => ada.pg.isVisible('#adk-token'), 'ready again');
  await ada.pg.fill('#adk-token', SHARED); await ada.pg.fill('#adk-exp', '2099-01-01'); await ada.ev(() => adminKeyToken());
  ok((await owner('GET', 'secrets/github'))?.token === SHARED, 'shared token saved');
  await ada.pg.fill('#adk-sa', '{"private_key":"x","client_email":"x","project_id":"other"}'); await ada.ev(() => adminKeyAccounts()); await ada.toast('another project');
  await ada.pg.fill('#adk-sa', au.keyFile); await ada.ev(() => adminKeyAccounts());
  ok((await owner('GET', 'secrets/accounts'))?.project === 'two-of-us-live', 'account key saved after Google accepted it') || console.log(await ada.ev(() => JSON.stringify([window.__toasts, adminDoing, document.getElementById('adk-sa')?.value.length])));
  ada.answers = ['Ada', true]; await ada.ev(() => adminPersonSetup('ada'));
  ok(await ada.ev(() => acct()?.login === 'andreabarsanti-alt' && ssTok.includes('shared')), 'the admin is switched');
  ok(!(await ada.ev(() => JSON.stringify(localStorage))).includes(SHARED), 'the shared token is never saved on the device');
  ok(!(await ada.sync()).err, 'the admin syncs');
  await ada.shot('admin-people');
  await until(() => ada.ev(() => /last seen: .*\d\d:\d\d/.test(document.getElementById('admin-root').textContent)), 'People says when each was last seen');
  const seen = await owner('GET', 'people/ada/at'); await ada.ev(() => { seenAt = 1; seenNote(); });
  await until(async () => (await owner('GET', 'people/ada/at')) > seen, 'coming back to the app counts as seen');
});
step('Adding a person who has no GitHub', async () => {
  await ada.pg.fill('#adp-name', 'Bèa Rossi'); await ada.pg.fill('#adp-email', 'bea@example.com');
  ok(await ada.pg.inputValue('#adp-login') === 'bea-rossi', 'short name suggested');
  await ada.pg.fill('#adp-pw', 'first-pass'); await ada.pg.selectOption('#adp-band', 'loose_ends'); await ada.ev(() => adminPersonAdd());
  const uid = Object.keys(au.users).find(u => au.users[u].email === 'bea@example.com');
  ok(uid && (await owner('GET', 'users/' + uid))?.login === 'bea-rossi' && (await owner('GET', 'members/loose_ends/' + uid)) === 'mate', 'account, short name and role');
  ok(JSON.parse(gh.files('Repertoire-data', 'data')['band_loose_ends.json']).members['bea-rossi'] === 'mate', 'and in the band file, for older apps');
  ok(gh.log('Repertoire-data', 'data')[0].author.name === 'Ada', 'the history says Ada did it');
  await ada.pg.fill('#adp-name', 'Bea Two'); await ada.pg.fill('#adp-login', 'Bea-Rossi'); await ada.pg.fill('#adp-email', 'b2@example.com'); await ada.ev(() => adminPersonAdd()); await ada.toast('already has this short name');
  await ada.pg.fill('#adp-login', 'bea-two'); await ada.pg.fill('#adp-email', 'bea@example.com'); await ada.ev(() => adminPersonAdd()); await ada.toast('already an account');
});
step('They sign in on a new device and get their band', async () => {
  eve = await device('bea'); await eve.go();
  ok(await eve.ev(() => IS_GUEST), 'starts as a guest'); await eve.shot('sign-in');
  await eve.signIn('bea@example.com', 'wrong', 'gst'); await until(() => eve.ev(() => document.getElementById('gst-err').textContent === 'Wrong email or password'), 'wrong password said');
  await eve.signIn('bea@example.com', 'first-pass', 'gst');
  await until(() => eve.ev(() => !IS_GUEST && PROFILE === 'loose_ends' && db.songs.length === 1 && db.songs[0].title === 'Gamma'), 'opens their own band with its songs');
  await until(() => eve.ev(() => liveIsMate() && !iAmLead() && !isAdmin()), 'as a mate');
  await until(() => eve.ev(() => !syncBusy && syncBaseOk()), 'first sync done');
  await eve.ev(() => { db.songs[0].capo = '2'; db.songs[0].title = 'Gamma new'; save(); });
  const r = await eve.sync(); ok(!r.err && r.toAdmin === 1 && !r.proposed, 'title goes to the admin: ' + JSON.stringify(r.err || r));
  const f = gh.files('Repertoire-personal', 'user/bea-rossi');
  ok(JSON.parse(f['user_loose_ends_bea-rossi.json']).songs.c3.capo === '2', 'own capo in own file');
  ok(gh.log('Repertoire-personal', 'user/bea-rossi').filter(c => c.path).every(c => c.author.name === 'Bèa Rossi'), 'saved under their name');
  ok(JSON.parse(gh.files('Repertoire-data', 'data')['songs.json']).songs.c3.title === 'Gamma', 'the shared song is untouched');
  ok(JSON.parse(gh.files('Repertoire-data', 'data')['band_loose_ends.json']).songs.c3.ver?.title === 'Gamma new' && await eve.ev(() => syncPend.length === 0), 'the band has the mate\'s version meanwhile');
  await eve.ev(() => { db.songs[0].key = 'B'; save(); }); const r2 = await eve.sync(); ok(!r2.err && r2.proposed === 1 && r2.toAdmin === 1 && JSON.parse(gh.files('Repertoire-data', 'data')['band_loose_ends.json']).songs.c3.key === 'A', 'the band key still goes to the leads');
  await eve.ev(() => localDiscard('s:c3')); const r3 = await eve.sync(); ok(!r3.err && !r3.proposed && r3.toAdmin === 1, 'discarding the key leaves the title waiting: ' + JSON.stringify(r3));
  ok(!(await eve.ev(() => JSON.stringify(localStorage))).includes(SHARED), 'no token on the device');
});
step('The lead accepts the proposal; a forged one is refused', async () => {
  await ada.go('?profile=loose_ends');
  await until(() => ada.ev(() => propItems.some(p => p.data.by === 'bea-rossi' && p.data.status === 'open')), 'the proposal arrives');
  const forged = JSON.parse(JSON.stringify(await ada.ev(() => propItems[0].data)));
  gh.handle('PUT', 'https://api.github.com/repos/repertoire-bands/Repertoire-personal/contents/proposals/loose_ends/forged.json', { authorization: 'token ' + MATTOK }, { branch: 'user/bea-rossi', message: 'x', content: Buffer.from(JSON.stringify({ ...forged, at: '2020-01-01' })).toString('base64') });
  await ada.ev(async () => { await proposalsRefresh(true); await openProposalsModal(); });
  const decide = at => ada.ev(async at => { const k = propItems.findIndex(p => (p.data.at === '2020-01-01') === at); await proposalDecide(k, true); }, at);
  const ready = () => until(() => ada.ev(() => !propBusy && propItems.length === 2 && propCur && !!document.getElementById('pp-1-0-do')), 'the review shows');
  await ready();
  await decide(true); await ada.toast('was written by mat-gh');
  await ready(); await decide(false);
  await until(() => JSON.parse(gh.files('Repertoire-data', 'data')['songs.json']).songs.c3.title === 'Gamma new', 'accepted into the band');
  await eve.sync(); ok(await eve.ev(() => db.songs[0].title === 'Gamma new' && syncPend.length === 0), 'and back with the mate');
});
step('A lead changes songs: the band has them, the admin decides', async () => {
  const uid = Object.keys(au.users).find(u => au.users[u].email === 'bea@example.com'), DATA = 'https://api.github.com/repos/repertoire-bands/Repertoire-data/contents/', data = f => JSON.parse(gh.files('Repertoire-data', 'data')[f]);
  const editBand = f => { const b = data('band_loose_ends.json'); f(b); b.rev++; const put = JSON.stringify(b, null, 1), sha = gh.handle('GET', DATA + 'band_loose_ends.json?ref=data', { authorization: 'token ' + SHARED })[1].sha; gh.handle('PUT', DATA + 'band_loose_ends.json', { authorization: 'token ' + SHARED }, { branch: 'data', message: 'x', sha, content: Buffer.from(put).toString('base64') }); };
  editBand(b => { b.songs.a1 = { key: 'G' }; }); await owner('PUT', `members/loose_ends/${uid}`, 'lead');
  await eve.go('?profile=loose_ends'); await until(() => eve.ev(() => fbRole === 'lead'), 'role read'); await eve.ev(() => myBandsRefresh()); await eve.sync(); await until(() => eve.ev(() => iAmLead() && !isAdmin() && !syncBusy && db.songs.length === 2), 'a lead now, not an admin');
  const pend = () => eve.ev(() => { syncLocalRefresh(); renderLocalTab(); return document.getElementById('local-root').textContent; });
  await eve.ev(() => { const a = db.songs.find(s => s.id === 'a1'); a.title = 'Alpha two'; a.key = 'A'; a.crd = crdInKey(a.crd, 'G', 'A'); a.dur = 240; db.songs.find(s => s.id === 'c3').title = 'Gamma three'; save(); });
  let r = await eve.sync(); ok(!r.err && r.toAdmin === 2 && r.proposed === 0, 'both go to the admin: ' + JSON.stringify(r));
  const LE = () => data('band_loose_ends.json').songs, inLE = () => ada.ev(() => db.songs.find(s => s.id === 'a1')?.title);
  ok(JSON.stringify(Object.keys(JSON.parse(Object.entries(gh.files('Repertoire-personal', 'user/bea-rossi')).find(([f]) => /_shared\/[^/]+\.json$/.test(f))[1]).ops.find(o => o.id === 'a1').changes)) === '["title"]', 'only the title: a new band key doesn\'t touch the sheet');
  ok(data('songs.json').songs.a1.title === 'Alpha' && data('songs.json').songs.c3.title === 'Gamma new' && LE().c3.ver?.title === 'Gamma three', 'the songs aren\'t changed, even the one only this band plays');
  ok(LE().a1.key === 'A' && LE().a1.dur === 240 && JSON.stringify(LE().a1.ver) === '{"title":"Alpha two"}', 'the band\'s file has its fields and its version');
  ok(await eve.ev(() => db.songs.find(s => s.id === 'a1').title === 'Alpha two') && !/Alpha|Gamma/.test(await pend()), 'the lead has it and nothing is left to send');
  const commits = gh.log('Repertoire-personal', 'user/bea-rossi').length; r = await eve.sync(); ok(!r.err && gh.log('Repertoire-personal', 'user/bea-rossi').length === commits, 'syncing again sends nothing new');
  await ada.go('?profile=loose_ends'); ok(!(await ada.sync()).err && await inLE() === 'Alpha two' && LE().a1.ver?.title === 'Alpha two' && data('songs.json').songs.a1.title === 'Alpha', 'someone else in the band sees it, and their sync leaves it waiting');
  const tab = async () => { await eve.ev(async () => { await proposalsRefresh(true); document.querySelector('.tab-btn[data-tab=proposals]').click(); renderMateProposalsTab(); }); return eve.ev(() => document.getElementById('proposals-root').textContent); };
  ok(/Waiting for the admin/.test(await tab()), 'and their Proposals tab says it waits'); await eve.shot('lead-waiting');
  // The admin, with the other band open
  const review = async () => { await ada.go('?profile=two_of_us'); await until(() => ada.ev(() => isAdmin() && propOpenForMe().length === 1), 'the admin sees it from any band'); await ada.ev(() => openProposalsModal()); await until(() => ada.ev(() => !!propCur && !!document.querySelector('#prop-body .prop-tbl')), 'the review shows'); };
  const decide = f => ada.ev(f => { const k = propItems.findIndex(p => p.data.status === 'open'); if (f !== 'copy') return proposalDecide(k, f); propItems[k].data.ops.forEach((op, j) => { document.getElementById(`pp-${k}-${j}-do`).value = op.id === 'a1' ? 'copy' : 'no'; }); return proposalDecide(k, true); }, f);
  const edit = (f, v) => eve.ev(([f, v]) => { const s = db.songs.find(s => s.title.startsWith('Alpha')); s[f] = v; save(); }, [f, v]);
  await review(); ok(await inLE() === 'Alpha', 'the other band has the old one'); ok(/Two of Us, Loose Ends|Loose Ends, Two of Us/.test(await ada.ev(() => document.getElementById('prop-body').textContent)), 'with the bands that play it'); await ada.shot('admin-shared');
  const band = JSON.stringify(data('band_two_of_us.json')); await decide(true);
  ok(data('songs.json').songs.a1.title === 'Alpha two' && data('songs.json').songs.c3.title === 'Gamma three' && !LE().a1.ver && JSON.stringify(data('band_two_of_us.json')) === band, 'accepted into the shared song, the band\'s version is gone');
  r = await eve.sync(); ok(!r.err && !r.toAdmin && await eve.ev(() => syncPend.length === 0 && db.songs.find(s => s.id === 'a1').title === 'Alpha two'), 'the band goes on with it');
  // Refused: it disappears
  await edit('tags', 'nope'); await eve.sync(); ok(LE().a1.ver?.tags === 'nope', 'waiting again'); await review(); await decide(false);
  r = await eve.sync(); ok(!r.err && !r.toAdmin && !LE().a1.ver && await eve.ev(() => syncPend.length === 0 && !db.songs.find(s => s.id === 'a1').tags), 'refused: back to the shared version');
  // Taken back, and changed back by hand
  const open = () => Object.keys(gh.files('Repertoire-personal', 'user/bea-rossi')).filter(f => /^proposals\/_shared\/[^/]+\.json$/.test(f)).length;
  await edit('tags', 'nope'); await eve.sync(); ok(open() === 1 && LE().a1.ver?.tags === 'nope', 'the same change can be asked again'); await tab(); await eve.ev(() => proposalTakeBack(propItems.findIndex(p => p.data.status === 'open' && p.data.to === 'admin')));
  await eve.sync(); ok(!open() && !LE().a1.ver && await eve.ev(() => !db.songs.find(s => s.id === 'a1').tags), 'taken back');
  await edit('tags', 'x'); await eve.sync(); await edit('tags', ''); await eve.sync(); ok(!open() && !LE().a1.ver, 'changing it back by hand withdraws it');
  // The band's own copy
  await eve.ev(() => { const s = db.songs.find(s => s.id === 'a1'); s.capo = '4'; s.crd = crdInKey(s.crd, playKeyFor({ ...s, capo: '' }, db.tuneUp), playKeyFor(s, db.tuneUp)); db.setlists.push({ id: 'slx', name: 'Gig', type: 'generic', items: [{ type: 'song', songId: 'a1' }] }); save(); });
  await eve.ev(() => { db.songs.find(s => s.id === 'c3').title = 'Gamma no'; save(); }); await edit('title', 'Alpha ours'); r = await eve.sync(); ok(!r.err && open() === 1, 'one more waits'); await review(); await decide('copy');
  const id = Object.keys(LE()).find(k => data('songs.json').songs[k]?.copyOf === 'a1');
  ok(id && data('songs.json').songs[id].title === 'Alpha ours' && data('songs.json').songs.a1.title === 'Alpha two' && !LE().a1 && data('band_loose_ends.json').setlists[0].items[0].songId === id, 'the band has its own copy, in its setlist too; the shared song is untouched');
  ok(!LE().c3.ver && data('songs.json').songs.c3.title === 'Gamma three', 'the other song in the same proposal is refused');
  r = await eve.sync(); ok(!r.err && !r.held && await eve.ev(id => db.songs.length === 2 && db.songs.find(s => s.id === id)?.capo === '4' && syncPend.length === 0, id), 'the lead gets the copy, with their capo'); ok(/its own copy now/.test(await tab()), 'and the answer says so');
  await edit('title', 'Alpha mine'); r = await eve.sync(); ok(!r.err && r.toAdmin === 1 && LE()[id].ver?.title === 'Alpha mine', 'the copy follows the same rule'); await tab(); await eve.ev(() => proposalTakeBack(propItems.findIndex(p => p.data.status === 'open' && p.data.to === 'admin')));
  await eve.ev(() => { db.songs.push({ id: 'new1', title: 'Brand new', artist: '', tags: '', origKey: 'C', key: 'C', capo: '', crd: 'C' }); save(); }); r = await eve.sync(); ok(!r.err && !r.toAdmin && data('songs.json').songs.new1?.title === 'Brand new', 'a new song goes straight in');
  // The admin edits directly
  await ada.ev(() => { db.songs.find(s => s.id === 'a1').title = 'Alpha'; save(); }); r = await ada.sync(); ok(!r.err && !r.toAdmin && data('songs.json').songs.a1.title === 'Alpha', 'the admin\'s own edits go straight in');
  editBand(b => { delete b.songs[id]; delete b.songs.new1; b.setlists = []; }); await owner('PUT', `members/loose_ends/${uid}`, 'mate'); await eve.go('?profile=loose_ends'); await until(() => eve.ev(() => liveIsMate()), 'role read'); await eve.ev(() => myBandsRefresh()); await eve.sync(); await until(() => eve.ev(() => !iAmLead() && db.songs.length === 1), 'a mate again');
  await ada.go('?profile=loose_ends');
});
step('Changing your own password', async () => {
  const two = await device('bea2'); await two.go('?profile=loose_ends'); await two.signIn('bea@example.com', 'first-pass', 'gst'); await until(() => two.ev(() => !IS_GUEST && db.songs.length === 1), 'a second device signed in');
  await eve.ev(() => { openAccountModal(); pwChangeOpen(); }); await eve.shot('account');
  const go = async (a, b, c) => { await eve.pg.fill('#acc-pw-old', a); await eve.pg.fill('#acc-pw-new', b); await eve.pg.fill('#acc-pw-again', c); await eve.ev(() => pwChange()); return eve.ev(() => document.getElementById('acc-pw-err').textContent); };
  ok(await go('nope', 'second-pass', 'second-pass') === 'The current password is wrong', 'needs the current one');
  ok(/too short/.test(await go('first-pass', 'abc', 'abc')), 'six characters'); ok(/different/.test(await go('first-pass', 'second-pass', 'second-pasS')), 'typed twice');
  await go('first-pass', 'second-pass', 'second-pass'); await eve.toast('Password changed');
  ok(Object.values(au.users).find(u => u.email === 'bea@example.com').password === 'second-pass', 'changed'); ok(!(await eve.sync()).err, 'this device goes on');
  await two.go('?profile=loose_ends'); await until(() => two.ev(() => !acct() && !liveSignedIn()), 'the other device is signed out'); ok(await two.ev(() => db.songs.length === 1), 'and keeps its songs');
  await two.ev(() => syncNow()); ok(await two.pg.isVisible('#acc-password'), 'Sync asks to sign in'); await two.shot('sync-signed-out');
  await two.pg.fill('#acc-email', 'bea@example.com'); await two.ev(() => pwForgot('acc-email')); ok(au.mails.some(m => m[0] === 'PASSWORD_RESET' && m[1] === 'bea@example.com'), 'forgotten password sends the link');
  await two.ctx.close();
});
step('No connection, and a replaced token', async () => {
  eve.offline = true; await eve.pg.reload().catch(() => {}); await until(() => eve.ev(() => db.songs.length === 1 && acct()?.login === 'bea-rossi'), 'offline: songs and who you are are there');
  ok(/connection|fetch/i.test((await eve.sync()).err), 'sync says why'); eve.offline = false; ok(!(await eve.sync()).err, 'and works again after');
  delete gh.tokens[SHARED]; gh.tokens[SHARED2] = { login: 'andreabarsanti-alt' };
  ok(/expired or was removed/.test((await eve.sync()).err), 'an expired token is explained');
  await owner('PUT', 'secrets/github', { token: SHARED2, expires: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), at: 1 });
  ok(!(await eve.sync()).err, 'the new token is picked up by itself');
  await ada.go('?profile=loose_ends'); await ada.toast('expires in'); 
});
step('Switching someone from before keeps their files', async () => {
  await ada.ev(() => document.querySelector('.tab-btn[data-tab=admin]').click()); await until(() => ada.pg.isVisible('#adp-name'), 'admin tab');
  ada.answers = ['Mat', true]; ada.say = []; await ada.ev(() => adminPersonSetup('mat'));
  ok((await owner('GET', 'users/mat')).login === 'mat-gh', 'the GitHub login is the short name');
  await mat.go(); await until(() => mat.ev(() => acct()?.name === 'Mat' && ssTok.length > 0), 'their device switches by itself');
  ok(await mat.ev(() => db.songs.find(s => s.id === 'a1').capo) === '3', 'capo kept'); ok(!(await mat.sync()).err, 'syncs'); ok(!mat.say.some(t => /Replace it/.test(t)), 'nothing asked');
});
step('Someone else signs in on a device', async () => {
  await mat.ev(() => { db.songs[0].capo = '5'; save(); syncLocalRefresh(); liveSignOut(); }); ok(mat.say.some(t => /1 change not sent/.test(t)), 'signing out mentions unsent changes');
  mat.answers = [false]; await mat.signIn('bea@example.com', 'second-pass'); await until(() => mat.say.some(t => /copy of the songs/.test(t)), 'asks whose copy to keep') || console.log(mat.say, await mat.ev(() => JSON.stringify([location.href, acct(), liveSignedIn(), ssErr, !!ssBusy, window.__toasts, document.getElementById('acc-err')?.textContent, document.getElementById('acc-email')?.value, document.getElementById('acc-password')?.value, syncErr]))); await until(() => mat.ev(() => !liveSignedIn()), 'saying no signs them out'); ok(await mat.ev(() => db.songs.length === 2), 'and the songs stay');
  ok(mat.say.some(t => /mat-gh's copy/.test(t) && /1 change made here/.test(t)), 'the question names whose copy and the unsent change');
  mat.answers = [true]; await mat.signIn('bea@example.com', 'second-pass');
  await until(() => mat.ev(() => acct()?.login === 'bea-rossi' && PROFILE === 'loose_ends' && db.songs.length === 1 && !localStorage.getItem('rep_github_config_two_of_us') && !localStorage.getItem('rep_v2_two_of_us')), 'saying yes starts from their own copy') || console.log(await mat.ev(() => JSON.stringify([location.href, IS_GUEST, acct(), Object.keys(localStorage), db.songs.map(s => s.title), fbRole, ssErr, window.__toasts, document.getElementById('acc-err')?.textContent, document.getElementById('acc-password')?.value, document.getElementById('acc-email')?.value])), mat.say.length, mat.answers);
  ok(JSON.parse(gh.files('Repertoire-personal', 'user/mat-gh')['user_two_of_us_mat-gh.json']).songs.a1.capo === '3', 'the other person\'s file is untouched');
});
step('Admin powers', async () => {
  const uid = Object.keys(au.users).find(u => au.users[u].email === 'bea@example.com'), call = (f, ...a) => { ada.answers = a; return ada.ev(([f, u]) => window.eval(f)(u), [f, uid]); };
  await call('adminPersonPassword', 'third-pass'); ok(au.users[uid].password === 'third-pass', 'sets a password');
  await call('adminPersonEmail', 'bea2@example.com', true); ok(au.users[uid].email === 'bea2@example.com', 'changes the email');
  await call('adminPersonName', 'Bea'); ok((await owner('GET', `users/${uid}/name`)) === 'Bea', 'changes the name');
  await call('adminPersonBlock', false); ok(!au.users[uid].disabled, 'blocking asks first');
  await eve.go('?profile=loose_ends'); await eve.signIn('bea2@example.com', 'third-pass'); await until(() => eve.ev(() => !!ssTok), 'signed in with the new email and password');
  await call('adminPersonBlock', true); ok(au.users[uid].disabled && (await owner('GET', `users/${uid}/blocked`)) === true, 'blocks');
  await eve.ev(() => ssLoad(true)); ok(await eve.ev(() => !ssTok && !acct()), 'a blocked person loses the token at once');
  await call('adminPersonBlock'); ok(!au.users[uid].disabled && !(await owner('GET', `users/${uid}/blocked`)), 'unblocks');
  await call('adminPersonAdmin', true); ok((await owner('GET', 'admins/' + uid)) === true, 'makes an admin'); await call('adminPersonAdmin', true); ok(!(await owner('GET', 'admins/' + uid)), 'and takes it back');
  await ada.shot('admin-end');
  await call('adminPersonDelete', false); ok(au.users[uid], 'deleting asks first');
  await call('adminPersonDelete', true); ok(!au.users[uid] && !(await owner('GET', 'users/' + uid)) && !(await owner('GET', 'members/loose_ends/' + uid)) && !(await owner('GET', 'people/' + uid)), 'deletes the account, role and entry');
  ok(!JSON.parse(gh.files('Repertoire-data', 'data')['band_loose_ends.json']).members['bea-rossi'], 'and the band file\'s entry'); ok(gh.files('Repertoire-personal', 'user/bea-rossi'), 'their files stay');
  await ada.ev(() => adminPersonDelete('ada')); await ada.ev(() => adminPersonBlock('ada')); await ada.ev(() => adminPersonAdmin('ada')); ok(au.users.ada && !au.users.ada.disabled && (await owner('GET', 'admins/ada')) === true, 'never yourself');
});
step('A stranger with an account gets nothing', async () => {
  const s = await device('stranger'); await s.go(); await s.signIn('stranger@example.com', 'str-pass', 'gst');
  await until(() => s.ev(() => /isn't set up/.test(document.getElementById('gst-err').textContent)), 'told to ask the admin'); ok(await s.ev(() => !ssTok && !acct() && IS_GUEST), 'no token');
  const it = await s.ev(async () => { setAppLang('it'); await new Promise(r => setTimeout(r, 400)); return document.getElementById('guest-panel').innerText; }); if (process.env.V) console.log(it);
  await s.ctx.close();
});
for (const [name, f] of steps) { console.log('·', name); try { await f(); } catch (e) { bad++; console.log('FAIL', name, '—', e.message.split('\n').slice(0, 3).join(' ')); } }
const errs = [ada, mat, eve].flatMap(d => d?.errors || []); ok(!errs.length, 'no script errors: ' + [...new Set(errs)].join(' | '));
await browser.close(); web.close();
console.log(`${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
