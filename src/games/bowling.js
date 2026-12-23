// Pinguin-Bowling: Arm hochschwingen wirft, danach lenkt der Arm die rollende Kugel über die lange Bahn. Beide spielen gleichzeitig.
import { W, LEN, R, STARS, BLOCKS, EDGE, steering, layout } from './bowling-rules.js';
import RAPIER from '../../vendor/rapier.mjs';
import { THREE, G, part, fuse, mesh, clay, shiny, glow, bend, sun, Confetti, backdrop, clamp, damp, dispose, rng } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { Level } from '../levels.js';

let ready;
export const loadPhysics = () => (ready ||= RAPIER.init());

const PH = 0.72, ROUNDS = 5, MOST = 8; // Bahnbreite, Bahnlänge, Kugelradius, Pinguinhöhe
const STEP = 1 / 120;

function penguinGeo() {
  return fuse([
    part(G.ball, '#1d2347', [0, 0, 0], [0, 0, 0], [0.185, 0.3, 0.175]), part(G.ball, '#1d2347', [0, 0.22, 0], [0, 0, 0], [0.16, 0.15, 0.155]),
    part(G.ball, '#ffffff', [0, -0.05, 0.045], [0, 0, 0], [0.145, 0.23, 0.145]), part(G.lowBall, '#ffffff', [-0.055, 0.215, 0.085], [0, 0, 0], [0.075, 0.09, 0.08]), part(G.lowBall, '#ffffff', [0.055, 0.215, 0.085], [0, 0, 0], [0.075, 0.09, 0.08]),
    part(G.lowBall, '#1c1430', [-0.05, 0.235, 0.155], [0, 0, 0], 0.024), part(G.lowBall, '#1c1430', [0.05, 0.235, 0.155], [0, 0, 0], 0.024),
    part(G.cone, '#ff9d1f', [0, 0.18, 0.2], [Math.PI / 2, 0, 0], [0.045, 0.11, 0.035]),
    part(G.lowBall, '#ff9d1f', [-0.08, -0.33, 0.07], [0, 0, 0], [0.07, 0.03, 0.1]), part(G.lowBall, '#ff9d1f', [0.08, -0.33, 0.07], [0, 0, 0], [0.07, 0.03, 0.1]),
    part(G.lowBall, '#1d2347', [-0.2, -0.02, 0], [0, 0, -0.35], [0.045, 0.17, 0.09]), part(G.lowBall, '#1d2347', [0.2, -0.02, 0], [0, 0, 0.35], [0.045, 0.17, 0.09]),
  ]);
}

// Aufstellungen: je zehn Plätze [Seite, Tiefe], dazu wie weit und wie schnell die Gruppe hin und her rutscht
const rows = (...r) => r.flatMap((n, k) => Array.from({ length: n }, (_, j) => [(j - (n - 1) / 2) * 0.54, k * 0.46]));
const FORMS = {
  classic: { at: rows(1, 2, 3, 4), slide: 0, pace: 0 },
  wedge: { at: rows(4, 3, 2, 1), slide: 0, pace: 0 },
  gap: { at: [-1, 1].flatMap((s) => [[0.8, 0], [0.39, 0.42], [0.82, 0.84], [0.41, 1.26], [0.8, 1.6]].map(([x, z]) => [s * x, z])), slide: 0, pace: 0 },
  train: { at: rows(2, 2, 2, 2, 2), slide: 0.8, pace: 0.9 },
  snake: { at: Array.from({ length: 10 }, (_, k) => [Math.sin(k * 0.75) * 0.42, k * 0.3]), slide: 0.6, pace: 1.2 },
};
const formFor = (level) => level < 5 ? ['classic', 'wedge', 'gap', 'train'][level - 1] : ['snake', 'gap', 'train'][Math.floor(Math.random() * 3)];

class Lane {
  constructor(game, i, x) {
    this.g = game; this.i = i; this.x = x; this.app = game.app; this.motion = this.app.tracker.players[i];
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 400); this.camP = new THREE.Vector3(x, 2.7, 5.2); this.camL = new THREE.Vector3(x, 0.8, -6);
    this.hero = new Hero(i); this.hero.root.rotation.y = Math.PI; game.scene.add(this.hero.root);
    this.aim = 0; this.state = 'aim'; this.wait = 0; this.round = 0; this.shot = 0; this.total = 0; this.frames = []; this.downBefore = 0; this.strikes = 0; this.level = new Level(this.app, i, 'bowling'); this.total = this.level.base; this.form = FORMS.classic; this.slideT = 0;
    const w = game.world;
    const c = HEROES[i];
    this.ball = mesh([part(new THREE.IcosahedronGeometry(1, 3), '#f7fbff', [0, 0, 0], [0, 0, 0], R), ...Array.from({ length: 7 }, (_, k) => { const a = k * 2.4, y = 1 - (k / 6) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)); return part(G.lowBall, k % 2 ? c.color : '#bfe0fb', [Math.cos(a) * r * R * 0.9, y * R * 0.9, Math.sin(a) * r * R * 0.9], [0, 0, 0], R * 0.3); })], clay);
    game.scene.add(this.ball);
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 1, 1).setCcdEnabled(true));
    w.createCollider(RAPIER.ColliderDesc.ball(R).setMass(4.2).setFriction(0.25).setRestitution(0.05), this.body);
    this.arrow = mesh([part(G.box, c.accent, [0, 0, -0.9], [0, 0, 0], [0.1, 0.02, 1.2]), part(G.cone, c.accent, [0, 0, -1.75], [-Math.PI / 2, 0, 0], [0.2, 0.42, 0.02])], glow, false);
    game.scene.add(this.arrow);
    this.stars = Array.from({ length: STARS }, () => { const m = mesh([part(G.star, '#ffcf1a', [0, 0, 0], [0, 0, 0], 0.26)], glow, false); game.scene.add(m); return { m }; });
    this.blocks = Array.from({ length: BLOCKS }, () => { const m = mesh([part(G.ball, '#ffffff', [0, 0.26, 0], [0, 0, 0], [0.34, 0.32, 0.34]), part(G.ball, '#ffffff', [0, 0.7, 0], [0, 0, 0], 0.24), part(G.cone, '#ff8a1f', [0, 0.7, 0.3], [Math.PI / 2, 0, 0], [0.05, 0.24, 0.05]), part(G.lowBall, '#22193c', [-0.09, 0.79, 0.2], [0, 0, 0], 0.035), part(G.lowBall, '#22193c', [0.09, 0.79, 0.2], [0, 0, 0], 0.035), part(G.torus, '#ff3d5a', [0, 0.5, 0], [Math.PI / 2, 0, 0], [0.2, 0.2, 0.3])], clay); game.scene.add(m); return { m }; });
    this.steer = 0; this.throws = 0; this.got = 0; this.place();
    this.pins = [];
    for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) this.addPin(x + (k - r / 2) * 0.54, -LEN + 2.4 - r * 0.46);
    this.rack(true);
  }
  addPin(x, z) {
    const b = this.g.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, PH / 2, z).setAngularDamping(0.35).setLinearDamping(0.15).setCcdEnabled(true));
    const pts = []; for (const [r, y] of [[0.115, -0.36], [0.18, -0.12], [0.165, 0.1], [0.14, 0.25], [0.06, 0.36]]) for (let k = 0; k < 10; k++) pts.push(Math.cos((k / 10) * 6.2832) * r, y, Math.sin((k / 10) * 6.2832) * r);
    this.g.world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setMass(1.3).setFriction(0.7).setRestitution(0.25), b);
    const m = mesh(this.g.pinGeo, clay); this.g.scene.add(m);
    this.pins.push({ b, m, x, z, down: false, hop: 0, out: false });
  }
  rack(all) {
    if (all) {
      const f = (this.form = FORMS[formFor(this.level.n)]); this.slideT = 0; // je Level eine schwierigere Aufstellung
      this.pins.forEach((p, k) => { p.home = this.x + f.at[k][0]; p.x = p.home; p.z = -LEN + 2.4 - f.at[k][1]; });
    }
    for (const p of this.pins) {
      if (all) { p.down = false; p.out = false; p.drop = 0.5 + Math.random() * 0.35; }
      if (p.down) { p.out = true; p.b.setEnabled(false); p.m.visible = false; continue; }
      p.b.setEnabled(true); p.m.visible = true;
      p.b.setTranslation({ x: p.x, y: PH / 2, z: p.z }, true); p.b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); p.b.setLinvel({ x: 0, y: 0, z: 0 }, true); p.b.setAngvel({ x: 0, y: 0, z: 0 }, true); p.b.sleep();
    }
    if (all) this.downBefore = 0;
  }
  place() {
    const { stars, blocks } = layout(this.level.n); this.got = 0;
    this.stars.forEach((o, i) => { const q = stars[i]; o.on = !!q; o.m.visible = o.on; if (q) { o.x = this.x + q[0]; o.z = -q[1]; o.m.position.set(o.x, 0.42, o.z); } });
    this.blocks.forEach((o, i) => { const q = blocks[i]; o.on = !!q; o.m.visible = o.on; if (q) { o.x = this.x + q[0]; o.z = -q[1]; o.m.position.set(o.x, 0, o.z); } });
  }
  // Die Kugel rollt gleichmäßig und folgt träge dem Arm. Kurz vor den Pinguinen übernimmt die Physik.
  guide(dt) {
    const b = this.body.translation(), S = this.app.sound, m = this.motion;
    this.steer = damp(this.steer, this.rollT > 0.45 && m.present ? steering(m) : 0, 5, dt); this.slow = Math.max(0, (this.slow || 0) - dt);
    if (b.z < -LEN + 3.6) return;
    const pace = this.pace * (this.slow > 0 ? 0.55 : 1), v = this.body.linvel();
    let vx = this.steer * 2.7;
    if (b.z < -LEN + 15) { const left = this.pins.filter((p) => !p.down && !p.out), mid = left.reduce((a, p) => a + p.x, 0) / (left.length || 1); vx = vx * 0.75 + clamp((mid - b.x) * 1.5, -1, 1) * (this.app.easy ? 1.3 : 0.6); } // kleine Hilfe zum Schluss
    const x = b.x - this.x; if ((x > EDGE && vx > 0) || (x < -EDGE && vx < 0)) vx = 0;
    vx = damp(v.x, vx, 4.5, dt); const vz = damp(v.z, -pace, 3, dt);
    this.body.setLinvel({ x: vx, y: Math.min(0, v.y), z: vz }, true); this.body.setAngvel({ x: vz / R, y: 0, z: -vx / R }, true);
    for (const o of this.stars) if (o.on && Math.abs(o.z - b.z) < 0.55 && Math.abs(o.x - b.x) < (this.app.easy ? 0.58 : 0.48)) { o.on = o.m.visible = false; this.total++; this.got++; S.play('coin', Math.min(5, this.got - 1)); this.g.fx.burst(o.x, 0.5, o.z, 6, ['#ffd21f', '#fff3a0'], 3, 0.6); }
    for (const o of this.blocks) if (o.on && Math.abs(o.z - b.z) < 0.5 && Math.abs(o.x - b.x) < 0.5) { o.on = o.m.visible = false; this.slow = 0.9; S.play('hit'); this.g.fx.burst(o.x, 0.5, o.z, 26, ['#ffffff', '#bfe6ff', '#ff8a1f'], 5, 1); this.app.ui.pop(this.i, 'Rums!', '#ffffff'); this.body.setLinvel({ x: vx + Math.sign(b.x - o.x || 1) * 1.2, y: 0, z: vz * 0.5 }, true); }
  }
  throwBall(e) {
    const sp = (this.pace = (this.app.easy ? 9 : 10.5) + e.power * 2.5 + Math.min(3, (this.level.n - 1) * 0.4)), vx = clamp(e.side, -1, 1) * 0.5; this.throws++; this.steer = 0; this.slow = 0;
    this.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    this.body.setTranslation({ x: this.x + this.aim, y: R + 0.04, z: -0.5 }, true);
    this.body.setLinvel({ x: vx, y: 0, z: -sp }, true); this.body.setAngvel({ x: -sp / R, y: 0, z: 0 }, true);
    this.state = 'roll'; this.rollT = 0; this.hitT = 0; this.release = 0.45;
    this.app.sound.play('swing'); this.app.sound.play('roll');
  }
  // Die Pinguine rutschen gemeinsam hin und her, bis die Kugel kurz vor ihnen ist
  slide(dt) {
    const f = this.form; if (!f.slide || (this.state === 'roll' && this.body.translation().z < -LEN + 4.6) || this.state === 'show' || this.state === 'done') return;
    this.slideT += dt; const dx = Math.sin(this.slideT * f.pace * (1 + Math.max(0, this.level.n - 4) * 0.12)) * f.slide;
    for (const p of this.pins) if (!p.down && !p.out) { p.x = p.home + dx; p.b.setTranslation({ x: p.x, y: PH / 2, z: p.z }, false); }
  }
  fallen(p) { const q = p.b.rotation(), up = 1 - 2 * (q.x * q.x + q.z * q.z), t = p.b.translation(); return up < 0.8 || t.y < PH / 2 - 0.12 || Math.hypot(t.x - p.x, t.z - p.z) > 0.6; }

  update(dt, t, playing) {
    const m = this.motion, ui = this.app.ui, S = this.app.sound, H = this.hero;
    const events = m.take(); this.slide(dt);
    if (this.state === 'done' && this.round < this.g.rounds) { this.state = 'show'; this.wait = 0.6; this.again = true; } // das andere Kind hat eine Runde dazugewonnen
    let cue = '';
    if (this.state === 'aim') {
      const lim = W / 2 - R - 0.03;
      this.aim = damp(this.aim, clamp(m.offset * 0.6, -lim, lim), 7, dt);
      this.wait -= dt;
      const th = events.find((e) => e.type === 'throw');
      if (playing && this.wait <= 0) { cue = m.present ? 'throw' : 'lost'; if (th) { this.throwBall(th); cue = ''; } }
    } else if (this.state === 'roll') {
      this.rollT += dt; this.guide(dt); if (playing && this.throws === 1 && this.rollT < 2.4) cue = m.present ? 'steer' : 'lost';
      const b = this.body.translation(), v = this.body.linvel(), sp = Math.hypot(v.x, v.z);
      for (const p of this.pins) if (!p.down && !p.out && this.fallen(p)) { p.down = true; S.play('pin', Math.random()); if (Math.random() < 0.5) S.play('squeak', Math.random()); const q = p.b.translation(); this.g.fx.burst(q.x, 0.5, q.z, 5, ['#ffffff', '#bfe6ff'], 3.5, 0.7); this.hitT ||= this.rollT; }
      const inPit = b.z < -LEN - 0.4 || b.y < -0.5;
      if (sp < 0.5 && !inPit && b.z < -LEN + 3.6) this.body.applyImpulse({ x: 0, y: 0, z: -3 }, true);
      if ((inPit && this.rollT > 1.2 && (this.pitT = (this.pitT || 0) + dt) > (this.hitT ? 1.8 : 0.6)) || this.rollT > 18) { this.pitT = 0; this.count(); }
    } else if (this.state === 'show') {
      this.wait -= dt;
      if (this.wait <= 0) this.nextShot();
    }
    this.release = Math.max(0, (this.release || 0) - dt);
    ui.cue(this.i, this.state === 'done' ? '' : cue);
    ui.score(this.i, this.total); 
    if (playing && (this.state !== 'show' || this.wait < 1) && this.level.update(this.total)) this.g.longer(); // erst das Ergebnis zeigen, dann den Aufstieg

    // Figur und Ball
    H.root.position.set(this.x + this.aim - 0.55, 0, 1.0);
    if (this.state === 'done') { H.root.rotation.y = damp(H.root.rotation.y, 0.2, 5, dt); H.cheer(dt, t); }
    else if (this.state === 'show' && this.good) { H.root.rotation.y = damp(H.root.rotation.y, 0.2, 7, dt); H.cheer(dt, t); }
    else { H.root.rotation.y = damp(H.root.rotation.y, Math.PI, 8, dt); H.mimic(dt, m, t, true); }
    if (this.state === 'aim') {
      this.ball.visible = true; this.ball.position.set(this.x + this.aim, R + 0.02, -0.1); this.ball.rotation.set(0, t * 0.6, 0);
      this.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); this.body.setNextKinematicTranslation(this.ball.position);
    } else if (this.state === 'roll') { const p = this.body.translation(), q = this.body.rotation(); this.ball.position.set(p.x, p.y, p.z); this.ball.quaternion.set(q.x, q.y, q.z, q.w); }
    this.arrow.visible = this.state === 'aim' && this.wait <= 0 && playing;
    this.arrow.position.set(this.x + this.aim, 0.03, -0.4 - Math.abs(Math.sin(t * 4)) * 0.25);
    for (const p of this.pins) {
      if (p.out) continue;
      const a = p.b.translation(), q = p.b.rotation();
      p.drop = Math.max(0, (p.drop || 0) - dt * 1.6);
      p.m.position.set(a.x, a.y + p.drop * p.drop * 9, a.z); p.m.quaternion.set(q.x, q.y, q.z, q.w);
      if (!p.down && this.state === 'aim') { p.m.rotation.set(0, Math.sin(t * 1.3 + p.x * 9) * 0.25, Math.sin(t * 5 + p.x * 7 + p.z * 5) * 0.05); }
    }
    for (const o of this.stars) if (o.on) o.m.rotation.y = t * 3 + o.z;
    // Kamera folgt der Kugel
    const bz = this.ball.position.z, roll = this.state === 'roll' || this.state === 'show', split = this.g.lanes.length > 1;
    const target = roll ? new THREE.Vector3(this.x + (this.ball.position.x - this.x) * 0.45, 2.3, Math.max(bz + 3.2, -LEN + 6.2)) : new THREE.Vector3(this.x, split ? 2.9 : 2.6, split ? 5.6 : 4.8);
    const look = roll ? new THREE.Vector3(this.x + (this.ball.position.x - this.x) * 0.3, 0.35, Math.max(bz - 7, -LEN - 1)) : new THREE.Vector3(this.x, 0.75, -6);
    this.camP.lerp(target, 1 - Math.exp(-(roll ? 6 : 2.6) * dt)); this.camL.lerp(look, 1 - Math.exp(-(roll ? 6 : 4) * dt));
    this.cam.position.copy(this.camP); this.cam.lookAt(this.camL); this.cam.fov = split ? 58 : 46; this.cam.updateProjectionMatrix();
  }

  count() {
    const now = this.pins.filter((p) => p.down).length, hit = now - this.downBefore, S = this.app.sound, ui = this.app.ui;
    this.downBefore = now; this.good = false;
    const strike = now === 10 && this.shot === 0, spare = now === 10 && this.shot === 1;
    const pts = strike ? 20 : spare ? hit + 5 : hit;
    this.total += pts; this.frames[this.round] = (this.frames[this.round] || 0) + pts;
    if (strike || spare) {
      this.good = true; if (strike) this.strikes++;
      ui.pop(this.i, strike ? 'Strike! +20' : 'Alle weg! +5', '#ffd21f'); S.play('win'); S.say(strike ? 'Strike!' : 'Alle umgeworfen!');
      this.g.fx.burst(this.x, 1.5, -LEN + 3, 110, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#fff'], 9, 1.3);
    } else ui.pop(this.i, hit ? `${hit} ${hit === 1 ? 'Pinguin' : 'Pinguine'}!` : 'Knapp vorbei!', '#ffffff');
    this.state = 'show'; this.wait = this.good ? 2.8 : 1.5; this.clear = now === 10 || this.shot === 1;
  }
  nextShot() {
    if (this.again) { this.again = false; this.shot = 0; this.clear = true; } else if (this.clear) { this.round++; this.shot = 0; } else this.shot = 1;
    const ROUNDS = this.g.rounds;
    this.app.ui.frames(this.i, Math.min(this.round + 1, ROUNDS), ROUNDS);
    if (this.round >= ROUNDS) { this.state = 'done'; this.ball.visible = false; this.body.setTranslation({ x: this.x, y: -20, z: 40 }, true); this.body.sleep(); return; }
    this.rack(this.clear); this.place(); this.state = 'aim'; this.wait = 0.7; this.motion.take();
  }
  render(r) { bend.value.set(0, 0); this.g.sky.position.z = this.camP.z; this.g.light.follow(this.g.lanes.length > 1 ? this.x : 0, this.camP.z - 9); r.render(this.g.scene, this.cam); }
}

export default class BowlingGame {
  static id = 'bowling'; static title = 'Pinguin-Bowling'; static song = 'bowling';
  static how = [['throw', 'Arm hochschwingen wirft'], ['steer', 'Arm nach links oder rechts lenkt die Kugel'], ['ball2', 'Sterne sammeln, Schneemännern ausweichen']];
  static load = loadPhysics;
  constructor(app) {
    this.app = app; this.t = 0; this.over = false; this.acc = 0; this.rounds = ROUNDS;
    const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color('#0d1440'); s.fog = new THREE.Fog('#b4c1ec', 35, 135);
    this.light = sun(s, { sky: '#a9c8ff', ground: '#5a7ab8', color: '#ffe3c0', power: 2.1, ambient: 1.9, size: 13 }); this.light.follow(0, -6);
    this.sky = backdrop(s, 'assets/sky-aurora.jpg', { radius: 120, height: 103, y: 38, arc: Math.PI * 1.15 });
    this.world = new RAPIER.World({ x: 0, y: -13, z: 0 }); this.world.timestep = STEP;
    this.pinGeo = penguinGeo(); this.pinGeo.userData.keep = true;
    const n = app.count, xs = n === 2 ? [-7, 7] : [0];
    const fixed = (hx, hy, hz, x, y, z, fr = 0.12, re = 0.1) => this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(fr).setRestitution(re));
    const deco = [];
    for (const x of xs) {
      fixed(W / 2, 0.25, (LEN + 5) / 2, x, -0.25, -(LEN - 5) / 2 - 0.2);
      fixed(W / 2 + 0.6, 0.1, 2, x, -1.1, -LEN - 2.2, 0.9); fixed(W / 2 + 0.7, 1.6, 0.1, x, 0.4, -LEN - 2.6, 0.6, 0.05);
      const bump = app.easy ? 0.24 : 0.12, bz = -LEN / 2 - 0.2;
      for (const k of [-1, 1]) { fixed(0.09, app.easy ? 0.6 : 0.02, LEN / 2, x + k * (W / 2 + 0.09), app.easy ? 0.4 : 0.0, bz, 0.02, 0.4); fixed(0.06, 1.2, 2.4, x + k * (W / 2 + 0.4), 0.6, -LEN - 0.4, 0.3, 0.2); }
      const ice = mesh([part(G.box, '#7fc8f4', [x, -0.25, -(LEN - 5) / 2 - 0.2], [0, 0, 0], [W, 0.5, LEN + 5]), ...Array.from({ length: Math.floor(LEN / 1.7) }, (_, i) => part(G.box, i % 2 ? '#a9def9' : '#92d3f7', [x + (i % 3 - 1) * 0.45, 0.002, 1 - i * 1.7], [0, 0.5 + i, 0], [0.5 + (i % 4) * 0.15, 0.006, 0.05]))], shiny, false, true);
      s.add(ice);
      const c = HEROES[xs.indexOf(x)];
      deco.push(part(G.box, '#e6f4ff', [x - W / 2 - 0.12, bump / 2 - 0.05, bz], [0, 0, 0], [0.24, bump + 0.1, LEN]), part(G.box, '#e6f4ff', [x + W / 2 + 0.12, bump / 2 - 0.05, bz], [0, 0, 0], [0.24, bump + 0.1, LEN]));
      deco.push(part(G.box, c.color, [x, 1.95, -LEN + 0.15], [0, 0, 0], [W + 1.1, 0.75, 0.3]), part(G.box, '#ffffff', [x, 2.35, -LEN + 0.15], [0, 0, 0], [W + 1.3, 0.16, 0.45]), part(G.star, '#ffd21f', [x, 1.95, -LEN + 0.36], [0, 0, 0], 0.27), part(G.cyl, c.dark, [x - W / 2 - 0.45, 0.8, -LEN + 0.15], [0, 0, 0], [0.12, 1.7, 0.12]), part(G.cyl, c.dark, [x + W / 2 + 0.45, 0.8, -LEN + 0.15], [0, 0, 0], [0.12, 1.7, 0.12]), part(G.box, '#18205a', [x, 0.5, -LEN - 2.7], [0, 0, 0], [W + 1.2, 2.6, 0.2]), part(G.box, '#ffffff', [x, 0.012, -0.55], [0, 0, 0], [W, 0.012, 0.09]));
    }
    s.add(mesh([part(new THREE.PlaneGeometry(320, 320, 8, 8), '#dcebff', [0, -0.12, -90], [-Math.PI / 2, 0, 0])], clay, false, true));
    const r = rng(3);
    for (let i = 0; i < 74 * n; i++) {
      const z = 4 - r() * (LEN + 19), side = i % 2 ? 1 : -1, x = xs[(i >> 1) % n] + side * (W / 2 + 1.9 + r() * (n === 2 ? 2.8 : 9)), k = 0.7 + r() * 0.8;
      deco.push(part(G.cyl, '#6b3f2a', [x, 0.3 * k, z], [0, 0, 0], [0.13 * k, 0.8 * k, 0.13 * k]));
      for (let j = 0; j < 3; j++) deco.push(part(G.cone, '#2b7f6d', [x, (0.9 + j * 0.55) * k, z], [0, 0, 0], [(0.8 - j * 0.2) * k, k, (0.8 - j * 0.2) * k]), part(G.cone, '#f4faff', [x, (1.12 + j * 0.55) * k, z], [0, 0, 0], [(0.6 - j * 0.17) * k, 0.62 * k, (0.6 - j * 0.17) * k]));
    }
    s.add(mesh(deco, clay, true, true));
    const lamps = [];
    for (let i = 0; i < 12; i++) for (const k of [-1, 1]) for (const c of xs) lamps.push([c + k * (W / 2 + 0.9), 1 - i * (LEN / 11.6)]);
    s.add(mesh(lamps.flatMap(([x, z]) => [part(G.cyl, '#4a2f4f', [x, 0.7, z], [0, 0, 0], [0.05, 1.5, 0.05]), part(G.cone, '#4a2f4f', [x, 1.86, z], [0, 0, 0], [0.24, 0.2, 0.24])]), clay));
    s.add(mesh(lamps.map(([x, z]) => part(G.lowBall, '#ffc35a', [x, 1.6, z], [0, 0, 0], [0.16, 0.18, 0.16])), glow, false));
    xs.forEach((x) => { const p = new THREE.PointLight('#ffb85c', 14, 9); p.position.set(x, 2.1, -LEN + 3.4); s.add(p); });
    this.fx = new Confetti(s, 320);
    this.lanes = xs.map((x, i) => new Lane(this, i, x)); this.views = this.lanes;
    this.lanes.forEach((l) => app.ui.frames(l.i, 1, ROUNDS));
  }
  // Jeder Aufstieg bringt für beide eine Runde mehr
  longer() {
    this.rounds = Math.min(MOST, Math.max(...this.lanes.map((l) => l.level.gained)) + ROUNDS);
    this.lanes.forEach((l) => this.app.ui.frames(l.i, Math.min(l.round + 1, this.rounds), this.rounds));
  }
  update(dt, playing) {
    this.t += dt; this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= STEP) { this.world.step(); this.acc -= STEP; }
    this.lanes.forEach((l) => l.update(dt, this.t, playing)); this.fx.update(dt);
    if (this.lanes.every((l) => l.state === 'done')) { this.end = (this.end || 0) + dt; if (this.end > 2) this.over = true; }
  }
  result() {
    const [a, b] = this.lanes, w = b ? (a.total === b.total ? -1 : a.total > b.total ? 0 : 1) : 0;
    return { title: !b ? 'Geschafft!' : w < 0 ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, winner: w, rows: this.lanes.map((l) => ({ i: l.i, value: l.total, level: l.level, unit: 'Punkte', extra: `${l.strikes} ${l.strikes === 1 ? 'Strike' : 'Strikes'}` })) };
  }
  dispose() { dispose(this.scene); this.world.free(); }
}
