// Wolkenjäger: Die Kinder fliegen von unten nach oben, Schritte nach links und rechts steuern das Flugzeug. Es schießt von selbst,
// Boxen startet eine Rakete, Hüpfen zündet die Superbombe. Münzen kaufen in der Werkstatt neue Waffen, die alle von selbst wirken.
// Die Regeln stehen in sky-rules.js, die Level in sky-stages.js, die Ausrüstung in sky-gear.js, das Aussehen in sky-art.js.
import { THREE, bend, clamp, clay, Confetti, damp, dispose, fit, G, glow, mesh, part, rng, shiny, sun } from '../kit.js';
import { HEROES } from '../characters.js';
import { outcome, stageOf, unlockable } from '../stages.js';
import { workshop } from './sky-gear.js';
import { HABIT, NAMES } from './sky-foes.js';
import { BASE, H, Helm, MAXGUN, STAGES, Sky, TIME, TIMED, WAVES } from './sky-rules.js';
import { CHUNK, Crowd, EXTRAS, FLOOR, Orbs, SPEED, TILT, bubble, buddy, chief, chunks, clouds, fence, floor, foe, lance, landOf, missile, plane, ray, rock, saw, shell, spark, star, wave } from './sky-art.js';

const EYE = 42, FOV = (Math.atan(H / EYE) * 360) / Math.PI; // Abstand der Kamera zur Flugebene, dort ist das Bild knapp 24 hoch
const COLORS = { bat: ['#b58bff', '#7b4dd8'], disc: ['#ff5d7a', '#8ff0ff'], wasp: ['#ffc21f', '#fff3a0'], puff: ['#3fffc8', '#ff8a1f'], bomber: ['#ff8a1f', '#93a7dc'], gold: ['#ffd21f', '#ffffff'], tower: ['#ff6a4a', '#aeb8d6'], block: ['#2f9ad8', '#c8f0ff'], chip: ['#2f9ad8', '#c8f0ff'], snake: ['#4fc05a', '#ffd23d'], ghost: ['#2fb87a', '#c8ffe6'], swarm: ['#ff8a2a', '#ffc23d'], keg: ['#ff4a2a', '#ffd23d'], turtle: ['#3fb86a', '#ffd88a'], eye: ['#ff2d4a', '#8a90c8'], thief: ['#8a5af0', '#ffffff'], carrier: ['#7a62d0', '#9affd8'], hunter: ['#ff3d4a', '#5a6088'], tank: ['#8aac5a', '#ff8a1f'], mini: ['#ffb02e', '#ff3d6e'],
  goose: ['#8a94b0', '#ffffff'], balloon: ['#ff3d5a', '#ffe9c4'], boomer: ['#ff8a1f', '#2fb8d8'], mole: ['#8a5a34', '#ffd23d'], train: ['#ff5a2a', '#ffd23d'], wizard: ['#8a5af0', '#ffe14a'], dice: ['#ff3d6e', '#ffffff'], mine: ['#ff7a1a', '#8a92b0'], jelly: ['#3fd860', '#b8ffc0'], drummer: ['#9a6ad8', '#ff3d5a'], hive: ['#ffb02e', '#ffe9a0'], medic: ['#5aff8a', '#ffffff'], twins: ['#5a7aff', '#8fdcff'], dome: ['#2f9ac0', '#5affff'], squid: ['#c84a9a', '#ff9ad0'], dragon: ['#ff4a3a', '#ffd23d'], local: ['#ffb02e', '#ffffff'] }, HEAVY = ['bomber', 'carrier', 'mini', 'balloon', 'dome', 'hive', 'drummer'];
const LOCAL = { insel: '#ff3d4a', wald: '#a86a40', wolken: '#6f7ba6', lava: '#ff7a1a', sterne: '#7dff9a', eis: '#8fc8ff', wueste: '#1fa8b8', stadt: '#c8904a', geister: '#ff8a1f', festung: '#6a7088', koralle: '#4a5ad8', zucker: '#ff6ab0', pilz: '#ff2f3f', schrott: '#d89a3a', mond: '#8a7ae0' };
const SHOT = { spike: '#b04aff', shard: '#1f9aff', magic: '#d04aff', fire: '#ff5a1f', snow: '#5ac0ff' };
// Haltung der Gegner mit besonderem Verhalten: g ist die Figur, o ihre Teile, f der Gegner, t die Zeit. Rückgabe: Vergrößerung
const POSE = {
  goose: (g, o, f) => { g.rotation.z = clamp(f.vx * 0.05, -0.8, 0.8); }, balloon: (g, o, f, t) => { g.rotation.z = Math.sin(t * 1.4 + f.id) * 0.1; }, boomer: (g, o, f, t) => { g.rotation.z = -t * 11 * f.side; },
  train: (g, o, f, t) => { g.scale.x = f.side; g.rotation.z = f.calm ? Math.sin(f.t * 5) * 0.4 : Math.sin(t * 9 + f.id) * 0.05 - f.side * 0.12; g.position.y += Math.sin(t * 7 + f.id) * 0.1; }, wizard: (g, o, f, t) => { g.rotation.z = Math.sin(t * 2) * 0.1; return f.jump < 0.28 ? Math.max(0.05, f.jump / 0.28) : Math.min(1, (2.12 - f.jump) * 5); },
  dice: (g, o, f, t) => { g.rotation.set(t * 1.7 + f.id, t * 1.3, 0.3); }, mine: (g, o, f, t) => { g.rotation.z = t * 0.9 + f.id; }, jelly: (g, o, f, t) => { const s = Math.sin(t * 7 + f.id) * 0.09; o.body.scale.set(1 + s, 1 - s, 1); }, drummer: (g, o, f, t) => { g.position.y += Math.abs(Math.sin(t * 7)) * 0.25; },
  hive: (g, o, f, t) => { g.rotation.z = Math.sin(t * 2.4) * 0.1; }, medic: (g, o, f, t) => { g.rotation.z = clamp(f.vx * 0.04, -0.3, 0.3); }, dome: (g, o, f, t) => { g.rotation.y = Math.sin(t * 1.2) * 0.4; }, squid: (g, o, f, t) => { const s = Math.sin(t * 5 + f.id) * 0.1; o.body.scale.set(1 - s, 1 + s, 1); g.rotation.z = clamp(f.vx * 0.04, -0.3, 0.3); }, dragon: (g, o, f) => { g.rotation.z = (f.a ?? -Math.PI / 2) + Math.PI / 2; g.position.z = f.first ? 0.4 : -f.ph * 0.05; return 1 - Math.max(0, f.ph - 1.2) * 0.5; },
  local: (g, o, f, t) => { const h = HABIT[f.look.slice(6).split('*')[0]], roll = h === 'roll' ? t * -6 * f.side : 0; if (h === 'swing') g.rotation.z = (f.a || 0) * 0.9; else if (h === 'glide' || h === 'zigzag' || h === 'spiral') g.rotation.z = clamp(f.vx * 0.05, -0.9, 0.9); else if (h === 'dash' || h === 'manta' || h === 'float') g.rotation.z = clamp(f.vx * 0.03, -0.4, 0.4); else if (h === 'charge') g.rotation.z = Math.sin(t * 9 + f.id) * (f.warn ? 0.25 : 0.05); if (roll) (o.spin || o.body).rotation.z = roll; else if (o.spin) o.spin.rotation.z = t * 5; },
};
const GOT = { gun: 'FEUERKRAFT!', rocket: 'RAKETEN!', shield: 'SCHILD!', drone: 'BEGLEITER!', bomb: 'SUPERBOMBE!', heart: 'EIN HERZ!', freeze: 'EISZEIT!', double: 'DOPPELTE MÜNZEN!', giant: 'RIESE!', rainbow: 'REGENBOGEN!', storm: 'GEWITTER!' };
const SAY = { gun: 'Mehr Feuerkraft!', rocket: 'Raketen!', shield: 'Schild!', drone: 'Dein Begleiter ist da!', bomb: 'Superbombe!', heart: 'Ein Herz für dich!', freeze: 'Alles eingefroren!', double: 'Doppelte Münzen!', giant: 'Du bist ein Riese!', rainbow: 'Regenbogenstrahl!', storm: 'Blitzgewitter!' }; // say('…') spielt diese Sätze
const BEAMS = { ray: '#ff3dc8', twin: '#2fd8ff', rainbow: '#ffffff' };

const t0 = (g) => g.t - (g.told ?? -9) > 2.4; // Ansagen für neue Gegner nicht übereinander

export default class SkyGame {
  static id = 'sky'; static title = 'Wolkenjäger'; static song = 'sky1'; static shared = true;
  static lobby = (app, id, next) => workshop(app, stageOf(id), next);
  static how = [['side', 'Geh nach links und rechts'], ['punch', 'Box: Rakete!'], ['jump', 'Hüpf: Superbombe!']];

  constructor(app, id = 's1') {
    this.app = app; const n = (this.n = stageOf(id)), L = (this.land = landOf(STAGES[n - 1].land)), s = (this.scene = new THREE.Scene()); this.song = `sky${n}`; app.sound.heat = 0.1 + ((n - 1) % 10) / 14;
    this.sky = new Sky(rng(1 + Math.floor(Math.random() * 1e6)), n, { players: app.count, easy: app.easy, lives: app.set.lives, own: app.store.get('sky.gear', {}) });
    s.background = new THREE.Color(L.fog); s.fog = new THREE.Fog(L.fog, 66, 98); this.light = sun(s, { sky: L.sky, ground: L.ground, color: L.sun, power: 2.4, ambient: 1.5 }); this.light.d.castShadow = false; this.light.d.position.set(-9, 12, 16);
    this.land3 = new THREE.Group(); this.land3.rotation.x = -TILT; this.land3.position.set(0, -2.6, FLOOR); s.add(this.land3); this.floor = floor(L); this.land3.add(this.floor);
    this.made = chunks(L, n); const soil = clay.clone(); soil.color = new THREE.Color(L.tint); this.tiles = [0, 1, 2].map((k) => { const t = this.made[k].map((g, j) => { if (!g) return null; const m = new THREE.Mesh(g, [soil, glow][j]); m.frustumCulled = false; this.land3.add(m); return m; }); return t; });
    this.clouds = clouds(L); this.clouds.forEach((m, k) => { m.userData = { x: ((k * 37) % 64) - 32, y: (k * 17) % 64, s: 12 + (k * 7) % 12, v: 12 + (k % 3) * 3.2 }; s.add(m); });
    const dark = new THREE.MeshBasicMaterial({ color: '#0a0820', transparent: true, opacity: L.stars ? 0 : 0.26, depthWrite: false }); this.shades = Array.from({ length: 46 }, () => { const m = new THREE.Mesh(this.disk ||= new THREE.CircleGeometry(1, 20), dark); m.visible = false; this.land3.add(m); return m; });
    this.pl = this.sky.pilots.map((p) => {
      const m = app.tracker.players[p.i], g = plane(p.i), pals = [0, 1, 2].map(() => buddy(p.i)), ball = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 16), new THREE.MeshBasicMaterial({ color: '#46c8ff', transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending })); s.add(g, ball, ...pals); ball.visible = false;
      return { p, m, g, pals, ball, size: 1.08, helm: new Helm(app.count === 2), spin: 0, boxed: 0, bombed: 0, moved: 0, level: { n, tries: 1 } };
    });
    this.figs = new Map(); this.spare = {}; this.orbs = new Orbs(s); this.starsM = new Crowd(s, star(), shiny, 110); this.rocketsM = new Crowd(s, missile(), shiny, 120); this.hostile = new Crowd(s, missile('#3a2f4a', '#ff2d4a'), shiny, 16); this.rocksM = new Crowd(s, rock(), clay, 14); this.shellsM = new Crowd(s, shell(), shiny, 60);
    this.bubbles = [0, 1, 2, 3, 4, 5].map(() => { const b = bubble(); s.add(b); return b; }); this.ray = ray(); s.add(this.ray); this.fences = [0, 1, 2].map(() => { const f = fence(); s.add(f); return f; }); this.fx = new Confetti(s, 240, 34);
    const pool = (make, m) => Array.from({ length: m }, () => { const o = make(); s.add(o); o.visible = false; return o; }); this.lances = pool(lance, 8); this.sparksM = pool(spark, 26); this.waves = pool(wave, 6); this.saws = pool(saw, 6); this.aims = pool(spark, 8); this.domes = pool(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: '#1f8ab0', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); m.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 6, 48), new THREE.MeshBasicMaterial({ color: '#8ff6ff' }))); return m; }, 3); this.inks = pool(() => { const m = new THREE.MeshBasicMaterial({ color: '#1a0c2a', transparent: true, depthWrite: false, depthTest: false }), g = new THREE.Group(); for (const [x, y, r] of [[0, 0, 3], [2.5, 1, 1.7], [-2.4, 1.3, 1.9], [-1.6, -2.1, 1.6], [1.9, -1.9, 1.8], [3.7, -0.7, 0.8], [-3.9, -0.4, 0.9], [0.4, 3.3, 0.8]]) { const o = new THREE.Mesh(this.disk, m); o.position.set(x, y, 0); o.scale.setScalar(r); o.renderOrder = 5; g.add(o); } g.userData.m = m; return g; }, 6); this.met = new Set(app.store.get('sky.met', [])); this.quiet = {}; this.fx.gravity = 6;
    this.cam = new THREE.PerspectiveCamera(FOV, 1.78, 1, 200); this.t = 0; this.run = 0; this.shake = 0; this.over = false; this.end = 0; this.dark = 0;
  }

  update(dt, playing) {
    const t = (this.t += dt), G0 = this.sky, ui = this.app.ui, video = this.app.tracker.video, aspect = video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9, keys = this.app.tracker.keyboard;
    for (const q of this.pl) {
      const { p, m } = q; p.on = m.present; const e = m.take();
      p.in = !playing ? 0 : keys ? clamp(m.offset / 0.88, -1, 1) : m.present ? q.helm.read(m, aspect).x : p.in; if (!playing && m.present && !keys) q.helm.read(m, aspect, true);
      if (playing) for (const x of e) { if (x.type === 'punch' && G0.box(p.i, x.hand)) q.boxed++; if (x.type === 'jump' && G0.bomb(p.i)) q.bombed++; } q.moved = Math.max(q.moved, Math.abs(p.in));
    }
    if (playing && !G0.over) G0.step(dt); else if (!playing) for (const q of this.pl) { q.p.on = true; G0.fly(q.p, dt); }
    for (const e of G0.take()) this.on(e);
    if (playing) for (const q of this.pl) this.hud(q, t);
    if (playing && G0.state === 'waves') ui.clock(Math.max(1, Math.ceil(WAVES - G0.t))); if (G0.boss) ui.boss(G0.boss.chief.name, G0.boss.hp / G0.boss.max), ui.clock(Math.max(0, Math.ceil(G0.limit - (G0.boss.dead ? this.clockAt : (this.clockAt = G0.bossT)))));
    if (G0.over && playing) { this.end += dt; if (this.end > 0.4) this.over = true; }
    this.draw(dt, t);
  }

  hud(q, t) {
    const { p, m } = q, ui = this.app.ui, G0 = this.sky, i = p.i; ui.score(i, p.points); ui.level(i, this.n, G0.k); ui.hearts(i, p.hearts, G0.max); ui.combo(i, p.combo, 'Serie');
    const key = `${p.gun}/${p.bombs}/${p.layers}/${p.coins}`; if (q.key !== key) { q.key = key; const dots = (n, max, c) => Array.from({ length: max }, (_, k) => `<i class="${k < n ? c : ''}"></i>`).join(''); ui.p[i].sub.innerHTML = `<span>Feuer${dots(p.gun, MAXGUN, 'gun')}</span><span>Bomben${dots(p.bombs, G0.bags, 'bomb')}</span>${G0.has('shield') ? `<span>Schild${dots(p.layers, G0.has('shield'), 'layer')}</span>` : ''}<span>Münzen<b>${p.coins}</b></span>`; }
    const run = TIMED.filter((k) => p[k] > 0).sort((a, b) => p[a] - p[b])[0]; ui.badge(i, run ? EXTRAS[run][0] : '', run ? p[run] / TIME[run] : 0, run && EXTRAS[run][1]);
    // Kurze Hinweise, bis jede Bewegung einmal geklappt hat
    const age = G0.t; ui.cue(i, !m.present ? 'lost' : p.out > 0 ? '' : age > 2 && age < 8 && q.moved < 0.4 ? 'both' : age > 9 && !q.boxed && age % 9 < 3.5 ? 'missile' : G0.boss && !G0.boss.dead && G0.bossT > 5 && p.bombs && !q.bombed && G0.bossT % 8 < 3.5 ? 'bomb' : '');
  }

  // Töne, die sehr oft kommen, höchstens alle paar Zehntelsekunden
  soft(name, gap, v) { if (this.t < (this.quiet[name] || 0)) return; this.quiet[name] = this.t + gap; this.app.sound.play(name, v); }
  on(e) {
    const S = this.app.sound, ui = this.app.ui, fx = this.fx, { type, i, x, y } = e, q = this.pl[i], c = q && HEROES[i].color, solo = this.app.count === 1;
    if (type === 'shoot') { if ((this.pew = (this.pew || 0) + 1) % 2) S.play('pew', this.sky.pilots[i].gun / MAXGUN); fx.flash(q.p.x, q.p.y + 1.7, 0.4, i ? '#5affd8' : '#ffb03a', 0.55, 0.09); }
    if (type === 'hit') { if ((this.hits = (this.hits || 0) + 1) % 2) fx.sparks.burst(x, y, 0.8, e.boss ? 3 : 4, ['#ffffff', '#ffe14a'], 5, 0.8); if (e.boss && (this.tock = (this.tock || 0) + 1) % 4 === 0) S.play('tock'); }
    if (type === 'boom') {
      const big = HEAVY.includes(e.kind) || e.elite === 'riese', l = e.kind === 'local' ? [LOCAL[e.look.slice(6).split('*')[0]], '#ffffff'] : COLORS[e.kind]; if (e.elite === 'schatz') { S.play('sparkle'); fx.sparks.burst(x, y, 0.8, 24, ['#ffd21f', '#fff3a0'], 9, 1.4); } big ? S.play('boom') : this.soft('blast', 0.05); fx.flash(x, y, 1, l[0], big ? 5 : 2.8, 0.3); fx.ring(x, y, 0.6, l[1], big ? 5 : 2.6, false, 0.45); fx.burst(x, y, 0.5, big ? 44 : 16, [...l, '#ffffff', '#ffd21f'], big ? 9 : 6, big ? 1.8 : 1.2);
      for (let k = 0; k < (big ? 9 : 3); k++) fx.sparks.one(x + (Math.random() - 0.5) * 1.4, y + (Math.random() - 0.5) * 1.4, 0.2, (Math.random() - 0.5) * 3, -2 - Math.random() * 3, 0, '#ff7a2a', big ? 1 : 0.6, 0.7, 0);
      if (big) { this.shake = Math.max(this.shake, 0.5); if (solo) this.app.stop(0.05); } if (e.kind === 'gold') S.play('sparkle');
    }
    if (type === 'burst') { S.play('splat'); fx.flash(x, y, 1, '#3fffc8', 3, 0.3); fx.ring(x, y, 0.5, '#ff8a1f', 3, false, 0.4); }
    if (type === 'spit') S.play(e.big ? 'fire2' : 'spit'); if (type === 'drop') S.play('spit'); if (type === 'dive') S.play('swing');
    if (type === 'rocket') this.soft('launch', 0.25); if (type === 'ground') { fx.ring(x, -H + 0.7, 0.5, '#ff8a1f', 3, false, 0.4); this.shake = Math.max(this.shake, 0.25); }
    if (type === 'star') { S.play('coin', this.sum = ((this.sum || 0) + 1) % 6); fx.sparks.burst(x, y, 0.6, 5, ['#ffd21f', '#fff3a0'], 4, 1); }
    if (type === 'item') { const [, col] = EXTRAS[e.kind]; ui.pop(i, GOT[e.kind], col); ui.edge(i, col); S.play(e.kind === 'shield' ? 'shield' : 'turbo'); S.say(SAY[e.kind]); fx.ring(q.p.x, q.p.y, 0.6, col, 5, false, 0.6); fx.sparks.burst(q.p.x, q.p.y, 0.8, 24, [col, '#ffffff'], 8, 1.4); }
    if (type === 'streak') { ui.pop(i, `Serie ×${e.n}! +50`, '#ffd21f'); S.play('sparkle'); }
    if (type === 'parry') { ui.pop(i, e.left ? `Schild hält! Noch ${e.left}` : 'Schild hält!', '#7ad8ff'); ui.edge(i, '#46c8ff'); S.play('shield'); S.play('punch', 0.4); fx.ring(x, y, 0.8, '#46c8ff', 5, false, 0.5); }
    if (type === 'hurt' || type === 'out') { ui.peng(i, type === 'out' ? 100 : 30); S.play('peng'); this.app.jolt(0.8); this.shake = 0.8; q.spin = 1; fx.flash(x, y, 1, '#ff3d6e', 4, 0.35); fx.burst(x, y, 0.6, 30, [c, '#ff3d6e', '#ffd21f'], 8, 1.4); if (solo) this.app.stop(0.08); }
    if (type === 'out') { S.play('retry'); ui.pop(i, 'Reparatur!', '#46e6ff'); } if (type === 'back') { S.play('go'); fx.ring(q.p.x, BASE, 0.6, c, 5, false, 0.6); }
    if (type === 'bomb') { S.play('ko'); S.play('boom'); S.say('Superbombe!'); ui.pop(i, 'SUPERBOMBE!', '#e0c8ff'); this.app.jolt(1); this.shake = 1.2; fx.flash(x, y + 1, 1.5, '#7a3dff', 4, 0.35); for (let k = 0; k < 3; k++) fx.ring(x, y, 1 + k * 0.1, ['#6a4aff', '#a03dff', '#c88a10'][k], 13 + k * 7, false, 0.8 + k * 0.25); if (solo) this.app.stop(0.1); }
    if (type === 'boss' || type === 'next') { ui.banner(`${e.name}${e.rank ? ` ${e.rank}` : ''}!`); type === 'boss' ? S.say('Achtung, Endgegner!') : S.say('Achtung, da kommt noch einer!'); S.play('rumble'); S.play('level'); S.heat = 1; this.shake = 0.7; } if (type === 'rage') { ui.banner('Jetzt wird er wild!'); S.play('growl'); this.app.jolt(0.8); this.shake = 0.8; fx.ring(x, y, 1, '#ff3d6e', 9, false, 0.6); }
    if (type === 'fell') { S.play('ko'); S.play('boom'); S.play('cheer'); ui.banner('Einer weniger!'); this.app.jolt(1); this.shake = 1.3; this.bang = 1.7; }
    if (type === 'mini') { ui.banner('Ein Leibwächter!'); S.play('growl'); this.shake = 0.5; }
    // Waffen aus der Werkstatt
    if (type === 'plasma') this.soft('fire2', 0.4); if (type === 'pulse') this.soft('swing', 0.4); if (type === 'turret') this.soft('pew', 0.15, 1); if (type === 'zap') this.soft('zap', 0.3); if (type === 'beam') this.soft('rise', 0.5);
    if (type === 'splash') { fx.flash(x, y, 1, '#5aff7a', 3.6, 0.3); fx.ring(x, y, 0.6, '#b8ffb0', 3.8, false, 0.4); this.soft('splat', 0.2); } if (type === 'mine') { fx.flash(x, y, 1, '#ff9a2a', 2.6, 0.3); fx.ring(x, y, 0.4, '#ffd23d', 2.4, false, 0.35); this.soft('blast', 0.1); }
    if (type === 'bolt') { fx.flash(x, y, 1, '#ffe14a', 2.4, 0.22); this.soft('zap', 0.2); } if (type === 'jam') { S.play('rise'); fx.ring(x, y, 0.6, '#4a2478', 22, false, 0.8); }
    if (type === 'ice') { S.play('sparkle'); fx.ring(x, y, 0.6, '#1f5a78', 24, false, 0.8); } if (type === 'nova') { S.play('boom'); this.shake = Math.max(this.shake, 0.35); fx.ring(x, y, 0.6, '#c87a1a', e.r, false, 0.45); fx.sparks.burst(x, y, 0.8, 30, ['#ffd21f', '#ff7a2a', '#ffffff'], 16, 1.4); }
    if (type === 'fixed') { ui.pop(i, 'Repariert! Ein Herz', '#7dff9a'); S.play('shield'); fx.ring(x, y, 0.6, '#7dff9a', 4, false, 0.5); } if (type === 'chop') { fx.sparks.burst(x, y, 0.8, 5, ['#ffd23d', '#ffffff'], 7, 0.9); this.soft('tock', 0.08); }
    // Neue Gegner
    if (type === 'clank') { fx.sparks.burst(x, y, 0.8, 4, ['#c8ffd8', '#ffffff'], 6, 0.7); this.soft('tock', 0.12); } if (type === 'bang') { S.play('boom'); this.shake = Math.max(this.shake, 0.4); fx.flash(x, y, 1, '#ff7a1a', e.r + 0.6, 0.35); fx.ring(x, y, 0.6, '#ffd23d', e.r, false, 0.45); }
    if (type === 'met' && !this.met.has(e.name) && t0(this) && NAMES[e.name]) { this.told = this.t; this.met.add(e.name); this.app.store.set('sky.met', [...this.met]); ui.banner(`Neu: ${NAMES[e.name]}`, true); }
    if (type === 'drum') { this.soft('tock', 0.3); fx.ring(x, y, 1, '#8a3ab8', 5, false, 0.4); } if (type === 'spell') { this.soft('sparkle', 0.4); fx.ring(x, y, 0.5, '#d04aff', 3, false, 0.35); } if (type === 'poof') { this.soft('swing', 0.2); fx.flash(x, y, 1, '#8a4aff', 2.4, 0.25); fx.sparks.burst(x, y, 0.8, 12, ['#ffe14a', '#d04aff', '#ffffff'], 6, 1.1); }
    if (type === 'ink') { this.soft('splat', 0.3); fx.burst(x, y, 0.6, 10, ['#2a1440', '#c84a9a'], 5, 1.2); } if (type === 'dice') { S.play('sparkle'); ui.banner(['Glück! Ein Extra', 'Glück! Münzregen', 'Oh nein, Flatterlinge!', 'Kawumm!', 'Alle Schüsse werden Münzen!'][e.k], true); }
    if (type === 'steal') { this.soft('squeak', 0.2, 0); fx.sparks.burst(x, y, 0.6, 5, ['#8a5af0', '#ffd21f'], 5, 1); } if (type === 'lock') this.soft('warn', 0.4); if (type === 'snap') { this.soft('zap', 0.1); this.shake = Math.max(this.shake, 0.25); } if (type === 'fire') this.soft('launch', 0.2);
    if (type === 'popped') { fx.flash(x, y, 1, '#ff8a1f', 1.8, 0.25); fx.sparks.burst(x, y, 0.8, 8, ['#ff8a1f', '#ffd21f'], 7, 1); this.soft('blast', 0.08); }
    if (type === 'crack') { S.play('splat'); fx.ring(x, y, 0.5, '#7ae0ff', 3, false, 0.4); fx.sparks.burst(x, y, 0.8, 12, ['#7ae0ff', '#ffffff'], 6, 1); } if (type === 'wall') S.play('warn');
    if (type === 'pass') { ui.pop(i, 'Durch! +20', '#7dff9a'); S.play('sparkle'); fx.ring(x, y, 0.5, '#7dff9a', 3.4, false, 0.4); }
    if (type === 'rain') S.play('warn'); if (type === 'charge') S.play('rise'); if (type === 'laser') { S.play('zap'); this.shake = 0.6; }
    if (type === 'won') { S.play('ko'); S.play('cheer'); ui.banner('Besiegt!'); S.say('Endgegner besiegt!'); this.app.jolt(1); this.shake = 1.4; this.bang = 1.7; if (solo) this.app.stop(0.12); else this.app.slowmo(0.4, 0.5); this.pl.forEach((k) => { ui.pop(k.p.i, 'Bonus +300', '#ffd21f'); ui.edge(k.p.i, '#ffd21f'); }); }
  }

  // Punkt auf dem Boden, der im Bild genau hinter (x, y) der Flugebene liegt. Liefert seitlich, vorwärts und die Vergrößerung.
  below(x, y) { const s = Math.sin(TILT), c = Math.cos(TILT), k = (s * -2.6 + c * (FLOOR - EYE)) / (s * y - c * EYE), py = y * k, pz = EYE - EYE * k; return [x * k, (py + 2.6) * c - (pz - FLOOR) * s, k]; }
  shade(x, y, r) { const m = this.shades[this.sh++]; if (!m) return; const [a, b, k] = this.below(x + 1.4, y - 1.6); m.visible = true; m.position.set(a, b, 0.6); m.scale.set(r * k, r * k * 0.8, 1); }

  draw(dt, t) {
    const G0 = this.sky, L = this.land, fx = this.fx; this.cold = damp(this.cold || 0, G0.frozen ? 1 : G0.slow > 0 ? 0.5 : 0, 5, dt); this.run += SPEED * dt * (1 - this.cold * 0.6); this.light.hemi.color.set(L.sky).lerp(this.icy ||= new THREE.Color('#5ac8ff'), this.cold * 0.8); const u = this.floor.material.uniforms; u.run.value = this.run; u.t.value = t;
    this.tiles.forEach((l, k) => { const at = (((k * CHUNK - this.run) % (CHUNK * 3)) + CHUNK * 3) % (CHUNK * 3) - CHUNK * 1.3; l.forEach((m) => { if (m) m.position.y = at; }); });
    this.clouds.forEach((m) => { const c = m.userData, y = (((c.y - this.run / SPEED * c.v) % 66) + 66) % 66 - 33; m.position.set(c.x, y, -7); m.scale.set(c.s * 1.5, c.s, 1); });
    if (L.flash) { this.next = (this.next ?? 3) - dt; if (this.next < 0) { this.next = 3 + Math.random() * 4; this.dark = 1; this.app.sound.play('thunder'); } this.dark = Math.max(0, this.dark - dt * 2.4); const k = this.dark * (0.6 + 0.4 * Math.sin(t * 60)); this.light.hemi.intensity = 1.5 + k * 1.6; u.heat.value = L.heat + k * 2.2; }
    this.sh = 0; this.orbs.begin(); const crowds = [this.starsM, this.rocketsM, this.hostile, this.rocksM, this.shellsM]; for (const c of crowds) c.begin(); let nl = 0, ns = 0, nw = 0, nb = 0, nd = 0;

    for (const q of this.pl) { // Flugzeuge
      const { p, m, g } = q, { tilt, flame, h } = g.userData, out = p.out > 0; q.spin = Math.max(0, q.spin - dt * 1.6); const e = q.spin ** 2 * (3 - 2 * q.spin), won = G0.boss?.dead;
      g.position.set(p.x, p.y + Math.sin(t * 2.6 + p.i) * 0.12, 0); q.size = damp(q.size, p.giant > 0 && !out ? 2.3 : 1.08, 6, dt); g.scale.setScalar(q.size); g.visible = p.y > -17 && (p.guard <= 0 || out || G0.t < 2 || Math.sin(t * 28) > -0.35); tilt.rotation.set(0, 0, clamp(-p.vx * 0.035, -0.65, 0.65) + (out ? t * 5 : e * Math.PI * 2)); tilt.rotation.y = clamp(-p.vx * 0.012, -0.3, 0.3);
      won ? h.cheer(dt, t) : h.mimic(dt, m, t, true); h.hips.position.y = Math.max(0.5, h.hips.position.y); flame.scale.set(1, 1, 1 + Math.sin(t * 47 + p.i) * 0.22);
      if (Math.random() < dt * 40) fx.sparks.one(p.x + (Math.random() < 0.5 ? -1 : 1), p.y - 1.5 * q.size, -0.2, 0, -13, 0, p.i ? '#3affe0' : '#ff8a1f', 0.3, 0.35, 0); if (out && Math.random() < dt * 40) fx.sparks.one(p.x, p.y, 0.5, (Math.random() - 0.5) * 4, 3, 0, '#ff5a1f', 0.8, 0.8, 0);
      q.ball.visible = !out && (p.shield > 0 ? p.shield > 3 || Math.sin(t * 16) > 0 : p.layers > 0); q.ball.material.opacity = p.shield > 0 ? 0.26 : 0.06 + p.layers * 0.04; q.ball.position.copy(g.position); q.ball.scale.setScalar(q.size + Math.sin(t * 4) * 0.03);
      const pals = out ? [] : G0.pals(p); q.pals.forEach((o, k) => { const at = pals[k]; o.visible = !!at && (k < pals.length - 1 || !(p.drone > 0) || p.drone > 3 || Math.sin(t * 16) > 0); if (at) { o.position.set(at[0], at[1], 0.3); o.rotation.set(0, Math.sin(t * 3 + k) * 0.5, Math.sin(t * 4 + k) * 0.2); } });
      if (!out) { for (const b of p.beams) { const o = this.lances[nl++]; if (!o) break; const y0 = p.y + 1.6, wide = b.r * 2.3 * (1 + Math.sin(t * 46 + b.x) * 0.08); o.visible = true; o.position.set(p.x + b.x, (y0 + H + 2) / 2, 0.45); o.scale.set(wide, H + 2 - y0, 1); const w = o.material.uniforms; w.c.value.set(BEAMS[b.kind]); w.t.value = t; w.k.value = b.kind === 'rainbow' ? 2 : 1; } for (const [x, y] of G0.saws(p)) { const o = this.saws[nb++]; if (o) { o.visible = true; o.position.set(x, y, 0.5); o.rotation.z = -t * 15; } } }
      if (g.visible) this.shade(p.x, p.y, 2 * q.size);
    }

    // Gegner: Figuren werden wiederverwendet
    const seen = new Set(); for (const f of G0.foes) {
      const look = f.elite ? `${f.look}*${f.elite}` : f.look; seen.add(f.id); let o = this.figs.get(f.id); if (!o) { o = this.spare[look]?.pop() || foe(this.scene, look); this.figs.set(f.id, o); o.g.visible = true; }
      const g = o.g, grow = Math.min(1, f.t / 0.25), calm = f.warn ? 1 + Math.abs(Math.sin(t * 16)) * 0.22 : 1; let k = grow; g.position.set(f.x, f.y, 0); g.rotation.set(0, 0, 0); o.move(t + f.id, f.kind === 'wasp' ? 2 : f.kind === 'gold' ? 0.6 : 1); if (o.soft) o.soft.visible = !f.shut && !f.hid; if (f.kind === 'ghost') o.fade(!!f.faint); if (!f.faint) o.flash(f.hurt > 0 || (f.warn && Math.sin(t * 26) > 0.55));
      if (f.kind === 'tower' || f.kind === 'tank' || f.kind === 'mole') { const [a, b, s] = this.below(f.x, f.y), c = Math.cos(TILT), n = Math.sin(TILT); g.position.set(a, -2.6 + b * c, FLOOR - b * n); g.rotation.x = -TILT; k = s; const p = o.spin && G0.aim(f.x, f.y); if (p) o.spin.rotation.z = Math.atan2(p.y - f.y, p.x - f.x) + Math.PI / 2; }
      else { g.scale.x = 1; const pose = POSE[f.kind]; if (pose) k *= (pose(g, o, f, t) ?? 1) * (f.kind === 'local' ? calm : 1); if (f.kind === 'wasp') { g.rotation.z = (f.a ?? -Math.PI / 2) + Math.PI / 2; k *= calm; } if (f.kind === 'puff') k *= (f.warn ? 1.15 : 0.9) * calm; if (f.kind === 'disc') g.rotation.z = Math.sin(t * 3 + f.id) * 0.22; if (f.kind === 'chip') g.rotation.z = t * 3 * f.side; if (f.kind === 'block') g.rotation.set(Math.sin(t * 1.3 + f.id) * 0.2, Math.sin(t + f.id) * 0.4, Math.sin(t * 1.7 + f.id) * 0.2); if (f.kind === 'ghost') g.rotation.z = Math.sin(t * 2.6 + f.id) * 0.16; if (f.kind === 'snake') { g.rotation.z = clamp(f.vx * 0.09, -0.6, 0.6); if (f.look === 'snakehead') g.position.z = 0.3; } if (f.kind === 'bat') g.rotation.z = clamp(f.vx * 0.05, -0.4, 0.4); if (f.kind === 'bomber' || f.kind === 'carrier' || f.kind === 'hunter') g.rotation.y = clamp(f.vx * 0.06, -0.4, 0.4); if (f.kind === 'swarm') g.rotation.z = clamp(f.vx * 0.05, -0.7, 0.7); if (f.kind === 'keg') g.rotation.z = Math.sin(t * 3 + f.id) * 0.3; if (f.kind === 'thief') g.rotation.z = clamp(f.vx * -0.04, -0.4, 0.4); if (f.kind === 'turtle') { g.rotation.z = Math.sin(t * 1.8 + f.id) * 0.15; if (f.shut) k *= 0.94 + Math.sin(t * 9) * 0.03; } if (f.kind === 'mini') { k *= 0.66; if (Math.random() < dt * 14) fx.sparks.one(f.x + (Math.random() - 0.5) * 3, f.y + 1.5, -0.3, 0, 4, 0, '#ff5a3a', 0.6, 0.6, 0); }
        if (f.beam && this.aims[nw]) { const o = this.aims[nw++], hot = f.beam.warn <= 0, len = 34, w = o.material.uniforms; o.visible = hot || f.beam.warn > 0.6 || Math.sin(t * 40) > -0.3; o.rotation.z = f.beam.a - Math.PI / 2; o.position.set(f.x + Math.cos(f.beam.a) * len / 2, f.y + Math.sin(f.beam.a) * len / 2, 0.6); o.scale.set(hot ? 7 : 1.5, len, 1); w.c.value.set(f.beam.fix ? '#ffd21f' : '#ff2348'); w.t.value = t; w.k.value = 1; }
        if (f.kind === 'gold') { g.rotation.y = Math.sin(t * 2.4) * 0.5; if (Math.random() < dt * 14) fx.sparks.one(f.x + (Math.random() - 0.5) * 2, f.y + (Math.random() - 0.5) * 2, 0.6, 0, 1, 0, '#ffe14a', 0.3, 0.5, 0); } this.shade(f.x, f.y, f.r); }
      const line = (x0, y0, x1, y1, c, wide, zag) => { const o = this.sparksM[ns++]; if (!o) return; const w = o.material.uniforms; o.visible = true; o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.7); o.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; o.scale.set(wide, Math.hypot(x1 - x0, y1 - y0), 1); w.c.value.set(c); w.t.value = t; w.k.value = zag; };
      if (f.kind === 'medic') for (const q of f.heals || []) if (!q.dead) line(f.x, f.y - 0.6, q.x, q.y, '#2fd86a', 1.3 + Math.sin(t * 12) * 0.3, 1);
      if (f.kind === 'twins' && f.side < 0 && !f.alone && f.mate) line(f.x + 1.2, f.y, f.mate.x - 1.2, f.mate.y, '#5a8aff', 2.8, 2);
      if (f.kind === 'dome' && this.domes[nd]) { const o = this.domes[nd++]; o.visible = true; o.position.set(f.x, f.y, 0); o.scale.setScalar(4.4 * grow * (1 + Math.sin(t * 5) * 0.015)); o.material.opacity = f.hurt > 0 ? 0.6 : 0.3; }
      if (f.elite && Math.random() < dt * 26) { const c = { riese: '#ff3d6e', panzer: '#c8d8f0', blitz: '#ffe14a', bombe: '#ff5a1f', schatz: '#ffd21f' }[f.elite]; fx.sparks.one(f.x + (Math.random() - 0.5) * f.r * 1.6, f.y + (Math.random() - 0.3) * f.r * 1.6, 0.6, 0, f.elite === 'blitz' ? 7 : 2, 0, c, 0.45, 0.5, 0); }
      if (f.elite === 'bombe') { k *= 1 + Math.sin(t * 13) * 0.07; } k *= f.big || 1; g.scale.set(k * (g.scale.x < 0 ? -1 : 1), k, k);
    }
    for (let j = nd; j < 3; j++) this.domes[j].visible = false; this.inks.forEach((o, j) => { const q = G0.inks[j]; o.visible = !!q; if (q) { o.position.set(q.x, q.y, 1.4); o.rotation.z = q.id; o.scale.setScalar(Math.min(1, 0.15 + q.t * 1.6)); o.userData.m.opacity = 0.88 * Math.min(1, (4.5 - q.t) * 1.4); } });
    for (const [id, o] of this.figs) if (!seen.has(id)) { o.g.visible = false; o.fade(false); o.flash(false); (this.spare[o.key] ||= []).push(o); this.figs.delete(id); }
    const b = G0.boss; if (b) {
      const name = `${b.chief.id}${b.chief.rank ? `:${b.chief.rank}` : ''}`; if (this.chiefName !== name + G0.stage) { if (this.chief) this.chief.g.visible = false; this.chief = chief(this.scene, name); this.chiefName = name + G0.stage; } const g = this.chief.g, d = b.dead ? b.gone : 0; this.chief.move(t, 0.5); this.chief.flash(b.hurt > 0 && !b.dead || (b.laser?.warn > 0 && Math.sin(t * 24) > 0.6)); g.position.set(b.x + (b.dead ? Math.sin(t * 60) * 0.3 : 0), b.y - d * d * 0.8, 0); g.rotation.set(0.12, Math.sin(t * 1.1) * 0.22, Math.sin(t * 1.6) * 0.06 + d * 0.35); g.scale.setScalar(1.18 * (b.rage && !b.dead ? 1.04 + Math.sin(t * 9) * 0.03 : 1) * Math.max(0.01, 1 - Math.max(0, d - 1.3) * 1.6)); g.visible = d < 1.9;
      if (g.visible) this.shade(b.x, b.y, 3.9); if (b.rage && !b.dead && Math.random() < dt * 22) fx.sparks.one(b.x + (Math.random() - 0.5) * 5, b.y + 1.5, -0.4, 0, 5, 0, '#ff5a3a', 0.8, 0.7, 0);
      if (b.dead && G0.stage + 1 < G0.line.length && d > 1.9) this.bang = 0; if (b.dead && this.bang > 0) { this.bang -= dt; this.puffs = (this.puffs || 0) - dt; if (this.puffs < 0) { this.puffs = 0.13; const x = b.x + (Math.random() - 0.5) * 6, y = b.y + (Math.random() - 0.5) * 4.5; this.app.sound.play('blast'); fx.flash(x, y, 2, '#ffb02e', 3.5, 0.3); fx.burst(x, y, 1.5, 18, ['#ff3d6e', '#ffd21f', '#46e6ff', '#ffffff'], 9, 1.6); } if (this.bang <= 0) { this.app.sound.play('boom'); this.app.jolt(1); this.shake = 1.2; fx.flash(b.x, b.y, 2, '#ffffff', 13, 0.5); fx.ring(b.x, b.y, 1, '#ffd21f', 16, false, 0.8); fx.burst(b.x, b.y, 1, 120, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a'], 15, 2.2); } }
    }
    const l = b?.laser, r = this.ray; r.visible = !!l; if (l) { const on = l.warn <= 0, y0 = b.y - 1.9; r.material.uniforms.k.value = on ? 1 : 0; r.material.uniforms.t.value = t; r.position.set(b.x, (y0 - 18) / 2, 0.6); r.scale.set(on ? 4.2 + Math.sin(t * 50) * 0.3 : 0.5 + Math.abs(Math.sin(t * 13)) * 0.7, y0 + 18, 1); if (on && Math.random() < dt * 60) fx.sparks.one(b.x + (Math.random() - 0.5) * 3, -H + Math.random() * 7, 1, (Math.random() - 0.5) * 9, 6, 0, '#ff7ac8', 0.5, 0.5, 4); }

    // Geschosse, Raketen, Sterne, Extras
    let np = 0; for (const s of G0.shots) {
      if (s.kind === 'mini') { this.rocketsM.put(s.x, s.y, 0.4, 0, 0, -Math.atan2(s.vx, 40), 0.72); if (Math.random() < dt * 24) fx.sparks.one(s.x, s.y - 0.6, 0.2, 0, -3, 0, '#ff9a3a', 0.3, 0.25, 0); }
      else if (s.kind === 'plasma') { const k = 1.7 + Math.sin(t * 20) * 0.14; this.orbs.put(s.x, s.y, k, k, '#3fe06a'); if (Math.random() < dt * 40) fx.sparks.one(s.x + (Math.random() - 0.5), s.y - 0.8, 0.4, 0, -3, 0, '#7dff9a', 0.4, 0.4, 0); }
      else if (s.kind === 'pulse') { const o = this.waves[np++]; if (o) { o.visible = true; o.position.set(s.x, s.y - 0.6, 0.5); o.scale.set(s.wide * 2.5, 2.8, 1); o.material.uniforms.c.value.set('#ff5ae0'); } }
      else if (s.kind === 'track') this.orbs.put(s.x, s.y, 0.2, 0.75, '#ffe14a', Math.atan2(s.vy, s.vx) - Math.PI / 2);
      else this.orbs.put(s.x, s.y, s.big ? 0.42 : 0.32, s.big ? 1.25 : 0.95, s.big ? '#ff4ab8' : s.i ? '#19e0b0' : '#ff9a1f', -s.vx * 0.024);
    }
    for (const m of G0.mines) { this.shellsM.put(m.x, m.y, 0.6 - m.t * 2, t * 4, t * 3 + m.id, 0, 1.1); this.orbs.put(m.x, m.y, 0.8, 0.8, '#ffb02e', 0, 0); }
    for (const a of G0.arcs) for (let k = 1; k < a.pts.length; k++) { const o = this.sparksM[ns++]; if (!o) break; const [x0, y0] = a.pts[k - 1], [x1, y1] = a.pts[k], w = o.material.uniforms, laser = a.kind === 'turret'; o.visible = true; o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.7); o.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; o.scale.set(laser ? 1.4 : 2.6, Math.hypot(x1 - x0, y1 - y0), 1); w.c.value.set(laser ? '#2fd8ff' : a.kind === 'bolt' ? '#ffe14a' : '#7a9aff'); w.t.value = t + k; w.k.value = laser ? 1 : 2; }
    for (const [l, k] of [[this.lances, nl], [this.sparksM, ns], [this.waves, np], [this.saws, nb], [this.aims, nw]]) for (let j = k; j < l.length; j++) l[j].visible = false;
    for (const s of G0.bullets) {
      if (s.kind === 'rock') { this.rocksM.put(s.x, s.y, 0, t * 4 + s.id, t * 3, 0, 1); if (s.y > 7.8) { this.orbs.put(s.x, 7.3, 0.75, 0.75, Math.sin(t * 22) > 0 ? '#ff2348' : '#ffb02e'); this.orbs.put(s.x, 0, 0.3, 11.5, '#ff2348'); } else if (Math.random() < dt * 40) fx.sparks.one(s.x, s.y + 0.7, 0, (Math.random() - 0.5) * 2, 3, 0, '#ff7a1a', 0.7, 0.5, 0); }
      else if (s.kind === 'bomb') { this.orbs.put(s.x, s.y, 1, 1, '#ff5a1f', 0, -0.6); this.shellsM.put(s.x, s.y, 0.4, t * 5, t * 3 + s.id, 0, 1); }
      else if (s.kind === 'seek') { this.orbs.put(s.x, s.y, 0.95, 0.95, '#ff2d2d', 0, -0.4); this.hostile.put(s.x, s.y, 0.5, 0, 0, s.a - Math.PI / 2, 1.35); if (Math.random() < dt * 50) fx.sparks.one(s.x - Math.cos(s.a) * 0.9, s.y - Math.sin(s.a) * 0.9, 0.2, 0, 1, 0, '#c8a0b0', 0.5, 0.5, 0); }
      else if (s.kind === 'ice') { const k = 1.35 + Math.sin(t * 12) * 0.1; this.orbs.put(s.x, s.y, k, k, '#2fb0ff'); if (Math.random() < dt * 30) fx.sparks.one(s.x, s.y + 0.6, 0.4, (Math.random() - 0.5) * 2, 2, 0, '#c8f0ff', 0.4, 0.5, 0); }
      else if (s.kind === 'stone') { this.orbs.put(s.x, s.y, 0.95, 0.95, '#ff8a1f', 0, -0.5); this.rocksM.put(s.x, s.y, 0.3, t * 5, t * 4 + s.id, 0, 0.6); }
      else { const k = (s.r > 0.4 ? 1.05 : 0.72) + Math.sin(t * 18 + s.id) * 0.06; this.orbs.put(s.x, s.y, k, k, SHOT[s.kind] || '#ff2d6a'); }
    }
    this.fences.forEach((f, k) => { const w = G0.walls[k]; f.visible = !!w; if (w) { f.position.set(0, w.y, 0.2); f.userData.set(w.gaps, t); } });
    for (const s of G0.rockets) { this.rocketsM.put(s.x, s.y, 0.4, 0, 0, s.a - Math.PI / 2, 1); fx.sparks.one(s.x - Math.cos(s.a) * 0.6, s.y - Math.sin(s.a) * 0.6, 0.2, 0, -2, 0, '#ff9a3a', 0.4, 0.3, 0); }
    for (const s of G0.stars) this.starsM.put(s.x, s.y, 0.2, 0, t * 4 + s.id, 0, Math.min(1, s.t * 6 + 0.2));
    this.bubbles.forEach((g, k) => { const s = G0.items[k]; g.visible = !!s; if (s) { g.position.set(s.x, s.y, 0.8); g.userData.show(s.kind, t); } });
    for (let k = this.sh; k < this.shades.length; k++) this.shades[k].visible = false; this.orbs.end(); for (const c of crowds) c.end(); fx.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.2); const k = this.shake * 0.42; this.cam.position.set(Math.sin(t * 61) * k, Math.sin(t * 73) * k, EYE); this.cam.rotation.z = Math.sin(t * 47) * k * 0.012;
  }
  render(r) { bend.value.set(0, 0); const a = this.cam.aspect; this.cam.fov = fit(FOV, a); this.cam.updateProjectionMatrix(); r.render(this.scene, this.cam); }

  result() {
    const G0 = this.sky, n = this.n, won = G0.state === 'won', best = G0.medals, all = Math.round(G0.rate * 100), { title, say, next } = outcome(this.app, 'sky', n, STAGES.length, best), st = this.app.store;
    if (!this.paid) { this.paid = true; st.set('sky.coins', st.get('sky.coins', 0) + G0.coins); this.app.shop = null; } // Münzen bleiben auch, wenn der Endgegner entkommt
    return { title, say, next, team: true, winner: -1, rows: this.pl.map(({ p, level }) => ({ i: p.i, value: p.points, level, stars: best, extra: `${won ? '' : `${G0.boss?.chief.name || 'Der Endgegner'} ist entkommen. `}${p.kills} Abschüsse, ${p.hits}-mal Peng. ${this.pl.length > 1 ? 'Zusammen ' : ''}${all} % erwischt, ${G0.coins} Münzen. ${this.met.size} von ${Object.keys(NAMES).length} Gegnern entdeckt` })) };
  }
  dispose() { dispose(this.scene); }
}
unlockable(SkyGame, STAGES.map((l, k) => ({ name: l.name, img: `sky-tile-${k + 1}`, new: l.new })), { ask: 'Welcher Einsatz?', hints: (id) => [STAGES[stageOf(id) - 1].new, ...SkyGame.how.slice(1)] });
