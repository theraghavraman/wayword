import test from 'node:test';
import assert from 'node:assert/strict';

// Stands in for the Android bridge, which must exist before audio.js loads.
const calls = [];
globalThis.WaywordNative = {
  hasVoice: (l) => l === 'es-ES', canListen: () => true, hush: () => calls.push(['hush']),
  speak: (...a) => calls.push(['speak', ...a]), listen: (...a) => calls.push(['listen', ...a]),
};
const A = await import('../js/audio.js');

test('speech goes through the Android bridge', () => {
  assert.equal(A.canHear('es-ES'), true); assert.equal(A.canHear('hi-IN'), false); assert.equal(A.canSpeak(), true);
  A.say('hola', 'es-ES'); A.say('hola', 'es-ES', true); A.hush();
  assert.deepEqual(calls.splice(0), [['speak', 'hola', 'es-ES', 0.92], ['speak', 'hola', 'es-ES', 0.55], ['hush']]);
  A.say(undefined, 'es-ES'); assert.deepEqual(calls, [], 'nothing to say must not reach the phone, which would read out "undefined"');
  A.say('\u4f60\u597d\uff0c\u200b\u6211', 'zh-CN'); assert.equal(calls.splice(0)[0][1], '\u4f60\u597d\uff0c\u6211', 'hidden word breaks are not spoken');
});
test('the microphone answer reaches the right request', async () => {
  const old = A.listenOnce('es-ES'), now = A.listenOnce('es-ES');
  const [[, , first], [, , second]] = calls.splice(0);
  assert.deepEqual(await old, { error: 'nothing' });
  globalThis.waywordHeard(first, { heard: ['wrong'] }); globalThis.waywordHeard(second, { heard: ['hola'] });
  assert.deepEqual(await now, { heard: ['hola'] });
});
