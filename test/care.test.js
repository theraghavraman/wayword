import test from 'node:test';
import assert from 'node:assert/strict';

// Two phones and one file between them. Each phone is the Android bridge that care.js and store.js talk to.
let file = null, broken = false; const calls = [], disk = {};
globalThis.WaywordNative = {
  saveText: (n, t) => { disk[n] = t; return true; }, loadText: (n) => disk[n] ?? null, removeText: (n) => { delete disk[n]; return true; },
  setReminder: (...a) => calls.push(a), share: () => {}, syncName: () => (file === null ? '' : 'wayword-progress.json'), syncStop: () => { file = null; },
  syncPick: (make) => { if (make) file = ''; answer({ text: '' }); }, syncRead: () => answer(broken ? { error: 'file' } : { text: file }), syncWrite: (t) => { file = t; answer({ text: '' }); },
};
const answer = (out) => setTimeout(() => globalThis.waywordSync(out));
const store = await import('../js/store.js'), P = await import('../js/progress.js'), Care = await import('../js/care.js');
const other = (change) => { const s = P.migrate(JSON.parse(file || store.progressText())); change(s); s.rev = (s.rev || 0) + 1; file = JSON.stringify(P.packed(s)); };

test('two phones stay together through one file', async () => {
  const { S } = store; S.lang = 'es'; S.onboarded = true; P.courseOf(S).done['0-L0'] = 1; store.save();
  assert.deepEqual(await Care.syncNow(true), { error: 'skipped' }, 'nothing happens before a file is chosen');
  assert.equal((await Care.chooseFile(true)).ok, true); assert.equal(JSON.parse(file).courses.es.done['0-L0'], 1);
  other((s) => { s.courses.es.done['0-L1'] = 1; s.lang = 'fr'; s.theme = 'dark'; });
  assert.deepEqual(await Care.syncNow(true), { ok: true, changed: true }); assert.equal(store.S.courses.es.done['0-L1'], 1); assert.equal(store.S.lang, 'es', 'the other phone does not change the language here'); assert.equal(store.S.theme, 'auto');
  const before = file; assert.equal((await Care.syncNow(true)).changed, false); await Care.syncNow(true); assert.equal(file, before === file ? file : JSON.stringify(P.packed(store.S)));
  P.courseOf(store.S).done['0-L2'] = 1; store.save(); assert.deepEqual(await Care.syncNow(true), { ok: true, changed: false }); assert.equal(JSON.parse(file).courses.es.done['0-L2'], 1);
  assert.deepEqual(await Care.syncNow(), { error: 'skipped' }, 'not more than once a minute by itself');
});
test('a file that is broken, or not ours, never touches the progress', async () => {
  const was = store.progressText();
  file = '{"hello":1}'; assert.equal((await Care.syncNow(true)).error, 'foreign'); assert.equal(file, '{"hello":1}', 'and is not overwritten');
  broken = true; assert.equal((await Care.syncNow(true)).error, 'file'); broken = false; assert.equal(store.progressText(), was);
});
test('our own file, cut off in the middle of a write, is written again', async () => {
  file = store.progressText().slice(0, 200); assert.equal((await Care.syncNow(true)).ok, true); assert.equal(file, store.progressText());
});
test('the reminder knows the time, the words that are due and the last day', () => {
  const { S } = store; S.remind = { on: true, h: 7, m: 5, asked: true }; S.streak.last = '2026-12-30'; S.streak.n = 4;
  for (let i = 0; i < 6; i++) P.courseOf(S).items[`w0-${i}`] = { b: 1, due: 0, seen: 1, ok: 1 };
  Care.plan(); const [on, h, m, title, text, last] = calls.at(-1);
  assert.deepEqual([on, h, m, last], [true, 7, 5, '2026-12-30']); assert.match(title, /4 days/); assert.match(text, /6 Spanish words/);
  assert.match(Care.calendarFile(new Date(2026, 11, 30)), /DTSTART:20261230T070500\r\n[\s\S]*RRULE:FREQ=DAILY/);
});
