// Exercise generation and grading. No DOM access; every exercise is plain JSON so a lesson can be saved and resumed.
import { tokens, strip, senses, LEVELS, SIZE } from './course.js';
import { letterLesson } from './scripts.js';

/* ---------- small helpers ---------- */
export function rngFrom(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(a, rnd = Math.random) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const pick = (a, n, rnd) => shuffle(a, rnd).slice(0, n);

/* ---------- normalising and grading ---------- */
const CONTRACTIONS = [
  [/\b(?:can't|cannot)\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bshan't\b/g, 'shall not'], [/\blet's\b/g, 'let us'], [/n't\b/g, ' not'],
  [/\b(i)'m\b/g, '$1 am'], [/\b(\w+)'re\b/g, '$1 are'], [/\b(\w+)'ll\b/g, '$1 will'],
  [/\b(\w+)'d\b/g, '$1 would'], [/\b(it|that|he|she|what|where|here|how|there|name|who|when|why|this|everything|everyone)'s\b/g, '$1 is'], [/\b(\w+)'ve\b/g, '$1 have'],
];
// British and American spelling are both right, and so are "3" and "three".
const SPELLINGS = [
  [/(col|fav|hon|hum|lab|neighb|behavi|flav|harb|rum|arm|od)our/g, '$1or'], [/\b(cent|theat|met|lit|kilomet|centimet)re(s?)\b/g, '$1er$2'],
  [/\b(real|organ|recogn|apolog|critic|emphas|memor|special|modern|general)is(e|es|ed|ing|ation)\b/g, '$1iz$2'], [/\b(travel|cancel)l(ed|er|ers|ing)\b/g, '$1$2'],
  [/\bgrey\b/g, 'gray'], [/\bmum\b/g, 'mom'], [/\bok\b/g, 'okay'], [/\bprogramme(s?)\b/g, 'program$1'], [/\bjewellery\b/g, 'jewelry'], [/\bpyjamas\b/g, 'pajamas'], [/\baeroplane(s?)\b/g, 'airplane$1'], [/\bpractis(e|es|ed|ing)\b/g, 'practic$1'], [/\b(def|off|lic)ence(s?)\b/g, '$1ense$2'],
];
const UNDER20 = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const inWords = (n) => (n < 20 ? UNDER20[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${UNDER20[n % 10]}` : ''}`);
const ARABIC = (x) => x.normalize('NFC').replace(/[\u0640\u064b-\u065f\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[يىئۓ]/g, 'ی').replace(/ك/g, 'ک').replace(/[ةہھۀۂۃ]/g, 'ه').replace(/ؤ/g, 'و').replace(/ے/g, 'ی');
// Differences that keyboards and habits introduce, not mistakes: optional marks, twin letters, spacing.
const SAME = {
  hi: (x) => x.normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902').replace(/हिंदी/g, 'हिन्दी').normalize('NFC'),
  ar: ARABIC, ur: ARABIC, fa: (x) => ARABIC(x).replace(/بلیط/g, 'بلیت'), // both spellings of "ticket" are common
  he: (x) => x.normalize('NFD').replace(/[\u0591-\u05c7]/g, '').replace(/[׳״]/g, ''),
  ru: (x) => x.replace(/ё/g, 'е'),
  el: (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ'),
  la: (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/v/g, 'u').replace(/j/g, 'i').replace(/æ/g, 'ae').replace(/œ/g, 'oe'),
  zh: (x) => (/[\u3400-\u9fff]/.test(x) ? x.replace(/\s+/g, '') : x),
};
export function norm(s, lang) {
  let x = s.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/\u200c/g, '').replace(/[¿¡.,?!।:;"“”()\u200b،؛؟۔。，？！、：；·…«»（）—–-]/g, ' ');
  if (lang === 'en') {
    if (x.includes("'") || x.includes('cannot')) for (const [a, b] of CONTRACTIONS) x = x.replace(a, b);
    for (const [a, b] of SPELLINGS) x = x.replace(a, b);
    x = x.replace(/(?<![\w'])\d{1,2}(?![\w'])/g, (d) => (d.length > 1 && d[0] === '0' ? d : inWords(+d)));
  }
  if (SAME[lang]) x = SAME[lang](x);
  return x.replace(/\s+/g, ' ').trim();
}
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFC');
/** Text as the word search compares it: without accents, capitals or the marks that keyboards leave out. */
export const searchKey = (s, lang) => fold(norm(s, lang));
const foldDe = (s) => fold(s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));
// "reunión" for "la reunión": the word is right, the article is worth a reminder.
const BARE = { es: /^(el|la|los|las) (\S+)$/, fr: /^(?:(le|la|les) |(l)')(\S+)$/, de: /^(der|die|das) (\S+)$/, el: /^(ο|η|το|οι|τα) (\S+)$/ };
const dropArticles = (s) => s.replace(/\b(the|an|a)\b/g, '').replace(/\s+/g, ' ').trim();

// Loose key for Hindi typed in Roman letters: "main thik hun" and "main theek hoon" should match.
export const romanKey = (s) => s.toLowerCase().replace(/[^a-z ]/g, '').split(/\s+/).filter(Boolean).map((w) => w
  .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/aa/g, 'a').replace(/w/g, 'v').replace(/chh/g, 'ch').replace(/ph/g, 'f')
  .replace(/z/g, 'j').replace(/iye?$/, 'ie').replace(/([aeiou])n$/, '$1').replace(/yah$/, 'ye').replace(/vah$/, 'vo').replace(/(.)\1/g, '$1')).join(' ');

// The same idea for the other scripts, whose Roman spelling also varies from book to book: "kh" or "h", "ee" or "i", "madina" or "madinah".
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z\s-]/g, '').replace(/[\s-]+/g, ' ').trim();
const semitic = (s) => plain(s).replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/kh/g, 'x').replace(/gh|q/g, 'g').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/(.)\1/g, '$1')
  .replace(/[ey]/g, 'i').replace(/o/g, 'u').replace(/i+/g, 'i').replace(/([aiu])h\b/g, '$1').replace(/ /g, '');
const LOOSE = {
  hi: romanKey, fa: semitic, ar: (s) => semitic(s.toLowerCase().replace(/an\b/g, 'a')), // "marhaba" and "marhaban" are both said
  ur: semitic, he: semitic,
  zh: (s) => plain(s.toLowerCase().replace(/ü|v/g, 'u')).replace(/ /g, ''),
  ru: (s) => plain(s).replace(/kh|x/g, 'h').replace(/shch|sch/g, 'sh').replace(/ts/g, 'c').replace(/[yj]/g, 'i').replace(/i+(?=[aeou])/g, '').replace(/(.)\1/g, '$1'),
  el: (s) => plain(s).replace(/ch/g, 'h').replace(/ks/g, 'x').replace(/ph/g, 'f').replace(/ai/g, 'e').replace(/ou/g, 'w').replace(/([ae])[uv]/g, '$1f').replace(/ei|oi|y/g, 'i').replace(/u/g, 'i').replace(/w/g, 'u').replace(/mp/g, 'b').replace(/(.)\1/g, '$1'),
};
// Latin word order is free, but small words stay in front of the word they belong to.
const bag = (s) => s.replace(/\b(in|sub|sine|ad|cum|a|prope|et|an|aut|uel|non|nimis|ualde) /g, '$1_').split(' ').sort().join(' ');

export function distance(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}

// Two neighbouring letters in the wrong order, as in "hosue".
const swapped = (a, b) => { if (a.length !== b.length) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); };
// One slip in one longer word is a typo, unless it makes a different real word or changes the ending (often gender or tense).
function typo(given, want, known) {
  const g = given.split(' '), w = want.split(' ');
  if (g.length !== w.length) return null;
  let slip = null;
  for (let i = 0; i < w.length; i++) {
    if (g[i] === w[i]) continue;
    if (slip || w[i].length < 5 || (distance(g[i], w[i]) !== 1 && !swapped(g[i], w[i])) || g[i].slice(-1) !== w[i].slice(-1) || known?.(g[i])) return null;
    slip = w[i];
  }
  return slip;
}

// Languages that usually leave these out, because the verb already says who is meant. Saying them, or not, is not a mistake.
const PRONOUNS = Object.fromEntries(Object.entries({
  es: 'yo tú él ella usted nosotros nosotras vosotros vosotras ellos ellas ustedes', la: 'ego tu nos vos', el: 'εγώ εσύ αυτός αυτή εμείς εσείς αυτοί', fa: 'من تو او ما شما آنها', ar: 'أنا أنت هو هي نحن أنتم هم', hi: 'मैं तुम आप हम',
}).map(([l, x]) => [l, new Set(x.split(' ').map((w) => norm(w, l)))]));
const withoutPronouns = (s, lang) => s.split(' ').filter((w) => !PRONOUNS[lang].has(w)).join(' ');

/** Is this normalised word a real word of the course, or of its English side? Used to tell a typo from a different word. */
export function knows(course, lang = course.lang) {
  const all = lang === course.lang ? course.forms() : new Set([...course.items.values()].flatMap((x) => x.en).flatMap((x) => tokens(x)));
  const forms = new Set([...all].map((k) => fold(norm(k, lang))));
  return (t) => forms.has(fold(t));
}

/** Grade a written answer. Returns { ok, note, solution }. */
export function grade(input, answers, lang, { known, roman, typed = true, exact = false, free = false } = {}) {
  const solution = answers[0];
  const given = norm(input, lang);
  if (!given) return { ok: false, solution };
  const wants = answers.map((a) => norm(a, lang));
  if (wants.includes(given)) return { ok: true, solution };
  if (lang === 'la' && !exact && wants.some((w) => bag(w) === bag(given))) return { ok: true, solution };
  // Learners and phone keyboards join or split words in these scripts in ways that do not change the meaning.
  if (['fa', 'ur', 'ar'].includes(lang) && wants.some((w) => w.replaceAll(' ', '') === given.replaceAll(' ', ''))) return { ok: true, solution };
  // Dropping marks would turn some Russian letters into others, so only do it where they are true accents.
  const bare = lang === 'ru' ? (x) => x : fold, variants = [bare, ...(lang === 'de' ? [foldDe] : [])];
  for (const w of wants) {
    if (variants.some((f) => f(w) === bare(given))) return { ok: true, note: 'Mind the accents', solution: answers[wants.indexOf(w)] };
  }
  if (lang === 'en' && wants.some((w) => dropArticles(w) === dropArticles(given))) return { ok: true, note: 'Mind the small words', solution };
  if (typed && BARE[lang]) for (const w of wants) if (bare(w.match(BARE[lang])?.at(-1) || '') === bare(given)) return { ok: true, note: 'Mind the article', solution: answers[wants.indexOf(w)] };
  // Word order is loose in these languages, so the right words in another order pass with the usual order shown.
  if (['ru', 'el'].includes(lang) && !exact && given.includes(' ') && wants.some((w) => w.split(' ').sort().join(' ') === given.split(' ').sort().join(' '))) return { ok: true, note: 'Usual order', solution };
  if (free && PRONOUNS[lang]) for (const w of wants) { const g = withoutPronouns(given, lang); if (g && g === withoutPronouns(w, lang)) return { ok: true, note: 'Also said this way', solution: answers[wants.indexOf(w)] }; }
  if (LOOSE[lang] && roman && /[a-z]/.test(given)) {
    // An answer with a word that has no Roman spelling here cannot be compared this way.
    const typedKey = LOOSE[lang](input), tones = (s) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}]/gu, '');
    const same_ = (r) => LOOSE[lang](r) === typedKey && !(lang === 'zh' && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(input) && tones(r) !== tones(input)); // tone marks may be left out, not wrong
    if (answers.map(roman).some((r) => !/[^\u0000-\u024f\u1e00-\u1eff]/.test(r) && same_(r))) return { ok: true, solution };
  }
  if (typed && lang !== 'zh') for (const w of wants) {
    const slip = typo(bare(given), bare(w), known);
    if (slip) return { ok: true, note: 'Small typo', solution: answers[wants.indexOf(w)] };
  }
  return { ok: false, solution };
}

// Typed in Roman letters, for a language that has a script of its own. One foreign name in a sentence does not count.
const inRoman = (s, lang) => !!LOOSE[lang] && /[a-z]/i.test(s) && !/[^\p{Script=Latin}\p{P}\p{N}\p{Z}\p{M}\p{S}\p{Cf}\s]/u.test(s);

/** How close is a freely written sentence? Finds the accepted answer that shares most words, in order.
 *  Returns { words: [{ t, ok }] as the learner typed them, hit, of }: which words fit, and how many the answer has. */
export function compare(input, answers, lang, { roman, joined } = {}) {
  const latin = inRoman(input, lang), split = (s) => (joined && !latin ? [...s.replace(/\s/g, '')] : s.split(/\s+/)).filter((t) => norm(t, lang));
  const key = (t) => (latin ? LOOSE[lang](t) : fold(norm(t, lang))), mine = split(input), a = mine.map(key);
  let best = null;
  for (const ans of answers) {
    const b = split(latin && roman ? roman(ans) : ans.replace(/\u200b/g, joined ? '' : ' ')).map(key), T = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    if (best && T[0][0] <= best.hit) continue;
    const ok = a.map(() => false); for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { ok[i] = true; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
    best = { words: mine.map((t, i) => ({ t, ok: ok[i] })), hit: T[0][0], of: b.length };
  }
  return best;
}

/** A sentence of the learner's own. A program cannot judge its grammar, so this only checks what it can: that the word is used,
 *  that there is a sentence around it, and which words the course does not know. */
export function judgeOwn(text, e, course) {
  const lang = course.lang, latin = inRoman(text, lang), said = norm(text, lang), words = said.split(' ').filter(Boolean), flat = said.replace(/ /g, '');
  const size = course.joined && !latin ? flat.length : words.length;
  if (size < (course.joined && !latin ? 4 : 3)) return { ok: false, why: 'Make it a little longer: at least three words.' };
  const loose = latin ? LOOSE[lang](text).replace(/ /g, '') : '', has = (f) => (latin ? (() => { const r = course.roman(f); return r && !/[^\u0000-\u024f\u1e00-\u1eff]/.test(r) && loose.includes(LOOSE[lang](r).replace(/ /g, '')); })()
    : (() => { const n = norm(f, lang); return course.joined ? flat.includes(n.replace(/ /g, '')) : n.includes(' ') ? ` ${fold(said)} `.includes(` ${fold(n)} `) : words.some((w) => fold(w) === fold(n)); })());
  if (!e.forms.some(has)) return { ok: false, why: `Use "${e.word}" or one of its forms in the sentence.` };
  if (e.models.some((m) => norm(m.t, lang) === said)) return { ok: false, why: 'That is one of our own examples. Change something and make it yours.' };
  if (latin || course.joined) return { ok: true, unknown: [] };
  const known = (course.known ??= knows(course)), unknown = [...new Set(tokens(text).filter((t) => !/\d/.test(t) && !(/^\p{Lu}/u.test(t) && lang !== 'de') && !course.lookup(t) && !known(norm(t, lang))))];
  if (unknown.length > words.length / 2) return { ok: false, why: `Most of these words are not in the ${course.name} course. Check the spelling: ${unknown.slice(0, 4).join(', ')}.` };
  return { ok: true, unknown };
}

/* ---------- exercise builders ---------- */
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const sample = (a, n, rnd) => { // n different entries of a long list, without shuffling all of it
  if (a.length <= n * 3) return pick(a, n, rnd);
  const got = new Set(); while (got.size < n) got.add(Math.floor(rnd() * a.length)); return [...got].map((i) => a[i]);
};

export function makeBuilder(course, rnd = Math.random) {
  const { lang, mono, units } = course, M = mono ? '' : 'en'; // M marks text on the meaning side
  const HAND = units.filter((u) => !u.more).length; // the units written by hand come first
  // Wrong answers and spare tiles come from nearby units: everything met so far at the start, the last few units later on.
  const near = (unit, back) => { const u = Math.max(0, Math.min(unit, units.length - 1)); return units.slice(u < HAND ? 0 : Math.max(0, u - back), u + 1); };
  const lowerFirst = (toks, l) => toks.map((t, i) => {
    if (i || course.isName(t) || course.caps[l]?.has(t) || (l === 'en' && /^I('|$)/.test(t))) return t;
    return t[0].toLowerCase() + t.slice(1);
  });
  // Words that could not be mistaken for the right one: no shared meaning and no shared spelling.
  const clash = (a, b) => same(a.en[0], b.en[0]) || a.t.some((t) => b.t.some((x) => same(t, x))) || (!mono && senses(a).some((s) => senses(b).includes(s)));
  const shape = (it) => (mono ? '' : (it.en[0].match(/^(to|the|I) /) || [''])[0]);
  const wordPool = (it) => near(it.unit, 5).flatMap((u) => u.words).filter((x) => x.id !== it.id && !clash(it, x));
  // n wrong answers that differ from each other too. In the long units they also look like the right one: verbs with verbs, nouns with nouns.
  const others = (it, n) => {
    const pool = shuffle(wordPool(it), rnd), out = [];
    if (it.more) pool.sort((a, b) => (shape(b) === shape(it)) - (shape(a) === shape(it)));
    for (const x of pool) if (out.length < n && !out.some((y) => clash(x, y))) out.push(x);
    return out;
  };

  // Every word used in the sentences around a unit, on one side. Kept on the course because splitting text is slow.
  const wordsUpTo = (unit, meaning) => {
    const kept = (course.pools ??= new Map()), key = `${unit}${meaning}`;
    if (!kept.has(key)) {
      if (kept.size > 12) kept.clear();
      kept.set(key, [...new Map(near(unit, 2).flatMap((u) => u.sentences).filter((x) => !meaning || x.en.length).flatMap((x) => lowerFirst(tokens(meaning ? x.en[0] : x.t[0]), meaning ? 'en' : lang)).map((t) => [t.toLowerCase(), t])).values()]
        .filter((t) => !/\d/.test(t) && !(meaning ? course.caps.en.has(t) || course.isName(t) : course.isName(t))));
    }
    return kept.get(key);
  };
  const tiles = (answer, l, unit) => {
    const own = lowerFirst(tokens(answer), l);
    const pool = wordsUpTo(unit, l !== lang).filter((t) => !own.some((o) => same(o, t)));
    const extra = sample(pool, Math.min(4, Math.max(2, 9 - own.length)), rnd);
    return shuffle([...own, ...extra], rnd);
  };
  const opt = (it, side) => (side === 'en' ? { t: it.en[0] } : { t: it.t[0], roman: course.roman(it.t[0]) || undefined });

  // The one or two longest words of a sentence are the ones worth asking for.
  const blank = (it) => {
    const toks = it.t[0].replace(/\s+([?!])/g, '\u00a0$1').split(course.sep), min = course.joined ? 1 : 2;
    const all = toks.map((t, i) => [strip(t), i]).filter(([t]) => t && !/\d/.test(t)), names = all.filter(([t]) => !course.isName(t)), long = names.filter(([t]) => t.length >= min);
    // Without a translation the learner gets a definition of the missing word, so it needs to have one.
    const known = it.en.length ? [] : long.filter(([t]) => t.length > 2 && course.lookup(t)), can = [known, long, names, all].find((x) => x.length);
    const [ans, at] = can.sort((a, b) => b[0].length - a[0].length)[Math.floor(rnd() * Math.min(2, can.length))];
    return { toks, ans, at, min };
  };

  const about = (word) => { const h = course.lookup(word)?.en; return h ? `Missing word: ${h}` : 'Which word is missing?'; };
  // Other taught words with the same meaning are right answers too.
  const twins = (it) => {
    if (!course.byMeaning) { course.byMeaning = new Map(); for (const u of units) for (const w of u.words) for (const s of senses(w)) course.byMeaning.set(s, [...(course.byMeaning.get(s) || []), w.t[0]]); }
    return mono ? [] : [...new Set(it.en[0].split(', ').flatMap((x) => course.byMeaning.get(senses({ en: [x] })[0]) || []))].filter((t) => !it.t.includes(t));
  };

  // Sentences with the same meaning are right answers for each other.
  const alike = (it) => {
    if (!course.bySentence) { course.bySentence = new Map(); for (const u of units) for (const x of u.sentences) for (const e of x.en) { const k = norm(e, 'en'); course.bySentence.set(k, [...(course.bySentence.get(k) || []), ...x.t]); } }
    return [...new Set([...it.t, ...it.en.flatMap((e) => course.bySentence.get(norm(e, 'en')) || [])])];
  };

  const B = {
    // A whole sentence, written without tiles. The first miss only shows which words fit; word tiles are one tap away.
    write(it) {
      return { type: 'type', write: true, item: it.id, title: `Write this in ${course.name}`, prompt: it.en[0], plang: 'en', lang, answers: alike(it), open: true, gloss: it.en[0] };
    },
    // A sentence of the learner's own around a word from the lesson.
    own(it) {
      const use = units[it.unit].sentences.filter((s) => s.lesson === it.lesson), forms = course.formsOf(it), low = forms.map((f) => norm(f, lang));
      const with_ = [...use, ...near(it.unit, 6).flatMap((u) => u.sentences)].filter((s) => (course.joined ? forms.some((f) => s.t[0].includes(f)) : tokens(s.t[0]).some((t) => low.includes(norm(t, lang)))));
      return { type: 'own', item: it.id, title: 'Write your own sentence', word: it.t[0], roman: course.roman(it.t[0]) || undefined, en: it.en[0], forms, lang, models: [...new Set(with_)].slice(0, 2).map((s) => ({ t: s.t[0], en: s.en[0] || '' })) };
    },
    picture(it) {
      const pics = pick(wordPool(it).filter((x) => x.icon), 3, rnd);
      const extra = pics.length < 3 ? pick(units.slice(0, HAND).flatMap((u) => u.words).filter((x) => x.icon && x.id !== it.id && !pics.includes(x)), 3 - pics.length, rnd) : [];
      return { type: 'picture', item: it.id, title: `Which one is "${it.en[0]}"?`, lang,
        options: shuffle([it, ...pics, ...extra], rnd).map((x) => ({ ...opt(x), icon: x.icon, ok: x.id === it.id })), solution: it.t[0] };
    },
    meaning(it) {
      return { type: 'choose', item: it.id, title: 'What does this mean?', prompt: it.t[0], plang: lang, say: it.t[0], lang: M,
        options: shuffle([it, ...others(it, 3)], rnd).map((x) => ({ ...opt(x, 'en'), ok: x.id === it.id })), solution: it.en[0] };
    },
    recall(it) {
      return { type: 'choose', item: it.id, title: mono ? 'Which word fits?' : `How do you say this in ${course.name}?`, prompt: it.en[0], plang: M, lang,
        options: shuffle([it, ...others(it, 3)], rnd).map((x) => ({ ...opt(x), ok: x.id === it.id })), solution: it.t[0] };
    },
    toEnglish(it) {
      return { type: 'build', item: it.id, title: 'Put it into English', prompt: it.t[0], plang: lang, say: it.t[0], lang: 'en', answers: it.en, tiles: tiles(it.en[0], 'en', it.unit), open: it.more };
    },
    toTarget(it) {
      return { type: 'build', item: it.id, title: `Put it into ${course.name}`, prompt: it.en[0], plang: 'en', lang, answers: it.t, tiles: tiles(it.t[0], lang, it.unit), open: it.more };
    },
    listen(it) {
      return { type: 'build', audio: true, item: it.id, title: 'Build what you hear', say: it.t[0], lang, answers: [it.t[0]], tiles: tiles(it.t[0], lang, it.unit), gloss: it.en[0] };
    },
    dictate(it) {
      return { type: 'type', audio: true, item: it.id, title: 'Type what you hear', say: it.t[0], lang, answers: [it.t[0]], gloss: it.en[0] };
    },
    type(it) {
      if (it.kind === 'sentence') return B.write(it);
      return { type: 'type', item: it.id, title: `Write this in ${course.name}`, prompt: it.en[0], plang: 'en', lang, answers: it.more ? [...it.t, ...twins(it)] : it.t, open: it.more };
    },
    typeEnglish(it) {
      return { type: 'type', item: it.id, title: 'Write this in English', prompt: it.t[0], plang: lang, say: it.t[0], lang: 'en', answers: it.en, open: it.more };
    },
    gap(it) {
      const { toks, ans, at, min } = blank(it);
      const used = new Set(it.t.flatMap((s) => tokens(s)).map((t) => t.toLowerCase()));
      const pool = wordsUpTo(it.unit, false).filter((t) => !used.has(t.toLowerCase()) && t.length >= min);
      const close = [...pool].sort((a, b) => Math.abs(a.length - ans.length) - Math.abs(b.length - ans.length)).slice(0, it.more ? 14 : 8);
      const cap = (t) => (at === 0 ? t[0].toUpperCase() + t.slice(1) : t);
      return { type: 'gap', item: it.id, title: 'Fill the gap', gloss: it.en[0] || about(ans), lang, at, parts: toks, solution: it.t[0], say: it.t[0],
        options: shuffle([{ t: ans, ok: true }, ...pick(close, 2, rnd).map((t) => ({ t: cap(t), ok: false }))], rnd).map((o) => ({ ...o, roman: course.roman(o.t) || undefined })) };
    },
    // The missing word is typed. Its first letter is shown, except in Chinese, where that would often be the whole word.
    cloze(it) {
      const { toks, ans, at } = blank(it), hide = (w) => (course.joined ? '＿'.repeat(w.length) : `${w[0]}${'_'.repeat(w.length - 1)}`);
      return { type: 'type', item: it.id, title: 'Type the missing word', prompt: it.en[0] || about(ans), plang: M, clue: toks.map((t, i) => (i === at ? t.replace(ans, hide(ans)) : t)).join(course.sep), clang: lang, lang, answers: [it.t[0], ans] };
    },
    speak(it) {
      return { type: 'speak', item: it.id, title: 'Say this out loud', prompt: it.t[0], plang: lang, say: it.t[0], lang, answers: it.t, gloss: it.en[0] };
    },
    match(items) {
      const p = items.map((it) => ({ id: it.id, a: it.en[0], b: it.t[0], roman: course.roman(it.t[0]) || undefined }));
      return { type: 'match', title: 'Match the pairs', lang, pairs: p, left: shuffle(p.map((x) => x.id), rnd), right: shuffle(p.map((x) => x.id), rnd) };
    },
  };
  // A course taught in its own language has nothing to translate: learners pick meanings, build sentences and fill in words instead.
  if (mono) Object.assign(B, {
    picture: ((base) => (it) => ({ ...base(it), title: 'Which one is this?', prompt: it.en[0], plang: M }))(B.picture),
    toEnglish(it) {
      if (!it.en.length) return B.gap(it);
      const rest = sample(near(it.unit, 2).flatMap((u) => u.sentences).filter((x) => x.id !== it.id && x.en.length && !same(x.en[0], it.en[0])), 3, rnd);
      return { type: 'choose', item: it.id, title: 'What does this mean?', prompt: it.t[0], plang: lang, say: it.t[0], lang: M,
        options: shuffle([it, ...rest], rnd).map((x) => ({ t: x.en[0], ok: x.id === it.id })), solution: it.en[0] };
    },
    toTarget(it) {
      if (!it.en.length) return B.cloze(it);
      return { type: 'build', item: it.id, title: 'Build the sentence that fits', prompt: it.en[0], plang: M, lang, answers: it.t, tiles: tiles(it.t[0], lang, it.unit), open: it.more };
    },
    type(it) {
      const first = (w) => `${w[0]}${'_'.repeat(w.length - 1)}`;
      if (it.kind === 'word') return { type: 'type', item: it.id, title: 'Type the word that fits', prompt: it.en[0], plang: M, clue: it.t[0].split(' ').map(first).join(' '), lang, answers: it.t };
      const e = B.cloze(it); return { ...e, answers: [...e.answers, ...it.t.slice(1)] };
    },
    typeEnglish: (it) => B.toTarget(it),
    write: (it) => B.cloze(it),
  });
  return B;
}

/** The same sentence with word tiles, for a learner who would rather build it. */
export const asTiles = (course, e, rnd = Math.random) => ({ ...makeBuilder(course, rnd).toTarget(course.items.get(e.from || e.item)), item: e.item, from: e.from, n: e.n });

/* ---------- lesson plans ---------- */
/** The eight sentences a lesson plays: its own first, then some from the lessons just before it, as review. */
export function lessonSentences(course, unit, lesson, { again = false, rnd = Math.random } = {}) {
  const U = course.units[unit]; let own = U.sentences.filter((x) => x.lesson === lesson);
  if (!U.more) return own;
  const n = SIZE.plays; if (own.length > n) own = again ? [...own.slice(n), ...shuffle(own.slice(0, n), rnd)].slice(0, n) : own.slice(0, n);
  if (own.length === n) return own;
  const had = new Set(own.map((x) => x.id)), out = [...own], put = (list) => { for (const x of shuffle(list, rnd)) if (out.length < n && !had.has(x.id)) { had.add(x.id); out.push(x); } };
  put(U.sentences.filter((x) => x.lesson < lesson));
  for (let u = unit - 1; u >= 0 && out.length < n; u--) put(course.units[u].sentences);
  const size = (x) => tokens(x.t[0]).length; return out.sort((a, b) => size(a) - size(b));
}
/** Sentences for a test on a whole unit, filled up from the unit before when it has only a few. */
const unitSentences = (course, unit, rnd) => { const out = shuffle(course.units[unit].sentences, rnd); for (let u = unit - 1; u >= 0 && out.length < 20; u--) out.push(...shuffle(course.units[u].sentences, rnd)); return out; };

/** Words that can stand side by side in a matching game: no two share a meaning or a spelling. */
export const uniqueWords = (list) => {
  const seen = new Set();
  return list.filter((w) => { const k = [...w.en[0].split(', '), w.t[0]].map((x) => x.toLowerCase()); if (k.some((x) => seen.has(x))) return false; k.forEach((x) => seen.add(x)); return true; });
};

/** The units a placement test stops at: the end of the first unit, then a few points in every level. */
export function checkpoints(course) {
  const out = [0];
  for (const lv of LEVELS) {
    const us = course.units.filter((u) => u.level === lv).map((u) => u.id);
    for (const p of [0.25, 0.6, 1]) if (us.length) out.push(us[Math.max(0, Math.round(us.length * p) - 1)]);
  }
  return [...new Set(out)].filter((u) => u < course.units.length - 1);
}
const PER_POINT = 3; // questions at each point; two right answers pass it

/**
 * mode: lesson | mastery | terminus | grammar | practice | listening | writing | mistakes | skip | placement
 * again: the lesson was finished before, so spare sentences come first
 * abilities: { listen, speak }
 */
export function buildLesson(course, { mode, unit = 0, lesson = 0, group = 0, ids = [], abilities = {}, again = false, rnd = Math.random }) {
  if (mode === 'letters') return letterLesson(course, group, rnd, shuffle);
  const B = makeBuilder(course, rnd);
  const U = course.units[unit];
  const { listen, speak } = abilities;
  const word = (w) => (w.icon ? B.picture(w) : B.meaning(w));
  const hear = (s) => (listen ? B.listen(s) : B.gap(s));
  const fresh = (w) => ({ ...word(w), fresh: true });
  const short = (s) => tokens(s.t[0]).length <= 9;
  let ex;

  if (mode === 'lesson' || mode === 'mastery') {
    const w = U.words.filter((x) => x.lesson === lesson), s = lessonSentences(course, unit, lesson, { again: again || mode === 'mastery', rnd });
    const size = (x) => tokens(x.t[0]).length;
    if (mode === 'mastery') {
      ex = U.more ? shuffle([...w.map(B.type), ...s.map((x, i) => [B.write, B.cloze, listen ? B.dictate : B.toTarget, B.cloze][i % 4](x))], rnd)
        : shuffle([...w.map(B.type), ...s.map(B.type), ...s.map((x) => (listen ? B.dictate(x) : B.typeEnglish(x))), speak ? B.speak(s[0]) : B.typeEnglish(s[0])], rnd);
    } else {
      const seen = course.units.slice(U.more ? Math.max(0, unit - 4) : 0, unit + 1).flatMap((u) => u.words).filter((x) => x.unit < unit || x.lesson < lesson);
      const pad = seen.length >= 2 ? seen : U.words.filter((x) => x.lesson === lesson + 1);
      const match = B.match(uniqueWords([...w, ...shuffle(pad, rnd)]).slice(0, 5));
      const last = (x) => (speak && short(x) ? B.speak(x) : B.toTarget(x));
      if (!U.more) ex = [
        fresh(w[0]), fresh(w[1]), B.toEnglish(s[0]), fresh(w[2]), match,
        B.toEnglish(s[1]), hear(s[0]), B.recall(w[0]), B.toEnglish(s[2]), B.gap(s[1]),
        B.toTarget(s[0]), B.type(w[1]), speak ? B.speak(s[1]) : hear(s[2]), unit ? B.type(s[2]) : B.toTarget(s[2]),
      ];
      // Four words and eight sentences, each sentence once. From B1 on there is more to write and less to recognise.
      // One or two sentences are written out in full. They are the shortest of the lesson, and come late, when its words are familiar.
      else {
        const easy = U.level[0] === 'A', write = new Set([...s.slice(1)].sort((a, b) => size(a) - size(b)).slice(0, easy ? 1 : 2)), r = s.filter((x) => !write.has(x)), [w1, w2] = [...write];
        const own = lesson % 5 === 4 ? [B.own([...w].sort((a, b) => tokens(a.t[0]).length - tokens(b.t[0]).length)[0])] : [];
        if (easy) ex = [
          fresh(w[0]), fresh(w[1]), B.toEnglish(r[0]), fresh(w[2]), fresh(w[3]), match, B.gap(r[1]), B.toTarget(r[2]),
          B.recall(w[lesson % 4]), hear(r[3]), B.toEnglish(r[4]), B.type(w[(lesson + 1) % 4]), B.cloze(r[5]), B.write(w1), last(r[6]), ...own,
        ];
        else ex = [
          fresh(w[0]), fresh(w[1]), fresh(w[2]), fresh(w[3]), B.toEnglish(r[0]), match, B.cloze(r[1]), B.toTarget(r[2]), hear(r[3]),
          B.type(w[lesson % 4]), B.write(w1), B.recall(w[(lesson + 1) % 4]), listen && short(r[4]) ? B.dictate(r[4]) : B.gap(r[4]), B.write(w2), last(r[5]), ...own,
        ];
      }
    }
  } else if (mode === 'terminus' || mode === 'skip') {
    const s = unitSentences(course, unit, rnd), w = shuffle(U.words, rnd), write = B.type, s8 = U.more ? B.cloze : B.type;
    ex = [B.match(uniqueWords(w).slice(0, 5)), B.toEnglish(s[0]), B.toTarget(s[1]), hear(s[2]), B.type(w[0]), B.gap(s[3]), B.toTarget(s[4]),
      B.recall(w[1]), write(s[5]), hear(s[6]), B.toEnglish(s[7]), B.type(w[2]), s8(s[8])];
  } else if (mode === 'grammar') {
    const g = U.grammar, like = (x, i) => ({ id: undefined, kind: 'sentence', unit, more: true, t: [x.t], en: [x.en.replace(/\s*\([^)]*\)/g, '')], i });
    ex = [{ type: 'note', title: g.title, text: g.text, examples: g.examples, lang: course.lang },
      ...shuffle([...g.examples.map((x, i) => (i % 2 || course.mono ? B.toTarget : B.toEnglish)(like(x, i))),
        ...g.quiz.map((x) => ({ type: 'choose', title: 'Which one fits?', prompt: x.q.replace('___', '＿＿＿'), plang: course.lang, lang: course.lang, solution: x.a[0], full: x.q.replace('___', x.a[0]),
          options: shuffle(x.a.map((t, i) => ({ t, ok: !i, roman: course.roman(t) || undefined })), rnd) }))], rnd)];
  } else if (mode === 'placement') {
    ex = checkpoints(course).flatMap((u) => {
      const s = pick(unitSentences(course, u, rnd).filter((x) => x.en.length && short(x)), 2, rnd), w = pick(course.units[u].words, 1, rnd);
      return [B.recall(w[0]), B.toEnglish(s[0]), B.toTarget(s[1])].slice(0, PER_POINT).map((e) => ({ ...e, unit: u }));
    });
  } else {
    // Words of the long units are also practised inside a sentence of the lesson that taught them.
    const inUse = (it) => pick(it.more ? lessonSentences(course, it.unit, it.lesson, { again: true, rnd }) : course.units[it.unit].sentences.filter((x) => x.lesson === it.lesson), 1, rnd)[0];
    const its = ids.map((i) => course.items.get(i)).filter(Boolean);
    if (mode === 'listening') ex = its.map((it, i) => (it.kind === 'word' && it.more && i % 3 ? inUse(it) : it)).map((it, i) => (it.kind === 'sentence' && i % 2 ? B.listen(it) : B.dictate(it)));
    else if (mode === 'writing') { // whole sentences around words that were met, and two of the learner's own
      const words = its.filter((x) => x.kind === 'word'), used = new Set(), out = [];
      for (const it of words) { const x = inUse(it); if (x && !used.has(x.id) && out.length < 6) { used.add(x.id); out.push(B.write(x)); } }
      ex = [...out, ...shuffle(words, rnd).filter((x) => tokens(x.t[0]).length < 3).slice(0, 2).map(B.own)];
    } else {
      const forWord = [B.recall, B.type, B.meaning], forSent = [B.toTarget, B.toEnglish, B.gap, (x) => (rnd() < 0.5 ? B.cloze(x) : B.type(x)), ...(listen ? [B.listen] : [])];
      ex = its.map((it, i) => {
        if (it.kind === 'word' && it.more && mode === 'practice' && i % 4 === 3) { const s = inUse(it); return { ...forSent[Math.floor(rnd() * forSent.length)](s), item: it.id, from: s.id }; }
        return (it.kind === 'word' ? forWord : forSent)[i % (it.kind === 'word' ? 3 : forSent.length)](it);
      });
      const w = uniqueWords(its.filter((x) => x.kind === 'word'));
      if (w.length >= 4) ex.unshift(B.match(w.slice(0, 5)));
    }
  }
  return ex.map((e, i) => ({ ...e, n: i }));
}

/** Has this placement run shown where the learner's knowledge ends? True after two misses at one point. */
export function placementOver(results) {
  const u = results.at(-1)?.unit;
  return results.filter((r) => r.unit === u && !r.ok).length >= 2;
}
/** Which unit should a placement run start the learner in? results: [{unit, ok}], points: the units that were tested, in order */
export function placeUnit(results, points) {
  let start = 0;
  for (const u of points) {
    if (results.filter((x) => x.unit === u && x.ok).length < 2) break;
    start = u + 1;
  }
  return start;
}
