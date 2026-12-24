import test from 'node:test';
import assert from 'node:assert/strict';
import { pause, warning, series, dizziness, blocks } from '../src/games/boxing-rules.js';

test('Ruhige Monster greifen schon im ersten Level etwa alle vier Sekunden an, später noch öfter', () => {
  const cycle = (lv, easy) => pause(5.2, lv, easy, 1, 0.5, false) + warning(lv, easy, false) + 0.7;
  assert.ok(cycle(1, true) < 5 && cycle(1, true) > 3.5, `${cycle(1, true)}`); assert.ok(cycle(1, false) < cycle(1, true));
  for (let lv = 1; lv < 12; lv++) assert.ok(cycle(lv + 1, true) <= cycle(lv, true));
});
test('Wilde Monster schlagen deutlich öfter zu wie ruhige', () => {
  const rate = (lv, wild) => { let n = 0, t = 0; for (let k = 0; k < 100; k++) { const c = series(lv, wild, k / 100); n += c; for (let i = 0; i < c; i++) t += warning(lv, true, wild, i > 0) + (wild ? 0.5 : 0.7) + (i ? (wild ? 0.1 : 0.4) : pause(5.2, lv, true, 1, 0.5, wild)); } return n / t; };
  for (let lv = 1; lv < 8; lv++) assert.ok(rate(lv, true) > rate(lv, false) * 1.65, `${lv}: ${rate(lv, true)} ${rate(lv, false)}`);
});
test('Die Vorwarnung bleibt lang genug zum Reagieren', () => { for (let lv = 1; lv < 30; lv++) for (const w of [true, false]) { assert.ok(warning(lv, true, w, true) >= 0.85 && warning(lv, false, w, true) >= 0.7); assert.ok(series(lv, w, 0.999) <= 4 && series(lv, w, 0) >= 1 && dizziness(lv, w) >= 0.9); } });
test('Schläge vor der Warnung zählen, Schläge in den Angriff prallen ab', () => { assert.equal(blocks(0.2, 0), false); assert.equal(blocks(0.5, 0.25), false); assert.equal(blocks(0.7, 0.25), true); });
