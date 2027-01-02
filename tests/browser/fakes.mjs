// Stand-ins for GitHub and Google's sign-in, for signin.mjs. Everything is made up and in memory; the
// database is Firebase's local emulator with the real rules. Nothing here reaches the real services.
import { createHash, createVerify, generateKeyPairSync, randomUUID } from 'node:crypto';
const sha1 = s => createHash('sha1').update(s).digest('hex');
const b64u = o => Buffer.from(JSON.stringify(o)).toString('base64url');

export class FakeGitHub {
  constructor() { this.repos = {}; this.tokens = {}; this.commits = {}; this.calls = 0; }
  repo(name, branch, files) { this.repos[name] = { [branch]: this.commit(name, files, null, 'start', null) }; }
  commit(repo, files, parent, message, author, path) {
    const id = sha1(repo + Object.entries(files).map(([k, v]) => k + v).join() + parent + message + Math.random());
    this.commits[id] = { id, files, parent, message, author, path }; return id;
  }
  files(repo, ref) { const c = this.commits[this.repos[repo][ref] || ref]; return c ? c.files : null; }
  log(repo, branch) { const out = []; let c = this.commits[this.repos[repo][branch]]; while (c) { out.push(c); c = this.commits[c.parent]; } return out; }
  handle(method, url, headers, body) {
    this.calls++;
    const u = new URL(url), who = this.tokens[(headers.authorization || '').replace(/^token /, '')];
    if (!who) return [401, { message: 'Bad credentials' }];
    if (u.pathname === '/user') return [200, { login: who.login }];
    const m = /^\/repos\/repertoire-bands\/([^/]+)(\/.*)?$/.exec(u.pathname); if (!m || !this.repos[m[1]]) return [404, { message: 'Not Found' }];
    const name = m[1], repo = this.repos[name], rest = decodeURIComponent(m[2] || '');
    if (!rest) return [200, { name }];
    if (method !== 'GET' && who.readonly) return [403, { message: 'Resource not accessible by personal access token' }];
    let x;
    if (rest === '/git/blobs' && method === 'POST') return [201, { sha: sha1(body.content) }];
    if ((x = /^\/git\/ref\/heads\/(.+)$/.exec(rest))) return repo[x[1]] ? [200, { object: { sha: repo[x[1]] } }] : [404, {}];
    if ((x = /^\/git\/matching-refs\/heads\/(.*)$/.exec(rest))) return [200, Object.keys(repo).filter(b => b.startsWith(x[1])).map(b => ({ ref: 'refs/heads/' + b }))];
    if (rest === '/git/refs' && method === 'POST') { repo[body.ref.replace('refs/heads/', '')] = body.sha; return [201, {}]; }
    if (rest === '/commits') return [200, this.log(name, u.searchParams.get('sha')).filter(c => c.path === u.searchParams.get('path')).slice(0, 1).map(c => ({ sha: c.id, author: c.author?.login ? { login: c.author.login } : null, commit: { author: { name: c.author?.name, email: c.author?.email }, message: c.message } }))];
    if ((x = /^\/contents\/(.*)$/.exec(rest))) {
      const path = x[1], branch = method === 'GET' ? u.searchParams.get('ref') || 'main' : body.branch, files = this.files(name, branch);
      if (!files) return [404, { message: 'No commit found' }];
      if (method === 'GET') {
        if (path in files && /raw/.test(headers.accept || '')) return [200, JSON.parse(files[path])];
        if (path in files) return [200, { name: path.split('/').pop(), path, sha: sha1(files[path]), encoding: 'base64', content: Buffer.from(files[path]).toString('base64') }];
        const dir = path ? path.replace(/\/$/, '') + '/' : '', list = [...new Set(Object.keys(files).filter(f => f.startsWith(dir)).map(f => f.slice(dir.length).split('/')[0]))];
        return list.length ? [200, list.map(n => ({ name: n, path: dir + n, sha: files[dir + n] ? sha1(files[dir + n]) : 'dir' }))] : [404, { message: 'Not Found' }];
      }
      const cur = path in files ? sha1(files[path]) : undefined;
      if (cur !== body.sha) return [409, { message: `${path} does not match ${body.sha}` }];
      const next = { ...files }; if (method === 'DELETE') delete next[path]; else next[path] = Buffer.from(body.content, 'base64').toString();
      const author = body.author || { login: who.login, name: who.login, email: who.login + '@example.com' };
      repo[branch] = this.commit(name, next, repo[branch], body.message, author, path);
      return [200, {}];
    }
    return [404, { message: 'no fake for ' + rest }];
  }
}
export class FakeAuth {
  constructor() {
    this.users = {}; this.mails = []; this.google = new Set();
    const k = generateKeyPairSync('rsa', { modulusLength: 2048 }); this.pub = k.publicKey;
    this.keyFile = JSON.stringify({ type: 'service_account', project_id: 'two-of-us-live', client_email: 'accounts@two-of-us-live.iam.gserviceaccount.com', private_key: k.privateKey.export({ type: 'pkcs8', format: 'pem' }) });
  }
  add(uid, email, password) { this.users[uid] = { uid, email, password, v: 1 }; }
  jwt(uid) { const at = Math.floor(Date.now() / 1000); return `${b64u({ alg: 'none', typ: 'JWT' })}.${b64u({ sub: uid, user_id: uid, uid, email: this.users[uid].email, iat: at, exp: at + 3600, aud: 'demo', iss: 'https://securetoken.google.com/demo' })}.`; }
  session(u) { return { localId: u.uid, idToken: this.jwt(u.uid), refreshToken: `${u.uid}:${u.v}`, expiresIn: '3600' }; }
  err(m) { return [400, { error: { message: m } }]; }
  handle(method, url, headers, text) {
    const u = new URL(url);
    if (u.host === 'securetoken.googleapis.com') {
      const [uid, v] = new URLSearchParams(text).get('refresh_token').split(':'), x = this.users[uid];
      if (!x) return this.err('USER_NOT_FOUND'); if (x.disabled) return this.err('USER_DISABLED'); if (+v !== x.v) return this.err('TOKEN_EXPIRED');
      return [200, { id_token: this.jwt(uid), refresh_token: `${uid}:${v}`, user_id: uid, expires_in: '3600' }];
    }
    if (u.host === 'oauth2.googleapis.com') {
      const [h, p, s] = new URLSearchParams(text).get('assertion').split('.'), c = JSON.parse(Buffer.from(p, 'base64url'));
      const ok = createVerify('RSA-SHA256').update(h + '.' + p).verify(this.pub, Buffer.from(s, 'base64url'));
      if (!ok || c.aud !== 'https://oauth2.googleapis.com/token' || c.exp - c.iat > 3600) return [400, { error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }];
      const t = randomUUID(); this.google.add(t); return [200, { access_token: t, expires_in: 3599 }];
    }
    const b = text ? JSON.parse(text) : {}, byMail = m => Object.values(this.users).find(x => x.email === m);
    const adm = /^\/v1\/projects\/two-of-us-live\/accounts(:\w+)?$/.exec(u.pathname);
    if (adm) {
      if (!this.google.has((headers.authorization || '').replace('Bearer ', ''))) return [401, { error: { message: 'UNAUTHENTICATED' } }];
      if (adm[1] === ':batchGet') return [200, { users: Object.values(this.users).map(x => ({ localId: x.uid, email: x.email, ...(x.disabled ? { disabled: true } : {}) })) }];
      if (!adm[1]) { if (byMail(b.email)) return this.err('EMAIL_EXISTS'); const uid = 'u' + randomUUID().slice(0, 8); this.add(uid, b.email, b.password); return [200, { localId: uid }]; }
      const x = this.users[b.localId]; if (!x) return this.err('USER_NOT_FOUND');
      if (adm[1] === ':delete') delete this.users[b.localId];
      else { if (b.password) { x.password = b.password; x.v++; } if (b.email) x.email = b.email; if ('disableUser' in b) x.disabled = b.disableUser; }
      return [200, {}];
    }
    const what = u.pathname.split(':')[1];
    if (what === 'signInWithPassword') { const x = byMail(b.email); if (!x || x.password !== b.password) return this.err('INVALID_LOGIN_CREDENTIALS'); return x.disabled ? this.err('USER_DISABLED') : [200, this.session(x)]; }
    if (what === 'update') { const uid = JSON.parse(Buffer.from(b.idToken.split('.')[1], 'base64url')).sub, x = this.users[uid]; if (b.password.length < 6) return this.err('WEAK_PASSWORD : Password should be at least 6 characters'); x.password = b.password; x.v++; return [200, this.session(x)]; }
    if (what === 'sendOobCode') { this.mails.push([b.requestType, b.email]); return [200, { email: b.email }]; }
    return [404, {}];
  }
}
