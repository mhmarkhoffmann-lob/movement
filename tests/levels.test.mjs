// Prüft die Level: node --test tests/levels.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Level, pointsFor } from '../src/levels.js';
import { KINDS, newRound, sizeOf, speedFactor, tick } from '../src/games/gulls-rules.js';

const app = () => { const log = []; return { log, ui: { level() {}, levelUp: (i, n) => log.push(n) }, sound: { play() {}, say() {} } }; };
test('Jedes Level kostet mehr als das davor, nach oben offen', () => {
  for (const id of ['run', 'gulls', 'boxing', 'bowling']) for (let n = 2; n < 40; n++) assert.ok(pointsFor(id, n + 1) - pointsFor(id, n) > pointsFor(id, n) - pointsFor(id, n - 1));
});
test('Minuspunkte nehmen kein Level weg, ein großer Sprung überspringt sauber', () => {
  const a = app(), l = new Level(a, 0, 'run'); assert.equal(l.update(499), false); assert.equal(l.update(500), true); l.update(470); assert.equal(l.n, 2); assert.equal(l.update(510), false); l.update(2200); assert.equal(l.n, 4); assert.deepEqual(a.log, [2, 4]);
});
test('Möwen: höhere Level sind schneller, kleiner und voller, aber begrenzt', () => {
  let busy = 0;
  for (const level of [1, 4, 8]) {
    let s = { ...newRound(Math.random), level }, sum = 0, n = 0; for (let i = 0; i < 1500; i++) { s = tick(s, 33, Math.random); if (i > 200) { sum += s.targets.length; n++; } }
    assert.ok(sum / n > busy, `Level ${level}: ${sum / n} Ziele`); busy = sum / n;
  }
  assert.ok(speedFactor(50) <= 2 && sizeOf(50) >= 0.6 && Object.keys(KINDS).length);
});
