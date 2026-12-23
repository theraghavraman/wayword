import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../js/progress.js';

const KEY = 'wayword.v1', LAST = 'wayword.v1.last', LESSON = 'wayword.lesson';
let n = 0;
const box = (start = {}) => { const m = new Map(Object.entries(start)); return { m, full: false, getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (this.full) throw new Error('full'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; };
const files = (start = {}) => { const m = new Map(Object.entries(start)); return { m, full: false, loadText: (k) => m.get(k) ?? null, saveText(k, v) { if (this.full) return false; m.set(k, v); return true; }, removeText: (k) => { m.delete(k); return true; } }; };
/** Opens the app's storage again, as after a restart. */
async function open(page, disk) {
  Object.defineProperty(globalThis, 'localStorage', { value: page, configurable: true, writable: true });
  if (disk) globalThis.WaywordNative = disk; else delete globalThis.WaywordNative;
  return import(`../js/store.js?${++n}`);
}
const learn = (st, k = 3) => { st.S.lang = 'es'; st.S.onboarded = true; const c = P.courseOf(st.S); for (let i = 0; i < k; i++) { c.done[`0-L${i}`] = 1; P.record(c, `w0-${i}`, true, 1.7e12); } st.S.stamps = 77; st.save(); };
const same = (st, k = 3) => { assert.equal(st.S.stamps, 77); assert.equal(Object.keys(st.S.courses.es.done).length, k); assert.ok(st.S.courses.es.items['w0-1'].seen >= 1); };

for (const [where, disk] of [['browser', () => null], ['phone', () => files()]]) {
  test(`${where}: progress is there after a restart`, async () => {
    const p = box(), d = disk(); let st = await open(p, d); assert.equal(st.trouble, null); learn(st);
    st = await open(p, d); same(st); assert.equal(st.trouble, null);
  });
  test(`${where}: a damaged save falls back to the copy from the last start`, async () => {
    for (const bad of ['', '{', '{"v":1', 'null', '[]', '{"v":1,"courses":null}', '{"v":1,"courses":[]}', '\u0000\u0000']) {
      const p = box(), d = disk(); learn(await open(p, d)); await open(p, d); // the second start keeps a copy
      p.m.set(KEY, bad); d?.m.set('progress', bad);
      const st = await open(p, d); same(st); assert.equal(st.trouble, bad === '' ? null : 'recovered', JSON.stringify(bad));
      learn(st, 5); same(await open(p, d), 5);
    }
  });
  test(`${where}: when nothing can be read, the damaged copy is kept and said so`, async () => {
    const p = box({ [KEY]: '{"v":1,"cour', [LAST]: 'x' }), d = disk(); d?.m.set('progress', '{"v":1,"cour');
    const st = await open(p, d); assert.equal(st.trouble, 'lost'); assert.equal((d ? d.m.get('progress-damaged') : p.m.get('wayword.v1.damaged')), '{"v":1,"cour');
    learn(st); same(await open(p, d));
  });
  test(`${where}: full storage is reported once, keeps the old save, and works again later`, async () => {
    const p = box(), d = disk(); const st = await open(p, d); learn(st);
    let told = 0; const old = globalThis.dispatchEvent; globalThis.dispatchEvent = (e) => { if (e.type === 'wayword-unsaved') told++; return true; };
    p.full = true; if (d) d.full = true; st.S.stamps = 1; assert.equal(st.save(), false); assert.equal(st.save(), false); assert.equal(told, 1); assert.equal(st.trouble, 'full');
    same(await open(box(Object.fromEntries(p.m)), d && files(Object.fromEntries(d.m))));
    p.full = false; if (d) d.full = false; assert.equal(st.save(), true); assert.equal(st.trouble, null); globalThis.dispatchEvent = old;
  });
  test(`${where}: erase leaves nothing behind, not even in the copies`, async () => {
    const p = box(), d = disk(); let st = await open(p, d); learn(st); st.saveLesson({ queue: [{}] }); st = await open(p, d); st.reset();
    for (const t of [...p.m.values(), ...(d ? d.m.values() : [])]) assert.ok(!t.includes('w0-1') && !t.includes('77'), t);
    st = await open(p, d); assert.equal(st.S.lang, null); assert.equal(st.savedLesson(), null);
  });
  test(`${where}: an unfinished lesson and a progress code survive`, async () => {
    const p = box(), d = disk(); let st = await open(p, d); learn(st); st.saveLesson({ queue: [{ type: 'gap' }], at: 0 });
    st = await open(p, d); assert.equal(st.savedLesson().queue[0].type, 'gap'); const code = st.exportCode(); st.reset();
    for (const bad of ['', 'hello', btoa('{"v":2}'), btoa('{"v":1,"courses":7}'), code.slice(0, 80)]) assert.equal(st.importCode(bad), false);
    assert.equal(st.importCode(`${code.slice(0, 40)}\n ${code.slice(40)}`), true, 'line breaks from a chat app are fine'); same(st); same(await open(p, d));
  });
}
test('phone: updating from version 1.2.1 moves the progress into the new file', async () => {
  const p = box(); learn(await open(p)); const s = JSON.parse(p.m.get(KEY)); delete s.rev; p.m.set(KEY, JSON.stringify(s)); p.m.delete(LAST); p.m.set(LESSON, JSON.stringify({ queue: [{ type: 'gap' }] }));
  const d = files(); let st = await open(p, d); same(st); assert.equal(st.savedLesson().queue.length, 1); st.save();
  st = await open(box(), d); same(st); assert.equal(st.trouble, null, 'the file alone is enough');
});
test('phone: the newest readable copy wins', async () => {
  const p = box(), d = files(); const st = await open(p, d); learn(st, 2); const older = d.m.get('progress'); learn(st, 4); // the file is behind the page
  d.m.set('progress', older); same(await open(p, d), 4);
});
test('browser: a second tab takes over what the first one saved', async () => {
  const p = box(), heard = {}; globalThis.addEventListener = (t, f) => { heard[t] = f; }; const old = globalThis.dispatchEvent; globalThis.dispatchEvent = () => true;
  const a = await open(p); learn(a); const b = await open(p), hear = heard.storage; learn(a, 5);
  hear({ key: KEY, newValue: p.m.get(KEY) }); same(b, 5); hear({ key: KEY, newValue: '{' }); same(b, 5);
  delete globalThis.addEventListener; globalThis.dispatchEvent = old;
});
test('values of the wrong kind are replaced instead of stopping the app', () => {
  const s = P.migrate({ v: 1, tickets: 'x', streak: { n: 'many', best: 4 }, stickers: {}, stamps: '5', courses: { es: { done: [], items: 'w0-1:x,y,z;w0-2:1,abc,2,1;;w0-3', mistakes: 'a', km: 3 }, fr: null, de: { items: null } }, goal: 40 });
  assert.equal(s.tickets.n, P.MAX_TICKETS); assert.equal(s.streak.n, 0); assert.equal(s.streak.best, 4); assert.deepEqual(s.stickers, []); assert.equal(s.stamps, 50); assert.equal(s.goal, 40);
  assert.deepEqual(Object.keys(s.courses.es.items), ['w0-2']); assert.deepEqual(s.courses.es.mistakes, []); assert.deepEqual(s.courses.es.done, {}); assert.deepEqual(s.courses.fr, P.newCourse()); assert.deepEqual(s.courses.de.items, {});
});
test('nothing leaves the device', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const page = read('index.html'); assert.doesNotMatch(page, /(src|href)="(https?:)?\/\//); assert.match(page, /Content-Security-Policy" content="default-src 'self'/);
  for (const f of ['css/app.css', 'sw.js', ...['app', 'art', 'audio', 'course', 'engine', 'lesson', 'progress', 'store', 'ui'].map((x) => `js/${x}.js`)]) assert.doesNotMatch(read(f).replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\/|sendBeacon|XMLHttpRequest|WebSocket|EventSource|@import/, f);
  const m = read('android/app/src/main/AndroidManifest.xml'); assert.doesNotMatch(m, /permission\.INTERNET"/); assert.match(m, /dataExtractionRules=/); assert.match(m, /fullBackupContent=/); assert.match(m, /MetricsOptOut" android:value="true"/);
  for (const f of ['data_extraction_rules', 'backup_rules']) for (const d of ['root', 'file', 'database', 'sharedpref', 'external']) assert.match(read(`android/app/src/main/res/xml/${f}.xml`), new RegExp(`exclude domain="${d}" path="."`));
});
