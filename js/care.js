// What brings learners back and keeps their progress together: a daily reminder, friend cards, and one progress file shared by two devices.
// Nothing here needs a server. On Android the phone itself keeps the reminder, and the file lives wherever the learner puts it.
import { S, save, progressText, takeIn } from './store.js';
import * as P from './progress.js';
import { LANGS } from './content.js';

const app = globalThis.WaywordNative || null;
export const canRemind = !!app?.setReminder, canSyncFile = !!app?.syncPick;
const two = (n) => String(n).padStart(2, '0');
export const clock = () => `${two(S.remind.h)}:${two(S.remind.m)}`;

/* ---------- reminder ---------- */
/** Tells the phone when to remind, and what to say. The phone stays quiet on days that already have a lesson. */
export function plan() {
  if (!canRemind) return;
  const name = LANGS[S.lang]?.name || 'language', due = S.lang ? P.dueItems(P.courseOf(S), Date.now() + P.DAY / 2).length : 0;
  const title = S.streak.n > 1 ? `${S.streak.n} days in motion` : `Your ${name} line is waiting`;
  const text = due >= 5 ? `${due} ${name} words are ready for review. Four minutes will do.` : `One ${name} stop takes about four minutes.`;
  app.setReminder(!!S.remind.on, S.remind.h, S.remind.m, title, text, S.streak.last || '');
}
/** A calendar file with a daily event, for browsers, which cannot remind anyone while the page is closed. */
export function calendarFile(now = new Date()) {
  const day = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`, at = `${two(S.remind.h)}${two(S.remind.m)}00`, name = LANGS[S.lang]?.name || 'Language';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wayword//Reminder//EN', 'BEGIN:VEVENT', `UID:wayword-daily-${day}`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T${at}`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${name} on Wayword`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${name} on Wayword`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export function download(name, text, type) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ---------- sharing ---------- */
/** Opens the share sheet. Resolves to 'shared', 'copied' or 'failed'. */
export async function share(text) {
  if (app?.share) { app.share(text); return 'shared'; }
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'shared'; } }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}

/* ---------- one progress file for two devices (Android) ---------- */
// The learner picks a file once, in Google Drive or any other place both phones can open. Wayword has no internet permission:
// the Drive app moves the file. Each side reads it, joins it with its own progress and writes the result back.
let done = null, busy = false, last = 0;
export const syncName = () => (canSyncFile ? app.syncName() : '');
if (app) globalThis.waywordSync = (out) => { const f = done; done = null; f?.(out); };
const ask = (start) => new Promise((resolve) => { done?.({ error: 'replaced' }); const mine = (out) => { clearTimeout(t); resolve(out); }, t = setTimeout(() => { if (done === mine) done = null; resolve({ error: 'slow' }); }, 180000); done = mine; start(); });
/** make: true creates the file, false opens one that another device made. */
export async function chooseFile(make) {
  const out = await ask(() => app.syncPick(make));
  return out.error ? out : syncNow(true);
}
export const stopSync = () => app.syncStop();
/** Joins this device and the file. Resolves to { ok, changed } or { error }. */
export async function syncNow(force = false) {
  if (!canSyncFile || !app.syncName() || busy || (!force && Date.now() - last < 60000)) return { error: 'skipped' };
  busy = true; last = Date.now();
  try {
    const got = await ask(() => app.syncRead()); if (got.error) return got;
    let changed = false;
    if (got.text?.trim()) { const r = takeIn(got.text);
      // A phone that switched off while writing leaves half of our own file behind. This device still has everything, so it writes it again.
      if (!r && !/^\{"v":1,"name":/.test(got.text)) return { error: 'foreign' }; changed = r === 'merged'; if (r === 'same') return { ok: true, changed }; }
    const put = await ask(() => app.syncWrite(progressText())); return put.error ? put : { ok: true, changed };
  } finally { busy = false; }
}
