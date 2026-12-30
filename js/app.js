// Screens, navigation and events.
import { S, save, reset, savedLesson, saveLesson, exportCode, importCode, progressText, takeIn, trouble } from './store.js';
import * as P from './progress.js';
import { LANGS } from './content.js';
import { loadCourse, tokens, EDITION, LEVELS } from './course.js';
import * as Care from './care.js';
import { norm, searchKey, shuffle } from './engine.js';
import * as Play from './lesson.js';
import { say, canHear, speechKind, sfx, native } from './audio.js';
import { icon, snail, sticker, scene, poster, picture } from './art.js';
import { $, esc, course, hinted, showHint, hideHint, toast, ask, plural } from './ui.js';

const app = $('#app');
const TABS = [['line', 'Line', 'map'], ['practice', 'Practice', 'practice'], ['words', 'Words', 'words'], ['league', 'League', 'board'], ['kiosk', 'Kiosk', 'kiosk'], ['me', 'Me', 'me']];
const now = () => Date.now();
const today = () => P.dayKey(now());
const mine = () => P.courseOf(S);
const left = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

/* ---------- loading a course ---------- */
// A course is one to three megabytes of text. Inside the Android app it is always there; on the web it may have to be fetched.
async function ready(lang) {
  const wait = setTimeout(() => toast(`Getting ${LANGS[lang].name} ready`), 400);
  try { const co = await loadCourse(lang); if (S.courses[lang] && P.moveProgress(S.courses[lang], co, EDITION)) save(); return true; } catch { return false; } finally { clearTimeout(wait); }
}
function stuck(lang) {
  document.body.dataset.view = 'onboard';
  app.innerHTML = `<section class="setup">${snail({ mood: 'sad', cls: 'mid' })}<h1>${LANGS[lang].name} did not load</h1><p>Check your internet connection, then try again. Your progress is safe.</p><button class="btn" data-act="retry">Try again</button></section>`;
}

/* ---------- onboarding ---------- */
let step = 0;
function onboard() {
  document.body.dataset.view = 'onboard'; bars();
  const langCard = ([k, l]) => `<button class="lang" data-act="setlang" data-k="${k}" data-tone="${l.color}"><strong lang="${k}">${l.hello}</strong><span>${l.name}</span></button>`;
  const goBack = `<button class="round prev" data-act="stepback" aria-label="Back">${icon('next')}</button>`;
  const steps = [
    () => `<section class="welcome">${poster()}<div class="intro"><h1>Wayword</h1><p>Learn a language one stop at a time, with a snail who is never in a hurry.</p><button class="btn inv" data-act="step">Get on board</button><button class="link" data-act="restore">I already have progress</button></div>${snail({ mood: 'happy', cls: 'guide', stickers: ['three', 'gold', 'line'] })}</section>`,
    () => `<section class="setup">${goBack}<h1>Where to?</h1><p>Pick a language. You can add others later.</p><div class="langs">${Object.entries(LANGS).map(langCard).join('')}</div></section>`,
    () => `<section class="setup">${goBack}<h1>How far each day?</h1><p>A lesson is about 15 km and takes three or four minutes.</p><div class="opts">${[[10, 'A short hop', 'One lesson'], [20, 'A steady ride', 'One or two lessons'], [40, 'The scenic route', 'Three lessons'], [60, 'Express', 'Four or five lessons']].map(([n, a, b]) => `<button class="opt two" data-act="setgoal" data-n="${n}"><span>${a}<small>${b}</small></span><b>${n} km</b></button>`).join('')}</div></section>`,
    () => `<section class="setup">${goBack}${snail({ cls: 'mid' })}<h1>Know any ${course().name} yet?</h1><div class="opts">${course().abc ? `<button class="opt two" data-act="fresh" data-letters="learn"><span>I am new to it<small>${course().abc.kind === 'characters' ? 'Start with tones and the first characters' : `Start with the ${course().letters} letters`}</small></span></button><button class="opt two" data-act="fresh" data-letters="known"><span>I can read ${course().letters} already<small>Start with the first words</small></span></button>` : `<button class="opt two" data-act="fresh"><span>I am new to it<small>Start at the first stop</small></span></button>`}<button class="opt two" data-act="place"><span>I know some<small>A test from A1 to B2 finds your stop</small></span></button></div></section>`,
  ];
  app.innerHTML = steps[step]();
  scrollTo(0, 0);
}

/* ---------- shell ---------- */
const view = () => { const h = location.hash.slice(1); return [...TABS.map((t) => t[0]), 'options'].includes(h) ? h : 'line'; };
function shell(html, side = '') {
  const v = view(), l = LANGS[S.lang];
  document.body.dataset.view = 'main';
  const back_ = holdFocus();
  app.innerHTML = `<nav class="tabs" aria-label="Main"><a class="brand" href="#line">${snail({ hat: S.hat })}<span>Wayword</span></a>${TABS.map(([id, t, i]) => `<a href="#${id}" ${v === id ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span></a>`).join('')}</nav>
    <div class="page"><header class="top"><button data-act="langs" aria-label="Change language, now ${l.name}"><b lang="${S.lang}">${l.own}</b>${icon('swap', 18)}</button>
      <a href="#me" title="Days in motion">${icon('flame', 20)}<b>${S.streak.n}</b></a><a href="#kiosk" title="Stamps">${icon('stamp', 20)}<b>${S.stamps}</b></a>${S.relaxed ? '' : `<button data-act="tickets" title="Tickets">${icon('ticket', 20)}<b>${S.tickets.n}</b></button>`}<a href="#options" aria-label="Options">${icon('gear', 20)}</a></header>
      <main class="body ${side ? 'with' : ''}"><div class="main">${html}</div>${side ? `<aside>${side}</aside>` : ''}</main></div>`;
  back_();
}
// Drawing a screen again replaces every button. Whoever uses a keyboard or a screen reader should stay where they were.
function holdFocus() {
  const el = document.activeElement; if (!el || el === document.body || !app.contains(el)) return () => {};
  const at = el.id ? `#${el.id}` : el.dataset.act ? `[data-act="${el.dataset.act}"]${['k', 'v', 'id', 'u', 'i', 'd', 't'].filter((k) => el.dataset[k] !== undefined).map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('')}` : el.matches('.tabs a, .top a') ? `${el.closest('nav') ? '.tabs' : '.top'} a[href="${el.getAttribute('href')}"]` : '';
  return () => { const n = at && $(at, app); if (!n) return; n.focus({ preventScroll: true }); if (n.type === 'search') n.setSelectionRange(n.value.length, n.value.length); };
}

/* ---------- the line ---------- */
const X = [0, 1, 1, 0, -1, -1, 0, 1];
function unitLine(u, base) {
  const c = mine(), co = course(), H = 92, W = 168, xs = u.stops.map((_, i) => 84 + X[(i + base) % 8] * 34);
  let d = `M${xs[0]} ${H / 2}`;
  for (let i = 1; i < xs.length; i++) { const y0 = (i - 0.5) * H, y1 = (i + 0.5) * H, dx = xs[i] - xs[i - 1]; d += dx ? `V${y0 + 22}L${xs[i]} ${y0 + 22 + Math.abs(dx)}V${y1}` : `V${y1}`; }
  const doneN = u.stops.filter((s) => P.isDone(c, s.id)).length;
  const cur = P.currentStop(co, c), saved = unfinished();
  const ICON = { lesson: 'words', parcel: 'parcel', story: 'story', grammar: 'note', terminus: 'flag' };
  return `<div class="line" style="height:${H * u.stops.length}px"><svg width="${W}" height="${H * u.stops.length}" aria-hidden="true"><path class="bed" d="${d}"/><path class="run" d="${d}" pathLength="${u.stops.length - 1}" stroke-dasharray="${Math.max(0, doneN - (doneN === u.stops.length ? 1 : 0))} 99"/></svg>
    <ol>${u.stops.map((s, i) => { const st = P.stopState(co, c, s); const sub = { lesson: st === 'done' ? 'Done. Ride again for mastery' : st === 'mastered' ? 'Mastered' : 'Lesson', parcel: st === 'locked' || st === 'current' ? 'Parcel with stamps' : 'Collected', story: u.more ? 'Reading' : 'Story', grammar: 'Grammar', terminus: st === 'done' || st === 'mastered' ? 'Passed' : 'Unit test' }[s.type];
    const res = saved?.stop === s.id && saved.lang === S.lang;
    return `<li style="top:${i * H}px;--x:${xs[i]}px"><button class="stop ${st} ${s.type}" data-act="stop" data-id="${s.id}" ${st === 'locked' ? 'aria-disabled="true"' : ''}><i>${st === 'mastered' ? icon('star', 22) : st === 'done' ? icon('check', 22) : st === 'locked' ? icon('lock', 18) : icon(ICON[s.type], 22)}</i><span><b>${esc(s.title)}</b><small>${res ? 'In progress' : sub}</small></span>${cur?.id === s.id ? `<em>${res ? 'Resume' : 'Start'}</em>` : ''}</button>${cur?.id === s.id ? snail({ hat: S.hat, stickers: S.stickers, cls: 'here' }) : ''}</li>`; }).join('')}</ol></div>`;
}
// A course has up to 280 units, so one level is shown at a time and only the unit you are in, or one you open, shows its stops.
let level = null, opened = null;
function unitView(u, cur) {
  const c = mine(), n = u.stops.filter((s) => P.isDone(c, s.id)).length, locked = cur && u.id > cur.unit, all = n === u.stops.length;
  const where = `Unit ${u.id + 1}${locked ? '' : all ? ', finished' : `, ${n} of ${u.stops.length} stops`}`;
  if (opened !== u.id) return `<section class="unit shut ${locked ? 'locked' : ''}" data-tone="${u.color}" id="u${u.id}"><button data-act="unit" data-u="${u.id}" aria-expanded="false"><i>${all ? icon('check', 20) : locked ? icon('lock', 16) : u.id + 1}</i><span><b>${esc(u.title)}</b><small>${where}</small></span>${icon('next', 20)}</button></section>`;
  return `<section class="unit ${locked ? 'locked' : ''}" data-tone="${u.color}" id="u${u.id}"><header>${scene(u.scene, u.color)}<div><h2>${esc(u.title)}</h2><p>${where}</p></div><div class="acts"><button class="chip" data-act="notes" data-u="${u.id}">${icon('note', 18)} Travel notes</button>${locked ? `<button class="chip" data-act="skipunit" data-u="${u.id}">Skip to here</button>` : ''}</div></header>${unitLine(u, u.id * 7)}</section>`;
}
// The letters have a short line of their own above the first unit. It is open to everyone and never blocks the way.
const abcNext = () => { const c = mine(); return course().abc?.stops.find((s) => !P.isDone(c, s.id)); };
function abcView() {
  const co = course(), c = mine(), all = co.abc.stops, n = all.filter((s) => P.isDone(c, s.id)).length, next = abcNext(), open_ = opened === 'abc';
  const name = co.abc.kind === 'characters' ? 'Tones and characters' : `The ${co.letters} letters`, where = n === all.length ? 'Finished' : `${n} of ${all.length} stops${n ? '' : ', a good place to start'}`;
  if (!open_) return `<section class="unit shut" data-tone="olive" id="uabc"><button data-act="unit" data-u="abc" aria-expanded="false"><i>${n === all.length ? icon('check', 20) : icon('letters', 20)}</i><span><b>${name}</b><small>${where}</small></span>${icon('next', 20)}</button></section>`;
  return `<section class="unit abc" data-tone="olive" id="uabc"><header>${scene('town', 'olive')}<div><h2>${name}</h2><p>${where}</p></div></header><ol class="abc">${all.map((s) => { const g = co.abc.groups[s.group], done = P.isDone(c, s.id); return `<li><button class="${done ? 'done' : s === next ? 'next' : ''}" data-act="stop" data-id="${s.id}"><b lang="${co.lang}">${esc(g.letters.slice(0, 5).map((l) => l.show.split(' ')[0]).join(' '))}</b><span>${esc(s.title).replace(/[^\x00-\x7f]+/g, (x) => `<span lang="${co.lang}">${x}</span>`)}<small>${done ? 'Done. Tap to repeat' : `${g.letters.length} ${co.abc.kind === 'characters' ? 'characters' : 'letters'}`}</small></span>${done ? icon('check', 20) : s === next ? '<em>Start</em>' : ''}</button></li>`; }).join('')}</ol></section>`;
}
function lineView() {
  const co = course(), c = mine(), cur = P.currentStop(co, c), here = co.units[cur ? cur.unit : co.units.length - 1];
  if (lineView.at !== `${S.lang}${here.id}`) { lineView.at = `${S.lang}${here.id}`; level = here.level; opened = c.letters === 'learn' && abcNext() && here.id < 6 ? 'abc' : here.id; } // the learner moved on: follow them
  const units = co.units.filter((u) => u.level === level);
  const tabs = LEVELS.map((lv) => { const us = co.units.filter((u) => u.level === lv), n = us.filter((u) => u.stops.every((s) => P.isDone(c, s.id))).length; return `<button data-act="level" data-k="${lv}" aria-pressed="${lv === level}"><b>${lv}</b><small>${n ? `${n} of ${us.length}` : plural(us.length, 'unit')}</small></button>`; }).join('');
  const end = cur ? '' : `<section class="over">${snail({ mood: 'cheer', hat: S.hat })}<h2>You reached the end of the line</h2><p>Go back for mastery stars, or keep your words fresh in Practice.</p></section>`;
  shell(`<div class="levels" role="group" aria-label="Level">${tabs}</div>${end}${level === 'A1' && co.abc ? abcView() : ''}${units.map((u) => unitView(u, cur)).join('')}`, sideBoard());
  if (!lineView.seen && cur && c.km) { lineView.seen = true; toHere(); }
}
const toHere = () => ($('.snail.here', app) || $('.unit:not(.shut)', app))?.scrollIntoView({ block: 'center' });
function questList() {
  const q = P.dailyQuests(S.quests.day);
  return `<ul class="quests">${q.map((x) => { const p = Math.min(x.n, S.quests.prog[x.k] || 0), got = S.quests.claimed.includes(x.id); return `<li><div><b>${x.t}</b><span>${p} of ${x.n}</span></div><div class="meter"><i style="width:${p / x.n * 100}%"></i></div>${got ? `<small>Collected ${x.pay} stamps</small>` : p >= x.n ? `<button class="btn small" data-act="claim" data-i="${x.id}">Collect ${x.pay} stamps</button>` : ''}</li>`; }).join('')}</ul>`;
}
function sideBoard() {
  const km = S.days[today()] || 0;
  return `<section class="panel day"><h2>Today</h2><p class="huge">${km}<span> of ${S.goal} km</span></p><div class="meter"><i style="width:${Math.min(100, km / S.goal * 100)}%"></i></div></section><section class="panel"><h2>Itinerary</h2>${questList()}</section>`;
}

/* ---------- other tabs ---------- */
function practiceView() {
  const c = mine(), due = P.dueItems(c, now()).length, seen = Object.keys(c.items).length, hear = S.listening && canHear(course().tts);
  const row = (act, ic, t, d, off, tone) => `<button class="mode" data-act="${act}" data-tone="${tone}" ${off ? 'disabled' : ''}>${icon(ic, 34)}<span><b>${t}</b><small>${d}</small></span>${icon('next')}</button>`;
  shell(`<h1>Practice</h1><p>${seen ? `You have met ${plural(seen, 'item')}. ${due ? `${due} ${due === 1 ? 'is' : 'are'} ready to review.` : 'Nothing is due right now.'}` : 'Finish your first lesson, then come back here to keep it fresh.'}${S.relaxed ? '' : ' Any session here gives back one ticket.'}</p>
    <div class="modes">${row('practice', 'practice', 'Review', !seen ? 'Opens after your first lesson' : due ? 'What you are about to forget, first' : 'Nothing due, so this picks your weakest', !seen, 'rasp')}${row('mistakes', 'swap', 'Mistakes', c.mistakes.length ? `${plural(c.mistakes.length, 'item')} to put right` : 'None waiting', !c.mistakes.length, 'orange')}${row('listening', 'ear', 'Listening', hear ? (seen ? 'Audio only' : 'Opens after your first lesson') : `No ${course().name} voice on this device, or listening is off`, !seen || !hear, 'cobalt')}${row('writing', 'pen', 'Writing', !seen ? 'Opens after your first lesson' : 'Whole sentences, and some of your own', !seen, 'plum')}${row('rush', 'clock', 'Rush hour', S.stats.rush ? `Match pairs for a minute. Best: ${S.stats.rush}` : 'Match pairs for a minute', false, 'teal')}</div>
    <h2>Stories and readings</h2><div class="modes">${course().units.filter((u) => u.story).map((u) => shelf(u, 'story', u.story.title, 'Read again')).join('')}</div>
    <h2>Grammar</h2><div class="modes">${course().units.filter((u) => u.grammar).map((u) => shelf(u, 'grammar', u.grammar.title, 'Open again')).join('')}</div>`);
}
// A story or grammar page: open once it has been reached on the line.
function shelf(u, type, title, again) {
  const s = u.stops.find((x) => x.type === type), ok = P.isDone(mine(), s.id);
  return `<button class="mode slim" data-act="stop" data-id="${s.id}" data-tone="${u.color}" ${ok ? '' : 'disabled'}>${icon(type === 'story' ? 'story' : 'note', 28)}<span><b>${esc(title)}</b><small>${ok ? again : `${u.level}, opens in unit ${u.id + 1}`}</small></span>${icon('next')}</button>`;
}
let q = '', shown = 60, order = 'new';
// What the search looks through, prepared once for each course: accents, capitals and spelling habits do not matter.
const squash = (s) => searchKey(s, 'x').replace(/[ '-]/g, '');
const index = (co) => (co.index ??= [...co.items.values()].filter((x) => x.kind === 'word').map((x) => ({ x, en: x.en.map((e) => searchKey(e, 'en')), t: x.t.map((t) => searchKey(t, co.lang)), r: co.letters ? squash(co.roman(x.t[0])) : '' })));
function find(co, text) {
  const en = searchKey(text, 'en'), t = searchKey(text, co.lang), r = co.letters && /[a-z]/i.test(text) ? squash(text) : '', whole = (s, f) => ` ${s.replace(/[,']/g, ' ')} `.includes(` ${f} `), bare = (s) => s.replace(/^(to|the|an?) /, '');
  const rank = (w) => (w.t.includes(t) || (r && w.r === r) || w.en[0].split(', ').concat(bare(w.en[0])).map(bare).includes(en) ? 0 : (t && whole(w.t[0], t)) || (en && whole(w.en[0], en)) ? 1 : en && w.en.some((e) => whole(e, en)) ? 2 : 3);
  return index(co).filter((w) => (en && w.en.some((e) => e.includes(en))) || (t && w.t.some((x) => x.includes(t))) || (r && w.r.includes(r))).map((w) => [rank(w), w.x]).sort((a, b) => a[0] - b[0]).map((w) => w[1]);
}
function wordRows() {
  const c = mine(), co = course(), f = q.trim(), hear = canHear(co.tts);
  const met = () => Object.keys(c.items).filter((k) => k[0] === 'w').map((k) => co.items.get(k)).filter(Boolean);
  const sorted = { new: (l) => l.reverse(), due: (l) => l.sort((a, b) => c.items[a.id].due - c.items[b.id].due || c.items[a.id].b - c.items[b.id].b), weak: (l) => l.sort((a, b) => c.items[a.id].b - c.items[b.id].b || c.items[a.id].due - c.items[b.id].due) };
  const all = f ? find(co, f) : sorted[order](met());
  if (!all.length) return `<p class="empty">${f ? 'No match.' : 'Words you meet in lessons collect here, with how well you know each one. Search to look up any word in the course.'}</p>`;
  const grip = (w) => { const it = c.items[w.id]; if (!it) return `<div class="grip"><small>Unit ${w.unit + 1}</small></div>`;
    const b = P.strength(c, w.id), due = it.due - now(); return `<div class="grip" role="img" aria-label="Strength ${b} of 6"><span>${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span><small>${due <= 0 ? 'Review now' : `In ${plural(Math.ceil(due / P.DAY), 'day')}`}</small></div>`; };
  const sort = !f && all.length > 5 ? `<div class="seg sort" role="group" aria-label="Order">${[['new', 'Latest'], ['due', 'Due first'], ['weak', 'Weakest']].map(([k, t]) => `<button data-act="order" data-k="${k}" aria-pressed="${order === k}">${t}</button>`).join('')}</div>` : '';
  return `${sort}<ul class="vocab">${all.slice(0, shown).map((w) => `<li>${hear ? `<button class="round" data-act="speakword" data-t="${esc(w.t[0])}" aria-label="Play ${esc(w.t[0])}">${icon('sound')}</button>` : ''}<button class="word" data-act="word" data-id="${w.id}"><b lang="${co.lang}">${esc(w.t[0])}</b>${co.letters ? `<i>${esc(co.roman(w.t[0]))}</i>` : ''}<span>${esc(w.en[0])}</span></button>${grip(w)}</li>`).join('')}</ul>${all.length > shown ? `<button class="btn ghost wide" data-act="morewords">Show more of ${all.length.toLocaleString()}</button>` : ''}`;
}
/** Sentences that use a word: from its own lesson first, then from the units after it, then from anywhere. */
function examples(w, most = 4) {
  const co = course(), forms = co.formsOf(w).map((x) => norm(x, co.lang)), one = new Set(forms.filter((x) => !x.includes(' '))), many = forms.filter((x) => x.includes(' '));
  const uses = (s) => { const t = s.t[0]; if (co.joined) return forms.some((x) => t.replace(/\u200b/g, '').includes(x)); return tokens(t).some((k) => one.has(norm(k, co.lang))) || (many.length && many.some((x) => ` ${norm(t, co.lang)} `.includes(` ${x} `))); };
  const out = [], look = (list) => { for (const s of list) { if (out.length >= most) return; if (!out.includes(s) && uses(s)) out.push(s); } };
  look(co.units[w.unit].sentences.filter((s) => s.lesson === w.lesson)); look(co.units[w.unit].sentences);
  for (let u = w.unit + 1; u < co.units.length && out.length < most; u++) look(co.units[u].sentences);
  for (let u = w.unit - 1; u >= 0 && out.length < most; u--) look(co.units[u].sentences);
  return out;
}
/** Everything the course knows about one word. */
async function wordSheet(id) {
  const co = course(), c = mine(), w = co.items.get(id), it = c.items[id], hear = canHear(co.tts), play_ = (t) => (hear ? `<button class="round" data-act="speakword" data-t="${esc(t)}" aria-label="Play">${icon('sound')}</button>` : '');
  const bare = new Set(w.t.map((t) => t.toLowerCase())), forms = co.formsOf(w).filter((x) => !bare.has(x) && !w.t.some((t) => t.toLowerCase().endsWith(` ${x}`) || t.toLowerCase().endsWith(`'${x}`))).slice(0, 12), ex = examples(w), due = it && it.due <= now();
  const state = !it ? `Taught in ${co.units[w.unit].level}, unit ${w.unit + 1}. You have not met it yet.` : `Strength ${P.strength(c, id)} of 6. ${due ? 'Ready to review now.' : `Next review in ${plural(Math.ceil((it.due - now()) / P.DAY), 'day')}.`}`;
  const a = await ask(`<div class="entry"><div class="head">${play_(w.t[0])}<h2 lang="${co.lang}">${esc(w.t[0])}</h2>${co.letters ? `<i>${esc(co.roman(w.t[0]))}</i>` : ''}</div><p>${esc(w.en.join('; '))}</p>${w.t.length > 1 ? `<p class="soft">Also: <span lang="${co.lang}">${esc(w.t.slice(1).join(', '))}</span></p>` : ''}${forms.length ? `<p class="soft">Forms: <span lang="${co.lang}">${esc(forms.join(co.rtl ? '، ' : ', '))}</span></p>` : ''}
    ${ex.length ? `<h3>In a sentence</h3><ul class="samples">${ex.map((s) => `<li>${play_(s.t[0])}<div><p lang="${co.lang}">${esc(s.t[0])}</p>${co.letters && S.roman ? `<small>${esc(co.roman(s.t[0]))}</small>` : ''}${s.en[0] ? `<span>${esc(s.en[0])}</span>` : ''}</div></li>`).join('')}</ul>` : ''}<p class="soft state">${state}</p></div>`, due ? [{ label: 'Close', act: '', kind: 'ghost' }] : [{ label: it ? 'Review it today' : 'Add to my review', act: 'add' }]);
  if (a === 'add') { P.reviewSoon(c, id, now()); save(); render(); toast('It will come up in your next review'); }
}
function wordsView() {
  const n = Object.keys(mine().items).filter((k) => k[0] === 'w').length, co = course(), total = co.units.reduce((s, u) => s + u.words.length, 0);
  shell(`<h1>Words</h1><p>You have met ${n.toLocaleString()} of the ${total.toLocaleString()} words in the ${co.name} course.</p><label class="find">${icon('search')}<input id="find" type="search" placeholder="Search in either language" value="${esc(q)}" aria-label="Search words"></label><div data-words>${wordRows()}</div>${mine().own.length ? `<h2 class="mine">Sentences you wrote</h2><ul class="vocab">${mine().own.slice(0, 30).map((x, i) => `<li>${canHear(co.tts) ? `<button class="round" data-act="speakword" data-t="${esc(x.t)}" aria-label="Play">${icon('sound')}</button>` : ''}<div><b lang="${co.lang}">${esc(x.t)}</b></div><button class="round" data-act="unown" data-i="${i}" aria-label="Delete this sentence">${icon('x')}</button></li>`).join('')}</ul>` : ''}`);
}
function leagueView() {
  const rows = P.standings(S, now()), end = new Date(`${S.league.week}T00:00:00`); end.setDate(end.getDate() + 7);
  const res = S.league.result?.km != null ? S.league.result : null, d = Math.ceil((end - now()) / P.DAY), t = S.league.tier, need = P.LEAGUE_KM[t], top = t === P.LEAGUES.length - 1;
  const note = (r) => (r.past || r.you ? '' : `<small>${r.old ? `Last card: ${esc(r.day)}` : `Card from ${r.day === today() ? 'today' : esc(r.day)}`}${r.streak > 1 ? `, ${r.streak} days in motion` : ''}</small>`);
  shell(`<div class="tiers">${P.LEAGUES.map((l, i) => `<span class="${i === t ? 'on' : i < t ? 'past' : ''}">${l}</span>`).join('')}</div><h1>${P.LEAGUES[t]} league</h1><p>${plural(d, 'day')} left. ${top ? `Travel ${need} km a week to stay at the top.` : S.league.km >= need ? `You have done enough to move up to ${P.LEAGUES[t + 1]} when the week ends.` : `Travel ${need} km this week to move up to ${P.LEAGUES[t + 1]}.`}</p>
    <div class="goal wk"><div><b>${S.league.km} of ${need} km this week</b></div><div class="meter"><i style="width:${Math.min(100, S.league.km / need * 100)}%"></i></div></div>
    ${res ? `<p class="news">Last week you travelled ${res.km} km${res.to > res.from ? ` and moved up to ${P.LEAGUES[res.to]}` : res.to < res.from ? ` and moved down to ${P.LEAGUES[res.to]}` : ` and stay in ${P.LEAGUES[res.to]}`}.</p>` : ''}
    <ol class="board">${rows.map((r, i) => `<li class="${r.you ? 'you' : r.past ? 'past' : ''}"><span>${i + 1}</span><b>${esc(r.name)}${r.you && S.name ? ' (you)' : ''}${note(r)}</b><em>${r.km} km</em>${r.id ? `<button class="round" data-act="unfriend" data-id="${esc(r.id)}" aria-label="Remove ${esc(r.name)}">${icon('x', 18)}</button>` : ''}</li>`).join('')}</ol>
    <section class="friends"><h2>Travel with friends</h2><p>Everyone on this board is real: you, your own past weeks, and friends. Send a friend your card in any messenger, and paste theirs here. A card shows your name, this week's distance and your days in motion. Send a new one whenever you want to update it.</p><div class="row"><button class="btn small" data-act="mycard">${icon('friends', 20)} Send my card</button></div><label for="card"><b>Add a friend's card</b></label><textarea id="card" rows="2" placeholder="Paste the message with the card here"></textarea><div class="row"><button class="btn small ghost" data-act="addcard">Add to the board</button></div></section>`);
}
function kioskView() {
  const item = (id, art, t, d, label, off) => `<li>${art}<div><b>${t}</b><p>${d}</p></div><button class="btn small" data-act="buy" data-k="${id}" ${off ? 'disabled' : ''}>${label}</button></li>`;
  const boost = S.boostUntil > now();
  shell(`<h1>Kiosk</h1><p>You have <b>${plural(S.stamps, 'stamp')}</b>. Earn more from the itinerary, parcels, stickers and your daily goal. Nothing here costs real money.</p>
    <ul class="shop">${S.relaxed ? '' : item('tickets', icon('ticket', 40), 'Ticket refill', `You have ${S.tickets.n} of ${P.MAX_TICKETS}.`, S.tickets.n >= P.MAX_TICKETS ? 'Full' : `${P.REFILL_COST} stamps`, S.tickets.n >= P.MAX_TICKETS || S.stamps < P.REFILL_COST)}
    ${item('rest', icon('bed', 40), 'Rest pass', `Covers one missed day so your run continues. You hold ${S.streak.rest} of 2.`, S.streak.rest >= 2 ? 'Full' : '90 stamps', S.streak.rest >= 2 || S.stamps < 90)}
    ${item('boost', icon('clock', 40), 'Tailwind', boost ? `Double distance for ${left(S.boostUntil - now())}.` : 'Double distance for 15 minutes.', boost ? 'Active' : '70 stamps', boost || S.stamps < 70)}</ul>
    <h2>Dress Manto</h2><ul class="wardrobe">${P.HATS.map((h) => { const own = S.hats.includes(h.id); return `<li>${snail({ hat: h.id })}<b>${h.t}</b><button class="btn small ${own ? 'ghost' : ''}" data-act="buy" data-k="${h.id}" ${!own && S.stamps < h.cost ? 'disabled' : ''}>${own ? (S.hat === h.id ? 'Take off' : 'Wear') : `${h.cost} stamps`}</button></li>`; }).join('')}</ul>`);
}
let month = 0;
function calendar() {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + month); const y = d.getFullYear(), m = d.getMonth(), pad = (d.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
  return `<div class="cal"><header><button class="round" data-act="month" data-d="-1" aria-label="Previous month">${icon('next')}</button><b>${d.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</b><button class="round" data-act="month" data-d="1" aria-label="Next month" ${month >= 0 ? 'disabled' : ''}>${icon('next')}</button></header><div class="grid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<small>${x}</small>`).join('')}${'<i></i>'.repeat(pad)}${Array.from({ length: n }, (_, i) => { const k = P.dayKey(new Date(y, m, i + 1, 12)), km = S.days[k] || 0; return `<span class="${km >= S.goal ? 'full' : km ? 'some' : S.streak.used.includes(k) ? 'rest' : ''} ${k === today() ? 'now' : ''}" title="${km} km">${i + 1}</span>`; }).join('')}</div></div>`;
}
function meView() {
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - 6 + i); return [d.toLocaleDateString('en', { weekday: 'short' }), S.days[P.dayKey(d)] || 0]; }), max = Math.max(S.goal, ...week.map((w) => w[1]));
  const words = Object.values(S.courses).reduce((n, c) => n + Object.keys(c.items).filter((k) => k[0] === 'w').length, 0);
  shell(`<section class="passport"><div><h1>${esc(S.name || 'Traveller')}</h1><p>Learning ${Object.keys(S.courses).filter((k) => LANGS[k]).map((k) => LANGS[k].name).join(', ')}</p><button class="chip" data-act="rename">Change name</button></div>${snail({ hat: S.hat, stickers: S.stickers, mood: S.streak.n ? 'happy' : 'sleep' })}</section>
    <dl class="figs four"><div><dd>${S.streak.n}</dd><dt>Days in motion, best ${S.streak.best}</dt></div><div><dd>${S.km.toLocaleString()}</dd><dt>Kilometres</dt></div><div><dd>${words}</dd><dt>Words met</dt></div><div><dd>${S.stats.perfect}</dd><dt>Perfect runs</dt></div></dl>
    <div class="cols"><section><h2>Last seven days</h2><div class="week" style="--goal:${S.goal / max * 100}%">${week.map(([d, k]) => `<div><b>${k || ''}</b><span><i style="height:${k / max * 100}%" class="${k >= S.goal ? 'full' : k ? '' : 'none'}"></i></span><small>${d}</small></div>`).join('')}</div><p class="soft">The dashed line is your ${S.goal} km goal.</p></section><section><h2>Calendar</h2>${calendar()}</section></div>
    <h2>Suitcase stickers</h2><ul class="stickers">${P.STICKERS.map((x) => { const on = S.stickers.includes(x.id); return `<li class="${on ? '' : 'off'}">${sticker(x.id, on)}<b>${x.t}</b><small>${x.d}</small></li>`; }).join('')}</ul>`, sideBoard());
}
function optionsView() {
  const kind = speechKind(), online = kind === 'online' || (native && native.canListenOnline());
  const sw = (k, t, d, off) => `<label class="sw"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" id="o-${k}" data-opt="${k}" ${S[k] ? 'checked' : ''} ${off ? 'disabled' : ''}></label>`;
  const seg = (k, vals) => `<div class="seg" role="group">${vals.map(([v, t]) => `<button data-act="seg" data-k="${k}" data-v="${v}" aria-pressed="${String(S[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  shell(`<h1>Options</h1><section class="set"><h2>Learning</h2><div class="sw"><span><b>Daily goal</b></span>${seg('goal', [[10, '10 km'], [20, '20 km'], [40, '40 km'], [60, '60 km']])}</div>
    ${sw('relaxed', 'Relaxed mode', 'Learn without limits. Turn it off to play with five tickets that mistakes use up')}${sw('listening', 'Listening exercises and speech', canHear(course().tts) ? `Uses the ${course().name} voice on this device` : `No ${course().name} voice found on this device`)}${sw('speaking', 'Speaking exercises', { phone: 'Your phone recognises your voice by itself. Nothing is sent', online: S.online ? 'Uses online speech recognition' : 'Needs online speech recognition, which is off', none: 'Not available here' }[kind], kind === 'none')}${online ? sw('online', 'Online speech recognition', `Off is private. On sends your voice to the company behind your ${native ? 'phone\'s speech service' : 'browser'}`) : ''}${course().letters ? sw('roman', 'Show Roman letters', `Pronunciation under ${course().name} words`) : ''}</section>
    <section class="set"><h2>Daily reminder</h2>${Care.canRemind ? `<label class="sw"><span><b>Remind me</b><small>One notification a day, and none on days you have already travelled</small></span><input type="checkbox" id="o-remind" data-remind ${S.remind.on ? 'checked' : ''}></label>` : ''}<label class="sw"><span><b>Time</b><small>${Care.canRemind ? 'Android may show it a few minutes later to save battery' : 'A browser cannot remind you while this page is closed, but your calendar can'}</small></span><input type="time" id="o-time" value="${Care.clock()}"></label>${Care.canRemind ? '' : '<div class="row"><button class="btn small ghost" data-act="ics">Add to my calendar</button></div>'}</section>
    <section class="set"><h2>App</h2><div class="sw"><span><b>Appearance</b></span>${seg('theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])}</div>${sw('sound', 'Sound effects', 'Short tones for answers')}</section>
    <section class="set"><h2>Two devices</h2>${Care.canSyncFile ? (Care.syncName() ? `<p>Your progress is kept together in <b>${esc(Care.syncName())}</b>. Wayword reads and updates it when it opens and after each lesson.</p><div class="row"><button class="btn small" data-act="syncnow">Sync now</button><button class="btn small ghost" data-act="syncstop">Stop syncing</button></div>` : `<p>Keep two phones together with one small file in Google Drive, or any place both can open. On the first phone, create the file. On the second, open the same file. Wayword itself still has no internet access: your Drive app moves the file.</p><div class="row"><button class="btn small" data-act="syncmake">Create the file</button><button class="btn small ghost" data-act="syncopen">Open a file from my other phone</button></div>`) : `<p>Save your progress as a file, open it on the other device, and the two are joined. Nothing learned on either is lost.</p><div class="row"><button class="btn small" data-act="savefile">Save progress file</button><button class="btn small ghost" data-act="openfile">Join with a file</button></div><input type="file" id="file" accept=".wayword,.json,.txt,application/json,text/plain" hidden>`}</section>
    <section class="set"><h2>Your progress</h2><p>Everything is saved ${native ? 'on this phone' : 'in this browser'}. There is no account, and Wayword sends nothing anywhere. ${native ? 'Uninstalling the app' : 'Clearing this site\'s data'} deletes it, so copy the code first. The same code moves your progress to another device.</p><div class="row"><button class="btn small" data-act="export">Copy progress code</button><button class="btn small ghost" data-act="import">Paste a code</button><button class="btn small ghost warn" data-act="reset">Erase everything</button></div><textarea id="code" rows="3" aria-label="Progress code" placeholder="Paste a progress code here, then press Paste a code"></textarea></section>
    <section class="set"><h2>About the courses</h2><p>${esc(size())}</p><div class="row"><button class="btn small ghost" data-act="credits">Sources and credits</button><button class="btn small ghost" data-act="privacy">Privacy</button></div></section>`);
}

function size() {
  const co = course(), n = (k) => co.units.reduce((s, u) => s + u[k].length, 0).toLocaleString();
  return `The ${co.name} course has ${n('words')} words and ${n('sentences')} sentences in ${co.units.length} units, from A1 to B2. Words are placed by how common they are, and sentences by length, rare words and grammar. The levels are a guide, not a certificate.`;
}
const credits = () => ask(`<h2>Sources and credits</h2><div class="credits">
  <p>The first six units, the stories and the grammar pages were written for Wayword. The longer course is built from open collections. Words and sentences were chosen, checked and sorted by a program and corrected by hand in places, but fluent speakers have not read all of it, so odd ones do slip through.</p>
  <ul><li><b>Sentences and translations:</b> volunteers of Tatoeba (tatoeba.org), CC BY 2.0 France.</li><li><b>Words, meanings and pronunciation:</b> contributors of Wiktionary and Simple English Wiktionary, taken from Kaikki.org (Tatu Ylonen), CC BY-SA 4.0.</li><li><b>Everyday phrases in Hindi, Urdu, Farsi and Greek:</b> MASSIVE 1.1 by Amazon, CC BY 4.0.</li><li><b>How common words are:</b> FrequencyWords by Hermit Dave, from OpenSubtitles, CC BY-SA 4.0.</li></ul>
  <p>The word and sentence lists made from these are free to share under CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0). The makers of these collections have not checked or endorsed this app.</p></div>`, [{ label: 'Close', act: 'ok' }]);

/* ---------- routing ---------- */
const VIEWS = { line: lineView, practice: practiceView, words: wordsView, league: leagueView, kiosk: kioskView, me: meView, options: optionsView };
// Android only: colour the areas behind the status and navigation bars to match the page.
function bars() {
  if (!native) return;
  if (!S.onboarded && step === 0) return native.bars('#d4145a', '#2b0822', false);
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches), c = dark ? '#1c0c24' : '#ffffff';
  native.bars(c, c, !dark);
}
// Android only: the Back button. Returns false when there is nothing left to close, and the app steps aside.
window.waywordBack = () => {
  const d = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (d) d.close();
  else if (Play.active()) Play.act('quit');
  else if (!S.onboarded && step > 0) { step--; onboard(); }
  else if (S.onboarded && view() !== 'line') location.hash = 'line';
  else return false;
  return true;
};
function render() {
  hideHint(); P.tick(S, now()); save();
  document.documentElement.dataset.pick = S.theme;
  if (S.theme === 'auto') { if (render.forced) { delete document.documentElement.dataset.theme; render.forced = false; } } else { document.documentElement.dataset.theme = S.theme; render.forced = true; }
  bars();
  if (Play.active()) return;
  if (!S.onboarded) return onboard();
  if (!course()) return; // still loading
  VIEWS[view()]();
}
// In a browser, the Back button should leave the lesson, not the site: an extra step in the history catches it.
function enter() { document.body.dataset.view = 'play'; hideHint(); if (!native && !history.state?.play) history.pushState({ play: true }, ''); }
function play(opts) { enter(); Play.start(app, opts, back); }
// After a lesson: tell the phone that today is done, bring the other device up to date, and offer a reminder once.
async function after() {
  Care.plan(); joinFile();
  if (Care.canRemind && !S.remind.asked && S.stats.lessons >= 1 && !S.remind.on) {
    S.remind.asked = true; save();
    if (await ask(`${snail({ mood: 'happy', hat: S.hat })}<h2>Shall I remind you tomorrow?</h2><p>One quiet notification a day at ${Care.clock()}, and none on days you have already travelled. Change it in Options.</p>`, [{ label: 'Yes, remind me', act: 'yes' }, { label: 'No, thank you', act: 'no', kind: 'ghost' }]) === 'yes') { S.remind.on = true; save(); Care.plan(); }
  }
}
async function joinFile(force = false) {
  const r = await Care.syncNow(force), why = { foreign: 'That file is not a Wayword progress file.', slow: 'The file did not answer. Try again later.' };
  if (r.changed) { lineView.at = null; if (!Play.active()) { if (await ready(S.lang)) render(); } }
  if (force && r.error !== 'cancelled') toast(r.ok ? 'Both devices are up to date' : why[r.error] || 'The file could not be opened. Check your Drive app, then try again.');
  return r;
}
function back() { if (!native && history.state?.play) history.back(); if (!S.onboarded) { S.onboarded = true; save(); } after(); render(); if (view() === 'line') requestAnimationFrame(toHere); }

/** The lesson that was left half way, if this version of the course still has everything in it. */
function unfinished() {
  const l = savedLesson(), co = course();
  return l && l.lang === S.lang && (l.edition === EDITION || +String(l.stop).split('-')[0] < 6) && co.byStop.has(l.stop) && l.queue[l.at || 0] && l.queue.every((e) => e && (!e.item || co.items.has(e.item))) ? l : null;
}
async function openStop(id) {
  const co = course(), c = mine(), s = co.byStop.get(id), st = P.stopState(co, c, s), saved = unfinished();
  if (st === 'locked' && s.type !== 'letters') return toast('Finish the stops before this one first.');
  if (s.type === 'parcel') {
    if (st !== 'current') return toast('You already collected this parcel.');
    c.done[id] = 1; const n = Math.min(50, 15 + s.unit * 5); S.stamps += n; save(); if (S.sound) sfx.pay();
    await ask(`<div class="gift">${icon('parcel', 96)}</div><h2>${n} stamps</h2><p>Somebody left this parcel on the platform. It is yours now.</p>`, [{ label: 'Take it', act: 'ok' }]);
    return back();
  }
  if (saved?.stop === id && saved.lang === S.lang && saved.queue?.length) { enter(); return Play.resume(app, saved, back); }
  if (s.type === 'story' || s.type === 'grammar') return play({ mode: s.type, stop: id, unit: s.unit });
  if (s.type === 'letters') return play({ mode: 'letters', stop: id, group: s.group });
  const go = (mode) => { if (!S.relaxed && S.tickets.n === 0) return tickets(); play({ mode, stop: id, unit: s.unit, lesson: s.lesson }); };
  if (s.type === 'terminus' || st === 'current') return go(s.type === 'terminus' ? 'terminus' : 'lesson');
  const a = await ask(`${snail({ hat: S.hat, stickers: S.stickers })}<h2>${esc(s.title)}</h2><p>A mastery run is all typing and listening, with no hints. Finish it to turn this stop gold.</p>`, [{ label: 'Mastery run, 20 km or more', act: 'mastery' }, { label: 'Repeat the lesson', act: 'lesson', kind: 'ghost' }]);
  if (a) go(a);
}
async function tickets() {
  P.tick(S, now()); const wait = P.nextTicketIn(S, now());
  const a = await ask(`${snail({ mood: S.tickets.n ? 'happy' : 'sad', hat: S.hat })}<h2>${S.relaxed ? 'Relaxed mode is on' : `${S.tickets.n} of ${P.MAX_TICKETS} tickets`}</h2><p>${S.relaxed ? 'Mistakes do not cost anything.' : `A mistake in a lesson punches one ticket. ${wait ? `The next one arrives in ${left(wait)}.` : 'You are full.'} Practice gives one back.`}</p>`,
    [{ label: 'Practise', act: 'practice' }, { label: S.relaxed ? 'Use tickets again' : 'Turn on relaxed mode', act: 'relax', kind: 'ghost' }]);
  if (a === 'practice') location.hash = 'practice'; else if (a === 'relax') { S.relaxed = !S.relaxed; save(); render(); }
}
async function langs() {
  const d = await ask(`<h2>Your languages</h2>`, Object.entries(LANGS).map(([k, l]) => ({ label: `${l.name}${S.courses[k]?.km ? `, ${S.courses[k].km}\u00a0km` : ''}${k === S.lang ? ' (now)' : ''}`, act: k, kind: k === S.lang ? '' : 'ghost' })));
  if (!d || d === S.lang) return;
  if (!await ready(d)) return toast(`${LANGS[d].name} did not load. Check your connection and try again.`);
  S.lang = d; mine(); lineView.seen = false; q = ''; save(); location.hash = 'line'; render();
}
function rename() { return new Promise((resolve) => {
  const d = document.createElement('dialog'); d.className = 'sheet';
  d.innerHTML = `<form method="dialog"><h2>What should the board call you?</h2><input id="name" maxlength="20" value="${esc(S.name)}" autocomplete="off" aria-label="Name"><div class="stack"><button class="btn" value="ok">Save</button></div></form>`;
  d.addEventListener('close', () => { if (d.returnValue === 'ok') S.name = $('#name', d).value.trim(); d.remove(); save(); render(); resolve(); });
  document.body.append(d); d.showModal(); $('#name', d).select();
}); }
async function synced(r) { if (r.error === 'cancelled') return; if (r.changed) { lineView.at = null; await ready(S.lang); } render(); toast(r.ok ? 'Done. This phone and the file are joined' : r.error === 'foreign' ? 'That file is not a Wayword progress file.' : 'The file could not be used. Try another place.'); if (r.error) { Care.stopSync(); render(); } }
/** A new phone, or a new browser: bring the old progress along before choosing anything. */
async function restore() {
  let text = ''; const a = ask(`<h2>Welcome back</h2><p>${Care.canSyncFile ? 'Open the file that your other phone shares, or paste a progress code.' : 'Open a progress file, or paste a progress code.'} You make both in Options on the other device.</p><textarea id="code" rows="4" aria-label="Progress code" placeholder="Paste a progress code here"></textarea><input type="file" id="oldfile" accept=".wayword,.json,.txt,application/json,text/plain" hidden>`, [{ label: 'Use this code', act: 'code' }, { label: Care.canSyncFile ? 'Open the shared file' : 'Open a progress file', act: 'file', kind: 'ghost' }]);
  const box = [...document.querySelectorAll('dialog #code')].at(-1), file = [...document.querySelectorAll('#oldfile')].at(-1); box.addEventListener('input', () => { text = box.value; });
  const what = await a; let ok = false;
  if (what === 'code') { if (!text.trim()) return toast('Paste the code first.'); ok = importCode(text); if (!ok) return toast('That code is not valid. Copy the whole code and try again.'); }
  else if (what === 'file' && Care.canSyncFile) { const r = await Care.chooseFile(false); if (r.error === 'cancelled') return; ok = !!r.ok; if (!ok) { Care.stopSync(); return toast('That file could not be used. Pick the one your other phone made.'); } }
  else if (what === 'file') { const f = await new Promise((done) => { file.onchange = () => done(file.files[0]); file.oncancel = () => done(null); file.click(); }); if (!f) return; ok = !!takeIn(await f.text()); if (!ok) return toast('That file is not a Wayword progress file.'); }
  if (!ok) return;
  lineView.at = null; await boot(); toast(S.onboarded ? 'Welcome back. Your progress is here' : 'That copy was still empty, so choose a language to begin.');
}
const weakest = (n) => { const c = mine(), due = P.dueItems(c, now()), first = new Set(due); const rest = Object.entries(c.items).filter(([k]) => !first.has(k)).sort((a, b) => a[1].b - b[1].b || a[1].due - b[1].due).map(([k]) => k); return shuffle([...due, ...rest].slice(0, n)); };

const ACT = {
  step: () => { step++; onboard(); },
  stepback: () => { step = Math.max(0, step - 1); onboard(); },
  restore,
  word: (b) => wordSheet(b.dataset.id),
  order: (b) => { order = b.dataset.k; shown = 60; render(); },
  setlang: async (b) => { const k = b.dataset.k; if (!await ready(k)) return toast(`${LANGS[k].name} did not load. Check your connection and try again.`); S.lang = k; mine(); step = 2; save(); onboard(); },
  retry: () => boot(),
  level: (b) => { level = b.dataset.k; opened = null; const u = P.currentStop(course(), mine())?.unit; if (course().units[u]?.level === level) opened = u; render(); scrollTo(0, 0); },
  unit: (b) => { opened = b.dataset.u === 'abc' ? 'abc' : +b.dataset.u; render(); $(`#u${opened}`)?.scrollIntoView({ block: 'start' }); },
  morewords: () => { shown += 120; $('[data-words]').innerHTML = wordRows(); },
  credits,
  setgoal: (b) => { S.goal = +b.dataset.n; step = 3; save(); onboard(); },
  fresh: (b) => { S.onboarded = true; mine().letters = b.dataset.letters || null; opened = b.dataset.letters === 'learn' ? 'abc' : null; lineView.at = null; save(); render(); scrollTo(0, 0); },
  place: () => play({ mode: 'placement' }),
  stop: (b) => openStop(b.dataset.id),
  notes: (b) => { const u = course().units[+b.dataset.u]; ask(`<h2>${esc(u.title)}: travel notes</h2>${u.notes.length ? `<ul class="tips">${u.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<table><tbody>${u.words.map((w) => `<tr><td lang="${S.lang}"><b>${esc(w.t[0])}</b>${course().letters ? ` <small>${esc(course().roman(w.t[0]))}</small>` : ''}</td><td>${esc(w.en[0])}</td></tr>`).join('')}</tbody></table>`, [{ label: 'Close', act: 'ok' }]); },
  skipunit: async (b) => { const u = +b.dataset.u; if (await ask(`${snail({ hat: S.hat })}<h2>Skip to ${esc(course().units[u].title)}?</h2><p>Pass a test on ${esc(course().units[u - 1].title)} with fewer than three misses and everything before this unit is marked as done.</p>`, [{ label: 'Take the test', act: 'go' }])) play({ mode: 'skip', unit: u - 1 }); },
  tickets, langs, rename,
  unown: (b) => { P.unwrite(mine(), +b.dataset.i); save(); render(); },
  mycard: async () => { if (!S.name) await rename(); const card = P.friendCard(S, now()); save(); const r = await Care.share(`Learn ${LANGS[S.lang].name} with me on Wayword. My travel card: ${card}`); if (r === 'copied') toast('Card copied. Paste it into any chat'); if (r === 'failed') { $('#card').value = card; $('#card').select(); toast('Copy the card from the box'); } },
  addcard: () => { const t = $('#card'); if (!t.value.trim()) return t.focus(); const f = P.addFriend(S, t.value); if (f.id) { save(); render(); toast(`${f.name} is on the board`); } else toast({ self: 'That is your own card. Send it to a friend.', old: 'You already have a newer card from this friend.', full: 'The board is full. Remove a friend first.' }[f] || 'There is no card in that text. Paste the whole message.'); },
  unfriend: async (b) => { const f = S.friends.find((x) => x.id === b.dataset.id); if (f && await ask(`<h2>Remove ${esc(f.name)}?</h2><p>You can add them again with a new card.</p>`, [{ label: 'Remove', act: 'go' }])) { P.dropFriend(S, f.id); save(); render(); } },
  ics: () => Care.download('wayword-reminder.ics', Care.calendarFile(), 'text/calendar'),
  savefile: () => Care.download('progress.wayword', progressText(), 'application/json'),
  openfile: () => $('#file').click(),
  syncmake: async () => { const r = await Care.chooseFile(true); synced(r); }, syncopen: async () => { const r = await Care.chooseFile(false); synced(r); },
  syncnow: () => joinFile(true), syncstop: () => { Care.stopSync(); render(); toast('Syncing is off. Your progress stays on this phone.'); },
  privacy: async () => { const page = new DOMParser().parseFromString(await (await fetch('privacy.html')).text(), 'text/html'); ask(`<div class="credits">${page.querySelector('main').innerHTML}</div>`, [{ label: 'Close', act: 'ok' }]); },
  practice: () => play({ mode: 'practice', ids: weakest(12) }),
  mistakes: () => play({ mode: 'mistakes', ids: mine().mistakes.slice(0, 10) }),
  listening: () => play({ mode: 'listening', ids: weakest(10) }),
  writing: () => play({ mode: 'writing', ids: [...weakest(8), ...Object.keys(mine().items).filter((k) => k[0] === 'w').slice(-8)].filter((k) => k[0] === 'w').filter((k, i, a) => a.indexOf(k) === i) }),
  rush: () => play({ mode: 'rush' }),
  claim: (b) => { const n = P.claimQuest(S, +b.dataset.i); if (n) { save(); if (S.sound) sfx.pay(); toast(`+${n} stamps`); render(); } },
  buy: (b) => { if (P.buy(S, b.dataset.k, now())) { save(); if (S.sound) sfx.pay(); render(); } },
  speakword: (b) => say(b.dataset.t, course().tts),
  month: (b) => { month = Math.min(0, month + +b.dataset.d); $('.cal', app).outerHTML = calendar(); },
  seg: (b) => { const { k, v } = b.dataset; S[k] = k === 'goal' ? +v : v; save(); render(); },
  export: async () => { const code = exportCode(), t = $('#code'); t.value = code; try { await navigator.clipboard.writeText(code); toast('Progress code copied'); } catch { t.select(); toast('Copy the code from the box'); } },
  import: async () => { const v = $('#code').value; if (!v.trim()) return $('#code').focus(); if (await ask('<h2>Replace your progress?</h2><p>What is saved here will be overwritten by the code.</p>', [{ label: 'Replace it', act: 'go' }])) { if (importCode(v)) { const shared = Care.syncName(); if (shared) Care.stopSync(); saveLesson(null); toast(shared ? 'Progress restored. Syncing is off, so the shared file cannot mix the old progress back in' : 'Progress restored'); location.hash = 'line'; lineView.at = null; boot(); } else toast('That code is not valid. Copy the whole code and try again.'); } },
  reset: async () => { const shared = Care.syncName(); if (await ask(`<h2>Erase everything?</h2><p>This deletes your progress in every language. It cannot be undone.${shared ? ` Syncing stops too. The shared file ${esc(shared)} is not deleted, so remove it yourself if you want it gone.` : ''}</p>`, [{ label: 'Erase', act: 'go', kind: 'warn' }])) { if (shared) Care.stopSync(); reset(); Care.plan(); step = 0; location.hash = 'line'; render(); } },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return hideHint();
  if (b.dataset.act === 'hint') return showHint(b);
  hideHint(); if (b.disabled) return;
  if (Play.active()) Play.act(b.dataset.act, b); else ACT[b.dataset.act]?.(b);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'answer') Play.typed(e.target);
  if (e.target.id === 'find') { q = e.target.value; shown = 60; $('[data-words]').innerHTML = wordRows(); }
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'o-time' && /^\d\d:\d\d$/.test(e.target.value)) { [S.remind.h, S.remind.m] = e.target.value.split(':').map(Number); save(); Care.plan(); }
  if (e.target.dataset?.remind !== undefined) { S.remind.on = e.target.checked; S.remind.asked = true; save(); Care.plan(); }
  if (e.target.id === 'file' && e.target.files[0]) { const r = takeIn(await e.target.files[0].text()); if (!r) toast('That file is not a Wayword progress file.'); else { lineView.at = null; await boot(); toast(r === 'same' ? 'Both devices already match' : 'Joined. Save the file again here to update the other device'); } }
});
document.addEventListener('change', (e) => { const k = e.target.dataset?.opt; if (k) { S[k] = e.target.checked; save(); render(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideHint(); Play.key(e); });
addEventListener('scroll', hideHint, { passive: true });
if (!native) addEventListener('popstate', () => { if (Play.active()) { history.pushState({ play: true }, ''); window.waywordBack(); } });
addEventListener('hashchange', () => { if (!Play.active()) { render(); scrollTo(0, 0); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !Play.active() && S.onboarded && view() !== 'options') render(); });
const voicesReady = () => { if (!Play.active() && S.onboarded && ['practice', 'words', 'options'].includes(view()) && document.activeElement?.id !== 'find') render(); };
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', voicesReady); addEventListener('wayword-voices', voicesReady);

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
// Saving: say so if it fails, and take over what another browser tab has saved.
const FULL = () => `Your progress could not be saved. ${native ? 'The phone' : 'This device'} may be out of space.`;
addEventListener('wayword-unsaved', () => toast(FULL()));
addEventListener('wayword-changed', () => { if (!Play.active() && S.onboarded && !document.querySelector('dialog[open]')) render(); });
async function boot() { if (S.lang && !LANGS[S.lang]) S.lang = 'es'; if (!S.lang) S.onboarded = false; if (S.lang && !await ready(S.lang)) return stuck(S.lang); render(); }
// The phone calls this when notifications were not allowed.
window.waywordNoReminder = () => { S.remind.on = false; save(); Care.plan(); if (!Play.active() && view() === 'options') render(); toast('Notifications are off for Wayword. Allow them in your phone\'s settings.'); };
boot().then(() => {
  if (S.onboarded) { Care.plan(); joinFile(); }
  if (trouble === 'recovered') toast('The last save was damaged, so the copy before it was used.');
  if (trouble === 'lost') toast('Your saved progress could not be read. The damaged copy was kept on this device.');
});
if (!native && 'serviceWorker' in navigator && self === top && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
