// Die Kapelle: setzt Melodie, Harmonien und einen Stil zu fertigen Abschnitten zusammen.
import { desk } from './klang.mjs';
const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6, 9] };
// "F#m/A" → Bassgrundton und Töne in mittlerer Lage
export const chord = (w) => { const m = /^([A-G][#b]?)(m7|m|7|dim)?(?:\/([A-G][#b]?))?$/.exec(w); if (!m) throw new Error(`Akkord? ${w}`); const r = PC[m[1]], b = PC[m[3] || m[1]]; return { bass: b + (b < 5 ? 36 : 24), five: (b + 7) % 12, tones: KIND[m[2] || ''].map((k) => 57 + ((r + k - 57 % 12 + 24) % 12)).sort((a, c) => a - c) }; };
// Schlagzeug je Taktart (16 = Viervierteltakt, 12 = Walzer, 9 = drei Triolenschläge) und Stärke. x laut, o mittel, - leise
const DRUM = {
  house: { 16: [
    { kick: 'x...x...x...x...', hat: '..o...o...o...o.', snap: '....x.......x...' },
    { kick: 'x...x...x...x...', clap: '....x.......x...', open: '..x...x...x...x.', hat: 'o-o-o-o-o-o-o-o-' },
    { kick: 'x...x...x...x...', clap: '....x.......x...', snare: '....x.......x...', open: '..x...x...x...x.', shaker: 'xooxxooxxooxxoox' }] },
  dnb: { 16: [
    { kick: 'x.........x.....', hat: 'x-o-x-o-x-o-x-o-', snap: '....x.......x...' },
    { kick: 'x.........x.....', snare: '....x.......x...', hat: 'x-o-x-o-x-o-x-o-', shaker: '-o-o-o-o-o-o-o-o' },
    { kick: 'x.........x.....', snare: '....x..o.o..x..o', hat: 'x.o.x.o.x.o.x.o.', shaker: 'oxoxoxoxoxoxoxox', open: '..o...o...o...o.' }] },
  swing: { 16: [
    { kick: 'x.......x.......', snap: '....x.......x...', hat: 'x..ox..ox..ox..o' },
    { kick: 'x...x...x...x...', snap: '....x.......x...', hat: 'x..ox..ox..ox..o', shaker: '..o...o...o...o.' },
    { kick: 'x...x...x...x...', snare: '....x.......x..o', clap: '....x.......x...', open: '..x...x...x...x.', hat: 'x..ox..ox..ox..o' }] },
  klein: { 16: [
    { snap: '....o.......o...', shaker: 'o.o.o.o.o.o.o.o.' },
    { kick: 'o.......o.......', snap: '....x.......x...', shaker: 'x-o-x-o-x-o-x-o-', tamb: '..o...o...o...o.' },
    { kick: 'x...o...x...o...', clap: '....o.......o...', shaker: 'x-o-x-o-x-o-x-o-', tamb: '..x...x...x...x.' }] },
  walzer: { 12: [
    { kick: 'x...........', snap: '....o...o...' },
    { kick: 'x...........', clap: '....x...o...', hat: 'x.o.x.o.x.o.', shaker: '..o...o...o.' },
    { kick: 'x.....x.....', snare: '....x...o...', clap: '....x...x...', open: '..x...x...x.', shaker: 'xooxxooxxoox' }] },
  ritt: { 9: [
    { kick: 'x..x..x..', hat: 'x.ox.ox.o' },
    { kick: 'x..x..x..', snare: '...x.....', clap: '...x.....', hat: 'x.ox.ox.o', open: '..o..o..o' },
    { kick: 'x..x..x..', snare: '...x..o.o', clap: '...x.....', open: '..x..x..x', shaker: 'xooxooxoo' }] },
  strom: { 12: [
    { kick: 'x...........', hat: 'x-o-x-o-x-o-', snap: '........x...' },
    { kick: 'x.....x.....', snare: '....x...x...', hat: 'x-o-x-o-x-o-', open: '..o...o...o.' },
    { kick: 'x...x...x...', snare: '....x...x...', clap: '....x...x...', open: '..x...x...x.', shaker: 'xoxoxoxoxoxo' }] },
  trommel: { 16: [
    { l: 'x.....x.x.......', m: '...x......x...x.' },
    { kick: 'x.......x.......', l: 'x..x..x.x..x..x.', m: '....x.......x.x.', snap: '....x.......x...' },
    { kick: 'x..x..x.x.......', snare: '....x.......x...', l: 'x..x..x.x..x..x.', h: '......x.......xx', open: '..o...o...o...o.', shaker: 'xooxxooxxooxxoox' }] },
};
const VOL = { kick: 1, snare: 0.7, clap: 0.55, snap: 0.55, hat: 0.3, open: 0.34, shaker: 0.4, tamb: 0.4, l: 0.7, m: 0.55, h: 0.5 }, PAN = { hat: 0.25, open: -0.15, shaker: -0.35, tamb: 0.35, l: -0.3, h: 0.3 };
// Bassfiguren: Schritt im Schlag, Länge, Oktave
const BASS = { off: [[2, 1.6, 0]], drive: [[0, 1.6, 0], [2, 1.4, 0]], rag: [[0, 1.6, 0]], gallop: [[0, 1.5, 0], [2, 0.9, 0], [3, 0.9, 12]], one: [[0, 2.5, 0]], trio: [[0, 1.2, 0], [2, 0.8, 12]] };

export function kapelle(o) {
  const S = desk(o), W = o.bar || 16, Q = o.beat || 4, style = o.style;
  // m: Melodie, pick: Auftakt in Schritten, ins: "Instrument:Transposition:Lautstärke[:Echo]", ch: Harmonien, per: Schritte je Harmonie
  S.teil = (b0, n, { m, pick = 0, ins = '', ch, per = W, lv = 0, bass = 'off', bv = 0.4, stab = 0, sv = 'pluck', pad = 0, crash = 0.4, fill = true, st = style, room = 0.3, gate = 0.9 }) => {
    const s0 = b0 * W, B = Math.round(W / Q);
    if (m) for (const w of ins.split(' ').filter(Boolean)) { const [v, up, vol, echo] = w.split(':'); S.seq(v, s0 - pick, m, +vol, { up: +up, echo: +(echo || 0), room, gate, pan: v === 'pizz' ? -0.15 : 0 }); }
    if (m) { const len = m.reduce((a, [, d]) => a + d, 0); if (Math.abs(len - n * W) > 0.01) throw new Error(`Takt ${b0}: Melodie hat ${len} statt ${n * W} Schritte`); }
    if (lv) for (let b = 0; b < n; b++) { const row = DRUM[st][W][lv - 1], last = fill && b === n - 1; for (const k in row) S.beat(s0 + b * W, last && lv > 1 && 'snare clap'.includes(k) ? row[k].slice(0, W - Q) + (W === 9 ? 'xxx' : k === 'snare' ? 'x.xx' : 'x...') : row[k], k, VOL[k], PAN[k]); if (last && lv > 1) for (let i = 0; i < Q; i++) S.d(['h', 'h', 'm', 'l'][i], s0 + b * W + W - Q + i, 0.5, 0.4 - i * 0.25); }
    if (lv > 1 && crash) S.d('crash', s0, crash);
    if (ch) { const list = ch.trim().split(/\s+/); if (Math.abs(list.length * per - n * W) > 0.01) throw new Error(`Takt ${b0}: ${list.length} Harmonien statt ${n * W / per}`);
      list.forEach((c, i) => { const s = s0 + i * per, { bass: r, five, tones } = chord(c); let low = five + 24; if (low < r - 7) low += 12; if (low > r + 7) low -= 12; if (low < 28) low += 12;
        for (let q = 0; q < per / Q; q++) { const t = s + q * Q;
          if (bass && bv) { if (bass === 'schreit') { const bar = Math.round(t - s0) % W / Q; if (W === 12 ? bar === 0 : bar % 2 === 0) S.n('bass', t, bar && W === 16 ? low : r, 2.4, bv, { room: 0 }); } else if (bass === 'lang') { if (!q) S.n('bass', t, r, per * 0.92, bv, { room: 0 }); } else for (const [f, d, up] of BASS[bass]) S.n('bass', t + f, (bass === 'rag' && q % 2 ? low : r) + up, d, bv * (f ? 0.85 : 1), { room: 0 }); }
          if (stab) { const bar = Math.round(t - s0) % W / Q, hit = bass === 'schreit' ? (W === 12 ? bar > 0 : bar % 2 === 1) : true, f = bass === 'schreit' ? 0 : Q === 3 ? 2 : 2; if (hit) for (const x of tones) S.n(sv, t + f, x, 1, stab, { pan: (x % 3 - 1) * 0.35, room: 0.3 }); } }
        if (pad) tones.forEach((x, k) => S.n('strings', s, x, per * 0.98, pad, { pan: (k - 1) * 0.35, room: 0.5 })); }); }
  };
  // Anlauf: Wirbel und Rauschen vor dem nächsten Höhepunkt
  S.anlauf = (b, n = 1, v = 1) => { const s = b * W, L = n * W; for (let i = 0; i < L - 1; i++) if (i >= L / 2 || i % 2 === 0) S.d('snare', s + i, (0.1 + 0.4 * i / L) * v); S.rise(s, L - 1, 0.5 * v); };
  return S;
}
export const up = (m, k) => m.map(([n, d]) => [n === null ? n : n + k, d]);
