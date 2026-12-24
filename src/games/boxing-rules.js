// Angriffe der Monster, ohne three.js und damit prüfbar
export const PENG = 30, HEAL = 3; // Punktabzug bei einem Treffer, so oft ausweichen bringt ein Herz zurück
const speedup = (lv) => Math.max(0.55, 0.92 ** (lv - 1));
// wild: Monster greifen in Serien an, täuschen an und springen dauernd umher. Sonst gilt die ruhigere Fassung für kleinere Kinder.
// Pause bis zur nächsten Serie und Vorwarnzeit in Sekunden. every: Gemüt des Monsters, slip: Zufall von 0 bis 1
export const pause = (every, lv, easy, count, slip = 0.5, wild = true) => every * (wild ? 0.21 : 0.42) * (easy ? 1.15 : 0.85) * (count === 2 ? 0.85 : 1) * speedup(lv) * (0.75 + slip * 0.5);
// follow: weiterer Schlag einer Serie, der kommt schneller
export const warning = (lv, easy, wild = true, follow = false) => wild ? Math.max(easy ? 0.85 : 0.7, (easy ? 1.15 : 0.95) * speedup(lv) * (follow ? 0.85 : 1)) : Math.max(easy ? 1.05 : 0.9, (easy ? 1.5 : 1.15) * speedup(lv));
export const dizziness = (lv, wild = true) => wild ? Math.max(0.9, 1.1 * speedup(lv)) : Math.max(1.5, 2.2 * speedup(lv));
// Schläge in einer Serie: wild 1 bis 3, ab Level 3 bis 4, sonst 1 oder 2
export const series = (lv, wild, slip) => wild ? 1 + Math.floor(slip * (lv >= 3 ? 4 : 3)) : slip < Math.min(0.5, 0.17 + lv * 0.08) ? 2 : 1;
// Holt das Monster aus, prallen Schläge ab. Was das Kind noch vor der Warnung geschlagen hat, zählt.
export const blocks = (since, lag) => since > 0.35 + lag;
