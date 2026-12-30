// Tracing a letter with a finger, a pen or the mouse. The letter is drawn in grey with the phone's own font, and the strokes are compared with it.
const SIZE = 600, BRUSH = 46;

function drawLetter(g, glyph, family) {
  const font = (n) => `600 ${n}px ${family}`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(400);
  let m = g.measureText(glyph); const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  g.font = font(Math.min(400, 400 * Math.min(460 / Math.max(1, w), 460 / Math.max(1, h)))); m = g.measureText(glyph);
  g.fillText(glyph, SIZE / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, SIZE / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
}

/** Makes a canvas ready for tracing. onStroke is called when something has been drawn. */
export function pad(canvas, glyph, onStroke) {
  const g = canvas.getContext('2d'), ink = document.createElement('canvas'), i = ink.getContext('2d', { willReadFrequently: true }), css = getComputedStyle(canvas), family = css.fontFamily || 'sans-serif';
  ink.width = ink.height = SIZE; i.lineCap = i.lineJoin = 'round'; i.lineWidth = BRUSH; i.strokeStyle = css.caretColor;
  const paint = () => { g.clearRect(0, 0, SIZE, SIZE); g.fillStyle = css.color; drawLetter(g, glyph, family); g.globalAlpha = 0.75; g.drawImage(ink, 0, 0); g.globalAlpha = 1; };
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE]; };
  let last = null;
  canvas.onpointerdown = (e) => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); last = at(e); i.beginPath(); i.moveTo(...last); i.lineTo(last[0] + 0.1, last[1]); i.stroke(); paint(); onStroke(); };
  canvas.onpointermove = (e) => { if (!last) return; const p = at(e); i.beginPath(); i.moveTo(...last); i.lineTo(...p); i.stroke(); last = p; paint(); };
  canvas.onpointerup = canvas.onpointercancel = () => { last = null; };
  paint();
  return { ink: i, glyph, family, wipe: () => { i.clearRect(0, 0, SIZE, SIZE); paint(); } };
}

/** cover: how much of the letter was drawn over. stray: how much of the drawing lies well outside it. */
export function judgeTrace({ ink, glyph, family }) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d', { willReadFrequently: true });
  drawLetter(g, glyph, family); const shape = g.getImageData(0, 0, SIZE, SIZE).data;
  g.lineWidth = 60; g.lineJoin = 'round'; g.globalCompositeOperation = 'source-over'; g.filter = 'blur(14px)'; drawLetter(g, glyph, family); g.filter = 'none';
  const wide = g.getImageData(0, 0, SIZE, SIZE).data, mine = ink.getImageData(0, 0, SIZE, SIZE).data;
  let all = 0, hit = 0, drawn = 0, out = 0;
  for (let p = 3; p < shape.length; p += 16) { const s = shape[p] > 128, m = mine[p] > 60; if (s) { all++; if (m) hit++; } if (m) { drawn++; if (wide[p] < 8) out++; } }
  return { cover: all ? hit / all : 1, stray: drawn ? out / drawn : 0 };
}
