// Prüft die zehn Level von Lauf, Bowling, Boxen und Möwenjagd: node --test tests/stages-games.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as run from '../src/games/run-rules.js';
import * as bowling from '../src/games/bowling-rules.js';
import * as boxing from '../src/games/boxing-stages.js';
import * as gulls from '../src/games/gulls-rules.js';

const GAMES = { run, bowling, boxing, gulls }, rand = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
test('Jedes Spiel hat zehn Level, Bowling fünfzig, jedes mit höherem Ziel, eigener Neuheit, Bild und Musik', () => {
  const audio = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  for (const [id, { STAGES }] of Object.entries(GAMES)) {
    const n = id === 'bowling' ? 50 : 10; assert.equal(STAGES.length, n, id); assert.equal(new Set(STAGES.map((s) => s.name)).size, n); assert.ok(audio.includes(`pieces('${id}'`));
    STAGES.forEach((s, k) => { assert.ok(existsSync(new URL(`../assets/${id}-${k + 1}.jpg`, import.meta.url)), `${id}-${k + 1}`); if (k) assert.ok((k > 9 || s.goal > STAGES[k - 1].goal) && s.new[1], `${id} ${k + 1}`); });
  }
});
test('Lauf: Hindernisse rücken von Level zu Level dichter zusammen, bleiben aber zu schaffen', () => {
  for (const easy of [true, false]) { let last = 99; for (let n = 1; n <= 10; n++) { let sum = 0, count = 0; for (let seed = 1; seed <= 60; seed++) {
    const l = run.course(seed, easy, n).filter((o) => ['log', 'arch', 'side'].includes(o.type));
    l.forEach((o, i) => { const gap = i ? o.z - l[i - 1].z : 99; assert.ok(gap >= (easy ? 14.9 : 12.9), `Level ${n}: ${gap}`); if (gap < 45) { sum += gap; count++; } if (o.type === 'side') assert.ok(o.free.length && o.blocked.length); }); // größere Lücken gehören dem Verfolger
  } assert.ok(sum / count < last, `Level ${n}: ${sum / count} statt unter ${last}`); last = sum / count; } }
});
test('Bowling: Mauern haben eine Lücke auf der Sternenlinie, Strudel liegen daneben', () => {
  for (let n = 1; n <= 10; n++) for (let k = 1; k < 40; k++) {
    const { stars, blocks, holes } = bowling.layout(n, rand(k * 97)), S = bowling.STAGES[n - 1]; assert.equal(stars.length, bowling.STARS); assert.equal(holes.length, S.holes || 0); assert.ok(blocks.length <= bowling.BLOCKS);
    for (const [x, d] of holes) assert.ok(stars.every(([a, b]) => Math.hypot(a - x, b - d) > 0.9)); for (const [x] of stars) assert.ok(Math.abs(x) <= bowling.EDGE + 0.05);
  }
});
test('Möwen: Helm hält einen Treffer aus, Knallkugeln treffen alles ringsum, Diebe klauen nur ungetroffen', () => {
  const at = (kind, x, y, e) => ({ id: x, kind, x, y, vx: 0, vy: 0, age: 600, baseY: y, amp: 0, turnAt: 0, dazed: -1, size: 1, ...e });
  let s = { ...gulls.newRound(rand(5), 3), targets: [at('near', 500, 500, { helm: 1 })] }; s = gulls.throwAt(s, 500, 500).state; assert.equal(s.targets[0].dazed, -1); assert.equal(s.score, 10); s = gulls.throwAt(s, 500, 500).state; assert.equal(s.targets[0].dazed, 0);
  s = gulls.throwAt({ ...gulls.newRound(rand(5), 6), targets: [at('bomb', 800, 400), at('near', 600, 400), at('near', 1300, 400), at('ball', 780, 420)] }, 830, 380).state; assert.deepEqual(s.targets.filter((t) => t.id !== 780).map((t) => t.dazed), [0, 0, -1]);
  let d = { ...gulls.newRound(rand(9), 4), spawnIn: 1e9, targets: [at('thief', 500, 100, { vy: 300 })] }; for (let i = 0; i < 120; i++) d = gulls.tick(d, 33, rand(3)); assert.equal(d.stolen, 1);
});
test('Boxen: jeder Kampf hat bekannte Gegner und einen eigenen Endgegner', () => {
  assert.equal(new Set(boxing.STAGES.map((s) => s.boss)).size, 10); for (const s of boxing.STAGES) for (const m of [s.boss, ...s.crew]) assert.ok(boxing.MONSTERS[m], m);
});
test('Lauf: Stehen bringt nichts, schnellere Beine zählen je Meter doppelt und dreifach', () => {
  for (const [easy, max] of [[true, 14], [false, 16]]) {
    assert.equal(run.gear(max, 0, easy), 0); assert.equal(run.gear(max * 0.3, 0.2, easy), 1); assert.equal(run.gear(max * 0.55, 0.5, easy), 2); assert.equal(run.gear(max * 0.8, 0.8, easy), 3);
    assert.equal(run.gear(max * 0.47, 0.5, easy, 2), 2); assert.equal(run.gear(max * 0.47, 0.5, easy, 1), 1); // kein Flackern an der Grenze
  }
});
test('Bowling: seitlich getroffen fliegt der Pinguin zum anderen hinüber, von beiden Seiten', () => {
  for (const s of [-1, 1]) for (const off of [0.1, 0.25, 0.4]) {
    const near = { x: s * 0.8, z: 0 }, other = { x: -s * 0.8, z: 0 }, v = bowling.kick(near, { x: near.x + s * off, z: 0.3 }, [near, other], 1, rand(7)), t = (other.x - near.x) / v.x;
    assert.ok(t > 0 && t < 0.4, `${s} ${off}: ${t}`); assert.ok(Math.abs(v.z * t) < 0.4); const y = v.y * t - (bowling.G / 2) * t * t; assert.ok(y > -0.2 && y < 0.4, `Höhe ${y}`);
  }
  assert.equal(bowling.kick({ x: 0.8, z: 0 }, { x: 0.8, z: 0.4 }, [{ x: -0.8, z: 0 }]).to, null); // genau von vorn geht es geradeaus
});
test('Bowling: Schanze trägt über die Schneemänner, Felder liegen auf der Bahn', () => {
  for (let n = 1; n <= 10; n++) for (let k = 1; k < 30; k++) { const { pads, blocks } = bowling.layout(n, rand(k * 53)); assert.equal(pads.length, (bowling.STAGES[n - 1].pads || []).length);
    for (const [kind, x, d] of pads) { assert.ok(Math.abs(x) < 1.2 && d > 13 && d < bowling.LEN - 8, `${kind} ${x} ${d}`); if (kind === 'ramp') { const row = blocks.filter((b) => Math.abs(b[1] - d - 3.6) < 0.01); assert.equal(row.length, 3); assert.ok(bowling.arc(3.6) > 0.7); } } }
});

test('Bowling ab Level 11: Neues ist bei jedem Wurf dabei, nichts liegt aufeinander, alles auf der Bahn', async () => {
  const { LANDS } = await import('../src/games/bowling-lands.js').catch(() => ({})), seen = new Set(); if (LANDS) assert.equal(LANDS.length, 50);
  for (let n = 11; n <= 50; n++) for (let k = 1; k < 80; k++) {
    const S = bowling.course(n), { stars, blocks, holes, pads, hammers, targets, things } = bowling.layout(n, rand(k * 71)); if (S.things.length) assert.equal(things.filter((q) => q[0] === S.things[0]).length > 0, true); things.forEach((q) => seen.add(q[0])); assert.equal(stars.length, S.stars); assert.equal(pads.length, S.pads.length); assert.ok(pads[0], `${n}: ${S.pads[0]}`); assert.ok(blocks.length <= bowling.roomFor(S.slots));
    pads.forEach((q, i) => q && (seen.add(q[0]), assert.equal(q[0], S.pads[i]))); if (S.pads.includes('tramp')) assert.ok(pads.some((q) => q?.[0] === 'tramp'));
    const at = [...pads.filter(Boolean).flatMap((q) => (q[5] ? [q[2], q[5]] : [q[2]])), ...hammers.map((q) => q[0]), ...holes.map((q) => q[1]), ...targets.map((q) => q[1]), ...things.map((q) => q[2])].sort((a, b) => a - b);
    at.forEach((d, i) => { assert.ok(d > 13 && d < S.len - 7, `${n}: ${d}`); if (i) assert.ok(d - at[i - 1] > 1.7, `${n}: ${at}`); }); assert.ok(targets.length <= (S.targets || 0));
    for (const q of pads) if (q) { assert.ok(Math.abs(q[1]) <= 1.25 * S.stretch); if (q[0] === 'tnt') assert.ok(blocks.filter((b) => b[1] === q[2]).every((b) => Math.abs(b[0] - q[1]) > 0.599)); if (q[0] === 'warp') assert.ok(q[5] > q[2] + 5); }
    for (const [x] of [...stars, ...blocks]) assert.ok(Math.abs(x) <= 1.35 * S.stretch);
  }
  assert.deepEqual([...seen].sort(), ['big', 'bolt', 'boost', 'cannon', 'coaster', 'freeze', 'gate', 'gold', 'jet', 'laser', 'loop', 'magnet', 'ramp', 'seek', 'shield', 'spin', 'tnt', 'tower', 'tramp', 'triple', 'twist', 'warp', 'whirl']);
});
test('Bowling: Die Bahn wird ab Level 11 mit jedem Level länger, der Abstand der Sterne bleibt', () => {
  for (let n = 1; n <= 10; n++) { assert.equal(bowling.lengthOf(n), 66); assert.equal(bowling.starsOf(n), 8); }
  for (let n = 11; n <= 50; n++) { const { len, stars: many } = bowling.course(n), { stars } = bowling.layout(n, rand(n)); assert.equal(len, bowling.lengthOf(n - 1) + (n > 30 ? 1 : 2)); assert.ok(many >= bowling.starsOf(n - 1)); for (let i = 1; i < many; i++) { const d = stars[i][1] - stars[i - 1][1]; assert.ok(d >= 5.7 && d < 6.7, `${n}: ${d}`); } assert.ok(stars.every((q) => (q[2] || 0) >= 0)); }
  assert.equal(bowling.lengthOf(30), 106); assert.equal(bowling.starsOf(30), 15); assert.equal(bowling.lengthOf(50), 126);
});
test('Bowling: Schiebetore lassen immer eine Lücke, Achterbahn und Kanone enden auf der Bahn', () => {
  for (let t = 0; t < 12; t += 0.1) for (const home of [-0.9, 0, 0.9]) { const g = bowling.gapAt(home, t); assert.equal(bowling.shut(g, g, bowling.R * 2.1), false); assert.ok(Math.abs(g) + bowling.GATE <= bowling.W / 2); }
  assert.ok(Math.abs(bowling.hills(0)) + Math.abs(bowling.hills(1)) + Math.abs(bowling.shot(1)) < 1e-6); for (let k = 0; k <= 1; k += 0.01) assert.ok(bowling.hills(k) >= 0 && bowling.shot(k) >= 0);
  assert.equal(bowling.swept(0.5, 0, 0, 0.25), true); assert.equal(bowling.swept(0.5, 0, Math.PI / 2, 0.25), false);
});
test('Bowling ab Level 25: Bahn breiter, mehr Pinguine, niemand steht im anderen und alle auf der Bahn', () => {
  assert.equal(bowling.widthOf(24), bowling.W); assert.equal(bowling.pinsOf(24), 10); assert.equal(bowling.course(24).tries, 2); assert.equal(bowling.course(25).tries, 3); assert.equal(bowling.pinsOf(50), 22);
  assert.equal(bowling.icedOf(24), 0); assert.equal(bowling.icedOf(25), 2); assert.ok(bowling.icedOf(50) < bowling.pinsOf(50) / 2);
  for (let n = 25; n <= 50; n++) {
    const many = bowling.pinsOf(n), half = bowling.widthOf(n) / 2 - 0.35; assert.ok(bowling.widthOf(n) > bowling.widthOf(n - 1)); assert.ok(many >= bowling.pinsOf(n - 1));
    for (const kind of ['classic', 'wedge', 'gap', 'train', 'snake', 'wheel', 'dance']) { const { at, slide = 0 } = bowling.pack(kind, many, half); assert.equal(at.length, many, kind); at.forEach((q, i) => { assert.ok(Math.abs(q[0]) + slide <= half + 0.01, `${kind} ${n}`); assert.ok(q[1] >= -0.01 && q[1] <= 2.65, `${kind} ${n}: ${q[1]}`); for (let j = 0; j < i; j++) assert.ok(Math.hypot(q[0] - at[j][0], q[1] - at[j][1]) > 0.36, `${kind} ${n}`); }); }
  }
});
