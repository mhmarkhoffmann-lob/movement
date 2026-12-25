// Die zehn Kämpfe von Monster-Boxen: Ring, Gegner und was jeweils neu dazukommt.
const mild = { hp: 26, every: 5.2 };
export const MONSTERS = {
  wuschel: { name: 'Wuschel', c: '#ff9ac8', d: '#d8609c', belly: '#ffe0ee', horn: '#ffd23d', horns: 2, size: 0.86, ...mild, hp: 20 },
  pluesch: { name: 'Plüschi', c: '#8f5fe0', d: '#6a3fc0', belly: '#c4a4ff', horn: '#ffd23d', horns: 2, size: 1, ...mild },
  zottel: { name: 'Zottel', c: '#26b5d9', d: '#147fae', belly: '#b6f1ff', horn: '#ff7ab0', hp: 32, every: 4.6, horns: 1, size: 1.08 },
  rumpel: { name: 'Rumpel', c: '#ff5a4a', d: '#c22f3a', belly: '#ffc9a0', horn: '#fff3dc', hp: 36, every: 4.2, horns: 3, size: 1.18 },
  knurps: { name: 'Knurps', c: '#3fae5a', d: '#24783f', belly: '#cdf5a8', horn: '#ff8a1f', hp: 38, every: 4, horns: 2, size: 1.1 },
  blubb: { name: 'Blubb', c: '#5fd8a8', d: '#2f9a84', belly: '#e8ffd0', horn: '#ff70e0', hp: 38, every: 3.9, horns: 3, size: 1.12 },
  frost: { name: 'Frostzahn', c: '#e8f4ff', d: '#8fb8e8', belly: '#bfe6ff', horn: '#5fd0ff', hp: 40, every: 3.8, horns: 2, size: 1.16 },
  donner: { name: 'Donnerbauch', c: '#3d5be0', d: '#2438a0', belly: '#ffd98a', horn: '#46e6ff', hp: 42, every: 3.7, horns: 3, size: 1.24 },
  grollo: { name: 'Grollo', c: '#5a5078', d: '#352e50', belly: '#ff9d6b', horn: '#ff3d6e', hp: 44, every: 3.6, horns: 1, size: 1.26 },
  magma: { name: 'Magmaro', c: '#ff7a1f', d: '#8a2a1a', belly: '#ffd23d', horn: '#fff07a', hp: 46, every: 3.5, horns: 3, size: 1.26 },
  wummbo: { name: 'König Wummbo', c: '#e8364f', d: '#8f1730', belly: '#ffc861', horn: '#ffd21f', hp: 48, every: 3.5, horns: 3, size: 1.2, king: true },
};

// goal: Punkte für einen Stern. crew: Gegner der Reihe nach, boss: Endgegner der letzten Sekunden.
// Besonderheiten: gold goldene Zielscheiben, stomp Stampfer (hüpfen), throws Wurfgeschosse (wegboxen), shield Schutzblase,
// blink springt blitzschnell woandershin, rage wird bei halber Kraft wütend, dark Licht aus, extra längere Serien.
// arena: Himmelsbild, Nebel, Boden (Rand, Matte, Mitte), Licht (Himmel, Boden, Sonne), Lichterkette, Horizont des Bildes
export const STAGES = [
  { name: 'Festwiese', goal: 1800, crew: ['wuschel', 'pluesch'], boss: 'pluesch', arena: { sky: 'show', y: 9, back: '#7a5ac0', deck: ['#c0503a', '#ffb04a', '#ffc870'], land: '#5a9a48', light: ['#fff0e0', '#8a6ab0', '#ffe0b0'], neon: ['#ffd23d', '#ff7ab8'] } },
  { name: 'Wolkenring', goal: 2000, new: ['punch', 'Neu: Goldene Zielscheiben zählen dreifach'], crew: ['pluesch', 'wuschel'], boss: 'zottel', gold: true, arena: { sky: 'glide-clouds', y: 4, back: '#ffd0c8', deck: ['#5a9ad8', '#8fd0f7', '#c0e8ff'], land: '#ffd8d8', light: ['#fff4f0', '#ffb0b8', '#fff0d0'], neon: ['#ffffff', '#ffd23d'] } },
  { name: 'Mondschlucht', goal: 2150, new: ['jump', 'Neu: Stampfer! Hüpf hoch'], crew: ['zottel', 'pluesch'], boss: 'rumpel', gold: true, stomp: true, arena: { sky: 'glide-canyon', y: 6, back: '#2a1a58', deck: ['#5a3a8a', '#9a6ad0', '#b48ae8'], land: '#4a2f78', light: ['#d8c8ff', '#5a3a90', '#e0e8ff'], neon: ['#46e6ff', '#ff70e0'] } },
  { name: 'Dschungelring', goal: 2250, new: ['punch', 'Neu: Box die Kokosnüsse weg'], crew: ['rumpel', 'zottel'], boss: 'knurps', gold: true, throws: { c: '#8a5a30', d: '#5a3518', name: 'Kokosnuss' }, arena: { sky: 'jungle', y: 8, back: '#bfe0b0', deck: ['#7a5a34', '#c9a060', '#dfbc80'], land: '#4f9a3a', light: ['#f4ffe0', '#4a8a3a', '#ffeeb8'], neon: ['#ffd23d', '#7dff9a'] } },
  { name: 'Blubberlabor', goal: 2400, new: ['punch', 'Neu: Hau die Schutzblase kaputt'], crew: ['knurps', 'rumpel'], boss: 'blubb', gold: true, stomp: true, shield: 5, arena: { sky: 'lab', y: 8, back: '#2a2048', deck: ['#5a3f9c', '#4fc8a0', '#7deac8'], land: '#3a2f5a', light: ['#e0d0ff', '#4a3a80', '#e8fff4'], neon: ['#b8ff5a', '#ff70e0'] } },
  { name: 'Eissturm', goal: 2500, new: ['punch', 'Neu: Das Monster springt blitzschnell weg'], crew: ['blubb', 'knurps'], boss: 'frost', gold: true, throws: { c: '#ffffff', d: '#a8d4ff', name: 'Schneeball' }, blink: true, arena: { sky: 'glide-storm', y: 5, back: '#8aa4c4', deck: ['#3f6fae', '#9ad4f5', '#d0efff'], land: '#dce8f6', light: ['#eef6ff', '#8aa8cc', '#f0f8ff'], neon: ['#ffffff', '#46b4ff'] } },
  { name: 'Donnerplanet', goal: 2600, new: ['duck', 'Neu: Bei halber Kraft wird es wütend'], crew: ['frost', 'blubb'], boss: 'donner', gold: true, stomp: true, blink: true, rage: true, arena: { sky: 'glide-rocks', y: 5, back: '#0a1c24', deck: ['#1f5a5a', '#2f8a80', '#5fc0a8'], land: '#16303a', light: ['#c0fff0', '#1f5a60', '#ffe0c0'], neon: ['#7dffc4', '#ffb02e'] } },
  { name: 'Neonnacht', goal: 2700, new: ['punch', 'Neu: Licht aus! Triff die leuchtende Scheibe'], crew: ['donner', 'frost'], boss: 'grollo', gold: true, shield: 6, rage: true, dark: true, arena: { sky: 'glide-neon', y: 7, back: '#140b38', deck: ['#241a5a', '#3a2a8a', '#5a3ab8'], land: '#1a1040', light: ['#d0b8ff', '#4a2a90', '#ffd8ff'], neon: ['#46e6ff', '#ff5ac0'] } },
  { name: 'Lavaring', goal: 2800, new: ['side', 'Neu: Fünf Schläge hintereinander!'], crew: ['grollo', 'donner'], boss: 'magma', gold: true, stomp: true, throws: { c: '#ffb02e', d: '#ff4a1a', name: 'Lavabrocken' }, rage: true, extra: 1, arena: { sky: 'glide-forge', y: 7, back: '#3a0f12', deck: ['#5a2a28', '#a84a30', '#e07a3a'], land: '#3a1a1c', light: ['#ffd0b0', '#a03018', '#ffd098'], neon: ['#ffb02e', '#ff5a2a'] } },
  { name: 'Königsarena', goal: 3000, new: ['punch', 'Finale: König Wummbo kann alles!'], crew: ['magma', 'grollo'], boss: 'wummbo', gold: true, stomp: true, throws: { c: '#ffd21f', d: '#e09a1a', name: 'Goldklumpen' }, shield: 6, blink: true, rage: true, dark: true, extra: 1, arena: { sky: 'arena', y: 7.5, back: '#1c0a2c', deck: ['#4a2a90', '#6a45c0', '#7d58d8'], land: '#2a1238', light: ['#e6d0ff', '#5a2a78', '#fff0d6'], neon: ['#ff5ac0', '#46e6ff'] } },
];
