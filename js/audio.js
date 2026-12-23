// Speech out, speech in and short synthesised sounds.
// In the Android app both kinds of speech go through window.WaywordNative (see android/), because WebView has neither.
export const native = globalThis.WaywordNative || null;
const synth = native ? null : globalThis.speechSynthesis;
let voices = [];
const load = () => { voices = synth?.getVoices() || []; };
load(); synth?.addEventListener?.('voiceschanged', load);

const norm = (l) => l.replace('_', '-').toLowerCase();
function voiceFor(tts) {
  const same = voices.filter((v) => norm(v.lang) === norm(tts)), near = voices.filter((v) => norm(v.lang).startsWith(tts.slice(0, 2)));
  const odd = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i; // novelty voices on macOS
  const best = (l) => l.find((v) => /premium|enhanced|natural|google/i.test(v.name)) || l.find((v) => !odd.test(v.name)) || l[0];
  return best(same) || best(near) || null;
}
export const canHear = (tts) => (native ? native.hasVoice(tts) : !!synth && !!voiceFor(tts));
export function say(text, tts, slow = false) {
  if (!text) return;
  text = text.replace(/\u200b/g, '');
  if (native) return native.speak(text, tts, slow ? 0.55 : 0.92);
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = tts; u.rate = slow ? 0.55 : 0.92;
  const v = voiceFor(tts); if (v) u.voice = v;
  synth.speak(u);
}
export const hush = () => (native ? native.hush() : synth?.cancel());

const Rec = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
// Embedded pages cannot use the microphone, so speaking is only offered when the app runs in its own tab.
// Most speech recognition sends the recording to a company's server. That is only used if the learner has allowed it (online).
// Otherwise the phone has to do it by itself, which Android 12 and later can, and speaking exercises are left out elsewhere.
const cannot = new Set(); // languages this phone turned out not to know
const online_ = () => (native ? native.canListenOnline() : !!Rec && globalThis.self === globalThis.top && navigator.onLine !== false);
export const speechKind = () => (native && native.canListen() ? 'phone' : online_() ? 'online' : 'none');
export const canSpeak = (tts, online = false) => (online && online_()) || (!!native && native.canListen() && !cannot.has(tts));
// The app answers each native.listen(language, id) by calling waywordHeard(id, { heard } or { error }).
let turn = 0, answer = null;
if (native) globalThis.waywordHeard = (id, out) => { if (id === turn) answer?.(out); };
export function listenOnce(tts, online = false) {
  if (native) return new Promise((resolve) => {
    answer?.({ error: 'nothing' }); // a new request replaces an unfinished one
    const id = ++turn, timer = setTimeout(() => resolve({ error: 'nothing' }), 30000);
    answer = (out) => { clearTimeout(timer); answer = null; if (out.error === 'language') cannot.add(tts); resolve(out); };
    native.listen(tts, id, online);
  });
  if (!online) return Promise.resolve({ error: 'unavailable' });
  return new Promise((resolve) => {
    let out = { error: 'nothing' };
    try {
      const r = new Rec(); r.lang = tts; r.maxAlternatives = 5; r.interimResults = false;
      r.onresult = (e) => { out = { heard: [...e.results[0]].map((a) => a.transcript) }; };
      r.onerror = (e) => { out = { error: e.error }; };
      r.onend = () => resolve(out);
      r.start(); setTimeout(() => { try { r.stop(); } catch { /* already stopped */ } }, 7000);
    } catch { resolve({ error: 'unavailable' }); }
  });
}

let ctx;
function tone(freqs, step = 0.09, type = 'triangle', vol = 0.12) {
  try {
    ctx ??= new AudioContext(); ctx.resume();
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * step;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + step * 2.4);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + step * 2.6);
    });
  } catch { /* sound is optional */ }
}
export const sfx = { good: () => tone([587, 880]), bad: () => tone([247, 196], 0.13, 'sine', 0.16), tap: () => tone([520], 0.03, 'sine', 0.05), done: () => tone([440, 554, 659, 880], 0.11), pay: () => tone([988, 1319], 0.07) };
