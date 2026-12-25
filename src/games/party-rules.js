// Regeln der Spiele für mehrere, ohne Bild und Ton. Geprüft in tests/party.test.mjs.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const shuffle = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ---------- Farbalarm: Jeder wird gleich oft gerufen, nie zweimal hintereinander ----------
// kind: solo (Farbe), riddle (Rätsel zum Tier), duo (zwei Farben), fake (Farbe, die keiner hat), all (alle)
// order (der Reihe nach), word (das Wort zählt, nicht die Farbe), not (alle außer einem), hear (nur hören), memo (merken, dann rennen)
export const ALL_KINDS = ['solo', 'riddle', 'duo', 'fake', 'riddle', 'fake', 'solo', 'all'];
export function alarms(n, r = Math.random, plan = ALL_KINDS) {
  const out = []; let last = -1;
  const lap = (kind) => { const o = shuffle(range(n), r); if (o[0] === last) o.push(o.shift()); o.forEach((i) => out.push({ kind, who: [i] })); last = o.at(-1); };
  // Zwei zugleich: Am Ende war jeder gleich oft dabei
  const pairs = (kind) => { const o = shuffle(range(n), r); if (n === 2) { out.push({ kind, who: [0, 1] }); return; } for (let k = 0; k < n; k += n === 4 ? 2 : 1) out.push({ kind, who: [o[k], o[(k + 1) % n]].sort() }); };
  // Zu zweit und zu dritt gibt es mehr Runden, damit das Spiel gleich lang dauert
  for (const kind of plan.flatMap((q, k) => (['fake', 'all', 'order', 'not'].includes(q) || n === 4 || (n === 3 && k % 2) ? [q] : [q, q]))) {
    if (kind === 'fake') out.push({ kind, who: [] });
    else if (kind === 'all') out.push({ kind, who: range(n) });
    else if (kind === 'order') out.push({ kind, who: shuffle(range(n), r) });
    else if (kind === 'duo' || kind === 'memo') pairs(kind);
    else if (kind === 'not') shuffle(range(n), r).forEach((i) => out.push({ kind, not: i, who: range(n).filter((q) => q !== i) }));
    else lap(kind);
  }
  return out;
}
const EXTRA = { riddle: 0.9, word: 0.5, not: 0.7, hear: 0.6, duo: 0.3, memo: 0.3 }; // so viel länger dauert das Verstehen
export const extra = (kind) => EXTRA[kind] || 0;
// Sekunden, bis der Alarm verfällt. Bei „der Reihe nach“ gilt das für jeden einzeln.
export const limit = (k, of, easy, lv = 4) => (easy ? 5.7 : 4.8) - 0.18 * (lv - 1) - 0.7 * clamp(k / of, 0, 1);
export const most = (list, n) => list.reduce((a, q) => a + (q.kind === 'fake' ? 20 : q.kind === 'all' ? 150 : (q.who.length / n) * (100 + (q.kind === 'solo' || q.kind === 'duo' ? 0 : 20))), 0); // höchste mögliche Punktzahl je Person
// Volle Punkte bis 1,1 Sekunden, danach je Zehntel weniger, mindestens 30
export const speedPoints = (sec) => Math.round(clamp(100 - (sec - 1.1) * 28, 30, 100) / 5) * 5;

// ---------- Staffel ----------
export const LEGS = 6, LEG = 58;
// Enden der Abschnitte in Metern
export function ends({ legs, len, vary = 0 }, r = Math.random) { let d = 0; return range(legs).map(() => (d += Math.round(len + (r() - 0.5) * 2 * vary))); }
// Hindernisse aller Abschnitte, für beide Teams gleich. Zwischen zweien ist immer Platz zum Aufrichten.
export function hurdles(end, set) { return end.flatMap((e, k) => { const from = k ? end[k - 1] : 0, room = e - from - 26, s = set[k % set.length].slice(0, 1 + Math.floor(room / 9)); return [...s].map((type, j) => ({ type, at: from + 15 + (s.length > 1 ? (room / (s.length - 1)) * j : room / 2) })); }); }
export const changePoints = (sec) => Math.round(clamp(100 - sec * 14, 10, 100) / 5) * 5;
// Ein Team: Wer vorne steht und rennt, bringt die Figur voran. Am Ende des Abschnitts muss der andere nach vorne.
export class Team {
  constructor(slots, { end = range(LEGS).map((k) => (k + 1) * LEG), ice = 1 } = {}) { this.slots = slots; this.end = end; this.ice = ice; this.push = 0; this.leg = 0; this.on = 0; this.d = 0; this.v = 0; this.state = 'start'; this.wait = 0; this.done = 0; this.boost = 0; this.points = 0; this.best = 99; }
  get long() { return this.end.at(-1); }
  get runner() { return this.slots[this.on]; }
  get mate() { return this.slots[1 - this.on]; }
  // near: vorne ja oder nein je Platz, effort: Lauftempo 0..1 je Platz. Liefert Ereignisse.
  step(dt, t, front, effort, wind = 0) {
    if (this.done) { this.v *= Math.exp(-dt * 1.5); this.d += this.v * dt; return null; }
    const mate = front(this.mate), mine = front(this.runner); this.boost = Math.max(0, this.boost - dt);
    if (this.state === 'start') { this.wait += dt; if (mine && !mate) { this.state = 'run'; this.wait = 0; return { type: 'go' }; } return null; }
    if (this.state === 'change') {
      this.wait += dt; this.v += (0 - this.v) * (1 - Math.exp(-5 * dt)); this.d = Math.min(this.end[this.leg], this.d + this.v * dt);
      // Der Neue ist vorne, der Alte zurück (oder verdeckt)
      if (mate && !mine) { this.on = 1 - this.on; this.leg++; this.d = Math.max(this.d, this.end[this.leg - 1]); this.state = 'run'; this.boost = 1.6; const sec = this.wait, pts = changePoints(sec); this.points += pts; this.best = Math.min(this.best, sec); this.wait = 0; return { type: 'changed', sec, pts }; }
      return null;
    }
    // Zurückgelaufen, bevor der Abschnitt fertig ist: Die Figur bleibt fast stehen
    const want = (mine ? 1.6 + 7.4 * effort(this.runner) * (effort(this.runner) > 0.75 ? 1 - wind * 0.35 : 1 - wind) : 0.4) + (this.boost > 0 ? 3 : 0); this.v += (want - this.v) * (1 - Math.exp(-(want > this.v ? 3 : 4) * this.ice * dt)); this.d += this.v * dt;
    if (this.d >= this.end[this.leg] - 6) { if (this.leg === this.end.length - 1) { if (this.d >= this.long) { this.done = t; return { type: 'finish' }; } return null; } this.state = 'change'; this.wait = 0; return { type: 'change' }; }
    return null;
  }
}

// ---------- Monster-Stopp ----------
export const STILL = { easy: 1.05, hard: 0.75 }; // mehr Bewegung als das (Rumpflängen je Sekunde) sieht das Monster
// Schlafphasen: Länge, wie lange das Monster schaut, ob es nur blinzelt, noch einmal hinschaut, ob alle sich ducken sollen, ob das Kind schaut
export function naps(r = Math.random, L = { sleep: 4.4, look: 2, fake: 0.28 }) {
  let k = 0;
  return () => {
    const lv = Math.min(1, k / 9), fake = k > 0 && r() < (L.fake || 0), q = r(), duck = !fake && k > 0 && q < (L.duck || 0), twice = !fake && !duck && q < (L.duck || 0) + (L.twice || 0), baby = !fake && !duck && !twice && q < (L.duck || 0) + (L.twice || 0) + (L.baby || 0); k++;
    return { sleep: L.sleep * (1 - 0.3 * lv) + (r() - 0.5) * 1.8, stir: 1.05 - 0.4 * lv, look: fake ? 0 : (L.look + r() * 0.9) * (baby ? 0.8 : 1) + (duck ? 0.6 : 0), fake, duck, twice, baby };
  };
}
// Merkt, ob sich jemand während des Schauens bewegt. Die ersten Augenblicke zählen nicht, bis alle stehen und das Kamerabild nachkommt.
export class Watch {
  constructor(limit, grace) { this.limit = limit; this.grace = grace; this.t = 0; this.over = {}; this.out = new Set(); }
  step(dt, i, move) { if (this.t < this.grace || this.out.has(i)) return false; this.over[i] = move > this.limit ? (this.over[i] || 0) + dt * Math.min(2, move / this.limit) : Math.max(0, (this.over[i] || 0) - dt * 2); if (this.over[i] < 0.2) return false; this.out.add(i); return true; }
}

// ---------- Drachenboot ----------
// Ein Paddelschlag: Die Hände gehen von oben nach unten. y in Rumpflängen unter der Schulter, größer ist tiefer.
export class Stroke {
  constructor(easy = true) { this.need = easy ? 0.3 : 0.4; this.top = null; this.low = null; this.down = false; this.last = -9; }
  push(y, t) {
    if (this.top === null) { this.top = this.low = y; return false; }
    if (this.down) { this.low = Math.max(this.low, y); if (y < this.low - this.need * 0.6) { this.down = false; this.top = y; } return false; }
    this.top = Math.min(this.top, y); if (y - this.top < this.need) return false;
    this.down = true; this.low = y; if (t - this.last < 0.22) return false; this.last = t; return true;
  }
}
// Sammelt die Schläge aller Kinder. Verglichen wird nur untereinander, darum ist die Verzögerung von Kamera und Fernseher egal.
export class Crewbeat {
  constructor(n, easy = true) { this.n = n; this.win = easy ? 0.34 : 0.24; this.open = null; }
  add(i, t) { if (!this.open) this.open = { t, who: new Set() }; this.open.who.add(i); }
  // Liefert den fertigen gemeinsamen Schlag, sobald alle dabei sind oder die Zeit um ist
  take(t) { const o = this.open; if (!o || (o.who.size < this.n && t - o.t < this.win)) return null; this.open = null; return { who: [...o.who], k: o.who.size / this.n, all: o.who.size === this.n }; }
}
export const push = (k) => k * k * 3.2; // so viel schneller wird das Boot durch einen Schlag, an dem der Anteil k beteiligt war
// Strecke in Sekunden: Laternen zum Einsammeln, Felsen, Brücken, am Ende die Krake
export function river(r = Math.random, { kinds = ['lamps', 'rock', 'lamps', 'bridge'], gap = 30 } = {}, long = 620) {
  const out = []; let side = r() < 0.5 ? -1 : 1;
  for (let m = 45, k = 0; m < long; k++) { const kind = kinds[k % kinds.length]; side = r() < 0.75 ? -side : side; out.push({ kind, m, x: ['bridge', 'wave', 'quiet'].includes(kind) ? 0 : side * (kind === 'gate' ? 2 : 2.5) }); m += gap + (kind === 'bridge' ? 4 : kind === 'quiet' ? 14 : 0); }
  return out;
}
export const QUIET = 15; // so lang ist eine stille Stelle

// Sterne für die Siegerehrung: Schwellen für ein, zwei, drei Sterne
export const starsFor = (v, two, three) => (v >= three ? 3 : v >= two ? 2 : 1);
