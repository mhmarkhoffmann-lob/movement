// Bahn, Lenkung und Verteilung der Sterne, ohne three.js und damit prüfbar
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const W = 3.2, LEN = 66, R = 0.25;
export const STARS = 8, BLOCKS = 9, EDGE = W / 2 - R - 0.05;
// Lenken: Liefert die Stelle auf der Bahn, zu der die Kugel soll, von -1 (linker Rand) bis 1 (rechter Rand).
// Es zählt alles, was ein Kind dafür macht: Arm zur Seite zeigen, beide Arme schwenken, sich lehnen oder einen Schritt gehen.
export function steering(m) {
  let sum = 0, all = 0;
  for (const [s, rest] of [['l', -0.25], ['r', 0.25]]) { const h = m.hand[s].rel, d = h.x - rest, k = clamp(Math.max((0.8 - h.y) / 0.25, (Math.abs(d) - 0.3) / 0.25), 0, 1); sum += d * k; all += k; }
  const go = sum / Math.max(1, all) / 0.55 + m.offset * 1.2 + (m.tilt || 0) * 1.5;
  return clamp(Math.sign(go) * Math.max(0, Math.abs(go) - 0.1) * 1.15, -1, 1);
}
// Seitliches Tempo, mit dem die Kugel zu ihrer Stelle rollt
export const drift = (x, goal) => clamp((goal - x) * 6, -4.5, 4.5);
// Sterne liegen auf einer geschwungenen Linie, Eisblöcke daneben. Je Level mehr Kurven und mehr Blöcke.
export function layout(level, random = Math.random) {
  const wide = Math.min(1.05, 0.55 + level * 0.1), wave = Math.min(0.17, 0.09 + level * 0.012), start = random() * 6.28, path = (d) => Math.sin(d * wave + start) * wide;
  const from = 13, to = LEN - 13, stars = [], blocks = [], n = Math.min(BLOCKS, 1 + level);
  for (let i = 0; i < STARS; i++) { const d = from + ((to - from) * i) / (STARS - 1); stars.push([path(d), d]); }
  for (let i = 0; i < n; i++) { const d = from + 5 + ((to - from - 5) * (i + random() * 0.5)) / n, x = path(d); blocks.push([clamp(x + (x > 0 ? -1 : 1) * (1.0 + random() * 0.5), -1.25, 1.25), d]); }
  return { stars, blocks };
}
