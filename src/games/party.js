// Spiele für zwei bis vier Personen. Im Hauptmenü stehen sie hinter einer gemeinsamen Kachel.
import FarbalarmGame from './farbalarm.js';
import RelayGame from './staffel.js';
import FreezeGame from './monsterstopp.js';
import DragonGame from './drachenboot.js';

export const PARTY = { id: 'party', title: 'Zu viert', note: 'Vier Spiele für alle', variants: true, ask: 'Welches Spiel für alle?', games: [FarbalarmGame, RelayGame, FreezeGame, DragonGame] };
