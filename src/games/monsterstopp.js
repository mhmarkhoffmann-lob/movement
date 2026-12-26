// Monster-Stopp: Schläft das Monster, rennen alle auf der Stelle zur Torte. Dreht es sich um, darf sich niemand bewegen.
import { clamp, damp, mix, rng, shiny } from '../kit.js';
import { Party, PARTYCOL, THREE, G, part, mesh, clay, glow, HEROES, disc, prop, staged } from './party-kit.js';
import { Watch, naps } from './party-rules.js';
import { NAP, reach } from './party-levels.js';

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

class FreezeGame extends Party {
  static id = 'monsterstopp'; static title = 'Monster-Stopp'; static song = 'lab'; static crew = true; static shared = true; static clock = true; static counts = [2, 3, 4]; static note = 'Rennen und einfrieren';
  static how = [['run', 'Monster schläft: Renn auf der Stelle!'], ['still', 'Es dreht sich um: Nicht bewegen!'], ['ball2', 'Hol dir ein Stück von der Torte']];
  constructor(app, variant) {
    super(app, variant, { back: { radius: 60, height: 50, y: 15, arc: Math.PI * 1.25 }, near: 34, far: 90, light: { size: 16 }, fov: 42 });
    const n = this.n, r = rng(11), s = this.scene, d = [part(G.box, this.w.floor, [0, -0.35, -8], [0, 0, 0], [60, 0.6, 44])]; this.nap = naps(Math.random, this.L); this.fine = [1, 1.45, 1.9].map((k) => Math.round((this.L.goal * k) / 10) * 10); this.noise = 0; this.time = TIME; this.cakes = 0; this.caught = 0;
    this.pl.forEach((p) => { p.x = (p.i - (n - 1) / 2) * 2.3; p.d = 0; p.fall = 0; p.got = 0; p.oops = 0; p.froze = 0; p.happy = 0; const c = HEROES[p.i].color; d.push(...disc(c, p.x, START, 0.8)); for (let k = 0; k < 11; k++) d.push(part(G.ball, k % 2 ? '#ffffff' : c, [p.x * mix(1, 0.72, k / 10), -0.02, START - 1.6 - k * 1.45], [0, 0, 0], [0.42, 0.07, 0.42])); p.h = this.hero(p.i, p.x, START, 1.05); p.slice = mesh([part(G.box, '#ffb3d1', [0, 0, 0], [0, 0, 0], [0.4, 0.3, 0.5]), part(G.box, '#ffffff', [0, 0.17, 0], [0, 0, 0], [0.42, 0.08, 0.52]), part(G.ball, '#ff2f4f', [0, 0.28, 0], [0, 0, 0], 0.1)], shiny); p.slice.visible = false; s.add(p.slice); });
    for (let i = 0; i < 26; i++) d.push(...prop(this.w, (i % 2 ? 1 : -1) * (7 + r() * 9), 2 - r() * 26, 1.6 + r() * 2.2, i, r));
    // Marmelade: Pfützen quer über alle Bahnen
    this.jams = Array.from({ length: this.L.jam || 0 }, (_, k) => (k + 1) / ((this.L.jam || 0) + 1)); this.pl.forEach((p) => { p.done = new Set(); p.hopT = -9; this.jams.forEach((q) => d.push(part(G.ball, '#e0245a', [p.x * mix(1, 0.72, q), 0.01, mix(START, GOAL + 0.8, q)], [0, 0, 0], [0.95, 0.08, 0.5]), part(G.ball, '#ff7a9a', [p.x * mix(1, 0.72, q) - 0.3, 0.06, mix(START, GOAL + 0.8, q) + 0.1], [0, 0, 0], [0.25, 0.05, 0.12]))); });
    s.add(mesh(d, clay, true, true)); this.m = monster(); this.m.root.position.set(0, 0, GOAL - 6.2); this.m.root.scale.setScalar(1.45); s.add(this.m.root); this.cake = cake(); this.cake.position.set(0, 0, GOAL - 1.6); s.add(this.cake);
    if (this.L.baby) { this.kid = monster(); this.kid.root.position.set(4.9, 0, GOAL - 0.6); this.kid.root.scale.setScalar(0.62); s.add(this.kid.root); this.kturn = Math.PI; }
    // Blick des Monsters: zwei Lichtkegel
    this.rays = [-1, 1].map((q) => { const g = new THREE.ConeGeometry(2.8, 24, 24, 1, true); g.translate(0, -12, 0); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); o.position.set(q * 0.9, 4.7, GOAL - 3.6); o.visible = false; s.add(o); return o; });
    this.turn = 1; this.next();
  }
  next() { this.mode = 'sleep'; this.now = this.nap(); this.left = this.now.sleep; this.watch = null; }
  card(text, color, small) { this.app.ui.call(text, color, [], small); }
  update(dt, playing) {
    this.t += dt; const t = this.t, ui = this.app.ui, S = this.app.sound, app = this.app, easy = app.easy;
    if (playing && !this.over) {
      this.time -= dt; if (this.mode !== 'chase') ui.clock(Math.max(0, Math.ceil(this.time))); this.aim(reach(this.mean(), this.fine)); this.team(this.L.sneak && this.mode === 'sleep' ? `Lärm ${Math.round(this.noise * 10) * 10} %` : `${this.cakes} ${this.cakes === 1 ? 'Stück' : 'Stücke'} Torte`); this.left -= dt; this.started ??= t;
      if (this.mode === 'sleep') {
        if (this.time <= 0) this.wake();
        else if (this.left <= 0) { this.mode = 'stir'; this.left = this.now.stir; S.play(this.now.baby ? 'squeak' : 'growl'); S.pump(0.2, this.now.stir + 0.6); }
        if (this.L.sneak) this.listen(dt);
      } else if (this.mode === 'stir') {
        if (this.left <= 0) { if (this.now.fake) { S.play('squeak', 0.2); this.next(); } else { this.mode = 'look'; this.left = this.now.look; this.watch = new Watch(this.L.still * (easy ? 1 : 0.75), (this.now.duck ? 1.35 : 0.75) + app.lag); S.play('warn'); S.say(this.now.duck ? 'Stopp! Klein machen!' : 'Stopp! Nicht bewegen!'); this.card(this.now.duck ? 'KLEIN MACHEN!' : 'STOPP!', '#ff3d6e'); this.pl.forEach((p) => { p.low = 0; ui.cue(p.i, this.now.duck ? 'duck' : ''); }); app.jolt(0.6); } }
      } else if (this.mode === 'look') {
        S.pump(0.06, 0.4); this.watch.t += dt; if (this.now.duck) this.pl.forEach((p) => { if (p.m.duck || p.m.lift < -0.22) { p.low += dt; ui.cue(p.i, 'still'); } });
        for (const p of this.pl) if (!p.happy && this.crew.here(p.i, 0.3) && this.watch.step(dt, p.i, this.slot(p.i).move)) { p.fall = 1; p.oops++; this.caught++; p.d = Math.max(0, p.d - 0.3); this.add(p.i, -20); ui.pop(p.i, 'Erwischt! −20', '#ff3d6e'); ui.edge(p.i, '#ff3d6e'); S.play('peng'); this.shake = 0.5; this.fx.burst(p.x, 1, p.h.root.position.z, 24, ['#ff3d6e', '#ffffff'], 5, 0.9); }
        if (this.left <= 0) { this.pl.forEach((p) => { if (!this.watch.out.has(p.i) && !p.happy) { const low = !this.now.duck || p.low > 0.5; p.froze++; this.add(p.i, this.now.duck && low ? 30 : low ? 15 : 0, low ? (this.now.duck ? 'Ganz klein! +30' : 'Eingefroren! +15') : 'Nicht geduckt!', low ? '#8fe4ff' : '#cfc9e0'); } if (this.now.duck) ui.cue(p.i, ''); }); S.play('pass'); this.card(''); if (this.now.twice) { this.now = { ...this.now, twice: false, look: 1.5, stir: 0.75 }; this.mode = 'stir'; this.left = 0.75; } else this.next(); }
      } else if (this.mode === 'chase') {
        const e = this.pl.reduce((a, p) => a + p.m.effort, 0) / this.n; this.gap = clamp(this.gap + (e - this.L.hunt * (easy ? 1 : 1.25)) * dt * 0.8, 0, 1); this.pl.forEach((p) => ui.cue(p.i, p.m.effort < 0.35 ? 'fast' : '')); ui.clock(Math.max(0, Math.ceil(this.left)));
        if (Math.floor(t * 2.6) !== Math.floor((t - dt) * 2.6)) { S.play('punch', 0.2); this.shake = 0.35; }
        if (this.left <= 0 || this.gap <= 0) { this.free = this.gap > 0; this.pl.forEach((p) => { ui.cue(p.i, ''); if (this.free) this.add(p.i, 100, 'Entkommen! +100', '#ffd21f'); }); S.play(this.free ? 'cheer' : 'ko'); if (this.free) S.say('Entkommen!'); this.over = true; }
      }
      // Laufen bringt nur etwas, solange das Monster nicht schaut
      this.pl.forEach((p) => { p.hop = p.m.take().some((q) => q.type === 'jump'); }); // jedes Bild abholen, sonst zählt ein alter Hopser später noch
      if (this.mode === 'sleep' || this.mode === 'stir') for (const p of this.pl) {
        if (p.happy || p.fall > 0.4) continue; const was = p.d; p.d += dt * p.m.effort * (p.back ? -0.2 : 0.155); if (p.hop) { p.hopT = t; p.up = 1; }
        for (const [k, q] of this.jams.entries()) if (!p.done.has(k) && (was - q) * (p.d - q) <= 0 && was !== p.d) { p.done.add(k); if (t - p.hopT < 1.1) { this.add(p.i, 20, 'Hopp! +20', '#7dffb0'); S.play('pass'); } else { p.stuck = 1.4; this.add(p.i, -10, 'Klebt! −10', '#ff7a9a'); S.play('squeak', 0); } }
        if (p.stuck > 0) { p.stuck -= dt; p.d = was; continue; }
        const close = this.jams.some((q, k) => !p.done.has(k) && Math.abs(q - p.d) < 0.13); if (close) { ui.cue(p.i, 'jump'); } else ui.cue(p.i, p.m.effort < 0.1 && t - this.started > 3 && this.mode === 'sleep' ? 'run' : '');
        if (p.back && p.d <= 0) { p.d = 0; p.back = false; p.done.clear(); this.add(p.i, 100, 'ZU HAUSE! +100', '#ffd21f'); S.play('level'); ui.edge(p.i, HEROES[p.i].color); this.fx.ring(p.x, 0.3, START, HEROES[p.i].color, 4, true); }
        if (p.d >= 1 && this.L.home) { p.d = 1; p.back = true; p.done.clear(); p.got++; this.cakes++; this.add(p.i, 80, 'TORTE! +80', '#ffd21f'); ui.pop(p.i, 'Zurück!', '#ffffff'); S.play('level'); app.jolt(0.4); this.fx.burst(this.cake.position.x, 2.2, GOAL, 50, ['#ffb3d1', '#ffffff', HEROES[p.i].color], 7, 1.2); }
        else if (p.d >= 1) { p.d = 1; p.happy = 1.7; p.got++; this.cakes++; this.add(p.i, 150, 'TORTE! +150', '#ffd21f'); S.play('level'); S.play('cheer'); app.jolt(0.5); ui.edge(p.i, HEROES[p.i].color); this.fx.burst(this.cake.position.x, 2.2, GOAL, 70, ['#ffb3d1', '#ffffff', '#ff2f4f', HEROES[p.i].color], 7, 1.2); this.fx.ring(0, 0.3, GOAL - 1, '#ffd21f', 5, true); }
      }
    }
    const chase = this.mode === 'chase'; this.chaseK = damp(this.chaseK ?? 0, chase ? 1 : 0, 2.6, dt);
    this.pl.forEach((p) => {
      p.fall = Math.max(0, p.fall - dt * 0.8); if (p.happy > 0) { p.happy -= dt; if (p.happy <= 0) { p.happy = 0; p.d = 0; p.done.clear(); this.fx.flash(p.x, 1.2, START, HEROES[p.i].color, 2.4); } }
      const r = p.h.root, front = chase || p.back ? 0 : Math.PI, z = chase ? -3.5 : mix(START, GOAL + 0.8, p.d), x = p.x * mix(1, 0.72, chase ? 0 : p.d); r.position.x = damp(r.position.x, x, 8, dt); r.position.z = p.happy === 0 && p.d === 0 && !chase ? START : damp(r.position.z, z, 9, dt);
      r.rotation.y = damp(r.rotation.y, p.happy ? 0 : front, 10, dt); r.rotation.x = p.fall > 0.35 ? Math.sin((1 - p.fall) * 9) * 0.5 : 0; p.up = Math.max(0, (p.up || 0) - dt * 2); r.position.y = 0.05 + Math.sin((p.up || 0) * Math.PI) * 0.9 + (p.fall > 0.35 ? Math.sin((1 - p.fall) / 0.65 * Math.PI) * 1.1 : 0);
      if (p.happy) p.h.cheer(dt, t); else if (this.mode === 'look' && !p.fall) p.h.mimic(dt, p.m, 0, true); else if (chase || p.m.effort > 0.08) p.h.run(dt, 1.5 + p.m.effort * 9); else p.h.mimic(dt, p.m, t, !chase);
      p.slice.visible = !!p.happy || !!p.back || chase; p.slice.position.set(r.position.x, r.position.y + 2.55 + Math.sin(t * 7 + p.i) * 0.08, r.position.z); p.slice.rotation.y = t * 2;
    });
    // Monster: schläft mit dem Rücken zu uns, dreht sich um, schaut hin und her
    const kid = this.now.baby && !chase && !this.over, M = this.m, awake = (this.mode === 'look' && !kid) || chase || this.over, want = awake ? 0 : this.mode === 'stir' && !kid && !this.L.dark ? (this.now.fake ? 2.2 : 1.5) : Math.PI; this.turn = damp(this.turn, want, awake ? 15 : 5, dt); M.root.rotation.y = this.turn + (this.mode === 'look' ? Math.sin(t * 2.1) * 0.22 : 0);
    M.open.visible = awake || (this.mode === 'stir' && !kid && !this.L.dark); M.shut.visible = !M.open.visible; const snore = awake ? 0 : Math.sin(t * 2.2); M.body.scale.set(1 + snore * 0.025, 1 + snore * 0.045, 1 + snore * 0.025); M.body.position.y = chase ? Math.abs(Math.sin(t * 8)) * 0.5 : 0; M.body.rotation.z = chase ? Math.sin(t * 8) * 0.09 : 0;
    M.arms.forEach((a, k) => { a.rotation.z = damp(a.rotation.z, (k ? 1 : -1) * (awake ? 1.1 + Math.sin(t * (chase ? 11 : 3)) * 0.3 : 0.05), 9, dt); a.rotation.x = damp(a.rotation.x, chase ? -1.2 : 0, 6, dt); });
    if (this.kid) { const K = this.kid, up = kid && this.mode !== 'sleep'; this.kturn = damp(this.kturn, up ? (this.mode === 'look' ? -0.3 : 1.3) : Math.PI, 9, dt); K.root.rotation.y = this.kturn; K.open.visible = up; K.shut.visible = !up; K.body.position.y = up ? Math.abs(Math.sin(t * 6)) * 0.25 : 0; K.root.visible = !chase; }
    if (this.L.dark) { const k = (this.night = damp(this.night ?? 1, this.mode === 'look' || chase ? 1 : 0.32, 6, dt)); this.lamp ||= this.scene.children.filter((o) => o.isLight).map((o) => [o, o.intensity]); this.lamp.forEach(([o, v]) => { o.intensity = v * k; }); }
    M.root.position.z = damp(M.root.position.z, chase ? mix(-9, -21, this.gap) : GOAL - 6.2, chase ? 3 : 6, dt); this.cake.visible = !chase;
    if (!awake && this.mode === 'sleep' && Math.random() < dt * 2.4) this.fx.sparks.one(1.6, 7.6, GOAL - 5.4, 0.5, 1.1, 0.4, '#ffffff', 0.5, 1.6, 0);
    this.rays.forEach((o, k) => { o.visible = this.mode === 'look' && !kid; o.rotation.set(-1.32, 0, Math.sin(t * 2.1 + k * 0.4) * 0.35 + (k ? 0.12 : -0.12)); });
    const c = this.chaseK; this.fx.update(dt); this.look(dt, [Math.sin(t * 0.25) * 0.4, mix(5.6, 3.4, c), mix(11.6, 7.2, c)], [0, mix(2.7, 2.9, c), mix(-6, -8, c)]); this.scores();
  }
  // Schleichen: Zusammen zu laut gerannt, wacht das Monster sofort auf
  listen(dt) {
    const e = this.pl.reduce((a, p) => Math.max(a, p.m.effort), 0); this.noise = clamp(this.noise + (e > this.L.sneak + (this.app.easy ? 0.08 : 0) ? 0.75 : -0.5) * dt, 0, 1);
    if (e > this.L.sneak + 0.08) this.pl.forEach((p) => { if (p.m.effort > this.L.sneak + 0.08 && this.t - (p.psst || -9) > 2.5) { p.psst = this.t; this.app.ui.pop(p.i, 'Psst! Leiser!', '#cfe8ff'); } });
    if (this.noise >= 1 && this.mode === 'sleep') { this.noise = 0; this.mode = 'stir'; this.now = { ...this.now, stir: 0.8, fake: false, look: 2.4 }; this.left = 0.8; this.app.sound.play('growl'); this.card('ZU LAUT!', '#ffd21f'); }
  }
  // Schlussjagd: Das Monster ist wach, alle rennen mit der Torte davon
  wake() { this.mode = 'chase'; this.left = CHASE; this.gap = 0.55; this.app.sound.play('growl'); this.app.sound.play('rumble'); this.app.sound.say('Das Monster wacht auf! Rennt!'); this.app.sound.heat = 1; this.card('RENNT!', '#ffd21f', 'Das Monster ist wach'); setTimeout(() => { if (!this.gone) this.card(''); }, 1500); this.app.jolt(1); this.shake = 1; }
  dispose() { this.gone = true; super.dispose(); }
  result() {
    const win = this.best(); const avg = Math.round(this.mean()); this.aim(reach(this.mean(), this.fine)); return this.stage({ winner: win, rows: this.pl.map((p) => ({ i: p.i, value: p.points, badge: `${p.got} ${p.got === 1 ? 'Stück' : 'Stücke'} Torte`, extra: `${p.froze}-mal eingefroren, ${p.oops}-mal erwischt. Zusammen ${avg} von ${this.fine[Math.min(2, this.stars)]} im Schnitt` })) });
  }
}

export default staged(FreezeGame, NAP);
