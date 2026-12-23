// Künstliche Kinder für die Tests: Körperpunkte wie von der Kamera, mit Rauschen, Federn und ungleichen Schritten.
import { Motion } from '../src/motion.js';

export const ASPECT = 16 / 9;
let seed = 1;
export const reseed = (n) => { seed = n; };
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const noise = (s) => (rnd() - 0.5) * 2 * s;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Kind mit Rumpflänge S (Anteil der Bildhöhe). pose(t) liefert die Bewegung.
export function body(o, { S = 0.16, x = 0.5, shy = 0.36, legs = true, jitter = 0.0025 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.9 })), w = p.map(() => ({ x: 0, y: 0, z: 0 }));
  const set = (i, dx, dy, v = 0.95) => { p[i] = { x: x - ((o.dx || 0) + dx) * S / ASPECT + noise(jitter), y: shy + (dy - (o.up || 0)) * S + noise(jitter), z: 0, visibility: v }; };
  const L = o.l || { x: -0.6, y: 0.85 }, R = o.r || { x: 0.6, y: 0.85 }, k = o.knee || [0, 0], c = o.crouch || 0;
  set(0, 0, -0.55); set(11, -0.33, 0); set(12, 0.33, 0); set(13, (L.x - 0.33) / 2, L.y / 2); set(14, (R.x + 0.33) / 2, R.y / 2); set(15, L.x, L.y); set(16, R.x, R.y);
  set(23, -0.2, 1); set(24, 0.2, 1);
  const lv = legs ? 0.95 : 0.1;
  set(25, -0.22, 1.85 - k[0] - c * 0.5, lv); set(26, 0.22, 1.85 - k[1] - c * 0.5, lv); set(27, -0.22, 2.7 - k[0] - c, lv); set(28, 0.22, 2.7 - k[1] - c, lv);
  w[11] = { x: 0.13, y: -0.4, z: 0 }; w[12] = { x: -0.13, y: -0.4, z: 0 }; w[23] = { x: 0.08, y: 0, z: 0 };
  w[15] = { x: -L.x * 0.4, y: L.y * 0.4 - 0.4, z: -(L.z || 0) * 0.4 + noise(0.006) }; w[16] = { x: -R.x * 0.4, y: R.y * 0.4 - 0.4, z: -(R.z || 0) * 0.4 + noise(0.006) };
  return [p, w];
}
export function play(pose, sec, opt = {}, m = new Motion(0), t0 = 0) {
  const fps = opt.fps || 30, ev = [], log = [];
  // smooth: Die Erkennung glättet selbst und verschluckt schnelle, kleine Bewegungen (Zeitkonstante in Sekunden)
  let old; const k = opt.smooth ? 1 - Math.exp(-1 / fps / opt.smooth) : 1;
  const film = (...a) => { const now = body(...a); if (old) now.forEach((l, n) => l.forEach((q, i) => { for (const c of ['x', 'y', 'z']) q[c] = old[n][i][c] + (q[c] - old[n][i][c]) * k; })); return (old = now); };
  if (!t0) { for (let t = 0; t < 2.5; t += 1 / fps) m.update(...film({}, opt), ASPECT, t); m.take(); t0 = 2.5; }
  for (let t = 0; t < sec; t += 1 / fps) { m.update(...film(pose(t), opt), ASPECT, t0 + t); ev.push(...m.take().map((e) => ({ ...e, t }))); log.push({ t, e: m.effort, lane: m.lane, duck: m.duck }); }
  return { m, ev, log, last: log.at(-1), avg: log.filter((l) => l.t > 1.5).reduce((a, l, _, r) => a + l.e / r.length, 0) };
}
export const jog = (hz, h = 0.45) => (t) => { const a = Math.min(1, t / 0.6), s = Math.sin(t * Math.PI * hz) * a, y = 0.85 - 0.3 * a; return { knee: [Math.max(0, s) * h, Math.max(0, -s) * h], up: Math.abs(Math.cos(t * Math.PI * hz)) * 0.08 * a, l: { x: -0.5, y: y + s * 0.18 }, r: { x: 0.5, y: y - s * 0.18 } }; };
export const count = (r, n) => r.ev.filter((e) => e.type === n).length;


// Echtes schnelles Rennen auf der Stelle: beide Füße sind zwischen den Schritten kurz in der Luft, der Körper federt,
// die Arme pumpen, der Oberkörper schwankt, jeder Schritt ist anders groß.
export function sprint(hz, { bob = 0.16, knee = 0.6, sway = 0.12, seedling = 7, lean = 0 } = {}) {
  const size = Array.from({ length: 400 }, (_, i) => 1 + Math.sin(i * 12.9898 + seedling * 78.233) * 0.3);
  return (t) => {
    const a = clamp(t / 0.7, 0, 1), ph = t * hz, n = Math.floor(ph), f = ph - n, side = n % 2, k = size[n % 400];
    const swing = Math.sin(f * Math.PI) * knee * k * a, hop = Math.max(0, Math.sin((f - 0.62) * Math.PI / 0.38 + 0)) * (f > 0.62 ? 1 : 0);
    const pump = Math.sin(ph * Math.PI) * 0.45 * a;
    return { knee: side ? [swing, 0] : [0, swing], up: (hop * bob * k + (rndWalk(n) * 0.03)) * a - lean * a, dx: Math.sin(ph * Math.PI) * sway * a, l: { x: -0.45, y: 0.85 - a * 0.3 + pump, z: 0.3 * a }, r: { x: 0.45, y: 0.85 - a * 0.3 - pump, z: 0.3 * a } };
  };
}
const rndWalk = (n) => Math.sin(n * 4.1) + Math.sin(n * 1.7);
// Hüpfer aus einer laufenden Bewegung heraus
export const hopAt = (base, at, h = 0.5, len = 0.45) => (t) => (t > at && t < at + len ? { ...base(t), knee: [0.1, 0.1], up: Math.sin((t - at) / len * Math.PI) * h } : base(t));
