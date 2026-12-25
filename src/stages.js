// Level zum Freispielen, für jedes Spiel gleich: Auswahl mit Schlössern und Sternen, Ziele, gespeicherter Fortschritt.
//
// So bekommt ein Spiel zehn Level:
//   const STAGES = [{ name: 'Kristallhöhle', goal: 800, new: ['side', 'Neu: Slalom'] }, …];
//   class Spiel { constructor(app, id) { this.n = stageOf(id); … new Goal(app, i, 'spiel', this.n, STAGES[this.n - 1].goal) … }
//                 result() { const r = outcome(this.app, 'spiel', this.n, STAGES.length, bester); return { title: r.title, say: r.say, next: r.next, rows: [{ …, stars }] }; } }
//   unlockable(Spiel, STAGES);
// Bilder der Auswahl: assets/<id>-1.jpg bis <id>-10.jpg, quadratisch, etwa 520 Pixel. Ein anderer Name geht mit img je Level.
// Gespeichert wird unter <id>.stars, zum Beispiel { 1: 3, 2: 1 }. Die Einstellung "Alle offen" (app.set.open) hebt die Schlösser auf.
import { Level } from './levels.js';

const WORDS = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'], word = (n) => WORDS[n] || String(n);
export const STEPS = [1, 1.5, 2]; // Ein Stern beim Ziel, zwei beim 1,5-Fachen, drei beim Doppelten

export const stageOf = (id) => Math.max(1, +String(id || 's1').slice(1) || 1); // 's3' ist Level 3
export const starsFor = (goal, points, steps = STEPS) => steps.filter((k) => points >= goal * k).length;
// Offen ist Level 1 und jedes, dessen Vorgänger mindestens einen Stern hat
export const opened = (n, got) => n === 1 || (got[n - 1] || 0) > 0;

// Kacheln, Titel und Hinweise für die Levelauswahl
export function unlockable(Game, list, { ask = 'Welches Level?', hints } = {}) {
  const id = Game.id, how = Game.how, big = word(list.length);
  return Object.assign(Game, {
    stages: true, ask, note: `${big[0].toUpperCase()}${big.slice(1)} Level`, variants: list.map((s, k) => ({ id: `s${k + 1}`, title: `Level ${k + 1}: ${s.name}` })),
    tiles(app) {
      const got = app.store.get(`${id}.stars`, {});
      return list.map((s, k) => { const n = k + 1, open = !!app.set.open || opened(n, got); return { id: `s${n}`, img: s.img || `${id}-${n}`, n, title: s.name, locked: !open, stars: open ? got[n] || 0 : null, note: open ? '' : `Erst Level ${k} schaffen` }; });
    },
    // Level 1 erklärt die Bedienung, jedes weitere nur, was neu ist
    hints: hints || ((v) => { const s = list[stageOf(v) - 1]; return stageOf(v) === 1 || !s.new ? how : [s.new]; }),
  });
}

// Wie Level, aber mit festem Level und einem Punkteziel. Der Balken läuft bis zum nächsten Stern, erreichte Sterne bleiben.
export class Goal extends Level {
  constructor(app, i, id, n, goal, steps = STEPS) { super(app, i, id); this.first = this.n = n; this.goal = goal; this.steps = steps; this.stars = 0; }
  get base() { return 0; }
  missing(points) { return Math.max(0, this.goal - points); }
  // Liefert true, wenn gerade ein Stern dazukam
  update(points) {
    const was = this.stars, at = [0, ...this.steps.map((k) => k * this.goal)]; this.stars = Math.max(was, starsFor(this.goal, points, this.steps));
    const s = this.stars, k = s >= this.steps.length ? 1 : (points - at[s]) / (at[s + 1] - at[s]);
    this.app.ui.level(this.i, this.n, Math.max(0, Math.min(1, k)), s); this.app.ui.hearts(this.i, this.hearts, this.max);
    if (s === was) return false;
    const S = this.app.sound; this.app.ui.star(this.i, s); S.play('level'); S.play('cheer'); S.play('star', s); if (!was) { this.hearts = this.max; S.say('Geschafft!'); }
    return true;
  }
}

// Am Ende der Runde: merkt sich die Sterne und sagt, wie es weitergeht. best: Sterne des besten Kindes, zu zweit genügt es, wenn eines das Ziel schafft.
export function outcome(app, id, n, total, best) {
  const got = app.store.get(`${id}.stars`, {}), fresh = best > 0 && !got[n]; if (best > (got[n] || 0)) { got[n] = best; app.store.set(`${id}.stars`, got); }
  const next = n < total && (best > 0 || got[n] || app.set.open) ? { id: `s${n + 1}`, text: `${fresh ? 'Neu' : 'Weiter'}: Level ${n + 1}` } : null;
  return { next, fresh, title: !best ? 'Fast geschafft!' : n === total ? `Alle ${word(total)} geschafft!` : `Level ${n} geschafft!`, say: best ? 'Geschafft!' : 'Zeit um!' };
}
export const missingText = (level, points) => (level.stars ? '' : `Noch ${level.missing(points)} Punkte bis zum Ziel. `);
