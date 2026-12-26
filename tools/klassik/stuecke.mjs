// Weitere Klassiker aus gemeinfreien Noten, neu gesetzt. Tonhöhen und Längen in Schritten, "is" ist Kreuz, "es" und "s" sind Be, h heißt b.
import { N } from './klang.mjs';
import { kapelle, up } from './kapelle.mjs';
const T = 4 / 3, tri = (s) => s.split(' ').flatMap((w) => N(`${w} 1`)).map(([n]) => [n, T]), rep = (w, n) => Array(n).fill(w).join(' ');

// ---------- Mozart, Rondo alla Turca (1783), a-Moll ----------
export function turca() {
  const S = kapelle({ bars: 48, bpm: 132, style: 'house' });
  const kopf = 'b4 1 a4 1 gis4 1 a4 1 c5 4 | d5 1 c5 1 b4 1 c5 1 e5 4 | f5 1 e5 1 dis5 1 e5 1 b5 1 a5 1 gis5 1 a5 1 | b5 1 a5 1 gis5 1 a5 1 c6 4 |';
  const A = N(`${kopf} a5 2 c6 2 b5 2 a5 2 | g5 2 a5 2 b5 2 a5 2 | g5 2 a5 2 b5 2 a5 2 | g5 2 fis5 2 e5 4`), cA = 'Am Am Am Am Em Em B Em';
  const B = N('e5 2 f5 2 g5 2 g5 2 | a5 1 g5 1 f5 1 e5 1 d5 2 g4 2 | e5 2 f5 2 g5 2 g5 2 | a5 1 g5 1 f5 1 e5 1 d5 4 | c5 2 d5 2 e5 2 e5 2 | f5 1 e5 1 d5 1 c5 1 b4 2 e4 2 | c5 2 d5 2 e5 2 e5 2 | f5 1 e5 1 d5 1 c5 1 b4 4'), cB = 'C G C G Am E Am E';
  const Z = N(`${kopf} a5 2 b5 2 c6 2 b5 2 | a5 2 gis5 2 a5 2 e5 2 | f5 2 d5 2 c5 4 | b4 3 a4 1 a4 4`), cZ = 'Am Am Am Am Am Am F7 F7 Am/E Bdim/D Am/C Dm Am/E E Am Am';
  const J = N('a5 2 b5 2 cis6 4 | a5 2 b5 2 cis6 2 b5 2 | a5 2 gis5 2 fis5 2 gis5 2 | a5 2 b5 2 gis5 2 e5 2 | a5 2 b5 2 cis6 4 | a5 2 b5 2 cis6 2 b5 2 | a5 2 gis5 2 fis5 2 b5 2 | gis5 2 e5 2 a5 4'), cJ = 'A A A A D D#dim E E A A A A D E A A';
  const lauf = 'cis6 1 d6 1 cis6 1 b5 1 a5 1 b5 1 a5 1 gis5 1 | fis5 1 a5 1 gis5 1 fis5 1 f5 1 fis5 1 gis5 1 f5 1 | cis5 1 dis5 1 f5 1 cis5 1 fis5 1 f5 1 fis5 1 gis5 1 | a5 1 gis5 1 a5 1 b5 1 cis6 1 c6 1 cis6 1 c6 1 |';
  const D1 = N(`${lauf} cis6 1 d6 1 cis6 1 b5 1 a5 1 b5 1 a5 1 gis5 1 | fis5 1 a5 1 gis5 1 fis5 1 e5 1 fis5 1 gis5 1 e5 1 | cis5 1 dis5 1 e5 1 cis5 1 dis5 1 e5 1 fis5 1 dis5 1 | c5 1 cis5 1 dis5 1 c5 1 cis5 4`), c1 = 'F#m C#7 F#m C#7 F#m C#m/G# G#7 C#m';
  const D2 = N(`${lauf} cis6 1 c6 1 cis6 1 ais5 1 d6 1 cis6 1 d6 1 cis6 1 | d6 1 cis6 1 d6 1 cis6 1 d6 1 cis6 1 b5 1 a5 1 | gis5 1 a5 1 b5 1 gis5 1 a5 1 b5 1 cis6 1 fis5 1 | f5 1 fis5 1 gis5 1 f5 1 fis5 4`), c2 = 'F#m F#m C#7 C#7 F#m F#m C#7 F#7 Bm Bm Bm G#dim F#m/C# C#7 F#m F#m';
  const p = { pick: 4, per: 8 };
  S.teil(0, 4, { ...p, m: A, ins: 'piano:0:.42 marimba:0:.3', ch: cA, lv: 1, stab: 0.07, bv: 0.34 });
  S.teil(4, 4, { ...p, m: A, ins: 'lead:0:.28:.12 piano:12:.2 spicc:0:.3', ch: cA, lv: 2, stab: 0.12 });
  S.teil(8, 4, { ...p, m: B, ins: 'marimba:12:.3 piano:0:.42 pizz:12:.3', ch: cB, lv: 1, stab: 0.1, bass: 'drive' });
  S.teil(12, 4, { ...p, m: Z, ins: 'lead:0:.28:.12 piano:12:.2 spicc:0:.3', ch: cZ, per: 4, lv: 2, stab: 0.12 }); S.anlauf(15);
  for (const b of [16, 20]) S.teil(b, 4, { ...p, m: J, ins: `lead:0:.27:.1 brass:-12:.22 piano:12:.22${b > 16 ? ' lead:12:.12 spicc:12:.26' : ''}`, ch: cJ, per: 4, lv: 3, stab: 0.12, bass: 'gallop', pad: b > 16 ? 0.05 : 0, crash: 0.5 });
  S.teil(24, 4, { ...p, m: D1, ins: 'piano:0:.42 pluck:0:.24:.1', ch: c1, lv: 1, pad: 0.07, bass: 'one' });
  S.teil(28, 4, { ...p, m: D2, ins: 'lead:0:.22:.08 spicc:0:.42 piano:12:.18', ch: c2, per: 4, lv: 2, stab: 0.09, bass: 'drive' });
  S.teil(32, 4, { ...p, m: J, ins: 'celesta:12:.2:.2 piano:0:.34', ch: cJ, per: 4, pad: 0.1, bass: 'lang', bv: 0.3 }); S.anlauf(35);
  S.teil(36, 4, { ...p, m: A, ins: 'lead:0:.28:.12 brass:-12:.2 spicc:12:.28', ch: cA, lv: 3, stab: 0.12, bass: 'gallop', crash: 0.5 });
  S.teil(40, 4, { ...p, m: Z, ins: 'lead:0:.28:.12 brass:-12:.2 spicc:12:.28', ch: cZ, per: 4, lv: 3, stab: 0.12, bass: 'gallop' });
  S.teil(44, 4, { ...p, m: J, ins: 'lead:0:.27:.1 lead:12:.12 brass:-12:.24 piano:12:.22', ch: cJ, per: 4, lv: 3, stab: 0.12, bass: 'gallop', pad: 0.05, crash: 0.5 });
  return S.done();
}

// ---------- Joplin, The Entertainer (1902), C-Dur. Ein Takt sind hier zwei Takte des Originals ----------
export function entertainer() {
  const S = kapelle({ bars: 34, bpm: 104, style: 'swing' });
  const a1 = 'd4 1 dis4 1 | e4 1 c5 2 e4 1 c5 2 e4 1 c5 6 c6 1 d6 1 dis6 1 | e6 1 c6 1 d6 1 e6 2 b5 1 d6 2 | c6 6', c1 = 'C C/G F C/E C/G G7 C C';
  const A = N(`${a1} d4 1 dis4 1 | e4 1 c5 2 e4 1 c5 2 e4 1 c5 7 a5 1 g5 1 | fis5 1 a5 1 c6 1 e6 2 d6 1 c6 1 a5 1 | d6 6 ${a1} c6 1 d6 1 | ${rep('e6 1 c6 1 d6 1 e6 2 c6 1 d6 1 c6 1 |', 2)} e6 1 c6 1 d6 1 e6 2 b5 1 d6 2 | c6 6`), cA = `${c1} C C/G F D#dim D7 D7 G G ${c1} C C7/A# F/A Fm/G# C/G G7 C C`;
  const b1 = 'e5 1 f5 1 fis5 1 | g5 2 a5 1 g5 2 e5 1 f5 1 fis5 1 | g5 2 a5 1 g5 2 e5 1 c5 1 g4 1 | a4 1 b4 1 c5 1 d5 1 e5 1 d5 1 c5 1 d5 1 |';
  const B = N(`${b1} g4 1 e5 1 f5 1 g5 1 a5 1 g5 1 e5 1 f5 1 | g5 2 a5 1 g5 2 e5 1 f5 1 fis5 1 | g5 2 a5 1 g5 2 g5 1 a5 1 ais5 1 | b5 1 b5 2 b5 2 a5 1 fis5 1 d5 1 | g5 5 ${b1} c5 5 g4 1 fis4 1 g4 1 | c5 2 a4 1 c5 2 a4 1 c5 1 a4 1 | g4 1 c5 1 e5 1 g5 2 e5 1 c5 1 g4 1 | a4 2 c5 2 e5 1 d5 2 c5 1 | c5 5`), cB = 'C C/G C C F Fm C/E C C C/G C C/E G/D D7 G G7 C C/G C C F Fm C/E C7/A# F F#dim C/G C/G D7 G7 C C';
  const o = { per: 4, bass: 'rag', gate: 0.85 };
  S.seq('piano', 0, N('d6 1 e6 1 c6 1 a5 2 b5 1 g5 2 | d5 1 e5 1 c5 1 a4 2 b4 1 g4 2 | d4 1 e4 1 c4 1 a3 2 b3 1 a3 1 gis3 1 | g3 4 g4 2'), 0.5, { oct: [0, 12], octVol: 0.5 }); S.beat(16, 'x...x...x.x.xxx.', 'snap', 0.4); S.d('kick', 28, 0.9);
  S.teil(2, 8, { ...o, m: A, pick: 2, ins: 'piano:0:.5 marimba:0:.26', ch: cA, lv: 1, stab: 0.09, sv: 'piano', bv: 0.36 });
  S.teil(10, 8, { ...o, m: B, pick: 3, ins: 'reed:0:.24 piano:12:.22 marimba:0:.24', ch: cB, lv: 2, stab: 0.09, sv: 'piano' });
  S.teil(18, 8, { ...o, m: A, pick: 2, ins: 'lead:0:.22:.08 piano:0:.36 pizz:0:.3', ch: cA, lv: 3, stab: 0.1, sv: 'piano' });
  S.teil(26, 8, { ...o, m: B, pick: 3, ins: 'brass:0:.27 piano:12:.26 lead:0:.13', ch: cB, lv: 3, stab: 0.1, sv: 'piano', crash: 0.5 });
  return S.done();
}

// ---------- Tschaikowsky, Neapolitanischer Tanz (Schwanensee, 1877), F-Dur ----------
export function napoli() {
  const S = kapelle({ bars: 40, bpm: 126, style: 'house' });
  const a = 'c5 1 d5 1 f5 1 e5 1 d5 1 c5 1 | e5 4 e5 4 | e5 2 d5 1 e5 1 f5 1 e5 1 d5 1 e5 1 | d5 4 c5 4 | c5 2 c5 1 c5 1 d5 1 c5 1 ais4 1 a4 1 | c5 4 ais4 4 | ais4 2 ais4 1 ais4 1 c5 1 ais4 1 a4 1 g4 1 |';
  const A = N(`${a} a4 4 f4 6 ${a} f4 10`), cA = 'C7 C7 F F C7 C7 F F C7 C7 F F C7 C7 F F';
  const b = 'd5 4 d5 4 | d5 2 e5 1 f5 1 g5 1 f5 1 e5 1 d5 1 | d5 4 c5 4 | c5 2 b4 1 c5 1 b4 1 c5 1 e5 1 d5 1 | c5 4 ais4 4 | ais4 2 a4 1 ais4 1 a4 1 ais4 1 d5 1 c5 1 | f4 8 |';
  const B = N(`${b} f4 4 . 4 | ${b} f4 4 . 4`), cB = 'A# A# F F C7 C7 F F A# A# F F C7 C7 F F';
  const q = 'd5 1 c5 1 c5 1 c5 1 d5 1 c5 1 c5 1 c5 1 | d5 1 c5 1 c5 1 c5 1 d5 1 c5 1 ais4 1 a4 1 | c5 1 ais4 1 ais4 1 ais4 1 c5 1 ais4 1 ais4 1 ais4 1 | c5 1 ais4 1 ais4 1 ais4 1 c5 1 ais4 1 a4 1 g4 1 | f4 1 f4 1 g4 1 a4 1 ais4 1 c5 1 d5 1 e5 1 |';
  const C = N(`f5 2 | d5 2 f5 2 d5 2 f5 2 | d5 2 f5 2 g5 1 f5 1 e5 1 d5 1 | ${q} f5 6 f5 2 | d5 2 f5 2 d5 2 f5 2 | d5 2 f5 2 g5 1 f5 1 e5 1 d5 1 | ${q} f5 6`), cC = 'A# A# F F C7 C7 F F A# A# F F C7 C7 F F';
  S.teil(0, 8, { m: A, pick: 6, per: 8, ins: 'brass:0:.32 pizz:12:.26 marimba:12:.16', ch: cA, lv: 1, stab: 0.1, bv: 0.36, sv: 'guitar' });
  S.teil(8, 8, { m: B, per: 8, ins: 'lead:0:.26:.12 flute:12:.16', ch: cB, lv: 2, stab: 0.1, sv: 'guitar', pad: 0.05 });
  S.teil(16, 8, { m: C, pick: 2, per: 8, ins: 'lead:0:.26:.08 spicc:0:.4 brass:0:.16', ch: cC, lv: 3, stab: 0.12, bass: 'gallop', crash: 0.5 });
  S.teil(24, 8, { m: B, per: 8, ins: 'flute:0:.3:.15 marimba:12:.18', ch: cB, lv: 1, pad: 0.08, bass: 'one', bv: 0.32 }); S.anlauf(31);
  S.teil(32, 8, { m: C, pick: 2, per: 8, ins: 'lead:0:.26:.08 lead:12:.12 brass:0:.24 spicc:12:.24', ch: cC, lv: 3, stab: 0.12, bass: 'gallop', pad: 0.04, crash: 0.5 });
  return S.done();
}

// ---------- "Ah! vous dirai-je, maman" mit Variationen nach Mozarts Art, C-Dur ----------
export function sterne() {
  const S = kapelle({ bars: 36, bpm: 104, style: 'klein' });
  const f = (v) => v.map((w) => w.split(' ')), A = [['c5', 'c5', 'g5', 'g5'], ['a5', 'a5', 'g5', 'g5'], ['f5', 'f5', 'e5', 'e5'], ['d5', 'd5', 'c5', 'c5']], B = [['g5', 'g5', 'f5', 'f5'], ['e5', 'e5', 'd5', 'd5']];
  const lied = (bars) => N(bars.map((b) => `${b[0]} 4 ${b[1]} 4 ${b[2]} 8`).join(' ')), cA = 'C C F C F C G7 C', cB = 'C F C G7 C F C G7', cX = 'C C F C F C/E G7 C';
  // Variation: jeder Ton bekommt Nachbarn, wie im Klavierbuch der Mozartzeit
  const oben = { c5: ['e5', 'g5', 'e5'], g5: ['e5', 'c5', 'e5'], a5: ['f5', 'c5', 'f5'], f5: ['a5', 'c6', 'a5'], e5: ['g5', 'c6', 'g5'], d5: ['f5', 'g5', 'f5'] };
  const fig = (bars) => N(bars.flat().map((n) => [n, ...oben[n]].map((x) => `${x} 1`).join(' ')).join(' ')), hop = (bars) => N(bars.flat().map((n) => `${n} 1 . 1 ${n} 1 . 1`).join(' '));
  const run = (b0, F, ins, o) => { S.teil(b0, 4, { m: F(A), ins, ch: cA, per: 8, ...o }); S.teil(b0 + 4, 4, { m: F([...B, ...B]), ins, ch: cB, per: 8, ...o }); S.teil(b0 + 8, 4, { m: F(A), ins, ch: cX, per: 8, ...o }); };
  run(0, lied, 'marimba:0:.5 celesta:12:.14:.15', { lv: 1, bass: 'one', bv: 0.28, stab: 0.05, sv: 'pizz' });
  run(12, fig, 'pizz:0:.5 piano:0:.18', { lv: 2, bass: 'one', bv: 0.28, crash: 0 });
  for (const k of [0, 4, 8]) S.seq('flute', (12 + k) * 16, lied(k === 4 ? [...B, ...B] : A), 0.26, { up: 0, echo: 0.1 });
  run(24, lied, 'flute:0:.24 marimba:0:.36 celesta:12:.16:.15', { lv: 3, bass: 'off', bv: 0.3, stab: 0.09, pad: 0.05, crash: 0.15 });
  return S.done();
}

// ---------- Tschaikowsky, Tanz der Zuckerfee (Nussknacker, 1892), e-Moll. Ein Takt sind hier zwei Takte des Originals ----------
export function zuckerfee() {
  const S = kapelle({ bars: 34, bpm: 100, style: 'klein' });
  const a = '. 2 g5 1 e5 1 g5 2 fis5 2 dis5 2 e5 2 d5 1 d5 1 d5 2 | cis5 1 cis5 1 cis5 2 c5 1 c5 1 c5 2 b4 1 e5 1 c5 1 e5 1 b4 4 |', cA = 'Em Em D#dim/E Ddim/E Edim D#dim/E Em Em';
  const b = '. 2 g5 1 e5 1 g5 2 fis5 2 c6 2 b5 2 g5 1 g5 1 g5 2 | fis5 1 fis5 1 fis5 2 e5 1 e5 1 e5 2 dis5 1 fis5 1 e5 1 fis5 1 dis5 4 |', cB = 'C7 F#dim D#dim Em Bm/F# F#7 B B7';
  const c = '. 2 e5 1 cis5 1 e5 2 dis5 2 . 2 d5 1 b4 1 d5 2 cis5 2 | . 2 c5 1 a4 1 c5 2 b4 2 . 2 b4 1 dis5 1 fis5 1 b5 1 e5 2', cC = 'F#7 B7 E7 A7 D7 G B7 Em';
  const M = N(a + b + a + c), ch = `${cA} ${cB} ${cA} ${cC}`, w = { per: 4, gate: 0.9 };
  S.teil(0, 2, { ch: 'Em D Em D', per: 8, lv: 0, stab: 0.2, sv: 'pizz', bass: null });
  S.teil(2, 8, { ...w, m: M, ins: 'celesta:12:.3:.18 celesta:0:.12', ch, lv: 1, stab: 0.13, sv: 'pizz', bass: 'one', bv: 0.26 });
  S.teil(10, 8, { ...w, m: M, ins: 'celesta:12:.26:.12 pizz:0:.3 flute:0:.16', ch, lv: 2, stab: 0.08, bass: 'off', bv: 0.32, crash: 0.15 });
  S.teil(18, 8, { ...w, m: M, ins: 'marimba:0:.42 celesta:12:.12', ch, lv: 1, pad: 0.07, bass: 'one', bv: 0.28 });
  S.teil(26, 8, { ...w, m: M, ins: 'celesta:12:.28:.14 lead:0:.12 pizz:0:.3', ch, lv: 3, stab: 0.09, bass: 'off', bv: 0.34, pad: 0.04, crash: 0.2 });
  return S.done();
}

// ---------- Schubert, Die Forelle (1817), hier in D-Dur. Ein Takt sind zwei Takte des Originals ----------
export function forelle() {
  const S = kapelle({ bars: 32, bpm: 104, style: 'klein' });
  const w = 'd5 2 | cis5 1 b4 1 b4 2 b4 1 d5 1 cis5 1 e5 1 | d5 4 a4 2 a4 2 | a4 3 a4 1 e5 2 cis5 2 | d5 6';
  const F = N(`a4 2 | d5 2 d5 2 fis5 2 fis5 2 | d5 4 a4 2 a4 2 | a4 3 a4 1 e5 1 d5 1 cis5 1 b4 1 | a4 4 . 2 a4 2 | d5 2 d5 2 fis5 2 fis5 2 | d5 4 a4 2 d5 2 | cis5 2 b4 1 cis5 1 d5 2 gis4 2 | a4 4 . 2 | a4 2 | cis5 2 cis5 2 d5 1 cis5 1 b4 1 cis5 1 | d5 4 a4 2 d5 2 | cis5 2 cis5 2 cis5 1 g5 1 e5 1 cis5 1 | d5 6 d5 2 | b4 2 b4 2 b4 2 d5 2 | d5 4 a4 2 a4 2 | a4 3 a4 1 e5 2 cis5 2 | d5 6`), cF = 'D D D D A7 A7 A A D D D D A E7 A A A7 A7 D D A7 A7 D D G G D D A7 A7 D D';
  // Das Glucksen im Bach: sechs schnelle Töne aufwärts, jeden zweiten Schlag
  const bach = (b0, n, v, ins) => { for (let q = 0; q < n * 2; q++) [50, 54, 57, 62, 66, 69].forEach((x, i) => S.n(ins, b0 * 16 + q * 8 + 4 + i * T / 2, x + 12 + [0, 0][0], 0.6, v * (0.7 + i * 0.08), { pan: 0.3, room: 0.4 })); };
  const o = { m: F, pick: 2, per: 4 }, ende = N(`${w} ${w}`);
  S.teil(0, 8, { ...o, ins: 'flute:12:.3 marimba:0:.32', ch: cF, lv: 1, bass: 'one', bv: 0.28, stab: 0.06, sv: 'pizz' });
  S.teil(8, 8, { ...o, ins: 'piano:0:.44 celesta:12:.14:.15 flute:0:.16', ch: cF, lv: 2, bass: 'off', bv: 0.3, stab: 0.08, crash: 0.15 });
  S.teil(16, 4, { m: ende, pick: 2, per: 8, ins: 'marimba:12:.4 pizz:0:.4', ch: 'G D A7 D G D A7 D', lv: 1, bass: 'one', bv: 0.28, pad: 0.07 });
  S.teil(20, 8, { ...o, ins: 'lead:0:.17:.1 marimba:12:.28 flute:12:.18', ch: cF, lv: 3, bass: 'off', bv: 0.32, stab: 0.09, pad: 0.04, crash: 0.2 });
  S.teil(28, 4, { m: ende, pick: 2, per: 8, ins: 'flute:12:.26 marimba:0:.36 celesta:12:.14:.15', ch: 'G D A7 D G D A7 D', lv: 2, bass: 'off', bv: 0.3, stab: 0.07, crash: 0.15 });
  for (const b of [3, 7, 11, 15, 19, 23, 27, 31]) bach(b, 1, 0.12, 'celesta');
  return S.done();
}

// ---------- Vivaldi, Der Sommer (1725), Presto, g-Moll, Dreivierteltakt ----------
export function sommer() {
  const S = kapelle({ bars: 56, bar: 12, bpm: 160, style: 'strom' });
  const zack = (l, r) => l.split(' ').map((n) => `${n} 1 ${rep(`${r} 1`, 11)}`).join(' '), lauf = (s) => `. 1 ${s.split(' ').map((n) => `${n} 1`).join(' ')}`, halt = (n) => rep(`${n} 1`, 12);
  const V = N(zack('g5 f5 es5 d5', 'g4') + ' ' + zack('d6 c6 bes5 a5'.replace('bes5', 'ais5'), 'd5')), cV = 'Gm Gm Gm Gm D7 D7 D7 D7';
  const ab = lauf('d6 c6 ais5 a5 g5 fis5 e5 d5 c5 ais4 a4');
  const R = N(`${ab} ${halt('g4')} ${lauf('g6 f6 es6 d6 c6 ais5 a5 g5 f5 es5 d5')} ${halt('c5')} ${lauf('ais5 a5 g5 f5 es5 d5 c5 ais4 a4 g4 f4')} ${halt('es5')} ${ab} ${halt('g4')}`), cR = 'D7 Gm Gm Cm A# D# D7 Gm';
  const auf = (s) => `. 1 ${s.split(' ').map((n) => `${n} 1`).join(' ')} . 3`, h = 'a4 ais4 c5 d5 e5 fis5 g5 a5', i = 'ais4 c5 d5 es5 fis5 g5 a5 ais5', j = 'd5 e5 fis5 g5 a5 ais5 c6 d6';
  const H = N([h, h, i, j, j, h, i, j].map(auf).join(' ')), cH = 'D7 D7 Gm D7 D7 D7 Gm D7';
  const arp = (s) => rep(s.split(' ').map((n) => `${n} 1`).join(' '), 3), tr = (a, b) => rep(`${a} 1 ${b} 1`, 6);
  const P = N([arp('ais5 g5 d5 ais4'), arp('d6 ais5 g5 d5'), arp('g6 d6 ais5 g5'), tr('g5', 'b5'), tr('g5', 'c6'), tr('g5', 'cis6'), tr('a5', 'd6'), tr('a5', 'cis6')].join(' ')), cP = 'Gm Gm Gm G Cm C#dim D A7';
  const o = { gate: 0.8 };
  S.teil(0, 8, { ...o, m: V, ins: 'spicc:0:.55 pluck:0:.16', ch: cV, lv: 1, bass: 'one', bv: 0.32 });
  S.teil(8, 8, { ...o, m: V, ins: 'spicc:0:.5 lead:0:.2:.06 chug:-24:.2', ch: cV, lv: 2, bass: 'drive' });
  S.teil(16, 8, { ...o, m: R, ins: 'spicc:0:.5 lead:0:.2:.08 pluck:12:.12', ch: cR, lv: 3, bass: 'gallop', crash: 0.5, stab: 0.07 });
  S.teil(24, 8, { ...o, m: H, ins: 'spicc:0:.5 lead:0:.2:.2 pizz:12:.22', ch: cH, lv: 1, bass: 'one', pad: 0.07 });
  S.teil(32, 8, { ...o, m: P, ins: 'spicc:0:.5 pluck:0:.24:.1 lead:0:.13', ch: cP, lv: 2, bass: 'drive', pad: 0.05 }); S.anlauf(38, 2);
  S.teil(40, 8, { ...o, m: V, ins: 'spicc:12:.3 lead:0:.26:.06 chug:-24:.2 brass:-12:.12', ch: cV, lv: 3, bass: 'gallop', crash: 0.5, stab: 0.08 });
  S.teil(48, 8, { ...o, m: R, ins: 'spicc:0:.5 lead:0:.24:.08 brass:-12:.13', ch: cR, lv: 3, bass: 'gallop', stab: 0.08, crash: 0.5 });
  return S.done();
}

// ---------- Strauss, An der schönen blauen Donau (1867), hier in C-Dur, Dreivierteltakt ----------
export function donau() {
  const S = kapelle({ bars: 66, bar: 12, bpm: 176, style: 'walzer' });
  // Erst der Bogen nach oben, dann zweimal das "plim plim"
  const M = N('c5 4 | c5 4 e5 4 g5 4 | g5 12 | . 12 | . 8 c5 4 | c5 4 e5 4 g5 4 | g5 12 | . 12 | . 8 b4 4 | b4 4 d5 4 a5 4 | a5 12 | . 12 | . 8 b4 4 | b4 4 d5 4 a5 4 | a5 12 | . 12 | . 8 c5 4 | c5 4 e5 4 g5 4 | c6 12 | . 12 | . 8 c5 4 | c5 4 e5 4 g5 4 | c6 12 | . 12 | . 8 d5 4 | d5 4 f5 4 a5 4 | a5 12 | . 4 fis5 4 g5 4 | e6 12 | . 4 c6 4 e5 4 | e5 8 d5 4 | a5 8 g5 4 | c5 8');
  const K = N(`. 4 | . 12 | . 8 g6 4 | g6 8 e6 4 | e6 8 . 4 | . 12 | . 8 g6 4 | g6 8 f6 4 | f6 8 . 4 | . 12 | . 8 a6 4 | a6 8 f6 4 | f6 8 . 4 | . 12 | . 8 a6 4 | a6 8 e6 4 | e6 8 . 4 | . 12 | . 8 c7 4 | c7 8 g6 4 | g6 8 . 4 | . 12 | . 8 c7 4 | c7 8 a6 4 | a6 8 . 4 | ${rep('. 12 |', 7)} . 8`);
  const ch = 'C C C C C C C G7 G7 G7 G7 G7 G7 G7 G7 C C C C C7 C C C F Dm Dm F#dim C/G C/G G7 G7 C';
  S.teil(0, 2, { ch: 'C G7', lv: 1, stab: 0.1, bass: 'schreit' });
  S.teil(2, 32, { m: M, pick: 4, ins: 'strings:0:.34 piano:0:.3', ch, lv: 1, bass: 'schreit', stab: 0.09, sv: 'pizz', bv: 0.36, fill: false });
  S.teil(2, 32, { m: K, pick: 4, ins: 'celesta:-12:.3:.1 pizz:-12:.5' }); S.anlauf(33);
  for (let b = 34; b < 66; b += 8) S.teil(b, 8, { lv: b === 50 ? 2 : 3, crash: 0.4 });
  S.teil(34, 32, { m: M, pick: 4, ins: 'lead:0:.27:.12 brass:0:.24 strings:12:.12', ch, bass: 'schreit', stab: 0.13, bv: 0.42, pad: 0.04 });
  S.teil(34, 32, { m: K, pick: 4, ins: 'celesta:-12:.24:.1 pluck:-12:.4 spicc:-12:.4' });
  return S.done();
}

// ---------- Wagner, Walkürenritt (1856), h-Moll, Neunachteltakt: ein Schritt ist ein Achtel ----------
export function walkuere() {
  const S = kapelle({ bars: 40, bar: 9, beat: 3, bpm: 100, style: 'ritt' });
  const h = 'fis4 1 | b4 1.5 fis4 .5 b4 1 d5 3 b4 3 | d5 1.5 b4 .5 d5 1 fis5 3 d5 3 | fis5 1.5 d5 .5 fis5 1 a5 3 a4 3 | d5 1.5 a4 .5 d5 1 fis5 5', cH = 'Bm Bm D D';
  const d = 'a4 1 | d5 1.5 a4 .5 d5 1 fis5 3 d5 3 | fis5 1.5 d5 .5 fis5 1 a5 3 fis5 3 | a4 1.5 fis4 .5 a4 1 cis5 3 cis4 3 | fis4 1.5 cis4 .5 fis4 1 ais4 5', cD = 'D D F#m F#';
  const e = 'fis4 1 | g4 1.5 e4 .5 g4 1 b4 5 fis4 1 | g4 1.5 e4 .5 g4 1 b4 5 fis4 1 | g4 1.5 e4 .5 g4 1 c5 3 fis4 3 | b4 1.5 fis4 .5 b4 1 d5 5', cE = 'Em Em C Bm';
  const H = 'fis4 1 | b4 1.5 fis4 .5 b4 1 dis5 3 b4 3 | dis5 1.5 b4 .5 dis5 1 fis5 3 dis5 3 | fis5 1.5 dis5 .5 fis5 1 ais5 3 ais4 3 | dis5 1.5 ais4 .5 dis5 1 fis5 5', cHd = 'B B F# D#m';
  const E = 'fis4 1 | gis4 1.5 e4 .5 gis4 1 b4 5 fis4 1 | gis4 1.5 e4 .5 gis4 1 b4 5 fis4 1 | gis4 1.5 e4 .5 gis4 1 cis5 3 fis4 3 | b4 1.5 fis4 .5 b4 1 dis5 5', cEd = 'E E F# B';
  // Hufschlag der Hörner und das Flirren der Geigen
  const huf = (b0, n, r, v) => { for (let b = 0; b < n; b++) S.seq('brass', (b0 + b) * 9 + 6, N(`fis3 1.5 fis4 .5 ${r} 1 | ${r} 2`), v, { pan: -0.3, room: 0.5, gate: 0.6 }); };
  const flirr = (b0, ch, v) => ch.split(' ').forEach((c, b) => { const t = { Bm: [71, 74, 78], D: [69, 74, 78], 'F#m': [69, 73, 78], 'F#': [70, 73, 78], Em: [71, 76, 79], C: [72, 76, 79], B: [71, 75, 78], 'D#m': [70, 75, 78], E: [71, 76, 80] }[c]; for (let i = 0; i < 18; i++) S.n('spicc', (b0 + b) * 9 + i / 2, t[[0, 1, 2, 1, 2, 1][i % 6]] + (i > 11 ? 12 : 0), 0.4, v * (0.6 + 0.4 * (i % 6) / 5), { pan: 0.35, room: 0.35 }); });
  S.d('crash', 0, 0.4); huf(0, 4, 'b3', 0.26); flirr(0, 'Bm Bm Bm Bm', 0.26); S.teil(0, 4, { ch: 'Bm Bm Bm Bm', lv: 1, bass: 'trio', bv: 0.34 });
  // Der dritte Takt wechselt die Harmonie mitten im Lauf
  const rep3 = (c) => c.split(' ').map((w) => rep(w, 3)).join(' '), FEIN = { [cE]: 'Em Em Em Em Em Em Em C F# Bm Bm Bm', [cEd]: 'E E E E E E E F# F# B B B' };
  const teil = (b0, m, ch, ins, x, f = 0.2) => { S.teil(b0, 4, { m: N(m), ins, ch: FEIN[ch] || rep3(ch), per: 3, pick: 1, bass: 'trio', gate: 0.88, ...x }); if (f) flirr(b0, ch, f); };
  teil(4, h, cH, 'brass:0:.4 brass:-12:.2', { lv: 1 }); teil(8, d, cD, 'brass:0:.4 brass:-12:.2 lead:0:.1', { lv: 2 }); teil(12, e, cE, 'brass:0:.36 lead:0:.16:.08', { lv: 2, pad: 0.05 });
  teil(16, h, cH, 'brass:0:.36 lead:0:.26:.1', { lv: 3, stab: 0.08, crash: 0.5 }); teil(20, d, cD, 'brass:0:.36 lead:0:.26:.1', { lv: 3, stab: 0.08 });
  teil(24, e, cE, 'strings:0:.4 celesta:12:.14:.2', { lv: 0, pad: 0.08, bass: 'one', bv: 0.3 }, 0.1); S.anlauf(26, 2);
  teil(28, H, cHd, 'brass:0:.38 lead:0:.26:.1 lead:12:.12', { lv: 3, stab: 0.09, pad: 0.05, crash: 0.6 }); teil(32, E, cEd, 'brass:0:.38 lead:0:.26:.1 lead:12:.12', { lv: 3, stab: 0.09, pad: 0.05 });
  teil(36, E, cEd, 'brass:0:.38 brass:-12:.2 lead:12:.2:.1 lead:0:.2', { lv: 3, stab: 0.09, pad: 0.05, crash: 0.5 }); huf(31, 1, 'b3', 0.2);
  return S.done();
}

// ---------- Dvořák, 9. Sinfonie "Aus der neuen Welt" (1893), Finale, e-Moll ----------
export function neuewelt() {
  const S = kapelle({ bars: 44, bpm: 138, style: 'trommel' });
  const a = 'e4 8 fis4 4 g4 4 | fis4 6 e4 2 e4 8 |', A = N(`${a} e4 8 d4 4 b3 2 d4 2 | e4 12 . 4 | ${a} e4 4 g4 ${T} e4 ${T} g4 ${T} b4 4 b3 4 | e4 12 . 4`), cA = 'Em Em Am Em Em Bm Em Em Em Em Am Em Em B Em Em';
  const b = 'e4 8 fis4 4 g4 4 |', z = 'g4 1 fis4 1 e4 6 fis4 4 dis4 4 |', B = N(`${b} fis4 6 e4 2 e4 8 | e4 8 d4 4 b3 2 d4 2 | e4 12 e4 4 | ${b} a4 6 g4 1 a4 1 b4 8 | ${z} ${z}`), cB = 'Em Em Am Em Em Bm Em Em Em Em D B Em B Em B';
  const kreis = tri('e5 fis5 g5 d5 b4 d5 e5 fis5 g5 d5 b4 d5'), an = tri('e5 fis5 g5'), C = [...kreis, ...an, ...N('d6 3 c6 1 b5 3 g5 1 fis5 3 e5 1'), ...tri('d5 fis5 e5 d5 fis5 e5 d5 fis5 a5 d5 a5 fis5'), ...kreis, ...an, ...N('d6 3 c6 1 b5 3 a5 1 g5 3 fis5 1'), ...tri('e5 fis5 g5 fis5 b5 b4 e5 fis5 g5'), ...N('e5 4')], cC = 'G G G G D D G G G D Em Em';
  S.teil(0, 4, { ch: 'Em Em C B', lv: 1, bass: 'gallop', bv: 0.36 }); for (const k of [0, 1, 2, 3]) S.seq('brass', k * 16, N(['b3 4 c4 2 . 10', 'b3 4 c4 2 . 10', 'b3 2 c4 1 . 1 b3 2 cis4 1 . 1 b3 2 dis4 1 . 1 b3 2 e4 1 . 1', 'b3 1 fis4 1 . 2 b3 1 g4 1 . 2 b3 1 a4 1 . 2 b3 1 ais4 1 . 2'][k]), 0.4, { oct: [0, -12, 12], octVol: 0.5, room: 0.5 }); S.anlauf(2, 2);
  S.teil(4, 8, { m: A, per: 8, ins: 'brass:0:.4 brass:12:.18', ch: cA, lv: 2, bass: 'gallop', stab: 0.06, crash: 0.5 });
  S.teil(12, 8, { m: B, per: 8, ins: 'lead:12:.3:.1 strings:12:.2 spicc:12:.2', ch: cB, lv: 3, bass: 'gallop', stab: 0.09, crash: 0.5 });
  S.teil(20, 6, { m: C, per: 8, ins: 'spicc:0:.5 lead:0:.2:.08 flute:0:.12', ch: cC, lv: 2, bass: 'drive', stab: 0.08 });
  S.teil(26, 6, { m: C, per: 8, ins: 'spicc:0:.5 lead:0:.24:.08 brass:-12:.16', ch: cC, lv: 3, bass: 'gallop', stab: 0.09 });
  S.teil(32, 4, { ch: 'Em Em C B7', lv: 1, bass: 'lang', bv: 0.36, pad: 0.12 }); S.seq('strings', 32 * 16, N('b4 8 g4 4 e4 4 | b4 8 g4 4 e4 4 | c5 8 b4 4 a4 4 | b4 16'), 0.3); S.anlauf(34, 2);
  S.teil(36, 8, { m: A, per: 8, ins: 'brass:0:.36 lead:12:.27:.1 strings:12:.14', ch: cA, lv: 3, bass: 'gallop', stab: 0.09, crash: 0.6 });
  return S.done();
}

// ---------- Offenbach, Cancan (Orpheus in der Unterwelt, 1858), C-Dur ----------
export function cancan() {
  const S = kapelle({ bars: 40, bpm: 144, style: 'house' });
  const M = N('c5 8 | d5 2 f5 2 e5 2 d5 2 | g5 4 g5 4 | g5 2 a5 2 e5 2 f5 2 | d5 4 d5 4 | d5 2 f5 2 e5 2 d5 2 | c5 2 c6 2 b5 2 a5 2 | g5 2 f5 2 e5 2 d5 2'), ch = 'C G7 C C G7 G7 C G7', L = N('a4 8 | b4 2 d5 2 c5 2 b4 2 | e5 4 e5 4 | e5 2 f5 2 c5 2 d5 2 | b4 4 b4 4 | b4 2 d5 2 c5 2 b4 2 | a4 2 a5 2 gis5 2 f5 2 | e5 2 d5 2 c5 2 b4 2'), cm = 'Am E7 Am Am E7 E7 Am E7', o = { per: 8 };
  S.teil(0, 4, { ...o, m: M, ins: 'pizz:0:.6 marimba:12:.24', ch, lv: 1, bv: 0.34, stab: 0.08 });
  S.teil(4, 4, { ...o, m: M, ins: 'spicc:0:.5 lead:0:.2:.08 piano:12:.2', ch, lv: 2, stab: 0.11 });
  for (const b of [8, 12]) S.teil(b, 4, { ...o, m: M, ins: `lead:0:.28:.08 brass:0:.2 ${b > 8 ? 'spicc:12:.3 lead:12:.12' : 'spicc:0:.3'}`, ch, lv: 3, bass: 'gallop', stab: 0.12, crash: 0.5 });
  S.teil(16, 4, { ...o, m: L, ins: 'reed:0:.28 pizz:0:.4', ch: cm, lv: 1, bass: 'one', stab: 0.08 });
  S.teil(20, 4, { ...o, m: L, ins: 'brass:0:.34 spicc:12:.3 lead:0:.12', ch: cm, lv: 2, stab: 0.1, bass: 'drive' });
  S.teil(24, 4, { ...o, m: M, ins: 'piano:0:.46 celesta:12:.18:.15', ch, pad: 0.1, bass: 'lang', bv: 0.3 }); S.anlauf(26, 2);
  for (const b of [28, 32, 36]) S.teil(b, 4, { ...o, m: b === 32 ? L : M, ins: 'lead:0:.28:.08 brass:0:.2 spicc:12:.3 lead:12:.12', ch: b === 32 ? cm : ch, lv: 3, bass: 'gallop', stab: 0.12, pad: 0.04, crash: 0.5 });
  return S.done();
}

// ---------- Vivaldi, Der Frühling (1725), E-Dur ----------
export function fruehling() {
  const S = kapelle({ bars: 32, bpm: 108, style: 'house' });
  const k = 'gis5 2 gis5 2 gis5 2 fis5 1 e5 1 b5 6 b5 1 a5 1 |', A = N(`e5 2 | ${k} ${k} gis5 2 a5 1 b5 1 a5 2 gis5 2 fis5 2 dis5 2 b4 2 e5 2 | ${k} ${k} gis5 2 a5 1 b5 1 a5 2 gis5 2 fis5 4 . 2`), cA = 'E E E E E B E E E E E B';
  const r = 'b5 2 a5 1 gis5 1 a5 2 b5 2 cis6 2 b5 4 e5 2 |', q = `e5 2 | ${r} ${r} cis6 2 b5 4 a5 2 gis5 2 fis5 1 e5 1 fis5 4 | e5 4 . 2`, B = N(`${q} ${q}`), cB = 'E E A E E E A E A E E B E E'.split(' '), ch = [...cB, ...cB].join(' ');
  S.teil(0, 6, { m: A, pick: 2, per: 8, ins: 'pizz:0:.55 celesta:12:.14:.15', ch: cA, lv: 1, bv: 0.32, stab: 0.07 });
  S.teil(6, 7, { m: B, pick: 2, per: 4, ins: 'strings:0:.26 piano:0:.36 pizz:12:.2', ch, lv: 2, stab: 0.09, crash: 0.25 });
  S.teil(13, 6, { m: A, pick: 2, per: 8, ins: 'lead:0:.24:.12 spicc:0:.36', ch: cA, lv: 2, stab: 0.1, pad: 0.05, crash: 0.3 });
  S.teil(19, 6, { m: A, pick: 2, per: 8, ins: 'flute:12:.24:.12 marimba:0:.34', ch: cA, lv: 1, bass: 'one', bv: 0.3, pad: 0.07 });
  S.teil(25, 7, { m: B, pick: 2, per: 4, ins: 'lead:0:.24:.1 spicc:12:.26 brass:0:.12', ch, lv: 3, stab: 0.1, pad: 0.04, crash: 0.4 });
  return S.done();
}

// ---------- Beat-Party: Beethoven als Tanzlieder. Aufbau wie in beat-music.js: 2 Takte Vorspiel, Abschnitte zu 4 Takten, Schlussschlag ----------
const ELISE = { A: 'Am Am E Am', B: 'C G Am E' };
export function elise() {
  const S = kapelle({ bars: 31, bpm: 118, style: 'house', loop: false }), k = 'e5 2 dis5 2 e5 2 dis5 2 e5 2 b4 2 d5 2 c5 2 | a4 8 . 2 c4 2 e4 2 a4 2 |', end = `${k} b4 8 . 2 e4 2 c5 2 b4 2 | a4 12 . 4`;
  const A = N(`${k} b4 8 . 2 e4 2 gis4 2 b4 2 | c5 8 . 2 e4 2 e5 2 dis5 2`), Z = N(end), B = N('e5 8 . 2 g4 2 f5 2 e5 2 | d5 8 . 2 f4 2 e5 2 d5 2 | c5 8 . 2 e4 2 d5 2 c5 2 | b4 6 e4 2 e5 4 e5 4'), t = (b, m, c, ins, x) => S.teil(2 + b * 4, 4, { m, ins, ch: ELISE[c], ...x });
  S.teil(0, 2, { ch: 'Am E', lv: 1, stab: 0.1, bass: 'one' });
  t(0, A, 'A', 'piano:0:.5 piano:12:.16', { lv: 1, stab: 0.09 }); t(1, Z, 'A', 'lead:0:.28:.14 piano:12:.22', { lv: 2, stab: 0.12 }); t(2, B, 'B', 'lead:0:.28:.12 strings:0:.12', { lv: 2, stab: 0.12, bass: 'drive', pad: 0.05 });
  t(3, A, 'A', 'piano:12:.4 celesta:12:.1:.2', { pad: 0.11, bass: 'lang', bv: 0.3 }); S.anlauf(16, 2);
  t(4, Z, 'A', 'lead:0:.3:.12 lead:12:.13 piano:12:.24', { lv: 3, stab: 0.13, bass: 'gallop', crash: 0.6 }); t(5, B, 'B', 'lead:0:.3:.12 brass:0:.16', { lv: 3, stab: 0.13, bass: 'gallop', pad: 0.05 }); t(6, Z, 'A', 'lead:0:.3:.12 lead:12:.15 brass:0:.16 piano:12:.24', { lv: 3, stab: 0.13, bass: 'gallop', crash: 0.5 });
  schluss(S, 30, [45, 69, 72, 76]); return S.done();
}
export function freude() {
  const S = kapelle({ bars: 35, bpm: 126, style: 'house', loop: false }), k = 'fis5 4 fis5 4 g5 4 a5 4 | a5 4 g5 4 fis5 4 e5 4 | d5 4 d5 4 e5 4 fis5 4 |';
  const A = N(`${k} fis5 6 e5 2 e5 8`), Z = N(`${k} e5 6 d5 2 d5 8`), B = N('e5 4 e5 4 fis5 4 d5 4 | e5 4 fis5 2 g5 2 fis5 4 d5 4 | e5 4 fis5 2 g5 2 fis5 4 e5 4 | d5 4 e5 4 a4 4 fis5 4'), c = { A: 'D D A A D D D A', Z: 'D D A A D D A D', B: 'A D A D A D E7 A' }, t = (b, m, n, ins, x) => S.teil(2 + b * 4, 4, { m, ins, ch: c[n], per: 8, ...x });
  S.teil(0, 2, { ch: 'D A', lv: 1, stab: 0.1, bass: 'one' });
  t(0, A, 'A', 'pluck:0:.4:.14 marimba:0:.3', { lv: 1, stab: 0.08 }); t(1, Z, 'Z', 'lead:0:.28:.12 pluck:12:.16', { lv: 2, stab: 0.12 }); t(2, B, 'B', 'brass:0:.28 lead:0:.18', { lv: 2, stab: 0.11, bass: 'drive' }); t(3, Z, 'Z', 'lead:0:.28:.12 lead:12:.12 brass:0:.16', { lv: 3, stab: 0.12, bass: 'gallop' });
  t(4, A, 'A', 'strings:0:.34 celesta:12:.14:.2', { pad: 0.09, bass: 'lang', bv: 0.3 }); S.anlauf(20, 2);
  t(5, Z, 'Z', 'lead:0:.3:.12 lead:12:.15 brass:0:.2', { lv: 3, stab: 0.13, bass: 'gallop', crash: 0.6 }); t(6, B, 'B', 'lead:0:.28:.1 brass:0:.24', { lv: 3, stab: 0.12, bass: 'gallop' }); t(7, Z, 'Z', 'lead:0:.3:.12 lead:12:.15 brass:0:.22 strings:12:.1', { lv: 3, stab: 0.13, bass: 'gallop', pad: 0.05, crash: 0.5 });
  schluss(S, 34, [38, 66, 69, 74]); return S.done();
}
function schluss(S, bar, [b, ...t]) { const s = bar * 16; for (const k of ['kick', 'clap', 'crash', 'boom']) S.d(k, s, k === 'crash' ? 0.5 : 0.8); S.n('bass', s, b, 8, 0.4); for (const n of t) { S.n('lead', s, n, 8, 0.2); S.n('brass', s, n - 12, 8, 0.2); } }
