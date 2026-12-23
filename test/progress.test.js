import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/progress.js';
import { loadCourse } from '../js/course.js';

const es = await loadCourse('es');

const at = (d, h = 12) => new Date(2026, 11, d, h).getTime();
const fresh = () => { const s = P.newState(); s.lang = 'es'; P.tick(s, at(14)); return s; };
const run = (s, t, x = {}) => P.finish(s, { mode: 'lesson', right: 14, wrong: 0, combo: 14, ...x }, t);

test('streak grows daily, uses a rest pass, then resets', () => {
  const s = fresh();
  run(s, at(14)); run(s, at(14, 20)); assert.equal(s.streak.n, 1);
  run(s, at(15, 1)); assert.equal(s.streak.n, 2);
  P.tick(s, at(17)); assert.equal(s.streak.n, 2); assert.equal(s.streak.rest, 0);
  run(s, at(17)); assert.equal(s.streak.n, 3);
  P.tick(s, at(20)); assert.equal(s.streak.n, 0); assert.equal(s.streak.best, 3);
});
test('tickets drain, refill over time and never pass the cap', () => {
  const s = fresh();
  for (let i = 0; i < 9; i++) P.loseTicket(s, at(14));
  assert.equal(s.tickets.n, 0);
  P.tick(s, at(14) + P.TICKET_MS * 2 + 5); assert.equal(s.tickets.n, 2);
  assert.ok(P.nextTicketIn(s, at(14) + P.TICKET_MS * 2 + 5) <= P.TICKET_MS);
  P.tick(s, at(20)); assert.equal(s.tickets.n, 5);
  s.relaxed = true; P.loseTicket(s, at(20)); assert.equal(s.tickets.n, 5);
});
test('spaced repetition stretches on success and shrinks on failure', () => {
  const c = P.newCourse();
  P.record(c, 'a', true, at(14)); P.record(c, 'a', true, at(15)); assert.equal(c.items.a.b, 2);
  assert.deepEqual(P.dueItems(c, at(16)), []); assert.deepEqual(P.dueItems(c, at(17)), ['a']);
  P.record(c, 'a', false, at(17)); assert.equal(c.items.a.b, 0); assert.deepEqual(c.mistakes, ['a']);
});
test('path unlocks one stop at a time and skipping fills the gap', () => {
  const s = fresh(), course = es, c = P.courseOf(s);
  assert.equal(P.currentStop(course, c).id, '0-L0'); assert.equal(P.stopState(course, c, course.stops[1]), 'locked');
  run(s, at(14), { stop: '0-L0' }); assert.equal(P.currentStop(course, c).id, '0-L1');
  run(s, at(14), { stop: '0-L0', mode: 'mastery' }); assert.equal(c.done['0-L0'], 2);
  P.skipTo(course, c, 3); assert.equal(P.currentStop(course, c).unit, 3); assert.equal(c.done['0-L0'], 2);
});
test('quests pay once, league moves up, stickers are awarded once', () => {
  const s = fresh();
  for (let i = 0; i < 6; i++) run(s, at(14), { mode: i ? 'lesson' : 'practice' });
  const before = s.stamps; let paid = 0;
  for (let i = 0; i < 3; i++) { paid += P.claimQuest(s, i); assert.equal(P.claimQuest(s, i), 0); }
  assert.equal(P.dailyQuests(s.quests.day).length, 3); assert.equal(s.stamps, before + paid); assert.ok(paid > 0);
  assert.equal(s.stickers.filter((x) => x === 'first').length, 1);
  s.league.km = 9999; P.tick(s, at(21)); assert.equal(s.league.tier, 1); assert.equal(s.league.result.place, 1); assert.equal(s.league.km, 0);
});
test('standings have 15 rows and only rise through the week', () => {
  const s = fresh(), a = P.standings(s, at(15)), b = P.standings(s, at(19));
  assert.equal(a.length, 15);
  for (const r of a) assert.ok(b.find((x) => x.name === r.name).km >= r.km);
});
test('kiosk checks the price and limits', () => {
  const s = fresh(); s.stamps = 10; assert.equal(P.buy(s, 'boost', at(14)), false);
  s.stamps = 400; assert.ok(P.buy(s, 'boost', at(14))); assert.equal(P.buy(s, 'boost', at(14)), false);
  assert.ok(P.buy(s, 'beret', at(14))); assert.equal(s.hat, 'beret'); const n = s.stamps; P.buy(s, 'beret', at(14)); assert.equal(s.hat, null); assert.equal(s.stamps, n);
  assert.equal(P.buy(s, 'tickets', at(14)), false, 'already full');
});
test('old or broken saves load safely', () => {
  assert.equal(P.migrate(null).v, 1); assert.equal(P.migrate({ v: 1, km: 7, streak: { n: 2 } }).streak.rest, 1); assert.equal(P.migrate({ v: 1, km: 7 }).km, 7);
});
test('review records survive being packed for storage, and old saves still open', () => {
  const s = fresh(), c = P.courseOf(s); s.lang = 'es';
  P.record(c, 'w0-1', true, at(14)); P.record(c, 'w212-39', false, at(15)); P.miss(c, 's90-3'); c.done['0-L0'] = 2;
  const back = P.migrate(JSON.parse(JSON.stringify(P.packed(s)))).courses.es;
  assert.deepEqual(back.items, c.items); assert.deepEqual(back.mistakes, ['s90-3', 'w212-39']); assert.deepEqual(back.done, c.done);
  assert.deepEqual(P.migrate(JSON.parse(JSON.stringify(s))).courses.es.items, c.items, 'a save from version 1.1');
  const big = P.newCourse(); for (let i = 0; i < 11000; i++) P.record(big, `w${i / 40 | 0}-${i % 40}`, true, at(14));
  assert.ok(P.packItems(big.items).length < 300000, 'a whole course fits in storage');
});
test('someone who finished the first version goes on with the long course', () => {
  const s = fresh(), c = P.courseOf(s); for (let u = 0; u < 6; u++) for (const x of es.units[u].stops) c.done[x.id] = 1;
  assert.equal(P.currentStop(es, c).id, '6-L0');
});
