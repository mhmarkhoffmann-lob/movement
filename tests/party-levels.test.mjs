// Prüft die zehn Level der Spiele zu viert: node --test tests/party-levels.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALARM, BOAT, NAP, RELAY, WORLDS4, inTime, reach } from '../src/games/party-levels.js';
import { Team, alarms, ends, hurdles, limit, most, naps, river } from '../src/games/party-rules.js';
import { existsSync } from 'node:fs';
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, file = (f) => existsSync(new URL(`../assets/${f}.jpg`, import.meta.url));

test('Jedes Spiel hat zehn Level mit eigener Welt, eigenem Hinweis und Bild', () => {
  for (const [id, L] of Object.entries({ farbalarm: ALARM, monsterstopp: NAP, staffel: RELAY, drachenboot: BOAT })) {
    assert.equal(L.length, 10); assert.equal(new Set(L.map((l) => l.name)).size, 10); assert.equal(new Set(L.map((l) => l.world)).size, 10); assert.equal(new Set(L.map((l) => l.new[1])).size, 10);
    L.forEach((l, k) => { assert.ok(WORLDS4[l.world] && file(WORLDS4[l.world].img), l.world); assert.ok(file(`${id}-${k + 1}`), `${id}-${k + 1}`); });
  }
});
test('Farbalarm: In jedem Level kommt jeder gleich oft dran, das Ziel ist erreichbar und die Zeit wird knapper', () => {
  ALARM.forEach((l, k) => { for (const n of [2, 3, 4]) for (let s = 1; s < 20; s++) { const a = alarms(n, rnd(s * 91), l.plan), c = Array(n).fill(0); a.forEach((q) => q.who.forEach((i) => c[i]++)); assert.ok(c.every((x) => x === c[0]), `${l.name} ${n}: ${c}`); assert.ok(most(a, n) > 200); } if (k) { assert.ok(l.goal > ALARM[k - 1].goal && l.goal < 0.85); assert.ok(limit(0, 10, true, k + 1) < limit(0, 10, true, k)); } });
  assert.ok(limit(10, 10, false, 10) > 2.2);
});
test('Staffel: Hindernisse liegen im Abschnitt und lassen Platz, jedes Team kommt ins Ziel', () => {
  RELAY.forEach((l, k) => {
    const e = ends(l, rnd(k * 17 + 3)), h = hurdles(e, l.set); assert.equal(e.length, l.legs);
    h.forEach((o, i) => { const leg = e.findIndex((q) => q > o.at), from = leg ? e[leg - 1] : 0; assert.ok(o.at - from >= 14 && e[leg] - o.at >= 8, `${l.name} ${o.at}`); if (i) assert.ok(o.at - h[i - 1].at >= 8.9, `${l.name}: ${o.at - h[i - 1].at}`); });
    const T = new Team([0, 1], { end: e, ice: l.ice }); let t = 0; while (!T.done && t < 300) { t += 1 / 30; T.step(1 / 30, t, (i) => i === (T.state === 'change' ? T.mate : T.runner), () => 0.7, l.wind || 0); } assert.ok(T.done, l.name);
  });
});
test('Monster: Es schaut immer lange genug, blinzelt nicht beim ersten Mal und lässt Zeit zum Rennen', () => { NAP.forEach((l, k) => { const nap = naps(rnd(k + 5), l); for (let i = 0; i < 40; i++) { const p = nap(); assert.ok(p.sleep > 1.8, `${l.name} ${p.sleep}`); if (!i) assert.ok(!p.fake); if (!p.fake) assert.ok(p.look >= 1.3); } if (k) { assert.ok(l.still <= NAP[k - 1].still && l.hunt >= NAP[k - 1].hunt); } }); });
test('Drachenboot: Der Fluss hat Platz zum Lenken, die Krake wird immer stärker', () => { BOAT.forEach((l, k) => { const o = river(rnd(k + 9), l); o.forEach((q, i) => i && assert.ok(q.m - o[i - 1].m >= 28)); assert.deepEqual(new Set(o.map((q) => q.kind)), new Set(l.kinds)); if (k) assert.ok(l.hp > BOAT[k - 1].hp && l.slam < BOAT[k - 1].slam); }); });
test('Sterne: Balken und Zeiten', () => { assert.equal(reach(0, [100, 200, 300]), 0); assert.equal(reach(150, [100, 200, 300]), 1.5); assert.equal(reach(900, [100, 200, 300]), 3); assert.deepEqual([110, 99, 80, 70].map((s) => inTime(s, 100)), [0, 1, 2, 3]); });
