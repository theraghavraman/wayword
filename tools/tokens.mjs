// Lists the words used in the grammar lessons and readings, so the builder can prepare hints for them.  node tools/tokens.mjs > tokens.json
import { LANGS } from '../js/content.js';
import { tokens } from '../js/course.js';
const out = {};
for (const l of Object.keys(LANGS)) {
  const m = (await import(`../js/more/${l}.js`)).default, set = new Set();
  const add = (s) => tokens(l === 'fa' ? s.replaceAll('_', '\u200c') : s).forEach((t) => set.add(t));
  for (const r of m.readings) r.trim().split('\n').forEach(add);
  for (const line of m.grammar.trim().split('\n')) {
    if (line.startsWith('- ')) add(line.slice(2).split(' | ')[0]);
    if (line.startsWith('? ')) { const [q, right] = line.slice(2).split(' | '); add(q.replace('___', right)); }
  }
  out[l] = [...set];
}
console.log(JSON.stringify(out));
