// Die fünfzig Einsätze von Wolkenjäger. Zehn Level bilden einen Abschnitt.
// land: Welt aus sky-art.js, danach nach einem Punkt die Stimmung (nacht, abend, eis, gift, traum). boss: ein oder mehrere Endgegner nacheinander,
// dahinter optional die Farbe (gold, eis, schatten). foes: Gegnerarten (local ist der Bewohner der Welt), mod: Besonderheiten, gap: Sekunden zwischen den Wellen.
// mod: mini (Zwischengegner), meteor (Felsen fallen), walls (Lichtschranken), coins (viele Münzbögen), storm (schnelle Schwärme)
const T = (name, land, boss, foes, neu, mod = '') => ({ name, land, bosses: boss.split('+'), foes: foes.split(' '), mod: mod.split(' ').filter(Boolean), new: neu });
export const STAGES = [
  T('Inselmeer', 'insel', 'brumm', 'bat disc local', ['side', 'Geh nach links und rechts, du schießt von selbst']),
  T('Dschungelfluss', 'wald', 'kaefer', 'bat tower disc wasp local mole', ['punch', 'Neu: Geschütztürme und Maulwürfe am Boden']),
  T('Gewitterfront', 'wolken', 'qualle', 'bat wasp puff disc local goose', ['side', 'Neu: Gänse im Keil, erwisch den Anführer']),
  T('Lavafelder', 'lava', 'magmaul', 'disc bomber tower wasp bat local balloon', ['side', 'Neu: Schwere Brocken und Bombenballons']),
  T('Sternenmeer', 'sterne', 'komet', 'wasp puff bomber disc bat local boomer', ['jump', 'Neu: Bumerange kommen zurück. Spar dir Superbomben für den Kaiser']),
  T('Eisgipfel', 'eis', 'yeti', 'bat block wasp disc puff local goose', ['side', 'Neu: Eisblöcke zerspringen in zwei Splitter']),
  T('Wüstensand', 'wueste', 'skorpion', 'snake tower wasp bomber snake disc local train', ['side', 'Neu: Sandschlangen und der Wolkenexpress']),
  T('Lichterstadt', 'stadt', 'blinker', 'disc wall wasp tower wall puff local boomer', ['side', 'Neu: Lichtschranken, flieg durch die Lücke']),
  T('Geisterschloss', 'geister', 'flatterzahn', 'ghost bat wasp ghost wall bomber puff local wizard', ['side', 'Neu: Gespenster und Zauberer, die sich wegzaubern']),
  T('Himmelsfestung', 'festung', 'donnerbart+donnerbart:schatten', 'snake block ghost bomber wall wasp puff local dice balloon', ['jump', 'Neu: Glückswürfel. Und der Admiral kommt zweimal']),

  T('Korallenriff', 'koralle', 'kraken', 'swarm disc puff swarm snake local mine', ['side', 'Neu: Fischschwärme und Minenfelder mit Lücke']),
  T('Zuckerland', 'zucker', 'zuckerguss', 'keg bat disc keg wasp local jelly', ['punch', 'Neu: Pulverfässer und Wackelpudding, der sich teilt'], 'mini'),
  T('Pilzwald', 'pilz', 'pilzkopf', 'turtle wasp swarm bat puff local drummer mole', ['side', 'Neu: Schildkröten, triff sie offen. Trommler machen alle schneller']),
  T('Schrottplanet', 'schrott', 'schraubenrex', 'tank bomber disc tank keg local train', ['punch', 'Neu: Panzer fahren am Boden'], 'meteor'),
  T('Mondbasis', 'mond', 'mondauge', 'thief disc puff wasp thief block local dice', ['side', 'Neu: Diebische Elstern klauen Münzen'], 'coins'),
  T('Nachtinseln', 'insel.nacht', 'brumm:gold', 'swarm keg bomber thief bat local goose hive', ['side', 'Neu: Bienenstöcke, je länger sie leben, desto mehr Bienen'], 'mini'),
  T('Abendwald', 'wald.abend', 'kaefer:gold', 'hunter tower turtle wasp swarm local boomer', ['side', 'Neu: Jäger schießen Raketen, die dir folgen. Schieß sie ab']),
  T('Blitzgebirge', 'wolken.gift', 'qualle:gold', 'puff ghost hunter disc storm local medic', ['side', 'Neu: Sanitäter flicken die anderen, schieß sie zuerst ab'], 'meteor'),
  T('Glutnacht', 'lava.nacht', 'magmaul:gold', 'eye bomber tank keg wasp local mine', ['side', 'Neu: Laseraugen zielen auf dich, geh weg vom roten Strich']),
  T('Kaiserreich', 'sterne.traum', 'mondauge+komet:gold', 'eye swarm puff hunter wall block local wizard dice', ['jump', 'Zwei Endgegner hintereinander'], 'mini'),

  T('Polarlicht', 'eis.nacht', 'yeti:gold', 'block ghost swarm eye turtle local dome', ['side', 'Neu: Kuppelwächter schützen ihre Freunde, triff den in der Mitte']),
  T('Oasenweg', 'wueste.nacht', 'skorpion:gold', 'carrier snake tank tower wasp local goose', ['side', 'Neu: Mutterschiffe schicken immer neue Gegner']),
  T('Neonnacht', 'stadt.gift', 'blinker:gold', 'wall disc eye hunter wall keg local twins', ['side', 'Neu: Blitz-Zwillinge, flieg nicht zwischen ihnen durch'], 'walls'),
  T('Spukwald', 'pilz.nacht', 'flatterzahn:gold', 'ghost turtle bat ghost swarm puff local wizard hive', ['side', 'Überall Gespenster'], 'mini'),
  T('Münzgewölbe', 'festung.abend', 'zuckerguss:gold', 'thief keg bomber thief disc local dice balloon', ['side', 'Schatzflug: Sammle so viele Münzen, wie du kannst'], 'coins'),
  T('Tiefsee', 'koralle.nacht', 'kraken:gold', 'swarm carrier puff snake eye local squid', ['side', 'Neu: Tintenspritzer nehmen dir die Sicht'], 'mini'),
  T('Lakritzberge', 'zucker.nacht', 'zuckerguss:schatten', 'keg turtle hunter wasp block local jelly drummer', ['punch', 'Spreng die Fässer'], 'meteor'),
  T('Roboterwerk', 'schrott.gift', 'schraubenrex:gold', 'tank eye wall bomber turtle local train medic', ['side', 'Panzer und Laser'], 'walls'),
  T('Kraterfeld', 'mond.traum', 'mondauge:gold', 'carrier block hunter swarm thief local boomer mine', ['side', 'Felsen und Mutterschiffe'], 'meteor'),
  T('Admiralsflotte', 'festung.nacht', 'schraubenrex:schatten+donnerbart:gold', 'bomber carrier hunter eye snake wall local dragon', ['jump', 'Neu: Der Wolkendrache. Triff seinen Kopf'], 'mini'),

  T('Eisinseln', 'insel.eis', 'brumm:eis', 'swarm block turtle eye bat local squid goose', ['side', 'Der Baron friert'], 'mini'),
  T('Feuerdschungel', 'wald.gift', 'kaefer:schatten', 'hunter tank keg wasp snake local dragon hive', ['side', 'Alles brennt'], 'meteor'),
  T('Traumwolken', 'wolken.traum', 'qualle:schatten', 'ghost puff swarm carrier disc local twins medic', ['side', 'Große Schwärme'], 'storm'),
  T('Kristallvulkan', 'lava.eis', 'magmaul:eis', 'eye block tank bomber hunter local dome jelly', ['side', 'Heißes Eis'], 'mini'),
  T('Milchstraße', 'sterne.gift', 'komet:schatten', 'carrier thief eye swarm puff local dice wizard', ['side', 'Schatzflug durch die Sterne'], 'coins'),
  T('Schneewüste', 'wueste.eis', 'skorpion:eis', 'snake turtle tank hunter block local mole train drummer', ['side', 'Schlangen im Schnee'], 'storm'),
  T('Goldstadt', 'stadt.abend', 'blinker:schatten', 'wall eye keg carrier wall disc local twins boomer', ['side', 'Schranken und Laser'], 'walls mini'),
  T('Vampirnacht', 'geister.traum', 'flatterzahn:schatten', 'ghost bat swarm hunter ghost eye local wizard dome', ['side', 'Der Graf hat Hunger'], 'storm'),
  T('Giftsumpf', 'pilz.gift', 'pilzkopf:gold', 'turtle keg puff carrier snake local hive jelly', ['side', 'Zäh und stachelig'], 'meteor'),
  T('Das große Duell', 'schrott.nacht', 'kraken:schatten+yeti:schatten', 'tank carrier eye hunter turtle wall local dragon medic', ['jump', 'Zwei starke Endgegner'], 'mini'),

  T('Perlenmeer', 'koralle.traum', 'kraken:eis', 'swarm eye carrier thief snake local squid mine', ['side', 'Schatzflug im Riff'], 'coins storm'),
  T('Eiscremeberg', 'zucker.eis', 'zuckerguss:eis', 'block keg hunter turtle swarm local jelly balloon', ['side', 'Süß und gefährlich'], 'mini meteor'),
  T('Zauberwald', 'pilz.traum', 'pilzkopf:schatten', 'ghost carrier puff eye turtle local wizard dice', ['side', 'Schranken im Wald'], 'walls'),
  T('Eisenwüste', 'wueste.abend', 'schraubenrex:eis', 'tank tower hunter bomber snake local train mole dragon', ['side', 'Der Boden bebt'], 'mini storm'),
  T('Dunkler Mond', 'mond.nacht', 'mondauge:schatten', 'eye carrier swarm ghost hunter local twins drummer', ['side', 'Augen überall'], 'meteor'),
  T('Sternensturm', 'sterne.abend', 'komet:eis', 'swarm hunter puff carrier block local dome goose boomer', ['side', 'Der Himmel ist voll'], 'storm meteor'),
  T('Drachenvulkan', 'lava.gift', 'magmaul:schatten', 'bomber eye tank keg carrier local dragon hive', ['side', 'Riesen und Laser'], 'mini'),
  T('Ewiges Eis', 'eis.traum', 'yeti:eis', 'block turtle ghost hunter eye local medic squid', ['side', 'Nichts bleibt ganz'], 'walls storm'),
  T('Letzte Nacht', 'geister.gift', 'flatterzahn:eis+blinker:eis', 'ghost carrier swarm eye hunter wall local wizard twins dome', ['side', 'Fast geschafft'], 'mini meteor'),
  T('Wolkenkrone', 'festung.traum', 'komet:gold+kraken:gold+donnerbart:schatten', 'carrier hunter eye bomber turtle swarm wall ghost local dragon dome drummer dice', ['jump', 'Das große Finale: drei Endgegner'], 'mini storm'),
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
