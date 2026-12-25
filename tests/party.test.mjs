// Prüft die Spiele für mehrere: node --test tests/party.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crew, FRONT, cuts, join } from '../src/crew.js';
import { Crewbeat, LEGS, STILL, Stroke, Team, Watch, alarms, changePoints, limit, river, speedPoints } from '../src/games/party-rules.js';
import { ASPECT, body, reseed } from './sim.mjs';

const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// Kinder auf ihren Plätzen, x gespiegelt von links nach rechts, S ist die Rumpflänge
const XS = [0.17, 0.39, 0.61, 0.83];
const kid = (x, S) => body({}, { x: 1 - x, S, shy: 0.4, jitter: 0.0015 });
function film(frames, { n = 4, fps = 20 } = {}) {
  const crew = new Crew(n), log = []; let t = 0;
  for (; t < 1.5; t += 1 / fps) crew.assign(XS.slice(0, n).map((x) => kid(x, 0.14)[0]), ASPECT, t);
  crew.home(false); const t0 = t;
  for (; t < t0 + frames.len; t += 1 / fps) { const l = frames.at(t - t0), order = l.map((_, i) => i).sort(() => Math.sin(t * 991) - 0.1), map = crew.assign(order.map((i) => l[i].lm), ASPECT, t); log.push({ t: t - t0, who: map.map((j) => (j < 0 ? -1 : l[order[j]].id)), front: crew.slots.map((s) => s.front), move: crew.slots.map((s) => s.move) }); }
  return { crew, log };
}
const line = (over = {}, drop = []) => XS.map((x, id) => { const o = over[id] || {}; return { id, lm: kid(o.x ?? x, o.S ?? 0.14)[0] }; }).filter((q) => !drop.includes(q.id));

test('Jedes Kind behält seinen Platz, wenn eins geradeaus nach vorne rennt und zurückkommt', () => {
  for (let k = 0; k < 4; k++) for (const pull of [0, 0.4]) {
    reseed(k * 10 + 3); const a = (t) => Math.max(0, Math.min(1, t < 3 ? t / 0.8 : 1 - (t - 3) / 0.8)), r = film({ len: 5, at: (t) => line({ [k]: { S: 0.14 * (1 + 0.6 * a(t)), x: XS[k] + (0.5 - XS[k]) * pull * a(t) } }) });
    for (const l of r.log) assert.ok(l.who.every((w, i) => w === i || w < 0), `Kind ${k}, ${l.t.toFixed(2)}: ${l.who}`);
    const mid = r.log.find((l) => l.t > 2); assert.deepEqual(mid.front.map((f, i) => (f ? i : -1)).filter((i) => i >= 0), [k]); assert.ok(r.log.at(-1).front.every((f) => !f));
  }
});
test('Wer beim Vorrennen andere verdeckt, wird nicht verwechselt, und die Verdeckten kommen auf ihren Platz zurück', () => {
  const r = film({ len: 6, at: (t) => { const a = Math.max(0, Math.min(1, t < 3 ? t : 4 - t)); return line({ 1: { S: 0.14 * (1 + 0.7 * a), x: 0.39 + 0.12 * a } }, a > 0.6 ? [2] : []); } });
  assert.ok(r.log.every((l) => l.who.every((w, i) => w === i || w < 0))); assert.deepEqual(r.log.at(-1).who, [0, 1, 2, 3]);
});
test('Zwei rennen gleichzeitig', () => { const r = film({ len: 2, at: (t) => line({ 0: { S: 0.14 * (1 + Math.min(0.5, t)) }, 3: { S: 0.14 * (1 + Math.min(0.5, t)) } }) }); assert.deepEqual(r.log.at(-1).front, [true, false, false, true]); });
test('Nach einem Platztausch gehört die Farbe wieder zum Platz', () => {
  const r = film({ len: 5, at: (t) => { const k = Math.min(1, t / 1.5), q = Math.sin(k * Math.PI) * 0.02; return line({ 1: { x: 0.39 + 0.22 * k, S: 0.14 + q }, 2: { x: 0.61 - 0.22 * k, S: 0.14 - q } }); } });
  assert.deepEqual(r.log.at(-1).who, [0, 2, 1, 3]);
});
test('Ruhig stehen ist deutlich weniger Bewegung als laufen', () => {
  const still = film({ len: 3, at: () => line() }), run = film({ len: 3, at: (t) => XS.map((x, id) => { const s = Math.sin(t * 9 + id); return { id, lm: body({ knee: [Math.max(0, s) * 0.4, Math.max(0, -s) * 0.4], l: { x: -0.5, y: 0.6 + s * 0.2 }, r: { x: 0.5, y: 0.6 - s * 0.2 } }, { x: 1 - x, S: 0.14, shy: 0.4, jitter: 0.0015 })[0] }; }) });
  const top = Math.max(...still.log.slice(10).flatMap((l) => l.move)); assert.ok(top < 0.6, `ruhig ${top}`);
  // Genau so prüft das Monster: Auf „Leicht“ und „Schwer“ fällt jeder Läufer in gut einer Sekunde auf, kein Stehender
  for (const lim of [STILL.easy, STILL.hard]) { const a = new Watch(lim, 0), b = new Watch(lim, 0); let seen = 0, wrong = 0; run.log.slice(20, 45).forEach((l) => l.move.forEach((m, i) => { seen += b.step(1 / 20, i, m); })); still.log.slice(10).forEach((l) => l.move.forEach((m, i) => { wrong += a.step(1 / 20, i, m); })); assert.deepEqual([seen, wrong], [4, 0]); }
});
test('Zwei Bildausschnitte: Doppelte zählen einmal, alle vier bleiben', () => {
  const w = 640, h = 360, [a, b] = cuts(w, h); assert.deepEqual([a, b], [0, 280]);
  const all = [0.15, 0.4, 0.51, 0.85].map((x) => body({}, { x, S: 0.14, shy: 0.4 })), part = (left) => { const l = all.filter(([p]) => { const x = (p[11].x + p[12].x) / 2 * w - left; return x > 15 && x < h - 15; }); return { left, poses: l.map(([p]) => p.map((q) => ({ ...q, x: (q.x * w - left) / h }))), world: l.map(([, q]) => q) }; };
  const r = join([part(a), part(b)], h, w); assert.equal(r.poses.length, 4); assert.equal(r.world.length, 4);
  const xs = r.poses.map((p) => (p[11].x + p[12].x) / 2).sort(); [0.15, 0.4, 0.51, 0.85].forEach((x, i) => assert.ok(Math.abs(xs[i] - x) < 0.02));
});
test('Farbalarm: alle kommen gleich oft dran, nie jemand zweimal nacheinander allein', () => {
  for (const n of [2, 3, 4]) for (let s = 1; s < 60; s++) {
    const l = alarms(n, rnd(s * 77)), c = Array(n).fill(0); l.forEach((a) => a.who.forEach((i) => c[i]++)); assert.ok(c.every((x) => x === c[0]), `${n}: ${c}`); assert.ok(l.length >= 14 && l.length <= 31, `${l.length}`);
    l.forEach((a, k) => { const b = l[k - 1]; assert.ok(new Set(a.who).size === a.who.length); if (b && a.who.length === 1 && b.who.length === 1) assert.notEqual(a.who[0], b.who[0]); });
  }
  assert.ok(limit(0, 10, true) > limit(9, 10, true)); assert.equal(speedPoints(0.9), 100); assert.equal(speedPoints(9), 30);
});
test('Staffel: Ohne Wechsel geht es nicht weiter, mit Wechsel bis ins Ziel, beide laufen gleich oft', () => {
  const T = new Team([0, 1]); let t = 0; const step = (front, sec, eff = 0.8) => { const ev = []; for (let k = 0; k < sec * 60; k++) { t += 1 / 60; const e = T.step(1 / 60, t, (i) => front === i, () => eff); if (e) { ev.push(e.type); if (e.type === 'change') return ev; } } return ev; };
  step(0, 60); assert.equal(T.state, 'change'); const d = T.d; step(0, 5); assert.ok(T.d - d < 8 && T.leg === 0); const runs = [0, 0];
  for (let k = 0; k < LEGS + 2 && !T.done; k++) { runs[T.on]++; const next = T.state === 'change' ? T.mate : T.runner; step(-1, 0.4); step(next, 60); }
  assert.ok(T.done > 0); assert.equal(T.leg, LEGS - 1); assert.ok(changePoints(1) > changePoints(4));
});
test('Monster: Wer steht, bleibt sicher, wer sich bewegt, wird einmal erwischt', () => {
  const W = new Watch(1, 0.8); let hits = [0, 0]; for (let k = 0; k < 180; k++) { W.t += 1 / 60; [0.35, 2.5].forEach((m, i) => { if (W.step(1 / 60, i, m)) hits[i]++; }); } assert.deepEqual(hits, [0, 1]);
  const V = new Watch(1, 0.8); let early = 0; for (let k = 0; k < 45; k++) { V.t += 1 / 60; if (V.step(1 / 60, 0, 3)) early++; } assert.equal(early, 0);
});
test('Drachenboot: Schläge zählen einmal, zusammen ist mehr wert als durcheinander', () => {
  for (const hz of [0.8, 1.2, 1.8]) { const s = new Stroke(); let c = 0; for (let t = 0; t < 10; t += 1 / 25) if (s.push(0.3 + 0.4 * Math.sin(t * hz * 6.283) + Math.sin(t * 97) * 0.03, t)) c++; assert.ok(Math.abs(c - 10 * hz) <= 1.5, `${hz}: ${c}`); }
  const quiet = new Stroke(); let q = 0; for (let t = 0; t < 10; t += 1 / 25) if (quiet.push(0.8 + Math.sin(t * 31) * 0.05, t)) q++; assert.equal(q, 0);
  const play = (off) => { const b = new Crewbeat(4); let all = 0; for (let f = 0; f < 600; f++) { const t = f / 60; for (let i = 0; i < 4; i++) if (Math.round((t - i * off) * 60) % 60 === 0) b.add(i, t); if (b.take(t)?.all) all++; } return all; }; assert.ok(play(0.05) >= 9); assert.ok(play(0.25) < 2);
});
test('Fluss: Hindernisse stehen weit genug auseinander', () => { const l = river(rnd(5)); l.forEach((o, k) => k && assert.ok(o.m - l[k - 1].m >= 28)); assert.ok(new Set(l.map((o) => o.kind)).size === 3); assert.ok(FRONT > 1.25); });

test('Wer beim Einmessen zu weit vorne stand, wird nach ein paar Sekunden trotzdem beim Vorrennen erkannt', () => {
  // Eingemessen wird mit 0,14, der richtige Platz liegt weiter hinten bei 0,108
  const r = film({ len: 14, at: (t) => line({ 2: { S: t > 10 && t < 12 ? 0.108 * 1.55 : 0.108 } }) }), at = (s) => r.log.find((l) => l.t > s).front;
  assert.deepEqual(at(9), [false, false, false, false]); assert.deepEqual(at(11.5), [false, false, true, false]); assert.ok(at(13.5).every((f) => !f));
});
