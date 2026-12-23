// Rules for streaks, tickets, scheduling, quests, leagues and stickers. Pure functions over a plain state object.
import { rngFrom, shuffle } from './engine.js';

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
  theme: 'auto', sound: true, listening: true, speaking: true, online: false, relaxed: false, roman: true,
  courses: {}, km: 0, stamps: 50, tickets: { n: MAX_TICKETS, at: 0 },
  streak: { n: 0, best: 0, last: null, rest: 1, used: [] },
  days: {}, quests: { day: null, prog: {}, claimed: [] },
  league: { week: null, tier: 0, km: 0, result: null },
  stats: { lessons: 0, perfect: 0, stories: 0, combo: 0, mastered: 0, practice: 0, rush: 0 },
  stickers: [], hats: [], hat: null, boostUntil: 0,
});
export const newCourse = () => ({ done: {}, items: {}, mistakes: [], km: 0 });
export const courseOf = (s, lang = s.lang) => (s.courses[lang] ??= newCourse());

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
  for (const k of ['tickets', 'streak', 'quests', 'league', 'stats']) out[k] = fit(base[k], raw[k]);
  for (const k of ['stickers', 'hats']) if (!Array.isArray(out[k])) out[k] = [];
  for (const l of Object.keys(out.courses || {})) {
    const saved = out.courses[l], c = fit(newCourse(), { ...saved, items: undefined }), items = saved?.items;
    out.courses[l] = { ...c, items: typeof items === 'string' ? unpackItems(items) : fit({}, items) };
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
  const wk = weekKey(now);
  if (s.league.week !== wk) {
    if (s.league.week && s.league.km > 0) {
      const place = standings(s, Infinity).findIndex((r) => r.you) + 1;
      const move = place <= 5 ? 1 : place > 12 ? -1 : 0;
      const tier = Math.max(0, Math.min(LEAGUES.length - 1, s.league.tier + move));
      s.league.result = { place, from: s.league.tier, to: tier };
      s.league.tier = tier;
    }
    s.league.week = wk; s.league.km = 0;
  }
  return s;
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
  if (!ok) miss(c, id);
  return it;
}
/** Remember a mistake without a review record. Sentences of the long units are only tracked this way; their words carry the schedule. */
export function miss(c, id) { if (!c.mistakes.includes(id)) c.mistakes = [id, ...c.mistakes].slice(0, 40); }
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
  const c = courseOf(s), today = dayKey(now), perfect = r.wrong === 0;
  const base = { lesson: 12, mastery: 20, terminus: 20, skip: 20, story: 14, grammar: 12, placement: 10 }[r.mode] ?? 10;
  const extra = (perfect && r.mode !== 'story' ? 5 : 0) + Math.min(5, Math.floor((r.combo || 0) / 3));
  const boosted = s.boostUntil > now;
  const km = (base + extra) * (boosted ? 2 : 1);
  const goalBefore = (s.days[today] || 0) >= s.goal;

  s.km += km; c.km += km; s.league.km += km;
  s.days[today] = (s.days[today] || 0) + km;

  const q = s.quests.prog, add = (k, n) => { q[k] = (q[k] || 0) + n; };
  add('km', km); add('lessons', 1); if (perfect) add('perfect', 1);
  q.combo = Math.max(q.combo || 0, r.combo || 0);
  if (['practice', 'mistakes', 'listening', 'rush'].includes(r.mode)) { add('practice', 1); s.stats.practice++; }
  if (r.mode === 'story') { add('stories', 1); s.stats.stories++; }

  s.stats.lessons++; if (perfect && r.mode !== 'story') s.stats.perfect++;
  s.stats.combo = Math.max(s.stats.combo, r.combo || 0);
  if (r.mode === 'rush') s.stats.rush = Math.max(s.stats.rush, r.right);

  if (r.stop) {
    const level = r.mode === 'mastery' ? 2 : 1;
    if (level === 2 && c.done[r.stop] !== 2) s.stats.mastered++;
    c.done[r.stop] = Math.max(c.done[r.stop] || 0, level);
  }
  if (['practice', 'mistakes', 'listening'].includes(r.mode) && s.tickets.n < MAX_TICKETS) s.tickets.n++;

  let streakUp = false;
  if (s.streak.last !== today) {
    s.streak.n = s.streak.last && daysBetween(s.streak.last, today) === 1 ? s.streak.n + 1 : 1;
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

/* ---------- weekly timetable (league). The other travellers are simulated and labelled as such in the app. ---------- */
export const LEAGUES = ['Local', 'Regional', 'Express', 'Sleeper', 'Grand Tour'];
const PACERS = ['Biscuit', 'Captain Fern', 'Dotty', 'Gravel', 'Huckle', 'Inkwell', 'Juniper', 'Kettle', 'Marzipan', 'Nib', 'Pocket', 'Quince', 'Rumble', 'Sprocket', 'Thimble', 'Velcro', 'Wicket', 'Zigzag'];
export function standings(s, now) {
  const rnd = rngFrom(`${s.league.week}:${s.league.tier}`);
  const start = s.league.week ? new Date(`${s.league.week}T00:00:00`).getTime() : now;
  const part = Math.max(0, Math.min(1, (now - start) / (7 * DAY)));
  const list = shuffle(PACERS, rnd).slice(0, 14).map((name, i) => {
    const target = (40 + s.league.tier * 45) * (0.25 + rnd() * 1.9), lag = 0.6 + rnd() * 0.9;
    return { name, km: Math.round(target * part ** lag), hue: i };
  });
  list.push({ name: s.name || 'You', km: s.league.km, you: true });
  return list.sort((a, b) => b.km - a.km || (a.you ? -1 : b.you ? 1 : 0));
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
