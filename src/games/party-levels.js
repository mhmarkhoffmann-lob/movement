// Die zehn Level der Spiele für mehrere: Welt, Besonderheit, Ziel. Ohne Bild und Ton, geprüft in tests/party-levels.test.mjs.
// Ein Level ist geschafft, wenn die Gruppe zusammen den ersten Stern holt.
export const WORLDS4 = {
  arena: { fog: '#2a0f46', floor: '#3a2068', edge: '#5a3a98', sky: '#f0dcff', ground: '#5a3a88', sun: '#fff0d6', prop: 'lolli', tint: ['#ff5fa8', '#46e6ff', '#ffd21f'], water: '#3a5ac8' },
  show: { fog: '#e0a890', floor: '#5fae5c', edge: '#f2d27a', sky: '#ffeede', ground: '#7a5a98', sun: '#ffd8a8', prop: 'tree', tint: ['#ff9ac0', '#ffb45a', '#b58bff'], water: '#7a8ae0' },
  candy: { fog: '#f6b8c8', floor: '#f7cfe0', edge: '#fff0d8', sky: '#fff0f4', ground: '#c98ab0', sun: '#fff0d8', prop: 'lolli', tint: ['#ff3d6e', '#ffd21f', '#46e6ff'], water: '#ff8ac0' },
  reef: { fog: '#1a7a9a', floor: '#d8c08a', edge: '#f2e2b4', sky: '#c8fff8', ground: '#1a6a80', sun: '#e8fff0', prop: 'coral', tint: ['#ff6a8a', '#ffa04a', '#c07aff'], water: '#1f9ac0' },
  lab: { fog: '#5a4a60', floor: '#8a7a88', edge: '#c8b8d0', sky: '#f2ecff', ground: '#6a5a7a', sun: '#ffeed0', prop: 'crystal', tint: ['#6aff7a', '#ff6af0', '#5ad8ff'], water: '#5ad07a' },
  canyon: { fog: '#5a3a80', floor: '#4a3478', edge: '#8a5ac8', sky: '#d8c8ff', ground: '#4a2a80', sun: '#ffd0f0', prop: 'crystal', tint: ['#ff7af0', '#7af0ff', '#b08aff'], water: '#6a4ad0' },
  neon: { fog: '#231650', floor: '#1c1644', edge: '#25e8ff', sky: '#c0b8ff', ground: '#4a2aa0', sun: '#e8c8ff', prop: 'tower', tint: ['#25e8ff', '#ff3fc0', '#ffe14a'], water: '#2a2a90' },
  cave: { fog: '#1c1440', floor: '#2c2058', edge: '#5a48a8', sky: '#a898ff', ground: '#2a1a5a', sun: '#c8d8ff', prop: 'crystal', tint: ['#46e6ff', '#ff70e0', '#b8a6ff'], water: '#28388a', dim: 0.62 },
  space: { fog: '#3a2f6a', floor: '#8a86a8', edge: '#c8c4e0', sky: '#e8dcff', ground: '#4a4080', sun: '#ffe8d8', prop: 'rock', tint: ['#a8a0c8', '#c8b8e8', '#8a80b0'], water: '#4a3aa0' },
  sun: { fog: '#e89a5a', floor: '#e8b45a', edge: '#fff0b8', sky: '#fff4d0', ground: '#d87a4a', sun: '#fff0b0', prop: 'column', tint: ['#fff0b8', '#ffc83a', '#ff8a5a'], water: '#e87a5a' },
  day: { fog: '#c8ecf0', floor: '#7ccf5a', edge: '#e8cf92', sky: '#ffffff', ground: '#5a9a6a', sun: '#fff4d8', prop: 'tree', tint: ['#3fae52', '#58c45a', '#2f9a5a'], water: '#2fa8c8' },
  snow: { fog: '#dcecff', floor: '#f0f7ff', edge: '#c8e2f8', sky: '#ffffff', ground: '#8ab0d8', sun: '#fff8e8', prop: 'pine', tint: ['#2f8a6a', '#3f9a78', '#dff2ff'], water: '#6ab8e8' },
  jungle: { fog: '#bfe4d8', floor: '#5cb85a', edge: '#e8cf92', sky: '#f2fff0', ground: '#3a8a8a', sun: '#fff0cc', prop: 'palm', tint: ['#2f9a4a', '#46b85a', '#2f8a5a'], water: '#2fa8c8' },
  clouds: { fog: '#f0b8b0', floor: '#ffe0dc', edge: '#fff6f0', sky: '#fff0ea', ground: '#c88aa8', sun: '#ffd8b0', prop: 'lolli', tint: ['#ffffff', '#ffd0dc', '#c8b8ff'], water: '#ffb0b8' },
  aurora: { fog: '#24446a', floor: '#a8c0e8', edge: '#dbe6ff', sky: '#d0e8ff', ground: '#3a5a98', sun: '#c8ffe8', prop: 'pine', tint: ['#2a6a7a', '#3a8a8a', '#c8dcff'], water: '#2a5a98' },
  volcano: { fog: '#8a4a50', floor: '#54323e', edge: '#ff8a3a', sky: '#ffd8c0', ground: '#7a3a3a', sun: '#ffb080', prop: 'rock', tint: ['#4a3448', '#6a4450', '#3a2838'], water: '#d8582a' },
  storm: { fog: '#a8bcd0', floor: '#dce8f4', edge: '#b0c8e0', sky: '#f0f8ff', ground: '#7a9ab8', sun: '#e8f4ff', prop: 'pine', tint: ['#4a7a8a', '#5a8a98', '#e8f4ff'], water: '#4a7a98' },
  forge: { fog: '#4a1c18', floor: '#3a2228', edge: '#ff8a1f', sky: '#ffc8a8', ground: '#a83a18', sun: '#ffb070', prop: 'rock', tint: ['#4a2a28', '#6a3a30', '#2a181c'], water: '#e8501a' },
};
const IMG = { candy: 'glide-candy', reef: 'glide-reef', canyon: 'glide-canyon', neon: 'glide-neon', sun: 'glide-sun', clouds: 'glide-clouds', storm: 'glide-storm', forge: 'glide-forge' };
for (const [k, w] of Object.entries(WORLDS4)) w.img = `sky-${IMG[k] || k}`;

// goal: Punkte im Schnitt je Person für den ersten Stern (Farbalarm: Anteil des Möglichen)
export const ALARM = [
  { name: 'Manege', world: 'arena', plan: ['solo', 'solo', 'solo', 'all'], goal: 0.42, new: ['front', 'Deine Farbe? Renn nach vorne!'] },
  { name: 'Ballonwiese', world: 'show', plan: ['solo', 'riddle', 'solo', 'riddle', 'all'], goal: 0.44, new: ['front', 'Neu: Rätsel. Welches Tier ist gemeint?'] },
  { name: 'Zuckerplatz', world: 'candy', plan: ['solo', 'duo', 'riddle', 'duo', 'solo', 'all'], goal: 0.46, new: ['front', 'Neu: Zwei Farben auf einmal'] },
  { name: 'Unter Wasser', world: 'reef', plan: ['solo', 'fake', 'duo', 'fake', 'riddle', 'solo', 'fake', 'all'], goal: 0.48, new: ['still', 'Neu: Falsche Farben. Niemand rennt!'] },
  { name: 'Verrücktes Labor', world: 'lab', plan: ['solo', 'order', 'duo', 'fake', 'order', 'riddle', 'order', 'all'], goal: 0.5, new: ['front', 'Neu: Der Reihe nach, einer nach dem anderen'] },
  { name: 'Kristallschlucht', world: 'canyon', plan: ['word', 'duo', 'fake', 'word', 'order', 'word', 'all'], goal: 0.52, new: ['still', 'Neu: Das Wort zählt, nicht die Farbe!'] },
  { name: 'Neonstadt', world: 'neon', plan: ['solo', 'not', 'fake', 'word', 'order', 'not', 'all'], goal: 0.54, new: ['still', 'Neu: „Alle außer …“, nur einer bleibt stehen'] },
  { name: 'Dunkle Höhle', world: 'cave', plan: ['hear', 'duo', 'fake', 'hear', 'order', 'hear', 'riddle', 'all'], goal: 0.56, new: ['still', 'Neu: Es ist dunkel. Hör genau hin!'] },
  { name: 'Mondbasis', world: 'space', plan: ['memo', 'word', 'fake', 'memo', 'order', 'memo', 'riddle', 'memo', 'all'], goal: 0.58, new: ['still', 'Neu: Farben merken, erst bei „Los!“ rennen'] },
  { name: 'Sonnenpalast', world: 'sun', plan: ['word', 'fake', 'memo', 'order', 'not', 'fake', 'hear', 'memo', 'order', 'all'], goal: 0.6, new: ['front', 'Alles auf einmal!'] },
];
// sleep: Schlaf in Sekunden, look: wie lange es schaut, fake: Anteil Blinzeln, still: erlaubte Bewegung (leicht, schwer), hunt: nötiges Tempo auf der Flucht
export const NAP = [
  { name: 'Zuckerland', world: 'candy', sleep: 5.2, look: 1.7, fake: 0, still: 1.2, hunt: 0.34, goal: 330, new: ['still', 'Es dreht sich um: Nicht bewegen!'] },
  { name: 'Kuchenwiese', world: 'day', sleep: 4.9, look: 1.9, fake: 0.35, still: 1.15, hunt: 0.36, goal: 340, new: ['still', 'Neu: Manchmal blinzelt es nur'] },
  { name: 'Schneetorte', world: 'snow', sleep: 4.7, look: 1.9, fake: 0.15, twice: 0.5, still: 1.1, hunt: 0.38, goal: 350, new: ['still', 'Neu: Es schaut gern zweimal hin'] },
  { name: 'Dschungelcamp', world: 'jungle', sleep: 4.6, look: 2.4, fake: 0.15, duck: 0.5, still: 1.1, hunt: 0.4, goal: 350, new: ['duck', 'Neu: Bei „Klein machen!“ ducken und so bleiben'] },
  { name: 'Marmeladenriff', world: 'reef', sleep: 4.6, look: 2, fake: 0.2, jam: 2, still: 1.05, hunt: 0.42, goal: 360, new: ['jump', 'Neu: Hüpf über die Marmelade'] },
  { name: 'Wolkenbett', world: 'clouds', sleep: 4.4, look: 2, fake: 0.2, baby: 0.45, still: 1.05, hunt: 0.44, goal: 360, new: ['still', 'Neu: Das Monsterkind passt auch auf'] },
  { name: 'Nachthöhle', world: 'cave', sleep: 4.3, look: 2, fake: 0, dark: true, jam: 1, still: 1, hunt: 0.46, goal: 360, new: ['still', 'Neu: Dunkel! Hör auf das Knurren'] },
  { name: 'Polarlicht', world: 'aurora', sleep: 6.4, look: 2, fake: 0.2, sneak: 0.62, still: 1, hunt: 0.48, goal: 320, new: ['run', 'Neu: Nicht zu wild rennen, Lärm weckt das Monster'] },
  { name: 'Lavaküche', world: 'forge', sleep: 4.6, look: 2, fake: 0.25, home: true, jam: 1, still: 0.95, hunt: 0.5, goal: 330, new: ['run', 'Neu: Bring dein Stück auch wieder zurück'] },
  { name: 'Monstermond', world: 'space', sleep: 4.4, look: 2.1, fake: 0.2, twice: 0.25, duck: 0.25, baby: 0.25, jam: 1, home: true, still: 0.9, hunt: 0.54, goal: 330, new: ['still', 'Alles auf einmal!'] },
];
// legs: Abschnitte, len: Länge, set: Hindernisse je Abschnitt (H Hürde, B Balken zum Ducken, T Turbo-Streifen), par: Sekunden für den ersten Stern
export const RELAY = [
  { name: 'Blumenwiese', world: 'day', legs: 4, len: 50, set: ['H'], par: 72, new: ['jump', 'Hüpf über die Hürden'] },
  { name: 'Ballonwiese', world: 'show', legs: 6, len: 50, set: ['HH', 'H'], par: 98, new: ['home', 'Neu: Sechs Abschnitte, mehr Hürden'] },
  { name: 'Schneebahn', world: 'snow', legs: 6, len: 52, set: ['B', 'HB', 'BH'], par: 98, new: ['duck', 'Neu: Duck dich unter den Balken'] },
  { name: 'Eisbahn', world: 'aurora', legs: 6, len: 52, set: ['H', 'HB'], ice: 0.42, par: 98, new: ['run', 'Neu: Eis! Es rutscht und dauert, bis du schnell bist'] },
  { name: 'Neonpiste', world: 'neon', legs: 6, len: 60, set: ['HT', 'TB', 'THT'], par: 95, new: ['run', 'Neu: Turbo-Streifen, renn dort volle Kraft'] },
  { name: 'Kristallpfad', world: 'canyon', legs: 7, len: 50, vary: 22, set: ['HB', 'H', 'BHT'], par: 102, new: ['front', 'Neu: Jeder Abschnitt ist anders lang. Seid bereit!'] },
  { name: 'Vulkanlauf', world: 'volcano', legs: 6, len: 56, set: ['HB', 'HH', 'BT'], ball: 4.6, par: 93, new: ['fast', 'Neu: Eine Lavakugel rollt hinter euch her'] },
  { name: 'Schneesturm', world: 'storm', legs: 6, len: 54, set: ['HB', 'BH'], wind: 0.55, par: 96, new: ['fast', 'Neu: Gegenwind! Dann hilft nur schneller rennen'] },
  { name: 'Lavaschmiede', world: 'forge', legs: 8, len: 48, set: ['HBH', 'BHB', 'HHB'], par: 104, new: ['jump', 'Neu: Dreierserien, acht Abschnitte'] },
  { name: 'Sonnentempel', world: 'sun', legs: 8, len: 50, vary: 14, set: ['HBT', 'BHH', 'THB'], ball: 4.9, wind: 0.65, par: 103, new: ['fast', 'Alles auf einmal!'] },
];
// kinds: Reihenfolge auf dem Fluss, gap: Abstand in Metern, hp: Schläge bis zum Sieg, slam: Sekunden zwischen den Hieben, goal: Punkte für den zweiten Stern
export const BOAT = [
  { name: 'Dschungelfluss', world: 'jungle', kinds: ['lamps', 'lamps'], gap: 34, hp: 9, slam: 7.5, goal: 560, foe: '#ff5a6e', new: ['paddle', 'Alle im gleichen Takt paddeln'] },
  { name: 'Entenbach', world: 'day', kinds: ['lamps', 'rock'], gap: 33, hp: 10, slam: 7, goal: 560, foe: '#ff9a3a', new: ['lean', 'Neu: Felsen. Lehnt euch gemeinsam weg'] },
  { name: 'Abendsee', world: 'show', kinds: ['lamps', 'rock', 'bridge'], gap: 32, hp: 11, slam: 6.6, goal: 580, foe: '#b58bff', new: ['duck', 'Neu: Brücken. Alle ducken!'] },
  { name: 'Riffströmung', world: 'reef', kinds: ['lamps', 'rock', 'lamps', 'bridge'], gap: 32, flow: 0.55, hp: 12, slam: 6.2, goal: 580, foe: '#ff7ab8', new: ['lean', 'Neu: Strömung. Haltet zusammen dagegen'] },
  { name: 'Limofluss', world: 'candy', kinds: ['duck', 'lamps', 'duck', 'bridge'], gap: 32, hp: 13, slam: 6, goal: 590, foe: '#5ad6c0', new: ['lean', 'Neu: Riesen-Enten schwimmen hin und her'] },
  { name: 'Sturmsee', world: 'storm', kinds: ['wave', 'lamps', 'rock', 'wave', 'bridge'], gap: 32, hp: 14, slam: 5.8, goal: 590, foe: '#5a8aff', new: ['jump', 'Neu: Wellen. Hüpft alle zusammen!'] },
  { name: 'Polarnacht', world: 'aurora', kinds: ['rock', 'lamps', 'bridge', 'duck', 'wave'], gap: 31, dark: true, hp: 14.5, slam: 5.6, goal: 590, foe: '#7dffc4', new: ['lean', 'Neu: Nebel. Ihr seht alles erst spät'] },
  { name: 'Tropfsteinhöhle', world: 'cave', kinds: ['quiet', 'lamps', 'rock', 'quiet', 'bridge'], gap: 34, hp: 15, slam: 5.4, goal: 600, foe: '#ffd23d', new: ['still', 'Neu: Krokodile schlafen. Paddel still halten!'] },
  { name: 'Zauberschlucht', world: 'canyon', kinds: ['gate', 'bridge', 'gate', 'wave', 'lamps'], gap: 32, hp: 16, slam: 5.2, goal: 600, foe: '#ff5af0', new: ['lean', 'Neu: Enge Felsentore. Genau zielen!'] },
  { name: 'Goldener Strom', world: 'sun', kinds: ['gate', 'wave', 'duck', 'bridge', 'quiet', 'rock', 'lamps'], gap: 31, flow: 0.4, hp: 17, slam: 5, goal: 620, foe: '#ff3d2a', new: ['paddle', 'Alles auf einmal!'] },
];
export const opened = (n, got) => n === 1 || (got[n - 1] || 0) > 0;
// Fortschritt zu den Sternen als Zahl von 0 bis 3, aus einem Wert und den drei Schwellen
export function reach(v, marks) { let k = 0; while (k < 3 && v >= marks[k]) k++; return k === 3 ? 3 : k + Math.max(0, Math.min(0.999, (v - (k ? marks[k - 1] : 0)) / (marks[k] - (k ? marks[k - 1] : 0)))); }
// Dasselbe für Zeiten: Je kürzer, desto mehr
export const inTime = (sec, par) => [1, 0.86, 0.74].filter((k) => sec <= par * k).length;
