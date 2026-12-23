// Prüft die Bewegungserkennung mit nachgestellten Kindern: node --test tests/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Motion, assign, framing } from '../src/motion.js';

const ASPECT = 16 / 9;
let seed = 1;
const noise = (s) => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * s; };

// Kind mit Rumpflänge S (Anteil der Bildhöhe). pose(t) liefert die Bewegung.
function body(o, { S = 0.16, x = 0.5, shy = 0.36, legs = true, jitter = 0.0025 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.9 })), w = p.map(() => ({ x: 0, y: 0, z: 0 }));
  const set = (i, dx, dy, v = 0.95) => { p[i] = { x: x - ((o.dx || 0) + dx) * S / ASPECT + noise(jitter), y: shy + (dy - (o.up || 0)) * S + noise(jitter), z: 0, visibility: v }; };
  const L = o.l || { x: -0.6, y: 0.85 }, R = o.r || { x: 0.6, y: 0.85 }, k = o.knee || [0, 0], c = o.crouch || 0;
  set(0, 0, -0.55); set(11, -0.33, 0); set(12, 0.33, 0); set(13, (L.x - 0.33) / 2, L.y / 2); set(14, (R.x + 0.33) / 2, R.y / 2); set(15, L.x, L.y); set(16, R.x, R.y);
  set(23, -0.2, 1); set(24, 0.2, 1);
  const lv = legs ? 0.95 : 0.1;
  set(25, -0.22, 1.85 - k[0] - c * 0.5, lv); set(26, 0.22, 1.85 - k[1] - c * 0.5, lv); set(27, -0.22, 2.7 - k[0] - c, lv); set(28, 0.22, 2.7 - k[1] - c, lv);
  w[11] = { x: 0.13, y: -0.4, z: 0 }; w[12] = { x: -0.13, y: -0.4, z: 0 }; w[23] = { x: 0.08, y: 0, z: 0 };
  w[15] = { x: -L.x * 0.4, y: L.y * 0.4 - 0.4, z: -(L.z || 0) * 0.4 + noise(0.006) }; w[16] = { x: -R.x * 0.4, y: R.y * 0.4 - 0.4, z: -(R.z || 0) * 0.4 + noise(0.006) };
  return [p, w];
}
function play(pose, sec, opt = {}, m = new Motion(0), t0 = 0) {
  const fps = opt.fps || 30, ev = [], log = [];
  if (!t0) { for (let t = 0; t < 2.5; t += 1 / fps) m.update(...body({}, opt), ASPECT, t); m.take(); t0 = 2.5; }
  for (let t = 0; t < sec; t += 1 / fps) { m.update(...body(pose(t), opt), ASPECT, t0 + t); ev.push(...m.take().map((e) => ({ ...e, t }))); log.push({ t, e: m.effort, lane: m.lane, duck: m.duck }); }
  return { m, ev, log, last: log.at(-1), avg: log.filter((l) => l.t > 1.5).reduce((a, l, _, r) => a + l.e / r.length, 0) };
}
const jog = (hz, h = 0.45) => (t) => { const a = Math.min(1, t / 0.6), s = Math.sin(t * Math.PI * hz) * a, y = 0.85 - 0.3 * a; return { knee: [Math.max(0, s) * h, Math.max(0, -s) * h], up: Math.abs(Math.cos(t * Math.PI * hz)) * 0.08 * a, l: { x: -0.5, y: y + s * 0.18 }, r: { x: 0.5, y: y - s * 0.18 } }; };
const count = (r, n) => r.ev.filter((e) => e.type === n).length;

for (const [name, opt] of [['mit Beinen', {}], ['ohne Beine im Bild', { legs: false }], ['weit weg', { S: 0.09, jitter: 0.0018 }], ['nah dran', { S: 0.24, shy: 0.25 }], ['20 Bilder je Sekunde', { fps: 20 }]]) {
  test(`Stehen löst nichts aus, ${name}`, () => { const r = play(() => ({}), 10, opt); assert.ok(r.avg < 0.08, `Tempo ${r.avg}`); assert.equal(r.ev.length, 0); });
  test(`Schnellere Beine laufen schneller, ${name}`, () => {
    const a = play(jog(2), 6, opt), b = play(jog(3), 6, opt), c = play(jog(4), 6, opt);
    assert.ok(a.avg > 0.12 && b.avg > a.avg + 0.08 && c.avg > b.avg + 0.05, `Tempo ${[a, b, c].map((r) => r.avg.toFixed(2))}`);
    for (const r of [a, b, c]) assert.equal(count(r, 'jump') + count(r, 'duck'), 0);
  });
  test(`Hüpfen zählt genau einmal, ${name}`, () => { const r = play((t) => ({ up: t > 1 && t < 1.45 ? Math.sin((t - 1) / 0.45 * Math.PI) * 0.55 : 0 }), 3, opt); assert.equal(count(r, 'jump'), 1); assert.ok(r.ev[0].t < 1.25, `erkannt nach ${r.ev[0].t}`); });
  test(`Hüpfen aus dem Laufen, ${name}`, () => { const j = jog(3); const r = play((t) => (t > 3 && t < 3.5 ? { up: Math.sin((t - 3) / 0.5 * Math.PI) * 0.6 } : j(t)), 6, opt); assert.equal(count(r, 'jump'), 1); });
  test(`Ducken, ${name}`, () => { const r = play((t) => { const k = Math.min(1, Math.max(0, (t - 1) / 0.35)) * (t < 2.5 ? 1 : 0); return { up: -0.7 * k, crouch: 0.7 * k }; }, 4, opt); assert.equal(count(r, 'duck'), 1); assert.equal(count(r, 'jump'), 0); assert.equal(r.last.duck, false); });
  test(`Schritt zur Seite und zurück, ${name}`, () => { const r = play((t) => ({ dx: t > 1 && t < 2.5 ? 0.9 : t > 4 && t < 5.5 ? -0.9 : 0 }), 7, opt); const at = (x) => r.log.find((l) => l.t >= x).lane; assert.deepEqual([at(2), at(3.4), at(5), at(6.5)], [1, 0, -1, 0]); });
  test(`Werfen, ${name}`, () => { const r = play((t) => ({ r: { x: 0.45, y: t < 1 ? 1 : t < 1.25 ? 1 - ((t - 1) / 0.25) * 1.4 : -0.4 } }), 3, opt); assert.equal(count(r, 'throw'), 1); assert.equal(r.ev.find((e) => e.type === 'throw').hand, 'r'); });
  test(`Boxen zur Kamera, ${name}`, () => { const z = (t, o) => Math.max(0, Math.sin(((t + o) % 1) / 0.35 * Math.PI)) * ((t + o) % 1 < 0.35 ? 1.3 : 0); const r = play((t) => ({ l: { x: -0.35, y: 0.1, z: 0.2 + z(t, 0) }, r: { x: 0.35, y: 0.1, z: 0.2 + z(t, 0.5) } }), 6, opt); const n = count(r, 'punch'); assert.ok(n >= 9 && n <= 14, `${n} von 12 Schlägen`); });
}
test('Zwei Spieler behalten ihre Figur, auch wenn die Reihenfolge wechselt', () => {
  const P = [new Motion(0), new Motion(1)], feed = (list, t) => { const map = assign(list.map((b) => b[0]), P, 2, t); map.forEach((j, i) => { if (j >= 0) P[i].update(list[j][0], list[j][1], ASPECT, t); }); };
  // x in Kamerabild: großes x ist gespiegelt links
  for (let i = 0; i < 90; i++) { const a = body({}, { x: 0.7 }), b = body({}, { x: 0.3 }); feed(i % 2 ? [a, b] : [b, a], i / 30); }
  assert.ok(P[0].camX < 0.4 && P[1].camX > 0.6);
  for (let i = 90; i < 150; i++) feed([body({}, { x: 0.3 })], i / 30);
  assert.ok(P[1].camX > 0.6 && P[0].lastSeen < 3.1);
});

test('Allein: wer durchs Bild läuft, übernimmt die Figur nicht', () => {
  const P = [new Motion(0), new Motion(1)]; let wrong = 0;
  for (let i = 0; i < 300; i++) {
    const t = i / 30, list = [body({}, { x: 0.5 })];
    if (i > 60 && i < 240) list.unshift(body({}, { x: 0.05 + (i - 60) / 200, S: 0.27 })); // Erwachsener läuft vorbei
    if (i > 140 && i < 155) list.pop(); // und verdeckt das Kind kurz
    const j = assign(list.map((b) => b[0]), P, 1, t)[0]; if (j < 0) continue;
    if (i > 60 && i < 240 && list.length === 2 && j === 0 || list.length === 1 && i > 140 && i < 155) wrong++;
    P[0].update(list[j][0], list[j][1], ASPECT, t);
  }
  assert.equal(wrong, 0); assert.ok(Math.abs(P[0].camX - 0.5) < 0.05);
});

test('Kamerabild: ganzer Körper ist gut, sonst kommt der passende Hinweis', () => {
  assert.equal(framing(body({}, { S: 0.16, shy: 0.36 })[0]), '');
  assert.equal(framing(body({}, { S: 0.4, shy: 0.4 })[0]), 'Weiter zurück');
  assert.equal(framing(body({}, { S: 0.18, shy: 0.7 })[0]), 'Kamera tiefer kippen');
  assert.equal(framing(body({}, { S: 0.18, shy: 0.08 })[0]), 'Kamera höher kippen');
  assert.equal(framing(body({}, { x: 0.06 })[0]), 'Mehr zur Mitte');
});
