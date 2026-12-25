// Monster-Boxen: 90 Sekunden gemeinsam gegen ein Monster nach dem anderen. Sie weichen aus, ducken sich und kommen näher. Boxen macht Treffer, Ducken und Ausweichen macht sie schwindelig. Wer nur haut, wird getroffen.
import { THREE, G, part, mesh, clay, shiny, glow, bend, backdrop, sun, Confetti, clamp, damp, dispose, mix, fit } from '../kit.js';
import { HEROES } from '../characters.js';
import { Goal, missingText, outcome, stageOf, unlockable } from '../stages.js';
import { MONSTERS, STAGES } from './boxing-stages.js';
import { PENG, HEAL, pause, warning, dizziness, series, blocks } from './boxing-rules.js';

const TIME = 90; // Sekunden
const BOSS_AT = 28, BOSS_BONUS = 500, OUT = 100; // Endgegner der letzten Sekunden, Punktabzug, wenn alle Herzen weg sind
const WOW = ['Bämm!', 'Wumms!', 'Zack!', 'Paff!', 'Kawumm!'];

class Monster {
  constructor(b) {
    this.root = new THREE.Group(); this.root.scale.setScalar(b.size);
    this.body = new THREE.Group(); this.root.add(this.body);
    const tufts = []; for (let i = 0; i < 90; i++) { const y = 1 - (i / 89) * 1.85, a = i * 2.39996, r = Math.sqrt(1 - Math.min(1, y * y)); const n = [Math.cos(a) * r, y, Math.sin(a) * r]; if (n[2] > 0.55 && n[1] < 0.75) continue; tufts.push(part(G.cone, i % 3 ? b.c : b.d, [n[0] * 1.27, 1.75 + n[1] * 1.55, n[2] * 1.1], [n[2] * 1.4 + (n[1] < 0 ? 0.6 : 0), 0, -n[0] * 1.5], [0.2, 0.5, 0.2])); }
    this.body.add(mesh([
      part(G.ball, b.c, [0, 1.75, 0], [0, 0, 0], [1.3, 1.6, 1.12]), part(G.ball, b.belly, [0, 1.15, 0.38], [0, 0, 0], [0.88, 0.85, 0.82]), ...tufts,
      ...[[0.95, 2.2, 0.55], [-1.0, 1.7, 0.5], [0.75, 0.75, 0.62], [-0.9, 2.45, 0.42]].map((p) => part(G.lowBall, b.d, p, [0, 0, 0], [0.15, 0.15, 0.12])),
      ...(b.horns === 1 ? [0] : b.horns === 2 ? [-0.62, 0.62] : [-0.78, 0, 0.78]).map((x) => part(G.cone, b.horn, [x, 3.32 - Math.abs(x) * 0.35, 0.1], [0, 0, -x * 0.55], [0.19, 0.75, 0.19])),
      part(G.ball, b.d, [-0.5, 0.12, 0.35], [0, 0, 0], [0.45, 0.24, 0.6]), part(G.ball, b.d, [0.5, 0.12, 0.35], [0, 0, 0], [0.45, 0.24, 0.6]),
    ], clay));
    this.face = new THREE.Group(); this.body.add(this.face);
    this.face.add(mesh([
      part(G.ball, '#ffffff', [-0.4, 2.42, 0.86], [0, 0, 0], [0.32, 0.36, 0.2]), part(G.ball, '#ffffff', [0.4, 2.42, 0.86], [0, 0, 0], [0.32, 0.36, 0.2]),
      part(G.ball, b.d, [0, 2.1, 1.08], [0, 0, 0], [0.2, 0.15, 0.13]),
    ], shiny, false));
    this.pupils = [-0.36, 0.36].map((x) => { const m = mesh([part(G.ball, '#1c1430', [0, 0, 0], [0, 0, 0], [0.13, 0.16, 0.06]), part(G.lowBall, '#ffffff', [0.05, 0.06, 0.05], [0, 0, 0], 0.04)], shiny, false); m.position.set(x, 2.4, 1.05); this.face.add(m); return m; });
    this.brows = [-0.42, 0.42].map((x) => { const m = mesh([part(G.box, b.d, [0, 0, 0], [0, 0, 0], [0.62, 0.16, 0.2])], clay, false); m.position.set(x, 2.82, 0.98); this.face.add(m); return m; });
    this.mouth = new THREE.Group(); this.mouth.position.set(0, 1.78, 1.04); this.face.add(this.mouth);
    this.mouth.add(mesh([part(G.ball, '#5a1030', [0, 0, 0], [0, 0, 0], [0.52, 0.2, 0.1]), part(G.cone, '#ffffff', [-0.27, 0, 0.08], [0, 0, 0], [0.09, 0.24, 0.07]), part(G.cone, '#ffffff', [0.27, 0, 0.08], [0, 0, 0], [0.09, 0.24, 0.07])], clay, false));
    this.arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 1.18, 2.0, 0.15); a.add(mesh([part(G.cap(0.27, 0.8), b.c, [0, -0.5, 0]), part(G.ball, b.d, [0, -1.18, 0.05], [0, 0, 0], [0.46, 0.44, 0.44]), part(G.ball, b.d, [s * -0.34, -1.02, 0.16], [0, 0, 0], [0.18, 0.24, 0.18])], clay)); this.body.add(a); return a; });
    this.stars = new THREE.Group(); this.stars.position.y = 3.8; for (let i = 0; i < 5; i++) { const m = mesh([part(G.star, '#ffd21f', [0, 0, 0], [0, 0, 0], 0.2)], shiny, false); m.position.set(Math.cos(i * 1.2566) * 0.95, 0, Math.sin(i * 1.2566) * 0.95); this.stars.add(m); } this.body.add(this.stars);
    if (b.king) this.body.add(mesh([part(G.torus, '#ffd21f', [0, 3.12, 0], [Math.PI / 2, 0, 0], [0.72, 0.72, 0.6]), ...[0, 1, 2, 3, 4, 5, 6].map((k) => part(G.cone, '#ffd21f', [Math.sin(k * 0.898) * 0.72, 3.5, Math.cos(k * 0.898) * 0.72], [0, 0, 0], [0.17, 0.62, 0.17])), ...[0, 2, 4, 6].map((k) => part(G.ball, k % 4 ? '#46e6ff' : '#ff5ac0', [Math.sin(k * 0.898) * 0.86, 3.14, Math.cos(k * 0.898) * 0.86], [0, 0, 0], 0.11)), part(G.torus, '#ffd21f', [0, 0.62, 0.02], [Math.PI / 2, 0, 0], [1.12, 0.98, 0.75]), part(G.star, '#fff3a0', [0, 0.66, 1.08], [0, 0, 0], 0.32)], shiny));
    this.squash = 0; this.lean = 0; this.knock = 0; this.hurt = 0;
  }
}

function glove(i) {
  const c = HEROES[i], g = new THREE.Group();
  g.add(mesh([part(G.ball, c.color, [0, 0, -0.1], [0, 0, 0], [0.33, 0.31, 0.4]), part(G.ball, c.color, [0, 0.13, -0.05], [0, 0, 0], [0.29, 0.22, 0.3]), part(G.ball, c.color, [0.27, 0.04, 0.05], [0, 0.3, 0], [0.14, 0.16, 0.26]), part(G.cyl, c.dark, [0, 0, 0.36], [Math.PI / 2, 0, 0], [0.21, 0.34, 0.21]), part(G.cyl, '#ffffff', [0, 0, 0.28], [Math.PI / 2, 0, 0], [0.24, 0.1, 0.24])], shiny));
  g.add(mesh([part(G.star, '#ffffff', [0, 0.335, -0.08], [-Math.PI / 2, 0, 0], [0.13, 0.13, 0.1])], shiny, false));
  return g;
}

function ring(i) {
  const c = HEROES[i].color, m = mesh([part(G.torus, c, [0, 0, 0], [0, 0, 0], [0.29, 0.29, 0.12]), part(G.torus, '#ffffff', [0, 0, 0], [0, 0, 0], [0.17, 0.17, 0.12]), part(G.ball, c, [0, 0, 0], [0, 0, 0], [0.1, 0.1, 0.03])], glow, false);
  return m;
}

export default class BoxingGame {
  static id = 'boxing'; static title = 'Monster-Boxen'; static song = 'boxing'; static shared = true;
  static how = [['punch', 'Triff die Zielscheibe'], ['duck', 'Duck dich vor dem Haken'], ['side', 'Weich der Faust aus']];
  constructor(app, id) {
    this.no = stageOf(id); const Q = (this.set = STAGES[this.no - 1]), A = Q.arena; this.song = `boxing${this.no}`; app.sound.heat = (this.no - 1) / 12;
    this.app = app; this.wild = !!app.set.wild; this.left = TIME; this.beaten = 0; this.t = 0; this.over = false; this.views = [this];
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color(A.back); s.fog = new THREE.Fog(A.back, 22, 80);
    this.light = sun(s, { sky: A.light[0], ground: A.light[1], color: A.light[2], power: 2.9, ambient: 1.05, size: 8 }); this.light.d.position.set(-4, 12, 7);
    this.sky = backdrop(s, `assets/sky-${A.sky}.jpg`, { radius: 40, height: 40, y: A.y, arc: Math.PI * 1.2 });
    const deco = [part(new THREE.CylinderGeometry(6.4, 6.8, 1, 48), A.deck[0], [0, -0.5, -2.4]), part(new THREE.CylinderGeometry(5.7, 5.7, 0.06, 48), A.deck[1], [0, 0.01, -2.4]), part(new THREE.CylinderGeometry(4, 4, 0.06, 48), A.deck[2], [0, 0.02, -2.4]), part(G.star, '#ffb02e', [0, 0.03, -2.4], [-Math.PI / 2, 0, 0], [2.6, 2.6, 0.12])], neon = [];
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.98 + (i / 8) * 1.04), x = Math.cos(a) * 6.1, z = -2.4 + Math.sin(a) * 6.1; deco.push(part(G.cyl, i % 2 ? '#1fa6c9' : '#ff3d6e', [x, 0.95, z], [0, 0, 0], [0.17, 2, 0.17]), part(G.ball, '#ffd23d', [x, 2.02, z], [0, 0, 0], 0.24)); if (i) { const a0 = Math.PI * (0.98 + ((i - 1) / 8) * 1.04), x0 = Math.cos(a0) * 6.1, z0 = -2.4 + Math.sin(a0) * 6.1, l = Math.hypot(x - x0, z - z0); [0.65, 1.15, 1.65].forEach((y, k) => deco.push(part(G.cyl, ['#ffffff', '#ff3d6e', '#1fa6c9'][k], [(x + x0) / 2, y, (z + z0) / 2], [Math.PI / 2, 0, Math.atan2(x - x0, z - z0) * -1], [0.055, l, 0.055]))); } }
    s.add(mesh(deco, clay, true, true));
    for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24; neon.push(part(G.lowBall, A.neon[k % 3 ? 0 : 1], [Math.cos(a) * 6.25, 0.05, -2.4 + Math.sin(a) * 6.25], [0, 0, 0], 0.09)); }
    s.add(mesh(neon, glow, false));
    s.add(mesh([part(new THREE.PlaneGeometry(90, 90), A.land, [0, -1, -10], [-Math.PI / 2, 0, 0])], clay, false, false));
    // Vorderste Reihe: hüpfende Fans mit Leuchtstäben
    const cols = ['#ff8a3d', '#1fc8a4', '#ffd23d', '#ff5d9a', '#5fa8ff', '#b07bff'];
    const fan = (c, k) => { const g = new THREE.Group(); g.add(mesh([part(G.ball, c, [0, 0.55, 0], [0, 0, 0], [0.5, 0.62, 0.45]), ...[-0.17, 0.17].flatMap((x) => [part(G.lowBall, '#ffffff', [x, 0.8, 0.36], [0, 0, 0], 0.13), part(G.lowBall, '#1c1430', [x * 0.9, 0.8, 0.47], [0, 0, 0], 0.065), part(G.cone, c, [x * 1.5, 1.2, 0], [0, 0, -x * 2], [0.1, 0.3, 0.1])]), part(G.cap(0.09, 0.5), c, [0.52, 0.95, 0], [0, 0, -0.4])], clay, false), mesh([part(G.cap(0.05, 0.6), cols[(k + 2) % 6], [0.68, 1.5, 0], [0, 0, -0.25])], glow, false)); return g; };
    this.fans = []; for (let i = 0; i < 15; i++) { const a = Math.PI * (1.05 + (i / 14) * 0.9), m = fan(cols[(i * 5) % 6], i); m.position.set(Math.cos(a) * 9, -0.9, -2.4 + Math.sin(a) * 8.4); m.rotation.y = -a - Math.PI / 2; m.userData.y = m.position.y; s.add(m); this.fans.push(m); }
    this.beams = [-5.2, -1.9, 1.9, 5.2].map((x, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.7, 13, 28, 1, true), new THREE.MeshBasicMaterial({ color: ['#ff7ad8', '#6ae0ff', '#ffd27a', '#b48aff'][i], transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.geometry.translate(0, -6.5, 0); m.position.set(x, 10.4, -7); m.userData.i = i; s.add(m); return m; });

    this.fx = new Confetti(s, 360);
    this.cam = new THREE.PerspectiveCamera(48, 1.78, 0.1, 120);
    this.pl = Array.from({ length: app.count }, (_, i) => {
      const g = [glove(i), glove(i)]; g[0].scale.x = -1; g.forEach((m) => s.add(m)); // Daumen zeigen nach innen
      return { i, m: app.tracker.players[i], g, punch: [0, 0], hits: 0, points: 0, combo: 0, comboT: 0, exact: 0, aim: [[-0.4, 1.9], [0.4, 1.9]], ring: ring(i), level: new Goal(app, i, 'boxing', this.no, Q.goal), cx: app.count === 2 ? (i ? 1.45 : -1.45) : 0, dodged: 0, row: 0 };
    });
    this.pl.forEach((p) => { p.out = 0; p.gold = mesh([part(G.star, '#ffd21f', [0, 0, 0.05], [0, 0, 0], 0.3)], glow, false); p.gold.visible = false; p.ring.add(p.gold); s.add(p.ring); this.moveTarget(p); });
    if (Q.throws) { this.ball = mesh([part(G.lowBall, Q.throws.c, [0, 0, 0], [0, 0, 0], 0.34), ...[0, 1, 2, 3, 4].map((k) => part(G.lowBall, Q.throws.d, [Math.cos(k * 2.4) * 0.26, (k - 2) * 0.11, Math.sin(k * 2.4) * 0.26], [0, 0, 0], 0.12))], clay); this.ball.visible = false; s.add(this.ball); this.nextThrow = 5; }
    if (Q.shield) { this.dome = new THREE.Mesh(new THREE.SphereGeometry(1.95, 28, 20), new THREE.MeshBasicMaterial({ color: '#7df0ff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); this.dome.visible = false; s.add(this.dome); }
    this.armor = 0; this.night = 0; this.nextNight = 9; this.n = 0; this.spawn();
  }
  // Wildheit der Monster: Level 10 entspricht der höchsten Stufe in boxing-rules.js
  get lv() { return 1 + (this.no - 1) * 0.7; }
  // Neue Monster kommen, bis die Zeit um ist
  spawn() {
    if (this.boss) this.scene.remove(this.boss.root);
    const Q = this.set, king = this.left < BOSS_AT && !this.bossDone, b = MONSTERS[king ? Q.boss : Q.crew[this.n % Q.crew.length]]; this.b = b; this.final = king; if (king) this.bossDone = true; this.go = { x: 0, near: 0, duck: 0, wait: 1.5 }; this.near = 0; this.low = 0; this.boss = new Monster(b); if (king && !b.king) this.boss.root.scale.multiplyScalar(1.1); this.boss.root.position.set(0, 6, -3.1); this.scene.add(this.boss.root);
    this.max = this.hp = b.hp * (this.pl.length === 2 ? 1.8 : 1) * (this.app.easy ? 0.65 : 0.95) * (this.wild ? 0.8 : 1) * (1 + Math.floor(this.n / 2) * 0.15);
    if (king) this.max = this.hp = clamp((this.dealt || 0) / Math.max(10, TIME - this.left) * (BOSS_AT - 9), 14, 170); // so stark, dass die Kinder ihn im gewohnten Tempo gerade schaffen
    this.vy = 0; this.landed = false; this.state = 'enter'; this.st = 0; this.nextAttack = this.wild ? 0.9 : 1.8; this.chain = 0; this.feint = 0; this.hopT = 0; this.laugh = 0; this.dizzy = 0; this.shake = 0;
    this.angry = false; this.armor = Q.shield && (king || this.n % 2) ? Q.shield * this.pl.length : 0; this.nextArmor = 16;
    this.app.ui.boss(b.name, 1); if (king) { this.app.ui.banner('Endgegner!'); this.app.sound.say(b.king ? 'Achtung, der Endgegner! König Wummbo!' : 'Achtung, Endgegner!'); this.app.sound.play('rumble'); this.app.sound.heat = 1; }
  }
  hit(p, e) {
    const h = e.hand === 'l' ? 0 : 1; p.punch[h] = 1; const S = this.app.sound;
    if (this.state !== 'fight' && this.state !== 'attack') { S.play('swing'); return; }
    const T = this.toss; if (T && T.p === p && T.k > 0.3) { // Wurfgeschoss zurückgeboxt
      this.toss = null; this.ball.visible = false; const b = this.ball.position; p.aim[h] = [b.x, b.y]; p.points += 60; p.parried = (p.parried || 0) + 1; this.hp -= 2; S.play('punch', 1); S.play('coin', 4); this.app.stop(0.05); this.app.jolt(0.5); this.app.ui.pop(p.i, 'Weggeboxt! +60', '#7dffb0'); this.fx.flash(b.x, b.y, b.z, '#ffd21f', 1.5, 0.25); this.fx.burst(b.x, b.y, b.z, 26, [this.set.throws.c, this.set.throws.d, '#ffffff'], 7, 1); this.boss.squash = 1; this.boss.hurt = 0.4;
      if (this.hp <= 0) this.ko(); this.app.ui.boss(this.b.name, clamp(this.hp / this.max, 0, 1)); return;
    }
    if (this.state === 'attack' && !this.judged && this.aimed(p) && blocks(this.st, this.app.lag)) { // wer in den Angriff hineinhaut, trifft nur die Deckung
      p.aim[h] = [this.boss.root.position.x, 1.9]; S.play('swing'); this.fx.ring(this.boss.root.position.x, 1.9, -1.3, '#bfe6ff', 0.9, false, 0.3);
      if (this.t - (p.blockT ?? -9) > 0.7) { p.blockT = this.t; this.app.ui.pop(p.i, 'Geblockt!', '#bfe6ff'); } return;
    }
    p.combo = this.t - p.comboT < 1.3 ? p.combo + 1 : 1; p.comboT = this.t;
    // Der Treffpunkt richtet sich nach der echten Faust. Je näher an der Zielscheibe, desto mehr Punkte.
    const r = p.m.hand[e.hand].rel, dizzy = (this.dizzy > 0 ? 2 : 1) * (p.fire > 0 ? 2 : 1), S2 = this.boss.root.scale.x;
    // Das Monster bewegt sich: Gezählt wird, wo die Zielscheibe war, als das Kind geschlagen hat.
    const side = clamp(r.x * 1.25 + p.m.offset * 0.5, -1.6, 1.6), y = clamp(2.05 - r.y * 1.6, 0.9, 2.95), wide = this.app.easy ? 1.25 : 1;
    p.aim[h] = [side, y];
    const seen = p.trail?.find((q) => q.t >= this.t - this.app.lag * 0.8 - 0.1) || { x: p.target.x, y: p.target.y }, off = Math.hypot(side - seen.x, (y - seen.y) * 0.8) / wide, zone = off < 0.42 ? 2 : off < 0.9 ? 1 : 0;
    const gold = zone && p.goldT > 0, pts = [10, 25, 50][zone] * dizzy * (gold ? 3 : 1), shut = this.armor > 0, harm = shut ? 0 : [0.8, 1.1, 1.7][zone] * dizzy * (gold ? 2 : 1); if (gold) { p.goldT = 0; S.play('sparkle'); this.app.ui.edge(p.i, '#ffd21f'); }
    if (shut) { this.armor--; S.play('shield'); this.fx.ring(side, y * S2, -1.1, '#7df0ff', 1.6, false, 0.35); if (!this.armor) { this.dizzy = Math.max(this.dizzy, 1.6); this.nextArmor = this.t + 14; S.play('sparkle'); this.app.jolt(0.8); this.fx.burst(this.boss.root.position.x, 2, -1.4, 70, ['#7df0ff', '#ffffff', '#c8fbff'], 9, 1.1); this.pl.forEach((q) => this.app.ui.pop(q.i, 'Blase geplatzt!', '#7df0ff')); } }
    this.hp -= harm; this.dealt = (this.dealt || 0) + (harm || 1); p.hits++; p.points += pts; if (zone === 2) p.exact++;
    this.app.ui.pop(p.i, shut && this.armor ? `Noch ${this.armor} für die Blase!` : gold ? `Gold! +${pts}` : zone === 2 ? `${WOW[Math.floor(Math.random() * WOW.length)]} +${pts}` : `+${pts}`, ['#ffffff', '#ffd21f', '#7dffb0'][zone]);
    if (zone) this.moveTarget(p);
    // Zehn Treffer in Folge entzünden die Handschuhe: sechs Sekunden doppelte Punkte
    this.app.ui.combo(p.i, p.combo, 'Treffer'); if (p.combo >= 10 && !(p.fire > 0)) { p.fire = 6; p.combo = 0; S.play('fire'); S.say('Feuerfäuste!'); this.app.ui.pop(p.i, 'Punkte ×2!', '#ffb02e'); this.app.ui.edge(p.i, '#ff7a1f'); }
    const hot = p.fire > 0, col = hot ? '#ff7a1f' : zone === 2 ? '#ffd21f' : '#ffffff';
    this.fx.flash(side, y * S2, -1.35, col, 0.6 + zone * 0.32 + hot * 0.3, 0.2); if (zone) this.fx.ring(side, y * S2, -1.3, HEROES[p.i].color, 0.9 + zone * 0.6, false, 0.4);
    if (zone === 2) { this.app.stop(0.06); this.app.jolt(0.55); } this.boss.hurt = 0.35;
    S.play('punch', zone / 2); if (zone === 2) S.play('coin', 4); this.boss.squash = 1; this.boss.lean += side > 0 ? 0.13 : -0.13; this.shake = Math.max(this.shake, 0.1 + zone * 0.07 + e.power * 0.08);
    this.fx.burst(side, y * S2, -1.75, 6 + zone * 7, ['#ffd21f', '#ffffff', HEROES[p.i].color], 5, 0.9);
    if (p.combo && p.combo % 10 === 0) { this.app.ui.pop(p.i, `${p.combo} am Stück! +100`, '#ffd21f'); p.points += 100; }
    if (this.hp <= 0) this.ko();
    this.app.ui.boss(this.b.name, clamp(this.hp / this.max, 0, 1));
  }
  // Den Haken bekommen alle ab, die Faust von oben nur einer
  aimed(p) { return !p.out && (this.kind === 'hook' || this.kind === 'stomp' || this.both || p.i === this.victim); }
  moveTarget(p) {
    const spots = [[-0.5, 2.5], [0.5, 2.5], [-0.55, 1.5], [0.55, 1.5]].filter(([x, y]) => !p.target || x !== p.target.x || y !== p.target.y).filter(([x, y]) => !this.pl?.some((o) => o !== p && o.target && o.target.x === x && o.target.y === y));
    const [x, y] = spots[Math.floor(Math.random() * spots.length)];
    if (this.set.gold && (p.turns = (p.turns || 0) + 1) % 6 === 0) { p.goldT = 3; this.app.sound?.play('sparkle'); }
    p.target = { x, y }; p.moved = this.t; p.ring.scale.setScalar(2);
  }
  ko() {
    this.state = 'ko'; this.st = 0; this.hop = false; this.beaten++; this.toss = null; if (this.final) for (const p of this.pl) { p.points += BOSS_BONUS; this.app.ui.pop(p.i, `Endgegner besiegt! +${BOSS_BONUS}`, '#ffd21f'); this.app.ui.edge(p.i, '#ffd21f'); }
    this.app.stop(0.12); this.app.slowmo(0.3, 1); this.app.jolt(1.3); this.app.sound.play('ko'); this.app.sound.play('cheer'); this.fx.ring(this.boss.root.position.x, 2, -1.4, '#ffffff', 5, false, 0.8); this.fx.flash(this.boss.root.position.x, 2, -1.4, '#ffd21f', 5, 0.45);
    this.dizzy = 9; this.app.ui.cue(0, ''); this.app.ui.cue(1, ''); this.app.sound.say(`${this.b.name} ist besiegt!`);
    this.app.ui.banner('K.\u2009o.!'); this.fx.burst(0, 3, -2, 150, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#fff'], 10, 1.5);
  }
  update(dt, playing) {
    const t = (this.t += dt), B = this.boss, S = this.app.sound, ui = this.app.ui, lag = this.app.lag; this.st += dt;
    this.tricks(dt, playing);
    for (const p of this.pl) for (const e of p.m.take()) {
      if (e.type === 'jump') { p.jumpT = t; continue; }
      // Haken und Aufwärtshaken sieht die Kamera im flachen Bild, gerade Schläge an der Tiefe. Je Faust zählt nur eins davon.
      if (!playing || p.out > 0 || (e.type !== 'punch' && e.type !== 'flick') || t - (p.last?.[e.hand] ?? -9) < 0.36) continue;
      (p.last ??= {})[e.hand] = t; this.hit(p, e);
    }
    this.dizzy -= dt; B.hurt = Math.max(0, B.hurt - dt);
    for (const p of this.pl) { p.fire = Math.max(0, (p.fire || 0) - dt); ui.badge(p.i, p.fire > 0 && playing ? 'Feuerfäuste' : '', p.fire / 6, '#ff6a1f'); if (t - p.comboT > 1.3) ui.combo(p.i, 0); }
    if (playing && this.landed) { this.left -= dt; ui.clock(Math.max(0, Math.ceil(this.left))); if (this.left <= 0) { this.over = true; return; } }
    else if (!this.landed) ui.clock(Math.ceil(this.left));
    if (playing) for (const p of this.pl) if (p.out > 0) { p.out -= dt; ui.cue(p.i, ''); if (p.out <= 0) { p.out = 0; p.level.refill(); S.play('go'); } }
    const lv = this.lv, easy = this.app.easy; // je Level greifen die Monster schneller und öfter an
    if (playing) for (const p of this.pl) {
      if (p.level.update(p.points)) this.fx.burst(p.cx, 2.2, -0.5, 80, ['#ffd21f', '#7b4dff', '#46e6ff', '#fff'], 8, 1.3);
      if (lv > 1 && this.state === 'fight' && t - p.moved > Math.max(1.8, 4.5 - lv * 0.5)) this.moveTarget(p); // die Zielscheibe wandert
    }
    // Kurz vor Schluss räumt das laufende Monster den Ring für den Endgegner
    if (playing && !this.bossDone && this.left < BOSS_AT && this.state === 'fight') { this.state = 'ko'; this.st = 1.1; this.hop = true; this.dizzy = 0; this.pl.forEach((p) => ui.cue(p.i, '')); }
    // Ablauf
    const G = this.go;
    if (this.state === 'enter') {
      this.vy -= 22 * dt; B.root.position.y += this.vy * dt;
      if (B.root.position.y <= 0) { if (!this.landed) { this.landed = true; this.shake = 0.6; B.squash = 1.6; S.play('hit'); S.play('punch', 1); this.fx.ring(B.root.position.x, 0.12, -3, this.b.king ? '#ffd21f' : '#ffffff', 4.5, true, 0.8); this.app.jolt(this.b.king ? 1 : 0.5); S.play('growl'); ui.banner(this.b.name); this.st = 0; } B.root.position.y = 0; this.vy = 0; if (this.st > 1.3 && playing) { this.state = 'fight'; S.play('go'); } }
    } else if (this.state === 'fight' && playing) {
      if (!this.wild || this.dizzy <= 0) this.nextAttack -= dt;
      if (this.nextAttack <= 0 && this.dizzy <= 0 && !this.toss && this.pl.some((p) => !p.out)) {
        const follow = this.chain > 0; if (follow) this.chain--; else { this.chain = series(lv, this.wild, Math.random()) - 1 + (this.set.extra && Math.random() < 0.5 ? 1 : 0); this.pl.forEach((p) => { p.bled = false; }); }
        // In einer Serie wechselt der Schlag meistens, damit Stehenbleiben nicht reicht
        this.kind = follow && Math.random() < 0.75 ? (this.kind === 'hook' ? 'smash' : 'hook')   : Math.random() < 0.55 ? 'hook' : 'smash'; if (this.set.stomp && this.prev !== 'stomp' && Math.random() < 0.34) this.kind = 'stomp'; this.prev = this.kind; this.both = this.wild && this.kind === 'smash' && this.pl.length === 2 && Math.random() < 0.5; this.feint = 0; this.state = 'attack'; this.st = 0; const fit = this.pl.filter((p) => !p.out); this.victim = (fit.find((p) => p.i !== this.victim) || fit[0]).i; this.arm = this.pl.length === 2 ? this.victim : Math.random() < 0.5 ? 0 : 1; this.judged = false;
        this.warn = warning(lv, easy, this.wild, follow) + lag;
        this.pl.forEach((p) => { p.safe = false; }); if (this.wild) { this.hopT = 0.42; G.x = (Math.random() < 0.5 ? -1 : 1) * 0.45; } S.play('warn'); S.say(this.kind === 'hook' ? 'Ducken!' : this.kind === 'stomp' ? 'Hüpf!' : 'Zur Seite!');
      }
    } else if (this.state === 'attack') {
      for (const p of this.pl) { const target = this.aimed(p); if (!target) { p.safe = true; continue; } if (this.st > this.warn - 0.35 && (this.kind === 'stomp' ? t - (p.jumpT ?? -9) < 0.55 : this.kind === 'hook' ? p.m.duck : p.m.lane !== 0 || p.m.duck)) p.safe = true; ui.cue(p.i, this.st < this.warn + lag ? (this.kind === 'hook' ? 'duck' : this.kind === 'stomp' ? 'jump' : 'both') : ''); }
      if (!this.judged && this.st > this.warn + 0.25 + lag) {
        this.judged = true; if (this.kind === 'stomp') { this.shake = 0.8; B.squash = 1.8; S.play('rumble'); S.play('hit'); this.app.jolt(0.8); for (const [r, d] of [[4, 0.5], [7, 0.8]]) this.fx.ring(B.root.position.x, 0.15, -2.2, '#ffb02e', r, true, d); } const targets = this.pl.filter((p) => this.aimed(p)), bad = targets.filter((p) => !p.safe);
        targets.forEach((p) => { if (p.safe) { p.dodged++; p.points += 50; const heart = ++p.row % HEAL === 0 && p.level.heal(); if (heart) S.play('sparkle'); ui.pop(p.i, heart ? 'Ausgewichen! +1 Herz' : 'Ausgewichen! +50', '#7dffb0'); } else { p.combo = p.row = 0; const minus = Math.max(0, Math.min(PENG, p.points)); p.points -= minus; ui.peng(p.i, minus); if (!p.bled && p.level.lose()) { p.out = this.wild ? 2.4 : 3.2; p.points = Math.max(0, p.points - OUT); } p.bled = true; } }); // eine Serie kostet höchstens ein Herz
        if (this.pl.every((p) => p.out)) { this.hp = this.max; this.chain = 0; ui.boss(this.b.name, 1); } // alle müssen neu ansetzen, das Monster ist wieder frisch
        if (bad.length) { S.play('peng'); this.app.jolt(0.8); this.laugh = 1; this.shake = 0.7; this.hp = Math.min(this.max, this.hp + this.max * 0.04); ui.boss(this.b.name, this.hp / this.max); }
        if (bad.length < targets.length && !this.chain) { this.dizzy = dizziness(lv, this.wild); S.play('turbo'); }
      }
      if (this.st > this.warn + (this.wild ? 0.5 : 0.7) + lag) { this.state = 'fight'; G.wait = Math.min(G.wait, 0.15); this.nextAttack = this.chain ? (this.wild ? 0.1 : 0.4) : pause(this.b.every * (this.angry ? 0.6 : 1), lv, easy, this.pl.length, Math.random(), this.wild); this.pl.forEach((p) => !p.out && ui.cue(p.i, '')); }
    } else if (this.state === 'ko' && this.st > 2.2) { if (!this.final) this.n++; this.spawn(); }
    if (this.state === 'fight') this.pl.forEach((p) => !p.out && ui.cue(p.i, !p.m.present ? 'lost' : playing && t - p.comboT > 2.5 ? 'punch' : ''));

    // Monster bewegen: wandern, wegducken, näher kommen. Vor einem Angriff tritt es heran, benommen bleibt es stehen.
    if (this.state === 'fight' && playing && this.dizzy <= 0) {
      G.wait -= dt; G.duck -= dt;
      if (G.wait <= 0 && this.wild) { // springt, taucht ab, stürmt vor oder täuscht einen Schlag an
        const what = Math.random(), old = G.x; G.near = 0; G.duck = 0;
        if (what < 0.2) { this.feint = 0.5; G.near = 1.7; S.play('growl'); this.pl.forEach((p) => !p.out && ui.pop(p.i, 'Buh!', '#ffb02e')); }
        else { if (what < 0.4) G.duck = 0.6; else G.near = Math.random() < 0.4 ? 1 : 0; G.x = -Math.sign(old || Math.random() - 0.5) * (0.5 + Math.random() * 0.6); if (this.set.blink && Math.random() < 0.45) this.blink(); else this.hopT = 0.42; S.play('swing'); }
        G.wait = Math.max(0.45, 0.85 - lv * 0.05) * (this.angry ? 0.75 : 1) * (0.7 + Math.random() * 0.6);
      } else if (G.wait <= 0) {
        const far = Math.min(1, 0.55 + lv * 0.09), what = Math.random();
        if (what < 0.25 && lv > 1) G.duck = 0.9; else if (what < 0.45) G.near = G.near ? 0 : 1;
        else G.x = -Math.sign(G.x || Math.random() - 0.5) * far * (0.6 + Math.random() * 0.4);
        G.wait = Math.max(0.9, 2.3 - lv * 0.18) * (0.7 + Math.random() * 0.6);
      }
    } else if (this.state === 'attack') { G.x = this.pl.length === 2 && this.kind === 'smash' && !this.both ? (this.victim ? 0.6 : -0.6) : this.wild ? G.x : 0; G.near = 1; G.duck = 0; } else if (this.dizzy > 0) { G.x = 0; G.near = 0.5; G.duck = 0; }
    this.feint = Math.max(0, this.feint - dt); this.laugh = Math.max(0, this.laugh - dt);
    this.hopT = Math.max(0, this.hopT - dt); if (this.state === 'fight' || this.state === 'attack') B.root.position.y = Math.max(Math.sin((this.hopT / 0.42) * Math.PI) * 0.55, this.laugh > 0 ? Math.abs(Math.sin(this.laugh * 11)) * 0.28 : 0);
    this.near = damp(this.near, G.near, this.wild ? 9 : 3, dt); this.low = damp(this.low, G.duck > 0 && this.state === 'fight' ? 1 : 0, 9, dt);
    B.squash = damp(B.squash, 0, 9, dt); B.lean = damp(B.lean, 0, 6, dt);
    const dz = this.dizzy > 0, breathe = Math.sin(t * 3) * 0.02;
    B.body.scale.set(1 + B.squash * 0.14 - breathe, (1 - B.squash * 0.16 + breathe) * (1 - this.low * 0.32), 1 + B.squash * 0.1);
    if (this.state === 'attack' && this.kind === 'stomp') { const up = clamp((this.st - this.warn * 0.45) / (this.warn * 0.55 + 0.22), 0, 1); B.root.position.y = Math.max(B.root.position.y, Math.sin(up * Math.PI) * 1.9); }
    let rx = 0, z = -3.1 + this.near * 0.75, ry = 0; const L = [0.35, -0.35], X = [-0.25, -0.25];
    if (this.state === 'attack') {
      const w = this.warn, wind = clamp(this.st / (w * 0.7), 0, 1), go = clamp((this.st - w) / 0.22, 0, 1), back = clamp((this.st - w - 0.35) / 0.35, 0, 1), k = this.arm, s = k ? 1 : -1;
      if (this.kind === 'stomp') { X[0] = X[1] = mix(-0.25, -2.9, wind) * (1 - go) - 0.5 * go; L[0] = 0.4; L[1] = -0.4; }
      else if (this.kind === 'hook') { L[k] = s * mix(mix(0.3, 2.0, wind), 1.3, go); X[k] = mix(0, -1.35, go * (1 - back)); ry = s * (mix(0, 0.75, wind) - go * 1.7 * (1 - back) - back * 0.75); }
      else { X[k] = mix(mix(-0.25, -3.0, wind), -1.1, go) * (1 - back * 0.7); L[k] = s * 0.15; rx = go * 0.32 * (1 - back) - wind * 0.12 * (1 - go); z += go * 0.7 * (1 - back); }
      if (this.both) { X[1 - k] = X[k]; L[1 - k] = -L[k]; }
      B.arms[k].scale.setScalar(1 + wind * 0.35 * (1 - back) + Math.sin(t * 24) * 0.05 * wind * (1 - go));
    } else B.arms.forEach((a) => a.scale.setScalar(damp(a.scale.x, 1, 8, dt)));
    if (this.feint > 0 && this.state === 'fight') { X[0] = X[1] = -2.6; rx = 0.2; }
    if (dz) { ry += Math.sin(t * 5) * 0.2; L[0] = 0.8 + Math.sin(t * 6) * 0.3; L[1] = -0.8 + Math.sin(t * 6) * 0.3; }
    B.arms.forEach((a, i) => { const q = this.state === 'attack' ? 26 : 9; a.rotation.z = damp(a.rotation.z, this.state === 'attack' && (i === this.arm || this.both || this.kind === 'stomp') ? L[i] : -L[i] * (dz ? 1 : -1) * -1, q, dt); a.rotation.x = damp(a.rotation.x, X[i], q, dt); });
    if (this.state === 'ko' && this.hop) B.root.position.y = Math.max(0, this.st - 1.1) ** 2 * 14; else if (this.state === 'ko') { const k = clamp(this.st / 0.7, 0, 1); rx = -k * k * 1.5; z -= k * 1.2; }
    B.body.rotation.set(damp(B.body.rotation.x, rx, 14, dt), damp(B.body.rotation.y, ry, 14, dt), B.lean - clamp(G.x - B.root.position.x, -1, 1) * 0.22 + (dz ? Math.sin(t * 5) * 0.1 : Math.sin(t * 1.7) * 0.03));
    B.root.position.z = damp(B.root.position.z, z, 12, dt); B.root.position.x = damp(B.root.position.x, G.x + (dz ? 0 : Math.sin(t * 1.3) * 0.12), this.wild ? 8 : Math.min(6, 3 + lv * 0.3), dt);
    B.stars.visible = dz; B.stars.rotation.y = t * 3.4;
    B.pupils.forEach((p, i) => { p.position.x = (i ? 0.36 : -0.36) + (dz ? Math.cos(t * 9 + i * 3) * 0.1 : Math.sin(t * 0.9) * 0.06); p.scale.y = damp(p.scale.y, B.hurt > 0 ? 0.25 : 1, 22, dt); p.position.y = 2.4 + (dz ? Math.sin(t * 9 + i * 3) * 0.1 : 0); });
    const angry = this.state === 'attack' ? 0.55 : 0.28; B.brows.forEach((m, i) => { m.rotation.z = damp(m.rotation.z, (i ? 1 : -1) * (dz ? -0.4 : angry), 9, dt); m.position.y = 2.82 + (dz ? 0.12 : 0) + B.squash * 0.1; });
    B.mouth.scale.y = damp(B.mouth.scale.y, this.state === 'attack' || this.feint > 0 || this.laugh > 0 ? 1.7 : dz ? 1.4 : 0.8 + B.squash, 10, dt);

    // Handschuhe folgen den echten Händen
    for (const p of this.pl) p.g.forEach((m, h) => {
      p.punch[h] = Math.max(0, p.punch[h] - dt * 4.2); const r = p.m.hand[h ? 'r' : 'l'].rel, k = Math.sin(Math.min(1, p.punch[h]) * Math.PI);
      const guard = r.y > 0.75 ? 0.62 : r.y; // hängende Arme bleiben am Bildrand sichtbar
      const x = p.cx + clamp(r.x * 1.0, -1.1, 1.1) + p.m.offset * 0.3, y = 1.62 - clamp(guard, -1.1, 0.75) * 0.78 + (p.m.duck ? -0.45 : 0);
      m.position.set(damp(m.position.x, mix(x, p.aim[h][0], k), 28, dt), damp(m.position.y, mix(y, p.aim[h][1], k), 28, dt), mix(0.6, -1.55, k));
      if (p.fire > 0 && m.visible) for (let q = 0; q < 2; q++) if (Math.random() < dt * 50) this.fx.sparks.one(m.position.x + (Math.random() - 0.5) * 0.4, m.position.y + 0.1, m.position.z + (Math.random() - 0.5) * 0.4, 0, 1.9, 0, q ? '#ffb02e' : '#ff4a1f', 0.3, 0.45, 0);
      m.rotation.set(1.15 * (1 - k), (h ? 1 : -1) * 0.2 * (1 - k), (h ? 1 : -1) * 0.25 * (1 - k)); m.visible = p.m.present && !p.out;
    });
    for (const p of this.pl) { const k = this.boss.root.scale.x; p.ring.visible = playing && !p.out && (this.state === 'fight' || this.dizzy > 0) && this.state !== 'ko' && this.state !== 'enter'; p.ring.position.set(B.root.position.x + p.target.x * k, p.target.y * k * (1 - this.low * 0.32) + breathe * 3 + B.root.position.y, B.root.position.z + 1.5 * k); p.ring.scale.setScalar(damp(p.ring.scale.x, 1 + Math.sin(t * 7) * 0.08, 9, dt)); p.ring.rotation.z = t; (p.trail ||= []).push({ t, x: p.ring.position.x, y: p.ring.position.y / k }); while (p.trail[0].t < t - 0.6) p.trail.shift(); }
    const ex = 0.5 + clamp(this.dizzy, 0, 1); this.fans.forEach((m, i) => { m.position.y = m.userData.y + Math.max(0, Math.sin(t * (4 + (i % 5) * 0.6) + i)) * 0.22 * ex; });
    this.beams.forEach((m) => { m.rotation.z = Math.sin(t * (this.final ? 1.5 : 0.7) + m.userData.i * 1.7) * 0.32; m.rotation.x = 0.12 + Math.sin(t * 0.5 + m.userData.i) * 0.15; });
    this.shake = Math.max(0, this.shake - dt * 1.4); const q = this.shake * 0.35;
    const duck = this.pl.filter((p) => p.m.duck).length / this.pl.length; this.duckV = damp(this.duckV || 0, duck, 9, dt);
    this.cam.position.set(Math.sin(t * 61) * q, 2.25 - this.duckV * 0.55 + Math.sin(t * 53) * q, 4.9); this.cam.lookAt(0, 1.95, -3); this.cam.fov = fit(47, this.cam.aspect); this.cam.updateProjectionMatrix();
    this.fx.update(dt); this.pl.forEach((p) => ui.score(p.i, p.points));
  }
  // Besonderheiten der höheren Level: Gold, Wurfgeschosse, Schutzblase, Wut und Dunkelheit
  tricks(dt, playing) {
    const Q = this.set, t = this.t, S = this.app.sound, ui = this.app.ui, B = this.boss, x = B.root.position.x, calm = playing && this.state === 'fight' && this.dizzy <= 0;
    for (const p of this.pl) { p.goldT = Math.max(0, (p.goldT || 0) - dt); p.gold.visible = p.goldT > 0; if (p.goldT > 0) { p.gold.rotation.z = -t * 2; p.gold.scale.setScalar(1.15 + Math.sin(t * 12) * 0.15); if (Math.random() < dt * 20) this.fx.sparks.one(p.ring.position.x + (Math.random() - 0.5) * 0.6, p.ring.position.y + (Math.random() - 0.5) * 0.6, p.ring.position.z, 0, 0.6, 0.4, '#ffd21f', 0.22, 0.5, 0); } }
    if (Q.throws) {
      const fit = this.pl.filter((p) => !p.out); this.nextThrow -= calm ? dt : 0;
      if (calm && !this.toss && this.nextThrow <= 0 && fit.length) { const p = fit.find((q) => q.i !== this.lastToss) || fit[0]; this.lastToss = p.i; this.toss = { p, k: 0, x, y: 2.6 * B.root.scale.y, dur: (this.app.easy ? 1.5 : 1.2) }; this.nextThrow = 5.5 - this.no * 0.2 + Math.random() * 1.5; this.feint = 0.3; this.nextAttack = Math.max(this.nextAttack, 0.5); S.play('swing'); S.play('growl'); ui.pop(p.i, `${Q.throws.name}! Box sie weg!`.replace(/^(Schneeball|Lavabrocken|Goldklumpen)! Box sie/, '$1! Box ihn'), '#ffb02e'); }
      const T = this.toss; this.ball.visible = !!T;
      if (T) {
        T.k += dt / T.dur; const k = T.k, late = this.app.lag / T.dur + 0.12; this.ball.position.set(mix(T.x, T.p.cx * 0.8, k), mix(T.y, 1.75, k) + Math.sin(Math.min(1, k) * Math.PI) * 0.9, mix(-1.9, 1.2, Math.min(k, 1))); this.ball.rotation.set(t * 9, t * 5, 0); this.ball.scale.setScalar(1 + Math.min(k, 1) * 0.25);
        if (Math.random() < dt * 40) this.fx.sparks.one(this.ball.position.x, this.ball.position.y, this.ball.position.z - 0.2, 0, 0.3, -1, Q.throws.c, 0.3, 0.4, 0);
        if (k > 1 + late || T.p.out > 0) { const p = T.p; this.toss = null; this.ball.visible = false; if (p.out > 0) return; if (p.m.lane !== 0 || p.m.duck) { p.points += 20; ui.pop(p.i, 'Ausgewichen! +20', '#7dffb0'); } else { const minus = Math.min(PENG, p.points); p.points -= minus; p.combo = 0; ui.peng(p.i, minus); S.play('peng'); this.app.jolt(0.6); this.shake = 0.5; this.laugh = 1; } }
      }
    }
    if (Q.shield) {
      if (calm && !this.armor && t > this.nextArmor && this.hp > this.max * 0.3) { this.armor = Q.shield * this.pl.length; S.play('shield'); this.pl.forEach((p) => !p.out && ui.pop(p.i, 'Schutzblase!', '#7df0ff')); }
      this.dome.visible = this.armor > 0 && this.state !== 'ko'; const k = B.root.scale.x * (1 + Math.sin(t * 5) * 0.02); this.dome.position.set(x, 1.8 * k + B.root.position.y, B.root.position.z); this.dome.scale.set(k, k * 1.08, k * 0.7); this.dome.material.opacity = 0.12 + 0.16 * this.armor / (Q.shield * this.pl.length) + B.squash * 0.2;
    }
    if (Q.rage) {
      if (calm && !this.angry && this.hp < this.max * 0.5) { this.angry = true; ui.banner('Wut!'); S.play('growl'); S.play('rumble'); this.shake = 0.6; this.fx.ring(x, 2, -1.6, '#ff3d1f', 4, false, 0.6); }
      if (this.angry && this.state !== 'ko' && Math.random() < dt * 40) this.fx.sparks.one(x + (Math.random() - 0.5) * 2.4, 2.2 + Math.random() * 1.6, B.root.position.z + 0.6, 0, 2.2, 0, Math.random() < 0.5 ? '#ff3d1f' : '#ffb02e', 0.36, 0.5, 0);
    }
    if (Q.dark) {
      this.nextNight -= calm ? dt : 0; if (this.nextNight <= 0) { this.nextNight = 13; this.night = 5; S.play('slide'); this.pl.forEach((p) => !p.out && ui.pop(p.i, 'Licht aus!', '#b8a6ff')); }
      this.night = Math.max(0, this.night - dt); this.dim = damp(this.dim ?? 1, this.night > 0 ? 0.1 : 1, 6, dt); this.light.d.intensity = 2.9 * this.dim; this.light.hemi.intensity = 1.05 * (0.12 + 0.88 * this.dim); this.sky.material.color.setScalar(0.15 + 0.85 * this.dim);
    }
  }
  // Verschwindet in einer Wolke und steht sofort woanders
  blink() {
    const B = this.boss, z = -1.8, puff = (x) => { this.fx.burst(x, 1.8, z, 34, ['#ffffff', '#bfe6ff', this.b.belly], 6, 1); this.fx.ring(x, 1.9, z, '#bfe6ff', 2.4, false, 0.4); };
    puff(B.root.position.x); this.go.x = (B.root.position.x > 0 ? -1 : 1) * (0.7 + Math.random() * 0.45); B.root.position.x = this.go.x; puff(this.go.x); B.squash = 1; this.app.sound.play('slide');
  }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
  result() {
    const r = outcome(this.app, 'boxing', this.no, STAGES.length, Math.max(...this.pl.map((p) => p.level.stars)));
    return { title: r.title, say: r.say, next: r.next, winner: -1, team: true, rows: this.pl.map((p) => ({ i: p.i, value: p.points, level: p.level, stars: p.level.stars, unit: 'Punkte', extra: `${missingText(p.level, p.points)}${this.beaten} Monster besiegt, ${p.hits} Treffer, ${p.exact} Volltreffer, ${p.dodged}-mal ausgewichen` })) };
  }
  dispose() { dispose(this.scene); }
}
unlockable(BoxingGame, STAGES, { ask: 'Welcher Ring?' });
