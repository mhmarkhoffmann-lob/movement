// Prüft Beat-Party: node --test tests/beat.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { STAGES, GOAL, worth, Chart, Delay, Judge, Limbs, POSES, flip, holds, rate, times } from '../src/games/beat-rules.js';
import { starsFor } from '../src/stages.js';
import { SONGS, bars, beat } from '../src/games/beat-music.js';
import { jog, play } from './sim.mjs';

const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const song = (seed, n) => { const s = SONGS[`s${n}`], c = new Chart(rand(seed), bars(s) * 8, 16, STAGES[n - 1]), l = []; while (!c.done) l.push(...c.next()); return l; };
const ramp = (t, at, len) => Math.max(0, Math.min(1, (t - at) / len));
// Spielt eine Haltung ab und sammelt erkannte Schläge und Tritte
function moves(pose, sec, opt) {
  const base = play(() => ({}), 1, opt), L = new Limbs(), out = []; let m = base.m;
  for (let t = 0; t < sec; t += 1 / 30) { const r = play(() => pose(t), 0.03, opt, m, 3.6 + t); out.push(...L.read(r.m, r.ev, t, 1 / 30)); }
  return { out, L, m, hits: out.filter((e) => e.type === 'hit') };
}

test('Zehn Level mit eigenem Lied, jedes schneller, gut eine Minute lang, am Ende eine Pose', () => {
  assert.equal(STAGES.length, 10); assert.equal(Object.keys(SONGS).length, 10); let was = 0;
  for (const id in SONGS) { const s = SONGS[id], sec = bars(s) * 4 * beat(s); assert.ok(sec > 55 && sec < 72, `${id} ${sec}`); assert.ok(s.bpm > was, id); was = s.bpm; assert.equal(song(5, +id.slice(1)).at(-1).pose, 'up'); if (s.fest) assert.equal(s.chords.length, s.phrases * 4, `${id} Akkorde`); else { for (const r of ['kick', 'clap', 'hat', 'bass', 'arp', 'stab', ...(s.tom ? ['tom'] : [])]) assert.equal(s[r].length, 16, `${id} ${r}`); s.lead.forEach((l) => assert.equal(l.length, 16)); } assert.ok(existsSync(new URL(`../assets/musik/beat-${id.slice(1)}.mp3`, import.meta.url)), id); assert.ok(existsSync(new URL(`../assets/beat-${id.slice(1)}.jpg`, import.meta.url)), `Bild ${id}`); }
});
test('Muster sind in jedem Level spielbar: Zeit zum Absetzen, Pausen um Posen und Bomben', () => {
  for (let k = 1; k < 60; k++) for (let n = 1; n <= 10; n++) {
    const l = song(k * 91, n), all = l.filter((q) => q.limb), notes = all.filter((q) => !q.bomb), holdsAt = l.filter((q) => q.pose);
    for (const a of notes) {
      for (const b of notes) if (b !== a && b.at >= a.at) { if (a.limb === b.limb) assert.ok(b.at - a.at >= 2, `${n}: ${a.at} ${b.at} ${a.limb}`); if (a.limb[1] === 'f' && b.limb === flip(a.limb)) assert.ok(b.at - a.at >= 2); }
      for (const h of holdsAt) assert.ok(a.at <= h.at - 1 || a.at >= h.at + h.len + 2);
    }
    for (const b of all.filter((q) => q.bomb)) assert.ok(notes.every((q) => q.limb !== b.limb || Math.abs(q.at - b.at) >= 3)); assert.ok(notes.length > 30); assert.ok(holdsAt.every((h) => POSES.includes(h.pose)));
    for (const x of ['lh', 'rh', 'lf', 'rf']) assert.ok(notes.some((q) => q.limb === x), `${n} ${x}`);
  }
});
test('Jedes Level ist schwerer: mehr Symbole je Sekunde, weniger Zeit zum Schauen', () => { const rate = (n) => { let s = 0; for (let k = 1; k < 150; k++) s += song(k * 37, n).filter((q) => q.limb).length; const S = SONGS[`s${n}`]; return s / 149 / (bars(S) * 4 * beat(S)); }; for (let n = 1; n < 10; n++) { assert.ok(rate(n + 1) > rate(n) * 1.02, `${n}: ${rate(n)} ${rate(n + 1)}`); assert.ok(STAGES[n].lead < STAGES[n - 1].lead); } });
test('Besonderheiten kommen in ihren Leveln vor, sonst nicht', () => { for (let n = 1; n <= 10; n++) { const l = Array.from({ length: 30 }, (_, k) => song(k * 53 + 1, n)).flat(), S = STAGES[n - 1]; for (const x of ['pair', 'ghost', 'bomb', 'cross']) assert.equal(l.some((q) => q[x]), !!S[x], `${n} ${x}`); } });
test('Sterne nach Anteil, eine Bombe kostet nur beim Hauen', () => {
  assert.deepEqual([0, GOAL - 0.01, GOAL, GOAL * 1.5, GOAL * 2, 1].map((x) => starsFor(GOAL, x)), [0, 0, 1, 2, 3, 3]); assert.equal(worth([{ limb: 'lh' }, { limb: 'lh', warm: true }, { limb: 'rh', bomb: true }, { pose: 'up' }]), 4);
  const run = (limb, d) => { const J = new Judge(new Delay(0.3), true); J.add({ t: 5, limb: 'lh', bomb: true }); J.add({ t: 5, limb: 'rh' }); const m = J.move({ limb, type: 'hit', t: 5.3 + d }), e = J.expire(9); return { bang: m.some((q) => q.bang), hit: m.some((q) => !q.bang), missed: e.missed.length }; };
  assert.deepEqual(run('lh', 0.05), { bang: true, hit: false, missed: 1 }); assert.deepEqual(run('rh', 0.05), { bang: false, hit: true, missed: 0 }); assert.equal(run('lh', 0.4).bang, false);
});

const box = (hz, z = 0) => (t) => { const n = Math.floor(t * hz), f = t * hz - n, k = Math.sin(Math.min(1, f / 0.7) * Math.PI), g = { x: 0.35, y: 0.1 }, a = (s) => ({ x: s * (g.x + k * 0.75 * (1 - z)), y: g.y - k * 0.15, z: 0.2 + k * (0.3 + z) }), r = (s) => ({ x: s * g.x, y: g.y, z: 0.2 }); return n % 2 ? { l: r(-1), r: a(1) } : { l: a(-1), r: r(1) }; };
test('Abwechselnde Schläge zur Seite werden einzeln und mit der richtigen Hand erkannt', () => {
  for (const hz of [1, 1.7, 2.2]) { const hits = moves(box(hz), 8).hits.filter((e) => e.t > 0.3), want = 8 * hz; assert.ok(Math.abs(hits.length - want) <= 2, `${hz}: ${hits.length} statt ${want}`); for (let i = 1; i < hits.length; i++) assert.notEqual(hits[i].limb, hits[i - 1].limb); }
});
const kick = (hz, h = 0.4) => (t) => { const n = Math.floor(t * hz), f = t * hz - n, k = Math.sin(Math.min(1, f / 0.7) * Math.PI) * h; return { knee: n % 2 ? [0, k] : [k, 0] }; };
test('Tritte werden erkannt, ruhiges Stehen und Boxen lösen keine Tritte aus', () => {
  for (const hz of [0.9, 1.6]) { const { hits } = moves(kick(hz), 8), feet = hits.filter((e) => e.limb[1] === 'f'); assert.ok(Math.abs(feet.length - 8 * hz) <= 2, `${hz}: ${feet.length}`); }
  assert.equal(moves(() => ({}), 6).hits.length, 0); assert.equal(moves(box(1.7), 8).hits.filter((e) => e.limb[1] === 'f').length, 0);
});
test('Posen werden erkannt und unterschieden', () => {
  const P = { up: { l: { x: -0.4, y: -1 }, r: { x: 0.4, y: -1 } }, wide: { l: { x: -1.3, y: 0.05 }, r: { x: 1.3, y: 0.05 } }, discoL: { l: { x: -0.7, y: -0.9 }, r: { x: 0.7, y: 0.6 } }, discoR: { l: { x: -0.7, y: 0.6 }, r: { x: 0.7, y: -0.9 } }, duck: { crouch: 1, up: -0.8 }, legL: { knee: [0.5, 0] }, legR: { knee: [0, 0.5] } };
  for (const k in P) { const { m, L } = moves((t) => (t > 0.5 ? P[k] : {}), 3); for (const q of ['up', 'wide', 'discoL', 'discoR', 'legL', 'legR']) assert.equal(holds(q, m, L), q === k, `${k} / ${q}`); if (k === 'duck') assert.ok(holds('duck', m, L)); }
});

// Ein Kind, das genau im gehörten Takt schlägt, aber alles kommt verspätet an
function concert(lag, { start = 0.33, jitter = 0.05, easy = true, bpm = 116, wrong = 0 } = {}) {
  const r = rand(77), D = new Delay(start), J = new Judge(D, easy), eighth = 30 / bpm, l = song(9, 2).filter((n) => n.limb && !n.bomb).map((n) => ({ ...n, t: n.at * eighth })), ev = l.map((n) => ({ limb: r() < wrong ? flip(n.limb) : n.limb, type: 'hit', t: n.t + lag + (r() - 0.5) * 2 * jitter })).sort((a, b) => a.t - b.t);
  l.forEach((n) => J.add(n)); const got = []; let miss = 0; for (const e of ev) { miss += J.expire(e.t).missed.length; got.push(...J.move(e)); } miss += J.expire(1e9).missed.length;
  return { D, got: got.filter((g) => !g.note.warm), miss, n: l.length };
}
test('Die Verzögerung wird beim Einspielen gemessen, danach passt der Takt', () => {
  for (const lag of [0.1, 0.25, 0.4, 0.6]) { const c = concert(lag); assert.ok(Math.abs(c.D.v - lag) < 0.05, `${lag}: ${c.D.v}`); assert.ok(c.miss <= 1, `${lag}: ${c.miss} verpasst`); assert.ok(c.got.filter((g) => rate(g.err, true).k === 2).length > c.got.length * 0.9); }
});
test('Leicht verzeiht die falsche Hand mit weniger Punkten, Schwer nicht', () => {
  const a = concert(0.3, { wrong: 0.3 }), b = concert(0.3, { wrong: 0.3, easy: false }); assert.ok(a.miss < b.miss); assert.ok(a.got.some((g) => rate(g.err, true).k === 0));
});
test('Stampfen zählt mit dem Aufsetzen, Heben im Takt zählt auch', () => {
  const run = (up, down) => { const J = new Judge(new Delay(0.3), true); J.add({ t: 10, limb: 'lf' }); const g = [...J.move({ limb: 'lf', type: 'hit', t: 10.3 + up }), ...J.expire(10.3 + down).hits, ...J.move({ limb: 'lf', type: 'land', t: 10.3 + down })]; return g; };
  const s = run(-0.28, 0.02); assert.equal(s.length, 1); assert.equal(rate(s[0].err, true).k, 2); const h = run(0.03, 0.4); assert.equal(h.length, 1); assert.equal(rate(h[0].err, true).k, 2);
});
test('Nichtstun gibt keine Treffer, die Serie vervielfacht', () => { const J = new Judge(new Delay(0.3), true); J.add({ t: 1, limb: 'lh' }); const e = J.expire(2); assert.equal(e.hits.length, 0); assert.equal(e.missed.length, 1); assert.deepEqual([0, 12, 30].map(times), [1, 2, 3]); });
test('Pendelnde Arme beim Laufen zählen kaum als Schläge', () => { const n = moves(jog(2.5), 8).hits.filter((e) => e.limb[1] === 'h').length; assert.ok(n <= 6, `${n}`); });
test('Echte Tritte zählen auch bei schiefem Stand, verwischtem Fuß, nur sichtbarem Knie und kleinen Bewegungen', async () => {
  const { body, ASPECT } = await import('./sim.mjs'); const { Motion } = await import('../src/motion.js');
  const swing = (t) => { const n = Math.floor(t), f = t - n; return [n % 2, f < 0.4 ? Math.sin(f / 0.4 * Math.PI) : 0]; };
  const run = (change) => { const m = new Motion(0), L = new Limbs(), out = []; for (let t = 0; t < 13; t += 1 / 30) { const [side, k] = swing(t), on = t > 3 ? k : 0, [p, w] = body({}, {}); change(p, w, side, on); m.update(p, w, ASPECT, t); out.push(...L.read(m, m.take(), t, 1 / 30)); } return { L, feet: out.filter((e) => e.limb[1] === 'f' && e.type === 'hit') }; };
  const lift = (p, i, y) => { p[i].y -= y * 0.16; }, cases = {
    still: [0, () => {}], klein: [10, (p, w, s, k) => { lift(p, 27 + s, k * 0.24); lift(p, 25 + s, k * 0.1); }],
    schief: [10, (p, w, s, k) => { lift(p, 27, 0.25); lift(p, 25, 0.15); lift(p, 27 + s, k * 0.35); }],
    verwischt: [10, (p, w, s, k) => { lift(p, 25 + s, k * 0.3); if (k) p[27 + s].visibility = 0.05; }],
    knie: [10, (p, w, s, k) => { p[27].y = p[28].y = 1.2; p[27].visibility = p[28].visibility = 0.1; lift(p, 25 + s, k * 0.3); }],
    seite: [10, (p, w, s, k) => { p[27 + s].x += (s ? -1 : 1) * k * 0.45 * 0.16 / ASPECT; }],
  };
  for (const n in cases) { const { L, feet } = run(cases[n][1]); assert.ok(Math.abs(feet.length - cases[n][0]) <= 1, `${n}: ${feet.length}`); assert.ok(L.legs, n); for (let i = 1; i < feet.length; i++) assert.notEqual(feet[i].limb, feet[i - 1].limb, n); }
});
test('Bei „Leicht“ zählt jeder Fuß, ein Tritt vor dem Schlag wird sofort belohnt', () => {
  const run = (easy, limb, d) => { const J = new Judge(new Delay(0.3), easy); J.add({ t: 5, limb: 'lf' }); return J.move({ limb, type: 'hit', t: 5.3 + d }).length; };
  assert.equal(run(true, 'rf', 0), 1); assert.equal(run(false, 'rf', 0), 0); assert.equal(run(true, 'lf', -0.18), 1); assert.equal(run(true, 'lf', 0.35), 1);
});
