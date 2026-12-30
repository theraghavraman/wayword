import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCourse, tokens } from '../js/course.js';
import { LANGS as ALL } from '../js/content.js';
import { asTiles, compare, judgeOwn, lessonSentences, buildLesson, checkpoints, grade, knows, norm, rngFrom, placementOver, placeUnit } from '../js/engine.js';

const LANGS = Object.keys(ALL);
const C = {}; for (const l of LANGS) C[l] = await loadCourse(l);
const getCourse = (l) => C[l];
const made = new Map(); // building the word set is slow, so do it once per course
const opts = (c) => made.get(c) || made.set(c, { known: knows(c), roman: c.roman }).get(c);

test('grading accepts what a fair teacher would', () => {
  const es = getCourse('es'), de = getCourse('de'), hi = getCourse('hi'), o = opts(es);
  assert.deepEqual(grade('hola soy maya', ['Hola, soy Maya.'], 'es', o), { ok: true, solution: 'Hola, soy Maya.' });
  assert.equal(grade('la estacion', ['la estación'], 'es', o).note, 'Mind the accents');
  assert.equal(grade('la estacoón', ['la estación'], 'es', o).note, 'Small typo');
  assert.equal(grade('Yo soy Leo', ['Soy Leo.', 'Yo soy Leo.'], 'es', o).ok, true);
  assert.equal(grade("I'm fine, thank you", ['I am fine, thank you.'], 'en').ok, true);
  assert.equal(grade("I don't have money", ['I do not have money.'], 'en').ok, true);
  assert.equal(grade('schoen', ['schön'], 'de', opts(de)).ok, true);
  assert.equal(grade('heiss', ['heiß'], 'de', opts(de)).ok, true);
  assert.equal(grade('main theek hun, dhanyavad', hi.items.get('s0-5').t, 'hi', opts(hi)).ok, true);
  assert.equal(grade('मैं ठीक हूं धन्यवाद', hi.items.get('s0-5').t, 'hi', opts(hi)).ok, true);
});
test('grading rejects real mistakes', () => {
  const es = getCourse('es'), o = opts(es);
  assert.equal(grade('la hotel es pequeña', ['El hotel es pequeño.'], 'es', o).ok, false);
  assert.equal(grade('el hotel es pequeña', ['El hotel es pequeño.'], 'es', o).ok, false, 'wrong gender is not a typo');
  assert.equal(grade('', ['x'], 'es', o).ok, false);
  assert.equal(grade('soy bien', ['Estoy bien.'], 'es', o).ok, false);
  assert.equal(grade('two teas please', ['Three apples, please.'], 'en').ok, false);
});

// [language, item, what a learner might type]
const right = [
  ['fa', 's0-0', 'سلام من مایا هستم'], ['fa', 's0-0', 'salam man maya hastam'], ['fa', 's1-0', 'من یک قهوه می خواهم'], ['fa', 's1-0', 'من یک قهوه میخواهم'], ['fa', 's1-0', 'من يک قهوه مي‌خواهم'], ['fa', 's1-0', 'man yek ghahveh mikhaham'], ['fa', 's2-2', 'من یک بلیط لازم دارم'], ['ur', 's1-1', 'do chai barah e karam'],
  ['ar', 's0-0', 'مرحبا انا مايا'], ['ar', 's0-0', 'مَرْحَباً، أَنَا مايا'], ['ar', 's0-0', 'marhaba ana maya'], ['ar', 'w0-8', 'مدينه'], ['ar', 'w0-8', 'madinah'],
  ['ur', 's0-5', 'میں ٹھیک ہوں شکریہ'], ['ur', 's0-5', 'main theek hoon shukriya'], ['ur', 's0-10', 'میں تھوڑی اردو بولتی ہوں'],
  ['he', 's0-0', 'שלום אני מאיה'], ['he', 's0-0', 'shalom, ani maya'], ['he', 's0-0', 'שָׁלוֹם אֲנִי מאיה'], ['he', 's1-3', 'אני אוכלת לחם'],
  ['zh', 's0-0', '你好,我是玛雅'], ['zh', 's0-0', 'ni hao wo shi maya'], ['zh', 's0-0', 'nǐhǎo, wǒ shì Mǎyǎ'], ['zh', 's0-6', '我的名字是利奥。'],
  ['ru', 's0-0', 'привет я майя'], ['ru', 's0-5', 'У меня все хорошо, спасибо'], ['ru', 's1-0', 'ya hochu kofe'], ['ru', 's1-0', 'Ya khotel by kofe'], ['ru', 's0-10', 'я немного говорю по русски'],
  ['el', 's0-4', 'τι κανεις?'], ['el', 's0-4', 'ti kanis;'], ['el', 's0-1', 'nai efharisto'], ['el', 'w0-7', 'o filos'], ['el', 's1-0', 'Thelo enan kafe'],
  ['la', 's0-0', 'Salvē, ego sum Maia'], ['la', 's1-2', 'bibo aquam'], ['la', 's0-7', 'Leo est amicus meus'], ['la', 's5-10', 'spectamus pelliculam'], ['la', 's3-9', 'canis est sub mensa'],
  ['en', 's0-0', "hello, i'm maya"], ['en', 's5-6', "It's raining today"], ['en', 'w0-2', 'thanks'],
];
const wrong = [
  ['fa', 's1-0', 'من دو قهوه می‌خواهم'], ['fa', 's1-0', 'man chaay mikhaaham'], ['ar', 's1-2', 'أشرب الحليب'], ['ur', 's0-5', 'میں خوش ہوں شکریہ'], ['he', 's1-2', 'אני שותה חלב'],
  ['zh', 's3-0', '这是我爸爸'], ['zh', 's0-5', '你很好，谢谢'], ['zh', 's0-0', 'ni hao'], ['ru', 's3-3', 'Мои брат живёт здесь'], ['ru', 's1-2', 'ya pyu kofe'], ['el', 's1-2', 'Πίνω γάλα'],
  ['la', 's3-9', 'mensa est sub cane'], ['la', 's3-9', 'canis mensa sub est'], ['la', 's1-2', 'aqua bibo'], ['en', 's5-6', 'It is raining tomorrow'],
];
test('each script accepts normal ways of typing it, including Roman letters', () => {
  for (const [l, id, text] of right) { const c = getCourse(l); assert.equal(grade(text, c.items.get(id).t, l, opts(c)).ok, true, `${l} ${id} ${text} | ${c.roman(c.items.get(id).t[0])}`); }
});
test('each script still rejects real mistakes', () => {
  for (const [l, id, text] of wrong) { const c = getCourse(l); assert.equal(grade(text, c.items.get(id).t, l, opts(c)).ok, false, `${l} ${id} ${text}`); }
});
test('dictation in Latin needs the order that was heard', () => {
  assert.equal(grade('bibo aquam', ['Aquam bibo.'], 'la', { exact: true }).ok, false);
});
test('no answer counts as right for a different item', () => {
  for (const l of LANGS) {
    const c = getCourse(l), its = [...c.items.values()].filter((x) => !x.more), o = opts(c);
    for (const a of its) for (const b of its) {
      if (a === b || a.kind !== b.kind || b.t.some((x) => a.t.some((y) => norm(x, l) === norm(y, l)))) continue;
      assert.equal(grade(a.t[0], b.t, l, { ...o, typed: false }).ok, false, `${l}: ${a.t[0]} for ${b.t[0]}`);
      if (c.letters) assert.equal(grade(c.roman(a.t[0]), b.t, l, { ...o, typed: false }).ok, false, `${l}: ${c.roman(a.t[0])} for ${c.roman(b.t[0])}`);
    }
  }
});

function solvable(c, e) {
  if (['picture', 'choose', 'gap'].includes(e.type)) {
    assert.equal(e.options.filter((x) => x.ok).length, 1, e.item);
    assert.equal(new Set(e.options.map((x) => (e.item ? x.t.toLowerCase() : x.t))).size, e.options.length, `duplicate options for ${e.item} in ${c.lang}: ${e.options.map((x) => x.t)}`);
    assert.ok(e.options.length >= (e.type === 'gap' || !e.item ? 3 : 4) && e.options.every((x) => x.t), `too few options for ${e.item} in ${c.lang}`);
    if (e.type === 'gap') { assert.ok(e.gloss, `${e.item} has no clue`); const p = [...e.parts]; const ans = e.options.find((x) => x.ok).t; assert.ok(p[e.at].includes(ans)); }
    if (e.type === 'picture') assert.ok(e.options.every((x) => x.icon) && e.options.length === 4);
  } else if (e.type === 'build') {
    const pool = e.tiles.map((t) => norm(t, 'x'));
    for (const t of tokens(e.answers[0]).map((x) => norm(x, 'x'))) { const i = pool.indexOf(t); assert.ok(i >= 0, `tile "${t}" missing for ${e.answers[0]}`); pool.splice(i, 1); }
    assert.ok(pool.length >= 2, 'needs distractors');
  } else if (e.type === 'match') {
    assert.equal(e.pairs.length, 5);
    for (const k of ['a', 'b']) assert.equal(new Set(e.pairs.map((p) => p[k])).size, 5);
  } else if (e.type === 'own') { assert.ok(e.word && e.en && e.forms.length); if (e.models.length) { const r = judgeOwn(`${e.models[0].t} ${e.models[0].t}`, e, c); assert.ok(r.ok, `${c.lang} ${e.word}: ${r.why}`); }
  } else if (e.type === 'note') assert.ok(e.text && e.examples.length === 3);
  else if (e.answers) assert.equal(grade(e.answers[0], e.answers, e.lang, opts(c)).ok, true);
}
test('every generated lesson is solvable, in every language and mode', () => {
  let n = 0;
  for (const l of LANGS) {
    const c = getCourse(l);
    for (let seed = 0; seed < 12; seed++) for (const abilities of [{}, { listen: true, speak: true }]) for (let unit = 0; unit < 6; unit++) {
      const rnd = rngFrom(`${l}${seed}${unit}`);
      for (let lesson = 0; lesson < 4; lesson++) for (const mode of ['lesson', 'mastery']) buildLesson(c, { mode, unit, lesson, abilities, rnd }).forEach((e) => { solvable(c, e); n++; });
      for (const mode of ['terminus', 'skip', 'placement']) buildLesson(c, { mode, unit, abilities, rnd }).forEach((e) => { solvable(c, e); n++; });
      const ids = [...c.items.values()].filter((x) => !x.more).map((x) => x.id).filter((_, i) => i % 11 === seed % 11); // the long units have their own test below
      for (const mode of ['practice', 'mistakes', 'listening']) buildLesson(c, { mode, ids, abilities, rnd }).forEach((e) => { solvable(c, e); n++; });
    }
  }
  assert.ok(n > 10000);
});
test('English is taught in English: no exercise asks for a translation', () => {
  const c = getCourse('en'), rnd = rngFrom('en');
  for (let unit = 0; unit < 6; unit++) for (let lesson = 0; lesson < 4; lesson++) for (const mode of ['lesson', 'mastery', 'terminus', 'placement']) for (const e of buildLesson(c, { mode, unit: unit < 3 ? unit : unit * 30, lesson, abilities: { listen: unit % 2 === 0 }, rnd })) {
    assert.doesNotMatch(e.title, / into |in English/, e.title);
    if (e.type === 'type' && !e.audio) assert.match(e.clue, /^\S.*_|_/, JSON.stringify(e));
    if (e.type === 'type' && e.clue) assert.equal(grade(e.answers[1] && e.item[0] === 's' ? e.answers[1] : e.answers[0], e.answers, 'en', opts(c)).ok, true);
    if (e.type === 'build') assert.equal(e.lang, 'en');
  }
});
test('exercises survive a JSON round trip (needed for resume)', () => {
  const ex = buildLesson(getCourse('hi'), { mode: 'lesson', unit: 2, lesson: 1, abilities: { listen: true }, rnd: rngFrom(1) });
  assert.deepEqual(JSON.parse(JSON.stringify(ex)), JSON.parse(JSON.stringify(ex)));
});
test('placement goes on until two misses at one point and starts after the last point passed', () => {
  const r = (unit, s) => [...s].map((x) => ({ unit, ok: x === '+' }));
  assert.equal(placeUnit([], [0, 5, 9]), 0); assert.equal(placeUnit(r(0, '-+-'), [0, 5, 9]), 0);
  assert.equal(placeUnit([...r(0, '+++'), ...r(5, '+--')], [0, 5, 9]), 1);
  assert.equal(placeUnit([...r(0, '+++'), ...r(5, '+-+'), ...r(9, '--')], [0, 5, 9]), 6);
  assert.equal(placementOver(r(5, '+-')), false); assert.equal(placementOver([...r(0, '+-+'), ...r(5, '-')]), false); assert.equal(placementOver(r(5, '--')), true);
  for (const c of Object.values(C)) { const p = checkpoints(c); assert.ok(p.length >= 9 && p.length <= 13); assert.deepEqual(p, [...p].sort((a, b) => a - b)); assert.ok(p.at(-1) < c.units.length - 1); assert.equal(new Set(p.map((u) => c.units[u].level)).size, 4); }
});

/* ---------- the long units ---------- */
for (const l of LANGS) test(`${l}: lessons in the long units are solvable and never repeat a sentence`, () => {
  const c = C[l], long = c.units.filter((u) => u.more), step = Math.max(1, Math.floor(long.length / 9));
  for (let k = 0; k < long.length; k += step) for (const abilities of [{}, { listen: true, speak: !c.quiet }]) {
    const u = long[k], rnd = rngFrom(`${l}${k}`);
    for (let lesson = 0; lesson < 10; lesson++) {
      const ex = buildLesson(c, { mode: 'lesson', unit: u.id, lesson, abilities, rnd }); ex.forEach((e) => solvable(c, e));
      const used = ex.map((e) => e.item).filter((x) => x?.[0] === 's'), own = u.sentences.filter((s) => s.lesson === lesson).slice(0, 8).map((s) => s.id);
      assert.equal(used.length, 8); assert.equal(new Set(used).size, 8); assert.ok(own.every((x) => used.includes(x)), 'its own sentences come first');
      if (!c.mono) assert.equal(ex.filter((e) => e.write).length, u.level[0] === 'A' ? 1 : 2, 'whole sentences are written after unit 6 too'); assert.equal(ex.filter((e) => e.type === 'own').length, lesson % 5 === 4 ? 1 : 0);
      assert.equal(ex.filter((e) => e.fresh).length, 4);
      buildLesson(c, { mode: 'mastery', unit: u.id, lesson, abilities, rnd }).forEach((e) => { solvable(c, e); assert.ok(!['picture', 'gap'].includes(e.type)); });
    }
    for (const mode of ['terminus', 'skip', 'placement', ...(u.grammar ? ['grammar'] : [])]) buildLesson(c, { mode, unit: u.id, abilities, rnd }).forEach((e) => solvable(c, e));
    const ids = [...u.words.filter((_, i) => i % 4 === 0), ...u.sentences.filter((_, i) => i % 16 === 0)].map((x) => x.id);
    for (const mode of ['practice', 'mistakes', 'listening', 'writing']) buildLesson(c, { mode, ids, abilities, rnd }).forEach((e) => solvable(c, e));
  }
  for (const u of long.filter((x) => x.grammar)) buildLesson(c, { mode: 'grammar', unit: u.id, rnd: rngFrom(u.id) }).forEach((e) => solvable(c, e));
});
test('no wrong answer in a word exercise shares a meaning with the right one', () => {
  for (const c of Object.values(C)) if (!c.mono) for (const u of c.units.filter((x) => x.more && x.id % 17 === 0)) for (const e of buildLesson(c, { mode: 'lesson', unit: u.id, lesson: u.id % 10, rnd: rngFrom(u.id) })) {
    if (e.type !== 'choose' || e.item?.[0] !== 'w') continue;
    const it = c.items.get(e.item), mean = it.en.flatMap((x) => x.split(', '));
    for (const o of e.options.filter((x) => !x.ok)) { const other = [...c.items.values()].filter((x) => x.kind === 'word' && (x.t[0] === o.t || x.en[0] === o.t)); assert.ok(other.some((x) => !x.en.flatMap((y) => y.split(', ')).some((y) => mean.includes(y))), `${c.lang} ${it.t[0]} / ${o.t}`); }
  }
});
test('typed answers are judged fairly in the long units', () => {
  const es = C.es, o = opts(es), noun = [...es.items.values()].find((x) => x.more && x.kind === 'word' && /^la \S+$/.test(x.t[0]));
  assert.equal(grade(noun.t[0].slice(3), noun.t, 'es', o).note, 'Mind the article');
  assert.equal(grade('книгу Том читает', ['Том читает книгу.'], 'ru', opts(C.ru)).note, 'Usual order');
  assert.equal(grade('libro el Tom lee', ['Tom lee el libro.'], 'es', o).ok, false);
});
test('putting the words of a sentence together always gives the sentence, on both sides', () => {
  const bad = [];
  for (const c of Object.values(C)) for (const x of c.items.values()) if (x.kind === 'sentence') for (const [s, l, sep] of [[x.t[0], c.lang, c.sep], ...(x.en.length ? [[x.en[0], 'en', ' ']] : [])]) if (norm(tokens(s).join(sep), l) !== norm(s, l)) bad.push(`${c.lang} ${x.id} ${s}`);
  assert.deepEqual(bad, []);
});
test('a freely written sentence is read kindly: which words fit, and what may be left out', () => {
  const es = C.es, o = { ...opts(es), free: true };
  assert.equal(grade('Yo quiero un café', ['Quiero un café.'], 'es', o).ok, true); assert.equal(grade('Yo quiero un café', ['Quiero un café.'], 'es', opts(es)).ok, false, 'tiles and dictation stay exact');
  assert.equal(grade('Quiero un té', ['Quiero un café.'], 'es', o).ok, false);
  const near = compare('quiere un cafe caliente', ['Quiero un café muy caliente.'], 'es'); assert.deepEqual(near.words.map((w) => w.ok), [false, true, true, true]); assert.equal(near.hit, 3); assert.equal(near.of, 5);
  assert.equal(compare('main theek hu', ['मैं ठीक हूँ।'], 'hi', { roman: C.hi.roman }).hit, 3); assert.ok(compare('我喝茶', ['我\u200b喝\u200b水。'], 'zh', { joined: true }).hit === 2);
  const e = buildLesson(es, { mode: 'lesson', unit: 60, lesson: 2, rnd: rngFrom(4) }).find((x) => x.write), t = asTiles(es, e, rngFrom(5)); assert.equal(t.type, 'build'); solvable(es, t);
});
test('a sentence of the learner\'s own must use the word, be a sentence, and not copy the example', () => {
  const es = C.es, e = { type: 'own', word: 'querer', forms: es.formsOf([...es.items.values()].find((x) => x.t[0] === 'querer')), models: [{ t: 'Quiero un café.', en: '' }], lang: 'es' };
  assert.equal(judgeOwn('Mi hermano quiere un perro grande.', e, es).ok, true); assert.equal(judgeOwn('quiero', e, es).ok, false); assert.equal(judgeOwn('Mi perro come pan.', e, es).ok, false); assert.equal(judgeOwn('quiero un café', e, es).ok, false);
  assert.deepEqual(judgeOwn('Mi hermano quiere un xyzzk.', e, es).unknown, ['xyzzk']); assert.equal(judgeOwn('quiero blorf grint zzap', e, es).ok, false);
});
test('a repeated lesson brings spare sentences first', () => {
  const c = C.es, u = c.units.find((x) => x.more && x.sentences.filter((s) => s.lesson === 0).length > 8), own = u.sentences.filter((s) => s.lesson === 0), spare = own.slice(8).map((s) => s.id);
  assert.ok(!lessonSentences(c, u.id, 0).some((s) => spare.includes(s.id))); assert.ok(spare.every((id) => lessonSentences(c, u.id, 0, { again: true }).some((s) => s.id === id)));
});
test('English: short and long forms, both spellings, numbers and swapped letters are accepted', () => {
  const known = knows(getCourse('es'), 'en'), ok = (a, b) => assert.equal(grade(a, [b], 'en', { known }).ok, true, `${a} / ${b}`), no = (a, b) => assert.equal(grade(a, [b], 'en', { known }).ok, false, `${a} / ${b}`);
  for (const [a, b] of [['I will go', "I'll go"], ['I cannot swim', "I can't swim"], ['I will not go', "I won't go"], ['who is there', "Who's there?"], ['let us go', "Let's go."], ['my favorite color', 'My favourite colour'], ['I have 3 dogs', 'I have three dogs.'], ['he is 21', 'He is twenty-one.']]) { ok(a, b); ok(b, a); }
  ok('the hosue is big', 'The house is big.');
  for (const [a, b] of [['I will go', "I won't go"], ['I have 3 dogs', 'I have thirteen dogs'], ['it is four', 'it is for'], ['quiet good', 'quite good'], ['the horse is big', 'the house is big']]) no(a, b);
});
test('word tiles ask the same question as the sentence they replace', () => {
  const es = getCourse('es'); let seen = 0;
  for (let k = 0; k < 400 && seen < 5; k++) for (const e of buildLesson(es, { mode: 'practice', ids: es.units[20].words.slice(0, 4).map((w) => w.id), rnd: rngFrom(k) })) if (e.write && e.from) { seen++; const t = asTiles(es, e); assert.equal(t.prompt, e.prompt); assert.equal(t.item, e.item); }
  assert.ok(seen);
});
