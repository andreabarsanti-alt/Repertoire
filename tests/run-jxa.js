// osascript -l JavaScript tests/run-jxa.js <repo dir>  — the same tests on a Mac without node.
function run(argv) {
  ObjC.import('Foundation');
  const read = f => $.NSString.stringWithContentsOfFileEncodingError(f, $.NSUTF8StringEncoding, null).js;
  const dir = argv[0] || '.';
  eval(read(dir + '/tests/harness.js')); eval(read(dir + '/tests/tests.js').replace('const TESTS', 'var TESTS'));
  const html = read(dir + '/index.html'), out = []; let fails = 0;
  for (const name of Object.keys(TESTS)) {
    try { TESTS[name](loadApp(html), (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); }); out.push('ok   ' + name); }
    catch (e) { fails++; out.push('FAIL ' + name + ' — ' + e.message); }
  }
  out.push(fails ? `${fails} failed` : 'all passed');
  return out.join('\n');
}
