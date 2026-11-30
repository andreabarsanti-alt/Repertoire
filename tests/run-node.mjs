// node --test tests/  (CI: .github/workflows/tests.yml)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadApp } = require('./harness.js');
const { TESTS } = require('./tests.js');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const [name, fn] of Object.entries(TESTS)) test(name, () => fn(loadApp(html), (a, b, what) => assert.deepEqual(a, b, what)));
