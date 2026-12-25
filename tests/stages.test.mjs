import test from 'node:test';
import assert from 'node:assert/strict';
import { Goal, opened, outcome, stageOf, starsFor, unlockable } from '../src/stages.js';

const app = (open = false) => { const m = {}, no = () => {}; return { m, set: { open, lives: 3 }, store: { get: (k, d) => m[k] ?? d, set: (k, v) => { m[k] = v; } }, ui: { level: no, hearts: no, star: no }, sound: { play: no, say: no } }; };
const list = [{ name: 'Eins', goal: 100 }, { name: 'Zwei', goal: 200, new: ['up', 'Neu'] }, { name: 'Drei', goal: 300, img: 'bild' }];
class Spiel { static id = 'spiel'; static how = [['side', 'So']]; }
unlockable(Spiel, list);

test('Auswahl: erst nur Level 1, danach eines nach dem anderen', () => {
  const a = app(); assert.deepEqual(Spiel.tiles(a).map((t) => t.locked), [false, true, true]);
  const r = outcome(a, 'spiel', 1, 3, 2); assert.deepEqual(r.next, { id: 's2', text: 'Neu: Level 2' }); assert.deepEqual(a.m['spiel.stars'], { 1: 2 });
  assert.deepEqual(Spiel.tiles(a).map((t) => t.locked), [false, false, true]); assert.equal(Spiel.tiles(a)[0].stars, 2); assert.equal(Spiel.tiles(a)[2].img, 'bild');
  assert.deepEqual(Spiel.tiles(app(true)).map((t) => t.locked), [false, false, false]);
  assert.equal(Spiel.note, 'Drei Level'); assert.deepEqual(Spiel.hints('s1'), Spiel.how); assert.deepEqual(Spiel.hints('s2'), [['up', 'Neu']]);
});
test('Ergebnis: Sterne gehen nie verloren, ohne Stern kein neues Level', () => {
  const a = app(); assert.equal(outcome(a, 'spiel', 1, 3, 0).next, null); outcome(a, 'spiel', 1, 3, 3); assert.equal(outcome(a, 'spiel', 1, 3, 0).next.text, 'Weiter: Level 2'); assert.equal(a.m['spiel.stars'][1], 3);
  assert.equal(outcome(a, 'spiel', 3, 3, 1).next, null); assert.equal(outcome(a, 'spiel', 3, 3, 1).title, 'Alle drei geschafft!'); assert.ok(opened(1, {}) && !opened(2, {})); assert.equal(stageOf('s10'), 10);
});
test('Ziel: drei Sterne, einmal erreicht bleiben sie', () => {
  assert.deepEqual([99, 100, 150, 200].map((p) => starsFor(100, p)), [0, 1, 2, 3]);
  const g = new Goal(app(), 0, 'spiel', 1, 100); g.hearts = 1; assert.equal(g.update(50), false); assert.equal(g.update(120), true); assert.equal(g.hearts, g.max); g.update(10); assert.equal(g.stars, 1); assert.equal(g.missing(40), 60);
});
