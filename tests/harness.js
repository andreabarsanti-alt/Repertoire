// Loads index.html's script without running the UI (boot() is skipped, the DOM is a stub), and
// returns the app's own functions for the tests. Plain JS: used by node (run-node.mjs, CI) and by
// JavaScriptCore through osascript (run-jxa.js, a Mac without node).
function loadApp(html) {
  const m = /<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('no script in index.html');
  const code = m[1].replace(/\nboot\(\);\s*$/, '\n');
  const fake = new Proxy(function () {}, {
    get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === 'matches' ? false : fake,
    apply: () => fake, construct: () => fake, set: () => true,
  });
  const store = {};
  const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, key: i => Object.keys(store)[i] ?? null, get length() { return Object.keys(store).length; } };
  const env = {
    window: fake, document: fake, navigator: fake, history: fake, screen: fake, localStorage, sessionStorage: localStorage,
    location: { search: '?profile=two_of_us', pathname: '/Repertoire/dev/index.html', href: 'https://x/Repertoire/dev/index.html', hash: '', host: 'x', origin: 'https://x' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), fetch: () => Promise.reject(new Error('no network in tests')),
    EventSource: function () {}, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, alert: () => {}, confirm: () => true, prompt: () => null,
    URLSearchParams: function (q) { const m = {}; String(q || '').replace(/^\?/, '').split('&').filter(Boolean).forEach(kv => { const [k, v = ''] = kv.split('='); m[decodeURIComponent(k)] = decodeURIComponent(v); }); this.get = k => (k in m ? m[k] : null); this.has = k => k in m; this.set = (k, v) => { m[k] = String(v); }; this.delete = k => { delete m[k]; }; this.toString = () => Object.entries(m).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); },
    crypto: { randomUUID: () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)), getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a; } },
    addEventListener: () => {}, getComputedStyle: () => fake, ResizeObserver: function () { return fake; }, MutationObserver: function () { return fake; },
  };
  const names = Object.keys(env);
  const expose = ['setCrdLabels', 'trCopy', 'screenLyrics', 'composeDb', 'decomposeDb', 'crdInKey', 'transposeCrdText', 'playKeyFor', 'sheetTextFor', 'proposalOps', 'propSplit', 'verSettle', 'verClear', 'bandCat', 'bandCopies', 'syncCopied', 'sharedEdits', 'sharedOp', 'setlistOps', 'setlistApply',
    'slIids', 'diff3', 'followSig', 'mineEntry', 'withSpelling', 'parseKeyName', 'isChordLine', 'propEq', 'slSig', 'proposalMerge', 'songMineCopy', 'catSong', 'songSplit', 'livePubSong', 'mineSource', 'songMoveToMine', 'mineSig',
    'crdAutoFix', 'crdReviewFlags', 'crdBrokenRows', 'crdAiPrompt', 'crdFixFlag', 'crdFixAllFlags', 'crdFixSummary', 'crdPlayRows', 'crdTimetable', 'crdAutoSecs', 'crdListStep', 'crdPlayedDur', 'lrcPick', 'dupKey', 'dupRank', 'dupFind', 'ugPageUrl', 'ugPasteOn', 'crdGuessKey', 'songGuessKey', 'songsNoKey', 'keyGuessWrite', 'crdLineSteps', 'crdLineAt', 'crdLineY', 'crdLineAnchor', 'followTmp', 'followPayload', 'followParse', 'leadFresh', 'gfLeaders', 'APP_BUILD_RE',
    'syncDiff', 'syncMerge', 'syncOut', 'flipTune', 'trIt', 'I18N_IT', 'crdReqHtml', 'crdListStops', 'secTexts', 'crdSecTexts', 'liveStops', 'livePlannedIds', 'liveMoreSongs', 'sectionReqsClose', 'liveReqWaiting', 'liveReqPlanned', 'liveReqDone', 'sectionOut', 'sectionIn', 'sectionJustAbove', 'tagsAdd', 'tagsRemove', 'tagRename',
    'livePgSetSig', 'livePgSetChanged', 'imgPack', 'imgUnpack', 'acct', 'ghWho', 'commitLogin', 'loginSlug', 'ghCan', 'ghRole', 'ssDaysLeft', 'ssExpiryText', 'signInForm'];
  const body = code + `\nreturn { ${expose.join(', ')}, mineBandOf: typeof mineBandOf === 'function' ? mineBandOf : null, adminTotEntries: typeof adminTotEntries === 'function' ? adminTotEntries : null, ghApi: typeof ghOtherBandConfig === 'function' ? { getGithubConfig, localStorage } : null, hlApi: typeof hlModel === 'function' ? { hlModel, hlResolve, hlAdd, hlRemove, hlStore, hlLineMarks, renderCrdHTML } : null, APP_BUILD: typeof APP_BUILD === 'string' ? APP_BUILD : undefined, get db() { return db; }, set db(v) { db = v; } };`;
  return new Function(...names, body)(...names.map(n => env[n]));
}
if (typeof module !== 'undefined') module.exports = { loadApp };
