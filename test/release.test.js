import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('the version is the same everywhere, so that an update really reaches people', () => {
  const v = JSON.parse(read('package.json')).version;
  assert.equal(read('sw.js').match(/VERSION = '(.*?)'/)[1], v, 'sw.js'); assert.equal(read('android/app/build.gradle').match(/versionName "(.*?)"/)[1], v, 'build.gradle');
});
test('everything the app needs is kept for offline use', () => {
  const sw = read('sw.js'), list = new Function(`${sw.match(/const FILES = [\s\S]*?;\n/)[0]} return FILES;`)();
  for (const f of list) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  for (const d of ['js', 'js/lang']) for (const f of readdirSync(new URL(`../${d}`, import.meta.url)).filter((x) => x.endsWith('.js'))) assert.ok(list.includes(`${d}/${f}`), `${d}/${f} is missing in sw.js`);
});
