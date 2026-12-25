// Prüft Wolkenjäger ohne Grafik: node --test tests/sky.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS, DOWN, Helm, SIDE, STAGES, Sky, WAVES, goals } from '../src/games/sky-rules.js';
import { ASPECT, play } from './sim.mjs';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// Künstliches Kind: reagiert verspätet, trifft die Höhe nur ungefähr, weicht mal besser und mal schlechter aus
export function kid(n, seed, { players = 1, skill = 0.6, easy = true, lag = 0.55, lives = 3, idle = false } = {}) {
  const r = rng(seed), g = new Sky(r, n, { players, easy, lives }), dt = 1 / 60, past = g.pilots.map(() => []), aim = g.pilots.map(() => ({ x: 0, next: 0 }));
  while (!g.over && g.t < 130) {
    g.pilots.forEach((p, i) => {
      if (idle) return; const a = aim[i];
      if (g.t > a.next) { a.next = g.t + 0.25 + (1 - skill) * 0.5; let x = a.x, best = 1e9;
        for (const f of [...g.targets(), ...g.items]) { const d = Math.abs(f.x - p.x) - f.y * 0.15 - (f.kind === 'gold' || g.items.includes(f) ? 7 : 0); if (f.y > p.y && d < best) { best = d; x = f.x; } }
        const bad = [...g.bullets, ...g.foes.filter((f) => f.kind !== 'gold' && f.kind !== 'tower')].find((b) => Math.abs(b.y + b.vy * 0.6 - p.y) < 3 && Math.abs(b.x + b.vx * 0.6 - p.x) < 2.2); if (bad && r() < skill) x = p.x + (bad.x + bad.vx * 0.6 > p.x ? -4 : 4);
        if (g.boss?.laser && r() < skill && Math.abs(g.boss.x - p.x) < 3) x = g.boss.x + (g.boss.x > 0 ? -5 : 5);
        const w = g.walls.find((q) => q.y > p.y && q.y < p.y + 11); if (w && !g.clear(w, x)) { const [c, d] = w.gaps.reduce((m, q) => (Math.abs(q[0] - p.x) < Math.abs(m[0] - p.x) ? q : m)); x = c + (r() - 0.5) * d * (0.9 - skill * 0.5); }
        a.x = Math.max(-SIDE, Math.min(SIDE, x + (r() - 0.5) * 3 * (1.6 - skill))); if (g.bullets.length > 8 && r() < 0.2) g.bomb(i); if (r() < 0.35) g.box(i, 'l'); }
      past[i].push(a.x); const x = past[i].length > lag * 60 ? past[i].shift() : p.home; p.in = x > p.home ? (x - p.home) / (SIDE - p.home) : (x - p.home) / (SIDE + p.home); });
    g.step(dt); g.take();
  }
  return g;
}

test('Jedes Level ist zu schaffen und endet rechtzeitig', () => {
  for (let n = 1; n <= STAGES.length; n++) for (const players of [1, 2]) { let won = 0; for (let s = 1; s <= 6; s++) { const g = kid(n, s * 77, { players }); if (g.state === 'won') won++; assert.ok(g.t < WAVES + BOSS + 12, `Level ${n}: ${g.t}`); } assert.ok(won >= 5, `Level ${n}, ${players} Kinder: ${won} von 6`); }
});
test('Geschickte Kinder holen mehr Punkte und mehr Sterne als ungeschickte', () => {
  const mean = (skill) => { let p = 0, m = 0; for (let s = 1; s < 13; s++) { const g = kid(1 + s % 5, s * 31, { skill, lag: 0.8 - skill * 0.4 }); p += g.pilots[0].points; m += g.medals; } return [p, m]; };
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
  const rate = STAGES.map((_, k) => { let q = 0; for (let s = 1; s <= 16; s++) q += kid(k + 1, s * 91, { skill: 0.7 }).rate; return q / 16; });
  for (let k = 1; k < rate.length; k++) assert.ok(rate[k] < rate[k - 1] + 0.03, `Level ${k + 1}: ${rate.map((q) => q.toFixed(2))}`); assert.ok(rate.at(-1) < rate[0] - 0.25);
  for (const two of [false, true]) for (let n = 2; n <= STAGES.length; n++) assert.ok(goals(n, two)[1] > goals(n, two)[0] && goals(n, two)[0] > 0.5);
});
test('Lichtschranke: Durch die Lücke gibt es Punkte, daneben kostet sie ein Herz', () => {
  for (const [side, hearts] of [[0, 3], [1, 2]]) { const g = new Sky(rng(5), 8), p = g.pilots[0]; g.nextWave = g.nextGold = 99; g.wall(); const w = g.walls[0], [c, d] = w.gaps[0]; for (let k = 0; k < 240; k++) { p.guard = 0; p.in = (c + side * d * (c > 0 ? -1 : 1)) / SIDE; g.step(1 / 60); } assert.equal(p.hearts, hearts); assert.equal(p.points > 0, !side); }
  const two = new Sky(rng(5), 8, { players: 2 }); for (let k = 0; k < 30; k++) { two.wall(); const [a, b] = two.walls.at(-1).gaps; assert.ok(a[0] > -SIDE && a[0] < 0 && b[0] > 0 && b[0] < SIDE); }
});
test('Eisblock zerspringt, blasses Gespenst ist nicht zu treffen, der Admiral kommt zweimal', () => {
  const g = new Sky(rng(6), 6); g.enter({ kind: 'block', x: 0, y: 3 }); g.damage(g.foes[0], 99, 0, 0, 3); assert.equal(g.foes.filter((f) => f.kind === 'chip').length, 2); assert.equal(g.seen, 3);
  const h = new Sky(rng(6), 9); h.enter({ kind: 'ghost', x: 0, y: 3 }); assert.equal(h.targets().length, 1); h.foes[0].faint = true; assert.equal(h.targets().length, 0);
  const a = new Sky(rng(6), 10); a.meet(); a.damage(a.boss, 1e6, 0, 0, 0); assert.ok(!a.boss.dead && a.boss.hp > 0); a.damage(a.boss, 1e6, 0, 0, 0); assert.ok(a.boss.dead);
});
