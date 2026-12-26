// Klassik als Spielmusik. Die Werke sind gemeinfrei, die modernen Fassungen rechnet tools/klassik/bauen.mjs.
export const RAND = 0.2; // Sekunden Überlappung vor und nach jeder Schleife
// sek: Länge der Schleife. ende: Das Stück hat einen richtigen Schluss und beginnt danach von vorn. laut: Lautstärke im Spiel
export const STUECKE = {
  fruehling: { werk: 'Vivaldi, Der Frühling', sek: 71.111111, laut: 0.8 },
  rossini: { werk: 'Rossini, Wilhelm Tell', sek: 66.315782 },
  donau: { werk: 'Strauss, An der schönen blauen Donau', sek: 67.500000 },
  beethoven: { werk: 'Beethoven, 5. Sinfonie', sek: 82.500000 },
  entertainer: { werk: 'Joplin, The Entertainer', sek: 78.461542 },
  sommer: { werk: 'Vivaldi, Der Sommer', sek: 63.000000 },
  walkuere: { werk: 'Wagner, Walkürenritt', sek: 72.000000 },
  turca: { werk: 'Mozart, Rondo alla Turca', sek: 87.272721 },
  napoli: { werk: 'Tschaikowsky, Neapolitanischer Tanz', sek: 76.190476 },
  grieg: { werk: 'Grieg, In der Halle des Bergkönigs', sek: 100.152812, ende: true },
  neuewelt: { werk: 'Dvořák, Aus der Neuen Welt', sek: 76.521746 },
  cancan: { werk: 'Offenbach, Cancan', sek: 66.666667 },
  zuckerfee: { werk: 'Tschaikowsky, Tanz der Zuckerfee', sek: 81.600000, laut: 0.8 },
  sterne: { werk: '„Ah, vous dirai-je, Maman“, Variation nach Mozarts Art', sek: 83.076916, laut: 0.8 },
  forelle: { werk: 'Schubert, Die Forelle', sek: 73.846145, laut: 0.8 },
};
// Welches Stück zu welcher Musik im Spiel gehört. Ohne Eintrag bleibt die elektronische Musik:
// Bei Ballon-Platzen (klein1 bis klein3) spielen die Kinder selbst ein Lied, Beat-Party bringt eigene mit.
const ZU = {
  menu: 'fruehling', run: 'rossini', bowling: 'donau', boxing: 'beethoven', gulls: 'entertainer', glide: 'sommer', sky: 'walkuere', klotz: 'turca',
  farbalarm: 'napoli', lab: 'grieg', jungle: 'neuewelt', staffel: 'cancan', klein4: 'sterne', klein5: 'forelle', klein6: 'zuckerfee',
};
// Aus "run7" wird Rossini, sieben Level schnell: Jedes Level läuft ein wenig schneller als das davor.
export function stueck(name = '') {
  if (ZU[name]) return { id: ZU[name], tempo: 1 };
  const m = /^([a-z]+)-?(\d+)$/.exec(name); return m && ZU[m[1]] ? { id: ZU[m[1]], tempo: 1 + Math.min(0.2, (m[2] - 1) * 0.006) } : null;
}
export const laden = async (id, c) => { const r = await fetch(`assets/musik/klassik-${id}.mp3`); if (!r.ok) throw new Error(`Stück ${id} fehlt`); return c.decodeAudioData(await r.arrayBuffer()); };
