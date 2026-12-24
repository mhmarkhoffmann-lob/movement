// Level: Wer genug Punkte sammelt, steigt auf. Jedes Level braucht mehr Punkte als das davor, nach oben ist es offen.
// first: Punkte bis Level 2, more: so viel mehr kostet jeder weitere Aufstieg.
const STEPS = { run: [500, 200], gulls: [300, 250], boxing: [600, 450], bowling: [20, 12], glide: [500, 250], beat: [400, 350] };

// So viele Punkte braucht man insgesamt für Level n
export function pointsFor(id, n) { const [first, more] = STEPS[id], k = n - 1; return k * first + more * k * (k - 1) / 2; }

// Leben gibt es nur, wo etwas weh tut. Möwenjagd und Bowling enden durch Zeit und Runden.
const HEARTS = ['run', 'boxing', 'glide'];

export class Level {
  // app.start: Ein neuer Versuch beginnt im erreichten Level, mit den Punkten vom Anfang dieses Levels
  constructor(app, i, id) {
    this.app = app; this.i = i; this.id = id; this.first = this.n = app.start?.[i]?.n || 1; this.tries = app.start?.[i]?.tries || 1;
    this.max = HEARTS.includes(id) ? app.set.lives : 0; this.hearts = this.max; // 0: ohne Leben
  }
  get base() { return pointsFor(this.id, this.n); }
  get gained() { return this.n - this.first; } // Aufstiege in dieser Runde
  missing(points) { return pointsFor(this.id, this.n + 1) - points; }
  // Liefert true, wenn gerade ein Level geschafft wurde. Minuspunkte nehmen ein Level nie wieder weg.
  update(points) {
    const before = this.n; while (points >= pointsFor(this.id, this.n + 1)) this.n++;
    this.app.ui.level(this.i, this.n, Math.max(0, Math.min(1, (points - this.base) / (pointsFor(this.id, this.n + 1) - this.base))));
    this.app.ui.hearts(this.i, this.hearts, this.max);
    if (this.n === before) return false;
    this.hearts = this.max; this.app.ui.levelUp(this.i, this.n); this.app.sound.play('level'); this.app.sound.play('cheer'); this.app.sound.heat = Math.max(this.app.sound.heat || 0, Math.min(1, (this.n - 1) / 4)); this.app.sound.say(`Level ${this.n}!`);
    return true;
  }
  // Ein Herz weniger. Liefert true, wenn keins mehr da ist: Dann beginnt das Level neu.
  lose() {
    if (!this.max || --this.hearts > 0) return false;
    this.hearts = 0; this.tries++; this.app.ui.retry(this.i, this.n, this.tries); this.app.sound.play('retry'); this.app.sound.say(`Nochmal Level ${this.n}!`);
    return true;
  }
  // Ein Herz zurück. Liefert true, wenn eins gefehlt hat.
  heal() { if (this.hearts >= this.max) return false; this.hearts++; return true; }
  refill() { this.hearts = this.max; }
}
// Spielen zwei gegen dieselben Ziele, gilt die Mitte aus beiden Leveln
export const shared = (levels) => Math.round(levels.reduce((s, l) => s + l.n, 0) / levels.length);
