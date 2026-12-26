// Die fünfzig Einsätze von Wolkenjäger. Zehn Level bilden einen Abschnitt.
// land: Welt aus sky-art.js, danach nach einem Punkt die Stimmung (nacht, abend, eis, gift, traum). boss: ein oder mehrere Endgegner nacheinander,
// dahinter optional die Farbe (gold, eis, schatten). foes: Gegnerarten, mod: Besonderheiten, gap: Sekunden zwischen den Wellen.
// mod: mini (Zwischengegner), meteor (Felsen fallen), walls (Lichtschranken), coins (viele Münzbögen), storm (schnelle Schwärme)
const T = (name, land, boss, foes, neu, mod = '') => ({ name, land, bosses: boss.split('+'), foes: foes.split(' '), mod: mod.split(' ').filter(Boolean), new: neu });
export const STAGES = [
  T('Inselmeer', 'insel', 'brumm', 'bat disc', ['side', 'Geh nach links und rechts, du schießt von selbst']),
  T('Dschungelfluss', 'wald', 'kaefer', 'bat tower disc wasp', ['punch', 'Neu: Geschütztürme am Boden']),
  T('Gewitterfront', 'wolken', 'qualle', 'bat wasp puff disc', ['side', 'Neu: Stachelkugeln platzen, halte Abstand']),
  T('Lavafelder', 'lava', 'magmaul', 'disc bomber tower wasp bat', ['side', 'Neu: Schwere Brocken halten viel aus']),
  T('Sternenmeer', 'sterne', 'komet', 'wasp puff bomber disc bat', ['jump', 'Neu: Heb dir Superbomben für den Kaiser auf']),
  T('Eisgipfel', 'eis', 'yeti', 'bat block wasp disc puff', ['side', 'Neu: Eisblöcke zerspringen in zwei Splitter']),
  T('Wüstensand', 'wueste', 'skorpion', 'snake tower wasp bomber snake disc', ['side', 'Neu: Sandschlangen, lang und wendig']),
  T('Lichterstadt', 'stadt', 'blinker', 'disc wall wasp tower wall puff', ['side', 'Neu: Lichtschranken, flieg durch die Lücke']),
  T('Geisterschloss', 'geister', 'flatterzahn', 'ghost bat wasp ghost wall bomber puff', ['side', 'Neu: Gespenster, triff sie, wenn sie sichtbar sind']),
  T('Himmelsfestung', 'festung', 'donnerbart+donnerbart:schatten', 'snake block ghost bomber wall wasp puff', ['jump', 'Der Admiral kommt zweimal']),

  T('Korallenriff', 'koralle', 'kraken', 'swarm disc puff swarm snake', ['side', 'Neu: Schwärme aus vielen kleinen Fischen']),
  T('Zuckerland', 'zucker', 'zuckerguss', 'keg bat disc keg wasp', ['punch', 'Neu: Pulverfässer reißen die Nachbarn mit'], 'mini'),
  T('Pilzwald', 'pilz', 'pilzkopf', 'turtle wasp swarm bat puff', ['side', 'Neu: Panzer-Schildkröten, triff sie, wenn sie offen sind']),
  T('Schrottplanet', 'schrott', 'schraubenrex', 'tank bomber disc tank keg', ['punch', 'Neu: Panzer fahren am Boden'], 'meteor'),
  T('Mondbasis', 'mond', 'mondauge', 'thief disc puff wasp thief block', ['side', 'Neu: Diebische Elstern klauen Münzen'], 'coins'),
  T('Nachtinseln', 'insel.nacht', 'brumm:gold', 'swarm keg bomber thief bat', ['side', 'Der Baron ist zurück, stärker als vorher'], 'mini'),
  T('Abendwald', 'wald.abend', 'kaefer:gold', 'hunter tower turtle wasp swarm', ['side', 'Neu: Jäger schießen Raketen, die dir folgen. Schieß sie ab']),
  T('Blitzgebirge', 'wolken.gift', 'qualle:gold', 'puff ghost hunter disc storm', ['side', 'Pass auf: Hier fallen Felsen'], 'meteor'),
  T('Glutnacht', 'lava.nacht', 'magmaul:gold', 'eye bomber tank keg wasp', ['side', 'Neu: Laseraugen zielen auf dich, geh weg vom roten Strich']),
  T('Kaiserreich', 'sterne.traum', 'mondauge+komet:gold', 'eye swarm puff hunter wall block', ['jump', 'Zwei Endgegner hintereinander'], 'mini'),

  T('Polarlicht', 'eis.nacht', 'yeti:gold', 'block ghost swarm eye turtle', ['side', 'Neue Waffen warten in der Werkstatt']),
  T('Oasenweg', 'wueste.abend', 'skorpion:gold', 'carrier snake tank tower wasp', ['side', 'Neu: Mutterschiffe schicken immer neue Gegner']),
  T('Neonnacht', 'stadt.gift', 'blinker:gold', 'wall disc eye hunter wall keg', ['side', 'Viele Lichtschranken'], 'walls'),
  T('Spukwald', 'pilz.nacht', 'flatterzahn:gold', 'ghost turtle bat ghost swarm puff', ['side', 'Überall Gespenster'], 'mini'),
  T('Münzgewölbe', 'festung.abend', 'zuckerguss:gold', 'thief keg bomber thief disc', ['side', 'Schatzflug: Sammle so viele Münzen, wie du kannst'], 'coins'),
  T('Tiefsee', 'koralle.nacht', 'kraken:gold', 'swarm carrier puff snake eye', ['side', 'Es wird voll hier unten'], 'mini'),
  T('Lakritzberge', 'zucker.nacht', 'zuckerguss:schatten', 'keg turtle hunter wasp block', ['punch', 'Spreng die Fässer'], 'meteor'),
  T('Roboterwerk', 'schrott.gift', 'schraubenrex:gold', 'tank eye wall bomber turtle', ['side', 'Panzer und Laser'], 'walls'),
  T('Kraterfeld', 'mond.traum', 'mondauge:gold', 'carrier block hunter swarm thief', ['side', 'Felsen und Mutterschiffe'], 'meteor'),
  T('Admiralsflotte', 'festung.nacht', 'schraubenrex:schatten+donnerbart:gold', 'bomber carrier hunter eye snake wall', ['jump', 'Die ganze Flotte des Admirals'], 'mini'),

  T('Eisinseln', 'insel.eis', 'brumm:eis', 'swarm block turtle eye bat', ['side', 'Der Baron friert'], 'mini'),
  T('Feuerdschungel', 'wald.gift', 'kaefer:schatten', 'hunter tank keg wasp snake', ['side', 'Alles brennt'], 'meteor'),
  T('Traumwolken', 'wolken.traum', 'qualle:schatten', 'ghost puff swarm carrier disc', ['side', 'Große Schwärme'], 'storm'),
  T('Kristallvulkan', 'lava.eis', 'magmaul:eis', 'eye block tank bomber hunter', ['side', 'Heißes Eis'], 'mini'),
  T('Milchstraße', 'sterne.gift', 'komet:schatten', 'carrier thief eye swarm puff', ['side', 'Schatzflug durch die Sterne'], 'coins'),
  T('Schneewüste', 'wueste.eis', 'skorpion:eis', 'snake turtle tank hunter block', ['side', 'Schlangen im Schnee'], 'storm'),
  T('Goldstadt', 'stadt.abend', 'blinker:schatten', 'wall eye keg carrier wall disc', ['side', 'Schranken und Laser'], 'walls mini'),
  T('Vampirnacht', 'geister.traum', 'flatterzahn:schatten', 'ghost bat swarm hunter ghost eye', ['side', 'Der Graf hat Hunger'], 'storm'),
  T('Giftsumpf', 'pilz.gift', 'pilzkopf:gold', 'turtle keg puff carrier snake', ['side', 'Zäh und stachelig'], 'meteor'),
  T('Das große Duell', 'schrott.nacht', 'kraken:schatten+yeti:schatten', 'tank carrier eye hunter turtle wall', ['jump', 'Zwei starke Endgegner'], 'mini'),

  T('Perlenmeer', 'koralle.traum', 'kraken:eis', 'swarm eye carrier thief snake', ['side', 'Schatzflug im Riff'], 'coins storm'),
  T('Eiscremeberg', 'zucker.eis', 'zuckerguss:eis', 'block keg hunter turtle swarm', ['side', 'Süß und gefährlich'], 'mini meteor'),
  T('Zauberwald', 'pilz.traum', 'pilzkopf:schatten', 'ghost carrier puff eye turtle', ['side', 'Schranken im Wald'], 'walls'),
  T('Eisenwüste', 'wueste.nacht', 'schraubenrex:eis', 'tank tower hunter bomber snake', ['side', 'Der Boden bebt'], 'mini storm'),
  T('Dunkler Mond', 'mond.nacht', 'mondauge:schatten', 'eye carrier swarm ghost hunter', ['side', 'Augen überall'], 'meteor'),
  T('Sternensturm', 'sterne.abend', 'komet:eis', 'swarm hunter puff carrier block', ['side', 'Der Himmel ist voll'], 'storm meteor'),
  T('Drachenvulkan', 'lava.gift', 'magmaul:schatten', 'bomber eye tank keg carrier', ['side', 'Riesen und Laser'], 'mini'),
  T('Ewiges Eis', 'eis.traum', 'yeti:eis', 'block turtle ghost hunter eye', ['side', 'Nichts bleibt ganz'], 'walls storm'),
  T('Letzte Nacht', 'geister.gift', 'flatterzahn:eis+blinker:eis', 'ghost carrier swarm eye hunter wall', ['side', 'Fast geschafft'], 'mini meteor'),
  T('Wolkenkrone', 'festung.traum', 'komet:gold+kraken:gold+donnerbart:schatten', 'carrier hunter eye bomber turtle swarm wall ghost', ['jump', 'Das große Finale: drei Endgegner'], 'mini storm'),
];
STAGES.forEach((s) => { s.foes = s.foes.filter((k) => k !== 'storm'); });

// Angriffe der Endgegner. name steht im Bild, attacks laufen der Reihe nach.
export const CHIEFS = {
  brumm: { name: 'Baron Brumm', attacks: ['fan', 'rain'] }, kaefer: { name: 'Käpt’n Käfer', attacks: ['aim', 'call', 'fan'] }, qualle: { name: 'Donnerqualle', attacks: ['laser', 'ring', 'rain'] },
  magmaul: { name: 'Magmaul', attacks: ['rain', 'laser', 'fan', 'aim'] }, komet: { name: 'Kaiser Komet', attacks: ['ring', 'laser', 'call', 'rain', 'fan'] }, yeti: { name: 'Yeti Zapfen', attacks: ['split', 'rain', 'aim', 'fan'] },
  skorpion: { name: 'Sultan Skorpion', attacks: ['spiral', 'call', 'laser', 'aim'] }, blinker: { name: 'Direktor Blinker', attacks: ['wall', 'fan', 'spiral', 'laser'] }, flatterzahn: { name: 'Graf Flatterzahn', attacks: ['sweep', 'ring', 'call', 'split', 'spiral'] },
  donnerbart: { name: 'Admiral Donnerbart', attacks: ['spiral', 'wall', 'sweep', 'split', 'rain', 'call', 'ring'] }, kraken: { name: 'Käpt’n Kraken', attacks: ['seek', 'ring', 'sweep', 'fan'] }, zuckerguss: { name: 'Madame Zuckerguss', attacks: ['split', 'spiral', 'rain', 'call'] },
  pilzkopf: { name: 'General Pilzkopf', attacks: ['ring', 'seek', 'rain', 'fan'] }, schraubenrex: { name: 'Schrauben-Rex', attacks: ['aim', 'seek', 'laser', 'wall', 'fan'] }, mondauge: { name: 'Mondauge', attacks: ['sweep', 'spiral', 'aim', 'split'] },
};
// Zusatzangriff und Beiname je Farbe: Wer wiederkommt, hat dazugelernt
export const RANKS = { gold: { name: 'Gold-', extra: ['ring'] }, eis: { name: 'Eis-', extra: ['split', 'spiral'] }, schatten: { name: 'Schatten-', extra: ['seek', 'sweep'] } };
export function chiefOf(key) { const [id, rank = ''] = key.split(':'), c = CHIEFS[id], R = RANKS[rank]; return { id, rank, name: c.name, rankName: R ? { gold: 'in Gold', eis: 'aus Eis', schatten: 'im Schatten' }[rank] : '', attacks: R ? [...c.attacks, ...R.extra.filter((a) => !c.attacks.includes(a))] : c.attacks }; }
