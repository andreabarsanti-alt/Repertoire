// Makes the old-Safari copies of the app's script (iOS 12/13: no `?.` or `??`).
// index.html → legacy.js, request.html → request-legacy.js (and the same under dev/ once its copy has the loader).
// The page loads its copy only when its own script failed to parse (see the loader after the
// main <script>). Generated: never edit the .js files by hand; run `node tools/build-legacy.mjs`
// after changing index.html or request.html (the legacy workflow also does it on push).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ESBUILD = 'esbuild@0.24.0';
const PAIRS = [['index.html', 'legacy.js'], ['request.html', 'request-legacy.js'],
  ['dev/index.html', 'dev/legacy.js'], ['dev/request.html', 'dev/request-legacy.js']];

for (const [src, out] of PAIRS) {
  if (!existsSync(src)) continue;
  const html = readFileSync(src, 'utf8');
  const m = /<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('no script in ' + src);
  // dev/ copies get theirs once the dev branch's build carries the loader.
  if (src.startsWith('dev/') && !html.includes(out.split('/').pop() + '?v=')) { console.log('no loader, skipped', src); continue; }
  const js = execFileSync('npx', ['--yes', ESBUILD, '--loader=js', '--target=safari12', '--log-level=error'],
    { input: m[1], encoding: 'utf8', maxBuffer: 64 << 20 });
  const body = `// GENERATED from ${src} by tools/build-legacy.mjs for old Safari (iOS 12/13). Do not edit.\n${js}`;
  const prev = existsSync(out) ? readFileSync(out, 'utf8') : '';
  if (prev !== body) { writeFileSync(out, body); console.log('wrote', out); } else console.log('unchanged', out);
  // The loader's cache-buster: a hash of the copy, so a new copy is never served from cache.
  const name = out.split('/').pop(), v = createHash('sha1').update(body).digest('hex').slice(0, 10);
  const re = new RegExp(`(src="${name.replace('.', '\\.')}\\?v=)[0-9a-f]+`);
  if (!re.test(html)) throw new Error(src + ' has no loader for ' + name);
  const html2 = html.replace(re, `$1${v}`);
  if (html2 !== html) { writeFileSync(src, html2); console.log('set', src, 'v=' + v); }
}
