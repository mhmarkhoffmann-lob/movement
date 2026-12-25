// Prüft die Level: node --test tests/levels.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Level, pointsFor } from '../src/levels.js';
import { KINDS, newRound, sizeOf, speedFactor, tick } from '../src/games/gulls-rules.js';

const app = () => { const log = []; return { log, set: { lives: 3 }, ui: { level() {}, hearts() {}, retry() {}, levelUp: (i, n) => log.push(n) }, sound: { play() {}, say() {} } }; };
test('Jedes Level kostet mehr als das davor, nach oben offen', () => {
  for (const id of ['run', 'gulls', 'boxing', 'bowling', 'beat']) for (let n = 2; n < 40; n++) assert.ok(pointsFor(id, n + 1) - pointsFor(id, n) > pointsFor(id, n) - pointsFor(id, n - 1));
});
test('Minuspunkte nehmen kein Level weg, ein großer Sprung überspringt sauber', () => {
  const a = app(), l = new Level(a, 0, 'run'); assert.equal(l.update(499), false); assert.equal(l.update(500), true); l.update(470); assert.equal(l.n, 2); assert.equal(l.update(510), false); l.update(2200); assert.equal(l.n, 4); assert.deepEqual(a.log, [2, 4]);
});
test('Möwen: höhere Level sind schneller, kleiner und voller, aber begrenzt', () => {
  let busy = 0;
  for (const level of [1, 4, 6]) {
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
test('Neuer Versuch beginnt im erreichten Level', () => { const a = app(); a.start = [{ n: 3, tries: 2 }]; const l = new Level(a, 0, 'gulls'); assert.deepEqual([l.n, l.base, l.tries, l.gained, l.missing(1200)], [3, 850, 2, 0, 450]); });
test('Bowling: Sterne sind mit träger Lenkung erreichbar, Schneemänner stehen nie auf der Sternenlinie', async () => {
  const { layout } = await import('../src/games/bowling-rules.js');
  for (let level = 1; level <= 10; level++) for (let k = 0; k < 20; k++) { const { stars, blocks } = layout(level); for (const [x, d] of blocks) { for (const [sx, sd] of stars) assert.ok(Math.hypot(sx - x, sd - d) > 0.7, `Level ${level}`); } for (let i = 1; i < stars.length; i++) assert.ok(Math.abs(stars[i][0] - stars[i - 1][0]) / (stars[i][1] - stars[i - 1][1]) < 0.22); }
});
test('Bowling: der gehobene Arm lenkt in seine Richtung, hängende Arme lenken nicht', async () => {
  const { steering } = await import('../src/games/bowling-rules.js'), { play } = await import('./sim.mjs'), { Motion } = await import('../src/motion.js');
  const at = (l, r) => { const m = new Motion(0); play(() => ({ l, r }), 2.5, {}, m); return steering(m); }, down = (x) => ({ x, y: 0.95 });
  assert.ok(Math.abs(at(down(-0.25), down(0.25))) < 0.1, 'Arme hängen');
  assert.ok(at(down(-0.25), { x: 0.95, y: 0 }) > 0.6, 'rechter Arm nach rechts');
  assert.ok(at(down(-0.25), { x: -0.45, y: 0 }) < -0.6, 'rechter Arm nach links');
  assert.ok(at({ x: -0.95, y: 0 }, down(0.25)) < -0.6, 'linker Arm nach links');
  assert.ok(Math.abs(at(down(-0.25), { x: 0.25, y: 0 })) < 0.2, 'Arm geradeaus');
  assert.ok(Math.abs(at({ x: -0.8, y: 0 }, { x: 0.8, y: 0 })) < 0.15, 'beide Arme ausgebreitet');
});
test('Bowling: Lehnen oder ein Schritt zur Seite lenkt auch ohne Arm, kleine Bewegungen reichen', async () => {
  const { steering } = await import('../src/games/bowling-rules.js'), kid = (o) => ({ offset: 0, tilt: 0, hand: { l: { rel: { x: -0.25, y: 0.95 } }, r: { rel: { x: 0.25, y: 0.95 } } }, ...o });
  assert.equal(steering(kid({})), 0); assert.equal(Math.abs(steering(kid({ offset: 0.05 }))), 0, 'Wackeln lenkt nicht');
  assert.ok(steering(kid({ offset: 0.25, tilt: 0.25 })) > 0.6); assert.ok(steering(kid({ offset: -0.25, tilt: -0.25 })) < -0.6);
  assert.ok(steering(kid({ hand: { l: { rel: { x: -0.25, y: 0.95 } }, r: { rel: { x: 0.85, y: 0.8 } } } })) > 0.8, 'Arm nur halb gehoben');
});
test('Bowling: die Kugel ist in einer Sekunde von einem Rand am anderen und pendelt nicht', async () => {
  const { drift, EDGE } = await import('../src/games/bowling-rules.js'); let x = -EDGE, v = 0, top = x;
  for (let i = 0; i < 60; i++) { v += (drift(x, EDGE) - v) * (1 - Math.exp(-12 / 60)); x += v / 60; top = Math.max(top, x); }
  assert.ok(x > EDGE * 0.9 && top < EDGE * 1.12, `${x} ${top}`);
});
