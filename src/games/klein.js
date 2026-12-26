// Spiele für Kinder von 3 bis 5: eine Bewegung je Spiel, keine Punkte, kein Verlieren, keine Schrift im Spiel. Im Menü hinter einer Kachel.
import BalloonGame from './ballons.js';
import WindowGame from './fenster.js';

export const TINY = { id: 'kleine', title: 'Für Kleine', note: 'Zwei Spiele ab 3 Jahren', variants: true, ask: 'Welches Spiel für die Kleinen?', games: [BalloonGame, WindowGame] };
