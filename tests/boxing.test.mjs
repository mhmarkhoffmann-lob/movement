import test from 'node:test';
import assert from 'node:assert/strict';
import { pause, warning, twice, dizziness, blocks } from '../src/games/boxing-rules.js';

test('Monster greifen schon im ersten Level etwa alle vier Sekunden an, später noch öfter', () => {
  const cycle = (lv, easy) => pause(5.2, lv, easy, 1) + warning(lv, easy) + 0.7;
  assert.ok(cycle(1, true) < 5 && cycle(1, true) > 3.5, `${cycle(1, true)}`); assert.ok(cycle(1, false) < cycle(1, true));
  for (let lv = 1; lv < 12; lv++) assert.ok(cycle(lv + 1, true) <= cycle(lv, true));
});
test('Die Vorwarnung bleibt lang genug zum Reagieren', () => { for (let lv = 1; lv < 30; lv++) { assert.ok(warning(lv, true) >= 1.05 && warning(lv, false) >= 0.9); assert.ok(twice(lv) <= 0.5 && dizziness(lv) >= 1.5); } });
test('Schläge vor der Warnung zählen, Schläge in den Angriff prallen ab', () => { assert.equal(blocks(0.2, 0), false); assert.equal(blocks(0.5, 0.25), false); assert.equal(blocks(0.7, 0.25), true); });
