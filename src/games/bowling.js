// Pinguin-Bowling: Arm hochschwingen wirft, danach lenkt der Arm die rollende Kugel über die lange Bahn. Beide spielen gleichzeitig.
import { NEAR, W, R, HOLES, STAGES, BROAD, widthOf, edgeOf, pinsOf, icedOf, pack, G as GRAVITY, JUMP, LOOP, steering, drift, layout, kick, course, lengthOf, roomFor, hills, shot, GATE, gapAt, shut, ARM, swept } from './bowling-rules.js';
import { LANDS, tree } from './bowling-lands.js';
import RAPIER from '../../vendor/rapier.mjs';
import { THREE, G, part, fuse, mesh, clay, shiny, ice, glow, bend, sun, Confetti, backdrop, clamp, damp, mix, dispose, rng } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { Goal, missingText, outcome, stageOf, unlockable } from '../stages.js';

let ready;
export const loadPhysics = () => (ready ||= RAPIER.init());

const PH = 0.72; // Pinguinhöhe
const STEP = 1 / 120;

function penguinGeo() {
  return fuse([
    part(G.ball, '#1d2347', [0, 0, 0], [0, 0, 0], [0.185, 0.3, 0.175]), part(G.ball, '#1d2347', [0, 0.22, 0], [0, 0, 0], [0.16, 0.15, 0.155]),
    part(G.ball, '#ffffff', [0, -0.05, 0.045], [0, 0, 0], [0.145, 0.23, 0.145]), part(G.lowBall, '#ffffff', [-0.055, 0.215, 0.085], [0, 0, 0], [0.075, 0.09, 0.08]), part(G.lowBall, '#ffffff', [0.055, 0.215, 0.085], [0, 0, 0], [0.075, 0.09, 0.08]),
    part(G.lowBall, '#1c1430', [-0.05, 0.235, 0.155], [0, 0, 0], 0.024), part(G.lowBall, '#1c1430', [0.05, 0.235, 0.155], [0, 0, 0], 0.024),
    part(G.cone, '#ff9d1f', [0, 0.18, 0.2], [Math.PI / 2, 0, 0], [0.045, 0.11, 0.035]),
    part(G.lowBall, '#ff9d1f', [-0.08, -0.33, 0.07], [0, 0, 0], [0.07, 0.03, 0.1]), part(G.lowBall, '#ff9d1f', [0.08, -0.33, 0.07], [0, 0, 0], [0.07, 0.03, 0.1]),
    part(G.lowBall, '#1d2347', [-0.2, -0.02, 0], [0, 0, -0.35], [0.045, 0.17, 0.09]), part(G.lowBall, '#1d2347', [0.2, -0.02, 0], [0, 0, 0.35], [0.045, 0.17, 0.09]),
  ]);
}

// Aufstellungen: je zehn Plätze [Seite, Tiefe], dazu wie weit und wie schnell die Gruppe hin und her rutscht
const rows = (...r) => r.flatMap((n, k) => Array.from({ length: n }, (_, j) => [(j - (n - 1) / 2) * 0.54, k * 0.46]));
const FORMS = {
  classic: { at: rows(1, 2, 3, 4), slide: 0, pace: 0 },
  wedge: { at: rows(4, 3, 2, 1), slide: 0, pace: 0 },
  gap: { at: [-1, 1].flatMap((s) => [[0.8, 0], [0.39, 0.42], [0.82, 0.84], [0.41, 1.26], [0.8, 1.6]].map(([x, z]) => [s * x, z])), slide: 0, pace: 0 },
  train: { at: rows(2, 2, 2, 2, 2), slide: 0.8, pace: 0.9 },
  snake: { at: Array.from({ length: 10 }, (_, k) => [Math.sin(k * 0.75) * 0.42, k * 0.3]), slide: 0.6, pace: 1.2, mines: [[1.05, 0.4], [-1.05, 1.5], [0.9, 2.2]] },
  wheel: { at: Array.from({ length: 10 }, (_, k) => [Math.cos(k * 0.628) * 1.02, 0.95 + Math.sin(k * 0.628) * 0.88]), spin: 0.55, mines: [[0, 0.95], [1.2, 0], [-1.2, 1.9]] }, // Karussell
};
// Zwei Hälften, die gegeneinander tanzen, die eine nach links, die andere nach rechts
FORMS.dance = { at: [0, 1, 2, 3, 4].flatMap((k) => [[-0.3, k * 0.42], [0.3, k * 0.42]]), slide: 0.55, pace: 1.1, turn: (k) => (k % 4 < 2 ? 1 : -1), mines: [[1.25, 0], [-1.25, 0.8], [1.25, 1.7]] };
const MINES = [[1.15, 0.1], [-1.15, 0.9], [1.15, 1.7]]; // Plätze für TNT, wo die Aufstellung nichts anderes sagt
FORMS.gap.mines = [[0, 0.8], [0, 1.7], [0, 0]];

const crownGeo = () => fuse([part(G.cyl, '#ffd21f', [0, 0.4, 0], [0, 0, 0], [0.11, 0.07, 0.11]), ...[0, 1, 2, 3, 4].map((k) => part(G.cone, '#ffd21f', [Math.sin(k * 1.257) * 0.09, 0.48, Math.cos(k * 1.257) * 0.09], [0, 0, 0], [0.04, 0.13, 0.04])), part(G.lowBall, '#ff3d6e', [0, 0.41, 0.11], [0, 0, 0], 0.028)]);
// Felder auf der Bahn. Alle liegen flach auf dem Eis, nur die Schanze steigt an.
const PADS = {
  ramp: { r: 0.62, c: '#ffd21f', geo: () => [part(G.box, '#ff5d8f', [0, 0.16, -0.5], [0.38, 0, 0], [1.05, 0.07, 1.12]), ...[0, 1, 2].map((k) => part(G.box, '#ffd21f', [0, 0.08 + k * 0.12, -0.2 - k * 0.3], [0.38, 0, 0], [0.8 - k * 0.16, 0.07, 0.12])), ...[-1, 1].map((k) => part(G.box, '#ffffff', [k * 0.54, 0.17, -0.5], [0.38, 0, 0], [0.07, 0.12, 1.14]))] },
  boost: { r: 0.62, c: '#46e6ff', geo: () => [part(G.box, '#15306a', [0, 0.012, 0], [0, 0, 0], [1.1, 0.02, 1.7]), ...[0, 1, 2].flatMap((k) => [-1, 1].map((q) => part(G.box, k % 2 ? '#ffffff' : '#46e6ff', [q * 0.2, 0.035, 0.5 - k * 0.5], [0, q * 0.8, 0], [0.55, 0.02, 0.14])))] },
  big: { r: 0.6, c: '#b26bff', geo: () => [part(G.cyl, '#5a2ab0', [0, 0.012, 0], [0, 0, 0], [0.62, 0.02, 0.62]), part(new THREE.TorusGeometry(0.56, 0.05, 8, 30), '#e0b0ff', [0, 0.04, 0], [Math.PI / 2, 0, 0]), part(G.ball, '#ffffff', [0, 0.95, 0], [0, 0, 0], 0.26), part(G.box, '#7dff9a', [0, 0.95, 0.24], [0, 0, 0], [0.26, 0.08, 0.08]), part(G.box, '#7dff9a', [0, 0.95, 0.24], [0, 0, 0], [0.08, 0.26, 0.08])] },
  tramp: { r: 0.72, c: '#7dff9a', geo: () => [part(G.cyl, '#1c2a6a', [0, 0.1, 0], [0, 0, 0], [0.62, 0.05, 0.62]), part(new THREE.TorusGeometry(0.64, 0.09, 8, 30), '#7dff9a', [0, 0.12, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.34, 0.035, 6, 24), '#ffffff', [0, 0.16, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].map((k) => part(G.cyl, '#ff5d8f', [Math.cos(k * 1.571 + 0.785) * 0.62, 0.06, Math.sin(k * 1.571 + 0.785) * 0.62], [0, 0, 0], [0.06, 0.14, 0.06]))] },
  loop: { r: 0.8, c: '#ff5d8f', geo: () => loopGeo(['#ff5d8f', '#ffd21f']) },
  twist: { r: 0.8, c: '#46e6ff', geo: () => loopGeo(['#46e6ff', '#b26bff']) },
  tnt: { r: 0.66, c: '#ff7a1f', geo: () => tntGeo(1.35) },
  triple: { r: 0.66, c: '#7dff9a', geo: () => [part(G.cyl, '#1f7a4a', [0, 0.012, 0], [0, 0, 0], [0.64, 0.02, 0.64]), part(new THREE.TorusGeometry(0.58, 0.05, 8, 30), '#b8ffcc', [0, 0.04, 0], [Math.PI / 2, 0, 0]), ...[[-0.3, 0.75, '#ff8a1f'], [0.3, 0.75, '#46e6ff'], [0, 1.2, '#ffffff']].map(([x, y, c]) => part(G.ball, c, [x, y, 0], [0, 0, 0], 0.22))] },
  magnet: { r: 0.66, c: '#ff3d5a', geo: () => [part(G.cyl, '#7a1f3a', [0, 0.012, 0], [0, 0, 0], [0.64, 0.02, 0.64]), part(new THREE.TorusGeometry(0.58, 0.05, 8, 30), '#ffb0c0', [0, 0.04, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.27, 0.1, 8, 20, Math.PI), '#ff3d5a', [0, 0.85, 0], [0, 0, Math.PI]), ...[-1, 1].flatMap((k) => [part(G.box, '#ff3d5a', [k * 0.27, 0.95, 0], [0, 0, 0], [0.19, 0.22, 0.19]), part(G.box, '#ffffff', [k * 0.27, 1.12, 0], [0, 0, 0], [0.2, 0.16, 0.2])])] },
  warp: { r: 0.8, c: '#b26bff', geo: () => portalGeo('#9a4af0', '#46c8ff') },
  laser: { r: 0.66, c: '#ff3d6e', geo: () => [...plate('#6a1236', '#ff8ab0'), part(G.cyl, '#e8ecff', [0, 0.85, 0.02], [Math.PI / 2, 0, 0], [0.13, 0.62, 0.13]), part(G.cyl, '#ff3d6e', [0, 0.85, -0.36], [Math.PI / 2, 0, 0], [0.17, 0.16, 0.17]), part(G.box, '#46e6ff', [0, 1.02, 0.06], [0, 0, 0], [0.07, 0.12, 0.4]), part(G.box, '#5a3a90', [0, 0.62, 0.2], [0.3, 0, 0], [0.12, 0.36, 0.14])] },
  gold: { r: 0.66, c: '#ffc21a', geo: () => [...plate('#8a5a10', '#ffe27a'), ...[[-0.24, 0.62], [0.24, 0.62], [0, 1.02]].flatMap(([x, y]) => [part(G.cyl, '#ffc21a', [x, y, 0], [Math.PI / 2, 0, 0], [0.24, 0.1, 0.24]), part(G.star, '#fff3b0', [x, y, 0.07], [0, 0, 0], 0.13)])] },
  jet: { r: 0.7, c: '#ff7a1f', geo: () => [part(G.box, '#3a1f5a', [0, 0.012, 0], [0, 0, 0], [1.2, 0.02, 1.8]), ...[0, 1, 2].map((k) => part(G.cone, k % 2 ? '#ffffff' : '#ff7a1f', [0, 0.03, 0.6 - k * 0.5], [-Math.PI / 2, 0, 0], [0.4, 0.42, 0.02])), ...rocketGeo(0, 1, 0, 1.25)] },
  freeze: { r: 0.66, c: '#3aa8e8', geo: () => [...plate('#1f4a8a', '#d8f8ff'), ...[0, 1, 2].flatMap((k) => [part(G.box, '#d8f8ff', [0, 0.88, 0], [0, 0, k * 1.047], [0.09, 0.92, 0.09]), ...[-1, 1].map((q) => part(G.box, '#8fe8ff', [Math.sin(k * 1.047) * 0.3 * q, 0.88 + Math.cos(k * 1.047) * 0.3 * q, 0], [0, 0, k * -1.047 + 0.785], [0.2, 0.2, 0.08]))])] },
  bolt: { r: 0.66, c: '#ffe94a', geo: () => [...plate('#3a2a80', '#fff6a0'), part(G.box, '#ffe94a', [0.1, 1.08, 0], [0, 0, -0.45], [0.17, 0.5, 0.12]), part(G.box, '#ffe94a', [0, 0.86, 0], [0, 0, 1.15], [0.15, 0.42, 0.12]), part(G.tip, '#ffe94a', [-0.1, 0.56, 0], [0, 0, Math.PI - 0.4], [0.13, 0.52, 0.09])] },
  seek: { r: 0.7, c: '#ff5a4a', geo: () => [...plate('#7a1f2a', '#ffb0a0'), ...rocketGeo(-0.34, 0.72, 0, 0.75), ...rocketGeo(0, 1, 0, 0.75), ...rocketGeo(0.34, 0.72, 0, 0.75)] },
  shield: { r: 0.66, c: '#2a9ad0', geo: () => [...plate('#1a5a7a', '#c8fbff'), part(G.ball, '#7df0ff', [0, 0.86, 0], [0, 0, 0], [0.34, 0.38, 0.1]), part(G.ball, '#ffffff', [0, 0.86, 0.05], [0, 0, 0], [0.25, 0.29, 0.09]), part(G.star, '#ff5d8f', [0, 0.86, 0.15], [0, 0, 0], 0.16)] },
  cannon: { r: 0.8, c: '#ffb02e', geo: () => [part(G.box, '#2a1f5a', [0, 0.012, 0.6], [0, 0, 0], [1.3, 0.02, 2]), ...[0, 1].map((k) => part(G.cone, '#ffb02e', [0, 0.03, 1.3 - k * 0.5], [-Math.PI / 2, 0, 0], [0.34, 0.4, 0.02])), part(new THREE.CylinderGeometry(0.5, 0.62, 1.7, 20, 1, true), '#3a3f66', [0, 0.95, -0.35], [-0.95, 0, 0]), part(new THREE.CylinderGeometry(0.44, 0.44, 1.6, 20, 1, true).scale(-1, 1, 1), '#15122a', [0, 0.95, -0.35], [-0.95, 0, 0]), part(new THREE.TorusGeometry(0.52, 0.09, 8, 24), '#ffd21f', [0, 1.44, -1.04], [0.62, 0, 0]), ...[-1, 1].flatMap((k) => [part(G.cyl, '#c83a4a', [k * 0.74, 0.45, -0.2], [0, 0, Math.PI / 2], [0.45, 0.14, 0.45]), part(G.cyl, '#ffd21f', [k * 0.83, 0.45, -0.2], [0, 0, Math.PI / 2], [0.16, 0.06, 0.16])])] },
  coaster: { r: 0.8, c: '#7dff9a', geo: () => [part(G.box, '#2a1f5a', [0, 0.012, 0.9], [0, 0, 0], [1.3, 0.02, 1.6]), ...[0, 1, 2].map((k) => part(G.cone, '#7dff9a', [0, 0.03, 1.5 - k * 0.5], [-Math.PI / 2, 0, 0], [0.34, 0.4, 0.02]))] },
};
// Runde Platte unter allem, was man einsammelt
function plate(a, b) { return [part(G.cyl, a, [0, 0.012, 0], [0, 0, 0], [0.64, 0.02, 0.64]), part(new THREE.TorusGeometry(0.58, 0.05, 8, 30), b, [0, 0.04, 0], [Math.PI / 2, 0, 0])]; }
// Kleine Rakete, Spitze nach oben
function rocketGeo(x, y, z, k = 1) { return [part(G.cyl, '#f4f6ff', [x, y, z], [0, 0, 0], [0.14 * k, 0.44 * k, 0.14 * k]), part(G.cone, '#ff4a4a', [x, y + 0.34 * k, z], [0, 0, 0], [0.145 * k, 0.26 * k, 0.145 * k]), part(G.lowBall, '#46b8ff', [x, y + 0.06 * k, z + 0.12 * k], [0, 0, 0], 0.06 * k), ...[-1, 1].map((q) => part(G.box, '#ff4a4a', [x + q * 0.17 * k, y - 0.16 * k, z], [0, 0, q * 0.5], [0.07 * k, 0.22 * k, 0.05 * k])), part(G.cone, '#ffb02e', [x, y - 0.32 * k, z], [Math.PI, 0, 0], [0.09 * k, 0.24 * k, 0.09 * k])]; }
// Schiene der Achterbahn, folgt der Kugel von (0, 0) nach (dx, -len)
function railGeo(dx, len) {
  const at = (k) => [dx * k, hills(k) + 0.03, -len * k], n = 40, out = [];
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dy, dz) + 0.03, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], w = Math.atan2(dy, -dz);
    for (const k of [-1, 1]) out.push(part(G.box, '#7dff9a', [m[0] + k * 0.42, m[1], m[2]], [w, 0, 0], [0.09, 0.09, l]));
    if (i % 2) out.push(part(G.box, i % 4 === 1 ? '#ffffff' : '#ffd21f', [m[0], m[1] - 0.05, m[2]], [w, 0, 0], [0.95, 0.05, 0.13])); if (i % 5 === 2 && m[1] > 0.4) for (const k of [-1, 1]) out.push(part(G.cyl, '#ff5d8f', [m[0] + k * 0.42, m[1] / 2, m[2]], [0, 0, 0], [0.05, m[1], 0.05]));
  }
  return out;
}
const THINGS = {
  gate: () => [part(G.box, '#5a6ae0', [0, 0.5, 0], [0, 0, 0], [1, 0.9, 0.22]), ...[0.2, 0.5, 0.8].map((y) => part(G.box, y === 0.5 ? '#ffd21f' : '#ffffff', [0, y, 0.02], [0, 0, 0], [1, 0.1, 0.22]))],
  spin: () => [part(G.cyl, '#6a4ab0', [0, 0.5, 0], [0, 0, 0], [0.13, 1, 0.13]), part(G.lowBall, '#ffd21f', [0, 1.06, 0], [0, 0, 0], 0.17), ...[-1, 1].flatMap((k) => [0, 1, 2, 3].map((q) => part(G.box, q % 2 ? '#ffffff' : '#ff4a5a', [k * (0.2 + q * 0.27), 0.42, 0], [0, 0, 0], [0.27, 0.16, 0.16]))), ...[-1, 1].map((k) => part(G.lowBall, '#ff4a5a', [k * ARM, 0.42, 0], [0, 0, 0], 0.15))],
  tower: () => [[-0.42, 0.2], [0, 0.2], [0.42, 0.2], [-0.21, 0.6], [0.21, 0.6], [0, 1]].map(([x, y], k) => part(G.box, k % 2 ? '#c8f4ff' : '#8fd8ff', [x, y, 0], [0, k * 0.12 - 0.3, 0], [0.38, 0.38, 0.38])).concat(part(G.star, '#ffd21f', [0, 1.38, 0], [0, 0, 0], 0.2)),
  whirl: () => [0, 1, 2, 3, 4, 5].map((k) => part(new THREE.TorusGeometry(0.16 + k * 0.1, 0.06 + k * 0.012, 6, 18, 5.2), k % 2 ? '#ffffff' : '#a8e0ff', [Math.sin(k * 1.3) * 0.06, 0.12 + k * 0.24, Math.cos(k * 1.3) * 0.06], [Math.PI / 2, 0, k * 1.1])),
};
// Looping: zwei Schienen im Kreis, dazwischen Sprossen, unten ein Teppich, der die Einfahrt zeigt
function loopGeo([a, b]) {
  const n = 30, R0 = LOOP + 0.06;
  return [part(G.box, '#2a1f5a', [0, 0.012, 0.3], [0, 0, 0], [1.3, 0.02, 2.6]), ...[0, 1, 2].map((k) => part(G.cone, b, [0, 0.03, 1.2 - k * 0.5], [-Math.PI / 2, 0, 0], [0.34, 0.4, 0.02])), ...[-1, 1].map((k) => part(new THREE.TorusGeometry(R0, 0.065, 8, 48), a, [k * 0.56, R0 - 0.02, 0], [0, Math.PI / 2, 0])),
    ...Array.from({ length: n }, (_, i) => (i / n) * 6.283).map((w, i) => part(G.box, i % 2 ? '#ffffff' : b, [0, R0 - 0.02 - Math.cos(w) * R0, Math.sin(w) * R0], [-w, 0, 0], [1.1, 0.035, 0.1])), ...[-1, 1].map((k) => part(G.cyl, '#ffffff', [k * 0.78, R0 * 0.5, 0], [0, 0, k * 0.13], [0.05, R0, 0.05]))];
}
const tntGeo = (k = 1) => [part(G.box, '#e0302a', [0, 0.27 * k, 0], [0, 0, 0], [0.52 * k, 0.52 * k, 0.52 * k]), part(G.box, '#fff4dc', [0, 0.27 * k, 0], [0, 0, 0], [0.55 * k, 0.2 * k, 0.55 * k]), ...[[-0.15, 1], [0, 0], [0.15, 1]].flatMap(([x, t]) => (t ? [part(G.box, '#2a1530', [x * k, 0.32 * k, 0.28 * k], [0, 0, 0], [0.11 * k, 0.03 * k, 0.02]), part(G.box, '#2a1530', [x * k, 0.265 * k, 0.28 * k], [0, 0, 0], [0.032 * k, 0.12 * k, 0.02])] : [part(G.box, '#2a1530', [-0.04 * k, 0.27 * k, 0.28 * k], [0, 0, 0], [0.028 * k, 0.13 * k, 0.02]), part(G.box, '#2a1530', [0.04 * k, 0.27 * k, 0.28 * k], [0, 0, 0], [0.028 * k, 0.13 * k, 0.02]), part(G.box, '#2a1530', [0, 0.27 * k, 0.28 * k], [0, 0, 0.55], [0.028 * k, 0.13 * k, 0.02])])), part(G.cyl, '#fff0c0', [0.05 * k, 0.6 * k, 0], [0, 0, -0.4], [0.018 * k, 0.18 * k, 0.018 * k]), part(G.lowBall, '#ffb02e', [0.09 * k, 0.7 * k, 0], [0, 0, 0], 0.05 * k)];
const portalGeo = (a, b) => [part(new THREE.TorusGeometry(0.85, 0.1, 10, 36), a, [0, 0.82, 0]), part(new THREE.TorusGeometry(0.66, 0.05, 8, 30), b, [0, 0.82, 0]), part(new THREE.TorusGeometry(0.44, 0.035, 8, 26, 5), '#ffffff', [0, 0.82, 0]), part(new THREE.TorusGeometry(0.24, 0.03, 8, 20, 4.4), b, [0, 0.82, 0], [0, 0, 2])];
const targetGeo = () => [...[[0.42, '#ff3d4a'], [0.31, '#ffffff'], [0.2, '#ff3d4a'], [0.09, '#ffd21f']].map(([r, c], k) => part(G.cyl, c, [0, 0.62, k * 0.022], [Math.PI / 2, 0, 0], [r, 0.07, r])), part(G.box, '#8a5a3a', [0, 0.14, 0], [0, 0, 0], [0.5, 0.1, 0.24]), ...[-1, 1].map((k) => part(G.cyl, '#2a1f3c', [k * 0.17, 0.08, 0.06], [Math.PI / 2, 0, 0], [0.09, 0.3, 0.09]))];
const HANG = 3.3; // Höhe, in der das Pendel aufgehängt ist
const barrelGeo = () => [part(G.cyl, '#ff3d3d', [0, 0.27, 0], [0, 0, 0], [0.2, 0.54, 0.2]), ...[0.08, 0.27, 0.46].map((y) => part(new THREE.TorusGeometry(0.2, 0.025, 6, 20), '#ffd21f', [0, y, 0], [Math.PI / 2, 0, 0])), part(G.star, '#ffffff', [0, 0.27, 0.2], [0, 0, 0], 0.12), part(G.cyl, '#fff0c0', [0.04, 0.6, 0], [0, 0, -0.4], [0.015, 0.16, 0.015]), part(G.lowBall, '#ffb02e', [0.08, 0.69, 0], [0, 0, 0], 0.045)];
const STAND = 0x00010007, FLY = 0x00040005; // Wer schon fliegt, wird von der Kugel nicht noch einmal geschoben
const BIG = 1.6; // Größe der Riesenkugel
const HEAVY = 1.3; // Ab dieser Größe rollt die Kugel Schneemänner platt
const SNOW = 0.115; // So viel wächst der Schneeball je Stern, wenn acht auf der Bahn liegen
const FASTEST = 22; // Schneller wird die Kugel ab Level 11 nicht, sonst lässt sie sich nicht mehr lenken
const TAKEN = ['big', 'triple', 'magnet', 'tnt', 'laser', 'gold', 'freeze', 'bolt', 'seek', 'shield']; // verschwindet, sobald die Kugel darüberrollt
const GOLD = 5, KING = 1.4; // Zusatzpunkte für den Gekrönten, Größe des Königs

class Lane {
  constructor(game, i, x) {
    this.g = game; this.i = i; this.x = x; this.app = game.app; this.motion = this.app.tracker.players[i];
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 400); this.high = this.g.n > 10 ? ((this.g.n - 10) / 40) ** 0.7 : 0; /* je länger und breiter die Bahn, desto höher die Kamera */ this.camP = new THREE.Vector3(x, 2.7 + this.high * 3, 5.2); this.camL = new THREE.Vector3(x, 0.8, -6);
    this.hero = new Hero(i); this.hero.root.rotation.y = Math.PI; game.scene.add(this.hero.root);
    this.aim = 0; this.state = 'aim'; this.wait = 0; this.round = 0; this.shot = 0; this.total = 0; this.frames = []; this.downBefore = 0; this.strikes = 0; this.set = course(game.n); this.len = game.len; this.W = game.W; this.E = edgeOf(this.W); this.s = this.W / W; this.many = pinsOf(game.n); this.deck = game.n < BROAD ? 0 : 0.5 + (this.many - 10) * 0.06; // so weit stehen die Pinguine vor
    this.level = new Goal(this.app, i, 'bowling', game.n, this.set.goal, game.n > 10 ? NEAR : undefined); this.form = FORMS.classic; this.slideT = 0;
    const w = game.world;
    const c = HEROES[i];
    this.ball = mesh([part(new THREE.IcosahedronGeometry(1, 3), '#f7fbff', [0, 0, 0], [0, 0, 0], R), ...Array.from({ length: 7 }, (_, k) => { const a = k * 2.4, y = 1 - (k / 6) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)); return part(G.lowBall, k % 2 ? c.color : '#bfe0fb', [Math.cos(a) * r * R * 0.9, y * R * 0.9, Math.sin(a) * r * R * 0.9], [0, 0, 0], R * 0.3); })], clay);
    game.scene.add(this.ball);
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 1, 1).setCcdEnabled(true));
    this.hull = w.createCollider(RAPIER.ColliderDesc.ball(R).setMass(4.2).setCollisionGroups(0x00020007).setFriction(0.25).setRestitution(0.05), this.body);
    this.arrow = mesh([part(G.box, c.accent, [0, 0, -0.9], [0, 0, 0], [0.1, 0.02, 1.2]), part(G.cone, c.accent, [0, 0, -1.75], [-Math.PI / 2, 0, 0], [0.2, 0.42, 0.02])], glow, false);
    game.scene.add(this.arrow);
    this.stars = Array.from({ length: this.set.stars }, () => { const m = mesh([part(G.star, '#ffcf1a', [0, 0, 0], [0, 0, 0], 0.26)], glow, false); game.scene.add(m); return { m }; });
    this.blocks = Array.from({ length: roomFor(this.set.slots) }, () => { const m = mesh([part(G.ball, '#ffffff', [0, 0.26, 0], [0, 0, 0], [0.34, 0.32, 0.34]), part(G.ball, '#ffffff', [0, 0.7, 0], [0, 0, 0], 0.24), part(G.cone, '#ff8a1f', [0, 0.7, 0.3], [Math.PI / 2, 0, 0], [0.05, 0.24, 0.05]), part(G.lowBall, '#22193c', [-0.09, 0.79, 0.2], [0, 0, 0], 0.035), part(G.lowBall, '#22193c', [0.09, 0.79, 0.2], [0, 0, 0], 0.035), part(G.torus, '#ff3d5a', [0, 0.5, 0], [Math.PI / 2, 0, 0], [0.2, 0.2, 0.3])], clay); game.scene.add(m); return { m }; });
    this.crowns = [0, 1, 2].map(() => { const m = mesh([crownGeo()], glow, false); game.scene.add(m); return m; });
    this.holes = Array.from({ length: HOLES }, () => { const m = mesh([part(G.cyl, '#0c0720', [0, 0.012, 0], [0, 0, 0], [0.42, 0.012, 0.42]), ...[[0.5, '#c98aff'], [0.36, '#7df0ff'], [0.2, '#ff9ae0']].map(([r, c], k) => part(new THREE.TorusGeometry(r, 0.035, 6, 26, 4.6), c, [0, 0.03 + k * 0.006, 0], [Math.PI / 2, 0, k * 2]))], glow, false); game.scene.add(m); return { m }; });
    this.flame = mesh([part(new THREE.TorusGeometry(0.42, 0.07, 10, 28), '#ff7a1f', [0, 0, 0]), part(G.cone, '#ffd21f', [0, -0.03, 0], [0, 0, 0], [0.17, 0.44, 0.17]), part(G.ball, '#ff5a1f', [0, -0.2, 0], [0, 0, 0], [0.2, 0.17, 0.2])], glow, false); this.flame.visible = false; game.scene.add(this.flame);
    this.pads = (this.set.pads || []).map((kind) => { const m = mesh(PADS[kind].geo(), clay); game.scene.add(m); return { kind, m }; });
    // Was explodiert: Knallfass und TNT zwischen den Pinguinen
    this.bombs = [...(this.set.barrel ? ['barrel'] : []), ...Array.from({ length: this.set.mines || 0 }, () => 'tnt')].map((kind) => { const m = mesh(kind === 'tnt' ? tntGeo(0.9) : barrelGeo(), clay); game.scene.add(m); return { kind, m }; }); this.fuses = [];
    this.barrel = this.bombs.find((o) => o.kind === 'barrel');
    this.targets = Array.from({ length: this.set.targets || 0 }, () => { const m = mesh(targetGeo(), clay); game.scene.add(m); return { m }; });
    this.hammers = Array.from({ length: this.set.hammers || 0 }, () => {
      const m = mesh([part(G.cyl, '#ffd21f', [0, -1.25, 0], [0, 0, 0], [0.05, 2.5, 0.05]), part(G.ball, '#ff4a5a', [0, -2.72, 0], [0, 0, 0], 0.44), part(G.torus, '#ffffff', [0, -2.72, 0], [Math.PI / 2, 0, 0], [0.44, 0.44, 0.5])], clay), frame = mesh([...[-1, 1].map((k) => part(G.cyl, '#6a4ab0', [k * (this.W / 2 + 0.5), HANG / 2, 0], [0, 0, 0], [0.1, HANG, 0.1])), part(G.box, '#6a4ab0', [0, HANG, 0], [0, 0, 0], [this.W + 1.3, 0.2, 0.24]), part(G.star, '#ffd21f', [0, HANG + 0.05, 0.16], [0, 0, 0], 0.24)], clay);
      game.scene.add(m, frame); return { m, frame }; });
    if (this.set.pads?.includes('warp')) { this.exit = mesh(portalGeo('#2ab8e8', '#b26bff'), clay); game.scene.add(this.exit); }
    if (this.set.pads?.includes('triple')) this.twinMeshes = ['#ff8a1f', '#46e6ff'].map((k) => { const m = mesh([part(new THREE.IcosahedronGeometry(1, 3), k, [0, 0, 0], [0, 0, 0], R), ...[0, 1, 2, 3].map((q) => part(G.lowBall, '#ffffff', [Math.cos(q * 1.571) * R * 0.9, 0, Math.sin(q * 1.571) * R * 0.9], [0, 0, 0], R * 0.3))], clay); m.visible = false; game.scene.add(m); return m; });
    this.twins = [];
    this.things = (this.set.things || []).map((kind) => { const ms = Array.from({ length: kind === 'gate' ? 2 : 1 }, () => { const m = mesh(THINGS[kind](), clay); game.scene.add(m); return m; }); return { kind, m: ms[0], n: ms[1] }; });
    const has = (k) => this.set.pads?.includes(k), extra = (parts, mat = clay) => { const m = mesh(parts, mat, false); m.visible = false; game.scene.add(m); return m; };
    if (has('seek')) this.missiles = [0, 1, 2].map(() => ({ m: extra(rocketGeo(0, 0, 0, 1)), on: false }));
    if (has('laser') || has('bolt')) this.beams = [0, 1, 2, 3, 4].map(() => ({ m: extra([part(G.box, '#ffffff', [0, 0, 0], [0, 0, 0], [0.45, 0.45, 1]), part(G.box, has('laser') ? '#ff3d6e' : '#ffe94a', [0, 0, 0], [0, 0, 0], [1, 0.3, 1]), part(G.box, has('laser') ? '#ff3d6e' : '#ffe94a', [0, 0, 0], [0, 0, 0], [0.3, 1, 1])], glow), t: 0 }));
    if (has('shield')) this.bubble = extra([0, 1, 2].map((k) => part(new THREE.TorusGeometry(1.45, 0.13, 6, 30), k % 2 ? '#ffffff' : '#7df0ff', [0, 0, 0], [k * 1.047, k * 0.9, 0], R)), glow);
    if (has('jet')) this.flare = extra([part(G.cone, '#ff7a1f', [0, 0, 0.75], [Math.PI / 2, 0, 0], [0.26, 1.1, 0.26]), part(G.cone, '#ffe94a', [0, 0, 0.6], [Math.PI / 2, 0, 0], [0.17, 0.8, 0.17])], glow);
    if (this.set.flip) this.flips = [-1, 1].map((k) => { const m = mesh([part(G.box, '#ff3d9a', [0, 0.4, 0], [0, 0, 0], [0.12, 0.5, 3 + this.deck]), ...[-1, 0, 1].map((q) => part(G.star, '#ffd21f', [-k * 0.09, 0.42, q * 0.9], [0, Math.PI / 2, 0], 0.16))], glow, false); m.position.set(x + k * (this.W / 2 + 0.05), 0, -this.len + 1.9 + this.deck / 2); game.scene.add(m); return m; });
    this.clock = game.t; this.fat = 1; this.air = ''; this.power = 1; this.steer = 0; this.throws = 0; this.got = 0; this.place();
    this.pins = [];
    for (let k = 0; k < this.many; k++) this.addPin(x + ((k % 5) - 2) * 0.54, -this.len + 2.4 - Math.floor(k / 5) * 0.46);
    if (this.deck) this.cubes = [[G.box, new THREE.MeshStandardMaterial({ color: '#8fdcff', transparent: true, opacity: 0.55, roughness: 0.12, depthWrite: false })], [G.box, new THREE.MeshStandardMaterial({ color: '#b9d6e6', roughness: 0.9 })]].map(([geo, mat]) => { const m = new THREE.InstancedMesh(geo, mat, icedOf(game.n)); m.frustumCulled = false; game.scene.add(m); return m; });
    this.rack(true);
  }
  addPin(x, z) {
    const b = this.g.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, PH / 2, z).setAngularDamping(0.35).setLinearDamping(0.15).setCcdEnabled(true));
    const pts = []; for (const [r, y] of [[0.115, -0.36], [0.18, -0.12], [0.165, 0.1], [0.14, 0.25], [0.06, 0.36]]) for (let k = 0; k < 10; k++) pts.push(Math.cos((k / 10) * 6.2832) * r, y, Math.sin((k / 10) * 6.2832) * r);
    this.g.world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setMass(this.deck ? 4 : 1.1).setFriction(0.5).setRestitution(0.45), b);
    const m = mesh(this.g.pinGeo, clay); this.g.scene.add(m);
    this.pins.push({ b, m, x, z, down: false, hop: 0, out: false, k: 1, shape: b.collider(0) });
    this.points ??= new Float32Array(pts);
  }
  rack(all) {
    if (all) {
      const kind = this.set.forms[this.round % this.set.forms.length], f = (this.form = this.g.n < BROAD ? FORMS[kind] : pack(kind, this.many, this.W / 2 - 0.35)); this.slideT = 0; // je Level eine schwierigere Aufstellung
      this.pins.forEach((p, k) => { p.home = this.x + f.at[k][0]; p.x = p.home; p.z = -this.len + 2.4 + this.deck - f.at[k][1]; });
    }
    for (const p of this.pins) {
      p.hit = p.spent = p.held = false; p.bounce = 0; if (all) p.ice = false; if (this.deck && !p.ice) this.hold(p, false); p.shape.setCollisionGroups(STAND); if (all) { p.down = false; p.out = false; p.drop = 0.5 + Math.random() * 0.35; }
      if (p.down) { p.out = true; p.b.setEnabled(false); p.m.visible = false; continue; }
      p.b.setEnabled(true); p.m.visible = true;
      p.b.setTranslation({ x: p.x, y: (PH * p.k) / 2, z: p.z }, true); p.b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); p.b.setLinvel({ x: 0, y: 0, z: 0 }, true); p.b.setAngvel({ x: 0, y: 0, z: 0 }, true); p.b.sleep();
    }
    if (all) this.bombs.forEach((o, k) => { const n = k - (this.barrel ? 1 : 0), at = this.form.mines?.[n] || (n < 0 ? null : [MINES[n][0] * this.s, MINES[n][1]]); Object.assign(o, o === this.barrel ? { on: true, x: this.x + (Math.random() - 0.5) * 1.2 * this.s, z: -this.len + 3.15 + this.deck } : { on: true, x: this.x + at[0], z: -this.len + 2.4 + this.deck - at[1] }); o.home = o.x; o.m.position.set(o.x, 0, o.z); });
    this.fuses = [];
    if (all) {
      this.downBefore = 0; const king = this.round >= this.set.rounds - 1; // letzte Runde: Der König steht in der Mitte der hinteren Reihe
      this.pins.forEach((p) => { this.size(p, 1); p.gold = p.still = false; });
      const w = (q) => Math.abs(q.home - this.x) + (q.z + this.len) * 0.3, golds = king ? [...this.pins].sort((a, b) => w(a) - w(b)).slice(0, this.set.kings || 1) : [this.pins[Math.floor(Math.random() * this.many)]];
      golds.forEach((g) => { g.gold = true; g.king = king; if (king) { this.size(g, this.set.giant || KING); if (this.set.giant) this.stand(g, golds.indexOf(g), golds.length); } }); if (king) { if (this.app.state === 'play') { this.app.ui.pop(this.i, this.set.giant ? (golds.length > 1 ? 'Riesenpinguine!' : 'Der Riesenpinguin!') : golds.length > 1 ? 'Drei Könige kommen!' : 'Der König kommt!', '#ffd21f'); if (golds.length !== 2) this.app.sound.say(golds.length > 1 ? 'Drei Könige kommen!' : 'Der König kommt!'); this.app.sound.play('level'); } }
      if (this.deck) { const free = this.pins.filter((p) => !p.gold && !p.still); for (let k = icedOf(this.g.n); k > 0 && free.length; k--) { const [p] = free.splice(Math.floor(Math.random() * free.length), 1); p.ice = true; this.hold(p, true); } }
    }
  }
  // Im Eis (und im Wurf, der es sprengt) steht ein Pinguin fest, die Kugel rollt weiter
  hold(p, on) { p.b.setBodyType(on ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, false); p.shape.setEnabled(!on); }
  crack(p, a) {
    p.ice = false; p.hit = p.held = true; p.drop = 0.3; this.total++; this.app.sound.play('sparkle'); this.app.sound.play('punch', 0.4);
    this.g.fx.burst(a.x, 0.6, a.z, 16, ['#d8f8ff', '#8fe8ff', '#ffffff'], 6, 0.9); if (!this.cracked) { this.cracked = true; this.app.ui.pop(this.i, 'Eis geknackt!', '#8fe8ff'); }
  }
  // Riesen brauchen Platz: Sie stehen hinter den anderen
  stand(p, k, n) { p.home = p.x = this.x + (k - (n - 1) / 2) * 1.02 * this.s; p.z = -this.len + (this.deck ? 0.35 : this.form.spin ? 1.45 : 0.62); p.still = true; p.b.setTranslation({ x: p.x, y: (PH * p.k) / 2, z: p.z }, true); p.b.sleep(); }
  size(p, k) {
    if (p.k === k) return; p.k = k; p.m.scale.setScalar(k); const t = p.b.translation();
    this.g.world.removeCollider(p.shape, false); p.shape = this.g.world.createCollider(RAPIER.ColliderDesc.convexHull(this.points.map((v) => v * k)).setMass(1.3 * k).setFriction(0.7).setRestitution(0.25), p.b); p.b.setTranslation({ x: t.x, y: (PH * k) / 2, z: t.z }, true); p.b.sleep();
  }
  place() {
    const { stars, blocks, holes, pads, hammers = [], targets = [], things = [] } = layout(this.g.n); this.got = this.hits = 0;
    this.stars.forEach((o, i) => { const q = stars[i]; o.on = !!q; o.m.visible = o.on; if (q) { o.x = this.x + q[0]; o.z = -q[1]; o.y = 0.42 + (q[2] || 0); o.m.position.set(o.x, o.y, o.z); } });
    this.pads.forEach((o, i) => { o.on = !!pads[i]; o.used = !o.on; o.m.visible = o.on; o.rise = 0; if (!o.on) return; o.exit = pads[i][5] ? { x: this.x + pads[i][4], z: -pads[i][5] } : null; o.home = o.x = this.x + pads[i][1]; o.sway = pads[i][3] || 0; o.z = -pads[i][2]; o.m.position.set(o.x, 0, o.z); });
    if (this.exit) { const o = this.pads.find((q) => q.kind === 'warp'); this.exit.visible = o.on; if (o.on) this.exit.position.set(o.exit.x, 0, o.exit.z); }
    this.targets.forEach((o, i) => { const q = targets[i]; o.on = !!q; o.m.visible = o.on; o.m.rotation.set(0, 0, 0); if (q) { o.home = o.x = this.x + q[0]; o.z = -q[1]; o.move = q[2]; o.p = q[3]; } });
    this.hammers.forEach((o, i) => { const q = hammers[i]; o.on = !!q; o.m.visible = o.frame.visible = o.on; o.done = false; if (q) { o.z = -q[0]; o.p = q[1]; o.m.position.set(this.x, HANG, o.z); o.frame.position.set(this.x, 0, o.z); } });
    this.things.forEach((o, i) => { const q = things.filter((v) => v[0] === o.kind)[this.things.slice(0, i).filter((v) => v.kind === o.kind).length]; o.on = !!q; o.done = false; o.m.visible = o.on; if (o.n) o.n.visible = o.on; if (q) { o.home = o.x = this.x + q[1]; o.z = -q[2]; o.p = q[3]; o.m.position.set(o.x, 0, o.z); } });
    for (const o of this.pads) if (o.kind === 'coaster' && o.on) { if (o.rail) { this.g.scene.remove(o.rail); o.rail.geometry.dispose(); } o.rail = mesh(railGeo(o.exit.x - o.x, o.z - o.exit.z), clay); o.rail.position.set(o.x, 0, o.z); this.g.scene.add(o.rail); } else if (o.rail) o.rail.visible = false;
    this.fire = 0; this.ring = this.set.ring && this.throws % 3 === 1 ? { x: this.x + (stars[0][0] + stars[1][0]) / 2, z: -(stars[0][1] + stars[1][1]) / 2 } : null; this.flame.visible = !!this.ring; if (this.ring) this.flame.position.set(this.ring.x, 0.55, this.ring.z);
    this.blocks.forEach((o, i) => { const q = blocks[i]; o.on = !!q; o.m.visible = o.on; if (q) { o.home = o.x = this.x + q[0]; o.z = -q[1]; o.move = q[2]; o.p = i * 1.7; o.m.position.set(o.x, 0, o.z); } });
    this.holes.forEach((o, i) => { const q = holes[i]; o.on = !!q; o.m.visible = o.on; if (q) { o.x = this.x + q[0]; o.z = -q[1]; o.m.position.set(o.x, 0, o.z); } });
  }
  // Die Kugel rollt gleichmäßig und folgt dem Kind: Wohin es zeigt oder sich lehnt, dahin rollt sie. Kurz vor den Pinguinen übernimmt die Physik.
  guide(dt) {
    const b = this.body.translation(), S = this.app.sound, m = this.motion;
    this.steer = damp(this.steer, this.rollT > 0.45 && m.present ? steering(m) : this.steer, 14, dt); this.slow = Math.max(0, (this.slow || 0) - dt);
    if (this.g.n > 10) this.pace = Math.min(this.pace, FASTEST);
    if (this.loop) return this.ride(dt);
    if (this.fly) return this.soar(dt);
    if (b.z < -this.len + 3.6 + this.deck) return;
    if (this.jet && b.z < this.jet) { this.jet = 0; this.air = 'ramp'; this.body.setGravityScale(1, true); S.play('swing'); }
    const edge = this.W / 2 - R * this.fat - 0.05, up = this.air ? 1 : 0, pace = (this.air === 'tramp' ? 8 : this.jet ? 24 : this.pace) * (this.slow > 0 ? 0.55 : 1), v = this.body.linvel();
    let goal = this.steer * this.E;
    if (b.z < -this.len + 15) { const left = this.pins.filter((p) => !p.down && !p.out), mid = left.reduce((a, p) => a + p.x, 0) / (left.length || 1); goal = mix(goal, clamp(mid - this.x, -this.E, this.E), up ? 0.6 : left.length < 4 ? 0 : this.app.easy ? (this.deck ? 0.5 : 0.4) : 0.15); } // kleine Hilfe zum Schluss
    if (this.set.flow && b.z > -this.len + 15) goal = clamp(goal + this.flowAt() * this.set.flow, -this.E, this.E);
    if (!up) for (const o of this.holes) if (o.on) { const near = 1 - Math.hypot((o.z - b.z) / 3.2, (o.x - b.x) / 1.9); if (near > 0) goal = mix(goal, o.x - this.x, Math.min(0.75, near * 1.1)); } // Der Strudel zieht, wer weit genug weg lenkt, kommt vorbei
    goal = clamp(goal, -edge, edge); const vx = damp(v.x, drift(b.x - this.x, goal, 4.5 * this.s), 12, dt); let vy = up ? v.y : Math.min(0, v.y), vz = damp(v.z, -pace, this.air === 'tramp' ? 30 : this.jet ? 8 : 3, dt); if (this.jet) vy = (1.15 + Math.sin(this.g.t * 7) * 0.12 - b.y) * 8;
    if (!up) for (const o of this.pads) if (o.on && Math.abs(o.z + 0.1 - b.z) < 0.4 && Math.abs(o.x - b.x) < PADS[o.kind].r) { o.on = false; vy = this.pad(o, b) || vy; if (this.loop || this.fly || o.kind === 'warp') return; }
    this.body.setLinvel({ x: vx, y: vy, z: vz }, true); this.body.setAngvel({ x: vz / R / this.fat, y: 0, z: -vx / R / this.fat }, true);
    if (this.magnet || this.jet) for (const o of this.stars) if (o.on && o.z < b.z + 0.5 && o.z > b.z - 7) { o.x = damp(o.x, b.x, 9, dt); o.y = damp(o.y, b.y, 9, dt); o.m.position.x = o.x; }
    for (const o of this.stars) if (o.on && Math.abs(o.z - b.z) < 0.55 && Math.abs(o.x - b.x) < (this.app.easy ? 0.58 : 0.48) + (this.fat - 1) * R + (this.twins.length ? 0.45 : 0) && Math.abs(o.y - b.y) < 0.75) this.star(o);
    this.twins.forEach((q) => { q.x = damp(q.x, clamp(b.x + q.s * (0.3 + R * this.fat), this.x - this.W / 2 + R, this.x + this.W / 2 - R), 8, dt); q.y = b.y - R * this.fat + R; q.z = b.z + 0.12; });
    if (up) return; // in der Luft geht es über alles hinweg
    if (this.ring && Math.abs(this.ring.z - b.z) < 0.6 && Math.abs(this.ring.x - b.x) < 0.75) { // Feuerkugel: schneller, schwerer und durch Schneemänner hindurch
      this.fx('#ff7a1f', b); this.ring = null; this.flame.visible = false; this.fire = 1; this.pace *= 1.18; S.play('fire'); S.play('sparkle'); this.app.ui.pop(this.i, 'Feuerkugel!', '#ffb02e'); this.app.ui.edge(this.i, '#ff7a1f'); S.say('Feuerkugel!');
    }
    for (const o of this.holes) if (o.on && Math.hypot(o.z - b.z, o.x - b.x) < 0.42) { o.on = false; this.slow = 1.3; S.play('slide'); S.play('squeak', 0); this.app.ui.pop(this.i, 'Strudel!', '#c98aff'); this.g.fx.ring(o.x, 0.1, o.z, '#c98aff', 2, true, 0.6); this.g.fx.burst(o.x, 0.3, o.z, 24, ['#c98aff', '#7df0ff', '#ffffff'], 5, 0.9); this.body.setLinvel({ x: 0, y: 0, z: vz * 0.35 }, true); }
    for (const o of this.blocks) if (o.on && (this.fire || this.fat >= HEAVY) && Math.abs(o.z - b.z) < 0.5 && Math.abs(o.x - b.x) < 0.35 + R * this.fat) { o.on = o.m.visible = false; this.total += 2; S.play('punch', 0.9); this.app.ui.pop(this.i, this.fire ? 'Geschmolzen! +2' : 'Plattgerollt! +2', '#ffb02e'); this.g.fx.burst(o.x, 0.5, o.z, 30, ['#ffffff', '#ffb02e', '#bfe6ff'], 6, 1); this.fx('#ffb02e', b); }
    for (const o of this.targets) if (o.on && [b, ...this.twins].some((q) => Math.abs(o.z - q.z) < 0.5 && Math.abs(o.x - q.x) < 0.4 + R * this.fat)) {
      o.on = false; o.fall = 0.6; this.total += 3; this.hits++; S.play('punch', 0.8); S.play('coin', 5); this.g.fx.burst(o.x, 0.6, o.z, 22, ['#ff3d4a', '#ffffff', '#ffd21f'], 6, 0.9); this.g.fx.ring(o.x, 0.6, o.z, '#ffd21f', 1.5); const every = this.hits > 1 && this.hits === this.targets.length; if (every) { this.total += 5; S.play('sparkle'); }
      this.app.ui.pop(this.i, every ? 'Alle Zielscheiben! +8' : 'Zielscheibe! +3', '#ffd21f');
    }
    for (const o of this.hammers) if (o.on && !o.done && Math.abs(o.z - b.z) < 0.4) { const x = this.x + this.swing(o); if (Math.abs(x - b.x) < 0.38 + R * this.fat) { o.done = true; if (this.saved(b)) continue; this.slow = 0.8; S.play('hit'); S.play('boing'); this.app.jolt(0.35); this.app.ui.pop(this.i, 'Gong!', '#ff4a5a'); this.g.fx.ring(b.x, 0.5, b.z, '#ff4a5a', 1.8); this.g.fx.burst(b.x, 0.5, b.z, 18, ['#ff4a5a', '#ffffff'], 5, 0.8); this.body.setLinvel({ x: Math.sign(b.x - x || 1) * 3.5, y: 0, z: vz * 0.55 }, true); return; } }
    if (this.things.length && this.meet(b, vx, vz)) return;
    for (const o of this.blocks) if (o.on && Math.abs(o.z - b.z) < 0.5 && Math.abs(o.x - b.x) < 0.5) { o.on = o.m.visible = false; if (this.saved(b)) { this.g.fx.burst(o.x, 0.5, o.z, 20, ['#ffffff', '#7df0ff'], 6, 0.9); continue; } this.slow = 0.9; S.play('hit'); this.g.fx.burst(o.x, 0.5, o.z, 26, ['#ffffff', '#bfe6ff', '#ff8a1f'], 5, 1); this.app.ui.pop(this.i, 'Rums!', '#ffffff'); this.body.setLinvel({ x: vx + Math.sign(b.x - o.x || 1) * 1.2, y: 0, z: vz * 0.5 }, true); }
  }
  // Die Schutzblase fängt den Zusammenstoß ab
  saved(b) {
    if (!this.guard) return false; this.guard--; this.total += 2; this.app.sound.play('boing'); this.app.sound.play('shield'); this.app.ui.pop(this.i, this.guard ? 'Abgeprallt! +2' : 'Blase geplatzt! +2', '#7df0ff'); this.g.fx.ring(b.x, 0.4, b.z, '#7df0ff', 1.8); this.g.fx.burst(b.x, 0.5, b.z, 12, ['#7df0ff', '#ffffff'], 5, 0.6); return true;
  }
  // Schiebetore, Drehkreuze, Eistürme und Wirbelwinde. Liefert true, wenn die Kugel schon ein neues Tempo bekommen hat.
  meet(b, vx, vz) {
    const S = this.app.sound, fx = this.g.fx, r = R * this.fat, strong = this.fire || this.fat >= HEAVY, pop = (text, c) => this.app.ui.pop(this.i, text, c);
    for (const o of this.things) {
      if (!o.on || o.done) continue; const dz = b.z - o.z; if (Math.abs(dz) > 1.6) continue;
      if (o.kind === 'gate' && Math.abs(dz) < 0.42) {
        o.done = true; if (!shut(b.x - this.x, gapAt(o.home - this.x, this.clock + o.p, this.W), r)) { this.total += 2; S.play('gate'); pop('Durch die Lücke! +2', '#7dff9a'); continue; }
        o.on = o.m.visible = o.n.visible = false; fx.burst(b.x, 0.5, o.z, 34, ['#5a6ae0', '#ffd21f', '#ffffff'], 7, 1.1);
        if (strong) { this.total += 2; S.play('punch', 0.9); pop('Durchbruch! +2', '#ffb02e'); continue; } if (this.saved(b)) continue;
        this.slow = 0.9; S.play('hit'); this.app.jolt(0.3); pop('Rums!', '#ffffff'); this.body.setLinvel({ x: vx, y: 0, z: vz * 0.5 }, true); return true;
      }
      if (o.kind === 'tower' && Math.abs(dz) < 0.5 && Math.abs(b.x - o.x) < 0.62 + r) { o.on = o.m.visible = false; this.total += 5; S.play('blast'); S.play('sparkle'); this.app.jolt(0.4); pop('Eisturm! +5', '#8fe8ff'); for (const y of [0.3, 0.8, 1.2]) fx.burst(o.x, y, o.z, 16, ['#c8f4ff', '#8fd8ff', '#ffffff'], 7, 1.6); fx.ring(o.x, 0.1, o.z, '#8fe8ff', 2.4, true, 0.6); }
      if (o.kind === 'spin' && swept(b.x - o.x, dz, -o.m.rotation.y, r)) { o.done = true; if (strong) { o.on = o.m.visible = false; this.total += 2; S.play('punch', 0.9); pop('Durchbruch! +2', '#ffb02e'); fx.burst(o.x, 0.5, o.z, 30, ['#ff4a5a', '#ffffff', '#6a4ab0'], 7, 1.1); continue; } if (this.saved(b)) continue; this.slow = 0.7; S.play('hit'); S.play('boing'); this.app.jolt(0.3); pop('Drehkreuz!', '#ff4a5a'); fx.ring(b.x, 0.5, b.z, '#ff4a5a', 1.8); this.body.setLinvel({ x: Math.sign(b.x - o.x || 1) * 4, y: 0, z: vz * 0.5 }, true); return true; }
      if (o.kind === 'whirl' && Math.abs(dz) < 0.5 && Math.abs(b.x - o.x) < 0.5 + r) { o.done = true; this.air = 'ramp'; this.total += 3; S.play('swing'); S.play('spin'); pop('Wirbelwind! +3', '#a8e0ff'); fx.ring(b.x, 0.6, b.z, '#a8e0ff', 2.2); fx.burst(b.x, 0.6, b.z, 22, ['#ffffff', '#a8e0ff'], 7, 0.8); this.body.setLinvel({ x: vx, y: JUMP * 1.1, z: vz }, true); return true; }
    }
    return false;
  }
  // Achterbahn und Kanone: Die Kugel folgt ihrer Bahn durch die Luft und nimmt alle Sterne mit
  soar(dt) {
    const q = this.fly, S = this.app.sound, len = q.o.z - q.o.exit.z, coaster = q.o.kind === 'coaster', was = q.k; q.k = Math.min(1, q.k + (dt * (coaster ? Math.max(15, this.pace) - (hills(q.k) - 1) * 3 : 19)) / len);
    const y = (coaster ? hills(q.k) : shot(q.k)) + R * this.fat + 0.06, x = mix(mix(q.x, q.o.x, Math.min(1, q.k * 6)), q.o.exit.x, coaster ? q.k : q.k * q.k), z = q.o.z - len * q.k;
    this.body.setTranslation({ x, y, z }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: -this.pace / R / this.fat, y: 0, z: 0 }, true);
    for (const o of this.stars) if (o.on && o.z > z && o.z < q.o.z) { o.x = x; o.y = y; this.star(o); } if (coaster && was < 0.55 && q.k >= 0.55) S.play('swing');
    this.twins.forEach((w, k) => { w.x = x + w.s * 0.35; w.y = y; w.z = z + 0.3 * (k + 1); });
    if (q.k >= 1) {
      this.fly = null; this.pace *= 1.05; this.body.setGravityScale(1, true); this.body.setLinvel({ x: 0, y: 0, z: -this.pace }, true); this.total += 5; this.app.ui.pop(this.i, coaster ? 'Achterbahn! +5' : 'Kanonenkugel! +5', PADS[q.o.kind].c); S.play('sparkle');
      if (coaster) S.play('turbo'); else { S.play('wumms'); this.app.jolt(0.6); this.g.fx.ring(x, 0.08, z, '#ffb02e', 3, true, 0.6); this.g.fx.burst(x, 0.3, z, 30, ['#ffb02e', '#ffffff', '#ff7a1f'], 8, 1); this.wipe(z + 1, z - 3); }
    }
  }
  // Räumt Schneemänner, Tore und Drehkreuze zwischen zwei Stellen der Bahn weg. Liefert die Punkte dafür.
  wipe(from, to) {
    let n = 0; const gone = (o, c, p) => { n += p; this.g.fx.burst(o.x, 0.5, o.z, 14, c, 6, 1); };
    for (const o of this.blocks) if (o.on && o.z < from && o.z > to) { o.on = o.m.visible = false; gone(o, ['#ffffff', '#ff8ab0', '#bfe6ff'], 1); }
    for (const o of this.things) if (o.on && !o.done && o.kind !== 'whirl' && o.z < from && o.z > to) { o.on = o.m.visible = false; if (o.n) o.n.visible = false; gone(o, ['#8fd8ff', '#ffd21f', '#ffffff'], o.kind === 'tower' ? 5 : 2); }
    this.total += n; return n;
  }
  // Leuchtender Strahl von a nach b, verblasst von selbst
  beam(a, b, w, len = 0.35) { const o = this.beams.find((q) => q.t <= 0) || this.beams[0]; o.t = o.len = len; o.w = w; o.m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); o.m.lookAt(b.x, b.y, b.z); o.m.scale.set(w, w, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)); o.m.visible = true; }
  // Zielraketen kreisen um die Kugel und fliegen kurz vor dem Ziel zu den äußersten Pinguinen
  seek(dt) {
    const live = this.missiles?.filter((q) => q.on); if (!live?.length) return; const b = this.ball.position, S = this.app.sound;
    if (this.state !== 'roll') { live.forEach((q) => { q.on = q.m.visible = false; }); return; }
    if (b.z < -this.len + 17 + this.deck && !live[0].goal) { const up = this.pins.filter((p) => !p.out && !p.hit).sort((p, q) => Math.abs(q.x - this.x) - Math.abs(p.x - this.x)); live.forEach((q, k) => { q.goal = up[k] || up[0] || null; q.t = -k * 0.07; q.from = q.m.position.clone(); if (!q.goal) q.on = q.m.visible = false; }); S.play('launch'); S.play('pew', 1); }
    live.forEach((q, k) => {
      if (!q.on) return; q.m.visible = true;
      if (!q.goal) { const a = this.g.t * 5 + k * 2.094; q.m.position.set(b.x + Math.cos(a) * 0.62 * Math.max(1, this.fat), b.y + 0.28 + Math.sin(a * 2) * 0.08, b.z + Math.sin(a) * 0.62); q.m.rotation.set(-Math.PI / 2, 0, 0); return; }
      q.t += dt / 0.5; const u = clamp(q.t, 0, 1), g = q.goal.b.translation(), y = mix(q.from.y, g.y + 0.1, u) + Math.sin(u * Math.PI) * 1.3, x = mix(q.from.x, g.x, u) + Math.sin(u * Math.PI) * (k - 1) * 0.9, z = mix(q.from.z, g.z, u); q.m.rotation.set(-Math.PI / 2 + (0.5 - u) * 1.1, 0, 0); q.m.position.set(x, y, z);
      if (Math.random() < dt * 60) this.g.fx.sparks.one(x, y, z + 0.3, 0, 0.3, 1, Math.random() < 0.5 ? '#ffb02e' : '#ffffff', 0.3, 0.4, 0);
      if (u >= 1) { q.on = q.m.visible = false; if (!k) this.app.ui.pop(this.i, 'Volltreffer!', '#ff5a4a'); this.blast(g.x, g.z, 0.5, 1, 1); }
    });
  }
  star(o) {
    const S = this.app.sound; o.on = o.m.visible = false; this.total += this.rich ? 2 : 1; this.got++; S.play('coin', Math.min(5, this.got - 1)); this.g.fx.burst(o.x, o.y, o.z, 6, ['#ffd21f', '#fff3a0'], 3, 0.6); this.g.fx.ring(o.x, o.y, o.z, '#ffd21f', 0.8, false, 0.35); this.app.ui.combo(this.i, this.got, 'Sterne');
    if (this.set.grow) { const was = this.fat; this.grow(Math.min(2.1, Math.max(this.fat, 1) + (SNOW * 8) / this.set.stars)); if (was < HEAVY && this.fat >= HEAVY) { this.app.ui.pop(this.i, 'Riesenschneeball!', '#cfeaff'); S.play('rise'); } }
    if (this.got === this.set.stars) { this.total += 5; S.play('sparkle'); this.app.ui.pop(this.i, 'Alle Sterne! +5', '#ffd21f'); }
  }
  // Im Looping fährt die Kugel die Schiene entlang, danach geht es schneller weiter
  ride(dt) {
    const q = this.loop, b = this.body.translation(), r = LOOP - R * this.fat, was = q.a; q.a += ((this.pace * 1.05) / LOOP) * dt * (1 - 0.25 * Math.sin(q.a / 2) ** 2); const end = q.turns * 6.2832, x = damp(b.x, q.o.x, 9, dt);
    if (Math.floor(was / 3.1416) % 2 === 0 && Math.floor(q.a / 3.1416) % 2 === 1) { this.app.sound.play('gate'); this.g.fx.ring(x, LOOP * 2, q.o.z, PADS[q.o.kind].c, 1.8); }
    if (q.a >= end) {
      this.loop = null; this.pace *= 1.1; const n = q.turns > 1 ? 10 : 5; this.total += n; this.body.setGravityScale(1, true); this.body.setTranslation({ x, y: R * this.fat + 0.03, z: q.o.z - 0.3 }, true); this.body.setLinvel({ x: 0, y: 0, z: -this.pace }, true);
      this.app.sound.play('turbo'); this.app.sound.play('sparkle'); this.app.ui.pop(this.i, `${q.turns > 1 ? 'Doppel-Looping' : 'Looping'}! +${n}`, PADS[q.o.kind].c); this.fx(PADS[q.o.kind].c, { x, z: q.o.z }); return;
    }
    const y = LOOP - Math.cos(q.a) * r + 0.03, z = q.o.z - Math.sin(q.a) * r; this.body.setTranslation({ x, y, z }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: -this.pace / R / this.fat, y: 0, z: 0 }, true);
    this.twins.forEach((w, k) => { const a = Math.max(0, q.a - 0.35 * (k + 1)); w.x = x + w.s * 0.3; w.y = LOOP - Math.cos(a) * (LOOP - R) + 0.03; w.z = q.o.z - Math.sin(a) * (LOOP - R); });
  }
  // Feld überrollt. Liefert bei Schanze und Trampolin das Tempo nach oben.
  pad(o, b) {
    const S = this.app.sound, c = PADS[o.kind].c, pop = (text) => this.app.ui.pop(this.i, text, c); this.fx(c, b); this.app.ui.edge(this.i, c); this.g.fx.burst(b.x, 0.4, b.z, 22, [c, '#ffffff'], 5, 0.8);
    if (o.kind === 'ramp') { this.air = 'ramp'; this.total += 3; S.play('launch'); pop('Schanze! +3'); return JUMP; }
    if (o.kind === 'tramp') { this.air = 'tramp'; this.total += 3; S.play('boing'); pop('Trampolin! +3'); return (GRAVITY * (this.len + b.z - 2.9 - this.deck)) / 8 / 2; } // landet genau bei den Pinguinen
    if (o.kind === 'boost') { this.pace *= 1.25; this.power = 1.25; S.play('turbo'); pop('Turbo!'); }
    else if (o.kind === 'big') { this.grow(Math.max(BIG, this.fat)); S.play('rise'); pop('Riesenkugel!'); }
    else if (o.kind === 'loop' || o.kind === 'twist') { this.loop = { o, a: 0, turns: o.kind === 'twist' ? 2 : 1 }; this.body.setGravityScale(0, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); S.play('rise'); }
    else if (o.kind === 'triple') { this.twins = [-1, 1].map((side) => ({ s: side, x: b.x, y: R, z: b.z, roll: 0 })); S.play('sparkle'); S.play('spin'); pop('Dreierkugel!'); }
    else if (o.kind === 'gold') { this.rich = true; S.play('coin', 5); S.play('shield'); pop('Goldrausch! Sterne doppelt'); }
    else if (o.kind === 'freeze') { this.cold = true; S.play('zap'); S.play('sparkle'); pop('Eingefroren!'); this.g.fx.ring(b.x, 0.1, b.z, '#8fe8ff', 6, true, 1); for (const p of this.pins) if (!p.out) this.g.fx.burst(p.x, 0.6, p.z, 3, ['#d8f8ff', '#8fe8ff'], 2, 0.6); }
    else if (o.kind === 'shield') { this.guard = 3; S.play('shield'); pop('Schutzblase!'); }
    else if (o.kind === 'bolt') { this.volt = true; S.play('zap'); S.play('thunder'); pop('Blitzkugel!'); }
    else if (o.kind === 'seek') { this.missiles.forEach((q) => Object.assign(q, { on: true, goal: null })); S.play('launch'); pop('Zielraketen!'); }
    else if (o.kind === 'jet') { this.jet = o.exit.z; this.air = 'jet'; this.body.setGravityScale(0, true); this.total += 3; S.play('launch'); S.play('turbo'); pop('Raketenkugel! +3'); return 5; }
    else if (o.kind === 'coaster' || o.kind === 'cannon') { this.fly = { o, k: 0, x: b.x }; this.body.setGravityScale(0, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); if (o.kind === 'cannon') { S.play('boom'); this.app.jolt(0.7); this.g.fx.flash(o.x, 1.5, o.z - 1.1, '#ffb02e', 1.6, 0.25); this.g.fx.burst(o.x, 1.5, o.z - 1.1, 26, ['#ffffff', '#ffb02e', '#b8b0c8'], 7, 1); pop('Bumm!'); } else S.play('rise'); }
    else if (o.kind === 'laser') {
      const end = Math.max(b.z - 26, -this.len + 7), n = this.wipe(b.z, end); let m = 0; for (const q of this.targets) if (q.on && q.z < b.z && q.z > end) { q.on = false; q.fall = 0.6; m += 3; this.hits++; } this.total += m; this.beam({ x: b.x, y: 0.5, z: b.z - 0.3 }, { x: mix(b.x, this.x, 0.8), y: 0.5, z: end }, 0.5, 0.6); S.play('zap'); S.play('blast'); this.app.jolt(0.4); pop(n + m ? `Laser! +${n + m}` : 'Laser!');
    }
    else if (o.kind === 'magnet') { this.magnet = true; S.play('shield'); pop('Sternenmagnet!'); }
    else if (o.kind === 'tnt') { // sprengt die Mauer, in der die Kiste steht
      const near = this.blocks.filter((q) => q.on && Math.abs(q.z - o.z) < 4); near.forEach((q) => { q.on = q.m.visible = false; this.g.fx.burst(q.x, 0.5, q.z, 14, ['#ffffff', '#bfe6ff', '#ff8a1f'], 7, 1); }); const n = 3 + near.length; this.total += n; this.pace *= 1.08; this.blast(o.x, o.z, 1.6); S.play('boom'); pop(`TNT! +${n}`); return 2.2;
    } else if (o.kind === 'warp') {
      for (const q of this.stars) if (q.on && q.z < b.z && q.z > o.exit.z) this.star(q); this.total += 3; S.play('zap'); S.play('gate'); pop('Portal! +3'); this.body.setTranslation({ x: o.exit.x, y: R * this.fat + 0.03, z: o.exit.z - 0.2 }, true); this.body.setLinvel({ x: 0, y: 0, z: -this.pace }, true);
      this.g.fx.flash(o.exit.x, 0.8, o.exit.z, '#46e6ff', 1.1, 0.2); this.g.fx.ring(o.exit.x, 0.8, o.exit.z - 0.4, '#46e6ff', 2.4); this.g.fx.burst(o.exit.x, 0.7, o.exit.z, 26, ['#46e6ff', '#b26bff', '#ffffff'], 6, 0.9); this.twins.forEach((w) => { w.x = o.exit.x; w.z = o.exit.z; });
    }
    return 0;
  }
  swing(o) { return Math.sin(Math.sin(this.clock * 1.9 + o.p) * 0.52) * 2.72; } // Auslenkung des Pendels zur Seite
  grow(k) { this.fat = k; this.hull.setRadius(R * k); const b = this.body.translation(); if (k > 1) this.body.setTranslation({ x: b.x, y: R * k + 0.03, z: b.z }, true); }
  // Nach jedem Rechenschritt: Wer berührt wen? Angestoßene Pinguine fliegen los und können die nächsten mitreißen.
  collide() {
    if (this.state !== 'roll') return; const b = this.body.translation(), fat = R * this.fat; if (b.z > -this.len + 6 + this.deck) return;
    const up = this.pins.filter((p) => !p.out && !p.hit), at = new Map(this.pins.map((p) => [p, p.b.translation()])), live = this.bombs.filter((o) => o.on);
    const near2 = (a, q) => Math.hypot(a.x - q.x, a.z - q.z), near = (a, q, r) => near2(a, q) < r;
    for (const p of up) { const a = at.get(p); if (near(a, b, fat + 0.21 * p.k) && b.y - a.y < fat + 0.3 * p.k) this.launch(p, b, this.power * (this.fire ? 1.2 : 1), up, at); else for (const q of this.twins) if (!p.hit && near(a, q, R + 0.2 * p.k) && q.y - a.y < R + 0.3 * p.k) this.launch(p, q, this.power, up, at); }
    if (this.volt && this.pins.some((p) => p.hit && !p.out)) { // Der Blitz springt vom ersten Getroffenen zu den nächsten vier
      this.volt = false; let a = at.get(this.pins.find((p) => p.hit && !p.out)); const rest = up.filter((p) => !p.hit); this.app.sound.play('thunder'); this.app.sound.play('zap'); this.app.jolt(0.6); this.app.ui.pop(this.i, 'Blitz!', '#ffe94a');
      for (let k = 0; k < (this.deck ? 3 : 4) && rest.length; k++) { rest.sort((p, q) => near2(at.get(p), a) - near2(at.get(q), a)); const p = rest.shift(), c = at.get(p); this.beam({ x: a.x, y: 0.6, z: a.z }, { x: c.x, y: 0.6, z: c.z }, 0.2, 0.45); this.g.fx.flash(c.x, 0.6, c.z, '#ffe94a', 0.9, 0.25); this.g.fx.burst(c.x, 0.6, c.z, 10, ['#ffe94a', '#ffffff'], 5, 0.7); this.launch(p, null, 1, [], at, { x: (Math.random() - 0.5) * 5, y: 5, z: -2.5 }); a = c; }
    }
    for (const f of this.pins) {
      if (!f.hit || f.out) continue; const a = at.get(f), v = f.b.linvel(), fast = Math.hypot(v.x, v.z);
      if (fast > 2 && !(this.deck && (f.spent || this.relay < 1))) for (const p of up) { const q = at.get(p); if (!p.hit && near(a, q, 0.36 * p.k) && Math.abs(a.y - q.y) < 0.6 * p.k) { this.launch(p, a, Math.min(1, 0.45 + fast / 16), up, at); if (this.deck) { f.spent = p.spent = true; this.relay--; } // Auf der breiten Bahn reißt jeder höchstens einen mit und nur wenige je Wurf, sonst fielen alle auf einmal
        if (Math.abs(q.x - f.from) > 0.85 && !this.combo) { this.combo = true; this.total += 3; this.app.sound.play('sparkle'); this.app.ui.pop(this.i, 'Billard! +3', '#7dff9a'); this.g.fx.ring(q.x, 0.5, q.z, '#7dff9a', 1.6); } if (this.deck) break; } }
      const side = Math.sign(a.x - this.x); // Flipper-Banden schleudern zurück, am liebsten zu einem, der noch steht
      if (this.flips && f.bounce < 2 && Math.abs(a.x - this.x) > this.W / 2 - 0.22 && v.x * side > 0.5 && a.y < 1.3 && a.z > -this.len + 0.4 && a.z < -this.len + 3.6 + this.deck) {
        f.bounce++; f.from = a.x; const to = up.filter((p) => !p.hit).map((p) => at.get(p))[0], l = to ? Math.hypot(to.x - a.x, to.z - a.z) : 1;
        f.b.setLinvel(to && l > 0.3 ? { x: ((to.x - a.x) / l) * 9, y: 1.4, z: ((to.z - a.z) / l) * 9 } : { x: -side * 7, y: 2.5, z: v.z * 0.6 }, true); this.app.sound.play('boing'); this.flips[side < 0 ? 0 : 1].userData.lit = 1; this.g.fx.ring(a.x, a.y, a.z, '#ff3d9a', 1.4); this.g.fx.burst(a.x, a.y, a.z, 10, ['#ff3d9a', '#ffd21f'], 4, 0.6);
      }
      for (const o of live) if (o.on && fast > 2 && near(a, o, 0.4) && a.y < 0.9) this.bang(o);
    }
    for (const o of live) if (o.on && ((near(b, o, fat + 0.22) && b.y < 0.6 + fat) || this.twins.some((q) => near(q, o, R + 0.22)))) this.bang(o);
  }
  launch(p, from, power, up, at, v = null) {
    const a = at.get(p); if (p.ice) { this.crack(p, a); return; } p.hit = true; p.shape.setCollisionGroups(FLY); p.from = a.x; v ||= kick(a, from, up.filter((q) => !q.hit).map((q) => at.get(q)), power); const k = 1 / Math.sqrt(p.k), r = () => (Math.random() - 0.5) * 16;
    p.b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); p.b.setAngvel({ x: v.z * 1.2 + r() * 0.4, y: r(), z: -v.x * 1.6 }, true);
  }
  // Alles im Umkreis fliegt in die Luft
  blast(x, z, size, power = 1, most = 3) {
    const at = new Map(this.pins.map((p) => [p, p.b.translation()])), far = (p) => Math.hypot(at.get(p).x - x, at.get(p).z - z), some = this.deck ? this.pins.filter((p) => !p.out && !p.hit).sort((p, q) => far(p) - far(q)).slice(0, most) : this.pins; // auf der breiten Bahn trifft jeder Knall nur die nächsten
    for (const p of some) { const a = at.get(p), dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz) || 0.1; if (p.out || p.hit || d > size) continue; const f = (1.25 - d / size / 2) * power; this.launch(p, null, 1, [], at, { x: (dx / d) * 5 * f, y: 5.5 * f, z: (dz / d) * 5 * f - 1.5 }); }
    this.app.sound.play('blast'); this.app.jolt(this.g.lanes.length > 1 ? 0.6 : 1); this.g.fx.flash(x, 0.5, z, '#ffb02e', 1.1, 0.15); this.g.fx.ring(x, 0.1, z, '#ffb02e', size * 1.6, true, 0.6); this.g.fx.burst(x, 0.5, z, 26, ['#ffd21f', '#ff7a1f'], 9, 0.9);
  }
  // Eine Kiste oder ein Fass geht hoch und zündet gleich darauf, was daneben steht
  bang(o, chain = 0) {
    if (!o.on) return; o.on = false; const n = chain ? 5 : 3; this.total += n; this.app.ui.pop(this.i, `${chain ? 'Kettenreaktion' : o.kind === 'tnt' ? 'TNT' : 'Knallfass'}! +${n}`, '#ffb02e'); this.app.sound.play('boom'); this.blast(o.x, o.z, o.kind === 'tnt' ? 1.25 : 1.9);
    for (const q of this.bombs) if (q.on && Math.hypot(q.x - o.x, q.z - o.z) < 2.6 && !this.fuses.some((f) => f.o === q)) this.fuses.push({ o: q, t: 0.22, chain: chain + 1 });
  }
  land(b) {
    const how = this.air; this.air = ''; this.g.fx.ring(b.x, 0.08, b.z, '#ffffff', 1.8, true, 0.5); this.g.fx.burst(b.x, 0.15, b.z, 16, ['#ffffff', '#bfe6ff'], 4, 0.8);
    if (how === 'tramp') { this.app.ui.pop(this.i, 'Bombe!', '#7dff9a'); this.blast(b.x, b.z - 0.3, 1.05, 0.9); } else { this.app.sound.play('wumms'); this.app.jolt(0.35); }
  }
  fx(c, b) { this.g.fx.ring(b.x, 0.45, b.z - 0.3, c, 1.6); this.g.fx.flash(b.x, 0.45, b.z - 0.3, c, 1.3, 0.3); }
  // Die Strömung wechselt alle paar Sekunden die Seite
  flowAt() { return Math.sin(this.g.t * 0.9 + this.i); }
  throwBall(e) {
    const sp = (this.pace = (this.app.easy ? 9 : 10.5) + e.power * 2.5 + (this.g.n > 10 ? 3 + (this.g.n - 10) * 0.1 : (this.g.n - 1) / 3)), vx = clamp(e.side, -1, 1) * 0.5; this.throws++; this.cracked = false; this.relay = Math.round(this.many * 0.32); this.steer = this.aim / this.E; this.slow = 0; this.air = ''; this.power = 1; this.combo = this.magnet = this.rich = this.cold = this.volt = false; this.guard = this.jet = 0; this.loop = this.fly = null; this.missiles?.forEach((q) => { q.on = q.m.visible = false; }); this.twins = []; this.body.setGravityScale(1, true); this.grow(1); const left = this.pins.filter((p) => !p.out).map((p) => p.x); this.wide = this.shot > 0 && left.length > 1 && Math.max(...left) - Math.min(...left) > 1;
    this.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    this.body.setTranslation({ x: this.x + this.aim, y: R + 0.04, z: -0.5 }, true);
    this.body.setLinvel({ x: vx, y: 0, z: -sp }, true); this.body.setAngvel({ x: -sp / R, y: 0, z: 0 }, true);
    this.state = 'roll'; this.rollT = 0; this.hitT = 0; this.release = 0.45;
    this.app.sound.play('swing'); this.app.sound.play('roll'); this.g.fx.ring(this.x + this.aim, 0.06, -0.6, HEROES[this.i].color, 1.6, true); this.struck = false;
  }
  // Die Pinguine rutschen gemeinsam hin und her, bis die Kugel kurz vor ihnen ist
  slide(dt) {
    const f = this.form; if (!(f.slide || f.spin) || (this.state === 'roll' && this.body.translation().z < -this.len + 4.6 + this.deck) || this.state === 'show' || this.state === 'done') return;
    if (this.cold) return; this.slideT += dt;
    if (f.spin) { const w = this.slideT * f.spin * this.set.pace; this.pins.forEach((p, k) => { if (p.down || p.out || p.still) return; const q = f.ring?.[k]; if (q) { const a = q.w + w * q.turn; p.x = this.x + Math.cos(a) * q.x; p.z = -this.len + 1.3 + this.deck - Math.sin(a) * q.z; p.b.setTranslation({ x: p.x, y: (PH * p.k) / 2, z: p.z }, false); return; } const a = k * 0.628 + w; p.x = this.x + Math.cos(a) * 1.02; p.z = -this.len + 1.45 - Math.sin(a) * 0.88; p.b.setTranslation({ x: p.x, y: (PH * p.k) / 2, z: p.z }, false); }); return; }
    const dx = Math.sin(this.slideT * f.pace * this.set.pace) * f.slide;
    for (const o of this.bombs) if (o !== this.barrel) { o.x = clamp(o.home + dx, this.x - this.W / 2 + 0.2, this.x + this.W / 2 - 0.2); o.m.position.x = o.x; }
    for (const p of this.pins) if (!p.down && !p.out && !p.still) { p.x = p.home + dx * (f.turn ? f.turn(this.pins.indexOf(p)) : 1); p.b.setTranslation({ x: p.x, y: (PH * p.k) / 2, z: p.z }, false); }
  }
  fallen(p) { if (p.ice || p.held) return false; if (p.hit) return true; const q = p.b.rotation(), up = 1 - 2 * (q.x * q.x + q.z * q.z), t = p.b.translation(); return up < 0.8 || t.y < (PH * p.k) / 2 - 0.12 || Math.hypot(t.x - p.x, t.z - p.z) > 0.6; }

  update(dt, t, playing) {
    const m = this.motion, ui = this.app.ui, S = this.app.sound, H = this.hero;
    const events = m.take(); if (!this.cold) this.clock += dt; this.slide(dt);
    let cue = '';
    if (this.state === 'aim') {
      const lim = this.W / 2 - R - 0.03;
      this.aim = damp(this.aim, clamp(m.offset * 1.5, -lim, lim), 7, dt);
      this.wait -= dt;
      const th = events.find((e) => e.type === 'throw');
      if (playing && this.wait <= 0) { cue = m.present ? 'throw' : 'lost'; if (th) { this.throwBall(th); cue = ''; } }
    } else if (this.state === 'roll') {
      this.rollT += dt; this.guide(dt); if (playing && this.throws < (this.g.n > 10 ? 2 : 4) && this.rollT < 3) cue = m.present ? 'steer' : 'lost';
      const b = this.body.translation(), v = this.body.linvel(), sp = Math.hypot(v.x, v.z); if (this.air && v.y <= 0 && b.y < R * this.fat + 0.1) this.land(b);
      for (const p of this.pins) if (!p.down && !p.out && this.fallen(p)) { p.down = true; S.play('pin', Math.random()); if (Math.random() < 0.5) S.play('squeak', Math.random()); const q = p.b.translation(); this.g.fx.burst(q.x, 0.5, q.z, 5, ['#ffffff', '#bfe6ff'], 3.5, 0.7); this.hitT ||= this.rollT;
        if (p.gold) { const n = GOLD * (p.king ? 2 : 1); this.total += n; S.play('sparkle'); ui.pop(this.i, `${p.king ? 'König umgeworfen!' : 'Goldkrone!'} +${n}`, '#ffd21f'); this.g.fx.burst(q.x, 0.9, q.z, 14, ['#ffd21f', '#fff6c0'], 6, 0.8); }
        if (!this.struck) { this.struck = true; S.play('punch', 0.7); this.g.fx.flash(q.x, 0.5, q.z + 0.3, '#6fc4ff', 0.8, 0.15); this.g.fx.ring(q.x, 0.08, q.z, '#4fa8ff', 2.6, true, 0.7); this.app.jolt(this.g.lanes.length > 1 ? 0.35 : 0.7); if (this.g.lanes.length === 1) this.app.slowmo(0.35, 1.1); } }
      const inPit = b.z < -this.len - 0.4 || b.y < -0.5;
      for (const f of [...this.fuses]) if ((f.t -= dt) <= 0) { this.fuses.splice(this.fuses.indexOf(f), 1); this.bang(f.o, f.chain); }
      if (b.z < -this.len + 3.6 + this.deck) this.twins.forEach((q) => { q.z -= this.pace * dt; if (q.z < -this.len - 0.3) q.y -= dt * 5; });
      if (sp < 0.5 && !this.loop && !this.fly && !inPit && b.z < -this.len + 3.6 + this.deck) this.body.applyImpulse({ x: 0, y: 0, z: -3 }, true);
      if ((inPit && this.rollT > 1.2 && (this.pitT = (this.pitT || 0) + dt) > (this.hitT ? (this.pins.some((p) => p.hit && !p.out && p.b.translation().y > -0.4 && Math.hypot(p.b.linvel().x, p.b.linvel().z) > 2) ? 2.8 : 1.4) : 0.6)) || this.rollT > (18 * this.len) / 66) { this.pitT = 0; this.count(); }
    } else if (this.state === 'show') {
      this.wait -= dt;
      if (this.wait <= 0) this.nextShot();
    }
    this.release = Math.max(0, (this.release || 0) - dt);
    ui.cue(this.i, this.state === 'done' ? '' : cue);
    ui.p[this.i].h.classList.toggle('high', !!this.struck && this.state !== 'aim'); // Texte nach oben, solange die Pinguine fliegen
    ui.score(this.i, this.total); 
    if (playing && (this.state !== 'show' || this.wait < 1) ) this.level.update(this.total); // erst das Ergebnis zeigen, dann den Stern

    // Figur und Ball
    H.root.position.set(this.x + this.aim - 0.55, 0, 1.0);
    if (this.state === 'done') { H.root.rotation.y = damp(H.root.rotation.y, 0.2, 5, dt); H.cheer(dt, t); }
    else if (this.state === 'show' && this.good) { H.root.rotation.y = damp(H.root.rotation.y, 0.2, 7, dt); H.cheer(dt, t); }
    else { H.root.rotation.y = damp(H.root.rotation.y, Math.PI, 8, dt); H.mimic(dt, m, t, true); }
    if (this.state === 'aim') {
      this.ball.visible = true; this.ball.position.set(this.x + this.aim, R + 0.02, -0.1); this.ball.rotation.set(0, t * 0.6, 0);
      this.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); this.body.setNextKinematicTranslation(this.ball.position);
    } else if (this.state === 'roll') { const p = this.body.translation(), q = this.body.rotation(); this.ball.position.set(p.x, p.y, p.z); this.ball.quaternion.set(q.x, q.y, q.z, q.w); }
    this.ball.scale.setScalar(damp(this.ball.scale.x, this.fat, 9, dt));
    for (const o of this.pads) { const hop = (o.pop = damp(o.pop || 0, o.on ? 0 : 1, 7, dt)); if (o.used) continue; o.m.visible = o.on || !TAKEN.includes(o.kind); if (o.kind !== 'tnt' && TAKEN.includes(o.kind)) o.m.rotation.y = !['big', 'triple'].includes(o.kind) ? Math.sin(t * 2) * 0.6 : t * 1.5;
      else if (o.kind === 'tnt') { o.m.scale.setScalar(1 + Math.max(0, Math.sin(t * 7)) * 0.06); if (o.on && Math.random() < dt * 16) this.g.fx.sparks.one(o.x + 0.12, 0.98, o.z, Math.random() - 0.5, 1.3, 0, '#ffd21f', 0.2, 0.4, 0); }
      else if (o.kind === 'warp') { if (Math.random() < dt * 20) { const w = Math.random() * 6.28, q = Math.random() < 0.5 ? o : o.exit; this.g.fx.sparks.one(q.x + Math.cos(w) * 0.8, 0.82 + Math.sin(w) * 0.8, q.z, -Math.cos(w), -Math.sin(w), 0, '#d8b0ff', 0.2, 0.7, 0); } } else if (o.kind === 'tramp') { if (o.on && o.sway) o.m.position.x = o.x = o.home + Math.sin(t * 1.4) * o.sway; o.m.scale.set(1, o.on ? 1 + Math.sin(t * 5) * 0.12 : 1 + Math.sin(hop * 9) * 0.6 * (1 - hop), 1); } }
    for (const o of this.bombs) { o.m.visible = !!o.on; if (o.on) { o.m.rotation.z = Math.sin(t * 9 + o.z) * 0.03; if (Math.random() < dt * 14) this.g.fx.sparks.one(o.x + 0.08, 0.72, o.z, (Math.random() - 0.5), 1.2, 0, '#ffd21f', 0.16, 0.4, 0); } }
    for (const o of this.targets) if (o.on) { o.x = clamp(o.home + Math.sin(this.clock * 1.25 + o.p) * o.move * this.s, this.x - 1.2 * this.s, this.x + 1.2 * this.s); o.m.position.set(o.x, 0, o.z); o.m.rotation.z = Math.cos(this.clock * 1.25 + o.p) * 0.12; } else if (o.fall > 0) { o.fall -= dt; o.m.rotation.x = Math.max(-1.5, o.m.rotation.x - dt * 9); o.m.visible = o.fall > 0; }
    for (const o of this.hammers) if (o.on) o.m.rotation.z = Math.sin(this.clock * 1.9 + o.p) * 0.52;
    for (const o of this.things) if (o.on) {
      const c = this.clock + o.p;
      if (o.kind === 'gate') { const g = gapAt(o.home - this.x, c, this.W), l = g - GATE + this.W / 2, q = this.W / 2 - g - GATE; o.m.scale.x = Math.max(0.05, l); o.m.position.x = this.x - this.W / 2 + l / 2; o.n.scale.x = Math.max(0.05, q); o.n.position.set(this.x + this.W / 2 - q / 2, 0, o.z); }
      else if (o.kind === 'spin') o.m.rotation.y = c * 1.7;
      else if (o.kind === 'whirl') { o.x = clamp(o.home + Math.sin(c * 0.9) * 0.6 * this.s, this.x - 1.1 * this.s, this.x + 1.1 * this.s); o.m.position.x = o.x; o.m.rotation.y = -c * 9; o.m.rotation.z = Math.sin(c * 3) * 0.1; }
    }
    this.seek(dt); this.beams?.forEach((o) => { if (o.t > 0) { o.t -= dt; const k = Math.max(0.02, o.t / o.len) * o.w * (0.8 + Math.random() * 0.4); o.m.scale.x = o.m.scale.y = k; o.m.visible = o.t > 0; } });
    if (this.bubble) { this.bubble.visible = this.guard > 0 && this.state === 'roll'; this.bubble.position.copy(this.ball.position); this.bubble.scale.setScalar(this.fat * (1 + Math.sin(t * 8) * 0.05)); this.bubble.rotation.set(t * 2, t * 3, 0); }
    if (this.flare) { this.flare.visible = !!this.jet && this.state === 'roll'; this.flare.position.copy(this.ball.position); this.flare.scale.set(this.fat, this.fat, this.fat * (1 + Math.random() * 0.5)); }
    if (this.volt && this.state === 'roll' && Math.random() < dt * 40) this.g.fx.sparks.one(this.ball.position.x + (Math.random() - 0.5) * 0.7, this.ball.position.y + (Math.random() - 0.5) * 0.7, this.ball.position.z, 0, 0, -this.pace, '#ffe94a', 0.35, 0.15, 0);
    this.twinMeshes?.forEach((m, k) => { const q = this.twins[k]; m.visible = !!q && this.state === 'roll' && q.y > -1; if (q) { m.position.set(q.x, q.y, q.z); m.rotation.x -= (this.pace / R) * dt; } });
    this.flips?.forEach((m) => { m.userData.lit = damp(m.userData.lit || 0, 0, 6, dt); m.scale.set(1 + m.userData.lit * 1.6, 1 + m.userData.lit * 0.3, 1); });
    // Der Pfeil zeigt vor dem Wurf die Richtung, danach sofort, wohin die Kugel gelenkt wird
    const led = this.state === 'roll' && this.ball.position.z > -this.len + 6 + this.deck; this.arrow.visible = led || (this.state === 'aim' && this.wait <= 0 && playing);
    if (led) this.arrow.position.set(this.x + this.steer * this.E, 0.03, this.ball.position.z - 1.3); else this.arrow.position.set(this.x + this.aim, 0.03, -0.4 - Math.abs(Math.sin(t * 4)) * 0.25);
    for (const p of this.pins) {
      if (p.out) continue;
      const a = p.b.translation(), q = p.b.rotation();
      p.drop = Math.max(0, (p.drop || 0) - dt * 1.6);
      p.m.position.set(a.x, a.y + p.drop * p.drop * 9, a.z); p.m.quaternion.set(q.x, q.y, q.z, q.w);
      if (!p.down && !p.ice && this.state === 'aim') { p.m.rotation.set(0, Math.sin(t * 1.3 + p.x * 9) * 0.25, Math.sin(t * 5 + p.x * 7 + p.z * 5) * 0.05); }
    }
    if (this.cubes) {
      const iced = this.pins.filter((p) => p.ice && !p.out), at = new THREE.Matrix4();
      this.cubes.forEach((m, top) => { m.count = iced.length; iced.forEach((p, k) => { const q = p.m.position; at.makeScale(top ? 0.5 : 0.46, top ? 0.09 : 0.92, top ? 0.5 : 0.46).setPosition(q.x, q.y + (top ? 0.54 : 0.06), q.z); m.setMatrixAt(k, at); }); m.instanceMatrix.needsUpdate = true; });
    }
    for (const o of this.stars) if (o.on) { if (this.magnet || this.jet) o.m.position.x = o.x; o.m.scale.setScalar(damp(o.m.scale.x, this.rich ? 1.5 : 1, 6, dt)); o.m.rotation.y = t * 3 + o.z; o.m.position.y = o.y + Math.sin(t * 3 + o.z) * 0.05; }
    if (this.ring) { this.flame.rotation.y = Math.sin(t * 2) * 0.5; if (Math.random() < dt * 18) this.g.fx.sparks.one(this.ring.x + (Math.random() - 0.5) * 0.5, 0.5, this.ring.z, 0, 1.4, 0, '#ff7a1f', 0.22, 0.6, 0); }
    for (const o of this.blocks) if (o.on && o.move) { o.x = clamp(o.home + Math.sin(this.clock * 1.5 + o.p) * o.move, this.x - 1.3 * this.s, this.x + 1.3 * this.s); o.m.position.set(o.x, Math.abs(Math.sin(this.clock * 6 + o.p)) * 0.07, o.z); o.m.rotation.z = Math.cos(this.clock * 6 + o.p) * 0.1; }
    for (const o of this.holes) { o.m.visible = o.on; if (o.on) o.m.rotation.y = -t * 3; }
    if (this.set.flow && Math.random() < dt * 40) { const f = this.flowAt(); this.g.fx.sparks.one(this.x - Math.sign(f) * 1.5 + (Math.random() - 0.5), 0.15, this.camP.z - 3 - Math.random() * 16, f * 3.4, 0.05, 0, '#e8fbff', 0.13, 0.8, 0); }
    const crowned = this.pins.filter((p) => p.gold && !p.out); this.crowns.forEach((c, k) => { const p = crowned[k]; c.visible = !!p; if (p) { c.position.copy(p.m.position); c.quaternion.copy(p.m.quaternion); c.scale.setScalar(p.k); } });
    // Leuchtspur der Kugel: Schneeglitzer, bei der Feuerkugel Flammen
    if (this.state === 'roll' && this.ball.position.y > 0) { const b = this.ball.position; for (let k = 0; k < (this.fire ? 3 : 1); k++) if (Math.random() < dt * 45) this.g.fx.sparks.one(b.x + (Math.random() - 0.5) * 0.3, b.y + (Math.random() - 0.5) * 0.3, b.z + 0.2, (Math.random() - 0.5) * 0.8, this.fire ? 1.4 : 0.6, 0.5, this.fire ? ['#ff5a1f', '#ffb02e', '#ffd21f'][k] : k % 2 ? HEROES[this.i].color : '#cfeaff', this.fire ? 0.42 : 0.2, 0.55, 0); }
    if (this.party > 0 && (this.boom = (this.boom || 0) - dt) < 0) { this.boom = 0.3; this.party--; const c = ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a'][Math.floor(Math.random() * 4)], x = this.x + (Math.random() - 0.5) * 7, y = 4 + Math.random() * 2; S.play('boom'); this.g.fx.sparks.burst(x, y, -this.len - 3, 44, [c, '#ffffff'], 6, 2.2); this.g.fx.flash(x, y, -this.len - 3, c, 2, 0.3); }
    // Kamera folgt der Kugel
    const bz = this.loop ? this.loop.o.z + 1.9 : this.ball.position.z, roll = this.state === 'roll' || this.state === 'show', split = this.g.lanes.length > 1;
    const high = roll && this.struck ? 1 : 0; // Beim Aufprall etwas höher und weiter weg, damit man alle fliegen sieht
    const target = roll ? new THREE.Vector3(this.x + (this.ball.position.x - this.x) * 0.45, 2.3 + Math.max(0, this.ball.position.y - 0.5) * 0.45 + high * 0.7 + this.high * 3.1, Math.max(bz + 3.2 + this.high * 1.9, -this.len + 6.2 + this.deck + (this.s - 1) * 2.4 + this.high * 1.4 + high)) : new THREE.Vector3(this.x, (split ? 2.9 : 2.6) + this.high * 2.9, (split ? 5.6 : 4.8) + this.high * 1.6);
    const look = roll ? new THREE.Vector3(this.x + (this.ball.position.x - this.x) * 0.3, 0.35 + high * 0.5, Math.max(bz - 7 - this.high * 2, -this.len - 1 + this.high * 2)) : new THREE.Vector3(this.x, 0.75, -6 - this.high * 3);
    if (this.loop) { const q = this.loop.o; target.set(this.x + (split ? 2.6 : 4.2), split ? 2.6 : 2.3, q.z + (split ? 5.4 : 4.6)); look.set(this.x + (split ? 0.2 : 0.4), LOOP * 0.95, q.z - 0.6); } // im Looping von der Seite, damit man die Kugel oben sieht
    this.camP.lerp(target, 1 - Math.exp(-(roll ? 6 : 2.6) * dt)); this.camL.lerp(look, 1 - Math.exp(-(roll ? 6 : 4) * dt));
    this.cam.position.copy(this.camP); this.cam.lookAt(this.camL); this.cam.fov = split ? 58 : 46; this.cam.updateProjectionMatrix();
  }

  count() {
    const now = this.pins.filter((p) => p.down).length, hit = now - this.downBefore, S = this.app.sound, ui = this.app.ui;
    this.downBefore = now; this.good = false;
    const full = now === this.many, strike = full && this.shot === 0, spare = full && this.shot > 0;
    const extra = this.set.tries > 2 && this.shot === 1 ? 10 : 5; // wer bei drei Würfen schon im zweiten abräumt, bekommt mehr
    const pts = strike ? this.many * 2 : spare ? hit + extra : hit;
    const split = spare && this.wide ? 10 : 0; this.total += pts + split; this.frames[this.round] = (this.frames[this.round] || 0) + pts;
    if (strike || spare) {
      this.good = true; if (strike) this.strikes++;
      ui.pop(this.i, strike ? `Strike! +${this.many * 2}` : split ? `Split geräumt! +${10 + extra}` : `Alle weg! +${extra}`, '#ffd21f'); S.play('win'); S.play('cheer'); ui.edge(this.i, '#ffd21f'); this.party = strike ? 6 : 3; S.say(strike ? 'Strike!' : 'Alle umgeworfen!');
      this.g.fx.burst(this.x, 1.5, -this.len + 3, 110, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#fff'], 9, 1.3);
    } else ui.pop(this.i, hit ? `${hit} ${hit === 1 ? 'Pinguin' : 'Pinguine'}!${this.many > 10 && this.shot < this.set.tries - 1 ? ` Noch ${this.many - now}` : ''}` : this.cracked ? `Eis weg! Noch ${this.many - now}` : 'Knapp vorbei!', '#ffffff');
    ui.combo(this.i, 0); this.state = 'show'; this.wait = this.good ? 2.8 : 1.5; this.clear = full || this.shot === this.set.tries - 1;
  }
  tell() { this.app.ui.frames(this.i, Math.min(this.round + 1, this.set.rounds), this.set.rounds, this.set.tries > 2 && this.round < this.set.rounds ? `Wurf ${this.shot + 1} von ${this.set.tries}` : ''); }
  nextShot() {
    if (this.clear) { this.round++; this.shot = 0; } else this.shot++;
    this.tell();
    if (this.round >= this.set.rounds) { this.state = 'done'; this.ball.visible = false; this.body.setTranslation({ x: this.x, y: -20, z: 40 }, true); this.body.sleep(); return; }
    this.rack(this.clear); this.place(); this.state = 'aim'; this.wait = 0.7; this.motion.take();
  }
  render(r) { bend.value.set(0, 0); this.g.sky.position.z = this.camP.z; this.g.light.follow(this.g.lanes.length > 1 ? this.x : 0, this.camP.z - 9); const far = this.g.n > 10 ? this.g.lanes.flatMap((l) => l.beyond(this.camP.z - 60 - this.high * 15, l === this)) : []; far.forEach((m) => (m.visible = false)); r.render(this.g.scene, this.cam); far.forEach((m) => (m.visible = true)); }
  // Was auf der langen Bahn noch im Dunst liegt, wird nicht gezeichnet. Die eigenen Pinguine bleiben immer zu sehen.
  beyond(z, own) { return [...this.stars, ...this.blocks, ...this.pads, ...this.holes, ...this.targets, ...this.hammers, ...this.hammers.map((o) => ({ m: o.frame })), ...this.things, ...this.things.filter((o) => o.n).map((o) => ({ m: o.n })), ...(own ? [] : [...this.pins, ...this.bombs])].map((o) => o.m).filter((m) => m.visible && m.position.z < z); }
}

export default class BowlingGame {
  static id = 'bowling'; static title = 'Pinguin-Bowling'; static song = 'bowling';
  static how = [['throw', 'Arm hochschwingen wirft'], ['steer', 'Arm zeigen oder zur Seite lehnen lenkt die Kugel'], ['ball2', 'Sterne sammeln, Schneemännern ausweichen']];
  static load = loadPhysics;
  constructor(app, id) {
    this.n = stageOf(id); this.song = `bowling${this.n}`; const L = (this.land = LANDS[this.n - 1]), LEN = (this.len = lengthOf(this.n)), long = LEN / 66, W = (this.W = widthOf(this.n)), deck = this.n < BROAD ? 0 : 0.5 + (pinsOf(this.n) - 10) * 0.06; app.sound.heat = Math.min(0.9, (this.n - 1) / 12);
    this.app = app; this.t = 0; this.over = false; this.acc = 0;
    const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color(L.back); s.fog = new THREE.Fog(L.fog, 30, 125);
    this.light = sun(s, { sky: L.light[0], ground: L.light[1], color: L.light[2], power: L.light[3], ambient: L.light[4], size: 13 }); this.light.follow(0, -6);
    this.sky = backdrop(s, `assets/sky-${L.sky}.jpg`, { radius: 120, height: 103, y: (L.horizon - 0.5) * 103 + 4, arc: Math.PI * 1.15 });
    if (L.tint) this.sky.material.color.set(L.tint); if (L.flip) this.sky.scale.x = -1;
    this.world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 }); this.world.timestep = STEP;
    this.pinGeo = penguinGeo(); this.pinGeo.userData.keep = true;
    const n = app.count, xs = n === 2 ? [-1, 1].map((k) => k * (5.4 + W / 2)) : [0];
    const fixed = (hx, hy, hz, x, y, z, fr = 0.12, re = 0.1) => this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(fr).setRestitution(re));
    const deco = [];
    for (const x of xs) {
      fixed(W / 2, 0.25, (LEN + 5) / 2, x, -0.25, -(LEN - 5) / 2 - 0.2);
      fixed(W / 2 + 0.6, 0.1, 2, x, -1.1, -LEN - 2.2, 0.9); fixed(W / 2 + 0.7, 1.6, 0.1, x, 0.4, -LEN - 2.6, 0.6, 0.05);
      const c0 = HEROES[xs.indexOf(x)], bump = app.easy ? 0.24 : 0.12, bz = -LEN / 2 - 0.2;
      for (const k of [-1, 1]) { fixed(0.09, app.easy ? 0.6 : 0.02, LEN / 2, x + k * (W / 2 + 0.09), app.easy ? 0.4 : 0.0, bz, 0.02, 0.4); fixed(0.06, 1.2, 3.2 + deck / 2, x + k * (W / 2 + 0.24), 0.6, -LEN + 0.6 + deck / 2, 0.1, 0.85); deco.push(part(G.box, c0.color, [x + k * (W / 2 + 0.28), 0.36, -LEN + 1.95 + deck / 2], [0, 0, 0], [0.14, 0.72, 3.4 + deck]), part(G.box, '#ffffff', [x + k * (W / 2 + 0.28), 0.75, -LEN + 1.95 + deck / 2], [0, 0, 0], [0.18, 0.07, 3.5 + deck])); } // Banden neben den Pinguinen, daran prallen sie ab
      const floor = mesh([part(G.box, L.lane[0], [x, -0.25, -(LEN - 5) / 2 - 0.2], [0, 0, 0], [W, 0.5, LEN + 5]), ...Array.from({ length: Math.floor(LEN / 1.7) }, (_, i) => part(G.box, L.lane[1 + (i % 2)], [x + (i % 3 - 1) * 0.45, 0.002, 1 - i * 1.7], [0, 0.5 + i, 0], [0.5 + (i % 4) * 0.15, 0.006, 0.05]))], ice, false, true);
      s.add(floor);
      const c = HEROES[xs.indexOf(x)];
      // Leuchtbänder am Bahnrand in der Spielerfarbe, Pfeile auf dem Eis und Lichterkette am Ziel
      s.add(mesh([...[-1, 1].map((k) => part(G.box, c.color, [x + k * (W / 2 + 0.12), bump + 0.02, bz], [0, 0, 0], [0.09, 0.05, LEN])), ...Array.from({ length: 13 }, (_, i) => part(G.lowBall, ['#ffd21f', '#ff5d8f', '#46e6ff'][i % 3], [x + (i / 12 - 0.5) * (W + 1.2), 2.52, -LEN + 0.36], [0, 0, 0], 0.075))], glow, false));
      deco.push(...[-2, -1, 0, 1, 2].map((k) => part(G.cone, c.accent, [x + k * 0.5, 0.012, -4.6 - (2 - Math.abs(k)) * 0.45], [-Math.PI / 2, 0, 0], [0.1, 0.42, 0.012])));
      deco.push(part(G.box, '#e6f4ff', [x - W / 2 - 0.12, bump / 2 - 0.05, bz], [0, 0, 0], [0.24, bump + 0.1, LEN]), part(G.box, '#e6f4ff', [x + W / 2 + 0.12, bump / 2 - 0.05, bz], [0, 0, 0], [0.24, bump + 0.1, LEN]));
      deco.push(part(G.box, c.color, [x, 1.95, -LEN + 0.15], [0, 0, 0], [W + 1.1, 0.75, 0.3]), part(G.box, '#ffffff', [x, 2.35, -LEN + 0.15], [0, 0, 0], [W + 1.3, 0.16, 0.45]), part(G.star, '#ffd21f', [x, 1.95, -LEN + 0.36], [0, 0, 0], 0.27), part(G.cyl, c.dark, [x - W / 2 - 0.45, 0.8, -LEN + 0.15], [0, 0, 0], [0.12, 1.7, 0.12]), part(G.cyl, c.dark, [x + W / 2 + 0.45, 0.8, -LEN + 0.15], [0, 0, 0], [0.12, 1.7, 0.12]), part(G.box, '#18205a', [x, 0.5, -LEN - 2.7], [0, 0, 0], [W + 1.2, 2.6, 0.2]), part(G.box, '#ffffff', [x, 0.012, -0.55], [0, 0, 0], [W, 0.012, 0.09]));
    }
    s.add(mesh([part(new THREE.PlaneGeometry(320, 320, 8, 8), L.ground, [0, -0.12, -90], [-Math.PI / 2, 0, 0])], clay, false, true));
    const r = rng(3);
    for (let i = 0; i < Math.round(74 * long) * n; i++) {
      const z = 4 - r() * (LEN + 19), side = i % 2 ? 1 : -1, x = xs[(i >> 1) % n] + side * (W / 2 + 1.9 + r() * (n === 2 ? 2.8 : 9)), k = 0.7 + r() * 0.8;
      deco.push(...tree(L, x, z, k, r()));
    }
    s.add(mesh(deco, clay, true, true));
    const lamps = [];
    for (let i = 0; i < Math.round(12 * long); i++) for (const k of [-1, 1]) for (const c of xs) lamps.push([c + k * (W / 2 + 0.9), 1 - i * 5.69]);
    s.add(mesh(lamps.flatMap(([x, z]) => [part(G.cyl, '#4a2f4f', [x, 0.7, z], [0, 0, 0], [0.05, 1.5, 0.05]), part(G.cone, '#4a2f4f', [x, 1.86, z], [0, 0, 0], [0.24, 0.2, 0.24])]), clay));
    s.add(mesh(lamps.map(([x, z]) => part(G.lowBall, '#ffc35a', [x, 1.6, z], [0, 0, 0], [0.16, 0.18, 0.16])), glow, false));
    this.crystals = mesh(xs.flatMap((x) => Array.from({ length: Math.round(12 * long) }, (_, i) => i).flatMap((i) => { const k = i % 2 ? 1 : -1, z = -5 - i * 5.2 - (i % 3), h = 0.9 + (i % 4) * 0.35; const c = L.gems[i % 3 ? 0 : 1]; return [[0, h, 0.2, k * -0.2], [k * 0.34, h * 0.6, 0.15, k * -0.55], [k * -0.1, h * 0.5, 0.13, k * 0.3]].flatMap(([dx, q, w, a]) => { const at = (d) => [x + k * (W / 2 + 1.45) + dx - Math.sin(a) * d, d * Math.cos(a) - 0.1, z + dx * 0.4]; return [part(G.hex, c, at(q * 0.36), [0, 0, a], [w, q * 0.72, w]), part(G.tip, '#e6fbff', at(q * 0.86), [0, 0, a], [w, q * 0.28, w])]; }); })), shiny, false); s.add(this.crystals);
    xs.forEach((x) => { const p = new THREE.PointLight('#ffb85c', 9, 11); p.position.set(x, 2.3, -LEN + 3.6); s.add(p); });
    this.fx = new Confetti(s, 320); this.air = 0;
    this.lanes = xs.map((x, i) => new Lane(this, i, x)); this.views = this.lanes;
    this.lanes.forEach((l) => l.tell());
  }
  update(dt, playing) {
    this.t += dt; const L = this.land.snow; if (this.t > 0.3 && Math.random() < dt * 12) { const v = this.views[Math.floor(Math.random() * this.views.length)]; this.fx.sparks.one(v.x + (Math.random() - 0.5) * 10, (L[1] < 0 ? 4 : 0.5) + Math.random() * 2, v.camP.z - 3 - Math.random() * 14, 0.3, L[1], 0, L[0], 0.09, 4, 0); } // Schnee, Blasen, Funken
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= STEP) { this.world.step(); this.acc -= STEP; this.lanes.forEach((l) => l.collide()); }
    this.lanes.forEach((l) => l.update(dt, this.t, playing)); this.fx.update(dt);
    if (this.lanes.every((l) => l.state === 'done')) { this.end = (this.end || 0) + dt; if (this.end > 2) this.over = true; }
  }
  result() {
    const [a, b] = this.lanes, w = b ? (a.total === b.total ? -1 : a.total > b.total ? 0 : 1) : 0, r = outcome(this.app, 'bowling', this.n, STAGES.length, Math.max(...this.lanes.map((l) => l.level.stars)));
    return { title: !b ? r.title : w < 0 ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, say: b ? null : r.say, next: r.next, winner: w, rows: this.lanes.map((l) => ({ i: l.i, value: l.total, level: l.level, stars: l.level.stars, unit: 'Punkte', extra: `${missingText(l.level, l.total)}${l.strikes} ${l.strikes === 1 ? 'Strike' : 'Strikes'}` })) };
  }
  dispose() { dispose(this.scene); this.world.free(); }
}
unlockable(BowlingGame, STAGES, { ask: 'Welche Bahn?' });
