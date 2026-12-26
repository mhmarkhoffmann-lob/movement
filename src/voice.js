// Ansagen als fertige Sprachaufnahmen in assets/stimme/<name>.mp3. Hier steht, welcher Satz zu welcher Datei gehört.
const NUMBERS = ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
const MONSTERS = ['Plüschi', 'Zottel', 'Rumpel', 'Knurps', 'Donnerbauch', 'Grollo', 'König Wummbo', 'Kapitän Krächz', 'Wuschel', 'Blubb', 'Frostzahn', 'Magmaro'];
export const LINES = {
  frage: 'Allein oder zu zweit?', eins: 'Eins!', zwei: 'Zwei!', drei: 'Drei!', los: 'Los!',
  geschafft: 'Geschafft!', zeit: 'Zeit um!', ziel: 'Im Ziel!', gleich: 'Unentschieden!', sieg: 'Und das ist der Sieg!', rekord: 'Neuer Rekord!',
  huepf: 'Hüpf!', ducken: 'Ducken!', links: 'Nach links!', rechts: 'Nach rechts!', seite: 'Zur Seite!',
  lawine: 'Lawine! Lauf schneller!', lava: 'Die Lava kommt! Lauf schneller!', schaum: 'Der Schaum kommt! Lauf schneller!', asteroiden: 'Asteroiden! Lauf schneller!', steine: 'Die Steine rollen! Lauf schneller!',
  kraechz: 'Achtung, Kapitän Krächz kommt!', wummbo: 'Achtung, der Endgegner! König Wummbo!', feuerfaeuste: 'Feuerfäuste!',
  koenig: 'Der König kommt!', koenige: 'Drei Könige kommen!', feuerkugel: 'Feuerkugel!', strike: 'Strike!', alle: 'Alle umgeworfen!',
  schild: 'Schild!', doppelt: 'Doppelte Punkte!', blitz: 'Blitz!', klecks: 'Klecks!', turbo: 'Turbo!', mega: 'Mega-Turbo!', endspurt: 'Endspurt! Doppelte Punkte!',
  box: 'Box im Takt!', boxt: 'Boxt im Takt!', hoch: 'Arme hoch!', breit: 'Arme zur Seite!', disco: 'Disco-Pose!', bein: 'Auf ein Bein!', halten: 'Halten!', gehalten: 'Super gehalten!',
  wieviele: 'Wie viele seid ihr?', orange: 'Orange!', gruen: 'Grün!', pink: 'Pink!', blau: 'Blau!', gelb: 'Gelb!', lila: 'Lila!', weiss: 'Weiß!',
  vorne: 'Alle nach vorne!', 'raetsel-1': 'Wer hat einen buschigen Schwanz?', 'raetsel-2': 'Wer hat Flügel?', 'raetsel-3': 'Wer hat lange Ohren?', 'raetsel-4': 'Wer hat einen Rüssel?',
  wechsel: 'Wechsel!', stopp: 'Stopp! Nicht bewegen!', wacht: 'Das Monster wacht auf! Rennt!', entkommen: 'Entkommen!', krake: 'Die Riesenkrake!',
  'ausser-1': 'Alle außer Orange!', 'ausser-2': 'Alle außer Grün!', 'ausser-3': 'Alle außer Pink!', 'ausser-4': 'Alle außer Blau!', reihe: 'Der Reihe nach!', klein: 'Stopp! Klein machen!', paddel: 'Nicht paddeln!', merken: 'Merken!',
  feuerkraft: 'Mehr Feuerkraft!', raketen: 'Raketen!', begleiter: 'Dein Begleiter ist da!', superbombe: 'Superbombe!', herz: 'Ein Herz für dich!', endgegner: 'Achtung, Endgegner!', 'endgegner-besiegt': 'Endgegner besiegt!',
  'wolken-werkstatt': 'Willkommen in der Werkstatt!', 'wolken-eingebaut': 'Eingebaut!', 'wolken-eis': 'Alles eingefroren!', 'wolken-riese': 'Du bist ein Riese!', 'wolken-regenbogen': 'Regenbogenstrahl!', 'wolken-gewitter': 'Blitzgewitter!', 'wolken-muenzen': 'Doppelte Münzen!', 'wolken-naechster': 'Achtung, da kommt noch einer!',
  'klotz-wumms': 'Wumms!', 'klotz-reihe': 'Reihe voll!', 'klotz-zwei': 'Zwei Reihen auf einmal!', 'klotz-drei': 'Drei Reihen auf einmal!', 'klotz-bombe': 'Eine Bombe!', 'klotz-hoch': 'Vorsicht, der Turm wird zu hoch!', 'klotz-kippt': 'Oh nein, der Turm kippt um!',
  'klotz-leer': 'Alles leer! Fantastisch!', 'klotz-unten': 'Achtung, von unten kommt eine Reihe!', 'klotz-arm': 'Arm zur Seite, dann rutscht der Klotz!', 'klotz-drehen': 'Klatsch über dem Kopf zum Drehen!', 'klotz-huepf': 'Hüpf, dann saust der Klotz nach unten!',
  'klein-ballons': 'Patsch die Ballons kaputt!', 'klein-riese': 'Oh, ein Riesenballon! Alle zusammen!', 'klein-feiern': 'Juhu, wir feiern!', 'klein-super': 'Super gemacht!',
  'klein-kuh': 'Eine Kuh! Muuuh!', 'klein-schaf': 'Ein Schaf! Määäh!', 'klein-schwein': 'Ein Schwein! Oink, oink!', 'klein-hund': 'Ein Hund! Wuff, wuff!', 'klein-katze': 'Eine Katze! Miau!', 'klein-ente': 'Eine Ente! Quak, quak!',
  'klein-fisch': 'Ein Fisch! Blubb, blubb!', 'klein-krake': 'Ein Krake! Acht lange Arme!', 'klein-krebs': 'Ein Krebs! Zwick, zwick!', 'klein-alien': 'Ein Außerirdischer! Bip, bip!', 'klein-roboter': 'Ein Roboter! Piep, piep!', 'klein-rakete': 'Eine Rakete! Zisch!',
  'klein-fenster': 'Wisch das Fenster sauber!', 'klein-wer': 'Oh, wer ist denn das?', 'klein-du': 'Das bist ja du!', 'klein-blitzblank': 'Blitzblank!', 'klein-matsch': 'Igitt, Matsch!', 'klein-schnee': 'Brrr, Schnee!',
  'klein-pfuetzen': 'Hüpf in die Pfützen!', 'klein-platsch': 'Platsch!', 'klein-gold': 'Eine goldene Pfütze!', 'klein-ihh': 'Ihh, Matsch!', 'klein-frosch': 'Ein Frosch! Quak, quak!', 'klein-regen': 'Es regnet! Alle hüpfen!', 'klein-nass': 'Ihr seid ja ganz nass!', 'klein-geplatscht': 'Super geplatscht!',
  'klein-bild-1': 'Ein Löwe in der Badewanne!', 'klein-bild-2': 'Ein Elefant auf dem Roller!', 'klein-bild-3': 'Schweine in der Matschpfütze!', 'klein-bild-4': 'Eine Kuh spielt Trompete!', 'klein-bild-5': 'Ein Bär mit Rieseneis!', 'klein-bild-6': 'Eine Katze im Weltall!',
  ...Object.fromEntries(MONSTERS.map((n, i) => [`besiegt-${i + 1}`, `${n} ist besiegt!`])),
  ...Object.fromEntries(NUMBERS.slice(2).map((n, i) => [`level-${i + 2}`, `Level ${n}!`])), 'level-weiter': 'Nächstes Level!',
  ...Object.fromEntries(NUMBERS.slice(1).map((n, i) => [`nochmal-${i + 1}`, `Nochmal Level ${n}!`])), 'nochmal-weiter': 'Nochmal dieses Level!',
};
const BY_TEXT = Object.fromEntries(Object.entries(LINES).map(([k, t]) => [t, k]));

// Liefert die Aufnahmen für einen Satz oder null. Namen der Kinder sind nicht aufgenommen, dafür gibt es einen Satz ohne Namen.
export function clips(text) {
  const plain = BY_TEXT[text] || BY_TEXT[`${text}!`]; if (plain) return [plain];
  if (text.endsWith(' Neuer Rekord!')) { const first = clips(text.slice(0, -14)); return first && [...first, 'rekord']; }
  const level = /^(Nochmal )?Level (\d+)!$/.exec(text); if (level) { const id = level[1] ? 'nochmal' : 'level'; return [LINES[`${id}-${level[2]}`] ? `${id}-${level[2]}` : `${id}-weiter`]; }
  if (text.endsWith(' gewinnt!')) return ['sieg'];
  if (text.endsWith(' ist im Ziel!')) return ['ziel'];
  const row = text.match(/[^ !]+!/g); if (row?.length > 1 && row.join(' ') === text) { const all = row.map((w) => BY_TEXT[w]); if (all.every(Boolean)) return all; } // "Orange! Blau!"
  return null;
}
