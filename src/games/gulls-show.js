// Abendstimmung und Endgegner der Möwenjagd. Die Sonne geht während der Runde unter, am Schluss leuchten Sterne, Mond und Leuchtturm.
import { H, W } from './gulls-rules.js';
import { drawTarget } from './gulls-art.js';

const TAU = Math.PI * 2, INK = '#2b1712', HORIZON = 330;
const spot = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const STARS = Array.from({ length: 70 }, (_, i) => [((Math.sin(i * 12.9898) * 43758.5) % 1 + 1) % 1 * W, ((Math.sin(i * 78.233) * 12543.1) % 1 + 1) % 1 * 290, 1 + (i % 3) * 0.9, i * 1.7]);

// Hinter den Zielen: k läuft von 0 (Sonnenuntergang) bis 1 (Nacht)
export function drawEvening(g, k, t) {
  g.save();
  // Sonnenstrahlen drehen sich langsam und verblassen zur Nacht
  const sx = 1050, sy = 270; g.globalCompositeOperation = 'lighter'; g.translate(sx, sy); g.rotate(t * 0.03);
  for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); const q = g.createLinearGradient(0, 0, 720, 0); q.addColorStop(0, '#ffd98a'); q.addColorStop(1, '#ffd98a00'); g.fillStyle = q; g.globalAlpha = 0.13 * (1 - k); g.beginPath(); g.moveTo(40, -8); g.lineTo(720, -70); g.lineTo(720, 70); g.lineTo(40, 8); g.fill(); }
  g.restore();
  if (k < 0.02) return;
  g.save(); g.globalCompositeOperation = 'multiply'; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2c2f7e'); q.addColorStop(0.36, '#8a5aa8'); q.addColorStop(0.55, '#5a5fa8'); q.addColorStop(1, '#7a6a9a'); g.globalAlpha = k * 0.92; g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff6d8';
  for (const [x, y, r, p] of STARS) { g.globalAlpha = Math.max(0, k * 1.5 - 0.5) * (0.55 + 0.45 * Math.sin(t * 2 + p)); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // Mond und seine Lichtstraße auf dem Wasser
  const my = 330 - k * 215, a = Math.max(0, k * 1.6 - 0.6); spot(g, 620, my, 210, '#cfd8ff', a * 0.6); g.globalAlpha = a; g.fillStyle = '#f4f0e0'; g.beginPath(); g.arc(620, my, 46, 0, TAU); g.fill();
  for (let i = 0; i < 9; i++) { g.globalAlpha = a * 0.35; g.fillRect(620 - 26 - i * 5 + Math.sin(t * 2 + i) * 9, HORIZON + 10 + i * 13, 52 + i * 10, 4); }
  // Lichtkegel des Leuchtturms
  const w = Math.sin(t * 0.6) * 0.55 - 0.12; g.save(); g.translate(150, 154); g.rotate(w); const b = g.createLinearGradient(0, 0, 1250, 0); b.addColorStop(0, '#fff3b0'); b.addColorStop(1, '#fff3b000'); g.fillStyle = b; g.globalAlpha = k * 0.34; g.beginPath(); g.moveTo(0, -5); g.lineTo(1250, -110); g.lineTo(1250, 110); g.lineTo(0, 5); g.fill(); g.restore(); spot(g, 150, 154, 90, '#fff3b0', k * 0.9);
  g.restore();
}
// Vor dem Strand: Lichterkette, die in der Dämmerung angeht
export function drawLights(g, k, t) {
  if (k < 0.15) return; const on = Math.min(1, (k - 0.15) * 3); g.save(); g.globalAlpha = on; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 150);
  g.quadraticCurveTo(W * 0.25, 255, W * 0.5, 165); g.quadraticCurveTo(W * 0.75, 255, W + 10, 150); g.stroke(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) { const h = i < 11 ? 0 : 1, u = ((i % 11) + 0.5) / 11, a = h ? W * 0.5 : -10, c = h ? W * 0.75 : W * 0.25, e = h ? W + 10 : W * 0.5, y0 = h ? 165 : 150, y1 = h ? 150 : 165, m = (p, q, r) => (1 - u) ** 2 * p + 2 * u * (1 - u) * q + u * u * r, x = m(a, c, e), y = m(y0, 255, y1) + 10, col = ['#ffcf4a', '#ff7ab0', '#7ae0ff'][i % 3]; spot(g, x, y, 42, col, on * (0.6 + 0.2 * Math.sin(t * 3 + i))); g.globalAlpha = on; g.fillStyle = col; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
  g.restore();
}
export function drawGlow(g, x, y, p, c, r = 190) { if (p >= 1) return; g.save(); g.globalCompositeOperation = 'lighter'; spot(g, x, y, r * (0.6 + p * 0.6), c, (1 - p) ** 2 * 0.85); g.globalAlpha = (1 - p) * 0.9; g.strokeStyle = c; g.lineWidth = 12 * (1 - p) + 1; g.beginPath(); g.arc(x, y, r * 0.75 * (1 - (1 - p) ** 3), 0, TAU); g.stroke(); g.restore(); }

export const BIG = { r: 185, size: 2.7, name: 'Kapitän Krächz' };
// Eine riesige Möwe mit Kapitänsmütze. hp sinkt mit jedem Treffer, down zählt nach dem Sieg hoch.
export function newBig(hp) { return { x: -260, y: 330, vx: 230, hp, max: hp, t: 0, hurt: 0, down: -1 }; }
export function moveBig(b, dt) {
  b.t += dt; b.hurt = Math.max(0, b.hurt - dt); if (b.down >= 0) { b.down += dt; b.y -= dt * 420; b.x += b.vx * dt * 2; return; }
  b.x += b.vx * dt; if ((b.x > W - 260 && b.vx > 0) || (b.x < 260 && b.vx < 0)) b.vx *= -1; b.y = 340 + Math.sin(b.t * 1.6) * 90;
}
export function drawBig(g, b) {
  g.save(); const j = b.hurt > 0 ? Math.sin(b.t * 70) * 14 * (b.hurt / 0.3) : 0; g.translate(j, 0);
  drawTarget(g, { id: -1, kind: 'near', x: b.x, y: b.y, vx: b.vx, vy: 0, age: b.t * 650, dazed: b.down >= 0 ? b.down * 1000 : -1, size: BIG.size, amp: 0, baseY: b.y, turnAt: 0 });
  // Mütze auf dem Kopf (Kopf liegt in Flugrichtung vorn)
  g.translate(b.x, b.y); g.scale(Math.sign(b.vx) * BIG.size * 0.7, BIG.size * 0.7); g.translate(84, -66); g.rotate(-0.1); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4;
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-32, 0); g.bezierCurveTo(-48, -38, 48, -38, 32, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#24386e'; g.beginPath(); g.rect(-31, -4, 62, 13); g.fill(); g.stroke(); g.fillStyle = '#111a3a'; g.beginPath(); g.ellipse(24, 11, 24, 6, 0.1, 0, TAU); g.fill(); g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(4, -11, 8, 0, TAU); g.fill(); g.stroke();
  g.restore();
}
