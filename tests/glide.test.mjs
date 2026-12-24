// Prüft Blitzgleiter: node --test tests/glide.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Answer, BLINK, Course, FLIP, Orb, STAGES, Steer, gap, lead, measure, offer, opened, points, stars } from '../src/games/glide-rules.js';
import { jog, play } from './sim.mjs';

const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Spielt eine Bewegung ab und liefert, wann die Lenkung eine Richtung meldet
function steer(pose, dir, sec = 3, opt) {
  const base = play(() => ({}), 0.1, opt), s = new Steer(); let first = null, n = 0;
  for (let t = 0; t < sec; t += 1 / 30) { const r = play(() => pose(t), 0.03, opt, base.m, 2.7 + t); s.read(r.m, 1 / 30, r.ev.some((e) => e.type === 'jump')); if (s.ok(dir)) { n++; first ??= t; } }
  return { first, n, s };
}
const ramp = (t, at, len = 0.2) => Math.max(0, Math.min(1, (t - at) / len));

test('Jede Folge beginnt mit allen vier Richtungen und wiederholt keine dreimal', () => {
  for (let k = 1; k < 30; k++) { const c = new Course(rand(k * 77)), l = Array.from({ length: 200 }, (_, i) => c.next(1 + Math.floor(i / 25))); assert.equal(new Set(l.slice(0, 4)).size, 4); for (let i = 2; i < l.length; i++) assert.ok(!(l[i] === l[i - 1] && l[i] === l[i - 2])); }
});
test('Höhere Level sind schneller, bleiben aber zu schaffen', () => {
  for (const easy of [true, false]) for (let n = 1; n < 40; n++) { assert.ok(lead(n + 1, easy) <= lead(n, easy)); assert.ok(gap(n + 1, easy, 'left', 'right') <= gap(n, easy, 'left', 'right')); assert.ok(lead(n, easy) >= 0.8); assert.ok(gap(n, easy, 'up', 'down') >= 1.1); }
});
test('Verzögerung: lange Reaktionen geben mehr Zeit, wenige Messwerte ändern nichts', () => {
  assert.equal(measure([1.2, 1.3], 0.25), 0.25); assert.ok(measure([1.0, 1.1, 1.05, 1.2, 0.9], 0.25) > 0.35); assert.ok(measure([0.5, 0.5, 0.5, 0.5], 0.25) < 0.2); assert.ok(measure([3, 3, 3, 3], 0.25) <= 0.6);
});
test('Schnell reagieren bringt mehr Punkte', () => { assert.equal(points(0.3, 1.6).pts, 100); assert.equal(points(1.6, 1.6).pts, 50); assert.equal(points(null, 1.6).pts, 50); });
test('Lehnen und Seitschritt lenken in die richtige Richtung', () => {
  for (const [q, dir, other] of [[-1, 'left', 'right'], [1, 'right', 'left']]) { const r = steer((t) => ({ dx: q * 0.55 * ramp(t, 0.5) }), dir), w = steer((t) => ({ dx: q * 0.55 * ramp(t, 0.5) }), other); assert.ok(r.first !== null && r.first < 1, `${dir} ${r.first}`); assert.equal(w.n, 0); }
});
test('Hüpfen und Arme hoch steigen, Ducken taucht ab', () => {
  const hop = steer((t) => ({ up: t > 0.5 && t < 0.95 ? Math.sin((t - 0.5) / 0.45 * Math.PI) * 0.5 : 0, knee: [0.1, 0.1] }), 'up'); assert.ok(hop.first !== null && hop.first < 0.9, `hop ${hop.first}`);
  const arms = steer((t) => { const k = ramp(t, 0.5, 0.25); return { l: { x: -0.6, y: 0.85 - k * 1.7 }, r: { x: 0.6, y: 0.85 - k * 1.7 } }; }, 'up'); assert.ok(arms.first !== null && arms.first < 0.95, `arms ${arms.first}`); assert.ok(arms.n < 28, 'Arme oben lassen zählt nicht dauerhaft');
  const duck = steer((t) => { const k = ramp(t, 0.5); return { up: -0.6 * k, crouch: 0.6 * k }; }, 'down'); assert.ok(duck.first !== null && duck.first < 1, `duck ${duck.first}`);
});
test('Ruhig stehen und leicht zappeln lenkt nicht', () => {
  for (const dir of ['left', 'right', 'up', 'down']) { assert.equal(steer((t) => ({ dx: Math.sin(t * 5) * 0.08 }), dir, 5).n, 0, dir); }
});
test('Blitzkugel: nur ein Schlag auf der richtigen Seite trifft', () => {
  const swing = (side, high = 0.3) => { const o = new Orb(1, 1, true), base = play(() => ({}), 0.1); let at = null; for (let t = 0; t < 2; t += 1 / 30) { const k = ramp(t, 0.5, 0.2), h = { x: side * (0.6 + 0.5 * k), y: 0.85 - (0.85 + high) * k }, r = play(() => ({ [side < 0 ? 'l' : 'r']: h }), 0.03, {}, base.m, 2.7 + t); if (at === null && o.hit(r.m, 1 / 30)) at = t; } return at; };
  assert.ok(swing(1) < 0.9 && swing(1) !== null); assert.equal(swing(-1), null); assert.equal(swing(1, -0.6), null);
  const o = new Orb(1, 1, true), m = { hand: { l: { rel: { x: -0.6, y: 0.8 } }, r: { rel: { x: 1.05, y: -0.3 } } } }; for (let k = 0; k < 40; k++) assert.equal(o.hit(m, 0.03), '', 'Hand nur hinhalten zählt nicht');
});
test('Tor-Antwort: früh reagieren reicht, die letzte klare Bewegung zählt', () => {
  const s = new Steer(), a = new Answer('up'), go = (x, y, sec) => { for (let t = 0; t < sec; t += 0.03) { s.x = x; s.y = y; a.read(s, 0.03); } };
  go(0, 0, 0.3); assert.equal(a.ok, false); go(0, -1, 0.2); assert.equal(a.ok, false); go(0, 1, 0.3); go(0, 0, 1); assert.equal(a.ok, true); go(0, -1, 0.2); assert.equal(a.ok, true, 'Abfedern schadet nicht'); go(1, 0, 0.6); assert.equal(a.ok, false);
});
test('Extras: erst Turbo, dann zwei verschiedene zur Wahl, immer mit Angriff', () => {
  for (const two of [false, true]) { assert.deepEqual(offer(0, two), ['turbo']); const seen = new Set(); for (let n = 1; n < 12; n++) { const l = offer(n, two); assert.equal(new Set(l).size, 2); assert.ok(['zap', 'splat'].includes(l[0])); l.forEach((k) => seen.add(k)); } assert.equal(seen.has('splat'), two); assert.equal(seen.size, two ? 5 : 4); }
  assert.ok(!offer(1, true, true).includes('shield'), 'kein zweites Schild');
});

test('Zehn Strecken: Ziele steigen, jede hat eine Besonderheit, Sterne nach Punkten', () => {
  assert.equal(STAGES.length, 10);
  for (let n = 2; n <= 10; n++) assert.ok(STAGES[n - 1].goal > STAGES[n - 2].goal && STAGES[n - 1].new[1]);
  const g = STAGES[4].goal; assert.deepEqual([0, g - 1, g, g * 1.5, g * 2, g * 9].map((p) => stars(5, p)), [0, 0, 1, 2, 3, 3]);
});
test('Freispielen: offen ist nur Level 1 und was auf ein geschafftes folgt', () => {
  assert.deepEqual([1, 2, 3].map((n) => opened(n, {})), [true, false, false]); assert.deepEqual([1, 2, 3, 4].map((n) => opened(n, { 1: 3, 2: 1 })), [true, true, true, false]);
});
test('Jede Strecke bleibt zu schaffen: Abstand, Zeit zum Merken und höchstens drei gleiche Tore', () => {
  STAGES.forEach((S, k) => {
    const seen = new Set();
    for (const easy of [true, false]) for (let q = 1; q < 12; q++) {
      const c = new Course(rand(q * 91 + k), S), l = [];
      for (let i = 0; i < 120; i++) {
        const d = c.next(), now = c.now, s = c.space(k + 1, easy); l.push(d); assert.ok(s >= 0.6 && s < 6, `Abstand ${s}`);
        // Dicht folgen nur gleiche Tore oder die Dreierserie
        if (s < 0.8) assert.equal(c.queue[0].d, d);
        if (now.flip) { assert.notEqual(now.flip, d); assert.ok(i > 1 && !now.blink); }
        for (const x of ['close', 'spin', 'blink', 'flip']) if (now[x]) seen.add(x === 'close' ? now.close : x);
        assert.ok(i < 3 || new Set(l.slice(-4)).size > 1);
      }
    }
    for (const x of ['pair', 'triple', 'spin', 'blink', 'flip']) assert.equal(seen.has(x), !!S[x], `Level ${k + 1}: ${x}`);
  });
  assert.ok(BLINK >= 0.7 && FLIP >= 0.4);
});
