// Prüft die Spiele für Kleine ohne Grafik: node --test tests/klein.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crowd, Lens, ZOOM } from '../src/crowd.js';
import { Balloons, GIANT, TIME } from '../src/games/ballons-rules.js';
import { GOALS, HOP, PARTY, Puddles, RAIN, Stomp, STEP, TIME as WET } from '../src/games/pfuetzen-rules.js';
import { Pane, sponge, WINDOWS } from '../src/games/fenster-rules.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const W = 32, H = 18, dt = 1 / 60, A = 16 / 9;
// Körper mit 33 Punkten an der gespiegelten Stelle x
const body = (x, S = 0.12) => { const l = Array.from({ length: 33 }, () => ({ x: 1 - x, y: 0.5, visibility: 1 })); for (const [a, b, y] of [[11, 12, 0.4], [23, 24, 0.4 + S]]) { l[a] = { x: 1 - x + 0.03, y, visibility: 1 }; l[b] = { x: 1 - x - 0.03, y, visibility: 1 }; } return l; };
const round = (touch, kids = [{ x: 0, S: 3 }], seed = 5) => { const g = new Balloons(6, rng(seed)), log = []; let t = 0; while (!g.done && t < 200) { t += dt; g.update(dt, W, H, kids, touch(g, t)); log.push(...g.take().map((e) => ({ ...e, t }))); } return { g, t, log }; };

test('Wer im Bild ist, spielt mit und behält seinen Platz, auch wenn jemand geht oder dazukommt', () => {
  const c = new Crowd(4); assert.deepEqual(c.assign([body(0.3)], A, 0), [0, -1, -1, -1]);
  assert.deepEqual(c.assign([body(0.7), body(0.31)], A, 0.05), [1, 0, -1, -1]);
  assert.deepEqual(c.assign([body(0.69)], A, 0.1), [-1, 0, -1, -1]);
  assert.deepEqual(c.assign([body(0.69), body(0.33)], A, 0.5), [1, 0, -1, -1]);
  const five = new Crowd(4).assign([0.1, 0.3, 0.5, 0.7, 0.9].map((x) => body(x)), A, 0); assert.equal(new Set(five).size, 4);
});

test('Die Lupe holt kleine Kinder heran, schneidet aber niemanden ab', () => {
  const f = (x, S) => ({ x, S, top: 0.4 - S * 0.7, low: 0.4 + S * 2.6, y: 0.4 }), L = new Lens(); L.fit(A, A);
  for (let i = 0; i < 900; i++) L.follow([f(0.4, 0.1)], A, dt); assert.ok(L.k > 1.5 && L.k <= ZOOM, L.k); const [x] = L.at(0.4, 0.4); assert.ok(x > 0.3 && x < 0.7);
  for (let i = 0; i < 900; i++) L.follow([f(0.12, 0.13), f(0.88, 0.13)], A, dt); assert.ok(L.k < 1.05, L.k);
  assert.ok(L.x - L.w / 2 >= -1e-9 && L.x + L.w / 2 <= 1 + 1e-9);
});

test('Ballons: Ohne eine einzige Berührung endet die Runde trotzdem mit dem großen Knall', () => {
  const { t, log } = round(() => []); assert.equal(log.filter((e) => e.type === 'pop').length, 0); assert.equal(log.filter((e) => e.type === 'burst').length, 1); assert.ok(t < TIME + GIANT + 7, t);
});

test('Ballons platzen erst, wenn sie gut zu sehen sind, dann bei der leisesten Berührung', () => {
  const still = { id: '0l', a: { x: 0, y: -9 }, b: { x: 0, y: -9 }, r: 40, speed: 0 }, { log } = round(() => [still]), pops = log.filter((e) => e.type === 'pop'); assert.ok(pops.length > 40, pops.length);
  for (const e of pops) assert.ok(e.y > -H / 2 + e.r * 0.8, `${e.y}`); assert.ok(pops.some((e) => e.kind === 'animal') && pops.some((e) => e.kind === 'star') && pops.some((e) => e.kind === 'rainbow'));
});

test('Der Riesenballon hält ein paar Sekunden, auch wenn vier Kinder trommeln', () => {
  for (const n of [1, 2, 4]) {
    const kids = Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * 4, S: 3 })), { log } = round((g, t) => (g.giant ? kids.flatMap((k, i) => ['l', 'r'].map((s) => ({ id: i + s, a: { x: k.x, y: 0 }, b: { x: k.x, y: 1 }, r: 1, speed: 3 }))) : []), kids), a = log.find((e) => e.type === 'giant').t, b = log.find((e) => e.type === 'burst').t; assert.ok(b - a > 3 && b - a < 12, `${n}: ${b - a}`);
  }
});

test('Fenster: Kurze Arme kommen in alle Ecken', () => {
  for (const n of [1, 2]) { const xs = [], ys = []; for (const x of n > 1 ? [0.3, 0.7] : [0.5]) for (const hx of [-1.9, 0, 1.9]) for (const hy of [-1.1, 1.1]) { const s = sponge(x, { x: hx, y: hy }, n); xs.push(s.x); ys.push(s.y); } assert.ok(Math.min(...xs) < 0.1 && Math.max(...xs) > 0.9 && Math.min(...ys) < 0.12 && Math.max(...ys) > 0.88, `${n} ${xs} ${ys}`); }
});

test('Fenster: Wischen macht sauber, und nach 36 Sekunden ist jedes Fenster geschafft', () => {
  const p = new Pane(); assert.ok(!p.done); const n = p.wipe({ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }, A); assert.ok(n > 60); assert.equal(p.wipe({ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }, A), 0); assert.ok(!p.done);
  for (let y = 0; y <= 1; y += 0.15) p.wipe({ x: 0, y }, { x: 1, y }, A); assert.equal(p.share, 1); assert.ok(p.done);
  const idle = new Pane(); idle.t = 36; assert.ok(idle.done); assert.equal(WINDOWS, 4);
});

// Füße als Bildhöhe: 0,9 ist der Boden, S die Rumpflänge
const feet = (pose, sec = 20) => { const r = rng(9), s = new Stomp(), out = []; for (let t = 0; t < sec; t += dt) { const k = s.update(pose(t).map((up) => 0.9 - up * 0.12 + (r() - 0.5) * 0.008), 0.12, false, dt); if (k) out.push(k); } return out; };
const now = (t, every, len) => ((t % every) / len < 1 ? Math.sin(((t % every) / len) * Math.PI) : 0);
test('Pfützen: Kleine Hüpfer und Tritte zählen, Stehen nicht', () => {
  assert.equal(feet(() => [0, 0]).length, 0); const hop = feet((t) => [0.3 * now(t, 2, 0.3), 0.3 * now(t, 2, 0.3)]); assert.ok(hop.length >= 9 && hop.length <= 10, hop.length); assert.ok(hop.every((k) => k === 'hop'));
  const step = feet((t) => [0.35 * now(t, 2, 0.35), 0]); assert.ok(step.length >= 9 && step.every((k) => k === 'step'), `${step}`);
  assert.equal(new Stomp().update([null, null], 0.12, true, dt), 'hop'); // Füße nicht im Bild: der erkannte Sprung genügt
});

const wade = (stomp, kids = [{ i: 0, x: 0, S: 3 }]) => { const g = new Puddles(rng(3)), log = []; let t = 0; while (!g.done && t < 99) { t += dt; g.update(dt, W, kids, stomp(g, t)); log.push(...g.take().map((e) => ({ ...e, t }))); } return { g, t, log }; };
test('Pfützen: Die Runde dauert 60 Sekunden, auch ohne einen einzigen Hüpfer', () => {
  const { g, t, log } = wade(() => []); assert.ok(Math.abs(log.find((e) => e.type === 'end').t - WET) < 0.1 && WET === 60); assert.ok(Math.abs(t - WET - PARTY) < 0.1); assert.equal(g.score, 0); assert.equal(g.stars, 1); assert.ok(Math.abs(log.find((e) => e.type === 'rain').t - (WET - RAIN)) < 0.1);
});
test('Pfützen: Wer nur auf der Stelle hüpft, trifft auch, und Hüpfen bringt mehr als Treten', () => {
  let n = 0; const every = (kind) => (g, t) => (Math.floor(t) > n || t < 0.1 ? ((n = Math.floor(t)), [{ i: 0, x: 0, kind }]) : []), a = wade(every('hop')); n = 0; const b = wade(every('step'));
  assert.ok(a.g.hits > 25, a.g.hits); assert.equal(a.g.score, b.g.score * (HOP / STEP)); assert.ok(a.g.score > GOALS[0] && a.g.stars >= 2); assert.equal(a.g.score, a.log.filter((e) => e.type === 'splash').reduce((q, e) => q + e.value, 0));
  assert.ok(a.log.some((e) => e.kind === 'gold') && a.log.some((e) => e.kind === 'frog') && a.log.some((e) => e.kind === 'rain'));
});
