// Exercise generation and grading. No DOM access; every exercise is plain JSON so a lesson can be saved and resumed.
import { tokens, strip, senses, LEVELS } from './course.js';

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
  [/\bcan't\b/g, 'can not'], [/n't\b/g, ' not'], [/\b(i)'m\b/g, '$1 am'], [/\b(\w+)'re\b/g, '$1 are'],
  [/\b(\w+)'d\b/g, '$1 would'], [/\b(it|that|he|she|what|where|here|how|there|name)'s\b/g, '$1 is'], [/\b(\w+)'ve\b/g, '$1 have'],
];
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
  if (lang === 'en') for (const [a, b] of CONTRACTIONS) x = x.replace(a, b);
  if (SAME[lang]) x = SAME[lang](x);
  return x.replace(/\s+/g, ' ').trim();
}
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFC');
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

// One slip in one longer word is a typo, unless it makes a different real word or changes the ending (often gender or tense).
function typo(given, want, known) {
  const g = given.split(' '), w = want.split(' ');
  if (g.length !== w.length) return null;
  let slip = null;
  for (let i = 0; i < w.length; i++) {
    if (g[i] === w[i]) continue;
    if (slip || w[i].length < 5 || distance(g[i], w[i]) !== 1 || g[i].slice(-1) !== w[i].slice(-1) || known?.(g[i])) return null;
    slip = w[i];
  }
  return slip;
}

/** Is this normalised word a real word of the course? Used to tell a typo from a different word. */
export function knows(course) {
  const forms = new Set(course.forms().map((k) => fold(norm(k, course.lang))));
  return (t) => forms.has(fold(t));
}

/** Grade a written answer. Returns { ok, note, solution }. */
export function grade(input, answers, lang, { known, roman, typed = true, exact = false } = {}) {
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

  const B = {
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
      return { type: 'type', item: it.id, title: `Write this in ${course.name}`, prompt: it.en[0], plang: 'en', lang, answers: it.kind === 'word' && it.more ? [...it.t, ...twins(it)] : it.t, open: it.more };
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
  });
  return B;
}

/* ---------- lesson plans ---------- */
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
 * mode: lesson | mastery | terminus | grammar | practice | listening | mistakes | skip | placement
 * abilities: { listen, speak }
 */
export function buildLesson(course, { mode, unit = 0, lesson = 0, ids = [], abilities = {}, rnd = Math.random }) {
  const B = makeBuilder(course, rnd);
  const U = course.units[unit];
  const { listen, speak } = abilities;
  const word = (w) => (w.icon ? B.picture(w) : B.meaning(w));
  const hear = (s) => (listen ? B.listen(s) : B.gap(s));
  const fresh = (w) => ({ ...word(w), fresh: true });
  const short = (s) => tokens(s.t[0]).length <= 9;
  let ex;

  if (mode === 'lesson' || mode === 'mastery') {
    const w = U.words.filter((x) => x.lesson === lesson), s = U.sentences.filter((x) => x.lesson === lesson);
    if (mode === 'mastery') {
      ex = U.more ? shuffle([...w.map(B.type), ...s.map((x, i) => (i % 2 ? B.cloze(x) : listen ? B.dictate(x) : B.toTarget(x)))], rnd)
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
      else if (U.level[0] === 'A') ex = [
        fresh(w[0]), fresh(w[1]), B.toEnglish(s[0]), fresh(w[2]), fresh(w[3]), match, B.gap(s[1]), B.toTarget(s[2]),
        B.recall(w[lesson % 4]), hear(s[3]), B.toEnglish(s[4]), B.type(w[(lesson + 1) % 4]), B.gap(s[5]), B.cloze(s[6]), last(s[7]),
      ];
      else ex = [
        fresh(w[0]), fresh(w[1]), fresh(w[2]), fresh(w[3]), B.toEnglish(s[0]), match, B.cloze(s[1]), B.toTarget(s[2]), hear(s[3]),
        B.type(w[lesson % 4]), B.cloze(s[4]), B.toTarget(s[5]), B.recall(w[(lesson + 1) % 4]), listen && short(s[6]) ? B.dictate(s[6]) : B.gap(s[6]), last(s[7]),
      ];
    }
  } else if (mode === 'terminus' || mode === 'skip') {
    const s = shuffle(U.sentences, rnd), w = shuffle(U.words, rnd), write = U.more ? B.cloze : B.type;
    ex = [B.match(uniqueWords(w).slice(0, 5)), B.toEnglish(s[0]), B.toTarget(s[1]), hear(s[2]), B.type(w[0]), B.gap(s[3]), B.toTarget(s[4]),
      B.recall(w[1]), write(s[5]), hear(s[6]), B.toEnglish(s[7]), B.type(w[2]), write(s[8])];
  } else if (mode === 'grammar') {
    const g = U.grammar, like = (x, i) => ({ id: undefined, kind: 'sentence', unit, more: true, t: [x.t], en: [x.en.replace(/\s*\([^)]*\)/g, '')], i });
    ex = [{ type: 'note', title: g.title, text: g.text, examples: g.examples, lang: course.lang },
      ...shuffle([...g.examples.map((x, i) => (i % 2 || course.mono ? B.toTarget : B.toEnglish)(like(x, i))),
        ...g.quiz.map((x) => ({ type: 'choose', title: 'Which one fits?', prompt: x.q.replace('___', '＿＿＿'), plang: course.lang, lang: course.lang, solution: x.a[0], full: x.q.replace('___', x.a[0]),
          options: shuffle(x.a.map((t, i) => ({ t, ok: !i, roman: course.roman(t) || undefined })), rnd) }))], rnd)];
  } else if (mode === 'placement') {
    ex = checkpoints(course).flatMap((u) => {
      const s = pick(course.units[u].sentences.filter((x) => x.en.length && short(x)), 2, rnd), w = pick(course.units[u].words, 1, rnd);
      return [B.recall(w[0]), B.toEnglish(s[0]), B.toTarget(s[1])].slice(0, PER_POINT).map((e) => ({ ...e, unit: u }));
    });
  } else {
    // Words of the long units are also practised inside a sentence of the lesson that taught them.
    const inUse = (it) => pick(course.units[it.unit].sentences.filter((x) => x.lesson === it.lesson), 1, rnd)[0];
    const its = ids.map((i) => course.items.get(i)).filter(Boolean);
    if (mode === 'listening') ex = its.map((it, i) => (it.kind === 'word' && it.more && i % 3 ? inUse(it) : it)).map((it, i) => (it.kind === 'sentence' && i % 2 ? B.listen(it) : B.dictate(it)));
    else {
      const forWord = [B.recall, B.type, B.meaning], forSent = [B.toTarget, B.toEnglish, B.gap, (x) => (x.more ? B.cloze(x) : B.type(x)), ...(listen ? [B.listen] : [])];
      ex = its.map((it, i) => {
        if (it.kind === 'word' && it.more && mode === 'practice' && i % 4 === 3) { const s = inUse(it); return { ...forSent[Math.floor(rnd() * forSent.length)](s), item: it.id }; }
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
