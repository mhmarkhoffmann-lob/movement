// Eigene Lieder für Beat-Party. Hier stehen Tempo, Akkorde und Rhythmen, daraus rechnet tools/lieder.mjs die Dateien in assets/musik.
// Wer hier etwas ändert, muss die Dateien neu rechnen, sonst passen Musik und Symbole nicht zusammen.

// chords: Grundton und Töne je Takt. Reihen haben 16 Schritte je Takt. Zahlen sind Tonstufen im Akkord, '.' ist Pause.
// lift: Höhe der Melodie in Halbtönen, pause: der Abschnitt mit Atempause und Anlauf, danach kommt der Höhepunkt.
const ELISE = [[45, [0, 3, 7]], [45, [0, 3, 7]], [40, [0, 4, 7]], [45, [0, 3, 7]]], MITTE = [[48, [0, 4, 7]], [43, [0, 4, 7]], [45, [0, 3, 7]], [40, [0, 4, 7]]];
const D = [38, [0, 4, 7]], A = [45, [0, 4, 7]], FREUDE = [D, A, D, A, D, A, D, D], FUNKEN = [A, A, A, A, D, A, D, D];
export const SONGS = {
  s1: {
    title: 'Dschungel-Trommeln', bpm: 100, phrases: 6, pause: 3, swing: 0.1,
    chords: [[38, [0, 3, 7]], [36, [0, 4, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]],
    kick: 'x..x..x.x..x..x.', clap: '....x.......x...', hat: 'h.hhh.hhh.hhh.hh', tom: 'l..m..h.l.m.h.hm', cow: 'x..x..x...x.x...', bass: '0..0..3.0..0..12',
    arp: '0.2.1.2.0.2.3.2.', lead: ['5..5..4.5...3.4.', '5..5..6.5.4.....', '5..5..4.5...3.4.', '3.3.4.4.5.5.6.6.'], voice: 'marimba', lift: 24, stab: 'x..x..x.........',
  },
  s2: {
    title: 'Korallen-Groove', bpm: 106, phrases: 6, pause: 3, swing: 0.08,
    chords: [[41, [0, 4, 7]], [38, [0, 3, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]],
    kick: 'x..x..x...x.x...', clap: '....x.......x...', hat: 'h.h.h.h.h.h.h.hh', tom: '', cow: 'x.x..x.xx.x..x..', bass: '0..03...0..0.3..',
    arp: '0..1..2..1..2.1.', lead: ['4...5.4.3...2...', '4...5.4.6.5.4...', '4...5.4.3...2...', '3..3..4.5...4...'], voice: 'marimba', lift: 24, stab: '..x...x...x...x.',
  },
  s3: {
    title: 'Zuckerwatte-Pop', bpm: 112, phrases: 7, pause: 3, swing: 0,
    chords: [[36, [0, 4, 7]], [43, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]]],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'h.h.h.h.h.h.h.h.', tom: '', cow: '', bass: '0.0.3.0.0.0.3.0.',
    arp: '0.1.2.3.4.3.2.1.', lead: ['4.4.5.4.3.2.3...', '4.4.5.4.3.4.5...', '4.4.5.4.3.2.3...', '5.5.4.4.3.3.2...'], voice: 'bell', lift: 24, stab: '....x.......x...',
  },
  s4: { // Beethoven, Für Elise (1810), gerechnet mit tools/klassik/bauen.mjs. Hier stehen nur Tempo, Aufbau und Akkorde für die Treffer-Klänge.
    title: 'Elise-Disco', bpm: 118, phrases: 7, pause: 3, fest: true,
    chords: [...ELISE, ...ELISE, ...MITTE, ...ELISE, ...ELISE, ...MITTE, ...ELISE],
  },
  s5: {
    title: 'Nordlicht-Beat', bpm: 122, phrases: 8, pause: 4, swing: 0,
    chords: [[38, [0, 3, 7]], [34, [0, 4, 7]], [41, [0, 4, 7]], [36, [0, 4, 7]]],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..h...h...h...h.', tom: '', cow: '', bass: '.00..00..00..00.',
    arp: '0.2.4.2.1.2.3.2.', lead: ['5.....4...3...4.', '5.....6...5.....', '5.....4...3...4.', '6..5..4..3..4...'], voice: 'bell', lift: 24, stab: 'x.....x...x.....',
  },
  s6: { // Beethoven, Ode an die Freude (1824), gerechnet mit tools/klassik/bauen.mjs. Hier stehen nur Tempo, Aufbau und Akkorde für die Treffer-Klänge.
    title: 'Freude-Techno', bpm: 126, phrases: 8, pause: 4, fest: true,
    chords: [...FREUDE, ...FUNKEN, ...FREUDE, ...FUNKEN],
  },
  s7: {
    title: 'Vulkan-Rock', bpm: 130, phrases: 8, pause: 4, swing: 0,
    chords: [[40, [0, 3, 7]], [43, [0, 4, 7]], [45, [0, 4, 7]], [36, [0, 4, 7]]],
    kick: 'x.x...x.x.x...x.', clap: '....x.......x...', hat: 'h.h.h.h.h.h.h.h.', tom: '', cow: '', bass: '0.000.000.000.30',
    arp: '....3.......4...', lead: ['3.3.4.3...5.4.3.', '3.3.4.3...2.....', '3.3.4.3...5.4.3.', '6.5.4.5.4.3.2...'], voice: 'guitar', lift: 12, stab: 'x.xx..x.x.xx..x.',
  },
  s8: {
    title: 'Gewitter-Drums', bpm: 134, phrases: 8, pause: 4, swing: 0,
    chords: [[43, [0, 3, 7]], [39, [0, 4, 7]], [41, [0, 4, 7]], [38, [0, 4, 7]]],
    kick: 'x..x..x.x..x.x..', clap: '....x..x....x...', hat: 'hh.hhh.hhh.hhh.h', tom: 'l.lh..l.m.lh..hh', cow: '', bass: '0..0..0.0..0.0.3',
    arp: '0.3.2.0.3.2.0.3.', lead: ['4..5..4.3...4...', '4..5..6.5...4...', '4..5..4.3...4...', '6.6.5.5.4.4.3...'], voice: 'saw', lift: 12, stab: 'x..x..x.........',
  },
  s9: {
    title: 'Weltraum-Beat', bpm: 138, phrases: 8, pause: 4, swing: 0,
    chords: [[40, [0, 3, 7]], [40, [0, 3, 7]], [36, [0, 4, 7]], [38, [0, 4, 7]]],
    kick: 'x...x...x...x.x.', clap: '....x..x....x...', hat: 'hh.hhh.hhh.hhh.h', tom: '', cow: '', bass: '.00..00..00..003',
    arp: '0.3.2.3.1.3.2.3.', lead: ['3.3.5..3..5.6...', '3.3.5..3..2.3...', '3.3.5..3..5.6...', '6.6.5.5.4.4.5...'], voice: 'square', lift: 24, stab: 'x..x....x..x....',
  },
  s10: {
    title: 'Mega-Party', bpm: 142, phrases: 9, pause: 4, swing: 0,
    chords: [[41, [0, 3, 7]], [37, [0, 4, 7]], [44, [0, 4, 7]], [39, [0, 4, 7]]],
    kick: 'x...x...x...x..x', clap: '....x.......x...', hat: 'hhhhhhhhhhhhhhhh', tom: '', cow: '..x...x...x...x.', bass: '.0.3.0.3.0.3.033',
    arp: '0.2.3.5.3.2.0.3.', lead: ['5.5.5.4.5.6.7...', '5.5.5.4.3.4.5...', '5.5.5.4.5.6.7...', '8.7.6.5.6.5.4...'], voice: 'saw', lift: 12, stab: 'x..x..x..x..x.x.',
  },
};
export const INTRO = 2; // Takte Vorspiel
export const chord = (s, bar) => s.chords[(((bar - INTRO) % s.chords.length) + s.chords.length) % s.chords.length];
export const bars = (s) => INTRO + s.phrases * 4 + 1;
export const beat = (s) => 60 / s.bpm;

export async function loadSong(id, c) {
  const r = await fetch(`assets/musik/beat-${id.slice(1)}.mp3`); if (!r.ok) throw new Error(`Lied ${id} fehlt`);
  return c.decodeAudioData(await r.arrayBuffer());
}
