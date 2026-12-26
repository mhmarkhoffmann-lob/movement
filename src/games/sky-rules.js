// Regeln für Wolkenjäger ohne Grafik: Steuerung, Gegnerwellen, Waffen, Extras, Endgegner, Münzen und Sterne.
// Das Bild ist 42 breit und knapp 24 hoch, die Mitte liegt bei 0/0. Die Kinder fliegen unten nach oben, die Gegner kommen von oben.
import { STAGES, chiefOf } from './sky-stages.js';
import { ELITE, FALL, MORE as SPECIAL, MOVE, PLAN, elite } from './sky-foes.js';
export { STAGES };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2, DOWNWARD = -Math.PI / 2;

export const W = 21, H = 11.8, V = 1.3; // V: alle Tempi, passend zur Größe des Spielfelds
export const WAVES = 50, BOSS = 45, MORE = 22; // Sekunden bis zum Endgegner, höchstens gegen ihn, und für jeden weiteren
export const SIDE = 18.2, BASE = -7.8; // so weit nach außen kommen die Flugzeuge, und auf dieser Höhe fliegen sie
export const GROUND = 6.5; // Tempo des Bodens, mit ihm ziehen Türme und Panzer vorbei
export const PASS = 20; // Punkte für eine Lichtschranke
export const HURT = 30, FAIL = 100, STAR = 10, STREAK = 50, WIN = 300;
export const MAXGUN = 5, MAXBOMBS = 3;
export const TIME = { rocket: 12, drone: 16, shield: 15, freeze: 4, double: 15, giant: 9, rainbow: 7, storm: 8 }; // Sekunden
export const TIMED = Object.keys(TIME);

// r: Größe für Treffer, hp: Kraft, pts: Punkte, coins: Münzen
export const KINDS = {
  bat: { r: 1, hp: 1, pts: 10 }, disc: { r: 1.15, hp: 2, pts: 20 }, wasp: { r: 0.95, hp: 1.5, pts: 20 }, puff: { r: 1.25, hp: 4, pts: 30 }, bomber: { r: 2.1, hp: 12, pts: 60, coins: 5 }, tower: { r: 1.2, hp: 3, pts: 30, floor: true },
  block: { r: 1.4, hp: 3, pts: 20, coins: 0 }, chip: { r: 0.8, hp: 1, pts: 10 }, snake: { r: 0.95, hp: 1.5, pts: 10 }, ghost: { r: 1.15, hp: 2, pts: 30 }, gold: { r: 1.2, hp: 3, pts: 30, coins: 0 },
  swarm: { r: 0.8, hp: 0.6, pts: 5 }, keg: { r: 1.15, hp: 2, pts: 20 }, turtle: { r: 1.4, hp: 3, pts: 40, coins: 2 }, eye: { r: 1.35, hp: 5, pts: 50, coins: 3 }, thief: { r: 1.05, hp: 2.5, pts: 40, coins: 4 },
  carrier: { r: 2.3, hp: 15, pts: 80, coins: 7 }, tank: { r: 1.4, hp: 5, pts: 40, coins: 2, floor: true }, hunter: { r: 1.25, hp: 4, pts: 40, coins: 2 }, mini: { r: 2.4, hp: 34, pts: 150, coins: 12 }, ...SPECIAL,
};
export const DOWN = [[0.7, 0.87], [0.8, 0.94]]; // Anteil abgeschossener Gegner für den zweiten und dritten Stern, allein und zu zweit
// Ab dem vierten Level kommen mehr Gegner durch, dafür genügt für die Sterne etwas weniger
export const goals = (n, two) => DOWN[+two].map((d) => d * (1 - clamp(n - 3, 0, 7) * 0.022));
// Kraft der Gegner je Level. Bis Level 10 einzeln abgestimmt, danach wächst sie mit der Ausrüstung aus der Werkstatt.
const TOUGH = [1, 1.2, 1.4, 1.8, 2.4, 3.2, 3, 4.1, 5.3, 5.7], GAP = [3.5, 3.2, 3, 2.8, 2.6, 2.55, 2.5, 2.45, 2.35, 2.2];
export const tough = (n) => (n <= 10 ? TOUGH[n - 1] : 6 * Math.exp((n - 10) * (0.1 - (n - 10) * 0.001)));
export const gap = (n) => (n <= 10 ? GAP[n - 1] : 2.2 - (n - 10) * 0.014);
export const speed = (n) => 1 + Math.min(9, n - 1) * 0.05 + Math.max(0, n - 10) * 0.005;
export const crowd = (n) => Math.min(n, 10) * 0.25 + Math.max(0, n - 10) * 0.035;
export const armada = (n) => 140 + 20 * (n - 1) + 3.3 * (n - 1) ** 2; // Kraft eines Endgegners je Kind
export const worth = (n) => 1 + Math.floor((n - 1) / 9); // Wert einer Münze: In höheren Leveln gibt es mehr
const ITEMS = ['gun', 'rocket', 'gun', 'shield', 'drone', 'gun', 'bomb', 'gun', 'rocket', 'shield', 'drone', 'bomb'], LATER = [['freeze', 4], ['double', 6], ['rainbow', 8], ['giant', 11], ['storm', 13]];
export function gifts(n) { const more = LATER.filter(([, from]) => from <= n).map(([k]) => k), l = []; ITEMS.forEach((k, j) => { l.push(k); if (j % 2 && more.length) l.push(more[(j >> 1) % more.length]); }); return l; }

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

const reach = (o, x, y) => Math.hypot(o.x - x, o.y - y);

export class Sky {
  // own: Ausrüstung aus der Werkstatt, zum Beispiel { gun: 2, homing: 1 }
  constructor(rand, n, { players = 1, easy = true, lives = 3, own = {} } = {}) {
    this.r = rand; this.n = n; this.S = STAGES[n - 1]; this.easy = easy; this.two = players > 1; this.own = own; const g = this.has('gun'); this.base = Math.min(MAXGUN, (n > 3 ? 2 : 1) + g); this.max = lives ? lives + this.has('armor') : 0; this.bags = MAXBOMBS + this.has('bombs');
    this.pace = (easy ? 0.78 : 1) * speed(n); this.tough = tough(n); this.lift = 1 + (this.tough - 1) * 0.5; this.gap = gap(n); this.gifts = gifts(n); this.worth = worth(n); this.line = this.S.bosses.map(chiefOf); this.limit = BOSS + MORE * (this.line.length - 1);
    this.t = 0; this.id = 0; this.foes = []; this.shots = []; this.rockets = []; this.bullets = []; this.items = []; this.stars = []; this.walls = []; this.arcs = []; this.mines = []; this.inks = []; this.bag = []; this.met = new Set(); this.land = this.S.land.split('.')[0]; this.events = []; this.queue = [];
    this.boss = null; this.stage = 0; this.state = 'waves'; this.nextWave = 1.5; this.nextGold = 3.5; this.nextTrail = 6; this.extraT = { meteor: 7, walls: 9, storm: 12, mini: 26 }; this.given = 0; this.seen = 0; this.down = 0; this.last = ''; this.slow = 0; this.coins = 0;
    this.pilots = Array.from({ length: players }, (_, i) => { const home = players > 1 ? (i ? 7.2 : -7.2) : 0, p = { i, low: players > 1 ? (i ? -0.9 : 0.9) : 0, home, x: home, y: -17, vx: 0, in: 0, on: true, hearts: this.max, guard: 2, out: 0, gun: this.base, bombs: 1 + this.has('bombs'), layers: this.has('shield'), wait: 0, bombT: 0, rocketT: 0, stormT: 0, boxT: 0, cd: {}, beams: [], tick: 0, points: 0, coins: 0, kills: 0, combo: 0, best: 0, hits: 0, items: 0 }; for (const k of TIMED) p[k] = 0; return p; });
  }
  has(id) { return this.own[id] || 0; }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  take() { const e = this.events; this.events = []; return e; }
  get over() { return this.state === 'won' || this.state === 'lost'; }
  get k() { return this.state === 'waves' ? this.t / WAVES : 1; }
  get rate() { return this.seen ? Math.min(1, this.down / this.seen) : 0; }
  get medals() { return this.state !== 'won' ? 0 : 1 + goals(this.n, this.two).filter((d) => this.rate >= d).length; }
  get frozen() { return this.pilots.some((p) => p.freeze > 0); }
  alive() { return this.pilots.filter((p) => p.on && p.out <= 0); }

  step(dt) {
    this.t += dt; this.dt = dt; this.slow = Math.max(0, this.slow - dt); const e = dt * this.pace * (this.frozen ? 0.04 : this.slow > 0 ? 0.5 : 1);
    for (const p of this.pilots) this.fly(p, dt);
    if (this.state === 'waves') this.plan();
    for (const q of this.queue) q.at -= dt * this.pace; for (const q of this.queue.filter((x) => x.at <= 0)) this.enter(q); this.queue = this.queue.filter((x) => x.at > 0);
    this.drum = this.foes.some((f) => f.kind === 'drummer' && !f.dead && f.y < H); for (const f of this.foes) this.move(f, e * (this.drum && f.kind !== 'drummer' ? 1.3 : 1) * (ELITE[f.elite]?.fast || 1));
    for (const k of this.inks) { k.t += e; k.x = damp(k.x, k.tx, 1.8, e); k.y = damp(k.y, k.ty, 1.8, e); } this.inks = this.inks.filter((k) => k.t < 4.5);
    if (this.boss) this.rule(this.boss, dt, e);
    for (const p of this.alive()) if (!this.over && p.y > -H) this.arms(p, dt);
    this.shoot(dt); this.fall(e, dt); this.touch(dt);
    const inside = (o, m = 3) => Math.abs(o.x) < W + 6 && o.y > -H - m && o.y < H + 9;
    this.foes = this.foes.filter((f) => !f.dead && inside(f)); this.bullets = this.bullets.filter((b) => !b.dead && inside(b)); this.shots = this.shots.filter((s) => !s.dead && s.y < H + 1.5 && Math.abs(s.x) < W + 2); this.rockets = this.rockets.filter((s) => !s.dead && s.t < 4 && inside(s, 1));
    this.items = this.items.filter((s) => !s.dead && inside(s)); this.stars = this.stars.filter((s) => !s.dead && inside(s)); this.walls = this.walls.filter((w) => w.y > -H - 1); for (const a of this.arcs) a.life -= dt; this.arcs = this.arcs.filter((a) => a.life > 0);
  }

  fly(p, dt) {
    p.guard = Math.max(0, p.guard - dt); p.bombT = Math.max(0, p.bombT - dt); p.boxT = Math.max(0, p.boxT - dt); for (const k of TIMED) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    if (p.out > 0) { p.out -= dt; p.beams = []; p.y = damp(p.y, -20, 1.5, dt); if (p.out <= 0) { p.hearts = this.max; p.guard = 3; this.say('back', { i: p.i }); } return; }
    const x = p.on ? p.in : 0, to = x > 0 ? mix(p.home, SIDE, x) : mix(p.home, -SIDE, -x), was = p.x;
    p.x += clamp(damp(p.x, to, 9, dt) - p.x, -46 * dt, 46 * dt); p.y = damp(p.y, BASE + p.low, 3, dt); p.vx = damp(p.vx, (p.x - was) / dt, 12, dt);
  }

  // Wellen: Jede hat eine eigene Form. Alle kommen von oben, manche schräg von der Seite.
  plan() {
    const early = this.t < WAVES - 3, rich = this.S.mod.includes('coins');
    if (this.t >= this.nextGold && early) { this.nextGold += (this.two ? 4.6 : 5.6) * (rich ? 0.8 : 1); this.queue.push({ at: 0, kind: 'gold', x: (this.r() - 0.5) * 26, y: H + 2 }); }
    if (this.t >= this.nextTrail && early) { this.nextTrail += rich ? 3.2 : 9; this.trail(rich ? 11 : 7); }
    for (const m of this.S.mod) if (this.extraT[m] <= this.t && early) this.special(m);
    if (this.t >= WAVES && !this.foes.length || this.t > WAVES + 6) { this.meet(); return; }
    if (this.t < this.nextWave || this.t > WAVES - 2.5) return;
    this.nextWave += this.gap * (this.easy ? 1 : 0.85) * (this.two ? 0.88 : 1);
    const L = this.S.foes, first = this.wave === undefined; if (first) this.wave = 0;
    if (!this.bag.length) { this.bag = L.map((k) => [this.r(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k); if (this.bag[0] === this.last) this.bag.push(this.bag.shift()); } // alle kommen dran, bevor sich etwas wiederholt
    const kind = first ? L[0] : this.bag.shift(); this.last = kind; this.wave++; this.wing(kind);
  }
  escort(m, x) { for (let k = 0; k < m; k++) this.queue.push({ at: 0.5 + k * 0.4, kind: k % 2 ? 'disc' : 'bat', x: clamp(x + (k - (m - 1) / 2) * 3.4, -SIDE, SIDE), y: H + 1.7, amp: 2, ph: k, gun: k % 4 === 1 }); }
  ring(x, y) { for (let k = 0; k < 4; k++) this.queue.push({ at: 0.1, kind: 'bat', x: clamp(x + Math.cos(k * TAU / 4) * 2.6, -SIDE, SIDE), y: y + Math.sin(k * TAU / 4) * 2.2, amp: 0.4, ph: k, hug: true }); }
  wing(kind) {
    let setElite = () => {}; const r = this.r, many = Math.round((3.4 + Math.min(2, this.t / 22) + crowd(this.n)) * (this.easy ? 1 : 1.2)), add = (at, x, y, more) => this.queue.push({ at, kind, x: clamp(x, -W - 3, W + 3), y, ...more }), form = Math.floor(r() * 3), s = r() < 0.5 ? -1 : 1, x0 = (r() - 0.5) * 23, top = H + 1.7, any = (w) => (r() - 0.5) * w, few = (d, m = 2) => Math.max(m, many - d);
    const top1 = elite(this); if (top1 && kind !== 'wall') { const at = this.queue.length; setElite = () => { const l = this.queue.slice(at).filter((q) => !KINDS[q.kind].floor && !['dragon', 'twins', 'mine'].includes(q.kind)); if (l.length) l[Math.floor(this.r() * l.length)].elite = top1; }; }
    if (PLAN[kind]) PLAN[kind]({ g: this, add, many, few, any, x0, s, top, W });
    else if (kind === 'bat') { const m = many + 1; for (let k = 0; k < m; k++) { const q = k - (m - 1) / 2; add(form === 1 ? Math.abs(q) * 0.3 : form ? 0 : k * 0.45, form === 1 ? x0 * 0.5 + q * 3.2 : form ? q * Math.min(5.2, 38 / m) : x0, top, { ph: form ? 0 : k * 0.5, amp: form ? 0.9 : 3.2 }); } } // Keil, Reihe oder Schlange
    else if (kind === 'disc') { for (let k = 0; k < many; k++) add(k * 0.55, form ? s * (W + 1.8) : x0, form ? 8.5 : top, { side: form ? -s : 0, amp: 3.8, gun: k % 2 === 0 }); }
    else if (kind === 'wasp') for (let k = 0; k < few(2); k++) add(k * 0.8, any(34), top);
    else if (kind === 'puff') for (let k = 0; k < few(3); k++) add(k, any(31), top + 0.3, { stop: 0.6 + r() * 4.6 });
    else if (kind === 'block') for (let k = 0; k < few(3); k++) add(k * 0.9, any(29), top + 0.5);
    else if (kind === 'ghost') for (let k = 0; k < few(2); k++) add(k * 0.6, any(31), top, { ph: k * 0.7 });
    else if (kind === 'snake') { const x = any(16); for (let k = 0; k < many + 1; k++) add(k * 0.3, x, top, { amp: 6.5 * s, look: k ? '' : 'head', gun: !k }); }
    else if (kind === 'wall') { add(0, 0, 0); if (this.n > 9 && r() < 0.5) add(2, 0, 0); }
    else if (kind === 'tower') for (let k = 0; k < few(2); k++) add(k * 0.7, clamp(x0 + (k % 2 ? 9 : 0) * -Math.sign(x0 || 1), -SIDE, SIDE), top);
    else if (kind === 'swarm') { const m = many + 4; for (let k = 0; k < m; k++) add(k * 0.13, x0, top, { ph: k * 0.24, amp: 5, side: s }); }
    else if (kind === 'keg') for (let k = 0; k < few(1); k++) { const w = k ? any(6) : 0; add(k * 0.35, x0 + w, top); }
    else if (kind === 'turtle') for (let k = 0; k < few(4); k++) add(k * 0.9, any(29), top + 0.4, { ph: k * 1.1 });
    else if (kind === 'eye') for (let k = 0; k < Math.min(3, few(5, 1)); k++) add(k * 1.3, clamp(x0 + k * 11 * -Math.sign(x0 || 1), -SIDE, SIDE), top);
    else if (kind === 'thief') for (let k = 0; k < few(5); k++) add(k * 1.2, s * (k % 2 ? -1 : 1) * (W + 2), 4 + r() * 4, { side: s * (k % 2 ? 1 : -1) });
    else if (kind === 'tank') for (let k = 0; k < few(4); k++) add(k * 0.75, clamp(x0 + k * 3.4 * -Math.sign(x0 || 1), -SIDE, SIDE), top + 0.6, { side: -Math.sign(x0 || 1) });
    else if (kind === 'hunter') for (let k = 0; k < Math.min(4, few(4)); k++) add(k * 0.8, clamp(x0 + k * 9 * -Math.sign(x0 || 1), -SIDE, SIDE), top);
    else if (kind === 'carrier') { add(0, x0 * 0.7, H + 3.2); if (this.n > 35) add(3, x0 * -0.7, H + 3.2); }
    else { add(0, x0 * 0.6, H + 3); if (this.n > 4) add(2.5, x0 * -0.6, H + 3); }
    setElite();
  }
  // Besonderheiten einzelner Level
  special(m) {
    if (m === 'meteor') { this.extraT.meteor = this.t + 3.4; const p = this.alive()[0]; for (let k = 0; k < 2; k++) this.rock(k || !p ? (this.r() - 0.5) * 34 : p.x); this.say('rain'); }
    if (m === 'walls') { this.extraT.walls = this.t + 11; this.wall(); }
    if (m === 'storm') { this.extraT.storm = this.t + 10; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) this.queue.push({ at: k * 0.12, kind: 'swarm', x: s * 9, y: H + 1.7, ph: k * 0.24, amp: 5, side: s }); }
    if (m === 'mini') { this.extraT.mini = 1e9; this.queue.push({ at: 0, kind: 'mini', x: 0, y: H + 4, look: `:${this.guard()}` }); this.say('mini'); }
  }
  guard() { const l = STAGES.slice(Math.max(0, this.n - 9), this.n - 1).flatMap((s) => s.bosses); return l[Math.floor(this.r() * l.length)] || 'brumm'; } // ein früherer Endgegner in klein
  trail(m) { const x = (this.r() - 0.5) * 24, form = Math.floor(this.r() * 3), s = x > 0 ? -1 : 1; for (let k = 0; k < m; k++) { const q = k - (m - 1) / 2; this.coin(clamp(form === 0 ? x : form === 1 ? x + s * k * 1.5 : x + Math.sin(k * 0.7) * 5, -SIDE, SIDE), H + 1.5 + (form === 1 ? k * 0.7 : form === 0 ? k * 1.5 : k * 1.2) + (form === 1 ? Math.abs(q) * 0.2 : 0)); } }
  coin(x, y) { this.stars.push({ id: ++this.id, x, y, t: 0 }); }
  rock(x) { this.bullets.push({ id: ++this.id, x, y: H + 8, vx: 0, vy: -4, r: 0.8, g: 6.5, kind: 'rock', mark: true }); }
  // Lichtschranke über das ganze Bild mit einer Lücke, zu zweit mit einer in jeder Hälfte. Die nächste Lücke liegt immer in erreichbarer Nähe.
  wall() {
    const w = this.easy ? 10.5 : 8.8, was = this.gapX ?? 0, x = clamp(was + (was > 0 ? -1 : 1) * (8 + this.r() * 7), -13, 13); this.gapX = x;
    this.walls.push({ id: ++this.id, y: H + 1, hit: [], done: false, gaps: this.two ? [[-9.8 + x * 0.35, w - 1.8], [9.8 + x * 0.35, w - 1.8]] : [[x, w]] }); this.say('wall');
  }
  clear(w, x) { return w.gaps.some(([g, d]) => Math.abs(x - g) < d / 2 - 0.3); }
  enter({ kind, x, y, ph = 0, amp = 0, gun = false, stop = 0, side = 0, look = '', extra = false, elite: top = '', size = 0, team, first, hug }) {
    if (kind === 'wall') { this.wall(); return; }
    const K = KINDS[kind], E = ELITE[top], big = (E?.scale || 1) * (size ? [0, 0.5, 0.72, 1][size] : 1), hp = K.hp * (E?.hp || 1) * (size ? size / 3 : 1) * (kind === 'dragon' && first ? 7 : 1) * (kind === 'gold' ? 1 : (this.tough + this.t / 90) * (this.two ? (this.n > 5 ? 1.7 : 1.4) : 1)); extra ||= !!this.boss; this.seen += extra ? 0 : 1;
    const name = kind === 'local' ? kind + look : kind; if (!this.met.has(name) && look !== '-bee') { this.met.add(name); this.say('met', { name }); }
    this.foes.push({ id: ++this.id, kind, look: kind + look, elite: top, big, size, team, first, hug, x, y, y0: y, x0: x, ph, amp, gun, stop, side, r: K.r * big, hp, full: hp, t: 0, wait: 1.1 + this.r() * 0.8, hurt: 0, vx: 0, vy: 0, loot: 0, turn: 0, extra });
  }
  aim(x, y) { let best = null, d = 1e9; for (const p of this.alive()) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = p; } } return best; }
  spit(x, y, a, v, more = {}) { this.bullets.push({ id: ++this.id, x, y, vx: Math.cos(a) * v * V, vy: Math.sin(a) * v * V, r: 0.36, g: 0, kind: 'ball', ...more }); }
  snipe(f, v, more) { const p = this.aim(f.x, f.y); if (!p) return; this.spit(f.x, f.y - 0.8, Math.atan2(p.y - f.y, p.x - f.x), v, more); this.say('spit', { x: f.x, y: f.y }); }

  move(f, e) {
    f.t += e; f.hurt = Math.max(0, f.hurt - this.dt); f.wait -= e; const ox = f.x, oy = f.y, t = f.t, m = e * V, kind = f.kind;
    if (MOVE[kind]) MOVE[kind](this, f, e, m);
    if (f.hug) { const d = (f.host ||= this.foes.find((q) => q.kind === 'dome' && !q.dead)); if (d && !d.dead) { f.x = d.x + Math.cos(t * 2 + f.ph * TAU / 4) * 2.9; f.y = d.y + Math.sin(t * 2 + f.ph * TAU / 4) * 2.6; return; } f.hug = false; f.x0 = f.x; f.t = 0; }
    if (kind === 'bat') { f.y -= 4.8 * m; f.x = f.x0 + Math.sin(t * 2 + f.ph) * f.amp; }
    if (kind === 'disc') { // von oben in Schlangenlinien oder von der Seite im Bogen
      if (f.side) { f.x += f.side * 6.5 * m; f.y = f.y0 - t * 2.2 + Math.sin(t * 2.4); } else { f.y -= 4.2 * m; f.x = f.x0 + Math.sin(t * 1.7) * f.amp; }
      if (f.gun && f.wait <= 0 && f.y > -1) { f.wait = 2.6; this.snipe(f, 7); }
    }
    if (kind === 'block') f.y -= 3.7 * m;
    if (kind === 'chip') { f.y -= 5.2 * m; f.x += f.side * 2.8 * m; }
    if (kind === 'ghost') { f.faint = (t + f.ph) % 2.5 > 1.7; f.y -= 3.6 * m; const p = this.aim(f.x, f.y); f.x += (p ? clamp(p.x - f.x, -1, 1) * 1.7 : 0) * m + Math.sin(t * 3 + f.ph) * 1.5 * m; }
    if (kind === 'snake') { f.y -= 3.4 * m; f.x = clamp(f.x0 + Math.sin(t * 1.3) * f.amp, -SIDE, SIDE); if (f.gun && f.wait <= 0 && f.y > 0) { f.wait = 1.7; this.snipe(f, 7); } }
    if (kind === 'gold') { f.y -= 3.6 * m; f.x = f.x0 + Math.sin(t * 1.6) * 3; }
    if (kind === 'swarm') { f.y -= 5.6 * m; f.x = f.x0 + Math.sin(t * 2.6) * f.amp * f.side; }
    if (kind === 'keg') { f.y -= 3.3 * m; f.x = f.x0 + Math.sin(t * 1.1 + f.id) * 0.8; }
    if (kind === 'turtle') { f.y -= 2.8 * m; f.x += Math.sin(t + f.ph) * 1.2 * m; const was = f.shut; f.shut = (t + f.ph) % 3 > 1.7; if (was && !f.shut && f.y > -1) for (const q of [-1, 0, 1]) this.spit(f.x, f.y - 0.9, DOWNWARD + q * 0.45, 6); }
    if (kind === 'tower') { f.y -= GROUND * (this.frozen ? 0.4 : 1) * this.dt; if (f.wait <= 0 && f.y < 9.8 && f.y > -1.5) { f.wait = 1.9; this.snipe(f, 6.5); } }
    if (kind === 'tank') { f.y -= GROUND * 0.62 * (this.frozen ? 0.4 : 1) * this.dt; f.x = clamp(f.x + f.side * 2.2 * m, -SIDE, SIDE); if (Math.abs(f.x) >= SIDE) f.side *= -1; if (f.wait <= 0 && f.y < 9.8 && f.y > -2) { f.wait = 2.3; const p = this.aim(f.x, f.y); if (p) { const a = Math.atan2(p.y - f.y, p.x - f.x); for (const q of [-0.13, 0.13]) this.spit(f.x, f.y, a + q, 7); this.say('spit', { x: f.x, y: f.y }); } } }
    if (kind === 'thief') { // holt sich Münzen und Extras und haut damit ab
      let to = null, d = 14; if (f.loot < 4) for (const s of [...this.items, ...this.stars]) if (s.y < H && !s.dead) { const q = reach(s, f.x, f.y); if (q < d) { d = q; to = s; } }
      if (to) { f.x += (to.x - f.x) / (d || 1) * Math.min(d, 8.5 * m); f.y += (to.y - f.y) / (d || 1) * Math.min(d, 8.5 * m); f.side = Math.sign(to.x - f.x) || f.side; if (d < 1.4) { to.dead = true; f.loot += to.kind ? 4 : 1; this.say('steal', { x: to.x, y: to.y }); } }
      else { f.x += f.side * (f.loot >= 4 ? 9 : 5.5) * m; f.y += (Math.sin(t * 3) * 2 - (f.loot >= 4 ? -4 : 0.4)) * m; if (f.loot < 4 && t < 9 && Math.abs(f.x) > SIDE) f.side = -Math.sign(f.x); }
    }
    if (kind === 'wasp') { // bleibt kurz oben stehen, zielt und stürzt sich dann herunter
      if (t < 1.8) { f.y = damp(f.y, 7.6, 3.5, e); f.x += Math.sin(t * 5) * 1.8 * e; f.warn = t > 0.9; if (t < 1.4) { const p = this.aim(f.x, f.y); f.a = p ? Math.atan2(p.y - f.y, p.x - f.x) : DOWNWARD; } }
      else { if (f.warn) { f.warn = false; this.say('dive', { x: f.x, y: f.y }); } f.x += Math.cos(f.a) * 14 * m; f.y += Math.sin(f.a) * 14 * m; }
    }
    if (kind === 'puff') { // Stachelkugel sinkt, bläht sich auf und platzt
      if (f.y > f.stop) { f.y -= 4 * m; f.wait = 1.7; } else { f.y -= 0.6 * m; f.warn = f.wait < 1.1; if (f.wait <= 0) { f.dead = true; const c = this.easy ? 7 : 9, o = this.r(); for (let k = 0; k < c; k++) this.spit(f.x, f.y, (k + o) / c * TAU, 6, { kind: 'spike' }); this.say('burst', { x: f.x, y: f.y }); } }
    }
    if (kind === 'bomber') { // bleibt eine Weile oben, schießt nach zwei Seiten und dreht wieder ab
      f.y = t < 8 ? damp(f.y, 6.2, 1.4, e) : f.y + (t - 8) * 8 * e; f.x = clamp(f.x0 + Math.sin(t * 0.8) * 6.5, -SIDE, SIDE);
      if (f.wait <= 0 && t < 8 && f.y < 9) { f.wait = this.easy ? 1.5 : 1.1; for (const q of [-1, 1]) this.spit(f.x + q * 1.4, f.y - 1.2, DOWNWARD + q * 0.28, 7, { kind: 'bomb', r: 0.5 }); this.say('drop', { x: f.x, y: f.y }); }
    }
    if (kind === 'carrier') { // Mutterschiff: schickt Untertassen, solange es lebt
      f.y = t < 11 ? damp(f.y, 6.8, 1.2, e) : f.y + (t - 11) * 8 * e; f.x = clamp(f.x0 + Math.sin(t * 0.55) * 5, -SIDE, SIDE);
      if (f.wait <= 0 && t < 11 && f.y < 9 && f.turn < 5) { f.wait = 2; f.turn++; this.enter({ kind: 'disc', x: f.x, y: f.y - 1.6, amp: 3 * (f.turn % 2 ? 1 : -1), gun: f.turn % 2 === 1, extra: true }); this.say('drop', { x: f.x, y: f.y }); }
    }
    if (kind === 'hunter') { // hält Abstand und schießt Raketen, die einem folgen
      f.y = t < 7.5 ? damp(f.y, 7, 1.8, e) : f.y + (t - 7.5) * 9 * e; f.x = clamp(f.x0 + Math.sin(t * 1.2 + f.id) * 3, -SIDE, SIDE);
      if (f.wait <= 0 && t < 7 && f.y < 9.5) { f.wait = 2.9; this.seek(f.x, f.y - 1); }
    }
    if (kind === 'eye') { // zielt mit einem roten Strich, hält inne, schießt genau dorthin
      f.y = t < 10 ? damp(f.y, 7.4, 1.8, e) : f.y + (t - 10) * 9 * e; f.x = clamp(f.x0 + Math.sin(t * 0.7 + f.id) * 1.6, -SIDE, SIDE);
      if (!f.beam && f.wait <= 0 && t < 9.2 && f.y < 9.5) { f.beam = { warn: 1.5, on: 0.45, a: DOWNWARD }; this.say('lock', { x: f.x, y: f.y }); }
      const b = f.beam; if (b) { if (b.warn > 0) { if (b.warn > 0.6) { const p = this.aim(f.x, f.y); if (p) b.a = Math.atan2(p.y - f.y, p.x - f.x); } b.warn -= e; if (b.warn <= 0) this.say('snap', { x: f.x, y: f.y }); } else { b.on -= e; for (const p of this.alive()) { const dx = p.x - f.x, dy = p.y - f.y; if (Math.abs(dx * Math.sin(b.a) - dy * Math.cos(b.a)) < 0.95 && dx * Math.cos(b.a) + dy * Math.sin(b.a) > 0) this.hurt(p); } if (b.on <= 0) { f.beam = null; f.wait = 2; } } }
    }
    if (kind === 'mini') { // Zwischengegner: ein früherer Endgegner in klein
      f.y = t < 16 ? damp(f.y, 6.4, 1.4, e) : f.y + (t - 16) * 6 * e; f.x = Math.sin(t * 0.7) * 11;
      if (f.wait <= 0 && t < 16 && f.y < 8.5) { const k = f.turn++ % 3; f.wait = 1.7; if (k === 0) for (const q of [-1, 0, 1]) this.spit(f.x, f.y - 1.6, DOWNWARD + q * 0.4, 6.5); if (k === 1) this.snipe(f, 8); if (k === 2) for (let j = 0; j < 8; j++) this.spit(f.x, f.y, j / 8 * TAU, 5.6, { kind: 'spike' }); }
    }
    f.vx = (f.x - ox) / Math.max(e, 1e-4); f.vy = (f.y - oy) / Math.max(e, 1e-4);
  }
  // Blitz senkrecht nach unten, erst als dünner Strich
  glare(f, e, wide) { const b = f.beam; if (!b) return; if (b.warn > 0) { b.warn -= e; if (b.warn <= 0) this.say('snap', { x: f.x, y: f.y }); return; } b.on -= e; for (const p of this.alive()) if (Math.abs(p.x - f.x) < wide / 2 && p.y < f.y) this.hurt(p); if (b.on <= 0) { f.beam = null; f.wait = 2.4; } }
  bang(f, i, R, w) { this.say('bang', { x: f.x, y: f.y, r: R }); for (const q of this.targets()) if (!q.max && q !== f && reach(q, f.x, f.y) < R + q.r) this.damage(q, w * this.tough, i, q.x, q.y); }
  // Rakete, die einem folgt. Sie lässt sich abschießen und gibt nach einer Weile auf.
  seek(x, y) { this.bullets.push({ id: ++this.id, x, y, vx: 0, vy: -6, r: 0.42, g: 0, kind: 'seek', hp: 1.5 * this.lift, t: 0, a: DOWNWARD }); this.say('fire', { x, y }); }

  // Endgegner. Dauert es lange, wirken Treffer immer stärker, damit niemand verzweifelt.
  meet(k = 0) {
    this.state = 'boss'; if (!k) this.bossT = 0; this.stage = k; this.fightT = 0; const c = this.line[k], hp = armada(this.n) * (this.two ? 2.2 : 1) * (this.line.length > 1 ? 0.62 : 1) * (this.easy ? 1 : 1.2);
    this.boss = { x: 0, y: H + 8, r: 3.5, hp, max: hp, t: 0, hurt: 0, chief: c, kind: '', left: 0, wait: 1.5, turn: 0, shots: 0, laser: null, rage: false }; this.say(k ? 'next' : 'boss', { name: c.name, rank: c.rankName, x: 0, y: H });
  }
  rule(b, dt, e) {
    if (b.dead) { b.gone += dt; if (this.stage + 1 < this.line.length) { if (b.gone > 2.2) this.meet(this.stage + 1); } else if (b.gone > 2.2) this.state = 'won'; return; }
    this.bossT += dt; this.fightT += dt; b.t += e; b.hurt = Math.max(0, b.hurt - dt);
    if (this.bossT > this.limit) { b.flee = true; b.y += 14 * dt; b.laser = null; if (b.y > H + 8) this.state = 'lost'; return; }
    b.y = damp(b.y, 5.3 + Math.sin(b.t * 0.9) * 0.9, 1.6, e); if (!b.laser) b.x = damp(b.x, Math.sin(b.t * 0.62) * 10.2, 2.2, e);
    if (b.y > 8) return;
    if (!b.rage && b.hp < b.max * 0.45) { b.rage = true; this.say('rage', { x: b.x, y: b.y }); }
    b.wait -= e * (b.rage ? 1.3 : 1); if (b.laser) this.beam(b, e); if (b.wait > 0) return; const L = b.chief.attacks;
    if (!b.left) { b.kind = L[b.turn++ % L.length]; b.left = { fan: 3, aim: 5, rain: 6, laser: 1, call: 1, ring: 2, split: 3, spiral: 16, wall: 2, sweep: 1, seek: 3 }[b.kind]; b.shots = 0; if (b.kind === 'rain') this.say('rain'); }
    const n = b.shots++, p = this.aim(b.x, b.y), a = p ? Math.atan2(p.y - b.y + 2, p.x - b.x) : DOWNWARD, slow = this.easy ? 1 : 0.8, low = b.y - 2.9; b.left--; b.wait = b.left ? 0.6 * slow : 1.9 * slow;
    if (b.kind === 'fan') { const m = (this.easy ? 4 : 5) + (n % 2) + +(this.n > 20); for (let k = 0; k < m; k++) this.spit(b.x, low, DOWNWARD + (k - (m - 1) / 2) * 0.34, 6.5); if (b.left) b.wait = 1 * slow; }
    if (b.kind === 'aim') { this.spit(b.x, low, a, 8.5); if (b.left) b.wait = 0.45 * slow; }
    if (b.kind === 'ring') { const m = 11 + 2 * +(this.n > 20); for (let k = 0; k < m; k++) this.spit(b.x, b.y, (k + n * 0.5) / m * TAU, 6, { kind: 'spike' }); if (b.left) b.wait = 1.1 * slow; }
    if (b.kind === 'rain') { this.rock(p && n % 2 === 0 ? p.x : (this.r() - 0.5) * 36); b.wait = b.left ? 0.5 * slow : 1.9 * slow; }
    if (b.kind === 'seek') { this.seek(b.x + (n % 2 ? 2 : -2), low + 0.6); b.wait = b.left ? 0.9 * slow : 2.2 * slow; }
    if (b.kind === 'call') { for (let k = 0; k < (this.easy ? 2 : 3); k++) this.queue.push({ at: k * 0.5, kind: this.n > 10 && this.r() < 0.5 ? 'swarm' : 'wasp', x: (this.r() - 0.5) * 30, y: H + 1.7, amp: 4, side: 1 }); b.wait = 2.6; }
    if (b.kind === 'split') { this.spit(b.x, low, a, 5.5, { kind: 'ice', r: 0.8 }); if (b.left) b.wait = 1.2 * slow; }
    if (b.kind === 'spiral') { this.spit(b.x, b.y - 2.4, DOWNWARD + Math.sin(n * 0.5) * 1.05, 6.8); if (b.left) { b.wait = 0.2 * slow; if (n % 3) return; } }
    if (b.kind === 'wall') { this.wall(); b.wait = b.left ? 2.4 : 2.6; return; }
    if (b.kind === 'sweep') { b.laser = { warn: this.easy ? 1.5 : 1.1, on: 2.2, sweep: true }; b.wait = b.laser.warn + b.laser.on + 0.8; this.say('charge', { x: b.x, y: b.y }); return; }
    if (b.kind === 'laser') { b.laser = { warn: this.easy ? 1.5 : 1.1, on: 1.1 }; b.wait = b.laser.warn + b.laser.on + 0.8; this.say('charge', { x: b.x, y: b.y }); return; }
    if (!['rain', 'call', 'seek'].includes(b.kind)) this.say('spit', { x: b.x, y: low, big: true });
  }
  beam(b, e) { const l = b.laser; if (l.warn > 0) { l.warn -= e; if (l.warn <= 0) this.say('laser', { x: b.x, y: b.y }); } else { l.on -= e; if (l.sweep) { const p = this.aim(b.x, -4); l.way ??= p && p.x < b.x ? -1 : 1; b.x = clamp(b.x + l.way * 5.5 * e, -15, 15); } for (const p of this.alive()) if (Math.abs(p.x - b.x) < 1.75) this.hurt(p); if (l.on <= 0) b.laser = null; } }

  // Alles, was von selbst feuert: Bordkanone, Extras aus dem Flug und die Ausrüstung aus der Werkstatt
  arms(p, dt) {
    const lv = (id) => this.has(id), due = (id, times) => { const n = lv(id); if (!n) return 0; p.cd[id] = (p.cd[id] ?? times[n - 1] * 0.4) - dt; if (p.cd[id] > 0) return 0; p.cd[id] += times[n - 1]; return n; }, put = (s) => this.shots.push({ id: ++this.id, i: p.i, x: p.x, y: p.y + 1.7, vx: 0, w: 1, ...s });
    const near = (x, y, max = 40) => { let best = null, d = max; for (const f of this.targets()) { const q = reach(f, x, y); if (f.y > p.y + 0.5 && !f.shut && q < d) { d = q; best = f; } } return best; };
    let n; p.wait -= dt; const boost = 1 + lv('gun') * 0.15;
    if (p.wait <= 0) {
      p.wait = RATE; const w = POWER[p.gun] * boost; for (const o of BARRELS[p.gun]) put({ x: p.x + o * 0.9, vx: p.gun > 3 ? o * 7.5 : o * 2, w, big: p.gun === 5 }); this.say('shoot', { i: p.i });
      this.pals(p).forEach(([x, y]) => put({ x, y: y + 0.6, w: 1 + Math.max(0, lv('wing') - 1) * 0.4 }));
    }
    if (p.rocket > 0 && (p.rocketT -= dt) <= 0) { p.rocketT = 0.8; this.launch(p, [-1, 1]); }
    if ((n = due('mini', [1, 0.9, 0.8]))) for (let k = 0; k < n + 1; k++) put({ kind: 'mini', x: p.x + (k - n / 2) * (2.8 / n + 0.5), y: p.y + 0.7, w: 1.5 + n * 0.5 });
    if ((n = due('homing', [1.8, 1.5, 1.3])) && near(p.x, p.y)) this.launch(p, n > 2 ? [-1, 1] : [(p.flip = -(p.flip || 1))], { w: 3 + n });
    if ((n = due('plasma', [2.3, 2, 1.7]))) { put({ kind: 'plasma', y: p.y + 2, w: 4 + n * 2.5, slow: 0.6 }); this.say('plasma', { i: p.i }); }
    if ((n = due('scatter', [3.2, 2.8, 2.4]))) { const m = 3 + n * 2; for (let k = 0; k < m; k++) put({ kind: 'mini', vx: (k - (m - 1) / 2) * 4.4, w: 2 + n * 0.5 }); this.say('rocket', { i: p.i }); }
    if ((n = due('track', [0.12, 0.1, 0.09]))) { const f = near(p.x, p.y, 26); if (f) { const a = Math.atan2(f.y - p.y - 1, f.x - p.x), v = 44; put({ kind: 'track', y: p.y + 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 0.5 + n * 0.25 }); } }
    if ((n = due('pulse', [2.7, 2.3, 1.9]))) { put({ kind: 'pulse', wide: 1.7 + n * 0.8, w: 4 + n * 2, slow: 0.62, seen: [] }); this.say('pulse', { i: p.i }); }
    if ((n = due('turret', [0.95, 0.75, 0.6]))) { const m = this.bullets.find((b) => b.kind === 'seek' && !b.dead && reach(b, p.x, p.y) < 14), f = m || near(p.x, p.y, 24); if (f) { this.arcs.push({ kind: 'turret', i: p.i, pts: [[p.x, p.y + 0.6], [f.x, f.y]], life: 0.12 }); if (m) this.pop(m); else this.damage(f, 3 + n * 1.5, p.i, f.x, f.y); this.say('turret', { i: p.i }); } }
    if ((n = due('zap', [2.6, 2.2, 1.8]))) this.chain(p, near(p.x, p.y, 26), 2 + n, 4 + n * 2);
    if (p.storm > 0 && (p.stormT -= dt) <= 0) { p.stormT = 0.35; const l = this.targets(), f = l[Math.floor(this.r() * l.length)]; if (f) { this.arcs.push({ kind: 'bolt', i: p.i, pts: [[f.x + (this.r() - 0.5) * 6, H + 1], [f.x, f.y]], life: 0.22 }); this.damage(f, 7 * this.lift, p.i, f.x, f.y); this.say('bolt', { x: f.x, y: f.y }); } }
    if ((n = due('ground', [1.5, 1.2, 0.95]))) { const l = this.foes.filter((f) => !f.dead && f.y > p.y && f.y < H - 1 && reach(f, p.x, p.y) < 19), f = l.find((q) => KINDS[q.kind].floor) || l[0]; if (f) this.mines.push({ id: ++this.id, i: p.i, x0: p.x, y0: p.y + 0.8, f, x: p.x, y: p.y, t: 0, w: (KINDS[f.kind].floor ? 8 : 3) * (0.7 + n * 0.35) }); }
    if ((n = due('jam', [11, 9, 7])) && (this.bullets.length || this.foes.length)) { for (const b of this.bullets) if (b.kind !== 'rock') b.dead = true; for (const f of this.foes) { f.wait += 1.2 + n * 0.3; f.beam = null; } this.say('jam', { i: p.i, x: p.x, y: p.y }); }
    if ((n = due('ice', [10, 8.5, 7]))) { this.slow = 1.6 + n * 0.5; this.say('ice', { i: p.i, x: p.x, y: p.y }); }
    if ((n = due('nova', [13, 11, 9]))) this.blast(p, n);
    if (this.max && lv('repair') && p.hearts < this.max) { p.fix = (p.fix || 0) + dt; if (p.fix > [22, 17, 13][lv('repair') - 1]) { p.fix = 0; p.hearts++; this.say('fixed', { i: p.i, x: p.x, y: p.y }); } } else p.fix = 0;
    // Strahlen: Dauerlaser, Zwillingslaser und Regenbogen. Schaden zehnmal in der Sekunde.
    p.beams = []; const on = (id, every, long) => { p.cd[id] = ((p.cd[id] ?? every * 0.5) + dt) % every; const k = p.cd[id]; if (k < dt * 1.5 && !p[`${id}On`]) this.say('beam', { i: p.i }); p[`${id}On`] = k < long; return k < long; };
    if ((n = lv('ray')) && on('ray', 5, 1 + n * 0.15)) p.beams.push({ kind: 'ray', x: 0, r: 0.8 + n * 0.15, dps: 24 + n * 16 });
    if ((n = lv('twin')) && on('twin', 6, 1.2 + n * 0.15)) for (const q of [-1.7, 1.7]) p.beams.push({ kind: 'twin', x: q, r: 0.5 + n * 0.1, dps: 18 + n * 12 });
    if (p.rainbow > 0) p.beams.push({ kind: 'rainbow', x: 0, r: 1.3, dps: 30 * this.lift });
    if ((p.tick -= dt) <= 0) { p.tick = 0.1; for (const b of p.beams) for (const f of this.targets()) if (Math.abs(f.x - p.x - b.x) < f.r + b.r && f.y > p.y) this.damage(f, b.dps * 0.1, p.i, clamp(p.x + b.x, f.x - f.r, f.x + f.r), f.y - f.r * 0.5); for (const s of this.saws(p)) { for (const f of this.targets()) if (reach(f, s[0], s[1]) < f.r + 0.8) this.damage(f, 1.4 + lv('saw') * 0.6, p.i, s[0], s[1]); for (const b of this.bullets) if (reach(b, s[0], s[1]) < b.r + 0.95 && b.kind !== 'rock') { b.dead = true; this.say('chop', { x: b.x, y: b.y }); } } }
  }
  // Der Blitz springt weiter, solange einer nah genug ist
  chain(p, f, m, w) { if (!f) { p.cd.zap = 0.3; return; } const pts = [[p.x, p.y + 1]], done = new Set(); while (f && m-- > 0) { pts.push([f.x, f.y]); done.add(f); const at = f; this.damage(f, w, p.i, f.x, f.y); f = null; let d = 11; for (const q of this.targets()) if (!done.has(q)) { const k = reach(q, at.x, at.y); if (k < d) { d = k; f = q; } } } this.arcs.push({ kind: 'zap', i: p.i, pts, life: 0.2 }); this.say('zap', { i: p.i }); }
  blast(p, n) { const R = 6.5 + n * 1.6; for (const f of this.targets()) if (reach(f, p.x, p.y) < R + f.r) this.damage(f, 10 + n * 7, p.i, f.x, f.y); for (const b of this.bullets) if (reach(b, p.x, p.y) < R) b.dead = true; this.say('nova', { i: p.i, x: p.x, y: p.y, r: R }); }
  pop(b) { b.dead = true; this.say('popped', { x: b.x, y: b.y }); }
  shoot(dt) {
    const near = (x, y, max) => { let best = null, d = max; for (const f of this.targets()) { const q = reach(f, x, y); if (f.y > y && !f.shut && q < d) { d = q; best = f; } } return best; };
    const help = (this.easy ? 2.6 : 1.3) * V, T = this.targets();
    for (const s of this.shots) { // Zielhilfe: Schüsse biegen leicht zum nächsten Gegner ab
      if (!s.vy && s.kind !== 'pulse') { let best = null, d = 11; for (const f of T) { const q = f.y - s.y; if (q > 0 && q < d && !f.shut && Math.abs(f.x - s.x) < help + f.r * 0.5) { d = q; best = f; } } if (best && !best.max) s.vx = damp(s.vx, clamp((best.x - s.x) * 5, -14, 14), 9, dt); }
      s.y += (s.vy ?? 40 * (s.slow || 1)) * dt; s.x += s.vx * dt;
    }
    for (const s of this.rockets) { s.t += dt; const f = near(s.x, s.y, 40); if (f) { let d = Math.atan2(f.y - s.y, f.x - s.x) - s.a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.a += clamp(d, -6 * dt, 6 * dt); } const v = 13 + Math.min(18, s.t * 28); s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt; }
    for (const m of this.mines) { m.t += dt * 2.2; const k = Math.min(1, m.t); if (!m.f.dead) { m.tx = m.f.x; m.ty = m.f.y; } m.x = mix(m.x0, m.tx ?? m.x0, k); m.y = mix(m.y0, m.ty ?? m.y0 + 6, k); if (k >= 1) { m.dead = true; this.say('mine', { x: m.x, y: m.y }); for (const f of this.targets()) if (reach(f, m.x, m.y) < f.r + 1.6) this.damage(f, m.w, m.i, f.x, f.y); } } this.mines = this.mines.filter((m) => !m.dead);
  }
  launch(p, sides, { w = 2.5 * this.lift } = {}) { for (const s of sides) this.rockets.push({ id: ++this.id, i: p.i, x: p.x + s * 1.2, y: p.y + 0.3, a: Math.PI / 2 - s * 0.6, t: 0, w }); this.say('rocket', { i: p.i }); }
  // Boxen schießt Raketen, sie suchen sich ihr Ziel selbst
  box(i, hand) { const p = this.pilots[i]; if (!p.on || p.out > 0 || p.boxT > 0 || this.over || p.y < -H) return false; p.boxT = 0.45; const s = hand === 'l' ? -1 : 1, n = this.has('fist'); this.launch(p, [s, -s, s * 0.4, -s * 0.4].slice(0, 1 + n), { w: 2.5 * this.lift * (1 + n * 0.15) }); return true; }
  // Wo die Begleiter fliegen: gekaufte und das Extra aus dem Flug
  pals(p) { const m = Math.min(2, this.has('wing')) + +(p.drone > 0), l = []; for (let k = 0; k < Math.min(3, m); k++) { const s = m > 1 ? (k % 2 ? -1 : 1) : p.x > SIDE - 3 ? -1 : 1, d = k > 1 ? 4 : 2.5; if (!k) p.near = damp(p.near ?? s, s, 0.12, 1); l.push([p.x + (m > 1 ? s : p.near) * d + Math.cos(this.t * 2.4 + k) * 0.3, p.y - 0.2 - (k > 1 ? 0.8 : 0) + Math.sin(this.t * 2.4 + k) * 0.4]); } return l; }
  saws(p) { const m = this.has('saw'); return Array.from({ length: m }, (_, k) => { const a = this.t * 3.4 + k / m * TAU; return [p.x + Math.cos(a) * 3.6, p.y + 0.4 + Math.sin(a) * 3.1]; }); }
  targets() { const l = this.foes.filter((f) => !f.dead && !f.faint && Math.abs(f.x) < W + 0.5 && f.y < H); if (this.boss && !this.boss.dead && !this.boss.flee && this.boss.y < H - 1) l.push(this.boss); return l; }
  fall(e, dt) {
    for (const b of this.bullets) {
      if (b.kind === 'seek') { b.t += e; const p = this.aim(b.x, b.y); if (p && b.t < 3.2 && b.y > p.y) { let d = Math.atan2(p.y - b.y, p.x - b.x) - b.a; d = Math.atan2(Math.sin(d), Math.cos(d)); b.a += clamp(d, -1.5 * e, 1.5 * e); } b.vx = Math.cos(b.a) * 9.5; b.vy = Math.sin(b.a) * 9.5; }
      b.vy -= b.g * e; b.x += b.vx * e; b.y += b.vy * e; if (b.g && b.y < -H - 0.2) { b.dead = true; this.say('ground', { x: b.x }); }
    }
    for (const b of this.bullets.filter((q) => q.kind === 'ice' && q.y < 1.8 && !q.dead)) { b.dead = true; const m = this.easy ? 4 : 5; for (let k = 0; k < m; k++) this.spit(b.x, b.y, DOWNWARD + (k - (m - 1) / 2) * 0.55, 6, { kind: 'shard' }); this.say('crack', { x: b.x, y: b.y }); }
    for (const w of this.walls) {
      w.y -= 5.7 * e; for (const p of this.alive()) if (Math.abs(w.y - p.y) < 0.6 && !w.hit.includes(p.i) && !this.clear(w, p.x)) { w.hit.push(p.i); this.hurt(p); }
      if (!w.done && w.y < BASE - 1.9) { w.done = true; for (const p of this.alive()) if (!w.hit.includes(p.i)) { p.points += PASS; this.say('pass', { i: p.i, x: p.x, y: p.y }); } }
    }
    const pull = (this.easy ? 6 : 4.4) + this.has('magnet') * 3, m = dt * this.pace; for (const l of [this.items, this.stars]) for (const s of l) {
      if (s.dead) continue; s.t += dt; s.y -= (l === this.items ? 3.9 : 6) * m;
      const p = this.aim(s.x, s.y), d = p ? Math.hypot(p.x - s.x, p.y - s.y) : 99; if (d < pull) { const v = (pull + 2 - d) * 5.5 * dt; s.x += (p.x - s.x) / d * Math.min(v, d); s.y += (p.y - s.y) / d * Math.min(v, d); }
      if (d < 2) { s.dead = true; if (l === this.items) this.pick(p, s); else { const c = this.worth * (p.double > 0 ? 2 : 1); p.points += STAR; p.coins += c; this.coins += c; this.say('star', { i: p.i, x: s.x, y: s.y }); } }
    }
  }

  touch() {
    const T = this.targets(), hit = (s, w, wide = 0.25) => { for (const f of T) if (!f.dead && Math.hypot(Math.max(0, Math.abs(f.x - s.x) - (s.wide || 0)), (f.y - s.y) * (f.max ? 0.95 : 1)) < f.r + wide) { if (s.seen) { if (!s.seen.includes(f)) { s.seen.push(f); this.damage(f, w, s.i, s.x, f.y - f.r); } continue; } s.dead = true; if (f.shut) { this.say('clank', { x: s.x, y: s.y }); return; } this.damage(f, w, s.i, s.x, s.y); if (s.kind === 'plasma') { this.say('splash', { x: s.x, y: s.y }); for (const q of T) if (q !== f && !q.dead && reach(q, s.x, s.y) < 3.6 + q.r) this.damage(q, w * 0.7, s.i, q.x, q.y); } return; } };
    for (const s of this.shots) hit(s, s.w, s.kind === 'plasma' ? 0.8 : 0.25); for (const s of this.rockets) if (s.t > 0.12) hit(s, s.w);
    for (const b of this.bullets) if (b.kind === 'seek' && !b.dead) for (const s of [...this.shots, ...this.rockets]) if (!s.dead && Math.hypot(b.x - s.x, b.y - s.y) < 0.9 + (s.wide || 0)) { if (!s.seen) s.dead = true; if ((b.hp -= s.w) <= 0) { this.pop(b); break; } }
    for (const p of this.alive()) {
      const big = p.giant > 0, size = big ? 2.6 : this.easy ? 0.6 : 0.8;
      for (const b of this.bullets) if (!b.dead && Math.hypot(b.x - p.x, (b.y - p.y) * 0.8) < size + b.r) { b.dead = true; if (big) this.say('chop', { x: b.x, y: b.y }); else this.hurt(p); }
      for (const f of T) if (!f.dead && !KINDS[f.kind]?.floor && reach(f, p.x, p.y) < f.r * 0.8 + size) { if (f.kind && f.kind !== 'gold' && !f.max) { f.shut = false; this.damage(f, big ? 40 * this.lift : 6 * this.tough, p.i, f.x, f.y); } if (f.kind !== 'gold') this.hurt(p); }
    }
  }
  // Die Kuppel eines Wächters fängt alle Treffer für seine Freunde ab.
  damage(f, w, i, x, y) {
    if (f.dead) return; if (!f.max && f.kind !== 'dome' && w < 1e5) { const d = this.foes.find((q) => q.kind === 'dome' && !q.dead && reach(q, f.x, f.y) < 4.4); if (d) { this.say('clank', { x, y }); f = d; w *= 0.6; } } const p = this.pilots[i]; f.hurt = 0.09;
    if (f.max) { // je länger der Kampf dauert, desto stärker wirken Treffer
      this.dealt = (this.dealt || 0) + w; f.hp -= w * (1 + this.has('scan') * 0.3) * (1 + Math.max(0, this.fightT - 18) * 0.09); this.say('hit', { i, x, y, boss: true }); if (f.hp > 0) return;
      f.hp = 0; f.dead = true; f.gone = 0; f.laser = null; this.walls.length = this.queue.length = 0; for (const b of this.bullets) b.dead = true; for (const q of this.foes) if (!q.dead) { q.dead = true; this.say('boom', { x: q.x, y: q.y, kind: q.kind, look: q.look, i: -1, pts: 0 }); }
      const last = this.stage + 1 >= this.line.length; for (const q of this.pilots) q.points += last ? WIN : WIN / 2; for (let k = 0; k < 16; k++) this.coin(clamp(f.x + (this.r() - 0.5) * 16, -SIDE, SIDE), f.y + (this.r() - 0.5) * 7); this.say(last ? 'won' : 'fell', { x: f.x, y: f.y, i, name: f.chief.name }); return;
    }
    f.hp -= w; if (f.hp > 0) { this.say('hit', { i, x, y }); return; }
    f.dead = true; const K = KINDS[f.kind]; if (!f.extra) this.down++; p.kills++; p.combo++; p.best = Math.max(p.best, p.combo); p.points += K.pts; this.say('boom', { x: f.x, y: f.y, kind: f.kind, look: f.look, elite: f.elite, i, pts: K.pts });
    if (p.combo % 10 === 0) { p.points += STREAK; this.say('streak', { i, n: p.combo }); }
    if (f.kind === 'block') for (const d of [-1, 1]) this.enter({ kind: 'chip', x: f.x + d * 0.7, y: f.y, side: d });
    if (f.kind === 'keg') this.bang(f, i, 5.4, 9); FALL[f.kind]?.(this, f, i); if (f.elite === 'bombe') { for (let k = 0; k < 8; k++) this.spit(f.x, f.y, (k + 0.5) / 8 * TAU, 5.6, { kind: 'spike' }); this.say('burst', { x: f.x, y: f.y }); }
    if (f.kind === 'gold' || f.kind === 'mini') this.gift(f); const m = (K.coins ?? (f.kind === 'swarm' ? +(f.id % 3 === 0) : 1)) + f.loot + (ELITE[f.elite]?.coins || 0) + (f.kind === 'dragon' && f.first ? 12 : 0); for (let k = 0; k < m; k++) this.coin(clamp(f.x + (k % 2 ? k : -k) * 0.6, -SIDE, SIDE), f.y + (k % 2) * 0.8);
  }
  gift(f) {
    let kind = this.gifts[this.given++ % this.gifts.length]; const P = this.alive();
    if (this.max && P.some((p) => p.hearts < this.max) && this.given % 2 === 0) kind = 'heart'; else if (kind === 'gun' && P.every((p) => p.gun >= MAXGUN)) kind = this.gifts[(this.given * 5 + 1) % this.gifts.length]; if (kind === 'gun' && P.every((p) => p.gun >= MAXGUN)) kind = 'rocket'; if (kind === 'bomb' && P.every((p) => p.bombs >= this.bags)) kind = 'shield';
    this.items.push({ id: ++this.id, kind, x: clamp(f.x, -SIDE, SIDE), y: f.y, t: 0 });
  }
  pick(p, s) {
    p.items++; if (s.kind === 'gun') p.gun = Math.min(MAXGUN, p.gun + 1); else if (s.kind === 'bomb') p.bombs = Math.min(this.bags, p.bombs + 1); else if (s.kind === 'heart') p.hearts = Math.min(this.max, p.hearts + 1); else { p[s.kind] = TIME[s.kind]; p.rocketT = 0; }
    p.points += STAR; this.say('item', { i: p.i, kind: s.kind, x: s.x, y: s.y });
  }
  hurt(p) {
    if (p.guard > 0 || p.out > 0 || p.giant > 0 || this.over || this.boss?.dead) return;
    if (p.shield > 0 || p.layers > 0) { const bought = !(p.shield > 0); if (bought) p.layers--; else p.shield = 0; p.guard = 1.4; this.say('parry', { i: p.i, x: p.x, y: p.y, left: p.layers }); return; }
    p.hits++; p.combo = 0; p.guard = this.easy ? 2.2 : 1.6; p.points = Math.max(0, p.points - HURT);
    if (this.max && --p.hearts <= 0) { p.hearts = 0; p.points = Math.max(0, p.points - FAIL + HURT); p.out = 3.5; p.gun = Math.max(this.base, p.gun - 1); p.bombs = Math.max(1, p.bombs); this.say('out', { i: p.i, x: p.x, y: p.y }); return; }
    this.say('hurt', { i: p.i, x: p.x, y: p.y });
  }
  // Superbombe: räumt den Himmel leer, der Endgegner verliert ein gutes Stück
  bomb(i) {
    const p = this.pilots[i], k = 1 + this.has('bombs') * 0.2; if (!p.on || p.out > 0 || p.bombs < 1 || p.bombT > 0 || this.over || this.boss?.dead) return false;
    p.bombs--; p.bombT = 1.5; p.guard = Math.max(p.guard, 1.2); this.bullets.length = this.walls.length = 0; this.say('bomb', { i, x: p.x, y: p.y });
    for (const f of this.targets()) this.damage(f, f.max ? f.max * 0.09 * k / (1 + this.has('scan') * 0.3) : 15 * this.tough * k, i, f.x, f.y); return true;
  }
}
