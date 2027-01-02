// The test cases: each takes the loaded app and an `eq(actual, expected, what)` assert.
const fixture = () => ({
  cat: { rev: 3, songs: {
    a1: { title: 'Alpha', artist: 'Artist A', tags: '', origKey: 'G', crd: '[Verse]\nG       C       D\nHello there friend\n!Riff: G C', crdKey: 'G' },
    b2: { title: 'Beta', artist: 'Artist B', tags: '', origKey: 'E', crd: 'E  A  B7\nla la la\nC#m  F#m\noh', crdKey: 'E' },
    c3: { title: 'Other band only', artist: '', tags: '', origKey: 'C', crd: 'C', crdKey: 'C' },
  } },
  band: { tuneUp: true, rev: 5, members: { me: 'lead' }, name: 'Test Band',
    songs: { a1: { key: 'G', harp: 'C' }, b2: { key: 'F' } },
    setlists: [{ id: 'sl1', name: 'Gig', type: 'generic', items: [{ type: 'section', name: 'Set 1' }, { type: 'song', songId: 'a1' }, { type: 'song', songId: 'b2' }] }] },
  user: { songs: { a1: { capo: '2', autoSecs: 200 }, b2: { capo: '1' } }, settings: {}, setlists: [] },
});
const clone = x => JSON.parse(JSON.stringify(x));
const BAD = /(^|[^A-Za-z])(E#|Fb|Cb|B#)(?![A-Za-z#b])/;

const TESTS = {
  'The reader leaves out section labels, and shows them again with the option'(app, eq) {
    const r = (x, lo, hl) => app.hlApi.renderCrdHTML(x, 0, lo, hl).replace(/<[^>]+>/g, '');
    const s = '[Intro]\n\nG  C\n\n[Verse 1]\nG    C\nHello there\nChorus:\nla [Am]la\n[Bridge x2]\n(Outro)\nbye';
    eq(r(s), 'G  C\n\nG    C\nHello there\n\nla Amla\n\nx2\n\nbye', 'one gap between the parts, a repeat stays');
    eq(r(s, true), '\nHello there\n\nla la\n\nx2\n\nbye', 'lyrics only');
    eq(r('[Intro] G D\n\n[Chorus] sing it\n[Verse] G  D\nxxxxxxx la la'), 'G D\n\nsing it\n\n        G  D\nxxxxxxx la la', 'a label in front: the chords stay over their words');
    eq(r('!Intro: G\n[G]\n[C]la\nSolo tu'), ' Intro: G\n[G]\nCla\nSolo tu', 'chords, ! lines and words aren\'t labels');
    const hl = [{ at: 'Hello there\nChorus:\n'.length, t: 'la' }];
    eq(/there<\/span>\n<span class="crd-sep"><\/span>\n<mark class="crd-hl">la<\/mark> /.test(app.hlApi.renderCrdHTML(s, 0, false, hl)), true, 'highlights stay on their words');
    app.setCrdLabels(true); eq(r(s), s.replace(/\[(?!Am)([^\]]*)\]/g, '$1').replace('[Am]', 'Am'), 'shown as before'); app.setCrdLabels(false);
  },
  'The reader draws a line between the parts, where the labels were'(app, eq) {
    const r = (x, lo) => app.hlApi.renderCrdHTML(x, 0, lo).replace(/<span class="crd-sep"><\/span>/g, '--').replace(/<[^>]+>/g, '');
    eq(r('[Intro]\nG  C\n[Verse 1]\none\n\n[Chorus]\ntwo\n[x2]\n[Bridge x2]\nthree\n[Outro]\n'), 'G  C\n--\none\n--\ntwo\nx2\n--\nx2\nthree\n', 'one per label, none at the top, the bottom or before a lone repeat');
    eq(r('one\n[Chorus] two\n[Solo] G  D'), 'one\n--\ntwo\n--\nG  D', 'a label in front of words or chords');
    eq(r('a\nb\nc\n\nd\ne\nf'), 'a\nb\nc\n--\nd\ne\nf', 'labels already taken out on paste: the blank line');
    eq(r('a\n\nb\n\nc\n[Chorus]\nd'), 'a\n\nb\n\nc\n--\nd', 'double-spaced: only where a label was');
    eq(r('[Intro]\nG  C\n[Verse]\none\n[Solo]\nG  D\n[Chorus]\ntwo\n[Outro]\nG', true), '\none\n\n--\ntwo\n', 'lyrics only: one line over hidden chords');
    app.setCrdLabels(true); eq(r('one\ntwo\nthree\n\n[Chorus]\nfour'), 'one\ntwo\nthree\n\nChorus\nfour', 'not when the labels are shown'); app.setCrdLabels(false);
  },
  'Translations travel with the shared song, and a song without one is written as before'(app, eq) {
    const f = fixture(), adm = new Set(['a1', 'b2', 'c3']), words = { it: 'Ciao\namico', en: 'Hi\nfriend' };
    const plain = app.decomposeDb(app.composeDb(f.cat, f.band, f.user), f.cat, f.band, f.user, 'me');
    eq(JSON.stringify(plain.cat.songs), JSON.stringify(f.cat.songs), 'no translation: songs.json untouched');
    // Added on this device: into songs.json, back on the next read, taken off again when emptied.
    const d = app.composeDb(f.cat, f.band, f.user), s = d.songs.find(x => x.id === 'a1');
    app.trCopy(s, { tr: { it: ' \nCiao  \r\namico\n\n', fr: '  ', en: 'Hi\nfriend' } });
    const out = app.decomposeDb(d, f.cat, f.band, f.user, 'me');
    eq(out.cat.songs.a1.tr, words, 'cleaned, empty languages left out');
    eq([out.band.songs.a1.tr, out.user.songs.a1.tr], [undefined, undefined], 'only in songs.json');
    const back = app.composeDb(out.cat, out.band, out.user), s2 = back.songs.find(x => x.id === 'a1');
    eq(s2.tr, words, 'read back');
    eq(app.followSig(s2), app.followSig(app.composeDb(f.cat, f.band, f.user).songs.find(x => x.id === 'a1')), 'not another version of the song for followers');
    app.trCopy(s2, { tr: undefined });
    eq('tr' in app.decomposeDb(back, out.cat, out.band, out.user, 'me').cat.songs.a1, false, 'removed');
    // A lead's waits for the admin, and their band has it meanwhile; so does taking one away.
    const lead = (cat, d) => { const eff = app.bandCat(cat, f.band), o = app.decomposeDb(d, clone(eff), clone(f.band), clone(f.user), 'me'); o.held = app.verSettle(o, cat, eff, f.band, d, app.sharedEdits(d, eff, o.cat), adm); return o; };
    const o1 = lead(f.cat, clone(d));
    eq([o1.held, o1.cat.songs.a1, o1.band.songs.a1.ver], [['a1'], f.cat.songs.a1, { tr: words }], 'added by a lead');
    const o2 = lead(out.cat, clone(back));
    eq([o2.cat.songs.a1.tr, o2.band.songs.a1.ver], [words, { tr: '' }], 'removed by a lead');
    eq(app.composeDb(o2.cat, o2.band, f.user).songs.find(x => x.id === 'a1').tr, undefined, 'their band sees none');
    const e2 = app.bandCat(o2.cat, o2.band), d2 = app.composeDb(o2.cat, o2.band, f.user);
    eq(app.sharedEdits(d2, e2, app.decomposeDb(d2, clone(e2), clone(o2.band), clone(f.user), 'me').cat), [], 'and the next sync has nothing more to say');
    // My songs, and what a follower gets.
    const m = app.mineEntry(s, true); eq(m.tr, words, 'a 👤 song keeps it');
    eq(app.followPayload(s).tr, words, 'sent with the song');
    eq(app.screenLyrics({ ...s, crd: '[Verse]\nG  C\nHello [G]there\nhttps://x.y/z.pdf\n\n\n\nBye' }), '[Verse]\nHello there\n\nBye', 'the original words: no chords, no links');
  },
  'The 📡 menu: who can be followed'(app, eq) {
    const p = app.followParse('follow:u1|Anna | Bea');
    eq([p.mode, p.uid, p.name], ['follow', 'u1', 'Anna | Bea'], 'a person');
    eq(['lead', 'follow', '', 'x', 'follow:../a'].map(r => app.followParse(r).mode), ['lead', 'follow', '', '', ''], 'the band, or nothing');
    const now = 1e12, l = (name, ago) => ({ name, title: 'Song', at: now - ago });
    eq(app.gfLeaders({ me: l('Me', 0), b: l('Zoe', 60000), a: l('Anna', 0), old: l('Gone', 11 * 60000), 'x/y': l('Bad', 0) }, 'me', now).map(p => p.name), ['Anna', 'Zoe'], 'by name, not yourself, not the ones gone quiet');
  },
  'A link alone on its line is tappable in the reader and nothing else touches it'(app, eq) {
    const h = app.hlApi, url = 'https://drive.google.com/file/d/1A[Fb]x/C/', sheet = `${url}\nG  D\n${url}\nla [Am]la`;
    const html = h.renderCrdHTML(sheet, 2, false);
    eq((html.match(/<a class="crd-link" href="https:[^"]*" target="_blank"/g) || []).length, 2, 'both links');
    eq(/crd-pair">[^\n]*<\/span>\n<a /.test(html), true, 'not paired with the chords above');
    eq(app.transposeCrdText(sheet, 2), `${url}\nA  E\n${url}\nla [Bm]la`, 'transposing');
    eq(app.crdAutoFix(sheet).text, sheet, 'paste fixes');
    eq(app.crdAutoFix(url).text, url, 'a link and nothing else');
    eq(app.crdReviewFlags(url, 'G'), [], 'no "No chords found"');
    eq(app.crdPlayRows(sheet, false).map(r => r.i), [1, 3], 'takes no playing time');
    eq(h.hlModel(sheet.split('\n')).plain, 'la la', 'not a lyric');
    eq(/<a /.test(h.renderCrdHTML('javascript:alert(1)\nfile:///x.pdf', 0, false)), false, 'http and https only');
    eq(h.renderCrdHTML('https://x.y/"onclick="a', 0, false).includes('"onclick'), false, 'escaped');
    eq(/<a /.test(h.renderCrdHTML(sheet, 0, true)), true, 'Lyrics only keeps it');
  },
  'A band with no token of its own takes the token saved for another band (live keys only)'(app, eq) {
    const g = app.ghApi;
    if (!g) return;   // a build from before the fallback
    const ls = g.localStorage;
    // the test page is the dev copy (path /dev/), so its keys end in _next
    ls.setItem('rep_github_config_loose_ends', JSON.stringify({ token: 'LIVE', login: 'x' }));
    eq(g.getGithubConfig(), null, 'a live band\'s token is not used by the dev copy');
    ls.setItem('rep_github_config_loose_ends_next', JSON.stringify({ token: 'T1', login: 'me' }));
    const c = g.getGithubConfig();
    eq([c.token, c.login], ['T1', 'me'], 'taken from the other band');
    eq(JSON.parse(ls.getItem('rep_github_config_two_of_us_next')).token, 'T1', 'and kept for this band');
  },
  'Single sign-in: the account decides who you are, old tokens still work'(app, eq) {
    const ls = app.ghApi.localStorage, get = app.ghApi.getGithubConfig, was = {};
    ['rep_github_config_two_of_us_next', 'rep_account_next', 'rep_firebase', 'rep_github_config_loose_ends_next', 'rep_github_config_loose_ends'].forEach(k => { was[k] = ls.getItem(k); ls.removeItem(k); });
    eq([get(), app.ghCan(), app.ghWho()], [null, false, {}], 'nobody signed in');
    ls.setItem('rep_firebase', JSON.stringify({ apiKey: 'k', dbUrl: 'https://x.firebasedatabase.app', email: 'a@example.com', refreshToken: 'r', uid: 'u1' }));
    ls.setItem('rep_github_config_two_of_us_next', JSON.stringify({ token: 'OWN', login: 'me' }));
    eq([app.acct(), get().token, app.ghWho()], [null, 'OWN', {}], 'signed in but not switched yet: their own token, GitHub names the author');
    ls.setItem('rep_account_next', JSON.stringify({ uid: 'u1', login: 'me', name: 'Me Myself' }));
    eq([get().login, get().token, app.ghCan()], ['me', 'OWN', true], 'switched, shared token not read yet: their own old one');
    eq(app.ghWho().author, { name: 'Me Myself', email: 'me@repertoire.invalid' }, 'the commit says who saved');
    ls.setItem('rep_github_config_two_of_us_next', JSON.stringify({ token: 'OWN', login: 'other' }));
    eq([get().login, get().token], ['me', ''], 'never with someone else\'s old token');
    ls.setItem('rep_account_next', JSON.stringify({ uid: 'u2', login: 'me', name: 'Me' }));
    eq(app.acct(), null, 'an account kept from another sign-in doesn\'t count');
    Object.keys(was).forEach(k => was[k] === null ? ls.removeItem(k) : ls.setItem(k, was[k]));
  },
  'Single sign-in: who wrote a proposal, short names, expiry'(app, eq) {
    const c = (email, login) => ({ commit: { author: { email } }, author: login ? { login } : null });
    eq([app.commitLogin(c('mat-gh@repertoire.invalid', 'andrea')), app.commitLogin(c('x@example.com', 'bea')), app.commitLogin(c('a.b@repertoire.invalid')), app.commitLogin(null)], ['mat-gh', 'bea', null, null], 'the name in the commit, else the GitHub account');
    eq([app.loginSlug('Niccolò Rossi'), app.loginSlug('  --A_b! '), app.loginSlug('')], ['niccolo-rossi', 'a-b', ''], 'short name');
    const day = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    eq([app.ssDaysLeft(''), app.ssExpiryText(day(-2)).slice(0, 35), /expires in \d+ days/.test(app.ssExpiryText(day(9)))], [null, 'The shared GitHub token has expired', true], 'expiry');
  },
  'Lyric highlights: lyrics only, kept across transpose and edits, per user'(app, eq) {
    const h = app.hlApi;
    if (!h) return;   // a build from before highlights
    const sheet = '[Verse]\nG       C\n  Hello there friend\n\nAm   D\nAnd I [G]love her\n!Riff: G C';
    const { plain } = h.hlModel(sheet.split('\n'));
    eq(plain, 'Hello there friend\nAnd I love her', 'lyrics only, inline chords out, trimmed');
    let r = h.hlAdd([], plain, 6, 25);   // "there friend\nAnd I " -> trimmed
    eq(r, [[6, 24]], 'trimmed selection');
    r = h.hlRemove(r, 18, 19);
    eq(r, [[6, 18], [19, 24]], 'remove splits');
    const st = h.hlStore(plain, r);
    eq(st.map(x => x.t), ['there friend', 'And I'], 'stored words');
    const html = h.renderCrdHTML(sheet, 2, false, st);
    eq((html.match(/<mark class="crd-hl">/g) || []).length, 2, 'two marks in the reader');
    eq(/<mark class="crd-hl">there friend<\/mark>/.test(html), true, 'mark on the lyric line');
    eq(/<span class="crd-chord">A<\/span>/.test(html), true, 'chords still transposed');
    const t2 = 'New intro line\n' + sheet;   // an edit above moves the offsets
    const { plain: p2 } = h.hlModel(t2.split('\n'));
    eq(h.hlResolve(p2, st).map(([a, b]) => p2.slice(a, b)), ['there friend', 'And I'], 're-anchored by text');
    eq(h.hlResolve(p2, [{ at: 0, t: 'gone words' }]), [], 'missing words dropped');
    const with3 = h.renderCrdHTML('C\nX [G]love [C]her', 0, false, [{ at: 2, t: 'love her' }]);
    eq(/<mark class="crd-hl">.*love.*her<\/mark>/.test(with3), true, 'mark spans inline chords');
    const f = fixture(), u = clone(f.user);
    u.songs.a1.hl = [{ at: 0, t: 'Hello' }];
    const d = app.composeDb(clone(f.cat), clone(f.band), u, null);
    eq(d.songs.find(s => s.id === 'a1').hl, [{ at: 0, t: 'Hello' }], 'read from the user file');
    const out = app.decomposeDb(d, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(out.user.songs.a1.hl, [{ at: 0, t: 'Hello' }], 'written to the user file');
    eq(out.band.songs.a1.hl, undefined, 'not in the band file');
    eq(out.cat.songs.a1.hl, undefined, 'not in the catalogue');
  },
  'My songs stay with their band'(app, eq) {
    if (!app.mineBandOf) return;   // a build from before 👤 songs were kept per band
    const f = fixture(), e = { title: 'X', origKey: 'D', crd: 'D', crdKey: 'D', key: 'D' };
    const mine = { songs: { old: { ...e }, tou: { ...e, band: 'two_of_us' }, le: { ...e, band: 'loose_ends' } } };
    const ids = d => d.songs.filter(s => s.mine).map(s => s.id).sort().join(',');
    const dT = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), clone(mine), 'two_of_us');
    const dL = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), clone(mine), 'loose_ends');
    eq(ids(dT), 'old,tou', 'Two of Us: its own and the older ones');
    eq(ids(dL), 'le', 'Loose Ends: only its own');
    const out = app.decomposeDb(dL, clone(f.cat), clone(f.band), clone(f.user), 'me', clone(mine), 'loose_ends');
    eq(Object.keys(out.mine.songs).sort().join(','), 'le,old,tou', 'other bands kept');
    eq(out.mine.songs.le.band, 'loose_ends', 'stamped'); eq(out.mine.songs.old.band, undefined, 'older entry untouched');
    const out2 = app.decomposeDb(dT, clone(f.cat), clone(f.band), clone(f.user), 'me', clone(mine), 'loose_ends');
    eq(out2.mine.songs.tou.band, 'two_of_us', 'a stale device never claims another band\'s song');
  },
  'compose → decompose keeps the catalogue byte for byte'(app, eq) {
    const f = fixture(), d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const out = app.decomposeDb(d, clone(f.cat), clone(f.band), clone(f.user), 'me');
    for (const id of Object.keys(f.cat.songs)) eq(JSON.stringify(out.cat.songs[id]), JSON.stringify(f.cat.songs[id]), 'catalogue song ' + id);
    eq(out.band.songs.a1.harp, 'C', 'band harp');
    eq(out.user.songs.a1.capo, '2', 'user capo');
    eq(out.band.setlists[0].items.every(it => it.iid), true, 'setlist items get ids on push');
    eq(out.band.name, 'Test Band', 'band name kept');
  },
  'sheets show in the playing key, never E#/Fb/Cb/B#'(app, eq) {
    const f = fixture(), d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const a = d.songs.find(s => s.id === 'a1');
    eq(app.playKeyFor(a, d.tuneUp), 'F#', 'G, capo 2, tuned down → F# shapes');
    eq(a.crd.split('\n')[1].trim().split(/\s+/).join(' '), 'F# B C#', 'chords moved');
    eq(a.crd.includes('!Riff: F# B'), true, '! chord line transposed');
    for (const k of ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'Ebm', 'Bbm', 'Fm', 'Cm', 'Gm', 'Dm'])
      eq(BAD.test(app.crdInKey(f.cat.songs.b2.crd, 'E', k)), false, 'no forbidden spelling in ' + k);
  },
  'tuning override in the user file wins'(app, eq) {
    const f = fixture(), u = clone(f.user); u.tuneUp = false;
    eq(app.composeDb(clone(f.cat), clone(f.band), u, null).tuneUp, false, 'override');
    eq(app.decomposeDb(app.composeDb(clone(f.cat), clone(f.band), u, null), clone(f.cat), clone(f.band), u, 'me').user.tuneUp, false, 'written back');
  },
  'My songs stay out of the catalogue and band'(app, eq) {
    const f = fixture(), mine = { songs: { m9: { title: 'Mine', origKey: 'D', crd: 'D  G', crdKey: 'D', key: 'D', capo: '0' } } };
    const d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), mine);
    eq(!!d.songs.find(s => s.id === 'm9')?.mine, true, 'composed as mine');
    const out = app.decomposeDb(d, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(!!out.cat.songs.m9 || !!out.band.songs.m9, false, 'not in band files');
    eq(out.mine.songs.m9.crd, 'D  G', 'sheet back in its original key');
    const b = clone(f.band); b.songs.m9 = { key: 'D' }; const c = clone(f.cat); c.songs.m9 = { title: 'Mine', origKey: 'D', crd: 'D  G', crdKey: 'D' };
    const d2 = app.composeDb(c, b, clone(f.user), mine);
    eq(d2.songs.filter(s => s.id === 'm9').length, 1, 'accepted: one copy');
    eq(!!d2.songs.find(s => s.id === 'm9').mine, false, 'now a band song');
  },
  'band song copied to My songs'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    app.songMineCopy(app.db.songs.find(s => s.id === 'a1'));
    const cp = app.db.songs.find(s => s.mine);
    eq(!!cp && cp.id !== 'a1' && cp.key === 'G', true, 'a mine copy, same key');
    const out = app.decomposeDb(app.db, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(JSON.stringify(out.band.songs.a1), JSON.stringify(f.band.songs.a1), 'band song untouched');
    eq(out.mine.songs[cp.id].title, f.cat.songs.a1.title, 'in the mine file');
    eq(app.proposalOps({ cat: clone(f.cat), band: clone(f.band) }, { cat: clone(f.cat), band: clone(f.band) }, new Set()).length, 0, 'not proposed');
  },
  'a proposed 👤 copy edits the band song, no duplicate'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const cp = app.songMineCopy(app.db.songs.find(s => s.id === 'a1'));
    eq(app.mineSource(cp)?.id, 'a1', 'linked to the band song');
    const base = { cat: clone(f.cat), band: clone(f.band) };
    eq(app.proposalOps(base, base, new Set()).length, 0, 'not proposed: nothing');
    cp.propose = true;
    eq(app.proposalOps(base, base, new Set()).length, 0, 'proposed but unchanged: nothing');
    cp.tags = 'folk'; cp.crd = cp.crd.replace('Hello there friend', 'Hello my friend');
    const ops = app.proposalOps(base, base, new Set());
    eq(ops.length, 1, 'one op');
    eq(ops[0].type + ' ' + ops[0].id + ' ' + ops[0].copy, 'editSong a1 ' + cp.id, 'an edit of a1');
    eq(Object.keys(ops[0].changes).sort().join(','), 'crd,tags', 'only what changed');
    eq(ops[0].changes.crd.to.includes('Hello my friend') && ops[0].changes.crd.to.includes('G       C       D'), true, 'sheet in the original key');
    const out = app.decomposeDb(app.db, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(out.mine.songs[cp.id].from, 'a1', 'link saved');
    const d2 = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), out.mine);
    eq(d2.songs.find(s => s.id === cp.id).from, 'a1', 'link read back');
  },
  'catalogue song reused with its id'(app, eq) {
    const f = fixture();
    const s = app.catSong('c3', f.cat.songs.c3, true, false);
    eq(s.id + ' ' + s.key, 'c3 C', 'same id, original key');
    eq(s.crd, app.crdInKey('C', 'C', app.playKeyFor(s, true)), 'sheet as played');
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    app.db.songs.push(s);
    const out = app.decomposeDb(app.db, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(!!out.band.songs.c3, true, 'in the band');
    eq(out.band.songs.c3.tryOut, true, 'Ready is per band: Not ready in a band new to it');
    eq('tryOut' in out.cat.songs.c3, false, 'Ready never in the catalogue');
    eq(Object.keys(out.cat.songs).length, 3, 'no new catalogue song');
    eq(out.cat.songs.c3.crd, 'C', 'catalogue sheet unchanged');
  },
  'move to me keeps the same song and takes it out of the band'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const s = app.db.songs.find(x => x.id === 'a1');
    app.songMoveToMine(s); s.autoSecs = 250;
    eq(app.db.songs.filter(x => x.id === 'a1').length, 1, 'one song, same id');
    const out = app.decomposeDb(app.db, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(out.band.songs.a1, undefined, 'out of the band');
    eq(JSON.stringify(out.mine.songs.a1), JSON.stringify({ ref: true, key: 'G', harp: 'C', capo: '2', autoSecs: 250, ...(app.mineBandOf ? { band: 'two_of_us' } : {}) }), 'mine file: a reference with your fields');
    eq(out.cat.songs.a1.crd, f.cat.songs.a1.crd, 'catalogue untouched');
    eq(Object.keys(out.cat.songs).length, 3, 'no new song');
    const d2 = app.composeDb(out.cat, out.band, out.user, out.mine);
    const s2 = d2.songs.filter(x => x.id === 'a1');
    eq(s2.length === 1 && s2[0].mine && s2[0].ref && !s2[0].hidden && s2[0].autoSecs === 250, true, 'read back: yours, visible');
    const d3 = app.composeDb(out.cat, out.band, out.user, null);
    eq(d3.songs.some(x => x.id === 'a1'), false, 'others: not in the band (the catalogue keeps it)');
  },
  'a mate\'s move and edit: hide plus a catalogue edit'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const s = app.db.songs.find(x => x.id === 'a1');
    app.songMoveToMine(s); s.tags = 'live';
    const base = { cat: clone(f.cat), band: clone(f.band) };
    const ops = app.proposalOps(base, base, new Set());
    eq(ops.map(o => o.type + ':' + Object.keys(o.changes).join(',') + (o.cat ? ':cat' : '')).sort().join(' '), 'editSong:hidden editSong:tags:cat', 'hide + catalogue edit');
    eq(ops.find(o => o.changes.hidden).changes.hidden.to === true && ops.find(o => o.changes.hidden).move, true, 'a move out of the band');
    s.propose = true;
    eq(app.proposalOps(base, base, new Set()).some(o => o.changes?.hidden), false, 'propose back: band already shows it');
  },
  'a 👤 pick from the catalogue is the same song'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    app.db.songs.push(app.catSong('c3', f.cat.songs.c3, true, true));
    const out = app.decomposeDb(app.db, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(!!out.band.songs.c3, false, 'not in the band');
    eq(out.mine.songs.c3.ref, true, 'a reference');
    eq('crd' in out.mine.songs.c3, false, 'no copy of the sheet');
  },
  'saved song links are dropped'(app, eq) {
    const f = fixture(), c = clone(f.cat); c.songs.a1.ugLink = 'https://tabs.ultimate-guitar.com/tab/x'; c.songs.c3.ugLink = 'https://u';
    const d = app.composeDb(c, clone(f.band), clone(f.user), null);
    eq('ugLink' in d.songs.find(x => x.id === 'a1'), false, 'not on the song');
    const out = app.decomposeDb(d, c, clone(f.band), clone(f.user), 'me');
    eq('ugLink' in out.cat.songs.a1 || 'ugLink' in out.cat.songs.c3, false, 'gone from the catalogue, other bands\' songs too');
  },
  'My setlists go to the user file'(app, eq) {
    const f = fixture(), u = clone(f.user); u.setlists = [{ id: 'my1', name: 'Mine', type: 'generic', items: [] }];
    const d = app.composeDb(clone(f.cat), clone(f.band), u, null);
    eq(d.setlists.find(s => s.id === 'my1').mine, true, 'marked mine');
    const out = app.decomposeDb(d, clone(f.cat), clone(f.band), u, 'me');
    eq(out.band.setlists.some(s => s.id === 'my1'), false, 'not in band');
    eq(out.user.setlists[0].id, 'my1', 'in user file');
    eq('mine' in out.user.setlists[0], false, 'flag stripped');
  },
  'proposal: only real edits, whatever the capo'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const base = { cat: clone(f.cat), band: clone(f.band) };
    eq(app.proposalOps(base, base, new Set()).length, 0, 'untouched copy: no ops');
    const a = app.db.songs.find(s => s.id === 'a1');
    const was = app.playKeyFor(a, app.db.tuneUp);
    a.title = 'Alpha (live)'; a.crd = a.crd.replace('Hello', 'Goodbye'); a.capo = '5';
    a.crd = app.crdInKey(a.crd, was, app.playKeyFor(a, app.db.tuneUp));   // capo change re-shapes the sheet
    const ops = app.proposalOps(base, base, new Set());
    eq(ops.length, 1, 'one song');
    eq(Object.keys(ops[0].changes).sort().join(','), 'crd,title', 'title and chords only (capo is personal)');
    eq(ops[0].changes.crd.to.includes('Goodbye there friend'), true, 'sheet in the catalogue key');
    eq(ops[0].changes.crd.to.split('\n')[1].trim().split(/\s+/).join(' '), 'G C D', 'chords in G');
    const cur = clone(base); cur.cat.songs.a1.title = 'Alpha (live)';
    eq(Object.keys(app.proposalOps(base, cur, new Set())[0].changes).join(), 'crd', 'what the band already has is left out');
  },
  'songs another band plays: the shared part goes to the admin, the band\'s own stays'(app, eq) {
    const f = fixture(), base = { cat: clone(f.cat), band: clone(f.band) }, others = new Set(['a1', 'c3']);
    const d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const edits = () => app.sharedEdits(d, f.cat, app.decomposeDb(d, clone(f.cat), clone(f.band), clone(f.user), 'me').cat);
    eq(edits(), [], 'untouched: nothing');
    const a = d.songs.find(s => s.id === 'a1'), b = d.songs.find(s => s.id === 'b2');
    a.capo = '4'; a.crd = app.crdInKey(f.cat.songs.a1.crd, 'G', app.playKeyFor(a, d.tuneUp)); a.dur = 200; a.tryOut = true;
    eq(edits(), [], 'capo, duration, Ready: not shared');
    a.title = 'Alpha 2'; a.crd += '\nG'; b.title = 'Beta 2';
    eq(edits(), ['a1', 'b2'], 'a lead would change these in songs.json');
    const op = app.sharedOp(a, 'a1', f.cat.songs, new Set(), d.tuneUp);
    eq([op.cat, Object.keys(op.changes).sort()], [true, ['crd', 'title']], 'only the shared fields');
    eq(app.sharedOp(a, 'a1', f.cat.songs, new Set(['a1|title|"Alpha 2"', 'a1|crd|' + JSON.stringify(op.changes.crd.to)]), d.tuneUp), null, 'refused before: not again');
    const s = app.propSplit(app.proposalOps(base, base, new Set(), null, d), others, f.cat.songs, d, new Set());
    eq(s.adm.map(o => [o.id, o.cat, Object.keys(o.changes).sort()]), [['a1', true, ['crd', 'title']]], 'a mate: shared part to the admin');
    eq(s.own.map(o => [o.id, Object.keys(o.changes).sort()]), [['a1', ['dur', 'tryOut']], ['b2', ['title']]], 'the rest to the leads');
    // Picked from the catalogue and edited before it was added
    const c = app.catSong('c3', f.cat.songs.c3, d.tuneUp); c.title = 'Mine now'; d.songs = [c];
    const p = app.propSplit(app.proposalOps(base, base, new Set(), null, d), others, f.cat.songs, d, new Set());
    eq([p.own[0].type, p.own[0].song.title, p.own[0].song.key, p.adm[0].changes.title], ['addSong', 'Other band only', 'C', { from: 'Other band only', to: 'Mine now' }], 'added as the catalogue has it, the edit apart');
  },
  'a lead\'s change to a shared song: only their band has it until the admin decides'(app, eq) {
    const f = fixture(), adm = new Set(['a1']), band = clone(f.band);
    // What a lead's sync writes for this band, from the device's copy d
    const sync = (d, cat, b, own = adm) => { const eff = app.bandCat(cat, b), out = app.decomposeDb(d, clone(eff), clone(b), clone(f.user), 'me'); out.held = app.verSettle(out, cat, eff, b, d, app.sharedEdits(d, eff, out.cat), own); return out; };
    const load = (cat, b) => app.composeDb(clone(cat), clone(b), clone(f.user), null), a1 = d => d.songs.find(s => s.id === 'a1');
    const d = load(f.cat, band); a1(d).title = 'Alpha 2'; a1(d).crd += '\nF#'; a1(d).dur = 200;
    let o = sync(d, f.cat, band);
    eq([o.held, o.cat.songs], [['a1'], f.cat.songs], 'songs.json untouched');
    eq([Object.keys(o.band.songs.a1.ver).sort(), o.band.songs.a1.dur], [['crd', 'crdKey', 'title'], 200], 'the band file has the version, and the band\'s own fields');
    const d2 = load(f.cat, o.band);
    eq([a1(d2).title, a1(d2).crd], ['Alpha 2', a1(d).crd], 'everyone in the band sees it');
    const again = sync(d2, f.cat, o.band);
    eq([again.held, again.band.songs.a1.ver, again.cat.songs], [[], o.band.songs.a1.ver, f.cat.songs], 'another lead syncing changes nothing');
    // The admin edits another field meanwhile: only that goes in the catalogue
    const d3 = load(f.cat, o.band); a1(d3).tags = 'rock'; const ad = sync(d3, f.cat, o.band, new Set());
    eq([ad.cat.songs.a1, ad.band.songs.a1.ver], [{ ...f.cat.songs.a1, tags: 'rock' }, o.band.songs.a1.ver], 'an admin\'s edit goes straight in, the version waits on');
    // Changed back by hand
    const d4 = load(f.cat, o.band), was = a1(load(f.cat, band)); a1(d4).title = was.title; a1(d4).crd = was.crd;
    eq(sync(d4, f.cat, o.band).band.songs.a1.ver, undefined, 'changed back: no version left');
    // Decided
    const op = app.sharedOp(a1(d), 'a1', f.cat.songs, new Set(), d.tuneUp), be = clone(o.band.songs.a1);
    eq([app.verClear(be, op), 'ver' in be], [true, false], 'decided: the band is back on the shared song');
    const newer = clone(o.band.songs.a1); newer.ver.title = 'Alpha 3'; app.verClear(newer, op);
    eq(newer.ver, { title: 'Alpha 3' }, 'changed again since: that stays');
    // The band's own copy
    const C = clone(f.cat), B = clone(o.band); app.bandCopies(C, B, [op]);
    const id = Object.keys(B.songs).find(k => !f.band.songs[k]), d5 = load(C, B), s5 = d5.songs.find(s => s.id === id);
    eq([C.songs.a1, C.songs[id].copyOf, B.songs.a1, B.songs[id].ver], [f.cat.songs.a1, 'a1', undefined, undefined], 'a new song, the shared one untouched');
    eq([s5.title, s5.crd, s5.capo, B.setlists[0].items.filter(it => it.songId === id).length], ['Alpha 2', a1(d).crd, '2', 1], 'same as the version, your capo kept, in the setlist');
    const loc = clone(d2); a1(loc).capo = '5'; const mv = app.syncCopied(C, B, clone(d2), loc), m = app.syncMerge(mv.base, mv.loc, d5);
    eq([m.hold, m.db.songs.length, m.db.songs.find(s => s.id === id).capo], [{}, 2, '5'], 'a device with unsent changes goes on in the copy');
  },
  'setlist proposal survives reordering and applies'(app, eq) {
    const f = fixture();
    f.band.setlists[0].items.push({ type: 'song', songId: 'c3' }, { type: 'song', songId: 'a1' });
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const base = { cat: clone(f.cat), band: clone(f.band) };
    const sl = app.db.setlists[0];
    const [moved] = sl.items.splice(1, 1); sl.items.push(moved);              // move first a1 to the end
    sl.items.splice(1, 0, { type: 'song', songId: 'b2', useAlt: false });    // insert
    sl.items = sl.items.filter(it => it.songId !== 'c3');                    // remove
    sl.name = 'Gig (mate)';
    const ops = app.proposalOps(base, base, new Set());
    eq(ops.length, 1, 'one setlist op'); eq(ops[0].type, 'editSetlist', 'edit');
    const target = app.slIids(clone(f.band.setlists[0]));
    target.name = 'Gig (lead)';                                             // the lead renamed it meanwhile
    app.setlistApply(target, ops[0], { name: 'now' });
    eq(target.name, 'Gig (lead)', 'kept the lead\'s name');
    eq(JSON.stringify(target.items.map(it => it.songId || it.name)), JSON.stringify(sl.items.map(it => it.songId || it.name)), 'same order as the mate');
  },
  'a pending proposal keeps earlier changes after a Pull'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), { songs: { m9: { title: 'Mine', key: 'D' } } });
    const old = [{ type: 'editSong', id: 'a1', title: 'Alpha', changes: { title: { from: 'Alpha', to: 'A2' } } }, { type: 'addSong', id: 'm9', song: { title: 'Mine' } }];
    const now = [{ type: 'editSong', id: 'a1', title: 'Alpha', changes: { crd: { from: 'x', to: 'y', key: 'G' } } }];
    const m = app.proposalMerge(now, old, f.band);
    eq(Object.keys(m[0].changes).sort().join(), 'crd,title', 'both edits of the song');
    eq(m.some(o => o.id === 'm9'), false, 'a 👤 song no longer proposed is dropped');
    app.db.songs.find(s => s.id === 'm9').propose = true;
    eq(app.proposalMerge(now, old, f.band).some(o => o.id === 'm9'), true, 'still proposed: kept');
  },
  'diff3 combines separate edits and spots overlaps'(app, eq) {
    const o = 'a\nb\nc\nd\ne', a = 'a\nB\nc\nd\ne', b = 'a\nb\nc\nd\nE';
    eq(JSON.stringify(app.diff3(o, a, b)), JSON.stringify({ ok: true, text: 'a\nB\nc\nd\nE' }), 'combined');
    eq(app.diff3(o, 'a\nX\nc\nd\ne', 'a\nY\nc\nd\ne').ok, false, 'same line both ways');
    eq(app.diff3(o, o, b).text, b, 'one side only');
    eq(app.diff3(o, 'a\nb\nnew\nc\nd\ne', 'a\nb\nc\nd').text, 'a\nb\nnew\nc\nd', 'insert + delete');
  },
  'a 👤 song someone used becomes a pointer to songs.json'(app, eq) {
    const f = fixture();
    const m = { title: 'Mine', artist: 'Me', tags: '', origKey: 'A', crd: 'A  D\nla', crdKey: 'A', key: 'A', capo: '2' };
    // Picked by someone else: the copy they keep has the same signature (catSong → mineEntry round trip).
    const pick = app.catSong('m1', m, true, false); pick.mine = true;
    eq(app.mineSig(app.mineEntry(pick, true)), app.mineSig(m), 'same signature after a pick');
    // A lead's push put it in songs.json with its landing signature: the owner's copy turns into a pointer.
    const cat = clone(f.cat); cat.songs.m1 = { title: 'Mine', artist: 'Me', tags: '', origKey: 'A', crd: 'A  D\nla', crdKey: 'A', land: app.mineSig(m) };
    cat.songs.m1.crd = 'A  D  E\nla'; cat.songs.m1.title = 'Mine (edited by a lead)';
    let d = app.composeDb(clone(cat), clone(f.band), clone(f.user), { songs: { m1: m } });
    let s = d.songs.find(x => x.id === 'm1');
    eq(s.mine && s.ref && s.title === 'Mine (edited by a lead)' && s.capo === '2', true, 'unchanged copy: pointer, the catalogue\'s version, own capo');
    let out = app.decomposeDb(d, clone(cat), clone(f.band), clone(f.user), 'me');
    eq(out.mine.songs.m1.ref === true && !('crd' in out.mine.songs.m1), true, 'mine file: just a pointer');
    eq(JSON.stringify(out.cat.songs.m1), JSON.stringify(cat.songs.m1), 'catalogue untouched');
    eq(out.band.songs.m1, undefined, 'not in the band');
    // Edited by its owner meanwhile: the copy wins, so the push sends the edit.
    const m2 = { ...m, crd: 'A  D  G\nla' };
    d = app.composeDb(clone(cat), clone(f.band), clone(f.user), { songs: { m1: m2 } });
    s = d.songs.find(x => x.id === 'm1');
    eq(s.ref && s.title === 'Mine', true, 'edited copy kept');
    out = app.decomposeDb(d, clone(cat), clone(f.band), clone(f.user), 'me');
    eq(out.cat.songs.m1.crd, 'A  D  G\nla', 'the edit goes to songs.json');
    // Not in songs.json yet: still a full private song.
    d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), { songs: { m1: m } });
    eq(!d.songs.find(x => x.id === 'm1').ref, true, 'private until someone uses it');
  },
  'follow signature ignores capo and tuning'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const s1 = app.followSig(app.db.songs.find(s => s.id === 'b2'));
    const u = clone(f.user); u.songs.b2.capo = '4'; u.tuneUp = false;
    app.db = app.composeDb(clone(f.cat), clone(f.band), u, null);
    eq(app.followSig(app.db.songs.find(s => s.id === 'b2')), s1, 'same song, other capo');
    // Tight chord lines change spacing on the way to another playing key and back.
    const c = clone(f.cat); c.songs.b2.crd = 'G C D Em\nla la\nBm7 F#m A\nla';
    const sigs = new Set();
    for (const capo of ['0', '1', '2', '3', '5', '7']) for (const tuneUp of [false, true]) {
      const u2 = clone(f.user); u2.songs.b2.capo = capo; u2.tuneUp = tuneUp;
      app.db = app.composeDb(clone(c), clone(f.band), u2, null);
      sigs.add(app.followSig(app.db.songs.find(s => s.id === 'b2')));
    }
    eq(sigs.size, 1, 'one sig whatever the capo and tuning');
  },
  'reviewer: labels, header lines, spelling, capo'(app, eq) {
    const ug = 'Capo: 2nd fret\nTuning: E A D G B E\n\n[Intro]\nG  D\n\n[Verse 1]\nG       C\nHello there\nChorus:\nE#     Cb/Fb\nla la\n[Chorus]\n\n\n(Bridge)\nD\nhey\nPage 1/2\nX';
    const r = app.crdAutoFix(ug);
    eq(r.text, 'G  D\n\nG       C\nHello there\n\nF      B/E\nla la\n\nD\nhey', 'cleaned');
    eq(r.capo, '2', 'capo from the header');
    eq([r.notes.labels, r.notes.junk, r.notes.spell], [5, 4, 2], 'counts');
    eq(app.crdFixSummary(r.notes).startsWith('removed 5 labels, removed 4 header lines, respelled 2 chords'), true, 'summary');
    eq(app.crdAutoFix('[Intro] G  D  Em\n\nla').text.split('\n')[0], 'G  D  Em', 'label in front of chords');
    eq(app.crdAutoFix('!Riff: G C\nla').text, '!Riff: G C\nla', '! line untouched');
    eq(app.crdAutoFix('[Am]Hello [G]there').text, '[Am]Hello [G]there', 'inline chords stay');
  },
  'reviewer: spacing'(app, eq) {
    eq(app.crdAutoFix('G\n\nla\n\nC\n\nhey\n\n\n\nD\n\nho').text, 'G\nla\nC\nhey\n\nD\nho', 'double-spaced copy');
    eq(app.crdAutoFix('G     C\n\nHello there').text, 'G     C\nHello there', 'blank between chords and lyric');
    eq(app.crdAutoFix('    G  C\n    la la').text, 'G  C\nla la', 'common indent');
    eq(app.crdAutoFix('G\tC\nHello there').text, 'G       C\nHello there', 'tabs to 8-column stops');
    eq(app.crdAutoFix('G         C         D\nla        la        la').text, 'G   C   D\nla  la  la', 'shared gaps squeeze');
    eq(app.crdAutoFix('G       C\nHello there friend').text, 'G       C\nHello there friend', 'no shared gap, unchanged');
    eq(app.crdAutoFix('G        D        Em').text, 'G  D  Em', 'lone chord line');
  },
  'reviewer: flags and fixes'(app, eq) {
    const types = t => app.crdReviewFlags(t, 'G').map(f => f.type);
    eq(types(''), ['empty'], 'empty');
    eq(types('just words\nmore words'), ['nochords'], 'no chords');
    const tab = 'G  C\nla\ne|-----3-----|\nB|---3---3---|\nG  D\nho';
    const ft = app.crdReviewFlags(tab, 'G');
    eq(ft.map(f => f.type), ['tab'], 'tab block');
    eq(app.crdFixFlag(tab, ft[0]), 'G  C\nla\nG  D\nho', 'tab block removed');
    const w = 'Riff: G D Em\nG  C\nla';
    const fw = app.crdReviewFlags(w, 'G');
    eq(fw.map(f => f.type), ['words'], 'chords with words');
    eq(app.crdFixFlag(w, fw[0]).split('\n')[0], '!Riff: G D Em', 'adds !');
    eq(app.isChordLine(app.crdFixFlag(w, fw[0]).split('\n')[0]), true, 'now a chord line');
    eq(types('C  F  Bb\nla\nF  C\nla'), ['key'], 'not in G');
    eq(types('C  D  G\nla\nEm  G\nla'), [], 'in G');
    eq(app.crdReviewFlags('F  Bb  C\nla\nC  F\nla', 'Dm').length, 0, 'relative major counts');
  },
  'reviewer: chord rows that cut a repeating pattern'(app, eq) {
    const fix = t => { const f = app.crdReviewFlags(t, 'Em').filter(x => x.type === 'rows'); return f.length ? app.crdFixFlag(t, f[0]) : null; };
    eq(fix('Em Bsus4 B Em\nBsus4 B Em Bsus4\nB Em Bsus4\nB\n\nEm\nla'), 'Em  Bsus4  B\nEm  Bsus4  B\nEm  Bsus4  B\nEm  Bsus4  B\n\nEm\nla', 'whole patterns');
    eq(fix('D A Bm G\nD A Bm\nG'), 'D  A  Bm  G\nD  A  Bm  G', 'last chord on its own');
    eq(fix('A E F#m D A E F#m D\nA E F#m D A E\nF#m D'), 'A  E  F#m  D  A  E  F#m  D\nA  E  F#m  D  A  E  F#m  D', 'two patterns a row stay two');
    eq(fix('E D A E\nD A E D\nA E'), 'E  D  A\nE  D  A\nE  D  A\nE', 'a last turn cut short');
    eq(fix('G D Am\nG D Am'), null, 'whole rows');
    eq(fix('G Am7 G Am7\nG'), null, 'rows start with the pattern');
    eq(fix('Bm F# A E\nG D Em F#7\nBm F# A E\nG D Em F#7'), null, 'every turn split the same way');
    eq(fix('Am D Fmaj7\nG'), null, 'played once: can\'t tell');
    eq(fix('Em B A Em\nB A Em B\nA Em B\nla la la'), null, 'the row over a lyric is not touched');
    eq(fix('E | A | B | E\nA | B | E | A\nB'), null, 'bar lines');
    eq(fix('!Em B A Em\nB A Em B\nA'), null, 'a ! line');
  },
  'reviewer: AI prompt'(app, eq) {
    const p = app.crdAiPrompt('G  C\nla\n\n', 'One', 'U2');
    eq(p.endsWith('\nSong: One – U2\n\nSheet:\n```\nG  C\nla\n```\n'), true, 'song and sheet at the end');
    eq(/claude|chatgpt|gemini|copilot/i.test(p), false, 'names no assistant');
    eq(/Sheet:|Song:/.test(app.crdAiPrompt('', '', '')), false, 'nothing to add');
  },
  'reviewer: wide pairs split, chords stay over their words'(app, eq) {
    const c = 'G              C                 D              G', l = 'Hello darkness my old friend I have come to talk with you again';
    const f = app.crdReviewFlags(c + '\n' + l, 'G');
    eq(f.map(x => x.type), ['wide'], 'flagged');
    const out = app.crdFixAllFlags(c + '\n' + l, 'G');
    const lines = out.split('\n');
    eq(lines.every(x => x.length <= 48), true, 'narrow now');
    eq(lines.filter((x, i) => i % 2 === 1).join(' ').replace(/\s+/g, ' '), l, 'lyric kept');
    // Each chord sits over the same word as before.
    const over = (cl, ll) => [...cl.matchAll(/\S+/g)].map(m => m[0] + '@' + (ll.slice(m.index).match(/^\S*/)[0] || ll.slice(0, m.index).match(/\S*$/)[0]));
    eq(over(lines[0], lines[1]).concat(over(lines[2], lines[3])), over(c, l), 'chords over the same words');
    eq(app.crdFixAllFlags('!Solo: G    C    D    G    Em    C    D    G    Am', 'G').split('\n').every(x => x.startsWith('!')), true, '! kept on both halves');
  },
  'auto-scroll: time per line'(app, eq) {
    const rows = (x, lo) => app.crdPlayRows(x, lo).map(r => [r.i, r.n, r.u]);
    eq(rows('[Verse]\nG  C\nla la\n\nG  C  D  Em\nla (x2)'), [[0, 2, 1], [3, 2, 2]], 'pairs, repeats; blanks take no time, labels aren\'t shown');
    app.setCrdLabels(true); eq(rows('[Verse]\nG  C\nla la\n\nG  C  D  Em\nla (x2)'), [[1, 2, 1], [4, 2, 2]], 'labels shown: no time either'); app.setCrdLabels(false);
    eq(rows('G  C  D  Em\n\nla la'), [[0, 1, 2], [2, 1, 1]], 'a lone chord line counts half per chord');
    eq(rows('G  C  D  Em\n\nG\nla la', true), [[0, 0, 2], [1, 1, 1]], 'lyrics only: hidden chords still take their time');
  },
  'auto-scroll: the line being played stays in the upper half'(app, eq) {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let n = 0; n < 60; n++) {
      const rows = []; let y = 20;
      for (let k = 0; k < 6 + n; k++) { const h = rnd() < 0.7 ? 82 : 41; rows.push({ top: y, bottom: y + h, u: rnd() < 0.2 ? 4 : 1 }); y += h + (rnd() < 0.2 ? 41 : 0); }
      const secs = 60 + n * 5, limit = 400, pos = app.crdTimetable(rows, secs, limit), U = rows.reduce((a, r) => a + r.u, 0);
      let bad = 0, back = 0;
      pos.forEach((s, i) => {
        const u = U * i / (pos.length - 1); let k = 0, b = 0;
        while (k < rows.length - 1 && u >= b + rows[k].u) b += rows[k++].u;
        if (rows[k].top < s - 0.01 || rows[k].bottom > s + limit + 0.01) bad++;
        if (i && s < pos[i - 1]) back++;
      });
      eq([pos[0], bad, back], [0, 0, 0], 'sheet ' + n);
    }
  },
  'lead scroll: the same line whatever the text size or Lyrics only'(app, eq) {
    // 30 lyric pairs with an 8-line solo after the 10th; b = twice the text size, c = solo hidden.
    const make = (h, hide) => { const r = []; let y = 10; for (let k = 0; k < 38; k++) { const solo = k >= 10 && k < 18, x = solo && hide ? 0 : h; r.push({ top: y, bottom: y + x, u: 1 }); y += x; } return app.crdLineSteps(r, y + 10); };
    const a = make(40), b = make(80), c = make(40, true), H = 600, max = a.y[a.y.length - 1] - H;
    const go = (m, top) => { const d = app.crdLineAnchor(top, max, H, false); return app.crdLineY(m, app.crdLineAt(a, top + d)) - d; };
    let same = 0, back = 0, prev = 0;
    for (let top = 0; top <= max; top++) { if (Math.abs(go(a, top) - top) > 0.01) same++; const x = go(b, top); if (x < prev - 0.01) back++; prev = x; }
    eq([same, back], [0, 0], 'same layout = same position; never backwards');
    eq([go(b, 0), Math.round(go(b, max))], [0, b.y[b.y.length - 1] - H], 'top and end match');
    eq(Math.round(app.crdLineAt(b, go(b, 400) + 180) * 1000), Math.round(app.crdLineAt(a, 580) * 1000), 'bigger text: same line at the same height');
    eq([app.crdLineY(c, 10), app.crdLineY(c, 14.5), app.crdLineY(c, 18)], [410, 410, 410], 'hidden solo: waits under the last lyric');
    eq(app.crdLineY(c, 20) - app.crdLineY(c, 18), 80, 'then goes on');
  },
  'follow: the lead\'s version keeps your own capo and never touches your song'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const own = app.db.songs.find(s => s.id === 'b2'), p = app.followPayload(own), sig = p.sig;
    p.crd += '\nnew last line'; p.capo = '7';
    own.lyricsOnly = true;
    const before = JSON.stringify(app.db), t = app.followTmp(p, own);
    eq([t.tmp, t.id, t.capo, t.lyricsOnly, /new last line$/.test(t.crd)], [true, 'b2', own.capo, true, true], 'lead sheet, own settings');
    eq(JSON.stringify(app.db), before, 'own data untouched');
    eq(app.followSig(app.followTmp(app.followPayload(own), own)), sig, 'an unchanged sheet comes out the same');
  },
  'auto-scroll: the duration, or your own time'(app, eq) {
    eq([app.crdAutoSecs({}), app.crdAutoSecs({ dur: 240 }), app.crdAutoSecs({ dur: 240, autoSecs: 200 }), app.crdAutoSecs({ dur: 240, autoSpeed: 45 })], [210, 240, 200, 240], 'old levels ignored');
  },
  'pedal: next and previous song of the list'(app, eq) {
    if (!app.crdListStep) return;   // older build under test
    const ids = ['a', 'b', 'c', 'd'], ok = id => id !== 'c', go = (i, dir) => app.crdListStep(ids, i, dir, ok);
    eq([go(0, 1), go(1, 1), go(3, 1)], [1, 3, -1], 'next, past one with no sheet, none after the last');
    eq([go(3, -1), go(1, -1), go(0, -1)], [1, 0, -1], 'previous');
    eq([go(0.5, 1), go(0.5, -1), go(-0.5, 1), go(-0.5, -1)], [1, 0, 0, -1], 'from a song outside the list');
  },
  'pedal: the duration from first play to the long press'(app, eq) {
    if (!app.crdPlayedDur) return;   // older build under test
    eq([app.crdPlayedDur(200000), app.crdPlayedDur(221000), app.crdPlayedDur(221000 + 5000)], [210, 210, 240], 'half minutes');
    eq([app.crdPlayedDur(20000), app.crdPlayedDur(1300000)], [null, null], 'too short or too long to be the song');
  },
  'Admin likes & requests list: the current entries, with what removing it deletes'(app, eq) {
    if (!app.adminTotEntries) return;   // older build under test
    app.db = { songs: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], setlists: [] };
    const ph = 'phone1234567890ab';
    const es = app.adminTotEntries({ reqs: { q1: { songId: 'a', at: 150, name: 'Mo' }, q2: { text: 'hello', at: 160 }, q3: null },
      likes: { a: { [ph]: true }, b: { snp202612012130_000: true } } });
    const q1 = es.find(e => e.id === 'q1');
    eq([q1.kind, q1.key, q1.move, Object.keys(q1.del)], ['reqs', 'a', true, ['requests/q1']], 'request under its song, movable');
    eq(es.filter(e => e.kind === 'text').map(e => e.key), ['_text'], 'free text listed apart');
    eq(es.filter(e => e.kind === 'likes').map(e => Object.keys(e.del)[0]).sort(), ['likes/a/' + ph, 'likes/b/snp202612012130_000'], 'one per heart');
    eq(es.length, 4, 'nothing else');
  },
  'update check reads any build stamp'(app, eq) {
    const read = b => (app.APP_BUILD_RE.exec("x\nconst APP_BUILD = '" + b + "';\n") || [])[1];
    eq([read('2030-01-02 03:04'), read(app.APP_BUILD)], ['2030-01-02 03:04', app.APP_BUILD], 'the build in the fetched page');
  },
  'lyrics guess: same title and artist, the most frequent text'(app, eq) {
    const r = (trackName, artistName, plainLyrics, instrumental) => ({ trackName, artistName, plainLyrics, instrumental: !!instrumental });
    const pick = (rs, t, a) => app.lrcPick(rs, t, a)?.plainLyrics ?? null;
    eq(pick([r('Blue Door', 'The Testers', '', true), r('Blue Door', 'Others', 'wrong'), r('Blue Door Two', 'The Testers', 'wrong'), r('Blue Door', 'The Testers', 'right')], 'blue door', 'Testers'), 'right', 'instrumental, other artist, other title skipped');
    eq(pick([r('Perché no? (Live) - Remastered 2009', 'Tizio & Caio', 'la la')], 'Perche no', 'Tizio and Caio'), 'la la', 'accents, punctuation, suffixes');
    eq(pick([r('Blue Door', 'A', 'odd'), r('Blue Door', 'A', 'La, la'), r('Blue Door', 'A', 'la la')], 'Blue Door', ''), 'La, la', 'most frequent text, no artist');
    eq(pick([r('(Untitled)', 'A', 'la')], '(Untitled)', 'A'), 'la', 'a title all in brackets');
    eq([pick([], 'x', ''), pick(null, 'x', ''), pick([r('Blue Door', 'A', 'la')], '', '')], [null, null, null], 'nothing found');
  },
  'guess key: from the chords, only for songs without one'(app, eq) {
    eq(['G  C  D  G', 'Am F C G\nAm F E Am', '[Em]la [C]la [D]la [Em]la', 'F  Bb  C7  F/A', 'just words', ''].map(app.crdGuessKey), ['G', 'Am', 'Em', 'F', null, null], 'major, minor, inline, no chords');
    const song = (id, key, capo, crd) => ({ id, title: id, key, capo, crd });
    app.db = { tuneUp: false, setlists: [], songs: [song('a', '', '2', 'G  C  D  G')] };
    eq(app.songGuessKey(app.db.songs[0]), 'A', 'shapes + capo');
    app.db = { tuneUp: true, setlists: [], songs: [song('a', '', '', 'G  C  D  G'), song('b', 'E', '', 'G  C  D  G'), song('c', '', '', ''), { ...song('d', '', '', 'G C D G'), hidden: true }] };
    eq(app.songsNoKey().map(s => [s.id, app.songGuessKey(s)]), [['a', 'F#'], ['c', '']], 'tuned down; songs with a key and hidden ones left out, no chords = no guess');
    eq(app.playKeyFor({ ...app.db.songs[0], key: 'F#' }, true), 'G', 'plays in the same shapes');
    eq([app.keyGuessWrite([{ id: 'a', key: 'F#', on: false }]), app.db.songs[0].key], [0, ''], 'on Skip: not written');
    eq(app.keyGuessWrite([{ id: 'a', key: 'F#', on: true }, { id: 'b', key: 'F#', on: true }]), 1, 'on Set: written, unless the song has a key by now');
    eq(app.db.songs.map(s => s.key), ['F#', 'E', '', ''], 'only that song changed');
    eq([app.trIt('Set 1 key'), app.trIt('3 keys set (↻ Sync to save them)')], ['Imposta 1 tonalità', '3 tonalità impostate (↻ Sync per salvarle)'], 'Italian');
  },
  'durations: half-minute steps, default 3:30, stored in the band file'(app, eq) {
    if (!app.durParse) return;   // older build under test
    eq([app.durParse('3:30'), app.durParse('3:44'), app.durParse('3:46'), app.durParse('4'), app.durParse('2,5'), app.durParse(''), app.durParse('abc')],
      [210, 210, 240, 240, 150, '', null], 'parse and round');
    eq([app.durFmt(210), app.durFmt(3690), app.durOf({}), app.durOf({ dur: 300 })], ['3:30', '1:01:30', 210, 300], 'format and default');
    const f = fixture();
    const d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    d.songs[0].dur = 270;
    const out = app.decomposeDb(d, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(out.band.songs[d.songs[0].id].dur, 270, 'band file');
    eq(out.cat.songs[d.songs[0].id].dur, undefined, 'not in songs.json');
  },
  'Artist and tags are two fields; older entries are split'(app, eq) {
    const sp = e => { const r = app.songSplit(clone(e)); return [r.artist, r.tags]; };
    eq(sp({ title: 'x', tags: 'Ligabue ,  Italiana' }), ['Ligabue', 'Italiana'], 'Italiana is a tag');
    eq(sp({ title: 'x', tags: 'U2,' }), ['U2', ''], 'trailing comma');
    eq(sp({ title: 'x', tags: 'Robert Johnson, The Rolling Stones' }), ['Robert Johnson, The Rolling Stones', ''], 'two artists');
    eq(sp({ title: 'x', tags: 'Italiana' }), [undefined, 'Italiana'], 'no artist found: left unset');
    eq(sp({ title: 'x', artist: '', tags: 'rock' }), ['', 'rock'], 'an artist cleared by hand stays empty');
    eq(sp({ title: 'x', artist: 'U2', tags: 'u2, rock' }), ['U2', 'rock'], 'an older build put the artist back in the tags');
    eq(app.songSplit({ ref: true }), { ref: true }, 'pointers untouched');
    const f = fixture(), old = clone(f.cat);
    Object.values(old.songs).forEach(c => { c.tags = [c.artist, c.tags].filter(Boolean).join(', '); delete c.artist; });
    eq(app.mineSig(old.songs.a1), app.mineSig(f.cat.songs.a1), 'same signature before and after the split');
    const d = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const a1 = d.songs.find(s => s.id === 'a1');
    eq([a1.artist, a1.tags], ['Artist A', ''], 'composed');
    a1.tags = 'folk';
    eq([app.livePubSong(a1, 0).a, app.livePubSong(a1, 0).g], ['Artist A', ['Artist A', 'folk']], 'audience page: artist, and bubbles for both');
    delete a1.artist;
    const out = app.decomposeDb(d, clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq([out.cat.songs.a1.artist, out.cat.songs.a1.tags], ['Artist A', 'folk'], 'a push never blanks an artist it doesn\'t know');
  },
  'Sync: three-way merge, clashes held, untouched files written back byte for byte'(app, eq) {
    const f = fixture(), make = () => app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const base = make(), song = (d, id) => d.songs.find(s => s.id === id), keys = x => app.syncDiff(...x).map(d => d.type + ' ' + d.key);
    eq(keys([base, make()]), [], 'no changes');
    const l = make(), r = make();
    song(l, 'a1').title = 'Alpha 2'; song(l, 'a1').crd = song(l, 'a1').crd.replace('Hello', 'Hi'); song(l, 'b2').dur = 240;
    song(r, 'a1').dur = 300; song(r, 'b2').dur = 270;
    eq(keys([base, l]), ['edit s:a1', 'edit s:b2'], 'the Local tab\'s list');
    const m = app.syncMerge(base, l, r);
    eq([song(m.db, 'a1').title, song(m.db, 'a1').dur, /Hi there/.test(song(m.db, 'a1').crd)], ['Alpha 2', 300, true], 'edits of different fields combine');
    eq([song(m.db, 'b2').dur, m.hold], [240, { 's:b2': true }], 'the same field on both sides: kept here and held');
    eq(song(app.syncOut(m.db, r, m.hold), 'b2').dur, 270, 'a held song isn\'t sent');
    eq(app.syncMerge(base, m.db, r, {}).hold, { 's:b2': true }, 'and the clash is found again');
    const again = app.syncMerge(r, m.db, r, {});
    eq([song(again.db, 'b2').dur, again.hold], [240, {}], 'Keep mine: goes out next time');
    const out = app.decomposeDb(app.syncOut(app.syncMerge(base, make(), base).db, base, {}), clone(f.cat), clone(f.band), clone(f.user), 'me');
    eq(JSON.stringify(out.cat.songs), JSON.stringify(f.cat.songs), 'nothing changed: songs.json untouched');
  },
  'Sync: added, removed, never synced'(app, eq) {
    const f = fixture(), make = () => app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null), ids = d => d.songs.map(s => s.id);
    const base = make(), extra = { id: 'n1', title: 'New', key: 'C', capo: '', crd: 'C' };
    let l = make(), r = make(); l.songs.push(clone(extra)); r.songs = r.songs.filter(s => s.id !== 'b2');
    let m = app.syncMerge(base, l, r);
    eq([ids(m.db), m.hold], [['a1', 'n1'], {}], 'new here kept, removed there gone');
    l = make(); r = make(); l.songs = l.songs.filter(s => s.id !== 'b2');
    eq(ids(app.syncMerge(base, l, r).db), ['a1'], 'deleted here stays deleted');
    r.songs[1].dur = 300;
    eq(ids(app.syncMerge(base, l, r).db), ['a1', 'b2'], 'unless edited there meanwhile');
    l = make(); l.songs[1].title = 'Other'; l.songs.push(clone(extra)); r = make();
    m = app.syncMerge(null, l, r);
    eq(m.hold, { 's:b2': true, 's:n1': true }, 'no base: every difference is held');
    eq(ids(app.syncOut(m.db, r, m.hold)), ['a1', 'b2'], 'and none is sent');
  },
  'Sync: tuning is one change, setlist edits on both sides combine'(app, eq) {
    const f = fixture(), make = () => app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const base = make(), l = make(), r = make();
    app.flipTune(l, false);
    eq(app.syncDiff(base, l).map(d => d.key), ['set'], 'not one change per song');
    r.songs[0].dur = 300;
    const m = app.syncMerge(base, l, r);
    eq([m.db.tuneUp, m.db.songs[0].dur, m.db.songs[0].capo, m.hold], [false, 300, l.songs[0].capo, {}], 'the flip and their edit');
    const a = make(), b = make();
    a.setlists[0].items.splice(1, 1); b.setlists[0].items.push({ iid: 'x9', type: 'section', name: 'Encore' }); b.setlists[0].name = 'Gig 2';
    const s = app.syncMerge(base, a, b);
    eq([s.db.setlists[0].name, s.db.setlists[0].items.map(it => it.songId || it.name), s.hold], ['Gig 2', ['Set 1', 'b2', 'Encore'], {}], 'removed here, added and renamed there');
    const c = make(); c.setlists[0].items[0].collapsed = true;
    eq(app.syncDiff(base, c), [], 'folding a section isn\'t a change');
  },
  'Reader: who requested the open song'(app, eq) {
    const text = (id, l) => app.crdReqHtml(id, l).replace(/<[^>]*>/g, '|').replace(/\|+/g, '|');
    const list = [
      { songId: 'a1', name: 'Anna', at: 2, status: 'played' }, { songId: 'a1', name: 'Marco', at: 1 }, { songId: 'a1', name: ' marco ', at: 3 },
      { songId: 'a1', at: 4 }, { songId: 'a1', name: 'Gone', at: 5, status: 'dismissed' },
      { songId: 'b2', at: 1 }, { songId: 'c3', name: '<b>x</b>', at: 1 }, { text: 'a1', name: 'Free', at: 1 },
    ];
    eq(text('a1', list), '🙋 ×4 |Marco|Anna|', 'oldest first, one chip per name, dismissed left out');
    eq(text('b2', list), '🙋 ×1 ', 'nameless: just the count');
    const msgs = [{ songId: 'a1', name: 'Anna', msg: 'Auguri <b>', at: 2 }, { songId: 'a1', msg: 'Per noi', at: 1 }, { songId: 'a1', msg: 'no', at: 3, status: 'dismissed' }];
    eq(text('a1', msgs), '🙋 ×2 |Anna|“Per noi”|“Auguri &lt;b&gt;” — Anna|', 'messages, oldest first, signed when several asked');
    eq(text('a1', msgs.slice(0, 1)), '🙋 ×1 |Anna|“Auguri &lt;b&gt;”|', 'one request: the name is already there');
    eq(app.crdReqHtml('zz', list), '', 'not requested: nothing');
    eq(app.crdReqHtml('c3', list).includes('<b>'), false, 'names are escaped');
  },
  'Section texts: which ones come before a song'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const song = id => ({ type: 'song', songId: id }), sec = (name, x) => ({ type: 'section', name, ...x });
    const sl = { items: [sec('One', { text: 'hello' }), song('a1'), song('a1'), sec('Talk', { text: 'talk' }), sec('Ask', { reqs: true, text: 'ask' }), { type: 'section-end' }, sec('Two', { text: 'two' }), song('b2'), sec('End', { encore: true, text: 'bye' }), song('a1')] };
    const at = once => app.secTexts(sl, once).map(t => [t.name, t.at, t.n]);
    eq([at(false), at(true).map(t => t[1])], [[['One', 0, 0], ['Talk', 2, 3], ['Two', 2, 6]], [0, 1, 1]], 'songs before each one, never a Requests or Encore section; the Live tab counts a repeat once');
    const T = app.secTexts(sl, false), stop = { n: 4 }, told = T[1], got = (i, j, o) => app.crdSecTexts(T, i, j, o).map(t => t.name).join('+');
    eq([got(-1, 0), got(0, 1), got(1, 2), got(1, 2, { stop }), got(1.5, 2, { told }), got(1.5, 2, { stop, told }), got(2, 3), got(3, -1)],
      ['One', '', 'Talk+Two', 'Talk', 'Two', '', '', ''], 'first song, inside, two sections, stopping at requests, after one, back at them, encore, end');
    eq(app.slSig({ items: [sec('A', { iid: 'x' })] }) === app.slSig({ items: [sec('A', { iid: 'x', text: 't' })] }), false, 'a changed text is a change to the setlist');
    eq(JSON.stringify(app.followPayload(app.db.songs[0])).includes('hello'), false, 'not in what followers get');
  },
  '🙋 Requests sections: where they stand, what they list'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const song = id => ({ type: 'song', songId: id }), sec = reqs => ({ type: 'section', name: 'S', ...(reqs ? { reqs: true } : {}) });
    const sl = { items: [sec(), song('a1'), song('a1'), sec(true), { type: 'section-end' }, song('b2'), sec(true)] };
    const at = (sl, once) => app.liveStops(sl, once).map(s => [s.kind, s.at, s.end]);
    eq([at(sl, false), at(sl, true)], [[['reqs', 2, 2], ['reqs', 3, 3]], [['reqs', 1, 1], ['reqs', 2, 2]]], 'songs before each one; the Live tab counts a repeat once');
    const st = [{ kind: 'reqs', at: 2, end: 2 }, { kind: 'encore', at: 4, end: 7 }], next = (i, j) => app.crdListStops(st, i, j).map(s => s.at);
    eq([next(0, 1), next(1, 2), next(1.5, 2), next(2, 3), next(3, -1), next(5, -1), next(6, 7), next(7, -1), app.crdListStops(undefined, 0, 1)],
      [[], [2], [2], [], [4], [4], [4], [], []], 'between two songs, after a request, past it, at the end, inside an encore, after it, none');
    const enc = { items: [song('a1'), { type: 'section', name: 'E', encore: true }, song('b2'), song('a1'), { type: 'section-end' }] };
    eq([at(enc, false), at(enc, true), [...app.livePlannedIds(enc)]], [[['encore', 1, 3]], [['encore', 1, 2]], ['a1']], 'an encore\'s songs aren\'t planned, unless they\'re in the setlist too');
    const keep = app.db.songs;
    app.db.songs = [{ id: 'z', title: 'Zeta' }, { id: 'a1', title: 'Alpha' }, { id: 'm', title: 'Mid' }, { id: 't', title: 'T', tryOut: true }, { id: 'h', title: 'H', hidden: true }, { id: 'p', title: 'P' }, { id: 'u', title: 'U', mine: true }];
    eq([app.liveMoreSongs({ items: [song('a1')] }, id => id === 'p').map(s => s.id), app.liveMoreSongs(undefined, () => false).map(s => s.id)], [['m', 'z'], ['a1', 'm', 'p', 'z']], 'More: Ready, not in the setlist, not played, by title');
    const set = (type, liveType, ...ids) => ({ type, liveType, items: ids.map(song) });
    app.db.songs = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id, title: id }));
    app.db.setlists = [set('live', 'gig', 'd'), set('live', 'rehearsal', 'e', 'e'), set('generic', undefined, 'e', 'b'), set('live', 'soundcheck', 'e')];
    const more = (reqs, likes) => app.liveMoreSongs(undefined, () => false, reqs, likes).map(s => s.id).join('');
    eq(more([{ songId: 'f' }, { songId: 'a', status: 'dismissed' }, { text: 'x' }], { c: 3, a: 1 }), 'fcadeb', 'More: requests, likes, gig/showcase setlists, all setlists');
    eq(more(), 'debacf', 'then title');
    app.db.songs = keep;
    const kinds = items => { app.sectionReqsClose(items); return items.map(x => x.songId || (x.type === 'section' ? (x.reqs ? 'R' : 'S') : '/')).join(' '); }, end = { type: 'section-end' };
    eq([kinds([sec(true), song('a1'), song('b2')]), kinds([sec(true), song('a1'), end, song('b2')]), kinds([sec(true), end, song('a1')]), kinds([sec(true), sec(), song('a1')]), kinds([sec(true)])],
      ['R / a1 b2', 'R / a1 b2', 'R / a1', 'R S a1', 'R'], 'a requests section holds no songs: they come after it');
    const list = [
      { id: '1', songId: 'b2', at: 1 }, { id: '2', text: 'Play Volare', at: 2 }, { id: '3', text: ' play  volare', at: 3 }, { id: '4', text: 'Ciao', at: 1, status: 'dismissed' },
      { id: '5', songId: 'a1', at: 1 }, { id: '6', songId: 'gone', at: 1 }, { id: '7', songId: 'b2', at: 4, status: 'played' },
    ];
    const ids = (inSet, played) => app.liveReqWaiting(list, new Set(inSet), id => played.includes(id)).map(g => g.reqs.map(r => r.id));
    eq(ids(['a1'], []), [['2', '3'], ['1']], 'messages too, not the setlist\'s, dismissed or deleted songs');
    eq(ids([], ['b2']), [['2', '3'], ['5']], 'played ones left out');
    eq(app.liveReqPlanned(list, new Set(['a1', 'b2']), id => id === 'b2').map(g => g.reqs.map(r => r.id)), [['5'], ['1', '7']], 'the setlist\'s own requested songs, played ones last');
    const done = (inSet, played) => app.liveReqDone([...list, { id: '8', text: 'Fatta', at: 1, status: 'played' }], new Set(inSet), app.liveReqWaiting(list, new Set(inSet), id => played.includes(id))).map(g => g.reqs.map(r => r.id));
    eq([done(['a1'], ['b2']), done(['a1'], [])], [[['1', '7'], ['8']], [['8']]], 'played ones outside it, not while asked again, not dismissed');
    const b = clone(f.band); app.slIids(b.setlists[0]); app.db.setlists = [clone(b.setlists[0])];
    app.db.setlists[0].items[0].reqs = true;
    const ops = app.setlistOps({ band: b }, { band: b }, new Set());
    eq(ops[0].items[0].changes, { reqs: { from: '', to: true } }, 'a mate\'s change is proposed');
    app.setlistApply(b.setlists[0], ops[0]);
    eq(b.setlists[0].items[0].reqs, true, 'and applied');
  },
  'Bulk tags and artists: add, remove, rename, merge'(app, eq) {
    const mk = () => [{ artist: 'U2', tags: 'rock' }, { artist: 'Toto', tags: 'Rock, acustic, acoustic' }, { tags: '' }];
    const run = (fn, ...a) => { const l = mk(), n = app[fn](l, ...a); return [n, l.map(s => [s.artist, s.tags])]; };
    eq(run('tagsAdd', 'tags', ['rock', 'live']), [3, [['U2', 'rock, live'], ['Toto', 'Rock, acustic, acoustic, live'], ['', 'rock, live']]], 'no doubles; an unset artist is set empty, so the tags stay tags');
    eq(run('tagsAdd', 'tags', ['u2'])[0], 2, 'a tag that is the song\'s artist is not added');
    eq(run('tagsAdd', 'artist', ['Rock']), [3, [['U2, Rock', ''], ['Toto, Rock', 'acustic, acoustic'], ['Rock', '']]], 'an artist leaves the tags');
    eq(run('tagsRemove', 'tags', ['ROCK']), [2, [['U2', ''], ['Toto', 'acustic, acoustic'], [undefined, '']]], 'any case; untouched songs stay as they are');
    eq(run('tagsRemove', 'artist', ['u2']), [1, [['', 'rock'], ['Toto', 'Rock, acustic, acoustic'], [undefined, '']]], 'the last artist: empty, tags kept');
    eq(run('tagRename', 'tags', 'acustic', 'acoustic'), [1, [['U2', 'rock'], ['Toto', 'Rock, acoustic'], [undefined, '']]], 'merge');
    eq(run('tagRename', 'tags', 'Rock', 'rock')[1][1], ['Toto', 'rock, acustic, acoustic'], 'only the spelling');
    eq(run('tagRename', 'artist', 'U2', 'The U2')[1][0], ['The U2', 'rock'], 'artist');
    eq([app.trIt('1 song changed'), app.trIt('Remove "rock" from 3 songs?')], ['1 canzone modificata', 'Togliere "rock" da 3 canzoni?'], 'Italian');
  },
  'Songs out of a section and back in (← / →)'(app, eq) {
    const f = fixture();
    app.db = app.composeDb(clone(f.cat), clone(f.band), clone(f.user), null);
    const mk = str => str.split(' ').map(x => x === 'S' ? { type: 'section', name: 'S' } : x === 'C' ? { type: 'section', name: 'S', collapsed: true } : x === '|' ? { type: 'section-end', iid: 'e' } : { type: 'song', songId: x });
    const str = l => l.map(it => it.type === 'section' ? (it.collapsed ? 'C' : 'S') : it.type === 'section-end' ? '|' : it.songId).join(' ');
    const run = (fn, s, i) => { const l = mk(s), n = app[fn](l, i); return [str(l), n]; };
    eq(run('sectionOut', 'S a1 b2 a1 S b2', 2), ['S a1 | b2 a1 S b2', 2], 'this one and the ones after, the next section stays');
    eq(run('sectionOut', 'S a1 b2 | a1 S b2', 2), ['S a1 | b2 a1 S b2', 1], 'the old end moves up, no extra one');
    eq(run('sectionOut', 'S a1 b2', 1), ['S | a1 b2', 2], 'from the first song: the section is left empty');
    eq(run('sectionIn', 'S a1 | b2 a1 S b2', 3), ['S a1 b2 a1 S b2', 2], 'back in, up to the next section');
    eq(run('sectionIn', 'C a1 | b2', 3), ['S a1 b2', 1], 'a collapsed section opens');
    eq(run('sectionIn', 'S a1 | b2 a1', 4), ['S a1 | b2 a1', 0], 'only from the first song after the section');
    eq([app.sectionJustAbove(mk('a1 S b2'), 0), app.sectionJustAbove(mk('S a1 b2'), 1), app.sectionJustAbove(mk('S | b2'), 2), app.sectionJustAbove(mk('S a1 | b2 | a1'), 5)], [null, null, 0, null], 'where → shows');
    const l = mk('S a1 b2 | a1'); app.sectionOut(l, 1); eq(l[1].iid, 'e', 'the end keeps its id');
    eq([app.trIt('1 song out of the section'), app.trIt('3 songs into the section')], ['1 canzone tolta dalla sezione', '3 canzoni messe nella sezione'], 'Italian');
  },
  'New song: says when it exists already'(app, eq) {
    const rank = (a, b) => app.dupRank(app.dupKey(a), app.dupKey(b));
    eq([rank('the weight', 'The Weight'), rank('Weight', 'The Weight'), rank('Perche no', 'Perché no?'), rank('Creep (acoustic)', 'Creep'), rank('Hey Jude - Remastered 2015', 'Hey Jude')], [3, 3, 3, 3, 3], 'the same');
    eq([rank('Knocking on Heavens Door', "Knockin' on Heaven's Door"), rank('Wonderwal', 'Wonderwall')], [2, 2], 'a spelling apart');
    eq([rank('Wond', 'Wonderwall'), rank('Wonderwall live', 'Wonderwall')], [1, 1], 'while typing, or with more words');
    eq([rank('Hello', 'Hells'), rank('Symphony part 1', 'Symphony part 2'), rank('', 'Alpha'), rank('Alpha', ''), rank('One', 'Nobody')], [0, 0, 0, 0, 0], 'other songs');
    app.db = { songs: [{ id: 'a', title: 'Angie', artist: 'The Rolling Stones' }, { id: 'h', title: 'Hallelujah', artist: '', hidden: true }, { id: 'm', title: 'Mine all mine', mine: true }, { id: 't', title: 'Angie', tmp: true }], setlists: [], tuneUp: false };
    const f = (t, a) => app.dupFind(t, a).map(h => [h.id, h.where, h.same]);
    eq([f('angie', ''), f('Angie', 'Rolling Stones'), f('Angie', 'Someone else')], [[['a', 'band', true]], [['a', 'band', true]], [['a', 'band', false]]], 'the artist tells two songs apart');
    eq([f('hallelujah', 'Jeff Buckley'), f('mine all mine', ''), f('  ', '')], [[['h', 'hidden', true]], [['m', 'mine', true]], []], 'hidden and 👤 songs');
  },
  'song links: a first-result search on the chords site, safely encoded'(app, eq) {
    eq(new URL(app.ugPageUrl('Me & "You"', 'A#B')).searchParams.get('q'), '\\site:tabs.ultimate-guitar.com A#B Me & "You" chords', 'title and artist');
    eq(new URL(app.ugPageUrl('Alpha', '')).searchParams.get('q'), '\\site:tabs.ultimate-guitar.com Alpha chords', 'no artist');
  },
  'song links: a pasted sheet lands in the song\'s playing key'(app, eq) {
    app.db = { songs: [], setlists: [], tuneUp: false };
    const run = (s, t) => { app.ugPasteOn(s, t); return [s.crd, s.capo]; };
    eq(run({ key: 'C', origKey: 'C', capo: '' }, 'C G\nla la'), ['C G\nla la', ''], 'same key: as copied');
    eq(run({ key: 'D', origKey: 'C', capo: '' }, 'C G\nla la'), ['D A\nla la', ''], 'from the original key to the band key');
    eq(run({ key: 'C', origKey: 'C', capo: '' }, 'Capo 3\nA E\nla la'), ['A E\nla la', '3'], 'the sheet\'s capo is taken, its shapes stay');
    eq(run({ key: 'C', origKey: 'C', capo: '5' }, 'Capo 3\nA E\nla la'), ['G D\nla la', '5'], 'the song\'s own capo wins');
    eq(run({ key: '', origKey: '', capo: '' }, 'C G\nla la'), ['C G\nla la', ''], 'no keys: as copied');
  },
  'Setlist images: packed for the device storage, back exactly the same'(app, eq) {
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    for (let n = 1; n < 24; n++) for (const pad of ['', '=', '==']) {
      let b = ''; for (let i = 0; i < n; i++) b += abc[(i * 37 + n * 11) % 64];
      const u = 'data:image/jpeg;base64,' + b + pad;
      eq(app.imgUnpack(app.imgPack(u)), u, 'length ' + n + pad);
    }
    const big = 'data:image/png;base64,' + abc.repeat(100);
    eq(app.imgPack(big).length < big.length / 2, true, 'much shorter');
    eq([app.imgPack('https://x/y.jpg'), app.imgUnpack(big), app.imgUnpack('')], ['https://x/y.jpg', big, ''], 'anything else is left alone');
  },
  'Past gigs: a smaller copy of the poster isn\'t a changed setlist'(app, eq) {
    app.db = { songs: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], setlists: [], tuneUp: false };
    const sl = { name: 'Gig', img: 'data:image/jpeg;base64,AAAA', items: [{ type: 'song', songId: 'a' }] };
    const g = { setImg: true, nameAuto: true, setSig: JSON.stringify([['a'], 'Gig', '54000:oldtail']) };
    eq(app.livePgSetChanged(g, sl), false, 'an older sig, another size');
    eq(app.livePgSetChanged({ ...g, setSig: app.livePgSetSig(sl, true, true) }, sl), false, 'a new sig');
    eq(app.livePgSetChanged(g, { ...sl, img: undefined }), true, 'image removed');
    eq(app.livePgSetChanged(g, { ...sl, items: [{ type: 'song', songId: 'b' }] }), true, 'other songs');
    eq(app.livePgSetChanged({}, sl), false, 'no sig');
  },
  'Italian: patterns match whole messages, with singular and plural'(app, eq) {
    const it = app.trIt;
    eq([it('1 song'), it('12 songs'), it('⏱ 1 song · 3:30 · 2:00 left')], ['1 canzone', '12 canzoni', '⏱ 1 canzone · 3:30 · mancano 2:00'], 'counts');
    eq([it('Folk Song'), it('Write a song for me'), it('My songs are here')], [null, null, null], 'other text with "song" in it is left alone');
    eq(it('Moved to 👤 My songs, out of the band — ↻ Sync to keep it'), 'Spostata in 👤 Le mie canzoni, fuori dalla band — ↻ Sync per tenerla', 'not half translated');
    eq([it('LIVE · Gig · 1 song'), it('🧹 Removed 2 labels, tidied spacing'), it('Alpha, song')], ['LIVE · Serata · 1 canzone', '🧹 Tolte 2 etichette, spazi sistemati', null], 'parts');
    eq(it('Durations found: 2 of 3 (↻ Sync to save them)'), 'Durate trovate: 2 su 3 (↻ Sync per salvarle)', 'the most specific pattern wins');
    const bad = Object.entries(app.I18N_IT).filter(([k, v]) => {
      const n = (k.match(/\{[#s]?\}/g) || []).length, u = v.match(/\{\d*(?=[:}])/g) || [];
      return u.filter(x => x === '{').length > n || u.some(x => +x.slice(1) > n) || (n && !u.length && !/\{s\}/.test(k));
    }).map(e => e[0]);
    eq(bad, [], 'every Italian side uses only parts its English side catches');
  },
};
if (typeof module !== 'undefined') module.exports = { TESTS };
