// Klangwerkstatt: Instrumente, Schlagzeug, Raum und Mischung. Alles berechnet, keine fremden Aufnahmen.
export const RATE = 44100;
const TAU = Math.PI * 2, hz = (n) => 440 * 2 ** ((n - 69) / 12);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741824 - 1; };
const fill = (sec, f) => { const b = new Float32Array(Math.ceil(sec * RATE)), m = b.length; for (let i = 0; i < m; i++) b[i] = f(i / RATE, i) * Math.min(1, (m - i) / 200); return b; };
const blep = (p, d) => (p < d ? ((p /= d), p + p - p * p - 1) : p > 1 - d ? ((p = (p - 1) / d), p * p + p + p + 1) : 0);
const osc = (f, ph = 0) => { let p = ((ph % 1) + 1) % 1; const d0 = f / RATE; return (k = 1) => { const d = d0 * k; p += d; if (p >= 1) p -= 1; return 2 * p - 1 - blep(p, d); }; };
const svf = () => { let a = 0, b = 0; return (x, f, q = 0.7) => { const g = Math.tan(Math.PI * Math.min(f, 17000) / RATE), k = 1 / q, h = (x - (g + k) * a - b) / (1 + g * (g + k)), m = g * h + a, l = g * m + b; a = g * h + m; b = g * m + l; return [l, m, h]; }; };
const st = (make) => [make(-1), make(1)]; // zwei leicht verschiedene Fassungen für links und rechts
const mono = (b) => [b, b];
// Hüllkurve: Anstieg, Halten auf s, Ausklang r
const env = (t, d, a, s, dec, r) => Math.min(1, t / a) * (s + (1 - s) * Math.exp(-t * dec)) * (t < d ? 1 : Math.max(0, 1 - (t - d) / r) ** 1.6);

const saws = (n, cents, side) => cents.map((c, i) => osc(hz(n + (c + side * (i - (cents.length - 1) / 2) * 1.7) / 100), i * 0.37 + side * 0.21 + n * 0.13));
export const VOICE = {
  // Streicher: fünf Spieler, Vibrato setzt später ein, etwas Bogengeräusch
  strings: (n, d) => st((x) => { const o = saws(n, [-11, -5, 0, 6, 12], x), q = svf(), hp = svf(), a = 0.045; return fill(d + 0.22, (t) => { const vib = 1 + 0.0035 * Math.min(1, t * 2.5) * Math.sin(TAU * (5.3 + x * 0.25) * t); let v = 0; for (const s of o) v += s(vib); v = v * 0.24 + rnd() * 0.03; return hp(q(v, 1300 + hz(n) * 2.6, 0.75)[0], hz(n) * 0.7)[2] * env(t, d, a, 0.85, 4, 0.22); }); }),
  // Kurzer Bogenstrich
  spicc: (n) => st((x) => { const o = saws(n, [-10, 0, 9], x), q = svf(); return fill(0.26, (t) => { let v = rnd() * 0.25 * Math.exp(-t * 90); for (const s of o) v += s() * 0.36; return q(v, 500 + (2600 + hz(n) * 2) * Math.exp(-t * 11), 0.8)[0] * Math.min(1, t * 260) * Math.exp(-t * 13); }); }),
  // Gezupfte Saite (Karplus-Strong)
  pizz: (n) => mono((() => { const L = RATE / hz(n) - 0.5, m = Math.floor(L), fr = L - m, line = new Float32Array(m + 1); let lp = 0; for (let i = 0; i < line.length; i++) { lp += (rnd() - lp) * 0.55; line[i] = lp; } let k = 0, last = 0, body = svf(); return fill(0.7, (t) => { const i1 = k % line.length, a = line[i1], b = line[(k + 1) % line.length], y = a * (1 - (1 - fr)) + b * (1 - fr); const z = (y + last) * 0.5 * (n > 70 ? 0.992 : 0.986); last = y; line[i1] = z; k++; const w = body(y, 420, 1.2); return (y * 0.9 + w[1] * 0.7) * Math.exp(-t * 4.5) * 1.5; }); })()),
  // Blech: Klang wird beim Anblasen heller
  brass: (n, d) => st((x) => { const o = saws(n, [-6, 0, 7], x), q = svf(); return fill(d + 0.12, (t) => { let v = 0; const sc = 1 - 0.018 * Math.exp(-t * 45); for (const s of o) v += s(sc); const e = env(t, d, 0.02, 0.8, 7, 0.12); return Math.tanh(q(v * 0.42, 350 + hz(n) * (1.2 + 5.5 * e * (0.55 + 0.45 * Math.exp(-t * 6))), 0.9)[0] * 1.5) * e; }); }),
  // Breiter Tanz-Leadklang
  lead: (n, d) => st((x) => { const o = saws(n, [-17, -9, -3, 3, 9, 17], x), up = saws(n + 12, [-7, 7], x), q = svf(); return fill(d + 0.09, (t) => { let v = 0; for (const s of o) v += s(); let u = 0; for (const s of up) u += s(); return Math.tanh(q(v * 0.24 + u * 0.13, 1800 + 6500 * Math.exp(-t * 6), 0.9)[0] * 1.6) * env(t, d, 0.004, 0.7, 10, 0.09); }); }),
  pluck: (n) => st((x) => { const o = saws(n, [-8, 0, 8], x), q = svf(); return fill(0.32, (t) => { let v = 0; for (const s of o) v += s(); return q(v * 0.4, 350 + 6500 * Math.exp(-t * 21), 1.6)[0] * Math.exp(-t * 10) * Math.min(1, t * 900); }); }),
  // Verzerrte Gitarre: Grundton, Quinte, Oktave durch Röhre und Box
  guitar: (n, d) => st((x) => { const o = [0, 7, 12].flatMap((k) => saws(n + k, [-5, 5], x)), pre = svf(), box = svf(), hp = svf(); return fill(d + 0.05, (t) => { let v = rnd() * 0.5 * Math.exp(-t * 180); for (const s of o) v += s(); const p = pre(v * 0.3, 160, 0.7)[2], y = Math.tanh(p * 7 + 0.25) - 0.24; return hp(box(y, 3700, 0.95)[0], 90)[2] * env(t, d, 0.003, 0.8, 6, 0.05) * 0.75; }); }),
  // Abgedämpfter Gitarrenanschlag
  chug: (n) => st((x) => { const o = [0, 7].flatMap((k) => saws(n + k, [-5, 5], x)), box = svf(), hp = svf(); return fill(0.14, (t) => { let v = rnd() * 0.6 * Math.exp(-t * 220); for (const s of o) v += s(); return hp(box(Math.tanh(v * 2.6 * Math.exp(-t * 16)), 500 + 2800 * Math.exp(-t * 30), 1.1)[0], 85)[2] * Math.exp(-t * 14); }); }),
  bass: (n, d) => mono((() => { const o = saws(n, [-4, 4], 0), q = svf(), f = hz(n); return fill(d + 0.04, (t) => Math.tanh((q((o[0]() + o[1]()) * 0.5, 180 + 2300 * Math.exp(-t * 13), 1.9)[0] * 0.9 + Math.sin(TAU * f * t) * 0.8) * 1.7) * env(t, d, 0.003, 0.9, 5, 0.04)); })()),
  // Knurrender Bass, w = Bewegungen je Sekunde
  growl: (n, d, w) => st((x) => { const o = saws(n + 12, [-14, 0, 14], x), q = svf(), r = svf(), f = hz(n); return fill(d + 0.05, (t) => { let v = 0; for (const s of o) v += s(); const l = 0.5 - 0.5 * Math.cos(TAU * w * t), y = Math.tanh(q(v * 0.5, 160 + 3000 * l * l, 2.6)[0] * 2.6) * 0.6 + r(v, 500 + 900 * l, 4)[1] * 0.16; return (y + Math.sin(TAU * f * t) * 0.75) * env(t, d, 0.004, 0.95, 4, 0.05); }); }),
  celesta: (n) => mono((() => { const f = hz(n); return fill(1.1, (t) => (Math.sin(TAU * f * t + 1.1 * Math.exp(-t * 14) * Math.sin(TAU * f * 3 * t)) * Math.exp(-t * 4.5) + 0.25 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 11)) * Math.min(1, t * 1500)); })()),
  // Fagott-artig: hohl und knarzig, für den Schleicher bei Grieg
  reed: (n) => mono((() => { const f = hz(n), a = osc(f), b = osc(f, 0.32), q = svf(), r = svf(); return fill(0.24, (t) => { const v = a() - b(); return (q(v, 1500, 0.8)[0] * 0.6 + r(v, 480, 3)[1] * 0.4) * Math.min(1, t * 120) * (t < 0.13 ? 1 : Math.exp(-(t - 0.13) * 32)); }); })()),
  piano: (n) => st((x) => { const f = hz(n), P = [1, 0.62, 0.4, 0.26, 0.17, 0.1, 0.07, 0.04], q = svf(); return fill(1.3, (t) => { let v = 0; for (let k = 0; k < P.length; k++) { const g = f * (k + 1) * (1 + 0.0004 * (k + 1) ** 2); if (g < 15000) v += P[k] * (Math.sin(TAU * g * t) + Math.sin(TAU * g * (1.0016 + x * 0.0007) * t)) * Math.exp(-t * (1.6 + n / 45 + k * 1.5)); } return (v * 0.26 + q(rnd(), 1800, 1)[1] * Math.exp(-t * 110) * 0.3) * Math.min(1, t * 700) * Math.min(1, (1.3 - t) * 5); }); }),
  marimba: (n) => mono((() => { const f = hz(n); return fill(0.6, (t) => (Math.sin(TAU * f * t + 1.3 * Math.exp(-t * 34) * Math.sin(TAU * f * 3.93 * t)) * Math.exp(-t * 7) + Math.sin(TAU * f * 2 * t) * 0.18 * Math.exp(-t * 13)) * Math.min(1, t * 1200)); })()),
  flute: (n, d) => st((x) => { const f = hz(n), q = svf(); let p = 0; return fill(d + 0.1, (t) => { p += f * (1 + 0.004 * Math.min(1, t * 3) * Math.sin(TAU * (5.1 + x * 0.1) * t)) / RATE; return (Math.sin(TAU * p) + 0.32 * Math.sin(TAU * 2 * p) + 0.12 * Math.sin(TAU * 3 * p) + q(rnd(), f * 2, 2)[1] * (0.12 + 0.5 * Math.exp(-t * 45))) * 0.48 * env(t, d, 0.022, 0.85, 5, 0.1); }); }),
  timp: (n) => mono((() => { const f = hz(n), q = svf(); return fill(1.1, (t) => (Math.sin(TAU * f * t * (1 + 0.012 * Math.exp(-t * 20))) * Math.exp(-t * 3.4) + 0.5 * Math.sin(TAU * f * 1.5 * t) * Math.exp(-t * 5.5) + 0.3 * Math.sin(TAU * f * 1.99 * t) * Math.exp(-t * 7) + q(rnd(), 900)[0] * Math.exp(-t * 60)) * 0.9); })()),
};
const KIT = {
  kick: () => { let p = 0; return fill(0.34, (t) => { p += (48 + 150 * Math.exp(-t * 36) + 700 * Math.exp(-t * 300)) / RATE; return Math.tanh((Math.sin(TAU * p) * Math.exp(-t * 8) * 1.6 + rnd() * Math.exp(-t * 400) * 0.4) * 1.6); }); },
  snare: () => { const f = svf(), g = svf(); let p = 0; return fill(0.3, (t) => { p += (185 + 120 * Math.exp(-t * 60)) / RATE; const z = rnd(); return Math.tanh((Math.sin(TAU * p) * Math.exp(-t * 24) * 0.9 + f(z, 1800, 0.8)[1] * Math.exp(-t * 17) * 1.1 + g(z, 6000)[2] * Math.exp(-t * 22) * 0.6) * 1.6); }); },
  clap: () => { const f = svf(); return fill(0.28, (t) => { const e = (t < 0.03 ? Math.exp(-(t % 0.011) * 190) : 0) + (t > 0.028 ? Math.exp(-(t - 0.028) * 19) : 0) * 0.8; return Math.tanh(f(rnd() * e, 1600, 1)[1] * 2.2); }); },
  hat: () => { const f = svf(); return fill(0.05, (t) => f(rnd(), 8500, 0.8)[2] * Math.exp(-t * 95)); },
  open: () => { const f = svf(); return fill(0.2, (t) => f(rnd(), 7600, 0.8)[2] * Math.exp(-t * 17)); },
  shaker: () => { const f = svf(); return fill(0.07, (t) => f(rnd(), 6200, 1.4)[1] * Math.sin(Math.min(1, t / 0.055) * Math.PI)); },
  crash: () => { const f = svf(), g = svf(); return fill(2, (t) => { const z = rnd(); return (f(z, 5200)[2] + g(z, 3300, 3)[1] * 0.3) * Math.exp(-t * 2.4); }); },
  boom: () => { let p = 0; return fill(1.6, (t) => { p += (34 + 60 * Math.exp(-t * 9)) / RATE; return Math.tanh(Math.sin(TAU * p) * Math.exp(-t * 2.6) * 2); }); },
  snap: () => { const f = svf(); return fill(0.12, (t) => f(rnd(), 2300, 2.5)[1] * Math.exp(-t * 60) * 2); },
  tamb: () => { const f = svf(); return fill(0.12, (t) => f(rnd(), 9000, 2)[1] * (Math.exp(-t * 60) + 0.4 * Math.exp(-Math.abs(t - 0.03) * 70)) * 1.3); },
  l: () => tom(80), m: () => tom(118), h: () => tom(170),
};
const tom = (f) => { let p = 0; return fill(0.4, (t) => { p += f * (1 + 0.8 * Math.exp(-t * 30)) / RATE; return Math.tanh((Math.sin(TAU * p) * Math.exp(-t * 8.5) + rnd() * Math.exp(-t * 150) * 0.35) * 1.8); }); };

// Das Mischpult. bpm darf eine Zahl oder eine Funktion Takt → Tempo sein. loop: Ausklang läuft in den Anfang hinein.
export function desk({ bars, bpm, bar: W = 16, beat = 4, loop = true, swing = 0, level = () => 1 }) {
  const at = [0], tempo = typeof bpm === 'function' ? bpm : () => bpm;
  for (let i = 0; i <= bars * W + 64; i++) at.push(at[i] + 60 / beat / tempo(i / W));
  const time = (s) => { if (s < 0) return s * (at[1] - at[0]); const i = Math.floor(s), f = s - i, off = swing && i % 2 ? swing * (at[i + 1] - at[i]) : 0; return at[i] + f * (at[i + 1] - at[i]) + off; };
  const len = Math.round(at[bars * W] * RATE), N = len + (loop ? 0 : 2.6 * RATE | 0), bus = () => [new Float32Array(N), new Float32Array(N)];
  const B = { drums: bus(), music: bus(), low: bus(), room: bus(), echo: bus() }, kicks = [], cache = new Map();
  const add = (to, [l, r], t, v, pan = 0) => { let o = Math.round(t * RATE); const L = v * Math.min(1, 1 - pan), R = v * Math.min(1, 1 + pan); if (loop) o = ((o % N) + N) % N; else if (o < 0) o = 0; for (let i = 0; i < l.length; i++, o++) { if (o >= N) { if (!loop) break; o -= N; } to[0][o] += l[i] * L; to[1][o] += r[i] * R; } };
  const get = (k, f) => { let x = cache.get(k); if (!x) cache.set(k, (x = f())); return x; };
  const SHORT = new Set(['piano', 'marimba', 'spicc', 'pizz', 'pluck', 'chug', 'celesta', 'reed', 'timp']);
  const api = {
    time, log: [],
    // Ton: Instrument, Schritt, Tonhöhe, Länge in Schritten
    n: (v, s, n, d, vol, { pan = 0, room = 0.25, echo = 0, w = 0, to } = {}) => {
      const t = time(s), sec = SHORT.has(v) ? 0 : Math.round((time(s + d) - t) * 100) / 100, x = get(`${v}${n},${sec},${w}`, () => VOICE[v](n, sec, w));
      add(B[to || (v === 'bass' || v === 'growl' ? 'low' : 'music')], x, t, vol, pan); if (room) add(B.room, x, t, vol * room, pan * 0.5); if (echo) add(B.echo, x, t, vol * echo, -pan);
    },
    d: (k, s, vol, pan = 0, room = 0.08) => { const t = time(s), x = get(k, () => { const b = KIT[k](); return [b, b]; }); add(B.drums, x, t, vol, pan); if (room) add(B.room, x, t, vol * room, pan); if (k === 'kick' && vol > 0.55) kicks.push(t); },
    rise: (s, d, vol) => { const t = time(s), sec = time(s + d) - t, f = [svf(), svf()]; add(B.music, f.map((q) => fill(sec, (x) => { const k = x / sec; return q(rnd(), 300 + 7500 * k * k, 2)[1] * k * k; })), t, vol); },
    fall: (s, d, vol) => { const t = time(s), sec = time(s + d) - t, f = [svf(), svf()]; add(B.music, f.map((q) => fill(sec, (x) => { const k = 1 - x / sec; return q(rnd(), 200 + 6000 * k * k, 1.2)[1] * k * k; })), t, vol); },
    // Folge aus "Ton Länge", "." ist Pause
    seq: (v, s, notes, vol, o = {}) => { for (const [n, d] of notes) { if (n !== null) api.log.push([time(s), time(s + d), n % 12]); if (n !== null) for (const up of o.oct || [0]) api.n(v, s, n + (o.up || 0) + up, d * (o.gate ?? 0.9), vol * (up ? o.octVol ?? 0.6 : 1), o); s += d; } return s; },
    beat: (s, row, k, vol, pan, room) => { [...row.replace(/ /g, '')].forEach((c, i) => { if (c !== '.') api.d(k, s + i, vol * (c === 'x' ? 1 : c === 'o' ? 0.6 : 0.32), pan, room); }); },
    done: () => { globalThis.LOG = api.log;
      const duck = new Float32Array(N).fill(1); for (const t of kicks) { const o = Math.round(t * RATE), n = 0.2 * RATE; for (let i = 0; i < n; i++) { let j = o + i; if (j >= N) { if (!loop) break; j -= N; } const g = 0.3 + 0.7 * (i / n) ** 1.2; if (g < duck[j]) duck[j] = g; } }
      const wet = reverb(B.room, N, loop), dl = Math.round((time(beat * 0.75) - time(0)) * RATE), ec = bus(), lp = [0, 0];
      for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < N; i++) for (const c of [0, 1]) { let j = i - dl; if (j < 0) { if (!loop) continue; j += N; } const x = B.echo[c][j] + ec[1 - c][j] * 0.42; lp[c] += (x - lp[c]) * 0.4; ec[c][i] = lp[c]; }
      return [0, 1].map((c) => { const o = new Float32Array(N), hp = svf(); let bar = 0, lv = level(0); for (let i = 0; i < N; i++) { while (at[(bar + 1) * W] * RATE <= i) bar++; lv += (level(bar) - lv) * 0.00002; const g = duck[i], m = hp(B.music[c][i] * (0.5 + 0.5 * g) + ec[c][i] * g * 0.6 + wet[c][i] * (0.4 + 0.6 * g), 120, 0.7)[2]; o[i] = Math.tanh((B.drums[c][i] * 0.5 + B.low[c][i] * g * 0.4 + m * 1.75) * 0.88 * lv); } return o; });
    },
  };
  return api;
}
// Hall nach Schroeder/Freeverb, acht Kämme und vier Allpässe je Seite
function reverb(x, N, loop) {
  const out = [new Float32Array(N), new Float32Array(N)];
  for (const c of [0, 1]) {
    const C = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((l) => ({ b: new Float32Array(l + c * 23), i: 0, s: 0 })), A = [556, 441, 341, 225].map((l) => ({ b: new Float32Array(l + c * 23), i: 0 }));
    for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < N; i++) {
      const v = x[c][i] * 0.05 + x[1 - c][i] * 0.015; let y = 0;
      for (const q of C) { const o = q.b[q.i]; q.s = o * 0.72 + q.s * 0.28; q.b[q.i] = v + q.s * 0.82; if (++q.i === q.b.length) q.i = 0; y += o; }
      for (const q of A) { const o = q.b[q.i]; q.b[q.i] = y + o * 0.5; y = o - y; if (++q.i === q.b.length) q.i = 0; }
      out[c][i] = y * 1.6;
    }
  }
  return out;
}
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
// "b4 2 cis5 1 . 2" → [[71,2],[73,1],[null,2]]; Kreuz: is, Be: es/s
export const note = (w) => { const m = /^([a-g])(is|es|s)?(\d)$/.exec(w); if (!m) throw new Error(`Ton? ${w}`); return STEP[m[1]] + (m[2] === 'is' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1); };
export const N = (str) => { const w = str.replace(/\|/g, ' ').trim().split(/\s+/), o = []; for (let i = 0; i < w.length; i += 2) o.push([w[i] === '.' ? null : note(w[i]), +w[i + 1]]); return o; };
