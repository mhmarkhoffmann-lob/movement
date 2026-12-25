// Wolkenjäger: Die Kinder fliegen von unten nach oben, Schritte nach links und rechts steuern das Flugzeug. Es schießt von selbst,
// Boxen startet eine Rakete, Hüpfen zündet die Superbombe. Die Regeln stehen in sky-rules.js, das Aussehen in sky-art.js.
import { THREE, bend, clamp, clay, Confetti, damp, dispose, fit, G, glow, mesh, part, rng, shiny, sun } from '../kit.js';
import { HEROES } from '../characters.js';
import { outcome, stageOf, unlockable } from '../stages.js';
import { BASE, H, Helm, MAXBOMBS, MAXGUN, STAGES, Sky, TIME, WAVES } from './sky-rules.js';
import { CHUNK, Crowd, EXTRAS, FLOOR, LANDS, Orbs, SPEED, TILT, bubble, buddy, chief, chunks, clouds, fence, floor, foe, missile, plane, ray, rock, shell, star } from './sky-art.js';

const EYE = 32, FOV = (Math.atan(H / EYE) * 360) / Math.PI; // Abstand der Kamera zur Flugebene, dort ist das Bild genau 18 hoch
const COLORS = { bat: ['#b58bff', '#7b4dd8'], disc: ['#ff5d7a', '#8ff0ff'], wasp: ['#ffc21f', '#fff3a0'], puff: ['#3fffc8', '#ff8a1f'], bomber: ['#ff8a1f', '#93a7dc'], gold: ['#ffd21f', '#ffffff'], tower: ['#ff6a4a', '#aeb8d6'], block: ['#2f9ad8', '#c8f0ff'], chip: ['#2f9ad8', '#c8f0ff'], snake: ['#4fc05a', '#ffd23d'], ghost: ['#2fb87a', '#c8ffe6'] };
const GOT = { gun: 'FEUERKRAFT!', rocket: 'RAKETEN!', shield: 'SCHILD!', drone: 'BEGLEITER!', bomb: 'SUPERBOMBE!', heart: 'EIN HERZ!' };

export default class SkyGame {
  static id = 'sky'; static title = 'Wolkenjäger'; static song = 'sky1'; static shared = true;
  static how = [['side', 'Geh nach links und rechts'], ['punch', 'Box: Rakete!'], ['jump', 'Hüpf: Superbombe!']];

  constructor(app, id = 's1') {
    this.app = app; const n = (this.n = stageOf(id)), L = (this.land = LANDS[n - 1]), s = (this.scene = new THREE.Scene()); this.song = `sky${n}`; app.sound.heat = (n - 1) / 12;
    this.sky = new Sky(rng(1 + Math.floor(Math.random() * 1e6)), n, { players: app.count, easy: app.easy, lives: app.set.lives });
    s.background = new THREE.Color(L.fog); s.fog = new THREE.Fog(L.fog, 50, 76); this.light = sun(s, { sky: L.sky, ground: L.ground, color: L.sun, power: 2.4, ambient: 1.5 }); this.light.d.castShadow = false; this.light.d.position.set(-9, 12, 16);
    this.land3 = new THREE.Group(); this.land3.rotation.x = -TILT; this.land3.position.set(0, -2, FLOOR); s.add(this.land3); this.floor = floor(L); this.land3.add(this.floor);
    this.made = chunks(n); this.tiles = [0, 1, 2].map((k) => { const t = this.made[k].map((g, j) => { if (!g) return null; const m = new THREE.Mesh(g, [clay, glow][j]); m.frustumCulled = false; this.land3.add(m); return m; }); return t; });
    this.clouds = clouds(L); this.clouds.forEach((m, k) => { m.userData = { x: ((k * 37) % 50) - 25, y: (k * 13) % 48, s: 9 + (k * 7) % 9, v: 9 + (k % 3) * 2.5 }; s.add(m); });
    const dark = new THREE.MeshBasicMaterial({ color: '#0a0820', transparent: true, opacity: L.stars ? 0 : 0.26, depthWrite: false }); this.shades = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(this.disk ||= new THREE.CircleGeometry(1, 20), dark); m.visible = false; this.land3.add(m); return m; });
    this.pl = this.sky.pilots.map((p) => {
      const m = app.tracker.players[p.i], g = plane(p.i), pal = buddy(p.i), ball = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 16), new THREE.MeshBasicMaterial({ color: '#46c8ff', transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending })); s.add(g, pal, ball); ball.visible = false;
      return { p, m, g, pal, ball, helm: new Helm(app.count === 2), spin: 0, boxed: 0, bombed: 0, moved: 0, level: { n, tries: 1 } };
    });
    this.figs = new Map(); this.spare = {}; this.orbs = new Orbs(s); this.starsM = new Crowd(s, star(), shiny, 70); this.rocketsM = new Crowd(s, missile(), shiny, 40); this.rocksM = new Crowd(s, rock(), clay, 14); this.shellsM = new Crowd(s, shell(), shiny, 40);
    this.bubbles = [0, 1, 2, 3].map(() => { const b = bubble(); s.add(b); return b; }); this.ray = ray(); s.add(this.ray); this.fences = n > 7 ? [0, 1, 2].map(() => { const f = fence(); s.add(f); return f; }) : []; this.fx = new Confetti(s, 220); this.fx.gravity = 6;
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
    if (playing && G0.state === 'waves') ui.clock(Math.max(1, Math.ceil(WAVES - G0.t))); if (G0.boss) ui.boss(STAGES[this.n - 1].boss, G0.boss.hp / G0.boss.max), ui.clock(Math.max(0, Math.ceil(45 - (G0.boss.dead ? this.clockAt : (this.clockAt = G0.bossT)))));
    if (G0.over && playing) { this.end += dt; if (this.end > 0.4) this.over = true; }
    this.draw(dt, t);
  }

  hud(q, t) {
    const { p, m } = q, ui = this.app.ui, G0 = this.sky, i = p.i; ui.score(i, p.points); ui.level(i, this.n, G0.k); ui.hearts(i, p.hearts, G0.max); ui.combo(i, p.combo, 'Serie');
    const key = `${p.gun}/${p.bombs}`; if (q.key !== key) { q.key = key; const dots = (n, max, c) => Array.from({ length: max }, (_, k) => `<i class="${k < n ? c : ''}"></i>`).join(''); ui.p[i].sub.innerHTML = `<span>Feuer${dots(p.gun, MAXGUN, 'gun')}</span><span>Bomben${dots(p.bombs, MAXBOMBS, 'bomb')}</span>`; }
    const run = ['rocket', 'drone', 'shield'].filter((k) => p[k] > 0).sort((a, b) => p[a] - p[b])[0]; ui.badge(i, run ? EXTRAS[run][0] : '', run ? p[run] / TIME[run] : 0, run && EXTRAS[run][1]);
    // Kurze Hinweise, bis jede Bewegung einmal geklappt hat
    const age = G0.t; ui.cue(i, !m.present ? 'lost' : p.out > 0 ? '' : age > 2 && age < 8 && q.moved < 0.4 ? 'both' : age > 9 && !q.boxed && age % 9 < 3.5 ? 'missile' : G0.boss && !G0.boss.dead && G0.bossT > 5 && p.bombs && !q.bombed && G0.bossT % 8 < 3.5 ? 'bomb' : '');
  }

  on(e) {
    const S = this.app.sound, ui = this.app.ui, fx = this.fx, { type, i, x, y } = e, q = this.pl[i], c = q && HEROES[i].color, solo = this.app.count === 1;
    if (type === 'shoot') { if ((this.pew = (this.pew || 0) + 1) % 2) S.play('pew', this.sky.pilots[i].gun / MAXGUN); fx.flash(q.p.x, q.p.y + 1.7, 0.4, i ? '#5affd8' : '#ffb03a', 0.55, 0.09); }
    if (type === 'hit') { fx.sparks.burst(x, y, 0.8, e.boss ? 3 : 4, ['#ffffff', '#ffe14a'], 5, 0.8); if (e.boss && (this.tock = (this.tock || 0) + 1) % 4 === 0) S.play('tock'); }
    if (type === 'boom') {
      const big = e.kind === 'bomber', l = COLORS[e.kind]; S.play(big ? 'boom' : 'blast'); fx.flash(x, y, 1, l[0], big ? 5 : 2.8, 0.3); fx.ring(x, y, 0.6, l[1], big ? 5 : 2.6, false, 0.45); fx.burst(x, y, 0.5, big ? 44 : 16, [...l, '#ffffff', '#ffd21f'], big ? 9 : 6, big ? 1.8 : 1.2);
      for (let k = 0; k < (big ? 9 : 4); k++) fx.sparks.one(x + (Math.random() - 0.5) * 1.4, y + (Math.random() - 0.5) * 1.4, 0.2, (Math.random() - 0.5) * 3, -2 - Math.random() * 3, 0, '#ff7a2a', big ? 1 : 0.6, 0.7, 0);
      if (big) { this.shake = Math.max(this.shake, 0.5); if (solo) this.app.stop(0.05); } if (e.kind === 'gold') S.play('sparkle');
    }
    if (type === 'burst') { S.play('splat'); fx.flash(x, y, 1, '#3fffc8', 3, 0.3); fx.ring(x, y, 0.5, '#ff8a1f', 3, false, 0.4); }
    if (type === 'spit') S.play(e.big ? 'fire2' : 'spit'); if (type === 'drop') S.play('spit'); if (type === 'dive') S.play('swing');
    if (type === 'rocket') { S.play('launch'); } if (type === 'ground') { fx.ring(x, -H + 0.6, 0.5, '#ff8a1f', 2.4, false, 0.4); this.shake = Math.max(this.shake, 0.25); }
    if (type === 'star') { S.play('coin', this.sum = ((this.sum || 0) + 1) % 6); fx.sparks.burst(x, y, 0.6, 5, ['#ffd21f', '#fff3a0'], 4, 1); }
    if (type === 'item') { const [, col] = EXTRAS[e.kind]; ui.pop(i, GOT[e.kind], col); ui.edge(i, col); S.play(e.kind === 'shield' ? 'shield' : 'turbo'); S.say({ gun: 'Mehr Feuerkraft!', rocket: 'Raketen!', shield: 'Schild!', drone: 'Dein Begleiter ist da!', bomb: 'Superbombe!', heart: 'Ein Herz für dich!' }[e.kind]); fx.ring(q.p.x, q.p.y, 0.6, col, 5, false, 0.6); fx.sparks.burst(q.p.x, q.p.y, 0.8, 24, [col, '#ffffff'], 8, 1.4); }
    if (type === 'streak') { ui.pop(i, `Serie ×${e.n}! +50`, '#ffd21f'); S.play('sparkle'); }
    if (type === 'parry') { ui.pop(i, 'Schild hält!', '#7ad8ff'); ui.edge(i, '#46c8ff'); S.play('shield'); S.play('punch', 0.4); fx.ring(x, y, 0.8, '#46c8ff', 5, false, 0.5); }
    if (type === 'hurt' || type === 'out') { ui.peng(i, type === 'out' ? 100 : 30); S.play('peng'); this.app.jolt(0.8); this.shake = 0.8; q.spin = 1; fx.flash(x, y, 1, '#ff3d6e', 4, 0.35); fx.burst(x, y, 0.6, 30, [c, '#ff3d6e', '#ffd21f'], 8, 1.4); if (solo) this.app.stop(0.08); }
    if (type === 'out') { S.play('retry'); ui.pop(i, 'Reparatur!', '#46e6ff'); } if (type === 'back') { S.play('go'); fx.ring(q.p.x, BASE, 0.6, c, 5, false, 0.6); }
    if (type === 'bomb') { S.play('ko'); S.play('boom'); S.say('Superbombe!'); ui.pop(i, 'SUPERBOMBE!', '#e0c8ff'); this.app.jolt(1); this.shake = 1.2; fx.flash(x, y + 1, 1.5, '#7a3dff', 4, 0.35); for (let k = 0; k < 3; k++) fx.ring(x, y, 1 + k * 0.1, ['#6a4aff', '#a03dff', '#c88a10'][k], 13 + k * 7, false, 0.8 + k * 0.25); if (solo) this.app.stop(0.1); }
    if (type === 'boss') { ui.banner(`${e.name}!`); S.say('Achtung, Endgegner!'); S.play('rumble'); S.play('level'); S.heat = 1; this.shake = 0.7; } if (type === 'rage') { ui.banner('Jetzt wird er wild!'); S.play('growl'); this.app.jolt(0.8); this.shake = 0.8; fx.ring(x, y, 1, '#ff3d6e', 9, false, 0.6); }
    if (type === 'again') { ui.banner('Er kommt zurück!'); S.play('growl'); S.play('level'); this.app.jolt(1); this.shake = 1.2; fx.ring(x, y, 1, '#ffd21f', 12, false, 0.7); fx.burst(x, y, 1, 50, ['#ff3d6e', '#ffd21f', '#ffffff'], 11, 1.6); }
    if (type === 'crack') { S.play('splat'); fx.ring(x, y, 0.5, '#7ae0ff', 3, false, 0.4); fx.sparks.burst(x, y, 0.8, 12, ['#7ae0ff', '#ffffff'], 6, 1); } if (type === 'wall') S.play('warn');
    if (type === 'pass') { ui.pop(i, 'Durch! +20', '#7dff9a'); S.play('sparkle'); fx.ring(x, y, 0.5, '#7dff9a', 3.4, false, 0.4); }
    if (type === 'rain') S.play('warn'); if (type === 'charge') S.play('rise'); if (type === 'laser') { S.play('zap'); this.shake = 0.6; }
    if (type === 'won') { S.play('ko'); S.play('cheer'); ui.banner('Besiegt!'); S.say('Endgegner besiegt!'); this.app.jolt(1); this.shake = 1.4; this.bang = 1.7; if (solo) this.app.stop(0.12); else this.app.slowmo(0.4, 0.5); this.pl.forEach((k) => { ui.pop(k.p.i, 'Bonus +300', '#ffd21f'); ui.edge(k.p.i, '#ffd21f'); }); }
  }

  // Punkt auf dem Boden, der im Bild genau hinter (x, y) der Flugebene liegt. Liefert seitlich, vorwärts und die Vergrößerung.
  below(x, y) { const s = Math.sin(TILT), c = Math.cos(TILT), k = (s * -2 + c * (FLOOR - EYE)) / (s * y - c * EYE), py = y * k, pz = EYE - EYE * k; return [x * k, (py + 2) * c - (pz - FLOOR) * s, k]; }
  shade(x, y, r) { const m = this.shades[this.sh++]; if (!m) return; const [a, b, k] = this.below(x + 1.4, y - 1.6); m.visible = true; m.position.set(a, b, 0.6); m.scale.set(r * k, r * k * 0.8, 1); }

  draw(dt, t) {
    const G0 = this.sky, L = this.land, fx = this.fx; this.run += SPEED * dt; const u = this.floor.material.uniforms; u.run.value = this.run; u.t.value = t;
    this.tiles.forEach((l, k) => { const at = (((k * CHUNK - this.run) % (CHUNK * 3)) + CHUNK * 3) % (CHUNK * 3) - CHUNK * 1.3; l.forEach((m) => { if (m) m.position.y = at; }); });
    this.clouds.forEach((m) => { const c = m.userData, y = (((c.y - this.run / SPEED * c.v) % 48) + 48) % 48 - 24; m.position.set(c.x, y, -7); m.scale.set(c.s * 1.5, c.s, 1); });
    if (L.flash) { this.next = (this.next ?? 3) - dt; if (this.next < 0) { this.next = 3 + Math.random() * 4; this.dark = 1; this.app.sound.play('thunder'); } this.dark = Math.max(0, this.dark - dt * 2.4); const k = this.dark * (0.6 + 0.4 * Math.sin(t * 60)); this.light.hemi.intensity = 1.5 + k * 1.6; u.heat.value = L.heat + k * 2.2; }
    this.sh = 0; this.orbs.begin(); for (const c of [this.starsM, this.rocketsM, this.rocksM, this.shellsM]) c.begin();

    for (const q of this.pl) { // Flugzeuge
      const { p, m, g } = q, { tilt, flame, h } = g.userData, out = p.out > 0; q.spin = Math.max(0, q.spin - dt * 1.6); const e = q.spin ** 2 * (3 - 2 * q.spin), won = G0.boss?.dead;
      g.position.set(p.x, p.y + Math.sin(t * 2.6 + p.i) * 0.12, 0); g.visible = p.y > -13.5 && (p.guard <= 0 || out || G0.t < 2 || Math.sin(t * 28) > -0.35); tilt.rotation.set(0, 0, clamp(-p.vx * 0.035, -0.65, 0.65) + (out ? t * 5 : e * Math.PI * 2)); tilt.rotation.y = clamp(-p.vx * 0.012, -0.3, 0.3);
      won ? h.cheer(dt, t) : h.mimic(dt, m, t, true); h.hips.position.y = Math.max(0.5, h.hips.position.y); flame.scale.set(1, 1, 1 + Math.sin(t * 47 + p.i) * 0.22);
      if (Math.random() < dt * 40) fx.sparks.one(p.x + (Math.random() < 0.5 ? -1 : 1), p.y - 1.4, -0.2, 0, -11, 0, p.i ? '#3affe0' : '#ff8a1f', 0.3, 0.35, 0); if (out && Math.random() < dt * 40) fx.sparks.one(p.x, p.y, 0.5, (Math.random() - 0.5) * 4, 3, 0, '#ff5a1f', 0.8, 0.8, 0);
      q.ball.visible = p.shield > 0 && !out && (p.shield > 3 || Math.sin(t * 16) > 0); q.ball.position.copy(g.position); q.ball.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
      q.pal.visible = p.drone > 0 && !out && (p.drone > 3 || Math.sin(t * 16) > 0); if (q.pal.visible) { const [x, y] = G0.buddy(p); q.pal.position.set(x, y, 0.3); q.pal.rotation.set(0, Math.sin(t * 3) * 0.5, Math.sin(t * 4) * 0.2); }
      if (g.visible) this.shade(p.x, p.y, 2);
    }

    // Gegner: Figuren werden wiederverwendet
    const seen = new Set(); for (const f of G0.foes) {
      seen.add(f.id); let o = this.figs.get(f.id); if (!o) { o = this.spare[f.look]?.pop() || foe(this.scene, f.look); this.figs.set(f.id, o); o.g.visible = true; }
      const g = o.g, grow = Math.min(1, f.t / 0.25), calm = f.warn ? 1 + Math.abs(Math.sin(t * 16)) * 0.22 : 1; let k = grow; g.position.set(f.x, f.y, 0); g.rotation.set(0, 0, 0); o.move(t + f.id, f.kind === 'wasp' ? 2 : f.kind === 'gold' ? 0.6 : 1); if (f.kind === 'ghost') o.fade(!!f.faint); if (!f.faint) o.flash(f.hurt > 0 || (f.warn && Math.sin(t * 26) > 0.55));
      if (f.kind === 'tower') { const [a, b, s] = this.below(f.x, f.y), c = Math.cos(TILT), n = Math.sin(TILT); g.position.set(a, -2 + b * c, FLOOR - b * n); g.rotation.x = -TILT; k = s; const p = G0.aim(f.x, f.y); if (p) o.spin.rotation.z = Math.atan2(p.y - f.y, p.x - f.x) + Math.PI / 2; }
      else { if (f.kind === 'wasp') { g.rotation.z = (f.a ?? -Math.PI / 2) + Math.PI / 2; k *= calm; } if (f.kind === 'puff') k *= (f.warn ? 1.15 : 0.9) * calm; if (f.kind === 'disc') g.rotation.z = Math.sin(t * 3 + f.id) * 0.22; if (f.kind === 'chip') g.rotation.z = t * 3 * f.side; if (f.kind === 'block') g.rotation.set(Math.sin(t * 1.3 + f.id) * 0.2, Math.sin(t + f.id) * 0.4, Math.sin(t * 1.7 + f.id) * 0.2); if (f.kind === 'ghost') g.rotation.z = Math.sin(t * 2.6 + f.id) * 0.16; if (f.kind === 'snake') { g.rotation.z = clamp(f.vx * 0.09, -0.6, 0.6); if (f.look === 'snakehead') g.position.z = 0.3; } if (f.kind === 'bat') g.rotation.z = clamp(f.vx * 0.05, -0.4, 0.4); if (f.kind === 'bomber') g.rotation.y = clamp(f.vx * 0.08, -0.4, 0.4); if (f.kind === 'gold') { g.rotation.y = Math.sin(t * 2.4) * 0.5; if (Math.random() < dt * 14) fx.sparks.one(f.x + (Math.random() - 0.5) * 2, f.y + (Math.random() - 0.5) * 2, 0.6, 0, 1, 0, '#ffe14a', 0.3, 0.5, 0); } this.shade(f.x, f.y, f.r); }
      g.scale.setScalar(k);
    }
    for (const [id, o] of this.figs) if (!seen.has(id)) { o.g.visible = false; o.fade(false); o.flash(false); (this.spare[o.key] ||= []).push(o); this.figs.delete(id); }
    const b = G0.boss; if (b) {
      this.chief ||= chief(this.scene, this.n); const g = this.chief.g, d = b.dead ? b.gone : 0; this.chief.move(t, 0.5); this.chief.flash(b.hurt > 0 && !b.dead || (b.laser?.warn > 0 && Math.sin(t * 24) > 0.6)); g.position.set(b.x + (b.dead ? Math.sin(t * 60) * 0.3 : 0), b.y - d * d * 0.8, 0); g.rotation.set(0.12, Math.sin(t * 1.1) * 0.22, Math.sin(t * 1.6) * 0.06 + d * 0.35); g.scale.setScalar((b.rage && !b.dead ? 1.04 + Math.sin(t * 9) * 0.03 : 1) * Math.max(0.01, 1 - Math.max(0, d - 1.3) * 1.6)); g.visible = d < 1.9;
      if (g.visible) this.shade(b.x, b.y, 3.3); if (b.rage && !b.dead && Math.random() < dt * 22) fx.sparks.one(b.x + (Math.random() - 0.5) * 5, b.y + 1.5, -0.4, 0, 5, 0, '#ff5a3a', 0.8, 0.7, 0);
      if (b.dead && this.bang > 0) { this.bang -= dt; this.puffs = (this.puffs || 0) - dt; if (this.puffs < 0) { this.puffs = 0.13; const x = b.x + (Math.random() - 0.5) * 6, y = b.y + (Math.random() - 0.5) * 4.5; this.app.sound.play('blast'); fx.flash(x, y, 2, '#ffb02e', 3.5, 0.3); fx.burst(x, y, 1.5, 18, ['#ff3d6e', '#ffd21f', '#46e6ff', '#ffffff'], 9, 1.6); } if (this.bang <= 0) { this.app.sound.play('boom'); this.app.jolt(1); this.shake = 1.2; fx.flash(b.x, b.y, 2, '#ffffff', 13, 0.5); fx.ring(b.x, b.y, 1, '#ffd21f', 16, false, 0.8); fx.burst(b.x, b.y, 1, 120, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a'], 15, 2.2); } }
    }
    const l = b?.laser, r = this.ray; r.visible = !!l; if (l) { const on = l.warn <= 0, y0 = b.y - 1.6; r.material.uniforms.k.value = on ? 1 : 0; r.material.uniforms.t.value = t; r.position.set(b.x, (y0 - 14) / 2, 0.6); r.scale.set(on ? 3.6 + Math.sin(t * 50) * 0.3 : 0.5 + Math.abs(Math.sin(t * 13)) * 0.7, y0 + 14, 1); if (on && Math.random() < dt * 60) fx.sparks.one(b.x + (Math.random() - 0.5) * 3, -9 + Math.random() * 6, 1, (Math.random() - 0.5) * 9, 6, 0, '#ff7ac8', 0.5, 0.5, 4); }

    // Geschosse, Raketen, Sterne, Extras
    for (const s of G0.shots) this.orbs.put(s.x, s.y, s.big ? 0.42 : 0.32, s.big ? 1.25 : 0.95, s.big ? '#ff4ab8' : s.i ? '#19e0b0' : '#ff9a1f', -s.vx * 0.03);
    for (const s of G0.bullets) {
      if (s.kind === 'rock') { this.rocksM.put(s.x, s.y, 0, t * 4 + s.id, t * 3, 0, 1); if (s.y > 6) { this.orbs.put(s.x, 5.6, 0.75, 0.75, Math.sin(t * 22) > 0 ? '#ff2348' : '#ffb02e'); this.orbs.put(s.x, 0, 0.3, 9, '#ff2348'); } else if (Math.random() < dt * 40) fx.sparks.one(s.x, s.y + 0.7, 0, (Math.random() - 0.5) * 2, 3, 0, '#ff7a1a', 0.7, 0.5, 0); }
      else if (s.kind === 'bomb') { this.orbs.put(s.x, s.y, 1, 1, '#ff5a1f', 0, -0.6); this.shellsM.put(s.x, s.y, 0.4, t * 5, t * 3 + s.id, 0, 1); }
      else if (s.kind === 'ice') { const k = 1.35 + Math.sin(t * 12) * 0.1; this.orbs.put(s.x, s.y, k, k, '#2fb0ff'); if (Math.random() < dt * 30) fx.sparks.one(s.x, s.y + 0.6, 0.4, (Math.random() - 0.5) * 2, 2, 0, '#c8f0ff', 0.4, 0.5, 0); }
      else { const k = 0.72 + Math.sin(t * 18 + s.id) * 0.06; this.orbs.put(s.x, s.y, k, k, s.kind === 'spike' ? '#b04aff' : s.kind === 'shard' ? '#1f9aff' : '#ff2d6a'); }
    }
    this.fences.forEach((f, k) => { const w = G0.walls[k]; f.visible = !!w; if (w) { f.position.set(0, w.y, 0.2); f.userData.set(w.gaps, t); } });
    for (const s of G0.rockets) { this.rocketsM.put(s.x, s.y, 0.4, 0, 0, s.a - Math.PI / 2, 1); fx.sparks.one(s.x - Math.cos(s.a) * 0.6, s.y - Math.sin(s.a) * 0.6, 0.2, 0, -2, 0, '#ff9a3a', 0.4, 0.3, 0); }
    for (const s of G0.stars) this.starsM.put(s.x, s.y, 0.2, 0, t * 4 + s.id, 0, Math.min(1, s.t * 6 + 0.2));
    this.bubbles.forEach((g, k) => { const s = G0.items[k]; g.visible = !!s; if (s) { g.position.set(s.x, s.y, 0.8); g.userData.show(s.kind, t); } });
    for (let k = this.sh; k < this.shades.length; k++) this.shades[k].visible = false; this.orbs.end(); for (const c of [this.starsM, this.rocketsM, this.rocksM, this.shellsM]) c.end(); fx.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.2); const k = this.shake * 0.35; this.cam.position.set(Math.sin(t * 61) * k, Math.sin(t * 73) * k, EYE); this.cam.rotation.z = Math.sin(t * 47) * k * 0.012;
  }
  render(r) { bend.value.set(0, 0); const a = this.cam.aspect; this.cam.fov = fit(FOV, a); this.cam.updateProjectionMatrix(); r.render(this.scene, this.cam); }

  result() {
    const G0 = this.sky, n = this.n, won = G0.state === 'won', best = G0.medals, all = Math.round(G0.rate * 100), { title, say, next } = outcome(this.app, 'sky', n, STAGES.length, best);
    return { title, say, next, team: true, winner: -1, rows: this.pl.map(({ p, level }) => ({ i: p.i, value: p.points, level, stars: best, extra: `${won ? '' : `${STAGES[n - 1].boss} ist entkommen. `}${p.kills} Abschüsse, ${p.items} Extras, ${p.hits}-mal Peng. ${this.pl.length > 1 ? 'Zusammen ' : ''}${all} % erwischt` })) };
  }
  dispose() { dispose(this.scene); }
}
unlockable(SkyGame, LANDS.map((l, k) => ({ name: l.name, img: `sky-tile-${k + 1}`, new: STAGES[k].new })), { ask: 'Welcher Einsatz?', hints: (id) => [STAGES[stageOf(id) - 1].new, ...SkyGame.how.slice(1)] });
