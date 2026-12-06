// node --test tests/run-node.mjs  (CI: .github/workflows/tests.yml). Tests dev/index.html when
// there is one (on main that's the next build; the root app switches later), else index.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadApp } = require('./harness.js');
const { TESTS } = require('./tests.js');
const devCopy = new URL('../dev/index.html', import.meta.url);
// TEST_HTML=index.html tests another copy (e.g. the root app while dev/ holds an older build).
const html = readFileSync(process.env.TEST_HTML ? new URL('../' + process.env.TEST_HTML, import.meta.url) : existsSync(devCopy) ? devCopy : new URL('../index.html', import.meta.url), 'utf8');
for (const [name, fn] of Object.entries(TESTS)) test(name, () => fn(loadApp(html), (a, b, what) => assert.deepEqual(a, b, what)));
