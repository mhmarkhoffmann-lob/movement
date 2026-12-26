// Drei Klassiker, aus den gemeinfreien Noten neu gesetzt. Ein Schritt ist eine Sechzehntel, ein Takt hat 16 Schritte.
import { desk, N, note } from './klang.mjs';
const T = (s) => s.split(' ').map(note), sum = (l) => l.reduce((a, [, d]) => a + d, 0);
const check = (name, l, want) => { if (Math.abs(sum(l) - want) > 1e-6) throw new Error(`${name}: ${sum(l)} statt ${want} Schritte`); return l; };

// ---------- Rossini, Ouvertüre zu "Wilhelm Tell" (1829), Galopp, E-Dur ----------
export function rossini() {
  const S = desk({ bars: 42, bpm: 152 });
  // Themen beginnen mit zwei Schritten Auftakt
  const A = check('A', N('b4 1 b4 1 | b4 2 b4 1 b4 1 b4 2 b4 1 b4 1 | e5 2 fis5 2 gis5 2 b4 1 b4 1 | b4 2 b4 1 b4 1 e5 2 gis5 2 | fis5 2 dis5 2 b4 2 b4 1 b4 1 | b4 2 b4 1 b4 1 b4 2 b4 1 b4 1 | e5 2 fis5 2 gis5 2 e5 1 gis5 1 | b5 5 a5 1 gis5 1 fis5 1 | e5 2 gis5 2 e5 2'), 64);
  const Bm = check('B', N('gis5 1 gis5 1 | gis5 2 gis5 1 gis5 1 gis5 2 gis5 1 gis5 1 | gis5 2 cis6 2 gis5 2 cis6 2 | gis5 2 cis6 2 gis5 2 fis5 2 | e5 2 dis5 2 cis5 2 gis5 1 gis5 1 | gis5 2 gis5 1 gis5 1 gis5 2 gis5 1 gis5 1 | gis5 2 cis6 2 gis5 2 cis6 2 | gis5 2 cis6 2 b5 2 ais5 2 | b5 6 fis5 2 | fis5 2 fis5 1 fis5 1 fis5 2 gis5 2 | a5 2 fis5 4 a5 2 | gis5 2 e5 4 gis5 2 | fis5 2 b4 4 fis5 2 | fis5 2 fis5 1 fis5 1 fis5 2 gis5 2 | a5 2 fis5 4 a5 2 | gis5 2 e5 4 gis5 2 | fis5 2 b4 2 b4 2'), 128);
  const C1 = 'e5 2 e5 1 e5 1 e5 2 e5 2 | gis5 6 fis5 2 | e5 2 dis5 2 e5 2 cis5 2 | b4 1 cis5 1 b4 1 cis5 1 b4 1 cis5 1 dis5 1 e5 1 | a4 1 b4 1 a4 1 b4 1 a4 1 b4 1 cis5 1 dis5 1 | gis4 1 a4 1 gis4 1 a4 1 gis4 1 a4 1 b4 1 cis5 1 |';
  const C = check('C', N(`${C1} fis4 1 gis4 1 fis4 1 gis4 1 fis4 1 gis4 1 fis4 1 gis4 1 | fis4 2 b4 1 b4 1 b4 2 b4 2 | ${C1} fis4 2 gis4 2 b4 1 a4 1 gis4 1 fis4 1 | e4 6 . 2`), 128);
  // Harmonien je halbem Takt: Grundton Bass, Akkord
  const H = { E: ['e2', 'gis4 b4 e5'], B: ['b1', 'fis4 a4 b4 dis5'], cm: ['cis2', 'gis4 cis5 e5'], A: ['a1', 'a4 cis5 e5'], Fs: ['fis1', 'fis4 ais4 cis5 e5'], fm: ['fis1', 'fis4 a4 cis5'], Gs: ['gis1', 'gis4 b4 dis5'], BB: ['b1', 'fis4 b4 dis5'] };
  const hA = 'E E E B E E B E', hB = 'cm cm cm cm cm cm Fs BB B B E BB B B E BB', hC = 'E Gs A E B E Fs B E Gs A E B E B E';
  const groove = (bar, n, lvl, bars) => { for (let b = 0; b < n; b++) { const s = (bar + b) * 16, last = b === n - 1;
    S.beat(s, last ? 'x...x...x...x.x.' : 'x...x...x...x...', 'kick', 1);
    if (lvl > 0) { S.beat(s, last ? '....x.......x.xx' : '....x.......x...', 'clap', 0.6, 0, 0.2); S.beat(s, '..x...x...x...x.', 'open', 0.36, 0.12); S.beat(s, 'x.ooxoooxoooxooo', 'hat', 0.26, -0.25); }
    if (lvl > 1) { S.beat(s, '....x.......x...', 'snare', 0.55, 0, 0.12); S.beat(s, 'o.xxo.xxo.xxo.xx', 'tamb', 0.3, 0.35); }
    if (last && lvl > 0) ['h', 'h', 'm', 'l'].forEach((k, i) => S.d(k, s + 12 + i, 0.6, 0.4 - i * 0.25)); } };
  const harmony = (bar, list, { bass = 0.4, stab = 0.16, voice = 'pluck', gallop = false } = {}) => list.split(' ').forEach((h, i) => { const s = bar * 16 + i * 8, [r, ch] = H[h], root = note(r);
    if (bass) (gallop ? [[0, 1.5, 0], [2, 0.9, 0], [3, 0.9, 0], [4, 1.5, 12], [6, 0.9, 0], [7, 0.9, 12]] : [[2, 1.6, 0], [6, 1.6, 0], [7, 0.8, 12]]).forEach(([o, d, up]) => S.n('bass', s + o, root + up, d, bass, { room: 0 }));
    if (stab) for (const o of [2, 6]) for (const n of T(ch)) S.n(voice, s + o, n, 1, stab, { pan: (n % 3 - 1) * 0.35, room: 0.3 }); });
  const pad = (bar, list, v) => list.split(' ').forEach((h, i) => T(H[h][1]).forEach((n, k) => S.n('strings', bar * 16 + i * 8, n - (k > 1 ? 12 : 0), 7.8, v, { pan: (k - 1) * 0.35, room: 0.5 })));

  // 0–1 Fanfare: Trompeten im Galopprhythmus
  S.d('crash', 0, 0.4); S.d('boom', 0, 0.5);
  for (const [n, p] of [['e4', -0.3], ['b4', 0.2], ['e5', 0]]) S.seq('brass', 0, N(`${n} 2 ${n} 1 ${n} 1 ${n} 2 ${n} 1 ${n} 1 ${n} 2 ${n} 2 ${n} 2 ${n} 2`), 0.2, { pan: p, room: 0.5, gate: 0.75 });
  for (const [n, p] of [['fis4', -0.3], ['b4', 0.2], ['dis5', 0]]) S.seq('brass', 16, N(`${n} 2 ${n} 1 ${n} 1 ${n} 2 ${n} 1 ${n} 1 ${n} 6`), 0.2, { pan: p, room: 0.5, gate: 0.8 });
  S.beat(0, 'x.xxx.xxx.x.x.x.', 'snare', 0.35, 0, 0.3); S.beat(16, 'x.xxx.xxx.xxxxxx', 'snare', 0.42, 0, 0.3); S.beat(0, 'x.......x.......x.......x.......', 'kick', 0.9); S.rise(16, 14, 0.4);
  // 2–5 Thema leicht: gezupft, dazu Glöckchen
  S.seq('pizz', 30, A, 0.6, { pan: -0.1, room: 0.35, oct: [0, 12], octVol: 0.35 }); S.seq('spicc', 30, A, 0.3, { pan: 0.25, up: -12 }); groove(2, 4, 1); harmony(2, hA, { stab: 0.09 });
  // 6–9 Thema voll
  S.d('crash', 96, 0.45); S.seq('lead', 94, A, 0.3, { echo: 0.14 }); S.seq('spicc', 94, A, 0.38, { oct: [0, 12] }); groove(6, 4, 2); harmony(6, hA, { gallop: true, stab: 0.13 });
  // 10–17 Mittelteil in Moll: Streicher und Blech im Wechsel
  S.d('crash', 160, 0.4); S.seq('spicc', 158, Bm.slice(0, 45), 0.55, { oct: [0, -12], octVol: 0.8 }); S.seq('lead', 158, Bm, 0.17, { echo: 0.2 }); pad(10, hB, 0.09);
  S.seq('brass', 158, Bm, 0.2, { up: -12, room: 0.4 }); groove(10, 4, 1); groove(14, 4, 2); harmony(10, hB, { gallop: true, stab: 0.08 });
  // 18–21 Thema zurück, strahlend
  S.d('crash', 288, 0.45); S.seq('lead', 286, A, 0.28, { echo: 0.14, oct: [0, 12], octVol: 0.5 }); S.seq('brass', 286, A, 0.2, { room: 0.4 }); groove(18, 4, 2); harmony(18, hA, { gallop: true, stab: 0.13 });
  // 22–29 Tutti mit den rasenden Läufen
  S.d('crash', 352, 0.5); S.d('crash', 416, 0.4); S.seq('spicc', 352, C, 0.5, { oct: [0, 12], octVol: 0.9 }); S.seq('lead', 352, C, 0.24, { up: 12, echo: 0.08 }); S.seq('brass', 352, C.slice(0, 11), 0.26, { oct: [0, -12] }); S.seq('brass', 416, C.slice(0, 11), 0.26, { oct: [0, -12] });
  groove(22, 4, 2); groove(26, 4, 2); harmony(22, hC, { gallop: true, stab: 0.12 });
  // 30–33 Atempause: nur Celesta und Streicher, dann Anlauf
  S.d('boom', 480, 0.6); S.fall(480, 24, 0.3); S.seq('celesta', 478, A, 0.24, { up: 12, echo: 0.3, room: 0.6 }); pad(30, hA, 0.13); S.seq('pizz', 478, A, 0.35, { pan: 0.2 });
  S.beat(480, '....x.......x...', 'snap', 0.5, 0, 0.4); S.beat(496, '....x.......x...', 'snap', 0.5, 0, 0.4); S.beat(512, 'x...x...x...x...x.x.x.x.xxxxxx..', 'snare', 0.4, 0, 0.15); S.beat(512, 'x...x...x...x...x...x...x.......', 'kick', 0.8); S.rise(512, 30, 0.6);
  // 34–41 Finale: zweimal das Thema mit allem
  for (const k of [0, 1]) { const b = 34 + k * 4, s = b * 16; S.d('crash', s, 0.5); if (!k) S.d('boom', s, 0.5); S.seq('lead', s - 2, A, 0.31, { echo: 0.14, oct: k ? [0, 12] : [0], octVol: 0.6 }); S.seq('brass', s - 2, A, 0.22, { oct: [0, -12], room: 0.4 }); S.seq('spicc', s - 2, A, 0.36, { up: 12 }); pad(b, hA, 0.07); groove(b, 4, 2); harmony(b, hA, { gallop: true, stab: 0.13 }); }
  return S.done();
}

// ---------- Beethoven, 5. Sinfonie (1808), 1. Satz, c-Moll ----------
// Ein Takt bei Beethoven (2/4) sind hier vier Schritte.
export function beethoven() {
  const S = desk({ bars: 44, bpm: 128 });
  const slow = N('. 2 g4 2 g4 2 g4 2 es4 8 | . 2 f4 2 f4 2 f4 2 d4 8');
  // Takte 6–21
  const T1 = check('T1', N('. 1 g4 1 g4 1 g4 1 . 1 as4 1 as4 1 as4 1 . 1 es5 1 es5 1 es5 1 c5 4 | . 1 g4 1 g4 1 g4 1 . 1 as4 1 as4 1 as4 1 . 1 f5 1 f5 1 f5 1 d5 4 | d5 1 g5 1 g5 1 f5 1 es5 4 d5 1 g5 1 g5 1 f5 1 es5 4 | d5 1 g5 1 g5 1 f5 1 es5 2 . 2 c5 2 . 2 g5 4'), 64);
  // Takte 44–55, die Kaskade
  const K = check('K', N('c6 1 es6 1 es6 1 es6 1 c6 1 g5 1 g5 1 g5 1 es5 1 c5 1 g4 1 g4 1 es4 1 c4 1 c4 1 c4 1 | b3 1 d6 1 d6 1 d6 1 b5 1 g5 1 f5 1 f5 1 d5 1 b4 1 g4 1 f4 1 d4 1 b3 1 c4 1 c4 1 | c4 1 es6 1 es6 1 es6 1 c6 1 a5 1 a5 1 a5 1 ges5 1 es5 1 es5 1 es5 1 c5 1 a4 1 a4 1 a4 1'), 48);
  const horn = N('. 1 bes3 1 bes3 1 bes3 1 es4 4 f4 4 bes3 4');
  // Takte 63–93, zweites Thema
  const L1 = N('bes4 2 es5 2 d5 2 es5 2 f5 2 c5 2 c5 2 bes4 2'), L2 = check('L2', N('bes4 2 c5 2 des5 2 c5 2 bes4 2 c5 2 bes4 2 as4 2 | des5 2 es5 2 f5 2 es5 2 des5 2 es5 2 des5 2 c5 2'), 32), L3 = N('es5 2 f5 2 ges5 2 f5 2 es5 2 f5 2 ges5 2 f5 2');
  // Takte 94–101
  const R = check('R', N('bes5 5 c6 1 bes5 1 as5 1 as5 1 g5 1 f5 1 es5 1 es5 1 d5 1 c5 1 d5 1 | f5 1 es5 1 bes4 1 g4 1 d5 1 c5 1 as4 1 f4 1 c5 1 bes4 1 g4 1 es4 1 . 1 a4 1 bes4 1 a4 1'), 32);
  const chords = { cm: ['c2', 'g3 c4 es4'], g: ['g1', 'g3 b3 d4 f4'], d: ['fis1', 'a3 c4 d4 fis4'], as: ['as1', 'as3 c4 es4'], adim: ['a1', 'a3 c4 es4 ges4'], bes: ['bes1', 'bes3 d4 f4'], es: ['es2', 'g3 bes3 es4'], b7: ['bes1', 'as3 bes3 d4 f4'], c7: ['c2', 'g3 bes3 c4 e4'], fm: ['f1', 'as3 c4 f4'], ces: ['b1', 'as3 b3 es4'], des: ['cis2', 'as3 des4 f4'] };
  const drum = (bar, n, kick, extra = 0, fillin = true) => { for (let b = 0; b < n; b++) { const s = (bar + b) * 16, last = fillin && b === n - 1; S.beat(s, kick, 'kick', 1); S.beat(s, last ? '....x.......x.ox' : '....x.......x...', 'snare', 0.85, 0, 0.14); S.beat(s, '....x.......x...', 'clap', 0.4, 0, 0.2); S.beat(s, 'x-o-x-o-x-o-x-o-', 'hat', 0.36, 0.25); if (extra) { S.beat(s, '..x...x...x...x.', 'open', 0.34, -0.2); S.beat(s, 'o.xoo.xoo.xoo.xo', 'shaker', 0.4, -0.35); } if (last) ['h', 'm', 'm', 'l'].forEach((k, i) => S.d(k, s + 12 + i, 0.7, 0.4 - i * 0.25)); } };
  // hs: Harmonie je Beethoven-Takt (vier Schritte). Gitarre und Bass spielen das Klopfen: Pause, drei Schläge
  const riff = (bar, hs, { g = 0.3, b = 0.42, pad = 0 } = {}) => hs.split(' ').forEach((h, i) => { const s = bar * 16 + i * 4, [r, ch] = chords[h], root = note(r); if (b) { S.n('bass', s, root, 0.9, b, { room: 0 }); for (const o of [1, 2, 3]) S.n('bass', s + o, root, 0.7, b * 0.8, { room: 0 }); } if (g) { for (const [o, v] of [[0, 1], [1, 0.75], [2, 0.75], [3, 0.75]]) S.n('chug', s + o, root + (root < 36 ? 12 : 12), 1, g * v, { room: 0.08 }); } if (pad) T(ch).forEach((n, k) => S.n('strings', s, n + 12, 3.9, pad, { pan: (k - 1) * 0.35, room: 0.5 })); });
  const slam = (s, root, d = 7.5) => { S.n('guitar', s, root + 12, d, 0.42, { room: 0.25 }); S.n('growl', s, root, d, 0.5, { w: 0.01, room: 0 }); };

  // 0–3 Das Schicksal klopft: groß und langsam, dann schneller
  S.seq('strings', 0, slow, 0.42, { oct: [0, -12, 12], octVol: 0.8, room: 0.6 }); S.seq('brass', 0, slow, 0.3, { oct: [0, -12], room: 0.5 }); S.seq('guitar', 0, slow, 0.34, { up: -12, room: 0.3 });
  for (const [s, n] of [[2, 'g2'], [4, 'g2'], [6, 'g2'], [8, 'es2'], [18, 'f2'], [20, 'f2'], [22, 'f2'], [24, 'd2']]) { S.n('timp', s, note(n), 1, 0.6, { room: 0.4 }); S.d('kick', s, 0.9, 0, 0.2); } S.d('boom', 8, 0.8); S.d('boom', 24, 0.8); S.d('crash', 8, 0.4); S.d('crash', 24, 0.4);
  for (let i = 0; i < 6; i++) { const s = 32 + i * 4; S.seq('spicc', s, N(i % 2 ? '. 1 f4 1 f4 1 f4 1' : '. 1 g4 1 g4 1 g4 1'), 0.35 + i * 0.05, { oct: [0, 12] }); for (const o of [1, 2, 3]) { S.n('timp', s + o, note('g2'), 1, 0.25 + i * 0.05); S.d('snare', s + o, 0.15 + i * 0.07); } S.d('kick', s, 0.7); } S.rise(32, 24, 0.55); S.seq('brass', 56, N('g3 2 g3 2 g3 2 . 2'), 0.4, { oct: [0, 12] }); for (const o of [0, 2, 4]) { S.d('kick', 56 + o, 1); S.d('snare', 56 + o, 0.8); S.n('guitar', 56 + o, note('g2'), 1.2, 0.4); }
  const h1 = 'cm cm cm cm cm cm g g g cm g cm g cm d g';
  // 4–7 Thema, Streicher vorn
  S.d('crash', 64, 0.45); S.seq('spicc', 64, T1, 0.6, { oct: [0, -12], octVol: 0.7, room: 0.35 }); S.seq('strings', 64, T1.map(([n, d]) => [d >= 2 ? n : null, d]), 0.25, { room: 0.5 }); drum(4, 4, 'x.....x.x.......'); riff(4, h1, { g: 0.12 });
  // 8–11 Thema mit voller Band
  S.d('crash', 128, 0.5); S.seq('lead', 128, T1, 0.34, { echo: 0.12 }); S.seq('spicc', 128, T1, 0.45, { up: 12 }); S.seq('brass', 128, T1, 0.25, { up: -12 }); drum(8, 4, 'x..x..x.x.x.....', 1); riff(8, h1, { g: 0.36 });
  // 12–14 Kaskade, 15 zwei Schläge, 16–17 Hornruf
  S.d('crash', 192, 0.45); S.seq('spicc', 192, K, 0.6, { oct: [0, -12], octVol: 0.6 }); S.seq('lead', 192, K, 0.24, { echo: 0.1 }); drum(12, 3, 'x...x...x...x...', 1, false); riff(12, 'cm cm cm cm g g g g adim adim adim adim', { g: 0.34 });
  slam(240, note('a1'), 3); slam(248, note('bes1'), 3); for (const s of [240, 248]) { S.d('kick', s, 1); S.d('snare', s, 0.8); S.d('crash', s, 0.45); T(s === 240 ? 'a4 c5 es5 ges5' : 'bes4 d5 f5 bes5').forEach((n) => S.n('brass', s, n, 2.5, 0.17, { room: 0.6 })); }
  for (const k of [0, 1]) { S.seq('brass', 256 + k * 16, horn, k ? 0.32 : 0.5, { oct: k ? [0, 12] : [0], octVol: 0.8, room: 0.7 }); [1, 2, 3].forEach((o) => S.n('timp', 256 + k * 16 + o, note('bes1'), 1, 0.5)); S.beat(256 + k * 16, 'x-o-x-o-x-o-x-o-', 'hat', 0.3, 0.25); S.beat(256 + k * 16, k ? 'x...x...x...x.x.' : 'x.......x.......', 'kick', 0.9); }
  S.beat(272, '........x.x.xxxx', 'snare', 0.5); S.rise(272, 16, 0.35);
  // 18–21 Zweites Thema, hell und singend, das Klopfen bleibt im Bass
  S.d('crash', 288, 0.35); for (const k of [0, 1, 2, 3]) S.seq(k < 2 ? 'strings' : 'lead', 288 + k * 16, L1, k < 2 ? 0.42 : 0.24, { up: k > 1 ? 12 : 0, room: 0.45, echo: 0.15, gate: 1 }); for (const k of [2, 3]) S.seq('strings', 288 + k * 16, L1, 0.3, { oct: [0, 12], gate: 1, room: 0.45 });
  drum(18, 4, 'x.....x...x.....', 1); riff(18, 'es b7 b7 es es b7 b7 es es b7 b7 es es b7 b7 es', { g: 0, b: 0.36, pad: 0.07 });
  // 22–25 Steigerung
  S.seq('strings', 352, L2, 0.36, { oct: [0, 12], gate: 1, room: 0.4 }); S.seq('lead', 352, L2, 0.16, { gate: 1 }); for (const k of [0, 1]) S.seq('lead', 384 + k * 16, L3, 0.2 + k * 0.06, { oct: [0, 12], gate: 1 }); for (const k of [0, 1]) S.seq('strings', 384 + k * 16, L3, 0.32, { oct: [0, 12], gate: 1 });
  drum(22, 2, 'x...x...x...x...', 1, false); riff(22, 'es c7 c7 fm des es es as adim adim bes bes ces ces adim adim', { g: 0.2, b: 0.36, pad: 0.06 }); S.beat(384, 'x...x...x...x...x.x.x.x.xxxxxxxx', 'snare', 0.5); S.beat(384, 'x...x...x...x...x...x...x...x...', 'kick', 0.9); S.rise(384, 32, 0.6);
  // 26–27 Läufe
  S.d('crash', 416, 0.5); S.d('boom', 416, 0.5); S.seq('lead', 416, R, 0.32, { echo: 0.1 }); S.seq('spicc', 416, R, 0.5, { oct: [0, -12] }); drum(26, 2, 'x...x...x...x...', 1); riff(26, 'b7 b7 es b7 es as es bes', { g: 0.32 });
  // 28–35 Die harte Stelle: halbes Tempo, knurrender Bass, Motiv in Zeitlupe
  for (let k = 0; k < 4; k++) { const s = 448 + k * 32, hi = k > 1; S.d('crash', s, 0.5); S.d('boom', s, 0.6);
    for (const [o, r, end] of [[0, 'g1', 'es1'], [16, 'f1', 'd1']]) { for (const q of [2, 4, 6]) { S.n('growl', s + o + q, note(r) + 12, 1.5, 0.55, { w: 4, room: 0.04 }); S.n('guitar', s + o + q, note(r) + 24, 1.4, 0.3, { room: 0.1 }); S.d('kick', s + o + q, 0.95); } S.n('growl', s + o + 8, note(end) + 12, k % 2 ? 4 : 7.6, 0.58, { w: k % 2 ? 8.533 : 6.4, room: 0.04 }); if (k % 2) S.n('growl', s + o + 12, note(end) + 12, 3.6, 0.58, { w: 12.8, room: 0.04 }); S.n('guitar', s + o + 8, note(end) + 24, 7, 0.3, { room: 0.15 }); S.d('snare', s + o + 8, 1, 0, 0.35); S.d('clap', s + o + 8, 0.6, 0, 0.35); S.d('kick', s + o + 14, 0.8); S.beat(s + o, 'x.o.x.o.x.o.x.oo', 'hat', 0.32, 0.25); }
    if (hi) S.seq('brass', s, slow, 0.3, { oct: [0, 12], room: 0.5 }); S.seq('strings', s, slow, hi ? 0.42 : 0.34, { up: 12, room: 0.6 }); if (k === 1) S.seq('pluck', s, T1.slice(0, 30), 0.28, { up: 12, echo: 0.4 }); if (k === 3) S.seq('spicc', s, K.slice(0, 32), 0.45, { echo: 0.15 }); }
  S.rise(560, 16, 0.4);
  // 36–39 Thema, alles was da ist
  S.d('crash', 576, 0.55); S.seq('lead', 576, T1, 0.33, { oct: [0, 12], octVol: 0.6, echo: 0.12 }); S.seq('spicc', 576, T1, 0.45, { up: 12 }); S.seq('brass', 576, T1, 0.28, { oct: [0, -12] }); drum(36, 4, 'x..x..x.x.x...x.', 1); riff(36, h1, { g: 0.38, pad: 0.05 });
  // 40–43 Kaskade und Schluss-Schläge, danach beginnt es von vorn
  S.d('crash', 640, 0.5); S.seq('spicc', 640, K.slice(0, 32), 0.6, { oct: [0, -12] }); S.seq('lead', 640, K.slice(0, 32), 0.28); drum(40, 2, 'x...x...x...x...', 1); riff(40, 'cm cm cm cm g g g g', { g: 0.38 });
  for (const [s, r, ch, d] of [[672, 'c2', 'c5 es5 g5 c6', 1.6], [676, 'g1', 'b4 d5 g5', 1.6], [680, 'c2', 'c5 es5 g5 c6', 1.6], [684, 'g1', 'b4 d5 g5', 1.6], [688, 'c2', 'g4 c5 es5 g5 c6', 6]]) { slam(s, note(r), d); T(ch).forEach((n) => S.n('brass', s, n, d, 0.16, { room: 0.7 })); T(ch).forEach((n) => S.n('strings', s, n, d, 0.16, { room: 0.7 })); S.d('kick', s, 1, 0, 0.2); S.d('snare', s, 0.8, 0, 0.3); S.n('timp', s, note(r) + 12, 1, 0.6, { room: 0.4 }); if (s < 688) for (const o of [1, 2, 3]) S.d('snare', s + o, 0.25); } S.d('crash', 688, 0.6); S.d('boom', 688, 0.7);
  return S.done();
}

// ---------- Grieg, "In der Halle des Bergkönigs" (1875), h-Moll ----------
export function grieg() {
  // Tempo: schleicht mit 104 los, rast am Ende mit 184, Schluss etwas ruhiger
  const S = desk({ bars: 58, loop: false, bpm: (b) => (b < 1 ? 104 : b < 48 ? 104 + 80 * ((b - 1) / 47) ** 1.15 : 184), level: (b) => (b < 1 ? 0.45 : b < 17 ? 0.38 + 0.03 * b : b < 29 || b > 30 ? 1 : 0.7) });
  const A = check('A', N('b4 2 cis5 2 d5 2 e5 2 fis5 2 d5 2 fis5 4 | f5 2 cis5 2 f5 4 e5 2 c5 2 e5 4 | b4 2 cis5 2 d5 2 e5 2 fis5 2 d5 2 fis5 2 b5 2 | a5 2 fis5 2 d5 2 fis5 2 a5 8'), 64);
  const F1 = 'fis5 2 gis5 2 ais5 2 b5 2 cis6 2 ais5 2 cis6 4 |', F = check('F', N(`${F1} d6 2 ais5 2 d6 4 cis6 2 ais5 2 cis6 4 | ${F1} d6 2 ais5 2 d6 4 cis6 8`), 64);
  const Z = N('b4 2 cis5 2 d5 2 e5 2 fis5 2 d5 2 fis5 2 b5 2 | ais5 2 fis5 2 ais5 2 cis6 2 b5 8');
  const bA = 'b fis b fis b fis b fis b fis b fis d a d a', bF = 'fis cis fis cis d ais fis cis fis cis fis cis d ais fis cis', P = { b: 35, fis: 42, d: 38, a: 45, cis: 49, ais: 46 }, root = (w) => (w === 'fis' ? 30 : P[w]);
  const ch = { b: 'fis4 b4 d5', d: 'fis4 a4 d5', fis: 'fis4 ais4 cis5', aug: 'fis4 ais4 d5', x: 'fis4 cis5 f5', y: 'fis4 c5 e5' };
  const low = (bar, f, v, kind) => (f ? bF : bA).split(' ').forEach((w, i) => { const s = bar * 16 + i * 4, base = f && w === 'fis' && i % 2 === 0 ? 30 : P[w]; if (kind === 'pizz') S.n('pizz', s, base + 12, 1, v, { room: 0.35, pan: -0.15 }); else { S.n('bass', s, base, 1.6, v, { room: 0 }); if (kind === 'run') { S.n('bass', s + 2, base, 0.9, v * 0.8, { room: 0 }); S.n('bass', s + 3, base + 12, 0.9, v * 0.65, { room: 0 }); } } });
  const off = (bar, f, v, voice = 'pluck') => { for (let i = 0; i < 16; i++) { const c = f ? (i === 4 || i === 5 || i === 12 || i === 13 ? 'aug' : 'fis') : i > 11 ? 'd' : i === 4 || i === 5 ? 'x' : i === 6 || i === 7 ? 'y' : 'b'; for (const n of T(ch[c])) S.n(voice, bar * 16 + i * 4 + 2, n, 1, v, { pan: (n % 3 - 1) * 0.4, room: 0.3 }); } };
  const drum = (bar, n, lvl) => { for (let b = 0; b < n; b++) { const s = (bar + b) * 16, last = b === n - 1;
    if (lvl === 1) { S.beat(s, 'x.......x.......', 'kick', 0.75); S.beat(s, '....x.......x...', 'snap', 0.55, 0, 0.35); }
    if (lvl === 2) { S.beat(s, 'x...x...x...x...', 'kick', 0.95); S.beat(s, '....x.......x...', 'clap', 0.6, 0, 0.2); S.beat(s, '..x...x...x...x.', 'open', 0.26, 0.15); S.beat(s, 'x.o.x.o.x.o.x.o.', 'hat', 0.28, -0.25); }
    if (lvl === 3) { S.beat(s, last ? 'x...x...x...x.x.' : 'x...x...x...x...', 'kick', 1); S.beat(s, '....x.......x..o', 'snare', 0.75, 0, 0.14); S.beat(s, '....x.......x...', 'clap', 0.5, 0, 0.2); S.beat(s, '..x...x...x...x.', 'open', 0.36, 0.15); S.beat(s, 'xooxxooxxooxxoox', 'shaker', 0.42, -0.35); }
    if (lvl === 4) { S.beat(s, 'x.........x.....', 'kick', 1); S.beat(s, 'x.....x...x...x.', 'kick', 0.5); S.beat(s, '....x..o.o..x..o', 'snare', 0.95, 0, 0.14); S.beat(s, 'x.x.x.x.x.x.x.x.', 'hat', 0.36, 0.25); S.beat(s, 'oxoxoxoxoxoxoxox', 'shaker', 0.4, -0.35); }
    if (last && lvl > 1) ['h', 'h', 'm', 'l'].forEach((k, i) => S.d(k, s + 12 + i, 0.6, 0.4 - i * 0.25)); } };

  // 0 der lange Ton aus der Tiefe
  S.n('strings', 0, 42, 15, 0.3, { room: 0.7 }); S.n('brass', 0, 30 + 12, 14, 0.16, { room: 0.7 }); S.d('boom', 0, 0.35);
  // 1–8 auf Zehenspitzen: tief, gezupft
  S.seq('reed', 16, A, 0.34, { up: -24, room: 0.35 }); S.seq('pizz', 16, A, 0.75, { up: -24, room: 0.35, pan: 0.1 }); low(1, 0, 0.55, 'pizz');
  S.seq('reed', 80, A, 0.36, { up: -24, room: 0.35 }); S.seq('pizz', 80, A, 0.8, { up: -24, room: 0.35, pan: 0.1 }); low(5, 0, 0.55, 'pizz'); drum(5, 4, 1); S.beat(80, '..-...-...-...-.'.repeat(4), 'shaker', 0.8, 0.3);
  // 9–16 Fis-Dur-Teil, der Bass kommt dazu
  S.seq('pizz', 144, F, 0.8, { up: -24, oct: [0, 12], octVol: 0.5, room: 0.3 }); S.seq('reed', 144, F, 0.3, { up: -24 }); low(9, 1, 0.34); drum(9, 4, 1); S.beat(144, 'x-o-x-o-x-o-x-o-'.repeat(4), 'hat', 0.2, -0.25);
  S.seq('pluck', 208, F, 0.36, { up: -12, echo: 0.12 }); S.seq('spicc', 208, F, 0.38, { up: -12 }); S.seq('pizz', 208, F, 0.5, { up: -24 }); low(13, 1, 0.38); off(13, 1, 0.06); drum(13, 4, 2); S.rise(256, 16, 0.3);
  // 17–24 das Thema in der Mitte, jetzt tanzt es
  S.d('crash', 272, 0.35); S.seq('spicc', 272, A, 0.5, { up: -12, oct: [0, 12], octVol: 0.5 }); S.seq('pluck', 272, A, 0.4, { up: -12, echo: 0.15 }); low(17, 0, 0.4); off(17, 0, 0.08); drum(17, 4, 2);
  S.d('crash', 336, 0.35); S.seq('spicc', 336, A, 0.55, { oct: [0, -12], octVol: 0.8 }); S.seq('brass', 336, A, 0.2, { up: -12 }); S.seq('pluck', 336, A, 0.34, { echo: 0.15 }); low(21, 0, 0.42, 'run'); off(21, 0, 0.1); drum(21, 4, 3);
  // 25–28 Fis-Dur, Steigerung; 29–30 Luft anhalten
  S.seq('lead', 400, F, 0.2, { up: -12, echo: 0.1 }); S.seq('spicc', 400, F, 0.5, { up: -12, oct: [0, 12], octVol: 0.5 }); S.seq('brass', 400, F, 0.22, { up: -12 }); low(25, 1, 0.42, 'run'); off(25, 1, 0.1); drum(25, 4, 3);
  S.d('boom', 464, 0.6); S.seq('celesta', 464, A.slice(0, 15), 0.3, { up: 12, echo: 0.3, room: 0.6 }); S.seq('reed', 464, A.slice(0, 15), 0.3, { up: -24 }); S.beat(464, 'x...x...x...x...x.x.x.x.xxxxxx..', 'snare', 0.4); S.rise(464, 30, 0.6);
  // 31–38 volle Musik
  S.d('crash', 496, 0.5); S.d('boom', 496, 0.5); S.seq('lead', 496, A, 0.31, { echo: 0.12 }); S.seq('spicc', 496, A, 0.45, { up: 12 }); S.seq('brass', 496, A, 0.24, { up: -12 }); low(31, 0, 0.44, 'run'); off(31, 0, 0.11); drum(31, 4, 3);
  S.d('crash', 560, 0.45); S.seq('lead', 560, A, 0.3, { oct: [0, 12], octVol: 0.6, echo: 0.12 }); S.seq('spicc', 560, A, 0.45, { oct: [0, 12] }); S.seq('brass', 560, A, 0.28, { oct: [0, -12] }); low(35, 0, 0.44, 'run'); off(35, 0, 0.11); drum(35, 4, 3);
  // 39–46 Breakbeat: es rennt
  S.d('crash', 624, 0.5); S.seq('lead', 624, F, 0.28, { up: -12, oct: [0, 12], octVol: 0.5 }); S.seq('spicc', 624, F, 0.5); S.seq('brass', 624, F, 0.28, { up: -12 }); low(39, 1, 0.44, 'run'); off(39, 1, 0.1); drum(39, 4, 4);
  S.d('crash', 688, 0.5); S.seq('lead', 688, A, 0.32, { oct: [0, 12], octVol: 0.7 }); S.seq('spicc', 688, A, 0.5, { oct: [0, 12] }); S.seq('brass', 688, A, 0.3, { oct: [0, -12] }); low(43, 0, 0.46, 'run'); off(43, 0, 0.12); drum(43, 4, 4);
  // 47–57 Griegs Schluss: Schläge, Lauf, Schläge, Wirbel, Ende
  const hit = (s, v = 1) => { ['gis5', 'a5', 'ais5'].forEach((g, i) => S.n('spicc', s - 0.9 + i * 0.3, note(g), 1, 0.3 * v)); for (const n of T('d5 fis5 b5')) { S.n('brass', s, n, 1.5, 0.24 * v, { room: 0.7 }); S.n('spicc', s, n + 12, 1, 0.4 * v, { room: 0.6 }); } S.n('guitar', s, 47, 1.5, 0.3 * v, { room: 0.3 }); S.d('kick', s, v, 0, 0.2); S.d('snare', s, 0.8 * v, 0, 0.35); S.n('timp', s, 47, 1, 0.6 * v, { room: 0.4 }); };
  const down = (s) => { S.n('bass', s, 35, 2.5, 0.5, { room: 0 }); S.d('kick', s, 1); S.d('boom', s, 0.4); };
  const dash = (bar) => { const s = bar * 16; S.seq('lead', s, Z, 0.32, { oct: [0, 12], octVol: 0.6 }); S.seq('spicc', s, Z, 0.5, { oct: [0, 12] }); S.seq('brass', s, Z, 0.28); [31, 31, 30, 30, 30, 30, 35, 35].forEach((n, i) => { S.n('bass', s + i * 4, n, 1.7, 0.45, { room: 0 }); S.n('bass', s + i * 4 + 2, n + 12, 1.2, 0.34, { room: 0 }); }); drum(bar, 2, 3); };
  for (const b of [47, 48, 51, 52]) { down(b * 16); hit(b * 16 + 4); if (b % 2 || b === 52) S.d('crash', b * 16 + 4, 0.35); } dash(49); dash(53);
  for (let i = 1; i < 8; i++) hit(55 * 16 + i * 4, 0.35 + i * 0.09); down(55 * 16);
  for (let i = 0; i < 15; i++) { S.n('timp', 57 * 16 - 0 + i - 0, 47 - (i % 2 ? 12 : 0), 1, 0.2 + i * 0.03); S.d('snare', 57 * 16 + i, 0.12 + i * 0.045); } S.rise(57 * 16, 15, 0.45);
  down(58 * 16); hit(58 * 16 + 0.001, 1.15); S.d('crash', 58 * 16, 0.6); S.d('boom', 58 * 16, 0.8);
  return S.done();
}
