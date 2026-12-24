// Eigene Lieder für Beat-Party. Hier stehen Tempo, Akkorde und Rhythmen, daraus rechnet tools/lieder.mjs die Dateien in assets/musik.
// Wer hier etwas ändert, muss die Dateien neu rechnen, sonst passen Musik und Symbole nicht zusammen.

// chords: Grundton und Töne je Takt. Reihen haben 16 Schritte je Takt. Zahlen sind Tonstufen im Akkord, '.' ist Pause.
export const SONGS = {
  jungle: {
    title: 'Dschungel-Trommeln', bpm: 100, phrases: 6, swing: 0.12,
    chords: [[38, [0, 3, 7]], [36, [0, 4, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]],
    kick: 'x..x..x.x..x..x.', clap: '....x.......x...', hat: '..h...h...h...hh', tom: 'l..m..h.l.m.h.hm', bass: '0..0..2.0..0..1.',
    arp: '0.2.1.2.0.2.3.2.', lead: ['5...4.2.3...2...', '2...4.5.4.......', '5...4.2.3.2.0...', '2.3.4...4.......'], voice: 'marimba',
  },
  neon: {
    title: 'Neon-Disco', bpm: 116, phrases: 7, swing: 0,
    chords: [[45, [0, 3, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..h...h...h...h.', tom: '', bass: '..0.0.3...0.0.3.',
    arp: '0.1.2.3.2.1.0.2.', lead: ['5..5..4.3...2...', '3..3..4.5.......', '5..5..6.5...3...', '4..4..3.2...3...'], voice: 'saw', stab: '..x..x....x..x..',
  },
  space: {
    title: 'Weltraum-Beat', bpm: 128, phrases: 8, swing: 0,
    chords: [[40, [0, 3, 7]], [40, [0, 3, 7]], [36, [0, 4, 7]], [38, [0, 4, 7]]],
    kick: 'x..x..x...x..x..', clap: '....x.......x..x', hat: 'h.h.h.hhh.h.h.hh', tom: '', bass: '0..0..0.0.0..1.2',
    arp: '0.3.2.3.1.3.2.3.', lead: ['3.3.5...4.3.2...', '3.3.5...6.5.3...', '3.3.5...4.3.2...', '4...5...6...5...'], voice: 'square', stab: 'x.....x.........',
  },
};
export const INTRO = 2; // Takte Vorspiel
export const bars = (s) => INTRO + s.phrases * 4 + 1;
export const beat = (s) => 60 / s.bpm;

export async function loadSong(id, c) {
  const r = await fetch(`assets/musik/${id}.mp3`); if (!r.ok) throw new Error(`Lied ${id} fehlt`);
  return c.decodeAudioData(await r.arrayBuffer());
}
