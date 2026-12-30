import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, UNITS, STORIES } from '../js/content.js';
import { loadCourse, LEVELS, SIZE, tokens } from '../js/course.js';
import { buildLesson, grade, rngFrom } from '../js/engine.js';

const C = {}; for (const l of Object.keys(LANGS)) C[l] = await loadCourse(l);
const hand = (c) => c.units.filter((u) => !u.more), items = (us) => us.flatMap((u) => [...u.words, ...u.sentences]);

test('every table row in content.js has five columns', () => {
  for (const u of UNITS) for (const k of ['words', 'sentences']) {
    const r = u[k].trim().split('\n');
    assert.equal(r.length, 12, `${u.title} ${k}`);
    r.forEach((x) => assert.equal(x.split(' | ').length, 5, x));
  }
  for (const s of Object.values(STORIES)) s.lines.trim().split('\n').forEach((x) => assert.equal(x.split(' | ').length, 6, x));
});

// The script each course must be written in, and what must never leak into its pronunciation line.
const SCRIPT = { hi: /^[\u0900-\u097f]+$/, ur: /^[\u0600-\u06ff]+$/, fa: /^[\u0600-\u06ff\u200c]+$/, ar: /^[\u0600-\u06ff]+$/, he: /^[\u0590-\u05ff]+$/, zh: /^[\u4e00-\u9fff]+$/, ru: /^[а-яё-]+$/i, el: /^[α-ωά-ώΐΰϊϋ]+$/i, la: /^[a-z]+$/i, en: /^[a-zé]+$/i };

for (const [lang, L] of Object.entries(LANGS).filter(([, l]) => l.pack)) test(`${lang}: its file has every row the shared tables have`, () => {
  for (const k of ['words', 'sentences']) {
    assert.equal(L.pack[k].length, UNITS.length);
    L.pack[k].forEach((t, i) => { const r = t.trim().split('\n'); assert.equal(r.length, 12, `${k} ${i}`); r.forEach((x) => assert.equal(x.split(' | ').length, L.mono ? 2 : 1, x)); });
  }
  if (!L.mono) for (const [u, s] of Object.entries(STORIES)) assert.equal(L.pack.stories[u].length, s.lines.trim().split('\n').length);
  const keys = L.pack.gloss.split(';').map((x) => x.split('=')[0]);
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'hint listed twice');
  L.pack.gloss.split(';').forEach((x) => assert.ok(x.split('=').length === (L.roman ? 3 : 2) && x.split('=').every((p) => p.trim()), x));
});

for (const lang of Object.keys(LANGS)) {
  const c = C[lang], first = hand(c);
  test(`${lang}: every word on screen has a tap hint`, () => {
    const missing = new Set();
    const see = (s) => tokens(s).forEach((t) => { if (!c.lookup(t)) missing.add(t); });
    for (const u of first) { u.words.forEach((w) => tokens(w.t[0]).length > 1 && see(w.t[0])); u.sentences.forEach((s) => see(s.t[0])); u.story?.lines.forEach((l) => see(l.t)); }
    if (c.roman('x') !== '') first.flatMap((u) => u.words).forEach((w) => see(w.t[0]));
    assert.deepEqual([...missing], []);
  });
  test(`${lang}: no empty or duplicate content, notes for each unit`, () => {
    const seen = new Set();
    for (const it of items(first)) {
      assert.ok(it.t.every(Boolean) && it.en.every(Boolean), it.id);
      assert.ok(!seen.has(it.t[0]), `duplicate ${it.t[0]}`); seen.add(it.t[0]);
    }
    first.forEach((u) => assert.equal(u.notes.length, 3));
    const sides = first.flatMap((u) => u.words).map((w) => w.en[0]);
    assert.equal(new Set(sides).size, sides.length, 'two words share one meaning');
  });
  if (SCRIPT[lang]) test(`${lang}: written in its own script, with a full pronunciation line where it needs one`, () => {
    for (const it of items(first)) {
      for (const t of it.t) for (const w of tokens(t)) assert.match(w.replace(/['’]/g, ''), SCRIPT[lang], `${it.id} ${t}`);
      if (c.letters) assert.match(c.roman(it.t[0]), /^[\u0000-\u024f\u1e00-\u1eff' ]+$/, it.t[0]);
      assert.doesNotMatch(it.t.join(), / {2}|_/, it.id);
    }
  });
}
test('English definitions keep their small words, and none gives the answer away', () => {
  const c = C.en;
  assert.equal(c.items.get('w1-2').en[0], 'the clear drink that comes from rain and rivers');
  for (const it of c.items.values()) if (it.kind === 'word' && !it.more) assert.ok(!new RegExp(`\\b${it.t[0]}\\b`, 'i').test(it.en[0]), `${it.t[0]}: ${it.en[0]}`);
});

/* ---------- the long part of each course ---------- */
const OWN = { hi: /[\u0900-\u097f]/, ur: /[\u0600-\u06ff]/, fa: /[\u0600-\u06ff]/, ar: /[\u0600-\u06ff]/, he: /[\u05d0-\u05ea]/, zh: /[\u3400-\u9fff]/, ru: /[а-яё]/i, el: /[α-ωά-ώ]/i };
for (const lang of Object.keys(LANGS)) test(`${lang}: runs from A1 to B2 with full units, grammar and readings`, () => {
  const c = C[lang], long = c.units.filter((u) => u.more), order = c.units.map((u) => LEVELS.indexOf(u.level));
  assert.deepEqual(order, [...order].sort(), 'levels in order');
  assert.deepEqual([...new Set(order)], [0, 1, 2, 3], 'all four levels');
  assert.equal(long.filter((u) => u.grammar).length, 40); assert.equal(long.filter((u) => u.story).length, 12);
  for (const lv of LEVELS.slice(1)) assert.ok(long.some((u) => u.level === lv && u.story) && long.some((u) => u.level === lv && u.grammar), lv);
  const ids = new Set(), said = new Set();
  for (const u of long) {
    assert.equal(u.words.length, SIZE.words); assert.ok(u.sentences.length >= 2 * SIZE.lessons); assert.ok(u.title);
    for (let l = 0; l < SIZE.lessons; l++) { assert.equal(u.words.filter((w) => w.lesson === l).length, 4); const n = u.sentences.filter((w) => w.lesson === l).length; assert.ok(n >= 2 && n <= 12, `${u.id} ${l} ${n}`); }
    for (const s of u.stops) { assert.ok(s.title && !ids.has(s.id), s.id); ids.add(s.id); }
    for (const w of u.words) { assert.ok(w.t[0].trim() && w.en[0].trim(), w.id); assert.ok(!said.has(w.t[0]), `${w.t[0]} is taught twice`); said.add(w.t[0]); if (OWN[lang]) assert.match(w.t[0], OWN[lang]); }
    for (const s of u.sentences) { assert.ok(tokens(s.t[0]).length > 1, s.t[0]); if (OWN[lang]) assert.match(s.t[0], OWN[lang]); if (!c.mono) assert.ok(s.en.length && s.en.every(Boolean), s.id); }
  }
  const lines = items(long).filter((x) => x.kind === 'sentence').map((s) => s.t[0].toLowerCase());
  assert.equal(new Set(lines).size, lines.length, 'no sentence twice');
  for (const u of long) { if (u.story) { assert.ok(u.story.lines.every((l) => l.t && l.who)); u.story.questions.forEach((q) => assert.ok(q.a.length === 3 && q.after <= u.story.lines.length)); }
    if (u.grammar) { assert.ok(u.grammar.text && u.grammar.examples.length === 3 && u.grammar.quiz.length === 3); u.grammar.quiz.forEach((q) => assert.ok(q.q.includes('___') && new Set(q.a).size === 3)); } }
});
test('almost every word of the long sentences has a hint, and a pronunciation where the script needs one', () => {
  for (const [lang, c] of Object.entries(C)) {
    let n = 0, hint = 0, sound = 0;
    for (const u of c.units.filter((x) => x.more)) for (const s of u.sentences) tokens(s.t[0]).forEach((w, i) => { if (/\d/.test(w)) return; n++; if (c.lookup(w, !i)) hint++; if (!c.letters || !OWN[lang].test(c.roman(w))) sound++; });
    assert.ok(hint / n > (lang === 'en' ? 0.97 : 0.985), `${lang} hints ${(100 * hint / n).toFixed(1)}%`); assert.ok(sound / n > 0.99, `${lang} pronunciation ${(100 * sound / n).toFixed(1)}%`);
  }
});
test('the size of the courses: a lakh of words, and only sentences worth learning', () => {
  const n = (k) => Object.values(C).reduce((s, c) => s + c.units.reduce((x, u) => x + u[k].length, 0), 0);
  console.log(`${n('words')} words, ${n('sentences')} sentences`);
  assert.ok(n('words') >= 100000, `${n('words')} words`); assert.ok(n('sentences') >= 185000, `${n('sentences')} sentences`);
});
test('sentences get longer from level to level, in every language', () => {
  for (const [lang, c] of Object.entries(C)) {
    const avg = LEVELS.map((lv) => { const s = c.units.filter((u) => u.more && u.level === lv).flatMap((u) => Array.from({ length: SIZE.lessons }, (_, l) => u.sentences.filter((x) => x.lesson === l).slice(0, 7)).flat()); return s.reduce((n, x) => n + tokens(x.t[0]).length, 0) / s.length; });
    assert.ok(avg[0] < avg[1] && avg[1] <= avg[2] + 0.1 && avg[2] < avg[3], `${lang} ${avg.map((x) => x.toFixed(1))}`);
  }
});
test('no voice commands, no abuse', () => {
  const found = [];
  const order = /^(please )?(set|delete|remove|play|cancel|add|open|check) (an?|the|my|all|some) (alarm|reminder|event|playlist|music|calendar|meeting|inbox|e-?mails?)/i, bad = /\b(rape[ds]?|raping|fuck\w*|bitch\w*|whores?|screwed her|slept with (my|his|her) (teacher|boss|wife))\b/i;
  for (const [lang, c] of Object.entries(C)) for (const x of c.items.values()) if (x.kind === 'sentence') { const text = [...x.en, lang === 'en' ? x.t[0] : ''].join(' '); if (bad.test(text) || (['hi', 'ur', 'fa', 'el'].includes(lang) && order.test(text))) found.push(`${lang} ${x.id} ${text}`); }
  assert.deepEqual(found, []);
});
test('each script has a letters line whose lessons can be solved, and that teaches every letter of the first words', () => {
  const letters = Object.entries(LANGS).filter(([, l]) => l.letters).map(([l]) => l); assert.equal(letters.length, 8);
  for (const l of letters) {
    const c = C[l], { groups, stops } = c.abc; assert.equal(stops.length, groups.length); assert.ok(stops.every((s) => c.byStop.get(s.id) === s) && !c.stops.some((s) => s.type === 'letters'));
    for (const g of groups) { assert.ok(g.letters.length >= 2 && g.letters.length <= 7 && g.letters.every((x) => x.show && x.sound), g.title);
      for (let i = 0; i < 6; i++) for (const e of buildLesson(c, { mode: 'letters', group: g.i, rnd: rngFrom(`${l}${g.i}${i}`) })) {
        if (e.type === 'choose') { assert.equal(e.options.length, 4); assert.equal(e.options.filter((o) => o.ok).length, 1); assert.equal(new Set(e.options.map((o) => o.t)).size, 4, `${l} ${e.title}`); }
        if (e.type === 'build') { assert.ok(e.glue); const left = [...e.tiles]; let w = e.answers[0]; while (w) { const k = left.indexOf([...left].sort((a, b) => b.length - a.length).find((t) => w.startsWith(t))); assert.ok(k >= 0, e.answers[0]); w = w.slice(left[k].length); left.splice(k, 1); } assert.ok(grade(e.answers[0], e.answers, l, {}).ok); }
      } }
    if (l === 'zh') continue;
    const taught = new Set(groups.flatMap((g) => g.letters).flatMap((x) => [...`${x.show}${x.key}`.toLowerCase().normalize('NFD')]));
    const missing = new Set(items(hand(c)).filter((x) => x.kind === 'word').flatMap((w) => [...w.t[0].toLowerCase().normalize('NFD')]).filter((ch) => /\p{L}|\p{M}/u.test(ch) && !taught.has(ch))); assert.deepEqual([...missing], [], l);
  }
});
