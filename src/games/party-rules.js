// Regeln der Spiele für mehrere, ohne Bild und Ton. Geprüft in tests/party.test.mjs.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const shuffle = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ---------- Farbalarm: Jeder wird gleich oft gerufen, nie zweimal hintereinander ----------
// kind: solo (Farbe), riddle (Rätsel zum Tier), duo (zwei Farben), fake (Farbe, die keiner hat), all (alle)
export function alarms(n, r = Math.random) {
  const out = []; let last = -1;
  const lap = (kinds) => { let o = shuffle(range(n), r); if (o[0] === last) o.push(o.shift()); o.forEach((i, k) => out.push({ kind: kinds[k % kinds.length], who: [i] })); last = o.at(-1); };
  const fake = () => out.push({ kind: 'fake', who: [] });
  // Zwei zugleich: Am Ende war jeder gleich oft dabei
  const pairs = () => { const o = shuffle(range(n), r); if (n === 2) { out.push({ kind: 'duo', who: [0, 1] }); return; } for (let k = 0; k < n; k += n === 4 ? 2 : 1) out.push({ kind: 'duo', who: [o[k], o[(k + 1) % n]].sort() }); };
  lap(['solo']); if (n < 4) lap(['solo']); lap(['riddle', 'solo']); fake(); pairs(); lap(['solo', 'riddle']); fake(); lap(['solo']); out.push({ kind: 'all', who: range(n) });
  return out;
}
export const limit = (k, of, easy) => (easy ? 5.2 : 4.2) - (easy ? 1.4 : 1.5) * clamp(k / of, 0, 1); // Sekunden, bis der Alarm verfällt
// Volle Punkte bis 1,1 Sekunden, danach je Zehntel weniger, mindestens 30
export const speedPoints = (sec) => Math.round(clamp(100 - (sec - 1.1) * 28, 30, 100) / 5) * 5;

// ---------- Staffel ----------
export const LEGS = 6, LEG = 58; // sechs Abschnitte, jedes Kind läuft drei
export const changePoints = (sec) => Math.round(clamp(100 - sec * 14, 10, 100) / 5) * 5;
// Ein Team: Wer vorne steht und rennt, bringt die Figur voran. Am Ende des Abschnitts muss der andere nach vorne.
export class Team {
  constructor(slots) { this.slots = slots; this.leg = 0; this.on = 0; this.d = 0; this.v = 0; this.state = 'start'; this.wait = 0; this.done = 0; this.boost = 0; this.points = 0; this.best = 99; }
  get runner() { return this.slots[this.on]; }
  get mate() { return this.slots[1 - this.on]; }
  // near: vorne ja oder nein je Platz, effort: Lauftempo 0..1 je Platz. Liefert Ereignisse.
  step(dt, t, front, effort) {
    if (this.done) { this.v *= Math.exp(-dt * 1.5); this.d += this.v * dt; return null; }
    const mate = front(this.mate), mine = front(this.runner); this.boost = Math.max(0, this.boost - dt);
    if (this.state === 'start') { this.wait += dt; if (mine && !mate) { this.state = 'run'; this.wait = 0; return { type: 'go' }; } return null; }
    if (this.state === 'change') {
      this.wait += dt; this.v += (0 - this.v) * (1 - Math.exp(-5 * dt)); this.d = Math.min((this.leg + 1) * LEG, this.d + this.v * dt);
      // Der Neue ist vorne, der Alte zurück (oder verdeckt)
      if (mate && !mine) { this.on = 1 - this.on; this.leg++; this.d = Math.max(this.d, this.leg * LEG); this.state = 'run'; this.boost = 1.6; const sec = this.wait, pts = changePoints(sec); this.points += pts; this.best = Math.min(this.best, sec); this.wait = 0; return { type: 'changed', sec, pts }; }
      return null;
    }
    // Zurückgelaufen, bevor der Abschnitt fertig ist: Die Figur bleibt fast stehen
    const want = (mine ? 1.6 + 7.4 * effort(this.runner) : 0.4) + (this.boost > 0 ? 3 : 0); this.v += (want - this.v) * (1 - Math.exp(-(want > this.v ? 3 : 4) * dt)); this.d += this.v * dt;
    if (this.d >= (this.leg + 1) * LEG - 6) { if (this.leg === LEGS - 1) { if (this.d >= LEGS * LEG) { this.done = t; return { type: 'finish' }; } return null; } this.state = 'change'; this.wait = 0; return { type: 'change' }; }
    return null;
  }
}

// ---------- Monster-Stopp ----------
export const STILL = { easy: 1.05, hard: 0.75 }; // mehr Bewegung als das (Rumpflängen je Sekunde) sieht das Monster
export function naps(r = Math.random) { // Schlafphasen: Länge, wie lange das Monster schaut, ob es nur blinzelt
  let k = 0; return () => { const lv = Math.min(1, k / 9), fake = k > 1 && r() < 0.28; k++; return { sleep: 4.4 - 1.8 * lv + r() * 1.8 - 0.9, stir: 1.05 - 0.4 * lv, look: fake ? 0 : 2 + r() * 1.1, fake }; };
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
export function river(r = Math.random) {
  const out = []; let side = r() < 0.5 ? -1 : 1;
  for (let m = 45, k = 0; m < 560; k++) { const kind = k % 4 === 3 ? 'bridge' : k % 4 === 1 ? 'rock' : 'lamps'; side = r() < 0.75 ? -side : side; out.push({ kind, m, x: kind === 'bridge' ? 0 : side * 2.5 }); m += kind === 'bridge' ? 34 : 30; }
  return out;
}

// Sterne für die Siegerehrung: Schwellen für ein, zwei, drei Sterne
export const starsFor = (v, two, three) => (v >= three ? 3 : v >= two ? 2 : 1);
