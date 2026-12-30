// Rules for streaks, tickets, scheduling, quests, leagues and stickers. Pure functions over a plain state object.
import { rngFrom, shuffle } from './engine.js';
import { EDITION } from './course.js';

export const DAY = 86400000;
export const MAX_TICKETS = 5;
export const TICKET_MS = 4 * 3600000;
export const REFILL_COST = 60;
export const GAPS = [0, 1, 2, 4, 8, 16, 32]; // days until an item is due again, by strength

export const dayKey = (now) => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayNum = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
export const daysBetween = (a, b) => dayNum(b) - dayNum(a);
export const weekKey = (now) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); };

export const newState = () => ({
  v: 1, name: '', lang: null, goal: 20, onboarded: false,
  theme: 'auto', sound: true, listening: true, speaking: true, online: false, relaxed: true, roman: true,
  id: null, friends: [], friendsAt: {}, remind: { on: false, h: 19, m: 0, asked: false },
  courses: {}, km: 0, stamps: 50, tickets: { n: MAX_TICKETS, at: 0 },
  streak: { n: 0, best: 0, last: null, rest: 1, used: [] },
  days: {}, quests: { day: null, prog: {}, claimed: [] },
  league: { week: null, tier: 0, km: 0, result: null, judged: null },
  stats: { lessons: 0, perfect: 0, stories: 0, combo: 0, mastered: 0, practice: 0, rush: 0 },
  stickers: [], hats: [], hat: null, boostUntil: 0,
});
// letters: 'learn' (show the letters first) or 'known'. own: sentences the learner wrote. edition: which order of the course this progress belongs to.
// turned: when something was last put on the mistakes list or taken off it, or a sentence was deleted. Without it a second device would bring it back.
export const newCourse = (edition) => ({ done: {}, items: {}, mistakes: [], turned: {}, km: 0, letters: null, own: [], ...(edition ? { edition } : {}) });
export const courseOf = (s, lang = s.lang) => (s.courses[lang] ??= newCourse(EDITION));

// A long course has thousands of words, so their review records are saved as short text: id:strength,due minute,seen,right
export const packItems = (items) => Object.entries(items).map(([id, x]) => `${id}:${x.b},${Math.floor(x.due / 60000).toString(36)},${x.seen},${x.ok}`).join(';');
export const unpackItems = (s) => Object.fromEntries(s.split(';').filter(Boolean).map((r) => { const [id, v = ''] = r.split(':'), [b, due, seen, ok] = v.split(','); return [id, { b: +b, due: parseInt(due, 36) * 60000, seen: +seen, ok: +ok }]; }).filter(([, x]) => Object.values(x).every(Number.isFinite)));
/** The state as it is written to storage. */
export const packed = (s) => ({ ...s, courses: Object.fromEntries(Object.entries(s.courses).map(([l, c]) => [l, { ...c, items: packItems(c.items) }])) });

// The defaults with every saved value of the right kind laid over them, so a damaged value can never stop the app.
const kind = (x) => (Array.isArray(x) ? 'list' : x === null ? 'null' : typeof x === 'number' && !Number.isFinite(x) ? 'none' : typeof x);
function fit(base, raw) {
  const out = { ...base };
  if (kind(raw) === 'object') for (const [k, v] of Object.entries(raw)) if (v !== undefined && (!(k in base) || kind(base[k]) === 'null' || kind(v) === kind(base[k]))) out[k] = v;
  return out;
}
/** Fill gaps in a saved or imported state so older saves keep working. */
export function migrate(raw) {
  const base = newState();
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return base;
  const out = fit(base, raw);
  for (const k of ['tickets', 'streak', 'quests', 'league', 'stats', 'remind']) out[k] = fit(base[k], raw[k]);
  for (const k of ['stickers', 'hats', 'friends']) if (!Array.isArray(out[k])) out[k] = [];
  out.friends = out.friends.filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string' && Number.isFinite(f.km));
  out.days = Object.fromEntries(Object.entries(out.days).filter(([d, km]) => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(km) && km > 0));
  if (!(out.goal > 0)) out.goal = base.goal;
  for (const l of Object.keys(out.courses || {})) {
    const saved = out.courses[l], c = fit(newCourse(), { ...saved, items: undefined }), items = saved?.items;
    out.courses[l] = { ...c, items: typeof items === 'string' ? unpackItems(items) : fit({}, items), own: c.own.filter((x) => typeof x?.t === 'string') };
  }
  return out;
}

/* ---------- time-based upkeep: call on load, on focus and before reading ---------- */
export function tick(s, now) {
  // Tickets come back one at a time.
  if (s.tickets.n < MAX_TICKETS) {
    const got = Math.floor((now - s.tickets.at) / TICKET_MS);
    if (got > 0) { s.tickets.n = Math.min(MAX_TICKETS, s.tickets.n + got); s.tickets.at += got * TICKET_MS; }
  }
  // Missed days use up rest passes, then end the streak.
  const today = dayKey(now);
  if (s.streak.n && s.streak.last) {
    const missed = daysBetween(s.streak.last, today) - 1;
    if (missed > 0) {
      if (missed <= s.streak.rest) {
        s.streak.rest -= missed;
        const y = new Date(now); y.setHours(12); y.setDate(y.getDate() - 1);
        s.streak.last = dayKey(y);
        for (let i = 1; i <= missed; i++) { const d = new Date(now); d.setHours(12); d.setDate(d.getDate() - i); s.streak.used.push(dayKey(d)); }
      } else { s.streak.n = 0; s.streak.last = null; }
    }
  }
  if (s.quests.day !== today) s.quests = { day: today, prog: {}, claimed: [] };
  const wk = weekKey(now), l = s.league;
  if (l.week !== wk) {
    // A clock that goes back over midnight on Monday, as on a flight west, does not end a week.
    if (l.week && l.week < wk) { judge(l, l.week, l.km); if (l.judged !== weekBefore(wk)) l.result = null; } // older news is not "last week"
    l.week = wk; l.km = weekKm(s, wk);
  }
  return s;
}

/** Moves the league up or down after a week, once for every week. */
function judge(l, week, km) {
  if (!(km > 0) || l.judged === week) return;
  const from = l.tier, move = km >= LEAGUE_KM[from] ? 1 : km < LEAGUE_KM[from] / 3 ? -1 : 0;
  l.tier = Math.max(0, Math.min(LEAGUES.length - 1, from + move)); l.result = { km, from, to: l.tier }; l.judged = week;
}

/* ---------- tickets ---------- */
export function loseTicket(s, now) {
  if (s.relaxed) return s.tickets.n;
  if (s.tickets.n === MAX_TICKETS) s.tickets.at = now;
  s.tickets.n = Math.max(0, s.tickets.n - 1);
  return s.tickets.n;
}
export const nextTicketIn = (s, now) => (s.tickets.n >= MAX_TICKETS ? 0 : Math.max(0, s.tickets.at + TICKET_MS - now));

/* ---------- spaced repetition ---------- */
export function record(c, id, ok, now) {
  const it = (c.items[id] ??= { b: 0, due: 0, seen: 0, ok: 0 });
  it.seen++;
  if (ok) { it.ok++; it.b = Math.min(GAPS.length - 1, it.b + 1); } else it.b = Math.max(0, it.b - 2);
  it.due = now + GAPS[it.b] * DAY;
  if (!ok) miss(c, id, now);
  return it;
}
/** Remember a mistake without a review record. Sentences of the long units are only tracked this way; their words carry the schedule. */
export function miss(c, id, now = Date.now()) { if (!c.mistakes.includes(id)) c.mistakes = [id, ...c.mistakes].slice(0, 40); turn(c, id, now); }
/** A mistake that was put right. */
export function fixed(c, id, now = Date.now()) { if (c.mistakes.includes(id)) { c.mistakes = c.mistakes.filter((x) => x !== id); turn(c, id, now); } }
/** Deletes a sentence the learner wrote. */
export function unwrite(c, i, now = Date.now()) { const [x] = c.own.splice(i, 1); if (x) turn(c, `own${x.at}`, now); }
// Only the last 300 changes are kept; a new object each time, so that an earlier one can be put back.
const recent = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 300));
const turn = (c, id, now) => { c.turned = recent({ ...c.turned, [id]: now }); };
/** Puts a word on the review list for today, also one that no lesson has shown yet. */
export function reviewSoon(c, id, now) { const it = (c.items[id] ??= { b: 0, due: now, seen: 0, ok: 0 }); it.due = Math.min(it.due, now); return it; }
export const dueItems = (c, now) => Object.entries(c.items).filter(([, v]) => v.due <= now).sort((a, b) => a[1].b - b[1].b || a[1].due - b[1].due).map(([k]) => k);
export const strength = (c, id) => c.items[id]?.b ?? 0;

/* ---------- path ---------- */
export const isDone = (c, id) => (c.done[id] || 0) > 0;
export const currentStop = (course, c) => course.stops.find((s) => !isDone(c, s.id)) || null;
export function stopState(course, c, stop) {
  if (c.done[stop.id] === 2) return 'mastered';
  if (isDone(c, stop.id)) return 'done';
  return currentStop(course, c)?.id === stop.id ? 'current' : 'locked';
}
export function skipTo(course, c, unit) {
  for (const s of course.stops) if (s.unit < unit && !isDone(c, s.id)) c.done[s.id] = 1;
}

/* ---------- finishing something ---------- */
/** r: { mode, stop, right, wrong, combo } -> summary for the finish screen */
export function finish(s, r, now) {
  tick(s, now);
  const c = courseOf(s), today = dayKey(now), perfect = r.wrong === 0 && r.right > 0;
  const base = { lesson: 12, mastery: 20, terminus: 20, skip: 20, story: 14, grammar: 12, placement: 10, letters: 12, writing: 14 }[r.mode] ?? 10;
  const extra = (perfect && r.mode !== 'story' ? 5 : 0) + Math.min(5, Math.floor((r.combo || 0) / 3));
  const boosted = s.boostUntil > now;
  const km = (base + extra) * (boosted ? 2 : 1);
  const goalBefore = (s.days[today] || 0) >= s.goal;

  s.km += km; c.km += km; s.league.km += km;
  s.days[today] = (s.days[today] || 0) + km;

  const q = s.quests.prog, add = (k, n) => { q[k] = (q[k] || 0) + n; };
  add('km', km); add('lessons', 1); if (perfect) add('perfect', 1);
  q.combo = Math.max(q.combo || 0, r.combo || 0);
  if (['practice', 'mistakes', 'listening', 'writing', 'rush'].includes(r.mode)) { add('practice', 1); s.stats.practice++; }
  if (r.mode === 'story') { add('stories', 1); s.stats.stories++; }

  s.stats.lessons++; if (perfect && r.mode !== 'story') s.stats.perfect++;
  s.stats.combo = Math.max(s.stats.combo, r.combo || 0);
  if (r.mode === 'rush') s.stats.rush = Math.max(s.stats.rush, r.right);

  if (r.stop) {
    const level = r.mode === 'mastery' ? 2 : 1;
    if (level === 2 && c.done[r.stop] !== 2) s.stats.mastered++;
    c.done[r.stop] = Math.max(c.done[r.stop] || 0, level);
  }
  if (['practice', 'mistakes', 'listening', 'writing', 'rush'].includes(r.mode) && s.tickets.n < MAX_TICKETS) s.tickets.n++;

  let streakUp = false;
  // One day "ahead" is a flight west, and today already counts. More than that was a wrong clock.
  const gap = s.streak.last ? daysBetween(s.streak.last, today) : null;
  if (gap !== 0 && gap !== -1) {
    s.streak.n = gap === 1 ? s.streak.n + 1 : 1;
    s.streak.last = today; s.streak.best = Math.max(s.streak.best, s.streak.n); streakUp = true;
  }
  const goalMet = !goalBefore && s.days[today] >= s.goal;
  if (goalMet) s.stamps += 5;
  return { km, boosted, perfect, streakUp, goalMet, stickers: awardStickers(s, now), right: r.right, wrong: r.wrong, combo: r.combo };
}

/* ---------- daily itinerary (quests) ---------- */
const QUESTS = [
  { k: 'km', n: 30, t: 'Travel 30 km', pay: 10 }, { k: 'km', n: 50, t: 'Travel 50 km', pay: 15 },
  { k: 'lessons', n: 2, t: 'Finish 2 sessions', pay: 10 }, { k: 'lessons', n: 3, t: 'Finish 3 sessions', pay: 15 },
  { k: 'perfect', n: 1, t: 'Finish one with no mistakes', pay: 15 }, { k: 'combo', n: 8, t: 'Get 8 right in a row', pay: 10 },
  { k: 'practice', n: 1, t: 'Do a practice session', pay: 10 },
];
export function dailyQuests(day) {
  const out = [];
  for (const q of shuffle(QUESTS, rngFrom(`quest${day}`))) if (!out.some((o) => o.k === q.k) && out.length < 3) out.push(q);
  return out.map((q, i) => ({ ...q, id: i }));
}
export function claimQuest(s, id) {
  const q = dailyQuests(s.quests.day)[id];
  if (!q || s.quests.claimed.includes(id) || (s.quests.prog[q.k] || 0) < q.n) return 0;
  s.quests.claimed.push(id); s.stamps += q.pay; return q.pay;
}

/* ---------- weekly timetable (league): you against your own weeks and the friends whose cards you added. Nobody is made up. ---------- */
export const LEAGUES = ['Local', 'Regional', 'Express', 'Sleeper', 'Grand Tour'];
export const LEAGUE_KM = [60, 120, 200, 300, 400]; // travel this far in a week to move up, or to stay at the top
/** Kilometres travelled in the week that starts on this Monday. */
export const weekKm = (s, week) => { let n = 0; for (let i = 0; i < 7; i++) { const [y, m, d] = week.split('-').map(Number); n += s.days[dayKey(new Date(y, m - 1, d + i, 12))] || 0; } return n; };
const weekBefore = (week, n = 1) => { const [y, m, d] = week.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 7 * n, 12)); };
export function standings(s, now) {
  const week = weekKey(now), list = [{ name: s.name || 'You', km: s.league.km, you: true }];
  const last = weekKm(s, weekBefore(week)); if (last) list.push({ name: 'You, last week', km: last, past: true });
  let best = 0; for (const day of Object.keys(s.days)) { const [y, m, d] = day.split('-').map(Number), w = weekKey(new Date(y, m - 1, d, 12)); if (w !== week && w !== weekBefore(week)) best = Math.max(best, weekKm(s, w)); }
  if (best > last) list.push({ name: 'Your best week', km: best, past: true });
  for (const f of s.friends) list.push({ name: f.name, km: f.week === week ? f.km : 0, streak: f.streak, id: f.id, old: f.week !== week, day: f.day });
  return list.sort((a, b) => b.km - a.km || (a.you ? -1 : b.you ? 1 : 0));
}

/* ---------- friends: a card is a short text that travels in any messenger. There is no server, so it shows the day it was made. ---------- */
const CARD = 'WAYWORD-';
const pack64 = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const open64 = (t) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
export function friendCard(s, now) {
  s.id ||= Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
  return CARD + pack64([1, s.id, (s.name || 'Traveller').slice(0, 20), weekKey(now), s.league.week === weekKey(now) ? s.league.km : 0, s.streak.n, dayKey(now)]);
}
/** Reads a card out of any text. Returns the friend, or a word for what is wrong: 'none', 'self', 'old', 'full'. */
export function addFriend(s, text, now = Date.now()) {
  const code = String(text).match(/WAYWORD-([\w-]+)/)?.[1]; if (!code) return 'none';
  let v; try { v = open64(code); } catch { return 'none'; }
  const day = /^\d{4}-\d{2}-\d{2}$/;
  if (!Array.isArray(v) || v[0] !== 1 || typeof v[1] !== 'string' || !/^\w{4,20}$/.test(v[1]) || typeof v[2] !== 'string' || !day.test(v[3]) || !day.test(v[6]) || ![v[4], v[5]].every((n) => Number.isFinite(n) && n >= 0 && n < 1e6)) return 'none';
  if (v[1] === s.id) return 'self';
  const f = { id: v[1], name: v[2].trim().slice(0, 20) || 'Traveller', week: v[3], km: Math.round(v[4]), streak: Math.round(v[5]), day: v[6] }, was = s.friends.find((x) => x.id === f.id);
  if (was && (was.day > f.day || (was.day === f.day && was.km > f.km))) return 'old';
  if (!was && s.friends.length >= 50) return 'full';
  s.friends = [...s.friends.filter((x) => x.id !== f.id), f]; s.friendsAt = { ...s.friendsAt, [f.id]: now }; return f;
}
export function dropFriend(s, id, now = Date.now()) { s.friends = s.friends.filter((x) => x.id !== id); s.friendsAt = { ...s.friendsAt, [id]: now }; }

/* ---------- two devices ---------- */
// A list that both devices can add to and take from: for each entry, the side that changed it last decides.
const joined = (a, b, ta, tb) => [...new Set([...a, ...b])].filter((id) => { const p = ta[id] || 0, q = tb[id] || 0; return p === q || (p > q ? a : b).includes(id); });
const newest = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = Math.max(o[k] || 0, v); return o; };
/** One state out of two copies of the same learner's progress. Nothing that was learned on either is lost. */
export function merge(a, b) {
  const [x, y] = (a.rev || 0) >= (b.rev || 0) ? [a, b] : [b, a], out = structuredClone(x), max = Math.max;
  for (const [l, o] of Object.entries(y.courses)) {
    const c = out.courses[l]; if (!c) { out.courses[l] = structuredClone(o); continue; }
    if ((c.edition || 1) !== (o.edition || 1)) { if ((o.edition || 1) > (c.edition || 1)) out.courses[l] = structuredClone(o); for (const [k, v] of Object.entries((c.edition || 1) < (o.edition || 1) ? c.done : o.done)) out.courses[l].done[k] = max(out.courses[l].done[k] || 0, v); continue; }
    for (const [k, v] of Object.entries(o.done)) c.done[k] = max(c.done[k] || 0, v);
    for (const [k, v] of Object.entries(o.items)) if (!c.items[k] || v.seen > c.items[k].seen) c.items[k] = { ...v };
    const t1 = c.turned || {}, t2 = o.turned || {}; c.mistakes = joined(c.mistakes, o.mistakes, t1, t2).slice(0, 40); c.turned = recent(newest(t1, t2)); c.km = max(c.km, o.km); c.letters ||= o.letters;
    const texts = new Set(c.own.map((z) => z.t)); c.own = [...c.own, ...o.own.filter((z) => !texts.has(z.t))].filter((z) => !(`own${z.at}` in c.turned)).sort((p, q) => q.at - p.at).slice(0, 100);
  }
  for (const [d, km] of Object.entries(y.days)) out.days[d] = max(out.days[d] || 0, km);
  out.km = max(x.km, y.km, Object.values(out.days).reduce((n, k) => n + k, 0));
  for (const k of Object.keys(out.stats)) out.stats[k] = max(x.stats[k] || 0, y.stats[k] || 0);
  for (const k of ['stickers', 'hats']) out[k] = [...new Set([...x[k], ...y[k]])];
  const s1 = x.streak, s2 = y.streak, late = (s1.last || '') === (s2.last || '') ? (s1.n >= s2.n ? s1 : s2) : (s1.last || '') > (s2.last || '') ? s1 : s2;
  out.streak = { ...late, used: [...new Set([...s1.used, ...s2.used])], best: max(s1.best, s2.best) };
  const f1 = x.friendsAt || {}, f2 = y.friendsAt || {}, keep = joined(x.friends.map((f) => f.id), y.friends.map((f) => f.id), f1, f2);
  for (const f of y.friends) { const was = out.friends.find((z) => z.id === f.id); if (!was) out.friends.push(f); else if (f.day > was.day) Object.assign(was, f); }
  out.friends = out.friends.filter((f) => keep.includes(f.id)); out.friendsAt = newest(f1, f2);
  // Today's itinerary: what was collected goes with the stamps, and those come from the newer copy.
  if (y.quests.day && y.quests.day === x.quests.day) out.quests.prog = newest(x.quests.prog, y.quests.prog);
  else if ((y.quests.day || '') > (x.quests.day || '')) out.quests = { day: y.quests.day, prog: { ...y.quests.prog }, claimed: [] };
  // The league goes on from the later week. A week that only one device saw the end of is judged here, once.
  const [older, newer] = (x.league.week || '') <= (y.league.week || '') ? [x.league, y.league] : [y.league, x.league], lg = (out.league = { ...newer, tier: max(x.league.tier, y.league.tier) });
  if (lg.week) {
    if (older.week && older.week < lg.week) { judge(lg, older.week, max(older.km, weekKm(out, older.week))); if (lg.judged !== weekBefore(lg.week)) lg.result = null; } else lg.km = max(x.league.km, y.league.km);
    lg.km = max(lg.km, weekKm(out, lg.week));
  }
  out.onboarded = x.onboarded || y.onboarded; out.lang ||= y.lang; out.id ||= y.id; out.name ||= y.name;
  out.rev = max(x.rev || 0, y.rev || 0);
  return out;
}

/** The courses were put in a new order once. Words that changed places take their review record along; notes on sentences are dropped. */
export function moveProgress(c, course, edition) {
  if ((c.edition || 1) >= edition) return false;
  const items = {}; for (const [id, v] of Object.entries(c.items)) if (id[0] === 'w' || +id.slice(1).split('-')[0] < 6) items[course.moved.get(id) || id] = v;
  c.items = items; c.mistakes = c.mistakes.filter((id) => id[0] === 'w' || +id.slice(1).split('-')[0] < 6).map((id) => course.moved.get(id) || id);
  c.turned = {}; c.edition = edition; return true;
}

/* ---------- stickers (achievements) ---------- */
export const STICKERS = [
  { id: 'first', t: 'First stop', d: 'Finish your first lesson', f: (s) => s.stats.lessons >= 1 },
  { id: 'three', t: 'Three in a row', d: 'Reach a 3-day streak', f: (s) => s.streak.best >= 3 },
  { id: 'week', t: 'Week pass', d: 'Reach a 7-day streak', f: (s) => s.streak.best >= 7 },
  { id: 'month', t: 'Season ticket', d: 'Reach a 30-day streak', f: (s) => s.streak.best >= 30 },
  { id: 'clean', t: 'Clean window', d: 'Finish 5 sessions with no mistakes', f: (s) => s.stats.perfect >= 5 },
  { id: 'combo', t: 'Non-stop', d: 'Get 12 right in a row', f: (s) => s.stats.combo >= 12 },
  { id: 'story', t: 'Eavesdropper', d: 'Read 3 stories', f: (s) => s.stats.stories >= 3 },
  { id: 'line', t: 'End of the line', d: 'Reach the terminus of any unit', f: (s) => Object.values(s.courses).some((c) => Object.keys(c.done).some((k) => k.endsWith('-C'))) },
  { id: 'gold', t: 'Gold rail', d: 'Master 5 stops', f: (s) => s.stats.mastered >= 5 },
  { id: 'poly', t: 'Two passports', d: 'Start a second language', f: (s) => Object.values(s.courses).filter((c) => c.km > 0).length >= 2 },
  { id: 'far', t: 'Long haul', d: 'Travel 1,000 km', f: (s) => s.km >= 1000 },
  { id: 'rush', t: 'Rush hour', d: 'Match 20 pairs in a minute', f: (s) => s.stats.rush >= 20 },
];
export function awardStickers(s) {
  const fresh = STICKERS.filter((x) => !s.stickers.includes(x.id) && x.f(s));
  fresh.forEach((x) => { s.stickers.push(x.id); s.stamps += 20; });
  return fresh.map((x) => x.id);
}

/* ---------- kiosk ---------- */
export const HATS = [
  { id: 'beret', t: 'Beret', cost: 80 }, { id: 'sunhat', t: 'Sun hat', cost: 100 }, { id: 'scarf', t: 'Striped scarf', cost: 120 }, { id: 'cap', t: 'Conductor cap', cost: 200 },
];
export function buy(s, what, now) {
  const pay = (n) => (s.stamps >= n ? ((s.stamps -= n), true) : false);
  if (what === 'tickets') { if (s.tickets.n >= MAX_TICKETS || !pay(REFILL_COST)) return false; s.tickets.n = MAX_TICKETS; return true; }
  if (what === 'rest') { if (s.streak.rest >= 2 || !pay(90)) return false; s.streak.rest++; return true; }
  if (what === 'boost') { if (s.boostUntil > now || !pay(70)) return false; s.boostUntil = now + 15 * 60000; return true; }
  const h = HATS.find((x) => x.id === what);
  if (!h) return false;
  if (!s.hats.includes(h.id)) { if (!pay(h.cost)) return false; s.hats.push(h.id); }
  s.hat = s.hat === h.id ? null : h.id;
  return true;
}
