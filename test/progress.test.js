import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/progress.js';
import { loadCourse, EDITION } from '../js/course.js';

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
  const s = fresh(); assert.equal(s.relaxed, true, 'new learners are never locked out'); s.relaxed = false;
  for (let i = 0; i < 9; i++) P.loseTicket(s, at(14));
  assert.equal(s.tickets.n, 0);
  P.tick(s, at(14) + P.TICKET_MS * 2 + 5); assert.equal(s.tickets.n, 2);
  assert.ok(P.nextTicketIn(s, at(14) + P.TICKET_MS * 2 + 5) <= P.TICKET_MS);
  P.tick(s, at(20)); assert.equal(s.tickets.n, 5);
  s.relaxed = false; P.loseTicket(s, at(20)); assert.equal(s.tickets.n, 4); s.tickets.n = 5; s.relaxed = true; P.loseTicket(s, at(20)); assert.equal(s.tickets.n, 5);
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
  s.league.km = 9999; P.tick(s, at(21)); assert.equal(s.league.tier, 1); assert.deepEqual(s.league.result, { km: 9999, from: 0, to: 1 }); assert.equal(s.league.km, 0);
  s.league.km = 1; P.tick(s, at(28)); assert.equal(s.league.tier, 0, 'a week with almost nothing moves down');
});
test('the board holds only the learner, their own weeks and real friends', () => {
  const s = fresh(); run(s, at(14)); assert.deepEqual(P.standings(s, at(15)).map((r) => r.name), ['You']);
  P.tick(s, at(22)); run(s, at(22)); const rows = P.standings(s, at(22));
  assert.deepEqual(rows.map((r) => r.name).sort(), ['You', 'You, last week']); assert.ok(rows.find((r) => r.past).km > 0);
});
test('friend cards survive a chat message, update, and refuse nonsense', () => {
  const a = fresh(), b = fresh(); a.name = 'माया 😀'; run(a, at(14));
  const text = `Learn with me! My travel card: ${P.friendCard(a, at(14))}\nsent from my phone`;
  assert.equal(P.addFriend(b, text).name, 'माया 😀'); assert.equal(b.friends[0].km, a.league.km); assert.equal(P.addFriend(a, text), 'self');
  const old = P.friendCard(a, at(14)); run(a, at(15)); P.addFriend(b, P.friendCard(a, at(15))); assert.equal(b.friends.length, 1); assert.equal(P.addFriend(b, old), 'old');
  assert.equal(P.standings(b, at(15)).find((r) => r.id === a.id).km, a.league.km); assert.equal(P.standings(b, at(23)).find((r) => r.id === a.id).km, 0, 'last week does not count now');
  for (const bad of ['', 'hello', 'WAYWORD-abc', `WAYWORD-${btoa('[1,"x"]')}`, `WAYWORD-${btoa('[1,"abcdef","n","2026-12-14",-5,0,"2026-12-14"]')}`]) assert.equal(P.addFriend(b, bad), 'none', bad);
  assert.equal(P.migrate(JSON.parse(JSON.stringify(P.packed(b)))).friends.length, 1);
});
test('two devices are joined without losing anything', () => {
  const a = fresh(), b = P.migrate(JSON.parse(JSON.stringify(P.packed(a)))); a.rev = 5; b.rev = 9;
  const ca = P.courseOf(a), cb = P.courseOf(b); run(a, at(14), { stop: '0-L0' }); run(b, at(15), { stop: '0-L1' });
  P.record(ca, 'w0-0', true, at(14)); P.record(ca, 'w0-0', true, at(15)); P.record(cb, 'w0-0', true, at(14)); P.record(cb, 'w0-1', false, at(14)); ca.own.push({ w: 'w0-0', t: 'Hola a todos.', at: 1 });
  b.courses.fr = P.newCourse(EDITION); a.stickers.push('gold');
  const m = P.merge(a, b), c = m.courses.es;
  assert.deepEqual(Object.keys(c.done).sort(), ['0-L0', '0-L1']); assert.equal(c.items['w0-0'].seen, 2); assert.ok(c.items['w0-1'] && m.courses.fr && m.stickers.includes('gold')); assert.equal(c.own.length, 1);
  assert.ok(m.days[P.dayKey(at(14))] && m.days[P.dayKey(at(15))]); assert.equal(m.km, a.km + b.km); assert.equal(m.rev, 9);
  const again = P.merge(m, a); assert.deepEqual(again.courses, m.courses, 'joining twice changes nothing'); assert.equal(again.km, m.km);
});
test('progress from the old order of the course follows its words', () => {
  const [from, to] = [...es.moved][0], c = P.newCourse(); P.record(c, from, true, at(14)); P.record(c, 'w0-1', true, at(14)); P.record(c, 's0-1', false, at(14)); P.miss(c, 's90-3'); P.miss(c, from); c.done['6-L0'] = 1;
  assert.equal(P.moveProgress(c, es, EDITION), true); assert.ok(c.items[to] && c.items['w0-1'] && c.items['s0-1']); assert.deepEqual(c.mistakes, [to, 's0-1']); assert.equal(c.done['6-L0'], 1);
  assert.equal(P.moveProgress(c, es, EDITION), false); assert.equal(new Set(es.moved.values()).size, es.moved.size);
  for (const [a, b] of es.moved) assert.ok(es.items.get(a)?.kind === 'word' && es.items.get(b)?.kind === 'word');
});
test('a flight west, or a wrong clock, does not break the run or judge a week twice', () => {
  const s = fresh(); for (const d of [14, 15, 16]) run(s, at(d)); run(s, at(15, 23)); assert.equal(s.streak.n, 3); run(s, at(16)); run(s, at(17)); assert.equal(s.streak.n, 4);
  s.streak.last = '2030-01-01'; run(s, at(18)); assert.equal(s.streak.last, P.dayKey(at(18)), 'a clock that was years ahead is forgotten');
  const w = fresh(); w.days = { [P.dayKey(at(20))]: 70 }; w.league.km = 70; P.tick(w, at(21, 1)); assert.equal(w.league.tier, 1); P.tick(w, at(20, 22)); assert.equal(w.league.km, 70); P.tick(w, at(21, 9)); assert.equal(w.league.tier, 1); assert.equal(w.league.km, 0); assert.equal(w.league.result.km, 70);
});
test('news of last week is gone a week later', () => {
  const s = fresh(); s.league.km = 70; P.tick(s, at(21)); assert.equal(s.league.result.km, 70); P.tick(s, at(28)); assert.equal(s.league.result, null);
});
test('a session without a single answer is not a perfect run', () => {
  const s = fresh(); assert.equal(run(s, at(14), { mode: 'listening', right: 0, combo: 0 }).perfect, false); assert.equal(s.stats.perfect, 0);
});
test('what was put right, deleted or removed stays away after joining, whichever device is newer', () => {
  const a = fresh(), c = P.courseOf(a); P.miss(c, 's9-1', 1); P.miss(c, 's9-2', 1); c.own.push({ w: 'w0-0', t: 'Hola a todos.', at: 5 });
  const card = fresh(); P.addFriend(a, P.friendCard(card, at(14)), 1); const file = P.migrate(JSON.parse(JSON.stringify(P.packed(a))));
  P.fixed(c, 's9-1', 2); P.unwrite(c, 0, 2); P.dropFriend(a, card.id, 2);
  for (const [x, y] of [[1, 9], [9, 1]]) {
    a.rev = x; file.rev = y;
    for (const m of [P.merge(a, file), P.merge(file, a)]) { assert.deepEqual(m.courses.es.mistakes, ['s9-2']); assert.deepEqual(m.courses.es.own, []); assert.deepEqual(m.friends, []); }
  }
  P.miss(c, 's9-1', 3); assert.ok(P.merge(a, file).courses.es.mistakes.includes('s9-1'), 'a new mistake counts again'); P.addFriend(a, P.friendCard(card, at(14)), 3); assert.equal(P.merge(a, file).friends.length, 1);
  for (let i = 0; i < 400; i++) P.miss(c, `s50-${i}`, 10 + i); assert.ok(Object.keys(c.turned).length <= 300);
});
test('joining two devices judges a week once and keeps the itinerary of today', () => {
  const a = fresh(); a.league.km = 130; a.days = { [P.dayKey(at(14))]: 130 }; const b = structuredClone(a); b.rev = 50; a.rev = 2; P.tick(a, at(21)); run(a, at(21));
  for (const m of [P.merge(a, b), P.merge(b, a)]) { P.tick(m, at(21)); assert.equal(m.league.tier, 1); assert.equal(m.league.week, a.league.week); assert.equal(m.league.km, a.league.km); assert.equal(m.quests.prog.lessons, 1); }
  const c = fresh(), d = structuredClone(c); c.league.km = 130; c.days = { [P.dayKey(at(14))]: 130 }; P.tick(d, at(21)); const m = P.merge(d, c); assert.equal(m.league.tier, 1, 'a week that only the other device travelled still counts'); assert.equal(m.league.week, d.league.week);
});
test('any word can be put on the review list', () => {
  const c = P.newCourse(); P.reviewSoon(c, 'w20-1', at(14)); assert.deepEqual(P.dueItems(c, at(14)), ['w20-1']); P.record(c, 'w20-1', true, at(14)); assert.deepEqual(P.dueItems(c, at(14)), []);
  P.reviewSoon(c, 'w20-1', at(14)); assert.deepEqual(P.dueItems(c, at(14)), ['w20-1']); assert.equal(c.items['w20-1'].b, 1, 'and keeps its strength');
});
test('kiosk checks the price and limits', () => {
  const s = fresh(); s.stamps = 10; assert.equal(P.buy(s, 'boost', at(14)), false);
  s.stamps = 400; assert.ok(P.buy(s, 'boost', at(14))); assert.equal(P.buy(s, 'boost', at(14)), false);
  assert.ok(P.buy(s, 'beret', at(14))); assert.equal(s.hat, 'beret'); const n = s.stamps; P.buy(s, 'beret', at(14)); assert.equal(s.hat, null); assert.equal(s.stamps, n);
  assert.equal(P.buy(s, 'tickets', at(14)), false, 'already full');
});
test('old or broken saves load safely', () => {
  assert.equal(P.migrate(null).v, 1); assert.equal(P.migrate({ v: 1, km: 7, streak: { n: 2 } }).streak.rest, 1); assert.equal(P.migrate({ v: 1, km: 7 }).km, 7);
  assert.deepEqual(P.migrate({ v: 1, goal: 0, days: { '2026-12-14': 12, '2026-12-15': '<b>', x: 3 } }).days, { '2026-12-14': 12 }); assert.equal(P.migrate({ v: 1, goal: 0 }).goal, 20);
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
