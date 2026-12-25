// Regeln für Wolkenjäger ohne Grafik: Steuerung, Gegnerwellen, Schüsse, Extras, Endgegner und Sterne.
// Das Bild ist 32 breit und 18 hoch, die Mitte liegt bei 0/0. Die Kinder fliegen unten nach oben, die Gegner kommen von oben.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;

export const W = 16, H = 9;
export const WAVES = 50, BOSS = 45; // Sekunden bis zum Endgegner und höchstens gegen ihn
export const SIDE = 13.4, BASE = -5.6; // so weit nach außen kommen die Flugzeuge, und auf dieser Höhe fliegen sie
export const GROUND = 5; // Tempo des Bodens, mit ihm ziehen die Geschütztürme vorbei
export const PASS = 20; // Punkte für eine Lichtschranke
export const HURT = 30, FAIL = 100, STAR = 10, STREAK = 50, WIN = 300;
export const MAXGUN = 5, MAXBOMBS = 3;
export const TIME = { rocket: 12, drone: 16, shield: 15 }; // Sekunden

// foes: welche Gegner vorkommen, gap: Sekunden zwischen den Wellen, attacks: Angriffe des Endgegners
export const STAGES = [
  { boss: 'Baron Brumm', foes: ['bat', 'disc'], gap: 3.5, attacks: ['fan', 'rain'], new: ['side', 'Geh nach links und rechts, du schießt von selbst'] },
  { boss: 'Käpt’n Käfer', foes: ['bat', 'tower', 'disc', 'wasp'], gap: 3.2, attacks: ['aim', 'call', 'fan'], new: ['punch', 'Neu: Geschütztürme am Boden'] },
  { boss: 'Donnerqualle', foes: ['bat', 'wasp', 'puff', 'disc'], gap: 3, attacks: ['laser', 'ring', 'rain'], new: ['side', 'Neu: Stachelkugeln platzen, halte Abstand'] },
  { boss: 'Magmaul', foes: ['disc', 'bomber', 'tower', 'wasp', 'bat'], gap: 2.8, attacks: ['rain', 'laser', 'fan', 'aim'], new: ['side', 'Neu: Schwere Brocken halten viel aus'] },
  { boss: 'Kaiser Komet', foes: ['wasp', 'puff', 'bomber', 'disc', 'bat'], gap: 2.6, attacks: ['ring', 'laser', 'call', 'rain', 'fan'], new: ['jump', 'Neu: Heb dir Superbomben für den Kaiser auf'] },
  { boss: 'Yeti Zapfen', foes: ['bat', 'block', 'wasp', 'disc', 'puff'], gap: 2.55, attacks: ['split', 'rain', 'aim', 'fan'], new: ['side', 'Neu: Eisblöcke zerspringen in zwei Splitter'] },
  { boss: 'Sultan Skorpion', foes: ['snake', 'tower', 'wasp', 'bomber', 'snake', 'disc'], gap: 2.5, attacks: ['spiral', 'call', 'laser', 'aim'], new: ['side', 'Neu: Sandschlangen, lang und wendig'] },
  { boss: 'Direktor Blinker', foes: ['disc', 'wall', 'wasp', 'tower', 'wall', 'puff'], gap: 2.45, attacks: ['wall', 'fan', 'spiral', 'laser'], new: ['side', 'Neu: Lichtschranken, flieg durch die Lücke'] },
  { boss: 'Graf Flatterzahn', foes: ['ghost', 'bat', 'wasp', 'ghost', 'wall', 'bomber', 'puff'], gap: 2.35, attacks: ['sweep', 'ring', 'call', 'split', 'spiral'], new: ['side', 'Neu: Gespenster, triff sie, wenn sie sichtbar sind'] },
  { boss: 'Admiral Donnerbart', foes: ['snake', 'block', 'ghost', 'bomber', 'wall', 'wasp', 'puff'], gap: 2.2, attacks: ['spiral', 'wall', 'sweep', 'split', 'rain', 'call', 'ring'], twice: true, new: ['jump', 'Der letzte Einsatz: Der Admiral kommt zweimal'] },
];
// r: Größe für Treffer, hp: Kraft, pts: Punkte
export const KINDS = {
  bat: { r: 1, hp: 1, pts: 10 }, disc: { r: 1.15, hp: 2, pts: 20 }, wasp: { r: 0.95, hp: 1.5, pts: 20 }, puff: { r: 1.25, hp: 4, pts: 30 }, bomber: { r: 2.1, hp: 12, pts: 60 }, tower: { r: 1.2, hp: 3, pts: 30 },
  block: { r: 1.4, hp: 3, pts: 20 }, chip: { r: 0.8, hp: 1, pts: 10 }, snake: { r: 0.95, hp: 1.5, pts: 10 }, ghost: { r: 1.15, hp: 2, pts: 30 }, gold: { r: 1.2, hp: 3, pts: 30 },
};
export const DOWN = [[0.7, 0.87], [0.8, 0.94]]; // Anteil abgeschossener Gegner für den zweiten und dritten Stern, allein und zu zweit
// Ab dem vierten Level kommen mehr Gegner durch, dafür genügt für die Sterne etwas weniger
export const goals = (n, two) => DOWN[+two].map((d) => d * (1 - Math.max(0, n - 3) * 0.022));
// Kraft der Gegner je Level, so abgestimmt, dass jedes Level schwerer ist als das davor
const TOUGH = [1, 1.2, 1.4, 1.7, 2.1, 2.7, 2.35, 2.8, 3.5, 3.3];
const ITEMS = ['gun', 'rocket', 'gun', 'shield', 'drone', 'gun', 'bomb', 'gun', 'rocket', 'shield', 'drone', 'bomb'];

// Das Flugzeug steht da, wo das Kind steht. Gemessen wird die Stelle im Kamerabild, nicht die Bewegung: Wer links stehen bleibt, bleibt links.
// Lehnen hilft mit. Ergebnis x von -1 bis 1. wide: Schritte zur Seite in Rumpflängen bis zum Rand, zu zweit ist weniger Platz.
export class Helm {
  constructor(two = false) { this.x = 0; this.mid = null; this.wide = two ? 1.15 : 1.5; }
  read(m, aspect, learn = false) {
    const S = m.S || 0.16; if (this.mid === null || learn) this.mid = m.camX;
    this.x = clamp(((m.camX - this.mid) * aspect / S + clamp(m.tilt || 0, -0.5, 0.5) * 0.9) / this.wide, -1, 1);
    return this;
  }
}

// Schaden pro Sekunde je Waffenstufe
const POWER = [0, 1, 1, 1, 1, 1.4], BARRELS = [[], [0], [-0.35, 0.35], [-0.45, 0, 0.45], [-0.8, -0.4, 0, 0.4, 0.8], [-0.8, -0.4, 0, 0.4, 0.8]], RATE = 0.2;
export const strength = (gun) => BARRELS[gun].length * POWER[gun] / RATE;

export class Sky {
  constructor(rand, n, { players = 1, easy = true, lives = 3 } = {}) {
    this.r = rand; this.n = n; this.S = STAGES[n - 1]; this.easy = easy; this.two = players > 1; this.base = n > 3 ? 2 : 1; this.max = lives; this.pace = (easy ? 0.78 : 1) * (1 + (n - 1) * 0.05);
    this.t = 0; this.id = 0; this.foes = []; this.shots = []; this.rockets = []; this.bullets = []; this.items = []; this.stars = []; this.walls = []; this.events = []; this.queue = [];
    this.boss = null; this.state = 'waves'; this.nextWave = 1.5; this.nextGold = 3.5; this.given = 0; this.seen = 0; this.down = 0; this.last = '';
    this.pilots = Array.from({ length: players }, (_, i) => ({ i, low: players > 1 ? (i ? -0.7 : 0.7) : 0, home: players > 1 ? (i ? 5.5 : -5.5) : 0, x: players > 1 ? (i ? 5.5 : -5.5) : 0, y: -13, vx: 0, in: 0, on: true, hearts: lives, guard: 2, out: 0, gun: this.base, bombs: 1, wait: 0, volley: 0, bombT: 0, rocket: 0, rocketT: 0, boxT: 0, drone: 0, shield: 0, points: 0, kills: 0, combo: 0, best: 0, hits: 0, items: 0 }));
  }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  take() { const e = this.events; this.events = []; return e; }
  get over() { return this.state === 'won' || this.state === 'lost'; }
  get k() { return this.state === 'waves' ? this.t / WAVES : 1; }
  get rate() { return this.seen ? this.down / this.seen : 0; }
  get medals() { return this.state !== 'won' ? 0 : 1 + goals(this.n, this.two).filter((d) => this.rate >= d).length; }
  alive() { return this.pilots.filter((p) => p.on && p.out <= 0); }

  step(dt) {
    this.t += dt; const e = dt * this.pace;
    for (const p of this.pilots) this.fly(p, dt);
    if (this.state === 'waves') this.plan();
    for (const q of this.queue) q.at -= e; for (const q of this.queue.filter((x) => x.at <= 0)) this.enter(q); this.queue = this.queue.filter((x) => x.at > 0);
    for (const f of this.foes) this.move(f, e);
    if (this.boss) this.rule(this.boss, dt, e);
    this.shoot(dt); this.fall(e); this.touch(dt);
    const inside = (o, m = 3) => Math.abs(o.x) < W + 5 && o.y > -H - m && o.y < H + 7;
    this.foes = this.foes.filter((f) => !f.dead && inside(f)); this.bullets = this.bullets.filter((b) => !b.dead && inside(b)); this.shots = this.shots.filter((s) => !s.dead && s.y < H + 1); this.rockets = this.rockets.filter((s) => !s.dead && inside(s, 1));
    this.items = this.items.filter((s) => !s.dead && inside(s)); this.stars = this.stars.filter((s) => !s.dead && inside(s)); this.walls = this.walls.filter((w) => w.y > -H - 1);
  }

  fly(p, dt) {
    p.guard = Math.max(0, p.guard - dt); p.bombT = Math.max(0, p.bombT - dt); p.boxT = Math.max(0, p.boxT - dt); for (const k in TIME) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    if (p.out > 0) { p.out -= dt; p.y = damp(p.y, -15, 1.5, dt); if (p.out <= 0) { p.hearts = this.max; p.guard = 3; this.say('back', { i: p.i }); } return; }
    const x = p.on ? p.in : 0, to = x > 0 ? mix(p.home, SIDE, x) : mix(p.home, -SIDE, -x), was = p.x;
    p.x += clamp(damp(p.x, to, 9, dt) - p.x, -34 * dt, 34 * dt); p.y = damp(p.y, BASE + p.low, 3, dt); p.vx = damp(p.vx, (p.x - was) / dt, 12, dt);
  }

  // Wellen: Jede hat eine eigene Form. Alle kommen von oben, manche schräg von der Seite.
  plan() {
    if (this.t >= this.nextGold && this.t < WAVES - 3) { this.nextGold += this.two ? 5.2 : 6.5; this.queue.push({ at: 0, kind: 'gold', x: (this.r() - 0.5) * 20, y: H + 2 }); }
    if (this.t >= WAVES && !this.foes.length || this.t > WAVES + 6) { this.meet(); return; }
    if (this.t < this.nextWave || this.t > WAVES - 2.5) return;
    this.nextWave += this.S.gap * (this.easy ? 1 : 0.85) * (this.two ? 0.88 : 1);
    const L = this.S.foes; let kind; if (this.wave === undefined) { this.wave = 0; kind = L[0]; } else do kind = L[Math.floor(this.r() * L.length)]; while (kind === this.last && L.length > 1); this.last = kind; this.wave++;
    const many = Math.round((3.4 + Math.min(2, this.t / 22) + this.n * 0.25) * (this.easy ? 1 : 1.2)), add = (at, x, y, more) => this.queue.push({ at, kind, x, y, ...more }), form = Math.floor(this.r() * 3), s = this.r() < 0.5 ? -1 : 1, x0 = (this.r() - 0.5) * 18, top = H + 1.5;
    if (kind === 'bat') { const m = many + 1; for (let k = 0; k < m; k++) { const q = k - (m - 1) / 2; add(form === 1 ? Math.abs(q) * 0.3 : form ? 0 : k * 0.45, form === 1 ? x0 * 0.5 + q * 2.6 : form ? q * 4.4 : x0, top, { ph: form ? 0 : k * 0.5, amp: form ? 0.7 : 2.6 }); } } // Keil, Reihe oder Schlange
    else if (kind === 'disc') { for (let k = 0; k < many; k++) add(k * 0.55, form ? s * (W + 1.5) : x0, form ? 6.5 : top, { side: form ? -s : 0, amp: 3, gun: k % 2 === 0 }); }
    else if (kind === 'wasp') for (let k = 0; k < Math.max(2, many - 2); k++) add(k * 0.8, (this.r() - 0.5) * 26, top);
    else if (kind === 'puff') for (let k = 0; k < Math.max(2, many - 3); k++) add(k, (this.r() - 0.5) * 24, top + 0.3, { stop: 0.5 + this.r() * 3.5 });
    else if (kind === 'block') for (let k = 0; k < Math.max(2, many - 3); k++) add(k * 0.9, (this.r() - 0.5) * 22, top + 0.5);
    else if (kind === 'ghost') for (let k = 0; k < Math.max(2, many - 2); k++) add(k * 0.6, (this.r() - 0.5) * 24, top, { ph: k * 0.7 });
    else if (kind === 'snake') { const x = (this.r() - 0.5) * 12; for (let k = 0; k < many; k++) add(k * 0.32, x, top, { amp: 5 * s, look: k ? '' : 'head', gun: !k }); }
    else if (kind === 'wall') { add(0, 0, 0); if (this.n > 9 && this.r() < 0.5) add(2, 0, 0); }
    else if (kind === 'tower') for (let k = 0; k < Math.max(2, many - 2); k++) add(k * 0.7, clamp(x0 + (k % 2 ? 7 : 0) * -Math.sign(x0 || 1), -SIDE, SIDE), top);
    else { add(0, x0 * 0.6, H + 3); if (this.n > 4) add(2.5, x0 * -0.6, H + 3); }
  }
  // Lichtschranke über das ganze Bild mit einer Lücke, zu zweit mit einer in jeder Hälfte. Die nächste Lücke liegt immer in erreichbarer Nähe.
  wall() {
    const w = this.easy ? 8.5 : 7, was = this.gapX ?? 0, x = clamp(was + (was > 0 ? -1 : 1) * (6 + this.r() * 6), -10, 10); this.gapX = x;
    this.walls.push({ id: ++this.id, y: H + 1, hit: [], done: false, gaps: this.two ? [[-7.5 + x * 0.35, w - 1.5], [7.5 + x * 0.35, w - 1.5]] : [[x, w]] }); this.say('wall');
  }
  clear(w, x) { return w.gaps.some(([g, d]) => Math.abs(x - g) < d / 2 - 0.3); }
  enter({ kind, x, y, ph = 0, amp = 0, gun = false, stop = 0, side = 0, look = '' }) {
    if (kind === 'wall') { this.wall(); return; }
    const K = KINDS[kind], hp = K.hp * (kind === 'gold' ? 1 : (TOUGH[this.n - 1] + this.t / 90) * (this.two ? 1.3 : 1)); this.seen += this.boss ? 0 : 1;
    this.foes.push({ id: ++this.id, kind, look: kind + look, x, y, y0: y, x0: x, ph, amp, gun, stop, side, r: K.r, hp, full: hp, t: 0, wait: 1.1 + this.r() * 0.8, hurt: 0, vx: 0, vy: 0, extra: !!this.boss });
  }
  aim(x, y) { let best = null, d = 1e9; for (const p of this.alive()) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = p; } } return best; }
  spit(x, y, a, v, more = {}) { this.bullets.push({ id: ++this.id, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0.36, g: 0, kind: 'ball', ...more }); }

  move(f, e) {
    f.t += e; f.hurt = Math.max(0, f.hurt - e); f.wait -= e; const ox = f.x, oy = f.y, t = f.t;
    if (f.kind === 'bat') { f.y -= 4.8 * e; f.x = f.x0 + Math.sin(t * 2 + f.ph) * f.amp; }
    if (f.kind === 'disc') { // von oben in Schlangenlinien oder von der Seite im Bogen
      if (f.side) { f.x += f.side * 6.5 * e; f.y = f.y0 - t * 1.7 + Math.sin(t * 2.4) * 0.8; } else { f.y -= 4.2 * e; f.x = f.x0 + Math.sin(t * 1.7) * f.amp; }
      if (f.gun && f.wait <= 0 && f.y > -1) { f.wait = 2.6; const p = this.aim(f.x, f.y); if (p) { this.spit(f.x, f.y - 0.8, Math.atan2(p.y - f.y, p.x - f.x), 7); this.say('spit', { x: f.x, y: f.y }); } }
    }
    if (f.kind === 'block') f.y -= 3.7 * e;
    if (f.kind === 'chip') { f.y -= 5.2 * e; f.x += f.side * 2.8 * e; }
    if (f.kind === 'ghost') { f.faint = (t + f.ph) % 2.5 > 1.7; f.y -= 3.6 * e; const p = this.aim(f.x, f.y); f.x += (p ? clamp(p.x - f.x, -1, 1) * 1.7 : 0) * e + Math.sin(t * 3 + f.ph) * 1.5 * e; }
    if (f.kind === 'snake') { f.y -= 3.4 * e; f.x = clamp(f.x0 + Math.sin(t * 1.3) * f.amp, -SIDE, SIDE); if (f.gun && f.wait <= 0 && f.y > 0) { f.wait = 1.7; const p = this.aim(f.x, f.y); if (p) { this.spit(f.x, f.y - 0.8, Math.atan2(p.y - f.y, p.x - f.x), 7); this.say('spit', { x: f.x, y: f.y }); } } }
    if (f.kind === 'gold') { f.y -= 3.6 * e; f.x = f.x0 + Math.sin(t * 1.6) * 2.4; }
    if (f.kind === 'tower') { f.y -= GROUND * e; if (f.wait <= 0 && f.y < 7.5 && f.y > -1) { f.wait = 1.9; const p = this.aim(f.x, f.y); if (p) { this.spit(f.x, f.y, Math.atan2(p.y - f.y, p.x - f.x), 6.5); this.say('spit', { x: f.x, y: f.y }); } } }
    if (f.kind === 'wasp') { // bleibt kurz oben stehen, zielt und stürzt sich dann herunter
      if (t < 1.8) { f.y = damp(f.y, 5.8, 3.5, e); f.x += Math.sin(t * 5) * 1.4 * e; f.warn = t > 0.9; if (t < 1.4) { const p = this.aim(f.x, f.y); f.a = p ? Math.atan2(p.y - f.y, p.x - f.x) : -Math.PI / 2; } }
      else { if (f.warn) { f.warn = false; this.say('dive', { x: f.x, y: f.y }); } f.x += Math.cos(f.a) * 14 * e; f.y += Math.sin(f.a) * 14 * e; }
    }
    if (f.kind === 'puff') { // Stachelkugel sinkt, bläht sich auf und platzt
      if (f.y > f.stop) { f.y -= 4 * e; f.wait = 1.7; } else { f.y -= 0.6 * e; f.warn = f.wait < 1.1; if (f.wait <= 0) { f.dead = true; const m = this.easy ? 7 : 9, o = this.r(); for (let k = 0; k < m; k++) this.spit(f.x, f.y, (k + o) / m * TAU, 6, { kind: 'spike' }); this.say('burst', { x: f.x, y: f.y }); } }
    }
    if (f.kind === 'bomber') { // bleibt eine Weile oben, schießt nach zwei Seiten und dreht wieder ab
      f.y = t < 8 ? damp(f.y, 4.6, 1.4, e) : f.y + (t - 8) * 6 * e; f.x = clamp(f.x0 + Math.sin(t * 0.8) * 5, -SIDE, SIDE);
      if (f.wait <= 0 && t < 8 && f.y < 7) { f.wait = this.easy ? 1.5 : 1.1; for (const q of [-1, 1]) this.spit(f.x + q * 1.4, f.y - 1.2, -Math.PI / 2 + q * 0.28, 7, { kind: 'bomb', r: 0.5 }); this.say('drop', { x: f.x, y: f.y }); }
    }
    f.vx = (f.x - ox) / e; f.vy = (f.y - oy) / e;
  }

  // Endgegner. Seine Kraft passt zur Bewaffnung der Kinder. Dauert es lange, wirken Treffer immer stärker, damit niemand verzweifelt.
  meet() {
    this.state = 'boss'; this.bossT = 0; const all = this.pilots.filter((p) => p.on || p.out > 0), hp = Math.max(60, (all.length ? all : this.pilots).reduce((s, p) => s + strength(clamp(p.gun, 2, 4)), 0) * (9 + this.n * 0.7) * (this.S.twice ? 0.7 : 1));
    this.boss = { x: 0, y: H + 6, r: 3, hp, max: hp, t: 0, hurt: 0, kind: '', left: 0, wait: 1.5, turn: 0, shots: 0, laser: null, rage: false }; this.say('boss', { name: this.S.boss });
  }
  rule(b, dt, e) {
    if (b.dead) { b.gone += dt; if (b.gone > 2.2) this.state = 'won'; return; }
    this.bossT += dt; b.t += e; b.hurt = Math.max(0, b.hurt - dt);
    if (this.bossT > BOSS) { b.flee = true; b.y += 11 * dt; b.laser = null; if (b.y > H + 6) this.state = 'lost'; return; }
    b.y = damp(b.y, 3.5 + Math.sin(b.t * 0.9) * 0.7, 1.6, e); if (!b.laser) b.x = damp(b.x, Math.sin(b.t * 0.62) * 7.6, 2.2, e);
    if (b.y > 6) return;
    if (!b.rage && b.hp < b.max * 0.45) { b.rage = true; this.say('rage', { x: b.x, y: b.y }); }
    b.wait -= e * (b.rage ? 1.3 : 1); if (b.laser) this.beam(b, e); if (b.wait > 0) return;
    if (!b.left) { b.kind = this.S.attacks[b.turn++ % this.S.attacks.length]; b.left = { fan: 3, aim: 5, rain: 6, laser: 1, call: 1, ring: 2, split: 3, spiral: 16, wall: 2, sweep: 1 }[b.kind]; b.shots = 0; if (b.kind === 'rain') this.say('rain'); }
    const n = b.shots++, p = this.aim(b.x, b.y), a = p ? Math.atan2(p.y - b.y + 2, p.x - b.x) : -Math.PI / 2, slow = this.easy ? 1 : 0.8; b.left--; b.wait = b.left ? 0.6 * slow : 1.9 * slow;
    if (b.kind === 'fan') { const m = (this.easy ? 4 : 5) + (n % 2); for (let k = 0; k < m; k++) this.spit(b.x, b.y - 2.4, -Math.PI / 2 + (k - (m - 1) / 2) * 0.34, 6.5); if (b.left) b.wait = 1 * slow; }
    if (b.kind === 'aim') { this.spit(b.x, b.y - 2.4, a, 8.5); if (b.left) b.wait = 0.45 * slow; }
    if (b.kind === 'ring') { const m = 11; for (let k = 0; k < m; k++) this.spit(b.x, b.y, (k + n * 0.5) / m * TAU, 6, { kind: 'spike' }); if (b.left) b.wait = 1.1 * slow; }
    if (b.kind === 'rain') { const x = p && n % 2 === 0 ? p.x : (this.r() - 0.5) * 27; this.bullets.push({ id: ++this.id, x, y: H + 6, vx: 0, vy: -3, r: 0.7, g: 5, kind: 'rock', mark: true }); b.wait = b.left ? 0.5 * slow : 1.9 * slow; }
    if (b.kind === 'call') { for (let k = 0; k < (this.easy ? 2 : 3); k++) this.queue.push({ at: k * 0.5, kind: 'wasp', x: (this.r() - 0.5) * 24, y: H + 1.5 }); b.wait = 2.6; }
    if (b.kind === 'split') { this.spit(b.x, b.y - 2.4, a, 5.5, { kind: 'ice', r: 0.8 }); if (b.left) b.wait = 1.2 * slow; }
    if (b.kind === 'spiral') { this.spit(b.x, b.y - 2, -Math.PI / 2 + Math.sin(n * 0.5) * 1.05, 6.8); if (b.left) { b.wait = 0.2 * slow; if (n % 3) return; } }
    if (b.kind === 'wall') { this.wall(); b.wait = b.left ? 2.4 : 2.6; return; }
    if (b.kind === 'sweep') { b.laser = { warn: this.easy ? 1.5 : 1.1, on: 2.2, sweep: true }; b.wait = b.laser.warn + b.laser.on + 0.8; this.say('charge', { x: b.x, y: b.y }); return; }
    if (b.kind === 'laser') { b.laser = { warn: this.easy ? 1.5 : 1.1, on: 1.1 }; b.wait = b.laser.warn + b.laser.on + 0.8; this.say('charge', { x: b.x, y: b.y }); return; }
    if (b.kind !== 'rain' && b.kind !== 'call') this.say('spit', { x: b.x, y: b.y - 2.4, big: true });
  }
  beam(b, e) { const l = b.laser; if (l.warn > 0) { l.warn -= e; if (l.warn <= 0) this.say('laser', { x: b.x, y: b.y }); } else { l.on -= e; if (l.sweep) { const p = this.aim(b.x, -4); l.way ??= p && p.x < b.x ? -1 : 1; b.x = clamp(b.x + l.way * 4.2 * e, -11, 11); } for (const p of this.alive()) if (Math.abs(p.x - b.x) < 1.5) this.hurt(p); if (l.on <= 0) b.laser = null; } }

  // Die Flugzeuge schießen von selbst
  shoot(dt) {
    const near = (x, y, max) => { let best = null, d = max; for (const f of this.targets()) { const q = Math.hypot(f.x - x, f.y - y); if (f.y > y && q < d) { d = q; best = f; } } return best; };
    for (const p of this.alive()) {
      if (this.over || p.y < -H) continue; p.wait -= dt;
      if (p.wait <= 0) { p.wait = RATE; const w = POWER[p.gun]; for (const o of BARRELS[p.gun]) this.shots.push({ id: ++this.id, i: p.i, x: p.x + o * 0.9, y: p.y + 1.7, vx: p.gun > 3 ? o * 6 : o * 1.5, w, big: p.gun === 5 }); this.say('shoot', { i: p.i });
        if (p.drone > 0) { const [dx, dy] = this.buddy(p); this.shots.push({ id: ++this.id, i: p.i, x: dx, y: dy + 0.6, vx: 0, w: 1 }); } }
      if (p.rocket > 0 && (p.rocketT -= dt) <= 0) { p.rocketT = 0.8; this.launch(p, [-1, 1]); }
    }
    const help = this.easy ? 2.6 : 1.3;
    for (const s of this.shots) { // Zielhilfe: Schüsse biegen leicht zum nächsten Gegner ab
      let best = null, d = 9; for (const f of this.targets()) { const q = f.y - s.y; if (q > 0 && q < d && Math.abs(f.x - s.x) < help + f.r * 0.5) { d = q; best = f; } } if (best && !best.max) s.vx = damp(s.vx, clamp((best.x - s.x) * 5, -11, 11), 9, dt);
      s.y += 30 * dt; s.x += s.vx * dt;
    }
    for (const s of this.rockets) { s.t += dt; const f = near(s.x, s.y, 30); if (f) { let d = Math.atan2(f.y - s.y, f.x - s.x) - s.a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.a += clamp(d, -6 * dt, 6 * dt); } const v = 10 + Math.min(14, s.t * 22); s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt; }
  }
  launch(p, sides) { for (const s of sides) this.rockets.push({ id: ++this.id, i: p.i, x: p.x + s * 1.2, y: p.y + 0.3, a: Math.PI / 2 - s * 0.6, t: 0 }); this.say('rocket', { i: p.i }); }
  // Boxen schießt eine Rakete, sie sucht sich ihr Ziel selbst
  box(i, hand) { const p = this.pilots[i]; if (!p.on || p.out > 0 || p.boxT > 0 || this.over || p.y < -H) return false; p.boxT = 0.45; this.launch(p, [hand === 'l' ? -1 : 1]); return true; }
  buddy(p) { const s = p.x > 11 ? -1 : 1; p.near = damp(p.near ?? s, s, 0.12, 1); return [p.x + p.near * 2.3 + Math.cos(this.t * 2.4) * 0.3, p.y - 0.2 + Math.sin(this.t * 2.4) * 0.4]; }
  targets() { const l = this.foes.filter((f) => !f.dead && !f.faint && Math.abs(f.x) < W + 0.5 && f.y < H); if (this.boss && !this.boss.dead && !this.boss.flee && this.boss.y < H - 1) l.push(this.boss); return l; }
  fall(e) {
    for (const b of this.bullets) { b.vy -= b.g * e; b.x += b.vx * e; b.y += b.vy * e; if (b.g && b.y < -H - 0.2) { b.dead = true; this.say('ground', { x: b.x }); } }
    for (const b of this.bullets.filter((q) => q.kind === 'ice' && q.y < 1.5)) { b.dead = true; const m = this.easy ? 4 : 5; for (let k = 0; k < m; k++) this.spit(b.x, b.y, -Math.PI / 2 + (k - (m - 1) / 2) * 0.55, 6, { kind: 'shard' }); this.say('crack', { x: b.x, y: b.y }); }
    for (const w of this.walls) {
      w.y -= 4.4 * e; for (const p of this.alive()) if (Math.abs(w.y - p.y) < 0.6 && !w.hit.includes(p.i) && !this.clear(w, p.x)) { w.hit.push(p.i); this.hurt(p); }
      if (!w.done && w.y < BASE - 1.6) { w.done = true; for (const p of this.alive()) if (!w.hit.includes(p.i)) { p.points += PASS; this.say('pass', { i: p.i, x: p.x, y: p.y }); } }
    }
    for (const l of [this.items, this.stars]) for (const s of l) {
      s.t += e; s.y -= (l === this.items ? 3 : 4.6) * e;
      const p = this.aim(s.x, s.y), d = p ? Math.hypot(p.x - s.x, p.y - s.y) : 99, reach = this.easy ? 5 : 3.5; if (d < reach) { const v = (reach + 1.5 - d) * 5.5 * e; s.x += (p.x - s.x) / d * v; s.y += (p.y - s.y) / d * v; }
      if (d < 1.7) { s.dead = true; l === this.items ? this.pick(p, s) : (p.points += STAR, this.say('star', { i: p.i, x: s.x, y: s.y })); }
    }
  }

  touch() {
    const hit = (s, w) => { for (const f of this.targets()) if (Math.hypot(f.x - s.x, (f.y - s.y) * (f.max ? 0.95 : 1)) < f.r + 0.25) { s.dead = true; this.damage(f, w, s.i, s.x, s.y); return; } };
    for (const s of this.shots) hit(s, s.w); for (const s of this.rockets) if (s.t > 0.12) hit(s, 2.5);
    for (const p of this.alive()) {
      const size = this.easy ? 0.55 : 0.75;
      for (const b of this.bullets) if (!b.dead && Math.hypot(b.x - p.x, (b.y - p.y) * 0.8) < size + b.r) { b.dead = true; this.hurt(p); }
      for (const f of this.targets()) if (f.kind !== 'tower' && Math.hypot(f.x - p.x, f.y - p.y) < f.r * 0.8 + size) { if (f.kind && f.kind !== 'gold' && !f.max) this.damage(f, 6, p.i, f.x, f.y); if (f.kind !== 'gold') this.hurt(p); }
    }
  }
  damage(f, w, i, x, y) {
    if (f.dead) return; const p = this.pilots[i]; f.hurt = 0.09;
    if (f.max) { // je länger der Kampf dauert, desto stärker wirken Treffer
      f.hp -= w * (1 + Math.max(0, this.bossT - 18) * 0.09); this.say('hit', { i, x, y, boss: true }); if (f.hp > 0) return;
      if (this.S.twice && !f.again) { f.again = true; f.hp = f.max * 0.5; f.laser = null; f.left = 0; f.wait = 2.4; this.bullets.length = this.walls.length = 0; this.say('again', { x: f.x, y: f.y }); return; }
      f.hp = 0; f.dead = true; f.gone = 0; this.walls.length = 0; f.laser = null; this.bullets.length = 0; this.queue.length = 0; for (const q of this.foes) if (!q.dead) { q.dead = true; this.say('boom', { x: q.x, y: q.y, kind: q.kind, i: -1, pts: 0 }); }
      for (const q of this.pilots) q.points += WIN; for (let k = 0; k < 14; k++) this.stars.push({ id: ++this.id, x: f.x + (this.r() - 0.5) * 12, y: f.y + (this.r() - 0.5) * 6, t: 0 }); this.say('won', { x: f.x, y: f.y, i }); return;
    }
    f.hp -= w; if (f.hp > 0) { this.say('hit', { i, x, y }); return; }
    f.dead = true; const K = KINDS[f.kind]; if (!f.extra) this.down++; p.kills++; p.combo++; p.best = Math.max(p.best, p.combo); p.points += K.pts; this.say('boom', { x: f.x, y: f.y, kind: f.kind, i, pts: K.pts });
    if (p.combo % 10 === 0) { p.points += STREAK; this.say('streak', { i, n: p.combo }); }
    if (f.kind === 'block') for (const d of [-1, 1]) { this.enter({ kind: 'chip', x: f.x + d * 0.7, y: f.y, side: d }); }
    if (f.kind === 'gold') this.gift(f); else if (f.kind !== 'block') for (let k = 0; k < (f.kind === 'bomber' ? 5 : 1); k++) this.stars.push({ id: ++this.id, x: f.x + (k % 2 ? k : -k) * 0.6, y: f.y + (k % 2) * 0.8, t: 0 });
  }
  gift(f) {
    let kind = ITEMS[this.given++ % ITEMS.length]; const P = this.alive();
    if (this.max && P.some((p) => p.hearts < this.max) && this.given % 2 === 0) kind = 'heart'; else if (kind === 'gun' && P.every((p) => p.gun >= MAXGUN)) kind = 'rocket'; else if (kind === 'bomb' && P.every((p) => p.bombs >= MAXBOMBS)) kind = 'shield';
    this.items.push({ id: ++this.id, kind, x: f.x, y: f.y, t: 0 });
  }
  pick(p, s) {
    p.items++; if (s.kind === 'gun') p.gun = Math.min(MAXGUN, p.gun + 1); else if (s.kind === 'bomb') p.bombs = Math.min(MAXBOMBS, p.bombs + 1); else if (s.kind === 'heart') p.hearts = Math.min(this.max, p.hearts + 1); else { p[s.kind] = TIME[s.kind]; p.rocketT = 0; }
    p.points += STAR; this.say('item', { i: p.i, kind: s.kind, x: s.x, y: s.y });
  }
  hurt(p) {
    if (p.guard > 0 || p.out > 0 || this.over || this.boss?.dead) return;
    if (p.shield > 0) { p.shield = 0; p.guard = 1.2; this.say('parry', { i: p.i, x: p.x, y: p.y }); return; }
    p.hits++; p.combo = 0; p.guard = this.easy ? 2.2 : 1.6; p.points = Math.max(0, p.points - HURT);
    if (this.max && --p.hearts <= 0) { p.hearts = 0; p.points = Math.max(0, p.points - FAIL + HURT); p.out = 3.5; p.gun = Math.max(this.base, p.gun - 1); p.bombs = Math.max(1, p.bombs); this.say('out', { i: p.i, x: p.x, y: p.y }); return; }
    this.say('hurt', { i: p.i, x: p.x, y: p.y });
  }
  // Superbombe: räumt den Himmel leer, der Endgegner verliert ein gutes Stück
  bomb(i) {
    const p = this.pilots[i]; if (!p.on || p.out > 0 || p.bombs < 1 || p.bombT > 0 || this.over || this.boss?.dead) return false;
    p.bombs--; p.bombT = 1.5; p.guard = Math.max(p.guard, 1.2); this.bullets.length = this.walls.length = 0; this.say('bomb', { i, x: p.x, y: p.y });
    for (const f of this.targets()) this.damage(f, f.max ? f.max * 0.12 : 15, i, f.x, f.y); return true;
  }
}
