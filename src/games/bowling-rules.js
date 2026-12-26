// Bahn, Lenkung und Verteilung der Sterne, ohne three.js und damit prüfbar
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const W = 3.2, LEN = 66, R = 0.25;
export const STARS = 8, BLOCKS = 12, HOLES = 3, ROUNDS = 5, EDGE = W / 2 - R - 0.05;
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

// Pinguin-Physik: Wer angestoßen wird, fliegt vom Anstoß weg. from: Kugel oder fliegender Pinguin, rest: alle, die noch stehen.
// Seitlich getroffen fliegt er quer hinüber. Steht dort noch einer, geht der Flug zu ihm hin, so räumt ein guter Wurf auch die ab, die weit auseinander stehen.
export const G = 13;
export function kick(hit, from, rest = [], power = 1, random = Math.random) {
  const dx = hit.x - from.x, side = clamp(dx / 0.42, -1, 1), front = Math.sqrt(1 - side * side);
  let x = side * 6.5, z = -(2.5 + 6 * front), y = 2.4 + random() * 1.6, to = null;
  if (Math.abs(side) > 0.2) for (const q of rest) if (q !== hit && (q.x - hit.x) * side > 0.3 * Math.abs(side) && (!to || far(q, hit) < far(to, hit))) to = q;
  if (to) { const l = far(to, hit), v = 8.5, k = 0.85; x = mix(x, ((to.x - hit.x) / l) * v, k); z = mix(z, ((to.z - hit.z) / l) * v, k); y = Math.min(3.2, (G * l) / v / 2); } // gerade hoch genug, um dort anzukommen
  return { x: x * power, y: y * (to ? 1 : power), z: z * power, to };
}
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mix = (a, b, k) => a + (b - a) * k;
// Schanze: Höhe der Kugel, so viele Meter hinter der Schanze
export const JUMP = 5.2;
export const arc = (d, pace = 12) => Math.max(0, (JUMP * d) / pace - (G / 2) * (d / pace) ** 2);

// goal: Punkte für einen Stern. forms: Aufstellungen der Pinguine, reihum je Runde. pace: Tempo der rutschenden Pinguine.
// wide, wave: wie weit und wie eng die Sternenlinie schwingt. blocks: Schneemänner, move: so weit wandern sie, walls: Mauern mit Lücke.
// holes: Strudel, die die Kugel anziehen. flow: so stark schiebt die Strömung. ring: Feuerring. kings: so viele Könige in der letzten Runde.
// pads: Felder zum Drüberrollen (ramp Schanze, boost Turbo, big Riesenkugel, tramp Trampolin vor den Pinguinen), sway: so weit wandert das Trampolin. flip: Flipper-Banden, barrel: Knallfass.
export const STAGES = [
  { name: 'Polarlicht', goal: 60, forms: ['classic'], pace: 0, wide: 0.55, wave: 0.09, blocks: 1 },
  { name: 'Winterwald', goal: 70, new: ['ball2', 'Neu: Roll durch den Feuerring, dann schmelzen Schneemänner'], forms: ['classic', 'wedge'], pace: 0, wide: 0.65, wave: 0.1, blocks: 3, ring: true },
  { name: 'Zuckerbahn', goal: 80, new: ['throw', 'Neu: Zwei Gruppen! Triff einen von außen, dann fliegt er hinüber'], forms: ['gap', 'wedge', 'gap'], pace: 0, wide: 0.72, wave: 0.105, blocks: 4, ring: true },
  { name: 'Kristallhöhle', goal: 90, new: ['steer', 'Neu: Schanze! Spring über die Schneemänner'], forms: ['wedge', 'gap', 'classic'], pace: 0, wide: 0.78, wave: 0.11, blocks: 5, move: 0.5, ring: true, pads: ['ramp'] },
  { name: 'Dschungelbahn', goal: 96, new: ['ball2', 'Neu: Turbofeld! Und Pinguine rutschen als Zug'], forms: ['train', 'wedge', 'train'], pace: 1, wide: 0.82, wave: 0.115, blocks: 5, move: 0.3, ring: true, pads: ['ramp', 'boost'] },
  { name: 'Korallenriff', goal: 100, new: ['steer', 'Neu: Trampolin! Spring mitten in die Pinguine'], forms: ['gap', 'train', 'classic'], pace: 1.05, wide: 0.86, wave: 0.12, blocks: 5, flow: 0.55, ring: true, pads: ['ramp', 'tramp'] },
  { name: 'Weltraumbahn', goal: 104, new: ['steer', 'Neu: Riesenkugel! Aber Vorsicht, Strudel'], forms: ['train', 'gap', 'wedge'], pace: 1.15, wide: 0.9, wave: 0.125, blocks: 4, holes: 2, ring: true, pads: ['big', 'tramp'] },
  { name: 'Neonstadt', goal: 108, new: ['steer', 'Neu: Flipper-Banden! Und Mauern mit Lücke'], forms: ['gap', 'train', 'wedge'], pace: 1.25, wide: 0.94, wave: 0.13, blocks: 3, walls: 2, ring: true, pads: ['boost', 'tramp'], sway: 0.6, flip: true },
  { name: 'Lavaschmiede', goal: 114, new: ['ball2', 'Neu: Knallfass! Triff es, dann fliegen alle'], forms: ['snake', 'train', 'snake'], pace: 1.35, wide: 0.98, wave: 0.135, blocks: 5, move: 0.5, walls: 1, holes: 1, ring: true, pads: ['ramp', 'big'], barrel: true },
  { name: 'Sonnenpalast', goal: 120, new: ['throw', 'Finale: Alles auf einmal und drei Könige!'], forms: ['snake', 'gap', 'train'], pace: 1.5, wide: 1.05, wave: 0.14, blocks: 4, move: 0.6, walls: 1, holes: 2, flow: 0.35, ring: true, kings: 3, pads: ['ramp', 'big', 'tramp'], sway: 0.8, flip: true, barrel: true },
];

// Verteilt alles auf der Bahn: Sterne auf einer geschwungenen Linie, der Rest daneben. Mauern haben ihre Lücke genau auf der Linie.
export function layout(level, random = Math.random) {
  const { wide, wave, blocks: n, move = 0, walls = 0, holes: deep = 0, pads: fields = [], sway = 0 } = STAGES[level - 1], start = random() * 6.28, path = (d) => Math.sin(d * wave + start) * wide;
  const from = 13, to = LEN - 13, step = (to - from) / (STARS - 1), stars = [], blocks = [], holes = [], beside = (d) => { const x = path(d); return clamp(x + (x > 0 ? -1 : 1) * (1.0 + random() * 0.5), -1.25, 1.25); };
  for (let i = 0; i < STARS; i++) { const d = from + step * i; stars.push([path(d), d]); }
  // Mauern und Strudel stehen zwischen zwei Sternen, jeder in einem eigenen Abschnitt
  const free = [1, 3, 5, 2, 4], spot = () => from + step * (free.shift() + 0.5), taken = [];
  for (let i = 0; i < walls; i++) { const d = spot(); taken.push(d); for (const x of [-1.3, -0.65, 0, 0.65, 1.3]) if (Math.abs(x - path(d)) > 0.72) blocks.push([x, d, 0]); }
  for (let i = 0; i < deep; i++) { const d = spot(); taken.push(d); holes.push([beside(d), d]); }
  const pads = fields.map((kind) => { if (kind === 'tramp') return [kind, (random() - 0.5) * (sway ? 0.4 : 1.3), LEN - 11.5, sway]; const d = spot(); taken.push(d); return [kind, path(d), d]; });
  // Hinter der Schanze steht eine Reihe Schneemänner zum Überspringen, die Sterne dort hängen in der Luft
  const ramp = pads.find((q) => q[0] === 'ramp'); if (ramp) { const d = ramp[2] + 3.6; taken.push(d); for (const x of [-0.6, 0, 0.6]) blocks.push([clamp(path(d) + x, -1.3, 1.3), d, 0]); for (const q of stars) if (q[1] > ramp[2] + 0.5) q.push(arc(q[1] - ramp[2])); }
  for (let i = 0; i < n && blocks.length < BLOCKS; i++) { const d = from + 5 + ((to - from - 5) * (i + random() * 0.5)) / n; if (!taken.some((q) => Math.abs(q - d) < 2)) blocks.push([beside(d), d, move]); }
  return { stars, blocks, holes, pads };
}
