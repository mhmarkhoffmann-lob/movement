// Angriffe der Monster, ohne three.js und damit prüfbar
export const PENG = 30, HEAL = 3; // Punktabzug bei einem Treffer, so oft ausweichen bringt ein Herz zurück
const speedup = (lv) => Math.max(0.55, 0.92 ** (lv - 1));
// Pause bis zum nächsten Angriff und Vorwarnzeit in Sekunden. every: Gemüt des Monsters, slip: Zufall von 0 bis 1
export const pause = (every, lv, easy, count, slip = 0.5) => every * 0.42 * (easy ? 1.15 : 0.85) * (count === 2 ? 0.85 : 1) * speedup(lv) * (0.75 + slip * 0.5);
export const warning = (lv, easy) => Math.max(easy ? 1.05 : 0.9, (easy ? 1.5 : 1.15) * speedup(lv));
export const dizziness = (lv) => Math.max(1.5, 2.2 * speedup(lv));
// So oft folgt sofort ein zweiter Angriff
export const twice = (lv) => Math.min(0.5, 0.17 + lv * 0.08);
// Holt das Monster aus, prallen Schläge ab. Was das Kind noch vor der Warnung geschlagen hat, zählt.
export const blocks = (since, lag) => since > 0.35 + lag;
