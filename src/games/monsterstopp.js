// Monster-Stopp: Schläft das Monster, rennen alle auf der Stelle zur Torte. Dreht es sich um, darf sich niemand bewegen.
import { clamp, damp, mix, rng, shiny } from '../kit.js';
import { Party, PARTYCOL, THREE, G, part, mesh, clay, glow, HEROES, disc } from './party-kit.js';
import { STILL, Watch, naps, starsFor } from './party-rules.js';

const START = 1.5, GOAL = -15, TIME = 80, CHASE = 13; // Strecke der Figuren, Spielzeit, Verfolgung am Ende
const FUR = '#8a4be0', DARK = '#5a2ca8';

function monster() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hair = Array.from({ length: 70 }, (_, k) => { const a = k * 2.4, y = 0.6 + (k / 70) * 3.6, q = Math.sqrt(Math.max(0.05, 1 - ((y - 2.2) / 2.5) ** 2)) * 2.1; return part(G.cone, k % 3 ? FUR : DARK, [Math.sin(a) * q, y, Math.cos(a) * q * 0.9], [Math.cos(a) * 2, 0, -Math.sin(a) * 2], [0.24, 0.7, 0.24]); }).filter((_, k) => Math.cos(k * 2.4) < 0.45);
  body.add(mesh([part(G.ball, FUR, [0, 2.2, 0], [0, 0, 0], [2.2, 2.4, 1.95]), part(G.ball, '#c9a0ff', [0, 1.6, 0.75], [0, 0, 0], [1.45, 1.5, 1.35]), ...hair, ...[-1, 1].flatMap((s) => [part(G.ball, DARK, [s * 1, 0.25, 0.6], [0, 0, 0], [0.75, 0.4, 1]), part(G.cone, '#fff2c8', [s * 1.25, 4.35, 0], [0, 0, -s * 0.5], [0.28, 0.9, 0.28]), ...[0, 1, 2].map((k) => part(G.cone, '#fff6df', [s * 1 + (k - 1) * 0.4, 0.2, 1.5], [Math.PI / 2, 0, 0], [0.11, 0.3, 0.11]))]), part(G.ball, '#3a1238', [0, 2.15, 1.72], [-0.25, 0, 0], [0.85, 0.42, 0.3]), ...[-0.5, -0.17, 0.17, 0.5].map((x) => part(G.cone, '#ffffff', [x, 2.4, 1.98], [Math.PI, 0, 0], [0.13, 0.3, 0.1]))], clay));
  const arms = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 1.95, 2.7, 0); g.add(mesh([part(G.ball, FUR, [s * 0.35, -0.75, 0.1], [0, 0, s * 0.3], [0.48, 1.15, 0.5]), part(G.ball, DARK, [s * 0.65, -1.8, 0.2], [0, 0, 0], 0.55)], clay)); body.add(g); return g; });
  // Offene Augen leuchten, geschlossene sind nur ein Strich
  const open = new THREE.Group(); open.add(mesh([-1, 1].map((s) => part(G.ball, '#ffffff', [s * 0.62, 3.25, 1.6], [0, 0, 0], [0.55, 0.6, 0.35])), shiny), mesh([-1, 1].map((s) => part(G.ball, '#ff3d2a', [s * 0.62, 3.2, 1.9], [0, 0, 0], [0.27, 0.32, 0.12])), glow, false), mesh([-1, 1].map((s) => part(G.box, DARK, [s * 0.65, 3.85, 1.75], [0, 0, s * 0.35], [0.95, 0.2, 0.25])), clay)); body.add(open);
  const shut = mesh([-1, 1].flatMap((s) => [part(G.ball, DARK, [s * 0.62, 3.25, 1.55], [0, 0, 0], [0.56, 0.5, 0.34]), part(G.box, '#2a1040', [s * 0.62, 3.05, 1.88], [0, 0, 0], [0.75, 0.09, 0.08])]), clay); body.add(shut);
  const cap = mesh([part(G.cone, '#46a0ff', [0.1, 5.1, -0.1], [0, 0, -0.35], [0.95, 1.7, 0.95]), part(G.torus, '#ffffff', [-0.1, 4.45, 0], [Math.PI / 2, 0, -0.1], [0.9, 0.9, 0.7]), part(G.ball, '#ffffff', [0.55, 5.95, -0.1], [0, 0, 0], 0.27)], clay); body.add(cap);
  return { root, body, arms, open, shut };
}
const cake = () => mesh([part(G.cyl, '#ffffff', [0, 0.08, 0], [0, 0, 0], [1.7, 0.14, 1.7]), ...[[1.4, 0.55, '#ffb3d1'], [1.05, 1.3, '#fff0d0'], [0.7, 2, '#ff8ac0']].flatMap(([q, y, c], k) => [part(G.cyl, c, [0, y, 0], [0, 0, 0], [q, 0.78, q]), ...Array.from({ length: 12 }, (_, i) => part(G.lowBall, k % 2 ? '#ff5d8a' : '#ffffff', [Math.sin(i * 0.5236) * q, y + 0.38, Math.cos(i * 0.5236) * q], [0, 0, 0], 0.17))]), part(G.ball, '#ff2f4f', [0, 2.6, 0], [0, 0, 0], 0.32)], shiny);

export default class FreezeGame extends Party {
  static id = 'monsterstopp'; static title = 'Monster-Stopp'; static song = 'lab'; static crew = true; static shared = true; static clock = true; static counts = [2, 3, 4]; static note = 'Rennen und einfrieren';
  static how = [['run', 'Monster schläft: Renn auf der Stelle!'], ['still', 'Es dreht sich um: Nicht bewegen!'], ['ball2', 'Hol dir ein Stück von der Torte']];
  constructor(app) {
    super(app, { sky: 'sky-glide-candy', back: { radius: 60, height: 50, y: 15, arc: Math.PI * 1.25 }, fog: ['#f6b8c8', 34, 90], light: { sky: '#fff0f4', ground: '#c98ab0', color: '#fff0d8', power: 2.3, ambient: 1.4, size: 16 }, fov: 42 });
    const n = this.n, r = rng(11), s = this.scene, d = [part(G.box, '#f7cfe0', [0, -0.35, -8], [0, 0, 0], [60, 0.6, 44])]; this.nap = naps(Math.random); this.time = TIME; this.cakes = 0; this.caught = 0;
    this.pl.forEach((p) => { p.x = (p.i - (n - 1) / 2) * 2.3; p.d = 0; p.fall = 0; p.got = 0; p.oops = 0; p.froze = 0; p.happy = 0; const c = HEROES[p.i].color; d.push(...disc(c, p.x, START, 0.8)); for (let k = 0; k < 11; k++) d.push(part(G.ball, k % 2 ? '#ffffff' : c, [p.x * mix(1, 0.72, k / 10), -0.02, START - 1.6 - k * 1.45], [0, 0, 0], [0.42, 0.07, 0.42])); p.h = this.hero(p.i, p.x, START, 1.05); p.slice = mesh([part(G.box, '#ffb3d1', [0, 0, 0], [0, 0, 0], [0.4, 0.3, 0.5]), part(G.box, '#ffffff', [0, 0.17, 0], [0, 0, 0], [0.42, 0.08, 0.52]), part(G.ball, '#ff2f4f', [0, 0.28, 0], [0, 0, 0], 0.1)], shiny); p.slice.visible = false; s.add(p.slice); });
    for (let i = 0; i < 26; i++) { const q = i % 2 ? 1 : -1, x = q * (7 + r() * 9), z = 2 - r() * 26, h = 1.6 + r() * 2.2, c = PARTYCOL[i % 5]; if (i % 3) d.push(part(G.cyl, '#ffffff', [x, h / 2, z], [0, 0, 0], [0.12, h, 0.12]), part(G.ball, c, [x, h + 0.5, z], [0, 0, 0], [0.75, 0.75, 0.25]), part(G.torus, '#ffffff', [x, h + 0.5, z + 0.12], [0, 0, 0], [0.38, 0.38, 0.4])); else d.push(part(G.ball, c, [x, 0.3, z], [0, 0, 0], [0.9, 0.65, 0.9])); }
    s.add(mesh(d, clay, true, true)); this.m = monster(); this.m.root.position.set(0, 0, GOAL - 6.2); this.m.root.scale.setScalar(1.45); s.add(this.m.root); this.cake = cake(); this.cake.position.set(0, 0, GOAL - 1.6); s.add(this.cake);
    // Blick des Monsters: zwei Lichtkegel
    this.rays = [-1, 1].map((q) => { const g = new THREE.ConeGeometry(2.8, 24, 24, 1, true); g.translate(0, -12, 0); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); o.position.set(q * 0.9, 4.7, GOAL - 3.6); o.visible = false; s.add(o); return o; });
    this.turn = 1; this.next();
  }
  next() { this.mode = 'sleep'; this.now = this.nap(); this.left = this.now.sleep; this.watch = null; }
  card(text, color, small) { this.app.ui.call(text, color, [], small); }
  update(dt, playing) {
    this.t += dt; const t = this.t, ui = this.app.ui, S = this.app.sound, app = this.app, easy = app.easy;
    if (playing && !this.over) {
      this.time -= dt; if (this.mode !== 'chase') ui.clock(Math.max(0, Math.ceil(this.time))); this.team(`${this.cakes} ${this.cakes === 1 ? 'Stück' : 'Stücke'} Torte`); this.left -= dt; this.started ??= t;
      if (this.mode === 'sleep') {
        if (this.time <= 0) this.wake();
        else if (this.left <= 0) { this.mode = 'stir'; this.left = this.now.stir; S.play('growl'); S.pump(0.2, this.now.stir + 0.6); }
      } else if (this.mode === 'stir') {
        if (this.left <= 0) { if (this.now.fake) { S.play('squeak', 0.2); this.next(); } else { this.mode = 'look'; this.left = this.now.look; this.watch = new Watch(easy ? STILL.easy : STILL.hard, 0.75 + app.lag); S.play('warn'); S.say('Stopp! Nicht bewegen!'); this.card('STOPP!', '#ff3d6e'); app.jolt(0.6); this.quiet = 0; } }
      } else if (this.mode === 'look') {
        S.pump(0.06, 0.4); this.watch.t += dt;
        for (const p of this.pl) if (!p.happy && this.crew.here(p.i, 0.3) && this.watch.step(dt, p.i, this.slot(p.i).move)) { p.fall = 1; p.oops++; this.caught++; p.d = Math.max(0, p.d - 0.3); this.add(p.i, -20); ui.pop(p.i, 'Erwischt! −20', '#ff3d6e'); ui.edge(p.i, '#ff3d6e'); S.play('peng'); this.shake = 0.5; this.fx.burst(p.x, 1, p.h.root.position.z, 24, ['#ff3d6e', '#ffffff'], 5, 0.9); }
        if (this.left <= 0) { this.pl.forEach((p) => { if (!this.watch.out.has(p.i) && !p.happy) { p.froze++; this.add(p.i, 15, 'Eingefroren! +15', '#8fe4ff'); } }); S.play('pass'); this.card(''); this.next(); }
      } else if (this.mode === 'chase') {
        const e = this.pl.reduce((a, p) => a + p.m.effort, 0) / this.n; this.gap = clamp(this.gap + (e - (easy ? 0.42 : 0.55)) * dt * 0.42, 0, 1); this.pl.forEach((p) => ui.cue(p.i, p.m.effort < 0.35 ? 'fast' : '')); ui.clock(Math.max(0, Math.ceil(this.left)));
        if (Math.floor(t * 2.6) !== Math.floor((t - dt) * 2.6)) { S.play('punch', 0.2); this.shake = 0.35; }
        if (this.left <= 0 || this.gap <= 0) { this.free = this.gap > 0; this.pl.forEach((p) => { ui.cue(p.i, ''); if (this.free) this.add(p.i, 100, 'Entkommen! +100', '#ffd21f'); }); S.play(this.free ? 'cheer' : 'ko'); if (this.free) S.say('Entkommen!'); this.over = true; }
      }
      // Laufen bringt nur etwas, solange das Monster nicht schaut
      if (this.mode === 'sleep' || this.mode === 'stir') for (const p of this.pl) {
        if (p.happy || p.fall > 0.4) continue; p.d += dt * p.m.effort * 0.155; ui.cue(p.i, p.m.effort < 0.1 && t - this.started > 3 && this.mode === 'sleep' ? 'run' : '');
        if (p.d >= 1) { p.d = 1; p.happy = 1.7; p.got++; this.cakes++; this.add(p.i, 150, 'TORTE! +150', '#ffd21f'); S.play('level'); S.play('cheer'); app.jolt(0.5); ui.edge(p.i, HEROES[p.i].color); this.fx.burst(this.cake.position.x, 2.2, GOAL, 70, ['#ffb3d1', '#ffffff', '#ff2f4f', HEROES[p.i].color], 7, 1.2); this.fx.ring(0, 0.3, GOAL - 1, '#ffd21f', 5, true); }
      }
    }
    const chase = this.mode === 'chase'; this.chaseK = damp(this.chaseK ?? 0, chase ? 1 : 0, 2.6, dt);
    this.pl.forEach((p) => {
      p.fall = Math.max(0, p.fall - dt * 0.8); if (p.happy > 0) { p.happy -= dt; if (p.happy <= 0) { p.happy = 0; p.d = 0; this.fx.flash(p.x, 1.2, START, HEROES[p.i].color, 2.4); } }
      const r = p.h.root, front = chase ? 0 : Math.PI, z = chase ? -3.5 : mix(START, GOAL + 0.8, p.d), x = p.x * mix(1, 0.72, chase ? 0 : p.d); r.position.x = damp(r.position.x, x, 8, dt); r.position.z = p.happy === 0 && p.d === 0 && !chase ? START : damp(r.position.z, z, 9, dt);
      r.rotation.y = damp(r.rotation.y, p.happy ? 0 : front, 10, dt); r.rotation.x = p.fall > 0.35 ? Math.sin((1 - p.fall) * 9) * 0.5 : 0; r.position.y = 0.05 + (p.fall > 0.35 ? Math.sin((1 - p.fall) / 0.65 * Math.PI) * 1.1 : 0);
      if (p.happy) p.h.cheer(dt, t); else if (this.mode === 'look' && !p.fall) p.h.mimic(dt, p.m, 0, true); else if (chase || p.m.effort > 0.08) p.h.run(dt, 1.5 + p.m.effort * 9); else p.h.mimic(dt, p.m, t, !chase);
      p.slice.visible = !!p.happy || chase; p.slice.position.set(r.position.x, r.position.y + 2.55 + Math.sin(t * 7 + p.i) * 0.08, r.position.z); p.slice.rotation.y = t * 2;
    });
    // Monster: schläft mit dem Rücken zu uns, dreht sich um, schaut hin und her
    const M = this.m, awake = this.mode === 'look' || chase || this.over, want = awake ? 0 : this.mode === 'stir' ? (this.now.fake ? 2.2 : 1.5) : Math.PI; this.turn = damp(this.turn, want, awake ? 15 : 5, dt); M.root.rotation.y = this.turn + (this.mode === 'look' ? Math.sin(t * 2.1) * 0.22 : 0);
    M.open.visible = awake || (this.mode === 'stir'); M.shut.visible = !M.open.visible; const snore = awake ? 0 : Math.sin(t * 2.2); M.body.scale.set(1 + snore * 0.025, 1 + snore * 0.045, 1 + snore * 0.025); M.body.position.y = chase ? Math.abs(Math.sin(t * 8)) * 0.5 : 0; M.body.rotation.z = chase ? Math.sin(t * 8) * 0.09 : 0;
    M.arms.forEach((a, k) => { a.rotation.z = damp(a.rotation.z, (k ? 1 : -1) * (awake ? 1.1 + Math.sin(t * (chase ? 11 : 3)) * 0.3 : 0.05), 9, dt); a.rotation.x = damp(a.rotation.x, chase ? -1.2 : 0, 6, dt); });
    M.root.position.z = damp(M.root.position.z, chase ? mix(-9, -21, this.gap) : GOAL - 6.2, chase ? 3 : 6, dt); this.cake.visible = !chase;
    if (!awake && this.mode === 'sleep' && Math.random() < dt * 2.4) this.fx.sparks.one(1.6, 7.6, GOAL - 5.4, 0.5, 1.1, 0.4, '#ffffff', 0.5, 1.6, 0);
    this.rays.forEach((o, k) => { o.visible = this.mode === 'look'; o.rotation.set(-1.32, 0, Math.sin(t * 2.1 + k * 0.4) * 0.35 + (k ? 0.12 : -0.12)); });
    const c = this.chaseK; this.fx.update(dt); this.look(dt, [Math.sin(t * 0.25) * 0.4, mix(5.6, 3.4, c), mix(11.6, 7.2, c)], [0, mix(2.7, 2.9, c), mix(-6, -8, c)]); this.scores();
  }
  // Schlussjagd: Das Monster ist wach, alle rennen mit der Torte davon
  wake() { this.mode = 'chase'; this.left = CHASE; this.gap = 0.55; this.app.sound.play('growl'); this.app.sound.play('rumble'); this.app.sound.say('Das Monster wacht auf! Rennt!'); this.app.sound.heat = 1; this.card('RENNT!', '#ffd21f', 'Das Monster ist wach'); setTimeout(() => { if (!this.gone) this.card(''); }, 1500); this.app.jolt(1); this.shake = 1; }
  dispose() { this.gone = true; super.dispose(); }
  result() {
    const win = this.best(); return { title: this.free ? 'Entkommen!' : 'Das Monster hat euch gekitzelt!', say: this.free ? 'Geschafft!' : 'Zeit um!', winner: win, rows: this.pl.map((p) => ({ i: p.i, value: p.points, stars: starsFor(p.points, 350, 650), badge: `${p.got} ${p.got === 1 ? 'Stück' : 'Stücke'} Torte`, extra: `${p.froze}-mal eingefroren, ${p.oops}-mal erwischt` })) };
  }
}
