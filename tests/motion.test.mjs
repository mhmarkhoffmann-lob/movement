// Prüft die Bewegungserkennung mit nachgestellten Kindern: node --test tests/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Motion, framing } from '../src/motion.js';
import { Lock } from '../src/lock.js';
import { ASPECT, body, count, hopAt, jog, play, reseed, sprint } from './sim.mjs';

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
// Schnelles Rennen ist kein Springen: der häufigste Fehler im ersten Praxistest
for (const [name, opt] of [['mit Beinen', {}], ['ohne Beine im Bild', { legs: false }], ['weit weg', { S: 0.09 }], ['starkes Rauschen', { jitter: 0.005 }], ['20 Bilder je Sekunde', { fps: 20 }]]) {
  test(`Schnelles Rennen ist kein Springen, ${name}`, () => {
    let wrong = 0, min = 0;
    for (const hz of [2.5, 3.5, 4.5, 5.5, 6.5]) for (const bob of [0.08, 0.16, 0.24]) for (const knee of [0.35, 0.7]) { reseed(hz * 100 + bob * 1000 + knee * 10); const r = play(sprint(hz, { bob, knee, seedling: hz }), 8, opt); wrong += count(r, 'jump') + count(r, 'duck') + r.log.filter((l) => l.lane).length; min += 8 / 60; }
    assert.ok(wrong / min < 1, `${wrong} Fehlauslöser in ${min.toFixed(1)} Minuten`);
  });
  test(`Hüpfen mitten im Rennen, ${name}`, () => {
    for (const hz of [2.5, 4.5, 6]) for (const h of [0.4, 0.55]) { const r = play(hopAt(sprint(hz), 4, h), 6, opt), j = r.ev.filter((e) => e.type === 'jump'); assert.equal(j.length, 1); assert.ok(j[0].t > 4 && j[0].t < 4.32, `erkannt nach ${j[0].t - 4}`); }
  });
  test(`Ducken und Seitschritt mitten im Rennen, ${name}`, () => {
    const s = sprint(4.5), d = play((t) => { const k = t > 4 && t < 5 ? Math.min(1, (t - 4) / 0.25) : 0; return k ? { up: -0.7 * k, crouch: 0.7 * k } : s(t); }, 8, opt); assert.equal(count(d, 'duck'), 1); assert.equal(count(d, 'jump'), 0);
    const l = play((t) => ({ ...s(t), dx: s(t).dx + (t > 4 && t < 6 ? 0.95 : 0) }), 9, opt), at = (x) => l.log.find((q) => q.t >= x).lane; assert.deepEqual([3, 5, 7, 8.5].map(at), [0, 1, 0, 0]);
  });
}
test('Abfedern nach dem Sprung ist kein Ducken', () => { const r = play((t) => ({ up: t > 1 && t < 1.4 ? Math.sin((t - 1) / 0.4 * Math.PI) * 0.5 : t >= 1.4 && t < 1.62 ? -0.4 : 0, crouch: t >= 1.4 && t < 1.62 ? 0.4 : 0 }), 3); assert.equal(count(r, 'jump'), 1); assert.equal(count(r, 'duck'), 0); });
test('Zielarm schwenken ist kein Schlag, der andere Arm boxt', () => {
  // Der erste Augenblick zählt nicht: Dort springt der Arm im Test ohne Übergang nach oben
  for (const hz of [0.5, 1, 1.5, 2]) assert.equal(play((t) => ({ l: { x: -0.4 + Math.sin(t * hz * 6.28) * 0.7, y: 0.05 + Math.cos(t * hz * 4) * 0.35, z: 1.1 }, r: { x: 0.5, y: 0.9 } }), 6).ev.filter((e) => e.type === 'punch' && e.t > 0.3 && !(e.soft && e.straight < 0.5)).length, 0);
  const r = play((t) => ({ l: { x: -0.4 + Math.sin(t * 3) * 0.4, y: 0.05, z: 1.1 }, r: { x: 0.4, y: 0.3, z: 0.2 + (t % 1 < 0.35 ? Math.sin((t % 1) / 0.35 * Math.PI) * 1.1 : 0) } }), 8), p = r.ev.filter((e) => e.type === 'punch' && e.t > 0.3 && !(e.soft && e.straight < 0.5)); assert.ok(p.length >= 7 && p.length <= 8 && p.every((e) => e.hand === 'r'), JSON.stringify(p));
});
test('Schläge genau auf die Kamera zu zählen auch bei schwacher Tiefenmessung', () => {
  const r = play((t) => { const u = t % 1, e = u < 0.45 ? Math.sin(u / 0.45 * Math.PI) : 0; return { l: { x: -0.4, y: 0.1, z: 0.4 }, r: { x: 0.38 - 0.12 * e, y: 0.28 - 0.2 * e, z: 0.1 + 0.35 * e } }; }, 8), n = r.ev.filter((e) => e.type === 'punch' && e.t > 0.3).length;
  assert.ok(n >= 7 && n <= 9, `${n} von 8 Schlägen`);
});
test('Zwei Spieler behalten ihre Figur, auch wenn die Reihenfolge wechselt', () => {
  const P = [new Motion(0), new Motion(1)], L = new Lock(), feed = (list, t) => { L.observe(list.map((b) => b[0]), ASPECT, t); const map = L.assign(P); map.forEach((j, i) => { if (j >= 0) P[i].update(list[j][0], list[j][1], ASPECT, t); }); };
  // x in Kamerabild: großes x ist gespiegelt links
  for (let i = 0; i < 90; i++) { const a = body({}, { x: 0.7 }), b = body({}, { x: 0.3 }); feed(i % 2 ? [a, b] : [b, a], i / 30); }
  assert.ok(P[0].camX < 0.4 && P[1].camX > 0.6);
  for (let i = 90; i < 150; i++) feed([body({}, { x: 0.3 })], i / 30);
  assert.ok(P[1].camX > 0.6 && P[0].lastSeen < 3.1);
});

test('Allein: wer durchs Bild läuft, übernimmt die Figur nicht', () => {
  const P = [new Motion(0)], L = new Lock(); let wrong = 0;
  for (let i = 0; i < 300; i++) {
    const t = i / 30, list = [body({}, { x: 0.5 })];
    if (i > 60 && i < 240) list.unshift(body({}, { x: 0.05 + (i - 60) / 200, S: 0.27 })); // Erwachsener läuft vorbei
    if (i > 140 && i < 155) list.pop(); // und verdeckt das Kind kurz
    L.observe(list.map((b) => b[0]), ASPECT, t); if (i === 50) L.close(P); const j = L.assign(P)[0]; if (j < 0) continue;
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
const flicks = (r, h) => r.ev.filter((e) => e.type === 'flick' && e.t > 0.3 && e.hand === h).length;
test('Schwung der freien Hand nach oben oder außen zählt genau einmal, ganz ohne Tiefe', () => {
  for (const [dx, dy] of [[0, -0.8], [0.7, 0], [0.4, -0.6]]) for (const len of [0.35, 0.5, 0.8]) {
    const r = play((t) => { const u = t % 1.2, e = u < len ? Math.sin(u / len * Math.PI) : 0; return { l: { x: -0.2, y: 0.05 }, r: { x: 0.2 + dx * e, y: 0.25 + dy * e } }; }, 12, { fps: 24 });
    const n = flicks(r, 'r'); assert.ok(n >= 9 && n <= 10, `${dx} ${dy} ${len}: ${n} von 10`); assert.equal(flicks(r, 'l'), 0);
  }
});
test('Ruhig gehaltene und langsam bewegte freie Hand wirft nicht', () => {
  const r = play((t) => ({ l: { x: -0.4 + Math.sin(t * 3) * 0.6, y: 0.05 }, r: { x: 0.35 + Math.sin(t * 1.7) * 0.12, y: 0.3 + Math.sin(t * 1.3) * 0.2 }, dx: Math.sin(t * 2) * 0.3 }), 20);
  assert.equal(flicks(r, 'r'), 0);
});
test('Vertauschte Hände für ein paar Bilder lösen keinen Wurf aus', () => {
  const r = play((t) => { const a = { x: -0.5, y: -0.1 }, b = { x: 0.35, y: 0.45 }, swap = t % 1 > 0.5 && t % 1 < 0.65; return swap ? { l: b, r: a } : { l: a, r: b }; }, 10);
  assert.equal(flicks(r, 'r') + flicks(r, 'l'), 0);
});
// Zweiter Praxistest: schnelle, flache Schritte wurden kaum gezählt
for (const fps of [30, 20, 12]) for (const smooth of [0, 0.08]) test(`Schnellere Beine sind immer schneller, auch mit flachen Schritten, ${fps} Bilder, Glättung ${smooth}`, () => {
  for (const knee of [0.1, 0.22, 0.6]) {
    const e = [1.5, 2.5, 3.5, 4.5].map((hz) => { reseed(hz * 10); return play(sprint(hz, { knee, bob: 0.07, seedling: hz }), 7, { fps, smooth }); });
    e.forEach((r, i) => { assert.ok(Math.abs(r.m.cadence - (1.5 + i)) < 0.35, `${1.5 + i} Schritte, gemessen ${r.m.cadence.toFixed(1)}`); if (i) assert.ok(r.avg > e[i - 1].avg + 0.05); });
  }
});
test('Antritt und Stopp wirken in unter einer Sekunde', () => {
  const a = sprint(2.5, { knee: 0.2 }), b = sprint(5, { knee: 0.2 }), r = play((t) => (t < 4 ? a(t) : t < 8 ? b(t) : {}), 10, { fps: 24, smooth: 0.06 }), at = (x) => r.log.find((l) => l.t >= x).e;
  assert.ok(at(4.9) > at(3.9) + 0.25, `${at(3.9)} ${at(4.9)}`); assert.ok(at(8.9) < 0.3, `${at(8.9)}`);
});
