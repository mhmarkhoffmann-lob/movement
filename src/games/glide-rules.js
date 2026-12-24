// Regeln für Blitzgleiter ohne Grafik: Reihenfolge der Tore, Zeiten, Steuerung und Punkte.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ROUND = 60, FINAL = 15; // Sekunden je Runde, davon der Endspurt mit doppelten Punkten
export const CRASH = 20; // Minuspunkte beim Zusammenstoß
export const DIRS = ['left', 'right', 'up', 'down'];
const tall = (d) => d === 'up' || d === 'down';

// So lange vor dem Durchflug zeigt ein Tor seine Öffnung. Die Verzögerung von Kamera und Bild kommt obendrauf.
export function lead(level, easy, delay = 0) { return Math.max(easy ? 1 : 0.82, (easy ? 1.6 : 1.3) * 0.94 ** (level - 1)) + delay; }
// Abstand zum nächsten Tor. Nach Hüpfen und Ducken braucht der Körper etwas länger.
export function gap(level, easy, a, b) { return Math.max(tall(a) || tall(b) ? (easy ? 1.35 : 1.15) : (easy ? 1.05 : 0.85), (easy ? 2.1 : 1.75) * 0.93 ** (level - 1)); }

// Endlose Folge von Toren. Dieselbe Richtung kommt höchstens zweimal nacheinander, ab Level 2 gibt es Slaloms.
export class Course {
  constructor(rand) { this.r = rand; this.last = []; this.queue = ['left', 'right', 'up', 'down']; this.n = 0; }
  next(level) {
    if (!this.queue.length) {
      if (level >= 2 && this.r() < Math.min(0.3, 0.1 + level * 0.03)) { const a = this.last.at(-1) === 'left' ? 'right' : this.last.at(-1) === 'right' || this.r() < 0.5 ? 'left' : 'right', b = a === 'left' ? 'right' : 'left'; this.queue.push(...[a, b, a, b].slice(0, level >= 4 ? 4 : 3)); }
      else { let d; do d = DIRS[Math.floor(this.r() * 4)]; while (this.last.length > 1 && this.last.every((q) => q === d)); this.queue.push(d); }
    }
    const d = this.queue.shift(); this.last = [...this.last.slice(-1), d]; this.n++;
    return d;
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
