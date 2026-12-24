// Eigene Lieder für Beat-Party. Hier stehen Tempo, Akkorde und Rhythmen, daraus rechnet tools/lieder.mjs die Dateien in assets/musik.
// Wer hier etwas ändert, muss die Dateien neu rechnen, sonst passen Musik und Symbole nicht zusammen.

// chords: Grundton und Töne je Takt. Reihen haben 16 Schritte je Takt. Zahlen sind Tonstufen im Akkord, '.' ist Pause.
// lift: Höhe der Melodie in Halbtönen, pause: der Abschnitt mit Atempause und Anlauf, danach kommt der Höhepunkt.
export const SONGS = {
  jungle: {
    title: 'Dschungel-Trommeln', bpm: 112, phrases: 7, pause: 3, swing: 0.1,
    chords: [[38, [0, 3, 7]], [36, [0, 4, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]],
    kick: 'x..x..x.x..x..x.', clap: '....x.......x...', hat: 'h.hhh.hhh.hhh.hh', tom: 'l..m..h.l.m.h.hm', cow: 'x..x..x...x.x...', bass: '0..0..3.0..0..12',
    arp: '0.2.1.2.0.2.3.2.', lead: ['5..5..4.5...3.4.', '5..5..6.5.4.....', '5..5..4.5...3.4.', '3.3.4.4.5.5.6.6.'], voice: 'marimba', lift: 24, stab: 'x..x..x.........',
  },
  neon: {
    title: 'Neon-Disco', bpm: 126, phrases: 8, pause: 4, swing: 0,
    chords: [[45, [0, 3, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'h.hhh.hhh.hhh.hh', tom: '', cow: '', bass: '0.30.03.0.30.03.',
    arp: '0.1.2.3.2.1.0.2.', lead: ['5.55..4.5.6.5...', '5.55..4.3...4...', '5.55..4.5.6.5...', '7..6..5.4.4.5...'], voice: 'saw', lift: 12, stab: 'x..x..x...x..x..',
  },
  space: {
    title: 'Weltraum-Beat', bpm: 136, phrases: 9, pause: 4, swing: 0,
    chords: [[40, [0, 3, 7]], [40, [0, 3, 7]], [36, [0, 4, 7]], [38, [0, 4, 7]]],
    kick: 'x...x...x...x.x.', clap: '....x..x....x...', hat: 'hh.hhh.hhh.hhh.h', tom: '', cow: '', bass: '.00..00..00..003',
    arp: '0.3.2.3.1.3.2.3.', lead: ['3.3.5..3..5.6...', '3.3.5..3..2.3...', '3.3.5..3..5.6...', '6.6.5.5.4.4.5...'], voice: 'square', lift: 24, stab: 'x..x....x..x....',
  },
};
export const INTRO = 2; // Takte Vorspiel
export const bars = (s) => INTRO + s.phrases * 4 + 1;
export const beat = (s) => 60 / s.bpm;

export async function loadSong(id, c) {
  const r = await fetch(`assets/musik/${id}.mp3`); if (!r.ok) throw new Error(`Lied ${id} fehlt`);
  return c.decodeAudioData(await r.arrayBuffer());
}
