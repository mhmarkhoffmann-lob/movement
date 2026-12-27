// Prüft, dass Zuschauer nie eine Figur steuern: node --test tests/lock.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Motion } from '../src/motion.js';
import { Lock, clothes, sitting } from '../src/lock.js';
import { Crew } from '../src/crew.js';
import { ASPECT, body, reseed } from './sim.mjs';

const RED = [200, 40, 40], BLUE = [40, 60, 200], GREEN = [40, 160, 60], GREY = [120, 120, 120];
// Person im Bild: id, x (gespiegelt, 0 = links), S (Rumpf), sit, hand, Kleidung c
function person({ x = 0.5, S = 0.16, y = 0.36, sit = false, hand = false, pose = {}, c = GREY, id }) {
  const [lm] = body({ ...pose, ...(hand ? { r: { x: 0.5, y: -0.9 } } : {}) }, { x: 1 - x, S, shy: y });
  if (sit) for (const [k, dy] of [[25, 1.2], [26, 1.2], [27, 2], [28, 2]]) lm[k].y = y + dy * S;
  return { lm, c, id };
}
function paint(list) {
  const w = 160, h = 90, data = new Uint8ClampedArray(w * h * 4).fill(90);
  for (const { lm: l, c } of list) for (let y = Math.floor(l[11].y * h) - 1; y <= l[25].y * h + 1; y++) for (let x = Math.floor(Math.min(l[11].x, l[12].x) * w) - 1; x <= Math.max(l[11].x, l[12].x) * w + 1; x++) if (x >= 0 && y >= 0 && x < w && y < h) data.set(c, (y * w + x) * 4);
  return { data, w, h };
}
// at(t) liefert die Personen, vor t = 0 wird zugeordnet. who: je Bild die id je Spieler
function film(n, len, at, { colors = true, fps = 24, cap = 9 } = {}) {
  reseed(5); const L = new Lock(), P = Array.from({ length: n }, (_, i) => new Motion(i)), log = []; L.open(true); let f = 0;
  for (let t = -3; t < len; t += 1 / fps) {
    const list = at(t).slice(0, cap).sort(() => Math.sin(t * 991)), T = t + 10; P.forEach((p) => p.lost(T));
    if (t >= 0 && !L.closed) L.close(P);
    L.observe(list.map((q) => q.lm), ASPECT, T, colors && f++ % 4 === 0 ? paint(list) : null);
    const map = L.assign(P); map.forEach((j, i) => { if (j >= 0) P[i].update(list[j].lm, null, ASPECT, T); }); log.push({ t, who: map.map((j) => (j < 0 ? null : list[j].id)) });
  }
  return { L, P, log, late: log.filter((l) => l.t >= 0), only: (i) => [...new Set(log.filter((l) => l.t >= -1).map((l) => l.who[i]))].filter(Boolean) };
}
const couch = (n = 2, c = GREEN) => [0.25, 0.75, 0.5].slice(0, n).map((x, i) => person({ id: `couch${i}`, x, S: 0.12, y: 0.42, sit: true, c }));

test('Sitzen und Stehen werden unterschieden, Rennen zählt als Stehen', () => { assert.ok(sitting(person({ sit: true }).lm, 0.16) > 0.8); assert.equal(sitting(person({}).lm, 0.16), 0); assert.ok(sitting(person({ pose: { knee: [0.4, 0] } }).lm, 0.16) < 0.3); });

for (const colors of [true, false]) {
  test(`Allein: Leute auf der Couch bekommen die Figur nie, auch nicht, wenn das Kind kurz weg ist (Kleidung ${colors})`, () => {
    const r = film(1, 20, (t) => [...couch(3), ...((t > 5 && t < 7) || (t > 11 && t < 15.5) ? [] : [person({ id: 'kind', x: t > 15.5 ? 0.6 : 0.5, c: RED })])], { colors });
    assert.deepEqual(r.only(0), ['kind']); for (const [a, b] of [[7, 0.6], [15.5, 1.6]]) assert.ok(r.log.find((l) => l.t > a + b).who[0] === 'kind', `nach ${a}`);
  });
  test(`Allein: Das Kind läuft vor der Couch hin und her (Kleidung ${colors})`, () => {
    const r = film(1, 20, (t) => { const x = 0.5 + 0.35 * Math.sin(Math.max(0, t) * 1.3), kid = person({ id: 'kind', x, c: RED }); return [...couch(3).filter((q) => Math.abs(1 - q.lm[0].x - x) > 0.07), kid]; }, { colors });
    assert.deepEqual(r.only(0), ['kind']); assert.ok(r.late.every((l) => l.who[0]));
  });
  test(`Zu zweit: Springt ein Kind aus dem Bild, rückt niemand von der Couch nach (Kleidung ${colors})`, () => {
    const r = film(2, 16, (t) => [...couch(3), person({ id: 'a', x: 0.35, c: RED }), ...(t > 4 && t < 9 ? [] : [person({ id: 'b', x: 0.65, c: BLUE })])], { colors });
    assert.deepEqual([r.only(0), r.only(1)], [['a'], ['b']]); assert.deepEqual(r.log.find((l) => l.t > 10.6).who, ['a', 'b']);
  });
}
test('Ein Erwachsener läuft vorne durchs Bild und verdeckt das Kind', () => {
  const r = film(1, 10, (t) => { const x = -0.1 + (t - 2) * 0.25, on = t > 2 && x < 1.1; return [...couch(1), ...(on ? [person({ id: 'papa', x, S: 0.27, y: 0.3, c: BLUE })] : []), ...(on && Math.abs(x - 0.5) < 0.12 ? [] : [person({ id: 'kind', c: RED })])]; });
  assert.deepEqual(r.only(0), ['kind']); assert.equal(r.late.at(-1).who[0], 'kind');
});
test('Zwei Kinder laufen aneinander vorbei und behalten ihre Figur', () => {
  const r = film(2, 9, (t) => { const k = Math.max(0, Math.min(1, (t - 3) / 1.2)), a = 0.3 + 0.4 * k, b = 0.7 - 0.4 * k, l = [person({ id: 'a', x: a, S: 0.17, c: RED })]; if (Math.abs(a - b) > 0.06) l.push(person({ id: 'b', x: b, S: 0.155, c: BLUE })); return l; });
  assert.deepEqual(r.late.at(-1).who, ['a', 'b']);
});
test('Vor dem Start: Wer die Hand hebt, spielt. Der andere steht nur daneben', () => {
  const r = film(1, 3, (t) => [person({ id: 'papa', x: 0.45, S: 0.2, c: BLUE }), person({ id: 'kind', x: 0.7, S: 0.13, c: RED, hand: t > -2 && t < -1.2 })]);
  assert.equal(r.log.find((l) => l.t > -2.2).who[0], 'papa'); assert.ok(r.late.every((l) => l.who[0] === 'kind'));
});
test('Kind tauschen: Der Spieler setzt sich, ein anderes Kind stellt sich hin', () => {
  const r = film(1, 14, (t) => (t < 4 ? [person({ id: 'a', c: RED }), person({ id: 'b', x: 0.8, S: 0.12, y: 0.42, sit: true, c: BLUE })] : [person({ id: 'a', x: Math.min(0.8, 0.5 + (t - 4) * 0.3), S: 0.12, y: 0.42, sit: t > 5, c: RED }), person({ id: 'b', x: Math.max(0.5, 0.8 - (t - 4) * 0.3), c: BLUE })]));
  assert.equal(r.log.find((l) => l.t > 3.9).who[0], 'a'); assert.equal(r.late.at(-1).who[0], 'b');
});
test('Kind tauschen: Der Spieler geht aus dem Bild, das nächste kommt von der Couch', () => {
  const r = film(1, 14, (t) => [...(t < 4 ? [person({ id: 'a', c: RED })] : []), t < 6 ? person({ id: 'b', x: 0.8, S: 0.12, y: 0.42, sit: true, c: BLUE }) : person({ id: 'b', x: Math.max(0.5, 0.8 - (t - 6) * 0.3), c: BLUE })]);
  assert.ok(r.log.filter((l) => l.t > 4 && l.t < 7).every((l) => l.who[0] !== 'b')); assert.equal(r.late.at(-1).who[0], 'b');
});
test('Zu zweit stehen die Namen von links nach rechts, auch nach einem Tausch vor dem Start', () => {
  const r = film(2, 1, (t) => [person({ id: 'a', x: t < -2 ? 0.3 : 0.7, c: RED }), person({ id: 'b', x: t < -2 ? 0.7 : 0.3, c: BLUE })]); assert.deepEqual(r.late.at(-1).who, ['b', 'a']);
});
test('Alle sitzen: Auch dann bekommt jemand die Figur', () => { const r = film(1, 5, () => [person({ id: 'a', sit: true, S: 0.18 }), person({ id: 'b', x: 0.85, S: 0.1, sit: true })]); assert.deepEqual(r.only(0), ['a']); });
test('Zu viert: Zuschauer bekommen keinen Platz, auch wenn ein Kind fehlt', () => {
  reseed(3); const L = new Lock(), C = new Crew(4); L.open(true); let bad = 0, end;
  for (let t = 0; t < 16; t += 0.05) {
    const list = [...couch(3), ...[0.17, 0.39, 0.61, 0.83].map((x, i) => person({ id: i, x, S: 0.15 }))].filter((q) => !(q.id === 1 && t > 6 && t < 9)); if (t > 2.5 && !L.closed) { L.close([]); C.home(false); }
    L.observe(list.map((q) => q.lm), ASPECT, t); const map = C.assign(list.map((q) => q.lm), ASPECT, t, L), own = map.map((j) => (j < 0 ? null : L.people.find((k) => k.j === j))); L.mark(own.filter(Boolean), own.every(Boolean));
    end = map.map((j) => (j < 0 ? -1 : list[j].id)); if (end.some((q, i) => q !== i && q !== -1)) bad++;
  }
  assert.equal(bad, 0); assert.deepEqual(end, [0, 1, 2, 3]);
});
test('Abgedeckt werden nur Zuschauer, nie ein Spieler', () => {
  const near = couch(1).map((q) => ({ ...q })), r = film(1, 3, (t) => [...near, person({ id: 'kind', x: 0.7, c: RED })]);
  assert.equal(r.L.covers(13, ASPECT, false, false).length, 1);
  const s = film(1, 3, (t) => [person({ id: 'couch', x: 0.62, S: 0.12, y: 0.42, sit: true }), person({ id: 'kind', x: 0.5, c: RED })]); assert.equal(s.L.covers(13, ASPECT, false, false).length, 0);
});
test('Kleidung: ohne Farbbild bleibt sie unbekannt', () => { const q = person({ c: RED }); assert.ok(clothes(q.lm, paint([q])).top[1] > 0.5); });
// Vorbeilaufen: a vorne (Füße tiefer), b hinten. Solange sie sich überdecken, sieht die Kamera nur a. turn: Beide drehen in der Mitte um.
const cross = ({ same = false, turn = false, T = 1.8, stay = false }) => film(2, T + 4, (t) => {
  const u = Math.max(0, Math.min(1, (t - 1.5) / T)), k = turn ? (u < 0.5 ? u : 1 - u) * 0.96 : u, a = 0.3 + 0.4 * k, b = stay ? 0.52 : 0.7 - 0.4 * k, l = [person({ id: 'a', x: a, S: 0.17, y: 0.37, c: RED })];
  if (Math.abs(a - b) > 0.1) l.push(person({ id: 'b', x: b, S: 0.155, y: 0.36, c: same ? RED : BLUE })); return l;
});
for (const same of [false, true]) for (const [name, o] of [['schnell', { T: 0.9 }], ['normal', {}], ['langsam', { T: 3.5 }], ['umgekehrt', { turn: true, T: 2.6 }], ['einer steht', { stay: true }]]) test(`Aneinander vorbei, ${name}, ${same ? 'gleich' : 'verschieden'} angezogen: jeder behält seine Figur`, () => {
  const r = cross({ same, ...o }); assert.deepEqual(r.late.at(-1).who, ['a', 'b']); assert.ok(r.late.filter((l) => l.who[0] === 'b' || l.who[1] === 'a').length <= 6, 'höchstens ein Augenblick vertauscht');
});
test('Der Verdeckte bleibt im Spiel und geht hinter dem Vorderen weiter', () => {
  const L = new Lock(), P = [new Motion(0), new Motion(1)]; L.open(true); let hid = 0;
  for (let t = 0; t < 6; t += 1 / 24) { const k = Math.max(0, Math.min(1, (t - 3) / 1.8)), a = 0.3 + 0.4 * k, b = 0.7 - 0.4 * k, l = [person({ x: a, S: 0.17, y: 0.37, c: RED })]; if (Math.abs(a - b) > 0.1) l.push(person({ x: b, S: 0.155, c: BLUE })); if (t > 2 && !L.closed) L.close(P); L.observe(l.map((q) => q.lm), ASPECT, t, paint(l)); const m = L.assign(P); if (m[1] < 0) { hid++; assert.ok(Math.abs(P[1].lock.hide - b) < 0.1, `${P[1].lock.hide} statt ${b}`); } }
  assert.ok(hid > 5);
});
