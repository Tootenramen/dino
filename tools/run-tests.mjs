// Optional developer helper: runs the logic tests in Node (no browser needed).
// The app itself has no build step and no dependencies. Usage: node tools/run-tests.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineTests, runTests } from '../tests/tests.js';
import { specKnown } from '../js/art.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const data = {};
for (const n of ['curriculum', 'activities', 'lines', 'stories', 'rewards', 'readiness']) data[n] = JSON.parse(read(`data/${n}.json`));

function walk(dir) {
  return readdirSync(join(root, dir)).flatMap((f) => { const p = `${dir}/${f}`; return statSync(join(root, p)).isDirectory() ? walk(p) : [p]; });
}
const appFiles = ['index.html', 'styles.css', 'manifest.json', ...walk('js'), ...walk('data'), ...walk('assets')].map((f) => `./${f}`);
const sources = Object.fromEntries(['index.html', 'styles.css', 'manifest.json', 'sw.js', 'tests.html', ...walk('js'), ...walk('data'), ...walk('tests')].map((f) => [f, read(f)]));

const tests = defineTests({ data, specKnown, swText: read('sw.js'), exists: async (f) => existsSync(join(root, f === './' ? 'index.html' : f)), appFiles, sources });
const results = await runTests(tests, (r) => console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.group}: ${r.name}${r.ok ? '' : `\n      ${r.error}`}`));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed (Node run: browser-only tests are in tests.html)`);
process.exit(failed ? 1 : 0);
