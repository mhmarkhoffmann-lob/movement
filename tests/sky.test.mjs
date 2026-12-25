// Prüft Wolkenjäger ohne Grafik: node --test tests/sky.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS, DOWN, Helm, SIDE, STAGES, Sky, WAVES, opened } from '../src/games/sky-rules.js';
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
        a.x = Math.max(-SIDE, Math.min(SIDE, x + (r() - 0.5) * 3 * (1.6 - skill))); if (g.bullets.length > 8 && r() < 0.2) g.bomb(i); if (r() < 0.35) g.box(i, 'l'); }
      past[i].push(a.x); const x = past[i].length > lag * 60 ? past[i].shift() : p.home; p.in = x > p.home ? (x - p.home) / (SIDE - p.home) : (x - p.home) / (SIDE + p.home); });
    g.step(dt); g.take();
  }
  return g;
}

test('Jedes Level ist zu schaffen und endet rechtzeitig', () => {
  for (let n = 1; n <= STAGES.length; n++) for (const players of [1, 2]) { let won = 0; for (let s = 1; s <= 10; s++) { const g = kid(n, s * 77, { players }); if (g.state === 'won') won++; assert.ok(g.t < WAVES + BOSS + 12, `Level ${n}: ${g.t}`); } assert.ok(won >= 7, `Level ${n}, ${players} Kinder: ${won} von 10`); }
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
test('Level öffnen sich nacheinander', () => { assert.ok(opened(1, {})); assert.ok(!opened(2, {})); assert.ok(opened(2, { 1: 1 })); assert.equal(DOWN.length, 2); });
