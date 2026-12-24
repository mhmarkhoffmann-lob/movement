// Rechnet die Lieder von Beat-Party. Läuft im Browser: renderSong(id) liefert einen AudioBuffer, der als mp3 nach assets/musik kommt.
import { INTRO, SONGS, bars, beat } from '../src/games/beat-music.js';
const N = (n) => 440 * 2 ** ((n - 69) / 12), RATE = 44100;

const tone = (ch, i) => ch[0] + ch[1][((i % 3) + 3) % 3] + 12 * Math.floor(i / 3);

export async function renderSong(id) {
  const s = SONGS[id], step = beat(s) / 4, total = bars(s) * 16 * step + 1.5, c = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE);
  const master = c.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.attack.value = 0.004; master.release.value = 0.16; const post = c.createGain(); post.gain.value = 0.5; master.connect(post).connect(c.destination);
  const drums = c.createGain(), duck = c.createGain(), echo = c.createDelay(1), back = c.createGain(), wet = c.createGain(); drums.connect(master); duck.connect(master);
  echo.delayTime.value = step * 3; back.gain.value = 0.34; wet.gain.value = 0.3; echo.connect(back).connect(echo); echo.connect(wet).connect(duck);
  const len = RATE, noise = c.createBuffer(1, len, RATE), nd = noise.getChannelData(0); let q = 7; for (let i = 0; i < len; i++) { q = (q * 16807) % 2147483647; nd[i] = q / 1073741824 - 1; }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const osc = (f, t, d, { type = 'sine', vol = 0.3, to = 0, slide = d, a = 0.004, out = duck, det = 0, cut = 0, cutTo = 0, res = 1, pan = 0 } = {}) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + slide); env(g, t, a, vol, d); let n = o;
    if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = res; l.frequency.setValueAtTime(cut, t); if (cutTo) l.frequency.exponentialRampToValueAtTime(cutTo, t + d); n = o.connect(l); }
    n = n.connect(g); if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(out); o.start(t); o.stop(t + a + d + 0.03); return n;
  };
  const hiss = (t, d, { vol = 0.3, f = 2000, to = 0, type = 'bandpass', Q = 0.8, a = 0.001, out = drums, pan = 0 } = {}) => {
    const b = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); b.buffer = noise; b.loop = true; l.type = type; l.Q.value = Q; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, vol, d); let n = b.connect(l).connect(g); if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(out); b.start(t, (t * 7.3) % 0.9); b.stop(t + a + d + 0.03);
  };
  const kick = (t, v = 1) => { osc(165, t, 0.3, { vol: 0.95 * v, to: 46, slide: 0.09, a: 0.001, out: drums }); hiss(t, 0.012, { vol: 0.35 * v, f: 3500 }); const g = duck.gain; g.setValueAtTime(0.38, t); g.linearRampToValueAtTime(1, t + Math.min(0.24, step * 3)); };
  const clap = (t, v = 1) => { [0, 0.011, 0.023].forEach((d) => hiss(t + d, 0.018, { vol: 0.5 * v, f: 1500, Q: 1.2 })); hiss(t + 0.03, 0.16, { vol: 0.48 * v, f: 1700, Q: 0.7 }); osc(200, t, 0.09, { vol: 0.25 * v, to: 140, out: drums }); };
  const drum = (t, f, v, pan) => { osc(f * 1.7, t, 0.26, { vol: v, to: f, slide: 0.05, a: 0.001, out: drums, pan }); hiss(t, 0.02, { vol: v * 0.35, f: f * 9, pan }); };
  const bass = (t, n, d) => { osc(N(n), t, d, { type: 'sawtooth', vol: 0.34, cut: 1100, cutTo: 180, res: 6 }); osc(N(n), t, d, { vol: 0.42 }); };
  const pluck = (t, n, v, pan) => {
    if (s.voice === 'marimba') { osc(N(n), t, 0.34, { vol: v * 1.5, a: 0.002, pan }).connect(echo); osc(N(n) * 3.93, t, 0.06, { vol: v * 0.5, a: 0.001, pan }); }
    else osc(N(n), t, 0.17, { type: s.voice === 'saw' ? 'sawtooth' : 'square', vol: v * 0.8, cut: 3200, cutTo: 600, res: 3, pan }).connect(echo);
  };
  const lead = (t, n, d) => {
    if (s.voice === 'marimba') { osc(N(n), t, d + 0.25, { vol: 0.34, a: 0.012 }).connect(echo); osc(N(n) * 2, t, d, { type: 'triangle', vol: 0.12, a: 0.02 }); return; }
    [-9, 0, 9].forEach((x, i) => { const l = osc(N(n), t, d + 0.08, { type: s.voice === 'saw' ? 'sawtooth' : 'square', vol: s.voice === 'saw' ? 0.14 : 0.1, det: x, cut: 4200, cutTo: 1500, a: 0.008, pan: (i - 1) * 0.5 }); if (i === 1) l.connect(echo); });
  };
  const chord = (t, ch, d, v, a = 0.005) => ch[1].forEach((k, i) => [-7, 7].forEach((x) => osc(N(ch[0] + 24 + k), t, d, { type: 'sawtooth', vol: v, det: x, cut: 2600, cutTo: 700, a, pan: x / 12 + (i - 1) * 0.1 })));

  const all = bars(s), last = all - 1;
  for (let b = 0; b < all; b++) {
    const k = Math.floor((b - INTRO) / 4), inBar = (b - INTRO) & 3, t0 = b * 16 * step, ch = s.chords[(b + 4 - INTRO) & 3], intro = b < INTRO, end = b === last, brk = k === Math.floor(s.phrases / 2) && !intro, full = k >= 2 && !brk;
    if (end) { kick(t0); clap(t0); hiss(t0, 1.6, { vol: 0.3, f: 6500, type: 'highpass' }); chord(t0, s.chords[0], 1.9, 0.09); bass(t0, s.chords[0][0], 1.4); lead(t0, s.chords[0][0] + 36, 1.2); break; }
    if (intro) { for (let i = 0; i < 4; i++) { hiss(t0 + i * 4 * step, 0.04, { vol: 0.3, f: 8500, type: 'highpass' }); osc(N(i ? 76 : 88), t0 + i * 4 * step, 0.08, { type: 'triangle', vol: 0.3 }); if (b === 1) kick(t0 + i * 4 * step, 0.8); } if (b === 1) hiss(t0, 15 * step, { vol: 0.12, f: 500, to: 7000, a: 14 * step }); chord(t0, ch, 15 * step, 0.03, 0.3); continue; }
    if (!inBar) hiss(t0, 1.3, { vol: 0.24, f: 6500, type: 'highpass' });
    for (let i = 0; i < 16; i++) {
      const t = t0 + (i + (i % 2 ? s.swing : 0)) * step, on = (r, j = i) => r && r[j] !== '.' && r[j] !== undefined;
      if (brk ? i % 8 === 0 : on(s.kick)) kick(t);
      if (on(s.clap) && !(brk && inBar < 2)) clap(t, 0.9);
      if (on(s.hat) && k >= 0) hiss(t, i % 4 === 2 ? 0.09 : 0.035, { vol: i % 4 === 2 ? 0.2 : 0.13, f: 8800, type: 'highpass', pan: 0.2 });
      if (full && s.voice !== 'marimba' && i % 2) hiss(t, 0.025, { vol: 0.07, f: 10500, type: 'highpass', pan: -0.3 });
      if (on(s.tom) && (k > 0 || i % 4 === 0)) drum(t, { l: 82, m: 124, h: 178 }[s.tom[i]], i % 4 ? 0.24 : 0.36, { l: -0.4, m: 0, h: 0.4 }[s.tom[i]]);
      if (on(s.bass) && !brk) bass(t, tone(ch, +s.bass[i]) - (s.bass[i] === '3' ? 0 : 0), step * 1.9);
      if (k >= 1 && on(s.arp)) pluck(t, tone(ch, +s.arp[i]) + 24 + (k % 2 ? 0 : 12), full ? 0.15 : 0.2, i % 4 < 2 ? -0.35 : 0.35);
      if (s.stab && full && on(s.stab)) chord(t, ch, step * 2.2, 0.07);
      const l = s.lead[inBar]; if (full && on(l)) { let d = 1; while (i + d < 16 && l[i + d] === '.') d++; lead(t, tone(ch, +l[i]) + 24, Math.min(6, d) * step * 0.9); }
      // Trommelwirbel und Anstieg führen in den nächsten Teil
      if (inBar === 3 && i > 11) { hiss(t, 0.07, { vol: 0.16 + (i - 11) * 0.06, f: 1500 + i * 90 }); if (s.voice === 'marimba') drum(t, 230 - (i - 12) * 35, 0.35, (i - 13.5) * 0.25); }
    }
    if (brk || k === 1) chord(t0, ch, 15 * step, 0.034, 0.25);
    if (brk && inBar === 2) hiss(t0, 31 * step, { vol: 0.12, f: 400, to: 9000, a: 30 * step });
  }
  return c.startRendering();
}
