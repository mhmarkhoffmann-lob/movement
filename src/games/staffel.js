// Staffel-Rennen: zwei Teams mit je zwei Kindern. Wer vorne steht, rennt auf der Stelle. Beim Wechsel tauschen beide die Plätze: einer zurück, einer vor.
import { clamp, damp, mix, rng, fuse, shiny } from '../kit.js';
import { Party, PARTYCOL, THREE, G, part, mesh, clay, glow, HEROES, prop, staged } from './party-kit.js';
import { Hero } from '../characters.js';
import { Team, ends, hurdles } from './party-rules.js';
import { RELAY, inTime } from './party-levels.js';

const CH = 40, SEE = 6, GAP = 5.2; // Länge und Zahl der Streckenstücke, Abstand der Bahnen
const COL = ['#ff7a1f', '#ff4fa3'];

class RelayGame extends Party {
  static id = 'staffel'; static title = 'Staffel-Rennen'; static song = 'staffel'; static crew = true; static shared = true; static counts = [4]; static note = 'Zwei gegen zwei';
  static how = [['front', 'Einer aus jedem Team steht vorne'], ['run', 'Vorne: Renn auf der Stelle!'], ['jump', 'Hüpf über die Hürden'], ['home', 'Wechsel: Einer zurück, einer vor']];
  constructor(app, variant) {
    super(app, variant, { back: { radius: 200, height: 186, y: 65, arc: Math.PI * 1.25 }, near: 60, far: 190, fov: 46 });
    const s = this.scene, r = rng(5), L = this.L, w = this.w; this.end = ends(L, rng(this.lv * 17 + 3)); this.long = this.end.at(-1); const legs = this.end.length;
    // Ein Streckenstück, mehrfach hintereinander gelegt
    const d = [part(G.box, w.floor, [0, -0.35, -CH / 2], [0, 0, 0], [70, 0.5, CH + 0.4])];
    for (const x of [-GAP / 2, GAP / 2]) { d.push(part(G.box, '#ffffff', [x, -0.1, -CH / 2], [0, 0, 0], [4.3, 0.1, CH + 0.2]), part(G.box, x < 0 ? '#ff9a5a' : '#ff7ab8', [x, -0.07, -CH / 2], [0, 0, 0], [4, 0.1, CH + 0.2])); for (let z = 2; z < CH; z += 5) d.push(part(G.box, '#ffffff', [x, -0.01, -z], [0, 0, 0], [0.18, 0.02, 2])); }
    for (let i = 0; i < 26; i++) d.push(...prop(w, (i % 2 ? 1 : -1) * (7.6 + r() * 22), -r() * CH, 1.4 + r() * 1.6, i, r));
    for (let k = 0; k < 10; k++) for (const q of [-1, 1]) d.push(part(G.box, PARTYCOL[(k + (q > 0)) % 5], [q * 5.7, 0.35, -k * 4 - 1], [0, 0, 0], [0.24, 0.8, 0.24]));
    const geo = fuse(d); this.road = Array.from({ length: SEE }, () => { const m = new THREE.Mesh(geo, clay); m.receiveShadow = true; m.frustumCulled = false; s.add(m); return m; });
    // Wechselzonen und Ziel
    this.gates = this.end.map((at, k) => { const end = k === legs - 1, g = mesh([...[-1, 1].map((q) => part(G.cyl, '#ffffff', [q * 5.3, 3.4, 0], [0, 0, 0], [0.2, 7, 0.2])), part(G.box, end ? '#ffd21f' : '#7b4dff', [0, 6.7, 0], [0, 0, 0], [11, 1, 0.4]), ...Array.from({ length: 12 }, (_, i) => part(G.box, (i + (end ? 0 : 1)) % 2 ? '#ffffff' : '#1c1430', [-4.95 + i * 0.9, 6.7, 0.24], [0, 0, 0], [0.88, end ? 0.9 : 0.12, 0.05])), part(G.box, end ? '#ffffff' : '#c9b6ff', [0, 0.01, 3], [0, 0, 0], [9.6, 0.05, end ? 1 : 6])], clay); g.position.z = -at; s.add(g); return g; });
    this.teams = [[0, 1], [2, 3]].map((q) => new Team(q, { end: this.end, ice: L.ice })); const list = hurdles(this.end, L.set);
    this.teams.forEach((T, k) => {
      T.k = k; T.x = (k ? 1 : -1) * GAP / 2; T.name = `${app.names[k * 2]} & ${app.names[k * 2 + 1]}`; T.y = 0; T.vy = 0; T.trip = 0; T.hops = 0;
      T.h = T.slots.map((i, j) => { const h = new Hero(i); h.root.rotation.y = Math.PI; h.root.position.set(T.x, 0, -j * this.end[0]); s.add(h.root); return h; });
      T.baton = mesh([part(G.cyl, '#ffd21f', [0, 0, 0], [0, 0, 0], [0.07, 0.5, 0.07]), part(G.cyl, COL[k], [0, 0, 0], [0, 0, 0], [0.085, 0.16, 0.085])], shiny); s.add(T.baton);
      T.hurdles = list.map((o) => { const g = this.block(o.type, COL[k]); g.at = o.at; g.type = o.type; g.position.set(T.x, 0, -g.at); s.add(g); return g; });
      if (L.ball) { T.ball = -22; T.b = mesh([part(G.lowBall, w.tint[0], [0, 0, 0], [0, 0, 0], 1.5), ...Array.from({ length: 9 }, (_, i) => part(G.lowBall, w.edge, [Math.sin(i * 2.4) * 1.2, Math.cos(i * 1.9) * 1.2, Math.cos(i * 2.4) * 0.9], [0, 0, 0], 0.42))], clay); s.add(T.b); }
    });
    this.gust = 0; this.blow = 0; this.nextGust = 7;
    this.camZ = 0; this.limit = 0; this.t0 = 0; this.clock = 0; this.par = Math.round(L.par * (app.easy ? 1.12 : 1));
  }
  // Hürde zum Hüpfen, Balken zum Ducken, Turbo-Streifen zum Sprinten
  block(type, col) {
    if (type === 'B') return mesh([...[-1, 1].map((q) => part(G.cyl, '#ffffff', [q * 1.75, 1.2, 0], [0, 0, 0], [0.1, 2.4, 0.1])), part(G.box, '#ffd21f', [0, 2.05, 0], [0, 0, 0], [3.5, 0.5, 0.3]), ...[-1.2, -0.4, 0.4, 1.2].map((q) => part(G.box, '#1c1430', [q, 2.05, 0.04], [0, 0, 0.5], [0.22, 0.52, 0.3]))], clay);
    if (type === 'T') return mesh([part(G.box, '#0e5a7a', [0, 0.02, -5], [0, 0, 0], [3.4, 0.05, 10]), ...[0, 1, 2, 3].map((q) => part(G.cone, '#25c8e8', [0, 0.06, -1.6 - q * 2.4], [-Math.PI / 2, 0, 0], [1.1, 1.4, 0.04]))], glow, false);
    return mesh([part(G.box, '#ffffff', [0, 0.72, 0], [0, 0, 0], [2.6, 0.24, 0.14]), ...[-1, 0, 1].map((q) => part(G.box, col, [q * 0.8, 0.72, 0.03], [0, 0, 0], [0.4, 0.25, 0.14])), ...[-1, 1].map((q) => part(G.box, '#5a4a9a', [q * 1.15, 0.34, 0], [0, 0, 0], [0.12, 0.7, 0.12]))], clay);
  }
  // Gegenwind kommt in Böen von vier Sekunden
  weather(dt) {
    if (!this.L.wind) return; this.nextGust -= dt; if (this.nextGust <= 0) { this.gust = 4; this.nextGust = 10; this.app.sound.play('swing'); this.app.sound.play('rumble'); this.pl.forEach((p) => { if (this.slot(p.i).front) this.app.ui.pop(p.i, 'Gegenwind!', '#cfe8ff'); }); }
    this.gust = Math.max(0, this.gust - dt); this.blow = damp(this.blow, this.gust > 0 ? 1 : 0, 4, dt);
    if (this.blow > 0.3) for (let k = 0; k < 3; k++) if (Math.random() < dt * 40) this.fx.sparks.one((Math.random() - 0.5) * 12, 0.5 + Math.random() * 3.5, this.camZ - 14 - Math.random() * 8, 0, 0, 26, '#ffffff', 0.22, 0.8, 0);
  }
  chase(T, dt) {
    const run = T.state === 'run', v = this.L.ball * (this.app.easy ? 0.92 : 1); T.ball = Math.max(T.ball + (run ? v : v * 0.25) * dt, T.d - 26);
    if (T.d - T.ball < 1.6 && !T.done) { T.ball = T.d - 24; T.v = 0; T.trip = 0.9; T.bumped = (T.bumped || 0) + 1; T.points = Math.max(0, T.points - 30); this.app.ui.pop(T.runner, 'Überrollt! −30', '#ff3d6e'); this.app.sound.play('peng'); this.shake = 0.8; this.fx.burst(T.x, 1, -T.d, 40, [this.w.edge, '#ffffff'], 6, 1); }
    T.b.position.set(T.x, 1.35, -T.ball); T.b.rotation.x -= (run ? v : 1) * dt * 0.7; T.b.visible = !T.done;
  }
  update(dt, playing) {
    this.t += dt; if (!playing) this.t0 = this.t; const legs = this.end.length, first = this.teams.map((T) => T.done).filter(Boolean).map((d) => d - this.t0).sort((a, b) => a - b)[0], t = this.t, ui = this.app.ui, S = this.app.sound, app = this.app;
    if (playing) this.weather(dt);
    this.teams.forEach((T) => {
      if (playing) {
        const e = T.step(dt, t, (i) => this.slot(i).front, (i) => this.pl[i].m.effort, this.blow * (this.L.wind || 0)), a = T.runner, b = T.mate; this.pl.slice(T.k * 2, T.k * 2 + 2).forEach((p) => { p.jump = p.m.take().some((q) => q.type === 'jump'); });
        if (e?.type === 'go') { ui.pop(a, 'Lauf!', '#ffd21f'); S.play('go'); }
        if (e?.type === 'change') { S.play('warn'); S.say('Wechsel!'); ui.pop(b, 'WECHSEL!', '#ffd21f'); }
        if (e?.type === 'changed') { S.play('turbo'); S.play('cheer'); ui.pop(T.runner, `${e.sec < 2.5 ? 'Blitz-Wechsel' : 'Weiter'}! +${e.pts}`, '#ffd21f'); ui.edge(T.runner, COL[T.k]); app.jolt(0.5); this.fx.burst(T.x, 1.4, -T.d, 50, [COL[T.k], '#ffffff', '#ffd21f'], 7, 1.1); this.fx.ring(T.x, 0.2, -T.d, COL[T.k], 4, true); }
        if (e?.type === 'finish') { S.play('win'); T.place = this.teams.filter((q) => q.done).length; ui.pop(T.runner, T.place === 1 ? 'ERSTE!' : 'IM ZIEL!', '#ffd21f'); app.jolt(1); if (T.place === 1) S.say(`${T.name} ist im Ziel!`); this.fx.burst(T.x, 2, -T.d, 120, PARTYCOL, 9, 1.5); }
        if (T.b) this.chase(T, dt);
        // Hürden: gehüpft gibt Schwung, sonst kippt sie um
        const h = T.hurdles.find((q) => !q.hit && q.at > T.d - 1); const far = h ? h.at - T.d : 99;
        if (T.state === 'run' && this.pl[T.runner].jump && T.y === 0) { T.vy = 6.4; T.y = 0.01; S.play('jump'); T.hopT = t; }
        if (this.pl[T.runner].m.duck || this.pl[T.runner].m.lift < -0.22) T.low = t;
        if (h?.type === 'T') { if (far < 0) { const e = this.pl[T.runner].m.effort; if (far < -10 || T.d > this.end[T.leg] - 6) h.hit = true; else if (e > 0.6 && T.state === 'run') { T.boost = Math.max(T.boost, 0.3); if (!h.won) { h.won = true; T.points += 20; ui.pop(T.runner, 'Turbo! +20', '#25e8ff'); S.play('turbo'); } } } }
        else if (h && far < 0.5) { h.hit = true; if (h.type === 'B' ? t - (T.low ?? -9) < 0.7 : t - (T.hopT ?? -9) < 0.9 || T.y > 0.3) { T.boost = 1.1; T.points += 20; T.hops++; ui.pop(T.runner, h.type === 'B' ? 'Durch! +20' : 'Hopp! +20', '#7dffb0'); S.play('pass'); this.fx.ring(T.x, 0.8, -h.at, '#7dffb0', 3); } else { h.fall = 0.01; T.v *= 0.3; T.trip = 0.5; S.play('hit'); this.fx.burst(T.x, 0.7, -h.at, 20, ['#ffffff', COL[T.k]], 4, 0.8); } }
        const on = T.runner, off = T.mate, run = T.state === 'run';
        ui.cue(on, T.done ? '' : T.state === 'start' ? (this.slot(on).front ? '' : 'front') : run ? (this.slot(on).front ? (far < 9 && far > -9 ? { H: 'jump', B: 'duck', T: 'fast' }[h.type] : this.pl[on].m.effort < 0.12 ? 'run' : '') : 'front') : this.slot(on).front ? 'home' : '');
        ui.cue(off, T.done ? '' : run || T.state === 'start' ? (this.slot(off).front ? 'home' : '') : this.slot(off).front ? '' : 'front');
      }
      // Bild: Läufer vorne auf der Bahn, der Nächste wartet an der Wechselzone
      if (T.y > 0) { T.vy -= 17 * dt; T.y = Math.max(0, T.y + T.vy * dt); } T.trip = Math.max(0, T.trip - dt);
      const run = T.h[T.on], mate = T.h[1 - T.on]; run.root.position.set(damp(run.root.position.x, T.x - 0.3, 5, dt), T.y, -T.d); run.root.rotation.y = Math.PI;
      if (T.done && T.v < 1.2) { run.root.rotation.y = 0; run.cheer(dt, t); } else if (T.y > 0) run.jump(dt, clamp(0.5 - T.vy / 12.8, 0, 1)); else if (this.pl[T.runner].m.duck && T.state === 'run') { run.mimic(dt, this.pl[T.runner].m, t); run.root.rotation.y = Math.PI; } else { run.run(dt, T.v); if (T.trip) run.hips.rotation.x = 0.5; }
      const next = T.leg < legs - 1; if (next && !T.done) { mate.root.position.set(T.x + 0.9, 0, -this.end[T.leg] + 1); mate.root.rotation.y = 0.3; if (T.state === 'change') mate.cheer(dt, t); else mate.mimic(dt, this.pl[T.mate].m, t); } else if (T.done) { mate.root.position.set(T.x + 1.4, 0, -T.d); mate.root.rotation.y = 0; mate.cheer(dt, t + 0.3); }
      run.handWorld(1, T.baton.position); T.baton.position.y += 0.1; T.baton.rotation.set(0.6, 0, 0.2);
      T.hurdles.forEach((h) => { if (h.fall) { h.fall = Math.min(1, h.fall + dt * 3); h.rotation.x = -h.fall * (h.type === 'B' ? 0.5 : 1.5); } });
      if (T.boost > 0 && Math.random() < dt * 40) this.fx.sparks.one(T.x + (Math.random() - 0.5), 0.3 + Math.random(), -T.d + 0.6, 0, 0.4, 3, COL[T.k], 0.3, 0.5, 0);
      T.slots.forEach((i) => ui.score(i, T.points)); 
    });
    const [A, B] = this.teams, lead = Math.max(A.d, B.d), low = Math.min(A.d, B.d); if (playing) { this.team(`Abschnitt ${Math.min(legs, Math.max(A.leg, B.leg) + 1)} von ${legs}, ${Math.floor(this.clock = first ?? t - this.t0)} s, Ziel ${this.par} s`); this.sky3(first !== undefined); if (A.done || B.done) { this.limit += dt; if ((A.done && B.done && this.limit > 2.5) || this.limit > 14) this.over = true; } if (t - this.t0 > 220) this.over = true; }
    // Die Kamera zeigt beide Teams. Liegt eins weit zurück, fährt sie höher und weiter weg.
    const gap = Math.min(26, lead - low), z = -(lead - gap); this.camZ = damp(this.camZ, z, 5, dt); this.wide = damp(this.wide ?? 0, gap / 26, 2, dt);
    this.road.forEach((m, k) => { const base = Math.floor((-this.camZ - 14) / CH); m.position.z = -(base + k) * CH; }); this.sky.position.z = this.camZ; this.light.follow(0, this.camZ - 6);
    this.gates.forEach((g, k) => { g.visible = k === legs - 1 || g.position.z < this.camZ + 2 + this.wide * 3; }); // Tore direkt vor der Kamera verdecken sonst die Bahn
    this.look(dt, [0, 4.6 + this.wide * 3.4, this.camZ + 8.4 + this.wide * 3], [0, 1.2, this.camZ - 6 - this.wide * 8]); this.fx.update(dt);
  }
  // Die Zeit des schnelleren Teams zählt für alle. Bis zum Ziel zeigt der Balken, welche Sterne noch drin sind.
  sky3(done) { const c = this.clock, k = 3 * Math.max(0, 1 - Math.max(0, c - this.par * 0.5) / (this.par * 0.5)); if (done) this.aim(inTime(c, this.par)); else { this.bar(k); } }
  bar(k) { const b = this.box.lastChild, c = this.clock; b.style.setProperty('--k', k / 3); b.querySelectorAll('b').forEach((q, i) => q.classList.toggle('got', inTime(c, this.par) > i)); }
  result() {
    const [A, B] = this.teams; this.teams.forEach((T) => { T.total = Math.round((T.points + (T.d / this.long) * 300 + (T.place === 1 ? 200 : 0)) / 5) * 5; });
    const w = A.place === 1 ? A : B.place === 1 ? B : A.d >= B.d ? A : B, time = (T) => (T.done ? `${Math.round(T.done - this.t0)} Sekunden` : `${Math.round((T.d / this.long) * 100)} % geschafft`);
    return this.stage({ title: this.stars ? '' : 'Fast geschafft!', winner: w.slots, rows: this.teams.map((T) => ({ i: T.slots[0], name: T.name, value: T.total, badge: time(T), extra: `${T.best < 99 ? `Schnellster Wechsel ${T.best.toFixed(1).replace('.', ',')} s, ` : ''}${T.hops} Hindernisse. Ziel: ${this.par} Sekunden` })) });
  }
}

export default staged(RelayGame, RELAY);
