// Drachenboot: Alle paddeln in einem Boot. Im gleichen Takt wird es schnell. Zusammen lehnen lenkt, zusammen ducken rettet unter der Brücke durch.
import { clamp, damp, mix, rng, fuse, shiny } from '../kit.js';
import { Party, PARTYCOL, THREE, G, part, mesh, clay, glow, HEROES, prop, staged } from './party-kit.js';
import { Crewbeat, QUIET, Stroke, push, river } from './party-rules.js';
import { BOAT } from './party-levels.js';

const TIME = 90, BOSS = 34, CH = 40, SEE = 5; // Spielzeit, die letzten Sekunden gehören der Krake

function kraken(c) {
  const g = new THREE.Group(), d = `#${new THREE.Color(c).multiplyScalar(0.55).getHexString()}`;
  g.add(mesh([part(G.ball, c, [0, 2.6, 0], [0, 0, 0], [2.3, 2.7, 2]), part(G.ball, '#ffb0a8', [0, 1.1, 1.1], [0, 0, 0], [1.4, 0.9, 1]), ...[-1, 1].flatMap((s) => [part(G.ball, '#ffffff', [s * 0.85, 2.7, 1.65], [0, 0, 0], [0.62, 0.7, 0.4]), part(G.ball, '#1c1430', [s * 0.78, 2.6, 2], [0, 0, 0], [0.28, 0.36, 0.14]), part(G.box, d, [s * 0.9, 3.5, 1.7], [0, 0, s * 0.4], [1.1, 0.24, 0.3])]), ...Array.from({ length: 9 }, (_, k) => part(G.lowBall, d, [Math.sin(k * 2.1) * 1.7, 3 + (k % 3) * 0.7, Math.cos(k * 2.1) * 0.8 + 0.4], [0, 0, 0], 0.26)), part(G.ball, '#5a1238', [0, 1.35, 1.95], [0, 0, 0], [0.55, 0.38, 0.2])], shiny));
  const arms = Array.from({ length: 6 }, (_, k) => { const a = new THREE.Group(); a.position.set((k - 2.5) * 1.7, -0.4, Math.abs(k - 2.5) * 0.8 - 0.4); a.add(mesh(Array.from({ length: 9 }, (_, j) => part(G.lowBall, j % 2 ? c : d, [Math.sin(j * 0.5) * 0.5 * (k < 3 ? -1 : 1), j * 0.44, j * 0.06], [0, 0, 0], 0.5 - j * 0.042)), shiny)); g.add(a); return a; });
  g.arms = arms; return g;
}

class DragonGame extends Party {
  static id = 'drachenboot'; static title = 'Drachenboot'; static song = 'jungle'; static crew = true; static shared = true; static clock = true; static counts = [2, 3, 4]; static note = 'Alle in einem Boot';
  static how = [['paddle', 'Beide Hände hoch und runter: paddeln'], ['both', 'Alle im gleichen Takt!'], ['lean', 'Zusammen lehnen lenkt'], ['duck', 'Brücke: alle ducken!']];
  constructor(app, variant) {
    super(app, variant, { back: { radius: 200, height: 170, y: 54, arc: Math.PI * 1.25 }, near: 50, far: 170, fov: 46 });
    const L = this.L, w4 = this.w; if (L.dark) { this.scene.fog.near = 12; this.scene.fog.far = 34; }
    const s = this.scene, n = this.n, r = rng(21), d = [];
    // Ufer mit Palmen und Steinen, dazu Schaumstreifen auf dem Wasser, die das Tempo zeigen
    for (const q of [-1, 1]) { d.push(part(G.box, w4.floor, [q * 24, -0.3, -CH / 2], [0, 0, 0], [28, 1.6, CH + 0.4]), part(G.box, w4.edge, [q * 9.7, -0.5, -CH / 2], [0, 0, q * 0.12], [3.2, 1, CH + 0.4])); for (let i = 0; i < 12; i++) d.push(...prop(w4, q * (10.8 + r() * 14), -r() * CH, 2.2 + r() * 2, i, r)); }
    const geo = fuse(d), foam = fuse(Array.from({ length: 16 }, (_, k) => part(G.box, '#d8f6ff', [r() * 15 - 7.5, 0.02, -r() * CH], [0, 0, 0], [0.12, 0.02, 1.2 + r() * 2]))); this.shore = Array.from({ length: SEE }, () => { const m = new THREE.Group(); m.add(new THREE.Mesh(geo, clay), new THREE.Mesh(foam, clay)); s.add(m); return m; });
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(60, 260), new THREE.MeshStandardMaterial({ color: w4.water, roughness: 0.25 })); this.water.rotation.x = -Math.PI / 2; this.water.receiveShadow = true; s.add(this.water);
    // Boot: breiter Rumpf, vorne der Drachenkopf
    const w = n * 0.72 + 0.6, B = (this.boat = new THREE.Group()); s.add(B); this.w = w;
    B.add(mesh([part(G.ball, '#d8342a', [0, 0.1, 0], [0, 0, 0], [w, 0.62, 2.9]), part(G.ball, '#8a4a24', [0, 0.34, 0.1], [0, 0, 0], [w * 0.9, 0.46, 2.55]), part(new THREE.TorusGeometry(1, 0.045, 8, 48), '#ffd21f', [0, 0.36, 0], [Math.PI / 2, 0, 0], [w * 0.96, 2.8, 3]), part(G.cyl, '#d8342a', [0, 0.9, -2.9], [-0.5, 0, 0], [0.36, 1.7, 0.36]), part(G.ball, '#d8342a', [0, 1.85, -3.4], [0, 0, 0], [0.55, 0.5, 0.75]), part(G.ball, '#ffd21f', [0, 1.7, -4], [0, 0, 0], [0.42, 0.3, 0.45]), ...[-1, 1].flatMap((q) => [part(G.ball, '#ffffff', [q * 0.34, 2.2, -3.5], [0, 0, 0], 0.2), part(G.ball, '#1c1430', [q * 0.36, 2.22, -3.66], [0, 0, 0], 0.1), part(G.cone, '#ffd21f', [q * 0.3, 2.55, -3], [0.7, 0, -q * 0.3], [0.12, 0.8, 0.12])]), ...[0, 1, 2, 3].map((k) => part(G.cone, '#ffd21f', [0, 2.1 - k * 0.42, -2.75 + k * 0.12], [0.9, 0, 0], [0.1, 0.5, 0.16])), part(G.cone, '#ffd21f', [0, 0.9, 2.9], [0.7, 0, 0], [0.3, 1.6, 0.2])], clay));
    this.pl.forEach((p) => { p.x = (p.i - (n - 1) / 2) * 1.32; p.z = (p.i % 2 ? 0.7 : -0.5); p.s = new Stroke(app.easy); p.pad = 0; p.sync = 0; p.all = 0; p.h = this.hero(p.i, p.x, p.z, 0.92); p.h.root.rotation.y = Math.PI; p.h.root.position.y = 0.55; B.add(p.h.root); const q = p.x < 0 ? -1 : 1; p.q = q; p.o = new THREE.Group(); p.o.position.set(p.x + q * 0.55, 1.35, p.z - 0.2); p.o.add(mesh([part(G.cyl, '#8a5a30', [0, -0.35, 0], [0, 0, 0], [0.05, 1.7, 0.05]), part(G.ball, HEROES[p.i].color, [0, -1.25, 0], [0, 0, 0], [0.22, 0.42, 0.06])], clay)); B.add(p.o); });
    this.beat = new Crewbeat(n, app.easy); this.v = 2; this.m = 0; this.x = 0; this.time = TIME; this.combo = 0; this.lamps = 0; this.syncs = 0; this.swings = 0; this.lean = 0; this.hp = 1; this.mode = 'river';
    // Hindernisse
    this.things = river(rng(this.lv * 31), L).map((o) => ({ ...o, g: this.build(o), gone: false })); this.things.forEach((o) => { o.g.position.set(['rock', 'gate', 'duck'].includes(o.kind) ? o.x : 0, 0, -o.m); s.add(o.g); });
    this.k = kraken(L.foe); this.k.position.y = -9; s.add(this.k); this.shots = Array.from({ length: 5 }, () => { const m = mesh([part(G.ball, '#8fe8ff', [0, 0, 0], [0, 0, 0], 0.45), part(G.ball, '#ffffff', [0, 0, 0.5], [0, 0, 0], 0.28)], glow, false); m.visible = false; m.t = 9; s.add(m); return m; }); this.slam = 5; this.flow = 0; this.fine = [L.goal, L.goal * 1.35].map((k) => Math.round(k / 10) * 10); this.pl.forEach((p) => { p.hopT = -9; });
  }
  build(o) {
    const g = new THREE.Group();
    if (o.kind === 'lamps') { g.l = Array.from({ length: 5 }, (_, k) => { const m = mesh([part(G.ball, '#ff8a2a', [0, 1, 0], [0, 0, 0], [0.42, 0.5, 0.42]), part(G.cyl, '#ffd21f', [0, 1.5, 0], [0, 0, 0], [0.2, 0.1, 0.2]), part(G.cyl, '#ffd21f', [0, 0.5, 0], [0, 0, 0], [0.2, 0.1, 0.2])], glow, false); m.position.set(o.x, 0, -k * 2.6); g.add(m); return m; }); }
    if (o.kind === 'rock') g.add(mesh([part(new THREE.DodecahedronGeometry(1, 0), '#6a7088', [0, 0.5, 0], [0.4, 0.3, 0], [2.4, 1.7, 1.6]), part(new THREE.DodecahedronGeometry(1, 0), '#868da6', [-1.2, 0.3, 0.7], [0.2, 0.9, 0], [1.2, 0.9, 1]), part(G.torus, '#e8fbff', [0, 0.03, 0.1], [Math.PI / 2, 0, 0], [2.6, 1.9, 0.3])], clay));
    // Felsentor: links und rechts eine Wand, dazwischen passt gerade das Boot
    if (o.kind === 'gate') g.add(mesh([-1, 1].flatMap((q) => [0, 1, 2].map((k) => part(new THREE.DodecahedronGeometry(1, 0), ['#6a7088', '#868da6', '#5a6078'][k], [q * (this.w + 2.1 + k * 2.2), 0.8 + (k === 1) * 0.5, (k % 2) * 0.6], [k, q, 0], [1.4, 1.9 + (k === 0) * 0.6, 1.3])).concat(part(G.cone, '#ffd21f', [q * (this.w + 1.6), 3.7, 0], [0, 0, 0], [0.3, 0.8, 0.3]))), clay));
    if (o.kind === 'duck') g.add(mesh([part(G.ball, '#ffd21f', [0, 0.7, 0], [0, 0, 0], [1.5, 0.95, 1.3]), part(G.ball, '#ffd21f', [0, 2, 0.5], [0, 0, 0], [0.85, 0.85, 0.85]), part(G.ball, '#ff8a1f', [0, 1.85, 1.35], [0, 0, 0], [0.5, 0.18, 0.4]), ...[-1, 1].flatMap((q) => [part(G.ball, '#1c1430', [q * 0.35, 2.2, 1.2], [0, 0, 0], 0.14), part(G.ball, '#ffb81f', [q * 1.3, 0.9, -0.2], [0, 0, q * 0.3], [0.35, 0.6, 0.9])])], shiny));
    if (o.kind === 'wave') g.add(mesh([part(G.ball, '#8fe0f0', [0, 0, 0], [0, 0, 0], [10, 1.5, 1.6]), ...Array.from({ length: 15 }, (_, k) => part(G.lowBall, '#ffffff', [k * 1.3 - 9.1, 1.2 - Math.abs(k - 7) * 0.09, 0.5], [0, 0, 0], 0.5))], shiny));
    if (o.kind === 'quiet') { g.add(mesh([-1, 1].flatMap((q) => [0, 1].flatMap((k) => { const x = q * (this.w + 2.6), z = -3 - k * 7; return [part(G.ball, '#4aa84a', [x, 0.15, z], [0, 0, 0], [0.8, 0.4, 2.2]), part(G.box, '#5aba5a', [x, 0.3, z + 2.4], [0, 0, 0], [0.8, 0.3, 1.6]), ...[-1, 1].map((e) => part(G.ball, '#ffffff', [x + e * 0.28, 0.62, z + 1.7], [0, 0, 0], 0.2)), ...[0, 1, 2, 3].map((e) => part(G.cone, '#2f7a3a', [x, 0.6, z - 1.2 + e * 0.7], [0, 0, 0], [0.14, 0.35, 0.2]))]; })).concat(part(G.box, '#ffffff', [0, 0.03, 0], [0, 0, 0], [15, 0.03, 0.3]), part(G.box, '#ffffff', [0, 0.03, -QUIET], [0, 0, 0], [15, 0.03, 0.3])), clay)); }
    if (o.kind === 'bridge') g.add(mesh([part(G.box, '#a8743f', [0, 3.05, 0], [0, 0, 0], [22, 0.5, 2]), ...Array.from({ length: 15 }, (_, k) => part(G.box, k % 2 ? '#c98d52' : '#8a5a30', [-9.8 + k * 1.4, 3.35, 0], [0, 0, 0], [1.3, 0.14, 2.2])), ...[-1, 1].flatMap((q) => [part(G.cyl, '#8a5a30', [q * 7.6, 1.4, 0], [0, 0, 0], [0.4, 3.4, 0.4]), part(G.box, '#ff3d3d', [q * 2.6, 3.05, 1.05], [0, 0, 0], [2.4, 0.4, 0.06])]), part(G.box, '#ffffff', [0, 3.05, 1.05], [0, 0, 0], [2.4, 0.4, 0.06])], clay));
    return g;
  }
  shoot(k) { const o = this.shots.find((q) => q.t > 1); if (!o) return; o.t = 0; o.k = k; o.visible = true; this.app.sound.play('fire'); }
  update(dt, playing) {
    this.t += dt; const t = this.t, ui = this.app.ui, S = this.app.sound, app = this.app;
    this.pl.forEach((p) => { if (p.m.duck || p.m.lift < -0.22) p.low = t; const y = (p.m.hand.l.rel.y + p.m.hand.r.rel.y) / 2; p.y = p.m.present ? y : 0.8; if (playing && p.m.present && !p.m.duck && p.s.push(y, t)) { p.pad = 1; this.beat.add(p.i, t); this.swings++; if (this.hush && t - (p.woke || -9) > 1) { p.woke = t; this.hush.bad.add(p.i); this.add(p.i, -10, 'Psst! −10', '#ff3d6e'); S.play('growl'); this.shake = 0.3; } const g = new THREE.Vector3(); p.o.localToWorld(g.set(0, -1.3, 0)); this.fx.burst(g.x, 0.2, g.z, 7, ['#d8f6ff', '#8fe0f0'], 3.4, 0.7); S.play('swing'); } p.pad = Math.max(0, p.pad - dt * 2.4); if (p.m.take().some((q) => q.type === 'jump')) p.hopT = t; });
    if (playing && !this.over) {
      this.time -= dt; ui.clock(Math.max(0, Math.ceil(this.time)));
      const b = this.beat.take(t);
      if (b) {
        this.v = Math.min(15, this.v + push(b.k)); b.who.forEach((i) => { this.pl[i].all++; });
        if (b.all) { this.combo++; this.syncs++; const v = 5 + Math.min(10, this.combo); this.pl.forEach((p) => this.add(p.i, v)); S.play('punch', 0.35); S.play('coin', Math.min(5, this.combo)); this.fx.ring(this.x, 0.12, -this.m, '#ffffff', 5 + Math.min(4, this.combo * 0.3), true, 0.6); if (this.combo % 5 === 0) { this.pl.forEach((p) => ui.pop(p.i, `${this.combo}× zusammen!`, '#ffd21f')); S.play('turbo'); app.jolt(0.4); } } else { if (this.combo > 2) S.play('squeak', 0); this.combo = 0; }
        if (this.mode === 'boss') this.shoot(b.k);
      }
      if (this.callT > 0 && (this.callT -= dt) <= 0) ui.call('');
      this.team(this.mode === 'boss' ? `Riesenkrake ${'♥'.repeat(Math.ceil(this.hp * 5))}` : this.combo > 1 ? `${this.combo}× zusammen, ${Math.round(this.v * 3)} km/h` : `${Math.round(this.v * 3)} km/h`);
      { const a = this.mean(), [x, y] = this.fine; this.aim(!this.beaten ? Math.min(0.98, (this.mode === 'boss' ? 0.5 + (1 - this.hp) / 2 : (this.m / 420) * 0.5)) : a >= y ? 3 : a >= x ? 2 : 1); }
      if (this.mode === 'river' && this.time < BOSS) this.rise();
      if (this.time <= 0 && this.mode !== 'won') this.over = true; if (this.mode === 'won' && (this.wonT += dt) > 3) this.over = true;
      // Lenken: das Mittel aller Neigungen
      const L = this.pl.filter((p) => p.m.present).reduce((a, p) => a + clamp((p.m.tilt || 0) * 2.6 + (p.m.offset || 0) * 0.5, -1, 1), 0) / this.n; this.lean = damp(this.lean, Math.abs(L) < 0.08 ? 0 : clamp(L * 1.7, -1, 1), 6, dt);
      if (this.L.flow) { const f = Math.sin(t * 0.55) > 0 ? 1 : -1; if (f !== this.side && this.mode === 'river') { this.side = f; ui.pop(f > 0 ? this.n - 1 : 0, f > 0 ? 'Strömung →' : '← Strömung', '#8fe8ff'); } this.flow = damp(this.flow, this.mode === 'river' ? f * this.L.flow : 0, 1.5, dt); if (Math.random() < dt * 30) this.fx.sparks.one(this.x - f * 7, 0.2, -this.m - Math.random() * 16, f * 9, 0, 0, '#d8f6ff', 0.25, 1.1, 0); }
      this.course(dt); if (this.mode === 'boss') this.fight(dt);
      if (this.swings === 0 && t > 5) this.pl.forEach((p) => ui.cue(p.i, 'paddle')); else if (this.swings === this.n && this.combo === 0) this.pl.forEach((p) => ui.cue(p.i, ''));
    }
    this.v = Math.max(playing ? (this.hush ? 4.5 : 1.6) : 0.5, this.v * Math.exp(-dt * 0.42)); if (this.mode === 'boss') this.v = Math.min(this.v, 7); if (!this.over) this.m += this.v * dt; this.x = damp(this.x, clamp(this.lean + this.flow, -1.15, 1.15) * 4, 2.6, dt);
    this.draw(dt, t);
  }
  course(dt) {
    const ui = this.app.ui, S = this.app.sound, t = this.t; let cue = ''; const crash = (o, bad) => { o.gone = true; if (bad) { this.v *= 0.3; this.shake = 1; S.play('peng'); this.app.jolt(1); this.pl.forEach((p) => this.add(p.i, -10, 'Rums! −10', '#ff3d6e')); this.combo = 0; this.fx.burst(this.x, 0.8, -o.m + 2, 50, ['#d8f6ff', '#ffffff', '#868da6'], 7, 1.2); } else { S.play('pass'); this.pl.forEach((p) => this.add(p.i, 20, 'Vorbei! +20', '#7dffb0')); } };
    for (const o of this.things) {
      if (o.gone) continue; const far = o.m - this.m; if (far > 60) break;
      if (this.mode !== 'river' && far > 12) { o.gone = true; o.g.visible = false; continue; }
      if (o.kind === 'lamps') { if (far < 26 && far > -10) cue ||= o.x < 0 ? 'left' : 'right'; o.g.l.forEach((m, k) => { if (!m.visible) return; const z = o.m + k * 2.6 - this.m; if (Math.abs(z) < 1.6 && Math.abs(o.x - this.x) < this.w * 0.55 + 0.9) { m.visible = false; this.lamps++; this.pl.forEach((p) => this.add(p.i, 5)); S.play('coin', k); this.fx.burst(o.x, 1, -o.m - k * 2.6, 14, ['#ffd21f', '#ff8a2a'], 4, 0.8); } }); if (far < -16) o.gone = true; }
      if (o.kind === 'rock') { if (far < 26 && far > 0) cue ||= o.x < 0 ? 'right' : 'left'; if (far < 1.8) crash(o, Math.abs(o.x - this.x) < this.w * 0.5 + 1.5); }
      if (o.kind === 'duck') { o.at = Math.sin(t * 0.9 + o.m) * 3.4; o.g.position.x = o.at; o.g.rotation.y = Math.cos(t * 0.9 + o.m) * 0.7; if (far < 18 && far > 0) cue ||= o.at < this.x ? 'right' : 'left'; if (far < 1.8) crash(o, Math.abs(o.at - this.x) < this.w * 0.45 + 1.1); }
      if (o.kind === 'gate') { if (far < 28 && far > 0) cue ||= Math.abs(o.x - this.x) < 0.9 ? '' : o.x < this.x ? 'left' : 'right'; if (far < 1.8) crash(o, Math.abs(o.x - this.x) > 1.7); }
      if (o.kind === 'wave') { o.m -= dt * 2.5; o.g.position.z = -o.m; o.g.position.y = Math.sin(t * 3) * 0.1; const sec = far / Math.max(2, this.v + 2.5); if (far > 0 && sec < 1.7) { cue = 'jump'; if (!o.said) { o.said = true; S.say('Hüpf!'); } } if (far < 1.5) { o.gone = true; this.hopK = 1; S.play('jump'); this.fx.burst(this.x, 0.6, -this.m - 2, 60, ['#d8f6ff', '#ffffff'], 8, 1.2); this.pl.forEach((p) => { if (t - p.hopT < 1.3) this.add(p.i, 30, 'Hui! +30', '#7dffb0'); else { p.bonk = 1; this.add(p.i, -10, 'Nass! −10', '#46c8ff'); } }); } }
      if (o.kind === 'quiet') { if (far > 0 && far < 10) { cue = 'still'; if (!o.said) { o.said = true; S.say('Nicht paddeln!'); ui.call('PSST!', '#ffffff', [], 'Paddel still halten'); this.callT = 1.4; } } else if (far <= 0 && far > -QUIET) { cue = 'still'; this.hush ||= { o, bad: new Set() }; } else if (far <= -QUIET) { o.gone = true; const bad = this.hush?.bad || new Set(); this.hush = null; this.pl.forEach((p) => { if (!bad.has(p.i)) this.add(p.i, 30, 'Leise! +30', '#7dffb0'); }); S.play('pass'); ui.call('WEITER!', '#ffd21f'); this.callT = 0.8; } }
      if (o.kind === 'bridge') { const sec = far / Math.max(2, this.v); if (far > 0 && (far < 18 || sec < 2.4)) { cue = 'duck'; if (!o.said) { o.said = true; S.say('Ducken!'); } this.v = Math.min(this.v, 9); } if (far < 1.2) { o.gone = true; this.pl.forEach((p) => { if (this.t - (p.low ?? -9) < 0.6) this.add(p.i, 30, 'Geduckt! +30', '#7dffb0'); else { this.add(p.i, -10, 'Bonk! −10', '#ff3d6e'); p.bonk = 1; S.play('hit'); this.shake = 0.6; } }); } }
    }
    if (this.mode === 'river' && this.swings) this.pl.forEach((p) => ui.cue(p.i, cue));
  }
  rise() { this.mode = 'boss'; this.hush = null; const S = this.app.sound; S.play('growl'); S.play('rumble'); S.say('Die Riesenkrake!'); S.heat = 1; this.app.ui.call('RIESENKRAKE!', '#ff5a6e', [], 'Paddelt zusammen, dann schießt der Drache'); this.callT = 2.4; this.app.jolt(1); this.shake = 1; this.pl.forEach((p) => this.app.ui.cue(p.i, '')); this.slam = this.L.slam + 1; }
  fight(dt) {
    const ui = this.app.ui, S = this.app.sound; this.slam -= dt; const warn = this.slam < 2.2 && this.slam > 0; if (warn && !this.warned) { this.warned = true; S.play('warn'); S.say('Ducken!'); } this.pl.forEach((p) => ui.cue(p.i, warn ? 'duck' : ''));
    if (this.slam <= 0) { this.slam = this.L.slam; this.warned = false; S.play('ko'); this.shake = 0.9; this.app.jolt(0.8); this.fx.burst(this.x, 0.5, -this.m - 3, 60, ['#d8f6ff', '#8fe0f0', '#ffffff'], 8, 1.3); this.pl.forEach((p) => { if (this.t - (p.low ?? -9) < 0.6) this.add(p.i, 30, 'Geduckt! +30', '#7dffb0'); else { p.bonk = 1; this.add(p.i, -10, 'Platsch! −10', '#46c8ff'); } }); }
    for (const o of this.shots) if (o.t <= 1 && (o.t += dt * 2.2) > 1) { o.visible = false; this.hp = Math.max(0, this.hp - (o.k * o.k) / (this.L.hp * (1 + (4 - this.n) * 0.08) * (this.app.easy ? 1 : 1.08))); this.ouch = 1; S.play('punch', o.k); this.pl.forEach((p) => this.add(p.i, Math.round(5 * o.k))); this.fx.burst(this.k.position.x, 3.4, this.k.position.z + 2, 14 + 30 * o.k, ['#8fe8ff', '#ffffff', '#ff5a6e'], 6, 1.1); if (this.hp <= 0 && this.mode === 'boss') { this.mode = 'won'; this.wonT = 0; S.play('ko'); S.play('cheer'); S.say('Geschafft!'); this.app.slowmo(0.35, 1); this.app.jolt(1); ui.call('BESIEGT!', '#ffd21f', [], '+150 für alle'); this.callT = 9; this.beaten = true; this.pl.forEach((p) => { this.add(p.i, 150); ui.cue(p.i, ''); }); this.fx.burst(this.k.position.x, 3, this.k.position.z + 2, 160, PARTYCOL, 11, 1.7); } }
  }
  draw(dt, t) {
    const z = -this.m, B = this.boat; B.position.set(this.x, 0.12 + Math.sin(t * 2) * 0.06 + Math.sin((this.hopK = Math.max(0, (this.hopK || 0) - dt * 1.3)) * Math.PI) * 1.6, z); B.rotation.set(Math.sin(t * 1.7) * 0.02 - Math.min(0.09, this.v * 0.006), -this.lean * 0.16, -this.lean * 0.11 + Math.sin(t * 1.3) * 0.02);
    this.pl.forEach((p) => { p.bonk = Math.max(0, (p.bonk || 0) - dt * 1.2); if (this.over || this.mode === 'won') p.h.cheer(dt, t + p.i * 0.2); else p.h.mimic(dt, p.m, t, true); p.h.root.rotation.z = p.bonk ? Math.sin(p.bonk * 14) * 0.35 * p.bonk : 0; const up = clamp((0.75 - p.y) / 1.1, 0, 1); p.o.position.y = damp(p.o.position.y, 1.15 + up * 0.75, 22, dt); p.o.rotation.x = damp(p.o.rotation.x, mix(0.75, -0.7, up), 18, dt); p.o.rotation.z = p.q * 0.18; });
    const base = Math.floor((this.m - 12) / CH); this.shore.forEach((g, k) => { g.position.z = -(base + k) * CH; }); this.water.position.set(0, -0.02, z - 90); this.sky.position.z = z; this.light.follow(this.x, z - 5);
    this.things.forEach((o) => { if (o.gone && o.m < this.m - (o.kind === 'bridge' ? 2.5 : 20)) o.g.visible = false; o.g.l?.forEach((m, k) => { m.position.y = Math.sin(t * 3 + k) * 0.15; m.rotation.y = t * 2; }); });
    if (this.v > 5 && Math.random() < dt * this.v * 5) this.fx.sparks.one(this.x + (Math.random() - 0.5) * this.w * 2.2, 0.15, z + 1 - Math.random() * 3, (Math.random() - 0.5) * 2, 1.2, 2, '#d8f6ff', 0.3, 0.6, 5);
    const K = this.k, up = this.mode === 'boss' ? 0 : this.mode === 'won' ? -9 : -9; this.ouch = Math.max(0, (this.ouch || 0) - dt * 4); K.position.set(damp(K.position.x, Math.sin(t * 0.7) * 1.6, 2, dt), damp(K.position.y, up + (this.mode === 'boss' ? Math.sin(t * 2) * 0.25 : 0), this.mode === 'boss' ? 2.6 : 1.4, dt), z - 13.5); K.visible = K.position.y > -8; K.scale.setScalar(1.15 - this.ouch * 0.08); K.rotation.z = Math.sin(t * 1.4) * 0.06 + this.ouch * Math.sin(t * 40) * 0.05;
    const strike = this.mode === 'boss' && this.slam < 0.35 ? 1 : 0, wind = this.mode === 'boss' && this.slam < 2.2 ? 1 : 0; K.arms.forEach((a, k) => { a.rotation.z = Math.sin(t * 2 + k) * 0.25; a.rotation.x = damp(a.rotation.x, strike ? 1.5 : wind ? -0.5 : 0, strike ? 20 : 5, dt); a.scale.y = damp(a.scale.y, wind ? 1.7 : 1, 5, dt); });
    this.shots.forEach((o) => { if (o.t > 1) return; const f = o.t; o.position.set(mix(this.x, K.position.x, f), 1.9 + Math.sin(f * Math.PI) * 2 + f, mix(z - 4.2, K.position.z + 1.6, f)); o.scale.setScalar(0.6 + o.k * 0.9); if (Math.random() < dt * 60) this.fx.sparks.one(o.position.x, o.position.y, o.position.z, 0, 0, 2, '#8fe8ff', 0.4, 0.4, 0); });
    this.fx.update(dt); const boss = (this.bossK = damp(this.bossK || 0, this.mode === 'boss' || this.mode === 'won' ? 1 : 0, 2, dt)); this.look(dt, [this.x * 0.6, 5 - boss * 0.2, z + 8.6 + boss * 0.6], [this.x * 0.75, 1 + boss * 1.1, z - 5]); this.scores();
  }
  result() {
    const share = this.swings ? Math.round((this.syncs * this.n / this.swings) * 100) : 0, total = Math.round(this.pl.reduce((a, p) => a + p.points, 0) / this.n / 5) * 5;
    return this.stage({ title: this.beaten ? '' : 'Die Krake ist entwischt!', winner: -1, team: true, scores: [{ name: `Team zu ${['', '', 'zweit', 'dritt', 'viert'][this.n]}`, value: total, i: 0 }], rows: this.pl.map((p) => ({ i: p.i, value: p.points, badge: `${p.all} Schläge`, extra: `Zusammen: ${share} % im Takt, ${this.lamps} Laternen, ${Math.round(this.m)} Meter` })) });
  }
}

export default staged(DragonGame, BOAT);
