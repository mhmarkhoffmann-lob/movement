// Werkstatt von Wolkenjäger: Waffen und Ausrüstung, die mit gesammelten Münzen gekauft und ausgebaut werden.
// Alles Gekaufte wirkt von selbst. from: ab diesem Level im Angebot, price: Münzen je Stufe.
const step = (a) => [a, Math.round(a * 0.24) * 10, Math.round(a * 0.52) * 10];
export const GEAR = [
  { id: 'gun', name: 'Bordkanone', what: 'Du startest mit mehr Feuerkraft', from: 1, price: step(50) },
  { id: 'mini', name: 'Mini-Raketen', what: 'Kleine Raketen fliegen geradeaus', from: 1, price: step(70) },
  { id: 'magnet', name: 'Münzmagnet', what: 'Zieht Münzen und Extras an', from: 2, price: step(60) },
  { id: 'shield', name: 'Energieschild', what: 'Fängt in jedem Level Treffer ab', from: 3, price: step(90) },
  { id: 'fist', name: 'Faustraketen', what: 'Boxen startet mehr Raketen', from: 4, price: step(90) },
  { id: 'homing', name: 'Zielraketen', what: 'Suchen sich ihr Ziel selbst', from: 5, price: step(120) },
  { id: 'bombs', name: 'Bombenkammer', what: 'Mehr und stärkere Superbomben', from: 6, price: step(110) },
  { id: 'plasma', name: 'Plasmakanone', what: 'Große Kugel, trifft alle in der Nähe', from: 7, price: step(150) },
  { id: 'wing', name: 'Begleiter', what: 'Kleine Flieger schießen mit', from: 9, price: step(150) },
  { id: 'armor', name: 'Panzerung', what: 'Ein Herz mehr', from: 10, price: step(160) },
  { id: 'ground', name: 'Bodenbomben', what: 'Treffen Türme und Panzer am Boden', from: 11, price: step(150) },
  { id: 'scatter', name: 'Streuraketen', what: 'Fliegen wie ein Fächer', from: 13, price: step(190) },
  { id: 'turret', name: 'Laserturm', what: 'Zielt von selbst mit Laser', from: 15, price: step(210) },
  { id: 'jam', name: 'Störsender', what: 'Löscht Geschosse, Gegner machen Pause', from: 17, price: step(210) },
  { id: 'track', name: 'Dreh-Kanone', what: 'Schießt sehr schnell und zielt selbst', from: 19, price: step(240) },
  { id: 'zap', name: 'Blitzwerfer', what: 'Der Blitz springt von Gegner zu Gegner', from: 21, price: step(260) },
  { id: 'repair', name: 'Reparatur-Roboter', what: 'Flickt dir im Flug ein Herz', from: 23, price: step(250) },
  { id: 'pulse', name: 'Pulswelle', what: 'Breite Welle, fliegt durch alles durch', from: 26, price: step(300) },
  { id: 'ray', name: 'Dauerlaser', what: 'Dicker Strahl nach vorn', from: 29, price: step(340) },
  { id: 'ice', name: 'Eiswerfer', what: 'Macht alle Gegner langsam', from: 32, price: step(330) },
  { id: 'scan', name: 'Schwachstellen-Radar', what: 'Endgegner verlieren viel mehr Kraft', from: 35, price: step(360) },
  { id: 'twin', name: 'Zwillingslaser', what: 'Zwei dicke Strahlen auf einmal', from: 38, price: step(420) },
  { id: 'saw', name: 'Sternensäge', what: 'Kreist um dich und zersägt Geschosse', from: 41, price: step(440) },
  { id: 'nova', name: 'Sonnenring', what: 'Explosion, die alles um dich wegfegt', from: 44, price: step(480) },
];
export const STEPS = 3, OFFERS = 9; // Stufen je Teil und Angebote auf einmal
export const GEARS = Object.fromEntries(GEAR.map((g) => [g.id, g]));

// Angebote für den Einsatz in Level n: nur Freigeschaltetes, das noch nicht ausgebaut ist. Neues zuerst, dann nach Preis.
export function offers(n, own) {
  const l = GEAR.filter((g) => g.from <= n && (own[g.id] || 0) < STEPS).map((g) => ({ ...g, at: own[g.id] || 0, cost: g.price[own[g.id] || 0] }));
  return l.sort((a, b) => (b.at === 0) - (a.at === 0) || a.cost - b.cost).slice(0, OFFERS).sort((a, b) => a.cost - b.cost);
}
export const buyable = (n, own, coins) => offers(n, own).some((o) => o.cost <= coins);
// Kauft eine Stufe. Liefert den neuen Stand oder null, wenn die Münzen nicht reichen.
export function buy(id, own, coins) { const at = own[id] || 0, cost = GEARS[id]?.price[at]; return cost === undefined || cost > coins ? null : { own: { ...own, [id]: at + 1 }, coins: coins - cost }; }

// Wer schon vor der Werkstatt Level geschafft hat, bekommt dafür einmal Münzen
export const welcome = (stars) => Object.keys(stars).filter((n) => stars[n] > 0).reduce((s, n) => s + 60 + n * 30, 0);

// Plakate der Werkstatt, sie öffnet sich vor dem Start, wenn die Münzen für etwas reichen. Die Münzen und die Ausrüstung gehören allen Kindern gemeinsam.
export function workshop(app, n, { go, again }) {
  if (app.store.get('sky.coins', null) === null) app.store.set('sky.coins', welcome(app.store.get('sky.stars', {})));
  const own = app.store.get('sky.gear', {}), coins = app.store.get('sky.coins', 0), S = app.sound; if (!app.shop && !buyable(n, own, coins)) return null;
  if (!app.shop) { app.shop = true; app.ask = `Werkstatt: Du hast ${coins} Münzen`; S.play('sparkle'); S.say('Willkommen in der Werkstatt!'); }
  const leave = () => { app.shop = null; go(); };
  return [{ img: `sky-tile-${n}`, title: 'Losfliegen!', note: `Level ${n}`, pick: leave }, ...offers(n, own).map((o) => {
    const short = o.cost > coins; return { img: `sky-gear-${o.id}`, title: o.name, what: o.what, note: `${o.at ? `Stufe ${o.at + 1}: ` : ''}${o.cost} Münzen`, locked: short, pick: () => {
      if (short) { S.play('squeak', 0); app.ask = `Dafür fehlen noch ${o.cost - coins} Münzen`; return; }
      const b = buy(o.id, own, coins); app.store.set('sky.gear', b.own); app.store.set('sky.coins', b.coins); S.play('level'); S.say('Eingebaut!'); app.ask = `${o.name} eingebaut! Noch ${b.coins} Münzen`; again();
    } };
  })];
}
