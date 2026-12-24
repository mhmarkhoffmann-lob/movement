// Regeln für Blitzgleiter ohne Grafik: Reihenfolge der Tore, Zeiten, Steuerung und Punkte.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ROUND = 60, FINAL = 15; // Sekunden je Runde, davon der Endspurt mit doppelten Punkten
export const CRASH = 20; // Minuspunkte beim Zusammenstoß
export const DIRS = ['left', 'right', 'up', 'down'];
// Zehn Strecken. goal: Punkte zum Freischalten der nächsten (ein Stern), zwei und drei Sterne kosten das 1,5- und 2-fache.
// Die übrigen Werte sind Wahrscheinlichkeiten für die Besonderheiten:
// slalom: links und rechts im Wechsel, pair: zwei Tore dicht hintereinander in dieselbe Richtung, triple: drei schnelle Tore,
// trail: Sterne führen in die Öffnung, blink: die Öffnung verschwindet wieder, spin: das Tor dreht sich, flip: es springt um (erst gelb, dann grün)
export const STAGES = [
  { goal: 800, new: ['side', 'Vier Richtungen kennenlernen'] },
  { goal: 1200, slalom: 0.35, new: ['side', 'Neu: Slalom, links und rechts im Wechsel'] },
  { goal: 1350, pair: 0.4, new: ['side', 'Neu: Doppeltore, bleib in der Haltung'] },
  { goal: 1600, trail: 1, slalom: 0.2, new: ['steer', 'Neu: Sterne zeigen dir den Weg'] },
  { goal: 1700, blink: 0.6, new: ['up', 'Neu: Tore blinken nur kurz auf. Merk dir die Seite!'] },
  { goal: 1800, spin: 0.7, pair: 0.25, new: ['side', 'Neu: Die Tore drehen sich'] },
  { goal: 1900, flip: 0.45, slalom: 0.1, new: ['side', 'Neu: Gelb ist geschummelt, warte auf Grün!'] },
  { goal: 2000, slalom: 0.2, pair: 0.2, new: ['side', 'Neu: Im Schneesturm siehst du die Tore spät'] },
  { goal: 2200, triple: 0.35, trail: 1, new: ['up', 'Neu: Dreierserien, Schlag auf Schlag'] },
  { goal: 2400, slalom: 0.12, pair: 0.13, triple: 0.15, blink: 0.25, spin: 0.35, flip: 0.25, new: ['smash', 'Alles auf einmal!'] },
];
export const stars = (n, points) => [1, 1.5, 2].filter((k) => points >= STAGES[n - 1].goal * k).length;
// Offen ist die erste Strecke und jede, deren Vorgängerin mindestens einen Stern hat
export const opened = (n, got) => n === 1 || (got[n - 1] || 0) > 0;
export const FLIP = 0.55, BLINK = 0.8; // Sekunden: so lange zeigt ein Tor die falsche Seite, so lange leuchtet ein Blinktor
const tall = (d) => d === 'up' || d === 'down';

// So lange vor dem Durchflug zeigt ein Tor seine Öffnung. Die Verzögerung von Kamera und Bild kommt obendrauf.
export function lead(level, easy, delay = 0) { return Math.max(easy ? 1 : 0.82, (easy ? 1.6 : 1.3) * 0.94 ** (level - 1)) + delay; }
// Abstand zum nächsten Tor. Nach Hüpfen und Ducken braucht der Körper etwas länger.
export function gap(level, easy, a, b) { return Math.max(tall(a) || tall(b) ? (easy ? 1.35 : 1.15) : (easy ? 1.05 : 0.85), (easy ? 2.1 : 1.75) * 0.93 ** (level - 1)); }

// Endlose Folge von Toren mit den Besonderheiten der Strecke. Dieselbe Richtung kommt höchstens zweimal nacheinander.
// Nach next() steht in this.now, was das Tor besonders macht, und space() liefert den Abstand zum folgenden.
export class Course {
  constructor(rand, stage = {}) { this.r = rand; this.stage = stage; this.last = []; this.queue = DIRS.map((d) => ({ d })); this.n = 0; this.now = {}; }
  fill() {
    const S = this.stage, was = this.last.at(-1), side = () => (was === 'left' ? 'right' : was === 'right' ? 'left' : this.r() < 0.5 ? 'left' : 'right'), turn = (d) => (d === 'left' ? 'right' : 'left');
    let q = this.r();
    if ((q -= S.slalom || 0) < 0) { const a = side(), b = turn(a); this.queue.push(...[a, b, a, b].map((d) => ({ d }))); }
    else if ((q -= S.pair || 0) < 0) { let d; do d = DIRS[Math.floor(this.r() * 4)]; while (d === was); this.queue.push({ d, close: 'pair' }, { d }); }
    else if ((q -= S.triple || 0) < 0) { const a = side(); this.queue.push({ d: a, close: 'triple' }, { d: this.r() < 0.5 ? 'up' : 'down', close: 'triple' }, { d: turn(a) }); }
    else { let d; do d = DIRS[Math.floor(this.r() * 4)]; while (this.last.length > 1 && this.last.every((x) => x === d)); this.queue.push({ d }); }
  }
  next() {
    if (!this.queue.length) this.fill();
    const S = this.stage, before = this.now.close, now = (this.now = this.queue.shift()), free = this.n >= 2 && !before;
    this.last = [...this.last.slice(-1), now.d]; this.n++;
    now.spin = this.r() < (S.spin || 0); now.blink = free && this.r() < (S.blink || 0);
    now.flip = free && !now.blink && this.r() < (S.flip || 0) ? DIRS.filter((d) => d !== now.d)[Math.floor(this.r() * 3)] : '';
    if (!this.queue.length) this.fill();
    return now.d;
  }
  space(level, easy) {
    const g = gap(level, easy, this.now.d, this.queue[0].d);
    return this.now.close === 'pair' ? 0.6 : this.now.close === 'triple' ? Math.max(easy ? 1 : 0.8, g * 0.75) : g;
  }
}

// Verzögerung, mit der gerechnet wird. Kabelloses Spiegeln gibt einen Startwert, die gemessenen Reaktionen passen ihn an.
// Kinder brauchen vom Signal bis zur Bewegung ungefähr 0,65 Sekunden. Was darüber liegt, geht auf Kamera und Bild.
export const HUMAN = 0.65;
export function measure(times, lag) {
  if (times.length < 4) return lag;
  const s = [...times].sort((a, b) => a - b), mid = s[Math.floor(s.length / 2)];
  return clamp(mid - HUMAN, lag * 0.5, 0.6);
}

// Übersetzt den Körper in Lenken: Lehnen oder Seitschritt gibt x von -1 bis 1, Hüpfen oder Arme hoch steigt, Ducken taucht ab.
export class Steer {
  constructor() { this.x = 0; this.y = 0; this.upT = 0; this.arms = true; this.downT = 0; }
  read(m, dt, jumped) {
    const lean = (m.offset || 0) * 1.5 + clamp(m.tilt || 0, -0.6, 0.6) * 1.9, a = Math.abs(lean);
    this.x = a < 0.22 ? 0 : Math.sign(lean) * clamp((a - 0.22) / 0.38, 0, 1);
    // Arme hoch zählt einmal je Heben, damit niemand dauerhaft oben fliegt
    const high = Math.min(m.hand.l.rel.y, m.hand.r.rel.y) < -0.45 && Math.max(m.hand.l.rel.y, m.hand.r.rel.y) < -0.2;
    this.upT = Math.max(0, this.upT - dt);
    if (jumped || (high && this.arms)) this.upT = 0.75;
    if (high) this.arms = false; else if (Math.min(m.hand.l.rel.y, m.hand.r.rel.y) > -0.2) this.arms = true;
    this.downT = m.duck ? this.downT + dt : 0;
    const down = m.duck && this.downT < 1.5;
    if (down && !jumped) this.upT = Math.min(this.upT, 0.1);
    this.y = down ? -1 : this.upT > 0 ? 1 : 0;
    return this;
  }
  // Richtung, die der Körper gerade meldet. Bei zweien gilt die gewünschte.
  dir(want) { return this.ok(want) ? want : DIRS.find((d) => this.ok(d)) || ''; }
  ok(dir) { return dir === 'left' ? this.x < -0.45 : dir === 'right' ? this.x > 0.45 : dir === 'up' ? this.y > 0 : this.y < 0; }
}

// Punkte für ein Tor: 50, dazu bis zu 50 für eine schnelle Reaktion. react: Sekunden seit dem Öffnen ohne Verzögerung.
export function points(react, open) {
  if (react === null) return { pts: 50, word: 'Gut' };
  const k = clamp(1 - (react - 0.3) / Math.max(0.4, open - 0.35), 0, 1);
  return { pts: 50 + Math.round(k * 5) * 10, word: k > 0.72 ? 'Blitz!' : k > 0.3 ? 'Super!' : 'Knapp!' };
}

// Extras in den Leuchtkugeln. Zuerst kommt der Turbo allein, danach immer zwei zur Wahl: ein Angriff und etwas für sich selbst.
// Allein gibt es keinen Farbklecks, denn dem Rivalen ist seine Sicht egal.
export const GUARD = 15, TWICE = 8, STEAL = 30, HIT = 50; // Sekunden Schild und Doppelt, geklaute Punkte, Punkte für einen Treffer
export function offer(n, two, guard = false) {
  if (!n) return ['turbo'];
  const own = ['shield', 'twice', 'turbo'][(n - 1) % 3];
  return [two && n % 2 === 0 ? 'splat' : 'zap', own === 'shield' && guard ? 'turbo' : own];
}

// Leuchtkugel: Sie schwebt links oder rechts neben dem Kind. Nur eine Hand, die von außen hineinfährt, trifft.
// Maße wie bei motion.js in Rumpflängen, von der Schultermitte aus.
export class Orb {
  constructor(side, level, easy, kind = 'turbo') { this.kind = kind; this.side = side; this.level = level; this.size = (easy ? 0.5 : 0.4) - Math.min(0.1, (level - 1) * 0.015); this.t = 0; this.out = { l: false, r: false }; this.pos(); }
  // Ab Level 3 wandert sie auf und ab
  pos() { this.x = this.side * 1.05; this.y = -0.3 + (this.level > 2 ? Math.sin(this.t * 3.2) * 0.32 : 0); }
  hit(m, dt) {
    this.t += dt; this.pos();
    for (const s of ['l', 'r']) { const h = m.hand[s].rel, d = Math.hypot(h.x - this.x, h.y - this.y); if (d > this.size * 1.15) this.out[s] = true; else if (d < this.size && this.out[s]) return s; }
    return '';
  }
}

// Merkt sich je Tor die letzte klare Bewegung. Wer früh reagiert, darf sich danach wieder aufrichten. Eine richtige Antwort
// kippt nur, wenn das Kind die falsche Richtung länger hält. So schaden Abfedern und Zurückpendeln nicht.
export class Answer {
  constructor(dir) { this.dir = dir; this.now = ''; this.wrong = 0; }
  get ok() { return this.now === this.dir; }
  read(steer, dt) {
    const d = steer.dir(this.dir); if (!d) { this.wrong = 0; return this.ok; }
    if (this.ok && d !== this.dir) { this.wrong += dt; if (this.wrong > 0.4) this.now = d; } else { this.now = d; this.wrong = 0; }
    return this.ok;
  }
}
