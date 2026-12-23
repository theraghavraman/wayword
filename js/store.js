// Loads and saves progress in this browser. Works in memory if storage is blocked.
import { newState, migrate, packed } from './progress.js';
const KEY = 'wayword.v1', LESSON = 'wayword.lesson';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export let S = migrate(get(KEY));
export const save = () => put(KEY, packed(S));
export const reset = () => { S = newState(); save(); saveLesson(null); };
export const savedLesson = () => get(LESSON);
export const saveLesson = (l) => put(LESSON, l);

// Progress code: plain JSON as base64 so it can be moved between devices by copy and paste.
export const exportCode = () => btoa(Array.from(new TextEncoder().encode(JSON.stringify(packed(S))), (n) => String.fromCharCode(n)).join(''));
export function importCode(code) {
  try {
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0))));
    if (raw?.v !== 1 || typeof raw.courses !== 'object') return false;
    S = migrate(raw); save(); return true;
  } catch { return false; }
}
