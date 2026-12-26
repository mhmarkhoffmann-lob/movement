// Prüft Klotz-Wumms ohne Grafik: node --test tests/klotz.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { H, SHAPES, STAGES, Steer, TIME, Tower, W, goals, size, turn } from '../src/games/klotz-rules.js';
import { Motion } from '../src/motion.js';
import { ASPECT, body, play } from './sim.mjs';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// Künstliches Kind: schaut kurz, geht zur Stelle, dreht einzeln, springt. Ungeschickte wählen öfter eine schlechte Stelle und sind langsamer.
export function kid(n, seed, { skill = 0.6, easy = true, idle = false, jumps = true } = {}) {
  const r = rng(seed), g = new Tower(r, n, { easy }), dt = 1 / 60; let id = 0, plan, at = 0, turned = 0, go = 0;
  while (g.t < TIME) {
    const p = g.piece;
    if (p && p.kind && !idle) {
      if (p.id !== id) { id = p.id; at = g.t + 0.7 + (1 - skill) * 1.3; turned = 0; go = 0; const [w] = size(p.cells); plan = r() < 0.25 + skill * 0.72 ? g.plan(p.cells) : { turns: Math.floor(r() * 2), x: Math.floor(r() * (W - w + 1)), w }; if (p.kind === 'bomb') plan = { turns: 0, w: 1, x: [...Array(W).keys()].sort((a, b) => col(g, b) - col(g, a))[0] }; }
      if (g.t > at) {
        const free = W - plan.w, x = free ? plan.x / free * 2 - 1 : 0; g.x += Math.max(-1.6 * dt, Math.min(1.6 * dt, x - g.x));
        if (turned < plan.turns) { g.spin(1); turned++; at = g.t + 0.65 + (1 - skill) * 0.4; } else if (Math.abs(g.x - x) < 0.02 && p.x === plan.x) { go += dt; if (jumps && go > 0.4 + (1 - skill) * 0.5) g.drop(); }
      }
    }
    g.step(dt); g.take();
  }
  return g;
}
const col = (g, x) => g.g.reduce((a, r, y) => (r[x] ? y : a), 0);
const mean = (n, o) => { let rows = 0, won = 0, hits = 0; for (let s = 1; s <= 40; s++) { const g = kid(n, s * 97 + n, o); rows += g.rows / 40; won += g.stars > 0; hits += g.hits / 40; } return { rows, won, hits }; };

test('Jedes Level ist zu schaffen, und jedes ist schwerer als das davor', () => {
  const list = []; let last = 99; for (let n = 1; n <= 10; n++) {
    const good = mean(n, { skill: 0.75 }), weak = mean(n, { skill: 0.3 }), k = good.rows / STAGES[n - 1].goal; if (process.env.SHOW) console.log(n, goals(n), 'gut', good, 'schwach', weak);
    assert.ok(good.won >= 25, `Level ${n}: ${good.won} von 40`); assert.ok(k < last * 1.1, `Level ${n} ist leichter als ${n - 1}`); last = k;
  }
  assert.ok(mean(1, { skill: 0.2 }).won >= 30, 'Level 1 schaffen auch Kleine');
});
test('Geschickte Kinder holen mehr Reihen, wer nichts tut, holt keinen Stern in höheren Leveln', () => {
  assert.ok(mean(4, { skill: 0.9 }).rows > mean(4, { skill: 0.1 }).rows * 1.3); let lazy = 0; for (let s = 1; s < 9; s++) lazy += kid(5, s * 13, { idle: true }).stars; assert.equal(lazy, 0);
});
test('Drehen: vier Vierteldrehungen ergeben wieder die Form, auch an der Wand bleibt alles im Feld', () => {
  const key = (c) => c.map(String).sort().join('|'); for (const k in SHAPES) { assert.equal(key(turn(SHAPES[k], 4)), key(SHAPES[k])); assert.equal(turn(SHAPES[k], -1).length, SHAPES[k].length); }
  const r = rng(5); for (const n of [2, 8]) { const g = new Tower(r, n); for (let k = 0; k < 6000; k++) { g.x = Math.sin(k / 40) * 1.2; if (k % 23 === 0) g.spin(k % 2 ? 1 : -1); if (k % 170 === 0) g.drop(); g.step(1 / 60); g.take(); const p = g.piece; if (p) assert.ok(p.cells.every(([a, b]) => p.x + a >= 0 && p.x + a < W && p.y + b >= 0 && !g.g[p.y + b]?.[p.x + a])); assert.ok(g.height <= H + 5); } }
});
const plain = (over = {}) => { const g = new Tower(rng(3), 1, over); g.g.forEach((r) => r.fill(null)); g.wait = 0; return g; };
const run = (g, sec) => { for (let t = 0; t < sec; t += 1 / 60) g.step(1 / 60); return g.take(); };
const give = (g, kind, cells = SHAPES[kind], more = {}) => { g.piece = null; g.next = { kind, cells, c: 1, ...more }; g.wait = 0; run(g, 0.35); };
const row = (g, y, skip, more = {}) => { for (let x = 0; x < W; x++) if (!skip.includes(x)) g.g[y][x] = { id: 900 + x, c: 0, ...more }; };
test('Ein Sprung schießt den Klotz nach unten, eine volle Reihe verschwindet, der Rest rutscht nach', () => {
  const g = plain(); row(g, 0, [5, 6]); g.g[1][0] = { id: 1, c: 2 }; g.x = 1; give(g, 'two'); assert.ok(g.drop()); assert.ok(!g.drop(), 'nur einmal je Klotz'); const e = run(g, 1);
  assert.ok(e.some((x) => x.type === 'rows' && x.n === 1)); assert.equal(g.rows, 1); assert.equal(g.g[0][0].c, 2); assert.equal(g.height, 1); assert.ok(g.points >= 100);
});
test('Eis taut erst und geht erst beim zweiten Mal weg', () => {
  const g = plain(); row(g, 0, [5, 6]); g.g[0][2].ice = true; g.x = 1; give(g, 'two'); g.drop(); run(g, 0.8); assert.equal(g.rows, 1); assert.deepEqual(g.g[0].map(Boolean), [false, false, true, false, false, false, false]); assert.ok(!g.g[0][2].ice);
});
test('Gold bringt extra, Feuerklötze zählen doppelt', () => {
  const pts = (more) => { const g = plain(); row(g, 0, [5, 6]); g.g[1][0] = { id: 1, c: 1 }; g.x = 1; give(g, 'two', SHAPES.two, more); g.drop(); return run(g, 1).find((e) => e.type === 'rows').points; };
  assert.equal(pts({}), 100); assert.equal(pts({ gold: true }), 150); assert.equal(pts({ haste: true }), 200);
});
test('Nach vier Reihen kommt eine Bombe, sie räumt auf und lässt nachrutschen', () => {
  const g = plain(); g.power = 4; assert.equal(g.pick().kind, 'bomb'); assert.equal(g.power, 0);
  for (let y = 0; y < 5; y++) g.g[y][3] = { id: y, c: 0 }; g.g[0][0] = { id: 9, c: 0 }; g.x = 0; give(g, 'bomb'); g.drop(); run(g, 0.4); assert.equal(g.bombs, 1); assert.equal(g.height, 3); assert.ok(g.g[0][0], 'weiter weg bleibt alles stehen');
});
test('Zu hoher Turm kostet ein Herz, danach ist wieder Platz; ohne Herzen beginnt ein neuer Turm', () => {
  const g = plain(); g.points = 500; const pile = () => { for (let y = 0; y < H; y++) row(g, y, [y % W]); g.piece = null; g.wait = 0; run(g, 0.1); };
  pile(); assert.equal(g.hearts, 2); assert.equal(g.height, 2); assert.equal(g.points, 450); pile(); pile(); assert.equal(g.hearts, 3); assert.equal(g.height, 0);
  const free = plain({ lives: 0 }); for (let k = 0; k < 4; k++) { free.piece = null; free.topple(); } assert.equal(free.hearts, 0);
});
test('Reihen von unten heben alles an, der Klotz bleibt frei', () => { const g = new Tower(rng(8), 7); run(g, 1); const h = g.height; assert.equal(g.rise(), false); assert.equal(g.height, h + 1); assert.ok(g.free(g.piece.cells, g.piece.x, g.piece.y)); });

// Steuerung mit künstlichen Kamerabildern
const drive = (pose, sec, { fps = 30, easy = true } = {}) => {
  const s = new Steer(), m = new Motion(0), out = { spins: [], jumps: 0, dirs: [], s }; let t = 0; for (; t < 2.5; t += 1 / fps) { m.update(...body({}), ASPECT, t); s.read(m, ASPECT, 1 / fps, { learn: true }); } m.take();
  for (let q = 0; q < sec; q += 1 / fps) { m.update(...body(pose(q)), ASPECT, t + q); const d = s.read(m, ASPECT, 1 / fps, { easy }); if (d) out.spins.push(d); out.jumps += m.take().filter((e) => e.type === 'jump').length; out.dirs.push(s.dir); } return out;
};
const edges = (d) => d.filter((v, k) => v && v !== d[k - 1]);
const up = { x: 0.35, y: -1.1 }, down = { x: 0.6, y: 0.85 }, left = (o) => ({ x: -o.x, y: o.y });
const swing = (q, at, len = 0.7) => { const k = Math.max(0, Math.min(1, (q - at) / 0.15, (at + len - q) / 0.15)); return { x: down.x + (up.x - down.x) * k, y: down.y + (up.y - down.y) * k }; };
const hop = (q) => { const k = q > 1 && q < 1.45 ? Math.sin((q - 1) / 0.45 * Math.PI) : 0, a = swing(q, 0.9, 0.7), crouch = q > 0.75 && q < 1 ? 0.25 : 0; return { dx: 0.7 + k * 0.4, up: k * 0.5 - crouch, crouch, knee: [k * 0.1, k * 0.1], r: a, l: left(swing(q, 0.93, 0.6)) }; };
// Arm zur Seite: von unten hoch auf Schulterhöhe, eine Weile halten, wieder herunter
const aside = (q, at, len, y = 0) => { const k = Math.max(0, Math.min(1, (q - at) / 0.2, (at + len - q) / 0.2)), a = k * (Math.PI / 2 - y); return { x: 0.33 + Math.sin(a) * 1.05 + (1 - k) * 0.27, y: Math.cos(a) * 1.0 - (1 - k) * 0.15 }; };
test('Ein Arm zur Seite schiebt dorthin, solange er gestreckt ist, auch schräg gehalten', () => {
  for (const fps of [15, 30]) for (const y of [-0.4, 0, 0.4]) for (const easy of [true, false]) {
    const r = drive((q) => ({ r: aside(q, 0.5, 1.4, y) }), 3, { fps, easy }), l = drive((q) => ({ l: left(aside(q, 0.5, 1.4, y)) }), 3, { fps, easy }); assert.deepEqual([edges(r.dirs), edges(l.dirs)], [[1], [-1]], `${fps} ${y} ${easy}`); assert.deepEqual([...r.spins, ...l.spins, r.jumps, l.jumps], [0, 0]);
  }
  assert.deepEqual(edges(drive((q) => ({ r: q < 1.2 ? aside(q, 0.4, 0.6) : aside(q, 1.3, 0.6), l: q < 2.1 ? undefined : left(aside(q, 2.2, 0.6)) }), 3.4).dirs), [1, 1, -1], 'zweimal rechts, einmal links');
});
test('Beide Arme, Klatschen, Gehen und Hüpfen schieben nicht', () => {
  for (const pose of [claps(3), claps(4, { every: 0.35 }), (q) => ({ r: aside(q, 0.5, 1.5), l: left(aside(q, 0.55, 1.4)) }), (q) => ({ dx: Math.sin(q * 2) * 1.2 }), hop, (q) => ({ r: { x: 0.45, y: 0.55 }, l: { x: -0.45, y: 0.55 } })]) assert.deepEqual(edges(drive(pose, 3.5).dirs), [], `${pose}`);
});
// Klatschen: Arme gehen seitlich hoch, die Hände treffen sich n-mal über dem Kopf
const claps = (n, { at = 0.5, every = 0.6, wide = 0.7, y = -1.15, near = 0.1 } = {}) => (q) => {
  const end = at + n * every, k = Math.max(0, Math.min(1, (q - at + 0.3) / 0.3, (end + 0.3 - q) / 0.3)), c = q > at && q < end ? (1 - Math.cos((q - at) / every * 2 * Math.PI)) / 2 : 0, x = wide + (near - wide) * c, r = { x: 0.6 + (x - 0.6) * k + Math.sin(k * Math.PI) * 0.6, y: 0.85 + (y - 0.85) * k }; return { r, l: left(r) };
};
test('Jedes Klatschen über dem Kopf dreht genau einmal nach rechts', () => {
  for (const n of [1, 2, 4]) for (const every of [0.35, 0.6, 1.2, 3]) assert.deepEqual(drive(claps(n, { every }), 0.8 + n * every).spins, Array(n).fill(1), `${n} mal, alle ${every} s`);
});
test('Auch wenn die Erkennung schnelle Bewegungen verschluckt oder die Hände vertauscht, zählt das Klatschen', () => {
  assert.deepEqual(drive(claps(3, { near: 0.24, every: 0.4 }), 2.2).spins, [1, 1, 1]);
  for (const fps of [15, 20]) assert.deepEqual(drive(claps(3), 2.6, { fps }).spins, [1, 1, 1], `${fps} Bilder je Sekunde`); assert.deepEqual(drive(claps(3), 2.6, { easy: false }).spins, [1, 1, 1]);
  let f = 0; const swap = (q) => { const o = claps(3)(q); return Math.abs(o.r.x) < 0.3 && f++ % 2 ? { r: o.l, l: o.r } : o; }; assert.deepEqual(drive(swap, 2.8).spins, [1, 1, 1]);
});
test('Arme heben, einen Arm heben, zusammen halten und vor dem Bauch klatschen dreht nicht', () => {
  assert.deepEqual(drive((q) => ({ r: swing(q, 0.5, 1), l: left(swing(q, 0.56, 0.9)) }), 2.5).spins, []); assert.deepEqual(drive((q) => ({ r: swing(q, 0.5, 1.5) }), 3).spins, []);
  assert.deepEqual(drive(claps(3, { y: 0.1 }), 2.6).spins, []); assert.deepEqual(drive((q) => { const o = claps(1)(Math.min(q, 0.8)); return o; }, 4).spins, [1], 'Hände aneinander halten zählt einmal');
});
test('Wer klatscht oder die Hände oben aneinander hält, beendet das Spiel nicht, wer die Arme offen hochhält, schon', () => {
  const calm = (pose, sec) => { const s = new Steer(), m = new Motion(0); let up = 0, most = 0; for (let q = -2.5; q < sec; q += 1 / 30) { m.update(...body(q < 0 ? {} : pose(q)), ASPECT, q + 3); s.read(m, ASPECT, 1 / 30, { learn: q < 0 }); if (s.clapping) up = 0; up = m.hand.l.rel.y < -0.75 && m.hand.r.rel.y < -0.75 ? up + 1 / 30 : 0; most = Math.max(most, up); } return most; };
  assert.ok(calm(claps(12), 8) < 1.6); assert.ok(calm((q) => claps(1)(Math.min(q, 0.8)), 8) < 1.6); assert.ok(calm((q) => ({ r: swing(q, 0.5, 9), l: left(swing(q, 0.5, 9)) }), 5) > 3.2);
});
test('Hüpfen mit Armschwung schießt genau einmal und dreht nicht', () => { const r = drive(hop, 2.5); assert.equal(r.jumps, 1); assert.deepEqual(r.spins, []); });
test('Schritte und Laufen auf der Stelle drehen und schießen nicht', () => { const r = drive((q) => ({ dx: Math.sin(q * 2) * 1.2, knee: [Math.max(0, Math.sin(q * 6)) * 0.25, Math.max(0, -Math.sin(q * 6)) * 0.25], up: Math.abs(Math.sin(q * 6)) * 0.05 }), 12); assert.equal(r.jumps, 0); assert.deepEqual([...r.spins, ...edges(r.dirs)], []); });
test('Das Feld ist 16 Reihen hoch, neue Klötze sind gleich ganz zu sehen', () => {
  assert.equal(H, 16); for (const kind in SHAPES) for (let k = 0; k < 4; k++) { const g = plain(), c = turn(SHAPES[kind], k); give(g, kind, c); assert.ok(g.piece.y + size(c)[1] <= H + 1, kind); }
  const g = plain(); for (let y = 0; y < H - 2; y++) row(g, y, [0]); g.x = 0.5; give(g, 'four', turn(SHAPES.four)); assert.equal(g.hits, 0, 'auch über einem hohen Turm ist noch Platz');
});
