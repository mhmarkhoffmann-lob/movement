// Welten für den Abenteuerlauf. Eine Welt besteht aus drei Landschaften, zwei Figuren und einem Verfolger.
// Neue Welt: Landschaften in LAND, Bauteile in SETS, Figuren in ../cast.js und ein Eintrag in WORLDS.
import { THREE, G, part, fuse } from '../kit.js';

export const LAND = {
  meadow: { name: 'Zuckerwiese', grass: ['#8fd94f', '#7ecb45'], path: ['#ff9ec4', '#ffb4d2', '#ff8ab8', '#ffc4db'], gap: '#e86f9f', tuft: '#5cb531', dots: ['#ffffff', '#ffd23d', '#ff6fa8', '#b58bff'], edge: '#fff3fa', fog: '#cdeee6', sky: '#dff6ff', groundLight: '#7cc152', sun: '#fff0cf', power: 2.7, amb: 1.5, back: 'day', set: 'meadow' },
  cave: { name: 'Kristallhöhle', grass: ['#3a2478', '#33206c'], path: ['#7a62ea', '#8f79f5', '#6750d2', '#a48fff'], gap: '#3c2796', tuft: '#46e6ff', dots: ['#ff70e0', '#46e6ff', '#b8a6ff'], edge: '#46e6ff', fog: '#2a1b63', sky: '#9c8bff', groundLight: '#4a2ea0', sun: '#bfe4ff', power: 2.0, amb: 2.5, back: 'cave', set: 'cave' },
  snow: { name: 'Schneeberg', grass: ['#f3f9ff', '#e4f0fd'], path: ['#8ccdf2', '#a9dcf8', '#78c0ec', '#c3e8fb'], gap: '#5aa5da', tuft: '#c6e2f7', dots: ['#ffffff', '#cfe8fb', '#ff6b6b'], edge: '#ffffff', fog: '#d5eafc', sky: '#ffffff', groundLight: '#b9d9f5', sun: '#fff4e0', power: 2.3, amb: 1.5, back: 'snow', set: 'snow', air: true },

  glacier: { name: 'Gletschertal', grass: ['#f3f9ff', '#e4f0fd'], path: ['#8ccdf2', '#a9dcf8', '#78c0ec', '#c3e8fb'], gap: '#5aa5da', tuft: '#c6e2f7', dots: ['#ffffff', '#cfe8fb', '#9adcff'], edge: '#ffffff', fog: '#d5eafc', sky: '#ffffff', groundLight: '#b9d9f5', sun: '#fff4e0', power: 2.3, amb: 1.5, back: 'snow', set: 'ice', air: true },
  icecave: { name: 'Eishöhle', grass: ['#2c5a9c', '#264f8c'], path: ['#5fd0f0', '#7fdcf5', '#48bfe4', '#a5ecfb'], gap: '#1f6fae', tuft: '#a5f3ff', dots: ['#ffffff', '#7df0ff', '#c9a6ff'], edge: '#c9f7ff', fog: '#2a3f86', sky: '#9fd8ff', groundLight: '#3a6bb0', sun: '#d8f4ff', power: 2, amb: 2.3, back: 'cave', set: 'ice' },
  polar: { name: 'Nordlicht', grass: ['#a9bff0', '#9db3e8'], path: ['#6f86e0', '#8398ea', '#5f74d2', '#9db0f5'], gap: '#3e4fae', tuft: '#dbe6ff', dots: ['#ffd86b', '#ffffff', '#7dffc4'], edge: '#e6eeff', fog: '#27407e', sky: '#b9c8ff', groundLight: '#5a72b8', sun: '#ffe6c4', power: 2.1, amb: 1.8, back: 'aurora', set: 'ice', air: true },

  ashland: { name: 'Glutfeld', grass: ['#5a3346', '#50293e'], path: ['#6d6075', '#7d7086', '#5e5268', '#8b7d92'], gap: '#ff6a1f', tuft: '#ff9a3d', dots: ['#ffb63d', '#ff5a2a', '#c98a9a'], edge: '#3b2a3c', fog: '#b5606a', sky: '#ffd0b0', groundLight: '#a04030', sun: '#ffd9a8', power: 2.5, amb: 1.9, back: 'volcano', set: 'volcano', air: true },
  castle: { name: 'Basaltburg', grass: ['#4a3a63', '#413158'], path: ['#a5533f', '#b96450', '#934634', '#c9775f'], gap: '#ffb02e', tuft: '#ff7a3d', dots: ['#ffd23d', '#ff7a3d', '#8f7bb5'], edge: '#e8b04a', fog: '#7a4a78', sky: '#ffc2a0', groundLight: '#7a3a6a', sun: '#ffc890', power: 2.3, amb: 2.0, back: 'volcano', tint: '#d8b4e0', set: 'volcano', air: true },
  crater: { name: 'Kraterrand', grass: ['#7a2c22', '#6b241d'], path: ['#3f3550', '#4d4260', '#342b44', '#5a4e70'], gap: '#ffd23d', tuft: '#ffe07a', dots: ['#ffe07a', '#ff8a2a', '#ffffff'], edge: '#ff8a2a', fog: '#c4482c', sky: '#ffe0a0', groundLight: '#d04a1a', sun: '#ffe6a8', power: 2.6, amb: 2.0, back: 'volcano', tint: '#ffb09a', set: 'volcano', air: true },

  workshop: { name: 'Werkhalle', grass: ['#7fd6c0', '#72cab4'], path: ['#b9a4f5', '#c9b8fa', '#a992ec', '#d8cbfc'], gap: '#7a5fd0', tuft: '#ffffff', dots: ['#ffd23d', '#ff7ab8', '#ffffff'], edge: '#ffd23d', fog: '#bfe6e4', sky: '#f2ecff', groundLight: '#7fcab8', sun: '#fff2d8', power: 2.4, amb: 1.8, back: 'lab', set: 'lab', air: true },
  bubbles: { name: 'Blubberkeller', grass: ['#5a3f9c', '#50378e'], path: ['#5fe0b8', '#7deac8', '#48d0a6', '#a2f3da'], gap: '#23906f', tuft: '#ff8ad0', dots: ['#ff8ad0', '#b8ff5a', '#7df0ff'], edge: '#ff8ad0', fog: '#5b3f9e', sky: '#d6c2ff', groundLight: '#6a4ab8', sun: '#e8fff4', power: 2.0, amb: 2.4, back: 'lab', tint: '#a898ff', set: 'lab', air: true },
  sparks: { name: 'Blitzboden', grass: ['#2f4f8f', '#294682'], path: ['#ffc23d', '#ffd062', '#f5b02a', '#ffdc8a'], gap: '#c9801a', tuft: '#7df0ff', dots: ['#7df0ff', '#ffffff', '#ff7ab8'], edge: '#7df0ff', fog: '#35588f', sky: '#c2e4ff', groundLight: '#3f6ab0', sun: '#fff0c0', power: 2.3, amb: 2.1, back: 'lab', tint: '#9ac4ff', set: 'lab', air: true },

  moon: { name: 'Pudermond', grass: ['#c9a6e8', '#bd98df'], path: ['#7df0e0', '#9af5ea', '#62e2d0', '#bcfaf2'], gap: '#3aa89c', tuft: '#ff9ae0', dots: ['#ffffff', '#ffd86b', '#ff9ae0'], edge: '#ffffff', fog: '#6a4aa0', sky: '#ffd6f5', groundLight: '#a07ac8', sun: '#fff0ff', power: 2.5, amb: 1.7, back: 'space', set: 'space', air: true },
  belt: { name: 'Asteroidengürtel', grass: ['#3a2f6b', '#33295f'], path: ['#ff8fb8', '#ffa6c8', '#f57aa8', '#ffc0d8'], gap: '#a8326a', tuft: '#7df0ff', dots: ['#7df0ff', '#ffd86b', '#b8a6ff'], edge: '#7df0ff', fog: '#2c2260', sky: '#c2b0ff', groundLight: '#4a3a90', sun: '#ffe0f0', power: 2.2, amb: 2.3, back: 'space', tint: '#b8a8ff', set: 'space', air: true },
  comet: { name: 'Kometenbahn', grass: ['#1f5f7a', '#1a546e'], path: ['#ffd86b', '#ffe28a', '#f7c94a', '#ffedb0'], gap: '#c08a1a', tuft: '#ffffff', dots: ['#ffffff', '#ff9ae0', '#7dffc4'], edge: '#ff9ae0', fog: '#1d4a70', sky: '#b0f0ff', groundLight: '#2a7a90', sun: '#f0ffff', power: 2.3, amb: 2.1, back: 'space', tint: '#98e8ff', set: 'space', air: true },

  palms: { name: 'Palmental', grass: ['#5fb83e', '#54aa36'], path: ['#d8b98a', '#e4c89c', '#caa876', '#eed6b0'], gap: '#8a6a3a', tuft: '#2f8a3a', dots: ['#ff5a8a', '#ffd23d', '#ffffff', '#ff8a2a'], edge: '#9aa88a', fog: '#c4e8c0', sky: '#f0ffe0', groundLight: '#5a9a3a', sun: '#ffeeb8', power: 2.8, amb: 1.5, back: 'jungle', set: 'jungle', air: true },
  temple: { name: 'Tempelhof', grass: ['#3f8a5a', '#387e51'], path: ['#9ab0a0', '#aabfb0', '#8aa292', '#bccfc2'], gap: '#4a6a5a', tuft: '#7ad04a', dots: ['#ffd23d', '#ff7ab8', '#ffffff'], edge: '#e0b84a', fog: '#8ac4a8', sky: '#e8ffd8', groundLight: '#3f8060', sun: '#fff0b0', power: 2.5, amb: 1.7, back: 'jungle', tint: '#c8f0d0', set: 'jungle', air: true },
  dusk: { name: 'Glühwürmchenwald', grass: ['#245a6a', '#1f505f'], path: ['#b58ad8', '#c49ce4', '#a47aca', '#d4b4f0'], gap: '#5a3a80', tuft: '#5af0b0', dots: ['#fff07a', '#5af0b0', '#ff9ae0'], edge: '#5af0b0', fog: '#2f5a78', sky: '#c0e0ff', groundLight: '#2f7a80', sun: '#ffd0a8', power: 2.0, amb: 2.1, back: 'jungle', tint: '#8a9af0', set: 'jungle', air: true },
};

// air: was durch die Luft schwebt. v > 0 fällt, v < 0 steigt.
export const WORLDS = {
  stars: { title: 'Sternenlauf', img: 'run', song: 'run', lands: ['meadow', 'cave', 'snow'], cast: ['fox', 'dragon'], air: { color: '#ffffff', size: 0.06, v: 1 } },
  ice: { title: 'Eiszeit-Flucht', song: 'ice', lands: ['glacier', 'icecave', 'polar'], cast: ['mammoth', 'sabre'], air: { color: '#ffffff', size: 0.06, v: 1 },
    chase: { look: 'snow', name: 'Lawine!', say: 'Lawine! Lauf schneller!', caught: 'Eingeschneit!', dust: ['#ffffff', '#dff1ff', '#bfe2fb'] } },
  volcano: { title: 'Vulkanburg', song: 'volcano', lands: ['ashland', 'castle', 'crater'], cast: ['salamander', 'golem'], air: { color: '#ffb02e', size: 0.055, v: -1.1 },
    chase: { look: 'lava', name: 'Lavawelle!', say: 'Die Lava kommt! Lauf schneller!', caught: 'Heiße Füße!', dust: ['#ffd23d', '#ff7a1f', '#ff3d1f'] } },
  lab: { title: 'Chaos-Labor', song: 'lab', lands: ['workshop', 'bubbles', 'sparks'], cast: ['blinki', 'rotor'], air: { color: '#ffffff', size: 0.1, v: -0.7 },
    chase: { look: 'foam', name: 'Schaumflut!', say: 'Der Schaum kommt! Lauf schneller!', caught: 'Eingeschäumt!', dust: ['#ff9ad8', '#c8ff7a', '#ffffff'] } },
  space: { title: 'Galaxie-Flucht', song: 'space', lands: ['moon', 'belt', 'comet'], cast: ['bear', 'alien'], air: { color: '#fff3b0', size: 0.05, v: 0.25 },
    chase: { look: 'rocks', name: 'Asteroiden!', say: 'Asteroiden! Lauf schneller!', caught: 'Rumms!', dust: ['#c9a6ff', '#ff9ae0', '#fff3b0'] } },
  jungle: { title: 'Dschungeltempel', song: 'jungle', lands: ['palms', 'temple', 'dusk'], cast: ['monkey', 'frog'], air: { color: '#fff07a', size: 0.055, v: 0.35 },
    chase: { look: 'boulders', name: 'Rollsteine!', say: 'Die Steine rollen! Lauf schneller!', caught: 'Überrollt!', dust: ['#c9b48a', '#8a9a7a', '#fff3dc'] } },
};

const INK = '#1c1430', PI = Math.PI;
const face = (y, z, brow, k = 1) => [
  ...[-0.38, 0.38].flatMap((x) => [part(G.ball, '#ffffff', [x * k, y, z], [0, 0, 0], [0.27 * k, 0.32 * k, 0.12]), part(G.ball, INK, [x * k * 0.88, y - 0.05, z + 0.09], [0, 0, 0], [0.12 * k, 0.16 * k, 0.07]), part(G.box, brow, [x * k * 1.05, y + 0.42 * k, z + 0.04], [0, 0, x < 0 ? -0.35 : 0.35], [0.6 * k, 0.15, 0.14])]),
  part(G.box, INK, [0, y - 0.62 * k, z], [0, 0, 0], [0.75 * k, 0.16, 0.1]),
];
const hill = (c, y = 3.6) => fuse([part(G.ball, c, [0, 0, 0], [0, 0, 0], [7, y, 6])]);
const hex = new THREE.CylinderGeometry(1, 1.06, 1, 6), rock = new THREE.IcosahedronGeometry(1, 1), chunk = new THREE.DodecahedronGeometry(1, 0), half = new THREE.TorusGeometry(1, 0.13, 10, 24, PI);
const posts = (geo, c, r, h, x = 3.6) => [-x, x].map((q) => part(geo, c, [q, h / 2, 0], [0, 0, 0], [r, h, r]));
const gear = (c, d, r = 1, y = 0) => [part(G.cyl, c, [0, y, 0], [PI / 2, 0, 0], [r, 0.3, r]), part(G.cyl, d, [0, y, 0], [PI / 2, 0, 0], [r * 0.45, 0.36, r * 0.45]), ...Array.from({ length: 10 }, (_, k) => part(G.box, c, [Math.cos(k * PI / 5) * r * 1.08, y + Math.sin(k * PI / 5) * r * 1.08, 0], [0, 0, k * PI / 5], [r * 0.34, r * 0.3, 0.3]))];
const palm = (trunk, leaf, leaf2) => fuse([...[0, 1, 2, 3, 4].map((k) => part(G.cyl, k % 2 ? trunk : '#a8713f', [Math.sin(k * 0.3) * 0.5, 0.45 + k * 0.85, 0], [0, 0, -0.12], [0.3 - k * 0.025, 0.95, 0.3 - k * 0.025])), ...Array.from({ length: 8 }, (_, k) => { const a = k * PI / 4; return part(G.ball, k % 2 ? leaf : leaf2, [0.5 + Math.cos(a) * 1.15, 4.35 - (k % 2) * 0.12, Math.sin(a) * 1.15], [Math.sin(a) * 0.45, -a, -Math.cos(a) * 0.0 - 0.38], [1.3, 0.1, 0.36]); }), ...[0, 2, 4].map((a) => part(G.lowBall, '#8a5a2a', [0.5 + Math.cos(a) * 0.3, 4.1, Math.sin(a) * 0.3], [0, 0, 0], 0.22))]);
const bush = (c, d) => fuse([[0, 0.6, 0, 1], [0.9, 0.45, 0.2, 0.7], [-0.85, 0.5, 0.1, 0.75]].map(([x, y, z, s], i) => part(G.lowBall, i ? d : c, [x, y, z], [0, 0, 0], [s, s * 0.85, s])).concat([[0.3, 1.2, 0.7], [-0.6, 0.95, 0.7], [0.95, 0.9, 0.7], [-0.1, 0.7, 1]].map((p, i) => part(G.star, i % 2 ? '#ff5a8a' : '#ffd23d', p, [0, 0, i], 0.17))));
const flask = (glass, juice, cork) => fuse([part(G.ball, juice, [0, 1.15, 0], [0, 0, 0], [1.15, 1.1, 1.15]), part(G.cyl, glass, [0, 2.6, 0], [0, 0, 0], [0.36, 1.3, 0.36]), part(G.torus, glass, [0, 3.25, 0], [PI / 2, 0, 0], [0.38, 0.38, 0.4]), part(G.cyl, cork, [0, 3.45, 0], [0, 0, 0], [0.3, 0.4, 0.3]), part(G.lowBall, '#ffffff', [-0.45, 1.65, 0.85], [0, 0, 0.6], [0.16, 0.34, 0.1]), ...[[0.3, 0.8, 1.05], [0.6, 1.4, 0.85], [-0.2, 0.6, 1.0]].map((p, i) => part(G.lowBall, '#ffffff', p, [0, 0, 0], 0.09 + i * 0.025))]);

// Bauteile je Umgebung: props[5] steht weit weg am Horizont. turn/float: diese Dinge drehen sich oder schweben.
export const SETS = {
  volcano: () => ({
    shiny: [1], float: [],
    props: [
      fuse([[0, 0, 2.6], [0.95, 0.2, 1.7], [-0.9, 0.3, 2.0], [0.3, 0.95, 1.2], [-0.4, -0.9, 3.2]].map(([x, z, h], i) => part(hex, i % 2 ? '#4d4260' : '#5d5172', [x, h / 2, z], [0, i, 0], [0.55, h, 0.55]))),
      fuse([part(G.cone, '#5a3346', [0, 1.1, 0], [0, 0, 0], [1.7, 2.2, 1.7]), part(G.ball, '#ffb02e', [0, 2.05, 0], [0, 0, 0], [0.5, 0.3, 0.5]), ...[0.3, 2.3, 4.2].map((a) => part(G.ball, '#ff6a1f', [Math.sin(a) * 0.75, 1.25, Math.cos(a) * 0.75], [Math.cos(a) * 0.65, 0, -Math.sin(a) * 0.65], [0.16, 0.95, 0.14]))]),
      fuse([part(G.cyl, '#6b3f2a', [0, 1.6, 0], [0, 0, 0], [0.12, 3.2, 0.12]), part(G.box, '#ff5a2a', [0.62, 2.45, 0], [0, 0, 0], [1.15, 1.25, 0.1]), part(G.cone, '#ff5a2a', [0.62, 1.62, 0], [PI, 0, PI / 4], [0.55, 0.6, 0.07]), part(G.star, '#ffd23d', [0.62, 2.5, 0.08], [0, 0, 0], [0.34, 0.34, 0.4]), part(G.lowBall, '#ffd23d', [0, 3.3, 0], [0, 0, 0], 0.2)]),
      fuse([part(G.cyl, '#3f3550', [0, 1, 0], [0, 0, 0], [0.22, 2, 0.22]), part(G.cyl, '#5d5172', [0, 2.05, 0], [0, 0, 0], [0.62, 0.35, 0.62]), part(G.cone, '#ff6a1f', [0, 2.75, 0], [0, 0, 0], [0.5, 1.2, 0.5]), part(G.cone, '#ffd23d', [0, 2.6, 0.12], [0, 0, 0], [0.32, 0.8, 0.36])]),
      fuse([part(hex, '#5d5172', [0, 1.9, 0], [0, 0, 0], [1.15, 3.8, 1.15]), part(hex, '#4d4260', [0, 3.95, 0], [0, 0, 0], [1.4, 0.5, 1.4]), ...[0, 1, 2, 3, 4, 5].map((k) => part(G.box, '#5d5172', [Math.sin(k * PI / 3) * 1.15, 4.4, Math.cos(k * PI / 3) * 1.15], [0, k * PI / 3, 0], [0.5, 0.55, 0.35])), ...[1.6, 2.9].map((y) => part(G.box, '#ffc23d', [0, y, 1.0], [0, 0, 0], [0.4, 0.7, 0.2]))]),
      fuse([part(G.cone, '#5a2f42', [0, 2.6, 0], [0, 0, 0], [6.5, 6, 6]), part(G.ball, '#ff8a2a', [0, 5.2, 0], [0, 0, 0], [1.1, 0.7, 1.1]), part(G.ball, '#ff6a1f', [1.2, 3.6, 2.6], [0.72, 0, -0.3], [0.35, 2.1, 0.3])]),
    ],
    log: fuse([...[-2.75, -1.65, -0.55, 0.55, 1.65, 2.75].map((x, i) => part(chunk, i % 2 ? '#5d5172' : '#4d4260', [x, 0.36, 0], [i, i * 2, 0], [0.68, 0.46, 0.5])), part(G.cap(0.13, 6), '#ffb02e', [0, 0.72, 0.1], [0, 0, PI / 2], [1, 1, 1])]),
    arch: fuse([...posts(hex, '#5d5172', 0.5, 4), part(G.box, '#4d4260', [0, 2.75, 0], [0, 0, 0], [7.4, 1.1, 0.8]), ...[-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7].map((x) => part(G.cone, '#ffb02e', [x, 1.95, 0], [PI, 0, 0], [0.22, 0.65, 0.22])), ...[-2, 0, 2].map((x) => part(G.star, '#ffd23d', [x, 2.8, 0.45], [0, 0, 0], 0.32)), ...[-3.6, 3.6].map((x) => part(G.cone, '#ff6a1f', [x, 4.5, 0], [0, 0, 0], [0.42, 1.1, 0.42]))]),
    block: fuse([part(chunk, '#6d5f82', [0, 1.1, 0], [0.3, 0.5, 0], [1.15, 1.2, 0.95]), part(chunk, '#5a4e70', [0, 0.4, 0], [0, 1, 0], [1.05, 0.55, 0.95]), part(G.ball, '#ff8a2a', [0, 2.15, 0], [0, 0, 0], [0.6, 0.25, 0.5]), ...[-0.3, 0, 0.3].map((x) => part(G.cone, '#ffc23d', [x, 2.5 - Math.abs(x), 0], [0, 0, -x], [0.17, 0.6, 0.17])), ...face(1.3, 0.92, '#ff6a1f')]),
    gate: fuse([...posts(hex, '#5d5172', 1.1, 8, 5), part(G.box, '#4d4260', [0, 8, 0], [0, 0, 0], [12, 1.8, 1.5]), ...[-4.5, -2.7, -0.9, 0.9, 2.7, 4.5].map((x) => part(G.box, '#5d5172', [x, 9.3, 0], [0, 0, 0], [1, 1, 1.4])), part(G.star, '#ffd21f', [0, 8, 0.9], [0, 0, 0], 0.8), ...[-5, 5].map((x) => part(G.cone, '#ff8a2a', [x, 10.6, 0], [0, 0, 0], [0.7, 2, 0.7]))]),
  }),

  lab: () => ({
    shiny: [0, 1, 4], turn: [2], float: [],
    props: [
      flask('#d8f4ff', '#ff7ac8', '#c98a4a'), flask('#d8f4ff', '#a6f04a', '#c98a4a'),
      fuse(gear('#ffb02e', '#e07a2a', 1.4, 0)),
      fuse([part(G.box, '#7a5fd0', [0, 1.3, 0], [0, 0, 0], [1.9, 2.6, 1.2]), part(G.box, INK, [0, 1.85, 0.6], [0, 0, 0], [1.4, 0.8, 0.1]), part(G.cap(0.05, 0.9), '#7dffb0', [0, 1.85, 0.68], [0, 0, 1.2]), ...[-0.5, 0, 0.5].map((x, i) => part(G.lowBall, ['#ff5a7a', '#ffd23d', '#5af0b0'][i], [x, 1.05, 0.62], [0, 0, 0], 0.15)), part(G.cyl, '#c98a4a', [0.6, 3, 0], [0, 0, 0], [0.12, 0.9, 0.12]), part(G.lowBall, '#ff5a7a', [0.6, 3.5, 0], [0, 0, 0], 0.22)]),
      fuse([part(G.cyl, '#e0894a', [-0.7, 1.5, 0], [0, 0, 0], [0.3, 3, 0.3]), part(G.torus, '#e0894a', [0, 3, 0], [0, 0, 0], [0.7, 0.7, 1.05]), part(G.cyl, '#e0894a', [0.7, 1.5, 0], [0, 0, 0], [0.3, 3, 0.3]), ...[[-0.7, 0.8], [0.7, 0.8], [-0.7, 2.4], [0.7, 2.4]].map(([x, y]) => part(G.cyl, '#b8622a', [x, y, 0], [0, 0, 0], [0.4, 0.24, 0.4]))]),
      fuse([part(G.cyl, '#b9a4f5', [0, 1.6, 0], [0, 0, 0], [4, 4.4, 4]), part(G.ball, '#c9b8fa', [0, 3.8, 0], [0, 0, 0], [4, 2, 4]), part(G.torus, '#ffd23d', [0, 2.6, 0], [PI / 2, 0, 0], [4.05, 4.05, 0.8])]),
    ],
    log: fuse([part(G.cyl, '#e0894a', [0, 0.42, 0], [0, 0, PI / 2], [0.36, 6.6, 0.36]), ...[-2.9, -1, 1, 2.9].map((x) => part(G.cyl, '#b8622a', [x, 0.42, 0], [0, 0, PI / 2], [0.47, 0.3, 0.47])), ...[-2, 0, 2].map((x, i) => part(G.lowBall, i % 2 ? '#ff7ac8' : '#a6f04a', [x, 0.76, 0.05], [0, 0, 0], [0.5, 0.2, 0.34]))]),
    arch: fuse([...posts(G.cyl, '#7a5fd0', 0.36, 4.1), part(G.cyl, '#e0894a', [0, 3.2, 0], [0, 0, PI / 2], [0.4, 7.4, 0.4]), ...[-2.2, 0, 2.2].flatMap((x, i) => [part(G.cyl, '#d8f4ff', [x, 2.75, 0], [0, 0, 0], [0.3, 0.7, 0.3]), part(G.ball, ['#ff7ac8', '#a6f04a', '#5ad8ff'][i], [x, 2.15, 0], [0, 0, 0], [0.68, 0.55, 0.55])]), ...[-3.6, 3.6].map((x) => part(G.lowBall, '#ffd23d', [x, 4.3, 0], [0, 0, 0], 0.45))]),
    block: fuse([part(G.box, '#ff8ab8', [0, 1.15, 0], [0, 0, 0], [1.9, 1.9, 1.5]), part(G.box, '#7a5fd0', [0, 0.22, 0], [0, 0, 0], [1.5, 0.44, 1.2]), part(G.cyl, '#b8b0d8', [0, 2.35, 0], [0, 0, 0], [0.08, 0.7, 0.08]), part(G.lowBall, '#ffd23d', [0, 2.75, 0], [0, 0, 0], 0.2), ...[-1.05, 1.05].map((x) => part(G.cyl, '#ffd23d', [x, 1.2, 0], [0, 0, PI / 2], [0.3, 0.3, 0.3])), ...face(1.45, 0.78, '#b03a78')]),
    gate: fuse([...posts(G.cyl, '#e0894a', 0.8, 7, 5), part(half, '#e0894a', [0, 7, 0], [0, 0, 0], [5, 4, 5]), ...[-5, 5].map((x) => part(G.cyl, '#b8622a', [x, 6.6, 0], [0, 0, 0], [1.05, 0.6, 1.05])), part(G.star, '#ffd21f', [0, 11.2, 0.7], [0, 0, 0], 1.2), ...[-5, 5].map((x) => part(G.ball, x < 0 ? '#ff7ac8' : '#a6f04a', [x, 0.7, 0], [0, 0, 0], [1.4, 1.2, 1.4]))]),
  }),

  space: () => ({
    shiny: [1, 3], turn: [], float: [0, 4],
    props: [
      fuse([part(chunk, '#8f7bc8', [0, 2.6, 0], [1, 1, 0], 1), part(chunk, '#a692dc', [0.6, 2.9, 0.4], [0, 2, 1], 0.55), ...[[0.2, 2.8, 0.9], [-0.6, 2.3, 0.7]].map((p) => part(G.lowBall, '#6a58a0', p, [0, 0, 0], [0.26, 0.26, 0.1]))]),
      fuse([[0, 0, 2.6, 0], [0.7, 0.2, 1.6, -0.4], [-0.7, 0.1, 1.9, 0.4]].map(([x, z, h, t], i) => part(G.cone, i ? '#7df0ff' : '#ff9ae0', [x, h / 2, z], [0, 0, t], [0.42, h, 0.42]))),
      fuse([part(G.torus, '#a88ad8', [0, 0.05, 0], [PI / 2, 0, 0], [1.4, 1.4, 1]), part(G.cyl, '#7a62b0', [0, 0.03, 0], [0, 0, 0], [1.3, 0.1, 1.3])]),
      fuse([part(G.cyl, '#5af0b0', [0, 0.8, 0], [0, 0, 0.1], [0.16, 1.6, 0.16]), part(G.ball, '#ffd86b', [-0.1, 2, 0], [0, 0, 0], [0.75, 0.6, 0.75]), ...[0, 1.25, 2.5, 3.75, 5].map((a) => part(G.lowBall, '#ff9ae0', [-0.1 + Math.cos(a) * 0.75, 1.95, Math.sin(a) * 0.75], [0, 0, 0], 0.24))]),
      fuse([part(G.ball, '#ff9a5a', [0, 4, 0], [0, 0, 0], 1.1), part(G.torus, '#ffe0a0', [0, 4, 0], [1.2, 0.3, 0], [1.75, 1.75, 0.35]), part(G.ball, '#ffb67a', [0, 4.25, 0], [0, 0, 0], [1.08, 0.3, 1.08])]),
      fuse([part(G.ball, '#8a70c0', [0, 0, 0], [0, 0, 0], [7, 3.2, 6]), ...[[1.5, 2.9, 2], [-2.4, 2.6, 1.8], [0, 2.3, 4.2]].map((p) => part(G.torus, '#a890dc', p, [1.1, 0, 0], [0.9, 0.9, 0.5]))]),
    ],
    log: fuse([...[-3.3, 3.3].flatMap((x) => [part(G.cyl, '#5a4a90', [x, 0.4, 0], [0, 0, 0], [0.42, 0.8, 0.42]), part(G.lowBall, '#ff9ae0', [x, 0.95, 0], [0, 0, 0], 0.32)]), part(G.cap(0.15, 6.2), '#ff5ac0', [0, 0.62, 0], [0, 0, PI / 2]), part(G.cap(0.1, 6.2), '#ffd0f0', [0, 0.3, 0], [0, 0, PI / 2])]),
    arch: fuse([...posts(G.cyl, '#5a4a90', 0.32, 3.9), part(G.box, '#d8d0ff', [0, 2.7, 0], [0, 0, 0], [1.6, 1.1, 0.9]), ...[-2.2, 2.2].map((x) => part(G.box, '#3f7ae0', [x, 2.6, 0], [0, 0, 0], [2.7, 1.7, 0.14])), ...[-3, -2.2, -1.4, 1.4, 2.2, 3].map((x) => part(G.box, '#9ad8ff', [x, 2.6, 0.06], [0, 0, 0], [0.07, 1.65, 0.1])), part(G.lowBall, '#ffd86b', [0, 2.7, 0.5], [0, 0, 0], 0.3), ...[-3.6, 3.6].map((x) => part(G.lowBall, '#7df0ff', [x, 4.1, 0], [0, 0, 0], 0.42))]),
    block: fuse([part(rock, '#a08cd8', [0, 1.15, 0], [0.4, 0.3, 0], [1.1, 1.12, 0.95]), ...[[-0.75, 1.8, 0.4], [0.85, 0.65, 0.4], [0.2, 2.15, 0.2]].map((p, i) => part(G.lowBall, '#7a66b0', p, [0, 0, 0], 0.24 + i * 0.05)), ...face(1.25, 0.86, '#ff5ac0')]),
    gate: fuse([part(new THREE.TorusGeometry(6, 0.6, 12, 40), '#7df0ff', [0, 4.6, 0]), part(new THREE.TorusGeometry(6.9, 0.25, 8, 40), '#ff9ae0', [0, 4.6, 0]), ...[0, 1, 2, 3, 4, 5].map((k) => part(G.lowBall, '#ffd86b', [Math.cos(k * PI / 3 + 0.52) * 6.4, 4.6 + Math.sin(k * PI / 3 + 0.52) * 6.4, 0.3], [0, 0, 0], 0.7))]),
  }),

  jungle: () => ({
    shiny: [], turn: [], float: [],
    props: [
      palm('#8f5c32', '#3fa648', '#5cc255'), bush('#3a9a48', '#55b858'),
      fuse([part(G.box, '#a3b09a', [0, 0.7, 0], [0, 0, 0], [1.5, 1.4, 1.3]), part(G.box, '#8fa088', [0, 2, 0], [0, 0, 0], [1.3, 1.3, 1.15]), part(G.box, '#a3b09a', [0, 3.05, 0], [0, 0, 0], [1.6, 0.8, 1.35]), ...[-0.32, 0.32].flatMap((x) => [part(G.ball, '#ffd23d', [x, 2.2, 0.6], [0, 0, 0], [0.22, 0.24, 0.1]), part(G.ball, INK, [x, 2.2, 0.69], [0, 0, 0], [0.1, 0.12, 0.05])]), part(new THREE.TorusGeometry(0.32, 0.07, 8, 14, PI), INK, [0, 1.85, 0.6], [0, 0, PI]), part(G.lowBall, '#5cb84a', [-0.4, 3.5, 0.2], [0, 0, 0], [0.6, 0.2, 0.5]), part(G.box, '#ff8a4a', [0, 0.8, 0.66], [0, 0, 0.78], [0.45, 0.45, 0.08])]),
      fuse([part(G.cyl, '#3a9a48', [0, 0.9, 0], [0, 0, 0], [0.12, 1.8, 0.12]), part(G.ball, '#ffd23d', [0, 2, 0.1], [0, 0, 0], [0.42, 0.42, 0.25]), ...Array.from({ length: 7 }, (_, k) => part(G.ball, '#ff5a8a', [Math.cos(k * 0.9) * 0.72, 2 + Math.sin(k * 0.9) * 0.72, 0], [0, 0, k * 0.9], [0.46, 0.27, 0.1])), part(G.ball, '#55b858', [0.5, 0.7, 0], [0, 0, 0.5], [0.6, 0.1, 0.25]), part(G.ball, '#55b858', [-0.5, 0.9, 0], [0, 0, -0.5], [0.6, 0.1, 0.25])]),
      palm('#7a4a2a', '#2f8f5a', '#48b06a'),
      fuse([0, 1, 2, 3].map((k) => part(G.box, k % 2 ? '#93a58c' : '#a5b59c', [0, 0.8 + k * 1.5, 0], [0, 0, 0], [9 - k * 2.2, 1.5, 7 - k * 1.7])).concat([part(G.box, INK, [0, 5.9, 0.95], [0, 0, 0], [0.8, 1, 0.2]), part(G.box, '#c9c0a0', [0, 2.6, 3], [-0.72, 0, 0], [1.5, 0.3, 5.2]), part(G.lowBall, '#5cb84a', [-2.8, 2.6, 2], [0, 0, 0], [1.4, 0.5, 1.2]), part(G.lowBall, '#5cb84a', [2, 4.1, 1.4], [0, 0, 0], [1, 0.4, 0.9])])),
    ],
    log: fuse([...Array.from({ length: 9 }, (_, k) => part(G.lowBall, k % 2 ? '#e8b04a' : '#2f9a5a', [-3 + k * 0.72, 0.42 + Math.sin(k * 1.3) * 0.08, 0], [0, 0, 0], [0.5, 0.42, 0.42])), part(G.ball, '#2f9a5a', [3.35, 0.62, 0.1], [0, 0, 0], [0.55, 0.42, 0.5]), ...[-0.05, 0.45].map((z) => part(G.ball, '#ffffff', [3.45, 0.95, z], [0, 0, 0], 0.14)), ...[0.05, 0.55].map((z) => part(G.ball, INK, [3.5, 0.97, z], [0, 0, 0], 0.075))]),
    arch: fuse([...posts(G.box, '#93a58c', 0.8, 3.9), part(G.box, '#a5b59c', [0, 2.65, 0], [0, 0, 0], [7.6, 1.5, 0.8]), ...[-0.7, 0.7].flatMap((x) => [part(G.ball, '#ffd23d', [x, 2.85, 0.42], [0, 0, 0], [0.34, 0.3, 0.12]), part(G.ball, INK, [x, 2.8, 0.52], [0, 0, 0], [0.14, 0.16, 0.06])]), ...[-0.6, -0.2, 0.2, 0.6].map((x) => part(G.box, '#fff3dc', [x, 2.12, 0.42], [0, 0, 0], [0.32, 0.4, 0.1])), ...[-2.6, -1.8, 1.9, 2.7].map((x, i) => part(G.cap(0.07, 0.8 + (i % 2) * 0.3), '#4aa848', [x, 2.3, 0.46])), ...[-2.2, 2.3].map((x) => part(G.star, '#ff5a8a', [x, 2.9, 0.5], [0, 0, 0.3], 0.3)), part(G.lowBall, '#5cb84a', [1.5, 3.45, 0], [0, 0, 0], [1.3, 0.25, 0.5])]),
    block: fuse([part(G.box, '#c98a4a', [0, 0.65, 0], [0, 0, 0], [1.9, 1.3, 1.5]), part(G.box, '#2fb0a0', [0, 1.65, 0], [0, 0, 0], [1.7, 1.1, 1.4]), ...[-1.2, 1.2].map((x) => part(G.ball, '#ff8a4a', [x, 1.75, -0.1], [0, 0, x * 0.4], [0.6, 0.26, 0.12])), part(G.ball, '#ffd23d', [0, 2.35, 0], [0, 0, 0], [0.75, 0.3, 0.6]), ...[-0.35, 0, 0.35].map((x) => part(G.ball, ['#ff5a8a', '#ffd23d', '#ff5a8a'][Math.round(x / 0.35) + 1], [x, 2.75 - Math.abs(x) * 0.4, 0], [0, 0, -x * 1.2], [0.13, 0.42, 0.08])), ...face(1.55, 0.74, '#7a3a1a')]),
    gate: fuse([...posts(G.box, '#93a58c', 1.7, 7.4, 5), part(G.box, '#a5b59c', [0, 8.1, 0], [0, 0, 0], [13, 1.7, 1.9]), part(G.box, '#93a58c', [0, 9.5, 0], [0, 0, 0], [8, 1.2, 1.7]), part(G.star, '#ffd21f', [0, 8.6, 1.1], [0, 0, 0], 1.1), ...[-5, 5].map((x) => part(G.ball, '#ffd23d', [x, 5.4, 0.9], [0, 0, 0], [0.5, 0.5, 0.15])), ...[-5.4, -4, 3.8, 5.6].map((x, i) => part(G.cap(0.12, 2 + (i % 2)), '#4aa848', [x, 6.4, 1])), ...[-3, 3.5].map((x) => part(G.lowBall, '#5cb84a', [x, 9.1, 0.3], [0, 0, 0], [1.6, 0.4, 1]))]),
  }),
};

// Was hinter den Kindern herrollt: Körper, Anzahl, Größe und ob es glänzt
export const CHASERS = {
  snow: { n: 46, size: [1.1, 2.6], shiny: false, geo: () => [['#ffffff', '#dff1ff'], ['#eaf6ff', '#bfe2fb'], ['#ffffff', '#cfe8fb']].map(([a, b]) => blob(a, b)) },
  lava: { n: 46, size: [1.1, 2.5], shiny: true, geo: () => [['#ff6a1f', '#ffc23d'], ['#ff4a1a', '#ff9a2a'], ['#ffb02e', '#fff07a']].map(([a, b]) => blob(a, b)) },
  foam: { n: 54, size: [1.0, 2.4], shiny: true, geo: () => [['#ff9ad8', '#ffd0ee'], ['#c8ff7a', '#efffc8'], ['#ffffff', '#c8f4ff']].map(([a, b]) => blob(a, b)) },
  rocks: { n: 34, size: [0.9, 2.6], shiny: false, air: 2.4, geo: () => [['#a08cd8', '#6a58a0'], ['#c08ac0', '#ff9ae0'], ['#7a8ad0', '#7df0ff']].map(([a, b]) => fuse([part(chunk, a, [0, 0, 0], [1, 0, 0], 1), ...[0, 1, 2, 3].map((k) => part(G.lowBall, b, [Math.cos(k * 1.7) * 0.75, Math.sin(k * 2.3) * 0.6, Math.sin(k * 1.7) * 0.75], [0, 0, 0], 0.22 + (k % 2) * 0.1))])) },
  boulders: { n: 13, size: [2.1, 3.4], shiny: false, rows: 2, geo: () => [['#a5a58c', '#7f8a70'], ['#b59a72', '#8a7350'], ['#93a58c', '#5cb84a']].map(([a, b]) => fuse([part(rock, a, [0, 0, 0]), part(G.torus, b, [0, 0, 0], [0, PI / 2, 0], [0.88, 0.88, 0.55]), ...[-1, 1].flatMap((s) => [0.3, 2.4, 4.5].map((q) => part(G.lowBall, b, [s * 0.62, Math.cos(q) * 0.66, Math.sin(q) * 0.66], [0, 0, 0], 0.2)))])) },
};
function blob(a, b) { return fuse([part(new THREE.IcosahedronGeometry(1, 2), a, [0, 0, 0]), ...Array.from({ length: 7 }, (_, k) => part(G.lowBall, k % 2 ? b : a, [Math.cos(k * 2.4) * 0.75, 0.9 - k * 0.3, Math.sin(k * 2.4) * 0.75], [0, 0, 0], 0.42))]); }
