// Bahn, Lenkung und Verteilung der Sterne, ohne three.js und damit prüfbar
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const W = 3.2, LEN = 66, R = 0.25;
export const STARS = 8, BLOCKS = 18, HOLES = 3, ROUNDS = 5, EDGE = W / 2 - R - 0.05;
// Ab Level 25 wird die Bahn mit jedem Level 8 Zentimeter breiter, bis 5,28 Meter. Hinten stehen immer mehr Pinguine, bis 22. Dafür gibt es drei Würfe je Runde und vier Runden.
export const BROAD = 25;
export const widthOf = (n) => W + Math.max(0, n - BROAD + 1) * 0.08;
export const edgeOf = (w) => w / 2 - R - 0.05;
export const pinsOf = (n) => 10 + Math.ceil(Math.max(0, n - BROAD + 1) * 0.46);
// So viele Pinguine stecken ab BROAD im Eisblock: Der erste Treffer sprengt nur das Eis, umfallen können sie erst beim nächsten Wurf
export const icedOf = (n) => (n < BROAD ? 0 : 2 + Math.ceil((n - BROAD + 1) * 0.27));
// Lenken: Liefert die Stelle auf der Bahn, zu der die Kugel soll, von -1 (linker Rand) bis 1 (rechter Rand).
// Es zählt alles, was ein Kind dafür macht: Arm zur Seite zeigen, beide Arme schwenken, sich lehnen oder einen Schritt gehen.
export function steering(m) {
  let sum = 0, all = 0;
  for (const [s, rest] of [['l', -0.25], ['r', 0.25]]) { const h = m.hand[s].rel, d = h.x - rest, k = clamp(Math.max((0.8 - h.y) / 0.25, (Math.abs(d) - 0.3) / 0.25), 0, 1); sum += d * k; all += k; }
  const go = sum / Math.max(1, all) / 0.55 + m.offset * 1.2 + (m.tilt || 0) * 1.5;
  return clamp(Math.sign(go) * Math.max(0, Math.abs(go) - 0.1) * 1.15, -1, 1);
}
// Seitliches Tempo, mit dem die Kugel zu ihrer Stelle rollt
export const drift = (x, goal, most = 4.5) => clamp((goal - x) * 6, -most, most);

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

// Sterne ab Level 11: Ziel, das 1,25-Fache, das 1,5-Fache. Davor wie überall in stages.js.
export const NEAR = [1, 1.25, 1.5];
// goal: Punkte für einen Stern. forms: Aufstellungen der Pinguine, reihum je Runde. pace: Tempo der rutschenden Pinguine.
// wide, wave: wie weit und wie eng die Sternenlinie schwingt. blocks: Schneemänner, move: so weit wandern sie, walls: Mauern mit Lücke.
// holes: Strudel, die die Kugel anziehen. flow: so stark schiebt die Strömung. ring: Feuerring. kings: so viele Könige in der letzten Runde.
// pads: Felder zum Drüberrollen (ramp Schanze, boost Turbo, big Riesenkugel, tramp Trampolin vor den Pinguinen), sway: so weit wandert das Trampolin. flip: Flipper-Banden, barrel: Knallfass.
// Ab Level 11 außerdem: pads loop Looping, twist Doppel-Looping, tnt Kiste in einer Mauer, triple Dreierkugel, magnet, warp Portal. targets: fahrende Zielscheiben, hammers: Pendel,
// grow: Kugel wächst mit jedem Stern, mines: TNT zwischen den Pinguinen, giant: Größe des Königs in der letzten Runde.
// Ab Level 31: pads laser, gold (Sterne doppelt), jet Raketenkugel, freeze Eisblitz, coaster Achterbahn, bolt Blitzkugel, cannon Kanone, seek Zielraketen, shield Schutzblase.
// things: gate Schiebetor, spin Drehkreuz, tower Eisturm zum Umrollen, whirl Wirbelwind. Davon ist das erste bei jedem Wurf dabei.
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
  { name: 'Sonnenpalast', goal: 120, new: ['throw', 'Königsprüfung: Alles auf einmal und drei Könige!'], forms: ['snake', 'gap', 'train'], pace: 1.5, wide: 1.05, wave: 0.14, blocks: 4, move: 0.6, walls: 1, holes: 2, flow: 0.35, ring: true, kings: 3, pads: ['ramp', 'big', 'tramp'], sway: 0.8, flip: true, barrel: true },
  // Die Ziele richten sich danach, wie viel auf der Bahn zu holen ist: Von Level zu Level braucht man einen größeren Teil davon (62 bis 74 Prozent von dem, was ein ungeübtes Kind in der Simulation schafft).
  // Ab hier wird jeder Wurf neu gemischt: Das erste Feld ist immer dabei, vom Rest so viel, wie auf die Bahn passt.
  { name: 'Wolkenschloss', goal: 160, new: ['steer', 'Neu: Looping! Roll genau in die Mitte'], forms: ['classic', 'gap', 'train'], pace: 1.1, wide: 0.7, wave: 0.1, blocks: 3, ring: true, pads: ['loop', 'boost', 'tramp'] },
  { name: 'Blumenwiese', goal: 175, new: ['ball2', 'Neu: Zielscheiben fahren über die Bahn. Roll sie um!'], forms: ['wedge', 'train', 'gap'], pace: 1.1, wide: 0.75, wave: 0.105, blocks: 3, ring: true, targets: 3, pads: ['ramp', 'loop'] },
  { name: 'Zirkusarena', goal: 195, new: ['steer', 'Neu: TNT sprengt die Mauer. Ziel auf die rote Kiste!'], forms: ['classic', 'train', 'wedge'], pace: 1.15, wide: 0.78, wave: 0.11, blocks: 2, ring: true, targets: 1, pads: ['tnt', 'boost', 'tnt'], mines: 1 },
  { name: 'Sturmgipfel', goal: 150, new: ['ball2', 'Neu: Schneeball! Er wächst mit jedem Stern'], forms: ['gap', 'classic', 'train'], pace: 1.15, wide: 0.82, wave: 0.115, blocks: 6, move: 0.4, ring: true, grow: true, pads: ['ramp', 'boost'] },
  { name: 'Zauberlabor', goal: 195, new: ['throw', 'Neu: Pinguin-Karussell mit TNT in der Mitte'], forms: ['wheel', 'classic', 'wheel'], pace: 1, wide: 0.82, wave: 0.115, blocks: 3, ring: true, mines: 1, pads: ['loop', 'tnt', 'big'] },
  { name: 'Mondschlucht', goal: 160, new: ['ball2', 'Neu: Dreierkugel! Aus einer werden drei'], forms: ['gap', 'train', 'wheel'], pace: 1.2, wide: 0.85, wave: 0.12, blocks: 4, move: 0.4, holes: 1, ring: true, pads: ['triple', 'loop', 'boost'] },
  { name: 'Ballonfest', goal: 170, new: ['steer', 'Neu: Magnet! Er holt alle Sterne zu dir'], forms: ['classic', 'wheel', 'gap'], pace: 1.2, wide: 1.05, wave: 0.15, blocks: 3, ring: true, targets: 3, pads: ['magnet', 'ramp', 'tramp', 'triple'], sway: 0.5 },
  { name: 'Asteroidenfeld', goal: 170, new: ['steer', 'Neu: Portal! Rein und weiter vorne wieder raus'], forms: ['train', 'wheel', 'snake'], pace: 1.25, wide: 0.9, wave: 0.125, blocks: 4, holes: 1, ring: true, pads: ['warp', 'loop', 'triple'], barrel: true },
  { name: 'Vulkanland', goal: 180, new: ['steer', 'Neu: Pendel! Schlüpf vorbei, wenn es zur Seite schwingt'], forms: ['snake', 'gap', 'wheel'], pace: 1.3, wide: 0.9, wave: 0.125, blocks: 3, ring: true, hammers: 2, mines: 1, pads: ['tnt', 'big', 'boost'] },
  { name: 'Riesennacht', goal: 220, new: ['throw', 'Neu: In der letzten Runde kommt der Riesenpinguin!'], forms: ['wheel', 'train', 'gap'], pace: 1.3, wide: 0.92, wave: 0.13, blocks: 4, ring: true, grow: true, giant: 2.1, targets: 2, hammers: 1, pads: ['loop', 'tnt', 'ramp', 'tramp'], sway: 0.6 },
  { name: 'Honigwald', goal: 305, new: ['steer', 'Neu: Doppel-Looping! Zweimal rundherum'], forms: ['train', 'gap', 'wheel'], pace: 1.35, wide: 0.92, wave: 0.13, blocks: 4, move: 0.5, ring: true, targets: 2, pads: ['twist', 'magnet', 'boost', 'tnt'] },
  { name: 'Kristallpalast', goal: 300, new: ['throw', 'Neu: Kettenreaktion! Eine Kiste zündet die nächste'], forms: ['gap', 'wheel', 'classic'], pace: 1.35, wide: 0.94, wave: 0.13, blocks: 4, ring: true, mines: 3, pads: ['tnt', 'loop', 'triple', 'tnt'] },
  { name: 'Tiefsee', goal: 200, new: ['ball2', 'Kombi: Schneeball und Dreierkugel in der Strömung'], forms: ['snake', 'wheel', 'train'], pace: 1.4, wide: 0.95, wave: 0.13, blocks: 5, move: 0.5, flow: 0.45, ring: true, grow: true, pads: ['triple', 'warp', 'tramp', 'loop'], sway: 0.6 },
  { name: 'Regenbogenbahn', goal: 310, new: ['steer', 'Kombi: Magnet, Looping und Schneeball'], forms: ['wheel', 'gap', 'snake'], pace: 1.4, wide: 1.1, wave: 0.155, blocks: 4, ring: true, grow: true, targets: 2, pads: ['magnet', 'loop', 'twist', 'ramp'], flip: true },
  { name: 'Geisterstadt', goal: 240, new: ['steer', 'Kombi: Portale, Pendel und Mauern'], forms: ['wheel', 'snake', 'gap'], pace: 1.45, wide: 0.98, wave: 0.135, blocks: 3, walls: 1, hammers: 2, ring: true, mines: 1, pads: ['warp', 'tnt', 'triple', 'tramp'], sway: 0.7 },
  { name: 'Wüstensturm', goal: 240, new: ['ball2', 'Kombi: Zielscheiben überall und zwei Riesen'], forms: ['train', 'wheel', 'gap'], pace: 1.5, wide: 1, wave: 0.135, blocks: 2, ring: true, targets: 4, giant: 1.8, kings: 2, pads: ['triple', 'ramp', 'magnet', 'boost'], barrel: true },
  { name: 'Sternenhafen', goal: 320, new: ['steer', 'Kombi: Portal, Doppel-Looping, Strudel'], forms: ['snake', 'gap', 'wheel'], pace: 1.55, wide: 1, wave: 0.14, blocks: 4, move: 0.6, holes: 2, ring: true, grow: true, pads: ['warp', 'twist', 'magnet', 'tramp'], sway: 0.8, flip: true },
  { name: 'Drachenschmiede', goal: 385, new: ['throw', 'Kombi: TNT auf der Bahn und bei den Pinguinen'], forms: ['wheel', 'gap', 'snake'], pace: 1.6, wide: 1, wave: 0.14, blocks: 3, hammers: 2, ring: true, mines: 3, targets: 2, pads: ['tnt', 'tnt', 'big', 'loop'], flip: true },
  { name: 'Himmelstor', goal: 290, new: ['steer', 'Kombi: Drei Kugeln, Looping, Pendel, Strömung'], forms: ['train', 'wheel', 'snake'], pace: 1.65, wide: 1.05, wave: 0.145, blocks: 4, move: 0.6, flow: 0.4, hammers: 1, holes: 1, ring: true, grow: true, mines: 1, targets: 2, pads: ['triple', 'loop', 'warp', 'tramp'], sway: 0.8, flip: true },
  { name: 'Galaxie-Finale', goal: 415, new: ['throw', 'Großes Finale: Alles, was es gibt, und drei Riesen!'], forms: ['wheel', 'snake', 'gap'], pace: 1.7, wide: 1.05, wave: 0.145, blocks: 4, move: 0.7, walls: 1, hammers: 1, holes: 1, flow: 0.25, ring: true, grow: true, mines: 3, targets: 3, giant: 1.7, kings: 3, pads: ['twist', 'triple', 'tnt', 'magnet', 'warp', 'ramp', 'tramp'], sway: 0.8, flip: true, barrel: true },
  // Ab hier die großen Gadgets
  { name: 'Laserdisco', goal: 335, new: ['steer', 'Neu: Laser! Er räumt die Bahn vor dir frei'], forms: ['classic', 'dance', 'wheel'], pace: 1.4, wide: 0.9, wave: 0.13, blocks: 7, ring: true, targets: 1, pads: ['laser', 'loop', 'boost', 'laser'] },
  { name: 'Goldmine', goal: 360, new: ['ball2', 'Neu: Goldrausch! Jeder Stern zählt doppelt'], forms: ['wedge', 'gap', 'train'], pace: 1.4, wide: 0.95, wave: 0.13, blocks: 3, ring: true, holes: 1, pads: ['gold', 'loop', 'tnt', 'magnet', 'ramp'] },
  { name: 'Raketenbasis', goal: 210, new: ['steer', 'Neu: Raketenkugel! Flieg über alles hinweg'], forms: ['train', 'classic', 'wheel'], pace: 1.45, wide: 0.95, wave: 0.13, blocks: 4, ring: true, pads: ['jet', 'boost', 'triple', 'jet'], mines: 1 },
  { name: 'Frostburg', goal: 270, new: ['steer', 'Neu: Eisblitz! Alles friert ein, sogar die Pinguine'], forms: ['snake', 'wheel', 'train'], pace: 1.6, wide: 0.95, wave: 0.13, blocks: 3, ring: true, move: 0.6, hammers: 1, pads: ['freeze', 'loop', 'big', 'ramp'], barrel: true },
  { name: 'Eisriesental', goal: 370, new: ['ball2', 'Neu: Eistürme! Roll mitten hinein'], forms: ['gap', 'dance', 'classic'], pace: 1.45, wide: 0.95, wave: 0.13, blocks: 2, ring: true, things: ['tower', 'tower', 'tower', 'tower'], pads: ['boost', 'loop', 'triple', 'tramp'], grow: true, sway: 0.5 },
  { name: 'Rummelplatz', goal: 375, new: ['steer', 'Neu: Achterbahn! Rauf, runter, und alle Sterne sind deine'], forms: ['wheel', 'gap', 'dance'], pace: 1.45, wide: 1, wave: 0.135, blocks: 2, ring: true, targets: 2, pads: ['coaster', 'loop', 'twist', 'coaster'] },
  { name: 'Donnerberg', goal: 220, new: ['throw', 'Neu: Blitzkugel! Der Blitz springt von Pinguin zu Pinguin'], forms: ['gap', 'snake', 'wheel'], pace: 1.5, wide: 1, wave: 0.135, blocks: 3, ring: true, flow: 0.4, pads: ['bolt', 'ramp', 'boost', 'warp'], mines: 1 },
  { name: 'Hafenschleuse', goal: 375, new: ['steer', 'Neu: Schiebetore! Roll durch die Lücke'], forms: ['train', 'dance', 'gap'], pace: 1.5, wide: 0.95, wave: 0.13, blocks: 2, ring: true, things: ['gate', 'gate', 'gate'], pads: ['triple', 'loop', 'bolt', 'tramp'], sway: 0.6 },
  { name: 'Piratenbucht', goal: 425, new: ['steer', 'Neu: Kanone! Rein mit dir, und Bumm'], forms: ['wedge', 'wheel', 'snake'], pace: 1.55, wide: 1, wave: 0.135, blocks: 3, ring: true, targets: 2, pads: ['cannon', 'tnt', 'gold', 'cannon'], barrel: true },
  { name: 'Königsburg', goal: 295, new: ['throw', 'Neu: Zielraketen, und am Ende wartet der Mega-Pinguin'], forms: ['dance', 'classic', 'gap'], pace: 1.55, wide: 1, wave: 0.135, blocks: 3, ring: true, things: ['tower', 'gate'], giant: 2.7, pads: ['seek', 'loop', 'laser', 'boost', 'ramp'], flip: true },
  { name: 'Windmühlental', goal: 270, new: ['steer', 'Neu: Drehkreuze! Pass den richtigen Moment ab'], forms: ['wheel', 'train', 'dance'], pace: 1.55, wide: 1, wave: 0.135, blocks: 2, ring: true, things: ['spin', 'spin', 'spin'], pads: ['jet', 'magnet', 'loop', 'tnt'] },
  { name: 'Blasenlagune', goal: 260, new: ['ball2', 'Neu: Schutzblase! Hindernisse prallen einfach ab'], forms: ['snake', 'gap', 'wheel'], pace: 1.6, wide: 1, wave: 0.135, blocks: 5, ring: true, move: 0.6, walls: 1, flow: 0.4, things: ['gate', 'spin'], pads: ['shield', 'coaster', 'triple', 'tramp'], sway: 0.6 },
  { name: 'Wirbelwüste', goal: 335, new: ['steer', 'Neu: Wirbelwinde! Lass dich in die Luft werfen'], forms: ['dance', 'wheel', 'train'], pace: 1.6, wide: 1, wave: 0.135, blocks: 3, ring: true, targets: 2, things: ['whirl', 'whirl', 'whirl'], pads: ['cannon', 'gold', 'boost', 'laser'], mines: 1 },
  { name: 'Tanzpalast', goal: 375, new: ['throw', 'Kombi: Alles tanzt, und du hast den Eisblitz'], forms: ['dance', 'wheel', 'snake'], pace: 1.8, wide: 1.05, wave: 0.14, blocks: 3, ring: true, move: 0.7, hammers: 1, things: ['spin', 'gate'], pads: ['freeze', 'twist', 'bolt', 'coaster'], flip: true, mines: 2 },
  { name: 'Raketenrennen', goal: 225, new: ['steer', 'Kombi: Raketenkugel, Zielraketen und Turbo'], forms: ['gap', 'train', 'dance'], pace: 1.65, wide: 1.05, wave: 0.14, blocks: 3, ring: true, things: ['whirl'], pads: ['seek', 'jet', 'boost', 'jet', 'loop'], barrel: true },
  { name: 'Eiskanal', goal: 350, new: ['ball2', 'Kombi: Riesenschneeball gegen Türme und Tore'], forms: ['wedge', 'snake', 'wheel'], pace: 1.7, wide: 1.05, wave: 0.14, blocks: 5, ring: true, move: 0.5, walls: 1, grow: true, things: ['tower', 'gate', 'tower', 'gate'], pads: ['shield', 'freeze', 'ramp', 'triple', 'tramp'], sway: 0.7 },
  { name: 'Schatzinsel', goal: 310, new: ['steer', 'Kombi: Goldrausch, Magnet und Achterbahn'], forms: ['gap', 'wheel', 'dance'], pace: 1.7, wide: 1.15, wave: 0.155, blocks: 3, ring: true, targets: 2, holes: 1, things: ['tower'], pads: ['gold', 'magnet', 'coaster', 'cannon', 'twist'] },
  { name: 'Gewitterturm', goal: 375, new: ['throw', 'Kombi: Blitz, TNT und Wirbelwinde'], forms: ['snake', 'dance', 'gap'], pace: 1.75, wide: 1.05, wave: 0.14, blocks: 3, ring: true, flow: 0.4, hammers: 1, things: ['whirl', 'spin'], pads: ['bolt', 'tnt', 'laser', 'seek', 'tnt'], mines: 3, barrel: true, giant: 1.8, kings: 2 },
  { name: 'Sternentor', goal: 340, new: ['steer', 'Kombi: Fliegen, fliegen, fliegen!'], forms: ['wheel', 'dance', 'snake'], pace: 1.8, wide: 1.1, wave: 0.145, blocks: 4, ring: true, move: 0.7, things: ['gate', 'spin', 'whirl'], pads: ['cannon', 'jet', 'warp', 'coaster', 'gold', 'tramp'], sway: 0.8, flip: true, mines: 2 },
  { name: 'Legendenbahn', goal: 465, new: ['throw', 'Das allergrößte Finale: Alle Gadgets und drei Mega-Pinguine!'], forms: ['dance', 'wheel', 'snake'], pace: 1.9, wide: 1.1, wave: 0.145, blocks: 3, ring: true, move: 0.7, targets: 1, hammers: 1, grow: true, things: ['tower', 'spin', 'gate', 'whirl'], pads: ['seek', 'gold', 'bolt', 'laser', 'coaster', 'cannon', 'jet', 'freeze', 'shield', 'twist', 'tramp'], sway: 0.8, flip: true, barrel: true, mines: 3, giant: 2, kings: 3 },
];

// Ab Level 11 wird die Bahn mit jedem Level zwei Meter länger, ab Level 31 einen, bis 126 Meter. Dazu kommen Sterne, damit ihr Abstand und so das Lenken gleich bleibt.
const GAP = 5.7, AGAIN = ['loop', 'twist', 'tnt', 'boost', 'ramp', 'laser', 'coaster', 'cannon', 'jet'];
export const lengthOf = (n) => LEN + Math.max(0, Math.min(n, 30) - 10) * 2 + Math.max(0, n - 30);
export const starsOf = (n) => 1 + Math.floor((lengthOf(n) - 26) / GAP);
// Alles, was auf die Bahn eines Levels gehört. Auf der längeren Strecke wächst mit, was im Weg steht, und Felder kommen mehrfach vor.
export function course(n) {
  const S = STAGES[n - 1], len = lengthOf(n), stars = starsOf(n), slots = stars - 2, more = (v = 0) => Math.round((v * slots) / SLOTS); if (n <= 10) return { ...S, len, stars, rounds: ROUNDS, tries: 2 };
  const set = { ...S, len, stars, slots, rounds: n < BROAD ? ROUNDS : 3, tries: n < BROAD ? 2 : 3, stretch: widthOf(n) / W, blocks: more(S.blocks), targets: more(S.targets), hammers: more(S.hammers), walls: more(S.walls), holes: Math.min(HOLES, more(S.holes)), pads: [...S.pads], things: S.things || [] };
  const again = S.pads.filter((k, i) => AGAIN.includes(k) && S.pads.indexOf(k) === i); if (again.length < 2 && !again.includes('boost')) again.push('boost');
  let used = set.things.length + set.walls + set.holes + set.hammers + S.pads.reduce((a, k) => a + (k === 'tramp' ? 0 : LONG[k] || 1), 0);
  for (let i = 0; used < Math.floor(slots * 0.8); i++) { const k = again[i % again.length]; set.pads.push(k); used += LONG[k] || 1; }
  return set;
}

// Verteilt alles auf der Bahn: Sterne auf einer geschwungenen Linie, der Rest daneben. Mauern haben ihre Lücke genau auf der Linie.
export function layout(level, random = Math.random) {
  if (level > 10) {
    const set = course(level), s = set.stretch, all = mixed(set, random); if (s === 1) return all;
    for (const k of ['stars', 'blocks', 'holes', 'targets']) for (const q of all[k]) q[0] *= s; for (const q of all.things) q[1] *= s; for (const q of all.pads) if (q) { q[1] *= s; if (q[5]) q[4] *= s; } return all; // alles rückt mit der Breite auseinander
  }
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

// Die Bahn hat zwischen den Sternen Abschnitte (bei 66 Metern sechs), der erste gehört dem Feuerring. Nach Schanze und Portal bleibt einer frei, denn dort fliegt die Kugel.
const LONG = { ramp: 2, warp: 2, jet: 3, cannon: 3, coaster: 3 }, SLOTS = 6, EARLY = ['gold', 'freeze', 'shield']; // was den ganzen Wurf lang hilft, liegt vorn
export const LOOP = 1.6; // Halbmesser des Loopings
// So viele Schneemänner passen höchstens auf die Bahn
export const roomFor = (slots = SLOTS) => Math.round((BLOCKS * slots) / SLOTS);
function mixed(S, random) {
  const { len, stars: count, slots, stretch = 1, wide: far, wave, blocks: n = 0, move = 0, walls = 0, holes: deep = 0, hammers: swing = 0, targets: aims = 0, pads: fields = [], sway = 0, things: extra = [] } = S, wide = (far * (1 + (stretch - 1) * 0.6)) / stretch, start = random() * 6.28, path = (d) => Math.sin(d * wave + start) * wide, things = [];
  const from = 13, to = len - 13, step = (to - from) / (count - 1), stars = Array.from({ length: count }, (_, i) => [path(from + step * i), from + step * i]), blocks = [], holes = [], hammers = [], targets = [], taken = fields.includes('tramp') ? [len - 11.5] : [];
  const pads = fields.map((kind) => (kind === 'tramp' ? [kind, (random() - 0.5) * (sway ? 0.4 : 1.3), len - 11.5, sway] : null)), shuffle = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const all = [...fields.map((kind, at) => ({ kind, at })).filter((q) => q.kind !== 'tramp'), ...Array.from({ length: walls }, () => ({ kind: 'wall' })), ...Array.from({ length: deep }, () => ({ kind: 'hole' })), ...Array.from({ length: swing }, () => ({ kind: 'hammer' }))];
  const [first, ...rest] = all, size = (q) => LONG[q.kind] || 1, list = [first], news = extra.map((kind) => ({ kind, thing: true })); if (news.length) { list.push(news.shift()); rest.push(...news); } let left = slots - list.reduce((a, q) => a + size(q), 0);
  for (const q of shuffle(rest)) if (size(q) <= left) { list.push(q); left -= size(q); }
  while (left-- > 0) list.push(null);
  const spread = stretch > 1.2 ? [-1.3, -0.87, -0.43, 0, 0.43, 0.87, 1.3] : [-1.3, -0.65, 0, 0.65, 1.3], row = (d, gap) => { for (const x of spread) if (Math.abs(x - path(d)) > gap / stretch) blocks.push([x, d, 0]); };
  let slot = 1;
  const order = shuffle(list); if (slots > 13) order.sort((a, b) => EARLY.includes(b?.kind) - EARLY.includes(a?.kind));
  for (const q of order) {
    const d = from + step * (slot + 0.5), x = path(d); slot += q ? size(q) : 1; if (!q) continue; taken.push(d);
    if (q.kind === 'wall') row(d, 0.72);
    else if (q.kind === 'hole') holes.push([clamp(x + (x > 0 ? -1 : 1) * (1 + random() * 0.4), -1.25, 1.25), d]);
    else if (q.thing) things.push([q.kind, q.kind === 'gate' ? clamp(x, -0.9, 0.9) : q.kind === 'spin' ? clamp(x + (x > 0 ? -1 : 1) * 1.15, -1.2, 1.2) : q.kind === 'tower' ? x : (random() - 0.5) * 0.8, d, random() * 6.28]);
    else if (q.kind === 'hammer') hammers.push([d, random() * 6.28]);
    else {
      const p = (pads[q.at] = [q.kind, x, d, 0]);
      if (q.kind === 'tnt') row(d, 0.6);
      if (q.kind === 'warp') { p.push(path(d + step), d + step); taken.push(d + step); }
      if (LONG[q.kind] === 3) { p.push(path(d + step * 2), d + step * 2); for (let k = 1.5; k < step * 2 + 1; k += 1.5) taken.push(d + k); }
      if (q.kind === 'ramp') { taken.push(d + 3.6); for (const k of [-0.6, 0, 0.6]) blocks.push([clamp(path(d + 3.6) + k, -1.3, 1.3), d + 3.6, 0]); for (const o of stars) if (o[1] > d + 0.5) o[2] = Math.max(o[2] || 0, arc(o[1] - d)); }
    }
  }
  const free = (d, gap) => taken.every((q) => Math.abs(q - d) >= gap), spots = shuffle(Array.from({ length: Math.floor((to - from) / 1.2) }, (_, k) => from + 2 + k * 1.2).filter((d) => d < to + 1));
  for (const d of spots) { if (targets.length >= aims) break; if (free(d, 1.8)) { targets.push([(random() - 0.5) * 0.6, d, 0.9 + random() * 0.3, random() * 6.28]); taken.push(d); } }
  for (const d of spots) { if (n <= 0 || blocks.length >= roomFor(slots) || blocks.filter((b) => b[3]).length >= n) break; if (free(d, 1.7)) { const x = path(d); blocks.push([clamp(x + (x > 0 ? -1 : 1) * (1 + random() * 0.5), -1.25, 1.25), d, move, 1]); taken.push(d); } }
  return { stars, blocks, holes, pads, hammers, targets, things };
}
// Höhe der Kugel auf der Achterbahn und nach dem Schuss aus der Kanone, k von 0 bis 1
export const hills = (k) => (k < 0.55 ? 1.05 * (1 - Math.cos((k / 0.55) * 6.2832)) : 0.65 * (1 - Math.cos(((k - 0.55) / 0.45) * 6.2832)));
export const shot = (k) => 0.9 * (1 - k) + 4 * 3.6 * k * (1 - k);
// Lücke im Schiebetor und Arme des Drehkreuzes: Berührt die Kugel (Stelle x, Halbmesser r) sie gerade?
export const GATE = 0.66;
export const gapAt = (home, t, w = W) => clamp(home + Math.sin(t * 1.2) * 0.4, GATE + 0.02 - w / 2, w / 2 - GATE - 0.02);
export const shut = (x, gap, r) => Math.abs(x - gap) > GATE - r * 0.5;
export const ARM = 1.15;
export function swept(dx, dz, angle, r) { const c = Math.cos(angle), s = Math.sin(angle), along = Math.abs(dx * c + dz * s), side = Math.abs(-dx * s + dz * c); return along < ARM + r * 0.5 && side < 0.1 + r * 0.8; }

// Aufstellungen für die breite Bahn: many Pinguine [Seite, Tiefe], half: so weit dürfen sie zur Seite stehen
export function pack(kind, many, half) {
  const line = (counts) => { const at = []; counts.forEach((n, k) => { for (let j = 0; j < n; j++) at.push([(j - (n - 1) / 2) * 0.54, k * 0.44]); }); return at; };
  const rows = (first, step) => { const l = []; let left = many; for (let n = first; left > 0; n += step) { const q = Math.min(left, Math.max(1, n)); l.push(q); left -= q; } return l; };
  const side = (at) => Math.max(...at.map((q) => Math.abs(q[0]))), room = (at, most) => Math.max(0, Math.min(most, half - side(at)));
  if (kind === 'wedge') { const l = rows(1, 1).reverse(); l.sort((a, b) => b - a); return { at: line(l), slide: 0, pace: 0 }; }
  if (kind === 'gap') { // zwei Gruppen ganz außen, in der Mitte ein breites Loch
    const at = [], cols = many > 14 ? 3 : 2; for (let k = 0; k < many; k++) { const s = k % 2 ? 1 : -1, j = k >> 1, row = Math.floor(j / cols); at.push([s * (half - 0.05 - (j % cols) * 0.48 - (row % 2) * 0.2), row * 0.46 + (j % cols) * 0.1]); } return { at, slide: 0, pace: 0, mines: [[0, 0.8], [0, 1.7], [0, 0]] };
  }
  if (kind === 'train') { const n = Math.ceil(many / 5), at = line(rows(n, 0)); return { at, slide: room(at, 1.2), pace: 0.9 }; }
  if (kind === 'snake') { // zu dritt nebeneinander in Schlangenlinie
    const n = Math.ceil(many / 3), step = Math.min(0.5, 2.6 / (n - 1)), at = Array.from({ length: many }, (_, k) => { const row = Math.floor(k / 3); return [Math.sin((row / (n - 1)) * 6.2832) * (half - 0.46) * 0.8 + ((k % 3) - 1) * 0.46, row * step]; });
    return { at, slide: room(at, 0.6), pace: 1.2, mines: [[half * 0.8, 0.1], [-half * 0.8, 1.1], [half * 0.5, 2]] };
  }
  if (kind === 'wheel') { // zwei Ringe, die gegeneinander kreisen
    const inner = Math.round(many * 0.3), outer = many - inner, a = Math.min(half - 0.1, 0.6 + outer * 0.092), rings = [[outer, a, 1.05, 1], [inner, a * 0.45, 0.42, -1]];
    const ring = rings.flatMap(([n, x, z, turn]) => Array.from({ length: n }, (_, k) => ({ x, z, turn, w: (k / n) * 6.2832 }))); return { ring, at: ring.map((q) => [Math.cos(q.w) * q.x, 1.1 + Math.sin(q.w) * q.z]), spin: 0.5, mines: [[0, 1.1], [half * 0.95, 0], [-half * 0.95, 2.1]] };
  }
  if (kind === 'dance') { const n = Math.ceil(many / 5), at = line(rows(n, 0)).map(([x, z]) => [x, z * 1.05]); return { at, slide: room(at, 0.8), pace: 1.1, turn: (k) => (Math.floor(k / n) % 2 ? -1 : 1), mines: [[half * 0.9, 0], [-half * 0.9, 0.8], [half * 0.9, 1.7]] }; }
  return { at: line(rows(1, 1)), slide: 0, pace: 0 };
}
