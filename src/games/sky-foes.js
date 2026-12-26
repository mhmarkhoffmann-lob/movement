// Gegner von Wolkenjäger mit besonderem Verhalten, die Bewohner der fünfzehn Welten und die Elite.
// Jeder Eintrag hat plan (wie die Welle hereinkommt), move (was er jede Sekunde tut) und, wo nötig, fall (was beim Abschuss passiert).
// g ist das laufende Spiel (Sky), f der Gegner, e die Spielzeit seit dem letzten Bild, m dieselbe Zeit mal Grundtempo.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2, DOWNWARD = -Math.PI / 2;

// Namen für die Ansage beim ersten Treffen und das Gegnerbuch
export const NAMES = {
  bat: 'Flatterlinge', disc: 'Untertassen', wasp: 'Stechwespen', puff: 'Stachelkugeln', bomber: 'Brummbomber', tower: 'Geschütztürme', block: 'Eisblöcke', snake: 'Sandschlangen', ghost: 'Gespenster', swarm: 'Fischschwarm', keg: 'Pulverfässer', turtle: 'Panzer-Schildkröten', eye: 'Laseraugen', thief: 'Diebische Elstern', carrier: 'Mutterschiffe', tank: 'Panzerwagen', hunter: 'Jäger', mini: 'Leibwächter',
  goose: 'Gänsegeschwader', balloon: 'Bombenballons', boomer: 'Bumerange', mole: 'Steinwerfer-Maulwürfe', train: 'Wolkenexpress', wizard: 'Zauberer', dice: 'Glückswürfel', mine: 'Minenfeld', jelly: 'Wackelpuddinge', drummer: 'Trommler', hive: 'Bienenstöcke', medic: 'Sanitäter', twins: 'Blitz-Zwillinge', dome: 'Kuppelwächter', squid: 'Tintenspritzer', dragon: 'Wolkendrache',
  'local-insel': 'Papageien', 'local-wald': 'Lianen-Affen', 'local-wolken': 'Donnerwölkchen', 'local-lava': 'Lavahüpfer', 'local-sterne': 'Kreisel-Aliens', 'local-eis': 'Schneeball-Eulen', 'local-wueste': 'Skarabäen', 'local-stadt': 'Paketdrohnen', 'local-geister': 'Kürbisköpfe', 'local-festung': 'Flügelkugeln', 'local-koralle': 'Mantarochen', 'local-zucker': 'Rolldonuts', 'local-pilz': 'Marienkäfer', 'local-schrott': 'Zahnrad-Roller', 'local-mond': 'Mondhüpfer',
};
export const MORE = {
  goose: { r: 1.1, hp: 1.6, pts: 20 }, balloon: { r: 1.7, hp: 5, pts: 50, coins: 3 }, boomer: { r: 1.05, hp: 2, pts: 30 }, mole: { r: 1.2, hp: 2.5, pts: 40, coins: 2, floor: true }, train: { r: 1.5, hp: 4, pts: 30, coins: 3 }, wizard: { r: 1.2, hp: 5, pts: 60, coins: 4 }, dice: { r: 1.3, hp: 4, pts: 40, coins: 0 }, mine: { r: 0.95, hp: 1.2, pts: 10 }, jelly: { r: 1.7, hp: 4, pts: 20 }, drummer: { r: 1.4, hp: 6, pts: 60, coins: 4 }, hive: { r: 1.6, hp: 8, pts: 60, coins: 4 },
  medic: { r: 1.2, hp: 4, pts: 60, coins: 4 }, twins: { r: 1.15, hp: 4, pts: 40, coins: 2 }, dome: { r: 1.3, hp: 9, pts: 70, coins: 5 }, squid: { r: 1.35, hp: 5, pts: 50, coins: 3 }, dragon: { r: 1.2, hp: 3, pts: 20, coins: 1 }, local: { r: 1.15, hp: 1.8, pts: 20 },
};
// So bewegt sich der Bewohner jeder Welt
export const HABIT = { insel: 'glide', wald: 'swing', wolken: 'zap', lava: 'hop', sterne: 'orbit', eis: 'lob', wueste: 'zigzag', stadt: 'square', geister: 'dash', festung: 'charge', koralle: 'manta', zucker: 'roll', pilz: 'spiral', schrott: 'roll', mond: 'float' };
// Elite: Ab Level 4 ist manchmal einer in der Welle besonders. scale: Größe, hp: Kraft, coins: Münzen extra, fast: Tempo
export const ELITE = { riese: { scale: 1.65, hp: 4.5, coins: 4 }, panzer: { scale: 1.15, hp: 3, coins: 2 }, blitz: { scale: 1, hp: 1, coins: 2, fast: 1.5 }, bombe: { scale: 1.1, hp: 1.3, coins: 2 }, schatz: { scale: 1.1, hp: 1.8, coins: 8 } };
const TOPS = Object.keys(ELITE);
export const elite = (g) => (g.n > 3 && g.r() < Math.min(0.5, 0.16 + g.n * 0.009) ? TOPS[Math.floor(g.r() * Math.min(TOPS.length, 2 + Math.floor(g.n / 4)))] : '');

const hover = (f, g, y, e, stay) => { f.y = f.t < stay ? damp(f.y, y, 1.7, e) : f.y + (f.t - stay) * 8 * e; };
export const PLAN = {
  goose: ({ g, add, many, x0, top }) => { const m = many + (many % 2 ? 0 : 1); for (let k = 0; k < m; k++) { const q = Math.ceil(k / 2) * (k % 2 ? 1 : -1); add(Math.abs(q) * 0.22, x0 * 0.5 + q * 2.7, top, { team: g.wave, first: !k }); } },
  balloon: ({ add, few, any, top }) => { for (let k = 0; k < few(4); k++) add(k * 1.4, any(30), top + 1); },
  boomer: ({ add, few, x0, s }) => { for (let k = 0; k < few(3); k++) add(k * 0.55, x0 * 0.4 - s * 8, 0, { side: s }); },
  mole: ({ add, few, any, top }) => { for (let k = 0; k < few(3); k++) add(k * 0.45, any(32), top, { ph: k * 0.5 }); },
  train: ({ g, add, s, W }) => { const y = 5 + g.r() * 4; for (let k = 0; k < 5; k++) add(k * 0.5, -s * (W + 2.5), y, { side: s, team: g.wave, first: !k, look: k ? '' : 'loco' }); },
  wizard: ({ add, few, any }) => { for (let k = 0; k < Math.min(3, few(5, 1)); k++) add(k * 1.4, any(26), 6.5); },
  dice: ({ add, few, any, top }) => { for (let k = 0; k < few(4); k++) add(k * 0.9, any(28), top); },
  mine: ({ g, add, top }) => { let gap = g.r() * 6 - 3; for (let row = 0; row < 3; row++) { gap = clamp(gap + (g.r() < 0.5 ? -7 : 7), -12, 12); for (let x = -17.5; x <= 17.5; x += 3.5) if (Math.abs(x - gap) > 5 && g.r() < 0.72) add(row * 1.5, x, top); } },
  jelly: ({ add, few, any, top }) => { for (let k = 0; k < few(4); k++) add(k * 1.1, any(28), top + 1, { size: 3 }); },
  drummer: ({ g, add, x0, top, any }) => { add(0, x0 * 0.7, top + 0.6); g.escort(3, any(20)); },
  hive: ({ add, x0, top, many }) => { add(0, x0 * 0.8, top + 0.6); if (many > 6) add(1.6, x0 * -0.8, top + 0.6); },
  medic: ({ g, add, x0, top }) => { add(0.4, x0 * 0.7, top + 0.6); g.escort(4, x0 * 0.7); },
  twins: ({ g, add, few, x0, top }) => { for (let k = 0; k < Math.min(3, few(5, 1)); k++) { const x = clamp(k % 2 ? -x0 : x0, -11, 11); for (const s of [-1, 1]) add(k * 1.7, x + s * 4.6, top, { team: `${g.wave}-${k}`, side: s }); } },
  dome: ({ g, add, x0, top }) => { const x = clamp(x0, -12, 12); add(0, x, top); g.ring(x, top); },
  squid: ({ add, few, any, top }) => { for (let k = 0; k < Math.min(3, few(5, 1)); k++) add(k * 1.2, any(28), top + 0.5); },
  dragon: ({ g, add }) => { for (let k = 0; k < 11; k++) add(0, 0, 30, { ph: k * 0.2, team: g.wave, first: !k, look: k ? '' : 'head' }); },
  local: ({ g, add, many, few, x0, s, any, top, W }) => {
    const h = HABIT[g.land], side = h === 'roll' || h === 'dash', m = ['zap', 'lob', 'manta'].includes(h) ? few(3) : many;
    for (let k = 0; k < m; k++) add(k * (h === 'spiral' || h === 'orbit' ? 0.3 : 0.5), side ? s * (k % 2 ? -1 : 1) * (W + 1.5) : ['glide', 'orbit', 'spiral', 'zigzag'].includes(h) ? x0 : any(32), side ? 5 + g.r() * 4 : top, { ph: k * 0.45, side: side ? s * (k % 2 ? 1 : -1) : s, look: `-${g.land}` });
  },
};

export const MOVE = {
  goose(g, f, e, m) { // Fällt der Anführer, fliegen alle durcheinander
    const lead = f.first ? f : g.foes.find((q) => q.team === f.team && q.first && !q.dead); if (!lead && !f.wild) { f.wild = (g.r() - 0.5) * 9 || 3; }
    f.y -= (f.wild ? 6 : 4.3) * m; f.x += (f.wild ? f.wild + Math.sin(f.t * 7) * 5 : Math.cos(f.t * 1.2) * 1.8) * m;
    if (f.first && f.wait <= 0 && f.y > 0) { f.wait = 1.8; g.spit(f.x, f.y - 1, DOWNWARD, 6, { kind: 'bomb', r: 0.5 }); g.say('drop', { x: f.x, y: f.y }); }
  },
  balloon(g, f, e, m) { f.y -= 2.1 * m; f.x = f.x0 + Math.sin(f.t * 0.9 + f.id) * 2.6; if (f.wait <= 0 && f.y > -2 && f.y < 11) { f.wait = 1.7; g.spit(f.x, f.y - 2.2, DOWNWARD, 5.5, { kind: 'bomb', r: 0.5 }); g.say('drop', { x: f.x, y: f.y }); } },
  boomer(g, f, e) { f.k = (f.k || 0) + e / 3.3; f.y = 13 - 18.5 * Math.sin(Math.PI * Math.min(1, f.k)); f.x = f.x0 + f.side * 17 * f.k; if (f.k >= 1) f.y = 99; },
  mole(g, f) { f.y -= 6.5 * (g.frozen ? 0.4 : 1) * g.dt; const c = (f.t + f.ph) % 2.3; f.faint = f.hid = c > 1.35; if (!f.hid && f.was !== false && f.y < 10 && f.y > -3) { f.was = false; g.snipe(f, 6, { kind: 'stone', r: 0.42 }); } if (f.hid) f.was = true; },
  train(g, f, e, m) { // Ohne Lok bleiben die Wagen stehen
    const loco = f.first || g.foes.some((q) => q.team === f.team && q.first && !q.dead); f.y -= (loco ? 1.3 : 6.5) * g.dt * (g.frozen ? 0.1 : 1); if (loco) f.x += f.side * 5.8 * m; f.calm = !loco;
    if (f.first && f.wait <= 0 && Math.abs(f.x) < 17) { f.wait = 1.5; g.snipe(f, 7); }
  },
  wizard(g, f, e) { // zaubert sich weg und taucht woanders wieder auf
    f.jump = (f.jump ?? 1.9) - e; f.faint = f.jump < 0.28; f.x += Math.sin(f.t * 3) * e; if (!f.cast && f.jump < 1.1) { f.cast = true; f.turns = (f.turns || 0) + 1; if (f.turns % 2) for (let k = 0; k < 6; k++) g.spit(f.x, f.y, k / 6 * TAU + 0.5, 5.4, { kind: 'magic' }); else for (const q of [-0.22, 0, 0.22]) { const p = g.aim(f.x, f.y); if (p) g.spit(f.x, f.y, Math.atan2(p.y - f.y, p.x - f.x) + q, 6.8, { kind: 'magic' }); } g.say('spell', { x: f.x, y: f.y }); }
    if (f.jump <= 0) { g.say('poof', { x: f.x, y: f.y }); if (f.turns >= 5) { f.y = 99; return; } f.x = (g.r() - 0.5) * 32; f.y = 1.5 + g.r() * 7; f.jump = 2.1; f.cast = false; g.say('poof', { x: f.x, y: f.y }); }
  },
  dice(g, f, e, m) { f.y -= 3.2 * m; f.x = clamp(f.x0 + Math.sin(f.t * 1.4 + f.id) * 3, -18, 18); },
  mine(g, f, e, m) { f.y -= 3.5 * m; f.x = f.x0 + Math.sin(f.t * 1.5 + f.id) * 0.35; },
  jelly(g, f, e, m) { f.y -= (3.6 - f.size * 0.45) * m; f.x += (f.side || 0) * m; f.side = damp(f.side || 0, 0, 1.2, e); f.x = clamp(f.x + Math.sin(f.t * 1.6 + f.id) * 1.4 * e, -19, 19); },
  drummer(g, f, e) { hover(f, g, 8.2, e, 12); f.x = clamp(f.x0 + Math.sin(f.t * 0.6) * 4, -18, 18); if (f.wait <= 0) { f.wait = 0.9; g.say('drum', { x: f.x, y: f.y }); } }, // solange er trommelt, sind alle anderen schneller
  hive(g, f, e) { hover(f, g, 6.4, e, 13); f.x = clamp(f.x0 + Math.sin(f.t * 0.7) * 3, -18, 18); const lost = Math.floor((1 - f.hp / f.full) * 4) + Math.floor(f.t / 4); if ((f.bees || 0) < Math.min(6, lost)) { f.bees = (f.bees || 0) + 1; for (const s of [-1, 1]) g.enter({ kind: 'swarm', look: '-bee', x: f.x, y: f.y - 1, ph: f.bees, amp: 4, side: s, extra: true }); } },
  medic(g, f, e) { // flickt alle in der Nähe
    hover(f, g, 8, e, 12); f.x = clamp(f.x0 + Math.sin(f.t * 0.8) * 5, -18, 18); f.heals = g.foes.filter((q) => q !== f && !q.dead && q.kind !== 'medic' && q.hp < q.full && Math.hypot(q.x - f.x, q.y - f.y) < 11).slice(0, 3); for (const q of f.heals) q.hp = Math.min(q.full, q.hp + q.full * 0.35 * e);
  },
  twins(g, f, e, m) { // Zwischen ihnen knistert ein Blitz. Fällt einer, ist der Weg frei.
    const o = (f.mate ||= g.foes.find((q) => q !== f && q.team === f.team)); f.alone = !o || o.dead; f.y -= (f.alone ? 6.5 : 3) * m; f.x += Math.sin(f.t * 1.1) * 1.4 * m; if (f.alone || f.side > 0) return;
    for (const p of g.alive()) if (Math.abs(p.y - f.y) < 0.7 && p.x > f.x && p.x < o.x) g.hurt(p);
  },
  dome(g, f, e, m) { f.y -= (f.y > 4 ? 4 : 1.7) * m; f.x = clamp(f.x0 + Math.sin(f.t * 0.7) * 2.5, -17, 17); },
  squid(g, f, e, m) { hover(f, g, 6, e, 11); f.x = clamp(f.x0 + Math.sin(f.t * 0.9 + f.id) * 5, -18, 18); if (f.wait <= 0 && f.y < 9 && f.t < 10) { f.wait = 3; const p = g.aim(f.x, f.y); g.inks.push({ id: ++g.id, x: f.x, y: f.y - 1, tx: p ? clamp(p.x + (g.r() - 0.5) * 8, -15, 15) : f.x, ty: -1 - g.r() * 3, t: 0 }); g.say('ink', { x: f.x, y: f.y }); } },
  dragon(g, f) { // elf Glieder auf derselben Bahn, der Kopf spuckt Feuer
    const t = f.t - f.ph, at = (q) => [Math.sin(q * 0.85) * 16, 12 - q * 1.45 + Math.sin(q * 1.7) * 2.2 + (q > 9 ? (q - 9) ** 2 * 2.2 : 0)]; [f.x, f.y] = t < 0 ? [0, 15] : at(t); const [ax, ay] = at(t + 0.05); f.a = Math.atan2(ay - f.y, ax - f.x); if (t > 13) f.y = 99;
    if (f.first && f.wait <= 0 && t > 1 && t < 10) { f.wait = 1.9; const p = g.aim(f.x, f.y); if (p) for (const q of [-0.25, 0, 0.25]) g.spit(f.x, f.y, Math.atan2(p.y - f.y, p.x - f.x) + q, 6.6, { kind: 'fire', r: 0.45 }); g.say('spit', { x: f.x, y: f.y }); }
  },
  local(g, f, e, m) {
    const h = HABIT[f.land ||= f.look.slice(6)], t = f.t, fire = (v, more) => { if (f.wait <= 0 && f.y > -1 && f.y < 10.5) { f.wait = 2.8; g.snipe(f, v, more); } };
    if (h === 'glide') { f.y -= 3.7 * m; f.x = f.x0 * 0.4 + Math.sin(t * 1.5) * 12; if (f.id % 3 === 0) fire(6.5); }
    if (h === 'swing') { f.top = (f.top ?? 13) - 2.6 * m; const a = Math.sin(t * 2.1 + f.ph) * 1.05; f.a = a; f.x = f.x0 * 0.75 + Math.sin(a) * 6; f.y = f.top - Math.cos(a) * 6 + 5; if (f.id % 2) fire(6, { kind: 'stone' }); }
    if (h === 'zap') { hover(f, g, 6.6 + Math.sin(f.id) * 1.2, e, 8.5); if (!f.beam) f.x = clamp(f.x + Math.sin(t * 0.9 + f.id) * 3.4 * e, -18, 18); if (!f.beam && f.wait <= 0 && t < 7.5 && f.y < 9.5) { f.beam = { warn: 1.2, on: 0.4, a: DOWNWARD, fix: true }; g.say('lock', { x: f.x, y: f.y }); } g.glare(f, e, 2.2); }
    if (h === 'hop') { const c = (t + f.ph) % 1.5; f.y -= (c < 0.45 ? 11.6 : 0.6) * m; f.warn = c > 1.1; if (c < 0.06 && f.y < 8 && f.hopAt !== Math.floor(t + f.ph)) { f.hopAt = Math.floor(t + f.ph); f.side = -f.side; } f.x = clamp(f.x + (c < 0.45 ? f.side * 6 : 0) * m, -18, 18); }
    if (h === 'orbit') { f.mid = (f.mid ?? f.y) - 2.7 * m; const a = t * 2.4 + f.ph * 2.2; f.x = f.x0 * 0.6 + Math.cos(a) * 4.6; f.y = f.mid + Math.sin(a) * 3.4; if (f.id % 4 === 0) fire(6.5); }
    if (h === 'lob') { hover(f, g, 7 + Math.sin(f.id * 2) * 1.5, e, 8); f.x = clamp(f.x0 + Math.sin(t * 1.1 + f.id) * 4, -18, 18); if (f.wait <= 0 && f.y < 10 && t < 7.5) { f.wait = 2; g.snipe(f, 6.4, { kind: 'snow', r: 0.55 }); } }
    if (h === 'zigzag') { f.way ??= f.side; f.x += f.way * 9 * m; if (Math.abs(f.x) > 18) { f.x = clamp(f.x, -18, 18); f.way *= -1; } f.y -= 3 * m; }
    if (h === 'square') { const c = Math.floor((t + f.ph * 0.3) / 0.7) % 4; f.x = clamp(f.x + (c === 1 ? 10 : c === 3 ? -10 : 0) * f.side * m, -18, 18); f.y -= (c % 2 ? 0.4 : 6.5) * m; if (f.wait <= 0 && f.y > 0 && f.y < 10 && f.id % 2) { f.wait = 3; g.spit(f.x, f.y - 1, DOWNWARD, 6, { kind: 'bomb', r: 0.5 }); } }
    if (h === 'dash') { const c = (t + f.ph) % 1.6; f.warn = c > 1.15; f.x += f.side * (c < 0.5 ? 17 : 0.8) * m; f.y -= 1.9 * m; if (Math.abs(f.x) > 18 && t > 1.2) f.side = -Math.sign(f.x); }
    if (h === 'charge') { const p = g.aim(f.x, f.y); if (t < 1.5) { f.y = damp(f.y, 8.4, 3, e); if (p) f.x += clamp(p.x - f.x, -1, 1) * 5 * m; f.warn = t > 0.9; } else { f.warn = false; f.v = (f.v || 2) + 26 * e; f.y -= f.v * m; } }
    if (h === 'manta') { f.y -= 2.7 * m; f.x = clamp(f.x0 + Math.sin(t * 0.9 + f.ph) * 7, -18, 18); if (f.wait <= 0 && f.y > 0 && f.y < 10) { f.wait = 2.9; for (const q of [-0.35, 0, 0.35]) g.spit(f.x, f.y - 0.8, DOWNWARD + q, 5.8, { kind: 'spike' }); g.say('spit', { x: f.x, y: f.y }); } }
    if (h === 'roll') { f.vy0 = (f.vy0 ?? 0) - 15 * e; f.x += f.side * 7.2 * m; f.y += f.vy0 * m; const ground = 3 - t * 2.4; if (f.y < ground && f.vy0 < 0) { f.y = ground; f.vy0 = 7.5; g.say('bounce', { x: f.x, y: f.y }); } if (Math.abs(f.x) > 18 && t > 1) { f.side = -Math.sign(f.x); } }
    if (h === 'spiral') { f.y -= 3.3 * m; const r = 2 + t * 1.6; f.x = clamp(f.x0 * 0.6 + Math.cos(t * 2.6 + f.ph * 1.5) * r, -18.5, 18.5); }
    if (h === 'float') { f.vy0 = (f.vy0 ?? -2) - 5 * e; f.y += f.vy0 * m; f.x = clamp(f.x + f.side * 3.4 * m, -18, 18); if (Math.abs(f.x) >= 18) f.side *= -1; const ground = 6.5 - t * 1.9; if (f.y < ground && f.vy0 < 0) { f.y = ground; f.vy0 = 4.6; if (f.id % 2 === 0) fire(6); } }
  },
};

export const FALL = {
  jelly(g, f) { if (f.size > 1) for (const s of [-1, 1]) g.enter({ kind: 'jelly', x: f.x + s * 0.7, y: f.y, side: s * 5, size: f.size - 1, extra: true }); },
  mine(g, f, i) { g.bang(f, i, 3.4, 3); },
  dice(g, f) { const k = Math.floor(g.r() * 5); g.say('dice', { x: f.x, y: f.y, k }); if (k === 0) g.gift(f); else if (k === 1) for (let j = 0; j < 10; j++) g.coin(clamp(f.x + (g.r() - 0.5) * 9, -18, 18), f.y + g.r() * 4); else if (k === 2) for (const q of [-1.5, -0.5, 0.5, 1.5]) g.enter({ kind: 'bat', x: f.x + q * 2, y: f.y + 1, amp: 1, ph: q, extra: true }); else if (k === 3) g.bang(f, g.pilots[0].i, 7, 10); else { for (const b of g.bullets) if (!b.dead) { b.dead = true; g.coin(b.x, b.y); } } },
  dragon(g, f, i) { if (f.first) for (const q of g.foes) if (q.team === f.team && !q.dead) g.damage(q, 1e6, i, q.x, q.y); },
  balloon(g, f) { if (g.r() < 0.3) g.gift(f); },
};
