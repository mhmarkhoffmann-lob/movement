// Zehn Küsten für die Möwenjagd: Himmelsbild, Wasser, Strand und was vorne steht. Dazu das Aussehen der besonderen Ziele.
import { H, KINDS, W } from './gulls-rules.js';
import { drawBeach, drawForeground, drawTarget } from './gulls-art.js';

const TAU = Math.PI * 2, INK = '#2b1712', SEA = 330, SHORE = 470;
const noise = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

// sky: Bild, horizon: sein Horizont (0 oben, 1 unten). sea: Wasser hinten und vorn, foam: Schaum, sand: Strand hinten und vorn, dune: vorderste Düne, prop: was am Rand steht.
export const SHORES = [
  { beach: true, evening: 0.12 },
  { beach: true, evening: 1 },
  { sky: 'glide-candy', horizon: 0.6, sea: ['#ff9ac8', '#ffd0e4'], foam: '#ffffff', sand: ['#fff0d0', '#ffd8a8'], dune: ['#ff8ab8', '#e86a9c', '#ffd0e4'], prop: 'lolly', cols: ['#ff5d8f', '#5fd8c4', '#ffd23d'] },
  { sky: 'snow', horizon: 0.74, sea: ['#3f8fd0', '#9ad8f5'], foam: '#ffffff', sand: ['#f4faff', '#cfe4f8'], dune: ['#e8f4ff', '#b4d2f0', '#ffffff'], prop: 'crystal', cols: ['#9ae0ff', '#d0f2ff', '#6fc0f0'] },
  { sky: 'jungle', horizon: 0.68, sea: ['#1fa08a', '#7fe0c0'], foam: '#f0fff0', sand: ['#f0d898', '#d0a860'], dune: ['#3f8a3a', '#2f6a30', '#7ac85a'], prop: 'leaf', cols: ['#4fb048', '#6fd060', '#38903c'] },
  { sky: 'glide-forge', horizon: 0.62, sea: ['#ff5a1f', '#ffc23d'], foam: '#fff0a0', sand: ['#6a4048', '#4a2c38'], dune: ['#3a2230', '#281824', '#ff7a2a'], prop: 'rock', cols: ['#5a3a48', '#ff7a1f', '#7a5060'] },
  { sky: 'cave', horizon: 0.78, sea: ['#2a3fb0', '#5fc8ff'], foam: '#c8f6ff', sand: ['#6a52b0', '#4a3590'], dune: ['#38287a', '#281c60', '#8a70e0'], prop: 'crystal', cols: ['#46e6ff', '#ff70e0', '#b08aff'], dark: true },
  { sky: 'glide-neon', horizon: 0.68, sea: ['#3a1f8a', '#c04ae0'], foam: '#ff9af0', sand: ['#3a2f7a', '#28205c'], dune: ['#1c1548', '#120d34', '#46e6ff'], prop: 'post', cols: ['#46e6ff', '#ff5ac0', '#ffd23d'] },
  { sky: 'glide-storm', horizon: 0.66, sea: ['#3a5a7a', '#8ab4cc'], foam: '#ffffff', sand: ['#b8b098', '#8a8470'], dune: ['#6a6a5c', '#4c4c44', '#a8a890'], prop: 'rock', cols: ['#7a8490', '#a8b4c0', '#5a6470'], rain: true },
  { sky: 'glide-sun', horizon: 0.66, sea: ['#e8783a', '#ffd86a'], foam: '#fff8d0', sand: ['#ffe8b0', '#f0b860'], dune: ['#c8482e', '#a03222', '#ffd23d'], prop: 'column', cols: ['#fff0c8', '#ffc83d', '#e0a02a'] },
];

const lin = (g, y0, y1, cols) => { const q = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); return q; };
const blob = (g, c, w = 5) => { g.fillStyle = c; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
const PROPS = {
  lolly: (g, x, y, s, c) => { g.lineWidth = 16 * s; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 170 * s); g.stroke(); g.lineWidth = 9 * s; g.strokeStyle = '#ffffff'; g.stroke(); g.beginPath(); g.arc(x, y - 200 * s, 62 * s, 0, TAU); blob(g, c); g.lineWidth = 9 * s; g.strokeStyle = '#ffffff'; g.beginPath(); for (let a = 0; a < 13; a += 0.3) g.lineTo(x + Math.cos(a) * a * 3.8 * s, y - 200 * s + Math.sin(a) * a * 3.8 * s); g.stroke(); },
  crystal: (g, x, y, s, c) => { for (const [dx, h, w, t] of [[-46, 130, 30, -22], [44, 150, 32, 24], [0, 220, 40, 0]]) { g.beginPath(); g.moveTo(x + (dx - w) * s, y); g.lineTo(x + (dx - w + t) * s, y - h * 0.72 * s); g.lineTo(x + (dx + t * 1.3) * s, y - h * s); g.lineTo(x + (dx + w + t) * s, y - h * 0.72 * s); g.lineTo(x + (dx + w) * s, y); g.closePath(); blob(g, c); g.fillStyle = '#ffffff66'; g.beginPath(); g.moveTo(x + (dx - w + 7) * s, y); g.lineTo(x + (dx - w + t + 6) * s, y - h * 0.7 * s); g.lineTo(x + (dx + t) * s, y - h * 0.9 * s); g.lineTo(x + (dx - 4) * s, y); g.fill(); } },
  leaf: (g, x, y, s, c) => { for (let k = -2; k <= 2; k++) { const a = k * 0.5, ex = x + Math.sin(a) * 210 * s, ey = y - Math.cos(a) * 210 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a - 0.4) * 150 * s, y - Math.cos(a - 0.4) * 150 * s, ex, ey); g.quadraticCurveTo(x + Math.sin(a + 0.4) * 150 * s, y - Math.cos(a + 0.4) * 150 * s, x, y); blob(g, c); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); } },
  rock: (g, x, y, s, c) => { g.beginPath(); g.moveTo(x - 110 * s, y); g.lineTo(x - 80 * s, y - 90 * s); g.lineTo(x - 20 * s, y - 150 * s); g.lineTo(x + 46 * s, y - 120 * s); g.lineTo(x + 104 * s, y); g.closePath(); blob(g, c); g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(x - 80 * s, y - 88 * s); g.lineTo(x - 20 * s, y - 146 * s); g.lineTo(x - 4 * s, y - 70 * s); g.fill(); },
  post: (g, x, y, s, c) => { g.beginPath(); g.rect(x - 14 * s, y - 230 * s, 28 * s, 230 * s); blob(g, '#2a2060'); g.save(); g.shadowColor = c; g.shadowBlur = 40; for (const [dy, r] of [[250, 40], [150, 20], [90, 20]]) { g.beginPath(); g.arc(x, y - dy * s, r * s, 0, TAU); g.fillStyle = c; g.fill(); } g.restore(); },
  column: (g, x, y, s, c) => { g.beginPath(); g.rect(x - 34 * s, y - 210 * s, 68 * s, 210 * s); blob(g, '#fff0c8'); g.lineWidth = 3; g.strokeStyle = '#d8a850'; for (const d of [-14, 0, 14]) { g.beginPath(); g.moveTo(x + d * s, y - 200 * s); g.lineTo(x + d * s, y); g.stroke(); } g.beginPath(); g.rect(x - 50 * s, y - 236 * s, 100 * s, 30 * s); blob(g, c); },
};
const pics = {}, painted = {};
function picture(name) { if (!pics[name]) { const m = (pics[name] = new Image()); m.src = `assets/sky-${name}.jpg`; } return pics[name]; }
export const loadShore = (n) => { const q = SHORES[n - 1]; if (q.sky) picture(q.sky); };
function layers(n) {
  const q = SHORES[n - 1], pic = picture(q.sky); if (!pic.complete || !pic.naturalWidth) return null; if (painted[n]) return painted[n];
  const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return [c, g]; }, [back, g] = make(), [front, f] = make();
  const s = Math.max(W / pic.naturalWidth, SEA / (pic.naturalHeight * q.horizon)), w = pic.naturalWidth * s; g.drawImage(pic, (W - w) / 2, SEA - pic.naturalHeight * s * q.horizon, w, pic.naturalHeight * s);
  g.fillStyle = lin(g, SEA, SHORE + 20, q.sea); g.fillRect(0, SEA, W, SHORE - SEA + 40);
  g.fillStyle = q.foam; for (let i = 0; i < 46; i++) { const k = noise(i + 9), y = SEA + 8 + k * 120; g.globalAlpha = 0.25 + k * 0.4; g.beginPath(); g.ellipse(noise(i) * W, y, 14 + k * 50, 1 + k * 2.4, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
  const shore = (y) => { g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(300, y - 34, 560, y + 30, 860, y - 4); g.bezierCurveTo(1120, y - 32, 1360, y + 24, W + 10, y - 10); g.lineTo(W + 10, H); g.lineTo(-10, H); g.closePath(); };
  shore(SHORE - 14); g.fillStyle = q.foam; g.fill(); shore(SHORE); g.fillStyle = lin(g, SHORE, H, q.sand); g.fill();
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.16; g.fillStyle = i % 2 ? '#ffffff' : INK; g.beginPath(); g.ellipse(noise(i + 50) * W, SHORE + 24 + noise(i + 150) * 330, 5 + noise(i) * 16, 2.4, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
  [[70, 560, 0.42], [1530, 575, 0.5], [420, 520, 0.26], [1240, 516, 0.24]].forEach(([x, y, k], i) => PROPS[q.prop](g, x, y, k, q.cols[i % 3]));
  [[90, 880, 1], [1500, 890, 1.05], [250, 905, 0.62], [1350, 910, 0.66]].forEach(([x, y, k], i) => PROPS[q.prop](f, x, y, k, q.cols[(i + 1) % 3]));
  const dune = (y) => { f.beginPath(); f.moveTo(-10, y); f.bezierCurveTo(200, y - 46, 400, y - 50, 800, y + 10); f.bezierCurveTo(1100, y + 52, 1300, y + 42, W + 10, y - 20); f.lineTo(W + 10, H + 10); f.lineTo(-10, H + 10); f.closePath(); };
  dune(812); f.fillStyle = q.dune[0]; f.fill(); f.lineWidth = 5; f.strokeStyle = INK; f.stroke(); dune(850); f.fillStyle = q.dune[1]; f.fill(); f.lineWidth = 4; f.strokeStyle = q.dune[2]; f.beginPath(); f.moveTo(20, 812); f.bezierCurveTo(200, 778, 420, 776, 760, 822); f.stroke();
  return (painted[n] = [back, front]);
}
export function drawShore(g, n, t) {
  const q = SHORES[n - 1]; if (q.beach) return drawBeach(g, t * 1000);
  const l = layers(n); if (!l) { g.fillStyle = q.sand[0]; g.fillRect(0, 0, W, H); return; } g.drawImage(l[0], 0, 0);
  g.fillStyle = q.foam; for (let i = 0; i < 20; i++) { const a = Math.sin(t * 1.7 + i * 2.1); if (a <= 0) continue; const k = noise(i + 30); g.globalAlpha = a * 0.8; g.beginPath(); g.ellipse(noise(i) * W, SEA + 10 + k * 116, 8 + k * 16, 1.6 + k * 1.6, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
export function drawFront(g, n) { if (SHORES[n - 1].beach) return drawForeground(g); const l = layers(n); if (l) g.drawImage(l[1], 0, 0); }

// Wetter und Dunkelheit liegen über allem. lights: Stellen, die hell bleiben. wind: von -1 bis 1
let night;
export function drawMood(g, n, t, lights, wind) {
  const q = SHORES[n - 1];
  if (q.rain) { g.save(); g.strokeStyle = '#e8f4ff'; g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); for (let i = 0; i < 90; i++) { const y = (noise(i) * H + t * (900 + (i % 5) * 120)) % (H + 80) - 40, x = ((noise(i + 200) * W + wind * y * 0.7 + t * wind * 90) % W + W) % W; g.moveTo(x, y); g.lineTo(x + wind * 26, y + 34); } g.stroke(); g.restore(); }
  if (q.dark) {
    if (!night) { night = document.createElement('canvas'); night.width = W / 4; night.height = H / 4; } const c = night.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W / 4, H / 4); c.fillStyle = 'rgba(12,6,44,0.84)'; c.fillRect(0, 0, W / 4, H / 4); c.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lights) { const h = c.createRadialGradient(x / 4, y / 4, r / 9, x / 4, y / 4, r / 4); h.addColorStop(0, '#000'); h.addColorStop(0.6, '#000c'); h.addColorStop(1, '#0000'); c.fillStyle = h; c.fillRect((x - r) / 4, (y - r) / 4, r / 2, r / 2); } g.drawImage(night, 0, 0, W, H);
  }
}

// Besondere Ziele: Helm, Dieb, Knallkugel und Geistermöwe
export function drawPrey(g, t, now) {
  if (t.kind === 'bomb') {
    const p = 1 + Math.sin(t.age / 110) * 0.06, r = KINDS.bomb.r * t.size * p; if (t.dazed >= 0) return; g.save(); g.translate(t.x, t.y); g.rotate(Math.sin(t.age / 400) * 0.25); g.beginPath(); g.arc(0, 0, r, 0, TAU); blob(g, '#7b3fe0', 6); g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.28, r * 0.18, -0.6, 0, TAU); g.fill();
    g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - TAU / 4, q = (k % 2 ? 0.26 : 0.58) * r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q + r * 0.05); } g.closePath(); blob(g, '#ffd23d', 4); g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.3, -r * 1.5, r * 0.55, -r * 1.35); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = Math.sin(now * 30) > 0 ? '#ffffff' : '#ffb02e'; g.beginPath(); g.arc(r * 0.55, -r * 1.35, 12, 0, TAU); g.fill(); g.restore(); return;
  }
  g.save(); if (t.ghost && t.dazed < 0) g.globalAlpha = 0.16 + 0.84 * Math.max(0, Math.sin(t.age / 420 + t.id)) ** 0.6;
  drawTarget(g, t.kind === 'thief' ? { ...t, kind: 'near', vx: t.vx || 1, dazed: t.dazed, size: t.size * 0.86 } : t);
  if (t.dazed < 0 && (t.helm || t.kind === 'thief')) { // Helm oder Räubermaske auf dem Kopf, er liegt in Flugrichtung vorn
    const k = t.size * { near: 0.7, mid: 0.48, far: 0.26, thief: 0.6 }[t.kind]; g.translate(t.x, t.y); g.scale((t.vx < 0 ? -1 : 1) * k, k); g.translate(78, -56); g.lineWidth = 6; g.strokeStyle = INK;
    if (t.helm) { g.beginPath(); g.arc(0, 2, 47, Math.PI, TAU); g.quadraticCurveTo(54, 14, 40, 12); g.lineTo(-44, 12); g.closePath(); blob(g, '#ff4d5e', 6); g.fillStyle = '#ffffff'; g.beginPath(); g.rect(-9, -44, 18, 54); g.fill(); g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse(-24, -20, 8, 14, 0.5, 0, TAU); g.fill(); }
    else { g.beginPath(); g.ellipse(6, 0, 44, 17, 0.05, 0, TAU); blob(g, '#1c1430', 4); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(18, 0, 10, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#1c1430'; g.beginPath(); g.arc(21, 0, 4, 0, TAU); g.fill(); }
  }
  g.restore();
}
