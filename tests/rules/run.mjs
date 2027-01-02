// Tests the database rules in FIREBASE_SETUP.md on Firebase's local emulator (never the real database).
// Needs Java. Start the emulator, then run this:
//   curl -O https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar
//   java -jar firebase-database-emulator-v4.11.2.jar --port 9000 &
//   node tests/rules/run.mjs
import { readFileSync } from 'node:fs';
const md = readFileSync(new URL('../../FIREBASE_SETUP.md', import.meta.url), 'utf8');
const rules = /```json\n([\s\S]*?)\n```/.exec(md)[1].replace('YOUR_EMAIL', 'admin@example.com');
JSON.parse(rules);

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000', ns = 'demo-repertoire-default-rtdb';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = uid => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, uid, email: uid + '@example.com', iat: 1, exp: 9e9, aud: 'demo-repertoire', iss: 'https://securetoken.google.com/demo-repertoire' })}.`;
async function call(who, method, path, body) {
  const auth = who === 'owner' || !who ? '' : '&auth=' + jwt(who);
  const r = await fetch(`http://${host}/${path}.json?ns=${ns}${auth}`, { method, headers: who === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => null) };
}
const set = await fetch(`http://${host}/.settings/rules.json?ns=${ns}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });
if (!set.ok) { console.log('The rules were refused: ' + await set.text()); process.exit(1); }
const now = { '.sv': 'timestamp' }, TOKEN = 'github_pat_made_up_0123456789';
await call('owner', 'PUT', '', {
  admins: { admin: true },
  members: { band_a: { lead: 'lead', mate: 'mate', blocked: 'mate', oldmate: 'mate' } },
  users: { admin: { login: 'boss', name: 'Boss' }, lead: { login: 'lea', name: 'Lea' }, mate: { login: 'mat', name: 'Mat' }, blocked: { login: 'blo', name: 'Blo', blocked: true } },
  people: { mate: { email: 'mate@example.com', at: 1 }, stranger: { email: 's@example.com', at: 1 } },
  secrets: { github: { token: TOKEN, expires: '2027-12-01', at: 1 }, accounts: { email: 'x', key: 'k', project: 'p', at: 1 } },
});
let bad = 0, n = 0;
async function check(who, method, path, allowed, body) {
  const r = await call(who, method, path, body); n++;
  if (r.ok !== allowed) { bad++; console.log(`FAIL ${who || 'signed out'} ${method} ${path}: ${r.status}, expected ${allowed ? 'allowed' : 'refused'}`); }
}
const all = [null, 'stranger', 'oldmate', 'blocked', 'mate', 'lead', 'admin'];
for (const w of all) {
  await check(w, 'GET', 'secrets/github', ['mate', 'lead', 'admin'].includes(w));
  await check(w, 'GET', 'secrets/accounts', w === 'admin');
  await check(w, 'GET', 'secrets', false);
  await check(w, 'GET', 'users', w === 'admin');
  await check(w, 'GET', 'users/mate', ['mate', 'admin'].includes(w));
  await check(w, 'GET', 'people', w === 'admin');
  await check(w, 'GET', '', false);
}
for (const w of all.filter(x => x !== 'admin')) {
  await check(w, 'PUT', 'secrets/github', false, { token: TOKEN, at: now });
  await check(w, 'PUT', 'secrets/accounts', false, { email: 'x', key: 'k', project: 'p', at: now });
  await check(w, 'PUT', `users/${w || 'x'}`, false, { login: 'boss', name: 'Me' });
  await check(w, 'PUT', `users/${w || 'x'}/blocked`, false, false);
  await check(w, 'PUT', `admins/${w || 'x'}`, false, true);
  await check(w, 'PUT', `members/band_a/${w || 'x'}`, false, 'lead');
  await check(w, 'DELETE', 'people/admin', false);
  if (w !== 'mate') await check(w, 'DELETE', 'people/mate', false);
}
await check('stranger', 'PUT', 'people/stranger', true, { email: 's@example.com', at: now });
await check('stranger', 'PUT', 'people/stranger/at', true, now);   // last seen
await check('mate', 'PUT', 'people/stranger/at', false, now);
await check('admin', 'PUT', 'people/mate', false, { email: 'other@example.com', at: now });   // only removing
await check('admin', 'PUT', 'secrets/github', true, { token: TOKEN, expires: '2028-01-31', at: now });
await check('admin', 'PUT', 'secrets/github', false, { token: 'short', at: now });
await check('admin', 'PUT', 'secrets/github', false, { token: TOKEN, expires: 'soon', at: now });
await check('admin', 'PUT', 'secrets/accounts', true, { email: 'x', key: 'k', project: 'p', at: now });
await check('admin', 'PUT', 'users/new1', true, { login: 'new-1', name: 'New One' });
await check('admin', 'PUT', 'users/new1', false, { login: 'bad/name', name: 'New One' });
await check('admin', 'PUT', 'users/new1', false, { login: 'ok', name: 'New', extra: 1 });
await check('admin', 'PATCH', '', true, { 'users/new1/blocked': true, 'members/band_a/new1': 'mate' });
await check('new1', 'GET', 'secrets/github', false);
await check('admin', 'PATCH', '', true, { 'users/mate': null, 'people/mate': null, 'members/band_a/mate': null, 'admins/mate': null });
await check('mate', 'GET', 'secrets/github', false);
// 📡 Lead in a band: any member, one at a time.
const lead = (uid, app = 'app-' + uid) => ({ uid, app, name: uid, at: now }), cur = { id: 's1', title: 'One', at: now, by: 'x' }, F = 'follow/band_a';
await call('owner', 'PATCH', '', { 'members/band_a/mate2': 'mate', 'members/band_a/lead': 'lead', 'users/blocked2': { login: 'b2', name: 'B2', blocked: true }, 'members/band_a/blocked2': 'mate' });
for (const w of [null, 'stranger']) { await check(w, 'PATCH', F, false, { lead: lead(w || 'x'), cur }); await check(w, 'GET', F, false); }
await check('lead', 'PATCH', F, true, { cur, songs: null, want: null });                     // an app from before: no `lead` yet
await check('mate2', 'PATCH', F, true, { lead: lead('mate2'), cur, songs: null, want: null });
await check('mate2', 'PATCH', F, false, { lead: lead('lead'), cur });                         // not in someone else's name
await check('mate2', 'PUT', F + '/lead/at', true, now);
await check('mate2', 'PUT', F + '/cur/pos', true, { id: 's1', f: 0.5 });
await check('mate2', 'PUT', F + '/songs/s1', true, { id: 's1' });
await check('lead', 'PUT', F + '/want/lead', true, { id: 's1', at: now });
await check('oldmate', 'PUT', F + '/want/lead', false, { id: 's1', at: now });
await check('lead', 'PATCH', F, false, { cur, songs: null, want: null });                     // someone else is leading
await check('lead', 'PUT', F + '/lead', false, null);
await check('lead', 'PATCH', F, true, { lead: lead('lead'), cur: null, songs: null, want: null });   // takes over
await check('mate2', 'PUT', F + '/lead/at', false, now);
await check('mate2', 'PUT', F + '/cur', false, cur);
await check('lead', 'PATCH', F, true, { lead: null, cur: null, songs: null, want: null });
// 🌍 Global lead: anyone with an account from the admin; public to read.
const G = 'gfollow/live', gl = (uid, extra = {}) => ({ ['leads/' + uid]: { name: uid, band: 'band_a', title: 'One', at: now, ...extra }, ['songs/' + uid]: { ...cur, song: { id: 's1', crd: 'C' } } });
await check(null, 'PATCH', G, false, gl('x'));
await check('stranger', 'PATCH', G, false, gl('stranger'));
await check('blocked2', 'PATCH', G, false, gl('blocked2'));
await check('mate2', 'PATCH', G, true, gl('mate2'));                                           // not switched: goes by their band
await check('mate2', 'PATCH', G, false, gl('mate2', { band: 'band_b' }));
await check('mate2', 'PATCH', G, false, gl('lead'));
await check('lead', 'PATCH', G, true, gl('lead'));
await check('new1', 'PATCH', G, false, gl('new1'));                                            // blocked above
await check('admin', 'PATCH', G, true, gl('admin'));
await check('lead', 'PATCH', G, false, gl('lead', { email: 'x' }));
await check('lead', 'PUT', G + '/leads/lead/at', true, now);
await check('lead', 'PUT', G + '/songs/lead/pos', true, { id: 's1', f: 0.5, t: 1 });
await check('lead', 'PUT', G + '/songs/lead/junk', false, 1);
await check('lead', 'PUT', G + '/cur', false, cur);
await check(null, 'GET', G + '/leads', true);
await check(null, 'GET', G + '/songs/lead', true);
await check(null, 'GET', G + '/apps', false);
await check('lead', 'PATCH', G, true, { 'leads/lead': null, 'songs/lead': null });
await check('lead', 'PUT', G + '/leads/lead/at', false, now);
await check('lead', 'PUT', G + '/songs/lead', false, cur);                                     // not leading
await check('admin', 'PATCH', G, true, { 'leads/mate2': null, 'songs/mate2': null });
// What was there before still works.
await check(null, 'GET', 'gigs/band_a/info', true);
await check('lead', 'PUT', 'gigs/band_a/info', true, { open: true });
await check('oldmate', 'PUT', 'gigs/band_a/info', false, { open: true });
await check('oldmate', 'GET', 'gigs/band_a/requests', true);
await check('stranger', 'GET', 'gigs/band_a/requests', false);
console.log(`${n - bad} of ${n} rule checks passed`);
process.exit(bad ? 1 : 0);
