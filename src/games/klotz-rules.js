// Regeln für Klotz-Wumms ohne Grafik: Formen, Turm, volle Reihen, Bomben, Steuerung durch Schritte, Arm und Sprung.
// Das Feld ist 7 breit und 16 hoch, Reihe 0 liegt unten.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const W = 7, H = 16;
export const TIME = 120; // Sekunden je Runde
export const ROW = [0, 100, 250, 450, 700], GOLD = 50, COMBO = 50, EMPTY = 300, HURT = 50, FAIL = 100; // Punkte
const BOMB = 4; // so viele Reihen füllen den Balken, dann kommt eine Bombe

// Kleine und große Formen, von zwei bis fünf Feldern
export const SHAPES = {
  two: [[0, 0], [1, 0]], three: [[0, 0], [1, 0], [2, 0]], corner: [[0, 0], [1, 0], [0, 1]],
  square: [[0, 0], [1, 0], [0, 1], [1, 1]], four: [[0, 0], [1, 0], [2, 0], [3, 0]], hook: [[0, 0], [1, 0], [2, 0], [0, 1]], crook: [[0, 0], [1, 0], [2, 0], [2, 1]], hat: [[0, 0], [1, 0], [2, 0], [1, 1]],
  stair: [[0, 0], [1, 0], [1, 1], [2, 1]], steps: [[1, 0], [2, 0], [0, 1], [1, 1]],
  cup: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], boot: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]], big: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], bomb: [[0, 0]],
};
const NAMES = Object.keys(SHAPES);
const SMALL = ['two', 'three', 'corner', 'square'], FOUR = ['three', 'corner', 'square', 'four', 'hook', 'crook', 'hat'], ALL = ['corner', 'square', 'four', 'hook', 'crook', 'hat', 'stair', 'steps'], FAT = [...ALL, 'cup', 'boot', 'big'];

// goal: Reihen für den ersten Stern, fall: Sekunden je Feld, help: wie oft ein Klotz kommt, der gut passt,
// walls: Reihen mit Lücke am Anfang, ice: davon mit Eis, gold: Anteil goldener Klötze, haste: Anteil eiliger Klötze,
// rise: alle so viele Sekunden schiebt sich eine Reihe von unten nach, dark: Dunkelheit
export const STAGES = [
  { name: 'Blumenwiese', goal: 3, fall: 0.83, help: 0.7, set: SMALL, walls: 2, gap: 2 },
  { name: 'Wolkenburg', goal: 4, fall: 0.75, help: 0.6, set: FOUR, walls: 1, gap: 2, new: ['side', 'Neu: längere Klötze'] },
  { name: 'Schatzhöhle', goal: 5, fall: 0.69, help: 0.55, set: FOUR, walls: 2, gap: 2, gold: 0.3, new: ['gold', 'Neu: Gold bringt 50 Punkte extra'] },
  { name: 'Tempelruine', goal: 6, fall: 0.64, help: 0.5, set: ALL, walls: 4, gap: 2, gold: 0.15, new: ['wall', 'Neu: eine Mauer mit Lücken'] },
  { name: 'Eisland', goal: 7, fall: 0.58, help: 0.5, set: ALL, walls: 3, gap: 1, ice: 3, gold: 0.15, new: ['ice', 'Neu: Eis taut erst, dann geht es weg'] },
  { name: 'Vulkan', goal: 7, fall: 0.53, help: 0.45, set: ALL, walls: 2, gap: 1, haste: 0.3, gold: 0.15, new: ['haste', 'Neu: Feuerklötze fallen schnell und zählen doppelt'] },
  { name: 'Chaos-Labor', goal: 10, fall: 0.48, help: 0.45, set: ALL, walls: 2, gap: 1, rise: 20, gold: 0.15, new: ['rise', 'Neu: Von unten schiebt sich eine Reihe nach'] },
  { name: 'Zuckerland', goal: 9, fall: 0.45, help: 0.4, set: FAT, walls: 2, gap: 1, haste: 0.15, gold: 0.2, new: ['side', 'Neu: dicke Klötze aus fünf Teilen'] },
  { name: 'Neonnacht', goal: 9, fall: 0.435, help: 0.42, set: FAT, walls: 3, gap: 1, haste: 0.15, gold: 0.2, dark: true, new: ['dark', 'Neu: Es ist dunkel, merk dir den Turm'] },
  { name: 'Sternenturm', goal: 10, fall: 0.42, help: 0.5, set: FAT, walls: 2, gap: 1, ice: 1, haste: 0.18, gold: 0.25, rise: 26, new: ['drop', 'Alles auf einmal!'] },
];
export const goals = (n) => [1, 1.5, 2].map((k) => Math.round(STAGES[n - 1].goal * k)); // Reihen für ein, zwei, drei Sterne

export function turn(cells, times = 1) { // im Uhrzeigersinn
  let c = cells; for (let k = 0; k < ((times % 4) + 4) % 4; k++) { const w = Math.max(...c.map(([x]) => x)); c = c.map(([x, y]) => [y, w - x]); } return c;
}
export const size = (cells) => [Math.max(...cells.map(([x]) => x)) + 1, Math.max(...cells.map(([, y]) => y)) + 1];

let ids = 0;
export class Tower {
  constructor(rand, n, { easy = true, lives = 3 } = {}) {
    this.r = rand; this.n = n; this.S = STAGES[n - 1]; this.max = lives; this.hearts = lives; this.rowTime = this.S.fall * (easy ? 1 : 0.62);
    this.g = Array.from({ length: H + 6 }, () => Array(W).fill(null)); this.events = []; this.t = 0; this.x = 0; this.piece = null; this.wait = 0.4; this.clear = null; this.last = '';
    this.points = 0; this.rows = 0; this.power = 0; this.combo = 0; this.best = 0; this.drops = 0; this.hits = 0; this.bombs = 0; this.riseT = this.S.rise || 0;
    let gap = 1 + Math.floor(rand() * (W - 2)); for (let y = 0; y < this.S.walls; y++) { if (y && (n > 3 ? y % 2 === 0 : false)) gap = Math.floor(rand() * (W - this.S.gap + 1)); this.g[y] = this.wall(gap, this.S.gap, y < (this.S.ice || 0)); }
    this.next = this.pick();
  }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  take() { const e = this.events; this.events = []; return e; }
  wall(gap, wide, ice) { const at = Math.floor(this.r() * W); return Array.from({ length: W }, (_, x) => (x >= gap && x < gap + wide ? null : { id: ++ids, stone: true, c: (x * 7 + ids) % 3, ice: ice && (x === at || x === (at + 3) % W) })); }
  get height() { for (let y = this.g.length - 1; y >= 0; y--) if (this.g[y].some(Boolean)) return y + 1; return 0; }
  get stars() { return goals(this.n).filter((g) => this.rows >= g).length; }

  // Der nächste Klotz: meist zufällig, manchmal einer, der gerade gut passt
  pick() {
    if (this.power >= BOMB) { this.power -= BOMB; return { kind: 'bomb', cells: SHAPES.bomb, c: 0 }; }
    const set = this.S.set.filter((k) => k !== this.last); let kind = set[Math.floor(this.r() * set.length)];
    if (this.r() < this.S.help) { let top = -1e9; for (const k of set) { const v = this.plan(SHAPES[k]).value + this.r() * 3; if (v > top) { top = v; kind = k; } } }
    this.last = kind; const haste = this.r() < (this.S.haste || 0), gold = !haste && this.r() < (this.S.gold || 0);
    return { kind, cells: turn(SHAPES[kind], Math.floor(this.r() * 4)), c: NAMES.indexOf(kind) % 7, haste, gold };
  }
  // Beste Stelle für eine Form, dient der Hilfe und den Tests
  plan(cells) {
    let best = { value: -1e9 };
    for (let k = 0; k < 4; k++) { const c = turn(cells, k), [w] = size(c); for (let x = 0; x <= W - w; x++) { const y = this.land(c, x, H + 2), v = this.judge(c, x, y); if (v > best.value) best = { value: v, turns: k, x, y, w }; } }
    return best;
  }
  judge(c, x, y) {
    const mine = new Set(c.map(([a, b]) => (y + b) * W + x + a)), full = (a, b) => b >= 0 && (this.g[b]?.[a] || mine.has(b * W + a)); let v = 0, top = 0;
    for (const [a, b] of c) { top = Math.max(top, y + b + 1); for (let q = y + b - 1; q >= 0 && !full(x + a, q); q--) v -= 5; if (x + a === 0 || full(x + a - 1, y + b)) v += 0.4; if (x + a === W - 1 || full(x + a + 1, y + b)) v += 0.4; }
    for (const b of new Set(c.map(([, q]) => y + q))) { let m = 0; for (let a = 0; a < W; a++) if (full(a, b)) m++; v += m === W ? 9 : m * 0.25; }
    return v - top * 1.1;
  }

  free(c, x, y) { return c.every(([a, b]) => x + a >= 0 && x + a < W && y + b >= 0 && !this.g[y + b]?.[x + a]); }
  land(c, x, y) { while (this.free(c, x, y - 1)) y--; return y; }
  // Spalte, über der das Kind steht: x von -1 (ganz links) bis 1 (ganz rechts). Kleine Schwankungen verschieben nichts.
  column(w, now = null) { const u = clamp((this.x + 1) / 2, 0, 1) * (W - w); return now !== null && Math.abs(u - now) < 0.66 ? now : Math.round(u); }
  get shadow() { const p = this.piece; return p && this.land(p.cells, p.x, p.y); }

  spawn() {
    const q = this.next, [w, h] = size(q.cells), x = this.column(w); let y = Math.min(H - 1, H + 1 - h); while (y < H - 1 && !this.free(q.cells, x, y)) y++; this.next = this.pick(); this.piece = { ...q, id: ++ids, w, x, y, to: x, t: 0, fall: 0, slide: 0, from: null };
    if (!this.free(q.cells, x, y)) { this.piece = null; this.topple(); return; }
    this.say('spawn', { kind: q.kind, haste: q.haste });
  }
  // dir: 1 im Uhrzeigersinn, -1 dagegen. An der Wand rückt der Klotz ein Stück zur Seite.
  spin(dir = 1) {
    const p = this.piece; if (!p || p.slam || p.kind === 'bomb') return false; const c = turn(p.cells, dir), [w, h] = size(c), [w0] = size(p.cells), mid = clamp(Math.round(p.x + (w0 - w) / 2), 0, W - w);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [2, 0], [-2, 0], [0, 2]]) if (p.y + dy + h <= H + 5 && this.free(c, mid + dx, p.y + dy)) { p.x = mid + dx; p.y += dy; p.cells = c; p.w = w; p.to = p.x; this.say('spin', { dir }); return true; }
    this.say('stuck'); return false;
  }
  drop() { const p = this.piece; if (!p || p.slam || p.t < 0.3) return false; p.slam = true; p.from = p.y; this.drops++; this.say('drop'); return true; }

  step(dt) {
    this.t += dt;
    if (this.clear) { this.clear.t -= dt; if (this.clear.t <= 0) this.sweep(); return; }
    if (this.S.rise && !this.piece?.slam) { const was = this.riseT; this.riseT -= dt; if (was > 3 && this.riseT <= 3) this.say('warn'); if (this.riseT <= 0) { this.riseT = this.S.rise; if (this.rise()) return; } }
    if (!this.piece) { this.wait -= dt; if (this.wait <= 0) this.spawn(); return; }
    const p = this.piece; p.t += dt;
    if (p.slam) { p.fall += dt * 85; while (p.fall >= 1) { p.fall--; if (this.free(p.cells, p.x, p.y - 1)) p.y--; else { this.lock(); return; } } return; }
    // Der Klotz folgt dem Kind Spalte für Spalte
    p.to = this.column(p.w, p.to); p.slide -= dt; if (p.x === p.to) p.slide = Math.max(0, p.slide); else if (p.slide <= 0) { const d = Math.sign(p.to - p.x); if (this.free(p.cells, p.x + d, p.y)) { p.x += d; this.say('move'); } p.slide = 0.05; }
    p.fall += dt / (this.rowTime * (p.haste ? 0.4 : 1));
    while (p.fall >= 1) { if (this.free(p.cells, p.x, p.y - 1)) { p.y--; p.fall--; } else if (p.fall > 1 + 0.45 / this.rowTime) { this.lock(); return; } else break; } // unten bleibt noch ein Moment zum Schieben
  }

  lock() {
    const p = this.piece, far = p.slam ? p.from - p.y : 0; this.piece = null; this.wait = 0.28; this.points += 5 + far; const face = p.cells.length > 1 ? p.cells.reduce((a, c, i) => (c[1] > p.cells[a][1] ? i : a), 0) : 0;
    this.say('lock', { x: p.x, y: p.y, w: p.w, cells: p.cells, far, slam: !!p.slam, kind: p.kind });
    if (p.kind === 'bomb') return this.boom(p.x, p.y);
    p.cells.forEach(([a, b], i) => { this.g[p.y + b][p.x + a] = { id: p.id, c: p.c, gold: p.gold, haste: p.haste, face: i === face }; });
    if (!this.full()) { this.combo = 0; if (this.height > H) this.topple(); }
  }
  full() {
    const rows = this.g.map((r, y) => (r.every(Boolean) ? y : -1)).filter((y) => y >= 0); if (!rows.length) return false;
    const cells = rows.flatMap((y) => this.g[y]), gold = new Set(cells.filter((c) => c.gold).map((c) => c.id)).size, twice = cells.some((c) => c.haste) ? 2 : 1;
    this.combo++; this.best = Math.max(this.best, this.combo); this.rows += rows.length; this.power += rows.length; const more = ROW[Math.min(4, rows.length)] * twice + gold * GOLD + (this.combo - 1) * COMBO; this.points += more;
    this.clear = { rows, t: 0.5 }; this.say('rows', { rows, n: rows.length, points: more, gold, twice: twice > 1, combo: this.combo }); return true;
  }
  // Volle Reihen verschwinden. Liegt Eis darin, taut es nur, und die Reihe bleibt mit dem Rest liegen.
  sweep() {
    const { rows } = this.clear; this.clear = null; const melt = [];
    for (const y of [...rows].reverse()) { const r = this.g[y]; if (r.some((c) => c.ice)) { this.g[y] = r.map((c) => (c.ice ? { ...c, ice: false } : null)); melt.push(y); } else { this.g.splice(y, 1); this.g.push(Array(W).fill(null)); for (let q = y; q < this.g.length; q++) for (const c of this.g[q]) if (c) c.sink = (c.sink || 0) + 1; } }
    if (melt.length) this.say('melt', { rows: melt }); if (!this.height) { this.points += EMPTY; this.say('empty'); } else if (this.height > H) this.topple(); this.wait = 0.15;
  }
  boom(x, y) {
    let n = 0; for (let b = y - 2; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (this.g[b]?.[a]) { this.g[b][a] = null; n++; }
    for (let a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) { const col = this.g.map((r) => r[a]); let q = 0; col.forEach((c, b) => { if (c) { c.sink = (c.sink || 0) + b - q; this.g[q++][a] = c; } }); for (; q < this.g.length; q++) this.g[q][a] = null; } // alles darüber rutscht nach
    this.bombs++; this.points += n * 10; this.wait = 0.5; this.say('boom', { x, y, n }); this.full();
  }
  rise() {
    const high = this.height; this.g.pop(); this.g.unshift(this.wall(Math.floor(this.r() * W), 1, false)); this.g.forEach((r) => r.forEach((c) => { if (c) c.sink = (c.sink || 0) - 1; })); this.say('rise');
    if (this.piece && !this.free(this.piece.cells, this.piece.x, this.piece.y)) { this.piece.y++; this.piece.fall = 0; }
    if (high + 1 > H) { this.piece = null; this.topple(); return true; } return false;
  }
  // Der Turm ist zu hoch: Er kippt um. Das kostet ein Herz, die untersten Reihen bleiben. Ohne Herzen beginnt ein neuer Turm.
  topple() {
    this.hits++; this.combo = 0; const out = this.max > 0 && --this.hearts <= 0, minus = out ? FAIL : HURT, keep = out ? 0 : 2, lost = []; this.points = Math.max(0, this.points - minus);
    for (let y = keep; y < this.g.length; y++) for (let x = 0; x < W; x++) if (this.g[y][x]) { lost.push([x, y, this.g[y][x].c]); this.g[y][x] = null; }
    if (out) this.hearts = this.max; this.wait = 1.3; this.say('topple', { minus, out, lost });
  }
}

// Übersetzt die Bewegungen des Kindes. Ein Arm zur Seite gestreckt schiebt den Klotz dorthin: gleich ein Feld, gehalten weiter.
// Drehen: über dem Kopf klatschen, jedes Klatschen ist eine Vierteldrehung nach rechts.
export const PUSH = { wait: 0.5, every: 0.3 }; // Sekunden bis zum zweiten Feld und zwischen den weiteren
export class Steer {
  constructor() { this.dir = 0; this.held = 0; this.calm = 9; this.open = 0; this.min = 9; this.shut = false; this.quiet = 9; this.together = false; }
  read(m, aspect, dt, { learn = false, easy = true } = {}) {
    const clap = this.clap(m, aspect, dt, easy); this.calm = m.lift > 0.1 ? 0 : this.calm + dt; this.dir = learn ? 0 : this.point(m, dt, easy);
    return clap && !learn && m.lift < 0.16 ? 1 : 0; // im Sprung wird nicht gedreht
  }
  // Nur ein Arm allein zählt: Beim Klatschen und beim Hüpfen gehen beide Arme auf dem Weg nach oben und unten zur Seite
  point(m, dt, easy) {
    const { l, r } = m.hand, out = { '-1': -l.rel.x, 1: r.rel.x }, y = { '-1': l.rel.y, 1: r.rel.y };
    const side = (d, now) => out[d] > (easy ? 0.9 : 1.05) - (now ? 0.15 : 0) && y[d] > (now ? -0.95 : -0.8) && y[d] < (now ? 0.7 : 0.55) && (out[-d] < 0.8 || y[-d] > 0.55);
    const d = this.calm < 0.25 || this.quiet < 0.35 ? 0 : this.dir ? (side(this.dir, true) ? this.dir : 0) : side(1) ? 1 : side(-1) ? -1 : 0;
    if (!d) { this.held = 0; return 0; } this.held += dt; return this.held > 0.07 ? d : 0;
  }
  // Klatschen heißt: Die Hände waren oben auseinander und treffen sich. Gemessen wird ungeglättet nur der Abstand der Handgelenke,
  // dann schadet es nicht, wenn die Erkennung die Hände beim Berühren vertauscht. Danach müssen sie erst wieder auseinander.
  clap(m, aspect, dt, easy) {
    this.quiet += dt; const a = m.lm?.[15], b = m.lm?.[16], p = m.p; this.together = false; if (!a || !b || !p) return false;
    const S = m.S || 0.16, top = (p.ls.y + p.rs.y) / 2, low = (Math.max(a.y, b.y) - top) / S, gap = Math.hypot((a.x - b.x) * aspect, a.y - b.y) / S;
    if (low > 0.3) { this.open = 0; this.min = 9; this.shut = false; return false; } // Hände unten: von vorn
    this.min = Math.min(this.min, gap); if (this.shut && gap - this.min > 0.28) { this.shut = false; this.open = this.min = gap; } if (!this.shut && gap > this.open) this.open = this.min = gap; // die engste Stelle zählt ab dem weitesten Öffnen
    const high = low < (easy ? -0.45 : -0.6), touch = gap < 0.45; this.together = high && touch; if (this.shut) return false;
    // Sehr schnelles Klatschen sieht die Kamera oft nur als kurzes Zusammenzucken
    const met = (touch && this.open - gap > 0.28) || (this.min < 0.55 && this.open - this.min > 0.5 && gap - this.min > 0.12);
    if (!met) return false; this.shut = true; if (!high || this.quiet < 0.2) return false; this.quiet = 0; return true;
  }
  // Klatschen soll nicht als „beide Arme hoch halten“ zählen, das beendet das Spiel
  get clapping() { return this.together || this.quiet < 1.5; }
}
