// Prüft Ducken, Seitschritte und Ziele, die beim Durchspielen mit nachgestellten Kindern aufgefallen sind: node --test tests/steuerung.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, STEPS, goalFor } from '../src/games/gulls-rules.js';
import { Motion } from '../src/motion.js';
import { ASPECT, body, count, jog, play } from './sim.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), at = (r, x) => r.log.find((l) => l.t >= x).lane;

test('Wer lange auf einer Seite steht, bleibt dort und kommt beim Zurücktreten in der Mitte an', () => {
  const run = jog(3);
  for (const dx of [0.9, 1.3, 1.6]) for (const stay of [5, 10, 15]) for (const side of [-1, 1]) {
    const r = play((t) => ({ ...run(t), dx: side * dx * (clamp((t - 1) / 0.35, 0, 1) - clamp((t - 1 - stay) / 0.35, 0, 1)) }), stay + 4);
    assert.equal(at(r, stay + 0.8), side, `${dx} Rumpflängen, ${stay} s: Seite`); assert.equal(at(r, stay + 2.2), 0, `${dx} Rumpflängen, ${stay} s: Mitte`); assert.equal(at(r, stay + 3.5), 0);
  }
});

test('Langsames Wandern beim Laufen auf der Stelle wechselt die Spur nicht', () => {
  const run = jog(3), r = play((t) => ({ ...run(t), dx: t * 0.05 }), 20); assert.equal(r.log.filter((l) => l.lane).length, 0);
});

test('Tiefes und leichtes Ducken zählt genau einmal, kleines Federn nicht', () => {
  for (const low of [0.4, 0.7]) { const r = play((t) => { const k = clamp((t - 1) / 0.3, 0, 1) * (t < 2.2 ? 1 : 0); return { up: -low * k, crouch: low * k }; }, 4); assert.equal(count(r, 'duck'), 1, `${low}`); assert.equal(count(r, 'jump'), 0); }
  const r = play((t) => { const k = 0.09 * (1 + Math.sin(t * 6)); return { up: -k, crouch: k }; }, 6); assert.equal(count(r, 'duck'), 0);
});

test('Vorbeugen ohne Kniebeuge zählt als Ducken, Nicken nicht', () => {
  // Beim Vorbeugen sinkt der Kopf weit und die Schultern ein wenig, die Hüfte bleibt
  const ducks = (nose, shoulder) => {
    const m = new Motion(0); m.calibrate(1); let n = 0;
    for (let i = 0; i < 150; i++) {
      const t = i / 30, k = clamp((t - 2) / 0.3, 0, 1) * (t < 3.4 ? 1 : 0), [lm, world] = body({}), S = lm[23].y - lm[11].y;
      lm[0].y += nose * S * k; for (const j of [11, 12]) lm[j].y += shoulder * S * k;
      m.update(lm, world, ASPECT, t); n += m.take().filter((e) => e.type === 'duck').length;
    } return n;
  };
  assert.equal(ducks(0.6, 0.3), 1); assert.equal(ducks(0.25, 0), 0);
});

test('Möwen: Ziele steigen mit jedem Level, zu zweit sind sie kleiner', () => {
  for (const n of [1, 2]) for (let k = 2; k <= STAGES.length; k++) assert.ok(goalFor(k, n) > goalFor(k - 1, n));
  for (let k = 1; k <= STAGES.length; k++) assert.ok(goalFor(k, 2) < goalFor(k, 1)); assert.deepEqual(STEPS.length, 3);
});
