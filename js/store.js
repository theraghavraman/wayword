// Saves progress on this device and nowhere else. There is no server and nothing is sent.
// In the Android app the main copy is a file in the app's private folder (see android/.../Saves.java); in a browser it is
// localStorage. Either way there is a second copy from the last time the app opened, in case the first cannot be read.
import { newState, migrate, packed, merge } from './progress.js';
const KEY = 'wayword.v1', LAST = 'wayword.v1.last', BROKEN = 'wayword.v1.damaged', LESSON = 'wayword.lesson';
const FILE = { [KEY]: 'progress', [LAST]: 'progress-last', [BROKEN]: 'progress-damaged', [LESSON]: 'lesson' };
const disk = globalThis.WaywordNative?.saveText ? globalThis.WaywordNative : null;

const page = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, t) => { try { t == null ? localStorage.removeItem(k) : localStorage.setItem(k, t); return true; } catch { return false; } },
};
const copies = (k) => [disk && (disk.loadText(FILE[k]) ?? null), page.get(k)].filter((t) => t != null && t !== '');
function put(k, t) {
  const inPage = page.set(k, t);
  return disk ? (t == null ? disk.removeText(FILE[k]) : disk.saveText(FILE[k], t)) : inPage;
}
const parse = (t) => { try { return JSON.parse(t); } catch { return null; } };
/** A readable save as a state, or null. */
function open(raw) {
  if (raw?.v !== 1 || !raw.courses || typeof raw.courses !== 'object' || Array.isArray(raw.courses)) return null;
  try { return migrate(raw); } catch { return null; }
}

/** What went wrong with saving, if anything: 'recovered' (an older copy was used), 'lost' (nothing could be read) or 'full'. */
export let trouble = null;
function load() {
  const main = copies(KEY), all = [...main, ...copies(LAST)];
  const best = all.map((t) => open(parse(t))).filter(Boolean).sort((a, b) => (b.rev || 0) - (a.rev || 0))[0]; // the newest one that is whole
  if (all.length && !best) { put(BROKEN, all[0]); trouble = 'lost'; } // kept, so it can still be looked at
  else if (main.length && !main.some((t) => open(parse(t)))) trouble = 'recovered';
  if (best) put(LAST, JSON.stringify(packed(best)));
  return best || newState();
}

export let S = load();
export function save() {
  S.rev = (S.rev || 0) + 1; // counts up, so the newest copy can be told apart even if the clock is wrong
  const ok = put(KEY, JSON.stringify(packed(S)));
  if (!ok && trouble !== 'full') { trouble = 'full'; globalThis.dispatchEvent?.(new Event('wayword-unsaved')); }
  if (ok && trouble === 'full') trouble = null;
  return ok;
}
export function reset() {
  S = { ...newState(), rev: S.rev || 0 }; save(); saveLesson(null);
  put(LAST, null); put(BROKEN, null); // erased means erased: no old copy stays behind
}
export const savedLesson = () => copies(LESSON).map(parse).find((l) => Array.isArray(l?.queue)) || null;
export const saveLesson = (l) => put(LESSON, l == null ? null : JSON.stringify(l));

// The same app open in two browser tabs: take over what the other tab saved, but stay on this tab's language.
if (!disk) globalThis.addEventListener?.('storage', (e) => {
  const other = e.key === KEY && e.newValue ? open(parse(e.newValue)) : null;
  if (!other || (other.rev || 0) <= (S.rev || 0)) return;
  S = { ...other, lang: S.lang || other.lang }; globalThis.dispatchEvent(new Event('wayword-changed'));
});
// Ask the browser not to clear this site when space runs low.
if (!disk) { try { globalThis.navigator?.storage?.persist?.()?.catch?.(() => {}); } catch { /* not offered here */ } }

// One learner, two devices: the copy from the other device is joined with this one, not put in its place.
export const progressText = () => JSON.stringify(packed(S));
/** Takes in a copy of the progress. Returns 'same' (both are equal), 'behind' (the copy has nothing new, but misses something),
 *  'merged' (this device learned something from it), or null if it is not a Wayword save. */
export function takeIn(text) {
  const other = open(parse(text)); if (!other) return null;
  const bare = (s) => JSON.stringify({ ...packed(s), rev: 0 }), before = bare(S), theirs = bare(other), lang = S.lang, was = S;
  S = merge(S, other); if (lang) S.lang = lang;
  for (const k of ['theme', 'sound', 'listening', 'speaking', 'online', 'roman', 'remind']) S[k] = was[k]; // settings belong to the device
  const now = bare(S); if (now !== before) save();
  return now !== before ? 'merged' : now === theirs ? 'same' : 'behind';
}

// Progress code: plain JSON as base64 so it can be moved between devices by copy and paste.
export const exportCode = () => btoa(Array.from(new TextEncoder().encode(JSON.stringify(packed(S))), (n) => String.fromCharCode(n)).join(''));
export function importCode(code) {
  try {
    const next = open(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, '')), (c) => c.charCodeAt(0)))));
    if (!next) return false;
    next.rev = Math.max(next.rev || 0, S.rev || 0); S = next; return save();
  } catch { return false; }
}
