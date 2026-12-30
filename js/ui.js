// Small DOM helpers shared by the screens.
import { S } from './store.js';
import { getCourse, strip } from './course.js';
import { icon } from './art.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const course = () => getCourse(S.lang);
export const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;

/** Target-language text with tap-for-meaning on every word. */
export function hinted(text, lang) {
  if (lang !== S.lang) return esc(text); // a prompt on the meaning side
  const c = getCourse(lang);
  return `<span lang="${lang}">${text.replace(/\s+([?!])/g, '\u00a0$1').split(c.sep).map((w, i) => {
    const h = c.lookup(strip(w.replace('\u00a0', ' ')), !i);
    return h ? `<button type="button" class="hint" data-act="hint" data-en="${esc(h.en)}" data-roman="${esc(h.roman || '')}">${esc(w)}</button>` : esc(w);
  }).join(c.sep)}</span>`;
}
let tip;
export function showHint(btn) {
  const was = tip?.for === btn; hideHint(); if (was) return;
  tip = document.createElement('div'); tip.className = 'tip'; tip.for = btn; tip.setAttribute('role', 'status');
  tip.innerHTML = `${btn.dataset.roman ? `<i>${esc(btn.dataset.roman)}</i>` : ''}${esc(btn.dataset.en)}`;
  document.body.append(tip);
  const r = btn.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  const h = tip.offsetHeight, floor = innerHeight - ($('.play > footer')?.offsetHeight || 0); // above the word if there is no room below it
  tip.style.top = `${r.bottom + 8 + h > floor && r.top - h - 8 > 0 ? r.top - h - 8 : r.bottom + 8}px`;
}
export const hideHint = () => { tip?.remove(); tip = null; };

export function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), Math.max(2600, 1200 + msg.length * 55)); // long messages stay long enough to read
}

/** Modal dialog. buttons: [{label, act, kind}]; resolves with act or null. */
export function ask(html, buttons) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog'); d.className = 'sheet';
    d.innerHTML = `<button class="round close" data-a="" aria-label="Close">${icon('x')}</button>${html}<div class="stack">${buttons.map((b) => `<button class="btn ${b.kind || ''}" data-a="${b.act}" ${b.off ? 'disabled' : ''}>${esc(b.label)}</button>`).join('')}</div>`;
    let out = null;
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { out = b.dataset.a || null; d.close(); } else if (e.target === d) d.close(); });
    d.addEventListener('close', () => { d.remove(); resolve(out); });
    document.body.append(d); d.showModal();
  });
}
