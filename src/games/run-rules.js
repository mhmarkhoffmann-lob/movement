// Regeln des Abenteuerlaufs ohne Grafik: die zehn Level und der Aufbau der Strecke.
export const LENGTH = 720, BIOME = 240; // Nach 720 Metern wiederholen sich die drei Landschaften
const CHASE = [[196, 262], [426, 492], [628, 694]]; // Streckenteile, in denen der Verfolger kommt

const flakes = { color: '#ffffff', size: 0.06, v: 1 }, embers = { color: '#ffb02e', size: 0.055, v: -1.1 }, suds = { color: '#ffffff', size: 0.1, v: -0.7 }, dust = { color: '#fff3b0', size: 0.05, v: 0.25 }, glows = { color: '#fff07a', size: 0.055, v: 0.35 };
const SNOW = { look: 'snow', name: 'Lawine!', say: 'Lawine! Lauf schneller!', caught: 'Eingeschneit!', dust: ['#ffffff', '#dff1ff', '#bfe2fb'] };
const LAVA = { look: 'lava', name: 'Lavawelle!', say: 'Die Lava kommt! Lauf schneller!', caught: 'Heiße Füße!', dust: ['#ffd23d', '#ff7a1f', '#ff3d1f'] };
const FOAM = { look: 'foam', name: 'Schaumflut!', say: 'Der Schaum kommt! Lauf schneller!', caught: 'Eingeschäumt!', dust: ['#ff9ad8', '#c8ff7a', '#ffffff'] };
const ROCKS = { look: 'rocks', name: 'Asteroiden!', say: 'Asteroiden! Lauf schneller!', caught: 'Rumms!', dust: ['#c9a6ff', '#ff9ae0', '#fff3b0'] };
const STONES = { look: 'boulders', name: 'Rollsteine!', say: 'Die Steine rollen! Lauf schneller!', caught: 'Überrollt!', dust: ['#c9b48a', '#8a9a7a', '#fff3dc'] };

// Punkte je Meter und die Stufe fürs Tempo: 0 steht, 1 läuft, 2 schnell, 3 Vollgas. Etwas Spielraum nach unten, damit die Anzeige nicht flackert.
export const METRE = 0.5;
export function gear(speed, effort, easy, was = 0) {
  if (effort < 0.12) return 0;
  const k = speed / (easy ? 14 : 16); return k > (was > 2 ? 0.66 : 0.72) ? 3 : k > (was > 1 ? 0.44 : 0.5) ? 2 : 1;
}

// goal: Punkte für einen Stern. length: Meter bis zum Ziel. gap: Abstand der Hindernisse, normal und leicht.
// pairs: Anteil der Hindernisse, denen gleich das nächste folgt, chain: so viele höchstens hintereinander.
// ways: wie Wände ankommen (slide wandert, roll rollt heran, fall fällt vom Himmel). dark: Sichtweite. jump: Höhe und Dauer der Sprünge.
// lands: drei Landschaften aus worlds.js, cast: Figuren, air: was in der Luft schwebt (v > 0 fällt, v < 0 steigt), chase: Verfolger.
export const STAGES = [
  { name: 'Zuckerwiese', goal: 900, length: 560, gap: [26, 32], pairs: 0, lands: ['meadow', 'meadow', 'meadow'], cast: ['fox', 'dragon'], fly: 'stars' },
  { name: 'Gletscher', goal: 1150, new: ['run', 'Neu: Lawine! Lauf schneller'], length: 620, gap: [24, 30], pairs: 0, lands: ['snow', 'glacier', 'snow'], cast: ['mammoth', 'sabre'], air: flakes, fly: 'ice', chase: SNOW },
  { name: 'Palmental', goal: 1300, new: ['jump', 'Neu: zwei Hindernisse kurz nacheinander'], length: 660, gap: [23, 29], pairs: 0.25, lands: ['palms', 'palms', 'palms'], cast: ['monkey', 'frog'], air: glows, fly: 'jungle' },
  { name: 'Chaos-Labor', goal: 1450, new: ['side', 'Neu: Wände, die hin und her wandern'], length: 700, gap: [22, 27], pairs: 0.25, ways: ['slide'], lands: ['workshop', 'bubbles', 'sparks'], cast: ['blinki', 'rotor'], air: suds, fly: 'lab', chase: FOAM },
  { name: 'Kristallhöhle', goal: 1600, new: ['side', 'Neu: Es ist dunkel. Hindernisse tauchen spät auf'], length: 740, gap: [21, 26], pairs: 0.28, dark: 46, lands: ['cave', 'icecave', 'cave'], cast: ['fox', 'dragon'], air: { ...glows, color: '#7df0ff' }, fly: 'space', chase: SNOW },
  { name: 'Vulkanburg', goal: 1800, new: ['duck', 'Neu: drei Hindernisse hintereinander'], length: 780, gap: [20, 25], pairs: 0.4, chain: 3, lands: ['ashland', 'castle', 'crater'], cast: ['salamander', 'golem'], air: embers, fly: 'volcano', chase: LAVA },
  { name: 'Pudermond', goal: 1950, new: ['jump', 'Neu: Riesensprünge! Hol dir die hohen Sterne'], length: 820, gap: [19.5, 24], pairs: 0.52, jump: { high: 3.1, time: 0.95 }, lands: ['moon', 'moon', 'moon'], cast: ['bear', 'alien'], air: dust, fly: 'space', chase: ROCKS },
  { name: 'Tempelwald', goal: 2150, new: ['side', 'Neu: Wächter rollen dir entgegen'], length: 860, gap: [19, 23], pairs: 0.54, ways: ['roll'], lands: ['temple', 'dusk', 'temple'], cast: ['monkey', 'frog'], air: glows, fly: 'jungle', chase: STONES },
  { name: 'Asteroidengürtel', goal: 2350, new: ['side', 'Neu: Brocken fallen vom Himmel'], length: 900, gap: [18, 22], pairs: 0.56, ways: ['fall'], lands: ['belt', 'comet', 'belt'], cast: ['bear', 'alien'], air: dust, fly: 'space', chase: ROCKS },
  { name: 'Sternengipfel', goal: 2550, new: ['fast', 'Finale: Alles auf einmal!'], length: 960, gap: [17, 21], pairs: 0.6, chain: 3, ways: ['slide', 'roll', 'fall'], lands: ['crown', 'polar', 'crown'], cast: ['fox', 'dragon'], air: { ...dust, color: '#ffd86b' }, fly: 'volcano', chase: LAVA },
];

// Der n-te Streckenteil, in dem der Verfolger kommt
export function chaseZone(n) { return CHASE[n % 3].map((z) => z + LENGTH * Math.floor(n / 3)); }
const chaseAt = (a, b) => { for (let n = 0; ; n++) { const q = chaseZone(n); if (q[0] > b) return null; if (q[1] > a) return q; } };

// Baut die Strecke eines Levels. Der Abstand bleibt immer groß genug zum Reagieren. Mit gleichem seed entsteht dieselbe Strecke.
export function course(seed, easy, n) {
  const { gap: gaps, pairs, chain = 2, ways, chase, jump, length: to } = STAGES[n - 1], r = rand(seed + n * 7919), list = [], gap = gaps[easy ? 1 : 0], close = Math.max(easy ? 15 : 13, gap * 0.62), high = (jump?.high || 1.75) - 0.05;
  const coins = (z, lane, n, arc) => { for (let i = 0; i < n; i++) list.push({ type: 'coin', z: z + i * 1.9, lane, y: arc ? 1 + Math.sin(((i + 0.5) / n) * Math.PI) * high : 1 }); };
  coins(16, 0, 6);
  const intro = ['log', 'arch', 'side', 'log', 'side', 'arch'];
  let z = 48, i = 0, lastType = '', row = 0, walls = 0;
  while (z < to - 30) {
    let type = intro[i] || ['log', 'arch', 'side', 'side', 'log'][Math.floor(r() * 5)];
    if (type === lastType && type !== 'side') type = 'side';
    lastType = type;
    if (Math.abs(((z + BIOME / 2) % BIOME) - BIOME / 2) < 9) z += 12; // Platz für das Tor
    const run = chase && chaseAt(z - 14, z + 12);
    if (run) { z = run[1] + 16; row = 0; continue; }
    const more = i > 1 && row < chain - 1 && r() < pairs, tight = more || row > 0; row = more ? row + 1 : 0;
    if (type === 'side') {
      const mid = r() < Math.max(0.1, 0.4 - n * 0.04), free = mid ? [-1, 1] : [r() < 0.5 ? -1 : 1], blocked = [-1, 0, 1].filter((l) => !free.includes(l)), way = ways?.[walls++ % ways.length];
      list.push({ type, z, blocked, free, ...(way && !(way === 'roll' && more) ? { way } : null) });
      coins(z - 5, free[Math.floor(r() * free.length)], more ? 4 : 6);
    } else {
      list.push({ type, z });
      if (type === 'log') coins(z - 4.6, 0, 6, true); else if (!more) coins(z + 5, 0, 4);
    }
    i++;
    if (more) { z += close; continue; }
    if (i % 6 === 0) list.push({ type: 'turbo', z: z + gap * 0.5, lane: 0, y: 1.1 });
    else if (!tight && r() < 0.6) coins(z + gap * 0.42, Math.floor(r() * 3) - 1, gap < 24 ? 3 : 4);
    z += gap * (0.9 + r() * 0.25);
  }
  return list.filter((o) => o.z < to - 8 && !(chase && chaseAt(o.z - 6, o.z + 6))).sort((a, b) => a.z - b.z);
}
function rand(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
