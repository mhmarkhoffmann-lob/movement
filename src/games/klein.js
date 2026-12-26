// Spiele für Kinder von 3 bis 5: eine Bewegung je Spiel, kein Verlieren, keine Schrift im Spiel. Punkte gibt es nur bei Pfützen-Platschen. Im Menü hinter einer Kachel.
import BalloonGame from './ballons.js';
import PuddleGame from './pfuetzen.js';
import WindowGame from './fenster.js';

export const TINY = { id: 'kleine', title: 'Für Kleine', note: 'Drei Spiele ab 3 Jahren', variants: true, ask: 'Welches Spiel für die Kleinen?', games: [BalloonGame, WindowGame, PuddleGame] };
