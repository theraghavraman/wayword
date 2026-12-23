import test from 'node:test';
import assert from 'node:assert/strict';
import { PICTURES, scene, sticker, snail } from '../js/art.js';
import { loadCourse } from '../js/course.js';

const es = await loadCourse('es');
import { UNITS } from '../js/content.js';
import { STICKERS, HATS } from '../js/progress.js';

test('every pictured word, unit and sticker has a drawing', () => {
  for (const it of es.items.values()) if (it.icon) assert.ok(PICTURES.includes(it.icon), it.icon);
  for (const u of UNITS) assert.doesNotMatch(scene(u.scene, u.color), /undefined|NaN/);
  for (const s of STICKERS) assert.doesNotMatch(sticker(s.id), /#999/, s.id);
  for (const h of HATS) assert.doesNotMatch(snail({ hat: h.id, stickers: STICKERS.map((s) => s.id) }), /undefined|NaN/);
});
