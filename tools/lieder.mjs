// Rechnet die Lieder von Beat-Party: node tools/lieder.mjs [s1 s2 …]. Braucht ffmpeg für die mp3-Dateien in assets/musik.
// Jeder Klang wird einmal berechnet und dann so oft eingemischt, wie er vorkommt. Ein Lied dauert so nur Sekunden.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { INTRO, SONGS, bars, beat } from '../src/games/beat-music.js';

const RATE = 44100, TAU = Math.PI * 2, hz = (n) => 440 * 2 ** ((n - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741824 - 1; };
const buf = (sec) => new Float32Array(Math.ceil(sec * RATE));
const fill = (sec, f) => { const b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = f(i / RATE, i) * Math.min(1, (b.length - i) / 200); return b; };
const drive = (b, k) => b.map((v) => Math.tanh(v * k));
// Sägezahn und Rechteck ohne harte Kanten, sonst klirrt es
const blep = (p, d) => (p < d ? ((p /= d), p + p - p * p - 1) : p > 1 - d ? ((p = (p - 1) / d), p * p + p + p + 1) : 0);
const saw = (f, ph = 0) => { let p = ph; const d = f / RATE; return () => { p += d; if (p >= 1) p -= 1; return 2 * p - 1 - blep(p, d); }; };
const square = (f, w = 0.5) => { const a = saw(f), b = saw(f, w); return () => (a() - b()) * 0.7; };
// Filter mit beweglicher Grenze: liefert tief, mittel, hoch
const filter = () => { let a = 0, b = 0; return (x, f, q = 0.7) => { const g = Math.tan(Math.PI * Math.min(f, 18000) / RATE), k = 1 / q, h = (x - (g + k) * a - b) / (1 + g * (g + k)), m = g * h + a, l = g * m + b; a = g * h + m; b = g * m + l; return [l, m, h]; }; };

const KIT = {
  kick: () => { let p = 0; return drive(fill(0.34, (t) => { p += (47 + 150 * Math.exp(-t * 38) + 500 * Math.exp(-t * 260)) / RATE; return Math.sin(TAU * p) * Math.exp(-t * 8.5) * 1.5 + rnd() * Math.exp(-t * 420) * 0.4; }), 1.6); },
  clap: () => { const f = filter(); return drive(fill(0.26, (t) => { const e = (t < 0.03 ? Math.exp(-(t % 0.011) * 190) : 0) + (t > 0.028 ? Math.exp(-(t - 0.028) * 20) : 0) * 0.8; return f(rnd() * e, 1700, 1.1)[1] * 1.6 + Math.sin(TAU * 196 * t) * Math.exp(-t * 34) * 0.7; }), 1.5); },
  hat: () => { const f = filter(); return fill(0.05, (t) => f(rnd(), 8200, 0.8)[2] * Math.exp(-t * 95)); },
  open: () => { const f = filter(); return fill(0.2, (t) => f(rnd(), 7400, 0.8)[2] * Math.exp(-t * 17)); },
  shaker: () => { const f = filter(); return fill(0.07, (t) => f(rnd(), 6000, 1.4)[1] * Math.sin(Math.min(1, t / 0.05) * Math.PI)); },
  crash: () => { const f = filter(); return fill(1.7, (t) => f(rnd(), 5200, 0.7)[2] * Math.exp(-t * 2.8)); },
  cow: () => { const a = square(560), b = square(845), f = filter(); return fill(0.2, (t) => f(a() + b(), 1500, 2)[1] * Math.exp(-t * 20)); },
  l: () => tom(88), m: () => tom(132), h: () => tom(196),
};
const tom = (f) => { let p = 0; return drive(fill(0.3, (t) => { p += f * (1 + 0.9 * Math.exp(-t * 32)) / RATE; return Math.sin(TAU * p) * Math.exp(-t * 11) + rnd() * Math.exp(-t * 170) * 0.35; }), 1.7); };

const VOICE = {
  // Bass: Sägezahn mit Biss, darunter ein tiefer Sinus
  bass: (n, d) => { const f = hz(n), a = saw(f), b = saw(f * 1.006), q = filter(); return drive(fill(d + 0.05, (t) => { const e = Math.min(1, t * 400) * (t < d ? 1 : 1 - (t - d) / 0.05); return (q((a() + b()) * 0.5, 220 + 2600 * Math.exp(-t * 15), 2.2)[0] * 0.8 + Math.sin(TAU * f * t) * 0.75) * e; }), 1.7); },
  // Breite Fläche aus fünf verstimmten Sägezähnen, side verschiebt die Stimmen für links und rechts
  chord: (ns, d, bright, side) => { const o = ns.flatMap((n) => [-13, -6, 0, 7, 12].map((c, i) => saw(hz(n + (c + side * (i - 2)) / 100), (i * 0.37 + side * 0.19 + n * 0.11 + 1) % 1))), q = filter(); return fill(d + 0.09, (t) => { let v = 0; for (const s of o) v += s(); const e = Math.min(1, t * 300) * (t < d ? 0.55 + 0.45 * Math.exp(-t * 9) : 0.55 * (1 - (t - d) / 0.09)), w = q((v / o.length) * 2.2, 500 + bright * Math.exp(-t * 7), 0.9); return w[0] * e; }); },
  lead: (n, d, kind, side) => { const f = hz(n), o = [-8, 0, 8].map((c, i) => (kind === 'square' ? square(hz(n + (c + side * 3) / 100), 0.35) : saw(hz(n + (c + side * 4) / 100), i * 0.31))), top = square(f * 2), q = filter(); return drive(fill(d + 0.07, (t) => { let v = 0; for (const s of o) v += s(); const e = Math.min(1, t * 350) * (t < d ? 0.7 + 0.3 * Math.exp(-t * 12) : 0.7 * (1 - (t - d) / 0.07)); return q(v * 0.42 + top() * 0.16, 1500 + 5200 * Math.exp(-t * 5), 1.1)[0] * e; }), 1.5); },
  pluck: (n) => { const a = square(hz(n), 0.3), q = filter(); return fill(0.22, (t) => q(a(), 400 + 5200 * Math.exp(-t * 26), 1.8)[0] * Math.exp(-t * 14) * Math.min(1, t * 900)); },
  bell: (n) => { const f = hz(n); return fill(0.6, (t) => (Math.sin(TAU * f * t + 2.2 * Math.exp(-t * 9) * Math.sin(TAU * f * 2 * t)) * 0.8 + Math.sin(TAU * f * 4 * t) * 0.14 * Math.exp(-t * 18)) * Math.exp(-t * 6.5) * Math.min(1, t * 1200)); },
  // Verzerrte Gitarre: Grundton und Quinte, kräftig übersteuert, dann oben gedämpft
  guitar: (n, d, side) => { const o = [0, 7, 12].map((k, i) => saw(hz(n + k + side * 0.05), i * 0.29)), q = filter(), p = filter(); return fill(d + 0.06, (t) => { let v = 0; for (const s of o) v += s(); const e = Math.min(1, t * 500) * (t < d ? 0.75 + 0.25 * Math.exp(-t * 14) : 0.75 * (1 - (t - d) / 0.06)); return q(Math.tanh(p(v, 140, 0.7)[2] * 3.2), 3600, 0.8)[0] * 0.75 * e; }); },
  marimba: (n) => { const f = hz(n); return fill(0.45, (t) => (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 34) * Math.sin(TAU * f * 3.93 * t)) * Math.exp(-t * 9) + Math.sin(TAU * f * 2 * t) * 0.2 * Math.exp(-t * 14)) * Math.min(1, t * 1200)); },
};
const tone = (ch, i) => ch[0] + ch[1][((i % 3) + 3) % 3] + 12 * Math.floor(i / 3);

export function renderSong(id) {
  const s = SONGS[id], step = beat(s) / 4, N = Math.ceil((bars(s) * 16 * step + 1.5) * RATE), bus = () => [new Float32Array(N), new Float32Array(N)], drums = bus(), music = bus(), send = bus(), kicks = [], cache = {};
  const take = (key, make) => (cache[key] ??= make());
  const mix = (to, b, t, v, pan = 0, r = b) => { const o = Math.round(t * RATE), L = v * Math.min(1, 1 - pan), R = v * Math.min(1, 1 + pan), n = Math.min(b.length, N - o); for (let i = 0; i < n; i++) { to[0][o + i] += b[i] * L; to[1][o + i] += r[i] * R; } };
  const hit = (k, t, v, pan) => { mix(drums, take(k, KIT[k]), t, v, pan); if (k === 'kick' && v > 0.6) kicks.push(t); if (k === 'clap') mix(send, cache.clap, t, v * 0.16); };
  const bass = (t, n, d) => mix(music, take(`b${n},${d.toFixed(3)}`, () => VOICE.bass(n, d)), t, 0.3);
  const chord = (t, ch, d, v, bright = 5200) => { if (s.voice === 'guitar' && bright > 3000) { const g = [-1, 1].map((x) => take(`g${ch[0]},${d.toFixed(3)},${x}`, () => VOICE.guitar(ch[0] + 12, d, x))); mix(music, g[0], t, v * 0.95, 0, g[1]); return; } const ns = [ch[0] + 12, ...ch[1].map((k) => ch[0] + 24 + k)], q = [-1, 1].map((x) => take(`c${ns},${d.toFixed(3)},${bright},${x}`, () => VOICE.chord(ns, d, bright, x))); mix(music, q[0], t, v, 0, q[1]); mix(send, q[0], t, v * 0.25, 0, q[1]); };
  const pluck = (t, n, v, pan) => { const b = take(`p${n}`, () => (VOICE[s.voice] && s.voice !== 'guitar' ? VOICE[s.voice](n) : VOICE.pluck(n))); mix(music, b, t, v, pan); mix(send, b, t, v * 0.45, -pan); };
  const lead = (t, n, d, v = 0.3) => { const soft = s.voice === 'marimba' || s.voice === 'bell'; if (soft) { const b = take(`p${n}`, () => VOICE[s.voice](n)), c = take(`p${n + 12}`, () => VOICE[s.voice](n + 12)); mix(music, b, t, v * 1.5, -0.12); mix(music, c, t, v * 0.6, 0.2); } const q = [-1, 1].map((x) => take(`l${n},${d.toFixed(3)},${x}`, () => VOICE.lead(n, d, s.voice === 'square' ? 'square' : 'saw', x))), g = soft ? v * 0.5 : v; mix(music, q[0], t, g, 0, q[1]); mix(send, q[0], t, g * 0.4, 0, q[1]); };
  const rise = (t, d, v) => { const f = filter(); mix(drums, fill(d, (x) => { const k = x / d; return f(rnd(), 400 + 7000 * k * k, 2.2)[1] * k * k; }), t, v); };

  const all = bars(s), last = all - 1, on = (r, i) => r && r[i] !== '.' && r[i] !== undefined;
  for (let b = 0; b < all; b++) {
    const intro = b < INTRO, k = Math.floor((b - INTRO) / 4), q = (b - INTRO) & 3, t0 = b * 16 * step, ch = s.chords[(b + 4 - INTRO) & 3];
    if (b === last) { hit('kick', t0, 1); hit('clap', t0, 0.9); hit('crash', t0, 0.5); chord(t0, s.chords[0], 1.6, 0.42); bass(t0, s.chords[0][0], 1.2); lead(t0, s.chords[0][0] + 12 + s.lift, 0.9); break; }
    // Vorspiel: Akkordstöße und Klatschen, im zweiten Takt läuft die Trommel an
    if (intro) {
      for (let i = 0; i < 16; i++) { const t = t0 + i * step; if (i % 4 === 0) { hit('kick', t, b ? 1 : 0.8); hit('open', t + 2 * step, 0.28, 0.15); } if (i % 8 === 4) hit('clap', t, 0.7); if (on(s.stab, i)) chord(t, ch, step * 1.5, 0.26, 1400 + b * 2200); if (b && i > 7) hit('clap', t, 0.2 + (i - 7) * 0.06); }
      if (b) rise(t0, 16 * step, 0.5); continue;
    }
    const brk = k === s.pause && q < 2, build = k === s.pause && q >= 2, full = !brk && !build, high = full && (k >= s.phrases - 2 || k === s.pause + 1), hook = full && k > 0; // Atempause, Anlauf, volle Musik, Höhepunkt
    if (!q && !brk) hit('crash', t0, 0.42, 0.1); if (build && q === 2) rise(t0, 32 * step, 0.75);
    for (let i = 0; i < 16; i++) {
      const t = t0 + (i + (i % 2 ? s.swing : 0)) * step, fillin = q === 3 && i > 11;
      if (brk ? i === 0 : build ? (q === 2 ? i % 4 === 0 : i % 2 === 0 && i < 14) : on(s.kick, i) && !(fillin && i > 13)) hit('kick', t, build ? 0.75 : 1);
      if (brk ? false : build ? (q === 2 ? i % 4 === 0 : i < 14) : on(s.clap, i)) hit('clap', t, build ? 0.3 + ((q - 2) * 16 + i) * 0.014 : 0.85);
      if (full && i % 4 === 2) hit('open', t, 0.4, 0.12); else if (!build && on(s.hat, i)) hit('hat', t, i % 2 ? 0.22 : 0.34, 0.25);
      if (full) hit('shaker', t, i % 4 === 2 ? 0.3 : 0.16, -0.35);
      if (full && on(s.cow, i)) hit('cow', t, 0.24, -0.25);
      if (on(s.tom, i)) hit(s.tom[i], t, (i % 4 ? 0.36 : 0.5) * (brk ? 0.7 : 1), { l: -0.45, m: 0.05, h: 0.45 }[s.tom[i]]);
      if (!brk && on(s.bass, i)) bass(t, tone(ch, +s.bass[i]), step * 1.35);
      if (on(s.arp, i)) pluck(t, tone(ch, +s.arp[i]) + 24 + (high ? 12 : 0), brk ? 0.34 : 0.22, i % 4 < 2 ? -0.4 : 0.4);
      if (full && on(s.stab, i)) chord(t, ch, step * 1.6, high ? 0.4 : 0.32);
      // Die Melodie: zwei Takte Ruf, zwei Takte Antwort, beim Höhepunkt eine Oktave höher dazu
      const l = s.lead[q]; if ((hook || (brk && s.voice !== 'marimba')) && on(l, i)) { let d = 1; while (i + d < 16 && l[i + d] === '.') d++; const n = tone(ch, +l[i]) + s.lift, len = Math.min(3.4, d * 0.85) * step; lead(t, n, len, brk ? 0.2 : 0.32); if (high) lead(t, n + 12, len, 0.12); }
      if (fillin && full) { hit(['h', 'h', 'm', 'l'][i - 12], t, 0.6, (13.5 - i) * 0.25); hit('clap', t, 0.35 + (i - 12) * 0.1); }
    }
    if (brk) chord(t0, ch, 15 * step, 0.2, 900);
  }
  // Musik weicht jeder Pauke aus, dadurch pumpt sie
  const duck = new Float32Array(N).fill(1); for (const t of kicks) { const o = Math.round(t * RATE), n = Math.round(Math.min(0.26, step * 3.2) * RATE); for (let i = 0; i < n && o + i < N; i++) duck[o + i] = Math.min(duck[o + i], 0.28 + 0.72 * (i / n) ** 1.3); }
  // Echo im Takt, von Seite zu Seite
  const e = Math.round(step * 3 * RATE), wet = bus(), lp = [0, 0]; for (let i = 0; i < N; i++) for (const c of [0, 1]) { const back = i >= e ? wet[1 - c][i - e] : 0, x = (i >= e ? send[c][i - e] : 0) + back * 0.42; lp[c] += (x - lp[c]) * 0.42; wet[c][i] = lp[c]; }
  return [0, 1].map((c) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = Math.tanh((drums[c][i] * 0.6 + (music[c][i] + wet[c][i] * 0.55) * duck[i] * 1.05) * 0.95); return o; });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SONGS).filter((id) => !SONGS[id].fest)) {
  const [l, r] = renderSong(id), pcm = new Float32Array(l.length * 2); l.forEach((v, i) => { pcm[2 * i] = v; pcm[2 * i + 1] = r[i]; });
  const out = fileURLToPath(new URL(`../assets/musik/beat-${id.slice(1)}.mp3`, import.meta.url));
  const p = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', 'pipe:0', '-af', 'highpass=f=32,equalizer=f=3000:width_type=o:w=2:g=2,alimiter=limit=0.89:level=0:attack=2:release=50', '-b:a', '160k', '-map_metadata', '-1', out], { input: Buffer.from(pcm.buffer), maxBuffer: 1e9 });
  if (p.status) throw new Error(String(p.stderr)); console.log(id, (l.length / RATE).toFixed(1), 's');
}
