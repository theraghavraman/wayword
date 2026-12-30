// Turns the raw content into a course object for one language.
// Units 0 to 5 are written by hand (content.js and lang/). The rest, up to B2, come from data/<lang>.js (words and sentences,
// see tools/) with a grammar path and longer readings from more/<lang>.js. A course is loaded once, before its first screen.
import { LANGS, UNITS, STORIES, GLOSS, NOTES } from './content.js';
import { SCRIPTS, parseScript } from './scripts.js';

const rows = (s) => s.trim().split('\n').map((r) => r.split(' | ').map((c) => c.trim()));
const alts = (s) => s.split('~').map((x) => x.trim());
export const NAMES = new Set(['maya', 'leo', 'माया', 'लियो', 'مایا', 'لئو', 'مايا', 'ليو', 'لیو', 'מאיה', 'ליאו', '玛雅', '利奥', 'майя', 'лео', 'μάγια', 'λέο', 'maia']);
// Invisible break between Chinese words: they stay separate for hints and tiles but look joined on screen.
const JOIN = '\u200b';

export const strip = (t) => t.replace(/^[\s¿¡"“«(（—–…·]+|[\s.,?!।:;"”»)）،؛؟۔。，？！、：；…—–·]+$/g, '');
// French puts a space before ? and !, which must not become its own token.
export const tokens = (s) => s.replace(/\s+([?!])/g, '$1').split(/[\s\u200b]+/).map(strip).filter(Boolean);

const ARTICLE = { es: /^(el|la|los|las)\s+/i, fr: /^(le\s+|la\s+|les\s+|l')/i, de: /^(der|die|das)\s+/i, el: /^(ο|η|το|οι|τα)\s+/i };

// Letter by letter fallback for accepted answers that have no entry in the hint list.
const LETTERS = {
  ru: 'а=a б=b в=v г=g д=d е=e ё=yo ж=zh з=z и=i й=y к=k л=l м=m н=n о=o п=p р=r с=s т=t у=u ф=f х=kh ц=ts ч=ch ш=sh щ=shch ъ= ы=y ь= э=e ю=yu я=ya',
  el: 'α=a β=v γ=g δ=d ε=e ζ=z η=i θ=th ι=i κ=k λ=l μ=m ν=n ξ=x ο=o π=p ρ=r σ=s ς=s τ=t υ=y φ=f χ=ch ψ=ps ω=o',
};
for (const l of Object.keys(LETTERS)) LETTERS[l] = new Map(LETTERS[l].split(' ').map((x) => x.split('=')));
// Digits of the other scripts, for the pronunciation line.
const digits = (t) => t.replace(/[०-९٠-٩۰-۹]/g, (d) => { const n = d.charCodeAt(0); return n < 0x966 ? n & 15 : n - 0x966; });
const spell = (t, lang) => (LETTERS[lang] ? [...(lang === 'el' ? t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ου/g, 'ou') : t.toLowerCase())].map((c) => LETTERS[lang].get(c) ?? c).join('') : t);

function parseGloss(lang, text) {
  const g = new Map();
  for (const e of text.split(';')) {
    const p = e.split('=');
    if (LANGS[lang].roman) g.set(p[0], { roman: p[1].replaceAll(JOIN, ' '), en: p[2].replaceAll(JOIN, ' ') });
    else g.set(p[0].toLowerCase(), { en: p[1] });
  }
  return g;
}

export const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const TONES = ['rasp', 'teal', 'cobalt', 'orange', 'plum', 'olive'], SCENES = ['station', 'cafe', 'town', 'home', 'market', 'beach'];
// Sizes of one unit in data/<lang>.js: a lesson has four new words and plays eight sentences. It may own fewer (the engine then
// adds some from earlier lessons, as review) or more (the spare ones come up when it is played again).
export const SIZE = { words: 40, plays: 8, lessons: 10 };
// Raised when words or sentences move to another place, so that saved progress can follow (see moved, and moveProgress in progress.js).
export const EDITION = 2;

const cache = {};
/** The course that is loaded, or undefined. */
export const getCourse = (lang) => cache[lang];
export async function loadCourse(lang) {
  if (cache[lang]) return cache[lang];
  const [data, more, read] = await Promise.all([import(`./data/${lang}.js`), import(`./more/${lang}.js`), import('./more/readings.js')]);
  const c = build(lang, data.default, more.default, read.READINGS);
  for (const k of Object.keys(cache)) delete cache[k]; // a course is large, so only the current one is kept
  return (cache[lang] = c);
}

/** Meanings of a word without the small words around them, to find words that mean the same: "to go, leave" gives go and leave. */
export const senses = (it) => (it.senses ??= it.en.flatMap((x) => x.split(', ')).map((x) => x.toLowerCase().replace(/^(to|the|an?|i am|i) (?=.)/, '')));

function build(lang, data, more, READINGS) {
  const L = LANGS[lang];
  const latin = /[A-Za-z"]/;
  const own = (s) => (L.joined ? s.replace(/(.) +(?=(.))/g, (m, a, z) => (latin.test(a) && latin.test(z) ? m : a + JOIN)).trim() : lang === 'fa' ? s.replace(/(?<!_)_(?!_)/g, '\u200c') : s); // ___ is a gap, _ a hidden join
  const gloss = parseGloss(lang, L.pack ? own(L.pack.gloss) : GLOSS[lang]);
  const items = new Map();
  const english = (s) => alts(s.replaceAll('{L}', L.name)).map((x) => (L.articles || L.mono ? x : x.replace(/^the /, '')));
  const pack = (kind, ui, i) => L.pack[kind][ui].trim().split('\n')[i];

  // en: what it means. t: the accepted ways to say it, the first being the one that is taught.
  const make = (id, kind, unit, lesson, cols, icon) => {
    const row = L.pack && pack(kind === 'word' ? 'words' : 'sentences', unit, +id.split('-')[1]);
    const [t, en] = L.mono ? row.split(' | ') : [row ? own(row) : cols[L.col], cols[0]];
    const it = { id, kind, unit, lesson, icon, en: english(en), t: alts(t) };
    items.set(id, it);
    return it;
  };

  const units = UNITS.map((u, ui) => {
    const words = rows(u.words).map((c, i) => {
      const m = c[0].match(/^(.*?)\s*@(\w+)$/);
      return make(`w${ui}-${i}`, 'word', ui, Math.floor(i / 3), [m ? m[1] : c[0], ...c.slice(1)], m?.[2]);
    });
    const sentences = rows(u.sentences).map((c, i) => make(`s${ui}-${i}`, 'sentence', ui, Math.floor(i / 3), c));
    const story = STORIES[ui] && {
      title: STORIES[ui].title,
      questions: STORIES[ui].questions,
      lines: rows(STORIES[ui].lines).map((c, i) => ({ who: c[0], en: L.mono ? '' : c[1], t: L.mono ? c[1] : L.pack ? own(L.pack.stories[ui][i]) : c[L.col + 1] })),
    };
    const stop = (k, type, title, extra) => ({ id: `${ui}-${k}`, unit: ui, type, title, ...extra });
    const stops = [
      stop('L0', 'lesson', u.lessons[0], { lesson: 0 }),
      stop('L1', 'lesson', u.lessons[1], { lesson: 1 }),
      stop('P', 'parcel', 'Lost property'),
      stop('L2', 'lesson', u.lessons[2], { lesson: 2 }),
      ...(story ? [stop('S', 'story', story.title)] : []),
      stop('L3', 'lesson', u.lessons[3], { lesson: 3 }),
      stop('C', 'terminus', `${u.title} terminus`),
    ];
    return { id: ui, level: 'A1', title: u.title, scene: u.scene, color: u.color, words, sentences, story, stops, notes: (L.pack?.notes || NOTES[lang])[ui] };
  });

  // Word-list entries double as hints for their bare form (without the article).
  for (const u of units) for (const w of u.words) {
    for (const t of w.t) {
      const bare = (ARTICLE[lang] ? t.replace(ARTICLE[lang], '') : t).toLowerCase();
      for (const k of [bare, t.toLowerCase()]) if (tokens(k).length === 1 && !gloss.has(k)) gloss.set(k, { en: L.mono ? w.en[0] : w.en[0].replace(/^the /, '') });
    }
  }

  /* ---------- the long part of the course ---------- */
  const lines = data.split('\n'), first = units.length, count = +lines[0];
  // Words that keep their capital letter at the start of a sentence, in the language itself and in English.
  const caps = { [lang]: new Set(lines[1].split(' ')), en: new Set(lines[2].split(' ')) };
  const said = new Map(); // how a taught word sounds, in Roman letters
  let at = 3;
  for (let k = 0; k < count; k++) {
    const ui = first + k, [level, title, own_] = lines[at++].slice(1).split('|'), sizes = own_ ? own_.split(',').map(Number) : Array(SIZE.lessons).fill(SIZE.plays);
    const row = (kind, i, lesson) => {
      const c = lines[at++].split('|'), word = kind === 'word';
      const it = { id: `${kind[0]}${ui}-${i}`, kind, unit: ui, lesson, more: true, en: word ? [c[2], ...(c[3] ? c[3].split('~') : [])] : c[1] ? c[1].split('~') : [], t: [L.joined && !word ? own(c[0]) : c[0]] };
      if (word && c[1]) said.set(c[0], c[1]);
      items.set(it.id, it);
      return it;
    };
    const words = Array.from({ length: SIZE.words }, (_, i) => row('word', i, Math.floor((i * SIZE.lessons) / SIZE.words)));
    let nth = 0; const sentences = sizes.flatMap((n, l) => Array.from({ length: n }, () => row('sentence', nth++, l)));
    units.push({ id: ui, level, title, more: true, scene: SCENES[(k * 5 + 1) % 6], color: TONES[ui % 6], words, sentences, story: null, grammar: null, notes: [] });
  }
  // Words that changed places since the first edition, old id to new id.
  const moved = new Map(lines[at]?.[0] === '@' ? lines[at++].slice(1).split(' ').map((x) => x.split('>')) : []);
  const hintLines = lines.slice(at);

  // Grammar topics and readings are spread evenly over the units of their level.
  const spread = (list, put) => { for (const lv of LEVELS) {
    const here = units.filter((u) => u.more && u.level === lv), mine = list.filter((x) => x.level === lv);
    mine.forEach((x, i) => put(here[Math.floor(((i + 0.5) * here.length) / mine.length)], x));
  } };
  spread(parseGrammar(more.grammar, own), (u, g) => { u.grammar = g; u.notes = [g.text]; });
  spread(READINGS.map((r, i) => ({ ...r, i })), (u, r) => {
    const mine = r.i in more.readings ? more.readings[r.i].trim().split('\n') : null;
    u.story = {
      title: r.title,
      lines: rows(r.lines).map(([who, en], i) => ({ who, en: mine ? en : '', t: mine ? own(mine[i]) : en })),
      questions: rows(r.questions).map(([after, q, ...a]) => ({ after: +after, q, a })),
    };
  });
  for (const u of units) if (u.more) {
    const stop = (k, type, title, extra) => ({ id: `${u.id}-${k}`, unit: u.id, type, title, ...extra });
    const short = (w) => (L.mono ? w.t[0] : w.en[0].split(', ')[0].replace(/^(to|the|I) (?=.)/, ''));
    const lesson = (n) => stop(`L${n}`, 'lesson', u.words.filter((w) => w.lesson === n).slice(0, 3).map(short).join(', '), { lesson: n });
    u.stops = [lesson(0), lesson(1), lesson(2), ...(u.grammar ? [stop('G', 'grammar', u.grammar.title)] : []), lesson(3), lesson(4), stop('P', 'parcel', 'Lost property'),
      lesson(5), lesson(6), ...(u.story ? [stop('S', 'story', u.story.title)] : []), lesson(7), lesson(8), lesson(9), stop('C', 'terminus', 'Unit terminus')];
  }

  /* ---------- hints ---------- */
  let hints = null;
  const loadHints = () => {
    hints = new Map();
    for (const h of hintLines) { const p = h.split('='); hints.set(p[0], L.roman && p.length > 2 ? { roman: p[1], en: p[2] } : { en: p[1] }); }
    for (const u of units) if (u.more) for (const w of u.words) { // a taught word that no sentence uses still explains itself
      const bare = ARTICLE[lang] ? w.t[0].replace(ARTICLE[lang], '') : w.t[0];
      for (const k of [bare, bare.toLowerCase()]) if (!hints.has(k)) hints.set(k, { en: w.en[0].replace(/^the /, ''), roman: said.get(w.t[0]) });
    }
    return hints;
  };
  // start: the word opens a sentence, so its capital letter says nothing.
  const lookup = (tok, start = false) => {
    const word = strip(tok), k = word.toLowerCase(), more_ = hints || loadHints();
    if (NAMES.has(k)) return { en: 'a name', roman: gloss.get(k)?.roman };
    const exact = word === k ? null : more_.get(word);
    if (exact && (!start || /a name\)?$/.test(exact.en) || !(gloss.has(k) || more_.has(k)))) return exact;
    const own_ = gloss.get(k), long = more_.get(k);
    return own_ && L.roman && !own_.roman && long?.roman ? { en: own_.en, roman: long.roman } : own_ || long || exact || null;
  };
  const isName = (tok) => NAMES.has(tok.toLowerCase()) || /a name\)?$/.test(lookup(tok)?.en || '');
  const roman = (s) => (L.roman ? said.get(s) || tokens(s).map((t, i) => { const r = lookup(t)?.roman?.split(', '); return r ? r[i ? r.length - 1 : 0] : spell(digits(t), lang); }).join(' ') : ''); // "main, mein": the first reading opens a sentence, the last one is for the middle
  // The written forms of each dictionary word: the hint of "quiero" ends in "(querer)".
  let family = null;
  const formsOf = (it) => {
    if (!family) {
      family = new Map();
      for (const [k, h] of [...(hints || loadHints()), ...gloss]) { const base = h.en?.match(/\(([^()]+)\)$/)?.[1].toLowerCase(); if (base) family.set(base, [...(family.get(base) || []), k]); }
    }
    return [...new Set(it.t.flatMap((t) => { const bare = (ARTICLE[lang] ? t.replace(ARTICLE[lang], '') : t).toLowerCase(); return [bare, ...(family.get(bare) || [])]; }))];
  };
  // The letters of the script, taught on a line of their own (see scripts.js).
  const abc = SCRIPTS[lang] ? parseScript(SCRIPTS[lang], units, roman) : null;
  // Every written form the course knows. Used to tell a typing slip from a different word.
  const forms = () => [...new Set([...gloss.keys(), ...(hints || loadHints()).keys()])];

  return { ...L, pack: undefined, lang, sep: L.joined ? JOIN : ' ', units, items, gloss, lookup, isName, caps, forms, formsOf, moved, abc, roman, stops: units.flatMap((u) => u.stops), byStop: new Map([...(abc?.stops || []), ...units.flatMap((u) => u.stops)].map((s) => [s.id, s])) };
}

// "# level | title", an explanation, "- example | English" and "? sentence with ___ | right | wrong | wrong".
function parseGrammar(text, own) {
  return text.trim().split(/^# /m).filter(Boolean).map((block) => {
    const [head, ...rest] = block.trim().split('\n'), [level, title] = head.split(' | ');
    const of = (mark) => rest.filter((r) => r.startsWith(mark)).map((r) => r.slice(2).split(' | ').map((x) => x.trim()));
    return {
      level, title, text: rest.filter((r) => !/^[-?] /.test(r)).join(' '),
      examples: of('- ').map(([t, en]) => ({ t: own(t), en })),
      quiz: of('? ').map(([q, ...a]) => ({ q: own(q), a: a.map(own) })),
    };
  });
}
