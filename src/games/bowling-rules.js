// Bahn, Lenkung und Verteilung der Sterne, ohne three.js und damit prüfbar
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const W = 3.2, LEN = 66, R = 0.25;
export const STARS = 8, BLOCKS = 9, EDGE = W / 2 - R - 0.05;
// Lenken: Der gehobene Arm zeigt, wohin die Kugel soll. Sind beide Arme oben, zählt ihre Mitte. Schritte zur Seite helfen mit.
export function steering(m) {
  const up = [['l', -0.25], ['r', 0.25]].map(([s, rest]) => [m.hand[s].rel, rest]).filter(([h]) => h.y < 0.55);
  const arm = up.length ? up.reduce((a, [h, rest]) => a + h.x - rest, 0) / up.length : 0, all = arm / 0.75 + m.offset * 0.5;
  return clamp(Math.sign(all) * Math.max(0, Math.abs(all) - 0.12) * 1.15, -1, 1);
}
// Sterne liegen auf einer geschwungenen Linie, Eisblöcke daneben. Je Level mehr Kurven und mehr Blöcke.
export function layout(level, random = Math.random) {
  const wide = Math.min(1.05, 0.55 + level * 0.1), wave = Math.min(0.17, 0.09 + level * 0.012), start = random() * 6.28, path = (d) => Math.sin(d * wave + start) * wide;
  const from = 13, to = LEN - 13, stars = [], blocks = [], n = Math.min(BLOCKS, 1 + level);
  for (let i = 0; i < STARS; i++) { const d = from + ((to - from) * i) / (STARS - 1); stars.push([path(d), d]); }
  for (let i = 0; i < n; i++) { const d = from + 5 + ((to - from - 5) * (i + random() * 0.5)) / n, x = path(d); blocks.push([clamp(x + (x > 0 ? -1 : 1) * (1.0 + random() * 0.5), -1.25, 1.25), d]); }
  return { stars, blocks };
}
