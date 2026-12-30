// The lesson player: runs a list of exercises, grades answers and shows the finish screen.
import { S, save, saveLesson, savedLesson } from './store.js';
import * as P from './progress.js';
import { asTiles, buildLesson, checkpoints, compare, grade, judgeOwn, knows, norm, placementOver, placeUnit, shuffle, uniqueWords } from './engine.js';
import { pad, judgeTrace } from './trace.js';
import { EDITION } from './course.js';
import { say, hush, canHear, canSpeak, listenOnce, sfx, native } from './audio.js';
import { icon, picture, snail, sticker, scene } from './art.js';
import { $, esc, course, hinted, hideHint, toast, ask, plural } from './ui.js';

let L = null, root = null, leave = () => {}, timer = null;
export const active = () => !!L;
const NO_TICKETS = ['practice', 'mistakes', 'listening', 'placement', 'story', 'rush', 'grammar', 'letters', 'writing'];
const cost = () => !S.relaxed && !NO_TICKETS.includes(L.mode) && L.mode !== 'skip';
const abilities = () => ({ listen: S.listening && canHear(course().tts), speak: S.speaking && !course().quiet && canSpeak(course().tts, S.online) });
const spoken = (e) => e.lang === course().lang; // the answer is in the language being learned
const beep = (k) => { if (S.sound) sfx[k](); };
const NAMES = { lesson: '', mastery: 'Mastery run: no hints', terminus: 'Terminus test', practice: 'Review', mistakes: 'Mistakes', listening: 'Listening', skip: 'Skip ahead: 3 misses allowed', placement: 'Finding your stop', grammar: 'Grammar', letters: 'Letters', writing: 'Writing' };

export function start(el, opts, onLeave) {
  root = el; leave = onLeave;
  L = { mode: opts.mode, stop: opts.stop || null, unit: opts.unit || 0, lang: S.lang, edition: EDITION, at: 0, right: 0, wrong: 0, combo: 0, best: 0, began: Date.now(), results: [], state: 'ask', ans: null };
  if (opts.mode === 'story') { L.line = 0; L.asked = []; drawStory(); return; }
  if (opts.mode === 'rush') return startRush();
  L.queue = buildLesson(course(), { ...opts, again: !!opts.stop && P.isDone(P.courseOf(S), opts.stop), abilities: abilities() });
  L.total = L.queue.length;
  begin();
}
export function resume(el, saved, onLeave) { root = el; leave = onLeave; L = { ...saved, state: 'ask', ans: null, began: Date.now() - (saved.spent || 0) }; begin(); }

const ex = () => L.queue[L.at];
function begin() {
  if (!ex()) return complete();
  const told = ['note', 'letters'].includes(ex().type);
  L.state = told ? 'told' : 'ask'; L.ans = ex().type === 'build' ? [] : null; L.tried = false; L.pad = null; L.pick = null; L.solved = []; L.fumbled = []; L.slips = 0;
  keepPlace();
  draw();
  const e = ex();
  if (e.say && (e.audio || e.fresh || e.type === 'speak' || e.plang === course().lang) && S.listening && canHear(course().tts)) say(e.say, course().tts);
}
// Only a stop on the line can be picked up again. Practice must not take the place of a lesson that is waiting there.
const keepPlace = () => { if (L.stop) saveLesson({ ...L, spent: Date.now() - L.began }); };
const dropPlace = () => { const l = L.stop && savedLesson(); if (l && l.stop === L.stop && l.lang === L.lang) saveLesson(null); };
export function quit() { hush(); clearInterval(timer); hideHint(); L = null; root.removeAttribute('data-line'); leave(); }

/* ---------- drawing ---------- */
const speaker = () => (canHear(course().tts) ? `<button class="round big" data-act="say" aria-label="Play">${icon('sound', 28)}</button><button class="round" data-act="slow" aria-label="Play slowly">${icon('slow')}</button>` : '');
const roman = (r) => (r && S.roman ? `<small>${esc(r)}</small>` : '');

const accents = (l) => { const keys = { es: 'áéíóúñ¿¡', fr: 'àâçéèêëîïôùûœ', de: 'äöüß' }[l]; return keys ? `<div class="keys">${[...keys].map((k) => `<button data-act="key" data-k="${k}">${k}</button>`).join('')}</div>` : ''; };
// How a letter looks at the start, in the middle and at the end of a word: an invisible joiner stands in for its neighbours.
const shapes = (g) => (/[\u0600-\u06ff]/.test(g) ? [`${g}\u200d`, `\u200d${g}\u200d`, `\u200d${g}`].map((x) => `<i>${x}</i>`).join('') : '');

function body(e) {
  const c = course(), l = e.lang;
  if (e.type === 'note') return `<p class="rule">${esc(e.text)}</p><ul class="samples">${e.examples.map((x) => `<li>${canHear(c.tts) ? `<button class="round" data-act="say" data-text="${esc(x.t)}" aria-label="Play">${icon('sound')}</button>` : ''}<div><p>${hinted(x.t, c.lang)}${roman(c.roman(x.t))}</p><span>${esc(x.en)}</span></div></li>`).join('')}</ul>`;
  if (e.type === 'letters') return `${e.text ? `<p class="rule">${esc(e.text)}</p>` : ''}<ul class="glyphs">${e.letters.map((x) => `<li><button data-act="say" data-text="${esc(x.show.split(' ').at(-1))}" ${canHear(c.tts) ? '' : 'disabled'} aria-label="${esc(x.sound)}"><b lang="${l}">${esc(x.show)}</b>${canHear(c.tts) ? icon('sound', 18) : ''}</button><div><strong>${esc(x.sound)}</strong>${c.rtl && x.show.length === 1 ? `<span class="shapes" lang="${l}" aria-label="Its shapes inside a word">${shapes(x.show)}</span>` : ''}<p>${esc(x.tip)}</p></div></li>`).join('')}</ul>`;
  if (e.type === 'trace') return `<div class="trace"><canvas data-pad lang="${l}" width="600" height="600" role="img" aria-label="The letter ${esc(e.roman)} to trace"></canvas><p class="soft" data-heard role="status">Follow the grey shape. It does not have to be neat.</p></div>`;
  if (e.type === 'own') return `<textarea id="answer" rows="3" lang="${l}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your sentence" placeholder="Anything true, funny or useful, in ${c.name}"></textarea>${accents(l)}<p class="soft" data-heard role="status">At least three words. Any form of the word will do.</p>`;
  if (e.type === 'picture') return `<div class="cards">${e.options.map((o, i) => `<button class="card" data-act="opt" data-i="${i}" aria-pressed="false"><kbd>${i + 1}</kbd>${picture(o.icon)}<span lang="${l}">${esc(o.t)}</span>${roman(o.roman)}</button>`).join('')}</div>`;
  if (e.type === 'choose' || e.type === 'gap') {
    const opts = `<div class="opts ${e.big === 'answer' ? 'big' : ''}">${e.options.map((o, i) => `<button class="opt" data-act="opt" data-i="${i}" aria-pressed="false"><kbd>${i + 1}</kbd><span lang="${l}">${esc(o.t)}</span>${roman(o.roman)}</button>`).join('')}</div>`;
    if (e.type === 'choose') return opts;
    const line = e.parts.map((p, i) => (i === e.at ? `<b class="blank" data-blank>${esc(p.replace(e.options.find((o) => o.ok).t, '\u2007\u2007\u2007\u2007\u2007'))}</b>` : hinted(p, c.lang))).join(c.sep);
    return `<p class="line" lang="${l}">${line}</p>${opts}`;
  }
  if (e.type === 'build') return `${e.glue ? `<p class="spelt" lang="${l}" data-spelt aria-live="polite"></p>` : ''}<div class="rail" lang="${l}" data-rail aria-label="Your answer"></div><div class="tags" lang="${l}" data-tags>${e.tiles.map((t, i) => `<button class="tag" lang="${l}" data-act="tile" data-i="${i}">${esc(t)}${spoken(e) && !e.glue ? roman(c.roman(t)) : ''}</button>`).join('')}</div>`;
  if (e.type === 'type') {
    const own = spoken(e);
    return `<textarea id="answer" rows="2" lang="${l}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your answer" placeholder="Type in ${!own ? 'English' : c.letters ? `${c.letters} or Roman letters` : c.name}"></textarea>${accents(l)}${e.write ? '<div class="near" data-heard role="status"></div><button class="link" data-act="tiles">Use word tiles instead</button>' : ''}`;
  }
  if (e.type === 'match') return `<div class="match ${c.mono ? 'wordy' : ''}"><div>${e.left.map((id) => `<button class="opt" data-act="pair" data-side="a" data-id="${id}">${esc(e.pairs.find((p) => p.id === id).a)}</button>`).join('')}</div><div>${e.right.map((id) => { const p = e.pairs.find((x) => x.id === id); return `<button class="opt" lang="${c.lang}" data-act="pair" data-side="b" data-id="${id}"><span>${esc(p.b)}</span>${roman(p.roman)}</button>`; }).join('')}</div></div>`;
  if (e.type === 'speak') return `<div class="mic"><button class="btn wide" data-act="mic">${icon('mic')} Tap and speak</button><p class="soft" data-heard>Your ${native ? 'phone' : 'browser'} turns your speech into text to check it.</p></div>`;
  return '';
}
// The meaning of a new word is one tap away, for the whole expression at once.
const newWord = (e, c) => { const w = c.items.get(e.item); return `<button type="button" class="hint" data-act="hint" data-en="${esc(w.en[0])}" data-roman="${esc(c.roman(w.t[0]))}">${esc(e.prompt)}</button>`; };
function draw() {
  const e = ex(), c = course(), hard = L.mode === 'mastery';
  hideHint();
  const pct = Math.round((L.done || 0) / L.total * 100);
  const prompt = e.audio ? `<div class="bubble audio">${speaker()}</div>`
    : e.type === 'own' ? `<div class="bubble"><p lang="${c.lang}"><b>${esc(e.word)}</b>${roman(e.roman)}<small lang="en">${esc(e.en)}</small></p></div>`
    : e.big === 'ask' ? `<div class="bubble">${canHear(c.tts) ? `<button class="round" data-act="say" aria-label="Play">${icon('sound')}</button>` : ''}<p class="glyph" lang="${e.pl}">${esc(e.prompt)}</p></div>`
    : e.type === 'trace' ? `<div class="bubble">${canHear(c.tts) ? `<button class="round" data-act="say" aria-label="Play">${icon('sound')}</button>` : ''}<p><b>${esc(e.roman)}</b></p></div>`
    : e.prompt ? `<div class="bubble">${e.say && !e.glue ? `<button class="round" data-act="say" aria-label="Play">${icon('sound')}</button>` : ''}<p lang="${e.plang}">${hard || (e.item?.[0] === 'w' && !e.fresh) ? esc(e.prompt) : e.fresh && e.plang === c.lang ? newWord(e, c) : hinted(e.prompt, e.plang)}${e.plang === c.lang ? roman(c.roman(e.prompt)) : ''}${e.clue ? `<small class="clue"${e.clang ? ` lang="${e.clang}"` : ''}>${e.clang && !hard ? hinted(e.clue, e.clang) : esc(e.clue)}</small>${e.clang ? roman(c.roman(e.clue.split(c.sep).map((t) => (/[_＿]/.test(t) ? '___' : t)).join(c.sep))) : ''}` : ''}</p></div>`
      : e.gloss && e.type === 'gap' ? `<div class="bubble"><p>${esc(e.gloss)}</p></div>` : '';
  root.innerHTML = `<div class="play" data-type="${e.type}">
    <header><button class="round" data-act="quit" aria-label="Leave lesson">${icon('x')}</button>
      <div class="track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Lesson progress"><i style="width:${pct}%"></i><span style="left:${pct}%">${snail({ hat: S.hat })}</span></div>
      ${cost() ? `<span class="pill" title="Tickets left">${icon('ticket', 20)}<b>${S.tickets.n}</b></span>` : L.mode === 'skip' ? `<span class="pill" title="Misses left">${icon('flag', 20)}<b>${3 - L.wrong}</b></span>` : ''}</header>
    <main><p class="kind">${e.again ? 'Once more' : e.fresh ? 'New word' : NAMES[L.mode]}${L.combo >= 3 ? `<span>${L.combo} in a row</span>` : ''}</p>
      <h1 tabindex="-1">${esc(e.title)}</h1>
      ${prompt ? `<div class="ask">${snail({ hat: S.hat, stickers: S.stickers })}${prompt}</div>` : ''}${body(e)}</main>
    <footer data-foot>${foot()}</footer></div>`;
  if (e.type === 'trace') L.pad = pad($('[data-pad]', root), e.glyph, () => ready(true));
  scrollTo(0, 0);
  const t = $('#answer', root); if (t && matchMedia('(pointer:fine)').matches) t.focus(); else $('h1', root).focus({ preventScroll: true });
}
function foot(r) {
  const e = ex();
  if (e.type === 'note') return '<div class="bar"><span class="soft">Tap any word for its meaning</span><button class="btn" data-act="next">Practise it</button></div>';
  if (e.type === 'letters') return `<div class="bar"><span class="soft">${canHear(course().tts) ? 'Tap a letter to hear it' : ''}</span><button class="btn" data-act="next">Got it</button></div>`;
  if (!r) {
    const skip = e.type === 'trace' ? '<button class="btn ghost" data-act="skip">Skip</button><button class="btn ghost" data-act="wipe">Clear</button>' : e.type === 'own' ? '<button class="btn ghost" data-act="skip">Skip</button>' : e.type === 'speak' ? '<button class="btn ghost" data-act="skip">Can\'t speak now</button>' : e.audio ? '<button class="btn ghost" data-act="skip">Can\'t listen now</button>' : ['match'].includes(e.type) ? '' : '<button class="btn ghost" data-act="giveup">Show me</button>';
    return `<div class="bar">${skip}${['match', 'speak'].includes(e.type) ? '' : '<button class="btn" data-act="check" disabled>Check</button>'}</div>`;
  }
  if (e.type === 'own') return ownFoot(e, r);
  const say2 = r.ok ? ['On track', 'Good going', 'Right line', 'Smooth ride'][L.right % 4] : 'Wrong platform';
  const more = r.ok ? (r.note ? `${r.note}: <b lang="${e.lang}">${esc(r.solution)}</b>` : e.gloss && e.type !== 'gap' ? esc(e.gloss) : '') : `Answer: <b lang="${e.lang}">${esc(e.full || r.solution)}</b>${e.gloss ? `<br>${esc(e.gloss)}` : ''}`;
  return `<div class="bar" role="status"><div class="say">${icon(r.ok ? 'check' : 'swap', 30)}<div><strong>${say2}</strong>${more ? `<p>${more}</p>` : ''}</div></div>${!r.ok && e.open && !r.gave ? '<button class="btn ghost" data-act="mine">Mine means the same</button>' : ''}<button class="btn inv" data-act="next">Continue</button></div>`;
}
// Our examples stand beside the learner's sentence, because a program cannot tell whether its grammar is right.
function ownFoot(e, r) {
  const c = course();
  return `<div class="bar" role="status"><div class="say">${icon('check', 30)}<div><strong>That is your sentence</strong><p>${r.unknown?.length ? `Not in this course, so check the spelling: <b lang="${e.lang}">${esc(r.unknown.slice(0, 4).join(', '))}</b>. ` : ''}Wayword cannot check your grammar${e.models.length ? '. Compare it with:' : '.'}</p>${e.models.map((m) => `<p lang="${e.lang}"><b>${esc(m.t)}</b>${roman(c.roman(m.t))}<small lang="en">${esc(m.en)}</small></p>`).join('')}</div></div><button class="btn inv" data-act="next">Keep it</button></div>`;
}
const moveTrack = () => { const pct = Math.round((L.done || 0) / L.total * 100); $('.track i', root).style.width = $('.track span', root).style.left = `${pct}%`; $('.track', root).setAttribute('aria-valuenow', pct); };
const ready = (on) => { const b = $('[data-act=check]', root); if (b) b.disabled = !on; };

/* ---------- answering ---------- */
function check() {
  const e = ex(), c = course(); let r;
  if (e.type === 'trace') return checkTrace();
  if (e.type === 'own') {
    const text = $('#answer', root).value.trim(); r = judgeOwn(text, e, c);
    if (!r.ok) { $('[data-heard]', root).textContent = r.why; return; }
    $('[data-heard]', root).textContent = '';
    const mine = P.courseOf(S); mine.own = [{ w: e.item, t: text.slice(0, 300), at: Date.now() }, ...mine.own.filter((x) => x.t !== text)].slice(0, 100);
    return settle({ ...r, solution: text });
  }
  if (e.type === 'type' || e.type === 'build') {
    const text = e.type === 'type' ? $('#answer', root).value : L.ans.map((i) => e.tiles[i]).join(e.glue ? '' : ' ');
    r = grade(text, e.answers, e.lang, { known: spoken(e) ? (c.known ??= knows(c)) : (c.knownEn ??= knows(c, 'en')), roman: c.roman, typed: e.type === 'type', exact: e.audio, free: e.write });
    if (!r.ok && e.write && !L.tried) return nearly(text);
  } else { const o = e.options[L.ans]; r = { ok: !!o?.ok, solution: e.solution }; }
  settle(r);
}
// The first miss on a freely written sentence costs nothing: it shows which words fit, and the learner tries again.
function nearly(text) {
  const e = ex(), c = course(), near = compare(text, e.answers, e.lang, { roman: c.roman, joined: c.joined }); L.tried = true;
  const all = near.words.every((w) => w.ok);
  $('[data-heard]', root).innerHTML = `<p lang="${e.lang}">${near.words.map((w) => `<span class="${w.ok ? 'fits' : 'off'}">${esc(w.t)}</span>`).join(c.joined && !/[a-z]/i.test(text) ? '' : ' ')}</p><p class="soft">${near.hit ? `${all ? 'These words are right, but something is missing' : `${near.hit} of ${near.of} words fit`}. ` : 'Not yet. '}Try once more, or check it if you think it is right.</p>`;
  beep('bad'); $('#answer', root).focus();
}
function checkTrace() {
  const { cover, stray } = judgeTrace(L.pad), good = cover > 0.6 && stray < 0.45;
  if (good || ++L.slips >= 3) return settle({ ok: true, solution: ex().glyph });
  $('[data-heard]', root).textContent = cover <= 0.6 ? 'Part of the letter is still grey. Go over the rest.' : 'A little too far outside. Clear it and try again.';
  ready(false);
}
function settle(r, free = false) {
  const e = ex(), c = P.courseOf(S), now = Date.now();
  if (L.state !== 'ask') return; L.state = 'told'; hush(); hideHint();
  L.before = { item: e.item && c.items[e.item] ? { ...c.items[e.item] } : null, mistakes: c.mistakes, turned: c.turned, combo: L.combo, tickets: { ...S.tickets } };
  if (r.ok) { L.right++; L.combo++; L.best = Math.max(L.best, L.combo); L.done = (L.done || 0) + 1; }
  else { L.wrong++; L.combo = 0; if (cost()) P.loseTicket(S, now); }
  L.results.push({ unit: e.unit, ok: r.ok });
  if (!free && e.item && L.mode !== 'placement') track(c, e.item, r.ok, now);
  if (r.ok && L.mode === 'mistakes') P.fixed(c, e.item, now);
  if (!r.ok && !['placement', 'skip'].includes(L.mode)) L.queue.push({ ...e, again: true, fresh: false });
  if (!r.ok && ['placement', 'skip'].includes(L.mode)) L.done = (L.done || 0) + 1;
  save(); beep(r.ok ? 'good' : 'bad'); if (!r.ok) navigator.vibrate?.(60);
  const p = $('.play', root); p.dataset.result = r.ok ? 'ok' : 'no';
  $('[data-foot]', root).innerHTML = foot(r);
  root.querySelectorAll('main button:not(.hint):not([data-act=say]):not([data-act=slow]), textarea').forEach((b) => { b.disabled = true; });
  if (e.options) root.querySelectorAll('[data-act=opt]').forEach((b, i) => { if (e.options[i].ok) b.classList.add('ok'); else if (i === L.ans) b.classList.add('no'); });
  const bl = $('[data-blank]', root); if (bl) bl.textContent = e.parts[e.at];
  $('.ask .snail', root)?.replaceWith(document.createRange().createContextualFragment(snail({ mood: r.ok ? 'cheer' : 'sad', hat: S.hat, stickers: S.stickers, cls: 'hop' })));
  moveTrack();
  const n = $('.pill b', root); if (n) n.textContent = L.mode === 'skip' ? Math.max(0, 3 - L.wrong) : S.tickets.n;
  if (r.ok && e.type !== 'own' && e.type !== 'trace' && e.say && spoken(e) && S.listening && !e.audio) say(e.say, course().tts); else if (spoken(e) && e.answers && !e.audio && S.listening && canHear(course().tts)) say(r.solution, course().tts);
  $('[data-act=next]', root).focus();
}
// Words carry the review schedule. Sentences of the long units are remembered only when they went wrong.
const track = (c, id, ok, now) => { if (id[0] === 's' && course().items.get(id)?.more) { if (!ok) P.miss(c, id, now); } else P.record(c, id, ok, now); };
/** The learner says their answer means the same: volunteers wrote these sentences, and there is often more than one good translation. */
function takeBack() {
  const e = ex(), c = P.courseOf(S), was = L.before; if (L.state !== 'told' || !was) return;
  L.before = null; L.wrong--; L.right++; L.combo = was.combo + 1; L.best = Math.max(L.best, L.combo); L.results.at(-1).ok = true;
  if (cost()) S.tickets = was.tickets;
  c.mistakes = was.mistakes; c.turned = was.turned; if (L.mode === 'mistakes') P.fixed(c, e.item);
  if (e.item && L.mode !== 'placement') { if (was.item) c.items[e.item] = was.item; else delete c.items[e.item]; track(c, e.item, true, Date.now()); }
  if (!['placement', 'skip'].includes(L.mode)) { L.queue.pop(); L.done = (L.done || 0) + 1; }
  save(); beep('good');
  $('.play', root).dataset.result = 'ok'; $('[data-foot]', root).innerHTML = foot({ ok: true, note: 'Another way to say it', solution: e.answers[0] });
  moveTrack();
  const n = $('.pill b', root); if (n) n.textContent = L.mode === 'skip' ? 3 - L.wrong : S.tickets.n;
  $('[data-act=next]', root).focus();
}
async function next() {
  if (L.state !== 'told') return;
  if (['note', 'letters'].includes(ex().type)) L.done = (L.done || 0) + 1;
  hush(); hideHint(); L.at++;
  if (L.mode === 'skip' && L.wrong >= 3) return failSkip();
  if (L.mode === 'placement' && placementOver(L.results)) return complete();
  if (cost() && S.tickets.n === 0 && ex()) return outOfTickets();
  begin();
}
async function outOfTickets() {
  const mins = Math.ceil(P.nextTicketIn(S, Date.now()) / 60000);
  const a = await ask(`${snail({ mood: 'sad', hat: S.hat })}<h2>Out of tickets</h2><p>Each mistake punches one. The next arrives in ${Math.floor(mins / 60)} h ${mins % 60} min.</p>`, [
    { label: `Refill for ${P.REFILL_COST} stamps (you have ${S.stamps})`, act: 'buy', off: S.stamps < P.REFILL_COST },
    { label: 'Turn on relaxed mode: no tickets', act: 'relax', kind: 'ghost' }, { label: 'End lesson', act: 'end', kind: 'ghost' }]);
  if (a === 'buy') { P.buy(S, 'tickets', Date.now()); save(); begin(); }
  else if (a === 'relax') { S.relaxed = true; save(); toast('Relaxed mode is on. Change it in Options.'); begin(); }
  else { if (a === 'end') dropPlace(); else keepPlace(); quit(); } // closing the question is not the same as giving up the lesson
}
async function failSkip() {
  await ask(`${snail({ mood: 'sad', hat: S.hat })}<h2>Not this time</h2><p>That was three misses. Your place on the line has not changed.</p>`, [{ label: 'Back to the line', act: 'ok' }]);
  quit();
}

/* ---------- input ---------- */
function toggleTile(i, from) {
  if (L.state !== 'ask') return;
  const k = L.ans.indexOf(i); if (k >= 0) L.ans.splice(k, 1); else { L.ans.push(i); if (!from && !ex().glue && spoken(ex()) && S.listening) say(ex().tiles[i], course().tts); }
  const e = ex(), l = e.lang;
  $('[data-rail]', root).innerHTML = L.ans.map((j) => `<button class="tag" lang="${l}" data-act="tile" data-i="${j}">${esc(e.tiles[j])}</button>`).join('');
  root.querySelectorAll('[data-tags] .tag').forEach((b, j) => { const u = L.ans.includes(j); b.classList.toggle('used', u); b.disabled = u; });
  const spelt = $('[data-spelt]', root); if (spelt) spelt.textContent = L.ans.map((j) => e.tiles[j]).join('');
  ready(L.ans.length > 0);
}
function choose(i) {
  if (L.state !== 'ask' || !ex().options?.[i]) return;
  L.ans = i; root.querySelectorAll('[data-act=opt]').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  const e = ex(), o = e.options[i]; if (spoken(e) && S.listening) say(o.t, course().tts);
  const bl = $('[data-blank]', root); if (bl) bl.textContent = e.parts[e.at].replace(e.options.find((x) => x.ok).t, o.t);
  ready(true);
}
function pair(btn) {
  if (btn.disabled) return;
  const { side, id } = btn.dataset, cur = L.pick, pool = L.mode === 'rush' ? L.pairs : ex().pairs;
  if (side === 'b' && S.listening) say(pool.find((p) => p.id === id).b, course().tts);
  if (!cur || cur.dataset.side === side) { cur?.classList.remove('on'); L.pick = cur === btn ? null : btn; L.pick?.classList.add('on'); return; }
  cur.classList.remove('on'); L.pick = null;
  const ok = cur.dataset.id === id;
  for (const b of [cur, btn]) { b.classList.add(ok ? 'ok' : 'no'); if (ok) b.disabled = true; else setTimeout(() => b.classList.remove('no'), 450); }
  if (L.mode === 'rush') return rushHit(ok);
  if (!ok) L.fumbled.push(cur.dataset.id, id);
  if (ok) { L.solved.push(id); beep('tap'); if (L.solved.length === pool.length) { pool.forEach((p) => { if (!L.fumbled.includes(p.id)) P.record(P.courseOf(S), p.id, true, Date.now()); }); /* a pair found by trying is not known yet */ settle({ ok: true, solution: '' }, true); } }
  else beep('bad');
}
async function mic() {
  const b = $('[data-act=mic]', root), h = $('[data-heard]', root), e = ex(), c = course(); hush();
  b.disabled = true; b.classList.add('live'); h.textContent = 'Listening';
  const out = await listenOnce(c.tts, S.online); if (L?.queue?.[L.at] !== e || L.state !== 'ask') return;
  b.disabled = false; b.classList.remove('live');
  if (!out.heard) { h.textContent = out.error === 'not-allowed' ? `The microphone is blocked. Allow it in ${native ? 'your phone\'s settings for Wayword' : 'your browser'}, or skip this one.` : out.error === 'language' ? `This phone cannot recognise ${c.name} by itself. Skip this one, and no more will come.` : out.error === 'unavailable' ? 'Speech recognition is not working right now. You can skip this one.' : 'Nothing came through. Try again, or skip this one.'; return; }
  const words = (t) => (c.joined ? [...norm(t, c.lang)] : norm(t, c.lang).split(' ')), want = words(e.answers[0]);
  const scores = out.heard.map((t) => { if (grade(t, e.answers, c.lang, { roman: c.roman }).ok) return 1; const g = words(t); return want.filter((w) => g.includes(w)).length / want.length; }), score = Math.max(...scores); // the phone may offer several guesses: use the closest
  h.textContent = `Heard: ${out.heard[scores.indexOf(score)]}`;
  if (score >= 0.7) settle({ ok: true, solution: e.answers[0] });
  else if (++L.slips >= 3) settle({ ok: false, solution: e.answers[0] }); else h.textContent += '. Not quite, try again.';
}
const skipOne = () => { L.queue.splice(L.at, 1); L.total = Math.max(1, L.total - 1); begin(); };

export async function act(a, btn) {
  const c = L && course(), e = L?.queue && ex();
  if (a === 'quit') {
    if (L.mode === 'done') return quit();
    const out = await ask(`${snail({ mood: 'sad', hat: S.hat })}<h2>Get off here?</h2><p>${['placement', 'skip', 'story', 'rush'].includes(L.mode) ? 'This run will not be saved.' : L.stop ? 'Your place is kept. You can pick this lesson up from the line.' : 'The words you answered are remembered, but this session ends here.'}</p>`, [{ label: 'Keep going', act: 'stay' }, { label: 'Leave', act: 'go', kind: 'ghost' }]);
    if (out === 'go') quit(); return;
  }
  if (a === 'say') return say(btn.dataset.text || e.say, c.tts);
  if (a === 'slow') return say(e.say, c.tts, true);
  if (a === 'opt') return choose(+btn.dataset.i);
  if (a === 'tile') return toggleTile(+btn.dataset.i);
  if (a === 'pair') return pair(btn);
  if (a === 'mic') return mic();
  if (a === 'check') return check();
  if (a === 'wipe') { L.pad.wipe(); return ready(false); }
  if (a === 'tiles') { L.queue[L.at] = { ...asTiles(c, e), again: e.again }; return begin(); }
  if (a === 'giveup') return settle({ ok: false, gave: true, solution: e.solution || e.answers[0] });
  if (a === 'mine') return takeBack();
  if (a === 'skip') return skipOne();
  if (a === 'next') return next();
  if (a === 'key') { const t = $('#answer', root); t.setRangeText(btn.dataset.k, t.selectionStart, t.selectionEnd, 'end'); t.focus(); return ready(!!t.value.trim()); }
  if (a === 'finish') return quit();
  if (a === 'line') return storyNext();
  if (a === 'storyopt') return storyAnswer(btn);
}
export const typed = (t) => ready(!!t.value.trim());
export function key(ev) {
  if (!L || document.querySelector('dialog[open]')) return;
  if (ev.isComposing || ev.keyCode === 229) return; // Enter that picks a word in a Chinese or Hindi keyboard is not an answer yet
  if (ev.ctrlKey || ev.metaKey || ev.altKey || (ev.repeat && ev.key === 'Enter')) return; // browser shortcuts, and a key held down
  if (ev.key === 'Enter') {
    if (ev.target.closest?.('button') && !ev.target.matches('[data-act=opt],[data-act=tile]')) return;
    const b = $('[data-act=next],[data-act=check]:not(:disabled),[data-act=finish],[data-act=line]', root); if (b) { ev.preventDefault(); b.click(); }
  } else if (ev.target.tagName !== 'TEXTAREA' && L.queue && L.state === 'ask') {
    if (/^[1-4]$/.test(ev.key)) choose(+ev.key - 1);
    if (ev.key === 'Backspace' && ex()?.type === 'build' && L.ans.length) toggleTile(L.ans.at(-1), true);
  }
}

/* ---------- finishing ---------- */
async function complete() {
  dropPlace();
  if (!L.right && !L.wrong && L.mode !== 'story') { // everything was skipped, or the clock ran out before the first pair
    const was = L; await ask(`${snail({ hat: S.hat })}<h2>Nothing to count this time</h2><p>There were no answers, so no distance was added. Come back whenever you like.</p>`, [{ label: 'Back', act: 'ok' }]);
    if (L === was) quit(); return;
  }
  const mode = L.mode, now = Date.now(), secs = Math.round((now - L.began) / 1000), c = P.courseOf(S), co = course();
  let title = L.wrong ? 'You have arrived' : 'A perfect run', note = '';
  if (mode === 'placement') { const u = placeUnit(L.results, checkpoints(co)); P.skipTo(co, c, u); title = u ? `You start in ${co.units[u].level}, unit ${u + 1}` : 'You start at the first stop'; note = u ? `The unit is called ${co.units[u].title}. Everything before it is open if you want to look back.` : 'A good place to begin.'; }
  if (mode === 'letters') { const g = co.abc.groups, i = g.findIndex((x) => `A-${x.i}` === L.stop); title = g[i + 1] ? 'New letters learned' : `You can read ${co.letters}`; note = g[i + 1] ? `Next: ${g[i + 1].title}.` : 'Every letter group is done. Turn off Roman letters in Options when you feel ready.'; }
  if (mode === 'skip') { P.skipTo(co, c, L.unit + 1); title = 'You skipped ahead'; note = `${co.units[L.unit].title} is marked as done.`; }
  if (mode === 'terminus') { const u = co.units[L.unit], n = co.units[L.unit + 1]; if (n && n.level !== u.level) { title = `You finished ${u.level}`; note = `Next comes ${n.level}.`; } else if (!n) { title = 'The end of the line'; note = `You went through the whole ${co.name} course.`; } }
  const r = P.finish(S, { mode, stop: L.stop, right: L.right, wrong: L.wrong, combo: L.best }, now);
  save(); beep('done'); finishScreen(title, note, r, secs);
}
function finishScreen(title, note, r, secs) {
  const acc = Math.round((r.right / Math.max(1, r.right + r.wrong)) * 100), today = S.days[P.dayKey(Date.now())] || 0, mode = L.mode;
  L = { mode: 'done' };
  const stats = [[`+${r.km} km`, r.boosted ? 'Distance, doubled' : 'Distance'], ...(mode === 'story' || !(r.right + r.wrong) ? [] : mode === 'rush' ? [[r.right, 'Pairs matched']] : [[`${acc}%`, 'Accuracy']]), [`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 'Time']];
  root.innerHTML = `<div class="end"><div class="hero">${scene('beach', 'rasp')}${snail({ mood: 'cheer', hat: S.hat, stickers: S.stickers, cls: 'ride' })}</div>
    <div class="wrap"><h1 tabindex="-1">${esc(title)}</h1>${note ? `<p>${esc(note)}</p>` : ''}
    <dl class="figs">${stats.map(([a, b]) => `<div><dd>${a}</dd><dt>${b}</dt></div>`).join('')}</dl>
    <div class="goal"><div><b>${today} of ${S.goal} km today</b>${r.goalMet ? '<span>Goal met, +5 stamps</span>' : ''}</div><div class="meter"><i style="width:${Math.min(100, today / S.goal * 100)}%"></i></div></div>
    ${r.streakUp ? `<p class="streak">${icon('flame', 28)}<b>${plural(S.streak.n, 'day')} in motion</b></p>` : ''}
    ${r.stickers.map((id) => { const s = P.STICKERS.find((x) => x.id === id); return `<div class="won">${sticker(id)}<div><b>New sticker: ${s.t}</b><p>${s.d}. +20 stamps.</p></div></div>`; }).join('')}
    <button class="btn wide" data-act="finish">Continue</button></div></div>`;
  scrollTo(0, 0); $('[data-act=finish]', root).focus({ preventScroll: true });
}

/* ---------- stories ---------- */
function drawStory(res) {
  const st = course().units[L.unit].story, c = course(), end = L.line >= st.lines.length;
  const q = st.questions.find((x) => x.after === L.line && !L.asked.includes(x.q));
  if (q && !L.order) L.order = shuffle(q.a.map((_, i) => i));
  if (end && !q) { L.queue = null; L.wrong ||= 0; return complete(); }
  root.innerHTML = `<div class="play story"><header><button class="round" data-act="quit" aria-label="Leave story">${icon('x')}</button><div class="track"><i style="width:${L.line / st.lines.length * 100}%"></i><span style="left:${L.line / st.lines.length * 100}%">${snail({ hat: S.hat })}</span></div></header>
    <main><h1 tabindex="-1">${esc(st.title)}</h1><ol class="talk">${st.lines.slice(0, Math.max(1, L.line)).map((l) => `<li data-who="${l.who}"><b>${l.who}</b><div><button class="round" data-act="say" data-text="${esc(l.t)}" aria-label="Play line">${icon('sound')}</button><p>${hinted(l.t, c.lang)}${roman(c.roman(l.t))}</p></div>${l.en ? `<details><summary>English</summary>${esc(l.en)}</details>` : ''}</li>`).join('')}</ol>
    ${q ? `<section class="quiz"><h2>${esc(q.q)}</h2><div class="opts">${L.order.map((i) => `<button class="opt ${res != null ? (i === 0 ? 'ok' : i === res ? 'no' : '') : ''}" data-act="storyopt" data-i="${i}" ${res != null ? 'disabled' : ''}>${esc(q.a[i])}</button>`).join('')}</div></section>` : ''}</main>
    <footer><div class="bar"><span class="soft">Tap any word for its meaning</span>${q && res == null ? '' : '<button class="btn" data-act="line">Continue</button>'}</div></footer></div>`;
  if (!L.line) L.line = 1;
  if (!q || res == null) root.querySelector('.talk li:last-child')?.scrollIntoView({ block: 'center' });
  if (!q && res == null && S.listening && canHear(c.tts)) say(st.lines[L.line - 1].t, c.tts);
}
function storyNext() {
  const st = course().units[L.unit].story, q = st.questions.find((x) => x.after === L.line && !L.asked.includes(x.q));
  hush(); hideHint();
  if (q && L.answered) { L.asked.push(q.q); L.answered = false; L.order = null; if (L.line >= st.lines.length) return complete(); }
  else if (q) return drawStory();
  L.line++; drawStoryLine();
}
// A question for the line just shown appears on the next Continue, after the line has been heard.
function drawStoryLine() {
  const st = course().units[L.unit].story, hold = st.questions.filter((x) => x.after === L.line && !L.asked.includes(x.q));
  if (!hold.length) return drawStory();
  const keep = L.asked; L.asked = [...keep, ...hold.map((x) => x.q)];
  if (L.line >= st.lines.length) { const real = L.line; drawEndLine(); L.line = real; } else drawStory();
  L.asked = keep;
}
function drawEndLine() { const st = course().units[L.unit].story; st.lines.push({ who: '', en: '', t: '' }); drawStory(); st.lines.pop(); }
function storyAnswer(btn) { const i = +btn.dataset.i, ok = i === 0; L.answered = true; if (ok) L.right++; else L.wrong++; beep(ok ? 'good' : 'bad'); drawStory(i); $('[data-act=line]', root).focus(); }

/* ---------- rush hour: match pairs against the clock ---------- */
function startRush() {
  const c = P.courseOf(S), co = course(); L.bank = [...co.items.values()].filter((x) => x.kind === 'word' && c.items[x.id]);
  if (uniqueWords(L.bank).length < 8) L.bank = co.units[0].words;
  L.ends = Date.now() + 60000; rushDeal();
  timer = setInterval(() => { const left = Math.max(0, L.ends - Date.now()); const t = $('[data-left]', root); if (t) t.textContent = Math.ceil(left / 1000); const m = $('.track i', root); if (m) m.style.width = `${left / 600}%`; if (!left) { clearInterval(timer); if (L?.mode === 'rush') complete(); } }, 200);
}
function rushDeal() {
  const w = uniqueWords(shuffle(L.bank).slice(0, 40)).slice(0, 5), co = course(); L.pick = null; L.solved = [];
  L.pairs = w.map((x) => ({ id: x.id, a: x.en[0], b: x.t[0], roman: co.roman(x.t[0]) }));
  const col = (side) => `<div>${shuffle(L.pairs).map((p) => `<button class="opt" data-act="pair" data-side="${side}" data-id="${p.id}" ${side === 'b' ? `lang="${co.lang}"` : ''}><span>${esc(p[side])}</span>${side === 'b' ? roman(p.roman) : ''}</button>`).join('')}</div>`;
  root.innerHTML = `<div class="play" data-type="match"><header><button class="round" data-act="quit" aria-label="Leave">${icon('x')}</button><div class="track clock"><i style="width:${(L.ends - Date.now()) / 600}%"></i></div><span class="pill">${icon('clock', 20)}<b data-left>${Math.ceil((L.ends - Date.now()) / 1000)}</b></span></header><main><p class="kind">Rush hour<span data-score>${plural(L.right, 'pair')}</span></p><h1 tabindex="-1">Match the pairs</h1><div class="match ${co.mono ? 'wordy' : ''}">${col('a')}${col('b')}</div></main></div>`;
}
function rushHit(ok) { if (ok) { L.right++; L.combo++; L.best = Math.max(L.best, L.combo); beep('tap'); L.solved.push(1); $('[data-score]', root).textContent = plural(L.right, 'pair'); if (L.solved.length === L.pairs.length) setTimeout(() => L?.mode === 'rush' && rushDeal(), 220); } else { L.wrong++; L.combo = 0; beep('bad'); } }
