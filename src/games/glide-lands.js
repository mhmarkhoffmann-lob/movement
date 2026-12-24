// Die zehn Welten von Blitzgleiter: Farben, Landschaft, Flugbegleiter und Stimmung. Regeln und Ziele stehen in glide-rules.js.
import { THREE, G, part, fuse, rng } from '../kit.js';

export const CHUNK = 120; // Meter je Bauabschnitt
const box = new THREE.BoxGeometry(1, 1, 1), rock = new THREE.CylinderGeometry(0.72, 1, 1, 6), ball = new THREE.IcosahedronGeometry(1, 2), chip = new THREE.IcosahedronGeometry(1, 0), bow = new THREE.TorusGeometry(1, 0.16, 7, 18, Math.PI), hoop = new THREE.TorusGeometry(1, 0.05, 5, 36);
const flat = (color, w, y, len = CHUNK) => part(new THREE.PlaneGeometry(w, len), color, [0, y, -CHUNK / 2], [-Math.PI / 2, 0, 0]);
const pick = (r, l) => l[Math.floor(r() * l.length)], SIDES = [-1, 1];

// Jeder Bauplan liefert zwei Listen. m: feste Teile im Licht, h: alles, was leuchtet. v = 1 bekommt ein Bauwerk über der Strecke.
function canyon(r, v) {
  const m = [part(new THREE.PlaneGeometry(130, CHUNK), '#2a1260', [0, -10, -CHUNK / 2], [-Math.PI / 2, 0, 0])], h = [part(new THREE.PlaneGeometry(5, CHUNK), '#0f6fc0', [0, -9.9, -CHUNK / 2], [-Math.PI / 2, 0, 0])];
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
    const z = -i * 9.2 - r() * 4, w = 5 + r() * 4, t = 9 + r() * r() * 34, x = s * (18 + r() * 7);
    m.push(part(rock, ['#5a30a8', '#6f3cc4', '#47248c'][i % 3], [x, t / 2 - 11, z], [0, r() * 3, s * -0.08], [w, t, w]), part(rock, '#8a55dc', [x - s * 3, -7, z + 3], [0, r() * 3, 0], [3.4, 6 + r() * 6, 3.4]));
    if (i % 2) for (let k = 0; k < 3; k++) h.push(part(G.tip, (i + k) % 3 ? '#35e0ff' : '#ff5ad0', [x - s * (4.5 + r() * 2), -8 + k * (3 + r() * 3), z + r() * 5], [r() - 0.5, 0, s * (0.6 + r() * 0.5)], [0.6, 3 + r() * 2.4, 0.6]));
  }
  if (v) m.push(part(new THREE.TorusGeometry(20, 3.4, 7, 14, Math.PI), '#5a30a8', [0, -2, -70], [0, 0.2, 0], [1, 1, 1.4]));
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) h.push(part(box, '#ff5ad0', [s * 9, -9.6, -i * 6 - 2], [0, 0, 0], [0.35, 0.2, 2.6]));
  return [m, h];
}
function clouds(r, v) {
  const m = [], h = [];
  for (let i = 0; i < 58; i++) { const x = (r() - 0.5) * 120, s = 4 + r() * 6; m.push(part(ball, ['#f3cfd6', '#e8b0c2', '#dc98b4'][i % 3], [x, -14 - r() * 3 + Math.abs(x) * 0.04, -r() * CHUNK], [0, 0, 0], [s * 1.5, s * 0.75, s])); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = s * (19 + r() * 22), z = -i * 20 - r() * 8, w = 2.6 + r() * 2, t = 14 + r() * 20, y = -13;
    m.push(part(G.cyl, '#fff8ee', [x, y + t / 2, z], [0, 0, 0], [w, t, w]), part(ball, ['#2fc4c0', '#ff8a5a', '#8a6ae8'][Math.floor(r() * 3)], [x, y + t, z], [0, 0, 0], [w * 1.12, w * 1.2, w * 1.12]), part(G.cone, '#ffd24a', [x, y + t + w * 1.7, z], [0, 0, 0], [0.35, 2.6, 0.35]), part(G.torus, '#ffd9a8', [x, y + t * 0.6, z], [Math.PI / 2, 0, 0], [w * 1.02, w * 1.02, 1.4]));
    for (let k = 0; k < 4; k++) h.push(part(box, '#ffb52e', [x - s * w * 0.96, y + 5 + k * (t - 7) / 4, z + (k % 2 ? 0.6 : -0.6)], [0, 0, 0], [0.4, 1.5, 0.9]));
  }
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) h.push(part(ball, i % 2 ? '#ffd21f' : '#ff5a9a', [s * 10, -6.5, -i * 10 - 2], [0, 0, 0], 0.42));
  if (v) m.push(part(G.box, '#fff8ee', [0, 12.5, -60], [0, 0, 0], [46, 1.4, 4]), ...[-12, 12].map((x) => part(new THREE.TorusGeometry(6, 0.7, 6, 14, Math.PI), '#ffd9a8', [x, 12.5, -60], [0, 0, Math.PI])));
  return [m, h];
}
function tunnel(r, v) {
  const m = [], h = [];
  for (let i = 0; i < 10; i++) for (let k = 0; k < 14; k++) { const a = (k + (i % 2) / 2) * Math.PI / 7, q = 14.4 + r() * 1.3; m.push(part(box, ['#1d6a92', '#17527c', '#2a86a8', '#124468'][Math.floor(r() * 4)], [Math.sin(a) * q, Math.cos(a) * q * 0.86, -i * 12 - 6], [0, 0, -a], [6.4, 1.2, 11.6])); }
  for (let i = 0; i < 5; i++) h.push(part(new THREE.TorusGeometry(13.1, 0.16, 4, 28), (i + v) % 2 ? '#35ffd0' : '#4a9aff', [0, 0, -i * 24 - 1], [0, 0, 0], [1, 0.86, 1]));
  for (let i = 0; i < 22; i++) { const a = r() * 6.28, z = -r() * CHUNK; for (let k = 0; k < 2; k++) h.push(part(G.tip, i % 3 ? '#46f0ff' : '#c98aff', [Math.sin(a + k * 0.12) * 12.4, Math.cos(a + k * 0.12) * 10.6, z + k], [0, 0, Math.PI - a], [0.5, 2.6 + r() * 1.6, 0.5])); }
  return [m, h];
}
function reef(r, v) {
  const m = [flat('#0e5f7c', 130, -11)], h = [];
  for (const s of SIDES) for (let i = 0; i < 9; i++) {
    const x = s * (13.5 + r() * 12), z = -i * 13.2 - r() * 6, c = pick(r, ['#ff6f7d', '#ff9a4a', '#c56bff', '#ffcf4a', '#ff5ab0']), t = 7 + r() * 13;
    m.push(part(G.cyl, c, [x, t / 2 - 11, z], [0, 0, s * 0.12], [1.3, t, 1.3]));
    for (let k = 0; k < 3; k++) { const a = r() * 6.28, y = t * (0.45 + k * 0.24) - 11; m.push(part(G.cap(0.7, 3), c, [x + Math.cos(a) * 1.7, y + 1.2, z + Math.sin(a) * 1.7], [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]), part(G.lowBall, c, [x + Math.cos(a) * 3, y + 2.9, z + Math.sin(a) * 3], [0, 0, 0], 1.4)); }
    m.push(part(ball, ['#1b7d92', '#15708c'][i % 2], [x + s * 5, -11, z - 5], [0, 0, 0], [7, 3 + r() * 5, 6]));
    if (i % 2) for (let k = 0; k < 3; k++) h.push(part(G.tip, k % 2 ? '#7dffe0' : '#ff8af0', [x - s * (4 + k), -9.4, z + k], [0, 0, (k - 1) * 0.3], [0.45, 3.4, 0.45]));
    for (let k = 0; k < 2; k++) m.push(part(box, k ? '#2fae6a' : '#1f8f5c', [s * (12 + r() * 4), -4 + r() * 2, z - 3 - k * 3], [0, r() * 3, (r() - 0.5) * 0.3], [0.9, 14, 0.14]));
  }
  for (let i = 0; i < 26; i++) h.push(part(G.lowBall, i % 3 ? '#a8f6ff' : '#ffffff', [(r() < 0.5 ? -1 : 1) * (9.5 + r() * 9), -9 + r() * 20, -r() * CHUNK], [0, 0, 0], 0.12 + r() * 0.24));
  if (v) m.push(part(bow, '#e0567e', [0, -9, -66], [0, 0.15, 0], [17, 20, 14]), ...[0.5, 1.1, 1.7, 2.3, 2.8].map((a, k) => part(ball, k % 2 ? '#ffcf4a' : '#ff9a4a', [Math.cos(a) * 17, Math.sin(a) * 20 - 9, -64], [0, 0, 0], 2.1)));
  return [m, h];
}
function forge(r, v) {
  const m = [flat('#1b0c12', 130, -11)], h = [flat('#ff5a14', 13, -10.7), ...SIDES.map((s) => part(box, '#ffc23a', [s * 6.6, -10.6, -60], [0, 0, 0], [0.35, 0.2, CHUNK]))];
  for (const s of SIDES) for (let i = 0; i < 8; i++) {
    const x = s * (18 + r() * 9), z = -i * 15 - r() * 5, t = 14 + r() * 24, w = 4 + r() * 3;
    if (i % 2) {
      m.push(part(rock, pick(r, ['#3a2026', '#2c171d', '#452529']), [x, t / 2 - 11, z], [0, r() * 3, 0], [w * 1.5, t, w * 1.5]));
      h.push(part(box, '#ff6a1a', [x - s * w * 1.12, t / 2 - 12, z + 1], [0, 0, s * -0.09], [0.5, t * 0.9, 1.5]), part(box, '#ffd24a', [x - s * w * 1.2, t / 2 - 12, z + 1], [0, 0, s * -0.09], [0.4, t * 0.84, 0.5]));
    } else {
      m.push(part(box, '#33272e', [x, t / 2 - 11, z], [0, 0, 0], [w * 1.7, t, w * 1.7]), part(box, '#57414a', [x, t - 10.6, z], [0, 0, 0], [w * 2, 1.4, w * 2]), part(G.cyl, '#40313a', [x + s, t - 6, z], [0, 0, 0], [1.3, 8, 1.3]));
      for (let k = 0; k < 4; k++) h.push(part(box, k % 2 ? '#ffb02e' : '#ff7a1f', [x - s * w * 0.86, -6 + k * (t - 9) / 4, z + (k % 2 ? 1.3 : -1.3)], [0, 0, 0], [0.3, 2.2, 1.5]));
      m.push(part(new THREE.TorusGeometry(3, 0.7, 6, 16), '#8a6a58', [x - s * w, 1 + r() * 5, z + w], [0, s * 0.5, 0]), ...[0, 1, 2, 3].map((k) => part(box, '#8a6a58', [x - s * w, 1, z + w], [0, s * 0.5, k * 0.785], [0.6, 7.6, 0.8])));
    }
  }
  if (v) { m.push(part(box, '#4a3840', [0, 13.5, -60], [0, 0, 0], [44, 3, 5]), ...SIDES.map((s) => part(box, '#57414a', [s * 15, 1, -60], [0, 0, 0], [4, 26, 5]))); for (let k = -3; k < 4; k++) h.push(part(box, k % 2 ? '#ffd24a' : '#ff6a1a', [k * 4, 13.5, -57.4], [0, 0, 0.6], [1, 3, 0.2])); }
  return [m, h];
}
function candy(r, v) {
  const m = [flat('#f58fc0', 130, -11), part(new THREE.PlaneGeometry(14, CHUNK), '#fff3e0', [0, -10.8, -CHUNK / 2], [-Math.PI / 2, 0, 0])], h = [];
  const cane = (x, z, t, s) => { for (let k = 0; k < 8; k++) m.push(part(G.cyl, k % 2 ? '#ffffff' : '#ff3d6e', [x, -11 + (k + 0.5) * t / 8, z], [0, 0, 0], [0.8, t / 8, 0.8])); for (let k = 0; k < 5; k++) { const a = (k + 0.5) * Math.PI / 5; m.push(part(G.cyl, k % 2 ? '#ff3d6e' : '#ffffff', [x - s * (2.6 - Math.cos(a) * 2.6), -11 + t + Math.sin(a) * 2.6, z], [0, 0, s * a], [0.8, 1.8, 0.8])); } };
  for (const s of SIDES) for (let i = 0; i < 8; i++) {
    const x = s * (15 + r() * 13), z = -i * 15 - r() * 6, c = pick(r, ['#5ad6c0', '#ffb02e', '#b07bff', '#ff5d8f', '#6ac4ff']), t = 9 + r() * 10, k = i % 4;
    if (k === 0) m.push(part(G.cyl, '#ffffff', [x, t / 2 - 11, z], [0, 0, 0], [0.4, t, 0.4]), part(G.ball, c, [x, t - 8, z], [0, 0, 0], [4, 4, 1.1]), part(new THREE.TorusGeometry(2.6, 0.4, 6, 20), '#ffffff', [x, t - 8, z + 0.8]), part(new THREE.TorusGeometry(1.2, 0.35, 6, 16), '#ffffff', [x, t - 8, z + 1]));
    else if (k === 1) cane(x, z, t, s);
    else if (k === 2) { m.push(part(G.cone, '#d99a52', [x, -5.5, z], [Math.PI, 0, 0], [3.4, 11, 3.4])); ['#ffd9ec', c, '#fff3c4'].forEach((q, n) => m.push(part(ball, q, [x, 1 + n * 3.2, z], [0, 0, 0], 3.7 - n * 0.75))); m.push(part(G.lowBall, '#ff2f5a', [x, 9.9, z], [0, 0, 0], 0.9)); }
    else { m.push(part(new THREE.TorusGeometry(4.2, 1.9, 9, 22), '#e0a060', [x, -5, z], [0, s * -0.4, 0]), part(new THREE.TorusGeometry(4.2, 1.75, 9, 22), c, [x - s * 0.35, -5, z + 0.7], [0, s * -0.4, 0])); for (let n = 0; n < 10; n++) { const a = n * 0.628; h.push(part(box, pick(r, ['#fff07a', '#ffffff', '#7dfff0']), [x - s * 0.8 + Math.cos(a) * 4.2, -5 + Math.sin(a) * 4.2, z + 2.6], [0, 0, a * 2], [0.7, 0.24, 0.24])); } }
    m.push(part(ball, pick(r, ['#ffd23d', '#8be36a', '#ff8ac0', '#9a8bff']), [s * (11.5 + r() * 2), -10.4, z - 6], [0, 0, 0], [1.7, 1.5, 1.7]), part(ball, '#ffc4de', [x + s * 9, -12, z - 4], [0, 0, 0], [9, 6 + r() * 6, 7]));
  }
  for (let i = 0; i < 15; i++) for (const s of SIDES) h.push(part(G.lowBall, ['#ff5d8f', '#ffd21f', '#5ad6ff'][i % 3], [s * 7.6, -10.4, -i * 8 - 2], [0, 0, 0], 0.45));
  if (v) for (let k = 0; k < 13; k++) { const a = (k + 0.5) * Math.PI / 13; m.push(part(G.cyl, k % 2 ? '#ffffff' : '#ff3d6e', [Math.cos(a) * 17, Math.sin(a) * 19 - 8, -62], [0, 0, a], [1.6, 4.7, 1.6])); }
  return [m, h];
}
function neon(r, v) {
  const m = [flat('#0c0a22', 130, -12)], h = [], C = ['#25e8ff', '#ff3fc0', '#b6ff3a', '#8a6bff'];
  for (let i = 0; i < 12; i++) h.push(part(box, '#3a2aa8', [0, -11.9, -i * 10 - 3], [0, 0, 0], [70, 0.1, 0.16]));
  for (const x of [-30, -20, -10, 10, 20, 30]) h.push(part(box, Math.abs(x) === 10 ? '#ff3fc0' : '#3a2aa8', [x, -11.9, -60], [0, 0, 0], [Math.abs(x) === 10 ? 0.4 : 0.16, 0.12, CHUNK]));
  for (const s of SIDES) for (let i = 0; i < 9; i++) {
    const w = 6 + r() * 4, d = 7 + r() * 4, t = 16 + r() * r() * 48, x = s * (17 + w / 2 + r() * 5), z = -i * 13.3 - 5, c = C[(i + (s > 0 ? 2 : 0)) % 4], e = x - s * (w / 2 + 0.06);
    m.push(part(box, pick(r, ['#1c1840', '#241c50', '#171434']), [x, t / 2 - 12, z], [0, 0, 0], [w, t, d]), part(box, '#2e2566', [x, t - 11.4, z], [0, 0, 0], [w * 0.6, 2.4, d * 0.6]));
    for (const q of SIDES) h.push(part(box, c, [e, t / 2 - 12, z + q * d * 0.47], [0, 0, 0], [0.22, t, 0.22])); h.push(part(box, c, [e, t - 12, z], [0, 0, 0], [0.22, 0.3, d]));
    for (let k = 0; k < Math.min(9, t / 3.4); k++) if (r() < 0.75) h.push(part(box, r() < 0.7 ? '#ffd98a' : '#8adfff', [e, -9 + k * 3.4, z + (r() - 0.5) * d * 0.3], [0, 0, 0], [0.12, 0.8, d * (0.2 + r() * 0.35)]));
    if (i % 3 === 0) h.push(part(new THREE.TorusGeometry(2.4, 0.22, 5, 24), C[(i + 1) % 4], [e - s * 1.6, 3 + r() * 6, z + 2], [0, s * 0.35, 0]), part(new THREE.TorusGeometry(1.4, 0.16, 5, 20), '#ffffff', [e - s * 1.6, 3, z + 2.1], [0, s * 0.35, 0]));
  }
  if (v) { m.push(part(box, '#241c50', [0, 14, -64], [0, 0, 0], [54, 2.4, 7])); for (const z of [-60.4, -67.6]) h.push(part(box, '#25e8ff', [0, 13.2, z], [0, 0, 0], [54, 0.3, 0.2])); for (let k = -4; k < 5; k++) h.push(...SIDES.map((q) => part(box, '#ff3fc0', [k * 4, 14.3 + q * 0.42, -60.3], [0, 0, q * -0.8], [1.5, 0.3, 0.2]))); }
  return [m, h];
}
function storm(r, v) {
  const m = [flat('#dcecf8', 130, -11)], h = [];
  for (const s of SIDES) for (let i = 0; i < 9; i++) {
    const x = s * (15 + r() * 12), z = -i * 13.3 - r() * 5, t = 9 + r() * r() * 26;
    m.push(part(G.tip, pick(r, ['#a9d4ee', '#8fc2e4', '#c4e4f6']), [x, t / 2 - 11.5, z], [(r() - 0.5) * 0.3, r() * 3, s * -0.16], [3 + r() * 1.6, t, 3]), part(G.tip, '#eaf7ff', [x - s * 3, -8.5, z + 3], [0, r() * 3, s * -0.4], [1.5, 7, 1.5]), part(ball, '#f4faff', [x + s * 6, -12, z - 4], [0, 0, 0], [9, 4 + r() * 5, 7]));
    if (i % 2) { m.push(part(G.cyl, '#5a4a5a', [s * 11, -7, z], [0, 0, s * 0.08], [0.22, 8, 0.22]), part(G.cone, '#5a4a5a', [s * 10.8, -2.4, z], [0, 0, 0], [0.9, 0.7, 0.9])); h.push(part(G.lowBall, '#ffb03a', [s * 10.8, -3.3, z], [0, 0, 0], 0.62)); }
  }
  if (v) m.push(part(bow, '#b4dcf2', [0, -11, -58], [0, 0.2, 0], [18, 24, 18]), ...[-1.6, -0.5, 0.7, 1.7].map((k) => part(G.tip, '#eaf7ff', [k * 5, 9.4 - Math.abs(k), -58], [Math.PI, 0, 0], [0.8, 5, 0.8])));
  return [m, h];
}
function rocks(r, v) {
  const m = [], h = [];
  for (let i = 0; i < 62; i++) { const a = r() * 6.28, d = 16 + r() * r() * 46, q = 1.2 + r() * r() * 7 * (d / 30); m.push(part(chip, pick(r, ['#4a5a58', '#5e6b60', '#39484c', '#6d6250']), [Math.cos(a) * (d + q), Math.sin(a) * (d * 0.75 + q), -r() * CHUNK], [r() * 3, r() * 3, 0], [q, q * (0.7 + r() * 0.5), q])); }
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 14 + r() * 6, z = -r() * CHUNK, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8; m.push(part(chip, '#39484c', [x, y, z], [r(), r(), 0], 1.7)); for (let k = 0; k < 3; k++) h.push(part(G.tip, k % 2 ? '#c8ff5a' : '#3affa0', [x - Math.cos(a) * 1.3 + k * 0.6 - 0.6, y - Math.sin(a) * 1.3, z + 0.6], [0, 0, a + Math.PI / 2 + (k - 1) * 0.4], [0.35, 2.6, 0.35])); }
  for (let i = 0; i < 30; i++) h.push(part(G.lowBall, '#ffffff', [(r() - 0.5) * 150, (r() < 0.5 ? -1 : 1) * (16 + r() * 40), -r() * CHUNK], [0, 0, 0], 0.16));
  if (v) { m.push(part(new THREE.TorusGeometry(15, 1.5, 7, 26, 4.9), '#8a94a8', [0, 0, -60], [0, 0, 0.6])); for (let k = 0; k < 13; k++) { const a = 0.6 + k * 0.39; h.push(part(box, k % 2 ? '#ff8a3a' : '#46f0ff', [Math.cos(a) * 14, Math.sin(a) * 14, -58.5], [0, 0, a], [0.5, 1.6, 0.4])); } }
  return [m, h];
}
function sunhall(r, v) {
  const m = [], h = [];
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 110, s = 4 + r() * 6; m.push(part(ball, pick(r, ['#d8485a', '#f0705a', '#b83460']), [x, -15 - r() * 3 + Math.abs(x) * 0.05, -r() * CHUNK], [0, 0, 0], [s * 1.5, s * 0.75, s])); }
  for (const s of SIDES) for (let i = 0; i < 6; i++) {
    const x = s * (17 + (i % 2) * 7), z = -i * 20 - 6, t = 34;
    m.push(part(G.cyl, '#ffcf5a', [x, 1, z], [0, 0, 0], [1.9, t, 1.9]), part(box, '#fff0b8', [x, -13, z], [0, 0, 0], [6, 3, 6]), part(box, '#fff0b8', [x, 17.5, z], [0, 0, 0], [6, 2, 6]), ...[-9, -1, 7].map((y) => part(new THREE.TorusGeometry(2.1, 0.4, 6, 18), '#e8952a', [x, y, z], [Math.PI / 2, 0, 0])));
    h.push(part(box, '#ff4a3a', [x - s * 2.1, 4, z + 0.2], [0, 0, 0], [0.12, 13, 2.2]), part(G.star, '#fff6c0', [x - s * 2.4, 8, z + 0.2], [0, s * -1.57, 0], 0.9), part(G.tip, '#fff2a0', [x, 21, z], [0, 0, 0], [1.4, 5, 1.4]));
  }
  for (let i = 0; i < 4; i++) h.push(part(hoop, i % 2 ? '#fff2a0' : '#ff9a3a', [0, 0, -i * 30 - 12], [0, 0, 0], [15.5, 13.5, 6]));
  for (let i = 0; i < 12; i++) for (const s of SIDES) h.push(part(chip, i % 2 ? '#ffe14a' : '#ff6a4a', [s * 10, -7, -i * 10 - 3], [0, 0, 0], 0.5));
  if (v) m.push(part(bow, '#ffcf5a', [0, 0, -66], [0, 0, 0], [21, 20, 22]), part(G.star, '#fff0b8', [0, 20, -62], [0, 0, 0], 4.4));
  return [m, h];
}

// Begleiter, die neben der Strecke mitfliegen
const bird = (a, b, beak) => [[part(G.ball, a, [0, 0, 0], [0, 0, 0], [0.9, 0.8, 1.4]), part(G.ball, a, [0, 0.55, -1.1], [0, 0, 0], 0.65), part(G.cone, beak, [0, 0.45, -1.9], [-Math.PI / 2, 0, 0], [0.2, 0.6, 0.2]), ...SIDES.flatMap((s) => [part(G.ball, b, [s * 1.7, 0.25, 0.1], [0, s * 0.3, s * 0.3], [1.5, 0.12, 0.75]), part(G.lowBall, '#1c1430', [s * 0.35, 0.75, -1.6], [0, 0, 0], 0.13)]), part(G.ball, b, [0, 0, 1.6], [0.2, 0, 0], [0.5, 0.1, 0.8])], []];
const FLYERS = {
  ray: () => [[part(G.ball, '#7a4ad8', [0, 0, 0], [0, 0, 0], [0.8, 0.35, 1.5]), ...SIDES.map((s) => part(G.ball, '#9a6af0', [s * 1.4, 0, 0.1], [0, s * 0.5, s * 0.2], [1.3, 0.12, 0.8])), part(G.cone, '#7a4ad8', [0, 0, 2.2], [Math.PI / 2, 0, 0], [0.12, 2, 0.12])], [...SIDES.map((s) => part(G.lowBall, '#ff8af0', [s * 0.4, 0.25, -1.1], [0, 0, 0], 0.16))]],
  balloon: () => [[part(G.ball, '#ff6a5a', [0, 1.6, 0], [0, 0, 0], [1.9, 2.1, 1.9]), part(new THREE.TorusGeometry(1.88, 0.2, 6, 20), '#ffd23d', [0, 1.6, 0], [Math.PI / 2, 0, 0]), part(box, '#a8683a', [0, -1.6, 0], [0, 0, 0], [0.9, 0.7, 0.9]), ...SIDES.map((s) => part(G.cyl, '#fff0d0', [s * 0.45, -0.7, 0], [0, 0, 0], [0.04, 1.4, 0.04]))], []],
  bat: () => bird('#2f7fc0', '#5ad6ff', '#ffd23d'),
  fish: () => [[part(G.ball, '#ff9a2e', [0, 0, 0], [0, 0, 0], [0.7, 1.1, 1.6]), part(G.ball, '#ffffff', [0, 0, 0.1], [0, 0, 0], [0.74, 1.0, 0.35]), part(G.cone, '#ff7a1f', [0, 0, 2], [-Math.PI / 2, 0, 0], [0.18, 1.5, 1.2]), part(G.cone, '#ff7a1f', [0, 1.2, 0.2], [0.5, 0, 0], [0.15, 1, 0.7]), ...SIDES.flatMap((s) => [part(G.lowBall, '#ffffff', [s * 0.5, 0.3, -1], [0, 0, 0], 0.27), part(G.lowBall, '#1c1430', [s * 0.65, 0.3, -1.12], [0, 0, 0], 0.16)])], []],
  spark: () => [[part(chip, '#3a2026', [0, 0, 0], [0, 0, 0], 1.2), ...[0, 1, 2, 3].map((k) => part(box, '#6a4a4a', [0, 0, 0], [0, 0, k * 0.785], [3.1, 0.35, 0.5]))], [part(new THREE.TorusGeometry(1.25, 0.16, 6, 20), '#ff8a1f'), part(G.cone, '#ffd24a', [0, 0, 1.9], [Math.PI / 2, 0, 0], [0.6, 1.8, 0.6])]],
  sweet: () => [[part(G.ball, '#ff5d8f', [0, 0, 0], [0, 0, 0], 1.1), part(new THREE.TorusGeometry(1.08, 0.18, 6, 20), '#ffffff', [0, 0, 0], [0, 0.6, 0]), ...SIDES.map((s) => part(G.cone, '#5ad6c0', [s * 1.7, 0, 0], [0, 0, s * 1.57], [0.8, 1, 0.3]))], []],
  drone: () => [[part(G.box, '#ffd21f', [0, 0, 0], [0, 0, 0], [1.6, 0.8, 2.8]), part(G.box, '#22203a', [0, 0.5, -0.2], [0, 0, 0], [1.3, 0.6, 1.5])], [...SIDES.flatMap((s) => [part(box, '#25e8ff', [s * 0.85, -0.35, 0], [0, 0, 0], [0.12, 0.12, 2.6]), part(box, '#ff3050', [s * 0.5, 0.05, 1.42], [0, 0, 0], [0.4, 0.2, 0.06])])]],
  owl: () => bird('#ffffff', '#cfe0f0', '#ffb03a'),
  probe: () => [[part(G.cyl, '#d8dce8', [0, 0, 0], [Math.PI / 2, 0, 0], [0.7, 1.6, 0.7]), ...SIDES.map((s) => part(box, '#2f5fd0', [s * 2.2, 0, 0], [0.4, 0, 0], [2.4, 0.08, 1.2])), part(G.cone, '#d8dce8', [0, 0, -1.3], [Math.PI / 2, 0, 0], [0.9, 0.7, 0.9])], [part(G.lowBall, '#ff5a3a', [0, 0.85, 0], [0, 0, 0], 0.2)]],
  phoenix: () => bird('#ffb02e', '#ff5a3a', '#fff0b8'),
};

// fog2, sky2: Farben jeder zweiten Etappe. far: Sichtweite. air: Teilchen in der Luft [Farben, Steigen, Größe, Menge]
export const LANDS = [
  { name: 'Leuchtschlucht', img: 'glide-canyon', build: canyon, flyer: 'ray', fog: '#3b1c78', fog2: '#7a2a78', sky: '#b9a2ff', ground: '#6a3ad0', sun: '#ffb0f0', sky2: '#ffc0d8', frame: '#2c2358', knob: '#ffd21f', air: [['#ff8af0', '#8af0ff'], 1, 0.16, 8] },
  { name: 'Wolkenstadt', img: 'glide-clouds', build: clouds, flyer: 'balloon', fog: '#d98aa6', fog2: '#8a7ad0', sky: '#ffe6e0', ground: '#c86a90', sun: '#ffc890', sky2: '#b8a8ff', frame: '#7a4a8a', knob: '#ffd21f', air: [['#ffffff', '#ffe0ea'], 0.4, 0.22, 8] },
  { name: 'Kristalltunnel', build: tunnel, flyer: 'bat', fog: '#0b3157', fog2: '#2a1a6a', sky: '#9fe8ff', ground: '#1c5a8a', sun: '#c8fff0', sky2: '#ffffff', frame: '#123a5c', knob: '#46f0ff', air: [['#8af6ff', '#d8b0ff'], 0, 0.14, 12] },
  { name: 'Korallenmeer', img: 'glide-reef', build: reef, flyer: 'fish', fog: '#1287a8', fog2: '#0c4f8a', sky: '#b0fff4', ground: '#1a7a90', sun: '#e8fff0', sky2: '#7ab0ff', frame: '#0c4a66', knob: '#ff8a5a', air: [['#d8fbff', '#a8f0ff'], 4, 0.24, 18] },
  { name: 'Lavaschmiede', img: 'glide-forge', build: forge, flyer: 'spark', fog: '#5a1a14', fog2: '#8a3410', sky: '#ffb08a', ground: '#c03a14', sun: '#ffa050', sky2: '#ffc080', frame: '#2a1a20', knob: '#ff8a1f', air: [['#ff8a1f', '#ffd24a'], 5, 0.18, 26] },
  { name: 'Zuckerland', img: 'glide-candy', build: candy, flyer: 'sweet', fog: '#f7b8d4', fog2: '#a8e4d4', sky: '#ffffff', ground: '#ff9ac8', sun: '#fff0c8', sky2: '#d8fff0', frame: '#5a1a4e', knob: '#5ad6c0', air: [['#ff5d8f', '#ffd21f', '#5ad6ff'], -3, 0.18, 18] },
  { name: 'Neonstadt', img: 'glide-neon', build: neon, flyer: 'drone', fog: '#1a0f3e', fog2: '#0c2a4a', sky: '#8a8aff', ground: '#4a2aa0', sun: '#d0a0ff', sky2: '#80d8ff', frame: '#1a1438', knob: '#25e8ff', air: [['#25e8ff', '#ff3fc0'], -9, 0.12, 22] },
  { name: 'Eissturm', img: 'glide-storm', build: storm, flyer: 'owl', fog: '#b4cde0', fog2: '#8aa8cc', far: 210, sky: '#f0f8ff', ground: '#8ab0d0', sun: '#e8f4ff', sky2: '#c0d0f0', frame: '#3a5a7a', knob: '#ffb03a', air: [['#ffffff'], -5, 0.3, 90] },
  { name: 'Felsenring', img: 'glide-rocks', build: rocks, flyer: 'probe', fog: '#06201e', fog2: '#1c1030', sky: '#c8ffe8', ground: '#2a6a5a', sun: '#fff0d0', sky2: '#d0b0ff', frame: '#2c3a44', knob: '#3affa0', air: [['#3affa0', '#ffffff'], 0, 0.12, 12] },
  { name: 'Sonnenpalast', img: 'glide-sun', build: sunhall, flyer: 'phoenix', fog: '#f0a050', fog2: '#d0485a', sky: '#fff4d0', ground: '#e8704a', sun: '#fff0b0', sky2: '#ffb0a0', frame: '#4a1430', knob: '#fff0b8', air: [['#fff2a0', '#ff9a3a'], 3, 0.2, 26] },
];

const keep = (g) => { g.userData.keep = true; return g; };
let made;
// Baut die Teile einer Welt und gibt die der vorigen frei
export function terrain(n) {
  if (made?.n === n) return made;
  if (made) [...made.chunks.flat(), ...made.flyer].forEach((g) => g?.dispose());
  const L = LANDS[n - 1], join = (l) => (l.length ? keep(fuse(l)) : null);
  return (made = { n, chunks: [0, 1, 0].map((v, k) => L.build(rng(n * 9 + k + 3), v).map(join)), flyer: FLYERS[L.flyer]().map(join) });
}
