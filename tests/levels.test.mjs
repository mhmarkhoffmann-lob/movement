// Prüft die Level: node --test tests/levels.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Level, pointsFor } from '../src/levels.js';
import { KINDS, newRound, sizeOf, speedFactor, tick } from '../src/games/gulls-rules.js';

const app = () => { const log = []; return { log, set: { lives: 3 }, ui: { level() {}, hearts() {}, retry() {}, levelUp: (i, n) => log.push(n) }, sound: { play() {}, say() {} } }; };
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
test('Drei Herzen je Level, danach neuer Versuch im selben Level mit vollen Herzen', () => {
  const l = new Level(app(), 0, 'run'); l.update(600); assert.deepEqual([l.lose(), l.lose(), l.lose()], [false, false, true]);
  assert.deepEqual([l.n, l.base, l.tries, l.hearts], [2, 500, 2, 0]); l.refill(); assert.equal(l.hearts, 3); l.lose(); l.update(1200); assert.deepEqual([l.n, l.hearts], [3, 3]);
});
test('Ohne Leben und in Möwenjagd und Bowling verliert niemand ein Level', () => {
  const a = app(), b = app(); a.set.lives = 0; for (const l of [new Level(a, 0, 'run'), new Level(b, 0, 'gulls'), new Level(b, 0, 'bowling')]) for (let i = 0; i < 9; i++) assert.equal(l.lose(), false);
});
test('Neuer Versuch beginnt im erreichten Level', () => { const a = app(); a.start = [{ n: 3, tries: 2 }]; const l = new Level(a, 0, 'gulls'); assert.deepEqual([l.n, l.base, l.tries, l.gained, l.missing(1200)], [3, 1150, 2, 0, 1050]); });
