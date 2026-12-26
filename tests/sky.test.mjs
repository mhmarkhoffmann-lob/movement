// Prüft Wolkenjäger ohne Grafik: node --test tests/sky.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ELITE, HABIT, MORE as SPECIAL, MOVE, NAMES, PLAN } from '../src/games/sky-foes.js';
import { BOSS, Helm, KINDS, MORE, SIDE, STAGES, Sky, WAVES, armada, gap, gifts, goals, speed, tough } from '../src/games/sky-rules.js';
import { CHIEFS, chiefOf } from '../src/games/sky-stages.js';
import { GEAR, OFFERS, STEPS, buy, buyable, offers, welcome } from '../src/games/sky-gear.js';
import { ASPECT, play } from './sim.mjs';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// Künstliches Kind: reagiert verspätet, trifft die Höhe nur ungefähr, weicht mal besser und mal schlechter aus
export function kid(n, seed, { players = 1, skill = 0.6, easy = true, lag = 0.55, lives = 3, idle = false, own = {} } = {}) {
  const r = rng(seed), g = new Sky(r, n, { players, easy, lives, own }), dt = 1 / 60, past = g.pilots.map(() => []), aim = g.pilots.map(() => ({ x: 0, next: 0 }));
  while (!g.over && g.t < 190) {
    g.pilots.forEach((p, i) => {
      if (idle) return; const a = aim[i];
      if (g.t > a.next) { a.next = g.t + 0.25 + (1 - skill) * 0.5; let x = a.x, best = 1e9;
        for (const f of [...g.targets(), ...g.items]) { const d = Math.abs(f.x - p.x) - f.y * 0.15 - (f.kind === 'gold' || g.items.includes(f) ? 9 : 0); if (f.y > p.y && d < best) { best = d; x = f.x; } }
        const bad = [...g.bullets, ...g.foes.filter((f) => f.kind !== 'gold' && f.kind !== 'tower' && f.kind !== 'tank')].find((b) => Math.abs(b.y + b.vy * 0.6 - p.y) < 4 && Math.abs(b.x + b.vx * 0.6 - p.x) < 2.6); if (bad && r() < skill) x = p.x + (bad.x + bad.vx * 0.6 > p.x ? -5 : 5);
        if (g.boss?.laser && r() < skill && Math.abs(g.boss.x - p.x) < 4) x = g.boss.x + (g.boss.x > 0 ? -6.5 : 6.5);
        const w = g.walls.find((q) => q.y > p.y && q.y < p.y + 14); if (w && !g.clear(w, x)) { const [c, d] = w.gaps.reduce((m, q) => (Math.abs(q[0] - p.x) < Math.abs(m[0] - p.x) ? q : m)); x = c + (r() - 0.5) * d * (0.9 - skill * 0.5); }
        a.x = Math.max(-SIDE, Math.min(SIDE, x + (r() - 0.5) * 4 * (1.6 - skill))); if (g.bullets.length > 8 && r() < 0.2) g.bomb(i); if (r() < 0.35) g.box(i, 'l'); }
      past[i].push(a.x); const x = past[i].length > lag * 60 ? past[i].shift() : p.home; p.in = x > p.home ? (x - p.home) / (SIDE - p.home) : (x - p.home) / (SIDE + p.home); });
    g.step(dt); g.take();
  }
  return g;
}
// Ganze Reise: kauft zwischen den Leveln immer das Billigste, wiederholt verlorene Level
export function trip(seed, o = {}, log = () => {}, last = 50) {
  let own = {}, coins = 0, tries = 0; for (let n = 1; n <= last; n++) for (let t = 0; t < 8; t++) {
    for (;;) { const c = offers(n, own).filter((x) => x.cost <= coins)[0]; if (!c) break; ({ own, coins } = buy(c.id, own, coins)); }
    const g = kid(n, seed * 1000 + n * 7 + t, { ...o, own }); coins += g.coins; tries++; log(n, g, own, coins, t); if (g.state === 'won') break; }
  return { own, tries };
}

test('Die ganze Reise durch fünfzig Level ist zu schaffen, auch mit ungeschickten Kindern', () => {
  for (const [players, skill] of [[1, 0.15], [2, 0.5]]) { const r = trip(3, { players, skill, lag: 0.8 - skill * 0.4 }, (n, g, own, coins, t) => { assert.ok(g.t < WAVES + g.limit + 14, `Level ${n}: ${g.t}`); assert.ok(g.state === 'won' || t < 2, `Level ${n}, ${players} Kinder: dreimal verloren`); }); assert.ok(r.tries < 60, `${r.tries} Versuche`); assert.ok(Object.values(r.own).reduce((a, b) => a + b, 0) > 45, 'genug Münzen für viele Waffen'); }
});
test('Auch ohne Einkäufe sind die ersten zehn Level zu schaffen', () => { for (let n = 1; n <= 10; n++) { let won = 0; for (let s = 1; s <= 4; s++) won += kid(n, s * 77).state === 'won'; assert.ok(won >= 3, `Level ${n}: ${won} von 4`); } });
test('Geschickte Kinder holen mehr Punkte und mehr Sterne als ungeschickte', () => {
  const mean = (skill) => { let p = 0, m = 0; for (let s = 1; s < 37; s++) { const g = kid(1 + s % 6, s * 31, { skill, lag: 0.8 - skill * 0.4 }); p += g.pilots[0].points; m += g.medals; } return [p, m]; };
  const [a, x] = mean(0.1), [b, y] = mean(0.95); assert.ok(b > a * 1.08, `${a} ${b}`); assert.ok(y > x, `${x} ${y}`);
});
test('Wer gar nichts tut, bekommt nicht alle Sterne', () => { for (let s = 1; s < 6; s++) assert.ok(kid(1, s * 5, { idle: true }).medals < 3); });
test('Ein Treffer kostet ein Herz, danach ist man kurz geschützt; ohne Herzen kommt man zurück', () => {
  const g = new Sky(rng(3), 1); const p = g.pilots[0]; g.hurt(p); assert.equal(p.hearts, 3, 'am Anfang geschützt'); p.guard = 0; g.hurt(p); g.hurt(p); assert.equal(p.hearts, 2);
  p.guard = 0; g.hurt(p); p.guard = 0; g.hurt(p); assert.ok(p.out > 0); for (let k = 0; k < 260; k++) g.step(1 / 60); assert.equal(p.out <= 0, true); assert.equal(p.hearts, 3);
  const free = new Sky(rng(3), 1, { lives: 0 }), q = free.pilots[0]; for (let k = 0; k < 9; k++) { q.guard = 0; free.hurt(q); } assert.equal(q.out, 0);
});
test('Schild fängt einen Treffer ab, Bombe räumt Geschosse weg', () => {
  const g = new Sky(rng(4), 3), p = g.pilots[0]; p.guard = 0; p.shield = 5; g.hurt(p); assert.equal(p.hearts, 3); assert.equal(p.shield, 0);
  g.spit(0, 0, 0, 1); assert.equal(g.bomb(0), true); assert.equal(g.bullets.length, 0); assert.equal(p.bombs, 0); p.bombT = 0; assert.equal(g.bomb(0), false);
});
test('Das Flugzeug steht da, wo das Kind steht, und bleibt dort', () => {
  const helm = new Helm(), { m } = play(() => ({}), 0.1); helm.read(m, ASPECT, true); assert.ok(Math.abs(helm.x) < 0.05);
  const go = (dx, sec) => { play(() => ({ dx }), sec, {}, m, m.lastSeen + 1 / 30); return helm.read(m, ASPECT).x; };
  assert.ok(go(1.5, 1) > 0.85); assert.ok(go(1.5, 12) > 0.85, 'wandert nicht zurück'); assert.ok(go(-0.75, 1) < -0.35); assert.ok(Math.abs(go(0, 1)) < 0.08);
});
test('Schritte zur Seite lösen keinen Sprung aus', () => { const r = play((t) => ({ dx: Math.sin(t * 2.5) * 1.3, up: Math.abs(Math.sin(t * 5)) * 0.05, knee: [Math.max(0, Math.sin(t * 5)) * 0.2, Math.max(0, -Math.sin(t * 5)) * 0.2] }), 10); assert.equal(r.ev.filter((e) => e.type === 'jump').length, 0); });
test('Boxen schießt eine Rakete mit kurzer Pause', () => { const g = new Sky(rng(9), 1); g.pilots[0].y = -6; assert.ok(g.box(0, 'l')); assert.ok(!g.box(0, 'r')); assert.equal(g.rockets.length, 1); });
test('Jedes Level ist schwerer als das davor', () => {
  const rate = (n, own, m) => { let q = 0; for (let s = 1; s <= m; s++) q += kid(n, s * 91, { skill: 0.7, own }).rate; return q / m; }, first = Array.from({ length: 10 }, (_, k) => rate(k + 1, {}, 12));
  for (let k = 1; k < 10; k++) assert.ok(first[k] < first[k - 1] + 0.05, `Level ${k + 1}: ${first.map((q) => q.toFixed(2))}`); assert.ok(first.at(-1) < first[0] - 0.25);
  for (let n = 11; n <= 50; n++) assert.ok(tough(n) > tough(n - 1) && gap(n) < gap(n - 1) && speed(n) > speed(n - 1), `Level ${n}`); for (let n = 2; n <= 50; n++) assert.ok(armada(n) > armada(n - 1));
  const own = Object.fromEntries(GEAR.slice(0, 14).map((g) => [g.id, 1])), late = [11, 21, 31, 41].map((n) => (rate(n, own, 3) + rate(n + 4, own, 3)) / 2); for (let k = 1; k < 4; k++) assert.ok(late[k] < late[k - 1], late.map((q) => q.toFixed(2)).join());
  for (const two of [false, true]) for (let n = 2; n <= STAGES.length; n++) assert.ok(goals(n, two)[1] > goals(n, two)[0] && goals(n, two)[0] > 0.5);
});
test('Fünfzig Level: Namen, Gegner, Endgegner und Bilder sind vollständig, alle zehn Level warten mehrere Endgegner', () => {
  assert.equal(STAGES.length, 50); assert.equal(new Set(STAGES.map((s) => s.name)).size, 50); const seen = new Set();
  STAGES.forEach((s, k) => { for (const f of s.foes) { assert.ok(KINDS[f] || f === 'wall', f); seen.add(f); } for (const b of s.bosses) assert.ok(CHIEFS[b.split(':')[0]] && chiefOf(b).attacks.length > 1, b); assert.ok(s.new[1]); if (k % 10 === 9) assert.ok(s.bosses.length > 1, s.name); assert.ok(existsSync(new URL(`../assets/sky-tile-${k + 1}.jpg`, import.meta.url)), k + 1); });
  for (const k in KINDS) if (!['gold', 'chip', 'mini'].includes(k)) assert.ok(seen.has(k), k); assert.ok(new Set(gifts(50)).size > gifts(1).length / 2 && !gifts(1).includes('storm'));
});
test('Werkstatt: Angebote passen zum Level, Kaufen kostet Münzen, mehr als drei Stufen gibt es nicht', () => {
  assert.equal(GEAR.length, 24); for (const g of GEAR) { assert.equal(g.price.length, STEPS); assert.ok(g.price[1] > g.price[0] && g.price[2] > g.price[1]); assert.ok(existsSync(new URL(`../assets/sky-gear-${g.id}.jpg`, import.meta.url)), g.id); }
  assert.deepEqual(offers(1, {}).map((g) => g.id), ['gun', 'mini']); assert.equal(buyable(1, {}, 49), false); assert.equal(buyable(1, {}, 50), true); assert.equal(buy('gun', {}, 49), null); assert.deepEqual(buy('gun', {}, 60), { own: { gun: 1 }, coins: 10 });
  assert.equal(welcome({}), 0); assert.equal(welcome({ 1: 3, 2: 1, 3: 0 }), 210);
  assert.ok(offers(50, {}).length === OFFERS); assert.equal(buy('gun', { gun: 3 }, 1e6), null); assert.equal(offers(50, Object.fromEntries(GEAR.map((g) => [g.id, 3]))).length, 0);
});
test('Jede Waffe aus der Werkstatt hilft', () => {
  const run = (own, n = 20) => { const g = new Sky(rng(8), n, { own, lives: 0 }); g.nextWave = g.nextGold = g.nextTrail = 999; g.S = { ...g.S, mod: [] }; let lost = 0; for (let k = 0; k < 60 * 14; k++) { if (g.foes.length < 6) g.enter({ kind: ['block', 'tower'][k % 2], x: (g.r() - 0.5) * 8, y: 8 }); g.pilots[0].guard = 1; const was = new Map(g.foes.map((f) => [f, f.hp])); g.step(1 / 60); for (const [f, h] of was) lost += Math.max(0, h - Math.max(0, f.hp)); } return lost; }, base = run({});
  for (const id of ['gun', 'mini', 'homing', 'plasma', 'wing', 'ground', 'scatter', 'turret', 'track', 'zap', 'pulse', 'ray', 'twin', 'nova']) { const one = run({ [id]: 1 }), three = run({ [id]: 3 }); assert.ok(one > base * 1.04, `${id}: ${base.toFixed()} ${one.toFixed()}`); assert.ok(three > one, `${id} Stufe 3: ${one.toFixed()} ${three.toFixed()}`); }
  const p = (own) => new Sky(rng(1), 5, { own }).pilots[0]; assert.equal(p({ armor: 2 }).hearts, 5); assert.equal(p({ bombs: 2 }).bombs, 3); assert.equal(p({ shield: 2 }).layers, 2); assert.equal(p({ gun: 2 }).gun, 4);
  const g = new Sky(rng(1), 5, { own: { shield: 1, fist: 2 } }), q = g.pilots[0]; q.guard = 0; g.hurt(q); assert.equal(q.hearts, 3); q.guard = 0; g.hurt(q); assert.equal(q.hearts, 2); q.y = -8; g.box(0, 'l'); assert.equal(g.rockets.length, 3);
});
test('Extras: Eiszeit hält alles an, Riese ist unverwundbar, Doppelt verdoppelt Münzen', () => {
  const g = new Sky(rng(4), 14), p = g.pilots[0]; g.enter({ kind: 'bat', x: 9, y: 9 }); p.freeze = 4; const y = g.foes[0].y; for (let k = 0; k < 30; k++) g.step(1 / 60); assert.ok(y - g.foes[0].y < 0.3); p.guard = 0; p.giant = 5; g.hurt(p); assert.equal(p.hearts, 3);
  const c = (double) => { const h = new Sky(rng(4), 14), q = h.pilots[0]; q.y = -7.8; q.double = double; h.coin(q.x, q.y); h.step(1 / 60); return q.coins; }; assert.equal(c(9), 2 * c(0)); assert.ok(c(0) > 0);
});
test('Neue Gegner: Fässer reißen andere mit, zugeklappte Schildkröten halten Schüsse aus, Diebe geben die Beute zurück', () => {
  const g = new Sky(rng(6), 12); g.enter({ kind: 'keg', x: 0, y: 4 }); g.enter({ kind: 'bat', x: 3, y: 4 }); g.enter({ kind: 'bat', x: 15, y: 4 }); g.damage(g.foes[0], 999, 0, 0, 4); assert.deepEqual(g.foes.map((f) => !!f.dead), [true, true, false]);
  const h = new Sky(rng(6), 13); h.enter({ kind: 'turtle', x: 0, y: 4 }); const f = h.foes[0]; f.shut = true; h.shots.push({ i: 0, x: 0, y: 4, vx: 0, w: 5 }); h.touch(); assert.equal(f.hp, f.full); f.shut = false; h.shots = [{ i: 0, x: 0, y: 4, vx: 0, w: 1 }]; h.touch(); assert.ok(f.hp < f.full);
  const d = new Sky(rng(6), 15); d.enter({ kind: 'thief', x: 0, y: 5 }); d.coin(1, 5); d.coin(2, 5); for (let k = 0; k < 40; k++) { d.move(d.foes[0], 1 / 60); d.dt = 1 / 60; } assert.ok(d.foes[0].loot >= 1); d.stars = []; const loot = d.foes[0].loot; d.damage(d.foes[0], 999, 0, 0, 0); assert.equal(d.stars.length, KINDS.thief.coins + loot);
});
test('Lichtschranke: Durch die Lücke gibt es Punkte, daneben kostet sie ein Herz', () => {
  for (const [side, hearts] of [[0, 3], [1, 2]]) { const g = new Sky(rng(5), 8), p = g.pilots[0]; g.nextWave = g.nextGold = g.nextTrail = 99; g.wall(); const w = g.walls[0], [c, d] = w.gaps[0]; for (let k = 0; k < 240; k++) { p.guard = 0; p.in = (c + side * d * (c > 0 ? -1 : 1)) / SIDE; g.step(1 / 60); } assert.equal(p.hearts, hearts); assert.equal(p.points > 0, !side); }
  const two = new Sky(rng(5), 8, { players: 2 }); for (let k = 0; k < 30; k++) { two.wall(); const [a, b] = two.walls.at(-1).gaps; assert.ok(a[0] > -SIDE && a[0] < 0 && b[0] > 0 && b[0] < SIDE); }
});
test('Eisblock zerspringt, blasses Gespenst ist nicht zu treffen, der Admiral kommt zweimal', () => {
  const g = new Sky(rng(6), 6); g.enter({ kind: 'block', x: 0, y: 3 }); g.damage(g.foes[0], 99, 0, 0, 3); assert.equal(g.foes.filter((f) => f.kind === 'chip').length, 2); assert.equal(g.seen, 3);
  const h = new Sky(rng(6), 9); h.enter({ kind: 'ghost', x: 0, y: 3 }); assert.equal(h.targets().length, 1); h.foes[0].faint = true; assert.equal(h.targets().length, 0);
  const a = new Sky(rng(6), 10); a.meet(); a.damage(a.boss, 1e6, 0, 0, 0); assert.ok(a.boss.dead && a.state === 'boss'); for (let k = 0; k < 150; k++) a.step(1 / 60); assert.ok(!a.boss.dead && a.stage === 1); a.damage(a.boss, 1e6, 0, 0, 0); for (let k = 0; k < 150; k++) a.step(1 / 60); assert.equal(a.state, 'won');
});

// Eine einzelne Welle ohne Schüsse des Flugzeugs
const lone = (n, kind, sec = 0, look) => { const g = new Sky(rng(5), n); g.plan = g.arms = () => {}; g.wing(kind); for (let k = 0; k < sec * 60; k++) { g.step(1 / 60); look?.(g); } return g; };
test('Jeder besondere Gegner und jeder Weltbewohner kommt ins Bild, hat einen Namen und verschwindet wieder', () => {
  assert.deepEqual(Object.keys(PLAN).sort(), Object.keys(SPECIAL).sort()); assert.deepEqual(Object.keys(MOVE).sort(), Object.keys(SPECIAL).sort());
  const lands = new Map(STAGES.map((s, k) => [s.land.split('.')[0], k + 1])); assert.deepEqual([...lands.keys()].sort(), Object.keys(HABIT).sort());
  const check = (n, kind, name) => { let seen = false; const g = lone(n, kind, 24, (q) => { for (const f of q.foes) { assert.ok(Number.isFinite(f.x + f.y), name); if (Math.abs(f.x) < 19 && f.y < 11 && f.y > -9) seen = true; } }); assert.ok(seen, name); assert.equal(g.foes.length, 0, `${name} bleibt hängen`); assert.ok(NAMES[name], name); };
  for (const k in PLAN) if (k !== 'local') check(20, k, k); for (const [land, n] of lands) check(n, 'local', `local-${land}`); for (const s of STAGES) assert.ok(s.foes.includes('local'), s.name);
});
test('Kuppel, Sanitäter, Drache, Zug und Wackelpudding verhalten sich wie beschrieben', () => {
  const g = lone(21, 'dome', 2.5), d = g.foes.find((f) => f.kind === 'dome'), b = g.foes.find((f) => f.kind === 'bat'), hp = b.hp; g.damage(b, 1, 0, b.x, b.y); assert.equal(b.hp, hp); assert.ok(d.hp < d.full); g.damage(d, 1e6, 0, 0, 0); g.damage(b, 1, 0, b.x, b.y); assert.ok(b.hp < hp);
  const m = new Sky(rng(2), 18); m.plan = m.arms = () => {}; m.enter({ kind: 'medic', x: 0, y: 8 }); m.enter({ kind: 'eye', x: 2, y: 8, stop: 7 }); const e = m.foes[1]; e.hp = e.full * 0.3; for (let k = 0; k < 60; k++) m.step(1 / 60); assert.ok(e.hp > e.full * 0.5);
  const w = lone(30, 'dragon', 4), head = w.foes.find((f) => f.first); w.damage(head, 1e6, 0, 0, 0); assert.ok(w.foes.every((f) => f.dead)); assert.ok(w.stars.length > 15);
  const z = lone(7, 'train', 3), loco = z.foes.find((f) => f.first), car = z.foes.find((f) => !f.first); z.damage(loco, 1e6, 0, 0, 0); const x = car.x; z.step(1 / 60); assert.equal(car.x, x);
  const j = new Sky(rng(3), 12); j.enter({ kind: 'jelly', x: 0, y: 5, size: 3 }); for (let k = 0; k < 7; k++) j.damage(j.foes.find((f) => !f.dead), 1e6, 0, 0, 0); assert.equal(j.foes.length, 7); assert.ok(j.foes.every((f) => f.dead));
});
test('Elite kommt ab Level 4, ist stärker und bringt mehr Münzen', () => {
  const tops = new Set(); for (let n = 1; n <= 50; n++) for (let s = 1; s < 9; s++) { const g = new Sky(rng(s * 13 + n), n); g.wing('bat'); for (const q of g.queue) if (q.elite) { assert.ok(n > 3); tops.add(q.elite); } } assert.equal(tops.size, Object.keys(ELITE).length);
  const coins = (elite) => { const g = new Sky(rng(1), 10); g.enter({ kind: 'bat', x: 0, y: 5, elite }); const { full } = g.foes[0]; g.damage(g.foes[0], 1e6, 0, 0, 0); return [full, g.stars.length]; }; const [h0, c0] = coins(''), [h1, c1] = coins('riese'); assert.ok(h1 > h0 * 4 && c1 > c0);
});
