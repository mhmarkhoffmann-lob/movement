// Level: Wer genug Punkte sammelt, steigt auf. Jedes Level braucht mehr Punkte als das davor, nach oben ist es offen.
// first: Punkte bis Level 2, more: so viel mehr kostet jeder weitere Aufstieg.
const STEPS = { run: [500, 200], gulls: [400, 350], boxing: [500, 350], bowling: [10, 5] };

// So viele Punkte braucht man insgesamt für Level n
export function pointsFor(id, n) { const [first, more] = STEPS[id], k = n - 1; return k * first + more * k * (k - 1) / 2; }

export class Level {
  constructor(app, i, id) { this.app = app; this.i = i; this.id = id; this.n = 1; }
  // Liefert true, wenn gerade ein Level geschafft wurde. Minuspunkte nehmen ein Level nie wieder weg.
  update(points) {
    const before = this.n; while (points >= pointsFor(this.id, this.n + 1)) this.n++;
    const a = pointsFor(this.id, this.n), b = pointsFor(this.id, this.n + 1);
    this.app.ui.level(this.i, this.n, Math.max(0, Math.min(1, (points - a) / (b - a))));
    if (this.n === before) return false;
    this.app.ui.levelUp(this.i, this.n); this.app.sound.play('level'); this.app.sound.say(`Level ${this.n}!`);
    return true;
  }
}
// Spielen zwei gegen dieselben Ziele, gilt die Mitte aus beiden Leveln
export const shared = (levels) => Math.round(levels.reduce((s, l) => s + l.n, 0) / levels.length);
